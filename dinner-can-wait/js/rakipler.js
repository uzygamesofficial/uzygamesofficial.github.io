// Rakipler: babaanne, dede, Tekir. Yolu izleyen basit surucu + kisilik + laf atma.
import { C } from './dil.js';
import * as THREE from 'three';
import { birlestir } from './oda.js';

// Ustu acik oyuncak araba govdesi ve surucusu (tek parcada birlesir). Yuzu +Z.
export function govde(renk, tip, kask) {
  const g = new THREE.Group();
  const ekle = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const s = new THREE.Shape();
  [[-1.0, 0.38], [1.0, 0.38], [1.08, 0.58], [0.85, 0.72], [0.3, 0.8], [0.2, 0.62], [-0.55, 0.62], [-0.62, 0.92], [-0.9, 0.86], [-1.08, 0.6]].forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.16, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.16, bevelSegments: 3 });
  ekle(geo.translate(0, 0, -0.58).rotateY(-Math.PI / 2), renk);
  ekle(new THREE.BoxGeometry(0.3, 0.05, 0.62), 0xffffff, 0, 0.9, 0.6).rotation.x = 0.16; // serit
  ekle(new THREE.BoxGeometry(1.5, 0.16, 0.2), 0xd9dde2, 0, 0.36, 1.18); ekle(new THREE.BoxGeometry(1.5, 0.16, 0.2), 0xd9dde2, 0, 0.36, -1.2); // tampon
  ekle(new THREE.BoxGeometry(1.1, 0.34, 0.05), 0xbfe9f7, 0, 1.08, 0.3).rotation.x = -0.35; // cam
  for (const k of [-0.5, 0.5]) { ekle(new THREE.SphereGeometry(0.17, 10, 8), 0xfff3a0, k, 0.62, 1.16); ekle(new THREE.BoxGeometry(0.26, 0.13, 0.06), 0xff5a4a, k, 0.66, -1.22); }
  surucuEkle(ekle, tip, kask);
  birlestir(g);
  return g;
}
// Surucu: govdeye oturan kucuk figur
export function surucuEkle(ekle, tip, kask, dy = 0, dz = 0) {
  const ten = tip === 'kedi' ? 0xe8a04c : 0xf3c9a0, y = 1.42 + dy, z = -0.2 + dz;
  ekle(new THREE.CylinderGeometry(0.26, 0.34, 0.5, 12), tip === 'nine' ? 0xb86ac0 : tip === 'dede' ? 0x8a6a4a : tip === 'kedi' ? ten : 0x4fc3f7, 0, 0.92 + dy, z);
  ekle(new THREE.SphereGeometry(0.42, 18, 14), ten, 0, y, z);
  ekle(new THREE.SphereGeometry(0.47, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), kask, 0, y + 0.05, z);
  ekle(new THREE.TorusGeometry(0.46, 0.05, 6, 20, Math.PI).rotateY(Math.PI / 2), 0xffffff, 0, y + 0.06, z);
  for (const k of [-1, 1]) {
    ekle(new THREE.SphereGeometry(0.055, 8, 6), 0x222222, k * 0.16, y - 0.02, z + 0.4);
    if (tip === 'nine') ekle(new THREE.TorusGeometry(0.12, 0.022, 6, 14), 0x333333, k * 0.16, y - 0.02, z + 0.43);
    if (tip === 'kedi') ekle(new THREE.ConeGeometry(0.17, 0.36, 4), ten, k * 0.27, y + 0.55, z).rotation.z = -k * 0.3;
    if (tip === 'dede') ekle(new THREE.SphereGeometry(0.14, 8, 6), 0xf2f2f2, k * 0.42, y - 0.1, z - 0.05);
  }
  if (tip === 'nine') { ekle(new THREE.SphereGeometry(0.24, 12, 9), 0xe9e9ee, 0, y - 0.12, z - 0.45); // topuz + atki
    ekle(new THREE.BoxGeometry(0.22, 0.05, 1.0), 0xffc928, 0.15, y - 0.34, z - 0.75).rotation.x = 0.2; }
  if (tip === 'dede') ekle(new THREE.CapsuleGeometry(0.07, 0.3, 3, 8).rotateZ(Math.PI / 2), 0xf2f2f2, 0, y - 0.16, z + 0.4);
  if (tip === 'kedi') { const c = new THREE.CatmullRomCurve3([[0, 0.8, -0.6], [0, 1.1, -1.1], [0.1, 1.6, -1.35], [0.3, 1.9, -1.2]].map(p => new THREE.Vector3(...p))); ekle(new THREE.TubeGeometry(c, 14, 0.09, 7), ten); }
}

const KISILER = [
  { ad: 'BABAANNE', tip: 'nine', renk: 0x8e44ad, kask: 0xd8342c, hiz: 32.2, cizgi: -1.2, salla: 0.5,
    gecer: ['Çekil evladım!', 'Çorba ocakta, acelem var!'], gecilir: ['Bak sen toruna!', 'Yavaş, terlersin!'], carp: ['Ay, aman!', 'Gözlüğüm!'] },
  { ad: 'DEDE', tip: 'dede', renk: 0x2e9e5b, kask: 0x3f9a5a, hiz: 31, cizgi: 1.4, salla: 0.4,
    gecer: ['Bu sefer birinciyim!', 'Eski toprağız!'], gecilir: ['Yine mi ikinciyim?', 'Belim tutuldu!'], carp: ['Dikkat evladım!', 'Hoppala!'] },
  { ad: 'TEKİR', tip: 'kedi', renk: 0x2f7fe0, kask: 0x3b7fd0, hiz: 30, cizgi: 0, salla: 2.4,
    gecer: ['Miyav!', 'Mırrr...'], gecilir: ['Tısss!', 'Mama molası!'], carp: ['Miyaaav!', 'Pati attın!'] }
];

const balonlar = {};
function balon(metin, ad) {
  metin = C(metin); const k = (ad ? 'a' : 'b') + metin;
  if (balonlar[k]) return balonlar[k];
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = `900 ${ad ? 34 : 44}px system-ui, sans-serif`;
  x.font = font; const w = Math.ceil(x.measureText(metin).width) + 48, h = ad ? 54 : 92;
  c.width = w; c.height = h; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = ad ? 'rgba(20,20,30,0.55)' : '#fff'; x.beginPath(); x.roundRect(2, 2, w - 4, (ad ? h : h - 20) - 4, 24); x.fill();
  if (!ad) { x.beginPath(); x.moveTo(w / 2 - 14, h - 24); x.lineTo(w / 2, h - 2); x.lineTo(w / 2 + 14, h - 24); x.fill(); }
  x.fillStyle = ad ? '#fff' : '#333'; x.fillText(metin, w / 2, ad ? h / 2 + 1 : (h - 20) / 2 + 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (balonlar[k] = { t, w, h });
}

export function rakipleriKur({ scene, yol, uzunluk, seritler, rampalar, carpmaSesi, TUR = 3, hizK = 1 }) {
  const N = yol.length, ds = uzunluk / N;
  const egri = yol.map((a, i) => { const b = yol[(i + 5) % N]; return (b.tan.x * a.norm.x + b.tan.z * a.norm.z) / (5 * ds); }); // + : norm yonune viraj
  const teker = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 14).rotateZ(Math.PI / 2), tekerM = new THREE.MeshStandardMaterial({ color: 0x1f1f1f, roughness: 0.8 });
  const liste = KISILER.map((k, no) => {
    const g = new THREE.Group(), ic = new THREE.Group(); g.add(ic); ic.add(govde(k.renk, k.tip, k.kask));
    const tk = [[-0.85, 0.7], [0.85, 0.7], [-0.85, -0.7], [0.85, -0.7]].map(([x, z]) => { const m = new THREE.Mesh(teker, tekerM); m.position.set(x, 0.35, z); m.castShadow = true; ic.add(m); return m; });
    const etiket = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); g.add(etiket); scene.add(g);
    return { ...k, no, g, ic, tk, etiket, s: 0, l: 0, lv: 0, speed: 0, y: 0, vy: 0, x: 0, z: 0, vx: 0, vz: 0, h: 0, boost: 0, don: 0, faz: no * 2.1, bitis: 0, sozT: 0, bekle: 0, onde: true };
  });
  const sec = a => a[Math.floor(Math.random() * a.length)];
  function goster(r, metin, ad) {
    const b = balon(metin, ad); r.etiket.material.map = b.t; r.etiket.material.needsUpdate = true;
    const o = ad ? 0.0095 : 0.0165; r.etW = b.w * o; r.etH = b.h * o; r.etiket.position.y = ad ? 2.7 : 3.1;
  }
  function soyle(r, metin, hemen) { if (r.bekle > 0 && !hemen) return; goster(r, metin, false); r.sozT = 1.8; r.bekle = 4; }
  function yerlestir(r) {
    const f = ((r.s / ds) % N + N) % N, i = Math.floor(f), t = f - i, a = yol[i], b = yol[(i + 1) % N];
    const nx = a.norm.x + (b.norm.x - a.norm.x) * t, nz = a.norm.z + (b.norm.z - a.norm.z) * t;
    r.x = a.pos.x + (b.pos.x - a.pos.x) * t + nx * r.l; r.z = a.pos.z + (b.pos.z - a.pos.z) * t + nz * r.l;
    const tx = a.tan.x + (b.tan.x - a.tan.x) * t, tz = a.tan.z + (b.tan.z - a.tan.z) * t;
    r.vx = tx * r.speed + nx * r.lv; r.vz = tz * r.speed + nz * r.lv; r.i = i;
    r.h = Math.atan2(tx * Math.max(r.speed, 6) + nx * r.lv, tz * Math.max(r.speed, 6) + nz * r.lv);
  }
  function sifirla() {
    [[12.5, 2.6], [8.5, -2.6], [4.5, 2.6]].forEach(([s, l], k) => {
      const r = liste[k]; Object.assign(r, { s, l, lv: 0, speed: 0, y: 0, vy: 0, boost: 0, don: 0, bitis: 0, sozT: 0, bekle: 5, onde: true });
      goster(r, r.ad, true); yerlestir(r);
    });
  }
  // oyuncu: { x,y,z,vx,vz,speed,boostTimer }, mesafe = oyuncunun toplam yolu
  let zorluk = 0.94, yakala = 0.08;
  function adim(dt, o, mesafe, sure, yavasla) {
    for (const r of liste) {
      const k = egri[r.i], ileri = egri[(r.i + 8) % N];
      // hedef hiz: kisilik + viraj + yarisi cekismeli tutan kucuk ayar
      let hedef = r.hiz * hizK * zorluk, fark = r.s - mesafe;
      if (fark > 10) hedef *= 1 - Math.min(0.24 + r.no * 0.03, (fark - 10) * 0.006); else if (fark < -6) hedef *= 1 + Math.min(yakala, (-6 - fark) * 0.006); // geride kalan kovalar
      if (r.tip === 'dede' && fark > 0 && liste.every(q => q === r || q.s < r.s)) hedef *= 0.95; // dede yine ikinci
      hedef = Math.min(hedef, Math.sqrt(84 / Math.max(0.001, Math.abs(ileri))));
      if (r.boost > 0) { r.boost -= dt; hedef = Math.max(hedef, 40 * hizK); } // serit hep hizlandirir
      if (r.don > 0) { r.don -= dt; hedef = 12; }
      if (r.bitis || yavasla) hedef = Math.min(hedef, 22);
      // serit secimi: virajda ice, ondekinin yanindan
      let hl = r.cizgi + Math.sin(sure * 0.7 + r.faz) * r.salla + THREE.MathUtils.clamp(ileri * 60, -2.4, 2.4);
      const engel = (es, el, ev) => { const d = es - r.s; if (d > 0 && d < 9 && Math.abs(el - r.l) < 2.3) { hl = el + (el > 0 ? -2.8 : 2.8); if (d < 3.2) hedef = Math.min(hedef, ev); } };
      for (const q of liste) if (q !== r) engel(q.s, q.l, q.speed);
      const a = yol[r.i]; engel(mesafe, (o.x - a.pos.x) * a.norm.x + (o.z - a.pos.z) * a.norm.z, Math.max(10, o.speed));
      hl = THREE.MathUtils.clamp(hl, -4.9, 4.9);
      r.lv += (THREE.MathUtils.clamp((hl - r.l) * 2.2, -7, 7) - r.lv) * (1 - Math.exp(-5 * dt));
      r.speed += THREE.MathUtils.clamp(hedef - r.speed, -26 * dt, (r.boost > 0 ? 30 : 19) * dt);
      r.s += r.speed * dt / (1 - THREE.MathUtils.clamp(k * r.l, -0.4, 0.4)); // icten giden az yol yapar
      r.l = THREE.MathUtils.clamp(r.l + r.lv * dt, -6.2, 6.2);
      for (const p of seritler) if (r.y < 0.1 && Math.hypot(r.x - p.pos.x, r.z - p.pos.z) < 3) r.boost = 0.5;
      for (const p of rampalar) if (r.y < 0.1 && r.speed > 14 && Math.hypot(r.x - p.pos.x, r.z - p.pos.z) < 2.8) r.vy = 8.5 + r.speed * 0.12;
      if (r.y > 0 || r.vy > 0) { r.vy -= 34 * dt; r.y += r.vy * dt; if (r.y <= 0) r.y = r.vy = 0; }
      if (!r.bitis && r.s >= TUR * uzunluk) r.bitis = sure;
      yerlestir(r);
      // laf atma: gecis oldu mu
      r.bekle -= dt;
      const f2 = r.s - mesafe;
      if (r.onde && f2 < -3) { r.onde = false; soyle(r, sec(r.gecilir)); } else if (!r.onde && f2 > 3) { r.onde = true; soyle(r, sec(r.gecer)); }
      if (r.sozT > 0 && (r.sozT -= dt) <= 0) goster(r, r.ad, true);
    }
    // rakip - rakip
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const a = liste[i], b = liste[j], d = Math.abs(a.s - b.s), e = b.l - a.l;
      if (d < 2.5 && Math.abs(e) < 1.9) { const it = (1.9 - Math.abs(e)) * 6 * dt * (e >= 0 ? 1 : -1); a.l -= it; b.l += it; }
    }
    // oyuncu - rakip
    let darbe = 0;
    for (const r of liste) {
      let nx = o.x - r.x, nz = o.z - r.z; const d = Math.hypot(nx, nz) || 1;
      if (d > 2.1 || Math.abs(o.y - r.y) > 1.3) continue;
      nx /= d; nz /= d; const ic = 2.1 - d, a = yol[r.i];
      o.x += nx * ic * 0.55; o.z += nz * ic * 0.55;
      r.l -= (nx * a.norm.x + nz * a.norm.z) * ic * 0.45; r.s -= (nx * a.tan.x + nz * a.tan.z) * ic * 0.45;
      const rv = (o.vx - r.vx) * nx + (o.vz - r.vz) * nz;
      if (rv < 0) {
        o.vx -= nx * rv * 0.6; o.vz -= nz * rv * 0.6;
        r.speed = Math.max(4, r.speed + (nx * a.tan.x + nz * a.tan.z) * rv * 0.5); r.lv += (nx * a.norm.x + nz * a.norm.z) * rv * 0.7;
        darbe = Math.max(darbe, -rv);
        if (rv < -4) { carpmaSesi(); if (o.boostTimer > 0 && r.don <= 0) r.don = 0.8; if (rv < -6) soyle(r, sec(r.carp)); }
      }
    }
    return darbe;
  }
  function ciz(dt, gorunur, kamera) {
    for (const r of liste) {
      // Balon kameraya yakinsa kuculur, cok yakinsa kaybolur: ekrani kapatmaz
      const uz = Math.hypot(r.x - kamera.x, r.z - kamera.z), k = Math.min(1, uz / 17);
      r.etiket.scale.set(r.etW * k, r.etH * k, 1);
      r.etiket.material.opacity = THREE.MathUtils.clamp((uz - 6) / 3, 0, 1);
      r.g.visible = gorunur;
      r.g.position.set(r.x, r.y, r.z); r.ic.rotation.y = r.h + (r.don > 0 ? (0.8 - r.don) / 0.8 * Math.PI * 2 : 0) + (r.sut > 0 ? Math.sin(r.sut * 13) * 0.5 * Math.min(1, r.sut) : 0);
      r.ic.rotation.z = THREE.MathUtils.clamp(egri[r.i || 0] * r.speed * 0.08, -0.14, 0.14);
      for (const t of r.tk) t.rotation.x += r.speed * dt * 2.8;
    }
  }
  sifirla();
  return { liste, soyle, sifirla, adim, ciz, zorlukKur(z, y = 0.08) { zorluk = z; yakala = y; } };
}
