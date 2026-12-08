// =====================================================================
// ASTRO SLICE — Web (HTML5) sürümü
// Kurallar ve sayılar Unity sürümünden (Assets/Scenes/Scripts/GameBoard.cs) alındı.
// Izgara: 90×140. Hücre: 0 boş, 1 alınmış/duvar, 2 iz. y=0 tahtanın ALTI (Unity gibi).
// Yeni yazı eklerken: L("Türkçe", "English")
// =====================================================================
'use strict';

const W = 90, H = 140;
const TARGET = 80;                 // TargetPercent
const MOVE_STEP = 0.01;            // sahnedeki moveStep: NORMAL hızda hücre başına 0.01 sn
const BASE_ENEMY_SPEED = 3.2;      // baseEnemySpeed
const MAX_STEPS_PER_FRAME = 12;
const PATROLLER_BASE_INTERVAL = 0.05;
const BOOM_DURATION = 0.75, BOOM_SPARKS = 18;
const TIP_SHOW_COUNT = 3;
const IMAGE_COUNT = 30;
const URLQ = new URLSearchParams(location.search);
// ?test=1 → N sonraki bölüm, B önceki bölüm. Sadece bilgisayardaki yerel denemede çalışır (sitede/itch.io'da hile olmasın).
// Dokunmatik cihaz (telefon/tablet): parlama efektleri yarıya iner, çözünürlük en fazla 2x. Telefonda akıcılık için.
const LOWFX = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
const GLOW = LOWFX ? 0.5 : 1;
const TEST = URLQ.has('test') && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

// ---------- Kayıt (localStorage) ----------
const Store = {
  get(k, d) { try { const v = localStorage.getItem('as_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('as_' + k, JSON.stringify(v)); } catch (e) { } }
};

// ---------- Dil ----------
let langEn = (() => {
  const l = Store.get('lang', -1);
  // CrazyGames sürümü (SDK yüklü) İngilizce açılır; oyuncu menüden Türkçe seçebilir (Dice Parlor kararı)
  if (l === -1) return !!window.CrazyGames || !(navigator.language || '').toLowerCase().startsWith('tr');
  return l === 1;
})();
const L = (tr, en) => langEn ? en : tr;

// ---------- Ayarlar ----------
const shipSpeedMul = [1.45, 1.0, 0.68, 0.45];
const enemySpeedMul = [0.70, 1.0, 1.35, 1.75];
const diffScoreMul = [0.75, 1.0, 1.25, 1.5];
let shipSpeedLevel = Store.get('shipSpeed', 1);
let enemySpeedLevel = Store.get('difficulty', 1);

// ---------- Rastgele ----------
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b)); // b dahil değil
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// =====================================================================
// Izgara ve tahta resmi
// =====================================================================
const grid = new Uint8Array(W * H);
const G = (x, y) => grid[y * W + x];
const totalInside = (W - 2) * (H - 2);

const boardCv = document.createElement('canvas');
boardCv.width = W; boardCv.height = H;
const boardCtx = boardCv.getContext('2d');
const boardImg = boardCtx.createImageData(W, H);
let boardDirty = true;

const COL_CLOSED = [10, 14, 30, 212]; // Web: alınmamış alanda resim çok hafif görünür (Unity: 245)
const COL_BORDER = [0, 230, 255, 255];
const COL_FLASH = [255, 255, 255, 255];
const COL_OPEN = [0, 0, 0, 0];
let trailColor = [255, 70, 190, 255]; // seçili geminin iz rengi
let trailRainbow = false;
const trailColorAt = (x, y) => trailRainbow ? RAINBOW[Math.floor((x + y) / 4) % RAINBOW.length] : trailColor;

function setPix(x, y, c) {
  const i = ((H - 1 - y) * W + x) * 4; // y yukarı → resimde satır ters
  const d = boardImg.data;
  d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3];
  boardDirty = true;
}

function isEdge(x, y) {
  if (x === 0 || x === W - 1 || y === 0 || y === H - 1) return true;
  // Çaprazlar da sayılır: köşelerde kenar çizgisi kopmaz
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      if ((dx || dy) && grid[(y + dy) * W + x + dx] === 0) return true;
  return false;
}
const isWalkableEdge = (x, y) => x >= 0 && x < W && y >= 0 && y < H && G(x, y) === 1 && isEdge(x, y);

function refreshBoard() {
  const border = borderFlash > 0 ? COL_FLASH : COL_BORDER;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const v = G(x, y);
      setPix(x, y, v === 0 ? COL_CLOSED : (v === 2 ? trailColorAt(x, y) : (isEdge(x, y) ? border : COL_OPEN)));
    }
}

function resetBoard() {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      grid[y * W + x] = (x === 0 || x === W - 1 || y === 0 || y === H - 1) ? 1 : 0;
  capturedPercent = 0;
  refreshBoard();
}

// =====================================================================
// Piksel çizimler (gemi, uzaylılar)
// =====================================================================
const hex2rgb = h => [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)];
const f2rgb = (r, g, b) => [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
const mixRgb = (a, b, t) => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];

// 16×16 dizi → canvas (dizide y=0 ALT satır, Unity dokusu gibi)
function pixelsToCanvas(px) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const cx = c.getContext('2d'); const id = cx.createImageData(16, 16);
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const p = px[y * 16 + x]; if (!p) continue;
      const i = ((15 - y) * 16 + x) * 4;
      id.data[i] = p[0]; id.data[i + 1] = p[1]; id.data[i + 2] = p[2]; id.data[i + 3] = p[3] === undefined ? 255 : p[3];
    }
  cx.putImageData(id, 0, 0);
  return c;
}

// =====================================================================
// Gemi koleksiyonu (Hangar). Gemiler güç vermez, iz rengi farklıdır.
// Harita: her satır geminin SOL yarısı (8 karakter), sağ yarı aynalanır. a ana, b koyu, c parlak, w kokpit, f alev.
// unlock: free / level (need. bölümü bitir) / stars (need yıldız) / ads (need reklam) / final (30. bölümü bitir)
// =====================================================================
const SHIPS = [
  { nameTr: 'YILDIZ AVCISI', nameEn: 'STAR HUNTER', a: '#3ee8ff', b: '#1a7fa8', c: '#ffffff', w: '#ff5ad1', f: '#ffb020', trail: '#ff46be', unlock: 'free', need: 0,
    map: '.......c ......ca ......aa ......aw ......aw .....aaw .....aaa ....baaa ...bbaaa ..bbaaaa .bbaaaab bbaaa.bb b.....bb ......bf .......f ........' },
  { nameTr: 'KIZIL ŞİMŞEK', nameEn: 'RED LIGHTNING', a: '#ff4040', b: '#a01818', c: '#ffd0d0', w: '#ffe14a', f: '#ff9a20', trail: '#ff4040', unlock: 'level', need: 5,
    map: '.......c .......a ......aa ......aw ......aw ......aa ......aa .....baa ....baaa ...baaaa ..baaaaa .baaaaaa bbbb.baa ......bf ......f. ........' },
  { nameTr: 'YEŞİL BÖCEK', nameEn: 'GREEN BEETLE', a: '#4be05a', b: '#1f8a2c', c: '#c8ffc0', w: '#ffe14a', f: '#3ee8ff', trail: '#4be05a', unlock: 'level', need: 10,
    map: '......b. .....b.. ......aa .....aww .....aww ....baaa ...baaca ..baaaca ..baaaca ..baaaab ..baaaab ...baaab ..b.bbb. .b...... ........ ........' },
  { nameTr: 'ATEŞ KUŞU', nameEn: 'FIREBIRD', a: '#ff7a1a', b: '#b03a0a', c: '#ffe14a', w: '#ffffff', f: '#ff3d3d', trail: '#ff7a1a', unlock: 'level', need: 20,
    map: '........ c....... ac...... aac...ca .aac..aw .baac.aw ..baacaa ...baaaa ....baaa .....baa ....cbaa ...cc.ba ..c....b ......f. .......f ........' },
  { nameTr: 'BUZ KRİSTALİ', nameEn: 'ICE CRYSTAL', a: '#9fe8ff', b: '#3d8fd1', c: '#ffffff', w: '#2b5cff', f: '#9fe8ff', trail: '#9fe8ff', unlock: 'stars', need: 30,
    map: '.......c ......ca .....caa ....caab ...caabw ..caabww .caabbww caabbbww .baabbww ..baabbw ...baabb ....baab .....baa ......ba .......f ........' },
  { nameTr: 'PEMBE ROKET', nameEn: 'PINK ROCKET', a: '#ff6fb5', b: '#b0306e', c: '#ffffff', w: '#3ee8ff', f: '#ffb020', trail: null, unlock: 'ads', need: 2, altStars: 15,
    map: '.......a ......aa ......ac .....aac .....aww .....aww .....aac .....aac .....aac ....baac ...bbaac ..bbbaac ..bb.bbb ......ff .......f ........' },
  { nameTr: 'MOR HAYALET', nameEn: 'PURPLE GHOST', a: '#a35cff', b: '#5a2aa8', c: '#e0c8ff', w: '#5affc8', f: '#ff5ad1', trail: '#a35cff', unlock: 'ads', need: 3, altStars: 45,
    map: '........ ........ ........ .....www ....wwcw ....wwww ..bbaaaa .baaacaa baaaaaaa bbaaaaaa .bbbbbbb ...f..f. ........ ........ ........ ........' },
  { nameTr: 'OKYANUS MANTASI', nameEn: 'OCEAN MANTA', a: '#1fc8b0', b: '#0c6e64', c: '#b8fff2', w: '#ffe14a', f: '#3ee8ff', trail: '#1fc8b0', unlock: 'ads', need: 3, altStars: 60,
    map: '........ ........ ........ ......aa .....aww ....aaaa ..baaaca baaaacaa bbaaaaaa .bbaaaaa ...bbaaa .....bba .......b .......b .......f ........' },
  { nameTr: 'GECE KUZGUNU', nameEn: 'NIGHT RAVEN', a: '#3a4060', b: '#1a1d2e', c: '#ff8a2a', w: '#ff8a2a', f: '#ff5a20', trail: '#ff8a2a', unlock: 'ads', need: 3, altStars: 75,
    map: '........ .......a ......aa ......aw .....aaw ....aaaa ...aaaaa ..caaaaa .caaaaaa caaaabaa aaa.bbaa ab...baa b.....cc ......f. ........ ........' },
  { nameTr: 'ALTIN KARTAL', nameEn: 'GOLDEN EAGLE', a: '#ffc531', b: '#b07a10', c: '#fff3b0', w: '#3ee8ff', f: '#ff7a20', trail: '#ffc531', unlock: 'final', need: 30,
    map: '.......c ......ca ......aw ......aw b.....aa ab....aa aab..aaa aaabaaaa caaaaaaa .caaaaab ..caaabb ...cab.a ....b..b ......f. ........ ........' },
];
const RAINBOW = [[255, 64, 64, 255], [255, 176, 32, 255], [255, 225, 74, 255], [75, 224, 90, 255], [62, 232, 255, 255], [163, 92, 255, 255]];

function buildShip(s) {
  const px = new Array(256).fill(null), filled = new Array(256).fill(false);
  const rows = s.map.split(' ').filter(r => r);
  for (let r = 0; r < 16; r++) {
    const half = rows[r] || ''; const y = 15 - r;
    for (let x = 0; x < 8; x++) {
      const ch = half[x] || '.'; const hx = s[ch]; if (!hx || ch === '.') continue;
      const col = hex2rgb(hx);
      px[y * 16 + x] = col; px[y * 16 + 15 - x] = col;
      filled[y * 16 + x] = filled[y * 16 + 15 - x] = true;
    }
  }
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      if (filled[y * 16 + x]) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++)
        for (let dx = -1; dx <= 1 && !near; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && nx < 16 && ny >= 0 && ny < 16 && filled[ny * 16 + nx]) near = true;
        }
      if (near) px[y * 16 + x] = [8, 6, 22];
    }
  return pixelsToCanvas(px);
}

// MakeAlienSprite: gövde, benekler, gözler, dokunaçlar, anten, diken
function makeAlien(body, spot, eyes, antennae, spikes, seed, bodyW = 6.2, bodyH = 5.2) {
  const S = 16, px = new Array(256).fill(null), filled = new Array(256).fill(false);
  const rnd = mulberry32(seed), dark = [13, 8, 26];
  const put = (x, y, c) => { if (x < 0 || x >= S || y < 0 || y >= S) return; px[y * S + x] = c; filled[y * S + x] = true; };
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S / 2; x++) {
      const dx = (x - 7.5) / bodyW, dy = (y - 8.5) / bodyH;
      if (dx * dx + dy * dy > 1) continue;
      let c = y > 11 ? mixRgb(body, [255, 255, 255], 0.22) : (y < 6 ? mixRgb(body, [0, 0, 0], 0.25) : body);
      if (rnd() < 0.18) c = spot;
      put(x, y, c); put(S - 1 - x, y, c);
    }
  for (const lx of [2, 5])
    for (let y = 1; y <= 4; y++) { const wob = (y % 2 === 0) ? 0 : -1; put(lx + wob, y, body); put(S - 1 - (lx + wob), y, body); }
  if (antennae) { put(5, 14, body); put(4, 15, spot); put(10, 14, body); put(11, 15, spot); }
  if (spikes) { put(3, 13, spot); put(12, 13, spot); put(7, 14, spot); put(8, 14, spot); put(7, 15, spot); put(8, 15, spot); }
  const wh = [255, 255, 255];
  if (eyes === 1) {
    for (let x = 6; x <= 9; x++) for (let y = 8; y <= 10; y++) put(x, y, wh);
    put(7, 9, dark); put(8, 9, dark);
  } else {
    put(4, 9, wh); put(5, 9, wh); put(4, 10, wh); put(5, 10, wh);
    put(10, 9, wh); put(11, 9, wh); put(10, 10, wh); put(11, 10, wh);
    put(5, 9, dark); put(10, 9, dark);
    if (eyes >= 3) { put(7, 11, wh); put(8, 11, wh); put(7, 12, wh); put(8, 12, wh); put(7, 11, dark); }
  }
  for (let x = 6; x <= 9; x++) put(x, 6, dark);
  const outline = new Array(256).fill(false);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      if (filled[y * S + x]) continue;
      outline[y * S + x] = (x > 0 && filled[y * S + x - 1]) || (x < S - 1 && filled[y * S + x + 1]) ||
        (y > 0 && filled[(y - 1) * S + x]) || (y < S - 1 && filled[(y + 1) * S + x]);
    }
  for (let i = 0; i < 256; i++) if (outline[i]) px[i] = dark;
  return pixelsToCanvas(px);
}

const KIND = { Boss: 0, Wanderer: 1, Jumper: 2, Dasher: 3 };
const WANDERER_VARIANTS = 5;
const alienCache = {};
function alienSprite(kind, variant) {
  if (kind !== KIND.Wanderer) variant = 0;
  const key = kind * 100 + variant;
  if (alienCache[key]) return alienCache[key];
  let sp;
  if (kind === KIND.Boss) sp = makeAlien(f2rgb(0.75, 0.25, 0.95), f2rgb(1, 0.45, 0.85), 3, false, true, 11);
  else if (kind === KIND.Jumper) sp = makeAlien(f2rgb(0.15, 0.85, 0.85), f2rgb(0.6, 1, 0.95), 1, true, false, 23);
  else if (kind === KIND.Dasher) sp = makeAlien(f2rgb(1, 0.55, 0.12), f2rgb(1, 0.9, 0.3), 2, true, true, 37, 5.2, 4.6);
  else switch (variant) {
    case 1: sp = makeAlien(f2rgb(1, 0.4, 0.65), f2rgb(1, 0.8, 0.9), 1, true, false, 41, 5.2, 6.2); break;
    case 2: sp = makeAlien(f2rgb(0.3, 0.5, 1), f2rgb(0.6, 0.85, 1), 3, false, false, 53, 7, 4.8); break;
    case 3: sp = makeAlien(f2rgb(1, 0.85, 0.2), f2rgb(1, 1, 0.7), 2, true, false, 67); break;
    case 4: sp = makeAlien(f2rgb(0.95, 0.25, 0.2), f2rgb(1, 0.6, 0.3), 1, false, true, 79, 6.4, 5.6); break;
    default: sp = makeAlien(f2rgb(0.35, 0.9, 0.3), f2rgb(0.8, 1, 0.4), 2, false, false, 5);
  }
  return (alienCache[key] = sp);
}
// Ekrandaki boy (hücre): Unity'de worldSize / 0.1
const alienWorldCells = kind => (kind === KIND.Boss ? 9.5 : 8.5);

// =====================================================================
// Oyun durumu
// =====================================================================
let state = 'menu';         // menu, playing, paused, win, over
let level = 1, lives = 3, score = 0;
let highScore = Store.get('highScore', 0);
let capturedPercent = 0;
let winInfo = null;
const WIN_REVEAL = 1.5;     // bölüm bitince resmin açılma süresi (sn)
let winReveal = 0;          // > 0: resim açılıyor; < 0: kart beliriyor
let overDelay = 0;

// Oyuncu
let px = 45, py = 0;
let moveDir = [0, 0], queuedDir = [0, 0], lastStepDir = [0, 0], facing = [0, 1];
let isDrawing = false, drawStart = [45, 0];
let moveTimer = 0;
const isZero = d => d[0] === 0 && d[1] === 0;
const stopShip = () => { moveDir = [0, 0]; queuedDir = [0, 0]; };

// Düşmanlar ve kenar avcıları
let enemies = [];
let patrollers = [];

// Efektler
let borderFlash = 0;
// Güçler (Power-up): haritada renkli yuvarlak çıkar, gemi yaklaşınca alınır
let freezeTimer = 0, shrinkTimer = 0, speedTimer = 0, shieldActive = false;
let activePower = null;            // haritadaki güç: 'freeze' | 'speed' | 'shield' | 'shrink' | null
let powerPos = [0, 0];
let powerSpawnTimer = 6;
let perimeterLight = 0;            // hız gücünde kenarda dönen turuncu ışık
const POWER_CLEAR_RADIUS = 5;      // çıkarken etrafında bu kadar boş alan olmalı
const POWER_PICKUP_RADIUS = 5;     // gemi merkezi bu kadar yaklaşınca alınır
const POWER_COLORS = { freeze: '#4dd9ff', speed: '#ffcc1a', shield: '#4dff73', shrink: '#c766ff' };
let banner = { text: '', sub: '', timer: 0, dur: 1 };
let boom = { timer: 0, x: 0, y: 0, sparks: [] };
let particles = [];
let time = 0;

function showBanner(text, dur = 1.6, sub = '') { banner = { text, sub, timer: dur, dur }; }

// ---------- Zorluk eğrisi (testere dişi) ----------
const worldOf = l => Math.min(Math.floor((l - 1) / 10), 3);
const stepInWorld = l => (l - 1) % 10;
function interiorEnemyCount(l) {
  const s = stepInWorld(l);
  switch (worldOf(l)) {
    case 0: return s <= 2 ? s + 2 : (s <= 7 ? 4 : 5); // Web: 1. bölümde de bir küçük uzaylı var (Unity: s+1)
    case 1: return s <= 2 ? 4 : (s <= 8 ? 5 : 6);
    case 2: return s <= 3 ? 5 : (s <= 8 ? 6 : 7);
    default: return 6;
  }
}
function patrollerCount(l) {
  const s = stepInWorld(l);
  switch (worldOf(l)) {
    case 0: return s === 0 ? 0 : (s <= 4 ? 1 : (s <= 8 ? 2 : 3));
    case 1: return s <= 4 ? 2 : 3;
    case 2: return s <= 2 ? 2 : (s <= 8 ? 3 : 4);
    default: return 3;
  }
}
function levelSpeedScale() {
  const s = stepInWorld(level), fin = s === 9 ? 0.1 : 0;
  switch (worldOf(level)) {
    case 0: return 1.00 + s * 0.12;
    case 1: return 1.70 + s * 0.065 + fin;
    case 2: return 1.90 + s * 0.065 + fin;
    default: return Math.min(2.5 + (level - 31) * 0.02, 2.8);
  }
}
function pickMinionKind(i) {
  const pool = [KIND.Wanderer];
  if (level >= 3) pool.push(KIND.Jumper);
  if (level >= 4) pool.push(KIND.Dasher);
  const w = worldOf(level);
  if (w === 1) pool.push(KIND.Jumper); else if (w === 2) pool.push(KIND.Dasher);
  return pool[(i - 1 + level) % pool.length];
}

// ---------- Bölüm resmi ----------
const imageCache = {};
const imageIndex = l => (l - 1) % IMAGE_COUNT;
function loadImage(idx) {
  if (imageCache[idx]) return imageCache[idx];
  const img = new Image();
  img.src = 'img/' + String(idx + 1).padStart(2, '0') + '.jpg';
  return (imageCache[idx] = img);
}
const imgStars = i => Store.get('imgStars_' + i, 0);
const totalStars = () => { let n = 0; for (let i = 0; i < IMAGE_COUNT; i++) n += imgStars(i); return n; };
const unlockedImageCount = () => { let n = 0; for (let i = 0; i < IMAGE_COUNT; i++) if (imgStars(i) > 0) n++; return n; };

// ---------- Gemiler ----------
let selectedShip = Store.get('shipSel', 0);
// DENEME (sadece ?test=1): hangarda U tuşu bütün gemileri açar/kapatır. Yayın adresinde çalışmaz.
let testAllShips = TEST && Store.get('shipTestAll', 0) === 1;
let hangarMsg = '';
const shipAds = i => Store.get('shipAds_' + i, 0);
const shipName = i => L(SHIPS[i].nameTr, SHIPS[i].nameEn);

function shipUnlocked(i) {
  if (testAllShips) return true;
  const s = SHIPS[i];
  switch (s.unlock) {
    case 'free': return true;
    case 'level': case 'final': return imgStars(s.need - 1) > 0;
    case 'stars': return totalStars() >= s.need;
    // Reklamla açılan gemiler: reklam yoksa (CrazyGames ilk aşama) yıldızla da açılır
    case 'ads': return shipAds(i) >= s.need || totalStars() >= s.altStars;
  }
  return false;
}
const unlockedShipCount = () => SHIPS.filter((s, i) => shipUnlocked(i)).length;

function shipStatusText(i) {
  const s = SHIPS[i];
  if (shipUnlocked(i)) return i === selectedShip ? L('SEÇİLİ', 'SELECTED') : L('Seçmek için tıkla', 'Click to select');
  switch (s.unlock) {
    case 'level': case 'final': return L(s.need + '. bölümü bitir', 'Finish level ' + s.need);
    case 'stars': return L('★ ' + totalStars() + '/' + s.need + ' yıldız topla', 'Collect ★ ' + totalStars() + '/' + s.need + ' stars');
    case 'ads':
      if (canAd()) return L('Reklam izle (' + shipAds(i) + '/' + s.need + ') ya da ★ ' + s.altStars, 'Watch ads (' + shipAds(i) + '/' + s.need + ') or ★ ' + s.altStars);
      return L('★ ' + totalStars() + '/' + s.altStars + ' yıldız topla', 'Collect ★ ' + totalStars() + '/' + s.altStars + ' stars');
  }
  return '';
}

function applySelectedShip() {
  if (selectedShip < 0 || selectedShip >= SHIPS.length || !shipUnlocked(selectedShip)) selectedShip = 0;
  const s = SHIPS[selectedShip];
  trailRainbow = s.trail === null;
  trailColor = trailRainbow ? RAINBOW[0] : [...hex2rgb(s.trail), 255];
}

function selectShip(i) {
  selectedShip = i; Store.set('shipSel', i); applySelectedShip();
}

function onHangarShip(i) {
  hangarMsg = '';
  if (shipUnlocked(i)) { if (i !== selectedShip) { selectShip(i); sfx('powerup'); } return; }
  const s = SHIPS[i];
  if (s.unlock === 'ads' && canAd()) {
    showAd('rewarded').then(ok => {
      if (!ok) { hangarMsg = L('Reklam hazır değil, birazdan tekrar dene.', 'Ad not ready, try again in a moment.'); return; }
      const n = shipAds(i) + 1; Store.set('shipAds_' + i, n);
      if (n >= s.need) { selectShip(i); hangarMsg = L(shipName(i) + ' AÇILDI!', shipName(i) + ' UNLOCKED!'); sfx('win'); }
      else { hangarMsg = L('Reklam ' + n + '/' + s.need + ' izlendi', 'Ad ' + n + '/' + s.need + ' watched'); sfx('powerup'); }
    });
    return;
  }
  hangarMsg = shipStatusText(i);
}

// =====================================================================
// Bölüm başlatma
// =====================================================================
function startNewGame() {
  level = 1; lives = 3; score = 0;
  usedRewardedThisRun = false; adStatusMsg = ''; screen = null;
  applySelectedShip();
  startLevel(1);
}

function startLevel(l) {
  level = l;
  state = 'playing';
  freezeTimer = shrinkTimer = speedTimer = 0; shieldActive = false;
  activePower = null; powerSpawnTimer = 6;
  banner.timer = 0; winInfo = null; winReveal = 0;
  pendingSwipe = null; wasHolding = false; moveTimer = 0;
  loadImage(imageIndex(l));
  loadImage(imageIndex(l + 1)); // sonrakini önceden yükle
  resetBoard();
  spawnEnemies(interiorEnemyCount(l));
  spawnPatrollers(patrollerCount(l));
  spawnPlayer();
  refreshBoard();
  showWorldBannerIfNeeded(l);
  showTipIfNeeded(l);
}

function showWorldBannerIfNeeded(l) {
  if (stepInWorld(l) !== 0) return;
  const w = worldOf(l);
  if (w === 1) showBanner(L('DÜNYA 2', 'WORLD 2'), 2.2, L('KRİSTAL OKYANUS', 'CRYSTAL OCEAN'));
  else if (w === 2) showBanner(L('DÜNYA 3', 'WORLD 3'), 2.2, L('ATEŞ ÇEKİRDEĞİ', 'FIRE CORE'));
  else if (w === 3 && l === 31) showBanner(L('SONSUZ MOD', 'ENDLESS MODE'), 2.2);
}

function showTipIfNeeded(l) {
  if (l !== 1) return;
  const shown = Store.get('tipTrail', 0);
  if (shown >= TIP_SHOW_COUNT) return;
  Store.set('tipTrail', shown + 1);
  showBanner(L('İPUCU', 'TIP'), 4, L('Uzaylı çizgine değerse can gider. Kısa kes!', 'If an alien touches your line, you lose a life!'));
}

function spawnPlayer() {
  px = Math.floor(W / 2); py = 0;
  stopShip(); lastStepDir = [0, 0]; facing = [0, 1];
  isDrawing = false; drawStart = [px, py];
  resetPatrollerPositions();
}

function spawnEnemies(count) {
  enemies = [];
  const variantOffset = randInt(0, WANDERER_VARIANTS);
  for (let i = 0; i < count; i++) {
    const kind = i === 0 ? KIND.Boss : pickMinionKind(i);
    const ang = (rand(25, 65) + i * 90) * Math.PI / 180;
    enemies.push({
      x: rand(W * 0.25, W * 0.75), y: rand(H * 0.30, H * 0.75),
      vx: Math.cos(ang), vy: Math.sin(ang),
      kind, variant: (variantOffset + i) % WANDERER_VARIANTS,
      wobble: rand(0, 10),
      speedMul: kind === KIND.Dasher ? 1.4 : (kind === KIND.Boss ? 0.85 : 1),
      sizeMul: kind === KIND.Boss ? 1.45 : (kind === KIND.Dasher ? 0.8 : 1),
      turnTimer: rand(1, 2.5)
    });
  }
}
const hasBoss = () => enemies.some(e => e.kind === KIND.Boss);

function spawnPatrollers(count) {
  patrollers = [];
  for (let i = 0; i < count; i++) patrollers.push({ x: 0, y: 0, dx: 0, dy: 0, timer: 0 });
  resetPatrollerPositions();
}

// Kenar avcılarını oyuncunun uzak tarafındaki kenara diz
function resetPatrollerPositions() {
  const row = py < H / 2 ? H - 1 : 0;
  patrollers.forEach((p, i) => {
    p.x = clamp(Math.round(W * (i + 1) / (patrollers.length + 1)), 0, W - 1);
    p.y = row;
    p.dx = i % 2 === 0 ? -1 : 1; p.dy = 0; p.timer = 0;
  });
}

// =====================================================================
// Girdi: klavye (ok / WASD) ve sürükleme (fare / parmak)
// Basılıyken gemi gider, bırakınca durur (Android KAYDIRMA modu gibi).
// =====================================================================
const KEY_DIRS = {
  ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0]
};
let heldKeys = [];          // en son basılan en sonda
let releasedKeys = [];      // bu karede bırakılanlar (hızlı dokunuş en az bir kare sayılsın)
let pointerActive = false, pointerUpPending = false, pointerStart = null, pendingSwipe = null;
let wasHolding = false;
const SWIPE_PX = 14;

function readPlayerInput() {
  let inputDir = null;
  if (heldKeys.length) inputDir = KEY_DIRS[heldKeys[heldKeys.length - 1]];
  const keyHeld = !!inputDir;
  if (pendingSwipe) { inputDir = pendingSwipe; pendingSwipe = null; }

  const holding = keyHeld || pointerActive;
  if (wasHolding && !holding) stopShip();
  wasHolding = holding;

  // Çizerken geri dönmek kendi izine çarpmak demek: engelle
  if (inputDir && !(isDrawing && inputDir[0] === -lastStepDir[0] && inputDir[1] === -lastStepDir[1]))
    queuedDir = inputDir;

  // Bu karede bırakılan tuş / parmak: bir sonraki karede durur
  if (releasedKeys.length) { heldKeys = heldKeys.filter(k => !releasedKeys.includes(k)); releasedKeys = []; }
  if (pointerUpPending) { pointerActive = false; pointerUpPending = false; }
}

// =====================================================================
// Gemi hareketi
// =====================================================================
function stepPlayer() {
  if (!isZero(queuedDir)) moveDir = queuedDir;
  if (isZero(moveDir)) return;

  const nx = px + moveDir[0], ny = py + moveDir[1];
  if (nx < 0 || nx >= W || ny < 0 || ny >= H) { stopShip(); return; }
  const t = G(nx, ny);

  if (!isDrawing && t === 1 && !isEdge(nx, ny)) { stopShip(); return; }
  if (isDrawing && t === 2) { playerHit(nx, ny, 'own'); return; }
  if (!isDrawing && t === 0) drawStart = [px, py];

  px = nx; py = ny; lastStepDir = moveDir; facing = moveDir;

  for (const p of patrollers) if (touchesPlayer(p)) { playerHit(px, py, 'crash'); return; }

  if (activePower && Math.hypot(px - powerPos[0], py - powerPos[1]) <= POWER_PICKUP_RADIUS) collectPower();

  if (t === 0) {
    if (!isDrawing) sfx('drawStart');
    isDrawing = true;
    grid[py * W + px] = 2;
    setPix(px, py, trailColorAt(px, py));
  } else if (t === 1 && isDrawing) {
    isDrawing = false;
    stopShip();
    captureArea();
  }
}

// (cx, cy) çevresinde halka halka en yakın boş hücre. Yoksa null.
function findNearestOpenCell(cx, cy, maxR) {
  for (let r = 0; r <= maxR; r++)
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) continue;
        if (G(x, y) === 0) return [x, y];
      }
  return null;
}

// =====================================================================
// Alan kapatma: sadece Ana Yaratık'ın bölgesi açık kalır
// =====================================================================
function captureArea() {
  let newly = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i] === 2) { grid[i] = 1; newly++; }

  const reach = new Uint8Array(W * H);
  const queue = new Int32Array(W * H); let qh = 0, qt = 0;
  const seeds = enemies.map(e => {
    const ex = clamp(Math.round(e.x), 1, W - 2), ey = clamp(Math.round(e.y), 1, H - 2);
    let s = findNearestOpenCell(ex, ey, 3);
    if (!s && e.kind === KIND.Boss) s = findNearestOpenCell(ex, ey, Math.max(W, H));
    const keeps = e.kind === KIND.Boss || !hasBoss();
    if (keeps && s && !reach[s[1] * W + s[0]]) { reach[s[1] * W + s[0]] = 1; queue[qt++] = s[1] * W + s[0]; }
    return s;
  });

  while (qh < qt) {
    const cur = queue[qh++], cx = cur % W, cy = (cur - cx) / W;
    const nb = [[cx, cy + 1], [cx, cy - 1], [cx - 1, cy], [cx + 1, cy]];
    for (const [nx, ny] of nb) {
      if (nx > 0 && nx < W - 1 && ny > 0 && ny < H - 1) {
        const k = ny * W + nx;
        if (grid[k] === 0 && !reach[k]) { reach[k] = 1; queue[qt++] = k; }
      }
    }
  }

  let captured = 0;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const k = y * W + x;
      if (grid[k] === 0 && !reach[k]) { grid[k] = 1; newly++; }
      if (grid[k] === 1) captured++;
    }
  capturedPercent = captured / totalInside * 100;

  // Ana Yaratık'ın bölgesi dışında kalanlar yakalanır
  let caught = 0, caughtAt = null;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i], s = seeds[i];
    const inOpen = s && G(s[0], s[1]) === 0;
    if (!inOpen && e.kind !== KIND.Boss) {
      caughtAt = [e.x, e.y];
      enemies.splice(i, 1); caught++;
      continue;
    }
    const ex = clamp(Math.round(e.x), 0, W - 1), ey = clamp(Math.round(e.y), 0, H - 1);
    if (G(ex, ey) === 0) continue;
    const tgt = inOpen ? s : findNearestOpenCell(ex, ey, Math.max(W, H));
    if (tgt) { e.x = tgt[0]; e.y = tgt[1]; }
  }

  const dmul = diffScoreMul[enemySpeedLevel];
  if (caught > 0) {
    const bonus = Math.round(caught * 400 * level * dmul);
    score += bonus;
    showBanner(L('YAKALANDI!', 'CAUGHT!'), 1.8,
      (caught > 1 ? caught + ' ' + L('yaratık', 'aliens') : L('Yaratık', 'Alien')) + '  •  +' + bonus + ' ' + L('puan', 'points'));
    emitParticles(caughtAt[0], caughtAt[1], 40, [120, 255, 230]);
    sfx('catch');
  }

  // Alınan bölgede kalan güç oyuncuya verilir
  if (activePower && G(powerPos[0], powerPos[1]) !== 0) collectPower();

  const mult = newly > 600 ? 3 : (newly > 250 ? 2 : 1);
  score += Math.round(newly * mult * dmul);
  saveHighScore();

  borderFlash = 0.22;
  emitParticles(px, py, 24, [51, 255, 230]);
  sfx('capture');
  refreshBoard();

  if (capturedPercent >= TARGET) {
    const stars = capturedPercent >= 95 ? 3 : (capturedPercent >= 90 ? 2 : 1);
    const bonus = Math.round((capturedPercent - TARGET) * 200 * dmul);
    score += bonus;
    saveHighScore();
    const idx = imageIndex(level);
    if (stars > imgStars(idx)) Store.set('imgStars_' + idx, stars);
    winInfo = { stars, bonus, percent: capturedPercent };
    winReveal = WIN_REVEAL;
    state = 'win';
    sfx('win');
    cg(S => S.game.happytime());
  }
}

function saveHighScore() {
  if (score > highScore) { highScore = score; Store.set('highScore', highScore); }
}

// =====================================================================
// Güçler
// =====================================================================
function isAreaOpen(cx, cy, r) {
  for (let x = cx - r; x <= cx + r; x++)
    for (let y = cy - r; y <= cy + r; y++) {
      if (x <= 0 || x >= W - 1 || y <= 0 || y >= H - 1) return false;
      if (G(x, y) !== 0) return false;
    }
  return true;
}

function handlePowerSpawning(dt) {
  if (activePower) return;
  powerSpawnTimer -= dt;
  if (powerSpawnTimer > 0) return;
  powerSpawnTimer = rand(8, 14);
  for (let tries = 0; tries < 60; tries++) {
    const rx = randInt(6, W - 6), ry = randInt(6, H - 6);
    if (isAreaOpen(rx, ry, POWER_CLEAR_RADIUS)) {
      powerPos = [rx, ry];
      activePower = ['freeze', 'speed', 'shield', 'shrink'][randInt(0, 4)];
      return;
    }
  }
}

function collectPower() {
  sfx('powerup');
  if (activePower === 'freeze') { freezeTimer = 4; showBanner(L('DONDURMA!', 'FREEZE!')); }
  else if (activePower === 'speed') { speedTimer = 5; perimeterLight = 0; showBanner(L('HIZ!', 'SPEED!')); }
  else if (activePower === 'shield') { shieldActive = true; showBanner(L('KALKAN!', 'SHIELD!')); }
  else if (activePower === 'shrink') { shrinkTimer = 6; showBanner(L('KÜÇÜLTME!', 'SHRINK!')); }
  emitParticles(powerPos[0], powerPos[1], 20, hex2rgb(POWER_COLORS[activePower]));
  activePower = null;
}

// Tahtanın kenarında t (0–1) noktası, sol üstten saat yönünde
function perimeterPoint(t) {
  const w = W - 1, h = H - 1, d = t * 2 * (w + h);
  if (d < w) return [d, h];
  if (d < w + h) return [w, h - (d - w)];
  if (d < 2 * w + h) return [w - (d - w - h), 0];
  return [0, d - 2 * w - h];
}

// =====================================================================
// Kenar avcısı
// =====================================================================
const touchesPlayer = p => Math.abs(p.x - px) <= 1 && Math.abs(p.y - py) <= 1;

function movePatroller(p) {
  if (!isWalkableEdge(p.x, p.y)) {
    // Bulunduğu yer artık kenar değilse en yakın kenara ışınlan
    for (let r = 1; r < Math.max(W, H); r++)
      for (let dx = -r; dx <= r; dx++)
        for (let dy = -r; dy <= r; dy++)
          if ((Math.abs(dx) === r || Math.abs(dy) === r) && isWalkableEdge(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; return; }
    return;
  }
  const opts = [];
  for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
    if (dx === -p.dx && dy === -p.dy) continue;
    if (isWalkableEdge(p.x + dx, p.y + dy)) opts.push([dx, dy]);
  }
  if (!opts.length) {
    const bx = p.x - p.dx, by = p.y - p.dy;
    if (isWalkableEdge(bx, by)) { p.dx = -p.dx; p.dy = -p.dy; p.x = bx; p.y = by; }
    return;
  }
  const straight = opts.find(o => o[0] === p.dx && o[1] === p.dy);
  // Web: yol ayrımında yarı yarıya döner, kesilen çizgilere de sık girer (Unity: %75 düz)
  const turns = opts.filter(o => o !== straight);
  const ch = straight && (!turns.length || Math.random() < 0.5) ? straight : turns[randInt(0, turns.length)];
  p.dx = ch[0]; p.dy = ch[1]; p.x += ch[0]; p.y += ch[1];
}

function stepPatrollers(dt) {
  let sm = levelSpeedScale() * enemySpeedMul[enemySpeedLevel];
  if (shrinkTimer > 0) sm *= 0.6;
  const interval = Math.max(0.022, PATROLLER_BASE_INTERVAL / sm);
  if (freezeTimer > 0) return;
  for (const p of patrollers) {
    p.timer += dt;
    let moves = 0;
    while (p.timer >= interval && moves < 4) {
      p.timer -= interval; movePatroller(p); moves++;
      if (touchesPlayer(p)) { playerHit(px, py, 'crash'); return; }
    }
  }
}

// =====================================================================
// Uzaylılar
// =====================================================================
function stepEnemies(dt) {
  let speed = BASE_ENEMY_SPEED * levelSpeedScale() * enemySpeedMul[enemySpeedLevel];
  if (shrinkTimer > 0) speed *= 0.6;
  const hitDist = shrinkTimer > 0 ? 1.0 : 1.8;
  if (freezeTimer > 0) return;

  for (const e of enemies) {
    if (e.kind === KIND.Jumper) {
      e.turnTimer -= dt;
      if (e.turnTimer <= 0) {
        e.turnTimer = rand(1.2, 2.8);
        const a = (rand(20, 70) + 90 * randInt(0, 4)) * Math.PI / 180;
        e.vx = Math.cos(a); e.vy = Math.sin(a);
      }
    }
    const enemyHit = hitDist * lerp(1, e.sizeMul, 0.6);
    // En fazla 0.5 hücrelik alt adımlar: hızlı uzaylı izin üstünden atlamasın
    const total = speed * e.speedMul * dt * 10;
    const sub = clamp(Math.ceil(total / 0.5), 1, 20);
    const st = total / sub;
    for (let s = 0; s < sub; s++) {
      const nx = e.x + e.vx * st, ny = e.y + e.vy * st;
      const lookX = clamp(Math.round(nx + Math.sign(e.vx) * 0.6), 0, W - 1);
      const curY = clamp(Math.round(e.y), 0, H - 1);
      const lookY = clamp(Math.round(ny + Math.sign(e.vy) * 0.6), 0, H - 1);
      const curX = clamp(Math.round(e.x), 0, W - 1);
      if (G(lookX, curY) === 1) e.vx = -e.vx;
      if (G(curX, lookY) === 1) e.vy = -e.vy;
      e.x = clamp(e.x + e.vx * st, 1.2, W - 2.2);
      e.y = clamp(e.y + e.vy * st, 1.2, H - 2.2);
      const gx = clamp(Math.round(e.x), 0, W - 1), gy = clamp(Math.round(e.y), 0, H - 1);
      if (G(gx, gy) === 2) { playerHit(e.x, e.y, 'alienLine'); return; }
      if (isDrawing && Math.hypot(e.x - px, e.y - py) < enemyHit) { playerHit(e.x, e.y, 'crash'); return; }
    }
  }
}

// =====================================================================
// Yanma
// =====================================================================
function hitCauseText(c) {
  if (c === 'alienLine') return L('Uzaylı çizgine değdi', 'An alien touched your line');
  if (c === 'own') return L('Gemi kendi çizgisine çarptı', 'You crossed your own line');
  return L('Bir yaratık gemiye çarptı', 'A creature hit your ship');
}

function playerHit(hx, hy, cause) {
  startBoom(hx, hy);
  for (let i = 0; i < grid.length; i++) if (grid[i] === 2) grid[i] = 0;

  if (shieldActive) {
    shieldActive = false;
    if (isDrawing) { px = drawStart[0]; py = drawStart[1]; }
    isDrawing = false; stopShip();
    resetPatrollerPositions();
    sfx('fail');
    showBanner(L('KALKAN KIRILDI!', 'SHIELD BROKEN!'), 2, hitCauseText(cause));
    refreshBoard();
    return;
  }

  isDrawing = false; stopShip();
  lives--;
  sfx('fail');
  refreshBoard();
  showBanner(L('CAN GİTTİ!', 'LIFE LOST!'), 2, hitCauseText(cause));
  if (lives <= 0) { state = 'over'; overDelay = 1.0; }
  else spawnPlayer();
}

// ---------- Patlama ve kıvılcımlar (hücre birimi) ----------
function startBoom(x, y) {
  boom.timer = BOOM_DURATION; boom.x = x; boom.y = y; boom.sparks = [];
  for (let i = 0; i < BOOM_SPARKS; i++) {
    const a = (i / BOOM_SPARKS) * Math.PI * 2 + rand(-0.25, 0.25), sp = rand(22, 50);
    boom.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: rand(1.3, 2.7) });
  }
}
function animateBoom(dt) {
  if (boom.timer <= 0) return;
  boom.timer -= dt;
  const drag = Math.pow(0.04, dt);
  for (const s of boom.sparks) { s.vx *= drag; s.vy *= drag; s.x += s.vx * dt; s.y += s.vy * dt; }
}
function emitParticles(x, y, n, col) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(10, 35);
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, max: 0.45, col });
  }
}

// =====================================================================
// CrazyGames SDK v3 (Dice Parlor'daki gibi). SDK yoksa ya da ortam "disabled" ise hiçbir şey yapmaz.
// =====================================================================
// Reklam anahtarı. CrazyGames "Basic Launch" aşamasında reklam yasak ve işe yaramayan reklam düğmesi
// olmamalı: false. Full Implementation aşamasına geçince true yapılacak.
const ADS_ON = false;
const CG = { on: false, noAds: false, S: null };
let cgMute = false, adMute = false, adShowing = false, gpOn = false;
CG.ready = (async () => {
  try {
    const S = window.CrazyGames && window.CrazyGames.SDK;
    if (!S) return;
    await S.init();
    if (S.environment === 'disabled') return;
    CG.S = S; CG.on = true;
    const st = S.game.settings || {};
    cgMute = !!st.muteAudio;
    S.game.addSettingsChangeListener(s => { cgMute = !!(s && s.muteAudio); });
  } catch (e) { CG.on = false; }
})();
const cg = f => { if (CG.on) try { f(CG.S); } catch (e) { } };
// Oyun anı: sadece gerçekten oynanırken gameplayStart, menü / duraklatma / bölüm sonu / reklamda gameplayStop
function gameplay(on) {
  if (on === gpOn) return;
  gpOn = on;
  CG.ready.then(() => cg(S => on ? S.game.gameplayStart() : S.game.gameplayStop()));
}
function canAd() { return ADS_ON && CG.on && !CG.noAds; }
// type: 'midgame' (geçiş) ya da 'rewarded' (ödüllü). Sonuç: true = reklam bitti (ödül verilir)
function showAd(type) {
  return new Promise(res => {
    if (!canAd() || adShowing) return res(false);
    adShowing = true;
    const end = ok => {
      if (!adShowing) return;
      adShowing = false; adMute = false;
      try { if (AC && AC.state === 'suspended') AC.resume(); } catch (e) { }
      res(ok);
    };
    try {
      CG.S.ad.requestAd(type, {
        adStarted: () => { adMute = true; try { AC && AC.suspend(); } catch (e) { } },
        adFinished: () => end(true),
        adError: e => { if (e && (e.code === 'adsDisabled' || e.code === 'adblock')) CG.noAds = true; end(false); }
      });
    } catch (e) { end(false); }
  });
}

// =====================================================================
// Ses: efektler ve menü müziği kodla üretilir (Unity'deki ile aynı sesler)
// =====================================================================
let soundOn = Store.get('sound', 1) === 1;
let musicMode = Store.get('music', 1);          // 0 kapalı, 1 sakin, 2 hareketli
const MUSIC_VOLUME = 0.32;
let AC = null, unlocked = false;
function ac() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state !== 'running' && !adMute) { const p = AC.resume(); if (p && p.catch) p.catch(() => { }); }
  } catch (e) { }
  return AC;
}
// Tarayıcılar sesi ancak bir dokunuşun içinde açar. iOS sessiz düğmesi Web Audio'yu kısmasın diye "playback".
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
function unlockAudio() {
  if (adMute) return;
  const a = ac(); if (!a || unlocked) return;
  try { const b = a.createBuffer(1, 1, 22050), s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(0); unlocked = true; } catch (e) { }
}
['pointerdown', 'touchend', 'mousedown', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && !adMute) ac(); });

// Sinüs + 3. ve 5. harmonik: küçük hoparlörde daha net duyulur
const squareish = ph => Math.sin(ph) + Math.sin(ph * 3) * 0.33 + Math.sin(ph * 5) * 0.18;
function toneData(f0, f1, dur, sr) {
  const len = Math.floor(sr * dur), d = new Float32Array(len); let ph = 0;
  for (let i = 0; i < len; i++) {
    const t = i / len; ph += 2 * Math.PI * lerp(f0, f1, t) / sr;
    d[i] = squareish(ph) * (1 - t) * clamp(i / (sr * 0.004), 0, 1) * 0.38;
  }
  return d;
}
function arpData(notes, nd, sr) {
  const nl = Math.floor(sr * nd), d = new Float32Array(nl * notes.length); let ph = 0;
  notes.forEach((f, n) => {
    for (let i = 0; i < nl; i++) {
      const t = i / nl; ph += 2 * Math.PI * f / sr;
      const fade = n === notes.length - 1 ? (1 - t) : (1 - t * 0.4);
      d[n * nl + i] = squareish(ph) * fade * clamp(i / (sr * 0.004), 0, 1) * 0.34;
    }
  });
  return d;
}
const sfxBuf = {};
function buildSfx(a) {
  const sr = a.sampleRate;
  const mk = d => { const b = a.createBuffer(1, d.length, sr); b.getChannelData(0).set(d); return b; };
  sfxBuf.capture = mk(toneData(620, 1250, 0.16, sr));
  sfxBuf.fail = mk(toneData(520, 160, 0.38, sr));
  sfxBuf.win = mk(arpData([660, 830, 990, 1320], 0.11, sr));
  sfxBuf.powerup = mk(arpData([880, 1320, 1760], 0.07, sr));
  sfxBuf.catch = mk(arpData([1320, 990, 1480], 0.06, sr));
  sfxBuf.drawStart = mk(toneData(900, 1100, 0.05, sr));
  sfxBuf.click = mk(toneData(1500, 1150, 0.035, sr));   // buton tık sesi
}
function sfx(name) {
  if (!soundOn || adMute || cgMute) return;
  const a = ac(); if (!a || a.state !== 'running') return;
  if (!sfxBuf.capture) buildSfx(a);
  const s = a.createBufferSource(); s.buffer = sfxBuf[name]; if (!s.buffer) return;
  const g = a.createGain(); g.gain.value = 0.8;
  s.connect(g).connect(a.destination); s.start();
}

// --- Menü müziği: 8 ölçülük retro döngü (La minör – Fa – Do – Sol), sadece ana menüde çalar ---
function addMusicNote(buf, sr, start, dur, midi, inst, vol) {
  const s0 = Math.round(start * sr), len = Math.round(dur * sr);
  const freq = 440 * Math.pow(2, (midi - 69) / 12);
  let ph = 0, seed = (2463534242 + s0) >>> 0;
  for (let i = 0; i < len && s0 + i < buf.length; i++) {
    const t = i / sr;
    const attack = clamp(t / 0.006, 0, 1), release = clamp((len - i) / (sr * 0.015), 0, 1);
    const decay = inst === 3 ? Math.exp(-t * 90) : (inst === 0 ? 1 - 0.35 * clamp(t / dur, 0, 1) : Math.exp(-t * (inst === 1 ? 9 : 2.2)) * 0.7 + 0.3);
    ph += freq / sr; if (ph >= 1) ph -= 1;
    let w;
    if (inst === 0) w = 4 * Math.abs(ph - 0.5) - 1;
    else if (inst === 1) w = ph < 0.25 ? 1 : -0.333;
    else if (inst === 2) w = ph < 0.5 ? 1 : -1;
    else { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; w = seed / 4294967295 * 2 - 1; }
    buf[s0 + i] += w * attack * release * decay * vol;
  }
}
function createMusic(a, lively) {
  const sr = 22050, beat = 60 / (lively ? 120 : 90), bars = 8;
  const total = Math.round(sr * beat * 4 * bars), mix = new Float32Array(total);
  const bass = [45, 41, 48, 43, 45, 41, 43, 40];
  const chords = [[57, 60, 64, 69], [57, 60, 65, 69], [55, 60, 64, 67], [55, 59, 62, 67], [57, 60, 64, 69], [57, 60, 65, 69], [55, 59, 62, 67], [56, 59, 64, 68]];
  const melody = [[76, 1.5, 74, 0.5, 72, 2], [72, 1, 74, 1, 77, 2], [76, 1.5, 74, 0.5, 72, 1, 67, 1], [71, 2, 74, 2],
    [76, 1.5, 79, 0.5, 81, 2], [79, 1, 77, 1, 76, 2], [74, 1, 76, 1, 74, 1, 71, 1], [68, 2, 71, 2]];
  const arp = [0, 1, 2, 3, 2, 1];
  for (let b = 0; b < bars; b++) {
    const bs = b * 4 * beat;
    const bstep = lively ? 0.5 : 1;
    let n = 0;
    for (let t = 0; t < 3.999; t += bstep, n++) addMusicNote(mix, sr, bs + t * beat, bstep * beat * 0.9, bass[b] + ((lively && n % 2 === 1) ? 0 : 12), 0, 0.34);
    const astep = lively ? 0.25 : 0.5; n = 0;
    for (let t = 0; t < 3.999; t += astep, n++) addMusicNote(mix, sr, bs + t * beat, astep * beat * 0.95, chords[b][arp[n % arp.length]], 1, 0.09);
    let mt = 0;
    for (let i = 0; i + 1 < melody[b].length; i += 2) { const l = melody[b][i + 1]; addMusicNote(mix, sr, bs + mt * beat, l * beat * 0.92, melody[b][i], 2, 0.15); mt += l; }
    if (lively) for (let h = 0; h < 8; h++) addMusicNote(mix, sr, bs + h * 0.5 * beat, 0.05, 0, 3, h % 2 === 1 ? 0.06 : 0.035);
  }
  let lp = 0, peak = 0.0001;
  for (let i = 0; i < total; i++) { lp += (mix[i] - lp) * 0.45; mix[i] = lp; peak = Math.max(peak, Math.abs(lp)); }
  const gain = 0.85 / peak;
  for (let i = 0; i < total; i++) mix[i] *= gain;
  const buf = a.createBuffer(1, total, sr); buf.getChannelData(0).set(mix);
  return buf;
}
const musicBufs = [null, null, null];
let musicSrc = null, musicGain = null, musicPlaying = 0;
function updateMusic(dt) {
  const a = AC;
  if (!a || a.state !== 'running') return;
  const want = musicMode > 0 && state === 'menu' && !cgMute && !adMute && !document.hidden;
  if (want && musicPlaying !== musicMode) {
    stopMusic();
    if (!musicBufs[musicMode]) musicBufs[musicMode] = createMusic(a, musicMode === 2);
    musicGain = a.createGain(); musicGain.gain.value = 0;
    musicSrc = a.createBufferSource(); musicSrc.buffer = musicBufs[musicMode]; musicSrc.loop = true;
    musicSrc.connect(musicGain).connect(a.destination); musicSrc.start();
    musicPlaying = musicMode;
  }
  if (!musicGain) return;
  const v = musicGain.gain.value;
  if (want) musicGain.gain.value = Math.min(MUSIC_VOLUME, v + dt * 0.5);
  else { musicGain.gain.value = Math.max(0, v - dt * 1.2); if (musicGain.gain.value <= 0) stopMusic(); }
}
function stopMusic() {
  if (musicSrc) { try { musicSrc.stop(); } catch (e) { } musicSrc.disconnect(); }
  musicSrc = null; musicGain = null; musicPlaying = 0;
}

// =====================================================================
// Ana döngü
// =====================================================================
function update(dt) {
  time += dt;
  animateBoom(dt);
  if (banner.timer > 0) banner.timer -= dt;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  if (state === 'over' && overDelay > 0) overDelay -= dt;
  if (state === 'win' && winReveal > -1) winReveal -= dt;
  if (borderFlash > 0) { borderFlash -= dt; if (borderFlash <= 0) refreshBoard(); }
  if (state !== 'playing') return;

  if (freezeTimer > 0) freezeTimer -= dt;
  if (shrinkTimer > 0) shrinkTimer -= dt;
  if (speedTimer > 0) { speedTimer -= dt; perimeterLight += dt / 5; }

  handlePowerSpawning(dt);
  readPlayerInput();
  let stepT = MOVE_STEP * shipSpeedMul[shipSpeedLevel];
  if (speedTimer > 0) stepT *= 0.55;
  stepT = Math.max(0.004, stepT);
  moveTimer += dt;
  let steps = 0;
  while (moveTimer >= stepT && steps < MAX_STEPS_PER_FRAME && state === 'playing') {
    moveTimer -= stepT; stepPlayer(); steps++;
  }
  if (steps >= MAX_STEPS_PER_FRAME) moveTimer = Math.min(moveTimer, stepT);

  if (state !== 'playing') return;
  stepEnemies(dt);
  if (state !== 'playing') return;
  stepPatrollers(dt);
}

// =====================================================================
// Çizim
// =====================================================================
const cv = document.getElementById('oyun');
const ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
let lay = { cell: 4, bx: 0, by: 0, bw: 360, bh: 560, wide: false };
const shipSprites = SHIPS.map(buildShip);

function resize() {
  // Telefonda en fazla 2 (2,5'e göre ~%36 daha az piksel → daha akıcı, gözle fark edilmez)
  DPR = URLQ.has('dpr') ? +URLQ.get('dpr') : Math.min(window.devicePixelRatio || 1, LOWFX ? 2 : 2.5);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const wide = VW > VH * 1.0;
  let cell, bx, by, hud = 0;
  if (wide) {
    // Bilgisayar: tahta ortada ve ekran yüksekliğine sığar, bilgiler yanlarda
    cell = Math.min((VH - 28) / H, (VW * 0.56) / W);
    bx = (VW - cell * W) / 2; by = (VH - cell * H) / 2;
  } else {
    // Telefon: üstte bilgi çubuğu, altında tahta
    hud = Math.max(52, Math.min(72, VH * 0.075));
    cell = Math.min((VW - 12) / W, (VH - hud - 10) / H);
    bx = (VW - cell * W) / 2; by = hud + (VH - hud - cell * H) / 2;
  }
  lay = { cell, bx, by, bw: cell * W, bh: cell * H, wide, hud };
  makeStars();
}
window.addEventListener('resize', resize);

// Izgara (x, y) → ekran (hücrenin ortası)
const sx = gx => lay.bx + (gx + 0.5) * lay.cell;
const sy = gy => lay.by + (H - 1 - gy + 0.5) * lay.cell;

// ---------- Yıldızlı arka plan ----------
let stars = [];
function makeStars() {
  stars = [];
  for (let i = 0; i < 110; i++)
    stars.push({ x: Math.random() * VW, y: Math.random() * VH, r: rand(0.5, 1.7), sp: rand(4, 14), ph: rand(0, 6.28) });
}
function drawSpace(dt) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#070b1f'); g.addColorStop(1, '#0d0620');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  for (const s of stars) {
    s.y += s.sp * dt; if (s.y > VH) { s.y = 0; s.x = Math.random() * VW; }
    ctx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2 + s.ph));
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
function text(str, x, y, size, color, align = 'center', glow = 0, weight = 'bold') {
  ctx.font = weight + ' ' + Math.round(size) + 'px ' + FONT;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow * GLOW; }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
  ctx.shadowBlur = 0;
}
// Satır kaydırarak yaz, kullanılan yüksekliği döndür
function wrapText(str, x, y, maxW, size, color, align = 'center') {
  ctx.font = 'bold ' + Math.round(size) + 'px ' + FONT;
  const words = str.split(' '); const lines = []; let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(l, x, y + i * size * 1.25, size, color, align));
  return lines.length * size * 1.25;
}

// ---------- Butonlar (her karede yeniden kaydedilir) ----------
let buttons = [];
let primaryAction = null;
// Basılan buton kısa bir an parlar (telefonda "bastım mı?" hissi olmasın)
let pressedBtn = null;
const PRESS_FLASH = 0.18;
function button(label, x, y, w, h, color, cb, filled = false, primary = false) {
  buttons.push({ x, y, w, h, cb });
  if (primary) primaryAction = cb;
  const pk = pressedBtn && pressedBtn.x === x && pressedBtn.y === y && pressedBtn.w === w ? 1 - (performance.now() - pressedBtn.at) / 1000 / PRESS_FLASH : 0;
  ctx.save();
  rr(x, y, w, h, h * 0.28);
  ctx.fillStyle = filled ? color : 'rgba(8,10,30,0.85)'; ctx.fill();
  if (pk > 0) { ctx.globalAlpha = pk * 0.55; ctx.fillStyle = filled ? '#ffffff' : color; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.shadowColor = color; ctx.shadowBlur = 14 * GLOW;
  ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke();
  ctx.restore();
  text(label, x + w / 2, y + h / 2 + 1, Math.min(h * 0.42, w * 0.11), filled ? '#06101c' : color, 'center', filled ? 0 : 6);
}

function drawBoard(alpha = 1) {
  const { bx, by, bw, bh } = lay;
  // Bölüm resmi (tahtaya gerilerek, Android gibi)
  const img = imageCache[imageIndex(level)];
  if (img && img.complete && img.naturalWidth) ctx.drawImage(img, bx, by, bw, bh);
  else { ctx.fillStyle = '#141a3a'; ctx.fillRect(bx, by, bw, bh); }
  if (boardDirty) { boardCtx.putImageData(boardImg, 0, 0); boardDirty = false; }
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  ctx.drawImage(boardCv, bx, by, bw, bh);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  if (alpha < 1) { // kenar çizgisi resmin etrafında kalsın
    ctx.save(); ctx.strokeStyle = '#00e6ff'; ctx.lineWidth = lay.cell; ctx.strokeRect(bx + lay.cell / 2, by + lay.cell / 2, bw - lay.cell, bh - lay.cell); ctx.restore();
  }
}

function drawSprite(img, cx, cy, sizeCells, rotDeg, sxMul = 1, syMul = 1) {
  const s = sizeCells * lay.cell;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rotDeg * Math.PI / 180); ctx.scale(sxMul, syMul);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, -s / 2, -s / 2, s, s);
  ctx.restore();
}

const FREEZE_FILTER = 'grayscale(1) sepia(1) hue-rotate(160deg) saturate(2.5) brightness(1.15)'; // buz mavisi
function drawEnemies() {
  const sizeScale = shrinkTimer > 0 ? 0.6 : 1;
  for (const e of enemies) {
    const wob = Math.sin(time * 12 + e.wobble) * 8;
    const rot = -(-e.vx * 12 + wob * 0.6); // Unity saat yönü tersi → canvas saat yönü
    const pulse = (1 + Math.sin(time * 8 + e.wobble) * 0.06) * sizeScale * e.sizeMul;
    const sq = 1 + Math.sin(time * 6 + e.wobble) * 0.05;
    if (freezeTimer > 0) ctx.filter = FREEZE_FILTER;
    drawSprite(alienSprite(e.kind, e.variant), sx(e.x), sy(e.y), alienWorldCells(e.kind) * pulse, rot, 1, sq);
    ctx.filter = 'none';
  }
}

// Güç kutusu (~8 hücre) ve hız gücünde kenarda dönen ışık
function drawPowers() {
  const c = lay.cell;
  if (activePower) {
    const col = POWER_COLORS[activePower];
    const cx = sx(powerPos[0]), cy = sy(powerPos[1]) + Math.sin(time * 3) * c * 0.6;
    const r = 4 * c * (1 + Math.sin(time * 5) * 0.06);
    ctx.save();
    ctx.shadowColor = col; ctx.shadowBlur = r * 1.2 * GLOW;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, 6.283); ctx.stroke();
    ctx.restore();
    drawPowerIcon(activePower, cx, cy, r * 0.55);
  }
  if (speedTimer > 0) {
    const p = perimeterPoint(perimeterLight % 1);
    ctx.save(); ctx.shadowColor = '#ff5a0d'; ctx.shadowBlur = 16 * GLOW;
    ctx.fillStyle = '#ff5a0d'; ctx.beginPath(); ctx.arc(sx(p[0]), sy(p[1]), 2.2 * c, 0, 6.283); ctx.fill();
    ctx.restore();
  }
}

// Güçlerin küçük simgeleri (yazı karakterine güvenmeden çizilir)
function drawPowerIcon(kind, cx, cy, r) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.strokeStyle = '#0a0f24'; ctx.fillStyle = '#0a0f24'; ctx.lineWidth = Math.max(1.5, r * 0.22); ctx.lineCap = 'round';
  if (kind === 'freeze') {          // kar tanesi
    for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke(); }
  } else if (kind === 'speed') {    // şimşek
    ctx.beginPath(); ctx.moveTo(r * 0.25, -r); ctx.lineTo(-r * 0.45, r * 0.1); ctx.lineTo(0, r * 0.1); ctx.lineTo(-r * 0.25, r);
    ctx.lineTo(r * 0.45, -r * 0.1); ctx.lineTo(0, -r * 0.1); ctx.closePath(); ctx.fill();
  } else if (kind === 'shield') {   // kalkan
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, -r * 0.6); ctx.lineTo(r * 0.7, r * 0.2); ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, r * 0.2); ctx.lineTo(-r * 0.8, -r * 0.6); ctx.closePath(); ctx.fill();
  } else {                          // küçültme: içe bakan oklar
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(r, r); ctx.lineTo(r * 0.3, r * 0.3); ctx.moveTo(r * 0.3, r * 0.75); ctx.lineTo(r * 0.3, r * 0.3); ctx.lineTo(r * 0.75, r * 0.3); ctx.stroke();
    }
  }
  ctx.restore();
}

// Aktif güçler ve kalan süreleri
function activeEffects() {
  const a = [];
  if (shieldActive) a.push([L('KALKAN', 'SHIELD'), POWER_COLORS.shield]);
  if (freezeTimer > 0) a.push([L('DONDURMA ', 'FREEZE ') + Math.ceil(freezeTimer) + 's', POWER_COLORS.freeze]);
  if (speedTimer > 0) a.push([L('HIZ ', 'SPEED ') + Math.ceil(speedTimer) + 's', POWER_COLORS.speed]);
  if (shrinkTimer > 0) a.push([L('KÜÇÜLTME ', 'SHRINK ') + Math.ceil(shrinkTimer) + 's', POWER_COLORS.shrink]);
  return a;
}

function drawPatrollers() {
  const sizeScale = shrinkTimer > 0 ? 0.6 : 1;
  for (const p of patrollers) {
    const r = 4 * lay.cell * (1 + Math.sin(time * 10) * 0.08) * sizeScale;
    ctx.save();
    ctx.translate(sx(p.x), sy(p.y)); ctx.rotate(-time * 240 * Math.PI / 180);
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath();
    ctx.fillStyle = freezeTimer > 0 ? '#73d9ff' : '#ff8c1a'; ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.18); ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }
}

function drawPlayer() {
  const cx = sx(px), cy = sy(py), c = lay.cell;
  // Yanıp sönen sarı halka (resmin üstünde gemi kaybolmasın)
  const s = Math.sin(time * 6);
  const R = 6.25 * c * (1 + s * 0.08);
  ctx.save();
  ctx.globalAlpha *= 0.75 + s * 0.25;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.7);
  g.addColorStop(0, 'rgba(255,230,40,0.20)'); g.addColorStop(1, 'rgba(255,230,40,0.04)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 0.7, 0, 6.283); ctx.fill();
  ctx.lineWidth = R * 0.07; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.735, 0, 6.283); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.945, 0, 6.283); ctx.stroke();
  ctx.lineWidth = R * 0.14; ctx.strokeStyle = '#ffe626';
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.84, 0, 6.283); ctx.stroke();
  ctx.restore();
  // Gemi: Unity açısı atan2(y,x)-90 (saat yönü tersi) → canvas'ta eksi
  const ang = -(Math.atan2(facing[1], facing[0]) * 180 / Math.PI - 90);
  if (shieldActive) ctx.filter = 'sepia(1) hue-rotate(70deg) saturate(3)';
  drawSprite(shipSprites[selectedShip], cx, cy, 7.8, ang);
  ctx.filter = 'none';
}

function drawEffects() {
  const c = lay.cell;
  for (const p of particles) {
    ctx.globalAlpha = p.life / p.max;
    ctx.fillStyle = `rgb(${p.col[0]},${p.col[1]},${p.col[2]})`;
    const s = 1.6 * c;
    ctx.fillRect(sx(p.x) - s / 2, sy(p.y) - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  if (boom.timer > 0) {
    const t = 1 - clamp(boom.timer / BOOM_DURATION, 0, 1);
    const ft = clamp(t / 0.45, 0, 1);
    const R = lerp(0.8, 3.2, ft) * 8 * c;
    const a = lerp(1, 0, ft);
    const g = ctx.createRadialGradient(sx(boom.x), sy(boom.y), 0, sx(boom.x), sy(boom.y), R);
    g.addColorStop(0, `rgba(255,${Math.round(lerp(255, 115, ft))},${Math.round(lerp(217, 25, ft))},${a})`);
    g.addColorStop(1, 'rgba(255,115,25,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx(boom.x), sy(boom.y), R, 0, 6.283); ctx.fill();
    for (const s of boom.sparks) {
      const col = t < 0.4 ? mixRgb([255, 242, 128], [255, 140, 25], t / 0.4) : mixRgb([255, 140, 25], [230, 25, 25], (t - 0.4) / 0.6);
      ctx.globalAlpha = 1 - t * t;
      ctx.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
      const r = s.size * (1 - t * 0.8) * c / 2;
      ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBanner() {
  if (banner.timer <= 0) return;
  const a = clamp(banner.timer / 0.3, 0, 1) * clamp((banner.dur - banner.timer) / 0.12 + 0.2, 0, 1);
  const cx = lay.bx + lay.bw / 2, cy = lay.by + lay.bh * 0.34;
  const size = Math.min(lay.bw * 0.11, 46);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = 'bold ' + Math.round(size) + 'px ' + FONT;
  const tw = Math.max(ctx.measureText(banner.text).width, banner.sub ? lay.bw * 0.7 : 0);
  const subH = banner.sub ? size * 0.42 * 1.25 * 2.2 : 0;
  rr(cx - tw / 2 - 18, cy - size * 0.8, tw + 36, size * 1.6 + subH, 14);
  ctx.fillStyle = 'rgba(5,8,25,0.72)'; ctx.fill();
  text(banner.text, cx, cy, size, '#ffe14a', 'center', 14);
  if (banner.sub) wrapText(banner.sub, cx, cy + size * 0.95, lay.bw * 0.78, size * 0.42, '#ffffff');
  ctx.restore();
}

function hearts(n) { return '♥'.repeat(Math.max(0, n)); }
function levelLabel() {
  const w = worldOf(level);
  return w >= 3 ? L('SONSUZ', 'ENDLESS') + ' · ' + level : L('DÜNYA ', 'WORLD ') + (w + 1) + ' · ' + L('BÖLÜM ', 'LEVEL ') + level;
}

function drawHud() {
  const pct = Math.min(100, capturedPercent);
  if (lay.wide) {
    // Sol panel: bölüm, puan, rekor. Sağ panel: alan, can, kontroller.
    const lw = lay.bx - 24, lx = 12 + lw / 2;
    const rx = lay.bx + lay.bw + 12 + lw / 2;
    const fs = clamp(lw * 0.075, 12, 22);
    if (lw > 120) {
      text('ASTRO', lx, VH * 0.12, fs * 1.6, '#3ee8ff', 'center', 14);
      text('SLICE', lx, VH * 0.12 + fs * 1.7, fs * 1.6, '#ff5ad1', 'center', 14);
      text(levelLabel(), lx, VH * 0.36, fs, '#ffffff');
      text(L('PUAN', 'SCORE'), lx, VH * 0.48, fs * 0.8, '#8fa3d9');
      text(score.toLocaleString(), lx, VH * 0.48 + fs * 1.3, fs * 1.5, '#ffe14a', 'center', 8);
      text(L('REKOR', 'BEST'), lx, VH * 0.66, fs * 0.8, '#8fa3d9');
      text(Math.max(highScore, score).toLocaleString(), lx, VH * 0.66 + fs * 1.2, fs * 1.1, '#ffffff');

      text(L('ALAN', 'AREA'), rx, VH * 0.12, fs * 0.8, '#8fa3d9');
      text(pct.toFixed(1) + '%', rx, VH * 0.12 + fs * 1.4, fs * 1.7, pct >= TARGET ? '#4be05a' : '#3ee8ff', 'center', 10);
      bar(rx - lw * 0.38, VH * 0.12 + fs * 2.8, lw * 0.76, fs * 0.55, pct);
      text(L('HEDEF ', 'GOAL ') + TARGET + '%', rx, VH * 0.12 + fs * 4, fs * 0.75, '#8fa3d9');
      text(L('CAN', 'LIVES'), rx, VH * 0.48, fs * 0.8, '#8fa3d9');
      text(hearts(lives), rx, VH * 0.48 + fs * 1.3, fs * 1.5, '#ff4f7a', 'center', 8);
      activeEffects().forEach((ef, i) => text(ef[0], rx, VH * 0.6 + i * fs * 1.1, fs * 0.85, ef[1], 'center', 6));
      wrapText(L('Ok tuşları / WASD ya da fareyle sürükle', 'Arrow keys / WASD or drag with the mouse'), rx, VH * 0.7, lw * 0.85, fs * 0.72, '#8fa3d9');
      wrapText(L('P: duraklat', 'P: pause'), rx, VH * 0.84, lw * 0.85, fs * 0.72, '#8fa3d9');
    } else {
      text(Math.floor(pct) + '%', lay.bx + 40, 20, 18, '#3ee8ff', 'center', 8);
    }
    pauseButton(VW - 52, 10, 42);
  } else {
    // Bilgi çubuğu tahtanın hemen üstünde
    const hh = lay.hud, top = lay.by - hh - 4, fs = clamp(hh * 0.3, 12, 19);
    const y1 = top + hh * 0.32, y2 = top + hh * 0.74;
    const ps = Math.min(hh * 0.72, 44), right = VW - ps - 10;
    text(levelLabel(), 12, y1, fs * 0.8, '#ffffff', 'left');
    text(hearts(lives), 12, y2, fs * 1.05, '#ff4f7a', 'left', 6);
    text(score.toLocaleString(), right - 10, y1, fs * 1.1, '#ffe14a', 'right', 6);
    const bw = Math.min(VW * 0.3, 150), bx0 = right - 10 - bw;
    bar(bx0, y2 - fs * 0.25, bw, fs * 0.5, pct);
    text(pct.toFixed(0) + '%', bx0 - 6, y2, fs * 0.8, pct >= TARGET ? '#4be05a' : '#3ee8ff', 'right');
    pauseButton(right, top + (hh - ps) / 2, ps);
    // Aktif güçler tahtanın üst kenarında
    const efs = activeEffects();
    if (efs.length) {
      ctx.font = 'bold ' + Math.round(fs * 0.75) + 'px ' + FONT;
      const parts = efs.map(e => e[0]), gap = 14;
      let total = parts.reduce((s, p) => s + ctx.measureText(p).width, 0) + gap * (parts.length - 1);
      let x = VW / 2 - total / 2;
      efs.forEach(e => { const w = ctx.measureText(e[0]).width; text(e[0], x, lay.by + fs, fs * 0.75, e[1], 'left', 6); x += w + gap; });
    }
  }
}

function bar(x, y, w, h, pct) {
  rr(x, y, w, h, h / 2); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
  const fw = w * clamp(pct / 100, 0, 1);
  if (fw > 2) { rr(x, y, fw, h, h / 2); ctx.fillStyle = pct >= TARGET ? '#4be05a' : '#3ee8ff'; ctx.fill(); }
  const tx = x + w * TARGET / 100;
  ctx.fillStyle = '#ffe14a'; ctx.fillRect(tx - 1, y - 3, 2, h + 6);
}

function pauseButton(x, y, s) {
  if (state !== 'playing') return;
  buttons.push({ x, y, w: s, h: s, cb: pauseGame });
  rr(x, y, s, s, s * 0.25); ctx.fillStyle = 'rgba(8,10,30,0.7)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#3ee8ff'; ctx.stroke();
  ctx.fillStyle = '#3ee8ff';
  ctx.fillRect(x + s * 0.33, y + s * 0.28, s * 0.12, s * 0.44);
  ctx.fillRect(x + s * 0.55, y + s * 0.28, s * 0.12, s * 0.44);
}

function panel(w, h) {
  const x = (VW - w) / 2, y = (VH - h) / 2;
  rr(x, y, w, h, 18);
  ctx.fillStyle = 'rgba(8,10,30,0.92)'; ctx.fill();
  ctx.save(); ctx.shadowColor = '#3ee8ff'; ctx.shadowBlur = 18 * GLOW; ctx.lineWidth = 2; ctx.strokeStyle = '#3ee8ff'; ctx.stroke(); ctx.restore();
  return { x, y, w, h };
}

function dim() { ctx.fillStyle = 'rgba(2,3,10,0.6)'; ctx.fillRect(0, 0, VW, VH); }

// =====================================================================
// Menü ekranları: neon ana menü, ayarlar, galeri, hangar
// =====================================================================
let screen = null;           // null | 'settings' | 'gallery' | 'hangar'
let galleryPage = 0, galleryView = -1;
const C_CYAN = '#3ee8ff', C_PINK = '#ff5ad1', C_GREEN = '#4be05a', C_DIM = '#8fa3d9', C_EXIT = '#9a7fd1';

function goMenu() { state = 'menu'; screen = null; }
function closeScreen() {
  if (screen === 'gallery' && galleryView >= 0) { galleryView = -1; return; }
  screen = null;
  if (state === 'paused') resumeGame();
}

// Sağ altta soluk mor gezegen
function drawPlanet() {
  const r = Math.min(VW, VH) * 0.34, cx = VW - r * 0.35, cy = VH - r * 0.25;
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, 'rgba(150,80,220,0.32)'); g.addColorStop(1, 'rgba(60,20,110,0.10)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.35); ctx.scale(1, 0.25);
  ctx.strokeStyle = 'rgba(255,120,220,0.18)'; ctx.lineWidth = r * 0.12;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, 6.283); ctx.stroke(); ctx.restore();
}

function drawMenu() {
  drawPlanet();
  if (screen) { drawScreen(); return; }
  const cx = VW / 2;
  const wide = VW > VH;
  const s = Math.min(VW / 7.5, VH / (wide ? 7.5 : 9), 86);
  const top = VH * (wide ? 0.06 : 0.09);
  // Başlık: ASTRO camgöbeği, SLICE pembe; ışıklı ve nabız gibi
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
  text('ASTRO', cx, top + s * 0.6, s, C_CYAN, 'center', 12 + 16 * pulse);
  text('SLICE', cx, top + s * 1.6, s, C_PINK, 'center', 12 + 16 * (1 - pulse));
  let y = top + s * 2.35;
  text(L('EN YÜKSEK SKOR: ', 'HIGH SCORE: ') + highScore.toLocaleString(), cx, y, clamp(s * 0.24, 13, 19), '#ffe14a', 'center', 6);

  const bw = Math.min(VW * 0.74, 340), bh = clamp(VH * (wide ? 0.085 : 0.065), 40, 60);
  const step = bh * 1.25, bx = cx - bw / 2;
  y += bh * 0.75;
  button(L('OYNA ▶', 'PLAY ▶'), bx, y, bw, bh, C_CYAN, startNewGame, true, true);
  y += step;
  const half = (bw - 10) / 2;
  button(L('GALERİ ', 'GALLERY ') + unlockedImageCount() + '/' + IMAGE_COUNT, bx, y, half, bh, C_CYAN, () => { screen = 'gallery'; galleryPage = 0; galleryView = -1; });
  button(L('GEMİLER ', 'SHIPS ') + unlockedShipCount() + '/' + SHIPS.length, bx + half + 10, y, half, bh, C_CYAN, () => { screen = 'hangar'; hangarMsg = ''; });
  y += step;
  button(L('AYARLAR', 'SETTINGS'), bx, y, bw, bh, C_PINK, () => { screen = 'settings'; });
  y += step;
  const hint = TOUCH
    ? L('Ekranda parmağını sürükle. Basılıyken gider, bırakınca durur.', 'Drag your finger on the screen. Moves while held, stops when released.')
    : L('Ok tuşları / WASD ya da sürükle. Basılıyken gider, bırakınca durur.', 'Arrow keys / WASD or drag. Moves while held, stops when released.');
  if (y + 30 < VH) wrapText(hint, cx, Math.min(VH - 24, y + 14), Math.min(VW * 0.9, 460), 13, C_DIM);

  // Hareketli süs: gemi kare çizerek döner, ortada Boss; yanlarda uzaylılar
  if (wide) {
    const side = (VW - bw) / 2, s2 = Math.min(side * 0.55, VH * 0.38);
    if (s2 >= 90) {
      drawMenuDemo({ x: side / 2 - s2 / 2, y: VH * 0.55 - s2 / 2, w: s2, h: s2 });
      drawMenuAliens(VW - side / 2, VH * 0.55, s2);
    }
  } else {
    const top2 = y + 60, avail = VH - 30 - top2, s2 = Math.min(VW * 0.5, avail * 0.75);
    if (s2 >= 90) drawMenuDemo({ x: cx - s2 / 2, y: top2 + (avail - s2) / 2, w: s2, h: s2 });
  }
}

const TOUCH = window.matchMedia && matchMedia('(pointer: coarse)').matches;
function drawSpritePx(img, cx, cy, size, rot = 0, sq = 1) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(1, sq);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(img, -size / 2, -size / 2, size, size);
  ctx.restore();
}
// Dikdörtgenin çevresinde u (0–1) noktası ve yönü, sol üstten saat yönünde
function rectPoint(r, u) {
  let d = ((u % 1) + 1) % 1 * 2 * (r.w + r.h);
  if (d < r.w) return [r.x + d, r.y, 1, 0];
  d -= r.w; if (d < r.h) return [r.x + r.w, r.y + d, 0, 1];
  d -= r.h; if (d < r.w) return [r.x + r.w - d, r.y + r.h, -1, 0];
  d -= r.w; return [r.x, r.y + r.h - d, 0, -1];
}
function drawMenuDemo(r) {
  // Hız: tur başına ~5,5 sn. Telefonda takılmasın diye shadowBlur yok (çok pahalı); parıltı = altta kalın yarı saydam çizgi.
  const sz = Math.min(r.w, r.h), u = time * 0.18, tc = trailColor;
  ctx.save();
  ctx.lineCap = 'round';
  const N = 24, span = 0.5, lw = Math.max(2, sz * 0.025);
  for (let i = 0; i < N; i++) {
    const a = rectPoint(r, u - span * (i + 1) / N), b = rectPoint(r, u - span * i / N), al = 1 - i / N;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.lineWidth = lw * 3; ctx.strokeStyle = `rgba(${tc[0]},${tc[1]},${tc[2]},${al * 0.18})`; ctx.stroke();
    ctx.lineWidth = lw; ctx.strokeStyle = `rgba(${tc[0]},${tc[1]},${tc[2]},${al * 0.9})`; ctx.stroke();
  }
  ctx.restore();
  const bob = Math.sin(time * 2.4) * sz * 0.05;
  drawSpritePx(alienSprite(KIND.Boss, 0), r.x + r.w / 2, r.y + r.h / 2 + bob, sz * 0.36, Math.sin(time * 3) * 0.12, 1 + Math.sin(time * 6) * 0.05);
  const p = rectPoint(r, u);
  drawSpritePx(shipSprites[selectedShip], p[0], p[1], sz * 0.22, Math.atan2(p[3], p[2]) + Math.PI / 2);
}
function drawMenuAliens(cx, cy, s) {
  const list = [[KIND.Wanderer, 1, -0.28, -0.25], [KIND.Jumper, 0, 0.26, -0.05], [KIND.Dasher, 0, -0.12, 0.3]];
  list.forEach(([k, v, ox, oy], i) => {
    const t = time + i * 1.7;
    drawSpritePx(alienSprite(k, v), cx + ox * s + Math.sin(t * 0.9) * s * 0.06, cy + oy * s + Math.sin(t * 2.2) * s * 0.05,
      s * 0.3, Math.sin(t * 3) * 0.15, 1 + Math.sin(t * 6) * 0.05);
  });
}

// Kart: başlıklı panel. Geri döndürür: {x, y, w, h}
function card(w, h, title, sub) {
  const p = panel(Math.min(w, VW - 16), Math.min(h, VH - 16));
  text(title, VW / 2, p.y + 34, clamp(p.w * 0.06, 18, 28), C_CYAN, 'center', 10);
  p.top = p.y + 62;
  if (sub) p.top = p.y + 64 + wrapText(sub, VW / 2, p.y + 64, p.w - 28, clamp(p.w * 0.032, 11, 15), C_DIM) - 4;
  return p;
}

function drawScreen() {
  if (screen === 'settings') drawSettings();
  else if (screen === 'gallery') drawGallery();
  else if (screen === 'hangar') drawHangar();
}

function drawSettings() {
  const paused = state === 'paused';
  const rows = 5, bh = clamp(VH * 0.07, 34, 50), step = bh * 1.18;
  const h = 70 + rows * step + (paused ? step * 2 : step) + 20;
  const p = card(420, h, paused ? L('DURAKLATILDI', 'PAUSED') : L('AYARLAR', 'SETTINGS'));
  const bw = p.w * 0.84, bx = VW / 2 - bw / 2;
  let y = p.y + 62;
  const f = bh * 0.9;
  button(L('SES: ', 'SOUND: ') + (soundOn ? L('AÇIK', 'ON') : L('KAPALI', 'OFF')), bx, y, bw, f, soundOn ? C_GREEN : C_DIM, () => {
    soundOn = !soundOn; Store.set('sound', soundOn ? 1 : 0); sfx('powerup');
  }); y += step;
  const mus = [L('KAPALI', 'OFF'), L('SAKİN', 'CALM'), L('HAREKETLİ', 'LIVELY')];
  button(L('MENÜ MÜZİĞİ: ', 'MENU MUSIC: ') + mus[musicMode], bx, y, bw, f, musicMode > 0 ? C_GREEN : C_DIM, () => {
    musicMode = (musicMode + 1) % 3; Store.set('music', musicMode);
  }); y += step;
  const spd = [L('YAVAŞ', 'SLOW'), 'NORMAL', L('HIZLI', 'FAST'), 'TURBO'];
  button(L('GEMİ HIZI: ', 'SHIP SPEED: ') + spd[shipSpeedLevel], bx, y, bw, f, C_CYAN, () => {
    shipSpeedLevel = (shipSpeedLevel + 1) % 4; Store.set('shipSpeed', shipSpeedLevel);
  }); y += step;
  const dif = [L('KOLAY', 'EASY'), 'NORMAL', L('ZOR', 'HARD'), L('ÇOK ZOR', 'VERY HARD')];
  button(L('ZORLUK: ', 'DIFFICULTY: ') + dif[enemySpeedLevel] + '  (' + L('PUAN', 'SCORE') + ' ×' + diffScoreMul[enemySpeedLevel] + ')', bx, y, bw, f, C_CYAN, () => {
    enemySpeedLevel = (enemySpeedLevel + 1) % 4; Store.set('difficulty', enemySpeedLevel);
  }); y += step;
  // Dil butonu kendi dilinde yazar: iki dilde de anlaşılsın
  button(langEn ? 'LANGUAGE: ENGLISH' : 'DİL: TÜRKÇE', bx, y, bw, f, C_CYAN, () => {
    langEn = !langEn; Store.set('lang', langEn ? 1 : 0);
  }); y += step + 6;
  if (paused) {
    button(L('DEVAM ET ▶', 'CONTINUE ▶'), bx, y, bw, bh, C_CYAN, resumeGame, true, true); y += step;
    button(L('ANA MENÜ', 'MAIN MENU'), bx, y, bw, f, C_PINK, goMenu);
  } else {
    button(L('GERİ DÖN', 'BACK'), bx, y, bw, bh, C_CYAN, closeScreen, true, true);
  }
}

function drawGallery() {
  // Tam ekran resim: tıklayınca kapanır
  if (galleryView >= 0) {
    ctx.fillStyle = 'rgba(2,3,10,0.85)'; ctx.fillRect(0, 0, VW, VH);
    const img = loadImage(galleryView);
    const mh = VH * 0.84, mw = VW * 0.92;
    if (img.complete && img.naturalWidth) {
      const sc = Math.min(mw / img.naturalWidth, mh / img.naturalHeight);
      const w = img.naturalWidth * sc, h = img.naturalHeight * sc;
      ctx.drawImage(img, (VW - w) / 2, VH * 0.04 + (mh - h) / 2, w, h);
    }
    const st = imgStars(galleryView);
    text('★'.repeat(st) + '☆'.repeat(3 - st) + '   ' + L('(tıkla: kapat)', '(click: close)'), VW / 2, VH * 0.94, 16, '#ffe14a');
    buttons.push({ x: 0, y: 0, w: VW, h: VH, cb: () => { galleryView = -1; } });
    primaryAction = () => { galleryView = -1; };
    return;
  }
  const wide = VW > VH;
  const cols = wide ? 5 : 2, rows = wide ? 2 : 3, per = cols * rows;
  const pages = Math.ceil(IMAGE_COUNT / per);
  galleryPage = clamp(galleryPage, 0, pages - 1);
  const p = card(wide ? 900 : 440, VH, L('RESİM GALERİSİ  ', 'PICTURE GALLERY  ') + unlockedImageCount() + '/' + IMAGE_COUNT,
    L('Bitirdiğin bölümün resmi buraya eklenir  ·  ★ %80  ★★ %90  ★★★ %95', 'Finish a level to add its picture  ·  ★ 80%  ★★ 90%  ★★★ 95%'));
  const gx = p.x + 16, gy = p.top + 4, gw = p.w - 32, gh = p.y + p.h - 120 - gy;
  const cw = gw / cols, ch = gh / rows;
  // Resim oranı ~0.67 (dikey): kutuya sığdır
  const ih = Math.min(ch - 24, (cw - 10) / 0.67), iw = ih * 0.67;
  for (let k = 0; k < per; k++) {
    const idx = galleryPage * per + k; if (idx >= IMAGE_COUNT) break;
    const c = k % cols, r = Math.floor(k / cols);
    const x = gx + c * cw + (cw - iw) / 2, y = gy + r * ch + 4;
    const st = imgStars(idx);
    rr(x, y, iw, ih, 8);
    if (st > 0) {
      const img = loadImage(idx);
      ctx.save(); ctx.clip();
      if (img.complete && img.naturalWidth) ctx.drawImage(img, x, y, iw, ih); else { ctx.fillStyle = '#141a3a'; ctx.fill(); }
      ctx.restore();
      rr(x, y, iw, ih, 8); ctx.lineWidth = 2; ctx.strokeStyle = C_CYAN; ctx.stroke();
      text('★'.repeat(st) + '☆'.repeat(3 - st), x + iw / 2, y + ih + 11, 14, '#ffe14a');
      buttons.push({ x, y, w: iw, h: ih, cb: () => { galleryView = idx; } });
    } else {
      ctx.fillStyle = 'rgba(20,26,58,0.9)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(143,163,217,0.4)'; ctx.stroke();
      text(L('KİLİTLİ', 'LOCKED'), x + iw / 2, y + ih * 0.42, clamp(iw * 0.13, 10, 15), C_DIM);
      wrapText(L((idx + 1) + '. bölümü bitir', 'Finish level ' + (idx + 1)), x + iw / 2, y + ih * 0.58, iw * 0.9, clamp(iw * 0.1, 9, 13), C_DIM);
      text(L('RESİM ', 'PICTURE ') + (idx + 1), x + iw / 2, y + ih + 11, 12, C_DIM);
    }
  }
  const by = p.y + p.h - 112;
  if (pages > 1) {
    const pw = 64, ph = 38;
    button('◀', VW / 2 - pw - 60, by, pw, ph, C_CYAN, () => { galleryPage = Math.max(0, galleryPage - 1); });
    text((galleryPage + 1) + '/' + pages, VW / 2, by + ph / 2, 16, '#ffffff');
    button('▶', VW / 2 + 60, by, pw, ph, C_CYAN, () => { galleryPage = Math.min(pages - 1, galleryPage + 1); });
  }
  const bw = Math.min(p.w * 0.6, 280);
  button(L('GERİ DÖN', 'BACK'), VW / 2 - bw / 2, p.y + p.h - 64, bw, 48, C_CYAN, closeScreen, true, true);
}

function drawHangar() {
  const wide = VW > VH;
  const cols = wide ? 5 : 2, rows = wide ? 2 : 5;
  const p = card(wide ? 960 : 460, VH, L('GEMİLER  ', 'SHIPS  ') + unlockedShipCount() + '/' + SHIPS.length,
    L('Gemiler güç vermez, iz rengi farklıdır', 'Ships give no power, each has its own trail'));
  const gx = p.x + 12, gy = p.top + 4, gw = p.w - 24, gh = p.y + p.h - 104 - gy;
  const cw = gw / cols, ch = gh / rows;
  for (let i = 0; i < SHIPS.length; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    const x = gx + c * cw + 4, y = gy + r * ch + 4, w = cw - 8, h = ch - 8;
    const un = shipUnlocked(i), sel = i === selectedShip;
    rr(x, y, w, h, 10);
    ctx.fillStyle = sel ? 'rgba(75,224,90,0.18)' : 'rgba(20,26,58,0.85)'; ctx.fill();
    ctx.lineWidth = sel ? 2.5 : 1.5; ctx.strokeStyle = sel ? C_GREEN : 'rgba(143,163,217,0.35)'; ctx.stroke();
    const horiz = w > h * 1.15;
    const icon = horiz ? Math.min(h * 0.62, w * 0.32) : Math.min(w * 0.42, h * 0.38);
    const ix = horiz ? x + w * 0.05 : x + (w - icon) / 2;
    const iy = horiz ? y + (h - icon) * 0.3 : y + h * 0.06;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (!un) ctx.filter = 'brightness(0.3) saturate(0.3)';
    ctx.drawImage(shipSprites[i], ix, iy, icon, icon);
    ctx.restore();
    // İz rengi şeridi
    const sy0 = iy + icon + Math.max(3, h * 0.04), sh = Math.max(3, h * 0.05);
    const tr = SHIPS[i].trail;
    if (tr === null) RAINBOW.forEach((col, k) => {
      ctx.fillStyle = un ? `rgb(${col[0]},${col[1]},${col[2]})` : '#3a3f55';
      ctx.fillRect(ix + k * icon / RAINBOW.length, sy0, icon / RAINBOW.length + 0.5, sh);
    });
    else { ctx.fillStyle = un ? tr : '#3a3f55'; ctx.fillRect(ix, sy0, icon, sh); }
    const fs = clamp(Math.min(w, h * 1.6) * 0.085, 10, 15);
    if (horiz) {
      const tx = ix + icon + w * 0.05, tw = x + w - tx - 6;
      wrapText(shipName(i), tx, y + h * 0.26, tw, fs, '#ffffff', 'left');
      wrapText(shipStatusText(i), tx, y + h * 0.6, tw, fs * 0.82, sel ? C_GREEN : '#bfd3ff', 'left');
    } else {
      wrapText(shipName(i), x + w / 2, sy0 + sh + fs * 1.1, w * 0.92, fs, '#ffffff');
      wrapText(shipStatusText(i), x + w / 2, y + h - fs * 2.2, w * 0.92, fs * 0.82, sel ? C_GREEN : '#bfd3ff');
    }
    buttons.push({ x, y, w, h, cb: () => onHangarShip(i) });
  }
  if (hangarMsg) text(hangarMsg, VW / 2, p.y + p.h - 84, 15, '#ffe14a', 'center', 6);
  const bw = Math.min(p.w * 0.6, 280);
  button(L('GERİ DÖN', 'BACK'), VW / 2 - bw / 2, p.y + p.h - 64, bw, 48, C_CYAN, closeScreen, true, true);
}

function drawPause() {
  dim();
  drawSettings();
}

function drawWin() {
  // Önce resmin tamamı açılır (oyuncu ödülünü görsün), sonra kart gelir. Tıklayınca beklemeden geçer.
  if (winReveal > 0) { primaryAction = () => { winReveal = 0; }; return; }
  const cardA = clamp(-winReveal / 0.25, 0, 1);
  ctx.save(); ctx.globalAlpha = cardA;
  ctx.fillStyle = 'rgba(2,3,10,0.45)'; ctx.fillRect(0, 0, VW, VH);
  const p = panel(Math.min(VW * 0.88, 380), 360);
  text(L('BÖLÜM ' + level + ' TAMAM!', 'LEVEL ' + level + ' COMPLETE!'), VW / 2, p.y + 46, Math.min(28, p.w * 0.075), '#4be05a', 'center', 12);
  const st = winInfo.stars;
  text('★'.repeat(st) + '☆'.repeat(3 - st), VW / 2, p.y + 102, 46, '#ffe14a', 'center', 14);
  text(winInfo.percent.toFixed(1) + L('% alan  ·  bonus +', '% area  ·  bonus +') + winInfo.bonus, VW / 2, p.y + 150, 16, '#ffffff');
  text(L('Puan: ', 'Score: ') + score.toLocaleString(), VW / 2, p.y + 180, 20, '#ffe14a', 'center', 6);
  text(L('Rekor: ', 'Best: ') + highScore.toLocaleString(), VW / 2, p.y + 205, 14, '#8fa3d9');
  const bw = p.w * 0.72;
  button(L('SONRAKİ BÖLÜM ▶', 'NEXT LEVEL ▶'), VW / 2 - bw / 2, p.y + 228, bw, 52, '#4be05a', nextLevel, true, true);
  button(L('ANA MENÜ', 'MAIN MENU'), VW / 2 - bw / 2, p.y + 290, bw, 42, '#ff5ad1', goMenu);
  text(L('%90 = 2 yıldız · %95 = 3 yıldız', '90% = 2 stars · 95% = 3 stars'), VW / 2, p.y + 346, 12, '#8fa3d9');
  ctx.restore();
}

function drawOver() {
  if (overDelay > 0) return;
  dim();
  const adBtn = canAd() && !usedRewardedThisRun;
  const extra = adBtn ? 62 : 0;
  const p = panel(Math.min(VW * 0.88, 360), 290 + extra);
  text(L('OYUN BİTTİ', 'GAME OVER'), VW / 2, p.y + 50, 32, '#ff4f7a', 'center', 14);
  text(L('Puan: ', 'Score: ') + score.toLocaleString(), VW / 2, p.y + 100, 22, '#ffe14a', 'center', 6);
  text(L('Bölüm ', 'Level ') + level + '   ·   ' + L('Rekor: ', 'Best: ') + highScore.toLocaleString(), VW / 2, p.y + 135, 15, '#ffffff');
  const bw = p.w * 0.72;
  if (adBtn) button(L('+1 CAN (REKLAM İZLE)', '+1 LIFE (WATCH AD)'), VW / 2 - bw / 2, p.y + 165, bw, 50, C_GREEN, rewardedExtraLife, true);
  if (adStatusMsg) text(adStatusMsg, VW / 2, p.y + 154, 12, C_DIM);
  button(L('TEKRAR OYNA', 'PLAY AGAIN'), VW / 2 - bw / 2, p.y + 165 + extra, bw, 52, '#3ee8ff', startNewGame, true, true);
  button(L('ANA MENÜ', 'MAIN MENU'), VW / 2 - bw / 2, p.y + 228 + extra, bw, 44, '#ff5ad1', goMenu);
}

function render(dt) {
  buttons = []; primaryAction = null;
  drawSpace(dt);
  if (state === 'menu') { drawMenu(); if (adShowing) drawAdWait(); return; }

  // Bölüm bitince kapalı alan, uzaylılar ve gemi yavaşça kaybolur
  const fade = state === 'win' ? clamp((winReveal - 0.3) / (WIN_REVEAL - 0.3), 0, 1) : 1;
  drawBoard(fade);
  ctx.globalAlpha = fade;
  drawPowers();
  drawEnemies();
  drawPatrollers();
  drawPlayer();
  ctx.globalAlpha = 1;
  drawEffects();
  if (state !== 'win') drawBanner();
  drawHud();
  if (state === 'paused') drawPause();
  else if (state === 'win') drawWin();
  else if (state === 'over') drawOver();
  if (adShowing) drawAdWait();
}

function pauseGame() { if (state === 'playing') { state = 'paused'; screen = null; heldKeys = []; pointerActive = false; } }
function resumeGame() { if (state === 'paused') { state = 'playing'; screen = null; stopShip(); wasHolding = false; } }

// Bölümler arası geçiş reklamı: 6. bölümden sonra 3 bölümde bir (Android ile aynı)
async function nextLevel() {
  if (level >= 6 && level % 3 === 0 && canAd()) await showAd('midgame');
  startLevel(level + 1);
}

// Oyun bitince bir kez: reklam izle, +1 can ile kaldığın yerden devam
let usedRewardedThisRun = false, adStatusMsg = '';
async function rewardedExtraLife() {
  adStatusMsg = '';
  const ok = await showAd('rewarded');
  if (state !== 'over') return;
  if (!ok) { adStatusMsg = L('Reklam şu an kullanılamıyor.', 'Ads are not available right now.'); return; }
  usedRewardedThisRun = true;
  lives = 1; state = 'playing';
  spawnPlayer(); refreshBoard();
  showBanner(L('+1 CAN', '+1 LIFE'), 1.6);
}

function drawAdWait() {
  ctx.fillStyle = 'rgba(2,3,10,0.85)'; ctx.fillRect(0, 0, VW, VH);
  text(L('Reklam yükleniyor…', 'Loading ad…'), VW / 2, VH / 2, 20, C_DIM);
}

// =====================================================================
// Olaylar
// =====================================================================
window.addEventListener('keydown', e => {
  if (KEY_DIRS[e.code]) {
    e.preventDefault();
    if (!e.repeat) { heldKeys = heldKeys.filter(k => k !== e.code); heldKeys.push(e.code); releasedKeys = releasedKeys.filter(k => k !== e.code); }
    return;
  }
  if (adShowing) return;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
    else if (state === 'menu' && screen && e.code === 'Escape') closeScreen();
    return;
  }
  if ((e.code === 'Enter' || e.code === 'Space') && primaryAction && !e.repeat) { e.preventDefault(); primaryAction(); return; }
  if (TEST && screen === 'hangar' && e.code === 'KeyU') {
    testAllShips = !testAllShips; Store.set('shipTestAll', testAllShips ? 1 : 0); applySelectedShip();
    hangarMsg = testAllShips ? L('TEST: Bütün gemiler açık', 'TEST: All ships unlocked') : L('TEST: Gemiler normal kurallara döndü', 'TEST: Ships back to normal rules');
  }
  if (TEST && (state === 'playing' || state === 'win')) {
    if (e.code === 'KeyN') { startLevel(level + 1); showBanner('TEST: ' + L('BÖLÜM ', 'LEVEL ') + level, 1.2); }
    if (e.code === 'KeyB') { startLevel(Math.max(1, level - 1)); showBanner('TEST: ' + L('BÖLÜM ', 'LEVEL ') + level, 1.2); }
  }
});
window.addEventListener('keyup', e => {
  if (KEY_DIRS[e.code] && !releasedKeys.includes(e.code)) releasedKeys.push(e.code);
});
window.addEventListener('blur', () => { heldKeys = []; releasedKeys = []; pointerActive = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

cv.addEventListener('pointerdown', e => {
  cv.focus();
  const x = e.clientX, y = e.clientY;
  if (adShowing) { e.preventDefault(); return; }
  if (state === 'win' && winReveal > 0) { winReveal = 0; e.preventDefault(); return; } // resim açılışını geç
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      pressedBtn = { x: b.x, y: b.y, w: b.w, at: performance.now() };
      sfx('click'); b.cb(); e.preventDefault(); return;
    }
  }
  if (state !== 'playing') return;
  try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  pointerActive = true; pointerUpPending = false;
  pointerStart = [x, y];
  e.preventDefault();
});
cv.addEventListener('pointermove', e => {
  if (!pointerActive || !pointerStart) return;
  const dx = e.clientX - pointerStart[0], dy = e.clientY - pointerStart[1];
  if (Math.hypot(dx, dy) > SWIPE_PX) {
    pendingSwipe = Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy < 0 ? 1 : -1]; // ekranda yukarı = +y
    pointerStart = [e.clientX, e.clientY];
  }
});
const endPointer = () => { if (pointerActive) pointerUpPending = true; pointerStart = null; };
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('contextmenu', e => e.preventDefault());

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt);
  render(dt);
  updateMusic(dt);
  gameplay(state === 'playing' && !adShowing);
  requestAnimationFrame(frame);
}
resize();
applySelectedShip();
loadImage(0); // 1. bölüm resmi menüdeyken yüklensin
requestAnimationFrame(frame);

// Deneme için (tarayıcı konsolu)
window.AS = {
  get state() { return state; }, get level() { return level; }, get lives() { return lives; }, get score() { return score; },
  get percent() { return capturedPercent; }, get player() { return { px, py, isDrawing }; }, get enemies() { return enemies; },
  spawnPower(kind, x, y) { activePower = kind; powerPos = [x, y]; },
  get effects() { return { freezeTimer, speedTimer, shrinkTimer, shieldActive, activePower }; },
  startLevel, startNewGame, grid, W, H, captureArea, levelSpeedScale, interiorEnemyCount, patrollerCount, imageCache
};
