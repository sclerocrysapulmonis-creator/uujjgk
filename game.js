// Shared setup for every UUJJGK page. Load after the Appwrite SDK script.
// Public values only: never put an API key in this file.
const APPWRITE_ENDPOINT = 'https://sgp.cloud.appwrite.io/v1';
const APPWRITE_PROJECT = '6b1d21e8003e5302ac26';
const DB_ID = 'game';
const ROOMS = 'rooms';
const PLAYERS = 'players';
const MAX_PLAYERS = 5;

const { Client, Account, TablesDB, Realtime, Query, ID, Permission, Role } = Appwrite;
const client = new Client().setEndpoint(APPWRITE_ENDPOINT).setProject(APPWRITE_PROJECT);
const account = new Account(client);
const tables = new TablesDB(client);
const realtime = new Realtime(client);

const CHARACTERS = [
  { id: 'adrian', no: '01', name: 'Adrian', role: KE('FORMER SOLDIER'), age: 51, origin: KE('UNITED STATES'),
    vals: [10, 9, 5, 5, 10, 8],
    ability: KE('FIREARMS EXPERT'), abilityText: 'Uses rifles and shotguns with better aim and faster reloads.',
    bio: 'A retired soldier who checked in alone, for one night only. He has stayed at the Grand Meridian once before, years ago, with someone he no longer talks about. He asked for a room facing the old bridge, and he keeps his one bag closer than anyone needs to.',
    strength: 'Toughest in a fight: 180 HP, takes less damage, 23-damage punch. Hard to rattle. Brings a combat knife and rope.',
    weakness: 'Old knee injury: his stamina comes back slowly.' },
  { id: 'sofia', no: '02', name: 'Sofia', role: KE('TRACK ATHLETE'), age: 29, origin: KE('BRAZILIAN'),
    vals: [6, 5, 10, 7, 9, 6],
    ability: KE('ADRENALINE DASH'), abilityText: 'A burst of speed to lure zombies away or reach supplies first.',
    bio: 'She came for a holiday with her boyfriend, a trip they had planned for months. He was the first guest to fall ill. She has not stopped running since.',
    strength: 'Fastest survivor; best at scouting floors. Starts with a fully charged phone and a chocolate bar.',
    weakness: 'Light build: carries the fewest items. Can\'t punch: only weak slaps and a push.' },
  { id: 'oliver', no: '03', name: 'Oliver', role: KE('CHEF'), age: 18, origin: KE('BRITISH'),
    vals: [5, 5, 7, 6, 6, 7],
    ability: KE('HOTEL KITCHEN'), abilityText: 'Cooks meals that restore more health and buff the whole team.',
    bio: 'A teenage cooking-contest champion on a trip with four friends. He grew up around fresh ingredients and has been cooking since he was eight. He is far more easily frightened than he lets anyone see.',
    strength: 'Gets hungry and thirsty more slowly. His kitchen knife is packed in his suitcase.',
    weakness: 'Youngest of the group: loses his nerve (sanity) fast.' },
  { id: 'jerome', no: '04', name: 'Jerome', role: KE('DOCTOR'), age: 32, origin: KE('UNITED STATES'),
    vals: [6, 4, 6, 6, 6, 8],
    ability: KE('TRIAGE'), abilityText: 'Heals teammates faster and spots early signs of infection.',
    bio: 'A surgeon who came with two fellow doctors for a long-overdue weekend off. Thirty-two and firmly single, he planned to do nothing more demanding than sleep in. Now his steady hands are the best chance anyone here has.',
    strength: 'Brings his own first aid kit (10 treatments). Medkits heal twice as much in his hands.',
    weakness: 'Weak in close combat. Once his kit is used up he cannot treat anyone.' },
  { id: 'mina', no: '05', name: 'Mia', role: KE('FARMER'), age: 26, origin: KE('CHINESE AMERICAN'),
    vals: [7, 7, 6, 7, 8, 9],
    ability: KE('ROOFTOP GARDEN'), abilityText: 'Grows food on the hotel roof and crafts remedies from plants.',
    bio: 'Her grandfather treated her to a night in a grand city hotel, her first ever. She still cannot work the key card or the lift, but when everything went wrong, she was the one who stepped forward.',
    strength: 'Hardy: big stamina. Her grandfather\'s pepper spray is in her suitcase.',
    weakness: 'New to the city: slow with locks and tech.' },
  // soon: no drawings yet, so not shown or playable anywhere until the art arrives (then delete `soon`)
  { id: 'christopher', no: '06', name: 'Christopher', role: KE('PRIEST'), age: 52, origin: KE('IRISH'), lock: 'story',
    vals: [9, 10, 3, 4, 10, 9],
    ability: KE('OLD TRADE'), abilityText: 'Fights with bare hands: every punch lands for 30, and each kill steadies him instead of shaking him.',
    bio: 'A parish priest in a pressed collar. Before the collar he sold his gun to whoever paid, in wars nobody here has heard of, and it left scars over most of his body. He is fifty-two and still stronger than men half his age. He prays for the dead, and he enjoys making them that way a little too much.',
    strength: '30-damage punches, the most stamina of anyone, and a mind harder than Adrian\'s. Gets hungry and tired slowly. Killing calms him. Carries a Glock: 5 rounds, one shot every 8 seconds.',
    weakness: 'Heavy and slow: the slowest survivor, cannot sprint, and the worst at sneaking. Too long without a kill and his mind frays. Stays awake for a week, but once he sleeps he is out for three days.' },
  { id: 'kate', no: '07', name: 'Kate', role: KE('POLICE OFFICER'), age: 46, origin: KE('CANADIAN'),
    vals: [7, 7, 6, 7, 7, 8],
    ability: KE('BUILDING PLANS'), abilityText: 'Her map shows every floor of the hotel, all 20, from wherever she stands. Press B for a flying kick that floors a zombie.',
    bio: 'A police officer invited to a party in the hotel\'s function hall. She stepped out to the restroom, and when she came back the lights were out and everyone was gone. The tables are still set and the food is still warm.',
    strength: 'Kicks hard (25), and a flying kick hits for nearly twice that and knocks zombies down. Sees all 20 floors on her map.',
    weakness: 'The flying kick costs a lot of stamina and needs 6 seconds to come back. Her party dress and heels were not made for running.' },
  { id: 'noel', no: '08', name: 'Noel', role: KE('CHEMISTRY STUDENT'), age: 24, origin: '', soon: true, lock: 'chapter2',
    vals: [5, 4, 6, 6, 5, 8],
    ability: KE('LAB GENIUS'), abilityText: 'A chemistry prodigy who also knows his way around technology.',
    bio: 'A ginger university student in glasses, studying chemistry. A genius with a beaker and just as good with a circuit board. Playable from Chapter 2.',
    strength: 'Chemistry and technology.',
    weakness: 'Not a fighter.' }
];
CHARACTERS.forEach((c) => { c.full = `assets/full-${c.id}.png`; c.chibi = `assets/chibi-${c.id}.png`; });
// colored chibi drawn so far (shown beside the portrait on the select screen)
['adrian', 'jerome', 'oliver', 'mina', 'sofia', 'christopher', 'kate'].forEach((id) => { CHARACTERS.find((c) => c.id === id).chibiColor = `assets/chibi-${id}-color.png`; });
// select screen: the big picture on the torn paper. `seated` = a separate seated drawing, shown with the chibi beside it;
// without one, the standing model is shown on its own. h = height on the 720-tall screen.
// survivors that can be shown (they have drawings)
const ROSTER = CHARACTERS.filter((c) => !c.soon);
// Christopher unlocks after finishing the story; the admin can always play him.
const ADMIN_IDS = ['6b1d25a10564186dacd2'];          // Saynis AI
function isAdmin(user) { return !!user && ADMIN_IDS.includes(user.$id); }
function storyCleared(user) { return !!(user && user.prefs && user.prefs.storyCleared); }
function canPlay(c, user) { return !!c && !c.soon && (!c.lock || c.lock !== 'story' || isAdmin(user) || storyCleared(user)); }
const SELECT_ART = { adrian: { seated: true, h: 560 }, jerome: { seated: true, h: 560 }, sofia: { seated: true, h: 540 }, oliver: { seated: true, h: 560 }, mina: { seated: true, h: 560 }, christopher: { seated: true, h: 560 }, kate: { h: 600 } };
CHARACTERS.forEach((c) => { c.select = { src: `assets/select/${c.id}.png`, ...SELECT_ART[c.id] }; });
// Korean players see the survivors' names in Hangul too
if (typeof KO_ON !== 'undefined' && KO_ON) CHARACTERS.forEach((c) => { if (KO_NAMES[c.id]) c.name = KO_NAMES[c.id]; });

// ---- language: English, Thai or Korean, remembered on this device. Korean text comes from i18n-ko.js (K).
const LANG_KEY = 'uujjgk_lang';
function getLang() { try { const v = localStorage.getItem(LANG_KEY); return v === 'th' || v === 'ko' ? v : 'en'; } catch (e) { return 'en'; } }
function setLang(l) { try { localStorage.setItem(LANG_KEY, l); } catch (e) {} document.documentElement.lang = l; }
document.documentElement.lang = getLang();
// Thai text for each survivor (names stay in English)
const CHARACTERS_TH = {
  adrian: { role: K('อดีตทหาร'), origin: K('สหรัฐอเมริกา'), ability: K('ผู้เชี่ยวชาญอาวุธปืน'),
    abilityText: K('ใช้ปืนไรเฟิลและปืนลูกซองได้แม่นกว่า และบรรจุกระสุนได้เร็วกว่า'),
    bio: K('อดีตทหารที่เช็กอินมาคนเดียว และจองไว้เพียงคืนเดียว เขาเคยมาพักที่ Grand Meridian ครั้งหนึ่งเมื่อหลายปีก่อน กับใครบางคนที่เขาไม่เคยเอ่ยถึงอีกเลย เขาขอห้องที่มองเห็นสะพานเก่า และถือกระเป๋าใบเดียวของเขาไว้ใกล้ตัวเกินกว่าที่ใครจำเป็นต้องทำ'),
    strength: K('แกร่งที่สุดในการต่อสู้: 180 HP รับดาเมจน้อยลง หมัดแรง 23 และไม่หวั่นไหวง่าย พกมีดสงครามกับเชือกมาด้วย'),
    weakness: K('แผลเก่าที่หัวเข่า: Stamina ฟื้นตัวช้า') },
  sofia: { role: K('นักวิ่งลู่'), origin: K('บราซิล'), ability: K('พลังอะดรีนาลีน'),
    abilityText: K('เร่งความเร็วชั่วขณะ เพื่อล่อซอมบี้ออกไป หรือไปถึงเสบียงก่อนใคร'),
    bio: K('เธอมาเที่ยวพักผ่อนกับแฟนหนุ่ม ทริปที่ทั้งคู่วางแผนกันมาหลายเดือน แต่เขากลับเป็นแขกคนแรกที่ล้มป่วย และตั้งแต่วันนั้น เธอก็ไม่เคยหยุดวิ่งอีกเลย'),
    strength: K('เร็วที่สุดในทีม สำรวจแต่ละชั้นได้ดีที่สุด เริ่มมามีมือถือแบตเต็มและช็อกโกแลต 1 แท่ง'),
    weakness: K('ตัวเล็กเบา: ถือของได้น้อยที่สุด ต่อยไม่ได้ ตบได้เบาๆ กับผลักเท่านั้น') },
  oliver: { role: K('เชฟ'), origin: K('อังกฤษ'), ability: K('ครัวโรงแรม'),
    abilityText: K('ทำอาหารที่ฟื้นพลังชีวิตได้มากกว่า และเสริมพลังให้ทั้งทีม'),
    bio: K('แชมป์รายการแข่งทำอาหารวัยรุ่น ที่มาเที่ยวกับเพื่อนอีกสี่คน เขาโตมากับวัตถุดิบสด ๆ และเริ่มจับตะหลิวตั้งแต่อายุแปดขวบ แต่จริง ๆ แล้ว เขาขวัญอ่อนกว่าที่ใครจะคิด'),
    strength: K('หิวข้าวและหิวน้ำช้ากว่าคนอื่น มีดทำครัวของเขาอยู่ในกระเป๋าเดินทาง'),
    weakness: K('อายุน้อยที่สุดในกลุ่ม: ขวัญเสียง่าย ค่าสติลดเร็ว') },
  jerome: { role: K('แพทย์'), origin: K('สหรัฐอเมริกา'), ability: K('คัดแยกผู้ป่วย'),
    abilityText: K('รักษาเพื่อนร่วมทีมได้เร็วขึ้น และสังเกตอาการติดเชื้อได้ตั้งแต่เนิ่น ๆ'),
    bio: K('ศัลยแพทย์ที่มากับเพื่อนหมออีกสองคน เพื่อพักผ่อนสุดสัปดาห์ที่รอคอยมานาน อายุสามสิบสอง โสดสนิท ตั้งใจว่าจะไม่ทำอะไรหนักไปกว่าการนอนตื่นสาย แต่ตอนนี้ มือที่นิ่งของเขาคือความหวังที่ดีที่สุดของทุกคนที่นี่'),
    strength: K('พกกล่องพยาบาลของตัวเองมา (ใช้ได้ 10 ครั้ง) และชุดปฐมพยาบาลฮีลได้มากเป็นสองเท่าเมื่ออยู่ในมือเขา'),
    weakness: K('อ่อนในการต่อสู้ระยะประชิด และเมื่อกล่องพยาบาลหมด เขาจะรักษาใครไม่ได้อีก') },
  mina: { role: K('ชาวไร่'), origin: K('อเมริกันเชื้อสายจีน'), ability: K('สวนบนดาดฟ้า'),
    abilityText: K('ปลูกอาหารบนดาดฟ้าโรงแรม และทำยาจากพืช'),
    bio: K('คุณปู่พาเธอมาพักโรงแรมหรูในเมืองเป็นครั้งแรกในชีวิต เธอยังใช้คีย์การ์ดกับลิฟต์ไม่ค่อยเป็น แต่เมื่อทุกอย่างเลวร้ายลง เธอคือคนที่ก้าวออกไปข้างหน้า'),
    strength: K('อึด: Stamina เยอะ สเปรย์พริกไทยที่ปู่ให้อยู่ในกระเป๋าเดินทาง'),
    weakness: K('ไม่คุ้นกับเมืองใหญ่: ช้าเรื่องกุญแจและเทคโนโลยี') },
  christopher: { role: K('บาทหลวง'), origin: K('ไอร์แลนด์'), ability: K('งานเก่า'),
    abilityText: K('สู้ด้วยมือเปล่า หมัดธรรมดาแรง 30 และทุกครั้งที่ฆ่า เขากลับใจนิ่งขึ้นแทนที่จะขวัญเสีย'),
    bio: K('บาทหลวงประจำโบสถ์ในชุดคอปกขาวเรียบกริบ ก่อนจะสวมคอปกนั้น เขาเคยเป็นทหารรับจ้างที่ขายฝีมือให้ใครก็ได้ที่จ่ายเงิน ในสงครามที่ไม่มีใครที่นี่เคยได้ยินชื่อ และมันทิ้งแผลไว้ทั่วร่างของเขา อายุห้าสิบสองแต่ยังแรงเยอะกว่าคนวัยครึ่งหนึ่งของเขา เขาสวดให้คนตาย และสนุกกับการทำให้พวกมันตายมากไปหน่อย'),
    strength: K('หมัดแรง 30 Stamina มากที่สุดในทีม สติแข็งกว่า Adrian หิวช้าและเหนื่อยช้า ยิ่งฆ่ายิ่งใจนิ่ง พกปืน Glock 5 นัด ยิงได้ทุก 8 วินาที'),
    weakness: K('ตัวหนัก ขยับช้าที่สุด Sprint ไม่ได้ ย่องเงียบได้แย่ที่สุด ถ้าไม่ได้ฆ่าซอมบี้นานๆ สติจะลด อยู่ได้ทั้งอาทิตย์โดยไม่นอน แต่ถ้านอนต้องหลับติดกัน 3 วัน') },
  kate: { role: K('ตำรวจ'), origin: K('แคนาดา'), ability: K('แปลนอาคาร'),
    abilityText: K('แผนที่ของเธอดูได้ทุกชั้นของโรงแรม ครบทั้ง 20 ชั้น ไม่ว่าจะยืนอยู่ตรงไหน กด B เพื่อโดดเตะให้ซอมบี้ล้ม'),
    bio: K('ตำรวจหญิงที่ถูกชวนมางานเลี้ยงในห้องจัดเลี้ยงของโรงแรม เธอออกไปเข้าห้องน้ำ พอกลับมาไฟก็ดับและทุกคนก็หายไปหมด โต๊ะยังจัดไว้ อาหารยังอุ่นอยู่'),
    strength: K('เตะแรง (25) โดดเตะแรงเกือบสองเท่าและทำให้ซอมบี้ล้ม ดูแผนที่ได้ทั้ง 20 ชั้น'),
    weakness: K('โดดเตะใช้ Stamina เยอะ และต้องรอ 6 วินาทีถึงจะเตะได้อีก ชุดงานเลี้ยงกับรองเท้าส้นสูงไม่เหมาะกับการวิ่ง') },
  noel: { role: K('นักศึกษาเคมี'), origin: '', ability: K('อัจฉริยะห้องแล็บ'),
    abilityText: K('อัจฉริยะด้านเคมี และเก่งเรื่องเทคโนโลยี'),
    bio: K('หนุ่มผมส้มใส่แว่น นักศึกษามหาลัยสาขาวิทย์เคมี เก่งทั้งเรื่องสารเคมีและเทคโนโลยี เล่นได้ตั้งแต่ Chapter 2'),
    strength: K('เคมีและเทคโนโลยี'),
    weakness: K('ไม่ถนัดการต่อสู้') }
};
// the survivor's text in the chosen language
function localize(c) { return c && getLang() !== 'en' ? { ...c, ...CHARACTERS_TH[c.id] } : c; }
// small EN · ไทย · 한국어 switch: each tap moves to the next language and reloads the page in it
const LANGS = [['en', 'EN'], ['th', 'ไทย'], ['ko', '한국어']];
function langLabel(cur) { return LANGS.map(([k, n]) => k === cur ? '<b>' + n + '</b>' : n).join(' · '); }
function langToggle() {
  const b = document.createElement('button');
  b.className = 'langbtn'; b.type = 'button';
  b.innerHTML = langLabel(getLang()); b.setAttribute('aria-label', 'Language / ภาษา / 언어');
  b.addEventListener('click', () => { const i = LANGS.findIndex(([k]) => k === getLang()); setLang(LANGS[(i + 1) % LANGS.length][0]); location.reload(); });
  return b;
}

// Rows may arrive flat or with their columns under `data`, depending on the source.
function flat(row) { return row && row.data ? { ...row, ...row.data } : row; }

function isUniqueError(e) {
  return e && (e.code === 409 || /unique|already exists/i.test(e.type || e.message || ''));
}

// Signed-in user, or send them to the login page.
async function requireUser() {
  try { return await account.get(); }
  catch (e) { location.href = 'login.html'; throw e; }
}

function getProfile(user) {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('uujjgk_profile') || 'null'); } catch (e) {}
  if (!p || p.userId !== user.$id) p = { userId: user.$id, name: user.name || 'Survivor', avatar: null };
  return p;
}

function normalizeCode(s) { return (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I
  let out = '';
  const buf = new Uint32Array(6);
  crypto.getRandomValues(buf);
  buf.forEach((n) => { out += chars[n % chars.length]; });
  return out;
}

async function findRoom(code) {
  const res = await tables.listRows({ databaseId: DB_ID, tableId: ROOMS, queries: [Query.equal('code', code), Query.limit(1)] });
  return res.rows.length ? flat(res.rows[0]) : null;
}

async function listPlayers(code) {
  const res = await tables.listRows({
    databaseId: DB_ID, tableId: PLAYERS,
    queries: [Query.equal('code', code), Query.orderAsc('slot'), Query.limit(MAX_PLAYERS + 5)]
  });
  return res.rows.map(flat);
}

async function createRoom(user) {
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    try {
      await tables.createRow({
        databaseId: DB_ID, tableId: ROOMS, rowId: ID.unique(),
        data: { code, hostId: user.$id, status: 'lobby' },
        permissions: [Permission.update(Role.user(user.$id)), Permission.delete(Role.user(user.$id))]
      });
      return code;
    } catch (e) { if (!isUniqueError(e)) throw e; }
  }
  throw new Error(KE('Could not create a room code. Please try again.'));
}

// Take the lowest free slot. The database refuses a slot someone else just took, so retry.
async function joinRoom(code, user, profile) {
  const room = await findRoom(code);
  if (!room) throw new Error(KE('No room with code ') + code + '. Check the code and try again.');

  for (let attempt = 0; attempt < MAX_PLAYERS + 1; attempt++) {
    const players = await listPlayers(code);
    const mine = players.find((p) => p.userId === user.$id);
    if (mine) return { room, me: mine };           // already a member: always let them back in
    if (room.status === 'started') throw new Error(KE('That game has already started. Only its players can rejoin.'));
    const used = new Set(players.map((p) => p.slot));
    const slot = [1, 2, 3, 4, 5].find((s) => !used.has(s));
    if (!slot) throw new Error(KE('Room ') + code + KE(' is full (5/5).'));
    try {
      const row = await tables.createRow({
        databaseId: DB_ID, tableId: PLAYERS, rowId: ID.unique(),
        data: { code, userId: user.$id, name: (profile.name || 'Survivor').slice(0, 64), avatar: profile.avatar || null, slot },
        permissions: [Permission.update(Role.user(user.$id)), Permission.delete(Role.user(user.$id))]
      });
      return { room, me: flat(row) };
    } catch (e) { if (!isUniqueError(e)) throw e; }
  }
  throw new Error(KE('Room is busy, please try again.'));
}

// Where a member of this room should go: the game itself once it has started.
function roomPage(room, code) {
  return (room && room.status === 'started' ? 'room.html' : 'select.html') + '?code=' + encodeURIComponent(code);
}

async function leaveRoom(me) {
  if (!me) return;
  try { await tables.deleteRow({ databaseId: DB_ID, tableId: PLAYERS, rowId: me.$id }); } catch (e) {}
  try { localStorage.removeItem('uujjgk_room'); } catch (e) {}
}

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'style') n.style.cssText = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach((k) => { if (k != null) n.append(k.nodeType ? k : document.createTextNode(String(k))); });
  return n;
}
