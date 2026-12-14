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
  { id: 'adrian', no: '01', name: 'Adrian', role: 'FORMER SOLDIER', age: 51, origin: 'UNITED STATES',
    vals: [10, 9, 5, 5, 10, 8],
    ability: 'FIREARMS EXPERT', abilityText: 'Uses rifles and shotguns with better aim and faster reloads.',
    bio: 'A retired soldier who checked in alone, for one night only. He has stayed at the Grand Meridian once before, years ago, with someone he no longer talks about. He asked for a room facing the old bridge, and he keeps his one bag closer than anyone needs to.',
    strength: 'Toughest in a fight: 180 HP, takes less damage, 23-damage punch. Hard to rattle.',
    weakness: 'Old knee injury: his stamina comes back slowly.' },
  { id: 'sofia', no: '02', name: 'Sofia', role: 'TRACK ATHLETE', age: 29, origin: 'BRAZILIAN',
    vals: [6, 5, 10, 7, 9, 6],
    ability: 'ADRENALINE DASH', abilityText: 'A burst of speed to lure zombies away or reach supplies first.',
    bio: 'She came for a holiday with her boyfriend, a trip they had planned for months. He was the first guest to fall ill. She has not stopped running since.',
    strength: 'Fastest survivor; best at scouting floors.',
    weakness: 'Light build: carries the fewest items.' },
  { id: 'oliver', no: '03', name: 'Oliver', role: 'CHEF', age: 18, origin: 'BRITISH',
    vals: [5, 5, 7, 6, 6, 7],
    ability: 'HOTEL KITCHEN', abilityText: 'Cooks meals that restore more health and buff the whole team.',
    bio: 'A teenage cooking-contest champion on a trip with four friends. He grew up around fresh ingredients and has been cooking since he was eight. He is far more easily frightened than he lets anyone see.',
    strength: 'Good with knives; gets hungry and thirsty more slowly.',
    weakness: 'Youngest of the group: loses his nerve (sanity) fast.' },
  { id: 'jerome', no: '04', name: 'Jerome', role: 'DOCTOR', age: 32, origin: 'UNITED STATES',
    vals: [6, 4, 6, 6, 6, 8],
    ability: 'TRIAGE', abilityText: 'Heals teammates faster and spots early signs of infection.',
    bio: 'A surgeon who came with two fellow doctors for a long-overdue weekend off. Thirty-two and firmly single, he planned to do nothing more demanding than sleep in. Now his steady hands are the best chance anyone here has.',
    strength: 'Medkits heal twice as much in his hands; keeps a cool head.',
    weakness: 'Weak in close combat; avoids fights.' },
  { id: 'mina', no: '05', name: 'Mia', role: 'FARMER', age: 26, origin: 'CHINESE AMERICAN',
    vals: [7, 7, 6, 7, 8, 9],
    ability: 'ROOFTOP GARDEN', abilityText: 'Grows food on the hotel roof and crafts remedies from plants.',
    bio: 'Her grandfather treated her to a night in a grand city hotel, her first ever. She still cannot work the key card or the lift, but when everything went wrong, she was the one who stepped forward.',
    strength: 'Hardy: big stamina, second only to Adrian.',
    weakness: 'New to the city: slow with locks and tech.' }
];
CHARACTERS.forEach((c) => { c.full = `assets/full-${c.id}.png`; c.chibi = `assets/chibi-${c.id}.png`; });
// colored chibi drawn so far (shown beside the portrait on the select screen)
['adrian', 'jerome', 'oliver', 'mina', 'sofia'].forEach((id) => { CHARACTERS.find((c) => c.id === id).chibiColor = `assets/chibi-${id}-color.png`; });
// select screen: the big picture on the torn paper. `seated` = a separate seated drawing, shown with the chibi beside it;
// without one, the standing model is shown on its own. h = height on the 720-tall screen.
const SELECT_ART = { adrian: { seated: true, h: 560 }, jerome: { seated: true, h: 560 }, sofia: { seated: true, h: 540 }, oliver: { seated: true, h: 560 }, mina: { seated: true, h: 560 } };
CHARACTERS.forEach((c) => { c.select = { src: `assets/select/${c.id}.png`, ...SELECT_ART[c.id] }; });

// ---- language: English or Thai, remembered on this device
const LANG_KEY = 'uujjgk_lang';
function getLang() { try { return localStorage.getItem(LANG_KEY) === 'th' ? 'th' : 'en'; } catch (e) { return 'en'; } }
function setLang(l) { try { localStorage.setItem(LANG_KEY, l); } catch (e) {} document.documentElement.lang = l; }
document.documentElement.lang = getLang();
// Thai text for each survivor (names stay in English)
const CHARACTERS_TH = {
  adrian: { role: 'อดีตทหาร', origin: 'สหรัฐอเมริกา', ability: 'ผู้เชี่ยวชาญอาวุธปืน',
    abilityText: 'ใช้ปืนไรเฟิลและปืนลูกซองได้แม่นกว่า และบรรจุกระสุนได้เร็วกว่า',
    bio: 'อดีตทหารที่เช็กอินมาคนเดียว และจองไว้เพียงคืนเดียว เขาเคยมาพักที่ Grand Meridian ครั้งหนึ่งเมื่อหลายปีก่อน กับใครบางคนที่เขาไม่เคยเอ่ยถึงอีกเลย เขาขอห้องที่มองเห็นสะพานเก่า และถือกระเป๋าใบเดียวของเขาไว้ใกล้ตัวเกินกว่าที่ใครจำเป็นต้องทำ',
    strength: 'แกร่งที่สุดในการต่อสู้: 180 HP รับดาเมจน้อยลง หมัดแรง 23 และไม่หวั่นไหวง่าย',
    weakness: 'แผลเก่าที่หัวเข่า: Stamina ฟื้นตัวช้า' },
  sofia: { role: 'นักวิ่งลู่', origin: 'บราซิล', ability: 'พลังอะดรีนาลีน',
    abilityText: 'เร่งความเร็วชั่วขณะ เพื่อล่อซอมบี้ออกไป หรือไปถึงเสบียงก่อนใคร',
    bio: 'เธอมาเที่ยวพักผ่อนกับแฟนหนุ่ม ทริปที่ทั้งคู่วางแผนกันมาหลายเดือน แต่เขากลับเป็นแขกคนแรกที่ล้มป่วย และตั้งแต่วันนั้น เธอก็ไม่เคยหยุดวิ่งอีกเลย',
    strength: 'เร็วที่สุดในทีม สำรวจแต่ละชั้นได้ดีที่สุด',
    weakness: 'ตัวเล็กเบา: ถือของได้น้อยที่สุด' },
  oliver: { role: 'เชฟ', origin: 'อังกฤษ', ability: 'ครัวโรงแรม',
    abilityText: 'ทำอาหารที่ฟื้นพลังชีวิตได้มากกว่า และเสริมพลังให้ทั้งทีม',
    bio: 'แชมป์รายการแข่งทำอาหารวัยรุ่น ที่มาเที่ยวกับเพื่อนอีกสี่คน เขาโตมากับวัตถุดิบสด ๆ และเริ่มจับตะหลิวตั้งแต่อายุแปดขวบ แต่จริง ๆ แล้ว เขาขวัญอ่อนกว่าที่ใครจะคิด',
    strength: 'ใช้มีดคล่อง หิวข้าวและหิวน้ำช้ากว่าคนอื่น',
    weakness: 'อายุน้อยที่สุดในกลุ่ม: ขวัญเสียง่าย ค่าสติลดเร็ว' },
  jerome: { role: 'แพทย์', origin: 'สหรัฐอเมริกา', ability: 'คัดแยกผู้ป่วย',
    abilityText: 'รักษาเพื่อนร่วมทีมได้เร็วขึ้น และสังเกตอาการติดเชื้อได้ตั้งแต่เนิ่น ๆ',
    bio: 'ศัลยแพทย์ที่มากับเพื่อนหมออีกสองคน เพื่อพักผ่อนสุดสัปดาห์ที่รอคอยมานาน อายุสามสิบสอง โสดสนิท ตั้งใจว่าจะไม่ทำอะไรหนักไปกว่าการนอนตื่นสาย แต่ตอนนี้ มือที่นิ่งของเขาคือความหวังที่ดีที่สุดของทุกคนที่นี่',
    strength: 'ชุดปฐมพยาบาลฮีลได้มากเป็นสองเท่าเมื่ออยู่ในมือเขา และใจเย็นเสมอ',
    weakness: 'อ่อนในการต่อสู้ระยะประชิด มักเลี่ยงการปะทะ' },
  mina: { role: 'ชาวไร่', origin: 'อเมริกันเชื้อสายจีน', ability: 'สวนบนดาดฟ้า',
    abilityText: 'ปลูกอาหารบนดาดฟ้าโรงแรม และทำยาจากพืช',
    bio: 'คุณปู่พาเธอมาพักโรงแรมหรูในเมืองเป็นครั้งแรกในชีวิต เธอยังใช้คีย์การ์ดกับลิฟต์ไม่ค่อยเป็น แต่เมื่อทุกอย่างเลวร้ายลง เธอคือคนที่ก้าวออกไปข้างหน้า',
    strength: 'อึด: Stamina เยอะ เป็นรองแค่ Adrian',
    weakness: 'ไม่คุ้นกับเมืองใหญ่: ช้าเรื่องกุญแจและเทคโนโลยี' }
};
// the survivor's text in the chosen language
function localize(c) { return c && getLang() === 'th' ? { ...c, ...CHARACTERS_TH[c.id] } : c; }
// small EN | ไทย switch; onChange runs after the language changes
function langToggle(onChange) {
  const b = document.createElement('button');
  b.className = 'langbtn'; b.type = 'button';
  const paint = () => { const th = getLang() === 'th'; b.innerHTML = th ? 'EN · <b>ไทย</b>' : '<b>EN</b> · ไทย'; b.setAttribute('aria-label', th ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย'); };
  b.addEventListener('click', () => { setLang(getLang() === 'th' ? 'en' : 'th'); paint(); onChange && onChange(); });
  paint();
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
  throw new Error('Could not create a room code. Please try again.');
}

// Take the lowest free slot. The database refuses a slot someone else just took, so retry.
async function joinRoom(code, user, profile) {
  const room = await findRoom(code);
  if (!room) throw new Error('No room with code ' + code + '. Check the code and try again.');

  for (let attempt = 0; attempt < MAX_PLAYERS + 1; attempt++) {
    const players = await listPlayers(code);
    const mine = players.find((p) => p.userId === user.$id);
    if (mine) return { room, me: mine };           // already a member: always let them back in
    if (room.status === 'started') throw new Error('That game has already started. Only its players can rejoin.');
    const used = new Set(players.map((p) => p.slot));
    const slot = [1, 2, 3, 4, 5].find((s) => !used.has(s));
    if (!slot) throw new Error('Room ' + code + ' is full (5/5).');
    try {
      const row = await tables.createRow({
        databaseId: DB_ID, tableId: PLAYERS, rowId: ID.unique(),
        data: { code, userId: user.$id, name: (profile.name || 'Survivor').slice(0, 64), avatar: profile.avatar || null, slot },
        permissions: [Permission.update(Role.user(user.$id)), Permission.delete(Role.user(user.$id))]
      });
      return { room, me: flat(row) };
    } catch (e) { if (!isUniqueError(e)) throw e; }
  }
  throw new Error('Room is busy, please try again.');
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
