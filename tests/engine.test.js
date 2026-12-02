// Проверки движка подбора меню, покупок и помощника. Запуск: node --test tests/engine.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'Лёгкость.html'), 'utf8');
const pricesLine = html.match(/const PRICES = (\{.*?\});\n/s);
const code = ['data.js', 'recipes.js', 'engine.js', 'shop.js', 'ai.js'].map((f) => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8')).join('\n');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext('const PRICES = ' + pricesLine[1] + ';\n' + code +
  '\nglobalThis.api = { RECIPES, PRODUCTS, ANIMAL_IDS, buildCtx, planFor, fitPlan, budgetRange, purchases, purchaseTotal, alternatives, priceOf,' +
  ' nutrition, planTotal, buyPlan, dayTotals, weekTotals, leftoversAfterWeek, slotPortions, applyActions, parseAiReply, aiSystemPrompt };', sandbox);
const api = sandbox.api;

const ME = { id: 'p1', name: 'Я', kid: false, k: 1, goal: null };
function ans(over) {
  return Object.assign({
    store: 'silpo', people: [ME], meals: { b: true, l: true, d: true, s: false }, days: [0, 1, 2, 3, 4, 5, 6],
    app: [], diet: 'any', styles: [], cal: { on: false }, allergies: [], dislikes: [], home: [], budget: null,
  }, over);
}
function planOf(a, budget, pantry) {
  const c = api.buildCtx(a, 'seed-1', pantry || {});
  const rg = api.budgetRange(c);
  const fp = api.fitPlan(c, budget || rg.def);
  return { c, rg, fp, plan: { items: fp.items, extras: [], pantry: pantry || {}, start: '2026-11-30' } };
}
const ingOf = (c, it) => c.info[it.r].ing.map(([pid]) => pid);

test('у каждого рецепта разумные КБЖУ и существующие продукты', () => {
  api.RECIPES.forEach((r) => {
    r.ing.forEach(([pid]) => assert.ok(api.PRODUCTS[pid], r.id + ': нет продукта ' + pid));
    const n = api.nutrition(r.ing);
    assert.ok(n.kcal > 80 && n.kcal < 1300, r.id + ': ккал ' + n.kcal);
  });
});

test('план на неделю: 21 блюдо, реальный чек с упаковками не больше бюджета', () => {
  const { rg, fp } = planOf(ans());
  assert.equal(fp.items.length, 21);
  assert.ok(rg.min < rg.def && rg.def < rg.max, JSON.stringify(rg));
  assert.ok(fp.real <= rg.def, 'чек ' + fp.real + ' бюджет ' + rg.def);
  assert.ok(fp.real >= fp.eaten, 'упаковки не дешевле съеденного');
});

test('мёд и прочее в упаковках покупается целой упаковкой, остаток уходит в запасы', () => {
  const b = api.buyPlan('silpo', 'honey', 37);
  assert.equal(b.kind, 'pack');
  assert.equal(b.qty, 400);
  const eggs = api.buyPlan('silpo', 'eggs', 3);
  assert.equal(eggs.qty, 10);
  const lemon = api.buyPlan('silpo', 'lemon', 15);
  assert.equal(lemon.kind, 'piece');
  assert.equal(lemon.qty, 100);
  const meat = api.buyPlan('silpo', 'chicken_fillet', 130);
  assert.equal(meat.qty, 200);
});

test('чем больше бюджет, тем дороже (или так же) меню', () => {
  const c = api.buildCtx(ans(), 'seed-2', {});
  const totals = [3000, 5000, 8000, 12000].map((b) => api.planFor(c, b).total);
  for (let i = 1; i < totals.length; i++) assert.ok(totals[i] >= totals[i - 1] - 1, totals.join(' / '));
});

test('веганское меню без продуктов животного происхождения', () => {
  const { c, plan } = planOf(ans({ diet: 'vegan' }));
  assert.ok(plan.items.length > 0);
  plan.items.forEach((it) => ingOf(c, it).forEach((pid) => assert.ok(!api.ANIMAL_IDS.includes(pid), it.r + ' содержит ' + pid)));
});

test('аллергия на молоко исключает молочное', () => {
  const { c, plan } = planOf(ans({ allergies: ['milk'] }));
  plan.items.forEach((it) => ingOf(c, it).forEach((pid) => assert.ok(!(api.PRODUCTS[pid].al || []).includes('milk'), it.r + ': ' + pid)));
});

test('кето: углеводов не больше 20 г на порцию', () => {
  const { c, plan } = planOf(ans({ diet: 'keto' }));
  plan.items.forEach((it) => assert.ok(c.info[it.r].c <= 20, it.r + ': ' + c.info[it.r].c));
});

test('нелюбимый лук убирается из рецепта, а где он основа — рецепт исключён', () => {
  const c = api.buildCtx(ans({ dislikes: ['onion'] }), 's', {});
  assert.ok(!c.pools.m.includes('m25'));
  assert.ok(c.pools.m.includes('m5'));
  assert.ok(!c.info.m5.ing.some(([pid]) => pid === 'onion'));
});

test('продукты «есть дома» не покупаются', () => {
  const { c, plan } = planOf(ans({ home: ['eggs', 'milk'] }), 6000);
  api.purchases(c, plan).filter((r) => r.home).forEach((r) => assert.equal(r.cost, 0));
});

test('остатки недели переходят в запасы и уменьшают покупки следующей недели', () => {
  const { c, plan } = planOf(ans(), 1500);
  const left = api.leftoversAfterWeek(c, plan);
  assert.ok(Object.keys(left).length > 0, 'после недели должны остаться хвосты упаковок');
  const next = planOf(ans(), 1500, left);
  const pid = Object.keys(left).find((id) => next.c.info && api.purchases(next.c, next.plan).some((r) => r.pid === id));
  if (pid) {
    const row = api.purchases(next.c, next.plan).find((r) => r.pid === pid);
    assert.ok(row.have > 0);
    assert.ok(row.buy.qty <= Math.max(0, row.need - row.have) + 2000);
  }
  const noStock = api.purchaseTotal(next.c, { items: next.plan.items, pantry: {} });
  assert.ok(api.purchaseTotal(next.c, next.plan) <= noStock + 0.01);
});

test('у каждого своя порция: ребёнок ×0,5 получает половину КБЖУ взрослого', () => {
  const kid = { id: 'k1', name: 'Маша', kid: true, k: 0.5, goal: null };
  const { c, plan } = planOf(ans({ people: [ME, kid] }));
  const dt = api.dayTotals(c, plan, 0);
  const [me, k] = dt.people;
  assert.ok(Math.abs(k.t.kcal - me.t.kcal / 2) < 1, me.t.kcal + ' / ' + k.t.kcal);
  assert.equal(api.slotPortions(c, plan.items[0]), 1.5);
});

test('«Готовлю впрок»: обед следующего дня — остатки ужина', () => {
  const { plan } = planOf(ans({ styles: ['prep'] }));
  const left = plan.items.filter((it) => it.left);
  assert.ok(left.length >= 5);
  left.forEach((l) => assert.equal(l.r, plan.items.find((it) => it.m === 'd' && it.d === l.d - 1).r));
});

test('помощник: «в среду на ужин я пью пиво с чипсами» меняет только мой ужин', () => {
  const wife = { id: 'p2', name: 'Оля', kid: false, k: 1, goal: null };
  const { c, plan } = planOf(ans({ people: [ME, wife] }));
  const before = api.purchaseTotal(c, plan);
  const out = api.applyActions(c, plan, [{ type: 'custom', day: 2, meal: 'd', person: 'p1', name: 'Пиво и чипсы', kcal: 900, protein: 10, fat: 40, carbs: 100, cost_uah: 150 }]);
  assert.equal(out.done.length, 1);
  const dinner = out.plan.items.find((it) => it.d === 2 && it.m === 'd');
  assert.equal(dinner.ov.p1.n, 'Пиво и чипсы');
  assert.equal(api.slotPortions(c, dinner), 1);
  const dt = api.dayTotals(c, out.plan, 2);
  assert.ok(dt.people[0].t.kcal > 900);
  assert.ok(api.purchaseTotal(c, out.plan) <= before + 150 + 0.01);
  assert.equal(plan.items.find((it) => it.d === 2 && it.m === 'd').ov, undefined, 'исходный план не меняется');
});

test('помощник: замена, пропуск, сверх меню и отказ от неверных правок', () => {
  const { c, plan } = planOf(ans());
  const breakfast = c.pools.b.find((id) => id !== plan.items[0].r);
  const out = api.applyActions(c, plan, [
    { type: 'replace', day: 0, meal: 'b', recipe: breakfast },
    { type: 'replace', day: 0, meal: 'b', recipe: 'm1' },
    { type: 'skip', day: 1, meal: 'l', person: 'p1' },
    { type: 'extra', day: 3, person: 'all', name: 'Торт', kcal: 400, cost_uah: 200 },
    { type: 'custom', day: 9, meal: 'd', person: 'p1', name: 'x' },
    { type: 'skip', day: 1, meal: 'l', person: 'nobody' },
  ]);
  assert.equal(out.plan.items[0].r, breakfast);
  assert.equal(out.plan.items.find((it) => it.d === 1 && it.m === 'l').ov.p1.t, 'skip');
  assert.equal(out.plan.extras.length, 1);
  assert.equal(out.done.length, 3);
  assert.equal(out.skipped.length, 3);
});

test('помощник не может обойти аллергии и битые действия не роняют разбор', () => {
  const { c, plan } = planOf(ans({ allergies: ['milk', 'gluten'] }));
  const dinner = plan.items.find((it) => it.m === 'd');
  const banned = api.RECIPES.find((r) => r.m === 'm' && !c.pools.m.includes(r.id)).id;
  const out = api.applyActions(c, plan, [null, { type: 'replace', day: dinner.d, meal: 'd', recipe: banned }, { type: 'skip', day: null, meal: 'b', person: 'p1' }]);
  assert.equal(out.done.length, 0);
  assert.equal(out.skipped.length, 3);
  assert.equal(out.plan.items.find((it) => it.d === dinner.d && it.m === 'd').r, dinner.r);
  const asString = api.parseAiReply({ choices: [{ message: { tool_calls: [{ function: { arguments: '{"message":"ок","actions":"[{\\"type\\":\\"skip\\",\\"day\\":1}]"}' } }] } }] });
  assert.equal(asString.actions.length, 1);
});

test('разбор ответа модели: вызов функции и JSON в тексте', () => {
  const viaTool = api.parseAiReply({ choices: [{ message: { tool_calls: [{ function: { arguments: '{"message":"Ок","actions":[{"type":"skip","day":1}]}' } }] } }] });
  assert.equal(viaTool.message, 'Ок');
  assert.equal(viaTool.actions.length, 1);
  const viaText = api.parseAiReply({ choices: [{ message: { content: 'Вот: {"message":"Готово","actions":[]}' } }] });
  assert.equal(viaText.message, 'Готово');
  const plain = api.parseAiReply({ choices: [{ message: { content: 'Просто текст' } }] });
  assert.equal(plain.actions.length, 0);
  assert.throws(() => api.parseAiReply({}));
});

test('контекст для помощника содержит людей, меню и каталог', () => {
  const { c, plan } = planOf(ans());
  const txt = api.aiSystemPrompt(c, plan, '2026-12-02');
  assert.ok(txt.includes('p1 — Я'));
  assert.ok(txt.includes('День 2 (Ср)'));
  assert.ok(txt.includes(plan.items[0].r + ' |'));
});

test('если для приёма пищи нет ни одного рецепта — это отмечается', () => {
  const c = api.buildCtx(ans({ allergies: ['milk', 'gluten', 'eggs'] }), 's', {});
  const plan = api.planFor(c, 6000);
  if (!c.pools.b.length) assert.equal(c.empty.b, true);
  assert.equal(plan.items.filter((it) => it.m === 'b').length, c.pools.b.length ? 7 : 0);
});

test('только микроволновка: обеды добираются рецептами без учёта техники', () => {
  const c = api.buildCtx(ans({ app: ['microwave'] }), 's', {});
  assert.ok(c.pools.m.length >= 3);
  assert.equal(c.relaxed.m, 1);
});

test('Варус: индейки онлайн нет — берётся цена Сильпо с пометкой', () => {
  const p = api.priceOf('varus', 'turkey');
  assert.equal(p.na, true);
  assert.equal(p.p, api.priceOf('silpo', 'turkey').p);
});
