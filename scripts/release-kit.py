"""Collect verified assets into a private, reviewable release kit."""
from pathlib import Path
from html import escape
import argparse
import json
import shutil
import struct
import hashlib

parser = argparse.ArgumentParser()
parser.add_argument("--screenshots", type=Path, required=True)
parser.add_argument("--output", type=Path, default=Path("release-kit"))
args = parser.parse_args()
out = args.output
out.mkdir(parents=True, exist_ok=True)
version = json.loads(Path("dist/manifest.json").read_text())["version"]
package = Path("artifacts") / f"github-rpg-mode-{version}.zip"
assert package.is_file(), "Missing verified extension package"
shutil.copy2(package, out / package.name)
(out / "SHA256SUMS.txt").write_text(f"{hashlib.sha256(package.read_bytes()).hexdigest()}  {package.name}\n")
shutil.copy2("docs/store-listing.md", out / "store-listing.md")
shutil.copy2("PRIVACY.md", out / "PRIVACY.md")
shutil.copy2("CHANGELOG.md", out / "CHANGELOG.md")
site = out / "website"
shutil.copytree("site", site, dirs_exist_ok=True)
assets = site / "assets"
assets.mkdir(exist_ok=True)
for source in ["dist/assets/brand-128.png", "dist/assets/fonts/PixelifySans.ttf", "dist/assets/fonts/OFL-PixelifySans.txt"]:
    shutil.copy2(source, assets / Path(source).name)
shutil.copy2(assets / "brand-128.png", out / "store-icon-128.png")
screens = site / "screenshots"
screens.mkdir(exist_ok=True)
for name in ["profile", "inventory", "workshop", "guild-hall", "guild-hall-night"]:
    source = args.screenshots / f"store-{name}.png"
    data = source.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert struct.unpack(">II", data[16:24]) == (1280, 800), f"Unexpected dimensions: {source}"
    shutil.copy2(source, screens / f"{name}.png")
privacy = escape(Path("PRIVACY.md").read_text())
(site / "privacy.html").write_text(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GitRPG Privacy</title><link rel="stylesheet" href="style.css"></head><body><main class="wrap"><p><a href="index.html">Back to GitRPG</a></p><article class="panel"><pre style="white-space:pre-wrap;font:inherit">' + privacy + '</pre></article></main></body></html>\n',
    encoding="utf-8"
)
print(f"Prepared release kit for {version} at {out}")
