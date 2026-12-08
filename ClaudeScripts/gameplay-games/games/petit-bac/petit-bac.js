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
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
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

  const PB_RAW = [
    ['boy', 'Boy name', 'Prénom masculin', 1,
      `Aaron, Adam, Alan, Albert, Alex, Andrew, Anthony, Arthur, Ben, Benjamin, Bill, Bob, Brian, Bruce, Carl, Charles, Chris, Colin, Craig, Daniel, David, Dennis, Dylan, Edward, Eric, Ethan, Evan, Felix, Frank, Fred, Gary, George, Greg, Harry, Henry, Hugo, Ian, Isaac, Ivan, Jack, James, Jason, John, Jonathan, Joseph, Justin, Keith, Ken, Kevin, Kyle, Larry, Leo, Liam, Louis, Luke, Mark, Martin, Matthew, Max, Michael, Mike, Nathan, Neil, Nick, Noah, Oliver, Oscar, Owen, Patrick, Paul, Peter, Philip, Quentin, Quincy, Ralph, Richard, Robert, Ryan, Samuel, Scott, Sean, Simon, Steve, Thomas, Tim, Tom, Tony, Victor, Vincent, Walter, William, Wayne, Xavier, Yusuf, Zack, Zachary`,
      `Adam, Adrien, Alain, Alexandre, Antoine, Arnaud, Baptiste, Benoît, Bernard, Bruno, Cédric, Charles, Christophe, Clément, Damien, Daniel, David, Denis, Dylan, Édouard, Émile, Éric, Étienne, Fabien, Félix, François, Frédéric, Gabriel, Gaspard, Gérard, Guillaume, Gustave, Henri, Hervé, Hugo, Ibrahim, Igor, Isaac, Jacques, Jean, Jérôme, Julien, Karim, Kévin, Laurent, Léo, Louis, Lucas, Luc, Marc, Mathieu, Maxime, Michel, Nathan, Nicolas, Noé, Olivier, Oscar, Pascal, Patrick, Paul, Philippe, Pierre, Quentin, Raphaël, Rémi, Robert, Romain, Samuel, Sébastien, Simon, Stéphane, Thomas, Théo, Timothée, Ulysse, Urbain, Valentin, Victor, Vincent, William, Xavier, Yann, Yves, Zacharie`],
    ['girl', 'Girl name', 'Prénom féminin', 1,
      `Abigail, Alice, Amanda, Amy, Anna, Anne, Ashley, Barbara, Beth, Betty, Bella, Brenda, Carol, Caroline, Catherine, Charlotte, Chloe, Claire, Clara, Daisy, Dana, Debbie, Diana, Donna, Dorothy, Eleanor, Elizabeth, Ella, Emily, Emma, Erin, Eva, Fiona, Florence, Frances, Gabrielle, Grace, Gwen, Hannah, Heather, Helen, Holly, Ida, Irene, Isabel, Ivy, Jane, Jennifer, Jessica, Julia, Karen, Kate, Katie, Kelly, Laura, Lily, Linda, Lisa, Lucy, Maria, Martha, Mary, Megan, Mia, Molly, Nancy, Naomi, Natalie, Nicole, Nora, Olivia, Paula, Pamela, Penny, Rachel, Rebecca, Rose, Ruth, Sarah, Sophie, Susan, Tara, Teresa, Tina, Ursula, Vanessa, Victoria, Violet, Wendy, Whitney, Yvonne, Zoe`,
      `Adèle, Agathe, Alice, Amélie, Anaïs, Anne, Audrey, Aurélie, Béatrice, Brigitte, Camille, Capucine, Carole, Catherine, Céline, Charlotte, Chloé, Claire, Clara, Corinne, Delphine, Diane, Dominique, Édith, Éléonore, Élodie, Emma, Estelle, Eugénie, Fanny, Florence, Françoise, Gabrielle, Geneviève, Hélène, Henriette, Inès, Irène, Isabelle, Jacqueline, Jeanne, Julie, Juliette, Karine, Laura, Laurence, Léa, Louise, Lucie, Madeleine, Manon, Margaux, Marie, Marion, Mathilde, Mélanie, Nadine, Natacha, Nathalie, Noémie, Océane, Odile, Pauline, Pénélope, Quitterie, Rachel, Raphaëlle, Rose, Sabrina, Sandrine, Sarah, Sophie, Stéphanie, Sylvie, Thérèse, Ursule, Valérie, Véronique, Victoire, Virginie, Yasmine, Yvonne, Zoé`],
    ['animal', 'Animal', 'Animal', 1,
      `aardvark, alligator, ant, antelope, ape, baboon, badger, bat, bear, beaver, bison, buffalo, camel, cat, cheetah, chimpanzee, cow, coyote, crocodile, deer, dingo, dog, dolphin, donkey, eagle, eel, elephant, elk, emu, falcon, ferret, fox, frog, gazelle, giraffe, goat, gorilla, hamster, hare, hedgehog, hippo, horse, hyena, ibex, iguana, impala, jackal, jaguar, jellyfish, kangaroo, koala, kiwi, lemur, leopard, lion, lizard, llama, lobster, lynx, mole, monkey, moose, mouse, mule, narwhal, newt, ocelot, octopus, orangutan, ostrich, otter, owl, panda, panther, parrot, penguin, pig, platypus, porcupine, quail, quokka, rabbit, raccoon, rat, reindeer, rhino, salmon, seal, shark, sheep, sloth, snake, squirrel, swan, tiger, toad, turkey, turtle, unicorn fish, vulture, walrus, weasel, whale, wolf, wombat, yak, zebra`,
      `agneau, alligator, antilope, araignée, âne, blaireau, baleine, bison, bœuf, buffle, belette, castor, cerf, chameau, chat, cheval, chèvre, chien, chimpanzé, cochon, coyote, crocodile, daim, dauphin, dromadaire, écureuil, éléphant, élan, fourmi, furet, gazelle, girafe, gorille, grenouille, guépard, hamster, hérisson, hippopotame, hyène, iguane, jaguar, kangourou, koala, lapin, léopard, lézard, lion, loup, lynx, mouton, marmotte, mulet, mouflon, narval, ours, orang-outan, otarie, panda, panthère, phoque, pieuvre, poney, porc-épic, rat, renard, renne, requin, rhinocéros, sanglier, serpent, singe, souris, taupe, tigre, tortue, taureau, vache, vipère, wallaby, yack, zèbre, zébu`],
    ['country', 'Country', 'Pays', 1,
      `Afghanistan, Albania, Algeria, Argentina, Australia, Austria, Bahamas, Belgium, Bolivia, Brazil, Bulgaria, Cambodia, Canada, Chile, China, Colombia, Croatia, Cuba, Cyprus, Denmark, Ecuador, Egypt, England, Estonia, Ethiopia, Fiji, Finland, France, Georgia, Germany, Ghana, Greece, Guatemala, Haiti, Honduras, Hungary, Iceland, India, Indonesia, Iran, Iraq, Ireland, Israel, Italy, Jamaica, Japan, Jordan, Kazakhstan, Kenya, Korea, Kuwait, Laos, Latvia, Lebanon, Libya, Lithuania, Luxembourg, Madagascar, Malaysia, Mali, Malta, Mexico, Monaco, Mongolia, Morocco, Nepal, Netherlands, New Zealand, Nigeria, Norway, Oman, Pakistan, Panama, Peru, Philippines, Poland, Portugal, Qatar, Romania, Russia, Rwanda, Saudi Arabia, Scotland, Senegal, Serbia, Singapore, Slovakia, Slovenia, Somalia, Spain, Sri Lanka, Sweden, Switzerland, Syria, Taiwan, Thailand, Tunisia, Turkey, Uganda, Ukraine, Uruguay, USA, Venezuela, Vietnam, Wales, Yemen, Zambia, Zimbabwe`,
      `Afghanistan, Afrique du Sud, Albanie, Algérie, Allemagne, Angleterre, Arabie saoudite, Argentine, Arménie, Australie, Autriche, Belgique, Bolivie, Brésil, Bulgarie, Cambodge, Cameroun, Canada, Chili, Chine, Colombie, Congo, Corée, Croatie, Cuba, Danemark, Égypte, Équateur, Espagne, Estonie, Éthiopie, États-Unis, Finlande, France, Gabon, Géorgie, Ghana, Grèce, Guatemala, Guinée, Haïti, Hongrie, Inde, Indonésie, Irak, Iran, Irlande, Islande, Israël, Italie, Jamaïque, Japon, Jordanie, Kenya, Koweït, Laos, Lettonie, Liban, Libye, Lituanie, Luxembourg, Madagascar, Malaisie, Mali, Malte, Maroc, Mexique, Monaco, Mongolie, Népal, Niger, Nigeria, Norvège, Nouvelle-Zélande, Ouganda, Pakistan, Panama, Pays-Bas, Pérou, Philippines, Pologne, Portugal, Qatar, Roumanie, Russie, Rwanda, Sénégal, Serbie, Singapour, Slovaquie, Slovénie, Somalie, Suède, Suisse, Syrie, Tchad, Thaïlande, Tunisie, Turquie, Ukraine, Uruguay, Vénézuela, Vietnam, Yémen, Zambie, Zimbabwe`],
    ['city', 'City', 'Ville', 1,
      `Amsterdam, Athens, Atlanta, Auckland, Baghdad, Bangkok, Barcelona, Beijing, Berlin, Boston, Brussels, Budapest, Cairo, Calgary, Cape Town, Chicago, Copenhagen, Dallas, Delhi, Denver, Detroit, Dubai, Dublin, Edinburgh, Frankfurt, Geneva, Glasgow, Hamburg, Hanoi, Helsinki, Hong Kong, Houston, Istanbul, Jakarta, Jerusalem, Johannesburg, Karachi, Kyoto, Lagos, Lima, Lisbon, Liverpool, London, Los Angeles, Madrid, Manchester, Manila, Melbourne, Miami, Milan, Montreal, Moscow, Mumbai, Munich, Nairobi, Naples, New York, Oslo, Ottawa, Oxford, Paris, Perth, Philadelphia, Prague, Quebec, Rio de Janeiro, Rome, San Francisco, Santiago, Seattle, Seoul, Shanghai, Singapore, Stockholm, Sydney, Taipei, Tehran, Tokyo, Toronto, Utrecht, Vancouver, Venice, Vienna, Warsaw, Washington, Wellington, York, Zurich`,
      `Aix-en-Provence, Ajaccio, Amiens, Angers, Annecy, Avignon, Bayonne, Besançon, Biarritz, Bordeaux, Brest, Caen, Calais, Cannes, Carcassonne, Chambéry, Clermont-Ferrand, Colmar, Dijon, Dunkerque, Épinal, Évian, Grenoble, Hendaye, Honfleur, Issoudun, Joigny, Juan-les-Pins, La Rochelle, Le Havre, Le Mans, Lille, Limoges, Lorient, Lourdes, Lyon, Marseille, Metz, Montpellier, Mulhouse, Nancy, Nantes, Nice, Nîmes, Orléans, Paris, Pau, Perpignan, Poitiers, Quimper, Reims, Rennes, Rouen, Saint-Étienne, Saint-Malo, Strasbourg, Tarbes, Toulon, Toulouse, Tours, Troyes, Valence, Vannes, Versailles, Vichy, Villeurbanne, Albi, Auxerre, Beaune, Cherbourg, Dax, Évreux, Fréjus, Gap, Hyères, Laval, Menton, Narbonne, Oyonnax, Périgueux, Rodez, Sète, Thonon, Ussel, Vesoul`],
    ['fruit', 'Fruit', 'Fruit', 1,
      `apple, apricot, avocado, banana, blackberry, blueberry, cantaloupe, cherry, clementine, coconut, cranberry, currant, date, dragonfruit, elderberry, fig, grape, grapefruit, guava, honeydew, jackfruit, kiwi, kumquat, lemon, lime, lychee, mandarin, mango, melon, mulberry, nectarine, olive, orange, papaya, passion fruit, peach, pear, persimmon, pineapple, plum, pomegranate, quince, raspberry, redcurrant, satsuma, strawberry, tangerine, ugli fruit, watermelon`,
      `abricot, ananas, avocat, banane, bergamote, cassis, cerise, citron, citron vert, clémentine, coing, datte, figue, fraise, framboise, fruit de la passion, grenade, groseille, goyave, kaki, kiwi, litchi, mandarine, mangue, melon, mirabelle, mûre, myrtille, nectarine, noix de coco, orange, pamplemousse, papaye, pastèque, pêche, poire, pomme, prune, pruneau, raisin, rhubarbe, reine-claude, ugli`],
    ['veg', 'Vegetable', 'Légume', 1,
      `artichoke, asparagus, aubergine, beetroot, bean, broccoli, brussels sprout, cabbage, carrot, cauliflower, celery, chard, chickpea, chilli, corn, courgette, cucumber, daikon, eggplant, endive, fennel, garlic, ginger, horseradish, kale, kohlrabi, leek, lettuce, mushroom, okra, onion, parsnip, pea, pepper, potato, pumpkin, radish, rocket, spinach, squash, sweet potato, tomato, turnip, watercress, yam, zucchini`,
      `ail, artichaut, asperge, aubergine, betterave, blette, brocoli, carotte, céleri, champignon, chou, chou-fleur, chou de Bruxelles, citrouille, concombre, courge, courgette, cresson, endive, épinard, fenouil, fève, haricot vert, laitue, lentille, maïs, navet, oignon, panais, patate douce, petit pois, poireau, poivron, pomme de terre, potiron, radis, roquette, salade, topinambour, tomate`],
    ['food', 'Dish or food', 'Plat ou aliment', 1,
      `apple pie, bacon, bagel, burger, burrito, cake, casserole, cheese, chili, chicken, croissant, curry, doughnut, dumpling, eggs, enchilada, falafel, fajita, fish and chips, fries, goulash, granola, ham, hot dog, hummus, ice cream, jambalaya, jelly, kebab, ketchup, lasagna, lobster, macaroni, meatballs, muffin, noodles, nachos, omelette, pancakes, pasta, pizza, popcorn, pretzel, quiche, ramen, risotto, salad, sandwich, sausage, soup, spaghetti, steak, sushi, taco, toast, tuna, udon, waffles, wrap, yogurt, ziti`,
      `aligot, blanquette, boeuf bourguignon, bouillabaisse, burger, cassoulet, choucroute, coq au vin, couscous, crêpes, croque-monsieur, crudités, daube, escargots, fondue, frites, galette, gratin, hachis parmentier, jambon, kebab, lasagnes, moules frites, nems, omelette, pâtes, paella, pizza, pot-au-feu, poulet rôti, quiche, raclette, ratatouille, risotto, salade, sandwich, saucisson, soupe, steak frites, tartiflette, tajine, tarte, tortilla, velouté, vol-au-vent, yaourt, raviolis, gaufre`],
    ['drink', 'Drink', 'Boisson', 1,
      `ale, apple juice, beer, brandy, cappuccino, champagne, cider, cocktail, coffee, cola, cocoa, daiquiri, espresso, eggnog, fanta, ginger ale, gin, hot chocolate, iced tea, juice, kombucha, lager, latte, lemonade, margarita, martini, milk, milkshake, mojito, mocha, orange juice, port, punch, root beer, rum, sake, smoothie, soda, sprite, tea, tequila, vodka, water, whisky, wine, yerba mate`,
      `absinthe, armagnac, bière, bordeaux, café, calvados, cappuccino, champagne, chocolat chaud, cidre, cognac, cola, cocktail, coca, daiquiri, eau, espresso, expresso, fanta, gin, grenadine, infusion, jus d orange, jus de pomme, kir, kéfir, lait, limonade, martini, mojito, muscadet, orangina, pastis, perrier, porto, punch, rhum, ricard, rosé, sirop, smoothie, soda, thé, tisane, vin, vodka, whisky`],
    ['job', 'Job', 'Métier', 1,
      `accountant, actor, architect, artist, baker, banker, barber, builder, butcher, carpenter, chef, cleaner, cook, dancer, dentist, designer, doctor, driver, electrician, engineer, farmer, firefighter, fisherman, gardener, guard, hairdresser, illustrator, janitor, journalist, judge, lawyer, librarian, mechanic, miner, musician, nurse, optician, painter, pilot, plumber, police officer, professor, programmer, pharmacist, receptionist, sailor, scientist, secretary, singer, soldier, surgeon, tailor, teacher, translator, vet, waiter, welder, writer, zookeeper`,
      `acteur, agriculteur, architecte, artisan, avocat, boulanger, boucher, bibliothécaire, caissier, charpentier, chauffeur, chef, coiffeur, comptable, cuisinier, danseur, dentiste, docteur, électricien, éboueur, facteur, fleuriste, forgeron, gendarme, guide, infirmier, ingénieur, informaticien, instituteur, jardinier, journaliste, juge, kinésithérapeute, libraire, maçon, médecin, mécanicien, menuisier, musicien, notaire, ouvrier, pâtissier, pharmacien, pilote, plombier, policier, pompier, professeur, programmeur, ramoneur, secrétaire, serveur, soldat, traducteur, vendeur, vétérinaire, vigneron, zoologiste`],
    ['sport', 'Sport', 'Sport', 1,
      `archery, athletics, badminton, baseball, basketball, bowling, boxing, canoeing, climbing, cricket, curling, cycling, darts, diving, equestrian, fencing, football, golf, gymnastics, handball, hockey, hurling, ice hockey, judo, karate, kayaking, lacrosse, luge, marathon, netball, orienteering, polo, ping pong, rowing, rugby, running, sailing, skateboarding, skiing, snooker, soccer, softball, squash, surfing, swimming, table tennis, taekwondo, tennis, triathlon, volleyball, weightlifting, windsurfing, wrestling, yoga`,
      `aïkido, athlétisme, aviron, badminton, baseball, basket, biathlon, billard, boxe, canoë, curling, cyclisme, danse, équitation, escalade, escrime, football, golf, gymnastique, handball, hockey, haltérophilie, judo, karaté, kayak, lutte, luge, marathon, natation, patinage, pétanque, plongée, polo, parachutisme, rugby, ski, surf, squash, tennis, tir à l arc, triathlon, taekwondo, trampoline, voile, volley, water-polo, yoga, vélo`],
    ['color', 'Colour', 'Couleur', 1,
      `amber, azure, beige, black, blue, bronze, brown, burgundy, cerise, charcoal, crimson, cyan, emerald, fuchsia, gold, gray, green, grey, hazel, indigo, ivory, jade, khaki, lavender, lemon, lilac, lime, magenta, maroon, mauve, navy, olive, orange, orchid, peach, pink, plum, purple, red, rose, ruby, salmon, scarlet, silver, tan, teal, turquoise, ultramarine, vermilion, violet, white, wine, yellow`,
      `abricot, ambre, anthracite, argent, azur, beige, blanc, bleu, bordeaux, bronze, brun, carmin, cerise, chocolat, corail, crème, cyan, doré, écarlate, émeraude, fuchsia, gris, grenat, indigo, ivoire, jaune, kaki, lavande, lilas, magenta, marron, mauve, noir, ocre, olive, orange, orchidée, pourpre, rose, rouge, rubis, saumon, sable, turquoise, vert, vermillon, violet, vanille`],
    ['clothing', 'Clothing', 'Vêtement', 1,
      `anorak, apron, belt, bikini, blazer, blouse, boots, bra, cap, cape, cardigan, coat, corset, dress, dungarees, earmuffs, fleece, gloves, gown, hat, hoodie, jacket, jeans, jumper, kilt, kimono, leggings, mittens, nightgown, overalls, pants, poncho, pyjamas, raincoat, robe, sandals, scarf, shirt, shoes, shorts, skirt, slippers, socks, suit, sweater, swimsuit, tie, tights, trousers, t-shirt, uniform, vest, waistcoat, wellies`,
      `anorak, baskets, béret, blouse, blouson, bonnet, botte, bottines, bretelles, bikini, casquette, chapeau, chaussettes, chaussures, chemise, collants, costume, cravate, culotte, débardeur, écharpe, gants, gilet, imperméable, jean, jupe, kimono, legging, maillot, manteau, mitaines, pantalon, parka, pull, pyjama, robe, sandales, short, slip, soutien-gorge, sweat, tailleur, tee-shirt, trench, tunique, uniforme, veste, veston, vareuse`],
    ['body', 'Body part', 'Partie du corps', 1,
      `ankle, arm, back, belly, brain, calf, cheek, chest, chin, ear, elbow, eye, eyebrow, finger, foot, forehead, groin, gum, hair, hand, head, heart, heel, hip, intestine, jaw, kidney, knee, leg, lip, liver, lung, mouth, muscle, nail, neck, nose, palm, pelvis, rib, shin, shoulder, skin, skull, spine, stomach, thigh, thumb, toe, tongue, tooth, vein, waist, wrist`,
      `abdomen, avant-bras, bouche, bras, cerveau, cheville, cheveux, cil, cœur, côte, cou, coude, cuisse, dent, dos, doigt, épaule, estomac, foie, front, genou, gorge, hanche, intestin, jambe, joue, langue, lèvre, main, menton, mollet, muscle, nez, nuque, œil, ongle, oreille, orteil, os, paupière, peau, pied, poignet, poumon, rein, sourcil, talon, tête, tibia, ventre, visage, veine`],
    ['instr', 'Musical instrument', 'Instrument de musique', 1,
      `accordion, banjo, bagpipes, bass, bassoon, bongo, bugle, cello, clarinet, cymbals, drums, double bass, flute, french horn, guitar, glockenspiel, harmonica, harp, harpsichord, horn, kazoo, keyboard, lute, mandolin, maracas, oboe, organ, piano, piccolo, recorder, saxophone, sitar, synthesizer, tambourine, timpani, trombone, trumpet, tuba, ukulele, viola, violin, washboard, whistle, xylophone, zither`,
      `accordéon, alto, banjo, basse, basson, batterie, bugle, caisse claire, castagnettes, célesta, clarinette, clavecin, contrebasse, cor, cornemuse, cymbales, djembé, flûte, guitare, glockenspiel, harmonica, harpe, hautbois, kazoo, lyre, mandoline, maracas, orgue, piano, piccolo, saxophone, sitar, synthétiseur, tambour, tambourin, timbales, triangle, trombone, trompette, tuba, ukulélé, violon, violoncelle, xylophone, zurna`],
    ['vehicle', 'Vehicle', 'Véhicule', 1,
      `ambulance, aeroplane, bicycle, bike, boat, bus, cab, canoe, car, caravan, chopper, cruiser, digger, ferry, forklift, golf cart, go-kart, helicopter, hovercraft, jeep, jet, kayak, kart, lorry, limousine, moped, motorbike, minibus, ocean liner, pickup, quad bike, rocket, rickshaw, scooter, ship, sled, skateboard, submarine, taxi, tank, tractor, train, tram, truck, tugboat, unicycle, van, vespa, wagon, yacht, zeppelin`,
      `ambulance, autobus, autocar, avion, bateau, bicyclette, bus, bulldozer, camion, camionnette, canoë, caravane, char, cargo, deux-roues, ferry, fourgon, grue, hélicoptère, jet, kayak, limousine, moto, mobylette, métro, navire, paquebot, pédalo, quad, remorque, roller, sous-marin, scooter, taxi, tracteur, train, tramway, trottinette, tank, van, vélo, voilier, voiture, vélomoteur, yacht, zodiac`],
    ['tool', 'Tool', 'Outil', 0,
      `awl, axe, adze, brush, chisel, clamp, crowbar, drill, file, hacksaw, hammer, hoe, jackhammer, jigsaw, ladder, lathe, level, mallet, nail gun, pliers, plane, pick, rake, ruler, sander, saw, scissors, screwdriver, shovel, sledgehammer, spade, spanner, tape measure, trowel, vice, wrench, welder, wire cutters`,
      `balai, burin, ciseaux, clé, clé à molette, crochet, équerre, étau, faucille, foret, hache, lime, maillet, marteau, mètre, niveau, perceuse, pelle, pince, pinceau, pioche, rabot, râteau, ruban, scie, serre-joint, tournevis, truelle, tenaille, vilebrequin`],
    ['furniture', 'Piece of furniture', 'Meuble', 0,
      `armchair, bed, bench, bookcase, buffet, cabinet, chair, chest, couch, cradle, crib, cupboard, desk, divan, dresser, easy chair, futon, footstool, hammock, hutch, ottoman, pouf, rocking chair, shelf, sideboard, sofa, stool, table, trunk, tv stand, umbrella stand, vanity, wardrobe`,
      `armoire, banc, banquette, bibliothèque, bureau, buffet, canapé, chaise, chevet, coffre, commode, console, étagère, fauteuil, hamac, lit, lit superposé, meuble tv, miroir, pouf, placard, penderie, table, table basse, tabouret, tiroir, vaisselier, vitrine, secrétaire, siège, sommier, transat, coiffeuse`],
    ['flower', 'Flower or plant', 'Fleur ou plante', 0,
      `aster, azalea, begonia, bluebell, buttercup, camellia, carnation, chrysanthemum, crocus, daffodil, dahlia, daisy, edelweiss, fern, forget-me-not, foxglove, freesia, geranium, hibiscus, hyacinth, hydrangea, iris, ivy, jasmine, lavender, lily, lotus, magnolia, marigold, mimosa, narcissus, orchid, pansy, peony, petunia, poppy, primrose, rose, snapdragon, sunflower, tulip, violet, water lily, wisteria, zinnia`,
      `anémone, azalée, bégonia, bleuet, bruyère, camélia, capucine, chrysanthème, clématite, coquelicot, crocus, dahlia, edelweiss, fougère, freesia, géranium, glaïeul, hibiscus, hortensia, iris, jacinthe, jasmin, jonquille, lavande, lilas, lis, lotus, magnolia, marguerite, mimosa, muguet, narcisse, nénuphar, œillet, orchidée, pâquerette, pensée, pervenche, pivoine, primevère, rose, souci, tournesol, tulipe, violette, zinnia`],
    ['river', 'River', 'Fleuve ou rivière', 0,
      `Amazon, Amur, Avon, Brahmaputra, Colorado, Congo, Danube, Delaware, Don, Elbe, Euphrates, Ganges, Hudson, Indus, Irrawaddy, Jordan, Lena, Limpopo, Loire, Mekong, Mississippi, Missouri, Murray, Nile, Niger, Ob, Ohio, Orinoco, Po, Potomac, Rhine, Rhone, Rio Grande, Seine, Severn, Tagus, Tay, Thames, Tigris, Tiber, Ural, Volga, Vistula, Yangtze, Yukon, Zambezi`,
      `Allier, Adour, Aisne, Amazone, Ardèche, Aude, Charente, Cher, Dordogne, Danube, Doubs, Durance, Elbe, Escaut, Euphrate, Garonne, Gange, Hudson, Indus, Isère, Jourdain, Loire, Lot, Marne, Meuse, Moselle, Mékong, Niger, Nil, Oise, Orne, Oural, Rhin, Rhône, Rio Grande, Saône, Seine, Somme, Tamise, Tarn, Tibre, Tigre, Var, Vienne, Volga, Vistule, Yonne, Zambèze, Yang-Tsé`],
    ['brand', 'Brand', 'Marque', 0,
      `Adidas, Amazon, Apple, Audi, BMW, Burger King, Cadbury, Canon, Coca-Cola, Colgate, Dell, Disney, Dior, eBay, Ferrari, Fanta, Ford, Gap, Google, Gucci, H&M, Honda, Hyundai, IBM, Ikea, Intel, Jaguar, Kellogg, KFC, Kodak, Lego, Levi, Lipton, McDonald, Mercedes, Microsoft, Nescafe, Netflix, Nike, Nintendo, Nokia, Oreo, Pepsi, Philips, Puma, Pringles, Rolex, Samsung, Sony, Starbucks, Subway, Tesla, Toyota, Uber, Visa, Volvo, Walmart, Yamaha, Zara`,
      `Adidas, Airbus, Amazon, Apple, Audi, Auchan, Bic, BMW, Bonduelle, Boursin, Carrefour, Chanel, Citroën, Coca-Cola, Danone, Decathlon, Dior, Evian, Fnac, Ferrari, Gucci, Haribo, Hermès, Ikea, Kinder, Lacoste, Lego, Leclerc, Lidl, L Oréal, Michelin, Nike, Nestlé, Nutella, Orange, Peugeot, Perrier, Pepsi, Puma, Quechua, Renault, Rolex, Samsung, Sony, Tesla, Toyota, Uber, Vuitton, Volvo, Yves Rocher, Zara`],
    ['movie', 'Movie', 'Film', 0,
      `Alien, Avatar, Batman, Casablanca, Cars, Coco, Dune, Frozen, Gladiator, Godfather, Grease, Home Alone, Inception, Jaws, Joker, Jumanji, King Kong, Lion King, Matrix, Moana, Memento, Nemo, Oppenheimer, Psycho, Pulp Fiction, Rocky, Shrek, Spider-Man, Star Wars, Superman, Taxi Driver, Titanic, Toy Story, Up, Vertigo, Wall-E, Zootopia`,
      `Amélie, Astérix, Bienvenue chez les Ch tis, Camping, Cyrano, Delicatessen, Dune, Entre les murs, Fantômas, Gladiator, Intouchables, Jean de Florette, Joker, Kirikou, La Haine, Le Dîner de cons, Les Visiteurs, Léon, Microcosmos, Nikita, OSS 117, Paris, Rien à déclarer, Titanic, Taxi, Un prophète, Vaiana, Zazie dans le métro`],
    ['singer', 'Singer or band', 'Chanteur ou groupe', 0,
      `ABBA, AC/DC, Adele, Beyoncé, Beatles, Bob Marley, Bowie, Britney Spears, Bruno Mars, Coldplay, Dua Lipa, Drake, Eminem, Ed Sheeran, Elton John, Elvis, Foo Fighters, Frank Sinatra, Gaga, Genesis, Harry Styles, Hendrix, Imagine Dragons, Jay-Z, Justin Bieber, Kanye West, Katy Perry, Led Zeppelin, Madonna, Metallica, Michael Jackson, Nirvana, Oasis, Pink Floyd, Prince, Queen, Rihanna, Rolling Stones, Shakira, Taylor Swift, U2, Usher, Weeknd, Whitney Houston, Yes, ZZ Top`,
      `Aya Nakamura, Angèle, Bénabar, Brassens, Brel, Calogero, Céline Dion, Charles Aznavour, Claude François, Daft Punk, Dalida, Édith Piaf, Étienne Daho, Francis Cabrel, France Gall, Gims, Georges Moustaki, Hoshi, Indochine, Jacques Brel, Jul, Johnny Hallyday, Julien Clerc, Kendji Girac, Louane, Léo Ferré, Mylène Farmer, Nekfeu, Orelsan, Patrick Bruel, Phoenix, Renaud, Serge Gainsbourg, Stromae, Sardou, Téléphone, Vianney, Yves Montand, Zaz, Zazie`],
    ['cartoon', 'Cartoon character', 'Personnage de dessin animé', 0,
      `Aladdin, Bart Simpson, Bambi, Bugs Bunny, Casper, Daffy Duck, Donald Duck, Dumbo, Elsa, Fred Flintstone, Garfield, Goofy, Homer, Hello Kitty, Jerry, Kung Fu Panda, Mickey Mouse, Minnie, Mulan, Nemo, Olaf, Pikachu, Pinocchio, Popeye, Porky Pig, Quasimodo, Road Runner, Scooby-Doo, Shrek, Snoopy, SpongeBob, Tom, Tweety, Ursula, Velma, Winnie the Pooh, Woody, Yogi Bear, Zorro`,
      `Astérix, Alice, Babar, Bambi, Blanche-Neige, Bob l éponge, Cendrillon, Capitaine Flam, Dumbo, Donald, Dingo, Elsa, Garfield, Gaston, Heidi, Idéfix, Jerry, Kirikou, Lucky Luke, Mickey, Minnie, Mowgli, Obélix, Olaf, Pinocchio, Pluto, Popeye, Rahan, Simba, Schtroumpf, Tintin, Titeuf, Tom, Titi, Tournesol, Ulysse 31, Vaiana, Winnie, Woody, Zorro`],
    ['dessert', 'Dessert', 'Dessert', 0,
      `apple pie, baklava, banana split, brownie, cake, cheesecake, cobbler, crumble, cupcake, custard, doughnut, eclair, flan, fudge, gelato, gingerbread, ice cream, jelly, jam tart, key lime pie, lemon tart, macaron, meringue, mousse, muffin, nougat, panna cotta, pavlova, pie, pudding, rice pudding, sorbet, sundae, tart, tiramisu, trifle, waffle, yogurt`,
      `baba au rhum, beignet, brioche, brownie, cannelé, charlotte, chausson, clafoutis, crème brûlée, crème caramel, crêpe, croquembouche, éclair, far breton, flan, fondant, gâteau, gaufre, glace, île flottante, kouign-amann, macaron, madeleine, meringue, mille-feuille, mousse au chocolat, nougat, opéra, paris-brest, profiterole, panna cotta, riz au lait, saint-honoré, sorbet, tarte, tiramisu, tarte tatin, vacherin, yaourt`],
    ['cheese', 'Cheese', 'Fromage', 0,
      `American, Brie, Blue, Cheddar, Camembert, Cottage, Cream cheese, Edam, Emmental, Feta, Fontina, Gouda, Gorgonzola, Gruyère, Halloumi, Havarti, Jarlsberg, Limburger, Manchego, Mascarpone, Monterey Jack, Mozzarella, Muenster, Parmesan, Pecorino, Provolone, Quark, Ricotta, Roquefort, Stilton, Swiss, Wensleydale`,
      `Abondance, Beaufort, Boursin, Brie, Brillat-Savarin, Cantal, Camembert, Chaource, Chèvre, Comté, Coulommiers, Emmental, Epoisses, Feta, Fourme d Ambert, Gruyère, Gorgonzola, Laguiole, Livarot, Maroilles, Mimolette, Morbier, Munster, Neufchâtel, Ossau-Iraty, Pont-l Évêque, Parmesan, Raclette, Reblochon, Roquefort, Saint-Nectaire, Saint-Marcellin, Tomme, Vacherin, Valençay`],
    ['bird', 'Bird', 'Oiseau', 0,
      `albatross, blackbird, budgie, buzzard, canary, cardinal, chicken, cockatoo, crane, crow, cuckoo, dove, duck, eagle, emu, falcon, finch, flamingo, goose, gull, hawk, heron, hummingbird, ibis, jay, kestrel, kingfisher, kiwi, lark, magpie, nightingale, ostrich, owl, parrot, peacock, pelican, penguin, pigeon, quail, raven, robin, sparrow, stork, swallow, swan, toucan, turkey, vulture, woodpecker, wren`,
      `aigle, alouette, autruche, bécasse, bergeronnette, buse, canard, canari, cigogne, colibri, corbeau, coucou, cygne, dindon, étourneau, faisan, faucon, flamant rose, fauvette, geai, goéland, grue, hibou, hirondelle, héron, ibis, mésange, merle, moineau, mouette, oie, perroquet, pie, pigeon, pingouin, perdrix, pic vert, pinson, rossignol, rouge-gorge, tourterelle, toucan, vautour, vanneau, perruche`],
    ['insect', 'Insect or bug', 'Insecte', 0,
      `ant, aphid, bee, beetle, butterfly, caterpillar, cicada, cockroach, cricket, dragonfly, earwig, flea, fly, firefly, grasshopper, hornet, housefly, ladybird, locust, louse, mantis, mayfly, midge, mosquito, moth, praying mantis, silverfish, termite, tick, wasp, weevil`,
      `abeille, bourdon, cafard, chenille, cigale, coccinelle, criquet, cloporte, doryphore, éphémère, frelon, fourmi, grillon, guêpe, hanneton, libellule, luciole, mante religieuse, mite, moucheron, mouche, moustique, papillon, perce-oreille, pou, puce, puceron, sauterelle, scarabée, taon, termite, tique`],
    ['school', 'School subject', 'Matière scolaire', 0,
      `algebra, art, biology, chemistry, computing, drama, economics, English, French, geography, geometry, German, history, Latin, literature, maths, music, PE, philosophy, physics, politics, religion, science, Spanish, technology, woodwork`,
      `algèbre, anglais, art plastique, allemand, biologie, chimie, dessin, éducation physique, espagnol, économie, français, géographie, géométrie, grec, histoire, informatique, latin, littérature, maths, musique, philosophie, physique, SVT, sciences, sport, technologie, théâtre`],
    ['kitchen', 'Kitchen item', 'Objet de cuisine', 0,
      `apron, blender, bowl, bread bin, colander, cooker, corkscrew, cup, dishwasher, fork, freezer, fridge, frying pan, grater, kettle, knife, ladle, microwave, mixer, mug, oven, peeler, plate, pot, rolling pin, sink, spatula, spoon, stove, strainer, teapot, toaster, tongs, tray, whisk`,
      `assiette, bol, bouilloire, casserole, cafetière, chinois, cocotte, couteau, couvercle, cuillère, cuisinière, écumoire, éplucheur, évier, four, fourchette, frigo, grille-pain, hachoir, jatte, louche, marmite, mixeur, moulin, mug, nappe, passoire, poêle, planche à découper, plateau, râpe, réfrigérateur, spatule, tasse, théière, tire-bouchon, verre, wok, rouleau à pâtisserie`],
    ['toy', 'Toy or game', 'Jouet ou jeu', 0,
      `ball, barbie, blocks, board game, bouncy castle, cards, checkers, chess, crayons, dolls, dominoes, doll house, frisbee, hopscotch, jigsaw, jack-in-the-box, kite, lego, marbles, monopoly, nerf gun, puppet, puzzle, rocking horse, rattle, skipping rope, scooter, slinky, teddy bear, tag, top, trampoline, uno, yo-yo, xylophone`,
      `balle, ballon, barbie, billes, cerf-volant, cartes, cache-cache, corde à sauter, cubes, dames, dés, échecs, flipper, hochet, jeu de l oie, jenga, légo, loup, marelle, marionnette, monopoly, nounours, osselets, peluche, poupée, puzzle, quilles, toupie, train électrique, trottinette, tricycle, trampoline, yoyo, uno`],
    ['mountain', 'Mountain or range', 'Montagne', 0,
      `Aconcagua, Alps, Andes, Annapurna, Appalachians, Ben Nevis, Carpathians, Denali, Dolomites, Eiger, Elbrus, Everest, Fuji, Himalayas, Jungfrau, K2, Kilimanjaro, Kosciuszko, Lhotse, Matterhorn, McKinley, Olympus, Pyrenees, Rainier, Rockies, Snowdon, Table Mountain, Urals, Vesuvius, Whitney`,
      `Alpes, Annapurna, Aconcagua, Ballon d Alsace, Barre des Écrins, Cervin, Dent du Midi, Eiger, Etna, Everest, Fuji, Himalaya, Jungfrau, K2, Kilimandjaro, Lhotse, Mont Blanc, Mont Ventoux, Massif central, Olympe, Puy de Dôme, Pyrénées, Rhune, Sainte-Victoire, Table, Vercors, Vésuve, Vosges, Jura`],
    ['language', 'Language', 'Langue', 0,
      `Arabic, Bengali, Chinese, Czech, Danish, Dutch, English, Esperanto, Farsi, Finnish, French, German, Greek, Hebrew, Hindi, Hungarian, Italian, Japanese, Korean, Latin, Malay, Norwegian, Polish, Portuguese, Punjabi, Romanian, Russian, Spanish, Swahili, Swedish, Thai, Turkish, Ukrainian, Urdu, Vietnamese, Welsh, Yiddish, Zulu`,
      `Allemand, Anglais, Arabe, Basque, Breton, Bulgare, Catalan, Chinois, Coréen, Corse, Danois, Espagnol, Esperanto, Finnois, Français, Grec, Hébreu, Hindi, Hongrois, Italien, Japonais, Latin, Néerlandais, Norvégien, Occitan, Persan, Polonais, Portugais, Roumain, Russe, Suédois, Swahili, Tchèque, Thaï, Turc, Ukrainien, Vietnamien, Zoulou`],
    ['tree', 'Tree', 'Arbre', 0,
      `acacia, alder, apple, ash, aspen, bamboo, banyan, beech, birch, cedar, cherry, chestnut, cypress, elm, eucalyptus, fir, ginkgo, hazel, hawthorn, holly, juniper, larch, laurel, linden, maple, mahogany, oak, olive, palm, pine, plane, poplar, redwood, rowan, spruce, sycamore, teak, walnut, willow, yew`,
      `acacia, aulne, bambou, baobab, bouleau, cèdre, cerisier, châtaignier, chêne, cyprès, érable, eucalyptus, frêne, genévrier, hêtre, houx, if, laurier, mélèze, marronnier, noyer, olivier, orme, palmier, peuplier, pin, platane, pommier, sapin, saule, séquoia, sycomore, tilleul, tek, thuya`],
    ['feeling', 'Feeling', 'Sentiment', 0,
      `anger, anxiety, bliss, boredom, calm, courage, doubt, envy, fear, fun, guilt, grief, hope, happiness, humour, joy, jealousy, love, loneliness, nostalgia, panic, pride, regret, relief, sadness, shame, surprise, trust, worry`,
      `amour, angoisse, bonheur, colère, calme, chagrin, courage, doute, envie, espoir, fierté, gêne, honte, humour, joie, jalousie, lassitude, peur, panique, plaisir, rage, regret, soulagement, surprise, tristesse, tendresse, nostalgie`],
    ['hobby', 'Hobby', 'Loisir', 0,
      `baking, birdwatching, camping, chess, collecting, cooking, cycling, dancing, drawing, fishing, gaming, gardening, hiking, juggling, knitting, painting, photography, pottery, reading, sewing, singing, skating, travelling, woodworking, yoga`,
      `bricolage, broderie, cuisine, couture, danse, dessin, échecs, escalade, jardinage, jeux vidéo, jonglage, lecture, musique, natation, peinture, pêche, photographie, poterie, randonnée, tricot, théâtre, voyage, vélo, yoga`],
    ['celeb', 'Famous person', 'Personnalité célèbre', 0,
      `Albert Einstein, Beyoncé, Churchill, Da Vinci, Elvis, Frida Kahlo, Gandhi, Hawking, Isaac Newton, Jackie Chan, Kennedy, Lincoln, Mozart, Napoleon, Obama, Picasso, Queen Elizabeth, Ronaldo, Shakespeare, Tesla, Van Gogh, Washington, Zidane`,
      `Armstrong, Balzac, Cléopâtre, Debussy, Einstein, Flaubert, Gandhi, Hugo, Jeanne d Arc, Kennedy, Louis XIV, Molière, Napoléon, Pasteur, Picasso, Rodin, Sartre, Tesla, Voltaire, Zidane, Zola, Mozart, Curie`],
    ['verb', 'Verb', 'Verbe', 0,
      `act, ask, bake, build, call, carry, catch, climb, cook, cut, dance, draw, drink, eat, fall, find, fly, give, grow, help, hide, jump, kick, laugh, learn, listen, make, move, open, paint, play, read, run, sing, sleep, swim, talk, think, throw, understand, walk, watch, write`,
      `acheter, aimer, appeler, boire, chanter, chercher, courir, croire, danser, dessiner, dormir, écouter, écrire, finir, grandir, habiter, jouer, jeter, laver, lire, manger, marcher, nager, ouvrir, parler, penser, prendre, regarder, rire, sauter, tomber, trouver, utiliser, voir, voler`],
    ['adj', 'Adjective', 'Adjectif', 0,
      `angry, bad, big, brave, bright, calm, cold, cute, dark, dirty, easy, fast, funny, good, happy, heavy, hot, huge, kind, lazy, loud, new, old, polite, quick, quiet, sad, small, tall, ugly, warm, wild, young`,
      `agréable, beau, bruyant, calme, chaud, content, doux, drôle, dur, énorme, facile, froid, gentil, grand, gros, heureux, jeune, joli, lent, lourd, méchant, nouveau, petit, poli, rapide, sale, triste, vieux, vif`]
  ];

  PB_RAW.push(
    ['scary', 'Something scary', 'Quelque chose d\'effrayant', 0,
      `ghost, graveyard, haunted house, spider, snake, shark, skeleton, storm, vampire, werewolf, witch, zombie, clown, darkness, nightmare, monster, thunder, dentist, mummy, dragon, bat, cobra, creepy doll, trapdoor`,
      `fantôme, cimetière, maison hantée, araignée, serpent, requin, squelette, orage, vampire, loup-garou, sorcière, zombie, clown, noir, cauchemar, monstre, tonnerre, dentiste, momie, dragon, chauve-souris, cobra, poupée hantée`],
    ['beach', 'Something at the beach', 'Quelque chose à la plage', 0,
      `sand, sea, shell, sunscreen, towel, umbrella, wave, bucket, surfboard, seagull, crab, flip flops, sunglasses, swimsuit, starfish, lifeguard, sandcastle, pebble, ice cream, jellyfish, boat, dune, kite, tide`,
      `sable, mer, coquillage, crème solaire, serviette, parasol, vague, seau, planche de surf, mouette, crabe, tongs, lunettes de soleil, maillot de bain, étoile de mer, maître nageur, château de sable, galet, glace, méduse, bateau, dune, cerf-volant, marée`],
    ['gift', 'Gift', 'Cadeau', 0,
      `book, bike, ball, board game, camera, candle, chocolate, doll, flowers, game console, guitar, jewelry, jigsaw, keyboard, lego, necklace, perfume, phone, puzzle, ring, scarf, teddy bear, watch, wallet, headphones, sweater, toy car, vase, umbrella`,
      `livre, vélo, ballon, jeu de société, appareil photo, bougie, chocolat, poupée, fleurs, console, guitare, bijou, puzzle, clavier, lego, collier, parfum, téléphone, bague, écharpe, nounours, montre, portefeuille, casque, pull, voiture, vase, parapluie`],
    ['bathroom', 'Thing in a bathroom', 'Chose dans une salle de bain', 0,
      `bath, brush, comb, conditioner, curtain, faucet, floss, mirror, razor, shampoo, shower, sink, soap, sponge, toilet, toothbrush, toothpaste, towel, tub, scale, hairdryer, cotton, lotion, plunger`,
      `baignoire, brosse, peigne, après-shampoing, rideau, robinet, fil dentaire, miroir, rasoir, shampooing, douche, lavabo, savon, éponge, toilettes, brosse à dents, dentifrice, serviette, balance, sèche-cheveux, coton, lotion, ventouse`],
    ['cold', 'Something cold', 'Quelque chose de froid', 0,
      `ice, igloo, snow, snowman, freezer, fridge, glacier, iceberg, icicle, ice cream, winter, frost, blizzard, penguin, polar bear, arctic, sleet, slush, popsicle, sorbet`,
      `glace, igloo, neige, bonhomme de neige, congélateur, frigo, glacier, iceberg, glaçon, crème glacée, hiver, givre, blizzard, pingouin, ours polaire, arctique, grésil, sorbet, banquise, esquimau`],
    ['round', 'Something round', 'Quelque chose de rond', 0,
      `ball, balloon, bubble, button, clock, coin, cookie, donut, earth, globe, moon, orange, pizza, plate, ring, sun, wheel, pearl, marble, bowl, cd, orbit, tire, planet`,
      `ballon, bulle, bouton, horloge, pièce, biscuit, beignet, terre, globe, lune, orange, pizza, assiette, anneau, soleil, roue, perle, bille, bol, cd, orbite, pneu, planète`],
    ['sticky', 'Something sticky', 'Quelque chose de collant', 0,
      `glue, honey, jam, tape, gum, syrup, toffee, caramel, mud, sap, tar, cotton candy, spiderweb, sticker, lollipop, nougat, tree resin, velcro, slime, post it`,
      `colle, miel, confiture, scotch, chewing-gum, sirop, caramel, boue, sève, goudron, barbe à papa, toile d'araignée, autocollant, sucette, nougat, résine, velcro, slime, post-it`],
    ['shout', 'Something you shout', 'Quelque chose qu\'on crie', 0,
      `help, fire, goal, hooray, stop, ouch, bingo, bravo, cheers, hello, encore, eureka, gotcha, timber, yes, yippee, wow, watch out, victory, run`,
      `au secours, feu, but, hourra, stop, aïe, bingo, bravo, santé, bonjour, bis, eurêka, banzaï, victoire, oui, youpi, waouh, attention, courez, vive la france`],
    ['duo', 'Famous duo', 'Duo célèbre', 0,
      `Batman and Robin, Bonnie and Clyde, Laurel and Hardy, Romeo and Juliet, Tom and Jerry, Mario and Luigi, Asterix and Obelix, Sonny and Cher, Simon and Garfunkel, Ant and Dec, Starsky and Hutch, Ernie and Bert, Timon and Pumbaa, Holmes and Watson, Cheech and Chong, Wallace and Gromit, Itchy and Scratchy, Penn and Teller`,
      `Astérix et Obélix, Tom et Jerry, Laurel et Hardy, Roméo et Juliette, Batman et Robin, Bonnie et Clyde, Mario et Luigi, Starsky et Hutch, Tintin et Milou, Sherlock et Watson, Timon et Pumbaa, Bud Spencer et Terence Hill, Les Dupondt, Chip et Dale, Wallace et Gromit, Éric et Ramzy, Omar et Fred`],
    ['schoolbag', 'Item in a school bag', 'Objet dans un cartable', 0,
      `book, binder, calculator, compass, eraser, folder, glue, notebook, pen, pencil, ruler, scissors, sharpener, highlighter, lunchbox, planner, textbook, marker, protractor, tissue`,
      `livre, classeur, calculatrice, compas, gomme, chemise, colle, cahier, stylo, crayon, règle, ciseaux, taille-crayon, surligneur, gourde, agenda, manuel, feutre, rapporteur, mouchoir`],
    ['flies', 'Something that flies', 'Quelque chose qui vole', 0,
      `plane, bird, bee, kite, balloon, drone, rocket, helicopter, bat, butterfly, fly, glider, frisbee, eagle, wasp, dragonfly, paper plane, hot air balloon, jet, parachute`,
      `avion, oiseau, abeille, cerf-volant, ballon, drone, fusée, hélicoptère, chauve-souris, papillon, mouche, planeur, frisbee, aigle, guêpe, libellule, avion en papier, montgolfière, jet, parachute`],
    ['yellow', 'Something yellow', 'Quelque chose de jaune', 0,
      `banana, lemon, sun, duck, corn, cheese, butter, sunflower, school bus, taxi, honey, daffodil, canary, mustard, pineapple, rubber duck, lightning, star, pasta, egg yolk`,
      `banane, citron, soleil, canard, maïs, fromage, beurre, tournesol, bus scolaire, taxi, miel, jonquille, canari, moutarde, ananas, canard en plastique, éclair, étoile, pâtes, jaune d'oeuf`]
  );

  const PB_LET = 'ABCDEFGHIJLMNOPRSTV'.split('');
  const PB_DEF = { lang: typeof navigator !== 'undefined' && typeof navigator.language === 'string' && /^fr/i.test(navigator.language) ? 'fr' : 'en', rounds: 5, cats: 8, time: 90, src: 'classic', check: 'dict', bot: 'normal' };
  const PB_BOTP = { casual: .42, normal: .68, expert: .9, hardest: .98 };
  const PB_BOTV = { casual: 1.3, normal: 1, expert: .8, hardest: .62 };
  const pbCfg = o => {
    const c = Object.assign({}, PB_DEF, o || {});
    c.lang = c.lang === 'fr' ? 'fr' : 'en';
    c.rounds = [3, 5, 8].includes(+c.rounds) ? +c.rounds : 5;
    c.cats = [6, 8, 10, 12].includes(+c.cats) ? +c.cats : 8;
    c.time = [60, 90, 120, 180].includes(+c.time) ? +c.time : 90;
    if (!['classic', 'all', 'custom', 'mixed'].includes(c.src)) c.src = 'classic';
    if (c.check !== 'votes') c.check = 'dict';
    if (!PB_BOTP[c.bot]) c.bot = 'normal';
    c.sb = clamp(+c.sb | 0, 0, 3);
    return c;
  };
  const pbStrip = s => norm(s).replace(/^(?:the|a|an|le|la|les|l|un|une|des|du|de la|d) /, '');
  const pbSing = w => w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w;
  const pbCanon = s => pbStrip(s).split(' ').map(pbSing).join(' ');
  const pbFirst = s => pbStrip(s).charAt(0);
  const pbLev = (a, b) => {
    if (a === b) return 0;
    let p = Array.from({ length: b.length + 1 }, (x, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  };
  const pbSame = (a, b) => {
    const x = pbCanon(a), y = pbCanon(b);
    return x === y || (Math.min(x.length, y.length) >= 6 && pbLev(x, y) <= 1);
  };
  const PBC = {};
  PB_RAW.forEach(r => {
    const sp = s => s.split(',').map(x => x.trim()).filter(Boolean);
    PBC[r[0]] = { id: r[0], en: r[1], fr: r[2], core: r[3], w: { en: sp(r[4]), fr: sp(r[5]) }, s: {} };
  });
  const pbSet = (id, lang) => { const c = PBC[id]; return c.s[lang] || (c.s[lang] = new Set(c.w[lang].map(pbCanon))); };
  const pbMatch = label => { const n = norm(label); const c = Object.values(PBC).find(c => norm(c.en) === n || norm(c.fr) === n); return c ? c.id : ''; };
  const pbStatus = (a, cat, L, lang) => {
    const c = pbCanon(a);
    if (c.length < 2 || pbFirst(a) !== L.toLowerCase()) return 'bad';
    return cat.d && pbSet(cat.d, lang).has(c) ? 'ok' : 'unk';
  };
  const pbAnyWords = (L, lang) => {
    const out = [];
    Object.values(PBC).forEach(c => c.w[lang].forEach(w => { if (pbFirst(w) === L.toLowerCase() && !/ (and|et) /.test(w)) out.push(w); }));
    return out;
  };
  const pbBotWord = (cat, L, lang, p) => {
    let list = cat.d ? PBC[cat.d].w[lang].filter(w => pbFirst(w) === L.toLowerCase()) : [];
    if (!cat.d) { if (Math.random() > .5) return ''; list = pbAnyWords(L, lang); p = Math.min(p, .5); }
    return list.length && Math.random() < p ? rnd(list) : '';
  };

  function pbEngine(init) {
    const S = init.S || (() => {
      const o = pbCfg(init.o);
      const P = init.players.map(p => ({ n: clean(p.name, 16) || 'Player', bot: false, hid: p.id || null }));
      const nb = init.solo ? o.sb : (init.bots ? Math.max(0, (init.size || 0) - P.length) : 0);
      botNames(nb, P.map(p => p.n)).forEach(n => P.push({ n, bot: true, hid: null }));
      return { g: 'pb', ph: 'setup', o, cust: [], P, rd: 0, letter: '', usedL: [], cats: [], usedC: [], ans: [], bq: [], dl: 0, stopBy: -1, vt: {}, rdy: {}, hist: [], tot: P.map(() => 0) };
    })();
    const E = { S };
    const humans = () => S.P.filter(p => !p.bot).length;
    const blank = x => !String(x || '').trim();

    function pickCats() {
      const lang = S.o.lang, n = S.o.cats;
      const cust = S.cust.map((x, i) => ({ id: 'c' + i, n: x, d: pbMatch(x) }));
      const mk = c => ({ id: c.id, n: c[lang], d: c.id });
      let out = [];
      if (S.o.src === 'custom' && cust.length) out = shuffle(cust).slice(0, n);
      else {
        if (S.o.src === 'mixed') out = shuffle(cust).slice(0, n);
        const all = Object.values(PBC).filter(c => S.o.src === 'all' || c.core);
        let pool = all.filter(c => !S.usedC.includes(c.id) && !out.some(o => o.d === c.id));
        if (pool.length < n - out.length) { S.usedC = []; pool = all.filter(c => !out.some(o => o.d === c.id)); }
        out = out.concat(shuffle(pool).slice(0, n - out.length).map(mk));
      }
      out.forEach(c => { if (c.d && PBC[c.d]) S.usedC.push(c.d); });
      return out;
    }
    function nextRound(now) {
      if (S.rd >= S.o.rounds) { S.ph = 'over'; S.dl = 0; return; }
      S.rd++;
      let pool = PB_LET.filter(l => !S.usedL.includes(l));
      if (!pool.length) { S.usedL = []; pool = PB_LET.slice(); }
      S.letter = rnd(pool); S.usedL.push(S.letter);
      S.cats = pickCats();
      S.ans = S.P.map(() => S.cats.map(() => ''));
      S.vt = {}; S.rdy = {}; S.bq = []; S.stopBy = -1;
      S.ph = 'wheel'; S.dl = now + 3800;
    }
    function newGame(now) {
      S.rd = 0; S.usedL = []; S.usedC = []; S.hist = []; S.tot = S.P.map(() => 0);
      nextRound(now);
    }
    function plan(now) {
      const q = [], total = S.o.time * 1000, f = PB_BOTV[S.o.bot], pw = PB_BOTP[S.o.bot];
      S.P.forEach((p, i) => {
        if (!p.bot) return;
        let t = now + 3500 + Math.random() * 5000 * f, all = true;
        const per = Math.max(2500, (total * (.42 + Math.random() * .3) * f - 6000) / S.cats.length);
        shuffle(S.cats.map((c, ci) => ci)).forEach(ci => {
          t += per * (.55 + Math.random() * .9);
          const x = pbBotWord(S.cats[ci], S.letter, S.o.lang, pw);
          if (x) q.push({ at: t, k: 'a', p: i, i: ci, x }); else all = false;
        });
        if (all && (S.o.bot === 'hardest' || Math.random() < .5)) q.push({ at: t + 1200 + Math.random() * 2500, k: 's', p: i });
      });
      S.bq = q.sort((a, b) => a.at - b.at);
    }
    function elig(pi, st) {
      const h = humans();
      if (h <= 1) return 1;
      return h - (S.P[pi].bot ? 0 : 1) + (st === 'unk' ? S.P.filter((p, i) => p.bot && i !== pi).length : 0);
    }
    function evalRound() {
      return S.cats.map((cat, ci) => {
        const cells = S.P.map((p, pi) => {
          const a = (S.ans[pi] || [])[ci] || '', st = pbStatus(a, cat, S.letter, S.o.lang);
          const base = st === 'ok' || (st === 'unk' && S.o.check === 'votes');
          const vt = S.vt[ci + ':' + pi] || {};
          let yes = 0, no = 0;
          Object.keys(vt).forEach(k => { if (vt[k] > 0) yes++; else no++; });
          const el = elig(pi, st);
          return { a, st, el, yes, no, v: st === 'bad' ? false : yes * 2 > el ? true : no * 2 > el ? false : base, pts: 0, sh: 0 };
        });
        const grp = [];
        cells.forEach((c, pi) => {
          if (!c.v) return;
          const g = grp.find(g => pbSame(g.a, c.a));
          if (g) g.m.push(pi); else grp.push({ a: c.a, m: [pi] });
        });
        grp.forEach(g => g.m.forEach(pi => { cells[pi].pts = g.m.length > 1 ? 5 : 10; cells[pi].sh = g.m.length > 1 ? g.m.length : 0; }));
        return cells;
      });
    }
    function startReview(now) {
      S.ph = 'review'; S.rdy = {}; S.bq = [];
      S.dl = now + (humans() > 1 ? 55000 : 150000);
      if (humans() > 1) {
        S.cats.forEach((cat, ci) => S.P.forEach((p, pi) => {
          const a = S.ans[pi][ci];
          if (pbStatus(a, cat, S.letter, S.o.lang) !== 'unk') return;
          S.P.forEach((b, bi) => {
            if (!b.bot || bi === pi) return;
            S.bq.push({ at: now + 2500 + Math.random() * 14000, k: 'v', p: bi, c: ci, a: pi, d: Math.random() < (pbCanon(a).length >= 3 ? .62 : .3) ? 1 : -1 });
          });
        }));
        S.bq.sort((a, b) => a.at - b.at);
      }
    }
    function finishReview(now) {
      const ev = evalRound(), pts = S.P.map((p, pi) => ev.reduce((s, row) => s + row[pi].pts, 0));
      pts.forEach((x, i) => { S.tot[i] += x; });
      S.hist.push({ L: S.letter, pts });
      S.ph = 'round'; S.rdy = {}; S.bq = []; S.dl = now + 30000;
    }
    function stopRound(seat, now) { S.stopBy = seat; S.ph = 'stop'; S.dl = now + 2600; S.bq = []; }
    const allRdy = () => S.P.every((p, i) => p.bot || S.rdy[i]);

    E.act = (seat, m, now, ld) => {
      const me = S.P[seat];
      if (!me || !m || typeof m !== 'object') return false;
      switch (m.t) {
        case 'opt': {
          if (!(S.ph === 'setup' || S.ph === 'over') || !ld || !(m.k in PB_DEF)) return false;
          S.o = pbCfg(Object.assign({}, S.o, { [m.k]: m.v })); return true;
        }
        case 'cust':
          if (!(S.ph === 'setup' || S.ph === 'over') || !ld) return false;
          S.cust = String(m.x || '').split('\n').map(x => tame(clean(x, 32))).filter(Boolean).slice(0, 14); return true;
        case 'start':
          if (S.ph !== 'setup' || !ld) return false;
          newGame(now); return true;
        case 'ans': {
          if (S.ph !== 'write' && S.ph !== 'stop') return false;
          const i = m.i | 0;
          if (i < 0 || i >= S.cats.length) return false;
          const was = !blank(S.ans[seat][i]), x = tame(clean(m.x, 40));
          S.ans[seat][i] = x;
          return was !== !blank(x) ? true : 2;
        }
        case 'stop':
          if (S.ph !== 'write' || S.ans[seat].some(blank)) return false;
          stopRound(seat, now); return true;
        case 'vote': {
          if (S.ph !== 'review') return false;
          const c = m.c | 0, p = m.p | 0;
          if (c < 0 || c >= S.cats.length || p < 0 || p >= S.P.length || (p === seat && humans() > 1)) return false;
          if (pbStatus((S.ans[p] || [])[c], S.cats[c], S.letter, S.o.lang) === 'bad') return false;
          const k = c + ':' + p, d = m.d > 0 ? 1 : m.d < 0 ? -1 : 0;
          const vt = S.vt[k] || (S.vt[k] = {});
          if (d) vt[seat] = d; else delete vt[seat];
          return true;
        }
        case 'done':
          if (S.ph !== 'review' || S.rdy[seat]) return false;
          S.rdy[seat] = 1; if (allRdy()) finishReview(now); return true;
        case 'next':
          if (S.ph !== 'round' || S.rdy[seat]) return false;
          S.rdy[seat] = 1; if (allRdy()) nextRound(now); return true;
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
      if (S.ph === 'wheel') {
        if (now >= S.dl) { S.ph = 'write'; S.dl = now + S.o.time * 1000; plan(now); ch = true; }
      } else if (S.ph === 'write') {
        while (S.bq.length && S.bq[0].at <= now && S.ph === 'write') {
          const b = S.bq.shift();
          if (b.k === 'a') { S.ans[b.p][b.i] = b.x; ch = true; }
          else if (b.k === 's' && !S.ans[b.p].some(blank)) { stopRound(b.p, now); ch = true; }
        }
        if (S.ph === 'write' && now >= S.dl) { S.stopBy = -1; S.ph = 'stop'; S.dl = now + 1800; S.bq = []; ch = true; }
      } else if (S.ph === 'stop') {
        if (now >= S.dl) { startReview(now); ch = true; }
      } else if (S.ph === 'review') {
        while (S.bq.length && S.bq[0].at <= now) {
          const b = S.bq.shift(), k = b.c + ':' + b.a;
          (S.vt[k] || (S.vt[k] = {}))['b' + b.p] = b.d; ch = true;
        }
        if (now >= S.dl || (humans() && allRdy())) { finishReview(now); ch = true; }
      } else if (S.ph === 'round') {
        if (now >= S.dl || (humans() && allRdy())) { nextRound(now); ch = true; }
      }
      return ch;
    };

    E.seatOut = i => {
      const p = S.P[i]; if (!p || p.bot) return;
      p.bot = true; p.hid = null;
    };

    E.view = (seat, now) => {
      const v = {
        g: 'pb', ph: S.ph, o: S.o, rd: S.rd, letter: S.ph === 'setup' ? '' : S.letter, cust: S.cust,
        cats: S.cats.map(c => ({ n: c.n })), tl: S.dl ? Math.max(0, S.dl - now) : 0, stopBy: S.stopBy,
        P: S.P.map((p, i) => ({ n: p.n, bot: p.bot ? 1 : 0, tot: S.tot[i], fill: (S.ans[i] || []).filter(x => !blank(x)).length, rdy: S.rdy[i] ? 1 : 0 })),
        mine: S.ans[seat] || [], hist: S.hist, h: humans()
      };
      if (S.ph === 'review' || S.ph === 'round') {
        const ev = evalRound();
        v.cells = ev.map((row, ci) => row.map((c, pi) => {
          const vt = S.vt[ci + ':' + pi] || {};
          return { a: c.a, st: c.st, v: c.v ? 1 : 0, y: c.yes, n: c.no, p: c.pts, sh: c.sh, mv: vt[seat] || 0, cv: c.st !== 'bad' && (pi !== seat || humans() <= 1) ? 1 : 0 };
        }));
      }
      return v;
    };
    return E;
  }

  const PB_CHK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
  const PB_CRS = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const PB_COL = ['#ff7a3d', '#3d8bff', '#22b573', '#a55bff', '#f2b705', '#ef476f', '#00a6a6', '#8d99ae'];
  const pbHue = n => PB_COL[[...n].reduce((s, c) => s + c.charCodeAt(0), 0) % PB_COL.length];

  const pbWheelSVG = () => {
    const n = PB_LET.length, st = 360 / n, R = 142, r0 = 56;
    const pt = (a, r) => { const q = (a - 90) * Math.PI / 180; return [(150 + r * Math.cos(q)).toFixed(1), (150 + r * Math.sin(q)).toFixed(1)]; };
    let s = '';
    PB_LET.forEach((l, i) => {
      const [x1, y1] = pt(i * st - st / 2, R), [x2, y2] = pt(i * st + st / 2, R), [x3, y3] = pt(i * st + st / 2, r0), [x4, y4] = pt(i * st - st / 2, r0);
      s += `<path d="M${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 0 0 ${x4} ${y4}Z" fill="${PB_COL[i % PB_COL.length]}" stroke="#fff" stroke-width="2"/>`;
      s += `<text x="150" y="44" transform="rotate(${(i * st).toFixed(2)} 150 150)" text-anchor="middle" dominant-baseline="central" font-family="var(--sans)" font-weight="900" font-size="24" fill="#fff" stroke="rgba(0,0,0,.25)" stroke-width="3" paint-order="stroke">${l}</text>`;
    });
    return `<svg class="pw-svg" viewBox="0 0 300 300" role="img" aria-label="Letter wheel"><circle cx="150" cy="150" r="147" fill="#1c2042"/><g class="pw-rot" style="transform-origin:150px 150px">${s}</g><circle cx="150" cy="150" r="54" fill="#fff" stroke="#1c2042" stroke-width="5"/><text class="hub" x="150" y="152" text-anchor="middle" dominant-baseline="central" font-family="var(--sans)" font-weight="900" font-size="64" fill="#1c2042">?</text><path d="M136 1h28l-14 30z" fill="#e5383b" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`;
  };

  const pbHow = fr => fr
    ? `<p><b>But.</b> Une lettre est tirée au hasard. Remplissez chaque catégorie avec un mot qui commence par cette lettre avant la fin du temps.</p>
<p><b>Stop !</b> Le premier joueur dont toutes les cases sont remplies peut crier Stop : la manche s'arrête pour tout le monde.</p>
<p><b>Vérification.</b> Les réponses sont comparées à un dictionnaire intégré. Un mot inconnu, ou une réponse que vous contestez, se vote : la majorité décide. En solo, vous jugez vous-même vos mots inconnus.</p>
<p><b>Points.</b> Une réponse valide que personne d'autre n'a écrite vaut <b>10</b>. La même réponse écrite par plusieurs joueurs vaut <b>5</b> chacun. Pluriels, accents et articles (le, la, les) sont ignorés.</p>
<p><b>Langue.</b> Français ou anglais, au choix dans le menu ou par l'hôte. Catégories personnalisées : une par ligne.</p>
<p><b>Clavier.</b> <kbd>Entrée</kbd> passe à la case vide suivante, puis au bouton Stop.</p>`
    : `<p><b>Goal.</b> A random letter is drawn. Fill every category with a word that starts with it before the time runs out.</p>
<p><b>Stop!</b> The first player with every box filled can call Stop. The round freezes for everyone.</p>
<p><b>Review.</b> Answers are checked against a built-in dictionary. Anything unknown, or anything you disagree with, is settled by vote: a majority flips the verdict. Alone, you judge your own unknown words.</p>
<p><b>Score.</b> A valid answer nobody else wrote scores <b>10</b>. The same answer written by several players scores <b>5</b> each. Plurals, accents and articles (the, le, la) are ignored.</p>
<p><b>Languages.</b> English or French, set in the menu or by the host. Custom categories: one per line.</p>
<p><b>Keys.</b> <kbd>Enter</kbd> jumps to the next empty box, then to Stop.</p>`;

  function pbMount(root, api) {
    const app = h('div', 'pb-app');
    app.innerHTML = `<div class="pb-bar"><div class="pb-let"><b>?</b></div><div class="pb-info"><span class="rd"></span><span class="sb"></span></div><div class="pb-mid"><span class="tm"></span></div><button type="button" class="pb-x" aria-label="Leave game" title="Leave game"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="pb-tb"><u></u></div><div class="pb-main"></div>`;
    root.append(app);
    app.hidden = true;
    const q = s => app.querySelector(s), main = q('.pb-main');
    const L = { v: null, lang: PB_DEF.lang, sb: 0, key: '', prev: { ph: '', rd: 0 }, T: { left: 0, at: 0, tot: 0 }, sent: [], pt: 0, ct: 0, landed: false, tk: 0, cust: null, sig: '' };
    const lg = () => L.v ? L.v.o.lang : L.lang;
    const t = (en, fr) => lg() === 'fr' ? fr : en;

    const G = Glue(root, api, {
      key: 'petit-bac', title: 'Petit Bac', sizes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], def: 6, max: 12,
      lang: lg,
      logo: () => `<svg viewBox="0 0 120 70" width="150" style="display:block;margin:0 auto 6px"><rect x="8" y="14" width="30" height="40" rx="7" fill="#ff7a3d" transform="rotate(-10 23 34)"/><rect x="45" y="10" width="30" height="40" rx="7" fill="#3d8bff"/><rect x="82" y="14" width="30" height="40" rx="7" fill="#22b573" transform="rotate(10 97 34)"/><g font-family="var(--sans)" font-weight="900" font-size="26" fill="#fff" text-anchor="middle"><text x="23" y="42" transform="rotate(-10 23 34)">P</text><text x="60" y="38">B</text><text x="97" y="42" transform="rotate(10 97 34)">A</text></g></svg><div class="kick">${t('Word party game', 'Jeu de mots')}</div><h3>Petit Bac</h3><p>${t('One letter. Every category. Beat the clock and the other players.', 'Une lettre. Toutes les catégories. Battez le chrono et les autres joueurs.')}</p>`,
      how: () => pbHow(lg() === 'fr'),
      soloLabel: () => L.sb ? t('Play solo vs bots', 'Jouer en solo contre des bots') : t('Play solo against the clock', 'Jouer en solo contre la montre'),
      menuExtra: () => `<div class="pb-mx"><div class="opt"><span>${t('Language', 'Langue')}</span>${seg('lang', [['en', 'English'], ['fr', 'Français']], L.lang)}</div><div class="opt"><span>${t('Solo opponents', 'Adversaires en solo')}<small>${t('0 = race the clock', '0 = contre la montre')}</small></span>${seg('sb', [[0, '0'], [1, '1'], [2, '2'], [3, '3']], L.sb)}</div></div>`,
      menuBind: el => { if (el._pb) return; el._pb = 1; bindSeg(el, (k, val) => { if (k === 'lang') L.lang = val; else L.sb = +val; G.menu(); }); },
      build: i => pbEngine({ players: i.players, size: i.size, bots: i.bots, solo: i.solo, o: i.cfg }),
      restore: S => pbEngine({ S }),
      live: S => S.ph !== 'setup' && S.ph !== 'over',
      cfg: () => ({ lang: L.lang, sb: L.sb }),
      resumeInfo: S => S.o.lang === 'fr' ? `Manche ${S.rd}/${S.o.rounds}, lettre ${S.letter}.` : `Round ${S.rd} of ${S.o.rounds}, letter ${S.letter}.`,
      onView: v => render(v),
      onReset: () => { L.v = null; L.key = ''; L.prev = { ph: '', rd: 0 }; app.hidden = true; },
      onStart: () => {}
    });
    const X = G.X, sfx = G.sfx, pane = G.pane;
    api.label('Points');

    const me = v => v.P[v.seat] || v.P[0];
    const rankOf = v => {
      const ord = v.P.map((p, i) => i).sort((a, b) => v.P[b].tot - v.P[a].tot || a - b);
      const r = []; ord.forEach((pi, k) => { r[pi] = k && v.P[pi].tot === v.P[ord[k - 1]].tot ? r[ord[k - 1]] : k + 1; });
      return { ord, r };
    };

    function top(v) {
      const shown = v.letter && (v.ph !== 'wheel' || L.landed), lt = q('.pb-let b'), nl = shown ? v.letter : '?';
      if (lt.textContent !== nl) { lt.textContent = nl; lt.classList.remove('pop'); void lt.offsetWidth; lt.classList.add('pop'); }
      q('.rd').textContent = v.ph === 'setup' ? 'Petit Bac' : v.ph === 'over' ? t('Final results', 'Résultats finaux') : t('Round ', 'Manche ') + v.rd + '/' + v.o.rounds;
      q('.sb').textContent = v.on ? v.h + t(' players', ' joueurs') : v.P.length > 1 ? t('Solo vs ' + (v.P.length - 1) + ' bot' + (v.P.length > 2 ? 's' : ''), 'Solo contre ' + (v.P.length - 1) + ' bot' + (v.P.length > 2 ? 's' : '')) : t('Solo vs the clock', 'Solo contre la montre');
      q('.pb-x').title = t('Leave game', 'Quitter la partie');
    }

    function onPhase(v, pv) {
      if (v.ph === 'wheel') { L.landed = false; sfx.noise(.5, .04, 500, .8, 3000); }
      if (v.ph === 'write' && pv.ph !== 'write') sfx.arp([523, 784], .09, 'triangle', .05);
      if (v.ph === 'stop' && pv.ph !== 'stop') { sfx.noise(.45, .09, 900, .9, 180); sfx.tone(330, .25, 'sawtooth', .04, 160); flush(); }
      if (v.ph === 'review' && pv.ph !== 'review') sfx.arp([392, 494, 587], .08, 'triangle', .04);
      if (v.ph === 'round' && pv.ph !== 'round') sfx.arp([523, 659, 784], .09, 'triangle', .05);
      if (v.ph === 'over' && pv.ph !== 'over') {
        const r = rankOf(v), win = r.r[v.seat] === 1;
        sfx.arp(win ? [523, 659, 784, 1047, 1319] : [392, 349, 311, 262], .13, 'triangle', .06, .3);
        if (!v.on && v.P.length === 1 && v.o.check === 'dict') api.submit(me(v).tot);
      }
    }

    const optsHTML = v => {
      const o = v.o;
      if (!v.ld) {
        const src = { classic: t('Classic', 'Classiques'), all: t('Everything', 'Toutes'), custom: t('Custom', 'Perso'), mixed: t('Mixed', 'Mixte') }[o.src];
        return `<p class="note">${t('Set by the host', 'Réglé par l\'hôte')}: ${o.rounds} ${t('rounds', 'manches')} - ${o.cats} ${t('categories', 'catégories')} - ${fmtT(o.time * 1000)} - ${src} - ${o.lang === 'fr' ? 'Français' : 'English'}</p>`;
      }
      return `<div class="pb-opts"><div class="opt"><span>${t('Language', 'Langue')}</span>${seg('lang', [['en', 'English'], ['fr', 'Français']], o.lang)}</div>
<div class="opt"><span>${t('Rounds', 'Manches')}</span>${seg('rounds', [[3, '3'], [5, '5'], [8, '8']], o.rounds)}</div>
<div class="opt"><span>${t('Categories per round', 'Catégories par manche')}</span>${seg('cats', [[6, '6'], [8, '8'], [10, '10'], [12, '12']], o.cats)}</div>
<div class="opt"><span>${t('Time per round', 'Temps par manche')}</span>${seg('time', [[60, '1:00'], [90, '1:30'], [120, '2:00'], [180, '3:00']], o.time)}</div>
<div class="opt"><span>${t('Categories', 'Catégories')}<small>${t('Custom ones are checked by vote or dictionary', 'Les perso sont vérifiées par vote ou dico')}</small></span>${seg('src', [['classic', t('Classic', 'Classiques')], ['all', t('Everything', 'Toutes')], ['custom', t('Custom', 'Perso')], ['mixed', t('Mixed', 'Mixte')]], o.src)}</div>
<div class="opt"><span>${t('Answer check', 'Vérification')}</span>${seg('check', [['dict', t('Dictionary + votes', 'Dico + votes')], ['votes', t('Votes only', 'Votes seuls')]], o.check)}</div>
<div class="opt"><span>${t('Bot level', 'Niveau des bots')}</span>${seg('bot', [['casual', t('Casual', 'Détendu')], ['normal', 'Normal'], ['expert', 'Expert'], ['hardest', 'Hardest']], o.bot)}</div></div>`;
    };

    const BUILD = {
      setup: v => {
        const o = v.o, cu = (L.cust != null && v.ld ? L.cust : v.cust.join('\n'));
        return `<div class="pb-setup pnl"><div class="lab">${t('Players', 'Joueurs')}</div><div class="pb-pl">${v.P.map((p, i) => `<span class="chip${i === v.seat ? ' me' : ''}"><i style="background:${pbHue(p.n)}"></i>${esc(p.n)}${p.bot ? ' <small>bot</small>' : ''}</span>`).join('')}</div>
${optsHTML(v)}
<div class="pb-cu"${o.src === 'custom' || o.src === 'mixed' ? '' : ' hidden'}><div class="lab">${t('Your categories (one per line)', 'Vos catégories (une par ligne)')}</div><textarea class="g-input" rows="5" maxlength="480" ${v.ld ? '' : 'readonly'} placeholder="${t('Something red\nA reason to be late\nFamous duo', 'Quelque chose de rouge\nUne excuse pour être en retard\nDuo célèbre')}" aria-label="${t('Custom categories', 'Catégories perso')}">${esc(cu)}</textarea><p class="note">${t('Known names like Animal or Fruit use the dictionary. With none, the classic list is used.', 'Les noms connus (Animal, Fruit...) utilisent le dico. Sans catégorie, la liste classique est utilisée.')}</p></div>
<div class="pb-row">${v.ld ? `<button type="button" class="g-btn" data-a="start">${t('Start game', 'Lancer la partie')}</button>` : `<span class="chip">${t('Waiting for the host to start', 'En attente de l\'hôte')}</span>`}<button type="button" class="g-btn ghost sm" data-a="leave">${t('Leave', 'Quitter')}</button></div></div>`;
      },
      wheel: () => `<div class="pb-wheel">${pbWheelSVG()}<p class="pb-wt">${t('Drawing the letter', 'Tirage de la lettre')}<span class="dots"></span></p></div>`,
      write: v => `<div class="pb-prog"></div><div class="pb-cards">${v.cats.map((c, i) => `<label class="pb-card"><span class="cn">${esc(c.n)}</span><input class="pb-in" data-i="${i}" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" placeholder="${v.letter}..." aria-label="${esc(c.n)}"></label>`).join('')}</div>
<div class="pb-foot"><button type="button" class="pb-stop" data-a="stop" disabled>${t('STOP!', 'STOP !')}</button><span class="pb-hint"></span></div><div class="pb-ban" hidden></div>`,
      review: v => `<div class="pb-note pnl"><b>${t('Check the answers', 'Vérifiez les réponses')}</b><span>${t('Green means known. Vote to accept or refuse any answer: a majority wins.', 'Vert = connu. Votez pour accepter ou refuser une réponse : la majorité décide.')}</span></div><div class="pb-rcs"></div>
<div class="pb-foot"><button type="button" class="g-btn pb-done" data-a="done">${t('Done', 'Terminé')}</button><span class="pb-hint"></span></div>`,
      round: v => {
        const { ord } = rankOf(v), last = v.hist[v.hist.length - 1] || { pts: [] }, mx = Math.max(1, ...v.P.map(p => p.tot));
        return `<div class="pb-res pnl"><div class="lab">${t('Letter', 'Lettre')} ${v.letter} - ${t('round results', 'résultats de la manche')}</div>${ord.map(pi => `<div class="pb-rk${pi === v.seat ? ' me' : ''}"><span class="n">${esc(v.P[pi].n)}${v.P[pi].bot ? ' <small>bot</small>' : ''}</span><i><u style="width:${(v.P[pi].tot / mx * 100).toFixed(1)}%;background:${pbHue(v.P[pi].n)}"></u></i><em class="d">+${last.pts[pi] || 0}</em><b>${v.P[pi].tot}</b></div>`).join('')}
<div class="pb-row"><button type="button" class="g-btn pb-nx" data-a="next">${v.rd >= v.o.rounds ? t('Final results', 'Résultats finaux') : t('Next round', 'Manche suivante')}</button><span class="pb-hint"></span></div></div>`;
      },
      over: v => {
        const { ord, r } = rankOf(v), pod = [1, 0, 2].filter(k => ord[k] != null), my = r[v.seat], solo = !v.on && v.P.length === 1;
        const title = solo ? t('Your score', 'Votre score') : my === 1 ? t('You win!', 'Vous gagnez !') : t('Game over', 'Partie terminée');
        return `<div class="pb-over pnl"><div class="kick">${title}</div><div class="pb-pod">${pod.map(k => { const pi = ord[k]; return `<div class="pd r${k + 1}${pi === v.seat ? ' me' : ''}"><span class="av" style="background:${pbHue(v.P[pi].n)}">${esc(v.P[pi].n.charAt(0).toUpperCase())}</span><b>${esc(v.P[pi].n)}</b><em>${v.P[pi].tot} pts</em><i style="--h:${v.P.length === 1 ? 60 : 38 + (3 - (k + 1)) * 22}px">${r[pi]}</i></div>`; }).join('')}</div>
<div class="pb-tw"><table class="pb-tbl"><thead><tr><th></th>${v.hist.map(x => `<th>${x.L}</th>`).join('')}<th>Total</th></tr></thead><tbody>${ord.map(pi => `<tr class="${pi === v.seat ? 'me' : ''}"><td>${esc(v.P[pi].n)}</td>${v.hist.map(x => `<td>${x.pts[pi] || 0}</td>`).join('')}<td><b>${v.P[pi].tot}</b></td></tr>`).join('')}</tbody></table></div>
${v.ld ? `<div class="pb-row"><button type="button" class="g-btn" data-a="again">${t('Play again', 'Rejouer')}</button><button type="button" class="g-btn ghost" data-a="setup">${t('Settings', 'Réglages')}</button>${v.on ? `<button type="button" class="g-btn ghost" data-a="lobby">${t('Back to lobby', 'Retour au salon')}</button>` : ''}</div>` : `<p class="note">${t('Waiting for the host to start another game.', 'En attente de l\'hôte pour une nouvelle partie.')}</p>`}
<div class="pb-row"><button type="button" class="g-btn ghost sm" data-a="leave">${t('Leave', 'Quitter')}</button></div></div>`;
      }
    };

    function land() {
      L.landed = true;
      const hub = main.querySelector('.hub'), v = L.v;
      if (hub && v) { hub.textContent = v.letter; hub.classList.add('pop'); }
      if (v) top(v);
      sfx.arp([523, 659, 784, 1047], .07, 'triangle', .06, .25);
    }
    function spin(v) {
      const el = main.querySelector('.pw-rot'); if (!el) return;
      const n = PB_LET.length, idx = Math.max(0, PB_LET.indexOf(v.letter)), fin = -(360 / n * idx) - 360 * 4, dur = clamp(v.tl - 700, 0, 3000);
      if (dur < 300 || reduced()) { el.style.transition = 'none'; el.style.transform = `rotate(${fin}deg)`; land(); return; }
      el.style.transition = 'none'; el.style.transform = 'rotate(0deg)'; void el.getBoundingClientRect();
      el.style.transition = `transform ${dur}ms cubic-bezier(.12,.55,.12,1)`; el.style.transform = `rotate(${fin}deg)`;
      const k = idx + 4 * n;
      for (let i = 1; i <= k; i++) api.timeout(() => sfx.tone(i % 2 ? 760 : 680, .025, 'square', .018), dur * (1 - Math.pow(1 - i / k, 1 / 3)));
      api.timeout(land, dur + 40);
    }

    const ins = () => [...main.querySelectorAll('.pb-in')];
    function flush() {
      clearTimeout(L.pt);
      const v = L.v; if (!v || (v.ph !== 'write' && v.ph !== 'stop')) return;
      ins().forEach(el => {
        const i = +el.dataset.i, x = clean(el.value, 40);
        if (x !== (L.sent[i] || '')) { L.sent[i] = x; X.act({ t: 'ans', i, x }); }
      });
    }
    function chk() {
      const v = L.v; if (!v) return;
      const all = ins(); let n = 0;
      all.forEach(el => {
        const has = !!el.value.trim(); if (has) n++;
        el.parentNode.classList.toggle('has', has);
        el.parentNode.classList.toggle('bad', has && pbFirst(el.value) !== v.letter.toLowerCase());
      });
      const full = n === all.length, st = main.querySelector('.pb-stop'), hint = main.querySelector('.pb-hint');
      if (st) st.disabled = !full || v.ph !== 'write';
      if (hint) hint.textContent = v.ph === 'stop' ? '' : full ? t('All filled. Press Stop to end the round!', 'Tout est rempli. Appuyez sur Stop !') : n + '/' + all.length + ' ' + t('filled', 'remplis');
    }

    function updWrite(v) {
      const n = v.cats.length;
      main.querySelector('.pb-prog').innerHTML = v.P.map((p, i) => `<span class="pp${i === v.seat ? ' me' : ''}"><b>${esc(p.n)}</b><i><u style="width:${(p.fill / n * 100).toFixed(0)}%;background:${pbHue(p.n)}"></u></i><em>${p.fill}/${n}</em></span>`).join('');
      const lock = v.ph === 'stop';
      ins().forEach(el => { el.readOnly = lock; });
      const ban = main.querySelector('.pb-ban');
      ban.hidden = !lock;
      if (lock) ban.innerHTML = v.stopBy >= 0 ? `<b>${t('STOP!', 'STOP !')}</b><span>${esc(v.P[v.stopBy].n)}</span>` : `<b>${t('Time is up!', 'Temps écoulé !')}</b>`;
      chk();
    }

    const cellHTML = (v, ci, pi) => {
      const c = v.cells[ci][pi], p = v.P[pi], mine = pi === v.seat, empty = !c.a;
      const tag = empty ? '' : c.st === 'bad' ? t('Invalid', 'Invalide') : c.st === 'ok' ? t('In dictionary', 'Dans le dico') : v.o.check === 'votes' ? t('Vote', 'À voter') : t('Unknown', 'Inconnu');
      const cls = empty ? 'em' : c.v ? 'ok' : 'no';
      const vt = c.cv && !empty ? `<span class="vt"><button type="button" class="vb y${c.mv > 0 ? ' on' : ''}" data-a="vt" data-c="${ci}" data-p="${pi}" data-d="1" title="${t('Accept', 'Accepter')}" aria-label="${t('Accept', 'Accepter')}">${PB_CHK}<small>${c.y}</small></button><button type="button" class="vb n${c.mv < 0 ? ' on' : ''}" data-a="vt" data-c="${ci}" data-p="${pi}" data-d="-1" title="${t('Refuse', 'Refuser')}" aria-label="${t('Refuse', 'Refuser')}">${PB_CRS}<small>${c.n}</small></button></span>` : '';
      return `<div class="pb-a ${cls}${mine ? ' me' : ''}"><span class="who">${esc(p.n)}</span><span class="tx"><b>${empty ? '-' : esc(c.a)}</b>${tag ? `<em class="tg s-${c.st}">${tag}</em>` : ''}</span>${vt}<span class="pt p${c.p}" title="${c.sh ? t('Shared by ' + c.sh, 'Partagé par ' + c.sh) : ''}">${c.p ? '+' + c.p : '0'}</span></div>`;
    };
    function updReview(v) {
      const sig = JSON.stringify(v.cells) + v.seat;
      if (sig !== L.sig) {
        L.sig = sig;
        const order = v.P.map((p, i) => i).sort((a, b) => a === v.seat ? -1 : b === v.seat ? 1 : a - b);
        main.querySelector('.pb-rcs').innerHTML = v.cats.map((c, ci) => `<div class="pb-rc"><h4>${esc(c.n)}</h4>${order.map(pi => cellHTML(v, ci, pi)).join("")}</div>`).join('');
      }
      const m = me(v), hum = v.P.filter(p => !p.bot), b = main.querySelector('.pb-done');
      b.disabled = !!m.rdy; b.textContent = m.rdy ? t('Waiting', 'En attente') : t('Done', 'Terminé');
      main.querySelector('.pb-hint').textContent = hum.length > 1 ? hum.filter(p => p.rdy).length + '/' + hum.length + ' ' + t('ready', 'prêts') : '';
    }
    function updRound(v) {
      const m = me(v), hum = v.P.filter(p => !p.bot), b = main.querySelector('.pb-nx');
      b.disabled = !!m.rdy;
      main.querySelector('.pb-hint').textContent = hum.length > 1 ? hum.filter(p => p.rdy).length + '/' + hum.length + ' ' + t('ready', 'prêts') : '';
    }

    const keyOf = v => v.ph === 'setup' ? 'setup' + v.ld + JSON.stringify([v.P.map(p => [p.n, p.bot]), v.o]) + (v.ld ? '' : JSON.stringify(v.cust)) + v.seat
      : v.ph === 'wheel' ? 'wheel' + v.rd : v.ph === 'write' || v.ph === 'stop' ? 'w' + v.rd : v.ph === 'review' ? 'rv' + v.rd : v.ph === 'round' ? 'rs' + v.rd : 'over' + v.ld + v.P.map(p => p.tot);

    function build(v) {
      const fn = BUILD[v.ph === 'stop' ? 'write' : v.ph]; if (!fn) return;
      L.sig = '';
      if (v.ph !== 'setup') L.cust = null;
      main.innerHTML = fn(v);
      if (v.ph === 'wheel') spin(v);
      else if (v.ph === 'write' || v.ph === 'stop') {
        L.sent = [];
        ins().forEach(el => { const i = +el.dataset.i; el.value = v.mine[i] || ''; L.sent[i] = el.value; });
        if (v.ph === 'write') { const e = ins().find(x => !x.value) || ins()[0]; if (e) e.focus({ preventScroll: true }); }
      }
      main.scrollTop = 0;
    }

    function timer(v) {
      L.T.left = v.tl; L.T.at = performance.now();
      L.T.tot = v.ph === 'write' ? v.o.time * 1000 : v.ph === 'review' ? (v.h > 1 ? 55000 : 150000) : v.ph === 'round' ? 30000 : 0;
      drawTimer();
    }
    function drawTimer() {
      const v = L.v; if (!v) return;
      const tm = q('.tm'), b = q('.pb-tb u'), live = v.ph === 'write' || v.ph === 'review' || v.ph === 'round';
      const left = live && L.T.left ? Math.max(0, L.T.left - (performance.now() - L.T.at)) : 0;
      tm.textContent = left ? fmtT(left) : '';
      tm.classList.toggle('hot', left > 0 && left < 10000 && v.ph === 'write');
      b.style.width = left && L.T.tot ? Math.min(100, left / L.T.tot * 100) + '%' : '0';
    }
    api.interval(() => {
      if (api.paused && X.role === 'local') { L.T.at = performance.now(); return; }
      const v = L.v; if (!v) return;
      const left = L.T.left ? L.T.left - (performance.now() - L.T.at) : 0;
      if (v.ph === 'write' && left > 0 && left < 10000 && Math.ceil(left / 1000) !== L.tk) { L.tk = Math.ceil(left / 1000); sfx.tone(880, .05, 'square', .02); }
      drawTimer();
    }, 250);

    function render(v) {
      app.hidden = false;
      const pv = L.prev, changed = v.ph !== pv.ph || v.rd !== pv.rd;
      L.v = v;
      if (changed) onPhase(v, pv);
      L.prev = { ph: v.ph, rd: v.rd };
      api.score(me(v).tot);
      top(v);
      const key = keyOf(v);
      if (key !== L.key) { L.key = key; build(v); }
      if (v.ph === 'write' || v.ph === 'stop') updWrite(v);
      else if (v.ph === 'review') updReview(v);
      else if (v.ph === 'round') updRound(v);
      timer(v);
    }

    main.addEventListener('click', e => {
      const b = e.target.closest('[data-a]'), v = L.v; if (!b || b.disabled || !v) return;
      const a = b.dataset.a;
      if (a === 'start') { flushCust(); X.act({ t: 'start' }); }
      else if (a === 'stop') { flush(); sfx.tone(300, .1, 'square', .05, 600); X.act({ t: 'stop' }); }
      else if (a === 'done') X.act({ t: 'done' });
      else if (a === 'next') X.act({ t: 'next' });
      else if (a === 'again') X.act({ t: 'again' });
      else if (a === 'setup') X.act({ t: 'setup' });
      else if (a === 'lobby') X.toLobby();
      else if (a === 'leave') X.leave();
      else if (a === 'vt') {
        const c = +b.dataset.c, p = +b.dataset.p, d = +b.dataset.d, cur = v.cells[c][p].mv;
        sfx.tone(d > 0 ? 620 : 380, .07, 'triangle', .04);
        X.act({ t: 'vote', c, p, d: cur === d ? 0 : d });
      }
    });
    bindSeg(main, (k, val) => { flushCust(); X.act({ t: 'opt', k, v: val }); });
    function flushCust() {
      clearTimeout(L.ct);
      const ta = main.querySelector('textarea');
      if (ta && L.v && L.v.ph === 'setup' && L.v.ld) { L.cust = ta.value; X.act({ t: 'cust', x: ta.value }); }
    }
    main.addEventListener('input', e => {
      if (e.target.classList.contains('pb-in')) { chk(); clearTimeout(L.pt); L.pt = setTimeout(flush, 320); }
      else if (e.target.tagName === 'TEXTAREA') { L.cust = e.target.value; clearTimeout(L.ct); L.ct = setTimeout(flushCust, 450); }
    });
    main.addEventListener('focusout', e => { if (e.target.classList.contains('pb-in')) flush(); else if (e.target.tagName === 'TEXTAREA') flushCust(); });
    main.addEventListener('keydown', e => {
      const el = e.target;
      if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && e.key !== 'Escape') e.stopPropagation();
      if (!el.classList.contains('pb-in')) return;
      const all = ins(), i = all.indexOf(el), empty = x => !x.value.trim();
      if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        const nx = e.key === 'Enter' ? (all.slice(i + 1).find(empty) || all.slice(0, i).find(empty)) : all[i + 1];
        const st = main.querySelector('.pb-stop');
        if (nx) nx.focus(); else if (e.key === 'Enter' && st && !st.disabled) st.focus(); else el.blur();
      } else if (e.key === 'ArrowUp' && all[i - 1]) { e.preventDefault(); all[i - 1].focus(); }
    });
    q('.pb-x').addEventListener('click', () => { const v = L.v; if (!v || v.ph === 'setup' || v.ph === 'over') X.leave(); else G.confirmLeave(); });

    api.on(window, 'keydown', e => {
      const v = L.v;
      if (!v || !pane.el.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest('input,textarea,select,button')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        if (v.ph === 'review' && !me(v).rdy) X.act({ t: 'done' });
        else if (v.ph === 'round' && !me(v).rdy) X.act({ t: 'next' });
        else return;
        e.preventDefault();
      }
    });

    root._pb = { L, X, G, PBC, pbBotWord };
    G.start();
    return { destroy() { clearTimeout(L.pt); clearTimeout(L.ct); G.destroy(); } };
  }

  const PB_CSS = KIT('.gm-petit-bac') + `
.gm-petit-bac{--pc:#ff6b3d}
.gm-petit-bac .pb-app{container-type:inline-size;display:flex;flex-direction:column;gap:10px;width:100%}
.gm-petit-bac .pb-bar{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:12px}
.gm-petit-bac .pb-let{width:58px;height:58px;border-radius:16px;background:linear-gradient(135deg,#ff8a4c,#ff5436);color:#fff;display:grid;place-items:center;box-shadow:var(--sh-2),inset 0 -4px 0 rgba(0,0,0,.14)}
.gm-petit-bac .pb-let b{font:900 34px/1 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.18)}
.gm-petit-bac .pb-let b.pop{animation:pbPop .55s var(--spring)}
@keyframes pbPop{from{transform:scale(.3) rotate(-25deg);opacity:0}}
.gm-petit-bac .pb-info{display:flex;flex-direction:column;gap:3px;min-width:0}
.gm-petit-bac .pb-info .rd{font:900 18px/1.1 var(--sans);letter-spacing:-.01em}
.gm-petit-bac .pb-info .sb{font:800 12px/1.2 var(--sans);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-petit-bac .pb-mid .tm{font:900 26px/1 var(--sans);font-variant-numeric:tabular-nums;min-width:62px;text-align:right;display:block}
.gm-petit-bac .pb-mid .tm.hot{color:var(--bad);animation:pbHot .5s infinite alternate}
@keyframes pbHot{to{transform:scale(1.14)}}
.gm-petit-bac .pb-x{width:40px;height:40px;border-radius:12px;border:2px solid var(--line-2);background:#fff;color:var(--ink-2);display:grid;place-items:center;cursor:pointer;padding:0;transition:border-color .2s,color .2s}
.gm-petit-bac .pb-x:hover{border-color:var(--bad);color:var(--bad)}
.gm-petit-bac .pb-tb{height:4px;border-radius:2px;background:var(--sunk);overflow:hidden;margin-top:-4px}
.gm-petit-bac .pb-tb u{display:block;height:100%;width:0;background:var(--pc);transition:width .3s linear}
.gm-petit-bac .pb-main{position:relative;display:flex;flex-direction:column;gap:12px;min-width:0}
.gm-petit-bac .pb-setup,.gm-petit-bac .pb-res,.gm-petit-bac .pb-over{padding:16px 18px;display:flex;flex-direction:column;gap:10px;width:100%;max-width:720px;margin:0 auto}
.gm-petit-bac .pb-pl{display:flex;flex-wrap:wrap;gap:6px}
.gm-petit-bac .pb-pl .chip i,.gm-petit-bac .pb-mx .chip i{width:9px;height:9px;border-radius:50%}
.gm-petit-bac .pb-pl .chip.me{background:var(--accent-soft);color:var(--accent)}
.gm-petit-bac .pb-pl .chip small{font-weight:700;opacity:.7}
.gm-petit-bac .note{margin:0;font:700 12.5px/1.45 var(--sans);color:var(--ink-2)}
.gm-petit-bac .pb-cu textarea{width:100%;height:auto;min-height:104px;padding:10px 12px;resize:vertical;font:700 14px/1.4 var(--sans)}
.gm-petit-bac .pb-cu .lab{margin-bottom:6px}
.gm-petit-bac .pb-cu .note{margin-top:6px}
.gm-petit-bac .pb-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:4px}
.gm-petit-bac .pb-row .g-btn{flex:1 1 auto;min-width:120px}
.gm-petit-bac .pb-hint{font:800 12.5px/1.2 var(--sans);color:var(--muted)}
.gm-petit-bac .pb-mx{text-align:left;padding:0 4px}
.gm-petit-bac .pb-wheel{display:flex;flex-direction:column;align-items:center;gap:8px;padding:6px 0 14px}
.gm-petit-bac .pw-svg{width:min(78vw,340px,100%);height:auto;filter:drop-shadow(0 14px 18px rgba(31,29,43,.28))}
.gm-petit-bac .pw-svg .hub.pop{animation:pbHub .6s var(--spring);transform-origin:150px 150px}
@keyframes pbHub{from{transform:scale(.2)}}
.gm-petit-bac .pb-wt{margin:0;font:900 16px/1 var(--sans);color:var(--ink-2)}
.gm-petit-bac .dots:after{content:"";animation:pbDots 1.2s steps(4) infinite}
@keyframes pbDots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.gm-petit-bac .pb-prog{display:flex;flex-wrap:wrap;gap:6px}
.gm-petit-bac .pb-prog .pp{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border-radius:999px;background:#fff;border:1px solid var(--line);font:800 12px/1 var(--sans);max-width:100%}
.gm-petit-bac .pb-prog .pp.me{border-color:var(--pc)}
.gm-petit-bac .pb-prog .pp b{max-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-petit-bac .pb-prog .pp i{width:46px;height:6px;border-radius:3px;background:var(--sunk);overflow:hidden}
.gm-petit-bac .pb-prog .pp u{display:block;height:100%;transition:width .4s var(--ease)}
.gm-petit-bac .pb-prog .pp em{font-style:normal;color:var(--muted);font-variant-numeric:tabular-nums}
.gm-petit-bac .pb-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:10px}
.gm-petit-bac .pb-card{display:flex;flex-direction:column;gap:5px;padding:10px 12px 12px;border-radius:16px;background:#fff;border:2px solid var(--line);box-shadow:var(--sh-1);transition:border-color .2s,box-shadow .2s}
.gm-petit-bac .pb-card:focus-within{border-color:var(--pc);box-shadow:0 0 0 4px color-mix(in srgb,var(--pc) 18%,transparent),var(--sh-1)}
.gm-petit-bac .pb-card.has{border-color:color-mix(in srgb,var(--good) 55%,#fff)}
.gm-petit-bac .pb-card.bad{border-color:var(--bad);background:color-mix(in srgb,var(--bad) 6%,#fff)}
.gm-petit-bac .pb-card .cn{font:900 11.5px/1.2 var(--sans);letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.gm-petit-bac .pb-in{width:100%;height:44px;padding:0 12px;border-radius:12px;border:2px solid var(--line-2);background:var(--sunk);font:800 19px/1 var(--sans);color:var(--ink);outline:0;transition:background .2s,border-color .2s}
.gm-petit-bac .pb-in:focus{background:#fff;border-color:var(--pc)}
.gm-petit-bac .pb-in:read-only{opacity:.75}
.gm-petit-bac .pb-in::placeholder{color:var(--line-2);font-weight:900}
.gm-petit-bac .pb-foot{position:sticky;bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;padding:9px 12px;border-radius:20px;background:color-mix(in srgb,#fff 88%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid var(--line);box-shadow:var(--sh-2)}
.gm-petit-bac .pb-stop{min-width:210px;height:56px;padding:0 28px;border:0;border-radius:16px;cursor:pointer;font:900 24px/1 var(--sans);letter-spacing:.06em;color:#fff;background:linear-gradient(#f0484b,#d62839);box-shadow:0 6px 0 #9b1c2a,0 12px 20px -6px rgba(214,40,57,.6);transition:transform .12s,box-shadow .12s,filter .2s}
.gm-petit-bac .pb-stop:not(:disabled):hover{filter:brightness(1.07)}
.gm-petit-bac .pb-stop:not(:disabled):active{transform:translateY(4px);box-shadow:0 2px 0 #9b1c2a}
.gm-petit-bac .pb-stop:disabled{cursor:not-allowed;filter:grayscale(.85);opacity:.5;box-shadow:0 6px 0 #9aa}
.gm-petit-bac .pb-stop:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.gm-petit-bac .pb-ban{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:rgba(28,32,66,.55);border-radius:20px;color:#fff;text-align:center;animation:xpIn .2s}
.gm-petit-bac .pb-ban b{font:900 clamp(44px,12cqw,92px)/1 var(--sans);letter-spacing:.02em;text-shadow:0 6px 0 rgba(0,0,0,.25);animation:pbBan .5s var(--spring)}
.gm-petit-bac .pb-ban span{font:900 22px/1 var(--sans)}
@keyframes pbBan{from{transform:scale(.3) rotate(-8deg);opacity:0}}
.gm-petit-bac .pb-note{padding:11px 14px;display:flex;flex-direction:column;gap:3px}
.gm-petit-bac .pb-note b{font:900 15px/1.2 var(--sans)}
.gm-petit-bac .pb-note span{font:700 12.5px/1.4 var(--sans);color:var(--ink-2)}
.gm-petit-bac .pb-rcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:10px}
.gm-petit-bac .pb-rc{padding:10px 12px;border-radius:16px;background:#fff;border:1px solid var(--line);box-shadow:var(--sh-1);display:flex;flex-direction:column;gap:2px;min-width:0}
.gm-petit-bac .pb-rc h4{margin:0 0 4px;font:900 12px/1.2 var(--sans);letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.gm-petit-bac .pb-a{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;padding:6px 8px;border-radius:10px;border-left:4px solid var(--line-2);background:var(--sunk)}
.gm-petit-bac .pb-a.ok{border-left-color:var(--good);background:color-mix(in srgb,var(--good) 9%,#fff)}
.gm-petit-bac .pb-a.no{border-left-color:var(--bad);background:color-mix(in srgb,var(--bad) 7%,#fff)}
.gm-petit-bac .pb-a.no .tx b{text-decoration:line-through;opacity:.7}
.gm-petit-bac .pb-a.em{opacity:.65}
.gm-petit-bac .pb-a.me .who{color:var(--accent)}
.gm-petit-bac .pb-a .who{flex:0 0 70px;font:900 11.5px/1.1 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-petit-bac .pb-a .tx{flex:1 1 90px;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px}
.gm-petit-bac .pb-a .tx b{font:800 15px/1.2 var(--sans);word-break:break-word}
.gm-petit-bac .pb-a .tg{padding:3px 7px;border-radius:999px;font:800 10.5px/1 var(--sans);font-style:normal;white-space:nowrap;background:var(--sunk);color:var(--ink-2)}
.gm-petit-bac .pb-a .tg.s-ok{background:color-mix(in srgb,var(--good) 18%,#fff);color:#16784a}
.gm-petit-bac .pb-a .tg.s-bad{background:color-mix(in srgb,var(--bad) 14%,#fff);color:var(--bad)}
.gm-petit-bac .pb-a .tg.s-unk{background:#fff1d6;color:#a06400}
.gm-petit-bac .pb-a .vt{display:inline-flex;gap:4px}
.gm-petit-bac .vb{display:inline-flex;align-items:center;gap:3px;height:30px;min-width:46px;padding:0 8px;border-radius:9px;border:2px solid var(--line-2);background:#fff;color:var(--ink-2);cursor:pointer;font:800 11.5px/1 var(--sans);justify-content:center;transition:background .15s,border-color .15s,color .15s}
.gm-petit-bac .vb.y:hover,.gm-petit-bac .vb.y.on{border-color:var(--good);color:#16784a;background:color-mix(in srgb,var(--good) 14%,#fff)}
.gm-petit-bac .vb.n:hover,.gm-petit-bac .vb.n.on{border-color:var(--bad);color:var(--bad);background:color-mix(in srgb,var(--bad) 10%,#fff)}
.gm-petit-bac .vb small{font-size:11.5px;font-variant-numeric:tabular-nums}
.gm-petit-bac .pb-a .pt{flex:0 0 36px;text-align:right;font:900 14px/1 var(--sans);font-variant-numeric:tabular-nums;color:var(--muted)}
.gm-petit-bac .pb-a .pt.p10{color:#16784a}.gm-petit-bac .pb-a .pt.p5{color:#c47a00}
.gm-petit-bac .pb-rk{display:grid;grid-template-columns:minmax(70px,1.1fr) minmax(0,2fr) auto auto;align-items:center;gap:10px;padding:6px 4px}
.gm-petit-bac .pb-rk .n{font:800 14px/1.2 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-petit-bac .pb-rk.me .n{color:var(--accent);font-weight:900}
.gm-petit-bac .pb-rk i{height:10px;border-radius:5px;background:var(--sunk);overflow:hidden}
.gm-petit-bac .pb-rk u{display:block;height:100%;border-radius:5px;transition:width .9s var(--ease)}
.gm-petit-bac .pb-rk em{font:900 13px/1 var(--sans);font-style:normal;color:#16784a;min-width:34px;text-align:right}
.gm-petit-bac .pb-rk b{font:900 18px/1 var(--sans);min-width:38px;text-align:right;font-variant-numeric:tabular-nums}
.gm-petit-bac .pb-over{text-align:center;align-items:stretch}
.gm-petit-bac .pb-over .kick{align-self:center;padding:4px 12px;border-radius:999px;background:var(--accent-soft);font:900 12px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
.gm-petit-bac .pb-pod{display:flex;justify-content:center;align-items:flex-end;gap:12px;padding:10px 0 4px}
.gm-petit-bac .pd{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;flex:0 1 120px}
.gm-petit-bac .pd .av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;color:#fff;font:900 22px/1 var(--sans);box-shadow:var(--sh-2)}
.gm-petit-bac .pd b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:900 14px/1.2 var(--sans)}
.gm-petit-bac .pd.me b{color:var(--accent)}
.gm-petit-bac .pd em{font:800 12.5px/1 var(--sans);font-style:normal;color:var(--ink-2)}
.gm-petit-bac .pd i{width:100%;height:var(--h);border-radius:12px 12px 0 0;display:grid;place-items:center;font:900 26px/1 var(--sans);font-style:normal;color:#fff;background:linear-gradient(#b9b4d6,#8d86c9);transform-origin:bottom;animation:pbRise .9s var(--ease) both}
.gm-petit-bac .pd.r1 i{background:linear-gradient(#ffcf4a,#f0a800)}.gm-petit-bac .pd.r2 i{background:linear-gradient(#cfd5e2,#9aa3b8)}.gm-petit-bac .pd.r3 i{background:linear-gradient(#e4a671,#c0763a)}
@keyframes pbRise{from{transform:scaleY(.05)}}
.gm-petit-bac .pb-tw{overflow-x:auto;border-radius:12px;border:1px solid var(--line)}
.gm-petit-bac .pb-tbl{width:100%;border-collapse:collapse;font:800 13px/1.2 var(--sans);font-variant-numeric:tabular-nums}
.gm-petit-bac .pb-tbl th,.gm-petit-bac .pb-tbl td{padding:7px 10px;text-align:center;border-bottom:1px solid var(--line)}
.gm-petit-bac .pb-tbl th{background:var(--sunk);color:var(--muted);font-weight:900}
.gm-petit-bac .pb-tbl td:first-child,.gm-petit-bac .pb-tbl th:first-child{text-align:left;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-petit-bac .pb-tbl tr.me td{background:var(--accent-soft)}
.gm-petit-bac .pb-tbl tr:last-child td{border-bottom:0}
@media (max-width:520px){
.gm-petit-bac .pb-bar{grid-template-columns:auto minmax(0,1fr) auto auto;gap:8px}
.gm-petit-bac .pb-let{width:50px;height:50px;border-radius:14px}.gm-petit-bac .pb-let b{font-size:29px}
.gm-petit-bac .pb-mid .tm{font-size:22px;min-width:48px}
.gm-petit-bac .pb-setup,.gm-petit-bac .pb-res,.gm-petit-bac .pb-over{padding:12px}
.gm-petit-bac .pb-stop{min-width:0;flex:1 1 150px;font-size:21px}
.gm-petit-bac .pb-rk{grid-template-columns:minmax(60px,1fr) minmax(0,1fr) auto auto;gap:6px}
}
`;

  Ameplay.register({
    id: 'petit-bac',
    title: 'Petit Bac',
    category: 'Brain',
    tint: '#ff7a3d',
    blurb: 'Spin the letter wheel, fill every category before the clock runs out and call Stop. Unique answers score 10, shared ones 5. Français ou English.',
    help: 'Type answers · <kbd>Enter</kbd> next box then Stop · vote on answers in the review · solo vs the clock or bots · 2-12 online',
    width: 980,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="8"/><path d="M32 10v7M32 47v7M10 32h7M47 32h7M16.5 16.5l5 5M42.5 42.5l5 5M47.5 16.5l-5 5M21.5 42.5l-5 5"/></svg>',
    css: PB_CSS,
    mount: pbMount
  });
})();
