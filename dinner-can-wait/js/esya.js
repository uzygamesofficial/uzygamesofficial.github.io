// Pist esyalarinin gorunusu: rampalar (peynir / kitap / tahta), toz yumagi, havlu rulosu tuneli, saksi deseni.
// Sadece gorunus; ziplama ve carpma ayarlari oyun.js, salon.js, bahce.js icinde.
import * as THREE from 'three';
const doku = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// tur: 0 salon (kitap), 1 mutfak (peynir), 2 bahce (kutuk ustunde tahta). Taban y=0, arac -z'den gelir.
export function rampaModel(tur) {
  const W = 3.4, L = 2.2, H = 1.1, BOY = Math.hypot(H, 2 * L), g = new THREE.Group(), ust = new THREE.Group(), mat = {};
  const M = c => mat[c] || (mat[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }));
  const p = (k, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; k.add(m); return m; };
  const B = (...a) => new THREE.BoxGeometry(...a), C = (...a) => new THREE.CylinderGeometry(...a);
  ust.position.y = H / 2; ust.rotation.x = -Math.atan2(H, 2 * L); g.add(ust); // ust: egik yuzey, y = disari
  const kama = (c, w = W, h = H) => { const s = new THREE.Shape(); s.moveTo(-L, 0); s.lineTo(L, 0); s.lineTo(L, h); s.closePath(); p(g, new THREE.ExtrudeGeometry(s, { depth: 2 * w, bevelEnabled: false }).rotateY(-Math.PI / 2), c, w, 0, 0); };
  const ok = (c, z, y = 0.02) => { for (const s of [-1, 1]) p(ust, B(1.5, 0.05, 0.3), c, s * 0.52, y, z).rotation.y = s * 0.7; }; // ileri ok
  if (tur === 1) {
    kama(0xffc93a);
    for (const [x, z, r] of [[-2.5, 1.1, 0.42], [-2.1, -0.9, 0.3], [2.4, 0.4, 0.46], [2.7, -1.3, 0.24], [1.6, 1.55, 0.24], [-1.3, 1.7, 0.22], [-2.9, 0.1, 0.18]]) { p(ust, C(r + 0.07, r + 0.07, 0.03, 20), 0xffe07a, x, 0.01, z); p(ust, C(r, r, 0.03, 20), 0xd9901c, x, 0.025, z); }
    for (const s of [-1, 1]) for (const [z, y, r] of [[1.5, 0.45, 0.24], [0.7, 0.3, 0.15], [1.85, 0.8, 0.1]]) p(g, C(r, r, 0.03, 16).rotateZ(Math.PI / 2), 0xd9901c, s * (W + 0.005), y, z);
    p(g, B(2 * W + 0.1, H + 0.06, 0.24), 0xd8352c, 0, H / 2 + 0.03, L + 0.1); // kirmizi mumlu kabuk
    ok(0xe2483d, -0.75); ok(0xe2483d, 0.25);
    for (const s of [-1, 1]) { p(g, C(0.05, 0.05, 2.1, 6), 0xe9cf9a, s * 3.15, H + 0.7, L - 0.2); p(g, B(0.75, 0.5, 0.05), s < 0 ? 0x1e88e5 : 0x43a047, s * 3.15 - 0.38 * s, H + 1.45, L - 0.2); } // kurdan bayraklar
  } else if (tur === 2) {
    for (const s of [-1, 1]) p(g, C(0.42, 0.42, 0.5, 14).rotateZ(Math.PI / 2), 0xe0b878, s * (W + 0.02), 0.42, 1.5); // kesik uclar
    p(g, C(0.5, 0.5, 2 * W, 14).rotateZ(Math.PI / 2), 0x6e4a2c, 0, 0.42, 1.5); p(g, C(0.22, 0.26, 2 * W - 0.4, 8).rotateZ(Math.PI / 2), 0x7d5633, 0, 0.18, 0);
    const R = [0xb9824a, 0xc9935a, 0xa9713f, 0xc08a52, 0xb27a44];
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.36, b = BOY - [0, 0.18, 0.05, 0.22, 0.08][i]; p(ust, B(1.27, 0.16, b), R[i], x, -0.06, 0); p(ust, B(0.05, 0.02, b * 0.7), 0x8a5c30, x + 0.25 - (i % 2) * 0.5, 0.025, 0.2 - (i % 3) * 0.2); for (const z of [-1.8, 1.8]) p(ust, C(0.08, 0.08, 0.05, 8), 0x6f7378, x + 0.38, 0.035, z); }
    ok(0xfffdf4, -0.8, 0.04); ok(0xfffdf4, 0.2, 0.04);
    for (const [x, z, r] of [[-3.1, 1.75, 0.5], [2.9, 1.7, 0.42], [3.3, 1.2, 0.3]]) p(g, new THREE.SphereGeometry(r, 10, 7).scale(1, 0.5, 0.8), 0x6fae3a, x, 0.8, z); // yosun
  } else {
    kama(0xfff3d6, W - 0.12, H - 0.1); // sayfalar
    for (const s of [-1, 1]) for (let i = 1; i < 4; i++) p(g, B(0.03, 0.03, 4 * i / 4), 0xd9c59a, s * (W - 0.1), (H - 0.1) * (1 - i / 4) , L - 2 * i / 4);
    for (let i = 1; i < 5; i++) p(g, B(2 * W - 0.3, 0.03, 0.03), 0xd9c59a, 0, i * 0.2, L);
    p(ust, B(2 * W, 0.12, BOY + 0.1), 0x9c3b45, 0, -0.02, 0); p(ust, B(0.55, 0.16, BOY + 0.12), 0x7a2a34, -W + 0.27, 0, 0); // kapak, sirt
    for (const s of [-1, 1]) { p(ust, B(5.5, 0.03, 0.12), 0xf2c230, 0.3, 0.05, s * 1.85); p(ust, B(0.12, 0.03, 3.8), 0xf2c230, 0.3 + s * 2.75, 0.05, 0); for (const t of [-1, 1]) p(ust, C(0.24, 0.24, 0.04, 4), 0xf2c230, 0.3 + s * 2.4, 0.05, t * 1.5); }
    const o = new THREE.Group(); o.position.x = 0.3; ust.add(o); for (const z of [-0.8, 0.2]) for (const s of [-1, 1]) p(o, B(1.5, 0.04, 0.26), 0xf2c230, s * 0.52, 0.055, z).rotation.y = s * 0.7;
    p(g, B(0.5, 0.05, 1.1), 0x3b78c9, 1.9, 0.35, L + 0.4).rotation.x = 0.5; // ayrac
  }
  return g;
}

// Pamuk gibi toz yumagi: binlerce ince kivircik telden cizilmis, hep kameraya bakan resim (cok ucuz)
export function tozModel(no) {
  let k = 31 + no * 77; const R = () => (k = (k * 9301 + 49297) % 233280) / 233280, g = new THREE.Group();
  const t = doku(256, 256, x => {
    const h = x.createRadialGradient(128, 140, 20, 128, 140, 92); h.addColorStop(0, 'rgba(160,153,145,1)'); h.addColorStop(0.7, 'rgba(160,153,145,0.85)'); h.addColorStop(1, 'rgba(160,153,145,0)'); x.fillStyle = h; x.fillRect(0, 0, 256, 256);
    x.lineCap = 'round';
    for (let i = 0; i < 1500; i++) {
      const a = R() * 6.283, u = Math.sqrt(R()) * (92 + 10 * Math.sin(a * 3 + no) + 7 * Math.sin(a * 5)), px = 128 + Math.cos(a) * u, py = 138 + Math.sin(a) * u * 0.88, isik = Math.max(0, Math.min(1, 0.62 - (py - 138) / 190 - (px - 128) / 500 + (R() - 0.5) * 0.35)), c = 118 + isik * 112;
      x.strokeStyle = `rgba(${c | 0},${c * 0.965 | 0},${c * 0.92 | 0},${0.35 + R() * 0.4})`; x.lineWidth = 0.8 + R() * 1.3; const q = 5 + R() * 13, b = R() * 6.283; x.beginPath(); x.arc(px, py, q, b, b + 1.2 + R() * 2.6); x.stroke();
    }
    x.shadowColor = 'rgba(60,50,40,0.6)'; x.shadowBlur = 5; // takilmis dugme / iplik / kirinti
    if (no % 3 === 0) { x.fillStyle = '#3b78c9'; x.beginPath(); x.arc(162, 112, 15, 0, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = '#1f4a86'; for (const [i, j] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { x.beginPath(); x.arc(162 + i, 112 + j, 2.2, 0, 7); x.fill(); } }
    else if (no % 3 === 1) { x.strokeStyle = '#e5647a'; x.lineWidth = 4; x.beginPath(); x.moveTo(82, 150); x.bezierCurveTo(100, 80, 140, 170, 160, 110); x.bezierCurveTo(168, 84, 200, 100, 186, 128); x.stroke(); }
    else { x.fillStyle = '#d9a05a'; for (const [i, j, r] of [[100, 118, 10], [112, 126, 7], [168, 150, 8]]) { x.beginPath(); x.arc(i, j, r, 0, 7); x.fill(); } }
  });
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); m.scale.set(6.4, 6.4, 1); m.position.y = 2.5; g.add(m);
  const y = new THREE.Mesh(new THREE.CircleGeometry(2.6, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a1808, transparent: true, opacity: 0.28, depthWrite: false })); y.position.y = 0.12; g.add(y); // golge
  return g;
}

// Kagit havlu rulosu tunel: karton, sarmal ek yeri, ustunde kalmis desenli havlu
export function ruloTunel(r = 10, boy = 18) {
  const g = new THREE.Group(), geo = q => new THREE.CylinderGeometry(q, q, boy, 48, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  const karton = (x, w, h, c) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? 'rgba(110,72,30,0.12)' : 'rgba(255,235,195,0.16)'; x.fillRect(Math.random() * w, Math.random() * h, 4 + Math.random() * 14, 1.5); }
    for (let i = -3; i < 6; i++) { x.strokeStyle = 'rgba(105,66,26,0.55)'; x.lineWidth = 4; x.beginPath(); x.moveTo(i * 230, h); x.lineTo(i * 230 + 420, 0); x.stroke(); x.strokeStyle = 'rgba(255,238,205,0.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(i * 230 + 5, h); x.lineTo(i * 230 + 425, 0); x.stroke(); } };
  const dis = doku(1024, 588, (x, w, h) => {
    karton(x, w, h, '#d2a56d');
    x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h * 0.52); for (let i = 64; i >= 0; i--) x.lineTo(i * 16, h * 0.52 + (i % 2) * 9); x.closePath(); x.save(); x.shadowColor = 'rgba(60,35,10,0.5)'; x.shadowBlur = 12; x.fillStyle = '#fffdf6'; x.fill(); x.restore(); x.save(); x.clip(); // havlu
    x.strokeStyle = 'rgba(150,170,200,0.3)'; x.lineWidth = 2; for (let i = -12; i < 40; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 330, 330); x.moveTo(i * 32, 0); x.lineTo(i * 32 - 330, 330); x.stroke(); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const a = 60 + i * 115 + (j % 2) * 57, b = 45 + j * 105; for (let t = 0; t < 5; t++) { x.fillStyle = (i + j) % 2 ? '#e5647a' : '#3b8fe0'; x.beginPath(); x.arc(a + Math.cos(t * 1.257) * 13, b + Math.sin(t * 1.257) * 13, 9, 0, 7); x.fill(); } x.fillStyle = '#ffc928'; x.beginPath(); x.arc(a, b, 7, 0, 7); x.fill(); }
    x.restore();
  }), ic = doku(1024, 588, (x, w, h) => karton(x, w, h, '#b98a55'));
  const M = (map, side) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, side });
  const a = new THREE.Mesh(geo(r + 0.35), M(dis, THREE.FrontSide)), b = new THREE.Mesh(geo(r), M(ic, THREE.BackSide)); a.castShadow = b.castShadow = true; g.add(a, b);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.35, 48, 1, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe8c794, roughness: 0.9, side: THREE.DoubleSide })); m.position.z = s * boy / 2; g.add(m); }
  return g;
}

// Saksi tunelinin disi: elle boyanmis kusak
export const saksiDoku = kenar => doku(1024, kenar ? 128 : 512, (x, w, h) => {
  x.fillStyle = '#c9683c'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? 'rgba(120,50,20,0.12)' : 'rgba(255,200,160,0.14)'; x.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 22, 2); }
  if (kenar) { x.fillStyle = '#fff3dc'; for (let i = 0; i < 32; i++) { x.beginPath(); x.arc(16 + i * 32, h / 2, 9, 0, 7); x.fill(); } return; }
  x.fillStyle = '#fff3dc'; x.fillRect(0, 150, w, 12); x.fillRect(0, 350, w, 12);
  x.strokeStyle = '#4aa3a0'; x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 32; i++) x[i ? 'lineTo' : 'moveTo'](i * 32, i % 2 ? 195 : 317); x.stroke();
  for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? '#ffc928' : '#fff3dc'; x.beginPath(); x.arc(i * 32, i % 2 ? 300 : 212, 9, 0, 7); x.fill(); }
});
