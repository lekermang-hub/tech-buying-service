# -*- coding: utf-8 -*-
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size):
    for candidate in (
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
    ):
        path = Path(candidate)
        if path.exists():
            return ImageFont.truetype(str(path), size)
    return ImageFont.load_default()


def main():
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    card_path = Path(sys.argv[2])
    out = Path(sys.argv[3])
    canvas = Image.new("RGB", (1280, 720), "#050810")
    card = Image.open(card_path).convert("RGB")
    card.thumbnail((420, 640))
    canvas.paste(card, (70, (720 - card.height) // 2))
    draw = ImageDraw.Draw(canvas)
    draw.text((540, 180), spec["title"], font=font(52), fill="#F5F7FC")
    draw.text((540, 260), "Рекламный ролик АТОМ", font=font(32), fill="#B9D7FF")
    draw.text((540, 330), "Карточка, видео и сайт из одной задачи", font=font(26), fill="#F5C96B")
    draw.text((540, 620), "ATOM CORE 2027", font=font(22), fill="#56D8C4")
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out, "PNG")
    print(json.dumps({"ok": True, "path": str(out)}))


if __name__ == "__main__":
    main()
