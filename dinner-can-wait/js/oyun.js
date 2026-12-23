import { C, EN, dilDegis } from './dil.js';
import * as THREE from 'three';
import { meyveSepeti, kurabiyeTakimi, meyve, kurabiye, kirinti, dumanAdim, MEYVELER } from './yiyecek.js';
import { firlaticiKur } from './firlatici.js';
import { SALON, halida, salonYolDokusu, salonKorkuluk, salonEngeller } from './salon.js';
import { BAHCE, bahceYolDokusu, bahceKorkuluk, bahceKur, bahceEngeller } from './bahce.js';
import { FINAL, finalYerleri, finalEngeller, KAPI, KAPI_H, SUPURGE } from './final.js';
import { evKur } from './ev.js';
import { mahalleKur } from './mahalle.js';
import { gezKur, YEREL } from './gez.js';
import { sesKur } from './ses.js';
import { skorKur } from './skor.js';
import { kayitKur } from './kayit.js';
import { gucKur, GUC } from './gucler.js';
import { ARABALAR, ODUL } from './arabalar.js';
import { rakipleriKur } from './rakipler.js';
import { lekeModel } from './leke.js';
import { rampaModel, ruloTunel } from './esya.js';
import { gokyuzuKur } from './gokyuzu.js';
import { odaKur, havaKur, havaAdim, saateGoreHava, birlestir, HAVA } from './oda.js';

// --- CONFIG & STATE ---
const keys = {};
let touchMode = window.matchMedia('(pointer: coarse)').matches; // telefonda gaz otomatik
// Pist secimi: degisince sayfa yeniden yuklenir (?pist=salon ile de acilir)
const hafiza = k => { try { return localStorage.getItem('oyuncak_yaris_' + k); } catch (e) { return null; } };
const PISTLER = ['mutfak', 'salon', 'bahce', 'final'], PIST_AD = { mutfak: 'MUTFAK', salon: 'SALON', bahce: 'BAHÇE', final: 'BÜYÜK FİNAL' };
const pistIste = new URLSearchParams(location.search).get('pist') || (hafiza(hafiza('pist')) ? hafiza('pist') : '');
const PIST = PISTLER.includes(pistIste) ? pistIste : 'mutfak', SALONDA = PIST === 'salon', BAHCEDE = PIST === 'bahce', FINALDE = PIST === 'final', EVDE = SALONDA || FINALDE, P = { salon: SALON, bahce: BAHCE, final: FINAL }[PIST] || null;
const TUR = P ? P.tur : 3, HIZ_K = (P ? P.hiz : 1) * 1.27, REKOR = 'oyuncak_yaris_rekor' + (P ? '_' + PIST : '');
const ROAD_W = P ? P.yol : 13, TABLE_W = 205, TABLE_D = 150;
let gameState = 'menu'; // menu, countdown, race, finish
let steerInput = 0, steerSmoothed = 0, inputOverride = null;
let countdownVal = 3, countdownTimer = 0;
let raceTime = 0, currentLap = 1, bestLap = Infinity, lapStartTime = 0;
let check25 = false, check50 = false, check75 = false;
let wrongWayTimer = 0, isMuted = false;

// --- AUDIO (WebAudio): sesler ve dengeleri js/ses.js ---
let actx, sesler;
function initAudio() { if (actx) return; try { actx = new (window.AudioContext || window.webkitAudioContext)(); sesler = sesKur(actx); sesler.muzik().catch(() => {}); } catch (e) {} }
const playGuc = ad => { if (sesler && !isMuted) sesler.guc(ad); }, playTick = () => { if (sesler && !isMuted) sesler.tik(); }, playBump = () => { if (sesler && !isMuted) sesler.carp(); };

// --- THREE.JS SETUP ---
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffe3bd);
scene.fog = BAHCEDE || FINALDE ? new THREE.Fog(0xffe3bd, 1200, 3800) : SALONDA ? new THREE.Fog(0xffe3bd, 500, 1900) : new THREE.Fog(0xffe3bd, 170, 620);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 1500);
const hemiLight = new THREE.HemisphereLight(0xfff5e6, 0xc49a6c, 1.7);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff0d0, 2.8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 120;
const dSize = 35;
dirLight.shadow.camera.left = -dSize; dirLight.shadow.camera.right = dSize;
dirLight.shadow.camera.top = dSize; dirLight.shadow.camera.bottom = -dSize;
scene.add(dirLight);

// --- PROCEDURAL TEXTURES ---
function makeWoodTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b77a44'; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(120,60,20,0.06)' : 'rgba(230,170,110,0.08)';
    ctx.fillRect(0, Math.random() * 512, 512, Math.random() * 6 + 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(5, 4);
  return tex;
}

function makeRoadTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  // Kagit serit, pastel boyayla cizilmis cizgiler
  ctx.fillStyle = '#dfcba2'; ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(160,130,80,0.10)' : 'rgba(255,255,255,0.25)';
    ctx.fillRect(Math.random() * 128, Math.random() * 256, 3, 1);
  }
  const crayon = (x, y0, y1, w, color) => {
    ctx.fillStyle = color;
    for (let y = y0; y < y1; y++) for (let k = 0; k < w; k++)
      if (Math.random() < 0.82) ctx.fillRect(x + k + Math.sin(y * Math.PI / 32) * 0.8, y, 1, 1);
  };
  for (let y = 16; y < 256; y += 64) crayon(61, y, y + 34, 6, '#3f7fd6');
  for (let y = 0; y < 256; y += 32) {
    const col = (y / 32) % 2 ? '#f2b705' : '#e2483d';
    crayon(3, y, y + 32, 8, col); crayon(117, y, y + 32, 8, col);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// --- ENVIRONMENT & TABLE ---
const tableMat = new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.6, metalness: 0.1 });
const tableMesh = new THREE.Mesh(new THREE.BoxGeometry(TABLE_W, 4, TABLE_D), tableMat);
tableMesh.position.y = -2;
tableMesh.receiveShadow = true;
scene.add(tableMesh);

// Mutfak: karo zemin, duvarlar, pencere, dolaplar, sandalyeler
{
  const box = (w, h, d, color, x, y, z, basic) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); scene.add(m); return m;
  };
  const fc = document.createElement('canvas'); fc.width = fc.height = 64;
  const f = fc.getContext('2d');
  f.fillStyle = '#e9ded0'; f.fillRect(0, 0, 64, 64);
  f.fillStyle = '#b9cbc4'; f.fillRect(0, 0, 32, 32); f.fillRect(32, 32, 32, 32);
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(8, 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(700, 600), new THREE.MeshLambertMaterial({ map: ft }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -90; scene.add(floor);
  // masa kenari ve bacaklar
  box(TABLE_W + 3, 5, TABLE_D + 3, 0x8a5428, 0, -2.6, 0);
  for (const x of [-92, 92]) for (const z of [-65, 65]) box(9, 86, 9, 0x8a5428, x, -47, z);
  // duvarlar
  if (!FINALDE) box(700, 330, 4, 0xf7d9a8, 0, 75, -300);
  else { // arka duvarda iki Tekir kapisi
    const ust = KAPI_H - 90, u = [-350, ...KAPI.flat(), 350]; box(700, 240 - ust, 4, 0xf7d9a8, 0, (240 + ust) / 2, -300);
    for (let i = 0; i < u.length; i += 2) box(u[i + 1] - u[i], KAPI_H, 4, 0xf7d9a8, (u[i] + u[i + 1]) / 2, KAPI_H / 2 - 90, -300);
  }
  for (const s of [-1, 1]) { box(230, 330, 4, 0xf7d9a8, s * 235, 75, 300); } // +z duvari: ortada salona acilan kemer
  box(240, 90, 4, 0xf7d9a8, 0, 195, 300);
  box(4, 330, 600, 0xf2cf98, -350, 75, 0); box(4, 330, 600, 0xf2cf98, 350, 75, 0);
  // tezgah ve dolaplar (-x ve +z duvari)
  box(70, 95, 420, 0x7fb3a6, -314, -42, 0); box(78, 6, 430, 0xfaf3e6, -312, 8, 0);
  for (let i = -2; i <= 2; i++) { box(50, 80, 74, 0x8fc4b6, -322, 120, i * 80); box(3, 14, 3, 0xffffff, -295, 95, i * 80 + 26); }
  box(110, 214, 80, 0xbfe3d6, 250, 17, 255); box(112, 3, 82, 0x8fb8aa, 250, 40, 255); box(4, 60, 4, 0xdfe5ea, 208, 75, 212); box(4, 50, 4, 0xdfe5ea, 208, 5, 212); // buzdolabi
  box(205, 95, 60, 0x7fb3a6, -240, -42, 266); box(211, 6, 66, 0xfaf3e6, -240, 8, 264);
  // sandalyeler
  const chair = (x, z, ry) => {
    const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: 0x3f8f9b });
    const part = (w, h, d, px, py, pz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(px, py, pz); g.add(m); };
    part(56, 6, 46, 0, -40, 0); part(6, 62, 6, -25, -12, 22); part(6, 62, 6, 25, -12, 22);
    for (const y of [2, 14]) part(50, 8, 4, 0, y, 22);
    for (const a of [-25, 25]) for (const b of [-20, 20]) part(6, 48, 6, a, -66, b);
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  };
  chair(-45, 98, 0); chair(45, 98, 0); chair(-45, -98, Math.PI); chair(45, -98, Math.PI);
  chair(128, 0, Math.PI / 2); chair(-128, 0, -Math.PI / 2);
}

const evParca = scene.children.filter(q => !q.isLight);

// --- TRACK DEFINITION ---
const curvePoints = P ? P.noktalar.map(([x, z]) => new THREE.Vector3(x, 0, z)) : [
  new THREE.Vector3(0, 0, 54),
  new THREE.Vector3(42, 0, 54),
  new THREE.Vector3(78, 0, 40),
  new THREE.Vector3(86, 0, 4),
  new THREE.Vector3(74, 0, -38),
  new THREE.Vector3(42, 0, -52),
  new THREE.Vector3(16, 0, -34),
  new THREE.Vector3(-10, 0, -26),
  new THREE.Vector3(-36, 0, -38),
  new THREE.Vector3(-64, 0, -52),
  new THREE.Vector3(-86, 0, -28),
  new THREE.Vector3(-84, 0, 14),
  new THREE.Vector3(-64, 0, 44),
  new THREE.Vector3(-32, 0, 54)
];
// Keskin virajlari yumusat: noktalarin cevresindeki ortalamayi al
function yolKur(noktalar, SP, adet) {
  let pts = new THREE.CatmullRomCurve3(noktalar, true, 'centripetal').getSpacedPoints(SP).slice(0, SP);
  for (let k = 0; k < 8; k++) pts = pts.map((q, i, a) => a[(i + SP - 1) % SP].clone().add(a[(i + 1) % SP]).multiplyScalar(0.25).addScaledVector(q, 0.5));
  const c = new THREE.CatmullRomCurve3(pts, true, 'centripetal'), l = [];
  c.arcLengthDivisions = adet; // uzun pistte de esit aralik
  for (let i = 0; i < adet; i++) {
    const t = i / adet, tan = c.getTangentAt(t).setY(0).normalize();
    l.push({ pos: c.getPointAt(t), tan, norm: new THREE.Vector3(-tan.z, 0, tan.x).normalize(), t });
  }
  return [c, l];
}
const NUM_SAMPLES = P ? P.ornek : 400;
const [curve, roadSamples] = yolKur(curvePoints, P ? P.sp || 160 : 80, NUM_SAMPLES);
// Buyuk final, salon ve bahce engellerini kendi pistlerindeki yerlerinde kullanir
const parcaYol = q => yolKur(q.noktalar.map(([x, z]) => new THREE.Vector3(x, 0, z)), 160, q.ornek)[1];
const salonYol = FINALDE ? parcaYol(SALON) : roadSamples, bahceYol = FINALDE ? parcaYol(BAHCE) : roadSamples;
if (FINALDE) finalYerleri((x, z) => {
  let en = 1e9, t = 0; for (const q of roadSamples) { const d = Math.hypot(q.pos.x - x, q.pos.z - z); if (d < en) { en = d; t = q.t; } }
  if (en > 9) console.warn('final: yoldan uzak', x, z, en); return t;
}, t => { const q = bahceYol[Math.round(t * BAHCE.ornek)].pos; return [q.x, q.z]; });

// Road Ribbon Mesh
const ribbonGeo = new THREE.BufferGeometry();
const rVerts = [], rUVs = [], rIndices = [];
for (let i = 0; i <= NUM_SAMPLES; i++) {
  const s = roadSamples[i % NUM_SAMPLES];
  const w = ROAD_W * 0.5;
  rVerts.push(s.pos.x - s.norm.x * w, 0.05, s.pos.z - s.norm.z * w);
  rVerts.push(s.pos.x + s.norm.x * w, 0.05, s.pos.z + s.norm.z * w);
  const v = i * 0.45;
  rUVs.push(0, v, 1, v);
  if (i < NUM_SAMPLES) {
    const base = i * 2;
    rIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
}
ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUVs, 2));
ribbonGeo.setIndex(rIndices);
ribbonGeo.computeVertexNormals();

const bolge = z => z > 304 ? 0 : z > -306 ? 1 : 2; // 0 salon, 1 mutfak, 2 bahce
const yolMat = k => new THREE.MeshStandardMaterial({ map: [salonYolDokusu, makeRoadTexture, bahceYolDokusu][k](), roughness: 0.85, transparent: k === 0, alphaTest: k === 0 ? 0.4 : 0 });
const yolParca = FINALDE ? [0, 1, 2] : [SALONDA ? 0 : BAHCEDE ? 2 : 1];
for (const k of yolParca) {
  const g = yolParca.length === 1 ? ribbonGeo : ribbonGeo.clone();
  if (yolParca.length > 1) g.setIndex(rIndices.filter((_, i) => bolge(roadSamples[Math.floor(i / 6)].pos.z) === k));
  const m = new THREE.Mesh(g, yolMat(k)); m.receiveShadow = true; scene.add(m);
}

// Ustu cikintili yapi tuglasi (merkez = govdenin ortasi)
const TUGLA_RENK = [0xe53935, 0xffc928, 0x1e88e5, 0x43a047, 0xfb8c00, 0xf5f5f5];
function tugla(w, h, d, nx, nz, r) {
  const parts = [new THREE.BoxGeometry(w, h, d).toNonIndexed()];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = ((i + 0.5) / nx - 0.5) * w, z = ((j + 0.5) / nz - 0.5) * d, th = r * 0.75;
    parts.push(new THREE.CylinderGeometry(r, r, th, 9, 1, true).toNonIndexed().translate(x, h / 2 + th / 2, z));
    parts.push(new THREE.CircleGeometry(r, 9).rotateX(-Math.PI / 2).toNonIndexed().translate(x, h / 2 + th, z));
  }
  const g = new THREE.BufferGeometry();
  for (const [ad, n] of [['position', 3], ['normal', 3]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(parts.flatMap(q => Array.from(q.attributes[ad].array)), n));
  return g;
}

// --- KORKULUK: yolun iki yaninda renkli oyuncak bloklar ---
const WALL_D = ROAD_W * 0.5 + 1.6;      // orta cizgiden blok merkezine
const WALL_LIMIT = WALL_D - 0.5 - 0.95; // arabanin merkezi en fazla buraya gider
{
  const BL = 2.5, spots = [];
  for (const side of [-1, 1]) {
    let last = null;
    for (let i = 0; i < NUM_SAMPLES * 4; i++) {
      const p = curve.getPointAt(i / (NUM_SAMPLES * 4)), t = curve.getTangentAt(i / (NUM_SAMPLES * 4));
      const x = p.x - t.z * side * WALL_D, z = p.z + t.x * side * WALL_D;
      if (last && Math.hypot(x - last.x, z - last.z) < BL) continue;
      last = { x, z, h: Math.atan2(t.x, t.z) };
      if (EVDE && Math.abs(x + 325) < 44 && z > 403 && z < 420) continue; // Tekir'in kuyrugu buradan gecer
      if (FINALDE && Math.abs(z - SUPURGE.z) < 15 && Math.abs(x - SUPURGE.x) < 40) continue; // robot supurge gecidi
      spots.push(last);
    }
  }
  const hepsi = spots.slice();
  if (FINALDE) { salonKorkuluk(scene, hepsi.filter(q => bolge(q.z) === 0), BL); bahceKorkuluk(scene, hepsi.filter(q => bolge(q.z) === 2), BL); spots.splice(0, 1e9, ...hepsi.filter(q => bolge(q.z) === 1)); }
  if (SALONDA) salonKorkuluk(scene, spots, BL); else if (BAHCEDE) bahceKorkuluk(scene, spots, BL); else {
  const o = new THREE.Object3D(), col = new THREE.Color();
  const pencil = new THREE.CylinderGeometry(0.55, 0.55, BL, 6).rotateX(Math.PI / 2);
  const kinds = [
    { geo: tugla(1.2, 1, BL - 0.08, 2, 4, 0.2), y: 0.5, cols: TUGLA_RENK },
    { geo: pencil, y: 0.55, cols: [0xffc107, 0xffc107, 0xffc107, 0xf3cf9b] } // 4. parca = kalemin ucu
  ];
  const groups = [[], []];
  spots.forEach((q, i) => groups[Math.floor(i / 24) % 3 === 2 ? 1 : 0].push(q));
  kinds.forEach((k, ki) => {
    const wall = new THREE.InstancedMesh(k.geo, new THREE.MeshStandardMaterial({ roughness: 0.35 }), groups[ki].length);
    groups[ki].forEach((q, i) => {
      o.position.set(q.x, k.y, q.z); o.rotation.y = q.h; o.updateMatrix();
      wall.setMatrixAt(i, o.matrix); wall.setColorAt(i, col.setHex(k.cols[i % k.cols.length]));
    });
    wall.castShadow = wall.receiveShadow = true; wall.frustumCulled = false; scene.add(wall);
  });
  }
}

// Finish / Start checkered line
const startLineC = document.createElement('canvas'); startLineC.width = 64; startLineC.height = 16;
const sctx = startLineC.getContext('2d');
for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) {
  sctx.fillStyle = (x + y) % 2 === 0 ? '#fff' : '#111';
  sctx.fillRect(x * 8, y * 8, 8, 8);
}
const startLineTex = new THREE.CanvasTexture(startLineC);
const startLineMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(ROAD_W * 0.9, 2),
  new THREE.MeshBasicMaterial({ map: startLineTex })
);
startLineMesh.rotation.x = -Math.PI / 2;
startLineMesh.rotation.z = Math.atan2(-roadSamples[0].tan.x, -roadSamples[0].tan.z);
startLineMesh.position.set(roadSamples[0].pos.x, 0.06, roadSamples[0].pos.z);
scene.add(startLineMesh);

// --- BOOST PADS & RAMPS ---
const boostPads = (P ? P.hizli : [0.03, 0.21, 0.74, 0.90]).map(t => ({ pos: curve.getPointAt(t), tan: curve.getTangentAt(t) })); // gorunusu: firlatici.js

const ramps = (P ? P.rampa : [0.44, 0.83]).map(t => ({ t })).map(r => {
  const p = curve.getPointAt(r.t);
  const tan = curve.getTangentAt(r.t);
  const wedge = rampaModel(FINALDE ? bolge(p.z) : SALONDA ? 0 : BAHCEDE ? 2 : 1); // gorunus js/esya.js
  wedge.rotation.y = Math.atan2(tan.x, tan.z);
  wedge.position.set(p.x, 0.05, p.z);
  scene.add(wedge);
  return { pos: p, tan };
});

// --- DECORATIONS & COLLIDERS ---
const colliders = [];
function checkTrackDist(x, z) {
  let minD = Infinity;
  for (let s of roadSamples) {
    const d = Math.hypot(x - s.pos.x, z - s.pos.z);
    if (d < minD) minD = d;
  }
  return minD;
}

// Buyuk esyalar: kutu, sut, tabak + catal bicak, tuzluk
const BIG = [];
function label(text, bg, fg, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(w / 2, h * 0.66, w * 0.33, 0, 7); x.fill();
  x.fillStyle = '#e0a040';
  for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(w / 2 + Math.cos(i * 2.4) * w * 0.022 * i, h * 0.66 + Math.sin(i * 2.4) * w * 0.022 * i, w * 0.05, 0, 7); x.fill(); }
  x.fillStyle = fg; x.font = `900 ${w * 0.25}px system-ui`; x.textAlign = 'center'; x.fillText(C(text), w / 2, h * 0.25, w * 0.92);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function placeBig() {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
  const item = (x, z, size, ry, build) => {
    if (checkTrackDist(x, z) < WALL_D + size) console.warn('yola yakin', x, z);
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    build((geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = m.receiveShadow = true; g.add(m); return m; });
    scene.add(g); BIG.push({ x, z, size });
  };
  // Tabak, catal, bicak
  item(-12, 14, 21, 0.3, add => {
    add(new THREE.CylinderGeometry(13, 9, 1.2, 48), M(0xffffff), 0, 0.6, 0);
    add(new THREE.CylinderGeometry(9, 9, 0.2, 48), M(0xbfe3f2), 0, 1.25, 0);
    add(new THREE.BoxGeometry(8, 2, 8), M(0xe8b86a), -1, 2.3, 0).rotation.y = 0.4; // tost
    const steel = M(0xd5dde2, { metalness: 0.6, roughness: 0.3 });
    add(new THREE.BoxGeometry(1.3, 0.5, 15), steel, -17, 0.3, 3);
    add(new THREE.BoxGeometry(4, 0.5, 3), steel, -17, 0.3, -6);
    for (const k of [-1.6, -0.5, 0.6, 1.7]) add(new THREE.BoxGeometry(0.55, 0.5, 7), steel, -17 + k, 0.3, -10);
    add(new THREE.BoxGeometry(1.6, 0.5, 11), M(0xe8655a), 17, 0.3, 6);
    add(new THREE.BoxGeometry(2.4, 0.4, 14), steel, 17, 0.3, -6);
  });
  item(36, 18, 9, -0.5, add => { // misir gevregi kutusu
    const side = M(0xf57c2a), face = new THREE.MeshStandardMaterial({ map: label('ÇITIR', '#f57c2a', '#fff', 256, 360), roughness: 0.6 });
    add(new THREE.BoxGeometry(16, 23, 6), [side, side, side, side, face, face], 0, 11.5, 0);
  });
  item(46, -8, 7, 0.4, add => { // sut kutusu
    const face = new THREE.MeshStandardMaterial({ map: label('SÜT', '#3b8fe0', '#fff', 256, 384), roughness: 0.6 });
    add(new THREE.BoxGeometry(9, 15, 9), face, 0, 7.5, 0);
    add(new THREE.CylinderGeometry(0.6, 6.36, 5, 4), M(0xffffff), 0, 17.5, 0).rotation.y = Math.PI / 4;
  });
  for (const [x, z, c] of [[-34, -10, 0xffffff], [-43, -13, 0x5a4a42]]) item(x, z, 4, 0, add => { // tuzluk, biberlik
    add(new THREE.CylinderGeometry(2.4, 3.2, 8, 20), M(c), 0, 4, 0);
    add(new THREE.SphereGeometry(2.4, 20, 12), M(0xc9d2d6, { metalness: 0.6, roughness: 0.3 }), 0, 8, 0);
  });
  // Kahvalti: meyve sepeti, kurabiye + kahve takimlari
  const yer = (o, x, z, size, ry, engeller) => {
    if (checkTrackDist(x, z) < WALL_D + size) console.warn('yola yakin', x, z, checkTrackDist(x, z));
    o.position.set(x, 0, z); o.rotation.y = ry; scene.add(o); BIG.push({ x, z, size });
  };
  yer(meyveSepeti(), -52, 15, 11, 0.5);
  yer(kurabiyeTakimi(0xd8453c, ['EN HIZLI', 'NİNE']), 61, 21, 12, 2.6);
  yer(kurabiyeTakimi(0x3b7fd0, ['DEDE', 'NO: 2']), 2, -61, 12, -0.2);
  // devrilmis sut sisesi: yoldaki birikintinin kaynagi
  const sise = new THREE.Group(), se = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; sise.add(m); return m; };
  const V = l => l.map(q => new THREE.Vector2(...q));
  se(new THREE.LatheGeometry(V([[0, 0], [1.6, 0], [1.75, 0.3], [1.75, 4.2], [1.3, 5.3], [0.8, 6], [0.75, 7], [0.95, 7.1], [0.95, 7.5], [0, 7.5]]), 26).rotateX(-Math.PI / 2), 0xffffff, 0, 1.75, 3.5);
  se(new THREE.CylinderGeometry(1.79, 1.79, 1.8, 26, 1, true).rotateX(-Math.PI / 2), 0x3b8fe0, 0, 1.75, 1.2);
  se(new THREE.CylinderGeometry(1, 1, 0.6, 18), 0xe5392f, 2.8, 0.3, -4.2);
  const sq = roadSamples[Math.round(0.60 * NUM_SAMPLES)];
  yer(sise, sq.pos.x + sq.norm.x * 15, sq.pos.z + sq.norm.z * 15, 5, Math.atan2(sq.norm.x, sq.norm.z), 0);
  // sepetten yuvarlanmis meyveler
  for (const [ad, x, z] of [['elma', -36, 27], ['portakal', -33, 32], ['limon', -63, 1], ['elma', 88, 58], ['muz', 80, 64], ['uzum', -88, 60], ['armut', -80, 65], ['portakal', -92, -62], ['elma', -86, -66], ['muz', 88, -56]])
    yer(meyve(ad, 1), x, z, 3.2, rand() * 6);
}
let seed = 42;
function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

function placeDecorations() {
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 });
  const pick = a => a[Math.floor(rand() * a.length)];
  const placed = [...BIG];
  for (let i = 0; i < 500 && placed.length < BIG.length + 26; i++) {
    const x = (rand() - 0.5) * (TABLE_W - 14), z = (rand() - 0.5) * (TABLE_D - 14);
    const type = [2, 4, 2, 4, 1][Math.floor(rand() * 5)];
    const S = 1.15, size = [4.8, 4.4, 2.6, 2.4, 6.2][type] * S;
    if (checkTrackDist(x, z) < ROAD_W * 0.5 + size + 3.5) continue;
    if (placed.some(q => Math.hypot(q.x - x, q.z - z) < q.size + size + 1)) continue;
    placed.push({ x, z, size });
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const a = rand() * Math.PI * 2;
    g.rotation.y = a; g.scale.setScalar(S);
    const add = (geo, mat, px, py, pz) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz);
      m.castShadow = m.receiveShadow = true; g.add(m); return m;
    };
    let r = 0;
    if (type === 1) { // Dusen kurabiye ve kirintilar
      const k = kurabiye(rand() < 0.6); k.rotation.y = rand() * 6; g.add(k); kirinti(g, 0, 0, 3.6, 12);
    } else if (type === 2) { // Oyuncak bloklar
      r = 2.3;
      const T = (w, h, d, nx, nz, x, y, z, ry) => { add(tugla(w, h, d, nx, nz, 0.38), M(pick(TUGLA_RENK)), x, y, z).rotation.y = ry; };
      T(2.4, 1.4, 4.4, 2, 4, -0.5, 0.7, 0, 0.1); T(2.4, 1.4, 2.4, 2, 2, -0.4, 2.1, 0.6, 0.1);
      if (rand() < 0.6) T(2.4, 1.4, 2.4, 2, 2, -0.5, 3.5, 0.5, 0.6);
      T(1.2, 1.4, 2.4, 1, 2, 1.9, 0.7, 0.4, 0.8);
    } else { // Kalem
      add(new THREE.CylinderGeometry(0.7, 0.7, 9, 6), M(pick([0xffc107, 0x29b6f6, 0xec407a])), 0, 0.7, 0).rotation.x = Math.PI / 2;
      add(new THREE.ConeGeometry(0.7, 1.6, 6), M(0xf3cf9b), 0, 0.7, 5.3).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.7, 0.7, 0.8, 12), M(0xff8a9a), 0, 0.7, -4.9).rotation.x = Math.PI / 2;
      for (const d of [-4.5, -2.2, 0, 2.2, 4.5]) colliders.push({ x: x + Math.sin(a) * d * S, z: z + Math.cos(a) * d * S, r: 0.9 * S });
    }
    if (r) colliders.push({ x, z, r: r * S });
    scene.add(g);
  }
}
if (!P) { placeBig(); placeDecorations(); }
const bahceG = new THREE.Group(); // finalde bahce ayri grup: evin icindeyken gizlenir
if (BAHCEDE) bahceKur({ scene, yol: roadSamples, uzaklik: checkTrackDist, WALL_D });
if (FINALDE) { bahceKur({ scene: bahceG, yol: bahceYol, uzaklik: checkTrackDist, WALL_D, ipT: 0.6, kapilar: KAPI }); birlestir(bahceG); }

// Kagit havlu rulosu tunel
if (!P) {
  const t = 0.965, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
  const tube = ruloTunel(10, 18);
  tube.position.set(p.x, 0, p.z); tube.rotation.y = Math.atan2(tan.x, tan.z);
  scene.add(tube);
}

// Dokulen sut: kaygan
const SU_T = BAHCEDE ? BAHCE.birikinti : FINALDE ? FINAL.su : 0.60, SU_RENK = BAHCEDE ? 0x5b3d24 : 0xffffff; // bahcede sut yerine camur
const puddle = { pos: curve.getPointAt(SU_T), r: SALONDA ? 0 : 5 };
if (!SALONDA) {
  const n = roadSamples[Math.round(SU_T * NUM_SAMPLES)].norm;
  puddle.pos.addScaledVector(n, 2.2);
  const m = lekeModel(BAHCEDE ? 'camur' : 'sut'); // gorunus js/leke.js
  m.position.set(puddle.pos.x, 0.02, puddle.pos.z); m.rotation.y = Math.atan2(-n.z, n.x); scene.add(m);
}

// Tugla kuleleri: carpinca sacilir
const CUBE = 1.0, cubes = [];
for (const [t, side] of P ? P.kule : [[0.12, -3], [0.30, 2.5], [0.52, -2.5], [0.69, 3], [0.80, -3.2]]) {
  const i0 = Math.round(t * NUM_SAMPLES), q = roadSamples[i0];
  for (const [a, y] of [[-1.05, 0], [0, 0], [1.05, 0], [-0.52, 1], [0.52, 1], [0, 2]])
    cubes.push({ i0, i: i0, hx: q.pos.x + q.norm.x * (side + a), hz: q.pos.z + q.norm.z * (side + a), hy: 0.55 + y * 1.02, hr: Math.atan2(q.tan.x, q.tan.z),
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, w: 0, awake: false });
}
const cubeMesh = new THREE.InstancedMesh(tugla(CUBE, CUBE, CUBE, 2, 2, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.35 }), cubes.length);
cubes.forEach((c, i) => cubeMesh.setColorAt(i, new THREE.Color(TUGLA_RENK[(i * 5 + Math.floor(i / 6)) % 6])));
cubeMesh.castShadow = true; cubeMesh.frustumCulled = false; scene.add(cubeMesh);
const cubeObj = new THREE.Object3D();
function kupKur(c) { c.x = c.hx; c.y = c.hy; c.z = c.hz; c.vx = c.vy = c.vz = c.rx = c.w = c.sure = 0; c.ry = c.hr; c.awake = false; c.i = c.i0; }
const KUP_YAN = WALL_D - 0.75 - 0.6; // kup bloklarin icine girmesin
function kupDuvar(c) {
  const n = roadSamples.length; let en = 1e9, k = c.i; for (let j = -8; j <= 8; j++) { const m = (c.i + j + n) % n, p = roadSamples[m].pos, u = (c.x - p.x) ** 2 + (c.z - p.z) ** 2; if (u < en) { en = u; k = m; } }
  c.i = k; const p = roadSamples[k], l = (c.x - p.pos.x) * p.norm.x + (c.z - p.pos.z) * p.norm.z; if (Math.abs(l) <= KUP_YAN) return;
  const s = Math.sign(l), t = Math.abs(l) - KUP_YAN, v = (c.vx * p.norm.x + c.vz * p.norm.z) * s; c.x -= p.norm.x * s * t; c.z -= p.norm.z * s * t; if (v > 0) { c.vx -= p.norm.x * s * v * 1.45; c.vz -= p.norm.z * s * v * 1.45; }
}
function resetCubes() { cubes.forEach(kupKur); }
resetCubes();
function stepCubes(dt) {
  for (const c of cubes) {
    if (c.awake && (c.sure += dt) > 5 && Math.hypot(c.hx - car.x, c.hz - car.z) > 75) kupKur(c);
    for (const q of araclar) {
      const dx = c.x - q.x, dz = c.z - q.z;
      if (q.speed <= 3 || dx * dx + dz * dz >= 2.6 || Math.abs(c.y - q.y - 0.6) >= 1.6) continue;
      if (!c.awake && q === car) playTick();
      // ustundekiler de dagilsin
      for (const o of cubes) if (!o.awake && Math.hypot(o.hx - c.x, o.hz - c.z) < 1.8) { o.awake = true; o.sure = 0; o.vy = 2 + Math.random() * 3; o.vx = q.vx * 0.3; o.vz = q.vz * 0.3; o.w = (Math.random() - 0.5) * 14; }
      const d = Math.hypot(dx, dz) || 1;
      c.vx = q.vx * 0.9 + dx / d * 7; c.vz = q.vz * 0.9 + dz / d * 7; c.vy = 4 + Math.random() * 5; c.w = (Math.random() - 0.5) * 20;
    }
    if (!c.awake) continue;
    c.vy -= 34 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.w * dt; c.ry += c.w * 0.6 * dt;
    if (c.vx * c.vx + c.vz * c.vz > 0.01) kupDuvar(c);
    if (c.y < 0.55) {
      c.y = 0.55; c.vy = c.vy < -3 ? -c.vy * 0.35 : 0;
      const k = Math.exp(-5 * dt); c.vx *= k; c.vz *= k; c.w *= Math.exp(-8 * dt);
      if (Math.abs(c.w) < 1) c.rx += (Math.round(c.rx / (Math.PI / 2)) * Math.PI / 2 - c.rx) * Math.min(1, 10 * dt);
    }
  }
}
function drawCubes() {
  cubes.forEach((c, i) => {
    cubeObj.position.set(c.x, c.y, c.z); cubeObj.rotation.set(0, 0, 0); cubeObj.rotateY(c.ry); cubeObj.rotateX(c.rx);
    cubeObj.updateMatrix(); cubeMesh.setMatrixAt(i, cubeObj.matrix);
  });
  cubeMesh.instanceMatrix.needsUpdate = true;
}

// Ev: mutfakta masa ustu y=0; salonda evin tamami yukari alinir ki salonun yeri y=0 olsun
const EV_Y = EVDE ? 89.9 : BAHCEDE ? 114 : 0, evKok = P ? new THREE.Group() : scene;
{
  // bahcede evin ici hic kurulmaz
  if (BAHCEDE) { for (const q of evParca) q.removeFromParent(); evKok.position.y = EV_Y; scene.add(evKok); }
  const once = new Set(scene.children); odaKur(BAHCEDE ? new THREE.Group() : scene);
  if (EVDE) { evKok.position.y = EV_Y; scene.add(evKok); for (const q of [...evParca, ...scene.children.filter(w => !once.has(w) && w !== evKok)]) evKok.add(q); }
}
birlestir(scene);
const ev = BAHCEDE ? { hava() {}, salon() {}, koltuk: null } : evKur(evKok, EVDE);
if (FINALDE) scene.add(bahceG);
let hava = new URLSearchParams(location.search).get('hava');
if (!HAVA[hava]) hava = saateGoreHava();
havaKur(hava, scene, hemiLight, dirLight); ev.hava(hava);

// --- CAR MESH ---
const carGroup = new THREE.Group();
const carVisual = new THREE.Group();
carGroup.add(carVisual);

// --- GARAJ: kurabiye toplandikca arabalar acilir ---
const oku = (k, v) => { try { const q = localStorage.getItem('oyuncak_yaris_' + k); return q === null || isNaN(+q) ? v : +q; } catch (e) { return v; } };
const yazK = (k, v) => { try { localStorage.setItem('oyuncak_yaris_' + k, v); } catch (e) {} };
let kurabiyem = oku('kurabiye', 0), arabaNo = oku('araba', 0);
if (!ARABALAR[arabaNo] || ARABALAR[arabaNo].gerek > kurabiyem) arabaNo = 0;
let bakilan = arabaNo, araba = ARABALAR[arabaNo];
const modeller = [], kilitMat = new THREE.MeshStandardMaterial({ color: 0x3a3a48, roughness: 0.8 });
function arabaGoster(i) {
  bakilan = (i + ARABALAR.length) % ARABALAR.length;
  const acik = ARABALAR[bakilan].gerek <= kurabiyem;
  if (!modeller[bakilan]) { const m = modeller[bakilan] = ARABALAR[bakilan].yap(); m.traverse(q => { if (q.isMesh) q.userData.mat = q.material; }); carVisual.add(m); }
  modeller.forEach((m, k) => { m.visible = k === bakilan; });
  modeller[bakilan].traverse(q => { if (q.isMesh) q.material = acik ? q.userData.mat : kilitMat; });
  if (acik) { arabaNo = bakilan; araba = ARABALAR[arabaNo]; yazK('araba', arabaNo); }
  return acik;
}
arabaGoster(arabaNo);

// Wheels
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1f1f1f, roughness: 0.8 });
const wheels = [];
const wOffsets = [[-0.85, 0.35, 0.7], [0.85, 0.35, 0.7], [-0.85, 0.35, -0.7], [0.85, 0.35, -0.7]];
wOffsets.forEach(([wx, wy, wz], i) => {
  const wg = new THREE.Group();
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.3, 16), wheelMat);
  w.rotation.z = Math.PI / 2; w.castShadow = true;
  wg.add(w);
  wg.position.set(wx, wy, wz);
  carVisual.add(wg);
  wheels.push(wg);
});

// Wind-up key
const keyGroup = new THREE.Group();
const keyPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.2 }));
keyPin.rotation.x = Math.PI / 2;
const keyWing1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 16), keyPin.material);
keyWing1.position.z = -0.3;
keyGroup.add(keyPin, keyWing1);
keyGroup.position.set(0, 0.75, -1.45);
carVisual.add(keyGroup);

scene.add(carGroup);

// --- PARTICLES & TYRE MARKS ---
const MAX_MARKS = 300;
const markGeo = new THREE.PlaneGeometry(0.35, 0.6);
const markMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
const markMesh = new THREE.InstancedMesh(markGeo, markMat, MAX_MARKS);
markMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(markMesh);
let markIdx = 0, markTick = 0;
markMesh.frustumCulled = false;
const dummy = new THREE.Object3D();

dummy.scale.set(0, 0, 0); dummy.updateMatrix();
for (let i = 0; i < MAX_MARKS; i++) markMesh.setMatrixAt(i, dummy.matrix);

const izKoyu = new THREE.Color(0x3a3128), izSut = new THREE.Color(SU_RENK);
function addTireMark(x, z, h, sut) {
  markMesh.setColorAt(markIdx % MAX_MARKS, sut ? izSut : izKoyu);
  markMesh.instanceColor.needsUpdate = true;
  dummy.position.set(x, 0.06, z);
  dummy.rotation.set(-Math.PI / 2, 0, h);
  dummy.scale.set(1, 1, 1);
  dummy.updateMatrix();
  markMesh.setMatrixAt(markIdx % MAX_MARKS, dummy.matrix);
  markMesh.instanceMatrix.needsUpdate = true;
  markIdx++;
}

// Sparks & Smoke
const sparks = [];
for (let i = 0; i < 40; i++) {
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), new THREE.MeshBasicMaterial({ color: 0x00f3ff, transparent: true }));
  p.visible = false; scene.add(p);
  sparks.push({ mesh: p, life: 0, vx: 0, vy: 0, vz: 0 });
}
function emitSparks(x, y, z, colorHex) {
  for (let s of sparks) {
    if (s.life <= 0) {
      s.mesh.visible = true;
      s.mesh.material.color.setHex(colorHex);
      s.mesh.position.set(x, y, z);
      s.vx = (Math.random() - 0.5) * 6; s.vy = Math.random() * 4 + 1; s.vz = (Math.random() - 0.5) * 6;
      s.life = 0.35;
      break;
    }
  }
}

// --- CAR PHYSICS STATE ---
const car = {
  x: roadSamples[0].pos.x, z: roadSamples[0].pos.z, y: 0, vy: 0,
  h: 0, vx: 0, vz: 0, speed: 0,
  drifting: false, driftTime: 0, driftCharge: 0,
  boostTimer: 0, offroad: false,
  sampleIdx: 0, progress: 0,
  fallTimer: 0, squash: 0, roll: 0, sut: 0, sutYon: 1
};

// Align car to track start
const s0 = roadSamples[0];
car.h = Math.atan2(s0.tan.x, s0.tan.z);

// --- RAKIPLER ---
const YOL_UZ = curve.getLength();
const rakip = rakipleriKur({ scene, yol: roadSamples, uzunluk: YOL_UZ, seritler: boostPads, rampalar: ramps, TUR, hizK: HIZ_K, carpmaSesi: () => playBump() });
const araclar = [car, ...rakip.liste];
// Oyuncunun toplam yolu; cizginin hemen gerisindeyse tur eksik sayilir
const oyuncuYol = () => (currentLap - 1 + car.progress - (car.progress > 0.9 && !check75 ? 1 : 0)) * YOL_UZ;
const oyuncuSira = () => 1 + rakip.liste.filter(q => q.s > oyuncuYol()).length;
let sonuc = null;
const guc = gucKur({
  scene, yol: roadSamples, uzunluk: YOL_UZ, araclar, rakip, oyuncuYol,
  sira: q => q === car ? oyuncuSira() : 1 + rakip.liste.filter(w => w !== q && w.s > q.s).length + (oyuncuYol() > q.s ? 1 : 0),
  ses: ad => playGuc(ad), bildir: m => { bildir(m); if (kayit && gameState === 'race') kayit.olay(raceTime, m); }, ...(P ? { kutuT: P.kutu } : {})
});
const engelK = { scene, araclar, koltuk: ev.koltuk, ses: ad => playGuc(ad), bildir: m => { if (gameState === 'race') { bildir(m); if (kayit) kayit.olay(raceTime, m); } } }, engeller = [];
engeller.push(firlaticiKur({ scene, yerler: boostPads.map(b => { let en = roadSamples[0], e = 1e9; for (const q of roadSamples) { const d = (q.pos.x - b.pos.x) ** 2 + (q.pos.z - b.pos.z) ** 2; if (d < e) { e = d; en = q; } } return { ...b, norm: en.norm }; }), araclar }));
if (EVDE) engeller.push(salonEngeller({ ...engelK, yol: salonYol }));
if (BAHCEDE || FINALDE) engeller.push(bahceEngeller({ ...engelK, yol: bahceYol, ...(FINALDE ? { ipT: 0.6 } : {}) }));
if (FINALDE) engeller.push(finalEngeller(engelK));
let durdu = false;
function gucKullan() { if (gameState !== 'race' || durdu) return; if (kayit && car.guc) kayit.olay(raceTime, 'silah'); guc.kullan(car); }
// Surus kaydi (sadece ev aginda): oyuncunun nerede zorlandigini gormek icin
let parmakX = 0, parmakY = 0, kareSn = 0;
// ?kayit=0 ile acilan cihazda hic kayit tutulmaz (cihaz hatirlar, pist degisince de surer); ?kayit=1 geri acar
let kayitsiz = /[?&]kayit=0/.test(location.search);
try { if (kayitsiz) localStorage.setItem('oyuncak_kayitsiz', '1'); else if (/[?&]kayit=1/.test(location.search)) localStorage.removeItem('oyuncak_kayitsiz'); else kayitsiz = !!localStorage.getItem('oyuncak_kayitsiz'); } catch (e) {}
const kayit = !YEREL || kayitsiz ? null : kayitKur({
  pist: PIST, bilgi: () => ({ dokunma: touchMode, kontrol: !touchMode ? 'klavye' : oklu ? 'ok' : 'surukle', zorluk: ZOR[zor][0], rakipK: ZOR[zor][1] * (P && P.rakip || 1), araba: araba.ad, dokun: DOKUN }),
  oku() {
    const n = roadSamples[car.sampleIdx], ile = roadSamples[(car.sampleIdx + 12) % NUM_SAMPLES], a = Math.atan2(n.tan.x, n.tan.z), sar = q => Math.atan2(Math.sin(q), Math.cos(q));
    const fark = Math.max(...rakip.liste.map(q => q.s)) - oyuncuYol();
    return [raceTime, pointerActive || okP.size ? 1 : 0, parmakX, parmakY, steerInput, steerSmoothed, car.speed, (car.x - n.pos.x) * n.norm.x + (car.z - n.pos.z) * n.norm.z, sar(car.h - a), sar(Math.atan2(ile.tan.x, ile.tan.z) - a), oyuncuYol(), car.drifting ? 1 : 0, Math.max(0, car.boostTimer), Math.max(0, car.don), car.offroad ? 1 : 0, oyuncuSira(), kareSn, fark];
  }
});

// --- FIXED PHYSICS STEP ---
const FIXED_DT = 1 / 120;
let physicsAccum = 0, autoPilot = false;

function respawn() {
  const near = roadSamples[car.sampleIdx];
  car.x = near.pos.x; car.z = near.pos.z; car.y = 0; car.vy = 0;
  car.h = Math.atan2(near.tan.x, near.tan.z);
  car.vx = near.tan.x * 8; car.vz = near.tan.z * 8;
  car.speed = 8; car.fallTimer = 0; car.boostTimer = 0;
  car.drifting = false; car.driftTime = 0; car.driftCharge = 0;
}

// Yolu kendi izleyen surus (yaris bitince ve denemede)
function autoSteer() {
  const t = roadSamples[(car.sampleIdx + (P ? 9 : 11)) % NUM_SAMPLES].pos;
  let d = Math.atan2(t.x - car.x, t.z - car.z) - car.h;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return Math.max(-1, Math.min(1, -d * 2.5));
}

let yapay = false; // deneme surusu: skor tabloya gitmez
let testHiz = 1; // sadece deneme: yapay oyuncuyu kullanici seviyesine getirir
let bosSure = 0;
function stepPhysics(dt) {
  if (gameState === 'race') raceTime += dt;
  // Masadan dusme
  if (!P && (Math.abs(car.x) > TABLE_W * 0.5 || Math.abs(car.z) > TABLE_D * 0.5)) {
    car.vy -= 40 * dt;
    car.x += car.vx * dt; car.z += car.vz * dt; car.y += car.vy * dt;
    car.fallTimer += dt;
    if (car.fallTimer > 1.0) respawn();
    return;
  }

  stepCubes(dt);

  // Smooth steer input
  if (okMod() && !autoPilot && inputOverride === null) okAdim(dt);
  const rawSteer = (autoPilot || gameState === 'finish') ? autoSteer() : inputOverride !== null ? inputOverride : steerInput;
  // Telefon: parmak donus hizini degil, yola gore ACIYI secer. Parmak ortada = araba yolu izler; duvara yaklasinca aci kisilir.
  const yardim = DOKUN.YARDIM && touchMode && gameState === 'race' && !autoPilot && inputOverride === null;
  let hedefSteer = rawSteer;
  if (yardim) {
    bosSure = Math.abs(rawSteer) > 0.08 ? 0 : bosSure + dt; // hic cevirmeyen oyuncuya yardim zayiflar: oyun kendi kendini kazanmasin
    const etkin = 1 - Math.max(0, Math.min(1, bosSure - DOKUN.BOSTA));
    const n = roadSamples[car.sampleIdx], on = roadSamples[(car.sampleIdx + (etkin > 0.5 ? DOKUN.ILERI : 0)) % NUM_SAMPLES], yan = (car.x - n.pos.x) * n.norm.x + (car.z - n.pos.z) * n.norm.z;
    const pay = rawSteer * yan > 0 ? Math.max(0, Math.min(1, (WALL_LIMIT - Math.abs(yan)) / 3)) : 1;
    const kenar = Math.max(0, Math.abs(yan) - (WALL_LIMIT - 2.5)) / 2.5 * Math.sign(yan) * DOKUN.ITEK * etkin; // kenarda hafifce iceri iter
    let d = Math.atan2(on.tan.x, on.tan.z) - rawSteer * DOKUN.ACI * pay + kenar - car.h; d = Math.atan2(Math.sin(d), Math.cos(d));
    hedefSteer = Math.max(-1, Math.min(1, -d * (1.2 + (DOKUN.TUTUS - 1.2) * etkin)));
  }
  steerSmoothed += (hedefSteer - steerSmoothed) * (1 - Math.exp(-dt / (touchMode ? DOKUN.YUMUSAK : 0.07)));

  if (car.don > 0) { car.don -= dt; steerSmoothed = 0; } // muz / terlik: donerek yavaslar

  // Drift condition & timing
  const absSteer = Math.abs(yardim ? rawSteer : steerSmoothed); // kaymayi parmak baslatir
  if (!car.drifting && absSteer > (yardim ? DOKUN.KAYMA : 0.75) && car.speed > 16) {
    car.driftTime += dt;
    if (car.driftTime > 0.22) car.drifting = true;
  } else if (!car.drifting) {
    car.driftTime = 0;
  }

  if (car.drifting) {
    car.driftCharge += dt;
    if (absSteer < 0.3) { // Drift exit -> Boost!
      let bTime = 0;
      if (car.driftCharge >= 2.2) bTime = 1.4;
      else if (car.driftCharge >= 1.3) bTime = 0.9;
      else if (car.driftCharge >= 0.6) bTime = 0.5;
      if (bTime > 0) car.boostTimer = Math.max(car.boostTimer, bTime * araba.turbo);
      car.drifting = false; car.driftTime = 0; car.driftCharge = 0;
    }
  }

  // Turn rate (Steer right -> h DECREASES)
  const turnMult = !car.drifting ? 1.0 : touchMode ? 1 + 0.35 * Math.min(1, car.driftCharge / 0.25) : 1.35; // telefonda kayma yavas yavas baslar
  const speedScale = Math.min(1.0, Math.max(0.1, car.speed / 10));
  let turnRate = araba.donus * 1.1 * speedScale * steerSmoothed * turnMult;
  car.kaySon = car.drifting ? KAY.SON : Math.max(0, (car.kaySon || 0) - dt);
  if (car.drifting && car.speed > 10) { // burun fazla donmesin
    const gid = Math.atan2(car.vx, car.vz) - car.h, kopus = Math.atan2(Math.sin(gid), Math.cos(gid)); // saga donuste arti
    if (kopus * turnRate > 0) turnRate *= 1 - Math.min(1, Math.max(0, (Math.abs(kopus) - KAY.ACI) / 0.3));
  }
  car.h -= turnRate * dt;

  // Track progress & off-road check
  let bestDist = Infinity, bestIdx = car.sampleIdx;
  for (let offset = -8; offset <= 15; offset++) {
    const idx = (car.sampleIdx + offset + NUM_SAMPLES) % NUM_SAMPLES;
    const d = Math.hypot(car.x - roadSamples[idx].pos.x, car.z - roadSamples[idx].pos.z);
    if (d < bestDist) { bestDist = d; bestIdx = idx; }
  }
  car.sampleIdx = bestIdx;
  car.progress = bestIdx / NUM_SAMPLES;
  car.offroad = bestDist > (ROAD_W * 0.5);
  if (bestDist > 24) { respawn(); return; } // kestirme yok: kaldigi yere doner

  // Checkpoints & Laps
  if (gameState === 'race') {
    if (car.progress > 0.20 && car.progress < 0.35) check25 = true;
    if (car.progress > 0.45 && car.progress < 0.60) check50 = true;
    if (car.progress > 0.70 && car.progress < 0.85) check75 = true;
    if (car.sampleIdx < 10 && check25 && check50 && check75) {
      // Lap complete!
      const lapTime = raceTime - lapStartTime;
      if (lapTime < bestLap) bestLap = lapTime;
      currentLap++;
      check25 = check50 = check75 = false;
      lapStartTime = raceTime;
      if (currentLap > TUR) finishRace();
    }
    // Wrong way check
    const fwdX = Math.sin(car.h), fwdZ = Math.cos(car.h);
    const dot = fwdX * roadSamples[car.sampleIdx].tan.x + fwdZ * roadSamples[car.sampleIdx].tan.z;
    if (dot < -0.3) {
      wrongWayTimer += dt;
    } else {
      wrongWayTimer = Math.max(0, wrongWayTimer - dt * 2);
    }
  }

  // Boost timer
  if (car.boostTimer > 0) car.boostTimer -= dt;

  // Accel & Max Speed
  let targetMax = car.boostTimer > 0 ? 42 * HIZ_K : (car.offroad ? 27 : araba.hiz * HIZ_K * testHiz);
  if (car.don > 0) targetMax = 11;
  let accel = car.boostTimer > 0 ? 32 : (car.offroad ? 12 : araba.ivme * 1.1);

  // Split velocity into forward & lateral relative to heading
  const sinH = Math.sin(car.h), cosH = Math.cos(car.h);
  let fwdSpeed = car.vx * sinH + car.vz * cosH;
  let latSpeed = car.vx * cosH - car.vz * sinH;

  // Gaz: telefonda otomatik; PC'de yukari ok / W ya da fare basiliyken
  const gas = touchMode || autoPilot || gameState === 'finish' || inputOverride !== null || pointerActive || keys.KeyW || keys.ArrowUp;
  if (keys.KeyS || keys.ArrowDown) fwdSpeed = Math.max(0, fwdSpeed - 45 * dt);
  else if (!gas && car.boostTimer <= 0) fwdSpeed *= Math.exp(-0.9 * dt);
  else if (fwdSpeed < targetMax) fwdSpeed += accel * dt;
  else fwdSpeed -= (car.don > 0 ? 42 : car.offroad ? 18 : 15) * dt;

  // Lateral grip decay
  const onMilk = car.y < 0.1 && Math.hypot(car.x - puddle.pos.x, car.z - puddle.pos.z) < puddle.r;
  // Sute basinca: savrul, yalpala, sicrat
  if (onMilk && car.speed > 9) {
    if (car.sut <= 0) {
      car.sutYon = Math.abs(steerSmoothed) > 0.15 ? Math.sign(steerSmoothed) : Math.random() < 0.5 ? -1 : 1;
      latSpeed += car.sutYon * 6; playGuc('sut'); if (gameState === 'race') bildir('HOOOP!');
    }
    car.sut = 1.1; emitSparks(car.x + (Math.random() - 0.5) * 1.6, 0.25, car.z + (Math.random() - 0.5) * 1.6, SU_RENK);
  }
  if (car.sut > 0) { car.sut -= dt; car.h += Math.sin(car.sut * 11) * 1.3 * Math.min(1, car.sut) * dt * car.sutYon; }
  for (const q of rakip.liste) {
    if (q.sut > 0) q.sut -= dt;
    if (q.y < 0.1 && Math.hypot(q.x - puddle.pos.x, q.z - puddle.pos.z) < puddle.r) {
      if (!(q.sut > 0)) q.lv += (Math.random() < 0.5 ? -1 : 1) * 6;
      q.sut = 0.9; if (Math.random() < 0.3) emitSparks(q.x, 0.25, q.z, SU_RENK);
    }
  }
  const latDecay = car.sut > 0 ? 1.6 : car.drifting ? (touchMode && DOKUN.YARDIM ? DOKUN.TUTUNMA : KAY.TUT) : EVDE && car.z > -306 && !halida(car.x, car.z) ? 3.6 : 9.0; // parke kaygan, hali tutar
  const latOnce = latSpeed; latSpeed *= Math.exp(-latDecay * dt);
  if (car.kaySon > 0 && !(car.don > 0) && !(car.sut > 0) && fwdSpeed > 0 && fwdSpeed < targetMax) // kaymada hiz silinmesin, ileri donsun
    fwdSpeed = Math.min(targetMax, Math.sqrt(fwdSpeed * fwdSpeed + KAY.KORU * (latOnce * latOnce - latSpeed * latSpeed)));

  car.vx = fwdSpeed * sinH + latSpeed * cosH;
  car.vz = fwdSpeed * cosH - latSpeed * sinH;
  car.speed = Math.hypot(car.vx, car.vz);

  // Apply velocity
  car.x += car.vx * dt;
  car.z += car.vz * dt;

  // Boost pad trigger
  for (let b of boostPads) {
    if (Math.hypot(car.x - b.pos.x, car.z - b.pos.z) < 3.8) {
      car.boostTimer = Math.max(car.boostTimer, 0.6);
    }
  }

  // Ramp trigger & vertical physics
  for (let r of ramps) {
    if (Math.hypot(car.x - r.pos.x, car.z - r.pos.z) < 3.2 && car.y < 0.5 && car.speed > 14) {
      car.vy = 8.5 + car.speed * 0.15;
    }
  }

  if (car.y > 0 || car.vy > 0) {
    car.vy -= 34 * dt;
    car.y += car.vy * dt;
    if (car.y <= 0) {
      car.y = 0; car.vy = 0;
      car.squash = 0.35; // Squash on landing
      camShake = 0.35;
    }
  }
  car.squash += (0 - car.squash) * (1 - Math.exp(-dt / 0.1));

  // Korkuluk: yolda tut, hafif sektir, burnunu yola cevir
  const ws = roadSamples[car.sampleIdx];
  const lat = (car.x - ws.pos.x) * ws.norm.x + (car.z - ws.pos.z) * ws.norm.z;
  if (Math.abs(lat) > WALL_LIMIT) {
    const sg = Math.sign(lat), over = Math.abs(lat) - WALL_LIMIT;
    car.x -= ws.norm.x * sg * over; car.z -= ws.norm.z * sg * over;
    const out = (car.vx * ws.norm.x + car.vz * ws.norm.z) * sg; // duvara dogru hiz
    if (out > 0) {
      const keep = 1 - Math.min(0.35, out * 0.015);
      car.vx = (car.vx - ws.norm.x * sg * out * 1.3) * keep;
      car.vz = (car.vz - ws.norm.z * sg * out * 1.3) * keep;
      if (out > 5) { if (kayit && gameState === 'race') kayit.olay(raceTime, 'duvar', out); playBump(); camShake = Math.min(0.3, out * 0.015); }
    }
    let dh = Math.atan2(ws.tan.x, ws.tan.z) - car.h;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    car.h += dh * (1 - Math.exp(-6 * dt));
  }

  const darbe = rakip.adim(dt, car, gameState === 'finish' ? TUR * YOL_UZ : oyuncuYol(), raceTime, gameState === 'finish');
  if (gameState === 'race') guc.adim(dt);
  for (const e of engeller) e.adim(dt);
  if (darbe > 5 && kayit && gameState === 'race') kayit.olay(raceTime, 'rakip', darbe);
  if (darbe > 5) camShake = Math.max(camShake, Math.min(0.25, darbe * 0.015));

  // Decor colliders (bounce softly)
  for (let col of colliders) {
    const dx = car.x - col.x, dz = car.z - col.z;
    const dist = Math.hypot(dx, dz);
    const minDist = col.r + 1.2;
    if (dist < minDist) {
      const nx = dx / (dist || 1), nz = dz / (dist || 1);
      car.x = col.x + nx * minDist;
      car.z = col.z + nz * minDist;
      // Soft reflection & speed loss
      const vDot = car.vx * nx + car.vz * nz;
      if (vDot < 0) {
        car.vx = (car.vx - 1.4 * vDot * nx) * 0.65;
        car.vz = (car.vz - 1.4 * vDot * nz) * 0.65;
        if (kayit && gameState === 'race') kayit.olay(raceTime, 'esya', -vDot);
        playBump();
        camShake = 0.25;
      }
    }
  }

  // Visual tire marks & sparks
  if (car.sut > 0 && car.y < 0.1 && !car.drifting && (markTick = (markTick + 1) % 3) === 0) for (const k of [-0.8, 0.8])
    addTireMark(car.x - sinH * 0.7 + cosH * k, car.z - cosH * 0.7 - sinH * k, car.h, true);
  if (car.drifting && car.y < 0.1) {
    markTick = (markTick + 1) % 3;
    if (markTick === 0) for (const k of [-0.8, 0.8])
      addTireMark(car.x - sinH * 0.7 + cosH * k, car.z - cosH * 0.7 - sinH * k, car.h, car.sut > 0);
    let sparkCol = 0x00f3ff;
    if (car.driftCharge >= 2.2) sparkCol = 0xff2ad4;
    else if (car.driftCharge >= 1.3) sparkCol = 0xff8400;
    emitSparks(car.x - sinH * 1.1, 0.2, car.z - cosH * 1.1, sparkCol);
  }
}

// --- ACILIS: sokaktan on kapiya, oradan arabaya ---
let acilis = 0, gecis = 1;
try { if (sessionStorage.getItem('oyuncak_atla')) { acilis = 0.9999; sessionStorage.removeItem('oyuncak_atla'); } } catch (e) {}
const gecisP = new THREE.Vector3(), sonBakis = new THREE.Vector3(), SIS = [scene.fog.near, scene.fog.far];
const mahalle = mahalleKur(evKok, FINALDE ? [KAPI, KAPI_H - 90] : null, !BAHCEDE), gokRenk = new THREE.Color(mahalle.hava(hava)), icRenk = BAHCEDE || FINALDE ? gokRenk.clone() : scene.background.clone(), UZAK = BAHCEDE || FINALDE ? 4000 : 1500;
if (BAHCEDE || FINALDE) { scene.background.copy(gokRenk); scene.fog.color.copy(gokRenk); camera.far = UZAK; camera.updateProjectionMatrix(); }
// Gece gogu: sadece disarida (bahce, acilistaki mahalle, gezinti) gorunur
const geceGok = gokyuzuKur(scene);
const gokAyar = () => { geceGok.visible = hava === 'gece' && ((BAHCEDE || FINALDE) && camera.position.z < -306 || acilis < 5 / SON || !!(gez && gez.acik)); };
function havaDegis(m) { // bahcede gok rengi de degisir (eskiden oda rengi kaliyordu)
  hava = m; havaKur(hava, scene, hemiLight, dirLight); ev.hava(hava); gokRenk.set(mahalle.hava(hava)); camManzara();
  if (BAHCEDE || FINALDE) { icRenk.copy(gokRenk); scene.background.copy(gokRenk); scene.fog.color.copy(gokRenk); }
}
const camManzara = () => { if (!BAHCEDE) ev.manzara(...mahalle.cek(renderer, hemiLight, dirLight, gokRenk, Math.min(innerWidth, innerHeight) < 600 ? 512 : 768)); };
camManzara();
// Ucus duraklari: [kamera, baktigi yer]. 5. durak kapi esigi.
const DURAK = [[[-2062, 359, 2107], [0, 90, 1000]], [[-792, 250, 2150], [0, 70, 1000]], [[-60, 110, 1880], [0, 50, 1000]], [[0, 62, 1500], [0, 45, 900]], [[0, 66, 1190], [-20, 40, 700]],
  [[0, 72, 985], [-70, 30, 500]], [[-4, 78, 880], [-300, 20, 380]], [[-14, 82, 780], [-330, 10, 400]], [[-10, 84, 680], [240, 40, 330]], [[14, 84, 570], [250, 20, 250]], [[6, 82, 450], [20, 10, 0]],
  [[0, 84, 320], [0, 0, -20]], [[-12, 78, 215], [0, -4, 0]], [[-28, 58, 145], [5, 0, 40]], [[-30, 34, 103], [0, 0, 60]], [[0, 3, 60], [0, 0, 60]]];
if (EVDE) DURAK.splice(7, 99, [[-6, 74, 790], [-60, 0, 480]], [[-10, 30, 700], [-10, -60, 560]], [[-6, -55, 645], [0, -89, 600]], [[0, -86, 610], [0, -89, 600]]);
if (BAHCEDE) DURAK.splice(1, 99, [[-1050, 430, 1950], [0, 300, 700]], [[-430, 800, 1250], [0, 420, 200]], [[-90, 980, 420], [0, 150, -420]], [[40, 640, -260], [0, -110, -560]], [[95, 130, -500], [30, -112, -430]], [[100, -100, -410], [74, -113, -400]]);
if (EV_Y) for (const q of DURAK) for (const w of q) w[1] += EV_Y;
const [ucus, bakis] = [0, 1].map(i => new THREE.CatmullRomCurve3(DURAK.map(q => new THREE.Vector3(...q[i])), false, 'catmullrom', 0.5));
const SON = DURAK.length - 1, UCUS_SN = P ? 11 : 15, IC = EVDE ? 7 : BAHCEDE ? 4 : 10; // IC: kameranin piste indigi durak
const yumusak = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
function acilisKare(dt) {
  const adimT = Math.min(dt, 0.1); // yavas telefonda acilis uzamasin
  acilis = Math.min(1, acilis + adimT / UCUS_SN);
  const e = 1 - Math.pow(1 - acilis, 1.3), t = THREE.MathUtils.lerp(e, acilis, yumusak(0, 0.3, 1 - acilis)); // sonda yavaslar
  ucus.points[SON].copy(camera.position); bakis.points[SON].set(car.x, 0.4, car.z);
  bakis.points[SON - 1].set(car.x, 0.4, car.z);
  ucus.getPoint(t, camera.position); camera.lookAt(bakis.getPoint(t, sonBakis));
  mahalle.adim(t, adimT, BAHCEDE ? 0 : yumusak(3.1 / SON, 4.6 / SON, t));
  scene.background.lerpColors(gokRenk, icRenk, yumusak(5 / SON, 7 / SON, t)); scene.fog.color.copy(scene.background);
  const d = 1 - yumusak(IC / SON, 1, t); scene.fog.near = SIS[0] + 3200 * d; scene.fog.far = SIS[1] + 9000 * d;
  if (t > 6 / SON && !BAHCEDE) mahalle.goster(false);
  camera.near = t < (IC + 1) / SON ? 8 : 0.3; camera.far = BAHCEDE || t < 6 / SON ? 12000 : 2500; camera.updateProjectionMatrix();
  if (acilis >= 1) acilisBitir();
}
function acilisBitir() {
  acilis = 1; scene.fog.near = SIS[0]; scene.fog.far = SIS[1]; scene.background.copy(icRenk); scene.fog.color.copy(icRenk);
  camera.near = 0.3; camera.far = UZAK; camera.updateProjectionMatrix(); mahalle.goster(BAHCEDE); mahalle.kapat();
  menuPanel.style.visibility = 'visible'; menuPanel.style.opacity = 1; acilisYazi.style.opacity = 0;
}

// --- CAMERA & VISUALS ---
let camShake = 0;
const KAM = { pc: [9.2, 4.3, 62], dikey: [10.4, 5.2, 70], yatay: [7, 3.5, 56] }; // yaris kamerasi: uzaklik, yukseklik, gorus acisi (yatay = telefon yan)
const camTarget = new THREE.Vector3();
let smoothCamH = 0;

function updateVisuals(dt) {
  drawCubes();
  rakip.ciz(dt, gameState !== 'menu', camera.position);
  havaAdim(dt);
  dumanAdim(performance.now() / 1000);
  // Car position & orientation
  carGroup.position.set(car.x, car.y, car.z);
  carGroup.rotation.y = car.h;

  // Wind-up key spinning
  keyGroup.rotation.z += (car.speed * 0.4 + 1.5) * dt;

  // Wheel visuals
  wheels[0].rotation.y = -steerSmoothed * 0.5;
  wheels[1].rotation.y = -steerSmoothed * 0.5;
  const rollAngle = car.speed * dt * 3.5;
  wheels.forEach(w => w.children[0].rotation.x += rollAngle);

  // Body roll & landing squash
  const targetRoll = -steerSmoothed * (car.speed / 34) * 0.15;
  car.roll += (targetRoll - car.roll) * (1 - Math.exp(-dt / 0.08));
  carVisual.rotation.z = car.roll;
  carVisual.rotation.y = car.don > 0 ? (0.8 - car.don) / 0.8 * Math.PI * 4 : car.sut > 0 ? Math.sin(car.sut * 13) * 0.55 * Math.min(1, car.sut) : 0;
  guc.ciz(performance.now() / 1000, camera.position);
  for (const e of engeller) e.ciz();
  if (FINALDE && acilis >= 1) { // sadece gorulebilecek yerler cizilir
    const icte = car.z > 120; bahceG.visible = !icte; mahalle.goster(!icte); ev.salon(car.z > -430);
  }
  carVisual.scale.set(1 + car.squash * 0.5, 1 - car.squash, 1 + car.squash * 0.5);

  // Shadows follow car
  dirLight.position.set(car.x + 25, 40, car.z + 20);
  dirLight.target = carGroup;

  // Sparks update
  for (let s of sparks) {
    if (s.life > 0) {
      s.life -= dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.vy -= 12 * dt;
      s.mesh.scale.setScalar(s.life / 0.35);
      if (s.life <= 0) s.mesh.visible = false;
    }
  }

  // Camera Chase
  const isPortrait = window.innerHeight > window.innerWidth;
  const kam = KAM[isPortrait ? 'dikey' : window.innerHeight < 500 ? 'yatay' : 'pc'], targetFov = kam[2] + (car.boostTimer > 0 ? 9 : 0);
  camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-dt / 0.12));
  camera.updateProjectionMatrix();

  const cDist = kam[0];
  const cHeight = kam[1];

  // Smooth camera heading lag
  let diffH = car.h - smoothCamH;
  while (diffH > Math.PI) diffH -= Math.PI * 2;
  while (diffH < -Math.PI) diffH += Math.PI * 2;
  smoothCamH += diffH * (1 - Math.exp(-dt / 0.14));

  const behindX = car.x - Math.sin(smoothCamH) * cDist;
  const behindZ = car.z - Math.cos(smoothCamH) * cDist;
  camera.position.set(behindX, car.y + cHeight, behindZ);

  // Screen shake
  if (camShake > 0) {
    camera.position.x += (Math.random() - 0.5) * camShake;
    camera.position.y += (Math.random() - 0.5) * camShake;
    camShake = Math.max(0, camShake - dt * 1.5);
  }

  camTarget.set(car.x + Math.sin(car.h) * 4, car.y + 1.2, car.z + Math.cos(car.h) * 4);
  camera.lookAt(camTarget);
  if (gameState === 'menu') { // vitrin: arabanin cevresinde don
    const a = car.h + 0.6 + performance.now() / 1000 * 0.45, d = isPortrait ? 7.6 : 6.2;
    camera.position.set(car.x + Math.sin(a) * d, 2.7, car.z + Math.cos(a) * d);
    camera.lookAt(car.x, isPortrait ? 0.5 : 0.35, car.z);
    if (acilis < 1) acilisKare(dt);
  } else if (acilis < 1) acilisBitir();
  if (gecis < 1) { // vitrinden yaris kamerasina yumusak gecis
    gecis = Math.min(1, gecis + dt / 1.3);
    const e = gecis * gecis * (3 - 2 * gecis);
    camera.position.lerpVectors(gecisP, camera.position, e); camera.position.y += Math.sin(e * Math.PI) * 3.5;
    camera.lookAt(sonBakis.set(car.x, 0.35, car.z).lerp(camTarget, e));
  }

  // Audio update
  if (sesler && !isMuted) sesler.surus(car.speed, gameState === 'race', car.boostTimer > 0, car.drifting ? Math.min(1, 0.4 + car.driftCharge * 0.5) : 0);
}

// --- CONTROLS ---
let pointerActive = false, activePtrId = null, startClientX = 0, anchorClientX = 0;
// Telefon ayari: EN = tam direksiyon icin parmak yolu (ekran enine orani), EGRI = ortada yumusaklik, BOS = titreme payi (piksel)
// Kayma: KORU = yana giden hizin ileriye aktarilan payi, ACI = burnun gidis yonunden en fazla kopusu, SON = kaymadan sonra etki suresi
const KAY = { KORU: 0.5, ACI: 0.35, SON: 0.8, TUT: 2.6 };
const DOKUN = { EN: 0.19, EGRI: 1.15, BOS: 3, YUMUSAK: 0.05, BEKLE: 400, YARDIM: true, ACI: 0.42, TUTUS: 6, ILERI: 3, ITEK: 0.2, BOSTA: 1.2, KAYMA: 0.92, TUTUNMA: 4 }; // ACI = tam cevirince yola gore aci (radyan), TUTUS = yolu izleme gucu
let birakT = -1e9, birakDx = 0, birakSay = 0, dugmeyeGitti = false; // parmak kalkinca direksiyon DOKUN.BEKLE ms son yonunu korur; o surede yeniden dokunmak silahi atar

// Oklu kontrol: ekranin alt sol yarisi = sola, alt sag yarisi = saga (oklar sadece gorunur, dokunma alani daha genis)
let oklu = true; try { oklu = localStorage.getItem('oyuncak_kontrol') !== 'surukle'; } catch (e) {}
const OK = { GUC: 0.4, UZUN: 1.2, DOLUS: 0.12, BOSALIS: 0.1, TUT: 380 }; // GUC = normal basista cevirme, UZUN sn basili tutunca tam cevirme (kayma); // tam cevirmeye / birakmaya giden sure (sn); silaha uzanirken yonun korundugu sure (ms)
const okP = new Map(); let okDeger = 0, okBasili = 0, okSon = [0, -1e9], okTut = [0, -1e9];
const okMod = () => oklu && touchMode;
const okYonu = () => { const y = okP.size ? [...okP.values()].pop() : performance.now() < okTut[1] ? okTut[0] : 0; return y; };
function okAdim(dt) { const y = okYonu(); okBasili = y && y * okDeger >= 0 ? okBasili + dt : 0; const h = y * (okBasili > OK.UZUN ? 1 : OK.GUC), hiz = dt / (h && h * okDeger >= 0 ? OK.DOLUS : OK.BOSALIS); okDeger += Math.max(-hiz, Math.min(hiz, h - okDeger)); steerInput = okDeger; }
const okBirak = () => { okP.clear(); okDeger = 0; okSon = [0, -1e9]; okTut = [0, -1e9]; };

window.addEventListener('pointerdown', e => {
  initAudio();
  if (e.target.closest?.('button')) return;
  if (e.pointerType !== 'mouse' && oklu) {
    touchMode = true; parmakX = e.clientX; parmakY = e.clientY;
    if (gameState !== 'menu' && !durdu && e.clientY > innerHeight * 0.4) okP.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1);
    return;
  }
  if (pointerActive) { if (e.pointerType !== 'mouse') gucKullan(); return; } // ikinci parmakla dokunmak da atar
  pointerActive = true;
  touchMode = e.pointerType !== 'mouse';
  activePtrId = e.pointerId;
  startClientX = anchorClientX = parmakX = e.clientX; parmakY = e.clientY;
  if (touchMode && performance.now() - birakT < DOKUN.BEKLE) { anchorClientX = e.clientX - birakDx; if (!dugmeyeGitti) gucKullan(); } // kaldirip dokun: yon degismez, silah gider
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});

window.addEventListener('pointermove', e => {
  if (okP.has(e.pointerId)) { okP.set(e.pointerId, e.clientX < innerWidth / 2 ? -1 : 1); parmakX = e.clientX; parmakY = e.clientY; return; }
  if (!pointerActive || e.pointerId !== activePtrId) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) { endPointer(e); return; } // tus disarida birakilmis
  parmakX = e.clientX; parmakY = e.clientY;
  const parmak = e.pointerType !== 'mouse', lockRange = Math.min(window.innerWidth, 500) * (parmak ? DOKUN.EN : 0.16);
  let dx = e.clientX - anchorClientX;

  // Dragging right -> steer > 0 (turns right: h decreases)
  let raw = dx / lockRange;
  if (raw > 1) {
    anchorClientX = e.clientX - lockRange;
    raw = 1;
  } else if (raw < -1) {
    anchorClientX = e.clientX + lockRange;
    raw = -1;
  }
  if (parmak) { const b = DOKUN.BOS / lockRange, m = Math.max(0, Math.abs(raw) - b) / (1 - b); raw = Math.sign(raw) * Math.pow(m, DOKUN.EGRI); }
  steerInput = raw;
});

const tusYonu = () => { steerInput = (keys['KeyA'] || keys['ArrowLeft']) ? -1 : (keys['KeyD'] || keys['ArrowRight']) ? 1 : 0; };
function yonuKoru() { birakT = performance.now(); const no = ++birakSay; setTimeout(() => { if (!pointerActive && no === birakSay) tusYonu(); }, DOKUN.BEKLE); }
function endPointer(e) {
  if (okP.has(e.pointerId)) { okSon = [okP.get(e.pointerId), performance.now()]; okP.delete(e.pointerId); return; }
  if (e.pointerId === activePtrId) {
    pointerActive = false;
    activePtrId = null;
    if (e.pointerType === 'mouse') { tusYonu(); return; }
    birakDx = e.clientX - anchorClientX; dugmeyeGitti = false; yonuKoru();
  }
}
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);

window.addEventListener('keydown', e => {
  initAudio();
  keys[e.code] = true;
  touchMode = false;
  if (e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'Space' && gameState === 'race') { e.preventDefault(); if (!e.repeat) gucKullan(); }
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') steerInput = -1;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') steerInput = 1;
});
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; pointerActive = false; activePtrId = null; steerInput = 0; okBirak(); });
window.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (!pointerActive) {
    steerInput = (keys['KeyA'] || keys['ArrowLeft']) ? -1 : (keys['KeyD'] || keys['ArrowRight']) ? 1 : 0;
  }
});

// --- UI & STYLES ---
const ui = document.getElementById('ui');
const style = document.createElement('style');
style.textContent = `
  #ui { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; user-select: none; color: #fff; text-shadow: 0 2px 4px rgba(0,0,0,0.5); }
  .btn { pointer-events: auto; background: #ff4757; color: #fff; border: 0; padding: 14px 34px; font-size: 20px; font-weight: 800; border-radius: 999px; cursor: pointer; box-shadow: 0 6px 18px rgba(255,71,87,0.4); transform: scale(1); transition: transform 0.1s; }
  .btn:active { transform: scale(0.95); }
  .ok { padding: 12px 16px; font-size: 20px; background: rgba(0,0,0,0.45); box-shadow: none; }
  .kucuk { padding: 9px 16px; font-size: 14px; background: rgba(0,0,0,0.45); box-shadow: none; }
  .btn:disabled { background: #77707a; box-shadow: none; cursor: default; }
  .ok-dugme { position: absolute; bottom: 24px; width: 104px; height: 104px; border-radius: 50%; box-sizing: border-box; border: 3px solid rgba(255,255,255,0.45); background: rgba(30,20,40,0.16); display: none; pointer-events: none; }
  .ok-dugme svg { display: block; margin: 24px auto; opacity: 0.7; }
  .ok-dugme.basili { background: rgba(255,255,255,0.32); border-color: #fff; }
  .oklu .ok-dugme { display: block; }
  .oklu .drift-bar-wrap { width: 34vw; max-width: 220px; bottom: 34px; }
  @media (max-height: 500px) { .oklu #harita { top: 12px !important; right: 196px !important; } .oklu #durBtn { right: 136px !important; } .oklu .ok-dugme { bottom: 16px; } }
  #mIc { width: 100%; max-width: 480px; } @media (max-width: 480px) { #mOyna .kucuk { padding: 9px 12px; font-size: 13px; } }
  #fBtn { display: flex; flex-direction: column; align-items: center; }
  @media (max-height: 500px) and (orientation: landscape) { /* telefon yatay: baslik ve araba solda, dugmeler sagda, ortada araba gorunur */
    #menuPanel { flex-direction: row !important; padding: 8px max(16px, env(safe-area-inset-right)) 8px max(16px, env(safe-area-inset-left)) !important; background: linear-gradient(90deg, rgba(20,10,5,0.7), transparent 45%, transparent 55%, rgba(20,10,5,0.7)) !important; }
    #mBaslik { position: absolute; top: 8px; left: max(16px, env(safe-area-inset-left)); width: min(290px, 40vw); }
    #mBaslik h1 { font-size: 25px !important; margin-bottom: 4px !important; }
    #mBaslik h1 + div { font-size: 14px !important; padding: 2px 12px !important; }
    #mIc { display: contents; }
    #mAraba { width: min(290px, 40vw); align-self: flex-end; }
    #mAraba #arAd { font-size: 19px !important; } #mAraba #arSoz { font-size: 12px !important; } #mAraba #arOz { font-size: 10px !important; gap: 6px !important; } #mAraba .ok { padding: 9px 12px; }
    #mOyna { width: min(290px, 40vw); }
    #mOyna #startBtn { margin: 0 0 8px !important; padding: 10px 34px; }
    #mOyna .kucuk, #pistler .btn { padding: 6px 11px !important; font-size: 12.5px !important; } #mOyna > div { gap: 6px !important; } #gezBtn { display: none; }
    #mOyna p { display: none; }
    #durPanel { flex-direction: row !important; flex-wrap: wrap; align-content: center; } #durPanel h2 { width: 100%; font-size: 26px !important; margin: 0 !important; }
    #finishPanel { flex-direction: row !important; gap: 36px; padding: 8px 20px; } #finishPanel h2 { font-size: 24px !important; margin: 0 0 6px !important; } #finishStats { font-size: 14px !important; margin: 0 !important; line-height: 1.4 !important; } #finishStats > div[style*='italic'] { display: none; }
    #fBtn .btn { padding: 11px 26px !important; font-size: 17px !important; }
  }
  .center-modal { box-sizing: border-box; position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; background: rgba(0,0,0,0.35); text-align: center; padding: 20px; }
  .hud { position: absolute; inset: 0; pointer-events: none; }
  .drift-bar-wrap { position: absolute; bottom: ${touchMode ? 72 : 32}px; left: 50%; transform: translateX(-50%); width: 220px; height: 12px; background: rgba(0,0,0,0.4); border-radius: 8px; overflow: hidden; border: 2px solid rgba(255,255,255,0.6); }
  .drift-bar { width: 0%; height: 100%; background: #00f3ff; transition: background 0.2s; }
  .speed-lines { position: absolute; inset: 0; pointer-events: none; opacity: 0; background: radial-gradient(circle, transparent 50%, rgba(255,255,255,0.4) 100%); transition: opacity 0.2s; }
`;
document.head.appendChild(style);

ui.innerHTML = `
  <div id="speedLines" class="speed-lines"></div>
  <div class="hud" id="hud" style="display:none;">
    <div style="position:absolute; top:20px; left:24px; font-size:24px; font-weight:800;" id="hudLap">${TUR === 1 ? C('FİNAL') : C('TUR ') + '1/' + TUR}</div>
    <div style="position:absolute; top:48px; left:24px; font-size:46px; font-weight:900; line-height:1.1;" id="hudSira">4.</div>
    <div style="position:absolute; top:20px; left:50%; transform:translateX(-50%); font-size:26px; font-weight:800;" id="hudTime">00:00.0</div>
    <div style="position:absolute; top:54px; left:50%; transform:translateX(-50%); color:#ff3838; font-size:22px; font-weight:900; display:none;" id="hudWrong">${C('TERS YÖN!')}</div>
    <canvas id="harita" style="position:absolute; top:66px; right:14px; width:min(190px,36vmin); height:min(190px,36vmin); pointer-events:none;"></canvas>
    <div id="bildirim" style="position:absolute; top:24%; left:0; right:0; text-align:center; font-size:34px; font-weight:900; color:#ffe14d; opacity:0; transition:opacity .2s;"></div>
    <button id="gucBtn" style="position:absolute; right:max(18px, env(safe-area-inset-right)); bottom:26px; width:96px; height:96px; border-radius:50%; border:4px solid #fff; background:rgba(30,20,40,0.45); pointer-events:auto; touch-action:none; display:none; padding:0; color:#fff; font:900 12px system-ui; line-height:1.1;"></button>
    <div class="ok-dugme" id="okSol" style="left:max(12px, env(safe-area-inset-left));"><svg viewBox="0 0 50 50" width="50" height="50"><path d="M32 8L14 25L32 42" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    <div class="ok-dugme" id="okSag" style="right:max(12px, env(safe-area-inset-right));"><svg viewBox="0 0 50 50" width="50" height="50"><path d="M18 8L36 25L18 42" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
    <div class="drift-bar-wrap"><div id="driftFill" class="drift-bar"></div></div>
    <button id="durBtn" class="btn" aria-label="${C('Durdur')}" style="position:absolute; top:12px; right:14px; width:48px; height:48px; padding:0; background:rgba(0,0,0,0.4); border:2px solid #fff; box-shadow:none;"><svg viewBox="0 0 24 24" width="22" height="22" style="display:block; margin:auto; pointer-events:none;"><path d="M7 5v14M17 5v14" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg></button>
  </div>
  <div id="menuPanel" class="center-modal" style="justify-content:space-between; background:linear-gradient(rgba(20,10,5,0.55), transparent 32%, transparent 48%, rgba(20,10,5,0.75)); padding:14px 16px max(16px, env(safe-area-inset-bottom));">
    <div id="mBaslik">
      <h1 style="font-size:clamp(28px, 7vmin, 42px); margin:0 0 6px; font-weight:900; letter-spacing:1px; line-height:1.05;">DINNER CAN WAIT<div style="font-size:0.5em; color:#ffd93d; letter-spacing:3px; margin-top:4px;">RACE FIRST</div></h1>
      <div style="display:inline-block; background:rgba(0,0,0,0.4); border-radius:99px; padding:5px 16px; font-weight:800; font-size:18px;">🍪 <span id="kurSayi"></span></div>
    </div>
    <div id="mIc">
      <div id="mAraba" style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <button class="btn ok" id="onceki" aria-label="${C('Önceki araba')}">◀</button>
        <div style="flex:1; min-width:0;">
          <div id="arAd" style="font-size:24px; font-weight:900;"></div>
          <div id="arSoz" style="font-size:14px; margin:2px 0 6px;"></div>
          <div id="arOz" style="font-size:12px; font-weight:700; display:flex; gap:10px; justify-content:center;"></div>
        </div>
        <button class="btn ok" id="sonraki" aria-label="${C('Sonraki araba')}">▶</button>
      </div>
      <div id="mOyna">
      <button class="btn" id="startBtn" style="margin:12px 0 10px;">${C('BAŞLA')}</button>
      <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:center;">
        <div id="pistler" style="display:flex; flex-wrap:wrap; gap:6px; justify-content:center; width:100%;"></div>
        <button class="btn kucuk" id="skorBtn">${C('SKORLAR')}</button>
        <button class="btn kucuk" id="havaBtn">${C('HAVA: ') + C(HAVA[hava])}</button>
        <button class="btn kucuk" id="zorBtn"></button>
        <button class="btn kucuk" id="kontrolBtn" style="display:${touchMode ? 'inline-block' : 'none'};"></button>
        <button class="btn kucuk" id="dilBtn">${C('DİL: TÜRKÇE')}</button>
        <button class="btn kucuk" id="tamBtn" style="display:none;">${C('TAM EKRAN')}</button>
      </div>
      <p style="font-size:12px; margin:10px 0 0; line-height:1.4; opacity:0.95;">${touchMode ? '<span id="kontrolIpucu"></span>' : C('Yukarı ok: gaz. Aşağı ok: fren. Sağ ve sol ok: dönüş. Space: silahı at.')} ${C('Uzun çevir: kayar, bırakınca hızlanır.')}</p>
      </div>
    </div>
  </div>
  <div id="countPanel" class="center-modal" style="display:none;">
    <div id="countText" style="font-size:84px; font-weight:900; color:#fffa65;">3</div>
    <div id="countIpucu" style="font-size:19px; font-weight:800; line-height:1.5; margin-top:8px; text-shadow:0 2px 6px #000;"></div>
  </div>
  <div id="durPanel" class="center-modal" style="display:none; background:rgba(20,10,5,0.6); pointer-events:auto; gap:12px;">
    <h2 style="font-size:36px; font-weight:900; margin:0 0 8px;">${C('DURDU')}</h2>
    <button class="btn" id="devamBtn" style="background:#2f9e5a; box-shadow:none; min-width:230px;">${C('DEVAM ET')}</button>
    <button class="btn" id="bastanBtn" style="min-width:230px;">${C('BAŞTAN BAŞLA')}</button>
    <button class="btn" id="durMenuBtn" style="min-width:230px; background:rgba(0,0,0,0.45); box-shadow:none;">${C('MENÜ')}</button>
    <button class="btn" id="muteBtn" style="min-width:230px; background:rgba(0,0,0,0.45); box-shadow:none;">${C('SES: AÇIK')}</button>
  </div>
  <div id="finishPanel" class="center-modal" style="display:none;">
    <div><h2 style="font-size:36px; font-weight:900; margin-bottom:12px;">${C('BİTTİ!')}</h2>
    <div id="finishStats" style="font-size:20px; margin-bottom:24px; line-height:1.6;"></div></div>
    <div id="fBtn"><button class="btn" id="restartBtn">${C('TEKRAR')}</button>
    <button class="btn" id="pistGit" style="display:none; margin-top:12px; background:#2f9e5a;"></button>
    <button class="btn" id="menuBtn" style="margin-top:12px; padding:9px 20px; font-size:15px; background:rgba(0,0,0,0.45); box-shadow:none;">${C('ARABALAR')}</button>
    <button class="btn" id="fSkorBtn" style="margin-top:12px; padding:9px 20px; font-size:15px; background:#d98a1f; box-shadow:none;">${C('SKOR TABLOSU')}</button></div>
  </div>
`;

const hud = document.getElementById('hud');
const hudLap = document.getElementById('hudLap');
const gucBtn = document.getElementById('gucBtn'), bildirim = document.getElementById('bildirim');
gucBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); gucKullan();
  if (okMod() && !okP.size && performance.now() - okSon[1] < OK.TUT) okTut = [okSon[0], performance.now() + OK.TUT]; // oktan silaha uzandi: yon korunur
  if (!pointerActive && performance.now() - birakT < DOKUN.BEKLE) { dugmeyeGitti = true; yonuKoru(); } // suren parmak dugmeye uzandi: geri donene kadar yon korunur
});
let gucYazi = null, bildirT = 0;
function gucBoy() {
  const o = okMod(), kisa = innerHeight < 500; gucBtn.style.width = gucBtn.style.height = o ? (kisa ? '96px' : '112px') : touchMode ? '128px' : '96px';
  gucBtn.style.bottom = o ? (kisa ? '128px' : '142px') : touchMode ? '112px' : '26px'; gucBtn.style.right = `max(${o ? (kisa ? 16 : 8) : touchMode ? 8 : 18}px, env(safe-area-inset-right))`;
  gucBtn.style.background = touchMode ? 'rgba(30,20,40,0.22)' : 'rgba(30,20,40,0.45)'; gucBtn.style.borderColor = touchMode ? 'rgba(255,255,255,0.6)' : '#fff'; gucBtn.style.textShadow = '0 1px 3px rgba(0,0,0,0.8)';
}
window.addEventListener('resize', gucBoy);
const okSol = document.getElementById('okSol'), okSag = document.getElementById('okSag');
function okHud() { const y = okYonu(); hud.classList.toggle('oklu', okMod()); okSol.classList.toggle('basili', y < 0); okSag.classList.toggle('basili', y > 0); }
function gucHud() {
  okHud();
  const ok = car.guc === 'corba' ? '▼ ' : car.guc === 'muz' || car.guc === 'terlik' || car.guc === 'oklava' ? (guc.yonu(car) < 0 ? '▼ ' : '▲ ') : '';
  const k = car.guc ? car.guc + touchMode + ok : '';
  if (k === gucYazi) return;
  gucYazi = k; gucBtn.style.display = k ? 'block' : 'none'; gucBoy();
  if (k) gucBtn.innerHTML = `<div style="pointer-events:none${touchMode ? ';transform:scale(1.25)' : ''}">${GUC[car.guc].ikon}<br>${ok}${C(GUC[car.guc].ad)}${touchMode ? '<br><span style="font-size:10px;opacity:.85">' + C('DOKUN') + '</span>' : ''}</div>`;
}
function bildir(m) { bildirim.textContent = C(m); bildirim.style.opacity = 1; clearTimeout(bildirT); bildirT = setTimeout(() => { bildirim.style.opacity = 0; }, 1300); }
const hudSira = document.getElementById('hudSira');
const hudTime = document.getElementById('hudTime');
const hudWrong = document.getElementById('hudWrong');
const driftFill = document.getElementById('driftFill');
const speedLines = document.getElementById('speedLines');
const menuPanel = document.getElementById('menuPanel');
// Tam ekran: telefonda tarayici cubuklarini gizler (iPhone desteklemez, orada dugme cikmaz)
{ const tb = document.getElementById('tamBtn');
  if (touchMode && document.fullscreenEnabled) {
    tb.style.display = 'inline-block';
    tb.addEventListener('click', () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => {}); });
    document.addEventListener('fullscreenchange', () => { tb.textContent = document.fullscreenElement ? C('TAM EKRANDAN ÇIK') : C('TAM EKRAN'); });
  } }
const acilisYazi = document.createElement('div');
acilisYazi.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:clamp(38px,11vmin,84px);font-weight:900;letter-spacing:2px;transition:opacity .5s;';
acilisYazi.innerHTML = '<div style="line-height:1.02;padding:0 12px;">DINNER CAN WAIT<div style="font-size:0.46em;color:#ffd93d;letter-spacing:5px;margin-top:8px;">RACE FIRST</div></div><div style="position:absolute;bottom:26px;left:0;right:0;font-size:14px;letter-spacing:0;font-weight:700;">' + C('Geçmek için dokun') + '</div>'; ui.appendChild(acilisYazi);
menuPanel.style.cssText += 'visibility:hidden;opacity:0;transition:opacity .5s;';
if (acilis > 0.99) acilisYazi.style.display = 'none'; // pist degisince acilis atlanir
setTimeout(() => { acilisYazi.style.opacity = 0; }, 3000);
for (const o of ['pointerdown', 'keydown']) window.addEventListener(o, () => { if (acilis > 0 && acilis < 1) acilisBitir(); }); // dokununca atla
const countPanel = document.getElementById('countPanel');
const countText = document.getElementById('countText');
const skor = skorKur({ kok: ui, pistler: PISTLER, adlar: PIST_AD, pist: PIST }); for (const b of ['skorBtn', 'fSkorBtn']) document.getElementById(b).addEventListener('click', e => { e.currentTarget.blur(); skor.ac(); });
document.getElementById('dilBtn').addEventListener('click', dilDegis);
const finishPanel = document.getElementById('finishPanel');
const finishStats = document.getElementById('finishStats');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
// --- KUCUK HARITA: yol bir kez cizilir, arabalar her karede ustune konur
const harita = document.getElementById('harita'), HB = 300, hYol = document.createElement('canvas');
harita.width = harita.height = hYol.width = hYol.height = HB;
const hOrta = (() => {
  const X = roadSamples.map(q => q.pos.x), Z = roadSamples.map(q => q.pos.z), a = Math.min(...X), b = Math.max(...X), c = Math.min(...Z), d = Math.max(...Z);
  return { x: (a + b) / 2, z: (c + d) / 2, k: (HB - 56) / Math.max(b - a, d - c) };
})();
const hNokta = (x, z) => [HB / 2 + (x - hOrta.x) * hOrta.k, HB / 2 + (z - hOrta.z) * hOrta.k];
{
  const g = hYol.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  g.beginPath(); roadSamples.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...hNokta(q.pos.x, q.pos.z))); g.closePath();
  g.strokeStyle = 'rgba(20,14,30,0.6)'; g.lineWidth = 24; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.92)'; g.lineWidth = 12; g.stroke();
  const q = roadSamples[0], [x, y] = hNokta(q.pos.x, q.pos.z); // bitis cizgisi
  g.lineCap = 'butt'; g.strokeStyle = '#111'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - q.norm.x * 13, y - q.norm.z * 13); g.lineTo(x + q.norm.x * 13, y + q.norm.z * 13); g.stroke();
}
const hRenk = rakip.liste.map(q => '#' + new THREE.Color(q.renk ?? { BABAANNE: 0x8e44ad, DEDE: 0x2e9e5b }[q.ad] ?? 0x2f7fe0).getHexString());
function haritaCiz() {
  const g = harita.getContext('2d'); g.clearRect(0, 0, HB, HB); g.drawImage(hYol, 0, 0); g.strokeStyle = '#fff'; g.lineWidth = 4;
  rakip.liste.forEach((q, i) => { const [x, y] = hNokta(q.x, q.z); g.fillStyle = hRenk[i]; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.stroke(); });
  const [x, y] = hNokta(car.x, car.z); // oyuncu: gittigi yonu gosteren ok
  g.save(); g.translate(x, y); g.rotate(Math.atan2(Math.cos(car.h), Math.sin(car.h))); g.fillStyle = '#ff2f3f'; g.lineWidth = 5; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(22, 0); g.lineTo(-14, 15); g.lineTo(-7, 0); g.lineTo(-14, -15); g.closePath(); g.stroke(); g.fill(); g.restore();
}
const kontrolBtn = document.getElementById('kontrolBtn');
function kontrolYaz() {
  kontrolBtn.textContent = C('KONTROL: ') + C(oklu ? 'OKLAR' : 'SÜRÜKLE'); const p = document.getElementById('kontrolIpucu');
  if (p) p.textContent = oklu ? C('Oklara bas: dönüş. Sağ okun üstündeki düğme: silahı at.') : C('Sağa sola sürükle: dönüş. Düğmeye bas ya da parmağını kaldırıp hemen dokun: silahı at.');
}
kontrolBtn.addEventListener('click', () => { kontrolBtn.blur(); oklu = !oklu; okBirak(); steerInput = 0; try { localStorage.setItem('oyuncak_kontrol', oklu ? 'ok' : 'surukle'); } catch (e) {} kontrolYaz(); gucBoy(); });
kontrolYaz();
const muteBtn = document.getElementById('muteBtn');

muteBtn.addEventListener('click', () => {
  isMuted = !isMuted;
  muteBtn.blur();
  muteBtn.textContent = isMuted ? C('SES: KAPALI') : C('SES: AÇIK');
  if (isMuted && actx) actx.suspend();
  else if (actx && !durdu) actx.resume();
});

// --- DURDURMA: dugme, Esc ya da P; baska uygulamaya gecince kendiliginden ---
const durPanel = document.getElementById('durPanel');
function durdur(v) {
  if (v === durdu || (v && gameState !== 'race' && gameState !== 'countdown')) return;
  durdu = v; durPanel.style.display = v ? 'flex' : 'none';
  for (const k in keys) keys[k] = false; pointerActive = false; activePtrId = null; steerInput = 0; birakT = -1e9; okBirak();
  if (actx) { if (v) actx.suspend(); else if (!isMuted) actx.resume(); }
}
document.getElementById('durBtn').addEventListener('click', e => { e.currentTarget.blur(); durdur(true); });
document.getElementById('devamBtn').addEventListener('click', e => { e.currentTarget.blur(); durdur(false); });
document.getElementById('bastanBtn').addEventListener('click', e => { e.currentTarget.blur(); durdur(false); startCountdown(); });
document.getElementById('durMenuBtn').addEventListener('click', e => { e.currentTarget.blur(); durdur(false); document.getElementById('menuBtn').click(); });
window.addEventListener('keydown', e => { if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && !(gez && gez.acik)) durdur(!durdu); });

document.getElementById('menuBtn').addEventListener('click', () => { startCountdown(); gameState = 'menu'; countPanel.style.display = 'none'; menuPanel.style.display = 'flex'; arabaGoster(yeniAraba >= 0 ? yeniAraba : arabaNo); yeniAraba = -1; garajYaz(); });
startBtn.addEventListener('click', () => startCountdown());
// Zorluk: secim hatirlanir
const ZOR = [['KOLAY', 0.87, 0.04], ['NORMAL', 0.98, 0.12], ['ZOR', 1.08, 0.18]];
let zor = 1;
try { zor = ZOR[+localStorage.getItem('oyuncak_yaris_zorluk')] && localStorage.getItem('oyuncak_yaris_zorluk') !== null ? +localStorage.getItem('oyuncak_yaris_zorluk') : 1; } catch (e) {}
function zorlukYaz() { document.getElementById('zorBtn').textContent = C('ZORLUK: ') + C(ZOR[zor][0]); rakip.zorlukKur(ZOR[zor][1] * (P && P.rakip || 1), ZOR[zor][2]); } // [ad, rakip hizi, geriden kovalama]; P.rakip: genis pistlerde oyuncu hizli, rakipler de oyle
zorlukYaz();
document.getElementById('zorBtn').addEventListener('click', () => { zor = (zor + 1) % 3; try { localStorage.setItem('oyuncak_yaris_zorluk', zor); } catch (e) {} zorlukYaz(); });
document.getElementById('havaBtn').addEventListener('click', e => {
  const l = Object.keys(HAVA); havaDegis(l[(l.indexOf(hava) + 1) % l.length]);
  e.target.textContent = C('HAVA: ') + C(HAVA[hava]);
});
restartBtn.addEventListener('click', () => { yeniAraba = -1; startCountdown(); });

// Pist secme: salon, mutfakta ilk 3'e girince acilir
function pistAc(ad) { yazK('pist', ad); try { sessionStorage.setItem('oyuncak_atla', '1'); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('pist'); location.href = u.href; }
const pistYaz = () => PISTLER.forEach((ad, i) => {
  const b = pistDugme[i], acik = i === 0 || ad === PIST || oku(ad, 0);
  b.textContent = (acik ? '' : '🔒 ') + C(PIST_AD[ad]); b.style.background = ad === PIST ? '#2f9e5a' : ''; b.style.opacity = acik ? 1 : 0.7;
});
const pistDugme = PISTLER.map((ad, i) => {
  const b = document.createElement('button'); b.className = 'btn kucuk'; document.getElementById('pistler').appendChild(b);
  b.addEventListener('click', () => { if (ad === PIST) return; if (i === 0 || oku(ad, 0)) return pistAc(ad); b.textContent = EN ? 'Top 3 in ' + ['', 'Kitchen', 'Living Room', 'Garden'][i] : ['', 'Mutfakta', 'Salonda', 'Bahçede'][i] + " ilk 3'e gir"; setTimeout(pistYaz, 2600); });
  return b;
});
pistYaz();
document.getElementById('pistGit').addEventListener('click', () => pistAc(PISTLER[PISTLER.indexOf(PIST) + 1]));
// Araba secme ekrani
function garajYaz() {
  const q = ARABALAR[bakilan], acik = q.gerek <= kurabiyem, cubuk = (ad, v) => `<span>${ad}<span style="display:block;width:min(64px,12vw);height:7px;border-radius:9px;background:rgba(255,255,255,0.3);overflow:hidden;margin-top:2px;"><span style="display:block;height:100%;width:${Math.round(v * 100)}%;background:#ffd93d;"></span></span></span>`;
  document.getElementById('kurSayi').textContent = kurabiyem;
  document.getElementById('arAd').textContent = (acik ? '' : '🔒 ') + C(q.ad);
  document.getElementById('arSoz').textContent = acik ? C(q.soz) : EN ? `Collect ${q.gerek - kurabiyem} more cookies to unlock` : `Açmak için ${q.gerek - kurabiyem} kurabiye daha topla`;
  document.getElementById('arOz').innerHTML = cubuk(C('HIZ'), (q.hiz - 32.5) / 2.8) + cubuk(C('KALKIŞ'), (q.ivme - 14) / 16) + cubuk(C('DÖNÜŞ'), (q.donus - 2) / 0.65) + cubuk(C('KAYMA'), q.turbo / 1.6);
  startBtn.disabled = !acik; startBtn.textContent = acik ? C('BAŞLA') : C('KİLİTLİ');
}
for (const [id, y] of [['onceki', -1], ['sonraki', 1]]) document.getElementById(id).addEventListener('click', () => { arabaGoster(bakilan + y); garajYaz(); });
garajYaz();

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s * 10) % 10);
  return `${m < 10 ? '0' : ''}${m}:${sec < 10 ? '0' : ''}${sec}.${ms}`;
}

function startCountdown() {
  if (gameState === 'menu') { gecis = 0; gecisP.copy(camera.position); }
  menuPanel.style.display = 'none';
  finishPanel.style.display = 'none';
  countPanel.style.display = 'flex';
  hud.style.display = 'none';

  // Reset car
  const s = roadSamples[0];
  car.x = s.pos.x; car.z = s.pos.z; car.y = 0; car.vy = 0;
  car.h = Math.atan2(s.tan.x, s.tan.z);
  car.vx = 0; car.vz = 0; car.speed = 0;
  car.boostTimer = 0; car.drifting = false; car.driftCharge = 0;
  car.sampleIdx = 0; currentLap = 1; car.driftTime = 0; car.fallTimer = 0; car.squash = 0; car.sut = 0;
  check25 = check50 = check75 = false;

  resetCubes();
  rakip.sifirla();
  guc.sifirla();
  gameState = 'countdown';
  countdownVal = 3;
  acilisYazi.style.display = 'none';
  countText.textContent = '3';
  document.getElementById('countIpucu').innerHTML = touchMode ? (oklu ? C('Kutuları topla<br>Silah düğmesi sağ okun üstünde') : C('Kutuları topla<br>Silahı atmak için parmağını kaldırıp hemen dokun')) : C('Kutuları topla<br>Silahı atmak için Space tuşuna bas');
  countdownTimer = 0;
}

function startRaceDirect() {
  gecis = 1;
  menuPanel.style.display = 'none';
  countPanel.style.display = 'none';
  finishPanel.style.display = 'none';
  hud.style.display = 'block';
  gameState = 'race';
  raceTime = 0;
  lapStartTime = 0; bestLap = Infinity; wrongWayTimer = 0; steerSmoothed = 0; physicsAccum = 0; okDeger = 0;
  if (kayit) kayit.basla();
}

let yeniAraba = -1;
function finishRace() {
  const sira = rakip.liste.filter(q => q.bitis).length + 1;
  if (kayit) kayit.bitir(sira, raceTime);
  sonuc = [{ ad: 'SEN', t: raceTime, s: 1e9 - sira }, ...rakip.liste.map(q => ({ ad: q.ad, t: q.bitis, s: q.bitis ? 1e9 - rakip.liste.filter(w => w.bitis && w.bitis < q.bitis).length - 1 + (q.bitis ? 0.5 : 0) : q.s }))].sort((a, b) => b.s - a.s);
  gameState = 'finish';
  hud.style.display = 'none';
  finishPanel.style.display = 'flex';
  if (!yapay) skor.bitti(raceTime, arabaNo + 1); document.getElementById('fSkorBtn').textContent = skor.adVar() ? C('SKOR TABLOSU') : C('SKORUNU KAYDET');

  let record = Infinity;
  try { record = parseFloat(localStorage.getItem(REKOR)) || Infinity; } catch (e) {}
  if (raceTime < record) {
    record = raceTime;
    try { localStorage.setItem(REKOR, record.toFixed(2)); } catch (e) {}
  }
  const yeniPist = PISTLER[PISTLER.indexOf(PIST) + 1], pistAcildi = yeniPist && sira <= 3 && !oku(yeniPist, 0); if (pistAcildi) { yazK(yeniPist, 1); pistYaz(); }
  document.getElementById('pistGit').style.display = pistAcildi ? '' : 'none'; document.getElementById('pistGit').textContent = C({ salon: 'SALONDA YARIŞ', bahce: 'BAHÇEDE YARIŞ', final: 'BÜYÜK FİNALE GİT' }[yeniPist] || ' ');
  const odul = ODUL[sira - 1] * (FINALDE ? 2 : 1) + (zor === 2 ? 2 : 0), once = kurabiyem;
  kurabiyem += odul; yazK('kurabiye', kurabiyem);
  yeniAraba = ARABALAR.findLastIndex(q => q.gerek > once && q.gerek <= kurabiyem);
  const sonraki = ARABALAR.find(q => q.gerek > kurabiyem);
  const kurYazi = `<div style="margin-top:10px;font-weight:800;">+${odul} 🍪 &nbsp; ${C('Toplam: ')}${kurabiyem}</div>` + (pistAcildi ? '<div style="color:#7dffa8;font-weight:900;font-size:23px;">' + C('YENİ PİST: ') + C(PIST_AD[yeniPist]) + '!</div>' : '')
    + (yeniAraba >= 0 ? `<div style="color:#ffe14d;font-weight:900;font-size:23px;">${C('YENİ ARABA: ')}${C(ARABALAR[yeniAraba].ad)}!</div>` : sonraki ? `<div style="font-size:15px;">${EN ? `${sonraki.gerek - kurabiyem} more cookies for ${C(sonraki.ad)}` : `${sonraki.ad} için ${sonraki.gerek - kurabiyem} kurabiye kaldı`}</div>` : '');
  document.getElementById('menuBtn').textContent = yeniAraba >= 0 ? C('YENİ ARABAYI GÖR') : C('ARABALAR');
  document.querySelector('#finishPanel h2').textContent = [FINALDE ? 'EVİN ŞAMPİYONU SENSİN!' : 'BİRİNCİ OLDUN!', 'İKİNCİ OLDUN!', 'ÜÇÜNCÜ OLDUN!', 'SONUNCU OLDUN!'].map(C)[sira - 1];
  const laf = { SEN: 'Babaanne: "Aferin, kupa artık senin!"', BABAANNE: 'Babaanne: "Üzülme, gel çorba iç."', DEDE: 'Dede: "Sonunda birinciyim!"', 'TEKİR': 'Tekir: "Miyav." (Mama istiyor)' }[sonuc[0].ad];
  finishStats.innerHTML = sonuc.map((q, i) => `<div style="display:flex;gap:14px;justify-content:space-between;min-width:250px;padding:3px 12px;border-radius:10px;${q.ad === 'SEN' ? 'background:rgba(255,200,40,0.35);' : ''}"><b>${i + 1}. ${C(q.ad)}</b><span>${q.t ? formatTime(q.t) : C('yemeğe geç kaldı')}</span></div>`).join('')
    + `<div style="margin:10px 0 0;font-style:italic;">${C(laf)}</div><div style="font-size:15px;margin-top:8px;">${C('En iyi tur: ')}${formatTime(bestLap)} &nbsp; ${C('Rekor: ')}${formatTime(record)}</div>` + kurYazi;
}

// --- MAIN LOOP ---
// Gezinti modu (G): yaris donar, kamera serbest ucar
const gez = !YEREL ? null : gezKur({
  camera, scene, ui, pist: PIST,
  yerler: (BAHCEDE ? [[[0, 110, 1880], [0, 60, 1000]], [[-160, 160, 1560], [0, 90, 990]], [[95, 130, -500], [30, -112, -430]], [[-90, 980, 420], [0, 150, -420]]]
    : [[[0, 110, 1880], [0, 60, 1000]], [[-160, 160, 1560], [0, 90, 990]], [[0, 80, 940], [-60, 20, 500]], [[120, 70, 600], [450, 0, 540]], [[0, 90, 260], [0, 0, -100]], [[45, 312, 945], [-30, 275, 740]]]).map(q => q.map(w => [w[0], w[1] + EV_Y, w[2]])),
  ac() {
    if (acilis < 1) acilisBitir();
    for (const k in keys) keys[k] = false; if (actx) actx.suspend();
    mahalle.goster(true); ev.salon(true); if (FINALDE) bahceG.visible = true;
    scene.background.copy(gokRenk); scene.fog.color.copy(gokRenk);
  },
  kapat() { mahalle.goster(BAHCEDE); if (actx && !isMuted) actx.resume(); }
});
if (gez) { const b = document.createElement('button'); b.className = 'btn kucuk'; b.id = 'gezBtn'; b.textContent = touchMode ? 'GEZ' : 'GEZ (G)'; b.addEventListener('click', () => { b.blur(); gez.degis(); }); document.getElementById('zorBtn').after(b); }

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  dt = Math.min(0.1, Math.max(0, dt)); // yuklemeden sonraki ilk kare eksi cikabiliyor
  if (dt > 0) kareSn += (1 / dt - kareSn) * 0.1;
  gokAyar();
  if (gez && gez.acik) { gez.adim(dt); renderer.render(scene, camera); return; }

  if (durdu) { renderer.render(scene, camera); return; }

  // Countdown logic
  if (gameState === 'countdown') {
    countdownTimer += dt;
    if (countdownTimer >= 1.0) {
      countdownTimer -= 1.0;
      countdownVal--;
      if (countdownVal > 0) {
        countText.textContent = countdownVal;
      } else if (countdownVal === 0) {
        countText.textContent = C('GİT!');
        rakip.soyle(rakip.liste[0], 'Yemek beklesin, önce yarış!', true);
      } else {
        startRaceDirect();
      }
    }
  }

  // Fixed physics
  if (gameState === 'race' || gameState === 'finish') {
    physicsAccum += dt;
    while (physicsAccum >= FIXED_DT) {
      stepPhysics(FIXED_DT);
      physicsAccum -= FIXED_DT;
    }
  } else if (gameState === 'menu') {
    // Gentle idling
    car.x = roadSamples[0].pos.x;
    car.z = roadSamples[0].pos.z;
    car.h = Math.atan2(roadSamples[0].tan.x, roadSamples[0].tan.z);
    car.speed = 0;
  }

  if (kayit && gameState === 'race') kayit.adim(raceTime);
  updateVisuals(dt);
  renderer.render(scene, camera);

  // HUD updates
  if (hud.style.display !== 'none') haritaCiz();
  if (gameState === 'race') {
    if (TUR > 1) hudLap.textContent = `${C('TUR ')}${Math.min(TUR, currentLap)}/${TUR}`;
    hudTime.textContent = formatTime(raceTime);
    gucHud();
    const sr = oyuncuSira();
    if (hudSira.textContent !== sr + '.') { hudSira.textContent = sr + '.'; hudSira.style.color = ['#ffd93d', '#e6edf2', '#f0a868', '#fff'][sr - 1]; }
    hudWrong.style.display = wrongWayTimer > 0.8 ? 'block' : 'none';
    speedLines.style.opacity = car.boostTimer > 0 ? '1' : '0';

    if (car.drifting) {
      const pct = Math.min(100, (car.driftCharge / 2.2) * 100);
      driftFill.style.width = pct + '%';
      driftFill.style.background = car.driftCharge >= 2.2 ? '#ff2ad4' : car.driftCharge >= 1.3 ? '#ff8400' : '#00f3ff';
    } else {
      driftFill.style.width = '0%';
    }
  }
}
requestAnimationFrame(animate);

// Resize handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, false);
});

// Pause audio when hidden
document.addEventListener('visibilitychange', () => {
  if (document.hidden) durdur(true);
  if (document.hidden && actx) actx.suspend();
  else if (!document.hidden && actx && !isMuted && !durdu) actx.resume();
});

// --- TEST HOOK ---
window.OYUN = {
  DOKUN, OK, KAM, KAY, at() { gucKullan(); }, okBas(v) { touchMode = true; oklu = true; okP.clear(); if (v) okP.set(99, v); }, surukleModu() { oklu = false; okBirak(); }, ornekler: roadSamples, duvarSiniri: WALL_LIMIT, parmak(v) { steerInput = v; pointerActive = v !== null; if (v === null) steerInput = 0; touchMode = true; },
  get state() { return gameState; },
  get car() {
    return {
      x: car.x, z: car.z, y: car.y, h: car.h, sampleIdx: car.sampleIdx,
      speed: car.speed, drifting: car.drifting,
      lap: currentLap, progress: car.progress, offroad: car.offroad
    };
  },
  zorluk(z, y) { rakip.zorlukKur(z, y); }, testHiz(v) { testHiz = v; yapay = true; }, setAuto(v) { autoPilot = v; yapay = true; },
  get times() { return { raceTime, bestLap }; },
  setSteer(v) { inputOverride = v; yapay = true; },
  start() { startRaceDirect(); }, bastan() { startCountdown(); startRaceDirect(); },
  step(seconds) {
    let t = 0;
    while (t < seconds) {
      stepPhysics(FIXED_DT);
      t += FIXED_DT;
    }
    updateVisuals(seconds);
  },
  hava(m) { havaDegis(m); },
  bak(px, py, pz, x, y, z) { camera.position.set(px, py, pz); camera.lookAt(x, y, z); camera.fov = 62; camera.updateProjectionMatrix(); gokAyar(); renderer.render(scene, camera); return { ...renderer.info.render }; },
  kare() { return canvas.toDataURL('image/jpeg', 0.7).length; },
  get rakipler() { return rakip.liste.map(q => ({ ad: q.ad, s: q.s, l: q.l, speed: q.speed, bitis: q.bitis })); },
  kupler: cubes, KUP_YAN, guc, ver(g, i = 0) { araclar[i].guc = g; }, kullan(i = 0) { return guc.kullan(araclar[i]); }, get araclar() { return araclar; },
  pist: PIST, YOL_UZ, engeller, WALL_D, get acilis() { return acilis; }, acilisKur(v) { acilis = v; },
  get sira() { return oyuncuSira(); },
  get yol() { return oyuncuYol(); },
  curve,
  roadSamples
};
