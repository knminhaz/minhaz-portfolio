"""Generate public/og-image.png (1200x630), the preview shown when the site is shared.

Reads the name, role and research areas from data/profile.json (name falls back to
the CV) and the portrait from assets/profile.jpg. Re-run after changing career stage:
    npm run og-image
"""

from __future__ import annotations

import argparse
import json
import logging
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT_DIR = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 1200, 630
PAPER = (251, 250, 247)
INK = (28, 29, 33)
MUTED = (107, 112, 128)
ACCENT = (30, 75, 122)
RULE = (229, 226, 218)

SERIF_CANDIDATES = [
    "C:/Windows/Fonts/georgiab.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
    "/Library/Fonts/Georgia Bold.ttf",
]
SERIF_REGULAR_CANDIDATES = [
    "C:/Windows/Fonts/georgia.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
    "/Library/Fonts/Georgia.ttf",
]
SANS_CANDIDATES = [
    "C:/Windows/Fonts/segoeui.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/Library/Fonts/Arial.ttf",
]

logger = logging.getLogger("make_og_image")


def load_font(candidates: list[str], size: int) -> ImageFont.ImageFont:
    for candidate in candidates:
        if Path(candidate).is_file():
            return ImageFont.truetype(candidate, size)
    logger.warning("No TrueType font found; using Pillow's default bitmap font")
    return ImageFont.load_default()


def wrap(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_width: int) -> list[str]:
    lines: list[str] = []
    current = ""
    for word in text.split():
        candidate = f"{current} {word}".strip()
        if draw.textlength(candidate, font=font) <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def read_profile() -> dict:
    profile_path = ROOT_DIR / "data" / "profile.json"
    profile = json.loads(profile_path.read_text(encoding="utf-8")) if profile_path.is_file() else {}
    if not profile.get("name"):
        tex = (ROOT_DIR / "assets" / "CV_2026.tex").read_text(encoding="utf-8", errors="replace")
        match = re.search(r"\\Huge\s+\\bfseries\s+\\color\{primary\}\s+([^}]+)\}", tex)
        profile["name"] = match.group(1).strip() if match else "Academic Portfolio"
    return profile


def render(output: Path, portrait: Path) -> None:
    profile = read_profile()
    stage = profile.get("careerStage", "phd-candidate")
    role = profile.get("roles", {}).get(stage, {}).get("headline", "")
    affiliation = profile.get("affiliation", {}).get("name", "")
    areas = " · ".join(profile.get("researchAreas", []))

    image = Image.new("RGB", (WIDTH, HEIGHT), PAPER)
    draw = ImageDraw.Draw(image)
    draw.rectangle([0, 0, WIDTH, 10], fill=ACCENT)

    photo_box = (300, 375)
    left = 80
    if portrait.is_file():
        with Image.open(portrait) as source:
            photo = ImageOps.fit(source.convert("RGB"), photo_box, method=Image.Resampling.LANCZOS, centering=(0.5, 0.35))
        top = (HEIGHT - photo_box[1]) // 2
        image.paste(photo, (left, top))
        draw.rectangle([left - 1, top - 1, left + photo_box[0], top + photo_box[1]], outline=RULE, width=1)
        text_left = left + photo_box[0] + 64
    else:
        text_left = left

    max_width = WIDTH - text_left - 80
    name_font = load_font(SERIF_CANDIDATES, 64)
    role_font = load_font(SERIF_REGULAR_CANDIDATES, 32)
    small_font = load_font(SANS_CANDIDATES, 24)

    y = 150
    for line in wrap(draw, profile["name"], name_font, max_width):
        draw.text((text_left, y), line, font=name_font, fill=INK)
        y += 76
    y += 8
    for line in wrap(draw, role, role_font, max_width)[:3]:
        draw.text((text_left, y), line, font=role_font, fill=INK)
        y += 42
    if affiliation:
        y += 6
        draw.text((text_left, y), affiliation, font=small_font, fill=MUTED)
        y += 34
    if areas:
        y += 28
        draw.line([text_left, y, text_left + 80, y], fill=ACCENT, width=3)
        y += 22
        for line in wrap(draw, areas, small_font, max_width)[:2]:
            draw.text((text_left, y), line, font=small_font, fill=ACCENT)
            y += 32

    output.parent.mkdir(parents=True, exist_ok=True)
    image.save(output, "PNG", optimize=True)
    logger.info("Wrote %s", output.relative_to(ROOT_DIR) if output.is_relative_to(ROOT_DIR) else output)


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT_DIR / "public" / "og-image.png")
    parser.add_argument("--portrait", type=Path, default=ROOT_DIR / "assets" / "profile.jpg")
    args = parser.parse_args()
    render(args.output, args.portrait)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
