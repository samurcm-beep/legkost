// ===== Неделя по дням: меню, итоги дня и недели, замены, запасы, следующая неделя =====
const DAY_FULL = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const DAY_ACC = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье'];
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const POOL_NAMES = { b: 'завтраков', m: 'обедов и ужинов', s: 'перекусов' };

function dateOf(d) { return new Date(addDaysIso(S.plan.start, d) + 'T00:00:00'); }
function fmtDay(d) { const x = dateOf(d); return x.getDate() + ' ' + MONTHS[x.getMonth()]; }
function todayIndex() {
  const start = new Date(S.plan.start + 'T00:00:00');
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return Math.round((t - start) / 864e5);
}
function curDay() {
  if (UI.day === 'week') return 'week';
  const days = planDays(S.plan);
  if (days.includes(UI.day)) return UI.day;
  const t = todayIndex();
  return days.includes(t) ? t : (days.length ? days[0] : 0);
}

function emptyNote(c) {
  const miss = Object.keys(c.empty).map((t) => POOL_NAMES[t]);
  if (!miss.length) return '';
  return '<div class="note bad"><div class="t1"><span class="emo">⚠️</span>Не всё вошло в план</div><p>Для ' + miss.join(' и ') +
    ' не нашлось ни одного рецепта под твои ограничения, поэтому их в плане нет. Попробуй убрать что-то из аллергий или «Что не любишь».</p></div>';
}
function relaxedNote(c) {
  const parts = Object.keys(c.relaxed).map((t) => POOL_NAMES[t]);
  const relaxedHtml = parts.length ? '<div class="note warn"><div class="t1"><span class="emo">💡</span>Мало подходящих рецептов</div><p>С выбранной техникой нашлось мало блюд, поэтому для ' +
    parts.join(' и ') + ' добавили рецепты, которым нужна другая техника.</p></div>' : '';
  return emptyNote(c) + relaxedHtml;
}

// ---------- карточка приёма пищи ----------
function overrideChips(c, it, i) {
  return Object.keys(it.ov || {}).map((pid) => {
    const p = c.people.find((x) => x.id === pid);
    if (!p) return '';
    const o = it.ov[pid];
    return '<span class="who">' + esc(p.name) + ': ' + (o.t === 'skip' ? 'не ест' : esc(o.n) + ', ' + Math.round(o.kcal || 0) + ' ккал') +
      '<button data-a="clearOv" data-v="' + i + ':' + pid + '" aria-label="Вернуть блюдо из меню">✕</button></span>';
  }).join('');
}
function mealRow(it, i, c) {
  const r = RMAP[it.r];
  const inf = c.info[it.r];
  const nobody = slotPortions(c, it) === 0;
  return '<div class="card meal"><button style="display:flex;gap:12px;align-items:center;flex:1;min-width:0;text-align:left" data-a="openRecipe" data-v="' + i +
    '"><img class="thumb64" src="' + photo(r.id) + '" alt="" loading="lazy"><div class="grow"><div class="cap">' + MEAL_NAME[it.m] +
    (it.left ? ' · <span class="leftover">остатки ужина</span>' : '') + '</div><div class="nm' + (nobody ? ' off' : '') + '">' + esc(r.n) + '</div><div class="mt">' + (r.t[0] + r.t[1]) + ' мин · ' +
    inf.kcal + ' ккал' + (nobody ? ' · <span class="nocook">не готовим</span>' : '') + '</div><div>' + overrideChips(c, it, i) + '</div></div></button><button class="swap" data-a="swap" data-v="' + i +
    '" aria-label="Заменить блюдо">' + IC.swap + 'Заменить</button></div>';
}
function extraRow(x) {
  return '<div class="card meal"><div class="ico" style="width:52px;height:52px;background:#fff1e7;font-size:26px"><span class="emo">🛍️</span></div><div class="grow"><div class="cap">Сверх меню · ' +
    esc(personName(x.who)) + '</div><div class="nm">' + esc(x.n) + '</div><div class="mt">' + Math.round(x.kcal || 0) + ' ккал на человека · ~' + money(x.cost || 0) +
    '</div></div><button class="swap" data-a="delExtra" data-v="' + x.id + '" aria-label="Убрать">' + IC.close + 'Убрать</button></div>';
}

// ---------- итоги ----------
function personTotalsRow(x, days) {
  const p = x.person;
  const goal = p.goal && p.goal.kcal ? p.goal.kcal * (days || 1) : 0;
  const pct = goal ? Math.min(100, (x.t.kcal / goal) * 100) : 0;
  const over = goal && x.t.kcal > goal * 1.1;
  return '<div class="prow"><div class="pn">' + esc(p.name) + (p.kid ? ' <small>ребёнок</small>' : '') + '</div><div class="pk"><b>' + NF.format(Math.round(x.t.kcal)) + '</b>' +
    (goal ? ' / ' + NF.format(goal) : '') + ' ккал</div></div>' + (goal ? '<div class="bar' + (over ? ' over' : '') + '"><i style="width:' + pct.toFixed(1) + '%"></i></div>' : '') +
    '<div class="pm3">Б ' + Math.round(x.t.p) + ' г · Ж ' + Math.round(x.t.f) + ' г · У ' + Math.round(x.t.c) + ' г' +
    (days > 1 ? ' · в среднем ' + NF.format(Math.round(x.t.kcal / days)) + ' ккал в день' : '') + '</div>';
}
function productChips(products) {
  const ids = Object.keys(products).sort((a, b) => PRODUCTS[a].n.localeCompare(PRODUCTS[b].n, 'ru'));
  if (!ids.length) return '';
  return '<details class="prods"><summary>Продукты (' + ids.length + ')</summary><div class="pchips">' +
    ids.map((pid) => '<span class="pchip">' + pEmo(pid) + ' ' + PRODUCTS[pid].n + ' — ' + fmtAmount(pid, products[pid]) + '</span>').join('') + '</div></details>';
}
function dayPanel(c, d) {
  const items = S.plan.items.map((it, i) => [it, i]).filter(([it]) => it.d === d);
  const extras = (S.plan.extras || []).filter((x) => x.d === d);
  const ti = todayIndex();
  const dt = dayTotals(c, S.plan, d);
  const title = d < ti ? 'Итоги дня' : 'По плану на день';
  return '<div class="day-h"><b>' + DAY_FULL[d] + '</b><span>' + fmtDay(d) + (d === ti ? ' · сегодня' : '') + '</span></div>' +
    items.map(([it, i]) => mealRow(it, i, c)).join('') + extras.map(extraRow).join('') +
    '<button class="ask" data-a="openChat" data-v="' + d + '">💬 Изменить ' + DAY_ACC[d] + ' с помощником</button>' +
    '<div class="card sumcard"><div class="sum-h"><b>' + title + '</b><span>продукты ~' + money(dt.cost) + '</span></div>' +
    dt.people.map((x) => personTotalsRow(x, 1)).join('') + productChips(dt.products) + '</div>';
}
function weekPanel(c) {
  const wt = weekTotals(c, S.plan);
  const rows = purchases(c, S.plan);
  const own = customItems(S.plan);
  const paid = rows.reduce((a, r) => a + r.cost, 0) + own.reduce((a, x) => a + x.cost, 0);
  const leftVal = rows.reduce((a, r) => a + priceFor(r.pid, priceOf(c.store, r.pid).p, Math.max(0, r.left - Math.max(0, r.have - r.need))), 0);
  const money3 = (n, v) => '<div class="money-row"><span>' + n + '</span><b>' + money(v) + '</b></div>';
  const pd = planDays(S.plan);
  return '<div class="day-h"><b>Итоги недели</b><span>' + fmtDay(pd.length ? pd[0] : 0) + ' — ' + fmtDay(pd.length ? pd[pd.length - 1] : 6) + '</span></div>' +
    '<div class="card sumcard"><div class="sum-h"><b>Съедено за неделю</b><span>' + wt.days + ' ' + plural(wt.days, 'день', 'дня', 'дней') + '</span></div>' +
    wt.people.map((x) => personTotalsRow(x, wt.days)).join('') + productChips(wt.products) + '</div>' +
    '<div class="card sumcard"><div class="sum-h"><b>Деньги</b><span>' + storeObj().n + '</span></div>' + money3('К оплате в магазине', paid) +
    money3('Ушло в блюда', wt.cost) + (leftVal >= 1 ? money3('Останется в запасах', leftVal) : '') + (own.length ? money3('Своё, по оценке помощника', own.reduce((a, x) => a + x.cost, 0)) : '') + '</div>' +
    '<button class="btn2" data-a="nextWeek">Закончить неделю и собрать следующую →</button>';
}

// ---------- экран недели ----------
SCREENS.week = () => {
  const c = ctx();
  const plan = S.plan;
  const B = plan.budget;
  const rows = purchases(c, plan);
  const own = customItems(plan);
  const paid = rows.reduce((a, r) => a + r.cost, 0) + own.reduce((a, x) => a + x.cost, 0);
  const n = rows.filter((r) => r.buy.qty > 0).length + own.length;
  const over = paid > B;
  const fresh = plan.fresh;
  const d = curDay();
  const ti = todayIndex();
  const chips = planDays(plan).map((x) => '<button class="dchip' + (x === d ? ' on' : '') + (x === ti ? ' today' : '') + '" data-a="pickDay" data-v="' + x + '"><b>' + DAYS[x] +
    '</b><span>' + dateOf(x).getDate() + '</span></button>').join('') + '<button class="dchip' + (d === 'week' ? ' on' : '') + '" data-a="pickDay" data-v="week"><b>Σ</b><span>неделя</span></button>';
  const body = plan.items.length ? (d === 'week' ? weekPanel(c) : dayPanel(c, d)) :
    '<div class="note bad"><div class="t1">Не нашлось рецептов</div><p>Под выбранные ограничения нет ни одного блюда. Попробуй снять пару пунктов в «Что не любишь» или аллергиях.</p></div>';
  return '<div class="view"><div class="week-top"><h1>' + (fresh ? 'Твоя неделя готова!' : 'Моя неделя') + '</h1><button class="round" data-a="menu" aria-label="Меню">' + IC.more +
    '</button></div><div class="scroll ' + animCls() + '"><div class="wk-cards"><div class="card spent"><div class="cap">К оплате из ' + money(B) + '</div><b>' + money(paid) +
    '</b><div class="bar ' + (over ? 'over' : '') + '"><i style="width:' + Math.min(100, (paid / B) * 100).toFixed(1) + '%"></i></div><span class="save ' + (over ? 'over' : '') + '">' +
    (over ? 'перерасход ' + money(paid - B) : 'сэкономлено ' + money(B - paid)) + '</span></div><button class="card cart tap" data-a="openList"><div class="ico"><span class="emo">🛒</span></div><div><div class="t1">Список покупок</div><div class="t2"><span>' +
    n + ' ' + plural(n, 'позиция', 'позиции', 'позиций') + '</span>' + IC.chev + '</div></div></button></div>' + relaxedNote(c) +
    '<div class="daybar">' + chips + '</div>' + body + '</div><button class="fab' + (fresh ? '' : ' low') + '" data-a="openChat" aria-label="Помощник"><span class="emo">💬</span></button>' +
    (fresh ? '<div class="cta-wrap"><button class="cta" data-a="weekOk">Отлично</button></div>' : '') + '</div>';
};
ACT.pickDay = (v) => { UI.day = v === 'week' ? 'week' : +v; UI.dir = 'none'; render(); };
ACT.weekOk = () => { S.plan.fresh = false; save(); UI.dir = 'none'; render(); toast('План сохранён — он будет здесь, когда вернёшься'); };
ACT.openList = () => { closeSheet(); go('list', 'in'); };
ACT.toWeek = () => go('week', 'back');
ACT.clearOv = (v) => {
  const [i, pid] = v.split(':');
  const it = S.plan.items[+i];
  if (it && it.ov) { delete it.ov[pid]; if (!Object.keys(it.ov).length) delete it.ov; }
  save(); rerenderKeepScroll();
};
ACT.delExtra = (id) => { S.plan.extras = (S.plan.extras || []).filter((x) => x.id !== id); save(); rerenderKeepScroll(); };

// ---------- замена блюда ----------
ACT.swap = (v) => {
  const c = ctx();
  const i = +v;
  const it = S.plan.items[i];
  const cur = c.info[it.r].full;
  const alts = alternatives(c, S.plan.items, i);
  const linked = it.m === 'd' ? S.plan.items.filter((x) => x.left && x.m === 'l' && x.d === it.d + 1 && x.r === it.r) : [];
  const portions = slotPortions(c, it) + linked.reduce((a, x) => a + slotPortions(c, x), 0);
  const rows = alts.map((id) => {
    const d = (c.info[id].full - cur) * portions;
    const r = RMAP[id];
    return '<button class="card alt tap" data-a="doSwap" data-v="' + i + ':' + id + '"><img src="' + photo(id) + '" alt=""><div class="grow"><div class="t1" style="font-size:14px">' + esc(r.n) +
      '</div><div class="t2">' + (r.t[0] + r.t[1]) + ' мин · ' + c.info[id].kcal + ' ккал</div></div><span class="delta ' + (d > 0 ? 'up' : 'down') + '">' +
      (Math.abs(d) < 1 ? '±0 ₴' : (d > 0 ? '+' : '−') + money(Math.abs(d))) + '</span></button>';
  }).join('');
  openSheet('<h2>Чем заменить?</h2><p class="sub">' + slotLabel(it) + ' · сейчас «' + esc(RMAP[it.r].n) + '». Разница в цене продуктов за ' + fmtK(portions) + ' ' +
    (portions % 1 ? 'порции' : plural(portions, 'порцию', 'порции', 'порций')) + (linked.length ? ' (вместе с остатками на завтрашний обед)' : '') + '.</p>' +
    (rows || '<div class="empty">Других подходящих блюд нет</div>'));
};
ACT.doSwap = (v) => {
  const [i, id] = v.split(':');
  const items = S.plan.items;
  const it = items[+i];
  const old = it.r;
  it.r = id;
  if (it.left) it.left = false;
  if (it.m === 'd') items.forEach((x) => { if (x.left && x.m === 'l' && x.d === it.d + 1 && x.r === old) x.r = id; });
  save(); closeSheet(); rerenderKeepScroll();
  toast('Заменили на «' + RMAP[id].n + '»');
};

// ---------- меню ----------
ACT.menu = () => {
  const n = Object.keys(S.pantry || {}).length;
  openSheet('<h2>Моя неделя</h2>' +
    '<button class="menu-item" data-a="openList"><span class="emo">🛒</span>Список покупок</button>' +
    '<button class="menu-item" data-a="openChat"><span class="emo">💬</span>Помощник — правки по просьбе</button>' +
    '<button class="menu-item" data-a="openPantry"><span class="emo">📦</span>Запасы' + (n ? ' (' + n + ')' : '') + '</button>' +
    '<button class="menu-item" data-a="openFamily"><span class="emo">👨‍👩‍👧</span>Семья, порции и цели КБЖУ</button>' +
    '<button class="menu-item" data-a="install"><span class="emo">📲</span>Установить на телефон</button>' +
    '<button class="menu-item" data-a="backup"><span class="emo">💾</span>Резервная копия</button>' +
    '<button class="menu-item" data-a="nextWeek"><span class="emo">➡️</span>Закончить неделю и собрать следующую</button>' +
    '<button class="menu-item" data-a="editAnswers"><span class="emo">✏️</span>Изменить ответы и бюджет</button>' +
    '<button class="menu-item" data-a="rebuild"><span class="emo">🔄</span>Собрать другое меню на эту неделю</button>' +
    '<button class="menu-item" data-a="restartAsk" style="color:#b3362a"><span class="emo">🗑️</span>Начать заново</button>');
};
ACT.editAnswers = () => { closeSheet(); S.nextStart = S.plan ? S.plan.start : null; S.step = 0; go('onb', 'back'); };
ACT.rebuild = () => { closeSheet(); S.nextStart = S.plan ? S.plan.start : null; S.seed = String(Date.now()); resetCtx(); go('loading', 'in'); };
ACT.restartAsk = () => openSheet('<h2>Начать заново?</h2><p class="sub">План, ответы, запасы и переписка с помощником будут удалены.</p>' +
  '<button class="btn2 red" data-a="restart">Да, начать заново</button><button class="btn2" data-a="closeSheet">Отмена</button>');
ACT.restart = () => {
  closeSheet();
  S = freshState();
  resetCtx();
  UI.homeQ = ''; UI.disQ = ''; UI.homeF = 'all'; UI.day = null;
  go('onb', 'back');
};

// ---------- семья ----------
function openFamily() {
  UI.sheet = 'family';
  openSheet('<h2>Семья и порции</h2><p class="sub">Изменения сразу пересчитают список покупок и итоги КБЖУ.</p>' + peopleEditor() +
    '<button class="btn2" data-a="familyGoals">🎯 Цели по КБЖУ</button><button class="cta" style="margin-top:10px" data-a="familyDone">Готово</button>');
  UI.sheet = 'family';
}
ACT.openFamily = () => { closeSheet(); openFamily(); };
ACT.familyGoals = () => { UI.goalsFrom = 'family'; openGoals(); };
ACT.familyDone = () => { closeSheet(); resetCtx(); UI.dir = 'none'; render(); };

// ---------- запасы ----------
function pantryStep(pid) {
  if (PRODUCTS[pid].u === 'pcs') return 1;
  const rule = BUY_RULES[pid];
  return rule && rule.piece ? rule.piece : 50;
}
SCREENS.pantry = () => {
  const ids = Object.keys(S.pantry || {}).sort((a, b) => PRODUCTS[a].n.localeCompare(PRODUCTS[b].n, 'ru'));
  const now = ids.length ? '<div class="card gcard">' + ids.map((pid) => '<div class="item"><div class="ico"><span class="emo">' + pEmo(pid) + '</span></div><div class="grow"><div class="t1">' +
    PRODUCTS[pid].n + (PERISHABLE.includes(pid) ? '<span class="fresh-tag">проверь свежесть</span>' : '') + '</div><div class="t2">' + fmtAmount(pid, S.pantry[pid]) +
    '</div></div><button class="pm" data-a="pantryMinus" data-v="' + pid + '" aria-label="Меньше">−</button><button class="pdel" style="margin-left:8px" data-a="pantryDel" data-v="' + pid +
    '" aria-label="Убрать">✕</button></div>').join('') + '</div>' :
    '<div class="empty">Запасов пока нет. Они появятся, когда закончишь неделю: всё, что купили упаковкой и не доели, переедет сюда.</div>';
  const after = S.plan ? leftoversAfterWeek(ctx(), S.plan) : {};
  const afterIds = Object.keys(after).sort((a, b) => PRODUCTS[a].n.localeCompare(PRODUCTS[b].n, 'ru'));
  const afterHtml = afterIds.length ? '<div class="grp">Останется после этой недели</div><div class="card sumcard"><div class="pchips">' +
    afterIds.map((pid) => '<span class="pchip">' + pEmo(pid) + ' ' + PRODUCTS[pid].n + ' — ' + fmtAmount(pid, after[pid]) + '</span>').join('') + '</div></div>' : '';
  return '<div class="view"><div class="list-top"><button class="round" data-a="toWeek" aria-label="Назад">' + IC.back + '</button><div class="grow"><h1>Запасы</h1><div class="t2">' +
    'учтены в меню этой недели</div></div></div><div class="scroll ' + animCls() + '"><p class="sub">Меню использует эти продукты в первую очередь, а список покупок их не повторяет. ' +
    'Если что-то испортилось или закончилось — убери, и список пересчитается.</p>' + now + afterHtml + '</div></div>';
};
function pantryChanged() {
  if (S.plan) S.plan.pantry = JSON.parse(JSON.stringify(S.pantry));
  resetCtx(); save(); rerenderKeepScroll();
}
ACT.openPantry = () => { closeSheet(); go('pantry', 'in'); };
ACT.pantryMinus = (pid) => {
  S.pantry[pid] -= pantryStep(pid);
  if (!(S.pantry[pid] > 0.01)) delete S.pantry[pid];
  pantryChanged();
};
ACT.pantryDel = (pid) => { delete S.pantry[pid]; pantryChanged(); };

// ---------- следующая неделя ----------
ACT.nextWeek = () => {
  const left = leftoversAfterWeek(ctx(), S.plan);
  const ids = Object.keys(left).sort((a, b) => PRODUCTS[a].n.localeCompare(PRODUCTS[b].n, 'ru'));
  const list = ids.length ? '<div class="card gcard">' + ids.map((pid) => plainRow(pid, fmtAmount(pid, left[pid]) +
    (PERISHABLE.includes(pid) ? ' · <span class="na">проверь свежесть</span>' : ''))).join('') + '</div>' : '<div class="empty">Остатков нет — всё съедено.</div>';
  openSheet('<h2>Следующая неделя</h2><p class="sub">Считаем, что список покупок куплен, а меню съедено с учётом всех правок. Остатки переедут в запасы — новое меню их использует, ' +
    'а список покупок не будет их повторять. Скоропортящееся отмечено, его можно убрать в «Запасах».</p>' + list +
    '<button class="cta" style="margin-top:16px" data-a="nextWeekGo">Собрать меню на ' + fmtDay(7) + ' — ' + fmtDay(13) + '</button>');
};
ACT.nextWeekGo = () => {
  const left = leftoversAfterWeek(ctx(), S.plan);
  S.pantry = left;
  const after = addDaysIso(S.plan.start, 7);
  const thisWeek = mondayIso(new Date());
  S.nextStart = after > thisWeek ? after : thisWeek; // после долгого перерыва новая неделя — текущая, а не в прошлом
  S.weekNo = (S.weekNo || 1) + 1;
  S.plan = null;
  S.checked = {};
  S.seed = String(Date.now());
  S.step = STEPS.length - 1;
  resetCtx();
  closeSheet();
  UI.day = null;
  go('onb', 'in');
  toast('Остатки перенесены в запасы — выбери бюджет на новую неделю');
};
