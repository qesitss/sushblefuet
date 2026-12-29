/* Общие константы, звук, рулетка, хелперы */
const EVENTS = [
  { id: 'upstairs_toilet', name: 'Туалет наверху', desc: 'Забился и грозит затопить первый этаж', img: '/events/upstairs_toilet.jpg' },
  { id: 'downstairs_toilet', name: 'Туалет внизу', desc: 'Заклинило дверь и сорвало бачок', img: '/events/downstairs_toilet.jpg' },
  { id: 'septic_tank', name: 'Септик', desc: 'Пошел подозрительный запах, уровень на максимуме', img: '/events/septic_tank.jpg' },
  { id: 'coffee_machine', name: 'Кофемашина', desc: 'Шипит, плюется кипятком и отказывается варить', img: '/events/coffee_machine.jpg' },
  { id: 'dishwasher', name: 'Посудомойка', desc: 'Встала посреди цикла с полной ванной пены', img: '/events/dishwasher.jpg' },
  { id: 'kitchen_sink', name: 'Раковина', desc: 'Вода стоит по края, снизу капает', img: '/items/../events/kitchen_sink.jpg' },
  { id: 'refrigerators', name: 'Холодильники', desc: 'Перестали морозить, еда и напитки под угрозой', img: '/events/refrigerators.jpg' }
];
EVENTS[5].img = '/events/kitchen_sink.jpg';
const ITEMS = [
  { id: 'blue_tape', name: 'Синяя изолента', img: '/items/blue_tape.jpg' },
  { id: 'wrench', name: 'Разводной ключ', img: '/items/wrench.jpg' },
  { id: 'plunger', name: 'Вантуз', img: '/items/plunger.jpg' },
  { id: 'sledgehammer', name: 'Кувалда', img: '/items/sledgehammer.jpg' },
  { id: 'wd40', name: 'ВД-40', img: '/items/wd40.jpg' },
  { id: 'pliers', name: 'Пассатижи', img: '/items/pliers.jpg' },
  { id: 'cement_bag', name: 'Мешок цемента', img: '/items/cement_bag.jpg' },
  { id: 'soldering_iron', name: 'Паяльник', img: '/items/soldering_iron.jpg' },
  { id: 'zip_tie', name: 'Пластиковый хомут', img: '/items/zip_tie.jpg' },
  { id: 'super_glue', name: 'Суперклей', img: '/items/super_glue.jpg' },
  { id: 'chainsaw', name: 'Бензопила', img: '/items/chainsaw.jpg' },
  { id: 'metal_file', name: 'Напильник', img: '/items/metal_file.jpg' },
  { id: 'headlamp', name: 'Фонарик налобный', img: '/items/headlamp.jpg' },
  { id: 'staple_gun', name: 'Строительный степлер', img: '/items/staple_gun.jpg' },
  { id: 'tape_measure', name: 'Рулетка', img: '/items/tape_measure.jpg' }
];
const EV = id => EVENTS.find(e => e.id === id);
const IT = id => ITEMS.find(i => i.id === id) || { id, name: id, img: '' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/* Telegram */
const TG = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (TG) { try { TG.ready(); TG.expand(); TG.setHeaderColor('#0F0F11'); TG.setBackgroundColor('#0F0F11'); } catch (e) {} }
const tgUser = TG && TG.initDataUnsafe && TG.initDataUnsafe.user ? TG.initDataUnsafe.user : null;
const tgStart = TG && TG.initDataUnsafe ? TG.initDataUnsafe.start_param : null;
const haptic = kind => { try { if (!TG || !TG.HapticFeedback) return; if (kind === 'ok' || kind === 'bad') TG.HapticFeedback.notificationOccurred(kind === 'ok' ? 'success' : 'error'); else TG.HapticFeedback.impactOccurred(kind || 'light'); } catch (e) {} };

/* Fallback картинок: тёмный градиент + иконка */
const FALLBACK_IMG = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#232330"/><stop offset="1" stop-color="#0B0B0F"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><g fill="none" stroke="#6E6A7C" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"><path d="M300 170 430 240v140L300 450 170 380V240Z"/><path d="M170 240l130 70 130-70M300 310v140"/></g><circle cx="300" cy="240" r="18" fill="#EF4444"/></svg>');
document.addEventListener('error', e => {
  const t = e.target;
  if (t && t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = FALLBACK_IMG; }
}, true);

/* Звук (WebAudio-синтез, без файлов) */
const Sound = (() => {
  let ctx = null, master = null;
  let muted = localStorage.getItem('sush_mute') === '1';
  const ensure = () => {
    if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  };
  document.addEventListener('pointerdown', ensure, { once: false });
  const tone = (f, dur, type, g, when, slide) => {
    if (!ensure() || muted) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(g || 0.2, t + 0.012); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master); o.start(t); o.stop(t + dur + 0.05);
  };
  const noise = (dur, g, f0, f1) => {
    if (!ensure() || muted) return;
    const t = ctx.currentTime, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gn = ctx.createGain(); gn.gain.setValueAtTime(g, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp); bp.connect(gn); gn.connect(master); src.start(t);
  };
  let lastTick = 0;
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; localStorage.setItem('sush_mute', muted ? '1' : '0'); if (master) master.gain.value = muted ? 0 : 0.9; return muted; },
    tick() { const n = performance.now(); if (n - lastTick < 45) return; lastTick = n; tone(1700, 0.035, 'square', 0.05); },
    click() { tone(620, 0.06, 'triangle', 0.12); },
    join() { tone(880, 0.09, 'sine', 0.14); tone(1320, 0.1, 'sine', 0.1, 0.07); },
    whoosh() { noise(0.35, 0.22, 400, 2400); },
    flip() { tone(900, 0.06, 'triangle', 0.14); tone(1400, 0.05, 'triangle', 0.1, 0.05); },
    good() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'sine', 0.16, i * 0.09)); },
    bad() { tone(140, 0.4, 'sawtooth', 0.2, 0, 90); tone(92, 0.55, 'sawtooth', 0.18, 0.1, 60); },
    drum() { tone(160, 0.22, 'sine', 0.3, 0, 55); },
    land() { tone(392, 0.16, 'triangle', 0.2); tone(587, 0.22, 'triangle', 0.18, 0.1); },
    fanfare(win) { (win ? [523, 659, 784, 1047, 1319] : [392, 370, 349, 330, 262]).forEach((f, i) => tone(f, 0.34, win ? 'sine' : 'sawtooth', 0.16, i * 0.13)); }
  };
})();
function bindSoundBtn(btn) {
  const paint = () => { btn.textContent = Sound.muted ? '🔇' : '🔊'; btn.title = Sound.muted ? 'Звук выключен' : 'Звук включён'; };
  paint();
  btn.addEventListener('click', () => { Sound.toggle(); paint(); if (!Sound.muted) Sound.click(); });
}

/* Тосты */
function toast(msg, ok) {
  let w = $('.toast-wrap'); if (!w) { w = document.createElement('div'); w.className = 'toast-wrap'; document.body.appendChild(w); }
  const t = document.createElement('div'); t.className = 'toast' + (ok ? ' ok' : ''); t.textContent = msg;
  w.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, 2600);
}

/* Детерминированный ГПСЧ для рулетки */
function mulberry32(a) { return function() { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* Рулетка событий в стиле кейсов */
function buildRoulette(container, spin, opts) {
  const o = Object.assign({ cardW: 250, gap: 16, duration: 5400 }, opts || {});
  container.innerHTML = '';
  container.style.setProperty('--rw', o.cardW + 'px');
  container.style.setProperty('--rg', o.gap + 'px');
  const rand = mulberry32(spin.seed);
  const strip = document.createElement('div'); strip.className = 'rstrip';
  const cards = [];
  for (let i = 0; i < spin.count; i++) {
    const ev = i === spin.index ? EV(spin.target) : EVENTS[Math.floor(rand() * EVENTS.length)];
    const c = document.createElement('div'); c.className = 'rcard';
    c.innerHTML = '<img src="' + ev.img + '" alt=""><div class="nm">' + esc(ev.name) + '</div>';
    strip.appendChild(c); cards.push(c);
  }
  const needle = document.createElement('div'); needle.className = 'rneedle';
  const fade = document.createElement('div'); fade.className = 'rfade';
  container.appendChild(strip); container.appendChild(fade); container.appendChild(needle);
  const step = o.cardW + o.gap;
  const jitter = (rand() - 0.5) * o.cardW * 0.55;
  const target = spin.index * step + o.cardW / 2 - container.clientWidth / 2 + jitter;
  strip.style.transform = 'translateX(0px)';
  let raf = 0, done = false, lastIdx = -1;
  const readX = () => { const tr = getComputedStyle(strip).transform; if (!tr || tr === 'none') return 0; try { return new DOMMatrixReadOnly(tr).m41; } catch (e) { const m = tr.match(/matrix\(([^)]+)\)/); return m ? parseFloat(m[1].split(',')[4]) : 0; } };
  const loop = () => {
    const x = -readX();
    const idx = Math.floor((x + container.clientWidth / 2) / step);
    if (idx !== lastIdx) { lastIdx = idx; Sound.tick(); }
    if (!done) raf = requestAnimationFrame(loop);
  };
  requestAnimationFrame(() => requestAnimationFrame(() => {
    strip.style.transition = 'transform ' + o.duration + 'ms cubic-bezier(.1,.75,.06,1)';
    strip.style.transform = 'translateX(' + (-target) + 'px)';
    raf = requestAnimationFrame(loop);
  }));
  const finish = () => {
    if (done) return; done = true; cancelAnimationFrame(raf);
    cards[spin.index].classList.add('hit'); cards[spin.index].style.transform = 'scale(1.05)';
    Sound.land(); haptic('ok');
    if (o.onDone) o.onDone(EV(spin.target));
  };
  strip.addEventListener('transitionend', finish, { once: true });
  setTimeout(finish, o.duration + 400);
  return () => { done = true; cancelAnimationFrame(raf); };
}

/* Конфетти / искры */
let confettiStop = null;
function confetti(colors) {
  let cv = $('#confetti');
  if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv); }
  if (confettiStop) confettiStop();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const ps = Array.from({ length: 150 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.4, y: H * 0.35,
    vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 13 - 4,
    w: 5 + Math.random() * 8, h: 8 + Math.random() * 10,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
    c: colors[Math.floor(Math.random() * colors.length)]
  }));
  const t0 = performance.now(); let raf = 0, stopped = false;
  const loop = now => {
    if (stopped) return;
    const t = now - t0; g.clearRect(0, 0, W, H);
    ps.forEach(p => { p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - t / 3800); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
    if (t < 3800) raf = requestAnimationFrame(loop); else g.clearRect(0, 0, W, H);
  };
  raf = requestAnimationFrame(loop);
  confettiStop = () => { stopped = true; cancelAnimationFrame(raf); g.clearRect(0, 0, W, H); };
}

function itemCardHTML(id, cls) {
  const it = IT(id);
  return '<div class="itemcard ' + (cls || '') + '" data-item="' + it.id + '"><img src="' + it.img + '" alt="' + esc(it.name) + '" loading="lazy"><div class="nm">' + esc(it.name) + '</div></div>';
}