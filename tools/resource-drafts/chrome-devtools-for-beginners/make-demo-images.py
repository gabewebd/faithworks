# Draws the demo café's pictures. The hero is saved large on purpose (a heavy photo for the "slow page" check).
import sys, random
from PIL import Image, ImageDraw, ImageFilter
out = sys.argv[1]
random.seed(7)

def cup(d, cx, cy, r, s):
    d.ellipse([cx-r*1.55, cy-r*1.25, cx+r*1.55, cy+r*1.25], fill=(246,240,232))           # saucer
    d.ellipse([cx-r*1.15, cy-r*0.95, cx+r*1.15, cy+r*0.95], fill=(222,212,200))
    d.ellipse([cx+r*0.95, cy-r*0.28, cx+r*1.45, cy+r*0.28], outline=(250,246,240), width=int(r*0.12))  # handle
    d.ellipse([cx-r, cy-r*0.86, cx+r, cy+r*0.86], fill=(252,249,245))                        # cup rim
    d.ellipse([cx-r*0.86, cy-r*0.72, cx+r*0.86, cy+r*0.72], fill=(150,92,48))                 # coffee
    hr = r*0.34                                                                                # milk heart
    d.ellipse([cx-hr*1.05, cy-hr*0.75, cx+hr*0.05, cy+hr*0.25], fill=(244,232,214))
    d.ellipse([cx-hr*0.05, cy-hr*0.75, cx+hr*1.05, cy+hr*0.25], fill=(244,232,214))
    d.polygon([(cx-hr*1.0, cy-hr*0.1), (cx+hr*1.0, cy-hr*0.1), (cx, cy+hr*1.0)], fill=(244,232,214))

# Hero: wooden table + latte, 5200 x 3000, saved at quality 100 so it weighs several MB
W, H = 5200, 3000
img = Image.new("RGB", (W, H))
d = ImageDraw.Draw(img)
for y in range(H):
    t = y / H
    d.line([(0, y), (W, y)], fill=(int(92-30*t), int(60-22*t), int(38-14*t)))
for i in range(260):  # wood grain
    y = random.randint(0, H); c = random.randint(-14, 14)
    d.line([(0, y), (W, y + random.randint(-60, 60))], fill=(80+c, 52+c, 32+c), width=random.randint(2, 9))
cup(d, int(W*0.76), int(H*0.46), 620, 1)
img = img.filter(ImageFilter.GaussianBlur(3))
px = img.load()
for i in range(900000):  # grain so the JPEG stays heavy
    x, y = random.randrange(W), random.randrange(H); r, g, b = px[x, y]; n = random.randint(-22, 22)
    px[x, y] = (max(0, min(255, r+n)), max(0, min(255, g+n)), max(0, min(255, b+n)))
img.save(f"{out}/hero-latte-art.jpg", quality=100, subsampling=0)

def tile(name, bg, draw):
    im = Image.new("RGB", (640, 480), bg); dd = ImageDraw.Draw(im); draw(dd); im.save(f"{out}/{name}", optimize=True)
tile("spanish-latte.png", (233, 214, 190), lambda dd: (dd.rounded_rectangle([250, 110, 390, 380], 24, fill=(250,248,244)), dd.rectangle([262, 200, 378, 368], fill=(196,150,104)), dd.rectangle([262, 300, 378, 368], fill=(150,96,54))))
tile("pandesal.png", (240, 226, 204), lambda dd: [dd.ellipse([x, y, x+150, y+120], fill=(206,150,82), outline=(176,118,60), width=6) for x, y in [(150,150),(300,130),(230,250)]])
print("ok")
