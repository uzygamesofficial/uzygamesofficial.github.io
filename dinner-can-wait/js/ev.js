// Babaannenin evi: klasik Amerikan salonu + mutfagin ek esyalari. Zemin y=-90, tavan y=240 (120 birim = 1 metre).
import * as THREE from 'three';
import { birlestir, kanvas, RESIM } from './oda.js';

// Camdan gercek manzara: mahalle bir kez kup resme cekilir, cam bakis yonune gore ondan okur (her karede ek cizim yok)
export const manzaraCam = (x, z) => new THREE.ShaderMaterial({ uniforms: { kup: { value: null }, dis: { value: new THREE.Vector3(x, 0, z) } }, // dis: camin baktigi yon
  vertexShader: 'varying vec3 yon; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); yon = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform samplerCube kup; uniform vec3 dis; varying vec3 yon; void main(){ vec3 a = dis * dot(yon, dis), v = a + (yon - a) * 2.0; gl_FragColor = vec4(textureCube(kup, v).rgb * 0.97 + 0.012, 1.0);\n#include <colorspace_fragment>\n}' });
export function evKur(scene, golge = false) { // golge: salonda yarisilirken esyalar golge dusurur
  const kok = new THREE.Group(), Z = -90, ozel = []; // ozel: resimli/isikli, birlestirilmeyenler
  const mat = {}, L = c => mat[c] || (mat[c] = new THREE.MeshLambertMaterial({ color: c }));
  const p = (g, geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? L(c) : c); m.position.set(x, y, z); m.castShadow = golge && !golgesiz; g.add(m); return m; };
  let koltuk = null, golgesiz = true; const HK = golge ? 0.02 : 0.08; // hali kat kalinligi: salonda yol bandinin altinda kalmali
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), S = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), C = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
  const R = (w, h, d, r = 5) => { // yumusak koseli kutu
    const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2 }).translate(0, 0, -(d / 2 - r));
  };
  const grup = (x, z, ry = 0, y = Z) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; kok.add(g); return g; };
  const AHSAP = 0x7a4a2a, KOYU = 0x5a3420, BEYAZ = 0xfffaf0, PIRINC = 0xd9a93a;
  const isik = new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), camOn = manzaraCam(0, 1), camYan = manzaraCam(-1, 0); // manzara 2 kat genis aci

  // --- duvarlar: cicekli duvar kagidi, alt lambri, pervazlar
  const kagit = kanvas(256, 256, x => {
    x.fillStyle = '#f3e6c8'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ead9b4'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 30, 256);
    for (const [a, b] of [[47, 50], [111, 178], [175, 50], [239, 178]]) { x.fillStyle = '#8fae7c'; x.beginPath(); x.ellipse(a - 9, b + 12, 9, 4, 0.7, 0, 7); x.ellipse(a + 9, b + 12, 9, 4, -0.7, 0, 7); x.fill(); x.fillStyle = '#d98a92'; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(a + Math.cos(k * 1.257) * 6, b + Math.sin(k * 1.257) * 6, 5.5, 0, 7); x.fill(); } x.fillStyle = '#f7d774'; x.beginPath(); x.arc(a, b, 4, 0, 7); x.fill(); }
  });
  kagit.wrapS = kagit.wrapT = THREE.RepeatWrapping; kagit.repeat.set(1 / 110, 1 / 110);
  const kagitM = new THREE.MeshLambertMaterial({ map: kagit });
  function duvar(w, x, z, ry, delik) { // delik: [yari genislik, ust y]
    const s = new THREE.Shape(); s.moveTo(-w / 2, Z); s.lineTo(-w / 2, 240); s.lineTo(w / 2, 240); s.lineTo(w / 2, Z);
    if (delik) { s.lineTo(delik[0], Z); s.lineTo(delik[0], delik[1]); s.lineTo(-delik[0], delik[1]); s.lineTo(-delik[0], Z); } s.closePath();
    const g = grup(x, z, ry, 0); p(g, new THREE.ShapeGeometry(s), kagitM); ozel.push(g.children[0]);
    p(g, B(w, 9, 8), BEYAZ, 0, 235, 3); p(g, B(w, 5, 5), BEYAZ, 0, 226, 2);
    const kisim = delik ? [[-w / 2, -delik[0]], [delik[0], w / 2]] : [[-w / 2, w / 2]];
    for (const [a, b] of kisim) { const u = b - a, m = (a + b) / 2, n = Math.round(u / 62); p(g, B(u, 84, 3), 0xf4ecd9, m, Z + 42, 1); p(g, B(u, 6, 7), BEYAZ, m, Z + 86, 3); p(g, B(u, 14, 6), BEYAZ, m, Z + 7, 3); for (let i = 0; i < n; i++) p(g, B(u / n - 16, 48, 2), BEYAZ, a + (i + 0.5) * u / n, Z + 47, 3); }
    return g;
  }
  duvar(1168, 0, 304, 0, [120, 150]); duvar(1168, 0, 976, Math.PI, [54, 143]); duvar(676, -582, 640, Math.PI / 2); duvar(676, 582, 640, -Math.PI / 2);
  // mutfak kemeri ve kapi pervazi
  for (const s of [-1, 1]) { p(kok, B(14, 242, 16), BEYAZ, s * 124, 31, 302); p(kok, B(20, 12, 20), BEYAZ, s * 124, Z + 6, 302); p(kok, B(20, 8, 20), BEYAZ, s * 124, 140, 302); p(kok, B(12, 236, 14), BEYAZ, s * 58, 26, 974); }
  p(kok, B(274, 16, 18), BEYAZ, 0, 157, 302); p(kok, B(288, 5, 24), BEYAZ, 0, 167, 302); p(kok, B(130, 12, 14), BEYAZ, 0, 148, 974);
  // ahsap zemin, tavan
  const tahta = kanvas(256, 256, x => { for (let i = 0; i < 8; i++) { x.fillStyle = ['#a9713f', '#b57b47', '#9f6838', '#b07543'][(i * 3) % 4]; x.fillRect(i * 32, 0, 32, 256); x.fillStyle = 'rgba(60,30,10,0.35)'; x.fillRect(i * 32, 0, 1.5, 256); x.fillRect(i * 32, (i * 97) % 256, 32, 1.5); x.fillStyle = 'rgba(80,45,20,0.12)'; x.fillRect(i * 32 + 9, 0, 3, 256); x.fillRect(i * 32 + 21, 0, 2, 256); } });
  tahta.wrapS = tahta.wrapT = THREE.RepeatWrapping; tahta.repeat.set(9, 5);
  const zem = p(kok, new THREE.PlaneGeometry(1168, 676).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tahta }), 0, Z, 640); ozel.push(zem);
  const tavanM = new THREE.MeshLambertMaterial({ color: 0xfff6e2, emissive: 0x4a453a });
  const tavan = (w, d, x, z) => { const m = p(kok, new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), tavanM, x, 240, z); m.material.map = null; ozel.push(m); };
  tavan(700, 604, 0, 0); tavan(1040, 676, -64, 640); tavan(128, 330, 520, 813); // merdiven boslugu acik kalir
  p(kok, B(4, 130, 350), 0xf3e6c8, 454, 305, 476); p(kok, B(132, 130, 4), 0xf3e6c8, 518, 305, 306); p(kok, B(4, 130, 350), 0xf3e6c8, 583, 305, 476); p(kok, B(140, 4, 360), 0xfff6e2, 518, 370, 480);

  // --- yardimcilar
  function resim(ad, x, y, z, ry, w, renk = AHSAP) { const g = grup(x, z, ry, y), h = w * 0.8; p(g, B(w + 10, h + 10, 4), renk, 0, 0, 2); p(g, B(w + 2, h + 2, 1.5), BEYAZ, 0, 0, 4); ozel.push(p(g, new THREE.PlaneGeometry(w - 6, h - 6), new THREE.MeshLambertMaterial({ map: kanvas(320, 256, RESIM[ad]) }), 0, 0, 5.2)); }
  function lamba(x, y, z, r = 22) { p(kok, C(3, 10, 32, 12), 0x9fc0b4, x, y + 16, z); p(kok, S(9), 0x9fc0b4, x, y + 14, z); ozel.push(p(kok, C(r * 0.55, r, r * 1.1, 18), isik, x, y + 44, z)); p(kok, C(r * 1.02, r * 1.02, 2, 18), 0xd98a92, x, y + 44 - r * 0.55, z); }
  const ortu = (x, y, z, r) => { p(kok, C(r, r, 0.8, 24), BEYAZ, x, y, z); for (let i = 0; i < 14; i++) p(kok, C(r * 0.16, r * 0.16, 0.7, 8), BEYAZ, x + Math.cos(i * 0.449) * r, y, z + Math.sin(i * 0.449) * r); }; // dantel
  function pencere(x, z, ry, cam) { // cerceve ortasi acik, cam tek yonlu: disaridan bakinca salon gorunur
    const g = grup(x, z, ry, 70); for (const s of [-1, 1]) { p(g, B(9, 150, 6), BEYAZ, s * 57.5, 0, 2); p(g, B(106, 9, 6), BEYAZ, 0, s * 70.5, 2); } ozel.push(p(g, new THREE.PlaneGeometry(106, 132), cam, 0, 0, 5.4)); p(g, B(108, 5, 5), BEYAZ, 0, 0, 5); p(g, B(5, 134, 4), BEYAZ, 0, 0, 5); p(g, B(138, 6, 16), BEYAZ, 0, -78, 8);
    p(g, C(2.5, 2.5, 176, 8).rotateZ(Math.PI / 2), PIRINC, 0, 86, 14); for (const s of [-1, 1]) { p(g, S(5), PIRINC, s * 89, 86, 14); for (let i = 0; i < 5; i++) p(g, C(6, 7.5, 166, 8), i % 2 ? 0xc9727c : 0xd98a92, s * (50 + i * 8), 2, 13); }
    for (let i = 0; i < 9; i++) p(g, C(9, 11, 30, 8), i % 2 ? 0xd98a92 : 0xe3a0a6, -66 + i * 16.5, 72, 17);
  }
  pencere(-582, 560, Math.PI / 2, camYan); pencere(-582, 800, Math.PI / 2, camYan); pencere(-320, 976, Math.PI, camOn); pencere(320, 976, Math.PI, camOn);

  golgesiz = false; zem.receiveShadow = golge;
  // --- somine (arka duvar, solda)
  { const g = grup(-370, 305);
    p(g, B(230, 118, 40), 0xa65a43, 0, 59, 20); for (let y = 0; y < 9; y++) for (let i = 0; i < 9; i++) if ((i * 5 + y * 3) % 4 === 0) p(g, B(22, 10, 2), 0x8c4735, -100 + i * 25 + (y % 2) * 10 - 5, 9 + y * 13, 40.5);
    p(g, B(112, 82, 6), 0x1d1512, 0, 41, 39); p(g, B(270, 8, 66), 0x8c4735, 0, 4, 40);
    p(g, B(256, 11, 54), BEYAZ, 0, 123, 24); p(g, B(240, 8, 46), BEYAZ, 0, 114, 22); for (const s of [-1, 1]) p(g, B(20, 116, 46), BEYAZ, s * 110, 58, 22);
    for (const [x, y, a] of [[-14, 14, 0.15], [14, 14, -0.2], [0, 24, 0.05]]) p(g, C(6, 6, 62, 8).rotateZ(Math.PI / 2 + a), 0x6b4226, x, y, 47);
    for (const [x, h, c] of [[-18, 34, 0xff8a2a], [2, 48, 0xffa52e], [20, 30, 0xff8a2a], [0, 28, 0xffe07a]]) ozel.push(p(g, new THREE.ConeGeometry(11, h, 8), new THREE.MeshBasicMaterial({ color: c }), x, 26 + h / 2, c === 0xffe07a ? 53 : 45));
    for (let i = -4; i <= 4; i++) p(g, B(2, 40, 2), 0x2e2a28, i * 13, 28, 62); for (const y of [9, 47]) p(g, B(110, 3, 3), 0x2e2a28, 0, y, 62);
    // corap yerine ustunde kupa, saat, mumlar
    p(g, R(44, 30, 14, 4), AHSAP, 0, 144, 26); ozel.push(p(g, new THREE.CircleGeometry(10, 20), new THREE.MeshBasicMaterial({ color: 0xfff8e6 }), 0, 146, 33.6)); p(g, B(1.4, 8, 1), 0x222222, 0, 149, 34); p(g, B(6, 1.4, 1), 0x222222, 3, 146, 34);
    for (const s of [-1, 1]) { p(g, C(4, 8, 20, 10), PIRINC, s * 98, 139, 26); p(g, C(3, 3, 18, 8), BEYAZ, s * 98, 158, 26); p(g, C(8, 8, 3, 12), PIRINC, s * 62, 130, 26); p(g, C(3, 3, 12, 8), PIRINC, s * 62, 137, 26); p(g, C(12, 5, 20, 14), 0xffcc33, s * 62, 152, 26); p(g, new THREE.TorusGeometry(13, 2, 6, 16), 0xffcc33, s * 62, 153, 26); }
  }
  resim('sampiyon', -370, 122, 306, 0, 104, 0xd9a93a);
  // ayakli buyuk saat
  { const g = grup(-190, 322); p(g, B(48, 34, 28), KOYU, 0, 17, 0); p(g, B(34, 120, 22), AHSAP, 0, 94, 0); p(g, B(50, 52, 30), KOYU, 0, 178, 0); p(g, B(58, 8, 34), AHSAP, 0, 206, 0); p(g, S(7), PIRINC, 0, 216, 0); p(g, C(20, 20, 3, 24).rotateX(Math.PI / 2), BEYAZ, 0, 178, 15); p(g, C(21.5, 21.5, 2, 24).rotateX(Math.PI / 2), PIRINC, 0, 178, 15);
    p(g, B(2, 14, 1), 0x222222, 0, 184, 17); p(g, B(10, 2, 1), 0x222222, 4, 178, 17); p(g, B(24, 100, 2), 0x2f1c12, 0, 94, 11); p(g, B(2, 60, 2), PIRINC, 0, 100, 13); p(g, C(9, 9, 3, 18).rotateX(Math.PI / 2), PIRINC, 0, 66, 13); }
  // orgu hali
  [[0xa8545c, 178], [0xf0dcb4, 158], [0x5f8f86, 136], [0xf0dcb4, 112], [0xc9727c, 88], [0xf0dcb4, 62], [0x5f8f86, 36]].forEach(([c, r], i) => p(kok, C(r, r, 0.1, 48).scale(1.12, 1, 0.8), c, -360, Z - 0.03 + i * HK, 580));
  // cicekli kanepe (sol duvar)
  { const g = grup(-520, 590, Math.PI / 2, Z + 8), G = 0xc98a86, G2 = 0xd9a09a; p(g, R(250, 34, 92, 8), G, 0, 26, 0); p(g, R(250, 78, 28, 11), G, 0, 66, -36); for (const s of [-1, 1]) { p(g, R(28, 58, 92, 10), G, s * 124, 38, 0); p(g, R(98, 20, 74, 8), G2, s * 52, 50, 8); p(g, R(98, 50, 18, 8), G2, s * 52, 78, -18).rotation.x = -0.16; } for (const a of [-110, 110]) for (const b of [-34, 34]) p(g, C(5, 4, 20, 8), KOYU, a, 2, b);
    for (let i = 0; i < 26; i++) { const x = ((i * 47) % 200) - 100, y = 60 + ((i * 29) % 40); p(g, S(3.4, 7, 5), i % 2 ? 0xfff0e0 : 0x8fae7c, x, y, -9 + (y - 60) * -0.16); }
    p(g, R(38, 38, 12, 5), 0x5f8f86, -92, 76, 4).rotation.set(-0.3, 0.3, 0.15); p(g, R(38, 38, 12, 5), 0xf2c66a, 92, 76, 4).rotation.set(-0.3, -0.3, -0.1);
    const orgu = kanvas(256, 256, x => { x.fillStyle = '#3a3340'; x.fillRect(0, 0, 256, 256); const r = ['#e5647a', '#f2c230', '#4aa3a0', '#8a63b0', '#f28a4a', '#6fae5a']; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let k = 0; k < 4; k++) { x.fillStyle = k === 3 ? '#fff6e0' : r[(a * 2 + b * 3 + k * 2) % 6]; x.fillRect(a * 64 + 4 + k * 7, b * 64 + 4 + k * 7, 56 - k * 14, 56 - k * 14); } });
    const om = new THREE.MeshLambertMaterial({ map: orgu }); ozel.push(p(g, B(84, 3, 32), om, 0, 107, -36), p(g, B(84, 62, 3), om, 0, 78, -6)); g.children[g.children.length - 1].rotation.x = -0.16; }
  // sehpa: cay takimi, dantel, dergi
  { p(kok, C(56, 56, 5, 28).scale(1.25, 1, 0.85), AHSAP, -370, Z + 46, 585); for (const a of [-44, 44]) for (const b of [-24, 24]) p(kok, C(4, 3, 44, 8), KOYU, -370 + a, Z + 22, 585 + b); ortu(-370, Z + 49, 585, 26);
    p(kok, S(11).scale(1, 0.85, 1), 0xf6d5da, -372, Z + 59, 585); p(kok, S(3), 0xd98a92, -372, Z + 70, 585); p(kok, C(1.6, 3, 16, 7).rotateZ(-0.8), 0xf6d5da, -357, Z + 62, 585); for (const [x, z] of [[-345, 600], [-400, 602]]) { p(kok, C(8, 8, 1, 16), 0xf6d5da, x, Z + 50, z); p(kok, C(5.5, 3.5, 7, 12), 0xf6d5da, x, Z + 54, z); } p(kok, B(24, 2, 30), 0xe5642f, -412, Z + 50, 572).rotation.y = 0.4; }
  // sallanan koltuk + yun sepeti
  { const g = grup(-200, 624, -1.877); for (const s of [-1, 1]) { p(g, new THREE.TorusGeometry(92, 3.4, 6, 18, 1.15).rotateZ(-Math.PI / 2 - 0.575).rotateY(Math.PI / 2), KOYU, s * 28, 95, 0); p(g, C(3, 3, 74, 8), AHSAP, s * 28, 40, 26); p(g, C(3, 3, 130, 8), AHSAP, s * 28, 72, -28).rotation.x = -0.14; p(g, B(9, 5, 62), AHSAP, s * 30, 76, 0); }
    p(g, B(62, 6, 58), AHSAP, 0, 42, 0); p(g, R(54, 12, 50, 5), 0x5f8f86, 0, 50, 0); for (let i = -2; i <= 2; i++) p(g, C(2, 2, 74, 6), AHSAP, i * 10, 90, -32).rotation.x = -0.14; p(g, B(66, 18, 5), AHSAP, 0, 132, -38); p(g, B(60, 40, 4), 0x8a63b0, 0, 112, -34).rotation.x = -0.14;
    if (golge) { // salonda sallanir: ayri parca, donme noktasi yayin merkezi (y=95)
      p(g, C(1.5, 1.5, 58, 10).rotateZ(Math.PI / 2), 0xe0a040, 0, 95 - 91.3 * Math.cos(0.38), 91.3 * Math.sin(0.38));
      // komsu teyze: orgu oruyor, ayaklari cubukta (yumaklar ondan yuvarlanir)
      const TEN = 0xf3c6a2, ELBISE = 0x4f7fb8, SAL = 0xf28ab2, K = (r, u) => new THREE.CapsuleGeometry(r, u, 5, 12);
      const uzuv = (x1, y1, z1, x2, y2, z2, r, c) => { const a = new THREE.Vector3(x1, y1, z1), d = new THREE.Vector3(x2, y2, z2).sub(a), m = p(g, K(r, d.length()), c, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
      p(g, C(12, 19, 40, 20), ELBISE, 0, 76, -13); p(g, S(20, 20, 12).scale(1.05, 0.5, 1.2), ELBISE, 0, 61, 2); p(g, S(15.5, 18, 12).scale(1.15, 0.75, 0.9), SAL, 0, 93, -13);
      for (const s of [-1, 1]) {
        uzuv(s * 9, 61, 4, s * 9, 58, 29, 8, ELBISE); uzuv(s * 9, 52, 32, s * 8, 18, 34, 4.2, TEN); p(g, S(6, 12, 8).scale(0.85, 0.6, 1.5), 0xd8453c, s * 8, 14, 37); // bacak, terlik
        uzuv(s * 17, 91, -12, s * 21, 75, -2, 4.6, SAL); uzuv(s * 21, 75, -2, s * 7, 76, 13, 3.6, TEN); p(g, S(4.4, 10, 8), TEN, s * 6, 76.5, 15); // kol, el
        const sis = p(g, C(0.6, 0.6, 26, 6), 0xe9e4d8, s * 3, 81, 17); sis.rotation.set(0.5, 0, s * 0.8);
        p(g, S(1.2, 8, 6), 0x2a2020, s * 4.4, 116, 1.2); p(g, new THREE.TorusGeometry(3.4, 0.55, 6, 16), 0x7a3896, s * 4.4, 116, 1.6); p(g, S(2.6, 10, 8), 0xf0a08c, s * 7, 111, -0.6);
      }
      p(g, B(17, 1.2, 18), 0xf2c230, 0, 68, 16).rotation.x = 0.35; p(g, B(17, 15, 1.2), 0x4aa3a0, 0, 60, 25); p(g, B(17, 5, 1.4), 0xf2c230, 0, 61, 25.1); // orulen atki
      p(g, C(4.4, 5, 8, 12), TEN, 0, 101, -11); p(g, S(12.5, 22, 16), TEN, 0, 114, -10); p(g, S(1.9, 10, 8), 0xf0b08c, 0, 113, 2.8); p(g, new THREE.TorusGeometry(3.4, 0.6, 6, 12, 2.4).rotateZ(3.51), 0xb5443a, 0, 109.6, 1);
      p(g, S(13.4, 22, 14), 0xb9aeb4, 0, 117, -13); for (let i = 0; i < 9; i++) { const a = (i % 3 - 1) * 0.62, b = 0.35 + Math.floor(i / 3) * 0.62; p(g, C(3, 3, 9, 12).rotateZ(Math.PI / 2), i % 2 ? 0xf28ab2 : 0x7ac8ff, Math.sin(a) * 13.5, 117 + Math.cos(b - 0.35) * Math.cos(a) * 13.5, -13 - Math.sin(b - 0.35) * 13.5).rotation.z = -a; } // bigudiler
      g.removeFromParent(); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); for (const c of g.children) c.position.y -= 95;
      birlestir(g); g.position.set(-200, Z + 95, 624); g.rotation.order = 'YXZ'; g.rotation.y = -1.877; koltuk = g;
    }
    p(kok, C(24, 18, 22, 16), 0xc79a5a, -150, Z + 11, 710); for (const [x, y, z, c] of [[-158, 25, 704, 0xe5647a], [-142, 25, 708, 0x4aa3a0], [-150, 27, 720, 0xf2c230]]) p(kok, S(11), c, x, Z + y, z); for (const s of [-1, 1]) p(kok, C(1, 1, 42, 5), 0xdfe5ea, -150 + s * 5, Z + 42, 710).rotation.z = s * 0.4; }
  // Tekir sominenin onunde uyuyor
  { const g = grup(-325, 462, golge ? -1.571 : 0.4), T = 0x8f8374; p(g, C(42, 44, 9, 22), 0xb94a4a, 0, 5, 0); p(g, S(25, 16, 12).scale(1.2, 0.72, 0.95), T, 0, 24, 0); p(g, S(13), T, 24, 25, 14); for (const s of [-1, 1]) p(g, new THREE.ConeGeometry(5, 9, 5), T, 24 + s * 7, 38, 13); p(g, S(4), 0xffe9d6, 27, 22, 25); if (!golge) p(g, new THREE.TorusGeometry(26, 4.5, 7, 16, 2.6).rotateX(Math.PI / 2), T, 0, 14, 5); for (let i = -2; i <= 2; i++) { const k = Math.sqrt(1 - (i * 9 / 30) ** 2); p(g, new THREE.TorusGeometry(1, 0.05, 6, 24, 2.5).rotateZ(0.32).rotateY(Math.PI / 2).scale(32, 18 * k, 23.75 * k), 0x5d5348, i * 9, 24, 0); } }
  // yan sehpalar + abajurlar
  for (const z of [430, 750]) { p(kok, C(26, 26, 4, 20), AHSAP, -555, Z + 62, z); p(kok, C(4, 12, 60, 10), KOYU, -555, Z + 30, z); ortu(-555, Z + 64.5, z, 18); lamba(-555, Z + 65, z, 24); }
  // eski televizyon, tavsan kulak anten
  { const g = grup(-215, 880, -2.2); p(g, R(120, 78, 48, 5), AHSAP, 0, 58, 0); for (const a of [-48, 48]) for (const b of [-16, 16]) p(g, C(3, 2, 22, 7), KOYU, a, 10, b); p(g, R(76, 58, 8, 7), 0x2a2622, -14, 60, 23); ozel.push(p(g, new THREE.PlaneGeometry(64, 46), new THREE.MeshLambertMaterial({ map: kanvas(320, 256, RESIM.bitis), emissive: 0x333333 }), -14, 60, 27.6)); for (const y of [76, 58]) p(g, C(6, 6, 5, 12).rotateX(Math.PI / 2), PIRINC, 44, y, 25); for (const s of [-1, 1]) p(g, C(0.9, 0.9, 56, 5), 0xc9ced2, s * 14, 122, 0).rotation.z = -s * 0.5; }

  // --- sag taraf: piyano, merdiven, telefon, aski
  { const g = grup(300, 334); p(g, B(170, 112, 38), KOYU, 0, 62, 0); p(g, B(176, 6, 44), AHSAP, 0, 120, 2); p(g, B(170, 10, 34), KOYU, 0, 66, 32); p(g, B(150, 4, 22), BEYAZ, 0, 72, 34); for (let i = 0; i < 18; i++) if (![2, 6, 9, 13, 16].includes(i)) p(g, B(4, 4, 13), 0x1c1a1a, -70 + i * 8.2, 75, 29); for (const s of [-1, 1]) p(g, C(5, 4, 62, 10), AHSAP, s * 78, 31, 44); p(g, B(50, 34, 2), 0xfffdf2, 0, 98, 21).rotation.x = -0.15; for (let i = 0; i < 4; i++) p(g, B(42, 1, 1), 0x555555, 0, 88 + i * 7, 23 - i);
    p(g, R(76, 10, 32, 4), 0xa8545c, 0, 48, 68); for (const a of [-30, 30]) for (const b of [-11, 11]) p(g, C(3, 2.4, 44, 7), KOYU, a, 22, 68 + b);
    for (const [x, c] of [[-60, 0xffcc33], [56, 0xe6edf2]]) { p(g, C(7, 9, 5, 12), KOYU, x, 126, 0); p(g, C(11, 4, 22, 14), c, x, 140, 0); p(g, new THREE.TorusGeometry(12, 1.8, 6, 14), c, x, 142, 0); } }
  resim('kursu', 255, 132, 306, 0, 74); resim('ikiz', 352, 142, 306, 0, 52, 0xd9a93a); resim('kupali', 352, 92, 306, 0, 40, 0x4b6b8a);
  // merdiven: sag duvar boyunca yukari (-z yonune)
  { const N = 13, h = 25.4, d = 30, x0 = 516, w = 122, z0 = 730;
    for (let i = 0; i < N; i++) { const z = z0 - i * d, y = Z + i * h; p(kok, B(w, h, 4), BEYAZ, x0, y + h / 2, z); p(kok, B(w + 6, 4, d + 5), AHSAP, x0, y + h, z - d / 2 + 2); p(kok, B(62, 1.6, d + 5.5), 0xa8545c, x0 + 4, y + h + 2.4, z - d / 2 + 2); p(kok, B(4, y - Z + h, d), 0xf4ecd9, x0 - w / 2, Z + (y - Z + h) / 2, z - d / 2);
      if (i < 10) for (const k of [0.25, 0.75]) p(kok, C(2.4, 2.4, 78, 7), BEYAZ, x0 - w / 2 + 3, y + h + 40 + (k - 0.25) * h * 0.6, z - d * k); }
    const u = Math.hypot(d, h) * 10; p(kok, B(8, 7, u), KOYU, x0 - w / 2 + 3, Z + h * 6.3 + 78, z0 - d * 5).rotation.x = Math.atan2(h, d); p(kok, B(13, 118, 13), KOYU, x0 - w / 2 + 3, Z + 59, z0 + 10); p(kok, S(10), KOYU, x0 - w / 2 + 3, Z + 126, z0 + 10); }
  ['cocuk', 'ders', 'bebek', 'bitis'].forEach((a, i) => resim(a, 580, 70 + i * 34, 740 - i * 66, -Math.PI / 2, 46, [AHSAP, 0xd9a93a, 0x4b6b8a, KOYU][i]));
  // merdiven alti: dolap kapisi, resim, lambri
  { const g = grup(452.5, 560, -Math.PI / 2); p(g, B(74, 132, 3), BEYAZ, -48, 66, 1); p(g, B(62, 124, 3), 0xe9dcc0, -48, 62, 2.4); for (const y of [34, 90]) p(g, B(44, 44, 2), BEYAZ, -48, y, 4); p(g, S(3.4), PIRINC, -24, 64, 7); p(g, B(330, 12, 4), BEYAZ, 0, 6, 1.5); }
  resim('kedi', 452, 56, 420, -Math.PI / 2, 74, 0xd9a93a);
  // calisma masasi (merdiven duvarinda, dolap kapisinin saginda, merdiven basina dogru): babaannenin yaris planlari
  { const g = grup(428, 604, -Math.PI / 2), M = 74; p(g, B(92, 5, 46), AHSAP, 0, M - 2.5, 0); p(g, B(86, 12, 40), KOYU, 0, M - 11, 0); p(g, B(30, 52, 40), KOYU, 28, M - 40, 0); for (const a of [-40, 40]) for (const b of [-17, 17]) p(g, B(5, M - 5, 5), KOYU, a, (M - 5) / 2, b);
    for (const y of [M - 26, M - 42, M - 58]) { p(g, B(25, 13, 2), AHSAP, 28, y, 20.5); p(g, S(1.8), PIRINC, 28, y, 22.5); } p(g, B(46, 8, 2), AHSAP, -14, M - 11, 20.5); p(g, S(1.8), PIRINC, -14, M - 11, 22.5);
    p(g, C(8, 9, 2.5, 16), 0x2f7f6f, 34, M + 1, -10); p(g, C(1.4, 1.4, 26, 8), PIRINC, 34, M + 15, -10); p(g, new THREE.CapsuleGeometry(6.5, 16, 4, 12).rotateZ(Math.PI / 2), 0x2f7f6f, 32, M + 29, -5); ozel.push(p(g, B(18, 1.5, 7), isik, 32, M + 23, -4)); // bankaci lambasi
    [[0xd8453c, 24, 6], [0xf2c230, 21, 5], [0x4b6b8a, 26, 7], [0x5f8f86, 22, 5], [0xe9cf9c, 24, 6]].reduce((x, [c, h, w]) => { p(g, B(w, h, 17), c, x + w / 2, M + h / 2, -12); return x + w + 0.4; }, -43); // kitaplar
    p(g, C(4.5, 4, 11, 12), 0xd8453c, 13, M + 5.5, -13); [0xf2c230, 0x3b7fd0, 0x4aa36a].forEach((c, i) => p(g, C(0.9, 0.9, 15, 6), c, 11.5 + i * 1.6, M + 12, -13).rotation.z = (1 - i) * 0.16);
    const plan = p(g, new THREE.PlaneGeometry(38, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: kanvas(256, 160, x => { x.fillStyle = '#2f5f9f'; x.fillRect(0, 0, 256, 160); x.strokeStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 256; i += 16) { x.strokeRect(i, -1, 16, 200); x.strokeRect(-1, i, 300, 16); } x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.moveTo(50, 110); x.bezierCurveTo(10, 20, 90, 10, 120, 60); x.bezierCurveTo(140, 95, 170, 10, 215, 45); x.bezierCurveTo(250, 85, 210, 140, 150, 128); x.bezierCurveTo(110, 118, 80, 160, 50, 110); x.stroke(); x.fillStyle = '#ffd93d'; x.fillRect(44, 92, 20, 14); }) }), -6, M + 0.4, 8); ozel.push(plan);
    p(g, B(8, 3.4, 14), 0xd8342c, 2, M + 3, 10).rotation.y = 0.7; p(g, B(6, 3, 6), 0xbfe3f2, 2, M + 6, 10).rotation.y = 0.7; for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) p(g, C(2, 2, 1.8, 10).rotateZ(Math.PI / 2).translate(a, 0, b).rotateY(0.7), 0x26262b, 2, M + 2, 10); // oyuncak araba
    // sandalye masanin altina itili (piyano yakin, yer acik kalsin)
    const c = new THREE.Group(); c.position.set(-14, 0, 15); g.add(c); p(c, R(34, 5, 32, 2), 0xa8545c, 0, 45, 0); for (const a of [-14, 14]) for (const b of [-13, 13]) p(c, C(2.2, 1.8, 43, 8), AHSAP, a, 21.5, b); for (const a of [-14, 14]) p(c, C(2, 2.2, 46, 8), AHSAP, a, 68, 14); for (const y of [64, 76, 88]) p(c, B(29, 6, 2.5), AHSAP, 0, y, 14); }
  // telefonlu konsol (kemerin saginda)
  { const g = grup(174, 324); p(g, B(66, 5, 30), AHSAP, 0, 72, 0); p(g, B(60, 14, 26), KOYU, 0, 63, 0); p(g, S(2.5), PIRINC, 0, 63, 14); for (const a of [-28, 28]) for (const b of [-10, 10]) p(g, C(2.6, 2, 58, 7), KOYU, a, 29, b); const y = 75;
    p(g, R(28, 13, 20, 4), 0xd8453c, -10, y + 7, 0); p(g, C(8, 8, 3, 16).rotateX(1.1), BEYAZ, -10, y + 11, 8); p(g, C(3, 3, 32, 8).rotateZ(Math.PI / 2), 0xd8453c, -10, y + 19, -2); for (const s of [-1, 1]) p(g, S(5.5, 10, 8), 0xd8453c, -10 + s * 16, y + 17, -2); p(g, C(5, 7, 20, 12), 0x9fc0b4, 22, y + 10, 0); for (let i = 0; i < 6; i++) p(g, S(5.5, 8, 6), [0xe5647a, 0xf2c230, 0xffffff][i % 3], 22 + Math.cos(i) * 8, y + 28 + (i % 3) * 5, Math.sin(i) * 7); }
  // yol halisi ve askilik, terlikler, semsiyelik
  p(kok, B(108, 0.1, 420), 0x8f3b45, 0, Z - 0.03, 650); p(kok, B(92, 0.1, 404), 0xe9cf9c, 0, Z - 0.03 + HK, 650); p(kok, B(82, 0.1, 394), 0xa8545c, 0, Z - 0.03 + HK * 2, 650); for (let i = -3; i <= 3; i++) p(kok, C(17, 17, 0.1, 4).scale(1.2, 1, 1.5), i % 2 ? 0x5f8f86 : 0xe9cf9c, 0, Z - 0.03 + HK * 3, 650 + i * 54);
  { const g = grup(170, 790); p(g, C(3.5, 3.5, 176, 9), KOYU, 0, 92, 0); for (let i = 0; i < 4; i++) { p(g, C(2.6, 2.6, 34, 7).rotateZ(1.2).translate(13, 8, 0).rotateY(i * 1.571), KOYU, 0, 0, 0); p(g, C(2, 2, 22, 7).rotateZ(-0.9).translate(9, 164, 0).rotateY(i * 1.571), KOYU, 0, 0, 0); } p(g, S(14, 16, 10, 0).scale(1, 0.95, 1.1), 0xd8342c, 0, 186, 0); p(g, B(5, 6, 31), 0xffffff, 0, 198, 0); p(g, R(38, 84, 14, 6), 0x8a63b0, -17, 118, 0); p(g, R(30, 66, 10, 5), 0xf2c66a, 20, 128, 4); }
  for (const s of [-1, 1]) { p(kok, new THREE.CapsuleGeometry(6, 14, 4, 10).rotateX(Math.PI / 2).scale(1, 0.35, 1), 0xd6336c, 88 + s * 9, Z + 3, 880 + s * 3); p(kok, S(6.6).scale(1, 0.7, 0.8), 0xe64980, 88 + s * 9, Z + 5, 873 + s * 3); }
  // tavan lambasi (salon)
  p(kok, C(2, 2, 34, 7), PIRINC, 0, 223, 610); p(kok, C(22, 14, 6, 18), PIRINC, 0, 205, 610); for (let i = 0; i < 5; i++) ozel.push(p(kok, S(9), isik, Math.cos(i * 1.257) * 24, 197, 610 + Math.sin(i * 1.257) * 24));

  // --- mutfak: klasik Amerikan mutfagi
  const NANE = 0xa9d3c4;
  p(kok, B(270, 92, 60), NANE, 75, Z + 46, -268); p(kok, B(276, 6, 66), BEYAZ, 75, 5, -266); for (let i = 0; i < 4; i++) { p(kok, B(58, 62, 3), 0xbfe3d6, -26 + i * 66, Z + 40, -237); p(kok, B(58, 14, 3), 0xbfe3d6, -26 + i * 66, Z + 82, -237); p(kok, S(3), PIRINC, -26 + i * 66 + (i % 2 ? -22 : 22), Z + 62, -234); p(kok, S(2.6), PIRINC, -26 + i * 66, Z + 82, -234); }
  p(kok, R(86, 30, 26, 5), 0xffffff, 40, -6, -236); p(kok, B(72, 1, 40), 0xcfd6d8, 40, 8.6, -262); // ciftlik tipi evye
  p(kok, new THREE.TorusGeometry(11, 2, 7, 14, Math.PI).rotateY(Math.PI / 2), 0xc9ced2, 40, 28, -272); p(kok, C(2, 3, 20, 8), 0xc9ced2, 40, 18, -283); for (const s of [-1, 1]) p(kok, C(4, 3, 7, 8), 0xc9ced2, 40 + s * 18, 11, -283);
  { const g = grup(256, -262); p(g, R(92, 96, 70, 7), 0xfff6e2, 0, 49, 0); p(g, R(66, 42, 4, 5), 0x3a3634, 0, 42, 35); p(g, R(54, 28, 3, 4), 0x6a5a4a, 0, 42, 37); p(g, C(2.4, 2.4, 60, 7).rotateZ(Math.PI / 2), 0xc9ced2, 0, 70, 41); for (let i = -2; i <= 2; i++) p(g, C(4.4, 4.4, 5, 12).rotateX(Math.PI / 2), 0xd8453c, i * 15, 85, 37); p(g, R(92, 34, 9, 4), 0xfff6e2, 0, 114, -30); p(g, C(10, 10, 2, 18).rotateX(Math.PI / 2), 0x9fc0b4, 0, 116, -24); for (const a of [-22, 22]) for (const b of [-16, 16]) p(g, C(14, 14, 2, 16), 0x2c2a29, a, 98, b);
    p(g, S(17, 18, 12).scale(1, 0.8, 1), 0xd8453c, -22, 112, 14); p(g, S(3.4), 0x222222, -22, 127, 14); p(g, new THREE.TorusGeometry(13, 2, 6, 14, Math.PI), 0x222222, -22, 118, 14); p(g, C(16, 14, 20, 18), 0x5f8fbf, 22, 109, -14); p(g, C(17, 17, 2, 18), 0x5f8fbf, 22, 120, -14); }
  // tezgah ustu: mikser, ekmek kutusu, kurabiye kavanozu, kavanozlar
  p(kok, R(30, 8, 46, 3), 0xe58a96, -312, 16, 120); p(kok, B(12, 34, 12), 0xe58a96, -326, 34, 120); p(kok, new THREE.CapsuleGeometry(10, 28, 4, 12).rotateZ(Math.PI / 2), 0xe58a96, -314, 54, 120); p(kok, C(16, 10, 20, 16), 0xdfe5ea, -302, 30, 120);
  p(kok, C(17, 17, 50, 18, 1).rotateX(Math.PI / 2), 0xfff0cf, -318, 27, 30); p(kok, C(18, 14, 32, 18), 0xf2c66a, -312, 28, -50); p(kok, S(16, 16, 8).scale(1, 0.4, 1), 0xa8545c, -312, 46, -50); p(kok, S(4), 0xa8545c, -312, 54, -50);
  [0xd8453c, 0xf2c230, 0x5f8f86].forEach((c, i) => { p(kok, C(11 - i, 11 - i, 30 - i * 5, 14), c, -200 - i * 28, 26 - i * 2.5, 268); p(kok, C(12 - i, 12 - i, 4, 14), BEYAZ, -200 - i * 28, 43 - i * 5, 268); });
  // masanin ustunde sarkan lamba
  p(kok, C(1, 1, 60, 6), 0x3a3634, 0, 210, 0); p(kok, C(12, 46, 26, 26, 1, true), new THREE.MeshLambertMaterial({ color: 0x5f8f86, side: THREE.DoubleSide }), 0, 170, 0); ozel.push(kok.children[kok.children.length - 1], p(kok, S(12), isik, 0, 164, 0));
  // supurgelik + kartonpiyer
  for (const s of [-1, 1]) { p(kok, B(700, 9, 8), BEYAZ, 0, 235, s * 295); p(kok, B(8, 9, 600), BEYAZ, s * 345, 235, 0); p(kok, B(5, 14, 600), BEYAZ, s * 347, Z + 7, 0); }

  // cizim sayisi az kalsin: duz renkliler tek parca olur
  kok.updateMatrixWorld(true);
  const ayri = new THREE.Group(); for (const m of ozel) { m.updateWorldMatrix(true, false); m.matrixWorld.decompose(m.position, m.quaternion, m.scale); ayri.add(m); }
  if (koltuk) ayri.add(koltuk);
  birlestir(kok); scene.add(kok, ayri);
  return { koltuk, hava(mod) { tavanM.emissive.setHex({ gunes: 0x8a8272, bulut: 0x757066, gece: 0x3a3238 }[mod]); }, manzara(on, yan) { camOn.uniforms.kup.value = on; camYan.uniforms.kup.value = yan; }, salon(v) { kok.visible = ayri.visible = v; } };
}
