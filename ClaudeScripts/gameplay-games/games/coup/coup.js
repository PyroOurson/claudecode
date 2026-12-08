(() => {
  'use strict';
  const R = n => Math.floor(Math.random() * n);
  const pick = a => a[R(a.length)];
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const css = s => s.replace(/(-?\d*\.?\d+)([ut])\b/g, (m, n, k) => k === 'u' ? `calc(var(--u)*${n})` : `max(11px,calc(var(--u)*${n}))`);
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DIFFS = ['Easy', 'Normal', 'Hard'];
  const BOTNAMES = ['Milo', 'Luna', 'Pixel', 'Juno', 'Biscuit', 'Nova', 'Tango', 'Olive', 'Pepper', 'Ziggy', 'Mochi', 'Rusty', 'Willow', 'Sprout', 'Echo', 'Fable'];
  const AVC = ['#e5484d', '#3e8ef7', '#2fb36d', '#f5a524', '#9b5de5', '#f15bb5', '#00b8d9', '#8d6e63'];
  const avatar = (name, i) => `<span class="av" style="background:${AVC[i % AVC.length]}">${esc(String(name || '?').trim().charAt(0).toUpperCase())}</span>`;
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const now = () => Date.now();

  const ICON_MENU = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';

  function mkSnd(api) {
    let ac = null, mst = null, nb = null;
    const get = () => {
      if (api.muted) return null;
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        try { ac = new A(); } catch (e) { return null; }
        mst = ac.createGain(); mst.gain.value = .55; mst.connect(ac.destination);
        nb = ac.createBuffer(1, ac.sampleRate >> 1, ac.sampleRate);
        const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const tone = (f, d, type, v, t0, f2) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (t0 || 0);
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .1, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(mst); o.start(t); o.stop(t + d + .03);
    };
    const noise = (d, f, q, v, t0, f2) => {
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + (t0 || 0);
      s.buffer = nb; bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, t); if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + d); bp.Q.value = q || 1;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .1, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(bp); bp.connect(g); g.connect(mst); s.start(t); s.stop(t + d + .03);
    };
    const T = {
      tap: () => tone(660, .05, 'sine', .07),
      tick: () => tone(1200, .025, 'square', .03),
      card: () => { noise(.09, 2600, .7, .22, 0, 1200); tone(180, .05, 'triangle', .05); },
      deal: () => noise(.05, 3200, 1, .18),
      flip: () => { noise(.06, 4000, 1, .15); tone(900, .04, 'square', .03); },
      coin: () => { tone(1319, .08, 'square', .05); tone(1976, .18, 'square', .05, .06); },
      good: () => { tone(660, .1, 'sine', .08); tone(990, .14, 'sine', .08, .08); },
      bad: () => tone(220, .22, 'triangle', .1, 0, 110),
      win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .28, 'triangle', .09, i * .12)),
      lose: () => { tone(330, .3, 'sine', .1, 0, 160); tone(247, .45, 'sine', .1, .25, 120); },
      whoosh: () => noise(.28, 600, .6, .2, 0, 3200),
      boom: () => { noise(.8, 180, .4, .7, 0, 50); tone(90, .55, 'sawtooth', .3, 0, 30); },
      meow: () => { tone(520, .14, 'sawtooth', .045, 0, 900); tone(900, .26, 'sawtooth', .045, .1, 520); },
      nope: () => { tone(190, .16, 'square', .08, 0, 100); tone(150, .22, 'square', .08, .12, 70); },
      buzz: () => tone(110, .28, 'sawtooth', .09),
      zap: () => tone(1500, .2, 'sawtooth', .06, 0, 200),
      shuffle: () => range(0, 6).forEach(i => noise(.07, 2200 + i * 150, .8, .16, i * .06)),
      stab: () => { noise(.14, 1800, 2, .32); tone(420, .12, 'sawtooth', .1, 0, 100); },
      reveal: () => { tone(300, .25, 'sine', .08, 0, 640); tone(640, .2, 'sine', .07, .18); },
      drum: () => tone(120, .18, 'sine', .22, 0, 55),
      clear: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .2, 'triangle', .07, i * .07)),
      fuse: () => noise(.5, 5000, 3, .12, 0, 2500),
      defuse: () => { tone(880, .06, 'square', .06); tone(1320, .12, 'square', .06, .09); noise(.2, 2500, 1, .1, .1); },
      crystal: () => [1047, 1319, 1568].forEach((f, i) => tone(f, .35, 'sine', .06, i * .09))
    };
    return n => { if (!get()) return; try { if (T[n]) T[n](); } catch (e) {} };
  }

  const BASE = id => css(`
.gm-${id}{gap:0}
.gm-${id} [hidden]{display:none!important}
.gm-${id} button{font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.gm-${id} .tb{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(10,20,30,.3);container-type:size;background:var(--tbg,#145c32);touch-action:manipulation}
.gm-${id} .tb-in{--u:1cqw;position:absolute;inset:0;font-family:var(--sans);color:#fff;font-size:1.5t;line-height:1.2}
.gm-${id} .tb-board{position:absolute;inset:0}
.gm-${id} .tb-fly{position:absolute;pointer-events:none;z-index:40;will-change:transform}
.gm-${id} .tb-hud{position:absolute;left:1u;top:1u;display:flex;align-items:center;gap:1u;z-index:30;pointer-events:none}
.gm-${id} .tb-hud>*{pointer-events:auto}
.gm-${id} .tb-ico{width:5.2u;height:5.2u;min-width:30px;min-height:30px;border-radius:30%;border:2px solid rgba(255,255,255,.28);background:rgba(0,0,0,.32);color:#fff;display:grid;place-items:center;padding:.9u}
.gm-${id} .tb-net{display:flex;align-items:center;gap:.6u;padding:.5u 1.1u;border-radius:1.4u;background:rgba(0,0,0,.36);font:800 1.4t var(--sans)}
.gm-${id} .tb-net i{width:.9u;height:.9u;min-width:7px;min-height:7px;border-radius:50%;background:#5be27a}
.gm-${id} .tb-net.bad i{background:#ff5b4b}
.gm-${id} .tb-pane{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:1.5u;background:rgba(5,10,18,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);overflow:auto;touch-action:pan-y}
.gm-${id} .tb-pane.clear{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}
.gm-${id} .tb-pane.solid{background:var(--tbg2,var(--tbg));-webkit-backdrop-filter:none;backdrop-filter:none}
.gm-${id} .tb-box{width:100%;max-width:44u;margin:auto;background:linear-gradient(#2a3552,#161d33);border:3px solid rgba(255,255,255,.16);border-radius:2.4u;padding:2u 2u 1.6u;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.45);animation:tbin .35s cubic-bezier(.2,1.4,.4,1)}
.gm-${id} .tb-box.wide{max-width:58u}
@keyframes tbin{from{transform:scale(.9);opacity:0}to{transform:none;opacity:1}}
.gm-${id} .tb-box h3{margin:.2u 0 1u;font:900 2.6t var(--sans);letter-spacing:.2px}
.gm-${id} .tb-box p{margin:.7u 0;font:700 1.6t/1.4 var(--sans);color:rgba(255,255,255,.88)}
.gm-${id} .tb-kick{font:900 1.3t var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:var(--a2,#fcc916)!important;margin:0 0 .2u!important}
.gm-${id} .tb-big{display:block;width:100%;min-height:6u;margin:1u 0;border:0;border-radius:1.8u;color:#fff;font:900 2.2t/1.05 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.28);box-shadow:inset 0 -5px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.3);padding:.7u 1u;background:var(--a1,#d33)}
.gm-${id} .tb-big:active{transform:translateY(2px)}
.gm-${id} .tb-big small{display:block;font:800 1.3t var(--sans);opacity:.9;text-shadow:none;margin-top:.3u}
.gm-${id} .tb-big.b{background:var(--b1,#2a8)}
.gm-${id} .tb-big.c{background:var(--a2,#fcc916);color:#221a00;text-shadow:none}
.gm-${id} .tb-sm{min-height:4.6u;min-width:44px;padding:0 1.6u;border-radius:1.4u;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font:800 1.5t var(--sans);margin:.4u}
.gm-${id} .tb-sm:disabled{opacity:.4}
.gm-${id} .tb-row{display:flex;justify-content:center;flex-wrap:wrap;gap:.4u}
.gm-${id} .tb-opt{display:flex;align-items:center;gap:1u;margin:.9u 0;text-align:left}
.gm-${id} .tb-opt>span{flex:0 0 32%;font:800 1.5t/1.2 var(--sans);color:rgba(255,255,255,.88)}
.gm-${id} .tb-opt>span small{display:block;font:700 1.2t/1.25 var(--sans);color:rgba(255,255,255,.55);margin-top:.2u}
.gm-${id} .tb-seg{flex:1;display:flex;gap:.5u}
.gm-${id} .tb-seg button{flex:1;min-height:4.6u;min-width:30px;border-radius:1.2u;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:900 1.5t var(--sans);padding:0 .4u}
.gm-${id} .tb-seg button.on{background:var(--a2,#fcc916);border-color:#fff;color:#1b1b1f}
.gm-${id} .tb-title{width:100%;max-width:40u;text-align:center}
.gm-${id} .tb-tag{font:800 1.6t var(--sans);color:rgba(255,255,255,.88);margin:.6u 0 .8u;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.gm-${id} .tb-rec{font:800 1.3t var(--sans)!important;color:rgba(255,255,255,.6)!important}
.gm-${id} .tb-rules{text-align:left}
.gm-${id} .tb-rules p{font:700 1.45t/1.45 var(--sans)!important;margin:.6u 0}
.gm-${id} .tb-rules h4{margin:1.2u 0 .2u;font:900 1.5t var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:var(--a2,#fcc916)}
.gm-${id} .tb-tbl{width:100%;border-collapse:collapse;margin:.8u 0;font:800 1.5t var(--sans)}
.gm-${id} .tb-tbl td{padding:.5u .4u;border-bottom:1px solid rgba(255,255,255,.1);text-align:right}
.gm-${id} .tb-tbl td:first-child{text-align:left}
.gm-${id} .tb-tbl tr.win td{color:var(--a2,#fcc916)}
.gm-${id} .av{display:inline-grid;place-items:center;width:3u;height:3u;min-width:20px;min-height:20px;border-radius:50%;border:2px solid #fff;color:#fff;font:900 1.4t var(--sans);text-shadow:0 1px 1px rgba(0,0,0,.4);flex:none}
.gm-${id} .tb-wait{display:inline-block;width:3u;height:3u;border-radius:50%;border:3px solid rgba(255,255,255,.25);border-top-color:#fff;animation:tbspin 1s linear infinite;margin:.6u}
@keyframes tbspin{to{transform:rotate(360deg)}}
.gm-${id} .tb.port .tb-hud{left:1.5u;top:1.5u}
.gm-${id} .tb.port .tb-ico{width:8u;height:8u}
.gm-${id} .tb.port .tb-net{font-size:3t}
.gm-${id} .tb.port .tb-box{max-width:96u;padding:4u 4u 3.4u;border-radius:5u}
.gm-${id} .tb.port .tb-box h3{font-size:5.8t}
.gm-${id} .tb.port .tb-box p,.gm-${id} .tb.port .tb-opt>span,.gm-${id} .tb.port .tb-seg button,.gm-${id} .tb.port .tb-sm{font-size:3.6t}
.gm-${id} .tb.port .tb-big{font-size:5t;min-height:13u;border-radius:4u}
.gm-${id} .tb.port .tb-big small{font-size:3.3t}
.gm-${id} .tb.port .tb-title{max-width:92u}
.gm-${id} .tb.port .tb-tag{font-size:3.8t}
.gm-${id} .tb.port .tb-rec,.gm-${id} .tb.port .tb-kick{font-size:3.2t!important}
.gm-${id} .tb.port .tb-rules p{font-size:3.4t!important}
.gm-${id} .tb.port .tb-rules h4{font-size:3.4t}
.gm-${id} .tb.port .tb-tbl{font-size:3.6t}
.gm-${id} .tb.port .tb-seg button{min-height:9.5u}
.gm-${id} .tb.port .av{width:6u;height:6u;font-size:3t}
@media (prefers-reduced-motion:reduce){.gm-${id} *{animation-duration:.01s!important}}
`);

  function table(S) {
    return function mount(root, api) {
      const opt = Object.assign({ mode: 'cpu', bots: S.defBots, diff: 'Normal', wins: 0, games: 0 }, S.optDef || {}, api.load() || {});
      if (opt.mode !== 'cpu' && opt.mode !== 'online') opt.mode = 'cpu';
      opt.bots = Math.max(1, Math.min(S.max - 1, +opt.bots || S.defBots));
      if (!DIFFS.includes(opt.diff)) opt.diff = 'Normal';
      const saveOpt = () => api.save(opt);
      const snd = mkSnd(api);

      const wrap = mk('div', 'tb'), inn = mk('div', 'tb-in'), board = mk('div', 'tb-board'), hud = mk('div', 'tb-hud'), pane = mk('div', 'tb-pane');
      hud.innerHTML = `<button class="tb-ico" data-h="menu" aria-label="Menu" hidden>${ICON_MENU}</button><div class="tb-net" hidden><i></i><span></span></div>`;
      pane.hidden = true;
      inn.append(board, hud, pane); wrap.append(inn); root.append(wrap);
      const bMenu = hud.querySelector('[data-h=menu]'), netEl = hud.querySelector('.tb-net');

      const M = { mode: 'cpu', role: 'local', eng: null, seat: 0, n: 2, names: [], bot: [], pid: [], players: [], size: 0, botsOn: false, tmr: 0, pend: new Set(), hooked: false, diff: 'Normal', counted: false, menu: false, overShown: false, info: null };
      let tok = 0, scene = 'title', PORT = null, idleAt = 0, paneH = null, ui = null;
      const holds = new Map();

      const rc = x => !x ? null : x.getBoundingClientRect ? x.getBoundingClientRect() : x;
      const q = key => board.querySelector(`[data-k="${key}"]`);
      const rect = key => { const e = typeof key === 'string' ? q(key) : key; if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; };
      function applyHolds() { board.querySelectorAll('[data-k]').forEach(e => { e.style.visibility = holds.get(e.dataset.k) > 0 ? 'hidden' : ''; }); }
      function hold(key) {
        holds.set(key, (holds.get(key) || 0) + 1);
        let done = false;
        return () => { if (done) return; done = true; holds.set(key, holds.get(key) - 1); applyHolds(); };
      }
      function busy(ms) { idleAt = Math.max(idleAt, performance.now() + ms); }
      function fly(o) {
        const tr = rc(typeof o.to === 'string' ? q(o.to) : o.to);
        let fr = rc(typeof o.from === 'string' ? q(o.from) : o.from);
        const rel = o.hold ? hold(o.hold) : null;
        if (o.hold) applyHolds();
        if (!tr || !tr.width || reduced()) { if (rel) rel(); if (o.done) o.done(); return; }
        const ib = inn.getBoundingClientRect(), k = (ib.width / inn.offsetWidth) || 1;
        if (!fr) fr = { left: ib.left + ib.width / 2 - tr.width / 2, top: ib.top + ib.height / 2 - tr.height / 2, width: tr.width, height: tr.height };
        const d = mk('div', 'tb-fly ' + (o.cls || ''), o.html);
        d.style.cssText = `left:${(tr.left - ib.left) / k}px;top:${(tr.top - ib.top) / k}px;width:${tr.width / k}px;height:${tr.height / k}px`;
        inn.append(d);
        const dx = ((fr.left + fr.width / 2) - (tr.left + tr.width / 2)) / k, dy = ((fr.top + fr.height / 2) - (tr.top + tr.height / 2)) / k;
        const s0 = o.s0 != null ? o.s0 : Math.max(.2, Math.min(3, fr.width / tr.width));
        const dur = o.dur || 420, delay = o.delay || 0;
        busy(delay + dur);
        const a = d.animate([
          { transform: `translate(${dx}px,${dy}px) scale(${s0}) rotate(${o.r0 || 0}deg)`, opacity: o.o0 != null ? o.o0 : 1 },
          { transform: `translate(0px,0px) scale(1) rotate(${o.r1 || 0}deg)`, opacity: 1 }
        ], { duration: dur, delay, easing: o.ease || 'cubic-bezier(.2,.8,.25,1)', fill: 'both' });
        const fin = () => { d.remove(); if (rel) rel(); if (o.done) o.done(); };
        a.onfinish = fin; a.oncancel = fin;
      }
      function burst(at, n, cols, o = {}) {
        if (reduced()) return;
        const ib = inn.getBoundingClientRect(), k = (ib.width / inn.offsetWidth) || 1, r = rc(at);
        if (!r) return;
        const cx = (r.left + r.width / 2 - ib.left) / k, cy = (r.top + r.height / 2 - ib.top) / k;
        for (let i = 0; i < n; i++) {
          const p = mk('i', 'tb-fly'), s = (o.size || 8) * (.5 + Math.random()), a = Math.random() * Math.PI * 2, v = (o.speed || 90) * (.4 + Math.random());
          p.style.cssText = `left:${cx - s / 2}px;top:${cy - s / 2}px;width:${s}px;height:${s * (o.tall ? 1.8 : 1)}px;border-radius:${o.sq ? '2px' : '50%'};background:${cols[i % cols.length]}`;
          inn.append(p);
          const an = p.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v + (o.grav || 0)}px) rotate(${R(360)}deg) scale(.2)`, opacity: 0 }], { duration: (o.dur || 700) * (.7 + Math.random() * .6), easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' });
          an.onfinish = () => p.remove();
        }
        busy(o.dur || 700);
      }
      function shake(el, amp = 6, ms = 420) {
        if (reduced() || !el || !el.animate) return;
        const f = []; for (let i = 0; i < 9; i++) f.push({ transform: `translate(${(Math.random() - .5) * amp * 2}px,${(Math.random() - .5) * amp * 2}px)` });
        f.push({ transform: 'none' });
        el.animate(f, { duration: ms });
      }

      function fit() {
        const port = (root.clientWidth || 800) < 640;
        if (port === PORT) return;
        PORT = port;
        wrap.classList.toggle('port', port); wrap.classList.toggle('land', !port);
        const W = port ? 360 : 960, H = 600;
        wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
        wrap.style.aspectRatio = `${W} / ${H}`;
        if (ui && ui.layout) ui.layout(port);
      }

      function showPane(key, html, fn, cls) {
        pane.className = 'tb-pane ' + (cls || ''); pane.dataset.k = key; pane.innerHTML = html; pane.hidden = false; paneH = fn; pane.scrollTop = 0;
      }
      function hidePane() { pane.hidden = true; pane.innerHTML = ''; pane.dataset.k = ''; paneH = null; }
      api.on(pane, 'click', e => {
        const b = e.target.closest('[data-a]');
        if (!b || !paneH) return;
        snd('tap'); paneH(b.dataset.a, b);
      });
      const seg = (k, vals, labels) => `<div class="tb-seg">${vals.map((v, i) => `<button class="${opt[k] === v ? 'on' : ''}" data-a="seg" data-k="${k}" data-i="${i}">${labels ? labels[i] : v}</button>`).join('')}</div>`;
      const segClick = (b, again, vals) => { opt[b.dataset.k] = vals[+b.dataset.i]; saveOpt(); again(); };
      const hud0 = () => {
        const g = scene === 'game';
        bMenu.hidden = !g;
        netEl.hidden = !(g && M.mode === 'online');
      };

      const overHtml = (title, kicker, text, rows, btns) => `<div class="tb-box"><p class="tb-kick">${kicker}</p><h3>${title}</h3>${text ? `<p>${text}</p>` : ''}${rows || ''}${btns}</div>`;

      function showTitle() {
        scene = 'title'; M.mode = 'cpu'; M.role = 'local'; M.eng = null; hud0(); hidePane(); ui.clear && ui.clear();
        showPane('title', `<div class="tb-title">${S.logo}<p class="tb-tag">${S.tag}</p>
<button class="tb-big" data-a="cpu">Play vs bots<small>${S.min - 1}-${S.max - 1} computer opponents</small></button>
<button class="tb-big b" data-a="online">Online party<small>${S.min}-${S.max} players, each on their own device</small></button>
<div class="tb-row"><button class="tb-sm" data-a="rules">How to play</button></div>
<p class="tb-rec">Games won ${opt.wins} of ${opt.games}</p></div>`, a => {
          if (a === 'cpu') { opt.mode = 'cpu'; saveOpt(); setup(); }
          else if (a === 'online') startOnline();
          else if (a === 'rules') rules(showTitle);
        }, 'clear');
      }
      function setup() {
        const ex = (S.extra || []).map(x => `<div class="tb-opt"><span>${x.t}${x.sub ? `<small>${x.sub}</small>` : ''}</span>${seg(x.k, x.vals, x.labels)}</div>`).join('');
        showPane('setup', `<div class="tb-box"><h3>vs bots</h3><div class="tb-opt"><span>Opponents</span>${seg('bots', range(1, S.max - 1))}</div><div class="tb-opt"><span>Bot skill</span>${seg('diff', DIFFS)}</div>${ex}
<button class="tb-big" data-a="go">Deal!</button><div class="tb-row"><button class="tb-sm" data-a="rules">How to play</button><button class="tb-sm" data-a="back">Back</button></div></div>`, (a, b) => {
          if (a === 'seg') segClick(b, setup, b.dataset.k === 'bots' ? range(1, S.max - 1) : b.dataset.k === 'diff' ? DIFFS : S.extra.find(x => x.k === b.dataset.k).vals);
          else if (a === 'go') newMatch();
          else if (a === 'rules') rules(setup);
          else showTitle();
        });
      }
      function rules(back) { showPane('rules', `<div class="tb-box wide tb-rules"><h3 style="text-align:center">How to play</h3>${S.rules}<button class="tb-big c" data-a="back">Got it</button></div>`, () => back()); }
      function menu() {
        if (scene !== 'game') return;
        const online = M.mode === 'online';
        M.menu = true;
        showPane('menu', `<div class="tb-box"><p class="tb-kick">${online ? 'Online' : 'Paused'}</p><h3>Menu</h3><button class="tb-big b" data-a="resume">Resume</button><button class="tb-big c" data-a="rules">How to play</button><button class="tb-big" data-a="quit">${online ? 'Leave game' : 'Quit to title'}</button></div>`, a => {
          if (a === 'resume') { M.menu = false; hidePane(); kick(); }
          else if (a === 'rules') rules(menu);
          else { M.menu = false; leave(); }
        });
      }
      function leave() {
        tok++; clearTimeout(M.tmr); M.pend.clear();
        if (M.mode === 'online') api.net.close();
        M.menu = false; M.eng = null; showTitle();
      }

      function seats(n, humans, names) {
        M.n = n; M.bot = Array(n).fill(true); M.names = []; M.pid = Array(n).fill(null);
        const pool = shuf(BOTNAMES.slice());
        for (let i = 0; i < n; i++) {
          if (humans[i]) { M.bot[i] = false; M.names[i] = humans[i].name; M.pid[i] = humans[i].id; }
          else M.names[i] = pool.pop();
        }
      }
      function info() {
        return M.info = { n: M.n, seat: M.seat, names: M.names, bot: M.bot, online: M.mode === 'online', diff: M.diff, opt };
      }
      function newMatch() {
        tok++; clearTimeout(M.tmr); M.pend.clear(); M.overShown = false; M.counted = false; M.menu = false;
        const online = M.mode === 'online' && M.role === 'host';
        M.diff = opt.diff;
        let n, humans = [];
        if (online) {
          const live = M.players.filter((x, i) => !i || api.net.players.some(p => p.id === x.id && !p.away));
          M.players = live;
          const k = Math.min(S.max, live.length);
          n = Math.max(S.min, Math.min(S.max, M.botsOn ? Math.max(k, M.size || k) : k));
          if (k > n) n = k;
          live.slice(0, k).forEach((p, i) => { humans[i] = p; });
        } else {
          M.mode = 'cpu'; M.role = 'local'; n = 1 + opt.bots; humans[0] = { name: 'You', id: null };
        }
        M.seat = 0;
        seats(n, humans);
        const cfg = { online }; (S.extra || []).forEach(x => { cfg[x.k] = opt[x.k]; });
        M.eng = S.create(n, cfg, M.diff);
        scene = 'game'; hud0(); hidePane();
        ui.start(info());
        if (online) M.pid.forEach((id, s) => { if (id && s) api.net.sendTo(id, setupMsg(s, true)); });
        api.score(opt.wins);
        flush(true);
      }
      const setupMsg = (s, fresh) => { const m = { t: 'setup', n: M.n, seat: s, names: M.names, bot: M.bot }; if (!fresh) m.v = M.eng.view(s); return m; };
      const filt = (e, s) => { if (!e.priv) return e; const o = Object.assign({}, e); const p = o.priv[s]; delete o.priv; return p ? Object.assign(o, p) : o; };
      function flush(first) {
        const eng = M.eng, es = eng.takeEv(), ms = eng.tmo();
        if (M.role === 'host') M.pid.forEach((id, s) => { if (id && !M.bot[s] && s !== M.seat) { const v = eng.view(s); v.dl = ms; api.net.sendTo(id, { t: 'u', es: es.map(e => filt(e, s)), v }); } });
        const v = eng.view(M.seat); v.dl = ms;
        M.view = v;
        ui.update(v, es.map(e => filt(e, M.seat)), !!first);
        if (eng.over) { onOver(v); return; }
        after();
      }
      const holdAll = () => api.paused || M.menu;
      function after() {
        const eng = M.eng;
        if (!eng || eng.over) return;
        for (const s of eng.who()) if (M.bot[s] && !M.pend.has(s)) {
          M.pend.add(s);
          const t = tok, wait = Math.max(S.botDelay(eng, s, M.diff), idleAt - performance.now() + 250);
          api.timeout(() => { M.pend.delete(s); if (t === tok && M.eng) botGo(s); }, wait);
        }
        arm();
      }
      function botGo(s) {
        const eng = M.eng;
        if (!eng || eng.over || !eng.who().includes(s)) return;
        if (holdAll()) { M.pend.add(s); const t = tok; api.timeout(() => { M.pend.delete(s); if (t === tok && M.eng) botGo(s); }, 400); return; }
        if (idleAt - performance.now() > 150) { M.pend.add(s); const t = tok; api.timeout(() => { M.pend.delete(s); if (t === tok && M.eng) botGo(s); }, idleAt - performance.now()); return; }
        let a = null;
        try { a = eng.bot(s, M.diff); } catch (e) { console.error(e); }
        if (!a || !eng.act(s, a)) { const f = eng.fallback(s); if (f) eng.act(s, f); }
        flush();
      }
      function arm() {
        clearTimeout(M.tmr);
        const eng = M.eng;
        if (!eng || eng.over) return;
        const ms = eng.tmo();
        if (!ms) return;
        const t = tok;
        M.tmr = api.timeout(() => {
          if (t !== tok || !M.eng) return;
          if (holdAll() || idleAt - performance.now() > 100) { eng.extend(600); return arm(); }
          eng.timeout(); flush();
        }, ms);
      }
      function kick() { if (M.eng) after(); }
      function send(a) {
        if (scene !== 'game' || M.menu) return false;
        if (M.role === 'guest') { api.net.send({ t: 'a', a }); return true; }
        if (!M.eng || !M.eng.act(M.seat, a)) return false;
        flush(); return true;
      }

      function onOver(v) {
        if (M.overShown) return;
        M.overShown = true;
        const t = tok;
        if (!M.counted) {
          M.counted = true;
          if (v.over.win === M.seat) { opt.wins++; if (M.mode === 'cpu') api.submit(opt.wins); }
          opt.games++; saveOpt(); api.score(opt.wins);
        }
        api.timeout(() => { if (t === tok) showOver(v); }, S.overDelay || 1700);
      }
      function showOver(v) {
        const me = v.over.win === M.seat, wn = M.names[v.over.win];
        snd(me ? 'win' : 'lose');
        const rows = S.stats ? S.stats(v, M.info) : '';
        let btns;
        if (M.mode === 'cpu') btns = `<button class="tb-big" data-a="again">Play again</button><div class="tb-row"><button class="tb-sm" data-a="setup">Change setup</button><button class="tb-sm" data-a="title">Menu</button></div>`;
        else if (M.role === 'host') btns = `<button class="tb-big" data-a="again">Rematch</button><div class="tb-row"><button class="tb-sm" data-a="lobby">Back to lobby</button><button class="tb-sm" data-a="leave">Leave</button></div>`;
        else btns = `<p>Waiting for the host…</p><div class="tb-row"><button class="tb-sm" data-a="leave">Leave</button></div>`;
        showPane('over', overHtml(me ? 'You win!' : esc(wn) + ' wins', me ? 'Victory' : 'Game over', S.overText ? S.overText(v, M.info, me) : '', rows, btns), a => {
          if (a === 'again') { if (M.mode === 'online' && M.role !== 'host') return; newMatch(); }
          else if (a === 'setup') setup();
          else if (a === 'title') showTitle();
          else if (a === 'lobby') startOnline();
          else leave();
        });
      }

      function seatToBot(id) {
        const s = M.pid.indexOf(id);
        if (s < 0 || M.role !== 'host' || !M.eng) return;
        const who = M.names[s];
        M.pid[s] = null; M.bot[s] = true; M.names[s] = who + ' (bot)';
        api.net.send({ t: 'seats', names: M.names, bot: M.bot });
        api.toast(who + ' left. A bot takes the seat.');
        if (ui.refresh) ui.refresh();
        kick();
      }
      function hookNet() {
        if (M.hooked) return;
        M.hooked = true;
        api.net.on('data', onData);
        api.net.on('leave', p => { if (M.mode === 'online' && M.role === 'host' && p) seatToBot(p.id); });
        api.net.on('rejoin', p => {
          if (M.mode !== 'online' || M.role !== 'host' || !M.eng || !p) return;
          const s = M.pid.indexOf(p.id);
          if (s < 0 || M.bot[s]) return;
          api.net.sendTo(p.id, setupMsg(s));
          const v = M.eng.view(s); v.dl = M.eng.tmo();
          api.net.sendTo(p.id, { t: 'u', es: [], v, sync: 1 });
        });
        api.net.on('lobby', () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); });
        api.net.on('close', reason => {
          if (M.mode !== 'online' || !M.role || M.role === 'local') return;
          tok++; M.role = 'local'; M.eng = null; scene = 'title'; hud0(); M.menu = false;
          snd('lose');
          const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
          const t = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host ended the game.' : 'The connection to the host was lost.';
          showPane('left', `<div class="tb-box"><p class="tb-kick">Online</p><h3>${h}</h3><p>${t}</p><button class="tb-big b" data-a="room">Online lobby</button><button class="tb-big" data-a="cpu">Play vs bots</button></div>`, a => {
            if (a === 'room') startOnline(); else { api.net.close(); showTitle(); }
          });
        });
        api.interval(() => {
          if (M.mode !== 'online' || scene !== 'game') return;
          const on = api.net.connected, hn = M.pid.filter((id, s) => id && !M.bot[s] && s !== M.seat).length;
          netEl.classList.toggle('bad', !on && M.role === 'guest');
          netEl.lastChild.textContent = M.role === 'guest' && !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · ' + (hn + 1) + ' players' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }, 1000);
      }
      async function startOnline() {
        tok++; const t = tok;
        hookNet();
        clearTimeout(M.tmr); M.pend.clear(); M.eng = null; M.menu = false;
        scene = 'title'; hud0(); hidePane(); ui.clear && ui.clear();
        M.mode = 'online'; M.role = null; opt.mode = 'online'; saveOpt();
        const r = await api.net.room({ title: S.title, sizes: range(S.min, S.max), defaultSize: S.defOnline || S.max, min: S.min, max: S.max, bots: true });
        if (!api.alive || t !== tok) return;
        if (!r) { M.mode = 'cpu'; M.role = 'local'; return showTitle(); }
        M.role = r.role; M.players = r.players.slice(0, S.max); M.botsOn = !!r.bots; M.size = +r.size || r.players.length;
        if (r.role === 'host') newMatch();
        else showPane('wait', `<div class="tb-box"><p class="tb-kick">Online</p><h3>Connected!</h3><div class="tb-wait"></div><p>Waiting for the host to deal…</p><div class="tb-row"><button class="tb-sm" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') leave(); });
      }
      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (api.net.role === 'host') {
          if (M.role !== 'host' || !M.eng) return;
          const s = M.pid.indexOf(from);
          if (s < 0 || s === M.seat || M.bot[s]) return;
          if (d.t === 'a' && d.a && typeof d.a === 'object') {
            if (M.eng.act(s, d.a)) flush();
            else { const v = M.eng.view(s); v.dl = M.eng.tmo(); api.net.sendTo(from, { t: 'u', es: [], v, sync: 1 }); }
          }
        } else {
          if (d.t === 'setup') {
            tok++; M.mode = 'online'; M.role = 'guest'; M.seat = d.seat; M.n = d.n; M.names = d.names; M.bot = d.bot; M.overShown = false; M.counted = false; M.menu = false;
            scene = 'game'; hud0(); hidePane();
            ui.start(info());
            if (d.v) { M.view = d.v; ui.update(d.v, [], true); }
          } else if (M.role !== 'guest' || scene !== 'game') return;
          else if (d.t === 'u') {
            M.view = d.v;
            ui.update(d.v, d.sync ? [] : d.es, !!d.sync);
            if (d.v.over) onOver(d.v);
          } else if (d.t === 'seats') { M.names = d.names; M.bot = d.bot; if (M.info) { M.info.names = d.names; M.info.bot = d.bot; } if (ui.refresh) ui.refresh(); }
        }
      }

      api.on(bMenu, 'click', () => { snd('tap'); menu(); });
      api.on(window, 'keydown', e => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
        if (e.key === 'Escape') {
          if (scene === 'game') { if (!pane.hidden && pane.dataset.k === 'menu') { M.menu = false; hidePane(); kick(); } else if (pane.hidden) menu(); e.preventDefault(); }
          return;
        }
        if (scene === 'game' && pane.hidden && ui.key) ui.key(e);
      });

      const h = {
        api, board, snd, send, fly, hold, rd: applyHolds, rect, q, burst, shake, busy, menu,
        get port() { return PORT; },
        get info() { return M.info; },
        get view() { return M.view; },
        get paused() { return holdAll(); }
      };
      ui = S.ui(h);
      fit();
      const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
      if (ro) ro.observe(root);
      api.on(window, 'resize', fit);
      root._tb = { M, ui, get eng() { return M.eng; }, idleAt: () => idleAt, holds, opt, h };
      if (api.net.invite) startOnline(); else showTitle();
      return { destroy() { if (ro) ro.disconnect(); } };
    };
  }

  const CP_N = { D: 'Duke', A: 'Assassin', C: 'Captain', B: 'Ambassador', S: 'Contessa' };
  const CP_ORD = ['D', 'A', 'C', 'B', 'S'];
  const CP_ACT = {
    income: { cost: 0, cl: '' }, aid: { cost: 0, cl: '' }, coup: { cost: 7, cl: '' },
    tax: { cost: 0, cl: 'D' }, assassinate: { cost: 3, cl: 'A' }, steal: { cost: 0, cl: 'C' }, exchange: { cost: 0, cl: 'B' }
  };
  const CP_BLK = { aid: ['D'], steal: ['C', 'B'], assassinate: ['S'] };
  const CP_TG = { coup: 1, assassinate: 1, steal: 1 };
  const CP_VAL = { D: 3, A: 2.6, C: 2.4, S: 2, B: 1.3 };

  function Coup(n, cfg) {
    cfg = cfg || {};
    const TW = cfg.online ? 18000 : 0, TA = cfg.online ? 60000 : 0, TL = cfg.online ? 40000 : 0;
    const E = { n, over: null, ev: [], phase: 'act', turn: 0, A: null, dl: 0, passed: new Set(), out: [], xc: null, lp: -1, cont: null, round: 0 };
    E.deck = [];
    CP_ORD.forEach(c => { for (let i = 0; i < 3; i++) E.deck.push(c); });
    shuf(E.deck);
    E.hid = range(0, n - 1).map(() => [E.deck.pop(), E.deck.pop()]);
    E.rev = range(0, n - 1).map(() => []);
    E.coins = Array(n).fill(2);
    E.pers = range(0, n - 1).map(() => ({ bl: .7 + Math.random() * .6, ch: .7 + Math.random() * .6 }));
    E.turn = R(n);
    if (n === 2) E.coins[E.turn] = 1;
    E.ev.push({ k: 'deal' }, { k: 'turn', p: E.turn });

    const live = q => E.hid[q].length > 0;
    const alive = () => range(0, n - 1).filter(live);
    const arm = ms => { E.dl = ms ? now() + ms : 0; };
    arm(TA);
    const coin = (from, to, k) => {
      if (k <= 0) return;
      if (from >= 0) E.coins[from] -= k;
      if (to >= 0) E.coins[to] += k;
      E.ev.push({ k: 'coin', from, to, n: k });
    };
    const chk = () => {
      const al = alive();
      if (al.length > 1 || E.over) return !!E.over;
      E.over = { win: al[0] }; E.phase = 'over'; E.dl = 0; E.ev.push({ k: 'win', p: al[0] });
      return true;
    };
    const startTurn = p => { E.turn = p; E.phase = 'act'; E.A = null; E.passed.clear(); E.round++; arm(TA); E.ev.push({ k: 'turn', p }); };
    const nextTurn = () => {
      if (chk()) return;
      for (let k = 1; k <= n; k++) { const q = (E.turn + k) % n; if (live(q)) { startTurn(q); return; } }
    };
    const doLose = (p, i, cont) => {
      const c = E.hid[p].splice(i, 1)[0];
      E.rev[p].push(c);
      const dead = !E.hid[p].length;
      E.ev.push({ k: 'lose', p, c, dead });
      if (dead) { E.out.push(p); coin(p, -1, E.coins[p]); }
      if (chk()) return;
      cont();
    };
    const lose = (p, cont) => {
      if (!live(p)) { cont(); return; }
      if (E.hid[p].length === 1) { doLose(p, 0, cont); return; }
      E.phase = 'lose'; E.lp = p; E.cont = cont; arm(TL);
    };
    const elig = () => {
      const A = E.A;
      if (!A) return [];
      if (E.phase === 'chal') return alive().filter(q => q !== A.p);
      if (E.phase === 'block') return A.kind === 'aid' ? alive().filter(q => q !== A.p) : live(A.target) ? [A.target] : [];
      if (E.phase === 'bchal') return alive().filter(q => q !== A.blocker);
      return [];
    };
    const resolve = () => {
      const A = E.A, p = A.p, t = A.target;
      E.ev.push({ k: 'resolve', kind: A.kind, p, target: t });
      if (A.kind === 'income') { coin(-1, p, 1); nextTurn(); }
      else if (A.kind === 'aid') { coin(-1, p, 2); nextTurn(); }
      else if (A.kind === 'tax') { coin(-1, p, 3); nextTurn(); }
      else if (A.kind === 'steal') { if (live(t)) coin(t, p, Math.min(2, E.coins[t])); nextTurn(); }
      else if (A.kind === 'exchange') {
        E.xc = [E.deck.pop(), E.deck.pop()];
        E.phase = 'xchg'; arm(TA);
        E.ev.push({ k: 'xchg', p, priv: { [p]: { cards: E.xc.slice() } } });
      } else if (live(t)) lose(t, nextTurn);
      else nextTurn();
    };
    const afterChal = () => {
      const A = E.A;
      if (!live(A.p)) nextTurn();
      else if (CP_BLK[A.kind]) openWin('block');
      else resolve();
    };
    const cancel = () => {
      const A = E.A, d = CP_ACT[A.kind].cost;
      if (d && live(A.p)) coin(-1, A.p, d);
      E.ev.push({ k: 'cancel', p: A.p, kind: A.kind });
      nextTurn();
    };
    const closeWin = () => {
      if (E.phase === 'chal') afterChal();
      else if (E.phase === 'block') resolve();
      else { E.ev.push({ k: 'blocked', p: E.A.blocker, c: E.A.bc }); nextTurn(); }
    };
    const openWin = ph => { E.phase = ph; E.passed.clear(); arm(TW); if (!elig().length) closeWin(); };
    const settle = (who, c, chal, good, bad) => {
      E.ev.push({ k: 'challenge', p: chal, on: who, c });
      const i = E.hid[who].indexOf(c);
      if (i >= 0) {
        E.ev.push({ k: 'reveal', p: who, c, i });
        E.hid[who].splice(i, 1); E.deck.push(c); shuf(E.deck);
        const nc = E.deck.pop(); E.hid[who].splice(i, 0, nc);
        E.ev.push({ k: 'swap', p: who, i, priv: { [who]: { c: nc } } });
        lose(chal, good);
      } else {
        E.ev.push({ k: 'caught', p: who, c });
        lose(who, bad);
      }
    };
    const declare = (p, k, t) => {
      const d = CP_ACT[k];
      if (d.cost) coin(p, -1, d.cost);
      E.A = { p, kind: k, target: t, claim: d.cl, blocker: -1, bc: '' };
      E.ev.push({ k: 'act', p, kind: k, target: t, claim: d.cl, cost: d.cost });
      if (d.cl) openWin('chal');
      else if (CP_BLK[k]) openWin('block');
      else resolve();
    };

    E.who = () => {
      if (E.over) return [];
      if (E.phase === 'act' || E.phase === 'xchg') return [E.turn];
      if (E.phase === 'lose') return [E.lp];
      return elig().filter(q => !E.passed.has(q));
    };
    E.tmo = () => E.dl && !E.over ? Math.max(1, E.dl - now()) : 0;
    E.extend = ms => { if (E.dl) E.dl = Math.max(E.dl, now() + ms); };
    E.timeout = () => {
      if (E.over) return;
      if (E.phase === 'chal' || E.phase === 'block' || E.phase === 'bchal') closeWin();
      else E.act(E.who()[0], E.fallback(E.who()[0]));
    };
    E.takeEv = () => { const e = E.ev; E.ev = []; return e; };
    E.act = (p, a) => {
      if (E.over || !a || !live(p)) return false;
      const ph = E.phase, A = E.A;
      if (ph === 'act') {
        if (p !== E.turn || a.t !== 'act') return false;
        const k = a.k, d = CP_ACT[k];
        if (!d || (E.coins[p] >= 10 && k !== 'coup') || E.coins[p] < d.cost) return false;
        let t = -1;
        if (CP_TG[k]) { t = a.target | 0; if (t === p || t < 0 || t >= n || !live(t)) return false; }
        declare(p, k, t); return true;
      }
      if (ph === 'lose') {
        if (p !== E.lp || a.t !== 'lose') return false;
        const i = a.i | 0;
        if (i < 0 || i >= E.hid[p].length) return false;
        doLose(p, i, E.cont); return true;
      }
      if (ph === 'xchg') {
        if (p !== E.turn || a.t !== 'keep' || !Array.isArray(a.idx)) return false;
        const pool = E.hid[p].concat(E.xc), k = E.hid[p].length, idx = [...new Set(a.idx.map(x => x | 0))].sort((x, y) => x - y);
        if (idx.length !== k || idx.some(i => i < 0 || i >= pool.length)) return false;
        const rest = pool.filter((c, i) => !idx.includes(i));
        E.hid[p] = idx.map(i => pool[i]); E.deck.push(...rest); shuf(E.deck); E.xc = null;
        E.ev.push({ k: 'xdone', p }); nextTurn(); return true;
      }
      if (ph !== 'chal' && ph !== 'block' && ph !== 'bchal') return false;
      if (!elig().includes(p) || E.passed.has(p)) return false;
      if (a.t === 'pass') {
        E.passed.add(p);
        if (elig().every(q => E.passed.has(q))) closeWin();
        return true;
      }
      if (ph === 'block') {
        if (a.t !== 'block' || !CP_BLK[A.kind].includes(a.c)) return false;
        A.blocker = p; A.bc = a.c;
        E.ev.push({ k: 'block', p, c: a.c });
        openWin('bchal'); return true;
      }
      if (a.t !== 'challenge') return false;
      if (ph === 'chal') settle(A.p, A.claim, p, afterChal, cancel);
      else settle(A.blocker, A.bc, p, () => { E.ev.push({ k: 'blocked', p: A.blocker, c: A.bc }); nextTurn(); }, () => { E.ev.push({ k: 'unblock', p: A.blocker }); A.blocker = -1; resolve(); });
      return true;
    };
    E.view = s => ({
      n, turn: E.turn, phase: E.phase, coins: E.coins.slice(), hn: E.hid.map(h => h.length), rev: E.rev.map(r => r.slice()),
      hand: E.hid[s].slice(), deckN: E.deck.length,
      A: E.A ? { p: E.A.p, kind: E.A.kind, target: E.A.target, claim: E.A.claim, blocker: E.A.blocker, bc: E.A.bc } : null,
      wait: E.who(), lp: E.phase === 'lose' ? E.lp : -1, xc: E.phase === 'xchg' && s === E.turn ? E.xc.slice() : null,
      out: E.out.slice(), over: E.over, all: E.over ? E.hid.map(h => h.slice()) : null, round: E.round
    });
    E.fallback = p => {
      if (E.phase === 'act') {
        if (E.coins[p] >= 10) { const o = alive().filter(q => q !== p); return { t: 'act', k: 'coup', target: pick(o) }; }
        return { t: 'act', k: 'income' };
      }
      if (E.phase === 'lose') return { t: 'lose', i: R(E.hid[p].length) };
      if (E.phase === 'xchg') return { t: 'keep', idx: range(0, E.hid[p].length - 1) };
      return { t: 'pass' };
    };
    E.bot = (p, diff) => cpBot(E, p, diff);
    return E;
  }

  function cpBot(E, p, diff) {
    const L = diff === 'Hard' ? 2 : diff === 'Normal' ? 1 : 0;
    const me = E.hid[p], n = E.n, A = E.A, P = E.pers[p], co = E.coins[p];
    const live = q => E.hid[q].length > 0;
    const opp = range(0, n - 1).filter(q => q !== p && live(q));
    const has = c => me.includes(c);
    const seen = c => E.rev.reduce((s, r) => s + r.filter(x => x === c).length, 0) + me.filter(x => x === c).length;
    const unk = () => E.deck.length + opp.reduce((s, q) => s + E.hid[q].length, 0);
    const pHas = (q, c) => {
      const u = 3 - seen(c), N = unk();
      if (u <= 0 || N <= 0) return 0;
      return 1 - Math.pow(1 - u / N, E.hid[q].length);
    };
    const trust = (q, c) => { const h = pHas(q, c), br = [.9, .8, .5][L]; return h / (h + (1 - h) * br || 1); };
    const val = (c, mine) => (CP_VAL[c] || 1) - (mine.filter(x => x === c).length > 1 ? .9 : 0);
    const threat = q => E.coins[q] * .6 + E.hid[q].length * 2 + (E.coins[q] >= 7 ? 3 : 0) + (E.coins[q] >= 10 ? 4 : 0) + Math.random() * (L ? 1 : 12);
    const best = f => { let b = -1, s = -1e9; opp.forEach(q => { const v = f(q); if (v > s) { s = v; b = q; } }); return b; };
    const chal = (who, c, danger) => {
      if (!L) return Math.random() < (danger > 1 ? .4 : .17);
      if (seen(c) >= 3) return true;
      const tr = trust(who, c), myInf = me.length;
      const gain = (1 - tr) * (1 + danger + (E.hid[who].length === 1 ? .9 : 0)), loss = tr * (myInf === 1 ? 2.3 : 1.1);
      const sc = gain - loss;
      const pr = sc > 0 ? Math.min(.95, .25 + sc * .8) : Math.max(0, .05 + sc * .12);
      return Math.random() < pr * P.ch * [.55, 1, .6][L];
    };

    if (E.phase === 'lose') {
      let bi = 0, bv = 1e9;
      me.forEach((c, i) => { const v = val(c, me) + Math.random() * (L ? .35 : 1.6); if (v < bv) { bv = v; bi = i; } });
      return { t: 'lose', i: bi };
    }
    if (E.phase === 'xchg') {
      const pool = me.concat(E.xc), k = me.length;
      const sc = pool.map((c, i) => ({ i, v: val(c, pool) + Math.random() * (L ? .3 : 1.8) })).sort((a, b) => b.v - a.v);
      return { t: 'keep', idx: sc.slice(0, k).map(x => x.i) };
    }
    if (E.phase === 'chal') {
      let d = .25;
      if (A.kind === 'assassinate' && A.target === p) { d = me.length === 1 ? 1.8 : 1.1; if (has('S') && seen(A.claim) < 3 && !(L === 2 && me.length === 1 && trust(A.p, 'A') < .4)) return { t: 'pass' }; }
      else if (A.kind === 'steal' && A.target === p) d = .45;
      else if (A.kind === 'tax' || A.kind === 'exchange') d = .15 + E.coins[A.p] * .03;
      return chal(A.p, A.claim, d) ? { t: 'challenge' } : { t: 'pass' };
    }
    if (E.phase === 'block') {
      if (A.kind === 'aid') {
        if (has('D')) return Math.random() < [.45, .8, .92][L] ? { t: 'block', c: 'D' } : { t: 'pass' };
        return seen('D') < 3 && Math.random() < P.bl * [.03, .08, .12][L] ? { t: 'block', c: 'D' } : { t: 'pass' };
      }
      if (A.kind === 'steal') {
        if (has('C') || has('B')) return Math.random() < [.7, .92, .97][L] ? { t: 'block', c: has('C') && has('B') ? pick(['C', 'B']) : has('C') ? 'C' : 'B' } : { t: 'pass' };
        if (co < 2) return { t: 'pass' };
        const c = seen('C') <= seen('B') ? 'C' : 'B';
        return seen(c) < 3 && Math.random() < P.bl * [.12, .28, .38][L] ? { t: 'block', c } : { t: 'pass' };
      }
      if (has('S')) return { t: 'block', c: 'S' };
      if (seen('S') >= 3) return { t: 'pass' };
      const bp = me.length === 1 ? [.55, .85, .95][L] : P.bl * [.12, .3, .42][L];
      return Math.random() < bp ? { t: 'block', c: 'S' } : { t: 'pass' };
    }
    if (E.phase === 'bchal') {
      let d = .3;
      if (A.p === p) d = A.kind === 'assassinate' ? .9 : A.kind === 'steal' ? .35 : .4;
      else if (A.target === p && A.kind === 'assassinate') d = 0;
      else d = .1;
      return chal(A.blocker, A.bc, d) ? { t: 'challenge' } : { t: 'pass' };
    }

    const coup = () => ({ t: 'act', k: 'coup', target: best(q => threat(q) + (E.hid[q].length === 1 ? 2.5 : 0)) });
    if (co >= 10) return coup();
    if (co >= 7 && Math.random() < [.45, .93, 1][L]) return coup();
    const o = [];
    const bl = P.bl * [1.15, .8, .35][L];
    o.push([.8, { t: 'act', k: 'income' }]);
    const blockers = opp.length;
    o.push([L ? 1.6 - Math.min(1, blockers * (seen('D') < 3 ? .12 : 0)) : 1.8, { t: 'act', k: 'aid' }]);
    o.push([has('D') ? 3.2 : seen('D') >= 3 && L ? 0 : 1.15 * bl, { t: 'act', k: 'tax' }]);
    if (co >= 3) {
      const t = best(q => threat(q) + (E.hid[q].length === 1 ? 2 : 0));
      const w = has('A') ? 3.6 : seen('A') >= 3 ? 0 : 1 * bl * (co >= 5 ? 1.2 : .8);
      o.push([co >= 7 ? w * .5 : w, { t: 'act', k: 'assassinate', target: t }]);
    }
    const rich = opp.filter(q => E.coins[q] >= 2);
    if (rich.length) {
      const t = best(q => E.coins[q] * 1.2 + Math.random());
      o.push([has('C') ? 2.7 : seen('C') >= 3 ? 0 : 1 * bl, { t: 'act', k: 'steal', target: t }]);
    }
    const weak = !has('D') && !has('A') && !has('C');
    o.push([has('B') ? (weak ? 2.2 : 1.1) : weak ? .6 * bl : .3 * bl, { t: 'act', k: 'exchange' }]);
    const tot = o.reduce((s, x) => s + x[0], 0);
    let r = Math.random() * tot;
    for (const x of o) { r -= x[0]; if (r <= 0) return x[1]; }
    return o[0][1];
  }

  const CP_INK = '#24152e';
  const CP_S = `stroke="${CP_INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;
  const CP_SK = '#f4cba2';
  const cpEyes = (y, o) => {
    o = o || {};
    const c = o.c || CP_INK;
    return `<ellipse cx="42.5" cy="${y}" rx="2.2" ry="${o.ry || 2.8}" fill="${c}"/><ellipse cx="57.5" cy="${y}" rx="2.2" ry="${o.ry || 2.8}" fill="${c}"/>`
      + (o.hi === false ? '' : `<circle cx="43.2" cy="${y - 1}" r=".8" fill="#fff"/><circle cx="58.2" cy="${y - 1}" r=".8" fill="#fff"/>`);
  };
  const CP_ART = {
    D: `<path d="M8 100Q10 76 34 70L66 70Q90 76 92 100Z" fill="#6a2fb8" ${CP_S}/>
<path d="M44 66h12v8q-6 4-12 0z" fill="#e9b88c" ${CP_S}/>
<path d="M22 74Q50 94 78 74L72 64Q50 78 28 64Z" fill="#fffaf0" ${CP_S}/>
<g fill="${CP_INK}"><path d="M36 74l1.6 5 1.6-5zM47 78l1.6 5 1.6-5zM58 78l1.6 5 1.6-5zM68 74l1.6 5 1.6-5z"/></g>
<ellipse cx="50" cy="50" rx="17" ry="19" fill="${CP_SK}" ${CP_S}/>
${cpEyes(49)}
<path d="M37 43Q42 40 47 43M53 43Q58 40 63 43" fill="none" stroke="#5b3a1e" stroke-width="2.6" stroke-linecap="round"/>
<path d="M50 52l-2 5h4z" fill="#e0a578"/>
<path d="M36 57Q43 51 50 56Q57 51 64 57Q57 62 50 58Q43 62 36 57Z" fill="#5b3a1e" ${CP_S}/>
<path d="M44 62Q50 78 56 62Q50 66 44 62Z" fill="#5b3a1e" ${CP_S}/>
<path d="M31 36L34 18L42 28L50 14L58 28L66 18L69 36Q50 42 31 36Z" fill="#ffd23f" ${CP_S}/>
<path d="M31 36Q50 42 69 36L69 41Q50 47 31 41Z" fill="#f2a516" ${CP_S}/>
<circle cx="34" cy="17" r="2.6" fill="#e5484d" ${CP_S}/><circle cx="50" cy="13" r="2.8" fill="#3e8ef7" ${CP_S}/><circle cx="66" cy="17" r="2.6" fill="#2fb36d" ${CP_S}/>
<circle cx="50" cy="39" r="2.2" fill="#e5484d" stroke="${CP_INK}" stroke-width="1.4"/>`,
    A: `<path d="M6 100Q8 72 32 66L68 66Q92 72 94 100Z" fill="#2a2c38" ${CP_S}/>
<path d="M24 70Q16 34 50 18Q84 34 76 70Q64 58 50 58Q36 58 24 70Z" fill="#383b4b" ${CP_S}/>
<path d="M30 56Q28 36 50 28Q72 36 70 56Q60 64 50 64Q40 64 30 56Z" fill="#0b0b12" ${CP_S}/>
<path d="M38 46l9 3-9 3z" fill="#ff4a4a"/><path d="M62 46l-9 3 9 3z" fill="#ff4a4a"/>
<path d="M39 47.4l5 1.4-5 1.4z" fill="#fff"/><path d="M61 47.4l-5 1.4 5 1.4z" fill="#fff"/>
<path d="M34 58Q50 74 66 58L66 68Q50 82 34 68Z" fill="#8a1f33" ${CP_S}/>
<path d="M36 64Q50 76 64 64" fill="none" stroke="#c23a52" stroke-width="1.6"/>
<g transform="rotate(28 66 82)"><path d="M63.5 56h5l1.6 28h-8.2z" fill="#e8eef5" ${CP_S}/><path d="M66 58v24" stroke="#9fb0c3" stroke-width="1.6"/><rect x="58" y="83" width="16" height="4.4" rx="2" fill="#ffd23f" ${CP_S}/><rect x="64" y="87" width="4.4" height="10" rx="1.6" fill="#8a1f33" ${CP_S}/><circle cx="66.2" cy="99" r="2.6" fill="#ffd23f" ${CP_S}/></g>`,
    C: `<path d="M8 100Q10 74 32 68L68 68Q90 74 92 100Z" fill="#c62f3d" ${CP_S}/>
<path d="M32 68L44 100M68 68L56 100" fill="none" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>
<circle cx="34" cy="86" r="2" fill="#ffd23f"/><circle cx="66" cy="86" r="2" fill="#ffd23f"/><circle cx="37" cy="94" r="2" fill="#ffd23f"/><circle cx="63" cy="94" r="2" fill="#ffd23f"/>
<path d="M40 68L50 84L60 68Z" fill="#fffaf0" ${CP_S}/>
<path d="M44 64h12v6q-6 4-12 0z" fill="#e9b88c" ${CP_S}/>
<ellipse cx="50" cy="52" rx="17" ry="19" fill="${CP_SK}" ${CP_S}/>
<path d="M33 52Q34 72 50 72Q66 72 67 52Q62 62 50 62Q38 62 33 52Z" fill="#4a2f1a" ${CP_S}/>
<path d="M42 62Q50 58 58 62Q50 66 42 62Z" fill="#fffaf0" opacity=".0"/>
<path d="M36 44Q42 41 47 44" fill="none" stroke="#4a2f1a" stroke-width="2.6" stroke-linecap="round"/>
<ellipse cx="42.5" cy="50" rx="2.2" ry="2.8" fill="${CP_INK}"/><circle cx="43.2" cy="49" r=".8" fill="#fff"/>
<path d="M32 40Q50 48 68 38" fill="none" stroke="#111" stroke-width="1.8"/>
<ellipse cx="57.5" cy="50" rx="5.2" ry="4.6" fill="#15151d" ${CP_S}/>
<path d="M45 57l-1.6 5.4M56 57l1.6 5.4" stroke="#4a2f1a" stroke-width="1.2" opacity="0"/>
<path d="M47 58Q50 60 53 58" fill="none" stroke="#a3573c" stroke-width="1.8" stroke-linecap="round"/>
<path d="M17 42L50 15L83 42Q50 32 17 42Z" fill="#1d2a52" ${CP_S}/>
<path d="M17 42Q50 32 83 42" fill="none" stroke="#ffd23f" stroke-width="3"/>
<path d="M60 22Q78 4 86 18Q76 16 68 30Z" fill="#fffaf0" ${CP_S}/>
<circle cx="50" cy="26" r="3" fill="#ffd23f" ${CP_S}/>`,
    B: `<path d="M8 100Q10 76 32 70L68 70Q90 76 92 100Z" fill="#169c62" ${CP_S}/>
<path d="M20 76Q34 66 38 72Q44 64 50 72Q56 64 62 72Q66 66 80 76Q66 88 50 86Q34 88 20 76Z" fill="#fffaf0" ${CP_S}/>
<path d="M44 66h12v6q-6 4-12 0z" fill="#e9b88c" ${CP_S}/>
<ellipse cx="50" cy="50" rx="16" ry="18" fill="${CP_SK}" ${CP_S}/>
<path d="M33 46Q30 54 34 60M67 46Q70 54 66 60" fill="none" stroke="#9aa3ad" stroke-width="3.4" stroke-linecap="round"/>
${cpEyes(48, { ry: 2.3 })}
<circle cx="42.5" cy="48" r="6.4" fill="#cfe9ff" fill-opacity=".45" stroke="${CP_INK}" stroke-width="1.8"/><circle cx="57.5" cy="48" r="6.4" fill="#cfe9ff" fill-opacity=".45" stroke="${CP_INK}" stroke-width="1.8"/><path d="M48.9 48h2.2" stroke="${CP_INK}" stroke-width="1.8"/>
<path d="M37 40Q42 37 47 40M53 40Q58 37 63 40" fill="none" stroke="#7d848e" stroke-width="2.4" stroke-linecap="round"/>
<path d="M44 58Q50 63 56 58" fill="none" stroke="#a3573c" stroke-width="2" stroke-linecap="round"/>
<path d="M30 34h40l-3 -16h-34z" fill="#12804e" ${CP_S}/>
<ellipse cx="50" cy="35" rx="26" ry="4.4" fill="#0f6a41" ${CP_S}/>
<rect x="33" y="27" width="34" height="5" fill="#ffd23f" stroke="${CP_INK}" stroke-width="1.4"/>
<path d="M60 20Q82 4 88 22Q78 14 68 24Z" fill="#fffaf0" ${CP_S}/>
<g transform="rotate(-14 74 88)"><rect x="56" y="80" width="38" height="13" rx="6.5" fill="#f7e8b8" ${CP_S}/><ellipse cx="94" cy="86.5" rx="3.4" ry="6.5" fill="#e9d295" ${CP_S}/><path d="M64 84h22M64 88h16" stroke="#b79a52" stroke-width="1.4" stroke-linecap="round"/><path d="M74 80v13" stroke="#c62f3d" stroke-width="3.6"/><circle cx="74" cy="86.5" r="3.6" fill="#e5484d" ${CP_S}/></g>`,
    S: `<path d="M8 100Q10 76 30 72L70 72Q90 76 92 100Z" fill="#c8213f" ${CP_S}/>
<path d="M14 76Q50 28 86 76Q70 62 50 62Q30 62 14 76Z" fill="#fff4f8" ${CP_S}/>
<path d="M18 74Q50 46 82 74" fill="none" stroke="#e7b5c5" stroke-width="1.6"/>
<path d="M44 66h12v8q-6 4-12 0z" fill="#e9b88c" ${CP_S}/>
<ellipse cx="50" cy="50" rx="16" ry="18.5" fill="${CP_SK}" ${CP_S}/>
<path d="M32 50Q28 24 50 22Q72 24 68 50Q64 36 50 34Q36 36 32 50Z" fill="#3a1c2b" ${CP_S}/>
<ellipse cx="50" cy="24" rx="12" ry="7" fill="#3a1c2b" ${CP_S}/>
<circle cx="31" cy="46" r="4.4" fill="#3a1c2b" ${CP_S}/><circle cx="69" cy="46" r="4.4" fill="#3a1c2b" ${CP_S}/>
${cpEyes(49, { ry: 2.4 })}
<path d="M39 47Q42.5 44.5 46 47M54 47Q57.5 44.5 61 47" fill="none" stroke="${CP_INK}" stroke-width="1.6" stroke-linecap="round"/>
<ellipse cx="38" cy="55" rx="3.2" ry="2" fill="#ff8aa3" opacity=".6"/><ellipse cx="62" cy="55" rx="3.2" ry="2" fill="#ff8aa3" opacity=".6"/>
<path d="M44 58Q50 64 56 58Q50 60.4 44 58Z" fill="#d6203c" ${CP_S}/>
<circle cx="56" cy="53" r=".9" fill="${CP_INK}"/>
<path d="M40 30L44 20L50 27L56 20L60 30Z" fill="#ffd23f" ${CP_S}/><circle cx="50" cy="26" r="2.2" fill="#3e8ef7" stroke="${CP_INK}" stroke-width="1.2"/>
<g fill="#fffaf0" stroke="${CP_INK}" stroke-width="1.2"><circle cx="36" cy="76" r="2.2"/><circle cx="42" cy="79" r="2.2"/><circle cx="50" cy="80" r="2.2"/><circle cx="58" cy="79" r="2.2"/><circle cx="64" cy="76" r="2.2"/></g>
<g><path d="M62 98L55 64Q76 52 98 70Z" fill="#ffd6e0" ${CP_S}/><path d="M62 98L66 62M62 98L77 59M62 98L88 62" stroke="#e08aa0" stroke-width="1.4" fill="none"/><path d="M55 64Q76 52 98 70" fill="none" stroke="#c8213f" stroke-width="3"/></g>`
  };
  const CP_CL = {
    D: ['#8c4ee0', '#4a1f94'], A: ['#585c74', '#1a1b26'], C: ['#3b8cf0', '#1b4aa0'], B: ['#2fc27f', '#127a49'], S: ['#f0566e', '#a3142f']
  };
  const CP_DESC = {
    D: 'Tax: take 3 coins. Blocks Foreign Aid.',
    A: 'Assassinate: pay 3 coins, target loses an influence.',
    C: 'Steal: take 2 coins from a player. Blocks stealing.',
    B: 'Exchange: draw 2 cards, keep what you like. Blocks stealing.',
    S: 'Blocks assassination.'
  };
  const CP_SHORT = { D: 'Tax / blocks aid', A: 'Assassinate', C: 'Steal / blocks', B: 'Exchange / blocks', S: 'Blocks assassins' };
  const CP_BACK = `<svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice"><rect width="100" height="140" fill="#1c2352"/><g fill="none" stroke="#3a4690" stroke-width="1.4"><path d="M0 20L120 140M0 50L90 140M0 80L60 140M0 110L30 140M20 0L120 100M50 0L120 70M80 0L120 40"/><path d="M100 20L-20 140M100 50L10 140M100 80L40 140M100 110L70 140M80 0L-20 100M50 0L-20 70M20 0L-20 40"/></g><circle cx="50" cy="70" r="27" fill="#2b3478" stroke="#ffd23f" stroke-width="3"/><circle cx="50" cy="70" r="21" fill="none" stroke="#ffd23f" stroke-width="1.2" stroke-dasharray="2 3"/><path d="M34 80L31 58L42 67L50 52L58 67L69 58L66 80Z" fill="#ffd23f" stroke="#24152e" stroke-width="2" stroke-linejoin="round"/><circle cx="31" cy="57" r="3" fill="#ffd23f" stroke="#24152e" stroke-width="1.4"/><circle cx="50" cy="51" r="3.2" fill="#ffd23f" stroke="#24152e" stroke-width="1.4"/><circle cx="69" cy="57" r="3" fill="#ffd23f" stroke="#24152e" stroke-width="1.4"/><rect x="34" y="80" width="32" height="5" rx="1.6" fill="#f2a516" stroke="#24152e" stroke-width="1.6"/></svg>`;
  const cpCardHTML = (c, o) => `<div class="cpc ${c ? 'k' + c : 'bk'}${o ? ' ' + o : ''}">${c ? `<div class="cpf" style="--c1:${CP_CL[c][0]};--c2:${CP_CL[c][1]}"><b>${CP_N[c]}</b><svg viewBox="0 0 100 100" aria-hidden="true">${CP_ART[c]}</svg><i>${CP_SHORT[c]}</i></div>` : `<div class="cpf">${CP_BACK}</div>`}</div>`;
  const cpDot = c => `<span class="cpd" style="--c1:${CP_CL[c][0]};--c2:${CP_CL[c][1]}"></span>`;
  const cpCoin = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#f2b21a" stroke="#7a4d00" stroke-width="1.6"/><circle cx="12" cy="12" r="7.4" fill="#ffd95a" stroke="#c98a0a" stroke-width="1.2"/><path d="M7.6 14.4L7 9.4l2.7 2.2L12 8.6l2.3 3L17 9.4l-.6 5z" fill="#c98a0a"/><path d="M8 7.4a6.6 6.6 0 0 1 4-1.5" fill="none" stroke="#fff7cf" stroke-width="1.4" stroke-linecap="round"/></svg>`;

  const CP_CSS = css(`
.gm-coup{--tbg:#22102c;--a1:#d9363e;--a2:#ffd23f;--b1:#2f7de0}
.gm-coup .tb{background:radial-gradient(ellipse at 50% 34%,#4b2250,#1b0c26 74%);border:3px solid #0d0616}
.gm-coup .tb-pane.solid,.gm-coup .tb-pane.clear{background:transparent}
.gm-coup .cpc{position:relative;width:100%;aspect-ratio:5/7;container-type:inline-size;border-radius:8%/5.8%;background:#fff4d6;box-shadow:0 .4u 0 rgba(0,0,0,.32),0 .8u 1.6u rgba(0,0,0,.3);flex:none}
.gm-coup .cpf{position:absolute;inset:3.6%;border-radius:6%/4.4%;background:linear-gradient(165deg,var(--c1),var(--c2));overflow:hidden;display:flex;flex-direction:column;border:max(1px,1.5cqw) solid #24152e}
.gm-coup .cpf svg{flex:1;min-height:0;width:100%;display:block}
.gm-coup .cpf b{flex:none;display:block;text-align:center;font:900 max(9px,10.6cqw)/1.1 var(--sans);letter-spacing:0;text-transform:uppercase;color:#fff;-webkit-text-stroke:max(1px,2.4cqw) #24152e;paint-order:stroke fill;padding:6% 2% 1%}
.gm-coup .cpc.kA .cpf b,.gm-coup .cpc.kS .cpf b{font-size:max(8px,9.4cqw)}
.gm-coup .cpc.kB .cpf b{font-size:max(7px,8.6cqw);padding-top:8%}
.gm-coup .cpf i{flex:none;display:block;text-align:center;font:800 max(8.5px,8.6cqw)/1.15 var(--sans);font-style:normal;color:#fff;background:rgba(20,8,30,.42);padding:3.5% 3%;min-height:2.2em}
.gm-coup .cpc.bk .cpf{border-color:#ffd23f;background:#1c2352}
.gm-coup .cpc.mini b,.gm-coup .cpc.mini i{display:none}
.gm-coup .cpc.mini .cpf{border-width:max(1px,2.4cqw)}
.gm-coup .cpc.mid i{display:none}
.gm-coup .cpc.lost{filter:grayscale(.6) brightness(.72)}
.gm-coup .cpc.lost::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent 47%,rgba(217,54,62,.95) 48.5%,rgba(217,54,62,.95) 51.5%,transparent 53%);border-radius:inherit;pointer-events:none}
.gm-coup .tb-fly .cpc{width:100%;height:100%;aspect-ratio:auto}
.gm-coup .cpd{display:inline-block;width:1.2u;height:1.2u;min-width:9px;min-height:9px;border-radius:50%;background:linear-gradient(135deg,var(--c1),var(--c2));border:2px solid #fff;flex:none}
.gm-coup kbd{font:800 1.05t var(--sans);background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.5);border-radius:.6u;padding:0 .5u;margin-left:.6u}
.gm-coup .cp-ui{position:absolute;inset:0;display:flex;flex-direction:column;padding:.8u 1.4u 1u}
.gm-coup .cp-bar{align-self:center;flex:none;display:flex;align-items:center;height:3.4u;padding:0 2.2u;border-radius:2u;background:rgba(0,0,0,.42);font:900 1.5t var(--sans);white-space:nowrap;margin-bottom:.8u;max-width:62u;overflow:hidden;text-overflow:ellipsis}
.gm-coup .cp-bar.me{background:#ffd23f;color:#2a1e00}
.gm-coup .cp-bar.alert{background:#d9363e}
.gm-coup .cp-opps{display:flex;justify-content:center;gap:1u;flex:none}
.gm-coup .cp-op{position:relative;width:16.6u;height:12.6u;padding:.6u .8u;border-radius:1.3u;background:rgba(0,0,0,.3);border:2px solid transparent;flex:none;display:flex;flex-direction:column;justify-content:space-between;transition:background .2s,border-color .2s}
.gm-coup .cp-opps.n1 .cp-op{width:28u}
.gm-coup .cp-opps.n2 .cp-op{width:22u}
.gm-coup .cp-op.turn{border-color:#ffd23f;background:rgba(255,210,63,.13);box-shadow:0 0 1.5u rgba(255,210,63,.35)}
.gm-coup .cp-op.wait:not(.turn){border-color:rgba(125,255,176,.55);background:rgba(125,255,176,.1)}
.gm-coup .cp-op.out{opacity:.46;filter:grayscale(.8)}
.gm-coup .cp-op.tgt{cursor:pointer;border-color:#ffd23f;animation:cpglow .8s ease-in-out infinite alternate}
@keyframes cpglow{from{box-shadow:0 0 .5u rgba(255,210,63,.3)}to{box-shadow:0 0 2.2u rgba(255,210,63,.95)}}
.gm-coup .cp-op kbd{position:absolute;top:-.8u;right:-.6u;margin:0}
.gm-coup .cp-on{display:flex;align-items:center;gap:.5u;font:800 1.3t var(--sans);min-width:0}
.gm-coup .cp-on .av{width:2.4u;height:2.4u;min-width:16px;min-height:16px;font-size:1.1t}
.gm-coup .cp-on b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-coup .cp-or{display:flex;align-items:flex-end;justify-content:space-between;gap:.6u}
.gm-coup .cp-sl{display:flex;gap:.6u}
.gm-coup .cp-sl>div{width:4.5u}
.gm-coup .cp-co{display:flex;align-items:center;gap:.4u;font:900 2t var(--sans);text-shadow:0 2px 3px rgba(0,0,0,.5)}
.gm-coup .cp-co svg,.gm-coup .cp-cn svg,.gm-coup .cp-bank svg{width:2.4u;height:2.4u;min-width:14px;min-height:14px;display:block;flex:none}
.gm-coup .cp-mid{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:1.6u;padding:.4u 0}
.gm-coup .cp-side{display:flex;flex-direction:column;align-items:center;gap:.7u;width:10u;flex:none}
.gm-coup .cp-deck{position:relative;width:7.4u;flex:none}
.gm-coup .cp-deck .cpc{position:absolute;left:0;top:0}
.gm-coup .cp-deck .cpc:nth-child(1){transform:translate(.5u,.5u)}
.gm-coup .cp-deck .cpc:nth-child(2){transform:translate(.25u,.25u)}
.gm-coup .cp-deck .cpc:nth-child(3){position:relative}
.gm-coup .cp-deck .cnt{position:absolute;right:-1u;top:-.8u;min-width:2.1u;padding:.1u .5u;border-radius:1u;background:#1a1330;border:2px solid #fff;color:#fff;font:900 1.2t var(--sans);text-align:center;z-index:3}
.gm-coup .cp-lb{font:800 1t var(--sans);letter-spacing:.7px;text-transform:uppercase;color:rgba(255,255,255,.6);text-align:center;margin-top:.3u}
.gm-coup .cp-bank{display:flex;align-items:center;justify-content:center;gap:.3u;margin-top:.6u}
.gm-coup .cp-co>span,.gm-coup .cp-cn>span{display:block;line-height:0}
.gm-coup .tb-fly svg{width:100%;height:100%;display:block}
.gm-coup .cp-bank svg{margin-left:-.9u}
.gm-coup .cp-bank svg:first-child{margin-left:0}
.gm-coup .cp-stage{flex:1;min-width:0;max-width:50u;align-self:stretch;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.7u;padding:1u 1.4u;border-radius:1.8u;background:rgba(0,0,0,.3);border:2px solid rgba(255,210,63,.28);text-align:center}
.gm-coup .cp-stage>.cp-ht{text-align:center}
.gm-coup .cp-hd{display:flex;align-items:center;justify-content:center;gap:1.2u}
.gm-coup .cp-hd .cpc{width:6.4u}
.gm-coup .cp-ht{font:900 1.85t/1.2 var(--sans);text-shadow:0 2px 4px rgba(0,0,0,.6);text-align:left;min-width:0}
.gm-coup .cp-ht small{display:block;font:700 1.2t/1.3 var(--sans);color:rgba(255,255,255,.75);margin-top:.3u}
.gm-coup .cp-ht b{color:#ffd23f}
.gm-coup .cp-ht b.bad{color:#ff7b7b}
.gm-coup .cp-ht b.good{color:#7dffb0}
.gm-coup .cp-pr{display:flex;flex-wrap:wrap;justify-content:center;gap:.8u}
.gm-coup .cp-b{position:relative;min-height:4.6u;min-width:12u;padding:.4u 1.6u;border-radius:1.4u;border:0;color:#fff;font:900 1.6t/1.1 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.28);box-shadow:inset 0 -4px 0 rgba(0,0,0,.24),0 4px 10px rgba(0,0,0,.35);background:#3b6fd6;display:inline-flex;align-items:center;justify-content:center;gap:.6u}
.gm-coup .cp-b:active{transform:translateY(2px)}
.gm-coup .cp-b.ch{background:#d9363e}
.gm-coup .cp-b.ok{background:#2f9e5e}
.gm-coup .cp-b.bl{background:linear-gradient(135deg,var(--c1),var(--c2))}
.gm-coup .cp-b.cn{background:#6b5a7e;font-size:1.3t;min-height:3.8u}
.gm-coup .cp-b:disabled{opacity:.45}
.gm-coup .cp-tm{width:26u;height:.7u;border-radius:1u;background:rgba(255,255,255,.18);overflow:hidden}
.gm-coup .cp-tm i{display:block;height:100%;background:#ff6a58;animation:cptm linear forwards}
@keyframes cptm{from{width:100%}to{width:0}}
.gm-coup .cp-wt{display:flex;gap:.6u;justify-content:center;align-items:center;font:700 1.15t var(--sans);color:rgba(255,255,255,.75)}
.gm-coup .cp-wt .av{width:2.2u;height:2.2u;min-width:15px;min-height:15px;font-size:1t;opacity:.55}
.gm-coup .cp-wt .av.p{opacity:1;box-shadow:0 0 0 2px #7dffb0}
.gm-coup .cp-logc{width:25u;flex:none;align-self:stretch;display:flex;flex-direction:column;justify-content:flex-end;gap:.5u;min-width:0}
.gm-coup .cp-log{display:flex;flex-direction:column;justify-content:flex-end;gap:.3u;min-height:0;overflow:hidden;flex:1}
.gm-coup .cp-log p{margin:0;font:700 1.15t/1.25 var(--sans);color:rgba(255,255,255,.66);text-align:left}
.gm-coup .cp-log p:last-child{color:#fff}
.gm-coup .cp-log p b{color:#ffd23f}
.gm-coup .cp-rv{display:flex;gap:.6u;justify-content:flex-start;align-items:center;flex-wrap:wrap;min-height:2.6u}
.gm-coup .cp-rv>span{display:inline-flex;align-items:center;gap:.3u;font:900 1.1t var(--sans);background:rgba(0,0,0,.35);border-radius:1u;padding:.2u .6u .2u .4u}
.gm-coup .cp-rv em{font:800 1t var(--sans);font-style:normal;color:rgba(255,255,255,.55);margin-right:.3u}
.gm-coup .cp-me{flex:none;display:flex;align-items:flex-end;gap:1.6u;height:22.6u;padding-bottom:.2u}
.gm-coup .cp-hand{display:flex;gap:1.2u;flex:none}
.gm-coup .cp-mc{position:relative;width:13.4u;flex:none;transition:transform .15s}
.gm-coup .cp-mc.pick{cursor:pointer;animation:cpglow .8s ease-in-out infinite alternate;border-radius:1.2u}
.gm-coup .cp-mc.cur .cpc{outline:.45u solid #ffd23f;outline-offset:.2u}
.gm-coup .cp-mi{flex:none;display:flex;flex-direction:column;gap:.7u;width:11u;align-self:flex-end;padding-bottom:.4u}
.gm-coup .cp-mn{display:flex;align-items:center;gap:.5u;font:800 1.35t var(--sans);min-width:0}
.gm-coup .cp-mn b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.gm-coup .cp-cn{display:flex;align-items:center;gap:.6u;font:900 3.6t var(--sans);text-shadow:0 2px 4px rgba(0,0,0,.5)}
.gm-coup .cp-cn svg{width:4u;height:4u}
.gm-coup .cp-must{font:900 1.15t/1.2 var(--sans);color:#ffd23f}
.gm-coup .cp-acts{flex:1;min-width:0;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:1fr;gap:.7u;align-self:stretch;padding:.2u 0}
.gm-coup .cp-a{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:.2u;padding:.4u .9u .4u 1.5u;border-radius:1.3u;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.09);color:#fff;text-align:left;min-width:0;overflow:hidden}
.gm-coup .cp-a::before{content:"";position:absolute;left:0;top:0;bottom:0;width:.6u;background:linear-gradient(var(--c1,#aab),var(--c2,#667))}
.gm-coup .cp-a b{font:900 1.45t/1.1 var(--sans);white-space:nowrap}
.gm-coup .cp-a small{font:700 1.05t/1.2 var(--sans);color:rgba(255,255,255,.72)}
.gm-coup .cp-a kbd{position:absolute;top:.3u;right:.4u;margin:0}
.gm-coup .cp-a.on{background:linear-gradient(135deg,rgba(255,210,63,.32),rgba(255,210,63,.1));border-color:#ffd23f}
.gm-coup .cp-a:disabled{opacity:.38}
.gm-coup .cp-a.must{border-color:#ffd23f;animation:cpglow .8s ease-in-out infinite alternate}
.gm-coup .cp-a.help{align-items:center;background:rgba(255,255,255,.04);font:900 2t var(--sans)}
.gm-coup .cp-a.help::before{display:none}
.gm-coup .cp-ovl{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,4,18,.7);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);padding:1.5u}
.gm-coup .cp-dlg{width:100%;max-width:60u;text-align:center;background:linear-gradient(#2e1a46,#170c28);border:3px solid rgba(255,255,255,.16);border-radius:2.4u;padding:1.6u 2u 1.6u;box-shadow:0 18px 40px rgba(0,0,0,.5);animation:tbin .3s cubic-bezier(.2,1.4,.4,1);max-height:100%;overflow:auto}
.gm-coup .cp-dlg h3{margin:.2u 0 .6u;font:900 2.4t var(--sans)}
.gm-coup .cp-dlg p{margin:.4u 0;font:700 1.35t/1.35 var(--sans);color:rgba(255,255,255,.85)}
.gm-coup .cp-dlg .tb-kick{font:900 1.2t var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:#ffd23f!important;margin:0!important}
.gm-coup .cp-cs{display:flex;justify-content:center;gap:1.6u;margin:1u 0;flex-wrap:wrap}
.gm-coup .cp-cs .cp-pk{position:relative;width:14u;cursor:pointer;border-radius:1.2u;transition:transform .12s}
.gm-coup .cp-cs .cp-pk:hover,.gm-coup .cp-cs .cp-pk.cur{transform:translateY(-.8u) scale(1.04)}
.gm-coup .cp-cs .cp-pk.keep .cpc{outline:.5u solid #7dffb0;outline-offset:.25u}
.gm-coup .cp-cs .cp-pk.cur .cpc{box-shadow:0 0 2u rgba(255,210,63,.9),0 .4u 0 rgba(0,0,0,.3)}
.gm-coup .cp-cs .cp-pk kbd{position:absolute;top:-1u;left:-.8u;margin:0;z-index:2;font-size:1.4t;padding:.1u .8u;background:#ffd23f;color:#2a1e00;border-color:#fff}
.gm-coup .cp-cs .cp-pk em{position:absolute;right:-.8u;top:-.8u;width:3u;height:3u;border-radius:50%;background:#2f9e5e;border:2px solid #fff;display:none;place-items:center;font:900 1.6t var(--sans);font-style:normal;z-index:2}
.gm-coup .cp-cs .cp-pk.keep em{display:grid}
.gm-coup .cp-ref{display:grid;grid-template-columns:repeat(2,1fr);gap:1u 1.6u;text-align:left;margin:.8u 0}
.gm-coup .cp-ref>div{display:flex;gap:1u;align-items:center}
.gm-coup .cp-ref .cpc{width:6.4u}
.gm-coup .cp-ref p{margin:0;font:700 1.15t/1.3 var(--sans)}
.gm-coup .cp-ref p b{display:block;font:900 1.35t var(--sans);color:#ffd23f}
.gm-coup .cp-fx{position:absolute;inset:0;pointer-events:none;z-index:30;overflow:hidden}
.gm-coup .cp-fx.dim::before{content:"";position:absolute;inset:0;background:rgba(6,2,12,.5)}
.gm-coup .cp-anchor{position:absolute;left:50%;top:44%;width:12u;height:16.8u;transform:translate(-50%,-50%)}
.gm-coup .cp-big{position:absolute;z-index:3;animation:cpbig .45s cubic-bezier(.2,1.3,.4,1) both}
@keyframes cpbig{from{transform:scale(.4) rotate(-10deg);opacity:0}to{transform:none;opacity:1}}
.gm-coup .cp-big.flip{animation:cpflip .6s ease-out both}
@keyframes cpflip{0%{transform:rotateY(180deg) scale(.7);opacity:.2}60%{transform:rotateY(0) scale(1.12);opacity:1}100%{transform:none;opacity:1}}
.gm-coup .cp-big.out{animation:cpout .5s ease-in both}
@keyframes cpout{to{transform:scale(.3) translateY(8u);opacity:0}}
.gm-coup .cp-big.shatter{animation:cpshat .7s ease-in both}
@keyframes cpshat{0%{transform:none}25%{transform:rotate(-4deg) scale(1.06)}60%{transform:rotate(5deg) scale(1.02);filter:grayscale(.9) brightness(.6)}100%{transform:translateY(5u) rotate(14deg) scale(.7);opacity:0;filter:grayscale(1) brightness(.4)}}
.gm-coup .cp-cap{position:absolute;left:50%;top:calc(44% + 11u);transform:translateX(-50%);white-space:nowrap;padding:.5u 2u;border-radius:2u;background:rgba(0,0,0,.72);font:900 1.7t var(--sans);animation:cpcap .35s ease both;z-index:4}
@keyframes cpcap{from{transform:translateX(-50%) scale(.7);opacity:0}to{transform:translateX(-50%);opacity:1}}
.gm-coup .cp-ban{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-3deg);padding:.8u 3.4u;border-radius:1.6u;background:linear-gradient(135deg,var(--c1,#d9363e),var(--c2,#8a1020));border:.4u solid #fff;color:#fff;font:900 4.2t/1 var(--sans);letter-spacing:.04em;text-transform:uppercase;text-shadow:0 .3u 0 rgba(0,0,0,.35);white-space:nowrap;box-shadow:0 1.2u 3u rgba(0,0,0,.5);animation:cpban 1.1s cubic-bezier(.2,1.4,.4,1) both;text-align:center;z-index:5}
.gm-coup .cp-ban small{display:block;font:800 1.6t var(--sans);letter-spacing:0;text-transform:none;margin-top:.5u}
@keyframes cpban{0%{transform:translate(-50%,-50%) scale(.3) rotate(-14deg);opacity:0}18%{transform:translate(-50%,-50%) scale(1.14) rotate(-3deg);opacity:1}30%{transform:translate(-50%,-50%) scale(1) rotate(-3deg)}85%{opacity:1}100%{transform:translate(-50%,-62%) scale(1) rotate(-3deg);opacity:0}}
.gm-coup .cp-flash{position:absolute;inset:0;background:radial-gradient(circle at 50% 44%,rgba(255,80,60,.75),rgba(255,40,40,0) 70%);animation:cpfl .6s ease-out both}
@keyframes cpfl{from{opacity:1}to{opacity:0}}
.gm-coup .cp-stamp{position:absolute;transform:translate(-50%,-50%) rotate(-12deg);font:900 3.4t var(--sans);color:#ff5252;border:.35u solid #ff5252;border-radius:1u;padding:0 1u;background:rgba(0,0,0,.55);letter-spacing:.06em;animation:cpban .9s ease both;z-index:5}
.gm-coup .cp-dag{position:absolute;width:5u;height:14u;z-index:6}
.gm-coup .cp-fly{position:absolute;z-index:6;width:3u;height:3u}
.gm-coup .cp-logo{display:flex;flex-direction:column;align-items:center;margin:.2u 0 .8u}
.gm-coup .cp-logo svg{width:16u;height:11u;min-width:90px;min-height:62px;animation:cplg 1.8s ease-in-out infinite alternate}
.gm-coup .cp-logo b{font:900 6t/1 var(--sans);color:#ffd23f;letter-spacing:.2em;-webkit-text-stroke:.5u #24152e;paint-order:stroke fill;text-shadow:0 .5u 0 rgba(0,0,0,.35);padding-left:.2em}
@keyframes cplg{from{transform:translateY(0) rotate(-3deg)}to{transform:translateY(-.8u) rotate(3deg)}}
@media (prefers-reduced-motion:reduce){.gm-coup .cp-op.tgt,.gm-coup .cp-mc.pick,.gm-coup .cp-a.must{animation:none}}
.gm-coup .tb.port .cp-logo svg{width:38u;height:26u}
.gm-coup .tb.port .cp-logo b{font-size:14t}
.gm-coup .tb.port .cp-ui{padding:1.5u 2u 1.5u}
.gm-coup .tb.port .cp-bar{height:8u;padding:0 4u;font-size:3.6t;margin-bottom:1u;max-width:70u}
.gm-coup .tb.port .cp-opps{flex-wrap:wrap;gap:1.2u;align-content:flex-start}
.gm-coup .tb.port .cp-op{width:31.4u;height:18.4u;padding:1.1u 1.4u;border-radius:2.4u}
.gm-coup .tb.port .cp-opps.n1 .cp-op{width:48u}
.gm-coup .tb.port .cp-opps.n2 .cp-op{width:48u}
.gm-coup .tb.port .cp-on{gap:1u;font-size:3.5t}
.gm-coup .tb.port .cp-on .av{width:5.4u;height:5.4u;font-size:2.8t}
.gm-coup .tb.port .cp-sl>div{width:8.4u}
.gm-coup .tb.port .cp-sl{gap:1.2u}
.gm-coup .tb.port .cp-co{font-size:4.6t;gap:.8u}
.gm-coup .tb.port .cp-co svg,.gm-coup .tb.port .cp-bank svg{width:5.2u;height:5.2u}
.gm-coup .tb.port .cp-op kbd{font-size:3t;top:-1.6u;right:-1u;padding:0 1.2u;border-radius:1.2u}
.gm-coup .tb.port .cp-mid{flex-direction:column;gap:1.2u;padding:1.2u 0;align-items:stretch;justify-content:flex-start}
.gm-coup .tb.port .cp-stage{flex:1;max-width:none;align-self:stretch;padding:2u 2.4u;gap:1.6u;border-radius:3.2u;position:relative}
.gm-coup .tb.port .cp-hd{gap:2.4u}
.gm-coup .tb.port .cp-hd .cpc{width:13u}
.gm-coup .tb.port .cp-ht{font-size:4.2t}
.gm-coup .tb.port .cp-ht small{font-size:3.2t}
.gm-coup .tb.port .cp-pr{gap:1.6u;width:100%}
.gm-coup .tb.port .cp-b{min-height:11u;min-width:26u;font-size:4t;border-radius:3u;padding:.8u 3u;flex:1 1 auto}
.gm-coup .tb.port .cp-b.cn{font-size:3.4t;min-height:9u;flex:none}
.gm-coup .tb.port .cp-tm{width:60u;height:1.4u}
.gm-coup .tb.port .cp-wt{font-size:3.2t;gap:1.2u}
.gm-coup .tb.port .cp-wt .av{width:5u;height:5u;font-size:2.6t}
.gm-coup .tb.port .cp-side{flex-direction:row;width:auto;gap:4u;justify-content:flex-end;align-items:center;padding-right:2u}
.gm-coup .tb.port .cp-deck{width:6.4u}
.gm-coup .tb.port .cp-lb{display:none}
.gm-coup .tb.port .cp-logc{width:auto;align-self:stretch;flex:none}
.gm-coup .tb.port .cp-log{max-height:12u}
.gm-coup .tb.port .cp-log p{font-size:3.1t}
.gm-coup .tb.port .cp-rv{display:none}
.gm-coup .tb.port .cp-me{height:auto;flex-wrap:wrap;gap:1.6u;align-items:flex-end;justify-content:center}
.gm-coup .tb.port .cp-hand{gap:2.4u}
.gm-coup .tb.port .cp-mc{width:21u}
.gm-coup .tb.port .cp-mi{width:auto;flex:1;min-width:30u;gap:1.4u;padding-bottom:.6u}
.gm-coup .tb.port .cp-mn{font-size:3.6t;gap:1u}
.gm-coup .tb.port .cp-cn{font-size:8t;gap:1.4u}
.gm-coup .tb.port .cp-cn svg{width:8u;height:8u}
.gm-coup .tb.port .cp-must{font-size:3.2t}
.gm-coup .tb.port .cp-acts{flex:none;width:100%;grid-template-columns:repeat(2,1fr);grid-auto-rows:11.6u;gap:1.4u}
.gm-coup .tb.port .cp-a{padding:.6u 2u .6u 3u;border-radius:2.6u;gap:.4u}
.gm-coup .tb.port .cp-a::before{width:1.4u}
.gm-coup .tb.port .cp-a b{font-size:3.9t}
.gm-coup .tb.port .cp-a small{font-size:2.9t}
.gm-coup .tb.port .cp-a kbd{display:none}
.gm-coup .tb.port .cp-a.help{font-size:4t}
.gm-coup .tb.port .cp-dlg{max-width:94u;padding:3u 3u 3u;border-radius:5u}
.gm-coup .tb.port .cp-dlg h3{font-size:5.4t}
.gm-coup .tb.port .cp-dlg p{font-size:3.5t}
.gm-coup .tb.port .cp-dlg .tb-kick{font-size:3t!important}
.gm-coup .tb.port .cp-cs{gap:2.4u}
.gm-coup .tb.port .cp-cs .cp-pk{width:26u}
.gm-coup .tb.port .cp-cs .cp-pk kbd{display:none}
.gm-coup .tb.port .cp-cs .cp-pk em{width:7u;height:7u;font-size:4t}
.gm-coup .tb.port .cp-ref{grid-template-columns:1fr;gap:1.6u}
.gm-coup .tb.port .cp-ref .cpc{width:14u}
.gm-coup .tb.port .cp-ref p{font-size:3.2t}
.gm-coup .tb.port .cp-ref p b{font-size:3.8t}
.gm-coup .tb.port .cp-anchor{width:30u;height:42u;top:38%}
.gm-coup .tb.port .cp-cap{font-size:4t;padding:1u 4u;top:calc(38% + 24u)}
.gm-coup .tb.port .cp-ban{font-size:8t;padding:1.4u 6u}
.gm-coup .tb.port .cp-ban small{font-size:3.6t}
.gm-coup .tb.port .cp-stamp{font-size:7t}
`);

  const CP_AI = {
    income: { n: 'Income', k: 'i', s: () => '+1 coin' },
    aid: { n: 'Foreign Aid', k: 'f', s: () => '+2 coins' },
    coup: { n: 'Coup', k: 'c', s: () => 'Pay 7 coins' },
    tax: { n: 'Tax', k: 't', cl: 'D', s: () => 'Duke: +3 coins' },
    assassinate: { n: 'Assassinate', k: 'a', cl: 'A', s: () => 'Assassin: pay 3' },
    steal: { n: 'Steal', k: 's', cl: 'C', s: () => 'Captain: take 2' },
    exchange: { n: 'Exchange', k: 'e', cl: 'B', s: () => 'Ambassador: swap' }
  };
  const CP_KEYS = Object.keys(CP_AI);

  const cpUI = h => {
    const api = h.api, root = h.board;
    root.classList.add('cp-root');
    const ui = mk('div', 'cp-ui'), fx = mk('div', 'cp-fx'), anchor = mk('div', 'cp-anchor');
    anchor.dataset.k = 'anchor';
    fx.append(anchor);
    root.append(ui, fx);
    let V = null, info = null, mode = null, cur = 0, keep = [], ref = false, log = [], recv = 0, late = 0, big = null;

    const me = () => info.seat;
    const nm = q => q === me() ? 'You' : info.names[q];
    const nmb = q => `<b>${esc(nm(q))}</b>`;
    const vb = (q, a, b) => `${nmb(q)} ${q === me() ? a : b}`;
    const alive = () => V.alive;
    const live = q => V.hn[q] > 0;
    const myTurn = () => V && !V.over && V.phase === 'act' && V.turn === me() && live(me());
    const waiting = () => V && !V.over && V.wait.includes(me()) && (V.phase === 'chal' || V.phase === 'block' || V.phase === 'bchal');
    const myLose = () => V && !V.over && V.phase === 'lose' && V.lp === me();
    const myXchg = () => V && !V.over && V.phase === 'xchg' && V.turn === me() && V.xc;
    const targets = () => range(0, V.n - 1).filter(q => q !== me() && live(q));
    const rem = () => V && V.dl ? Math.max(0, V.dl - (performance.now() - recv)) : 0;
    const canAct = k => myTurn() && V.coins[me()] >= (CP_ACT[k].cost) && (V.coins[me()] < 10 || k === 'coup');
    const blocks = () => V.A && CP_BLK[V.A.kind] || [];

    const actLine = A => {
      const P = A.p, T = A.target, you = T === me();
      const tg = T >= 0 ? (you ? '<b>you</b>' : nmb(T)) : '';
      return {
        income: [`${vb(P, 'take', 'takes')} Income`, '+1 coin. Nobody can stop it.'],
        aid: [`${vb(P, 'take', 'takes')} Foreign Aid`, '+2 coins. A Duke can block it.'],
        coup: [`${vb(P, 'launch', 'launches')} a Coup on ${tg}`, 'Pays 7 coins. Cannot be blocked or challenged.'],
        tax: [`${vb(P, 'claim', 'claims')} the <b>Duke</b>`, 'to collect Tax: +3 coins.'],
        assassinate: [`${vb(P, 'claim', 'claims')} the <b>Assassin</b>`, `to assassinate ${tg}. Paid 3 coins.`],
        steal: [`${vb(P, 'claim', 'claims')} the <b>Captain</b>`, `to steal 2 coins from ${tg}.`],
        exchange: [`${vb(P, 'claim', 'claims')} the <b>Ambassador</b>`, 'to exchange cards with the court.']
      }[A.kind];
    };
    const blkLine = A => [`${vb(A.blocker, 'claim', 'claims')} the <b>${CP_N[A.bc]}</b>`, `to block ${A.p === me() ? 'your' : esc(nm(A.p)) + '&#39;s'} ${CP_AI[A.kind].n}.`];

    function status() {
      const v = V, m = me();
      if (v.over) return v.over.win === m ? 'You hold the court!' : nm(v.over.win) + ' rules the court!';
      if (!live(m)) return 'You are out. Watching the court...';
      if (v.phase === 'lose') return v.lp === m ? 'Choose an influence to lose' : nm(v.lp) + ' loses an influence';
      if (v.phase === 'xchg') return v.turn === m ? 'Exchange: choose your cards' : nm(v.turn) + ' is exchanging';
      if (v.phase === 'act') return v.turn === m ? (v.coins[m] >= 10 ? 'Your turn: you must Coup' : 'Your turn') : nm(v.turn) + (info.bot[v.turn] ? ' is thinking...' : ' is choosing...');
      return waiting() ? 'Your call' : 'Waiting for responses...';
    }
    const bar = () => { const v = V; return v.over ? '' : myTurn() || waiting() || myLose() || myXchg() ? ' me' : ''; };

    function stage() {
      const v = V, m = me(), A = v.A;
      let head = '', pr = '', wt = '', card = '';
      if (v.over) head = `<div class="cp-ht">${v.over.win === m ? 'You win!' : esc(nm(v.over.win)) + ' wins'}</div>`;
      else if (v.phase === 'act') {
        if (v.turn === m && live(m)) {
          if (mode) head = `<div class="cp-ht">${CP_AI[mode.k].n}: choose a target<small>Tap a player${targets().length > 1 ? ' or press its number' : ''}.</small></div>`, pr = `<button class="cp-b cn" data-do="cancel">Cancel</button>`;
          else head = `<div class="cp-ht">${v.coins[m] >= 10 ? 'You have 10 coins:<br>you <b>must</b> Coup' : 'Your move'}<small>${v.coins[m] >= 10 ? 'Pick a player to eliminate an influence.' : 'Choose an action below. Bluffing is allowed!'}</small></div>`;
        } else head = `<div class="cp-ht">${nmb(v.turn)} ${v.turn === m ? 'move' : info.bot[v.turn] ? 'is thinking...' : 'is choosing...'}<small>${v.coins[v.turn] >= 10 ? 'Has 10 coins: must Coup.' : 'Waiting for an action.'}</small></div>`;
      } else if (v.phase === 'lose') {
        head = `<div class="cp-ht">${v.lp === m ? 'You lose an influence' : nmb(v.lp) + ' loses an influence'}<small>${v.lp === m ? 'Choose which card to reveal.' : 'Waiting for the choice...'}</small></div>`;
      } else if (v.phase === 'xchg') {
        head = `<div class="cp-ht">${nmb(v.turn)} ${v.turn === m ? 'draw two cards' : 'draws two cards'}<small>${v.turn === m ? 'Choose what to keep.' : 'Exchanging with the court deck.'}</small></div>`;
      } else if (A) {
        const L = v.phase === 'bchal' ? blkLine(A) : actLine(A);
        const cl = v.phase === 'bchal' ? A.bc : A.claim;
        if (cl) card = cpCardHTML(cl, 'mid');
        head = `<div class="cp-hd">${card}<div class="cp-ht">${L[0]}<small>${L[1]}</small></div></div>`;
        if (waiting()) {
          if (v.phase === 'block') pr = blocks().map((c, i) => `<button class="cp-b bl" style="--c1:${CP_CL[c][0]};--c2:${CP_CL[c][1]}" data-do="block" data-c="${c}">Block as ${CP_N[c]}${blocks().length > 1 ? `<kbd>${i + 1}</kbd>` : '<kbd>B</kbd>'}</button>`).join('') + `<button class="cp-b ok" data-do="pass">Allow<kbd>Space</kbd></button>`;
          else pr = `<button class="cp-b ch" data-do="chal">Challenge!<kbd>C</kbd></button><button class="cp-b ok" data-do="pass">Allow<kbd>Space</kbd></button>`;
        }
        const w = v.wait.filter(q => q !== m);
        if (w.length) wt = `<div class="cp-wt">${waiting() ? 'Also deciding' : 'Waiting for'} ${w.map(q => `<span class="av p" title="${esc(nm(q))}" style="background:${AVC[q % AVC.length]}">${esc(nm(q).charAt(0).toUpperCase())}</span>`).join('')}</div>`;
        else if (!waiting() && v.wait.length === 0) wt = '';
        if (!waiting() && v.wait.includes(m) === false && live(m) && (v.phase === 'chal' || v.phase === 'block' || v.phase === 'bchal') && (v.phase === 'bchal' ? A.blocker !== m : v.phase === 'chal' ? A.p !== m : (A.kind === 'aid' ? A.p !== m : A.target === m))) wt = `<div class="cp-wt">You allowed it. Waiting...</div>` + wt;
      }
      const tm = (V.phase === 'chal' || V.phase === 'block' || V.phase === 'bchal') && rem() ? `<div class="cp-tm"><i style="animation-duration:${Math.round(rem())}ms"></i></div>` : '';
      return `${head}${pr ? `<div class="cp-pr">${pr}</div>` : ''}${wt}${tm}`;
    }

    function slots(q) {
      const v = V, m = me(), a = [];
      if (q === m) v.hand.forEach(c => a.push({ c }));
      else for (let i = 0; i < v.hn[q]; i++) a.push({ c: v.all ? v.all[q][i] : null });
      v.rev[q].forEach(c => a.push({ c, lost: true }));
      return a;
    }

    function render() {
      if (!V || !info) return;
      const v = V, m = me(), port = h.port;
      const order = []; for (let k = 1; k < v.n; k++) order.push((m + k) % v.n);
      const tg = mode ? targets() : [];
      const opps = order.map(q => {
        const dead = !live(q), tgi = tg.indexOf(q);
        const act = v.turn === q && !dead && !v.over;
        const wt = !v.over && (v.wait.includes(q) || v.lp === q) && !(v.phase === 'act');
        const sl = slots(q).map((s, i) => `<div data-k="os${q}_${i}">${cpCardHTML(s.c, 'mini' + (s.lost ? ' lost' : ''))}</div>`).join('');
        return `<div class="cp-op${act ? ' turn' : ''}${wt ? ' wait' : ''}${dead ? ' out' : ''}${tgi >= 0 ? ' tgt' : ''}" data-k="p${q}" ${tgi >= 0 ? `data-tgt="${q}"` : ''}>
<div class="cp-on">${avatar(info.names[q], q)}<b>${esc(info.names[q])}</b></div>
<div class="cp-or"><div class="cp-sl">${sl}</div><div class="cp-co"><span data-k="oc${q}">${cpCoin}</span>${v.coins[q]}</div></div>${tgi >= 0 ? `<kbd>${tgi + 1}</kbd>` : ''}</div>`;
      }).join('');
      const mySl = slots(m).map((s, i) => `<div class="cp-mc" data-k="ms${i}">${cpCardHTML(s.c, s.lost ? 'lost' : '')}</div>`).join('');
      const must = myTurn() && v.coins[m] >= 10;
      const acts = CP_KEYS.map(k => {
        const d = CP_AI[k], en = canAct(k), cl = d.cl ? CP_CL[d.cl] : null;
        const sub = k === 'coup' && !en && myTurn() ? 'Needs 7 coins' : k === 'assassinate' && !en && myTurn() && v.coins[m] < 3 ? 'Needs 3 coins' : d.s();
        return `<button class="cp-a${mode && mode.k === k ? ' on' : ''}${must && k === 'coup' ? ' must' : ''}" ${en ? '' : 'disabled'} data-act="${k}" style="${cl ? `--c1:${cl[0]};--c2:${cl[1]}` : k === 'coup' ? '--c1:#ff7a7a;--c2:#b81d2a' : '--c1:#cfd6e4;--c2:#7f8aa3'}"><b>${d.n}</b><small>${sub}</small><kbd>${d.k.toUpperCase()}</kbd></button>`;
      }).join('') + `<button class="cp-a help" data-do="ref" aria-label="Characters">?</button>`;
      const revCount = CP_ORD.map(c => ({ c, n: v.rev.reduce((s, r) => s + r.filter(x => x === c).length, 0) })).filter(x => x.n);
      const rv = `<div class="cp-rv"><em>Lost</em>${revCount.length ? revCount.map(x => `<span>${cpDot(x.c)}${x.n}/3</span>`).join('') : '<em>none yet</em>'}</div>`;
      const lg = log.slice(port ? -2 : -5).map(l => `<p>${l}</p>`).join('');
      const bank = `<div class="cp-bank" data-k="bank">${cpCoin}${cpCoin}${cpCoin}</div>`;
      const deck = `<div><div class="cp-deck" data-k="deck">${cpCardHTML(null, 'mini')}${cpCardHTML(null, 'mini')}${cpCardHTML(null, 'mini')}<span class="cnt">${v.deckN}</span></div><div class="cp-lb">Court deck</div></div>`;
      let ovl = '';
      if (myLose() && performance.now() >= late) {
        ovl = `<div class="cp-ovl"><div class="cp-dlg"><p class="tb-kick">Lose an influence</p><h3>Which card do you reveal?</h3><div class="cp-cs">${v.hand.map((c, i) => `<div class="cp-pk${cur === i ? ' cur' : ''}" data-lose="${i}" data-k="lp${i}"><kbd>${i + 1}</kbd>${cpCardHTML(c)}</div>`).join('')}</div><p>The card is revealed face up for everyone and is out of the game.</p></div></div>`;
      } else if (myXchg() && performance.now() >= late) {
        const pool = v.hand.concat(v.xc), k = v.hand.length;
        ovl = `<div class="cp-ovl"><div class="cp-dlg"><p class="tb-kick">Exchange</p><h3>Keep ${k} card${k > 1 ? 's' : ''}</h3><div class="cp-cs">${pool.map((c, i) => `<div class="cp-pk${keep.includes(i) ? ' keep' : ''}${cur === i ? ' cur' : ''}" data-pk="${i}"><kbd>${i + 1}</kbd><em>&#10003;</em>${cpCardHTML(c)}</div>`).join('')}</div><button class="tb-big ${keep.length === k ? '' : 'b'}" data-do="keep" ${keep.length === k ? '' : 'disabled'}>${keep.length === k ? 'Keep these' : `Pick ${k - keep.length} more`}</button></div></div>`;
      } else if (ref) {
        ovl = `<div class="cp-ovl" data-do="ref"><div class="cp-dlg"><p class="tb-kick">Characters</p><h3>Who can do what</h3><div class="cp-ref">${CP_ORD.map(c => `<div>${cpCardHTML(c, 'mid')}<p><b>${CP_N[c]}</b>${CP_DESC[c]}</p></div>`).join('')}</div><p>Income +1. Foreign Aid +2 (Duke blocks). Coup: pay 7, forced at 10.</p><button class="tb-big c" data-do="ref">Got it</button></div></div>`;
      }
      ui.innerHTML = `<div class="cp-bar${bar()}${v.phase === 'lose' || v.phase === 'chal' ? '' : ''}">${esc(status())}</div>
<div class="cp-opps n${order.length}">${opps}</div>
<div class="cp-mid"><div class="cp-side">${deck}${bank}</div><div class="cp-stage">${stage()}</div><div class="cp-logc"><div class="cp-log">${lg}</div>${rv}</div></div>
<div class="cp-me"><div class="cp-hand">${mySl}</div><div class="cp-mi"><div class="cp-mn">${avatar(info.names[m], m)}<b>${esc(info.names[m])}</b></div><div class="cp-cn"><span data-k="mc">${cpCoin}</span>${v.coins[m]}</div>${must ? '<div class="cp-must">Coup is forced</div>' : ''}</div><div class="cp-acts">${acts}</div></div>${ovl}`;
      h.rd();
    }

    function send(a) {
      mode = null; keep = [];
      const ok = h.send(a);
      if (!ok) { h.snd('bad'); render(); }
      return ok;
    }
    function pickAction(k) {
      if (!canAct(k)) { h.snd('bad'); return; }
      if (!CP_TG[k]) { send({ t: 'act', k }); return; }
      const t = targets();
      if (t.length === 1) { send({ t: 'act', k, target: t[0] }); return; }
      mode = { k }; h.snd('tap'); render();
    }
    function pickTarget(q) {
      if (!mode) return;
      send({ t: 'act', k: mode.k, target: q });
    }
    function toggleKeep(i) {
      const k = V.hand.length;
      if (keep.includes(i)) keep = keep.filter(x => x !== i);
      else { keep = keep.concat(i); if (keep.length > k) keep.shift(); }
      cur = i; h.snd('tap'); render();
    }
    const chalOk = () => waiting() && (V.phase === 'chal' || V.phase === 'bchal');

    api.on(root, 'click', e => {
      if (!V || !info) return;
      const t = e.target;
      let b;
      if ((b = t.closest('[data-do]'))) {
        const a = b.dataset.do;
        if (a === 'ref') { ref = !ref; h.snd('tap'); render(); }
        else if (a === 'cancel') { mode = null; h.snd('tap'); render(); }
        else if (a === 'chal' && chalOk()) send({ t: 'challenge' });
        else if (a === 'pass' && waiting()) send({ t: 'pass' });
        else if (a === 'block' && waiting()) send({ t: 'block', c: b.dataset.c });
        else if (a === 'keep' && myXchg() && keep.length === V.hand.length) send({ t: 'keep', idx: keep.slice() });
        return;
      }
      if ((b = t.closest('[data-lose]')) && myLose()) { send({ t: 'lose', i: +b.dataset.lose }); return; }
      if ((b = t.closest('[data-pk]')) && myXchg()) { toggleKeep(+b.dataset.pk); return; }
      if ((b = t.closest('[data-act]'))) { pickAction(b.dataset.act); return; }
      if ((b = t.closest('[data-tgt]'))) { pickTarget(+b.dataset.tgt); return; }
      if (mode) { mode = null; render(); }
    });

    function key(e) {
      if (!V || !info || V.over) return;
      const k = e.key.toLowerCase();
      if (ref) { ref = false; render(); e.preventDefault(); return; }
      if (myLose() && performance.now() >= late) {
        const n = V.hand.length;
        if (k === 'arrowleft') cur = (cur + n - 1) % n;
        else if (k === 'arrowright') cur = (cur + 1) % n;
        else if (k === 'enter' || k === ' ') { send({ t: 'lose', i: Math.min(cur, n - 1) }); e.preventDefault(); return; }
        else if (/^[1-2]$/.test(k) && +k <= n) { send({ t: 'lose', i: +k - 1 }); e.preventDefault(); return; }
        else return;
        h.snd('tap'); render(); e.preventDefault(); return;
      }
      if (myXchg() && performance.now() >= late) {
        const n = V.hand.length + V.xc.length;
        if (k === 'arrowleft') cur = (cur + n - 1) % n;
        else if (k === 'arrowright') cur = (cur + 1) % n;
        else if (k === ' ') { toggleKeep(Math.min(cur, n - 1)); e.preventDefault(); return; }
        else if (k === 'enter') { if (keep.length === V.hand.length) send({ t: 'keep', idx: keep.slice() }); e.preventDefault(); return; }
        else if (/^[1-4]$/.test(k) && +k <= n) { toggleKeep(+k - 1); e.preventDefault(); return; }
        else return;
        h.snd('tap'); render(); e.preventDefault(); return;
      }
      if (waiting()) {
        if (k === 'c' && chalOk()) send({ t: 'challenge' });
        else if (k === ' ' || k === 'enter' || k === 'p') send({ t: 'pass' });
        else if (V.phase === 'block' && (k === 'b' || /^[1-2]$/.test(k))) { const bl = blocks(), c = bl[k === 'b' ? 0 : +k - 1]; if (c) send({ t: 'block', c }); else return; }
        else return;
        e.preventDefault(); return;
      }
      if (mode) {
        if (/^[1-5]$/.test(k)) { const t = targets()[+k - 1]; if (t !== undefined) pickTarget(t); e.preventDefault(); }
        else if (k === 'backspace' || k === 'x') { mode = null; render(); e.preventDefault(); }
        return;
      }
      if (myTurn()) {
        const a = CP_KEYS.find(x => CP_AI[x].k === k);
        if (a) { pickAction(a); e.preventDefault(); }
      }
    }

    const place = (el, r) => {
      const ib = root.getBoundingClientRect(), k = ib.width / root.offsetWidth || 1;
      el.style.cssText += `;left:${(r.left - ib.left) / k}px;top:${(r.top - ib.top) / k}px;width:${r.width / k}px;height:${r.height / k}px`;
    };
    const later = (ms, fn) => { api.timeout(() => { if (api.alive && V) fn(); }, Math.max(0, ms)); };
    const say = (html, cl, ms, sub) => {
      const b = mk('div', 'cp-ban', html + (sub ? `<small>${sub}</small>` : ''));
      if (cl) b.style.cssText = `--c1:${CP_CL[cl][0]};--c2:${CP_CL[cl][1]}`;
      fx.append(b); setTimeout(() => b.remove(), ms || 1100);
    };
    const cap = (html, ms) => { const c = mk('div', 'cp-cap', html); fx.append(c); setTimeout(() => c.remove(), ms || 1300); };
    const stamp = (key, text) => {
      const r = h.rect(key); if (!r) return;
      const s = mk('div', 'cp-stamp', text), ib = root.getBoundingClientRect(), k = ib.width / root.offsetWidth || 1;
      s.style.left = (r.left + r.width / 2 - ib.left) / k + 'px'; s.style.top = (r.top + r.height / 2 - ib.top) / k + 'px';
      fx.append(s); setTimeout(() => s.remove(), 900);
    };
    const bigCard = (c, cls) => {
      const el = mk('div', 'cp-big ' + (cls || ''), cpCardHTML(c));
      fx.append(el); place(el, h.rect(anchor) || { left: 0, top: 0, width: 100, height: 140 });
      return el;
    };
    const dim = on => fx.classList.toggle('dim', on);
    const slotKey = (q, i) => q === me() ? 'ms' + i : 'os' + q + '_' + i;
    const coinKey = q => q < 0 ? 'bank' : q === me() ? 'mc' : 'oc' + q;
    const tile = q => q === me() ? 'ms0' : 'p' + q;

    function flights(es, old, snaps, first) {
      const m = me();
      let t = 0;
      for (const e of es) {
        if (e.k === 'deal') {
          let d = 0;
          for (let r = 0; r < 2; r++) for (let q = 0; q < V.n; q++) {
            h.fly({ from: 'deck', to: slotKey(q, r), html: cpCardHTML(null), hold: slotKey(q, r), delay: d, dur: 380 });
            setTimeout(() => h.snd('deal'), d);
            d += 80;
          }
          for (let q = 0; q < V.n; q++) { for (let j = 0; j < 2; j++) h.fly({ from: 'bank', to: coinKey(q), html: cpCoin, hold: coinKey(q), delay: d + j * 60, dur: 420, cls: 'cp-fly' }); d += 50; }
          t = Math.max(t, d + 400);
        } else if (e.k === 'coin') {
          const n = Math.min(6, e.n);
          for (let i = 0; i < n; i++) h.fly({ from: coinKey(e.from), to: coinKey(e.to), html: cpCoin, hold: e.to >= 0 ? coinKey(e.to) : null, delay: t + i * 80, dur: 460, cls: 'cp-fly', r0: R(60) - 30, done: () => h.snd('coin') });
          t += 460 + n * 80;
        } else if (e.k === 'act') {
          if (e.kind === 'coup') later(t, () => { say('COUP!', null, 1100, `${esc(nm(e.p))} vs ${esc(nm(e.target))}`); h.snd('drum'); }), t += 600;
          else if (e.claim) { later(t, () => { say(CP_N[e.claim], e.claim, 1000, `${esc(nm(e.p))} claims`); h.snd('reveal'); }); t += 750; }
          else if (e.kind === 'aid') { later(t, () => say('Foreign Aid', null, 800)); t += 450; }
        } else if (e.k === 'challenge') {
          later(t, () => { say('Challenge!', null, 1100, `${esc(nm(e.p))} calls ${esc(nm(e.on))} out`); h.snd('drum'); const el = h.q('p' + e.on) || h.q('ms0'); if (el) h.shake(el, 4, 380); });
          t += 950;
        } else if (e.k === 'reveal') {
          const tt = t, i = e.i;
          const from = e.p === m && old && snaps['ms' + i] ? snaps['ms' + i] : slotKey(e.p, i);
          later(tt, () => {
            dim(true); h.snd('flip');
            h.fly({ from, to: anchor, html: cpCardHTML(e.c), dur: 480, s0: .4, r0: -8, ease: 'cubic-bezier(.2,1.2,.4,1)', done: () => {
              if (!V) return;
              big = bigCard(e.c, 'flip'); h.snd('good');
              cap(`${esc(nm(e.p))} ${e.p === m ? 'show' : 'shows'} the ${CP_N[e.c]}!`, 1500);
            } });
          });
          later(tt + 1900, () => { if (big) { big.classList.add('out'); const b = big; setTimeout(() => b.remove(), 500); big = null; } dim(false); });
          t += 2300;
        } else if (e.k === 'swap') {
          const key = slotKey(e.p, e.i);
          h.fly({ from: 'deck', to: key, html: cpCardHTML(null), hold: key, delay: t, dur: 420, done: () => { h.snd('flip'); const el = h.q(key); if (el && el.animate && !reduced()) el.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 240 }); } });
          t += 520;
        } else if (e.k === 'caught') {
          later(t, () => { stamp(tile(e.p), 'BLUFF!'); h.snd('bad'); cap(`${esc(nm(e.p))} ${e.p === m ? 'have' : 'has'} no ${CP_N[e.c]}`, 1300); h.shake(h.q('p' + e.p), 6, 420); });
          t += 1100;
        } else if (e.k === 'lose') {
          const tt = t, p = e.p;
          let i = 0;
          if (p === m && old) { const j = old.hand.indexOf(e.c); i = j >= 0 ? j : 0; }
          else i = Math.max(0, (old ? old.hn[p] : 1) - 1);
          const from = p === m && snaps['ms' + i] ? snaps['ms' + i] : slotKey(p, Math.min(i, 1));
          const dest = V.rev[p].length - 1;
          const key = slotKey(p, Math.max(0, Math.min(1, V.hn[p] + dest)));
          later(tt, () => {
            dim(true); h.snd('flip');
            h.fly({ from, to: anchor, html: cpCardHTML(e.c), hold: key, dur: 420, s0: .4, ease: 'cubic-bezier(.2,1.2,.4,1)', done: () => {
              if (!V) return;
              const el = bigCard(e.c, 'shatter'); h.snd('bad'); h.shake(root, 5, 300);
              cap(`${esc(nm(p))} ${p === m ? 'lose' : 'loses'} the ${CP_N[e.c]}`, 1200);
              setTimeout(() => { el.remove(); dim(false); }, 1000);
            } });
          });
          if (e.dead) { later(tt + 1300, () => { stamp(tile(p), 'OUT!'); h.snd('lose'); }); t += 700; }
          t += 1500;
        } else if (e.k === 'block') {
          later(t, () => { say(CP_N[e.c], e.c, 1000, `${esc(nm(e.p))} blocks`); h.snd('reveal'); }); t += 800;
        } else if (e.k === 'blocked') {
          later(t, () => { stamp(tile(e.p), 'BLOCKED'); h.snd('buzz'); }); t += 800;
        } else if (e.k === 'unblock') {
          later(t, () => cap('The block fails!', 1100)); t += 500;
        } else if (e.k === 'cancel') {
          later(t, () => { say('Action failed', null, 900); }); t += 450;
        } else if (e.k === 'resolve' && (e.kind === 'coup' || e.kind === 'assassinate')) {
          const tt = t;
          later(tt, () => {
            const to = tile(e.target);
            const r = h.rect(to), fr = h.rect(tile(e.p));
            if (e.kind === 'assassinate' && r && fr) {
              h.snd('stab');
              h.fly({ from: fr, to: r, html: `<svg viewBox="0 0 20 60" style="width:100%;height:100%"><path d="M10 2L15 40L10 44L5 40Z" fill="#e8eef5" stroke="#24152e" stroke-width="2" stroke-linejoin="round"/><rect x="3" y="43" width="14" height="5" rx="2" fill="#ffd23f" stroke="#24152e" stroke-width="2"/><rect x="8" y="48" width="4" height="10" rx="2" fill="#8a1f33" stroke="#24152e" stroke-width="1.6"/></svg>`, cls: 'cp-dag', dur: 380, s0: .6, r0: 40, r1: 180, ease: 'ease-in' });
            } else h.snd('boom');
            setTimeout(() => {
              const fl = mk('div', 'cp-flash'); fx.append(fl); setTimeout(() => fl.remove(), 700);
              h.burst(to, e.kind === 'coup' ? 44 : 26, ['#ff5252', '#ffd23f', '#fff', '#ff9a3c'], { speed: e.kind === 'coup' ? 170 : 120, size: 10, dur: 800 });
              h.shake(h.q(to), 7, 420);
            }, e.kind === 'assassinate' ? 380 : 0);
          });
          t += 900;
        } else if (e.k === 'xchg') {
          for (let j = 0; j < 2; j++) h.fly({ from: 'deck', to: tile(e.p), html: cpCardHTML(null), delay: t + j * 140, dur: 420 });
          later(t, () => h.snd('whoosh')); t += 760;
        } else if (e.k === 'xdone') {
          for (let j = 0; j < 2; j++) h.fly({ from: tile(e.p), to: 'deck', html: cpCardHTML(null), delay: t + j * 140, dur: 420 });
          later(t, () => h.snd('shuffle')); t += 700;
        } else if (e.k === 'turn') {
          if (e.p === m && !first) setTimeout(() => h.snd('tick'), t);
        } else if (e.k === 'win') {
          later(t + 250, () => { const el = h.q(tile(e.p)); h.burst(el, 56, ['#ffd23f', '#d9363e', '#8c4ee0', '#3b8cf0', '#fff'], { speed: 210, size: 11, dur: 1300 }); });
        }
      }
      return t;
    }

    const logLine = e => {
      const m = me();
      if (e.k === 'act') {
        const T = e.target >= 0 ? nmb(e.target) : '';
        return {
          income: `${vb(e.p, 'take', 'takes')} Income.`, aid: `${vb(e.p, 'take', 'takes')} Foreign Aid.`,
          coup: `${vb(e.p, 'pay', 'pays')} 7 for a Coup on ${T}.`,
          tax: `${vb(e.p, 'claim', 'claims')} Duke: Tax.`, assassinate: `${vb(e.p, 'claim', 'claims')} Assassin against ${T}.`,
          steal: `${vb(e.p, 'claim', 'claims')} Captain: steal from ${T}.`, exchange: `${vb(e.p, 'claim', 'claims')} Ambassador: Exchange.`
        }[e.kind];
      }
      if (e.k === 'challenge') return `${vb(e.p, 'challenge', 'challenges')} ${nmb(e.on)}!`;
      if (e.k === 'reveal') return `${nmb(e.p)} ${e.p === m ? 'show' : 'shows'} the ${CP_N[e.c]}.`;
      if (e.k === 'caught') return `${nmb(e.p)} ${e.p === m ? 'have' : 'has'} no ${CP_N[e.c]}: bluff caught.`;
      if (e.k === 'lose') return `${nmb(e.p)} ${e.p === m ? 'lose' : 'loses'} the ${CP_N[e.c]}${e.dead ? ' and ' + (e.p === m ? 'are' : 'is') + ' out' : ''}.`;
      if (e.k === 'block') return `${vb(e.p, 'block', 'blocks')} as ${CP_N[e.c]}.`;
      if (e.k === 'blocked') return 'The block stands.';
      if (e.k === 'unblock') return 'The block fails.';
      if (e.k === 'cancel') return 'The action fails.';
      if (e.k === 'coin' && e.to >= 0 && e.from >= 0) return `${vb(e.to, 'steal', 'steals')} ${e.n} from ${nmb(e.from)}.`;
      return null;
    };

    return {
      start(inf) { info = inf; V = null; mode = null; keep = []; ref = false; log = []; late = 0; cur = 0; big = null; ui.innerHTML = ''; fx.querySelectorAll('.cp-ban,.cp-big,.cp-stamp,.cp-flash,.cp-cap').forEach(e => e.remove()); dim(false); },
      clear() { ui.innerHTML = ''; V = null; dim(false); },
      layout() { render(); },
      refresh() { render(); },
      key,
      update(v, es, first) {
        const old = V, snaps = {};
        if (old) {
          for (let i = 0; i < 2; i++) snaps['ms' + i] = h.rect('ms' + i);
          snaps.deck = h.rect('deck');
        }
        recv = performance.now();
        V = v;
        es.forEach(e => { const l = logLine(e); if (l) { log.push(l); if (log.length > 30) log.shift(); } });
        if (!old || old.phase !== v.phase || old.turn !== v.turn) { mode = null; cur = 0; keep = []; }
        late = 0;
        render();
        const end = first ? 0 : flights(es, old, snaps, first);
        if (end > 0) h.busy(end);
        if ((myLose() || myXchg()) && end > 0) { late = performance.now() + end; render(); later(end + 30, () => { late = 0; render(); }); }
        if (first && es.some(e => e.k === 'deal')) { const end2 = flights(es.filter(e => e.k === 'deal'), null, {}, false); h.busy(end2); }
      }
    };
  };

  const CP_LOGO = `<div class="cp-logo"><svg viewBox="0 0 120 80"><path d="M20 62L12 22L38 40L60 10L82 40L108 22L100 62Z" fill="#ffd23f" stroke="#24152e" stroke-width="4" stroke-linejoin="round"/><path d="M20 62Q60 72 100 62L100 72Q60 82 20 72Z" fill="#f2a516" stroke="#24152e" stroke-width="4" stroke-linejoin="round"/><circle cx="12" cy="20" r="6" fill="#e5484d" stroke="#24152e" stroke-width="3.4"/><circle cx="60" cy="9" r="6.4" fill="#3e8ef7" stroke="#24152e" stroke-width="3.4"/><circle cx="108" cy="20" r="6" fill="#2fb36d" stroke="#24152e" stroke-width="3.4"/><circle cx="60" cy="58" r="6" fill="#e5484d" stroke="#24152e" stroke-width="3"/></svg><b>COUP</b></div>`;

  const CP_RULES = `<p>Bluff, bribe and eliminate. Each player secretly holds <b>two influence cards</b>. Lose both and you are out. The last player standing wins.</p>
<h4>Your turn</h4>
<p>Take <b>one action</b>. You can claim any character, even if you do not hold it. Everyone else may <b>challenge</b> your claim.</p>
<p><b>Income</b>: +1 coin. <b>Foreign Aid</b>: +2 coins (a Duke can block it). <b>Coup</b>: pay 7 coins, a player of your choice loses an influence. It cannot be stopped. With 10 or more coins you <b>must</b> Coup.</p>
<h4>Characters</h4>
<p><b>Duke</b>: Tax, take 3 coins. Blocks Foreign Aid.</p>
<p><b>Assassin</b>: pay 3 coins, a player loses an influence. The Contessa blocks it.</p>
<p><b>Captain</b>: steal 2 coins from a player. The Captain or the Ambassador blocks it.</p>
<p><b>Ambassador</b>: draw two cards from the court deck, keep any, return the rest. Blocks stealing.</p>
<p><b>Contessa</b>: blocks assassination.</p>
<h4>Challenges</h4>
<p>Anyone can challenge a claim before it happens. The challenged player shows the card. If they have it, the challenger loses an influence and the player takes a fresh card from the deck. If they do not, they lose an influence and the action fails (the Assassin's 3 coins come back).</p>
<h4>Blocks</h4>
<p>After a claim is not challenged, the target can <b>block</b> by claiming the right character. Blocks can be challenged by anyone too. If a block stands, the action fails (the 3 coins for an assassination are lost).</p>
<h4>Losing influence</h4>
<p>You choose which card to reveal. Revealed cards stay face up. If you lose a challenge on an assassination, you can lose both cards at once.</p>
<h4>Controls</h4>
<p>Tap an action, then tap the target. Tap <b>Challenge</b>, <b>Block</b> or <b>Allow</b> when asked. The <b>?</b> button shows the characters. Keys: <b>I F C T A S E</b> pick an action, <b>1-5</b> a target or card, <b>C</b> challenge, <b>B</b> block, <b>Space</b> allow, <b>Left</b>/<b>Right</b> and <b>Enter</b> in the card pickers.</p>`;

  const CPX = {
    id: 'coup', title: 'Coup', min: 2, max: 6, defBots: 3, defOnline: 4,
    logo: CP_LOGO, tag: 'Lie, steal and topple the court.',
    rules: CP_RULES,
    create: (n, cfg) => Coup(n, cfg),
    botDelay: (e, s, d) => e.phase === 'act' ? (d === 'Easy' ? 1500 : 1100) + R(800) : e.phase === 'lose' || e.phase === 'xchg' ? 900 + R(700) : 700 + R(1300),
    ui: cpUI,
    overText: (v, info, me) => me ? 'The court is yours.' : '',
    stats: (v, info) => {
      const order = [v.over.win].concat(v.out.slice().reverse());
      return `<table class="tb-tbl">${order.map((q, i) => `<tr class="${i ? '' : 'win'}"><td>${i + 1}. ${esc(info.names[q])}</td><td>${i ? 'Out' : 'Survived with ' + v.coins[q] + ' coins'}</td></tr>`).join('')}</table>`;
    }
  };

  Ameplay.register({
    id: 'coup',
    title: 'Coup',
    category: 'Board',
    tint: '#7b3fc4',
    blurb: 'Bluff, challenge and block your way to the last surviving influence.',
    help: 'Tap an action, then a target · <kbd>I</kbd><kbd>F</kbd><kbd>C</kbd><kbd>T</kbd><kbd>A</kbd><kbd>S</kbd><kbd>E</kbd> actions · <kbd>C</kbd> challenge · <kbd>B</kbd> block · <kbd>Space</kbd> allow',
    better: 'high',
    width: 960,
    format: v => v + (v === 1 ? ' win' : ' wins'),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 44L8 18l14 11 10-17 10 17 14-11-4 26z"/><path d="M12 44q20 6 40 0v8q-20 6-40 0z"/><circle cx="32" cy="36" r="2"/></svg>',
    _t: { Coup, cpBot, cpCardHTML },
    css: BASE('coup') + CP_CSS,
    mount: table(CPX)
  });

})();
