
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FONT = 'Nunito, system-ui, -apple-system, Segoe UI, sans-serif';
  const hex = (c, k) => {
    const n = parseInt(c.slice(1), 16);
    let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    r = r | 0; g = g | 0; b = b | 0;
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | (b | 0)).toString(16).slice(1);
  };
  const pathRR = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const txt = (c, s, x, y, size, col, al = 'center', w = 900, stroke) => {
    c.font = `${w} ${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle';
    if (stroke) { c.lineWidth = Math.max(2, size * .16); c.lineJoin = 'round'; c.strokeStyle = stroke; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  };

  const baseCss = (id, ac) => {
    const q = '.gm-' + id;
    return `
${q}{--ac:${ac};align-items:stretch;gap:12px;font-family:${FONT}}
${q} *{box-sizing:border-box}
${q} .hs-menu{position:relative;width:100%;max-width:980px;margin:0 auto;border-radius:16px;padding:clamp(12px,1.8vw,20px);color:#eaf0ff;background:radial-gradient(1200px 500px at 20% -10%,color-mix(in srgb,var(--ac) 38%,#0e1630),#0b1226 60%);box-shadow:0 16px 40px -22px rgba(5,10,30,.9);user-select:none}
${q} .hs-menu[hidden],${q} .hs-play[hidden],${q} .hs-ov[hidden]{display:none}
${q} .hs-logo{font:900 clamp(30px,5.4vw,52px)/1 ${FONT};letter-spacing:-.03em;margin:0;text-shadow:0 3px 0 rgba(0,0,0,.35)}
${q} .hs-logo b{color:var(--ac);font-weight:900}
${q} .hs-tag{margin:4px 0 10px;font-weight:700;opacity:.78;font-size:clamp(12px,1.6vw,15px)}
${q} .hs-sec{margin:10px 0 5px;font:900 11px/1 ${FONT};letter-spacing:.14em;text-transform:uppercase;opacity:.65}
${q} .hs-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
${q} .hs-chip{appearance:none;border:2px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#eaf0ff;border-radius:999px;padding:8px 14px;font:800 13px/1 ${FONT};cursor:pointer;transition:transform .15s,background .15s,border-color .15s;min-height:36px}
${q} .hs-chip:hover{background:rgba(255,255,255,.16)}
${q} .hs-chip.on{background:var(--ac);border-color:var(--ac);color:#fff;box-shadow:0 6px 16px -8px var(--ac)}
${q} .hs-chip:disabled{opacity:.35;pointer-events:none}
${q} .hs-go{appearance:none;border:0;border-radius:14px;padding:14px 22px;font:900 clamp(14px,2vw,17px)/1 ${FONT};color:#fff;background:var(--ac);cursor:pointer;box-shadow:0 8px 0 color-mix(in srgb,var(--ac) 55%,#000),0 14px 24px -10px rgba(0,0,0,.6);transition:transform .12s,box-shadow .12s;min-height:48px}
${q} .hs-go:hover{transform:translateY(-2px)}
${q} .hs-go:active{transform:translateY(5px);box-shadow:0 3px 0 color-mix(in srgb,var(--ac) 55%,#000)}
${q} .hs-go.alt{background:#2c3a66;box-shadow:0 8px 0 #18213f,0 14px 24px -10px rgba(0,0,0,.6)}
${q} .hs-go.sm{padding:10px 16px;font-size:14px;min-height:40px;box-shadow:0 5px 0 color-mix(in srgb,var(--ac) 55%,#000)}
${q} .hs-go.alt.sm{box-shadow:0 5px 0 #18213f}
${q} .hs-go:disabled{opacity:.4;pointer-events:none}
${q} .hs-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px;margin-top:4px}
${q} .hs-orow{display:flex;align-items:center;gap:10px;margin:5px 0;flex-wrap:wrap}
${q} .hs-orow .hs-sec{margin:0;min-width:112px}
${q} .hs-orow .hs-row{gap:6px}
${q} .hs-orow .hs-chip{padding:6px 11px;min-height:30px;font-size:12px}
${q} .hs-mode{appearance:none;text-align:left;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#eaf0ff;border-radius:12px;padding:9px 11px;cursor:pointer;font-family:${FONT};transition:transform .15s,border-color .15s,background .15s}
${q} .hs-mode:hover{transform:translateY(-2px);background:rgba(255,255,255,.12);border-color:var(--ac)}
${q} .hs-mode b{display:block;font-size:15px;font-weight:900;margin-bottom:3px}
${q} .hs-mode span{display:block;font-size:11px;font-weight:600;opacity:.75;line-height:1.35}
${q} .hs-chars{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}
${q} .hs-char{appearance:none;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);border-radius:12px;padding:6px 4px 8px;color:#eaf0ff;cursor:pointer;font:800 11px/1.2 ${FONT};display:flex;flex-direction:column;align-items:center;gap:3px}
${q} .hs-char canvas{width:54px;height:54px}
${q} .hs-char.on{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 35%,transparent)}
${q} .hs-char small{font-weight:700;opacity:.7;font-size:10px}
${q} .hs-info{margin-top:8px;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.28);font-size:13px;font-weight:600;line-height:1.45}
${q} .hs-info b{color:var(--ac)}
${q} .hs-help{margin:14px 0 0;font-size:12px;font-weight:600;opacity:.65;line-height:1.55}
${q} .hs-help kbd{background:rgba(255,255,255,.14);border-radius:5px;padding:1px 6px;font:800 11px ${FONT}}
${q} .hs-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
${q} .hs-play{position:relative;width:100%}
${q} .hs-stage{position:relative;margin:0 auto;container-type:inline-size;border-radius:14px;overflow:hidden;background:#000;line-height:0}
${q} .hs-stage canvas{width:100%!important;border-radius:0;touch-action:none;-webkit-touch-callout:none;display:block}
${q} .hs-ov{position:absolute;inset:0;z-index:3;display:grid;place-items:center;padding:3cqw;background:rgba(6,10,26,.72);backdrop-filter:blur(4px);color:#eaf0ff;line-height:1.3;overflow:auto}
${q} .hs-oc{width:min(100%,520px);text-align:center;padding:2.4cqw 3cqw}
${q} .hs-oh{margin:0 0 1.2cqw;font:900 clamp(20px,5.2cqw,44px)/1.05 ${FONT};letter-spacing:-.02em}
${q} .hs-op{margin:0 0 2cqw;font-weight:700;font-size:clamp(11px,2cqw,16px);opacity:.88}
${q} .hs-ob{display:flex;flex-wrap:wrap;gap:1.4cqw;justify-content:center;margin-top:1.6cqw}
${q} .hs-ob .hs-go{padding:clamp(8px,1.6cqw,14px) clamp(12px,2.4cqw,22px);min-height:0;font-size:clamp(11px,2cqw,16px)}
${q} .hs-stat{display:flex;gap:2cqw;justify-content:center;margin:0 0 2cqw;flex-wrap:wrap}
${q} .hs-stat div{background:rgba(255,255,255,.1);border-radius:10px;padding:.9cqw 2cqw;min-width:11cqw}
${q} .hs-stat span{display:block;font:900 clamp(8px,1.4cqw,11px) ${FONT};letter-spacing:.1em;text-transform:uppercase;opacity:.65}
${q} .hs-stat b{font:900 clamp(14px,3.2cqw,26px) ${FONT}}
${q} .hs-pad{display:none;justify-content:space-between;align-items:flex-end;gap:10px;padding:10px 4px 2px;touch-action:none;user-select:none;-webkit-user-select:none}
${q} .hs-pad.on{display:flex}
${q} .hs-pg{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}
${q} .hs-pg.r{justify-content:flex-end}
${q} .hs-pb{width:clamp(54px,17vw,78px);height:clamp(54px,17vw,78px);border-radius:50%;border:3px solid rgba(255,255,255,.55);background:color-mix(in srgb,var(--ac) 55%,#14204a);color:#fff;font:900 clamp(11px,3.3vw,15px)/1.1 ${FONT};display:grid;place-items:center;text-align:center;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 5px 0 rgba(0,0,0,.35)}
${q} .hs-pb.mv{border-radius:22px;width:clamp(62px,19vw,92px);background:#27386b}
${q} .hs-pb.on{filter:brightness(1.5);transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
${q} .hs-pb.big{width:clamp(66px,21vw,96px);height:clamp(66px,21vw,96px)}
${q} .hs-pb.gold{background:#c78a07}
@media (max-width:640px){${q} .hs-menu{padding:12px}${q} .hs-chip{padding:7px 11px;font-size:12px}}
`;
  };

  function bgHost(api, root, want, fn) {
    let w = null, iv = 0, last = 0, raf = 0, dead = false;
    const stop = () => { if (w) { try { w.terminate(); } catch (e) {} w = null; } if (iv) { clearInterval(iv); iv = 0; } };
    const tick = () => {
      if (dead) return;
      if (!root.isConnected) { dead = true; stop(); return; }
      const now = performance.now();
      if (!document.hidden || now - raf < 250 || !want()) { last = now; return; }
      let dt = Math.min(1, (now - last) / 1000);
      last = now;
      while (dt > 1e-6) { const d = Math.min(.05, dt); dt -= d; fn(d, now); }
    };
    const start = () => {
      stop(); last = performance.now();
      try { const u = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},33)'], { type: 'text/javascript' })); w = new Worker(u); URL.revokeObjectURL(u); w.onmessage = tick; w.onerror = () => { w = null; if (!iv && !dead) iv = setInterval(tick, 250); }; }
      catch (e) { w = null; iv = setInterval(tick, 250); }
    };
    api.loop(() => { raf = performance.now(); });
    api.on(document, 'visibilitychange', () => { if (dead) return; if (document.hidden && want()) start(); else stop(); });
    return () => { dead = true; stop(); };
  }

  function makeShell(root, api, G) {
    const net = api.net, invited = !!net.invite;
    const saved = api.load() || {};
    const sh = { picks: {}, api, G, root, opt: Object.assign({}, G.defaults, saved.opt || {}), prog: saved.prog || {}, net };
    sh.persist = () => api.save({ opt: sh.opt, prog: sh.prog });
    const STEP = 1 / (G.hz || 60);
    root.innerHTML = '<div class="hs-menu"></div><div class="hs-play" hidden><div class="hs-stage"><div class="hs-ov" hidden></div></div><div class="hs-pad"></div></div>';
    const menuEl = root.children[0], playEl = root.children[1], stage = playEl.children[0], ovEl = stage.children[0], padEl = playEl.children[1];
    const cv = api.canvas(G.W, G.H, stage);
    stage.prepend(cv.canvas);
    stage.style.width = `min(100%, ${G.W}px, calc((100dvh - var(--goff, 250px)) * ${(G.W / G.H).toFixed(4)}))`;
    sh.cv = cv; sh.ctx = cv.ctx; sh.canvas = cv.canvas; sh.W = G.W; sh.H = G.H;
    sh.scale = () => cv.canvas.width / G.W;

    let ac = null, mg = null, nb = null;
    sh.AC = () => {
      if (api.muted) return null;
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        try { ac = new A(); } catch (e) { return null; }
        mg = ac.createGain(); mg.gain.value = .55; mg.connect(ac.destination);
        nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    sh.tone = (type, f0, f1, dur, vol, at = 0) => {
      const a = sh.AC(); if (!a || vol <= 0) return;
      const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(mg); o.start(t); o.stop(t + dur + .03);
    };
    sh.noise = (ft, f0, f1, q, dur, vol, at = 0, att = .005) => {
      const a = sh.AC(); if (!a || vol <= 0) return;
      const t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nb; s.loop = true; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(mg); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
    };
    const gate = {};
    const BASE_SND = {
      click() { sh.tone('sine', 660, 900, .05, .12); },
      beep() { sh.tone('square', 880, 880, .09, .06); },
      go() { sh.tone('square', 1320, 1320, .3, .07); sh.tone('triangle', 660, 660, .3, .1); },
      whistle() { for (let i = 0; i < 2; i++) { sh.tone('square', 2550, 2550, .15, .035, i * .19); sh.tone('square', 2690, 2690, .15, .03, i * .19 + .02); } },
      cheer() {
        sh.noise('bandpass', 900, 1300, .6, 1.8, .26, 0, .25); sh.noise('bandpass', 2300, 1900, 1, 1.5, .09, .05, .2);
        for (let i = 0; i < 5; i++) { const f = rnd(460, 780); sh.tone('sine', f, f * 1.5, rnd(.3, .6), .035, rnd(0, .7)); }
      },
      buzzer() { sh.tone('sawtooth', 150, 148, .7, .09); sh.tone('square', 152, 150, .7, .05); },
      win() { [523, 659, 784, 1047].forEach((f, i) => { sh.tone('square', f, f, .2, .05, i * .12); sh.tone('triangle', f / 2, f / 2, .26, .09, i * .12); }); sh.tone('triangle', 1047, 1047, .6, .08, .5); },
      lose() { sh.tone('sine', 330, 140, .6, .09); sh.tone('triangle', 220, 90, .8, .08, .2); }
    };
    sh.snd = (n, a, b) => {
      if (api.muted || scr === 'menu') return;
      const f = (G.sounds && G.sounds[n]) || BASE_SND[n];
      if (!f) return;
      const now = performance.now(), gp = (G.sndGap && G.sndGap[n]) || 0;
      if (now < (gate[n] || 0)) return;
      gate[n] = now + gp;
      try { f(sh, a, b); } catch (e) {}
    };
    sh.click = () => { if (!api.muted) { try { BASE_SND.click(); } catch (e) {} } };

    let scr = 'menu', role = 'local', S = null, V = null, plan = null, seats = [], me = 0, acc = 0, rk = 0, snapT = 0, saveT = 0, lastScore = '';
    const inp = [], netIn = [], mem = [];
    let netSeq = {};
    let seq = 0, lastMask = -1, lastSend = 0, off = 0, gK = -1, evq = [], hooked = false, lobbying = false, touchSeen = matchMedia('(pointer: coarse)').matches;
    const snaps = [];
    const SK = 'gameplay:rs-' + G.id;
    sh.get = () => ({ S, V, seats, me, role, plan, scr });
    sh.isHost = () => role === 'host';
    sh.isOnline = () => role !== 'local';
    sh.show = which => {
      scr = which;
      menuEl.hidden = which !== 'menu' && which !== 'lobby';
      playEl.hidden = !(which === 'play' || which === 'over' || which === 'wait');
    };
    sh.ov = html => { ovEl.innerHTML = html; ovEl.hidden = false; };
    sh.hideOv = () => { ovEl.hidden = true; ovEl.innerHTML = ''; };
    sh.card = (title, text, btns, extra = '') => sh.ov(`<div class="hs-oc"><h3 class="hs-oh">${title}</h3>${text ? `<p class="hs-op">${text}</p>` : ''}${extra}<div class="hs-ob">${btns}</div></div>`);
    sh.btn = (a, text, cls = '', data = '') => `<button type="button" class="hs-go ${cls}" data-a="${a}" ${data}>${text}</button>`;
    sh.orow = (label, html) => `<div class="hs-orow"><span class="hs-sec">${label}</span>${html}</div>`;
    sh.chips = (key, list, cur = sh.opt[key]) => `<div class="hs-row">${list.map(([v, l]) => `<button type="button" class="hs-chip${JSON.stringify(v) === JSON.stringify(cur) ? ' on' : ''}" data-opt="${key}" data-val="${esc(JSON.stringify(v))}">${l}</button>`).join('')}</div>`;
    sh.stats = list => `<div class="hs-stat">${list.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
    sh.endButtons = (extra = '') => {
      if (role === 'local') return extra + sh.btn('rematch', 'Play again') + sh.btn('menu', 'Menu', 'alt');
      if (role === 'host') return extra + sh.btn('rematch', 'Rematch') + sh.btn('lobby', 'Back to lobby', 'alt') + sh.btn('menu', 'Leave', 'alt');
      return '<p class="hs-op" style="width:100%">Waiting for the host to start a rematch…</p>' + sh.btn('menu', 'Leave', 'alt');
    };
    sh.renderMenu = () => { menuEl.innerHTML = G.menu(sh); if (G.menuDone) G.menuDone(sh, menuEl); };

    const localKeys = new Set();
    let tmask = 0;
    const ptr = new Map();
    const keyBit = c => (G.keymap[c] || 0);
    const localMask = () => { let m = tmask; for (const c of localKeys) m |= keyBit(c); return m; };
    padEl.innerHTML = `<div class="hs-pg l">${G.pad.filter(b => b.s === 'l').map(b => `<button type="button" class="hs-pb ${b.c || ''}" data-b="${b.b}">${b.t}</button>`).join('')}</div><div class="hs-pg r">${G.pad.filter(b => b.s === 'r').map(b => `<button type="button" class="hs-pb ${b.c || ''}" data-b="${b.b}">${b.t}</button>`).join('')}</div>`;
    const syncPad = () => padEl.classList.toggle('on', touchSeen);
    syncPad();
    const recompute = () => { tmask = 0; for (const b of ptr.values()) tmask |= b; padEl.querySelectorAll('[data-b]').forEach(el => el.classList.toggle('on', !!(tmask & +el.dataset.b))); };
    padEl.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      e.preventDefault(); touchSeen = true; sh.AC();
      ptr.set(e.pointerId, +b.dataset.b); recompute();
    });
    const pmove = e => {
      if (!ptr.has(e.pointerId)) return;
      const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('.hs-pad [data-b]');
      const nb2 = b ? +b.dataset.b : 0;
      if (nb2 && ptr.get(e.pointerId) !== nb2) { ptr.set(e.pointerId, nb2); recompute(); }
    };
    const pup = e => { if (ptr.delete(e.pointerId)) recompute(); };
    api.on(window, 'pointermove', pmove); api.on(window, 'pointerup', pup); api.on(window, 'pointercancel', pup);
    api.on(window, 'pointerdown', e => { if (e.pointerType === 'touch' && !touchSeen) { touchSeen = true; syncPad(); } }, { capture: true });
    api.on(window, 'keydown', e => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (scr === 'play' && keyBit(e.code)) e.preventDefault();
      if (e.repeat) return;
      sh.AC();
      localKeys.add(e.code);
      if (scr === 'menu' && e.code === 'Enter') { const b = menuEl.querySelector('.hs-go:not(.alt)'); if (b) b.click(); }
      else if (scr === 'over' && e.code === 'Enter' && role !== 'guest') { const b = ovEl.querySelector('[data-a="rematch"],[data-a="next"],[data-a="again"]'); if (b) b.click(); }
    });
    api.on(window, 'keyup', e => localKeys.delete(e.code));
    api.on(window, 'blur', () => { localKeys.clear(); ptr.clear(); recompute(); });

    const emit = ev => {
      G.event(V, S, ev, sh);
      if (role === 'host') evq.push(ev);
    };
    sh.emit = emit;

    function sendCfgTo(i) {
      const s = seats[i];
      if (!s || !s.id || s.kind !== 'human' || i === me) return;
      net.sendTo(s.id, { t: 'cfg', k: rk, cfg: plan.cfg, seats: seats.map(q => ({ kind: q.kind, name: q.name, lvl: q.lvl, id: q.id })), me: i, meta: plan.meta });
    }
    function sendCfg() { for (let i = 0; i < seats.length; i++) sendCfgTo(i); }

    sh.begin = (p, resumeS) => {
      plan = p; seats = p.seats; me = Math.max(0, seats.findIndex(s => s.local));
      S = resumeS || G.newSim(p.cfg, seats, p);
      V = G.makeVis(S, sh);
      mem.length = 0; netIn.length = 0; netSeq = {}; acc = 0; evq = []; snapT = 0; lastScore = '';
      role = p.online ? 'host' : 'local';
      rk++;
      sh.show('play'); sh.hideOv();
      if (G.begin) G.begin(sh, S, V, !!resumeS);
      if (role === 'host') sendCfg();
      frame(0, performance.now());
    };

    function endMatch() {
      if (scr !== 'play') return;
      scr = 'over';
      if (role === 'host') { try { sessionStorage.removeItem(SK); } catch (e) {} flushSnap(performance.now()); }
      const h = G.overHtml(sh, S, plan, seats, me);
      if (h) sh.ov(h);
    }

    function simStep(lm) {
      for (let i = 0; i < seats.length; i++) {
        const s = seats[i];
        inp[i] = s.kind === 'human' ? (i === me ? lm : (netIn[i] | 0)) : G.ai(S, i, mem[i] || (mem[i] = {}), STEP, s, sh);
      }
      G.step(S, inp, STEP, emit);
    }
    function flushSnap(now) {
      snapT = now;
      const p = G.pack(S);
      net.send({ t: 's', T: Math.round(now), k: rk, a: p.a, d: p.d, f: evq }, !evq.length);
      evq = [];
    }
    function sendInput(m, now) {
      if (m !== lastMask || now - lastSend > 60) {
        const ch = m !== lastMask; lastMask = m; lastSend = now;
        net.send({ t: 'i', m, s: ++seq }, !ch);
      }
    }
    function guestFrame(now) {
      if (!snaps.length) return;
      const t = now + off - G.delay;
      let i = snaps.length - 1; while (i > 0 && snaps[i].T > t) i--;
      const a = snaps[i], b = snaps[i + 1];
      for (const s of snaps) if (!s.done && s.T <= t) { s.done = 1; if (s.k === gK && s.f) for (const e of s.f) G.event(V, S, e, sh); }
      const same = b && b.k === a.k && b.T - a.T < 300;
      const u = same ? clamp((t - a.T) / ((b.T - a.T) || 1), 0, 1) : 0;
      const A = a.a, B = same ? b.a : A;
      const arr = new Array(A.length);
      for (let j = 0; j < A.length; j++) arr[j] = A[j] + ((B[j] === undefined ? A[j] : B[j]) - A[j]) * u;
      G.unpack(S, arr, a.d);
      while (snaps.length > 3 && snaps[1].T < t - 1500) snaps.shift();
    }
    function frame(dt, now) {
      if (!S || (scr !== 'play' && scr !== 'over')) return;
      const lm = localMask();
      if (role === 'guest') { sendInput(lm, now); guestFrame(now); }
      else {
        if (scr === 'play') {
          acc += dt; let n = 0;
          while (acc >= STEP && n < 8) { acc -= STEP; n++; simStep(lm); if (S.over) break; }
          if (n >= 8) acc = 0;
        }
        if (role === 'host') {
          if (now - snapT >= G.snapMs) flushSnap(now);
          if (now - saveT > 1000 && scr === 'play') { saveT = now; saveResume(); }
        }
      }
      sh.alpha = role === 'guest' ? 1 : clamp(acc / STEP, 0, 1);
      G.vis(V, S, dt, sh);
      G.render(sh.ctx, S, V, sh);
      const st = G.scoreText ? G.scoreText(S) : '';
      if (st !== lastScore) { lastScore = st; api.score(st); }
      if (scr === 'play' && G.result(S)) endMatch();
    }
    api.loop((dt, now) => { if (scr === 'play' || scr === 'over') frame(dt, now); });
    const bgEnd = bgHost(api, root, () => role === 'host' && scr === 'play' && !!S, (d, now) => {
      acc += d;
      let n = 0;
      while (acc >= STEP && n < 8) { acc -= STEP; n++; simStep(0); if (S.over) break; }
      if (n >= 8) acc = 0;
      if (now - snapT >= G.snapMs) flushSnap(now);
      if (now - saveT > 1000) { saveT = now; saveResume(); }
      if (G.result(S)) endMatch();
    });
    root.__sp = { get S() { return S; }, get role() { return role; }, get scr() { return scr; }, get seats() { return seats; }, opt: sh.opt };

    function saveResume() {
      if (role !== 'host' || !S || S.over || !plan) return;
      try { sessionStorage.setItem(SK, JSON.stringify({ code: net.code, at: Date.now(), cfg: plan.cfg, S, meta: plan.meta, seats: seats.map(s => ({ kind: s.kind, name: s.name, lvl: s.lvl })) })); } catch (e) {}
    }

    function toMenu() {
      if (role !== 'local' || scr === 'wait' || scr === 'lobby' || scr === 'over') { try { net.close(); } catch (e) {} }
      role = 'local'; S = null; plan = null; sh.hideOv();
      sh.show('menu'); sh.renderMenu(); api.score('—');
    }
    sh.toMenu = toMenu;

    function hook() {
      if (hooked) return;
      hooked = true;
      net.on('data', (m, from) => {
        if (!m) return;
        if (role === 'host') {
          if (m.t === 'h') { sh.picks[from] = m.v; return; }
          if (m.t === 'i') {
            const i = seats.findIndex(s => s.id === from);
            if (i < 0 || i === me) return;
            if (typeof m.s === 'number' && m.s < (netSeq[i] || 0) - 50) return;
            netSeq[i] = Math.max(netSeq[i] || 0, m.s | 0);
            netIn[i] = m.m | 0;
          }
          return;
        }
        if (m.t === 'cfg') {
          plan = { cfg: m.cfg, seats: m.seats, online: true, meta: m.meta };
          seats = m.seats.map(s => Object.assign({}, s)); me = m.me | 0; seats[me].local = true;
          S = G.newSim(m.cfg, seats, plan); V = G.makeVis(S, sh);
          snaps.length = 0; off = 0; gK = m.k; lastMask = -1; role = 'guest'; lastScore = '';
          sh.show('play'); sh.hideOv();
          if (G.begin) G.begin(sh, S, V, false);
        } else if (m.t === 's' && role === 'guest' && Array.isArray(m.a)) {
          let j = snaps.length;
          while (j > 0 && snaps[j - 1].T > m.T) j--;
          if (j > 0 && snaps[j - 1].T === m.T) return;
          if (j === snaps.length) {
            const o = m.T - performance.now();
            off = !snaps.length || o > off || o < off - 400 ? o : off + (o - off) * .02;
          }
          snaps.splice(j, 0, m); if (snaps.length > 60) snaps.shift();
        }
      });
      net.on('leave', p => {
        if (role !== 'host' || !p) return;
        const i = seats.findIndex(s => s.id === p.id);
        if (i < 0 || seats[i].kind !== 'human') return;
        seats[i] = Object.assign({}, seats[i], { kind: 'cpu', id: null, lvl: sh.opt.cpu == null ? 2 : sh.opt.cpu });
        api.toast(p.name + ' left. A bot takes over.');
      });
      net.on('rejoin', p => {
        if (role !== 'host' || !p || !plan) return;
        const i = seats.findIndex(s => s.id === p.id);
        if (i >= 0) sendCfgTo(i);
      });
      net.on('lobby', () => { if (role === 'guest' || scr === 'wait' || scr === 'over') goOnline(); });
      net.on('close', why => {
        if (role === 'local' && scr !== 'wait') return;
        role = 'local'; S = null;
        sh.show('play');
        sh.card(why === 'kicked' ? 'You were removed' : why === 'host-left' ? 'The host left' : 'Connection lost', why === 'host-left' ? 'The host ended the online game.' : why === 'kicked' ? 'The host removed you from the game.' : 'The connection to the host was lost.', sh.btn('menu', 'Menu'));
        scr = 'over'; sh.snd('lose');
      });
    }

    function mapSaved(sv, players) {
      const used = new Set(), out = [];
      sv.seats.forEach((s, i) => {
        if (s.kind !== 'human') { out.push({ kind: 'cpu', name: s.name, lvl: s.lvl }); return; }
        let p = players.find(q => !used.has(q.id) && q.name === s.name);
        if (!p && i === 0) p = players.find(q => q.host);
        if (p) { used.add(p.id); out.push({ kind: 'human', name: p.name, id: p.id, local: p.id === net.id }); }
        else out.push({ kind: 'cpu', name: s.name + ' (bot)', lvl: sh.opt.cpu == null ? 2 : sh.opt.cpu });
      });
      return out;
    }
    function hostReady(r) {
      const p = G.onlinePlan(sh, r);
      p.online = true;
      p.seats.forEach(s => { s.local = s.id === net.id; });
      let sv = null;
      try { const x = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (x && x.code === net.code && x.S && Date.now() - x.at < 432e5 && !x.S.over) sv = x; } catch (e) {}
      if (!sv) return sh.begin(p);
      sh.show('play');
      ctxClear();
      sh.card('Game in progress', G.resumeInfo ? G.resumeInfo(sv.S) : 'A saved game was found.', sh.btn('resume', 'Resume game') + sh.btn('newgame', 'New game', 'alt') + sh.btn('menu', 'Leave', 'alt'));
      sh.pendingResume = { sv, p };
    }
    async function goOnline() {
      if (lobbying) return;
      hook(); lobbying = true; role = 'local'; S = null; sh.picks = {}; sh.hideOv();
      sh.show('lobby');
      sh.renderMenu();
      const r = await net.room(G.room(sh));
      lobbying = false;
      if (!api.alive) return;
      if (!r) { toMenu(); return; }
      if (r.role === 'host') {
        if (G.hello && r.players.length > 1) await new Promise(res => api.timeout(res, 800));
        if (!api.alive) return;
        hostReady(r);
      } else {
        if (G.hello) net.send({ t: 'h', v: G.hello(sh) });
        role = 'local'; sh.show('wait'); ctxClear();
        sh.card('Connected', 'Waiting for the host to start…', sh.btn('menu', 'Leave', 'alt'));
      }
    }
    function ctxClear() { sh.ctx.fillStyle = '#0b1226'; sh.ctx.fillRect(0, 0, G.W, G.H); }
    sh.goOnline = goOnline;

    const act = (name, ds) => {
      sh.click();
      if (name === 'online') return goOnline();
      if (name === 'menu') return toMenu();
      if (name === 'lobby') return goOnline();
      if (name === 'rematch') {
        if (role === 'guest') return;
        const p = G.rematchPlan ? G.rematchPlan(sh, plan, S) : plan;
        return sh.begin(Object.assign({}, p));
      }
      if (name === 'resume' && sh.pendingResume) {
        const { sv, p } = sh.pendingResume; sh.pendingResume = null;
        p.cfg = sv.cfg; p.meta = sv.meta; p.seats = mapSaved(sv, net.players);
        return sh.begin(p, sv.S);
      }
      if (name === 'newgame' && sh.pendingResume) { const { p } = sh.pendingResume; sh.pendingResume = null; try { sessionStorage.removeItem(SK); } catch (e) {} return sh.begin(p); }
      G.act(sh, name, ds || {});
    };
    sh.act = act;
    const click = e => {
      const o = e.target.closest('[data-opt]');
      if (o && menuEl.contains(o)) { sh.opt[o.dataset.opt] = JSON.parse(o.dataset.val); sh.persist(); sh.click(); const y = menuEl.scrollTop; sh.renderMenu(); menuEl.scrollTop = y; return; }
      const a = e.target.closest('[data-a]');
      if (a && !a.disabled) act(a.dataset.a, Object.assign({}, a.dataset));
    };
    menuEl.addEventListener('click', click);
    ovEl.addEventListener('click', click);

    sh.start = () => {
      if (invited) goOnline(); else toMenu();
    };
    sh.destroy = () => { bgEnd(); try { if (ac) ac.close(); } catch (e) {} ac = null; };
    return sh;
  }

  function register(G) {
    Ameplay.register(Object.assign({ category: 'Sports', css: baseCss(G.id, G.accent) + (G.css || '') }, G.reg, {
      id: G.id,
      mount(root, api) {
        const sh = makeShell(root, api, G);
        sh.start();
        return { destroy() { sh.destroy(); } };
      }
    }));
  }

  function drawHead(c, d, x, y, r, face, o) {
    o = o || {};
    const lx = o.lx || 0, ly = o.ly || 0, mood = o.mood || 0, mo = o.mouth || 0, bl = o.blink || 0;
    c.save(); c.translate(x, y); c.scale(face, 1);
    const sk = d.sk, st = d.style, hc = d.hair, hc2 = d.hair2 || hex(hc, -.3);
    if (st === 'afro') {
      const g = c.createRadialGradient(-r * .2, -r * .7, r * .2, 0, -r * .3, r * 1.45);
      g.addColorStop(0, hex(hc, .18)); g.addColorStop(1, hc2);
      c.fillStyle = g; c.beginPath(); c.arc(-r * .08, -r * .3, r * 1.28, 0, TAU); c.fill();
    } else if (st === 'long') {
      c.fillStyle = hc2; pathRR(c, -r * 1.12, -r * .7, r * 1.05, r * 2.1, r * .5); c.fill();
    } else if (st === 'hood') {
      c.fillStyle = hc2; c.beginPath(); c.arc(-r * .05, -r * .02, r * 1.22, 0, TAU); c.fill();
      c.fillStyle = hc; c.beginPath(); c.moveTo(-r * 1.1, r * .6); c.quadraticCurveTo(-r * 1.9, r * 1.2, -r * 1.3, r * 1.7); c.quadraticCurveTo(-r * .6, r * 1.2, -r * .5, r * .9); c.fill();
    } else if (st === 'swirl') {
      c.strokeStyle = hc; c.lineWidth = r * .38; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-r * .8, -r * .5); c.bezierCurveTo(-r * 1.9, -r * .7, -r * 1.9, r * .5, -r * 1.2, r * .4); c.bezierCurveTo(-r * .9, r * .35, -r * 1.1, -r * .1, -r * 1.35, 0); c.stroke();
    } else if (st === 'bun') {
      c.fillStyle = hc; c.beginPath(); c.arc(-r * .55, -r * 1.15, r * .38, 0, TAU); c.fill();
    }
    c.fillStyle = sk; c.beginPath(); c.arc(-r * .98, r * .08, r * .22, 0, TAU); c.fill();
    c.fillStyle = hex(sk, -.18); c.beginPath(); c.arc(-r * .98, r * .08, r * .11, 0, TAU); c.fill();
    const hg = c.createRadialGradient(r * .15, -r * .4, r * .12, 0, 0, r * 1.08);
    hg.addColorStop(0, hex(sk, .38)); hg.addColorStop(.55, sk); hg.addColorStop(1, hex(sk, -.22));
    c.fillStyle = hg; c.beginPath(); c.ellipse(0, 0, r, r * .97, 0, 0, TAU); c.fill();
    c.lineWidth = Math.max(1.5, r * .06); c.strokeStyle = 'rgba(20,10,0,.55)'; c.stroke();
    if (st === 'spiky' || st === 'flame') {
      c.fillStyle = hc; c.beginPath(); c.moveTo(-r * .98, -r * .1);
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI * 1.02 + (Math.PI * 1.02 * i) / n, ah = a + Math.PI / (2 * n) * 1.0, k = st === 'flame' ? (i % 2 ? 1.62 : 1.38) : (i % 2 ? 1.55 : 1.3);
        c.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * .96);
        if (i < n) c.lineTo(Math.cos(ah) * r * k, Math.sin(ah) * r * k * .98);
      }
      c.lineTo(r * .88, -r * .22); c.quadraticCurveTo(r * .2, -r * .62, -r * .6, -r * .52); c.closePath(); c.fill();
      if (st === 'flame') { c.fillStyle = d.hair2 || '#ffd23f'; c.beginPath(); for (let i = 1; i < 6; i += 2) { const a = -Math.PI * 1.02 + (Math.PI * 1.02 * i) / 6; c.moveTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * .98); c.lineTo(Math.cos(a + .26) * r * 1.38, Math.sin(a + .26) * r * 1.32); c.lineTo(Math.cos(a + .5) * r * 1.02, Math.sin(a + .5) * r * .98); } c.fill(); }
    } else if (st === 'mohawk') {
      c.fillStyle = hc; c.beginPath(); c.moveTo(-r * .85, -r * .3);
      for (let i = 0; i < 6; i++) { const u = i / 5; c.lineTo(-r * .85 + u * r * 1.5, -r * (1.35 + Math.sin(u * 3.14) * .5)); c.lineTo(-r * .85 + (u + .1) * r * 1.5, -r * (.95 + Math.sin(u * 3.14) * .3)); }
      c.lineTo(r * .62, -r * .58); c.quadraticCurveTo(0, -r * .7, -r * .85, -r * .3); c.fill();
      c.fillStyle = d.hair2 || hc2; c.beginPath(); c.arc(0, -r * .86, r * .3, 0, TAU); c.fill();
    } else if (st === 'afro') {
      c.fillStyle = hc; c.beginPath(); c.arc(r * .05, -r * .82, r * .4, Math.PI, TAU); c.fill();
    } else if (st === 'long' || st === 'swirl' || st === 'bun' || st === 'band') {
      c.fillStyle = hc; c.beginPath(); c.moveTo(-r * 1.0, r * .05); c.bezierCurveTo(-r * 1.2, -r * 1.25, r * .9, -r * 1.35, r * 1.0, -r * .2);
      c.quadraticCurveTo(r * .5, -r * .62, -r * .1, -r * .56); c.quadraticCurveTo(-r * .7, -r * .5, -r * 1.0, r * .05); c.fill();
    } else if (st === 'cap') {
      c.fillStyle = hc; c.beginPath(); c.moveTo(-r * 1.02, -r * .12); c.bezierCurveTo(-r * 1.1, -r * 1.3, r * 1.0, -r * 1.3, r * 1.0, -r * .22); c.lineTo(-r * 1.02, -r * .12); c.fill();
      c.fillStyle = hc2; c.beginPath(); c.ellipse(r * .96, -r * .2, r * .56, r * .15, -.06, 0, TAU); c.fill();
      c.fillStyle = d.hair2 || '#fff'; c.beginPath(); c.arc(r * .12, -r * .72, r * .13, 0, TAU); c.fill();
    } else if (st === 'hood') {
      c.fillStyle = hc; c.beginPath(); c.moveTo(-r * 1.05, r * .1); c.bezierCurveTo(-r * 1.1, -r * 1.3, r * 1.05, -r * 1.3, r * 1.05, -r * .12); c.quadraticCurveTo(r * .5, -r * .66, 0, -r * .6); c.quadraticCurveTo(-r * .7, -r * .55, -r * 1.05, r * .1); c.fill();
    } else if (st === 'bald') {
      c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-r * .1, -r * .7, r * .38, r * .14, -.3, 0, TAU); c.fill();
    }
    if (st === 'band' || d.acc === 'band') {
      c.fillStyle = d.accC || '#fff'; c.save(); c.rotate(-.06); c.fillRect(-r * 1.02, -r * .52, r * 2.04, r * .22); c.restore();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(-r * 1.0, -r * .34, r * 2, r * .05);
    }
    const ex1 = r * .12, ex2 = r * .58, ey = -r * .1, ew = r * .22, eh = r * .3 * (1 - bl * .85);
    const pxo = clamp(lx, -1, 1) * r * .1, pyo = clamp(ly, -1, 1) * r * .12;
    for (const ex of [ex1, ex2]) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ex, ey, ew, Math.max(r * .03, eh), 0, 0, TAU); c.fill();
      c.lineWidth = Math.max(1, r * .04); c.strokeStyle = 'rgba(0,0,0,.6)'; c.stroke();
      if (bl < .6) { c.fillStyle = d.eye || '#1a1410'; c.beginPath(); c.arc(ex + pxo, ey + pyo, r * .13, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + pxo + r * .04, ey + pyo - r * .05, r * .04, 0, TAU); c.fill(); }
    }
    c.strokeStyle = d.brow || hex(hc, -.35); c.lineWidth = r * .1; c.lineCap = 'round';
    const bw = mood === 1 ? .2 : mood === 3 ? -.18 : mood === 2 ? -.06 : 0;
    c.beginPath(); c.moveTo(ex1 - ew, ey - eh - r * .1 + bw * r * .6); c.lineTo(ex1 + ew, ey - eh - r * .1 - bw * r * .6); c.stroke();
    c.beginPath(); c.moveTo(ex2 - ew, ey - eh - r * .1 + bw * r * .6); c.lineTo(ex2 + ew, ey - eh - r * .1 - bw * r * .6); c.stroke();
    c.fillStyle = hex(sk, -.12); c.beginPath(); c.arc(r * .98, r * .12, r * .12, 0, TAU); c.fill();
    const my = r * .5, mx = r * .4;
    if (mo > .15 || mood === 3) {
      c.fillStyle = '#2a0a0a'; c.beginPath(); c.ellipse(mx, my, r * .26, r * (.1 + .22 * Math.max(mo, mood === 3 ? .8 : 0)), 0, 0, TAU); c.fill();
      c.fillStyle = '#e86a6a'; c.beginPath(); c.ellipse(mx, my + r * .12 * Math.max(mo, .5), r * .17, r * .08, 0, 0, TAU); c.fill();
    } else {
      c.strokeStyle = '#3a1608'; c.lineWidth = r * .08; c.beginPath();
      if (mood === 2) { c.arc(mx, my - r * .18, r * .34, .3, Math.PI - .3); } else if (mood === 1) { c.moveTo(mx - r * .25, my + r * .08); c.lineTo(mx + r * .25, my - r * .02); } else { c.arc(mx, my - r * .12, r * .28, .35, Math.PI - .35); }
      c.stroke();
    }
    const ac = d.acc;
    if (ac === 'shades') {
      c.fillStyle = '#10131c'; pathRR(c, -r * .12, ey - r * .26, r * 1.1, r * .5, r * .2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(r * .02, ey - r * .2); c.lineTo(r * .3, ey - r * .2); c.lineTo(r * .12, ey + r * .12); c.lineTo(-r * .04, ey + r * .12); c.fill();
      c.fillStyle = '#10131c'; c.fillRect(-r * .98, ey - r * .12, r * .9, r * .1);
    } else if (ac === 'goggles') {
      c.strokeStyle = d.accC || '#222'; c.lineWidth = r * .09; c.beginPath(); c.moveTo(-r * 1.0, ey - r * .02); c.lineTo(-r * .1, ey - r * .02); c.stroke();
      for (const ex of [ex1 + r * .02, ex2 + r * .02]) { c.fillStyle = d.lens || 'rgba(120,220,255,.55)'; c.beginPath(); c.arc(ex, ey, r * .29, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(ex - r * .08, ey - r * .1, r * .07, 0, TAU); c.fill(); }
    } else if (ac === 'mask') {
      c.fillStyle = d.accC || '#222'; c.beginPath(); c.moveTo(-r * 1.0, ey + r * .6); c.quadraticCurveTo(r * .5, ey + r * .05, r * 1.0, ey + r * .55); c.lineTo(r * .9, r * .95); c.quadraticCurveTo(0, r * 1.05, -r * .9, r * .9); c.fill();
    } else if (ac === 'scar') {
      c.strokeStyle = '#7a1f1f'; c.lineWidth = r * .07; c.beginPath(); c.moveTo(ex2 - r * .12, ey - r * .5); c.lineTo(ex2 + r * .1, ey + r * .45); c.stroke();
      c.lineWidth = r * .04; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(ex2 - r * .2, ey - r * .25 + i * r * .25); c.lineTo(ex2 + r * .12, ey - r * .2 + i * r * .25); c.stroke(); }
    } else if (ac === 'bolt') {
      c.fillStyle = '#ffe14a'; c.strokeStyle = '#8a6a00'; c.lineWidth = r * .03; c.beginPath(); c.moveTo(r * .45, r * .05); c.lineTo(r * .75, r * .05); c.lineTo(r * .58, r * .3); c.lineTo(r * .78, r * .3); c.lineTo(r * .42, r * .72); c.lineTo(r * .5, r * .4); c.lineTo(r * .32, r * .4); c.closePath(); c.fill(); c.stroke();
    } else if (ac === 'beard') {
      c.fillStyle = d.accC || hc2; c.beginPath(); c.moveTo(-r * .85, r * .35); c.quadraticCurveTo(-r * .8, r * 1.2, r * .1, r * 1.12); c.quadraticCurveTo(r * .9, r * 1.1, r * .94, r * .42); c.quadraticCurveTo(r * .6, r * .72, r * .22, r * .62); c.quadraticCurveTo(-r * .3, r * .7, -r * .85, r * .35); c.fill();
    } else if (ac === 'stache') {
      c.fillStyle = d.accC || hc2; c.beginPath(); c.ellipse(r * .55, r * .3, r * .3, r * .09, .1, 0, TAU); c.fill();
    } else if (ac === 'glasses') {
      c.strokeStyle = d.accC || '#222'; c.lineWidth = r * .07;
      for (const ex of [ex1, ex2]) { c.beginPath(); c.ellipse(ex, ey, r * .27, r * .31, 0, 0, TAU); c.stroke(); }
      c.beginPath(); c.moveTo(ex1 + r * .27, ey); c.lineTo(ex2 - r * .27, ey); c.moveTo(ex1 - r * .27, ey); c.lineTo(-r * .98, ey - r * .04); c.stroke();
    }
    c.restore();
  }

  function drawBall(c, x, y, r, rot, kind) {
    c.save(); c.translate(x, y); c.rotate(rot);
    if (kind === 'bball') {
      const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.1); g.addColorStop(0, '#ffb070'); g.addColorStop(.6, '#e8731c'); g.addColorStop(1, '#a64a08');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.strokeStyle = '#3b1a04'; c.lineWidth = Math.max(1.2, r * .09); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
      c.beginPath(); c.arc(-r * 1.15, 0, r * .85, -1.0, 1.0); c.stroke(); c.beginPath(); c.arc(r * 1.15, 0, r * .85, Math.PI - 1.0, Math.PI + 1.0); c.stroke();
    } else {
      const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.1); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#e9edf3'); g.addColorStop(1, '#a8b0bf');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.fillStyle = '#20242e';
      const pent = (px, py, pr, a) => { c.beginPath(); for (let i = 0; i < 5; i++) { const an = a + i * TAU / 5; c.lineTo(px + Math.cos(an) * pr, py + Math.sin(an) * pr); } c.closePath(); c.fill(); };
      pent(0, 0, r * .36, -Math.PI / 2);
      for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * TAU / 5 + TAU / 10; pent(Math.cos(an) * r * .86, Math.sin(an) * r * .86, r * .26, an + Math.PI); }
      c.strokeStyle = 'rgba(30,36,50,.55)'; c.lineWidth = Math.max(1, r * .06);
      for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * TAU / 5; c.beginPath(); c.moveTo(Math.cos(an) * r * .36, Math.sin(an) * r * .36); c.lineTo(Math.cos(an) * r * .62, Math.sin(an) * r * .62); c.stroke(); }
      c.strokeStyle = 'rgba(30,36,50,.7)'; c.lineWidth = Math.max(1.2, r * .07); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    }
    c.restore();
  }
  const crowdSeed = n => { let s = n * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  function drawCharIcon(cv, d, face) {
    const c = cv.getContext('2d'), s = cv.width;
    c.clearRect(0, 0, s, s);
    drawHead(c, d, s * .5, s * .52, s * .36, 1, { mood: 2 });
  }

  const hsShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const BL = { W: 1000, H: 560, GY: 470, RY: 255, RW: 34, BR: 15, HX: [92, 908], BBX: [26, 974], PJ: 640, SJ: 560, PG: 2200, BG: 1500, D3: 330, APEX: .26, SC: 24 };
  const BL_CH = [
    { id: 'flash', name: 'Flash', sk: '#c98a5b', hair: '#161616', hair2: '#e5e5e5', style: 'band', acc: 'none', accC: '#e8363d', kit: '#e8363d', trim: '#ffffff', shorts: '#8d1a20', shoe: '#ffffff', num: 1, spd: 1.1, jmp: 1.02, sht: 1, def: 1.05, dnk: 1, sp: 'turbo', spName: 'Turbo', spText: 'Supercharged speed, higher jumps and a longer steal reach.', rt: 4 },
    { id: 'sniper', name: 'Sniper', sk: '#f0c8a0', hair: '#5a3418', hair2: '#e0c07a', style: 'cap', acc: 'glasses', accC: '#222', kit: '#1f6fe0', trim: '#ffd23f', shorts: '#12408a', shoe: '#ffd23f', num: 7, spd: .98, jmp: .98, sht: 1.28, def: .95, dnk: .9, sp: 'fire', spName: 'Heat Check', spText: 'Every shot is a perfect release and the ball burns on its way in.', rt: 4 },
    { id: 'tank', name: 'Tank', sk: '#8a5a3a', hair: '#1a1a1a', hair2: '#2b2b2b', style: 'bald', acc: 'beard', accC: '#1a1a1a', kit: '#6a2fc0', trim: '#ffd23f', shorts: '#3b1a70', shoe: '#1a1a1a', num: 33, spd: .9, jmp: 1.02, sht: .9, def: 1.1, dnk: 1.25, sp: 'giant', spName: 'Power Mode', spText: 'Grow huge: dunk from far away and nothing can block or steal you.', rt: 4 },
    { id: 'hawk', name: 'Hawk', sk: '#7a4a2a', hair: '#1a1210', hair2: '#3a2a20', style: 'afro', acc: 'none', kit: '#14a35a', trim: '#ffffff', shorts: '#0b5f34', shoe: '#ffffff', num: 24, spd: 1.02, jmp: 1.1, sht: .96, def: 1.25, dnk: 1.05, sp: 'lock', spName: 'Lockdown', spText: 'Sky-high reach: steals and blocks almost always succeed.', rt: 3 },
    { id: 'chill', name: 'Chill', sk: '#f2d2b6', hair: '#bfe6ff', hair2: '#8cc4ee', style: 'spiky', acc: 'goggles', accC: '#2b6ea8', lens: 'rgba(150,230,255,.6)', kit: '#27a9d8', trim: '#ffffff', shorts: '#0f4f73', shoe: '#e8f6ff', num: 11, spd: 1, jmp: 1, sht: 1.08, def: 1, dnk: .95, sp: 'freeze', spName: 'Deep Freeze', spText: 'A cold wave freezes the other team, then slows them down.', rt: 3 },
    { id: 'ghost', name: 'Ghost', sk: '#e6dcd2', hair: '#2a2140', hair2: '#14101c', style: 'hood', acc: 'mask', accC: '#14101c', kit: '#2a2140', trim: '#b46bff', shorts: '#14101c', shoe: '#b46bff', num: 0, spd: 1.04, jmp: 1.04, sht: 1, def: 1, dnk: 1, sp: 'phase', spName: 'Phase Dribble', spText: 'Turn into a ghost: no steals, no blocks, no contested shots.', rt: 3 }
  ];
  const BL_LV = [
    { n: 'Rookie', react: .34, spd: .8, terr: .085, open: 120, steal: .35, block: .18, cross: .1, pass: .2, ag: .3 },
    { n: 'Pro', react: .22, spd: .9, terr: .055, open: 100, steal: .6, block: .4, cross: .25, pass: .35, ag: .5 },
    { n: 'All-Star', react: .13, spd: .97, terr: .035, open: 85, steal: .85, block: .65, cross: .4, pass: .5, ag: .7 },
    { n: 'Legend', react: .07, spd: 1.03, terr: .02, open: 72, steal: 1, block: .9, cross: .55, pass: .6, ag: .9 }
  ];
  const BL_SPDUR = { turbo: 7, fire: 7, giant: 7, lock: 7, freeze: 3.5, phase: 7 };
  const blDir = (S, t) => S.atk[t] > 500 ? 1 : -1;

  function blSolve(x0, y0, tx, ty, g) {
    const dist = Math.abs(tx - x0);
    const apex = Math.max(24, Math.min(y0, ty) - clamp(70 + dist * .2, 80, 230));
    const up = Math.max(10, y0 - apex), vy = -Math.sqrt(2 * g * up), tu = -vy / g, dn = Math.max(10, ty - apex), td = Math.sqrt(2 * dn / g), T = tu + td;
    return { vx: (tx - x0) / T, vy, T };
  }

  function blNew(cfg) {
    const n = cfg.n;
    const S = { cfg, n, pl: [], ball: { x: 500, y: 300, px: 500, py: 300, vx: 0, vy: 0, h: 0, ph: 0, shot: -1, rim: 0, tt: 0, pick: 0, rot: 0, pts: 2, from: 0, last: 0, tgt: -1, glow: 0, dunk: 0, pass: -1, passT: 0, lh: -1 }, sc: [0, 0], q: 1, clock: cfg.qlen, sclock: BL.SC, phase: 'ready', pt: 1.8, over: 0, win: -1, poss: 0, atk: [BL.HX[1], BL.HX[0]], tt: 0, shake: 0, scoreTeam: -1, freeze: [0, 0], sfrz: 0, qs: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]] };
    for (let i = 0; i < n; i++) S.pl.push({ ch: cfg.chars[i], x: 500, y: BL.GY, px: 500, py: BL.GY, vx: 0, vy: 0, face: i & 1 ? -1 : 1, sh: 0, st: 0, dk: -1, dkd: 1, dkx: 0, dky: 0, dkb: 0, dks: 0, hd: 0, cr: 0, crd: 1, crc: 0, stm: 0, stc: 0, sp: 0, sb: 0, pm: 0, fz: 0, ld: 1, pts: 0, stl: 0, blk: 0 });
    blReset(S, 0);
    S.phase = 'ready'; S.pt = 1.8;
    return S;
  }
  function blReset(S, team) {
    const n = S.n, a = blDir(S, team);
    const offX = [500 - a * 180, 500 - a * 300], defX = [500 + a * 60, 500 + a * 170];
    const mates = [0, 1, 2, 3].filter(i => i < n && (i & 1) === team), foes = [0, 1, 2, 3].filter(i => i < n && (i & 1) !== team);
    mates.forEach((i, k) => { const p = S.pl[i]; p.x = p.px = offX[k]; p.y = p.py = BL.GY; p.vx = p.vy = 0; p.face = a; });
    foes.forEach((i, k) => { const p = S.pl[i]; p.x = p.px = defX[k]; p.y = p.py = BL.GY; p.vx = p.vy = 0; p.face = -a; });
    S.pl.forEach(p => { p.sh = 0; p.st = 0; p.dk = -1; p.cr = 0; p.crc = 0; p.stm = 0; p.stc = 0; p.pm = 0; p.dkb = 0; p.dks = 0; p.hd = 0; });
    const b = S.ball, hp = S.pl[mates[0]];
    b.h = mates[0]; b.shot = -1; b.vx = b.vy = 0; b.tt = 0; b.pick = 0; b.rim = 0; b.tgt = -1; b.glow = 0; b.ph = 0; b.dunk = 0; b.pass = -1; b.lh = -1;
    b.x = b.px = hp.x + hp.face * 28; b.y = b.py = BL.GY - 40;
    S.poss = team; S.sclock = BL.SC; S.sfrz = 0;
  }

  const blScale = p => (p.sp > 0 && BL_CH[p.ch].sp === 'giant') ? 1.28 : 1;
  function blSpeed(S, p, i) {
    const ch = BL_CH[p.ch];
    let s = 238 * ch.spd * (S.ball.h === i ? .94 : 1);
    if (p.sp > 0 && ch.sp === 'turbo') s *= 1.5;
    if (S.freeze[i & 1] > 0) s *= .4;
    return s;
  }
  function blHand(S, p) {
    const sc = blScale(p), f = p.face;
    if (p.dk >= 0) return { x: p.x + f * 30 * sc, y: p.y - 178 * sc };
    if (p.sh) { const k = clamp(p.st / .22, 0, 1); return { x: p.x + f * (12 + 10 * k) * sc, y: p.y - (110 + 78 * k) * sc }; }
    return { x: p.x + f * 28 * sc, y: p.y - 62 * sc };
  }
  function blReach(p) {
    const sc = blScale(p), air = p.y < BL.GY - 3, lock = p.sp > 0 && BL_CH[p.ch].sp === 'lock';
    return { x: p.x + p.face * 14, y: p.y - (air ? 200 : 150) * sc - (lock ? 25 : 0), r: (air ? 44 : 38) * sc + (lock ? 22 : 0) };
  }
  const blCharge = (p, v) => { p.sb = Math.min(100, p.sb + v); };

  function blRelease(S, i, emit, q) {
    const p = S.pl[i], b = S.ball, ch = BL_CH[p.ch], t = i & 1, hx = S.atk[t];
    const hand = blHand(S, p), dist = Math.abs(p.x - hx), fire = p.sp > 0 && ch.sp === 'fire', ghost = p.sp > 0 && ch.sp === 'phase';
    const early = p.st < BL.APEX ? -1 : 1;
    let sig = [.036, .056, .076, .096, .116][fire ? 0 : q] * (fire ? .8 : 1) / ch.sht * (.5 + dist / 380);
    const bias = fire ? 0 : (early < 0 ? [0, .03, .07, .12, .18] : [0, .05, .13, .24, .36])[q] * early / ch.sht;
    if (dist < 150) sig *= .55;
    let cont = 0;
    for (let j = 0; j < S.n; j++) {
      if ((j & 1) === t) continue;
      const o = S.pl[j], d = Math.abs(o.x - p.x);
      if (d < 150 && (o.x - p.x) * p.face >= -20) cont = Math.max(cont, (150 - d) / 150 + (o.y < BL.GY - 6 ? .6 : 0));
      else if (d < 100 && o.stm <= 0) cont = Math.max(cont, (100 - d) / 100 * .6 + (o.y < BL.GY - 6 ? .4 : 0));
    }
    if (!fire && !ghost) sig *= 1 + cont * 2.2;
    const sol = blSolve(hand.x, hand.y, hx, BL.RY + 4, BL.BG);
    b.h = -1; b.x = hand.x; b.y = hand.y; b.vx = sol.vx * (1 + bias + gauss() * sig); b.vy = sol.vy * (1 + gauss() * sig * .5);
    b.shot = i; b.rim = 0; b.tt = 0; b.pick = .18; b.from = t; b.last = t; b.lh = i; b.dunk = 0; b.pass = -1;
    b.pts = dist > BL.D3 ? 3 : 2;
    b.glow = fire ? 4 : 0;
    p.sh = 0; p.st = 0; S.sfrz = 1;
    emit([1, i, fire ? 0 : q, Math.round(dist), early]);
  }

  function blStartDunk(S, i, emit) {
    const p = S.pl[i], t = i & 1, hx = S.atk[t], hd = blDir(S, t);
    p.dk = 0; p.dkx = p.x; p.dky = p.y; p.dkd = .42 + Math.abs(hx - p.x) / 700; p.face = hd; p.vx = 0; p.vy = 0; p.sh = 0; p.dkb = 0; p.dks = 0; p.hd = 0;
    emit([2, i]);
  }
  function blStepDunk(S, i, dt, emit) {
    const p = S.pl[i], t = i & 1, hx = S.atk[t], hd = blDir(S, t), b = S.ball, sc = blScale(p), D = p.dkd;
    p.dk += dt;
    const u = Math.min(1, p.dk / D), k = Math.min(1, u / .8);
    p.x = lerp(p.dkx, hx - hd * 30 * sc, 1 - Math.pow(1 - u, 2.2));
    p.y = lerp(p.dky, BL.RY + 148 * sc, 1 - Math.pow(1 - k, 1.6));
    p.vx = 0; p.vy = 0;
    if (b.h === i) { b.x = p.x + hd * 30 * sc; b.y = p.y - 178 * sc; b.vx = b.vy = 0; }
    if (!p.dkb && u > .5 && b.h === i) {
      const prot = p.sp > 0 && (BL_CH[p.ch].sp === 'giant' || BL_CH[p.ch].sp === 'phase');
      if (!prot) {
        for (let j = 0; j < S.n; j++) {
          const o = S.pl[j];
          if ((j & 1) === t || o.y > BL.GY - 22 || o.stm > 0 || o.dk >= 0) continue;
          const r = blReach(o);
          if (Math.hypot(r.x - (p.x + hd * 20), r.y - (p.y - 150)) < r.r + 46 && (Math.random() < .5 || (o.sp > 0 && BL_CH[o.ch].sp === 'lock'))) {
            b.h = -1; b.vx = -hd * rnd(260, 420); b.vy = -rnd(120, 300); b.shot = -1; b.tt = 0; b.pick = .35; b.rim = 1; b.last = j & 1; b.lh = i;
            p.dk = -1; p.vy = 120; p.stm = .5; p.vx = -hd * 120;
            blCharge(o, 24); o.blk++; S.shake = .3;
            emit([4, j, i]);
            return;
          }
        }
      }
      p.dkb = 1;
    }
    if (u > .72 && b.h === i && !p.dks) {
      p.dks = 1; b.h = -1; b.x = hx; b.y = BL.RY - 18; b.vx = 0; b.vy = 420; b.shot = i; b.pts = 2; b.rim = 0; b.tt = 0; b.dunk = 1; b.from = t; b.last = t; b.pick = .5; b.lh = i;
    }
    if (u >= 1) {
      p.hd += dt;
      if (p.hd > .3) { p.dk = -1; p.hd = 0; p.dks = 0; }
    }
  }

  function blPass(S, i, emit) {
    const b = S.ball, p = S.pl[i];
    const mate = [0, 1, 2, 3].find(j => j < S.n && j !== i && (j & 1) === (i & 1));
    if (mate == null) return;
    const m = S.pl[mate], hand = blHand(S, p), T = clamp(Math.abs(m.x - p.x) / 1000 + .2, .22, .5);
    const tx = clamp(m.x + m.vx * T * .8, 50, 950), ty = m.y - 105;
    b.h = -1; b.x = hand.x; b.y = hand.y; b.vx = (tx - hand.x) / T; b.vy = (ty - hand.y - .5 * BL.BG * T * T) / T;
    b.tgt = mate; b.shot = -1; b.pick = .1; b.tt = 0; b.last = i & 1; b.pass = i; b.passT = S.tt; b.lh = i; b.dunk = 0;
    emit([5, i, mate]);
  }
  function blCross(S, i, dirIn, pf, emit) {
    const p = S.pl[i], t = i & 1, nd = dirIn !== 0 ? dirIn : pf;
    p.cr = .3; p.crd = nd; p.crc = 1.2; p.ld = nd; p.face = nd;
    let juked = 0;
    for (let j = 0; j < S.n; j++) {
      if ((j & 1) === t) continue;
      const o = S.pl[j], rel = o.x - p.x;
      if (o.stm > 0 || o.y < BL.GY - 6 || Math.sign(rel) !== nd || Math.abs(rel) > 130) continue;
      if (!(o.sp > 0 && BL_CH[o.ch].sp === 'turbo')) { o.stm = .32; o.vx = 0; juked++; }
    }
    if (juked) { blCharge(p, 16); emit([6, i]); } else emit([7, i]);
  }
  function blSteal(S, i, emit) {
    const p = S.pl[i], b = S.ball, t = i & 1;
    if (b.h < 0 || (b.h & 1) === t) return;
    const hi = b.h, h = S.pl[hi], ch = BL_CH[p.ch], lock = p.sp > 0 && ch.sp === 'lock', turbo = p.sp > 0 && ch.sp === 'turbo';
    p.stc = lock ? .45 : .75;
    const reach = (lock ? 118 : turbo ? 82 : 66) * blScale(p);
    if (Math.abs(h.x - p.x) > reach || (h.x - p.x) * p.face < -14 || h.sh || h.dk >= 0) { p.stm = Math.max(p.stm, .18); emit([8, i]); return; }
    if (h.cr > 0 || h.crc > .4) { p.stm = .55; emit([8, i]); return; }
    if (h.sp > 0 && (BL_CH[h.ch].sp === 'phase' || BL_CH[h.ch].sp === 'giant')) { p.stm = .4; emit([8, i]); return; }
    let pr = .38 * ch.def * (lock ? 2.6 : 1) * (1 + (1 - Math.abs(Math.cos(b.ph))) * .5);
    if (Math.abs(h.vx) < 20) pr += .12;
    pr = clamp(pr, .1, .95);
    if (Math.random() < pr) {
      b.h = i; b.ph = 0; b.pick = 0; b.tgt = -1; b.pass = -1; S.poss = t; S.sclock = BL.SC; blCharge(p, 24); p.stl++;
      h.stm = .35; emit([9, i, hi]);
    } else { p.stm = .3; emit([8, i]); }
  }

  function blStep(S, inp, dt, emit) {
    if (S.over) return;
    S.tt += dt;
    if (S.shake > 0) S.shake -= dt;
    for (let t = 0; t < 2; t++) if (S.freeze[t] > 0) S.freeze[t] -= dt;
    const b = S.ball, GY = BL.GY, n = S.n;
    for (const p of S.pl) { p.px = p.x; p.py = p.y; }
    b.px = b.x; b.py = b.y;
    if (S.phase === 'ready') {
      S.pt -= dt; if (S.pt <= 0) { S.phase = 'play'; emit([10]); }
      if (b.h >= 0) blHold(S, dt);
      return;
    }
    if (S.phase === 'qend') {
      S.pt -= dt;
      if (b.h >= 0) blHold(S, dt);
      if (S.pt <= 0) {
        if (S.q >= 4 && S.sc[0] !== S.sc[1]) { S.over = 1; S.phase = 'over'; S.win = S.sc[0] > S.sc[1] ? 0 : 1; emit([11, S.win]); return; }
        S.q++;
        if (S.q > 4) S.clock = 30; else S.clock = S.cfg.qlen;
        if (S.q === 3) S.atk = [S.atk[1], S.atk[0]];
        blReset(S, S.q & 1 ? 0 : 1);
        S.phase = 'ready'; S.pt = 1.6; emit([12, S.q]);
      }
      return;
    }
    const scoring = S.phase === 'score';
    if (scoring) {
      S.pt -= dt;
      if (S.pt <= 0) { blReset(S, 1 - S.scoreTeam); S.phase = 'ready'; S.pt = .7; return; }
    }
    for (let i = 0; i < n; i++) {
      const p = S.pl[i], ch = BL_CH[p.ch], t = i & 1, m = scoring ? 0 : (inp[i] | 0), hold = b.h === i;
      const pf = p.face;
      if (p.stm > 0) p.stm -= dt;
      if (p.stc > 0) p.stc -= dt;
      if (p.crc > 0) p.crc -= dt;
      if (p.fz > 0) p.fz -= dt;
      if (p.sp > 0) { p.sp -= dt; if (p.sp <= 0) { p.sp = 0; emit([14, i, 0]); } }
      const ground = p.y >= GY - .5;
      if (p.dk >= 0) { blStepDunk(S, i, dt, emit); p.pm = m; continue; }
      const stuck = p.stm > 0;
      const l = m & 1, r = m & 2, dirIn = l && r ? 0 : l ? -1 : r ? 1 : 0;
      if (dirIn) p.ld = dirIn;
      if (p.cr > 0) { p.cr -= dt; p.vx = p.crd * 540 * (p.sp > 0 && ch.sp === 'turbo' ? 1.25 : 1); }
      else if (stuck) p.vx *= Math.exp(-14 * dt);
      else { const sp = blSpeed(S, p, i), ac = ground ? 3800 : 1400; p.vx += clamp(dirIn * sp - p.vx, -ac * dt, ac * dt); }
      if (!stuck && p.sh === 0 && dirIn && p.cr <= 0) p.face = dirIn;
      const frozen = S.freeze[t] > 0;
      if ((m & 4) && ground && !stuck && !p.sh && !frozen) {
        p.vy = -BL.PJ * ch.jmp * (p.sp > 0 ? (ch.sp === 'turbo' ? 1.18 : ch.sp === 'lock' ? 1.3 : ch.sp === 'giant' ? 1.1 : 1) : 1);
        emit([15, i]);
      }
      const sE = (m & 8) && !(p.pm & 8), aE = (m & 16) && !(p.pm & 16), spE = (m & 32) && !(p.pm & 32), pE = (m & 64) && !(p.pm & 64);
      if (hold && !stuck) {
        if (sE && !p.sh) {
          const hx = S.atk[t], hd = blDir(S, t), dist = Math.abs(hx - p.x), giant = p.sp > 0 && ch.sp === 'giant';
          const dr = (giant ? 330 : 165) * ch.dnk, toward = (hx - p.x) * p.vx > 0 && Math.abs(p.vx) > 90;
          const wall = !giant && !(p.sp > 0 && ch.sp === 'phase') && S.pl.some((o, j) => (j & 1) !== t && o.y >= GY - 10 && o.stm <= 0 && (o.x - p.x) * hd > 0 && (o.x - p.x) * hd < 85);
          if (dist < dr && (dist < 110 * ch.dnk || toward || giant) && (hx - p.x) * hd > -10 && !wall) blStartDunk(S, i, emit);
          else { p.sh = 1; p.st = 0; p.face = hd; if (ground) p.vy = -BL.SJ; }
        }
        if (p.dk < 0) {
          if (aE && p.crc <= 0 && !p.sh && ground) blCross(S, i, dirIn, pf, emit);
          if (pE && n > 2 && !p.sh) blPass(S, i, emit);
        }
      }
      if (!hold && aE && p.stc <= 0 && !stuck && p.dk < 0) blSteal(S, i, emit);
      if (spE && p.sb >= 100 && p.sp <= 0) {
        p.sb = 0; p.sp = BL_SPDUR[ch.sp]; emit([14, i, 1]);
        if (ch.sp === 'freeze') { S.freeze[1 - t] = 3.4; for (let j = 0; j < n; j++) if ((j & 1) !== t) { S.pl[j].fz = 1.3; S.pl[j].stm = Math.max(S.pl[j].stm, 1.2); } }
      }
      if (p.sh && p.dk < 0) {
        p.st += dt;
        const rel = !(m & 8) || p.st > .52 || (ground && p.st > .12 && p.vy >= 0);
        if (b.h === i) {
          if (rel) {
            const err = Math.abs(p.st - BL.APEX);
            blRelease(S, i, emit, err < .035 ? 0 : err < .07 ? 1 : err < .11 ? 2 : err < .17 ? 3 : 4);
          }
        } else { p.sh = 0; p.st = 0; }
      }
      p.pm = m;
      p.vy += BL.PG * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.x = clamp(p.x, 50, BL.W - 50);
      if (p.y >= GY) { if (p.vy > 300) emit([16, i]); p.y = GY; p.vy = 0; }
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = S.pl[i], c = S.pl[j];
      if (a.dk >= 0 || c.dk >= 0 || a.cr > 0 || c.cr > 0 || a.y < GY - 40 || c.y < GY - 40) continue;
      const dx = c.x - a.x, ad = Math.abs(dx);
      if (ad < 38) { const push = (38 - ad) * .5 * Math.min(1, dt * 40), s = dx >= 0 ? 1 : -1; a.x = clamp(a.x - s * push, 50, 950); c.x = clamp(c.x + s * push, 50, 950); }
    }
    blBall(S, dt, emit);
    if (S.phase === 'play') {
      if (b.shot < 0 && !S.sfrz) S.sclock -= dt;
      if (S.sclock <= 0) {
        emit([17]);
        blReset(S, 1 - S.poss);
        S.phase = 'ready'; S.pt = 1.1;
        return;
      }
      S.clock -= dt;
      if (S.clock <= 0) {
        S.clock = 0;
        if (b.shot < 0 || b.tt > 2.8) { S.phase = 'qend'; S.pt = S.q === 2 ? 2.8 : 2.2; emit([18, S.q]); }
      }
    }
    if (S.sfrz && (b.h >= 0 || b.shot < 0)) S.sfrz = 0;
  }

  function blHold(S, dt) {
    const b = S.ball, p = S.pl[b.h];
    if (!p || p.dk >= 0) return;
    const f = p.face, sc = blScale(p), GY = BL.GY;
    if (p.sh) {
      const k = clamp(p.st / .22, 0, 1);
      b.x = p.x + f * (12 + 10 * k) * sc; b.y = p.y - (110 + 78 * k) * sc; b.vx = p.vx; b.vy = p.vy;
      return;
    }
    b.ph += dt * Math.PI / .46;
    let side = f * 28 * sc;
    if (p.cr > 0) side = f * 28 * sc * (1 - 2 * Math.min(1, (.3 - p.cr) / .22));
    const handY = p.y - 66 * sc, floorY = GY - BL.BR;
    b.x = p.x + side; b.y = floorY - (floorY - handY) * Math.abs(Math.cos(b.ph));
    if (p.y < GY - 2) b.y = Math.min(b.y, p.y - 40);
    b.vx = p.vx; b.vy = 0; b.rot += p.vx * dt / BL.BR;
  }

  function blBall(S, dt, emit) {
    const b = S.ball, GY = BL.GY, W = BL.W, R = BL.BR, n = S.n;
    if (b.h >= 0) { blHold(S, dt); return; }
    b.tt += dt; if (b.pick > 0) b.pick -= dt;
    if (b.glow > 0) b.glow -= dt;
    b.vy += BL.BG * dt;
    const py = b.y;
    b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vx * dt / R;
    if (b.y > GY - R) {
      b.y = GY - R;
      if (b.vy > 120) emit([19, Math.min(1, b.vy / 900)]);
      b.vy *= -.72; if (Math.abs(b.vy) < 90) b.vy = 0;
      b.vx *= Math.exp(-1.8 * dt);
      if (b.shot >= 0 && !b.dunk) b.shot = -1;
    }
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * .6; } else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * .6; }
    for (let s = 0; s < 2; s++) {
      const hx = BL.HX[s], bb = BL.BBX[s], dir = s ? -1 : 1, bx0 = bb + dir * 5;
      if (b.y > BL.RY - 125 && b.y < BL.RY + 22 && ((s === 0 && b.x - R < bx0 && b.x > bb - 10) || (s === 1 && b.x + R > bx0 && b.x < bb + 10))) {
        if ((s === 0 && b.vx < 0) || (s === 1 && b.vx > 0)) { b.x = bx0 + dir * R; if (Math.abs(b.vx) > 40) emit([20, Math.min(1, Math.abs(b.vx) / 500)]); b.vx = -b.vx * .3; b.vy *= .85; b.rim = 1; }
      }
      for (const ex of [hx - BL.RW, hx + BL.RW]) {
        const dx = b.x - ex, dy = b.y - BL.RY, rr = R + 3.5, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d;
          b.x = ex + nx * rr; b.y = BL.RY + ny * rr;
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) { b.vx -= 1.58 * vn * nx; b.vy -= 1.58 * vn * ny; b.vx *= .94; if (Math.abs(vn) > 90) emit([21, Math.min(1, Math.abs(vn) / 500)]); b.rim = 1; }
        }
      }
      if (S.phase === 'play' && py < BL.RY && b.y >= BL.RY && b.vy > 0 && Math.abs(b.x - hx) < BL.RW - 3) {
        const sh = b.shot, team = sh >= 0 ? (sh & 1) : b.last;
        if (S.atk[team] === hx) blScore(S, team, sh, !b.rim, emit);
      }
      if (b.y > BL.RY && b.y < BL.RY + 52 && Math.abs(b.x - hx) < BL.RW && b.vy > 0) { b.vx *= 1 - 5 * dt; b.vy *= 1 - 2.4 * dt; }
    }
    if (S.phase === 'score') return;
    if (b.shot >= 0 && !b.dunk && b.tt > .3 && b.rim) b.shot = -1;
    if (b.shot >= 0 && b.tt > 4) b.shot = -1;
    if (b.shot >= 0 && !b.dunk) {
      const near = Math.min(Math.hypot(b.x - BL.HX[0], b.y - BL.RY), Math.hypot(b.x - BL.HX[1], b.y - BL.RY));
      if (!(near < 95 && b.vy > 0) && b.tt < .75) {
        for (let j = 0; j < n; j++) {
          const o = S.pl[j];
          if ((j & 1) === (b.shot & 1) || o.stm > 0 || o.y >= GY - 8 || o.dk >= 0) continue;
          const r = blReach(o);
          if (Math.hypot(b.x - r.x, b.y - r.y) < r.r + R) {
            const shooter = b.shot;
            b.vx = o.face * rnd(280, 520) + o.vx * .3; b.vy = -rnd(140, 340); b.shot = -1; b.tt = 0; b.pick = .35; b.rim = 1; b.last = j & 1; b.lh = shooter; b.glow = 0;
            blCharge(o, 24); o.blk++; S.shake = .25;
            emit([4, j, shooter]);
            return;
          }
        }
      }
    }
    if (b.pick <= 0 && b.shot < 0) {
      let best = -1, bd = 1e9;
      for (let j = 0; j < n; j++) {
        const o = S.pl[j];
        if (o.fz > 0 || o.dk >= 0 || o.sh) continue;
        if (j === b.lh && b.tt < .4) continue;
        const sc = blScale(o), air = o.y < GY - 3;
        const cx = o.x + o.face * 6, cy = o.y - (air ? 128 : 96) * sc, rr = (air ? 74 : 58) * sc;
        const d = Math.hypot((b.x - cx) * .9, (b.y - cy) * .8);
        if (d < rr && d < bd) {
          if (Math.hypot(b.vx, b.vy) > 1100 && b.tgt !== j) continue;
          bd = d; best = j;
        }
      }
      if (best >= 0) {
        const o = S.pl[best], t = best & 1, wasT = S.poss;
        const interc = b.pass >= 0 && (b.pass & 1) !== t && S.tt - b.passT < 1.2;
        const reb = b.rim;
        b.h = best; b.ph = 0; b.vx = b.vy = 0; b.shot = -1; b.tgt = -1; b.dunk = 0; b.pass = -1; b.rim = 0;
        o.sh = 0; o.st = 0;
        if (wasT !== t) { S.poss = t; S.sclock = BL.SC; if (interc) { blCharge(o, 22); o.stl++; emit([22, best]); } else emit([23, best]); }
        else if (reb) S.sclock = Math.max(S.sclock, 14);
      }
    }
  }

  function blScore(S, team, shooter, swish, emit) {
    const b = S.ball, dunk = b.dunk, pts = dunk ? 2 : b.pts;
    S.sc[team] += pts;
    S.qs[team][S.q <= 4 ? S.q - 1 : 4] += pts;
    S.phase = 'score'; S.pt = 1.5; S.scoreTeam = team;
    S.shake = dunk ? .5 : .15;
    if (shooter >= 0) { const p = S.pl[shooter]; blCharge(p, dunk ? 28 : 20); p.pts += pts; }
    emit([3, team, pts, shooter, dunk ? 1 : 0, swish ? 1 : 0]);
    b.shot = -1; b.dunk = 0; b.pick = 99; b.rim = 0;
  }

  function blLand(b, y) {
    const g = BL.BG, dy = b.y - y, disc = b.vy * b.vy - 2 * g * dy;
    if (disc < 0) return { x: b.x, t: 0 };
    const t = (-b.vy + Math.sqrt(disc)) / g;
    return { x: clamp(b.x + b.vx * t, 50, 950), t };
  }
  function blAI(S, i, mem, dt, seat) {
    if (S.phase !== 'play' || S.over) return 0;
    const p = S.pl[i], b = S.ball, t = i & 1, n = S.n, GY = BL.GY, ch = BL_CH[p.ch];
    const L = BL_LV[clamp((seat && seat.lvl) | 0, 0, 3)];
    mem.t = (mem.t || 0) + dt;
    const hx = S.atk[t], hd = hx > 500 ? 1 : -1, ox = S.atk[1 - t];
    let think = false;
    if ((mem.k = (mem.k === undefined ? 0 : mem.k) - dt) <= 0) { mem.k = L.react * rnd(.7, 1.3); think = true; }
    let m = 0;
    const tap = bit => { if (!(p.pm & bit)) m |= bit; };
    const go = (x, tol) => { const d = x - p.x; if (Math.abs(d) > tol) m |= d > 0 ? 2 : 1; };
    const foes = [], mates = [];
    for (let j = 0; j < n; j++) if (j !== i) ((j & 1) === t ? mates : foes).push(S.pl[j]);
    const mate = mates[0];
    const sp = p.sb >= 100 && p.sp <= 0;
    if (p.dk >= 0) return 0;

    if (b.h === i) {
      if (!mem.had) {
        mem.had = true; mem.hold = 0; mem.shoot = 0; mem.cx = 0;
        const r = Math.random(), pd = .05 + L.ag * .2 * ch.dnk, p3 = ch.sht > 1.15 ? .5 : .2;
        mem.spot = r < pd ? 100 : r < pd + p3 ? rnd(345, 400) : rnd(170, 290);
      }
      mem.hold += dt;
      if (p.sh) { if (p.st < mem.aim) m |= 8; return m; }
      const dist = Math.abs(hx - p.x);
      let ahead = 1e9, aheadF = null;
      for (const f of foes) { const d = (f.x - p.x) * hd; if (d > -10 && d < ahead) { ahead = d; aheadF = f; } }
      if (sp) {
        const near = dist < mem.spot + 130;
        if (ch.sp === 'turbo' ? dist > 250 : ch.sp === 'fire' || ch.sp === 'giant' ? near : ch.sp === 'phase' ? ahead < 170 : ch.sp === 'freeze' ? true : false) tap(32);
      }
      const clockPress = S.sclock < 3.2;
      if (dist <= mem.spot + 6 || clockPress) {
        const open = ahead > L.open || !aheadF || aheadF.stm > .2 || aheadF.y < GY - 40;
        if (open || mem.hold > 1.3 || clockPress) {
          mem.aim = clamp(BL.APEX + gauss() * L.terr, .12, .5);
          tap(8); mem.shoot = 1;
          return m;
        }
        if (n > 2 && mate && think && Math.random() < L.pass) { tap(64); return m; }
        if (think && p.crc <= 0 && aheadF && ahead < 110 && Math.random() < L.cross) { m = hd > 0 ? 2 : 1; tap(16); return m; }
        return m;
      }
      go(hx - hd * mem.spot, 6);
      if (think && aheadF && ahead < 100 && p.crc <= 0 && Math.random() < L.cross) { m = hd > 0 ? 2 : 1; tap(16); }
      else if (think && n > 2 && mate && aheadF && ahead < 120 && Math.random() < L.pass * .5 && Math.abs(mate.x - hx) < Math.abs(p.x - hx)) tap(64);
      return m;
    }
    mem.had = false; mem.shoot = 0;
    if (b.h >= 0 && (b.h & 1) === t) {
      const h = S.pl[b.h];
      if (think) {
        const hd0 = Math.abs(h.x - hx);
        mem.tx = hd0 > 300 ? h.x + hd * 150 : hx - hd * 230;
        if (h.sh) mem.tx = hx - hd * 80;
      }
      if (mem.tx !== undefined) go(mem.tx, 20);
      return m;
    }
    if (b.h >= 0) {
      const h = S.pl[b.h], d = h.x - p.x, ad = Math.abs(d);
      const mine = !mates.length || ad < Math.abs(mates[0].x - h.x) || (ad === Math.abs(mates[0].x - h.x) && i < b.h);
      if (sp && ch.sp === 'lock' && Math.abs(h.x - ox) < 420) tap(32);
      if (sp && ch.sp === 'turbo' && ad > 160) tap(32);
      if (think) {
        if (mine) {
          const gap = 58 + (3 - BL_LV.indexOf(L)) * 14, far = Math.abs(h.x - ox) > 520 ? 1.5 : 1;
          const dirH = Math.sign(ox - h.x) || 1;
          mem.tx = (p.x - h.x) * dirH < -10 ? h.x - dirH * 26 : h.x + dirH * gap * far;
        } else {
          const o2 = foes.find(f => f !== h);
          mem.tx = Math.abs(h.x - ox) < 300 || !o2 ? ox + Math.sign(h.x - ox) * 85 : o2.x + Math.sign(ox - o2.x) * 70;
        }
      }
      if (mem.tx !== undefined) go(mem.tx, 10);
      if (mine) {
        if (h.sh && !mem.hs) { mem.hs = true; if (ad < 125 && Math.random() < L.block && p.y >= GY - 1) mem.jumpAt = mem.t + L.react * rnd(.1, .6); }
        if (!h.sh) mem.hs = false;
        if (h.dk >= 0 && !mem.hdk) { mem.hdk = true; if (Math.abs(p.x - ox) < 150 && Math.random() < L.block * .7) mem.jumpAt = mem.t + .05; }
        if (h.dk < 0) mem.hdk = false;
        if (think && ad < 60 && !h.sh && h.dk < 0 && p.stc <= 0 && p.stm <= 0 && Math.random() < L.steal * .45) { m = (m & ~3) | (d > 0 ? 2 : 1); tap(16); }
      } else if (h.dk >= 0 && !mem.hdk) { mem.hdk = true; if (Math.abs(p.x - ox) < 150 && Math.random() < L.block * .6) mem.jumpAt = mem.t + .05; }
      else if (h.dk < 0) mem.hdk = false;
      if (mem.jumpAt && mem.t >= mem.jumpAt) { m |= 4; mem.jumpAt = 0; }
      return m;
    }
    const lim = b.shot >= 0 && (b.shot & 1) !== t;
    const land = blLand(b, GY - 100);
    let closest = true;
    const myD = Math.abs(land.x - p.x);
    for (const q of mates) if (Math.abs(land.x - q.x) < myD - 4 || (Math.abs(land.x - q.x) === myD && S.pl.indexOf(q) < i)) closest = false;
    if (b.shot >= 0 && (b.shot & 1) === t) {
      if (b.shot === i) { go(hx - hd * 90, 30); }
      else go(hx - hd * 70, 30);
    } else if (lim) {
      const hxo = ox + Math.sign(500 - ox) * 85;
      if (closest || myD < 150) go(clamp(land.x, 50, 950), 8); else go(hxo, 30);
      if (p.y >= GY - 1 && b.y < GY - 120 && Math.abs(b.x - p.x) < 90 && b.vy > -200 && Math.random() < L.block * .1) m |= 4;
    } else if (closest) {
      go(land.x, 6);
    } else {
      go(S.poss === t ? hx - hd * 250 : ox + (b.x - ox) * .4, 30);
    }
    const l2 = blLand(b, GY - 175);
    if (p.y >= GY - 1 && b.shot < 0 && l2.t > 0 && l2.t < .26 && Math.abs(l2.x - p.x) < 70 && b.vy > 0) m |= 4;
    return m;
  }

  const BL_COURTS = [
    { name: 'Arena', floor: ['#d9a35e', '#b9792f'], line: 'rgba(255,255,255,.92)', paint: 'rgba(205,50,60,.42)' },
    { name: 'Street', floor: ['#5b5f69', '#41444c'], line: 'rgba(255,214,64,.92)', paint: 'rgba(255,255,255,.1)' },
    { name: 'Beach', floor: ['#f0d6a0', '#dcb878'], line: 'rgba(255,255,255,.95)', paint: 'rgba(70,170,230,.3)' },
    { name: 'Rooftop', floor: ['#626b7d', '#454c5b'], line: 'rgba(90,240,255,.95)', paint: 'rgba(255,60,180,.24)' }
  ];
  const BL_SPCOL = { turbo: '90,200,255', fire: '255,140,30', giant: '190,130,255', lock: '90,255,150', freeze: '140,220,255', phase: '200,150,255' };
  const blBgCache = {};
  function blBg(sh, ci) {
    const sc = Math.min(2, sh.scale()), key = ci + '@' + sc;
    if (blBgCache[key]) return blBgCache[key];
    const c0 = document.createElement('canvas'); c0.width = BL.W * sc; c0.height = BL.H * sc;
    const c = c0.getContext('2d'); c.scale(sc, sc);
    const W = BL.W, H = BL.H, T = BL_COURTS[ci], R = crowdSeed(ci + 11), FT = 410;
    if (ci === 0) {
      const g = c.createLinearGradient(0, 0, 0, FT); g.addColorStop(0, '#0b1030'); g.addColorStop(1, '#27346e'); c.fillStyle = g; c.fillRect(0, 0, W, FT);
      for (let tier = 0; tier < 4; tier++) {
        const y0 = 96 + tier * 78;
        c.fillStyle = `rgb(${24 + tier * 7},${30 + tier * 8},${58 + tier * 9})`; c.fillRect(0, y0, W, 80);
        for (let x = 6; x < W; x += 16) {
          const px = x + R() * 5, py = y0 + 10 + R() * 12;
          c.fillStyle = `hsl(${Math.floor(R() * 360)},${45 + R() * 30}%,${30 + tier * 4}%)`; c.fillRect(px - 5, py + 9, 10, 15);
          c.fillStyle = `hsl(${20 + R() * 20},${40 + R() * 30}%,${48 + tier * 3}%)`; c.beginPath(); c.arc(px, py + 5, 5, 0, TAU); c.fill();
          if (R() < .5) { px; c.fillStyle = `hsl(${Math.floor(R() * 360)},${45 + R() * 30}%,${30 + tier * 4}%)`; c.fillRect(px + 8, py + 33, 10, 14); c.fillStyle = `hsl(${20 + R() * 20},${40 + R() * 30}%,${48 + tier * 3}%)`; c.beginPath(); c.arc(px + 13, py + 29, 5, 0, TAU); c.fill(); }
        }
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y0 + 74, W, 6);
      }
      for (const x of [140, 360, 640, 860]) { const gl = c.createRadialGradient(x, 14, 3, x, 14, 150); gl.addColorStop(0, 'rgba(255,255,235,.9)'); gl.addColorStop(1, 'rgba(255,255,235,0)'); c.fillStyle = gl; c.fillRect(x - 150, 0, 300, 220); c.fillStyle = '#ecebd8'; c.fillRect(x - 28, 8, 56, 12); }
      for (const [x, col] of [[250, '#c0392b'], [750, '#2f6fe0']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 34, 40); c.lineTo(x + 34, 40); c.lineTo(x + 34, 150); c.lineTo(x, 176); c.lineTo(x - 34, 150); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x - 24, 62, 48, 5); c.fillRect(x - 24, 76, 48, 5); c.fillRect(x - 24, 90, 30, 5); }
      for (let x = 0; x < W; x += 125) { c.fillStyle = ['#1c2a5c', '#7a1f2a'][(x / 125) & 1]; c.fillRect(x, 376, 125, 34); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x + 16, 388, 93, 4); c.fillRect(x + 28, 396, 69, 4); }
    } else if (ci === 1) {
      const g = c.createLinearGradient(0, 0, 0, FT); g.addColorStop(0, '#ff9a5c'); g.addColorStop(.5, '#d85a8a'); g.addColorStop(1, '#6a3d8f'); c.fillStyle = g; c.fillRect(0, 0, W, FT);
      for (let i = 0; i < 12; i++) { const x = i * 90 - 20, h = 90 + R() * 140; c.fillStyle = `rgba(36,24,60,${.7 + R() * .2})`; c.fillRect(x, 330 - h, 80, h + 20); for (let wy = 330 - h + 10; wy < 320; wy += 18) for (let wx = x + 8; wx < x + 70; wx += 16) if (R() < .45) { c.fillStyle = R() < .5 ? '#ffd86a' : '#ffb347'; c.fillRect(wx, wy, 7, 9); } }
      c.fillStyle = '#8e4638'; c.fillRect(0, 250, W, 160);
      c.strokeStyle = 'rgba(40,12,8,.5)'; c.lineWidth = 1.5;
      for (let y = 250, r = 0; y < 410; y += 14, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (let x = (r & 1) * 22; x < W; x += 44) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14); c.stroke(); } }
      const tags = [['#2fe0b0', 210, 330], ['#ffe14a', 520, 312], ['#4ec3ff', 800, 340], ['#ff5d9a', 380, 350]];
      for (const [col, x, y] of tags) { c.strokeStyle = col; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 50, y); c.bezierCurveTo(x - 20, y - 40, x + 10, y + 30, x + 50, y - 10); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x + 10, y + 26, 10, 0, TAU); c.stroke(); }
      c.strokeStyle = 'rgba(210,220,235,.38)'; c.lineWidth = 1.6; c.beginPath();
      for (let x = -120; x < W + 120; x += 22) { c.moveTo(x, 150); c.lineTo(x + 150, 300); c.moveTo(x + 150, 150); c.lineTo(x, 300); }
      c.stroke(); c.fillStyle = '#9aa3b5'; c.fillRect(0, 146, W, 6); c.fillRect(0, 298, W, 6);
      for (const x of [300, 700]) { c.fillStyle = '#2a2a32'; c.fillRect(x - 3, 150, 6, 260); c.fillRect(x - 3, 150, 40, 5); const gl = c.createRadialGradient(x + 36, 160, 2, x + 36, 160, 130); gl.addColorStop(0, 'rgba(255,230,160,.8)'); gl.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = gl; c.fillRect(x - 100, 30, 280, 260); }
    } else if (ci === 2) {
      const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#3bb8ff'); g.addColorStop(1, '#ffeab8'); c.fillStyle = g; c.fillRect(0, 0, W, FT);
      c.fillStyle = '#fff6b0'; c.beginPath(); c.arc(790, 96, 46, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.88)'; for (let i = 0; i < 4; i++) { const x = R() * W, y = 40 + R() * 90; for (const [dx, dy, r] of [[0, 0, 24], [28, -8, 32], [62, 0, 22]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); } }
      const og = c.createLinearGradient(0, 226, 0, 330); og.addColorStop(0, '#2a9be0'); og.addColorStop(1, '#6fd0ef'); c.fillStyle = og; c.fillRect(0, 226, W, 104);
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (let y = 240; y < 326; y += 14) { c.beginPath(); for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / 30 + y) * 3); c.stroke(); }
      const sg = c.createLinearGradient(0, 322, 0, FT); sg.addColorStop(0, '#f6e2b0'); sg.addColorStop(1, '#e9cc90'); c.fillStyle = sg; c.fillRect(0, 322, W, FT - 322);
      for (const [x, h, lean] of [[190, 250, -.1], [830, 270, .09]]) {
        c.save(); c.translate(x, 400); c.rotate(lean); c.fillStyle = '#5a3d22'; c.fillRect(-7, -h, 14, h);
        c.fillStyle = '#2e9e4a'; for (let i = 0; i < 8; i++) { c.save(); c.translate(0, -h); c.rotate(-1.4 + i * .42); c.beginPath(); c.ellipse(56, 0, 58, 12, 0, 0, TAU); c.fill(); c.restore(); }
        c.restore();
      }
      for (let i = 0; i < 4; i++) { const x = 330 + i * 110, y = 392; c.fillStyle = ['#ff6b6b', '#4dabf7', '#ffd43b', '#ff9ff3'][i]; c.beginPath(); c.moveTo(x - 40, y); c.quadraticCurveTo(x, y - 58, x + 40, y); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 1, y, 3, 18); }
    } else {
      const g = c.createLinearGradient(0, 0, 0, FT); g.addColorStop(0, '#050a20'); g.addColorStop(.6, '#241c4d'); g.addColorStop(1, '#4a2a66'); c.fillStyle = g; c.fillRect(0, 0, W, FT);
      c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = .25 + R() * .7; c.fillRect(R() * W, R() * 200, 1.6, 1.6); } c.globalAlpha = 1;
      c.fillStyle = '#f4f1da'; c.beginPath(); c.arc(170, 90, 36, 0, TAU); c.fill(); c.fillStyle = '#05061a'; c.beginPath(); c.arc(184, 82, 32, 0, TAU); c.fill();
      for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 16; i++) { const x = i * 66 - 10 + layer * 30, h = (layer ? 110 : 160) + R() * 150; c.fillStyle = layer ? '#161337' : '#0b0a24'; c.fillRect(x, 400 - h, 60, h); for (let wy = 400 - h + 12; wy < 390; wy += 16) for (let wx = x + 8; wx < x + 52; wx += 14) if (R() < .4) { c.fillStyle = R() < .6 ? '#ffd86a' : R() < .5 ? '#5ad6ff' : '#ff6ac8'; c.fillRect(wx, wy, 6, 8); } }
      c.fillStyle = '#ff3fb0'; pathRR(c, 600, 120, 130, 44, 8); c.fill(); c.strokeStyle = '#ffd6f0'; c.lineWidth = 3; pathRR(c, 600, 120, 130, 44, 8); c.stroke(); c.fillStyle = '#fff'; c.fillRect(615, 136, 100, 6); c.fillRect(630, 148, 70, 5);
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 200); c.quadraticCurveTo(250, 270, 500, 214); c.quadraticCurveTo(750, 168, 1000, 232); c.stroke();
      for (let i = 0; i < 18; i++) { const u = i / 17, x = u * W, y = i < 9 ? 200 + Math.sin(u * 3.1) * 30 + u * 20 : 214 + (u - .5) * -20 + Math.sin(u * 5) * 10; c.fillStyle = ['#ffd86a', '#ff6ac8', '#5ad6ff'][i % 3]; c.beginPath(); c.arc(x, 216 + Math.sin(i) * 12, 4, 0, TAU); c.fill(); }
      c.fillStyle = '#4b5164'; c.fillRect(0, 372, W, 38); c.fillStyle = '#5d6478'; c.fillRect(0, 372, W, 6);
      for (let x = 20; x < W; x += 60) { c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(x, 392, 4, 0, TAU); c.fill(); }
    }
    const fg = c.createLinearGradient(0, FT, 0, H); fg.addColorStop(0, T.floor[0]); fg.addColorStop(1, T.floor[1]); c.fillStyle = fg; c.fillRect(0, FT, W, H - FT);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, FT, W, 5);
    c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 2;
    for (const y of [426, 444, 464, 488, 516, 548]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    if (ci === 0) { c.lineWidth = 1; for (let x = 0; x < W; x += 56) for (let k = 0; k < 6; k++) { const y0 = [FT, 426, 444, 464, 488, 516][k], y1 = [426, 444, 464, 488, 516, 548][k]; c.beginPath(); c.moveTo(x + (k * 23) % 56, y0); c.lineTo(x + (k * 23) % 56, y1); c.stroke(); } }
    if (ci === 1) { c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 2; c.beginPath(); c.moveTo(130, 430); c.lineTo(190, 470); c.lineTo(170, 520); c.moveTo(760, 440); c.lineTo(700, 490); c.lineTo(730, 548); c.stroke(); }
    c.fillStyle = T.paint;
    for (const s of [0, 1]) { c.save(); if (s) { c.translate(W, 0); c.scale(-1, 1); } c.beginPath(); c.moveTo(0, 428); c.lineTo(206, 436); c.lineTo(226, H); c.lineTo(0, H); c.fill(); c.strokeStyle = T.line; c.lineWidth = 3; c.stroke(); c.beginPath(); c.ellipse(206, 484, 22, 50, 0, -Math.PI / 2, Math.PI / 2); c.stroke(); c.restore(); }
    c.strokeStyle = T.line; c.lineWidth = 3;
    for (const x of [BL.HX[0] + BL.D3, BL.HX[1] - BL.D3]) { c.beginPath(); c.moveTo(x + (x < 500 ? 4 : -4), 418); c.lineTo(x + (x < 500 ? -6 : 6), H); c.stroke(); }
    c.beginPath(); c.moveTo(W / 2, 414); c.lineTo(W / 2, H); c.stroke();
    c.beginPath(); c.ellipse(W / 2, 486, 72, 26, 0, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(0, 414); c.lineTo(W, 414); c.stroke();
    blBgCache[key] = c0;
    return c0;
  }

  function blHoop(c, s, V, front) {
    const W = BL.W, ry = BL.RY, T = V.tt;
    c.save();
    if (s) { c.translate(W, 0); c.scale(-1, 1); }
    const sh = V.rim[s], jx = Math.sin(T * 60) * sh * 3, jy = Math.cos(T * 52) * sh * 2;
    if (!front) {
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(20, 506, 36, 9, 0, 0, TAU); c.fill();
      const pg = c.createLinearGradient(6, 0, 22, 0); pg.addColorStop(0, '#6c7588'); pg.addColorStop(.5, '#c6cddb'); pg.addColorStop(1, '#6c7588');
      c.fillStyle = pg; c.fillRect(7, 270, 13, 238);
      c.fillStyle = '#e8a41a'; pathRR(c, 0, 410, 28, 92, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, 410, 28, 6); c.fillRect(0, 456, 28, 4);
      c.save(); c.translate(jx * .5, jy * .5);
      c.fillStyle = '#8a93a6'; c.fillRect(18, ry - 12, 14, 8); c.fillRect(18, ry + 12, 14, 8);
      const bg = c.createLinearGradient(20, 0, 32, 0); bg.addColorStop(0, 'rgba(180,215,245,.95)'); bg.addColorStop(1, 'rgba(235,248,255,.95)');
      c.fillStyle = bg; pathRR(c, 20, ry - 126, 12, 150, 4); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(23, ry - 118, 3, 134);
      c.fillStyle = '#e8481c'; c.fillRect(31, ry - 6, 28, 9);
      c.restore();
      c.save(); c.translate(jx, jy);
      c.strokeStyle = '#a82d10'; c.lineWidth = 5; c.beginPath(); c.ellipse(92, ry, BL.RW, 7, 0, Math.PI, TAU); c.stroke();
      const amp = V.net[s], bx = 92 + Math.sin(T * 26) * amp * 10, by = ry + 46 + amp * 12;
      c.strokeStyle = 'rgba(255,255,255,.88)'; c.lineWidth = 1.7;
      c.beginPath();
      for (let i = 0; i <= 8; i++) {
        const u = i / 8, a = Math.PI + u * Math.PI, tx = 92 + Math.cos(a) * BL.RW, ty = ry + Math.sin(a) * 7;
        const ex = bx + Math.cos(a) * 17, ey = by + Math.sin(a) * 4;
        c.moveTo(tx, ty); c.quadraticCurveTo((tx + ex) / 2 + Math.sin(T * 30 + i) * amp * 5, (ty + ey) / 2, ex, ey);
      }
      for (let k = 1; k <= 3; k++) {
        const u = k / 4, cx = lerp(92, bx, u), cy = lerp(ry, by, u), rx = lerp(BL.RW, 17, u);
        c.moveTo(cx - rx, cy); c.quadraticCurveTo(cx, cy + 8 + amp * 3, cx + rx, cy);
      }
      c.stroke();
      c.restore();
    } else {
      c.translate(jx, jy);
      c.strokeStyle = '#ff6a2a'; c.lineWidth = 6; c.beginPath(); c.ellipse(92, ry, BL.RW, 7, 0, 0, Math.PI); c.stroke();
      c.strokeStyle = 'rgba(255,220,180,.7)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(92, ry - 1, BL.RW - 2, 6, 0, .2, Math.PI - .2); c.stroke();
    }
    c.restore();
  }

  function blLimb(c, sx, sy, tx, ty, L, bend, col, w) {
    const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, L * 2 - .5), a = Math.atan2(dy, dx), h = Math.sqrt(Math.max(0, L * L - m * m / 4));
    const hx = sx + Math.cos(a) * m, hy = sy + Math.sin(a) * m;
    const ex = sx + Math.cos(a) * m / 2 - Math.sin(a) * h * bend, ey = sy + Math.sin(a) * m / 2 + Math.cos(a) * h * bend;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
    return { x: hx, y: hy, ex, ey };
  }

  function blDrawPlayer(c, S, V, i, al, sh) {
    const p = S.pl[i], ch = BL_CH[p.ch], t = i & 1, b = S.ball, sc = blScale(p), f = p.face, seat = sh.get().seats[i];
    const x = lerp(p.px, p.x, al), y = lerp(p.py, p.y, al), bx = lerp(b.px, b.x, al), by = lerp(b.py, b.y, al);
    const air = clamp((BL.GY - y) / 110, 0, 1), skin = hex(ch.sk, -.04), sleeve = ch.kit;
    const holder = b.h === i, ph = V.walk[i], mv = Math.abs(p.vx) > 40 && y >= BL.GY - 1 ? 1 : 0;
    const scoring = S.phase === 'score' && S.scoreTeam === t;
    const stum = p.stm > 0 && p.fz <= 0, swipe = p.stc > .5, dash = p.cr > 0;
    const celeb = scoring ? Math.abs(Math.sin(S.tt * 8 + i)) * 14 : 0;
    const ghost = p.sp > 0 && ch.sp === 'phase';
    c.fillStyle = `rgba(0,0,0,${.3 - air * .12})`; c.beginPath(); c.ellipse(x, BL.GY + 7, 34 * sc * (1 - air * .35), 8 * sc * (1 - air * .35), 0, 0, TAU); c.fill();
    if (p.sp > 0) {
      const col = BL_SPCOL[ch.sp], gl = c.createRadialGradient(x, y - 85 * sc, 10, x, y - 85 * sc, 120 * sc);
      gl.addColorStop(0, `rgba(${col},${.38 + .12 * Math.sin(S.tt * 10)})`); gl.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gl; c.beginPath(); c.arc(x, y - 85 * sc, 120 * sc, 0, TAU); c.fill();
      if (ch.sp === 'turbo') { c.strokeStyle = `rgba(${col},.6)`; c.lineWidth = 3; for (let k = 0; k < 4; k++) { const yy = y - 30 - k * 28; c.beginPath(); c.moveTo(x - f * (30 + k * 6), yy); c.lineTo(x - f * (70 + k * 12 + (S.tt * 400 % 30)), yy); c.stroke(); } }
      if (ch.sp === 'lock') { c.strokeStyle = `rgba(${col},.7)`; c.lineWidth = 3; for (let k = 0; k < 2; k++) { c.beginPath(); c.ellipse(x, y - 150 * sc, 50 + k * 14 + Math.sin(S.tt * 8 + k) * 3, 12 + k * 3, 0, 0, TAU); c.stroke(); } }
    }
    c.save();
    if (ghost) c.globalAlpha = .6;
    c.translate(x, y - celeb); c.scale(f * sc, sc);
    if (stum) c.rotate(-.2 - Math.sin(S.tt * 25) * .04);
    else if (dash) c.rotate(.2);
    const hipY = -58, lx = (bx - x) * f / sc, ly = (by - y) / sc;
    let tuck = 0;
    if (air > .05 && !p.sh && p.dk < 0) tuck = 1;
    if (p.dk >= 0) tuck = 2;
    const sw = Math.sin(ph) * 20 * mv, lift = Math.cos(ph);
    let ff, bf;
    if (tuck === 2) { ff = [22, -36]; bf = [-14, -22]; }
    else if (tuck === 1) { ff = [16, -28]; bf = [-8, -14]; }
    else if (p.sh) { ff = [5, -6 * (1 - air)]; bf = [-5, -2]; }
    else if (stum) { ff = [20, 0]; bf = [-24, 0]; }
    else if (dash) { ff = [24, -4]; bf = [-28, -8]; }
    else { ff = [8 + sw, -Math.max(0, lift) * 9 * mv]; bf = [-6 - sw, -Math.max(0, -lift) * 9 * mv]; }
    const leg = (hx, f2, front) => {
      const q = blLimb(c, hx, hipY, f2[0], f2[1] - 6, 30, 1, skin, 12);
      c.strokeStyle = ch.shorts; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hipY); c.lineTo(hx + (q.ex - hx) * .5, hipY + (q.ey - hipY) * .5); c.stroke();
      c.fillStyle = ch.shoe; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(f2[0] + 6, f2[1] - 4, 15, 8, tuck ? .25 : 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(f2[0] - 8, f2[1] + 1, 28, 2);
    };
    let hf, hb;
    const handUp = [[16, -186], [4, -176]];
    const defend = !holder && b.h >= 0 && (b.h & 1) !== t && y >= BL.GY - 1 && Math.abs(S.pl[b.h].x - p.x) < 230;
    if (celeb > 0) { hf = [26, -176 + Math.sin(S.tt * 20) * 6]; hb = [-8, -172 + Math.cos(S.tt * 20) * 6]; }
    else if (p.dk >= 0) { hf = [lx, ly + 4]; hb = [2, -168]; }
    else if (p.sh && holder) { hf = [lx + 2, ly + 5]; hb = [lx - 4, ly + 4]; }
    else if (V.follow[i] > 0) { const k = V.follow[i] / .4; hf = [24 + (1 - k) * 4, -188 - k * 6 + (1 - k) * 10]; hb = [10, -176]; }
    else if (swipe) { hf = [92, -86 - (p.stc - .5) * 40]; hb = [-14, -96]; }
    else if (stum) { hf = [-18 + Math.sin(S.tt * 30) * 8, -120]; hb = [-30, -90 + Math.cos(S.tt * 30) * 10]; }
    else if (holder) { hf = [lx, clamp(ly - 12, -150, -48)]; hb = [-16 - sw * .4, -64]; }
    else if (air > .12) { hf = handUp[0]; hb = handUp[1]; }
    else if (defend) { hf = [34 + Math.sin(S.tt * 9) * 6, -112]; hb = [4 + Math.cos(S.tt * 9) * 6, -122]; }
    else { hf = [20 + Math.sin(ph) * 14 * mv, -62 + Math.abs(Math.cos(ph)) * 6 * mv]; hb = [-16 - Math.sin(ph) * 14 * mv, -64]; }
    const shy = -98;
    const armB = blLimb(c, -8, shy, hb[0], hb[1], 40, -1, hex(skin, -.1), 11);
    c.strokeStyle = hex(sleeve, -.25); c.lineWidth = 15; c.beginPath(); c.moveTo(-8, shy); c.lineTo(-8 + (armB.ex + 8) * .45, shy + (armB.ey - shy) * .45); c.stroke();
    c.fillStyle = hex(skin, -.1); c.beginPath(); c.arc(armB.x, armB.y, 7, 0, TAU); c.fill();
    leg(-6, bf, 0);
    c.fillStyle = ch.shorts; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; pathRR(c, -22, -66, 44, 26, 8); c.fill(); c.stroke();
    c.fillStyle = ch.trim; c.fillRect(-21, -52, 42, 3);
    leg(8, ff, 1);
    c.fillStyle = ch.kit; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; pathRR(c, -22, -114, 44, 56, 12); c.fill(); c.stroke();
    c.fillStyle = ch.trim; c.fillRect(-22, -64, 44, 5); pathRR(c, -9, -116, 18, 8, 4); c.fill();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-18, -108, 8, 40);
    c.save(); c.scale(f, 1); txt(c, String(ch.num), 0, -86, 22, ch.trim, 'center', 900, 'rgba(0,0,0,.4)'); c.restore();
    const dl = Math.hypot(lx - 2, ly + 132) || 1;
    const shout = p.sp > 0 && V.shout[i] > 0;
    drawHead(c, ch, 3, -134, 27, 1, { lx: (lx - 2) / dl, ly: (ly + 132) / dl, mood: stum ? 3 : p.sh || celeb || shout ? 1 + (celeb ? 1 : 0) : 0, mouth: stum ? 1 : shout ? .9 : celeb ? .8 : p.sh ? .3 : 0, blink: V.blink[i] });
    const armF = blLimb(c, 8, shy, hf[0], hf[1], 40, -1, skin, 12);
    c.strokeStyle = sleeve; c.lineWidth = 16; c.beginPath(); c.moveTo(8, shy); c.lineTo(8 + (armF.ex - 8) * .45, shy + (armF.ey - shy) * .45); c.stroke();
    c.fillStyle = skin; c.beginPath(); c.arc(armF.x, armF.y, 7.5, 0, TAU); c.fill();
    c.restore();
    if (p.fz > 0) {
      c.fillStyle = 'rgba(170,230,255,.5)'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3;
      pathRR(c, x - 40, y - 172, 80, 178, 14); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 22, y - 150); c.lineTo(x - 6, y - 100); c.moveTo(x + 18, y - 70); c.lineTo(x + 28, y - 30); c.stroke();
    } else if (S.freeze[t] > 0) { c.fillStyle = 'rgba(150,220,255,.18)'; c.fillRect(x - 34, y - 166, 68, 170); }
    if (stum) for (let k = 0; k < 3; k++) { const a = S.tt * 8 + k * 2.1; txt(c, '*', x + Math.cos(a) * 30, y - 176 + Math.sin(a) * 7, 20, '#ffe14a', 'center', 900, 'rgba(0,0,0,.4)'); }
    if (p.sh && seat && seat.kind === 'human') blMeter(c, x, y - 190 * sc - 20, p.st);
    const me = sh.get().me;
    if (seat && seat.kind === 'human' && (i === me || sh.get().role === 'local' && i === me) && V.hint < 5 && S.phase !== 'over') {
      c.globalAlpha = Math.min(1, 5 - V.hint); const ty = y - 200 * sc - 8 - Math.sin(S.tt * 6) * 3;
      txt(c, 'YOU', x, ty - 14, 16, '#fff', 'center', 900, 'rgba(0,0,0,.6)'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 7, ty - 4); c.lineTo(x + 7, ty - 4); c.lineTo(x, ty + 4); c.fill(); c.globalAlpha = 1;
    } else if (S.n > 2 && seat && seat.kind === 'human' && i === me) {
      const ty = y - 196 * sc - 6; c.fillStyle = ch.kit; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 7, ty - 8); c.lineTo(x + 7, ty - 8); c.lineTo(x, ty + 2); c.closePath(); c.fill(); c.stroke();
    }
  }
  function blMeter(c, x, y, st) {
    const w = 84, h = 10, mx = .52, x0 = x - w / 2;
    c.fillStyle = 'rgba(0,0,0,.6)'; pathRR(c, x0 - 2, y - 2, w + 4, h + 4, 6); c.fill();
    const z = (lo, hi, col) => { c.fillStyle = col; c.fillRect(x0 + lo / mx * w, y, (hi - lo) / mx * w, h); };
    z(0, mx, 'rgba(255,255,255,.14)'); z(BL.APEX - .11, BL.APEX + .11, 'rgba(255,120,60,.55)'); z(BL.APEX - .07, BL.APEX + .07, 'rgba(255,220,60,.8)'); z(BL.APEX - .035, BL.APEX + .035, '#47e26b');
    const cx = x0 + clamp(st / mx, 0, 1) * w; c.fillStyle = '#fff'; c.fillRect(cx - 1.5, y - 4, 3, h + 8);
  }

  function blDrawBall(c, S, V, al) {
    const b = S.ball, x = lerp(b.px, b.x, al), y = lerp(b.py, b.y, al), R = BL.BR;
    const h = clamp((BL.GY - y) / 300, 0, 1);
    c.fillStyle = `rgba(0,0,0,${.3 - h * .18})`; c.beginPath(); c.ellipse(x, BL.GY + 7, R * (1.05 - h * .4), R * .3, 0, 0, TAU); c.fill();
    if (b.glow > 0) {
      for (let i = V.trail.length - 1; i >= 0; i--) { const q = V.trail[i], a = i / V.trail.length; c.fillStyle = `rgba(255,${100 + a * 80 | 0},20,${a * .5})`; c.beginPath(); c.arc(q[0], q[1], R * (.4 + a * .7), 0, TAU); c.fill(); }
      const gl = c.createRadialGradient(x, y, R * .4, x, y, R * 2.6); gl.addColorStop(0, 'rgba(255,140,30,.75)'); gl.addColorStop(1, 'rgba(255,140,30,0)'); c.fillStyle = gl; c.beginPath(); c.arc(x, y, R * 2.6, 0, TAU); c.fill();
    }
    drawBall(c, x, y, R, b.rot, 'bball');
  }

  function blVis() { return { parts: [], pops: [], net: [0, 0], rim: [0, 0], flash: 0, flashC: '255,255,255', walk: [0, 0, 0, 0], blink: [0, 0, 0, 0], bt: [2, 3, 4, 5], follow: [0, 0, 0, 0], shout: [0, 0, 0, 0], trail: [], hint: 0, tt: 0, dk: 0, crowd: 0, lastPhase: '' }; }
  function blBurst(V, x, y, n, col, sp, life, grav, s) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(.3, 1) * sp; V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.5, 1) * life, l0: life, c: col, s: rnd(.6, 1) * s, g: grav }); }
  }
  const blPop = (V, x, y, tx, c, t, big) => V.pops.push({ x, y, t: t || 1.1, tx, c: c || '#fff', big });
  function blEvent(V, S, e, sh) {
    const k = e[0], b = S.ball, P = i => S.pl[i];
    if (k === 1) {
      const p = P(e[1]); sh.snd('shoot'); V.follow[e[1]] = .4;
      if (e[2] === 0) { blPop(V, p.x, p.y - 235, 'PERFECT!', '#47e26b'); blBurst(V, p.x + p.face * 20, p.y - 190, 10, '#9dffb4', 200, .5, 0, 3.5); }
      else if (e[2] >= 3) blPop(V, p.x, p.y - 235, e[4] < 0 ? 'EARLY' : 'LATE', '#ff7a5c', .8);
    } else if (k === 2) { sh.snd('swoosh'); }
    else if (k === 3) {
      const s = S.atk[e[1]] === BL.HX[0] ? 0 : 1, hx = BL.HX[s];
      V.net[s] = 1; V.rim[s] = e[4] ? 1 : .35; V.flash = e[4] ? .45 : .25; V.flashC = '255,255,255'; V.crowd = 1.5;
      sh.snd(e[4] ? 'dunk' : e[5] ? 'swish' : 'bucket'); sh.snd('cheer');
      blBurst(V, hx, BL.RY + 20, e[4] ? 34 : 18, '#ffe14a', e[4] ? 420 : 300, .9, 500, 4);
      for (let i = 0; i < 30; i++) V.parts.push({ x: rnd(0, BL.W), y: rnd(-30, 10), vx: rnd(-40, 40), vy: rnd(120, 260), life: 2, l0: 2, c: pick(['#ffd23f', '#ff5d73', '#4cc9f0', '#7ae582', '#fff']), s: rnd(3, 5), g: 0, sq: 1 });
      blPop(V, BL.W / 2, 175, e[4] ? 'SLAM DUNK!' : e[2] === 3 ? 'THREE POINTER!' : e[5] ? 'SWISH!' : 'BUCKET!', e[4] ? '#ff7a1a' : e[2] === 3 ? '#4cc9f0' : '#ffe14a', 1.5, 1);
    }
    else if (k === 4) { const p = P(e[1]); sh.snd('block'); V.flash = .2; V.flashC = '255,255,255'; blBurst(V, b.x, b.y, 16, '#fff', 300, .4, 200, 4); blPop(V, p.x, p.y - 230, 'BLOCKED!', '#ff5d73', 1.3, 1); S.shake = Math.max(S.shake, .25); }
    else if (k === 5) sh.snd('pass');
    else if (k === 6) { const p = P(e[1]); sh.snd('squeak'); blPop(V, p.x, p.y - 235, 'CROSSOVER!', '#4cc9f0', .9); blBurst(V, p.x, BL.GY, 8, 'rgba(255,255,255,.7)', 120, .4, 0, 3); }
    else if (k === 7) { const p = P(e[1]); sh.snd('squeak'); blBurst(V, p.x, BL.GY, 5, 'rgba(255,255,255,.6)', 100, .35, 0, 3); }
    else if (k === 8) sh.snd('swipe');
    else if (k === 9) { const p = P(e[1]); sh.snd('steal'); blPop(V, p.x, p.y - 235, 'STOLEN!', '#ffd23f', 1.1, 1); blBurst(V, p.x, p.y - 80, 10, '#ffd23f', 220, .4, 0, 3.5); }
    else if (k === 10) sh.snd('whistle');
    else if (k === 11) { sh.snd('buzzer'); const hu = sh.get().seats[sh.get().me]; sh.snd(e[1] === (sh.get().me & 1) ? 'win' : 'lose'); }
    else if (k === 12) { blPop(V, BL.W / 2, 200, e[1] > 4 ? 'OVERTIME' : 'QUARTER ' + e[1], '#fff', 1.5, 1); sh.snd('whistle'); }
    else if (k === 14) {
      const p = P(e[1]); if (e[2]) { const ch = BL_CH[p.ch]; sh.snd('sp_' + ch.sp); V.flash = .35; V.flashC = BL_SPCOL[ch.sp]; V.shout[e[1]] = 1.2; blBurst(V, p.x, p.y - 90, 26, 'rgb(' + BL_SPCOL[ch.sp] + ')', 380, .7, 0, 5); blPop(V, BL.W / 2, 175, ch.spName.toUpperCase() + '!', 'rgb(' + BL_SPCOL[ch.sp] + ')', 1.4, 1); }
    }
    else if (k === 15) sh.snd('jump');
    else if (k === 16) { const p = P(e[1]); sh.snd('land'); blBurst(V, p.x, BL.GY, 4, 'rgba(255,255,255,.55)', 90, .35, 0, 3); }
    else if (k === 17) { sh.snd('buzzer'); blPop(V, BL.W / 2, 200, 'SHOT CLOCK!', '#ff5d73', 1.4, 1); }
    else if (k === 18) { sh.snd('buzzer'); blPop(V, BL.W / 2, 200, e[1] > 4 ? 'FINAL' : 'END OF Q' + e[1], '#fff', 2, 1); }
    else if (k === 19) sh.snd('bounce', e[1]);
    else if (k === 20) sh.snd('board', e[1]);
    else if (k === 21) { sh.snd('rim', e[1]); const s = b.x < 500 ? 0 : 1; V.rim[s] = Math.max(V.rim[s], .6); }
    else if (k === 22) { const p = P(e[1]); sh.snd('steal'); blPop(V, p.x, p.y - 235, 'PICKED OFF!', '#ffd23f', 1.1, 1); }
    else if (k === 23) sh.snd('catch');
  }
  function blVisStep(V, S, dt, sh) {
    const b = S.ball;
    if (sh.get().role === 'guest') S.tt += dt;
    V.tt += dt; V.hint += dt;
    V.crowd = Math.max(0, V.crowd - dt * .6);
    if (V.flash > 0) V.flash -= dt;
    for (let s = 0; s < 2; s++) { V.net[s] = Math.max(0, V.net[s] - dt * .9); V.rim[s] = Math.max(0, V.rim[s] - dt * 2.2); }
    S.pl.forEach((p, i) => {
      V.walk[i] += Math.abs(p.vx) * dt * .04;
      V.bt[i] -= dt; if (V.bt[i] < 0) { V.blink[i] = 1; if (V.bt[i] < -.12) { V.blink[i] = 0; V.bt[i] = rnd(1.5, 4); } }
      if (V.follow[i] > 0) V.follow[i] -= dt;
      if (V.shout[i] > 0) V.shout[i] -= dt;
    });
    if (b.h >= 0 && S.pl[b.h] && !S.pl[b.h].sh && S.pl[b.h].dk < 0) {
      const k = Math.floor((b.ph - Math.PI / 2) / Math.PI);
      if (k > V.dk && S.phase !== 'score') sh.snd('dribble');
      V.dk = k;
    } else V.dk = -1;
    if (b.glow > 0) { V.trail.push([b.x, b.y]); if (V.trail.length > 12) V.trail.shift(); blBurst(V, b.x, b.y, 1, 'rgb(255,' + (100 + Math.random() * 120 | 0) + ',30)', 60, .45, -140, 5); }
    else if (V.trail.length) V.trail.shift();
    for (let i = V.parts.length - 1; i >= 0; i--) { const p = V.parts[i]; p.life -= dt; if (p.life <= 0) { V.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.y > BL.GY + 8 && p.g > 0) { p.y = BL.GY + 8; p.vy *= -.3; } }
    for (let i = V.pops.length - 1; i >= 0; i--) { V.pops[i].t -= dt; if (V.pops[i].t <= 0) V.pops.splice(i, 1); }
    if (S.phase !== V.lastPhase) { if (S.phase === 'ready') V.trail.length = 0; V.lastPhase = S.phase; }
  }

  function blRender(c, S, V, sh) {
    const al = sh.alpha == null ? 1 : sh.alpha, W = BL.W, H = BL.H;
    c.save();
    if (S.shake > 0) c.translate(rnd(-1, 1) * S.shake * 12, rnd(-1, 1) * S.shake * 8);
    c.drawImage(blBg(sh, S.cfg.court || 0), 0, 0, W, H);
    if (V.crowd > .05) { c.fillStyle = `rgba(255,255,255,${Math.min(.12, V.crowd * .08)})`; c.fillRect(0, 90, W, 320); }
    blHoop(c, 0, V, 0); blHoop(c, 1, V, 0);
    const order = S.pl.map((_, i) => i).sort((a, b2) => (S.pl[a].dk >= 0 ? 1 : 0) - (S.pl[b2].dk >= 0 ? 1 : 0));
    for (const i of order) blDrawPlayer(c, S, V, i, al, sh);
    blDrawBall(c, S, V, al);
    blHoop(c, 0, V, 1); blHoop(c, 1, V, 1);
    for (const p of V.parts) {
      const a = clamp(p.life / (p.l0 * .6), 0, 1); c.globalAlpha = a; c.fillStyle = p.c;
      if (p.sq) c.fillRect(p.x, p.y, p.s, p.s * .5); else { c.beginPath(); c.arc(p.x, p.y, p.s * (.4 + a * .6), 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
    c.restore();
    if (V.flash > 0) { c.fillStyle = `rgba(${V.flashC},${Math.min(.45, V.flash)})`; c.fillRect(0, 0, W, H); }
    blHud(c, S, V, sh);
  }

  function blHud(c, S, V, sh) {
    const W = BL.W, cfg = S.cfg, seats = sh.get().seats;
    const tcol = [BL_CH[S.pl[0].ch].kit, BL_CH[S.pl[1].ch].kit], k = clamp(760 / (c.canvas.clientWidth || W), 1, 1.55);
    c.save(); c.translate(W / 2, 0); c.scale(k, k); c.translate(-W / 2, 0);
    c.fillStyle = 'rgba(8,12,28,.82)'; pathRR(c, W / 2 - 150, 8, 300, 62, 14); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2; c.stroke();
    for (let t = 0; t < 2; t++) {
      const left = t === 0, x0 = W / 2 + (left ? -150 : 150);
      c.fillStyle = tcol[t]; pathRR(c, left ? x0 : x0 - 8, 8, 8, 62, 4); c.fill();
      txt(c, String(S.sc[t]), W / 2 + (left ? -100 : 100), 30, 40, '#fff', 'center', 900);
      txt(c, cfg.names[t], W / 2 + (left ? -100 : 100), 58, 12, 'rgba(255,255,255,.8)', 'center', 800);
      if (S.poss === t && S.phase !== 'over') { c.fillStyle = '#ffb347'; c.beginPath(); const px = W / 2 + (left ? -55 : 55); c.arc(px, 18, 5, 0, TAU); c.fill(); }
    }
    const secs = Math.max(0, Math.ceil(S.clock - .001)), ot = S.q > 4;
    txt(c, (ot ? 'OT' : 'Q' + S.q), W / 2, 20, 14, '#ffb347', 'center', 900);
    txt(c, Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'), W / 2, 42, 22, S.clock < 10 ? '#ff6b6b' : '#fff', 'center', 900);
    const sc = Math.max(0, Math.ceil(S.sclock - .001)), warn = sc <= 5 && S.phase === 'play';
    c.fillStyle = warn ? `rgba(220,40,50,${.7 + .3 * Math.sin(S.tt * 14)})` : 'rgba(8,12,28,.82)'; pathRR(c, W / 2 - 24, 72, 48, 24, 8); c.fill();
    txt(c, String(sc), W / 2, 85, 16, '#fff', 'center', 900);
    c.restore();
    const chips = [[], []];
    S.pl.forEach((p, i) => chips[i & 1].push(i));
    chips.forEach((list, t) => {
      c.save(); c.translate(t ? W : 0, 0); c.scale(k, k); c.translate(t ? -W : 0, 0);
      list.forEach((i, k) => {
        const p = S.pl[i], ch = BL_CH[p.ch], left = t === 0, bx = left ? 10 : W - 190, by = 10 + k * 40, full = p.sb >= 100 && p.sp <= 0, nm = seats[i] && seats[i].kind === 'human' ? seats[i].name : ch.name;
        c.fillStyle = 'rgba(8,12,28,.72)'; pathRR(c, bx, by, 180, 34, 10); c.fill();
        c.fillStyle = ch.kit; pathRR(c, left ? bx : bx + 172, by, 8, 34, 4); c.fill();
        txt(c, nm.slice(0, 14), bx + (left ? 16 : 164), by + 11, 13, '#fff', left ? 'left' : 'right', 900);
        const w = 150, x1 = left ? bx + 16 : bx + 14;
        c.fillStyle = 'rgba(0,0,0,.55)'; pathRR(c, x1, by + 21, w, 8, 4); c.fill();
        if (p.sp > 0) { c.fillStyle = `rgb(${BL_SPCOL[ch.sp]})`; pathRR(c, x1, by + 21, Math.max(6, w * p.sp / BL_SPDUR[ch.sp]), 8, 4); c.fill(); }
        else if (p.sb > 2) { c.fillStyle = full ? `rgb(${BL_SPCOL[ch.sp]})` : '#ffb347'; pathRR(c, x1, by + 21, Math.max(6, w * p.sb / 100), 8, 4); c.fill(); }
        c.strokeStyle = full ? `rgba(255,255,255,${.6 + .4 * Math.sin(S.tt * 12)})` : 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; pathRR(c, x1, by + 21, w, 8, 4); c.stroke();
        if (full) txt(c, ch.spName.toUpperCase() + ' READY', x1 + w / 2, by + 25.5, 8, '#101828', 'center', 900);
      });
      c.restore();
    });
    for (const q of V.pops) {
      const a = clamp(q.t * 2, 0, 1), k = q.big ? 1 + Math.max(0, q.t - 1) * .4 : 1;
      c.globalAlpha = a; txt(c, q.tx, q.x, q.y - (1.2 - q.t) * 18, (q.big ? 46 : 22) * k, q.c, 'center', 900, 'rgba(0,0,0,.65)'); c.globalAlpha = 1;
    }
    if (S.phase === 'ready') {
      const n = Math.ceil(S.pt - .5);
      if (S.tt < 3 && S.q === 1 && S.sc[0] + S.sc[1] === 0) txt(c, 'TIP OFF', W / 2, 150, 58, '#fff', 'center', 900, 'rgba(0,0,0,.55)');
      else if (n > 0 && S.pt > .5) txt(c, String(n), W / 2, 150, 66, '#fff', 'center', 900, 'rgba(0,0,0,.55)');
    }
    if (S.phase === 'qend') {
      c.fillStyle = 'rgba(8,12,28,.55)'; c.fillRect(0, 205, W, 100);
      txt(c, S.q > 4 ? 'FINAL' : S.q === 4 ? 'END OF REGULATION' : 'END OF QUARTER ' + S.q, W / 2, 240, 40, '#fff', 'center', 900);
      txt(c, S.sc[0] + '  -  ' + S.sc[1], W / 2, 280, 28, '#ffb347', 'center', 900);
    }
  }

  const blSnd = {
    dribble(sh) { sh.tone('sine', 120, 62, .08, .26); sh.noise('lowpass', 500, 200, 1, .05, .1); },
    bounce(sh, v) { v = clamp(v || .5, .2, 1); sh.tone('sine', 130, 55, .13, .5 * v); sh.noise('lowpass', 600, 200, 1, .06, .15 * v); },
    shoot(sh) { sh.noise('bandpass', 700, 1700, .8, .16, .07); },
    swoosh(sh) { sh.noise('bandpass', 500, 2400, .9, .35, .12); sh.tone('sawtooth', 150, 90, .3, .04); },
    swish(sh) { sh.noise('highpass', 3200, 2400, 1, .28, .14, .02); sh.tone('triangle', 1000, 700, .18, .04); },
    bucket(sh) { sh.noise('highpass', 3000, 2200, 1, .22, .1, .02); sh.tone('triangle', 800, 600, .15, .04); },
    dunk(sh) { sh.tone('sine', 100, 40, .55, .6); sh.noise('lowpass', 1200, 120, 1, .5, .45); sh.tone('triangle', 640, 380, .5, .18, .05); sh.tone('square', 1100, 700, .3, .04, .05); sh.noise('highpass', 3000, 2000, 1, .3, .12, .1); },
    rim(sh, v) { v = clamp(v || .5, .2, 1); sh.tone('triangle', 640, 410, .32, .26 * v); sh.tone('square', 1150, 760, .18, .04 * v); sh.noise('highpass', 3000, 3000, 1, .08, .06 * v); },
    board(sh, v) { v = clamp(v || .5, .2, 1); sh.tone('sine', 190, 120, .13, .42 * v); sh.noise('bandpass', 900, 500, 1, .08, .15 * v); },
    block(sh) { sh.noise('bandpass', 1500, 900, 1, .1, .32); sh.tone('square', 320, 140, .12, .06); },
    pass(sh) { sh.noise('bandpass', 1000, 1400, 1, .09, .08); },
    swipe(sh) { sh.noise('highpass', 2000, 800, .8, .1, .05); },
    steal(sh) { sh.tone('square', 520, 880, .1, .05); sh.tone('square', 880, 1320, .1, .05, .09); },
    catch(sh) { sh.noise('lowpass', 900, 400, 1, .05, .12); },
    squeak(sh) { sh.tone('sawtooth', 1700, 2300, .06, .025); sh.tone('sawtooth', 1900, 1500, .05, .02, .06); },
    jump(sh) { sh.tone('sine', 260, 440, .07, .035); },
    land(sh) { sh.noise('lowpass', 400, 150, 1, .06, .07); },
    sp_turbo(sh) { sh.noise('bandpass', 400, 3000, 1.5, .5, .25); sh.tone('sawtooth', 120, 600, .45, .08); },
    sp_fire(sh) { sh.noise('bandpass', 400, 1800, 1.2, .55, .3); sh.tone('sawtooth', 120, 400, .5, .09); },
    sp_giant(sh) { sh.tone('sine', 90, 40, .9, .5); sh.noise('lowpass', 400, 80, 1, .8, .35); },
    sp_lock(sh) { sh.tone('square', 220, 220, .3, .06); sh.tone('square', 330, 330, .3, .05, .12); sh.noise('highpass', 4000, 3000, 1, .2, .08); },
    sp_freeze(sh) { for (let i = 0; i < 6; i++) sh.tone('triangle', 2600 - i * 220, 1800 - i * 180, .22, .06, i * .035); sh.noise('highpass', 5000, 3000, 1, .3, .12); },
    sp_phase(sh) { sh.tone('sine', 500, 300, .9, .06); sh.tone('sine', 505, 310, .9, .06, .02); sh.noise('bandpass', 1200, 400, 3, .8, .09); },
    win(sh) { [523, 659, 784, 1047, 1319].forEach((f, i) => { sh.tone('square', f, f, .18, .045, i * .11); sh.tone('triangle', f / 2, f / 2, .22, .08, i * .11); }); }
  };

  const BL_PH = ['ready', 'play', 'score', 'qend', 'over'];
  const BL_PAD = [{ s: 'l', b: 1, t: '◀', c: 'mv' }, { s: 'l', b: 2, t: '▶', c: 'mv' }, { s: 'r', b: 8, t: 'SHOOT', c: 'big' }, { s: 'r', b: 4, t: 'JUMP', c: 'big' }, { s: 'r', b: 16, t: 'DASH', c: '' }, { s: 'r', b: 32, t: 'SPECIAL', c: 'gold' }, { s: 'r', b: 64, t: 'PASS', c: '' }];
  const blDots = v => { const n = Math.max(1, Math.min(5, Math.round((v - .75) * 11))); return '<i>' + '●'.repeat(n) + '<u>' + '●'.repeat(5 - n) + '</u></i>'; };
  const blOthers = (n, used) => { const out = [], pool = hsShuffle(BL_CH.map((_, i) => i).filter(i => !used.includes(i))); while (out.length < n) out.push(pool.pop()); return out; };

  function blPlan(sh, mode, lvl, extra) {
    const o = sh.opt, two = mode === 'v2', n = two ? 4 : 2, me = o.char;
    const rest = blOthers(n - 1, [me]);
    const chars = two ? [me, rest[0], rest[1], rest[2]] : [me, rest[0]];
    const seats = [{ kind: 'human', name: 'You', local: true }, { kind: 'cpu', name: BL_CH[chars[1]].name, lvl }];
    if (two) seats.push({ kind: 'cpu', name: BL_CH[chars[2]].name, lvl }, { kind: 'cpu', name: BL_CH[chars[3]].name, lvl });
    const names = two ? ['You & ' + BL_CH[chars[2]].name, BL_CH[chars[1]].name + ' & ' + BL_CH[chars[3]].name] : ['You', BL_CH[chars[1]].name];
    return { cfg: { n, chars, qlen: o.qlen, court: (extra && extra.court != null) ? extra.court : o.court, names, humanTeam: 0, lvl }, seats, meta: Object.assign({ mode, lvl }, extra || {}) };
  }
  const blLadderPlan = (sh, run) => blPlan(sh, 'ladder', [0, 1, 2, 3][Math.min(3, run.idx)], { run, court: (sh.opt.court + run.idx) % BL_COURTS.length });
  const blNewLadder = sh => blLadderPlan(sh, { idx: 0, pts: 0, cont: 0 });

  function blOver(sh, S, plan, seats, me) {
    const m = plan.meta || {}, myT = me & 1, won = S.win === myT, sc = S.sc, online = plan.online, diff = sc[myT] - sc[1 - myT];
    const line = `<p class="hs-op">${esc(S.cfg.names[0])} ${sc[0]} : ${sc[1]} ${esc(S.cfg.names[1])}${S.q > 4 ? ' (OT)' : ''}</p>`;
    const th = 'style="padding:0 .9em;opacity:.65;font-weight:700"', td = 'style="padding:0 .9em;font-weight:800"';
    const cols = S.q > 4 ? 5 : 4;
    const qrow = t => `<tr><td style="text-align:left;padding:0 .9em 0 0;font-weight:800">${esc(S.cfg.names[t])}</td>${S.qs[t].slice(0, cols).map(v => `<td ${td}>${v}</td>`).join('')}<td ${td}><b style="color:var(--ac)">${sc[t]}</b></td></tr>`;
    const prow = (p, i) => { const nm = seats[i] && seats[i].kind === 'human' ? seats[i].name : BL_CH[p.ch].name; return `<tr><td style="text-align:left;padding:0 .9em 0 0;font-weight:800;color:${i & 1 ? '#ffd0d0' : '#d0e6ff'}">${esc(String(nm).slice(0, 14))}</td><td ${td}>${p.pts}</td><td ${td}>${p.stl}</td><td ${td}>${p.blk}</td></tr>`; };
    const box = `<div style="display:flex;gap:2.4cqw;justify-content:center;flex-wrap:wrap;margin:.6cqw 0 1.2cqw;font-size:clamp(9px,1.7cqw,13px)"><table style="border-collapse:collapse;text-align:center"><tr><td></td>${Array.from({ length: cols }, (_, i) => `<td ${th}>${i < 4 ? 'Q' + (i + 1) : 'OT'}</td>`).join('')}<td ${th}>T</td></tr>${qrow(0)}${qrow(1)}</table><table style="border-collapse:collapse;text-align:center"><tr><td></td><td ${th}>PTS</td><td ${th}>STL</td><td ${th}>BLK</td></tr>${S.pl.map(prow).join('')}</table></div>`;
    const head = t => `<div class="hs-oc"><h3 class="hs-oh">${t}</h3>${line}${box}`;
    if (online) return head(won ? 'You win!' : esc(S.cfg.names[S.win]) + ' win') + `<div class="hs-ob">${sh.endButtons()}</div></div>`;
    if (m.mode === 'ladder') {
      const run = m.run;
      if (won) {
        const gain = 100 * (run.idx + 1) + diff * 10;
        run.pts += gain; run.won = 1; sh.snd('win');
        if (run.idx >= 3) {
          const total = Math.max(0, run.pts - run.cont * 120);
          sh.api.submit(total);
          return head('League champion!') + `<p class="hs-op">You beat all four levels.</p>${sh.stats([['Score', total], ['Continues', run.cont]])}<div class="hs-ob">${sh.btn('rematch', 'New run')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
        }
        return head('Victory!') + `<p class="hs-op">+${gain} points. Next: ${BL_LV[run.idx + 1].n} (${run.idx + 2} of 4).</p><div class="hs-ob">${sh.btn('rematch', 'Next game')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
      }
      run.won = 0; run.cont++;
      return head('Defeated') + `<p class="hs-op">Continue costs 120 points off your final score.</p><div class="hs-ob">${sh.btn('rematch', 'Continue')}${sh.btn('menu', 'Quit', 'alt')}</div></div>`;
    }
    if (won) sh.api.submit(Math.max(1, (m.lvl + 1) * 100 + diff * 8 + (S.n > 2 ? 40 : 0)));
    return head(won ? 'You win!' : 'You lose') + `<div class="hs-ob">${sh.endButtons()}</div></div>`;
  }

  function blMenu(sh) {
    const o = sh.opt, ch = BL_CH[o.char];
    return `<div class="hs-top"><div><h2 class="hs-logo">BASKETBALL <b>LEGENDS</b></h2><p class="hs-tag">Time your release, break ankles, hit the special when the bar fills. 1v1 or 2v2.</p></div></div>
<div class="hs-modes">
<button class="hs-mode" data-a="v1"><b>Quick game 1v1</b><span>One game against a CPU player at your chosen level.</span></button>
<button class="hs-mode" data-a="v2"><b>2v2 with a partner</b><span>You and a CPU partner against two CPU players. Pass with Q.</span></button>
<button class="hs-mode" data-a="ladder"><b>League ladder</b><span>Rookie, Pro, All-Star, Legend: win four games in a row.</span></button>
<button class="hs-mode" data-a="online"><b>Play online</b><span>1v1 or 2v2 with friends. Bots can fill empty seats.</span></button>
</div>
<p class="hs-sec" style="margin-top:8px">Choose your player</p>
<div class="hs-chars">${BL_CH.map((c, i) => `<button type="button" class="hs-char${i === o.char ? ' on' : ''}" data-opt="char" data-val="${i}"><canvas data-c="${i}" width="124" height="124"></canvas>${c.name}<small>${c.spName}</small></button>`).join('')}</div>
<div class="hs-info"><b>${ch.name}</b> · ${ch.spName}: ${ch.spText}<div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap;font-size:12px"><span>Speed ${blDots(ch.spd)}</span><span>Shooting ${blDots(ch.sht)}</span><span>Defense ${blDots(ch.def)}</span><span>Dunk ${blDots(ch.dnk)}</span></div></div>
<style>.gm-basketball-legends .hs-info i{font-style:normal;letter-spacing:1px;color:var(--ac)}.gm-basketball-legends .hs-info u{text-decoration:none;opacity:.25;color:#fff}</style>
${sh.orow('CPU level', sh.chips('cpu', BL_LV.map((l, i) => [i, l.n])))}
${sh.orow('Quarter length', sh.chips('qlen', [[30, '30 s'], [45, '45 s'], [60, '60 s']]))}
${sh.orow('Court', sh.chips('court', BL_COURTS.map((s, i) => [i, s.name])))}
<p class="hs-help"><kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd> move, <kbd>↑</kbd> <kbd>W</kbd> or <kbd>Space</kbd> jump. Hold <kbd>X</kbd> to shoot and release in the green zone of the meter (or <kbd>X</kbd> near the hoop to dunk). With the ball <kbd>Z</kbd> dashes past a defender; without it, steals. <kbd>C</kbd> special when the bar is full, <kbd>Q</kbd> pass in 2v2. Controller: A jump, X shoot, Y dash, B special. On touch screens use the buttons.</p>`;
  }

  const BL_G = {
    id: 'basketball-legends', accent: '#ff8a1f', W: BL.W, H: BL.H, hz: 120, snapMs: 33, delay: 100,
    defaults: { char: 0, cpu: 1, qlen: 45, court: 0 },
    keymap: { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4, KeyX: 8, KeyK: 8, KeyJ: 8, KeyZ: 16, KeyL: 16, KeyC: 32, KeyQ: 64, KeyE: 64 },
    pad: BL_PAD, sounds: blSnd, sndGap: { dribble: 70, bounce: 70, rim: 60, board: 60, squeak: 90, jump: 80, land: 90, pass: 80, swipe: 80, catch: 80, shoot: 100 },
    room: () => ({ title: 'Basketball Legends', sizes: [2, 4], defaultSize: 2, min: 2, max: 4, bots: true }),
    hello: sh => ({ c: sh.opt.char }),
    newSim: (cfg) => blNew(cfg), step: blStep, ai: blAI, makeVis: blVis, vis: blVisStep, event: blEvent, render: blRender,
    pack(S) {
      const b = S.ball, R = Math.round;
      const d = [BL_PH.indexOf(S.phase), S.sc[0], S.sc[1], S.q, R(S.clock * 10), R(S.sclock * 10), R(S.pt * 100), S.over, S.win, S.poss, S.atk[0], R(S.freeze[0] * 10), R(S.freeze[1] * 10), R(S.shake * 100), S.scoreTeam, S.n];
      for (let t = 0; t < 2; t++) for (let q = 0; q < 5; q++) d.push(S.qs[t][q]);
      d.push(R(b.vx), R(b.vy), b.h, R(b.ph * 100), b.shot, R(b.glow * 100), b.dunk, R(b.rot * 100), b.pts);
      const a = [b.x, b.y];
      for (const p of S.pl) {
        a.push(p.x, p.y);
        d.push(R(p.vx), R(p.vy), p.face, p.sh, R(p.st * 1000), p.dk < 0 ? -1 : R(p.dk * 1000), R(p.cr * 100), R(p.stm * 100), R(p.stc * 100), R(p.sp * 100), R(p.sb), R(p.fz * 100), p.pts, p.stl, p.blk);
      }
      return { a, d };
    },
    unpack(S, a, d) {
      const b = S.ball; let o = 0;
      S.phase = BL_PH[d[o++]] || 'play'; S.sc = [d[o++], d[o++]]; S.q = d[o++]; S.clock = d[o++] / 10; S.sclock = d[o++] / 10; S.pt = d[o++] / 100; S.over = d[o++]; S.win = d[o++]; S.poss = d[o++];
      const a0 = d[o++]; S.atk = [a0, a0 === BL.HX[0] ? BL.HX[1] : BL.HX[0]];
      S.freeze = [d[o++] / 10, d[o++] / 10]; S.shake = d[o++] / 100; S.scoreTeam = d[o++]; o++;
      for (let t = 0; t < 2; t++) for (let q = 0; q < 5; q++) S.qs[t][q] = d[o++];
      b.vx = d[o++]; b.vy = d[o++]; b.h = d[o++]; b.ph = d[o++] / 100; b.shot = d[o++]; b.glow = d[o++] / 100; b.dunk = d[o++]; b.rot = d[o++] / 100; b.pts = d[o++];
      b.px = b.x = a[0]; b.py = b.y = a[1];
      S.pl.forEach((p, i) => {
        p.px = p.x = a[2 + i * 2]; p.py = p.y = a[3 + i * 2];
        p.vx = d[o++]; p.vy = d[o++]; p.face = d[o++]; p.sh = d[o++]; p.st = d[o++] / 1000; const dk = d[o++]; p.dk = dk < 0 ? -1 : dk / 1000; p.dkd = 1; p.cr = d[o++] / 100; p.stm = d[o++] / 100; p.stc = d[o++] / 100; p.sp = d[o++] / 100; p.sb = d[o++]; p.fz = d[o++] / 100; p.pts = d[o++]; p.stl = d[o++]; p.blk = d[o++];
      });
    },
    result: S => S.over,
    scoreText: S => S.sc[0] + ' : ' + S.sc[1],
    resumeInfo: S => `Saved game: ${S.sc[0]} : ${S.sc[1]}, ${S.q > 4 ? 'overtime' : 'quarter ' + S.q}.`,
    onlinePlan(sh, r) {
      const n = (r.bots ? r.size : r.players.length) > 2 ? 4 : 2;
      const used = [sh.opt.char], chars = [sh.opt.char];
      for (let i = 1; i < n; i++) {
        const p = r.players[i];
        let c = p && sh.picks[p.id] && typeof sh.picks[p.id].c === 'number' ? sh.picks[p.id].c : -1;
        if (c < 0 || c >= BL_CH.length || used.includes(c)) c = blOthers(1, used)[0];
        used.push(c); chars.push(c);
      }
      const seats = [];
      for (let i = 0; i < n; i++) { const p = r.players[i]; seats.push(p ? { kind: 'human', name: p.name, id: p.id } : { kind: 'cpu', name: BL_CH[chars[i]].name + ' (bot)', lvl: sh.opt.cpu }); }
      const tn = t => n === 2 ? seats[t].name : seats[t].name + ' & ' + seats[t + 2].name;
      return { cfg: { n, chars, qlen: sh.opt.qlen, court: sh.opt.court, names: [tn(0), tn(1)], humanTeam: null, lvl: sh.opt.cpu }, seats, meta: { mode: 'online' } };
    },
    rematchPlan(sh, plan, S) {
      const m = plan.meta || {};
      if (m.mode === 'ladder') {
        const run = m.run;
        if (run.won) { if (run.idx >= 3) return blNewLadder(sh); run.idx++; run.won = 0; }
        return blLadderPlan(sh, run);
      }
      if (m.mode === 'v1' || m.mode === 'v2') return blPlan(sh, m.mode, sh.opt.cpu);
      return Object.assign({}, plan, { seats: plan.seats.map(s => Object.assign({}, s)) });
    },
    begin(sh, S, V, resumed) { if (resumed) { S.phase = 'ready'; S.pt = 1.6; } },
    overHtml: blOver,
    menu: blMenu,
    menuDone(sh, el) { el.querySelectorAll('canvas[data-c]').forEach(cv => drawCharIcon(cv, BL_CH[+cv.dataset.c])); },
    act(sh, a) {
      if (a === 'v1') sh.begin(blPlan(sh, 'v1', sh.opt.cpu));
      else if (a === 'v2') sh.begin(blPlan(sh, 'v2', sh.opt.cpu));
      else if (a === 'ladder') sh.begin(blNewLadder(sh));
    },
    reg: {
      title: 'Basketball Legends', tint: '#ff8a1f',
      blurb: 'Big-headed street ballers: timing-meter shots, dunks, blocks, steals and crossover dashes. 1v1, 2v2, specials, four courts and online play.',
      help: '<kbd>←</kbd> <kbd>→</kbd> move · <kbd>↑</kbd>/<kbd>Space</kbd> jump · hold <kbd>X</kbd> shoot, release in the green · <kbd>Z</kbd> dash / steal · <kbd>C</kbd> special · <kbd>Q</kbd> pass · touch buttons · gamepad',
      width: 960, format: v => v + ' pts', better: 'high',
      icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="38" r="14"/><path d="M18 38h28M32 24v28M22 28q10 10 0 20M42 28q-10 10 0 20"/><path d="M14 10h36M20 10v8M44 10v8"/></svg>'
    }
  };
  register(BL_G);
})();
