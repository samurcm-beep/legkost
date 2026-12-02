"""Рисует иконку «Лёгкости» (белый поварской колпак на оранжевом) во всех нужных размерах.

Запуск: python tools/make_icons.py [путь к android/app/src/main/res]
Без аргумента — только веб-иконки в web/icons; с путём — ещё и иконки/заставку Android.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
TOP, BOTTOM = (246, 138, 88), (236, 93, 48)
SS = 4  # суперсэмплинг для гладких краёв


def gradient(size):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        c = tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3))
        for x in range(size):
            px[x, y] = c
    return img


def hat(size, scale):
    """Колпак на прозрачном фоне; scale — доля ширины холста."""
    big = size * SS
    layer = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w = big * scale
    cx, cy = big / 2, big / 2 + w * 0.02
    white = (255, 255, 255, 255)
    r = w * 0.2
    for dx, dy in ((-0.27, 0.0), (0.0, -0.1), (0.27, 0.0)):
        x, y = cx + dx * w, cy - w * 0.12 + dy * w
        d.ellipse((x - r, y - r, x + r, y + r), fill=white)
    d.rounded_rectangle((cx - w * 0.33, cy - w * 0.12, cx + w * 0.33, cy + w * 0.24), radius=w * 0.06, fill=white)
    d.rounded_rectangle((cx - w * 0.36, cy + w * 0.27, cx + w * 0.36, cy + w * 0.42), radius=w * 0.05, fill=white)
    d.rectangle((cx - w * 0.33, cy + w * 0.2, cx + w * 0.33, cy + w * 0.245), fill=(255, 226, 210, 255))
    return layer.resize((size, size), Image.LANCZOS)


def icon(size, scale=0.62, radius=None, circle=False):
    base = gradient(size).convert("RGBA")
    base.alpha_composite(hat(size, scale))
    if radius is None and not circle:
        return base
    mask = Image.new("L", (size * SS, size * SS), 0)
    md = ImageDraw.Draw(mask)
    if circle:
        md.ellipse((0, 0, size * SS - 1, size * SS - 1), fill=255)
    else:
        md.rounded_rectangle((0, 0, size * SS - 1, size * SS - 1), radius=radius * SS, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(base, (0, 0), mask.resize((size, size), Image.LANCZOS))
    return out


def web_icons():
    out = ROOT / "web" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    icon(512, radius=112).save(out / "icon-512.png")
    icon(192, radius=42).save(out / "icon-192.png")
    icon(512, scale=0.48).save(out / "icon-maskable-512.png")
    icon(180).convert("RGB").save(out / "apple-touch-icon.png")
    icon(64, radius=14).save(out / "favicon-64.png")
    print("веб-иконки:", out)


def android_icons(res: Path):
    dens = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
    for name, k in dens.items():
        folder = res / f"mipmap-{name}"
        folder.mkdir(parents=True, exist_ok=True)
        s = round(48 * k)
        icon(s, radius=s * 0.22).save(folder / "ic_launcher.png")
        icon(s, circle=True).save(folder / "ic_launcher_round.png")
        f = round(108 * k)
        fg = Image.new("RGBA", (f, f), (0, 0, 0, 0))
        fg.alpha_composite(hat(f, 0.42))
        fg.save(folder / "ic_launcher_foreground.png")
    for splash in res.glob("drawable*/splash.png"):
        w, h = Image.open(splash).size
        img = Image.new("RGB", (w, h), BOTTOM)
        side = min(w, h)
        logo = icon(round(side * 0.32), radius=side * 0.07)
        img.paste(logo, ((w - logo.width) // 2, (h - logo.height) // 2), logo)
        img.save(splash)
    values = res / "values" / "ic_launcher_background.xml"
    values.parent.mkdir(parents=True, exist_ok=True)
    values.write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#EF6A3E</color>\n</resources>\n', encoding="utf-8")
    print("иконки Android:", res)


if __name__ == "__main__":
    web_icons()
    if len(sys.argv) > 1:
        android_icons(Path(sys.argv[1]))
