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
  { id: 'adrian', no: '01', name: 'Adrian', role: 'SOLDIER', age: 45, origin: 'UNITED STATES',
    vals: [10, 9, 5, 5, 10, 8],
    ability: 'FIREARMS EXPERT', abilityText: 'Uses rifles and shotguns with better aim and faster reloads.',
    bio: 'Retired U.S. Army sergeant, staying at the hotel after a veterans’ reunion. He has led people through worse, or so he keeps telling himself.',
    strength: 'Toughest in a fight: 180 HP, takes less damage, 23-damage punch.',
    weakness: 'Old knee injury: his stamina comes back slowly.' },
  { id: 'sofia', no: '02', name: 'Sofia', role: 'TRACK ATHLETE', age: 29, origin: 'BRAZILIAN',
    vals: [6, 5, 10, 7, 9, 6],
    ability: 'ADRENALINE DASH', abilityText: 'A burst of speed to lure zombies away or reach supplies first.',
    bio: 'Sprinter in town for a race that was cancelled the night the outbreak hit. She is used to running toward a finish line, not away from one.',
    strength: 'Fastest survivor; best at scouting floors.',
    weakness: 'Light build: carries the fewest items.' },
  { id: 'oliver', no: '03', name: 'Oliver', role: 'CHEF', age: 18, origin: 'BRITISH',
    vals: [5, 5, 7, 6, 6, 7],
    ability: 'HOTEL KITCHEN', abilityText: 'Cooks meals that restore more health and buff the whole team.',
    bio: 'Junior chef from London, three weeks into his first job in the hotel kitchen. He knows every back corridor and service lift in the building.',
    strength: 'Good with knives; makes food last longer.',
    weakness: 'Youngest of the group: panics when cornered.' },
  { id: 'jerome', no: '04', name: 'Jerome', role: 'DOCTOR', age: 32, origin: 'UNITED STATES',
    vals: [6, 4, 6, 6, 6, 8],
    ability: 'TRIAGE', abilityText: 'Heals teammates faster and spots early signs of infection.',
    bio: 'Emergency doctor at a medical conference on the second floor. He was the first to realise the fever spreading through the lobby was something else.',
    strength: 'Medkits heal twice as much in his hands.',
    weakness: 'Weak in close combat; avoids fights.' },
  { id: 'mina', no: '05', name: 'Mia', role: 'FARMER', age: 26, origin: 'CHINESE AMERICAN',
    vals: [7, 7, 6, 7, 8, 9],
    ability: 'ROOFTOP GARDEN', abilityText: 'Grows food on the hotel roof and crafts remedies from plants.',
    bio: 'Farmer visiting the city for a trade fair. Practical and calm, she treats survival like a bad season: plan, ration, endure.',
    strength: 'Hardy; turns scraps into supplies.',
    weakness: 'New to the city: slow with locks and tech.' }
];
CHARACTERS.forEach((c) => { c.full = `assets/full-${c.id}.png`; c.chibi = `assets/chibi-${c.id}.png`; });
// colored chibi drawn so far (shown beside the portrait on the select screen)
['adrian', 'jerome', 'oliver', 'mina'].forEach((id) => { CHARACTERS.find((c) => c.id === id).chibiColor = `assets/chibi-${id}-color.png`; });
// finished select-screen art: drawn on black with the first letter of the name in white behind
['adrian', 'jerome', 'oliver', 'mina'].forEach((id) => { CHARACTERS.find((c) => c.id === id).seat = `assets/seat-${id}.png`; });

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
