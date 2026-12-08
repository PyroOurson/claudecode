(() => {
  'use strict';
  const now = () => performance.now();
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const winsFmt = v => v + (v === 1 ? ' win' : ' wins');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function grain(x, X, Y, W, H, base, lines, rand, vert) {
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    x.fillStyle = base; x.fillRect(X, Y, W, H);
    const L = vert ? H : W, Tk = vert ? W : H, n = Math.round(Tk / 1.5);
    for (let i = 0; i < n; i++) {
      const off = rand() * Tk, amp = .5 + rand() * 2.6, fq = .01 + rand() * .03, ph = rand() * 7;
      x.strokeStyle = lines[rand() * lines.length | 0];
      x.globalAlpha = .05 + rand() * .17; x.lineWidth = .35 + rand() * 1.4;
      x.beginPath();
      for (let a = -6; a <= L + 6; a += 5) {
        const q = off + Math.sin(a * fq + ph) * amp + Math.sin(a * fq * 3.1 + ph * 2) * amp * .35;
        if (vert) { if (a === -6) x.moveTo(X + q, Y + a); else x.lineTo(X + q, Y + a); }
        else if (a === -6) x.moveTo(X + a, Y + q); else x.lineTo(X + a, Y + q);
      }
      x.stroke();
    }
    x.restore();
  }
  function knots(x, X, Y, W, H, rand, n, dark) {
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    for (let i = 0; i < n; i++) {
      const cx = X + rand() * W, cy = Y + rand() * H, r = 4 + rand() * 9;
      for (let k = 4; k >= 1; k--) {
        x.strokeStyle = dark; x.globalAlpha = .06 + rand() * .07; x.lineWidth = 1;
        x.beginPath(); x.ellipse(cx, cy, r * k * .55 + rand(), r * k * .3, rand() * .3, 0, 7); x.stroke();
      }
    }
    x.restore();
  }

  const Snd = api => {
    let ac = null, nb = null;
    const ctx = () => {
      if (api.muted) return null;
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
    };
    const tone = (f, d, type, vol, f2, at) => {
      const c = ctx(); if (!c) return;
      const t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .05, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .03);
    };
    const noise = (d, f, q, vol, at) => {
      const c = ctx(); if (!c) return;
      if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
      const t = c.currentTime + (at || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
      s.buffer = nb; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(fl).connect(g).connect(c.destination); s.start(t, Math.random() * .5); s.stop(t + d + .02);
    };
    return {
      clack(v) { const k = v || 1; noise(.05, 1500 + Math.random() * 500, 2.5, .22 * k); tone(190 + Math.random() * 40, .07, 'triangle', .07 * k, 95); },
      slide() { noise(.12, 900, 1.2, .06); },
      shake() { for (let i = 0; i < 12; i++) noise(.045, 2600 + Math.random() * 1800, 3, .07, i * .05 + Math.random() * .02); },
      die() { for (let i = 0; i < 3; i++) { noise(.05, 1700 + Math.random() * 900, 2.5, .17 / (i + 1), i * (.07 + i * .03)); tone(210 + Math.random() * 60, .06, 'triangle', .05 / (i + 1), 110, i * (.07 + i * .03)); } },
      seed() { const f = 1250 + Math.random() * 500; tone(f, .07, 'sine', .035, f * .8); noise(.025, 4200, 4, .05); },
      store() { tone(520, .1, 'sine', .05, 340); noise(.05, 1800, 2, .09); },
      pop() { tone(880, .06, 'sine', .04, 440); },
      mill() { tone(392, .16, 'sine', .06); tone(494, .16, 'sine', .06, 0, .09); tone(587, .26, 'sine', .07, 0, .18); noise(.1, 2500, 2, .06, .18); },
      take() { tone(300, .1, 'triangle', .06, 140); noise(.08, 1100, 1.6, .1); },
      cube() { tone(440, .08, 'square', .02); tone(660, .12, 'square', .02, 0, .08); },
      bad() { tone(200, .16, 'triangle', .06, 120); },
      again() { tone(660, .1, 'sine', .05); tone(990, .18, 'sine', .05, 0, .09); }
    };
  };

  const PAL = (p, th) => `
${p}{--tb-bg:${th.bg};--tb-card:${th.card};--tb-ink:${th.ink};--tb-mute:${th.mute};--tb-acc:${th.acc};--tb-accd:${th.accd};--tb-on:${th.on};--tb-line:${th.line}}`;

  const kitCss = p => `
${p}{display:flex;flex-direction:column;align-items:stretch;gap:10px;width:100%;box-sizing:border-box;padding:12px;border-radius:16px;background:var(--tb-bg);color:var(--tb-ink);font-family:var(--sans);min-height:0}
${p} .tb-cv{position:relative;display:flex;justify-content:center;align-items:center;width:100%}
${p} .tb-cv canvas{flex:none;border-radius:10px;background:transparent;cursor:pointer;box-shadow:0 18px 36px -22px rgba(0,0,0,.85),0 3px 8px -3px rgba(0,0,0,.5);touch-action:none}
${p} .tb-cv canvas[hidden]{display:none}
${p} .tb-dock{display:flex;flex-direction:column;gap:8px;width:100%}
${p} .tb-opts{display:flex;gap:6px 10px;flex-wrap:wrap;justify-content:center}
${p} .tb-seg{display:flex;padding:3px;border-radius:999px;background:var(--tb-card)}
${p} .tb-seg[hidden],${p} .tb-pc[hidden],${p} .tb-btns .g-btn[hidden],${p} .tb-log[hidden]{display:none}
${p} .tb-seg button{min-width:0;border:0;background:none;padding:7px 12px;border-radius:999px;font:800 12.5px/1 var(--sans);color:var(--tb-mute);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s}
${p} .tb-seg button:hover{color:var(--tb-ink)}
${p} .tb-seg button.on{background:var(--tb-acc);color:var(--tb-on)}
${p} .tb-sc{display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,1.15fr) minmax(0,1fr);gap:8px;align-items:stretch}
${p} .tb-pc{display:flex;align-items:center;gap:9px;min-width:0;padding:7px 10px;border-radius:12px;background:var(--tb-card);border:2px solid transparent;transition:border-color .25s,box-shadow .25s}
${p} .tb-pc.on{border-color:var(--tb-acc);box-shadow:0 0 0 3px rgba(255,255,255,.04)}
${p} .tb-chip{flex:none;width:26px;height:26px;border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.25),0 2px 5px rgba(0,0,0,.4)}
${p} .tb-pc div{min-width:0;flex:1}
${p} .tb-pc b{display:block;font-weight:900;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .tb-pc small{display:block;min-height:16px;font-size:12px;font-weight:800;color:var(--tb-mute);line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .tb-pc small em{font-style:normal;color:var(--tb-acc)}
${p} .tb-dots{display:none;gap:3px}
${p} .tb-pc.think .tb-dots{display:flex}
${p} .tb-dots i{width:6px;height:6px;border-radius:50%;background:var(--tb-acc);animation:${p.slice(1)}-dot 1s infinite ease-in-out}
${p} .tb-dots i:nth-child(2){animation-delay:.15s}
${p} .tb-dots i:nth-child(3){animation-delay:.3s}
@keyframes ${p.slice(1)}-dot{0%,80%,100%{transform:scale(.5);opacity:.35}40%{transform:none;opacity:1}}
${p} .tb-st{display:flex;align-items:center;justify-content:center;text-align:center;min-height:34px;padding:4px 8px;font-weight:900;font-size:13.5px;line-height:1.3;color:var(--tb-ink)}
${p} .tb-st.turn{border-radius:12px;background:var(--tb-acc);color:var(--tb-on)}
${p} .tb-st.win{color:#7be0a3}
${p} .tb-st.loss{color:#ff8f7d}
${p} .tb-st.warn{color:#ffc35c}
${p} .tb-log{max-height:58px;overflow:auto;padding:6px 10px;border-radius:12px;background:var(--tb-card);font:700 12px/1.6 var(--mono);color:var(--tb-mute);scrollbar-width:thin}
${p} .tb-log p{margin:0;display:flex;gap:8px;white-space:nowrap}
${p} .tb-log em{font-style:normal;color:var(--tb-acc);min-width:62px}
${p} .tb-log .cur{color:var(--tb-ink)}
${p} .tb-btns{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
${p} .tb-btns .g-btn{flex:0 1 auto;min-width:92px;height:38px;padding:0 16px;background:var(--tb-acc);border-color:var(--tb-acc);color:var(--tb-on);box-shadow:0 3px 0 var(--tb-accd)}
${p} .tb-btns .g-btn:hover{background:var(--tb-acc);border-color:var(--tb-acc);filter:brightness(1.08)}
${p} .tb-btns .g-btn.ghost{background:var(--tb-card);border-color:var(--tb-card);color:var(--tb-ink);box-shadow:0 3px 0 rgba(0,0,0,.28)}
${p} .tb-btns .g-btn.hot{animation:${p.slice(1)}-hot 1.2s infinite}
@keyframes ${p.slice(1)}-hot{50%{box-shadow:0 3px 0 var(--tb-accd),0 0 0 4px rgba(255,255,255,.22)}}
${p} .tb-cn{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:800;color:var(--tb-mute)}
${p} .tb-cn[hidden]{display:none}
${p} .tb-cn i{width:8px;height:8px;border-radius:50%;background:#e0584a}
${p} .tb-cn.on i{background:#3fcf8e;box-shadow:0 0 0 3px rgba(63,207,142,.2)}
@media (max-width:620px){
  ${p}{padding:8px;gap:8px}
  ${p} .tb-opts{order:9}
  ${p} .tb-sc{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  ${p} .tb-st{grid-column:1/-1;grid-row:2;min-height:30px}
  ${p} .tb-btns .g-btn{flex:1 1 40%;min-width:0;padding:0 8px}
}
@media (pointer:coarse){${p} .tb-seg button{min-height:38px}${p} .tb-btns .g-btn{height:42px}}`;

  function mkDock(spec, onSeg, onBtn) {
    const root = el('div', 'tb-dock'), segs = spec.segs || [];
    let h = '';
    if (segs.length) h += '<div class="tb-opts">' + segs.map(s => `<div class="tb-seg" data-k="${s.k}" role="radiogroup" aria-label="${esc(s.lab || s.k)}">${s.vals.map(([v, l]) => `<button type="button" role="radio" aria-checked="false" data-v="${v}">${l}</button>`).join('')}</div>`).join('') + '</div>';
    const pc = i => `<div class="tb-pc" data-i="${i}"><i class="tb-chip"></i><div><b></b><small></small></div><span class="tb-dots"><i></i><i></i><i></i></span></div>`;
    h += `<div class="tb-sc">${pc(0)}<div class="tb-st" role="status" aria-live="polite"></div>${pc(1)}</div>`;
    if (spec.log) h += '<div class="tb-log" hidden></div>';
    h += '<div class="tb-cn" hidden><i></i><span></span></div>';
    h += '<div class="tb-btns">' + Array.from({ length: spec.btns || 4 }, () => '<button type="button" class="g-btn sm" hidden></button>').join('') + '</div>';
    root.innerHTML = h;
    root.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    root.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.b) return onBtn(b.dataset.b);
      const sg = b.closest('.tb-seg');
      if (sg && b.dataset.v !== undefined) onSeg(sg.dataset.k, b.dataset.v);
    });
    const q = s => root.querySelector(s), cards = [...root.querySelectorAll('.tb-pc')], bt = [...root.querySelectorAll('.tb-btns .g-btn')], stEl = q('.tb-st'), logEl = q('.tb-log'), cn = q('.tb-cn');
    return {
      el: root,
      seg(k, v) { const sg = root.querySelector(`.tb-seg[data-k="${k}"]`); if (sg) sg.querySelectorAll('button').forEach(b => { const on = b.dataset.v === String(v); b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); }); },
      segHide(k, hide) { const sg = root.querySelector(`.tb-seg[data-k="${k}"]`); if (sg) sg.hidden = !!hide; },
      segVals(k, vals) { const sg = root.querySelector(`.tb-seg[data-k="${k}"]`); if (sg) sg.innerHTML = vals.map(([v, l]) => `<button type="button" role="radio" aria-checked="false" data-v="${v}">${l}</button>`).join(''); },
      card(i, o) {
        const c = cards[i];
        if (o.hide !== undefined) c.hidden = !!o.hide;
        if (o.name !== undefined) c.querySelector('b').textContent = o.name;
        if (o.sub !== undefined) c.querySelector('small').innerHTML = o.sub;
        if (o.on !== undefined) c.classList.toggle('on', !!o.on);
        if (o.think !== undefined) c.classList.toggle('think', !!o.think);
        if (o.chip !== undefined) c.querySelector('.tb-chip').style.background = o.chip;
      },
      st(t, cls) { stEl.textContent = t; stEl.className = 'tb-st' + (cls ? ' ' + cls : ''); },
      btn(i, label, id, o) {
        const b = bt[i]; if (!b) return;
        o = o || {};
        b.hidden = !label; if (!label) return;
        if (b.textContent !== label) b.textContent = label;
        b.dataset.b = id; b.disabled = !!o.dis;
        b.classList.toggle('ghost', !!o.ghost);
        b.classList.toggle('hot', !!o.hot);
      },
      btns(list) { for (let i = 0; i < bt.length; i++) { const x = list[i]; if (x) this.btn(i, x[0], x[1], x[2]); else this.btn(i, ''); } },
      log(html) { if (!logEl) return; logEl.hidden = !html; if (html) { logEl.innerHTML = html; logEl.scrollTop = logEl.scrollHeight; } },
      conn(on, text) { cn.hidden = on === null; if (on === null) return; cn.classList.toggle('on', !!on); cn.lastChild.textContent = text; }
    };
  }

  function mkView(api, root, box, W, H, wantPortrait) {
    const land = api.canvas(W, H, box), port = wantPortrait ? api.canvas(H, W, box) : null;
    const dock = 150;
    const fit = (c, w, h) => { c.canvas.style.width = `min(100%, ${w}px, calc((100dvh - var(--goff, 250px) - ${dock}px) * ${(w / h).toFixed(4)}))`; c.canvas.style.minWidth = '0'; };
    fit(land, W, H); if (port) { fit(port, H, W); port.canvas.hidden = true; }
    const v = {
      rot: false, W, H, cur: land, dirty: true, w0: 0,
      get ctx() { return v.cur.ctx; },
      get canvas() { return v.cur.canvas; },
      canvases: port ? [land.canvas, port.canvas] : [land.canvas],
      check() {
        if (!port) return false;
        const w = root.clientWidth;
        if (w === v.w0) return false;
        v.w0 = w;
        const rot = w > 0 && w < 600;
        if (rot === v.rot) return false;
        v.rot = rot; v.cur = rot ? port : land;
        land.canvas.hidden = rot; port.canvas.hidden = !rot; v.dirty = true;
        return true;
      },
      begin() {
        const c = v.ctx; c.save(); c.clearRect(0, 0, v.rot ? H : W, v.rot ? W : H);
        if (v.rot) { c.translate(H, 0); c.rotate(Math.PI / 2); }
        return c;
      },
      end() { v.ctx.restore(); },
      local(e) {
        const p = v.cur.toLocal(e);
        return v.rot ? { x: p.y, y: H - p.x } : p;
      }
    };
    return v;
  }

  function table(api, root, G, cfg) {
    const saved = api.load() || {}, opt = {};
    for (const s of cfg.segs) { const m = s.vals.find(([v]) => String(v) === String(saved[s.k])); opt[s.k] = m ? m[0] : s.def; }
    const T = { api, root, G, cfg, opt, snd: Snd(api), mode: 'cpu', role: 'local', me: 0, hs: 0, cpu: [false, true], S: null, guestId: null, streak: 0, touch: false, think: -1 };
    if (matchMedia('(pointer: coarse)').matches) { root.classList.add('touch'); T.touch = true; }
    const box = el('div', 'tb-cv');
    const D = mkDock({ segs: [{ k: 'mode', lab: 'Mode', vals: [['cpu', 'vs CPU'], ['online', 'Online']] }, ...cfg.segs], btns: cfg.btns || 4, log: cfg.log }, onSeg, onBtn);
    root.append(box, D.el);
    T.box = box; T.D = D;
    const send = m => { try { api.net.send(m); } catch (e) {} };
    let cpuTimer = 0, gen = 0, ovUp = false, overDone = false, hooked = false, netTok = 0, inTurn = false, stack = [];
    const persist = () => api.save({ ...opt });
    const cardOf = seat => seat === T.me ? 0 : 1;
    T.name = seat => {
      if (seat === T.me) return 'You';
      if (T.mode === 'cpu') return 'AI';
      if (T.cpu[seat]) return 'Bot';
      const p = (api.net.players || []).find(q => q.id !== api.net.id);
      return p && p.name ? p.name : 'Friend';
    };
    T.mine = () => T.S && G.toAct(T).includes(T.me) && !ovUp;
    T.canUndo = () => T.mode === 'cpu' && stack.length > 0;
    T.overUp = () => ovUp;
    T.online = () => T.mode === 'online';
    T.gen = () => gen;
    T.later = (fn, ms) => { const g = gen; return api.timeout(() => { if (g === gen) fn(); }, ms); };

    function refresh() {
      if (!T.S) return;
      for (const s of cfg.segs) {
        D.seg(s.k, opt[s.k]);
        D.segHide(s.k, s.k === 'diff' ? T.mode !== 'cpu' : T.mode === 'online' && !(T.role === 'host' && G.canRestart(T)));
      }
      D.seg('mode', T.mode);
      G.refresh(T);
      conn();
    }
    T.refresh = refresh;
    function conn() {
      if (T.mode !== 'online' || !T.role) return D.conn(null);
      const bot = T.role === 'host' && T.cpu[1 - T.hs];
      D.conn(bot ? true : !!api.net.connected, bot ? 'Playing a bot' : api.net.connected ? 'Connected' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : 'Connection lost');
    }
    function setThink(seat) {
      if (T.think === seat) return;
      T.think = seat;
      D.card(0, { think: seat === T.me }); D.card(1, { think: seat >= 0 && seat !== T.me });
    }
    function kick() {
      clearTimeout(cpuTimer);
      if (!T.S || T.role === 'guest' || !T.role || overDone) return setThink(-1);
      const seats = G.toAct(T).filter(s => T.cpu[s]);
      if (!seats.length) return setThink(-1);
      const seat = seats[0], g = gen;
      setThink(seat);
      const wait = Math.max(G.wait(T, seat), G.busyUntil ? G.busyUntil(T) - now() : 0);
      cpuTimer = setTimeout(function go() {
        if (g !== gen || !api.alive) return;
        if (api.paused || document.hidden) { cpuTimer = setTimeout(go, 300); return; }
        if (G.busyUntil && G.busyUntil(T) > now() + 30) { cpuTimer = setTimeout(go, G.busyUntil(T) - now()); return; }
        const i = G.cpu(T, seat);
        if (i && i.again) { cpuTimer = setTimeout(go, i.again); return; }
        if (!i || !submit(seat, i)) setThink(-1);
      }, wait);
    }
    T.kick = kick;
    function submit(seat, intent) {
      const ev = G.apply(T, seat, intent);
      if (!ev) return false;
      changed(ev);
      return true;
    }
    function resetSeats() {
      T.cpu = [false, false];
      if (T.mode === 'cpu') T.cpu[1 - T.me] = true; else T.cpu[1 - T.hs] = !T.guestId;
    }
    function changed(ev) {
      const nw = ev.find(e => e.k === 'new');
      if (nw) {
        gen++; clearTimeout(cpuTimer); stack = []; inTurn = false; overDone = false; ovUp = false; api.hideOverlay();
        if (nw.swap) { T.hs ^= 1; T.me = T.role === 'guest' ? 1 - T.hs : T.hs; resetSeats(); }
        api.score(T.mode === 'cpu' ? T.streak : '—');
      }
      G.events(T, ev);
      if (T.role === 'host') { send({ t: 'u', s: T.S, ev, hs: T.hs }); keep(); }
      if (!G.toAct(T).includes(T.me)) inTurn = false;
      refresh(); kick(); checkOver();
    }
    T.act = intent => {
      if (!T.S || ovUp) return false;
      if (T.role === 'guest') { send({ t: 'i', i: intent }); return true; }
      if (T.role !== 'host' && T.role !== 'local') return false;
      const fresh = !inTurn, snap = cfg.snapUndo && T.mode === 'cpu' && fresh && intent.t !== 'next' && intent.t !== 'resign' ? JSON.stringify(T.S) : null;
      const ok = submit(T.me, intent);
      if (ok && snap) stack.push(snap);
      if (ok) inTurn = G.toAct(T).includes(T.me) && !G.result(T);
      return ok;
    };
    T.undo = () => {
      if (!T.canUndo() || ovUp) return;
      gen++; clearTimeout(cpuTimer);
      T.S = JSON.parse(stack.pop()); overDone = false; inTurn = false; api.hideOverlay();
      G.events(T, [{ k: 'sync' }]);
      refresh(); kick();
    };
    const SK = 'gmtb:' + G.title;
    function keep() {
      try {
        if (T.mode !== 'online' || !api.net.code) return;
        if (!T.S || G.result(T) || !G.started(T)) sessionStorage.removeItem(SK);
        else sessionStorage.setItem(SK, JSON.stringify({ code: api.net.code, at: Date.now(), s: T.S, hs: T.hs }));
      } catch (e) { }
    }
    function resumeOffer() {
      let sv = null;
      try { const x = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (x && x.code === api.net.code && x.s && x.s.phase === 'play' && Date.now() - x.at < 432e5) sv = x; } catch (e) { }
      if (!sv) return false;
      ovUp = true;
      const go = () => {
        ovUp = false; api.hideOverlay();
        gen++; clearTimeout(cpuTimer); stack = []; inTurn = false; overDone = false;
        T.S = sv.s; T.hs = sv.hs | 0; T.me = T.hs; resetSeats();
        G.events(T, [{ k: 'sync' }]);
        send({ t: 'u', s: T.S, ev: [{ k: 'sync' }], hs: T.hs });
        refresh(); kick();
      };
      api.overlay({ kicker: 'Online', title: 'Game in progress', text: 'A saved game was found for this party. Resume it or start a new one.', button: 'Resume game', onAction: go, secondary: 'New game', onSecondary: () => { ovUp = false; api.hideOverlay(); begin(); } });
      return true;
    }
    function begin() {
      gen++; clearTimeout(cpuTimer); stack = []; inTurn = false; overDone = false; ovUp = false; api.hideOverlay();
      T.me = T.role === 'guest' ? 1 - T.hs : T.hs;
      resetSeats();
      T.S = G.create(T);
      G.events(T, [{ k: 'new' }]);
      if (T.role === 'host') send({ t: 'u', s: T.S, ev: [{ k: 'new' }], hs: T.hs });
      api.score(T.mode === 'cpu' ? T.streak : '—');
      refresh(); kick();
    }
    function newGame(swap) {
      if (T.role === 'guest') return;
      if (T.mode === 'cpu' && cfg.swap && swap) T.hs ^= 1;
      begin();
    }
    T.newGame = newGame;

    function checkOver() {
      if (overDone || !T.S) return;
      const r = G.result(T);
      if (!r) return;
      overDone = true; inTurn = false;
      const g = gen, res = r.w < 0 ? 'draw' : r.w === T.me ? 'win' : 'loss', fin = r.final !== false;
      let best = false;
      if (T.mode === 'cpu' && fin) { if (res === 'win') { T.streak++; best = api.submit(T.streak); } else if (res === 'loss') T.streak = 0; api.score(T.streak); }
      refresh();
      api.timeout(() => api.sfx(res === 'loss' ? 'lose' : res === 'draw' ? 'pop' : 'win'), 250);
      const wait = Math.max(900, (G.busyUntil ? G.busyUntil(T) - now() : 0) + 650);
      api.timeout(() => {
        if (g !== gen || !T.S) return;
        ovUp = true;
        const on = T.mode === 'online';
        api.overlay({
          kicker: best ? 'New best!' : r.kicker || (res === 'win' ? 'Victory' : res === 'loss' ? 'Defeat' : 'Draw'),
          title: r.title,
          text: r.text + (T.mode !== 'cpu' || !fin ? '' : res === 'win' ? ` Win streak: ${winsFmt(T.streak)}.` : res === 'loss' ? ' Your win streak resets.' : ' Your win streak is safe.'),
          stats: r.stats ? (T.mode === 'cpu' && fin ? [...r.stats, ['Streak', T.streak]] : r.stats) : null,
          button: fin ? (on ? 'Rematch' : 'Play again') : 'Next game',
          onAction: () => { ovUp = false; T.act({ t: 'next' }); refresh(); },
          secondary: 'View board', onSecondary: () => { ovUp = false; refresh(); }
        });
      }, wait);
    }

    function setMode(m) {
      if (m === T.mode) return;
      if (T.mode === 'online') { netTok++; api.net.close(); }
      T.mode = m; T.guestId = null; ovUp = false; api.hideOverlay();
      if (m === 'online') { T.role = null; goOnline(); } else { T.role = 'local'; T.hs = 0; newGame(false); }
    }
    async function goOnline() {
      hook();
      const tok = ++netTok;
      gen++; clearTimeout(cpuTimer); setThink(-1);
      T.mode = 'online'; T.role = null; T.guestId = null; overDone = false; ovUp = false; stack = []; api.hideOverlay();
      D.seg('mode', 'online');
      if (!T.S) { T.role = null; T.me = 0; T.cpu = [false, false]; T.S = G.create(T); G.events(T, [{ k: 'sync' }]); }
      T.role = null;
      G.refresh(T); D.conn(null);
      const r = await api.net.room({ title: G.title, sizes: [2], defaultSize: 2, min: 2, max: 2, bots: true });
      if (!api.alive || tok !== netTok || T.mode !== 'online') return;
      if (!r) return setMode('cpu');
      T.role = r.role;
      if (r.role === 'host') {
        const g = (r.players || []).find(q => !q.host);
        T.guestId = g ? g.id : null;
        T.hs = Math.random() < .5 ? 0 : 1;
        if (!resumeOffer()) begin();
      } else {
        T.S = G.create(T); G.events(T, [{ k: 'sync' }]);
        G.refresh(T); D.st('Connected · waiting for the host…');
      }
    }
    function hook() {
      if (hooked) return;
      hooked = true;
      api.net.on('data', onData);
      api.net.on('leave', p => {
        if (T.mode !== 'online' || T.role !== 'host' || !p || p.id !== T.guestId) return;
        T.guestId = null; T.cpu[1 - T.hs] = true;
        api.toast((p.name || 'Your friend') + ' left. A bot takes the seat.');
        refresh(); kick();
      });
      api.net.on('rejoin', p => {
        if (T.mode === 'online' && T.role === 'host' && p && p.id === T.guestId && T.S) api.net.sendTo(p.id, { t: 'u', s: T.S, ev: [{ k: 'sync' }], hs: T.hs });
      });
      api.net.on('lobby', () => { if (T.mode === 'online' && T.role !== 'host') goOnline(); });
      api.net.on('close', reason => {
        if (T.mode !== 'online' || T.role !== 'guest') return;
        T.role = null; gen++; ovUp = true; clearTimeout(cpuTimer);
        api.sfx('lose');
        const kicked = reason === 'kicked', left = reason === 'host-left';
        api.overlay({
          kicker: 'Online', title: kicked ? 'You were removed' : left ? 'The host left' : 'Connection lost',
          text: kicked ? 'The host removed you from the party.' : left ? 'The host ended the party.' : 'The connection to the host was lost.',
          button: 'New party', onAction: () => { ovUp = false; goOnline(); },
          secondary: 'Play vs CPU', onSecondary: () => { ovUp = false; setMode('cpu'); }
        });
      });
      api.interval(() => { if (T.mode === 'online') conn(); }, 1000);
    }
    function onData(d, from) {
      if (!d || typeof d !== 'object' || T.mode !== 'online') return;
      if (api.net.role === 'host') {
        if (d.t === 'i' && d.i && typeof d.i === 'object' && T.role === 'host' && T.S && from === T.guestId) submit(1 - T.hs, d.i);
      } else if (d.t === 'u' && d.s && typeof d.s === 'object') {
        T.role = 'guest'; T.hs = d.hs | 0; T.me = 1 - T.hs;
        const ev = Array.isArray(d.ev) ? d.ev : [];
        T.S = d.s;
        if (ev.some(e => e.k === 'new' || e.k === 'sync')) { gen++; overDone = false; ovUp = false; api.hideOverlay(); }
        G.events(T, ev);
        if (ev.some(e => e.k === 'new')) api.score('—');
        refresh(); checkOver();
      }
    }

    function onSeg(k, v) {
      if (k === 'mode') return setMode(v);
      const s = cfg.segs.find(x => x.k === k), m = s && s.vals.find(([x]) => String(x) === v);
      if (!m || opt[k] === m[0]) return;
      api.sfx('tick');
      opt[k] = m[0]; persist(); D.seg(k, m[0]);
      if (k === 'diff') return;
      if (T.mode === 'cpu') newGame(false);
      else if (T.role === 'host' && G.canRestart(T)) begin();
    }
    function onBtn(id) {
      if (id === 'leave') return setMode('cpu');
      if (id === 'lobby') { if (T.role === 'host') goOnline(); return; }
      if (id === 'undo') return T.undo();
      if (id === 'next') { api.sfx('tick'); return T.act({ t: 'next' }); }
      if (id === 'new') {
        if (T.mode !== 'cpu') return;
        const live = !G.result(T) && G.started(T);
        if (live && T.streak) { api.toast('Resigned · streak reset'); T.streak = 0; }
        return newGame(!live);
      }
      G.btn(T, id);
    }
    T.start = () => {
      if (api.net.invite) { T.mode = 'online'; T.role = null; goOnline(); }
      else { T.role = 'local'; begin(); }
    };
    return T;
  }

  const maOwn = s => 6 + 7 * s;
  const maOpp = j => 12 - j;
  function maSow(P, s, p) {
    const idx = 7 * s + p, skip = maOwn(1 - s), own = maOwn(s);
    let n = P[idx], i = idx, last = idx;
    const path = [];
    P[idx] = 0;
    while (n > 0) {
      i = (i + 1) % 14;
      if (i === skip) continue;
      P[i]++; n--; path.push(i); last = i;
    }
    let cap = null;
    if (last !== own && last >= 7 * s && last <= 7 * s + 5 && P[last] === 1 && P[maOpp(last)] > 0) {
      const o = maOpp(last), tot = P[o] + 1;
      cap = { p: last, o, n: tot };
      P[own] += tot; P[last] = 0; P[o] = 0;
    }
    return { path, cap, extra: last === own, last };
  }
  function maSides(P) {
    let a = 0, b = 0;
    for (let i = 0; i < 6; i++) { a += P[i]; b += P[7 + i]; }
    return [a, b];
  }
  function maSweep(P) {
    const [a, b] = maSides(P);
    if (a && b) return false;
    P[6] += a; P[13] += b;
    for (let i = 0; i < 6; i++) { P[i] = 0; P[7 + i] = 0; }
    return true;
  }
  function maNew(T, prev) {
    const seeds = T.opt.seeds, P = new Array(14).fill(seeds);
    P[6] = 0; P[13] = 0;
    return { pits: P, turn: prev ? 1 - prev.first : 0, first: prev ? 1 - prev.first : 0, phase: 'play', seeds, rdy: [false, false], log: [], res: null, n: 0, last: null };
  }
  function maApply(T, seat, i) {
    const S = T.S;
    if (!i || typeof i.t !== 'string') return null;
    if (i.t === 'next') {
      if (S.phase !== 'over') return null;
      S.rdy[seat] = true;
      if (!S.rdy.every((r, q) => r || T.cpu[q])) return [{ k: 'rdy' }];
      const N = maNew(T, S);
      for (const k of Object.keys(S)) delete S[k];
      Object.assign(S, N);
      return [{ k: 'new', swap: false }];
    }
    if (S.phase !== 'play') return null;
    if (i.t === 'resign') {
      S.phase = 'over';
      S.res = { w: 1 - seat, a: S.pits[6], b: S.pits[13], kind: 'resign' };
      return [{ k: 'over' }];
    }
    if (i.t !== 'mv' || seat !== S.turn || !Number.isInteger(i.p) || i.p < 0 || i.p > 5 || !S.pits[7 * seat + i.p]) return null;
    const P = S.pits, pre = P.slice(), r = maSow(P, seat, i.p);
    S.n++;
    const over = maSweep(P);
    let note = r.extra ? 'extra turn' : r.cap ? 'captures ' + r.cap.n : '';
    S.log.push({ s: seat, p: i.p, n: pre[7 * seat + i.p], x: note });
    const ev = { k: 'sow', s: seat, f: 7 * seat + i.p, path: r.path, cap: r.cap, extra: r.extra && !over, pre, post: P.slice(), over };
    S.last = { s: seat, f: ev.f, end: r.last };
    if (over) {
      S.phase = 'over';
      S.res = { w: P[6] > P[13] ? 0 : P[6] < P[13] ? 1 : -1, a: P[6], b: P[13], kind: 'end' };
    } else if (!r.extra) S.turn = 1 - seat;
    return [ev];
  }

  let MA_T0 = 0, MA_N = 0, MA_STOP = false;
  function maEval(P, root) {
    const ro = maOwn(root), op = maOwn(1 - root);
    const side = root ? 7 : 0, oside = root ? 0 : 7;
    let mine = 0, theirs = 0;
    for (let i = 0; i < 6; i++) { mine += P[side + i]; theirs += P[oside + i]; }
    return (P[ro] - P[op]) + .28 * (mine - theirs);
  }
  function maSearch(P, s, d, al, be, root) {
    if (++MA_N % 512 === 0 && performance.now() > MA_T0) MA_STOP = true;
    if (MA_STOP) return 0;
    const ro = maOwn(root), op = maOwn(1 - root);
    if (d <= 0) return maEval(P, root);
    const maxi = s === root, base = 7 * s, own = maOwn(s);
    let best = maxi ? -1e9 : 1e9, any = false;
    const order = [];
    for (let p = 5; p >= 0; p--) {
      const n = P[base + p];
      if (!n) continue;
      order.push(p);
    }
    order.sort((a, b) => (P[base + b] === 6 - b ? 1 : 0) - (P[base + a] === 6 - a ? 1 : 0));
    for (const p of order) {
      any = true;
      const Q = P.slice(), r = maSow(Q, s, p);
      let v;
      if (maSweep(Q)) { const df = Q[ro] - Q[op]; v = df > 0 ? 100 + df : df < 0 ? -100 + df : 0; }
      else v = maSearch(Q, r.extra ? s : 1 - s, r.extra ? d : d - 1, al, be, root);
      if (MA_STOP) return 0;
      if (maxi) { if (v > best) best = v; if (best > al) al = best; } else { if (v < best) best = v; if (best < be) be = best; }
      if (al >= be) break;
    }
    return any ? best : maEval(P, root);
  }
  let MA_TT = new Map();
  function maDeep(P, s, d, al, be) {
    if (++MA_N % 512 === 0 && performance.now() > MA_T0) MA_STOP = true;
    if (MA_STOP) return 0;
    if (d <= 0) {
      let a = 0, b = 0;
      for (let i = 0; i < 6; i++) { a += P[i]; b += P[7 + i]; }
      return P[6] - P[13] + .25 * (a - b);
    }
    const key = String.fromCharCode(s, ...P), tt = MA_TT.get(key);
    let first = -1;
    if (tt) {
      if (tt.d >= d) {
        if (tt.f === 0) return tt.v;
        if (tt.f === 1) { if (tt.v > al) al = tt.v; } else if (tt.v < be) be = tt.v;
        if (al >= be) return tt.v;
      }
      first = tt.m;
    }
    const maxi = s === 0, base = 7 * s, al0 = al, be0 = be;
    let best = maxi ? -1e9 : 1e9, bm = -1, half = 0;
    for (let i = 0; i < 14; i++) half += P[i];
    half /= 2;
    for (let k = -1; k < 12; k++) {
      const p = k < 0 ? first : k < 6 ? 5 - k : 11 - k;
      if (p < 0 || (k >= 0 && p === first)) continue;
      const n = P[base + p];
      if (!n) continue;
      const ext = n % 13 === 6 - p;
      if (k >= 0 && (k < 6) !== ext) continue;
      const Q = P.slice(), r = maSow(Q, s, p);
      let v;
      if (maSweep(Q) || Q[6] > half || Q[13] > half) { const df = Q[6] - Q[13]; v = df > 0 ? 1000 + df : df < 0 ? -1000 + df : 0; }
      else v = maDeep(Q, r.extra ? s : 1 - s, r.extra ? d : d - 1, al, be);
      if (MA_STOP) return 0;
      if (maxi) { if (v > best) { best = v; bm = p; } if (best > al) al = best; } else { if (v < best) { best = v; bm = p; } if (best < be) be = best; }
      if (al >= be) break;
    }
    if (bm < 0) return P[6] - P[13];
    if (MA_TT.size > 600000) MA_TT = new Map();
    MA_TT.set(key, { d, v: best, f: best <= al0 ? 2 : best >= be0 ? 1 : 0, m: bm });
    return best;
  }
  function maThink(P0, s) {
    const moves = [];
    for (let p = 0; p < 6; p++) if (P0[7 * s + p]) moves.push(p);
    return { P: P0.slice(), s, moves, d: 1, best: moves[0], spent: 0, done: moves.length <= 1 };
  }
  function maSlice(st, ms, total) {
    if (st.done) return true;
    const t0 = performance.now();
    MA_T0 = t0 + ms;
    while (!st.done) {
      MA_STOP = false; MA_N = 0;
      const v = maDeep(st.P, st.s, st.d, -1e9, 1e9);
      if (MA_STOP) break;
      const tt = MA_TT.get(String.fromCharCode(st.s, ...st.P));
      if (tt && st.moves.includes(tt.m)) st.best = tt.m;
      st.d++;
      if (Math.abs(v) >= 1000 || st.d > 60) st.done = true;
      if (performance.now() > MA_T0) break;
    }
    st.spent += performance.now() - t0;
    if (st.spent >= total) st.done = true;
    return st.done;
  }
  function maChoose(P0, s, level, ms) {
    if (level > 2) { const st = maThink(P0, s); while (!maSlice(st, ms || 1100, ms || 1100)); return st.best; }
    const moves = [];
    for (let p = 0; p < 6; p++) if (P0[7 * s + p]) moves.push(p);
    if (moves.length <= 1) return moves[0];
    if (level === 0) {
      if (Math.random() < .3) return moves[Math.random() * moves.length | 0];
    }
    const depthCap = level === 0 ? 3 : level === 1 ? 5 : 30, budget = level === 0 ? 40 : level === 1 ? 90 : (ms || 420);
    let best = moves[0], bestV = -1e9;
    const t0 = performance.now();
    MA_T0 = t0 + budget;
    let scores = moves.map(() => 0);
    for (let d = 1; d <= depthCap; d++) {
      MA_STOP = false; MA_N = 0;
      let curBest = -1, curV = -1e9, al = -1e9;
      const sc = [];
      for (const p of moves) {
        const Q = P0.slice(), r = maSow(Q, s, p);
        let v;
        if (maSweep(Q)) { const df = Q[maOwn(s)] - Q[maOwn(1 - s)]; v = df > 0 ? 100 + df : df < 0 ? -100 + df : 0; }
        else v = maSearch(Q, r.extra ? s : 1 - s, r.extra ? d : d - 1, -1e9, 1e9, s);
        if (MA_STOP) { curBest = -2; break; }
        v += (level === 0 ? (Math.random() - .5) * 5 : level === 1 ? (Math.random() - .5) * .8 : Math.random() * .01);
        sc.push(v);
        if (v > curV) { curV = v; curBest = p; }
      }
      if (curBest === -2) break;
      best = curBest; bestV = curV; scores = sc;
      if (Math.abs(bestV) >= 100) break;
      if (performance.now() > MA_T0) break;
    }
    return best;
  }

  const MW = 960, MH = 450;
  const MA_COL = ['#d6573a', '#e9ab3a', '#3fa7a0', '#7467cc', '#e6dfcf', '#c4466c', '#5b9b4a'];
  const maPitX = i => 205 + 110 * i;
  const maPos = v => v <= 5 ? { x: maPitX(v), y: 310, rx: 37, ry: 37 } : v === 6 ? { x: 878, y: 225, rx: 40, ry: 150, st: 1 } : v <= 12 ? { x: maPitX(12 - v), y: 140, rx: 37, ry: 37 } : { x: 82, y: 225, rx: 40, ry: 150, st: 1 };
  const maStep = n => { for (const t of [4, 6, 8, 12, 16, 24, 32, 48, 72]) if (n <= t) return t; return 110; };
  const maSeedAt = (n, k, rx, ry) => {
    const N = maStep(n), rho = Math.sqrt((k + .5) / N), th = k * 2.39996323 + .7, sr = Math.min(13, Math.sqrt(.5 * rx * ry / N));
    return { x: Math.cos(th) * rho * (rx - sr * .5), y: Math.sin(th) * rho * (ry - sr * .5), r: sr };
  };
  const maHash = (a, k) => (a * 3 + k * 5 + (a * k) % 4) % 7;
  function maSeed(c, x, y, r, col, al) {
    c.save(); if (al !== undefined) c.globalAlpha = al;
    c.fillStyle = 'rgba(0,0,0,.38)'; c.beginPath(); c.ellipse(x + r * .22, y + r * .42, r * .95, r * .7, 0, 0, 7); c.fill();
    const g = c.createRadialGradient(x - r * .38, y - r * .42, r * .1, x, y, r * 1.05);
    g.addColorStop(0, '#fff'); g.addColorStop(.22, col); g.addColorStop(1, 'rgba(0,0,0,.65)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = col; c.globalCompositeOperation = 'multiply'; c.globalAlpha = (al === undefined ? 1 : al) * .35; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.restore();
    c.save(); c.globalAlpha = (al === undefined ? 1 : al) * .7; c.fillStyle = '#fff';
    c.beginPath(); c.ellipse(x - r * .35, y - r * .4, r * .26, r * .16, -.7, 0, 7); c.fill(); c.restore();
  }
  function maBoardImg() {
    const dpr = dprOf(), cv = cnv(MW * dpr, MH * dpr), c = cv.getContext('2d');
    c.scale(dpr, dpr);
    const rand = rng(1717);
    c.save(); rr(c, 0, 0, MW, MH, 30); c.clip();
    grain(c, 0, 0, MW, MH, '#7a4a22', ['#5a3216', '#9a6532', '#6a3d1a', '#b07a3e'], rand, false);
    knots(c, 0, 0, MW, MH, rand, 7, '#4a2810');
    const vg = c.createLinearGradient(0, 0, 0, MH);
    vg.addColorStop(0, 'rgba(255,230,180,.28)'); vg.addColorStop(.1, 'rgba(255,230,180,0)'); vg.addColorStop(.9, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.4)');
    c.fillStyle = vg; c.fillRect(0, 0, MW, MH);
    c.restore();
    rr(c, 1.5, 1.5, MW - 3, MH - 3, 29); c.strokeStyle = 'rgba(40,20,5,.7)'; c.lineWidth = 3; c.stroke();
    c.save(); rr(c, 20, 20, MW - 40, MH - 40, 22); c.clip();
    grain(c, 20, 20, MW - 40, MH - 40, '#8c5a2b', ['#6a3f1b', '#a87036', '#7a4a22', '#bb8444'], rand, false);
    const sh = c.createLinearGradient(0, 20, 0, MH - 20);
    sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(.12, 'rgba(0,0,0,0)'); sh.addColorStop(.88, 'rgba(255,220,170,0)'); sh.addColorStop(1, 'rgba(255,220,170,.18)');
    c.fillStyle = sh; c.fillRect(20, 20, MW - 40, MH - 40);
    c.restore();
    rr(c, 20, 20, MW - 40, MH - 40, 22); c.strokeStyle = 'rgba(30,14,3,.75)'; c.lineWidth = 2.5; c.stroke();
    const well = (x, y, rx, ry) => {
      c.save();
      c.fillStyle = 'rgba(255,225,170,.28)'; c.beginPath(); c.ellipse(x + 1.5, y + 2.5, rx + 5, ry + 5, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(20,8,0,.55)'; c.beginPath(); c.ellipse(x - 1.5, y - 2, rx + 5, ry + 5, 0, 0, 7); c.fill();
      const g = c.createRadialGradient(x - rx * .25, y - ry * .3, Math.min(rx, ry) * .1, x, y, Math.max(rx, ry) * 1.05);
      g.addColorStop(0, '#3b2111'); g.addColorStop(.7, '#2a160a'); g.addColorStop(1, '#4a2b15');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx + 3, ry + 3, 0, 0, 7); c.fill();
      c.restore();
    };
    for (let v = 0; v < 14; v++) { const p = maPos(v); if (p.st) { c.save(); rr(c, p.x - 52, p.y - 168, 104, 336, 52); c.fillStyle = 'rgba(255,225,170,.25)'; c.fill(); c.restore(); well(p.x, p.y, 44, 160); } else well(p.x, p.y, 46, 46); }
    return cv;
  }

  function maGame(api, root) {
    const V = { vis: new Array(14).fill(0), ops: [], fl: [], busy: 0, hover: -1, kf: -1, banner: null, dirty: true, anim: false, img: null, dock: false, hist: [] };
    let T = null, view = null;
    const vidx = a => (a + 7 * T.me) % 14;
    const cpos = a => maPos(vidx(a));
    const own = s => maOwn(s);

    function reset() {
      V.vis = T.S.pits.slice(); V.ops = []; V.fl = []; V.busy = 0; V.banner = null; V.kf = -1; V.dirty = true;
    }
    function landing(P, s, p) {
      const idx = 7 * s + p, skip = maOwn(1 - s);
      let n = P[idx], i = idx;
      while (n > 0) { i = (i + 1) % 14; if (i === skip) continue; n--; }
      return i;
    }
    function sow(e) {
      const tm = now(), t0 = Math.max(tm, V.busy), n = e.path.length, dt = clamp(2200 / Math.max(n, 1), 105, 200);
      let t = t0;
      const op = (at, f) => V.ops.push({ at, f });
      op(t, () => { V.vis = e.pre.slice(); V.vis[e.f] = 0; T.snd.slide(); V.dock = true; });
      t += 260;
      let prev = e.f;
      e.path.forEach((a, i) => {
        const from = prev, at = t + i * dt;
        op(at, () => V.fl.push({ a: cpos(from), b: cpos(a), t0: at, dur: dt * 1.05, idx: a, left: n - i - 1 }));
        prev = a;
      });
      t += (n - 1) * dt + dt * 1.05 + 70;
      const st = own(e.s);
      if (e.cap) {
        op(t, () => {
          const c = e.cap, tot = V.vis[c.p] + V.vis[c.o];
          T.snd.take();
          for (let k = 0; k < tot; k++) { const src = k < V.vis[c.p] ? c.p : c.o; V.fl.push({ a: cpos(src), b: cpos(st), t0: now() + k * 42, dur: 420, idx: st, left: -1, cap: 1 }); }
          V.vis[c.p] = 0; V.vis[c.o] = 0;
        });
        t += e.cap.n * 42 + 520;
      }
      if (e.over) {
        op(t, () => {
          let k = 0;
          for (const a of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]) {
            const sto = a < 6 ? 6 : 13;
            for (let q = 0; q < V.vis[a]; q++) V.fl.push({ a: cpos(a), b: cpos(sto), t0: now() + (k++) * 38, dur: 420, idx: sto, left: -1, cap: 1 });
            V.vis[a] = 0;
          }
          V.dock = true;
        });
        t += 1300;
      }
      if (e.extra) op(t, () => { V.banner = { t0: now(), text: 'Extra turn' }; T.snd.again(); });
      t += 150;
      op(t, () => { V.vis = e.post.slice(); V.fl = []; V.dock = true; });
      V.busy = t;
    }

    function pitAt(p) {
      for (let i = 0; i < 6; i++) if (Math.abs(p.x - maPitX(i)) < 52 && Math.abs(p.y - 310) < 62) return i;
      return -1;
    }
    function play(pi) {
      const S = T.S;
      if (!T.mine() || S.phase !== 'play' || S.turn !== T.me || now() < V.busy || pi < 0 || !S.pits[7 * T.me + pi]) return;
      V.kf = -1;
      T.act({ t: 'mv', p: pi });
    }
    function wire(cvs) {
      cvs.addEventListener('pointermove', e => {
        const i = pitAt(view.local(e)), S = T.S;
        const ok = i >= 0 && T.mine() && S.phase === 'play' && S.turn === T.me && now() >= V.busy && S.pits[7 * T.me + i] > 0;
        const h = ok ? i : -1;
        cvs.style.cursor = ok ? 'pointer' : 'default';
        if (h !== V.hover) { V.hover = h; V.dirty = true; }
      });
      cvs.addEventListener('pointerleave', () => { if (V.hover !== -1) { V.hover = -1; V.dirty = true; } });
      cvs.addEventListener('pointerdown', e => {
        if (e.button > 0 || !e.isPrimary || T.overUp()) return;
        e.preventDefault();
        const i = pitAt(view.local(e));
        if (e.pointerType === 'touch' || e.pointerType === 'pen') V.hover = -1;
        play(i);
      });
    }
    function onKey(e) {
      if (!T || !T.S || T.overUp() || e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      const S = T.S, me = T.me, k = e.code;
      const has = p => S.pits[7 * me + p] > 0;
      const dg = /^(Digit|Numpad)([1-6])$/.exec(k);
      if (dg) { e.preventDefault(); play(+dg[2] - 1); return; }
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        const dir = k === 'ArrowLeft' ? -1 : 1;
        let p = V.kf < 0 ? (dir > 0 ? -1 : 6) : V.kf;
        for (let n = 0; n < 6; n++) { p += dir; if (p < 0 || p > 5) p = (p + 6) % 6; if (has(p)) { V.kf = p; V.dirty = true; e.preventDefault(); return; } }
      } else if (k === 'Enter' || k === 'Space' || k === 'NumpadEnter') {
        if (V.kf >= 0) { e.preventDefault(); play(V.kf); }
        else if (T.mine() && S.turn === me) { e.preventDefault(); for (let p = 0; p < 6; p++) if (has(p)) { V.kf = p; V.dirty = true; break; } }
      } else if (e.repeat) return;
      else if (k === 'KeyU') T.undo();
    }

    function refresh() {
      const S = T.S, D = T.D, me = T.me, opp = 1 - me, over = S.phase === 'over', tm = now(), busy = tm < V.busy;
      const vis = busy || V.ops.length ? V.vis : S.pits;
      const side = s => { let n = 0; for (let i = 0; i < 6; i++) n += vis[7 * s + i]; return n; };
      const sub = s => `Store <em>${vis[own(s)]}</em> · on side ${side(s)}`;
      D.card(0, { name: 'You', chip: 'radial-gradient(circle at 35% 30%,#fff,#e9ab3a)', sub: sub(me), on: !over && S.turn === me });
      D.card(1, { name: T.name(opp), chip: 'radial-gradient(circle at 35% 30%,#fff,#3fa7a0)', sub: sub(opp), on: !over && S.turn === opp });
      let st = '', cls = '';
      if (over) {
        const r = S.res, a = S.pits[own(me)], b = S.pits[own(opp)];
        st = r.w < 0 ? `Draw ${a} to ${b}` : r.w === me ? `You win ${a} to ${b}` : `${T.name(r.w)} wins ${b} to ${a}`;
        cls = r.w < 0 ? '' : r.w === me ? 'win' : 'loss';
        if (S.rdy[me]) { st = 'Waiting for ' + T.name(opp) + '…'; cls = ''; }
      } else if (busy) st = S.turn === me ? 'Sowing…' : T.name(opp) + ' is sowing…';
      else if (S.turn === me) { st = S.last && S.last.s === me ? 'Extra turn, move again' : 'Your move'; cls = 'turn'; }
      else st = T.name(opp) + ' to move';
      D.st(st, cls);
      const b = [];
      if (T.mode === 'cpu') { if (T.canUndo()) b.push(['Undo', 'undo', { ghost: 1 }]); b.push(['New game', 'new', { ghost: 1 }]); }
      else {
        if (over && S.rdy[me] === false && !T.overUp()) b.push(['Rematch', 'next', { hot: 1 }]);
        if (!over) b.push([V.sure ? 'Sure?' : 'Resign', 'resign', { ghost: 1 }]);
        if (T.role === 'host') b.push(['Lobby', 'lobby', { ghost: 1 }]);
        b.push(['Leave', 'leave', { ghost: 1 }]);
      }
      D.btns(b);
      D.log(S.log.slice(-12).map((l, i, a) => `<p><em>${l.s === me ? 'You' : esc(T.name(l.s))}</em><span${i === a.length - 1 ? ' class="cur"' : ''}>pit ${l.p + 1} · ${l.n} seed${l.n === 1 ? '' : 's'}${l.x ? ' · ' + l.x : ''}</span></p>`).join(''));
      V.dirty = true;
    }

    function lab(c, s, x, y, font, fill) {
      c.save(); c.translate(x, y); if (view.rot) c.rotate(-Math.PI / 2);
      c.font = font; c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 1); c.restore();
    }
    function pill(c, x, y, s, bg, ink, w) {
      c.save(); c.translate(x, y); if (view.rot) c.rotate(-Math.PI / 2);
      rr(c, -w / 2, -12, w, 24, 12); c.fillStyle = bg; c.fill(); c.strokeStyle = 'rgba(40,20,5,.55)'; c.lineWidth = 1.2; c.stroke();
      c.font = '900 15px Georgia,serif'; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(s), 0, 1);
      c.restore();
    }

    function draw() {
      const tm = now(), S = T.S;
      view.check();
      while (V.ops.length && V.ops[0].at <= tm) V.ops.shift().f();
      for (let i = V.fl.length - 1; i >= 0; i--) {
        const f = V.fl[i];
        if (tm >= f.t0 + f.dur) {
          V.vis[f.idx]++; V.fl.splice(i, 1);
          if (f.idx === 6 || f.idx === 13) { T.snd.store(); V.dock = true; } else T.snd.seed();
        }
      }
      if (V.dock) { V.dock = false; refresh(); }
      const busy = tm < V.busy || V.ops.length > 0 || V.fl.length > 0;
      const c = view.begin();
      if (!V.img) V.img = maBoardImg();
      c.drawImage(V.img, 0, 0, MW, MH);
      const mineTurn = T.mine() && S.phase === 'play' && S.turn === T.me && !busy;
      const focus = mineTurn ? (V.kf >= 0 ? V.kf : V.hover) : -1;
      if (mineTurn && focus >= 0 && S.pits[7 * T.me + focus] > 0) {
        const la = landing(S.pits, T.me, focus), lp = vidx(la), pp = maPos(lp), op = maPos(focus), pulse = .5 + .5 * Math.sin(tm / 200);
        const mineSide = la >= 7 * T.me && la <= 7 * T.me + 5, capt = mineSide && la !== 7 * T.me + focus && S.pits[la] === 0 && S.pits[12 - la] > 0;
        c.save(); c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,230,150,.95)';
        c.beginPath(); c.arc(op.x, op.y, 52, 0, 7); c.stroke();
        c.strokeStyle = lp === 6 ? `rgba(120,230,150,${.6 + .4 * pulse})` : capt ? `rgba(255,140,110,${.6 + .4 * pulse})` : 'rgba(255,255,255,.55)'; c.setLineDash([8, 6]); c.lineWidth = 3;
        c.beginPath();
        if (pp.st) c.ellipse(pp.x, pp.y, 52, 162, 0, 0, 7); else c.arc(pp.x, pp.y, 52, 0, 7);
        c.stroke(); c.restore();
      } else if (mineTurn) {
        for (let i = 0; i < 6; i++) if (S.pits[7 * T.me + i] > 0) { const p = maPos(i); c.save(); c.strokeStyle = `rgba(255,230,150,${.25 + .15 * Math.sin(tm / 300 + i)})`; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 52, 0, 7); c.stroke(); c.restore(); }
      }
      const pend = {};
      for (let v = 0; v < 14; v++) {
        const a = (v + 7 * T.me) % 14, p = maPos(v), n = V.vis[a];
        for (let k = 0; k < n; k++) { const q = maSeedAt(n, k, p.rx - (p.st ? 4 : 0), p.ry - (p.st ? 6 : 0)); maSeed(c, p.x + q.x, p.y + q.y, q.r, MA_COL[maHash(a, k)]); }
      }
      for (const f of V.fl) {
        const p = clamp01((tm - f.t0) / f.dur);
        if (p <= 0 && !f.cap) continue;
        if (p <= 0) continue;
        pend[f.idx] = (pend[f.idx] || 0) + 1;
        const e = easeIO(p), x = lerp(f.a.x, f.b.x, e), y = lerp(f.a.y, f.b.y, e) - Math.sin(p * Math.PI) * 30;
        maSeed(c, x, y, 11, MA_COL[maHash(f.idx, V.vis[f.idx] + pend[f.idx] - 1)]);
        if (f.left >= 0) {
          c.save(); c.translate(x, y - 24); if (view.rot) c.rotate(-Math.PI / 2);
          rr(c, -13, -10, 26, 20, 10); c.fillStyle = 'rgba(30,14,3,.85)'; c.fill();
          c.font = '900 13px Georgia,serif'; c.fillStyle = '#ffe6a6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(f.left + 1), 0, 1);
          c.restore();
        }
      }
      for (let v = 0; v < 14; v++) {
        const a = (v + 7 * T.me) % 14, p = maPos(v), n = V.vis[a];
        if (p.st) pill(c, p.x, 424, n, v === 6 ? '#f1d27a' : '#e8d8b4', '#3a2312', 44);
        else pill(c, p.x, v <= 5 ? 376 : 74, n, v <= 5 ? '#f3e6c8' : '#d3bd94', '#3a2312', 36);
      }
      lab(c, 'YOU', 878, 30, '900 14px var(--sans),system-ui,sans-serif', 'rgba(255,236,190,.85)');
      lab(c, T.name(1 - T.me).toUpperCase().slice(0, 10), 82, 30, '900 14px var(--sans),system-ui,sans-serif', 'rgba(255,236,190,.85)');
      if (V.banner) {
        const q = (tm - V.banner.t0) / 1200;
        if (q >= 1) V.banner = null;
        else {
          const a = q < .15 ? q / .15 : q > .7 ? (1 - q) / .3 : 1;
          c.save(); c.globalAlpha = a; c.translate(480, 225 - q * 12); if (view.rot) c.rotate(-Math.PI / 2);
          rr(c, -110, -26, 220, 52, 26); c.fillStyle = 'rgba(30,14,3,.86)'; c.fill(); c.strokeStyle = '#e9ab3a'; c.lineWidth = 2.5; c.stroke();
          c.font = '900 26px Georgia,serif'; c.fillStyle = '#ffe6a6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(V.banner.text, 0, 2);
          c.restore();
        }
      }
      view.end();
      V.anim = busy || !!V.banner || mineTurn;
    }

    const G = {
      title: 'Mancala',
      create: T0 => maNew(T0, null),
      apply: (T0, seat, i) => maApply(T0, seat, i),
      toAct: T0 => T0.S.phase === 'play' ? [T0.S.turn] : [],
      cpu: (T0, seat) => {
        const lv = T0.opt.diff | 0;
        if (lv < 3) return { t: 'mv', p: maChoose(T0.S.pits, seat, lv) };
        const key = T0.gen() + ':' + T0.S.n;
        if (!V.th || V.th.key !== key) { V.th = maThink(T0.S.pits, seat); V.th.key = key; }
        if (!maSlice(V.th, 120, 1100)) return { again: 4 };
        const p = V.th.best;
        V.th = null;
        return { t: 'mv', p };
      },
      wait: () => 750,
      busyUntil: () => V.busy,
      result: T0 => {
        const S = T0.S;
        if (S.phase !== 'over' || !S.res) return null;
        const r = S.res, me = T0.me, a = S.pits[own(me)], b = S.pits[own(1 - me)], opp = T0.name(1 - me);
        return {
          w: r.w,
          title: r.w < 0 ? `Draw, ${a} each` : r.w === me ? `You win ${a} to ${b}` : `${opp} wins ${b} to ${a}`,
          text: r.kind === 'resign' ? (r.w === me ? opp + ' resigned.' : 'You resigned.') : r.w < 0 ? 'A rare dead heat.' : r.w === me ? 'More seeds in your store at the end.' : 'More seeds in their store at the end.',
          stats: [['Your store', a], ['Their store', b], ['Moves', S.n]]
        };
      },
      events: (T0, ev) => {
        for (const e of ev) {
          if (e.k === 'new' || e.k === 'sync') reset();
          else if (e.k === 'sow') sow(e);
          else if (e.k === 'rdy') T0.snd.pop();
          else if (e.k === 'over' && T0.S.res && T0.S.res.kind === 'resign') V.vis = T0.S.pits.slice();
        }
        V.dirty = true;
      },
      refresh,
      canRestart: T0 => T0.S.n === 0 && T0.S.phase === 'play',
      started: T0 => T0.S.n > 0,
      btn: (T0, id) => {
        T0.snd.pop();
        if (id === 'resign') {
          if (!V.sure) { V.sure = true; refresh(); T0.later(() => { V.sure = false; refresh(); }, 2600); return; }
          V.sure = false; T0.act({ t: 'resign' });
        }
      }
    };
    const cfg = {
      segs: [
        { k: 'diff', lab: 'Difficulty', vals: [[0, 'Easy'], [1, 'Normal'], [2, 'Hard'], [3, 'Hardest']], def: 1 },
        { k: 'seeds', lab: 'Seeds per pit', vals: [[4, '6 × 4'], [6, '6 × 6']], def: 4 }
      ],
      btns: 4, log: true, snapUndo: true
    };
    T = table(api, root, G, cfg);
    view = mkView(api, root, T.box, MW, MH, true);
    view.canvases.forEach(wire);
    api.on(window, 'keydown', onKey);
    api.loop(() => { if (V.dirty || V.anim || view.check()) { V.dirty = false; draw(); } });
    T.start();
  }

  Ameplay.register({
    id: 'mancala',
    title: 'Mancala',
    category: 'Board',
    blurb: 'Sow seeds around the board, chain extra turns and capture your rival\'s stones in Kalah.',
    help: 'Tap a pit on your side to sow · <kbd>1</kbd>-<kbd>6</kbd> or arrows + <kbd>Enter</kbd> · <kbd>U</kbd> undo',
    better: 'high',
    format: winsFmt,
    width: 980,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="16" width="54" height="32" rx="12"/><circle cx="17" cy="26" r="4.5"/><circle cx="29" cy="26" r="4.5"/><circle cx="41" cy="26" r="4.5"/><circle cx="17" cy="38" r="4.5"/><circle cx="29" cy="38" r="4.5"/><circle cx="41" cy="38" r="4.5"/><path d="M50 24v16"/></svg>',
    css: kitCss('.gm-mancala') + PAL('.gm-mancala', { bg: '#2a1809', card: '#432812', ink: '#f8ecd2', mute: '#c9a77c', acc: '#e9ab3a', accd: '#9a6a14', on: '#2c1806', line: '#5e3b1d' }),
    mount: (root, api) => maGame(api, root)
  });
})();
