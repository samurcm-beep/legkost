// ===== Помощник через OpenRouter: контекст для модели, формат ответа, применение правок =====
const AI_URL = 'https://openrouter.ai/api/v1/chat/completions';
const AI_DEFAULT_MODEL = 'anthropic/claude-sonnet-5.5';
const AI_MODELS = [
  ['anthropic/claude-sonnet-5.5', 'Claude Sonnet 5.5', 'лучше понимает просьбы, около 1 цента за запрос'],
  ['anthropic/claude-haiku-5.5', 'Claude Haiku 5.5', 'быстрее и в ~20 раз дешевле'],
  ['openai/gpt-5.6-terra', 'GPT-5.6 Terra', 'модель OpenAI'],
  ['google/gemini-4-hydrogen', 'Gemini 4 Hydrogen', 'модель Google'],
];
const MEAL_CODES = { b: 'завтрак', l: 'обед', d: 'ужин', s: 'перекус' };

const AI_TOOL = {
  type: 'function',
  function: {
    name: 'reply',
    description: 'Ответ пользователю и, если нужно, изменения меню недели.',
    parameters: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Короткий ответ пользователю по-русски' },
        actions: {
          type: 'array',
          description: 'Изменения меню. Пустой массив, если менять ничего не нужно.',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['replace', 'custom', 'skip', 'restore', 'extra'] },
              day: { type: 'integer', minimum: 0, maximum: 6, description: '0 = понедельник … 6 = воскресенье' },
              meal: { type: 'string', enum: ['b', 'l', 'd', 's'] },
              person: { type: 'string', description: 'id человека или all' },
              recipe: { type: 'string', description: 'id рецепта из каталога (для replace)' },
              name: { type: 'string' },
              kcal: { type: 'number', description: 'ккал на одного человека' },
              protein: { type: 'number' }, fat: { type: 'number' }, carbs: { type: 'number' },
              cost_uah: { type: 'number', description: 'примерная цена в гривнах на всех, кого касается' },
            },
            required: ['type', 'day'],
          },
        },
      },
      required: ['message', 'actions'],
    },
  },
};

function r0(v) { return Math.round(v || 0); }

function aiSystemPrompt(ctx, plan, todayIso) {
  const store = (STORES.find((s) => s.id === ctx.store) || {}).n || '';
  const me = ctx.people[0];
  const people = ctx.people.map((p) => p.id + ' — ' + p.name + ' — ' + (p.kid ? 'ребёнок' : 'взрослый') + ', порция ×' + personK(p) +
    (p.goal ? ', цель ' + p.goal.kcal + ' ккал/день' : '')).join('\n');
  const days = planDays(plan).map((d) => {
    const lines = plan.items.filter((it) => it.d === d).map((it) => {
      const ov = Object.keys(it.ov || {}).map((pid) => {
        const o = it.ov[pid];
        return pid + ': ' + (o.t === 'skip' ? 'пропускает' : 'вместо этого «' + o.n + '» ' + r0(o.kcal) + ' ккал');
      });
      return '  ' + it.m + ' (' + MEAL_CODES[it.m] + '): ' + it.r + ' «' + RMAP[it.r].n + '», ' + ctx.info[it.r].kcal + ' ккал на взрослую порцию' +
        (ov.length ? ' [' + ov.join('; ') + ']' : '');
    });
    (plan.extras || []).filter((x) => x.d === d).forEach((x) => lines.push('  сверх меню: «' + x.n + '» для ' + x.who + ', ' + r0(x.kcal) + ' ккал'));
    const dt = dayTotals(ctx, plan, d);
    lines.push('  итого за день: ' + dt.people.map((x) => x.person.name + ' ' + r0(x.t.kcal) + ' ккал (Б ' + r0(x.t.p) + ', Ж ' + r0(x.t.f) + ', У ' + r0(x.t.c) + ')').join('; '));
    return 'День ' + d + ' (' + DAYS[d] + '):\n' + lines.join('\n');
  }).join('\n');
  const catalog = ['b', 'm', 's'].map((t) => ctx.pools[t].map((id) => id + ' | ' + t + ' | ' + RMAP[id].n + ' | ' + ctx.info[id].kcal +
    ' ккал | ' + r0(ctx.info[id].full) + ' ₴').join('\n')).join('\n');
  return [
    'Ты — помощник в приложении «Лёгкость»: меню на неделю под бюджет для семьи, магазин ' + store + ', цены в гривнах.',
    'Отвечай по-русски, коротко (1–3 предложения). Всегда отвечай вызовом функции reply: message — текст для пользователя, actions — изменения меню (пустой массив, если менять нечего).',
    'Действия:',
    '- replace: заменить общее блюдо в день day и приём meal на рецепт recipe из каталога. Тип рецепта: b — завтрак, m — обед или ужин, s — перекус.',
    '- custom: человек person (id или all) в этот приём ест не общее блюдо, а своё: name и КБЖУ на одного человека, cost_uah — на всех, кого касается. Пример: «в среду на ужин я пью пиво с чипсами» → custom, day 2, meal d, person ' + me.id + '.',
    '- skip: человек не ест этот приём (например, обедает не дома). restore: вернуть ему общее блюдо.',
    '- extra: что-то сверх меню в этот день (meal не нужен): name, КБЖУ на одного, cost_uah на всех.',
    'Правила: дни 0 = Пн … 6 = Вс, только из плана. Приём только тот, что есть в этот день. Если просьба неясна — уточни в message и не меняй меню. КБЖУ и цены оценивай реалистично для Украины. На вопросы о съеденном отвечай по итогам ниже.',
    'Сегодня ' + todayIso + '. Неделя начинается ' + plan.start + '.',
    '«Я», «мне», «меня» — это ' + me.id + ' (' + me.name + ').',
    'Люди (id — имя — кто, порция, цель):\n' + people,
    'Меню:\n' + days,
    'Каталог рецептов (id | тип | название | ккал на взрослую порцию | ₴ за порцию):\n' + catalog,
  ].join('\n');
}

// Достаём из ответа модели { message, actions } — вызов функции или JSON в тексте
function parseAiReply(data) {
  const msg = data && data.choices && data.choices[0] && data.choices[0].message;
  if (!msg) throw new Error('Модель вернула пустой ответ');
  const call = (msg.tool_calls || [])[0];
  let args = null;
  if (call && call.function && call.function.arguments) {
    try { args = JSON.parse(call.function.arguments); } catch (err) { args = null; }
  }
  if (!args && typeof msg.content === 'string' && msg.content.trim()) {
    const m = msg.content.match(/\{[\s\S]*\}/);
    if (m) { try { args = JSON.parse(m[0]); } catch (err) { args = null; } }
    if (!args) args = { message: msg.content.trim(), actions: [] };
  }
  if (!args) throw new Error('Модель ответила в неожиданном формате');
  let actions = args.actions;
  if (typeof actions === 'string') { try { actions = JSON.parse(actions); } catch (err) { actions = []; } }
  return { message: String(args.message || '').slice(0, 2000), actions: Array.isArray(actions) ? actions : [] };
}

function aiNum(v, max) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0;
}
function aiName(v) { return String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60); }

// Применяем правки к копии плана; неподходящие пропускаем и объясняем почему
function applyActions(ctx, plan, actions) {
  const next = JSON.parse(JSON.stringify(plan));
  next.extras = next.extras || [];
  const done = [];
  const skipped = [];
  const ids = ctx.people.map((p) => p.id);
  const nameOf = (id) => (id === 'all' ? 'все' : (ctx.people.find((p) => p.id === id) || {}).name);
  actions.slice(0, 20).forEach((a, n) => {
    if (!a || typeof a !== 'object') { skipped.push('пустое действие'); return; }
    const d = typeof a.day === 'number' ? a.day : (typeof a.day === 'string' && a.day.trim() !== '' ? Number(a.day) : NaN);
    const meal = a.meal;
    const who = a.person && a.person !== 'all' ? String(a.person) : 'all';
    if (!(Number.isInteger(d) && d >= 0 && d <= 6)) { skipped.push('неверный день'); return; }
    if (who !== 'all' && !ids.includes(who)) { skipped.push('неизвестный человек «' + who + '»'); return; }
    const targets = who === 'all' ? ids : [who];
    const label = DAYS[d] + (meal && MEAL_NAME[meal] ? ' · ' + MEAL_NAME[meal] : '');
    const it = next.items.find((x) => x.d === d && x.m === meal);
    const macro = { kcal: aiNum(a.kcal, 6000), p: aiNum(a.protein, 600), f: aiNum(a.fat, 600), c: aiNum(a.carbs, 1200) };
    const cost = aiNum(a.cost_uah, 50000);
    const name = aiName(a.name);
    if (a.type === 'replace') {
      const r = RMAP[a.recipe];
      if (!it || !r || r.m !== typeOfMeal(meal)) { skipped.push(label + ': нет подходящего рецепта'); return; }
      // только рецепты из допустимого пула: аллергии, диета и «не люблю» не обходятся
      if (!ctx.pools[r.m].includes(r.id)) { skipped.push(label + ': «' + r.n + '» не подходит под ограничения (аллергии, тип питания)'); return; }
      const old = it.r;
      it.r = r.id;
      it.left = false;
      if (meal === 'd') next.items.forEach((x) => { if (x.left && x.m === 'l' && x.d === d + 1 && x.r === old) x.r = r.id; });
      done.push(label + ': ' + r.n);
    } else if (a.type === 'extra' || (a.type === 'custom' && !it)) {
      next.extras.push(Object.assign({ id: 'x' + Date.now().toString(36) + n, d, who, n: name || 'Сверх меню', cost }, macro));
      done.push(DAYS[d] + ' · ' + nameOf(who) + ', сверх меню: ' + (name || 'без названия'));
    } else if (a.type === 'custom' || a.type === 'skip' || a.type === 'restore') {
      if (!it) { skipped.push(label + ': такого приёма нет в плане'); return; }
      it.ov = it.ov || {};
      targets.forEach((pid) => {
        if (a.type === 'restore') delete it.ov[pid];
        else if (a.type === 'skip') it.ov[pid] = { t: 'skip' };
        else it.ov[pid] = Object.assign({ t: 'custom', n: name || 'Своё блюдо', cost: cost / targets.length }, macro);
      });
      if (!Object.keys(it.ov).length) delete it.ov;
      const what = a.type === 'skip' ? 'не ест' : a.type === 'restore' ? 'как в меню' : (name || 'своё блюдо');
      done.push(label + ' · ' + nameOf(who) + ': ' + what);
    } else {
      skipped.push('непонятное действие «' + aiName(a.type) + '»');
    }
  });
  return { plan: next, done, skipped };
}
