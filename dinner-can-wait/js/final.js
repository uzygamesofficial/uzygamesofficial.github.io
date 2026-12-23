// Buyuk Final: salon -> mutfak (masanin alti) -> Tekir kapisi -> bahce -> oteki kapi -> mutfak -> salon. Tek dev tur.
import * as THREE from 'three';
import { birlestir } from './oda.js';
import { BAHCE } from './bahce.js';
import { uyariKur } from './uyari.js';

const b = BAHCE.noktalar; // bahcenin ortasi ayni yoldan gecer (7-28. noktalar)
export const KAPI = [[-322, -278], [306, 346]], KAPI_H = 62; // Tekir kapilari: x araligi, yukseklik
export const FINAL = {
  tur: 1, hiz: 1.14, rakip: 1.08, yol: 15, ornek: 2700, sp: 420,
  noktalar: [[25, 500], [10, 590], [-3, 625], [-28, 650], [-80, 657], [-140, 642], [-200, 624], [-250, 608], [-310, 592], [-370, 586], [-440, 587], [-484, 583], [-511, 560], [-520, 520], [-522, 470], [-512, 420], [-465, 402], [-400, 403], [-330, 400], [-270, 402], [-215, 400], [-150, 398], [-100, 375], [-70, 330], [-45, 270], [-12, 215], [0, 160], [0, 80], [0, 0], [0, -80], [-4, -135], [-34, -188], [-90, -215], [-170, -224], [-240, -222], [-285, -243], [-300, -290], [-300, -345], [-298, -400], [-280, -450], ...b.slice(7, 29), [198, -470], [256, -466], [304, -440], [326, -390], [326, -340], [326, -290], [326, -240], [316, -195], [283, -163], [238, -130], [210, -80], [200, 0], [198, 105], [172, 182], [115, 235], [72, 290], [56, 350], [42, 425]]
};
// Koordinatla verilenler, pist kurulunca en yakin yol noktasina cevrilir; B(t) = bahce pistindeki yer
export function finalYerleri(tBul, B) {
  FINAL.hizli = [[8, 598], [-430, 402], [0, -40], B(0.325), B(0.51), B(BAHCE.hizli[3]), [201, -40], [48, 395]].map(q => tBul(...q));
  FINAL.rampa = [[-205, 400], B(0.635), [199, 80]].map(q => tBul(...q));
  FINAL.kutu = [[-95, 655], [-521, 490], [0, 120], B(0.245), B(0.49), B(0.735), [215, -92], [90, 262]].map(q => tBul(...q));
  FINAL.kule = [[-400, 587, 3], [-130, 391, -3], [-120, -220, 3], [...B(0.385), -3], [...B(0.665), 3], [199, 130, 3]].map(([x, z, l]) => [tBul(x, z), l]);
  FINAL.su = tBul(0, 30);
}
export const SUPURGE = { x: 200, z: 25, gez: 36 };

export function finalEngeller({ scene, araclar, ses, bildir }) {
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }), oyuncu = araclar[0];
  const p = (g, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, C = (...a) => new THREE.CylinderGeometry(...a);
  // esikler ve kapi cerceveleri
  const k = new THREE.Group();
  for (const [a, c] of KAPI) {
    const o = (a + c) / 2, w = c - a; p(k, new THREE.BoxGeometry(w, 0.4, 34), 0xb98047, o, -0.2, -309);
    for (const z of [-297, -318]) { for (const s of [-1, 1]) p(k, new THREE.BoxGeometry(5, KAPI_H + 4, 5), 0xe08a3c, o + s * (w / 2 + 2), KAPI_H / 2, z); p(k, new THREE.BoxGeometry(w + 9, 5, 5), 0xe08a3c, o, KAPI_H + 2, z);
      for (const s of [-1, 1]) p(k, new THREE.ConeGeometry(6, 11, 4), 0xe08a3c, o + s * (w / 2 - 6), KAPI_H + 10, z); } // kedi kulaklari
    p(k, new THREE.BoxGeometry(w - 4, 2, 34), 0xffe2b8, o, KAPI_H - 7, -334).rotation.x = 0.35; // kalkik kapak
  }
  birlestir(k); scene.add(k);
  // robot supurge
  const g = new THREE.Group(), R = 11; p(g, C(R, R, 4.2, 40), 0x2f343d, 0, 2.6, 0); p(g, C(R * 0.94, R, 0.8, 40), 0xe9edf0, 0, 5, 0); p(g, C(3, 3, 1.4, 20), 0x2f343d, 0, 5.8, -3); p(g, C(1.1, 1.1, 0.5, 14), 0x4be08a, 0, 5.6, 5);
  for (const s of [-1, 1]) { p(g, new THREE.SphereGeometry(1.7, 12, 10), 0xffffff, s * 3.4, 6.6, 6.5); p(g, new THREE.SphereGeometry(0.8, 8, 6), 0x111111, s * 3.4, 7, 7.8); }
  birlestir(g); const firca = [-1, 1].map(s => { const f = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = p(f, new THREE.BoxGeometry(5, 0.25, 0.5), 0xf2c230, 0, 0, 0); m.rotation.y = i * 1.047; } f.position.set(s * 8, 0.5, 8); g.add(f); return f; }); scene.add(g);
  let zaman = 0; const yer = (t = zaman) => SUPURGE.x + Math.sin(t * 1.05) * SUPURGE.gez;
  const uyari = uyariKur({ scene, x: SUPURGE.x, z: SUPURGE.z, h: 0, alanZ: 0, boy: 24, lambaZ: -20 }), yolda = t => Math.abs(yer(t) - SUPURGE.x) < R + 3;
  return {
    adim(dt) {
      zaman += dt; const x = yer();
      for (const q of araclar) {
        q.sup = (q.sup || 0) - dt; if (q.sup > 0 || q.y > 5) continue;
        const dx = q.x - x, dz = q.z - SUPURGE.z, d = Math.hypot(dx, dz) || 1; if (d > R + 1.2) continue;
        q.sup = 1.4;
        if (q === oyuncu) { q.vx = dx / d * 14; q.vz = dz / d * 14 - 0; q.boostTimer = 0; ses('vur'); bildir('SÜPÜRGE!'); } else q.speed *= 0.4;
      }
    },
    ciz() { uyari.ciz(yolda(zaman), yolda(zaman + 0.45) || yolda(zaman + 0.9), zaman); g.position.set(yer(), 0, SUPURGE.z); g.rotation.y = Math.cos(zaman * 1.05) > 0 ? Math.PI / 2 : -Math.PI / 2; firca.forEach((f, i) => { f.rotation.y = zaman * (i ? 9 : -9); }); }
  };
}
