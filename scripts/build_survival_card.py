#!/usr/bin/env python3
"""Export the hand-maintained Survival OG SVG as a 1200x630 JPEG."""
from pathlib import Path
import subprocess
import tempfile

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(__file__).with_name("survival-card.svg")
OUTPUT = ROOT / "og" / "survival.jpg"


def main():
    if not SOURCE.is_file():
        raise SystemExit(f"missing source: {SOURCE}")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="survival-card-") as temp:
        png = Path(temp) / "survival-card.png"
        subprocess.run([
            "google-chrome", "--headless=new", "--disable-gpu", "--no-sandbox",
            "--hide-scrollbars", "--force-device-scale-factor=1",
            "--window-size=1200,630", f"--screenshot={png}",
            "--virtual-time-budget=3000", SOURCE.as_uri(),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        with Image.open(png) as im:
            im = im.convert("RGB")
            if im.size != (1200, 630):
                raise SystemExit(f"wrong screenshot size: {im.size}")
            im.save(OUTPUT, "JPEG", quality=88, optimize=True, progressive=True)
    size = OUTPUT.stat().st_size
    if size >= 120 * 1024:
        raise SystemExit(f"JPEG too large: {size} bytes (limit 122880)")
    print(f"wrote {OUTPUT.relative_to(ROOT)}: 1200x630 JPEG, {size} bytes")


if __name__ == "__main__":
    main()
