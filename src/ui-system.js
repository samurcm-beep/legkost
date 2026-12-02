// ===== Установка на телефон, офлайн, резервная копия, кнопка «Назад» на Android =====
const APK_URL = 'https://github.com/samurcm-beep/legkost/releases/latest/download/legkost.apk';
const SITE_URL = 'https://samurcm-beep.github.io/legkost/';
const IS_NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
let installPrompt = null;

// ---------- офлайн и сохранность данных ----------
function setupStorage() {
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then((ok) => (ok ? true : navigator.storage.persist())).catch((err) => console.warn('persist', err));
  }
  if (!IS_NATIVE && 'serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Офлайн-режим не включился', err));
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
}

// ---------- установка ----------
function installHtml() {
  let how;
  if (IS_NATIVE) how = '<p class="sub">Это приложение уже установлено на телефон.</p>';
  else if (IS_STANDALONE) how = '<p class="sub">Приложение уже открыто с рабочего стола — всё сохраняется на этом устройстве.</p>';
  else if (IS_IOS) how = '<div class="note"><div class="t1"><span class="emo">🍎</span>iPhone, Safari</div><p>1. Нажми «Поделиться» внизу экрана (квадрат со стрелкой).<br>2. Выбери «На экран „Домой“».<br>3. Нажми «Добавить» — иконка «Лёгкость» появится на рабочем столе.<br>Открывай приложение с иконки: так данные хранятся надёжнее, чем во вкладке.</p></div>';
  else how = (installPrompt ? '<button class="cta" data-a="installPwa">Установить на рабочий стол</button>' :
    '<div class="note"><div class="t1"><span class="emo">🤖</span>Android, Chrome</div><p>Меню ⋮ браузера → «Добавить на гл. экран» или «Установить приложение».</p></div>') +
    '<div class="note"><div class="t1"><span class="emo">📦</span>Или APK</div><p>Отдельное приложение для Android: <a href="' + APK_URL + '">скачать legkost.apk</a>. ' +
    'При установке Android попросит разрешить установку из этого источника.</p></div>';
  return '<h2>Установить на телефон</h2>' + how + '<p class="sub" style="margin-top:12px;font-size:12px">Адрес приложения: ' + SITE_URL + '</p>';
}
ACT.install = () => { closeSheet(); openSheet(installHtml()); };
ACT.installPwa = async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  try { await installPrompt.userChoice; } catch (err) { console.warn(err); }
  installPrompt = null;
  closeSheet();
};

// ---------- резервная копия ----------
function backupText() {
  return JSON.stringify({ app: 'legkost', v: 1, at: new Date().toISOString(), state: S, model: aiSettings().model || null });
}
function backupHtml() {
  return '<h2>Резервная копия</h2><p class="sub">Всё хранится на этом устройстве и не пропадает после закрытия. Копия нужна на случай смены телефона, ' +
    'переустановки или очистки браузера. Ключ OpenRouter в копию не попадает.</p>' +
    (IS_NATIVE ? '' : '<button class="cta" data-a="backupSave">Сохранить файл копии</button>') +
    '<button class="btn2" data-a="backupCopy">Скопировать копию как текст</button>' +
    '<div class="cap" style="margin:18px 0 8px">Восстановить</div><label class="btn2" style="display:grid;place-items:center;cursor:pointer">Выбрать файл копии' +
    '<input type="file" accept=".json,application/json,text/plain" data-i="backupFile" style="display:none"></label>' +
    '<label class="fld"><span>или вставь текст копии</span><textarea id="backupPaste" rows="3" style="width:100%;border-radius:14px;border:1px solid #efe3cd;padding:10px;font:inherit;font-size:16px"></textarea></label>' +
    '<button class="btn2" data-a="backupRestore">Восстановить из текста</button>';
}
ACT.backup = () => { closeSheet(); openSheet(backupHtml()); };
ACT.backupSave = async () => {
  const name = 'legkost-backup-' + isoDate(new Date()) + '.json';
  const file = new File([backupText()], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Лёгкость — резервная копия' }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  toast('Файл копии сохранён');
};
ACT.backupCopy = () => copyText(backupText(), 'Копия скопирована — сохрани её в заметки или отправь себе');
function restoreFrom(text) {
  let data;
  try { data = JSON.parse(String(text || '').trim()); } catch (err) { toast('Это не похоже на копию «Лёгкости»'); return; }
  if (!data || data.app !== 'legkost' || !data.state || !data.state.ans) { toast('Это не похоже на копию «Лёгкости»'); return; }
  try { localStorage.setItem(STORE_KEY, JSON.stringify(data.state)); } catch (err) { toast('Браузер не дал сохранить данные'); return; }
  const restored = loadState();
  if (!restored) { toast('Копия повреждена — восстановить не получилось'); return; }
  S = restored;
  if (data.model && !aiSettings().model) saveAiSettings(Object.assign(aiSettings(), { model: data.model }));
  resetCtx();
  closeSheet();
  UI.day = null;
  go(S.screen, 'in');
  toast('Данные восстановлены');
}
ACT.backupRestore = () => restoreFrom((document.getElementById('backupPaste') || {}).value);
INP.backupFile = (v, el) => {
  const f = el.files && el.files[0];
  if (!f) return;
  if (f.size > 20 * 1024 * 1024) { toast('Файл слишком большой'); return; }
  f.text().then(restoreFrom).catch((err) => { console.warn(err); toast('Не получилось прочитать файл'); });
};

// ---------- аппаратная кнопка «Назад» на Android ----------
function handleBack() {
  if ($ovl.innerHTML) { UI.cook = null; closeSheet(); return true; }
  if (['recipe', 'list', 'pantry', 'chat'].includes(S.screen)) { go('week', 'back'); return true; }
  if (S.screen === 'onb' && S.step > 0) { ACT.back(); return true; }
  return false;
}
function setupBackButton() {
  const app = IS_NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!app) return;
  app.addListener('backButton', () => { if (!handleBack()) app.exitApp(); });
}

setupStorage();
setupBackButton();
