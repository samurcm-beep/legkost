# Лёгкость — меню на неделю под бюджет

Планировщик питания для семьи: меню на неделю под бюджет с реальными ценами **Сильпо** и **Варуса** (₴),
список покупок целыми упаковками, запасы с прошлой недели, итоги КБЖУ по каждому человеку и помощник
для правок меню (через OpenRouter, ключ вводится в приложении и хранится только на устройстве).

- **Открыть / установить на iPhone:** https://samurcm-beep.github.io/legkost/ → Safari → «Поделиться» → «На экран „Домой“».
- **APK для Android:** https://github.com/samurcm-beep/legkost/releases/latest/download/legkost.apk

## Как устроено
- `src/` — исходники (чистый JS + CSS), `data/` — цены (снимок с silpo.ua и varus.ua на 02.12.2026) и фото блюд.
- `python build.py` — собирает `dist/` (сайт и содержимое APK) и одиночный `Лёгкость.html`.
- `node --test tests/engine.test.js` — проверки движка.
- `android/` — оболочка Capacitor. APK собирает GitHub Actions (`.github/workflows/build.yml`) при каждом push в `main`.

Фото блюд — с [Unsplash](https://unsplash.com) (Unsplash License), id снимков в `data/photos/unsplash_ids.txt`.
Цены — ориентир на дату снимка, в магазине могут отличаться.
