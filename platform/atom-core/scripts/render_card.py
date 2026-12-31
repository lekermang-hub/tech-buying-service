# -*- coding: utf-8 -*-
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size):
    for candidate in (
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\tahoma.ttf",
    ):
        path = Path(candidate)
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


def wrap(draw, text, face, width):
    words = text.split()
    lines = []
    current = ""
    for word in words:
        trial = word if not current else current + " " + word
        if draw.textlength(trial, font=face) <= width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def main():
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    out = Path(sys.argv[2])
    image = Image.new("RGB", (1080, 1350), "#050810")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((48, 48, 1032, 1302), radius=36, fill="#101B32")
    draw.ellipse((430, 120, 650, 340), outline="#B9D7FF", width=4)
    draw.ellipse((470, 160, 610, 300), fill="#367EFF")
    title = font(54)
    body = font(32)
    small = font(24)
    y = 380
    for line in wrap(draw, spec["title"], title, 880):
        draw.text((90, y), line, font=title, fill="#F5F7FC")
        y += 68
    y += 12
    for line in wrap(draw, spec["lead"], body, 880):
        draw.text((90, y), line, font=body, fill="#B9D7FF")
        y += 44
    y += 24
    for item in spec.get("points", []):
        draw.ellipse((96, y + 10, 112, y + 26), fill="#F5C96B")
        draw.text((132, y), item, font=body, fill="#F5F7FC")
        y += 52
    draw.text((90, 1220), spec.get("footer", "АТОМ · стенд"), font=small, fill="#56D8C4")
    out.parent.mkdir(parents=True, exist_ok=True)
    image.save(out, "PNG")
    print(json.dumps({"ok": True, "path": str(out), "size": [1080, 1350]}))


if __name__ == "__main__":
    main()
