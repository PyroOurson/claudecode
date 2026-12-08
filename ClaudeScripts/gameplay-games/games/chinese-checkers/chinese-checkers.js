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
  const CCE = (() => {
    const DIRS = [[1, -1, 0], [1, 0, -1], [0, 1, -1], [-1, 1, 0], [-1, 0, 1], [0, -1, 1]];
    const inStar = (x, y, z) => (x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4);
    const X = [], Y = [], Z = [], IDX = new Int16Array(289).fill(-1);
    for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) {
      const y = -x - z;
      if (y >= -8 && y <= 8 && inStar(x, y, z)) { IDX[(x + 8) * 17 + z + 8] = X.length; X.push(x); Y.push(y); Z.push(z); }
    }
    const N = X.length;
    const at = (x, y, z) => (x < -8 || x > 8 || z < -8 || z > 8 || y < -8 || y > 8) ? -1 : IDX[(x + 8) * 17 + z + 8];
    const NB = new Int16Array(N * 6);
    for (let i = 0; i < N; i++) for (let d = 0; d < 6; d++) NB[i * 6 + d] = at(X[i] + DIRS[d][0], Y[i] + DIRS[d][1], Z[i] + DIRS[d][2]);
    const PCOND = [(x, y, z) => z <= -5, x => x >= 5, (x, y) => y <= -5, (x, y, z) => z >= 5, x => x <= -5, (x, y) => y >= 5];
    const TIPS = [[4, 4, -8], [8, -4, -4], [4, -8, 4], [-4, -4, 8], [-8, 4, 4], [-4, 8, -4]];
    const TIP = TIPS.map(([x, y, z]) => at(x, y, z));
    const hd = (a, b) => Math.max(Math.abs(X[a] - X[b]), Math.abs(Y[a] - Y[b]), Math.abs(Z[a] - Z[b]));
    const DIST = TIP.map(t => Int8Array.from({ length: N }, (_, i) => hd(i, t)));
    const PT = PCOND.map((f, k) => [...Array(N).keys()].filter(i => f(X[i], Y[i], Z[i])).sort((a, b) => DIST[k][a] - DIST[k][b] || a - b));
    const PT_OF = new Int8Array(N).fill(-1);
    PT.forEach((a, k) => a.forEach(i => { PT_OF[i] = k; }));
    const LAT = [
      Int8Array.from({ length: N }, (_, i) => Math.abs(X[i] - Y[i])),
      Int8Array.from({ length: N }, (_, i) => Math.abs(Y[i] - Z[i])),
      Int8Array.from({ length: N }, (_, i) => Math.abs(X[i] - Z[i]))
    ];
    const HOMES = { 2: [3, 0], 3: [3, 5, 1], 4: [3, 4, 0, 1], 6: [3, 4, 5, 0, 1, 2] };
    const COUNTS = [2, 3, 4, 6];

    function setup(o) {
      const n = COUNTS.includes(+o.n) ? +o.n : 2;
      return { n, nb: !!o.nb };
    }
    function init(s) {
      const home = HOMES[s.n], board = new Int8Array(N), pos = home.map((k, si) => PT[k].slice());
      pos.forEach((a, si) => a.forEach(i => { board[i] = si + 1; }));
      return { n: s.n, nb: !!s.nb, home, goal: home.map(k => (k + 3) % 6), board, pos, turn: 0, over: false, winner: -1, count: 0, last: [], done: [] };
    }
    function clone(st) {
      return { ...st, board: st.board.slice(), pos: st.pos.map(a => a.slice()), last: st.last.slice(), done: st.done.slice() };
    }
    function reach(st, f) {
      const b = st.board, owner = b[f];
      b[f] = 0;
      const par = new Int16Array(N).fill(-1), dest = [], q = [f];
      par[f] = f;
      for (let d = 0; d < 6; d++) { const n = NB[f * 6 + d]; if (n >= 0 && !b[n]) { par[n] = f; dest.push(n); } }
      for (let qi = 0; qi < q.length; qi++) {
        const c = q[qi];
        for (let d = 0; d < 6; d++) {
          const o = NB[c * 6 + d];
          if (o < 0 || !b[o]) continue;
          const l = NB[o * 6 + d];
          if (l < 0 || b[l] || par[l] >= 0) continue;
          par[l] = c; q.push(l); dest.push(l);
        }
      }
      b[f] = owner;
      return { dest, par };
    }
    function path(f, t, par) {
      if (par[t] === f) return [f, t];
      const p = [t];
      while (p[0] !== f) p.unshift(par[p[0]]);
      return p;
    }
    function legal(st, m) {
      if (st.over || !m || !(m.f >= 0 && m.f < N && m.t >= 0 && m.t < N) || st.board[m.f] !== st.turn + 1) return false;
      return reach(st, m.f).dest.includes(m.t);
    }
    function standing(st, s) {
      const g = st.goal[s];
      let k = 0, d = 0;
      for (const c of st.pos[s]) { if (PT_OF[c] === g) k++; d += DIST[g][c]; }
      return { k, d };
    }
    function finished(st, s) {
      const g = st.goal[s];
      let inn = 0;
      for (const c of st.pos[s]) if (PT_OF[c] === g) inn++;
      if (inn === 10) return true;
      if (!st.nb || inn < 6) return false;
      let hold = 0;
      for (const c of PT[g]) {
        const v = st.board[c];
        if (!v) return false;
        if (v - 1 === s) continue;
        if (st.home[v - 1] !== g) return false;
        hold++;
      }
      return hold > 0 && hold <= 3;
    }
    function mk(st, s, f, t) {
      const a = st.pos[s], k = a.indexOf(f);
      a[k] = t; st.board[t] = s + 1; st.board[f] = 0;
      return k;
    }
    function un(st, s, k, f, t) {
      st.pos[s][k] = f; st.board[f] = s + 1; st.board[t] = 0;
    }
    function gen(st, s) {
      const out = [], b = st.board, pos = st.pos[s];
      for (let i = 0; i < pos.length; i++) {
        const f = pos[i], r = reach(st, f);
        for (const t of r.dest) out.push(f << 7 | t);
      }
      return out;
    }
    function anyMove(st) {
      const g = gen(st, st.turn);
      return g.length ? { f: g[0] >> 7, t: g[0] & 127 } : null;
    }
    function apply(st, m) {
      const s = st.turn;
      mk(st, s, m.f, m.t);
      st.count++;
      st.last[s] = [m.f, m.t];
      const info = { passes: [] };
      for (let k = 0; k < st.n; k++) {
        const q = (s + k) % st.n;
        if (!st.done.includes(q) && finished(st, q)) st.done.push(q);
      }
      if (st.done.length) { st.over = true; st.winner = st.done[0]; return info; }
      for (let k = 1; k <= st.n; k++) {
        const q = (s + k) % st.n;
        if (gen(st, q).length) { st.turn = q; return info; }
        info.passes.push(q);
      }
      st.over = true; st.winner = -1;
      return info;
    }
    function ranking(st) {
      const o = [...Array(st.n).keys()].map(s => ({ s, ...standing(st, s) }));
      o.sort((a, b) => (b.s === st.winner) - (a.s === st.winner) || b.k - a.k || a.d - b.d);
      return o;
    }
    const W = { mx: .45, lat: .1 };
    function ev(st, s) {
      const g = st.goal[s], D = DIST[g], L = LAT[g % 3], pos = st.pos[s];
      let sum = 0, mx = 0, lat = 0;
      for (let i = 0; i < pos.length; i++) {
        const c = pos[i], d = D[c];
        sum += d;
        if (d > mx) mx = d;
        if (d > 4) lat += L[c];
      }
      return -(sum + W.mx * mx + W.lat * lat);
    }
    function ranked(st, s, moves, cap) {
      const sc = moves.map(m => { const f = m >> 7, t = m & 127, k = mk(st, s, f, t), v = ev(st, s); un(st, s, k, f, t); return [v, m]; });
      sc.sort((a, b) => b[0] - a[0]);
      return cap ? sc.slice(0, cap) : sc;
    }
    function nm(st, s, o, d, al, be, widths) {
      if (finished(st, s)) return 1e4 + d;
      if (finished(st, o)) return -1e4 - d;
      if (d === 0) return ev(st, s) - ev(st, o);
      const moves = gen(st, s);
      if (!moves.length) return -nm(st, o, s, d - 1, -be, -al, widths);
      let best = -Infinity;
      for (const [, m] of ranked(st, s, moves, widths[widths.length - d] || 4)) {
        const f = m >> 7, t = m & 127, k = mk(st, s, f, t);
        const v = -nm(st, o, s, d - 1, -be, -al, widths);
        un(st, s, k, f, t);
        if (v > best) best = v;
        if (v > al) al = v;
        if (al >= be) break;
      }
      return best;
    }
    function* think(st, level) {
      const s = st.turn, o = (s + 1) % st.n, moves = gen(st, s);
      if (!moves.length) return null;
      const last = st.last[s], two = st.n === 2;
      const dec = m => ({ f: m >> 7, t: m & 127 });
      const back = m => last && (m >> 7) === last[1] && (m & 127) === last[0];
      if (level === 'easy') {
        if (Math.random() < .12) return dec(moves[Math.random() * moves.length | 0]);
        const sc = ranked(st, s, moves).map(([v, m]) => [v + (Math.random() - .5) * 7, m]);
        sc.sort((a, b) => b[0] - a[0]);
        return dec(sc[0][1]);
      }
      const hardest = level === 'hardest';
      if (hardest) level = 'hard';
      const top = ranked(st, s, moves, hardest ? 12 : level === 'hard' ? 9 : 7);
      yield;
      let bestM = top[0][1], bestV = -Infinity;
      const scored = [];
      for (const [v0, m] of top) {
        const f = m >> 7, t = m & 127, k = mk(st, s, f, t);
        let v;
        if (finished(st, s)) v = 1e5;
        else if (two && hardest) {
          const rp = gen(st, o);
          if (!rp.length) v = -nm(st, o, s, 4, -Infinity, Infinity, [8, 7, 6, 5]);
          else {
            v = Infinity;
            for (const [, r] of ranked(st, o, rp, 9)) {
              const rf = r >> 7, rt = r & 127, rk = mk(st, o, rf, rt);
              const x = finished(st, o) ? -1e4 - 4 : nm(st, s, o, 3, bestV - 3, v, [7, 6, 5]);
              un(st, o, rk, rf, rt);
              if (x < v) v = x;
              if (v <= bestV - 3) break;
              yield;
            }
          }
        }
        else if (two) v = -nm(st, o, s, level === 'hard' ? 4 : 2, -Infinity, Infinity, level === 'hard' ? [8, 7, 6, 5] : [6, 5]);
        else {
          const stack = [];
          for (let q = 1; q < st.n; q++) {
            const sq = (s + q) % st.n, om = gen(st, sq);
            if (!om.length) continue;
            const bm = ranked(st, sq, om, 1)[0][1], bf = bm >> 7, bt = bm & 127;
            stack.push([sq, mk(st, sq, bf, bt), bf, bt]);
          }
          let own = ev(st, s);
          if (level === 'hard') {
            const nx = gen(st, s);
            if (nx.length) own = ranked(st, s, nx, 1)[0][0];
          }
          let oth = 0;
          for (const [sq] of stack) oth += ev(st, sq);
          v = own - (stack.length ? oth / stack.length : 0) * .6;
          while (stack.length) { const [sq, k2, bf, bt] = stack.pop(); un(st, sq, k2, bf, bt); }
        }
        un(st, s, k, f, t);
        if (back(m)) v -= 2.5;
        v += (Math.random() - .5) * (level === 'hard' ? .15 : .9);
        scored.push([v, m]);
        if (v > bestV) { bestV = v; bestM = m; }
        yield;
      }
      return dec(bestM);
    }
    return { N, X, Y, Z, NB, PT, PT_OF, DIST, TIP, HOMES, COUNTS, DIRS, IDX, at, setup, init, clone, reach, path, legal, apply, anyMove, think, standing, ranking, finished, gen, ev, W };
  })();

  const MCOL = [['Red', '#e03432'], ['Blue', '#2079dc'], ['Yellow', '#f4c40c'], ['Green', '#27a755'], ['Black', '#35343f'], ['White', '#f3f3f6']];
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mixc = (hex, to, t) => { const a = rgb(hex); return `rgb(${a.map(v => Math.round(v + (to - v) * t)).join(',')})`; };
  const rgba = (hex, al) => `rgba(${rgb(hex).join(',')},${al})`;
  const rng32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const CC_RULES = `<ul>
<li>Move all 10 of your marbles across the star into the opposite triangle before anyone else does.</li>
<li>On your turn move one marble: either one step into a neighbouring hole, or jump over an adjacent marble (yours or anyone's) into the empty hole behind it. You can chain jumps in one turn and stop whenever you like. Steps and jumps cannot be mixed.</li>
<li>Pick a marble, the holes it can reach light up; hover or drag over one to see the exact path.</li>
<li>2 players use opposite corners, 3 players every second corner, 4 players two opposite pairs, 6 players all corners.</li>
<li>No-blocking rule: if you only fail to finish because an opponent keeps a few marbles in their home triangle (your target), you win once every other hole of it is yours.</li>
</ul>`;

  Ameplay.register({
    id: 'chinese-checkers',
    title: 'Chinese Checkers',
    category: 'Board',
    tint: '#c98a4b',
    blurb: 'Race ten glass marbles across the star with chained jumps. Play 2 to 6 players against bots or online.',
    help: 'Click a marble, then a lit hole · drag a marble onto a lit hole · hover to preview the jump path · arrows move the cursor, <kbd>Enter</kbd> selects',
    better: 'high',
    format: v => v + (v === 1 ? ' win' : ' wins'),
    width: 920,
    engine: { CCE },
    icon: '<svg viewBox="0 0 64 64" fill="currentColor"><path d="M32 4l10 18h20L52 38l10 18H42L32 60 22 56H2L12 38 2 22h20z" opacity=".22"/><circle cx="32" cy="14" r="4"/><circle cx="26" cy="24" r="4"/><circle cx="38" cy="24" r="4"/><circle cx="32" cy="34" r="4"/><circle cx="20" cy="34" r="4"/><circle cx="44" cy="34" r="4"/><circle cx="26" cy="44" r="4"/><circle cx="38" cy="44" r="4"/><circle cx="32" cy="54" r="4"/></svg>',
    css: kitCss('.gm-chinese-checkers') + `
.gm-chinese-checkers .gk-board canvas{border-radius:18px;background:transparent}
`,
    mount(root, api) {
      const W = 640, HT = 720, D = 44, CX = W / 2, CY = HT / 2 + 2, RM = 19, PAD = 7;
      const snd = sounds(api);
      const K = mountKit(root, api, {
        title: 'Chinese Checkers', kicker: 'Board game', rules: CC_RULES,
        blurb: 'Race your ten marbles across the star. Chain jumps to get there first.',
        opts: [
          { key: 'n', label: 'Players vs bots', vals: [[2, '2'], [3, '3'], [4, '4'], [6, '6']], def: 2 },
          { key: 'level', label: 'Bot level', vals: LEVELS, def: 'normal' },
          { key: 'nb', label: 'No-blocking rule', vals: [['off', 'Off'], ['on', 'On']], def: 'off' }
        ]
      });
      const cv = api.canvas(W, HT, K.board), ctx = cv.ctx, cvs = cv.canvas;
      const G = {
        setup: CCE.setup, init: CCE.init, clone: CCE.clone, legal: CCE.legal, apply: CCE.apply, anyMove: CCE.anyMove, think: CCE.think,
        cur: st => st.turn,
        seatCount: (hum, size, bots) => { const want = bots ? Math.max(size, hum) : hum; return CCE.COUNTS.find(c => c >= want) || 6; }
      };
      const cfg = () => ({ n: K.opt.n, level: K.opt.level, nb: K.opt.nb === 'on' });
      let S = CCE.init(CCE.setup({ n: 2 })), me = 0, rot = 0, bg = null, dirty = true;
      const sx = new Float32Array(CCE.N), sy = new Float32Array(CCE.N);
      let sel = -1, dests = [], par = null, hov = -1, prev = null, kc = -1, kbd = false, drag = null, tchPrev = -1;
      let anim = null, parts = [], streak = 0, pendingOver = false, shown = false, trail = null, T = null;
      const spr = MCOL.map(([, c]) => marbleSprite(c));

      function marbleSprite(col) {
        const sz = (RM + PAD) * 2, k = 2, c = document.createElement('canvas');
        c.width = c.height = sz * k;
        const g = c.getContext('2d');
        g.scale(k, k);
        const cx = sz / 2, cy = sz / 2 - 1;
        g.shadowColor = 'rgba(50,25,5,.5)'; g.shadowBlur = 6; g.shadowOffsetY = 4;
        g.fillStyle = col; g.beginPath(); g.arc(cx, cy, RM, 0, 7); g.fill();
        g.shadowColor = 'transparent';
        let gr = g.createRadialGradient(cx - RM * .3, cy - RM * .36, RM * .08, cx, cy, RM);
        gr.addColorStop(0, mixc(col, 255, .62)); gr.addColorStop(.32, mixc(col, 255, .14)); gr.addColorStop(.72, col); gr.addColorStop(1, mixc(col, 0, .52));
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, RM, 0, 7); g.fill();
        gr = g.createRadialGradient(cx + RM * .34, cy + RM * .42, 0, cx + RM * .34, cy + RM * .42, RM * .7);
        gr.addColorStop(0, 'rgba(255,255,255,.34)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.save(); g.beginPath(); g.arc(cx, cy, RM, 0, 7); g.clip(); g.fillStyle = gr; g.fillRect(0, 0, sz, sz); g.restore();
        g.save(); g.translate(cx - RM * .34, cy - RM * .42); g.rotate(-.62);
        gr = g.createLinearGradient(0, -RM * .22, 0, RM * .22);
        gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,.12)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, RM * .34, RM * .2, 0, 0, 7); g.fill(); g.restore();
        g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(cx + RM * .42, cy + RM * .46, RM * .07, 0, 7); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, RM - .4, 0, 7); g.stroke();
        return c;
      }
      const drawMarble = (seat, x, y, sc, al) => {
        const r = (RM + PAD) * (sc || 1);
        if (al != null) ctx.globalAlpha = al;
        ctx.drawImage(spr[seat], x - r, y - r, r * 2, r * 2);
        if (al != null) ctx.globalAlpha = 1;
      };

      function layout() {
        me = Math.max(0, T ? T.me : 0);
        rot = ((3 - S.home[me]) % 6 + 6) % 6;
        for (let i = 0; i < CCE.N; i++) {
          let x = CCE.X[i], y = CCE.Y[i], z = CCE.Z[i];
          for (let k = 0; k < rot; k++) [x, y, z] = [-z, -x, -y];
          sx[i] = CX + D * (x + z / 2); sy[i] = CY + D * .8660254 * z;
        }
        buildBg();
      }
      const corner = (x, y, z) => { for (let k = 0; k < rot; k++) [x, y, z] = [-z, -x, -y]; return [CX + D * (x + z / 2), CY + D * .8660254 * z]; };
      function buildBg() {
        const k = 2, c = document.createElement('canvas');
        c.width = W * k; c.height = HT * k;
        const g = c.getContext('2d');
        g.scale(k, k);
        const tri = (a) => { g.beginPath(); a.forEach(([x, y, z], i) => { const [px, py] = corner(x, y, z); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); };
        const T1 = [[8, -4, -4], [-4, 8, -4], [-4, -4, 8]], T2 = [[-8, 4, 4], [4, -8, 4], [4, 4, -8]], m = D * .98;
        const body = (lw, style) => { g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = style; g.fillStyle = style; for (const t of [T1, T2]) { tri(t); g.fill(); g.stroke(); } };
        g.save(); g.shadowColor = 'rgba(40,22,6,.45)'; g.shadowBlur = 26; g.shadowOffsetY = 12; body(m * 2 + 14, '#75451d'); g.restore();
        body(m * 2 + 6, '#8d5726');
        const wood = g.createLinearGradient(0, 0, W, HT);
        wood.addColorStop(0, '#e7bb7e'); wood.addColorStop(.5, '#d4a161'); wood.addColorStop(1, '#c58c4b');
        body(m * 2, wood);
        g.save();
        g.beginPath(); for (const t of [T1, T2]) { t.forEach(([x, y, z], i) => { const [px, py] = corner(x, y, z); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); }
        g.lineJoin = 'round'; g.lineWidth = m * 2; g.strokeStyle = 'rgba(0,0,0,0)';
        const clipP = new Path2D();
        const circ = (x, y, r) => { clipP.moveTo(x + r, y); clipP.arc(x, y, r, 0, 7); };
        for (let i = 0; i < CCE.N; i++) circ(sx[i], sy[i], D * .86);
        g.clip(clipP);
        const rg = rng32(7);
        for (let i = 0; i < 90; i++) {
          const y0 = rg() * HT, amp = 2 + rg() * 6, ph = rg() * 6, fr = .004 + rg() * .01;
          g.strokeStyle = `rgba(${rg() < .5 ? '110,62,18' : '255,230,180'},${.05 + rg() * .07})`;
          g.lineWidth = .6 + rg() * 1.6;
          g.beginPath();
          for (let x = 0; x <= W; x += 14) { const y = y0 + Math.sin(x * fr + ph) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke();
        }
        g.restore();
        const homes = new Map(S.home.map((kk, si) => [kk, si]));
        for (let i = 0; i < CCE.N; i++) {
          const kk = CCE.PT_OF[i], seat = kk >= 0 ? homes.get(kk) : undefined, goalSeat = kk >= 0 ? S.goal.indexOf(kk) : -1;
          const own = seat !== undefined ? seat : goalSeat;
          if (kk >= 0 && own >= 0 && seat !== undefined) {
            const grd = g.createRadialGradient(sx[i], sy[i], 0, sx[i], sy[i], D * .6);
            grd.addColorStop(0, rgba(MCOL[seat][1], .5)); grd.addColorStop(1, rgba(MCOL[seat][1], 0));
            g.fillStyle = grd; g.beginPath(); g.arc(sx[i], sy[i], D * .6, 0, 7); g.fill();
          }
          const rh = D * .39;
          g.fillStyle = 'rgba(255,238,205,.45)'; g.beginPath(); g.arc(sx[i], sy[i] + 1.4, rh + 1.2, 0, 7); g.fill();
          const hg = g.createRadialGradient(sx[i] - rh * .25, sy[i] - rh * .3, rh * .1, sx[i], sy[i], rh);
          hg.addColorStop(0, '#4a2b0f'); hg.addColorStop(.7, '#6b4019'); hg.addColorStop(1, '#8a5a2b');
          g.fillStyle = hg; g.beginPath(); g.arc(sx[i], sy[i], rh, 0, 7); g.fill();
          g.strokeStyle = 'rgba(50,26,6,.55)'; g.lineWidth = 1.4; g.stroke();
          if (seat !== undefined) { g.strokeStyle = rgba(MCOL[seat][1], .85); g.lineWidth = 2; g.beginPath(); g.arc(sx[i], sy[i], rh + 2.4, 0, 7); g.stroke(); }
        }
        bg = c;
      }
      const hit = (px, py, r) => {
        let b = -1, bd = (r || D * .62) ** 2;
        for (let i = 0; i < CCE.N; i++) { const d = (sx[i] - px) ** 2 + (sy[i] - py) ** 2; if (d < bd) { bd = d; b = i; } }
        return b;
      };
      const pathFor = (st, seat, m) => {
        st.board[m.t] = 0; st.board[m.f] = seat + 1;
        const r = CCE.reach(st, m.f), p = CCE.path(m.f, m.t, r.par);
        st.board[m.f] = 0; st.board[m.t] = seat + 1;
        return p;
      };
      const myTurn = () => T && T.mine() && !anim;
      function select(c) {
        sel = c; par = null; dests = []; prev = null; hov = -1; tchPrev = -1;
        if (c >= 0) { const r = CCE.reach(S, c); dests = r.dest; par = r.par; snd.pop(); }
        updateStatus(); dirty = true;
      }
      function tryMove(to) {
        const m = { f: sel, t: to };
        if (!T.submit(m)) return false;
        sel = -1; dests = []; prev = null; hov = -1; tchPrev = -1; drag = null;
        return true;
      }
      function onDown(e) {
        kbd = false;
        if (!T) return;
        const p = cv.toLocal(e);
        if (!myTurn()) return;
        const c = hit(p.x, p.y);
        if (c < 0) { if (sel >= 0) select(-1); return; }
        if (S.board[c] === me + 1) {
          if (c === sel && e.pointerType === 'mouse') { select(-1); return; }
          select(c);
          drag = { c, x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, id: e.pointerId };
          try { cvs.setPointerCapture(e.pointerId); } catch (x) {}
          return;
        }
        if (sel >= 0 && dests.includes(c)) {
          const p2 = CCE.path(sel, c, par);
          if (e.pointerType !== 'mouse' && p2.length > 2 && tchPrev !== c) { tchPrev = c; prev = p2; hov = c; updateStatus(); dirty = true; return; }
          tryMove(c);
        } else if (sel >= 0) select(-1);
      }
      function onMove(e) {
        const p = cv.toLocal(e);
        if (drag && e.pointerId === drag.id) {
          drag.x = p.x; drag.y = p.y;
          if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 7) drag.moved = true;
          if (drag.moved) {
            const c = hit(p.x, p.y, D * .7);
            hov = c >= 0 && dests.includes(c) ? c : -1;
            prev = hov >= 0 ? CCE.path(sel, hov, par) : null;
            updateStatus(); dirty = true;
          }
          return;
        }
        if (sel >= 0 && e.pointerType === 'mouse' && myTurn()) {
          const c = hit(p.x, p.y);
          const nh = c >= 0 && dests.includes(c) ? c : -1;
          if (nh !== hov) { hov = nh; prev = nh >= 0 ? CCE.path(sel, nh, par) : null; updateStatus(); dirty = true; }
          cvs.style.cursor = nh >= 0 || (c >= 0 && S.board[c] === me + 1) ? 'pointer' : '';
        } else if (e.pointerType === 'mouse' && myTurn()) {
          const c = hit(p.x, p.y);
          cvs.style.cursor = c >= 0 && S.board[c] === me + 1 ? 'pointer' : '';
        }
      }
      function onUp(e) {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag;
        drag = null;
        try { cvs.releasePointerCapture(e.pointerId); } catch (x) {}
        if (d.moved) {
          const c = hit(d.x, d.y, D * .7);
          if (c >= 0 && dests.includes(c) && myTurn()) tryMove(c);
          else { prev = null; hov = -1; updateStatus(); }
        }
        dirty = true;
      }
      api.on(cvs, 'pointerdown', onDown);
      api.on(cvs, 'pointermove', onMove);
      api.on(cvs, 'pointerup', onUp);
      api.on(cvs, 'pointercancel', onUp);
      api.on(cvs, 'pointerleave', () => { if (!drag && hov >= 0 && sel >= 0) { hov = -1; prev = null; updateStatus(); dirty = true; } });
      api.on(cvs, 'contextmenu', e => e.preventDefault());

      const NAV = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      api.on(window, 'keydown', e => {
        if (!T || !T.state || e.target.closest && e.target.closest('input,textarea')) return;
        if (NAV[e.key] && myTurn()) {
          e.preventDefault(); kbd = true;
          if (kc < 0) { kc = sel >= 0 ? sel : S.pos[me][0]; dirty = true; snd.tick(0); return; }
          const [dx, dy] = NAV[e.key];
          let b = -1, bs = 1e9;
          for (let j = 0; j < CCE.N; j++) {
            if (j === kc) continue;
            const vx = sx[j] - sx[kc], vy = sy[j] - sy[kc], len = Math.hypot(vx, vy);
            if (len > D * 3.2) continue;
            const cs = (vx * dx + vy * dy) / len;
            if (cs < .72) continue;
            const sc = len * (1.5 - cs);
            if (sc < bs) { bs = sc; b = j; }
          }
          if (b >= 0) { kc = b; if (sel >= 0 && dests.includes(kc)) { hov = kc; prev = CCE.path(sel, kc, par); } else { hov = -1; prev = null; } updateStatus(); dirty = true; snd.step(); }
        } else if ((e.key === 'Enter' || e.key === ' ') && myTurn() && kc >= 0) {
          e.preventDefault(); kbd = true;
          if (S.board[kc] === me + 1) select(kc === sel ? -1 : kc);
          else if (sel >= 0 && dests.includes(kc)) tryMove(kc);
        } else if (e.key === 'Backspace' && sel >= 0) select(-1);
        else if (e.key === 'Tab' && myTurn() && kbd) {
          e.preventDefault();
          const mine = S.pos[me], i = mine.indexOf(kc);
          kc = mine[(i + 1) % mine.length]; dirty = true;
        }
      });

      function chips() {
        if (!T || !T.state) { K.setChips([]); return; }
        const cur = S.over ? -1 : S.turn;
        K.setChips(S.pos.map((_, s) => {
          const st = CCE.standing(S, s), seat = T.seats[s] || {};
          const far = initialSum(s);
          const prog = clamp(1 - (st.d - 20) / Math.max(1, far - 20), 0, 1);
          return { name: (seat.name || 'Player') + (seat.kind === 'me' && T.mode !== 'solo' ? ' (you)' : ''), color: MCOL[s][1], on: s === cur, think: s === cur && seat.kind === 'bot' && !S.over, info: `${st.k}/10 home${S.done.includes(s) ? ' <em>finished</em>' : ''}`, bar: prog, off: false };
        }));
      }
      const initSum = {};
      function initialSum(s) { const g = S.goal[s]; return initSum[g] || (initSum[g] = CCE.PT[(g + 3) % 6].reduce((a, c) => a + CCE.DIST[g][c], 0)); }
      function updateStatus() {
        if (!T || !T.state) return;
        if (S.over) {
          const w = S.winner;
          K.status(w < 0 ? 'No one can move' : (w === me ? 'You win!' : (T.seats[w].name + ' wins')), w === me ? 'good' : 'bad');
          return;
        }
        const s = S.turn, seat = T.seats[s];
        if (seat.kind === 'me') {
          if (T.pending) return K.status('Sending move…', '');
          if (anim) return K.status('', '');
          if (prev && prev.length > 1) {
            const hops = prev.length - 1, step = hops === 1 && CCE.NB.subarray(prev[0] * 6, prev[0] * 6 + 6).includes(prev[1]);
            return K.status(step ? 'Step here' : `Jump chain · ${hops} ${hops === 1 ? 'hop' : 'hops'}` + (tchPrev >= 0 ? ' · tap again to move' : ''), 'turn');
          }
          K.status(sel >= 0 ? 'Choose a lit hole' : 'Your move', 'turn');
        } else K.status(seat.kind === 'bot' ? `${seat.name} is thinking…` : `Waiting for ${seat.name}…`, '');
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

      function startAnim(seat, path, mine) {
        const hop = mine ? 175 : 135;
        anim = { seat, path, t0: performance.now(), hop, end: performance.now() + hop * (path.length - 1) + 120, to: path[path.length - 1], last: 0 };
        dirty = true;
      }
      function winFx(seat) {
        parts = [];
        const cells = CCE.PT[S.goal[seat]];
        for (let i = 0; i < 44; i++) {
          const c = cells[i % cells.length];
          parts.push({ x: sx[c], y: sy[c], vx: (Math.random() - .5) * 340, vy: -200 - Math.random() * 380, s: i % S.n, r: .45 + Math.random() * .4, t: 0 });
        }
      }
      function showEnd() {
        if (shown || !T || !T.state) return;
        shown = true;
        const rk = CCE.ranking(S), w = S.winner, mineWin = w === me;
        if (T.mode === 'solo') { if (mineWin) { streak++; api.submit(streak); } else streak = 0; api.score(streak); }
        if (w >= 0) winFx(w);
        snd[mineWin ? 'win' : 'lose']();
        const list = rk.map((r, i) => `${i + 1}. ${esc(T.seats[r.s].name)}${r.s === me && T.mode !== 'solo' ? ' (you)' : ''} · ${r.k}/10 home`).join('<br>');
        const host = T.mode === 'host', guest = T.mode === 'guest';
        api.timeout(() => {
          if (!T || !T.over) return;
          api.overlay({
            kicker: mineWin ? 'Victory' : 'Game over',
            title: w < 0 ? 'Stalemate' : mineWin ? 'You win!' : esc(T.seats[w].name) + ' wins',
            text: list,
            button: host || T.mode === 'solo' ? (host ? 'Rematch' : 'Play again') : 'Ask rematch',
            onAction: () => { if (guest) api.net.send({ t: 'rq' }); else T.again(); },
            secondary: host ? 'Lobby' : guest ? 'Leave' : 'Menu',
            onSecondary: () => { if (host) T.online(); else { T.leave(); K.showMenu(true); K.netText(null); } }
          });
        }, 650);
      }
      const hooks = {
        begin(t) {
          T = t; S = t.state; anim = null; sel = -1; dests = []; prev = null; hov = -1; tchPrev = -1; drag = null; parts = []; pendingOver = false; shown = false; kc = -1;
          trail = null;
          layout(); chips(); buttons(); updateStatus();
          if (t.mode !== 'solo') api.score('—'); else api.score(streak);
          K.netText(t.mode === 'solo' ? null : [api.net.connected, 'Online']);
          dirty = true; K.showMenu(false);
        },
        moved(seat, m, info, t) {
          const p = pathFor(S, seat, m);
          sel = -1; dests = []; prev = null; hov = -1; tchPrev = -1; drag = null; kc = -1;
          startAnim(seat, p, T.seats[seat].kind === 'me');
          trail = { seat, path: p };
          if (info.passes.length) api.toast(info.passes.map(q => T.seats[q].name).join(', ') + ' cannot move and passes');
          chips(); updateStatus();
        },
        over(t) { pendingOver = true; if (!anim) { pendingOver = false; showEnd(); } chips(); updateStatus(); buttons(); },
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
        net(t) { K.netText([api.net.connected, api.net.connected ? 'Online' + (api.net.role === 'guest' && api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : 'Reconnecting…']); }
      };
      const tb = makeTable(api, G, hooks, { cfg, room: { title: 'Chinese Checkers', sizes: [2, 3, 4, 6], defaultSize: 4, min: 2, max: 6, bots: true } });
      T = tb;

      let lastDraw = 0;
      api.loop((dt, t) => {
        tb.tick();
        const now = performance.now();
        if (anim) {
          const el = now - anim.t0, seg = Math.min(anim.path.length - 2, Math.floor(el / anim.hop));
          const lim = Math.min(anim.path.length - 1, Math.floor(el / anim.hop));
          while (anim.last < lim) {
            anim.last++;
            const a = anim.path[anim.last - 1], b = anim.path[anim.last];
            if (CCE.NB.subarray(a * 6, a * 6 + 6).includes(b)) snd.step(); else snd.glass(anim.last);
          }
          if (now >= anim.end) { anim = null; if (pendingOver) { pendingOver = false; showEnd(); } updateStatus(); buttons(); }
          dirty = true;
        }
        const live = sel >= 0 || parts.length || (tb.state && !S.over && tb.mine());
        if (!dirty && !live) return;
        if (!dirty && now - lastDraw < 33) return;
        lastDraw = now;
        dirty = false;
        draw(now, dt);
      });

      function draw(now, dt) {
        ctx.clearRect(0, 0, W, HT);
        if (!bg) return;
        ctx.drawImage(bg, 0, 0, W, HT);
        const my = T && T.state && T.mine() && !S.over;
        const pulse = .5 + .5 * Math.sin(now / 260);
        if (my) {
          const g = S.goal[me];
          ctx.fillStyle = rgba(MCOL[me][1], .1 + .06 * pulse);
          for (const c of CCE.PT[g]) { ctx.beginPath(); ctx.arc(sx[c], sy[c], D * .5, 0, 7); ctx.fill(); }
        }
        if (trail && !anim) {
          const p = trail.path;
          ctx.strokeStyle = rgba(MCOL[trail.seat][1], .55); ctx.lineWidth = 3; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
          ctx.beginPath(); p.forEach((c, i) => i ? ctx.lineTo(sx[c], sy[c]) : ctx.moveTo(sx[c], sy[c])); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = rgba(MCOL[trail.seat][1], .8); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(sx[p[0]], sy[p[0]], D * .31, 0, 7); ctx.stroke();
        }
        if (sel >= 0) {
          ctx.strokeStyle = rgba(MCOL[me][1], .95); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx[sel], sy[sel], D * .44 + pulse * 2, 0, 7); ctx.stroke();
          for (const d of dests) {
            const hv = d === hov;
            ctx.fillStyle = rgba(MCOL[me][1], hv ? .72 : .3 + .12 * pulse);
            ctx.beginPath(); ctx.arc(sx[d], sy[d], D * (hv ? .33 : .26), 0, 7); ctx.fill();
            ctx.strokeStyle = rgba('#ffffff', hv ? .95 : .6); ctx.lineWidth = 2; ctx.stroke();
          }
          if (prev && prev.length > 1) {
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 7;
            ctx.beginPath(); prev.forEach((c, i) => i ? ctx.lineTo(sx[c], sy[c]) : ctx.moveTo(sx[c], sy[c])); ctx.stroke();
            ctx.strokeStyle = MCOL[me][1]; ctx.lineWidth = 4;
            ctx.beginPath(); prev.forEach((c, i) => i ? ctx.lineTo(sx[c], sy[c]) : ctx.moveTo(sx[c], sy[c])); ctx.stroke();
            for (let i = 1; i < prev.length; i++) {
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx[prev[i]], sy[prev[i]], 6.5, 0, 7); ctx.fill();
              ctx.fillStyle = MCOL[me][1]; ctx.beginPath(); ctx.arc(sx[prev[i]], sy[prev[i]], 4, 0, 7); ctx.fill();
            }
          }
        }
        for (let i = 0; i < CCE.N; i++) {
          const v = S.board[i];
          if (!v) continue;
          if (anim && anim.to === i) continue;
          if (drag && drag.moved && sel === i) continue;
          if (i === sel) { drawMarble(v - 1, sx[i], sy[i] - 5, 1.1); continue; }
          drawMarble(v - 1, sx[i], sy[i]);
        }
        if (sel >= 0 && prev && prev.length > 1 && !(drag && drag.moved)) drawMarble(me, sx[prev[prev.length - 1]], sy[prev[prev.length - 1]], 1, .5);
        if (drag && drag.moved) drawMarble(me, drag.x, drag.y - 6, 1.15);
        if (kbd && kc >= 0 && my) {
          ctx.strokeStyle = '#6c5ce7'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(sx[kc], sy[kc], D * .47, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        }
        if (anim) {
          const el = now - anim.t0, f = el / anim.hop, i = Math.min(anim.path.length - 2, Math.max(0, Math.floor(f))), u = clamp(f - i, 0, 1) , e = ease(u);
          const a = anim.path[i], b = anim.path[Math.min(i + 1, anim.path.length - 1)];
          const jump = !CCE.NB.subarray(a * 6, a * 6 + 6).includes(b);
          const x = sx[a] + (sx[b] - sx[a]) * e, y = sy[a] + (sy[b] - sy[a]) * e - Math.sin(Math.PI * u) * (jump ? D * .62 : D * .14);
          ctx.fillStyle = 'rgba(40,20,5,.28)';
          ctx.beginPath(); ctx.ellipse(sx[a] + (sx[b] - sx[a]) * e, sy[a] + (sy[b] - sy[a]) * e + RM * .72, RM * .8, RM * .32, 0, 0, 7); ctx.fill();
          drawMarble(anim.seat, x, y, 1.06);
        }
        if (parts.length) {
          for (const p of parts) {
            p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.y > HT - 30) { p.y = HT - 30; p.vy *= -.55; p.vx *= .9; }
            drawMarble(p.s, p.x, p.y, p.r);
          }
          parts = parts.filter(p => p.t < 3.2);
        }
      }

      layout();
      hooks.menu();
      K.showMenu(true);
      K.setBtns([]);
      if (api.net.invite) { K.showMenu(false); tb.online(); }
      return { destroy() {} };
    }
  });

  Ameplay.covers['chinese-checkers'] = (() => {
    const D = 17, cx = 200, cy = 152, out = [];
    for (let z = -8; z <= 8; z++) for (let x = -8; x <= 8; x++) {
      const y = -x - z;
      if (!((x >= -4 && y >= -4 && z >= -4) || (x <= 4 && y <= 4 && z <= 4))) continue;
      const k = z <= -5 ? 0 : x >= 5 ? 1 : y <= -5 ? 2 : z >= 5 ? 3 : x <= -5 ? 4 : y >= 5 ? 5 : -1;
      const px = cx + D * (x + z / 2) * 1.18, py = cy + D * .866 * z * 1.18;
      out.push(k < 0 ? `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.2" fill="#2a1a0c" opacity=".55"/>` : `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="7.4" fill="url(#cc-g${k})"/><circle cx="${(px - 2.2).toFixed(1)}" cy="${(py - 2.4).toFixed(1)}" r="2.1" fill="#fff" opacity=".75"/>`);
    }
    const defs = MCOL.map((m, i) => `<radialGradient id="cc-g${i}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="${m[1]}"/><stop offset="1" stop-color="${mixc(m[1], 0, .55)}"/></radialGradient>`).join('');
    return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="cc-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8c18a"/><stop offset="1" stop-color="#b9854a"/></linearGradient>${defs}</defs><rect width="400" height="300" fill="url(#cc-bg)"/>${out.join('')}</svg>`;
  })();
})();
