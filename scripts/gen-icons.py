#!/usr/bin/env python3
"""Generate Android launcher icons for Household Tracker.

Produces, for each density, a full launcher icon (green rounded square +
white house) and a round variant, plus the adaptive-icon foreground (transparent
background, white house glyph). Pure Python PNG writer — no ImageMagick needed.
"""
import struct, zlib, os, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'android/app/src/main/res')

# Brand colors (matching the web theme)
GREEN = (0x17, 0x6f, 0x59)       # #176f59
GREEN_DK = (0x0f, 0x4d, 0x40)    # darker green for subtle gradient
WHITE = (0xff, 0xff, 0xff)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def make_png(w, h, pixels):
    """pixels: list of rows, each row list of (r,g,b,a) tuples."""
    raw = bytearray()
    for row in pixels:
        raw.append(0)  # filter type 0
        for (r, g, b, a) in row:
            raw += bytes((r, g, b, a))
    def chunk(typ, data):
        c = struct.pack('>I', len(data)) + typ + data
        c += struct.pack('>I', zlib.crc32(typ + data) & 0xffffffff)
        return c
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), 9)
    return sig + chunk(b'IHDR', ihdr) + chunk(b'IDAT', idat) + chunk(b'IEND', b'')


def in_rounded_rect(x, y, w, h, r):
    """True if (x,y) inside a rounded rectangle of size w x h, corner radius r."""
    r = min(r, w / 2, h / 2)
    if x < r and y < r:
        return (x - r) ** 2 + (y - r) ** 2 <= r * r
    if x > w - r and y < r:
        return (x - (w - r)) ** 2 + (y - r) ** 2 <= r * r
    if x < r and y > h - r:
        return (x - r) ** 2 + (y - (h - r)) ** 2 <= r * r
    if x > w - r and y > h - r:
        return (x - (w - r)) ** 2 + (y - (h - r)) ** 2 <= r * r
    return True


def in_circle(x, y, w, h, cx, cy, r):
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def house_mask(x, y, w, h):
    """Return coverage 0..1 for the white house glyph on a w x h canvas.
    House: roof (triangle) + body (rounded rect) + door (rect). Centered."""
    # Scale house to ~58% of canvas (within adaptive safe zone)
    s = 0.58
    # body rectangle
    bw, bh = w * s * 0.62, h * s * 0.40
    bx0, by0 = (w - bw) / 2, h * (1 - s) / 2 + h * s * 0.22
    # roof triangle on top of body
    rw = bw * 1.25
    rx0 = (w - rw) / 2
    ry0 = by0 - h * s * 0.30
    ry1 = by0
    rxc = w / 2
    # door
    dw, dh = bw * 0.30, bh * 0.55
    dx0 = (w - dw) / 2
    dy0 = by0 + bh - dh

    cov = 0.0
    # body (rounded rect, radius ~ bh*0.12)
    if in_rounded_rect(x, y, w, h, 0):  # placeholder
        pass
    # body as plain rect with slight rounding
    br = min(bh * 0.12, bw / 2)
    if in_rounded_rect(x - bx0, y - by0, bw, bh, br) and x >= bx0 and y >= by0 and x <= bx0 + bw and y <= by0 + bh:
        cov = 1.0
    # roof triangle
    if y < ry1 and y >= ry0:
        # triangle: apex at (rxc, ry0), base from (rx0, ry1) to (rx0+rw, ry1)
        t = (ry1 - y) / (ry1 - ry0) if ry1 > ry0 else 0
        half = rw / 2 * t
        if rxc - half <= x <= rxc + half:
            cov = 1.0
    # door (cut out — set to 0 where door is, to create a gap)
    if x >= dx0 and x <= dx0 + dw and y >= dy0 and y <= dy0 + dh:
        cov = 0.0
    return cov


def render(size, rounded_bg=True, round_shape=False, foreground=False):
    """Render a single icon of given size (px)."""
    pixels = []
    for y in range(size):
        row = []
        for x in range(size):
            if foreground:
                # transparent background, white house glyph
                r, g, b = WHITE
                a = 0
                cov = house_mask(x, y, size, size)
                if cov > 0:
                    a = int(255 * cov)
                row.append((r, g, b, a))
            else:
                # background
                if round_shape:
                    ok = in_circle(x, y, size, size, size / 2, size / 2, size / 2)
                else:
                    ok = in_rounded_rect(x, y, size, size, size * 0.18)
                if not ok:
                    row.append((0, 0, 0, 0))
                    continue
                # subtle vertical gradient
                t = y / size
                r, g, b = lerp(GREEN, GREEN_DK, t * 0.6)
                # house glyph
                cov = house_mask(x, y, size, size)
                if cov > 0:
                    # blend white over green by coverage
                    r = int(r + (WHITE[0] - r) * cov)
                    g = int(g + (WHITE[1] - g) * cov)
                    b = int(b + (WHITE[2] - b) * cov)
                row.append((r, g, b, 255))
        pixels.append(row)
    return make_png(size, size, pixels)


DENSITIES = {
    'mdpi': (48, 108),
    'hdpi': (72, 162),
    'xhdpi': (96, 216),
    'xxhdpi': (144, 324),
    'xxxhdpi': (192, 432),
}


def main():
    for dens, (launch, fg) in DENSITIES.items():
        d = os.path.join(RES, f'mipmap-{dens}')
        os.makedirs(d, exist_ok=True)
        # full launcher (rounded square)
        with open(os.path.join(d, 'ic_launcher.png'), 'wb') as f:
            f.write(render(launch, rounded_bg=True, round_shape=False))
        # round launcher
        with open(os.path.join(d, 'ic_launcher_round.png'), 'wb') as f:
            f.write(render(launch, rounded_bg=True, round_shape=True))
        # adaptive foreground (transparent, white house)
        with open(os.path.join(d, 'ic_launcher_foreground.png'), 'wb') as f:
            f.write(render(fg, foreground=True))
        print(f'{dens}: launcher {launch}px, foreground {fg}px')
    print('icons generated')


if __name__ == '__main__':
    main()
