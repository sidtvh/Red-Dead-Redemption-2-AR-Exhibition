"""
Inspects assets/poster.jpg and prints its pixel size, the MindAR poster plane
(width = 1.0, height H = naturalHeight / naturalWidth) and where the four
exhibition stations and the Sheriff will be placed on it.

Usage:  python scripts/inspect_poster.py      (requires Pillow: pip install pillow)
"""

import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
POSTER_PATH = ROOT / "assets" / "poster.jpg"
CONFIG_PATH = ROOT / "assets" / "config.json"

DEFAULT_Y = [0.36, 0.12, -0.12, -0.36]
DEFAULT_X = [0.29, -0.29, 0.29, -0.29]
NAMES = ["I   The Saloon & Living Town", "II  The Outlaw's Revolver", "III The Wolf & the Deer", "IV  The Campfire & Legacy"]


def main():
    if not POSTER_PATH.exists():
        raise SystemExit(f"[ERROR] Poster not found at {POSTER_PATH}")

    layout = {}
    if CONFIG_PATH.exists():
        layout = json.loads(CONFIG_PATH.read_text(encoding="utf-8")).get("layout", {})
    ys = layout.get("stationY", DEFAULT_Y)
    xs = layout.get("stationX", DEFAULT_X)

    with Image.open(POSTER_PATH) as img:
        w, h = img.size
    H = h / w

    print("=== The Last Frontier — poster inspector ===")
    print(f"File        : {POSTER_PATH}")
    print(f"Pixels      : {w} x {h}")
    print(f"Poster plane: width 1.000  x  height H = {H:.4f}")
    print("Stations (x, y in poster units, origin at poster centre):")
    for name, fx, fy in zip(NAMES, xs, ys):
        print(f"  {name:<30} x = {fx:+.3f}   y = {fy:+.2f}H = {fy * H:+.4f}")
    print(f"Sheriff stands on the bottom edge: y = -H/2 = {-H / 2:+.4f}")

    if min(w, h) < 480:
        print("\n[WARN] Resolution is low (<480 px). Use >= 800 px wide for reliable MindAR tracking.")
    else:
        print("\n[OK] Resolution is fine for the MindAR Image Target Compiler.")


if __name__ == "__main__":
    main()
