// Oyuncunun arabalari. gerek = acilmasi icin toplam kurabiye. Farklar kucuk tutuldu.
import * as THREE from 'three';
import { birlestir } from './oda.js';
import { govde, surucuEkle } from './rakipler.js';

const KASK = 0xffc928;
function kur(fn, dy, dz = 0) {
  const g = new THREE.Group();
  const ekle = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  fn(ekle, g); surucuEkle(ekle, 'torun', KASK, dy, dz); birlestir(g); return g;
}
// Yandan profil (z, y) -> genisligi w olan yumusak kenarli govde
function profil(l, w, b = 0.1) {
  const s = new THREE.Shape(); l.forEach(([a, y], i) => s[i ? 'lineTo' : 'moveTo'](a, y)); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }).translate(0, 0, -(w / 2 - b)).rotateY(-Math.PI / 2);
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), K = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);

function peynir(e) {
  e(profil([[-1.1, 0.4], [1.15, 0.4], [1.15, 0.5], [-1.1, 1.05]], 1.5), 0xffcf3f);
  for (const [z, y, r] of [[-0.8, 0.72, 0.17], [-0.3, 0.55, 0.11], [0.15, 0.62, 0.12], [-0.45, 0.86, 0.08]]) for (const k of [-1, 1]) e(K(r).scale(0.25, 1, 1), 0xdf9f1c, k * 0.745, y, z);
  for (const [x, z, r] of [[0.4, 0.45, 0.15], [-0.35, 0.75, 0.11], [0.5, -0.75, 0.13]]) e(K(r).scale(1, 0.25, 1), 0xdf9f1c, x, 0.86 - z * 0.245, z).rotation.x = 0.24;
  for (const k of [-1, 1]) { e(K(0.17), 0x7f9c3a, k * 0.45, 0.6, 1.24); e(K(0.07), 0xd8342c, k * 0.45, 0.6, 1.4); } // zeytin farlar
  e(K(0.2), 0xe5392f, 0, 0.62, 1.3); // domates burun
}
function tost(e) {
  e(profil([[-1.05, 0.4], [1.05, 0.4], [1.05, 0.9], [0.9, 1.05], [-0.9, 1.05], [-1.05, 0.9]], 1.5, 0.14), 0xc9d6dd);
  e(B(1.56, 0.16, 2.4), 0x2c2f36, 0, 0.36, 0);
  for (const z of [-0.72, -1.0]) { e(B(1.05, 0.04, 0.2), 0x1c1e22, 0, 1.19, z); e(B(0.9, 0.62, 0.13), 0xb87333, 0, 1.4, z); e(B(0.72, 0.48, 0.14), 0xeec27a, 0, 1.4, z); }
  for (const k of [-1, 1]) { e(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 14).rotateX(Math.PI / 2), 0xfff3a0, k * 0.5, 0.75, 1.2); e(B(0.05, 0.1, 1.5), 0xe5392f, k * 0.76, 0.72, 0); }
  e(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16).rotateX(Math.PI / 2), 0x2c2f36, 0, 0.72, 1.22); e(B(0.05, 0.2, 0.04), 0xffffff, 0, 0.79, 1.29); // ayar dugmesi
  e(B(0.2, 0.12, 0.26), 0x2c2f36, 0.85, 0.95, -0.6);
}
function terlik(e) {
  e(new THREE.CapsuleGeometry(0.72, 1.25, 5, 22).rotateX(Math.PI / 2).scale(1.05, 0.24, 1), 0xd6336c, 0, 0.42, 0);
  e(new THREE.CapsuleGeometry(0.66, 1.25, 5, 22).rotateX(Math.PI / 2).scale(1.05, 0.2, 1), 0xffc2d8, 0, 0.56, 0);
  e(new THREE.SphereGeometry(0.8, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.98, 0.72, 0.8), 0xe64980, 0, 0.5, 0.62);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.17 : 0; e(new THREE.IcosahedronGeometry(0.17, 1), 0xffffff, Math.cos(a) * r, 1.14 + (i % 3) * 0.05, 0.62 + Math.sin(a) * r); } // ponpon
  for (const k of [-1, 1]) e(K(0.12), 0xfff3a0, k * 0.36, 0.66, 1.3);
}
function caydanlik(e) {
  e(K(0.98, 28, 18).scale(0.86, 0.55, 1.08), 0x2a9d8f, 0, 0.72, 0);
  e(new THREE.CylinderGeometry(0.62, 0.72, 0.16, 24), 0xf4f1e6, 0, 0.32, 0);
  e(new THREE.TorusGeometry(0.5, 0.07, 8, 26).rotateX(Math.PI / 2), 0xf4f1e6, 0, 1.18, -0.2);
  const v = l => new THREE.CatmullRomCurve3(l.map(p => new THREE.Vector3(...p)));
  e(new THREE.TubeGeometry(v([[0, 0.6, 0.9], [0, 0.72, 1.25], [0, 1.05, 1.42], [0, 1.25, 1.6]]), 14, 0.15, 10), 0x2a9d8f);
  e(new THREE.TorusGeometry(0.17, 0.045, 6, 14).rotateX(1.0), 0xf4f1e6, 0, 1.24, 1.58);
  e(new THREE.TubeGeometry(v([[0, 1.05, -0.8], [0, 1.4, -1.15], [0, 1.1, -1.5], [0, 0.65, -1.0]]), 18, 0.09, 8), 0xf4f1e6);
  for (const k of [-1, 1]) { for (const [y, z] of [[0.75, 0.35], [0.92, -0.05], [0.62, -0.15], [0.8, -0.5]]) e(K(0.1).scale(0.4, 1, 1), 0xffffff, k * (0.84 - Math.abs(z) * 0.16 - Math.abs(y - 0.72) * 0.25), y, z); e(K(0.13), 0xfff3a0, k * 0.42, 0.7, 0.98); }
}
function efsane(e, g) {
  e(new THREE.CapsuleGeometry(0.52, 1.5, 8, 22).rotateX(Math.PI / 2).scale(1.1, 0.78, 1), 0xf0b323, 0, 0.62, 0);
  e(new THREE.CapsuleGeometry(0.53, 1.5, 8, 22).rotateX(Math.PI / 2).scale(0.3, 0.79, 1), 0xffffff, 0, 0.62, 0);
  e(K(0.34, 16, 10).scale(1, 0.8, 0.6), 0x2c2f36, 0, 0.58, 1.16); // izgara
  e(profil([[-1.15, 0.85], [-0.55, 0.9], [-0.6, 1.35], [-0.8, 1.35]], 0.3, 0.08), 0xf0b323); // sirt yuzgeci
  for (const k of [-1, 1]) {
    e(new THREE.CapsuleGeometry(0.07, 1.1, 4, 10).rotateX(Math.PI / 2), 0xdfe5ea, k * 0.64, 0.46, -0.35); // egzoz
    e(B(0.5, 0.06, 0.1), 0x2c2f36, k * 0.6, 0.38, 0.7); e(B(0.5, 0.06, 0.1), 0x2c2f36, k * 0.6, 0.38, -0.7); e(K(0.13), 0xfff3a0, k * 0.36, 0.72, 1.1);
  }
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#c0261c'; x.font = '900 70px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('74', 64, 69);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, transparent: true });
  const no = (px, py, pz, rx, ry) => { const q = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), m); q.position.set(px, py, pz); q.rotation.set(rx, ry, 0, 'YXZ'); g.add(q); };
  no(0, 1.045, 0.62, -Math.PI / 2, Math.PI); no(0.59, 0.66, 0.15, 0, Math.PI / 2); no(-0.59, 0.66, 0.15, 0, -Math.PI / 2);
}

export const ARABALAR = [
  { ad: 'KIRMIZI ŞİMŞEK', soz: 'İlk göz ağrısı, her işi yapar.', gerek: 0, hiz: 34, ivme: 22, donus: 2.3, turbo: 1, yap: () => govde(0xff3838, 'torun', KASK) },
  { ad: 'PEYNİR', soz: 'Çabuk kalkar. Tekir çok seviyor.', gerek: 5, hiz: 33.7, ivme: 29, donus: 2.3, turbo: 1, yap: () => kur(peynir, 0.05) },
  { ad: 'TOST MAKİNESİ', soz: 'Düz yolda uçar, geç ısınır.', gerek: 12, hiz: 35, ivme: 19, donus: 2.25, turbo: 1, yap: () => kur(tost, 0.18) },
  { ad: 'TERLİK', soz: 'Virajların ustası. Babaanneden ödünç.', gerek: 22, hiz: 34, ivme: 23, donus: 2.6, turbo: 1, yap: () => kur(terlik, -0.12, -0.2) },
  { ad: 'ÇAYDANLIK', soz: 'Kayınca kaynar: hızlanması uzun sürer.', gerek: 35, hiz: 34, ivme: 23, donus: 2.35, turbo: 1.5, yap: () => kur(caydanlik, 0.2) },
  { ad: '1974 EFSANESİ', soz: 'Babaannenin şampiyon arabası.', gerek: 50, hiz: 35, ivme: 26, donus: 2.45, turbo: 1.2, yap: () => kur(efsane, 0) }
];
export const ODUL = [5, 3, 2, 1]; // siraya gore kurabiye
