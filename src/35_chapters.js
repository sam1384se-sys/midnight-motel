/* ===== CAMPAIGN: six chapters - maps, objectives, story ===== */
const CH = [];
function buildChapter(ch, seed, coop) {
  const C = CH[ch], L = new Level(C.W, C.H, seed * 7 + ch * 131 + 1); L.coop = coop; L.si = {}; C.steps.forEach((s, i) => { if (s.id) L.si[s.id] = i; }); L.storm = C.storm; L.wind = C.wind; L.ledges = C.ledges;
  C.build(L, L.rng); return L.finish();
}
/* ---- shared room names ---- */
const N = {
  park: T('Car park', 'پارکینگ'), lobby: T('Lobby', 'لابی'), lounge: T('Lounge', 'سالن انتظار'), hall: T('Hallway', 'راهرو'), office: T('Office', 'دفتر'), service: T('Service corridor', 'راهروی خدمات'), storage: T('Storage', 'انباری'),
  restroom: T('Restroom', 'سرویس بهداشتی'), stairs: T('Stairs', 'راه‌پله'), bath: T('Bathroom', 'حمام'), tunnel: T('Flooded tunnel', 'تونل آب‌گرفته'), boiler: T('Boiler room', 'موتورخانه'), pump: T('Pump room', 'اتاق پمپ'), work: T('Workshop', 'کارگاه'),
  fuse: T('Fuse room', 'اتاق فیوز'), cistern: T('Cistern', 'آب‌انبار'), archive: T('Archive', 'بایگانی'), cellar: T('Cold cellar', 'سردابه'), house: T('Housekeeping', 'اتاق خدمه'), linen: T('Linen room', 'اتاق ملحفه'), r13: T('Room 13', 'اتاق ۱۳'), inner: T('Quiet room', 'اتاق امن'),
  laundry: T('Laundry', 'رختشورخانه'), drying: T('Drying room', 'اتاق خشک‌کن'), lockers: T('Staff lockers', 'رختکن کارکنان'), kitchen: T('Kitchen', 'آشپزخانه'), dining: T('Dining hall', 'سالن غذاخوری'), cold: T('Cold room', 'سردخانه'), pantry: T('Pantry', 'انبار مواد غذایی'), valve: T('Valve room', 'اتاق شیرها'), lift: T('Lift', 'آسانسور'),
  roofA: T('South roof', 'پشت‌بام جنوبی'), roofB: T('East roof', 'پشت‌بام شرقی'), roofC: T('North roof', 'پشت‌بام شمالی'), hut: T('Stair hut', 'اتاقک پله'), shed: T('Radio shed', 'اتاقک بی‌سیم'), trans: T('Transformer hut', 'اتاقک ترانس'), room0: T('Room 0', 'اتاق صفر'), gate: T('Gate shed', 'اتاقک دروازه'), corr: T('Corridor', 'راهرو'),
};
const RN = []; for (let i = 0; i <= 16; i++) RN[i] = T('Room ' + i, 'اتاق ' + String(i).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]));
/* ---- shared interaction labels ---- */
const U = {
  use: T('Use', 'استفاده'), open: T('Open', 'باز کن'), close: T('Close', 'ببند'), search: T('Search', 'بگرد'), take: T('Take', 'بردار'), hide: T('Hide', 'قایم شو'), leave: T('Come out', 'بیا بیرون'), read: T('Read', 'بخون'), hold: T('Hold', 'نگه دار'), code: T('Enter code', 'رمز رو بزن'), revive: T('Help up', 'بلندش کن'), unbar: T('Unblock', 'مانع رو بردار'), pry: T('Pry open', 'تخته‌ها رو بکن'),
};
/* guest room: furniture laid out from the door side ('N' or 'S') */
function guestRoom(L, name, x, z, w, h, side, num, o = {}) {
  const S = side === 'S', r = L.room(name, x, z, w, h, { n: RN[num] || o.n, f: 'carpet', wl: 'paper2', surf: 'carpet', ...o.room }), R = L.rng;
  const P = (u, v, rl) => [x + u, S ? z + v : z + h - v, rl === 0 ? (S ? 0 : 2) : rl === 2 ? (S ? 2 : 0) : rl], grp = o.grp || 'room', dx = o.dx == null ? 2 : o.dx;
  if (o.door !== null) L.door(o.did || 'd_' + name, x + dx, S ? z + h : z, 'N', { style: 1, num, ...o.door });
  L.prop('bed', ...P(w - .95, 1.2, 0)); L.cont('night', ...P(w - 2, .38, 0), grp); L.cont('desk', ...P(w - .42, Math.min(4, h - 1.35), 3), grp); L.prop('chair', ...P(w - 1.05, Math.min(4, h - 1.35), 1));
  if (o.hide !== null) L.hide(o.hide || 'wardrobe', ...P(.42, 2.1, 1), { id: 'h_' + name }); if (R() < .75) L.cont('boxes', ...P(.62, h - .95, 1), grp); L.prop('rug', ...P(2.4, h * .58, 0), { v: num % 3 });
  L.prop('tv', ...P(1.5, .36, 0)); L.prop('paint', ...P(w - .95, .1, 0), num === 7 ? { po: 0 } : num === 6 ? { po: 3 } : num === 3 ? { po: 4 } : num === 11 ? { po: 5 } : { v: num % 4 });
  L.lamp(x + w / 2, z + h / 2, { i: 1.25, r: 6.5, ...o.lamp }); if (o.glow !== 0) L.lamp(x + (S ? w - 2 : 1.2), S ? z + .6 : z + h - .6, { y: 1.8, c: [.25, .38, .6], i: .5, r: 5, g: 1, fix: 0 });
  return r;
}
const use = (L, id, x, z, n, o = {}) => L.ent('use', id, x, z, { n, ...o });
const note = (L, id, x, z, title, body, o = {}) => L.ent('note', id, x, z, { n: title, title, body, y: .95, ...o });
const redLamp = (L, x, z, o) => L.lamp(x, z, { y: 2.4, c: [1, .12, .06], i: .7, r: 6, g: 1, fix: 2, ...o });

/* ═════════════ CHAPTER 1 - ARRIVAL ═════════════ */
{
  const l = {
    a1: Ln(2, 'The road is a river. Nobody is driving back to the city tonight.', 'جاده شده رودخونه. امشب دیگه هیچ‌کس برنمی‌گرده شهر.'), a2: Ln(1, 'There. A motel. The sign is still on.', 'اوناهاش. یه متل. تابلوش هنوز روشنه.'), a3: Ln(2, '"Baran Motel". I thought this place shut down years ago. It is begging for a video.', '«متل باران»؟ فکر می‌کردم سال‌هاست تعطیله. جون می‌ده واسه یه ویدیو.'),
    b1: Ln(1, 'Hello? Is anybody here?', 'سلام؟ کسی اینجا هست؟'), b2: Ln(2, 'Warm tea in the glass. Someone was just here.', 'چایی تو استکان هنوز گرمه. یکی همین الان اینجا بوده.'), b4: Ln(2, 'Hold on. Why is my picture on that wall? I have never been here.', 'وایسا ببینم. عکس من رو دیوار اینجا چی کار می‌کنه؟ من که تا حالا پام رو اینجا نذاشتم.'), b3: Ln(0, 'The bell rings through the whole building. Somewhere, a chair scrapes the floor.', 'صدای زنگ تو کل ساختمون می‌پیچه. یه جایی، پایه‌ی یه صندلی روی زمین کشیده می‌شه.'),
    c1: Ln(1, 'Our names. They are already written here. In my handwriting.', 'اسم ما. از قبل اینجا نوشته شده. با دست‌خط خودم.'), c2: Ln(2, 'Very funny. Save it for the camera.', 'خیلی بامزه‌ای. نگهش دار واسه جلوی دوربین.'), c3: Ln(1, 'I am not joking, Aria.', 'شوخی نمی‌کنم آریا.'), c4: Ln(0, 'One key is missing from the rack. Another one, number 7, is wet.', 'جای یه کلید روی تابلو خالیه. یکی دیگه، شماره‌ی ۷، خیسه.'),
    d1: Ln(2, 'Room 7. Down the hallway, on the left. Go ahead, I will find some tea and film the lobby.', 'اتاق ۷. ته راهرو، سمت چپ. تو برو، من یه چایی پیدا می‌کنم و یه کم از لابی فیلم می‌گیرم.'), d1c: Ln(2, 'Room 7. Down the hallway, on the left. Stay close.', 'اتاق ۷. ته راهرو، سمت چپ. از هم دور نشیم.'),
    e1: Ln(1, 'One night. Sleep, and leave with the sun.', 'فقط یه شب. می‌خوابیم و با طلوع می‌ریم.'), e2: Ln(1, 'I need cold water on my face.', 'باید یه آبی به صورتم بزنم.'),
    f1: Ln(1, 'There was someone behind me. There was SOMEONE BEHIND ME.', 'یکی پشت سرم بود. یکی پشت سرم بود!'), f2: Ln(0, 'The lights die. All of them, one after another, like footsteps.', 'چراغ‌ها خاموش می‌شن. یکی‌یکی، مثل صدای قدم.'),
    g1: Ln(2, '(radio) Saman? The lights went out. The front door is locked. Come to the lobby.', '(بی‌سیم) سامان؟ برق رفت. در ورودی قفل شده. بیا لابی.'), g2: Ln(2, 'The power is gone. No video is worth this. We are leaving. Now.', 'برق رفت. هیچ ویدیویی ارزش اینو نداره. همین الان می‌ریم.'),
    h1: Ln(1, 'It will not open. It is locked from the outside.', 'باز نمی‌شه. از بیرون قفلش کردن.'), h2: Ln(2, '(radio) I... I am not in the lobby. I do not know where I am. Somebody is breathing next to me.', '(بی‌سیم) من... من تو لابی نیستم. نمی‌دونم کجام. یکی داره کنارم نفس می‌کشه.'), h3: Ln(1, 'Aria? ARIA?', 'آریا؟ آریا!'), h4: Ln(2, 'The street is under water. Look at the car.', 'خیابون زیر آبه. ماشین رو ببین.'), h5: Ln(1, 'The office behind reception. There must be a phone, or a key.', 'دفتر پشت پذیرش. حتماً یه تلفنی، کلیدی، چیزی هست.'),
    q1: Ln(0, 'Three slow knocks. From INSIDE Room 8.', 'سه تا ضربه‌ی آروم. از داخل اتاق ۸.'), q2: Ln(1, 'Hello? Do you need help?', 'سلام؟ کمک لازم داری؟'), q3: Ln(0, 'The room is empty. The bed is made. The pillow is wet.', 'اتاق خالیه. تخت مرتبه. بالش خیسه.'), q4: Ln(1, 'Forget it. The front door.', 'ولش کن. در ورودی.'),
    r1: Ln(1, 'That is Aria\'s phone. In the restroom.', 'این گوشی آریاست. تو سرویس بهداشتی.'), r1c: Ln(2, 'That is my phone. I dropped it when the lights went out. In the restroom.', 'این گوشی منه. وقتی برق رفت از دستم افتاد. تو سرویس بهداشتیه.'), r2: Ln(1, 'If it rings, he comes. Turn it off, quietly.', 'اگه زنگ بخوره میاد. بی‌صدا خاموشش کن.'), r3: Ln(0, 'Thirteen missed calls. All of them from this number.', 'سیزده تماس بی‌پاسخ. همه‌شون از همین شماره.'),
    i1: Ln(1, 'An intercom. Maybe someone hears us.', 'یه آیفون. شاید یکی صدامون رو بشنوه.'), i2: Ln(3, 'Good evening. Thirteen guests are asleep. Please... be quiet.', 'شب بخیر. سیزده مهمون خوابن. لطفاً... ساکت باشید.'), i3: Ln(3, 'I cannot see you. I do not need to.', 'من نمی‌بینمتون. لازم هم نیست.'), i4: Ln(0, 'Keys jingle in the hallway. HIDE. Do not move. Do not breathe.', 'صدای دسته‌کلید از راهرو میاد. قایم شو. تکون نخور. نفس نکش.'),
    j1: Ln(1, 'He has no eyes. He walked past like he was counting us.', 'چشم نداشت. یه جوری رد شد انگار داشت ما رو می‌شمرد.'), j2: Ln(1, 'He hears everything. Crouch. Go slow.', 'همه‌چی رو می‌شنوه. خم شو. آروم برو.'),
    k1: Ln(1, 'A crowbar. Room 5 was boarded up. Why board up a room from outside?', 'دیلم. در اتاق ۵ تخته‌کوب بود. چرا باید یه اتاق رو از بیرون تخته‌کوب کنن؟'), k2: Ln(0, 'Fingernail marks. On the inside of the door.', 'جای ناخن. روی سمت داخلی در.'),
    m1: Ln(1, 'Three numbers. The safe in the office.', 'سه تا عدد. گاوصندوق دفتر.'), n1: Ln(0, 'The phone on the reception desk starts ringing. The line has been dead for forty years.', 'تلفن پذیرش زنگ می‌خوره. این خط چهل ساله قطعه.'), n2: Ln(1, 'If it keeps ringing, he will come. Pick it up!', 'اگه همین‌جوری زنگ بخوره میاد. برش دار!'),
    o1: Ln(4, 'Room thirteen would like to check out. He will not let us.', 'اتاق سیزده می‌خواد تسویه کنه. اون نمی‌ذاره.'), o2: Ln(4, 'Go down. Where the water is. Bring back the light.', 'برو پایین. جایی که آبه. نور رو برگردون.'), o3: Ln(1, 'The basement. The fuse box must be in the basement.', 'زیرزمین. جعبه‌فیوز باید تو زیرزمین باشه.'), p1: Ln(0, 'The door closes behind you by itself. Below, something splashes.', 'در خودبه‌خود پشت سرت بسته می‌شه. اون پایین، یه چیزی توی آب تکون می‌خوره.'),
  };
  const nt = {
    n1: [T('Guest book rule', 'قانون دفتر مهمان'), T('RULES OF THE HOUSE\n1. No noise after midnight.\n2. No one leaves while it rains.\n3. The Night Manager will find you if you need him. He will also find you if you do not.\n\nThe first number of the safe: {0}', 'قوانین متل\n۱. بعد از نیمه‌شب هیچ صدایی نباشه.\n۲. تا بارون میاد هیچ‌کس نمی‌ره.\n۳. اگه به مدیر شب احتیاج داشته باشید، پیداتون می‌کنه. اگه نداشته باشید هم پیداتون می‌کنه.\n\nرقم اول گاوصندوق: {0}')],
    n2: [T('Photo in the lounge', 'عکس توی سالن'), T('A black and white photo. Staff in front of the motel, spring 1364. The tall man at the edge has his hand over his eyes. On the back:\n\n"Mr. Yaghoub Shabgard, night manager. The best ears in Mashhad."\n\nSecond number: {0}', 'یه عکس سیاه‌وسفید. کارکنان جلوی متل، بهار ۱۳۶۴. مرد قدبلند کنار عکس، دستش رو گرفته جلوی چشماش. پشت عکس نوشته:\n\n«آقای یعقوب شبگرد، مدیر شب. بهترین گوش‌های مشهد.»\n\nرقم دوم: {0}')],
    n3: [T('Scratched wall', 'دیوار خراشیده'), T('Scratched into the wallpaper with a nail:\n\n"he locked the doors so nobody would run and make noise. then the water came. we knocked and knocked. he said guests must be quiet"\n\nThird number: {0}', 'با ناخن روی کاغذدیواری کندن:\n\n«درها رو قفل کرد که کسی ندوئه و سروصدا نشه. بعد آب اومد. کوبیدیم و کوبیدیم. گفت مهمون باید ساکت باشه»\n\nرقم سوم: {0}')],
    n5: [T('Postcard under the pillow', 'کارت‌پستال زیر بالش'), T('Dear mother, the motel is old but clean. The night manager is a strange man: he stood outside our door for an hour. When I asked what he wanted, he said "You turn over in your sleep eleven times. It is too many."', 'مادر عزیزم، متل قدیمیه ولی تمیزه. مدیر شب آدم عجیبیه: یه ساعت پشت در اتاقمون وایساده بود. پرسیدم چی می‌خواد، گفت «شما تو خواب یازده بار غلت می‌زنید. زیاده.»')],
    n4: [T('Newspaper, 1364', 'روزنامه، ۱۳۶۴'), T('FLOOD ON THE OLD ROAD - 13 DEAD\nThirteen guests of the Baran Motel drowned on Tuesday night when the basement and ground floor flooded. All doors were locked from the outside. The night manager was struck by lightning while on the roof and lost his sight. He has not been found.', 'سیل در جاده‌ی قدیم - ۱۳ کشته\nسه‌شنبه شب، سیزده مهمان متل باران بر اثر آب‌گرفتگی زیرزمین و همکف غرق شدند. تمام درها از بیرون قفل بود. مدیر شب که روی پشت‌بام بود دچار صاعقه شد و بینایی‌اش را از دست داد. از او خبری در دست نیست.')],
  };
  CH.push({
    title: T('Arrival', 'ورود'), sub: T('The locked lobby', 'لابی قفل‌شده'), W: 44, H: 40, storm: 1, start: [[29.3, 35.4, .12], [28.3, 36.1, .12]],
    build(L, R) {
      L.room('park', 0, 26, 44, 14, { n: N.park, f: 'asphalt', wl: 'ext', out: true, surf: 'wet', wet: 1, h: 8, patrol: 0, wh: 4.6 });
      L.room('lobby', 16, 16, 12, 10, { n: N.lobby, f: 'tile', wl: 'wains', surf: 'tile', wet: .45, h: 3.4 }); L.room('lounge', 28, 16, 9, 10, { n: N.lounge, f: 'wood', wl: 'wains', surf: 'wood', h: 3.4 });
      L.room('hall', 2, 18, 14, 2, { n: N.hall, f: 'carpet2', wl: 'paper', surf: 'carpet' }); L.room('office', 20, 11, 8, 5, { n: N.office, f: 'wood', wl: 'wains', surf: 'wood' });
      L.room('service', 28, 13, 9, 3, { n: N.service, f: 'tile', wl: 'conc', surf: 'tile', wet: .3 }); L.room('storage', 37, 12, 6, 5, { n: N.storage, f: 'conc', wl: 'conc', c: 'conc', surf: 'concrete' });
      L.room('restroom', 28, 8, 6, 5, { n: N.restroom, f: 'btile', wl: 'tilew', surf: 'tile', wet: .5 }); L.room('stairs', 34, 7, 5, 6, { n: N.stairs, f: 'conc', wl: 'conc', c: 'conc', surf: 'concrete', patrol: 0 });
      guestRoom(L, 'room5', 2, 12, 6, 6, 'S', 5, { door: { boards: 1 }, room: { patrol: 0 } }); guestRoom(L, 'room6', 8, 12, 6, 6, 'S', 6, { grp: 'r6' });
      guestRoom(L, 'room7', 2, 20, 6, 6, 'N', 7, { door: { lock: 'keyRoom' }, grp: 'r7' }); guestRoom(L, 'room8', 11, 20, 5, 6, 'N', 8, { grp: 'r6' }); L.room('bath7', 8, 20, 3, 6, { n: N.bath, f: 'btile', wl: 'tilew', surf: 'tile', wet: .6 });
      L.door('entr', 21, 26, 'N', { style: 2, dead: 0, lock: '' }); L.door('dOff', 22, 16, 'N', { lock: 'keyOffice', style: 0 }); L.door('b7', 8, 23, 'W', { style: 1 }); L.door('dServ', 31, 16, 'N', { style: 0 }); L.door('dStor', 37, 14, 'W', { style: 3 }); L.door('dRest', 30, 13, 'N', { style: 0 }); L.door('dStair', 35, 13, 'N', { lock: 'keyBase', style: 3 });
      L.open(28, 19, 'W', 3); L.open(16, 18, 'W', 2); L.win(17, 26, 'N', 3); L.win(24, 26, 'N', 3); L.win(30, 26, 'N', 5); L.win(4, 26, 'N', 2); L.win(12, 26, 'N', 2);
      /* car park */
      L.prop('car', 31.2, 34, 0, { v: 0 }); L.prop('car', 7, 33, 0, { v: 1 }); L.prop('neon', 25, 30.2, 0); L.prop('lamppost', 14, 31); L.prop('lamppost', 38, 31); for (const x of [9, 24, 37]) L.lamp(x, 34.5, { y: 7, c: [.26, .34, .52], i: 1.7, r: 19, g: 1, fix: 0 }); /* the glow of the storm clouds */ L.lamp(14, 31.6, { y: 4.4, c: [1, .62, .28], i: 4.4, r: 14, g: 1, fix: 0 }); L.lamp(38, 31.6, { y: 4.4, c: [1, .62, .28], i: 4, r: 14, g: 1, fix: 0 });
      L.lamp(25, 31.2, { y: 4.2, c: [1, .1, .3], i: 3, r: 12, g: 1, fix: 0 }); L.lamp(21.5, 27.2, { y: 3, c: [1, .6, .3], i: 1.6, r: 7, g: 0, fix: 0 }); for (const [x, z] of [[2.5, 37], [41, 37], [20, 38.4], [12, 38]]) L.prop('tree', x, z);
      /* lobby */
      L.prop('recept', 23, 19.2, 0); L.prop('keyrack', 25.8, 16.12, 0); L.prop('rug', 22, 22.6, 0, { v: 1, s: 1.5 }); L.prop('plant', 27.3, 25.3); L.prop('plant', 16.7, 25.3); L.hide('wardrobe', 16.45, 22.6, 1, { id: 'hLob' }); L.prop('bench', 26.6, 23.6, 3); L.prop('clock', 18.6, 16.1, 0); L.prop('paint', 27.92, 24.6, 3, { po: 1 }); L.prop('column', 19, 21.5); L.prop('column', 25.4, 21.5);
      use(L, 'bell', 22, 19.35, T('Ring the bell', 'زنگ رو بزن'), { gate: 'bell', snd: 'bell', y: 1.2, mesh: 'bell' }); use(L, 'reg', 23.3, 19.35, T('Sign the register', 'دفتر رو امضا کن'), { gate: 'reg', snd: 'paper', hold: 1.5, y: 1.15, mesh: 'reg' });
      use(L, 'rack', 25.8, 16.3, T('Take key 7', 'کلید ۷ رو بردار'), { gate: 'rack', y: 1.6, mesh: 'hkey', gone: 1, at: [25.8, 1.62, 16.19, 0], fn: (S, p) => S.loot(p, 'keyRoom') }); use(L, 'phone', 24.6, 19.35, T('Answer the phone', 'جواب تلفن رو بده'), { gate: 'phone', y: 1.2, mesh: 'phone' });
      use(L, 'tryDoor', 21.5, 25.85, T('Open the front door', 'در ورودی رو باز کن'), { gate: 'try', until: 'key', snd: 'locked', noise: 5, y: 1.2 });
      for (const [x, z] of [[19, 19], [25, 23.5], [30.6, 21], [34.6, 21]]) L.lamp(x, z, { y: 3, i: 1.7, r: 8 }); L.lamp(23.2, 19, { y: 1.6, c: [1, .55, .2], i: .55, r: 4.5, g: 1, fix: 3 }); for (const x of [18.5, 25.5, 32.5]) L.lamp(x, 25.4, { y: 2, c: [.3, .42, .7], i: .65, r: 6, g: 1, fix: 0 });
      /* lounge */
      L.prop('couch', 33, 18.6, 0); L.prop('arm', 30.6, 20.3, 1); L.prop('table', 33, 20.6, 0, { low: 1 }); L.prop('rug', 33, 20.6, 0, { v: 0, s: 1.3 }); L.hide('tablec', 34.8, 24, 0, { id: 'hLou' }); L.cont('shelf', 36.75, 20, 3, 'lounge'); L.cont('desk', 29.2, 25.5, 2, 'lounge'); L.prop('samovar', 33, 20.6, 0, { y: .5 }); L.prop('tv', 36.5, 17, 3); L.cont('night', 36.7, 22.2, 3, 'lounge');
      L.lamp(33, 20.5, { y: 1, c: [1, .5, .18], i: .4, r: 3.5, g: 1, fix: 0 });
      /* hall */
      for (const x of [5, 11]) L.lamp(x, 19, { i: 1.3, r: 6 }); redLamp(L, 15.2, 18.6); L.prop('paint', 7, 18.08, 0, { po: 2 }); L.prop('plant', 2.4, 18.5); L.prop('puddle', 11.4, 19);
      /* bath */
      L.prop('sinkm', 9.5, 20.32, 0, { mirror: 1 }); L.prop('toilet', 10.6, 23.2, 3); L.prop('tub', 9.6, 25.5, 2); L.lamp(9.5, 22.5, { i: 1.2, r: 5, c: [.85, 1, .9] }); use(L, 'sink', 9.5, 20.6, T('Wash your face', 'صورتت رو بشور'), { gate: 'sink', hold: 1.6, snd: 'water', y: 1, mesh: 'tap', at: [9.5, 0, 20.32, 0] });
      use(L, 'bag', 6.75, 23.9, T('Put down the bags', 'کیف‌ها رو بذار'), { gate: 'bag', hold: 1, snd: 'thud', y: .6, mesh: 'bag', v: 2, late: 1 }); use(L, 'torch', 6.75, 23.9, T('Take the flashlight out of the bag', 'چراغ‌قوه رو از کیف بردار'), { gate: 'torch', snd: 'click', y: .85, mesh: 'torch', v: 3, in: 'bag', gone: 1, wait: 1 });
      note(L, 'r8n', 14.9, 24.6, ...nt.n5, { gate: 'r8', y: .7 }); L.ent('item', 'aph', 31.4, 11.9, { gate: 'aph', y: .08, mesh: 'cell', n: T('Turn off the phone', 'گوشی رو خاموش کن') });
      /* office */
      L.cont('desk', 24.5, 13.2, 0, 'off'); L.prop('chair', 24.5, 12.4, 0); L.prop('safe', 27.6, 11.45, 0); L.ent('keypad', 'safe', 27.4, 11.8, { n: U.code, gate: 'clues', code: 0, y: .5, mesh: 'safedoor', at: [27.6, 0, 11.726, 0], fn: (S, p) => S.loot(p, 'keyBase') }); L.cont('shelf', 20.9, 11.3, 0, 'off'); L.hide('locker', 27.65, 14.5, 3, { id: 'hOff' });
      use(L, 'icom', 20.2, 14, T('Use the intercom', 'آیفون رو بزن'), { gate: 'icom', snd: 'radio', noise: 3, y: 1.4, mesh: 'icom' }); L.lamp(24, 13.5, { i: 1.4, r: 6 }); redLamp(L, 20.4, 11.6);
      /* service side */
      L.lamp(32.5, 14.5, { i: 1.2, r: 6, c: [.9, 1, .85] }); L.prop('cart', 29, 13.6, 0); L.prop('boxes', 33.4, 13.45, 0); redLamp(L, 36, 15.6); L.prop('toilet', 32.4, 8.5, 0); L.prop('toilet', 31, 8.5, 0); L.prop('sinkm', 28.4, 10.5, 1, { mirror: 1 }); L.prop('partition', 31.7, 9, 1); L.cont('boxes', 33.3, 12.2, 3, 'lounge'); L.lamp(31, 10.5, { i: 1, r: 5, c: [.8, 1, .9] });
      L.cont('shelf', 40, 12.3, 0, 'stor'); L.prop('crate', 42.4, 12.6); L.cont('crate', 42.4, 16.3, 3, 'stor'); L.hide('locker', 38.6, 16.65, 2, { id: 'hSto' }); L.ent('item', 'crow', 41.4, 14.6, { item: 'crowbar', gate: 'crow', y: .1, mesh: 'crowbar', n: U.take }); L.lamp(40, 14.5, { i: 1, r: 5 }); L.prop('barrel', 37.5, 12.5);
      L.hole = [35, 7]; L.prop('stairdown', 36, 8.5, 2); L.lamp(36.5, 11, { i: 1, r: 5 }); redLamp(L, 36.5, 12.4);
      const d = [1 + R.int(9), 1 + R.int(9), 1 + R.int(9)]; L.id.safe.code = d[0] * 100 + d[1] * 10 + d[2];
      note(L, 'c1', 24.2, 13.15, ...nt.n1, { arg: [d[0]], gate: 'clues' }); note(L, 'c2', 36.6, 24.8, ...nt.n2, { arg: [d[1]], y: 1.5, gate: 'clues' }); note(L, 'c3', 7.8, 14.6, ...nt.n3, { arg: [d[2]], y: 1.4 }); note(L, 'c4', 32.6, 20.5, ...nt.n4, { y: .5 });
      L.ent('item', '', 17.2, 20.3, { item: 'bottle', y: .1, mesh: 'bottle', n: U.take }); L.ent('item', '', 29, 24.2, { item: 'bottle', y: .1, mesh: 'bottle', n: U.take });
      L.stash('keyOffice', 1, ['lounge', 'r6', 'r7']); L.supplies(4, 3);
    },
    init(S) { S.light(1, 1, 0); S.L.torch = 1; S.npc(31.9, 36.8); },
    steps: [
      { id: 'enter', o: T('Get out of the rain. Enter the motel.', 'از بارون برو تو. وارد متل شو.'), room: 'lobby', on: S => S.say(l.a1, l.a2, l.a3) },
      { id: 'bell', o: T('Ring the reception bell', 'زنگ پذیرش رو بزن'), t: ['bell'], on: S => S.say(l.b1, l.b2, l.b4) },
      { id: 'reg', o: T('Sign the guest register', 'دفتر مهمان‌ها رو امضا کن'), t: ['reg'], on: S => S.say(l.b3) },
      { id: 'rack', o: T('Take the key to Room 7 from the rack behind the desk', 'کلید اتاق ۷ رو از تابلوی پشت پیشخوان بردار'), t: ['rack'], on: S => S.say(l.c1, l.c2, l.c3, l.c4) },
      { id: 'room7', o: T('Go to Room 7', 'برو اتاق ۷'), room: 'room7', on: S => { S.sayS(l.d1); S.sayC(l.d1c); if (!S.coop) S.p[1].stay = 1; } },
      { id: 'bag', o: T('Put down the bags', 'کیف‌ها رو بذار زمین'), t: ['bag'], on: S => S.say(l.e1) },
      { id: 'sink', o: T('Wash your face in the bathroom', 'تو حمام صورتت رو بشور'), t: ['sink'], on: S => S.say(l.e2) },
      { id: 'mirror', o: T('...', '...'), f: S => S.vars.mir, on: S => { S.vars.mir = 0; S.light(1, 1, 2); S.scare('mirror', 3.2, 9.5, 20.9, { r: 1.7, yaw: 0, nof: 1, fn: S => { S.light(0, 1, 1); S.npcOff(); S.say(l.f1, l.f2); S.after(2.5, S => S.vars.mir = 1); } }); } },
      { id: 'torch', o: T('It is pitch black. Find the flashlight in your bag.', 'همه‌جا تاریکه. چراغ‌قوه رو از کیف بردار.'), t: ['torch'], on: S => { S.sayS(l.g1); S.sayC(l.g2); } },
      { id: 'r8', o: T('Something is knocking inside Room 8. Look.', 'یکی از داخل اتاق ۸ در می‌زنه. نگاه کن.'), t: ['r8n'], on: S => { S.say(l.q1, l.q2); S.snd('knock', 13.5, 20, 1); }, tick: S => { if (S.tick % 210 === 0 && !(S.ent[S.L.id.d_room8.i] & 1)) S.snd('knock', 13.5, 20, 1); }, done: S => S.say(l.q3, l.q4) },
      { id: 'try', o: T('Go back and open the front door', 'برگرد و در ورودی رو باز کن'), t: ['tryDoor'], on: S => { S.setId('entr', 2); } },
      { id: 'key', o: T('Find the office key: search the lounge, the open rooms and the restroom', 'کلید دفتر رو پیدا کن: سالن انتظار، اتاق‌های باز و سرویس بهداشتی رو بگرد'), bag: [['keyOffice', 1]], on: S => { S.say(l.h1); S.sayS(l.h2, l.h3); S.sayC(l.h4); S.say(l.h5); S.after(25, S => S.snd('thud', 9, 15, .8)); S.after(48, S => S.snd('knock', 4.5, 18, .9)); } },
      { id: 'office', o: T('Enter the office behind reception', 'برو تو دفتر پشت پذیرش'), room: 'office' },
      { id: 'icom', o: T('Use the intercom', 'از آیفون استفاده کن'), t: ['icom'], on: S => S.say(l.i1) },
      { id: 'hide1', o: T('HIDE. Stay silent until he leaves.', 'قایم شو. تا نرفته صدات درنیاد.'), w: 38, on: S => { S.say(l.i2, l.i3, l.i4); S.after(9, S => { S.mgr(3, 19, MS.LISTEN); S.m.tx = 23; S.m.tz = 17.4; S.m.alert = 0; S.snd('creak', 16, 19); }); S.after(29, S => { if (S.m.st < 3) { S.m.st = MS.LISTEN; S.m.tx = 33; S.m.tz = 14.5; S.m.rp = 0; } }); } },
      { id: 'aph', o: T('A phone is ringing in the restroom. Silence it before he comes!', 'یه گوشی تو سرویس بهداشتی زنگ می‌خوره. قبل از اومدنش خفه‌ش کن!'), t: ['aph'], on: S => { S.sayS(l.r1); S.sayC(l.r1c); S.say(l.r2); }, tick: S => { if (S.tick % 120 === 0) { S.sndE('mbox', 'aph', .8); if (S.sT > 40) S.noise(31.4, 11.5, 12); } }, done: S => S.say(l.r3) },
      { id: 'crow', o: T('Sneak to the storage room. Crouch to stay quiet.', 'یواش برو انباری. خم شو تا صدات نیاد.'), t: ['crow'], on: S => S.say(l.j1, l.j2) },
      { id: 'boards', o: T('Pry open Room 5', 'در اتاق ۵ رو با دیلم باز کن'), room: 'room5', on: S => S.say(l.k1), done: S => S.say(l.k2) },
      { id: 'clues', o: T('Find the three numbers of the safe (Room 5, office, lounge)', 'سه رقم گاوصندوق رو پیدا کن (اتاق ۵، دفتر، سالن انتظار)'), t: ['c1', 'c2', 'c3'], rooms: 1, on: S => S.after(4, S => S.scare('closet', 3, 2.6, 14.1, { yaw: -PI / 2, r: 2.2 })) },
      { id: 'safe', o: T('Open the office safe', 'گاوصندوق دفتر رو باز کن'), t: ['safe'], on: S => S.say(l.m1) },
      { id: 'phone', o: T('Answer the ringing phone at reception!', 'جواب تلفن پذیرش رو بده!'), t: ['phone'], on: S => { S.say(l.n1, l.n2); S.vars.ring = 0; }, tick: (S, dt) => { S.vars.ring -= dt; if (S.vars.ring <= 0) { S.vars.ring = 5; S.sndE('phone', 'phone'); const c = S.sT % 75, m = S.m; if (c > 24 && c < 40) S.noise(24.6, 20.2, 14); else if (c > 48 && m.on && m.st < MS.CHASE) { /* he loses interest and wanders off, so there is always a way to the phone */ m.cool = 14; m.far = 28; m.alert = 0; m.ns = 0; if (m.st !== MS.PATROL) { m.st = MS.PATROL; m.t = 9; m.pn = 0; } } } } },
      { id: 'down', o: T('Unlock the basement stairs (service corridor)', 'در راه‌پله‌ی زیرزمین رو باز کن (راهروی خدمات)'), room: 'stairs', all: 1, on: S => { S.say(l.o1, l.o2, l.o3); S.scare('phone', .1, 24.6, 20, { r: 2, dmg: 8, nof: 1 }); }, done: S => { S.say(l.p1); S.mgrOff(); } },
    ],
  });
}

/* ═════════════ CHAPTER 2 - THE FLOODED BASEMENT ═════════════ */
{
  const l = {
    a1: Ln(1, 'The whole basement is under water.', 'کل زیرزمین زیر آبه.'), a2: Ln(1, 'Every step splashes. Go slow, or he will hear.', 'هر قدم شلپ‌شلپ می‌کنه. آروم برو، وگرنه می‌شنوه.'), a3: Ln(2, '(radio) Saman... I hear water. Are you close?', '(بی‌سیم) سامان... صدای آب میاد. نزدیکی؟'), a4: Ln(2, 'Stay on the dry parts when you can.', 'تا می‌تونی از جاهای خشک برو.'),
    b1: Ln(1, 'The drain valve has no wheel. Someone took it off.', 'شیر تخلیه فلکه نداره. یکی درش آورده.'), c1: Ln(0, 'The water drops with a long, tired groan. In the pump room, shelves rise out of the dark.', 'آب با یه ناله‌ی طولانی پایین می‌ره. تو اتاق پمپ، قفسه‌ها از دل تاریکی بیرون میان.'), c2: Ln(1, 'Something else is moving in the water. That was not me.', 'یه چیز دیگه هم تو آب تکون می‌خوره. من نبودم.'),
    d1: Ln(1, 'Three fuses. Good.', 'سه تا فیوز. خوبه.'), d2: Ln(1, 'The fuse room is locked. That note said the key went down the cistern drain.', 'اتاق فیوز قفله. تو اون یادداشت نوشته بود کلید افتاده تو چاهک آب‌انبار.'), e1: Ln(1, 'The pump will be loud. Very loud. Start it and hide.', 'پمپ سروصدا داره. خیلی زیاد. روشنش کن و قایم شو.'), e1c: Ln(2, 'One of us starts it, the other watches the door.', 'یکیمون روشنش کنه، اون یکی حواسش به در باشه.'), e2: Ln(3, 'Who... woke... the machine?', 'کی... دستگاه رو... بیدار کرد؟'),
    f1: Ln(1, 'The cistern is empty. The key should be there.', 'آب‌انبار خالی شد. کلید باید اونجا باشه.'), g1: Ln(1, 'Four breakers. The order matters. The archive must have the plan.', 'چهار تا کلید برق. ترتیبش مهمه. نقشه‌ش باید تو بایگانی باشه.'), h1: Ln(0, 'The lights come on. Then a cable falls, and the water starts to sing.', 'چراغ‌ها روشن می‌شن. بعد یه کابل می‌افته و آب شروع می‌کنه به وزوز.'), h2: Ln(1, 'The north tunnel is live! Listen to the buzz. Cross when it stops.', 'تونل شمالی برق داره! به وزوزش گوش کن. وقتی قطع شد رد شو.'),
    i1: Ln(1, 'The service door is hydraulic. It needs boiler pressure.', 'در خدمات هیدرولیکیه. فشار دیگ بخار رو می‌خواد.'), j1: Ln(1, 'Pressure is up. The door will take a while to open. He will hear the pipes.', 'فشار رسید. در یه کم طول می‌کشه باز شه. اون صدای لوله‌ها رو می‌شنوه.'), k1: Ln(1, 'It is open. The service stairs, behind the fuse room.', 'باز شد. پله‌های خدمات، پشت اتاق فیوز.'), k2: Ln(0, 'Dust falls from the ceiling. The pipes above you creak under a weight.', 'از سقف خاک می‌ریزه. لوله‌های بالای سرت زیر یه وزنی ناله می‌کنن.'), z1: Ln(2, '(radio) He writes our names again and again. He says the book must be full. Room thirteen, Saman. He keeps saying room thirteen.', '(بی‌سیم) هی اسم ما رو می‌نویسه. می‌گه دفتر باید پر بشه. اتاق سیزده، سامان. همش می‌گه اتاق سیزده.'), z1c: Ln(2, 'Somebody is walking up there. Thirteen steps, then nothing. Then thirteen again.', 'یکی اون بالا داره راه می‌ره. سیزده قدم، بعد هیچی. بعد دوباره سیزده تا.'), z2: Ln(1, 'The stairs go up to the guest floor. Room thirteen is up there.', 'پله‌ها می‌رن طبقه‌ی مهمان‌ها. اتاق سیزده اون بالاست.'),
  };
  const col = [T('RED', 'قرمز'), T('YELLOW', 'زرد'), T('BLUE', 'آبی'), T('GREEN', 'سبز')], cn = [T('Red breaker', 'کلید قرمز'), T('Yellow breaker', 'کلید زرد'), T('Blue breaker', 'کلید آبی'), T('Green breaker', 'کلید سبز')];
  const nt = {
    a: [T('Maintenance log', 'دفتر تعمیرات'), T('Day 3 of rain. Took the wheel off the drain valve and put it with the tools or the stored luggage, so that he cannot empty the cistern again. Things come out when he does.\n\nThe fuse-room key fell into the cistern drain. Good. Let it stay there.', 'روز سوم بارون. فلکه‌ی شیر تخلیه رو درآوردم و گذاشتم پیش ابزارها یا چمدون‌های انباری، که دیگه نتونه آب‌انبار رو خالی کنه. هر وقت خالیش می‌کنه یه چیزایی میاد بیرون.\n\nکلید اتاق فیوز افتاد تو چاهک آب‌انبار. بهتر. همون‌جا بمونه.')],
    b: [T('Breaker plan', 'نقشه‌ی کلیدها'), T('Switch on in this order or the relay screams:\n\n{0} - {1} - {2} - {3}\n\n(He cannot see the colours any more. That is why he has not turned the light back on.)', 'به همین ترتیب روشن کنید، وگرنه رله جیغ می‌کشه:\n\n{0} - {1} - {2} - {3}\n\n(اون دیگه رنگ‌ها رو نمی‌بینه. واسه همین چراغ‌ها رو روشن نکرده.)')],
    c: [T('Wet luggage tag', 'برچسب چمدان خیس'), T('Family Karimi - Room 11 - two adults, one child\n"Leave the bags downstairs, the manager said. It is only one night."', 'خانواده‌ی کریمی - اتاق ۱۱ - دو بزرگسال، یک کودک\n«مدیر گفت کیف‌ها رو بذارید پایین. فقط یه شبه.»')],
    d: [T('Letter, never sent', 'نامه‌ی فرستاده‌نشده'), T('Mother, I have a good job. I only have to keep the guests quiet. They say I have a gift: I can hear a tap dripping three floors down. I can hear a heart. When it rains I hear all of them at once, and I cannot make them stop.\n- Yaghoub', 'مادر، کار خوبی پیدا کردم. فقط باید مهمان‌ها رو ساکت نگه دارم. می‌گن استعداد دارم: صدای چکه‌ی شیر رو از سه طبقه پایین‌تر می‌شنوم. صدای قلب رو هم می‌شنوم. وقتی بارون میاد، صدای همه‌شون رو با هم می‌شنوم و نمی‌تونم ساکتشون کنم.\n- یعقوب')],
  };
  CH.push({
    title: T('Flood', 'سیلاب'), sub: T('The flooded basement', 'زیرزمین آب‌گرفته'), W: 48, H: 40, start: [[21.6, 36.8, 0], [23, 36.8, 0]],
    build(L, R) {
      const wet = { water: .5, f: 'conc', wl: 'brick', c: 'conc', surf: 'concrete' }, dry = { f: 'conc', wl: 'conc', c: 'conc', surf: 'concrete', wet: .5 };
      L.room('stairs', 20, 34, 5, 5, { n: N.stairs, ...dry, patrol: 0 }); L.room('tunS', 4, 31, 40, 3, { n: N.tunnel, ...wet }); L.room('tunW', 1, 17, 3, 17, { n: N.tunnel, ...wet }); L.room('tunE', 44, 17, 3, 17, { n: N.tunnel, ...wet }); L.room('tunN', 4, 17, 40, 3, { n: N.tunnel, ...wet });
      L.room('store', 4, 20, 8, 11, { n: N.storage, ...wet, water: .35 }); L.room('boiler', 14, 20, 11, 11, { n: N.boiler, ...dry }); L.room('pump', 27, 20, 8, 11, { n: N.pump, ...wet, water: .9 }); L.room('work', 36, 20, 8, 11, { n: N.work, ...dry });
      L.room('fuse', 20, 9, 8, 8, { n: N.fuse, ...dry, patrol: 0 }); L.room('cist', 4, 5, 14, 12, { n: N.cistern, ...wet, water: .8, wl: 'conc' }); L.room('arch', 30, 8, 9, 9, { n: N.archive, ...dry, f: 'wood', surf: 'wood' }); L.room('cellar', 40, 8, 7, 9, { n: N.cellar, ...wet, water: .3 }); L.room('exit', 22, 3, 5, 6, { n: N.stairs, ...dry, patrol: 0 });
      L.open(22, 34, 'N', 1); L.open(4, 31, 'W', 3); L.open(44, 31, 'W', 3); L.open(4, 17, 'W', 3); L.open(44, 17, 'W', 3); L.open(7, 31, 'N', 2); L.door('dSt', 7, 20, 'N', { style: 3 }); L.door('dBo', 18, 31, 'N', { style: 3 }); L.door('dBo2', 18, 20, 'N', { style: 3 }); L.open(30, 31, 'N', 2); L.door('dPu', 30, 20, 'N', { style: 3 }); L.door('dWo', 39, 31, 'N', { style: 3 }); L.door('dWo2', 39, 20, 'N', { style: 3 });
      L.door('dFu', 23, 17, 'N', { style: 3, lock: 'keyFuse' }); L.open(10, 17, 'N', 2); L.door('dAr', 34, 17, 'N', { style: 0 }); L.door('dCe', 42, 17, 'N', { style: 3 }); L.door('dEx', 24, 9, 'N', { style: 3 }); L.id.dEx.st = 2;
      L.way(22.5, 31, 0, [['boiler', 'L'], ['storage', 'L'], ['cistern', 'L'], ['pump', 'R'], ['work', 'R'], ['archive', 'R']]); L.way(1, 32.5, 1, [['cistern', 'R'], ['fuse', 'R']]); L.way(47, 32.5, 3, [['cellar', 'L'], ['archive', 'L'], ['fuse', 'L']]);
      L.way(26, 20, 2, [['pump', 'L'], ['archive', 'L'], ['work', 'L'], ['cellar', 'L'], ['boiler', 'R'], ['storage', 'R'], ['cistern', 'R']]); L.way(2.5, 17, 0, [['cistern', 'R'], ['fuse', 'R'], ['pump', 'R']]); L.way(45.5, 17, 0, [['cellar', 'L'], ['archive', 'L'], ['fuse', 'L']]);
      L.prop('pipes', 24.8, 36, 3); L.lamp(22.5, 36, { i: .8, r: 6, g: 1, c: [1, .6, .3] });
      /* lights: mains (come on after the fuses) + weak emergency */
      for (const [x, z] of [[8, 32.5], [16, 32.5], [24, 32.5], [32, 32.5], [40, 32.5], [2.5, 21], [2.5, 28], [45.5, 21], [45.5, 28], [8, 18.5], [16, 18.5], [24, 18.5], [32, 18.5], [40, 18.5]]) L.lamp(x, z, { i: 1.15, r: 6.5, c: [.95, 1, .8] });
      for (const [x, z] of [[8, 25], [19, 25], [31, 25], [40, 25], [24, 13], [8, 11], [14, 11], [34, 12], [43.5, 12]]) L.lamp(x, z, { i: 1.4, r: 8, c: [1, .85, .6] }); for (const [x, z] of [[12, 31.4], [26, 33.6], [3.6, 24], [44.4, 25], [27, 17.4], [12, 19.6], [36, 19.6]]) redLamp(L, x, z); L.lamp(24.5, 5.5, { i: 1, r: 6, g: 1, c: [.7, .9, 1] });
      /* storage cages */
      for (const [x, z] of [[6.2, 24], [9.8, 26.5]]) L.prop('cage', x, z, 0); L.cont('boxes', 5, 21, 0, 'A'); L.cont('crate', 11.3, 22.6, 3, 'A'); L.cont('boxes', 5, 28.4, 1, 'A'); L.cont('shelf', 11.6, 29, 3, 'A'); L.cont('crate', 9.8, 27.5, 0, 'B'); L.hide('locker', 4.4, 25.5, 1); L.prop('barrel', 10.9, 20.6); note(L, 'n3', 5, 21.2, ...nt.c, { y: 1.1 });
      /* boiler */
      L.prop('boiler', 17, 24, 0); L.prop('boiler', 22, 24, 0); L.prop('column', 19.5, 28.6); L.cont('crate', 24.4, 30.3, 3, 'B'); L.cont('shelf', 14.4, 28, 1, 'B'); L.hide('locker', 24.6, 27.4, 3); L.prop('pipes', 15, 20.15, 0); L.prop('pipes', 21, 20.15, 0); L.ent('gauge', 'press', 19.5, 23.4, { n: T('Hold: build pressure. Release in the green.', 'نگه دار: فشار بساز. تو ناحیه‌ی سبز ول کن.'), gate: 'press', lo: .72, hi: .88, rate: .2, n0: 3, y: 1.3, noise: 5, bn: 11, ok: 'steam', bad: 'steam', mesh: 'gauge', show: 1 }); L.id.press.n = 3; L.id.press.lab = T('Hold, release in the green', 'نگه دار، تو سبز ول کن');
      L.zap = 'tunN'; L.tape = 1; L.names = 1; /* the flooded maze is the one chapter with a name over every door */
      /* pump room */
      L.prop('pump', 31.5, 25.6, 0); use(L, 'pumpS', 31.5, 26.3, T('Crank the pump', 'هندل پمپ رو بچرخون'), { gate: 'pumpS', hold: 4.5, hn: 6, snd: 'pumpOn', y: 1, mesh: 'crank', at: [31.5, 1, 26.06, 0] }); L.cont('shelf', 27.35, 24, 1, 'C'); L.cont('shelf', 27.35, 28, 1, 'C'); L.cont('crate', 34.4, 21, 3, 'C'); L.hide('locker', 34.65, 28.4, 3, { id: 'hPu' }); L.prop('pipes', 33, 20.15, 0); L.prop('barrel', 28, 20.7);
      /* workshop */
      L.cont('desk', 40, 24, 0, 'A'); L.cont('shelf', 43.6, 23, 3, 'A'); L.cont('shelf', 36.35, 22.4, 1, 'B'); L.hide('locker', 43.65, 28.6, 3, { id: 'hWo' }); L.prop('gen', 38, 28.2, 0); note(L, 'log', 40, 24.1, ...nt.a); L.cont('crate', 42.8, 30.4, 2, 'A'); L.ent('item', '', 36.8, 26, { item: 'bottle', y: .1, mesh: 'bottle', n: U.take });
      /* cistern */
      for (const [x, z] of [[8, 8.5], [14, 8.5], [8, 13], [14, 13]]) L.prop('column', x, z); use(L, 'drain', 4.5, 11, T('Turn the drain valve', 'شیر تخلیه رو بچرخون'), { gate: 'drain', item: 'wheel', hold: 3.5, hn: 6, snd: 'valve', y: 1.1, mesh: 'valve', v: 9 }); L.rid.pump.drain = L.id.drain.i; L.prop('pipes', 4.12, 11, 1); L.ent('item', 'kf', 11, 11, { item: 'keyFuse', gate: 'kf', y: .12, mesh: 'floatkey', at: [11, .13, 11, .3], n: U.take }); L.rid.cist.drain = L.id.pumpS.i; L.cont('crate', 17.3, 6, 3, 'C'); L.cont('crate', 5, 6, 0, 'C');
      for (const r of L.rooms) if (r.drain == null) r.drain = -1;
      /* fuse room */
      L.prop('fusebox', 20.12, 13, 1); for (let i = 0; i < 3; i++) use(L, 'f' + i, 20.4, 12.4 + i * .6, T('Insert a fuse', 'فیوز رو جا بزن'), { gate: 'fuses', item: 'fuse', eat: 1, snd: 'spark', hold: 1, y: 1.35, mesh: 'fuseslot', at: [20.21, 1.35, 12.76 + i * .24, 1] });
      const ord = R.shuffle([0, 1, 2, 3]); for (let i = 0; i < 4; i++) L.ent('seq', 'br' + i, 27.75, 11 + i * .9, { n: cn[i], g: 'br', ord: ord.indexOf(i), gate: 'break', y: 1.35, mesh: 'breaker', v: i, snd: 'switch', rot: 3 }); L.prop('panel', 27.9, 12.4, 3, { w: 3.6 }); L.cont('crate', 21, 16.3, 2, 'D'); L.hide('locker', 26.6, 16.65, 2);
      /* archive + cellar */
      L.cont('shelf', 31.2, 8.3, 0, 'D'); L.cont('shelf', 33.4, 8.3, 0, 'D'); L.cont('shelf', 38.7, 11, 3, 'D'); L.cont('desk', 33, 13, 0, 'D'); note(L, 'plan', 33, 13.1, ...nt.b, { arg: ord.map(i => ({ t: col[i] })) }); note(L, 'let', 31.4, 8.5, ...nt.d, { y: 1.4, at: [31.4, 1.24, 8.53, 0] }); L.hide('tablec', 36.6, 14.6, 0); L.prop('boxes', 30.7, 15.6, 1);
      for (const x of [41.6, 43.6, 45.6]) L.prop('hook', x, 10.5); L.cont('crate', 46.3, 15, 3, 'C'); L.cont('crate', 40.7, 9, 1, 'C'); L.cont('barrel', 46.5, 8.6, 0, 'B');
      L.prop('stairs', 25.6, 4.4, 0); redLamp(L, 24, 8.6);
      L.stash('wheel', 1, ['A']); L.stash('fuse', 3, ['B', 'C']); L.supplies(6, 3);
    },
    init(S) { S.light(0, 1, 1); },
    onItem(S, it, p) { if (it === 'fuse' && S.has('fuse') === 2) S.scare('closet', 2.6, p.x - Math.sin(p.yaw + PI) * 1.6, p.z - Math.cos(p.yaw + PI) * 1.6, { r: 1.5, yaw: p.yaw, back: 1 }); },
    steps: [
      { id: 'wade', o: T('Go down into the water', 'برو پایین تو آب'), room: 'tunS', on: S => { S.say(l.a1); S.sayS(l.a3); S.sayC(l.a4); } },
      { id: 'log', o: T('Find the maintenance log in the workshop (turn right at the stairs)', 'دفتر تعمیرات رو تو کارگاه پیدا کن (از پله‌ها برو سمت راست)'), t: ['log'], on: S => S.say(l.a2) },
      { id: 'wheel', o: T('Find the valve wheel: workshop or luggage storage', 'فلکه‌ی شیر رو پیدا کن: کارگاه یا انباری چمدان'), bag: [['wheel', 1]], on: S => { S.say(l.b1); S.after(20, S => { S.mgrFar(18); S.say(l.c2); }); } },
      { id: 'drain', o: T('Turn the drain valve in the cistern (follow the arrow boards)', 'شیر تخلیه‌ی آب‌انبار رو بچرخون (تابلوهای فلش‌دار رو دنبال کن)'), t: ['drain'] },
      { id: 'fuse3', o: T('Find 3 fuses', '۳ تا فیوز پیدا کن'), bag: [['fuse', 3]], on: S => { S.say(l.c1); if (!S.m.on) S.mgrFar(16); } },
      { id: 'pumpS', o: T('Start the pump to empty the cistern', 'پمپ رو روشن کن تا آب‌انبار خالی بشه'), t: ['pumpS'], on: S => { S.say(l.d1, l.d2, l.e1); S.sayC(l.e1c); } },
      { id: 'pumpW', o: T('Survive while the pump runs', 'تا پمپ کار می‌کنه زنده بمون'), w: 50, on: S => { S.say(l.e2); S.vars.pn = 0; }, tick: (S, dt) => { S.vars.pn -= dt; if (S.vars.pn <= 0) { S.vars.pn = 4; S.snd('pumpOn', 31.5, 25.6, .9); if (S.sT < 32) S.noise(31.5, 26.2, 40); } } },
      { id: 'kf', o: T('Take the fuse-room key from the cistern drain', 'کلید اتاق فیوز رو از چاهک آب‌انبار بردار'), t: ['kf'], on: S => S.say(l.f1) },
      { id: 'fuses', o: T('Insert the 3 fuses in the fuse room', '۳ تا فیوز رو تو اتاق فیوز جا بزن'), t: ['f0', 'f1', 'f2'] },
      { id: 'plan', o: T('Find the breaker plan in the archive', 'نقشه‌ی کلیدها رو تو بایگانی پیدا کن'), t: ['plan'], on: S => S.say(l.g1) },
      { id: 'break', o: T('Switch on the breakers in the right order', 'کلیدها رو به ترتیب درست روشن کن'), t: ['br0', 'br1', 'br2', 'br3'], on: S => { if (S.vars.s_br == null) S.vars.s_br = 0; } },
      { id: 'zapx', o: T('The water is live! Cross to the boiler room between the surges', 'آب برق داره! بین موج‌های برق رد شو و برو موتورخانه'), room: 'boiler', on: S => { S.light(1, 1, 3); S.setVar('zap', 1); S.snd('spark', 24, 18.5, 1); S.say(l.h1, l.h2); } },
      { id: 'press', o: T('Build boiler pressure 3 times', '۳ بار فشار دیگ رو بساز'), t: ['press'], on: S => S.say(l.i1) },
      { id: 'hyd', o: T('Stay alive while the service door opens', 'تا باز شدن در خدمات زنده بمون'), w: 45, on: S => { S.say(l.j1); S.setVar('zap', 0); S.noise(19.5, 23, 40); S.sayS(l.z1), S.sayC(l.z1c); }, tick: S => { if (S.tick % 160 === 0) { S.snd('steam', 19.5, 23, .8); } } },
      { id: 'out', o: T('Escape through the service stairs behind the fuse room', 'از پله‌های خدمات پشت اتاق فیوز فرار کن'), room: 'exit', all: 1, on: S => { S.setId('dEx', 0); S.snd('unlock', 24.5, 9); S.say(l.k1); S.vars.drop = 0; }, tick: S => { if (!S.vars.drop && S.near(24, 13, 2.6)) { S.vars.drop = 1; S.say(l.k2); S.mgrOff(); S.scare('drop', 2.4, 24, 13.6, { r: 1.7, chase: 1.6 }); } }, done: S => { S.mgrOff(); S.say(l.z2); } },
    ],
  });
}
