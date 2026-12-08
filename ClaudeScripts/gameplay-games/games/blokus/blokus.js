(() => {
  'use strict';
  const EASE = 'cubic-bezier(.22,.8,.2,1)';
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const BOTS = ['Ada', 'Bruno', 'Chen', 'Dara', 'Eli', 'Faye', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kai', 'Lena', 'Milo', 'Nora', 'Otis', 'Pia', 'Quin', 'Rhea', 'Sol', 'Tess'];
  const LEVELS = [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['hardest', 'Hardest']];
  const paused = () => { try { return !!Ameplay.debug.pause(); } catch (e) { return false; } };

  function sounds(api) {
    let ac = null;
    const ctx = () => {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
    };
    const tone = (f, d, type, v, f2, at) => {
      if (api.muted) return;
      const a = ctx();
      if (!a) return;
      try {
        const t = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .06, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .03);
      } catch (e) {}
    };
    let nb = null;
    const noise = (d, v, f, at) => {
      if (api.muted) return;
      const a = ctx();
      if (!a) return;
      try {
        if (!nb) { nb = a.createBuffer(1, a.sampleRate * .4 | 0, a.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
        const t = a.currentTime + (at || 0), s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
        s.buffer = nb; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 1.2;
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        s.connect(fl).connect(g).connect(a.destination); s.start(t); s.stop(t + d + .02);
      } catch (e) {}
    };
    return {
      tick: i => { tone(1500 + (i || 0) * 90, .045, 'square', .018); noise(.03, .07, 3000); },
      glass: i => { tone(880 + (i || 0) * 60, .16, 'sine', .05, 700); tone(1320 + (i || 0) * 90, .1, 'sine', .02); noise(.025, .08, 4200); },
      drop: () => { tone(170, .14, 'triangle', .12, 80); noise(.06, .1, 700); },
      wall: () => { tone(120, .2, 'triangle', .16, 55); noise(.09, .14, 500); },
      step: () => { tone(300, .07, 'triangle', .06, 220); noise(.02, .05, 1800); },
      pop: () => tone(740, .1, 'sine', .05, 520),
      bad: () => tone(190, .18, 'triangle', .07, 110),
      pass: () => tone(400, .16, 'sine', .04, 300),
      win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .28, 'sine', .07, 0, i * .1)); },
      lose: () => { [392, 330, 262].forEach((f, i) => tone(f, .3, 'triangle', .06, 0, i * .13)); }
    };
  }

  const segHtml = (k, vals, cur) => `<div class="seg" data-k="${k}" role="radiogroup">${vals.map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;

  const kitCss = p => `
${p}{gap:12px;padding:2px 0 6px}
${p} [hidden]{display:none!important}
${p} .gk-main{display:flex;gap:18px;justify-content:center;align-items:flex-start;width:100%}
${p} .gk-board{position:relative;flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:center;gap:10px}
${p} .gk-side{flex:0 0 232px;display:flex;flex-direction:column;gap:10px;min-width:0}
${p} .gk-chips{display:flex;flex-direction:column;gap:8px}
${p} .gk-chip{position:relative;display:flex;align-items:center;gap:10px;padding:8px 12px 8px 10px;border-radius:14px;background:var(--sunk);border:2px solid transparent;transition:border-color .25s,background .25s,box-shadow .25s,opacity .25s}
${p} .gk-chip.on{background:#fff;border-color:var(--c);box-shadow:0 8px 18px -12px var(--c)}
${p} .gk-chip.off{opacity:.5}
${p} .gk-chip .gk-dot{width:28px;height:28px;flex:none;border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.95) 0 9%,rgba(255,255,255,.2) 24%,transparent 42%),radial-gradient(circle at 50% 55%,var(--c),color-mix(in srgb,var(--c) 62%,#000) 100%);box-shadow:inset 0 -3px 5px rgba(0,0,0,.28),0 2px 5px rgba(0,0,0,.28)}
${p} .gk-chips.sq .gk-dot{border-radius:7px;background:linear-gradient(145deg,color-mix(in srgb,var(--c) 70%,#fff),var(--c) 55%,color-mix(in srgb,var(--c) 75%,#000));box-shadow:inset 0 0 0 2px rgba(255,255,255,.28),0 2px 5px rgba(0,0,0,.28)}
${p} .gk-chip div{min-width:0;flex:1}
${p} .gk-chip b{display:block;font-weight:900;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .gk-chip small{display:block;min-height:16px;font-size:12px;font-weight:800;color:var(--muted);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .gk-chip em{font-style:normal;color:var(--good)}
${p} .gk-chip .gk-bar2{height:4px;border-radius:3px;background:rgba(0,0,0,.08);margin-top:4px;overflow:hidden}
${p} .gk-chip .gk-bar2 i{display:block;height:100%;width:var(--w,0%);background:var(--c);border-radius:3px;transition:width .5s ${EASE}}
${p} .gk-dots{display:none;gap:3px}
${p} .gk-chip.think .gk-dots{display:flex}
${p} .gk-dots i{width:6px;height:6px;border-radius:50%;background:var(--accent);animation:gk-dot 1s infinite ease-in-out}
${p} .gk-dots i:nth-child(2){animation-delay:.15s}
${p} .gk-dots i:nth-child(3){animation-delay:.3s}
@keyframes gk-dot{0%,80%,100%{transform:scale(.5);opacity:.35}40%{transform:none;opacity:1}}
${p} .gk-st{min-height:22px;text-align:center;font-weight:900;font-size:14px;line-height:1.35;color:var(--ink-2)}
${p} .gk-st.turn{align-self:center;padding:5px 16px;border-radius:999px;background:var(--accent);color:#fff;box-shadow:0 6px 14px -8px rgba(108,92,231,.9)}
${p} .gk-st.good{color:var(--good)}
${p} .gk-st.bad{color:var(--bad)}
${p} .gk-st.warn{color:#e2711d}
${p} .gk-btns{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
${p} .gk-btns .g-btn{flex:1 1 auto;min-width:0;padding:0 12px}
${p} .gk-side .gk-btns .g-btn{flex:1 1 40%}
${p} .gk-net{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:800;color:var(--muted)}
${p} .gk-net i{width:8px;height:8px;border-radius:50%;background:var(--bad)}
${p} .gk-net.on i{background:var(--good);box-shadow:0 0 0 3px rgba(34,176,125,.2)}
${p} .gk-menu{position:absolute;inset:0;z-index:12;display:grid;place-items:safe center;overflow-y:auto;padding:14px;border-radius:inherit;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(9px);backdrop-filter:blur(9px);opacity:0;visibility:hidden;transition:opacity .3s,visibility 0s .3s}
${p} .gk-menu.show{opacity:1;visibility:visible;transition-delay:0s}
${p} .gk-card{width:100%;max-width:440px;text-align:center;transform:translateY(12px) scale(.96);transition:transform .5s var(--spring,${EASE})}
${p} .gk-menu.show .gk-card{transform:none}
${p} .gk-card .g-ov-title{font-size:clamp(28px,5vw,40px);margin-bottom:8px}
${p} .gk-card .g-ov-text{margin-bottom:14px;font-size:14px}
${p} .gk-opts{display:flex;flex-direction:column;gap:8px;margin:0 0 16px;align-items:stretch}
${p} .gk-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:6px 6px 6px 14px;border-radius:999px;background:var(--sunk)}
${p} .gk-opt>span{font-size:12.5px;font-weight:900;color:var(--ink-2);text-align:left}
${p} .gk-opt.tog{cursor:pointer}
${p} .gk-how{margin-top:14px;text-align:left;font-size:13px;line-height:1.55;color:var(--ink-2)}
${p} .gk-how summary{cursor:pointer;font-weight:900;text-align:center;color:var(--accent)}
${p} .gk-how ul{margin:8px 0 0;padding-left:18px}
${p} .gk-how li{margin:3px 0}
${p} .seg{display:inline-flex;padding:3px;gap:2px;border-radius:999px;background:rgba(31,29,43,.06);box-shadow:inset 0 1px 2px rgba(31,29,43,.08)}
${p} .seg button{border:0;background:none;padding:8px 12px;border-radius:999px;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,box-shadow .2s}
${p} .seg button:hover{color:var(--ink)}
${p} .seg button[aria-checked="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 10px -4px rgba(31,29,43,.3)}
${p} .gk-board canvas{cursor:pointer;touch-action:none}
@media (max-width:760px){
  ${p} .gk-main{flex-direction:column;align-items:center;gap:12px}
  ${p} .gk-side{flex:none;width:100%;max-width:520px}
  ${p} .gk-chips{flex-direction:row;flex-wrap:wrap}
  ${p} .gk-chip{flex:1 1 140px;min-width:0}
}
@media (pointer:coarse){${p} .seg button{min-height:40px}${p} .gk-btns .g-btn{height:42px}}
`;

  function mountKit(root, api, S) {
    const saved = api.load() || {};
    const opt = {};
    for (const o of S.opts) {
      const hit = o.vals.find(([v]) => String(v) === String(saved[o.key]));
      opt[o.key] = hit ? hit[0] : o.def;
    }
    if (coarse()) root.classList.add('touch');
    root.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    const main = h('div', 'gk-main'), board = h('div', 'gk-board'), side = h('div', 'gk-side');
    const chips = h('div', 'gk-chips' + (S.square ? ' sq' : ''));
    const net = h('div', 'gk-net', '<i></i><span></span>');
    net.hidden = true;
    const st = h('div', 'gk-st'), btns = h('div', 'gk-btns');
    st.setAttribute('role', 'status');
    side.append(chips, net, btns);
    main.append(board, side);
    const menu = h('div', 'gk-menu');
    main.dataset.i18n = st.dataset.i18n = menu.dataset.i18n = '';
    root.append(main, st, menu);
    const K = { root, api, opt, main, board, side, chips, st, btns, menu, S, onBtn: null, onStart: null };
    const optRow = o => {
      const vis = !o.when || o.when(opt);
      return `<div class="gk-opt" data-key="${o.key}"${vis ? '' : ' hidden'}><span>${o.label}</span>${segHtml(o.key, o.vals, opt[o.key])}</div>`;
    };
    K.renderMenu = () => {
      menu.innerHTML = `<div class="gk-card"><p class="g-ov-kicker">${S.kicker || 'Board game'}</p><h3 class="g-ov-title">${S.title}</h3><p class="g-ov-text">${S.blurb}</p><div class="gk-opts">${S.opts.map(optRow).join('')}</div><div class="g-ov-btns"><button type="button" class="g-btn" data-a="solo">Play vs bots</button><button type="button" class="g-btn ghost" data-a="online">Play online</button></div><details class="gk-how"><summary>How to play</summary>${S.rules}</details></div>`;
    };
    K.renderMenu();
    menu.addEventListener('click', e => {
      const sb = e.target.closest('.seg button');
      if (sb) {
        const k = sb.parentNode.dataset.k, o = S.opts.find(x => x.key === k), v = o.vals.find(([x]) => String(x) === sb.dataset.v)[0];
        opt[k] = v; api.save({ ...opt }); api.sfx('tick');
        sb.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === sb)));
        S.opts.forEach(x => { const r = menu.querySelector(`.gk-opt[data-key="${x.key}"]`); if (r) r.hidden = !!x.when && !x.when(opt); });
        if (S.onOpt) S.onOpt(k, v);
        return;
      }
      const b = e.target.closest('[data-a]');
      if (!b) return;
      api.sfx('tap');
      if (b.dataset.a === 'solo') K.onStart('solo');
      else if (b.dataset.a === 'online') K.onStart('online');
    });
    K.showMenu = on => { menu.classList.toggle('show', on); if (on) K.renderMenu(); };
    btns.addEventListener('click', e => {
      const b = e.target.closest('button[data-b]');
      if (b && !b.disabled && K.onBtn) { api.sfx('tap'); K.onBtn(b.dataset.b); }
    });
    K.setBtns = list => {
      btns.innerHTML = list.filter(Boolean).map(([id, t, cls, dis]) => `<button type="button" class="g-btn${cls ? ' ' + cls : ' ghost'} sm" data-b="${id}"${dis ? ' disabled' : ''}>${t}</button>`).join('');
    };
    K.setChips = list => {
      chips.innerHTML = list.map(c => `<div class="gk-chip${c.on ? ' on' : ''}${c.think ? ' think' : ''}${c.off ? ' off' : ''}" style="--c:${c.color}"><i class="gk-dot"></i><div><b>${esc(c.name)}</b><small>${c.info || ''}</small>${c.bar != null ? `<div class="gk-bar2" style="--w:${Math.round(c.bar * 100)}%"><i></i></div>` : ''}</div><span class="gk-dots"><i></i><i></i><i></i></span></div>`).join('');
    };
    K.status = (t, cls) => { st.textContent = t; st.className = 'gk-st' + (cls ? ' ' + cls : ''); };
    K.netText = t => { net.hidden = t == null; if (t != null) { net.classList.toggle('on', !!t[0]); net.lastChild.textContent = t[1]; } };
    return K;
  }

  function makeTable(api, G, H, O) {
    const T = { mode: 'idle', setup: null, state: null, log: [], seats: [], me: -1, over: false, job: null, tok: 0, hooked: false, pending: false, lastBot: false };
    const hubSeats = () => T.seats.map(s => ({ bot: s.kind === 'bot', name: s.name, pid: s.pid || null, level: s.level }));
    const syncMsg = () => ({ t: 'sync', setup: T.setup, seats: hubSeats(), log: T.log });
    const cur = () => G.cur(T.state);
    T.cur = cur;
    T.seat = () => T.seats[cur()];
    T.mine = () => !!T.state && !T.over && !T.pending && T.mode !== 'idle' && T.mode !== 'lobby' && T.seats[cur()] && T.seats[cur()].kind === 'me';
    function begin(mode, setup, seats, log) {
      api.hideOverlay();
      T.tok++; T.mode = mode; T.setup = setup; T.seats = seats; T.job = null; T.over = false; T.log = []; T.pending = false; T.lastBot = false;
      T.state = G.init(setup);
      T.me = seats.findIndex(s => s.kind === 'me');
      for (const m of log || []) { if (!G.legal(T.state, m)) break; G.apply(T.state, m); T.log.push(m); }
      T.over = T.state.over;
      H.begin(T);
      if (T.over) H.over(T);
    }
    T.solo = cfg => {
      const setup = G.setup(cfg), names = shuffle(BOTS.slice());
      const seats = Array.from({ length: setup.n }, (_, i) => i === 0 ? { kind: 'me', name: 'You' } : { kind: 'bot', name: names.pop(), level: cfg.level });
      begin('solo', setup, seats);
    };
    function hostFrom(r) {
      const cfg = O.cfg(), humans = r.players.map(p => ({ pid: p.id, name: p.name }));
      const n = G.seatCount(humans.length, r.size, r.bots), setup = G.setup({ ...cfg, n }), names = shuffle(BOTS.slice());
      const list = shuffle([...humans.slice(0, setup.n), ...Array.from({ length: Math.max(0, setup.n - humans.length) }, () => ({ bot: true, name: names.pop() }))]);
      const seats = list.map(x => x.bot ? { kind: 'bot', name: x.name, level: cfg.level } : x.pid === api.net.id ? { kind: 'me', name: x.name, pid: x.pid } : { kind: 'peer', name: x.name, pid: x.pid });
      begin('host', setup, seats);
      api.net.send(syncMsg());
    }
    T.again = () => {
      if (T.mode === 'solo') return T.solo(O.cfg());
      if (T.mode !== 'host') return;
      const live = new Set((api.net.players || []).filter(p => !p.away).map(p => p.id));
      const humans = T.seats.filter(s => s.kind === 'me' || (s.kind === 'peer' && live.has(s.pid))).map(s => ({ id: s.pid || api.net.id, name: s.name }));
      hostFrom({ players: humans, size: T.seats.length, bots: true });
    };
    T.play = (seat, m) => {
      if (!T.state || T.over || cur() !== seat || !G.legal(T.state, m)) return false;
      const info = G.apply(T.state, m);
      T.log.push(m); T.pending = false;
      T.lastBot = T.seats[seat].kind === 'bot';
      if (T.mode === 'host') api.net.send({ t: 'mv', n: T.log.length - 1, m });
      H.moved(seat, m, info, T);
      if (T.state.over) { T.over = true; H.over(T); }
      return true;
    };
    T.submit = m => {
      if (!T.mine() || H.busy()) return false;
      if (T.mode === 'guest') {
        if (!G.legal(T.state, m)) return false;
        T.pending = true; api.net.send({ t: 'mv', m }); H.pending && H.pending(T);
        return true;
      }
      return T.play(cur(), m);
    };
    T.tick = () => {
      if (!T.state || T.over || T.mode === 'guest' || T.mode === 'idle' || T.mode === 'lobby' || H.busy()) return;
      const s = cur(), seat = T.seats[s];
      if (!seat || seat.kind !== 'bot') { T.job = null; return; }
      if (paused()) return;
      const now = performance.now();
      if (!T.job) T.job = { gen: G.think(G.clone(T.state), seat.level), at: now + (T.lastBot ? 140 : 420) + Math.random() * 260, n: T.log.length };
      const j = T.job;
      if (now < j.at) return;
      const t0 = performance.now();
      let r;
      do { r = j.gen.next(); } while (!r.done && performance.now() - t0 < 7);
      if (!r.done) return;
      T.job = null;
      let m = r.value;
      if (!m || !G.legal(T.state, m)) m = G.anyMove(T.state);
      if (m) T.play(s, m);
    };
    T.thinking = () => !!(T.state && !T.over && T.mode !== 'guest' && T.seat() && T.seat().kind === 'bot');
    T.leave = () => { T.tok++; T.mode = 'idle'; T.state = null; T.job = null; try { api.net.close(); } catch (e) {} };
    T.online = async () => {
      hook();
      T.tok++;
      const tok = T.tok;
      T.mode = 'lobby'; T.state = null; T.job = null; T.pending = false; api.hideOverlay();
      H.lobby();
      const r = await api.net.room(O.room);
      if (!api.alive || tok !== T.tok) return;
      if (!r) { T.mode = 'idle'; return H.menu(); }
      if (r.role === 'host') hostFrom(r);
      else { T.mode = 'guest'; H.wait(); }
    };
    const seatOf = pid => T.seats.findIndex(s => s.pid === pid && s.kind !== 'bot');
    function onData(d, from) {
      if (!d || !api.alive) return;
      if (api.net.role === 'host') {
        if (T.mode !== 'host') return;
        if (d.t === 'mv') {
          const s = seatOf(from);
          if (s < 0 || !T.state || !T.play(s, d.m)) api.net.sendTo(from, syncMsg());
        } else if (d.t === 'sync?') api.net.sendTo(from, syncMsg());
        else if (d.t === 'rq') H.request && H.request(from);
        return;
      }
      if (d.t === 'sync' && d.setup && Array.isArray(d.seats)) {
        const seats = d.seats.map(s => s.bot ? { kind: 'bot', name: s.name, level: s.level } : s.pid === api.net.id ? { kind: 'me', name: s.name, pid: s.pid } : { kind: 'peer', name: s.name, pid: s.pid });
        begin('guest', d.setup, seats, d.log);
      } else if (d.t === 'mv' && T.state && T.mode === 'guest') {
        if (d.n === T.log.length) {
          const seat = cur();
          if (!G.legal(T.state, d.m)) { api.net.send({ t: 'sync?' }); return; }
          const info = G.apply(T.state, d.m);
          T.log.push(d.m); T.pending = false;
          H.moved(seat, d.m, info, T);
          if (T.state.over) { T.over = true; H.over(T); }
        } else if (d.n > T.log.length) api.net.send({ t: 'sync?' });
      } else if (d.t === 'seats' && Array.isArray(d.seats) && T.mode === 'guest') {
        d.seats.forEach((s, i) => { const o = T.seats[i]; if (o && o.kind !== 'me') { o.kind = s.bot ? 'bot' : 'peer'; o.name = s.name; o.pid = s.pid; o.level = s.level; } });
        H.seats(T);
      }
    }
    function hook() {
      if (T.hooked) return;
      T.hooked = true;
      api.net.on('data', onData);
      api.net.on('leave', p => {
        if (T.mode !== 'host' || !p) return;
        const s = seatOf(p.id);
        if (s < 0) return;
        const o = T.seats[s];
        api.toast(o.name + ' left. A bot takes the seat.');
        o.kind = 'bot'; o.pid = null; o.level = O.cfg().level; o.name = o.name + ' (bot)';
        api.net.send({ t: 'seats', seats: hubSeats() });
        T.job = null;
        H.seats(T);
      });
      api.net.on('rejoin', p => { if (T.mode === 'host' && p && T.state) api.net.sendTo(p.id, syncMsg()); });
      api.net.on('lobby', () => { if (T.mode === 'guest' || T.mode === 'lobby') T.online(); });
      api.net.on('close', reason => {
        if (T.mode !== 'guest' && T.mode !== 'lobby') return;
        const was = T.mode;
        T.tok++; T.mode = 'idle'; T.state = null; T.job = null;
        if (was === 'lobby' && !reason) return;
        H.closed(reason);
      });
      api.interval(() => { if (T.mode === 'host' || T.mode === 'guest') H.net(T); }, 1000);
    }
    return T;
  }
  const BKE = (() => {
    const SHAPES = [
      ['Mono', [[0, 0]]],
      ['Domino', [[0, 0], [0, 1]]],
      ['I3', [[0, 0], [0, 1], [0, 2]]],
      ['L3', [[0, 0], [1, 0], [1, 1]]],
      ['I4', [[0, 0], [0, 1], [0, 2], [0, 3]]],
      ['O4', [[0, 0], [0, 1], [1, 0], [1, 1]]],
      ['T4', [[0, 0], [0, 1], [0, 2], [1, 1]]],
      ['L4', [[0, 0], [1, 0], [2, 0], [2, 1]]],
      ['Z4', [[0, 0], [0, 1], [1, 1], [1, 2]]],
      ['F', [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]]],
      ['I5', [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]],
      ['L5', [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]]],
      ['N', [[0, 1], [1, 1], [2, 0], [2, 1], [3, 0]]],
      ['P', [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]]],
      ['T5', [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]]],
      ['U', [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]]],
      ['V', [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]]],
      ['W', [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]]],
      ['X', [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]]],
      ['Y', [[0, 1], [1, 0], [1, 1], [2, 1], [3, 1]]],
      ['Z5', [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]]]
    ];
    const norm = cells => {
      const mr = Math.min(...cells.map(c => c[0])), mc = Math.min(...cells.map(c => c[1]));
      return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    };
    const rot = cells => norm(cells.map(([r, c]) => [c, -r]));
    const flip = cells => norm(cells.map(([r, c]) => [r, -c]));
    const key = cells => cells.map(c => c.join(',')).join(';');
    const ORI = SHAPES.map(([, cells]) => {
      const seen = new Set(), out = [];
      let cur = norm(cells);
      for (let f = 0; f < 2; f++) {
        for (let r = 0; r < 4; r++) {
          const k = key(cur);
          if (!seen.has(k)) { seen.add(k); out.push(cur); }
          cur = rot(cur);
        }
        cur = flip(cur);
      }
      return out;
    });
    const SIZE = SHAPES.map(s => s[1].length);
    const TOTAL = SIZE.reduce((a, b) => a + b, 0);
    const oriIndex = (p, cells) => { const k = key(norm(cells)); return ORI[p].findIndex(o => key(o) === k); };

    function setup(o) {
      const n = Math.max(2, Math.min(4, +o.n || 2));
      const duo = n === 2 && o.duo === true;
      return { n, duo };
    }
    function init(s) {
      const duo = s.duo, N = duo ? 14 : 20, nc = duo ? 2 : 4, sh = !duo && s.n === 3 ? 3 : -1;
      const own = duo ? [0, 1] : s.n === 2 ? [0, 1, 0, 1] : sh >= 0 ? [0, 1, 2, -1] : [0, 1, 2, 3];
      const start = duo ? [[4, 4], [9, 9]] : [[0, 0], [0, N - 1], [N - 1, N - 1], [N - 1, 0]].slice(0, nc);
      return {
        n: s.n, duo, N, nc, own, start, sh, nn: 0,
        board: new Int8Array(N * N),
        used: Array.from({ length: nc }, () => new Uint8Array(21)),
        left: Array(nc).fill(TOTAL), last: Array(nc).fill(-1), first: Array(nc).fill(true), out: Array(nc).fill(false),
        turn: 0, over: false, count: 0, lastCells: []
      };
    }
    function clone(st) {
      return { ...st, board: st.board.slice(), used: st.used.map(u => u.slice()), left: st.left.slice(), last: st.last.slice(), first: st.first.slice(), out: st.out.slice(), lastCells: st.lastCells.slice() };
    }
    const owner = (st, ci) => ci === st.sh ? st.nn % st.n : st.own[ci];
    const cur = st => owner(st, st.turn);
    function cellsOf(m, N) {
      return ORI[m.p][m.o].map(([r, c]) => [r + m.r, c + m.c]);
    }
    function why(st, ci, cells) {
      const N = st.N, b = st.board, v = ci + 1;
      for (const [r, c] of cells) if (r < 0 || c < 0 || r >= N || c >= N) return 'out';
      for (const [r, c] of cells) if (b[r * N + c]) return 'taken';
      let corner = false;
      for (const [r, c] of cells) {
        if ((r > 0 && b[(r - 1) * N + c] === v) || (r < N - 1 && b[(r + 1) * N + c] === v) || (c > 0 && b[r * N + c - 1] === v) || (c < N - 1 && b[r * N + c + 1] === v)) return 'edge';
        if (!corner) {
          if (st.first[ci]) { if (r === st.start[ci][0] && c === st.start[ci][1]) corner = true; }
          else if ((r > 0 && c > 0 && b[(r - 1) * N + c - 1] === v) || (r > 0 && c < N - 1 && b[(r - 1) * N + c + 1] === v) || (r < N - 1 && c > 0 && b[(r + 1) * N + c - 1] === v) || (r < N - 1 && c < N - 1 && b[(r + 1) * N + c + 1] === v)) corner = true;
        }
      }
      return corner ? '' : (st.first[ci] ? 'start' : 'corner');
    }
    const ok = (st, ci, cells) => why(st, ci, cells) === '';
    function anchors(st, ci) {
      const N = st.N, b = st.board, v = ci + 1, out = [];
      if (st.first[ci]) {
        const [r, c] = st.start[ci];
        if (!b[r * N + c]) out.push(r * N + c);
        return out;
      }
      const seen = new Uint8Array(N * N);
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        if (b[r * N + c] !== v) continue;
        for (let k = 0; k < 4; k++) {
          const rr = r + (k & 1 ? 1 : -1), cc = c + (k & 2 ? 1 : -1);
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
          const i = rr * N + cc;
          if (seen[i] || b[i]) continue;
          seen[i] = 1;
          if ((rr > 0 && b[i - N] === v) || (rr < N - 1 && b[i + N] === v) || (cc > 0 && b[i - 1] === v) || (cc < N - 1 && b[i + 1] === v)) continue;
          out.push(i);
        }
      }
      return out;
    }
    function gen(st, ci, first) {
      const N = st.N, an = anchors(st, ci), out = [], seen = new Set(), used = st.used[ci];
      for (const a of an) {
        const ar = (a / N) | 0, ac = a % N;
        for (let p = 20; p >= 0; p--) {
          if (used[p]) continue;
          const oris = ORI[p];
          for (let o = 0; o < oris.length; o++) {
            const cells = oris[o];
            for (let k = 0; k < cells.length; k++) {
              const r0 = ar - cells[k][0], c0 = ac - cells[k][1];
              const id = ((p * 8 + o) * N + r0) * N + c0;
              if (seen.has(id)) continue;
              seen.add(id);
              const abs = cells.map(([r, c]) => [r + r0, c + c0]);
              if (ok(st, ci, abs)) { out.push({ p, o, r: r0, c: c0 }); if (first) return out; }
            }
          }
        }
      }
      return out;
    }
    const hasMove = (st, ci) => st.left[ci] > 0 && gen(st, ci, true).length > 0;
    function legal(st, m) {
      if (st.over || !m || !(m.p >= 0 && m.p < 21) || st.used[st.turn][m.p] || !ORI[m.p][m.o]) return false;
      if (!Number.isInteger(m.r) || !Number.isInteger(m.c)) return false;
      return ok(st, st.turn, cellsOf(m));
    }
    function advance(st) {
      const passes = [];
      if (st.sh >= 0) {
        let live = false;
        for (let ci = 0; ci < st.nc; ci++) {
          if (ci === st.sh || st.out[ci]) continue;
          if (hasMove(st, ci)) live = true; else { st.out[ci] = true; passes.push(ci); }
        }
        if (!live) { st.over = true; return passes; }
      }
      for (let k = 1; k <= st.nc; k++) {
        const ci = (st.turn + k) % st.nc;
        if (st.out[ci]) continue;
        if (hasMove(st, ci)) { st.turn = ci; return passes; }
        st.out[ci] = true; passes.push(ci);
      }
      st.over = true;
      return passes;
    }
    function place(st, ci, m) {
      const cells = cellsOf(m), N = st.N;
      for (const [r, c] of cells) st.board[r * N + c] = ci + 1;
      st.used[ci][m.p] = 1; st.left[ci] -= SIZE[m.p]; st.last[ci] = m.p; st.first[ci] = false;
      return cells;
    }
    function apply(st, m) {
      const ci = st.turn;
      st.lastCells = place(st, ci, m);
      st.count++;
      const seat = owner(st, ci);
      if (ci === st.sh) st.nn++;
      return { ci, seat, passes: advance(st) };
    }
    function score(st, ci) {
      return st.left[ci] === 0 ? 15 + (st.last[ci] === 0 ? 5 : 0) : -st.left[ci];
    }
    function seatScores(st) {
      const sc = Array(st.n).fill(0), left = Array(st.n).fill(0), pcs = Array(st.n).fill(0);
      for (let ci = 0; ci < st.nc; ci++) { if (ci === st.sh) continue; const s = st.own[ci]; sc[s] += score(st, ci); left[s] += st.left[ci]; pcs[s] += st.used[ci].reduce((a, b) => a + b, 0); }
      return { score: sc, left, pcs };
    }
    function ranking(st) {
      const r = seatScores(st);
      return [...Array(st.n).keys()].sort((a, b) => r.score[b] - r.score[a] || r.left[a] - r.left[b]);
    }

    function ctxOf(st, ci) {
      const seat = owner(st, ci);
      const N = st.N, mask = [], n2 = N * N;
      for (let o = 0; o < st.nc; o++) { const m = new Uint8Array(n2); if (!st.out[o]) for (const i of anchors(st, o)) m[i] = 1; mask.push(m); }
      const adj = new Uint8Array(n2), v = ci + 1, b = st.board;
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        if (b[r * N + c] !== v) continue;
        if (r > 0) adj[(r - 1) * N + c] = 1;
        if (r < N - 1) adj[(r + 1) * N + c] = 1;
        if (c > 0) adj[r * N + c - 1] = 1;
        if (c < N - 1) adj[r * N + c + 1] = 1;
      }
      const placed = TOTAL * st.nc - st.left.reduce((a, x) => a + x, 0);
      return { mask, adj, placed, foes: [...Array(st.nc).keys()].filter(o => o !== st.sh && o !== ci && st.own[o] !== seat) };
    }
    const HW = { size: 3, corner: 1.7, lost: .7, cover: 1.5, centre: .45 };
    function feat(st, ci, m, cx) {
      const N = st.N, b = st.board, cells = cellsOf(m), own = cx.mask[ci], sz = cells.length;
      const inP = new Set(cells.map(([r, c]) => r * N + c));
      let cover = 0, nw = 0, lost = 0, sr = 0, sc = 0;
      const seen = new Set();
      for (const [r, c] of cells) {
        const i = r * N + c;
        sr += r; sc += c;
        for (const o of cx.foes) if (cx.mask[o][i]) cover++;
        if (own[i]) lost++;
        const nbs = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
        for (const [rr, cc] of nbs) {
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
          const j = rr * N + cc;
          if (own[j] && !inP.has(j) && !seen.has(j)) { seen.add(j); lost++; }
        }
        for (let k = 0; k < 4; k++) {
          const rr = r + (k & 1 ? 1 : -1), cc = c + (k & 2 ? 1 : -1);
          if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
          const j = rr * N + cc;
          if (b[j] || inP.has(j) || own[j] || cx.adj[j] || seen.has(j)) continue;
          if ((rr > 0 && inP.has(j - N)) || (rr < N - 1 && inP.has(j + N)) || (cc > 0 && inP.has(j - 1)) || (cc < N - 1 && inP.has(j + 1))) continue;
          seen.add(j); nw++;
        }
      }
      const mid = (N - 1) / 2, dist = Math.hypot(sr / sz - mid, sc / sz - mid) / mid;
      const phase = Math.max(0, 1 - cx.placed / 70);
      return HW.size * sz + HW.corner * nw - HW.lost * lost + HW.cover * cover - HW.centre * 10 * dist * phase * (sz > 1 ? 1 : 0);
    }
    const BK_NEXT = .45, BK_MOB = .8;
    function* think(st, level) {
      const ci = st.turn, moves = gen(st, ci);
      if (!moves.length) return null;
      if (level === 'easy') {
        const w = moves.map(m => Math.pow(SIZE[m.p], 1.5) * (.4 + Math.random()));
        let bi = 0;
        for (let i = 1; i < w.length; i++) if (w[i] > w[bi]) bi = i;
        return moves[bi];
      }
      const hardest = level === 'hardest';
      if (hardest) level = 'hard';
      const cx = ctxOf(st, ci);
      const sc = [];
      for (let i = 0; i < moves.length; i++) {
        sc.push([feat(st, ci, moves[i], cx) + (Math.random() - .5) * (level === 'hard' ? .2 : 1.4), moves[i]]);
        if ((i & 63) === 63) yield;
      }
      sc.sort((a, b) => b[0] - a[0]);
      if (level !== 'hard' || sc.length < 2) return sc[0][1];
      const K = Math.min(hardest ? 8 : 5, sc.length);
      let best = sc[0][1], bv = -Infinity;
      for (let k = 0; k < K; k++) {
        const m = sc[k][1], t = clone(st);
        place(t, ci, m);
        let worst = 0;
        for (const o of cx.foes.slice(0, 3)) {
          if (t.out[o] || t.left[o] === 0) continue;
          const om = gen(t, o);
          if (!om.length) continue;
          const ocx = ctxOf(t, o);
          let mxv = -Infinity, mxm = null;
          for (const mm of om) { const v = feat(t, o, mm, ocx); if (v > mxv) { mxv = v; mxm = mm; } }
          worst += mxv;
          if (hardest && mxm) place(t, o, mxm);
          yield;
        }
        let v = sc[k][0] - .3 * worst / Math.max(1, cx.foes.length);
        if (hardest) {
          const nx = gen(t, ci), ncx = nx.length ? ctxOf(t, ci) : null;
          let mine = -HW.size * 2;
          for (const mm of nx) { const f = feat(t, ci, mm, ncx); if (f > mine) mine = f; }
          v += BK_NEXT * mine + BK_MOB * Math.log(1 + nx.length);
          yield;
        }
        if (v > bv) { bv = v; best = m; }
      }
      return best;
    }
    return { SHAPES, ORI, SIZE, TOTAL, norm, rot, flip, oriIndex, setup, init, clone, cur, owner, cellsOf, why, ok, anchors, gen, hasMove, legal, apply, place, score, seatScores, ranking, think, HW };
  })();
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mixc = (hex, to, t) => { const a = rgb(hex); return `rgb(${a.map(v => Math.round(v + (to - v) * t)).join(',')})`; };

  const BCOL = [['Blue', '#2b6fe0'], ['Yellow', '#f3c316'], ['Red', '#e0302e'], ['Green', '#25a85a']];
  const DCOL = [['Violet', '#7a45d4'], ['Orange', '#f08a1c']];
  const BK_RULES = `<ul>
<li>Each colour has the same 21 pieces (every shape made of 1 to 5 squares). Place them on the board one by one.</li>
<li>Your first piece must cover your corner square (marked on the board). Every later piece must touch one of your own pieces at a corner, and never along an edge. Touching other colours is fine.</li>
<li>Rotate (<kbd>R</kbd>, right-click or wheel) and flip (<kbd>F</kbd>) the piece, then click the board, or drag it from the tray. On a phone drag it on, adjust it and press the check mark.</li>
<li>If you cannot place anything you pass, and the game ends when nobody can move.</li>
<li>Score: -1 for every square you did not place. Placing all 21 pieces gives +15, and +20 if the last piece was the single square.</li>
<li>2 players control two colours each (or choose the 14x14 Duo board with one colour each). In a 3-player game the fourth colour is shared: it takes a turn after every round, placed by each player in rotation, and it scores nothing.</li>
</ul>`;
  const BK_WHY = {
    out: 'The piece sticks out of the board',
    taken: 'Those squares are taken',
    edge: 'You cannot touch your own pieces edge to edge',
    corner: 'It must touch one of your pieces at a corner',
    start: 'Your first piece must cover your corner square'
  };

  Ameplay.register({
    id: 'blokus',
    title: 'Blokus',
    category: 'Board',
    tint: '#2b6fe0',
    blurb: 'Fit all 21 polyominoes on the board, touching your own pieces only at the corners. 2 to 4 players, bots or online.',
    help: 'Pick a piece, <kbd>R</kbd> rotate · <kbd>F</kbd> flip · click the board to place · drag from the tray · arrows + <kbd>Enter</kbd> on the keyboard',
    better: 'high',
    format: v => v + (v === 1 ? ' win' : ' wins'),
    width: 980,
    engine: { BKE },
    icon: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M8 8h12v12H8z" opacity=".95"/><path d="M20 20h12v12H20z" opacity=".6"/><path d="M32 8h12v12H32zM44 20h12v12H44z" opacity=".35"/><path d="M8 36h24v12H8zM8 48h12v12H8z" opacity=".8"/><path d="M40 40h16v16H40z" opacity=".5"/></svg>',
    css: kitCss('.gm-blokus') + `
.gm-blokus .gk-side{flex-basis:320px}
.gm-blokus .gk-board canvas{border-radius:18px;background:transparent}
.gm-blokus .bk-tray{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:16px;background:var(--sunk)}
.gm-blokus .bk-th{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.gm-blokus .bk-th b{color:var(--ink);letter-spacing:0;text-transform:none;font-size:13px}
.gm-blokus .bk-ctl{display:flex;gap:6px}
.gm-blokus .bk-ctl button{width:36px;height:34px;border-radius:10px;border:0;background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(31,29,43,.12),0 4px 10px -6px rgba(31,29,43,.4);cursor:pointer;display:grid;place-items:center;transition:transform .15s,box-shadow .2s}
.gm-blokus .bk-ctl button:hover{transform:translateY(-1px)}
.gm-blokus .bk-ctl button:active{transform:scale(.93)}
.gm-blokus .bk-ctl button:disabled{opacity:.35;pointer-events:none}
.gm-blokus .bk-ctl svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gm-blokus .bk-ctl .ok{background:var(--good);color:#fff;width:auto;padding:0 12px;font:900 13px var(--sans);gap:4px;display:inline-flex;align-items:center}
.gm-blokus .bk-ctl [hidden]{display:none}
.gm-blokus .bk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:5px}
.gm-blokus .bk-p{position:relative;aspect-ratio:1;border:2px solid transparent;border-radius:11px;background:#fff;padding:3px;cursor:grab;touch-action:none;transition:transform .15s,border-color .2s,box-shadow .2s,opacity .2s}
.gm-blokus .bk-p svg{display:block;width:100%;height:100%;pointer-events:none}
.gm-blokus .bk-p:hover{transform:translateY(-2px)}
.gm-blokus .bk-p.sel{border-color:var(--c);box-shadow:0 8px 16px -10px var(--c)}
.gm-blokus .bk-p.used{opacity:.22;pointer-events:none;filter:grayscale(.6)}
.gm-blokus .bk-p.dis{cursor:default;pointer-events:none}
.gm-blokus .bk-p.drag{opacity:.4}
.gm-blokus .bk-float{position:fixed;z-index:60;left:0;top:0;pointer-events:none;opacity:.9;filter:drop-shadow(0 10px 8px rgba(0,0,0,.3))}
.gm-blokus .bk-float svg{display:block;overflow:visible}
@media (max-width:760px){.gm-blokus .bk-grid{grid-template-columns:repeat(auto-fill,minmax(44px,1fr))}.gm-blokus .gk-side{flex-basis:auto}.gm-blokus .bk-tray{order:-1}}
`,
    mount(root, api) {
      const W = 640, HT = 640, PADD = 16;
      const snd = sounds(api);
      const K = mountKit(root, api, {
        title: 'Blokus', kicker: 'Board game', rules: BK_RULES, square: true,
        blurb: 'Grow your colour across the board, corner to corner, and leave your rivals no room.',
        opts: [
          { key: 'n', label: 'Players vs bots', vals: [[2, '2'], [3, '3'], [4, '4']], def: 4 },
          { key: 'duo', label: 'Board (2 players)', vals: [['classic', '20x20'], ['duo', 'Duo 14x14']], def: 'classic', when: o => +o.n === 2 },
          { key: 'level', label: 'Bot level', vals: LEVELS, def: 'normal' },
          { key: 'hints', label: 'Corner hints', vals: [['on', 'On'], ['off', 'Off']], def: 'on' }
        ]
      });
      const cv = api.canvas(W, HT, K.board), ctx = cv.ctx, cvs = cv.canvas;
      const tray = h('div', 'bk-tray');
      tray.innerHTML = '<div class="bk-th"><span>Your pieces <b></b></span><div class="bk-ctl"><button type="button" data-c="rot" aria-label="Rotate" title="Rotate (R)"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg></button><button type="button" data-c="flip" aria-label="Flip" title="Flip (F)"><svg viewBox="0 0 24 24"><path d="M12 3v18"/><path d="M8 7L3 12l5 5z"/><path d="M16 7l5 5-5 5z"/></svg></button><button type="button" data-c="ok" class="ok" hidden><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Place</button></div></div><div class="bk-grid"></div>';
      K.side.insertBefore(tray, K.chips.nextSibling);
      const grid = tray.querySelector('.bk-grid'), trayName = tray.querySelector('.bk-th b'), btnOk = tray.querySelector('[data-c="ok"]');
      const G = {
        setup: BKE.setup, init: BKE.init, clone: BKE.clone, legal: BKE.legal, apply: BKE.apply, think: BKE.think,
        cur: BKE.cur,
        anyMove: st => BKE.gen(st, st.turn, true)[0] || null,
        seatCount: (hum, size, bots) => clamp(bots ? Math.max(size, hum) : hum, 2, 4)
      };
      const cfg = () => ({ n: K.opt.n, duo: K.opt.duo === 'duo' && +K.opt.n === 2, level: K.opt.level });
      let S = BKE.init(BKE.setup({ n: 4 })), T = null, me = 0, dirty = true, cell = 30, ox = 0, oy = 0, bgc = null;
      let pcs = null, pic = -1, oriCells = null, hv = null, stage = null, kb = null, dnd = null, flt = null, anim = null, streak = 0, shown = false, anchorsC = null, wrong = 0;
      const pal = () => S.duo ? DCOL : BCOL;
      const col = ci => pal()[ci][1];
      const pivot = cells => {
        let sr = 0, sc = 0;
        for (const [r, c] of cells) { sr += r; sc += c; }
        sr /= cells.length; sc /= cells.length;
        let b = cells[0], bd = 1e9;
        for (const x of cells) { const d = (x[0] - sr) ** 2 + (x[1] - sc) ** 2; if (d < bd) { bd = d; b = x; } }
        return b;
      };
      function geom() {
        cell = Math.floor((W - PADD * 2) / S.N);
        ox = Math.round((W - cell * S.N) / 2); oy = Math.round((HT - cell * S.N) / 2);
        const k = 2, c = document.createElement('canvas');
        c.width = W * k; c.height = HT * k;
        const g = c.getContext('2d');
        g.scale(k, k);
        g.shadowColor = 'rgba(15,18,40,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
        rr(g, ox - 12, oy - 12, cell * S.N + 24, cell * S.N + 24, 18); g.fillStyle = '#252a3a'; g.fill();
        g.shadowColor = 'transparent';
        rr(g, ox - 12, oy - 12, cell * S.N + 24, cell * S.N + 24, 18);
        const gr = g.createLinearGradient(0, oy - 12, 0, oy + cell * S.N + 12);
        gr.addColorStop(0, '#343b52'); gr.addColorStop(1, '#1d2130');
        g.fillStyle = gr; g.fill();
        rr(g, ox - 3, oy - 3, cell * S.N + 6, cell * S.N + 6, 6); g.fillStyle = '#10131e'; g.fill();
        for (let r = 0; r < S.N; r++) for (let c2 = 0; c2 < S.N; c2++) {
          const x = ox + c2 * cell, y = oy + r * cell;
          const cg = g.createLinearGradient(x, y, x + cell, y + cell);
          cg.addColorStop(0, '#eef1f8'); cg.addColorStop(1, '#dfe4f0');
          g.fillStyle = cg; rr(g, x + 1, y + 1, cell - 2, cell - 2, 3); g.fill();
        }
        S.start.forEach(([r, c2], ci) => {
          if (ci >= S.nc) return;
          const x = ox + c2 * cell + cell / 2, y = oy + r * cell + cell / 2;
          g.strokeStyle = col(ci); g.globalAlpha = .55; g.lineWidth = 2.4;
          g.beginPath(); g.arc(x, y, cell * .3, 0, 7); g.stroke();
          g.fillStyle = col(ci); g.globalAlpha = .28; g.beginPath(); g.arc(x, y, cell * .13, 0, 7); g.fill();
          g.globalAlpha = 1;
        });
        bgc = c;
      }
      function rr(g, x, y, w, h2, r) {
        g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h2, r); g.arcTo(x + w, y + h2, x, y + h2, r); g.arcTo(x, y + h2, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
      }
      function tile(x, y, s, color, al, sc) {
        const k = sc || 1, cx = x + s / 2, cy = y + s / 2, w = (s - 1) * k, x0 = cx - w / 2, y0 = cy - w / 2;
        ctx.globalAlpha = al == null ? 1 : al;
        const g = ctx.createLinearGradient(x0, y0, x0 + w, y0 + w);
        g.addColorStop(0, mixc(color, 255, .3)); g.addColorStop(.5, color); g.addColorStop(1, mixc(color, 0, .22));
        rr(ctx, x0, y0, w, w, s * .14); ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.4; rr(ctx, x0 + 1.6, y0 + 1.6, w - 3.2, w - 3.2, s * .1); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1; rr(ctx, x0 + .5, y0 + .5, w - 1, w - 1, s * .14); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const isMine = () => !S.over && BKE.cur(S) === me;
      const multi = () => S.nc > S.n && S.sh < 0;
      const cname = ci => pal()[ci][0] + (ci === S.sh ? ' · shared' : '');
      const myCols = () => [...Array(S.nc).keys()].filter(ci => S.own[ci] === me);
      const tci = () => {
        const mine = myCols();
        if (isMine()) return S.turn;
        return mine.find(ci => !S.out[ci]) ?? mine[0] ?? 0;
      };
      const myTurn = () => T && T.mine() && !anim;
      const curCells = () => oriCells;
      function setPiece(p) {
        const ci = tci();
        if (p < 0 || S.used[ci][p]) { pic = -1; oriCells = null; stage = null; trayMark(); dirty = true; return; }
        if (p !== pic) { pic = p; oriCells = BKE.ORI[p][0]; stage = null; }
        trayMark(); updateStatus(); dirty = true;
      }
      function transform(kind) {
        if (pic < 0) return;
        oriCells = kind === 'flip' ? BKE.flip(oriCells) : kind === 'ccw' ? BKE.rot(BKE.rot(BKE.rot(oriCells))) : BKE.rot(oriCells);
        snd.tick(1); trayMark(); updateStatus(); dirty = true;
      }
      function miniSvg(cells, color, sz) {
        const w = Math.max(...cells.map(c => c[1])) + 1, hh = Math.max(...cells.map(c => c[0])) + 1, m = Math.max(w, hh, 5);
        const ox2 = (m - w) / 2, oy2 = (m - hh) / 2;
        return `<svg viewBox="0 0 ${m} ${m}" ${sz ? `width="${sz * m}" height="${sz * m}"` : ''}>${cells.map(([r, c]) => `<rect x="${c + ox2 + .04}" y="${r + oy2 + .04}" width=".92" height=".92" rx=".16" fill="${color}" stroke="rgba(0,0,0,.3)" stroke-width=".05"/><rect x="${c + ox2 + .16}" y="${r + oy2 + .16}" width=".68" height=".68" rx=".1" fill="none" stroke="rgba(255,255,255,.4)" stroke-width=".07"/>`).join('')}</svg>`;
      }
      function trayRender() {
        const ci = tci(), color = col(ci), live = T && T.state && isMine();
        trayName.textContent = multi() || ci === S.sh ? '· ' + cname(ci) : '';
        grid.innerHTML = BKE.ORI.map((o, p) => {
          const used = S.used[ci][p];
          return `<button type="button" class="bk-p${used ? ' used' : ''}${live ? '' : ' dis'}" data-p="${p}" style="--c:${color}" aria-label="Piece ${p + 1}">${miniSvg(p === pic && oriCells ? oriCells : o[0], color)}</button>`;
        }).join('');
        trayMark();
      }
      function trayMark() {
        const ci = tci();
        grid.querySelectorAll('.bk-p').forEach(b => {
          const p = +b.dataset.p, on = p === pic;
          b.classList.toggle('sel', on);
          if (on || b.dataset.o) { b.innerHTML = miniSvg(on && oriCells ? oriCells : BKE.ORI[p][0], col(ci)); b.dataset.o = on ? '1' : ''; }
        });
        tray.querySelector('[data-c="rot"]').disabled = tray.querySelector('[data-c="flip"]').disabled = pic < 0;
        btnOk.hidden = !(stage && pic >= 0 && coarse() || (stage && pic >= 0));
      }
      const anchorHints = () => {
        if (K.opt.hints !== 'on' || !myTurn()) return null;
        const key = T.log.length;
        if (!anchorsC || anchorsC.key !== key) anchorsC = { key, list: BKE.anchors(S, S.turn) };
        return anchorsC.list;
      };
      function anchorCell() {
        if (stage) return stage;
        if (kb && kbOn) return kb;
        return hv;
      }
      let kbOn = false;
      function ghost() {
        const a = anchorCell();
        if (!a || pic < 0 || !oriCells) return null;
        const pv = pivot(oriCells), cells = oriCells.map(([r, c]) => [r - pv[0] + a.r, c - pv[1] + a.c]);
        const ok = S.over ? false : BKE.why(S, S.turn, cells);
        return { cells, why: ok, pv, ar: a.r, ac: a.c };
      }
      function tryPlace() {
        if (!myTurn() || pic < 0) return false;
        const g = ghost();
        if (!g) return false;
        if (g.why) { snd.bad(); api.toast(BK_WHY[g.why] || 'Cannot place here'); wrong = performance.now(); dirty = true; return false; }
        const top = [Math.min(...g.cells.map(c => c[0])), Math.min(...g.cells.map(c => c[1]))];
        const m = { p: pic, o: BKE.oriIndex(pic, oriCells), r: top[0], c: top[1] };
        if (!T.submit(m)) return false;
        pic = -1; oriCells = null; stage = null; hv = null; kbOn = false;
        trayMark(); dirty = true;
        return true;
      }
      const touchOff = y => -cell * 1.9 * 4 * clamp((y - oy) / (S.N * cell), 0, 1) * (1 - clamp((y - oy) / (S.N * cell), 0, 1));
      const cellAt = e => {
        const p = cv.toLocal(e), off = e.pointerType === 'mouse' ? 0 : touchOff(p.y);
        const r = Math.floor((p.y + off - oy) / cell), c = Math.floor((p.x - ox) / cell);
        return { r, c, in: r >= 0 && c >= 0 && r < S.N && c < S.N, p };
      };
      api.on(cvs, 'pointermove', e => {
        if (!myTurn() || dnd) return;
        kbOn = false;
        if (e.pointerType === 'mouse') { const a = cellAt(e); hv = a.in ? { r: a.r, c: a.c } : null; updateStatus(); dirty = true; }
        else if (stageDrag) { const a = cellAt(e); if (a.in) stage = { r: a.r, c: a.c }; trayMark(); dirty = true; }
      });
      let stageDrag = false;
      api.on(cvs, 'pointerdown', e => {
        if (!myTurn()) return;
        kbOn = false;
        const a = cellAt(e);
        if (e.pointerType === 'mouse') {
          if (e.button === 2) { transform('rot'); return; }
          if (pic >= 0 && a.in) { hv = { r: a.r, c: a.c }; tryPlace(); }
          else if (a.in) {
            const v = S.board[a.r * S.N + a.c];
            if (v && S.own[v - 1] === me) api.toast('Pick a piece from the tray first');
          }
          return;
        }
        if (pic < 0) { api.toast('Pick a piece from the tray first'); return; }
        if (!a.in) return;
        stage = { r: a.r, c: a.c }; stageDrag = true;
        try { cvs.setPointerCapture(e.pointerId); } catch (x) {}
        trayMark(); updateStatus(); dirty = true;
      });
      const endStage = e => { stageDrag = false; try { cvs.releasePointerCapture(e.pointerId); } catch (x) {} };
      api.on(cvs, 'pointerup', endStage);
      api.on(cvs, 'pointercancel', endStage);
      api.on(cvs, 'pointerleave', e => { if (e.pointerType === 'mouse' && !stage) { hv = null; dirty = true; updateStatus(); } });
      api.on(cvs, 'contextmenu', e => e.preventDefault());
      api.on(cvs, 'wheel', e => { if (!myTurn() || pic < 0) return; e.preventDefault(); transform(e.deltaY > 0 ? 'rot' : 'ccw'); }, { passive: false });
      api.on(tray, 'click', e => {
        const b = e.target.closest('[data-c]');
        if (!b || b.disabled) return;
        snd.tick(0);
        if (b.dataset.c === 'rot') transform('rot');
        else if (b.dataset.c === 'flip') transform('flip');
        else if (b.dataset.c === 'ok') tryPlace();
      });
      api.on(grid, 'pointerdown', e => {
        const b = e.target.closest('.bk-p');
        if (!b || !myTurn() || b.classList.contains('used')) return;
        e.preventDefault();
        const p = +b.dataset.p;
        const was = pic === p;
        if (!was) { setPiece(p); snd.pop(); }
        dnd = { p, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false, touch: e.pointerType !== 'mouse', el: b, was };
        b.classList.add('drag');
        const mv = ev => {
          if (!dnd || ev.pointerId !== dnd.id) return;
          if (!dnd.moved && Math.hypot(ev.clientX - dnd.x0, ev.clientY - dnd.y0) > 6) { dnd.moved = true; mkFloat(); }
          if (!dnd.moved) return;
          moveFloat(ev);
          const a = cellAt(ev);
          hv = a.in ? { r: a.r, c: a.c } : null;
          if (dnd.touch && a.in) stage = { r: a.r, c: a.c };
          updateStatus(); dirty = true;
        };
        const up = ev => {
          if (!dnd || ev.pointerId !== dnd.id) return;
          window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          const d = dnd;
          dnd = null;
          d.el.classList.remove('drag');
          rmFloat();
          if (d.moved) {
            const a = cellAt(ev);
            if (a.in) {
              if (d.touch) { stage = { r: a.r, c: a.c }; trayMark(); }
              else { hv = { r: a.r, c: a.c }; tryPlace(); }
            } else { hv = null; stage = null; trayMark(); }
          } else if (d.was) { transform('rot'); }
          updateStatus(); dirty = true;
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      function mkFloat() {
        const sz = cvs.getBoundingClientRect().width / W * cell;
        flt = h('div', 'bk-float', miniSvg(oriCells, col(tci()), sz));
        flt.style.setProperty('--s', sz + 'px');
        flt.dataset.i18n = '';
        root.append(flt);
      }
      function moveFloat(ev) {
        if (!flt) return;
        const r = flt.getBoundingClientRect();
        const cr = cvs.getBoundingClientRect(), off = dnd.touch ? touchOff((ev.clientY - cr.top) * W / cr.width) * cr.width / W : 0;
        flt.style.transform = `translate(${ev.clientX - r.width / 2}px,${ev.clientY - r.height / 2 + off}px)`;
      }
      function rmFloat() { if (flt) { flt.remove(); flt = null; } }

      api.on(window, 'keydown', e => {
        if (!T || !T.state || (e.target.closest && e.target.closest('input,textarea')) || !myTurn()) return;
        const k = e.key.toLowerCase();
        const mv = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k];
        if (mv) {
          e.preventDefault();
          if (!kbOn) { kbOn = true; kb = kb || { r: S.N >> 1, c: S.N >> 1 }; }
          kb = { r: clamp(kb.r + mv[0], 0, S.N - 1), c: clamp(kb.c + mv[1], 0, S.N - 1) };
          if (pic < 0) { const ci = tci(), f = BKE.ORI.findIndex((_, p) => !S.used[ci][p]); if (f >= 0) setPiece(S.used[ci][20] ? f : 20); }
          updateStatus(); dirty = true;
        } else if (k === 'r' || k === 'e') { e.preventDefault(); transform(e.shiftKey ? 'ccw' : 'rot'); }
        else if (k === 'q') { e.preventDefault(); transform('ccw'); }
        else if (k === 'f') { e.preventDefault(); transform('flip'); }
        else if (k === 'enter' || k === ' ') { if (pic >= 0 && (kbOn || stage)) { e.preventDefault(); tryPlace(); } }
        else if (k === 'tab' || k === ',' || k === '.') {
          e.preventDefault();
          const ci = tci(), dir = k === ',' || (k === 'tab' && e.shiftKey) ? -1 : 1;
          let p = pic < 0 ? (dir > 0 ? -1 : 21) : pic;
          for (let i = 0; i < 21; i++) { p = (p + dir + 21) % 21; if (!S.used[ci][p]) break; }
          setPiece(p); snd.pop();
        } else if (k === 'backspace' || k === 'delete') { stage = null; setPiece(-1); }
      });

      function chips() {
        if (!T || !T.state) { K.setChips([]); return; }
        const sc = BKE.seatScores(S);
        K.setChips([...Array(S.nc).keys()].map(ci => {
          const s = BKE.owner(S, ci), seat = T.seats[s] || {};
          const sh = ci === S.sh, nm = sh ? 'Shared · ' + pal()[ci][0] + (S.turn === ci && !S.over ? ' · ' + (seat.name || 'Player') : '') : (seat.name || 'Player') + (seat.kind === 'me' && T.mode !== 'solo' ? ' (you)' : '') + (multi() ? ' · ' + pal()[ci][0] : '');
          const on = !S.over && S.turn === ci;
          const val = BKE.score(S, ci);
          return { name: nm, color: col(ci), on, think: on && seat.kind === 'bot', off: S.out[ci] && !S.over, info: sh ? `${S.left[ci]} squares left · not scored${S.out[ci] ? ' · out' : ''}` : S.over || S.left[ci] === 0 ? `${val > 0 ? '+' : ''}${val} pts${S.left[ci] === 0 ? ' <em>all placed</em>' : ''}` : `${S.left[ci]} squares left${S.out[ci] ? ' · out' : ''}` };
        }));
      }
      function updateStatus() {
        if (!T || !T.state) return;
        if (S.over) {
          const rk = BKE.ranking(S), w = rk[0], top = BKE.seatScores(S).score;
          const tie = rk.length > 1 && top[rk[1]] === top[w];
          K.status(tie ? 'Draw' : w === me ? 'You win!' : T.seats[w].name + ' wins', !tie && w === me ? 'good' : 'bad');
          return;
        }
        const s = BKE.cur(S), seat = T.seats[s];
        if (seat.kind === 'me') {
          if (T.pending) return K.status('Sending move…');
          if (anim) return K.status('');
          const g = pic >= 0 ? ghost() : null;
          if (g && g.why) return K.status(BK_WHY[g.why], 'warn');
          if (g) return K.status(stage ? 'Press the check mark to place it' : 'Click to place', 'turn');
          K.status(S.turn === S.sh ? 'Your move · place the shared ' + pal()[S.turn][0] : S.first[S.turn] ? 'Your move · start on the marked corner' : pic >= 0 ? 'Aim at the board' : 'Your move · pick a piece', 'turn');
        } else K.status(seat.kind === 'bot' ? `${seat.name} is thinking…` : `Waiting for ${seat.name}…`);
      }
      function buttons() {
        if (!T || T.mode === 'idle') return K.setBtns([['menu', 'Menu']]);
        if (T.mode === 'solo') return K.setBtns([['menu', 'Menu'], ['again', 'New game', 'g-btn']]);
        if (T.mode === 'host') return K.setBtns([['lobby', 'Lobby'], ['again', 'Rematch', 'g-btn', !S.over]]);
        K.setBtns([['leave', 'Leave'], T.over ? ['ask', 'Ask rematch', 'g-btn'] : null]);
      }
      K.onBtn = id => {
        if (id === 'menu') { T.leave(); K.showMenu(true); api.hideOverlay(); }
        else if (id === 'again') T.again();
        else if (id === 'lobby') T.online();
        else if (id === 'leave') { T.leave(); K.showMenu(true); K.netText(null); api.hideOverlay(); }
        else if (id === 'ask') api.net.send({ t: 'rq' });
      };
      K.onStart = mode => {
        K.showMenu(false);
        if (mode === 'solo') T.solo(cfg());
        else T.online();
      };
      function showEnd() {
        if (shown || !T || !T.state) return;
        shown = true;
        const rk = BKE.ranking(S), sc = BKE.seatScores(S), w = rk[0];
        const tie = rk.length > 1 && sc.score[rk[1]] === sc.score[w], mineWin = !tie && w === me;
        if (T.mode === 'solo') { if (mineWin) { streak++; api.submit(streak); } else streak = 0; api.score(streak); }
        snd[mineWin ? 'win' : 'lose']();
        const host = T.mode === 'host', guest = T.mode === 'guest';
        api.timeout(() => {
          if (!T || !T.over) return;
          api.overlay({
            kicker: mineWin ? 'Victory' : 'Game over',
            title: tie ? 'It is a draw' : mineWin ? 'You win!' : esc(T.seats[w].name) + ' wins',
            stats: rk.map(s => [s === me ? 'You' : esc(T.seats[s].name).slice(0, 12), (sc.score[s] > 0 ? '+' : '') + sc.score[s]]),
            text: rk.map(s => `${esc(T.seats[s].name)}: ${sc.left[s]} squares left, ${sc.pcs[s]} of ${S.own.filter(x => x === s).length * 21} pieces placed`).join('<br>') + (S.sh >= 0 ? `<br>Shared ${pal()[S.sh][0]}: ${S.left[S.sh]} squares left, not scored` : ''),
            button: host ? 'Rematch' : T.mode === 'solo' ? 'Play again' : 'Ask rematch',
            onAction: () => { if (guest) api.net.send({ t: 'rq' }); else T.again(); },
            secondary: host ? 'Lobby' : guest ? 'Leave' : 'Menu',
            onSecondary: () => { if (host) T.online(); else { T.leave(); K.showMenu(true); K.netText(null); } }
          });
        }, 800);
      }
      const hooks = {
        begin(t) {
          T = t; S = t.state; anim = null; pic = -1; oriCells = null; hv = null; stage = null; kbOn = false; kb = null; shown = false; anchorsC = null; dnd = null; rmFloat();
          me = Math.max(0, t.me);
          geom(); chips(); trayRender(); buttons(); updateStatus();
          api.score(t.mode === 'solo' ? streak : '—');
          K.netText(t.mode === 'solo' ? null : [api.net.connected, 'Online']);
          K.showMenu(false); dirty = true;
        },
        moved(seat, m, info, t) {
          const ci = info.ci;
          anim = { cells: S.lastCells.slice(), ci, t0: performance.now(), end: performance.now() + 300, mine: t.seats[seat].kind === 'me' };
          snd.drop();
          if (info.passes.length) api.toast(info.passes.map(q => (q === S.sh ? 'Shared ' + pal()[q][0] : multi() ? pal()[q][0] : t.seats[S.own[q]].name)).join(', ') + ' cannot move and passes');
          anchorsC = null; stage = null;
          chips(); trayRender(); updateStatus(); dirty = true;
        },
        over(t) { chips(); updateStatus(); buttons(); showEnd(); },
        busy: () => !!anim,
        seats() { chips(); updateStatus(); },
        lobby() { K.showMenu(false); K.status('Opening the lobby…'); K.netText(null); },
        wait() { K.status('Waiting for the host to start…'); },
        menu() { K.showMenu(true); K.status(''); },
        pending() { updateStatus(); },
        request(from) { const p = (api.net.players || []).find(x => x.id === from); api.toast((p ? p.name : 'A player') + ' wants a rematch'); snd.pop(); },
        closed(reason) {
          snd.lose();
          const why = reason === 'kicked' ? ['You were removed', 'The host removed you from the game.'] : reason === 'host-left' ? ['The host left', 'The host ended the game.'] : ['Connection lost', 'The connection to the host was lost.'];
          api.overlay({ kicker: 'Online', title: why[0], text: why[1], button: 'New lobby', onAction: () => T.online(), secondary: 'Menu', onSecondary: () => { K.showMenu(true); K.netText(null); } });
        },
        net() { K.netText([api.net.connected, api.net.connected ? 'Online' + (api.net.role === 'guest' && api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : 'Reconnecting…']); }
      };
      const tb = makeTable(api, G, hooks, { cfg, room: { title: 'Blokus', sizes: [2, 3, 4], defaultSize: 4, min: 2, max: 4, bots: true } });
      T = tb;

      let lastDraw = 0, lastTurnKey = '';
      api.loop(() => {
        tb.tick();
        const now = performance.now();
        if (anim && now >= anim.end) { anim = null; trayRender(); updateStatus(); dirty = true; }
        const key = tb.state ? tb.log.length + ':' + tb.over : '';
        if (key !== lastTurnKey) { lastTurnKey = key; if (tb.state && !tb.over) { const ci = tci(); if (pic >= 0 && S.used[ci][pic]) { pic = -1; oriCells = null; } if (!anim) trayRender(); } }
        const live = anim || (tb.state && !S.over && tb.mine()) || now - wrong < 400;
        if (!dirty && !live) return;
        if (!dirty && now - lastDraw < 33) return;
        lastDraw = now; dirty = false;
        draw(now);
      });

      function draw(now) {
        ctx.clearRect(0, 0, W, HT);
        if (!bgc) return;
        ctx.drawImage(bgc, 0, 0, W, HT);
        const N = S.N, b = S.board;
        const lastSet = new Set(S.lastCells.map(([r, c]) => r * N + c));
        for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
          const v = b[r * N + c];
          if (!v) continue;
          const x = ox + c * cell, y = oy + r * cell, color = col(v - 1);
          let sc = 1, al = 1;
          if (anim && lastSet.has(r * N + c)) { const u = clamp((now - anim.t0) / 260, 0, 1); sc = 1 + .45 * (1 - ease(u)); al = .4 + .6 * u; }
          tile(x, y, cell, color, al, sc);
          if (sc === 1) {
            ctx.fillStyle = color;
            if (c < N - 1 && b[r * N + c + 1] === v) ctx.fillRect(x + cell - 2, y + 2, 4, cell - 4);
            if (r < N - 1 && b[(r + 1) * N + c] === v) ctx.fillRect(x + 2, y + cell - 2, cell - 4, 4);
          }
        }
        if (T && T.state && !S.over) {
          const ci = S.turn, pulse = .5 + .5 * Math.sin(now / 280);
          if (S.first[ci] && !b[S.start[ci][0] * N + S.start[ci][1]]) {
            const x = ox + S.start[ci][1] * cell + cell / 2, y = oy + S.start[ci][0] * cell + cell / 2;
            ctx.strokeStyle = col(ci); ctx.lineWidth = 3; ctx.globalAlpha = .6 + .4 * pulse;
            ctx.beginPath(); ctx.arc(x, y, cell * (.34 + .08 * pulse), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
          }
          const an = anchorHints();
          if (an && pic < 0 !== undefined) {
            ctx.fillStyle = col(ci);
            for (const i of an) {
              const r = (i / N) | 0, c = i % N;
              ctx.globalAlpha = .25 + .25 * pulse;
              ctx.beginPath(); ctx.arc(ox + c * cell + cell / 2, oy + r * cell + cell / 2, cell * .14, 0, 7); ctx.fill();
            }
            ctx.globalAlpha = 1;
          }
          if (lastSet.size && !anim) {
            ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5;
            for (const i of lastSet) {
              const r = (i / N) | 0, c = i % N;
              ctx.strokeRect(ox + c * cell + 3.5, oy + r * cell + 3.5, cell - 7, cell - 7);
            }
          }
        }
        if (myTurn() && pic >= 0) {
          const g = ghost();
          if (g) {
            const ci = S.turn, bad = !!g.why;
            for (const [r, c] of g.cells) {
              if (r < 0 || c < 0 || r >= N || c >= N) continue;
              const x = ox + c * cell, y = oy + r * cell;
              tile(x, y, cell, bad ? '#d94a4a' : col(ci), bad ? .5 : .72);
            }
            ctx.strokeStyle = bad ? '#ff2d2d' : '#fff'; ctx.lineWidth = 2;
            for (const [r, c] of g.cells) {
              if (r < 0 || c < 0 || r >= N || c >= N) continue;
              const x = ox + c * cell, y = oy + r * cell;
              ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
            }
          }
        }
      }

      geom();
      hooks.menu();
      K.showMenu(true);
      K.setBtns([]);
      if (api.net.invite) { K.showMenu(false); tb.online(); }
      return { destroy() { rmFloat(); } };
    }
  });
  Ameplay.covers.blokus = (() => {
    const cols = ['#2b6fe0', '#f3c316', '#e0302e', '#25a85a'], s = 18, ox = 20, oy = 12, r = [];
    for (let i = 0; i < 14; i++) for (let j = 0; j < 20; j++) r.push(`<rect x="${ox + j * s + 1}" y="${oy + i * s + 1}" width="${s - 2}" height="${s - 2}" rx="3" fill="#e6eaf4"/>`);
    const shapes = [[0, [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1]], 1, 1], [1, [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]], 5, 1], [2, [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], 9, 3], [3, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], 13, 1], [0, [[0, 0], [0, 1], [1, 0], [1, 1]], 2, 7], [1, [[0, 0], [1, 0], [2, 0], [3, 0]], 6, 6], [2, [[0, 0], [1, 0], [1, 1]], 12, 7], [3, [[0, 0], [0, 1], [0, 2], [1, 0]], 16, 6], [0, [[0, 0], [1, 0], [0, 1]], 9, 9], [2, [[0, 0], [1, 0], [2, 0], [2, 1]], 3, 10], [3, [[0, 0], [1, 0], [1, 1]], 7, 11], [1, [[0, 0], [0, 1], [0, 2], [1, 1]], 12, 10]];
    for (const [ci, cells, c0, r0] of shapes) for (const [a, b] of cells) {
      const x = ox + (c0 + b) * s, y = oy + (r0 + a) * s;
      r.push(`<rect x="${x + 1}" y="${y + 1}" width="${s - 2}" height="${s - 2}" rx="3.5" fill="${cols[ci]}"/><rect x="${x + 3.5}" y="${y + 3.5}" width="${s - 7}" height="${s - 7}" rx="2" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>`);
    }
    return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bk-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#343b52"/><stop offset="1" stop-color="#1d2130"/></linearGradient></defs><rect width="400" height="300" fill="url(#bk-bg)"/>${r.join('')}</svg>`;
  })();
})();
