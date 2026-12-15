// Layered colored models (front view) shared by the archive page and the game.
// Every part is a 450×1050 layer cut from the same canvas, so parts line up when drawn at 0,0.
// A pose is a function of time that returns the layers to draw at that instant:
// { p: part, x, y, a: opacity, sy: vertical stretch around ay, r: tilt around rx/ry }
window.Rig = (() => {
  const W = 450, H = 1050, TAU = Math.PI * 2;
  const wave = (u) => (1 - Math.cos(TAU * u)) / 2;        // 0 → 1 → 0, smooth at both ends
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
  const LEG_LIFT = 36;
  // a bag of chips: open it, then 7 handfuls (each bite: take, eat, chew), then hold the empty bag a moment
  const CHIPS = { open: 0.95, bite: 0.9, n: 7, tail: 0.35 };
  CHIPS.len = CHIPS.open + CHIPS.n * CHIPS.bite + CHIPS.tail;
  function chipsPhase(e) {
    if (e < 0.3) return { k: 'hold' };
    if (e < 0.6) return { k: 'prep' };
    if (e < CHIPS.open) return { k: 'open' };
    const b = (e - CHIPS.open) / CHIPS.bite, i = Math.floor(b);
    return i >= CHIPS.n ? { k: 'open' } : { k: 'bite', i, u: b - i };
  }

  // Side-view drawings: each character's own canvas, scale and joints (in that canvas's pixels).
  // They are mapped into rig units so the feet land on the floor line at the same height as the front view.
  const SIDE = {
    adrian: { cw: 560, ch: 836, k: 1000 / 763, cx: 280, feet: 828, hip: [265, 445], shoulder: [305, 300], waist: 540 },
    jerome: { cw: 1167, ch: 1507, k: 0.75, x0: -290 * 0.75, y0: -100 * 0.75, hip: [577, 825], shoulder: [607, 565], waist: 925 },
    oliver: { cw: 1167, ch: 1507, k: 0.75, x0: -290 * 0.75, y0: -63, hip: [565, 800], shoulder: [600, 565], waist: 880 },
    mina:   { cw: 1167, ch: 1507, k: 0.75, x0: -290 * 0.75, y0: -97, hip: [585, 815], shoulder: [606, 630], waist: 885 },
    sofia:  { cw: 1167, ch: 1507, k: 0.75, x0: -290 * 0.75, y0: -110 * 0.75, hip: [575, 860], shoulder: [612, 668], waist: 900 }
  };
  function sideFrame(id, ground) {
    const sd = SIDE[id]; if (!sd) return null;
    const ox = sd.x0 ?? W / 2 - sd.cx * sd.k, oy = sd.y0 ?? ground - sd.feet * sd.k;
    return { ...sd, ox, oy, w: sd.cw * sd.k, h: sd.ch * sd.k, P: (x, y) => ({ rx: ox + x * sd.k, ry: oy + y * sd.k }) };
  }
  // per character: where the feet touch the floor, where the jacket ends, and which moves exist
  const CONFIG = {
    adrian: { ground: 1007, waist: 630, kind: 'adrian' },
    jerome: { ground: 1027, waist: 658, kind: 'jerome' },
    oliver: { ground: 998, waist: 600, kind: 'oliver' },
    mina:   { ground: 990, waist: 540, kind: 'mina' },
    // Sofia: front parts are her 1167×1507 drawings cut at (290, 110) and shrunk to 0.75; walk/run/sprint are whole drawings
    sofia:  { ground: 1019, waist: 555, kind: 'sofia' }
  };

  // change from one drawing to the next with a clean cut halfway through the change window.
  // (Fading two whole-body drawings into each other always shows a double image, however short the fade,
  //  so drawings are never blended: the bounce, sway and breathing carry the motion across the cut.)
  function swap(a, b, k) {
    return [clamp01(k) < 0.5 ? a : b];
  }

  function create(id) {
    const cfg = CONFIG[id]; if (!cfg) return null;
    const GROUND = cfg.ground, WAIST = cfg.waist;
    const blink = { next: 1.4 + Math.random() * 2, t0: -1 };
    function eyes(t) {
      if (blink.t0 >= 0 && t < blink.t0) blink.t0 = -1;                 // clock went backwards (archive restarts)
      if (blink.t0 < 0 && t > blink.next) blink.t0 = t;
      if (blink.t0 < 0) { if (blink.next > t + 8) blink.next = t + 2; return 'body'; }
      const e = t - blink.t0;
      if (e > 0.2) { blink.t0 = -1; blink.next = t + 2.2 + Math.random() * 2.8; return 'body'; }
      return e < 0.05 || e > 0.15 ? 'body-half' : 'body-closed';
    }
    // breathing: chest rises a little and the shoulders lift, about one breath every 3.6 s
    const breath = (t, depth = 1) => wave((t / 3.6) % 1) * depth;
    function body(part, t, extra = {}) {
      const b = breath(t, extra.breath ?? 1);
      return { p: part, x: extra.x || 0, y: (extra.y || 0) - b * 4, sy: 1 + b * 0.008, ay: WAIST, a: extra.a ?? 1 };
    }
    // one leg; lift 0 = planted, 1 = fully up. With `bent`, the raised drawing takes over halfway up.
    function leg(side, lift, bent) {
      const up = smooth(lift);
      if (bent && up > 0.5) return { p: `leg-${side}-up`, x: 0, y: (1 - up) * LEG_LIFT, a: 1 };
      return { p: `leg-${side}`, x: 0, y: -up * LEG_LIFT, a: 1 };
    }
    // a leg that lifts by getting shorter from the hip (no raised drawing needed)
    function legShort(part, lift, D = 32) {
      const up = smooth(lift), top = 500;
      return { p: part, sy: 1 - up * D / (GROUND - top), ay: top };
    }
    // running: two drawings, a bounce that lands right when they change, a little squash on landing and a sway
    function run(t, C, [f1, f2], bounce, tilt) {
      const p = (t / C) % 1, air = Math.abs(Math.sin(TAU * p));
      const base = { x: Math.sin(TAU * p) * 2, y: -air * bounce, sy: 1 - (1 - air) * 0.018 + air * 0.006, ay: GROUND + 33, r: Math.sin(TAU * p) * tilt, rx: W / 2, ry: GROUND + 33 };
      const A = { ...base, p: f1 }, B = { ...base, p: f2 };
      const win = 0.035;
      let layers;
      if (Math.abs(p - 0.5) < win) layers = swap(A, B, (p - 0.5 + win) / (2 * win));
      else if (Math.min(p, 1 - p) < win) layers = swap(B, A, ((p + win) % 1) / (2 * win));
      else layers = [p < 0.5 ? A : B];
      return { layers, shadow: 1 - air * 0.12 };
    }
    // four-beat walk from whole drawings: low on each step, high on the passing pose, quick dissolve between beats
    function step4(t, C, frames, bounce) {
      const p = (t / C) % 1, n = frames.length, f = p * n, k = Math.floor(f), u = f - k;
      const rise = wave(((p - 0.5 / n) * n / 2 + 10) % 1);
      const base = { x: Math.sin(TAU * p) * 3, y: -rise * bounce, sy: 1 + rise * 0.004, ay: GROUND };
      const L = (i) => ({ ...base, p: frames[(i + n) % n] });
      const win = 0.06;
      if (u < win) return { layers: swap(L(k - 1), L(k), 0.5 + u / (2 * win)), shadow: 1 - rise * 0.05 };
      if (u > 1 - win) return { layers: swap(L(k), L(k + 1), (u - (1 - win)) / (2 * win)), shadow: 1 - rise * 0.05 };
      return { layers: [L(k)], shadow: 1 - rise * 0.05 };
    }
    const standing = {
      idle: {
        label: 'IDLE', parts: ['body', 'body-half', 'body-closed', 'leg-l', 'leg-r'],
        pose: (t) => ({ layers: [leg('l', 0), leg('r', 0), body(eyes(t), t)], shadow: 1 })
      },
      creep: {
        // super slow walk: the plain body stays put and breathes, the legs lift and set down one at a time
        label: 'SLOW WALK', parts: ['body', 'leg-l', 'leg-r'],
        pose: (t) => {
          const p = (t / 3.4) % 1;
          const lr = p < 0.5 ? wave(p * 2) : 0, ll = p >= 0.5 ? wave(p * 2 - 1) : 0;
          const lean = (ll - lr) * 4;                     // weight shifts over the foot on the floor
          return { layers: [leg('l', ll * 0.85), leg('r', lr * 0.85), body(eyes(t), t, { x: lean, y: -Math.max(ll, lr) * 3 })], shadow: 1 - Math.max(ll, lr) * 0.03 };
        }
      }
    };
    let anims;
    if (cfg.kind === 'adrian') anims = {
      ...standing,
      walk: {
        label: 'WALK', parts: ['body-swing-1', 'body-swing-2', 'leg-l', 'leg-r', 'leg-l-up', 'leg-r-up'],
        pose: (t, C = 1.05) => {
          const p = (t / C) % 1;
          const lr = p < 0.5 ? wave(p * 2) : 0, ll = p >= 0.5 ? wave(p * 2 - 1) : 0;
          const rise = -Math.max(ll, lr) * 10, lean = (ll - lr) * 4;
          // arms: swing-1 goes with the right foot up, swing-2 with the left; they cross over while both feet are down
          const A = body('body-swing-1', t, { x: lean, y: rise, breath: 0.4 }), B = body('body-swing-2', t, { x: lean, y: rise, breath: 0.4 });
          const win = 0.045, d0 = Math.min(p, 1 - p), d1 = Math.abs(p - 0.5);
          let arms;
          if (d1 < win) arms = swap(A, B, (p - 0.5 + win) / (2 * win));
          else if (d0 < win) arms = swap(B, A, ((p + win) % 1) / (2 * win));
          else arms = [p < 0.5 ? A : B];
          return { layers: [leg('l', ll, true), leg('r', lr, true), ...arms], shadow: 1 - Math.max(ll, lr) * 0.05 };
        }
      },
      // Adrian: everyday run is the hand-on-face jog, sprint is the fists-pumping one
      hard:   { label: 'RUN', parts: ['sprint-hard-1', 'sprint-hard-2'], pose: (t, C = 0.72) => run(t, C, ['sprint-hard-1', 'sprint-hard-2'], 11, 0.018) },
      sprint: { label: 'SPRINT', parts: ['sprint-1', 'sprint-2'], pose: (t, C = 0.5) => run(t, C, ['sprint-1', 'sprint-2'], 16, 0.012) }
    };
    else if (cfg.kind === 'mina') {
      // front fighting test: whole drawings, each lifted so the standing foot stays on the floor line
      const LIFT = { guard: -24, punch: -29, 'kick-1': -5, 'kick-2': -50 };
      const F = (p, x = 0) => ({ p, x, y: LIFT[p] || 0 });
      const seq = (list, e, fade = 0.05) => {
        let k2 = 0; while (k2 + 1 < list.length && e >= list[k2 + 1][1]) k2++;
        const cur = F(list[k2][0], list[k2][2]);
        if (k2 === 0 || e - list[k2][1] > fade) return [cur];
        return swap(F(list[k2 - 1][0], list[k2 - 1][2]), cur, (e - list[k2][1]) / fade);
      };
      anims = {
        ...standing,
        walk: {
          label: 'WALK', parts: ['body', 'leg-l', 'leg-r'],
          // smooth gait: each foot rises and settles on a sine (no flat stops), the body sways over the planted
          // foot, bobs twice a step and rocks a little at the hips
          pose: (t, C = 1.0) => {
            const p = (t / C) % 1, s1 = Math.sin(TAU * p);
            const lr = Math.pow(Math.max(0, s1), 1.3), ll = Math.pow(Math.max(0, -s1), 1.3);
            const bob = Math.abs(s1);
            const b = body(eyes(t), t, { x: -s1 * 5, y: -bob * 8 + 2, breath: 0.3 });
            return { layers: [legShort('leg-l', ll), legShort('leg-r', lr), { ...b, r: s1 * 0.022, rx: W / 2, ry: WAIST + 40 }], shadow: 1 - bob * 0.05 };
          }
        },
        guard: {
          label: 'GUARD', parts: ['guard'],
          pose: (t) => { const b = wave((t / 0.8) % 1); const g = F('guard'); return { layers: [{ ...g, y: g.y - b * 6, sy: 1 - b * 0.008, ay: GROUND }], shadow: 1 }; }
        },
        punch: {
          label: 'PUNCH', parts: ['guard', 'punch'], oneShot: 0.45,
          pose: (e) => ({ layers: seq([['guard', 0], ['punch', 0.04, 6], ['guard', 0.3]], e, 0.04), shadow: 1 })
        },
        kick: {
          label: 'KICK', parts: ['guard', 'kick-1', 'kick-2'], oneShot: 0.75,
          pose: (e) => ({ layers: seq([['guard', 0], ['kick-1', 0.06], ['kick-2', 0.2], ['kick-1', 0.48], ['guard', 0.58]], e, 0.05), shadow: 1 - (e > 0.2 && e < 0.48 ? 0.1 : 0) })
        },
        // baseball bat, front view: ready stance, then the normal swing
        'bat-ready': {
          label: 'BAT READY', parts: ['bat-ready-2'],
          pose: (t) => { const b = wave((t / 1.1) % 1); return { layers: [{ p: 'bat-ready-2', y: -b * 5, sy: 1 - b * 0.006, ay: GROUND }], shadow: 1 }; }
        },
        'bat-swing': {
          label: 'BAT SWING', parts: ['bat-ready-1', 'bat-ready-2', 'bat-swing', 'bat-follow', 'bat-end'], oneShot: 1.05,
          pose: (e) => {
            const L = seq([['bat-ready-2', 0], ['bat-ready-1', 0.02], ['bat-ready-2', 0.24, -3], ['bat-swing', 0.32, 8], ['bat-follow', 0.39, 10], ['bat-end', 0.48, 4], ['bat-ready-2', 0.9]], e, 0.03);
            const jolt = e > 0.32 && e < 0.44 ? Math.sin((e - 0.32) / 0.12 * Math.PI) * 4 : 0;   // the bat connects
            return { layers: L.map((l) => ({ ...l, y: (l.y || 0) + jolt })), shadow: 1 };
          }
        }
      };
    }
    else if (cfg.kind === 'oliver') anims = {
      ...standing,
      // emote "67": palms up, weighing one hand against the other, bobbing along
      'emote-67': {
        label: 'EMOTE 67', parts: ['emote-67-1', 'emote-67-2'],
        pose: (t) => {
          const p = (t / 0.5) % 1, k = p < 0.5 ? 0 : 1, b = Math.sin(Math.PI * ((p * 2) % 1));
          return { layers: [{ p: k ? 'emote-67-2' : 'emote-67-1', y: -b * 7, sy: 1 - b * 0.008, ay: GROUND }], shadow: 1 - b * 0.04 };
        }
      },
      walk: {
        label: 'WALK', parts: ['walk-1', 'walk-2', 'leg-l', 'leg-r'],
        pose: (t, C = 1.0) => {
          const p = (t / C) % 1;
          const lr = p < 0.5 ? wave(p * 2) : 0, ll = p >= 0.5 ? wave(p * 2 - 1) : 0;
          const rise = -Math.max(ll, lr) * 9, lean = (ll - lr) * 4;
          const A = body('walk-1', t, { x: lean, y: rise, breath: 0.4 }), B = body('walk-2', t, { x: lean, y: rise, breath: 0.4 });
          const win = 0.045, d0 = Math.min(p, 1 - p), d1 = Math.abs(p - 0.5);
          let arms;
          if (d1 < win) arms = swap(A, B, (p - 0.5 + win) / (2 * win));
          else if (d0 < win) arms = swap(B, A, ((p + win) % 1) / (2 * win));
          else arms = [p < 0.5 ? A : B];
          // bare legs (his outfit swapped in by the game) have a drawing of the foot stepping; trousers just shorten
          const stepLeg = (sd, v) => imgs['leg-' + sd + '-up'] && v > 0.4 ? { p: 'leg-' + sd + '-up', x: 0, y: -(v - 0.4) * 12, a: 1 } : legShort('leg-' + sd, v);
          return { layers: [stepLeg('l', ll), stepLeg('r', lr), ...arms], shadow: 1 - Math.max(ll, lr) * 0.05 };
        }
      },
      run:    { label: 'RUN', parts: ['run-1', 'run-2'], pose: (t, C = 0.56) => run(t, C, ['run-1', 'run-2'], 15, 0.012) },
      sprint: { label: 'SPRINT', parts: ['sprint-1', 'sprint-2'], pose: (t, C = 0.46) => run(t, C, ['sprint-1', 'sprint-2'], 18, 0.014) }
    };
    else anims = {
      ...standing,
      // his walk is drawn as two full poses; standing straight goes in between as the passing pose
      walk:   { label: 'WALK', parts: ['walk-1', 'stand', 'walk-2'], pose: (t, C = 1.15) => step4(t, C, ['walk-1', 'stand', 'walk-2', 'stand'], 9) },
      run:    { label: 'RUN', parts: ['run-1', 'run-2'], pose: (t, C = 0.6) => run(t, C, ['run-1', 'run-2'], 15, 0.012) },
      sprint: { label: 'SPRINT', parts: ['sprint-1', 'sprint-2'], pose: (t, C = 0.5) => run(t, C, ['sprint-1', 'sprint-2'], 18, 0.014) }
    };

    // Photo emotes: a whole drawing held for the camera, breathing a little and swaying on the hips
    const photo = (part, under = () => []) => (t) => {
      const b = wave((t / 2.6) % 1), sway = Math.sin(t * 1.3) * 0.012;
      return { layers: [...under(t), { p: part, y: -b * 3, sy: 1 + b * 0.006, ay: GROUND, r: sway, rx: W / 2, ry: GROUND }], shadow: 1 };
    };
    if (cfg.kind === 'sofia') anims['emote-pose'] = { label: 'EMOTE: PRETTY POSE', parts: ['emote-pose'], pose: photo('emote-pose') };
    if (cfg.kind === 'mina') anims['emote-cute'] = { label: 'EMOTE: CUTE POSE', parts: ['emote-cute'], pose: photo('emote-cute') };
    if (cfg.kind === 'adrian') anims['emote-peace'] = { label: 'EMOTE: PEACE', parts: ['emote-peace'], pose: photo('emote-peace') };
    // Crouch (sneaking, the SLOW gait). Whole drawings on his usual canvas, lifted so the feet sit on the floor line.
    // Each move also has a backpack version (-bp) where one was drawn.
    if (cfg.kind === 'jerome') {
      const LIFT_F = 62, LIFT_S = 22, LIFT_SW = 13;
      const still = (part, lift) => (t) => { const b = breath(t, 0.8); return { layers: [{ p: part, y: lift - b * 3, sy: 1 + b * 0.006, ay: GROUND }], shadow: 1 }; };
      const steps = (a, b, lift) => (t, C = 0.9) => {
        const p = (t / C) % 1, k = p < 0.5 ? 0 : 1, bob = Math.sin(Math.PI * ((p * 2) % 1));
        return { layers: [{ p: k ? b : a, y: lift - bob * 4, x: Math.sin(TAU * p) * 2 }], shadow: 1 };
      };
      Object.assign(anims, {
        crouch:         { label: 'CROUCH', parts: ['crouch-f1'], pose: still('crouch-f1', LIFT_F) },
        'crouch-bp':    { label: 'CROUCH (BACKPACK)', parts: ['crouch-f1-bp'], pose: still('crouch-f1-bp', LIFT_F) },
        'crouch-walk':  { label: 'CROUCH WALK', parts: ['crouch-f2', 'crouch-f3'], pose: steps('crouch-f2', 'crouch-f3', LIFT_F) },
        'side-crouch':      { view: 'side', label: 'CROUCH', parts: ['side-crouch'], pose: still('side-crouch', LIFT_S) },
        'side-crouch-bp':   { view: 'side', label: 'CROUCH (BACKPACK)', parts: ['side-crouch-bp'], pose: still('side-crouch-bp', LIFT_S) },
        'side-crouch-stop': { view: 'side', label: 'CROUCH: READY / STOP', parts: ['side-crouch-stop'], pose: still('side-crouch-stop', LIFT_S) },
        'side-crouch-walk':    { view: 'side', label: 'CROUCH WALK', parts: ['side-crouch-walk-1', 'side-crouch-walk-2'], pose: steps('side-crouch-walk-1', 'side-crouch-walk-2', LIFT_SW) },
        'side-crouch-walk-bp': { view: 'side', label: 'CROUCH WALK (BACKPACK)', parts: ['side-crouch-walk-1-bp', 'side-crouch-walk-2-bp'], pose: steps('side-crouch-walk-1-bp', 'side-crouch-walk-2-bp', LIFT_SW) }
      });
    }
    if (cfg.kind === 'jerome') anims['emote-heart'] = {
      // gets ready, makes a heart with his hands, then breaks into a grin (upper body drawings on his own legs)
      label: 'EMOTE: HEART', parts: ['emote-heart-1', 'emote-heart-2', 'emote-heart-3', 'leg-l', 'leg-r'],
      pose: (t) => {
        const part = t < 0.55 ? 'emote-heart-1' : t < 1.5 ? 'emote-heart-2' : 'emote-heart-3';
        const pop = t > 0.55 && t < 0.75 ? Math.sin((t - 0.55) / 0.2 * Math.PI) * 6 : 0;      // a little hop into the heart
        return { layers: [leg('l', 0), leg('r', 0), body(part, t, { y: -pop })], shadow: 1 };
      }
    };

    // Adrian losing control (TEST, from sketches): grabs a friend, throws him down, and won't stop hitting
    if (cfg.kind === 'adrian') {
      const SK = (n) => 'sk-berserk-' + n;
      const BLOW = [[9, 0.16], [10, 0.07], [11, 0.22]];
      const steps = [[1, 0.55], [2, 0.32], [3, 0.26], [4, 0.14], [5, 0.12], [6, 0.12], [7, 0.10], [8, 0.45], ...BLOW, ...BLOW, ...BLOW, [9, 0.5]];
      let at = 0; const timeline = steps.map(([n, d]) => { const r = [n, at, d]; at += d; return r; });
      const LEN = at;
      anims['berserk-test'] = {
        label: 'LOSES CONTROL (TEST)', parts: Array.from({ length: 12 }, (_, i) => SK(i + 1)),
        pose: (t) => {
          const e = t % (LEN + 0.6);
          const [n, t0, d] = timeline.find(([, s0, dd]) => e < s0 + dd) || timeline[timeline.length - 1];
          const u = Math.min(1, (e - t0) / d);
          const hit = n === 7 || n === 8 || n === 11 ? Math.max(0, 1 - u * 3) : 0;      // landing and blows jolt the picture
          const shake = n === 1 || (n === 9 && t0 > LEN - 0.6) ? Math.sin(e * 70) * 3 * (1 - u) : 0;
          return { layers: [{ p: SK(n), x: Math.sin(e * 90) * 8 * hit + shake, y: 7 * hit }], shadow: 1 };
        }
      };
    }

    // ---------------- side view (drawn facing left, mirrored for right)
    const SF = sideFrame(id, GROUND);
    const PARTS = {
      adrian: ['back-body', 'hurt-body', 'hs-body'],
      jerome: ['back-body', 'hurt-body', 'side-hurt-body'],
      oliver: ['back-body', 'hurt-body', 'side-hurt-body'],
      mina: ['back-body'],
      sofia: ['back-body']
    };
    const NO_RAISED = id === 'oliver';
    const HAS_PANIC = id === 'oliver' || id === 'jerome';
    // panic: arms pulled in, shaking all over, quick short nervous steps
    function panicMoves(legsAt, torsoAt, legParts) {
      const pb = (t, extra = {}) => { const j = tremble(t * 1.3, 1.2); const b = torsoAt(t * 1.8, { breath: 1.3, ...extra }); return { ...b, x: b.x + j.x, y: b.y + j.y }; };
      return {
        'panic-idle': { view: 'front', label: 'PANIC', parts: ['panic-body', ...legParts],
          pose: (t) => ({ layers: [...legsAt(0, 0), pb(t)], shadow: 1 }) },
        'panic-walk': { view: 'front', label: 'PANIC WALK', parts: ['panic-body', ...legParts],
          pose: (t, C = 0.8) => {
            const p = (t / C) % 1;
            const lr = p < 0.5 ? wave(p * 2) * 0.7 : 0, ll = p >= 0.5 ? wave(p * 2 - 1) * 0.7 : 0;
            return { layers: [...legsAt(ll, lr), pb(t, { x: (ll - lr) * 3, y: -Math.max(ll, lr) * 6 })], shadow: 1 };
          } }
      };
    }          // his back and hurt legs have no raised drawings: they lift by shortening
    const imgsWanted = (p) => (PARTS[id] || []).includes(p);
    if (SF) {
      const HIP = SF.P(...SF.hip), SHOULDER = SF.P(...SF.shoulder), WAIST_S = SF.oy + SF.waist * SF.k;
      const legL = (ang, extra = {}) => ({ p: 'side-leg', r: ang, ...HIP, ...extra });
      const armL = (part, ang, extra = {}) => ({ p: part, r: ang, ...SHOULDER, ...extra });
      const sbody = (part, t, extra = {}) => {
        const b = breath(t, extra.breath ?? 1);
        return { p: part, x: extra.x || 0, y: (extra.y || 0) - b * 4, sy: 1 + b * 0.008, ay: WAIST_S, r: extra.r || 0, ...(extra.r ? HIP : {}) };
      };
      // one-shot move from whole drawings: [part, start, x] steps, dissolving into each other
      const oneShot = (steps, e, fade = 0.05) => {
        let k2 = 0; while (k2 + 1 < steps.length && e >= steps[k2 + 1][1]) k2++;
        const [p1, t1, x1 = 0] = steps[k2], cur = { p: p1, x: x1 };
        if (k2 === 0 || e - t1 > fade) return [cur];
        const [p0, , x0 = 0] = steps[k2 - 1];
        return swap({ p: p0, x: x0 }, cur, (e - t1) / fade);
      };
      Object.assign(anims, {
        'side-idle': {
          view: 'side', label: 'IDLE', parts: ['side-body', 'side-arm', 'side-leg'],
          pose: (t) => ({ layers: [legL(0.03, { f: 'dim', x: 8 }), legL(-0.02), sbody('side-body', t), armL('side-arm', 0.02 + breath(t) * 0.03)], shadow: 1 })
        },
        'side-walk': {
          view: 'side', label: 'WALK', parts: ['side-body', 'side-arm', 'side-leg'],
          pose: (t, C = 0.95) => {
            const p = (t / C) % 1, sw = Math.sin(TAU * p), rise = 1 - Math.abs(sw);
            const lift = (a) => Math.pow(Math.max(0, Math.cos(TAU * p + a)), 1.5) * 12;   // swinging foot clears the floor
            const yb = -rise * 7;
            return {
              layers: [
                armL('side-arm', -0.36 * sw, { f: 'dim', x: 10, y: yb }),
                legL(-0.34 * sw, { f: 'dim', x: 6, y: -lift(Math.PI) }),
                legL(0.34 * sw, { y: -lift(0) }),
                sbody('side-body', t, { y: yb, breath: 0.4, r: -0.015 * Math.abs(sw) }),
                armL('side-arm', 0.36 * sw, { y: yb })
              ], shadow: 1 - rise * 0.05
            };
          }
        }
      });
      // running: straight legs reach and push; on the way back the drawn kicked-up leg takes over
      const runPose = (t, C, torso, armFor, lean) => {
        const p = (t / C) % 1, sw = Math.sin(TAU * p), air = Math.abs(Math.cos(TAU * p));
        const y = -air * 16;
        const legAt = (phase, extra) => {
          const s2 = Math.sin(TAU * p + phase), c2 = Math.cos(TAU * p + phase);
          if (s2 < -0.4 && c2 > 0) return { p: 'side-leg-kick', y, ...extra };
          return legL(0.62 * s2, { y: y - Math.max(0, c2) * 12, ...extra });
        };
        return {
          layers: [
            armFor(-sw, { f: 'dim', x: 10, y }),
            legAt(Math.PI, { f: 'dim', x: 6 }),
            legAt(0, {}),
            { p: torso, y, r: lean + 0.02 * sw, ...HIP },
            armFor(sw, { y })
          ], shadow: 1 - air * 0.12
        };
      };
      if (cfg.kind === 'adrian') Object.assign(anims, {
        'side-run': {
          view: 'side', label: 'RUN', parts: ['side-run-torso', 'side-arm-fwd', 'side-arm-back', 'side-leg', 'side-leg-kick'],
          pose: (t, C = 0.5) => runPose(t, C, 'side-run-torso', (sw, ex) => armL(sw >= 0 ? 'side-arm-back' : 'side-arm-fwd', -0.15 * sw, ex), 0)
        },
        'side-guard': {
          view: 'side', label: 'GUARD', parts: ['side-guard-1', 'side-guard-2'],
          pose: (t) => {
            const p = (t / 0.9) % 1, bounce = wave(p * 2 % 1);
            return { layers: swapCycle(['side-guard-1', 'side-guard-2'], p, 0.07, { y: -bounce * 5, sy: 1 - bounce * 0.006, ay: GROUND }), shadow: 1 };
          }
        },
        // finisher on a zombie that's down: lift the foot, stamp on its head, three times
        'side-stomp': {
          view: 'side', label: 'STOMP', parts: ['side-stomp-up', 'side-stomp-down'], oneShot: 1.9,
          pose: (e) => {
            const steps = [['side-stomp-up', 0], ['side-stomp-down', 0.28], ['side-stomp-up', 0.56], ['side-stomp-down', 0.8], ['side-stomp-up', 1.06], ['side-stomp-down', 1.3]];
            let k2 = 0; while (k2 + 1 < steps.length && e >= steps[k2 + 1][1]) k2++;
            const [p, t0] = steps[k2], u = e - t0;
            const lift = p === 'side-stomp-up' ? Math.sin(Math.min(1, u / 0.26) * Math.PI / 2) * 10 : 0;   // the knee rises a little more before each stamp
            const jolt = p === 'side-stomp-down' ? Math.max(0, 1 - u * 6) * 6 : 0;                         // impact
            return { layers: [{ p, y: -lift + jolt }], shadow: 1 };
          }
        },
        // eating and drinking seen from the side: whole upper-body drawings over the standing legs
        'side-snack': {
          view: 'side', label: 'EAT SNACK', parts: ['side-snack-prep', 'side-snack-eat', 'side-snack-ate', 'side-snack-all', 'side-leg'], oneShot: 2.4,
          pose: (e) => ({ layers: [legL(0.03, { f: 'dim', x: 8 }), legL(-0.02), ...oneShot([['side-snack-prep', 0], ['side-snack-eat', 0.45], ['side-snack-ate', 0.95], ['side-snack-eat', 1.35], ['side-snack-all', 1.7], ['side-snack-ate', 2.25]], e, 0.06).map((L) => ({ ...L, y: -breath(e) * 3 }))], shadow: 1 })
        },
        'side-chips': {
          view: 'side', label: 'EAT CHIPS', parts: ['side-chips-hold', 'side-chips-open', 'side-chips-open2', 'side-chips-eat', 'side-chips-chew', 'side-leg'], oneShot: CHIPS.len,
          pose: (e) => {
            const p = chipsPhase(e);
            const part = p.k === 'hold' ? 'side-chips-hold' : p.k === 'prep' ? 'side-chips-open' : p.k === 'open' ? 'side-chips-open2' : p.u < 0.4 ? 'side-chips-eat' : 'side-chips-chew';
            return { layers: [legL(0.03, { f: 'dim', x: 8 }), legL(-0.02), { p: part, y: -breath(e) * 3 }], shadow: 1 };
          }
        },
        'side-water': {
          view: 'side', label: 'DRINK', parts: ['side-water-hold', 'side-water-drink', 'side-water-done', 'side-leg'], oneShot: 3.4,
          pose: (e) => ({ layers: [legL(0.03, { f: 'dim', x: 8 }), legL(-0.02), ...oneShot([['side-water-hold', 0], ['side-water-drink', 0.95], ['side-water-done', 2.2]], e, 0.07).map((L) => ({ ...L, y: -breath(e) * 3 }))], shadow: 1 })
        },
        'side-punch': {
          view: 'side', label: 'PUNCH', parts: ['side-guard-2', 'side-punch-1', 'side-punch-2'], oneShot: 0.45,
          pose: (e) => ({ layers: oneShot([['side-guard-2', 0], ['side-punch-1', 0.03, -10], ['side-punch-2', 0.13, -6], ['side-guard-2', 0.34]], e, 0.04), shadow: 1 })
        },
        'side-hurt': {
          view: 'side', label: 'HURT', parts: ['side-hurt'], oneShot: 0.5,
          pose: (e) => ({ layers: [{ p: 'side-hurt', x: 6 + Math.sin(e * 60) * 3 * Math.max(0, 1 - e * 2.5) }], shadow: 1 })
        }
      });
      // Adrian, facing the camera: chocolate / snack bar, a bag of chips (7 handfuls) and a bottle of water
      if (cfg.kind === 'adrian') {
        const at = (steps, e) => { let k2 = 0; while (k2 + 1 < steps.length && e >= steps[k2 + 1][1]) k2++; return steps[k2][0]; };
        const FRONT_EAT = {
          snack: { len: 2.4, part: (e) => at([['f-snack-hold', 0], ['f-snack-prep', 0.35], ['f-snack-eat', 0.75], ['f-snack-done', 1.2], ['f-snack-eat', 1.6], ['f-snack-done', 2.05]], e),
                   parts: ['f-snack-hold', 'f-snack-prep', 'f-snack-eat', 'f-snack-done'] },
          chips: { len: CHIPS.len, parts: ['f-chips-hold', 'f-chips-prep', 'f-chips-open', 'f-chips-take', 'f-chips-eat', 'f-chips-chew', 'f-chips-chew2'],
                   part: (e) => { const p = chipsPhase(e); return p.k !== 'bite' ? 'f-chips-' + p.k : p.u < 0.28 ? 'f-chips-take' : p.u < 0.5 ? 'f-chips-eat' : p.u < 0.72 ? 'f-chips-chew' : 'f-chips-chew2'; } },
          water: { len: 3.4, parts: ['f-water-hold', 'f-water-prep1', 'f-water-prep2', 'f-water-drink1', 'f-water-drink2', 'f-water-drink3', 'f-water-wipe', 'f-water-down', 'f-water-empty1', 'f-water-empty2'],
                   part: (e) => at([['f-water-hold', 0], ['f-water-prep1', 0.3], ['f-water-prep2', 0.6], ['f-water-drink1', 1.0], ['f-water-drink2', 1.35], ['f-water-drink3', 1.75], ['f-water-wipe', 2.2], ['f-water-down', 2.5], ['f-water-empty1', 2.8], ['f-water-empty2', 3.1]], e) }
        };
        Object.entries(FRONT_EAT).forEach(([k, d]) => {
          const label = k === 'water' ? 'DRINK' : 'EAT ' + k.toUpperCase();
          anims['f-' + k] = { label, parts: [...d.parts, 'leg-l', 'leg-r'], oneShot: d.len,
            pose: (e) => ({ layers: [leg('l', 0), leg('r', 0), body(d.part(e), e, { breath: 0.5 })], shadow: 1 }) };
          anims['f-' + k + '-walk'] = { label: label + ' + WALK', parts: [...d.parts, 'leg-l', 'leg-r', 'leg-l-up', 'leg-r-up'], oneShot: d.len,
            pose: (e, C = 1.05) => {
              const p = (e / C) % 1, lr = p < 0.5 ? wave(p * 2) : 0, ll = p >= 0.5 ? wave(p * 2 - 1) : 0;
              return { layers: [leg('l', ll, true), leg('r', lr, true), body(d.part(e), e, { x: (ll - lr) * 4, y: -Math.max(ll, lr) * 10, breath: 0.4 })], shadow: 1 - Math.max(ll, lr) * 0.05 };
            } };
        });
      }
      // eating while walking: the eating drawings ride on walking legs (the leg cycle runs off the same clock)
      if (cfg.kind === 'adrian') Object.assign(anims, Object.fromEntries(['snack', 'chips', 'water'].map((k) => [`side-${k}-walk`, {
          view: 'side', label: (k === 'water' ? 'DRINK' : 'EAT ' + k.toUpperCase()) + ' + WALK', parts: [...anims[`side-${k}`].parts], oneShot: anims[`side-${k}`].oneShot,
          pose: (e, C = 0.95) => {
            const p = (e / C) % 1, sw = Math.sin(TAU * p), rise = 1 - Math.abs(sw);
            const lift = (a) => Math.pow(Math.max(0, Math.cos(TAU * p + a)), 1.5) * 12;
            const yb = -rise * 7;
            const top = anims[`side-${k}`].pose(e).layers.filter((L) => L.p !== 'side-leg');
            return { layers: [legL(-0.34 * sw, { f: 'dim', x: 6, y: -lift(Math.PI) }), legL(0.34 * sw, { y: -lift(0) }), ...top.map((L) => ({ ...L, y: (L.y || 0) + yb }))], shadow: 1 - rise * 0.05 };
          }
        }])));
      // two groups of layers: the new group fades in on top, then the old one fades out underneath
      const groupSwap = (A, B, k) => {
        return clamp01(k) < 0.5 ? A : B;      // clean cut, never a blend (see swap)
      };
      if (cfg.kind === 'mina') {
        // running from whole drawings: legs apart (front leg reaching, back leg pushing), legs passing, then the
        // same with near and far swapped; the arms swing the other way. Sprint leans the torso and arms forward.
        const run4 = (armFwd, armBack, sh) => (t, C) => {
          const p = (t / C) % 1, f = p * 4, k2 = Math.floor(f), u = f - k2;
          const air = Math.abs(Math.sin(TAU * p * 2 + Math.PI / 2));
          const y = -(1 - air) * sh.bounce;
          const torso = { p: 'side-body', y: y + (sh.ty || 0), r: sh.lean || 0, ...HIP };   // pivots on the hips, so it stays attached to the legs
          const arm = (part, extra = {}) => ({ p: part, x: sh.ax, y: y + sh.ay, ...extra });   // arm drawings in their drawn place
          // inside each beat the legs keep sweeping back under the body and the arms keep swinging,
          // so the four drawings read as one continuous stride rather than four held poses
          const ease = (x) => x * x * (3 - 2 * x);
          const beat = (i, uu) => {
            const e2 = ease(uu), sweep = (e2 - 0.5);             // -0.5 .. 0.5 through the beat
            torso.r = (sh.lean || 0) + Math.sin(TAU * p * 2) * 0.025;
            if (i % 2 === 1) {
              const dir = i === 1 ? 1 : -1;                        // which leg is coming through
              return [legL((-0.15 + 0.4 * sweep) * dir, { f: 'dim', x: 6, y }), legL((0.18 - 0.42 * sweep) * dir, { y }), torso,
                sh.lean ? { p: 'side-arm', y: torso.y, r: torso.r + 0.1 - 0.2 * sweep * dir, ...HIP } : { p: 'side-arm', y, r: 0.12 - 0.25 * sweep * dir, ...SHOULDER }];
            }
            const nearFwd = i === 0;
            const legR = (fwd) => fwd ? 0.05 + 0.16 * e2 : -0.06 + 0.1 * e2;   // the reaching leg plants and travels back; the pushing leg pushes off
            const armR = (fwd) => (fwd ? -1 : 1) * 0.1 * (1 - e2);
            return [
              arm(nearFwd ? armBack : armFwd, { f: 'dim', r: armR(!nearFwd), ...SHOULDER, x: sh.ax }),
              { p: nearFwd ? 'side-leg-back' : 'side-leg-fwd', f: 'dim', y, x: 8, r: legR(!nearFwd), ...HIP },
              { p: nearFwd ? 'side-leg-fwd' : 'side-leg-back', y, r: legR(nearFwd), ...HIP },
              torso,
              arm(nearFwd ? armFwd : armBack, { r: armR(nearFwd), ...SHOULDER, x: sh.ax })          // as drawn: the near arm swings forward with the near leg
            ];
          };
          const layers = beat(k2, u);
          return { layers, shadow: 1 - (1 - air) * 0.1 };
        };
        const runParts = ['side-body', 'side-arm', 'side-leg', 'side-leg-fwd', 'side-leg-back'];
        Object.assign(anims, {
          'side-run': { view: 'side', label: 'RUN', parts: [...runParts, 'side-run-arm-fwd', 'side-run-arm-back'],
            pose: (t, C = 0.54) => run4('side-run-arm-fwd', 'side-run-arm-back', { bounce: 12, ax: 0, ay: 0 })(t, C) },
          'side-sprint': { view: 'side', label: 'SPRINT', parts: [...runParts, 'side-sprint-arm-fwd', 'side-sprint-arm-back'],
            pose: (t, C = 0.44) => run4('side-sprint-arm-fwd', 'side-sprint-arm-back', { bounce: 16, ax: 0, ay: 0, lean: -0.3, ty: -8 })(t, C) },
          'side-bat': { view: 'side', label: 'HOLD BAT', parts: ['side-bat'],
            pose: (t) => ({ layers: [sbody('side-bat', t)], shadow: 1 }) },
          // walking with the bat on her shoulder: the drawn upper body (arms and bat) rides on the walking legs
          'side-bat-walk': { view: 'side', label: 'WALK WITH BAT', parts: ['side-bat-body', 'side-leg'],
            pose: (t, C = 0.95) => {
              const p = (t / C) % 1, sw = Math.sin(TAU * p), rise = 1 - Math.abs(sw);
              const lift = (a) => Math.pow(Math.max(0, Math.cos(TAU * p + a)), 1.5) * 12;
              const yb = -rise * 7;
              return { layers: [legL(-0.34 * sw, { f: 'dim', x: 6, y: -lift(Math.PI) }), legL(0.34 * sw, { y: -lift(0) }),
                sbody('side-bat-body', t, { y: yb, breath: 0.4, r: -0.012 * Math.abs(sw) })], shadow: 1 - rise * 0.05 };
            } },
          // finishing a fallen zombie: raise, bat overhead, slam down three times, then she breaks down
          'side-smash': { view: 'side', label: 'SMASH', oneShot: 3.6,
            parts: ['side-bat', 'side-smash-raise', 'side-smash-over', 'side-smash-swing', 'side-smash-hit', 'side-smash-end', 'side-smash-end2'],
            pose: (e) => {
              const FEET = { 'side-smash-raise': -10, 'side-smash-over': -18, 'side-smash-swing': 17, 'side-smash-hit': 12, 'side-smash-end': -1, 'side-smash-end2': 0 };
              const steps = [['side-bat', 0], ['side-smash-raise', 0.3], ['side-smash-over', 0.55], ['side-smash-swing', 0.86], ['side-smash-hit', 0.92],
                             ['side-smash-over', 1.3], ['side-smash-hit', 1.5], ['side-smash-over', 1.88], ['side-smash-hit', 2.08], ['side-smash-end', 2.5]];
              let k2 = 0; while (k2 + 1 < steps.length && e >= steps[k2 + 1][1]) k2++;
              let [p, t0] = steps[k2]; const u = e - t0;
              let x = 0, y = FEET[p] || 0;
              if (p === 'side-smash-hit') { const k3 = Math.max(0, 1 - u * 4); x += Math.sin(u * 90) * 7 * k3; y += 6 * k3; }   // impact jolt
              if (p === 'side-smash-over') y -= Math.sin(Math.min(1, u / 0.2) * Math.PI / 2) * 6;                           // lift before the blow
              if (p === 'side-smash-end') { if (Math.floor(u / 0.35) % 2) p = 'side-smash-end2'; y += Math.sin(u * 9) * 1.5; }   // sobbing
              return { layers: [{ p, x, y }], shadow: 1 };
            } }
        });
      }
      if (cfg.kind === 'oliver') {
        const S = (x, y) => ({ x: x * SF.k, y: y * SF.k });          // canvas pixels -> rig units
        const guard = (t, extra = {}) => {
          const y = extra.y || 0, far = S(-95, -10);
          return [
            { p: 'side-combat-arm', x: far.x, y: far.y + y },
            { p: 'side-combat-body', y },
            { p: 'side-combat-arm', y }
          ];
        };
        Object.assign(anims, {
          'side-run': {
            view: 'side', label: 'RUN', parts: ['side-run-torso', 'side-run-arm', 'side-leg', 'side-leg-bent', 'side-leg-back'],
            // four beats: legs apart, legs passing, legs apart the other way round, passing
            pose: (t, C = 0.52) => {
              const p = (t / C) % 1, f = p * 4, k2 = Math.floor(f), u = f - k2;
              const air = Math.abs(Math.sin(TAU * p * 2 + Math.PI / 2));
              const y = -(1 - air) * 14, sw = Math.sin(TAU * p);
              const arms = (near) => [
                ...near,
                { p: 'side-run-arm', y, r: 0.25 * sw, ...SHOULDER }
              ];
              const beat = (i) => {
                const torso = { p: 'side-run-torso', y };
                if (i % 2 === 1) return arms([legL(-0.18, { f: 'dim', x: 6, y }), legL(0.22, { y }), torso]);
                const bentNear = i === 0;
                return arms([
                  { p: bentNear ? 'side-leg-back' : 'side-leg-bent', f: 'dim', y, x: bentNear ? 0 : 8 },
                  { p: bentNear ? 'side-leg-bent' : 'side-leg-back', y },
                  torso
                ]);
              };
              const win = 0.06;
              let layers;
              if (u > 1 - win) layers = groupSwap(beat(k2), beat((k2 + 1) % 4), (u - (1 - win)) / win);
              else layers = beat(k2);
              return { layers, shadow: 1 - (1 - air) * 0.1 };
            }
          },
          'side-guard': {
            view: 'side', label: 'GUARD', parts: ['side-combat-body', 'side-combat-arm'],
            pose: (t) => { const b = wave((t / 0.9) % 1); return { layers: guard(t, { y: -b * 4 }), shadow: 1 }; }
          },
          'side-punch': {
            view: 'side', label: 'PUNCH', parts: ['side-combat-body', 'side-combat-arm', 'side-punch-1', 'side-punch-2'], oneShot: 0.45,
            pose: (e) => {
              const P1 = [{ p: 'side-punch-1', x: -8 }], P2 = [{ p: 'side-punch-2', x: -4 }];
              let layers;
              if (e < 0.04) layers = groupSwap(guard(e), P1, e / 0.04);
              else if (e < 0.13) layers = P1;
              else if (e < 0.17) layers = groupSwap(P1, P2, (e - 0.13) / 0.04);
              else if (e < 0.34) layers = P2;
              else layers = groupSwap(P2, guard(e), (e - 0.34) / 0.06);
              return { layers, shadow: 1 };
            }
          },
          'side-hurt': {
            view: 'side', label: 'HURT', parts: ['side-hurt-body', 'side-leg'], oneShot: 0.5,
            pose: (e) => {
              const j = 6 + Math.sin(e * 60) * 3 * Math.max(0, 1 - e * 2.5);
              return { layers: [legL(0.04, { f: 'dim', x: 8 + j }), legL(-0.03, { x: j }), { p: 'side-hurt-body', x: j }], shadow: 1 };
            }
          }
        });
      }
      if (cfg.kind === 'sofia') {
        // run: the leaning torso with both fists up front, as in her run guide; sprint tips the whole upper body further forward
        const LEAN = -0.2;
        const sprintArm = (sw, ex) => ({ p: 'side-run-arm', r: LEAN + 0.22 * sw, ...HIP, ...ex });
        Object.assign(anims, {
          'side-run': { view: 'side', label: 'RUN', parts: ['side-run-torso', 'side-run-arm', 'side-leg', 'side-leg-kick'],
            pose: (t, C = 0.5) => runPose(t, C, 'side-run-torso', (sw, ex) => armL('side-run-arm', 0.3 * sw, ex), 0) },
          'side-sprint': { view: 'side', label: 'SPRINT', parts: ['side-run-torso', 'side-run-arm', 'side-leg', 'side-leg-kick'],
            pose: (t, C = 0.42) => runPose(t, C, 'side-run-torso', sprintArm, LEAN) }
        });
      }
      if (cfg.kind === 'jerome') Object.assign(anims, {
        'side-run': {
          view: 'side', label: 'RUN', parts: ['side-body', 'side-arm', 'side-leg', 'side-leg-kick'],
          pose: (t, C = 0.52) => runPose(t, C, 'side-body', (sw, ex) => armL('side-arm', 0.75 * sw, ex), -0.07)
        },
        'side-attack': {
          view: 'side', label: 'ATTACK', parts: ['side-attack-2', 'side-attack-1'], oneShot: 0.6,
          pose: (e) => ({ layers: oneShot([['side-attack-2', 0], ['side-attack-1', 0.16, -8], ['side-attack-2', 0.42]], e, 0.04), shadow: 1 })
        },
        'side-push': {
          view: 'side', label: 'PUSH', parts: ['side-push-2', 'side-push-1'], oneShot: 0.6,
          pose: (e) => ({ layers: oneShot([['side-push-2', 0], ['side-push-1', 0.08, -14], ['side-push-2', 0.38]], e, 0.04), shadow: 1 })
        },
        'side-pushed': {
          view: 'side', label: 'GOT PUSHED', parts: ['side-pushed'], oneShot: 0.6,
          pose: (e) => ({ layers: [{ p: 'side-pushed', x: 10 * Math.min(1, e * 5), r: 0.05 * Math.max(0, 1 - e * 1.6), rx: W / 2, ry: GROUND }], shadow: 1 })
        },
        'side-hurt': {
          view: 'side', label: 'HURT', parts: ['side-hurt'], oneShot: 0.5,
          pose: (e) => ({ layers: [{ p: 'side-hurt', x: 6 + Math.sin(e * 60) * 3 * Math.max(0, 1 - e * 2.5) }], shadow: 1 })
        }
      });
    }
    // ---------------- back view and badly-hurt poses (front-canvas parts)
    // a leg set: planted drawing, raised drawing (optional), and how far the foot rises between them
    // Where a part's drawing starts and ends vertically (rig units), measured once from the image.
    const metricsCache = {};
    function vspan(part) {
      if (metricsCache[part]) return metricsCache[part];
      const im = imgs[part];
      if (!im || !im.complete || !im.naturalWidth || typeof document === 'undefined') return null;
      const c = document.createElement('canvas'); c.width = 90; c.height = 210;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0, 90, 210);
      const d = g.getImageData(0, 0, 90, 210).data;
      let top = -1, bot = -1;
      for (let y = 0; y < 210 && top < 0; y++) for (let x = 0; x < 90; x++) if (d[(y * 90 + x) * 4 + 3] > 40) { top = y; break; }
      for (let y = 209; y >= 0 && bot < 0; y--) for (let x = 0; x < 90; x++) if (d[(y * 90 + x) * 4 + 3] > 40) { bot = y; break; }
      return (metricsCache[part] = { top: top * H / 210, bottom: (bot + 1) * H / 210 });
    }
    // A leg that lifts by getting shorter from the hip (so it never pulls away from the body);
    // halfway up, the drawn raised leg takes over at the same foot height.
    const legOf = (planted, raised, fallbackD = 30) => (lift) => {
      const up = smooth(lift), P = vspan(planted), R = raised && vspan(raised);
      if (!P) return { p: planted };
      const D = R ? P.bottom - R.bottom : fallbackD;
      const foot = P.bottom - up * D;
      if (R && up > 0.5) return { p: raised, sy: (foot - R.top) / (R.bottom - R.top), ay: R.top };
      return { p: planted, sy: (foot - P.top) / (P.bottom - P.top), ay: P.top };
    };
    // trembling when badly hurt: small uneven jitter
    const tremble = (t, k = 1) => ({ x: (Math.sin(t * 47) * 1.6 + Math.sin(t * 29.3) * 1.2) * k, y: Math.sin(t * 39.1) * 0.8 * k });
    const walkCycle = (t, C) => { const p = (t / C) % 1; return { p, lr: p < 0.5 ? wave(p * 2) : 0, ll: p >= 0.5 ? wave(p * 2 - 1) : 0 }; };
    if (imgsWanted('back-body')) {
      const bl = NO_RAISED ? legOf('back-leg-l', null, 32) : legOf('back-leg-l', 'back-leg-l-up');
      const br = NO_RAISED ? legOf('back-leg-r', null, 32) : legOf('back-leg-r', 'back-leg-r-up');
      const upParts = NO_RAISED ? [] : ['back-leg-l-up', 'back-leg-r-up'];
      Object.assign(anims, {
        'back-idle': { view: 'back', label: 'IDLE', parts: ['back-body', 'back-leg-l', 'back-leg-r'],
          pose: (t) => ({ layers: [bl(0), br(0), body('back-body', t)], shadow: 1 }) },
        'back-walk': { view: 'back', label: 'WALK', parts: ['back-body', 'back-leg-l', 'back-leg-r', ...upParts],
          pose: (t, C = 1.05) => {
            const { lr, ll } = walkCycle(t, C);
            return { layers: [bl(ll), br(lr), body('back-body', t, { x: (lr - ll) * 4, y: -Math.max(ll, lr) * 9, breath: 0.4 })], shadow: 1 - Math.max(ll, lr) * 0.05 };
          } },
        'back-run': { view: 'back', label: 'RUN', parts: ['back-body', 'back-leg-l', 'back-leg-r', ...upParts],
          pose: (t, C = 0.52) => {
            const { lr, ll } = walkCycle(t, C), air = Math.max(ll, lr);
            return { layers: [bl(ll), br(lr), body('back-body', t, { x: (lr - ll) * 6, y: -air * 16, breath: 0 })], shadow: 1 - air * 0.12 };
          } }
      });
      // knocked down: on the floor, crawling one hand (and a knee) at a time. Each survivor's drawings sit on
      // 1192×1121 sheets at the usual scale; Y lifts each view so its lowest point rests on the floor line.
      const CRAWL = {
        mina:   { Y: { f: 276, s: 315, b: 208 }, f: ['crawl-f1', 'crawl-f2'], s: ['crawl-s1', 'crawl-s2', 'crawl-s1', 'crawl-s3'], sDown: 'crawl-s1', b: ['crawl-b1', 'crawl-b2'] },
        adrian: { Y: { f: 359, s: 396, b: 208 }, f: ['crawl-f1', 'crawl-f2'], s: ['crawl-s1', 'crawl-s2'], sDown: 'crawl-s1', b: ['crawl-b1', 'crawl-b1'] }
      }[cfg.kind];
      if (CRAWL) {
        const Y = CRAWL.Y;
        const lay = (p, v, extra = {}) => ({ p, y: Y[v] + (extra.y || 0), x: extra.x || 0 });
        const shiver = (t) => Math.sin(t * 31) * 1.2 + Math.sin(t * 17.3) * 0.8;
        const still = (p, v) => (t) => ({ layers: [lay(p, v, { y: -Math.sin(t * 2.4) * 3, x: shiver(t) })], shadow: 1 });
        const cycle = (frames, v, C) => (t, CC = C) => {
          const p = (t / CC) % 1, i = Math.floor(p * frames.length), u = p * frames.length - i;
          return { layers: [lay(frames[i], v, { y: -Math.sin(Math.PI * u) * 4, x: shiver(t) * 0.6 })], shadow: 1 };
        };
        const uniq = (a) => [...new Set(a)];
        Object.assign(anims, {
          'down-front': { view: 'front', label: 'DOWN', parts: [CRAWL.f[0]], pose: still(CRAWL.f[0], 'f') },
          'crawl-front': { view: 'front', label: 'CRAWL', parts: uniq(CRAWL.f), pose: cycle(CRAWL.f, 'f', 1.1) },
          'down-side': { view: 'side', label: 'DOWN', parts: [CRAWL.sDown], pose: still(CRAWL.sDown, 's') },
          'crawl-side': { view: 'side', label: 'CRAWL', parts: uniq(CRAWL.s), pose: cycle(CRAWL.s, 's', 1.4) },
          'down-back': { view: 'back', label: 'DOWN', parts: [CRAWL.b[0]], pose: still(CRAWL.b[0], 'b') },
          'crawl-back': { view: 'back', label: 'CRAWL', parts: uniq(CRAWL.b), pose: (t, C = 1.1) => {
            const p = (t / C) % 1, k = p < 0.5 ? 0 : 1, u = (p * 2) % 1;
            return { layers: [lay(CRAWL.b[k], 'b', { y: -Math.sin(Math.PI * u) * 4, x: (k ? 1 : -1) * Math.sin(Math.PI * u) * 5 })], shadow: 1 };
          } }
        });
      }
      if (cfg.kind === 'sofia') anims['back-run'] = {
        // from behind, four beats: one foot down and the other kicked up, then in the air with one knee coming
        // forward (drawn shorter) and the other kicked back, then the same on the other side
        view: 'back', label: 'RUN', parts: ['back-body', 'back-leg-l', 'back-leg-r', 'back-leg-l-fwd', 'back-leg-r-fwd', 'back-leg-l-kick', 'back-leg-r-kick'],
        pose: (t, C = 0.52) => {
          const p = (t / C) % 1, k = Math.floor(p * 4) % 4, air = Math.abs(Math.sin(TAU * p * 2));
          const beats = [['back-leg-l', 'back-leg-r-kick'], ['back-leg-l-kick', 'back-leg-r-fwd'], ['back-leg-l-kick', 'back-leg-r'], ['back-leg-l-fwd', 'back-leg-r-kick']];
          const fly = k % 2 ? -14 : 0, y = fly - air * 6;
          return { layers: [{ p: beats[k][0], y }, { p: beats[k][1], y }, body('back-body', t, { x: Math.sin(TAU * p) * 5, y, breath: 0 })], shadow: 1 - (k % 2 ? 0.12 : 0) };
        }
      };
      if (cfg.kind === 'mina') Object.assign(anims, {
        // from behind with the bat over her shoulder
        'back-bat-idle': { view: 'back', label: 'IDLE WITH BAT', parts: ['back-bat-body', 'back-leg-l', 'back-leg-r'],
          pose: (t) => ({ layers: [bl(0), br(0), body('back-bat-body', t)], shadow: 1 }) },
        'back-bat-walk': { view: 'back', label: 'WALK WITH BAT', parts: ['back-bat-body', 'back-leg-l', 'back-leg-r', ...upParts],
          pose: (t, C = 1.05) => {
            const { lr, ll } = walkCycle(t, C);
            return { layers: [bl(ll), br(lr), body('back-bat-body', t, { x: (lr - ll) * 4, y: -Math.max(ll, lr) * 9, breath: 0.4 })], shadow: 1 - Math.max(ll, lr) * 0.05 };
          } },
        'back-bat-run': { view: 'back', label: 'RUN WITH BAT', parts: ['back-bat-body', 'back-leg-l', 'back-leg-r', ...upParts],
          pose: (t, C = 0.52) => {
            const { lr, ll } = walkCycle(t, C), air = Math.max(ll, lr);
            return { layers: [bl(ll), br(lr), body('back-bat-body', t, { x: (lr - ll) * 6, y: -air * 16, breath: 0 })], shadow: 1 - air * 0.12 };
          } }
      });
    }
    if (imgsWanted('hurt-body')) {
      // front: Adrian has his own hurt legs; Jerome keeps his normal legs
      const own = cfg.kind === 'adrian', oli = cfg.kind === 'oliver';
      const hl = own ? legOf('hurt-leg-l', 'hurt-leg-l-up') : oli ? legOf('hurt-leg-l', null, 26) : legOf('leg-l', null, 26);
      const hr = own ? legOf('leg-r', 'hurt-leg-r-up') : oli ? legOf('hurt-leg-r', null, 26) : legOf('leg-r', null, 26);
      const hurtParts = own ? ['hurt-body', 'hurt-leg-l', 'leg-r', 'hurt-leg-l-up', 'hurt-leg-r-up'] : oli ? ['hurt-body', 'hurt-leg-l', 'hurt-leg-r'] : ['hurt-body', 'leg-l', 'leg-r'];
      const hb = (t, extra = {}) => { const j = tremble(t); return { ...body('hurt-body', t * 1.6, { breath: 1.4, ...extra }), x: (extra.x || 0) + j.x, y: (extra.y || 0) + j.y - breath(t * 1.6, 1.4) * 4 }; };
      Object.assign(anims, {
        'hurt-idle': { view: 'front', label: 'BADLY HURT', parts: hurtParts,
          pose: (t) => ({ layers: [hl(0), hr(0), hb(t)], shadow: 1 }) },
        ...(HAS_PANIC ? panicMoves((ll, lr) => [hl(ll), hr(lr)], (t, extra) => body('panic-body', t, extra), hurtParts.filter((p) => p !== 'hurt-body')) : {}),
        // limping: the bad leg (left) lifts slowly and low, the good one steps quickly; the body dips onto the bad side
        'hurt-walk': { view: 'front', label: 'HURT WALK', parts: hurtParts,
          pose: (t, C = 1.6) => {
            const p = (t / C) % 1;
            const lr = p < 0.38 ? wave(p / 0.38) : 0, ll = p >= 0.38 ? wave((p - 0.38) / 0.62) * 0.6 : 0;
            const dip = p >= 0.38 ? Math.sin(Math.PI * (p - 0.38) / 0.62) * 8 : 0;
            return { layers: [hl(ll), hr(lr), hb(t, { x: (lr - ll) * 4 - dip * 0.4, y: dip - lr * 6 })], shadow: 1 };
          } }
      });
    }
    if (imgsWanted('hs-body') || imgsWanted('side-hurt-body')) {
      // side, badly hurt: hunched torso and a stiff limp
      const adrianHS = imgsWanted('hs-body');
      const HIP2 = adrianHS ? { rx: 307, ry: 505 } : (SF ? SF.P(...SF.hip) : { rx: 225, ry: 520 });
      const torso = adrianHS ? 'hs-body' : 'side-hurt-body';
      const legP = adrianHS ? 'hs-leg' : 'side-leg';
      const lg = (ang, extra = {}) => ({ p: legP, r: ang, ...HIP2, ...extra });
      const tb = (t, extra = {}) => { const j = tremble(t); const b = breath(t * 1.6, 1.4); return { p: torso, x: (extra.x || 0) + j.x, y: (extra.y || 0) + j.y - b * 4, r: extra.r || 0, ...HIP2 }; };
      Object.assign(anims, {
        'side-hurt-idle': { view: 'side', label: 'BADLY HURT', parts: [torso, legP],
          pose: (t) => ({ layers: [lg(0.04, { f: 'dim', x: 8 }), lg(-0.03), tb(t)], shadow: 1 }) },
        'side-hurt-walk': { view: 'side', label: 'HURT WALK', parts: [torso, legP],
          pose: (t, C = 1.5) => {
            const p = (t / C) % 1;
            const good = p < 0.4, u = good ? p / 0.4 : (p - 0.4) / 0.6;
            const swing = Math.sin(Math.PI * u) * (good ? 0.32 : 0.16);
            const fwd = good ? swing : -swing * 0.5, back = good ? -swing * 0.5 : swing;
            const dip = good ? 0 : Math.sin(Math.PI * u) * 9;
            return { layers: [lg(back, { f: 'dim', x: 8, y: good ? 0 : -Math.sin(Math.PI * u) * 6 }), lg(fwd, { y: good ? -Math.sin(Math.PI * u) * 10 : 0 }), tb(t, { y: dip, r: -0.03 - dip * 0.003 })], shadow: 1 };
          } }
      });
    }
    if (cfg.kind === 'mina') {
      // her hurt legs (also used under the item poses) are drawn a little higher than her standing legs
      const DY = 26;
      const hl = legOf('hurt-leg-l', 'hurt-leg-l-up'), hr = legOf('hurt-leg-r', 'hurt-leg-r-up');
      const down = (L) => ({ ...L, y: (L.y || 0) + DY });
      const legsHurt = (ll = 0, lr = 0) => [down(hl(ll)), down(hr(lr))];
      const torso = (p, t, extra = {}) => down(body(p, t, extra));
      const HP = ['hurt-leg-l', 'hurt-leg-r', 'hurt-leg-l-up', 'hurt-leg-r-up'];
      const hb = (t, extra = {}) => { const j = tremble(t); const b = torso('hurt-body', t * 1.6, { breath: 1.4, ...extra }); return { ...b, x: b.x + j.x, y: b.y + j.y }; };
      // holding, then raising it to the mouth a few times, then holding again
      const consume = (hold, use) => (e) => {
        const using = e > 0.25 && e < 1.65, sip = using ? Math.sin((e - 0.25) / 1.4 * Math.PI * 3) : 0;
        return { layers: [...legsHurt(), torso(using ? use : hold, e, { breath: 0.3, y: using ? -Math.abs(sip) * 3 : 0 })], shadow: 1 };
      };
      Object.assign(anims, panicMoves(legsHurt, (t, extra) => torso('panic-body', t, extra), HP));
      Object.assign(anims, {
        hit: {
          label: 'HIT', parts: ['hit-flinch', 'body', 'leg-l', 'leg-r'], oneShot: 0.5,
          // a blow from a zombie: she flinches, knee up, shaking, then settles back
          pose: (e) => {
            if (e > 0.38) return { layers: [leg('l', 0), leg('r', 0), body('body', e)], shadow: 1 };
            const k = Math.max(0, 1 - e * 2.6);
            return { layers: [{ p: 'hit-flinch', x: Math.sin(e * 70) * 5 * k + 6, y: -11 }], shadow: 1 };
          }
        },
        knocked: {
          label: 'HIT BY FRIEND', parts: ['knocked', 'body', 'leg-l', 'leg-r'], oneShot: 0.7,
          // a teammate's punch knocks her off her feet for a moment: up, hang, drop, land with a squash
          pose: (e) => {
            if (e < 0.5) {
              const h = Math.sin(Math.PI * e / 0.5);
              return { layers: [{ p: 'knocked', x: e * 30, y: -h * 46 + 30, r: -0.06 * h, rx: W / 2, ry: GROUND }], shadow: 1 - h * 0.3 };
            }
            const sq = Math.sin(Math.PI * Math.min(1, (e - 0.5) / 0.2)) * 0.03;
            return { layers: [leg('l', 0), leg('r', 0), { ...body('body', e), x: 15, sy: 1 - sq, ay: GROUND }], shadow: 1 };
          }
        },
        'hurt-idle': { view: 'front', label: 'BADLY HURT', parts: ['hurt-body', ...HP],
          pose: (t) => ({ layers: [...legsHurt(), hb(t)], shadow: 1 }) },
        'hurt-walk': { view: 'front', label: 'HURT WALK', parts: ['hurt-body', ...HP],
          pose: (t, C = 1.6) => {
            const p = (t / C) % 1;
            const lr = p < 0.38 ? wave(p / 0.38) : 0, ll = p >= 0.38 ? wave((p - 0.38) / 0.62) * 0.6 : 0;
            const dip = p >= 0.38 ? Math.sin(Math.PI * (p - 0.38) / 0.62) * 8 : 0;
            return { layers: [...legsHurt(ll, lr), hb(t, { x: (lr - ll) * 4 - dip * 0.4, y: dip - lr * 6 })], shadow: 1 };
          } },
        'hold-medkit': { label: 'HOLD MEDKIT', parts: ['hold-medkit', ...HP], pose: (t) => ({ layers: [...legsHurt(), torso('hold-medkit', t)], shadow: 1 }) },
        'hold-water':  { label: 'HOLD WATER', parts: ['hold-water', ...HP], pose: (t) => ({ layers: [...legsHurt(), torso('hold-water', t)], shadow: 1 }) },
        'hold-choc':   { label: 'HOLD CHOCOLATE', parts: ['hold-choc', ...HP], pose: (t) => ({ layers: [...legsHurt(), torso('hold-choc', t)], shadow: 1 }) },
        drink: { label: 'DRINK', parts: ['hold-water', 'drink', ...HP], oneShot: 1.9, pose: consume('hold-water', 'drink') },
        eat:   { label: 'EAT', parts: ['hold-choc', 'eat', ...HP], oneShot: 1.9, pose: consume('hold-choc', 'eat') }
      });
    }
    // alternate whole drawings in a loop with short dissolves
    function swapCycle(frames, p, win, base) {
      const n = frames.length, f = p * n, k2 = Math.floor(f), u = f - k2;
      const L = (i) => ({ ...base, p: frames[(i + n) % n] });
      if (u < win) return swap(L(k2 - 1), L(k2), 0.5 + u / (2 * win));
      if (u > 1 - win) return swap(L(k2), L(k2 + 1), (u - (1 - win)) / (2 * win));
      return [L(k2)];
    }
    Object.values(anims).forEach((a) => { a.view = a.view || 'front'; });

    const imgs = {};
    new Set(Object.values(anims).flatMap((a) => a.parts)).forEach((p) => {
      const i2 = new Image(); i2.src = `assets/archive/${id}/${p}.png`; imgs[p] = i2;
    });
    const ready = () => Object.values(imgs).every((i2) => i2.complete && i2.naturalWidth);
    // bat drawings are exported on a wider sheet so the bat isn't cut off (825×1125, 187.5 left and 75 above the normal box)
    const placeFor = (part) => part.startsWith('side-') && SF ? { x: SF.ox, y: SF.oy, w: SF.w, h: SF.h }
      : part.startsWith('bat-') ? { x: -187.5, y: -75, w: 825, h: 1125 }
      : part.startsWith('crawl-') ? { x: -222, y: 0, w: 894, h: 841 }        // Mia on the floor: 1192×1121 sheets at her usual scale
      : part.startsWith('sk-') ? { x: -165, y: 380, w: 715, h: 673 }      // two-person test sketches (1192×1121 sheet), shrunk so both fit
      : { x: 0, y: 0, w: W, h: H };

    // Parts are shrunk once to the size they are shown at (and tinted once), instead of every frame.
    const cache = new Map();
    const TINTS = { dim: 'rgba(0,0,0,0.38)', red: 'rgba(205,25,25,0.5)' };
    function bitmap(part, tint, px) {
      const im = imgs[part];
      const target = Math.min(im.naturalWidth, Math.max(32, 2 ** Math.ceil(Math.log2(px))));
      const key = part + '|' + (tint || '') + '|' + target;
      let c = cache.get(key);
      if (!c) {
        c = document.createElement('canvas');
        c.width = target; c.height = Math.max(1, Math.round(target * im.naturalHeight / im.naturalWidth));
        const g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(im, 0, 0, c.width, c.height);
        if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = TINTS[tint]; g.fillRect(0, 0, c.width, c.height); }
        cache.set(key, c);
      }
      return c;
    }
    // draw a pose in rig units (450×1050, feet at `ground`); the caller sets up the transform
    function drawLayers(ctx, layers, opts = {}) {
      const m = ctx.getTransform(), scale = Math.hypot(m.a, m.b) || 1;
      for (const L of layers) {
        const im = imgs[L.p]; if (!im || !im.complete || !im.naturalWidth || (L.a ?? 1) <= 0.001) continue;
        const pl = placeFor(L.p);
        const tint = opts.tint || (L.f === 'dim' ? 'dim' : null);
        ctx.save();
        ctx.globalAlpha *= L.a ?? 1;
        ctx.translate(L.x || 0, L.y || 0);
        if (L.r) { ctx.translate(L.rx, L.ry); ctx.rotate(L.r); ctx.translate(-L.rx, -L.ry); }
        if (L.sy && L.sy !== 1) { ctx.translate(0, L.ay); ctx.scale(1, L.sy); ctx.translate(0, -L.ay); }
        ctx.drawImage(bitmap(L.p, tint, pl.w * scale * (L.sy || 1)), pl.x, pl.y, pl.w, pl.h);
        ctx.restore();
      }
    }
    return { id, W, H, ground: GROUND, waist: WAIST, anims, imgs, ready, drawLayers, clearCache: () => cache.clear(), pose: (k, t, C) => anims[k].pose(t, C) };
  }

  return { W, H, has: (id) => !!CONFIG[id] && !CONFIG[id].archiveOnly, create };
})();
