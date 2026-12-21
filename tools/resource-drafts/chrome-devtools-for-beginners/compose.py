# Puts the page capture into the page area of the DevTools window capture (what Chrome itself composites on
# screen), then crops to the part the guide talks about.
# compose.py <devtools.png> <page.png> <x> <y> <w> <h> <out.png> [cx cy cw ch]   (device pixels of the DevTools capture)
import sys
from PIL import Image
a = sys.argv
x, y, w, h = (round(float(v)) for v in a[3:7])
base = Image.open(a[1]).convert("RGB")
page = Image.open(a[2]).convert("RGB")
if page.size != (w, h): page = page.resize((w, h), Image.LANCZOS)
base.paste(page, (x, y))
if len(a) > 8:
    cx, cy, cw, ch = (round(float(v)) for v in a[8:12])
    base = base.crop((cx, cy, min(cx + cw, base.width), min(cy + ch, base.height)))
base.save(a[7], optimize=True)
