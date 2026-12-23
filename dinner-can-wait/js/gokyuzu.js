// Gece gogu: renk gecisli kubbe, yildizlar, ay dede. Kamerayi izler, her seyin arkasinda cizilir (5 cizim, sadece gece).
import * as THREE from 'three';
export function gokyuzuKur(scene) {
  const g = new THREE.Group(), R = 60; g.visible = false; scene.add(g);
  const izle = (m, sira, kare) => { m.renderOrder = -10 + sira; m.frustumCulled = false; m.matrixAutoUpdate = false; m.updateMatrix(); const M0 = m.matrix.clone(), T = new THREE.Matrix4();
    m.onBeforeRender = (r, s, kam) => { m.matrixWorld.multiplyMatrices(T.makeTranslation(kam.matrixWorld.elements[12], kam.matrixWorld.elements[13], kam.matrixWorld.elements[14]), M0); if (kare) kare(m, performance.now() / 1000); }; g.add(m); return m; };
  const ek = { fog: false, depthWrite: false, depthTest: false }, EK = { ...ek, blending: THREE.AdditiveBlending }; // saydam sirasina girmez, evler ustune cizilir
  // kubbe: ufukta morumsu, tepede koyu lacivert
  const geo = new THREE.SphereGeometry(R, 32, 40), p = geo.attributes.position, c = [], k = new THREE.Color(), D = [[-1, 0x1d2556], [-0.02, 0x2a2f68], [0.03, 0x5b4a8c], [0.14, 0x3a3a80], [0.35, 0x1d2459], [1, 0x0a0e30]].map(([h, r]) => [h, new THREE.Color(r)]);
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / R; let j = 1; while (j < D.length - 1 && h > D[j][0]) j++; const [a, A] = D[j - 1], [b, B] = D[j]; k.lerpColors(A, B, Math.min(1, Math.max(0, (h - a) / (b - a)))); c.push(k.r, k.g, k.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  izle(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, ...ek })), 0);
  // yildizlar: iki boy, hafif goz kirpar
  let s = 9; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const yon = (az, yuk) => new THREE.Vector3(Math.sin(az) * Math.cos(yuk), Math.sin(yuk), -Math.cos(az) * Math.cos(yuk)); // az 0 = evden bahceye (-z)
  const AY = [1.02, 0.32];
  const yuvar = document.createElement('canvas'); yuvar.width = yuvar.height = 32; { const x = yuvar.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#ccc'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); }
  const nok = new THREE.CanvasTexture(yuvar);
  for (const [n, boy, hiz] of [[520, 4, 0.9], [110, 8, 1.7]]) {
    const v = [], r = []; while (v.length < n * 3) { const az = rnd() * 6.283, yuk = 0.05 + rnd() ** 1.3 * 1.4; if (Math.hypot(az - AY[0], yuk - AY[1]) < 0.16) continue; const q = yon(az, yuk).multiplyScalar(R * 0.95); v.push(q.x, q.y, q.z); k.set([0xffffff, 0xfff1c4, 0xcfe0ff][Math.floor(rnd() * 3)]).multiplyScalar(0.5 + rnd() * 0.5); r.push(k.r, k.g, k.b); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(r, 3));
    izle(new THREE.Points(b, new THREE.PointsMaterial({ size: boy * dpr, sizeAttenuation: false, vertexColors: true, map: nok, ...EK })), 1, (m, t) => { m.material.color.setScalar(0.82 + 0.18 * Math.sin(t * hiz)); });
  }
  // ay dede: arkada hale, onde gulen dolunay (mutfak camindaki gibi)
  const tuval = ciz => { const c = document.createElement('canvas'); c.width = c.height = 256; ciz(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const koy = (geo, mat, uz, sira) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(mat)); m.position.copy(yon(...AY).multiplyScalar(uz)); m.lookAt(0, 0, 0); izle(m, sira); };
  koy(new THREE.PlaneGeometry(R * 0.55, R * 0.55), { map: tuval(x => { const h = x.createRadialGradient(128, 128, 30, 128, 128, 128); h.addColorStop(0, '#6b5f50'); h.addColorStop(0.35, '#332d3a'); h.addColorStop(1, '#000'); x.fillStyle = h; x.fillRect(0, 0, 256, 256); }), ...EK }, R * 0.9, 2);
  koy(new THREE.CircleGeometry(R * 0.08, 40), { map: tuval(x => {
    const daire = (a, b, q, r) => { x.fillStyle = r; x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); };
    x.fillStyle = '#f3d98c'; x.fillRect(0, 0, 256, 256); daire(108, 112, 138, '#fff0bd');
    for (const [a, b, q] of [[52, 66, 18], [200, 54, 14], [214, 176, 20], [166, 226, 11], [70, 206, 13]]) daire(a, b, q, '#e6cb80');
    x.strokeStyle = '#7a5a30'; x.lineWidth = 10; x.lineCap = 'round'; for (const a of [88, 168]) { x.beginPath(); x.arc(a, 118, 16, 3.4, 6.02); x.stroke(); } x.beginPath(); x.arc(128, 138, 36, 0.5, 2.64); x.stroke();
    daire(62, 152, 15, '#ffb98a'); daire(194, 152, 15, '#ffb98a');
  }), ...ek }, R * 0.88, 3);
  return g;
}
