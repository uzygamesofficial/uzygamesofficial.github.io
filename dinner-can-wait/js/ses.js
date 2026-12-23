// Butun oyun sesleri ve dengesi (kullanici 6 motor sesinden bunu secti: yumusak pit pit).
// Tek ana cikis: ust uste binen sesler sikistiricida toplanir, hicbiri patlamaz. Yukseklikler DENGE'den ayarlanir.
export const DENGE = { motor: 0.027, gaz: 0.009, turbo: 0.12, kayma: 0.11, bip: 0.11, vur: 0.07, tin: 0.08, tik: 0.07, carp: 0.2, muzik: 0.24 }; // muzik: motorun biraz altinda
export function sesKur(ctx) {
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, F = (tip, f, q) => { const s = ctx.createBiquadFilter(); s.type = tip; s.frequency.value = f; s.Q.value = q; return s; };
  const ana = ctx.createDynamicsCompressor(); ana.threshold.value = -16; ana.ratio.value = 6; ana.knee.value = 10; ana.attack.value = 0.005; ana.release.value = 0.15; ana.connect(G(0.6)).connect(ctx.destination); // 0.6: genel ses
  const S = (p, v, t, h) => p.setTargetAtTime(v, t, h);
  // motor: sabit hizda geri cekilir, hizlanirken biraz yukselir
  const dalga = ctx.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.55, 0.26, 0.1, 0.04])), osc = [-4, 5].map(d => { const o = ctx.createOscillator(); o.setPeriodicWave(dalga); o.detune.value = d; o.frequency.value = 60; o.start(); return o; });
  const suz = F('lowpass', 260, 0.3), pit = G(0.85), mG = G(0), lfo = ctx.createOscillator(), derin = G(0.13); lfo.frequency.value = 8; lfo.start(); lfo.connect(derin).connect(pit.gain);
  for (const o of osc) o.connect(suz); suz.connect(pit).connect(mG).connect(ana);
  // turbo ve kayma: ayni gurultu, farkli suzgec
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const gur = ctx.createBufferSource(); gur.buffer = b; gur.loop = true; gur.start();
  const tF = F('bandpass', 420, 0.8), tG = G(0), kF = F('bandpass', 850, 1.4), kG = G(0); gur.connect(tF).connect(tG).connect(ana); gur.connect(kF).connect(kG).connect(ana);
  const muzG = G(DENGE.muzik); muzG.connect(ctx.destination); // muzik sikistiriciya girmez, efektler onu oynatmaz
  let ort = 0, son = 0;
  const tek = (tip, f, f2, ses, t, u) => { const o = ctx.createOscillator(), g = G(0); o.type = tip; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + u); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(ses, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + u); o.connect(g).connect(ana); o.start(t); o.stop(t + u); };
  const NOTA = { kutu: [[660, 0], [880, 0.08], [1320, 0.16]], tin: [[1500, 0], [2250, 0.02]], at: [[500, 0, 1100]], cay: [[300, 0, 1200]], sut: [[900, 0, 220], [650, 0.1, 160]], vur: [[700, 0, 90], [500, 0.12, 80]] };
  return {
    async muzik() { const { muzikCal } = await import('./muzik.js'); return muzikCal(ctx, muzG); },
    surus(hiz, acik, turbo, kayma, t = ctx.currentTime) { // kayma: 0 yok, 0.5-1 siddet
      const dt = Math.min(0.1, Math.max(0, t - son)), k = Math.min(1.4, hiz / 48); son = t; ort += (hiz - ort) * (1 - Math.exp(-dt / 1.2)); const caba = Math.min(1, Math.max(0, (hiz - ort) / 12));
      for (const o of osc) S(o.frequency, 58 + k * 62, t, 0.12); S(lfo.frequency, 8 + k * 9, t, 0.2); S(suz.frequency, 230 + k * 130 + caba * 160, t, 0.15);
      S(mG.gain, acik ? DENGE.motor + caba * DENGE.gaz : 0, t, 0.18);
      S(tG.gain, acik && turbo ? DENGE.turbo : 0, t, turbo ? 0.12 : 0.2); S(tF.frequency, turbo ? 620 : 380, t, 0.3); S(kG.gain, acik ? DENGE.kayma * kayma : 0, t, 0.07);
    },
    guc(ad, t = ctx.currentTime) { for (const [f, g, f2] of NOTA[ad]) tek(ad === 'vur' ? 'square' : 'triangle', f, f2, DENGE[ad] || DENGE.bip, t + g, f2 ? 0.3 : ad === 'tin' ? 0.5 : 0.14); },
    tik(t = ctx.currentTime) { tek('triangle', 700 + Math.random() * 500, 0, DENGE.tik, t, 0.07); },
    carp(t = ctx.currentTime) { tek('sine', 170, 45, DENGE.carp, t, 0.17); }
  };
}
