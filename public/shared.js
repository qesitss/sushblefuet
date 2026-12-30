const EVENTS = [
  { id: 'upstairs_toilet',   name: 'Туалет наверху', desc: 'Забился и грозит затопить первый этаж',            img: '/events/upstairs_toilet.png' },
  { id: 'downstairs_toilet', name: 'Туалет внизу',   desc: 'Заклинило дверь и сорвало бачок',                  img: '/events/downstairs_toilet.png' },
  { id: 'septic_tank',       name: 'Септик',         desc: 'Пошел подозрительный запах, уровень на максимуме', img: '/events/septic_tank.png' },
  { id: 'coffee_machine',    name: 'Кофемашина',     desc: 'Шипит, плюется кипятком и отказывается варить',    img: '/events/coffee_machine.png' },
  { id: 'dishwasher',        name: 'Посудомойка',    desc: 'Встала посреди цикла с полной ванной пены',        img: '/events/dishwasher.png' },
  { id: 'kitchen_sink',      name: 'Раковина',       desc: 'Вода стоит по края, снизу капает',                 img: '/events/kitchen_sink.png' },
  { id: 'refrigerators',     name: 'Холодильники',   desc: 'Перестали морозить, еда и напитки под угрозой',    img: '/events/refrigerators.png' }
];
const ITEMS = [
  { id: 'wire',           name: 'Бухта проволоки',   img: '/items/1.png' },
  { id: 'wrench',         name: 'Разводной ключ',    img: '/items/2.png' },
  { id: 'flashlight',     name: 'Фонарик',           img: '/items/3.png' },
  { id: 'saw',            name: 'Ножовка',           img: '/items/4.png' },
  { id: 'soldering_iron', name: 'Паяльник',          img: '/items/5.png' },
  { id: 'jerry_can',      name: 'Канистра',          img: '/items/6.png' },
  { id: 'screws',         name: 'Пакет саморезов',   img: '/items/7.png' },
  { id: 'cement_bag',     name: 'Мешок цемента',     img: '/items/8.png' },
  { id: 'bucket',         name: 'Ведро',             img: '/items/9.png' },
  { id: 'crowbar',        name: 'Лом-гвоздодёр',     img: '/items/10.png' },
  { id: 'blue_tape',      name: 'Синяя изолента',    img: '/items/11.png' },
  { id: 'zip_tie',        name: 'Пластиковый хомут', img: '/items/12.png' }
];
const EV = id => EVENTS.find(e => e.id === id);
const IT = id => ITEMS.find(i => i.id === id) || { id: id, name: id, img: '' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

const TG = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (TG) { try { TG.ready(); TG.expand(); TG.setHeaderColor('#0E0E0C'); TG.setBackgroundColor('#0E0E0C'); } catch (e) {} }
const tgUser = TG && TG.initDataUnsafe && TG.initDataUnsafe.user ? TG.initDataUnsafe.user : null;
const tgStart = TG && TG.initDataUnsafe ? TG.initDataUnsafe.start_param : null;
const haptic = kind => { try { if (!TG || !TG.HapticFeedback) return; if (kind === 'ok' || kind === 'bad') TG.HapticFeedback.notificationOccurred(kind === 'ok' ? 'success' : 'error'); else TG.HapticFeedback.impactOccurred(kind || 'light'); } catch (e) {} };

/* FALLBACK-КАРТИНКА: жёсткий бункерный значок */
const FALLBACK_IMG = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">' +
  '<rect width="600" height="600" fill="#151513"/>' +
  '<rect x="20" y="20" width="560" height="560" fill="none" stroke="#3A3A33" stroke-width="2"/>' +
  '<text x="300" y="330" font-family="Courier New,monospace" font-size="120" fill="#D9A521" text-anchor="middle">🤴</text>' +
  '<text x="300" y="430" font-family="Courier New,monospace" font-size="28" fill="#9A978C" text-anchor="middle" letter-spacing="6">НЕТ ФОТО</text>' +
  '</svg>'
);

/* Авто-подмена .jpg → .png при ошибке загрузки события */
document.addEventListener('error', e => {
  const t = e.target;
  if (!t || t.tagName !== 'IMG') return;
  if (t.dataset.fb === '1') return;
  // Если это картинка события и ещё не пробовали .png — пробуем
  if (t.src.endsWith('.jpg') && !t.dataset.triedPng) {
    t.dataset.triedPng = '1';
    t.src = t.src.replace(/\.jpg$/, '.png');
    return;
  }
  t.dataset.fb = '1';
  t.src = FALLBACK_IMG;
}, true);

/* ЗВУК */
const Sound = (() => {
  let ctx = null, master = null;
  let muted = localStorage.getItem('sush_mute') === '1';
  const ensure = () => {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  };
  document.addEventListener('pointerdown', ensure);
  const tone = (f, dur, type, g, when, slide) => {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g || 0.2, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; localStorage.setItem('sush_mute', muted ? '1' : '0'); if (master) master.gain.value = muted ? 0 : 0.9; return muted; },
    click() { tone(620, 0.06, 'square', 0.08); },
    join() { tone(880, 0.09, 'square', 0.1); tone(1320, 0.1, 'square', 0.08, 0.07); },
    whoosh() { tone(300, 0.3, 'sawtooth', 0.1, 0, 900); },
    flip() { tone(900, 0.06, 'square', 0.1); tone(1400, 0.05, 'square', 0.08, 0.05); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'square', 0.12, i * 0.09)); },
    bad() { tone(140, 0.4, 'sawtooth', 0.16, 0, 90); tone(92, 0.55, 'sawtooth', 0.14, 0.1, 60); },
    drum() { tone(160, 0.22, 'square', 0.2, 0, 55); },
    fanfare(win) { (win ? [523, 659, 784, 1047, 1319] : [392, 370, 349, 330, 262]).forEach((f, i) => tone(f, 0.34, win ? 'square' : 'sawtooth', 0.12, i * 0.13)); }
  };
})();
function bindSoundBtn(btn) {
  const paint = () => { btn.textContent = Sound.muted ? '🔇' : '🔊'; };
  paint();
  btn.addEventListener('click', () => { Sound.toggle(); paint(); if (!Sound.muted) Sound.click(); });
}

function toast(msg, ok) {
  let w = $('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; document.body.appendChild(w); }
  const t = document.createElement('div'); t.className = 'toast' + (ok ? ' ok' : ''); t.textContent = msg;
  w.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2600);
}

let confettiStop = null;
function confetti(colors) {
  let cv = $('#confetti');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; cv.style.cssText = 'position:fixed;inset:0;z-index:90;pointer-events:none'; document.body.appendChild(cv); }
  if (confettiStop) confettiStop();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const ps = Array.from({ length: 90 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.4, y: H * 0.35,
    vx: (Math.random() - 0.5) * 10, vy: -Math.random() * 12 - 4,
    w: 6 + Math.random() * 6, h: 10 + Math.random() * 8,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)]
  }));
  const t0 = performance.now(); let raf = 0, stopped = false;
  const loop = now => {
    if (stopped) return;
    const t = now - t0; g.clearRect(0, 0, W, H);
    ps.forEach(p => { p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - t / 3000); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
    if (t < 3000) raf = requestAnimationFrame(loop); else g.clearRect(0, 0, W, H);
  };
  raf = requestAnimationFrame(loop);
  confettiStop = () => { stopped = true; cancelAnimationFrame(raf); g.clearRect(0, 0, W, H); };
}

function itemCardHTML(id, cls) {
  const it = IT(id);
  return '<div class="itemcard ' + (cls || '') + '" data-item="' + it.id + '"><img src="' + it.img + '" alt="' + esc(it.name) + '"><div class="nm">' + esc(it.name) + '</div></div>';
}

const RULES_HTML =
  '<ul>' +
  '<li><b class="g">5–10 игроков</b>, до <b class="g">7 раундов</b>. Роли на всю игру: мирные и предатели (1 при 5–7, 2 при 8–10, знают друг друга).</li>' +
  '<li>Раунд: ломается <b class="g">система</b>, загадывается секретный <b class="g">рецепт из 3 предметов</b>.</li>' +
  '<li><b class="g">2 дежурных</b> видят рецепт и объясняют предметы намёками, не называя их. Карт не кидают.</li>' +
  '<li><b class="g">Мирные</b> кидают по 1 карте со своей руки в стол ремонта (3 слота, анонимно, только первые 3).</li>' +
  '<li><b class="g">Предатель</b>: кинуть любую карту как саботаж ИЛИ угадать рецепт через перехват (3 слота).</li>' +
  '<li>Стол совпал с рецептом и чисто → <b class="g">+1 мирным</b>. Иначе <b class="g">+1 предателям</b>.</li>' +
  '<li><b class="g">Суд 30 сек</b>: кого в баню ♨️. Выбывший показывает роль. Мёртвые только смотрят.</li>' +
  '<li>Победа мирных: <b class="g">4 очка</b> или изгнаны все предатели. Предателей: <b class="g">4 очка</b> или их не меньше, чем мирных.</li>' +
  '<li>Ведущий у телевизора жмёт <b class="g">«Далее»</b>, когда все готовы — таймеры есть, но не обязательны.</li>' +
  '</ul>';
