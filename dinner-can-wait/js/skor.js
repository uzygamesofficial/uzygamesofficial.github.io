import { C } from './dil.js';
// Internet skor tablosu (Firebase REST, Astro Slice projesi). /yaris/{pist}/{oyuncu} = { name, ms, car }: her pistte en iyi yaris suresi, kisa olan ustte.
const URL_ = 'https://astroslice-a1953-default-rtdb.europe-west1.firebasedatabase.app/yaris', GOSTER = 10, CEK = 100;
const bellek = {}; // localStorage kapaliysa
const al = k => { try { const v = localStorage.getItem('oyuncak_skor_' + k); if (v !== null) return v; } catch (e) {} return bellek[k] || ''; };
const koy = (k, v) => { bellek[k] = v; try { localStorage.setItem('oyuncak_skor_' + k, v); } catch (e) {} };
const kimlik = () => { let id = al('id'); if (!/^[0-9a-f]{12}$/.test(id)) { id = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(''); koy('id', id); } return id; };
export const adTemizle = n => { let c = ''; for (const h of String(n || '').replace(/["\\{}\u0000-\u001f]/g, '').trim()) { if ((c + h).length > 14) break; c += h; } return c.trim(); }; // emoji ortadan bolunmez
const eniyi = p => { try { const b = JSON.parse(al('en_' + p)); if (b && b.ms > 0) return b; } catch (e) {} return null; };
const sure = ms => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${(Math.floor(ms / 100) / 10 % 60).toFixed(1).padStart(4, '0')}`;

export function skorKur({ kok, pistler, adlar, pist }) {
  const stil = document.createElement('style'); stil.textContent = `
  #skorP { position:absolute; inset:0; display:none; align-items:center; justify-content:center; background:rgba(20,10,5,0.72); padding:12px; box-sizing:border-box; pointer-events:auto; z-index:20; }
  #skorP .kart { width:100%; max-width:420px; max-height:100%; overflow-y:auto; touch-action:pan-y; box-sizing:border-box; background:#4a2c1a; border:3px solid #f2c230; border-radius:20px; padding:14px; text-align:center; }
  #skorP h2 { font-size:24px; font-weight:900; margin:0 0 8px; } #skorP .sekme { display:flex; flex-wrap:wrap; gap:6px; justify-content:center; margin-bottom:8px; } #skorP .sekme .btn { padding:7px 11px; font-size:12.5px; } #skorP .sekme .sec { background:#2f9e5a; }
  #skorP .satir { display:flex; gap:10px; align-items:center; padding:4px 10px; border-radius:9px; font-size:16px; text-align:left; } #skorP .satir:nth-child(odd) { background:rgba(255,255,255,0.07); } #skorP .satir.ben { background:rgba(255,200,40,0.35); }
  #skorP .satir b { width:28px; text-align:center; } #skorP .satir i { flex:1; font-style:normal; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } #skorP .satir span { font-variant-numeric:tabular-nums; font-weight:800; }
  #skorL { min-height:120px; } #skorL p, #skorI { font-size:14px; line-height:1.4; margin:10px 0; } #skorY { display:flex; gap:8px; margin:8px 0; }
  #skorY input { flex:1; min-width:0; font:700 17px system-ui; padding:10px 12px; border:0; border-radius:12px; background:#fff3dc; color:#3b2a1a; user-select:text; -webkit-user-select:text; } #skorY .btn { padding:10px 16px; font-size:15px; background:#2f9e5a; box-shadow:none; }`;
  document.head.appendChild(stil);
  const P = document.createElement('div'); P.id = 'skorP'; P.innerHTML = `<div class="kart"><h2>${C('SKOR TABLOSU')}</h2><div class="sekme"></div><div id="skorL"></div><div id="skorY"><input maxlength="14" placeholder="${C('Takma adın')}" autocomplete="off"><button class="btn">${C('KAYDET')}</button></div><div id="skorI"></div><button class="btn" id="skorK" style="padding:10px 30px;font-size:16px;">${C('KAPAT')}</button></div>`; kok.appendChild(P);
  for (const o of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel']) P.addEventListener(o, e => e.stopPropagation()); // yazarken araba surulmesin
  const L = P.querySelector('#skorL'), Y = P.querySelector('#skorY'), I = P.querySelector('#skorI'), ad = Y.querySelector('input'), dugmeler = []; let secili = pist, istek = 0;
  const yazi = t => { const p = document.createElement('p'); p.textContent = t; L.replaceChildren(p); };
  const satir = (no, r) => { const d = document.createElement('div'); d.className = 'satir' + (r.ben ? ' ben' : ''); for (const [e, t] of [['b', ['🥇', '🥈', '🥉'][no - 1] || no], ['i', r.name], ['span', sure(r.ms)]]) { const x = document.createElement(e); x.textContent = t; d.appendChild(x); } return d; }; // textContent: adlar baskalarindan gelir
  async function yolla(p) { // sunucuda guncel sure varsa true
    const name = al('ad'), b = eniyi(p); if (!name || !b) return false; const g = JSON.stringify({ name, ms: b.ms, car: b.car }); if (al('gitti_' + p) === g) return true;
    try { const r = await fetch(`${URL_}/${p}/${kimlik()}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: g }); if (!r.ok) return false; koy('gitti_' + p, g); return true; } catch (e) { return false; }
  }
  async function yukle() {
    const no = ++istek, p = secili; yazi(C('Yükleniyor...')); dugmeler.forEach((b, i) => b.classList.toggle('sec', pistler[i] === p));
    await yolla(p);
    try {
      const r = await fetch(`${URL_}/${p}.json?orderBy=%22ms%22&limitToFirst=${CEK}`); if (!r.ok) throw 0; const d = await r.json() || {}; if (no !== istek) return;
      const ben = kimlik(), S = Object.entries(d).map(([id, v]) => ({ name: String(v.name), ms: Number(v.ms), ben: id === ben })).sort((a, b) => a.ms - b.ms);
      if (!S.length) return yazi(C('Bu pistte henüz skor yok. İlk sen ol!'));
      const s = S.slice(0, GOSTER).map((r, i) => satir(i + 1, r)), k = S.findIndex(r => r.ben); if (k >= GOSTER) s.push(satir(k + 1, S[k])); L.replaceChildren(...s);
    } catch (e) { if (no === istek) yazi(C('Tabloya ulaşılamadı. İnternetini kontrol edip tekrar dene.')); }
  }
  const adYaz = () => { const a = al('ad'), fb = document.getElementById('fSkorBtn'); if (fb && a) fb.textContent = C('SKOR TABLOSU'); Y.style.display = a ? 'none' : 'flex'; I.textContent = a ? C('Takma adın: ') + a : C('Süren tabloya girsin diye bir takma ad yaz. Gerçek adını yazma.'); };
  for (const p of pistler) { const b = document.createElement('button'); b.className = 'btn kucuk'; b.textContent = C(adlar[p]); b.addEventListener('click', () => { secili = p; yukle(); }); P.querySelector('.sekme').appendChild(b); dugmeler.push(b); }
  const kaydet = async () => { const a = adTemizle(ad.value); ad.value = a; if (!a) { I.textContent = C('Önce bir takma ad yaz.'); return; } ad.blur(); koy('ad', a); adYaz(); if (!pistler.some(eniyi)) I.textContent += C('. Bir yarış bitir, süren buraya gelsin.'); for (const p of pistler) if (p !== secili) yolla(p); yukle(); };
  Y.querySelector('.btn').addEventListener('click', kaydet); ad.addEventListener('keydown', e => { if (e.key === 'Enter') kaydet(); });
  P.querySelector('#skorK').addEventListener('click', () => { istek++; P.style.display = 'none'; });
  return {
    ac() { secili = pist; adYaz(); P.style.display = 'flex'; yukle(); },
    bitti(sn, car) { const ms = Math.round(sn * 1000), b = eniyi(pist); if (!b || ms < b.ms) koy('en_' + pist, JSON.stringify({ ms, car })); yolla(pist); }, // ad yoksa sadece cihazda bekler
    adVar: () => !!al('ad')
  };
}
