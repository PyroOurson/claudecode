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
  const QDE = (() => {
    const SZ = 9;
    const STARTS = [[8, 4], [0, 4], [4, 0], [4, 8]];
    const SIDES = ['bottom', 'top', 'left', 'right'];
    const ORDER = { 2: [0, 1], 3: [0, 2, 1], 4: [0, 2, 1, 3] };
    const WALLS = { 2: 10, 3: 6, 4: 5 };
    const DR = [-1, 1, 0, 0], DC = [0, 0, -1, 1];

    function setup(o) {
      const n = Math.max(2, Math.min(4, +o.n || 2));
      return { n };
    }
    function init(s) {
      const sides = ORDER[s.n];
      return {
        n: s.n, side: sides, pos: sides.map(k => STARTS[k].slice()), walls: Array(s.n).fill(WALLS[s.n]),
        hw: new Uint8Array(64), vw: new Uint8Array(64), turn: 0, over: false, winner: -1, count: 0, last: null
      };
    }
    function clone(st) {
      return { ...st, pos: st.pos.map(p => p.slice()), walls: st.walls.slice(), hw: st.hw.slice(), vw: st.vw.slice() };
    }
    function blocked(st, r, c, d) {
      const nr = r + DR[d], nc = c + DC[d];
      if (nr < 0 || nc < 0 || nr >= SZ || nc >= SZ) return true;
      const { hw, vw } = st;
      if (d === 0) return (c > 0 && hw[(r - 1) * 8 + c - 1] === 1) || (c < 8 && hw[(r - 1) * 8 + c] === 1);
      if (d === 1) return (c > 0 && hw[r * 8 + c - 1] === 1) || (c < 8 && hw[r * 8 + c] === 1);
      if (d === 2) return (r > 0 && vw[(r - 1) * 8 + c - 1] === 1) || (r < 8 && vw[r * 8 + c - 1] === 1);
      return (r > 0 && vw[(r - 1) * 8 + c] === 1) || (r < 8 && vw[r * 8 + c] === 1);
    }
    const goalAt = (st, s, r, c) => {
      const k = st.side[s];
      return k === 0 ? r === 0 : k === 1 ? r === 8 : k === 2 ? c === 8 : c === 0;
    };
    function occupied(st, r, c) {
      for (let i = 0; i < st.n; i++) if (st.pos[i][0] === r && st.pos[i][1] === c) return true;
      return false;
    }
    function moves(st, s) {
      const [r, c] = st.pos[s], out = [];
      for (let d = 0; d < 4; d++) {
        if (blocked(st, r, c, d)) continue;
        const nr = r + DR[d], nc = c + DC[d];
        if (!occupied(st, nr, nc)) { out.push([nr, nc]); continue; }
        if (!blocked(st, nr, nc, d) && !occupied(st, nr + DR[d], nc + DC[d])) { out.push([nr + DR[d], nc + DC[d]]); continue; }
        for (const e of d < 2 ? [2, 3] : [0, 1]) {
          if (blocked(st, nr, nc, e)) continue;
          const kr = nr + DR[e], kc = nc + DC[e];
          if (!occupied(st, kr, kc)) out.push([kr, kc]);
        }
      }
      return out;
    }
    const dq = new Int16Array(81), dd = new Int16Array(81);
    function dist(st, s, from) {
      const [sr, sc] = from || st.pos[s], seen = new Uint8Array(81);
      let h = 0, t = 0;
      dq[t] = sr * 9 + sc; dd[t++] = 0; seen[sr * 9 + sc] = 1;
      while (h < t) {
        const i = dq[h], d0 = dd[h++], r = (i / 9) | 0, c = i % 9;
        if (goalAt(st, s, r, c)) return d0;
        for (let d = 0; d < 4; d++) {
          if (blocked(st, r, c, d)) continue;
          const j = (r + DR[d]) * 9 + c + DC[d];
          if (seen[j]) continue;
          seen[j] = 1; dq[t] = j; dd[t++] = d0 + 1;
        }
      }
      return -1;
    }
    function pathOf(st, s) {
      const [sr, sc] = st.pos[s], seen = new Int16Array(81).fill(-1), q = [sr * 9 + sc];
      seen[q[0]] = q[0];
      for (let h = 0; h < q.length; h++) {
        const i = q[h], r = (i / 9) | 0, c = i % 9;
        if (goalAt(st, s, r, c)) {
          const p = [[r, c]];
          let x = i;
          while (seen[x] !== x) { x = seen[x]; p.unshift([(x / 9) | 0, x % 9]); }
          return p;
        }
        for (let d = 0; d < 4; d++) {
          if (blocked(st, r, c, d)) continue;
          const j = (r + DR[d]) * 9 + c + DC[d];
          if (seen[j] >= 0) continue;
          seen[j] = i; q.push(j);
        }
      }
      return [];
    }
    function wallFree(st, h, r, c) {
      if (r < 0 || c < 0 || r > 7 || c > 7) return false;
      const i = r * 8 + c;
      if (h) return !st.hw[i] && !st.vw[i] && !(c > 0 && st.hw[i - 1]) && !(c < 7 && st.hw[i + 1]);
      return !st.vw[i] && !st.hw[i] && !(r > 0 && st.vw[i - 8]) && !(r < 7 && st.vw[i + 8]);
    }
    function wallOk(st, s, h, r, c) {
      if (!wallFree(st, h, r, c)) return false;
      const a = h ? st.hw : st.vw;
      a[r * 8 + c] = 1;
      let ok = true;
      for (let i = 0; i < st.n && ok; i++) if (dist(st, i) < 0) ok = false;
      a[r * 8 + c] = 0;
      return ok;
    }
    function why(st, s, h, r, c) {
      if (st.walls[s] <= 0) return 'none';
      if (r < 0 || c < 0 || r > 7 || c > 7) return 'out';
      if (!wallFree(st, h, r, c)) return 'overlap';
      return wallOk(st, s, h, r, c) ? '' : 'block';
    }
    function legal(st, m) {
      if (st.over || !m) return false;
      const s = st.turn;
      if (m.w) return st.walls[s] > 0 && (m.w === 'h' || m.w === 'v') && Number.isInteger(m.r) && Number.isInteger(m.c) && wallOk(st, s, m.w === 'h', m.r, m.c);
      return Number.isInteger(m.r) && Number.isInteger(m.c) && moves(st, s).some(x => x[0] === m.r && x[1] === m.c);
    }
    function apply(st, m) {
      const s = st.turn;
      if (m.w) {
        (m.w === 'h' ? st.hw : st.vw)[m.r * 8 + m.c] = 1;
        st.walls[s]--;
      } else {
        st.pos[s] = [m.r, m.c];
        if (goalAt(st, s, m.r, m.c)) { st.over = true; st.winner = s; }
      }
      st.count++; st.last = m;
      if (!st.over) st.turn = (s + 1) % st.n;
      return { passes: [] };
    }
    function allWalls(st) {
      const out = [];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        if (wallFree(st, true, r, c)) out.push({ w: 'h', r, c });
        if (wallFree(st, false, r, c)) out.push({ w: 'v', r, c });
      }
      return out;
    }
    function candWalls(st, s) {
      const near = new Uint8Array(64), cand = [];
      for (let o = 0; o < st.n; o++) {
        if (o === s) continue;
        const p = pathOf(st, o);
        for (let i = 0; i < Math.min(p.length, 6); i++) {
          const [r, c] = p[i];
          for (let dr = -1; dr <= 0; dr++) for (let dc = -1; dc <= 0; dc++) {
            const rr = r + dr, cc = c + dc;
            if (rr >= 0 && cc >= 0 && rr < 8 && cc < 8) near[rr * 8 + cc] = 1;
          }
        }
      }
      for (let i = 0; i < 64; i++) {
        if (!near[i]) continue;
        const r = (i / 8) | 0, c = i % 8;
        if (wallFree(st, true, r, c)) cand.push({ w: 'h', r, c });
        if (wallFree(st, false, r, c)) cand.push({ w: 'v', r, c });
      }
      return cand;
    }
    let WV = .12;
    function evalFor(st, s) {
      const ds = dist(st, s);
      let mn = 99, sum = 0;
      for (let o = 0; o < st.n; o++) {
        if (o === s) continue;
        const d = dist(st, o);
        sum += d; if (d < mn) mn = d;
      }
      const oth = sum / (st.n - 1);
      let wl = st.walls[s];
      let ow = 0;
      for (let o = 0; o < st.n; o++) if (o !== s) ow += st.walls[o];
      return (st.n === 2 ? oth : .6 * mn + .4 * oth) * 1.0 - ds * 1.15 + WV * (wl - ow / (st.n - 1));
    }
    function options(st, s, wallCap) {
      const out = [];
      for (const [r, c] of moves(st, s)) out.push({ r, c });
      if (st.walls[s] > 0) {
        let cand = candWalls(st, s);
        const base = [];
        for (const w of cand) {
          if (!wallOk(st, s, w.w === 'h', w.r, w.c)) continue;
          base.push(w);
        }
        out.push(...base);
      }
      return out;
    }
    const QD_WALL = 1.5, QD_MS = 1300, QD_BACK = [];
    function tryApply(st, s, m) {
      const sv = { pos: st.pos[s], walls: st.walls[s], turn: st.turn, over: st.over, winner: st.winner };
      if (m.w) { (m.w === 'h' ? st.hw : st.vw)[m.r * 8 + m.c] = 1; st.walls[s]--; }
      else { st.pos[s] = [m.r, m.c]; if (goalAt(st, s, m.r, m.c)) { st.over = true; st.winner = s; } }
      return sv;
    }
    function untry(st, s, m, sv) {
      if (m.w) (m.w === 'h' ? st.hw : st.vw)[m.r * 8 + m.c] = 0;
      st.pos[s] = sv.pos; st.walls[s] = sv.walls; st.turn = sv.turn; st.over = sv.over; st.winner = sv.winner;
    }
    function valueAfter(st, s, m) {
      const sv = tryApply(st, s, m);
      const v = st.over ? 1e3 : evalFor(st, s);
      untry(st, s, m, sv);
      return v;
    }
    function* think(st, level) {
      const s = st.turn, n = st.n, t0 = performance.now();
      WV = level === 'hardest' && n === 2 ? QD_WALL : .12;
      const opts = options(st, s);
      if (!opts.length) return null;
      const mv = opts.filter(o => !o.w);
      if (level === 'easy') {
        const dme = dist(st, s);
        const best = mv.map(m => [dist(st, s, [m.r, m.c]), m]).sort((a, b) => a[0] - b[0]);
        if (Math.random() < .25 && st.walls[s] > 0 && opts.length > mv.length) {
          const ws = opts.filter(o => o.w);
          return ws[Math.random() * ws.length | 0];
        }
        if (Math.random() < .1) return mv[Math.random() * mv.length | 0];
        return best.length ? best[0][1] : opts[0];
      }
      const sc = [];
      for (let i = 0; i < opts.length; i++) {
        sc.push([valueAfter(st, s, opts[i]) + Math.random() * .02, opts[i]]);
        if ((i & 15) === 15) yield;
      }
      sc.sort((a, b) => b[0] - a[0]);
      if (sc[0][0] >= 1e3) return sc[0][1];
      const hardest = level === 'hardest';
      if (hardest) level = 'hard';
      if (level === 'normal' || sc.length === 1) {
        const top = sc[0];
        if (level === 'normal' && n === 2 && Math.random() < .12) {
          const m2 = sc.filter(x => !x[1].w);
          if (m2.length) return m2[0][1];
        }
        return top[1];
      }
      const K = Math.min(n === 2 ? (hardest ? 12 : 10) : 6, sc.length), bk = hardest && QD_BACK[s], back = bk && bk.n === st.count - n ? bk.p : null;
      let best = sc[0][1], bv = -Infinity;
      for (let k = 0; k < K; k++) {
        const m = sc[k][1], sv = tryApply(st, s, m);
        let v;
        if (st.over) v = 1e3;
        else if (n === 2 && hardest) {
          const o = 1 - s;
          st.turn = o;
          const rs = options(st, o).map(x => [valueAfter(st, o, x), x]).sort((a, b) => b[0] - a[0]).slice(0, 9);
          if (!rs.length) v = evalFor(st, s);
          else {
            v = Infinity;
            for (const [, r] of rs) {
              const sv2 = tryApply(st, o, r);
              let x;
              if (st.over) x = -1e3 - 4;
              else {
                st.turn = s;
                const deep = performance.now() - t0 < QD_MS * .6, mine = options(st, s).map(q => [valueAfter(st, s, q), q]).sort((a, b) => b[0] - a[0]).slice(0, 8);
                x = mine.length ? -Infinity : evalFor(st, s);
                for (const [, mm] of mine) {
                  const sv3 = tryApply(st, s, mm);
                  let y;
                  if (st.over) y = 1e3 + 3;
                  else { st.turn = o; y = -nmq(st, o, deep ? 3 : 1, -v, -Math.max(x, bv - 1)); }
                  untry(st, s, mm, sv3);
                  if (y > x) x = y;
                  if (x >= v) break;
                  if (deep) yield;
                }
              }
              untry(st, o, r, sv2);
              if (x < v) v = x;
              if (v <= bv - 1) break;
              yield;
            }
          }
        }
        else if (n === 2) {
          st.turn = 1 - s;
          v = -nmq(st, 1 - s, level === 'hard' ? 3 : 1, -Infinity, Infinity);
        } else {
          const stack = [];
          for (let q = 1; q < n; q++) {
            const o = (s + q) % n;
            st.turn = o;
            const oo = options(st, o);
            let bo = null, bvv = -Infinity;
            for (const x of oo) { const vv = valueAfter(st, o, x); if (vv > bvv) { bvv = vv; bo = x; } }
            if (!bo) continue;
            const sv2 = tryApply(st, o, bo);
            stack.push([o, bo, sv2]);
            if (st.over) break;
          }
          v = st.over && st.winner !== s ? -1e3 : evalFor(st, s);
          while (stack.length) { const [o, bo, sv2] = stack.pop(); untry(st, o, bo, sv2); }
        }
        untry(st, s, m, sv);
        v += Math.random() * .02;
        if (back && !m.w && m.r === back[0] && m.c === back[1]) v -= .8;
        if (v > bv) { bv = v; best = m; }
        yield;
        if (hardest && performance.now() - t0 > QD_MS) break;
      }
      if (hardest) QD_BACK[s] = best.w ? null : { n: st.count, p: st.pos[s].slice() };
      return best;
    }
    function nmq(st, s, d, al, be) {
      if (st.over) return st.winner === s ? 1e3 + d : -1e3 - d;
      if (d === 0) return evalFor(st, s);
      const opts = options(st, s);
      if (!opts.length) return evalFor(st, s);
      const sc = opts.map(o => [valueAfter(st, s, o), o]).sort((a, b) => b[0] - a[0]).slice(0, d >= 2 ? 8 : 6);
      let best = -Infinity;
      for (const [, m] of sc) {
        const sv = tryApply(st, s, m);
        st.turn = 1 - s;
        const v = -nmq(st, 1 - s, d - 1, -be, -al);
        untry(st, s, m, sv);
        if (v > best) best = v;
        if (v > al) al = v;
        if (al >= be) break;
      }
      return best;
    }
    return { SZ, STARTS, SIDES, ORDER, WALLS, setup, init, clone, blocked, moves, dist, pathOf, wallFree, wallOk, why, legal, apply, allWalls, think, evalFor, goalAt, occupied };
  })();
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mixc = (hex, to, t) => { const a = rgb(hex); return `rgb(${a.map(v => Math.round(v + (to - v) * t)).join(',')})`; };

  const QCOL = [['Red', '#d9453b'], ['Blue', '#2f6fdb'], ['Green', '#2da35a'], ['Gold', '#e0a014']];
  const QD_RULES = `<ul>
<li>Be the first to reach the opposite side of the board with your pawn.</li>
<li>On your turn you either move your pawn one square (up, down, left, right) or place one wall. Walls are two squares long and cannot be moved.</li>
<li>Pawns and walls block movement. If a pawn stands next to yours you may jump over it. If a wall is behind that pawn, you may step diagonally around it instead.</li>
<li>You may never wall a pawn in completely: every pawn always keeps at least one path to its goal.</li>
<li>Click a highlighted square to move. Point at a groove between squares to see a wall, <kbd>R</kbd> turns it, click to place it. On a phone use the Wall button, drag to aim and press the check mark.</li>
<li>2 players get 10 walls each, 3 players 6 each and 4 players 5 each.</li>
</ul>`;
  const QD_WHY = {
    none: 'You have no walls left',
    overlap: 'A wall is already there',
    block: 'A pawn would have no path to its goal',
    out: 'Outside the board'
  };
  const KROT = [0, 2, 3, 1];

  Ameplay.register({
    id: 'quoridor',
    title: 'Quoridor',
    category: 'Board',
    tint: '#c9843a',
    blurb: 'Race your pawn across the board while dropping walls to slow your rivals, but never trap them completely. 2 to 4 players, bots or online.',
    help: 'Click a dot to move · point at a groove and click to build a wall · <kbd>W</kbd> wall mode · <kbd>R</kbd> turn the wall · arrows + <kbd>Enter</kbd>',
    better: 'high',
    format: v => v + (v === 1 ? ' win' : ' wins'),
    width: 960,
    engine: { QDE },
    icon: '<svg viewBox="0 0 64 64" fill="currentColor"><rect x="8" y="8" width="14" height="14" rx="3" opacity=".35"/><rect x="25" y="8" width="14" height="14" rx="3" opacity=".35"/><rect x="42" y="8" width="14" height="14" rx="3" opacity=".35"/><rect x="8" y="42" width="14" height="14" rx="3" opacity=".35"/><rect x="42" y="42" width="14" height="14" rx="3" opacity=".35"/><rect x="6" y="24.5" width="31" height="6" rx="3"/><rect x="42" y="25" width="6" height="30" rx="3" opacity=".7"/><circle cx="32" cy="48" r="8"/></svg>',
    css: kitCss('.gm-quoridor') + `
.gm-quoridor .gk-board canvas{border-radius:20px;background:transparent}
.gm-quoridor .qd-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:10px;border-radius:16px;background:var(--sunk)}
.gm-quoridor .qd-ctl .seg{flex:none}
.gm-quoridor .qd-ctl .seg button{padding:8px 14px}
.gm-quoridor .qd-btn{width:38px;height:36px;border-radius:10px;border:0;background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(31,29,43,.12),0 4px 10px -6px rgba(31,29,43,.4);cursor:pointer;display:grid;place-items:center;transition:transform .15s,opacity .2s}
.gm-quoridor .qd-btn:hover{transform:translateY(-1px)}
.gm-quoridor .qd-btn:active{transform:scale(.93)}
.gm-quoridor .qd-btn:disabled{opacity:.35;pointer-events:none}
.gm-quoridor .qd-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.gm-quoridor .qd-btn.ok{background:var(--good);color:#fff;width:auto;padding:0 12px;font:900 13px var(--sans);gap:4px;display:inline-flex;align-items:center}
.gm-quoridor .qd-note{flex:1 1 100%;text-align:center;font-size:12px;font-weight:800;color:var(--muted)}
`,
    mount(root, api) {
      const W = 680, HT = 680, CS = 56, GP = 12, PT = CS + GP, M = 40;
      const snd = sounds(api);
      const K = mountKit(root, api, {
        title: 'Quoridor', kicker: 'Board game', rules: QD_RULES, square: false,
        blurb: 'Wall them in, run for the line, and never get trapped yourself.',
        opts: [
          { key: 'n', label: 'Players vs bots', vals: [[2, '2'], [3, '3'], [4, '4']], def: 2 },
          { key: 'level', label: 'Bot level', vals: LEVELS, def: 'normal' },
          { key: 'hint', label: 'Show my shortest path', vals: [['off', 'Off'], ['on', 'On']], def: 'off' }
        ]
      });
      const cv = api.canvas(W, HT, K.board), ctx = cv.ctx, cvs = cv.canvas;
      const ctl = h('div', 'qd-ctl');
      ctl.innerHTML = `<div class="seg" role="radiogroup"><button type="button" role="radio" data-m="move" aria-checked="true">Move</button><button type="button" role="radio" data-m="wall" aria-checked="false">Wall</button></div><button type="button" class="qd-btn" data-c="rot" aria-label="Turn wall" title="Turn wall (R)"><svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg></button><button type="button" class="qd-btn ok" data-c="ok" hidden><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Place</button><button type="button" class="qd-btn" data-c="no" aria-label="Cancel" title="Cancel" hidden><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      K.side.insertBefore(ctl, K.chips.nextSibling);
      const btnOk = ctl.querySelector('[data-c="ok"]'), btnNo = ctl.querySelector('[data-c="no"]'), btnRot = ctl.querySelector('[data-c="rot"]');
      const G = {
        setup: QDE.setup, init: QDE.init, clone: QDE.clone, legal: QDE.legal, apply: QDE.apply, think: QDE.think,
        cur: st => st.turn,
        anyMove: st => { const m = QDE.moves(st, st.turn)[0]; return m ? { r: m[0], c: m[1] } : null; },
        seatCount: (hum, size, bots) => clamp(bots ? Math.max(size, hum) : hum, 2, 4)
      };
      const cfg = () => ({ n: K.opt.n, level: K.opt.level });
      let S = QDE.init(QDE.setup({ n: 2 })), T = null, me = 0, dirty = true, bgc = null, kr = 0;
      let mode = 'move', ori = null, hov = null, stage = null, kc = null, kbOn = false, anim = null, owner = new Int8Array(128).fill(-1), pp = [], streak = 0, shown = false, wrong = 0, cache = null, drag = false;

      const rc = (k, r, c) => { for (let i = 0; i < k; i++) { const t = r; r = c; c = 8 - t; } return [r, c]; };
      const rw = (k, w, r, c) => {
        for (let i = 0; i < k; i++) { const a = c + 1, b = 9 - (r + 1); w = w === 'h' ? 'v' : 'h'; r = a - 1; c = b - 1; }
        return [w, r, c];
      };
      const toV = (r, c) => rc(kr, r, c), toL = (r, c) => rc((4 - kr) % 4, r, c);
      const wV = (w, r, c) => rw(kr, w, r, c), wL = (w, r, c) => rw((4 - kr) % 4, w, r, c);
      const X = c => M + c * PT, Y = r => M + r * PT;
      const scol = s => QCOL[S.side[s]][1];
      const rr = (g, x, y, w, h2, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h2, r); g.arcTo(x + w, y + h2, x, y + h2, r); g.arcTo(x, y + h2, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

      function buildBg() {
        const k = 2, c = document.createElement('canvas');
        c.width = W * k; c.height = HT * k;
        const g = c.getContext('2d');
        g.scale(k, k);
        const bs = 9 * CS + 8 * GP, fx = M - 14, fs = bs + 28;
        g.shadowColor = 'rgba(30,14,4,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 12;
        rr(g, fx, fx, fs, fs, 22); g.fillStyle = '#5a3217'; g.fill();
        g.shadowColor = 'transparent';
        const fg = g.createLinearGradient(fx, fx, fx + fs, fx + fs);
        fg.addColorStop(0, '#8a5530'); fg.addColorStop(.5, '#6b3f1f'); fg.addColorStop(1, '#4b2a12');
        rr(g, fx, fx, fs, fs, 22); g.fillStyle = fg; g.fill();
        let s = 7;
        const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
        g.save(); rr(g, fx, fx, fs, fs, 22); g.clip();
        for (let i = 0; i < 70; i++) {
          g.strokeStyle = `rgba(${rn() < .5 ? '255,220,170' : '30,12,2'},${.04 + rn() * .07})`; g.lineWidth = .6 + rn() * 1.6;
          const y = fx + rn() * fs, a = (rn() - .5) * 8;
          g.beginPath(); g.moveTo(fx, y); g.bezierCurveTo(fx + fs * .3, y + a, fx + fs * .7, y - a, fx + fs, y + a * .5); g.stroke();
        }
        g.restore();
        rr(g, M - 6, M - 6, bs + 12, bs + 12, 10); g.fillStyle = '#2a1508'; g.fill();
        g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.stroke();
        for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) {
          const x = X(q), y = Y(r);
          const cg = g.createLinearGradient(x, y, x + CS, y + CS);
          cg.addColorStop(0, '#f0cf98'); cg.addColorStop(1, '#d9ac6c');
          rr(g, x, y, CS, CS, 8); g.fillStyle = cg; g.fill();
          g.save(); rr(g, x, y, CS, CS, 8); g.clip();
          for (let i = 0; i < 4; i++) {
            g.strokeStyle = `rgba(120,70,20,${.05 + rn() * .08})`; g.lineWidth = .8;
            const yy = y + rn() * CS;
            g.beginPath(); g.moveTo(x, yy); g.quadraticCurveTo(x + CS / 2, yy + (rn() - .5) * 6, x + CS, yy + (rn() - .5) * 4); g.stroke();
          }
          g.restore();
          g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; rr(g, x + 1.5, y + 1.5, CS - 3, CS - 3, 7); g.stroke();
          g.strokeStyle = 'rgba(80,40,8,.45)'; g.lineWidth = 1; rr(g, x + .5, y + .5, CS - 1, CS - 1, 8); g.stroke();
        }
        bgc = c;
      }

      function curTarget() {
        if (stage) return stage;
        if (kbOn && kc) return kc;
        return hov;
      }
      function wallState(t) {
        if (!t || t.kind !== 'wall') return null;
        const [w, r, c] = wL(t.w, t.r, t.c);
        const why = S.over ? 'out' : QDE.why(S, S.turn, w === 'h', r, c);
        return { w, r, c, why, vw: t.w, vr: t.r, vc: t.c };
      }
      let lmKey = -1, lmList = [];
      function legalV() {
        if (lmKey !== T.log.length) { lmKey = T.log.length; lmList = QDE.moves(S, S.turn).map(([r, c]) => toV(r, c)); }
        return lmList;
      }
      const myTurn = () => !!(T && T.state && T.mine() && !anim);
      const touchOff = y => -CS * 1.9 * 4 * clamp((y - M) / 600, 0, 1) * (1 - clamp((y - M) / 600, 0, 1));
      function pick(p, touchy) {
        const gx = p.x, gy = touchy && mode === 'wall' ? p.y + touchOff(p.y) : p.y;
        const cV = clamp(Math.round((gx - M - CS - GP / 2) / PT), 0, 7), rH = clamp(Math.round((gy - M - CS - GP / 2) / PT), 0, 7);
        const dv = Math.abs(gx - (M + cV * PT + CS + GP / 2)), dh = Math.abs(gy - (M + rH * PT + CS + GP / 2));
        const inside = gx >= M - 6 && gy >= M - 6 && gx <= M + 9 * PT - GP + 6 && gy <= M + 9 * PT - GP + 6;
        const near = Math.min(dh, dv) < GP / 2 + (touchy ? 15 : 9);
        const canWall = S.walls[S.turn] > 0;
        if (mode === 'wall' || (near && canWall && inside)) {
          if (!inside && mode !== 'wall') return null;
          return { kind: 'wall', w: ori || (dh < dv ? 'h' : 'v'), r: rH, c: cV };
        }
        const q = clamp(Math.floor((gx - M) / PT), 0, 8), r = clamp(Math.floor((gy - M) / PT), 0, 8);
        if (!inside || gx - X(q) > CS + 3 || gy - Y(r) > CS + 3) return null;
        return { kind: 'cell', r, c: q };
      }
      function act(t) {
        if (!myTurn() || !t) return false;
        if (t.kind === 'cell') {
          if (!legalV().some(([r, c]) => r === t.r && c === t.c)) { return false; }
          const [r, c] = toL(t.r, t.c);
          return T.submit({ r, c });
        }
        const ws = wallState(t);
        if (ws.why) { snd.bad(); api.toast(QD_WHY[ws.why] || 'Cannot build there'); wrong = performance.now(); dirty = true; return false; }
        return T.submit({ w: ws.w, r: ws.r, c: ws.c });
      }
      function clearSel() { stage = null; kc = null; kbOn = false; dirty = true; }
      function setMode(m) {
        mode = m; ori = null; stage = null; kc = null; kbOn = false;
        ctl.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === m)));
        sync(); dirty = true;
      }
      function sync() {
        const t = curTarget();
        const wallish = mode === 'wall' || (t && t.kind === 'wall');
        btnRot.disabled = !(wallish && myTurn());
        btnOk.hidden = btnNo.hidden = !(stage && myTurn());
        const w = T && T.state ? S.walls[me] : 0;
        ctl.querySelector('[data-m="wall"]').disabled = !(w > 0);
        if (w <= 0 && mode === 'wall') { mode = 'move'; ctl.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === 'move'))); }
        updateStatus();
      }

      api.on(cvs, 'pointermove', e => {
        if (!myTurn()) return;
        kbOn = false;
        const p = cv.toLocal(e);
        if (e.pointerType === 'mouse') { hov = pick(p, false); dirty = true; sync(); }
        else if (drag) { const t = pick(p, true); if (t && (stage || t.kind === 'wall')) stage = t; dirty = true; sync(); }
      });
      api.on(cvs, 'pointerdown', e => {
        if (!myTurn()) return;
        kbOn = false;
        const p = cv.toLocal(e);
        if (e.pointerType === 'mouse') {
          if (e.button === 2) { flipOri(); return; }
          hov = pick(p, false);
          if (hov && !act(hov) && hov.kind === 'cell') { snd.bad(); }
          return;
        }
        const t = pick(p, true);
        if (!t) { stage = null; sync(); dirty = true; return; }
        if (t.kind === 'cell') {
          stage = null;
          if (!act(t)) snd.bad();
          sync(); dirty = true; return;
        }
        stage = t; drag = true;
        try { cvs.setPointerCapture(e.pointerId); } catch (x) {}
        sync(); dirty = true;
      });
      const endDrag = e => { drag = false; try { cvs.releasePointerCapture(e.pointerId); } catch (x) {} };
      api.on(cvs, 'pointerup', endDrag);
      api.on(cvs, 'pointercancel', endDrag);
      api.on(cvs, 'pointerleave', e => { if (e.pointerType === 'mouse' && !stage) { hov = null; dirty = true; sync(); } });
      api.on(cvs, 'contextmenu', e => e.preventDefault());
      function flipOri() {
        const t = curTarget();
        if (!(mode === 'wall' || (t && t.kind === 'wall'))) return;
        const cur = t && t.kind === 'wall' ? t.w : (ori || 'h');
        ori = cur === 'h' ? 'v' : 'h';
        if (t && t.kind === 'wall') { t.w = ori; }
        snd.tick(1); dirty = true; sync();
      }
      api.on(ctl, 'click', e => {
        const m = e.target.closest('[data-m]');
        if (m && !m.disabled) { snd.tick(0); setMode(m.dataset.m); return; }
        const b = e.target.closest('[data-c]');
        if (!b || b.disabled) return;
        if (b.dataset.c === 'rot') flipOri();
        else if (b.dataset.c === 'ok') { if (stage && act(stage)) clearSel(); sync(); }
        else if (b.dataset.c === 'no') { clearSel(); sync(); }
      });

      api.on(window, 'keydown', e => {
        if (!T || !T.state || (e.target.closest && e.target.closest('input,textarea')) || !myTurn()) return;
        const k = e.key.toLowerCase();
        const dir = { arrowleft: [0, -1], arrowright: [0, 1], arrowup: [-1, 0], arrowdown: [1, 0] }[k];
        if (k === 'w') { e.preventDefault(); if (S.walls[S.turn] > 0 || mode === 'wall') setMode(mode === 'wall' ? 'move' : 'wall'); return; }
        const dv = dir;
        if (dv) {
          e.preventDefault();
          const wallish = mode === 'wall' || (kc && kc.kind === 'wall');
          if (!kbOn) {
            kbOn = true;
            const [pr, pc] = toV(S.pos[S.turn][0], S.pos[S.turn][1]);
            kc = wallish ? { kind: 'wall', w: ori || 'h', r: 3, c: 3 } : { kind: 'cell', r: pr, c: pc };
            if (wallish) { sync(); dirty = true; return; }
          }
          if (kc.kind === 'wall') kc = { kind: 'wall', w: kc.w, r: clamp(kc.r + dv[0], 0, 7), c: clamp(kc.c + dv[1], 0, 7) };
          else {
            let best = null, bs = -9;
            for (const [r, c] of legalV()) {
              const dr = r - kc.r, dc = c - kc.c, len = Math.hypot(dr, dc);
              if (!len) continue;
              const sc = (dr * dv[0] + dc * dv[1]) / len - len * .02;
              if (sc > .45 && sc > bs) { bs = sc; best = { kind: 'cell', r, c }; }
            }
            if (best) kc = best;
          }
          snd.tick(0); sync(); dirty = true;
        } else if (k === 'r' || k === 'f') { e.preventDefault(); if (kbOn && kc && kc.kind === 'wall') { kc = { ...kc, w: kc.w === 'h' ? 'v' : 'h' }; ori = kc.w; snd.tick(1); sync(); dirty = true; } else flipOri(); }
        else if (k === 'enter' || k === ' ') {
          const t = stage || (kbOn ? kc : null);
          if (t) { e.preventDefault(); if (act(t)) clearSel(); sync(); }
        } else if (k === 'backspace' || k === 'delete') { clearSel(); sync(); }
      });

      function chips() {
        if (!T || !T.state) { K.setChips([]); return; }
        K.setChips([...Array(S.n).keys()].map(s => {
          const seat = T.seats[s] || {};
          const nm = (seat.name || 'Player') + (seat.kind === 'me' && T.mode !== 'solo' ? ' (you)' : '');
          const on = !S.over && S.turn === s;
          const d = QDE.dist(S, s);
          return { name: nm, color: scol(s), on, think: on && seat.kind === 'bot', info: S.over && S.winner === s ? '<em>Reached the goal</em>' : `${S.walls[s]} wall${S.walls[s] === 1 ? '' : 's'} · ${d} to go`, bar: S.walls[s] / QDE.WALLS[S.n] };
        }));
      }
      function updateStatus() {
        if (!T || !T.state) return;
        if (S.over) {
          const w = S.winner;
          K.status(w === me ? 'You win!' : T.seats[w].name + ' wins', w === me ? 'good' : 'bad');
          return;
        }
        const seat = T.seats[S.turn];
        if (seat.kind === 'me') {
          if (T.pending) return K.status('Sending move…');
          if (anim) return K.status('');
          const t = curTarget(), ws = wallState(t);
          if (ws && ws.why) return K.status(QD_WHY[ws.why] || 'Cannot build there', 'warn');
          if (ws) return K.status(stage ? 'Press the check mark to build it' : 'Click to build the wall', 'turn');
          if (mode === 'wall') return K.status('Aim at a groove to build a wall', 'turn');
          K.status('Your move · pick a dot, or a groove for a wall', 'turn');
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
      K.onStart = m => {
        K.showMenu(false);
        if (m === 'solo') T.solo(cfg());
        else T.online();
      };
      function rank() {
        const ds = [...Array(S.n).keys()].map(s => [s, S.winner === s ? 0 : QDE.dist(S, s)]);
        return ds.sort((a, b) => (a[0] === S.winner ? -1 : b[0] === S.winner ? 1 : a[1] - b[1]));
      }
      function showEnd() {
        if (shown || !T || !T.state) return;
        shown = true;
        const w = S.winner, mineWin = w === me, rk = rank();
        if (T.mode === 'solo') { if (mineWin) { streak++; api.submit(streak); } else streak = 0; api.score(streak); }
        snd[mineWin ? 'win' : 'lose']();
        const host = T.mode === 'host', guest = T.mode === 'guest';
        api.timeout(() => {
          if (!T || !T.over) return;
          api.overlay({
            kicker: mineWin ? 'Victory' : 'Game over',
            title: mineWin ? 'You win!' : esc(T.seats[w].name) + ' wins',
            stats: rk.map(([s, d]) => [s === me ? 'You' : esc(T.seats[s].name).slice(0, 12), d === 0 ? 'Goal' : d + ' to go']),
            text: `Won in ${Math.ceil(S.count / S.n)} turns. Walls left: ` + rk.map(([s]) => `${esc(T.seats[s].name)} ${S.walls[s]}`).join(', ') + '.',
            button: host ? 'Rematch' : T.mode === 'solo' ? 'Play again' : 'Ask rematch',
            onAction: () => { if (guest) api.net.send({ t: 'rq' }); else T.again(); },
            secondary: host ? 'Lobby' : guest ? 'Leave' : 'Menu',
            onSecondary: () => { if (host) T.online(); else { T.leave(); K.showMenu(true); K.netText(null); } }
          });
        }, 900);
      }
      const hooks = {
        begin(t) {
          T = t; S = t.state; anim = null; hov = null; stage = null; kc = null; kbOn = false; ori = null; mode = 'move'; shown = false; cache = null; lmKey = -1;
          me = Math.max(0, t.me);
          kr = KROT[S.side[me]];
          const tmp = QDE.init(t.setup);
          owner.fill(-1);
          for (const m of t.log) { if (m.w) owner[(m.w === 'h' ? 0 : 64) + m.r * 8 + m.c] = tmp.turn; QDE.apply(tmp, m); }
          pp = S.pos.map(p => p.slice());
          ctl.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === 'move')));
          buildBg(); chips(); buttons(); sync();
          api.score(t.mode === 'solo' ? streak : '—');
          K.netText(t.mode === 'solo' ? null : [api.net.connected, 'Online']);
          K.showMenu(false); dirty = true;
        },
        moved(seat, m, info, t) {
          const now = performance.now();
          if (m.w) {
            owner[(m.w === 'h' ? 0 : 64) + m.r * 8 + m.c] = seat;
            anim = { k: 'w', seat, m, t0: now, end: now + 340 };
            snd.wall();
          } else {
            anim = { k: 'p', seat, from: pp[seat].slice(), to: [m.r, m.c], t0: now, end: now + (Math.abs(m.r - pp[seat][0]) + Math.abs(m.c - pp[seat][1]) > 1 ? 380 : 240) };
            snd.step();
          }
          pp = S.pos.map(p => p.slice());
          stage = null; kbOn = false; kc = null; cache = null;
          chips(); sync(); dirty = true;
        },
        over(t) { chips(); sync(); buttons(); showEnd(); },
        busy: () => !!anim,
        seats() { chips(); sync(); },
        lobby() { K.showMenu(false); K.status('Opening the lobby…'); K.netText(null); },
        wait() { K.status('Waiting for the host to start…'); },
        menu() { K.showMenu(true); K.status(''); },
        pending() { sync(); },
        request(from) { const p = (api.net.players || []).find(x => x.id === from); api.toast((p ? p.name : 'A player') + ' wants a rematch'); snd.pop(); },
        closed(reason) {
          snd.lose();
          const why = reason === 'kicked' ? ['You were removed', 'The host removed you from the game.'] : reason === 'host-left' ? ['The host left', 'The host ended the game.'] : ['Connection lost', 'The connection to the host was lost.'];
          api.overlay({ kicker: 'Online', title: why[0], text: why[1], button: 'New lobby', onAction: () => T.online(), secondary: 'Menu', onSecondary: () => { K.showMenu(true); K.netText(null); } });
        },
        net() { K.netText([api.net.connected, api.net.connected ? 'Online' + (api.net.role === 'guest' && api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : 'Reconnecting…']); }
      };
      const tb = makeTable(api, G, hooks, { cfg, room: { title: 'Quoridor', sizes: [2, 3, 4], defaultSize: 2, min: 2, max: 4, bots: true } });
      T = tb;

      let lastDraw = 0;
      api.loop(() => {
        tb.tick();
        const now = performance.now();
        if (anim && now >= anim.end) { anim = null; sync(); dirty = true; }
        const live = anim || (tb.state && !S.over) || now - wrong < 400;
        if (!dirty && !live) return;
        if (!dirty && now - lastDraw < 33) return;
        lastDraw = now; dirty = false;
        draw(now);
      });

      function wallRect(w, r, c) {
        const [vw, vr, vc] = wV(w, r, c);
        return vw === 'h' ? [X(vc), Y(vr) + CS, 2 * CS + GP, GP, vw] : [X(vc) + CS, Y(vr), GP, 2 * CS + GP, vw];
      }
      function drawWall(x, y, w, h2, color, al, sc) {
        const k = sc || 1, cx = x + w / 2, cy = y + h2 / 2, ww = w * (w > h2 ? k : 1), hh = h2 * (w > h2 ? 1 : k);
        ctx.globalAlpha = al == null ? 1 : al;
        const x0 = cx - ww / 2, y0 = cy - hh / 2, th = Math.min(w, h2);
        const big = th * 1.0;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2;
        const g = w > h2 ? ctx.createLinearGradient(0, y0 - 2, 0, y0 + hh + 2) : ctx.createLinearGradient(x0 - 2, 0, x0 + ww + 2, 0);
        g.addColorStop(0, mixc(color, 255, .45)); g.addColorStop(.5, color); g.addColorStop(1, mixc(color, 0, .3));
        rr(ctx, x0 - 1, y0 - 1, ww + 2, hh + 2, big * .45); ctx.fillStyle = g; ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1; rr(ctx, x0 - .5, y0 - .5, ww + 1, hh + 1, big * .45); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      function pawn(cx, cy, color, scale, glow) {
        const R = 21 * (scale || 1);
        ctx.save();
        ctx.fillStyle = 'rgba(30,12,2,.35)'; ctx.beginPath(); ctx.ellipse(cx + 1, cy + R * .78, R * .95, R * .38, 0, 0, 7); ctx.fill();
        if (glow) { ctx.shadowColor = color; ctx.shadowBlur = 16; }
        const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R * 1.1);
        g.addColorStop(0, mixc(color, 255, .6)); g.addColorStop(.45, color); g.addColorStop(1, mixc(color, 0, .45));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(cx, cy, R * .58, 0, 7); ctx.fill();
        const g2 = ctx.createRadialGradient(cx - R * .3, cy - R * .35, 0, cx - R * .3, cy - R * .35, R * .5);
        g2.addColorStop(0, 'rgba(255,255,255,.95)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx - R * .3, cy - R * .35, R * .5, 0, 7); ctx.fill();
        ctx.restore();
      }
      function pathCells() {
        if (!cache || cache.n !== T.log.length) cache = { n: T.log.length, p: QDE.pathOf(S, me).map(([r, c]) => toV(r, c)) };
        return cache.p;
      }

      function draw(now) {
        ctx.clearRect(0, 0, W, HT);
        if (!bgc) return;
        ctx.drawImage(bgc, 0, 0, W, HT);
        const pulse = .5 + .5 * Math.sin(now / 260);
        for (let s = 0; s < S.n; s++) {
          const k = S.side[s], col = scol(s);
          for (let i = 0; i < 9; i++) {
            const [r, c] = k === 0 ? [0, i] : k === 1 ? [8, i] : k === 2 ? [i, 8] : [i, 0], [vr, vc] = toV(r, c);
            ctx.fillStyle = col; ctx.globalAlpha = .2;
            rr(ctx, X(vc), Y(vr), CS, CS, 8); ctx.fill(); ctx.globalAlpha = 1;
          }
          const dirs = [[1, 0], [-1, 0], [0, -1], [0, 1]][k];
          let dr = dirs[0], dc = dirs[1];
          for (let i = 0; i < kr; i++) { const t = dr; dr = dc; dc = -t; }
          const n = S.walls[s], max = QDE.WALLS[S.n], pit = 11, tot = max * pit;
          ctx.fillStyle = col;
          for (let i = 0; i < n; i++) {
            if (dr) { const y = dr > 0 ? HT - 15 : 15; rr(ctx, W / 2 - tot / 2 + i * pit + 1, y - 3.5, 9, 7, 3); }
            else { const x = dc > 0 ? W - 15 : 15; rr(ctx, x - 3.5, HT / 2 - tot / 2 + i * pit + 1, 7, 9, 3); }
            ctx.globalAlpha = S.turn === s && !S.over ? .75 + .25 * pulse : .75; ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        if (K.opt.hint === 'on' && T.state && !S.over) {
          const p = pathCells();
          ctx.strokeStyle = scol(me); ctx.globalAlpha = .55; ctx.lineWidth = 4; ctx.setLineDash([2, 9]); ctx.lineCap = 'round';
          ctx.beginPath();
          p.forEach(([r, c], i) => { const x = X(c) + CS / 2, y = Y(r) + CS / 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
          ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
        const mt = myTurn(), tgt = mt ? curTarget() : null;
        if (mt) {
          for (const [r, c] of legalV()) {
            const x = X(c) + CS / 2, y = Y(r) + CS / 2, on = tgt && tgt.kind === 'cell' && tgt.r === r && tgt.c === c;
            ctx.fillStyle = scol(me); ctx.globalAlpha = on ? .95 : .35 + .25 * pulse;
            ctx.beginPath(); ctx.arc(x, y, on ? 14 : 8 + pulse * 1.5, 0, 7); ctx.fill();
            ctx.globalAlpha = 1;
            if (on) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.stroke(); }
          }
        }
        for (let i = 0; i < 128; i++) {
          if (!(S.hw[i & 63] && i < 64) && !(S.vw[i & 63] && i >= 64)) continue;
          const r = ((i & 63) >> 3), c = i & 7, [x, y, w, h2] = wallRect(i < 64 ? 'h' : 'v', r, c), o = owner[i];
          let sc = 1, al = 1;
          if (anim && anim.k === 'w' && anim.m.w === (i < 64 ? 'h' : 'v') && anim.m.r === r && anim.m.c === c) { const u = clamp((now - anim.t0) / 300, 0, 1); sc = 1.5 - .5 * ease(u); al = .3 + .7 * ease(u); }
          drawWall(x, y, w, h2, o >= 0 ? scol(o) : '#8a5a2a', al, sc);
          if (S.last && S.last.w && S.last.r === r && S.last.c === c && S.last.w === (i < 64 ? 'h' : 'v') && !anim) {
            ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6; rr(ctx, x + 2, y + 2, w - 4, h2 - 4, 3); ctx.stroke();
          }
        }
        const ws = wallState(tgt);
        if (ws) {
          const [x, y, w, h2] = wallRect(ws.w, ws.r, ws.c), bad = !!ws.why;
          drawWall(x, y, w, h2, bad ? '#e0443a' : scol(S.turn), bad ? .6 : .8);
          ctx.strokeStyle = bad ? '#ff3b30' : '#fff'; ctx.lineWidth = 2; rr(ctx, x - 2, y - 2, w + 4, h2 + 4, 6); ctx.stroke();
        }
        for (let s = 0; s < S.n; s++) {
          let r = S.pos[s][0], c = S.pos[s][1], lift = 0;
          if (anim && anim.k === 'p' && anim.seat === s) {
            const u = ease(clamp((now - anim.t0) / (anim.end - anim.t0), 0, 1));
            const [fr, fc] = toV(anim.from[0], anim.from[1]), [tr, tc] = toV(anim.to[0], anim.to[1]);
            r = fr + (tr - fr) * u; c = fc + (tc - fc) * u; lift = Math.sin(u * Math.PI) * (Math.abs(tr - fr) + Math.abs(tc - fc) > 1 ? 16 : 6);
            drawPawnAt(s, r, c, lift, now);
            continue;
          }
          const [vr, vc] = toV(r, c);
          drawPawnAt(s, vr, vc, 0, now);
        }
      }
      function drawPawnAt(s, vr, vc, lift, now) {
        const cx = X(vc) + CS / 2, cy = Y(vr) + CS / 2 - lift, on = !S.over && S.turn === s;
        if (on) {
          ctx.strokeStyle = scol(s); ctx.lineWidth = 3; ctx.globalAlpha = .35 + .35 * (.5 + .5 * Math.sin(now / 260));
          ctx.beginPath(); ctx.arc(cx, cy, 27, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
        }
        pawn(cx, cy, scol(s), 1, s === me);
        if (s === me) { ctx.fillStyle = '#fff'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      }

      buildBg();
      hooks.menu();
      K.showMenu(true);
      K.setBtns([]);
      if (api.net.invite) { K.showMenu(false); tb.online(); }
      return { destroy() {} };
    }
  });
  Ameplay.covers.quoridor = (() => {
    const cs = 30, g = 7, pt = cs + g, ox = 200 - (9 * cs + 8 * g) / 2, oy = 150 - (9 * cs + 8 * g) / 2 + 2, r = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) r.push(`<rect x="${ox + j * pt}" y="${oy + i * pt}" width="${cs}" height="${cs}" rx="5" fill="url(#qd-c)"/>`);
    const wall = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3.5" fill="${c}" stroke="rgba(0,0,0,.4)"/>`;
    r.push(wall(ox + 2 * pt, oy + 3 * pt - g, 2 * cs + g, g, '#2f6fdb'), wall(ox + 5 * pt, oy + 2 * pt - g, 2 * cs + g, g, '#d9453b'), wall(ox + 4 * pt - g, oy + 4 * pt, g, 2 * cs + g, '#2f6fdb'), wall(ox + 7 * pt - g, oy + 5 * pt, g, 2 * cs + g, '#d9453b'), wall(ox + 1 * pt, oy + 6 * pt - g, 2 * cs + g, g, '#d9453b'));
    const pawn = (i, j, c) => `<ellipse cx="${ox + j * pt + cs / 2 + 1}" cy="${oy + i * pt + cs / 2 + 11}" rx="12" ry="4.5" fill="rgba(30,12,2,.35)"/><circle cx="${ox + j * pt + cs / 2}" cy="${oy + i * pt + cs / 2}" r="12.5" fill="${c}" stroke="rgba(0,0,0,.35)"/><circle cx="${ox + j * pt + cs / 2 - 4}" cy="${oy + i * pt + cs / 2 - 4.5}" r="4" fill="#fff" opacity=".7"/>`;
    r.push(pawn(8, 4, '#d9453b'), pawn(0, 4, '#2f6fdb'));
    return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="qd-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5530"/><stop offset="1" stop-color="#4b2a12"/></linearGradient><linearGradient id="qd-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0cf98"/><stop offset="1" stop-color="#d9ac6c"/></linearGradient></defs><rect width="400" height="300" fill="url(#qd-b)"/><rect x="${ox - 5}" y="${oy - 5}" width="${9 * cs + 8 * g + 10}" height="${9 * cs + 8 * g + 10}" rx="8" fill="#2a1508"/>${r.join('')}</svg>`;
  })();
})();
