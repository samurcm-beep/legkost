"""Собирает приложение «Лёгкость» в один HTML-файл.

Берёт исходники из src/, цены из data/prices_*.txt и фото из data/photos/,
вшивает всё внутрь и пишет «Лёгкость.html» рядом со скриптом.
Запуск: python build.py
"""
import base64
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DATA = ROOT / "data"
WEB = ROOT / "web"
OUT = ROOT / "Лёгкость.html"
DIST = ROOT / "dist"
JS_ORDER = ["data.js", "recipes.js", "engine.js", "shop.js", "ai.js", "ui-core.js", "ui-onboarding.js", "ui-plan.js",
            "ui-week.js", "ui-system.js", "ui-chat.js"]
PWA_HEAD = """<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" href="icons/favicon-64.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Лёгкость">
<meta name="apple-mobile-web-app-status-bar-style" content="default">"""


PACK_UNITS = {"г": 1, "мл": 1, "кг": 1000, "л": 1000, "шт": 1}


def parse_pack(text: str, where: str):
    """'w' — на вес; '400г', '1кг', '850мл', '1л', '10шт' — размер упаковки в г (мл ≈ г) или штуках."""
    if text == "w":
        return "w"
    match = re.fullmatch(r"([\d.]+)\s*(г|мл|кг|л|шт)", text)
    if not match:
        raise ValueError(f"{where}: непонятная упаковка «{text}»")
    return round(float(match.group(1)) * PACK_UNITS[match.group(2)], 3)


def parse_prices(path: Path) -> dict:
    """Строка: id | цена (кг или шт, NA — нет) | цена без акции | упаковка | товар-образец."""
    prices = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        if len(parts) != 5:
            raise ValueError(f"{path.name}: неверная строка: {line}")
        pid, price, old, pack, sample = parts
        if price.upper() == "NA":
            prices[pid] = {"na": True, "s": sample}
            continue
        value = float(price.split("/")[0])
        entry = {"p": value, "s": sample, "k": parse_pack(pack, f"{path.name}:{pid}")}
        if pack.endswith("шт"):
            entry["pcs"] = True
        if old:
            entry["old"] = float(old)
        prices[pid] = entry
    return prices


def load_photos() -> dict:
    photos = {}
    for img in sorted((DATA / "photos").glob("*.jpg")):
        b64 = base64.b64encode(img.read_bytes()).decode("ascii")
        photos[img.stem] = "data:image/jpeg;base64," + b64
    return photos


def check(js: str, prices: dict, photos: dict) -> list:
    """Проверки целостности: у рецептов есть фото, у продуктов — цены в обоих магазинах."""
    problems = []
    products = set(re.findall(r"^  (\w+): \{ n: '", js, flags=re.M))
    pcs_products = set(re.findall(r"^  (\w+): \{ n: .*u: 'pcs'", js, flags=re.M))
    recipe_ids = re.findall(r"\{ id: '([bms]\d+)', n:", js)
    used = set(re.findall(r"\['([a-z_]+)', [\d.]+(?:, 1)?\]", js))
    for rid in recipe_ids:
        if rid not in photos:
            problems.append(f"нет фото для рецепта {rid}")
    for pid in sorted(used - products):
        problems.append(f"ингредиент {pid} не описан в PRODUCTS")
    for store, table in prices.items():
        for pid in sorted(products):
            if pid not in table:
                problems.append(f"{store}: нет цены для {pid}")
            elif store == "silpo" and not isinstance(table[pid].get("p"), float):
                # цены Сильпо — запасные для всех магазинов, без них стоимость станет NaN
                problems.append(f"silpo: у {pid} нет числовой цены (NA тут нельзя)")
        for pid, entry in table.items():
            if entry.get("pcs") and pid not in pcs_products:
                problems.append(f"{store}: у {pid} упаковка в штуках, а продукт считается в граммах")
            if pid in pcs_products and "p" in entry and entry.get("k") != "w" and not entry.get("pcs"):
                problems.append(f"{store}: у {pid} упаковка в граммах, а продукт считается в штуках")
            if "old" in entry and "p" in entry and entry["old"] < entry["p"]:
                problems.append(f"{store}: у {pid} цена без акции меньше акционной")
    if len(set(recipe_ids)) != len(recipe_ids):
        problems.append("повторяются id рецептов")
    return problems


def build_dist(html: str) -> None:
    """Папка dist: сайт для GitHub Pages и содержимое APK (index.html + манифест + офлайн-кеш + иконки)."""
    if DIST.exists():
        shutil.rmtree(DIST)
    (DIST / "icons").mkdir(parents=True)
    (DIST / "index.html").write_text(html, encoding="utf-8", newline="\n")
    version = hashlib.sha256(html.encode("utf-8")).hexdigest()[:12]
    sw = (WEB / "sw.js").read_text(encoding="utf-8").replace("__VERSION__", version)
    (DIST / "sw.js").write_text(sw, encoding="utf-8", newline="\n")
    shutil.copy(WEB / "manifest.webmanifest", DIST / "manifest.webmanifest")
    for icon in (WEB / "icons").glob("*.png"):
        shutil.copy(icon, DIST / "icons" / icon.name)
    (DIST / ".nojekyll").write_text("", encoding="utf-8")


def main() -> int:
    js = "\n".join((SRC / name).read_text(encoding="utf-8") for name in JS_ORDER)
    prices = {
        "silpo": parse_prices(DATA / "prices_silpo.txt"),
        "varus": parse_prices(DATA / "prices_varus.txt"),
    }
    photos = load_photos()
    problems = check(js, prices, photos)
    if problems:
        print("Сборка остановлена:\n  " + "\n  ".join(problems))
        return 1
    html = (SRC / "index.template.html").read_text(encoding="utf-8")
    html = html.replace("/*CSS*/", (SRC / "styles.css").read_text(encoding="utf-8"))
    html = html.replace("/*PRICES*/", "const PRICES = " + json.dumps(prices, ensure_ascii=False) + ";")
    html = html.replace("/*PHOTOS*/", "const PHOTOS = " + json.dumps(photos) + ";")
    html = html.replace("/*JS*/", js)
    OUT.write_text(html.replace("<!--PWA-->", ""), encoding="utf-8", newline="\n")
    build_dist(html.replace("<!--PWA-->", PWA_HEAD))
    size_mb = OUT.stat().st_size / 1024 / 1024
    print(f"Готово: {OUT.name}, {size_mb:.1f} МБ, рецептов {len(photos)}, "
          f"цен Сильпо {len(prices['silpo'])}, Варуса {len(prices['varus'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
