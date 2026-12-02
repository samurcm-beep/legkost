// ===== Состояние, сохранение, общие помощники интерфейса =====
const STORE_KEY = 'legkost-ua-v1';

function newPersonId() { return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }
function defaultAns() {
  return {
    store: null, people: [{ id: 'p1', name: 'Я', kid: false, k: 1, goal: null }], meals: { b: true, l: true, d: true, s: false },
    days: [], app: [], diet: 'any', styles: [], cal: null, allergies: [], dislikes: [], home: [], budget: null,
  };
}
function freshState() {
  return {
    ans: defaultAns(), step: 0, screen: 'onb', plan: null, seed: String(Date.now()), checked: {}, saved: {}, cooked: {}, rating: {},
    pantry: {}, chat: [], undo: {}, weekNo: 1, nextStart: null,
  };
}
// Старые сохранения: «взрослые/дети» счётчиками → список людей с порциями
function migrateAns(raw) {
  if (Array.isArray(raw.people) && raw.people.length) return raw;
  const people = [];
  const adults = Number.isInteger(raw.adults) ? raw.adults : 1;
  const kids = Number.isInteger(raw.kids) ? raw.kids : 0;
  for (let i = 0; i < adults; i++) people.push({ id: 'p' + (i + 1), name: i ? 'Взрослый ' + (i + 1) : 'Я', kid: false, k: 1, goal: null });
  for (let i = 0; i < kids; i++) people.push({ id: 'k' + (i + 1), name: 'Ребёнок ' + (i + 1), kid: true, k: 0.5, goal: null });
  if (!people.length) people.push({ id: 'p1', name: 'Я', kid: false, k: 1, goal: null });
  if (raw.cal && raw.cal.on && raw.cal.kcal) people[0].goal = { aim: raw.cal.aim || 'keep', kcal: raw.cal.kcal, prof: raw.cal.prof || 'bal' };
  return Object.assign({}, raw, { people });
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !s.ans) return null;
    s.ans = Object.assign(defaultAns(), migrateAns(s.ans));
    if (s.plan) {
      s.plan.extras = s.plan.extras || [];
      s.plan.pantry = s.plan.pantry || {};
      s.plan.start = s.plan.start || mondayIso(new Date());
    }
    // план из другой версии (неизвестные рецепты) — сбрасываем, ответы оставляем
    const items = s.plan && s.plan.items;
    if (!Array.isArray(items) || items.some((it) => !it || !RMAP[it.r])) s.plan = null;
    if (!s.plan) s.screen = 'onb';
    else if (!['onb', 'week', 'list', 'pantry', 'chat'].includes(s.screen)) s.screen = 'week'; // рецепт и загрузку не восстанавливаем
    if (!(s.step >= 0 && s.step < 12)) s.step = 0;
    return Object.assign(freshState(), s);
  } catch (err) {
    console.warn('Не удалось прочитать сохранённый план', err);
    return null;
  }
}

let S = loadState() || freshState();
const UI = { dir: 'in', homeF: 'all', homeQ: '', disQ: '', ri: null, rid: null, portions: 1, units: false, tab: 'ing', edit: false, cook: null };
let CTX = null;

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (err) { console.warn('Сохранение недоступно', err); }
}
function ctx() {
  if (!CTX) CTX = buildCtx(S.ans, S.seed, S.pantry || {});
  return CTX;
}
function resetCtx() { CTX = null; }

// ---------- форматирование ----------
const NF = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
function money(v) { return NF.format(Math.round(v)) + ' ₴'; }
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function half(v) {
  const r = Math.max(0.5, Math.round(v * 2) / 2);
  const whole = Math.floor(r);
  const h = r - whole ? '½' : '';
  return (whole ? String(whole) : '') + h;
}
const UNIT_FORMS = {
  'стакан': ['стакан', 'стакана', 'стаканов'], 'зубчик': ['зубчик', 'зубчика', 'зубчиков'], 'пучок': ['пучок', 'пучка', 'пучков'],
  'лист': ['лист', 'листа', 'листов'], 'ломтик': ['ломтик', 'ломтика', 'ломтиков'],
};
function unitWord(u, r) {
  const f = UNIT_FORMS[u];
  if (!f) return u;
  return r % 1 ? f[1] : plural(r, f[0], f[1], f[2]);
}
function fmtQty(pid, q, units) {
  const pr = PRODUCTS[pid];
  if (pr.u === 'pcs') return half(q) + ' шт';
  if (units && pr.alt) {
    const r = Math.max(0.5, Math.round((q / pr.alt[1]) * 2) / 2);
    return '≈ ' + half(r) + ' ' + unitWord(pr.alt[0], r);
  }
  if (q >= 1000) return (Math.round(q / 100) / 10).toString().replace('.', ',') + ' кг';
  return Math.max(5, Math.round(q / (q >= 100 ? 10 : 5)) * (q >= 100 ? 10 : 5)) + ' г';
}
function photo(id) { return PHOTOS[id] || ''; }
function fmtK(k) { return String(Math.round(k * 100) / 100).replace('.', ','); }

// ---------- как купить: упаковки, штуки, на вес ----------
const LIQUIDS = ['sunflower_oil', 'olive_oil', 'soy_sauce'];
const BUY_WORDS = { 'кочан': ['кочан', 'кочана', 'кочанов'], 'головка': ['головка', 'головки', 'головок'],
  'кусок': ['кусок', 'куска', 'кусков'], 'стейк': ['стейк', 'стейка', 'стейков'] };
function fmtAmount(pid, q) {
  if (PRODUCTS[pid].u === 'pcs') return half(q) + ' шт';
  const liquid = LIQUIDS.includes(pid);
  if (q >= 1000) return (Math.round(q / 100) / 10).toString().replace('.', ',') + (liquid ? ' л' : ' кг');
  return Math.round(q) + (liquid ? ' мл' : ' г');
}
function fmtBuy(pid, b) {
  if (!b || b.kind === 'none') return '';
  if (b.kind === 'pack') return b.n + ' уп. по ' + fmtAmount(pid, b.size);
  if (b.kind === 'piece') {
    const forms = BUY_WORDS[b.word];
    const word = forms ? plural(b.n, forms[0], forms[1], forms[2]) : 'шт';
    return b.n + ' ' + word + (PRODUCTS[pid].u === 'pcs' ? '' : ' (~' + fmtAmount(pid, b.qty) + ')');
  }
  return fmtAmount(pid, b.qty) + ' на вес';
}

// ---------- эмодзи: если системный шрифт не знает символ, берём запасной ----------
const EMO_CACHE = {};
function emojiOk(e) {
  if (e in EMO_CACHE) return EMO_CACHE[e];
  let ok = true;
  try {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.textBaseline = 'top';
    x.font = '24px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    x.fillText(e, 0, 2);
    const d = x.getImageData(0, 0, 32, 32).data;
    let colored = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && !(d[i] === d[i + 1] && d[i + 1] === d[i + 2])) colored++;
    ok = colored > 25;
  } catch (err) { ok = true; }
  EMO_CACHE[e] = ok;
  return ok;
}
function emo(e, fb) { return fb && !emojiOk(e) ? fb : e; }
function pEmo(pid) { const p = PRODUCTS[pid]; return emo(p.e, p.fb); }

// ---------- иконки ----------
const IC = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
  markOn: '<svg viewBox="0 0 24 24" fill="#ef6a3e" stroke="#ef6a3e" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.5l2.2 11h10.6L20.5 8H6.6"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};

// ---------- шторка, тост ----------
const $phone = document.getElementById('phone');
const $app = document.getElementById('app');
const $ovl = document.getElementById('ovl');

function openSheet(html) {
  $ovl.innerHTML = '<div class="overlay" data-a="closeSheet"><div class="sheet" data-stop="1"><div class="handle"></div>' + html + '</div></div>';
}
function closeSheet() { $ovl.innerHTML = ''; UI.sheet = null; }
function toast(text) {
  const old = $phone.querySelector('.toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  $phone.appendChild(t);
  setTimeout(() => t.remove(), 2700);
}
async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
  } catch (err) {
    console.warn('Буфер обмена недоступен', err);
    toast('Не получилось скопировать — браузер запретил доступ к буферу');
  }
}

// ---------- маршрутизация и события ----------
const ACT = {};
const INP = {};
const SCREENS = {};

function go(screen, dir) {
  UI.dir = dir || 'in';
  S.screen = screen;
  save();
  render();
}
function render() {
  const fn = SCREENS[S.screen] || SCREENS.onb;
  try {
    $app.innerHTML = fn();
  } catch (err) {
    console.error('Экран не отрисовался, начинаем заново', err);
    try { localStorage.removeItem(STORE_KEY); } catch (e2) { console.warn(e2); }
    S = freshState();
    resetCtx();
    $app.innerHTML = SCREENS.onb();
    toast('Сохранённый план не открылся — начнём заново');
    return;
  }
  const sc = $app.querySelector('.scroll');
  if (sc && UI.keepScroll != null) { sc.scrollTop = UI.keepScroll; }
  UI.keepScroll = null;
  if (SCREENS[S.screen + 'After']) SCREENS[S.screen + 'After']();
}
function rerenderKeepScroll() {
  const sc = $app.querySelector('.scroll');
  UI.keepScroll = sc ? sc.scrollTop : null;
  UI.dir = 'none';
  render();
}
function animCls() {
  if (UI.dir === 'none') return '';
  return UI.dir === 'back' ? 'anim-back' : 'anim-in';
}

$phone.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (el.classList.contains('overlay') && e.target.closest('[data-stop]')) return; // клик внутри шторки, а не по фону
  if (el.disabled) return;
  const fn = ACT[el.dataset.a];
  if (fn) fn(el.dataset.v, el, e);
});
$phone.addEventListener('input', (e) => {
  const el = e.target.closest('[data-i]');
  if (el && el.type !== 'file' && INP[el.dataset.i]) INP[el.dataset.i](el.value, el);
});
// выбор файла: Safari не всегда шлёт input, поэтому слушаем change
$phone.addEventListener('change', (e) => {
  const el = e.target.closest('[data-i]');
  if (el && el.type === 'file' && INP[el.dataset.i]) INP[el.dataset.i](el.value, el);
});
$phone.addEventListener('keydown', (e) => {
  const el = e.target.closest('[data-enter]');
  if (el && e.key === 'Enter' && ACT[el.dataset.enter]) ACT[el.dataset.enter](el.value, el);
});
ACT.closeSheet = closeSheet;
