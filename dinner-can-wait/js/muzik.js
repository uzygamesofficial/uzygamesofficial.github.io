// Fon muzigi: "Banana Track", skrjablin, OpenGameArt, CC0 (isim yazmak gerekmez). Dosya = dongunun son 0.1 sn'si + tamami; BOY = tam dongu (sn)
const BOY = 123.75;
export async function muzikCal(ctx, cikis) {
  const b = await ctx.decodeAudioData(await (await fetch('ses/banana.mp3')).arrayBuffer()), s = ctx.createBufferSource();
  s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = 0.06 + BOY; s.connect(cikis); s.start(0, 0.06); return s;
}
