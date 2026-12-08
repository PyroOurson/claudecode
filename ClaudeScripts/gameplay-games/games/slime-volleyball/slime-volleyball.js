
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

  const SVC = { GY: 400, K: .5, NX0: 480, NX1: 520, NTOP: 140, NBOUNCE: 130, MVX: 15, MVY: 22, FUDGE: 5, SR: 100, BR: 25, LIM: [[50, 445], [555, 950]] };
  const SV_AI = [
    { name: 'Rookie Slime', short: 'Rookie', col: '#7fd1ff', tag: 'Slow and sloppy' },
    { name: 'Pathetic White Slime', short: 'Pathetic White', col: '#ffffff', tag: 'The classic first opponent' },
    { name: 'Angry Red Slime', short: 'Angry Red', col: '#e5231f', tag: 'Fast and mean' },
    { name: 'Slime Master', short: 'Slime Master', col: '#1b1b22', tag: 'The legendary one' },
    { name: 'Hardest', short: 'Hardest', col: '#7c1fd6', tag: 'Reads every bounce' }
  ];
  const SV_COLS = ['#27c24c', '#3b82f6', '#a855f7', '#f59e0b', '#ec4899', '#14b8a6'];
  const SV_STAGES = [
    { name: 'Sky', sky: ['#4aa8ff', '#b9e6ff'], ground: '#e0bd78', gdark: '#b5935a', txt: '#3b2a10', ball: '#ffe94d' },
    { name: 'Cave', sky: ['#143018', '#2a5a2f'], ground: '#4a4a52', gdark: '#2e2e35', txt: '#ffffff', ball: '#9ab4ff' },
    { name: 'Sunset', sky: ['#5a2d6e', '#ff9a56'], ground: '#7a5a46', gdark: '#4d3829', txt: '#ffffff', ball: '#ffffff' }
  ];

  const svServe = (S, team) => {
    S.ball = { x: team ? 800 : 200, y: 356, vx: 0, vy: 0, px: team ? 800 : 200, py: 356 };
    S.sl.forEach((s, i) => {
      const t = i & 1, k = i >> 1;
      s.x = s.px = t ? [800, 620][k] : [200, 380][k]; s.y = s.py = 0; s.vx = 0; s.vy = 0;
    });
    S.serve = team;
  };
  function svNew(cfg) {
    const S = { cfg, n: cfg.n, sl: [], ball: null, sc: [0, 0], serve: 0, phase: 'ready', pt: 1.3, over: 0, win: -1, last: -1, pm: [], rally: 0, hits: 0, tt: 0 };
    for (let i = 0; i < cfg.n; i++) S.sl.push({ x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, jump: 0 });
    svServe(S, 0);
    return S;
  }
  function svCollide(S, s, i, emit) {
    const b = S.ball, dx = 2 * (b.x - s.x), dy = b.y - s.y, dist = Math.trunc(Math.sqrt(dx * dx + dy * dy));
    const dvx = b.vx - s.vx, dvy = b.vy - s.vy;
    if (dy > 0 && dist < SVC.BR + SVC.SR && dist > SVC.FUDGE) {
      b.x = s.x + Math.trunc(Math.trunc((SVC.SR + SVC.BR) / 2) * dx / dist);
      b.y = s.y + Math.trunc((SVC.SR + SVC.BR) * dy / dist);
      const something = Math.trunc((dx * dvx + dy * dvy) / dist);
      if (something <= 0) {
        b.vx += Math.trunc(s.vx - 2 * dx * something / dist);
        b.vy += Math.trunc(s.vy - 2 * dy * something / dist);
        b.vx = clamp(b.vx, -SVC.MVX, SVC.MVX); b.vy = clamp(b.vy, -SVC.MVY, SVC.MVY);
        emit([0, i, Math.min(1, (Math.abs(b.vx) + Math.abs(b.vy)) / 30)]);
        S.hits++;
      }
    }
  }
  function svStep(S, inp, dt, emit) {
    if (S.over) return;
    S.tt += dt;
    if (S.phase === 'ready') { S.pt -= dt; if (S.pt <= 0) { S.phase = 'play'; emit([5]); } return; }
    if (S.phase === 'point') {
      S.pt -= dt;
      if (S.pt <= 0) { svServe(S, S.last); S.phase = 'play'; S.rally = 0; S.hits = 0; }
      return;
    }
    const b = S.ball;
    b.px = b.x; b.py = b.y;
    for (let i = 0; i < S.n; i++) {
      const s = S.sl[i], m = inp[i] | 0, t = i & 1;
      s.px = s.x; s.py = s.y;
      const l = m & 1, r = m & 2;
      s.vx = l && r ? 0 : l ? -8 : r ? 8 : 0;
      if (s.y === 0 && (m & 4)) { s.vy = 31; emit([6, i]); }
      if (s.vx !== 0) s.x = clamp(s.x + s.vx, SVC.LIM[t][0], SVC.LIM[t][1]);
      if (s.vy !== 0 || s.y > 0) {
        s.vy -= 2; s.y += s.vy;
        if (s.y < 0) { s.y = 0; s.vy = 0; emit([7, i]); }
      }
    }
    b.vy -= 1;
    if (b.vy < -SVC.MVY) b.vy = -SVC.MVY;
    b.x += b.vx; b.y += b.vy;
    for (let i = 0; i < S.n; i++) svCollide(S, S.sl[i], i, emit);
    if (b.x < 15) { b.x = 15; b.vx = -b.vx; emit([2, 1]); }
    else if (b.x > 985) { b.x = 985; b.vx = -b.vx; emit([2, 1]); }
    if (b.x > SVC.NX0 && b.x < SVC.NX1 && b.y < SVC.NTOP) {
      if (b.vy < 0 && b.y > SVC.NBOUNCE) { b.vy *= -1; b.y = SVC.NBOUNCE; emit([1]); }
      else if (b.x < 500) { b.x = SVC.NX0; if (b.vx >= 0) b.vx = -b.vx; emit([1]); }
      else { b.x = SVC.NX1; if (b.vx <= 0) b.vx = -b.vx; emit([1]); }
    }
    if (b.y < 0) {
      b.y = 0;
      const w = b.x > 500 ? 0 : 1;
      S.sc[w]++; S.last = w;
      emit([3, w, b.x]);
      if (S.sc[w] >= S.cfg.win) { S.over = 1; S.win = w; emit([4, w]); }
      else { S.phase = 'point'; S.pt = .85; }
    }
  }

  const svMirror = (t, v) => t ? v : 1000 - v;
  function svLogicWhite(c, o) {
    const m = c.mem;
    if (c.bW < 500) m.state = -1;
    const xb = c.xBelow(125);
    let some;
    if (c.me.y > 0 && c.mW < 575) some = 0; else some = o.s0 + Math.trunc(o.s1 * Math.random());
    if (m.state !== -1 || (c.bVX === 0 && c.bW === 800)) {
      if (m.state === -1) {
        if (c.eW > 250) m.state = 0; else m.state = 1;
        if (Math.random() < .35) m.state = Math.trunc(2 * Math.random());
      }
      if (m.state === 0) { if (c.ball.y < 300 && c.ball.vy < -3) { c.toWall(); c.jump(); } }
      else if (m.state === 1) { if (c.ball.y < 300 && c.ball.vy < 0) { c.toNet(); c.jump(); } }
      return;
    }
    if (xb < 500) {
      if (Math.abs(c.mW - 666) < 20) c.stop(); else if (c.mW > 666) c.toNet(); else c.toWall();
      return;
    }
    if (Math.abs(c.mW - xb) < some) {
      if (c.me.y !== 0 || Math.random() < .3) return;
      const pj = () => { if (Math.random() <= o.j) c.jump(); };
      if ((c.mW >= 900 && c.bW > 830) || (c.mW <= 580 && c.bW < 530 && Math.abs(c.bW - c.mW) < 100)) pj();
      else if ((Math.pow(c.bW - c.mW, 2) * 2 + Math.pow(c.ball.y - c.me.y, 2) < 28900) && c.bW !== c.mW) pj();
      else if ((c.bVX * c.bVX + c.ball.vy * c.ball.vy < 20) && (c.bW - c.mW < 30) && c.bW !== c.mW) pj();
      else if (Math.abs(c.bW - c.mW) < 150 && c.ball.y > 50 && c.ball.y < 400 && Math.random() < o.p4) pj();
    }
    if (m.state === -1) {
      if (c.me.y === 0) {
        if (Math.abs(c.mW - xb) < some) c.stop();
        else if (xb + some < c.mW) c.toNet();
        else if (xb + some > c.mW) c.toWall();
      } else {
        if (c.mW < 575) return;
        if (c.mW > 900) { c.toWall(); return; }
        if (Math.abs(c.mW - c.bW) < some) c.stop();
        else if (c.bW < c.mW) c.toNet();
        else if (c.bW > c.mW) c.toWall();
      }
    }
  }
  function svLogicRed(c) {
    const m = c.mem;
    if (c.bW < 500) m.state = -1;
    const xb = c.xBelow(125);
    let some;
    if (c.me.y > 0 && c.mW < 575) some = 0; else some = 23 + Math.trunc(15 * Math.random());
    if (m.state !== -1 || (c.bVX === 0 && c.bW === 800)) {
      if (m.state === -1) {
        if (c.eW > 250) m.state = 0; else if (c.eW < 200) m.state = 1; else if (c.eW < 250) m.state = 2;
        if (Math.random() < .35) m.state = Math.trunc(3 * Math.random());
      }
      if (m.state === 0) { if (c.ball.y < 300 && c.ball.vy < -3) { c.toWall(); c.jump(); } }
      else if (m.state === 1) { if (c.ball.y < 300 && c.ball.vy < 0) { c.toNet(); c.jump(); } }
      else if (m.state === 2) {
        if (c.ball.vy > 12 && c.mW < 860) c.toWall();
        if (c.mW >= 860) c.stop();
        if (c.ball.vy === -3 && c.mW !== 800) c.jump();
        if (c.ball.vy < -12 && c.me.y !== 0 && c.mW >= 845) c.toNet();
      }
      return;
    }
    if (xb < 500) {
      if (Math.abs(c.mW - 800) < 20) c.stop(); else if (c.mW > 800) c.toNet(); else c.toWall();
      return;
    }
    if (Math.abs(c.mW - xb) < some) {
      if (c.me.y !== 0 || Math.random() < .3) return;
      const pj = () => { if (Math.random() <= .4) c.jump(); };
      if ((c.mW >= 900 && c.bW > 830) || (c.mW <= 580 && c.bW < 530 && Math.abs(c.bW - c.mW) < 100)) pj();
      else if ((Math.pow(c.bW - c.mW, 2) * 2 + Math.pow(c.ball.y - c.me.y, 2) < 28900) && c.bW !== c.mW) pj();
      else if ((c.bVX * c.bVX + c.ball.vy * c.ball.vy < 20) && (c.bW - c.mW < 30) && c.bW !== c.mW) pj();
      else if (Math.abs(c.bW - c.mW) < 150 && c.ball.y > 50 && c.ball.y < 400 && Math.random() < .5) pj();
    }
    if (m.state === -1) {
      if (c.me.y === 0) {
        if (Math.abs(c.mW - xb) < some) c.stop();
        else if (xb + some < c.mW) c.toNet();
        else if (xb + some > c.mW) c.toWall();
      } else {
        if (c.mW < 575) return;
        if (c.mW > 900) { c.toWall(); return; }
        if (Math.abs(c.mW - c.bW) < some) c.stop();
        else if (c.bW < c.mW) c.toNet();
        else if (c.bW > c.mW) c.toWall();
      }
    }
  }
  function svServeMaster(c) {
    const m = c.mem;
    if (m.state === -1) {
      if (Math.random() < .3) {
        if (c.eW < 30) m.state = 0; else if (c.eW > 200) m.state = 1; else m.state = 2;
      } else m.state = 2;
      if (Math.random() < .3) m.state = Math.trunc(Math.random() * 3);
    }
    if (m.state === 0 || m.state === 1) {
      const j = m.state === 0 ? 860 : 840;
      if (c.ball.vy > 12 && c.mW < j) c.toWall();
      if (c.mW > j) c.stop();
      if (c.ball.vy === -3 && c.mW !== 800) c.jump();
      if (m.state === 0 && c.ball.vy < -12 && c.me.y !== 0 && c.mW >= j - 15) c.toNet();
      if (c.bW < 700) m.state = -1;
    } else if (m.state === 2) {
      const limit = 770;
      if (c.ball.vy > 12 && c.mW > limit) c.toNet();
      if (c.mW <= limit) c.stop();
      if (c.ball.vy === -2 && c.mW !== 800) c.jump();
      if (c.me.y !== 0 && c.bW > 800) {
        m.state = 3;
        const prob = c.eW < 200 ? .7 : c.eW > 300 ? .3 : .5;
        if (Math.random() < prob) m.state++;
      }
    } else if (m.state === 3) {
      const limit = 585;
      if (c.mW > limit) c.toNet();
      if (c.mW <= limit) c.stop();
      if (c.bW <= 730) c.jump();
      if (c.bW < 540) m.state = -1;
    } else if (m.state === 4) {
      const limit = 585;
      if (c.mW > limit) c.toNet();
      if (c.mW <= limit) c.stop();
      if (c.bW <= 730) c.jump();
      if (c.bW < 600) c.toWall();
      if (c.bW < 580) c.stop();
      if (c.bW < 540) m.state = -1;
    }
  }
  function svLogicMaster(c) {
    const m = c.mem;
    if (m.state !== -1 || (c.bW === 800 && c.bVX === 0)) { svServeMaster(c); return; }
    if (c.bW < 500) m.state = -1;
    const xb = c.xBelowMe(c.me.y + c.me.vy + 30);
    const some = xb < 600 ? 0 : xb < 700 ? 10 : 20;
    if (xb < 450) {
      if (Math.abs(c.mW - 666) < 10) c.stop(); else if (666 < c.mW) c.toNet(); else if (666 > c.mW) c.toWall();
    } else if (Math.abs(c.mW - xb - some) < 10) c.stop();
    else if (xb + some < c.mW) c.toNet();
    else if (xb + some > c.mW) c.toWall();
    if ((c.mW <= 900 || Math.random() >= .4) && xb >= 620 && (c.ball.y >= 130 || c.ball.vy >= 0) && Math.random() >= .6) {
      if ((c.mW >= 900 && c.bW > 830) || (c.mW <= 580 && c.bW < 530 && Math.abs(c.bW - c.mW) < 100)) c.jump();
      else if (c.bW !== c.mW && Math.pow(c.bW - c.mW, 2) * 2 + Math.pow(c.ball.y - c.me.y, 2) < 185 * 185) c.jump();
      else if (c.bW !== c.mW && c.bVX * c.bVX + c.ball.vy * c.ball.vy < 20 && c.bW - c.mW < 30) c.jump();
      else if (Math.abs(c.bW - c.mW) < 150) { if (c.ball.y > 50 && c.ball.y < 250) c.jump(); }
    }
  }
  function svHardest(S, i, mem) {
    const t = i & 1, me = S.sl[i];
    if ((mem.tk = (mem.tk || 0) - 1) > 0) return mem.hm | 0;
    mem.tk = 3;
    const B0 = simBelief(svStep, S, i, mem, 3, 0, 3, 'sl', (B, j) => { const s = B.sl[j]; return s.vx < 0 ? 1 : s.vx > 0 ? 2 : 0; });
    const H = mem.hist, n = B0.sl.length, inp = new Array(n).fill(0);
    if (B0.phase !== 'play') { H[H.length - 1].m = 0; return mem.hm = 0; }
    let ex = 0, en = 0;
    for (let j = 0; j < n; j++) if ((j & 1) !== t) { ex += B0.sl[j].x; en++; B0.sl[j].y = -5000; B0.sl[j].vy = 0; } else if (j !== i) { B0.sl[j].y = -5000; B0.sl[j].vy = 0; }
    ex /= en || 1;
    const b0 = B0.ball, mine = t ? b0.x > 500 : b0.x < 500, coming = t ? b0.vx > 0 : b0.vx < 0;
    const L = t ? 2 : 1, R = t ? 1 : 2;
    if (!mine && !coming) {
      const home = t ? 730 : 270, d = home - me.x, m = Math.abs(d) < 12 ? 0 : d > 0 ? 2 : 1;
      H[H.length - 1].m = m; return mem.hm = m;
    }
    const sc0 = B0.sc[0] + B0.sc[1];
    let best = -1e9, bm = 0;
    const DUR = [6, 14, 26, 60], JMP = [-1, 0, 4, 9, 15, 23];
    for (let mv = 0; mv < 3; mv++) {
      const bit = mv === 0 ? 0 : mv === 1 ? L : R;
      for (let di = 0; di < (mv ? DUR.length : 1); di++) {
        const dur = DUR[di];
        for (let ji = 0; ji < JMP.length; ji++) {
          const ja = JMP[ji], B = simCopy(B0), b = B.ball;
          let k = 0, v = 0, cross = -1, hit = 0;
          const h0 = B.hits, me2 = B.sl[i];
          for (; k < 120; k++) {
            inp[i] = (k < dur ? bit : 0) | (ja >= 0 && k >= ja && k < ja + 2 ? 4 : 0);
            svStep(B, inp, 0, simMute);
            if (cross < 0 && (t ? b.x < 475 : b.x > 525)) { cross = k; me2.y = -5000; me2.vy = 0; inp[i] = 0; }
            if (B.sc[0] + B.sc[1] !== sc0 || B.phase !== 'play') break;
          }
          hit = B.hits - h0;
          if (B.sc[0] + B.sc[1] === sc0) v = cross >= 0 ? 300 : -200;
          else if (B.last === t) {
            const need = Math.abs(b.x - ex) / 8, air = k - Math.max(0, cross);
            v = 1000 + 40 * clamp(need - air + 9, -25, 25) - air * 2 - hit * 6;
          } else v = -10000 + k * 4 + hit * 30;
          v -= (ja >= 0 ? 1.5 : 0) + (bit ? .5 : 0);
          if (v > best) { best = v; bm = (0 < dur ? bit : 0) | (ja === 0 ? 4 : 0); }
        }
      }
    }
    H[H.length - 1].m = bm;
    return mem.hm = bm;
  }
  function svAI(S, i, mem, dt, seat) {
    const lvl = seat.lvl == null ? 2 : seat.lvl, t = i & 1, me = S.sl[i], ball = S.ball;
    if (S.phase !== 'play') { mem.hist = null; mem.tk = 0; mem.hm = 0; return 0; }
    if (lvl >= 4 && S.n === 2) return svHardest(S, i, mem);
    if (mem.state === undefined) { mem.state = -1; mem.mv = 0; mem.age = 0; }
    const M = v => svMirror(t, v);
    let bx = ball.x, by = ball.y, bvx = ball.vx, bvy = ball.vy;
    if (lvl === 0) {
      mem.age = (mem.age || 0) - 1;
      if (mem.age <= 0 || !mem.snap) { mem.age = 11; mem.snap = { x: ball.x, y: ball.y, vx: ball.vx, vy: ball.vy }; }
      else { mem.snap.x += mem.snap.vx; mem.snap.y += mem.snap.vy; mem.snap.vy -= 1; }
      bx = mem.snap.x; by = mem.snap.y; bvx = mem.snap.vx; bvy = mem.snap.vy;
    }
    const ballM = { y: by, vy: bvy };
    const enemies = S.sl.filter((_, k) => (k & 1) !== t);
    const e = enemies[0];
    const c = {
      mem, me, ball: ballM, mW: M(me.x), bW: M(bx), bVX: t ? bvx : -bvx, eW: t ? e.x : 1000 - e.x,
      toNet() { mem.mv = 1; }, toWall() { mem.mv = 2; }, stop() { mem.mv = 0; }, jump() { mem.jmp = true; },
      xBelow(limit) {
        let y = ballM.y, vy = ballM.vy, n = 0;
        for (; n < 400; n++) { vy--; y += vy; if (y <= limit) break; }
        let w = c.bW, v = c.bVX;
        for (let k = 0; k < n; k++) { w += v; if (w < 0) { w = 0; v = -v; } else if (w > 1000) { w = 1000; v = -v; } }
        return w;
      },
      xBelowMe(limit) {
        let y = ballM.y, vy = ballM.vy, w = c.bW, v = c.bVX;
        for (let k = 0; k < 400; k++) {
          vy--; y += vy;
          if (y <= limit) return w;
          w += v;
          if (w <= 0) { w = 0; v = -v; } else if (w >= 1000) { w = 1000; v = -v; }
        }
        return w;
      }
    };
    mem.jmp = false;
    let primary = true;
    if (S.n > 2) {
      const mates = S.sl.map((s, k) => k).filter(k => (k & 1) === t);
      const land = c.bW < 500 ? 666 : c.xBelow(125);
      let best = -1, bd = 1e9;
      for (const k of mates) { const d = Math.abs(M(S.sl[k].x) - land) + (k === i ? -6 : 0); if (d < bd) { bd = d; best = k; } }
      primary = best === i;
      if (!primary) {
        const other = S.sl[best], tgt = M(other.x) < 760 ? 910 : 640;
        mem.mv = Math.abs(c.mW - tgt) < 22 ? 0 : tgt < c.mW ? 1 : 2;
        const dxm = Math.abs(c.bW - c.mW);
        if (me.y === 0 && dxm < 90 && by < 230 && by > 40 && bvy < 0 && c.bW > 500) mem.jmp = true;
      }
    }
    if (primary) {
      if (lvl <= 1) svLogicWhite(c, lvl === 0 ? { s0: 45, s1: 40, j: .5, p4: .4 } : { s0: 25, s1: 10, j: .85, p4: .666 });
      else if (lvl === 2) svLogicRed(c);
      else svLogicMaster(c);
    }
    let m = 0;
    if (mem.mv === 1) m |= t ? 1 : 2; else if (mem.mv === 2) m |= t ? 2 : 1;
    if (mem.jmp) m |= 4;
    return m;
  }
  function svVis(S) {
    return { parts: [], rot: 0, ptxt: '', ptT: 0, pw: -1, pupil: [], shake: 0, conf: [], bgc: null, bgk: -1, bsc: 0, hitFlash: [0, 0, 0, 0], txtT: 0, readyT: 0 };
  }
  function svEvent(V, S, e, sh) {
    const k = e[0];
    if (k === 0) {
      const v = e[2];
      sh.snd('hit', v);
      const s = S.sl[e[1]]; if (s) { V.hitFlash[e[1]] = .18; for (let j = 0; j < 5; j++) V.parts.push({ x: S.ball.x, y: S.ball.y, vx: rnd(-90, 90), vy: rnd(60, 220) * v, life: rnd(.25, .5), c: '#fff', s: rnd(2, 4.5) }); }
    } else if (k === 1) sh.snd('net');
    else if (k === 2) sh.snd('wall');
    else if (k === 3) {
      sh.snd('floor');
      V.pw = e[1]; V.ptT = .85;
      for (let j = 0; j < 14; j++) V.parts.push({ x: e[2], y: 0, vx: rnd(-160, 160), vy: rnd(40, 240), life: rnd(.3, .7), c: SV_STAGES[S.cfg.stage || 0].gdark, s: rnd(2.5, 6) });
    } else if (k === 4) { sh.snd(S.cfg.humanTeam === e[1] || S.cfg.humanTeam == null ? 'win' : 'lose'); for (let j = 0; j < 90; j++) V.conf.push({ x: rnd(0, 1000), y: rnd(-80, 0), vx: rnd(-40, 40), vy: rnd(60, 190), r: rnd(0, 6), c: pick(['#ffd23f', '#ff5d73', '#4cc9f0', '#7ae582', '#fff']), s: rnd(5, 9) }); }
    else if (k === 5) sh.snd('go');
    else if (k === 6) sh.snd('jump');
    else if (k === 7) { const s = S.sl[e[1]]; if (s) for (let j = 0; j < 4; j++) V.parts.push({ x: s.x + rnd(-40, 40), y: 2, vx: rnd(-50, 50), vy: rnd(10, 60), life: rnd(.2, .4), c: SV_STAGES[S.cfg.stage || 0].gdark, s: rnd(2, 4) }); }
  }
  function svVisStep(V, S, dt) {
    V.rot += S.ball.vx * dt * 3;
    for (let i = 0; i < 4; i++) if (V.hitFlash[i] > 0) V.hitFlash[i] -= dt;
    if (V.ptT > 0) V.ptT -= dt;
    for (let i = V.parts.length - 1; i >= 0; i--) { const p = V.parts[i]; p.life -= dt; if (p.life <= 0) { V.parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 600 * dt; if (p.y < 0) { p.y = 0; p.vy = 0; } }
    for (let i = V.conf.length - 1; i >= 0; i--) { const p = V.conf[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6; if (p.y > 520) V.conf.splice(i, 1); }
  }

  const svBgCache = {};
  function svBg(sh, st) {
    const sc = Math.min(2, sh.scale()), key = st + '@' + sc;
    if (svBgCache[key]) return svBgCache[key];
    const c = document.createElement('canvas'); c.width = 1000 * sc; c.height = 500 * sc;
    const g = c.getContext('2d'); g.scale(sc, sc);
    const T = SV_STAGES[st], GY = SVC.GY;
    const gr = g.createLinearGradient(0, 0, 0, GY); gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]);
    g.fillStyle = gr; g.fillRect(0, 0, 1000, GY);
    const R = (() => { let s = 7 + st * 13; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    if (st === 0) {
      g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(850, 80, 42, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,246,176,.25)'; g.beginPath(); g.arc(850, 80, 70, 0, TAU); g.fill();
      for (let i = 0; i < 7; i++) {
        const x = R() * 1000, y = 40 + R() * 170, s = .6 + R() * .9;
        g.fillStyle = 'rgba(255,255,255,.88)';
        for (const [dx, dy, r] of [[0, 0, 26], [28, -8, 32], [60, 0, 24], [30, 8, 26]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill(); }
      }
      g.fillStyle = '#3f9d5a'; g.beginPath(); g.moveTo(0, GY); for (let x = 0; x <= 1000; x += 20) g.lineTo(x, GY - 60 - Math.sin(x / 130) * 26 - Math.sin(x / 47) * 7); g.lineTo(1000, GY); g.fill();
      g.fillStyle = '#2f7f47'; g.beginPath(); g.moveTo(0, GY); for (let x = 0; x <= 1000; x += 20) g.lineTo(x, GY - 26 - Math.sin(x / 90 + 2) * 16); g.lineTo(1000, GY); g.fill();
    } else if (st === 1) {
      g.fillStyle = '#0c2010';
      for (let i = 0; i < 16; i++) { const x = i * 66 + R() * 30, h = 30 + R() * 90; g.beginPath(); g.moveTo(x - 22, 0); g.lineTo(x + 22, 0); g.lineTo(x + R() * 8 - 4, h); g.fill(); }
      for (const tx of [150, 850]) {
        const gl = g.createRadialGradient(tx, 150, 4, tx, 150, 150); gl.addColorStop(0, 'rgba(255,190,80,.8)'); gl.addColorStop(1, 'rgba(255,150,40,0)');
        g.fillStyle = gl; g.fillRect(tx - 150, 0, 300, 400);
        g.fillStyle = '#5a3b1e'; g.fillRect(tx - 5, 160, 10, 80); g.fillStyle = '#ffb340'; g.beginPath(); g.ellipse(tx, 150, 11, 20, 0, 0, TAU); g.fill();
      }
      g.fillStyle = '#17331a'; g.beginPath(); g.moveTo(0, GY); for (let x = 0; x <= 1000; x += 25) g.lineTo(x, GY - 50 - R() * 40); g.lineTo(1000, GY); g.fill();
    } else {
      g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(500, GY - 40, 90, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,226,138,.25)'; g.beginPath(); g.arc(500, GY - 40, 150, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)';
      for (let i = 0; i < 5; i++) { const y = 70 + i * 36, x = R() * 700; g.fillRect(x, y, 200 + R() * 200, 6); }
      g.fillStyle = '#2d1738';
      for (const px of [90, 910]) {
        g.fillRect(px - 5, GY - 180, 10, 180);
        for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(px, GY - 180); const an = -Math.PI + a * .6 + (px > 500 ? 0 : -.3); g.quadraticCurveTo(px + Math.cos(an) * 60, GY - 230 + Math.sin(an) * 20, px + Math.cos(an) * 110, GY - 170 + Math.abs(Math.sin(an)) * 40); g.lineWidth = 7; g.strokeStyle = '#2d1738'; g.stroke(); }
      }
      g.fillStyle = '#3c2148'; g.beginPath(); g.moveTo(0, GY); for (let x = 0; x <= 1000; x += 20) g.lineTo(x, GY - 28 - Math.sin(x / 100) * 16); g.lineTo(1000, GY); g.fill();
    }
    const gg = g.createLinearGradient(0, GY, 0, 500); gg.addColorStop(0, T.ground); gg.addColorStop(1, T.gdark);
    g.fillStyle = gg; g.fillRect(0, GY, 1000, 100);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, GY, 1000, 3);
    g.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(R() * 1000, GY + 8 + R() * 90, 1 + R() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(500, GY + 3); g.lineTo(500, GY + 3); g.stroke(); g.setLineDash([]);
    svBgCache[key] = c;
    return c;
  }

  function svDrawSlime(c, S, V, i, al) {
    const s = S.sl[i], t = i & 1, cols = S.cfg.cols, col = cols[i] || '#3c3';
    const x = lerp(s.px, s.x, al), y = lerp(s.py, s.y, al), X = x, Y = SVC.GY - y * SVC.K, r = 50;
    const sq = clamp(s.vy * .0028, -.07, .09);
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(X, SVC.GY + 4, r * (1 - Math.min(.5, y / 420)), 6, 0, 0, TAU); c.fill();
    c.save(); c.translate(X, Y); c.scale(1 - sq * .7, 1 + sq);
    const gr = c.createRadialGradient(-r * .3, -r * .55, 4, 0, -r * .15, r * 1.1);
    gr.addColorStop(0, hex(col, .45)); gr.addColorStop(.55, col); gr.addColorStop(1, hex(col, -.35));
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, Math.PI, TAU); c.closePath(); c.fill();
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(0,0,0,.45)'; c.stroke();
    if (V.hitFlash[i] > 0) { c.fillStyle = `rgba(255,255,255,${V.hitFlash[i] * 2.2})`; c.beginPath(); c.arc(0, 0, r, Math.PI, TAU); c.closePath(); c.fill(); }
    const dir = t ? -1 : 1, ex = dir * r * .5, ey = -r * .5;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, r / 4, 0, TAU); c.fill(); c.lineWidth = 1.4; c.strokeStyle = 'rgba(0,0,0,.5)'; c.stroke();
    const bx = lerp(S.ball.px, S.ball.x, al), by = lerp(S.ball.py, S.ball.y, al);
    let dx = bx - (x + dir * r * .5), dy = (y + r) - by * 1;
    dx = bx - (x + ex); dy = ((Y + ey) - (SVC.GY - by * SVC.K)) * 2;
    const dd = Math.hypot(dx, dy) || 1, po = r / 8;
    c.fillStyle = '#111'; c.beginPath(); c.arc(ex + po * dx / dd, ey + po * dy / dd * 1, r / 8, 0, TAU); c.fill();
    c.restore();
  }
  function svDrawBall(c, S, V, sh, al) {
    const b = S.ball, x = lerp(b.px, b.x, al), y = lerp(b.py, b.y, al), X = x, Y = SVC.GY - y * SVC.K, R = 14.5;
    const h = Math.min(1, y / 900);
    c.fillStyle = `rgba(0,0,0,${.22 - h * .12})`; c.beginPath(); c.ellipse(X, SVC.GY + 5, R * (1 - h * .5), 3.5 * (1 - h * .4), 0, 0, TAU); c.fill();
    c.save(); c.translate(X, Y); c.rotate(V.rot);
    const T = SV_STAGES[S.cfg.stage || 0];
    const gr = c.createRadialGradient(-R * .35, -R * .4, 2, 0, 0, R * 1.1); gr.addColorStop(0, hex(T.ball.length === 7 ? T.ball : '#ffe94d', .55)); gr.addColorStop(.6, T.ball); gr.addColorStop(1, hex(T.ball, -.3));
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(40,30,0,.5)'; c.lineWidth = 1.4;
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.beginPath(); c.arc(-R * 1.05, 0, R * .95, -.9, .9); c.stroke();
    c.beginPath(); c.arc(R * 1.05, 0, R * .95, Math.PI - .9, Math.PI + .9); c.stroke();
    c.beginPath(); c.moveTo(-R * .6, -R * .8); c.quadraticCurveTo(0, -R * .1, R * .6, -R * .8); c.stroke();
    c.restore();
  }
  function svRender(c, S, V, sh) {
    const al = sh.alpha == null ? 1 : sh.alpha, st = S.cfg.stage || 0, T = SV_STAGES[st];
    c.drawImage(svBg(sh, st), 0, 0, 1000, 500);
    const sc = S.sc, win = S.cfg.win;
    for (let t = 0; t < 2; t++) for (let k = 0; k < win; k++) {
      const x = t ? 1000 - 30 - k * 36 : 30 + k * 36;
      c.beginPath(); c.arc(x, 28, 12, 0, TAU);
      if (k < sc[t]) { c.fillStyle = '#ffd62a'; c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,.55)'; c.stroke(); }
      else { c.fillStyle = 'rgba(0,0,0,.15)'; c.fill(); c.lineWidth = 2; c.strokeStyle = T.txt === '#ffffff' ? 'rgba(255,255,255,.8)' : 'rgba(0,0,0,.6)'; c.stroke(); }
    }
    const nm = S.cfg.names;
    txt(c, nm[0] || '', 30, 58, 15, T.txt === '#ffffff' ? '#fff' : '#fff', 'left', 900, 'rgba(0,0,0,.5)');
    txt(c, nm[1] || '', 970, 58, 15, '#fff', 'right', 900, 'rgba(0,0,0,.5)');
    c.fillStyle = 'rgba(20,20,30,.75)'; c.fillRect(496, SVC.GY - 52, 8, 52); c.beginPath(); c.arc(500, SVC.GY - 52, 4.2, 0, TAU); c.fill();
    c.fillStyle = '#fff';
    c.fillRect(498, SVC.GY - 52, 4, 52);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(500, SVC.GY - 52, 2.2, 0, TAU); c.fill();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(500, SVC.GY - 52, 2, 52);
    for (let i = 0; i < S.n; i++) svDrawSlime(c, S, V, i, al);
    svDrawBall(c, S, V, sh, al);
    for (const p of V.parts) { c.globalAlpha = clamp(p.life * 3, 0, 1); c.fillStyle = p.c; c.beginPath(); c.arc(p.x, SVC.GY - p.y * SVC.K, p.s, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    const me = sh.get().me, mi = S.sl[me];
    if (mi && S.phase !== 'over') {
      const x = lerp(mi.px, mi.x, al), y = lerp(mi.py, mi.y, al);
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); const ay = SVC.GY - y * SVC.K - 62 + Math.sin(S.tt * 6) * 3; c.moveTo(x - 7, ay - 9); c.lineTo(x + 7, ay - 9); c.lineTo(x, ay); c.fill();
    }
    if (S.phase === 'point' && V.pw >= 0) {
      const t = V.pw, label = S.cfg.humanTeam == null ? `${nm[t]} scores!` : t === S.cfg.humanTeam ? 'Nice, you got the point!' : `${nm[t]} scores!`;
      txt(c, label, 500, SVC.GY + 52, 30, T.txt === '#ffffff' ? '#fff' : '#3b2a10', 'center', 900, T.txt === '#ffffff' ? 'rgba(0,0,0,.5)' : 'rgba(255,255,255,.6)');
    }
    if (S.phase === 'ready') {
      const a = clamp(S.pt * 2, 0, 1);
      c.globalAlpha = a; txt(c, `First to ${win}`, 500, 190, 54, '#fff', 'center', 900, 'rgba(0,0,0,.55)');
      txt(c, S.sc[0] + S.sc[1] === 0 ? 'Get ready' : '', 500, 240, 26, '#fff', 'center', 800, 'rgba(0,0,0,.5)'); c.globalAlpha = 1;
    }
    if (S.phase === 'play' && S.rally === 0 && S.hits === 0 && S.tt < 99999) {
      const sv = S.serve;
      c.globalAlpha = .85; txt(c, sv === 0 ? '◀ serve' : 'serve ▶', S.ball.x, 300 - 0, 16, '#fff', 'center', 900, 'rgba(0,0,0,.55)'); c.globalAlpha = 1;
    }
    for (const p of V.conf) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); }
  }

  const svSnd = {
    hit(sh, v) { v = clamp(v || .5, .15, 1); sh.tone('sine', 190, 70, .12, .45 * v); sh.noise('lowpass', 700, 220, 1, .05, .12 * v); sh.tone('triangle', 420, 160, .05, .08 * v); },
    net() { sh.tone('triangle', 520, 300, .06, .14); sh.noise('highpass', 3000, 3000, .8, .04, .06); },
    wall() { sh.tone('sine', 110, 60, .09, .25); },
    floor() { sh.tone('sine', 150, 50, .22, .5); sh.noise('lowpass', 500, 120, 1, .12, .25); },
    jump() { sh.tone('sine', 260, 520, .09, .06); },
    go() { sh.tone('square', 880, 1320, .12, .05); }
  };

  function svPlan(sh, kind, idx, extra) {
    const o = sh.opt, lvl = kind === 'camp' ? [1, 2, 3][idx] : o.cpu;
    const mode2 = kind === '2v2', n = mode2 ? 4 : 2, ai = SV_AI[lvl];
    const stage = kind === 'camp' ? idx : o.stage;
    const cols = [o.color, ai.col, mode2 ? SV_COLS[(SV_COLS.indexOf(o.color) + 1) % SV_COLS.length] : '', mode2 ? hex(ai.col === '#ffffff' ? '#d8e6ff' : ai.col, ai.col === '#1b1b22' ? .22 : -.25) : ''];
    const seatsA = [{ kind: 'human', name: 'You', local: true }, { kind: 'cpu', name: ai.name, lvl }];
    if (mode2) { seatsA.push({ kind: 'cpu', name: 'Partner', lvl }, { kind: 'cpu', name: ai.name, lvl }); }
    return { cfg: { n, win: kind === 'camp' ? 7 : o.win, stage, cols: cols.slice(0, n), names: ['You', ai.short], humanTeam: 0, lvl }, seats: seatsA, meta: Object.assign({ kind, idx, lvl }, extra || {}) };
  }

  const SV = {
    id: 'slime-volley', accent: '#27c24c', W: 1000, H: 500, hz: 50, snapMs: 33, delay: 100,
    defaults: { cpu: 2, win: 7, stage: 0, color: '#27c24c' },
    keymap: { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4 },
    pad: [{ s: 'l', b: 1, t: '◀', c: 'mv' }, { s: 'l', b: 2, t: '▶', c: 'mv' }, { s: 'r', b: 4, t: 'JUMP', c: 'big' }],
    sounds: svSnd, sndGap: { hit: 40, net: 60, wall: 60, jump: 80 },
    room: sh => ({ title: 'Slime Volleyball', sizes: [2, 4], defaultSize: 2, min: 2, max: 4, bots: true }),
    newSim: svNew, step: svStep, ai: svAI, makeVis: svVis, vis: svVisStep, event: svEvent, render: svRender,
    pack(S) {
      const a = [S.ball.x, S.ball.y]; S.sl.forEach(s => a.push(s.x, s.y));
      const d = [S.phase === 'play' ? 0 : S.phase === 'point' ? 1 : 2, S.sc[0], S.sc[1], S.serve, S.over, S.win, Math.round(S.pt * 100), S.last, S.hits, Math.round(S.tt * 10)];
      S.sl.forEach(s => d.push(s.vy));
      d.push(Math.round(S.ball.vx));
      return { a, d };
    },
    unpack(S, a, d) {
      const b = S.ball; b.px = b.x = a[0]; b.py = b.y = a[1];
      S.sl.forEach((s, i) => { s.px = s.x = a[2 + i * 2]; s.py = s.y = a[3 + i * 2]; s.vy = d[10 + i] || 0; });
      S.phase = ['play', 'point', 'ready'][d[0]] || 'play'; S.sc = [d[1], d[2]]; S.serve = d[3]; S.over = d[4]; S.win = d[5]; S.pt = d[6] / 100; S.last = d[7]; S.hits = d[8]; S.tt = d[9] / 10;
      b.vx = d[10 + S.n] || 0;
    },
    result: S => S.over,
    scoreText: S => S.sc[0] + ' : ' + S.sc[1],
    resumeInfo: S => `Saved game: ${S.sc[0]} : ${S.sc[1]}, first to ${S.cfg.win}.`,
    onlinePlan(sh, r) {
      const n = (r.bots ? r.size : r.players.length) > 2 ? 4 : 2;
      const seats = [];
      for (let i = 0; i < n; i++) {
        const p = r.players[i];
        if (p) seats.push({ kind: 'human', name: p.name, id: p.id });
        else seats.push({ kind: 'cpu', name: 'Bot', lvl: sh.opt.cpu });
      }
      const cols = ['#27c24c', '#e5231f', '#14b8a6', '#f59e0b'];
      const teamName = t => n === 2 ? seats[t].name : (seats[t].name + ' & ' + seats[t + 2].name);
      return { cfg: { n, win: sh.opt.win, stage: sh.opt.stage, cols: cols.slice(0, n), names: [teamName(0), teamName(1)], humanTeam: null, lvl: sh.opt.cpu }, seats, meta: { kind: 'online' } };
    },
    rematchPlan(sh, plan, S) {
      const m = plan.meta || {};
      if (m.kind === 'camp') {
        if (S && S.win === 0 && m.idx < 2) return svPlan(sh, 'camp', m.idx + 1, { run: m.run });
        return svPlan(sh, 'camp', 0, { run: { beaten: 0, pts: 0 } });
      }
      return Object.assign({}, plan, { seats: plan.seats.map(s => Object.assign({}, s)) });
    },
    begin(sh, S, V, resumed) { if (resumed) { S.phase = 'ready'; S.pt = 1.6; } },
    overHtml(sh, S, plan, seats, me) {
      const m = plan.meta || {}, myT = me & 1, won = S.win === myT;
      const online = plan.online;
      if (!online && m.kind === 'camp') {
        const run = m.run || { beaten: 0, pts: 0 };
        if (won) {
          const beaten = (run.beaten || 0) + 1, pts = (run.pts || 0) + S.sc[0];
          m.run = { beaten, pts };
          sh.api.submit(beaten * 100 + pts * 10);
          sh.snd('win');
          if (m.idx >= 2) return `<div class="hs-oc"><h3 class="hs-oh">You beat everyone!</h3><p class="hs-op">The Slime Master bows to you.</p>${sh.stats([['Beaten', beaten], ['Points', pts]])}<div class="hs-ob">${sh.btn('rematch', 'Do it all again')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
          return `<div class="hs-oc"><h3 class="hs-oh">You won!</h3><p class="hs-op">${S.sc[0]} : ${S.sc[1]} against ${SV_AI[m.lvl].name}. Next up: ${SV_AI[[1, 2, 3][m.idx + 1]].name}.</p><div class="hs-ob">${sh.btn('rematch', 'Next opponent')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
        }
        return `<div class="hs-oc"><h3 class="hs-oh">You lost :(</h3><p class="hs-op">${SV_AI[m.lvl].name} wins ${S.sc[1]} : ${S.sc[0]}. The campaign restarts from the first slime.</p><div class="hs-ob">${sh.btn('rematch', 'Retry')}${sh.btn('menu', 'Menu', 'alt')}</div></div>`;
      }
      if (!online) {
        if (won) sh.api.submit(Math.max(1, (m.lvl + 1) * 100 + (S.sc[0] - S.sc[1]) * 10));
        return `<div class="hs-oc"><h3 class="hs-oh">${won ? 'You win!' : 'You lose'}</h3><p class="hs-op">${S.cfg.names[0]} ${S.sc[0]} : ${S.sc[1]} ${S.cfg.names[1]}</p><div class="hs-ob">${sh.endButtons()}</div></div>`;
      }
      return `<div class="hs-oc"><h3 class="hs-oh">${won ? 'You win!' : esc(S.cfg.names[S.win]) + ' wins'}</h3><p class="hs-op">${esc(S.cfg.names[0])} ${S.sc[0]} : ${S.sc[1]} ${esc(S.cfg.names[1])}</p><div class="hs-ob">${sh.endButtons()}</div></div>`;
    },
    menu(sh) {
      const o = sh.opt;
      return `<div class="hs-top"><div><h2 class="hs-logo">SLIME <b>VOLLEYBALL</b></h2><p class="hs-tag">The classic. Bump the ball over the net and make it hit the other side's floor. First to ${o.win}.</p></div></div>
<div class="hs-modes">
<button class="hs-mode" data-a="camp"><b>Campaign</b><span>Beat the Pathetic White Slime, the Angry Red Slime and the legendary Slime Master.</span></button>
<button class="hs-mode" data-a="quick"><b>Quick match 1v1</b><span>One game against a CPU slime of your choice.</span></button>
<button class="hs-mode" data-a="duo"><b>2v2 with a partner</b><span>You and a CPU partner against two CPU slimes.</span></button>
<button class="hs-mode" data-a="online"><b>Play online</b><span>1v1 or 2v2 with friends. Bots can fill empty seats.</span></button>
</div>
<p class="hs-sec">CPU level (quick match, 2v2 and bots)</p>${sh.chips('cpu', SV_AI.map((a, i) => [i, a.short + (i === 3 ? ' (legend)' : '')]))}
<p class="hs-sec">Points to win</p>${sh.chips('win', [[3, '3'], [5, '5'], [7, '7'], [10, '10']])}
<p class="hs-sec">Stage</p>${sh.chips('stage', SV_STAGES.map((s, i) => [i, s.name]))}
<p class="hs-sec">Your slime</p><div class="hs-row">${SV_COLS.map(c => `<button type="button" class="hs-chip${c === o.color ? ' on' : ''}" data-opt="color" data-val="${esc(JSON.stringify(c))}" style="width:44px;padding:0"><i style="display:block;width:20px;height:20px;border-radius:50%;margin:auto;background:${c};border:2px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.5)"></i></button>`).join('')}</div>
<p class="hs-help"><kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd> move, <kbd>↑</kbd> <kbd>W</kbd> or <kbd>Space</kbd> jump. Controller: stick or D-pad, A to jump. On touch screens use the on-screen buttons. ${SV_AI[o.cpu].name}: ${SV_AI[o.cpu].tag}.</p>`;
    },
    act(sh, a) {
      if (a === 'camp') sh.begin(svPlan(sh, 'camp', 0, { run: { beaten: 0, pts: 0 } }));
      else if (a === 'quick') sh.begin(svPlan(sh, '1v1', 0));
      else if (a === 'duo') sh.begin(svPlan(sh, '2v2', 0));
    },
    reg: {
      title: 'Slime Volleyball', tint: '#27c24c',
      blurb: 'The classic semicircle slimes: first to 7. Beat the legendary Slime Master, or play 1v1 and 2v2 online.',
      help: '<kbd>←</kbd> <kbd>→</kbd> / <kbd>A</kbd> <kbd>D</kbd> move · <kbd>↑</kbd> / <kbd>W</kbd> / <kbd>Space</kbd> jump · touch: on-screen buttons · gamepad: stick + A',
      width: 1000, format: v => v + ' pts', better: 'high',
      icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 52a18 18 0 0 1 36 0z"/><circle cx="31" cy="42" r="3.5"/><path d="M50 52V28"/><circle cx="44" cy="14" r="6"/></svg>'
    }
  };
  register(SV);
})();
