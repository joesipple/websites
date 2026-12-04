#!/usr/bin/env python3
"""Generate a 1200x630 Open Graph card from the site's cutout portrait."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets", "images")

PINE = (15, 29, 22)
PINE_LIGHT = (29, 54, 41)
BONE = (244, 239, 227)
BONE_DIM = (244, 239, 227, 150)
BRASS = (217, 168, 92)
BRASS_DEEP = (168, 126, 63)

W, H = 1200, 630

img = Image.new("RGB", (W, H), PINE)
draw = ImageDraw.Draw(img, "RGBA")

# soft radial glow (concentric ellipses, cheap and smooth enough after blur)
glow = Image.new("L", (W, H), 0)
gd = ImageDraw.Draw(glow)
for r in range(520, 0, -8):
    a = int(46 * (1 - r / 520))
    gd.ellipse([980 - r, 120 - r, 980 + r, 120 + r], fill=a)
glow = glow.filter(ImageFilter.GaussianBlur(60))
brass_layer = Image.new("RGB", (W, H), BRASS)
img = Image.composite(brass_layer, img, glow.point(lambda v: v))
draw = ImageDraw.Draw(img, "RGBA")

# inner border
draw.rectangle([22, 22, W - 23, H - 23], outline=BRASS_DEEP, width=2)
draw.rectangle([30, 30, W - 31, H - 31], outline=(217, 168, 92, 70), width=1)

# fonts
def load_font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()

SERIF = "/System/Library/Fonts/Supplemental/Georgia.ttf"
SERIF_IT = "/System/Library/Fonts/Supplemental/Georgia Italic.ttf"
SANS = "/System/Library/Fonts/Helvetica.ttc"
SANS_BD = "/System/Library/Fonts/Helvetica.ttc"

f_kicker = load_font(SANS, 24)
f_title = load_font(SERIF, 84)
f_title_it = load_font(SERIF_IT, 84)
f_tag = load_font(SANS, 30)

# kicker
draw.text((84, 96), "CERTIFIED EOS IMPLEMENTER  ·  SOUTHEAST MICHIGAN",
          font=f_kicker, fill=BRASS)
draw.line([(84, 148), (84 + 90, 148)], fill=BRASS, width=3)

# title (two-tone: bone base, brass-italic accents — mirrors the site headline)
w1 = draw.textlength("from the ", font=f_title)
w2 = draw.textlength("to the ", font=f_title)
draw.text((80, 190), "I've trained leaders", font=f_title, fill=BONE)
draw.text((80, 288), "from the ", font=f_title, fill=BONE)
draw.text((80 + w1, 288), "field", font=f_title_it, fill=BRASS)
draw.text((80, 386), "to the ", font=f_title, fill=BONE)
draw.text((80 + w2, 386), "Fortune 100.", font=f_title_it, fill=BRASS)

# tagline
draw.text((84, 520), "Pieter D. Winne  —  Teacher. Coach. Facilitator.",
          font=f_tag, fill=BONE_DIM)

# portrait cutout on the right
try:
    port = Image.open(os.path.join(ASSETS, "pieter-hero.png")).convert("RGBA")
    ph = 620
    pw = int(port.width * ph / port.height)
    port = port.resize((pw, ph), Image.LANCZOS)
    # subtle shadow
    shadow = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    alpha = port.split()[3]
    shadow.putalpha(alpha.point(lambda v: int(v * 0.5)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(18))
    px, py = W - pw - 40, H - ph + 10
    img.paste(shadow, (px + 14, py + 18), shadow)
    img.paste(port, (px, py), port)
except OSError as e:
    print("portrait skipped:", e)

out = os.path.join(ASSETS, "og.png")
img.save(out, "PNG", optimize=True)
print("wrote", out, img.size)
