(() => {
  'use strict';
  const now = () => performance.now();
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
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

  const NM_ADJ = (() => {
    const a = Array.from({ length: 24 }, () => []);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) {
      const i = r * 8 + k, nx = r * 8 + (k + 1) % 8;
      a[i].push(nx); a[nx].push(i);
      if (k % 2 === 1 && r < 2) { a[i].push(i + 8); a[i + 8].push(i); }
    }
    return a;
  })();
  const NM_MILLS = (() => {
    const m = [];
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) m.push([r * 8 + 2 * q, r * 8 + 2 * q + 1, r * 8 + (2 * q + 2) % 8]);
    for (let k = 1; k < 8; k += 2) m.push([k, 8 + k, 16 + k]);
    return m;
  })();
  const NM_MM = NM_MILLS.map(a => (1 << a[0]) | (1 << a[1]) | (1 << a[2]));
  const NM_OF = Array.from({ length: 24 }, (_, i) => NM_MM.filter(q => q & (1 << i)));
  const NM_DEG = NM_ADJ.map(a => a.length);
  const nmXY = i => {
    const r = i >> 3, k = i & 7, a = r, b = 6 - r;
    const g = [[a, a], [3, a], [b, a], [b, 3], [b, b], [3, b], [a, b], [a, 3]][k];
    return g;
  };
  const nmPop = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
  const nmIn = (m, i) => { for (const q of NM_OF[i]) if ((m & q) === q) return true; return false; };
  const nmMillMask = m => { let r = 0; for (const q of NM_MM) if ((m & q) === q) r |= q; return r; };
  const nmMasks = S => { let a = 0, b = 0; for (let i = 0; i < 24; i++) { if (S.b[i] === 0) a |= 1 << i; else if (S.b[i] === 1) b |= 1 << i; } return [a, b]; };

  function nmMoves(me, op, hand) {
    const out = [], all = me | op, fly = hand === 0 && nmPop(me) === 3, om = nmMillMask(op);
    const add = (f, t) => {
      const nm = (f === 24 ? me : me & ~(1 << f)) | (1 << t);
      if (nmIn(nm, t)) {
        let rem = op & ~om;
        if (!rem) rem = op;
        if (!rem) { out.push(f | t << 5 | 31 << 10); return; }
        for (let r = 0; r < 24; r++) if (rem & (1 << r)) out.push(f | t << 5 | r << 10);
      } else out.push(f | t << 5 | 31 << 10);
    };
    if (hand > 0) { for (let t = 0; t < 24; t++) if (!(all & (1 << t))) add(24, t); }
    else if (fly) { for (let f = 0; f < 24; f++) if (me & (1 << f)) for (let t = 0; t < 24; t++) if (!(all & (1 << t))) add(f, t); }
    else for (let f = 0; f < 24; f++) if (me & (1 << f)) for (const t of NM_ADJ[f]) if (!(all & (1 << t))) add(f, t);
    return out;
  }
  function nmMobility(me, op, hand) {
    const all = me | op;
    if (hand === 0 && nmPop(me) === 3) return 18;
    let n = 0;
    for (let f = 0; f < 24; f++) if (me & (1 << f)) for (const t of NM_ADJ[f]) if (!(all & (1 << t))) n++;
    return n;
  }
  function nmEval(me, op, hm, ho) {
    const pm = nmPop(me) + hm, po = nmPop(op) + ho;
    let v = 13 * (pm - po);
    v += 1.3 * (nmMobility(me, op, hm) - nmMobility(op, me, ho));
    let cm = 0, co = 0, tm = 0, to = 0;
    const all = me | op;
    for (const q of NM_MM) {
      const a = me & q, b = op & q;
      if (a === q) cm++; else if (b === q) co++;
      else if (!b && nmPop(a) === 2) tm++;
      else if (!a && nmPop(b) === 2) to++;
    }
    v += 4 * (cm - co) + 5 * tm - 5 * to;
    if (hm + ho > 0) for (let i = 0; i < 24; i++) { const w = NM_DEG[i] === 4 ? 2 : NM_DEG[i] === 3 ? 1.1 : .5; if (me & (1 << i)) v += w; else if (op & (1 << i)) v -= w; }
    return v;
  }

  let NM_TT = new Map(), NM_T0 = 0, NM_N = 0, NM_STOP = false;
  function nmSearch(me, op, hm, ho, d, al, be, ply, q) {
    if (++NM_N % 1024 === 0 && performance.now() > NM_T0) NM_STOP = true;
    if (NM_STOP) return 0;
    if (nmPop(me) + hm < 3) return -1000 + ply;
    const moves = nmMoves(me, op, hm);
    if (!moves.length) return -1000 + ply;
    let stand = -1e9;
    if (d <= 0) {
      stand = nmEval(me, op, hm, ho);
      if (q >= 2 || stand >= be) return stand;
      if (stand > al) al = stand;
    }
    const key = me + ',' + op + ',' + hm + ',' + ho;
    const tt = d > 0 ? NM_TT.get(key) : null;
    let first = -1;
    if (tt) { if (tt.d >= d) { if (tt.f === 0) return tt.v; if (tt.f === 1 && tt.v >= be) return tt.v; if (tt.f === 2 && tt.v <= al) return tt.v; } first = tt.m; }
    const mv = (d <= 0 ? moves.filter(m => (m >> 10) !== 31) : moves).map(m => ({ m, o: (m === first ? 1000 : 0) + ((m >> 10) !== 31 ? 100 : 0) + ((m & 31) === 24 ? NM_DEG[(m >> 5) & 31] : 0) }));
    mv.sort((a, b) => b.o - a.o);
    if (!mv.length) return stand;
    let best = d <= 0 ? stand : -1e9, bm = mv[0].m;
    const al0 = al;
    for (const { m } of mv) {
      const f = m & 31, t = (m >> 5) & 31, r = m >> 10;
      let nm = (f === 24 ? me : me & ~(1 << f)) | (1 << t), no = op;
      if (r !== 31) no = op & ~(1 << r);
      const v = -nmSearch(no, nm, ho, f === 24 ? hm - 1 : hm, d - 1, -be, -al, ply + 1, q + 1);
      if (NM_STOP) return 0;
      if (v > best) { best = v; bm = m; }
      if (v > al) al = v;
      if (al >= be) break;
    }
    if (d <= 0) return best;
    if (NM_TT.size > 400000) NM_TT = new Map();
    NM_TT.set(key, { d, v: best, f: best <= al0 ? 2 : best >= be ? 1 : 0, m: bm });
    return best;
  }
  function nmThink(S, seat) {
    const [m0, m1] = nmMasks(S), me = seat ? m1 : m0, op = seat ? m0 : m1, hm = S.hand[seat], ho = S.hand[1 - seat];
    const order = nmMoves(me, op, hm);
    return { me, op, hm, ho, seat, order, b: S.b.slice(), seen: S.rep || {}, d: 1, best: order.length ? order[0] : -1, spent: 0, done: order.length <= 1 };
  }
  function nmStep(st, ms, total) {
    if (st.done) return true;
    const t0 = performance.now(), { me, op, hm, ho, seat } = st;
    NM_T0 = t0 + ms;
    while (!st.done) {
      NM_STOP = false; NM_N = 0;
      let curBest = -1, curV = -1e9, al = -1e9;
      const sc = [];
      for (const m of st.order) {
        const f = m & 31, t = (m >> 5) & 31, r = m >> 10;
        const nm = (f === 24 ? me : me & ~(1 << f)) | (1 << t), no = r !== 31 ? op & ~(1 << r) : op;
        let v = -nmSearch(no, nm, ho, f === 24 ? hm - 1 : hm, st.d - 1, -1e9, -al, 1, 0);
        if (NM_STOP) break;
        if (hm === 0 && ho === 0 && Math.abs(v) < 900) {
          const b2 = st.b.slice();
          if (f !== 24) b2[f] = -1;
          b2[t] = seat;
          if (r !== 31) b2[r] = -1;
          if ((st.seen[b2.map(x => x + 1).join('') + (1 - seat) + '00'] || 0) >= 2) v = Math.min(v, 0) - .5;
        }
        sc.push([m, v]);
        if (v > curV) { curV = v; curBest = m; al = Math.max(al, v - 1e-9); }
      }
      if (NM_STOP) break;
      st.best = curBest;
      sc.sort((a, b) => b[1] - a[1]);
      st.order = sc.map(x => x[0]);
      st.d++;
      if (Math.abs(curV) >= 900 || st.d > 40) st.done = true;
      if (performance.now() > NM_T0) break;
    }
    st.spent += performance.now() - t0;
    if (st.spent >= total) st.done = true;
    return st.done;
  }
  const nmDec = m => ({ f: (m & 31) === 24 ? -1 : m & 31, t: (m >> 5) & 31, r: (m >> 10) === 31 ? -1 : m >> 10 });
  function nmChoose(S, seat, level, ms) {
    if (level > 2) { const st = nmThink(S, seat); if (st.best < 0) return null; while (!nmStep(st, ms || 1200, ms || 1200)); return nmDec(st.best); }
    const [m0, m1] = nmMasks(S), me = seat ? m1 : m0, op = seat ? m0 : m1, hm = S.hand[seat], ho = S.hand[1 - seat];
    const moves = nmMoves(me, op, hm);
    if (!moves.length) return null;
    const dec = m => ({ f: (m & 31) === 24 ? -1 : m & 31, t: (m >> 5) & 31, r: (m >> 10) === 31 ? -1 : m >> 10 });
    if (moves.length === 1) return dec(moves[0]);
    if (level === 0 && Math.random() < .3) {
      const mills = moves.filter(m => (m >> 10) !== 31);
      return dec(mills.length && Math.random() < .7 ? mills[Math.random() * mills.length | 0] : moves[Math.random() * moves.length | 0]);
    }
    const cap = level === 0 ? 1 : level === 1 ? 3 : 5, budget = level === 0 ? 40 : level === 1 ? 130 : (ms || 300);
    NM_T0 = performance.now() + budget;
    let best = moves[0], order = moves.slice();
    const seen = S.rep || {};
    for (let d = 1; d <= cap; d++) {
      NM_STOP = false; NM_N = 0;
      let curBest = -1, curV = -1e9, al = -1e9;
      const sc = [];
      for (const m of order) {
        const f = m & 31, t = (m >> 5) & 31, r = m >> 10;
        const nm = (f === 24 ? me : me & ~(1 << f)) | (1 << t), no = r !== 31 ? op & ~(1 << r) : op;
        let v = -nmSearch(no, nm, ho, f === 24 ? hm - 1 : hm, d - 1, -1e9, -al, 1, 0);
        if (NM_STOP) { curBest = -2; break; }
        if (hm === 0 && ho === 0 && Math.abs(v) < 900) {
          const b2 = S.b.slice();
          if (f !== 24) b2[f] = -1;
          b2[t] = seat;
          if (r !== 31) b2[r] = -1;
          if ((seen[b2.map(x => x + 1).join('') + (1 - seat) + '00'] || 0) >= 2) v = Math.min(v, 0) - .5;
        }
        v += level === 0 ? (Math.random() - .5) * 8 : level === 1 ? (Math.random() - .5) * 5 : Math.random() * .01;
        sc.push([m, v]);
        if (v > curV) { curV = v; curBest = m; al = Math.max(al, v - 1e-9); }
      }
      if (curBest === -2) break;
      best = curBest;
      sc.sort((a, b) => b[1] - a[1]);
      order = sc.map(x => x[0]);
      if (Math.abs(curV) >= 900 || performance.now() > NM_T0) break;
    }
    return dec(best);
  }

  function nmNew(T, prev) {
    const first = prev ? 1 - prev.first : 0;
    return { b: new Array(24).fill(-1), hand: [9, 9], turn: first, first, rm: false, phase: 'play', rdy: [false, false], log: [], res: null, n: 0, quiet: 0, rep: {}, last: null, mills: [0, 0] };
  }
  const nmCount = (S, s) => { let n = 0; for (let i = 0; i < 24; i++) if (S.b[i] === s) n++; return n; };
  const nmTotal = (S, s) => nmCount(S, s) + S.hand[s];
  const nmFlying = (S, s) => S.hand[s] === 0 && nmCount(S, s) === 3;
  function nmLegal(S, s) {
    const out = [], fly = nmFlying(S, s);
    if (S.hand[s] > 0) { for (let t = 0; t < 24; t++) if (S.b[t] < 0) out.push({ f: -1, t }); return out; }
    for (let f = 0; f < 24; f++) if (S.b[f] === s) {
      if (fly) { for (let t = 0; t < 24; t++) if (S.b[t] < 0) out.push({ f, t }); }
      else for (const t of NM_ADJ[f]) if (S.b[t] < 0) out.push({ f, t });
    }
    return out;
  }
  function nmRemovable(S, s) {
    const o = 1 - s, mask = nmMasks(S)[o];
    const om = nmMillMask(mask), out = [];
    for (let i = 0; i < 24; i++) if (S.b[i] === o && (!(om & (1 << i)) || om === mask)) out.push(i);
    return out;
  }
  function nmKey(S) { return S.b.map(v => v + 1).join('') + S.turn + S.hand.join(''); }
  function nmEnd(S, w, why) {
    S.phase = 'over'; S.rm = false;
    S.res = { w, why };
  }
  function nmAfter(S, seat, ev) {
    const o = 1 - seat;
    S.turn = o;
    if (S.hand[0] === 0 && S.hand[1] === 0) {
      const k = nmKey(S);
      S.rep[k] = (S.rep[k] || 0) + 1;
      if (S.rep[k] >= 3) { nmEnd(S, -1, 'rep'); ev.push({ k: 'over' }); return; }
      if (S.quiet >= (nmFlying(S, 0) && nmFlying(S, 1) ? 20 : 60)) { nmEnd(S, -1, 'quiet'); ev.push({ k: 'over' }); return; }
    }
    if (S.hand[o] === 0 && nmLegal(S, o).length === 0) { nmEnd(S, seat, 'blocked'); ev.push({ k: 'over' }); }
  }
  function nmApply(T, seat, i) {
    const S = T.S;
    if (!i || typeof i.t !== 'string') return null;
    if (i.t === 'next') {
      if (S.phase !== 'over') return null;
      S.rdy[seat] = true;
      if (!S.rdy.every((r, q) => r || T.cpu[q])) return [{ k: 'rdy' }];
      const N = nmNew(T, S);
      for (const k of Object.keys(S)) delete S[k];
      Object.assign(S, N);
      return [{ k: 'new', swap: false }];
    }
    if (S.phase !== 'play') return null;
    if (i.t === 'resign') { nmEnd(S, 1 - seat, 'resign'); return [{ k: 'over' }]; }
    if (seat !== S.turn) return null;
    const isP = n => Number.isInteger(n) && n >= 0 && n < 24;
    if (S.rm) {
      if (i.t !== 'rm' || !isP(i.p) || !nmRemovable(S, seat).includes(i.p)) return null;
      const o = 1 - seat;
      S.b[i.p] = -1; S.rm = false; S.quiet = 0; S.n++;
      S.log.push({ s: seat, t: 'x', p: i.p });
      const ev = [{ k: 'rm', s: seat, p: i.p }];
      if (nmTotal(S, o) < 3) { S.turn = o; nmEnd(S, seat, 'pieces'); ev.push({ k: 'over' }); return ev; }
      nmAfter(S, seat, ev);
      return ev;
    }
    let ev;
    if (i.t === 'pl') {
      if (S.hand[seat] <= 0 || !isP(i.p) || S.b[i.p] >= 0) return null;
      S.b[i.p] = seat; S.hand[seat]--;
      S.log.push({ s: seat, t: 'p', p: i.p });
      ev = [{ k: 'pl', s: seat, p: i.p }];
    } else if (i.t === 'mv') {
      if (S.hand[seat] > 0 || !isP(i.f) || !isP(i.p) || S.b[i.f] !== seat || S.b[i.p] >= 0) return null;
      if (!nmFlying(S, seat) && !NM_ADJ[i.f].includes(i.p)) return null;
      S.b[i.f] = -1; S.b[i.p] = seat;
      S.log.push({ s: seat, t: 'm', f: i.f, p: i.p });
      ev = [{ k: 'mv', s: seat, f: i.f, p: i.p, fly: nmFlying(S, seat) }];
    } else return null;
    S.n++; S.quiet++;
    S.last = { s: seat, f: i.t === 'mv' ? i.f : -1, p: i.p };
    const [m0, m1] = nmMasks(S), mine = seat ? m1 : m0;
    if (nmIn(mine, i.p)) {
      const rem = nmRemovable(S, seat);
      if (rem.length) {
        S.rm = true;
        ev[0].mill = NM_MILLS.filter((a, j) => (NM_MM[j] & (1 << i.p)) && (mine & NM_MM[j]) === NM_MM[j]).flat();
        return ev;
      }
    }
    nmAfter(S, seat, ev);
    return ev;
  }

  const NMW = 900, NMH = 620, NMU = 80, NMOX = 210, NMOY = 70, NMR = 25;
  const nmPt = i => { const g = nmXY(i); return { x: NMOX + g[0] * NMU, y: NMOY + g[1] * NMU }; };
  const nmName = i => { const g = nmXY(i); return 'abcdefg'[g[0]] + (7 - g[1]); };
  const nmSlot = (x, k) => ({ x, y: 310 + (k - 4) * 44 });
  const NM_TRAY = [80, 820];

  function nmPiece(c, x, y, r, light, al, lift) {
    c.save();
    if (al !== undefined) c.globalAlpha = al;
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x + r * .12 + (lift || 0) * .4, y + r * .26 + (lift || 0), r * .98, r * .78, 0, 0, 7); c.fill();
    const yy = y - (lift || 0);
    const g = c.createRadialGradient(x - r * .35, yy - r * .4, r * .08, x, yy, r * 1.05);
    if (light) { g.addColorStop(0, '#fffaf0'); g.addColorStop(.5, '#efe0bd'); g.addColorStop(1, '#a89468'); }
    else { g.addColorStop(0, '#7a665a'); g.addColorStop(.45, '#3a2a22'); g.addColorStop(1, '#120a06'); }
    c.fillStyle = g; c.beginPath(); c.arc(x, yy, r, 0, 7); c.fill();
    c.lineWidth = 1.4; c.strokeStyle = light ? 'rgba(90,64,28,.7)' : 'rgba(0,0,0,.8)'; c.stroke();
    c.beginPath(); c.arc(x, yy, r * .66, 0, 7); c.strokeStyle = light ? 'rgba(120,90,40,.4)' : 'rgba(255,255,255,.14)'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = light ? 'rgba(255,255,255,.65)' : 'rgba(255,255,255,.22)';
    c.beginPath(); c.ellipse(x - r * .34, yy - r * .4, r * .3, r * .17, -.7, 0, 7); c.fill();
    c.restore();
  }
  function nmBoardImg() {
    const dpr = dprOf(), cv = cnv(NMW * dpr, NMH * dpr), c = cv.getContext('2d');
    c.scale(dpr, dpr);
    const rand = rng(2929);
    c.save(); rr(c, 0, 0, NMW, NMH, 30); c.clip();
    grain(c, 0, 0, NMW, NMH, '#b98445', ['#9a6a30', '#d2a05a', '#a87638', '#e0b476'], rand, false);
    knots(c, 0, 0, NMW, NMH, rand, 6, '#7a4c1c');
    const vg = c.createLinearGradient(0, 0, 0, NMH);
    vg.addColorStop(0, 'rgba(255,240,200,.3)'); vg.addColorStop(.12, 'rgba(255,240,200,0)'); vg.addColorStop(.88, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = vg; c.fillRect(0, 0, NMW, NMH);
    c.restore();
    rr(c, 1.5, 1.5, NMW - 3, NMH - 3, 29); c.strokeStyle = 'rgba(50,28,8,.75)'; c.lineWidth = 3; c.stroke();
    for (const x of NM_TRAY) {
      c.save();
      rr(c, x - 52, 92, 104, 436, 30); c.fillStyle = 'rgba(255,235,190,.3)'; c.fill();
      rr(c, x - 51, 90, 104, 436, 30); c.fillStyle = 'rgba(30,14,2,.45)'; c.fill();
      rr(c, x - 50, 92, 100, 432, 29);
      const g = c.createLinearGradient(0, 92, 0, 524); g.addColorStop(0, '#4a2c12'); g.addColorStop(1, '#6a4220');
      c.fillStyle = g; c.fill();
      c.restore();
    }
    const edges = [];
    for (let i = 0; i < 24; i++) for (const j of NM_ADJ[i]) if (j > i) edges.push([i, j]);
    const stroke = (dx, dy, col, w) => {
      c.save(); c.translate(dx, dy); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
      c.beginPath();
      for (const [i, j] of edges) { const a = nmPt(i), b = nmPt(j); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); }
      c.stroke(); c.restore();
    };
    stroke(1.5, 2, 'rgba(255,235,190,.45)', 7);
    stroke(-.5, -1, 'rgba(30,14,2,.7)', 7);
    stroke(0, 0, '#3a2010', 5);
    for (let i = 0; i < 24; i++) {
      const p = nmPt(i);
      c.fillStyle = 'rgba(255,235,190,.4)'; c.beginPath(); c.arc(p.x + 1, p.y + 2, 13, 0, 7); c.fill();
      const g = c.createRadialGradient(p.x - 3, p.y - 3, 1, p.x, p.y, 13);
      g.addColorStop(0, '#2a1608'); g.addColorStop(1, '#4a2c12');
      c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 12, 0, 7); c.fill();
    }
    return cv;
  }

  function nmGame(api, root) {
    const V = { show: new Array(24).fill(-1), hv: [9, 9], lost: [0, 0], ops: [], fl: [], fx: [], busy: 0, hover: -1, kf: -1, sel: -1, drag: null, banner: null, mill: null, dirty: true, anim: false, img: null, dock: false, sure: false };
    let T = null, view = null;

    function sync() {
      const S = T.S;
      V.show = S.b.slice(); V.hv = S.hand.slice();
      V.lost = [9 - nmTotal(S, 0), 9 - nmTotal(S, 1)];
      V.dock = true; V.dirty = true;
    }
    function reset() {
      V.ops = []; V.fl = []; V.fx = []; V.busy = 0; V.banner = null; V.mill = null; V.sel = -1; V.kf = -1; V.drag = null;
      sync();
    }
    const trayX = s => NM_TRAY[s === T.me ? 1 : 0];
    function schedule(e) {
      const t0 = Math.max(now(), V.busy);
      let t = t0;
      const op = (at, f) => V.ops.push({ at, f });
      const millOp = () => {
        if (!e.mill) return;
        op(t, () => { V.mill = { pts: e.mill, t0: now() }; V.banner = { t0: now(), text: 'Mill!' }; T.snd.mill(); V.dock = true; });
        t += 620;
      };
      if (e.k === 'pl') {
        op(t, () => {
          const k = V.hv[e.s] - 1; V.hv[e.s]--;
          const a = nmSlot(trayX(e.s), Math.max(k, 0)), b = nmPt(e.p);
          V.fl.push({ a, b, t0: now(), dur: 380, s: e.s, arc: 34, land: () => { V.show[e.p] = e.s; T.snd.clack(); V.dock = true; } });
          V.dock = true;
        });
        t += 400;
        millOp();
      } else if (e.k === 'mv') {
        const dur = e.fly ? 560 : 340;
        op(t, () => {
          V.show[e.f] = -1;
          V.fl.push({ a: nmPt(e.f), b: nmPt(e.p), t0: now(), dur, s: e.s, arc: e.fly ? 70 : 14, land: () => { V.show[e.p] = e.s; T.snd.clack(); V.dock = true; } });
          if (e.fly) T.snd.slide();
          V.dock = true;
        });
        t += dur + 30;
        millOp();
      } else if (e.k === 'rm') {
        op(t, () => {
          const p = nmPt(e.p), o = V.show[e.p] >= 0 ? V.show[e.p] : 1 - e.s;
          V.show[e.p] = -1; V.lost[o]++;
          V.fx.push({ x: p.x, y: p.y, t0: now(), s: o });
          T.snd.take(); V.dock = true;
        });
        t += 560;
      }
      op(t, () => { V.dock = true; });
      V.busy = t;
    }

    const mineTurn = () => {
      const S = T.S;
      return T.mine() && S.phase === 'play' && S.turn === T.me && now() >= V.busy && !V.ops.length && !V.fl.length;
    };
    function targets() {
      const S = T.S, out = { pick: new Set(), dest: new Set(), mode: '' };
      if (!mineTurn()) return out;
      if (S.rm) { out.mode = 'rm'; for (const p of nmRemovable(S, T.me)) out.pick.add(p); return out; }
      if (S.hand[T.me] > 0) { out.mode = 'pl'; for (const m of nmLegal(S, T.me)) out.dest.add(m.t); return out; }
      out.mode = 'mv';
      for (const m of nmLegal(S, T.me)) { out.pick.add(m.f); if (m.f === V.sel) out.dest.add(m.t); }
      return out;
    }
    function pointAt(p, rad) {
      let best = -1, bd = (rad || 40) * (rad || 40);
      for (let i = 0; i < 24; i++) { const q = nmPt(i), d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; best = i; } }
      return best;
    }
    function click(p) {
      const S = T.S, tg = targets();
      if (p < 0 || !tg.mode) return false;
      if (tg.mode === 'rm') { if (tg.pick.has(p)) { T.act({ t: 'rm', p }); return true; } return false; }
      if (tg.mode === 'pl') { if (tg.dest.has(p)) { V.kf = -1; T.act({ t: 'pl', p }); return true; } return false; }
      if (V.sel >= 0 && tg.dest.has(p)) { const f = V.sel; V.sel = -1; T.act({ t: 'mv', f, p }); return true; }
      if (S.b[p] === T.me && tg.pick.has(p)) { V.sel = V.sel === p ? -1 : p; V.dirty = true; return true; }
      V.sel = -1; V.dirty = true;
      return false;
    }
    function wire(cvs) {
      cvs.addEventListener('pointermove', e => {
        const lp = view.local(e), i = pointAt(lp, 36), tg = targets();
        if (V.drag) { V.drag.x = lp.x; V.drag.y = lp.y; if (Math.hypot(lp.x - V.drag.x0, lp.y - V.drag.y0) > 10) V.drag.moved = true; V.dirty = true; return; }
        const ok = i >= 0 && (tg.pick.has(i) || tg.dest.has(i));
        cvs.style.cursor = ok ? 'pointer' : 'default';
        const h = ok ? i : -1;
        if (h !== V.hover) { V.hover = h; V.dirty = true; }
      });
      cvs.addEventListener('pointerleave', () => { if (V.hover !== -1) { V.hover = -1; V.dirty = true; } });
      cvs.addEventListener('pointerdown', e => {
        if (e.button > 0 || !e.isPrimary || T.overUp()) return;
        e.preventDefault();
        const lp = view.local(e), i = pointAt(lp, 38);
        if (e.pointerType === 'touch' || e.pointerType === 'pen') V.hover = -1;
        const tg = targets();
        if (tg.mode === 'mv' && i >= 0 && tg.pick.has(i) && T.S.b[i] === T.me) {
          const was = V.sel === i;
          V.sel = i; V.kf = -1;
          V.drag = { p: i, x: lp.x, y: lp.y, x0: lp.x, y0: lp.y, moved: false, was };
          try { cvs.setPointerCapture(e.pointerId); } catch (er) { }
          V.dirty = true;
          return;
        }
        click(i);
      });
      const up = e => {
        const d = V.drag;
        if (!d) return;
        V.drag = null; V.dirty = true;
        if (!d.moved) { if (d.was) V.sel = -1; return; }
        const i = pointAt(view.local(e), 44);
        if (i >= 0 && i !== d.p) click(i);
      };
      cvs.addEventListener('pointerup', up);
      cvs.addEventListener('pointercancel', () => { V.drag = null; V.dirty = true; });
    }
    function onKey(e) {
      if (!T || !T.S || T.overUp() || e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      const k = e.code;
      const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (arrows[k]) {
        e.preventDefault();
        let [dx, dy] = arrows[k];
        if (view.rot) [dx, dy] = [dy ? dy : 0, dx ? -dx : 0];
        const tg = targets(), cand = [...tg.pick, ...tg.dest];
        if (!cand.length) return;
        if (V.kf < 0) { V.kf = V.sel >= 0 ? V.sel : cand[0]; V.dirty = true; return; }
        const c0 = nmPt(V.kf);
        let best = -1, bs = 1e9;
        for (const j of cand) {
          if (j === V.kf) continue;
          const q = nmPt(j), vx = q.x - c0.x, vy = q.y - c0.y, al = vx * dx + vy * dy, pp = Math.abs(vx * dy - vy * dx);
          if (al < 10) continue;
          const s = al + pp * 2.2;
          if (s < bs) { bs = s; best = j; }
        }
        if (best >= 0) { V.kf = best; V.dirty = true; }
      } else if (k === 'Enter' || k === 'Space' || k === 'NumpadEnter') {
        e.preventDefault();
        const tg = targets();
        if (V.kf < 0) { const cand = [...tg.pick, ...tg.dest]; if (cand.length) { V.kf = V.sel >= 0 ? V.sel : cand[0]; V.dirty = true; } return; }
        click(V.kf);
        if (T.S.b[V.kf] !== T.me || !targets().mode) V.dirty = true;
      } else if (e.repeat) return;
      else if (k === 'KeyU') T.undo();
      else if (k === 'KeyX' || k === 'Backspace') { V.sel = -1; V.dirty = true; }
    }

    function refresh() {
      const S = T.S, D = T.D, me = T.me, opp = 1 - me, over = S.phase === 'over';
      const bd = s => { let n = 0; for (let i = 0; i < 24; i++) if (V.show[i] === s) n++; return n; };
      const sub = s => `Hand <em>${V.hv[s]}</em> · Lost ${V.lost[s]}`;
      D.card(0, { name: 'You', chip: 'radial-gradient(circle at 35% 30%,#fff,#d8c79b)', sub: sub(me), on: !over && S.turn === me });
      D.card(1, { name: T.name(opp), chip: 'radial-gradient(circle at 35% 30%,#8a7466,#2a1c14)', sub: sub(opp), on: !over && S.turn === opp });
      let st = '', cls = '';
      const busy = now() < V.busy || V.ops.length > 0 || V.fl.length > 0;
      if (over) {
        const r = S.res;
        st = r.w < 0 ? 'Draw' : r.w === me ? 'You win' : T.name(r.w) + ' wins'; cls = r.w < 0 ? '' : r.w === me ? 'win' : 'loss';
        if (S.rdy[me]) { st = 'Waiting for ' + T.name(opp) + '…'; cls = ''; }
      } else if (S.turn === me) {
        if (S.rm) st = 'Mill! Remove an opponent piece';
        else if (S.hand[me] > 0) st = `Place a piece · ${S.hand[me]} left`;
        else st = nmFlying(S, me) ? 'Flying: move to any empty point' : 'Move a piece';
        cls = 'turn';
      } else st = busy ? T.name(opp) + ' is moving…' : T.name(opp) + ' to move';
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
      D.log(S.log.slice(-14).map((l, i, a) => {
        const who = l.s === me ? 'You' : esc(T.name(l.s)), txt = l.t === 'p' ? 'places ' + nmName(l.p) : l.t === 'm' ? nmName(l.f) + ' to ' + nmName(l.p) : 'removes ' + nmName(l.p);
        return `<p><em>${who}</em><span${i === a.length - 1 ? ' class="cur"' : ''}>${txt}</span></p>`;
      }).join(''));
      V.dirty = true;
    }

    function lab(c, s, x, y, font, fill) {
      c.save(); c.translate(x, y); if (view.rot) c.rotate(-Math.PI / 2);
      c.font = font; c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 1); c.restore();
    }
    function pill(c, x, y, s, w) {
      c.save(); c.translate(x, y); if (view.rot) c.rotate(-Math.PI / 2);
      rr(c, -w / 2, -13, w, 26, 13); c.fillStyle = 'rgba(30,14,3,.78)'; c.fill(); c.strokeStyle = 'rgba(230,190,110,.55)'; c.lineWidth = 1.2; c.stroke();
      c.font = '800 14px var(--sans),system-ui,sans-serif'; c.fillStyle = '#ffe6a6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 1);
      c.restore();
    }

    function draw() {
      const tm = now(), S = T.S;
      view.check();
      while (V.ops.length && V.ops[0].at <= tm) V.ops.shift().f();
      for (let i = V.fl.length - 1; i >= 0; i--) {
        const f = V.fl[i];
        if (tm >= f.t0 + f.dur) { V.fl.splice(i, 1); f.land(); }
      }
      V.fx = V.fx.filter(f => tm < f.t0 + 750);
      if (V.mill && tm > V.mill.t0 + 1500) V.mill = null;
      const busy = tm < V.busy || V.ops.length > 0 || V.fl.length > 0;
      if (!busy) {
        let bad = S.b.length !== V.show.length;
        for (let i = 0; i < 24 && !bad; i++) if (S.b[i] !== V.show[i]) bad = true;
        if (bad || S.hand[0] !== V.hv[0] || S.hand[1] !== V.hv[1] || V.lost[0] !== 9 - nmTotal(S, 0) || V.lost[1] !== 9 - nmTotal(S, 1)) sync();
      }
      if (V.sel >= 0 && !(S.phase === 'play' && S.turn === T.me && S.b[V.sel] === T.me && !S.rm && S.hand[T.me] === 0)) V.sel = -1;
      if (V.dock) { V.dock = false; refresh(); }
      const c = view.begin();
      if (!V.img) V.img = nmBoardImg();
      c.drawImage(V.img, 0, 0, NMW, NMH);
      const tg = targets(), pulse = .5 + .5 * Math.sin(tm / 220);
      const mm = nmMasks(S), mills = nmMillMask(mm[0]) | nmMillMask(mm[1]);
      for (const s of [T.me, 1 - T.me]) {
        for (let k = 0; k < V.hv[s]; k++) { const q = nmSlot(trayX(s), k); nmPiece(c, q.x, q.y, 21, s === T.me); }
      }
      c.save();
      for (const p of tg.dest) {
        const q = nmPt(p), hot = p === V.hover || p === V.kf;
        c.fillStyle = tg.mode === 'pl' ? `rgba(255,236,160,${hot ? .9 : .28 + .14 * pulse})` : `rgba(130,235,160,${hot ? .95 : .55 + .2 * pulse})`;
        c.beginPath(); c.arc(q.x, q.y, hot ? 17 : 12, 0, 7); c.fill();
        if (hot) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(q.x, q.y, 26, 0, 7); c.stroke(); }
      }
      c.restore();
      if (S.last && !busy && S.last.p >= 0) {
        const q = nmPt(S.last.p);
        c.save(); c.strokeStyle = 'rgba(255,214,110,.5)'; c.lineWidth = 2.5; c.setLineDash([4, 5]); c.beginPath(); c.arc(q.x, q.y, 31, 0, 7); c.stroke(); c.restore();
      }
      const dr = V.drag && V.drag.moved ? V.drag : null;
      for (let i = 0; i < 24; i++) {
        const o = V.show[i];
        if (o < 0 || (dr && dr.p === i)) continue;
        const q = nmPt(i), sel = V.sel === i;
        if (mills & (1 << i)) {
          c.save(); c.strokeStyle = 'rgba(255,205,90,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, NMR + 5, 0, 7); c.stroke(); c.restore();
        }
        nmPiece(c, q.x, q.y, NMR, o === T.me, undefined, sel ? 7 : 0);
        if (tg.mode === 'rm' && tg.pick.has(i)) {
          c.save(); c.strokeStyle = `rgba(255,90,70,${.6 + .4 * pulse})`; c.lineWidth = 4; c.beginPath(); c.arc(q.x, q.y, NMR + 7, 0, 7); c.stroke();
          c.lineWidth = 3; c.beginPath(); c.moveTo(q.x - 10, q.y - 10); c.lineTo(q.x + 10, q.y + 10); c.moveTo(q.x + 10, q.y - 10); c.lineTo(q.x - 10, q.y + 10); c.stroke(); c.restore();
        } else if (tg.mode === 'mv' && tg.pick.has(i) && !sel) {
          c.save(); c.strokeStyle = `rgba(255,230,150,${.35 + .25 * pulse})`; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, NMR + 6, 0, 7); c.stroke(); c.restore();
        } else if (sel) {
          c.save(); c.strokeStyle = '#ffe28a'; c.lineWidth = 3.5; c.beginPath(); c.arc(q.x, q.y, NMR + 8, 0, 7); c.stroke(); c.restore();
        }
      }
      if (V.mill) {
        const a = 1 - (tm - V.mill.t0) / 1500, k = (tm - V.mill.t0) / 1500;
        c.save(); c.lineCap = 'round';
        const pts = V.mill.pts.map(nmPt);
        c.strokeStyle = `rgba(255,214,110,${Math.max(0, a) * (.6 + .4 * Math.sin(tm / 70))})`; c.lineWidth = 9 + 6 * k;
        c.beginPath(); pts.forEach((q, j) => j ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.stroke();
        c.restore();
      }
      for (const f of V.fl) {
        const p = clamp01((tm - f.t0) / f.dur), e = easeIO(p);
        const x = lerp(f.a.x, f.b.x, e), y = lerp(f.a.y, f.b.y, e) - Math.sin(p * Math.PI) * f.arc;
        nmPiece(c, x, y, NMR, f.s === T.me, undefined, Math.sin(p * Math.PI) * 6);
      }
      for (const f of V.fx) {
        const p = (tm - f.t0) / 750;
        nmPiece(c, f.x, f.y - p * 20, NMR * (1 + p * .5), f.s === T.me, Math.max(0, 1 - p * 1.6));
        c.save();
        for (let j = 0; j < 14; j++) {
          const an = j * 0.4488 + f.t0 * .001, d = 14 + p * 64 * (.6 + (j % 3) * .25), a = Math.max(0, 1 - p) * .9;
          c.fillStyle = j % 2 ? `rgba(255,214,110,${a})` : `rgba(255,150,90,${a})`;
          c.beginPath(); c.arc(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 3.4 * (1 - p * .6), 0, 7); c.fill();
        }
        c.restore();
      }
      if (dr) nmPiece(c, dr.x, dr.y, NMR + 2, true, .95, 10);
      if (V.kf >= 0 && mineTurn()) {
        const q = nmPt(V.kf);
        c.save(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.beginPath(); c.arc(q.x, q.y, NMR + 12, 0, 7); c.stroke(); c.restore();
      }
      const FONT = '900 14px var(--sans),system-ui,sans-serif';
      lab(c, 'YOU', NM_TRAY[1], 66, FONT, 'rgba(255,236,190,.9)');
      lab(c, T.name(1 - T.me).toUpperCase().slice(0, 10), NM_TRAY[0], 66, FONT, 'rgba(255,236,190,.9)');
      pill(c, NM_TRAY[1], 560, 'Lost ' + V.lost[T.me], 84);
      pill(c, NM_TRAY[0], 560, 'Lost ' + V.lost[1 - T.me], 84);
      if (V.banner) {
        const q = (tm - V.banner.t0) / 1100;
        if (q >= 1) V.banner = null;
        else {
          const a = q < .15 ? q / .15 : q > .7 ? (1 - q) / .3 : 1;
          c.save(); c.globalAlpha = a; c.translate(450, 310 - q * 10); if (view.rot) c.rotate(-Math.PI / 2);
          rr(c, -90, -26, 180, 52, 26); c.fillStyle = 'rgba(30,14,3,.88)'; c.fill(); c.strokeStyle = '#e0b04a'; c.lineWidth = 2.5; c.stroke();
          c.font = '900 26px Georgia,serif'; c.fillStyle = '#ffe6a6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(V.banner.text, 0, 2);
          c.restore();
        }
      }
      view.end();
      V.anim = busy || !!V.banner || !!V.mill || V.fx.length > 0 || !!tg.mode || !!V.drag;
    }

    const G = {
      title: 'Nine Men\'s Morris',
      create: T0 => nmNew(T0, null),
      apply: (T0, seat, i) => nmApply(T0, seat, i),
      toAct: T0 => T0.S.phase === 'play' ? [T0.S.turn] : [],
      cpu: (T0, seat) => {
        const S = T0.S;
        if (S.rm) {
          const r = nmRemovable(S, seat), p = T0.nmPlan != null && r.includes(T0.nmPlan) ? T0.nmPlan : r[0];
          T0.nmPlan = null;
          return { t: 'rm', p };
        }
        const lv = T0.opt.diff | 0;
        let m;
        if (lv > 2) {
          const key = T0.gen() + ':' + S.n;
          if (!V.th || V.th.key !== key) { V.th = nmThink(S, seat); V.th.key = key; }
          if (V.th.best < 0) return null;
          if (!nmStep(V.th, 120, 1200)) return { again: 4 };
          m = nmDec(V.th.best);
          V.th = null;
        } else m = nmChoose(S, seat, lv);
        if (!m) return null;
        T0.nmPlan = m.r >= 0 ? m.r : null;
        return m.f < 0 ? { t: 'pl', p: m.t } : { t: 'mv', f: m.f, p: m.t };
      },
      wait: (T0) => T0.S.rm ? 450 : 700,
      busyUntil: () => V.busy,
      result: T0 => {
        const S = T0.S;
        if (S.phase !== 'over' || !S.res) return null;
        const r = S.res, me = T0.me, opp = T0.name(1 - me);
        const mine = nmTotal(S, me), theirs = nmTotal(S, 1 - me);
        const why = { pieces: r.w === me ? opp + ' is down to two pieces.' : 'You are down to two pieces.', blocked: r.w === me ? opp + ' has no legal move.' : 'You have no legal move.', resign: r.w === me ? opp + ' resigned.' : 'You resigned.', rep: 'The same position came up three times.', quiet: 'No mill was made for too long.' }[r.why] || '';
        return {
          w: r.w,
          title: r.w < 0 ? 'Draw' : r.w === me ? 'You win' : opp + ' wins',
          text: why,
          stats: [['Your pieces', mine], ['Their pieces', theirs], ['Moves', S.n]]
        };
      },
      events: (T0, ev) => {
        for (const e of ev) {
          if (e.k === 'new' || e.k === 'sync') reset();
          else if (e.k === 'pl' || e.k === 'mv' || e.k === 'rm') schedule(e);
          else if (e.k === 'rdy') T0.snd.pop();
          else if (e.k === 'over' && T0.S.res && T0.S.res.why === 'resign') { V.ops = []; V.fl = []; V.busy = 0; sync(); }
        }
        V.dirty = true; V.dock = true;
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
      segs: [{ k: 'diff', lab: 'Difficulty', vals: [[0, 'Easy'], [1, 'Normal'], [2, 'Hard'], [3, 'Hardest']], def: 1 }],
      btns: 4, log: true, snapUndo: true
    };
    T = table(api, root, G, cfg);
    view = mkView(api, root, T.box, NMW, NMH, true);
    view.canvases.forEach(wire);
    api.on(window, 'keydown', onKey);
    api.loop(() => { if (V.dirty || V.anim || view.check()) { V.dirty = false; draw(); } });
    T.start();
  }

  Ameplay.register({
    id: 'nine-mens-morris',
    title: 'Nine Men\'s Morris',
    category: 'Board',
    blurb: 'Place, slide and fly your nine pieces to form mills and capture the opposing army.',
    help: 'Click a point to place · click a piece then a green point to slide, or drag it · arrows + <kbd>Enter</kbd> · <kbd>U</kbd> undo',
    better: 'high',
    format: winsFmt,
    width: 980,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="48" height="48"/><rect x="18" y="18" width="28" height="28"/><rect x="28" y="28" width="8" height="8"/><path d="M32 8v20M32 36v20M8 32h20M36 32h20"/><circle cx="8" cy="8" r="3.5" fill="currentColor"/><circle cx="32" cy="8" r="3.5" fill="currentColor"/><circle cx="56" cy="8" r="3.5" fill="currentColor"/></svg>',
    css: kitCss('.gm-nine-mens-morris') + PAL('.gm-nine-mens-morris', { bg: '#1b2330', card: '#2a364a', ink: '#eef3fb', mute: '#9db0cc', acc: '#e0b04a', accd: '#8f6b1c', on: '#2a1c04', line: '#3b4a63' }),
    mount: (root, api) => nmGame(api, root)
  });
})();
