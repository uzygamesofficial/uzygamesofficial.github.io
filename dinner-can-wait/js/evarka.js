// Evin bahceye bakan arka duvari: ahsap siralari, tas taban, kepenk, fener, sarmasik gul, hortum. Bahce + Final.
// Duvar yuzu z = -313.3 (bahce -z yonunde), x -366..366, y 0..240. kapilar: Final'de bos kalacak x araliklari.
import * as THREE from 'three';
export function evArka(p, scene, kapilar = [], KH = 78) {
  let k = 23; const R = () => (k = (k * 9301 + 49297) % 233280) / 233280, sec = a => a[Math.floor(R() * a.length)];
  const B = (...a) => new THREE.BoxGeometry(...a), Z = -314, bos = (x, y, pay = 6) => !kapilar.some(([a, b]) => y < KH + pay && x > a - pay && x < b + pay);
  // yatay ahsap siralari: iki ton + golge cizgisi
  const serit = (y, h, z, c, d) => { const s = [-366, ...(y - h / 2 < KH ? kapilar.flat() : []), 366]; for (let i = 0; i < s.length; i += 2) p(scene, B(s[i + 1] - s[i], h, d), c, (s[i] + s[i + 1]) / 2, y, z).castShadow = false; };
  for (let i = 0; i < 18; i++) { const y = 34 + i * 16; serit(y, 14.2, Z, i % 2 ? 0xffe9b4 : 0xfff3cf, 3); serit(y - 7.9, 1.6, Z + 0.4, 0xc9a062, 3); }
  // tas taban
  for (let j = 0; j < 2; j++) for (let x = -366 + (j ? 0 : 11); x < 360; x += 22) if (bos(x + 11, 0, 12)) p(scene, B(20.5, 10.5, 5), sec([0xb9aa95, 0xa89984, 0xc7baa6, 0x9d9080]), x + 11, 10 + j * 11.5, Z);
  // kepenkler
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = s * 210 + t * 88; p(scene, B(36, 116, 4), 0x3f8f9b, x, 190, -317); for (let i = 0; i < 9; i++) p(scene, B(28, 6, 2), i % 2 ? 0x357c87 : 0x4ba3b0, x, 144 + i * 11.5, -319.5); }
  // kapinin iki yaninda fener
  for (const s of [-1, 1]) { const x = s * 78; p(scene, B(9, 22, 3), 0x3a3f4a, x, 160, -317); p(scene, B(3, 3, 10), 0x3a3f4a, x, 168, -319); p(scene, new THREE.CylinderGeometry(2, 8, 6, 6), 0x3a3f4a, x, 168, -325); p(scene, B(9, 2, 9), 0x3a3f4a, x, 148, -325); const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 4, 16, 6), new THREE.MeshBasicMaterial({ color: 0xffd76a })); c.position.set(x, 157, -325); scene.add(c); }
  // iki kosede kafes + sarmasik gul
  for (const [x0, w, y1] of [[-346, 34, 232], [349, 30, 214]]) {
    for (const u of [-0.5, 0, 0.5]) if (bos(x0 + u * w, 0)) p(scene, B(2.4, y1 - 20, 2.4), 0xffffff, x0 + u * w, 20 + (y1 - 20) / 2, -318); else p(scene, B(2.4, y1 - KH - 6, 2.4), 0xffffff, x0 + u * w, (y1 + KH + 6) / 2, -318);
    for (let y = 40; y < y1; y += 26) if (bos(x0, y, 14)) p(scene, B(w + 4, 2.4, 2.4), 0xffffff, x0, y, -319.5);
    for (let i = 0; i < 150; i++) { const y = 22 + R() * (y1 - 10), gen = w * (0.55 + 0.35 * Math.sin(y * 0.06 + x0)), x = Math.max(-364, Math.min(364, x0 + (R() - 0.5) * 2 * gen)); if (!bos(x, y, 9)) continue; const m = p(scene, new THREE.IcosahedronGeometry(1, 0).scale(6 + R() * 3, 5 + R() * 3, 2.6), sec([0x3f8f45, 0x56a84f, 0x2f7a3c, 0x6db956]), x, y, -321 - R() * 4); m.rotation.z = R() * 3; }
    for (let i = 0; i < 22; i++) { const y = 40 + R() * (y1 - 40), x = Math.max(-360, Math.min(360, x0 + (R() - 0.5) * w * 1.1)); if (!bos(x, y, 9)) continue; const c = sec([0xf0567f, 0xff8fb0, 0xffffff]); p(scene, new THREE.SphereGeometry(4.6, 9, 7), c, x, y, -327); p(scene, new THREE.SphereGeometry(2, 7, 5), 0xffd76a, x, y, -331); }
  }
  // sari hortum makarasi (kapi ile sag pencere arasi, altta)
  for (const [r, c] of [[17, 0x57b04c], [13, 0x4a9c42], [9, 0x57b04c]]) p(scene, new THREE.TorusGeometry(r, 2.6, 7, 26), c, 112, 84, -320); p(scene, B(10, 10, 9), 0xe5534b, 112, 84, -319); p(scene, new THREE.CylinderGeometry(2.2, 2.2, 42, 8), 0x57b04c, 129, 62, -320);
}
