// Surus kaydi: sadece ev aginda calisir (gelistirme). Yarisi saniyede 10 kez yazar, bilgisayardaki kayit_sunucu.py'ye yollar.
export function kayitKur({ pist, oku, bilgi }) {
  const adres = `http://${location.hostname}:8822/kayit`;
  let k = null, sonT = 0, yolT = 0;
  const yolla = () => { if (k && k.ornek.length > 10) fetch(adres, { method: 'POST', body: JSON.stringify(k) }).catch(() => {}); }; // sunucu kapaliysa oyun etkilenmez
  return {
    basla() { yolla(); k = { id: `${pist}-${Date.now()}`, pist, tarih: new Date().toISOString(), ekran: [innerWidth, innerHeight], ...bilgi(), alan: ['t', 'parmakBasili', 'parmakX', 'parmakY', 'istek', 'direksiyon', 'hiz', 'yanal', 'burunAci', 'viraj', 'yol', 'kayma', 'turbo', 'savrulma', 'yolDisi', 'sira', 'fps', 'enOndekiRakipFarki'], ornek: [], olay: [] }; sonT = yolT = -1; },
    adim(t) {
      if (!k || t < sonT + 0.1) return; sonT = t; if (k.ornek.length < 4000) k.ornek.push(oku().map(q => Math.round(q * 1000) / 1000));
      if (t > yolT + 5) { yolT = t; yolla(); }
    },
    olay(t, ad, deger = 0) { if (k && k.olay.length < 1000) k.olay.push([Math.round(t * 100) / 100, ad, Math.round(deger * 10) / 10]); },
    bitir(sira, sure) { if (!k) return; k.sonuc = { sira, sure: Math.round(sure * 10) / 10 }; yolla(); k = null; }
  };
}
