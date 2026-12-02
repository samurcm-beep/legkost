// ===== Покупки упаковками, запасы, итоги дня и недели =====
// План: { items: [{ d, m, r, left, ov: { [personId]: { t: 'skip' } | { t: 'custom', n, kcal, p, f, c, cost } } }],
//         extras: [{ id, d, who, n, kcal, p, f, c, cost }], pantry: { pid: количество } — запасы на начало недели }

function slotEaters(ctx, it) { return ctx.people.filter((p) => !(it.ov && it.ov[p.id])); }
function slotPortions(ctx, it) { return slotEaters(ctx, it).reduce((a, p) => a + personK(p), 0); }

// Сколько каждого продукта уйдёт в блюда (на всех, с учётом порций и замен)
function needsOf(ctx, items) {
  const need = {};
  items.forEach((it) => {
    const k = slotPortions(ctx, it);
    if (!k || !ctx.info[it.r]) return;
    ctx.info[it.r].ing.forEach(([pid, q]) => { need[pid] = (need[pid] || 0) + q * k; });
  });
  return need;
}

function priceFor(pid, perUnit, amount) {
  return PRODUCTS[pid].u === 'pcs' ? perUnit * amount : (perUnit * amount) / 1000;
}

// Как это реально купить: целыми упаковками, штуками или на вес с минимумом и шагом
function buyPlan(store, pid, qty) {
  if (!(qty > 1e-6)) return { kind: 'none', qty: 0, cost: 0, save: 0 };
  const pr = priceOf(store, pid);
  const pcs = PRODUCTS[pid].u === 'pcs';
  let res;
  if (typeof pr.k === 'number' && pr.k > 0) {
    const n = Math.ceil(qty / pr.k - 1e-6);
    res = { kind: 'pack', n, size: pr.k, qty: n * pr.k };
  } else {
    const rule = pcs ? { piece: 1 } : (BUY_RULES[pid] || DEFAULT_BUY);
    if (rule.piece) {
      const n = Math.ceil(qty / rule.piece - 1e-6);
      res = { kind: 'piece', n, size: rule.piece, word: rule.word || 'шт', qty: n * rule.piece };
    } else {
      res = { kind: 'weight', qty: Math.max(rule.min, Math.ceil(qty / rule.step - 1e-6) * rule.step) };
    }
  }
  res.cost = priceFor(pid, pr.p, res.qty);
  res.save = pr.old ? priceFor(pid, pr.old - pr.p, res.qty) : 0;
  return res;
}

// Список покупок недели: что нужно, что есть в запасах, что купить и что останется
function purchases(ctx, plan) {
  const need = needsOf(ctx, plan.items);
  const stock = plan.pantry || {};
  return Object.keys(need).map((pid) => {
    const pr = priceOf(ctx.store, pid);
    const home = ctx.home.includes(pid);
    const have = home ? 0 : (stock[pid] || 0);
    const buy = home ? { kind: 'none', qty: 0, cost: 0, save: 0 } : buyPlan(ctx.store, pid, need[pid] - have);
    return {
      pid, need: need[pid], have, home, buy, cost: buy.cost, save: buy.save,
      left: home ? 0 : Math.max(0, have + buy.qty - need[pid]),
      na: !!pr.na, sample: pr.s, disc: pr.old ? Math.round((1 - pr.p / pr.old) * 100) : 0,
    };
  });
}

// «Своё»: то, что человек ест вместо блюда или сверх меню (цену оценивает помощник)
function customItems(plan) {
  const list = [];
  plan.items.forEach((it) => Object.keys(it.ov || {}).forEach((pid) => {
    const o = it.ov[pid];
    if (o.t === 'custom') list.push({ d: it.d, m: it.m, who: pid, n: o.n, cost: o.cost || 0 });
  }));
  (plan.extras || []).forEach((x) => list.push({ d: x.d, who: x.who, n: x.n, cost: x.cost || 0, extra: true, id: x.id }));
  return list;
}

function purchaseTotal(ctx, plan) {
  return purchases(ctx, plan).reduce((a, r) => a + r.cost, 0) + customItems(plan).reduce((a, x) => a + x.cost, 0);
}

// Меню под бюджет с учётом того, что покупать придётся целыми упаковками
function fitPlan(ctx, budget) {
  let best = null;
  for (let f = BUDGET_USE; f > 0.25; f -= 0.05) {
    const p = planFor(ctx, budget, f);
    const real = purchaseTotal(ctx, { items: p.items, pantry: ctx.pantry });
    if (!best || real < best.real) best = { items: p.items, real, eaten: p.total };
    if (real <= budget) return { items: p.items, real, eaten: p.total };
  }
  return best;
}

function budgetRange(ctx) {
  const real = (b) => purchaseTotal(ctx, { items: planFor(ctx, b).items, pantry: ctx.pantry });
  const lo = real(0);
  const hi = real(1e9);
  const min = Math.max(500, Math.floor((lo * 0.9) / 500) * 500);
  const max = Math.max(min + 2000, Math.ceil((hi * 1.3) / 1000) * 1000);
  const def = Math.ceil(((lo + (hi - lo) * 0.45) * 1.1) / 500) * 500;
  return { lo, hi, min, max, def: Math.min(max, Math.max(min, def)) };
}

// ---------- кто что ест ----------
function personMeal(ctx, it, p) {
  const ov = it.ov && it.ov[p.id];
  if (ov && ov.t === 'skip') return null;
  if (ov && ov.t === 'custom') return { n: ov.n, kcal: ov.kcal || 0, p: ov.p || 0, f: ov.f || 0, c: ov.c || 0, custom: true };
  const inf = ctx.info[it.r];
  const k = personK(p);
  return { n: RMAP[it.r].n, kcal: inf.kcal * k, p: inf.p * k, f: inf.f * k, c: inf.c * k };
}
function extrasFor(plan, d, p) {
  return (plan.extras || []).filter((x) => x.d === d && (x.who === 'all' || x.who === p.id));
}

function emptyTotals() { return { kcal: 0, p: 0, f: 0, c: 0 }; }
function addTo(t, x) { t.kcal += x.kcal || 0; t.p += x.p || 0; t.f += x.f || 0; t.c += x.c || 0; }

function dayTotals(ctx, plan, d) {
  const items = plan.items.filter((it) => it.d === d);
  const people = ctx.people.map((p) => {
    const t = emptyTotals();
    items.forEach((it) => { const m = personMeal(ctx, it, p); if (m) addTo(t, m); });
    extrasFor(plan, d, p).forEach((x) => addTo(t, x));
    return { person: p, t };
  });
  const own = customItems(plan).filter((x) => x.d === d).reduce((a, x) => a + x.cost, 0);
  const cost = items.reduce((a, it) => a + ctx.info[it.r].full * slotPortions(ctx, it), 0) + own;
  return { people, products: needsOf(ctx, items), cost };
}

function planDays(plan) {
  const set = new Set(plan.items.map((it) => it.d));
  (plan.extras || []).forEach((x) => set.add(x.d));
  return [...set].sort((a, b) => a - b);
}

function weekTotals(ctx, plan) {
  const days = planDays(plan);
  const people = ctx.people.map((p) => ({ person: p, t: emptyTotals() }));
  let cost = 0;
  days.forEach((d) => {
    const dt = dayTotals(ctx, plan, d);
    dt.people.forEach((x, i) => addTo(people[i].t, x.t));
    cost += dt.cost;
  });
  return { days: days.length, people, products: needsOf(ctx, plan.items), cost };
}

// ---------- даты недели ----------
function isoDate(dt) {
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function mondayIso(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return isoDate(d);
}
function addDaysIso(iso, n) {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

// Запасы после недели: старые запасы − съеденное + остатки купленных упаковок
function leftoversAfterWeek(ctx, plan) {
  const out = Object.assign({}, plan.pantry || {});
  purchases(ctx, plan).forEach((r) => { if (!r.home) out[r.pid] = r.left; });
  Object.keys(out).forEach((pid) => {
    const min = PRODUCTS[pid] && PRODUCTS[pid].u === 'pcs' ? 0.25 : 5;
    if (!(out[pid] >= min)) delete out[pid];
  });
  return out;
}
