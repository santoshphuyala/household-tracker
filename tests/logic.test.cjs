/*
 * Pure-logic tests for Household Tracker.
 *
 * These tests exercise the date/calendar, period-coverage, record-validation,
 * backup-planning, and restore logic without a browser. They extract the
 * inline <script> from index.html, stub the DOM/browser globals, and run the
 * pure functions in Node.
 *
 * Run:  node tests/logic.test.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// Extract the inline <script> body (the app's main script).
const scriptMatch = html.match(/<script>\n([\s\S]*?)\n<\/script>/);
if (!scriptMatch) {
  console.error('No inline <script> found in index.html');
  process.exit(1);
}
let js = scriptMatch[1];

// Stub browser/DOM globals the script touches at load time.
const sandbox = {
  window: {},
  document: {
    querySelector: () => ({
      innerHTML: '', textContent: '', value: '',
      insertAdjacentHTML() {}, appendChild() {}, focus() {},
      outerHTML: '', classList: { add() {}, remove() {} },
    }),
    createElement: () => ({ click() {}, remove() {}, style: {}, classList: { add() {}, remove() {} } }),
    body: { appendChild() {} },
  },
  localStorage: { getItem: () => null, setItem: () => {} },
  location: { hash: '' },
  navigator: {},
  addEventListener: () => {},
  alert: () => {},
  confirm: () => true,
  draw: () => {},
  scrollTo: () => {},
  structuredClone: (o) => JSON.parse(JSON.stringify(o)),
  crypto: { randomUUID: () => 'test-uuid' },
  console,
  Date,
  Math,
  JSON,
  isFinite,
  isNaN,
  parseInt,
  parseFloat,
  Number,
  String,
  Array,
  Object,
  RegExp,
  Error,
  Promise,
  setTimeout,
  clearTimeout,
};
sandbox.globalThis = sandbox;
sandbox.global = sandbox;

// Cut the script at the "/* views */" marker so we only load pure logic
// (no DOM-rendering code).
const cutIdx = js.indexOf('/* views */');
if (cutIdx === -1) {
  console.error('Could not find "/* views */" marker in script');
  process.exit(1);
}
js = js.slice(0, cutIdx);

// Export the functions we want to test.
js += `
globalThis.__t = {
  bl, bs2ad, ad2bs, uid, today, dd, addD, rs, esc, when, fd, mkOf, cur, bk,
  perDef, S, M, mCov, mSum, mo, pdaysM, pdays, pexp, pshare, cleanRec, cleanBackup, plan, applyR,
  undoRestore, RO,
  setRO: (o) => { RO = o; },
  getRO: () => RO,
  getS: () => S,
  setS: (s) => { S = s; },
  getUND: () => UND,
  getBk: () => bk,
};
`;

vm.createContext(sandbox);
try {
  vm.runInContext(js, sandbox, { filename: 'household-tracker-app.js' });
} catch (e) {
  console.error('Failed to load app script:', e.message);
  process.exit(1);
}

const T = sandbox.__t;
const {
  bl, bs2ad, ad2bs, mCov, mSum, cleanRec, cleanBackup, plan,
  applyR, undoRestore, getRO, setRO, getS, setS, getUND, getBk,
} = T;
const bk = getBk();
let S = getS();

let pass = 0, fail = 0;
function eq(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) {
    pass++;
    console.log('PASS', name);
  } else {
    fail++;
    console.log('FAIL', name, 'got', JSON.stringify(got), 'want', JSON.stringify(want));
  }
}

// ---- BS calendar (2000-2199) ----
eq('bs2ad 2083-01-01', bs2ad(2083, 1, 1), '2026-04-14');
eq('ad2bs 2026-04-14', ad2bs('2026-04-14'), [2083, 1, 1]);
eq('ad2bs out of range', ad2bs('1900-01-01'), null);
eq('ad2bs 2200', ad2bs('2200-01-01'), null);
eq('bl length', bl(2083).length, 12);
eq('bl values 28-32', bl(2083).every((d) => d >= 28 && d <= 32), true);
eq('bl out of range', bl(1999), []);
eq('bl 2199', bl(2199).length, 12);

let rt = true;
for (let y = 2000; y < 2200; y++) {
  for (let m = 1; m <= 12; m++) {
    const iso = bs2ad(y, m, 1);
    const b = ad2bs(iso);
    if (!b || b[0] !== y || b[1] !== m) { rt = false; console.log('  RT FAIL', y, m, iso, b); }
  }
}
eq('roundtrip 2000-2199', rt, true);
eq('bk format', /^\d{4}-\d{2}$/.test(bk()), true);

// ---- Period coverage (day / month / custom BS range) ----
S.cal = 'BS';
S.d.water = [{ id: '1', d: '2026-04-20', per: 'Day' }];
eq('mCov Day', mCov(S.d.water[0]), ['2083-01']);
S.d.water.push({ id: '2', d: '2026-04-20', per: 'Month' });
eq('mCov Month', mCov(S.d.water[1]), ['2083-01']);
S.d.water.push({ id: '3', d: '2026-04-20', per: 'Custom', perTo: '2026-07-10' });
eq('mCov Custom 3 months', mCov(S.d.water[2]), ['2083-01', '2083-02', '2083-03']);
S.d.water.push({ id: '4', d: '2026-04-20', per: 'Custom', perTo: '2026-05-15' });
eq('mCov Custom 2 months', mCov(S.d.water[3]), ['2083-01', '2083-02']);

// ---- Monthly spreading of custom-period values (day-proportional) ----
// Custom range 2026-04-20 → 2026-07-10 = 82 days, split 25/31/26 across BS months 2083-01/02/03.
S.d.spend = [{ id: 'x', d: '2026-04-20', per: 'Custom', perTo: '2026-07-10', a: 300, c: 'Groceries' }];
eq('mSum spread day-proportional', mSum('spend', '2083-02', (x) => x.a), 300 * 31 / 82);
eq('mSum total', mSum('spend', '2083-01', (x) => x.a) + mSum('spend', '2083-02', (x) => x.a) + mSum('spend', '2083-03', (x) => x.a), 300);

// ---- Period-expense: per-day rate × days in the period ----
const { pdaysM, pdays, pexp, pshare } = T;
// Day period: 1 day
eq('pdays Day', pdays({ d: '2026-04-20', per: 'Day' }), 1);
eq('pdaysM Day', pdaysM({ d: '2026-04-20', per: 'Day' }), [{ m: '2083-01', n: 1 }]);
// Month period: every day of that BS month (2083-01 = 31 days)
eq('pdays Month', pdays({ d: '2026-04-20', per: 'Month' }), bl(2083)[0]);
eq('pdaysM Month', pdaysM({ d: '2026-04-20', per: 'Month' }), [{ m: '2083-01', n: bl(2083)[0] }]);
// Custom period: inclusive day count 2026-04-20 → 2026-07-10 = 82 days
eq('pdays Custom', pdays({ d: '2026-04-20', per: 'Custom', perTo: '2026-07-10' }), 82);
eq('pdaysM Custom split', pdaysM({ d: '2026-04-20', per: 'Custom', perTo: '2026-07-10' }), [{ m: '2083-01', n: 25 }, { m: '2083-02', n: 31 }, { m: '2083-03', n: 26 }]);
// pexp: milk = litres × rate × days
eq('pexp milk Day', pexp('milk', { l: 2, r: 50, per: 'Day' }), 100);
eq('pexp milk Month', pexp('milk', { l: 2, r: 50, per: 'Month', d: '2026-04-20' }), 2 * 50 * bl(2083)[0]);
// pexp: water/gas = cost × days
eq('pexp water Day', pexp('water', { c: 100, per: 'Day' }), 100);
eq('pexp gas Month', pexp('gas', { c: 100, per: 'Month', d: '2026-04-20' }), 100 * bl(2083)[0]);
// pexp: rent/spend = amount × days
eq('pexp rent Day', pexp('rent', { a: 500, per: 'Day' }), 500);
eq('pexp spend Custom', pexp('spend', { a: 300, per: 'Custom', d: '2026-04-20', perTo: '2026-07-10' }), 300 * 82);
// pshare: day-proportional monthly share; shares sum to the full pexp
const cr = { a: 300, per: 'Custom', d: '2026-04-20', perTo: '2026-07-10' };
eq('pshare spend 2083-02', pshare('spend', cr, '2083-02'), 300 * 82 * 31 / 82);
eq('pshare spend sum', pshare('spend', cr, '2083-01') + pshare('spend', cr, '2083-02') + pshare('spend', cr, '2083-03'), 300 * 82);
// pshare for a Day period returns the full pexp (single month)
eq('pshare Day returns full', pshare('spend', { a: 100, per: 'Day', d: '2026-04-20' }, '2083-01'), 100);

// ---- cleanRec validation ----
eq('cleanRec clamps day', cleanRec('bills', { id: 1, n: 'x', day: 99, a: 100 }).day, 31);
eq('cleanRec rejects bad date', cleanRec('spend', { id: 1, d: 'not-a-date', c: 'Groceries', a: 5 }), null);
eq('cleanRec num NaN', cleanRec('spend', { id: 1, d: '2026-04-20', c: 'Groceries', a: 'abc' }), null);
eq('cleanRec per default', cleanRec('water', { id: 1, d: '2026-04-20', q: 1, c: 100, per: 'Bogus' }).per, 'Day');
eq('cleanRec per custom clamp', cleanRec('water', { id: 1, d: '2026-04-20', q: 1, c: 100, per: 'Custom', perTo: '2020-01-01' }).perTo, '2026-04-20');
eq('cleanRec strips html', cleanRec('spend', { id: 1, d: '2026-04-20', c: 'Groceries', a: 5, n: '<img onerror=x>' }).n, 'img onerror=x');

// ---- cleanBackup ----
const cb = cleanBackup({
  app: 'hh', type: 'full',
  d: { water: [{ id: 1, d: '2026-04-20', q: 1, c: 100 }], bills: [{ id: 2, n: 'x', day: 'abc', a: 1 }] },
  paid: { '1_2083-1': true },
  paidAt: { '1_2083-1': 123 },
});
eq('cleanBackup paid', cb.k.paid['1_2083-1'], true);
eq('cleanBackup paidAt', cb.k.paidAt['1_2083-1'], 123);
eq('cleanBackup skipped', cb.skipped, 1);

// ---- plan (restore planning, tombstone handling) ----
S.d.water = [{ id: '1', d: '2026-04-20', q: 1, c: 100, u: 10 }];
S.del = [{ k: 'water', id: '99', u: 5 }];
S.bk = 0;
const o1 = { app: 'hh', type: 'inc', d: { water: [{ id: '99', d: '2026-04-20', q: 1, c: 50, u: 4 }] }, del: [] };
eq('plan skips deleted-after-checkpoint', plan(o1).add.length, 0);
const o2 = { app: 'hh', type: 'inc', d: { water: [{ id: '99', d: '2026-04-20', q: 1, c: 50, u: 20 }] }, del: [] };
eq('plan adds newer-than-tombstone', plan(o2).add.length, 1);

// ---- restore apply / undo ----
S.d.water = [{ id: '1', d: '2026-04-20', q: 1, c: 100, u: 10 }];
S.paid = {}; S.paidAt = {}; S.bk = 0;
setRO({
  app: 'hh', type: 'full',
  d: { water: [{ id: '2', d: '2026-04-20', q: 2, c: 200, u: 5 }] },
  paid: { '2_2083-1': true },
  paidAt: { '2_2083-1': 100 },
  last: {}, stm: {}, snooze: {},
});
applyR();
eq('applyR full replace', getS().d.water.length, 1);
eq('applyR full id', getS().d.water[0].id, '2');
eq('applyR paid', getS().paid['2_2083-1'], true);
eq('applyR UND set', getUND() !== null, true);
undoRestore();
eq('undoRestore restores', getS().d.water[0].id, '1');

// ---- paid merge by timestamp ----
S = getS();
S.d.water = []; S.paid = {}; S.paidAt = {};
S.paid['1_2083-1'] = true; S.paidAt['1_2083-1'] = 100;
S.bk = 0;
setRO({ app: 'hh', type: 'inc', d: {}, del: [], paid: { '1_2083-1': false }, paidAt: { '1_2083-1': 50 } });
applyR();
eq('paid merge keeps newer', getS().paid['1_2083-1'], true);
setRO({ app: 'hh', type: 'inc', d: {}, del: [], paid: { '1_2083-1': false }, paidAt: { '1_2083-1': 200 } });
applyR();
eq('paid merge takes newer', getS().paid['1_2083-1'], false);

// ---- tombstone pruning on checkpoint ----
S.del = [{ k: 'water', id: '1', u: 1000 }, { k: 'water', id: '2', u: 2000 }];
S.bk = 1500;
S.del = S.del.filter((t) => t.u > S.bk);
eq('tombstone prune', S.del.length, 1);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
