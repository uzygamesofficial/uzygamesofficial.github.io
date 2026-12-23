// Acilistaki mahalle: Amerikan tarzi bahceli evler. Sadece acilista gorunur, sonra tamamen gizlenir.
import { C } from './dil.js';
import * as THREE from 'three';
import { birlestir, kanvas } from './oda.js';
import { manzaraCam } from './ev.js';

const ZEMIN = -96, OLCEK = 1.65, KY = 45.3, KZ = 482; // mahalle, evin gercek olcusune buyutulur
export function mahalleKur(scene, acik = null, icVar = true) { // icVar: salon kurulu mu (bahcede degil)
  // acik: buyuk finalde arka duvardaki kapilar [x araliklari, ust y] (dunya olcusu)
  let k = 5; const R = () => (k = (k * 9301 + 49297) % 233280) / 233280, sec = a => a[Math.floor(R() * a.length)];
  const kok = new THREE.Group();
  const pencereler = [], lambalar = [], mat = {};
  const L = c => mat[c] || (mat[c] = new THREE.MeshLambertMaterial({ color: c }));
  const p = (g, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, L(c)); m.position.set(x, y, z); g.add(m); return m; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const grup = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, ZEMIN, z); g.rotation.y = ry; kok.add(g); return g; };
  const isik = (g, liste, w, h, d, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.scale.set(w, h, d); g.add(o); liste.push(o); };
  // Besik cati: tabani y=0, sirt x boyunca
  function cati(w, d, h) {
    const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2);
  }
  function pencere(g, w, h, x, y, z, panjur) {
    p(g, B(w + 14, h + 14, 6), 0xffffff, x, y, z); isik(g, pencereler, w, h, 4, x, y, z + 3);
    p(g, B(4, h, 4), 0xffffff, x, y, z + 5); p(g, B(w, 4, 4), 0xffffff, x, y, z + 5);
    if (panjur) for (const s of [-1, 1]) p(g, B(w * 0.36, h + 10, 5), panjur, x + s * (w * 0.72 + 6), y, z + 1);
  }
  // Bahcede kapi camindan gorunen oda resmi (orada salon kurulmaz)
  const odaM = new THREE.MeshBasicMaterial({ map: kanvas(256, 224, x => {
    const r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    r('#e9cfa0', 0, 0, 256, 224); for (let i = 0; i < 8; i++) r('#dfc08c', i * 32, 0, 14, 224); r('#fff3dc', 0, 0, 256, 20); r('#8a5a34', 0, 196, 256, 28);
    r('#7a4a2a', 92, 44, 74, 56); r('#a9d0f0', 98, 50, 62, 44); r('#6fae5a', 98, 78, 62, 16); // tablo
    r('#7a4a2a', 60, 128, 84, 70); r('#93603a', 66, 136, 72, 24); r('#93603a', 66, 166, 72, 24); // komodin
    r('#9fc0b4', 98, 104, 8, 24); x.fillStyle = '#ffe9b0'; x.beginPath(); x.moveTo(88, 78); x.lineTo(116, 78); x.lineTo(126, 108); x.lineTo(78, 108); x.fill(); // lamba
    r('#5a3420', 172, 96, 60, 102); for (let i = 0; i < 12; i++) r(['#d8453c', '#f2c230', '#5f8f86', '#4b6b8a'][i % 4], 177 + (i % 6) * 8.5, i < 6 ? 104 : 146, 7, 34); // kitaplik
    for (const a of [0, 222]) for (let i = 0; i < 4; i++) r(i % 2 ? '#d98a92' : '#c9727c', a + i * 8.5, 0, 9, 224); // perde
  }) });
  // On yuzun penceresi: arkasi acik, ici gorunur
  function evCam(w, h, x, y, z, panjur) {
    for (const s of [-1, 1]) { p(ev, B(7, h + 14, 6), 0xffffff, x + s * (w + 7) / 2, y, z); p(ev, B(w, 7, 6), 0xffffff, x, y + s * (h + 7) / 2, z); p(ev, B(w * 0.36, h + 10, 5), panjur, x + s * (w * 0.72 + 6), y, z + 1); }
    p(ev, B(4, h, 4), 0xffffff, x, y, z + 5); p(ev, B(w, 4, 4), 0xffffff, x, y, z + 5);
  }
  // Pencere arkasindaki gercek odalar: isigi renge islenmis tek parca (ucuz), gece disari isik verir
  const odaP = [], odaN = [], icM = new THREE.MeshBasicMaterial({ vertexColors: true });
  function icOda(cx, taban, tur, ust = 88, yan = 37) { // ust, yan: perde yuksekligi ve acikligi
    const GEN = 156, DER = 170, ON = 303, TAV = 116, rk = new THREE.Color();
    const e = (geo, c, x, y, z) => { // x: oda ortasina, y: tabana, z: on duvardan iceri
      const g = (geo.index ? geo.toNonIndexed() : geo).translate(cx + x, taban + y, ON - z), P = g.attributes.position.array, N = g.attributes.normal.array; rk.set(c);
      for (let i = 0; i < P.length; i += 3) {
        const d = (ON - P[i + 2]) / DER, k = (N[i + 1] > 0.5 ? 1 : N[i + 1] < -0.5 ? 0.62 : Math.abs(N[i]) > 0.5 ? 0.7 : 0.92) * (1 - 0.42 * d); // icerisi koyulasir
        odaP.push(P[i], P[i + 1], P[i + 2]); odaN.push(rk.r * k, rk.g * k, rk.b * k);
      }
    };
    const K = (w, h, d, c, x, y, z) => e(B(w, h, d), c, x, y, z), S = (a, c, x, y, z) => e(new THREE.SphereGeometry(a, 10, 8), c, x, y, z), C = (a, b, h, c, x, y, z) => e(new THREE.CylinderGeometry(a, b, h, 12), c, x, y, z);
    const [dv, serit] = [[0xc3d9e6, 0xaecbdc], [0xf0dfb6, 0xe2cd9c], [0xe9c9cf, 0xdcb4bd]][tur];
    K(GEN, 2, DER, 0xa9713f, 0, 0, DER / 2); K(GEN, 2, DER, 0xfff3dc, 0, TAV, DER / 2); K(GEN, TAV, 2, dv, 0, TAV / 2, DER);
    for (const a of [-1, 1]) { K(2, TAV, DER, dv, a * GEN / 2, TAV / 2, DER / 2); K(3, 5, DER, 0xfffaf0, a * (GEN / 2 - 1), TAV - 4, DER / 2); for (let i = 0; i < 6; i++) K(0.6, TAV, 12, serit, a * (GEN / 2 - 1.2), TAV / 2, 16 + i * 28); }
    K(GEN, 5, 3, 0xfffaf0, 0, TAV - 4, DER - 2); for (let i = 0; i < 6; i++) K(12, TAV, 0.6, serit, -65 + i * 26, TAV / 2, DER - 1.3);
    C(1, 1, 20, 0x5a3420, 0, TAV - 10, 80); C(7, 17, 15, [0xf2c230, 0xd98a92, 0x5f8f86][tur], 0, TAV - 26, 80); S(7, 0xfffbe0, 0, TAV - 34, 80); // sarkan lamba
    for (const a of [-1, 1]) for (let i = 0; i < 3; i++) C(4, 5, ust, i % 2 ? 0xc9727c : 0xd98a92, a * (yan + i * 7), ust / 2, 8 + (i % 2) * 3); // perde
    for (let i = 0; i < 13; i++) C(5, 6, 12, i % 2 ? 0xd98a92 : 0xe3a0a6, (i - 6) * (yan + 13) / 6, ust, 8);
    if (tur === 0) { // torunun odasi: ranza, raf, asili ucak
      for (const a of [-64, -10]) for (const b of [96, 162]) K(5, 92, 5, 0x7a4a2a, a, 46, b); for (const h of [22, 66]) { K(56, 5, 68, 0x93603a, -37, h, 129); K(52, 8, 64, h > 30 ? 0xd8453c : 0x3b7fd0, -37, h + 6, 129); K(44, 7, 14, 0xffffff, -37, h + 11, 154); }
      K(50, 4, 14, 0x7a4a2a, 44, 62, 161); [0xd8453c, 0xf2c230, 0x4aa36a].forEach((c, i) => { K(11, 6, 8, c, 28 + i * 16, 68, 160); K(6, 5, 7, 0xbfe3f2, 28 + i * 16, 73, 160); });
      C(0.5, 0.5, 14, 0x5a3420, 46, TAV - 8, 60); K(7, 6, 30, 0xd8453c, 46, TAV - 18, 60); K(38, 2, 9, 0xf2c230, 46, TAV - 15, 56); K(14, 2, 5, 0xf2c230, 46, TAV - 16, 73);
    } else if (tur === 1) { // calisma odasi: kitaplik, tablo
      K(62, 104, 18, 0x5a3420, -40, 52, 159); for (let y = 0; y < 4; y++) for (let i = 0; i < 7; i++) K(6, 17 + (i * 5 + y) % 4, 4, [0xd8453c, 0xf2c230, 0x5f8f86, 0x4b6b8a, 0xf0dfb6][(i * 3 + y) % 5], -64 + i * 8, 16 + y * 25, 149);
      K(52, 40, 3, 0xd9a93a, 38, 78, 167); K(44, 32, 2, 0xa9d0f0, 38, 78, 165); K(44, 11, 2, 0x6fae5a, 38, 67, 164); S(5, 0xffd93d, 50, 86, 164);
    } else { // babaannenin yatak odasi: gardirop, sapka kutulari, ayna
      K(60, 88, 32, 0x7a4a2a, 38, 44, 150); for (const a of [-1, 1]) { K(26, 74, 2, 0x93603a, 38 + a * 14, 46, 133); S(2, 0xd9a93a, 38 + a * 4, 46, 131); } C(15, 15, 12, 0xf28ab2, 26, 95, 148); C(11, 11, 10, 0x8fc4b6, 54, 94, 148);
      e(new THREE.CylinderGeometry(21, 21, 3, 20).rotateX(Math.PI / 2), 0xd9a93a, -38, 72, 167); e(new THREE.CylinderGeometry(17, 17, 3, 20).rotateX(Math.PI / 2), 0xcfe8f2, -38, 72, 165); K(56, 36, 24, 0x93603a, -38, 18, 155); C(9, 6, 16, 0x5f8f86, -52, 44, 152); for (let i = 0; i < 4; i++) S(5, i % 2 ? 0xf28ab2 : 0xffc928, -58 + i * 4.5, 56 + (i % 2) * 4, 152);
    }
  }
  function veranda(g, w, z, y, renk) { // on veranda: kolonlar, cati, basamak
    p(g, B(w, 14, 110), 0xe9e1d2, 0, 7, z + 55); p(g, B(110, 8, 34), 0xd8cfbf, 0, 4, z + 126);
    for (const x of [-w / 2 + 12, -70, 70, w / 2 - 12]) p(g, B(13, y - 14, 13), 0xffffff, x, y / 2 + 7, z + 100);
    p(g, B(w + 24, 12, 124), 0xffffff, 0, y + 6, z + 58);
    const c = p(g, B(w + 30, 8, 140), renk, 0, y + 32, z + 58); c.rotation.x = 0.3;
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p(g, B(5, 34, 5), 0xffffff, s * (84 + i * (w / 2 - 100) / 8), 31, z + 100);
    for (const s of [-1, 1]) p(g, B(w / 2 - 80, 5, 7), 0xffffff, s * (w / 4 + 35), 49, z + 100);
  }
  function kapi(g, x, z, renk) { p(g, B(76, 150, 6), 0xffffff, x, 89, z); p(g, B(60, 140, 6), renk, x, 84, z + 3); p(g, new THREE.SphereGeometry(4, 8, 6), 0xf2c230, x + 21, 80, z + 9); isik(g, pencereler, 34, 28, 3, x, 128, z + 6); }
  function cit(g, x1, z1, x2, z2) {
    const n = Math.round(Math.hypot(x2 - x1, z2 - z1) / 26), a = Math.atan2(x2 - x1, z2 - z1);
    for (let i = 0; i <= n; i++) { const t = i / n; p(g, B(4, 46, 14), 0xffffff, x1 + (x2 - x1) * t, 23, z1 + (z2 - z1) * t).rotation.y = a; }
    for (const y of [14, 34]) p(g, B(4, 6, Math.hypot(x2 - x1, z2 - z1)), 0xf4f4f0, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = a;
  }
  function agac(g, x, z, s = 1) {
    const cam = R() < 0.3, y = sec([0x5fae4e, 0x4c9a48, 0x79bd56, 0xe59a3c]);
    p(g, new THREE.CylinderGeometry(9 * s, 14 * s, 120 * s, 7), 0x7a5230, x, 60 * s, z); p(g, new THREE.CircleGeometry(80 * s, 18).rotateX(-Math.PI / 2), 0x5a9447, x - 30 * s, 2.6, z - 26 * s);
    if (cam) for (let i = 0; i < 4; i++) p(g, new THREE.ConeGeometry((82 - i * 17) * s, 100 * s, 9), 0x3c7f4c, x, (90 + i * 56) * s, z);
    else for (const [dx, dy, dz, r] of [[0, 170, 0, 70], [45, 140, 15, 50], [-42, 145, -12, 52], [8, 215, -8, 48]]) p(g, new THREE.IcosahedronGeometry(r * s, 1), y, x + dx * s, dy * s, z + dz * s);
  }
  function cali(g, x, z) { for (const d of [-22, 0, 22]) p(g, new THREE.IcosahedronGeometry(20 + R() * 5, 1), 0x4f9d4a, x + d, 14, z); }
  function posta(g, x, z, renk) { p(g, B(6, 44, 6), 0xffffff, x, 22, z); p(g, new THREE.CapsuleGeometry(11, 24, 4, 10).rotateX(Math.PI / 2), renk, x, 52, z); p(g, B(2, 16, 5), 0xe5392f, x + 12, 62, z); }
  function otomobil(g, x, z, ry, renk) {
    const a = new THREE.Group(); a.position.set(x, 3, z); a.rotation.y = ry; g.add(a);
    p(a, B(76, 30, 178), renk, 0, 32, 0); p(a, B(66, 28, 92), 0xbfe3f2, 0, 60, -8); p(a, B(68, 5, 78), renk, 0, 76, -8); p(a, B(80, 8, 8), 0xdfe5ea, 0, 24, 90); p(a, B(80, 8, 8), 0xdfe5ea, 0, 24, -90);
    for (const u of [-1, 1]) { for (const v of [-55, 55]) p(a, new THREE.CylinderGeometry(17, 17, 13, 14).rotateZ(Math.PI / 2), 0x26262b, u * 36, 17, v); p(a, B(16, 10, 4), 0xfff3a0, u * 26, 38, 90); p(a, B(16, 8, 4), 0xe5392f, u * 26, 38, -90); }
    return a;
  }
  // Komsu evi: iki katli, garajli
  function komsu(x, z, ry, sade) {
    const g = grup(x, z, ry), duvar = sec([0xf6e7b8, 0xbfd9ea, 0xf3c9b8, 0xd6e6c4, 0xf4f1ea, 0xe0c9e0]), ct = sec([0x7a4a44, 0x55606e, 0x6b5a4a, 0x8a4038]), pj = sec([0x2f6f62, 0x34507a, 0x8a3a34, 0x3a3f4a]), sg = R() < 0.5 ? 1 : -1;
    p(g, B(900, 1, 700).translate(-60, 0, -40), 0x5a9447, 0, 1.4, 0);
    p(g, B(560, 300, 460), duvar, 0, 150, 0); for (let i = 1; i < 10; i++) p(g, B(564, 2.5, 464), 0xffffff, 0, i * 30, 0);
    p(g, cati(620, 540, 170), ct, 0, 300, 0); p(g, B(50, 120, 50), 0xa8553f, -sg * 170, 420, -60);
    if (sade) return;
    p(g, cati(230, 260, 90).rotateY(Math.PI / 2), ct, 0, 300, 150); // on alinlik
    for (const px of [-180, 0, 180]) pencere(g, 74, 84, px, 225, 232, pj);
    for (const px of [-180, 180]) pencere(g, 90, 80, px, 92, 232, pj);
    kapi(g, 0, 231, sec([0xc0392b, 0x2f6f9f, 0xe0a030, 0x2f7f5f])); veranda(g, 500, 230, 152, ct);
    // garaj + yol + pota
    p(g, B(250, 170, 320), duvar, sg * 400, 85, 20); p(g, cati(290, 370, 90), ct, sg * 400, 170, 20); p(g, B(196, 124, 6), 0xffffff, sg * 400, 62, 182);
    for (let i = 1; i < 4; i++) p(g, B(196, 3, 4), 0xc9ced2, sg * 400, i * 31, 186);
    p(g, B(200, 1.5, 480), 0xc9c5bd, sg * 400, 2.4, 425);
    if (R() < 0.6) { p(g, B(70, 46, 4), 0xffffff, sg * 400, 196, 190); p(g, new THREE.TorusGeometry(15, 2, 6, 16).rotateX(Math.PI / 2), 0xe5642f, sg * 400, 180, 208); }
    if (R() < 0.75) otomobil(g, sg * 400, 330, R() < 0.5 ? 0 : Math.PI, sec([0xd8453c, 0x3b7fd0, 0xf2c230, 0x4aa36a, 0xe8e4da, 0x7a56a8]));
    p(g, B(66, 1.5, 300), 0xd9d3c7, 0, 2.4, 520); for (const px of [-190, -120, 120, 190]) cali(g, px, 362);
    cit(g, -sg * 460, 640, -50, 640); if (sg < 0) cit(g, 50, 640, 460, 640); else cit(g, -460, 640, -50, 640);
    cit(g, -sg * 470, 640, -sg * 470, -200); posta(g, 60, 668, pj);
    agac(g, -sg * 330, 500, 1 + R() * 0.4); agac(g, sg * 180, -420, 1.3); if (R() < 0.6) agac(g, -sg * 400, -60, 0.9);
  }

  // --- zemin, yollar
  p(kok, new THREE.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), 0x7fc062, 0, ZEMIN - 1, 0);
  for (const z of [860, -2360]) {
    p(kok, B(14000, 2, 260), 0x5d626b, 0, ZEMIN + 3, z); for (const s of [-1, 1]) { p(kok, B(14000, 5, 60), 0xd6d1c6, 0, ZEMIN + 3, z + s * 165); }
    for (let x = -4000; x <= 4000; x += 170) p(kok, B(85, 1, 8), 0xf6cf45, x, ZEMIN + 5.5, z);
  }
  p(kok, B(240, 2, 9000), 0x5d626b, 1980, ZEMIN + 4.5, 0);
  // --- komsular
  for (const x of [-2700, -1360, 1200, 2800]) komsu(x, 0, 0);
  for (const x of [-2500, -1300, -120, 1150, 2750]) komsu(x, 1740, Math.PI);
  for (const x of [-2600, -1400, -250, 1000, 2800]) komsu(x, -1500, Math.PI, true);
  for (const [x, z, s] of [[-700, -700, 1.5], [620, -640, 1.3], [-560, 380, 1.1], [600, -400, 1.2], [200, -900, 1.6], [-1900, -800, 1.6], [1650, -700, 1.4], [-3300, 300, 1.8], [3500, 500, 1.6]]) agac(grup(x, z), 0, 0, s);
  // sokak lambalari, yangin musluklari, araclar
  for (const x of [-2050, -720, 640, 1720]) { const g = grup(x, 712); p(g, new THREE.CylinderGeometry(4, 7, 230, 8), 0x3a4250, 0, 115, 0); p(g, B(8, 6, 80), 0x3a4250, 0, 228, 36); isik(g, lambalar, 18, 8, 34, 0, 222, 70); }
  for (const x of [-420, 1500]) { const g = grup(x, 706); p(g, new THREE.CylinderGeometry(9, 11, 32, 10), 0xe5392f, 0, 16, 0); p(g, new THREE.SphereGeometry(9, 10, 8), 0xe5392f, 0, 33, 0); p(g, B(30, 8, 8), 0xf2c230, 0, 22, 0); }

  // --- babaannenin evi: odanin disina giydirilir, on yuzu +z
  const ev = grup(0, 0), DV = 0xf7ecd0, CT = 0xb5443a;
  p(ev, B(1200, 1, 860).translate(40, 0, -60), 0x5a9447, 0, 1.4, 0);
  { // on duvar: kapi ve pencere yerleri bos
    const d = new THREE.Shape(); d.moveTo(-362, 0); d.lineTo(-31, 0); d.lineTo(-31, 154); d.lineTo(31, 154); d.lineTo(31, 0); d.lineTo(362, 0); d.lineTo(362, 340); d.lineTo(-362, 340); d.closePath();
    for (const [x, y, w, h] of [[-194, 110, 110, 100], [194, 110, 110, 100], [-194, 268, 86, 78], [0, 268, 86, 78], [194, 268, 86, 78]]) { const o = new THREE.Path(); o.moveTo(x - w / 2, y - h / 2); o.lineTo(x - w / 2, y + h / 2); o.lineTo(x + w / 2, y + h / 2); o.lineTo(x + w / 2, y - h / 2); o.closePath(); d.holes.push(o); }
    p(ev, new THREE.ExtrudeGeometry(d, { depth: 8, bevelEnabled: false }), DV, 0, 0, 304);
  }
  for (const s of [-1, 1]) { p(ev, B(8, 340, 624), DV, s * 358, 170, 0); }
  for (const s of [-1, 1]) { p(ev, B(144, 340, 8), DV, s * 290, 170, -308); p(ev, B(4, 214, 176), DV, s * 220, 107, -390); } p(ev, B(436, 126, 8), DV, 0, 277, -308); if (!acik) p(ev, B(444, 214, 4), DV, 0, 107, -480); else {
    const ust = (acik[1] - KY) / OLCEK - ZEMIN; p(ev, B(444, 214 - ust, 4), DV, 0, (214 + ust) / 2, -480);
    const s = [-222, ...acik[0].flat().map(q => q / OLCEK), 222]; for (let i = 0; i < s.length; i += 2) p(ev, B(s[i + 1] - s[i], ust, 4), DV, (s[i] + s[i + 1]) / 2, ust / 2, -480);
  } // arkada mutfak kanadi
  p(ev, cati(470, 230, 70), CT, 0, 216, -390);
  for (let i = 1; i < 12; i++) for (const s of [-1, 1]) { if (i === 9 || i === 10) { p(ev, B(94, 2.5, 3), 0xe6d8b4, s * 97, i * 28, 313); p(ev, B(121, 2.5, 3), 0xe6d8b4, s * 304.5, i * 28, 313); } else if (i > 5) p(ev, B(365, 2.5, 3), 0xe6d8b4, s * 182.5, i * 28, 313); else if (i < 3) p(ev, B(334, 2.5, 3), 0xe6d8b4, s * 198, i * 28, 313); else { p(ev, B(101, 2.5, 3), 0xe6d8b4, s * 81.5, i * 28, 313); p(ev, B(109, 2.5, 3), 0xe6d8b4, s * 310.5, i * 28, 313); } p(ev, B(3, 2.5, 630), 0xe6d8b4, s * 363, i * 28, 0); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) p(ev, B(16, 340, 16), 0xffffff, s * 360, 170, t * 310);
  for (const x of [-194, 194]) evCam(110, 100, x, 110, 312, 0x3f8f9b); [-194, 0, 194].forEach((x, i) => { evCam(86, 78, x, 268, 312, 0x3f8f9b); icOda(x, 219, i); }); if (!icVar) { icOda(-194, 50, 2, 110, 47); icOda(194, 50, 1, 110, 47); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(odaP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(odaN, 3)); ev.add(new THREE.Mesh(g, icM)); }
  for (const s of [-1, 1]) p(ev, B(9, 158, 20), 0xffffff, s * 35, 79, 306); p(ev, B(80, 9, 20), 0xffffff, 0, 158, 306);
  p(ev, B(62, 13.5, 24), 0xcbb894, 0, 6.8, 306); p(ev, B(54, 1.2, 30), 0x9c4a3c, 0, 14.4, 336); // esik ve paspas
  // on kapi: yarista da duvarda kalir, acilista ice dogru acilir
  const on = new THREE.Group();
  p(on, B(61, 94.5, 5), 0x8e44ad, 31, -26.25, 0); p(on, B(61, 16.5, 5), 0x8e44ad, 31, 65.25, 0); for (const x of [6.25, 55.75]) p(on, B(11.5, 36, 5), 0x8e44ad, x, 39, 0);
  for (const z of [-3, 3]) { for (const x of [18, 44]) p(on, B(19, 48, 2), 0x7a3896, x, -36, z); p(on, new THREE.SphereGeometry(3.4, 10, 8), 0xf2c230, 54, -6, z * 1.8); for (const s of [-1, 1]) { p(on, B(4, 42, 1.4), 0xffffff, 31 + s * 21, 40, z); p(on, B(38, 4, 1.4), 0xffffff, 31, 40 + s * 19, z); } }
  birlestir(on); const onCam = icVar ? manzaraCam(0, 1) : odaM; { const m = new THREE.Mesh(new THREE.PlaneGeometry(38, 34), onCam); m.position.set(31, 40, 0); if (icVar) m.rotation.y = Math.PI; on.add(m); } /* cam sadece icten gorunur, disaridan salon */ on.scale.setScalar(OLCEK); on.position.set(-31 * OLCEK, -15.5 * OLCEK + KY, 302 * OLCEK + KZ); scene.add(on); veranda(ev, 660, 312, 176, CT);
  for (const x of [-290, -215, -140, 140, 215, 290]) { cali(ev, x, 448); for (let i = 0; i < 4; i++) p(ev, new THREE.SphereGeometry(6, 7, 5), sec([0xf28ab2, 0xffc928, 0xffffff, 0xe5392f]), x - 30 + i * 20, 34, 458); }
  p(ev, B(76, 1.5, 270), 0xd9d3c7, 0, 2.4, 560); cit(ev, -470, 680, -50, 680); cit(ev, 50, 680, 372, 680); cit(ev, -470, 680, -470, -330); cit(ev, 372, 680, 372, 330); cit(ev, 602, 680, 602, 200); cit(ev, 470, -150, 470, -330);
  agac(ev, -400, 520, 1.25); agac(ev, 664, 330, 0.7);
  posta(ev, 74, 700, 0x8e44ad);
  { // garaj: evin saginda, komsulardaki gibi; onunden sokaga beton yol iner
    const X = 487; p(ev, B(250, 170, 320), DV, X, 85, 20); p(ev, cati(290, 370, 90), CT, X, 170, 20); for (const a of [-1, 1]) p(ev, B(12, 170, 12), 0xffffff, X + a * 122, 85, 178);
    for (let i = 1; i < 6; i++) { for (const a of [-1, 1]) p(ev, B(22, 2.5, 3), 0xe6d8b4, X + a * 112, i * 28, 181); p(ev, B(3, 2.5, 320), 0xe6d8b4, X + 126, i * 28, 20); }
    p(ev, B(204, 132, 4), 0x8e44ad, X, 66, 181); p(ev, B(190, 124, 5), 0xffffff, X, 62, 182); for (let i = 1; i < 4; i++) p(ev, B(190, 3, 4), 0xc9ced2, X, i * 31, 184); for (const a of [-69, -23, 23, 69]) isik(ev, pencereler, 34, 18, 3, X + a, 109, 184.5); p(ev, B(24, 4, 5), 0x5a5a62, X, 20, 186);
    p(ev, B(18, 22, 10), 0x3a4250, X, 152, 184); isik(ev, lambalar, 10, 12, 4, X, 150, 190);
    p(ev, B(200, 1.5, 486), 0xc9c5bd, X, 2.4, 424); for (let i = 1; i < 5; i++) p(ev, B(200, 0.4, 3), 0xaaa69e, X, 3.3, 184 + i * 97);
    otomobil(ev, X, 355, 0, 0x8e44ad); // babaannenin gercek arabasi, burnu sokaga bakar
  }
  // Tabela: yolun solunda beyaz direge asili (kullanici secti). Alcak durur, pencereleri kapatmaz
  {
    const W = 84, H = 44, t = new THREE.Group(), BY = 0xfffaf0, MOR = 0x7a3490; t.position.set(-58, 0, 596); t.rotation.y = -0.2; ev.add(t);
    p(t, B(7, 106, 7), BY, 0, 53, 0); p(t, B(10, 3, 10), BY, 0, 107, 0); p(t, new THREE.SphereGeometry(5, 12, 10), MOR, 0, 113, 0); p(t, B(11, 8, 11), BY, 0, 4, 0);
    p(t, B(98, 5, 5), BY, -49, 98, 0); p(t, new THREE.SphereGeometry(3.6, 10, 8), MOR, -99, 98, 0); p(t, B(24, 3.5, 3.5), BY, -10, 88, 0).rotation.z = -0.8; // destek
    for (const x of [-82, -22]) for (let i = 0; i < 3; i++) p(t, new THREE.TorusGeometry(2, 0.7, 5, 8).rotateY(i % 2 ? Math.PI / 2 : 0), 0x6a6a72, x, 94 - i * 3, 0);
    const sekil = (k, r) => { const q = new THREE.Shape(), w = W / 2 - k, h = H / 2 - k; q.moveTo(-w + r, -h); q.lineTo(w - r, -h); q.quadraticCurveTo(w, -h, w, -h + r); q.lineTo(w, h - r); q.quadraticCurveTo(w, h, w - r, h); q.lineTo(-w + r, h); q.quadraticCurveTo(-w, h, -w, h - r); q.lineTo(-w, -h + r); q.quadraticCurveTo(-w, -h, -w + r, -h); return q; };
    p(t, new THREE.ExtrudeGeometry(sekil(0, 9), { depth: 4, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 1, curveSegments: 6 }), MOR, -52, 64, -2);
    const res = kanvas(1024, 536, x => {
      x.fillStyle = '#fff6e0'; x.fillRect(0, 0, 1024, 536); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7a3490';
      const yaz = (m, a, y, boy, en) => { x.font = `700 ${boy}px "Segoe Print","Chalkboard SE","Comic Sans MS",casual,cursive`; x.fillText(C(m), a, y, en); };
      yaz('Babaannenin', 512, 190, 150, 860); yaz('Evi', 512, 366, 160, 400);
      for (const a of [240, 784]) { for (let k = 0; k < 6; k++) { x.fillStyle = '#f28ab2'; x.beginPath(); x.arc(a + Math.cos(k * 1.047) * 30, 366 + Math.sin(k * 1.047) * 30, 20, 0, 7); x.fill(); } x.fillStyle = '#ffc928'; x.beginPath(); x.arc(a, 366, 18, 0, 7); x.fill(); }
    });
    res.repeat.set(1 / W, 1 / H); res.offset.set(0.5, 0.5); res.anisotropy = 8;
    const yuz = new THREE.Mesh(new THREE.ShapeGeometry(sekil(2.6, 7), 8), new THREE.MeshLambertMaterial({ map: res, emissiveMap: res, emissive: 0x4a4a4a })); yuz.position.set(-52, 64, 3.1); t.add(yuz);
    for (const [x, z, r] of [[-13, 3, 11], [2, 9, 12], [14, 1, 10], [-2, -9, 11]]) p(t, new THREE.IcosahedronGeometry(r, 1), 0x4f9d4a, x, 7, z);
    [[-15, 14, 9], [-4, 17, 16], [8, 17, 13], [16, 14, 6], [-7, 18, 3]].forEach(([x, y, z], i) => p(t, new THREE.SphereGeometry(3.6, 8, 6), [0xf28ab2, 0xffc928, 0xe5392f, 0xffffff, 0xf28ab2][i], x, y, z));
  }

  // cati ve tavan
  const kapak = new THREE.Group(); p(kapak, B(716, 3, 616), 0xfff3dc, 0, -3, 345); kapak.position.set(0, ZEMIN + 341, -345); kok.add(kapak);
  p(kapak, cati(800, 720, 200), CT, 0, 0, 345);
  const egim = Math.atan2(200, 360), boy = Math.hypot(200, 360);
  for (const s of [-1, 1]) for (let i = 1; i < 8; i++) { const t = i / 8; p(kapak, B(802, 5, 5), 0x94352d, 0, 200 * t + 2, 345 + s * 360 * (1 - t)); }
  for (const s of [-1, 1]) for (const u of [-1, 1]) p(kapak, B(10, 12, boy), 0xffffff, s * 402, 100, 345 + u * 180).rotation.x = u * egim;
  p(kapak, B(58, 130, 58), 0xa8553f, -230, 190, 260); p(kapak, B(70, 14, 70), 0x8a4334, -230, 258, 260);

  // --- hareketli: okul otobusu ve dondurma arabasi
  const otobus = grup(-1500, 800); p(otobus, B(420, 120, 104), 0xf7b915, 0, 92, 0); p(otobus, B(70, 70, 100), 0xf7b915, 240, 60, 0); p(otobus, B(424, 8, 108), 0x26262b, 0, 74, 0);
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) p(otobus, B(44, 38, 3), 0xbfe3f2, i * 56, 118, s * 53); for (const a of [-140, 170]) for (const s of [-1, 1]) p(otobus, new THREE.CylinderGeometry(24, 24, 16, 14).rotateX(Math.PI / 2), 0x26262b, a, 24, s * 48);
  const dondurma = grup(1500, 925); p(dondurma, B(230, 120, 96), 0xfff6f0, 0, 82, 0); p(dondurma, B(234, 24, 100), 0xf28ab2, 0, 40, 0); p(dondurma, B(60, 70, 92), 0xf28ab2, -140, 56, 0);
  p(dondurma, new THREE.ConeGeometry(20, 56, 12).rotateX(Math.PI), 0xd9a052, 20, 168, 0); p(dondurma, new THREE.SphereGeometry(24, 12, 10), 0xffd0e2, 20, 206, 0); for (const a of [-120, 70]) for (const s of [-1, 1]) p(dondurma, new THREE.CylinderGeometry(20, 20, 14, 14).rotateX(Math.PI / 2), 0x26262b, a, 20, s * 44);

  // pencere ve lamba isiklari tek seferde cizilir
  kok.updateMatrixWorld(true);
  const isikM = liste => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), liste.length); liste.forEach((o, i) => { m.setMatrixAt(i, o.matrixWorld); o.removeFromParent(); }); m.frustumCulled = false; return m; };
  const camlar = isikM(pencereler), sokak = isikM(lambalar);
  // hareketliler ayri birlesir (kendi yerel ekseninde)
  for (const g of [otobus, dondurma]) { g.removeFromParent(); const yer = g.position.clone(); g.position.set(0, 0, 0); birlestir(g); g.position.copy(yer); }
  birlestir(kok); kok.add(camlar, sokak, otobus, dondurma);
  scene.add(kok); kok.scale.setScalar(OLCEK); kok.position.set(0, KY, KZ);

  const kup = [null, null];
  return {
    // Mahallenin resmini iki noktadan ceker: evin onu ve sol yani. Acilista ve hava degisince bir kez.
    cek(renderer, hemi, dir, gok, boy) {
      const s = new THREE.Scene(), ana = kok.parent, gor = kok.visible, d = new THREE.DirectionalLight(dir.color, dir.intensity); d.position.set(25, 40, 20);
      s.background = gok.clone(); s.add(new THREE.HemisphereLight(hemi.color, hemi.groundColor, hemi.intensity), d, kok); kok.visible = true; otobus.visible = dondurma.visible = false; // hareketliler camda donuk kalmasin
      [[0, 120, 1262], [-1150, 120, 1400]].forEach((yer, i) => {
        if (!kup[i]) kup[i] = new THREE.WebGLCubeRenderTarget(boy, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
        const k = new THREE.CubeCamera(5, 12000, kup[i]); k.position.set(...yer); s.add(k); k.update(renderer, s); k.removeFromParent();
      });
      ana.add(kok); kok.visible = gor; otobus.visible = dondurma.visible = true; if (icVar) onCam.uniforms.kup.value = kup[0].texture;
      return kup.map(q => q.texture);
    },
    hava(mod) { icM.color.setHex({ gunes: 0xf6f0e6, bulut: 0xece2d0, gece: 0xffe0a8 }[mod]); odaM.color.setHex({ gunes: 0xc4b8a8, bulut: 0xd8c8b0, gece: 0xffe2b0 }[mod]); camlar.material.color.setHex({ gunes: 0x9fd4ec, bulut: 0xa9c3cf, gece: 0xffd873 }[mod]); sokak.material.color.setHex(mod === 'gece' ? 0xfff0b0 : 0xe8e8e0); return { gunes: 0x9adcf8, bulut: 0xbac8d1, gece: 0x1d2556 }[mod]; },
    adim(t, dt, acik) { on.rotation.y = acik * 1.6; otobus.position.x += 130 * dt; dondurma.position.x -= 90 * dt; },
    goster(v) { kok.visible = v; }, kapat() { on.rotation.y = 0; }
  };
}
