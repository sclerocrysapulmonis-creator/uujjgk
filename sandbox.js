// Playground: an offline stand-in for the Appwrite SDK, so the test room runs on this device alone
// (opened from the Character Archive with ?sandbox=1). Nothing is saved and nobody else can join.
window.SANDBOX = true;
window.Appwrite = (() => {
  const q = new URLSearchParams(location.search);
  const CODE = (q.get('code') || 'SANDBX').toUpperCase();
  const ME = { $id: 'sandbox-me', name: 'You', prefs: {} };
  const claims = [];
  let ff = q.get('ff') === '1';
  // friends standing around to try things on (?friends=oliver,jerome)
  const friendIds = (q.get('friends') || '').split(',').filter(Boolean);
  const friends = friendIds.map((c, i) => ({ userId: 'dummy-' + i, metadata: {
    room: CODE, x: 900 + i * 110, y: 32 * 64, d: 'down', m: 0, c, n: 'Dummy', hp: 100, mh: 100, a: '', ai: 0, f: 'l', sl: i + 2 } }));
  let cb = null;
  class Client { setEndpoint() { return this; } setProject() { return this; } }
  class Account {
    async get() { return ME; }
    async getPrefs() { return {}; }
    async updatePrefs() { return {}; }
    async deleteSession() { return {}; }
  }
  class TablesDB {
    async listRows(a) {
      if (a.tableId === 'claims') return { rows: claims.slice(), total: claims.length };
      if (a.tableId === 'rooms') return { rows: [{ $id: 'sandbox-room', code: CODE, hostId: ME.$id, status: 'started', friendlyFire: ff, noZombies: q.get('z') === '0', mode: q.get('story') === '1' ? 'story' : 'freestyle' }], total: 1 };
      return { rows: [{ $id: 'sandbox-player', code: CODE, userId: ME.$id, name: ME.name, slot: 1, character: q.get('char') || 'adrian', hp: null, x: null, y: null }], total: 1 };
    }
    async getRow(a) { return (await this.listRows(a)).rows[0]; }
    async createRow(a) {
      if (a.tableId === 'claims') {
        if (claims.some((c) => c.cid === a.data.cid && c.idx === a.data.idx)) { const e = new Error('taken'); e.code = 409; throw e; }
        claims.push(a.data);
      }
      return { $id: 'row-' + Math.random().toString(36).slice(2), ...a.data };
    }
    async updateRow(a) {
      if (a.tableId === 'rooms' && a.data && 'friendlyFire' in a.data) ff = !!a.data.friendlyFire;
      return { ...(a.data || {}) };
    }
    async deleteRow() { return {}; }
  }
  class Realtime {
    async subscribe(ch, fn) { cb = fn; return { async unsubscribe() { cb = null; } }; }
    async upsertPresence(p) {
      // echo our own presence back, like the server does
      setTimeout(() => cb && cb({ events: ['presences.sandbox.upsert'], payload: { userId: ME.$id, metadata: p.metadata } }), 20);
      return {};
    }
    async deletePresence() { return {}; }
  }
  class Presences { async list() { return { presences: friends }; } }
  const chain = new Proxy({}, { get: () => () => ({}) });   // Query.anything(...) → harmless value
  return { Client, Account, TablesDB, Realtime, Presences, Query: chain, ID: { unique: () => 'id-' + Math.random().toString(36).slice(2) },
    Permission: { read: () => '', update: () => '', delete: () => '', write: () => '' }, Role: { users: () => '', user: () => '', any: () => '' },
    OAuthProvider: {} };
})();
