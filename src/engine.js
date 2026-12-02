// ===== Движок: фильтры, КБЖУ, стоимость и подбор меню под бюджет =====
const RMAP = {};
RECIPES.forEach((r) => { RMAP[r.id] = r; });

const MEAL_SHARE = { b: 0.25, l: 0.35, d: 0.3, s: 0.1 };
const BUDGET_USE = 0.8; // план собирается примерно на 80 % бюджета, остальное — запас
const MIN_POOL = 3; // если рецептов меньше — перестаём учитывать технику на кухне

function typeOfMeal(m) {
  if (m === 'b') return 'b';
  if (m === 's') return 's';
  return 'm';
}

function priceOf(store, pid) {
  const own = (PRICES[store] || {})[pid];
  if (own && !own.na) return own;
  const alt = PRICES.silpo[pid];
  return alt && typeof alt.p === 'number' ? Object.assign({}, alt, { old: null, na: true }) : { p: 0, old: null, s: '', na: true };
}

function personK(p) { return p.k || (p.kid ? 0.5 : 1); }
function portionsPerMeal(ans) {
  const sum = (ans.people || []).reduce((a, p) => a + personK(p), 0);
  return Math.max(0.25, Math.round(sum * 100) / 100);
}
function goalPerson(ans) {
  return (ans.people || []).find((p) => p.goal && p.goal.kcal);
}

function dislikedSet(ans) {
  const set = new Set();
  ans.dislikes.forEach((id) => {
    const d = DISLIKES.find((x) => x.id === id);
    if (d && d.p) d.p.forEach((p) => set.add(p));
  });
  return set;
}

function effIng(r, dis) {
  return r.ing.filter(([pid, , opt]) => !(opt && dis.has(pid)));
}

function nutrition(ing) {
  const t = [0, 0, 0, 0];
  ing.forEach(([pid, q]) => {
    const pr = PRODUCTS[pid];
    const mult = pr.u === 'pcs' ? q : q / 100;
    pr.nut.forEach((v, i) => { t[i] += v * mult; });
  });
  return { kcal: Math.round(t[0]), p: Math.round(t[1]), f: Math.round(t[2]), c: Math.round(t[3]) };
}

function allergensOf(ing) {
  const set = new Set();
  ing.forEach(([pid]) => (PRODUCTS[pid].al || []).forEach((a) => set.add(a)));
  return set;
}

function hasAny(ing, ids) {
  return ing.some(([pid]) => ids.includes(pid));
}

function dietOk(diet, ing, n) {
  if (diet === 'veg') return !hasAny(ing, MEAT_IDS.concat(SEA_IDS));
  if (diet === 'vegan' || diet === 'lent') return !hasAny(ing, ANIMAL_IDS);
  if (diet === 'pesc') return !hasAny(ing, MEAT_IDS);
  if (diet === 'keto') return n.c <= 20;
  if (diet === 'light') return n.kcal <= 600;
  return true;
}

function appliancesOk(r, app) {
  if (!app.length) return true;
  return r.app.every((req) => req.split('|').some((a) => app.includes(a)));
}

// Проверка рецепта; relax: 0 — всё, 1 — без учёта техники. Тип питания, аллергии и «не люблю» не ослабляются никогда
function recipeOk(r, ans, dis, relax) {
  if (r.ing.some(([pid, , opt]) => !opt && dis.has(pid))) return false;
  if (r.sp && ans.dislikes.includes('spicy')) return false;
  const ing = effIng(r, dis);
  const al = allergensOf(ing);
  if (ans.allergies.some((a) => al.has(a))) return false;
  if (!dietOk(ans.diet, ing, nutrition(ing))) return false;
  if (relax < 1 && !appliancesOk(r, ans.app)) return false;
  return true;
}

// Цена порции для подбора: то, что есть дома или осталось в запасах, считаем уже оплаченным
function costOf(ing, store, home, pantry) {
  let c = 0;
  ing.forEach(([pid, q]) => {
    if (home.includes(pid) || (pantry && pantry[pid] > 0)) return;
    const pr = priceOf(store, pid);
    c += PRODUCTS[pid].u === 'pcs' ? pr.p * q : (pr.p * q) / 1000;
  });
  return c;
}

function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

// Целевые калории одной взрослой порции (по первому человеку с целью)
function kcalTarget(ans, type) {
  const gp = goalPerson(ans);
  if (!gp) return 0;
  const sel = ['b', 'l', 'd', 's'].filter((m) => ans.meals[m]);
  const sum = sel.reduce((a, m) => a + MEAL_SHARE[m], 0) || 1;
  const share = type === 'm' ? (MEAL_SHARE.l + MEAL_SHARE.d) / 2 : MEAL_SHARE[type];
  return ((gp.goal.kcal / personK(gp)) * share) / sum;
}

function prefScore(r, inf, ans, seed) {
  let s = 1;
  ans.styles.forEach((st) => {
    const hit = st === 'fast' ? (r.t[0] + r.t[1] <= 20 || r.tg.includes('fast')) : r.tg.includes(st);
    if (hit) s += 0.8;
  });
  if (ans.diet === 'protein') s += Math.min(1.2, inf.p / 30);
  if (ans.diet === 'light' && inf.kcal < 450) s += 0.8;
  if (ans.diet === 'med' && r.tg.includes('med')) s += 1;
  if (ans.diet === 'home' && r.tg.includes('classic')) s += 1;
  if ((ans.people || []).some((p) => p.kid) && r.tg.includes('family')) s += 0.4;
  const target = kcalTarget(ans, r.m);
  if (target) {
    const prof = goalPerson(ans).goal.prof;
    s += 0.9 * (1 - Math.min(1, Math.abs(inf.kcal - target) / target));
    if (prof === 'lowcarb' && inf.c < 25) s += 0.5;
    if (prof === 'protein') s += Math.min(0.8, inf.p / 50);
  }
  return s + hash01(seed + r.id) * 0.7;
}

function makeSlots(ans) {
  const days = [...ans.days].sort((a, b) => a - b);
  const slots = [];
  days.forEach((d) => ['b', 'l', 'd', 's'].forEach((m) => { if (ans.meals[m]) slots.push({ d, m }); }));
  if (ans.styles.includes('prep') && ans.meals.l && ans.meals.d) {
    for (let i = 1; i < days.length; i++) {
      if (days[i] - days[i - 1] !== 1) continue;
      const lunch = slots.find((s) => s.d === days[i] && s.m === 'l');
      const src = slots.findIndex((s) => s.d === days[i - 1] && s.m === 'd');
      if (lunch && src >= 0) lunch.link = src;
    }
  }
  return slots;
}

// Контекст: всё, что зависит от ответов и магазина (пулы рецептов, цены, оценки)
function buildCtx(ans, seed, pantry) {
  const dis = dislikedSet(ans);
  const home = ans.home || [];
  const stock = pantry || {};
  const store = ans.store || 'silpo';
  const info = {};
  const pools = { b: [], m: [], s: [] };
  const relaxed = {};
  const empty = {};
  const need = { b: ans.meals.b, m: ans.meals.l || ans.meals.d, s: ans.meals.s };
  ['b', 'm', 's'].forEach((t) => {
    let best = { ids: [], relax: 0 };
    for (let relax = 0; relax <= 1; relax++) {
      const ids = RECIPES.filter((r) => r.m === t && recipeOk(r, ans, dis, relax)).map((r) => r.id);
      if (ids.length > best.ids.length) best = { ids, relax };
      if (ids.length >= MIN_POOL || !need[t]) break;
    }
    pools[t] = best.ids;
    if (need[t] && best.relax) relaxed[t] = best.relax;
    if (need[t] && !best.ids.length) empty[t] = true;
  });
  RECIPES.forEach((r) => {
    const ing = effIng(r, dis);
    info[r.id] = Object.assign(nutrition(ing), { ing, cost: costOf(ing, store, home, stock), full: costOf(ing, store, home) });
  });
  const q = {};
  ['b', 'm', 's'].forEach((t) => {
    const costs = pools[t].map((id) => info[id].cost);
    const lo = Math.min(...costs);
    const span = Math.max(1, Math.max(...costs) - lo);
    pools[t].forEach((id) => {
      q[id] = prefScore(RMAP[id], info[id], ans, seed) + 0.7 * ((info[id].cost - lo) / span);
    });
  });
  return {
    ans, dis, home, store, info, pools, q, relaxed, empty, pantry: stock,
    people: ans.people || [], portions: portionsPerMeal(ans), slots: makeSlots(ans),
  };
}

// factor — какую долю бюджета закладывать на продукты по «съеденной» цене
function planFor(ctx, budget, factor) {
  const { slots, pools, info, q, portions } = ctx;
  const free = [];
  const weight = {};
  slots.forEach((s, i) => { if (s.link === undefined) { free.push(i); weight[i] = 1; } });
  slots.forEach((s) => { if (s.link !== undefined) weight[s.link] += 1; });
  const maxUse = {};
  ['b', 'm', 's'].forEach((t) => {
    const n = free.filter((i) => typeOfMeal(slots[i].m) === t).length;
    maxUse[t] = Math.max(1, Math.ceil(n / Math.max(1, pools[t].length)));
  });
  const pick = {};
  const use = {};
  const dayIds = (i) => new Set(free.filter((j) => j !== i && slots[j].d === slots[i].d && pick[j]).map((j) => pick[j]));
  free.forEach((i) => {
    const t = typeOfMeal(slots[i].m);
    const pool = pools[t];
    if (!pool.length) return;
    const same = dayIds(i);
    let best = null;
    pool.forEach((id) => {
      if ((use[id] || 0) >= maxUse[t] || (same.has(id) && pool.length > 2)) return;
      if (!best || info[id].cost < info[best].cost) best = id;
    });
    if (!best) best = pool.reduce((a, b) => (info[a].cost <= info[b].cost ? a : b));
    pick[i] = best;
    use[best] = (use[best] || 0) + 1;
  });
  let total = free.reduce((a, i) => a + (pick[i] ? info[pick[i]].cost * portions * weight[i] : 0), 0);
  const limit = budget * (factor || BUDGET_USE);
  for (let iter = 0; iter < 400; iter++) {
    let move = null;
    let bestRatio = 0;
    free.forEach((i) => {
      const cur = pick[i];
      if (!cur) return;
      const t = typeOfMeal(slots[i].m);
      const w = weight[i] * portions;
      const same = dayIds(i);
      pools[t].forEach((id) => {
        if (id === cur || (use[id] || 0) >= maxUse[t] || same.has(id)) return;
        const dq = q[id] - q[cur];
        if (dq <= 0.001) return;
        const dc = (info[id].cost - info[cur].cost) * w;
        if (dc > 0 && total + dc > limit) return;
        const ratio = dc <= 0 ? 1e6 + dq : dq / dc;
        if (ratio > bestRatio) { bestRatio = ratio; move = [i, id, dc]; }
      });
    });
    if (!move) break;
    const [i, id, dc] = move;
    use[pick[i]] -= 1;
    use[id] = (use[id] || 0) + 1;
    pick[i] = id;
    total += dc;
  }
  const items = slots.map((s, i) => ({
    d: s.d, m: s.m, r: s.link !== undefined ? pick[s.link] : pick[i], left: s.link !== undefined,
  })).filter((it) => it.r);
  return { items, total: planTotal(ctx, items) };
}

// «Съеденная» стоимость: сколько стоят продукты, которые уйдут в блюда (без остатков упаковок)
function planTotal(ctx, items) {
  return items.reduce((a, it) => a + ctx.info[it.r].full * slotPortions(ctx, it), 0);
}

// Варианты замены: самые подходящие + обязательно пара подешевле; показываем от дешёвых к дорогим
function alternatives(ctx, items, idx) {
  const it = items[idx];
  const t = typeOfMeal(it.m);
  const used = new Set(items.map((x) => x.r));
  const byQ = (list) => [...list].sort((a, b) => ctx.q[b] - ctx.q[a]);
  const fresh = byQ(ctx.pools[t].filter((id) => id !== it.r && !used.has(id)));
  const repeat = byQ(ctx.pools[t].filter((id) => id !== it.r && used.has(id)));
  const cheaper = fresh.filter((id) => ctx.info[id].cost < ctx.info[it.r].cost)
    .sort((a, b) => ctx.info[a].cost - ctx.info[b].cost);
  const pick = fresh.slice(0, 4);
  [cheaper, fresh, repeat].forEach((list) => list.forEach((id) => {
    if (pick.length < 6 && !pick.includes(id)) pick.push(id);
  }));
  if (cheaper.length && !pick.some((id) => cheaper.includes(id))) pick[pick.length - 1] = cheaper[0];
  return pick.sort((a, b) => ctx.info[a].cost - ctx.info[b].cost);
}

