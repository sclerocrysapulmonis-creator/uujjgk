// Friends: friend codes, friend requests, who is online, and room invites.
// Load after game.js on pages where the player is signed in (lobby, select, room).
//
// How it is stored (Appwrite only lets a player write rows they own, so each side keeps its own half):
//   profiles  one row per player (row id = user id): name, friend code, last seen, current room
//   friends   one row per direction: "from added to". Both directions present = friends;
//             only theirs = a request to me; only mine = waiting for them. status 'no' = I declined.
//   invites   "from invites to into room code", read by the invited player, shown for 15 minutes.
(() => {
  if (window.SANDBOX || typeof tables === 'undefined') return;
  const PROFILES = 'profiles', FRIENDS = 'friends', INVITES = 'invites';
  const ONLINE_FOR = 150;            // seconds since last heartbeat that still counts as online
  const INVITE_FOR = 15 * 60;        // invites are shown for this long
  const now = () => Math.floor(Date.now() / 1000);
  const th = () => (typeof getLang === 'function' && getLang() !== 'en');
  const T = (en, thText) => (th() ? thText : en);
  const pageCode = () => {
    const c = typeof normalizeCode === 'function' ? normalizeCode(new URLSearchParams(location.search).get('code')) : '';
    return c && c.length === 6 && /select\.html|room\.html/.test(location.pathname) ? c : '';
  };
  const DISMISSED_KEY = 'uujjgk_dismissed_invites';
  const dismissed = new Set((() => { try { return JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]'); } catch (e) { return []; } })());
  const saveDismissed = () => { try { localStorage.setItem(DISMISSED_KEY, JSON.stringify([...dismissed].slice(-80))); } catch (e) {} };

  let me = null, myProfile = null;
  let rowsMine = [], rowsTheirs = [], profiles = new Map(), roomPlayers = [];

  // ------------------------------------------------------------ styles + markup
  const css = `
  #fr-btn { position: fixed; top: 10px; right: 12px; z-index: 60; height: 34px; padding: 0 14px; border-radius: 17px; border: 1px solid #3A3A40; background: rgba(12,12,14,0.9); color: #EDE6D8; font: 600 12px Inter, system-ui, sans-serif; letter-spacing: 1px; cursor: pointer; display: flex; align-items: center; gap: 8px; }
  #fr-btn:hover { border-color: #C8101A; }
  #fr-btn .dot { width: 8px; height: 8px; border-radius: 50%; background: #5FBF77; }
  #fr-btn .badge { min-width: 18px; height: 18px; border-radius: 9px; background: #C8101A; color: #fff; font-size: 11px; display: grid; place-items: center; padding: 0 5px; }
  #fr-panel { position: fixed; top: 52px; right: 12px; z-index: 61; width: min(360px, calc(100vw - 24px)); max-height: calc(100vh - 70px); overflow: auto; background: #111114; border: 1px solid #2A2A2E; box-shadow: 0 18px 40px rgba(0,0,0,.5); color: #EDE6D8; font: 13px Inter, system-ui, sans-serif; padding: 14px; display: none; }
  #fr-panel.open { display: block; }
  #fr-panel h3 { margin: 14px 0 6px; font: 600 11px Inter, sans-serif; letter-spacing: 2px; color: #8E887C; }
  #fr-panel h3:first-child { margin-top: 0; }
  .fr-code { display: flex; align-items: center; gap: 8px; background: #1A1A1E; padding: 8px 10px; }
  .fr-code b { font: 22px "Bebas Neue", Impact, sans-serif; letter-spacing: 4px; color: #fff; flex: 1; }
  #fr-panel button { font: 600 11px Inter, sans-serif; letter-spacing: 1px; height: 28px; padding: 0 10px; border: 1px solid #4A4A50; background: transparent; color: #EDE6D8; cursor: pointer; }
  #fr-panel button.red { background: #C8101A; border-color: #C8101A; color: #fff; }
  #fr-panel button.green { background: #2E6B3E; border-color: #2E6B3E; color: #fff; }
  #fr-panel button:disabled { opacity: .45; cursor: default; }
  .fr-add { display: flex; gap: 6px; }
  .fr-add input { flex: 1; height: 32px; background: #1A1A1E; border: 1px solid #3A3A40; color: #fff; padding: 0 10px; font: 600 15px Inter, sans-serif; letter-spacing: 3px; text-transform: uppercase; }
  .fr-row { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-bottom: 1px solid #1E1E22; }
  .fr-av { width: 30px; height: 30px; border-radius: 50%; background: #3A3A40; display: grid; place-items: center; font-weight: 600; overflow: hidden; flex: none; position: relative; }
  .fr-av img { width: 100%; height: 100%; object-fit: cover; }
  .fr-av i { position: absolute; right: -1px; bottom: -1px; width: 10px; height: 10px; border-radius: 50%; border: 2px solid #111114; background: #55555C; }
  .fr-av i.on { background: #5FBF77; }
  .fr-who { flex: 1; min-width: 0; }
  .fr-who b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fr-who span { font-size: 11px; color: #8E887C; }
  .fr-empty { color: #6E6A62; font-size: 12px; padding: 4px 0; }
  .fr-msg { font-size: 12px; min-height: 16px; margin-top: 6px; color: #E0A93A; }
  #fr-toasts { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); z-index: 70; display: grid; gap: 8px; width: min(420px, calc(100vw - 24px)); }
  .fr-toast { background: #111114; border: 1px solid #C8101A; color: #EDE6D8; padding: 10px 12px; display: flex; align-items: center; gap: 10px; font: 13px Inter, system-ui, sans-serif; box-shadow: 0 12px 30px rgba(0,0,0,.5); }
  .fr-toast b { color: #fff; }
  .fr-toast div { flex: 1; }
  .fr-toast button { font: 600 11px Inter, sans-serif; letter-spacing: 1px; height: 30px; padding: 0 12px; border: 1px solid #4A4A50; background: transparent; color: #EDE6D8; cursor: pointer; }
  .fr-toast button.red { background: #C8101A; border-color: #C8101A; color: #fff; }`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);
  // in the game the corners are taken (profile card, room buttons): sit at the top middle there
  if (/room\.html/.test(location.pathname)) document.documentElement.classList.add('fr-ingame');
  if (/lobby\.html/.test(location.pathname)) document.documentElement.classList.add('fr-lobby');
  if (/select\.html/.test(location.pathname)) document.documentElement.classList.add('fr-select');   // under the hint line   // below the name / sign-out corner
  const style2 = document.createElement('style');
  style2.textContent = '.fr-ingame #fr-btn { position: static; height: 30px; } .fr-ingame #fr-panel { right: auto; } .fr-ingame #fr-toasts { top: 108px; } .fr-select #fr-btn { top: 44px; } .fr-select #fr-panel { top: 84px; } .fr-lobby #fr-btn { top: 58px; } .fr-lobby #fr-panel { top: 98px; } @media (max-width: 760px), (max-height: 500px) { .fr-ingame #fr-btn { height: 26px; font-size: 10px; padding: 0 10px; letter-spacing: 0; } }';
  document.head.append(style2);
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v); });
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };
  const btn = el('button', { id: 'fr-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'fr-panel' });
  const panel = el('div', { id: 'fr-panel', role: 'dialog', 'aria-label': KE('Friends') });
  const toasts = el('div', { id: 'fr-toasts', 'aria-live': 'polite' });
  document.body.append(btn, panel, toasts);
  // in the game the button joins the column of room buttons (before the status effects)
  const tl = document.getElementById('tl');
  if (tl) tl.insertBefore(btn, document.getElementById('moodles'));
  function placePanel() {
    if (!tl) return;
    const r = btn.getBoundingClientRect(), w = panel.offsetWidth || 360;
    panel.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
    const top = r.bottom + 6;
    if (innerHeight - top < 260) { panel.style.top = '8px'; panel.style.maxHeight = (innerHeight - 16) + 'px'; }
    else { panel.style.top = top + 'px'; panel.style.maxHeight = (innerHeight - top - 8) + 'px'; }
  }
  btn.addEventListener('click', () => { const open = !panel.classList.contains('open'); panel.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); if (open) { placePanel(); refresh(); } });
  document.addEventListener('pointerdown', (e) => { if (panel.classList.contains('open') && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) { panel.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) { panel.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } }, true);
  // keep game keys (WASD, E, space...) from firing while typing a friend code
  panel.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') e.stopPropagation(); });

  // ------------------------------------------------------------ data
  const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randomCode = () => Array.from({ length: 6 }, () => CODE_ABC[Math.floor(Math.random() * CODE_ABC.length)]).join('');
  const isOnline = (p) => p && p.seen && now() - p.seen < ONLINE_FOR;

  async function ensureProfile() {
    const pr = getProfile(me);
    try { myProfile = flat(await tables.getRow({ databaseId: DB_ID, tableId: PROFILES, rowId: me.$id })); }
    catch (e) { myProfile = null; }
    const data = { name: (pr.name || 'Survivor').slice(0, 64), avatar: pr.avatar || null, seen: now(), room: pageCode() || null };
    if (myProfile) {
      try { myProfile = flat(await tables.updateRow({ databaseId: DB_ID, tableId: PROFILES, rowId: me.$id, data })); } catch (e) {}
      return;
    }
    for (let i = 0; i < 6 && !myProfile; i++) {
      try {
        myProfile = flat(await tables.createRow({ databaseId: DB_ID, tableId: PROFILES, rowId: me.$id,
          data: { userId: me.$id, friendCode: randomCode(), ...data },
          permissions: [Permission.update(Role.user(me.$id)), Permission.delete(Role.user(me.$id))] }));
      } catch (e) { if (!isUniqueError(e)) throw e; }
    }
  }
  async function heartbeat() {
    if (!myProfile) return;
    try { myProfile = flat(await tables.updateRow({ databaseId: DB_ID, tableId: PROFILES, rowId: me.$id, data: { seen: now(), room: pageCode() || null } })); } catch (e) {}
  }

  async function loadFriends() {
    const [a, b] = await Promise.all([
      tables.listRows({ databaseId: DB_ID, tableId: FRIENDS, queries: [Query.equal('from', me.$id), Query.limit(200)] }),
      tables.listRows({ databaseId: DB_ID, tableId: FRIENDS, queries: [Query.equal('to', me.$id), Query.limit(200)] })
    ]);
    rowsMine = a.rows.map(flat); rowsTheirs = b.rows.map(flat);
    const code = pageCode();
    roomPlayers = code ? (await listPlayers(code).catch(() => [])).filter((p) => p.userId !== me.$id) : [];
    const ids = [...new Set([...rowsMine.map((r) => r.to), ...rowsTheirs.map((r) => r.from), ...roomPlayers.map((p) => p.userId)])];
    profiles = new Map();
    for (let i = 0; i < ids.length; i += 90) {
      const res = await tables.listRows({ databaseId: DB_ID, tableId: PROFILES, queries: [Query.equal('userId', ids.slice(i, i + 90)), Query.limit(100)] });
      res.rows.map(flat).forEach((p) => profiles.set(p.userId, p));
    }
  }
  function lists() {
    const mineOk = new Map(rowsMine.filter((r) => r.status !== 'no').map((r) => [r.to, r]));
    const mineNo = new Set(rowsMine.filter((r) => r.status === 'no').map((r) => r.to));
    const theirs = new Map(rowsTheirs.map((r) => [r.from, r]));
    const friends = [...mineOk.keys()].filter((id) => theirs.has(id));
    const sent = [...mineOk.keys()].filter((id) => !theirs.has(id));
    const incoming = [...theirs.keys()].filter((id) => !mineOk.has(id) && !mineNo.has(id));
    return { friends, sent, incoming, theirs, mineOk, mineNo };
  }
  const nameOf = (id) => (profiles.get(id) && profiles.get(id).name) || (rowsTheirs.find((r) => r.from === id) || {}).fromName || 'Survivor';

  async function addFriend(userId) {
    if (userId === me.$id) return T(KE('That is your own code.'), K('นี่คือโค้ดของคุณเอง'));
    const existing = rowsMine.find((r) => r.to === userId);
    try {
      if (existing) await tables.updateRow({ databaseId: DB_ID, tableId: FRIENDS, rowId: existing.$id, data: { status: 'ok' } });
      else await tables.createRow({ databaseId: DB_ID, tableId: FRIENDS, rowId: ID.unique(),
        data: { from: me.$id, to: userId, fromName: (myProfile && myProfile.name) || 'Survivor', status: 'ok' },
        permissions: [Permission.update(Role.user(me.$id)), Permission.delete(Role.user(me.$id))] });
    } catch (e) { if (!isUniqueError(e)) return e.message; }
    await refresh();
    return '';
  }
  async function addByCode(code) {
    code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) return T(KE('Friend codes have 6 characters.'), K('โค้ดเพื่อนมี 6 ตัวอักษร'));
    const res = await tables.listRows({ databaseId: DB_ID, tableId: PROFILES, queries: [Query.equal('friendCode', code), Query.limit(1)] });
    const p = res.rows.map(flat)[0];
    if (!p) return T(KE('No player with that code.'), K('ไม่พบผู้เล่นที่ใช้โค้ดนี้'));
    profiles.set(p.userId, p);
    return addFriend(p.userId);
  }
  async function setMine(userId, status) {
    const r = rowsMine.find((x) => x.to === userId);
    try {
      if (status === null) { if (r) await tables.deleteRow({ databaseId: DB_ID, tableId: FRIENDS, rowId: r.$id }); }
      else if (r) await tables.updateRow({ databaseId: DB_ID, tableId: FRIENDS, rowId: r.$id, data: { status } });
      else await tables.createRow({ databaseId: DB_ID, tableId: FRIENDS, rowId: ID.unique(),
        data: { from: me.$id, to: userId, fromName: (myProfile && myProfile.name) || 'Survivor', status },
        permissions: [Permission.update(Role.user(me.$id)), Permission.delete(Role.user(me.$id))] });
    } catch (e) {}
    await refresh();
  }
  const sentInvites = new Map();     // userId -> time, so the button shows "Invited"
  async function invite(userId) {
    const code = /select\.html/.test(location.pathname) ? pageCode() : ''; if (!code) return;
    try {
      await tables.createRow({ databaseId: DB_ID, tableId: INVITES, rowId: ID.unique(),
        data: { from: me.$id, to: userId, fromName: (myProfile && myProfile.name) || 'Survivor', code, at: now() },
        permissions: [Permission.update(Role.user(me.$id)), Permission.delete(Role.user(me.$id))] });
      sentInvites.set(userId, now());
    } catch (e) { message(e.message); }
    render();
  }
  function joinRoomCode(code) { location.href = 'lobby.html?code=' + encodeURIComponent(code) + '&join=1'; }

  // ------------------------------------------------------------ invites I receive
  const shown = new Set();
  function showInvite(inv) {
    if (!inv || inv.to !== me.$id || dismissed.has(inv.$id) || shown.has(inv.$id) || now() - inv.at > INVITE_FOR || inv.code === pageCode()) return;
    shown.add(inv.$id);
    const close = () => { dismissed.add(inv.$id); saveDismissed(); card.remove(); };
    const card = el('div', { class: 'fr-toast', role: 'alert' },
      el('div', null, el('b', null, inv.fromName || KE('A friend')), ' ' + T('invited you to room', K('ชวนคุณเข้าห้อง')) + ' ', el('b', null, inv.code)),
      el('button', { class: 'red', type: 'button', onclick: () => { close(); joinRoomCode(inv.code); } }, T(KE('JOIN'), K('เข้าห้อง'))),
      el('button', { type: 'button', 'aria-label': T(KE('Dismiss'), K('ปิด')), onclick: close }, '✕'));
    toasts.append(card);
  }
  async function loadInvites() {
    try {
      const res = await tables.listRows({ databaseId: DB_ID, tableId: INVITES, queries: [Query.equal('to', me.$id), Query.greaterThan('at', now() - INVITE_FOR), Query.limit(10)] });
      res.rows.map(flat).forEach(showInvite);
    } catch (e) {}
  }

  // ------------------------------------------------------------ panel
  let msg = '';
  function message(m) { msg = m || ''; const n = panel.querySelector('.fr-msg'); if (n) n.textContent = msg; }
  function avatar(id) {
    const p = profiles.get(id), name = nameOf(id);
    return el('div', { class: 'fr-av' }, p && p.avatar ? el('img', { src: p.avatar, alt: '' }) : name.charAt(0).toUpperCase(), el('i', { class: isOnline(p) ? 'on' : '' }));
  }
  function statusText(id) {
    const p = profiles.get(id);
    if (!isOnline(p)) return T(KE('Offline'), K('ออฟไลน์'));
    return p.room ? T(KE('Online · in room '), K('ออนไลน์ · อยู่ห้อง ')) + p.room : T(KE('Online'), K('ออนไลน์'));
  }
  function render() {
    const L = lists(), code = /select\.html/.test(location.pathname) ? pageCode() : '';
    const online = L.friends.filter((id) => isOnline(profiles.get(id))).length;
    const badge = L.incoming.length;
    btn.replaceChildren(...[el('span', { class: 'dot', style: online ? '' : 'background:#55555C' }), T(KE('FRIENDS'), K('เพื่อน')) + (L.friends.length ? ` ${online}/${L.friends.length}` : ''), badge ? el('span', { class: 'badge' }, String(badge)) : null].filter(Boolean));
    if (!panel.classList.contains('open')) return;
    const input = el('input', { maxlength: '6', placeholder: 'ABC123', 'aria-label': T(KE('Friend code'), K('โค้ดเพื่อน')), autocomplete: 'off', spellcheck: 'false' });
    const addBtn = el('button', { class: 'red', type: 'button' }, T(KE('ADD'), K('เพิ่ม')));
    const doAdd = async () => { addBtn.disabled = true; message(T(KE('Looking…'), K('กำลังค้นหา…'))); const m = await addByCode(input.value); message(m || T(KE('Request sent.'), K('ส่งคำขอแล้ว'))); addBtn.disabled = false; };
    addBtn.addEventListener('click', doAdd);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doAdd(); });
    const row = (id, sub, ...actions) => el('div', { class: 'fr-row' }, avatar(id), el('div', { class: 'fr-who' }, el('b', null, nameOf(id)), el('span', null, sub)), ...actions);
    const friendsSorted = [...L.friends].sort((a, b) => (isOnline(profiles.get(b)) - isOnline(profiles.get(a))) || nameOf(a).localeCompare(nameOf(b)));
    const isFriendOrPending = (id) => L.mineOk.has(id);
    const notFriends = roomPlayers.filter((p) => !isFriendOrPending(p.userId));
    const parts = [
      el('h3', null, T(KE('YOUR FRIEND CODE'), K('โค้ดเพื่อนของคุณ'))),
      el('div', { class: 'fr-code' }, el('b', null, myProfile ? myProfile.friendCode : '······'),
        el('button', { type: 'button', onclick: async (e) => { try { await navigator.clipboard.writeText(myProfile.friendCode); e.target.textContent = T(KE('COPIED'), K('คัดลอกแล้ว')); } catch (err) {} } }, T(KE('COPY'), K('คัดลอก')))),
      el('h3', null, T(KE('ADD A FRIEND'), K('เพิ่มเพื่อน'))),
      el('div', { class: 'fr-add' }, input, addBtn),
      el('div', { class: 'fr-msg' }, msg),
      L.incoming.length ? [el('h3', null, T(KE('FRIEND REQUESTS'), K('คำขอเป็นเพื่อน'))),
        ...L.incoming.map((id) => row(id, T('wants to be friends', K('อยากเป็นเพื่อนกับคุณ')),
          el('button', { class: 'green', type: 'button', onclick: () => setMine(id, 'ok') }, T(KE('ACCEPT'), K('รับ'))),
          el('button', { type: 'button', onclick: () => setMine(id, 'no') }, '✕')))] : null,
      el('h3', null, T(KE('FRIENDS'), K('เพื่อน'))),
      friendsSorted.length ? friendsSorted.map((id) => {
        const p = profiles.get(id), on = isOnline(p);
        const acts = [];
        if (code && on && p.room !== code) acts.push(el('button', { class: 'red', type: 'button', disabled: sentInvites.has(id) ? '' : null, onclick: () => invite(id) }, sentInvites.has(id) ? T(KE('INVITED'), K('ชวนแล้ว')) : T(KE('INVITE'), K('ชวน'))));
        if (on && p.room && p.room !== code) acts.push(el('button', { type: 'button', onclick: () => joinRoomCode(p.room) }, T(KE('JOIN'), K('เข้าห้อง'))));
        acts.push(el('button', { type: 'button', title: T(KE('Remove friend'), K('ลบเพื่อน')), 'aria-label': T(KE('Remove friend'), K('ลบเพื่อน')), onclick: () => { if (confirm(T(KE('Remove '), K('ลบ ')) + nameOf(id) + T(KE(' from friends?'), K(' ออกจากเพื่อน?')))) setMine(id, null); } }, '−'));
        return row(id, statusText(id), ...acts);
      }) : el('div', { class: 'fr-empty' }, T(KE('No friends yet. Share your code, or add players from your room below.'), K('ยังไม่มีเพื่อน ส่งโค้ดให้เพื่อน หรือเพิ่มผู้เล่นในห้องด้านล่าง'))),
      L.sent.length ? [el('h3', null, T(KE('WAITING FOR THEM'), K('รอเพื่อนตอบรับ'))),
        ...L.sent.map((id) => row(id, T('request sent', K('ส่งคำขอแล้ว')), el('button', { type: 'button', onclick: () => setMine(id, null) }, T(KE('CANCEL'), K('ยกเลิก')))))] : null,
      notFriends.length ? [el('h3', null, T(KE('PLAYERS IN THIS ROOM'), K('ผู้เล่นในห้องนี้'))),
        ...notFriends.map((p) => row(p.userId, '', el('button', { class: 'red', type: 'button', onclick: () => addFriend(p.userId) }, T(KE('+ ADD'), K('+ เพิ่มเพื่อน')))))] : null,
      code ? el('div', { class: 'fr-empty', style: 'margin-top:10px' }, T(KE('Invite online friends into room '), K('ชวนเพื่อนที่ออนไลน์เข้าห้อง ')) + code + '.') : null
    ];
    panel.replaceChildren(...parts.flat(2).filter(Boolean));
  }
  async function refresh() {
    try { await loadFriends(); } catch (e) {}
    render();
  }

  // ------------------------------------------------------------ start
  (async function start() {
    try { me = await account.get(); } catch (e) { return; }
    render();
    try { await ensureProfile(); } catch (e) {}
    await refresh();
    await loadInvites();
    setInterval(heartbeat, 60000);
    setInterval(refresh, 45000);
    try {
      await realtime.subscribe([`tablesdb.${DB_ID}.tables.${INVITES}.rows`, `tablesdb.${DB_ID}.tables.${FRIENDS}.rows`], (res) => {
        const p = res && res.payload; if (!p) return;
        if (p.$tableId === INVITES || ('code' in p && 'at' in p)) { if ((res.events || []).some((e) => e.endsWith('.create'))) showInvite(flat(p)); }
        else if (p.to === me.$id || p.from === me.$id) refresh();
      });
    } catch (e) {}
  })();
  window.Friends = { refresh, addFriend };
})();
