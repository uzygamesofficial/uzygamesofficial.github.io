// Yoldaki lekeler: sut (Mutfak, Final) ve camur (Bahce). Sadece gorunus; kayma etkisi oyun.js `puddle`.
// Yerel eksen: x = yolun yani (sut sisesine dogru), z = yolun gidisi. Tek parca, tek cizim.
import * as THREE from 'three';

export function lekeModel(tur) {
  const P = [], N = [], C = [], renk = new THREE.Color(), sut = tur === 'sut';
  const ekle = (geo, c, x = 0, y = 0, z = 0, ry = 0) => {
    const g = (geo.index ? geo.toNonIndexed() : geo).rotateY(ry).translate(x, y, z), vc = g.attributes.color; renk.set(c);
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
    if (vc) C.push(...vc.array); else for (let i = 0; i < g.attributes.position.count; i++) C.push(renk.r, renk.g, renk.b);
  };
  // kenari yuvarlak, hafif kabarik leke. profil: [yaricap orani, yukseklik, renk]
  const damla = (yaricap, profil, x = 0, z = 0, y = 0, dilim = 72) => {
    const p = [], c = [], ix = [], k = new THREE.Color();
    for (const [u, h, r] of profil) for (let i = 0; i < dilim; i++) { const a = i / dilim * Math.PI * 2, q = yaricap(a) * u; p.push(Math.cos(a) * q, h, Math.sin(a) * q); k.set(r); c.push(k.r, k.g, k.b); }
    for (let j = 0; j < profil.length - 1; j++) for (let i = 0; i < dilim; i++) { const a = j * dilim + i, b = j * dilim + (i + 1) % dilim; ix.push(a, b, a + dilim, b, b + dilim, a + dilim); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
    ekle(g, 0, x, y, z);
  };
  const tumsek = (a, yer, en) => { let d = Math.atan2(Math.sin(a - yer), Math.cos(a - yer)); return Math.exp(-d * d / (en * en)); };
  if (sut) {
    const kenar = a => 4.7 + 0.35 * Math.sin(a * 3 + 1) + 0.25 * Math.sin(a * 5 + 2) + 3.6 * tumsek(a, 0, 0.24) + 0.8 * tumsek(a, 2.3, 0.22) + 0.7 * tumsek(a, 4.2, 0.2);
    const S = [[0, 0.17, 0xffffff], [0.86, 0.17, 0xffffff], [0.92, 0.16, 0xf4f8ff], [0.965, 0.12, 0xd3e0f2], [1, 0.05, 0xa9bfdd]];
    damla(kenar, S);
    for (const [x, z, r] of [[-5.9, 3.2, 0.6], [-6.4, 1.9, 0.3], [-3.2, -5.6, 0.55], [-1.7, -6.3, 0.28], [2.6, 5.7, 0.5], [3.7, 6.2, 0.25], [2.8, -5.4, 0.36]]) damla(() => r, S.map(([u, h, k]) => [u, h * 0.65, k]), x, z, 0.02, 20);
    // halka halka dalga (sut damlamis gibi) ve yuzen gevrekler
    for (const [r, x, z] of [[1.5, 1.7, -0.6], [0.8, 1.7, -0.6]]) ekle(new THREE.TorusGeometry(r, 0.07, 5, 36).rotateX(Math.PI / 2).scale(1, 0.4, 1), 0xe0e9f6, x, 0.165, z);
    for (const [x, z, k] of [[-2.3, 1.5, 0xe9a23b], [-1.1, 2.7, 0xd9822b], [-2.6, -1.7, 0xe9a23b], [0.4, 3.2, 0xe05a4e], [-0.7, -3, 0xd9822b], [3.6, 1.9, 0xe9a23b]]) ekle(new THREE.TorusGeometry(0.34, 0.15, 8, 16).rotateX(Math.PI / 2).scale(1, 0.7, 1), k, x, 0.2, z);
  } else {
    const kenar = a => 4.9 + 0.4 * Math.sin(a * 3 + 0.5) + 0.3 * Math.sin(a * 5 + 1) + 0.18 * Math.sin(a * 9) + 0.6 * tumsek(a, 1.3, 0.25) + 0.7 * tumsek(a, 4.5, 0.25);
    damla(a => kenar(a) * 1.07, [[0, 0.07, 0x4a2f1b], [0.93, 0.07, 0x4a2f1b], [1, 0.055, 0x6e4a2c]]); // islak kenar
    const S = [[0, 0.13, 0x6b4426], [0.8, 0.13, 0x6b4426], [0.89, 0.18, 0x7a4e2c], [0.95, 0.15, 0x6b4426], [1, 0.07, 0x4a2f1b]];
    damla(kenar, S);
    for (const [x, z, r] of [[-5.9, 2.6, 0.5], [-6.2, -1.5, 0.35], [-3.3, -5.7, 0.55], [3.9, 5.3, 0.5], [2.2, -6.4, 0.32], [5.9, -2.6, 0.4], [-2.7, 6, 0.36]]) damla(() => r, S.map(([u, h, k]) => [u, h * 0.6, k]), x, z, 0.02, 18);
    // teker izleri: bir arabanin iki kivrik olugu, yanlari hafif kabarik
    for (const x0 of [-1.9, 0.5]) {
      const boru = (dx, r, en, boy, k, y) => ekle(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map(z => new THREE.Vector3((x0 + dx + Math.sin(z * 0.5) * 0.7) / en, 0, z))), 30, r, 7).scale(en, boy, 1), k, 0, y, 0);
      boru(0, 0.36, 1, 0.06, 0x3f2714, 0.135); boru(-0.44, 0.13, 1, 0.6, 0x7a4e2c, 0.13); boru(0.44, 0.13, 1, 0.6, 0x7a4e2c, 0.13);
    }
    // gokyuzunu yansitan su birikintileri
    for (const [x, z, a, b, r] of [[2.7, 0.9, 0.95, 1.35, 0.25], [-3.35, 0.3, 0.55, 0.95, -0.2], [-0.95, -2.1, 0.5, 0.8, 0.3]]) { ekle(new THREE.CylinderGeometry(1, 1, 0.03, 24).scale(a * 1.15, 1, b * 1.12), 0x3a2413, x, 0.135, z, r); ekle(new THREE.CylinderGeometry(1, 1, 0.03, 24).scale(a, 1, b), 0x8fc3dd, x, 0.15, z, r); ekle(new THREE.CylinderGeometry(1, 1, 0.02, 14).scale(a * 0.4, 1, b * 0.16), 0xf2fbff, x - a * 0.25, 0.165, z - b * 0.4, r); }
    // cakil ve dusmus yapraklar
    for (const [x, z, r, k] of [[-4.2, 2.3, 0.3, 0xb9b2a4], [-3.8, 2.9, 0.2, 0x9b9488], [4.3, -2, 0.28, 0xa8a195], [2.6, 4, 0.22, 0xb9b2a4]]) ekle(new THREE.SphereGeometry(r, 9, 6).scale(1.2, 0.6, 1), k, x, 0.2, z);
    for (const [x, z, k, r] of [[-1.4, 3.6, 0x6fae3a, 0.6], [4.1, 1.1, 0xe0932f, 2], [-1.6, -3.7, 0x6fae3a, 1.2]]) ekle(new THREE.SphereGeometry(0.5, 10, 5).scale(1, 0.1, 0.45), k, x, 0.2, z, r);
  }
  const g = new THREE.BufferGeometry();
  for (const [ad, d] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(ad, new THREE.Float32BufferAttribute(d, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: sut ? 0.2 : 0.38, transparent: true })); // transparent: birlestir() parlakligi bozmasin
  m.receiveShadow = true; return m;
}
