"""Original palette-indexed pixel artwork. Uses the Python standard library."""
from pathlib import Path
import random
import struct
import zlib

OUT = Path("src/assets")
OUT.mkdir(exist_ok=True)

def png(name, rows, palette, scale=1):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    width, height = len(rows[0]) * scale, len(rows) * scale
    raw = b"".join((b"\0" + b"".join(bytes.fromhex(palette[color]) * scale for color in row)) * scale for row in rows)
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    (OUT / f"{name}.png").write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))

palette = dict(zip(".gsdtalbwrpcn", [
    "a7b878", "809455", "c5ca89", "486444", "31543f", "f5d491", "c89854",
    "914d37", "f1e3b8", "615664", "9860a6", "cda5e2", "263349"
]))
# The transparent crest is generated from src/brand.js by scripts/build.mjs.

# A small guild lodge in a pine valley, drawn on a discrete pixel grid.
colors = {**palette, **dict(zip("ABCDEFTUVXZ", [
    "b4c7aa","eae2ba","8ba69b","6f9388","57796d","374c53","d4aa68",
    "754e40","57392e","203e35","76945a"
]))}
width, height = 120, 29
canvas = [["A"] * width for _ in range(height)]
rng = random.Random(30)

def row(y, begin, end, color):
    if 0 <= y < height:
        for x in range(max(0, begin), min(width, end)):
            canvas[y][x] = color

for y, begin, end in [(4,4,26), (5,0,34), (3,42,61), (4,37,67), (7,77,112), (8,74,118)]:
    row(y, begin, end, "B")
for peak, altitude, spread in [(14,11,5),(33,7,3),(54,12,4),(81,5,2),(101,9,4),(119,6,3)]:
    for y in range(altitude, 25):
        reach = (y-altitude) * spread // 4
        row(y, peak-reach, peak, "D")
        row(y, peak, peak+reach+1, "C")
for y in range(22, height):
    row(y, 0, width, "g" if y > 25 else "Z")
for _ in range(130):
    x, y = rng.randrange(width), rng.randrange(24,height)
    row(y,x,x+1,rng.choice("dgZs"))
for x, y, h in [(3,7,19),(12,10,17),(22,15,12),(31,14,13),(69,14,14),(78,9,18),(85,14,12),(94,10,18),(108,10,18),(117,7,21)]:
    for dy in range(h-2):
        reach = max(0,(dy % 5 + dy // 2) // 2)
        row(y+dy,x-reach,x+reach+1,"X")
        row(y+dy,x-reach,x,"d")
    row(y+h-2,x,x+2,"U")
    row(y+h-1,x,x+2,"U")
# Every architectural row shares the same half-pixel axis at x=59.5.
# Use half-open, even-width spans to preserve exact mirror symmetry.
center = width // 2

def centered(y, radius, color):
    row(y, center-radius, center+radius, color)

for y in range(15,27):
    centered(y, 14, "U" if y % 3 == 0 else "T")
for i in range(9):
    centered(8+i, 4+i, "V" if i % 3 == 2 else "U")
    centered(8+i, 2+i, "l" if i % 3 != 2 else "U")
centered(17, 16, "V")
for y in range(21,27):
    centered(y, 3, "V")
for y in range(20,24):
    row(y, center-11, center-7, "a")
    row(y, center+7, center+11, "a")
row(22, center-11, center-7, "U")
row(22, center+7, center+11, "U")
for y in range(26,29):
    centered(y, 3+(y-26)*2, "T")
png("guild-lodge", canvas, colors, 3)
