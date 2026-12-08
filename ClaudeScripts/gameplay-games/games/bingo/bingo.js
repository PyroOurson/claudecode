(() => {
  'use strict';

  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ri = n => Math.random() * n | 0;
  const rnd = a => a[ri(a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BOTN = ['Robo', 'Pixel', 'Nova', 'Cogsworth', 'Bleep', 'Juno', 'Echo', 'Sprocket', 'Orbit', 'Waffle', 'Zap', 'Mochi', 'Ziggy', 'Pepper', 'Biscuit', 'Quark'];
  const botNames = (n, taken) => { const pool = shuffle(BOTN.filter(x => !taken.includes(x))); const out = []; for (let i = 0; i < n; i++) out.push(pool[i] || 'Bot ' + (i + 1)); return out; };

  const seg = (k, opts, cur) => `<div class="seg" data-k="${k}" role="radiogroup">${opts.map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
  function bindSeg(wrap, fn) {
    wrap.addEventListener('click', e => {
      const b = e.target.closest('.seg button');
      if (!b || b.getAttribute('aria-checked') === 'true') return;
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      fn(b.parentNode.dataset.k, b.dataset.v);
    });
  }

  const KIT = p => `
${p}{gap:12px;align-items:stretch;justify-content:flex-start;padding:2px 0 8px;color:var(--ink);font-family:var(--sans);text-align:left;position:relative}
${p} [hidden]{display:none!important}
${p} button{font-family:inherit}
${p} .seg{display:inline-flex;padding:4px;gap:2px;border-radius:999px;background:var(--sunk);box-shadow:inset 0 1px 2px rgba(31,29,43,.08);flex-wrap:wrap}
${p} .seg button{border:0;background:none;padding:8px 13px;border-radius:999px;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,box-shadow .2s}
${p} .seg button:hover{color:var(--ink)}
${p} .seg button[aria-checked="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 10px -4px rgba(31,29,43,.3)}
${p} .xp{position:absolute;inset:0;z-index:30;display:flex;align-items:flex-start;justify-content:center;padding:14px;overflow:auto;background:rgba(246,244,255,.86);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-radius:inherit;animation:xpIn .25s var(--ease)}
${p} .xp>.xb{width:100%;max-width:440px;margin:auto;background:#fff;border:1px solid var(--line);border-radius:22px;padding:20px 18px;text-align:center;box-shadow:var(--sh-3);animation:xbIn .45s var(--spring)}
${p} .xb h3{margin:4px 0 8px;font:900 24px/1.1 var(--sans);letter-spacing:-.02em}
${p} .xb p{margin:6px 0 12px;font-size:14px;font-weight:700;line-height:1.5;color:var(--ink-2)}
${p} .xb .kick{display:inline-block;margin:0 0 6px;padding:4px 11px;border-radius:999px;background:var(--accent-soft);font:900 11px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
${p} .xb .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px}
${p} .xb .row .g-btn{flex:1 1 auto}
@keyframes xpIn{from{opacity:0}}
@keyframes xbIn{from{opacity:0;transform:translateY(14px) scale(.95)}}
${p} .pnl{background:#fff;border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--sh-1)}
${p} .chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:var(--sunk);font:800 12px/1.2 var(--sans);color:var(--ink-2);white-space:nowrap}
${p} .lab{font:900 10.5px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
${p} .opt{display:flex;align-items:center;justify-content:space-between;gap:10px 14px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--line)}
${p} .opt:last-child{border-bottom:0}
${p} .opt>span{font:800 14px/1.25 var(--sans);color:var(--ink)}
${p} .opt>span small{display:block;margin-top:2px;font:700 11.5px/1.25 var(--sans);color:var(--muted)}
${p} .net{display:flex;align-items:center;gap:6px;font:800 12px var(--sans);color:var(--muted)}
${p} .net i{width:8px;height:8px;border-radius:50%;background:var(--good)}
${p} .net.bad i{background:var(--bad)}
${p} .tbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
${p} .tbar h2{margin:0;font:900 20px/1 var(--sans);letter-spacing:-.02em}
${p} .how{padding:12px 16px;font:600 13.5px/1.55 var(--sans);color:var(--ink-2)}
${p} .how b{color:var(--ink)}
${p} .how summary{cursor:pointer;font:900 13px var(--sans);color:var(--ink)}
${p} .how p{margin:8px 0 0}
${p} kbd{display:inline-block;min-width:20px;padding:1px 6px;border-radius:6px;border:1px solid var(--line-2);background:var(--sunk);font:800 11.5px var(--sans);text-align:center}
@media (pointer:coarse){${p} .seg button{min-height:40px}${p} .g-btn.sm{height:42px}}
@media (prefers-reduced-motion:reduce){${p} *{animation-duration:1ms!important;transition-duration:1ms!important}}
`;

  function mkPane(root) {
    const el = h('div', 'xp'); el.hidden = true; root.append(el);
    let fn = null, key = '';
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && fn) fn(b.dataset.a, b); });
    return { el, get key() { return key; }, show(k, html, f) { key = k; fn = f; el.innerHTML = `<div class="xb">${html}</div>`; el.hidden = false; el.scrollTop = 0; root.style.minHeight = Math.ceil(el.firstElementChild.offsetHeight + 32) + 'px'; }, hide() { el.hidden = true; key = ''; fn = null; root.style.minHeight = ''; } };
  }

  const PHV = { uh: [640, 1190, 2390], eh: [530, 1840, 2480], ih: [390, 1990, 2550], ee: [270, 2290, 3010], oo: [300, 870, 2240], aw: [570, 840, 2410], ah: [730, 1090, 2440], er: [490, 1350, 1690], l: [360, 1300, 2800], n: [260, 1700, 2600] };
  const DIPH = { eye: ['ah', 'ee'], ay: ['eh', 'ee'], ow: ['aw', 'oo'] };
  const GLIDE = { w: 'oo', r: 'er', y: 'ee' };
  const FRIC = { s: [7200, .05, .11], f: [4200, .03, .1], th: [5200, .025, .1], v: [3500, .02, .08], z: [6800, .035, .09], h: [1800, .03, .07] };
  const BURST = { t: [3600, .07], k: [2200, .07], d: [2800, .05], b: [900, .05], p: [1200, .06], g: [1800, .05], j: [3000, .06] };
  const NUMW = { 1: 'w uh n', 2: 't oo', 3: 'th r ee', 4: 'f aw', 5: 'f eye v', 6: 's ih k s', 7: 's eh v uh n', 8: 'ay t', 9: 'n eye n', 10: 't eh n', 11: 'ih l eh v uh n', 12: 't w eh l v', 13: 'th er t ee n', 14: 'f aw t ee n', 15: 'f ih f t ee n', 16: 's ih k s t ee n', 17: 's eh v uh n t ee n', 18: 'ay t ee n', 19: 'n eye n t ee n' };
  const TENW = { 2: 't w eh n t ee', 3: 'th er t ee', 4: 'f aw t ee', 5: 'f ih f t ee', 6: 's ih k s t ee', 7: 's eh v uh n t ee', 8: 'ay t ee', 9: 'n eye n t ee' };
  const LETW = { B: 'b ee', I: 'eye', N: 'eh n', G: 'j ee', O: 'ow' };
  const numTokens = n => n < 20 ? NUMW[n] : TENW[Math.floor(n / 10)] + (n % 10 ? ' | ' + NUMW[n % 10] : '');

  function Sfx(api) {
    let ac = null, master = null, nbuf = null;
    const ctx = () => {
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        ac = new A(); master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
        nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nbuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const live = () => !api.muted && ctx();
    const tone = (f, d, type = 'sine', v = .06, f2 = 0, at = 0) => {
      const c = live(); if (!c) return;
      const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + d + .03);
    };
    const noise = (d, v = .05, f = 2000, q = .8, f2 = 0, at = 0, type = 'bandpass') => {
      const c = live(); if (!c) return;
      const t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      s.buffer = nbuf; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
      if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(fl); fl.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + d + .03);
    };
    const arp = (notes, step = .09, type = 'triangle', v = .06, len = .22) => notes.forEach((f, i) => tone(f, len, type, v, 0, i * step));
    function voiced(c, t, d, fa, fb, f0, f0b, v) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0b, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.03, d / 3)); g.gain.setValueAtTime(v, t + d * .7); g.gain.linearRampToValueAtTime(.0001, t + d);
      for (let k = 0; k < 3; k++) {
        const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = k ? 9 : 6;
        fl.frequency.setValueAtTime(fa[k], t); fl.frequency.linearRampToValueAtTime(fb[k], t + d);
        const ga = c.createGain(); ga.gain.value = [1, .7, .35][k];
        o.connect(fl); fl.connect(ga); ga.connect(g);
      }
      g.connect(master); o.start(t); o.stop(t + d + .03);
    }
    function speak(tokens, o = {}) {
      const c = live(); if (!c) return 0;
      let t = c.currentTime + (o.at || 0) + .02;
      const f0 = o.pitch || 112, sp = o.speed || 1;
      const list = tokens.split(' ').filter(Boolean);
      const t0 = t;
      list.forEach((k, i) => {
        const fall = f0 * (1 - .12 * i / list.length);
        if (PHV[k] && k !== 'l' && k !== 'n') { const d = .17 * sp; voiced(c, t, d, PHV[k], PHV[k], fall * 1.08, fall, .1); t += d * .92; }
        else if (DIPH[k]) { const d = .27 * sp; voiced(c, t, d, PHV[DIPH[k][0]], PHV[DIPH[k][1]], fall * 1.08, fall * .94, .1); t += d * .92; }
        else if (GLIDE[k]) { const d = .07 * sp; voiced(c, t, d, PHV[GLIDE[k]], PHV[GLIDE[k]], fall, fall, .06); t += d; }
        else if (k === 'l' || k === 'n') { const d = .09 * sp; voiced(c, t, d, PHV[k], PHV[k], fall, fall, k === 'n' ? .05 : .07); t += d; }
        else if (FRIC[k]) { const [fc, d, v] = FRIC[k]; noise(d * sp, v, fc, 1.4, 0, t - c.currentTime, 'bandpass'); t += d * sp * .9; }
        else if (BURST[k]) { const [fc, d] = BURST[k]; t += .018; noise(d, .1, fc, 1.1, 0, t - c.currentTime, 'bandpass'); if (k === 'j') noise(.07, .06, 5000, 1.2, 0, t - c.currentTime + .03); t += d * .6; }
        else if (k === '|') t += .1;
      });
      return t - t0;
    }
    return { tone, noise, arp, speak, ctx, live, close: () => { if (ac) ac.close().catch(() => {}); ac = null; } };
  }

  function Runtime(api, sp) {
    const X = { H: null, seat: 0, role: 'local', mode: 'menu', view: null, tok: 0, hooked: false, clk: 0, pids: [] };
    const SK = 'gameplay:res:' + sp.key;
    let lp = performance.now(), svT = 0, svW = 0, wasPaused = false;
    X.now = () => { const t = performance.now(); if (!(api.paused && X.role === 'local')) X.clk += t - lp; lp = t; return X.clk; };
    const hub = () => api.net.role === 'host';
    const leaderSeat = () => { const i = X.pids.indexOf(api.net.leader); return i < 0 ? X.seat : i; };
    const mine = (v, s) => { v.ld = s === leaderSeat() || X.role === 'local'; v.seat = s; v.on = X.mode === 'online'; return v; };
    const persist = force => {
      if (!(X.mode === 'online' && X.role === 'host' && X.H)) return;
      const t = performance.now();
      if (!force && t - svT < 500) { if (!svW) svW = api.timeout(() => { svW = 0; persist(true); }, 520); return; }
      svT = t;
      try {
        if (X.H.S.ph === 'over') sessionStorage.removeItem(SK);
        else sessionStorage.setItem(SK, JSON.stringify({ code: X.code || api.net.code, at: Date.now(), clk: X.clk, S: X.H.S }));
      } catch (e) {}
    };
    api.on(window, 'pagehide', () => persist(true));
    api.on(document, 'visibilitychange', () => { if (document.hidden) persist(true); });
    X.push = () => {
      X.dz = 0;
      if (!X.H || !api.alive) return;
      const now = X.now();
      X.view = mine(X.H.view(X.seat, now), X.seat);
      sp.onView(X.view);
      if (X.view.ph !== 'over') X.told = 0;
      else if (!X.told && X.mode === 'online' && X.role === 'host') {
        X.told = 1;
        const nw = (api.net.players || []).filter(p => !p.host && p.inGame === false).length;
        if (nw) api.toast(nw + (nw > 1 ? ' players are' : ' player is') + ' waiting. Go back to the lobby to let them in.');
      }
      if (X.role === 'host') X.H.S.P.forEach((p, i) => {
        const id = X.pids[i];
        if (id && i !== X.seat && !p.bot) api.net.sendTo(id, { t: 'v', s: i, v: mine(X.H.view(i, now), i) });
      });
      persist(false);
    };
    X.act = m => {
      if (!X.H && X.role !== 'guest') return;
      if (X.role === 'guest') { api.net.send({ t: 'a', m }); return; }
      const r = X.H.act(X.seat, m, X.now(), true);
      if (r === 2) persist(false); else if (r) X.push();
    };
    const clearSave = () => { try { sessionStorage.removeItem(SK); } catch (e) {} };
    X.stop = () => {
      X.tok++; X.H = null; X.view = null; X.mode = 'menu'; X.role = 'local'; X.pids = [];  X.code = null;
      clearSave();
      if (api.net.role) api.net.close();
    };
    X.solo = o => {
      X.tok++; X.mode = 'solo'; X.role = 'local'; X.clk = 0; lp = performance.now(); X.pids = [null]; X.seat = 0;
      X.H = sp.build({ players: [{ id: null, name: o.name || 'You' }], size: 0, bots: true, solo: true, cfg: o.cfg });
      X.push();
    };
    function fresh(r) {
      const players = r.players.map(p => ({ id: p.id, name: p.name }));
      X.clk = 0; lp = performance.now();
      X.H = sp.build({ players, size: r.size, bots: !!r.bots, solo: false, cfg: sp.cfg() });
      X.pids = X.H.S.P.map(p => p.hid || null); X.seat = 0; X.mode = 'online';
      sp.onStart && sp.onStart();
      X.push(); persist(true);
    }
    function resume(r, sv) {
      const H = sp.restore(sv.S);
      const P = H.S.P, used = new Set(), map = P.map(() => null), cur = r.players;
      const take = (i, pl) => { map[i] = pl.id; used.add(pl.id); P[i].n = pl.name; P[i].hid = pl.id; };
      cur.forEach(pl => { const i = P.findIndex((p, j) => !p.bot && !map[j] && p.n === pl.name); if (i >= 0) take(i, pl); });
      cur.forEach(pl => { if (used.has(pl.id)) return; const i = P.findIndex((p, j) => !p.bot && !map[j]); if (i >= 0) take(i, pl); });
      P.forEach((p, i) => { if (!p.bot && !map[i]) H.seatOut(i); else if (p.bot) p.hid = null; });
      X.H = H; X.pids = map; X.seat = Math.max(0, map.indexOf(cur[0].id)); X.mode = 'online'; X.clk = sv.clk || 0; lp = performance.now();
      cur.forEach(pl => { if (!used.has(pl.id)) api.net.sendTo(pl.id, { t: 'w', msg: 'A game is in progress. You will join the next one.' }); });
      sp.onStart && sp.onStart();
      X.push(); persist(true);
    }
    function hostStart(r) {
      let sv = null;
      try { const x = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (x && x.code === api.net.code && x.S && x.S.P && Date.now() - x.at < 432e5 && (!sp.live || sp.live(x.S))) sv = x; } catch (e) {}
      if (!sv) return fresh(r);
      sp.askResume(sv.S, ok => ok ? resume(r, sv) : fresh(r), () => X.leave());
    }
    X.leave = () => { X.stop(); sp.onMenu(); };
    X.online = async () => {
      const tok = ++X.tok;
      hook();
      X.H = null; X.view = null; X.mode = 'online'; X.role = null; X.pids = [];
      sp.onLobby();
      const r = await api.net.room({ title: sp.title, sizes: sp.sizes, defaultSize: sp.def, min: 2, max: sp.max, bots: true });
      if (!api.alive || tok !== X.tok) return;
      if (!r) { X.mode = 'menu'; X.role = 'local'; return sp.onMenu(); }
      X.role = r.role; X.code = api.net.code;
      if (r.role === 'host') return hostStart(r);
      if (!X.view) sp.onWait(r);
      const ask = n => api.timeout(() => {
        if (tok !== X.tok || X.role !== 'guest' || X.view) return;
        api.net.send({ t: 'sync' });
        if (n < 20) ask(n + 1);
      }, n ? 3000 : 1200);
      ask(0);
    };
    X.toLobby = () => { if (X.role === 'host') X.online(); else X.leave(); };
    const flood = {};
    const rateOk = id => { const now = performance.now(), b = flood[id] || (flood[id] = { t: now, n: 0 }); if (now - b.t > 1000) { b.t = now; b.n = 0; } return ++b.n <= 15; };
    function onData(m, from) {
      if (!m || !api.alive || X.mode !== 'online') return;
      if (X.role === 'host') {
        if (!X.H) return;
        const s = X.pids.indexOf(from);
        if (s < 0 || X.H.S.P[s].bot || !rateOk(from)) return;
        if (m.t === 'sync') { api.net.sendTo(from, { t: 'v', s, v: mine(X.H.view(s, X.now()), s) }); return; }
        if (m.t !== 'a') return;
        let ch = false;
        try { ch = X.H.act(s, m.m, X.now(), s === leaderSeat()); } catch (e) { console.error(e); }
        if (ch === 2) persist(false); else if (ch && m.m && m.m.t === 'dial') X.dz = 1; else if (ch) X.push(); else api.net.sendTo(from, { t: 'v', s, v: mine(X.H.view(s, X.now()), s) });
      } else if (m.t === 'v' && m.v) {
        X.seat = m.s | 0; X.view = m.v; sp.onView(m.v);
      } else if (m.t === 'w') sp.onWait(null, m.msg);
    }
    function hook() {
      if (X.hooked) return;
      X.hooked = true;
      api.net.on('data', onData);
      api.net.on('leave', p => {
        if (X.mode !== 'online' || X.role !== 'host' || !X.H || !p) return;
        const s = X.pids.indexOf(p.id);
        if (s < 0 || X.H.S.P[s].bot) return;
        const who = X.H.S.P[s].n;
        X.pids[s] = null; X.H.seatOut(s); X.push();
        api.toast(who + ' left. A bot takes over.');
      });
      api.net.on('rejoin', p => {
        if (X.mode !== 'online' || X.role !== 'host' || !X.H || !p) return;
        const s = X.pids.indexOf(p.id);
        if (s >= 0) api.net.sendTo(p.id, { t: 'v', s, v: mine(X.H.view(s, X.now()), s) });
      });
      api.net.on('lobby', () => { if (X.mode === 'online' && X.role === 'guest') X.online(); });
      api.net.on('close', reason => {
        if (X.mode !== 'online' || X.role !== 'guest') return;
        X.tok++; X.H = null; X.view = null; X.role = 'local';
        sp.onLeft(reason);
      });
    }
    api.interval(() => {
      if (!X.H) return;
      const now = X.now();
      const p = api.paused && X.role === 'local';
      if (wasPaused && !p) X.push();
      wasPaused = p;
      if (p) return;
      let ch = false;
      try { ch = X.H.tick(now); } catch (e) { console.error(e); }
      if (ch || X.dz) X.push();
    }, 100);
    return X;
  }

  const myName = () => {
    try { const p = JSON.parse(localStorage.getItem('gameplay:profile') || '{}'); return clean(p.username || p.displayName, 16) || 'You'; } catch (e) { return 'You'; }
  };
  const BTN = (a, t, c) => `<button type="button" class="g-btn ${c || ''}" data-a="${a}">${t}</button>`;
  const REASON = { 'host-left': 'The host left, so the party ended.', kicked: 'The host removed you from the party.', lost: 'Connection to the party was lost.' };
  const GLUE_FR = {
    'How to play': 'Règles du jeu', 'Back': 'Retour', 'Play online with friends': 'Jouer en ligne avec des amis', 'Play solo': 'Jouer en solo', 'Leave this game?': 'Quitter la partie ?',
    'You will leave the party. A bot may take your seat.': 'Vous quittez le salon. Un bot peut prendre votre place.', 'Your current game will be lost.': 'La partie en cours sera perdue.',
    'Stay': 'Rester', 'Leave': 'Quitter', 'Online': 'En ligne', 'Hold on': 'Un instant', 'Joined': 'Salon rejoint', 'Waiting for the host to start the game.': 'En attente du lancement par l\'hôte.',
    'Party closed': 'Salon fermé', 'Back to menu': 'Retour au menu',
    'The host left, so the party ended.': 'L\'hôte est parti, le salon est fermé.', 'The host removed you from the party.': 'L\'hôte vous a retiré du salon.', 'Connection to the party was lost.': 'La connexion au salon a été perdue.',
    'The party ended.': 'Le salon est fermé.', 'Resume your game?': 'Reprendre la partie ?', 'Players who were in the party can rejoin it now.': 'Les joueurs du salon peuvent la rejoindre maintenant.',
    'Resume game': 'Reprendre', 'Start a new game': 'Nouvelle partie', 'Leave party': 'Quitter le salon', 'A game was in progress when this page was refreshed.': 'Une partie était en cours quand la page a été actualisée.'
  };

  function Glue(root, api, sp) {
    const pane = mkPane(root), sfx = Sfx(api);
    const L = { pane, sfx, X: null, menu: null };
    const V = x => typeof x === 'function' ? x() : x;
    const T = s => (sp.lang && sp.lang() === 'fr' && GLUE_FR[s]) || s;
    const how = back => pane.show('how', `<div class="kick">${sp.title}</div><h3>${T('How to play')}</h3><div class="how" style="text-align:left;padding:0">${V(sp.how)}</div><div class="row">${BTN('back', T('Back'))}</div>`, a => a === 'back' && back());
    L.menu = () => {
      pane.show('menu', `${V(sp.logo)}<div class="row" style="flex-direction:column;align-items:stretch;gap:10px;margin-top:14px">${sp.menuExtra ? V(sp.menuExtra) : ''}${BTN('solo', V(sp.soloLabel) || T('Play solo'))}${BTN('online', T('Play online with friends'), 'ghost')}${BTN('how', T('How to play'), 'ghost sm')}</div>`, (a, b) => {
        if (a === 'solo') { sfx.tone(520, .12, 'triangle', .05); pane.hide(); L.X.solo({ name: myName(), cfg: sp.cfg() }); }
        else if (a === 'online') { sfx.tone(520, .12, 'triangle', .05); L.X.online(); }
        else if (a === 'how') how(L.menu);
        else if (sp.menuAct) sp.menuAct(a, b, L.menu);
      });
      if (sp.menuBind) sp.menuBind(pane.el);
    };
    L.how = () => how(() => pane.hide());
    L.confirmLeave = () => pane.show('leave', `<h3>${T('Leave this game?')}</h3><p>${T(L.X.mode === 'online' ? 'You will leave the party. A bot may take your seat.' : 'Your current game will be lost.')}</p><div class="row">${BTN('stay', T('Stay'), 'ghost')}${BTN('leave', T('Leave'))}</div>`, a => { if (a === 'stay') pane.hide(); else { pane.hide(); L.X.leave(); } });
    const wait = (msg, title) => pane.show('wait', `<div class="kick">${T('Online')}</div><h3>${T(title)}</h3><p>${esc(T(msg))}</p><div class="row">${BTN('leave', T('Leave'), 'ghost')}</div>`, a => a === 'leave' && L.X.leave());
    L.X = Runtime(api, {
      key: sp.key, title: sp.title, sizes: sp.sizes, def: sp.def, max: sp.max,
      build: sp.build, restore: sp.restore, cfg: sp.cfg, live: sp.live,
      onView: v => { if (pane.key === 'wait' || pane.key === 'resume') pane.hide(); sp.onView(v); },
      onStart: () => { sp.onStart && sp.onStart(); },
      onMenu: () => { sp.onReset && sp.onReset(); L.menu(); },
      onLobby: () => { pane.hide(); sp.onReset && sp.onReset(); },
      onWait: (r, msg) => { if (msg) wait(msg, 'Hold on'); else if (r) wait('Waiting for the host to start the game.', 'Joined'); },
      onLeft: reason => { sp.onReset && sp.onReset(); pane.show('left', `<div class="kick">${T('Online')}</div><h3>${T('Party closed')}</h3><p>${esc(T(REASON[reason] || 'The party ended.'))}</p><div class="row">${BTN('menu', T('Back to menu'))}</div>`, () => { L.X.stop(); L.menu(); }); },
      askResume: (S, cb, leave) => pane.show('resume', `<div class="kick">${T('Online')}</div><h3>${T('Resume your game?')}</h3><p>${esc(sp.resumeInfo ? sp.resumeInfo(S) : T('A game was in progress when this page was refreshed.'))} ${T('Players who were in the party can rejoin it now.')}</p><div class="row">${BTN('yes', T('Resume game'))}${BTN('new', T('Start a new game'), 'ghost')}</div><div class="row">${BTN('leave', T('Leave party'), 'ghost sm')}</div>`, a => { if (a === 'leave') leave(); else { pane.hide(); cb(a === 'yes'); } })
    });
    L.start = () => { if (api.net.invite) L.X.online(); else L.menu(); };
    L.destroy = () => { sfx.close(); };
    return L;
  }

  const BG_NICK = `Kelly's eye|One little duck|Cup of tea|Knock at the door|Man alive|Half a dozen|Lucky seven|Garden gate|Doctor's orders|The big den|Legs eleven|One dozen|Unlucky for some|Valentine's day|Young and keen|Sweet sixteen|Dancing queen|Coming of age|Goodbye teens|One score|Key of the door|Two little ducks|Thee and me|Two dozen|Duck and dive|Pick and mix|Gateway to heaven|In a state|Rise and shine|Dirty Gertie|Get up and run|Buckle my shoe|Dirty knee|Ask for more|Jump and jive|Three dozen|More than eleven|Christmas cake|Steps|Naughty forty|Time for fun|Winnie the Pooh|Down on your knee|Droopy drawers|Halfway there|Up to tricks|Four and seven|Four dozen|Copper|Half a century|Tweak of the thumb|Cheeky chappie|Stuck in the tree|Clean the floor|Snakes alive|Was she worth it|Heinz varieties|Make them wait|Brighton line|Five dozen|Baker's bun|Tickety-boo|Tickle me|Red raw|Old age pension|Clickety click|Made in heaven|Saving grace|Either way up|Three score and ten|Bang on the drum|Six dozen|Queen bee|Candy store|Strive and strive|Trombones|Sunset strip|Heaven's gate|One more time|Eight and blank|Stop and run|Straight on through|Time for tea|Seven dozen|Staying alive|Between the sticks|Torquay in Devon|Two fat ladies|Nearly there|Top of the shop`.split('|');
  const BG_LET = 'BINGO';
  const BG_COL = ['#2f7bf6', '#e5383b', '#8d99ae', '#22b573', '#f2b705'];
  const bgRange = (a, b) => Array.from({ length: b - a + 1 }, (x, i) => a + i);

  const BG_DEF = { mode: '75', pat: 'line', cards: 2, speed: 'normal', bot: 'normal' };
  const BG_SPEED = { slow: 5500, normal: 4000, fast: 2600 };
  const BG_BOT = { slow: [2600, 6800], normal: [900, 3400], fast: [300, 1500], hardest: [100, 600] };
  const BG_PTS = { line: 10, two: 15, corners: 10, blackout: 20 };
  const BG_ALLOW = { 75: [1, 2, 4, 6], 90: [1, 2, 3, 6] };
  const bgCfg = o => {
    const c = Object.assign({}, BG_DEF, o || {});
    c.mode = c.mode === '90' ? '90' : '75';
    if (!['line', 'corners', 'blackout', 'classic'].includes(c.pat)) c.pat = 'line';
    c.cards = BG_ALLOW[c.mode].includes(+c.cards) ? +c.cards : 2;
    if (!BG_SPEED[c.speed]) c.speed = 'normal';
    if (!BG_BOT[c.bot]) c.bot = 'normal';
    c.sb = clamp(c.sb == null ? 3 : +c.sb | 0, 1, 5);
    return c;
  };
  const bgStages = o => o.pat !== 'classic' ? [o.pat] : o.mode === '75' ? ['line', 'corners', 'blackout'] : ['line', 'two', 'blackout'];

  const bgCard75 = () => {
    const t = Array(25).fill(0);
    for (let c = 0; c < 5; c++) shuffle(bgRange(c * 15 + 1, c * 15 + 15)).slice(0, 5).forEach((n, r) => { t[r * 5 + c] = n; });
    t[12] = 0;
    return t;
  };
  const bgPlace = cols => {
    for (let a = 0; a < 120; a++) {
      const rc = [0, 0, 0], pick = [];
      let ok = true;
      for (const c of shuffle(bgRange(0, 8)).sort((x, y) => cols[y].length - cols[x].length)) {
        const rows = shuffle([0, 1, 2]).sort((x, y) => rc[x] - rc[y]).slice(0, cols[c].length);
        if (rows.some(r => rc[r] >= 5)) { ok = false; break; }
        rows.forEach(r => { rc[r]++; });
        pick[c] = rows.sort();
      }
      if (!ok || rc.some(x => x !== 5)) continue;
      const t = Array(27).fill(0);
      pick.forEach((rows, c) => rows.forEach((r, j) => { t[r * 9 + c] = cols[c][j]; }));
      return t;
    }
    return null;
  };
  const bgStrip = () => {
    for (;;) {
      const need = [3, 4, 4, 4, 4, 4, 4, 4, 5], C = Array.from({ length: 6 }, () => Array(9).fill(1)), rem = Array(6).fill(6);
      let ok = true;
      for (let c = 0; c < 9 && ok; c++) for (let k = 0; k < need[c]; k++) {
        const cand = bgRange(0, 5).filter(t => rem[t] > 0 && C[t][c] < 3);
        if (!cand.length) { ok = false; break; }
        const mx = Math.max(...cand.map(t => rem[t])), t = rnd(cand.filter(x => rem[x] === mx));
        C[t][c]++; rem[t]--;
      }
      if (!ok || rem.some(x => x)) continue;
      const cols = Array.from({ length: 6 }, () => []);
      for (let c = 0; c < 9; c++) {
        const nums = shuffle(bgRange(c === 0 ? 1 : c * 10, c === 8 ? 90 : c * 10 + 9));
        let p = 0;
        for (let t = 0; t < 6; t++) cols[t][c] = nums.slice(p, p += C[t][c]).sort((a, b) => a - b);
      }
      const tk = cols.map(bgPlace);
      if (tk.every(Boolean)) return tk;
    }
  };

  const BG_GRP = {};
  const bgGroups = (mode, kind) => {
    const k = mode + kind; if (BG_GRP[k]) return BG_GRP[k];
    let g;
    if (mode === '75') {
      const L = [];
      for (let i = 0; i < 5; i++) { L.push(bgRange(0, 4).map(j => i * 5 + j)); L.push(bgRange(0, 4).map(j => j * 5 + i)); }
      L.push([0, 6, 12, 18, 24], [4, 8, 12, 16, 20]);
      g = kind === 'corners' ? [[0, 4, 20, 24]] : kind === 'blackout' ? [bgRange(0, 24)] : L;
    } else {
      const rows = [0, 1, 2].map(r => bgRange(0, 8).map(c => r * 9 + c));
      g = kind === 'corners' ? [[0, 8, 18, 26]] : kind === 'blackout' ? [bgRange(0, 26)] : rows;
    }
    if (mode === '90' && kind === 'corners') g = null;
    return BG_GRP[k] = g;
  };
  const bgEdge = (card, r) => { const x = bgRange(0, 8).filter(c => card[r * 9 + c]); return [r * 9 + x[0], r * 9 + x[x.length - 1]]; };
  const bgGrp = (card, mode, kind) => mode === '90' && kind === 'corners' ? [[...bgEdge(card, 0), ...bgEdge(card, 2)]] : bgGroups(mode, kind);
  const bgMiss = (card, set, g) => g.filter(i => card[i] && !set.has(card[i])).length;
  const bgToGo = (card, set, mode, kind) => {
    const m = bgGrp(card, mode, kind).map(g => bgMiss(card, set, g)).sort((a, b) => a - b);
    return kind === 'two' ? m[0] + m[1] : m[0];
  };
  const bgDone = (card, set, mode, kind) => {
    const need = kind === 'two' ? 2 : 1, ok = bgGrp(card, mode, kind).filter(g => !bgMiss(card, set, g));
    return ok.length >= need ? [...new Set([].concat(...ok))].filter(i => card[i]) : null;
  };

  function bgEngine(init) {
    const S = init.S || (() => {
      const o = bgCfg(init.o);
      const P = init.players.map(p => ({ n: clean(p.name, 16) || 'Player', bot: false, hid: p.id || null, cards: [] }));
      const nb = init.solo ? o.sb : (init.bots ? Math.max(0, (init.size || 0) - P.length) : 0);
      botNames(nb, P.map(p => p.n)).forEach(n => P.push({ n, bot: true, hid: null, cards: [] }));
      return { g: 'bg', ph: 'setup', o, P, calls: [], bag: [], nx: 0, dl: 0, stage: 0, stages: bgStages(o), wins: [], sc: P.map(() => 0), lock: P.map(() => 0), mk: P.map(() => []), claim: null, bq: [], ev: [], evn: 0 };
    })();
    const E = { S };
    const max = () => S.o.mode === '90' ? 90 : 75;
    const kind = () => S.stages[S.stage];
    const cset = () => new Set(S.calls);
    const ev = (k, p) => { S.ev.push({ id: ++S.evn, k, p }); S.ev = S.ev.slice(-6); };

    function newGame(now) {
      S.stages = bgStages(S.o);
      S.P.forEach(p => { p.cards = S.o.mode === '90' ? bgStrip().slice(0, S.o.cards) : Array.from({ length: S.o.cards }, bgCard75); });
      S.mk = S.P.map(p => p.cards.map(() => []));
      S.calls = []; S.bag = shuffle(bgRange(1, max())); S.stage = 0; S.wins = []; S.sc = S.P.map(() => 0); S.lock = S.P.map(() => 0);
      S.claim = null; S.bq = []; S.ev = []; S.ph = 'draw'; S.nx = now + 3500; S.dl = 0;
    }
    function sched(now) {
      const set = cset(), [a, b] = BG_BOT[S.o.bot];
      S.P.forEach((p, i) => {
        if (!p.bot || S.bq.some(x => x.p === i)) return;
        if (p.cards.some(c => !bgToGo(c, set, S.o.mode, kind()))) S.bq.push({ at: now + 1500 + a + Math.random() * (b - a), p: i });
      });
      S.bq.sort((x, y) => x.at - y.at);
    }
    function draw(now) {
      if (!S.bag.length) { S.ph = 'over'; S.dl = 0; return; }
      S.calls.push(S.bag.pop());
      S.nx = now + BG_SPEED[S.o.speed];
      sched(now);
    }
    function check(seat) {
      const set = cset(), P = S.P[seat];
      for (let i = 0; i < P.cards.length; i++) { const cells = bgDone(P.cards[i], set, S.o.mode, kind()); if (cells) return { ci: i, cells }; }
      return null;
    }
    function claim(seat, now) {
      const me = S.P[seat];
      if (S.ph === 'verify' && S.claim.w.includes(seat)) return false;
      if (S.lock[seat] > S.calls.length) return false;
      const r = check(seat);
      if (!r) {
        if (me.bot) return false;
        S.lock[seat] = S.calls.length + 3; S.sc[seat] = Math.max(0, S.sc[seat] - 5); ev('bad', seat); return true;
      }
      S.sc[seat] += BG_PTS[kind()]; ev('win', seat);
      if (S.ph === 'verify') { S.claim.w.push(seat); S.wins[S.stage].push(seat); return true; }
      S.ph = 'verify'; S.dl = now + 4800; S.claim = { w: [seat], ci: r.ci, cells: r.cells, st: kind() };
      S.wins[S.stage] = [seat];
      return true;
    }
    function endVerify(now) {
      S.bq = []; S.claim = null;
      if (S.stage + 1 >= S.stages.length) { S.ph = 'over'; S.dl = 0; return; }
      S.stage++; S.ph = 'draw'; S.nx = now + 2600; S.dl = 0; sched(now);
    }

    E.act = (seat, m, now, ld) => {
      const me = S.P[seat];
      if (!me || !m || typeof m !== 'object') return false;
      switch (m.t) {
        case 'opt':
          if (!(S.ph === 'setup' || S.ph === 'over') || !ld || !(m.k in BG_DEF)) return false;
          S.o = bgCfg(Object.assign({}, S.o, { [m.k]: m.v })); return true;
        case 'start':
          if (S.ph !== 'setup' || !ld) return false;
          newGame(now); return true;
        case 'claim':
          if (S.ph !== 'draw' && S.ph !== 'verify') return false;
          return claim(seat, now);
        case 'daub': {
          if (S.ph !== 'draw' && S.ph !== 'verify') return false;
          const c = m.c | 0, i = m.i | 0, card = me.cards[c];
          if (!card || i < 0 || i >= card.length || !card[i] || !S.calls.includes(card[i])) return false;
          const a = S.mk[seat][c], k = a.indexOf(i);
          if (k >= 0) a.splice(k, 1); else a.push(i);
          return 2;
        }
        case 'again':
          if (S.ph !== 'over' || !ld) return false;
          newGame(now); return true;
        case 'setup':
          if (S.ph !== 'over' || !ld) return false;
          S.ph = 'setup'; return true;
      }
      return false;
    };

    E.tick = now => {
      let ch = false;
      if (S.ph === 'draw' || S.ph === 'verify') {
        while (S.bq.length && S.bq[0].at <= now && (S.ph === 'draw' || S.ph === 'verify')) { const b = S.bq.shift(); if (claim(b.p, now)) ch = true; }
      }
      if (S.ph === 'draw' && now >= S.nx) { draw(now); ch = true; }
      else if (S.ph === 'verify' && now >= S.dl) { endVerify(now); ch = true; }
      return ch;
    };

    E.seatOut = i => { const p = S.P[i]; if (!p || p.bot) return; p.bot = true; p.hid = null; };

    E.view = (seat, now) => {
      const set = cset(), mine = S.P[seat] ? S.P[seat].cards : [];
      const st = S.ph === 'draw' || S.ph === 'verify' || S.ph === 'over', k = S.stages[Math.min(S.stage, S.stages.length - 1)];
      const v = {
        g: 'bg', ph: S.ph, o: S.o, calls: S.calls, left: S.bag.length, stage: S.stage, stages: S.stages, kind: k,
        tl: S.ph === 'draw' ? Math.max(0, S.nx - now) : S.ph === 'verify' ? Math.max(0, S.dl - now) : 0,
        P: S.P.map((p, i) => ({ n: p.n, bot: p.bot ? 1 : 0, sc: S.sc[i], nc: p.cards.length, tg: st && p.cards.length ? Math.min(...p.cards.map(c => bgToGo(c, set, S.o.mode, k))) : 0, lk: Math.max(0, S.lock[i] - S.calls.length) })),
        mine, mk: S.mk[seat] || [], wins: S.wins.map(w => w.slice()), ev: S.ev
      };
      if (S.claim) { const w = S.P[S.claim.w[0]]; v.claim = { w: S.claim.w.slice(), card: w.cards[S.claim.ci], cells: S.claim.cells, st: S.claim.st }; }
      return v;
    };
    return E;
  }

  const BG_HOW = `<p><b>Goal.</b> Numbers are drawn one by one. Mark them on your cards and shout <b>BINGO</b> as soon as a card completes the pattern.</p>
<p><b>75-ball (US).</b> 5x5 cards, free centre. Lines run across, down or diagonally. <b>90-ball (UK).</b> 3x9 tickets with 15 numbers each. Six tickets make a strip that holds every number once. A line is one row of five.</p>
<p><b>Patterns.</b> Line, four corners, blackout (every number), or Classic: line, then four corners (UK: two lines), then blackout. Each stage is worth points: 10, 15 or 20.</p>
<p><b>Claims.</b> The host checks your cards against the numbers really called. A good claim shows the winning card to everyone. A false claim costs 5 points and locks your button for 3 balls. Simultaneous claims share the stage.</p>
<p><b>Marking.</b> Auto-daub marks called numbers for you. Switch it off to tap each number yourself, but only once it has been called.</p>
<p><b>Keys.</b> <kbd>B</kbd> or <kbd>Space</kbd> calls Bingo, <kbd>A</kbd> toggles auto-daub, <kbd>V</kbd> toggles the caller voice.</p>
<p><b>Bots.</b> Bots play full cards and call Bingo after a reaction time you can set.</p>`;

  const bgPatName = (k, mode) => ({ line: mode === '90' ? 'One line' : 'Line', two: 'Two lines', corners: 'Four corners', blackout: mode === '90' ? 'Full house' : 'Blackout' }[k]);
  const bgBallCol = (n, mode) => mode === '90' ? ['#2f7bf6', '#e5383b', '#8d99ae', '#22b573', '#f2b705'][Math.min(4, Math.floor((n - 1) / 18))] : BG_COL[Math.floor((n - 1) / 15)];
  const bgSay = (n, mode) => (mode === '75' ? LETW[BG_LET[Math.floor((n - 1) / 15)]] + ' | ' : '') + numTokens(n);
  const bgBall = (n, mode, s) => `<span class="bgb" style="--bc:${bgBallCol(n, mode)};--s:${s}px">${mode === '75' && s > 40 ? `<i class="lt">${BG_LET[Math.floor((n - 1) / 15)]}</i>` : ''}<span class="ds">${n}</span></span>`;

  function bgCardHTML(card, c, mode, extra) {
    const m75 = mode === '75';
    const cells = card.map((n, i) => !n ? (m75 ? `<span class="bc free" data-c="${c}" data-i="${i}"><svg viewBox="0 0 24 24" width="60%" height="60%" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.7-5.3 4.8 1.5 7-6.2-3.6-6.2 3.6 1.5-7L2 9.3l7.1-.7z"/></svg></span>` : '<span class="bc blank"></span>') : `<button type="button" class="bc" data-c="${c}" data-i="${i}" aria-label="${n}"><b>${n}</b></button>`).join('');
    return `<div class="bg-card ${m75 ? 'm75' : 'm90'}" data-c="${c}">${extra || ''}${m75 ? `<div class="bh">${[...BG_LET].map((l, k) => `<span style="background:${BG_COL[k]}">${l}</span>`).join('')}</div>` : ''}<div class="bgrid">${cells}</div></div>`;
  }

  function bgMount(root, api) {
    const app = h('div', 'bg-app');
    app.innerHTML = `<div class="bg-bar"><div class="bg-st"><b class="k"></b><span class="s"></span></div><div class="bg-cnt"></div><button type="button" class="bg-x" aria-label="Leave game" title="Leave game"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="bg-who"></div>
<div class="bg-scr" hidden></div>
<div class="bg-game" hidden>
<div class="bg-left"><div class="bg-call pnl"><div class="bg-cagew"><canvas class="bg-cage"></canvas></div><div class="bg-tray"><div class="bg-cur"></div><div class="bg-nick"></div></div><div class="bg-tmr"><u></u></div><div class="bg-last"></div><div class="bg-tg"><button type="button" class="chip bg-auto"></button><button type="button" class="chip bg-voice"></button></div></div><div class="bg-board pnl"></div></div>
<div class="bg-right"><div class="bg-cards"></div><div class="bg-dots"></div><div class="bg-foot"><button type="button" class="bg-bingo">BINGO!</button><span class="bg-hint"></span></div></div>
<div class="bg-ver" hidden></div></div>`;
    root.append(app);
    app.hidden = true;
    const q = s => app.querySelector(s), scr = q('.bg-scr'), game = q('.bg-game'), cardsEl = q('.bg-cards'), dotsEl = q('.bg-dots'), boardEl = q('.bg-board'), cur = q('.bg-cur'), ver = q('.bg-ver');
    const cvs = q('.bg-cage'), g2 = cvs.getContext('2d');
    const L = { dh: '', v: null, sb: 3, auto: true, voice: true, vis: -1, sched: 0, mk: [], ck: '', bk: '', prev: { ph: '', stage: -1 }, T: { left: 0, at: 0, tot: 0 }, shake: 0, ev: 0, vk: '', ang: 0 };
    try { const s = JSON.parse(localStorage.getItem('gameplay:bingo:pref') || '{}'); if (s.auto === false) L.auto = false; if (s.voice === false) L.voice = false; } catch (e) {}
    const savePref = () => { try { localStorage.setItem('gameplay:bingo:pref', JSON.stringify({ auto: L.auto, voice: L.voice })); } catch (e) {} };

    const G = Glue(root, api, {
      key: 'bingo', title: 'Bingo', sizes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], def: 8, max: 16,
      logo: () => `<svg viewBox="0 0 120 70" width="150" style="display:block;margin:0 auto 6px"><g font-family="var(--sans)" font-weight="900" text-anchor="middle"><circle cx="24" cy="36" r="20" fill="#2f7bf6"/><circle cx="24" cy="36" r="12" fill="#fff"/><text x="24" y="41" font-size="14" fill="#1c2042">7</text><circle cx="60" cy="30" r="22" fill="#e5383b"/><circle cx="60" cy="30" r="13" fill="#fff"/><text x="60" y="36" font-size="16" fill="#1c2042">42</text><circle cx="96" cy="38" r="20" fill="#22b573"/><circle cx="96" cy="38" r="12" fill="#fff"/><text x="96" y="43" font-size="14" fill="#1c2042">58</text></g></svg><div class="kick">Party game</div><h3>Bingo</h3><p>Mark your numbers. Beat the bots and your friends to the call.</p>`,
      how: BG_HOW,
      soloLabel: () => 'Play solo vs ' + L.sb + ' bot' + (L.sb > 1 ? 's' : ''),
      menuExtra: () => `<div class="bg-mx"><div class="opt"><span>Bot players</span>${seg('sb', [[1, '1'], [2, '2'], [3, '3'], [5, '5']], L.sb)}</div></div>`,
      menuBind: el => { if (el._bg) return; el._bg = 1; bindSeg(el, (k, val) => { L.sb = +val; G.menu(); }); },
      build: i => bgEngine({ players: i.players, size: i.size, bots: i.bots, solo: i.solo, o: i.cfg }),
      restore: S => bgEngine({ S }),
      live: S => S.ph === 'draw' || S.ph === 'verify',
      cfg: () => ({ sb: L.sb }),
      resumeInfo: S => `${S.calls.length} balls called, ${bgPatName(S.stages[S.stage], S.o.mode)} stage.`,
      onView: v => render(v),
      onReset: () => { L.v = null; L.vis = -1; L.sched = 0; L.ck = ''; L.prev = { ph: '', stage: -1 }; app.hidden = true; },
      onStart: () => {}
    });
    const X = G.X, sfx = G.sfx, pane = G.pane;
    api.label('Points');

    const me = v => v.P[v.seat] || v.P[0];
    const calledSet = v => new Set(v.calls.slice(0, v.ph === 'draw' ? Math.max(0, L.vis) : v.calls.length));

    /* cage */
    const CS = 220, dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = CS * dpr; cvs.height = CS * dpr;
    const R = CS / 2 - 6, balls = Array.from({ length: 24 }, (x, i) => ({ x: CS / 2 + (Math.random() - .5) * 90, y: CS / 2 + Math.random() * 60, vx: (Math.random() - .5) * 160, vy: 0, r: 13, c: BG_COL[i % 5], n: i * 3 % 75 + 1 }));
    function cage(dt) {
      if (!L.v || app.hidden || game.hidden) return;
      L.shake = Math.max(0, L.shake - dt * .9);
      const sh = L.shake, g = 640;
      for (const b of balls) {
        b.vy += g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (sh > 0) { b.vx += (Math.random() - .5) * sh * 3200 * dt; b.vy -= Math.random() * sh * 2200 * dt; }
        const dx = b.x - CS / 2, dy = b.y - CS / 2, d = Math.hypot(dx, dy);
        if (d > R - b.r) {
          const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
          b.x = CS / 2 + nx * (R - b.r); b.y = CS / 2 + ny * (R - b.r);
          if (vn > 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; }
        }
      }
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
        if (d < m && d > .01) {
          const nx = dx / d, ny = dy / d, p = (m - d) / 2, rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
          if (rv < 0) { a.vx += rv * nx * .9; a.vy += rv * ny * .9; b.vx -= rv * nx * .9; b.vy -= rv * ny * .9; }
        }
      }
      L.ang += dt * (.5 + sh * 9);
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      g2.clearRect(0, 0, CS, CS);
      const gl = g2.createRadialGradient(CS / 2 - 30, CS / 2 - 40, 10, CS / 2, CS / 2, R);
      gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(1, 'rgba(214,220,255,.55)');
      g2.fillStyle = gl; g2.beginPath(); g2.arc(CS / 2, CS / 2, R, 0, 7); g2.fill();
      for (const b of balls) {
        const gr = g2.createRadialGradient(b.x - 4, b.y - 4, 1, b.x, b.y, b.r);
        gr.addColorStop(0, '#fff'); gr.addColorStop(.25, b.c); gr.addColorStop(1, 'rgba(0,0,0,.55)');
        g2.fillStyle = gr; g2.beginPath(); g2.arc(b.x, b.y, b.r, 0, 7); g2.fill();
      }
      g2.strokeStyle = 'rgba(28,32,66,.55)'; g2.lineWidth = 2;
      for (let k = 0; k < 6; k++) {
        const a = L.ang + k * Math.PI / 6; g2.beginPath();
        g2.ellipse(CS / 2, CS / 2, R * Math.abs(Math.cos(a)), R, 0, 0, 7); g2.stroke();
      }
      g2.lineWidth = 5; g2.strokeStyle = '#1c2042'; g2.beginPath(); g2.arc(CS / 2, CS / 2, R, 0, 7); g2.stroke();
      g2.fillStyle = '#1c2042'; g2.fillRect(CS / 2 - 8, CS - 8, 16, 8);
    }
    api.loop(dt => cage(dt));

    /* calling */
    function announce(k) {
      const v = L.v; if (!v) return;
      const n = v.calls[k - 1], mode = v.o.mode;
      L.shake = 1; sfx.noise(1, .05, 280, .7, 900);
      api.timeout(() => {
        if (!L.v) return;
        cur.innerHTML = `<span class="drop">${bgBall(n, mode, 92)}</span>`;
        q('.bg-nick').textContent = mode === '90' ? BG_NICK[n - 1] || '' : '';
        sfx.tone(320, .16, 'sine', .09, 110);
        if (L.voice) sfx.speak(bgSay(n, mode), { pitch: 108 });
      }, 900);
      api.timeout(() => {
        L.vis = Math.max(L.vis, k);
        const w = L.v; if (w) { upd(w); sfx.tone(900, .04, 'triangle', .03); }
      }, 1500);
    }

    /* views */
    const keyOf = v => v.ph === 'setup' ? 'setup' + v.ld + JSON.stringify(v.o) + v.P.map(p => p.n) : v.ph === 'over' ? 'over' + v.ld + v.P.map(p => p.sc) + v.o.mode : 'g';
    const setupHTML = v => {
      const o = v.o, ld = v.ld;
      const chips = v.P.map((p, i) => `<span class="chip${i === v.seat ? ' me' : ''}">${esc(p.n)}${p.bot ? ' <small>bot</small>' : ''}</span>`).join('');
      const cl = BG_ALLOW[o.mode].map(n => [n, String(n)]);
      const stages = bgStages(o).map(k => bgPatName(k, o.mode)).join(' > ');
      return `<div class="bg-set pnl"><div class="lab">Players</div><div class="bg-pl">${chips}</div>
${ld ? `<div class="bg-opts"><div class="opt"><span>Variant</span>${seg('mode', [['75', '75-ball (US)'], ['90', '90-ball (UK)']], o.mode)}</div>
<div class="opt"><span>Pattern<small>${esc(stages)}</small></span>${seg('pat', [['line', o.mode === '90' ? 'One line' : 'Line'], ['corners', 'Corners'], ['blackout', o.mode === '90' ? 'Full house' : 'Blackout'], ['classic', 'Classic']], o.pat)}</div>
<div class="opt"><span>${o.mode === '90' ? 'Tickets' : 'Cards'} per player</span>${seg('cards', cl, o.cards)}</div>
<div class="opt"><span>Call speed</span>${seg('speed', [['slow', 'Relaxed'], ['normal', 'Normal'], ['fast', 'Fast']], o.speed)}</div>
<div class="opt"><span>Bot reaction</span>${seg('bot', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Sharp'], ['hardest', 'Hardest']], o.bot)}</div></div>`
    : `<p class="note">Set by the host: ${o.mode}-ball - ${esc(stages)} - ${o.cards} ${o.mode === '90' ? 'tickets' : 'cards'} - ${o.speed} calls</p>`}
<div class="bg-row">${ld ? '<button type="button" class="g-btn" data-a="start">Start game</button>' : '<span class="chip">Waiting for the host to start</span>'}<button type="button" class="g-btn ghost sm" data-a="leave">Leave</button></div></div>`;
    };
    const overHTML = v => {
      const ord = v.P.map((p, i) => i).sort((a, b) => v.P[b].sc - v.P[a].sc || a - b), top = v.P[ord[0]].sc;
      const mine = me(v), won = mine.sc === top && top > 0;
      return `<div class="bg-set pnl bg-over"><div class="kick">${v.on || v.P.length > 1 ? (won ? 'You win!' : 'Game over') : 'Game over'}</div>
<div class="bg-rk">${ord.map(i => `<div class="rk${i === v.seat ? ' me' : ''}"><span class="n">${esc(v.P[i].n)}${v.P[i].bot ? ' <small>bot</small>' : ''}</span><b>${v.P[i].sc}</b></div>`).join('')}</div>
<div class="lab">Stages</div><div class="bg-wn">${v.stages.map((k, s) => `<div class="w"><b>${bgPatName(k, v.o.mode)}</b><span>${v.wins[s] ? v.wins[s].map(i => esc(v.P[i].n)).join(', ') : 'No winner'}</span></div>`).join('')}</div>
${v.ld ? `<div class="bg-row"><button type="button" class="g-btn" data-a="again">Play again</button><button type="button" class="g-btn ghost" data-a="setup">Settings</button>${v.on ? '<button type="button" class="g-btn ghost" data-a="lobby">Back to lobby</button>' : ''}</div>` : '<p class="note">Waiting for the host to start another game.</p>'}
<div class="bg-row"><button type="button" class="g-btn ghost sm" data-a="leave">Leave</button></div></div>`;
    };

    function buildBoard(v) {
      const m = v.o.mode, bk = m;
      if (L.bk === bk) return; L.bk = bk;
      if (m === '75') boardEl.innerHTML = BG_LET.split('').map((l, r) => `<div class="br"><b style="background:${BG_COL[r]}">${l}</b>${bgRange(r * 15 + 1, r * 15 + 15).map(n => `<i data-n="${n}">${n}</i>`).join('')}</div>`).join('');
      else boardEl.innerHTML = bgRange(0, 8).map(r => `<div class="br b90">${bgRange(1, 10).map(c => { const n = r * 10 + c; return `<i data-n="${n}">${n}</i>`; }).join('')}</div>`).join('');
    }
    function updBoard(v) {
      const set = calledSet(v), last = v.ph === 'draw' ? v.calls[Math.max(0, L.vis) - 1] : v.calls[v.calls.length - 1];
      boardEl.querySelectorAll('i[data-n]').forEach(e => { const n = +e.dataset.n; e.classList.toggle('c', set.has(n)); e.classList.toggle('l', n === last); e.style.setProperty('--bc', set.has(n) ? bgBallCol(n, v.o.mode) : ''); });
    }
    function marked(v, c) {
      const card = v.mine[c], set = calledSet(v);
      return new Set(card.map((n, i) => n && (L.auto ? set.has(n) : (L.mk[c] || []).includes(i)) ? n : 0).filter(Boolean));
    }
    function buildCards(v) {
      const sig = JSON.stringify(v.mine);
      if (sig === L.ck) return; L.ck = sig;
      L.mk = v.mk.map(a => a.slice());
      cardsEl.className = 'bg-cards n' + v.mine.length + ' ' + (v.o.mode === '75' ? 'm75' : 'm90');
      cardsEl.innerHTML = v.mine.map((c, i) => bgCardHTML(c, i, v.o.mode, `<div class="bt"><span>${v.o.mode === '90' ? 'Ticket' : 'Card'} ${i + 1}</span><em></em></div>`)).join('');
    }
    function updCards(v) {
      const dots = [];
      v.mine.forEach((card, c) => {
        const el = cardsEl.children[c]; if (!el) return;
        const mk = marked(v, c);
        el.querySelectorAll('.bc[data-i]').forEach(b => {
          const n = card[+b.dataset.i]; if (!n) return;
          const on = mk.has(n);
          if (on && !b.classList.contains('mk')) { b.classList.add('mk'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
          else if (!on) b.classList.remove('mk', 'pop');
        });
        const tg = bgToGo(card, mk, v.o.mode, v.kind), em = el.querySelector('.bt em');
        em.textContent = tg === 0 ? 'BINGO!' : tg + ' to go';
        el.classList.toggle('rdy', tg === 0);
        el.classList.toggle('near', tg === 1);
        dots[c] = `<button type="button" class="chip${tg === 0 ? ' rdy' : tg === 1 ? ' near' : ''}" data-d="${c}">${c + 1}<small>${tg === 0 ? 'BINGO' : tg}</small></button>`;
      });
      const dh = v.mine.length > 1 ? dots.join('') : '';
      if (dh !== L.dh) { L.dh = dh; dotsEl.innerHTML = dh; }
    }
    function updBtn(v) {
      const m = me(v), b = q('.bg-bingo'), rdy = v.mine.some((c, i) => !bgToGo(c, marked(v, i), v.o.mode, v.kind));
      const locked = m.lk > 0, can = (v.ph === 'draw' || v.ph === 'verify') && !locked;
      b.disabled = !can; b.classList.toggle('rdy', rdy && can);
      b.textContent = locked ? 'Locked' : 'BINGO!';
      q('.bg-hint').textContent = locked ? `False claim: locked for ${m.lk} more ball${m.lk > 1 ? 's' : ''}` : rdy ? 'Your card is complete. Call it!' : L.auto ? '' : 'Tap called numbers to mark them';
    }
    function updWho(v) {
      q('.bg-who').innerHTML = v.P.map((p, i) => `<span class="wp${i === v.seat ? ' me' : ''}${p.tg === 0 && v.ph === 'draw' ? ' hot' : ''}"><b>${esc(p.n)}</b><em>${p.sc}</em>${v.ph === 'draw' || v.ph === 'verify' ? `<small>${p.lk ? 'locked' : p.tg === 0 ? 'BINGO?' : p.tg + ' to go'}</small>` : ''}</span>`).join('');
    }
    function updCall(v) {
      const n = Math.max(0, L.vis), mode = v.o.mode;
      q('.bg-cnt').textContent = v.ph === 'draw' || v.ph === 'verify' ? `Ball ${Math.min(n, v.calls.length)} of ${mode}` : '';
      q('.bg-last').innerHTML = v.calls.slice(Math.max(0, n - 6), Math.max(0, n - 1)).reverse().map(c => bgBall(c, mode, 30)).join('');
      if (!n) { cur.innerHTML = `<span class="eyes">Eyes down!</span>`; q('.bg-nick').textContent = ''; }
      else if (!cur.firstChild || cur.querySelector('.eyes')) { const c = v.calls[n - 1]; cur.innerHTML = bgBall(c, mode, 92); q('.bg-nick').textContent = mode === '90' ? BG_NICK[c - 1] || '' : ''; }
      q('.bg-auto').textContent = 'Auto-daub: ' + (L.auto ? 'on' : 'off');
      q('.bg-voice').textContent = 'Voice: ' + (L.voice ? 'on' : 'off');
    }
    function updVer(v) {
      if (v.ph !== 'verify' || !v.claim) { ver.hidden = true; L.vk = ''; return; }
      const c = v.claim, el = Date.now() - (L.verAt || 0), ok = el > 1500;
      const names = c.w.map(i => esc(v.P[i].n)).join(' and ');
      const key = c.w.join() + c.st + ok;
      ver.hidden = false;
      if (key !== L.vk) {
        L.vk = key;
        const set = new Set(v.calls), cs = new Set(c.cells), card = c.card;
        const m75 = v.o.mode === '75';
        const cells = card.map((n, i) => !n ? (m75 ? '<span class="bc free mk"><b>*</b></span>' : '<span class="bc blank"></span>') : `<span class="bc${set.has(n) ? ' mk' : ''}${ok && cs.has(i) ? ' win' : ''}"><b>${n}</b></span>`).join('');
        ver.innerHTML = `<div class="bg-vb"><div class="lab">${bgPatName(c.st, v.o.mode)}</div><h3>${ok ? 'BINGO!' : 'Checking the card' + '...'}</h3><p>${ok ? `${names} ${c.w.length > 1 ? 'share' : 'wins'} the stage (+${BG_PTS[c.st]} each)` : `The host is checking ${names}'s card against the called numbers`}</p><div class="bg-card ${m75 ? 'm75' : 'm90'} ro">${m75 ? `<div class="bh">${[...BG_LET].map((l, k) => `<span style="background:${BG_COL[k]}">${l}</span>`).join('')}</div>` : ''}<div class="bgrid">${cells}</div></div>${ok ? '' : '<div class="scan"></div>'}</div>`;
        if (ok) sfx.arp([523, 659, 784, 1047, 1319], .1, 'triangle', .06, .3);
      }
    }
    function timer(v) {
      L.T.left = v.tl; L.T.at = performance.now(); L.T.tot = v.ph === 'draw' ? BG_SPEED[v.o.speed] : 0; drawTimer();
    }
    function drawTimer() {
      const v = L.v; if (!v) return;
      const left = L.T.left ? Math.max(0, L.T.left - (performance.now() - L.T.at)) : 0;
      q('.bg-tmr u').style.width = left && L.T.tot ? Math.min(100, left / L.T.tot * 100) + '%' : '0';
      if (v.ph === 'verify') updVer(v);
    }
    api.interval(() => { if (api.paused && X.role === 'local') { L.T.at = performance.now(); return; } drawTimer(); }, 200);

    function upd(v) {
      updBoard(v); updCards(v); updBtn(v); updCall(v);
    }

    function onPhase(v, pv) {
      if ((v.ph === 'draw') && (pv.ph !== 'draw' && pv.ph !== 'verify')) { L.vis = 0; L.sched = 0; L.ck = ''; L.ev = v.ev.length ? v.ev[v.ev.length - 1].id : 0; sfx.arp([392, 523, 659], .1, 'triangle', .05); }
      if (v.ph === 'verify' && pv.ph !== 'verify') { L.verAt = Date.now(); L.vk = ''; L.vis = v.calls.length; L.sched = v.calls.length; sfx.noise(.9, .05, 400, .8, 2200); }
      if (v.ph === 'draw' && pv.ph === 'verify' && pv.stage !== v.stage) { q('.bg-nick').textContent = ''; }
      if (v.ph === 'over' && pv.ph !== 'over') {
        const m = me(v), top = Math.max(...v.P.map(p => p.sc));
        sfx.arp(m.sc === top && top > 0 ? [523, 659, 784, 1047, 1319] : [392, 349, 311, 262], .13, 'triangle', .06, .3);
        if (!v.on) api.submit(m.sc);
      }
    }
    function events(v) {
      v.ev.forEach(e => {
        if (e.id <= L.ev) return;
        L.ev = e.id;
        if (e.k === 'bad') { sfx.tone(180, .3, 'sawtooth', .05, 110); api.toast(e.p === v.seat ? 'False Bingo! Locked for 3 balls (-5 points).' : v.P[e.p].n + ' called a false Bingo.'); }
      });
    }

    function render(v) {
      app.hidden = false;
      const pv = L.prev, changed = v.ph !== pv.ph || v.stage !== pv.stage;
      L.v = v;
      if (L.vis < 0) { L.vis = v.calls.length; L.sched = v.calls.length; L.ev = v.ev.length ? v.ev[v.ev.length - 1].id : 0; }
      if (changed) onPhase(v, pv);
      L.prev = { ph: v.ph, stage: v.stage };
      api.score(me(v).sc);
      const isGame = v.ph === 'draw' || v.ph === 'verify';
      game.hidden = !isGame; scr.hidden = isGame;
      q('.bg-who').hidden = v.ph === 'setup';
      q('.bg-st .k').textContent = v.ph === 'setup' ? 'Bingo' : bgPatName(v.kind, v.o.mode);
      q('.bg-st .s').textContent = v.ph === 'setup' ? (v.o.mode === '90' ? '90-ball' : '75-ball') : v.ph === 'over' ? 'Final scores' : v.stages.length > 1 ? `Stage ${v.stage + 1} of ${v.stages.length}` : (v.o.mode === '90' ? '90-ball' : '75-ball');
      if (isGame) {
        while (L.sched < v.calls.length && v.ph === 'draw') announce(++L.sched);
        buildBoard(v); buildCards(v); upd(v); updWho(v); events(v); updVer(v);
      } else {
        const key = keyOf(v);
        if (key !== L.key) { L.key = key; scr.innerHTML = v.ph === 'setup' ? setupHTML(v) : overHTML(v); }
        if (v.ph === 'over') updWho(v);
      }
      timer(v);
    }

    scr.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'), v = L.v; if (!b || !v) return;
      const a = b.dataset.a;
      if (a === 'start') X.act({ t: 'start' });
      else if (a === 'again') X.act({ t: 'again' });
      else if (a === 'setup') X.act({ t: 'setup' });
      else if (a === 'lobby') X.toLobby();
      else if (a === 'leave') X.leave();
    });
    bindSeg(scr, (k, val) => X.act({ t: 'opt', k, v: val }));
    q('.bg-x').addEventListener('click', () => { const v = L.v; if (!v || v.ph === 'setup' || v.ph === 'over') X.leave(); else G.confirmLeave(); });
    function claim() {
      const v = L.v; if (!v || !(v.ph === 'draw' || v.ph === 'verify') || me(v).lk) return;
      sfx.tone(420, .12, 'square', .05, 840);
      if (L.voice) sfx.speak('b ih n g ow', { pitch: 150, speed: .9 });
      X.act({ t: 'claim' });
    }
    q('.bg-bingo').addEventListener('click', claim);
    q('.bg-auto').addEventListener('click', () => { L.auto = !L.auto; savePref(); if (L.v) { L.ck = ''; buildCards(L.v); upd(L.v); } });
    q('.bg-voice').addEventListener('click', () => { L.voice = !L.voice; savePref(); if (L.v) updCall(L.v); });
    dotsEl.addEventListener('click', e => { const b = e.target.closest('[data-d]'), el = b && cardsEl.children[+b.dataset.d]; if (el) cardsEl.scrollTo({ left: el.offsetLeft - cardsEl.offsetLeft, behavior: reduced() ? 'auto' : 'smooth' }); });
    cardsEl.addEventListener('click', e => {
      const b = e.target.closest('button.bc'), v = L.v; if (!b || !v || v.ph !== 'draw') return;
      const c = +b.dataset.c, i = +b.dataset.i, n = v.mine[c][i];
      if (L.auto) return;
      if (!calledSet(v).has(n)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sfx.tone(160, .12, 'sawtooth', .03); return; }
      const a = L.mk[c] || (L.mk[c] = []), k = a.indexOf(i);
      if (k >= 0) a.splice(k, 1); else a.push(i);
      sfx.tone(k >= 0 ? 300 : 520, .06, 'triangle', .05);
      X.act({ t: 'daub', c, i });
      upd(v);
    });
    api.on(window, 'keydown', e => {
      const v = L.v;
      if (!v || !pane.el.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest('input,textarea,select,button')) return;
      const k = e.key.toLowerCase();
      if (k === 'b' || k === ' ' || k === 'enter') { if (v.ph === 'draw' || v.ph === 'verify') { claim(); e.preventDefault(); } }
      else if (k === 'a') q('.bg-auto').click();
      else if (k === 'v') q('.bg-voice').click();
    });

    root._bg = { L, X, G };
    G.start();
    return { destroy() { G.destroy(); } };
  }

  const BG_CSS = KIT('.gm-bingo') + `
.gm-bingo .bg-app{container-type:inline-size;display:flex;flex-direction:column;gap:10px;width:100%}
.gm-bingo .bg-bar{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:12px}
.gm-bingo .bg-st{display:flex;flex-direction:column;gap:3px;min-width:0}
.gm-bingo .bg-st .k{font:900 20px/1.1 var(--sans);letter-spacing:-.01em}
.gm-bingo .bg-st .s{font:800 12px/1.2 var(--sans);color:var(--muted)}
.gm-bingo .bg-cnt{font:900 14px/1 var(--sans);color:var(--ink-2);font-variant-numeric:tabular-nums}
.gm-bingo .bg-x{width:40px;height:40px;border-radius:12px;border:2px solid var(--line-2);background:#fff;color:var(--ink-2);display:grid;place-items:center;cursor:pointer;padding:0;transition:border-color .2s,color .2s}
.gm-bingo .bg-x:hover{border-color:var(--bad);color:var(--bad)}
.gm-bingo .bg-who{display:flex;flex-wrap:wrap;gap:6px}
.gm-bingo .wp{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;background:#fff;border:1px solid var(--line);font:800 12.5px/1 var(--sans);max-width:100%}
.gm-bingo .wp.me{border-color:var(--accent);background:var(--accent-soft)}
.gm-bingo .wp b{max-width:96px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-bingo .wp em{font-style:normal;font-variant-numeric:tabular-nums;color:var(--accent)}
.gm-bingo .wp small{font:800 11px/1 var(--sans);color:var(--muted)}
.gm-bingo .wp.hot small{color:#d6891a;animation:bgBl .8s infinite alternate}
@keyframes bgBl{to{opacity:.35}}
.gm-bingo .bg-scr{display:flex;flex-direction:column;align-items:center}
.gm-bingo .bg-set{padding:16px 18px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:700px}
.gm-bingo .bg-pl{display:flex;flex-wrap:wrap;gap:6px}
.gm-bingo .bg-pl .chip.me{background:var(--accent-soft);color:var(--accent)}
.gm-bingo .bg-pl small{opacity:.7}
.gm-bingo .note{margin:0;font:700 12.5px/1.45 var(--sans);color:var(--ink-2)}
.gm-bingo .bg-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:4px}
.gm-bingo .bg-row .g-btn{flex:1 1 auto;min-width:120px}
.gm-bingo .bg-mx{text-align:left;padding:0 4px}
.gm-bingo .bg-over{text-align:center}
.gm-bingo .bg-over .kick{align-self:center;padding:4px 12px;border-radius:999px;background:var(--accent-soft);font:900 12px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
.gm-bingo .bg-rk{display:flex;flex-direction:column;gap:6px}
.gm-bingo .bg-rk .rk{display:flex;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:12px;background:var(--sunk);font:800 15px/1.2 var(--sans)}
.gm-bingo .bg-rk .rk:first-child{background:linear-gradient(90deg,#fff1c2,#ffe08a)}
.gm-bingo .bg-rk .rk.me .n{color:var(--accent)}
.gm-bingo .bg-rk .rk b{font-variant-numeric:tabular-nums;font-size:18px}
.gm-bingo .bg-wn{display:flex;flex-direction:column;gap:4px;text-align:left}
.gm-bingo .bg-wn .w{display:flex;justify-content:space-between;gap:10px;font:700 13.5px/1.3 var(--sans);padding:4px 2px;border-bottom:1px solid var(--line)}
.gm-bingo .bg-game{position:relative;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
@container (min-width:780px){.gm-bingo .bg-game{grid-template-columns:minmax(250px,320px) minmax(0,1fr)}}
.gm-bingo .bg-left,.gm-bingo .bg-right{display:flex;flex-direction:column;gap:12px;min-width:0}
.gm-bingo .bg-call{padding:12px;display:flex;flex-direction:column;align-items:center;gap:8px}
.gm-bingo .bg-cagew{width:min(100%,220px);aspect-ratio:1}
.gm-bingo .bg-cage{display:block;width:100%;height:100%}
.gm-bingo .bg-tray{display:flex;flex-direction:column;align-items:center;gap:4px;min-height:118px;justify-content:center}
.gm-bingo .bg-nick{min-height:18px;font:800 14px/1.2 var(--sans);color:var(--ink-2);text-align:center}
.gm-bingo .eyes{font:900 22px/1.1 var(--sans);color:var(--accent);animation:bgBl 1s infinite alternate}
.gm-bingo .bgb{position:relative;display:inline-grid;place-items:center;width:var(--s,88px);height:var(--s,88px);border-radius:50%;background:radial-gradient(circle at 50% 50%,var(--bc) 60%,color-mix(in srgb,var(--bc) 60%,#000) 100%);box-shadow:inset -6px -8px 14px rgba(0,0,0,.3),inset 5px 6px 10px rgba(255,255,255,.4),0 8px 16px -6px rgba(0,0,0,.45);flex:none}
.gm-bingo .bgb .ds{width:64%;height:64%;border-radius:50%;background:#fff;display:grid;place-items:center;font:900 calc(var(--s,88px)*.3)/1 var(--sans);color:#1c2042;box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)}
.gm-bingo .bgb .lt{position:absolute;top:7%;left:0;right:0;text-align:center;font:900 calc(var(--s,88px)*.15)/1 var(--sans);font-style:normal;color:#fff}
.gm-bingo .drop{display:inline-block;animation:bgDrop .75s cubic-bezier(.3,1.4,.5,1) both}
@keyframes bgDrop{0%{transform:translateY(-130px) scale(.35) rotate(-200deg);opacity:0}30%{opacity:1}100%{transform:none}}
.gm-bingo .bg-tmr{width:100%;height:4px;border-radius:2px;background:var(--sunk);overflow:hidden}
.gm-bingo .bg-tmr u{display:block;height:100%;width:0;background:var(--accent);transition:width .25s linear}
.gm-bingo .bg-last{display:flex;gap:5px;justify-content:center;min-height:30px;flex-wrap:wrap}
.gm-bingo .bg-last .bgb{opacity:.9}
.gm-bingo .bg-last .bgb .ds{font-size:11px}
.gm-bingo .bg-tg{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.gm-bingo .bg-tg .chip{border:0;cursor:pointer;font-family:inherit;transition:background .2s}
.gm-bingo .bg-tg .chip:hover{background:var(--accent-soft);color:var(--accent)}
.gm-bingo .bg-board{padding:8px;display:flex;flex-direction:column;gap:3px}
.gm-bingo .br{display:grid;grid-template-columns:22px repeat(15,minmax(0,1fr));gap:2px;align-items:center}
.gm-bingo .br.b90{grid-template-columns:repeat(10,minmax(0,1fr))}
.gm-bingo .br b{display:grid;place-items:center;height:20px;border-radius:5px;color:#fff;font:900 11px/1 var(--sans)}
.gm-bingo .br i{display:grid;place-items:center;height:20px;border-radius:5px;background:var(--sunk);color:var(--muted);font:800 10.5px/1 var(--sans);font-style:normal;font-variant-numeric:tabular-nums;transition:background .3s,color .3s}
.gm-bingo .br i.c{background:var(--bc);color:#fff}
.gm-bingo .br i.l{outline:2px solid #1c2042;outline-offset:1px;animation:bgBl .6s infinite alternate}
.gm-bingo .bg-cards{order:2;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:12px}
.gm-bingo .bg-cards.m90{grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}
.gm-bingo .bg-cards.n1{grid-template-columns:minmax(0,420px);justify-content:center}
.gm-bingo .bg-cards.m90.n1{grid-template-columns:minmax(0,560px)}
.gm-bingo .bg-card{padding:8px;border-radius:16px;background:#fff;border:2px solid var(--line);box-shadow:var(--sh-1);transition:border-color .3s,box-shadow .3s}
.gm-bingo .bg-card.near{border-color:#f2b705}
.gm-bingo .bg-card.rdy{border-color:var(--good);box-shadow:0 0 0 4px color-mix(in srgb,var(--good) 25%,transparent),var(--sh-2)}
.gm-bingo .bt{display:flex;justify-content:space-between;font:900 11px/1 var(--sans);letter-spacing:.07em;text-transform:uppercase;color:var(--muted);padding:0 2px 6px}
.gm-bingo .bt em{font-style:normal;color:var(--ink-2)}
.gm-bingo .bg-card.rdy .bt em{color:var(--good)}
.gm-bingo .bh{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-bottom:4px}
.gm-bingo .bh span{display:grid;place-items:center;height:26px;border-radius:8px;color:#fff;font:900 16px/1 var(--sans)}
.gm-bingo .bgrid{display:grid;gap:4px}
.gm-bingo .m75 .bgrid{grid-template-columns:repeat(5,minmax(0,1fr))}
.gm-bingo .m90 .bgrid{grid-template-columns:repeat(9,minmax(0,1fr));gap:3px}
.gm-bingo .bc{position:relative;display:grid;place-items:center;aspect-ratio:1.12;min-width:0;padding:0;border-radius:10px;border:2px solid var(--line-2);background:#fff;color:var(--ink);cursor:pointer;font-family:inherit;overflow:hidden;transition:border-color .15s}
.gm-bingo .m90 .bc{aspect-ratio:.86;border-radius:7px;border-width:1.5px}
.gm-bingo .bc b{position:relative;z-index:1;font:900 clamp(15px,4.6cqw,24px)/1 var(--sans);font-variant-numeric:tabular-nums}
.gm-bingo .m90 .bc b{font-size:clamp(12px,2.6cqw,19px)}
.gm-bingo .bc:hover{border-color:var(--accent)}
.gm-bingo .bc.free{background:#ffe08a;color:#c47a00;cursor:default;border-color:#f2b705}
.gm-bingo .bc.blank{background:repeating-linear-gradient(135deg,#f3f1fa 0 5px,#e9e6f5 5px 10px);border-color:var(--line);cursor:default}
.gm-bingo .bc.mk:not(.free){border-color:#e5383b}
.gm-bingo .bc.mk:not(.free):after{content:"";position:absolute;inset:12%;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,120,130,.8),rgba(229,56,59,.7));box-shadow:0 0 0 2px rgba(229,56,59,.4)}
.gm-bingo .bc.mk:not(.free) b{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.gm-bingo .bc.pop:after{animation:bgStamp .35s var(--spring)}
@keyframes bgStamp{from{transform:scale(2.2);opacity:0}}
.gm-bingo .bc.no{animation:bgNo .3s}
@keyframes bgNo{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.gm-bingo .bc.win{border-color:#f2b705;animation:bgWin .6s infinite alternate}
@keyframes bgWin{to{box-shadow:0 0 0 3px #f2b705,0 0 14px 2px rgba(242,183,5,.7)}}
.gm-bingo .bg-dots{display:none;gap:6px;flex-wrap:wrap;justify-content:center}
.gm-bingo .bg-dots .chip{border:0;cursor:pointer;font-family:inherit;display:inline-flex;gap:6px;align-items:center}
.gm-bingo .bg-dots .chip small{font:800 10.5px/1 var(--sans);color:var(--muted)}
.gm-bingo .bg-dots .chip small:before{content:'\\B7  '}
.gm-bingo .bg-dots .chip.near{background:#fff3c4}
.gm-bingo .bg-dots .chip.rdy{background:var(--good);color:#fff}
.gm-bingo .bg-dots .chip.rdy small{color:#fff}
.gm-bingo .bg-foot{order:3;position:relative;z-index:5;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:9px 12px;border-radius:20px;background:color-mix(in srgb,#fff 88%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid var(--line);box-shadow:var(--sh-2)}
.gm-bingo .bg-bingo{min-width:220px;height:58px;padding:0 30px;border:0;border-radius:16px;cursor:pointer;font:900 26px/1 var(--sans);letter-spacing:.08em;color:#fff;background:linear-gradient(#2fc486,#1a9e68);box-shadow:0 6px 0 #11724b,0 12px 20px -6px rgba(26,158,104,.6);transition:transform .12s,box-shadow .12s,filter .2s}
.gm-bingo .bg-bingo:not(:disabled):active{transform:translateY(4px);box-shadow:0 2px 0 #11724b}
.gm-bingo .bg-bingo:disabled{cursor:not-allowed;filter:grayscale(.85);opacity:.5}
.gm-bingo .bg-bingo.rdy{animation:bgRdy .7s infinite alternate}
@keyframes bgRdy{to{transform:scale(1.07);filter:brightness(1.12)}}
.gm-bingo .bg-bingo:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.gm-bingo .bg-hint{font:800 12.5px/1.2 var(--sans);color:var(--muted);max-width:240px}
.gm-bingo .bg-ver{position:absolute;inset:0;z-index:20;display:flex;align-items:flex-start;justify-content:center;padding:10px;background:rgba(246,244,255,.9);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);border-radius:20px;animation:xpIn .25s var(--ease)}
.gm-bingo .bg-vb{width:100%;max-width:440px;margin:auto;text-align:center;background:#fff;border:1px solid var(--line);border-radius:22px;padding:16px;box-shadow:var(--sh-3);animation:xbIn .45s var(--spring);position:relative;overflow:hidden}
.gm-bingo .bg-vb h3{margin:4px 0 6px;font:900 30px/1.05 var(--sans);letter-spacing:-.02em}
.gm-bingo .bg-vb p{margin:0 0 10px;font:700 14px/1.4 var(--sans);color:var(--ink-2)}
.gm-bingo .bg-vb .bg-card{box-shadow:none;max-width:400px;margin:0 auto}
.gm-bingo .bg-vb .bc{cursor:default}
.gm-bingo .scan{position:absolute;left:0;right:0;height:46px;background:linear-gradient(transparent,rgba(61,139,255,.28),transparent);animation:bgScan 1.2s linear infinite}
@keyframes bgScan{from{top:-46px}to{top:100%}}
@container (max-width:779px){
.gm-bingo .bg-right{gap:8px}
.gm-bingo .bg-foot{order:1;padding:7px 10px}
.gm-bingo .bg-dots{order:2;display:flex}
.gm-bingo .bg-cards{order:3;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;padding:2px 2px 8px;scrollbar-width:thin}
.gm-bingo .bg-card{flex:0 0 100%;scroll-snap-align:center;min-width:0}
.gm-bingo .bg-left{display:contents}
.gm-bingo .bg-call{order:1;display:grid;grid-template-columns:128px minmax(0,1fr);grid-template-areas:"cg tr" "cg lt" "cg tg" "tm tm";column-gap:12px;align-items:center;justify-items:center}
.gm-bingo .bg-cagew{grid-area:cg;width:128px}
.gm-bingo .bg-tray{grid-area:tr;min-height:100px}
.gm-bingo .bg-last{grid-area:lt}
.gm-bingo .bg-tg{grid-area:tg}
.gm-bingo .bg-tmr{grid-area:tm}
.gm-bingo .bg-right{order:2}
.gm-bingo .bg-board{order:3}
}
@media (max-width:520px){
.gm-bingo .bg-set{padding:12px}
.gm-bingo .bg-bingo{min-width:0;flex:1 1 160px;font-size:23px}
.gm-bingo .br{grid-template-columns:18px repeat(15,minmax(0,1fr));gap:1px}
.gm-bingo .br i{height:17px;font-size:9px}
.gm-bingo .br b{height:17px;font-size:10px}
.gm-bingo .bg-call{grid-template-columns:104px minmax(0,1fr)}
.gm-bingo .bg-cagew{width:104px}
}
`;

  Ameplay.register({
    id: 'bingo',
    title: 'Bingo',
    category: 'Board',
    tint: '#e5383b',
    blurb: 'Classic 75-ball and 90-ball Bingo with a tumbling ball cage and a talking caller. Several cards, line, corners or blackout, bots and friends.',
    help: '<kbd>B</kbd> or <kbd>Space</kbd> call Bingo · <kbd>A</kbd> auto-daub · <kbd>V</kbd> caller voice · tap numbers when auto-daub is off · 2-16 online',
    width: 1040,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="11"/><path d="M27 32h10M32 27v10" opacity=".0"/><path d="M29 28l3-3v14"/></svg>',
    css: BG_CSS,
    mount: bgMount
  });
})();
