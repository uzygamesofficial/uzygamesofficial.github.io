// Mutfagin susleri: duvar resimleri, gumusluk, saat, pencere manzarasi
import { C } from './dil.js';
import * as THREE from 'three';

const TAU = Math.PI * 2;
export function kanvas(w, h, ciz) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  ciz(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const daire = (x, cx, cy, r, renk) => { x.fillStyle = renk; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const kutu = (x, a, b, w, h, renk) => { x.fillStyle = renk; x.fillRect(a, b, w, h); };
function yazi(x, t, cx, cy, boy, renk = '#3a2a20') {
  x.fillStyle = renk; x.font = `900 ${boy}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(C(t), cx, cy, 300);
}
function dama(x, a, b, w, h, k) {
  for (let i = 0; i * k < w; i++) for (let j = 0; j * k < h; j++) kutu(x, a + i * k, b + j * k, k, k, (i + j) % 2 ? '#fff' : '#222');
}
// Kaskli yuz. tip: 'nine' | 'dede' | 'kedi'
function yuz(x, cx, cy, r, tip, kask) {
  const ten = tip === 'kedi' ? '#e8a04c' : '#f3c9a0';
  if (tip === 'kedi') for (const s of [-1, 1]) {
    x.fillStyle = ten; x.beginPath(); x.moveTo(cx + s * r * 0.95, cy - r * 1.35); x.lineTo(cx + s * r * 0.25, cy - r * 0.8); x.lineTo(cx + s * r * 0.98, cy - r * 0.35); x.fill();
  }
  daire(x, cx, cy, r, ten);
  x.fillStyle = kask; x.beginPath(); x.arc(cx, cy - r * 0.08, r * 1.08, Math.PI, TAU); x.fill();
  kutu(x, cx - r * 0.14, cy - r * 1.14, r * 0.28, r * 1.04, '#fff');
  for (const s of [-1, 1]) {
    daire(x, cx + s * r * 0.38, cy + r * 0.18, r * 0.12, '#222');
    if (tip === 'nine') { x.strokeStyle = '#444'; x.lineWidth = r * 0.07; x.beginPath(); x.arc(cx + s * r * 0.38, cy + r * 0.18, r * 0.27, 0, TAU); x.stroke(); daire(x, cx + s * r * 0.98, cy + r * 0.12, r * 0.24, '#e9e9ee'); }
    if (tip === 'kedi') { x.strokeStyle = '#7a4a1a'; x.lineWidth = r * 0.04; for (const k of [-0.1, 0.1]) { x.beginPath(); x.moveTo(cx + s * r * 0.3, cy + r * 0.5); x.lineTo(cx + s * r * 1.15, cy + r * (0.5 + k * 2)); x.stroke(); } }
  }
  daire(x, cx, cy + r * 0.42, r * 0.1, '#d9775f');
  if (tip === 'dede') { x.fillStyle = '#eee'; x.beginPath(); x.ellipse(cx, cy + r * 0.6, r * 0.5, r * 0.15, 0, 0, TAU); x.fill(); }
  else { x.strokeStyle = '#a0402f'; x.lineWidth = r * 0.07; x.beginPath(); x.arc(cx, cy + r * 0.45, r * 0.3, 0.3, Math.PI - 0.3); x.stroke(); }
}
function araba(x, cx, cy, s, renk) {
  kutu(x, cx - 50 * s, cy - 18 * s, 100 * s, 26 * s, renk); kutu(x, cx - 24 * s, cy - 40 * s, 46 * s, 24 * s, '#bfe6f5');
  daire(x, cx - 28 * s, cy + 10 * s, 14 * s, '#222'); daire(x, cx + 28 * s, cy + 10 * s, 14 * s, '#222');
}

export const RESIM = {
  sampiyon: (x, w, h) => { kutu(x, 0, 0, w, h, '#a9d8e6'); dama(x, 0, 0, w, 32, 16); kutu(x, 95, 165, 130, 60, '#d8342c'); yuz(x, 160, 122, 58, 'nine', '#d8342c'); kutu(x, 0, 208, w, 48, '#fff6e0'); yazi(x, 'BABAANNE, 1974 ŞAMPİYONU', 160, 233, 22); },
  kedi: (x, w, h) => { kutu(x, 0, 0, w, h, '#ffd977'); kutu(x, 105, 165, 110, 60, '#3b7fd0'); yuz(x, 160, 122, 54, 'kedi', '#3b7fd0'); kutu(x, 0, 208, w, 48, '#fff6e0'); yazi(x, 'TEKİR, YEDEK PİLOT', 160, 233, 25); },
  kursu: (x, w, h) => {
    kutu(x, 0, 0, w, h, '#c9e7b5'); kutu(x, 115, 125, 90, 90, '#f2c230'); kutu(x, 25, 155, 90, 60, '#cfd6da'); kutu(x, 205, 170, 90, 45, '#c98a52');
    yazi(x, '1', 160, 180, 40, '#fff'); yazi(x, '2', 70, 186, 34, '#fff'); yazi(x, '3', 250, 193, 28, '#fff');
    yuz(x, 160, 92, 32, 'nine', '#d8342c'); yuz(x, 70, 122, 30, 'dede', '#3f9a5a'); yuz(x, 250, 140, 28, 'kedi', '#3b7fd0');
    kutu(x, 0, 212, w, 44, '#fff6e0'); yazi(x, 'DEDE YİNE İKİNCİ', 160, 235, 26); },
  ceza: (x, w, h) => { kutu(x, 0, 0, w, h, '#fffdf2'); kutu(x, 0, 0, w, 50, '#c62f2f'); yazi(x, 'HIZ CEZASI', 160, 27, 34, '#fff'); yazi(x, 'Yer: Mutfak', 160, 85, 28); yazi(x, '240 km/sa', 160, 135, 46, '#c62f2f'); yazi(x, 'Sebep: Süt taşıyordu', 160, 188, 25); x.save(); x.translate(250, 225); x.rotate(-0.25); yazi(x, 'ÖDENDİ', 0, 0, 28, '#2f8a4a'); x.restore(); },
  corba: (x, w, h) => { kutu(x, 0, 0, w, h, '#e9e2d2'); x.fillStyle = '#d8342c'; x.beginPath(); x.moveTo(160, 8); x.lineTo(290, 200); x.lineTo(30, 200); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(160, 45); x.lineTo(258, 184); x.lineTo(62, 184); x.fill(); x.fillStyle = '#333'; x.beginPath(); x.arc(160, 135, 42, 0, Math.PI); x.fill(); x.strokeStyle = '#333'; x.lineWidth = 5; for (const k of [-18, 0, 18]) { x.beginPath(); x.moveTo(160 + k, 125); x.quadraticCurveTo(168 + k, 113, 160 + k, 100); x.stroke(); } yazi(x, 'YAVAŞ! ÇORBA VAR', 160, 230, 29); },
  bitis: (x, w, h) => { kutu(x, 0, 0, w, h, '#f7a35c'); daire(x, 160, 120, 60, '#ffe08a'); kutu(x, 0, 160, w, 50, '#6b6f78'); dama(x, 235, 50, 64, 48, 16); kutu(x, 231, 50, 5, 130, '#333'); araba(x, 120, 165, 1.1, '#d8342c'); yuz(x, 122, 112, 17, 'nine', '#fff'); kutu(x, 0, 208, w, 48, '#fff6e0'); yazi(x, 'PAZARA GİDERKEN', 160, 233, 27); },
  cocuk: (x, w, h) => { kutu(x, 0, 0, w, h, '#fff'); daire(x, 280, 35, 26, '#ffcf3a'); kutu(x, 0, 190, w, 10, '#58b05c'); araba(x, 150, 170, 1.4, '#e85aa0'); yuz(x, 150, 95, 24, 'nine', '#7a56c8'); yazi(x, 'NİNEM ÇOK HIZLI', 160, 228, 28, '#3b7fd0'); },
  // Bufedeki torun fotograflari
  ders: (x, w, h) => { kutu(x, 0, 0, w, h, '#bfe3c9'); kutu(x, 0, 195, w, 61, '#8b9099'); araba(x, 160, 200, 2.3, '#8e44ad'); yuz(x, 122, 92, 36, 'nine', '#d8342c'); yuz(x, 200, 104, 28, 'torun', '#ffc928'); yazi(x, 'İLK DERS', 160, 28, 30); },
  ikiz: (x, w, h) => { kutu(x, 0, 0, w, h, '#ffd9c2'); for (const [a, k] of [[100, '#e85aa0'], [220, '#2e9e5b']]) { kutu(x, a - 34, 170, 68, 86, k); yuz(x, a, 130, 46, 'torun', k); } dama(x, 0, 0, w, 24, 12); },
  bebek: (x, w, h) => { kutu(x, 0, 0, w, h, '#fff0c9'); araba(x, 160, 205, 2, '#d8342c'); yuz(x, 160, 116, 54, 'torun', '#7fb8e8'); daire(x, 160, 144, 15, '#f28ab2'); daire(x, 160, 144, 6, '#fff'); },
  kupali: (x, w, h) => { kutu(x, 0, 0, w, h, '#a9d0f0'); kutu(x, 95, 180, 80, 76, '#4fc3f7'); yuz(x, 135, 130, 50, 'torun', '#ffc928'); kutu(x, 222, 150, 40, 40, '#f2c230'); kutu(x, 236, 190, 12, 22, '#f2c230'); kutu(x, 220, 212, 44, 12, '#5a3a20'); yazi(x, '1', 242, 170, 30, '#fff'); }
};

let abajur, gok, bulut, bulutTex, havaModu = 'gunes';
const bulutCiz = (x, a, b, s, renk) => { for (const [dx, dy, r] of [[0, 0, 26], [30, -10, 32], [62, 2, 24], [30, 10, 24]]) daire(x, a + dx * s, b + dy * s, r * s, renk); };
function manzara(x, w, h, mod) {
  const g = x.createLinearGradient(0, 0, 0, h), r = { gunes: ['#58b8f2', '#d3f1ff'], bulut: ['#8fa9ba', '#dbe4e8'], gece: ['#0d1440', '#3a3f86'] }[mod];
  g.addColorStop(0, r[0]); g.addColorStop(1, r[1]); x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (mod === 'gunes') {
    x.save(); x.translate(385, 120); x.strokeStyle = '#ffd23c'; x.lineWidth = 9; x.lineCap = 'round';
    for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.beginPath(); x.moveTo(62, 0); x.lineTo(82, 0); x.stroke(); }
    x.restore(); daire(x, 385, 120, 50, '#ffd93d');
    for (const s of [-1, 1]) daire(x, 385 + s * 17, 112, 6, '#7a4a00');
    x.strokeStyle = '#7a4a00'; x.lineWidth = 5; x.beginPath(); x.arc(385, 122, 22, 0.3, Math.PI - 0.3); x.stroke();
  }
  if (mod === 'gece') {
    let k = 7; const rs = () => (k = (k * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 90; i++) daire(x, rs() * w, rs() * h * 0.75, 1 + rs() * 2.4, rs() < 0.3 ? '#ffe9a8' : '#fff');
    // Ay dede: hilal, uyku sapkasi, uyuyan yuz
    daire(x, 375, 130, 85, 'rgba(255,240,180,0.14)');
    x.fillStyle = '#ffeaa0'; x.beginPath(); x.arc(375, 130, 62, 0.35 * Math.PI, 1.65 * Math.PI); x.quadraticCurveTo(340, 130, 375 + 62 * Math.cos(0.35 * Math.PI), 130 + 62 * Math.sin(0.35 * Math.PI)); x.fill();
    x.beginPath(); x.moveTo(322, 118); x.lineTo(300, 134); x.lineTo(322, 142); x.fill();
    x.strokeStyle = '#8a6420'; x.lineWidth = 4; x.beginPath(); x.arc(340, 112, 9, 0.1, Math.PI - 0.1); x.stroke();
    x.beginPath(); x.arc(338, 150, 12, 0.2, Math.PI - 0.5); x.stroke();
    x.fillStyle = '#d8453c'; x.beginPath(); x.moveTo(330, 88); x.quadraticCurveTo(375, 30, 432, 74); x.lineTo(405, 76); x.quadraticCurveTo(395, 66, 392, 74); x.fill();
    daire(x, 434, 78, 10, '#fff');
    yazi(x, 'z', 272, 100, 26, '#fff'); yazi(x, 'Z', 250, 72, 36, '#fff');
  }
  const t = mod === 'gece' ? ['#1d2a50', '#16203e', '#0f1830'] : mod === 'bulut' ? ['#7f9c86', '#6b8b70', '#587a5c'] : ['#86c98a', '#6bb868', '#4f9e52'];
  t.forEach((renk, i) => { x.fillStyle = renk; x.beginPath(); x.moveTo(0, h); for (let a = 0; a <= w; a += 8) x.lineTo(a, h * (0.68 + i * 0.09) - Math.sin(a / (90 - i * 15) + i * 2) * 20); x.lineTo(w, h); x.fill(); });
  for (const [a, b, renk] of [[70, 262, '#e8806a'], [140, 280, '#f0c060'], [225, 268, '#d9d3c4'], [430, 282, '#7fa8d0']]) { // mahalle
    kutu(x, a, b, 44, 36, mod === 'gece' ? '#2a3154' : renk);
    x.fillStyle = mod === 'gece' ? '#1a2040' : '#a5483a'; x.beginPath(); x.moveTo(a - 6, b); x.lineTo(a + 22, b - 22); x.lineTo(a + 50, b); x.fill();
    kutu(x, a + 8, b + 10, 11, 11, mod === 'gece' ? '#ffd65a' : '#eaf6ff'); kutu(x, a + 26, b + 10, 11, 11, mod === 'gece' ? '#ffd65a' : '#eaf6ff');
  }
}

export function odaKur(scene) {
  const parca = (g, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const K = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // duvar: 0 = -z, 1 = +x, 2 = +z, 3 = -x ; u = duvar boyunca konum
  const as = (duvar, u, y, one = 0) => {
    const g = new THREE.Group();
    if (duvar === 0) g.position.set(u, y, -298 + one); else if (duvar === 2) { g.position.set(u, y, 298 - one); g.rotation.y = Math.PI; }
    else if (duvar === 1) { g.position.set(348 - one, y, u); g.rotation.y = -Math.PI / 2; } else { g.position.set(-348 + one, y, u); g.rotation.y = Math.PI / 2; }
    scene.add(g); return g;
  };
  const resim = (ad, duvar, u, y, en, egik = 0, cerceve = 0x7a4a26, one = 0) => {
    const g = as(duvar, u, y, one); g.rotateZ(egik);
    if (cerceve) parca(g, K(en + 8, en * 0.8 + 8, 3), L(cerceve), 0, 0, 1);
    const map = kanvas(320, 256, RESIM[ad]);
    parca(g, new THREE.PlaneGeometry(en, en * 0.8), new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x777777 }), 0, 0, 2.8);
  };
  resim('sampiyon', 1, -212, 62, 92, 0, 0xd9a93a);
  resim('kursu', 1, -60, 94, 80, -0.04);
  resim('ceza', 1, 88, 56, 72, 0.05, 0x333333);
  resim('kedi', 1, 200, 60, 80, 0, 0x3b7fd0);
  resim('corba', 0, 250, 58, 80);
  resim('bitis', 2, -282, 58, 84, 0.03, 0xd9a93a);
  resim('cocuk', 2, 258, 62, 52, -0.06, 0, 85.5); // buzdolabinda cocuk resmi

  // Bufe: alcak, cekmeceli dolap; ustunde ayakli torun fotograflari, vazo, abajur
  const bf = as(1, -60, 0), ceviz = L(0x8a5630), acik = L(0xa86f42), pirinc = L(0xe0b04a);
  parca(bf, K(176, 88, 44), ceviz, 0, -36, 24); parca(bf, K(184, 5, 50), L(0x6d4122), 0, 10.5, 25);
  for (const a of [-80, 80]) parca(bf, K(7, 12, 7), ceviz, a, -84, 40);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { parca(bf, K(54, 25, 2.5), acik, (i - 1) * 57, -8 - j * 28, 46.5); parca(bf, new THREE.SphereGeometry(2.2, 10, 8), pirinc, (i - 1) * 57, -8 - j * 28, 49); }
  parca(bf, K(120, 0.5, 34), L(0xfff8ec), 0, 13.2, 27); // dantel ortu
  for (let i = 0; i < 15; i++) parca(bf, new THREE.CylinderGeometry(4.2, 4.2, 0.4, 12), L(0xfff8ec), -58.5 + i * 8.35, 13.1, 45);
  [['ders', -33, 36, 0.12, 0xd9a93a], ['ikiz', 4, 29, -0.1, 0xffffff], ['kupali', 34, 27, -0.22, 0x3b7fd0], ['bebek', -62, 25, 0.3, 0xe85aa0]].forEach(([ad, x, en, don, cr], i) => {
    const f = new THREE.Group(), map = kanvas(320, 256, RESIM[ad]); f.position.set(x, 13.4, i % 2 ? 31 : 25); f.rotation.set(-0.14, don, 0, 'YXZ'); bf.add(f);
    parca(f, K(en + 5, en * 0.8 + 5, 1.8), L(cr), 0, en * 0.4 + 2.5, 0);
    parca(f, new THREE.PlaneGeometry(en, en * 0.8), new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x777777 }), 0, en * 0.4 + 2.5, 1.1);
    parca(f, K(3, en * 0.6, 1), ceviz, 0, en * 0.28, -4).rotation.x = 0.35; // ayak
  });
  parca(bf, new THREE.CylinderGeometry(6, 8, 3, 18), pirinc, 72, 14.5, 25); parca(bf, new THREE.CylinderGeometry(1.4, 1.4, 20, 8), pirinc, 72, 25, 25); // abajur
  abajur = parca(bf, new THREE.CylinderGeometry(8, 14, 16, 22, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a8, side: THREE.DoubleSide }), 72, 40, 25);
  parca(bf, new THREE.LatheGeometry([[0, 0], [5, 0], [7, 5], [5, 11], [3, 14], [4, 16]].map(q => new THREE.Vector2(...q)), 18), L(0x4a90c2), -80, 13, 25); // vazo
  for (let i = 0; i < 6; i++) { const a = i * 1.05, x = -80 + Math.cos(a) * 6, z = 25 + Math.sin(a) * 5, y = 38 + (i % 3) * 3; parca(bf, new THREE.CylinderGeometry(0.4, 0.4, 14, 5), L(0x4ca650), -80 + Math.cos(a) * 3, y - 6, 25 + Math.sin(a) * 2.5); parca(bf, new THREE.SphereGeometry(3.4, 10, 8), L([0xf28ab2, 0xffffff, 0xffc928][i % 3]), x, y, z); }

  // Duvar saati: gercek saat
  const sg = as(2, -180, 74), now = new Date();
  parca(sg, new THREE.CylinderGeometry(30, 30, 4, 40).rotateX(Math.PI / 2), L(0xd8342c), 0, 0, 2);
  parca(sg, new THREE.CircleGeometry(26, 40), new THREE.MeshLambertMaterial({ map: kanvas(256, 256, (x, w) => {
    kutu(x, 0, 0, w, w, '#fffdf4');
    for (let i = 1; i <= 12; i++) yazi(x, String(i), 128 + Math.sin(i * TAU / 12) * 100, 128 - Math.cos(i * TAU / 12) * 100, 32);
    const kol = (a, u, k) => { x.strokeStyle = '#222'; x.lineWidth = k; x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.sin(a) * u, 128 - Math.cos(a) * u); x.stroke(); };
    kol((now.getHours() % 12 + now.getMinutes() / 60) * TAU / 12, 50, 12); kol(now.getMinutes() * TAU / 60, 78, 7);
  }) }), 0, 0, 4.3);

  // Gumusluk: camli dolap, kupalar, demlik, tabaklar, kask
  const gd = as(0, -170, 0), ahsap = L(0x7a4a26);
  const gumus = new THREE.MeshStandardMaterial({ color: 0xe6edf2, metalness: 0.25, roughness: 0.2, emissive: 0x39424a });
  const altin = new THREE.MeshStandardMaterial({ color: 0xffcc33, metalness: 0.25, roughness: 0.25, emissive: 0x4a3200 });
  parca(gd, K(150, 100, 46), ahsap, 0, -40, 23); parca(gd, K(150, 125, 3), L(0xb98a5a), 0, 72, 2);
  for (const s of [-1, 1]) { parca(gd, K(5, 125, 40), ahsap, s * 73, 72, 20); for (const k of [-1, 1]) parca(gd, K(66, 40, 2), L(0x93602f), k * 36, -30, 47); }
  parca(gd, K(158, 9, 50), ahsap, 0, 137, 23);
  for (const y of [11, 53, 95]) parca(gd, K(144, 3, 38), ahsap, 0, y, 20);
  const kupa = (x, y, s, mat) => {
    parca(gd, K(12 * s, 5 * s, 12 * s), L(0x2c2c34), x, y + 2.5 * s, 24);
    parca(gd, new THREE.CylinderGeometry(1.6 * s, 3 * s, 8 * s, 12), mat, x, y + 9 * s, 24);
    parca(gd, new THREE.CylinderGeometry(8 * s, 3.5 * s, 12 * s, 18), mat, x, y + 18 * s, 24);
    for (const k of [-1, 1]) parca(gd, new THREE.TorusGeometry(3.6 * s, 0.9 * s, 8, 14), mat, x + k * 8.5 * s, y + 19 * s, 24);
  };
  kupa(-48, 12.5, 1.1, gumus); kupa(0, 12.5, 1.45, altin); kupa(48, 12.5, 1.1, gumus);
  for (const x of [-52, -26]) parca(gd, new THREE.CylinderGeometry(14, 14, 2, 28).rotateX(Math.PI / 2 - 0.15), gumus, x, 69, 14 + (x + 52) * 0.2);
  parca(gd, new THREE.SphereGeometry(12, 20, 14), gumus, 10, 66, 24); parca(gd, new THREE.ConeGeometry(5, 9, 14), gumus, 10, 81, 24); // demlik
  parca(gd, new THREE.CylinderGeometry(1.5, 3, 16, 10), gumus, 25, 70, 24).rotation.z = -0.8; parca(gd, new THREE.TorusGeometry(7, 1.4, 8, 16), gumus, -4, 67, 24);
  parca(gd, new THREE.SphereGeometry(14, 22, 16), L(0xd8342c), 52, 68, 24); parca(gd, K(20, 7, 8), L(0x22242c), 52, 67, 34); // babaannenin kaski
  kupa(-40, 96.5, 0.9, altin); kupa(0, 96.5, 0.9, gumus); kupa(40, 96.5, 0.9, altin);
  const cam = parca(gd, new THREE.PlaneGeometry(144, 122), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false }), 0, 73, 41);
  cam.renderOrder = 2;
  parca(gd, K(3, 122, 3), ahsap, 0, 73, 41);
  const et = parca(gd, new THREE.PlaneGeometry(90, 14), new THREE.MeshLambertMaterial({ map: kanvas(512, 80, (x, w, h) => { kutu(x, 0, 0, w, h, '#f2c94c'); yazi(x, 'BABAANNEYE AİTTİR', 256, 42, 46); }) }), 0, 1, 47.5);
  et.renderOrder = 1;

  // Pencere
  const pg = as(0, 60, 78);
  parca(pg, K(182, 122, 3), L(0xffffff), 0, 0, 1);
  gok = parca(pg, new THREE.PlaneGeometry(168, 108), new THREE.MeshBasicMaterial({ fog: false }), 0, 0, 3);
  bulutTex = kanvas(1024, 330, x => { for (const [a, b, s] of [[60, 70, 1.1], [330, 130, 0.8], [560, 60, 1.3], [820, 120, 0.9]]) bulutCiz(x, a, b, s, '#fff'); });
  bulutTex.wrapS = THREE.RepeatWrapping; bulutTex.repeat.x = 0.5;
  bulut = parca(pg, new THREE.PlaneGeometry(168, 108), new THREE.MeshBasicMaterial({ map: bulutTex, transparent: true, fog: false, depthWrite: false }), 0, 0, 3.6);
  parca(pg, K(5, 108, 3), L(0xffffff), 0, 0, 5); parca(pg, K(168, 5, 3), L(0xffffff), 0, 8, 5);
  parca(pg, K(192, 5, 16), L(0xffffff), 0, -62, 8);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) parca(pg, new THREE.CylinderGeometry(5, 5.5, 134, 10), L(i % 2 ? 0xe8655a : 0xf07f72), s * (80 + i * 8), 2, 9);
  parca(pg, new THREE.CylinderGeometry(2, 2, 225, 10).rotateZ(Math.PI / 2), ahsap, 0, 70, 10);
  parca(pg, new THREE.CylinderGeometry(7, 5, 12, 14), L(0xc8683a), 45, -53, 10); // saksi
  for (let i = 0; i < 5; i++) parca(pg, new THREE.SphereGeometry(5, 10, 8), L(i % 2 ? 0x4ca650 : 0xf2c230), 45 + Math.cos(i * 1.26) * 6, -42 + Math.sin(i * 1.26) * 5, 10);
}

export const HAVA = { gunes: 'GÜNEŞLİ', bulut: 'BULUTLU', gece: 'GECE' };
export function saateGoreHava() {
  const s = new Date().getHours();
  return s < 7 || s >= 18 ? 'gece' : Math.random() < 0.4 ? 'bulut' : 'gunes';
}
export function havaKur(mod, scene, hemi, dir) {
  havaModu = mod;
  if (gok.material.map) gok.material.map.dispose();
  gok.material.map = kanvas(512, 330, (x, w, h) => manzara(x, w, h, mod)); gok.material.needsUpdate = true;
  bulut.material.opacity = { gunes: 0.85, bulut: 1, gece: 0.12 }[mod];
  bulut.material.color.setHex(mod === 'bulut' ? 0xc3ccd3 : 0xffffff);
  const a = { gunes: [0xffe3bd, 1.7, 0xfff5e6, 2.8, 0xfff0d0], bulut: [0xdcd9d2, 1.75, 0xeef3f8, 1.5, 0xf1f4ff], gece: [0x54465a, 1.0, 0xc9c4ff, 2.1, 0xffc98a] }[mod];
  abajur.material.color.setHex(mod === 'gece' ? 0xffdf8a : 0xf3dcb4);
  scene.background.setHex(a[0]); scene.fog.color.setHex(a[0]);
  hemi.intensity = a[1]; hemi.color.setHex(a[2]); dir.intensity = a[3]; dir.color.setHex(a[4]);
}
export function havaAdim(dt) { bulutTex.offset.x = (bulutTex.offset.x + dt * (havaModu === 'bulut' ? 0.012 : 0.006)) % 1; }

// Duran duz renkli parcalari tek modelde birlestirir (telefonda hizli cizilsin)
export function birlestir(scene) {
  scene.updateMatrixWorld(true); // kok nesne de olabilir (rakip arabalari)
  const kova = { true: [], false: [] }, renk = new THREE.Color();
  scene.traverse(m => {
    const k = m.material;
    if (!m.isMesh || m.isInstancedMesh || Array.isArray(k) || k.isMeshBasicMaterial || k.map || k.transparent || k.metalness > 0.12 || k.side !== THREE.FrontSide) return;
    kova[m.castShadow].push(m);
  });
  for (const golge of [true, false]) {
    const P = [], N = [], C = [];
    for (const m of kova[golge]) {
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      renk.copy(m.material.color);
      const vc = m.material.vertexColors && g.attributes.color ? g.attributes.color.array : null;
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); vc ? C.push(vc[i], vc[i + 1], vc[i + 2]) : C.push(renk.r, renk.g, renk.b); }
      g.dispose(); m.geometry.dispose(); m.removeFromParent();
    }
    if (!P.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    const mat = golge ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }) : new THREE.MeshLambertMaterial({ vertexColors: true });
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = golge; scene.add(m);
  }
}
