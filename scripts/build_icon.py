"""Build CAIN's original app icon at Windows ICO resolutions.

The teal core and orbit reflect the agent and its surrounding discoveries.
Only used on the build machine, not installed as a runtime dependency.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import math

OUT = Path("build")
OUT.mkdir(exist_ok=True)
SIZE = 1024
im = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(im)
draw.rounded_rectangle((42, 42, 982, 982), radius=218, fill="#0A1524", outline="#28485B", width=12)
# Subtle radial core lighting; alpha-composited only inside the icon tile.
core = Image.new("RGBA", im.size)
halo = ImageDraw.Draw(core)
for r in range(320, 80, -3):
    a = int(66 * ((320-r)/240)**1.7)
    halo.ellipse((512-r, 512-r, 512+r, 512+r), fill=(34, 224, 222, a))
im = Image.alpha_composite(im, core)
draw = ImageDraw.Draw(im)
def orbit(angle, color):
    a, b = 366, 190
    t = math.radians(angle)
    pts = []
    for i in range(181):
        q = i * math.tau/180
        x, y = a*math.cos(q), b*math.sin(q)
        pts.append((512+x*math.cos(t)-y*math.sin(t),512+x*math.sin(t)+y*math.cos(t)))
    draw.line(pts, fill=color, width=19, joint="curve")
    return pts
p = orbit(-34, "#37AEB9")
q = orbit(38, "#29879B")
for radius in range(193, 0, -1):
    f = 1-radius/193
    color = tuple(round(a+(b-a)*f) for a,b in zip((16,173,191),(153,255,245)))
    draw.ellipse((512-radius,512-radius,512+radius,512+radius), fill=color)
draw.ellipse((412, 392, 493, 473), fill="#D2FFF8")
for x,y in (p[23],q[96],p[151]):
    draw.ellipse((x-29,y-29,x+29,y+29), fill="#88F9EC", outline="#0A1524", width=7)
icon = im.resize((256,256), Image.Resampling.LANCZOS)
icon.save(OUT/"cain-icon.png")
sizes = [(s,s) for s in (16,24,32,48,64,128,256)]
icon.save(OUT/"cain.ico", format="ICO", sizes=sizes)
with Image.open(OUT/"cain.ico") as check:
    assert check.format == "ICO"
    assert check.ico.sizes() == set(sizes)
    for size in sizes:
        image = check.ico.getimage(size).convert("RGBA")
        assert image.getpixel((0,0))[3] <= 3
        assert image.getpixel((size[0]//2,size[1]//2))[1] > 180
        assert image.getbbox() is not None
print("CAIN icon: 7 ICO sizes verified (16–256 px), PNG preview generated.")
