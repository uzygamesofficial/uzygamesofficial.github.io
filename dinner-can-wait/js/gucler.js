// Surpriz kutulari ve gucler: terlik (one ya da arkaya atilir), muz (hedefin onune duser), cay (turbo), kapak (kalkan)
import * as THREE from 'three';
import { birlestir } from './oda.js';

export const GUC = {
  terlik: { ad: 'TERLİK', ikon: '<svg viewBox="0 0 64 64" width="46" height="46"><g transform="rotate(35 32 32)"><rect x="19" y="4" width="26" height="56" rx="13" fill="#f7a1c4"/><path d="M17 30Q32 8 47 30L45 36Q32 22 19 36Z" fill="#d6336c"/><circle cx="32" cy="21" r="6" fill="#fff"/></g></svg>' },
  muz: { ad: 'MUZ', ikon: '<span style="font-size:40px">🍌</span>' },
  cay: { ad: 'TURBO', ikon: '<svg viewBox="0 0 64 64" width="46" height="46"><path d="M20 8H44Q38 26 42 38Q46 52 32 53Q18 52 22 38Q26 26 20 8Z" fill="#fff" opacity=".75"/><path d="M22.5 16H41.500Q38 27 41 38Q44 50 32 50Q20 50 23 38Q26 27 22.500 16Z" fill="#c0391b"/><ellipse cx="32" cy="56" rx="20" ry="4" fill="#fff"/></svg>' },
  kapak: { ad: 'KAPAK', ikon: '<svg viewBox="0 0 64 64" width="46" height="46"><path d="M8 44Q10 18 32 18Q54 18 56 44Z" fill="#cfd8de"/><rect x="4" y="43" width="56" height="7" rx="3" fill="#94a3ad"/><circle cx="32" cy="14" r="6" fill="#333"/></svg>' },
  oklava: { ad: 'OKLAVA', ikon: '<svg viewBox="0 0 64 64" width="46" height="46"><g transform="rotate(-40 32 32)"><rect x="1" y="27" width="62" height="10" rx="5" fill="#a8622c"/><rect x="11" y="21" width="42" height="22" rx="7" fill="#dda15e"/><rect x="15" y="24" width="34" height="5" rx="2.5" fill="#f0c48a"/></g></svg>' },
  corba: { ad: 'ÇORBA', ikon: '<svg viewBox="0 0 64 64" width="46" height="46"><path d="M8 30H56Q56 56 32 56Q8 56 8 30Z" fill="#e8eef2"/><ellipse cx="32" cy="30" rx="24" ry="8" fill="#f0932f"/><circle cx="25" cy="30" r="3" fill="#e2502c"/><path d="M36 31L42 28" stroke="#3f8f45" stroke-width="3" stroke-linecap="round"/><path d="M24 17Q30 11 24 5M38 17Q44 11 38 5" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>' }
};

export function gucKur({ scene, yol, uzunluk, araclar, rakip, oyuncuYol, sira, ses, bildir, kutuT = [0.075, 0.25, 0.49, 0.65] }) {
  const N = yol.length, oyuncu = araclar[0], TUR = 3;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
  const nokta = (s, l) => {
    const f = ((s / uzunluk * N) % N + N) % N, i = Math.floor(f), t = f - i, a = yol[i], b = yol[(i + 1) % N];
    return { x: a.pos.x + (b.pos.x - a.pos.x) * t + a.norm.x * l, z: a.pos.z + (b.pos.z - a.pos.z) * t + a.norm.z * l, h: Math.atan2(a.tan.x, a.tan.z) };
  };
  const sOf = q => q === oyuncu ? oyuncuYol() : q.s;
  const lOf = q => { if (q !== oyuncu) return q.l; const a = yol[q.sampleIdx]; return (q.x - a.pos.x) * a.norm.x + (q.z - a.pos.z) * a.norm.z; };

  // --- modeller
  const kc = document.createElement('canvas'); kc.width = kc.height = 128; const kx = kc.getContext('2d');
  kx.fillStyle = '#ff5fa2'; kx.fillRect(0, 0, 128, 128); kx.fillStyle = '#ffd93d'; kx.fillRect(52, 0, 24, 128); kx.fillRect(0, 52, 128, 24);
  kx.fillStyle = '#fff'; kx.beginPath(); kx.arc(64, 64, 40, 0, 7); kx.fill(); kx.fillStyle = '#7a2fc0'; kx.font = '900 66px system-ui'; kx.textAlign = 'center'; kx.textBaseline = 'middle'; kx.fillText('?', 64, 69);
  const kt = new THREE.CanvasTexture(kc); kt.colorSpace = THREE.SRGBColorSpace;
  const kutuGeo = new THREE.BoxGeometry(1.7, 1.7, 1.7), kutuMat = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.4, emissiveMap: kt, emissive: 0x555555 });
  const kutular = [];
  for (const t of kutuT) for (const l of [-3.7, 0, 3.7]) {
    const m = new THREE.Mesh(kutuGeo, kutuMat), p = nokta(t * uzunluk, l); m.castShadow = true; scene.add(m); kutular.push({ m, x: p.x, z: p.z, yok: 0 });
  }
  // Muz kabugu: 4 sarkan dilim (disi sari, ici krem, ucu kahverengi) + sap
  function muzModel() {
    const g = new THREE.Group(), NU = 14, NV = 6, P = [], C = [], renk = new THREE.Color();
    const sari = new THREE.Color(0xffd21f), koyuS = new THREE.Color(0xe8a90c), kah = new THREE.Color(0x5b3a1a), krem = new THREE.Color(0xfff3c4), krem2 = new THREE.Color(0xf3dc92);
    for (let d = 0; d < 4; d++) {
      const aci = d * Math.PI / 2 + 0.4 + [0, 0.18, -0.12, 0.1][d], boy = [1, 0.88, 1.06, 0.93][d];
      const orta = new THREE.CatmullRomCurve3([[0.13, 1.22], [0.36, 1.08], [0.66, 0.68], [1.0, 0.2], [1.36, 0.09], [1.62, 0.24]].map(([q, y]) => new THREE.Vector3(q * (q > 0.4 ? boy : 1), y, 0)));
      const nokta3 = (u, v, ic) => {
        const m = orta.getPoint(u), t = orta.getTangent(u), en = (0.17 + 0.27 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)) * Math.pow(1 - Math.pow(u, 3.2), 0.8) + 0.03;
        const nx = -t.y, ny = t.x, k = (ic ? -0.07 : 0) - v * v * en * 0.42, q = m.x + (nx > 0 || ny > 0 ? nx : -nx) * k, y = Math.max(ic ? 0.03 : 0.02, m.y + (nx > 0 || ny > 0 ? ny : -ny) * k), z = v * en;
        return [q * Math.cos(aci) - z * Math.sin(aci), y, q * Math.sin(aci) + z * Math.cos(aci)];
      };
      const boya = (u, v, ic) => { if (ic) renk.copy(krem).lerp(krem2, Math.abs(v) * 0.7); else renk.copy(sari).lerp(koyuS, Math.pow(Math.abs(v), 3) * 0.8); if (u > 0.86) renk.lerp(kah, Math.min(1, (u - 0.86) / 0.1)); if (!ic && Math.sin(u * 37 + d * 5) * Math.sin(v * 9 + d) > 0.8) renk.lerp(kah, 0.45); return [renk.r, renk.g, renk.b]; };
      for (const ic of [false, true]) for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV * 2 - 1, v1 = (j + 1) / NV * 2 - 1, dort = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
        for (const w of ic ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { P.push(...nokta3(...dort[w], ic)); C.push(...boya(...dort[w], ic)); }
      }
    }
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    { // komsu yuzeylerin normallerini ortala: puruzsuz gorunsun (dis ve ic kabuk ayri)
      const n = geo.attributes.normal, top = new Map(), kat = NU * NV * 6, ad = i => Math.floor(i / kat) + ':' + P.slice(i * 3, i * 3 + 3).map(q => q.toFixed(4)).join();
      const adlar = Array.from({ length: n.count }, (_, i) => ad(i));
      adlar.forEach((k, i) => { const v = top.get(k) || new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); top.set(k, v); });
      for (const v of top.values()) v.normalize(); adlar.forEach((k, i) => { const v = top.get(k); n.setXYZ(i, v.x, v.y, v.z); });
    }
    const kabuk = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide })); kabuk.castShadow = true; g.add(kabuk);
    const ek = (geo2, c, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo2, M(c)); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; g.add(m); };
    ek(new THREE.SphereGeometry(0.27, 14, 10), 0xffd21f, 0, 1.1, 0); ek(new THREE.CylinderGeometry(0.1, 0.2, 0.34, 10), 0xe2c22a, 0.02, 1.38, 0, -0.12); ek(new THREE.CylinderGeometry(0.1, 0.09, 0.26, 9), 0xa8a03a, 0.08, 1.63, 0, -0.35); ek(new THREE.CylinderGeometry(0.115, 0.1, 0.08, 9), 0x5b3a1a, 0.14, 1.78, 0, -0.35);
    return g;
  }
  function terlikModel() {
    const g = new THREE.Group(), ek = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    ek(new THREE.CapsuleGeometry(0.5, 1.2, 4, 14).rotateX(Math.PI / 2).scale(1, 0.28, 1), 0xf7a1c4, 0, 0, 0);
    ek(new THREE.CylinderGeometry(0.56, 0.56, 0.75, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), 0xd6336c, 0, 0, 0.4);
    ek(new THREE.IcosahedronGeometry(0.24, 1), 0xffffff, 0, 0.58, 0.4); birlestir(g); return g;
  }
  // Oklava: yolun enine durur, x ekseninde yuvarlanir
  function oklavaModel() {
    const g = new THREE.Group(), ek = (geo, c, x, y = 0, z = 0) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
    const C = (r, u, ek2 = 0) => new THREE.CylinderGeometry(r, r + ek2, u, 18).rotateZ(Math.PI / 2);
    ek(C(0.6, 3.2), 0xdda15e, 0); for (const y of [-1, 1]) { ek(C(0.5, 0.2), 0xc98a48, y * 1.68); ek(new THREE.CapsuleGeometry(0.25, 0.7, 5, 12).rotateZ(Math.PI / 2), 0xa8622c, y * 2.2); }
    for (let i = 0; i < 5; i++) { const a = i * 1.257; ek(new THREE.BoxGeometry(1.1 + i % 3 * 0.5, 0.05, 0.09).rotateX(-a), 0xb06f34, (i % 3 - 1) * 0.6, Math.cos(a) * 0.59, -Math.sin(a) * 0.59); } // damarlar: dondugu gorunsun
    birlestir(g); return g;
  }
  // Mercimek corbasi birikintisi: parlak yuzey, devrik kase, kasik, damlalar ve buhar (kase sadece sus, carpmaz)
  function corbaModel() {
    const g = new THREE.Group(), leke = (r, c, y) => { const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = r * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5) + 0.05 * Math.cos(a * 2)); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const m = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), M(c, { roughness: 0.18 })); m.position.y = y; m.receiveShadow = true; g.add(m); };
    leke(2.5, 0xc9631a, 0.08); leke(2.15, 0xf0932f, 0.1);
    const ek = (geo, c, x, z, ry = 0) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, 0.13, z); m.rotation.y = ry; g.add(m); };
    for (const [x, z, r] of [[0.7, -0.6, 0.5], [-0.5, -1.2, 1.7], [-1.2, 0.3, 1]]) ek(new THREE.BoxGeometry(0.36, 0.04, 0.12), 0x3f8f45, x, z, r);
    for (const [x, z, w, r] of [[-0.7, -0.5, 1.1, 0.5], [0.5, -1.35, 0.8, -0.3], [1.3, 0.1, 0.6, 1.2]]) ek(new THREE.SphereGeometry(0.5, 10, 6).scale(w, 0.03, 0.16), 0xffe0a0, x, z, r); // parlama
    for (const [x, z, r] of [[-2.9, -0.8, 0.26], [-2.6, 1.3, 0.17], [2.8, -1.1, 0.24], [1.6, -2.7, 0.19], [-1.2, -2.8, 0.22]]) ek(new THREE.CylinderGeometry(r, r, 0.05, 12), 0xf0932f, x, z);
    const kase = new THREE.Group(), don = (n, k) => { const m = new THREE.Mesh(new THREE.LatheGeometry(n.map(q => new THREE.Vector2(...q)), 24), M(k)); m.castShadow = true; kase.add(m); };
    don([[0, -0.72], [0.5, -0.72], [0.5, -0.6], [0.88, -0.3], [1.12, 0.3], [1.18, 0.52], [1.08, 0.52], [1.0, 0.25], [0.7, -0.35], [0, -0.5]], 0xf6f1e6); don([[1.05, 0.08], [1.16, 0.12], [1.21, 0.34], [1.13, 0.36]], 0x3b78c9);
    const dip = new THREE.Mesh(new THREE.CircleGeometry(0.86, 20).rotateX(-Math.PI / 2), M(0xe08a24)); dip.position.y = -0.05; kase.add(dip);
    kase.position.set(0.35, 0.98, 1.5); kase.rotation.set(-1.05, 0, -0.18); g.add(kase);
    const kasik = new THREE.Group(), kp = (geo, x) => { const m = new THREE.Mesh(geo, M(0xc4ced6)); m.position.x = x; m.castShadow = true; kasik.add(m); }; kp(new THREE.BoxGeometry(1.7, 0.09, 0.16), 0); kp(new THREE.SphereGeometry(0.42, 14, 8).scale(1.3, 0.28, 0.85), 1.2); kasik.position.set(-1.9, 0.2, 1); kasik.rotation.y = 0.5; g.add(kasik);
    birlestir(g);
    g.userData.buhar = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); g.add(m); return m; });
    return g;
  }
  const havuz = (n, f) => Array.from({ length: n }, () => { const m = f(); m.visible = false; scene.add(m); return { m, var: false, degen: new Set() }; }), oklavalar = havuz(3, oklavaModel), corbalar = havuz(6, corbaModel);
  const CORBA_SN = 9;
  const muzlar = Array.from({ length: 10 }, () => { const m = muzModel(); m.visible = false; scene.add(m); return { m, var: false }; });
  const terlikler = Array.from({ length: 4 }, () => { const m = terlikModel(); m.visible = false; scene.add(m); return { m, var: false }; });
  const kapakM = new THREE.MeshStandardMaterial({ color: 0xd8e4ea, metalness: 0.3, roughness: 0.15, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
  const kapaklar = araclar.map(() => {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(1.95, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), kapakM));
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), M(0x222222)); k.position.y = 2.1; g.add(k);
    const c = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.09, 6, 30).rotateX(Math.PI / 2), M(0x9fb0ba)); g.add(c); g.visible = false; scene.add(g); return g;
  });

  const sec2 = a => a[Math.floor(Math.random() * a.length)];
  let terlikAra = 0; // oyuncuya ust uste terlik gelmesin
  function vur(q, neden) {
    if (q.bagisik > 0) return false;
    if (q.kalkan > 0) { q.kalkan = 0; q.bagisik = 0.8; if (yakin(q)) ses('tin'); if (q === oyuncu) bildir('KAPAK KORUDU!'); return false; }
    q.don = 0.8; q.bagisik = 2.6; q.boost = 0; if (q === oyuncu) { q.boostTimer = 0; q.drifting = false; q.driftTime = q.driftCharge = 0; }
    if (yakin(q)) ses('vur');
    if (q === oyuncu) bildir({ muz: 'MUZA BASTIN!', oklava: 'OKLAVA ÇARPTI!' }[neden] || 'TERLİK YEDİN!'); else rakip.soyle(q, q.carp[Math.floor(Math.random() * q.carp.length)], true);
    return true;
  }
  const yakin = q => Math.hypot(q.x - oyuncu.x, q.z - oyuncu.z) < 45;
  function hedefBul(q) { let en = null, d = 55; const s = sOf(q); for (const w of araclar) { if (w === q || w.bitis) continue; const f = sOf(w) - s; if (f > 1 && f < d) { d = f; en = w; } } return en; }
  // Atilan her sey icin tek kural: onde biri varsa ona, yoksa arkadakilerden rastgele birine
  function arkaBul(q) { const s = sOf(q), a = araclar.filter(w => w !== q && !w.bitis && s - sOf(w) > 1 && s - sOf(w) < 90); return a[Math.floor(Math.random() * a.length)] || null; }
  const yonu = q => !hedefBul(q) && araclar.some(w => w !== q && sOf(w) < sOf(q) - 1) ? -1 : 1;
  function cek(q) {
    const n = sira(q), a = n === 1 ? ['muz', 'corba', 'corba', 'kapak', 'kapak', 'cay'] : n === araclar.length ? ['cay', 'cay', 'cay', 'terlik', 'terlik', 'oklava', 'kapak'] : ['terlik', 'terlik', 'muz', 'cay', 'kapak', 'oklava', 'corba'];
    return a[Math.floor(Math.random() * a.length)];
  }
  const onunde = q => { const f = (sOf(oyuncu) - sOf(q)) * yonu(q); return f > 0 && f < 60; }; // atilan oklava oyuncuya gelebilir mi
  function kullan(q) {
    const g = q.guc; if (!g || q.don > 0) return false; q.guc = null;
    if (g === 'cay') { if (q === oyuncu) q.boostTimer = Math.max(q.boostTimer, 1.7); else q.boost = 1.4; if (yakin(q)) ses('cay'); }
    else if (g === 'kapak') { q.kalkan = 7; if (yakin(q)) ses('tin'); }
    else if (g === 'muz') {
      const b = muzlar.find(w => !w.var) || muzlar.reduce((a, w) => w.yas > a.yas ? w : a), h = q === oyuncu ? hedefBul(q) || arkaBul(q) : null; // rakipler muzu arkalarina birakir
      const p = h ? nokta(sOf(h) + (h.speed || 0) * 0.75 + 5, lOf(h)) : nokta(sOf(q) - 2.6, lOf(q)); // hedefin biraz onune duser
      Object.assign(b, { var: true, x: p.x, z: p.z, yas: 0, sahip: q, hedef: h, bas: h ? { x: q.x, z: q.z } : null, ucus: h ? 0.7 : 0 }); b.m.position.set(h ? q.x : p.x, 0.02, h ? q.z : p.z); b.m.rotation.set(0, Math.random() * 6, 0); b.m.visible = true; if (yakin(q)) ses('at');
    } else if (g === 'corba') { // hep arkaya dokulur
      const b = corbalar.find(w => !w.var) || corbalar.reduce((a, w) => w.yas > a.yas ? w : a), p = nokta(sOf(q) - 4, lOf(q));
      Object.assign(b, { var: true, x: p.x, z: p.z, yas: 0, sahip: q }); b.degen.clear(); b.m.position.set(p.x, 0, p.z); b.m.rotation.y = p.h + Math.random() * 0.8 - 0.4; b.m.visible = true; if (yakin(q)) ses('sut');
      if (q !== oyuncu) rakip.soyle(q, q.tip === 'nine' ? 'Çorba soğumasın!' : q.tip === 'kedi' ? 'Miyav! (şlap)' : 'Eyvah, çorbam!', true);
    } else if (g === 'oklava') { // onde kim varsa hepsine carpar
      const b = oklavalar.find(w => !w.var); if (!b) { q.guc = g; return false; }
      const yon = yonu(q), h = yon < 0 ? arkaBul(q) : hedefBul(q); Object.assign(b, { var: true, yon, s: sOf(q) + 2.4 * yon, l: lOf(q), yas: 0, sahip: q, hedef: h }); b.degen.clear(); b.m.visible = true; if (yakin(q)) ses('at');
      if (q !== oyuncu) { if (onunde(q)) { terlikAra = 9; bildir('OKLAVA GELİYOR!'); } rakip.soyle(q, q.tip === 'nine' ? 'Oklavam nerede? Al!' : q.tip === 'kedi' ? 'Miyav! (oklava)' : 'Yol açın, oklava!', true); }
    } else {
      const b = terlikler.find(w => !w.var); if (!b) { q.guc = g; return false; }
      const yon = yonu(q), h = yon < 0 ? arkaBul(q) : hedefBul(q); Object.assign(b, { var: true, yon, s: sOf(q) + 1.8 * yon, l: lOf(q), yas: 0, sahip: q, hedef: h }); b.m.visible = true; if (yakin(q)) ses('at');
      if (h === oyuncu) { terlikAra = 9; bildir('TERLİK GELİYOR!'); }
      if (q !== oyuncu) rakip.soyle(q, q.tip === 'nine' ? 'Terliği yersin!' : q.tip === 'kedi' ? 'Miyav! (terlik)' : 'Al sana terlik!', true);
    }
    return true;
  }
  function sifirla() {
    for (const q of araclar) { q.guc = null; q.kalkan = 0; q.bagisik = 0; q.don = 0; q.dusun = 0; }
    for (const b of [...muzlar, ...terlikler, ...oklavalar, ...corbalar]) { b.var = false; b.m.visible = false; } for (const k of kutular) k.yok = 0; terlikAra = 6;
  }
  function adim(dt) {
    terlikAra -= dt;
    for (const k of kutular) {
      if (k.yok > 0) { k.yok -= dt; continue; }
      for (const q of araclar) if (q.y < 1.4 && Math.hypot(q.x - k.x, q.z - k.z) < 1.75) { k.yok = 3; if (!q.guc && !q.bitis) { q.guc = cek(q); q.dusun = 0.8 + Math.random() * 2.5; if (q === oyuncu) ses('kutu'); } break; }
    }
    for (const q of araclar) {
      q.bagisik -= dt; q.kalkan -= dt;
      if (q === oyuncu || !q.guc || (q.dusun -= dt) > 0) continue;
      // rakip ne zaman kullanir
      if (q.guc === 'terlik') { const h = hedefBul(q) || arkaBul(q); if (h && (h !== oyuncu || (terlikAra <= 0 && oyuncu.bagisik <= 0))) kullan(q); else q.dusun = 0.4; }
      else if (q.guc === 'oklava') { if ((hedefBul(q) || arkaBul(q)) && (!onunde(q) || (terlikAra <= 0 && oyuncu.bagisik <= 0))) kullan(q); else q.dusun = 0.4; }
      else if (q.guc === 'muz' || q.guc === 'corba') { if (araclar.some(w => { const f = sOf(q) - sOf(w); return f > 3 && f < 16; })) kullan(q); else q.dusun = 0.4; }
      else kullan(q);
    }
    for (const b of muzlar) {
      if (!b.var) continue; b.yas += dt;
      if (b.ucus) { // havada: yay cizip yola iner
        const kalan = Math.max(0, b.ucus - b.yas), hp = nokta(sOf(b.hedef) + (b.hedef.speed || 0) * kalan + 3.5, lOf(b.hedef) + (b.hedef.lv || 0) * (kalan + 0.1)); b.x = hp.x; b.z = hp.z; // hedefi izler
        const t = Math.min(1, b.yas / b.ucus), y = Math.sin(t * Math.PI) * 5; b.m.position.set(b.bas.x + (b.x - b.bas.x) * t, 0.02 + y, b.bas.z + (b.z - b.bas.z) * t); b.m.rotation.set(t * Math.PI * 4, b.m.rotation.y, 0);
        if (t < 1) continue; b.ucus = 0; b.m.rotation.x = 0;
      }
      for (const q of araclar) if (!(q === b.sahip && b.yas < 3) && q.y < 0.6 && Math.hypot(q.x - b.x, q.z - b.z) < 1.35) { if (vur(q, 'muz') && b.sahip === oyuncu && q !== oyuncu) bildir(q.ad + ' MUZA BASTI!'); b.var = b.m.visible = false; break; }
    }
    for (const b of terlikler) {
      if (!b.var) continue; b.yas += dt; b.s += (b.yon < 0 ? -20 : 58) * dt; // arkadakiler zaten uzerine geliyor
      if (b.hedef) b.l += (lOf(b.hedef) - b.l) * (1 - Math.exp(-5 * dt));
      for (const q of araclar) if (q !== b.sahip && Math.abs(sOf(q) - b.s) < 1.7 && Math.abs(lOf(q) - b.l) < 1.6 && q.y < 2) { if (vur(q, 'terlik') && b.sahip === oyuncu) bildir(q.ad + ' TERLİĞİ YEDİ!'); b.var = b.m.visible = false; break; }
      if (b.yas > 2.6) b.var = b.m.visible = false;
    }
    for (const b of oklavalar) {
      if (!b.var) continue; b.yas += dt; b.s += (b.yon < 0 ? -20 : 60) * dt;
      if (b.hedef && !b.degen.has(b.hedef)) b.l += THREE.MathUtils.clamp(lOf(b.hedef) - b.l, -3 * dt, 3 * dt); // hafifce hedefe kayar, kacilabilir
      b.l = THREE.MathUtils.clamp(b.l, -4.6, 4.6);
      for (const q of araclar) if (q !== b.sahip && !b.degen.has(q) && Math.abs(sOf(q) - b.s) < 1.6 && Math.abs(lOf(q) - b.l) < 2.9 && q.y < 1.3) { b.degen.add(q); if (vur(q, 'oklava') && b.sahip === oyuncu) bildir(q.ad + ' OKLAVAYI YEDİ!'); }
      if (b.yas > 3) b.var = b.m.visible = false;
    }
    for (const b of corbalar) {
      if (!b.var) continue; b.yas += dt; if (b.yas > CORBA_SN) { b.var = b.m.visible = false; continue; }
      for (const q of araclar) if (!(q === b.sahip && b.yas < 2) && !b.degen.has(q) && q.y < 0.3 && Math.hypot(q.x - b.x, q.z - b.z) < 2.8) {
        b.degen.add(q); if (q.bagisik > 0) continue;
        if (q.kalkan > 0) { q.kalkan = 0; if (yakin(q)) ses('tin'); if (q === oyuncu) bildir('KAPAK KORUDU!'); continue; }
        const yon = Math.random() < 0.5 ? -1 : 1; if (yakin(q)) ses('sut'); q.sut = 1.1;
        if (q === oyuncu) { const n = yol[q.sampleIdx].norm; q.sutYon = yon; q.vx = q.vx * 0.8 + n.x * 6 * yon; q.vz = q.vz * 0.8 + n.z * 6 * yon; q.boostTimer = 0; bildir('ÇORBAYA BASTIN!'); }
        else { q.speed *= 0.72; q.lv += 6 * yon; if (b.sahip === oyuncu) bildir(q.ad + ' ÇORBADA KAYDI!'); rakip.soyle(q, sec2(q.carp), true); }
      }
    }
  }
  function ciz(zaman, kamera) {
    for (const [i, k] of kutular.entries()) { k.m.visible = k.yok <= 0; k.m.position.set(k.x, 1.35 + Math.sin(zaman * 2.5 + i) * 0.18, k.z); k.m.rotation.set(0.35, zaman * 1.4 + i, 0); k.m.scale.setScalar(THREE.MathUtils.clamp((Math.hypot(k.x - kamera.x, k.z - kamera.z) - 4) / 4, 0.001, 1)); } // kameranin dibinde ekrani kapatmasin
    for (const b of terlikler) if (b.var) { const p = nokta(b.s, b.l); b.m.position.set(p.x, 1 + Math.sin(Math.min(1, b.yas * 1.5) * Math.PI) * 1.2, p.z); b.m.rotation.set(b.yas * 14, p.h + (b.yon < 0 ? Math.PI : 0), 0, 'YXZ'); }
    for (const b of oklavalar) if (b.var) { const p = nokta(b.s, b.l); b.m.position.set(p.x, 0.62, p.z); b.m.rotation.set(b.yas * b.yon * 26, p.h, 0, 'YXZ'); }
    for (const b of corbalar) if (b.var) {
      b.m.scale.setScalar(Math.max(0.01, Math.min(1, 0.25 + b.yas * 3, (CORBA_SN - b.yas) * 1.5)));
      b.m.userData.buhar.forEach((m, i) => { const u = (zaman * 0.45 + i / 3) % 1; m.position.set((i - 1) * 0.8 + Math.sin(zaman * 2 + i * 2) * 0.2, 0.4 + u * 2.4, -0.4 + i * 0.3); m.scale.set(0.7 + u, 1 + u * 1.4, 0.7 + u); m.material.opacity = Math.sin(u * Math.PI) * 0.18; });
    }
    araclar.forEach((q, i) => { const g = kapaklar[i]; g.visible = q.kalkan > 0 && (q.kalkan > 1.5 || Math.sin(zaman * 25) > 0); g.position.set(q.x, q.y + 0.25, q.z); });
  }
  sifirla();
  return { adim, ciz, kullan, yonu, sifirla, vur, muzlar, terlikler, oklavalar, corbalar };
}
