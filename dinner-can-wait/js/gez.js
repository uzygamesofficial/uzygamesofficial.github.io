// Gezinti (hayalet) modu: sadece gelistirme icin. G ya da menudeki GEZ dugmesi; yaris donar, duvarlardan gecilir.
// Sadece bilgisayarda/ev aginda acilir, yayindaki sitede calismaz.
import * as THREE from 'three';

export const YEREL = /^(localhost$|127\.|192\.168\.|10\.)/.test(location.hostname);
export function gezKur({ camera, scene, ui, pist, yerler, ac, kapat }) {
  const tus = {}, parmak = new Map(), v = new THREE.Vector3(), yon = new THREE.Vector3(), yan = new THREE.Vector3();
  let acik = false, sag = 0, yuk = 0, hiz = 240, mesajT = 0, eski = null;
  const kutu = document.createElement('div');
  kutu.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:10px 14px;display:none;align-items:center;gap:14px;flex-wrap:wrap;background:rgba(20,16,30,.72);color:#fff;font:700 14px system-ui,sans-serif;z-index:50;user-select:none;touch-action:none;';
  kutu.innerHTML = '<button style="font:800 14px system-ui;padding:8px 14px;border:0;border-radius:8px;background:#ffd93d;color:#222;cursor:pointer">ÇIK (G)</button><span></span><span style="font-weight:500;opacity:.9"></span>';
  document.body.appendChild(kutu);
  const [dugme, yer, bilgi] = kutu.children, dokunma = matchMedia('(pointer: coarse)').matches;
  bilgi.textContent = dokunma ? 'Tek parmak: bak. İki parmak: ilerle.' : `Fareyi basılı sürükle: bak. W A S D: git. E / Q: yüksel / alçal. Shift: hızlı. Tekerlek: hız. 1-${yerler.length}: yerlere atla. P: yeri kopyala`;
  const metin = () => { const p = camera.position; camera.getWorldDirection(v).multiplyScalar(200).add(p); return `YER ${pist} ${[p.x, p.y, p.z].map(Math.round)} > ${[v.x, v.y, v.z].map(Math.round)}`; };
  const acilariAl = () => { camera.getWorldDirection(v); sag = Math.atan2(-v.x, -v.z); yuk = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)); };
  function degis() {
    acik = !acik; for (const k in tus) tus[k] = false; parmak.clear();
    if (acik) {
      ac(); eski = { near: camera.near, far: camera.far, fov: camera.fov, fn: scene.fog.near, ff: scene.fog.far, bg: scene.background.clone(), fc: scene.fog.color.clone() };
      camera.near = 2; camera.far = 12000; camera.fov = 62; scene.fog.near = 6000; scene.fog.far = 14000; acilariAl();
    } else { camera.near = eski.near; camera.far = eski.far; camera.fov = eski.fov; scene.fog.near = eski.fn; scene.fog.far = eski.ff; scene.background.copy(eski.bg); scene.fog.color.copy(eski.fc); kapat(); }
    camera.updateProjectionMatrix(); kutu.style.display = acik ? 'flex' : 'none'; ui.style.display = acik ? 'none' : '';
  }
  dugme.addEventListener('click', () => { if (acik) degis(); });
  const S = { capture: true };
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey) { e.stopImmediatePropagation(); degis(); return; }
    if (!acik || e.ctrlKey || e.metaKey) return;
    e.stopImmediatePropagation(); if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); tus[e.code] = true;
    const n = /^Digit(\d)$/.exec(e.code), y = n && yerler[n[1] - 1]; if (y) { camera.position.set(...y[0]); camera.lookAt(...y[1]); acilariAl(); }
    if (e.code === 'KeyP' && !e.repeat) { const m = metin(); (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject()).then(() => { yer.textContent = 'Kopyalandı: ' + m; }, () => { yer.textContent = m; }); mesajT = 2; }
  }, S);
  window.addEventListener('keyup', e => { tus[e.code] = false; if (acik) e.stopImmediatePropagation(); }, S);
  window.addEventListener('blur', () => { for (const k in tus) tus[k] = false; parmak.clear(); });
  window.addEventListener('pointerdown', e => { if (!acik || kutu.contains(e.target)) return; e.stopImmediatePropagation(); parmak.set(e.pointerId, [e.clientX, e.clientY]); }, S);
  window.addEventListener('pointermove', e => {
    if (!acik) return; e.stopImmediatePropagation(); const o = parmak.get(e.pointerId); if (!o) return;
    const k = 0.0042 / parmak.size; sag += (e.clientX - o[0]) * k; yuk = THREE.MathUtils.clamp(yuk + (e.clientY - o[1]) * k, -1.5, 1.5); o[0] = e.clientX; o[1] = e.clientY;
  }, S);
  for (const o of ['pointerup', 'pointercancel']) window.addEventListener(o, e => { parmak.delete(e.pointerId); if (acik && !kutu.contains(e.target)) e.stopImmediatePropagation(); }, S);
  window.addEventListener('wheel', e => { if (acik) hiz = THREE.MathUtils.clamp(hiz * (e.deltaY < 0 ? 1.2 : 1 / 1.2), 15, 2500); }, { passive: true });
  return {
    get acik() { return acik; }, degis,
    adim(dt) {
      camera.rotation.set(yuk, sag, 0, 'YXZ'); camera.getWorldDirection(yon); yan.set(Math.cos(sag), 0, -Math.sin(sag));
      const b = (...a) => a.some(k => tus[k]) ? 1 : 0, h = hiz * (b('ShiftLeft', 'ShiftRight') ? 3.5 : 1) * dt;
      camera.position.addScaledVector(yon, h * (b('KeyW', 'ArrowUp') - b('KeyS', 'ArrowDown') + (parmak.size > 1 ? 1 : 0))).addScaledVector(yan, h * (b('KeyD', 'ArrowRight') - b('KeyA', 'ArrowLeft')));
      camera.position.y += h * (b('KeyE', 'Space') - b('KeyQ'));
      if ((mesajT -= dt) <= 0) { mesajT = 0.2; yer.textContent = metin(); }
    }
  };
}
