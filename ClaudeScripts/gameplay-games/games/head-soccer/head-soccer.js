
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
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

  function simCopy(o) {
    if (o === null || typeof o !== 'object') return o;
    if (Array.isArray(o)) { const a = new Array(o.length); for (let k = 0; k < o.length; k++) a[k] = simCopy(o[k]); return a; }
    const r = {};
    for (const k in o) r[k] = k === 'cfg' ? o[k] : simCopy(o[k]);
    return r;
  }
  const simMute = () => {};
  function simBelief(step, S, i, mem, lag, dtp, sub, key, oppMask) {
    const H = mem.hist || (mem.hist = []);
    H.push({ S: simCopy(S), m: 0 });
    while (H.length > lag + 1) H.shift();
    const B = simCopy(H[0].S), n = B[key].length, inp = new Array(n).fill(0);
    for (let j = 0; j < n; j++) if (j !== i) inp[j] = oppMask(B, j);
    for (let k = 0; k < H.length - 1; k++) { inp[i] = H[k].m; for (let q = 0; q < sub; q++) step(B, inp, dtp, simMute); }
    B[key][i] = simCopy(S[key][i]);
    return B;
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

  const rrect = (c, x, y, w, h, r) => pathRR(c, x, y, w, h, Math.min(r, w / 2, h / 2));
  const crowdSeed = n => { let s = n * 7919 + 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  function drawCharIcon(cv, d, face) {
    const c = cv.getContext('2d'), s = cv.width;
    c.clearRect(0, 0, s, s);
    drawHead(c, d, s * .5, s * .52, s * .36, 1, { mood: 2 });
  }

  const HS = { W: 960, H: 540, GY: 470, GW: 104, CY: 306, CR: 8, BR: 21, HR: 34, HO: 60, KT: .34, GP: 2400, GB: 1650 };
  const HS_CH = [
    { id: 'blaze', name: 'Blaze', sk: '#e8a46c', hair: '#ff5a1f', hair2: '#ffd23f', style: 'flame', acc: 'band', accC: '#ffffff', kit: '#d92b2b', trim: '#ffd23f', shorts: '#6e1111', shoe: '#1b1b1b', spd: 1.02, jmp: 1, pow: 1.04, head: 1, sp: 'fire', spName: 'Fireball', spText: 'A blazing shot that burns through defenders and knocks them back.', rt: 4 },
    { id: 'frost', name: 'Frost', sk: '#f2d2b6', hair: '#cfeaff', hair2: '#8fc4f2', style: 'spiky', acc: 'goggles', accC: '#2b6ea8', lens: 'rgba(150,230,255,.6)', kit: '#27a9d8', trim: '#ffffff', shorts: '#0f4f73', shoe: '#e8f6ff', spd: .98, jmp: 1.02, pow: 1, head: 1.02, sp: 'ice', spName: 'Ice Shot', spText: 'An icy bolt. Whoever it touches is frozen solid for almost two seconds.', rt: 4 },
    { id: 'gale', name: 'Gale', sk: '#d79b6a', hair: '#34c46b', hair2: '#1c8a49', style: 'swirl', acc: 'none', kit: '#1fb3a3', trim: '#ffffff', shorts: '#0d5a52', shoe: '#ffffff', spd: 1.07, jmp: 1.05, pow: .97, head: .96, sp: 'tornado', spName: 'Tornado Shot', spText: 'The ball spirals up and down in a wild corkscrew that nobody can read.', rt: 3 },
    { id: 'volt', name: 'Volt', sk: '#8a5a3a', hair: '#ffe14a', hair2: '#d2a800', style: 'spiky', acc: 'bolt', kit: '#f2c200', trim: '#161616', shorts: '#161616', shoe: '#ffe14a', spd: 1.06, jmp: 1, pow: 1.02, head: .98, sp: 'volt', spName: 'Thunder Bolt', spText: 'A laser-straight lightning shot that stuns whoever it hits.', rt: 4 },
    { id: 'titan', name: 'Titan', sk: '#c28558', hair: '#2b1b12', hair2: '#4a3020', style: 'bald', acc: 'beard', accC: '#2b1b12', kit: '#7d3bd1', trim: '#ffd23f', shorts: '#3b1a6e', shoe: '#2a2a2a', spd: .92, jmp: .96, pow: 1.14, head: 1.14, sp: 'giant', spName: 'Meteor', spText: 'The ball swells to a giant and bulldozes anything in its way.', rt: 3 },
    { id: 'phantom', name: 'Phantom', sk: '#e6dcd2', hair: '#1a1424', hair2: '#2b2140', style: 'long', acc: 'mask', accC: '#14101c', kit: '#2a2140', trim: '#b46bff', shorts: '#14101c', shoe: '#b46bff', spd: 1.01, jmp: 1.08, pow: 1, head: .97, sp: 'ghost', spName: 'Shadow Shot', spText: 'The ball turns almost invisible mid-flight.', rt: 3 },
    { id: 'magnus', name: 'Magnus', sk: '#f0c8a0', hair: '#c9d1dc', hair2: '#8a95a6', style: 'afro', acc: 'shades', kit: '#2f6bff', trim: '#ffffff', shorts: '#16337a', shoe: '#ffffff', spd: .99, jmp: 1, pow: 1, head: 1.04, sp: 'homing', spName: 'Magnet Shot', spText: 'The ball hunts down the goal on its own.', rt: 4 },
    { id: 'boomer', name: 'Boomer', sk: '#b9774a', hair: '#ff4fa3', hair2: '#1b1b1b', style: 'mohawk', acc: 'goggles', accC: '#222222', lens: 'rgba(255,160,60,.55)', kit: '#ff8a1c', trim: '#161616', shorts: '#2a2a2a', shoe: '#161616', spd: 1, jmp: .98, pow: 1.08, head: 1, sp: 'bomb', spName: 'Bomb Shot', spText: 'A ticking bomb: it explodes on contact and blasts everyone nearby away.', rt: 3 }
  ];
  const HS_LV = [
    { n: 'Rookie', react: .36, spd: .76, dead: 26, err: 70, kick: .55, jump: .45, sp: .15, att: .5, press: 1.1 },
    { n: 'Amateur', react: .26, spd: .86, dead: 18, err: 44, kick: .7, jump: .6, sp: .3, att: .62, press: .8 },
    { n: 'Pro', react: .17, spd: .94, dead: 12, err: 26, kick: .84, jump: .78, sp: .55, att: .74, press: .64 },
    { n: 'Expert', react: .1, spd: 1, dead: 8, err: 14, kick: .94, jump: .9, sp: .8, att: .86, press: .58 },
    { n: 'Legend', react: .05, spd: 1.04, dead: 5, err: 6, kick: 1, jump: 1, sp: 1, att: 1, press: .54 },
    { n: 'Hardest', react: .17, spd: 1, dead: 5, err: 0, kick: 1, jump: 1, sp: 1, att: 1, press: .54 }
  ];
  const HS_ITEMS = [
    { k: 'spd', n: 'Speed', c: '#ffd23f', t: 'S' },
    { k: 'jmp', n: 'Super jump', c: '#7ae582', t: 'J' },
    { k: 'big', n: 'Big head', c: '#ff7ab8', t: 'B' },
    { k: 'frz', n: 'Freeze', c: '#7fd8ff', t: 'F' },
    { k: 'pow', n: 'Power', c: '#ff7a3a', t: 'P' }
  ];
  const HS_FX = { fire: 1, ice: 2, tornado: 3, volt: 4, giant: 5, ghost: 6, homing: 7, bomb: 8 };
  const HS_FXN = [null, 'fire', 'ice', 'tornado', 'volt', 'giant', 'ghost', 'homing', 'bomb'];
  const hsHeadR = p => HS.HR * HS_CH[p.ch].head * (p.bg > 0 ? 1.42 : 1);

  function hsKickAngle(u) {
    const d2r = Math.PI / 180;
    if (u < .2) return (-85 + (-30) * (u / .2)) * d2r;
    if (u < .5) { const k = (u - .2) / .3; return (-115 + 175 * (k * k * (3 - 2 * k))) * d2r; }
    if (u < .72) return 60 * d2r;
    return (60 - 145 * ((u - .72) / .28)) * d2r;
  }
  function hsFoot(p) {
    const hx = p.x, hy = p.y - 22, L = 36 + (p.kt >= 0 ? 6 : 0);
    const f = p.face;
    if (p.kt < 0) return { x: p.x + f * 4, y: p.y - 12 };
    const a = hsKickAngle(p.kt / HS.KT);
    return { x: hx + Math.cos(a) * L * f, y: Math.min(HS.GY - 13, hy - Math.sin(a) * L) };
  }

  function hsReset(S, kick) {
    const W = HS.W;
    S.pl.forEach((p, i) => { p.x = p.px = i & 1 ? W - 300 : 300; p.y = p.py = HS.GY; p.vx = p.vy = 0; p.kt = -1; p.cd = 0; p.fr = 0; p.st = 0; p.bl = 0; });
    const b = S.ball;
    b.x = b.px = W / 2; b.y = b.py = 170; b.vx = b.vy = 0; b.fx = 0; b.ft = 0; b.r = HS.BR; b.own = -1; b.tt = 0; b.rot = 0;
    S.items.length = 0;
    S.phase = 'ready'; S.pt = kick ? 1.25 : 1.9;
  }
  function hsNew(cfg) {
    const S = { cfg, n: 2, pl: [], ball: { x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, fx: 0, ft: 0, r: HS.BR, own: -1, tt: 0, rot: 0, last: -1 }, sc: [0, 0], clock: cfg.time, phase: 'ready', pt: 1.9, over: 0, win: -1, items: [], ni: 6, tt: 0, sd: 0, last: -1, shake: 0, lastTouch: -1, itemId: 1 };
    for (let i = 0; i < 2; i++) S.pl.push({ ch: cfg.chars[i], x: 0, y: HS.GY, px: 0, py: HS.GY, vx: 0, vy: 0, face: i ? -1 : 1, kt: -1, kp: 0, cd: 0, g: 0, fr: 0, sp: 0, jb: 0, bg: 0, st: 0, bl: 0, tch: 0, pm: 0, fpx: 0, fpy: 0, ground: 1, pw: 0 });
    hsReset(S, false);
    return S;
  }

  function hsCircle(S, b, cx, cy, cr, cvx, cvy, e, minOut, boost, who, emit, kind) {
    const dx = b.x - cx, dy = b.y - cy, rr = b.r + cr, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return 0;
    let d = Math.sqrt(d2) || .001, nx = dx / d, ny = dy / d;
    if (d < .001) { nx = 0; ny = -1; }
    b.x = cx + nx * rr; b.y = cy + ny * rr;
    const rvx = b.vx - cvx, rvy = b.vy - cvy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp < minOut) { const k = minOut / (sp || 1); if (sp < 1) { b.vx = nx * minOut; b.vy = ny * minOut; } else { b.vx *= k; b.vy *= k; } }
      b.vx += nx * boost; b.vy += ny * boost;
    }
    return 1;
  }

  function hsFxHit(S, b, p, pi, emit) {
    if (!b.fx || b.own === (pi & 1)) return;
    const k = HS_FXN[b.fx];
    if (k === 'fire') { p.vx = (b.vx >= 0 ? 1 : -1) * 620; p.vy = -380; p.st = .6; p.bl = 1.2; emit([13, pi]); }
    else if (k === 'ice') { p.fr = 1.8; p.vx = 0; emit([10, pi]); b.fx = 0; b.ft = 0; }
    else if (k === 'volt') { p.st = .8; p.vx = 0; emit([13, pi]); b.fx = 0; b.ft = 0; }
    else if (k === 'giant') { p.vx = (b.vx >= 0 ? 1 : -1) * 780; p.vy = -520; p.st = .7; emit([13, pi]); }
    else if (k === 'bomb') hsBoom(S, b, emit);
  }
  function hsBoom(S, b, emit) {
    emit([12, b.x, b.y]);
    S.pl.forEach((p, i) => {
      const cx = p.x, cy = p.y - 48, dx = cx - b.x, dy = cy - b.y, d = Math.hypot(dx, dy);
      if (d < 210 && (i & 1) !== b.own) { const k = 1 - d / 260, n = d || 1; p.vx = dx / n * 1050 * k + (dx >= 0 ? 160 : -160); p.vy = Math.min(-420, dy / n * 900 * k - 380); p.st = .9; emit([13, i]); }
    });
    b.fx = 0; b.ft = 0; b.vx *= .3; b.vy = -420; S.shake = .45;
  }

  function hsLaunch(S, p, pi, b, nx, ny, emit) {
    const ch = HS_CH[p.ch], t = pi & 1, gx = t ? 40 : HS.W - 40, gy = HS.GY - 80;
    let dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    let ax = dx * .8 + nx * .35, ay = dy * .8 + ny * .35, al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
    if (ay > .15) ay = .15;
    al = Math.hypot(ax, ay); ax /= al; ay /= al;
    const sp = 1040 * ch.pow;
    b.vx = ax * sp; b.vy = ay * sp;
    b.fx = HS_FX[ch.sp]; b.own = t; b.last = t;
    const k = ch.sp;
    b.ft = k === 'fire' ? 3 : k === 'ice' ? 2.6 : k === 'tornado' ? 1.5 : k === 'volt' ? .8 : k === 'giant' ? 2.8 : k === 'ghost' ? 1 : k === 'homing' ? 1.7 : 3.2;
    if (k === 'volt') { b.vx = (t ? -1 : 1) * 1500 * Math.min(1.05, ch.pow); b.vy = ay * 420 - 40; }
    if (k === 'giant') { b.vx *= .82; b.vy *= .82; }
    if (k === 'bomb') { b.vx *= .88; b.vy = Math.min(b.vy, -260); }
    b.tt = 0;
    emit([2, p.ch, t]);
  }

  function hsTouch(p, add) { if (p.tch <= 0) { p.g = Math.min(100, p.g + add); p.tch = .18; } }

  function hsStep(S, inp, dt, emit) {
    if (S.over) return;
    S.tt += dt;
    if (S.shake > 0) S.shake -= dt;
    const W = HS.W, GY = HS.GY, b = S.ball;
    if (S.phase === 'ready') {
      S.pt -= dt;
      S.pl.forEach(p => { p.px = p.x; p.py = p.y; });
      b.px = b.x; b.py = b.y;
      if (S.pt <= 0) { S.phase = S.sd ? 'sd' : 'play'; emit([5]); }
      return;
    }
    if (S.phase === 'over') return;
    if (S.phase === 'goal') {
      S.pt -= dt;
      b.px = b.x; b.py = b.y;
      b.vy += HS.GB * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > GY - b.r) { b.y = GY - b.r; b.vy *= -.35; b.vx *= .8; }
      if (b.x < b.r) { b.x = b.r; b.vx *= -.2; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx *= -.2; }
      S.pl.forEach(p => { p.px = p.x; p.py = p.y; p.vx *= .9; });
      if (S.pt <= 0) {
        if (S.endAfter) { S.over = 1; S.phase = 'over'; emit([4, S.win]); return; }
        hsReset(S, true);
      }
      return;
    }
    b.px = b.x; b.py = b.y;
    if (S.cfg.time > 0 && S.phase === 'play') {
      S.clock -= dt;
      if (S.clock <= 0) {
        S.clock = 0;
        if (S.sc[0] !== S.sc[1]) { S.over = 1; S.phase = 'over'; S.win = S.sc[0] > S.sc[1] ? 0 : 1; emit([14]); emit([4, S.win]); return; }
        S.sd = 1; S.phase = 'sd'; emit([15]);
      }
    }
    for (let i = 0; i < 2; i++) {
      const p = S.pl[i], ch = HS_CH[p.ch], m = inp[i] | 0;
      p.px = p.x; p.py = p.y;
      const pf = p.fr > 0 || p.st > 0;
      if (p.fr > 0) p.fr -= dt;
      if (p.st > 0) p.st -= dt;
      if (p.sp > 0) p.sp -= dt;
      if (p.jb > 0) p.jb -= dt;
      if (p.bg > 0) p.bg -= dt;
      if (p.bl > 0) p.bl -= dt;
      if (p.tch > 0) p.tch -= dt;
      if (p.cd > 0) p.cd -= dt;
      const spd = 285 * ch.spd * (p.sp > 0 ? 1.42 : 1), jv = 800 * ch.jmp * (p.jb > 0 ? 1.3 : 1) - (p.bg > 0 ? 40 : 0);
      const ground = p.y >= GY - .5;
      if (p.fr > 0) { p.vx *= .85; }
      else {
        const l = m & 1, r = m & 2, tv = l && r ? 0 : l ? -spd : r ? spd : 0, slow = p.bl > 0 ? .7 : 1;
        if (p.st > 0) { p.vx *= .97; }
        else {
          const ac = ground ? 4600 : 2400;
          const tt = tv * slow;
          p.vx += clamp(tt - p.vx, -ac * dt, ac * dt);
        }
        if ((m & 4) && ground && p.st <= 0) { p.vy = -jv; emit([6, i]); }
        if ((m & 8) && p.kt < 0 && p.cd <= 0 && p.st <= 0) { p.kt = 0; p.kp = 0; emit([16, i]); }
        else if ((m & 16) && !(p.pm & 16) && p.kt < 0 && p.cd <= 0 && p.st <= 0) {
          if (p.g >= 100) { p.kt = 0; p.kp = 1; emit([16, i]); } else emit([17, i]);
        }
      }
      p.pm = m;
      if (p.kt >= 0) { p.kt += dt; if (p.kt >= HS.KT) { p.kt = -1; p.cd = p.kp ? .25 : .1; p.kp = 0; } }
      p.vy += HS.GP * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const hr = hsHeadR(p);
      p.x = clamp(p.x, hr + 4, W - hr - 4);
      if (p.y >= GY) { p.y = GY; if (p.vy > 200) emit([7, i]); p.vy = 0; }
      p.ground = p.y >= GY - .5 ? 1 : 0;
    }
    const p0 = S.pl[0], p1 = S.pl[1];
    {
      const r0 = hsHeadR(p0), r1 = hsHeadR(p1), c0y = p0.y - HS.HO, c1y = p1.y - HS.HO;
      const dx = p1.x - p0.x, dy = c1y - c0y, rr = r0 + r1 - 6, d = Math.hypot(dx, dy);
      if (d < rr && d > .001) {
        const nx = dx / d, ny = dy / d, pen = rr - d;
        p0.x -= nx * pen * .5; p1.x += nx * pen * .5;
        if (ny > .55) { p1.y += pen * .5; p0.y -= pen * .5; } else if (ny < -.55) { p1.y -= pen * .5; p0.y += pen * .5; }
        const rv = (p1.vx - p0.vx) * nx + (p1.vy - p0.vy) * ny;
        if (rv < 0) {
          const j = -rv * .85;
          p0.vx -= nx * j; p1.vx += nx * j;
          if (Math.abs(ny) > .55) { p0.vy -= ny * j; p1.vy += ny * j; if (ny > 0) p0.vy = Math.min(p0.vy, -380); else p1.vy = Math.min(p1.vy, -380); }
        }
        if (p0.y > GY) p0.y = GY; if (p1.y > GY) p1.y = GY;
      }
    }
    for (let i = 0; i < 2; i++) { const p = S.pl[i], f = hsFoot(p); p.fvx = (f.x - (p.fpx || f.x)) / dt; p.fvy = (f.y - (p.fpy || f.y)) / dt; p.fpx = f.x; p.fpy = f.y; }

    b.tt += dt;
    const k = HS_FXN[b.fx];
    if (b.ft > 0) { b.ft -= dt; if (b.ft <= 0) { b.ft = 0; if (k === 'bomb') hsBoom(S, b, emit); else b.fx = 0; } }
    let gm = 1;
    if (k === 'volt') gm = 0;
    else if (k === 'tornado') { gm = b.tt < 1.2 ? .15 : 1; b.vy += Math.sin(b.tt * 17) * 3600 * dt; b.vx *= 1 - dt * .3; }
    else if (k === 'homing') {
      gm = .3;
      const t = b.own, gx = t ? 40 : W - 40, gy = GY - 80, dx = gx - b.x, dy = gy - b.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(b.vx, b.vy) || 1;
      const tx = dx / d * sp, ty = dy / d * sp, st = Math.min(1, 7 * dt);
      b.vx += (tx - b.vx) * st; b.vy += (ty - b.vy) * st;
    }
    else if (k === 'giant') { b.r = lerp(b.r, 36, Math.min(1, dt * 14)); }
    if (k !== 'giant' && b.r > HS.BR) b.r = Math.max(HS.BR, b.r - 120 * dt);
    b.vy += HS.GB * gm * dt;
    const damp = k ? 0 : .22;
    b.vx -= b.vx * damp * dt; b.vy -= b.vy * damp * .5 * dt;
    const sp = Math.hypot(b.vx, b.vy), cap = k === 'volt' ? 1700 : 1150;
    if (sp > cap) { b.vx *= cap / sp; b.vy *= cap / sp; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.rot += b.vx * dt / b.r;

    const r = b.r;
    if (b.y > GY - r) {
      b.y = GY - r;
      if (b.vy > 0) {
        if (b.vy > 160) emit([9, Math.min(1, b.vy / 900)]);
        b.vy *= -.66; if (Math.abs(b.vy) < 70) b.vy = 0;
        if (k === 'bomb' && b.tt > .35) hsBoom(S, b, emit);
      }
      b.vx -= b.vx * 1.3 * dt;
    }
    if (b.y < r) { b.y = r; if (b.vy < 0) b.vy *= -.55; }
    const inGoalL = b.x < HS.GW + r && b.y > HS.CY, inGoalR = b.x > W - HS.GW - r && b.y > HS.CY;
    if (b.x < r) { b.x = r; if (b.vx < 0) b.vx *= inGoalL ? -.25 : -.72; }
    if (b.x > W - r) { b.x = W - r; if (b.vx > 0) b.vx *= inGoalR ? -.25 : -.72; }
    for (const sd of [0, 1]) {
      const ax = sd ? W - HS.GW : 0, bx = sd ? W : HS.GW, cy = HS.CY;
      const qx = clamp(b.x, ax, bx), dx = b.x - qx, dy = b.y - cy, rr = r + HS.CR, d2 = dx * dx + dy * dy;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || .001, nx = dx / d, ny = dy / d;
        b.x = qx + nx * rr; b.y = cy + ny * rr;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= 1.62 * vn * nx; b.vy -= 1.62 * vn * ny; if (Math.abs(vn) > 160) emit([8, Math.min(1, Math.abs(vn) / 900)]); }
        if (Math.abs(b.vy) < 12 && ny < -.9) b.vx += sd ? -70 : 70;
        if (k === 'volt' || k === 'tornado' || k === 'homing') { b.fx = 0; b.ft = 0; }
      }
    }
    const fxk = HS_FXN[b.fx];
    for (let i = 0; i < 2; i++) {
      const p = S.pl[i], t = i & 1, hr = hsHeadR(p), hy = p.y - HS.HO;
      let hit = 0;
      const heavy = fxk === 'giant' ? 1.25 : 1;
      if (hsCircle(S, b, p.x, hy, hr, p.vx, p.vy, .8 * heavy, 380, 50, i, emit)) {
        hit = 1; b.vx += (t ? -1 : 1) * 120; hsTouch(p, 7); emit([0, Math.min(1, Math.hypot(b.vx, b.vy) / 1000), i]); b.last = t; hsFxHit(S, b, p, i, emit);
      }
      if (hsCircle(S, b, p.x, p.y - 22, 15, p.vx, p.vy, .55, 160, 0, i, emit)) { hit = 1; hsTouch(p, 3); emit([0, .3, i]); b.last = t; hsFxHit(S, b, p, i, emit); }
      const f = hsFoot(p);
      if (p.kt >= 0) {
        const u = p.kt / HS.KT;
        if (u >= .18 && u <= .66 && !p.pw) {
          const dx = b.x - f.x, dy = b.y - f.y, rr = r + 15;
          if (dx * dx + dy * dy < rr * rr) {
            const d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
            p.pw = 1;
            const ch = HS_CH[p.ch];
            if (p.kp && p.g >= 100) {
              p.g = 0; hsLaunch(S, p, i, b, nx, ny, emit);
            } else {
              let ax = nx * .55 + (t ? -1 : 1) * .72, ay = ny * .55 - .42, al = Math.hypot(ax, ay);
              ax /= al; ay /= al;
              const kp = (690 + (p.kt > .12 ? 90 : 0)) * ch.pow * (p.bg > 0 ? 1.1 : 1);
              b.vx = ax * kp + (p.fvx || 0) * .12 + p.vx * .25; b.vy = ay * kp + (p.fvy || 0) * .1;
              if (b.fx) { b.fx = 0; b.ft = 0; }
              emit([1, Math.min(1, kp / 900), i]); hsTouch(p, 12);
            }
            b.x = f.x + nx * (r + 15.5); b.y = f.y + ny * (r + 15.5);
            b.last = t; hit = 1;
          }
        }
      } else p.pw = 0;
      if (p.kt >= 0 && p.kt < .02) p.pw = 0;
      if (!hit && p.kt < 0) {
        if (hsCircle(S, b, f.x, f.y, 13, p.vx, p.vy, .5, 90, 0, i, emit)) { hsTouch(p, 4); b.last = t; emit([0, .25, i]); hsFxHit(S, b, p, i, emit); }
      }
    }
    if (b.y > GY - r - 0.5 && Math.abs(b.vx) < 3) b.vx = 0;
    if (inGoalL || inGoalR || b.x < HS.GW - 12 || b.x > W - HS.GW + 12) {
      const L = b.x < HS.GW - 12 && b.y > HS.CY + HS.CR, R2 = b.x > W - HS.GW + 12 && b.y > HS.CY + HS.CR;
      if (L || R2) {
        const w = L ? 1 : 0;
        S.sc[w]++; S.last = w; S.phase = 'goal'; S.pt = 2.3; b.fx = 0; b.ft = 0; b.r = HS.BR;
        S.shake = .5;
        const lose = S.pl[1 - w]; lose.g = Math.min(100, lose.g + 22);
        emit([3, w, b.x]);
        const target = S.cfg.goalTarget;
        if (S.sd || (target && S.sc[w] >= target)) { S.win = w; S.endAfter = 1; }
        return;
      }
    }
    if (S.cfg.items && S.phase !== 'ready') {
      S.ni -= dt;
      if (S.ni <= 0 && S.items.length < 2) {
        S.ni = 8 + Math.random() * 5;
        const it = pick(HS_ITEMS);
        S.items.push({ id: S.itemId++, k: HS_ITEMS.indexOf(it), x: rnd(300, W - 300), y: -30, t: 9 });
      }
      for (let j = S.items.length - 1; j >= 0; j--) {
        const it = S.items[j];
        it.t -= dt; it.y = Math.min(GY - 150 + Math.sin(S.tt * 3 + it.id) * 8, it.y + 260 * dt);
        let taken = -1;
        for (let i = 0; i < 2; i++) { const p = S.pl[i]; if (Math.hypot(p.x - it.x, p.y - HS.HO - it.y) < hsHeadR(p) + 22 || Math.hypot(p.x - it.x, p.y - 30 - it.y) < 42) taken = i; }
        if (taken >= 0) {
          const p = S.pl[taken], o = S.pl[1 - taken], K = HS_ITEMS[it.k].k;
          if (K === 'spd') p.sp = 7; else if (K === 'jmp') p.jb = 7; else if (K === 'big') p.bg = 7; else if (K === 'frz') { o.fr = 1.7; emit([10, 1 - taken]); } else if (K === 'pow') p.g = Math.min(100, p.g + 60);
          emit([11, taken, it.k, it.x, it.y]);
          S.items.splice(j, 1);
        } else if (it.t <= 0) S.items.splice(j, 1);
      }
    }
  }

  function hsPredict(S, n, dtp) {
    const b = S.ball, out = [];
    let x = b.x, y = b.y, vx = b.vx, vy = b.vy;
    const W = HS.W, r = HS.BR;
    for (let k = 1; k <= n; k++) {
      vy += HS.GB * dtp; x += vx * dtp; y += vy * dtp;
      if (y > HS.GY - r) { y = HS.GY - r; vy *= -.66; vx *= .97; }
      if (y < r) { y = r; vy *= -.55; }
      if (x < r) { x = r; vx *= -.72; } else if (x > W - r) { x = W - r; vx *= -.72; }
      out.push([k * dtp, x, y]);
    }
    return out;
  }
  const HS_PLANS = [[0, 0, 0], [4, 0, 4], [8, 0, 8], [12, 0, 12], [0, 6, 8], [0, 13, 8], [0, 6, 4], [0, 12, 12]];
  function hsHardest(S, i, mem) {
    const p = S.pl[i], t = i & 1, dir = t ? -1 : 1, W = HS.W;
    if ((mem.tk = (mem.tk || 0) - 1) > 0) return mem.hm | 0;
    mem.tk = 6;
    const B0 = simBelief(hsStep, S, i, mem, 3, 1 / 60, 3, 'pl', (B, j) => B.pl[j].pm & 3);
    const H = mem.hist, inp = [0, 0], o = 1 - i;
    if (p.fr > 0 || p.st > 0 || (B0.phase !== 'play' && B0.phase !== 'sd')) { H[H.length - 1].m = 0; return mem.hm = 0; }
    const om = B0.pl[o].pm & 3, s0 = B0.sc[t], c0 = B0.sc[1 - t], L = t ? 2 : 1, R = t ? 1 : 2;
    let best = -1e9, bm = 0;
    for (let mv = 0; mv < 3; mv++) {
      const bit = mv === 0 ? 0 : mv === 1 ? L : R;
      for (let q = 0; q < HS_PLANS.length + 1; q++) {
        if (q === HS_PLANS.length && p.g < 100) continue;
        const pl = q === HS_PLANS.length ? [16, 0, 16] : HS_PLANS[q], B = simCopy(B0), b = B.ball, me = B.pl[i];
        let k = 0, v = 0;
        for (; k < 44; k++) {
          inp[i] = k < 30 ? bit | (k < pl[1] ? pl[0] : pl[2]) : 0; inp[o] = k < 12 ? om : 0;
          hsStep(B, inp, 1 / 60, simMute);
          if (B.sc[t] !== s0 || B.sc[1 - t] !== c0 || B.over) break;
        }
        if (B.sc[t] !== s0) v = 6000 - k * 20;
        else if (B.sc[1 - t] !== c0) v = -6000 + k * 20;
        else {
          const ahead = (b.x - me.x) * dir, own = t ? W - b.x : b.x;
          v = (b.x - W / 2) * dir * 1.1 + clamp(b.vx * dir, -900, 900) * .32;
          if (ahead < 0) v -= 90 - ahead * 1.3;
          v -= Math.abs(b.x - dir * 46 - me.x) * .3;
          if (own < 260 && ahead < 30) v -= (260 - own) * .8;
          if (b.y < HS.GY - 200 && b.vy < 0 && ahead > 0) v += 20;
        }
        v -= (pl[0] | pl[2]) & 4 ? 6 : 0;
        if (v > best) { best = v; bm = bit | pl[0]; }
      }
    }
    H[H.length - 1].m = bm;
    return mem.hm = bm;
  }
  function hsAI(S, i, mem, dt, seat) {
    const L = HS_LV[clamp(seat.lvl == null ? 2 : seat.lvl, 0, 5)], p = S.pl[i], o = S.pl[1 - i], t = i & 1, dir = t ? -1 : 1, b = S.ball, W = HS.W, GY = HS.GY;
    if (S.phase !== 'play' && S.phase !== 'sd') { mem.tx = p.x; mem.hist = null; mem.tk = 0; mem.hm = 0; return 0; }
    if (seat.lvl >= 5) return hsHardest(S, i, mem);
    if (p.fr > 0 || p.st > 0) return 0;
    const spd = 285 * HS_CH[p.ch].spd * (p.sp > 0 ? 1.42 : 1) * L.spd;
    mem.pt = (mem.pt || 0) - dt; mem.kd = (mem.kd || 0) - dt; mem.jd = (mem.jd || 0) - dt;
    const ownG = t ? W : 0, oppG = t ? 0 : W;
    if (mem.pt <= 0) {
      mem.pt0 = L.react * (.7 + Math.random() * .7); mem.pt = mem.pt0;
      const pr = hsPredict(S, 40, 1 / 24);
      let best = null;
      for (const q of pr) {
        const need = Math.abs(q[1] - dir * 0 - p.x) / spd;
        if (q[2] > GY - 105 && q[2] < GY - 22 && need <= q[0] + .12) { best = q; break; }
      }
      if (!best) best = pr.find(q => q[2] > GY - 60) || pr[pr.length - 1];
      mem.ix = best[1]; mem.iy = best[2]; mem.it = best[0];
      mem.et = (mem.et || 0) - mem.pt0;
      if (mem.et <= 0 || mem.err == null) { mem.et = .6; mem.err = (Math.random() - .5) * 2 * L.err; }
      const err = mem.err;
      const ballDir = (b.x - p.x) * dir;
      const danger = (b.vx * dir < -200 && Math.abs(b.x - ownG) < 420);
      let off = 52;
      if (ballDir < -10 || danger) off = 62;
      mem.tx = mem.ix - dir * off + err;
      const frac = (b.x - ownG) * dir / W;
      if (ballDir < -20 && Math.abs(b.x - ownG) < 300 && Math.abs(b.x - p.x) > 140) mem.tx = ownG + dir * (HS.GW + 40);
      else if (frac > L.press && !danger) mem.tx = ownG + dir * (HS.GW + 50 + frac * 150) + err * .5;
      mem.tx = clamp(mem.tx, 40, W - 40);
      if (mem.iy < GY - 130 && Math.abs(mem.ix - p.x) < 110) mem.jump = mem.it;
      else mem.jump = -1;
    }
    let m = 0;
    const dx = mem.tx - p.x;
    if (Math.abs(dx) > L.dead) m |= dx > 0 ? 2 : 1;
    const bdx = (b.x - p.x) * dir, bdy = b.y - (p.y - 30);
    const onG = p.y >= GY - .5;
    const above = b.y < GY - 135;
    if (onG && mem.jd <= 0) {
      let jump = 0;
      const front = bdx > -12 || (b.vx * dir < -250 && Math.abs(b.x - ownG) < 300);
      if (above && front && Math.abs(b.x - p.x) < 80 && b.vy > -200 && b.y > GY - 330 && Math.random() < L.jump) jump = 1;
      if (front && b.y < GY - 150 && Math.abs(b.x - p.x) < 100 && b.vy > 0 && b.y > GY - 260 && Math.random() < L.jump * .1) jump = 1;
      if (Math.abs(b.x - ownG) < 200 && b.y < GY - 120 && Math.abs(b.x - p.x) < 140 && b.vx * dir < -100 && Math.random() < L.jump * .2) jump = 1;
      if (Math.abs(b.x - o.x) < 160 && !above && o.y < GY - 40 && bdx > 0 && bdx < 120 && Math.random() < .02 * L.jump) jump = 1;
      if (jump) { m |= 4; mem.jd = .4; }
    }
    if (p.kt < 0 && p.cd <= 0 && mem.kd <= 0) {
      const fbx = (b.x + b.vx * .1 - (p.x + p.vx * .1)) * dir, fby = b.y + b.vy * .1 + HS.GB * .005 - (p.y - 30);
      const inRange = fbx > 14 && fbx < 78 && Math.abs(fby) < 50;
      if (inRange) {
        const ready = p.g >= 100 && Math.random() < L.sp;
        const goodSide = (oppG - b.x) * dir > 120;
        if (ready && goodSide) { m |= 16; mem.kd = .5; }
        else if (goodSide ? Math.random() < L.kick * (.5 + L.att * .5) : Math.random() < L.kick * .6) { m |= 8; mem.kd = .24 + (1 - L.kick) * .4; }
      }
    }
    if (p.g >= 100 && p.kt < 0 && (m & 16) === 0 && mem.kd <= 0) {
      const bdx2 = (b.x - p.x) * dir;
      const fb2 = (b.x + b.vx * .1 - (p.x + p.vx * .1)) * dir;
      if (fb2 > 14 && fb2 < 78 && Math.abs(b.y + b.vy * .1 - (p.y - 30)) < 52 && Math.random() < L.sp) { m |= 16; mem.kd = .5; }
    }
    return m;
  }

  const HS_STAGES = [
    { name: 'Stadium', sky: ['#5db4ff', '#cfeaff'], turf: ['#2f9e44', '#37b24d'], line: 'rgba(255,255,255,.7)', stand: '#8e9bb0', board: ['#e03131', '#1971c2', '#f08c00', '#2f9e44'], night: 0 },
    { name: 'Night Match', sky: ['#070b24', '#1c2a5e'], turf: ['#1f6f34', '#27823f'], line: 'rgba(255,255,255,.55)', stand: '#2e3652', board: ['#c92a2a', '#1864ab', '#e67700', '#2b8a3e'], night: 1 },
    { name: 'Beach', sky: ['#38b6ff', '#ffe8b0'], turf: ['#e6c27a', '#efd08c'], line: 'rgba(255,255,255,.7)', stand: '#b38b5d', board: ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c'], night: 0 },
    { name: 'Arctic', sky: ['#9ed0f0', '#eaf6ff'], turf: ['#bfe3f5', '#d3eefa'], line: 'rgba(255,255,255,.9)', stand: '#8aa3b8', board: ['#1c7ed6', '#e03131', '#2f9e44', '#f08c00'], night: 0 }
  ];
  const hsBgCache = {};
  function hsBg(sh, st) {
    const sc = Math.min(2, sh.scale()), key = st + '@' + sc;
    if (hsBgCache[key]) return hsBgCache[key];
    const c0 = document.createElement('canvas'); c0.width = HS.W * sc; c0.height = HS.H * sc;
    const c = c0.getContext('2d'); c.scale(sc, sc);
    const T = HS_STAGES[st], R = crowdSeed(st + 3), W = HS.W, GY = HS.GY;
    const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, T.sky[0]); g.addColorStop(1, T.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, GY);
    if (st === 1) { c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { c.globalAlpha = .3 + R() * .7; c.fillRect(R() * W, R() * 120, 1.6, 1.6); } c.globalAlpha = 1; }
    if (st === 0) { c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) { const x = R() * W, y = 30 + R() * 70; for (const [dx, dy, r] of [[0, 0, 22], [24, -6, 28], [52, 0, 20]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); } } }
    if (st === 2) {
      c.fillStyle = '#fff6b0'; c.beginPath(); c.arc(800, 90, 40, 0, TAU); c.fill();
      c.fillStyle = '#2aa0e8'; c.fillRect(0, 230, W, 90);
      const sg = c.createLinearGradient(0, 230, 0, 320); sg.addColorStop(0, 'rgba(255,255,255,.4)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(0, 230, W, 90);
    }
    if (st === 3) {
      c.fillStyle = '#c3d9ea'; c.beginPath(); c.moveTo(0, 300); for (let x = 0; x <= W; x += 40) c.lineTo(x, 180 + Math.abs(Math.sin(x / 130)) * -80 + 90 + Math.sin(x / 47) * 12); c.lineTo(W, 300); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 300); for (let x = 0; x <= W; x += 40) c.lineTo(x, 235 + Math.sin(x / 90 + 2) * 18); c.lineTo(W, 300); c.fill();
    }
    if (st !== 2 && st !== 3) {
      for (let tier = 0; tier < 4; tier++) {
        const y0 = 150 + tier * 48;
        c.fillStyle = hex(T.stand, tier * .05 - .1); c.fillRect(0, y0, W, 50);
        for (let x = 4; x < W; x += 15) {
          const hue = Math.floor(R() * 360), px = x + R() * 4, py = y0 + 8 + R() * 6;
          c.fillStyle = `hsl(${hue},${55 + R() * 25}%,${T.night ? 38 : 55}%)`; c.fillRect(px - 4.5, py + 7, 9, 12);
          c.fillStyle = `hsl(${20 + R() * 20},${45 + R() * 30}%,${T.night ? 50 : 72}%)`; c.beginPath(); c.arc(px, py + 4, 4.6, 0, TAU); c.fill();
        }
        c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, y0 + 46, W, 4);
      }
      if (T.night) {
        for (const x of [90, 480, 870]) {
          const gl = c.createRadialGradient(x, 60, 4, x, 60, 220); gl.addColorStop(0, 'rgba(255,255,230,.85)'); gl.addColorStop(1, 'rgba(255,255,230,0)');
          c.fillStyle = gl; c.fillRect(x - 220, 0, 440, 330);
          c.fillStyle = '#d8d8c8'; c.fillRect(x - 30, 52, 60, 14);
          for (let i = 0; i < 4; i++) { c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(x - 21 + i * 14, 59, 4.5, 0, TAU); c.fill(); }
        }
      }
    } else if (st === 2) {
      c.fillStyle = '#3a2a18';
      for (const [x, h, lean] of [[110, 230, -.12], [860, 250, .1]]) {
        c.save(); c.translate(x, 440); c.rotate(lean); c.fillRect(-6, -h, 12, h);
        c.fillStyle = '#2e9e4a';
        for (let i = 0; i < 7; i++) { c.save(); c.translate(0, -h); c.rotate(-1.3 + i * .45); c.beginPath(); c.ellipse(52, 0, 54, 11, 0, 0, TAU); c.fill(); c.restore(); }
        c.fillStyle = '#3a2a18'; c.restore();
      }
      c.fillStyle = 'rgba(255,255,255,.7)';
      for (let i = 0; i < 5; i++) { const x = 100 + i * 200, y = 330; c.fillStyle = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#ff9ff3'][i]; c.beginPath(); c.moveTo(x - 38, y); c.quadraticCurveTo(x, y - 52, x + 38, y); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 1, y, 3, 26); }
    } else {
      c.fillStyle = '#ffffff';
      for (const [x, w] of [[130, 120], [760, 140]]) { c.beginPath(); c.moveTo(x - w / 2, 340); c.quadraticCurveTo(x, 340 - w * .85, x + w / 2, 340); c.fill(); c.fillStyle = '#9ec6dd'; c.beginPath(); c.arc(x, 340, w * .17, Math.PI, TAU); c.fill(); c.fillStyle = '#fff'; }
    }
    const bw = 120;
    for (let x = 0; x < W; x += bw) { c.fillStyle = T.board[((x / bw) | 0) & 3]; c.fillRect(x, 342, bw, 34); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x + 12, 354, bw - 24, 4); c.fillRect(x + 22, 362, bw - 44, 4); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, 342, 2, 34); }
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 376, W, 5);
    for (let i = 0; i < 8; i++) { c.fillStyle = i & 1 ? T.turf[0] : T.turf[1]; c.fillRect(0, 380 + i * (HS.H - 380) / 8, W, (HS.H - 380) / 8 + 1); }
    c.strokeStyle = T.line; c.lineWidth = 3;
    c.beginPath(); c.moveTo(W / 2, 400); c.lineTo(W / 2, HS.H); c.stroke();
    c.beginPath(); c.ellipse(W / 2, 480, 90, 24, 0, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(0, GY + 4); c.lineTo(W, GY + 4); c.stroke();
    hsBgCache[key] = c0;
    return c0;
  }
  function hsGoal(c, side) {
    const W = HS.W, GW = HS.GW, CY = HS.CY, GY = HS.GY;
    c.save();
    if (side) { c.translate(W, 0); c.scale(-1, 1); }
    c.fillStyle = 'rgba(15,20,30,.34)'; c.fillRect(0, CY, GW, GY - CY + 5);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.4;
    c.beginPath();
    for (let x = 0; x <= GW; x += 13) { c.moveTo(x, CY); c.lineTo(x, GY + 4); }
    for (let y = CY; y <= GY + 4; y += 13) { c.moveTo(0, y); c.lineTo(GW, y); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.moveTo(0, CY - 26); c.lineTo(GW - 16, CY - 8); c.lineTo(0, CY); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i <= 7; i++) { const x = i * (GW - 16) / 7; c.moveTo(x, CY - 26 + i * 18 / 7); c.lineTo(x, CY - 2); } c.stroke();
    c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
    c.beginPath(); c.arc(GW, CY + 0, HS.CR + 1, 0, TAU); c.fill();
    c.fillRect(GW - 4, CY, 8, GY - CY + 4);
    c.strokeRect(GW - 4, CY, 8, GY - CY + 4);
    c.fillRect(0, CY - HS.CR, GW, HS.CR * 2);
    c.strokeRect(0, CY - HS.CR, GW, HS.CR * 2);
    c.restore();
  }
  function hsDrawPlayer(c, S, V, i, al, sh) {
    const p = S.pl[i], ch = HS_CH[p.ch], t = i & 1, f = p.face;
    const x = lerp(p.px, p.x, al), y = lerp(p.py, p.y, al);
    const hr = hsHeadR(p), hy = y - HS.HO, b = S.ball;
    const bx = lerp(b.px, b.x, al), by = lerp(b.py, b.y, al);
    let cel = 0;
    if (S.phase === 'goal' && S.last === t) cel = Math.abs(Math.sin(S.tt * 9)) * 18;
    const air = clamp((GYdist(y)) / 120, 0, 1);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, HS.GY + 6, 30 * (1 - air * .45), 7 * (1 - air * .4), 0, 0, TAU); c.fill();
    c.save(); c.translate(0, -cel);
    const ph = V.walk[i], mv = Math.abs(p.vx) > 30 && p.y >= HS.GY - 1 ? 1 : 0, sw = Math.sin(ph) * 11 * mv;
    const hipY = y - 16, skin = hex(ch.sk, -.04);
    const leg = (hx, hy2, fx, fy, shoeA) => {
      c.strokeStyle = skin; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(hx, hy2); c.lineTo(fx, fy); c.stroke();
      c.strokeStyle = ch.kit; c.lineWidth = 10; const mx = hx + (fx - hx) * .45, my = hy2 + (fy - hy2) * .45; c.beginPath(); c.moveTo(fx + (mx - fx) * .55, fy + (my - fy) * .55); c.lineTo(fx, fy); c.stroke();
      c.save(); c.translate(fx, fy); c.rotate(shoeA); c.fillStyle = ch.shoe; c.beginPath(); c.ellipse(f * 5, 1, 13, 7.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(f * 8, -2, 6, 2.4, 0, 0, TAU); c.fill(); c.restore();
    };
    const airSpread = p.y < HS.GY - 2 ? 1 : 0;
    leg(x - f * 3, hipY, x - f * 8 - sw * f + airSpread * -f * 6, Math.min(HS.GY - 6, y - 5 - airSpread * 7 + Math.abs(sw) * -.3), -.1 * f);
    c.fillStyle = ch.kit; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2;
    rrect(c, x - 18, y - 46, 36, 34, 11); c.fill(); c.stroke();
    c.fillStyle = ch.trim; c.fillRect(x - 18, y - 33, 36, 6);
    c.fillStyle = ch.shorts; rrect(c, x - 16, y - 21, 32, 12, 5); c.fill();
    const fp = hsFoot(p);
    if (p.kt >= 0) leg(x + f * 3, hipY, fp.x, fp.y, Math.atan2(fp.y - hipY, (fp.x - x) * f) * .4 * f);
    else leg(x + f * 5, hipY, x + f * 9 + sw * f, y - 4 - Math.max(0, -sw) * .5, .04 * f);
    const aSw = Math.sin(ph + 1.4) * 9 * mv;
    c.fillStyle = skin; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x + f * 20 + aSw * f, y - 22 + Math.abs(aSw) * .3 - (p.kt >= 0 ? 10 : 0), 6.5, 0, TAU); c.fill(); c.stroke();
    const dl = Math.hypot(bx - x, by - hy) || 1;
    const hot = p.g >= 100;
    if (hot) { const gl = c.createRadialGradient(x, hy, hr * .6, x, hy, hr * 1.9); gl.addColorStop(0, hex(ch.trim, .0) + '00'); gl.addColorStop(.55, ch.trim.length === 7 ? ch.trim + '55' : 'rgba(255,255,255,.3)'); gl.addColorStop(1, ch.trim + '00'); c.fillStyle = gl; c.beginPath(); c.arc(x, hy, hr * 1.9, 0, TAU); c.fill(); }
    const kicking = p.kt >= 0, hurt = p.st > 0 || p.fr > 0;
    drawHead(c, ch, x, hy, hr, f, { lx: (bx - x) / dl * f, ly: (by - hy) / dl, mood: hurt ? 3 : kicking ? 1 : cel > 0 ? 2 : 0, mouth: kicking ? .9 : cel > 0 ? .8 : hurt ? 1 : 0, blink: V.blink[i] });
    if (p.bl > 0) { for (let k = 0; k < 3; k++) { c.fillStyle = `rgba(255,${120 + k * 40},30,.7)`; c.beginPath(); c.ellipse(x + (k - 1) * 14, y - 20 - ((S.tt * 120 + k * 40) % 50), 6 - k, 9, 0, 0, TAU); c.fill(); } }
    c.restore();
    if (p.fr > 0) {
      c.fillStyle = 'rgba(160,225,255,.52)'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5;
      rrect(c, x - 40, y - hr * 2 - 18, 80, hr * 2 + 24 + 8, 14); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 22, y - hr * 2 - 8); c.lineTo(x - 8, y - hr * 2 + 20); c.moveTo(x + 18, y - 36); c.lineTo(x + 28, y - 8); c.stroke();
    }
    if (p.st > 0 && p.fr <= 0) { for (let k = 0; k < 3; k++) { const a = S.tt * 7 + k * 2.1; txt(c, '*', x + Math.cos(a) * 30, hy - hr - 8 + Math.sin(a) * 7, 20, '#ffe14a', 'center', 900, 'rgba(0,0,0,.4)'); } }
    if (p.sp > 0) { c.strokeStyle = 'rgba(255,230,80,.6)'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - f * (36 + k * 10), y - 40 + k * 14); c.lineTo(x - f * (62 + k * 14), y - 40 + k * 14); c.stroke(); } }
    if (p.jb > 0) { c.strokeStyle = 'rgba(120,255,160,.7)'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, HS.GY + 2, 34, 8, 0, 0, TAU); c.stroke(); }
  }
  const GYdist = y => Math.max(0, HS.GY - y);

  function hsDrawBall(c, S, V, al) {
    const b = S.ball, x = lerp(b.px, b.x, al), y = lerp(b.py, b.y, al), r = b.r, k = HS_FXN[b.fx];
    const h = clamp((HS.GY - y) / 340, 0, 1);
    c.fillStyle = `rgba(0,0,0,${.3 - h * .18})`; c.beginPath(); c.ellipse(x, HS.GY + 6, r * (1.05 - h * .45), r * .26, 0, 0, TAU); c.fill();
    if (k) {
      const col = { fire: '255,120,20', ice: '120,210,255', tornado: '120,255,190', volt: '255,236,70', giant: '190,120,255', ghost: '210,190,255', homing: '255,110,190', bomb: '255,90,60' }[k];
      for (let i = V.trail.length - 1; i >= 0; i--) { const q = V.trail[i], a = i / V.trail.length; c.fillStyle = `rgba(${col},${a * .5})`; c.beginPath(); c.arc(q[0], q[1], r * (.35 + a * .65), 0, TAU); c.fill(); }
      const gl = c.createRadialGradient(x, y, r * .5, x, y, r * 2.4); gl.addColorStop(0, `rgba(${col},.7)`); gl.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = gl; c.beginPath(); c.arc(x, y, r * 2.4, 0, TAU); c.fill();
    }
    c.save();
    if (k === 'ghost') c.globalAlpha = .1 + .12 * Math.abs(Math.sin(S.tt * 14));
    drawBall(c, x, y, r, b.rot, 'soccer');
    c.restore();
    if (k === 'bomb') { c.fillStyle = 'rgba(40,10,10,.55)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); txt(c, Math.ceil(b.ft) + '', x, y + 1, r * 1.1, '#ff5a3a', 'center', 900); }
    if (k === 'ice') { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + b.rot; c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 1.5); c.stroke(); } }
  }

  function hsVis(S) { return { parts: [], trail: [], crowd: 0, walk: [0, 0], blink: [0, 0], bt: [2, 3], pops: [], flash: 0, flashC: '255,255,255', hint: 0, ring: [], lastPhase: '' }; }
  function hsBurst(V, x, y, n, col, sp, life, grav, s) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(.3, 1) * sp; V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.5, 1) * life, l0: life, c: col, s: rnd(.6, 1) * s, g: grav }); }
  }
  const HS_SPCOL = { fire: '255,140,30', ice: '140,220,255', tornado: '120,255,190', volt: '255,236,70', giant: '190,130,255', ghost: '200,180,255', homing: '255,120,200', bomb: '255,100,60' };
  function hsEvent(V, S, e, sh) {
    const k = e[0], b = S.ball;
    if (k === 0) { sh.snd('head', e[1]); if (e[1] > .35) hsBurst(V, b.x, b.y, 4, '#fff', 120, .35, 300, 3); V.crowd = Math.max(V.crowd, .15); }
    else if (k === 1) { sh.snd('kick', e[1]); hsBurst(V, b.x, b.y, 7, '#ffffff', 220, .4, 400, 3.4); }
    else if (k === 2) { const sp = HS_CH[e[1]].sp; sh.snd('sp_' + sp); V.flash = .3; V.flashC = HS_SPCOL[sp]; hsBurst(V, b.x, b.y, 26, 'rgb(' + HS_SPCOL[sp] + ')', 380, .7, 0, 5); V.pops.push({ x: HS.W / 2, y: 128, t: 1.3, tx: HS_CH[e[1]].spName.toUpperCase() + '!', c: 'rgb(' + HS_SPCOL[sp] + ')', big: 1 }); V.crowd = 1; }
    else if (k === 3) { sh.snd('goal'); V.crowd = 1.6; V.flash = .5; V.flashC = '255,255,255'; hsBurst(V, e[2], b.y, 30, '#ffe14a', 420, .9, 500, 4); for (let i = 0; i < 40; i++) V.parts.push({ x: rnd(0, HS.W), y: rnd(-30, 20), vx: rnd(-40, 40), vy: rnd(120, 280), life: 2.2, l0: 2.2, c: pick(['#ffd23f', '#ff5d73', '#4cc9f0', '#7ae582', '#fff']), s: rnd(3, 5), g: 0, sq: 1 }); }
    else if (k === 4) { sh.snd(S.cfg.humanTeam === e[1] || S.cfg.humanTeam == null ? 'win' : 'lose'); }
    else if (k === 5) sh.snd('whistle2');
    else if (k === 6) { sh.snd('jump'); const p = S.pl[e[1]]; if (p) hsBurst(V, p.x, HS.GY, 5, 'rgba(255,255,255,.7)', 90, .4, 0, 3); }
    else if (k === 7) { const p = S.pl[e[1]]; if (p) hsBurst(V, p.x, HS.GY, 4, 'rgba(255,255,255,.6)', 90, .35, 0, 3); sh.snd('land'); }
    else if (k === 8) sh.snd('post', e[1]);
    else if (k === 9) sh.snd('bounce', e[1]);
    else if (k === 10) { sh.snd('freeze'); const p = S.pl[e[1]]; if (p) hsBurst(V, p.x, p.y - 50, 16, '#cdeeff', 220, .7, 200, 4); }
    else if (k === 11) { sh.snd('item'); V.pops.push({ x: e[3], y: e[4] - 20, t: 1.1, tx: HS_ITEMS[e[2]].n + '!', c: HS_ITEMS[e[2]].c }); hsBurst(V, e[3], e[4], 12, HS_ITEMS[e[2]].c, 220, .6, 0, 4); }
    else if (k === 12) { sh.snd('boom'); V.flash = .45; V.flashC = '255,160,60'; hsBurst(V, e[1], e[2], 40, 'rgb(255,150,50)', 560, .8, 100, 6); hsBurst(V, e[1], e[2], 22, '#444', 300, 1, -80, 7); }
    else if (k === 13) sh.snd('stun');
    else if (k === 14) sh.snd('whistle3');
    else if (k === 15) { V.pops.push({ x: HS.W / 2, y: 150, t: 2.2, tx: 'GOLDEN GOAL', c: '#ffd23f', big: 1 }); sh.snd('whistle2'); }
    else if (k === 16) sh.snd('swing');
    else if (k === 17) sh.snd('deny');
  }
  function hsVisStep(V, S, dt, sh) {
    const b = S.ball;
    if (sh.get().role === 'guest') S.tt += dt;
    V.crowd = Math.max(0, V.crowd - dt * .6);
    if (V.flash > 0) V.flash -= dt;
    V.hint += dt;
    S.pl.forEach((p, i) => {
      V.walk[i] += Math.abs(p.vx) * dt * .045;
      V.bt[i] -= dt; if (V.bt[i] < 0) { V.blink[i] = 1; if (V.bt[i] < -.12) { V.blink[i] = 0; V.bt[i] = rnd(1.5, 4); } }
    });
    if (b.fx) { V.trail.push([b.x, b.y]); if (V.trail.length > 12) V.trail.shift(); if (HS_FXN[b.fx] === 'fire') hsBurst(V, b.x, b.y, 1, 'rgb(255,' + (100 + Math.random() * 120 | 0) + ',30)', 70, .5, -160, 5); if (HS_FXN[b.fx] === 'volt' && Math.random() < .6) hsBurst(V, b.x, b.y, 1, '#fff6a0', 160, .25, 0, 3); }
    else if (V.trail.length) V.trail.shift();
    for (let i = V.parts.length - 1; i >= 0; i--) { const p = V.parts[i]; p.life -= dt; if (p.life <= 0) { V.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.y > HS.GY + 4 && p.g > 0) { p.y = HS.GY + 4; p.vy *= -.3; } }
    for (let i = V.pops.length - 1; i >= 0; i--) { V.pops[i].t -= dt; if (V.pops[i].t <= 0) V.pops.splice(i, 1); }
    if (S.phase !== V.lastPhase) { if (S.phase === 'ready') { V.trail.length = 0; } V.lastPhase = S.phase; }
  }
  function hsRender(c, S, V, sh) {
    const al = sh.alpha == null ? 1 : sh.alpha, W = HS.W, H = HS.H, T = HS_STAGES[S.cfg.stage || 0], b = S.ball;
    c.save();
    if (S.shake > 0) c.translate(rnd(-1, 1) * S.shake * 14, rnd(-1, 1) * S.shake * 10);
    c.drawImage(hsBg(sh, S.cfg.stage || 0), 0, 0, W, H);
    const e = V.crowd;
    if (e > .05) { c.fillStyle = `rgba(255,255,255,${Math.min(.14, e * .1)})`; c.fillRect(0, 150, W, 190); }
    hsGoal(c, 0); hsGoal(c, 1);
    for (const it of S.items) {
      const a = Math.min(1, it.t * 2), I = HS_ITEMS[it.k];
      c.globalAlpha = a; const gl = c.createRadialGradient(it.x, it.y, 3, it.x, it.y, 34); gl.addColorStop(0, I.c); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.beginPath(); c.arc(it.x, it.y, 34, 0, TAU); c.fill();
      c.fillStyle = I.c; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(it.x, it.y, 17, 0, TAU); c.fill(); c.stroke();
      txt(c, I.t, it.x, it.y + 1, 19, '#fff', 'center', 900, 'rgba(0,0,0,.45)'); c.globalAlpha = 1;
    }
    for (let i = 0; i < 2; i++) hsDrawPlayer(c, S, V, i, al, sh);
    hsDrawBall(c, S, V, al);
    for (const p of V.parts) {
      const a = clamp(p.life / (p.l0 * .6), 0, 1); c.globalAlpha = a;
      if (p.sq) { c.fillStyle = p.c; c.fillRect(p.x, p.y, p.s, p.s * .5); } else { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s * (.4 + a * .6), 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
    c.restore();
    if (V.flash > 0) { c.fillStyle = `rgba(${V.flashC},${Math.min(.5, V.flash)})`; c.fillRect(0, 0, W, H); }
    hsHud(c, S, V, sh);
  }
  function hsHud(c, S, V, sh) {
    const W = HS.W, cfg = S.cfg;
    c.fillStyle = 'rgba(8,12,28,.78)'; rrect(c, W / 2 - 112, 8, 224, 58, 14); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2; c.stroke();
    const secs = Math.max(0, Math.ceil(S.clock));
    txt(c, cfg.time > 0 ? (S.sd ? 'GOLDEN' : Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')) : '', W / 2, 52, 17, S.clock < 10 && cfg.time > 0 && !S.sd ? '#ff6b6b' : '#fff', 'center', 900);
    txt(c, String(S.sc[0]), W / 2 - 66, 34, 40, '#fff', 'center', 900); txt(c, String(S.sc[1]), W / 2 + 66, 34, 40, '#fff', 'center', 900);
    txt(c, ':', W / 2, 32, 34, 'rgba(255,255,255,.6)', 'center', 900);
    S.pl.forEach((p, i) => {
      const ch = HS_CH[p.ch], left = i === 0, x0 = left ? 16 : W - 16, al = left ? 'left' : 'right';
      c.fillStyle = ch.kit; rrect(c, left ? 14 : W - 214, 10, 200, 26, 9); c.globalAlpha = .9; c.fill(); c.globalAlpha = 1;
      txt(c, cfg.names[i], x0 + (left ? 8 : -8), 24, 15, '#fff', al, 900, 'rgba(0,0,0,.5)');
      const bx = left ? 14 : W - 214, by = 40, bw = 200, full = p.g >= 100;
      c.fillStyle = 'rgba(0,0,0,.55)'; rrect(c, bx, by, bw, 12, 6); c.fill();
      const gg = c.createLinearGradient(bx, 0, bx + bw, 0); gg.addColorStop(0, '#ffb703'); gg.addColorStop(1, full ? '#fff27a' : '#ff6a00');
      c.fillStyle = gg; if (p.g > 2) { rrect(c, bx, by, bw * p.g / 100, 12, 6); c.fill(); }
      c.strokeStyle = full ? `rgba(255,255,255,${.6 + .4 * Math.sin(S.tt * 12)})` : 'rgba(255,255,255,.35)'; c.lineWidth = 2; rrect(c, bx, by, bw, 12, 6); c.stroke();
      if (full) txt(c, ch.spName.toUpperCase() + ' READY', bx + bw / 2, by + 6.5, 10, '#2a1600', 'center', 900);
      let ix = left ? 16 : W - 16;
      const icons = [[p.sp, '#ffd23f', 'S'], [p.jb, '#7ae582', 'J'], [p.bg, '#ff7ab8', 'B']];
      icons.forEach(([tm, col, l]) => { if (tm > 0) { c.fillStyle = col; c.beginPath(); c.arc(ix + (left ? 9 : -9), 66, 9, 0, TAU); c.fill(); txt(c, l, ix + (left ? 9 : -9), 67, 11, '#fff', 'center', 900); ix += left ? 22 : -22; } });
    });
    for (const q of V.pops) {
      const a = clamp(q.t * 2, 0, 1), k = q.big ? 1 + Math.max(0, q.t - 1) * .5 : 1;
      c.globalAlpha = a; txt(c, q.tx, q.x, q.y - (1.2 - q.t) * 20, (q.big ? 44 : 20) * k, q.c, 'center', 900, 'rgba(0,0,0,.6)'); c.globalAlpha = 1;
    }
    if (S.phase === 'ready') {
      const n = Math.ceil(S.pt - .6);
      if (S.sc[0] + S.sc[1] === 0 && S.tt < 3) txt(c, 'KICK OFF', W / 2, 150, 58, '#fff', 'center', 900, 'rgba(0,0,0,.55)');
      else if (n > 0) txt(c, String(n), W / 2, 150, 70, '#fff', 'center', 900, 'rgba(0,0,0,.55)');
    }
    if (S.phase === 'goal') {
      const k = Math.min(1, (2.3 - S.pt) * 5), w = S.last;
      c.save(); c.translate(W / 2, 170); c.scale(.6 + k * .5, .6 + k * .5);
      txt(c, 'GOAL!', 0, 0, 96, '#ffe14a', 'center', 900, 'rgba(0,0,0,.65)');
      txt(c, cfg.names[w], 0, 62, 28, '#fff', 'center', 900, 'rgba(0,0,0,.6)'); c.restore();
    }
    const me = sh.get().me, p = S.pl[me];
    if (p && V.hint < 4 && S.phase !== 'over') { const x = lerp(p.px, p.x, sh.alpha == null ? 1 : sh.alpha); c.globalAlpha = Math.min(1, 4 - V.hint); txt(c, 'YOU', x, p.y - HS.HO - hsHeadR(p) - 26, 17, '#fff', 'center', 900, 'rgba(0,0,0,.6)'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 7, p.y - HS.HO - hsHeadR(p) - 14); c.lineTo(x + 7, p.y - HS.HO - hsHeadR(p) - 14); c.lineTo(x, p.y - HS.HO - hsHeadR(p) - 6); c.fill(); c.globalAlpha = 1; }
  }

  const hsSnd = {
    kick(sh, v) { v = clamp(v || .6, .2, 1); sh.tone('sine', 190, 70, .13, .55 * v); sh.noise('lowpass', 900, 250, 1, .07, .22 * v); },
    head(sh, v) { v = clamp(v || .5, .15, 1); sh.tone('sine', 260, 120, .09, .4 * v); sh.noise('lowpass', 600, 200, 1, .05, .12 * v); },
    swing(sh) { sh.noise('highpass', 1800, 700, .7, .12, .05); },
    deny(sh) { sh.tone('square', 190, 150, .12, .05); },
    jump(sh) { sh.tone('sine', 300, 560, .1, .05); },
    land(sh) { sh.noise('lowpass', 400, 150, 1, .06, .06); },
    bounce(sh, v) { sh.tone('sine', 130, 55, .14, .45 * clamp(v || .5, .2, 1)); },
    post(sh, v) { sh.tone('triangle', 980, 640, .35, .22); sh.tone('square', 1400, 900, .2, .04); sh.noise('highpass', 3000, 3000, 1, .08, .1); },
    goal(sh) {
      sh.tone('sawtooth', 233, 233, .8, .06); sh.tone('sawtooth', 311, 311, .8, .05); sh.tone('square', 466, 466, .8, .03);
      sh.noise('bandpass', 1000, 1500, .6, 2.2, .3, .05, .2); sh.noise('bandpass', 2400, 2000, 1, 1.8, .1, .1, .2);
      for (let i = 0; i < 5; i++) sh.tone('sine', rnd(500, 800), rnd(700, 1100), rnd(.3, .6), .03, rnd(0, .8));
    },
    whistle2(sh) { sh.tone('square', 2550, 2550, .26, .04); sh.tone('square', 2690, 2690, .26, .035, .02); },
    whistle3(sh) { for (let i = 0; i < 3; i++) { sh.tone('square', 2550, 2550, .2, .04, i * .3); sh.tone('square', 2690, 2690, .2, .035, i * .3 + .02); } },
    freeze(sh) { for (let i = 0; i < 6; i++) sh.tone('sine', rnd(1500, 3200), rnd(1200, 2400), .18, .05, i * .035); sh.noise('highpass', 5000, 4000, 1, .3, .1); },
    stun(sh) { sh.tone('square', 220, 90, .2, .08); },
    item(sh) { [660, 880, 1320].forEach((f, i) => sh.tone('square', f, f, .09, .045, i * .06)); },
    boom(sh) { sh.tone('sine', 120, 28, .7, .8); sh.noise('lowpass', 1500, 100, 1, .8, .6); sh.noise('bandpass', 600, 200, 1, .5, .3); },
    sp_fire(sh) { sh.noise('bandpass', 400, 1800, 1.2, .55, .35); sh.tone('sawtooth', 120, 400, .5, .1); sh.noise('highpass', 3000, 1500, 1, .4, .1, .1); },
    sp_ice(sh) { for (let i = 0; i < 5; i++) sh.tone('triangle', 2400 - i * 250, 1800 - i * 200, .25, .07, i * .04); sh.noise('highpass', 5000, 3000, 1, .3, .12); },
    sp_tornado(sh) { sh.noise('bandpass', 300, 1500, 2, .9, .3); sh.tone('sine', 200, 700, .9, .1); },
    sp_volt(sh) { sh.tone('sawtooth', 2000, 100, .28, .12); sh.noise('highpass', 2500, 800, 1, .25, .3); sh.tone('square', 90, 90, .3, .1); },
    sp_giant(sh) { sh.tone('sine', 90, 40, .9, .5); sh.noise('lowpass', 400, 80, 1, .8, .4); sh.tone('sawtooth', 70, 110, .8, .08); },
    sp_ghost(sh) { sh.tone('sine', 500, 300, .9, .06); sh.tone('sine', 505, 310, .9, .06, .02); sh.noise('bandpass', 1200, 400, 3, .8, .1); },
    sp_homing(sh) { for (let i = 0; i < 3; i++) sh.tone('sine', 1500, 1500, .14, .06, i * .13); sh.tone('triangle', 400, 900, .5, .08); },
    sp_bomb(sh) { for (let i = 0; i < 4; i++) sh.tone('square', 1300, 1300, .05, .04, i * .1); sh.tone('sawtooth', 160, 320, .4, .08); },
    win(sh) { [523, 659, 784, 1047, 1319].forEach((f, i) => { sh.tone('square', f, f, .18, .045, i * .11); sh.tone('triangle', f / 2, f / 2, .22, .08, i * .11); }); }
  };

  const hsShuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const HS_LADDER = [0, 1, 1, 2, 2, 3, 4];
  const hsStat = v => '<i>' + '●'.repeat(Math.round(v)) + '<u>' + '●'.repeat(5 - Math.round(v)) + '</u></i>';

  function hsCfg(sh, mine, opp, lvl, extra) {
    const o = sh.opt;
    return Object.assign({ time: o.time, items: !!o.items, chars: [mine, opp], names: ['You', HS_CH[opp].name], lvl, stage: o.stage, humanTeam: 0, goalTarget: 0 }, extra || {});
  }
  function hsPlan(sh, cfg, meta) {
    return { cfg, seats: [{ kind: 'human', name: 'You', local: true }, { kind: 'cpu', name: HS_CH[cfg.chars[1]].name, lvl: cfg.lvl }], meta };
  }
  function hsPlanArcade(sh, run) {
    const idx = run.idx, opp = run.order[idx];
    return hsPlan(sh, hsCfg(sh, sh.opt.char, opp, HS_LADDER[idx], { stage: (sh.opt.stage + idx) % 4 }), { mode: 'arcade', run });
  }
  function hsNewArcade(sh) {
    const mine = sh.opt.char, others = hsShuffle(HS_CH.map((_, i) => i).filter(i => i !== mine));
    return hsPlanArcade(sh, { idx: 0, order: others, pts: 0, cont: 0 });
  }
  function hsNewTour(sh) {
    const mine = sh.opt.char, field = [mine].concat(hsShuffle(HS_CH.map((_, i) => i).filter(i => i !== mine)));
    return hsPlanTour(sh, { round: 0, alive: field, log: [] });
  }
  function hsPlanTour(sh, run) {
    const opp = run.alive[1], lvl = [1, 2, 3][run.round];
    return hsPlan(sh, hsCfg(sh, run.alive[0], opp, lvl, { stage: (sh.opt.stage + run.round) % 4 }), { mode: 'tour', run });
  }
  function hsPlanSurv(sh, run) {
    const mine = sh.opt.char, pool = HS_CH.map((_, i) => i).filter(i => i !== mine && i !== run.prev), opp = pick(pool);
    run.prev = opp;
    return hsPlan(sh, hsCfg(sh, mine, opp, Math.min(4, Math.floor(run.round / 2)), { time: 30, stage: (sh.opt.stage + run.round) % 4 }), { mode: 'surv', run });
  }
  function hsPlanVs(sh) {
    const o = sh.opt, opp = o.opp >= 0 && o.opp !== o.char ? o.opp : pick(HS_CH.map((_, i) => i).filter(i => i !== o.char));
    return hsPlan(sh, hsCfg(sh, o.char, opp, o.cpu), { mode: 'vs' });
  }
  const hsSimOther = (a, b) => {
    const pa = HS_CH[a].rt + 1 + Math.random() * 2.5, pb = HS_CH[b].rt + 1 + Math.random() * 2.5, w = pa >= pb ? 0 : 1;
    const lo = Math.random() * 3 | 0, hi = lo + 1 + (Math.random() * 3 | 0);
    return { a, b, sa: w === 0 ? hi : lo, sb: w === 0 ? lo : hi, w };
  };

  function hsBracket(run) {
    const names = ['Quarter-finals', 'Semi-finals', 'Final'];
    return run.log.map((rd, i) => `<div style="text-align:left;margin:0 0 1cqw"><span class="hs-op" style="display:block;margin:0 0 .4cqw;opacity:.6;font-size:clamp(9px,1.5cqw,12px);letter-spacing:.1em;text-transform:uppercase">${names[i]}</span>${rd.map(m => `<div style="font-weight:800;font-size:clamp(10px,1.9cqw,15px);${m.me ? 'color:var(--ac)' : 'opacity:.85'}">${HS_CH[m.a].name} ${m.sa} - ${m.sb} ${HS_CH[m.b].name}</div>`).join('')}</div>`).join('');
  }

  function hsMenu(sh) {
    const o = sh.opt, ch = HS_CH[o.char];
    return `<div class="hs-top"><div><h2 class="hs-logo">HEAD <b>SOCCER</b></h2><p class="hs-tag">Big heads, big kicks. Fill the power gauge and unleash your special shot.</p></div></div>
<div class="hs-modes">
<button class="hs-mode" data-a="arcade"><b>Arcade ladder</b><span>Beat all seven rivals, each tougher than the last.</span></button>
<button class="hs-mode" data-a="tour"><b>Tournament</b><span>Eight fighters, three rounds: quarter-final, semi-final, final.</span></button>
<button class="hs-mode" data-a="surv"><b>Survival</b><span>30-second rounds, three lives, ever smarter opponents.</span></button>
<button class="hs-mode" data-a="vs"><b>Versus CPU</b><span>Pick any rival and level for a single match.</span></button>
<button class="hs-mode" data-a="online"><b>Play online 1v1</b><span>Challenge a friend. A bot can take the empty seat.</span></button>
</div>
<p class="hs-sec" style="margin-top:8px">Choose your fighter</p>
<div class="hs-chars">${HS_CH.map((c, i) => `<button type="button" class="hs-char${i === o.char ? ' on' : ''}" data-opt="char" data-val="${i}"><canvas data-c="${i}" width="124" height="124"></canvas>${c.name}<small>${c.spName}</small></button>`).join('')}</div>
<div class="hs-info"><b>${ch.name}</b> · ${ch.spName}: ${ch.spText}<div style="margin-top:6px;display:flex;gap:14px;flex-wrap:wrap;font-size:12px"><span>Speed ${hsStat(ch.spd * 3.6 - 1.1)}</span><span>Jump ${hsStat(ch.jmp * 3.6 - 1.1)}</span><span>Power ${hsStat(ch.pow * 3.6 - 1.1)}</span></div></div>
<style>.gm-head-soccer .hs-info i{font-style:normal;letter-spacing:1px;color:var(--ac)}.gm-head-soccer .hs-info u{text-decoration:none;opacity:.25;color:#fff}</style>
${sh.orow('Versus rival', sh.chips('opp', [[-1, 'Random']].concat(HS_CH.map((c, i) => [i, c.name]))))}
${sh.orow('CPU level', sh.chips('cpu', HS_LV.map((l, i) => [i, l.n])))}
${sh.orow('Match length', sh.chips('time', [[45, '45 s'], [60, '60 s'], [90, '90 s']]))}
${sh.orow('Power-ups', sh.chips('items', [[1, 'On'], [0, 'Off']]))}
${sh.orow('Stadium', sh.chips('stage', HS_STAGES.map((s, i) => [i, s.name])))}
<p class="hs-help"><kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd> run, <kbd>↑</kbd> <kbd>W</kbd> or <kbd>Space</kbd> jump, <kbd>X</kbd> or <kbd>K</kbd> kick, <kbd>Z</kbd> or <kbd>L</kbd> special shot once the gauge is full. Every touch fills the gauge. Controller: A jump, X kick, B special. On touch screens use the buttons.</p>`;
  }

  function hsOver(sh, S, plan, seats, me) {
    const m = plan.meta || {}, myT = me & 1, won = S.win === myT, sc = S.sc, online = plan.online;
    const line = `<p class="hs-op">${esc(S.cfg.names[0])} ${sc[0]} : ${sc[1]} ${esc(S.cfg.names[1])}</p>`;
    if (online) return `<div class="hs-oc"><h3 class="hs-oh">${won ? 'You win!' : esc(S.cfg.names[S.win]) + ' wins'}</h3>${line}<div class="hs-ob">${sh.endButtons()}</div></div>`;
    const diff = sc[myT] - sc[1 - myT];
    if (m.mode === 'arcade') {
      const run = m.run;
      if (won) {
        const gain = 100 * (run.idx + 1) + diff * 25 + Math.round(S.clock) * 2;
        run.pts += gain; run.won = 1;
        sh.snd('win');
        if (run.idx >= 6) {
          const total = Math.max(0, run.pts - run.cont * 150);
          sh.api.submit(total);
          return `<div class="hs-oc"><h3 class="hs-oh">Champion!</h3>${line}<p class="hs-op">You beat all seven rivals.</p>${sh.stats([['Score', total], ['Continues', run.cont]])}<div class="hs-ob">${sh.btn('rematch', 'New run')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
        }
        return `<div class="hs-oc"><h3 class="hs-oh">Victory!</h3>${line}<p class="hs-op">+${gain} points. Next: ${HS_CH[run.order[run.idx + 1]].name} (${run.idx + 2} of 7).</p><div class="hs-ob">${sh.btn('rematch', 'Next match')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
      }
      run.won = 0; run.cont++;
      return `<div class="hs-oc"><h3 class="hs-oh">Defeated</h3>${line}<p class="hs-op">Continue costs 150 points off your final score.</p><div class="hs-ob">${sh.btn('rematch', 'Continue')}${sh.btn('menu', 'Quit', 'alt')}</div></div>`;
    }
    if (m.mode === 'tour') {
      const run = m.run, rd = [{ a: S.cfg.chars[0], b: S.cfg.chars[1], sa: sc[0], sb: sc[1], w: S.win, me: 1 }];
      const nxt = [run.alive[0]];
      for (let i = 2; i < run.alive.length; i += 2) { const r = hsSimOther(run.alive[i], run.alive[i + 1]); rd.push(r); nxt.push(r.w === 0 ? r.a : r.b); }
      run.log.push(rd);
      if (won) {
        run.alive = nxt; run.round++; run.won = 1;
        if (run.round >= 3) {
          const total = 1000 + diff * 40;
          sh.api.submit(total); sh.snd('win');
          return `<div class="hs-oc"><h3 class="hs-oh">Tournament champion!</h3>${line}${hsBracket(run)}<div class="hs-ob">${sh.btn('rematch', 'New tournament')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
        }
        return `<div class="hs-oc"><h3 class="hs-oh">Round won!</h3>${line}${hsBracket(run)}<div class="hs-ob">${sh.btn('rematch', 'Next round')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
      }
      run.won = 0; sh.api.submit(run.round * 250 + Math.max(0, diff + 3) * 10);
      return `<div class="hs-oc"><h3 class="hs-oh">Knocked out</h3>${line}${hsBracket(run)}<div class="hs-ob">${sh.btn('rematch', 'New tournament')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
    }
    if (m.mode === 'surv') {
      const run = m.run;
      if (won) { run.pts += 100 + run.round * 40 + diff * 20; run.goals += sc[myT]; run.round++; run.won = 1; sh.snd('win'); return `<div class="hs-oc"><h3 class="hs-oh">Round ${run.round} cleared</h3>${line}${sh.stats([['Score', run.pts], ['Lives', '♥'.repeat(run.lives)]])}<div class="hs-ob">${sh.btn('rematch', 'Next round')}${sh.btn('menu', 'Quit', 'alt')}</div></div>`; }
      run.lives--; run.won = 0; run.goals += sc[myT];
      if (run.lives <= 0) { run.dead = 1; sh.api.submit(run.pts); return `<div class="hs-oc"><h3 class="hs-oh">Game over</h3>${line}${sh.stats([['Rounds', run.round], ['Score', run.pts]])}<div class="hs-ob">${sh.btn('rematch', 'Try again')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`; }
      return `<div class="hs-oc"><h3 class="hs-oh">Round lost</h3>${line}${sh.stats([['Score', run.pts], ['Lives', '♥'.repeat(run.lives)]])}<div class="hs-ob">${sh.btn('rematch', 'Retry round')}${sh.btn('menu', 'Quit', 'alt')}</div></div>`;
    }
    if (won) sh.api.submit(Math.max(1, (S.cfg.lvl + 1) * 100 + diff * 30 + Math.round(S.clock)));
    return `<div class="hs-oc"><h3 class="hs-oh">${won ? 'You win!' : 'You lose'}</h3>${line}<div class="hs-ob">${sh.endButtons()}</div></div>`;
  }

  const HS_PAD = [{ s: 'l', b: 1, t: '◀', c: 'mv' }, { s: 'l', b: 2, t: '▶', c: 'mv' }, { s: 'r', b: 16, t: 'POWER', c: 'gold' }, { s: 'r', b: 8, t: 'KICK', c: 'big' }, { s: 'r', b: 4, t: 'JUMP', c: 'big' }];

  const HS_G = {
    id: 'head-soccer', accent: '#ff7a1a', W: HS.W, H: HS.H, hz: 120, snapMs: 33, delay: 100,
    defaults: { char: 0, opp: -1, cpu: 2, time: 60, items: 1, stage: 0 },
    keymap: { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4, KeyX: 8, KeyK: 8, KeyJ: 8, KeyZ: 16, KeyL: 16, KeyC: 16 },
    pad: HS_PAD, sounds: hsSnd, sndGap: { head: 50, kick: 60, swing: 90, bounce: 60, land: 90, post: 100, jump: 80 },
    room: () => ({ title: 'Head Soccer', sizes: [2], defaultSize: 2, min: 2, max: 2, bots: true }),
    hello: sh => ({ c: sh.opt.char }),
    newSim: hsNew, step: hsStep, ai: hsAI, makeVis: hsVis, vis: hsVisStep, event: hsEvent, render: hsRender,
    pack(S) {
      const b = S.ball, d = [['ready', 'play', 'goal', 'over', 'sd'].indexOf(S.phase), S.sc[0], S.sc[1], Math.round(S.clock * 10), S.over, S.win, Math.round(S.pt * 100), S.last, Math.round(b.vx), Math.round(b.vy), b.fx, Math.round(b.ft * 100), Math.round(b.rot * 100), S.sd, Math.round(S.shake * 100)];
      for (const p of S.pl) d.push(Math.round(p.vx), Math.round(p.vy), p.kt < 0 ? -1 : Math.round(p.kt * 1000), p.kp, Math.round(p.g), Math.round(p.fr * 100), Math.round(p.sp * 100), Math.round(p.jb * 100), Math.round(p.bg * 100), Math.round(p.st * 100), Math.round(p.bl * 100));
      for (const it of S.items) d.push(it.k, Math.round(it.x), Math.round(it.y), Math.round(it.t * 10), it.id);
      return { a: [b.x, b.y, S.pl[0].x, S.pl[0].y, S.pl[1].x, S.pl[1].y, b.r], d };
    },
    unpack(S, a, d) {
      const b = S.ball;
      b.px = b.x = a[0]; b.py = b.y = a[1]; b.r = a[6];
      S.pl.forEach((p, i) => { p.px = p.x = a[2 + i * 2]; p.py = p.y = a[3 + i * 2]; });
      S.phase = ['ready', 'play', 'goal', 'over', 'sd'][d[0]] || 'play';
      S.sc = [d[1], d[2]]; S.clock = d[3] / 10; S.over = d[4]; S.win = d[5]; S.pt = d[6] / 100; S.last = d[7]; b.vx = d[8]; b.vy = d[9]; b.fx = d[10]; b.ft = d[11] / 100; b.rot = d[12] / 100; S.sd = d[13]; S.shake = d[14] / 100;
      S.pl.forEach((p, i) => { const o = 15 + i * 11; p.vx = d[o]; p.vy = d[o + 1]; p.kt = d[o + 2] < 0 ? -1 : d[o + 2] / 1000; p.kp = d[o + 3]; p.g = d[o + 4]; p.fr = d[o + 5] / 100; p.sp = d[o + 6] / 100; p.jb = d[o + 7] / 100; p.bg = d[o + 8] / 100; p.st = d[o + 9] / 100; p.bl = d[o + 10] / 100; });
      S.items = [];
      for (let o = 37; o + 4 < d.length + 0; o += 5) S.items.push({ k: d[o], x: d[o + 1], y: d[o + 2], t: d[o + 3] / 10, id: d[o + 4] });
    },
    result: S => S.over,
    scoreText: S => S.sc[0] + ' : ' + S.sc[1],
    resumeInfo: S => `Saved match: ${S.sc[0]} : ${S.sc[1]}, ${Math.ceil(S.clock)} s left.`,
    onlinePlan(sh, r) {
      const used = new Set(), seats = [];
      const hostChar = sh.opt.char; used.add(hostChar);
      const chars = [hostChar];
      for (let i = 1; i < 2; i++) {
        const p = r.players[i];
        let c = p && sh.picks[p.id] && typeof sh.picks[p.id].c === 'number' ? sh.picks[p.id].c : -1;
        if (c < 0 || c >= HS_CH.length || used.has(c)) c = pick(HS_CH.map((_, k) => k).filter(k => !used.has(k)));
        used.add(c); chars.push(c);
      }
      for (let i = 0; i < 2; i++) { const p = r.players[i]; seats.push(p ? { kind: 'human', name: p.name, id: p.id } : { kind: 'cpu', name: HS_CH[chars[i]].name + ' (bot)', lvl: sh.opt.cpu }); }
      return { cfg: { time: sh.opt.time, items: !!sh.opt.items, chars, names: seats.map(s => s.name), stage: sh.opt.stage, humanTeam: null, lvl: sh.opt.cpu, goalTarget: 0 }, seats, meta: { mode: 'online' } };
    },
    rematchPlan(sh, plan, S) {
      const m = plan.meta || {};
      if (m.mode === 'arcade') {
        const run = m.run;
        if (run.won) { if (run.idx >= 6) return hsNewArcade(sh); run.idx++; run.won = 0; }
        return hsPlanArcade(sh, run);
      }
      if (m.mode === 'tour') {
        if (m.run.won && m.run.round < 3) return hsPlanTour(sh, m.run);
        return hsNewTour(sh);
      }
      if (m.mode === 'surv') {
        const run = m.run;
        if (run.dead) return hsPlanSurv(sh, { round: 0, lives: 3, pts: 0, goals: 0, prev: -1 });
        return hsPlanSurv(sh, run);
      }
      if (m.mode === 'vs') return hsPlanVs(sh);
      return Object.assign({}, plan, { seats: plan.seats.map(s => Object.assign({}, s)) });
    },
    begin(sh, S, V, resumed) { if (resumed) { S.phase = 'ready'; S.pt = 1.6; } },
    overHtml: hsOver,
    menu: hsMenu,
    menuDone(sh, el) { el.querySelectorAll('canvas[data-c]').forEach(cv => drawCharIcon(cv, HS_CH[+cv.dataset.c])); },
    act(sh, a) {
      if (a === 'arcade') sh.begin(hsNewArcade(sh));
      else if (a === 'tour') sh.begin(hsNewTour(sh));
      else if (a === 'surv') sh.begin(hsPlanSurv(sh, { round: 0, lives: 3, pts: 0, goals: 0, prev: -1 }));
      else if (a === 'vs') sh.begin(hsPlanVs(sh));
    },
    reg: {
      title: 'Head Soccer', tint: '#ff7a1a',
      blurb: 'Big-headed footballers, 60-second matches, charged special shots. Arcade, tournament, survival and online 1v1.',
      help: '<kbd>←</kbd> <kbd>→</kbd> run · <kbd>↑</kbd>/<kbd>Space</kbd> jump · <kbd>X</kbd> kick · <kbd>Z</kbd> special shot (gauge full) · touch buttons · gamepad A / X / B',
      width: 960, format: v => v + ' pts', better: 'high',
      icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="24" r="14"/><circle cx="25" cy="22" r="2" fill="currentColor"/><circle cx="35" cy="22" r="2" fill="currentColor"/><path d="M24 29q6 5 12 0"/><path d="M20 40l-6 14M40 40l8 14"/><circle cx="52" cy="50" r="6"/></svg>'
    }
  };
  register(HS_G);
})();
