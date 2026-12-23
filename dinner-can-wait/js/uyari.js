// Yolu tumden kapatan engeller icin ortak uyari: yolda cizgili alan + iki yanda lamba (yesil / yanip sonen sari = geliyor / kirmizi = kapali)
import * as THREE from 'three';
export const YESIL = 0x43d17a, SARI = 0xffd21f, KIRMIZI = 0xff2e2e;
// x, z, h: yerel eksen takimi; alanZ: alanin ortasi, boy: yol boyunca uzunlugu, lambaZ: lambalarin yeri (gelis tarafinda)
export function uyariKur({ scene, x, z, h, alanZ, boy, lambaZ, en = 14.6 }) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = h; scene.add(g);
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * boy / en); const k = c.getContext('2d'), H = c.height; k.strokeStyle = '#fff'; k.lineWidth = 20;
  for (let i = -Math.ceil(H / 42.667) * 42.667; i < 256; i += 42.667) { k.beginPath(); k.moveTo(i - 10, H + 10); k.lineTo(i + H + 10, -10); k.stroke(); } k.lineWidth = 12; k.strokeRect(0, 0, 256, H);
  const yer = (b, y, ek) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(en, b).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...ek })); m.position.y = y; m.renderOrder = 2; g.add(m); return m; };
  const alan = yer(boy, 0.09, { map: new THREE.CanvasTexture(c) }), lamba = new THREE.MeshBasicMaterial(); alan.position.z = alanZ;
  for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 6, 10), new THREE.MeshStandardMaterial({ color: 0xf4f1ea })), l = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 12), lamba); d.position.set(s * 10.6, 3, lambaZ); l.position.set(s * 10.6, 7, lambaZ); d.castShadow = l.castShadow = true; g.add(d, l); }
  return { yer, ciz(kapali, yakin, zaman) {
    const son = Math.sin(zaman * 22) > 0; lamba.color.setHex(kapali ? KIRMIZI : yakin ? (son ? SARI : 0x7a6a30) : YESIL);
    alan.material.color.setHex(kapali ? KIRMIZI : yakin ? SARI : 0xffffff); alan.material.opacity = kapali ? 0.95 : yakin ? (son ? 0.9 : 0.5) : 0.3;
  } };
}
