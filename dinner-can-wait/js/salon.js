// 2. pist: babaannenin salonu. Ev koordinatlari (x, z); zemin y=0 kabul edilir.
import { C } from './dil.js';
import { tozModel } from './esya.js';
import { uyariKur } from './uyari.js';
import * as THREE from 'three';
import { birlestir } from './oda.js';

export const SALON = {
  tur: 2, hiz: 1.12, rakip: 1.1, yol: 15, ornek: 900,
  // uzun hali -> somine onu -> Tekir -> kanepe alti -> sehpa alti -> sallanan koltuk -> uzun hali
  noktalar: [[0, 600], [0, 520], [-4, 455], [-45, 412], [-120, 400], [-215, 400], [-270, 402], [-330, 400], [-400, 403], [-465, 402], [-512, 420], [-522, 470], [-520, 520], [-511, 560], [-484, 583], [-440, 587], [-370, 586], [-310, 592], [-250, 608], [-200, 624], [-140, 642], [-80, 657], [-28, 650], [-3, 625]],
  hizli: [0.035, 0.225, 0.43, 0.66, 0.77], rampa: [0.275, 0.885], kutu: [0.065, 0.2, 0.49, 0.72], kule: [[0.11, -3.4], [0.31, 3], [0.4, -3.2], [0.57, 2.5], [0.7, -3]], yumak: 0.858
};
// Hali ustunde lastik tutar, parkede kayar
export const halida = (x, z) => (Math.abs(x) < 54 && z > 440 && z < 860) || ((x + 360) / 199) ** 2 + ((z - 580) / 142) ** 2 < 1;

export function salonYolDokusu() { // yere yapistirilmis renkli bant: ortasi saydam, zemin gorunur
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d');
  for (const u of [2, 112]) { x.fillStyle = '#2f7fd6'; x.fillRect(u, 0, 14, 256); x.fillStyle = 'rgba(255,255,255,0.28)'; for (let i = 0; i < 90; i++) x.fillRect(u + Math.random() * 13, Math.random() * 256, 1, 9); x.fillStyle = '#fff'; for (let y = 0; y < 256; y += 64) x.fillRect(u, y, 14, 3); }
  x.fillStyle = '#ffd93d'; for (let y = 10; y < 256; y += 64) x.fillRect(60, y, 8, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; return t;
}

// Korkuluk: harf kupleri, domino taslari, renkli kitaplar
export function salonKorkuluk(scene, spots, BL) {
  const o = new THREE.Object3D(), col = new THREE.Color(), HARF = C('NİNE74');
  const harfler = [...new Set(HARF)].map(h => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#f3dcae'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(5, 5, 54, 54); x.fillStyle = '#3a2a1c'; x.font = '900 40px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(h, 32, 35);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return [h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 })];
  });
  const dc = document.createElement('canvas'); dc.width = 128; dc.height = 64; const dx = dc.getContext('2d'); dx.fillStyle = '#fffaf0'; dx.fillRect(0, 0, 128, 64); dx.fillStyle = '#222'; dx.fillRect(62, 8, 4, 48); for (const [a, b] of [[16, 16], [32, 32], [48, 48], [80, 16], [112, 16], [80, 48], [112, 48], [96, 32]]) { dx.beginPath(); dx.arc(a, b, 6, 0, 7); dx.fill(); }
  const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace; const domM = new THREE.MeshStandardMaterial({ map: dt, roughness: 0.3 });
  const kitap = new THREE.MeshStandardMaterial({ roughness: 0.7 });
  const grup = new Map(), koy = (k, q, i) => { if (!grup.has(k)) grup.set(k, []); grup.get(k).push([q, i]); };
  spots.forEach((q, i) => { const b = Math.floor(i / 18) % 3; koy(b === 0 ? HARF[i % HARF.length] : b === 1 ? 'domino' : 'kitap', q, i); });
  for (const [k, l] of grup) {
    const harf = harfler.find(q => q[0] === k), geo = harf ? new THREE.BoxGeometry(1.7, 1.7, 1.7) : k === 'domino' ? new THREE.BoxGeometry(0.7, 1.5, BL - 0.2) : new THREE.BoxGeometry(1.5, 1.1, BL - 0.06), y = harf ? 0.85 : k === 'domino' ? 0.75 : 0.55;
    const m = new THREE.InstancedMesh(geo, harf ? harf[1] : k === 'domino' ? domM : kitap, l.length);
    l.forEach(([q, i], j) => { o.position.set(q.x, y, q.z); o.rotation.y = q.h + (harf ? Math.sin(i * 12.9) * 0.25 : 0); o.updateMatrix(); m.setMatrixAt(j, o.matrix); if (k === 'kitap') m.setColorAt(j, col.setHex([0xa8545c, 0x5f8f86, 0xf2c66a, 0x4b6b8a, 0x8a63b0][Math.floor(i / 2) % 5])); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  }
}

// Yumak: koyu cekirdek ustune farkli yonlere sarilmis yan yana ip kusaklari (her tel ayri halka)
function yumakSar(g, c, tohum) {
  const M = q => new THREE.MeshStandardMaterial({ color: q, roughness: 1 }); // yumak
  let k = 17 + tohum * 31; const R = () => (k = (k * 9301 + 49297) % 233280) / 233280, Z = new THREE.Vector3(0, 0, 1);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.86, 14, 10), M(new THREE.Color(c).multiplyScalar(0.45).getHex())));
  const yonler = [[1, 0.2, 0.1], [0.1, 1, 0.3], [0.2, -0.3, 1], [1, 1, 0.2], [-1, 0.6, 0.8], [0.5, -1, 0.7], [0.9, 0.3, -1]];
  yonler.forEach((y, b) => {
    const e = new THREE.Vector3(...y).normalize(), cap = 1.9 + b * 0.028, tel = b < 3 ? 9 : 6;
    for (let j = 0; j < tel; j++) {
      const u = (j - (tel - 1) / 2) * 0.27 + (R() - 0.5) * 0.05, r = Math.sqrt(Math.max(0.2, cap * cap - u * u)), n = e.clone().add(new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(0.07)).normalize();
      const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.145, 4, 22), M(new THREE.Color(c).multiplyScalar(0.74 + b * 0.035 + R() * 0.14).getHex()));
      h.quaternion.setFromUnitVectors(Z, n); h.position.copy(e).multiplyScalar(u); g.add(h);
    }
  });
}
// Hareketli engeller: Tekir'in kuyrugu, yuvarlanan yumaklar; kanepe altinda toz ve corap
export function salonEngeller({ scene, yol, araclar, koltuk, ses, bildir }) {
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 }), N = yol.length, oyuncu = araclar[0];
  // kuyruk: tek parca, kivrilan tup. Kedinin arkasindan cikar, minderden (z=418) yola sarkar, ucu gec gelir.
  const HK = 34, DIL = 12, BOY = 42, EGIL = 0.4, omurga = Array.from({ length: HK + 1 }, () => new THREE.Vector3());
  const kalin = u => (3.7 - u * 1.1) * (u > 0.93 ? Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2)) : 1);
  function omurgaKur() {
    const f = zaman * 1.15, sal = Math.tanh(1.8 * Math.sin(f)) * 0.95; let x = -325, z = 440;
    for (let i = 0; i <= HK; i++) {
      const u = i / HK, w = Math.max(0, (u - EGIL) / (1 - EGIL)), a = sal * 1.35 * Math.min(1, w * 1.7) + Math.sin(f * 2 - w * 3) * 0.55 * w;
      const in_ = Math.min(1, Math.max(0, (u - 0.34) / 0.22)), e = in_ * in_ * (3 - 2 * in_);
      omurga[i].set(x, 14.5 * (1 - e) + (3.2 + 2.6 * w * w * w * w) * e, z);
      const yatay = BOY / HK * (1 - 0.35 * Math.sin(Math.PI * in_)); x += Math.sin(a) * yatay; z -= Math.cos(a) * yatay;
    }
  }
  const kg = new THREE.BufferGeometry(), kp = new Float32Array((HK + 1) * DIL * 3), kn = new Float32Array(kp.length), kc = [], ki = [], renk = new THREE.Color();
  for (let i = 0; i <= HK; i++) for (let j = 0; j < DIL; j++) {
    renk.setHex(i > HK * 0.86 || i % 6 > 3 ? 0x5d5348 : 0x8f8374); kc.push(renk.r, renk.g, renk.b);
    if (i < HK) { const a = i * DIL + j, b = i * DIL + (j + 1) % DIL; ki.push(a, b, a + DIL, b, b + DIL, a + DIL); }
  }
  kg.setAttribute('position', new THREE.BufferAttribute(kp, 3)); kg.setAttribute('normal', new THREE.BufferAttribute(kn, 3)); kg.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3)); kg.setIndex(ki);
  const kuyruk = new THREE.Mesh(kg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); kuyruk.castShadow = true; kuyruk.frustumCulled = false; scene.add(kuyruk);
  const vt = new THREE.Vector3(), vy = new THREE.Vector3(), vu = new THREE.Vector3(), DIK = new THREE.Vector3(0, 1, 0);
  function kuyrukCiz() {
    for (let i = 0; i <= HK; i++) {
      const c = omurga[i], r = kalin(i / HK); vt.subVectors(omurga[Math.min(HK, i + 1)], omurga[Math.max(0, i - 1)]).normalize(); vy.crossVectors(DIK, vt).normalize(); vu.crossVectors(vt, vy);
      for (let j = 0; j < DIL; j++) { const a = j / DIL * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), k = (i * DIL + j) * 3; for (const [d, e] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const n = vy[e] * C + vu[e] * S; kn[k + d] = n; kp[k + d] = c[e] + n * r; } }
    }
    kg.attributes.position.needsUpdate = kg.attributes.normal.needsUpdate = true;
  }
  // yumaklar: YAN = merkezin yol ortasindan en fazla uzakligi (blok merkezi 9.1, blok yarisi, yumak yaricapi 2.1)
  const YAN = SALON.yol * 0.5 + 1.6 - 0.75 - 2.15;
  function duvar(b) { // vurulan yumak bloklardan seker
    let en = 1e9, k = b.i; for (let j = -8; j <= 8; j++) { const m = (b.i + j + N) % N, p = yol[m].pos, u = (b.x - p.x) ** 2 + (b.z - p.z) ** 2; if (u < en) { en = u; k = m; } }
    b.i = k; const p = yol[k], l = (b.x - p.pos.x) * p.norm.x + (b.z - p.pos.z) * p.norm.z; if (Math.abs(l) <= YAN) return;
    const s = Math.sign(l), t = Math.abs(l) - YAN; b.x -= p.norm.x * s * t; b.z -= p.norm.z * s * t;
    const v = (b.vx * p.norm.x + b.vz * p.norm.z) * s; if (v > 0) { b.vx -= p.norm.x * s * v * 1.5; b.vz -= p.norm.z * s * v * 1.5; }
  }
  const yumaklar = [-0.014, 0, 0.014].map((d, i) => {
    const q = yol[Math.round((SALON.yumak + d) * N)], g = new THREE.Group(), c = [0xe5647a, 0x4aa3a0, 0xf2c230][i];
    yumakSar(g, c, i);
    g.traverse(m => { m.castShadow = true; }); birlestir(g); scene.add(g);
    return { g, q, i0: Math.round((SALON.yumak + d) * N) % N, i: 0, faz: i * 2.1, x: 0, z: 0, y: 2.1, vx: 0, vz: 0, vy: 0, uc: 0 };
  });
  // kanepe alti
  { const s = new THREE.Group(); let k = 9; const R = () => (k = (k * 9301 + 49297) % 233280) / 233280;
    let tozNo = 0;
    for (const [x, z] of [[-537, 500], [-500, 520], [-540, 545], [-505, 480], [-538, 590], [-545, 640]]) { const m = tozModel(tozNo++); m.position.set(x + 2.3, 0, z + 2.3); m.rotation.y = R() * 6; m.scale.setScalar(0.85 + R() * 0.3); s.add(m); }
    const c = (geo, r, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, M(r)); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; s.add(m); };
    c(new THREE.CapsuleGeometry(2.6, 11, 4, 12).rotateX(Math.PI / 2).scale(1, 0.6, 1), 0xd8453c, -528, 1.6, 620, 0.4); c(new THREE.CapsuleGeometry(2.6, 6, 4, 12).rotateZ(Math.PI / 2).scale(1, 0.6, 1), 0xffffff, -524, 1.6, 629, 0.4); // kayip corap
    c(new THREE.CylinderGeometry(2.4, 2.4, 0.4, 20), 0xffcc33, -505, 0.4, 610); birlestir(s); scene.add(s); }
  let zaman = 0; omurgaKur();
  // sallanan koltuk: ayaklar arasindaki cubuk one sallaninca yola iner
  const KOL = 91.3, sallan = (t = zaman) => Math.sin(t * 1.7) * 0.33, sx = Math.sin(-1.877), sz = Math.cos(-1.877); // KOL = cubugun donme noktasina uzakligi (ev.js ile ayni)
  // uyari: cubugun indigi yerde cizgili alan, cubugun golgesi, yolun iki yaninda lamba (yesil / yanip sonen sari = inecek / kirmizi = indi)
  const inik = t => 95 - KOL * Math.cos(0.38 - sallan(t)) - 1.5 <= 2.6, uyari = uyariKur({ scene, x: -200, z: 624, h: -1.877, alanZ: 6.6, boy: 8.4, lambaZ: 14 }), golge = uyari.yer(2.6, 0.1, { color: 0x000000 });
  function uyariCiz() {
    const f = 0.38 - sallan(), h = 95 - KOL * Math.cos(f); uyari.ciz(inik(zaman), inik(zaman + 0.45) || inik(zaman + 0.9), zaman);
    golge.position.z = KOL * Math.sin(f); golge.material.opacity = Math.max(0, 0.6 - h * 0.035); golge.visible = golge.position.z < 22;
  }
  return {
    adim(dt) {
      zaman += dt;
      const f = 0.38 - sallan(), alt = 95 - KOL * Math.cos(f) - 1.5, bz = KOL * Math.sin(f);
      for (const q of araclar) {
        q.kol = (q.kol || 0) - dt; if (q.kol > 0 || alt > q.y + 2.6) continue;
        const dx = q.x + 200, dz = q.z - 624;
        if (Math.abs(dx * sx + dz * sz - bz) > 2.2 || Math.abs(dx * sz - dz * sx) > 26) continue;
        q.kol = 1.2; if (q === oyuncu) { q.vx *= 0.35; q.vz *= 0.35; q.boostTimer = 0; ses('vur'); bildir('KOLTUK SALLANDI!'); } else q.speed *= 0.4;
      }
      omurgaKur();
      for (const q of araclar) {
        q.kuy = (q.kuy || 0) - dt;
        if (q.kuy > 0 || q.y > 4 || Math.abs(q.x + 325) > 60 || Math.abs(q.z - 440) > 70) continue;
        for (let i = 18; i <= HK; i += 2) { if (Math.hypot(q.x - omurga[i].x, q.z - omurga[i].z) < 3.5) { q.kuy = 3; if (!(q.kalkan > 0)) { q.don = 0.8; q.bagisik = Math.max(q.bagisik || 0, 1.5); if (q === oyuncu) q.boostTimer = 0; } if (q === oyuncu) { ses('vur'); bildir(q.kalkan > 0 ? 'KAPAK KORUDU!' : 'TEKİR KUYRUK ATTI!'); } break; } }
      }
      for (const b of yumaklar) {
        // vurulan yumak da kati: tekrar carpinca yine itilir. Yola ancak yakinda araba yokken doner.
        if (b.uc > 0) {
          b.uc -= dt; b.vy -= 34 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
          if (b.y < 2.1) { b.y = 2.1; b.vy = b.vy < -4 ? -b.vy * 0.45 : 0; }
          if (b.y < 2.2) { const k = Math.exp(-0.9 * dt); b.vx *= k; b.vz *= k; }
          if (b.uc <= 0 && araclar.some(q => Math.hypot(q.x - b.q.pos.x, q.z - b.q.pos.z) < 45)) b.uc = 0.2;
        }
        if (b.uc <= 0) { const l = Math.sin(zaman * 0.9 + b.faz) * YAN; b.x = b.q.pos.x + b.q.norm.x * l; b.z = b.q.pos.z + b.q.norm.z * l; b.y = 2.1; b.l = l; b.i = b.i0; b.vx = b.vz = b.vy = 0; }
        else if (b.uc <= 1.5) continue; // gorunmuyor
        for (const q of araclar) {
          let nx = b.x - q.x, nz = b.z - q.z; const d = Math.hypot(nx, nz) || 1;
          if (d > 3.2 || b.y - q.y > 3.4 || q.y - b.y > 2) continue;
          nx /= d; nz /= d; b.x = q.x + nx * 3.2; b.z = q.z + nz * 3.2;
          const ilk = b.uc <= 0, v = (q.vx - b.vx) * nx + (q.vz - b.vz) * nz;
          if (ilk) b.uc = 5;
          if (v > 0) { b.vx += nx * v * 1.25; b.vz += nz * v * 1.25; }
          if (ilk) { // yolun kenarina dogru kacar
            const yan = ((b.x - b.q.pos.x) * b.q.norm.x + (b.z - b.q.pos.z) * b.q.norm.z) >= 0 ? 9 : -9;
            b.vx += b.q.norm.x * yan; b.vz += b.q.norm.z * yan; b.vy = 13;
            if (q === oyuncu) { q.vx *= 0.6; q.vz *= 0.6; q.boostTimer = 0; ses('kutu'); bildir('YUMAK!'); } else q.speed *= 0.65;
          } else if (v > 4) {
            b.vy = Math.max(b.vy, 6); const k = 1 - Math.min(0.12, v * 0.004);
            if (q === oyuncu) { q.vx *= k; q.vz *= k; ses('kutu'); } else q.speed *= k;
          }
        }
        if (b.uc > 0) duvar(b);
      }
    },
    ciz() { if (koltuk) koltuk.rotation.x = sallan(); uyariCiz(); kuyrukCiz(); for (const b of yumaklar) { b.g.position.set(b.x, b.y, b.z); if (b.uc > 0) { b.g.rotation.x += 0.15; b.g.rotation.z += 0.1; } else { b.g.rotation.set(0, 0, 0); b.g.rotateOnWorldAxis(new THREE.Vector3(b.q.tan.x, 0, b.q.tan.z), b.l / 2.1); } b.g.visible = b.uc <= 0 || b.uc > 1.5; } }
  };
}
