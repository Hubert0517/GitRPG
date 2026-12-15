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
sprites = [
    ["..........", ".s......g.", "....g...s.", "...gg.....", "....s.....", ".......g..", ".gg...gs..", "..s.......", ".....s....", ".........."],
    ["..........", "....d.....", "...dtd....", "...tdd.d..", "..dtgdtdd.", "..tttdttd.", ".gdtddtd..", "..ddtdal..", "....l..g..", ".........."],
    ["..........", ".....b....", "....brb...", "...brrrb..", "..brrrrrb.", ".brrrrrrrb", "...awawa..", "...wwnwa..", "...llnlg..", ".........."],
    ["..........", ".w.w..w.w.", ".www..www.", ".wnwwwwnw.", ".wwwwwwww.", ".wwwnnwww.", ".wpwnnwpw.", ".wpwnnwpw.", ".pppppppp.", ".........."],
    ["..........", ".....c....", "....cwc...", "...cpwpc..", "...cpwpc..", "..cpccpcc.", "..cpccppc.", "...pcccp..", "....npc...", ".........."]
]
for i, sprite in enumerate(sprites):
    png(f"terrain-{i}", sprite, palette)
    png(f"terrain-{i}-alt", [line[::-1] for line in sprite], palette)

crest = [
    "nnnnnnnnnnnn", "naaaaaaaaaan", "nattttttttan", "nattawttttan",
    "nattawttttan", "nattaaaaaaan", "nattawttttan", "nattawttttan",
    "nnatawttannn", "nnnatawannn", "nnnnnaan nn".replace(" ", "n"),
    "nnnnnnnnnnnn"
]
# Shield-shaped mark on an ink field.
crest[9] = "nnnatawannnn"
crest[10] = "nnnnaannnnnn"
png("crest", crest, palette, 4)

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
for y in range(15,27):
    row(y, 41, 66, "U" if y % 3 == 0 else "T")
for i in range(10):
    row(8+i, 52-i-3, 52+i+4, "V" if i % 3 == 2 else "U")
    row(8+i, 52-i-1, 52+i+2, "l" if i % 3 != 2 else "U")
row(17,39,68,"V")
for y in range(21,27):
    row(y,51,56,"V")
for y in range(20,24):
    row(y,44,48,"a")
    row(y,59,63,"a")
row(22,44,48,"U")
row(22,59,63,"U")
for y in range(26,29):
    row(y, 51-(y-26)*2, 56+(y-26)*3, "T")
png("guild-lodge", canvas, colors, 3)
