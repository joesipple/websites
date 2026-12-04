#!/usr/bin/env python3
"""Generate static/apple-touch-icon.png (180x180) from the favicon design.

iOS requires a PNG for apple-touch-icon; the SVG favicon is not supported
for home-screen icons. Design mirrors static/favicon.svg:
pine tile, brass inner ring, bone "PDW" serif monogram, brass dot.
Rendered at 4x and downscaled for smooth edges.
"""
from PIL import Image, ImageDraw, ImageFont

S = 4                      # supersample factor
SIZE = 180 * S
PINE = (15, 29, 22)        # #0f1d16
BRASS = (217, 168, 92)     # #d9a85c
BONE = (244, 239, 227)     # #f4efe3

img = Image.new("RGBA", (SIZE, SIZE), PINE + (255,))
d = ImageDraw.Draw(img)

# Inner brass ring (SVG: x=4.5 y=4.5 w=55 h=55 rx=10.5 sw=1.6 opacity .85, in 64-box)
k = SIZE / 64
d.rounded_rectangle(
    [4.5 * k, 4.5 * k, 59.5 * k, 59.5 * k],
    radius=10.5 * k,
    outline=BRASS + (int(0.85 * 255),),
    width=int(1.6 * k),
)

# Monogram (SVG: Georgia serif, size 20/64, weight 600, bone, centered)
font_path = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
font = ImageFont.truetype(font_path, int(20 * k))
d.text((32 * k, 39.5 * k), "PDW", font=font, fill=BONE, anchor="ms")

# Brass dot (SVG: cx=32 cy=50 r=1.8)
r = 1.8 * k
d.ellipse([32 * k - r, 50 * k - r, 32 * k + r, 50 * k + r], fill=BRASS)

img = img.resize((180, 180), Image.LANCZOS).convert("RGB")
img.save("static/apple-touch-icon.png", "PNG", optimize=True)
print("wrote static/apple-touch-icon.png")