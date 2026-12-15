"""Create the store-ready ZIP with a root-level Manifest V3 manifest."""
from pathlib import Path
import json
import zipfile

root = Path("dist")
version = json.loads((root / "manifest.json").read_text())["version"]
output = Path("artifacts") / f"github-rpg-mode-{version}.zip"
output.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for source in sorted(root.rglob("*")):
        if source.is_file():
            entry = zipfile.ZipInfo(source.relative_to(root).as_posix(), date_time=(1980, 1, 1, 0, 0, 0))
            entry.external_attr = 0o644 << 16
            archive.writestr(entry, source.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    archive.writestr(zipfile.ZipInfo("LICENSE"), Path("LICENSE").read_bytes())
with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None
    assert json.loads(archive.read("manifest.json"))["manifest_version"] == 3
    assert "content.js" in archive.namelist()
print(output)
