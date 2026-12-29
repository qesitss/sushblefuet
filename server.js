'use strict';
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const MAX_ROUNDS = 7, WIN_SCORE = 4;
const SPIN_MS = 6800, DISCUSSION_MS = 150000, REVEAL_MS = 6000, VOTE_MS = 30000, VOTE_RESULT_MS = 5000;
const SPIN_COUNT = 64, SPIN_TARGET = 54;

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
  { id: 'blue_tape',      name: 'Синяя изолента',       img: '/items/blue_tape.jpg' },
  { id: 'wrench',         name: 'Разводной ключ',       img: '/items/wrench.jpg' },
  { id: 'plunger',        name: 'Вантуз',               img: '/items/plunger.jpg' },
  { id: 'sledgehammer',   name: 'Кувалда',              img: '/items/sledgehammer.jpg' },
  { id: 'wd40',           name: 'ВД-40',                img: '/items/wd40.jpg' },
  { id: 'pliers',         name: 'Пассатижи',            img: '/items/pliers.jpg' },
  { id: 'cement_bag',     name: 'Мешок цемента',        img: '/items/cement_bag.jpg' },
  { id: 'soldering_iron', name: 'Паяльник',             img: '/items/soldering_iron.jpg' },
  { id: 'zip_tie',        name: 'Пластиковый хомут',    img: '/items/zip_tie.jpg' },
  { id: 'super_glue',     name: 'Суперклей',            img: '/items/super_glue.jpg' },
  { id: 'chainsaw',       name: 'Бензопила',            img: '/items/chainsaw.jpg' },
  { id: 'metal_file',     name: 'Напильник',            img: '/items/metal_file.jpg' },
  { id: 'headlamp',       name: 'Фонарик налобный',     img: '/items/headlamp.jpg' },
  { id: 'staple_gun',     name: 'Строительный степлер', img: '/items/staple_gun.jpg' },
  { id: 'tape_measure',   name: 'Рулетка',              img: '/items/tape_measure.jpg' }
];
const ITEM_IDS = ITEMS.map(i => i.id);
const BOT_NAMES = ['Санёк', 'Тётя Люся', 'Михалыч', 'Димон', 'Кот Борис', 'Баба Зина', 'Прораб', 'Жора', 'Витёк', 'Стас'];

const GRAIN = '<filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.05 0"/></filter>';
const VIG = '<radialGradient id="vig" cx="50%" cy="46%" r="72%"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.72"/></radialGradient>';
const STEEL = '<linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3F4F6"/><stop offset="0.5" stop-color="#9CA3AF"/><stop offset="1" stop-color="#4B5563"/></linearGradient>';
const WOOD = '<linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D97706"/><stop offset="1" stop-color="#7C2D12"/></linearGradient>';
const REDG = '<linearGradient id="rd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F87171"/><stop offset="1" stop-color="#991B1B"/></linearGradient>';
const SOFT = '<filter id="sf" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="22"/></filter>';

const EVENT_ART = {
  upstairs_toilet:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1420"/><stop offset="1" stop-color="#05070C"/></linearGradient>' +
    '<radialGradient id="gl" cx="70%" cy="62%" r="60%"><stop offset="0" stop-color="#38BDF8" stop-opacity="0.34"/><stop offset="1" stop-color="#38BDF8" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<g fill="#151B28"><path d="M0 900V620h150v-90h150v-90h150v-90h150v550Z"/></g>' +
    '<g stroke="#2A3550" stroke-width="5" fill="none"><path d="M150 620h150M300 530h150M450 440h150"/></g>' +
    '<g><rect x="1020" y="250" width="240" height="170" rx="22" fill="#1E2637"/><rect x="1040" y="270" width="200" height="26" rx="13" fill="#2C3A55"/>' +
    '<path d="M980 430h330v70q0 130-165 130T980 500Z" fill="#232E44"/><ellipse cx="1145" cy="432" rx="165" ry="34" fill="#31405E"/>' +
    '<ellipse cx="1145" cy="430" rx="128" ry="24" fill="#38BDF8" opacity="0.85"/><rect x="1090" y="620" width="110" height="90" rx="14" fill="#1B2334"/></g>' +
    '<g fill="none" stroke="#38BDF8" stroke-width="9" opacity="0.8"><path d="M900 760q60-34 120 0t120 0t120 0t120 0t120 0"/><path d="M860 815q60-30 120 0t120 0t120 0t120 0t120 0t120 0" opacity="0.5"/></g>' +
    '<g fill="#7DD3FC"><circle cx="1120" cy="180" r="7"/><circle cx="1160" cy="120" r="5"/><circle cx="1090" cy="90" r="4"/></g>' +
    '<circle cx="1330" cy="200" r="16" fill="#F59E0B"/><circle cx="1330" cy="200" r="42" fill="#F59E0B" opacity="0.25" filter="url(#sf)"/>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>',
  downstairs_toilet:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#170F12"/><stop offset="1" stop-color="#070405"/></linearGradient>' +
    '<radialGradient id="gl" cx="42%" cy="55%" r="62%"><stop offset="0" stop-color="#EF4444" stop-opacity="0.3"/><stop offset="1" stop-color="#EF4444" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<rect x="430" y="140" width="420" height="700" rx="10" fill="#221721"/><rect x="455" y="165" width="370" height="650" rx="8" fill="#2E1E2B"/>' +
    '<path d="M825 165 940 210v610l-115-40Z" fill="#3A2434"/><circle cx="800" cy="500" r="16" fill="#F59E0B"/>' +
    '<g stroke="#EF4444" stroke-width="8" opacity="0.9"><path d="M780 470l-60-60M800 455l-20-80M820 470l50-70"/></g>' +
    '<g><rect x="1080" y="240" width="230" height="150" rx="20" fill="#26202E"/><path d="M1080 260l230-40" stroke="#3B3347" stroke-width="14"/>' +
    '<path d="M1050 400h300v60q0 120-150 120t-150-120Z" fill="#2C2536"/></g>' +
    '<g fill="none" stroke="#7DD3FC" stroke-width="8" opacity="0.85"><path d="M1195 200q-10-60 30-90M1230 210q30-50 80-60M1160 210q-40-40-30-90"/></g>' +
    '<g fill="#FBBF24"><path d="M980 300l14 30 30 14-30 14-14 30-14-30-30-14 30-14Z"/><path d="M1400 480l10 22 22 10-22 10-10 22-10-22-22-10 22-10Z" opacity="0.8"/></g>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>',
  septic_tank:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1410"/><stop offset="1" stop-color="#040705"/></linearGradient>' +
    '<radialGradient id="gl" cx="50%" cy="66%" r="60%"><stop offset="0" stop-color="#4ADE80" stop-opacity="0.32"/><stop offset="1" stop-color="#4ADE80" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<path d="M0 380h1600v520H0Z" fill="#101A14"/><path d="M0 380h1600" stroke="#223528" stroke-width="8"/>' +
    '<rect x="440" y="450" width="720" height="330" rx="160" fill="#16241B" stroke="#2C4433" stroke-width="8"/>' +
    '<path d="M470 560h660v60q0 130-160 130H630q-160 0-160-130Z" fill="#14532D"/>' +
    '<path d="M470 560h660" stroke="#4ADE80" stroke-width="10" opacity="0.9"/>' +
    '<g fill="#4ADE80" opacity="0.85"><circle cx="640" cy="640" r="14"/><circle cx="760" cy="690" r="9"/><circle cx="900" cy="620" r="11"/><circle cx="1010" cy="680" r="8"/><circle cx="700" cy="520" r="7"/><circle cx="950" cy="500" r="6"/></g>' +
    '<path d="M1160 500h180V300h120" stroke="#2C4433" stroke-width="26" fill="none"/>' +
    '<g fill="none" stroke="#4ADE80" stroke-width="7" opacity="0.55"><path d="M600 330q20-30 0-60t0-60"/><path d="M800 320q20-30 0-60t0-60"/><path d="M1000 330q20-30 0-60t0-60"/></g>' +
    '<circle cx="1310" cy="620" r="86" fill="#0D1510" stroke="#2C4433" stroke-width="8"/><path d="M1310 620l52-52" stroke="#EF4444" stroke-width="10" stroke-linecap="round"/><circle cx="1310" cy="620" r="10" fill="#EF4444"/>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>',
  coffee_machine:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#161009"/><stop offset="1" stop-color="#070403"/></linearGradient>' +
    '<radialGradient id="gl" cx="50%" cy="52%" r="60%"><stop offset="0" stop-color="#F59E0B" stop-opacity="0.3"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<rect x="560" y="160" width="480" height="560" rx="40" fill="#1F1A14" stroke="#3A2E1F" stroke-width="6"/>' +
    '<rect x="600" y="200" width="400" height="120" rx="20" fill="#2A2118"/><circle cx="950" cy="260" r="20" fill="#EF4444"/><circle cx="950" cy="260" r="52" fill="#EF4444" opacity="0.3" filter="url(#sf)"/>' +
    '<rect x="700" y="360" width="200" height="70" rx="14" fill="#3A2E1F"/><rect x="760" y="430" width="80" height="46" rx="8" fill="#4B3A24"/>' +
    '<path d="M720 600h160l-20 90H740Z" fill="#F5F1E8"/><path d="M880 615h40q30 25 0 55h-32" fill="none" stroke="#F5F1E8" stroke-width="14"/>' +
    '<g fill="none" stroke="#F5F1E8" stroke-width="9" opacity="0.7"><path d="M700 350q-40-50-10-100t-10-90"/><path d="M900 350q40-50 10-100t10-90"/><path d="M800 340q0-60 0-110"/></g>' +
    '<g fill="#FBBF24"><circle cx="640" cy="470" r="8"/><circle cx="980" cy="450" r="7"/><circle cx="660" cy="520" r="5"/><circle cx="990" cy="520" r="6"/></g>' +
    '<rect x="560" y="720" width="480" height="26" rx="13" fill="#2A2118"/>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>',
  dishwasher:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1416"/><stop offset="1" stop-color="#040708"/></linearGradient>' +
    '<radialGradient id="gl" cx="50%" cy="58%" r="62%"><stop offset="0" stop-color="#2DD4BF" stop-opacity="0.32"/><stop offset="1" stop-color="#2DD4BF" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<rect x="520" y="180" width="560" height="420" rx="26" fill="#142024" stroke="#254048" stroke-width="6"/>' +
    '<rect x="560" y="220" width="480" height="40" rx="20" fill="#1D3038"/><circle cx="1000" cy="240" r="12" fill="#EF4444"/>' +
    '<g stroke="#2DD4BF" stroke-width="6" opacity="0.5"><path d="M580 330h440M580 400h440M580 470h440"/></g>' +
    '<path d="M520 600 380 840h840L1080 600Z" fill="#18262B"/>' +
    '<g fill="#E7F6F4"><circle cx="640" cy="560" r="60"/><circle cx="760" cy="520" r="80"/><circle cx="900" cy="550" r="70"/><circle cx="1020" cy="580" r="55"/><circle cx="700" cy="640" r="65"/><circle cx="850" cy="650" r="75"/><circle cx="980" cy="660" r="55"/><circle cx="580" cy="640" r="45"/></g>' +
    '<g fill="#2DD4BF" opacity="0.5"><circle cx="720" cy="470" r="16"/><circle cx="880" cy="440" r="12"/><circle cx="980" cy="480" r="10"/><circle cx="640" cy="450" r="9"/></g>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>',
  kitchen_sink:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1220"/><stop offset="1" stop-color="#04060B"/></linearGradient>' +
    '<radialGradient id="gl" cx="50%" cy="55%" r="60%"><stop offset="0" stop-color="#60A5FA" stop-opacity="0.32"/><stop offset="1" stop-color="#60A5FA" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<rect x="300" y="430" width="1000" height="40" rx="12" fill="#233046"/>' +
    '<path d="M560 470h480v140q0 60-60 60H620q-60 0-60-60Z" fill="#1B2537"/>' +
    '<ellipse cx="800" cy="474" rx="238" ry="26" fill="#60A5FA" opacity="0.9"/>' +
    '<path d="M800 430v-130q0-60 70-60h60" fill="none" stroke="url(#st)" stroke-width="26" stroke-linecap="round"/>' +
    '<g fill="#7DD3FC"><circle cx="930" cy="330" r="7"/><circle cx="936" cy="380" r="5"/></g>' +
    '<rect x="340" y="510" width="920" height="330" rx="16" fill="#131B2B"/>' +
    '<path d="M700 690v60M800 700v80M900 690v50" stroke="#60A5FA" stroke-width="8" stroke-linecap="round" opacity="0.8"/>' +
    '<ellipse cx="800" cy="850" rx="220" ry="22" fill="#60A5FA" opacity="0.4"/>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>',
  refrigerators:
    '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#171207"/><stop offset="1" stop-color="#080502"/></linearGradient>' +
    '<radialGradient id="gl" cx="50%" cy="50%" r="62%"><stop offset="0" stop-color="#FBBF24" stop-opacity="0.3"/><stop offset="1" stop-color="#FBBF24" stop-opacity="0"/></radialGradient>' +
    '<rect width="1600" height="900" fill="url(#bg)"/><rect width="1600" height="900" fill="url(#gl)"/>' +
    '<rect x="430" y="150" width="330" height="640" rx="26" fill="#221C10" stroke="#3D331C" stroke-width="6"/>' +
    '<rect x="840" y="150" width="330" height="640" rx="26" fill="#221C10" stroke="#3D331C" stroke-width="6"/>' +
    '<path d="M760 170 830 210v560l-70-20Z" fill="#FBBF24" opacity="0.8"/><path d="M840 170l-70 40v560l70-20Z" fill="#FDE68A" opacity="0.35"/>' +
    '<path d="M1170 170l70 40v560l-70-20Z" fill="#FBBF24" opacity="0.7"/>' +
    '<rect x="470" y="300" width="250" height="10" fill="#3D331C"/><rect x="880" y="300" width="250" height="10" fill="#3D331C"/>' +
    '<g fill="#3D331C"><rect x="700" y="360" width="16" height="120" rx="8"/><rect x="1110" y="360" width="16" height="120" rx="8"/></g>' +
    '<rect x="1290" y="300" width="34" height="240" rx="17" fill="#241D10" stroke="#3D331C" stroke-width="5"/><rect x="1298" y="360" width="18" height="172" rx="9" fill="#EF4444"/><circle cx="1307" cy="550" r="26" fill="#EF4444"/>' +
    '<ellipse cx="800" cy="830" rx="330" ry="24" fill="#7DD3FC" opacity="0.35"/>' +
    '<rect width="1600" height="900" fill="url(#vig)"/><rect width="1600" height="900" filter="url(#gr)" opacity="0.6"/>'
};

const ITEM_ART = {
  blue_tape: '<circle cx="300" cy="290" r="140" fill="#1D4ED8"/><circle cx="300" cy="290" r="140" fill="none" stroke="#3B82F6" stroke-width="10"/><circle cx="300" cy="290" r="56" fill="#0C0C10"/><circle cx="300" cy="290" r="56" fill="none" stroke="#60A5FA" stroke-width="6"/><path d="M436 320q60 40 40 130l-50-14q14-70-24-96Z" fill="#3B82F6"/><path d="M210 210a120 120 0 0 1 90-40" stroke="#93C5FD" stroke-width="12" fill="none" stroke-linecap="round"/>',
  wrench: '<g transform="rotate(-35 300 300)"><rect x="272" y="200" width="56" height="250" rx="26" fill="url(#st)"/><path d="M240 130h120v70h-36v-40h-48v40h-36Z" fill="url(#st)"/><rect x="252" y="196" width="96" height="26" rx="13" fill="#6B7280"/><circle cx="300" cy="209" r="20" fill="#374151"/><path d="M288 209h24M300 197v24" stroke="#9CA3AF" stroke-width="4"/></g>',
  plunger: '<rect x="284" y="110" width="32" height="230" rx="16" fill="url(#wd)"/><path d="M170 400q130-140 260 0v40q-130 44-260 0Z" fill="url(#rd)"/><ellipse cx="300" cy="440" rx="130" ry="24" fill="#7F1D1D"/><path d="M210 380q90-90 180 0" stroke="#FCA5A5" stroke-width="8" fill="none" opacity="0.6"/>',
  sledgehammer: '<g transform="rotate(40 300 300)"><rect x="282" y="220" width="36" height="290" rx="18" fill="url(#wd)"/><rect x="190" y="110" width="220" height="120" rx="20" fill="url(#st)"/><rect x="190" y="110" width="220" height="34" rx="17" fill="#E5E7EB" opacity="0.7"/><rect x="196" y="200" width="208" height="24" rx="12" fill="#374151"/></g>',
  wd40: '<rect x="218" y="180" width="164" height="290" rx="26" fill="#1E40AF"/><rect x="218" y="180" width="164" height="70" rx="26" fill="#FBBF24"/><rect x="218" y="400" width="164" height="70" rx="26" fill="#172554"/><rect x="252" y="118" width="96" height="66" rx="12" fill="#DC2626"/><rect x="282" y="96" width="36" height="26" rx="8" fill="#7F1D1D"/><ellipse cx="300" cy="320" rx="66" ry="46" fill="#FBBF24"/><text x="300" y="336" font-family="Arial,sans-serif" font-size="40" font-weight="900" fill="#1E3A8A" text-anchor="middle">WD-40</text>',
  pliers: '<g transform="rotate(18 300 300)"><path d="M280 140q-30 60 10 110l20 20-30 190q-4 30 24 30t26-30l-16-190" fill="url(#st)"/><path d="M320 140q30 60-10 110l-20 20 30 190q4 30-24 30" fill="#9CA3AF"/><rect x="252" y="330" width="40" height="150" rx="20" fill="#DC2626"/><rect x="308" y="330" width="40" height="150" rx="20" fill="#DC2626"/><circle cx="300" cy="272" r="18" fill="#374151"/></g>',
  cement_bag: '<path d="M190 170h220v280q0 30-30 30H220q-30 0-30-30Z" fill="#D6D3D1"/><path d="M190 170h220v50H190Z" fill="#A8A29E"/><path d="M190 170q110-36 220 0" fill="#78716C"/><text x="300" y="320" font-family="Arial,sans-serif" font-size="42" font-weight="900" fill="#44403C" text-anchor="middle">ЦЕМЕНТ</text><text x="300" y="368" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#57534E" text-anchor="middle">М500</text><path d="M210 420h180" stroke="#A8A29E" stroke-width="8"/>',
  soldering_iron: '<g transform="rotate(-30 300 300)"><rect x="150" y="272" width="170" height="56" rx="28" fill="#2563EB"/><rect x="320" y="284" width="120" height="32" rx="14" fill="url(#st)"/><path d="M440 288l70 12-70 12Z" fill="#F97316"/><circle cx="500" cy="300" r="34" fill="#F59E0B" opacity="0.5" filter="url(#sf)"/><path d="M150 300q-60 0-60 60t-40 60" stroke="#374151" stroke-width="12" fill="none"/></g>',
  zip_tie: '<circle cx="290" cy="280" r="120" fill="none" stroke="#E5E7EB" stroke-width="26"/><rect x="380" y="252" width="52" height="56" rx="10" fill="#D1D5DB"/><path d="M430 280h100" stroke="#E5E7EB" stroke-width="22" stroke-linecap="round"/><g stroke="#9CA3AF" stroke-width="4"><path d="M446 272v16M466 272v16M486 272v16M506 272v16"/></g>',
  super_glue: '<path d="M250 210h100v210q0 26-26 26h-48q-26 0-26-26Z" fill="#F5F1E8"/><rect x="250" y="280" width="100" height="70" fill="#DC2626"/><text x="300" y="328" font-family="Arial,sans-serif" font-size="30" font-weight="900" fill="#fff" text-anchor="middle">КЛЕЙ</text><rect x="278" y="160" width="44" height="54" rx="8" fill="#E5E7EB"/><rect x="270" y="120" width="60" height="44" rx="10" fill="#DC2626"/><circle cx="300" cy="480" r="14" fill="#FBBF24"/>',
  chainsaw: '<rect x="150" y="250" width="190" height="130" rx="26" fill="#EA580C"/><path d="M180 250q40-70 130-60" stroke="#7C2D12" stroke-width="22" fill="none" stroke-linecap="round"/><rect x="330" y="284" width="210" height="52" rx="26" fill="#4B5563"/><g fill="#9CA3AF"><path d="M350 284l14-16 14 16ZM390 284l14-16 14 16ZM430 284l14-16 14 16ZM470 284l14-16 14 16ZM350 336l14 16 14-16ZM390 336l14 16 14-16ZM430 336l14 16 14-16ZM470 336l14 16 14-16Z"/></g><circle cx="200" cy="315" r="24" fill="#7C2D12"/><rect x="250" y="290" width="60" height="40" rx="10" fill="#9A3412"/>',
  metal_file: '<g transform="rotate(-35 300 300)"><rect x="150" y="276" width="260" height="48" rx="10" fill="url(#st)"/><g stroke="#4B5563" stroke-width="4"><path d="M170 280l20 40M195 280l20 40M220 280l20 40M245 280l20 40M270 280l20 40M295 280l20 40M320 280l20 40M345 280l20 40M370 280l20 40"/></g><rect x="404" y="268" width="110" height="64" rx="28" fill="url(#wd)"/></g>',
  headlamp: '<path d="M120 300q180-140 360 0" stroke="#374151" stroke-width="26" fill="none"/><rect x="210" y="240" width="180" height="120" rx="30" fill="#1F2937"/><circle cx="300" cy="300" r="52" fill="#FBBF24"/><circle cx="300" cy="300" r="52" fill="none" stroke="#78350F" stroke-width="8"/><circle cx="300" cy="300" r="80" fill="#FBBF24" opacity="0.4" filter="url(#sf)"/><path d="M352 270 560 200v200L352 330Z" fill="#FBBF24" opacity="0.16"/>',
  staple_gun: '<path d="M160 240h260q40 0 40 40v60H160Z" fill="url(#st)"/><path d="M180 240q60-60 220-40" stroke="#6B7280" stroke-width="20" fill="none"/><rect x="200" y="340" width="70" height="130" rx="24" fill="#DC2626"/><path d="M300 340q30 60 0 110" stroke="#374151" stroke-width="14" fill="none"/><g fill="#9CA3AF"><rect x="420" y="344" width="10" height="26"/><rect x="436" y="344" width="10" height="26"/><rect x="452" y="344" width="10" height="26"/></g>',
  tape_measure: '<circle cx="260" cy="300" r="130" fill="#F59E0B"/><circle cx="260" cy="300" r="130" fill="none" stroke="#B45309" stroke-width="10"/><circle cx="260" cy="300" r="52" fill="#78350F"/><rect x="260" y="278" width="240" height="46" fill="#FDE68A"/><g stroke="#92400E" stroke-width="4"><path d="M290 278v20M320 278v28M350 278v20M380 278v28M410 278v20M440 278v28M470 278v20"/></g><rect x="496" y="270" width="18" height="62" rx="6" fill="#6B7280"/><rect x="220" y="180" width="80" height="26" rx="13" fill="#78350F"/>'
};

const artCache = new Map();
function serveArt(kind, file, res) {
  const slug = String(file || '').replace(/\.jpg$/i, '');
  const map = kind === 'events' ? EVENT_ART : ITEM_ART;
  if (!map[slug]) { res.status(404).end(); return; }
  const key = kind + '/' + slug;
  if (!artCache.has(key)) {
    const w = kind === 'events' ? 1600 : 600, h = kind === 'events' ? 900 : 600;
    const defs = kind === 'events' ? GRAIN + VIG + STEEL : STEEL + WOOD + REDG + SOFT +
      '<radialGradient id="ibg" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#232330"/><stop offset="1" stop-color="#0B0B0F"/></radialGradient>';
    const body = kind === 'events' ? map[slug]
      : '<rect width="600" height="600" fill="url(#ibg)"/><ellipse cx="300" cy="478" rx="160" ry="26" fill="#000" opacity="0.55"/><ellipse cx="300" cy="470" rx="150" ry="30" fill="#EF4444" opacity="0.10" filter="url(#sf)"/>' + map[slug];
    artCache.set(key, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '">' + defs + body + '</svg>');
  }
  res.set('Content-Type', 'image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(artCache.get(key));
}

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
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', extensions: ['html'] }));
app.get('/events/:file', (req, res) => serveArt('events', req.params.file, res));
app.get('/items/:file', (req, res) => serveArt('items', req.params.file, res));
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
      ctx.replyWithHTML('🍣 <b>СУШЬ БЛЕФУЕТ</b>\n\nПати-игра про ремонт, блеф и предателей.\n' + (code ? 'Тебя зовут в комнату <b>' + code + '</b>!\n' : '') + '\n5–10 игроков · телефоны + один большой экран',
        Markup.inlineKeyboard([[Markup.button.webApp('🎮 Играть', url)], [Markup.button.url('📺 ТВ-экран', publicUrl() + '/tv')]]));
    });
    bot.command('tv', ctx => ctx.reply('📺 Экран для телевизора: ' + publicUrl() + '/tv'));
    bot.telegram.getMe().then(u => { botUsername = u.username; }).catch(() => {});
    bot.telegram.setChatMenuButton({ menuButton: { type: 'web_app', text: 'Играть', web_app: { url: publicUrl() } } }).catch(() => {});
    bot.launch({ dropPendingUpdates: true }).catch(e => console.error('Bot launch failed:', e.message));
    process.once('SIGINT', () => bot.stop('SIGINT'));
    process.once('SIGTERM', () => bot.stop('SIGTERM'));
    console.log('🤖 Telegram-бот запущен');
  } catch (e) { console.error('Bot init failed:', e.message); }
} else console.log('ℹ️ BOT_TOKEN не задан — работает веб-режим (демо в браузере).');

const rooms = new Map();
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = rnd(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const genCode = () => { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => L[rnd(L.length)]).join(''); } while (rooms.has(c)); return c; };
const cleanName = n => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

function newRoom(code) {
  const room = { code, hostId: null, players: new Map(), phase: 'lobby', round: 0, scores: { civ: 0, sab: 0 },
    event: null, lastEvent: null, recipe: [], duty: [], hands: new Map(), pool: [], intercepts: new Map(),
    dutyCursor: 0, order: [], spinSeed: 0, phaseEndsAt: 0, timer: null, botTimers: [], reveal: null,
    voteResult: null, gameover: null, log: [], tvSockets: new Set(), lastTouch: Date.now() };
  rooms.set(code, room); return room;
}
function setPhaseTimer(room, ms, fn) { clearTimeout(room.timer); room.phaseEndsAt = Date.now() + ms; room.timer = setTimeout(() => { try { fn(); } catch (e) { console.error(e); } }, ms); }
function clearBots(room) { room.botTimers.forEach(clearTimeout); room.botTimers = []; }
function alivePlayers(room) { return [...room.players.values()].filter(p => p.alive); }
function traitors(room) { return [...room.players.values()].filter(p => p.role === 'sab'); }

function pub(room) {
  const ev = room.event ? EVENTS.find(e => e.id === room.event) : null;
  return {
    code: room.code, phase: room.phase, round: room.round, maxRounds: MAX_ROUNDS, scores: room.scores,
    hostId: room.hostId, botUsername,
    players: [...room.players.values()].map(p => ({ id: p.id, name: p.name, alive: p.alive, connected: p.connected, isBot: p.isBot })),
    event: ev, duty: room.duty, poolCount: room.pool.length,
    poolFilled: room.pool.map(() => true),
    interceptCount: room.intercepts.size,
    spin: room.phase === 'spin' ? { seed: room.spinSeed, target: room.event, count: SPIN_COUNT, index: SPIN_TARGET } : null,
    reveal: room.phase === 'reveal' ? room.reveal : null,
    vote: room.phase === 'vote' ? { voted: alivePlayers(room).filter(p => p.vote != null).length, total: alivePlayers(room).length } : null,
    voteResult: room.phase === 'voteResult' ? room.voteResult : null,
    gameover: room.phase === 'gameover' ? room.gameover : null,
    phaseEndsAt: room.phaseEndsAt
  };
}
function priv(room, p) {
  const isDuty = room.duty.includes(p.id);
  const partners = p.role === 'sab' ? traitors(room).filter(t => t.id !== p.id).map(t => t.name) : [];
  const inDiscussion = room.phase === 'discussion';
  return {
    role: p.role, alive: p.alive, isHost: p.id === room.hostId, isDuty,
    partnerNames: partners,
    recipe: (isDuty && inDiscussion) ? room.recipe : null,
    hand: (inDiscussion && p.alive && !isDuty && p.role === 'civ') ? (room.hands.get(p.id) || []) : null,
    thrown: p.thrown, thrownItem: p.thrownItem || null,
    intercept: p.intercept, canIntercept: inDiscussion && p.alive && p.role === 'sab' && !isDuty && !p.thrown && !p.intercept,
    vote: p.vote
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
  if (civs.length) {
    const forced = new Map(civs.map(p => [p.id, []]));
    room.recipe.forEach((item, k) => forced.get(civs[k % civs.length].id).push(item));
    civs.forEach(p => {
      const hand = [...forced.get(p.id)];
      while (hand.length < 3) hand.push(ITEM_IDS[rnd(ITEM_IDS.length)]);
      room.hands.set(p.id, shuffle(hand).slice(0, 3));
    });
  }
  room.phase = 'spin'; room.spinSeed = rnd(1e9); room.reveal = null; room.voteResult = null;
  setPhaseTimer(room, SPIN_MS, () => startDiscussion(room));
  broadcast(room);
}
function startDiscussion(room) {
  room.phase = 'discussion';
  setPhaseTimer(room, DISCUSSION_MS, () => resolveRound(room));
  scheduleDiscussionBots(room);
  broadcast(room);
}
function throwCard(room, p, itemId) {
  if (room.phase !== 'discussion') return 'Сейчас не фаза ремонта';
  if (!p.alive) return 'Ты уже в бане ♨️';
  if (room.duty.includes(p.id)) return 'Дежурные не кидают карты';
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
  if (room.duty.includes(p.id)) return 'Дежурный не может перехватывать';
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
  room.reveal = {
    cards: room.pool.map(c => ({ itemId: c.itemId, sabotage: c.sabotage })),
    outcome, recipe: room.recipe, interceptHit
  };
  room.log.push({
    round: room.round, eventId: room.event, recipe: room.recipe,
    cards: room.pool.map(c => ({ itemId: c.itemId, name: room.players.get(c.by) ? room.players.get(c.by).name : '?', sabotage: c.sabotage })),
    intercepts: [...room.intercepts.entries()].map(([id, ids]) => ({ name: room.players.get(id) ? room.players.get(id).name : '?', items: ids, correct: [...ids].sort().join(',') === recipeSorted })),
    outcome, eliminated: null
  });
  room.phase = 'reveal';
  const winner = checkWinner(room);
  setPhaseTimer(room, REVEAL_MS, () => { if (winner) finishGame(room, winner); else startVote(room); });
  broadcast(room);
}
function startVote(room) {
  room.phase = 'vote';
  setPhaseTimer(room, VOTE_MS, () => resolveVote(room));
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
  const winner = checkWinner(room);
  setPhaseTimer(room, VOTE_RESULT_MS, () => {
    if (winner) finishGame(room, winner);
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
  const reasons = { civ: room.scores.civ >= WIN_SCORE ? '4 очка починки' : 'Все предатели отправлены в баню', sab: room.scores.sab >= WIN_SCORE ? '4 очка саботажа' : 'Предатели сравнялись с мирными' };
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
function addBots(room, target) {
  const want = Math.min(10, Math.max(target, room.players.size + 1));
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
    const delay = 5000 + rnd(22000);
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
    }, delay));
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
    if (room.phase !== 'lobby') return fail('Игра уже началась — дождись следующей');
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
    addBots(room, 5);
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
  socket.on('start', () => { const { room, p } = actor(socket); if (!room || !p || p.id !== room.hostId) return fail('Только хост начинает'); if (room.phase !== 'lobby') return; const err = startGame(room); if (err) fail(err); });
  socket.on('bots', () => {
    const { room, p } = actor(socket);
    const isTv = socket.data.tv && rooms.get(socket.data.tv) === room;
    const r = room || rooms.get(socket.data.tv);
    if (!r || r.phase !== 'lobby') return;
    if (!isTv && (!p || p.id !== r.hostId)) return fail('Только хост добавляет ботов');
    addBots(r, r.players.size < 6 ? 6 : r.players.size + 2); broadcast(r);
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
  socket.on('endEarly', () => { const { room, p } = actor(socket); if (!room || !p || p.id !== room.hostId) return; if (room.phase === 'discussion') resolveRound(room); });
  socket.on('vote', ({ target } = {}) => { const { room, p } = actor(socket); if (!room || !p) return; const err = castVote(room, p, target); if (err) fail(err); });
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

server.listen(PORT, '0.0.0.0', () => console.log('🍣 СУШЬ БЛЕФУЕТ запущен на порту ' + PORT));
