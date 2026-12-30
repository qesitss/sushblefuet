'use strict';
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const MAX_ROUNDS = 7, WIN_SCORE = 4;
const SPIN_MS = 0, DISCUSSION_MS = 0, REVEAL_MS = 0, VOTE_MS = 0, VOTE_RESULT_MS = 0;

const EVENTS = [
  { id: 'upstairs_toilet',   name: 'Туалет наверху', desc: 'Забился и грозит затопить первый этаж',            img: '/events/upstairs_toilet.jpg' },
  { id: 'downstairs_toilet', name: 'Туалет внизу',   desc: 'Заклинило дверь и сорвало бачок',                  img: '/events/downstairs_toilet.jpg' },
  { id: 'septic_tank',       name: 'Септик',         desc: 'Пошел подозрительный запах, уровень на максимуме', img: '/events/septic_tank.jpg' },
  { id: 'coffee_machine',    name: 'Кофемашина',     desc: 'Шипит, плюется кипятком и отказывается варить',    img: '/events/coffee_machine.jpg' },
  { id: 'dishwasher',        name: 'Посудомойка',    desc: 'Встала посреди цикла с полной ванной пены',        img: '/events/dishwasher.jpg' },
  { id: 'kitchen_sink',      name: 'Раковина',       desc: 'Вода стоит по края, снизу капает',                 img: '/events/kitchen_sink.jpg' },
  { id: 'refrigerators',     name: 'Холодильники',   desc: 'Перестали морозить, еда и напитки под угрозой',    img: '/events/refrigerators.jpg' }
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
const ITEM_IDS = ITEMS.map(i => i.id);
const BOT_NAMES = ['Санёк', 'Тётя Люся', 'Михалыч', 'Димон', 'Кот Борис', 'Баба Зина', 'Прораб', 'Жора', 'Витёк', 'Стас'];

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 1e6 });
let lastPublicUrl = '';
let botUsername = '';
app.use((req, res, next) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'http';
  if (host && !/^(localhost|127\.)/.test(host)) lastPublicUrl = proto + '://' + host;
  next();
});
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'], etag: false, maxAge: 0,
  setHeaders: res => res.setHeader('Cache-Control', 'no-store')
}));
app.get('/tv', (req, res) => res.sendFile(path.join(__dirname, 'public', 'tv.html')));
app.get('/play', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
const publicUrl = () => process.env.PUBLIC_URL || lastPublicUrl || ('http://localhost:' + PORT);

function verifyInitData(initData) {
  if (!BOT_TOKEN || !initData) return { ok: false, user: null };
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash'); if (!hash) return { ok: false, user: null };
    params.delete('hash'); params.delete('signature');
    const dcs = [...params.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => k + '=' + v).join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const calc = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
    if (calc !== hash) return { ok: false, user: null };
    const authDate = +params.get('auth_date') || 0;
    if (Date.now() / 1000 - authDate > 86400) return { ok: false, user: null };
    return { ok: true, user: JSON.parse(params.get('user') || 'null') };
  } catch (e) { return { ok: false, user: null }; }
}
if (BOT_TOKEN) {
  try {
    const { Telegraf, Markup } = require('telegraf');
    const bot = new Telegraf(BOT_TOKEN);
    bot.start(ctx => {
      const code = (ctx.startPayload || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
      const url = publicUrl() + (code ? '/?room=' + code : '');
      ctx.replyWithHTML('👑 <b>СУШЬ БЛЕФУЕТ</b>\n\nПати-игра про ремонт, блеф и предателей.\n' + (code ? 'Комната: <b>' + code + '</b>\n' : '') + '\n5–10 игроков · телефоны + один экран',
        Markup.inlineKeyboard([[Markup.button.webApp('🎮 Играть', url)], [Markup.button.url('📺 ТВ-экран', publicUrl() + '/tv')]]));
    });
    bot.command('tv', ctx => ctx.reply('📺 Экран: ' + publicUrl() + '/tv'));
    bot.telegram.getMe().then(u => { botUsername = u.username; }).catch(() => {});
    bot.telegram.setChatMenuButton({ menuButton: { type: 'web_app', text: 'Играть', web_app: { url: publicUrl() } } }).catch(() => {});
    bot.launch({ dropPendingUpdates: true }).catch(e => console.error('Bot launch failed:', e.message));
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
    console.log('🤖 Telegram-бот запущен');
  } catch (e) { console.error('Bot init failed:', e.message); }
} else console.log('ℹ️ BOT_TOKEN не задан — веб-режим.');

const rooms = new Map();
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = rnd(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const genCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => L[rnd(L.length)]).join(''); } while (rooms.has(c)); return c; };
const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

function newRoom(code) {
  const room = { code, hostId: null, players: new Map(), phase: 'lobby', round: 0, scores: { civ: 0, sab: 0 },
    event: null, lastEvent: null, recipe: [], duty: [], hands: new Map(), pool: [], intercepts: new Map(),
    dutyCursor: 0, order: [], phaseEndsAt: 0, timer: null, botTimers: [], reveal: null,
    voteResult: null, gameover: null, log: [], tvSockets: new Set(), lastTouch: Date.now(), targetSize: 7 };
  rooms.set(code, room); return room;
}
function setPhaseTimer(room, ms, fn) {
  clearTimeout(room.timer);
  room.timer = null;
  room.phaseEndsAt = 0;
  if (!ms || ms <= 0) return;
  room.phaseEndsAt = Date.now() + ms;
  room.timer = setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms);
}
function clearBots(room) { room.botTimers.forEach(clearTimeout); room.botTimers = []; }
function alivePlayers(room) { return [...room.players.values()].filter(p => p.alive); }
function traitors(room) { return [...room.players.values()].filter(p => p.role === 'sab'); }

function pub(room) {
  const ev = room.event ? EVENTS.find(e => e.id === room.event) : null;
  return {
    code: room.code, phase: room.phase, round: room.round, maxRounds: MAX_ROUNDS, scores: room.scores,
    hostId: room.hostId, botUsername, targetSize: room.targetSize,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, alive: p.alive, connected: p.connected, isBot: p.isBot })),
    event: ev, duty: room.duty, poolCount: room.pool.length,
    poolItems: room.pool.map(c => c.itemId),
    interceptCount: room.intercepts.size,
    reveal: room.phase === 'reveal' ? room.reveal : null,
    vote: room.phase === 'vote' ? { voted: alivePlayers(room).filter(p => p.vote != null).length, total: alivePlayers(room).length } : null,
    voteResult: room.phase === 'voteResult' ? room.voteResult : null,
    gameover: room.phase === 'gameover' ? room.gameover : null,
    phaseEndsAt: room.phaseEndsAt,
    debugHand: Object.fromEntries([...room.hands.entries()].map(([id, h]) => [id, h.length]))
  };
}
function priv(room, p) {
  const isDuty = room.duty.includes(p.id);
  const partners = p.role === 'sab' ? traitors(room).filter(t => t.id !== p.id).map(t => t.name) : [];
  const inRound = room.phase === 'spin' || room.phase === 'discussion';
  return {
    role: p.role, alive: p.alive, isHost: p.id === room.hostId, isDuty,
    partnerNames: partners,
    recipe: (isDuty && inRound) ? room.recipe : null,
    hand: (inRound && p.alive && !isDuty && p.role === 'civ') ? (room.hands.get(p.id) || []) : null,
    thrown: p.thrown, thrownItem: p.thrownItem || null,
    intercept: p.intercept,
    canIntercept: room.phase === 'discussion' && p.alive && p.role === 'sab' && !isDuty && !p.thrown && !p.intercept,
    vote: p.vote,
    handDebug: {
      phase: room.phase,
      alive: p.alive,
      isDuty,
      role: p.role,
      hasHand: room.hands.has(p.id),
      handLen: (room.hands.get(p.id) || []).length
    }
  };
}
function broadcast(room) {
  room.lastTouch = Date.now();
  io.to(room.code).emit('state', pub(room));
  room.players.forEach(p => { if (p.socketId) io.to(p.socketId).emit('private', priv(room, p)); });
}

function startGame(room) {
  const ps = [...room.players.values()];
  if (ps.length < 5 || ps.length > 10) return 'Нужно от 5 до 10 игроков';
  const sabCount = ps.length >= 8 ? 2 : 1;
  shuffle(ps).forEach((p, i) => { p.role = i < sabCount ? 'sab' : 'civ'; p.alive = true; });
  room.order = ps.map(p => p.id);
  room.scores = { civ: 0, sab: 0 }; room.round = 0; room.log = []; room.gameover = null;
  room.dutyCursor = rnd(ps.length); room.lastEvent = null;
  nextRound(room); return null;
}
function nextRound(room) {
  clearBots(room);
  room.round++;
  const pool = EVENTS.filter(e => e.id !== room.lastEvent);
  room.event = pool[rnd(pool.length)].id; room.lastEvent = room.event;
  room.recipe = shuffle(ITEM_IDS).slice(0, 3);
  const alive = room.order.filter(id => room.players.get(id) && room.players.get(id).alive);
  const d = [];
  if (alive.length) { d.push(alive[room.dutyCursor % alive.length]); if (alive.length > 1) d.push(alive[(room.dutyCursor + 1) % alive.length]); }
  room.dutyCursor += 2; room.duty = d;
  room.pool = []; room.intercepts = new Map(); room.hands = new Map();
  room.players.forEach(p => { p.thrown = false; p.thrownItem = null; p.vote = null; p.intercept = null; });

  const civs = alive.map(id => room.players.get(id)).filter(p => p.role === 'civ' && !d.includes(p.id));
  civs.forEach(p => {
    const hand = [];
    // раздаём по одному рецепту каждому мирному, потом добиваем до 3
    const recipeCopy = [...room.recipe];
    const forced = recipeCopy.shift();
    if (forced) hand.push(forced);
    while (hand.length < 3) {
      const item = ITEM_IDS[rnd(ITEM_IDS.length)];
      hand.push(item);
    }
    room.hands.set(p.id, shuffle(hand).slice(0, 3));
  });

  // на всякий случай: если мирных не-дежурных нет, раздадим дежурным как обычным (чтобы не было пустых рук)
  if (civs.length === 0) {
    alive.map(id => room.players.get(id)).filter(p => p.role === 'civ').forEach(p => {
      const hand = [];
      while (hand.length < 3) hand.push(ITEM_IDS[rnd(ITEM_IDS.length)]);
      room.hands.set(p.id, hand);
    });
  }

  room.phase = 'spin'; room.reveal = null; room.voteResult = null;
  setPhaseTimer(room, 0, () => startDiscussion(room));
  broadcast(room);
}
function startDiscussion(room) {
  room.phase = 'discussion';
  setPhaseTimer(room, 0, () => resolveRound(room));
  scheduleDiscussionBots(room);
  broadcast(room);
}
function throwCard(room, p, itemId) {
  if (room.phase !== 'discussion') return 'Сейчас не фаза ремонта';
  if (!p.alive) return 'Ты уже в бане ♨️';
  if (room.duty.includes(p.id)) return 'Хозяин дачи не кидает карты';
  if (p.thrown) return 'Ты уже кинул карту';
  if (room.pool.length >= 3) return 'Ремонт уже укомплектован';
  if (!ITEM_IDS.includes(itemId)) return 'Неизвестный предмет';
  if (p.role === 'civ' && !(room.hands.get(p.id) || []).includes(itemId)) return 'Этой карты нет у тебя на руке';
  room.pool.push({ itemId, by: p.id, sabotage: p.role === 'sab' });
  p.thrown = true; p.thrownItem = itemId;
  if (room.pool.length >= 3) { resolveRound(room); return null; }
  broadcast(room); return null;
}
function lockIntercept(room, p, ids) {
  if (room.phase !== 'discussion') return 'Сейчас не фаза обсуждения';
  if (p.role !== 'sab' || !p.alive) return 'Недоступно';
  if (room.duty.includes(p.id)) return 'Хозяин дачи не может перехватывать';
  if (p.thrown) return 'Ты уже кинул карту — перехват недоступен';
  if (p.intercept) return 'Перехват уже зафиксирован';
  if (!Array.isArray(ids) || ids.length !== 3 || new Set(ids).size !== 3 || ids.some(i => !ITEM_IDS.includes(i))) return 'Выбери ровно 3 разных предмета';
  p.intercept = ids; room.intercepts.set(p.id, ids);
  broadcast(room); return null;
}
function resolveRound(room) {
  clearBots(room); clearTimeout(room.timer);
  const recipeSorted = [...room.recipe].sort().join(',');
  const poolSorted = room.pool.map(c => c.itemId).sort().join(',');
  const sabCard = room.pool.some(c => c.sabotage);
  const interceptHit = [...room.intercepts.values()].some(ids => [...ids].sort().join(',') === recipeSorted);
  let outcome;
  if (sabCard || interceptHit) outcome = 'sabotage';
  else if (room.pool.length !== 3 || poolSorted !== recipeSorted) outcome = 'error';
  else outcome = 'fixed';
  if (outcome === 'fixed') room.scores.civ++; else room.scores.sab++;
  room.reveal = { cards: room.pool.map(c => ({ itemId: c.itemId, sabotage: c.sabotage })), outcome, recipe: room.recipe, interceptHit };
  room.log.push({
    round: room.round, eventId: room.event, recipe: room.recipe,
    cards: room.pool.map(c => ({ itemId: c.itemId, name: room.players.get(c.by) ? room.players.get(c.by).name : '?', sabotage: c.sabotage })),
    outcome, eliminated: null
  });
  room.phase = 'reveal';
  setPhaseTimer(room, 0, () => { const w = checkWinner(room); if (w) finishGame(room, w); else startVote(room); });
  broadcast(room);
}
function startVote(room) {
  room.phase = 'vote';
  setPhaseTimer(room, 0, () => resolveVote(room));
  scheduleVoteBots(room);
  broadcast(room);
}
function castVote(room, p, target) {
  if (room.phase !== 'vote') return 'Сейчас не голосование';
  if (!p.alive) return 'Мёртвые не голосуют';
  if (p.vote != null) return 'Голос уже учтён';
  if (target !== 'skip' && !alivePlayers(room).some(t => t.id === target)) return 'Неверный кандидат';
  p.vote = target;
  if (alivePlayers(room).every(t => t.vote != null)) { resolveVote(room); return null; }
  broadcast(room); return null;
}
function resolveVote(room) {
  clearBots(room); clearTimeout(room.timer);
  const counts = new Map(); let skip = 0;
  alivePlayers(room).forEach(p => { if (p.vote === 'skip') skip++; else if (p.vote) counts.set(p.vote, (counts.get(p.vote) || 0) + 1); });
  let top = null, topN = 0, tie = false;
  counts.forEach((n, id) => { if (n > topN) { top = id; topN = n; tie = false; } else if (n === topN) tie = true; });
  let eliminated = null;
  if (top && !tie && topN > skip) {
    const p = room.players.get(top); p.alive = false;
    eliminated = { name: p.name, role: p.role };
    if (room.log.length) room.log[room.log.length - 1].eliminated = eliminated;
    room.voteResult = { eliminated };
  } else room.voteResult = { eliminated: null, reason: skip >= topN && skip > 0 ? 'skip' : 'tie' };
  room.phase = 'voteResult';
  setPhaseTimer(room, 0, () => {
    const w = checkWinner(room);
    if (w) finishGame(room, w);
    else if (room.round >= MAX_ROUNDS) finishGame(room, room.scores.civ > room.scores.sab ? 'civ' : 'sab', 'Лимит 7 раундов — решает счёт');
    else nextRound(room);
  });
  broadcast(room);
}
function checkWinner(room) {
  if (room.scores.civ >= WIN_SCORE) return 'civ';
  if (room.scores.sab >= WIN_SCORE) return 'sab';
  const aliveSab = traitors(room).filter(p => p.alive).length;
  const aliveCiv = alivePlayers(room).filter(p => p.role === 'civ').length;
  if (aliveSab === 0) return 'civ';
  if (aliveSab >= aliveCiv) return 'sab';
  return null;
}
function finishGame(room, winner, reason) {
  clearBots(room); clearTimeout(room.timer);
  const reasons = { civ: room.scores.civ >= WIN_SCORE ? '4 очка починки' : 'Все предатели изгнаны', sab: room.scores.sab >= WIN_SCORE ? '4 очка саботажа' : 'Предателей не меньше, чем мирных' };
  room.phase = 'gameover'; room.phaseEndsAt = 0;
  room.gameover = { winner, reason: reason || reasons[winner],
    players: [...room.players.values()].map(p => ({ name: p.name, role: p.role, alive: p.alive })), log: room.log };
  broadcast(room);
}
function restart(room) {
  clearBots(room); clearTimeout(room.timer);
  room.phase = 'lobby'; room.round = 0; room.scores = { civ: 0, sab: 0 }; room.event = null; room.lastEvent = null;
  room.recipe = []; room.duty = []; room.pool = []; room.hands = new Map(); room.intercepts = new Map();
  room.reveal = null; room.voteResult = null; room.gameover = null; room.log = []; room.phaseEndsAt = 0;
  room.players.forEach(p => { p.role = null; p.alive = true; p.thrown = false; p.thrownItem = null; p.vote = null; p.intercept = null; });
  broadcast(room);
}

/* advance — определён здесь */
function advance(room) {
  if (!room) return;
  if (room.phase === 'spin') { clearTimeout(room.timer); startDiscussion(room); }
  else if (room.phase === 'discussion') resolveRound(room);
  else if (room.phase === 'reveal') { clearTimeout(room.timer); const w = checkWinner(room); if (w) finishGame(room, w); else startVote(room); }
  else if (room.phase === 'vote') { clearTimeout(room.timer); resolveVote(room); }
  else if (room.phase === 'voteResult') {
    clearTimeout(room.timer); const w = checkWinner(room);
    if (w) finishGame(room, w);
    else if (room.round >= MAX_ROUNDS) finishGame(room, room.scores.civ > room.scores.sab ? 'civ' : 'sab', 'Лимит 7 раундов — решает счёт');
    else nextRound(room);
  }
}

function addBots(room, target) {
  const want = Math.min(10, Math.max(target, room.players.size));
  const names = shuffle(BOT_NAMES);
  let i = 0;
  while (room.players.size < want && i < names.length) {
    const name = names[i++];
    if ([...room.players.values()].some(p => p.name === name)) continue;
    const id = 'bot_' + crypto.randomBytes(5).toString('hex');
    room.players.set(id, { id, name, role: null, alive: true, connected: true, isBot: true, socketId: null, thrown: false, vote: null, intercept: null, tgId: null });
    if (!room.hostId) room.hostId = id;
  }
}
function removePlayer(room, id) {
  const p = room.players.get(id); if (!p) return;
  clearTimeout(p.graceTimer);
  if (p.socketId) io.sockets.sockets.get(p.socketId)?.leave(room.code);
  room.players.delete(id);
  if (room.hostId === id) room.hostId = room.players.keys().next().value || null;
}
function scheduleDiscussionBots(room) {
  const token = room.round + ':' + Math.random();
  room._botToken = token;
  alivePlayers(room).filter(p => p.isBot && !room.duty.includes(p.id)).forEach(p => {
    room.botTimers.push(setTimeout(() => {
      if (room._botToken !== token || room.phase !== 'discussion' || p.thrown || !p.alive) return;
      if (p.role === 'civ') {
        const hand = room.hands.get(p.id) || [];
        const good = hand.filter(i => room.recipe.includes(i));
        const pick = (good.length && Math.random() < 0.85) ? good[rnd(good.length)] : hand[rnd(hand.length)];
        if (pick) throwCard(room, p, pick);
      } else {
        const r = Math.random();
        if (r < 0.4) throwCard(room, p, ITEM_IDS[rnd(ITEM_IDS.length)]);
        else if (r < 0.75) lockIntercept(room, p, shuffle(ITEM_IDS).slice(0, 3));
      }
    }, 4000 + rnd(18000)));
  });
}
function scheduleVoteBots(room) {
  const token = room.round + ':v' + Math.random();
  room._botToken = token;
  alivePlayers(room).filter(p => p.isBot).forEach(p => {
    room.botTimers.push(setTimeout(() => {
      if (room._botToken !== token || room.phase !== 'vote' || p.vote != null) return;
      const others = alivePlayers(room).filter(t => t.id !== p.id);
      castVote(room, p, (others.length && Math.random() < 0.75) ? others[rnd(others.length)].id : 'skip');
    }, 3000 + rnd(14000)));
  });
}
setInterval(() => {
  rooms.forEach((room, code) => {
    const anySocket = room.tvSockets.size > 0 || [...room.players.values()].some(p => p.socketId && p.connected);
    if (!anySocket && Date.now() - room.lastTouch > 20 * 60 * 1000) { clearTimeout(room.timer); clearBots(room); rooms.delete(code); }
  });
}, 60000);

function actor(socket) { const room = rooms.get(socket.data.code); return { room, p: room ? room.players.get(socket.data.pid) : null }; }
function attachPlayer(socket, room, p) {
  clearTimeout(p.graceTimer);
  if (p.socketId && p.socketId !== socket.id) io.sockets.sockets.get(p.socketId)?.leave(room.code);
  p.socketId = socket.id; p.connected = true;
  socket.data.code = room.code; socket.data.pid = p.id; socket.data.tv = null;
  socket.join(room.code);
  socket.emit('joined', { playerId: p.id, code: room.code });
  broadcast(room);
}
io.on('connection', socket => {
  const fail = m => socket.emit('errMsg', m);
  socket.on('createRoom', () => {
    const room = newRoom(genCode());
    socket.data.tv = room.code; socket.data.code = null; socket.data.pid = null;
    room.tvSockets.add(socket.id); socket.join(room.code);
    socket.emit('roomCreated', { code: room.code }); broadcast(room);
  });
  socket.on('tvJoin', ({ code } = {}) => {
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room) return socket.emit('tvFail');
    socket.data.tv = room.code; room.tvSockets.add(socket.id); socket.join(room.code);
    socket.emit('roomCreated', { code: room.code }); socket.emit('state', pub(room));
  });
  socket.on('join', ({ name, code, initData } = {}) => {
    const room = rooms.get(String(code || '').toUpperCase().trim());
    if (!room) return fail('Комната не найдена');
    if (room.phase !== 'lobby') return fail('Игра уже началась');
    if (room.players.size >= 10) return fail('Комната заполнена (10/10)');
    const tg = verifyInitData(initData);
    if (tg.ok && tg.user) {
      const existing = [...room.players.values()].find(p => p.tgId === tg.user.id);
      if (existing) return attachPlayer(socket, room, existing);
    }
    const nm = cleanName(name) || (tg.user && cleanName(tg.user.first_name)) || 'Игрок';
    const id = crypto.randomBytes(8).toString('hex');
    const p = { id, name: nm, role: null, alive: true, connected: true, isBot: false, socketId: null, thrown: false, vote: null, intercept: null, tgId: tg.ok && tg.user ? tg.user.id : null };
    room.players.set(id, p);
    if (!room.hostId) room.hostId = id;
    attachPlayer(socket, room, p);
  });
  socket.on('demo', ({ name, initData } = {}) => {
    const room = newRoom(genCode());
    addBots(room, 6);
    const tg = verifyInitData(initData);
    const id = crypto.randomBytes(8).toString('hex');
    const p = { id, name: cleanName(name) || (tg.user && cleanName(tg.user.first_name)) || 'Хост', role: null, alive: true, connected: true, isBot: false, socketId: null, thrown: false, vote: null, intercept: null, tgId: tg.ok && tg.user ? tg.user.id : null };
    room.players.set(id, p); room.hostId = id;
    attachPlayer(socket, room, p);
  });
  socket.on('rejoin', ({ code, playerId } = {}) => {
    const room = rooms.get(String(code || '').toUpperCase());
    const p = room && room.players.get(playerId);
    if (!room || !p || p.isBot) return socket.emit('rejoinFail');
    attachPlayer(socket, room, p);
  });
  socket.on('setTarget', ({ count } = {}) => {
    const { room, p } = actor(socket);
    if (!room || !p || p.id !== room.hostId || room.phase !== 'lobby') return;
    room.targetSize = Math.min(10, Math.max(5, count | 0 || 7));
    broadcast(room);
  });
  socket.on('start', () => {
    const { room, p } = actor(socket);
    if (!room || !p || p.id !== room.hostId) return fail('Только хост начинает');
    if (room.phase !== 'lobby') return;
    if (room.players.size < 5) addBots(room, room.targetSize);
    const err = startGame(room); if (err) fail(err);
  });
  socket.on('bots', ({ count } = {}) => {
    const { room, p } = actor(socket);
    const isTv = !!socket.data.tv && rooms.get(socket.data.tv) === room;
    const r = room || rooms.get(socket.data.tv);
    if (!r || r.phase !== 'lobby') return;
    if (!isTv && (!p || p.id !== r.hostId)) return fail('Только хост добавляет ботов');
    addBots(r, typeof count === 'number' ? count : r.targetSize);
    broadcast(r);
  });
  socket.on('kick', ({ id } = {}) => {
    const { room, p } = actor(socket); if (!room || !p || p.id !== room.hostId || room.phase !== 'lobby') return;
    if (id === p.id) return;
    const t = room.players.get(id); if (!t) return;
    if (t.socketId) io.to(t.socketId).emit('kicked');
    removePlayer(room, id); broadcast(room);
  });
  socket.on('throw', ({ itemId } = {}) => { const { room, p } = actor(socket); if (!room || !p) return; const err = throwCard(room, p, itemId); if (err) fail(err); });
  socket.on('intercept', ({ items } = {}) => { const { room, p } = actor(socket); if (!room || !p) return; const err = lockIntercept(room, p, items); if (err) fail(err); });
  socket.on('vote', ({ target } = {}) => { const { room, p } = actor(socket); if (!room || !p) return; const err = castVote(room, p, target); if (err) fail(err); });
  socket.on('next', () => { const room = rooms.get(socket.data.tv); if (room && socket.data.tv === room.code) advance(room); });
  socket.on('restart', () => {
    const { room, p } = actor(socket);
    const r = room || rooms.get(socket.data.tv);
    if (!r || r.phase !== 'gameover') return;
    const isTv = socket.data.tv === r.code;
    if (!isTv && (!p || p.id !== r.hostId)) return fail('Только хост перезапускает');
    restart(r);
  });
  socket.on('leave', () => {
    const { room, p } = actor(socket);
    if (room && p) { if (room.phase === 'lobby') removePlayer(room, p.id); else { p.connected = false; p.socketId = null; } broadcast(room); }
    socket.leave(socket.data.code || ''); socket.data.code = null; socket.data.pid = null;
  });
  socket.on('disconnect', () => {
    if (socket.data.tv) { const r = rooms.get(socket.data.tv); if (r) { r.tvSockets.delete(socket.id); r.lastTouch = Date.now(); } }
    const { room, p } = actor(socket);
    if (!room || !p) return;
    p.connected = false; p.socketId = null;
    if (room.phase === 'lobby') {
      p.graceTimer = setTimeout(() => { if (!p.connected) { removePlayer(room, p.id); broadcast(room); } }, 20000);
    }
    broadcast(room);
  });
});

server.listen(PORT, '0.0.0.0', () => console.log('👑 СУШЬ БЛЕФУЕТ запущен на порту ' + PORT));
