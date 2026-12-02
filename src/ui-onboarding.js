// ===== Опрос: 12 шагов =====
const BADGE = '<span class="badge">' + IC.ok + '</span>';

function topBar(i, total) {
  const pct = (((i + 1) / total) * 100).toFixed(1);
  return '<div class="top"><button class="round" data-a="back" aria-label="Назад" ' + (i === 0 ? 'disabled' : '') + '>' + IC.back +
    '</button><div class="brand"><b>Лёгкость</b><div class="prog"><i style="width:' + pct + '%"></i></div></div><span></span></div>';
}
function tile(o, on, act, sub) {
  return '<button class="card tile tap ' + (on ? 'sel' : '') + '" data-a="' + act + '" data-v="' + o.id + '"><span class="emo">' +
    emo(o.e, o.fb) + '</span><div class="t1">' + o.n + '</div><div class="t2">' + (sub || o.s) + '</div>' + (on ? BADGE : '') + '</button>';
}
function rangeHtml(id, min, max, step, val, label) {
  const k = Math.min(1, Math.max(0, (val - min) / (max - min)));
  const pos = 'calc(17px + (100% - 34px) * ' + k.toFixed(4) + ')';
  return '<div class="range" id="' + id + 'Box"><div class="track"></div><div class="fill" style="width:' + pos + '"></div>' +
    '<div class="thumb" style="left:' + pos + '"></div><input type="range" min="' + min + '" max="' + max + '" step="' + step +
    '" value="' + Math.min(max, Math.max(min, val)) + '" data-i="' + id + '" aria-label="' + label + '"></div>';
}
function moveRange(id, min, max, val) {
  const box = document.getElementById(id + 'Box');
  if (!box) return;
  const k = Math.min(1, Math.max(0, (val - min) / (max - min)));
  const pos = 'calc(17px + (100% - 34px) * ' + k.toFixed(4) + ')';
  box.querySelector('.fill').style.width = pos;
  box.querySelector('.thumb').style.left = pos;
}
function changed() { resetCtx(); }
function toggleIn(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }

// ---------- кухня (SVG) ----------
function okMark(x, y) {
  return '<g class="ok"><circle cx="' + x + '" cy="' + y + '" r="9" fill="#EF6A3E" stroke="#fff" stroke-width="2"/><path d="M' + (x - 4) + ' ' + y +
    'l3 3l5-6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>';
}
function ap(id, shapes, x, y) {
  const on = S.ans.app.includes(id);
  return '<g class="ap ' + (on ? 'on' : '') + '" data-a="appl" data-v="' + id + '" role="button" aria-pressed="' + on + '"><title>' + APPLIANCES[id] + '</title>' + shapes + okMark(x, y) + '</g>';
}
function kitchenSvg() {
  const burner = (cx) => '<circle cx="' + cx + '" cy="200" r="8" fill="none" stroke="#F3EBDD" stroke-width="2.5"/>';
  return '<svg class="kitchen" viewBox="0 0 340 300" aria-label="Кухня">' +
    '<rect x="8" y="104" width="324" height="7" rx="3" fill="#E9DDC8"/><rect x="8" y="214" width="324" height="7" rx="3" fill="#E9DDC8"/>' +
    ap('microwave', '<rect x="16" y="46" width="102" height="56" rx="9" fill="#1F2330"/><rect x="24" y="54" width="64" height="40" rx="5" fill="#363C4E"/>' +
      '<rect x="28" y="58" width="22" height="32" rx="3" fill="#4A5166" opacity=".6"/><circle cx="103" cy="62" r="4" fill="#F3EBDD"/>' +
      '<circle cx="103" cy="76" r="4" fill="#F3EBDD"/><rect x="97" y="86" width="12" height="4" rx="2" fill="#EF6A3E"/>', 112, 48) +
    ap('toaster', '<rect x="141" y="60" width="14" height="14" rx="3" fill="#E8955F"/><rect x="164" y="60" width="14" height="14" rx="3" fill="#E8955F"/>' +
      '<rect x="130" y="70" width="60" height="32" rx="12" fill="#D8CDBB"/><rect x="186" y="80" width="8" height="6" rx="2" fill="#B5A993"/>', 186, 62) +
    ap('blender', '<path d="M208 30h30l-4 50h-22z" fill="#F4EEE4" stroke="#D6CCBB" stroke-width="2"/><path d="M211 58h24l-2 22h-20z" fill="#F0885A"/>' +
      '<rect x="209" y="22" width="28" height="9" rx="3" fill="#1F2330"/><rect x="204" y="80" width="38" height="22" rx="6" fill="#1F2330"/>' +
      '<circle cx="223" cy="91" r="4" fill="#F3EBDD"/>', 242, 24) +
    ap('grill', '<rect x="286" y="68" width="14" height="7" rx="3" fill="#2F2925"/><path d="M256 86q36-20 72 0z" fill="#3A322D"/>' +
      '<rect x="256" y="84" width="72" height="18" rx="7" fill="#5A4E44"/><rect x="264" y="91" width="56" height="3" rx="1.5" fill="#7B6E64"/>', 324, 70) +
    ap('airfryer', '<rect x="22" y="128" width="72" height="84" rx="20" fill="#1F2330"/><circle cx="58" cy="150" r="9" fill="#2F3546" stroke="#F3EBDD" stroke-width="2"/>' +
      '<rect x="34" y="172" width="48" height="26" rx="8" fill="#2F3546"/><rect x="48" y="181" width="20" height="5" rx="2.5" fill="#F3EBDD"/>', 90, 130) +
    ap('stove', '<rect x="106" y="188" width="130" height="24" rx="8" fill="#1F2330"/>' + burner(138) + burner(171) + burner(204), 232, 186) +
    ap('multicooker', '<rect x="281" y="150" width="12" height="8" rx="3" fill="#B5A993"/><path d="M256 170q31-22 62 0z" fill="#EFE6D6"/>' +
      '<rect x="252" y="166" width="70" height="46" rx="16" fill="#D8CDBB"/><rect x="274" y="182" width="26" height="13" rx="4" fill="#1F2330"/>' +
      '<circle cx="287" cy="188.5" r="2.5" fill="#EF6A3E"/>', 320, 156) +
    '<rect x="8" y="226" width="96" height="70" rx="6" fill="#F7F1E6" stroke="#EADFCB"/><rect x="44" y="236" width="24" height="4" rx="2" fill="#D8CDBB"/>' +
    '<rect x="236" y="226" width="96" height="70" rx="6" fill="#F7F1E6" stroke="#EADFCB"/><rect x="272" y="236" width="24" height="4" rx="2" fill="#D8CDBB"/>' +
    ap('oven', '<rect x="112" y="226" width="116" height="70" rx="6" fill="#D8CDBB"/><rect x="122" y="232" width="96" height="6" rx="3" fill="#F3EBDD"/>' +
      '<rect x="124" y="244" width="92" height="44" rx="6" fill="#1F2330"/><rect x="128" y="248" width="30" height="36" rx="3" fill="#2F3546"/>', 222, 230) +
    '</svg>';
}

// ---------- шаги ----------
const STEPS = [
  { id: 'store',
    body: () => '<h1>Где ты покупаешь продукты?</h1><div class="loc"><span class="emo">📍</span>Украина · <u data-a="country">сменить страну</u></div><div class="stores">' +
      STORES.map((s) => '<button class="card store tap ' + (S.ans.store === s.id ? 'sel' : '') + (s.on ? '' : ' off') + '" data-a="store" data-v="' + s.id +
        '"><div class="logo" style="background:' + s.bg + ';color:' + (s.fg || '#fff') + ';font-size:' + (s.fs || 20) + 'px">' + s.l + '</div><span>' + s.n +
        '</span>' + (s.on ? '' : '<em class="soon">скоро</em>') + '</button>').join('') +
      '</div><p class="sub" style="margin-top:16px;font-size:12px">Считаем по реальным ценам Сильпо и Варуса с их сайтов на ' + PRICE_DATE + '.</p>',
    cta: () => ({ label: 'Выбрать магазин', dis: !S.ans.store }) },
  { id: 'who',
    body: () => '<h1>Кто будет есть?</h1><p class="sub">Блюда общие, но у каждого своя порция — и свой подсчёт КБЖУ за день и неделю.</p>' + peopleEditor() +
      '<p class="sub" style="margin-top:12px;font-size:12px">Нажми на имя, чтобы переименовать. Порция ×1 — обычная взрослая, ×0,5 — детская.</p>',
    cta: () => ({ label: 'Дальше', dis: !S.ans.people.length }) },
  { id: 'meals',
    body: () => '<h1>Какие приёмы пищи?</h1><p class="sub">Отметь, что планировать на каждую неделю.</p><div class="list">' +
      MEALS.map((m) => { const on = S.ans.meals[m.id];
        return '<button class="card opt tap ' + (on ? 'sel' : '') + '" data-a="meal" data-v="' + m.id + '"><div class="ico" style="background:' + m.bg + '"><span class="emo">' + m.e +
          '</span></div><div class="grow"><div class="t1">' + m.n + '</div><div class="t2">' + m.s + '</div></div><span class="check">' + (on ? IC.ok : '') + '</span></button>'; }).join('') + '</div>',
    cta: () => ({ label: 'Дальше', dis: !Object.values(S.ans.meals).some(Boolean) }) },
  { id: 'days',
    body: () => { const n = S.ans.days.length;
      return '<h1>В какие дни готовишь?</h1><p class="sub">Спланируем блюда только на те дни, что ты выберешь.</p><div class="days">' +
        DAYS.map((d, i) => { const on = S.ans.days.includes(i);
          return '<button class="card day tap ' + (on ? 'sel' : '') + '" data-a="day" data-v="' + i + '"><span>' + d + '</span><span class="dot">' + (on ? IC.ok : '') + '</span></button>'; }).join('') +
        '</div><div class="hint">' + (n ? 'Планируем ' + n + ' ' + plural(n, 'день', 'дня', 'дней') + ' на этой неделе' : 'Выбери хотя бы один день') + '</div>' +
        '<div class="chips center" style="margin-top:14px"><button class="fchip" data-a="days" data-v="work">Будни</button><button class="fchip" data-a="days" data-v="all">Вся неделя</button></div>'; },
    cta: () => ({ label: 'Дальше', dis: !S.ans.days.length }) },
  { id: 'kitchen',
    body: () => '<h1>Что есть на кухне?</h1><p class="sub">Нажми на технику, которая у тебя есть, — предложим только те рецепты, что получится приготовить.</p>' + kitchenSvg() +
      '<div class="chips center">' + (S.ans.app.length ? S.ans.app.map((a) => '<span class="tag">' + APPLIANCES[a] + '</span>').join('') :
        '<span class="tag grey">Ничего не выбрано — подойдут любые рецепты</span>') + '</div>',
    cta: () => ({ label: S.ans.app.length ? 'Дальше' : 'Пропустить', dis: false }) },
  { id: 'diet',
    body: () => '<h1>Как ты питаешься?</h1><div class="grid2">' + DIETS.map((d) => tile(d, S.ans.diet === d.id, 'diet')).join('') + '</div>',
    cta: () => ({ label: 'Дальше', dis: !S.ans.diet }) },
  { id: 'styles',
    body: () => '<h1>Что тебе ближе?</h1><p class="sub">Можно выбрать несколько — такие блюда будут чаще.</p><div class="grid2">' +
      STYLES.map((s) => tile(s, S.ans.styles.includes(s.id), 'style')).join('') + '</div>',
    cta: () => ({ label: 'Дальше', dis: false }) },
  { id: 'cal',
    body: () => { const c = S.ans.cal;
      const goals = S.ans.people.filter((p) => p.goal).map((p) => esc(p.name) + ' ' + NF.format(p.goal.kcal)).join(' · ');
      return '<h1>Считаешь калории?</h1><p class="sub">Итоги КБЖУ по каждому человеку будут в любом случае, а с целью меню подстроится под неё.</p><div class="list">' +
        '<button class="card choice tap ' + (c && !c.on ? 'sel' : '') + '" data-a="cal" data-v="no"><span class="emo">🍴</span><div class="grow"><div class="t1">Нет, без подсчётов</div><div class="t2">Сытные сбалансированные блюда. Никаких цифр.</div></div><span class="radio"></span></button>' +
        '<button class="card choice tap ' + (c && c.on ? 'sel' : '') + '" data-a="cal" data-v="yes"><span class="emo">🎯</span><div class="grow"><div class="t1">Да, у меня есть цель</div><div class="t2">Задай калории, белки, жиры и углеводы за пару секунд.</div>' +
        (c && c.on && goals ? '<span class="goal-chip">' + goals + ' ккал · изменить</span>' : '') + '</div><span class="radio"></span></button></div>'; },
    cta: () => ({ label: 'Дальше', dis: !S.ans.cal }) },
  { id: 'allergy',
    body: () => { const none = !S.ans.allergies.length;
      return '<h1>Есть аллергии?</h1><div class="grid2">' + tile({ id: 'none', n: 'Нет аллергий', s: 'ничего не исключаем', e: '✅' }, none, 'allergy') +
        ALLERGENS.map((a) => { const on = S.ans.allergies.includes(a.id); return tile(a, on, 'allergy', on ? 'исключаем' : 'нажми, чтобы исключить'); }).join('') + '</div>'; },
    cta: () => ({ label: 'Подтвердить и продолжить', dis: false }) },
  { id: 'dislike',
    body: () => '<h1>Что не любишь?</h1><div class="search"><span class="emo">🔍</span><input placeholder="Найти продукт..." value="' + esc(UI.disQ) +
      '" data-i="disQ" aria-label="Поиск продукта"></div><div class="chips" id="disList">' + disChips() + '</div>' +
      '<p class="sub" style="margin-top:14px;font-size:12px">Лук, чеснок и зелень просто уберём из рецепта, остальное — исключим целиком.</p>',
    cta: () => ({ label: S.ans.dislikes.length ? 'Дальше' : 'Пропустить', dis: false }) },
  { id: 'home',
    body: () => '<h1>Что уже есть дома?</h1><div class="search"><span class="emo">🔍</span><input placeholder="Найти продукт" value="' + esc(UI.homeQ) +
      '" data-i="homeQ" aria-label="Поиск продукта"></div><div class="filters">' +
      HOME_FILTERS.map(([id, n]) => '<button class="fchip ' + (UI.homeF === id ? 'on' : '') + '" data-a="homeF" data-v="' + id + '">' + n + '</button>').join('') +
      '</div><div class="grid4" id="homeGrid">' + homeGrid() + '</div><p class="sub" style="margin-top:14px;font-size:12px">Эти продукты не попадут в список покупок и не войдут в бюджет.</p>',
    cta: () => { const n = S.ans.home.length; return { label: n ? 'Дальше · выбрано ' + n : 'Пропустить', dis: false }; } },
  { id: 'budget', body: () => budgetBody(), cta: () => ({ label: 'Собрать мой план', dis: false }) },
];

function disChips() {
  const q = UI.disQ.trim().toLowerCase();
  const list = DISLIKES.filter((d) => !q || d.n.toLowerCase().includes(q));
  if (!list.length) return '<div class="empty">Ничего не нашлось</div>';
  return list.map((d) => '<button class="pill ' + (S.ans.dislikes.includes(d.id) ? 'on' : '') + '" data-a="dis" data-v="' + d.id + '"><span class="emo">' +
    emo(d.e, d.fb) + '</span>' + d.n + '</button>').join('');
}
function homeGrid() {
  const q = UI.homeQ.trim().toLowerCase();
  const list = HOME_ORDER.filter((pid) => (UI.homeF === 'all' || PRODUCTS[pid].h === UI.homeF) && (!q || PRODUCTS[pid].n.toLowerCase().includes(q)));
  if (!list.length) return '<div class="empty" style="grid-column:1/-1">Ничего не нашлось</div>';
  return list.map((pid) => '<button class="card prod tap ' + (S.ans.home.includes(pid) ? 'sel' : '') + '" data-a="home" data-v="' + pid + '"><span class="emo">' +
    pEmo(pid) + '</span><span>' + PRODUCTS[pid].n + '</span></button>').join('');
}

// ---------- бюджет ----------
function summaryLine() {
  const a = S.ans;
  const meals = ['b', 'l', 'd', 's'].filter((m) => a.meals[m]).length;
  const p = portionsPerMeal(a);
  const parts = [];
  const names = a.people.map((x) => esc(x.name));
  parts.push(names.length > 3 ? names.slice(0, 2).join(', ') + ' и ещё ' + (names.length - 2) : names.join(', '));
  parts.push(meals + ' ' + plural(meals, 'приём', 'приёма', 'приёмов') + ' в день');
  parts.push(fmtK(p) + ' ' + (p % 1 ? 'порции' : plural(p, 'порция', 'порции', 'порций')) + ' на приём');
  parts.push(a.days.length + ' ' + plural(a.days.length, 'день', 'дня', 'дней'));
  return parts.join(' · ');
}
function getRange() {
  const c = ctx();
  if (!c.range) c.range = budgetRange(c);
  return c.range;
}
function pantryNote(c) {
  const ids = Object.keys(c.pantry || {});
  if (!ids.length) return '';
  return '<div class="note"><div class="t1"><span class="emo">📦</span>Учли запасы</div><p>' + ids.length + ' ' + plural(ids.length, 'продукт', 'продукта', 'продуктов') +
    ' осталось с прошлой недели: ' + ids.slice(0, 4).map((pid) => PRODUCTS[pid].n.toLowerCase()).join(', ') + (ids.length > 4 ? ' и другие' : '') +
    '. Меню их использует, а в список покупок они не попадут.</p></div>';
}
function budgetInfo(B) {
  const c = ctx();
  const fp = fitPlan(c, B);
  const P = fp.real; // реальный чек: целые упаковки
  const portionsWeek = fp.items.reduce((a, it) => a + slotPortions(c, it), 0);
  const leftVal = purchases(c, { items: fp.items, pantry: c.pantry })
    .reduce((a, r) => a + priceFor(r.pid, priceOf(c.store, r.pid).p, Math.max(0, r.left - Math.max(0, r.have - r.need))), 0);
  let note;
  if (P > B) {
    note = '<div class="note bad"><div class="t1"><span class="emo">⚠️</span>Не хватит</div><p>Даже самое экономное меню на эту неделю выйдет ~' + money(P) +
      '. Добавь ~' + money(P - B) + ' или убери один приём пищи.</p></div>';
  } else if (B - P < B * 0.1) {
    note = '<div class="note warn"><div class="t1"><span class="emo">⚖️</span>Впритык</div><p>' + money(B) + ' хватит почти без запаса: на неделю нужно ~' + money(P) +
      '. В меню будут простые и сытные блюда.</p></div>';
  } else {
    note = '<div class="note"><div class="t1"><span style="color:#d98b2b">☆</span>С запасом</div><p>' + money(B) + ' — это примерно на ' + money(B - P) +
      ' больше, чем нужно на эту неделю (~' + money(P) + '). Хватит на продукты получше.</p></div>';
  }
  const leftHtml = leftVal >= 20 ? '<p class="sub" style="margin:10px 2px 0;font-size:12px">Продукты покупаются целыми упаковками: после недели в запасах останется примерно на ' +
    money(leftVal) + ' — их учтём в следующем меню.</p>' : '';
  return emptyNote(c) + pantryNote(c) + note + '<div class="stats"><div class="stat"><b>' + money(P) + '</b><span>к оплате в магазине</span></div><div class="stat"><b>' +
    money(portionsWeek ? fp.eaten / portionsWeek : 0) + '</b><span>на порцию</span></div><div class="stat"><b>' + fmtK(Math.round(portionsWeek)) +
    '</b><span>порции в неделю</span></div></div>' + leftHtml;
}
function budgetBody() {
  const rg = getRange();
  if (!S.ans.budget) S.ans.budget = rg.def;
  const B = S.ans.budget;
  const amount = UI.edit
    ? '<input id="bIn" type="number" inputmode="numeric" min="100" step="100" value="' + Math.round(+B || 0) + '" data-enter="budgetSet" data-i="budgetIn" aria-label="Бюджет в гривнах">'
    : '<b id="bAmt">' + money(B) + '</b>';
  return '<h1>Твой бюджет на неделю</h1><div class="summary">' + summaryLine() + '</div><div class="amount">' + amount +
    '<button class="pen" data-a="budgetEdit" aria-label="Ввести сумму">' + IC.pen + '</button></div><div class="amount-hint">в неделю · нажми ✎, чтобы ввести любую сумму</div>' +
    rangeHtml('budget', rg.min, rg.max, 100, B, 'Бюджет на неделю') + '<div class="range-lbl"><span>' + money(rg.min) + '</span><span>' + money(rg.max) + '</span></div>' +
    '<div id="bInfo">' + budgetInfo(B) + '</div>';
}

// ---------- экран ----------
SCREENS.onb = () => {
  const st = STEPS[S.step] || STEPS[0];
  const c = st.cta();
  return '<div class="view">' + topBar(S.step, STEPS.length) + '<div class="scroll ' + animCls() + '">' + st.body() + '</div><div class="cta-wrap"><button class="cta" data-a="next" ' +
    (c.dis ? 'disabled' : '') + '>' + c.label + '</button></div></div>';
};
SCREENS.onbAfter = () => {
  const inp = document.getElementById('bIn');
  if (inp) {
    inp.focus();
    inp.select();
    inp.addEventListener('blur', () => {
      if (!UI.edit) return;
      commitBudget(inp.value, false);
      UI.blurAt = Date.now();
      softBudgetRefresh();
    });
  }
};

// ---------- ввод бюджета вручную ----------
function parseBudget(v) {
  const n = Math.round(parseFloat(String(v).replace(/\s/g, '').replace(',', '.')));
  return Number.isFinite(n) && n >= 100 && n <= 500000 ? n : null;
}
function commitBudget(v, quiet) {
  const n = parseBudget(v);
  if (n) S.ans.budget = n;
  else if (!quiet) toast('Введи сумму от 100 до 500 000 ₴');
  UI.edit = false;
  save();
}
// Обновляем экран бюджета без полной перерисовки, чтобы не потерять нажатие на кнопку
function softBudgetRefresh() {
  const inp = document.getElementById('bIn');
  if (inp) {
    const b = document.createElement('b');
    b.id = 'bAmt';
    b.textContent = money(S.ans.budget);
    inp.replaceWith(b);
  }
  const rg = getRange();
  moveRange('budget', rg.min, rg.max, S.ans.budget);
  const r = document.querySelector('[data-i="budget"]');
  if (r) r.value = Math.min(rg.max, Math.max(rg.min, S.ans.budget));
  const box = document.getElementById('bInfo');
  if (box) box.innerHTML = budgetInfo(S.ans.budget);
}
function finishBudgetEdit() {
  if (!UI.edit) return;
  const inp = document.getElementById('bIn');
  if (inp) commitBudget(inp.value, true);
  UI.edit = false;
}

// ---------- действия ----------
ACT.next = () => {
  finishBudgetEdit();
  if (S.step < STEPS.length - 1) { S.step += 1; go('onb', 'in'); return; }
  S.plan = null;
  go('loading', 'in');
};
ACT.back = () => { finishBudgetEdit(); if (S.step > 0) { S.step -= 1; go('onb', 'back'); } };
ACT.country = () => toast('Пока считаем цены только для Украины');
ACT.store = (v) => {
  const s = STORES.find((x) => x.id === v);
  if (!s.on) { toast('Скоро! Пока есть цены Сильпо и Варуса'); return; }
  S.ans.store = v; changed(); save(); rerenderKeepScroll();
};
// ---------- люди: у каждого своя порция и своя цель ----------
function personById(id) { return S.ans.people.find((p) => p.id === id); }
function personRow(p, canDel) {
  const k = personK(p);
  return '<div class="row person"><div class="ico" style="background:' + (p.kid ? '#F5E6C8' : '#F7DCC8') + '"><span class="emo">' + (p.kid ? '👧' : '🧑') +
    '</span></div><div class="grow"><input class="pname" value="' + esc(p.name) + '" data-i="pname" data-v="' + p.id + '" maxlength="20" aria-label="Имя"><div class="t2">' +
    (p.kid ? 'ребёнок' : 'взрослый') + (p.goal ? ' · цель ' + NF.format(p.goal.kcal) + ' ккал' : '') + '</div></div><div class="stepper"><button class="pm" data-a="pk" data-v="' +
    p.id + ':-" ' + (k <= 0.25 ? 'disabled' : '') + ' aria-label="Порция меньше">−</button><b>×' + fmtK(k) + '</b><button class="pm plus" data-a="pk" data-v="' + p.id + ':+" ' +
    (k >= 2 ? 'disabled' : '') + ' aria-label="Порция больше">+</button></div>' + (canDel ? '<button class="pdel" data-a="pdel" data-v="' + p.id + '" aria-label="Убрать">✕</button>' : '') + '</div>';
}
function peopleEditor() {
  const ppl = S.ans.people;
  return '<div class="card group">' + ppl.map((p) => personRow(p, ppl.length > 1)).join('') + '</div>' +
    '<div class="chips" style="margin-top:12px"><button class="pill" data-a="addPerson" data-v="adult"><span class="emo">🧑</span>+ Взрослый</button>' +
    '<button class="pill" data-a="addPerson" data-v="kid"><span class="emo">👧</span>+ Ребёнок</button></div>' +
    '<div class="total"><span>Порций на приём</span><b>' + fmtK(portionsPerMeal(S.ans)) + '</b></div>';
}
function peopleChanged() {
  changed(); save(); rerenderKeepScroll();
  if (UI.sheet === 'family') openFamily();
}
ACT.addPerson = (v) => {
  if (S.ans.people.length >= 10) { toast('Максимум 10 человек'); return; }
  const kid = v === 'kid';
  const n = S.ans.people.filter((p) => !!p.kid === kid).length + 1;
  S.ans.people.push({ id: newPersonId(), name: (kid ? 'Ребёнок ' : 'Взрослый ') + n, kid, k: kid ? 0.5 : 1, goal: null });
  peopleChanged();
};
ACT.pk = (v) => {
  const [id, dir] = v.split(':');
  const p = personById(id);
  if (!p) return;
  p.k = Math.min(2, Math.max(0.25, Math.round((personK(p) + (dir === '+' ? 0.25 : -0.25)) * 4) / 4));
  peopleChanged();
};
ACT.pdel = (id) => {
  if (S.ans.people.length <= 1) return;
  S.ans.people = S.ans.people.filter((p) => p.id !== id);
  if (S.plan) {
    S.plan.items.forEach((it) => { if (it.ov) { delete it.ov[id]; if (!Object.keys(it.ov).length) delete it.ov; } });
    S.plan.extras = (S.plan.extras || []).filter((x) => x.who !== id);
  }
  peopleChanged();
};
INP.pname = (v, el) => {
  const p = personById(el.dataset.v);
  if (!p) return;
  p.name = v.trim().slice(0, 20) || (p.kid ? 'Ребёнок' : 'Взрослый');
  save();
  UI.namesDirty = true;
};
ACT.meal = (v) => { S.ans.meals[v] = !S.ans.meals[v]; changed(); save(); rerenderKeepScroll(); };
ACT.day = (v) => { toggleIn(S.ans.days, +v); changed(); save(); rerenderKeepScroll(); };
ACT.days = (v) => { S.ans.days = v === 'all' ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4]; changed(); save(); rerenderKeepScroll(); };
ACT.appl = (v) => { toggleIn(S.ans.app, v); changed(); save(); rerenderKeepScroll(); };
ACT.diet = (v) => { S.ans.diet = v; changed(); save(); rerenderKeepScroll(); };
ACT.style = (v) => { toggleIn(S.ans.styles, v); changed(); save(); rerenderKeepScroll(); };
ACT.allergy = (v) => {
  if (v === 'none') S.ans.allergies = []; else toggleIn(S.ans.allergies, v);
  changed(); save(); rerenderKeepScroll();
};
ACT.dis = (v) => { toggleIn(S.ans.dislikes, v); changed(); save(); rerenderKeepScroll(); };
ACT.homeF = (v) => { UI.homeF = v; rerenderKeepScroll(); };
ACT.home = (v) => { toggleIn(S.ans.home, v); changed(); save(); rerenderKeepScroll(); };
INP.disQ = (v) => { UI.disQ = v; document.getElementById('disList').innerHTML = disChips(); };
INP.homeQ = (v) => { UI.homeQ = v; document.getElementById('homeGrid').innerHTML = homeGrid(); };

let budgetRaf = 0;
INP.budget = (v) => {
  const rg = getRange();
  S.ans.budget = +v;
  moveRange('budget', rg.min, rg.max, +v);
  const amt = document.getElementById('bAmt');
  if (amt) amt.textContent = money(+v);
  cancelAnimationFrame(budgetRaf);
  budgetRaf = requestAnimationFrame(() => {
    const box = document.getElementById('bInfo');
    if (box) box.innerHTML = budgetInfo(S.ans.budget);
    save();
  });
};
INP.budgetIn = (v) => { const n = parseBudget(v); if (n) { S.ans.budget = n; save(); } };
ACT.budgetEdit = () => {
  if (Date.now() - (UI.blurAt || 0) < 400) return; // нажали ✎, чтобы закрыть ввод: blur уже всё применил
  UI.edit = !UI.edit;
  rerenderKeepScroll();
};
ACT.budgetSet = (v) => { commitBudget(v, false); rerenderKeepScroll(); };

// ---------- цель по калориям ----------
const PROF = { bal: [25, 30, 45], protein: [35, 30, 35], lowcarb: [30, 45, 25] };
const GOAL_PRESETS = { adult: { lose: 1700, keep: 2000, gain: 2500 }, kid: { lose: 1200, keep: 1400, gain: 1700 } };
function goalSheetHtml() {
  const p = personById(UI.goalPid) || S.ans.people[0];
  const g = UI.goals[p.id];
  const seg = (items, cur, act) => '<div class="seg">' + items.map(([id, n]) => '<button class="' + (cur === id ? 'on' : '') + '" data-a="' + act + '" data-v="' + id + '">' + n + '</button>').join('') + '</div>';
  const who = '<div class="filters">' + S.ans.people.map((x) => '<button class="fchip ' + (x.id === p.id ? 'on' : '') + '" data-a="goalWho" data-v="' + x.id + '">' +
    esc(x.name) + (UI.goals[x.id] ? ' · ' + NF.format(UI.goals[x.id].kcal) : '') + '</button>').join('') + '</div>';
  let body;
  if (!g) {
    body = '<div class="empty">Для «' + esc(p.name) + '» цель не задана — КБЖУ всё равно посчитаем, просто без сравнения с целью.</div><button class="btn2" data-a="goalSet">Задать цель</button>';
  } else {
    const pr = PROF[g.prof];
    const macro = (i, div) => Math.round((g.kcal * pr[i]) / 100 / div);
    body = seg([['lose', 'Похудеть'], ['keep', 'Держать вес'], ['gain', 'Набрать']], g.aim, 'goalAim') +
      '<div class="amount" style="margin:4px 0 10px"><b id="gk" style="font-size:38px">' + NF.format(g.kcal) + '</b><span style="font-weight:800;color:#8b8276">ккал в день</span></div>' +
      rangeHtml('goal', 1000, 3500, 50, g.kcal, 'Калории в день') + '<div class="range-lbl"><span>1 000</span><span>3 500</span></div>' +
      seg([['bal', 'Баланс'], ['protein', 'Больше белка'], ['lowcarb', 'Меньше углеводов']], g.prof, 'goalProf') +
      '<div class="stats" id="gm"><div class="stat"><b>' + macro(0, 4) + ' г</b><span>белки</span></div><div class="stat"><b>' + macro(1, 9) +
      ' г</b><span>жиры</span></div><div class="stat"><b>' + macro(2, 4) + ' г</b><span>углеводы</span></div></div>' +
      '<button class="btn2" data-a="goalClear">Без цели для «' + esc(p.name) + '»</button>';
  }
  return '<h2>Цели по КБЖУ</h2><p class="sub">У каждого своя цель на день. Блюда общие, а итоги считаются по порции каждого.</p>' + who + body +
    '<button class="cta" style="margin-top:16px" data-a="goalSave">Сохранить</button>';
}
function openGoals() {
  UI.goals = {};
  S.ans.people.forEach((p) => { UI.goals[p.id] = p.goal ? Object.assign({}, p.goal) : null; });
  const first = S.ans.people.find((p) => !p.kid) || S.ans.people[0];
  if (!Object.values(UI.goals).some(Boolean)) UI.goals[first.id] = { aim: 'keep', kcal: 2000, prof: 'bal' };
  UI.goalPid = first.id;
  UI.sheet = 'goal';
  openSheet(goalSheetHtml());
}
function goalNow() { return UI.goals[UI.goalPid]; }
ACT.cal = (v) => {
  if (v === 'no') { S.ans.cal = { on: false }; S.ans.people.forEach((p) => { p.goal = null; }); changed(); save(); rerenderKeepScroll(); return; }
  UI.goalsFrom = null;
  openGoals();
};
ACT.goalWho = (v) => { UI.goalPid = v; openSheet(goalSheetHtml()); UI.sheet = 'goal'; };
ACT.goalSet = () => {
  const p = personById(UI.goalPid);
  UI.goals[p.id] = { aim: 'keep', kcal: GOAL_PRESETS[p.kid ? 'kid' : 'adult'].keep, prof: 'bal' };
  openSheet(goalSheetHtml()); UI.sheet = 'goal';
};
ACT.goalClear = () => { UI.goals[UI.goalPid] = null; openSheet(goalSheetHtml()); UI.sheet = 'goal'; };
ACT.goalAim = (v) => {
  const p = personById(UI.goalPid);
  const g = goalNow();
  g.aim = v;
  g.kcal = GOAL_PRESETS[p.kid ? 'kid' : 'adult'][v];
  openSheet(goalSheetHtml()); UI.sheet = 'goal';
};
ACT.goalProf = (v) => { goalNow().prof = v; openSheet(goalSheetHtml()); UI.sheet = 'goal'; };
INP.goal = (v) => {
  const g = goalNow();
  g.kcal = +v;
  moveRange('goal', 1000, 3500, +v);
  document.getElementById('gk').textContent = NF.format(+v);
  const pr = PROF[g.prof];
  const vals = [Math.round((+v * pr[0]) / 400), Math.round((+v * pr[1]) / 900), Math.round((+v * pr[2]) / 400)];
  document.querySelectorAll('#gm .stat b').forEach((b, i) => { b.textContent = vals[i] + ' г'; });
};
ACT.goalSave = () => {
  S.ans.people.forEach((p) => { p.goal = UI.goals[p.id] || null; });
  S.ans.cal = { on: S.ans.people.some((p) => p.goal) };
  changed(); save(); closeSheet(); rerenderKeepScroll();
  if (UI.goalsFrom === 'family') openFamily();
};
