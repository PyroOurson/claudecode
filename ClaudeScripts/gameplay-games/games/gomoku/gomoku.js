(() => {
  'use strict';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const easeOut = t => 1 - (1 - t) ** 3;
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const now = () => performance.now();
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[ch]));
  const winsFmt = v => v + (v === 1 ? ' win' : ' wins');
  const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function grain(x, X, Y, W, H, base, lines, rand, vert, density) {
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    x.fillStyle = base; x.fillRect(X, Y, W, H);
    const L = vert ? H : W, Tk = vert ? W : H, n = Math.round(Tk / (density || 1.5));
    for (let i = 0; i < n; i++) {
      const off = rand() * Tk, amp = .5 + rand() * 2.6, fq = .008 + rand() * .03, ph = rand() * 7;
      x.strokeStyle = lines[rand() * lines.length | 0];
      x.globalAlpha = .05 + rand() * .2; x.lineWidth = .35 + rand() * 1.5;
      x.beginPath();
      for (let a = -6; a <= L + 6; a += 6) {
        const q = off + Math.sin(a * fq + ph) * amp + Math.sin(a * fq * 3.1 + ph * 2) * amp * .35;
        if (vert) { if (a === -6) x.moveTo(X + q, Y + a); else x.lineTo(X + q, Y + a); }
        else if (a === -6) x.moveTo(X + a, Y + q); else x.lineTo(X + a, Y + q);
      }
      x.stroke();
    }
    x.restore();
  }
  function shadowEll(x, cx, cy, rx, ry, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.6, `rgba(0,0,0,${a * .5})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }

  function audioKit(api) {
    let ac = null, nz = null, master = null;
    const ctx = () => {
      if (api.muted) return null;
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          nz = ac.createBuffer(1, ac.sampleRate * .3 | 0, ac.sampleRate);
          const q = nz.getChannelData(0);
          for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 5);
          master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
        }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        return ac;
      } catch (e) { return null; }
    };
    const burst = (a, t, f, q, v, type) => {
      const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nz; s.playbackRate.value = .8 + Math.random() * .4;
      bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = v;
      s.connect(bp).connect(g).connect(master); s.start(t);
    };
    const tone = (a, t, f, f2, d, v, type) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(master); o.start(t); o.stop(t + d + .03);
    };
    return {
      prime: () => { ctx(); },
      stone(kind, vol) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .004, v = vol || 1, p = kind === 2 ? 1.12 : 1;
        burst(a, t, 2300 * p, 1.2, .7 * v, 'bandpass');
        burst(a, t, 900 * p, .9, .35 * v, 'bandpass');
        tone(a, t, 520 * p, 300 * p, .09, .16 * v, 'triangle');
        tone(a, t + .004, 1500 * p, 900 * p, .035, .05 * v, 'sine');
      },
      capture(n) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .03, k = Math.min(6, 1 + n);
        for (let i = 0; i < k; i++) {
          burst(a, t + i * .045 + Math.random() * .015, 1500 + Math.random() * 900, 1.1, .32, 'bandpass');
          tone(a, t + i * .045, 420 + Math.random() * 120, 260, .06, .06, 'triangle');
        }
      },
      pass() {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .01;
        tone(a, t, 660, 0, .35, .06, 'sine'); tone(a, t + .09, 495, 0, .4, .05, 'sine');
      },
      pencil(len) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .004, n = Math.max(2, Math.min(5, len || 3));
        for (let i = 0; i < n; i++) burst(a, t + i * .028, 5200 + Math.random() * 1800, 2.4, .5, 'highpass');
        burst(a, t, 1100, .8, .18, 'bandpass');
      },
      ping(i, v) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .004, f = 440 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][i % 8] / 12);
        tone(a, t, f, 0, .5, .09 * (v || 1), 'sine'); tone(a, t, f * 2.01, 0, .25, .03 * (v || 1), 'sine');
      },
      win() {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .02;
        [0, 4, 7, 12].forEach((s, i) => tone(a, t + i * .1, 392 * Math.pow(2, s / 12), 0, .45, .08, 'sine'));
      },
      lose() {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .02;
        [0, -3, -7].forEach((s, i) => tone(a, t + i * .14, 330 * Math.pow(2, s / 12), 0, .45, .07, 'triangle'));
      },
      bad() {
        const a = ctx(); if (!a) return;
        tone(a, a.currentTime + .005, 180, 110, .16, .08, 'triangle');
      }
    };
  }

  const kitCss = (p, th) => `
${p}{--bg:${th.bg};--pn:${th.pn};--pn2:${th.pn2};--ink:${th.ink};--mut:${th.mut};--acc:${th.acc};--acc2:${th.acc2};--ln:${th.ln};--good:#4fbf7a;--bad:#e5645a;gap:12px;padding:12px;border-radius:16px;background:var(--bg);color:var(--ink);font-family:var(--sans)}
${p} .main{display:flex;gap:16px;justify-content:center;align-items:stretch;width:100%}
${p} .main>canvas{flex:none;align-self:flex-start;width:min(620px,calc(100% - 244px),calc(100dvh - 190px));min-width:240px;border-radius:12px;background:${th.cv};box-shadow:0 22px 44px -24px rgba(0,0,0,.7),0 4px 10px -4px rgba(0,0,0,.4);cursor:pointer;touch-action:none}
${p} .side{flex:1;max-width:228px;min-width:0;display:flex;flex-direction:column;gap:9px;contain:size;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--pn2) transparent;padding-right:2px}
${p} .seg{display:flex;flex-wrap:wrap;padding:3px;gap:2px;border-radius:12px;background:var(--pn)}
${p} .seg button{flex:1 1 auto;min-width:0;border:0;background:none;padding:8px 6px;border-radius:9px;font:800 12.5px/1 var(--sans);color:var(--mut);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,box-shadow .2s}
${p} .seg button:hover{color:var(--ink)}
${p} .seg button.on{background:var(--acc);color:${th.accInk};box-shadow:0 2px 0 var(--acc2)}
${p} .seg button:disabled{opacity:.4;cursor:default}
${p} .fld{display:flex;flex-direction:column;gap:4px}
${p} .fld>label{font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);padding-left:4px}
${p} details.setup{border-radius:12px;background:var(--pn);padding:0 8px 8px}
${p} details.setup>summary{cursor:pointer;list-style:none;padding:10px 4px 8px;font-size:12px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);display:flex;justify-content:space-between;align-items:center}
${p} details.setup>summary::-webkit-details-marker{display:none}
${p} details.setup>summary::after{content:"";width:8px;height:8px;border-right:2px solid var(--mut);border-bottom:2px solid var(--mut);transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .2s}
${p} details.setup[open]>summary::after{transform:rotate(-135deg);margin-top:3px}
${p} details.setup .seg{background:var(--pn2)}
${p} details.setup .body{display:flex;flex-direction:column;gap:9px}
${p} .pcs{display:flex;flex-direction:column;gap:7px}
${p} .pc{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:var(--pn);border:2px solid transparent;transition:border-color .25s,background .25s}
${p} .pc.on{background:var(--pn2);border-color:var(--acc)}
${p} .pc.out{opacity:.5}
${p} .chip{width:26px;height:26px;border-radius:50%;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.22),0 2px 5px rgba(0,0,0,.4)}
${p} .pc div{min-width:0;flex:1}
${p} .pc b{display:block;font-weight:900;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .pc small{display:block;min-height:16px;font-size:12px;font-weight:800;color:var(--mut);line-height:1.35}
${p} .pc em{font-style:normal;font:800 18px/1 var(--mono);color:var(--ink)}
${p} .dots{display:none;gap:3px}
${p} .pc.think .dots{display:flex}
${p} .dots i{width:6px;height:6px;border-radius:50%;background:var(--acc);animation:${p.slice(1)}-dot 1s infinite ease-in-out}
${p} .dots i:nth-child(2){animation-delay:.15s}
${p} .dots i:nth-child(3){animation-delay:.3s}
@keyframes ${p.slice(1)}-dot{0%,80%,100%{transform:scale(.5);opacity:.35}40%{transform:none;opacity:1}}
${p} .st{min-height:20px;text-align:center;font-weight:900;font-size:13.5px;line-height:1.35;color:var(--ink)}
${p} .st.win{color:var(--good)}
${p} .st.loss{color:var(--bad)}
${p} .st.warn{color:#ffb347}
${p} .st.turn{align-self:center;padding:4px 14px;border-radius:999px;background:var(--acc);color:${th.accInk};box-shadow:0 3px 0 var(--acc2)}
${p} .sub{min-height:16px;text-align:center;font-size:12px;font-weight:700;color:var(--mut)}
${p} .btns{display:flex;flex-wrap:wrap;gap:6px}
${p} .btns .g-btn{flex:1 1 40%;min-width:0;padding:0 8px;height:36px;font-size:13px;background:var(--acc);color:${th.accInk};border:0;box-shadow:0 3px 0 var(--acc2)}
${p} .btns .g-btn:hover{transform:translateY(-1px);background:var(--acc)}
${p} .btns .g-btn.ghost{background:var(--pn2);color:var(--ink);box-shadow:0 3px 0 rgba(0,0,0,.35)}
${p} .btns .g-btn:disabled{opacity:.4}
${p} .btns .g-btn[hidden]{display:none}
${p} .cn{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:800;color:var(--mut)}
${p} .cn i{width:8px;height:8px;border-radius:50%;background:var(--bad)}
${p} .cn.on i{background:var(--good);box-shadow:0 0 0 3px rgba(79,191,122,.22)}
${p} [hidden]{display:none!important}
@media (max-width:760px){
  ${p} .main{flex-direction:column;align-items:center;gap:12px}
  ${p} .main>canvas{width:min(100%,620px);min-width:0}
  ${p} .side{max-width:none;width:100%;contain:none;overflow:visible;padding-right:0}
  ${p} .pcs{flex-direction:row}
  ${p} .pcs .pc{flex:1;min-width:0}
  ${p}{padding:8px}
}
@media (pointer:coarse){${p} .seg button{min-height:40px}${p} .btns .g-btn{height:42px}}`;
  function stoneShell(root, api, S) {
    const saved = api.load() || {};
    const opt = {};
    const fields = [{ key: 'mode', label: '', def: 'ai', opts: () => [['ai', 'vs AI'], ['online', 'Online']] }, ...S.fields];
    const optVal = (f, v) => { const o = f.opts(opt).find(x => String(x[0]) === String(v)); return o ? o[0] : undefined; };
    for (const f of fields) { const v = optVal(f, saved[f.key]); opt[f.key] = v !== undefined ? v : f.def; }
    if (coarse()) root.classList.add('touch');
    const touch = () => root.classList.contains('touch');
    const main = el('div', 'main');
    main.dataset.i18n = '';
    root.append(main);
    const cv = api.canvas(S.SZ, S.SZ, main), cvs = cv.canvas;
    cvs.style.width = '';
    const side = el('div', 'side');
    main.append(side);
    side.innerHTML = '<div class="seg" data-k="mode" role="radiogroup"></div><div class="cn" hidden><i></i><span></span></div>'
      + '<div class="pcs">' + [0, 1].map(() => '<div class="pc"><i class="chip"></i><div><b></b><small></small></div><span class="dots"><i></i><i></i><i></i></span></div>').join('') + '</div>'
      + '<div class="st" role="status"></div><div class="sub"></div><div class="btns"></div>'
      + '<details class="setup"><summary>Game setup</summary><div class="body"></div></details>';
    const q = s => side.querySelector(s);
    const modeSeg = q('.seg[data-k="mode"]'), cn = q('.cn'), cards = [...side.querySelectorAll('.pc')], stEl = q('.st'), subEl = q('.sub'), btnsEl = q('.btns'), setup = q('details.setup'), body = q('.body');
    if (innerWidth > 760 || root.clientWidth > 700) setup.open = true;
    for (const f of S.fields) {
      const w = el('div', 'fld', `<label>${f.label}</label><div class="seg" data-k="${f.key}" role="radiogroup"></div>`);
      w.dataset.k = f.key;
      body.append(w);
    }
    const N = { role: null, live: false, round: 0, hostColor: 1, myRe: false, theirRe: false, hooked: false, names: {}, tok: 0 };
    let model = null, me = 1, over = false, gen = 0, ai = null, ovUp = false, streak = 0, hover = -1, cursor = -1, drag = null, dirtyF = true, pending = false, sure = false, lastMode = opt.mode, aiInfo = '', started = false;
    const online = () => opt.mode === 'online';
    const guest = () => online() && N.role === 'guest';
    const hostRole = () => online() && N.role === 'host';
    const aiColor = () => 3 - me;
    const send = m => api.net.send(m);
    const sh = {
      api, opt, S, au: S.audio,
      get model() { return model; }, get me() { return me; }, get over() { return over; }, get thinking() { return !!ai; }, get hover() { return hover; }, get cursor() { return cursor; },
      get drag() { return drag; }, get touch() { return touch(); }, get online() { return online(); }, get guest() { return guest(); }, get streak() { return streak; },
      dirty() { dirtyF = true; },
      later(fn, ms) { const g = gen; api.timeout(() => { if (g === gen) fn(); }, ms); },
      status: (t, cls) => { stEl.textContent = t; stEl.className = 'st' + (cls ? ' ' + cls : ''); },
      sub: t => { subEl.textContent = t || ''; },
      act: a => perform(me, a),
      actAs: (c, a) => perform(c, a),
      refresh: () => afterAct(false),
      setPending: v => { pending = v; paintSub(); },
      aiInfo: t => { aiInfo = t; }
    };
    const nameOf = c => {
      if (online()) return N.names[c] || (c === me ? 'You' : 'Opponent');
      return c === me ? 'You' : 'AI · ' + S.aiName(opt);
    };
    const paintSegs = () => {
      for (const f of fields) {
        const seg = f.key === 'mode' ? modeSeg : side.querySelector(`.seg[data-k="${f.key}"]`);
        const list = f.opts(opt);
        if (!list.some(o => String(o[0]) === String(opt[f.key]))) opt[f.key] = list[0][0];
        const sig = list.map(o => o[0] + ':' + o[1]).join('|');
        if (seg.dataset.sig !== sig) { seg.dataset.sig = sig; seg.innerHTML = list.map(([v, t]) => `<button type="button" role="radio" data-v="${v}">${t}</button>`).join(''); }
        seg.querySelectorAll('button').forEach(b => { const on = String(opt[f.key]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
        if (f.key !== 'mode') {
          const w = body.querySelector(`.fld[data-k="${f.key}"]`);
          w.hidden = !!(f.when && !f.when(opt)) || (guest() && !f.live);
        }
      }
    };
    const paintSub = () => {
      let t = '';
      if (guest()) t = 'The host picks the game settings';
      else if (pending) t = 'Setup changes apply to the next game';
      else if (ai && aiInfo) t = aiInfo;
      subEl.textContent = t;
    };
    const conn = () => {
      const on = !!N.role && api.net.connected;
      cn.classList.toggle('on', on);
      cn.lastChild.textContent = on ? 'Connected' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : N.role ? 'Reconnecting…' : 'Not connected';
    };
    const paintCards = () => {
      if (!model) return;
      const mine = cards[0], theirs = cards[1], t = model.turnColor ? model.turnColor() : 0;
      [[mine, me], [theirs, 3 - me]].forEach(([c, col]) => {
        c.querySelector('b').textContent = nameOf(col);
        c.querySelector('.chip').style.background = S.chip[col];
        c.querySelector('small').innerHTML = S.cardSub(model, col);
        c.classList.toggle('on', !over && t === col);
        c.classList.toggle('think', !over && !!ai && col === aiColor());
      });
    };
    const paintButtons = () => {
      let list;
      if (over) list = online() ? [['rematch', N.myRe ? 'Waiting…' : N.theirRe ? 'Accept rematch' : 'Rematch', { dis: N.myRe || !N.live }], N.role === 'host' ? ['lobby', 'Lobby', {}] : ['leave', 'Leave', { ghost: 1 }]] : [['new', 'New game', {}]];
      else list = S.buttons({ model, me, online: online(), guest: guest(), ai: !online(), sure, thinking: !!ai, live: !online() || N.live, pending });
      if (online() && !over && !N.live) list = [['leave', 'Leave', { ghost: 1 }]];
      btnsEl.innerHTML = list.map(([id, t, o]) => `<button type="button" class="g-btn sm${o && o.ghost ? ' ghost' : ''}" data-b="${id}"${o && o.dis ? ' disabled' : ''}>${t}</button>`).join('');
    };
    const paint = () => {
      paintSegs(); paintSub();
      cn.hidden = !online();
      if (online()) conn();
      paintCards(); paintButtons();
    };
    function setStatus() {
      if (!model || over) return;
      if (online() && !N.live) { sh.status(N.role ? 'Waiting for the host…' : 'Opening the lobby…'); return; }
      const s = S.status(model, { me, online: online(), thinking: !!ai, ai: !online() });
      sh.status(s[0], s[1]);
    }
    function afterAct(initial) {
      if (!model) return;
      setStatus(); paint(); dirtyF = true;
      if (model.phase() === 'over' && !over) { end(); return; }
      if (S.after) S.after(sh, initial);
      if (!online() && !over && !ai && S.aiNeeded(model, aiColor())) startAI();
    }
    function cancelAI() { if (ai) { try { ai.cancel(); } catch (e) {} } ai = null; aiInfo = ''; }
    function startAI() {
      cancelAI();
      const g = gen, col = aiColor();
      ai = S.ai(model, col, opt, a => {
        if (g !== gen || over) return;
        ai = null; aiInfo = '';
        perform(col, a);
        paintCards();
      }, sh);
      paintCards(); setStatus(); paintSub();
    }
    function perform(color, a) {
      if (over || !model) return false;
      if (guest()) { if (!N.live) return false; send({ t: 'act', a }); return true; }
      if (online() && !N.live) return false;
      const r = model.act(color, a);
      if (!r) return false;
      started = true;
      S.fx(sh, r, color, a);
      if (hostRole()) send(snapMsg());
      afterAct(false);
      return true;
    }
    function end() {
      if (over) return;
      over = true; gen++; cancelAI(); drag = null; sure = false;
      const r = S.result(model, me), md = online() ? 'online' : 'ai', mine = r.winner === me, draw = !r.winner;
      let best = false;
      if (md === 'ai') { if (mine) { streak++; best = api.submit(streak); } else if (!draw) streak = 0; api.score(streak); }
      sh.status((draw ? 'Draw' : mine ? 'You win' : (md === 'online' ? nameOf(r.winner) : 'AI') + ' wins') + ' · ' + r.why, mine ? 'win' : draw ? '' : 'loss');
      paint(); dirtyF = true;
      api.timeout(() => S.audio[draw ? 'pass' : mine ? 'win' : 'lose'](), 250);
      const g = gen;
      api.timeout(() => {
        if (g !== gen || !over) return;
        ovUp = true;
        api.overlay({
          kicker: best ? 'New best!' : mine ? 'Victory' : draw ? 'Draw' : 'Defeat',
          title: draw ? 'Draw game' : mine ? 'You win!' : md === 'online' ? esc(nameOf(r.winner)) + ' wins' : 'AI wins',
          text: r.text + (md === 'ai' ? (mine ? ` Win streak: ${winsFmt(streak)}.` : draw ? '' : ' Your win streak resets.') : ''),
          stats: r.stats || [],
          button: md === 'online' ? 'Rematch' : 'Play again',
          onAction: () => { ovUp = false; if (md === 'online') rematch(); else newGame(); },
          secondary: 'View board', onSecondary: () => { ovUp = false; }
        });
      }, r.delay || 1100);
    }
    function pickSide() { return opt.side === 'white' ? 2 : opt.side === 'random' ? 1 + (Math.random() < .5 ? 1 : 0) : 1; }
    function newGame(m) {
      if (!online() && model && !over && started && S.ranked && S.ranked(model)) { if (streak) api.toast('Resigned · streak reset'); streak = 0; }
      cancelAI(); gen++; over = false; ovUp = false; drag = null; hover = -1; sure = false; pending = false; started = false;
      api.hideOverlay();
      model = S.newModel(S.cfgOf(opt));
      me = m || (online() ? 1 : pickSide());
      N.myRe = N.theirRe = false;
      api.score(online() ? '—' : streak);
      if (S.start) S.start(sh);
      afterAct(true);
    }
    function snapMsg() { return { t: 'snap', r: N.round, hc: N.hostColor, cfg: S.cfgOf(opt), m: model.save(), re: [N.myRe, N.theirRe], names: N.names }; }
    function startRound() {
      N.round++; N.live = true;
      N.hostColor = N.round === 1 ? pickSide() : 3 - N.hostColor;
      N.myRe = N.theirRe = false;
      cancelAI(); gen++; over = false; ovUp = false; pending = false; started = false; drag = null; sure = false;
      api.hideOverlay();
      model = S.newModel(S.cfgOf(opt)); me = N.hostColor;
      setNames();
      if (S.start) S.start(sh);
      send(snapMsg());
      afterAct(true);
    }
    function setNames() {
      const pl = api.net.players || [], hn = (pl[0] && pl[0].name) || 'Host', gn = (pl[1] && pl[1].name) || 'Guest';
      N.names = {}; N.names[N.hostColor] = hn; N.names[3 - N.hostColor] = gn;
      if (guest()) { const my = N.names[me]; N.names[me] = my; }
    }
    function onSnap(d) {
      if (!d || !d.cfg) return;
      const fresh = d.r !== N.round || !model;
      if (fresh) {
        cancelAI(); gen++; over = false; ovUp = false; drag = null; sure = false; started = false; hover = -1;
        api.hideOverlay();
        N.round = d.r; N.hostColor = d.hc; me = 3 - d.hc; N.live = true;
        model = S.newModel(d.cfg);
        if (S.start) S.start(sh);
      }
      N.names = d.names || N.names; N.myRe = !!d.re[1]; N.theirRe = !!d.re[0];
      const before = model.count();
      model.load(d.m);
      if (!fresh && model.count() > before) { S.fxLoad(sh, before); started = true; }
      if (over && model.phase() !== 'over') { over = false; ovUp = false; api.hideOverlay(); gen++; }
      afterAct(fresh);
    }
    function rematch() {
      if (!online() || !N.live || !over || N.myRe) return;
      N.myRe = true;
      if (N.role === 'host') { if (N.theirRe) return startRound(); send(snapMsg()); }
      else send({ t: 're' });
      paint();
      sh.status(N.theirRe ? 'Starting…' : 'Waiting for your opponent…');
    }
    function setMode(m) {
      const prev = opt.mode;
      if (prev === 'online' && m !== 'online') { N.role = null; N.live = false; N.tok++; api.net.close(); api.hideOverlay(); }
      opt.mode = m; api.save({ ...opt });
      if (m === 'online') goOnline(prev); else { lastMode = m; newGame(); }
    }
    async function goOnline() {
      hookNet();
      const tok = ++N.tok;
      N.role = null; N.live = false; N.round = 0; N.myRe = N.theirRe = false;
      cancelAI(); gen++; ovUp = false; api.hideOverlay();
      opt.mode = 'online';
      model = S.newModel(S.cfgOf(opt)); me = 1; over = false; started = false;
      paint(); sh.status('Opening the lobby…'); dirtyF = true;
      const r = await api.net.room({ title: S.title, sizes: [2], defaultSize: 2, min: 2, max: 2 });
      if (!api.alive || tok !== N.tok || !online()) return;
      if (!r) return setMode('ai');
      N.role = r.role; N.live = false;
      if (r.role === 'host') { startRound(); }
      else { paint(); sh.status('Connected · waiting for the host…'); send({ t: 'hi' }); }
    }
    function hookNet() {
      if (N.hooked) return;
      N.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !online() || !N.role) return;
        if (N.role === 'host') {
          if (d.t === 'hi') { if (N.live) api.net.sendTo(from, snapMsg()); }
          else if (d.t === 'act') { if (N.live && !over) perform(3 - N.hostColor, d.a); else if (N.live) api.net.sendTo(from, snapMsg()); }
          else if (d.t === 're') { N.theirRe = true; if (over && N.myRe) startRound(); else if (over) { paint(); sh.status('Your opponent wants a rematch', 'turn'); S.audio.pass(); } }
        } else if (d.t === 'snap') onSnap(d);
      });
      api.net.on('leave', () => {
        if (!online() || N.role !== 'host') return;
        N.live = false; cancelAI(); gen++; ovUp = true; N.theirRe = false;
        paint(); sh.status('Your opponent left', 'loss'); S.audio.lose();
        api.overlay({ kicker: 'Online', title: 'Opponent left', text: 'Your opponent left the game.', button: 'Wait for a player', onAction: () => { ovUp = false; goOnline(); }, secondary: 'Play vs AI', onSecondary: () => { ovUp = false; setMode('ai'); } });
      });
      api.net.on('rejoin', p => { if (online() && N.role === 'host' && p && N.live) api.net.sendTo(p.id, snapMsg()); });
      api.net.on('lobby', () => { if (online() && N.role === 'guest') goOnline(); });
      api.net.on('close', reason => {
        if (!online() || N.role !== 'guest') return;
        N.role = null; N.live = false; gen++; cancelAI(); ovUp = true;
        paint(); sh.status('Connection closed', 'loss'); S.audio.lose();
        const t = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host left, so the game ended.' : 'The connection to the host was lost.';
        api.overlay({ kicker: 'Online', title: reason === 'kicked' ? 'Removed' : reason === 'host-left' ? 'Host left' : 'Connection lost', text: t, button: 'New online game', onAction: () => { ovUp = false; goOnline(); }, secondary: 'Play vs AI', onSecondary: () => { ovUp = false; setMode('ai'); } });
      });
      api.interval(() => { if (online()) { conn(); paintSub(); } }, 1000);
    }
    function onButton(id) {
      S.audio.prime();
      if (id === 'new') { sure = false; newGame(); }
      else if (id === 'leave') setMode('ai');
      else if (id === 'lobby') goOnline();
      else if (id === 'rematch') rematch();
      else if (id === 'undo') { if (!online() && !over && S.undo && S.undo(model, me)) { cancelAI(); gen++; started = true; afterAct(false); } }
      else if (id === 'resign') {
        if (!sure) { sure = true; paintButtons(); const g = gen; api.timeout(() => { if (g === gen && sure) { sure = false; paintButtons(); } }, 2600); return; }
        sure = false; perform(me, { k: 'resign' });
      }
      else if (S.onButton) S.onButton(id, sh);
    }
    side.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    side.addEventListener('click', e => {
      const bt = e.target.closest('button');
      if (!bt) return;
      if (bt.dataset.b) return onButton(bt.dataset.b);
      const key = bt.parentNode.dataset.k;
      if (!key || String(opt[key]) === bt.dataset.v) return;
      S.audio.prime(); api.sfx('tick');
      const f = fields.find(x => x.key === key), val = optVal(f, bt.dataset.v);
      if (key === 'mode') return setMode(val);
      opt[key] = val; api.save({ ...opt });
      if (f.onChange) f.onChange(opt, key);
      if (f.live) { paint(); dirtyF = true; return; }
      if (!model || over || !started || (online() && N.role !== 'host')) { paint(); if (online() && N.role === 'host' && (over || !started) && !N.live) return; if (online()) { pending = true; paint(); } else newGame(); }
      else { pending = true; paint(); api.toast('Applies to the next game'); }
    });
    const mayPlay = () => !!model && !over && !ovUp && !ai && (!online() || N.live) && S.canAct(model, me);
    const toPt = (e, down) => { const p = cv.toLocal(e); return S.pick(p, e.pointerType === 'touch', model); };
    cvs.addEventListener('pointerdown', e => {
      if (e.button > 0 || ovUp || !e.isPrimary) return;
      e.preventDefault(); S.audio.prime();
      cursor = -1;
      const tch = e.pointerType === 'touch';
      const pt = toPt(e, true);
      drag = { id: e.pointerId, pt, touch: tch, moved: false };
      try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
      hover = pt; dirtyF = true;
    });
    cvs.addEventListener('pointermove', e => {
      const pt = toPt(e);
      if (drag && e.pointerId === drag.id) { drag.pt = pt; drag.moved = true; hover = pt; dirtyF = true; }
      else if (e.pointerType !== 'touch' && pt !== hover) { hover = pt; dirtyF = true; }
    });
    cvs.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !drag) { hover = -1; dirtyF = true; } });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, pt = toPt(e);
      drag = null;
      if (e.type === 'pointerup') {
        const p = d.touch ? d.pt : pt;
        if (p >= 0 && !ovUp) clickAt(p);
      }
      if (d.touch) hover = -1;
      dirtyF = true;
    };
    cvs.addEventListener('pointerup', up);
    cvs.addEventListener('pointercancel', up);
    cvs.addEventListener('contextmenu', e => e.preventDefault());
    function clickAt(pt) {
      if (!model || over) return;
      if (!mayPlay() && !(model.phase() === 'mark' && !ai && (!online() || N.live))) return;
      const a = S.click(model, pt, me, sh);
      if (!a) { if (S.reject) S.reject(sh, pt); return; }
      if (!perform(me, a)) { S.audio.bad(); }
    }
    api.on(window, 'keydown', e => {
      if (ovUp || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (dir) {
        e.preventDefault();
        cursor = S.step(cursor, dir[0], dir[1], model);
        hover = -1; dirtyF = true;
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        if (cursor < 0 || e.repeat) return;
        e.preventDefault(); clickAt(cursor);
      } else if (e.code === 'KeyU' && !e.repeat) onButton('undo');
      else if (e.code === 'KeyN' && !e.repeat && !online()) onButton('new');
      else if (S.key && S.key(e, sh)) e.preventDefault();
    });
    api.loop(() => {
      if (dirtyF || (S.busy && S.busy(sh))) { dirtyF = false; S.draw(cv.ctx, sh); }
    });
    api.interval(() => { if (ai) { aiInfo = ai.info ? ai.info() : ''; paintSub(); } }, 300);
    return {
      start() { if (api.net.invite) { opt.mode = 'online'; goOnline(); } else newGame(); },
      sh, newGame, setMode
    };
  }
  const BSZ = 640, FACE = { x: 20, y: 12, s: 600 };
  const geo = (n, pad) => {
    const p = pad || 40, span = FACE.s - 2 * p, cell = span / (n - 1);
    return { n, x0: FACE.x + p, y0: FACE.y + p, cell, span };
  };
  const LETTERS = 'ABCDEFGHJKLMNOPQRST';
  const WOOD = {
    kaya: { base: '#e2b565', lines: ['#c58d3f', '#f1cf8c', '#b27a30', '#d8a557'], edge: '#a9772f', edge2: ['#8c5f22', '#c99a52', '#775019'], line: '#33230f', lab: 'rgba(66,42,16,.72)' },
    shin: { base: '#ecc27a', lines: ['#d29d4f', '#f7dca0', '#be8a3d', '#e3b569'], edge: '#b8853a', edge2: ['#946729', '#d2a65f', '#7e5a22'], line: '#2f2111', lab: 'rgba(70,46,18,.7)' }
  };
  function boardTexture(g, hoshi, wood, seed, letters) {
    const d = dprOf(), W = WOOD[wood] || WOOD.kaya, c = cnv(BSZ * d, BSZ * d), x = c.getContext('2d'), rand = rng(seed || 7);
    x.scale(d, d);
    let gr = x.createRadialGradient(BSZ / 2, BSZ / 2, 80, BSZ / 2, BSZ / 2, BSZ * .78);
    gr.addColorStop(0, '#3a332c'); gr.addColorStop(1, '#171411');
    x.fillStyle = gr; x.fillRect(0, 0, BSZ, BSZ);
    x.save(); x.globalAlpha = .08;
    for (let i = 0; i < 60; i++) { x.fillStyle = rand() < .5 ? '#fff' : '#000'; x.fillRect(rand() * BSZ, rand() * BSZ, 40 + rand() * 120, 1); }
    x.restore();
    const F = FACE, T = 14;
    x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 26; x.shadowOffsetY = 12;
    x.fillStyle = '#000'; rr(x, F.x, F.y + 4, F.s, F.s + T - 4, 5); x.fill(); x.restore();
    grain(x, F.x, F.y + F.s - 4, F.s, T + 4, W.edge, W.edge2, rand, false, 1.2);
    gr = x.createLinearGradient(0, F.y + F.s, 0, F.y + F.s + T);
    gr.addColorStop(0, 'rgba(0,0,0,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.5)');
    x.fillStyle = gr; x.fillRect(F.x, F.y + F.s, F.s, T);
    x.save(); rr(x, F.x, F.y, F.s, F.s, 4); x.clip();
    grain(x, F.x, F.y, F.s, F.s, W.base, W.lines, rand, false, 1.3);
    for (let i = 0; i < 7; i++) {
      const yy = F.y + rand() * F.s, hh = 18 + rand() * 60;
      gr = x.createLinearGradient(0, yy, 0, yy + hh);
      gr.addColorStop(0, 'rgba(120,70,20,0)'); gr.addColorStop(.5, `rgba(${rand() < .5 ? '120,70,20' : '255,235,190'},${(.05 + rand() * .07).toFixed(3)})`); gr.addColorStop(1, 'rgba(120,70,20,0)');
      x.fillStyle = gr; x.fillRect(F.x, yy, F.s, hh);
    }
    gr = x.createLinearGradient(F.x, F.y, F.x + F.s, F.y + F.s);
    gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,30,0,.22)');
    x.fillStyle = gr; x.fillRect(F.x, F.y, F.s, F.s);
    gr = x.createRadialGradient(F.x + F.s / 2, F.y + F.s / 2, F.s * .35, F.x + F.s / 2, F.y + F.s / 2, F.s * .75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,30,0,.25)');
    x.fillStyle = gr; x.fillRect(F.x, F.y, F.s, F.s);
    x.restore();
    x.strokeStyle = 'rgba(255,240,200,.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(F.x + 3, F.y + F.s - 2); x.lineTo(F.x + 3, F.y + 3); x.lineTo(F.x + F.s - 2, F.y + 3); x.stroke();
    x.strokeStyle = 'rgba(40,20,0,.4)'; x.beginPath(); x.moveTo(F.x + F.s - 1.5, F.y + 3); x.lineTo(F.x + F.s - 1.5, F.y + F.s - 1.5); x.lineTo(F.x + 3, F.y + F.s - 1.5); x.stroke();
    const { n, x0, y0, cell } = g, ax = i => x0 + i * cell, ay = i => y0 + i * cell;
    x.lineCap = 'square';
    x.strokeStyle = W.line;
    for (let i = 0; i < n; i++) {
      const edge = i === 0 || i === n - 1;
      x.lineWidth = edge ? 1.9 : n > 15 ? 1 : 1.2;
      x.beginPath(); x.moveTo(ax(i) + .5, y0 - (edge ? .9 : 0)); x.lineTo(ax(i) + .5, y0 + (n - 1) * cell + (edge ? .9 : 0)); x.stroke();
      x.beginPath(); x.moveTo(x0 - (edge ? .9 : 0), ay(i) + .5); x.lineTo(x0 + (n - 1) * cell + (edge ? .9 : 0), ay(i) + .5); x.stroke();
    }
    x.fillStyle = W.line;
    for (const [r, cc] of hoshi) { x.beginPath(); x.arc(ax(cc) + .5, ay(r) + .5, Math.max(2.6, cell * .1), 0, 7); x.fill(); }
    x.font = `800 ${n > 15 ? 12 : 13}px Nunito, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = W.lab;
    for (let i = 0; i < n; i++) {
      const l = (letters || LETTERS)[i];
      x.fillText(l, ax(i), F.y + 21); x.fillText(l, ax(i), F.y + F.s - 21);
      x.fillText(String(n - i), F.x + 21, ay(i) + 1); x.fillText(String(n - i), F.x + F.s - 21, ay(i) + 1);
    }
    return c;
  }
  function stoneSprite(kind, black, cell, d) {
    const S = Math.ceil(cell * 1.5 * d), c = cnv(S, S), x = c.getContext('2d'), R = cell * .485 * d, cx = S / 2, cy = S / 2;
    x.save();
    shadowEll(x, cx + R * .1, cy + R * .3, R * 1.12, R * 1.0, black ? .5 : .42);
    x.restore();
    let g;
    if (kind === 'glass') {
      x.fillStyle = black ? '#050507' : '#a9a9b6';
      x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .35, cy - R * .4, R * .05, cx, cy, R);
      if (black) { g.addColorStop(0, '#8a8a99'); g.addColorStop(.28, '#34343c'); g.addColorStop(.7, '#0b0b0e'); g.addColorStop(1, '#000'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#f2f2f7'); g.addColorStop(.85, '#cfcfda'); g.addColorStop(1, '#9d9dab'); }
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .4, cy - R * .45, 0, cx - R * .4, cy - R * .45, R * .42);
      g.addColorStop(0, `rgba(255,255,255,${black ? .65 : 1})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.strokeStyle = black ? 'rgba(255,255,255,.12)' : 'rgba(0,0,40,.12)'; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, R - d * .8, 0, 7); x.stroke();
      return c;
    }
    if (black) {
      g = x.createRadialGradient(cx - R * .32, cy - R * .38, R * .05, cx, cy, R * 1.02);
      g.addColorStop(0, '#55555c'); g.addColorStop(.35, '#26262a'); g.addColorStop(.8, '#0e0e11'); g.addColorStop(1, '#050506');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .38, cy - R * .42, 0, cx - R * .38, cy - R * .42, R * .45);
      g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, R - d, 0, 7); x.stroke();
    } else {
      x.fillStyle = '#b5b0a0'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .3, cy - R * .34, R * .05, cx, cy, R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f4f1e7'); g.addColorStop(.9, '#dcd7c8'); g.addColorStop(1, '#bfb9a6');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
      x.lineWidth = d * .9;
      for (let i = 1; i <= 4; i++) { x.strokeStyle = `rgba(120,110,85,${(.05 + i * .008).toFixed(3)})`; x.beginPath(); x.arc(cx + R * .12, cy + R * .1, R * (.2 + i * .19), .2 * i, 4.5 + .1 * i); x.stroke(); }
      g = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,60,40,.2)');
      x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2);
      x.restore();
      x.strokeStyle = 'rgba(90,80,55,.25)'; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, R - d * .5, 0, 7); x.stroke();
    }
    return c;
  }
  function gomokuEngine() {
    const N = 15, NN = 225, DR = [0, 1, 1, 1], DC = [1, 0, 1, -1], WIN = 1000000;
    const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const inb = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
    const seg = (b, p, d, c) => {
      const r = (p / N) | 0, cc = p % N;
      let lo = 0, hi = 0;
      while (lo > -5) { const rr = r + DR[d] * (lo - 1), c2 = cc + DC[d] * (lo - 1); if (!inb(rr, c2) || b[rr * N + c2] !== c) break; lo--; }
      while (hi < 5) { const rr = r + DR[d] * (hi + 1), c2 = cc + DC[d] * (hi + 1); if (!inb(rr, c2) || b[rr * N + c2] !== c) break; hi++; }
      return [lo, hi];
    };
    const exactFor = (rule, c) => rule === 'std' || (rule === 'renju' && c === 1);
    const winLine = (b, p, c, rule) => {
      const ex = exactFor(rule, c);
      for (let d = 0; d < 4; d++) {
        const s = seg(b, p, d, c), L = s[1] - s[0] + 1;
        if (ex ? L === 5 : L >= 5) {
          const r = (p / N) | 0, cc = p % N, out = [];
          for (let t = s[0]; t <= s[1]; t++) out.push((r + DR[d] * t) * N + cc + DC[d] * t);
          return out;
        }
      }
      return null;
    };
    const fourList = (b, p, d) => {
      const r = (p / N) | 0, cc = p % N, ts = [];
      for (let t = -4; t <= 4; t++) {
        if (!t) continue;
        const rr = r + DR[d] * t, c2 = cc + DC[d] * t;
        if (!inb(rr, c2)) continue;
        const q = rr * N + c2;
        if (b[q] !== 0) continue;
        b[q] = 1;
        const s = seg(b, q, d, 1);
        if (s[1] - s[0] === 4 && s[0] <= -t && -t <= s[1]) ts.push(t);
        b[q] = 0;
      }
      return ts;
    };
    const openThree = (b, p, d, depth) => {
      const r = (p / N) | 0, cc = p % N;
      for (let t = -4; t <= 4; t++) {
        if (!t) continue;
        const rr = r + DR[d] * t, c2 = cc + DC[d] * t;
        if (!inb(rr, c2)) continue;
        const q = rr * N + c2;
        if (b[q] !== 0) continue;
        b[q] = 1;
        const ts = fourList(b, p, d), open = ts.length === 2 && ts[1] - ts[0] === 5;
        b[q] = 0;
        if (open && !(depth > 0 && forbidden(b, q, depth - 1))) return true;
      }
      return false;
    };
    let fw = '';
    function forbidden(b, p, depth) {
      if (depth === undefined) depth = 2;
      b[p] = 1;
      let res = '';
      let five = false;
      for (let d = 0; d < 4; d++) { const s = seg(b, p, d, 1); if (s[1] - s[0] === 4) five = true; }
      if (!five) {
        let over = false;
        for (let d = 0; d < 4; d++) { const s = seg(b, p, d, 1); if (s[1] - s[0] >= 5) over = true; }
        if (over) res = 'overline';
        else {
          let nf = 0;
          for (let d = 0; d < 4; d++) {
            const ts = fourList(b, p, d);
            nf += ts.length === 2 && ts[1] - ts[0] === 5 ? 1 : ts.length;
          }
          if (nf >= 2) res = 'double-four';
          else {
            let n3 = 0;
            for (let d = 0; d < 4; d++) if (fourList(b, p, d).length === 0 && openThree(b, p, d, depth)) n3++;
            if (n3 >= 2) res = 'double-three';
          }
        }
      }
      b[p] = 0;
      fw = res;
      return !!res;
    }

    function Game(cfg) {
      const rule = cfg.rules, b = new Int8Array(NN), num = new Int16Array(NN);
      let mv = [], res = null, line = null;
      const turn = () => mv.length % 2 === 0 ? 1 : 2;
      const legal = p => {
        if (res || !(p >= 0 && p < NN) || b[p] !== 0) return false;
        if (rule === 'renju' && mv.length === 0) return p === 112;
        if (rule === 'renju' && turn() === 1 && forbidden(b, p)) return false;
        return true;
      };
      const why = p => {
        if (res || !(p >= 0 && p < NN) || b[p] !== 0) return '';
        if (rule === 'renju' && mv.length === 0 && p !== 112) return 'center';
        if (rule === 'renju' && turn() === 1 && forbidden(b, p)) return 'forbidden';
        return '';
      };
      const play = p => {
        if (!legal(p)) return null;
        const c = turn();
        b[p] = c; mv.push(p); num[p] = mv.length;
        const wl = winLine(b, p, c, rule);
        if (wl) { res = { winner: c, by: 'five', line: wl }; line = wl; }
        else if (mv.length >= NN) res = { winner: 0, by: 'full' };
        return { color: c, p, line: wl, draw: !wl && !!res };
      };
      const resign = c => { if (res) return null; res = { winner: 3 - c, by: 'resign' }; return res; };
      const rebuild = list => { b.fill(0); num.fill(0); mv = []; res = null; line = null; for (const p of list) if (!play(p)) break; };
      const undo = k => rebuild(mv.slice(0, Math.max(0, mv.length - k)));
      const forbids = () => {
        const out = [];
        if (rule !== 'renju' || res || turn() !== 1 || !mv.length) return out;
        for (let p = 0; p < NN; p++) if (b[p] === 0 && forbidden(b, p)) out.push(p);
        return out;
      };
      return {
        cfg, b, num, play, legal, why, resign, undo, rebuild, forbids,
        get moves() { return mv; }, get res() { return res; }, set res(v) { res = v; }, get turn() { return turn(); },
        get phase() { return res ? 'over' : 'play'; },
        save: () => ({ mv: mv.slice(), res: res ? JSON.parse(JSON.stringify(res)) : null }),
        load(s) { rebuild(s.mv); if (s.res && !res) res = s.res; if (s.res && s.res.by === 'resign') res = s.res; }
      };
    }

    const W5 = [0, 2, 12, 90, 800, 100000], wv = (kb, kw) => kw === 0 ? W5[kb] : kb === 0 ? -W5[kw] : 0;
    const NB = new Int16Array(4 * NN * 10), WL = [], NEAR = [], CEN = new Int8Array(NN);
    let TF = null, TE = null;
    for (let p = 0; p < NN; p++) {
      const r = (p / N) | 0, c = p % N, nr = [];
      CEN[p] = 7 - Math.max(Math.abs(r - 7), Math.abs(c - 7));
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if ((dr || dc) && inb(r + dr, c + dc)) nr.push((r + dr) * N + c + dc);
      NEAR.push(Int16Array.from(nr));
      for (let d = 0; d < 4; d++) { let i = 0; for (let k = -5; k <= 5; k++) { if (!k) continue; const rr = r + DR[d] * k, cc = c + DC[d] * k; NB[(d * NN + p) * 10 + i++] = inb(rr, cc) ? rr * N + cc : -1; } }
    }
    for (let p = 0; p < NN; p++) {
      const list = [], r = (p / N) | 0, c = p % N;
      for (let d = 0; d < 4; d++) for (let k = 0; k < 5; k++) {
        const sr = r - DR[d] * k, sc = c - DC[d] * k, er = sr + DR[d] * 4, ec = sc + DC[d] * 4;
        if (inb(sr, sc) && inb(er, ec)) list.push(d * NN + sr * N + sc);
      }
      WL.push(Int16Array.from(list));
    }
    const runOf = (a, i) => { let l = i, r = i; while (l > 0 && a[l - 1] === 1) l--; while (r < 10 && a[r + 1] === 1) r++; return [l, r]; };
    const comps = (a, exact) => {
      const set = [];
      for (let s = 1; s <= 5; s++) {
        let k = 0, e = -1, bad = false;
        for (let i = s; i < s + 5; i++) { if (a[i] === 2) bad = true; else if (a[i] === 1) k++; else e = i; }
        if (bad || k !== 4) continue;
        a[e] = 1;
        const rr = runOf(a, e), ln = rr[1] - rr[0] + 1;
        a[e] = 0;
        if ((exact ? ln === 5 : ln >= 5) && set.indexOf(e) < 0) set.push(e);
      }
      return set.length;
    };
    const classify = (a, exact) => {
      const rr = runOf(a, 5), len = rr[1] - rr[0] + 1;
      if (len >= 5) return exact ? (len === 5 ? 6 : 7) : 6;
      const c0 = comps(a, exact);
      if (c0 >= 2) return 5;
      if (c0 === 1) return 4;
      let best = 0;
      for (let j = 0; j < 11; j++) {
        if (a[j] !== 0) continue;
        a[j] = 1;
        const c1 = comps(a, exact);
        a[j] = 0;
        if (c1 >= 2) return 3;
        if (c1 === 1) best = 2;
      }
      return best;
    };
    const buildTab = exact => {
      const t = new Uint8Array(59049), a = new Array(11).fill(0);
      a[5] = 1;
      for (let code = 0; code < 59049; code++) {
        let x = code;
        for (let i = 0; i < 11; i++) { if (i === 5) continue; a[i] = x % 3; x = (x - a[i]) / 3; }
        t[code] = classify(a, exact);
      }
      return t;
    };
    const B = new Int8Array(NN), near = new Uint8Array(NN), wb = new Uint8Array(4 * NN), ww = new Uint8Array(4 * NN), stack = new Int16Array(NN + 8), Z1 = new Int32Array(3 * NN), Z2 = new Int32Array(3 * NN);
    let zs = 2463534242;
    for (let i = 0; i < 3 * NN; i++) { zs ^= zs << 13; zs >>>= 0; zs ^= zs >>> 17; zs ^= zs << 5; zs >>>= 0; Z1[i] = zs | 0; zs ^= zs << 13; zs >>>= 0; zs ^= zs >>> 17; zs ^= zs << 5; zs >>>= 0; Z2[i] = zs | 0; }
    let turn = 1, ev = 0, h1 = 0, h2 = 0, sp = 0, rule = 'free', nodes = 0, endT = 0, aborted = false, tt = new Map(), vcfD = 0, rnd = Math.random;
    let gF5 = 0, gO4 = 0, gF4 = 0, gO3 = 0, gT3 = 0, gOV = 0;
    const GM = [], GS = [], GF = [];
    let tight = false;
    for (let i = 0; i < 64; i++) { GM.push(new Int16Array(NN)); GS.push(new Float64Array(NN)); GF.push(new Uint8Array(NN)); }
    const reset = rl => {
      B.fill(0); near.fill(0); wb.fill(0); ww.fill(0);
      turn = 1; ev = 0; h1 = 0; h2 = 0; sp = 0; rule = rl; tt = new Map();
      if (!TF) { TF = buildTab(false); TE = buildTab(true); }
    };
    const make = p => {
      const c = turn;
      B[p] = c; h1 ^= Z1[c * NN + p]; h2 ^= Z2[c * NN + p]; stack[sp++] = p;
      const wl = WL[p];
      for (let i = 0; i < wl.length; i++) {
        const w = wl[i], kb = wb[w], kw = ww[w];
        ev -= wv(kb, kw);
        if (c === 1) wb[w] = kb + 1; else ww[w] = kw + 1;
        ev += wv(wb[w], ww[w]);
      }
      const nr = NEAR[p];
      for (let i = 0; i < nr.length; i++) near[nr[i]]++;
      turn = 3 - c;
    };
    const unmake = () => {
      const p = stack[--sp];
      turn = 3 - turn;
      const c = turn;
      B[p] = 0; h1 ^= Z1[c * NN + p]; h2 ^= Z2[c * NN + p];
      const wl = WL[p];
      for (let i = 0; i < wl.length; i++) {
        const w = wl[i], kb = wb[w], kw = ww[w];
        ev -= wv(kb, kw);
        if (c === 1) wb[w] = kb - 1; else ww[w] = kw - 1;
        ev += wv(wb[w], ww[w]);
      }
      const nr = NEAR[p];
      for (let i = 0; i < nr.length; i++) near[nr[i]]--;
    };
    const mval = (p, c) => {
      const T = exactFor(rule, c) ? TE : TF;
      gF5 = gO4 = gF4 = gO3 = gT3 = gOV = 0;
      for (let d = 0; d < 4; d++) {
        const base = (d * NN + p) * 10;
        let code = 0, mul = 1;
        for (let i = 0; i < 10; i++) { const q = NB[base + i], st = q < 0 ? 2 : B[q] === 0 ? 0 : B[q] === c ? 1 : 2; code += st * mul; mul *= 3; }
        const cl = T[code];
        if (cl === 6) gF5++; else if (cl === 5) gO4++; else if (cl === 4) gF4++; else if (cl === 3) gO3++; else if (cl === 2) gT3++; else if (cl === 7) gOV++;
      }
      let pot = 0;
      const wl = WL[p];
      for (let i = 0; i < wl.length; i++) { const w = wl[i]; if (c === 1) { if (ww[w] === 0) pot += 1 + wb[w] * 3; } else if (wb[w] === 0) pot += 1 + ww[w] * 3; }
      if (gF5) return 1e6;
      if (gO4 || gF4 >= 2) return 1e5;
      if (gF4 && gO3) return 5e4;
      if (gO3 >= 2) return 2e4;
      return gF4 * 3000 + gO3 * 1200 + gT3 * 150 + pot + CEN[p];
    };
    const banned = p => rule === 'renju' && turn === 1 && (gO4 || gF4 >= 2 || gO3 >= 2 || gOV) && !gF5 && forbidden(B, p);
    const canFive = c => {
      for (let p = 0; p < NN; p++) if (B[p] === 0 && near[p]) { mval(p, c); if (gF5) return p; }
      return -1;
    };
    const fivesAround = (p, c) => {
      const r = (p / N) | 0, cc = p % N, out = [];
      for (let d = 0; d < 4; d++) for (let t = -4; t <= 4; t++) {
        if (!t) continue;
        const rr = r + DR[d] * t, c2 = cc + DC[d] * t;
        if (!inb(rr, c2)) continue;
        const q = rr * N + c2;
        if (B[q] !== 0 || out.indexOf(q) >= 0) continue;
        mval(q, c);
        if (gF5) out.push(q);
      }
      return out;
    };
    const strongFor = c => {
      for (let z = 0; z < NN; z++) {
        if (B[z] !== 0 || !near[z]) continue;
        if (mval(z, c) >= 1e5) { if (rule === 'renju' && c === 1 && !gF5 && forbidden(B, z)) continue; return true; }
      }
      return false;
    };
    const stopped = () => { if (aborted) return true; if ((++nodes & 511) === 0 && clock() > endT) aborted = true; return aborted; };
    const vcf = (depth, ply) => {
      if (depth <= 0 || stopped()) return false;
      const me = turn, op = 3 - me;
      if (canFive(op) >= 0) return false;
      const M = GM[ply], S = GS[ply];
      let n = 0;
      for (let p = 0; p < NN; p++) {
        if (B[p] !== 0 || !near[p]) continue;
        const a = mval(p, me);
        if (a >= 1e6) return true;
        if (gO4 || gF4) { if (banned(p)) continue; M[n] = p; S[n++] = a; }
      }
      for (let i = 1; i < n; i++) { const m = M[i], s = S[i]; let j = i - 1; while (j >= 0 && S[j] < s) { M[j + 1] = M[j]; S[j + 1] = S[j]; j--; } M[j + 1] = m; S[j + 1] = s; }
      const cand = Array.from(M.subarray(0, n));
      for (let i = 0; i < cand.length; i++) {
        const p = cand[i];
        make(p);
        const fv = fivesAround(p, me);
        let ok = false;
        if (fv.length >= 2) ok = canFive(3 - me) < 0;
        else if (fv.length === 1) {
          if (canFive(3 - me) < 0) {
            const q = fv[0];
            make(q);
            ok = vcf(depth - 2, ply + 1);
            unmake();
          }
        }
        unmake();
        if (ok) return true;
        if (aborted) return false;
      }
      return false;
    };
    const vcfRoot = depth => {
      const me = turn;
      if (canFive(3 - me) >= 0) return -1;
      const list = [];
      for (let p = 0; p < NN; p++) {
        if (B[p] !== 0 || !near[p]) continue;
        const a = mval(p, me);
        if (a >= 1e6) return p;
        if ((gO4 || gF4) && !banned(p)) list.push([a, p]);
      }
      list.sort((x, y) => y[0] - x[0]);
      for (const [, p] of list) {
        make(p);
        const fv = fivesAround(p, me);
        let ok = false;
        if (fv.length >= 2) ok = canFive(3 - me) < 0;
        else if (fv.length === 1 && canFive(3 - me) < 0) { make(fv[0]); ok = vcf(depth - 2, 1); unmake(); }
        unmake();
        if (ok) return p;
        if (aborted) return -1;
      }
      return -1;
    };
    const vct = (depth, ply) => {
      if (depth <= 0 || stopped()) return false;
      const me = turn, op = 3 - me;
      if (canFive(op) >= 0) return false;
      const thr = [], oppS = strongFor(op);
      for (let p = 0; p < NN; p++) {
        if (B[p] !== 0 || !near[p]) continue;
        const a = mval(p, me);
        if (a >= 1e5) { if (banned(p)) continue; return true; }
        if (gF4 || (gO3 && !oppS)) { if (banned(p)) continue; thr.push([a + (gF4 ? 5e4 : 0), p, gF4 > 0]); }
      }
      thr.sort((x, y) => y[0] - x[0]);
      for (let k = 0; k < thr.length && k < 8; k++) {
        const p = thr[k][1], isFour = thr[k][2];
        make(p);
        let ok = false;
        if (isFour) {
          const fv = fivesAround(p, me);
          if (fv.length >= 2) ok = canFive(op) < 0;
          else if (fv.length === 1 && canFive(op) < 0) { make(fv[0]); ok = vct(depth - 2, ply + 1); unmake(); }
        } else {
          const defs = [];
          for (let q = 0; q < NN; q++) {
            if (B[q] !== 0 || !near[q]) continue;
            const dv = mval(q, op) + mval(q, me) * .5;
            defs.push([dv, q]);
          }
          defs.sort((x, y) => y[0] - x[0]);
          let all = true, cnt = 0;
          for (let i = 0; i < defs.length && cnt < 12 && all; i++) {
            const q = defs[i][1];
            make(q);
            cnt++;
            let wins = false;
            if (canFive(me) >= 0) wins = true;
            else {
              if (strongFor(me)) { wins = true; } else {
                let oppFour = false;
                mval(q, op);
                if (gF4 || gO4) oppFour = true;
                if (oppFour) { all = false; }
                else wins = vct(depth - 2, ply + 1);
              }
            }
            unmake();
            if (!wins) all = false;
            if (aborted) { all = false; break; }
          }
          ok = all && cnt > 0;
        }
        unmake();
        if (ok) return true;
        if (aborted) return false;
      }
      return false;
    };
    const vctRoot = depth => {
      const me = turn;
      if (canFive(3 - me) >= 0) return -1;
      const thr = [], oppS = strongFor(3 - me);
      for (let p = 0; p < NN; p++) {
        if (B[p] !== 0 || !near[p]) continue;
        const a = mval(p, me);
        if (a >= 1e5 && !banned(p)) return p;
        if ((gF4 || (gO3 && !oppS)) && !banned(p)) thr.push([a + (gF4 ? 5e4 : 0), p]);
      }
      thr.sort((x, y) => y[0] - x[0]);
      for (let k = 0; k < thr.length && k < 8; k++) {
        const p = thr[k][1];
        make(p);
        const ok = vct(depth - 1, 1);
        unmake();
        if (ok) return p;
        if (aborted) return -1;
      }
      return -1;
    };

    const gen = (me, ply, K, root) => {
      const op = 3 - me, M = GM[ply], S = GS[ply], F = GF[ply];
      let n = 0, strongP = -1, blocks = [], thr = false;
      for (let p = 0; p < NN; p++) {
        if (B[p] !== 0 || !near[p]) continue;
        const a = mval(p, me), f5a = gF5, strongA = a >= 1e5, ban = banned(p), mf = gF4 || gO4;
        if (f5a) return { win: true, p };
        const dv = mval(p, op), f5d = gF5;
        if (f5d) { blocks.push(p); continue; }
        if (ban) continue;
        if (strongA && strongP < 0) strongP = p;
        if (gO4) thr = true;
        F[n] = (mf ? 1 : 0) | (gF4 || gO4 ? 2 : 0);
        M[n] = p; S[n++] = a + dv * .95;
      }
      if (tight && thr && !blocks.length && strongP < 0) {
        let k = 0;
        for (let i = 0; i < n; i++) if (F[i]) { M[k] = M[i]; S[k] = S[i]; F[k++] = F[i]; }
        if (k) n = k;
      }
      if (blocks.length >= 2) return { lose: true };
      if (blocks.length === 0 && strongP >= 0 && !root) return { win: true, p: strongP, quick: true };
      if (blocks.length === 1) {
        const p = blocks[0];
        if (rule === 'renju' && me === 1) { mval(p, me); if (banned(p)) return { lose: true }; }
        M[0] = p; S[0] = 1; return { n: 1 };
      }
      for (let i = 1; i < n; i++) { const m = M[i], s = S[i]; let j = i - 1; while (j >= 0 && S[j] < s) { M[j + 1] = M[j]; S[j + 1] = S[j]; j--; } M[j + 1] = m; S[j + 1] = s; }
      return { n: Math.min(n, K) };
    };
    const leaf = () => (turn === 1 ? ev : -ev) + 25;
    const ab = (d, alpha, beta, ply) => {
      if (stopped()) return 0;
      const me = turn, key = (h1 >>> 0) * 2097152 + (h2 & 2097151), ent = tt.get(key);
      let tm = -1;
      if (ent) {
        tm = ent.m;
        if (ent.d >= d) {
          if (ent.f === 0) return ent.s;
          if (ent.f === 1 && ent.s >= beta) return ent.s;
          if (ent.f === 2 && ent.s <= alpha) return ent.s;
        }
      }
      if (d <= 0) {
        if (vcfD > 0 && ply < 48) {
          const sv = vcfD;
          if (vcf(Math.min(sv, 10), ply)) return WIN - ply;
          if (aborted) return 0;
        }
        return leaf();
      }
      const K = d >= 6 ? 8 : d >= 4 ? 10 : 12, g = gen(me, ply, K, false);
      if (g.win) return WIN - ply - (g.quick ? 2 : 0);
      if (g.lose) return -WIN + ply + 2;
      if (g.n === 0) return 0;
      const M = GM[ply], list = Array.from(M.subarray(0, g.n));
      if (tm >= 0) { const i = list.indexOf(tm); if (i > 0) { list.splice(i, 1); list.unshift(tm); } }
      let best = -Infinity, bm = list[0], flag = 2;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        make(p);
        let s;
        if (i === 0) s = -ab(d - 1, -beta, -alpha, ply + 1);
        else { s = -ab(d - 1, -alpha - 1, -alpha, ply + 1); if (s > alpha && s < beta && !aborted) s = -ab(d - 1, -beta, -alpha, ply + 1); }
        unmake();
        if (aborted) return 0;
        if (s > best) { best = s; bm = p; }
        if (s > alpha) { alpha = s; flag = 0; }
        if (alpha >= beta) { flag = 1; break; }
      }
      if (tt.size < 400000) tt.set(key, { d, f: flag, s: best, m: bm });
      return best;
    };

    const think = (state, cfg) => {
      reset(state.rules);
      for (let i = 0; i < state.moves.length; i++) make(state.moves[i]);
      const me = turn, op = 3 - me, lvl = cfg.level | 0;
      const t0 = clock();
      endT = t0 + (cfg.ms || 500); aborted = false; nodes = 0; vcfD = 0;
      if (state.moves.length === 0) return { move: rule === 'renju' ? 112 : 112 };
      const info = { depth: 0, nodes: 0, how: '' };
      tight = lvl >= 4;
      const rcand = () => {
        const out = [];
        for (let p = 0; p < NN; p++) {
          if (B[p] !== 0 || !near[p]) continue;
          const a = mval(p, me), f5 = gF5, ban = banned(p), mf = gF4 || gO4;
          const dv = mval(p, op);
          out.push({ p, a, d: dv, f5, ban, s: a + dv * .95, df: mf || gF4 || gO4, o3: gO4 });
        }
        return out;
      };
      let cs = rcand();
      const mine = cs.find(x => x.f5 && !x.ban);
      if (mine) return { move: mine.p, how: 'five' };
      const blk = cs.filter(x => x.d >= 1e6 && !x.ban);
      const miss = lvl === 0 ? .12 : lvl === 1 ? .04 : 0;
      cs = cs.filter(x => !x.ban);
      if (!cs.length) return { move: -1 };
      if (blk.length && rnd() >= miss) return { move: blk[0].p, how: 'block' };
      cs.sort((x, y) => y.s - x.s);
      if (lvl <= 1) {
        const pickN = lvl === 0 ? 7 : 3, pool = cs.slice(0, pickN);
        const top = pool[0].s;
        const w = pool.map((x, i) => Math.max(.02, (x.s + 50) / (top + 50)) ** (lvl === 0 ? 1 : 3) * (i === 0 ? 1.4 : 1));
        let tot = 0; for (const v of w) tot += v;
        let r = rnd() * tot, k = 0;
        for (; k < pool.length - 1 && r > w[k]; k++) r -= w[k];
        if (lvl === 1 && cs[0].a >= 1e5) return { move: cs[0].p, how: 'open four' };
        return { move: pool[k].p, how: 'pick' };
      }
      if (lvl >= 2 && state.moves.length <= 3) { const pool = cs.slice(0, 4); return { move: pool[(rnd() * pool.length) | 0].p, how: 'opening' }; }
      if (lvl >= 2 && cs[0].a >= 1e5) return { move: cs[0].p, how: 'open four' };
      const maxD = [0, 0, 4, 6, 12][lvl] || 4, vd = [0, 0, 6, 10, 14][lvl] || 6;
      vcfD = 0;
      if (lvl >= 3) {
        const vm = vcfRoot(vd + 2);
        if (vm >= 0) return { move: vm, how: 'vcf' };
        aborted = false;
      } else {
        const vm = vcfRoot(6);
        if (vm >= 0) return { move: vm, how: 'vcf' };
        aborted = false;
      }
      if (lvl >= 3) {
        const save = endT;
        endT = Math.min(save, clock() + (cfg.ms || 500) * .3);
        const vm = vctRoot(lvl === 4 ? 8 : 6);
        endT = save;
        if (vm >= 0 && !aborted) return { move: vm, how: 'vct' };
        aborted = false;
      }
      vcfD = lvl >= 3 ? vd : lvl === 2 ? 6 : 0;
      const rootK = lvl === 2 ? 14 : 18, tc = tight && cs.some(x => x.o3) ? cs.filter(x => x.df) : [];
      const list = (tc.length ? tc : cs).slice(0, rootK).map(x => x.p);
      let best = list[0], bestS = -Infinity;
      const scores = new Map();
      for (let d = 1; d <= maxD; d++) {
        let curBest = -1, curS = -Infinity, alpha = -Infinity;
        const ordered = best >= 0 ? [best, ...list.filter(x => x !== best)] : list;
        let done = true;
        const sc = new Map();
        for (let i = 0; i < ordered.length; i++) {
          const p = ordered[i];
          make(p);
          let s;
          if (winLine(B, p, me, rule)) s = WIN;
          else if (i === 0) s = -ab(d - 1, -WIN * 2, -alpha, 1);
          else { s = -ab(d - 1, -alpha - 1, -alpha, 1); if (s > alpha && !aborted) s = -ab(d - 1, -WIN * 2, -alpha, 1); }
          unmake();
          if (aborted) { done = false; break; }
          sc.set(p, s);
          if (s > curS) { curS = s; curBest = p; }
          if (s > alpha) alpha = s;
        }
        if (done && curBest >= 0) { best = curBest; bestS = curS; info.depth = d; scores.clear(); for (const [k, v] of sc) scores.set(k, v); if (curS >= WIN - 100) break; if (curS <= -WIN + 100) break; }
        else break;
        if (clock() > endT) break;
      }
      info.nodes = nodes;
      if (lvl === 2 && scores.size > 1) {
        const arr = [...scores.entries()].sort((x, y) => y[1] - x[1]);
        if (arr[0][1] < WIN - 100) {
          const pool = arr.filter(x => x[1] >= arr[0][1] - 60).slice(0, 3);
          best = pool[(rnd() * pool.length) | 0][0];
        }
      }
      return { move: best, score: bestS, depth: info.depth, nodes, how: 'search' };
    };

    return { Game, think, forbidden, winLine, N, NN, seg, why: () => fw, setRnd: f => { rnd = f; } };
  }
  const GM_NAMES = { 1: 'Black', 2: 'White' };
  const GM_CHIP = { 1: 'radial-gradient(circle at 35% 30%,#7b7b88,#2a2a30 50%,#050507)', 2: 'radial-gradient(circle at 35% 30%,#fff,#eeeef4 55%,#a6a6b8)' };
  const GM_THEME = { bg: '#1f272b', pn: '#2b363b', pn2: '#394850', ink: '#eef3f2', mut: '#a9bbb8', acc: '#58c2ae', acc2: '#2f8f7d', accInk: '#06231e', ln: '#46585d', cv: '#161c1f' };
  const gomokuCss = kitCss('.gm-gomoku', GM_THEME);
  const GM_LETTERS = 'ABCDEFGHIJKLMNO';
  const GM_HOSHI = [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]];
  const GM_RULES = { free: 'Freestyle', std: 'Standard', renju: 'Renju' };
  const GM_LEVELS = [
    { name: 'Beginner', ms: 60 },
    { name: 'Easy', ms: 120 },
    { name: 'Medium', ms: 600 },
    { name: 'Hard', ms: 2200 },
    { name: 'Hardest', ms: 4500 }
  ];

  function gomokuModel(E, cfg) {
    const g = E.Game(cfg);
    return {
      g, cfg,
      turnColor: () => g.res ? 0 : g.turn,
      phase: () => g.phase,
      count: () => g.moves.length,
      save: () => g.save(),
      load: s => { g.load(s); },
      act(color, a) {
        if (!a || typeof a !== 'object') return null;
        if (a.k === 'p') {
          if (g.res || g.turn !== color) return null;
          const r = g.play(a.p);
          return r ? { k: 'move', ...r } : null;
        }
        if (a.k === 'resign') {
          if (g.res) return null;
          g.resign(color);
          return { k: 'resign', color };
        }
        return null;
      }
    };
  }

  function mountGomoku(root, api) {
    const E = gomokuEngine(), au = audioKit(api);
    let tex = {}, spr = {}, worker = null, wurl = null, pend = new Map(), seq = 0, pl = {}, winAt = 0, fcache = { n: -1, list: [] };
    const getTex = () => tex.t || (tex.t = boardTexture(geo(15, 36), GM_HOSHI, 'shin', 31, GM_LETTERS));
    const getSpr = cell => {
      const key = Math.round(cell * 10);
      if (!spr[key]) { const d = dprOf(); spr[key] = { 1: stoneSprite('glass', true, cell, d), 2: stoneSprite('glass', false, cell, d), s: cell * 1.5 }; }
      return spr[key];
    };
    const getWorker = () => {
      if (worker !== null) return worker;
      try {
        const src = 'const E=(' + gomokuEngine.toString() + ')();onmessage=e=>{const d=e.data;if(d.warm){E.think({rules:"free",moves:[112,113]},{level:0,ms:1});postMessage({id:0});return}const r=E.think(d.state,d.cfg);postMessage({id:d.id,r});};';
        wurl = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        worker = new Worker(wurl);
        worker.onmessage = e => { const f = pend.get(e.data.id); pend.delete(e.data.id); if (f) f(e.data.r); };
        worker.onerror = () => { const w = worker; worker = false; try { w.terminate(); } catch (er) {} const list = [...pend.values()]; pend.clear(); list.forEach(f => f(undefined)); };
        worker.postMessage({ warm: 1 });
      } catch (e) { worker = false; }
      return worker;
    };
    const fallbackMove = g => {
      const near = [];
      for (let p = 0; p < 225; p++) if (g.b[p] === 0 && g.legal(p)) near.push(p);
      let best = near[0], bd = 1e9;
      for (const p of near) { const d = Math.abs((p / 15 | 0) - 7) + Math.abs(p % 15 - 7); if (d < bd) { bd = d; best = p; } }
      return best;
    };
    function aiGomoku(model, col, opt, cb, sh) {
      const g = model.g, lv = +opt.level, lvl = GM_LEVELS[lv] || GM_LEVELS[2], t0 = now(), tok = ++seq;
      let dead = false;
      const state = { rules: g.cfg.rules, moves: g.moves.slice() }, cfg = { level: lv, ms: lvl.ms };
      const done = r => {
        if (dead) return;
        let mv = r && typeof r.move === 'number' ? r.move : -1;
        if (mv < 0 || !g.legal(mv)) mv = fallbackMove(g);
        const wait = Math.max(0, (lv > 1 ? 480 : 620) - (now() - t0));
        api.timeout(() => { if (!dead) cb({ k: 'p', p: mv }); }, wait);
      };
      const w = getWorker();
      if (w) { pend.set(tok, done); w.postMessage({ id: tok, state, cfg }); }
      else api.timeout(() => { if (!dead) done(E.think(state, { level: lv, ms: Math.min(lvl.ms, 400) })); }, 120);
      return { cancel() { dead = true; pend.delete(tok); }, info: () => lv > 1 ? 'Thinking…' : '' };
    }
    const forbList = g => {
      if (g.cfg.rules !== 'renju' || g.res || g.turn !== 1 || !g.moves.length) return [];
      if (fcache.n !== g.moves.length || fcache.g !== g) fcache = { n: g.moves.length, g, list: g.forbids() };
      return fcache.list;
    };
    const SP = {
      title: 'Gomoku', SZ: BSZ, audio: au,
      fields: [
        { key: 'rules', label: 'Rules', def: 'free', opts: () => [['free', 'Freestyle'], ['std', 'Standard'], ['renju', 'Renju']] },
        { key: 'side', label: 'You play', def: 'black', opts: () => [['black', 'Black'], ['white', 'White'], ['random', 'Random']] },
        { key: 'level', label: 'AI strength', def: 2, opts: () => GM_LEVELS.map((l, i) => [i, l.name]), when: o => o.mode === 'ai' },
        { key: 'nums', label: 'Move numbers', def: 0, opts: () => [[0, 'Off'], [1, 'On']], live: true }
      ],
      chip: GM_CHIP,
      cfgOf: o => ({ rules: o.rules }),
      newModel: cfg => gomokuModel(E, cfg),
      aiName: o => (GM_LEVELS[+o.level] || GM_LEVELS[2]).name,
      ranked: m => m.g.moves.length > 0 && !m.g.res,
      canAct: (m, me) => !m.g.res && m.g.turn === me,
      aiNeeded: (m, col) => !m.g.res && m.g.turn === col,
      ai: aiGomoku,
      undo: (m, me) => {
        const g = m.g, k = g.turn === me ? 2 : 1;
        if (g.moves.length < k) return false;
        g.undo(k);
        return true;
      },
      cardSub: (m, col) => { const n = (m.g.moves.length + (col === 1 ? 1 : 0)) >> 1; return `${GM_NAMES[col]} · ${n} stone${n === 1 ? '' : 's'}`; },
      status(m, c) {
        const g = m.g;
        if (g.turn === c.me) return [g.cfg.rules === 'renju' && c.me === 1 ? 'Your move · avoid the marked points' : 'Your move', 'turn'];
        return [c.online ? 'Waiting for your opponent…' : 'AI is thinking…'];
      },
      buttons(c) {
        const g = c.model.g;
        if (c.online) return [['resign', c.sure ? 'Sure?' : 'Resign', { ghost: 1 }]];
        return [['undo', 'Undo', { dis: g.moves.length < (g.turn === c.me ? 2 : 1) }], ['resign', c.sure ? 'Sure?' : 'Resign', { ghost: 1 }], ['new', 'New game', { ghost: 1 }]];
      },
      pick(p, touchMode, m) {
        if (!m) return -1;
        const G = geo(15, 36);
        let y = p.y;
        if (touchMode) y -= G.cell * 1.4 * clamp01((G.y0 + G.span - p.y) / (G.cell * 3));
        const c = Math.round((p.x - G.x0) / G.cell), r = Math.round((y - G.y0) / G.cell);
        if (c < 0 || c >= 15 || r < 0 || r >= 15) return -1;
        if (!touchMode && Math.hypot(p.x - (G.x0 + c * G.cell), p.y - (G.y0 + r * G.cell)) > G.cell * .75) return -1;
        return r * 15 + c;
      },
      step(cur, dx, dy) {
        if (cur < 0) return 112;
        return clamp((cur / 15 | 0) + dy, 0, 14) * 15 + clamp(cur % 15 + dx, 0, 14);
      },
      click(m, pt, me) {
        const g = m.g;
        if (g.res || g.turn !== me) return null;
        return g.legal(pt) ? { k: 'p', p: pt } : null;
      },
      reject(sh, pt) {
        const g = sh.model.g;
        if (g.res || g.turn !== sh.me || sh.thinking || g.b[pt]) return;
        au.bad();
        const w = g.why(pt);
        if (w === 'center') api.toast('Renju: the first move goes in the center');
        else if (w === 'forbidden') api.toast('Forbidden for Black: ' + ({ overline: 'overline', 'double-four': 'double four', 'double-three': 'double three' }[E.why()] || 'restricted point'));
      },
      start(sh) { pl = {}; winAt = 0; fcache = { n: -1, list: [] }; },
      fx(sh, r, color) {
        const t = now();
        if (r.k === 'move') {
          au.stone(color);
          pl[r.p] = t;
          if (r.line) { winAt = t; }
        }
        sh.dirty();
      },
      fxLoad(sh, before) {
        const g = sh.model.g, t = now(), n = g.moves.length;
        for (let i = before; i < n; i++) { pl[g.moves[i]] = t + (i - before) * 120; }
        if (n > before) au.stone(n % 2 ? 1 : 2);
        if (g.res && g.res.line) winAt = t;
        sh.dirty();
      },
      busy(sh) {
        const t = now();
        let any = false;
        for (const k in pl) { if (t - pl[k] > 260) delete pl[k]; else any = true; }
        return any || (winAt > 0 && t - winAt < 3200);
      },
      result(m, me) {
        const g = m.g, r = g.res, mv = g.moves.length;
        const rn = GM_RULES[g.cfg.rules];
        if (r.by === 'resign') {
          const loser = 3 - r.winner;
          return { winner: r.winner, why: GM_NAMES[loser] + ' resigned', text: GM_NAMES[loser] + ' resigned after ' + mv + ' moves.', stats: [['Moves', mv], ['Rules', rn]], delay: 700 };
        }
        if (r.by === 'full') return { winner: 0, why: 'Board full', text: 'The board is full with no winner.', stats: [['Moves', mv], ['Rules', rn]], delay: 700 };
        return { winner: r.winner, why: 'Five in a row', text: GM_NAMES[r.winner] + ' made ' + (g.cfg.rules === 'free' ? 'five or more' : 'exactly five') + ' in a row on move ' + mv + '.', stats: [['Moves', mv], ['Rules', rn], ['Winner', GM_NAMES[r.winner]]], delay: 1500 };
      },
      draw(c, sh) {
        const m = sh.model;
        if (!m) return;
        const g = m.g, G = geo(15, 36), cell = G.cell, sp = getSpr(cell), t = now();
        c.drawImage(getTex(), 0, 0, BSZ, BSZ);
        const px = p => G.x0 + (p % 15) * cell, py = p => G.y0 + ((p / 15) | 0) * cell;
        const put = (p, col, a, sc) => {
          c.globalAlpha = a;
          const w = sp.s * sc;
          c.drawImage(sp[col], px(p) - w / 2, py(p) - w / 2, w, w);
          c.globalAlpha = 1;
        };
        const fl = forbList(g);
        if (fl.length && !sh.over) {
          c.strokeStyle = 'rgba(200,40,30,.85)'; c.lineWidth = 2.2; c.lineCap = 'round';
          const s = cell * .17;
          c.beginPath();
          for (const p of fl) { const x = px(p), y = py(p); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); }
          c.stroke();
        }
        const wl = g.res && g.res.line ? g.res.line : null;
        for (let p = 0; p < 225; p++) {
          const v = g.b[p];
          if (!v) continue;
          let sc = 1, al = 1;
          const t0 = pl[p];
          if (t0 != null) { const k = clamp01((t - t0) / 170); sc = 1 + .22 * (1 - easeOut(k)); al = .4 + .6 * easeOut(k); if (t < t0) { al = 0; } }
          put(p, v, al, sc);
        }
        if (+sh.opt.nums) {
          c.font = `800 ${Math.round(cell * .38)}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          for (let p = 0; p < 225; p++) {
            const v = g.b[p], nm = g.num[p];
            if (!v || !nm) continue;
            c.fillStyle = v === 1 ? '#f2f2f6' : '#202026';
            c.fillText(String(nm), px(p), py(p) + 1);
          }
        }
        const lm = g.moves.length ? g.moves[g.moves.length - 1] : -1;
        if (lm >= 0 && !wl) {
          c.strokeStyle = g.b[lm] === 1 ? '#7fe0cf' : '#d6402f'; c.lineWidth = 2.2;
          c.beginPath(); c.arc(px(lm), py(lm), cell * .2, 0, 7); c.stroke();
        }
        if (wl) {
          const k = clamp01((t - winAt) / 420), pulse = .5 + .5 * Math.sin((t - winAt) / 160);
          const a = wl[0], z = wl[wl.length - 1];
          c.save();
          c.lineCap = 'round';
          c.strokeStyle = `rgba(255,214,90,${.55 * k})`; c.lineWidth = cell * .34;
          c.beginPath(); c.moveTo(px(a), py(a)); c.lineTo(px(a) + (px(z) - px(a)) * k, py(a) + (py(z) - py(a)) * k); c.stroke();
          c.strokeStyle = '#ffd35a'; c.lineWidth = 3;
          for (const p of wl) { c.globalAlpha = k * (.65 + .35 * (t - winAt < 3000 ? pulse : 1)); c.beginPath(); c.arc(px(p), py(p), cell * .5, 0, 7); c.stroke(); }
          c.restore();
        }
        const h = sh.hover;
        if (h >= 0 && !sh.over && !sh.thinking && g.turn === sh.me && g.b[h] === 0) {
          if (g.legal(h)) put(h, sh.me, .5, 1);
          else if (sh.drag) {
            c.strokeStyle = '#d8362b'; c.lineWidth = 3; c.lineCap = 'round'; const x = px(h), y = py(h), s = cell * .22;
            c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke();
          }
        }
        if (sh.cursor >= 0) {
          const x = px(sh.cursor), y = py(sh.cursor), s = cell * .5;
          c.save(); c.strokeStyle = '#ffd35a'; c.lineWidth = 2.6; c.shadowColor = 'rgba(255,211,90,.8)'; c.shadowBlur = 8;
          rr(c, x - s, y - s, s * 2, s * 2, 6); c.stroke(); c.restore();
        }
      }
    };
    stoneShell(root, api, SP).start();
    return { destroy() { pend.clear(); if (worker) { try { worker.terminate(); } catch (e) {} } if (wurl) URL.revokeObjectURL(wurl); } };
  }
  const GM_HELP = 'Click or tap an intersection · drag on touch to aim · arrows + <kbd>Enter</kbd> · <kbd>U</kbd> undo · <kbd>N</kbd> new game';
  Ameplay.register({
    id: 'gomoku',
    title: 'Gomoku',
    category: 'Board',
    blurb: 'Five in a row on a 15x15 board with freestyle, standard and Renju rules.',
    help: GM_HELP,
    better: 'high',
    format: winsFmt,
    width: 760,
    engine: { gomokuEngine },
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16h48M8 32h48M8 48h48M16 8v48M32 8v48M48 8v48"/><circle cx="16" cy="48" r="5" fill="currentColor"/><circle cx="24" cy="40" r="0"/><circle cx="32" cy="32" r="5" fill="currentColor"/><circle cx="48" cy="16" r="5" fill="currentColor"/><circle cx="40" cy="24" r="5" fill="var(--bg,#fff)"/><circle cx="24" cy="40" r="5" fill="var(--bg,#fff)"/></svg>',
    css: gomokuCss,
    mount: mountGomoku
  });
})();
