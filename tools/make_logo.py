"""Generate temporary Harding logo SVGs with text converted to outlines."""
# Usage: pip install fonttools brotli && python3 tools/make_logo.py . assets/img
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

root, out = sys.argv[1], sys.argv[2]
B700 = TTFont(f"{root}/assets/fonts/libre-baskerville-latin-700-normal.woff2")
B400 = TTFont(f"{root}/assets/fonts/libre-baskerville-latin-400-normal.woff2")

def text_path(font, text, size, x, y, tracking=0.0):
    """Return (svg path d, width) for text set at baseline y, starting at x. tracking in em."""
    gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font["head"].unitsPerEm
    s = size / upm; pen = SVGPathPen(gs); cx = 0.0; n = len(text)
    for i, ch in enumerate(text):
        g = cmap[ord(ch)]
        gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x + cx, y)))
        cx += gs[g].width * s + (tracking * size if i < n - 1 else 0)
    return pen.getCommands(), cx

def glyph_bounds(font, ch, size):
    gs = font.getGlyphSet(); g = font.getBestCmap()[ord(ch)]; bp = BoundsPen(gs); gs[g].draw(bp)
    s = size / font["head"].unitsPerEm; return [v * s for v in bp.bounds], gs[g].width * s

def mark(x, y, size, color, ruled=True, frame=True):
    """Square frame with a bold serif H and a fine ledger rule."""
    sw = max(1.0, size / 48) if frame else max(2.5, size / 24)
    (x0, y0, x1, y1), _ = glyph_bounds(B700, "H", size * 0.56)
    gw, gh = x1 - x0, y1 - y0
    hx = x + (size - gw) / 2 - x0
    hy = y + size / 2 + gh / 2 - (size * 0.04 if ruled else 0)
    d, _ = text_path(B700, "H", size * 0.56, hx, hy)
    parts = ([f'<rect x="{x + sw/2:.2f}" y="{y + sw/2:.2f}" width="{size - sw:.2f}" height="{size - sw:.2f}" fill="none" stroke="{color}" stroke-width="{sw:.2f}"/>'] if frame else []) + [f'<path d="{d}" fill="{color}"/>']
    if ruled:
        ry = hy + size * 0.09
        parts.append(f'<rect x="{x + size*0.28:.2f}" y="{ry:.2f}" width="{size*0.44:.2f}" height="{sw:.2f}" fill="{color}"/>')
    return "\n  ".join(parts)

def lockup(color, with_mark=True):
    name_size, sub_size = 30, 9.6
    name_d, name_w = text_path(B700, "HARDING", name_size, 0, 0, tracking=0.16)
    sub_d, sub_w = text_path(B400, "ACCOUNTING & CONSULTING", sub_size, 0, 0, tracking=0.19)
    W = max(name_w, sub_w)
    mark_size = 56; gap = 16 if with_mark else 0
    ox = (mark_size + gap) if with_mark else 0
    cap = 30 * 0.70  # approx cap height
    name_y = 4 + cap
    rule_y = name_y + 8
    sub_y = rule_y + 6 + sub_size * 0.72
    H = max(sub_y + 4, mark_size)
    voff = (H - (sub_y + 4)) / 2 if with_mark else 0
    name_d, _ = text_path(B700, "HARDING", name_size, ox + (W - name_w) / 2, name_y + voff, tracking=0.16)
    sub_d, _ = text_path(B400, "ACCOUNTING & CONSULTING", sub_size, ox + (W - sub_w) / 2, sub_y + voff, tracking=0.19)
    body = []
    if with_mark: body.append(mark(0, (H - mark_size) / 2, mark_size, color))
    body += [f'<path d="{name_d}" fill="{color}"/>',
             f'<rect x="{ox:.2f}" y="{rule_y + voff:.2f}" width="{W:.2f}" height="1" fill="{color}" opacity="0.75"/>',
             f'<path d="{sub_d}" fill="{color}"/>']
    w = ox + W
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {H:.2f}" width="{w:.0f}" height="{H:.0f}" role="img" aria-label="Harding Accounting &amp; Consulting">\n'
            f'  <title>Harding Accounting &amp; Consulting</title>\n  ' + "\n  ".join(body) + "\n</svg>\n")

NAVY, IVORY = "#112D4E", "#F4EBDD"
open(f"{out}/logo-navy.svg", "w").write(lockup(NAVY))
open(f"{out}/logo-ivory.svg", "w").write(lockup(IVORY))
open(f"{out}/wordmark-ivory.svg", "w").write(lockup(IVORY, with_mark=False))
open(f"{out}/mark-navy.svg", "w").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="Harding">\n  '
    + mark(4, 4, 56, NAVY) + "\n</svg>\n")
# Favicon: ivory mark on a navy tile
open(f"{out}/favicon.svg", "w").write(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n  <rect width="64" height="64" rx="8" fill="#112D4E"/>\n  '
    + mark(-4, -2, 72, IVORY, frame=False).replace('height="1.50"', 'height="3"') + "\n</svg>\n")
print("done")
