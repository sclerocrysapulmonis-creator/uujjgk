// Fullscreen that follows you from page to page.
// Browsers drop fullscreen on every page change and only allow it again after a tap or key,
// so we remember the choice and switch back on at the first touch on each new page.
(function () {
  const KEY = 'uujjgk_fs';
  const el = document.documentElement;
  const isOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const can = !!(el.requestFullscreen || el.webkitRequestFullscreen);
  const want = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const setWant = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} };
  function enter() {
    try { const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }
  function exit() {
    try { const p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
  }

  let leaving = false;
  addEventListener('pagehide', () => { leaving = true; });
  addEventListener('beforeunload', () => { leaving = true; });

  // the first tap or key on this page brings fullscreen back
  function again() { if (want() && !isOn() && !leaving) enter(); }
  addEventListener('pointerdown', again, true);
  addEventListener('keydown', e => { if (e.key !== 'Escape') again(); }, true);

  // a small button in the corner on every page
  let btn;
  function paint() {
    if (!btn) return;
    btn.textContent = isOn() ? '⤡' : '⛶';
    btn.title = isOn() ? 'Exit fullscreen' : 'Fullscreen';
    const cb = document.getElementById('fullscreen'); if (cb) cb.checked = want();
  }
  function onChange() {
    // leaving with Esc / the browser's own button means "stop"; a page change doesn't
    if (!isOn() && !leaving) setWant(false);
    paint();
  }
  document.addEventListener('fullscreenchange', onChange);
  document.addEventListener('webkitfullscreenchange', onChange);

  window.UFS = {
    on() { setWant(true); enter(); paint(); },
    off() { setWant(false); if (isOn()) exit(); paint(); },
    toggle() { (isOn() ? this.off() : this.on()); },
    get wanted() { return want(); }
  };

  // corner that is free on each page: in the game, bottom right beside the connection line
  function place() {
    if (!btn) return;
    const net = document.getElementById('net');
    if (net && document.getElementById('c')) {
      const shown = getComputedStyle(net).display !== 'none' && net.offsetHeight > 0;
      Object.assign(btn.style, { top: '', bottom: shown ? '12px' : '10px', right: shown ? (12 + net.offsetWidth + 8) + 'px' : '12px' });
    } else if (/archive\.html/.test(location.pathname)) Object.assign(btn.style, { top: '', right: '8px', bottom: '8px' });
    else Object.assign(btn.style, { top: '8px', right: '8px', bottom: '' });
  }
  function mount() {
    if (!can) return;   // iPhone Safari has no fullscreen for pages
    btn = document.createElement('button');
    btn.id = 'fsbtn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Fullscreen');
    btn.style.cssText = 'position:fixed;z-index:9998;width:36px;height:36px;border-radius:9px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.45);color:#fff;font:20px/1 system-ui,sans-serif;cursor:pointer;opacity:.7;padding:0';
    btn.addEventListener('pointerdown', e => e.stopPropagation(), true);
    btn.addEventListener('click', e => { e.stopPropagation(); UFS.toggle(); });
    document.body.append(btn);
    place(); addEventListener('resize', place); setInterval(place, 500);
    const cb = document.getElementById('fullscreen');
    if (cb) cb.addEventListener('change', e => { e.stopImmediatePropagation(); e.target.checked ? UFS.on() : UFS.off(); }, true);
    paint();
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mount); else mount();
})();
