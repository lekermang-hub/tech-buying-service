#!/usr/bin/env python3
"""Original procedural ATOM artwork. No third-party photos, no paid APIs."""

from __future__ import annotations

import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "atom-ai"

PALETTE = {
    "deep": (5, 8, 16),
    "midnight": (16, 27, 50),
    "blue": (54, 126, 255),
    "silver": (185, 215, 255),
    "voice": (255, 138, 66),
    "empathy": (86, 216, 196),
    "mind": (149, 100, 244),
    "gold": (245, 201, 107),
    "light": (245, 247, 252),
}

ACCENTS = ["blue", "silver", "voice", "empathy", "mind", "gold"]


def font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ):
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def canvas(w: int, h: int, seed: int) -> Image.Image:
    rng = random.Random(seed)
    img = Image.new("RGB", (w, h), PALETTE["deep"])
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        row = lerp(PALETTE["deep"], PALETTE["midnight"], 0.35 + 0.45 * t)
        for x in range(w):
            n = rng.randint(-6, 6) if (x + y + seed) % 17 == 0 else 0
            px[x, y] = tuple(max(0, min(255, c + n)) for c in row)
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    accent = PALETTE[ACCENTS[seed % len(ACCENTS)]]
    draw.ellipse(
        (-w * 0.2, -h * 0.3, w * 0.7, h * 0.6),
        fill=accent + (38,),
    )
    draw.ellipse(
        (w * 0.45, h * 0.35, w * 1.15, h * 1.1),
        fill=PALETTE["mind"] + (28,),
    )
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    return img


def sphere(draw: ImageDraw.ImageDraw, cx, cy, r, seed, accent):
    rng = random.Random(seed)
    for i in range(90):
        a = rng.random() * math.tau
        rr = r * (0.18 + 0.82 * rng.random())
        x = cx + math.cos(a) * rr
        y = cy + math.sin(a) * rr * 0.92
        pr = 1.2 + rng.random() * 2.4
        col = accent if rng.random() > 0.35 else PALETTE["silver"]
        draw.ellipse((x - pr, y - pr, x + pr, y + pr), fill=col)
    draw.ellipse((cx - r * 0.22, cy - r * 0.22, cx + r * 0.22, cy + r * 0.22), outline=PALETTE["light"], width=2)
    draw.arc((cx - r * 1.15, cy - r * 0.28, cx + r * 1.15, cy + r * 0.28), 200, 340, fill=PALETTE["silver"], width=2)


def motif(draw, w, h, kind, seed, accent):
    rng = random.Random(seed + 9)
    if kind == "wave":
        pts = []
        for x in range(0, w, 6):
            y = h * 0.62 + math.sin(x / 28 + seed) * h * 0.08 + math.sin(x / 11) * 8
            pts.append((x, y))
        draw.line(pts, fill=accent, width=3)
    elif kind == "nodes":
        nodes = [(rng.randint(40, w - 40), rng.randint(40, h - 40)) for _ in range(8)]
        for i, a in enumerate(nodes):
            b = nodes[(i + 3) % len(nodes)]
            draw.line((a, b), fill=PALETTE["silver"], width=1)
            draw.ellipse((a[0] - 5, a[1] - 5, a[0] + 5, a[1] + 5), fill=accent)
    elif kind == "frames":
        for i in range(4):
            x = 36 + i * (w // 5)
            draw.rounded_rectangle((x, h * 0.28, x + w // 7, h * 0.72), 8, outline=accent, width=2)
    elif kind == "bars":
        for i in range(12):
            bh = 20 + rng.randint(10, int(h * 0.35))
            x = 40 + i * ((w - 80) / 12)
            draw.rectangle((x, h * 0.72 - bh, x + 10, h * 0.72), fill=accent if i % 2 == 0 else PALETTE["silver"])
    elif kind == "phone":
        pw, ph = w * 0.42, h * 0.72
        x0, y0 = (w - pw) / 2, (h - ph) / 2
        draw.rounded_rectangle((x0, y0, x0 + pw, y0 + ph), 28, outline=PALETTE["silver"], width=3)
        draw.rounded_rectangle((x0 + 16, y0 + 36, x0 + pw - 16, y0 + ph - 28), 12, outline=accent, width=2)
    elif kind == "grid":
        step = 36
        for x in range(0, w, step):
            draw.line((x, 0, x, h), fill=PALETTE["midnight"], width=1)
        for y in range(0, h, step):
            draw.line((0, y, w, y), fill=PALETTE["midnight"], width=1)
    elif kind == "icon":
        m = min(w, h)
        draw.rounded_rectangle((w * 0.18, h * 0.18, w * 0.82, h * 0.82), m * 0.12, outline=accent, width=4)


def render(spec: dict) -> Image.Image:
    w, h, seed = spec["width"], spec["height"], spec["seed"]
    img = canvas(w, h, seed)
    draw = ImageDraw.Draw(img)
    accent = PALETTE[spec["accent"]]
    motif(draw, w, h, spec["motif"], seed, accent)
    sphere(draw, w * spec["sx"], h * spec["sy"], min(w, h) * spec["sr"], seed, accent)
    if spec.get("label"):
        draw.text((24, h - 48), spec["label"], fill=PALETTE["light"], font=font(22 if w > 400 else 16))
    return img.filter(ImageFilter.SMOOTH)


def catalog() -> list[dict]:
    items = []

    def add(folder, name, role, w, h, motif_name, accent, label, sx=0.72, sy=0.42, sr=0.28):
        seed = 1000 + len(items) * 17
        items.append(
            {
                "folder": folder,
                "name": name,
                "role": role,
                "width": w,
                "height": h,
                "motif": motif_name,
                "accent": accent,
                "label": label,
                "seed": seed,
                "sx": sx,
                "sy": sy,
                "sr": sr,
            }
        )

    directions = [
        ("brand", "ATOM"),
        ("hero", "HERO"),
        ("life", "LIFE"),
        ("business", "BUSINESS"),
        ("image", "IMAGE"),
        ("video", "VIDEO"),
        ("music", "MUSIC"),
        ("dev", "DEV"),
        ("agents", "AGENTS"),
        ("research", "RESEARCH"),
        ("office", "OFFICE"),
        ("academy", "ACADEMY"),
    ]
    motifs = ["nodes", "wave", "grid", "frames", "bars", "nodes"]
    for i, (folder, label) in enumerate(directions):
        add(folder, f"direction-{folder}", "direction", 960, 540, motifs[i % len(motifs)], ACCENTS[i % 6], label)

    caps = [
        ("vision", "VISION"),
        ("memory", "MEMORY"),
        ("image", "EDIT"),
        ("video", "CUT"),
        ("music", "SCORE"),
        ("dev", "CODE"),
        ("agents", "AGENT"),
        ("research", "NOTES"),
        ("office", "DOCS"),
        ("academy", "LESSON"),
        ("life", "PLAN"),
        ("business", "BRIEF"),
    ]
    for i, (folder, label) in enumerate(caps):
        add(folder, f"capability-{folder}-a", "capability", 800, 800, motifs[i % len(motifs)], ACCENTS[i % 6], label, 0.5, 0.46, 0.3)
        add(folder, f"capability-{folder}-b", "capability", 800, 800, motifs[(i + 2) % len(motifs)], ACCENTS[(i + 2) % 6], label, 0.48, 0.5, 0.26)

    for i in range(30):
        add("showcase", f"demo-{i+1:02d}", "demo", 960, 540, motifs[i % len(motifs)], ACCENTS[i % 6], f"DEMO {i+1:02d}")

    for i in range(12):
        add("marketing", f"banner-{i+1:02d}", "ad-banner", 1200, 400, motifs[i % len(motifs)], ACCENTS[i % 6], "ATOM", 0.82, 0.5, 0.34)

    for i in range(8):
        add("mobile", f"mobile-{i+1:02d}", "mobile", 540, 960, "phone", ACCENTS[i % 6], "ATOM", 0.5, 0.42, 0.22)

    for i in range(8):
        add("business", f"business-{i+1:02d}", "business", 800, 600, "nodes", ACCENTS[i % 6], "BUSINESS")

    for i in range(8):
        add("hero", f"background-{i+1:02d}", "background", 1280, 720, "grid", ACCENTS[i % 6], "", 0.78, 0.46, 0.22)

    for i in range(10):
        add("brand", f"icon-{i+1:02d}", "icon", 256, 256, "icon", ACCENTS[i % 6], "", 0.5, 0.5, 0.28)

    return items


def main():
    specs = catalog()
    assert len(specs) == 112, len(specs)
    files = []
    total = 0
    for spec in specs:
        folder = OUT / spec["folder"]
        folder.mkdir(parents=True, exist_ok=True)
        img = render(spec)
        webp = folder / f"{spec['name']}.webp"
        img.save(webp, "WEBP", quality=74, method=6)
        size = webp.stat().st_size
        chosen = webp
        fmt = "webp"
        avif = folder / f"{spec['name']}.avif"
        try:
            img.save(avif, "AVIF", quality=48)
            if avif.stat().st_size + 800 < size:
                webp.unlink()
                chosen = avif
                fmt = "avif"
                size = avif.stat().st_size
            else:
                avif.unlink()
        except Exception:
            if avif.exists():
                avif.unlink()
        total += size
        files.append(
            {
                "path": f"/atom-ai/{spec['folder']}/{chosen.name}",
                "role": spec["role"],
                "width": spec["width"],
                "height": spec["height"],
                "format": fmt,
                "origin": "procedural original artwork in the ATOM palette; no third-party photo and no paid image API",
                "bytes": size,
            }
        )
    manifest = {
        "target": 112,
        "created": len(files),
        "missing": [],
        "totalBytes": total,
        "formats": sorted({f["format"] for f in files}),
        "files": files,
    }
    (OUT / "assets-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"created": len(files), "totalBytes": total, "formats": manifest["formats"]}))


if __name__ == "__main__":
    main()
