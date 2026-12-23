// 3. pist: babaannenin arka bahcesi. Zemin y=0, ev z=-313'un gerisinde (+z tarafinda).
import { saksiDoku } from './esya.js';
import { evArka } from './evarka.js';
import { SARI, KIRMIZI } from './uyari.js';
import * as THREE from 'three';
import { birlestir } from './oda.js';

const S = 0.62; // cizilen plan bu oranla kuculur
export const BAHCE = {
  tur: 2, hiz: 1.12, rakip: 1.06, yol: 15, ornek: 1000,
  // tas avlu -> buyuk donus -> sebze tarhi -> saksi tuneli -> havuz koprusu -> camur -> fiskiye -> camasir ipi -> avlu
  noktalar: [[120, -410], [20, -410], [-90, -408], [-200, -412], [-310, -430], [-390, -470], [-420, -535], [-400, -600], [-340, -640], [-270, -640], [-200, -610], [-130, -600], [-70, -640], [-50, -700], [-80, -760], [-130, -810], [-130, -870], [-90, -915], [0, -930], [110, -920], [210, -905], [300, -880], [390, -840], [430, -770], [410, -700], [340, -660], [270, -640], [230, -590], [250, -540], [320, -522], [415, -516], [480, -464], [428, -406], [320, -402], [220, -408]].map(([x, z]) => [x * S, -400 + (z + 410) * S]),
  hizli: [0.085, 0.325, 0.51, 0.585, 0.935], rampa: [0.125, 0.635], kutu: [0.05, 0.235, 0.49, 0.735], kule: [[0.17, 3], [0.385, -3], [0.665, 3], [0.9, -3]],
  birikinti: 0.695, tunel: 0.44, havuz: 0.555, kostebek: [[0.285, -3.6], [0.3, 3.6], [0.355, 0]], fiskiye: 0.815, ip: 0.965
};
const doku = (w, h, ciz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

export const bahceYolDokusu = () => doku(128, 256, x => { // sikismis toprak, iki yani tebesir
  x.fillStyle = '#c39a68'; x.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 700; i++) { x.fillStyle = ['rgba(120,82,45,0.18)', 'rgba(240,215,170,0.25)', 'rgba(150,140,125,0.35)'][i % 3]; x.fillRect(Math.random() * 126, Math.random() * 254, 1 + Math.random() * 3, 1 + Math.random() * 2); }
  const teb = (a, w, y0, y1) => { x.fillStyle = '#fffdf4'; for (let y = y0; y < y1; y++) for (let k = 0; k < w; k++) if (Math.random() < 0.8) x.fillRect(a + k, y, 1, 1); };
  teb(4, 8, 0, 256); teb(116, 8, 0, 256); for (let y = 12; y < 256; y += 64) teb(61, 6, y, y + 32);
});

// Korkuluk: cakil tasi, camasir mandali, minik cit
export function bahceKorkuluk(scene, spots, BL) {
  const o = new THREE.Object3D(), col = new THREE.Color(), g3 = [[], [], []];
  spots.forEach((q, i) => g3[Math.floor(i / 20) % 3].push(q));
  const tur = [
    [new THREE.IcosahedronGeometry(1, 1).scale(0.95, 0.75, 1.3), 0.5, [0xb9b4aa, 0x9b978f, 0xd2ccbf, 0x8a8f93]],
    [new THREE.BoxGeometry(1.1, 1.1, BL - 0.25), 0.55, [0xe8b86a, 0xe5647a, 0x4aa3a0, 0xf2c230]],
    [new THREE.CylinderGeometry(0.55, 0.65, 2, 7), 1, [0xa9713f, 0x8f5d33, 0xba8450]]
  ];
  tur.forEach(([geo, y, renk], k) => {
    const n = k === 2 ? 2 : 1, m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), g3[k].length * n);
    g3[k].forEach((q, i) => { for (let u = 0; u < n; u++) { const d = n === 2 ? (u - 0.5) * BL * 0.5 : 0; o.position.set(q.x + Math.sin(q.h) * d, y, q.z + Math.cos(q.h) * d); o.rotation.y = q.h + (k === 0 ? Math.sin(i * 7.3) * 0.4 : 0); o.updateMatrix(); m.setMatrixAt(i * n + u, o.matrix); m.setColorAt(i * n + u, col.setHex(renk[(i + u) % renk.length])); } });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  });
}

// Duran her sey; ana dosyadaki birlestir() bunlari tek parca yapar
export function bahceKur({ scene, yol, uzaklik, WALL_D, ipT = BAHCE.ip, kapilar = [] }) { // kapilar: buyuk finalde bos birakilan x araliklari
  let k = 11; const R = () => (k = (k * 9301 + 49297) % 233280) / 233280, sec = a => a[Math.floor(R() * a.length)], N = yol.length;
  const mat = {}, M = c => mat[c] || (mat[c] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const p = (g, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const B = (...a) => new THREE.BoxGeometry(...a), C = (...a) => new THREE.CylinderGeometry(...a), K = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
  const nokta = (t, l) => { const q = yol[Math.round(t * N) % N]; return [q.pos.x + q.norm.x * l, q.pos.z + q.norm.z * l, Math.atan2(q.tan.x, q.tan.z)]; };
  const yer = (x, z, boy, ry = 0, olcek = 1) => { const g = new THREE.Group(); if (uzaklik(x, z) < WALL_D + boy) { if (!kapilar.length) console.warn('yola yakin', Math.round(x), Math.round(z)); return g; } g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(olcek); scene.add(g); return g; };
  // --- cim ve avlu
  const cimT = doku(256, 256, x => { x.fillStyle = '#6fb653'; x.fillRect(0, 0, 256, 256); x.fillStyle = 'rgba(255,255,190,0.10)'; x.fillRect(0, 0, 128, 256); for (let i = 0; i < 2600; i++) { x.fillStyle = i % 2 ? 'rgba(40,100,35,0.22)' : 'rgba(190,230,120,0.22)'; x.fillRect(Math.random() * 256, Math.random() * 256, 1, 3 + Math.random() * 5); } });
  cimT.repeat.set(18, 12); const cim = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cimT, roughness: 0.95 })); cim.position.set(0, -0.06, -825); cim.receiveShadow = true; scene.add(cim);
  for (let i = -7; i < 7; i++) for (let j = 0; j < 3; j++) p(scene, B(45.5, 0.4, 35), sec([0xcfc6b6, 0xc2b8a6, 0xd8d0c2, 0xb9b1a3]), i * 47 + 23 + (j % 2) * 12, -0.18, -331 - j * 36.5);
  evArka(p, scene, kapilar); // duvarin ustundeki susler: js/evarka.js
  // --- evin arka yuzu
  { const s = [-380, ...kapilar.flat(), 380]; for (let i = 0; i < s.length; i += 2) p(scene, B(s[i + 1] - s[i], 9, 26), 0xd8cfbf, (s[i] + s[i + 1]) / 2, 4, -322); } p(scene, B(120, 16, 34), 0xc9bfae, 0, 6, -332);
  p(scene, B(112, 232, 6), 0xffffff, 0, 130, -315); p(scene, B(92, 216, 6), 0x3f8f9b, 0, 122, -318); p(scene, B(60, 70, 3), 0xbfe3f2, 0, 178, -321); p(scene, K(5), 0xf2c230, 34, 118, -323); p(scene, B(26, 34, 3), 0x3a3f4a, 0, 45, -321); // kedi kapisi
  for (const s of [-1, 1]) { p(scene, B(136, 116, 6), 0xffffff, s * 210, 190, -315); p(scene, B(120, 100, 4), 0xbfe3f2, s * 210, 190, -318); p(scene, B(5, 100, 4), 0xffffff, s * 210, 190, -320); p(scene, B(120, 5, 4), 0xffffff, s * 210, 190, -320); p(scene, B(140, 18, 22), 0xa9713f, s * 210, 124, -326); for (let i = -4; i <= 4; i++) p(scene, K(8, 8, 6), sec([0xf28ab2, 0xffc928, 0xffffff, 0xe5392f]), s * 210 + i * 14, 140, -326); }
  for (let i = -6; i <= 6; i++) p(scene, B(20, 4, 74), i % 2 ? 0xffffff : 0xe5534b, i * 20, 268, -345).rotation.x = -0.35;
  // --- cit, aycicekleri
  for (let x = -430; x <= 430; x += 17) p(scene, B(12, 78, 4), 0xffffff, x, 39, -790); for (const s of [-1, 1]) for (let z = -340; z >= -790; z -= 17) p(scene, B(4, 78, 12), 0xffffff, s * 430, 39, z);
  for (const y of [22, 58]) { p(scene, B(860, 8, 4), 0xf4f4f0, 0, y, -787); for (const s of [-1, 1]) p(scene, B(4, 8, 450), 0xf4f4f0, s * 427, y, -565); }
  for (let i = 0; i < 13; i++) { const x = -390 + i * 65, h = 95 + R() * 45, g = yer(x, -768, 4); p(g, C(1.6, 2.2, h, 7), 0x4f9d4a, 0, h / 2, 0); p(g, C(9, 9, 4, 16).rotateX(Math.PI / 2), 0x6b4423, 0, h, 4); for (let a = 0; a < 12; a++) { const u = a / 12 * 6.283; p(g, K(6, 8, 6).scale(1.5, 0.6, 0.3).rotateZ(u), 0xffc928, Math.cos(u) * 14, h + Math.sin(u) * 14, 3); } for (const s of [-1, 1]) p(g, K(9, 8, 6).scale(1.3, 0.2, 0.7), 0x5fae4e, s * 10, h * 0.45, 0); }
  // --- sebze tarhi
  const sebze = {
    lahana: g => { p(g, K(5), 0xa8d977, 0, 4, 0); for (let i = 0; i < 6; i++) p(g, K(4.6, 10, 8).scale(1, 0.75, 0.3).rotateY(-i * 1.047 + 1.57), 0x7cc060, Math.cos(i * 1.047) * 5, 3.8, Math.sin(i * 1.047) * 5); },
    havuc: g => { for (const [x, z] of [[-4, 0], [4, 2], [0, -5]]) { p(g, C(2, 1.4, 3.4, 12), 0xf08a2c, x, 1.7, z); for (let i = 0; i < 5; i++) p(g, new THREE.ConeGeometry(0.6, 9, 5), 0x4f9d4a, x + Math.cos(i * 1.26) * 1.4, 7, z + Math.sin(i * 1.26) * 1.4).rotation.set(Math.sin(i * 1.26) * 0.4, 0, -Math.cos(i * 1.26) * 0.4); } },
    kabak: g => { for (let i = 0; i < 8; i++) p(g, K(4.6, 10, 8).scale(1, 1.05, 1), i % 2 ? 0xf08a2c : 0xe57a1f, Math.cos(i * 0.785) * 3.6, 4.6, Math.sin(i * 0.785) * 3.6); p(g, C(0.7, 1.2, 4, 6), 0x5f7f3a, 0, 10.5, 0); },
    domates: g => { p(g, C(0.7, 0.7, 34, 6), 0xba8450, 0, 17, 0); for (let i = 0; i < 6; i++) p(g, new THREE.IcosahedronGeometry(5, 0), 0x4f9d4a, Math.cos(i * 2.2) * 3, 6 + i * 4.4, Math.sin(i * 2.2) * 3); for (let i = 0; i < 7; i++) p(g, K(2.3, 10, 8), 0xe5392f, Math.cos(i * 1.7) * 6.4, 6 + i * 3.4, Math.sin(i * 1.7) * 6.4); }
  };
  const ad = Object.keys(sebze);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const [x, z] = nokta(0.265 + i * 0.0175, s * (20 + (i % 2) * 3)); if (uzaklik(x, z) < WALL_D + 8.5) continue; const g = yer(x, z, 8, R() * 6); p(g, K(10, 14, 8).scale(1, 0.12, 1), 0x7a5230, 0, 0, 0); sebze[ad[(i + (s > 0 ? 2 : 0)) % 4]](g); }
  // --- devrilmis saksi: tunel
  { const [x, z, h] = nokta(BAHCE.tunel, 0), g = new THREE.Group(), t = new THREE.MeshStandardMaterial({ color: 0xc9683c, roughness: 0.8, side: THREE.DoubleSide }); g.position.set(x, 0, z); g.rotation.y = h; scene.add(g);
    for (const [r1, r2, b, zz] of [[13.5, 12.4, 22, 0], [15, 15, 5, -12]]) { const m = new THREE.Mesh(C(r1, r2, b, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), t); m.position.z = zz; m.castShadow = true; g.add(m);
      const d = new THREE.Mesh(C(r1 + 0.12, r2 + 0.12, b, 40, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: saksiDoku(zz !== 0), roughness: 0.8 })); d.position.z = zz; g.add(d); }
    const [tx, tz] = nokta(BAHCE.tunel - 0.012, 20), y = yer(tx, tz, 9); p(y, K(9, 16, 10).scale(1.2, 0.4, 1), 0x5b3d24, 0, 0, 0); for (let i = 0; i < 5; i++) { p(y, C(0.5, 0.5, 8, 5), 0x4f9d4a, i * 3 - 6, 6, (i % 2) * 4 - 2); p(y, K(2.2, 8, 6), 0xf28ab2, i * 3 - 6, 10.5, (i % 2) * 4 - 2); } }
  // --- sus havuzu ve tahta kopru
  { const [x, z, h] = nokta(BAHCE.havuz, 0), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = h; scene.add(g);
    const su = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2).scale(50, 1, 38), new THREE.MeshStandardMaterial({ color: 0x3fa7d6, roughness: 0.08, transparent: true, opacity: 0.92 })); su.receiveShadow = true; g.add(su);
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, px = Math.cos(a) * 52, pz = Math.sin(a) * 40; if (Math.abs(px) < WALL_D + 5) continue; p(g, new THREE.IcosahedronGeometry(3.4 + R() * 1.6, 1).scale(1.2, 0.7, 1), sec([0xb9b4aa, 0x9b978f, 0xd2ccbf]), px, 0.8, pz); }
    for (const [a, b, r] of [[-28, 12, 5], [-34, -8, 4], [24, -16, 5.5], [33, 10, 4.2], [-20, -20, 3.6]]) { p(g, C(r, r, 0.3, 20), 0x4f9d4a, a, 0.25, b); if (r > 4.5) for (let i = 0; i < 6; i++) p(g, K(1.6, 8, 6).scale(1, 1.3, 0.6), 0xffc4dc, a + Math.cos(i * 1.05) * 1.6, 1.6, b + Math.sin(i * 1.05) * 1.6); }
    for (const [a, b] of [[-24, -4], [20, 6], [28, -4]]) { p(g, K(2, 10, 6).scale(0.7, 0.2, 1.7), 0xff8a2c, a, 0.15, b); p(g, new THREE.ConeGeometry(1.3, 2.4, 4).rotateX(Math.PI / 2).scale(1, 0.2, 1), 0xff8a2c, a, 0.15, b + 4); }
    { const o = new THREE.Group(); o.position.set(-24, 0, 20); g.add(o); p(o, K(5.4).scale(1, 0.75, 1.25), 0xffd93d, 0, 3.4, 0); p(o, K(3.5), 0xffd93d, 0, 8.6, 3.4); p(o, B(2.8, 0.9, 2.6), 0xf08a2c, 0, 8.2, 7.2); for (const s of [-1, 1]) p(o, K(0.6, 6, 5), 0x222222, s * 1.6, 9.6, 6.2); }
    for (let i = Math.round((BAHCE.havuz - 0.026) * N); i <= (BAHCE.havuz + 0.026) * N; i++) { const q = yol[i]; p(scene, B(15.4, 0.06, 1.42), i % 3 ? 0xb98047 : 0xa9713f, q.pos.x, 0.07 + (i % 2) * 0.01, q.pos.z).rotation.y = Math.atan2(q.tan.x, q.tan.z); } }
  // --- bahce cuceleri: seyirci
  for (const [t, l, c, ry] of [[0.02, -17, 0xd8453c, 0], [0.215, 18, 0x3b7fd0, 0], [0.6, -18, 0x2f9e5a, 0], [0.665, 18, 0xf2c230, 0], [0.915, 17, 0x8e44ad, 0]]) { const [x, z, h] = nokta(t, l), g = yer(x, z, 5, h + (l > 0 ? -1.57 : 1.57) * -1); p(g, C(3.4, 4.4, 8, 14), c, 0, 4, 0); p(g, B(9, 1, 1), 0x3a2a1c, 0, 5, 3.6).scale.x = 0.7; p(g, K(3.4), 0xf6c9a4, 0, 10.4, 0); p(g, K(3.3).scale(1, 1.25, 0.6), 0xffffff, 0, 8, 1.9); p(g, K(0.9, 8, 6), 0xe98d72, 0, 10.6, 3.5); p(g, new THREE.ConeGeometry(3.9, 11, 16), 0xe5392f, 0, 17.4, 0); for (const s of [-1, 1]) { p(g, K(0.45, 6, 5), 0x222222, s * 1.3, 11.4, 3.1); p(g, C(1.1, 1.1, 6, 8), c, s * 4.6, 8.6, 0).rotation.z = -s * 2.5; p(g, K(1.7, 8, 6).scale(1, 0.7, 1.5), 0x3a2a1c, s * 2, 1, 2.6); } }
  // --- sulama kabi, el arabasi, mangal, top, mantarlar, camasir direkleri
  { const g = yer(30, -470, 16, 0.6, 1.3); p(g, C(9, 10, 18, 24), 0x4aa3a0, 0, 9, 0); p(g, C(1.6, 2.4, 20, 10), 0x4aa3a0, 15, 13, 0).rotation.z = -0.9; p(g, C(4, 1.6, 4, 14), 0x4aa3a0, 24, 20, 0).rotation.z = -0.9; p(g, new THREE.TorusGeometry(8, 1.1, 8, 20, 3.4).rotateZ(1.4), 0x3f8f9b, -9, 11, 0); }
  { const g = yer(-120, -470, 34, 0.5, 1.5); p(g, C(17, 11, 14, 4).rotateY(0.785).scale(1.3, 1, 0.9), 0xd8453c, 0, 20, 0); p(g, K(13, 14, 8).scale(1.2, 0.5, 0.85), 0x5b3d24, 0, 26, 0); p(g, C(8, 8, 4, 20).rotateX(1.571), 0x2a2622, 22, 8, 0); for (const s of [-1, 1]) { p(g, B(56, 2, 2), 0xba8450, -10, 14, s * 8).rotation.z = -0.12; p(g, B(2, 14, 2), 0x3a3f4a, -14, 7, s * 8); } for (let i = 0; i < 5; i++) p(g, K(3, 8, 6), sec([0xf28ab2, 0xffc928, 0xffffff]), i * 5 - 10, 33, (i % 2) * 6 - 3); }
  { const g = yer(250, -350, 26, 0, 1.4); p(g, K(20, 20, 10).scale(1, 0.55, 1), 0x2a2622, 0, 48, 0); p(g, K(20, 20, 10).scale(1, 0.5, 1), 0xd8453c, 0, 53, 0); for (let i = 0; i < 3; i++) p(g, C(1.4, 1.4, 48, 6), 0x9aa0a6, Math.cos(i * 2.09) * 11, 22, Math.sin(i * 2.09) * 11); }
  { const g = yer(-330, -350, 22); p(g, K(20, 24, 16), 0xffffff, 0, 20, 0); for (const [a, b] of [[0, 0], [1.57, 0], [3.14, 0], [4.71, 0]]) p(g, K(8, 12, 8).scale(1, 1, 0.3).translate(0, 0, 18.3).rotateY(a), [0xe5392f, 0x3b7fd0, 0xf2c230, 0x2f9e5a][Math.round(a / 1.57)], 0, 20, 0); }
  for (let i = 0; i < 14; i++) { const x = (R() - 0.5) * 620, z = -430 - R() * 310, b = 0.7 + R() * 0.7; if (uzaklik(x, z) < WALL_D + 8) continue; const g = yer(x, z, 6, 0, b); p(g, C(1.3, 1.8, 6, 10), 0xfff3dc, 0, 3, 0); p(g, K(5, 14, 8, 0).scale(1, 0.7, 1), 0xe5392f, 0, 6.4, 0); for (let j = 0; j < 5; j++) p(g, K(0.8, 6, 5), 0xffffff, Math.cos(j * 1.26) * 3.4, 8.6, Math.sin(j * 1.26) * 3.4); }
  for (const s of [-1, 1]) { const [x, z] = nokta(ipT, s * 30); if (uzaklik(x, z) < WALL_D + 2) console.warn('direk yolda', s, uzaklik(x, z)); p(scene, C(1, 1.4, 38, 8), 0xba8450, x, 19, z); }
  // --- cim obekleri ve cicekler
  const [hx, hz] = nokta(BAHCE.havuz, 0), ot = [], cicek = [];
  for (let i = 0; i < 5200 && ot.length < 1500; i++) { const x = (R() - 0.5) * 760, z = -432 - R() * 345; if (Math.hypot(x - hx, z - hz) < 60 || uzaklik(x, z) < WALL_D + 3) continue; (i % 9 ? ot : cicek).push([x, z, R()]); }
  const o = new THREE.Object3D(), renk = new THREE.Color();
  const tekil = (parca) => { const P = [], Nn = []; for (const g0 of parca) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); return g; };
  const tutam = tekil([0, 1, 2, 3, 4].map(i => new THREE.ConeGeometry(0.42, 6 + (i % 3), 3).translate(0, 3 + (i % 3) / 2, 0).rotateZ((i - 2) * 0.17).rotateY(i * 1.3).translate(Math.cos(i * 2.5) * 0.9, 0, Math.sin(i * 2.5) * 0.9)));
  const bas = tekil([...[0, 1, 2, 3, 4].map(i => new THREE.IcosahedronGeometry(1.1, 0).scale(1, 0.5, 1).translate(Math.cos(i * 1.257) * 1.4, 8, Math.sin(i * 1.257) * 1.4)), new THREE.CylinderGeometry(0.16, 0.2, 8, 4).translate(0, 4, 0)]);
  for (const [geo, l, cs] of [[tutam, ot, [0x5fa845, 0x74b954, 0x4f9a42]], [bas, cicek, [0xffffff, 0xffd93d, 0xf28ab2, 0xb58cf0]]]) { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), l.length); l.forEach(([x, z, r], i) => { o.position.set(x, 0, z); o.rotation.y = r * 40; o.scale.setScalar(0.65 + r * 0.8); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, renk.setHex(cs[i % cs.length])); }); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); }
}

// Hareketliler: kostebekler, fiskiye, camasirlar, kelebekler
export function bahceEngeller({ scene, yol, araclar, ses, bildir, ipT = BAHCE.ip, ters = false }) {
  const N = yol.length, oyuncu = araclar[0], M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const p = (g, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, K = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
  const al = (t, l) => { const q = yol[Math.round(t * N) % N]; return { x: q.pos.x + q.norm.x * l, z: q.pos.z + q.norm.z * l, h: Math.atan2(q.tan.x, q.tan.z), q }; };
  let zaman = 0;
  const kostebek = BAHCE.kostebek.map(([t, l], i) => {
    const a = al(t, l), y = new THREE.Group(), g = new THREE.Group(); y.position.set(a.x, 0, a.z); y.rotation.y = a.h + (ters ? 0 : Math.PI); scene.add(y);
    const cukur = new THREE.Mesh(new THREE.CircleGeometry(2.1, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2b1a0e })); cukur.position.y = 0.09; y.add(cukur);
    const halka = new THREE.Mesh(new THREE.RingGeometry(2.9, 3.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); halka.position.y = 0.1; halka.renderOrder = 2; y.add(halka); // cikacagini haber verir
    const tepe = new THREE.Group(); for (let j = 0; j < 11; j++) p(tepe, new THREE.IcosahedronGeometry(0.55 + (j % 3) * 0.12, 0), j % 2 ? 0x7a5230 : 0x5b3d24, Math.cos(j * 0.571) * 2.3, 0.15, Math.sin(j * 0.571) * 2.3); birlestir(tepe); y.add(tepe);
    p(g, K(1.6).scale(1, 1.35, 1), 0x5a4a52, 0, 1.2, 0); p(g, K(0.95).scale(1, 0.8, 1.1), 0xd9b8a8, 0, 1.7, 1.2); p(g, K(0.42, 8, 6), 0xf0708a, 0, 2, 2.2); for (const s of [-1, 1]) { p(g, K(0.62, 10, 8).scale(1, 1, 0.4), 0xffffff, s * 0.66, 2.5, 1.15); p(g, K(0.27, 6, 5), 0x111111, s * 0.62, 2.5, 1.42); p(g, K(0.6, 8, 6).scale(1, 0.4, 1.2), 0xf0a8a0, s * 1.6, 1.1, 0.9); p(g, new THREE.BoxGeometry(0.3, 0.5, 0.15), 0xffffff, s * 0.17, 1.15, 2.05); }
    const kask = p(g, new THREE.SphereGeometry(1.5, 14, 8, 0, 6.283, 0, 1.5), 0xf2c230, 0, 2.75, -0.1); kask.scale.y = 0.8; birlestir(g); y.add(g);
    return { ...a, g, halka, faz: i * 1.15 };
  });
  const yuk = (m, t = zaman) => { const u = ((t + m.faz) % 3.2) / 3.2; return u < 0.1 ? u / 0.1 : u < 0.42 ? 1 : u < 0.52 ? 1 - (u - 0.42) / 0.1 : 0; };
  // fiskiye
  const f = al(BAHCE.fiskiye, 17), ERIM = 27, fg = new THREE.Group(), bas = new THREE.Group(); fg.position.set(f.x, 0, f.z); scene.add(fg);
  p(fg, new THREE.CylinderGeometry(2.6, 3.2, 1.2, 16), 0x2f9e5a, 0, 0.6, 0); p(fg, new THREE.CylinderGeometry(0.6, 0.8, 5, 10), 0xc9ced2, 0, 3, 0); p(bas, new THREE.BoxGeometry(1, 1, 4), 0xf2c230, 0, 5.6, 1); fg.add(bas);
  const DM = 34, damla = new THREE.InstancedMesh(K(0.42, 6, 5), new THREE.MeshBasicMaterial({ color: 0xc8efff, transparent: true, opacity: 0.85 }), DM), o = new THREE.Object3D(); damla.frustumCulled = false; scene.add(damla);
  const hal = new THREE.Mesh(new THREE.CircleGeometry(ERIM - 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a4a60, transparent: true, opacity: 0.16, depthWrite: false })); hal.position.set(f.x, 0.11, f.z); scene.add(hal);
  const yon = () => zaman * 1.5;
  // camasir ipi
  const ip = al(ipT, 0), ig = new THREE.Group(); ig.position.set(ip.x, 35, ip.z); ig.rotation.y = ip.h; scene.add(ig); p(ig, new THREE.CylinderGeometry(0.25, 0.25, 60, 5).rotateZ(Math.PI / 2), 0xffffff, 0, 0, 0);
  const bez = [], as = (x, yap) => { const g = new THREE.Group(); yap(g); for (const s of [-1, 1]) p(g, new THREE.BoxGeometry(0.8, 3, 1), 0xe8b86a, s * 4, 0, 0); birlestir(g); g.position.x = x; ig.add(g); bez.push(g); }, X = (w, h) => new THREE.BoxGeometry(w, h, 0.5);
  as(-19, g => { p(g, X(10, 22), 0xe5534b, 0, -11, 0); for (let i = 0; i < 3; i++) p(g, new THREE.BoxGeometry(10.1, 2.4, 0.6), 0xffffff, 0, -4 - i * 6.5, 0); });
  as(0, g => { p(g, X(17, 9), 0xfff0f5, 0, -5, 0); for (const s of [-1, 1]) { p(g, X(8, 14), 0xfff0f5, s * 4.6, -14, 0); p(g, X(8.6, 1.6), 0xf28ab2, s * 4.6, -21, 0); } for (const [a, b] of [[-5, -6], [4, -8], [-3, -15], [6, -16]]) p(g, K(1.2, 8, 6).scale(1, 1, 0.4), 0xf28ab2, a, b, 0.2); }); // babaannenin puantiyeli donu
  as(18, g => { p(g, X(5, 14), 0x3b7fd0, -3, -7, 0); p(g, X(8, 5), 0x3b7fd0, -1.5, -15, 0); p(g, X(5, 2), 0xffffff, -3, -2, 0.1); });
  // ugur bocekleri: yol kenarindaki tasta durur, arada bir ucup geri konar (sadece sus)
  const UGUR = [[0.15, -14], [0.64, 14]].map(([t, l], i) => {
    const a = al(t, l), tas = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 2).scale(1.25, 0.62, 1.1), M(0xb9b4aa)); tas.position.set(a.x, 0.5, a.z); tas.castShadow = tas.receiveShadow = true; scene.add(tas);
    const g = new THREE.Group(), KOY = 0x241c1c; p(g, K(1.35, 16, 10).scale(1, 0.5, 1.25), KOY, 0, 0.45, 0); p(g, K(0.85, 14, 10), KOY, 0, 0.75, 1.75);
    for (const s of [-1, 1]) { p(g, K(0.3, 10, 8), 0xffffff, s * 0.36, 1.02, 2.38); p(g, K(0.15, 6, 5), 0x111111, s * 0.36, 1.04, 2.63); p(g, new THREE.CylinderGeometry(0.06, 0.06, 0.9, 5).rotateX(0.5).rotateY(s * 0.6), KOY, s * 0.42, 1.8, 2); p(g, K(0.14, 6, 5), KOY, s * 0.55, 2.2, 2.2); for (const z of [-0.8, 0.1, 0.9]) p(g, new THREE.CylinderGeometry(0.11, 0.09, 0.8, 5).rotateZ(s * 0.7), KOY, s * 1.35, 0.15, z); }
    birlestir(g);
    const kabuk = [-1, 1].map(s => { const k = new THREE.Group(), m = p(k, new THREE.SphereGeometry(1.55, 12, 10, s > 0 ? Math.PI / 2 : Math.PI * 1.5, Math.PI, 0, Math.PI / 2).scale(1, 0.95, 1.25), 0xe5342b, 0, 0, -1.2); m.material.side = THREE.DoubleSide; m.material.roughness = 0.3;
      for (const [u, v, r] of [[0.75, 0.75, 0.34], [2, 0.8, 0.3], [1.35, 1.2, 0.26]]) { const x = Math.sin(v) * Math.sin(u) * 1.55 * s, y = Math.cos(v) * 1.47, z = Math.sin(v) * Math.cos(u) * 1.94; const b = p(k, K(r, 10, 8).scale(1, 1, 0.25), KOY, x, y, z - 1.2); b.lookAt(x * 2, y * 2, z * 2 - 1.2); }
      birlestir(k); k.position.set(0, 0.4, 1.2); g.add(k); return k; });
    const tul = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(1.7, 1, 0.75).translate(s * 1.7, 0, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); m.position.set(0, 1.2, 0); g.add(m); return m; });
    scene.add(g); return { ...a, g, kabuk, tul, yon0: a.h + (ters ? 0 : Math.PI) + (l > 0 ? -0.6 : 0.6), faz: i * 5 };
  });
  // kelebekler
  // tek parca kanat: koyu kenar + iki yuzde renk ve benekler (renkler noktalarda)
  const kanat = (s, r1, r2) => {
    const P = [], C = [], koy = (g, k, y) => { g = g.index ? g.toNonIndexed() : g; const q = g.attributes.position.array, w = new THREE.Color(k); for (let i = 0; i < q.length; i += 3) { P.push(q[i] * s, y, q[i + 1]); C.push(w.r, w.g, w.b); } };
    const sk = (n, k = 1) => { const v = n.map(q => new THREE.Vector2(...q)), o = v.reduce((a, q) => a.add(q), new THREE.Vector2()).divideScalar(v.length); return new THREE.ShapeGeometry(new THREE.Shape(new THREE.SplineCurve([...v, v[0]].map(q => q.clone().sub(o).multiplyScalar(k).add(o))).getPoints(26))); };
    const ust = [[0.1, 0.1], [0.9, 1.7], [2.3, 2.1], [2.9, 1.3], [2.2, 0.35]], alt = [[0.1, 0], [1.6, -0.1], [1.9, -1.1], [1.2, -1.9], [0.45, -1.2]], ben = (x, z, r, k, y) => koy(new THREE.CircleGeometry(r, 12).translate(x, z, 0), k, y);
    koy(sk(ust), 0x4a2c1c, 0); koy(sk(alt), 0x4a2c1c, 0.01);
    for (const y of [-0.04, 0.05]) { koy(sk(ust, 0.82), r1, y); koy(sk(alt, 0.78), r2, y); const z = y * 1.6; ben(2.2, 1.4, 0.3, 0xfff4d8, z); ben(1.45, 1, 0.18, 0xfff4d8, z); ben(1.25, -1, 0.24, 0xe2502c, z); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  };
  const kel = [[0.1, 0xff9a2e, 0xffc04d], [0.4, 0xf28ab2, 0xffc2d8], [0.72, 0x5fb4f5, 0xb5defc]].map(([t, r1, r2], i) => {
    const a = al(t, i % 2 ? 18 : -18), g = new THREE.Group(), kan = [-1, 1].map(s => kanat(s, r1, r2)), K2 = 0x4a2c1c;
    p(g, K(0.2, 8, 8).scale(1, 1, 5), K2, 0, 0, -0.2); p(g, K(0.3, 10, 8), K2, 0, 0.05, 0.95); for (const s of [-1, 1]) { p(g, K(0.09, 6, 5), 0xffffff, s * 0.15, 0.2, 1.14); p(g, new THREE.CylinderGeometry(0.035, 0.035, 0.9, 5).rotateX(1.15).rotateY(s * 0.5), K2, s * 0.3, 0.3, 1.55); p(g, K(0.09, 6, 5), K2, s * 0.5, 0.5, 1.95); }
    birlestir(g); g.add(...kan); scene.add(g); return { ...a, g, kan, i };
  });
  return {
    adim(dt) {
      zaman += dt;
      const a = yon();
      for (const q of araclar) {
        q.kos = (q.kos || 0) - dt; q.fis = (q.fis || 0) - dt;
        if (q.kos <= 0 && q.y < 2) for (const m of kostebek) if (Math.hypot(q.x - m.x, q.z - m.z) < 2.7 && yuk(m) > 0.45) {
          q.kos = 2.5; if (!(q.kalkan > 0)) { q.don = 0.8; q.bagisik = Math.max(q.bagisik || 0, 1.5); if (q === oyuncu) q.boostTimer = 0; }
          if (q === oyuncu) { ses('vur'); bildir(q.kalkan > 0 ? 'KAPAK KORUDU!' : 'KÖSTEBEK!'); } break;
        }
        const dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz);
        if (q.fis <= 0 && d < ERIM && q.y < 6) { let e = Math.atan2(dx, dz) - a; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) < 0.13) {
          q.fis = 1.5; q.sut = 1.1; if (q === oyuncu) { q.sutYon = Math.random() < 0.5 ? -1 : 1; q.vx += dx / d * 9; q.vz += dz / d * 9; ses('sut'); bildir('ISLANDIN!'); } else q.lv += (Math.random() < 0.5 ? -1 : 1) * 6;
        } }
      }
    },
    ciz() {
      for (const m of kostebek) { const h = yuk(m); m.g.position.y = -4.6 + h * 4.6; m.g.visible = h > 0.02; m.g.rotation.y = Math.sin(zaman * 5 + m.faz) * 0.25;
        const cikti = h > 0.45, gelir = yuk(m, zaman + 0.45) > 0.45 || yuk(m, zaman + 0.9) > 0.45, k = m.halka.material; k.color.setHex(cikti ? KIRMIZI : SARI); k.opacity = cikti ? 0.95 : gelir ? (Math.sin(zaman * 22) > 0 ? 0.95 : 0.35) : 0; m.halka.visible = k.opacity > 0; }
      const a = yon(); bas.rotation.y = a;
      for (let i = 0; i < DM; i++) { const u = ((i / DM) + zaman * 1.1) % 1, s = Math.sin(i * 9.1) * 0.07; o.position.set(f.x + Math.sin(a + s - u * 0.12) * u * ERIM, 5.8 + u * 9 - u * u * 14.6, f.z + Math.cos(a + s - u * 0.12) * u * ERIM); o.scale.setScalar(0.7 + u * 0.9); o.updateMatrix(); damla.setMatrixAt(i, o.matrix); } damla.instanceMatrix.needsUpdate = true;
      bez.forEach((g, i) => { g.rotation.x = Math.sin(zaman * 1.6 + i * 0.8) * 0.22; });
      for (const b of UGUR) { // 11 sn'de bir 4 sn ucar
        const u = Math.max(0, ((zaman + b.faz) % 11 - 7) / 4), ac = Math.min(1, u * 8, (1 - u) * 8), d = u * Math.PI * 2;
        b.g.position.set(b.x + Math.sin(d) * 5, 2 + Math.sin(u * Math.PI) * 5, b.z + (1 - Math.cos(d)) * 4); b.g.rotation.y = b.yon0 + d;
        b.kabuk.forEach((k, i) => { const s = i ? 1 : -1; k.rotation.set(ac * 0.5, -s * ac * 0.9, s * ac * 0.35); }); b.tul.forEach((m, i) => { m.visible = u > 0; m.rotation.z = (i ? 1 : -1) * Math.sin(zaman * 45) * 0.6; });
      }
      for (const b of kel) { b.g.position.set(b.x + Math.sin(zaman * 0.7 + b.i) * 9, 9 + Math.sin(zaman * 1.9 + b.i) * 2.5, b.z + Math.cos(zaman * 0.5 + b.i * 2) * 9); b.g.rotation.y = Math.atan2(Math.cos(zaman * 0.7 + b.i) * 0.7, -Math.sin(zaman * 0.5 + b.i * 2) * 0.5); b.kan.forEach((m, s) => { m.rotation.z = (s ? 1 : -1) * Math.sin(zaman * 16) * 0.9; }); }
    }
  };
}
