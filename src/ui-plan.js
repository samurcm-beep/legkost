// ===== Загрузка, рецепт, готовка по шагам, список покупок =====
function storeObj() { return STORES.find((s) => s.id === (S.ans.store || 'silpo')); }
function slotLabel(it) { return DAYS[it.d] + ' · ' + MEAL_NAME[it.m]; }

// ---------- загрузка ----------
SCREENS.loading = () => '<div class="view"><div class="loading"><div class="orbit-box"><div class="orbit">' +
  ORBIT.map((e, i) => '<span class="emo" style="transform:rotate(' + i * 45 + 'deg) translate(94px) rotate(' + -i * 45 + 'deg)">' + e + '</span>').join('') +
  '</div><div class="applogo emo">👩‍🍳</div></div><div class="wordmark">Лёгкость</div><div class="status" id="lStatus">' + LOADING_STEPS[0] +
  '</div><div class="steps">' + LOADING_STEPS.map((s, i) => '<div class="lstep ' + (i ? 'wait' : 'cur') + '" id="ls' + i + '"><i></i>' + s + '</div>').join('') + '</div></div></div>';
SCREENS.loadingAfter = () => {
  const c = ctx();
  const budget = S.ans.budget || getRange().def;
  const fp = fitPlan(c, budget);
  S.plan = {
    items: fp.items, extras: [], budget, fresh: true,
    pantry: JSON.parse(JSON.stringify(S.pantry || {})), start: S.nextStart || mondayIso(new Date()),
  };
  S.nextStart = null;
  S.checked = {};
  S.undo = {};
  UI.day = null;
  save();
  let i = 0;
  const tick = () => {
    const el = document.getElementById('ls' + i);
    if (!el) return;
    el.className = 'lstep done';
    el.querySelector('i').innerHTML = IC.ok;
    i += 1;
    if (i < LOADING_STEPS.length) {
      document.getElementById('ls' + i).className = 'lstep cur';
      document.getElementById('lStatus').textContent = LOADING_STEPS[i];
      setTimeout(tick, 620);
    } else {
      setTimeout(() => go('week', 'in'), 450);
    }
  };
  setTimeout(tick, 700);
};

// ---------- рецепт ----------
ACT.openRecipe = (v) => {
  UI.ri = +v;
  UI.rid = S.plan.items[+v].r;
  UI.portions = Math.max(1, Math.round(ctx().portions));
  UI.tab = 'ing';
  UI.units = false;
  go('recipe', 'in');
};
function act(a, icon, label, on) {
  return '<button class="act ' + (on ? 'on' : '') + '" data-a="' + a + '"><i>' + icon + '</i>' + label + '</button>';
}
function ingList(c, r) {
  const inf = c.info[r.id];
  return '<div class="portions"><div class="stepper"><button class="pm" data-a="port" data-v="-1" ' + (UI.portions <= 1 ? 'disabled' : '') + ' aria-label="Меньше порций">−</button><b>' +
    UI.portions + ' ' + plural(UI.portions, 'порция', 'порции', 'порций') + '</b><button class="pm coral" data-a="port" data-v="1" ' + (UI.portions >= 12 ? 'disabled' : '') +
    ' aria-label="Больше порций">+</button></div><button class="units ' + (UI.units ? 'on' : '') + '" data-a="units">⇄ Единицы</button></div>' +
    inf.ing.map(([pid, q]) => { const home = c.home.includes(pid);
      return '<div class="ingr ' + (home ? 'home' : '') + '"><span class="emo">' + pEmo(pid) + '</span><span><b>' + fmtQty(pid, q * UI.portions, UI.units) + '</b> · ' +
        PRODUCTS[pid].n + (home ? ' <small>· есть дома</small>' : '') + '</span></div>'; }).join('') +
    '<div class="pantry">Соль, перец, специи и сахар — по вкусу, в корзину не входят.</div>';
}
function portionsNote(c) {
  const it = S.plan.items[UI.ri];
  if (!it || it.r !== UI.rid) return '';
  const eaters = slotEaters(c, it);
  if (!eaters.length) return '<p class="sub" style="margin:-6px 0 12px">В этот приём никто не ест общее блюдо — готовить не нужно.</p>';
  return '<p class="sub" style="margin:-6px 0 12px">Едят: ' + eaters.map((p) => esc(p.name) + ' ×' + fmtK(personK(p))).join(', ') + '.</p>';
}
SCREENS.recipe = () => {
  const c = ctx();
  const r = RMAP[UI.rid];
  const inf = c.info[r.id];
  const rating = S.rating[r.id] || 0;
  const body = UI.tab === 'ing' ? ingList(c, r) : '<button class="go-steps" data-a="cookStart">▶ Готовить по шагам</button>' +
    r.st.map((s, i) => '<div class="step"><i>' + (i + 1) + '</i><span>' + esc(s) + '</span></div>').join('');
  return '<div class="view"><div class="scroll ' + animCls() + '" style="padding:0 0 30px"><div class="hero"><img src="' + photo(r.id) + '" alt="' + esc(r.n) +
    '"><button class="round" data-a="toWeek" aria-label="Назад">' + IC.back + '</button></div><div class="rcard"><h1>' + esc(r.n) + '</h1>' + portionsNote(c) + '<div class="acts">' +
    act('saveR', S.saved[r.id] ? IC.markOn : IC.mark, S.saved[r.id] ? 'Сохранено' : 'Сохранить', S.saved[r.id]) + act('inPlan', IC.cal, 'В плане') +
    act('products', IC.cart, 'Продукты') + act('share', IC.share, 'Поделиться') + '</div>' +
    '<div class="kbju-h"><span class="cap">КБЖУ · на взрослую порцию</span><b>' + inf.kcal + '<small>ккал</small></b></div><div class="segs"><i style="flex:' + Math.max(0.5, inf.p) +
    ';background:#d9493a"></i><i style="flex:' + Math.max(0.5, inf.c) + ';background:#3e9b5b"></i><i style="flex:' + Math.max(0.5, inf.f) + ';background:#f0a04b"></i></div>' +
    '<div class="legend"><span class="lp"><b>' + inf.p + ' г</b> белки</span><span class="lc"><b>' + inf.c + ' г</b> углеводы</span><span class="lf"><b>' + inf.f + ' г</b> жиры</span></div>' +
    '<div class="about"><div class="cap">О рецепте</div><div class="t1">Подготовка: ' + r.t[0] + ' мин | Готовка: ' + r.t[1] + ' мин</div></div>' +
    '<div class="cooked"><button data-a="cooked" class="' + (S.cooked[r.id] ? 'on' : '') + '"><span class="radio"></span>' + (S.cooked[r.id] ? 'Приготовлено' : 'Отметить приготовленным') +
    '</button><div class="stars">' + [1, 2, 3, 4, 5].map((n) => '<button data-a="rate" data-v="' + n + '" class="' + (n <= rating ? 'on' : '') + '" aria-label="Оценка ' + n + '">★</button>').join('') +
    '</div></div><div class="tabs"><button data-a="tab" data-v="ing" class="' + (UI.tab === 'ing' ? 'on' : '') + '">Ингредиенты</button><button data-a="tab" data-v="steps" class="' +
    (UI.tab === 'steps' ? 'on' : '') + '">Приготовление</button></div>' + body + '</div></div></div>';
};
ACT.tab = (v) => { UI.tab = v; rerenderKeepScroll(); };
ACT.port = (v) => { UI.portions = Math.max(1, Math.min(12, UI.portions + +v)); rerenderKeepScroll(); };
ACT.units = () => { UI.units = !UI.units; rerenderKeepScroll(); };
ACT.saveR = () => {
  S.saved[UI.rid] = !S.saved[UI.rid];
  save(); rerenderKeepScroll();
  toast(S.saved[UI.rid] ? 'Сохранили рецепт' : 'Убрали из сохранённых');
};
ACT.inPlan = () => {
  const where = S.plan.items.filter((it) => it.r === UI.rid).map(slotLabel);
  toast('В плане: ' + where.join(', '));
};
ACT.cooked = () => { S.cooked[UI.rid] = !S.cooked[UI.rid]; save(); rerenderKeepScroll(); };
ACT.rate = (v) => { S.rating[UI.rid] = +v === S.rating[UI.rid] ? 0 : +v; save(); rerenderKeepScroll(); };
ACT.products = () => {
  const c = ctx();
  const r = RMAP[UI.rid];
  let sum = 0;
  const rows = c.info[r.id].ing.map(([pid, q]) => {
    const qty = q * UI.portions;
    const home = c.home.includes(pid);
    const cost = home ? 0 : priceFor(pid, priceOf(c.store, pid).p, qty);
    sum += cost;
    return '<div class="item"><div class="ico"><span class="emo">' + pEmo(pid) + '</span></div><div class="grow"><div class="t1">' + PRODUCTS[pid].n + '</div><div class="t2">' +
      fmtQty(pid, qty) + (home ? ' · есть дома' : '') + '</div></div><div class="pr">' + (home ? '—' : money(cost)) + '</div></div>';
  }).join('');
  openSheet('<h2>Продукты для блюда</h2><p class="sub">' + esc(r.n) + ' · ' + UI.portions + ' ' + plural(UI.portions, 'порция', 'порции', 'порций') + ' · цены ' + storeObj().n +
    '. Это стоимость того, что уйдёт в блюдо; в магазине продукты покупаются целыми упаковками — это учтено в списке покупок.</p><div class="card gcard">' + rows +
    '</div><div class="sumbar">Продукты в блюде: <b>' + money(sum) + '</b></div>');
};
ACT.share = async () => {
  const c = ctx();
  const r = RMAP[UI.rid];
  const text = r.n + '\n\nИнгредиенты на ' + UI.portions + ' ' + plural(UI.portions, 'порцию', 'порции', 'порций') + ':\n' +
    c.info[r.id].ing.map(([pid, q]) => '• ' + PRODUCTS[pid].n + ' — ' + fmtQty(pid, q * UI.portions)).join('\n') +
    '\n\nПриготовление:\n' + r.st.map((s, i) => i + 1 + '. ' + s).join('\n') + '\n\n— Лёгкость, меню на неделю под бюджет';
  if (navigator.share) {
    try { await navigator.share({ title: r.n, text }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
  }
  copyText(text, 'Рецепт скопирован');
};

// ---------- готовка по шагам ----------
function renderCook() {
  const r = RMAP[UI.rid];
  const i = UI.cook;
  const last = i === r.st.length - 1;
  $ovl.innerHTML = '<div class="cook"><div class="cook-top"><span class="cook-num">Шаг ' + (i + 1) + ' из ' + r.st.length + '</span><button class="round" data-a="cookClose" aria-label="Закрыть">' +
    IC.close + '</button></div><div class="cook-body"><div class="big">' + (i + 1) + '</div><p>' + esc(r.st[i]) + '</p></div><div class="dots">' +
    r.st.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div><div class="cook-nav"><button class="btn2" data-a="cookPrev" ' + (i ? '' : 'disabled') +
    '>Назад</button><button class="cta" data-a="cookNext">' + (last ? 'Готово!' : 'Дальше') + '</button></div></div>';
}
ACT.cookStart = () => { UI.cook = 0; renderCook(); };
ACT.cookPrev = () => { if (UI.cook > 0) { UI.cook -= 1; renderCook(); } };
ACT.cookClose = () => { UI.cook = null; closeSheet(); };
ACT.cookNext = () => {
  const r = RMAP[UI.rid];
  if (UI.cook < r.st.length - 1) { UI.cook += 1; renderCook(); return; }
  UI.cook = null;
  closeSheet();
  S.cooked[UI.rid] = true;
  save(); rerenderKeepScroll();
  toast('Приятного аппетита! Отметили как приготовленное');
};

// ---------- список покупок: целые упаковки ----------
function personName(id) {
  if (id === 'all') return 'все';
  const p = S.ans.people.find((x) => x.id === id);
  return p ? p.name : '—';
}
function itemRow(row) {
  const done = S.checked[row.pid];
  const sub = ['в меню ' + fmtAmount(row.pid, row.need)];
  if (row.have > 0) sub.push('из запасов ' + fmtAmount(row.pid, Math.min(row.have, row.need)));
  const fresh = row.left - Math.max(0, row.have - row.need);
  if (fresh > 0.5) sub.push('в запасы ' + fmtAmount(row.pid, fresh));
  return '<button class="item ' + (done ? 'done' : '') + '" data-a="check" data-v="' + row.pid + '"><div class="ico"><span class="emo">' + pEmo(row.pid) + '</span></div><div class="grow"><div class="t1">' +
    PRODUCTS[row.pid].n + '</div><div class="buy">' + fmtBuy(row.pid, row.buy) + '</div><div class="t2">' + sub.join(' · ') +
    (row.na ? ' · <span class="na">нет онлайн, цена по Сильпо</span>' : '') + '</div></div><div class="pr">' + money(row.cost) +
    (row.disc > 0 ? '<small>акция −' + row.disc + '%</small>' : '') + '</div></button>';
}
function plainRow(pid, sub) {
  return '<div class="item"><div class="ico"><span class="emo">' + pEmo(pid) + '</span></div><div class="grow"><div class="t1">' + PRODUCTS[pid].n + '</div><div class="t2">' + sub + '</div></div></div>';
}
SCREENS.list = () => {
  const c = ctx();
  const rows = purchases(c, S.plan);
  const buy = rows.filter((r) => r.buy.qty > 0);
  const fromStock = rows.filter((r) => !r.home && r.buy.qty === 0);
  const home = rows.filter((r) => r.home);
  const own = customItems(S.plan);
  const total = buy.reduce((a, r) => a + r.cost, 0) + own.reduce((a, x) => a + x.cost, 0);
  const saved = buy.reduce((a, r) => a + r.save, 0);
  const leftVal = rows.reduce((a, r) => a + priceFor(r.pid, priceOf(c.store, r.pid).p, Math.max(0, r.left - Math.max(0, r.have - r.need))), 0);
  const st = storeObj();
  const groups = GROUPS.map(([g, title]) => {
    const gr = buy.filter((r) => PRODUCTS[r.pid].g === g).sort((a, b) => PRODUCTS[a.pid].n.localeCompare(PRODUCTS[b.pid].n, 'ru'));
    return gr.length ? '<div class="grp">' + title + '</div><div class="card gcard">' + gr.map(itemRow).join('') + '</div>' : '';
  }).join('');
  const ownHtml = own.length ? '<div class="grp">Своё и сверх меню</div><div class="card gcard">' + own.map((x) => '<div class="item"><div class="ico"><span class="emo">🛍️</span></div><div class="grow"><div class="t1">' +
    esc(x.n) + '</div><div class="t2">' + DAYS[x.d] + ' · ' + esc(personName(x.who)) + ' · цена — оценка помощника</div></div><div class="pr">~' + money(x.cost) + '</div></div>').join('') + '</div>' : '';
  const stockHtml = fromStock.length ? '<div class="grp">Берём из запасов</div><div class="card gcard">' +
    fromStock.map((r) => plainRow(r.pid, 'в меню ' + fmtAmount(r.pid, r.need) + ' · в запасах ' + fmtAmount(r.pid, r.have))).join('') + '</div>' : '';
  const homeHtml = home.length ? '<div class="grp">Уже есть дома</div><div class="card gcard">' + home.map((r) => plainRow(r.pid, 'понадобится ' + fmtAmount(r.pid, r.need))).join('') + '</div>' : '';
  const n = buy.length + own.length;
  return '<div class="view"><div class="list-top"><button class="round" data-a="toWeek" aria-label="Назад">' + IC.back + '</button><div class="grow"><h1>Список покупок</h1><div class="t2">' +
    n + ' ' + plural(n, 'позиция', 'позиции', 'позиций') + ' · ' + st.n + ' · ' + money(total) + '</div></div><button class="round" data-a="copyList" aria-label="Скопировать список">' +
    IC.copy + '</button></div><div class="scroll ' + animCls() + '">' + groups + ownHtml + stockHtml + homeHtml + '<div class="sumbar">К оплате <b>' + money(total) + '</b>' +
    (saved >= 1 ? ' · по акциям экономия <b>' + money(saved) + '</b>' : '') + (leftVal >= 1 ? '<br>Из купленного останется в запасах на ~<b>' + money(leftVal) + '</b> — учтём на следующей неделе.' : '') +
    '<br>Цены ' + st.n + ' с ' + st.site + ' на ' + PRICE_DATE + ', в магазине могут отличаться. <u data-a="priceSrc" style="cursor:pointer;color:#a8362b">Откуда цены</u></div></div></div>';
};
ACT.check = (pid) => { S.checked[pid] = !S.checked[pid]; save(); rerenderKeepScroll(); };
ACT.copyList = () => {
  const c = ctx();
  const rows = purchases(c, S.plan).filter((r) => r.buy.qty > 0);
  const own = customItems(S.plan);
  const text = 'Список покупок (' + storeObj().n + ')\n' + GROUPS.map(([g, title]) => {
    const gr = rows.filter((r) => PRODUCTS[r.pid].g === g);
    return gr.length ? '\n' + title + ':\n' + gr.map((r) => '☐ ' + PRODUCTS[r.pid].n + ' — ' + fmtBuy(r.pid, r.buy)).join('\n') : '';
  }).join('') + (own.length ? '\n\nСвоё:\n' + own.map((x) => '☐ ' + x.n).join('\n') : '') +
    '\n\nИтого ~' + money(rows.reduce((a, r) => a + r.cost, 0) + own.reduce((a, x) => a + x.cost, 0));
  copyText(text, 'Список скопирован');
};
ACT.priceSrc = () => {
  const c = ctx();
  const st = storeObj();
  const rows = purchases(c, S.plan).filter((r) => !r.home).sort((a, b) => PRODUCTS[a.pid].n.localeCompare(PRODUCTS[b.pid].n, 'ru'));
  openSheet('<h2>Откуда цены</h2><p class="sub">Цены и размеры упаковок сняты с ' + st.site + ' на ' + PRICE_DATE +
    '. Для каждого продукта взят обычный товар из поиска сайта. На вес продаются мясо, овощи и фрукты — их считаем штуками или с минимальным весом.</p>' +
    rows.map((r) => { const pr = priceOf(c.store, r.pid);
      return '<div class="src-row"><span>' + PRODUCTS[r.pid].n + '</span><span>' + esc(r.sample || '') + '<br><b style="color:#1d1b19">' + money(pr.p) + (PRODUCTS[r.pid].u === 'pcs' ? '/шт' : '/кг') +
        '</b>' + (r.na ? ' · в ' + st.n + ' онлайн нет, взята цена Сильпо' : '') + '</span></div>'; }).join(''));
};
