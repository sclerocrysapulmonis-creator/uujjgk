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

  // Side-view drawings: each character's own canvas, scale and joints (in that canvas's pixels).
  // They are mapped into rig units so the feet land on the floor line at the same height as the front view.
  const SIDE = {
    adrian: { cw: 560, ch: 836, k: 1000 / 763, cx: 280, feet: 828, hip: [265, 445], shoulder: [305, 300], waist: 540 },
    jerome: { cw: 1167, ch: 1507, k: 0.75, x0: -290 * 0.75, y0: -100 * 0.75, hip: [577, 825], shoulder: [607, 565], waist: 925 }
  };
  function sideFrame(id, ground) {
    const sd = SIDE[id]; if (!sd) return null;
    const ox = sd.x0 ?? W / 2 - sd.cx * sd.k, oy = sd.y0 ?? ground - sd.feet * sd.k;
    return { ...sd, ox, oy, w: sd.cw * sd.k, h: sd.ch * sd.k, P: (x, y) => ({ rx: ox + x * sd.k, ry: oy + y * sd.k }) };
  }
  // per character: where the feet touch the floor, where the jacket ends, and which moves exist
  const CONFIG = {
    adrian: { ground: 1007, waist: 630, kind: 'adrian' },
    jerome: { ground: 1027, waist: 658, kind: 'jerome' }
  };

  // swap between two drawings without a hard cut: the new one fades in on top,
  // then the old one fades out underneath, so nothing ever turns see-through
  function swap(a, b, k) {
    k = clamp01(k);
    if (k <= 0) return [a];
    if (k >= 1) return [b];
    return k < 0.5 ? [a, { ...b, a: (b.a ?? 1) * smooth(k * 2) }] : [{ ...a, a: (a.a ?? 1) * smooth(2 - k * 2) }, b];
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
      sprint: { label: 'SPRINT', parts: ['sprint-1', 'sprint-2'], pose: (t, C = 0.56) => run(t, C, ['sprint-1', 'sprint-2'], 16, 0.012) },
      hard:   { label: 'SPRINT HARDER', parts: ['sprint-hard-1', 'sprint-hard-2'], pose: (t, C = 0.78) => run(t, C, ['sprint-hard-1', 'sprint-hard-2'], 11, 0.018) }
    };
    else anims = {
      ...standing,
      // his walk is drawn as two full poses; standing straight goes in between as the passing pose
      walk:   { label: 'WALK', parts: ['walk-1', 'stand', 'walk-2'], pose: (t, C = 1.15) => step4(t, C, ['walk-1', 'stand', 'walk-2', 'stand'], 9) },
      run:    { label: 'RUN', parts: ['run-1', 'run-2'], pose: (t, C = 0.6) => run(t, C, ['run-1', 'run-2'], 15, 0.012) },
      sprint: { label: 'SPRINT', parts: ['sprint-1', 'sprint-2'], pose: (t, C = 0.5) => run(t, C, ['sprint-1', 'sprint-2'], 18, 0.014) }
    };

    // ---------------- side view (drawn facing left, mirrored for right)
    const SF = sideFrame(id, GROUND);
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
        'side-punch': {
          view: 'side', label: 'PUNCH', parts: ['side-guard-2', 'side-punch-1', 'side-punch-2'], oneShot: 0.45,
          pose: (e) => ({ layers: oneShot([['side-guard-2', 0], ['side-punch-1', 0.03, -10], ['side-punch-2', 0.13, -6], ['side-guard-2', 0.34]], e, 0.04), shadow: 1 })
        },
        'side-hurt': {
          view: 'side', label: 'HURT', parts: ['side-hurt'], oneShot: 0.5,
          pose: (e) => ({ layers: [{ p: 'side-hurt', x: 6 + Math.sin(e * 60) * 3 * Math.max(0, 1 - e * 2.5) }], shadow: 1 })
        }
      });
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
    const placeFor = (part) => part.startsWith('side-') && SF ? { x: SF.ox, y: SF.oy, w: SF.w, h: SF.h } : { x: 0, y: 0, w: W, h: H };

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
    return { id, W, H, ground: GROUND, waist: WAIST, anims, imgs, ready, drawLayers, pose: (k, t, C) => anims[k].pose(t, C) };
  }

  return { W, H, has: (id) => !!CONFIG[id], create };
})();
