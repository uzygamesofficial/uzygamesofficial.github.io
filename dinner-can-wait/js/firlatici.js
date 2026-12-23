// Hiz seridi: turuncu rulolu oyuncak firlatici (23 Ara, kullanici 3 cizimden secti). Hizlandirma oyun.js'te; burada gorunus ve kenara surteni iceri/disari itme.
import * as THREE from 'three';

export function firlaticiKur({ scene, yerler, araclar }) {
  const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }), n = yerler.length, o = new THREE.Object3D(), ust = new THREE.Object3D(); ust.add(o);
  // koyu bant, one akan sari oklar
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#343946'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#ffd93d'; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.moveTo(38, 46); x.lineTo(64, 20); x.lineTo(90, 46); x.stroke();
  const doku = new THREE.CanvasTexture(c); doku.wrapT = THREE.RepeatWrapping; doku.repeat.y = 2; doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = 4;
  const cok = (geo, mat, adet, golge) => { const m = new THREE.InstancedMesh(geo, mat, adet); m.castShadow = !!golge; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
  const bant = cok(new THREE.PlaneGeometry(5.4, 4.8).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: doku, roughness: 0.8 }), n);
  const govde = cok(new THREE.BoxGeometry(1, 0.42, 4), M(0xf26a12), n * 2, true), uc = cok(new THREE.CylinderGeometry(0.5, 0.5, 0.42, 18), M(0xf26a12), n * 4, true);
  const rulo = cok(new THREE.CylinderGeometry(0.62, 0.62, 0.6, 20), M(0xffa04a), n * 4, true), cizgi = cok(new THREE.BoxGeometry(1.05, 0.05, 0.2), M(0xffffff), n * 4);
  const koy = (m, i, p, a, b, d, don = 0) => { ust.position.set(p.x, 0, p.z); ust.rotation.y = p.h; o.position.set(a, b, d); o.rotation.y = don; ust.updateMatrixWorld(true); m.setMatrixAt(i, o.matrixWorld); };
  yerler.forEach((p, i) => {
    p.h = Math.atan2(p.tan.x, p.tan.z); p.x = p.pos.x; p.z = p.pos.z; p.hiz = 5; p.don = 0;
    koy(bant, i, p, 0, 0.08, 0);
    [-1, 1].forEach((s, k) => { koy(govde, i * 2 + k, p, s * 3.2, 0.21, 0); [-2, 2].forEach((d, e) => koy(uc, i * 4 + k * 2 + e, p, s * 3.2, 0.21, d)); });
  });
  function ruloKoy() {
    yerler.forEach((p, i) => [-1, 1].forEach((s, k) => [-1.1, 1.1].forEach((d, e) => { const j = i * 4 + k * 2 + e, a = -s * p.don; koy(rulo, j, p, s * 3.05, 0.72, d, a); koy(cizgi, j, p, s * 3.05, 1.04, d, a); })));
    rulo.instanceMatrix.needsUpdate = cizgi.instanceMatrix.needsUpdate = true;
  }
  ruloKoy();
  return {
    adim(dt) {
      doku.offset.y -= dt * 1.6;
      for (const p of yerler) {
        p.hiz += (5 - p.hiz) * (1 - Math.exp(-1.5 * dt)); p.don += p.hiz * dt;
        araclar.forEach((q, i) => {
          const dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || q.y > 1) return;
          const boy = dx * p.tan.x + dz * p.tan.z, yan = dx * p.norm.x + dz * p.norm.z, u = Math.abs(yan);
          if (Math.abs(boy) < 3 && u < 3.8) p.hiz = 32;
          if (boy < -7 || boy > 2.8 || u < 1.6 || u > 4.8) return; // govdeye denk gelen arabayi rulolar iceri, distakini disari kaydirir
          const hedef = u < 3.3 ? 1.6 : 4.8, k = Math.sign(yan) * THREE.MathUtils.clamp(hedef - u, -14 * dt, 14 * dt);
          if (i === 0) { q.x += p.norm.x * k; q.z += p.norm.z * k; } else q.l += k;
        });
      }
    },
    ciz() { ruloKoy(); }
  };
}
