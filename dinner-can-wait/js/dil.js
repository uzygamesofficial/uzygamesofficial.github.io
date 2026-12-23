// Dil: telefon Turkce ise Turkce, degilse Ingilizce (?dil=tr|en ya da menudeki dugme degistirir, cihaz hatirlar).
// Kodda yazilar Turkce durur, ekrana basilirken C('...') cevirir. Yeni yazi eklersen buraya karsiligini da yaz.
let d = null; try { d = new URLSearchParams(location.search).get('dil'); if (d === 'tr' || d === 'en') localStorage.setItem('oyuncak_dil', d); else d = localStorage.getItem('oyuncak_dil'); } catch (e) {}
export const EN = d === 'en' || (d !== 'tr' && !/^tr\b/i.test(navigator.language || ''));
document.documentElement.lang = EN ? 'en' : 'tr';
export function dilDegis() { try { localStorage.setItem('oyuncak_dil', EN ? 'tr' : 'en'); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('dil'); location.href = u.href; }
const S = {
  // kisiler, pistler, arabalar, gucler
  'SEN': 'YOU', 'BABAANNE': 'GRANDMA', 'DEDE': 'GRANDPA', 'TEKİR': 'TABBY',
  'MUTFAK': 'KITCHEN', 'SALON': 'LIVING ROOM', 'BAHÇE': 'GARDEN', 'BÜYÜK FİNAL': 'GRAND FINAL', 'FİNAL': 'FINAL',
  'KIRMIZI ŞİMŞEK': 'RED FLASH', 'PEYNİR': 'CHEESE', 'TOST MAKİNESİ': 'TOASTER', 'TERLİK': 'SLIPPER', 'ÇAYDANLIK': 'TEAPOT', '1974 EFSANESİ': '1974 LEGEND',
  'İlk göz ağrısı, her işi yapar.': 'Your first love. Good at everything.', 'Çabuk kalkar. Tekir çok seviyor.': 'Quick off the line. Tabby loves it.', 'Düz yolda uçar, geç ısınır.': 'Flies on straights, slow to warm up.', 'Virajların ustası. Babaanneden ödünç.': 'Master of corners. Borrowed from Grandma.', 'Kayınca kaynar: hızlanması uzun sürer.': 'Drift to boil: its boost lasts longer.', 'Babaannenin şampiyon arabası.': "Grandma's championship car.",
  'MUZ': 'BANANA', 'KAPAK': 'POT LID', 'OKLAVA': 'ROLLING PIN', 'ÇORBA': 'SOUP',
  // yaris bildirimleri
  'KAPAK KORUDU!': 'THE LID SAVED YOU!', 'KÖSTEBEK!': 'MOLE!', 'ISLANDIN!': 'YOU GOT SOAKED!', 'SÜPÜRGE!': 'ROBOT VACUUM!', 'MUZA BASTIN!': 'BANANA SLIP!', 'OKLAVA ÇARPTI!': 'HIT BY A ROLLING PIN!', 'TERLİK YEDİN!': 'SLIPPERED!', 'OKLAVA GELİYOR!': 'ROLLING PIN INCOMING!', 'TERLİK GELİYOR!': 'SLIPPER INCOMING!', 'ÇORBAYA BASTIN!': 'YOU HIT THE SOUP!', 'KOLTUK SALLANDI!': 'ROCKING CHAIR!', 'TEKİR KUYRUK ATTI!': 'TAIL WHIP!', 'YUMAK!': 'DUST BUNNY!', 'HOOOP!': 'WHOOPS!',
  'MUZA BASTI!': 'SLIPPED ON A BANANA!', 'TERLİĞİ YEDİ!': 'GOT SLIPPERED!', 'OKLAVAYI YEDİ!': 'GOT ROLLED!', 'ÇORBADA KAYDI!': 'SLID IN THE SOUP!',
  // laf balonlari
  'Çorba soğumasın!': "Don't let the soup go cold!", 'Miyav! (şlap)': 'Meow! (splat)', 'Eyvah, çorbam!': 'Oh no, my soup!', 'Oklavam nerede? Al!': "Where's my rolling pin? Here!", 'Yol açın, oklava!': 'Make way, rolling pin!', 'Terliği yersin!': "You'll get the slipper!", 'Al sana terlik!': 'Slipper for you!',
  'Çekil evladım!': 'Move over, dear!', 'Çorba ocakta, acelem var!': "Soup's on, I'm in a hurry!", 'Bak sen toruna!': 'Look at my grandkid go!', 'Yavaş, terlersin!': "Slow down, you'll sweat!", 'Gözlüğüm!': 'My glasses!', 'Bu sefer birinciyim!': "I'm first this time!", 'Eski toprağız!': 'Still got it!', 'Yine mi ikinciyim?': 'Second again?', 'Belim tutuldu!': 'Ow, my back!', 'Dikkat evladım!': 'Careful, dear!', 'Mırrr...': 'Purrr...', 'Tısss!': 'Hisss!', 'Mama molası!': 'Snack break!', 'Pati attın!': 'Hey, my paw!', 'Yemek beklesin, önce yarış!': 'Dinner can wait, race first!',
  'Ay, aman!': 'Oh dear!', 'Hoppala!': 'Whoopsie!', 'Miyav!': 'Meow!', 'Miyaaav!': 'Meooow!', 'Miyav! (oklava)': 'Meow! (rolling pin)', 'Miyav! (terlik)': 'Meow! (slipper)',
  // resimler, tabelalar
  'BABAANNE, 1974 ŞAMPİYONU': 'GRANDMA, 1974 CHAMPION', 'TEKİR, YEDEK PİLOT': 'TABBY, RESERVE DRIVER', 'DEDE YİNE İKİNCİ': 'GRANDPA: 2ND AGAIN', 'HIZ CEZASI': 'SPEEDING TICKET', 'Yer: Mutfak': 'Place: Kitchen', '240 km/sa': '240 km/h', 'Sebep: Süt taşıyordu': 'Reason: Milk delivery', 'ÖDENDİ': 'PAID', 'YAVAŞ! ÇORBA VAR': 'SLOW! HOT SOUP', 'PAZARA GİDERKEN': 'OFF TO THE MARKET', 'NİNEM ÇOK HIZLI': 'MY NANA IS FAST', 'İLK DERS': 'FIRST LESSON', 'BABAANNEYE AİTTİR': 'PROPERTY OF GRANDMA', 'Babaannenin': "Grandma's", 'Evi': 'House', 'ÇITIR': 'CRUNCH', 'SÜT': 'MILK', 'EN HIZLI': 'FASTEST', 'NİNE': 'NANA', 'NO: 2': 'NO. 2', 'NİNE74': 'NANA74',
  // menu ve dugmeler
  'GÜNEŞLİ': 'SUNNY', 'BULUTLU': 'CLOUDY', 'GECE': 'NIGHT', 'HAVA: ': 'WEATHER: ', 'ZORLUK: ': 'LEVEL: ', 'KOLAY': 'EASY', 'ZOR': 'HARD', 'KONTROL: ': 'CONTROLS: ', 'OKLAR': 'ARROWS', 'SÜRÜKLE': 'DRAG', 'DİL: TÜRKÇE': 'LANGUAGE: ENGLISH',
  'BAŞLA': 'START', 'KİLİTLİ': 'LOCKED', 'SKORLAR': 'SCORES', 'TAM EKRAN': 'FULL SCREEN', 'TAM EKRANDAN ÇIK': 'EXIT FULL SCREEN', 'Önceki araba': 'Previous car', 'Sonraki araba': 'Next car', 'Durdur': 'Pause', 'HIZ': 'SPEED', 'KALKIŞ': 'LAUNCH', 'DÖNÜŞ': 'TURNING', 'KAYMA': 'DRIFT', 'DOKUN': 'TAP', 'Geçmek için dokun': 'Tap to skip',
  'Yukarı ok: gaz. Aşağı ok: fren. Sağ ve sol ok: dönüş. Space: silahı at.': 'Up arrow: gas. Down arrow: brake. Left and right arrows: steer. Space: use item.', 'Uzun çevir: kayar, bırakınca hızlanır.': 'Hold a turn to drift, release for a boost.', 'Oklara bas: dönüş. Sağ okun üstündeki düğme: silahı at.': 'Press the arrows to steer. The button above the right arrow uses your item.', 'Sağa sola sürükle: dönüş. Düğmeye bas ya da parmağını kaldırıp hemen dokun: silahı at.': 'Drag left and right to steer. Press the button, or lift your finger and tap, to use your item.',
  'Kutuları topla<br>Silah düğmesi sağ okun üstünde': 'Collect the boxes<br>The item button is above the right arrow', 'Kutuları topla<br>Silahı atmak için parmağını kaldırıp hemen dokun': 'Collect the boxes<br>To use an item, lift your finger and tap', 'Kutuları topla<br>Silahı atmak için Space tuşuna bas': 'Collect the boxes<br>Press Space to use an item',
  'GİT!': 'GO!', 'TERS YÖN!': 'WRONG WAY!', 'TUR ': 'LAP ', 'DURDU': 'PAUSED', 'DEVAM ET': 'RESUME', 'BAŞTAN BAŞLA': 'RESTART', 'MENÜ': 'MENU', 'SES: AÇIK': 'SOUND: ON', 'SES: KAPALI': 'SOUND: OFF',
  // sonuc
  'BİTTİ!': 'FINISHED!', 'TEKRAR': 'RACE AGAIN', 'ARABALAR': 'CARS', 'YENİ ARABAYI GÖR': 'SEE NEW CAR', 'SALONDA YARIŞ': 'RACE THE LIVING ROOM', 'BAHÇEDE YARIŞ': 'RACE THE GARDEN', 'BÜYÜK FİNALE GİT': 'GO TO THE GRAND FINAL', 'EVİN ŞAMPİYONU SENSİN!': "YOU'RE THE HOUSE CHAMPION!", 'BİRİNCİ OLDUN!': 'YOU WON!', 'İKİNCİ OLDUN!': 'YOU CAME 2ND!', 'ÜÇÜNCÜ OLDUN!': 'YOU CAME 3RD!', 'SONUNCU OLDUN!': 'YOU CAME LAST!',
  'Babaanne: "Aferin, kupa artık senin!"': 'Grandma: "Well done, the cup is yours!"', 'Babaanne: "Üzülme, gel çorba iç."': 'Grandma: "Cheer up, have some soup."', 'Dede: "Sonunda birinciyim!"': 'Grandpa: "First at last!"', 'Tekir: "Miyav." (Mama istiyor)': 'Tabby: "Meow." (Wants a snack)', 'yemeğe geç kaldı': 'late for dinner', 'En iyi tur: ': 'Best lap: ', 'Rekor: ': 'Record: ', 'Toplam: ': 'Total: ', 'YENİ PİST: ': 'NEW TRACK: ', 'YENİ ARABA: ': 'NEW CAR: ',
  // skor tablosu
  'SKOR TABLOSU': 'LEADERBOARD', 'SKORUNU KAYDET': 'SAVE YOUR SCORE', 'Takma adın': 'Nickname', 'Takma adın: ': 'Your nickname: ', 'KAYDET': 'SAVE', 'KAPAT': 'CLOSE', 'Yükleniyor...': 'Loading...', 'Bu pistte henüz skor yok. İlk sen ol!': 'No scores on this track yet. Be the first!', 'Tabloya ulaşılamadı. İnternetini kontrol edip tekrar dene.': "Couldn't reach the leaderboard. Check your internet and try again.", 'Süren tabloya girsin diye bir takma ad yaz. Gerçek adını yazma.': "Pick a nickname to put your time on the board. Don't use your real name.", 'Önce bir takma ad yaz.': 'Type a nickname first.', '. Bir yarış bitir, süren buraya gelsin.': '. Finish a race to put your time here.'
};
const AYNI = new Set([' ', 'NORMAL', 'TURBO', '1', '2', '3']);
export const EKSIK = new Set(); // deneme: karsiligi olmayan yazilar
export function C(s) {
  if (!EN) return s; if (s in S) return S[s];
  const m = /^(BABAANNE|DEDE|TEKİR) (.+)$/.exec(s); if (m && m[2] in S) return `${S[m[1]]} ${S[m[2]]}`;
  if (!AYNI.has(s)) EKSIK.add(s); return s;
}
