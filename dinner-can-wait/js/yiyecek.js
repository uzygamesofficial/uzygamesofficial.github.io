// Masadaki yiyecekler: meyve sepeti, kurabiye tabagi, kahve. Her parca biraz farkli.
import { C } from './dil.js';
import * as THREE from 'three';

let tohum = 11;
const R = () => (tohum = (tohum * 9301 + 49297) % 233280) / 233280;
const ara = (a, b) => a + R() * (b - a);
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const V2 = l => l.map(([x, y]) => new THREE.Vector2(x, y));
function ekle(g, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
// Her noktayi ayri renge boyar
function boya(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { fn(k, p.getX(i), p.getY(i), p.getZ(i), i); c.set([k.r, k.g, k.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
const renkli = () => M(0xffffff, { vertexColors: true });
const torna = (l, n = 24) => new THREE.LatheGeometry(new THREE.SplineCurve(V2(l)).getPoints(20).map(p => (p.x = Math.max(0, p.x), p)), n);
const A = new THREE.Color(), B = new THREE.Color();

const MEYVE = {
  elma(g) {
    const yesil = R() < 0.3, geo = torna([[0, 0.3], [0.6, 0], [1.4, 0.35], [1.95, 1.5], [1.9, 2.6], [1.25, 3.3], [0.5, 3.2], [0, 2.7]]);
    A.setHex(yesil ? 0x8fbf3a : 0xc92a26); B.setHex(yesil ? 0xc9dc6a : 0xf0b44a);
    boya(geo, (k, x, y, z) => { const t = Math.max(0, y - 2.2) * 0.55 + Math.max(0, Math.sin(Math.atan2(z, x) * 9)) * 0.14; k.copy(A).lerp(B, Math.min(0.75, t)); });
    ekle(g, geo, renkli());
    ekle(g, new THREE.CylinderGeometry(0.09, 0.06, 1, 6), M(0x5d4037), 0.08, 3.3, 0).rotation.z = -0.25;
    const y = ekle(g, new THREE.SphereGeometry(0.5, 10, 6), M(0x4b9a3f), 0.6, 3.55, 0); y.scale.set(1, 0.15, 0.5); y.rotation.z = 0.35;
  },
  armut(g) {
    const geo = torna([[0, 0.15], [0.8, 0], [1.75, 0.8], [1.85, 1.8], [1.2, 3], [0.8, 3.8], [0.45, 4.25], [0, 4.3]]);
    A.setHex(0xc5cf4a); B.setHex(0xd98a3a);
    boya(geo, (k, x, y) => k.copy(A).lerp(B, Math.max(0, x / 1.85) * 0.55 * (y < 3 ? 1 : 0.4)));
    ekle(g, geo, renkli()); ekle(g, new THREE.CylinderGeometry(0.08, 0.07, 1, 6), M(0x5d4037), 0.1, 4.7, 0).rotation.z = -0.3;
  },
  portakal(g) {
    const geo = new THREE.SphereGeometry(1.75, 26, 18);
    boya(geo, (k, x, y) => k.setHex(0xf58a1f).offsetHSL(0, 0, (R() - 0.5) * 0.035 + (y > 1.6 ? -0.08 : 0)));
    ekle(g, geo, renkli(), 0, 1.7, 0).scale.y = 0.95;
    ekle(g, new THREE.CylinderGeometry(0.16, 0.24, 0.12, 5), M(0x5f7a33), 0, 3.38, 0);
  },
  limon(g) {
    const geo = torna([[0, 0], [0.3, 0.12], [0.55, 0.5], [1.15, 1.1], [1.3, 2], [1.05, 2.9], [0.5, 3.5], [0.28, 3.85], [0, 3.95]], 20);
    const m = ekle(g, geo, M(0xf6d32d), -1.9, 1.3, 0); m.rotation.z = -Math.PI / 2;
  },
  muz(g) {
    for (let j = 0; j < 3; j++) {
      const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-3, 1.6, 0), new THREE.Vector3(0, -0.9, 0), new THREE.Vector3(3, 2, 0));
      const n = 22, q = 7, geo = new THREE.TubeGeometry(c, n, 0.72, q, false), p = geo.attributes.position, o = new THREE.Vector3();
      for (let i = 0; i <= n; i++) {
        const t = i / n; c.getPointAt(t, o);
        const s = t < 0.12 ? 0.25 + t * 2 : t > 0.9 ? Math.max(0.12, (1 - t) * 8) : 0.62 + 0.38 * Math.sin(Math.PI * t);
        for (let k = 0; k <= q; k++) { const a = i * (q + 1) + k; p.setXYZ(a, o.x + (p.getX(a) - o.x) * s, o.y + (p.getY(a) - o.y) * s, o.z + (p.getZ(a) - o.z) * s); }
      }
      geo.computeVertexNormals();
      boya(geo, (k, x, y, z, i) => { const t = Math.floor(i / (q + 1)) / n; k.setHex(t < 0.05 || t > 0.95 ? 0x5b4220 : t < 0.14 ? 0xb9b83c : R() < 0.04 ? 0xb98a2a : 0xf7d038); });
      const m = ekle(g, geo, renkli(), 0, 0.4 + j * 0.12, (j - 1) * 0.95); m.rotation.y = (j - 1) * 0.16;
    }
  },
  uzum(g) {
    for (let i = 0; i < 26; i++) {
      const t = i / 26, r = (1 - t) * 1.5, a = i * 2.4;
      ekle(g, new THREE.SphereGeometry(ara(0.5, 0.62), 12, 9), M([0x5b2a78, 0x6d3590, 0x4b2268][i % 3], { roughness: 0.3 }), t * 4 - 2, 0.6 + Math.abs(Math.sin(a)) * r * 0.9, Math.cos(a) * r);
    }
    ekle(g, new THREE.CylinderGeometry(0.1, 0.1, 1.4, 6), M(0x6b7a35), -2.5, 1.5, 0).rotation.z = 0.9;
  }
};
export function meyve(ad, s = 1) {
  const g = new THREE.Group(); MEYVE[ad](g); g.rotation.y = R() * 6.28; g.scale.setScalar(s * ara(0.92, 1.08)); return g;
}
export const MEYVELER = Object.keys(MEYVE);

export function meyveSepeti() {
  const g = new THREE.Group();
  // Orgu govde: sira sira girinti cikinti
  const n = 72, sira = 9, geo = new THREE.CylinderGeometry(1, 1, 1, n, sira * 3, true), p = geo.attributes.position, renk = [];
  for (let i = 0; i < p.count; i++) {
    const u = Math.atan2(p.getX(i), p.getZ(i)), h = p.getY(i) + 0.5, s = Math.min(sira - 1, Math.floor(h * sira));
    const dalga = Math.sin(u * 18 + (s % 2) * Math.PI), r = 6.2 + h * 2.4 + dalga * 0.28 + Math.sin(h * sira * Math.PI) ** 2 * 0.2;
    p.setXYZ(i, Math.sin(u) * r, h * 5.4, Math.cos(u) * r); renk.push(dalga);
  }
  geo.computeVertexNormals();
  boya(geo, (k, x, y, z, i) => k.setHex(0xb87a3c).offsetHSL(0, 0, renk[i] * 0.09));
  ekle(g, geo, renkli());
  // Agiz kenari ve kulp: iki orgu cubuk
  for (const f of [0, Math.PI]) {
    class Halka extends THREE.Curve { getPoint(t) { const a = t * 6.28318, w = a * 14 + f; return new THREE.Vector3(Math.sin(a) * (8.7 + Math.cos(w) * 0.3), 5.5 + Math.sin(w) * 0.3, Math.cos(a) * (8.7 + Math.cos(w) * 0.3)); } }
    class Kulp extends THREE.Curve { getPoint(t) { const a = t * Math.PI, w = a * 12 + f; return new THREE.Vector3(Math.cos(a) * 8.5, 5.4 + Math.sin(a) * 8.5 + Math.cos(w) * 0.2, Math.sin(w) * 0.32); } }
    ekle(g, new THREE.TubeGeometry(new Halka(), 150, 0.36, 6, true), M(f ? 0xc98d4c : 0xa86a30));
    ekle(g, new THREE.TubeGeometry(new Kulp(), 70, 0.34, 6, false), M(f ? 0xc98d4c : 0xa86a30));
  }
  // Kareli bez: kenardan sarkar
  const bez = new THREE.RingGeometry(0.1, 9.9, 56, 14), b = bez.attributes.position;
  bez.rotateX(-Math.PI / 2);
  for (let i = 0; i < b.count; i++) { const x = b.getX(i), z = b.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); b.setY(i, r < 8.3 ? 4.3 + r * 0.19 : 6 - (r - 8.3) * (1.1 + 0.7 * Math.sin(a * 7))); }
  bez.computeVertexNormals();
  const uv = bez.attributes.uv, kc = document.createElement('canvas'); kc.width = kc.height = 64;
  for (let i = 0; i < b.count; i++) uv.setXY(i, b.getX(i) / 2.6, b.getZ(i) / 2.6);
  const kx = kc.getContext('2d');
  [['#fff', 0, 0], ['#ef9a92', 32, 0], ['#ef9a92', 0, 32], ['#d8453c', 32, 32]].forEach(([c, x, y]) => { kx.fillStyle = c; kx.fillRect(x, y, 32, 32); });
  const kt = new THREE.CanvasTexture(kc); kt.colorSpace = THREE.SRGBColorSpace; kt.wrapS = kt.wrapT = THREE.RepeatWrapping; kt.anisotropy = 4;
  ekle(g, bez, new THREE.MeshStandardMaterial({ map: kt, roughness: 0.9, side: THREE.DoubleSide }));
  // Meyveler: rastgele yigilmis gibi, elle yerlestirildi
  const koy = (ad, x, y, z, rx = 0, rz = 0, s = 1) => { const m = meyve(ad, s); m.position.set(x, y, z); m.rotation.x = rx; m.rotation.z = rz; g.add(m); };
  koy('elma', -4.6, 4.8, 2.6, 0.2, 0.2); koy('portakal', -1, 4.7, 4.6); koy('elma', 3.4, 4.8, 4, 0.3, -0.2);
  koy('portakal', 5.2, 5, -0.4, 0, 0, 1.05); koy('armut', -4.8, 5, -1.8, -0.35, 0.3); koy('elma', 1.6, 4.8, -4.8, -0.3, 0);
  koy('portakal', -2, 4.8, -4.9); koy('limon', 4, 5.4, -3.6, 0.2, 0.2); koy('armut', 0.4, 6.4, 0.2, 0.25, -0.35); koy('elma', -2.2, 7, 1, 0.3, 0.2, 0.95);
  const mz = meyve('muz', 1.15); mz.position.set(1.6, 7.7, -1.2); mz.rotation.set(0.35, 0.7, 0.12); g.add(mz);
  const uz = meyve('uzum', 1); uz.position.set(3.7, 7, 3); uz.rotation.set(0.5, 0.8, -0.35); g.add(uz);
  return g;
}

export function kurabiye(isirik) {
  const g = new THREE.Group(), r = ara(1.9, 2.3), s = new THREE.Shape(), f = [ara(0, 6), ara(0, 6), ara(0, 6)], n = 44;
  const hamur = new THREE.Color(0xd3954c).offsetHSL(ara(-0.015, 0.01), 0, ara(-0.06, 0.04));
  const yaricap = a => {
    let q = r + Math.sin(a * 3 + f[0]) * 0.09 + Math.sin(a * 5 + f[1]) * 0.06 + Math.sin(a * 11 + f[2]) * 0.03;
    if (isirik && a < 1.15) q = Math.min(q, r * (1 - 0.5 * Math.sin(a / 1.15 * Math.PI)) - Math.abs(Math.sin(a * 8)) * 0.13);
    return q;
  };
  for (let i = 0; i < n; i++) { const a = i / n * 6.28318, q = yaricap(a) - 0.25; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.22, bevelSegments: 4 }).rotateX(-Math.PI / 2);
  boya(geo, (k, x, y, z) => k.copy(hamur).offsetHSL(0, 0, (Math.hypot(x, z) > r * 0.8 ? -0.07 : 0) + ara(-0.015, 0.015)));
  ekle(g, geo, renkli(), 0, 0.22, 0);
  for (let i = 0; i < 11; i++) { // cikolata parcalari
    const a = ara(isirik ? 1.4 : 0, 6.2), q = Math.sqrt(R()) * r * 0.78, c = ekle(g, new THREE.DodecahedronGeometry(ara(0.17, 0.33), 0), M(R() < 0.8 ? 0x3d2010 : 0x6b3c1e, { roughness: 0.35 }), Math.cos(a) * q, 0.68, -Math.sin(a) * q);
    c.rotation.set(R() * 6, R() * 6, 0); c.scale.y = 0.75;
  }
  return g;
}
function kirinti(g, x, z, cap, adet) {
  for (let i = 0; i < adet; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * cap, s = ara(0.08, 0.26); ekle(g, new THREE.DodecahedronGeometry(s, 0), M([0xd3954c, 0xb97a38, 0x4a2814][i % 3]), x + Math.cos(a) * q, s * 0.6, z + Math.sin(a) * q); }
}

let dumanTex; const dumanlar = [];
export function kahve(renk, yaziMetni) {
  const g = new THREE.Group();
  ekle(g, new THREE.LatheGeometry(V2([[0, 0], [2.8, 0], [4.6, 0.55], [4.7, 0.7], [4.5, 0.72], [2.6, 0.3], [0, 0.3]]), 40), M(0xffffff)); // tabak
  const f = ekle(g, new THREE.LatheGeometry(V2([[0, 0.3], [2.1, 0.3], [2.4, 0.5], [2.75, 2], [2.85, 5.7], [2.78, 5.85], [2.62, 5.85], [2.55, 5.7], [2.45, 4.8], [0, 4.8]]), 40), M(renk, { roughness: 0.3 }));
  const kulp = new THREE.CatmullRomCurve3([[2.6, 4.9, 0], [4, 5, 0], [4.5, 3.6, 0], [3.9, 2.2, 0], [2.65, 1.8, 0]].map(p => new THREE.Vector3(...p)));
  ekle(g, new THREE.TubeGeometry(kulp, 26, 0.36, 10, false), f.material);
  const kh = new THREE.RingGeometry(0.01, 2.5, 40, 8).rotateX(-Math.PI / 2); // kahve + kopuk
  A.setHex(0x4a2814); B.setHex(0xd9a56a);
  boya(kh, (k, x, y, z) => { const r = Math.hypot(x, z), h = Math.sin(Math.atan2(z, x) * 2 + r * 2.6); k.copy(A).lerp(B, r > 2.05 ? 0.85 : h > 0.35 ? 0.7 : 0.12); });
  ekle(g, kh, renkli(), 0, 5.2, 0);
  // kasik
  ekle(g, new THREE.CylinderGeometry(0.14, 0.18, 5, 8), M(0xdfe6ea, { roughness: 0.25 }), 0.4, 0.95, 3.6).rotation.z = Math.PI / 2 - 0.06;
  const ks = ekle(g, new THREE.SphereGeometry(0.75, 14, 8), M(0xdfe6ea, { roughness: 0.25 }), -2.5, 0.85, 3.6); ks.scale.set(1.3, 0.25, 0.85);
  if (yaziMetni) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 78px system-ui'; yaziMetni.forEach((t, i) => x.fillText(C(t), 256, 80 + i * 88, 500));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const e = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.84, 2.2, 24, 1, true, -1, 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4 }));
    e.position.set(0, 3.5, 0); g.add(e);
  }
  // Duman
  if (!dumanTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); dumanTex = new THREE.CanvasTexture(c);
  }
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dumanTex, transparent: true, depthWrite: false }));
    g.add(s); dumanlar.push({ s, faz: i / 4 });
  }
  return g;
}
export function dumanAdim(zaman) {
  for (const d of dumanlar) {
    const t = (zaman * 0.22 + d.faz) % 1;
    d.s.position.set(Math.sin(t * 6 + d.faz * 9) * 0.6, 5.6 + t * 6, Math.cos(t * 5) * 0.3);
    d.s.scale.set(1.6 + t * 2, 2.4 + t * 2.4, 1); d.s.material.opacity = Math.sin(t * Math.PI) * 0.45;
  }
}

// Kurabiye tabagi + yaninda kahve
export function kurabiyeTakimi(renk, yaziMetni) {
  const g = new THREE.Group();
  ekle(g, new THREE.LatheGeometry(V2([[0, 0], [4, 0], [6.4, 0.7], [6.6, 0.95], [6.3, 0.98], [3.8, 0.4], [0, 0.4]]), 48), M(0xfdfbf5), -4, 0, 0);
  ekle(g, new THREE.TorusGeometry(6.35, 0.09, 6, 60).rotateX(Math.PI / 2), M(0x3b7fd0), -4, 1, 0);
  const koy = (x, y, z, rx, rz, isirik) => { const k = kurabiye(isirik); k.position.set(x, y, z); k.rotation.set(rx, R() * 6.28, rz, 'XZY'); g.add(k); };
  koy(-6.3, 0.5, 0.9, 0.04, -0.03); koy(-2.7, 0.5, 2.1, -0.03, 0.04); koy(-3.4, 0.5, -2.3, 0.02, 0.02);
  koy(-4.9, 1.25, 0.3, 0.14, 0.1); koy(-3, 1.45, 0.2, -0.1, -0.16); koy(-4.1, 2.25, 0.4, 0.1, 0.05, true);
  koy(1.1, 0.75, -4.3, 0.05, 0.42); // tabaga yaslanan
  koy(0.6, 0, 6.2, 0, 0, true); kirinti(g, 0.8, 6, 3, 16); kirinti(g, -4, 1.4, 1, 0);
  const k = kahve(renk, yaziMetni); k.position.set(7.2, 0, 0.5); g.add(k);
  return g;
}
export { kirinti };
