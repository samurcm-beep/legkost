// ===== Чат с помощником (OpenRouter) =====
const AI_STORE = 'legkost-ua-ai';
const CHAT_EXAMPLES = ['В среду на ужин я пью пиво с чипсами', 'Сделай пятницу без мяса', 'Во вторник я обедаю не дома', 'Сколько белка я съел за среду?'];
const AI_TIMEOUT_MS = 60000;

function aiSettings() {
  try { return JSON.parse(localStorage.getItem(AI_STORE)) || {}; } catch (err) { return {}; }
}
function saveAiSettings(st) {
  try { localStorage.setItem(AI_STORE, JSON.stringify(st)); return true; } catch (err) { console.warn(err); return false; }
}
function aiModel() { return aiSettings().model || AI_DEFAULT_MODEL; }
function aiModelName(id) { const m = AI_MODELS.find((x) => x[0] === id); return m ? m[1] : id; }

function bubble(m, i, lastUndo) {
  if (m.role === 'user') return '<div class="msg me">' + esc(m.text) + '</div>';
  const changes = m.changes && m.changes.length ? '<ul>' + m.changes.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '';
  const skipped = m.skipped && m.skipped.length ? '<ul class="skip">' + m.skipped.map((c) => '<li>не применено: ' + esc(c) + '</li>').join('') + '</ul>' : '';
  const undo = m.undo && i === lastUndo && S.undo && S.undo[m.undo] ? '<button class="undo" data-a="chatUndo" data-v="' + m.undo + '">Отменить эти изменения</button>' : '';
  const keyBtn = m.needKey ? '<button class="undo" data-a="aiSettings">Подключить OpenRouter</button>' : '';
  return '<div class="msg ai' + (m.err ? ' err' : '') + '">' + esc(m.text) + changes + skipped + undo + keyBtn + '</div>';
}
SCREENS.chat = () => {
  const msgs = S.chat || [];
  let lastUndo = -1;
  msgs.forEach((m, i) => { if (m.undo) lastUndo = i; });
  const hello = '<div class="msg ai">Привет! Я поправлю меню по твоей просьбе: заменю блюдо, учту, что кто-то ест другое или не ест дома, отвечу, сколько съедено. Например:' +
    '<div class="examples">' + CHAT_EXAMPLES.map((e) => '<button class="ex" data-a="chatExample">' + esc(e) + '</button>').join('') + '</div></div>';
  const typing = UI.aiBusy ? '<div class="typing" aria-label="Помощник думает"><i></i><i></i><i></i></div>' : '';
  const st = aiSettings();
  return '<div class="view"><div class="list-top"><button class="round" data-a="toWeek" aria-label="Назад">' + IC.back + '</button><div class="grow"><h1>Помощник</h1><div class="t2">' +
    (st.key ? esc(aiModelName(aiModel())) + ' · OpenRouter' : 'не подключён — нажми ⚙') + '</div></div><button class="round" data-a="aiSettings" aria-label="Настройки помощника">⚙</button></div>' +
    '<div class="scroll chat ' + animCls() + '" id="chatScroll">' + hello + msgs.map((m, i) => bubble(m, i, lastUndo)).join('') + typing + '</div>' +
    '<div class="chat-bar"><textarea id="chatIn" rows="1" maxlength="600" placeholder="Что поменять в меню?" aria-label="Сообщение помощнику">' +
    esc(UI.chatDraft || '') + '</textarea><button class="send" data-a="chatSend" aria-label="Отправить" ' + (UI.aiBusy ? 'disabled' : '') + '>➤</button></div></div>';
};
SCREENS.chatAfter = () => {
  const sc = document.getElementById('chatScroll');
  if (sc) sc.scrollTop = sc.scrollHeight;
  const inp = document.getElementById('chatIn');
  if (!inp) return;
  inp.addEventListener('input', () => { UI.chatDraft = inp.value; });
  inp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ACT.chatSend(); }
  });
};
function rerenderChat() { if (S.screen === 'chat') { UI.dir = 'none'; render(); } }

ACT.openChat = (v) => {
  closeSheet();
  if (v !== undefined && v !== '' && S.plan && !UI.chatDraft) UI.chatDraft = 'В ' + DAY_ACC[+v] + ' ';
  go('chat', 'in');
};
ACT.chatExample = (v, el) => { UI.chatDraft = el.textContent; rerenderChat(); };

function aiHistory() {
  return (S.chat || []).filter((m) => !m.err).slice(-12).map((m) => ({
    role: m.role,
    content: m.text + (m.changes && m.changes.length ? '\n[Изменено: ' + m.changes.join('; ') + ']' : ''),
  }));
}
function aiHttpError(status, body) {
  let detail = '';
  try { detail = (JSON.parse(body).error || {}).message || ''; } catch (err) { detail = ''; }
  if (status === 401) return 'Ключ OpenRouter не подошёл — проверь его в настройках ⚙.';
  if (status === 402) return 'На счёте OpenRouter закончились деньги — пополни баланс на openrouter.ai.';
  if (status === 429) return 'Слишком много запросов — попробуй через минуту.';
  if (status === 404 || status === 400) return 'OpenRouter не принял запрос' + (detail ? ': ' + detail : '') + '. Попробуй другую модель в настройках ⚙.';
  return 'Ошибка OpenRouter (код ' + status + ')' + (detail ? ': ' + detail : '') + '.';
}
async function callAi(messages) {
  const st = aiSettings();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), AI_TIMEOUT_MS);
  try {
    const res = await fetch(AI_URL, {
      method: 'POST',
      signal: ctl.signal,
      headers: { Authorization: 'Bearer ' + st.key, 'Content-Type': 'application/json', 'X-Title': 'Legkost meal planner' },
      body: JSON.stringify({
        model: aiModel(), messages, tools: [AI_TOOL], tool_choice: { type: 'function', function: { name: 'reply' } },
        temperature: 0.2, max_tokens: 1500,
      }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(aiHttpError(res.status, text));
    return parseAiReply(JSON.parse(text));
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Помощник не ответил за минуту — попробуй ещё раз.');
    if (err instanceof TypeError) throw new Error('Нет связи с OpenRouter — проверь интернет.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

ACT.chatSend = async () => {
  const inp = document.getElementById('chatIn');
  const text = (inp ? inp.value : UI.chatDraft || '').trim();
  if (!text || UI.aiBusy) return;
  if (!S.plan) { toast('Сначала собери меню на неделю'); return; }
  S.chat = S.chat || [];
  S.chat.push({ role: 'user', text: text.slice(0, 600) });
  UI.chatDraft = '';
  if (!aiSettings().key) {
    S.chat.push({ role: 'assistant', text: 'Чтобы я мог менять меню, подключи OpenRouter: вставь ключ в настройках.', err: true, needKey: true });
    save(); rerenderChat();
    return;
  }
  UI.aiBusy = true;
  save(); rerenderChat();
  const planRef = S.plan;
  const chatRef = S.chat;
  try {
    const c = ctx();
    const messages = [{ role: 'system', content: aiSystemPrompt(c, S.plan, isoDate(new Date())) }].concat(aiHistory());
    const reply = await callAi(messages);
    // пока ждали ответ, план могли пересобрать или сбросить — тогда правки не применяем
    if (S.plan !== planRef || S.chat !== chatRef) { UI.aiBusy = false; rerenderChat(); return; }
    const entry = { role: 'assistant', text: reply.message || 'Готово.' };
    if (reply.actions.length) {
      const out = applyActions(ctx(), S.plan, reply.actions);
      if (out.done.length) {
        const id = 'u' + Date.now().toString(36);
        S.undo = S.undo || {};
        S.undo[id] = JSON.stringify({ items: S.plan.items, extras: S.plan.extras || [] });
        Object.keys(S.undo).slice(0, -5).forEach((k) => { delete S.undo[k]; });
        S.plan = out.plan;
        entry.changes = out.done;
        entry.undo = id;
      }
      if (out.skipped.length) entry.skipped = out.skipped;
    }
    S.chat.push(entry);
  } catch (err) {
    console.error('Помощник: ошибка запроса', err);
    if (S.chat !== chatRef) { UI.aiBusy = false; rerenderChat(); return; }
    S.chat.push({ role: 'assistant', text: err.message || 'Что-то пошло не так.', err: true });
  }
  UI.aiBusy = false;
  if (S.chat.length > 60) S.chat = S.chat.slice(-60);
  save();
  rerenderChat();
};
// Откатываем только меню (блюда, замены, «сверх меню»), запасы и бюджет не трогаем
ACT.chatUndo = (id) => {
  if (!S.undo || !S.undo[id] || !S.plan) return;
  const snap = JSON.parse(S.undo[id]);
  const ids = S.ans.people.map((p) => p.id);
  snap.items.forEach((it) => {
    Object.keys(it.ov || {}).forEach((pid) => { if (!ids.includes(pid)) delete it.ov[pid]; });
    if (it.ov && !Object.keys(it.ov).length) delete it.ov;
  });
  S.plan.items = snap.items;
  S.plan.extras = (snap.extras || []).filter((x) => x.who === 'all' || ids.includes(x.who));
  delete S.undo[id];
  save(); rerenderChat();
  toast('Изменения отменены');
};

// ---------- настройки OpenRouter ----------
function aiSettingsHtml() {
  const st = aiSettings();
  const model = UI.aiModelDraft || st.model || AI_DEFAULT_MODEL;
  const known = AI_MODELS.some((m) => m[0] === model);
  return '<h2>Подключение помощника</h2><p class="sub">Помощник работает через OpenRouter. Создай ключ на openrouter.ai/keys и вставь его сюда. ' +
    'Ключ хранится только в этом браузере и отправляется только на openrouter.ai. Запросы платные — оплачиваются с твоего баланса OpenRouter.</p>' +
    '<label class="fld"><span>Ключ OpenRouter</span><input id="aiKey" type="password" autocomplete="off" spellcheck="false" placeholder="sk-or-…" value="' + esc(st.key || '') + '"></label>' +
    '<div class="cap" style="margin:16px 0 8px">Модель</div><div class="list">' + AI_MODELS.map(([id, n, s]) => '<button class="card choice tap ' + (model === id ? 'sel' : '') +
      '" data-a="aiModel" data-v="' + id + '"><div class="grow"><div class="t1">' + n + '</div><div class="t2">' + s + '</div></div><span class="radio"></span></button>').join('') + '</div>' +
    '<label class="fld"><span>Или своя модель — id с openrouter.ai/models (нужна поддержка tools)</span><input id="aiCustom" spellcheck="false" placeholder="например, deepseek/deepseek-v4.1-flash" value="' +
    (known ? '' : esc(model)) + '"></label><button class="cta" style="margin-top:16px" data-a="aiSave">Сохранить</button>' +
    (st.key ? '<button class="btn2 red" data-a="aiForget">Удалить ключ с этого устройства</button>' : '');
}
ACT.aiSettings = () => { UI.aiModelDraft = null; UI.sheet = 'ai'; openSheet(aiSettingsHtml()); UI.sheet = 'ai'; };
ACT.aiModel = (v, el) => {
  UI.aiModelDraft = v;
  el.parentElement.querySelectorAll('[data-a="aiModel"]').forEach((b) => b.classList.toggle('sel', b === el));
  const custom = document.getElementById('aiCustom');
  if (custom) custom.value = '';
};
ACT.aiSave = () => {
  const key = (document.getElementById('aiKey').value || '').trim();
  const custom = (document.getElementById('aiCustom').value || '').trim();
  if (key && !/^[\w\-.:]{10,200}$/.test(key)) { toast('Ключ выглядит неправильно — скопируй его целиком'); return; }
  if (custom && !/^[\w\-.:/]{3,100}$/.test(custom)) { toast('Неверный id модели'); return; }
  const model = custom || UI.aiModelDraft || aiSettings().model || AI_DEFAULT_MODEL;
  if (!saveAiSettings({ key, model })) { toast('Браузер не дал сохранить настройки'); return; }
  closeSheet();
  rerenderChat();
  toast(key ? 'Помощник подключён: ' + aiModelName(model) : 'Сохранено, но без ключа помощник не заработает');
};
ACT.aiForget = () => {
  saveAiSettings({ model: aiSettings().model });
  closeSheet(); rerenderChat();
  toast('Ключ удалён с этого устройства');
};

// ---------- запуск ----------
render();
