# Household Tracker

A lightweight, offline-capable household expense and supply tracker that runs
entirely in the browser. Data is stored locally in your browser (localStorage),
so nothing leaves your device unless you export a backup.

Built as a single-page app with a Bishashri (BS) calendar, so all dates,
months, and recurring schedules follow the Nepali BS calendar.

## Features

- **Gas refills** — log cylinders and cost; estimates how long a cylinder lasts.
- **Water tankers** — track deliveries, quantity, and vendor.
- **Milk delivery** — litres, rate per litre, and dairy/vendor.
- **Rent received** — per tenant, with payment mode.
- **Spending** — categorised expenses with notes.
- **Submeter readings** — electricity readings with rate; auto-calculates usage
  and bills per tenant.
- **Bills** — due-day tracking with paid status.
- **Chores** — repeating tasks with "last done" dates.
- **Events** — festivals and occasions (lunar dates move each year, so add each year).
- **Budgets** — monthly category limits with usage warnings.
- **Recurring expenses** — monthly prompts to log a recurring expense.
- **Shopping list** — simple checklist.
- **Period entries** — water, milk, gas, rent, and spend entries support a
  **Period** of **Day**, **Month**, or **Custom BS range**. A monthly or
  custom-period entry is spread across the BS months it covers, so it counts
  its share in each month for summaries, budgets, and insights.
- **Insights** — month-over-month comparison, 6-month trend, spending by category.
- **Statements** — per-tenant statements (rent, electricity, water share, other).
- **Backup & restore** — JSON and Excel (.xlsx) export/import. Restore shows a
  preview and supports undo.
- **PWA** — installable, works offline via a service worker.

## BS calendar

All dates use the Nepali Bishashri (BS) calendar for years **2000–2199**
(BS 2000-01-01 = AD 1943-04-14). The calendar data is embedded in `index.html`.
You can switch the date display between BS and AD.

## Files

| File | Purpose |
|---|---|
| `index.html` | The entire app (HTML, CSS, and JavaScript in one file). |
| `sheetjs.min.js` | Vendored SheetJS 0.18.5 for Excel import/export (Apache-2.0). |
| `manifest.webmanifest` | PWA manifest. |
| `sw.js` | Service worker for offline caching. |
| `icon-192.png`, `icon-512.png` | App icons. |
| `tests/logic.test.js` | Pure-logic tests for date conversion, period spreading, and validation. |
| `.github/workflows/build-and-sign.yml` | CI: validates the site, deploys to GitHub Pages, creates releases on tags. |

## Running locally

Open `index.html` directly in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

For Excel import/export to work offline, keep `sheetjs.min.js` next to
`index.html` (it is loaded locally, not from a CDN).

## Testing

The pure-logic tests (date conversion, BS calendar round-trip, period coverage,
record validation, backup planning) run in Node without a browser:

```bash
node tests/logic.test.js
```

## Data and privacy

All data is stored in your browser's `localStorage`. Export a backup
(JSON or Excel) to keep a copy or move it to another device. Restoring a
backup replaces the current data — a preview is shown first, and you can
undo the restore.

## License

MIT — see [LICENSE](LICENSE).
