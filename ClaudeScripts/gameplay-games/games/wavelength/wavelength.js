(() => {
  'use strict';

  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ri = n => Math.random() * n | 0;
  const rnd = a => a[ri(a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const RUDE = /(^|[^a-z])(f+u+c*k+|sh+i+t+|b+i+t+c+h+|c+u+n+t+|n+i+gg+(?:e+r+|a+)|f+a+g+(?:g*o+t+)?|r+e+t+a+r+d+(?:e+d+|s+)|wh+o+r+e+|s+l+u+t+|d+i+c+k+h+e+a+d+|p+u+s+s+y+|c+o+c+k+s+u+c+k+|a+s+s+h+o+l+e+|b+a+s+t+a+r+d+|w+a+n+k+|t+w+a+t+|p+o+r+n+o*|r+a+p+e+|k+y+s+|p+e+d+o+|put(?:e|ain)|salop(?:e|ard)|conn(?:ard|asse)|encul[eé]|merde|niqu(?:e|er))(?:s|e[dr]|ing|y)?(?![a-z])/g;
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
  const tame = s => {
    s = String(s == null ? '' : s);
    const n = s.replace(/[A-Z013457@$]/g, c => LEET[c] || c.toLowerCase());
    let o = '', at = 0, m;
    RUDE.lastIndex = 0;
    while ((m = RUDE.exec(n))) { const i = m.index + m[1].length, j = m.index + m[0].length; o += s.slice(at, i) + s[i] + '*'.repeat(j - i - 1); at = j; }
    return o + s.slice(at);
  };
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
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
  const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0153/g, 'oe').replace(/\u00e6/g, 'ae').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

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

  const SPEC_RAW = [
    'Hot|Cold|Volcano:4,Spring morning:55,Freezer:96',
    'Soft|Hard|Marshmallow:5,Wooden floor:68,Diamond:97',
    'Loud|Quiet|Rock concert:4,Busy cafe:35,Library:95',
    'Sweet|Sour|Honey:5,Orange juice:45,Lemon:95',
    'Bright|Dark|Noon sun:4,Candle lit room:55,Deep cave:96',
    'Fast|Slow|Rocket:3,Bicycle:55,Snail:97',
    'Big|Small|Whale:4,Dog:50,Ant:97',
    'Tall|Short|Skyscraper:3,Door frame:40,Garden gnome:92',
    'Wet|Dry|Ocean:3,Damp towel:45,Desert:96',
    'Sharp|Dull|Razor blade:3,Kitchen scissors:30,Butter knife:85',
    'Thick|Thin|Tree trunk:5,Spaghetti:60,Hair strand:96',
    'Smooth|Rough|Silk:5,Skin:35,Sandpaper:96',
    'Heavy|Light|Elephant:4,Backpack:50,Feather:97',
    'Cheap|Expensive|Pocket change:4,Restaurant meal:50,Superyacht:97',
    'Old|New|Dinosaur bones:3,Grandma:40,Newborn baby:96',
    'Clean|Dirty|Operating room:4,Messy desk:60,Landfill:96',
    'Spicy|Mild|Ghost pepper:4,Chili curry:20,Plain rice:94',
    'Salty|Sweet|Sea water:4,Salted caramel:52,Cotton candy:96',
    'Crunchy|Mushy|Crisp apple:6,Cooked pasta:60,Overripe banana:94',
    'Loose|Tight|Baggy jeans:5,Regular shirt:50,Skinny jeans:93',
    'Flexible|Rigid|Rubber band:4,Plastic ruler:60,Steel beam:97',
    'Fragrant|Smelly|Fresh bread:7,Gym bag:75,Garbage truck:96',
    'Good|Evil|Santa Claus:3,Anti-hero:50,Dark lord:97',
    'Overrated|Underrated|Pumpkin spice:8,Average sequel:50,Cult classic:90',
    'Useful|Useless|Smartphone:5,Umbrella:30,Chocolate teapot:96',
    'Normal|Weird|Cereal for breakfast:5,Cat in costume:60,Pyjamas at a wedding:92',
    'Scary|Comforting|Horror movie:5,Dark alley:15,Warm blanket:96',
    'Funny|Serious|Clown:5,Sitcom:25,Courtroom:93',
    'Romantic|Unromantic|Candlelit dinner:4,Movie night:35,Parking ticket:95',
    'Healthy|Unhealthy|Kale salad:5,Plain pasta:50,Deep fried butter:97',
    'Safe|Dangerous|Padded room:4,Crossing road:45,Skydiving:90',
    'Easy|Hard|Breathing:2,Making pancakes:30,Brain surgery:96',
    'Boring|Exciting|Waiting room:4,Road trip:60,Rollercoaster:95',
    'Nerdy|Cool|Chess club:5,Hoodie:55,Rock star:94',
    'Fashionable|Outdated|Latest runway:4,Last year jeans:60,Fax machine:96',
    'Classy|Trashy|Opera night:4,Fast food:55,Reality TV brawl:94',
    'Polite|Rude|Saying please:5,Interrupting:70,Spitting on floor:96',
    'Smart|Stupid|Einstein:4,Average student:50,Walking into doors:95',
    'Brave|Cowardly|Firefighter:5,Trying karaoke:45,Hiding under bed:94',
    'Lucky|Unlucky|Lottery win:4,Four leaf clover:15,Broken mirror:90',
    'Famous|Unknown|Taylor Swift:3,Local mayor:60,Neighbour cat:96',
    'Rich|Poor|Billionaire:3,Teacher:60,Broke student:93',
    'Strong|Weak|Superman:3,Gym regular:35,Newborn kitten:94',
    'Beautiful|Ugly|Sunset:5,Parking lot:70,Swamp monster:97',
    'Young|Old|Toddler:4,College student:35,Retirement home:94',
    'Cute|Creepy|Puppy:4,Porcelain doll:62,Clown in sewer:96',
    'Relaxing|Stressful|Spa day:4,Reading:15,Tax deadline:95',
    'Breakfast food|Dinner food|Pancakes:4,Sandwich:42,Steak:95',
    'Snack|Meal|Popcorn:5,Burger:60,Thanksgiving feast:97',
    'Morning drink|Night drink|Coffee:12,Herbal tea:60,Whiskey:94',
    'Solo sport|Team sport|Marathon:5,Doubles tennis:55,Football:96',
    'Friendly animal|Dangerous animal|Golden retriever:5,Wild boar:60,Great white shark:96',
    'Urban|Rural|Times Square:3,Suburbs:45,Farm:96',
    'Winter activity|Summer activity|Skiing:4,Hiking:50,Beach volleyball:96',
    'Fantasy|Reality|Dragon tale:4,Historical novel:55,Biography:92',
    'Villain|Hero|Joker:4,Deadpool:50,Superman:96',
    'Scary movie|Feel-good movie|Saw:3,Thriller:35,Paddington:96',
    'Low-paid job|High-paid job|Intern:5,Teacher:40,Surgeon:92',
    'Boring job|Exciting job|Toll booth:4,Accountant:25,Stunt double:95',
    'Fits in a pocket|Needs a truck|Coin:3,Laptop:50,Grand piano:94',
    'Boring subject|Fascinating subject|Tax law:6,Algebra:35,Dinosaurs:90',
    'Night in|Night out|Pyjamas on sofa:4,Dinner with friends:55,Nightclub:96',
    'Bad habit|Good habit|Nail biting:5,Snoozing alarm:30,Daily exercise:94',
    'Believable|Unbelievable|Weather forecast:10,Magic trick:70,Alien abduction:96',
    'Grown-up|Childish|Paying bills:5,Cooking dinner:30,Playing with toys:95',
    'Messy|Tidy|Teenager bedroom:5,Busy kitchen:35,Hotel bed:95',
    'Sporty|Lazy|Olympian:3,Weekend jogger:30,Couch potato:96',
    'Introvert|Extrovert|Hermit:3,Coffee with one friend:35,Party host:95',
    'Morning person|Night owl|Sunrise yoga:4,Brunch:40,Midnight snack:96',
    'Impulsive|Cautious|Spontaneous tattoo:4,Last-minute trip:30,Checking locks thrice:94',
    'Optimistic|Pessimistic|Sunshine thoughts:5,Cloudy outlook:75,Doomsday prepper:96',
    'Casual|Formal|Pyjamas:4,Jeans and tee:25,Tuxedo:96',
    'Rare|Common|Unicorn:3,Four leaf clover:30,Pigeon:96',
    'Natural|Artificial|Waterfall:4,Bonsai tree:50,Plastic flower:96',
    'Modern|Ancient|Smartphone:3,Cassette tape:55,Pyramids:96',
    'Public|Private|Concert:4,Group chat:45,Diary:96',
    'Legal|Illegal|Buying bread:3,Jaywalking:70,Bank robbery:97',
    'Selfless|Selfish|Blood donor:5,Sharing fries:25,Stealing last cookie:90',
    'Humble|Arrogant|Quiet helper:6,Proud winner:55,Celebrity boasting:95',
    'Trustworthy|Suspicious|Best friend:4,Stranger:55,Used car salesman:92',
    'Kind|Cruel|Hugging a friend:4,Ignoring a text:55,Villain laugh:96',
    'Calm|Wild|Meditation:3,Park stroll:30,Mosh pit:96',
    'Quiet place|Noisy place|Library:4,Park:35,Stadium:96',
    'Sad song|Happy song|Funeral hymn:5,Ballad:25,Birthday song:95',
    'Slow dance|Fast dance|Wedding slow dance:5,Salsa:65,Breakdancing:95',
    'Expensive hobby|Cheap hobby|Yachting:3,Photography:40,Library reading:94',
    'Thoughtful gift|Thoughtless gift|Handmade album:4,Gift card:60,Regifted candle:94',
    'Best pizza topping|Worst pizza topping|Cheese:3,Mushroom:30,Gummy bears:97',
    'Pet|Wild animal|Hamster:4,Fox in garden:60,Tiger:96',
    'Under the sea|In the sky|Submarine:3,Boat:25,Airplane:95',
    'Day|Night|Sunrise:10,Dusk:62,Midnight:97',
    'Hot drink|Cold drink|Hot chocolate:4,Lukewarm water:50,Slushie:96',
    'Past|Future|Dinosaurs:5,Today:50,Flying cars:92',
    'Starter|Dessert|Soup:15,Main course:50,Ice cream:95',
    'Chaotic|Organized|Toddler party:5,Open plan office:40,Military parade:96',
    'Gentle|Violent|Lullaby:4,Pillow fight:35,Action movie:90',
    'Common knowledge|Expert knowledge|Colours:5,Capital cities:30,Quantum physics:95',
    'Weekday|Weekend|Monday morning:3,Friday night:70,Sunday brunch:96',
    'Indoor|Outdoor|Bathtub:10,Porch:62,Mountain top:96',
    'Work|Play|Meeting:5,Gardening:50,Video game:95',
    'Luxury|Necessity|Diamond ring:4,Smartphone:55,Water:97',
    'Mainstream|Alternative|Top 40 hit:5,Indie band:70,Experimental noise:96',
    'Realistic|Cartoonish|Photograph:3,Anime:75,Stick figure:96',
    'Delicious|Disgusting|Chocolate cake:4,Plain toast:50,Rotten egg:97',
    'Short|Long|Tweet:4,Sitcom episode:30,Trilogy marathon:95',
    'Light meal|Heavy meal|Salad:4,Sandwich:40,Full roast dinner:96',
    'Beginner|Expert|First day:3,Hobbyist:40,Grandmaster:97',
    'Gentle sport|Extreme sport|Bowls:5,Tennis:35,Base jumping:97',
    'Underwhelming|Overwhelming|Soggy sparkler:4,Good sandwich:45,Black Friday crowd:94',
    'Mundane|Magical|Stapler:4,Mirror:45,Wand:94',
    'Safe topic|Taboo topic|Weather chat:4,Salary:55,Politics at dinner:90',
    'Everyday|Once in a lifetime|Brushing teeth:3,Birthday:45,Moon landing:96',
    'Sticky|Slippery|Honey:5,Wet soap:80,Ice rink:96',
    'Round|Pointy|Ball:3,Ice cream cone:55,Needle:97',
    'Bitter|Sweet|Black coffee:5,Dark chocolate:35,Candy floss:97',
    'Sunny|Stormy|Beach day:4,Cloudy afternoon:55,Thunderstorm:96',
    'Lonely|Crowded|Desert island:4,Quiet cafe:35,Rush hour train:94',
    'Plain|Fancy|Cardboard box:4,Birthday cake:55,Royal palace:96',
    'Predictable|Surprising|Sunrise tomorrow:3,Rom-com ending:30,Plot twist:93',
    'Digital|Analog|Smartphone:4,Digital watch:20,Vinyl record:94',
    'Fresh|Stale|Just baked bread:4,Last week bread:70,Fossil biscuit:96',
    'Fleeting|Everlasting|Soap bubble:3,Birthday balloon:30,Pyramids:92',
    'Obvious|Mysterious|Stop sign:3,Locked box:60,Bermuda Triangle:96',
    'Flat|Mountainous|Pancake:3,Rolling hills:50,Himalayas:97',
    'Wise|Naive|Old owl:4,Teenager:60,Newborn puppy:92',
    'Forgettable|Memorable|Elevator music:4,Grocery list:30,First kiss:96',
    'Generous|Stingy|Millionaire donor:4,Splitting the bill:55,Counting pennies:94',
    'Touristy|Off the beaten path|Eiffel Tower:3,City park:45,Secret cove:95',
    'Hot-tempered|Easygoing|Volcano mood:3,Grumpy morning:30,Surfer dude:94',
    'Old-fashioned|Futuristic|Horse and cart:4,Today car:60,Spaceship:95',
    'Creative|Logical|Painting:4,Cooking:30,Mathematics:96',
    'Mountain|Ocean|Snowy peak:3,Lake:50,Coral reef:96',
    'Toy|Tool|Teddy bear:3,Swiss army knife:55,Hammer:94',
    'Useful superpower|Useless superpower|Flight:6,Telepathy:30,Talking to houseplants:92',
    'Warm colour|Cool colour|Red:5,Green:55,Blue:95',
    'Fast food|Slow food|Drive thru burger:4,Pizza delivery:25,Overnight stew:94',
    'Big city|Small town|New York:3,Medium town:55,Tiny village:96',
    'Instant|Eternal|Blink:3,Cooking dinner:50,Building a cathedral:97',
    'Comedy|Tragedy|Slapstick:5,Dramedy:50,Greek tragedy:96',
    'Pleasant weather|Terrible weather|Spring breeze:6,Drizzle:55,Hurricane:96',
    'Few|Many|Pair of shoes:5,Handful of coins:25,Stars in the sky:97',
    'Minor crime|Major crime|Littering:5,Shoplifting:30,Bank robbery:90',
    'Cuddly|Prickly|Teddy bear:3,Cat:25,Porcupine:94',
    'Raw|Burnt|Sushi:6,Medium rare steak:45,Charred toast:96',
    'Relaxing holiday|Adventure holiday|Spa weekend:4,City break:45,Safari trek:94',
    'Sleepy|Energetic|Hibernating bear:3,Monday morning:25,Kid on sugar:96',
    'Pleasant sound|Annoying sound|Birdsong:4,Rain:20,Chalkboard scratch:97',
    'Formal language|Slang|Legal contract:4,Email to boss:25,Text to friend:90',
    'Trivial|Vital|Dust speck:3,Daily newspaper:40,Heart transplant:96',
    'Near|Far|Next door:3,Another city:55,Mars:97',
    'Fragile|Durable|Eggshell:3,Phone screen:25,Anvil:97',
    'Underdressed|Overdressed|Beachwear at work:6,Smart casual:50,Ball gown at cafe:94',
    'Gloomy|Cheerful|Rainy funeral:4,Overcast Monday:25,Sunny parade:96',
    'Famous food|Local secret food|Pizza:5,Regional stew:55,Grandma recipe:94',
    'Gift for a child|Gift for a grandparent|Toy robot:4,Board game:35,Knitted slippers:96',
    'Easy to find|Hard to find|Phone in pocket:4,Lost sock:60,Needle in haystack:96',
    'Vegetable|Dessert|Broccoli:4,Carrot cake:60,Chocolate fondant:96',
    'Appropriate|Inappropriate|Handshake:4,Hug at interview:60,Singing at funeral:94',
    'Ancient hero|Modern hero|Hercules:4,Knight:20,Astronaut:90',
    'Useful tool|Pointless gadget|Hammer:5,Egg separator:70,Banana slicer:93',
    'Peaceful|Chaotic|Zen garden:3,Quiet street:25,Food fight:95'
  ];

  const SPEC = SPEC_RAW.map(s => {
    const [l, r, c] = s.split('|');
    return { l, r, c: c.split(',').map(x => { const k = x.lastIndexOf(':'); return [x.slice(0, k), +x.slice(k + 1)]; }) };
  });
  const WL_COL = ['#2f7bf6', '#f2791c'];
  const WL_TN = ['Blue', 'Orange'];
  const WL_TIMES = [null, { clue: 120, dial: 90, guess: 40 }, { clue: 60, dial: 45, guess: 20 }];
  const WL_DEF = { target: 10, timer: 0, wedge: 1, bot: 'normal' };
  const WL_IDLE = 150000;
  const WL_SIG = { easy: 14, normal: 9, hard: 5 };
  const wlWedge = (d, w) => d <= 1.67 * w ? 4 : d <= 5 * w ? 3 : d <= 8.33 * w ? 2 : 0;
  const specCols = i => { const a = (i * 47 + 200) % 360, b = (a + 130 + (i * 29) % 90) % 360; return [`hsl(${a} 78% 54%)`, `hsl(${b} 78% 54%)`]; };
  const wlCfg = o => {
    const c = Object.assign({}, WL_DEF, o || {});
    c.target = [7, 10, 12].includes(+c.target) ? +c.target : 10;
    c.timer = [0, 1, 2].includes(+c.timer) ? +c.timer : 0;
    c.wedge = [.75, 1, 1.5].includes(+c.wedge) ? +c.wedge : 1;
    if (!WL_SIG[c.bot]) c.bot = 'normal';
    return c;
  };
  const clueBad = (txt, card) => {
    if (!txt) return 'Write a clue first.';
    if (/\d/.test(txt)) return 'No numbers in the clue.';
    const n = norm(txt).split(' ');
    for (const lab of [card.l, card.r]) {
      for (const w of norm(lab).split(' ')) if (w.length > 3 && n.includes(w)) return 'Do not use a word from the spectrum.';
    }
    return '';
  };

  function wlEngine(init) {
    const S = init.S || (() => {
      const o = wlCfg(init.o);
      const P = init.players.map((p, i) => ({ n: clean(p.name, 16) || 'Player', bot: false, t: i % 2, hid: p.id || null }));
      const size = init.solo ? 4 : Math.max(init.size || 0, P.length);
      if (init.solo) { P[0].t = 0; }
      if (init.bots || init.solo) {
        const nm = botNames(Math.max(0, size - P.length), P.map(p => p.n));
        for (let i = P.length, k = 0; i < size; i++, k++) P.push({ n: nm[k], bot: true, t: i % 2, hid: null });
      }
      const st = { g: 'wl', ph: 'teams', P, sc: [0, 0], tn: 0, first: ri(2), at: 0, ps: -1, pi: [ri(9), ri(9)], deck: [], cards: [], pick: -1, clue: '', dial: 50, votes: {}, vl: [], res: null, nx: {}, chat: [], o, dl: 0, ba: 0, bd: null, bv: {}, win: -1 };
      return st;
    })();
    const E = { S };
    const tms = () => WL_TIMES[S.o.timer];
    const members = t => S.P.map((p, i) => i).filter(i => S.P[i].t === t);
    const humans = list => list.filter(i => !S.P[i].bot);
    const guessers = () => members(S.at).filter(i => i !== S.ps);
    const voters = () => members(1 - S.at);
    const drawCard = () => { if (S.deck.length < 2) S.deck = shuffle(SPEC.map((c, i) => i)); return S.deck.pop(); };
    const setDl = (now, k) => { const t = tms(); S.dl = t ? now + t[k] * 1000 : 0; };

    function fill() {
      for (let t = 0; t < 2; t++) {
        while (members(t).length < 2) {
          const nm = botNames(1, S.P.map(p => p.n))[0];
          S.P.push({ n: nm, bot: true, as: true, t, hid: null });
        }
      }
    }
    function startGame(now) {
      S.P = S.P.filter(p => !p.as);
      fill();
      S.sc = [0, 0]; S.tn = 0; S.first = ri(2); S.win = -1; S.res = null; S.chat = [];
      startTurn(now);
    }
    function psychicOf(t) {
      const m = members(t), c = m.filter(i => !S.P[i].as), list = c.length ? c : m;
      const k = S.pi[t] % list.length; S.pi[t]++;
      return list[k];
    }
    function startTurn(now) {
      S.tn++;
      S.at = (S.first + S.tn - 1) % 2;
      S.ps = psychicOf(S.at);
      S.cards = [0, 1].map(() => ({ c: drawCard(), t: 8 + Math.random() * 84 }));
      S.pick = -1; S.clue = ''; S.dial = 50; S.votes = {}; S.vl = []; S.res = null; S.nx = {}; S.bd = null; S.bv = {};
      S.ph = 'clue'; setDl(now, 'clue');
      S.ba = S.P[S.ps].bot ? now + 2200 + Math.random() * 2600 : 0;
    }
    function botClue(now) {
      const k = ri(2), card = SPEC[S.cards[k].c], cl = rnd(card.c);
      S.cards[k].t = clamp(cl[1] + gauss() * 2.2, 7, 93);
      S.pick = k; S.clue = cl[0];
      enterDial(now);
    }
    function botDial(now) {
      if (S.bd || humans(guessers()).length) return false;
      const sg = WL_SIG[S.o.bot], t = S.cards[S.pick].t;
      S.bd = { from: S.dial, to: clamp(t + gauss() * sg, 3, 97), s: now + 1200, d: 2400 + Math.random() * 1600 };
      S.ba = S.bd.s + S.bd.d + 900;
      return true;
    }
    function enterDial(now) {
      S.ph = 'dial'; S.dial = 50; setDl(now, 'dial'); S.bd = null; S.ba = 0;
      botDial(now);
    }
    function lock(now) {
      S.ph = 'guess'; S.votes = {}; S.vl = []; S.bd = null; S.ba = 0; setDl(now, 'guess');
      S.bv = {};
      voters().forEach(i => { if (S.P[i].bot) S.bv[i] = now + 1600 + Math.random() * 3600; });
      if (!voters().length) reveal(now);
    }
    function castBot(i) {
      const t = S.cards[S.pick].t, dir = t < S.dial ? 'L' : 'R';
      const conf = clamp(.55 + Math.abs(t - S.dial) / 28, .55, .93) * (S.o.bot === 'hard' ? 1 : S.o.bot === 'easy' ? .85 : .93);
      S.votes[i] = Math.random() < conf ? dir : (dir === 'L' ? 'R' : 'L');
      S.vl.push(i);
    }
    function resolveVote() {
      const c = { L: 0, R: 0 };
      S.vl.forEach(i => { c[S.votes[i]]++; });
      if (!S.vl.length) return null;
      if (c.L === c.R) return S.votes[S.vl[0]];
      return c.L > c.R ? 'L' : 'R';
    }
    function reveal(now) {
      const t = S.cards[S.pick].t, d = Math.abs(t - S.dial), pts = wlWedge(d, S.o.wedge), dir = t < S.dial ? 'L' : 'R', vote = resolveVote();
      const bonus = pts < 4 && vote && vote === dir ? 1 : 0;
      S.sc[S.at] += pts; S.sc[1 - S.at] += bonus;
      S.res = { pts, bonus, dir, vote, d: Math.round(d * 10) / 10 };
      S.ph = 'reveal'; S.dl = now + 16000; S.nx = {};
    }
    function advance(now) {
      if (S.tn % 2 === 0 && Math.max(S.sc[0], S.sc[1]) >= S.o.target && S.sc[0] !== S.sc[1]) {
        S.ph = 'over'; S.win = S.sc[0] > S.sc[1] ? 0 : 1; S.dl = 0; return;
      }
      startTurn(now);
    }

    E.act = (seat, m, now, ld) => {
      const r = doAct(seat, m, now, ld);
      if (r) S.ia = now;
      return r;
    };
    const doAct = (seat, m, now, ld) => {
      const me = S.P[seat];
      if (!me || !m || typeof m !== 'object') return false;
      const act = me.t === S.at;
      switch (m.t) {
        case 'team':
          if (S.ph !== 'teams' || (m.v !== 0 && m.v !== 1)) return false;
          me.t = m.v; return true;
        case 'shuf': {
          if (S.ph !== 'teams' || !ld) return false;
          const hs = shuffle(S.P.map((p, i) => i).filter(i => !S.P[i].bot));
          hs.forEach((i, k) => { S.P[i].t = k % 2; });
          return true;
        }
        case 'opt': {
          if (!(S.ph === 'teams' || S.ph === 'over') || !ld) return false;
          const o = Object.assign({}, S.o); o[m.k] = m.v;
          if (!(m.k in WL_DEF)) return false;
          S.o = wlCfg(o); return true;
        }
        case 'start':
          if (S.ph !== 'teams' || !ld) return false;
          startGame(now); return true;
        case 'clue': {
          if (S.ph !== 'clue' || seat !== S.ps || (m.k !== 0 && m.k !== 1)) return false;
          const txt = tame(clean(m.x, 80));
          if (clueBad(txt, SPEC[S.cards[m.k].c])) return false;
          S.pick = m.k; S.clue = txt; enterDial(now); return true;
        }
        case 'dial':
          if (S.ph !== 'dial' || !act || seat === S.ps || me.bot || typeof m.v !== 'number' || !isFinite(m.v)) return false;
          S.dial = Math.round(clamp(m.v, 0, 100) * 10) / 10; return true;
        case 'lock':
          if (S.ph !== 'dial' || !act || seat === S.ps || me.bot) return false;
          lock(now); return true;
        case 'vote':
          if (S.ph !== 'guess' || act || me.bot || (m.d !== 'L' && m.d !== 'R') || S.votes[seat]) return false;
          S.votes[seat] = m.d; S.vl.push(seat);
          if (voters().every(i => S.votes[i])) reveal(now);
          return true;
        case 'next':
          if (S.ph !== 'reveal' || me.bot || S.nx[seat]) return false;
          S.nx[seat] = 1;
          if (S.P.every((p, i) => p.bot || S.nx[i])) advance(now);
          return true;
        case 'say': {
          const x = tame(clean(m.x, 140));
          if (!x || (S.ph === 'dial' && seat === S.ps) || now - (me.ct || -1e9) < 700) return false;
          me.ct = now;
          S.chat.push({ s: seat, t: me.t, x });
          if (S.chat.length > 60) S.chat.shift();
          return true;
        }
        case 'again':
          if (S.ph !== 'over' || !ld) return false;
          startGame(now); return true;
        case 'teams':
          if (S.ph !== 'over' || !ld) return false;
          S.P = S.P.filter(p => !p.as); S.ph = 'teams'; return true;
      }
      return false;
    };

    E.tick = now => {
      let ch = false;
      if (S.ph !== S.ip) { S.ip = S.ph; S.ia = now; }
      const idle = !S.dl && now - (S.ia || now) > WL_IDLE;
      if (S.ph === 'clue') {
        if (S.P[S.ps].bot && now >= S.ba) { botClue(now); ch = true; }
        else if ((S.dl && now >= S.dl) || idle) {
          S.res = { skip: 1 }; S.pick = -1; S.ph = 'reveal'; S.dl = now + 6000; S.nx = {}; ch = true;
        }
      } else if (S.ph === 'dial') {
        if (S.bd) {
          const k = clamp((now - S.bd.s) / S.bd.d, 0, 1), e = 1 - Math.pow(1 - k, 3), v = Math.round((S.bd.from + (S.bd.to - S.bd.from) * e) * 10) / 10;
          if (v !== S.dial) { S.dial = v; ch = true; }
          if (now >= S.ba) { lock(now); ch = true; }
        } else if (botDial(now)) ch = true;
        else if ((S.dl && now >= S.dl) || idle) { lock(now); ch = true; }
      } else if (S.ph === 'guess') {
        for (const i of voters()) if (S.P[i].bot && !S.votes[i] && now >= S.bv[i]) { castBot(i); ch = true; }
        if (S.ph === 'guess') {
          if (voters().every(i => S.votes[i]) || (S.dl && now >= S.dl) || idle) { reveal(now); ch = true; }
        }
      } else if (S.ph === 'reveal') {
        if (now >= S.dl) { advance(now); ch = true; }
      }
      return ch;
    };

    E.seatOut = i => {
      const p = S.P[i]; if (!p || p.bot) return;
      p.bot = true; p.hid = null;
      if (S.ph === 'clue' && i === S.ps) S.ba = 1;
      if (S.ph === 'guess' && S.votes[i] === undefined) S.bv[i] = 0;
    };

    E.view = (seat, now) => {
      const me = S.P[seat] || S.P[0], psy = seat === S.ps && S.ph !== 'teams' && S.ph !== 'over';
      const v = {
        g: 'wl', ph: S.ph, o: S.o, sc: S.sc, at: S.at, tn: S.tn, mt: me.t, psy: psy ? 1 : 0, ps: S.ps, win: S.win,
        P: S.P.map((p, i) => ({ n: p.n, t: p.t, bot: p.bot ? 1 : 0, as: p.as ? 1 : 0, ps: i === S.ps && S.ph !== 'teams' && S.ph !== 'over' ? 1 : 0, vo: S.votes[i] ? 1 : 0, nx: S.nx[i] ? 1 : 0 })),
        tl: S.dl ? Math.max(0, S.dl - now) : 0, clue: S.clue, dial: S.dial, res: S.res,
        chat: S.chat.filter(c => c.t === me.t).map(c => ({ n: S.P[c.s] ? S.P[c.s].n : '?', x: c.x, me: c.s === seat ? 1 : 0 }))
      };
      if (S.ph === 'clue') {
        v.hint = psy ? S.cards.map(c => ({ i: c.c, l: SPEC[c.c].l, r: SPEC[c.c].r, t: Math.round(c.t * 10) / 10 })) : null;
      } else if (S.pick >= 0) {
        const c = S.cards[S.pick];
        v.card = { i: c.c, l: SPEC[c.c].l, r: SPEC[c.c].r };
        if (psy || S.ph === 'reveal') v.tgt = Math.round(c.t * 10) / 10;
      }
      if (S.ph === 'guess') v.mv = S.votes[seat] || '';
      if (S.ph === 'reveal') v.votes = S.votes;
      return v;
    };
    return E;
  }

  const WL_CX = 210, WL_CY = 204, WL_R = 190, WL_RI = 174;
  const wlPol = (p, r) => { const a = Math.PI * (1 - p / 100); return [WL_CX + r * Math.cos(a), WL_CY - r * Math.sin(a)]; };
  const wlSector = (a, b, r) => {
    a = clamp(a, 0, 100); b = clamp(b, 0, 100);
    const [x1, y1] = wlPol(a, r), [x2, y2] = wlPol(b, r);
    return `M${WL_CX} ${WL_CY}L${x1.toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z`;
  };
  const wlHalf = (r, s) => s < 0
    ? `M${WL_CX} ${WL_CY}L${WL_CX - r} ${WL_CY}A${r} ${r} 0 0 1 ${WL_CX} ${WL_CY - r}Z`
    : `M${WL_CX} ${WL_CY}L${WL_CX} ${WL_CY - r}A${r} ${r} 0 0 1 ${WL_CX + r} ${WL_CY}Z`;
  const wlDialSVG = () => {
    let ticks = '';
    for (let p = 0; p <= 100; p += 5) {
      const big = p % 25 === 0, [x1, y1] = wlPol(p, WL_R - 1), [x2, y2] = wlPol(p, WL_R - (big ? 13 : 7));
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }
    return `<svg class="wl-dial" viewBox="0 0 420 240" tabindex="0" role="slider" aria-label="Dial" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
<defs><linearGradient id="wlg" x1="0" x2="1" y1="0" y2="0"><stop class="g0" offset="0"/><stop class="g1" offset="1"/></linearGradient>
<clipPath id="wlc"><path d="M${WL_CX - WL_RI} ${WL_CY}A${WL_RI} ${WL_RI} 0 0 1 ${WL_CX + WL_RI} ${WL_CY}Z"/></clipPath>
<pattern id="wlp" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="5" height="12" fill="rgba(255,255,255,.055)"/></pattern>
<linearGradient id="wld" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#383e72"/><stop offset="1" stop-color="#1c2042"/></linearGradient></defs>
<path class="face" d="M${WL_CX - WL_R} ${WL_CY}A${WL_R} ${WL_R} 0 0 1 ${WL_CX + WL_R} ${WL_CY}Z" fill="url(#wlg)"/>
<g class="tk" stroke="rgba(255,255,255,.75)" stroke-width="2" stroke-linecap="round">${ticks}</g>
<g clip-path="url(#wlc)">
<path d="${wlSector(0, 100, WL_RI)}" fill="rgba(255,255,255,.14)"/>
<g class="wd" opacity="0"><path class="w2 a"/><path class="w2 b"/><path class="w3 a"/><path class="w3 b"/><path class="w4"/><g class="wt" font-family="var(--sans)" font-weight="900" font-size="13" fill="#fff" text-anchor="middle"></g></g>
<g class="doors" data-s="closed"><g class="dl"><path d="${wlHalf(WL_RI + 2, -1)}" fill="url(#wld)"/><path d="${wlHalf(WL_RI + 2, -1)}" fill="url(#wlp)"/><path d="${wlHalf(WL_RI - 16, -1)}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/><path d="${wlHalf(WL_RI - 52, -1)}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="2"/></g>
<g class="dr"><path d="${wlHalf(WL_RI + 2, 1)}" fill="url(#wld)"/><path d="${wlHalf(WL_RI + 2, 1)}" fill="url(#wlp)"/><path d="${wlHalf(WL_RI - 16, 1)}" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2"/><path d="${wlHalf(WL_RI - 52, 1)}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="2"/></g>
<line x1="${WL_CX}" y1="${WL_CY}" x2="${WL_CX}" y2="${WL_CY - WL_RI}" stroke="rgba(0,0,0,.35)" stroke-width="2"/></g>
</g>
<g class="nd" style="transform-origin:${WL_CX}px ${WL_CY}px;opacity:0"><path class="nb" d="M${WL_CX - 7} ${WL_CY}L${WL_CX} ${WL_CY - WL_R + 3}L${WL_CX + 7} ${WL_CY}Z" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle class="nh" cx="${WL_CX}" cy="${WL_CY}" r="17" stroke="#fff" stroke-width="4"/></g>
<rect x="${WL_CX - 150}" y="${WL_CY + 12}" width="300" height="2" rx="1" fill="rgba(0,0,0,.08)"/>
</svg>`;
  };

  const WL_HOW = `<p><b>Goal.</b> Two teams take turns. The <b>psychic</b> sees a hidden target on a spectrum between two opposites (for example Hot and Cold) and gives a clue that points to it. Their teammates turn the dial to where they think the target is.</p>
<p><b>Clue.</b> One word or short phrase. No numbers, and no word that appears on the spectrum. The psychic then stays silent.</p>
<p><b>Score.</b> The cover slides open. The target has a bullseye worth <b>4</b>, then <b>3</b> on each side, then <b>2</b>. Before the reveal the other team calls whether the target is further <b>left</b> or <b>right</b> of the dial. If they are right and the guess was not a bullseye, they win <b>1</b> point.</p>
<p><b>Win.</b> First team to the target score wins, once both teams have had the same number of turns. Ties play on.</p>
<p><b>Keys.</b> Drag the dial or use <kbd>&larr;</kbd><kbd>&rarr;</kbd> (hold <kbd>Shift</kbd> for big steps), <kbd>Enter</kbd> locks it in, <kbd>L</kbd> / <kbd>R</kbd> calls left or right.</p>
<p><b>Bots.</b> Bots fill empty seats. A bot psychic uses a prepared clue. Bot teammates guess close to the target with some error, so they are weaker or stronger by the bot level in the options.</p>`;

  function wlMount(root, api) {
    const app = h('div', 'wl-app');
    app.innerHTML = `<div class="wl-bar"><div class="wl-team t0" style="--tc:${WL_COL[0]}"><span class="nm">${WL_TN[0]}</span><b class="sc">0</b><i class="pr"><u></u></i></div>
<div class="wl-mid"><span class="rd"></span><span class="tm"></span></div>
<div class="wl-team t1" style="--tc:${WL_COL[1]}"><span class="nm">${WL_TN[1]}</span><b class="sc">0</b><i class="pr"><u></u></i></div>
<button type="button" class="wl-x" aria-label="Leave game" title="Leave game"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="wl-tb"><u></u></div>
<div class="wl-body"><div class="wl-stage"><div class="wl-clue"></div><div class="wl-dwrap">${wlDialSVG()}<div class="wl-pop" hidden></div></div><div class="wl-ends"><span class="e0"></span><span class="e1"></span></div></div>
<div class="wl-side"><div class="wl-panel pnl"></div><div class="wl-chat pnl" hidden><div class="lab">Team chat</div><div class="ms"></div><form class="cf"><input class="g-input" maxlength="140" placeholder="Talk with your team" aria-label="Team chat message" autocomplete="off"><button type="submit" class="g-btn sm">Send</button></form></div></div></div>`;
    root.append(app);
    app.hidden = true;
    const q = s => app.querySelector(s);
    const svg = q('.wl-dial'), doors = q('.doors'), nd = q('.nd'), wd = q('.wd'), panel = q('.wl-panel'), chatEl = q('.wl-chat'), ms = q('.ms');
    const L = { v: null, pk: 0, drag: false, local: 50, sentAt: 0, last: 50, key: '', opened: false, prev: { ph: '', tn: 0 }, T: { left: 0, at: 0, tot: 0 }, tickAt: 50, cn: -1, err: '' };

    const G = Glue(root, api, {
      key: 'wavelength', title: 'Wavelength', sizes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], def: 6, max: 12,
      logo: `<svg viewBox="0 0 120 70" width="150" style="display:block;margin:0 auto 6px"><defs><linearGradient id="wlm" x1="0" x2="1"><stop offset="0" stop-color="#2f7bf6"/><stop offset="1" stop-color="#f2791c"/></linearGradient></defs><path d="M8 62a52 52 0 0 1 104 0z" fill="url(#wlm)"/><path d="M60 62L84 24" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="62" r="8" fill="#1c2042" stroke="#fff" stroke-width="3"/></svg><div class="kick">Team party game</div><h3>Wavelength</h3><p>Give a clue. Turn the dial. Read each other's minds.</p>`,
      how: WL_HOW, soloLabel: 'Play solo with bots',
      build: i => wlEngine({ players: i.players, size: i.size, bots: i.bots, solo: i.solo, o: i.cfg }),
      restore: S => wlEngine({ S }),
      live: S => S.ph !== 'teams' && S.ph !== 'over',
      cfg: () => ({}),
      resumeInfo: S => `Turn ${S.tn}, ${WL_TN[0]} ${S.sc[0]} - ${WL_TN[1]} ${S.sc[1]}.`,
      onView: v => render(v),
      onReset: () => { L.v = null; app.hidden = true; clearTimeout(L.rt); },
      onStart: () => {}
    });
    const X = G.X, sfx = G.sfx, pane = G.pane;
    api.label('Team points');

    const canDial = v => v.ph === 'dial' && v.mt === v.at && !v.psy;
    const canVote = v => v.ph === 'guess' && v.mt !== v.at && !v.mv;
    const pName = (v, i) => (v.P[i] || {}).n || '?';
    const teamTag = t => `<b style="color:${WL_COL[t]}">${WL_TN[t]}</b>`;

    function setDoors(s, instant) {
      if (doors.dataset.s === s) return;
      if (instant) { doors.classList.add('nt'); doors.dataset.s = s; void doors.getBoundingClientRect(); doors.classList.remove('nt'); }
      else doors.dataset.s = s;
    }
    function setNeedle(p) {
      nd.style.transform = `rotate(${((p - 50) * 1.8).toFixed(2)}deg)`;
      svg.setAttribute('aria-valuenow', Math.round(p));
    }
    function wedges(t, w) {
      const z = (a, b) => wlSector(t + a * w, t + b * w, WL_RI);
      const set = (cl, d) => { wd.querySelector(cl).setAttribute('d', d); };
      set('.w2.a', z(-8.33, -5)); set('.w3.a', z(-5, -1.67)); set('.w4', z(-1.67, 1.67)); set('.w3.b', z(1.67, 5)); set('.w2.b', z(5, 8.33));
      const lab = (d, n) => { const [x, y] = wlPol(clamp(t + d * w, 0, 100), WL_RI - 14); return `<text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}">${n}</text>`; };
      wd.querySelector('.wt').innerHTML = lab(-6.67, 2) + lab(-3.33, 3) + lab(0, 4) + lab(3.33, 3) + lab(6.67, 2);
    }

    function onPhase(v, pv) {
      const turnNew = pv.tn !== v.tn || pv.ph === '';
      if (v.ph === 'clue' && turnNew) { q('.wl-pop').hidden = true; L.pk = 0; L.opened = false; L.err = ''; setDoors('closed', true); if (v.psy) sfx.arp([660, 880], .09, 'triangle', .05); }
      if (v.ph === 'dial' && pv.ph !== 'dial') { L.drag = false; sfx.arp([523, 659, 784], .08, 'triangle', .05); }
      if (v.ph === 'guess' && pv.ph !== 'guess') sfx.tone(440, .12, 'square', .03, 330);
      if (v.ph === 'reveal') {
        if (pv.ph === 'guess' && pv.tn === v.tn && v.res && !v.res.skip) {
          L.opened = false;
          sfx.noise(.9, .05, 300, .8, 2400);
          L.rt = api.timeout(() => { L.opened = true; reveal(L.v); }, 900);
        } else { L.opened = true; api.timeout(() => reveal(L.v), 0); }
        if (v.res && v.res.skip) sfx.tone(180, .3, 'sawtooth', .04, 120);
      }
      if (v.ph === 'over' && pv.ph !== 'over') {
        const won = v.win === v.mt;
        sfx.arp(won ? [523, 659, 784, 1047, 1319] : [392, 349, 311, 262], .13, 'triangle', .06, .3);
        if (!v.on && won) api.submit(v.sc[v.mt]);
      }
      if (v.ph === 'teams' || v.ph === 'over') setDoors('closed', true);
    }

    function reveal(v) {
      if (!v || v.ph !== 'reveal' || !v.res || v.res.skip) return;
      setDoors('open'); bar(v); api.score(shown(v)[v.mt]);
      const r = v.res, pop = q('.wl-pop');
      pop.hidden = false; pop.className = 'wl-pop p' + r.pts;
      pop.innerHTML = r.pts ? `+${r.pts}` : 'Miss';
      pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '';
      api.timeout(() => { pop.hidden = true; }, 3200);
      const f = r.pts === 4 ? [523, 659, 784, 1047, 1319] : r.pts === 3 ? [523, 659, 784] : r.pts === 2 ? [523, 659] : [233, 196];
      api.timeout(() => sfx.arp(f, .1, r.pts ? 'triangle' : 'sawtooth', r.pts ? .06 : .04, .25), 700);
      updPanel(v);
    }

    const shown = v => {
      const sc = v.sc.slice();
      if (v.ph === 'reveal' && !L.opened && v.res && !v.res.skip) { sc[v.at] -= v.res.pts; sc[1 - v.at] -= v.res.bonus; }
      return sc;
    };
    function bar(v) {
      const live = v.ph !== 'teams' && v.ph !== 'over', sc = shown(v);
      [0, 1].forEach(t => {
        const e = q('.wl-team.t' + t);
        e.querySelector('.sc').textContent = sc[t];
        e.querySelector('u').style.width = Math.min(100, sc[t] / v.o.target * 100) + '%';
        e.classList.toggle('on', live && v.at === t);
        e.classList.toggle('me', v.mt === t);
      });
      q('.rd').textContent = v.ph === 'teams' ? 'First to ' + v.o.target : v.ph === 'over' ? 'Game over' : 'Turn ' + v.tn + ' - first to ' + v.o.target;
    }

    function stage(v) {
      const show = v.ph !== 'teams' && v.ph !== 'over';
      q('.wl-stage').hidden = !show;
      q('.wl-body').classList.toggle('ns', !show);
      if (!show) return;
      let card = v.card || null, tgt = v.tgt;
      if (v.ph === 'clue') { if (v.hint) { const c = v.hint[Math.min(L.pk, 1)]; card = c; tgt = c.t; } else card = null; }
      if (v.ph === 'reveal' && v.res && v.res.skip) card = null;
      const cols = specCols(card ? card.i : 11);
      q('.g0').setAttribute('stop-color', cols[0]); q('.g1').setAttribute('stop-color', cols[1]);
      q('.e0').innerHTML = card ? `<i style="background:${cols[0]}"></i>${esc(card.l)}` : '';
      q('.e1').innerHTML = card ? `${esc(card.r)}<i style="background:${cols[1]}"></i>` : '';
      if (tgt != null) { wedges(tgt, v.o.wedge); wd.setAttribute('opacity', 1); } else wd.setAttribute('opacity', 0);
      const peek = tgt != null && v.ph !== 'reveal';
      if (v.ph === 'reveal') setDoors(L.opened && v.res && !v.res.skip ? 'open' : 'closed', !L.opened && doors.dataset.s !== 'closed');
      else setDoors(peek ? 'peek' : 'closed', false);
      const showNd = v.ph === 'dial' || v.ph === 'guess' || v.ph === 'reveal';
      nd.style.opacity = showNd ? 1 : 0;
      nd.querySelector('.nb').setAttribute('fill', WL_COL[v.at]); nd.querySelector('.nh').setAttribute('fill', WL_COL[v.at]);
      const dg = L.drag && canDial(v);
      nd.classList.toggle('dg', dg);
      setNeedle(dg ? L.local : v.dial);
      svg.classList.toggle('can', canDial(v));
      const cl = q('.wl-clue');
      if (v.ph === 'clue') cl.innerHTML = v.psy ? `<span class="who">You are the psychic</span>Pick a card, then give a clue` : `<span class="who">${teamTag(v.at)} psychic</span>${esc(pName(v, v.ps))} is thinking of a clue`;
      else if (v.res && v.res.skip) cl.innerHTML = `<span class="who">Time is up</span>No clue was given`;
      else cl.innerHTML = `<span class="who">${esc(pName(v, v.ps))} (${WL_TN[v.at]}) says</span><q>${esc(v.clue)}</q>`;
    }

    const optsHTML = v => v.ld ? `<div class="wl-opts"><div class="opt"><span>Points to win</span>${seg('target', [[7, '7'], [10, '10'], [12, '12']], v.o.target)}</div>
<div class="opt"><span>Turn timer</span>${seg('timer', [[0, 'Off'], [1, 'Relaxed'], [2, 'Fast']], v.o.timer)}</div>
<div class="opt"><span>Scoring zones</span>${seg('wedge', [[.75, 'Narrow'], [1, 'Normal'], [1.5, 'Wide']], v.o.wedge)}</div>
<div class="opt"><span>Bot guessing<small>How close bots get to the target</small></span>${seg('bot', [['easy', 'Rusty'], ['normal', 'Normal'], ['hard', 'Sharp']], v.o.bot)}</div></div>` : `<p class="note">Options are set by the party leader: first to ${v.o.target}, timer ${['off', 'relaxed', 'fast'][v.o.timer]}.</p>`;

    function buildPanel(v) {
      let html = '';
      if (v.ph === 'teams') {
        const col = t => `<div class="tc" style="--tc:${WL_COL[t]}"><div class="th">${WL_TN[t]} team</div>${v.P.map((p, i) => p.t === t ? `<div class="pl${i === v.seat ? ' me' : ''}"><i></i>${esc(p.n)}${p.bot ? '<em>bot</em>' : ''}${i === v.seat ? '<em>you</em>' : ''}</div>` : '').join('') || '<div class="pl none">Empty</div>'}${v.mt !== t ? `<button type="button" class="g-btn ghost sm" data-a="tm${t}">Join ${WL_TN[t]}</button>` : ''}</div>`;
        html = `<div class="lab">Teams</div><div class="wl-teams">${col(0)}${col(1)}</div><p class="note">Empty seats are filled with bots so each team has two players.</p>${optsHTML(v)}
<div class="row">${v.ld && v.on ? BTN('shuf', 'Shuffle teams', 'ghost sm') : ''}${v.ld ? BTN('start', 'Start game') : '<span class="chip">Waiting for the host to start</span>'}</div>`;
      } else if (v.ph === 'clue') {
        if (v.psy) {
          html = `<div class="lab">Your cards <span class="chip" style="margin-left:6px">only you can see</span></div><div class="wl-cards">${v.hint.map((c, i) => `<button type="button" class="wl-card${i === L.pk ? ' on' : ''}" data-a="pk${i}"><span>${esc(c.l)}</span><i><u style="left:${c.t}%"></u></i><span>${esc(c.r)}</span></button>`).join('')}</div>
<form class="cf wl-cf"><input class="g-input" maxlength="80" placeholder="Your clue" aria-label="Your clue" autocomplete="off"><button type="submit" class="g-btn">Give clue</button></form><p class="err" role="alert"></p><p class="note">One concept. No numbers, no words from the spectrum. Then stay silent while your team turns the dial.</p>`;
        } else html = `<div class="lab">Waiting</div><p class="big">${esc(pName(v, v.ps))} is picking a card and writing a clue<span class="dots"></span></p>${v.mt === v.at ? '<p class="note">You are on the guessing team. When the clue arrives, discuss it and turn the dial.</p>' : '<p class="note">The other team is up. Get ready to call left or right once they lock in.</p>'}`;
      } else if (v.ph === 'dial') {
        if (v.psy) html = `<div class="lab">Dial</div><p class="big">Your team is guessing</p><p class="note">Do not speak. The dial position is shown live. The target is the bright zone only you can see.</p>`;
        else if (v.mt === v.at) html = `<div class="lab">Your move</div><p class="big">Where is the target?</p><p class="note">Drag the dial or use <kbd>&larr;</kbd><kbd>&rarr;</kbd>. Talk it over in the team chat.</p><div class="row">${BTN('lock', 'Lock in')}</div>`;
        else html = `<div class="lab">Watching</div><p class="big">${teamTag(v.at)} is turning the dial<span class="dots"></span></p><p class="note">Next you call whether the target is further left or right.</p>`;
      } else if (v.ph === 'guess') {
        if (v.mt === v.at) html = `<div class="lab">Locked in</div><p class="big">The other team is calling left or right<span class="dots"></span></p><p class="note vc"></p>`;
        else html = `<div class="lab">Your call</div><p class="big">Is the target further left or right of the needle?</p><div class="wl-lr"><button type="button" class="g-btn${v.mv === 'L' ? '' : ' ghost'}" data-a="vL"${v.mv ? ' disabled' : ''}>&larr; Left</button><button type="button" class="g-btn${v.mv === 'R' ? '' : ' ghost'}" data-a="vR"${v.mv ? ' disabled' : ''}>Right &rarr;</button></div><p class="note vc"></p>`;
      } else if (v.ph === 'reveal') {
        html = `<div class="lab">Result</div><div class="rs" hidden></div><div class="row"><button type="button" class="g-btn" data-a="next" disabled>Next turn</button></div><p class="note rc"></p>`;
      } else if (v.ph === 'over') {
        const w = v.win, you = w === v.mt;
        html = `<div class="wl-win" style="--tc:${WL_COL[w]}"><div class="kick">${v.on ? (you ? 'Your team wins' : 'Game over') : (you ? 'You win' : 'Game over')}</div><h3>${WL_TN[w]} team wins</h3><div class="fin"><span style="color:${WL_COL[0]}">${WL_TN[0]} ${v.sc[0]}</span><span style="color:${WL_COL[1]}">${WL_TN[1]} ${v.sc[1]}</span></div>${[...Array(26)].map(() => `<i class="cf" style="--x:${(Math.random() * 100).toFixed(0)}%;--d:${(Math.random() * 1.6).toFixed(2)}s;--r:${(Math.random() * 360).toFixed(0)}deg;--c:${['#2f7bf6', '#f2791c', '#ffd23f', '#ff4f6d', '#3ddc97'][ri(5)]}"></i>`).join('')}</div>${v.ld ? `<div class="row">${BTN('again', 'Play again')}${BTN('teams', 'Change teams', 'ghost')}${v.on ? BTN('lobby', 'Back to lobby', 'ghost') : ''}</div>` : '<p class="note">Waiting for the host to start another game.</p>'}<div class="row">${BTN('leave', 'Leave', 'ghost sm')}</div>`;
      }
      panel.innerHTML = html;
    }

    function updPanel(v) {
      if (v.ph === 'guess') {
        const c = panel.querySelector('.vc');
        if (c) { const vs = v.P.filter((p, i) => p.t !== v.at), n = vs.filter(p => p.vo).length; c.textContent = `${n} of ${vs.length} have called it`; }
      } else if (v.ph === 'reveal') {
        const rs = panel.querySelector('.rs'), nb = panel.querySelector('[data-a=next]'), rc = panel.querySelector('.rc');
        if (!rs) return;
        const r = v.res, ok = L.opened || r.skip;
        rs.hidden = !ok;
        nb.disabled = !ok;
        if (ok && !rs.innerHTML) {
          const other = 1 - v.at;
          if (r.skip) rs.innerHTML = `<p class="big">No clue in time</p><p class="note">The turn is skipped. The next psychic is up.</p>`;
          else rs.innerHTML = `<p class="big">${['Missed', 'Missed', 'Close', 'So close', 'Bullseye'][r.pts]}${r.pts ? ` - ${teamTag(v.at)} scores +${r.pts}` : ''}</p>${v.votes && Object.keys(v.votes).length ? `<p class="note">${teamTag(other)} said <b>${r.vote === 'L' ? 'left' : 'right'}</b>. The target was ${r.dir === 'L' ? 'left' : 'right'} of the needle${r.bonus ? ` so they score <b>+1</b>.` : r.pts === 4 ? ' (not needed).' : '.'}</p>` : '<p class="note">The other team made no call.</p>'}`;
        }
        const hum = v.P.filter(p => !p.bot);
        rc.textContent = `${hum.filter(p => p.nx).length} of ${hum.length} ready` + (L.T.left ? ` - next turn in ${Math.ceil(Math.max(0, L.T.left - (performance.now() - L.T.at)) / 1000)}s` : '');
        if (v.P[v.seat] && v.P[v.seat].nx) { nb.disabled = true; nb.textContent = 'Ready'; }
      }
    }

    function chat(v) {
      chatEl.hidden = !(v.on && v.ph !== 'teams' && v.ph !== 'over');
      if (chatEl.hidden) return;
      chatEl.querySelector('.lab').innerHTML = `${teamTag(v.mt)} team chat`;
      const sig = v.chat.length + '|' + (v.chat.length ? v.chat[v.chat.length - 1].x : '');
      if (sig !== L.cn) {
        L.cn = sig;
        ms.innerHTML = v.chat.map(c => `<p class="${c.me ? 'me' : ''}"><b>${esc(c.n)}</b> ${esc(c.x)}</p>`).join('') || '<p class="none">No messages yet</p>';
        ms.scrollTop = ms.scrollHeight;
      }
      const inp = chatEl.querySelector('input'), off = v.ph === 'dial' && v.psy;
      inp.disabled = off; inp.placeholder = off ? 'The psychic stays silent' : 'Talk with your team';
    }

    function timer(v) {
      L.T.left = v.tl; L.T.at = performance.now();
      const tot = v.tl ? ((WL_TIMES[v.o.timer] || {})[v.ph === 'clue' ? 'clue' : v.ph] || 0) * 1000 : 0;
      L.T.tot = v.ph === 'reveal' ? (v.res && v.res.skip ? 6000 : 16000) : tot;
      drawTimer();
    }
    function drawTimer() {
      const v = L.v; if (!v) return;
      const t = q('.tm'), b = q('.wl-tb u');
      const left = L.T.left ? Math.max(0, L.T.left - (performance.now() - L.T.at)) : 0;
      t.textContent = left ? fmtT(left) : '';
      t.classList.toggle('hot', left > 0 && left < 10000 && v.ph !== 'reveal');
      b.style.width = left && L.T.tot ? Math.min(100, left / L.T.tot * 100) + '%' : '0';
      if (v.ph === 'reveal') panel.querySelector('.rc') && updPanel(v);
    }
    api.interval(() => {
      if (api.paused && X.role === 'local') { L.T.at = performance.now(); return; }
      if (!L.v) return;
      const left = L.T.left ? L.T.left - (performance.now() - L.T.at) : 0;
      if (left > 0 && left < 10000 && L.v.ph !== 'reveal' && Math.ceil(left / 1000) !== L.tk) { L.tk = Math.ceil(left / 1000); sfx.tone(880, .05, 'square', .02); }
      drawTimer();
    }, 250);

    function render(v) {
      app.hidden = false;
      const pv = L.prev, changed = v.ph !== pv.ph || v.tn !== pv.tn;
      L.v = v;
      if (changed) onPhase(v, pv);
      L.prev = { ph: v.ph, tn: v.tn };
      api.score(shown(v)[v.mt]);
      bar(v); stage(v);
      const key = v.ph === 'teams' ? 'teams' + JSON.stringify([v.P.map(p => [p.n, p.t, p.bot]), v.o, v.ld, v.mt, v.on]) : v.ph === 'over' ? 'over' + v.win + v.ld : [v.ph, v.tn, v.mt === v.at, v.psy, v.mv || '', v.ld].join('|');
      if (key !== L.key || changed) { L.key = key; buildPanel(v); }
      updPanel(v); chat(v); timer(v);
    }

    panel.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a, v = L.v; if (!v) return;
      if (a === 'tm0' || a === 'tm1') X.act({ t: 'team', v: +a[2] });
      else if (a === 'shuf') X.act({ t: 'shuf' });
      else if (a === 'start') X.act({ t: 'start' });
      else if (a === 'lock') lock();
      else if (a === 'vL' || a === 'vR') vote(a[1]);
      else if (a === 'next') next();
      else if (a === 'again') X.act({ t: 'again' });
      else if (a === 'teams') X.act({ t: 'teams' });
      else if (a === 'lobby') X.toLobby();
      else if (a === 'leave') X.leave();
      else if (a === 'pk0' || a === 'pk1') { L.pk = +a[2]; panel.querySelectorAll('.wl-card').forEach((c, i) => c.classList.toggle('on', i === L.pk)); stage(v); sfx.tone(600, .05, 'triangle', .04); }
    });
    bindSeg(panel, (k, val) => X.act({ t: 'opt', k, v: k === 'bot' ? val : +val }));
    panel.addEventListener('submit', e => {
      e.preventDefault();
      const v = L.v, inp = panel.querySelector('.wl-cf input'); if (!v || !inp) return;
      const card = v.hint[Math.min(L.pk, 1)], txt = clean(inp.value, 80), bad = clueBad(txt, card);
      const er = panel.querySelector('.err');
      if (bad) { er.textContent = bad; sfx.tone(180, .15, 'sawtooth', .04); inp.focus(); return; }
      er.textContent = '';
      sfx.tone(700, .1, 'triangle', .05);
      X.act({ t: 'clue', k: Math.min(L.pk, 1), x: txt });
    });
    panel.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.key !== 'Escape') e.stopPropagation(); });
    chatEl.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      const inp = chatEl.querySelector('input'), x = clean(inp.value, 140);
      if (x) { X.act({ t: 'say', x }); inp.value = ''; }
    });
    chatEl.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.key !== 'Escape') e.stopPropagation(); });
    q('.wl-x').addEventListener('click', () => { const v = L.v; if (!v || v.ph === 'teams' || v.ph === 'over') X.leave(); else G.confirmLeave(); });

    function lock() { if (L.v && canDial(L.v)) { sfx.tone(300, .1, 'square', .05, 600); L.drag = false; sendDial(true); X.act({ t: 'lock' }); } }
    function vote(d) { if (L.v && canVote(L.v)) { sfx.tone(d === 'L' ? 400 : 560, .1, 'triangle', .05); X.act({ t: 'vote', d }); } }
    function next() { const v = L.v; if (v && v.ph === 'reveal' && L.opened && !(v.P[v.seat] || {}).nx) X.act({ t: 'next' }); }

    function sendDial(force) {
      const now = performance.now();
      if (!force && now - L.sentAt < 125) { clearTimeout(L.st); L.st = setTimeout(() => sendDial(true), 130); return; }
      clearTimeout(L.st); L.sentAt = now;
      X.act({ t: 'dial', v: L.local });
    }
    function setLocal(p) {
      p = clamp(Math.round(p * 10) / 10, 0, 100);
      if (p === L.local && L.drag) return;
      L.local = p; L.dragAt = performance.now(); setNeedle(p);
      if (Math.abs(p - L.tickAt) >= 2) { L.tickAt = p; sfx.tone(260 + p * 5, .03, 'square', .012); }
      sendDial(false);
    }
    const fromEvent = e => {
      const r = svg.getBoundingClientRect(), k = r.width / 420;
      const dx = e.clientX - (r.left + WL_CX * k), dy = (r.top + WL_CY * k) - e.clientY;
      if (dy <= 0 && Math.abs(dx) < 4 * k) return L.local;
      const a = dy < 0 ? (dx < 0 ? Math.PI : 0) : Math.atan2(dy, dx);
      return (1 - a / Math.PI) * 100;
    };
    svg.addEventListener('pointerdown', e => {
      if (!L.v || !canDial(L.v)) return;
      L.drag = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {}
      svg.focus({ preventScroll: true }); setLocal(fromEvent(e)); e.preventDefault();
    });
    svg.addEventListener('pointermove', e => { if (L.drag && L.v && canDial(L.v)) setLocal(fromEvent(e)); });
    const up = () => { if (L.drag) { L.drag = false; sendDial(true); } };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    const nudge = p => { if (!L.drag) L.local = L.v.dial; L.drag = true; setLocal(typeof p === 'function' ? p(L.local) : p); };
    svg.addEventListener('keydown', e => {
      const v = L.v; if (!v || !canDial(v)) return;
      const st = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') nudge(p => p - st);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') nudge(p => p + st);
      else if (e.key === 'Home') nudge(0); else if (e.key === 'End') nudge(100);
      else if (e.key === 'Enter') lock();
      else return;
      e.preventDefault(); e.stopPropagation();
    });
    svg.addEventListener('keyup', () => { if (L.drag) { L.drag = false; sendDial(true); } });
    api.interval(() => { if (L.drag && L.v && performance.now() - L.dragAt > 900 && !svg.matches(':active')) L.drag = false; }, 400);

    api.on(window, 'keydown', e => {
      const v = L.v;
      if (!v || !pane.el.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest('input,textarea,select,button')) return;
      const k = e.key;
      if (canDial(v)) {
        const st = e.shiftKey ? 5 : 1;
        if (k === 'ArrowLeft') nudge(p => p - st);
        else if (k === 'ArrowRight') nudge(p => p + st);
        else if (k === 'Enter' || k === ' ') lock();
        else return;
        e.preventDefault();
      } else if (canVote(v)) {
        if (k === 'l' || k === 'L' || k === 'ArrowLeft') vote('L'); else if (k === 'r' || k === 'R' || k === 'ArrowRight') vote('R'); else return;
        e.preventDefault();
      } else if (v.ph === 'reveal' && (k === 'Enter' || k === ' ')) { next(); e.preventDefault(); }
    });
    api.on(window, 'keyup', e => { if (L.drag && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { L.drag = false; sendDial(true); } });

    const sync = () => { if (L.v && L.v.ph === 'dial' && !L.drag) L.local = L.v.dial; };
    api.interval(sync, 200);

    root._wl = { L, X, G };
    G.start();
    return { destroy() { G.destroy(); } };
  }

  const WL_CSS = KIT('.gm-wavelength') + `
.gm-wavelength{--wb:#2f7bf6;--wo:#f2791c;container-type:normal}
.gm-wavelength .wl-app{container-type:inline-size;display:flex;flex-direction:column;gap:10px;width:100%}
.gm-wavelength .wl-bar{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) auto;align-items:center;gap:10px}
.gm-wavelength .wl-team{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;padding:9px 14px 12px;border-radius:16px;background:#fff;border:2px solid var(--line);box-shadow:var(--sh-1);transition:border-color .3s,box-shadow .3s,transform .3s var(--spring)}
.gm-wavelength .wl-team.t1{flex-direction:row-reverse;text-align:right}
.gm-wavelength .wl-team .nm{font:900 13px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--tc)}
.gm-wavelength .wl-team .sc{margin-left:auto;font:900 28px/1 var(--sans);font-variant-numeric:tabular-nums;color:var(--ink)}
.gm-wavelength .wl-team.t1 .sc{margin-left:0;margin-right:auto}
.gm-wavelength .wl-team .pr{position:absolute;left:0;right:0;bottom:0;height:5px;background:var(--sunk)}
.gm-wavelength .wl-team .pr u{display:block;height:100%;width:0;background:var(--tc);transition:width .9s var(--ease)}
.gm-wavelength .wl-team.on{border-color:var(--tc);box-shadow:0 0 0 4px color-mix(in srgb,var(--tc) 20%,transparent),var(--sh-2);transform:translateY(-2px)}
.gm-wavelength .wl-team.me:after{content:"YOUR TEAM";position:absolute;top:4px;left:14px;font:900 8.5px/1 var(--sans);letter-spacing:.1em;color:var(--muted)}
.gm-wavelength .wl-team.t1.me:after{left:auto;right:14px}
.gm-wavelength .wl-mid{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:84px;text-align:center}
.gm-wavelength .wl-mid .rd{font:800 11px/1.2 var(--sans);color:var(--muted)}
.gm-wavelength .wl-mid .tm{font:900 20px/1 var(--sans);font-variant-numeric:tabular-nums;min-height:20px}
.gm-wavelength .wl-mid .tm.hot{color:var(--bad);animation:wlHot .5s infinite alternate}
@keyframes wlHot{to{transform:scale(1.15)}}
.gm-wavelength .wl-x{width:40px;height:40px;border-radius:12px;border:2px solid var(--line-2);background:#fff;color:var(--ink-2);display:grid;place-items:center;cursor:pointer;padding:0;transition:border-color .2s,color .2s}
.gm-wavelength .wl-x:hover{border-color:var(--bad);color:var(--bad)}
.gm-wavelength .wl-tb{height:4px;border-radius:2px;background:var(--sunk);overflow:hidden;margin-top:-4px}
.gm-wavelength .wl-tb u{display:block;height:100%;width:0;background:var(--accent);transition:width .3s linear}
.gm-wavelength .wl-body{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-items:start}
@container (min-width:800px){.gm-wavelength .wl-body{grid-template-columns:minmax(0,1.3fr) minmax(300px,1fr)}}
.gm-wavelength .wl-body.ns{grid-template-columns:minmax(0,640px);justify-content:center}
.gm-wavelength .wl-stage{display:flex;flex-direction:column;gap:6px;padding:10px 12px 12px;background:linear-gradient(#fff,#f6f4ff);border:1px solid var(--line);border-radius:22px;box-shadow:var(--sh-1)}
.gm-wavelength .wl-clue{min-height:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:800 15px/1.3 var(--sans);color:var(--ink-2)}
.gm-wavelength .wl-clue .who{font:900 10.5px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:5px}
.gm-wavelength .wl-clue q{quotes:none;font:900 clamp(22px,5.4cqw,34px)/1.1 var(--sans);letter-spacing:-.02em;color:var(--ink);animation:wlClue .5s var(--spring);word-break:break-word}
@keyframes wlClue{from{opacity:0;transform:translateY(8px) scale(.9)}}
.gm-wavelength .wl-dwrap{position:relative;width:100%;max-width:620px;margin:0 auto}
.gm-wavelength .wl-dial{display:block;width:100%;height:auto;touch-action:none;user-select:none;-webkit-user-select:none;outline:0;overflow:visible}
.gm-wavelength .wl-dial.can{cursor:grab}
.gm-wavelength .wl-dial.can:focus-visible{filter:drop-shadow(0 0 6px var(--accent))}
.gm-wavelength .wl-dial .face{filter:drop-shadow(0 8px 12px rgba(31,29,43,.2))}
.gm-wavelength .wl-dial .w2{fill:#7be0ff}.gm-wavelength .wl-dial .w3{fill:#ffd23f}.gm-wavelength .wl-dial .w4{fill:#ff4f6d}
.gm-wavelength .wl-dial .wd{transition:opacity .4s}
.gm-wavelength .wl-dial .wt text{paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:3px}
.gm-wavelength .doors{transition:opacity .35s}
.gm-wavelength .doors .dl,.gm-wavelength .doors .dr{transition:transform 1.15s cubic-bezier(.7,0,.2,1)}
.gm-wavelength .doors[data-s=open] .dl{transform:translateX(-190px)}
.gm-wavelength .doors[data-s=open] .dr{transform:translateX(190px)}
.gm-wavelength .doors[data-s=peek]{opacity:0}
.gm-wavelength .doors.nt,.gm-wavelength .doors.nt *{transition:none!important}
.gm-wavelength .nd{transition:transform .12s linear,opacity .3s;filter:drop-shadow(0 3px 4px rgba(0,0,0,.35))}
.gm-wavelength .nd.dg{transition:opacity .3s}
.gm-wavelength .wl-pop{position:absolute;left:50%;top:6%;transform:translateX(-50%);padding:6px 18px;border-radius:999px;font:900 28px/1 var(--sans);color:#fff;background:#1c2042;box-shadow:var(--sh-3);animation:wlPop 3.2s var(--ease) both;pointer-events:none}
.gm-wavelength .wl-pop.p4{background:#ff4f6d}.gm-wavelength .wl-pop.p3{background:#f0a800}.gm-wavelength .wl-pop.p2{background:#2aa8d6}
@keyframes wlPop{0%{opacity:0;transform:translate(-50%,20px) scale(.5)}12%{opacity:1;transform:translate(-50%,0) scale(1.15)}22%{transform:translate(-50%,0) scale(1)}85%{opacity:1}100%{opacity:0;transform:translate(-50%,-14px)}}
.gm-wavelength .wl-ends{display:flex;justify-content:space-between;gap:10px;max-width:620px;width:100%;margin:0 auto}
.gm-wavelength .wl-ends span{display:inline-flex;align-items:center;gap:7px;max-width:48%;font:900 15px/1.15 var(--sans);color:var(--ink)}
.gm-wavelength .wl-ends .e1{text-align:right;flex-direction:row-reverse;margin-left:auto}
.gm-wavelength .wl-ends i{flex:none;width:12px;height:12px;border-radius:50%}
.gm-wavelength .wl-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.gm-wavelength .wl-panel{padding:14px 16px;display:flex;flex-direction:column;gap:8px}
.gm-wavelength .wl-panel .big{margin:0;font:900 18px/1.25 var(--sans);letter-spacing:-.01em}
.gm-wavelength .wl-panel .note{margin:0;font:700 13px/1.45 var(--sans);color:var(--ink-2)}
.gm-wavelength .wl-panel .row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}
.gm-wavelength .wl-panel .row .g-btn{flex:1 1 auto}
.gm-wavelength .wl-panel .err{margin:0;min-height:0;font:800 13px/1.3 var(--sans);color:var(--bad)}
.gm-wavelength .wl-panel .err:empty{display:none}
.gm-wavelength .dots:after{content:"";animation:wlDots 1.2s steps(4) infinite}
@keyframes wlDots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.gm-wavelength .cf{display:flex;gap:8px}
.gm-wavelength .cf .g-input{flex:1;min-width:0;height:44px;font-size:15px}
.gm-wavelength .cf .g-btn{height:44px}
.gm-wavelength .wl-cards{display:flex;flex-direction:column;gap:8px}
.gm-wavelength .wl-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,1.2fr) minmax(0,1fr);align-items:center;gap:8px;padding:10px 12px;border-radius:14px;border:2px solid var(--line);background:#fff;cursor:pointer;font:900 13px/1.15 var(--sans);color:var(--ink);transition:border-color .2s,box-shadow .2s,transform .2s}
.gm-wavelength .wl-card span:last-child{text-align:right}
.gm-wavelength .wl-card:hover{border-color:var(--line-2)}
.gm-wavelength .wl-card.on{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.gm-wavelength .wl-card i{position:relative;height:8px;border-radius:4px;background:linear-gradient(90deg,#dcd8f0,#8d86c9)}
.gm-wavelength .wl-card u{position:absolute;top:-4px;width:6px;height:16px;margin-left:-3px;border-radius:3px;background:#ff4f6d;box-shadow:0 0 0 2px #fff}
.gm-wavelength .wl-lr{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0}
.gm-wavelength .wl-lr .g-btn{height:54px;font-size:17px}
.gm-wavelength .wl-teams{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gm-wavelength .wl-teams .tc{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:14px;border:2px solid color-mix(in srgb,var(--tc) 40%,#fff);background:color-mix(in srgb,var(--tc) 7%,#fff);min-width:0}
.gm-wavelength .wl-teams .th{font:900 12px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--tc)}
.gm-wavelength .wl-teams .pl{display:flex;align-items:center;gap:7px;font:800 14px/1.2 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wavelength .wl-teams .pl i{flex:none;width:9px;height:9px;border-radius:50%;background:var(--tc)}
.gm-wavelength .wl-teams .pl em{font:800 10px/1 var(--sans);font-style:normal;padding:3px 6px;border-radius:999px;background:var(--sunk);color:var(--muted)}
.gm-wavelength .wl-teams .pl.me{font-weight:900}
.gm-wavelength .wl-teams .pl.none{color:var(--muted)}
.gm-wavelength .wl-opts{margin-top:2px}
.gm-wavelength .wl-win{position:relative;overflow:hidden;text-align:center;padding:18px 8px 10px;border-radius:16px;background:color-mix(in srgb,var(--tc) 9%,#fff);border:2px solid color-mix(in srgb,var(--tc) 40%,#fff)}
.gm-wavelength .wl-win h3{margin:2px 0 8px;font:900 28px/1.05 var(--sans);letter-spacing:-.02em;color:var(--tc)}
.gm-wavelength .wl-win .kick{display:inline-block;padding:4px 11px;border-radius:999px;background:var(--accent-soft);font:900 11px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
.gm-wavelength .wl-win .fin{display:flex;justify-content:center;gap:18px;font:900 18px/1 var(--sans)}
.gm-wavelength .wl-win .cf{position:absolute;top:-10px;left:var(--x);width:8px;height:12px;background:var(--c);transform:rotate(var(--r));animation:wlConf 2.6s var(--d) ease-in both;pointer-events:none}
@keyframes wlConf{to{top:110%;transform:rotate(calc(var(--r) + 540deg))}}
.gm-wavelength .wl-chat{display:flex;flex-direction:column;gap:6px;padding:10px 12px}
.gm-wavelength .wl-chat .ms{height:112px;overflow-y:auto;display:flex;flex-direction:column;gap:3px;font:700 13px/1.35 var(--sans)}
.gm-wavelength .wl-chat .ms p{margin:0;word-break:break-word}
.gm-wavelength .wl-chat .ms p b{color:var(--ink)}
.gm-wavelength .wl-chat .ms p.me b{color:var(--accent)}
.gm-wavelength .wl-chat .ms p.none{color:var(--muted)}
.gm-wavelength .wl-chat .g-input:disabled{background:var(--sunk);opacity:.7}
@media (max-width:520px){
.gm-wavelength .wl-bar{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;grid-template-areas:"a b x" "m m m"}
.gm-wavelength .wl-bar .t0{grid-area:a}.gm-wavelength .wl-bar .t1{grid-area:b}.gm-wavelength .wl-bar .wl-x{grid-area:x}.gm-wavelength .wl-bar .wl-mid{grid-area:m;flex-direction:row;justify-content:center;gap:10px}
.gm-wavelength .wl-team{padding:8px 10px 11px}.gm-wavelength .wl-team .sc{font-size:24px}
.gm-wavelength .wl-team.me:after{display:none}
.gm-wavelength .wl-ends span{font-size:13.5px}
.gm-wavelength .wl-teams{grid-template-columns:1fr}
}
`;

  Ameplay.register({
    id: 'wavelength',
    title: 'Wavelength',
    category: 'Brain',
    tint: '#7c5cff',
    blurb: 'One psychic sees the target on a spectrum and gives a clue. Their team turns the dial, the other team calls left or right.',
    help: 'Drag the dial or <kbd>&larr;</kbd><kbd>&rarr;</kbd> · <kbd>Enter</kbd> lock in · <kbd>L</kbd>/<kbd>R</kbd> call left or right · team chat online',
    width: 980,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 46a23 23 0 0 1 46 0z"/><path d="M32 46l11-16"/><circle cx="32" cy="46" r="3.5"/><path d="M14 46a18 18 0 0 1 4-11"/></svg>',
    css: WL_CSS,
    mount: wlMount
  });
})();
