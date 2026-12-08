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

  const SB_CSS = css(`
.gm-skip-bo{--tbg:#0f4d5c;--a1:#e0453a;--a2:#ffd84a;--b1:#2f7de1}
.gm-skip-bo .tb{background:radial-gradient(ellipse at 50% 30%,#177085,#0b3a48 70%);border:3px solid #072833}
.gm-skip-bo .tb-pane.solid,.gm-skip-bo .tb-pane.clear{background:transparent}
.gm-skip-bo .sbc{position:relative;width:100%;aspect-ratio:5/7;container-type:size;border-radius:11%/8%;background:#fff;box-shadow:0 .5cqh 0 rgba(0,0,0,.28),0 1cqh 2cqh rgba(0,0,0,.25);flex:none}
.gm-skip-bo .sbc .f{position:absolute;inset:5%;border-radius:9%/6.5%;overflow:hidden;background:linear-gradient(160deg,var(--c1),var(--c2))}
.gm-skip-bo .sbc .f::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(135deg,rgba(255,255,255,.14) 0 7%,transparent 7% 14%)}
.gm-skip-bo .sbc .f::after{content:'';position:absolute;left:12%;right:12%;top:20%;bottom:20%;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.34),rgba(255,255,255,0) 70%)}
.gm-skip-bo .sbc.b{--c1:#4b98ff;--c2:#1a51bf}.gm-skip-bo .sbc.g{--c1:#4fcf75;--c2:#1b843e}.gm-skip-bo .sbc.r{--c1:#ff7662;--c2:#c2261b}.gm-skip-bo .sbc.w{--c1:#a259ff;--c2:#4a1fa8}
.gm-skip-bo .sbc b{position:absolute;left:0;right:0;top:50%;transform:translateY(-52%);text-align:center;font:900 52cqh/1 var(--sans);color:#fff;-webkit-text-stroke:4cqh #1d1d3a;paint-order:stroke fill;text-shadow:0 3cqh 0 rgba(0,0,0,.25);z-index:1}
.gm-skip-bo .sbc i{position:absolute;left:9%;top:5%;font:900 15cqh/1 var(--sans);font-style:normal;color:#fff;-webkit-text-stroke:2cqh #1d1d3a;paint-order:stroke fill;z-index:1}
.gm-skip-bo .sbc i.r{left:auto;right:9%;top:auto;bottom:5%;transform:rotate(180deg)}
.gm-skip-bo .sbc u{position:absolute;left:0;right:0;text-align:center;font:900 25cqh/1 var(--sans);text-decoration:none;color:#fff;-webkit-text-stroke:3.5cqh #1d1d3a;paint-order:stroke fill;z-index:1}
.gm-skip-bo .sbc u:nth-of-type(1){top:22%}.gm-skip-bo .sbc u:nth-of-type(2){top:48%}
.gm-skip-bo .sbc s{position:absolute;left:0;right:0;bottom:8%;text-align:center;font:900 20cqh/1 var(--sans);text-decoration:none;color:#ffd84a;z-index:1}
.gm-skip-bo .sbc.wd .f::after{background:radial-gradient(circle,rgba(255,216,74,.75),rgba(255,216,74,0) 70%)}
.gm-skip-bo .sbc.wd b{color:#ffe98a}
.gm-skip-bo .sbc.bk .f{background:repeating-conic-gradient(from 0deg at 50% 50%,#c93a4b 0 15deg,#8c1d33 15deg 30deg)}
.gm-skip-bo .sbc.bk .f::before{inset:14%;border-radius:50%;background:radial-gradient(circle,#ffd84a 0 40%,#2a1450 42% 100%);border:1.5cqh solid #fff}
.gm-skip-bo .sbc.bk .f::after{display:none}
.gm-skip-bo .slot{width:100%;aspect-ratio:5/7;border-radius:11%/8%;border:.25u dashed rgba(255,255,255,.28);display:grid;place-items:center;font:900 3t var(--sans);color:rgba(255,255,255,.26)}
.gm-skip-bo .cnt{position:absolute;right:-.6u;top:-.6u;min-width:2.1u;padding:.1u .5u;border-radius:1u;background:#1a1330;border:2px solid #fff;color:#fff;font:900 1.3t var(--sans);text-align:center;z-index:3}
.gm-skip-bo label{display:block;font:800 1.15t var(--sans);letter-spacing:.8px;text-transform:uppercase;color:rgba(255,255,255,.62);margin-top:.5u;text-align:center}
.gm-skip-bo .sb-root{display:flex;flex-direction:column;padding:4.6u 1.2u .8u}
.gm-skip-bo .sb-bar{position:absolute;left:50%;top:.8u;transform:translateX(-50%);padding:.4u 2u;border-radius:2u;background:rgba(0,0,0,.35);font:900 1.6t var(--sans);white-space:nowrap;z-index:2}
.gm-skip-bo .sb-bar.me{background:#ffd84a;color:#2a1e00}
.gm-skip-bo .sb-opps{display:flex;gap:.8u;justify-content:center;flex:none}
.gm-skip-bo .sb-op{--cw:4.6u;flex:1 1 0;max-width:23u;min-width:0;padding:.6u .7u .9u;border-radius:1.2u;background:rgba(0,0,0,.26);border:2px solid transparent}
.gm-skip-bo .sb-opps.n1 .sb-op{--cw:5.8u;max-width:30u}.gm-skip-bo .sb-opps.n2 .sb-op{--cw:5.4u;max-width:28u}.gm-skip-bo .sb-opps.n3 .sb-op{--cw:4.8u}.gm-skip-bo .sb-opps.n4 .sb-op,.gm-skip-bo .sb-opps.n5 .sb-op{--cw:3.6u}
.gm-skip-bo .sb-op.turn{border-color:#ffd84a;background:rgba(255,216,74,.14);box-shadow:0 0 1.5u rgba(255,216,74,.4)}
.gm-skip-bo .sb-on{display:flex;align-items:center;gap:.5u;font:800 1.3t var(--sans);margin-bottom:.6u;min-width:0}
.gm-skip-bo .sb-on b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}
.gm-skip-bo .sb-on .av{width:2.2u;height:2.2u;min-width:16px;min-height:16px;font-size:1.1t}
.gm-skip-bo .sb-hn{display:flex;align-items:center;gap:.3u;font:900 1.2t var(--sans);opacity:.85}
.gm-skip-bo .sb-hn i{display:inline-block;width:.9u;height:1.25u;min-width:6px;min-height:8px;border-radius:2px;background:linear-gradient(#c93a4b,#8c1d33);border:1px solid #fff}
.gm-skip-bo .sb-or{display:flex;align-items:flex-end;gap:.9u}
.gm-skip-bo .sb-op .sb-st{position:relative;width:calc(var(--cw)*1.25);flex:none}
.gm-skip-bo .sb-od{display:flex;gap:.35u;flex:1;min-width:0;justify-content:flex-end}
.gm-skip-bo .sb-op .sb-dp{position:relative;width:calc(var(--cw)*.8);flex:none}
.gm-skip-bo .sb-dp em{position:absolute;right:-.2u;bottom:-.4u;font:900 1.05t var(--sans);font-style:normal;background:#1a1330;border:1.5px solid #fff;border-radius:.8u;padding:0 .35u;z-index:3}
.gm-skip-bo .sb-dp .cas.under{position:absolute;inset:-2px -2px auto 2px;aspect-ratio:5/7;border-radius:11%/8%;background:#e5e5ee;box-shadow:0 0 0 1px rgba(0,0,0,.2)}
.gm-skip-bo .sb-mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:.8u;min-height:0;padding:1.2u 0}
.gm-skip-bo .sb-hint{text-align:center;font:700 1.35t var(--sans);color:rgba(255,255,255,.65);pointer-events:none}
.gm-skip-bo .sb-cen{display:flex;align-items:flex-start;justify-content:center;gap:3u}
.gm-skip-bo .sb-draw{--cw:7.4u}.gm-skip-bo .sb-bp{--cw:6.8u}
.gm-skip-bo .sb-draw,.gm-skip-bo .sb-bp{position:relative;width:var(--cw);flex:none;text-align:center;border-radius:1u}
.gm-skip-bo .sb-draw .pile{position:relative;filter:drop-shadow(1px 1px 0 #5a1426) drop-shadow(2px 2px 0 #5a1426)}
.gm-skip-bo .sb-bps{display:flex;gap:1.4u}
.gm-skip-bo .sb-bp .under{position:absolute;left:3%;right:-3%;top:-2%;aspect-ratio:5/7;border-radius:11%/8%;background:#cdd3e2;box-shadow:0 0 0 1px rgba(0,0,0,.2)}
.gm-skip-bo .sb-bp.tgt,.gm-skip-bo .sb-dp.tgt{animation:sbglow .9s ease-in-out infinite alternate;cursor:pointer}
@keyframes sbglow{from{filter:drop-shadow(0 0 .2u #ffd84a)}to{filter:drop-shadow(0 0 1.3u #ffd84a)}}
.gm-skip-bo .sb-me{flex:none;margin:0 -1.2u -.8u;padding:1u 1u 1.2u;display:flex;flex-direction:column;align-items:center;gap:1.2u;background:linear-gradient(transparent,rgba(0,0,0,.25))}
.gm-skip-bo .sb-me.turn{background:linear-gradient(transparent,rgba(255,216,74,.18))}
.gm-skip-bo .sb-mrow{display:flex;align-items:flex-start;gap:3u}
.gm-skip-bo .sb-st.mine{--cw:7.4u;position:relative;width:var(--cw);cursor:pointer;border-radius:1u}
.gm-skip-bo .sb-md{display:flex;gap:1.4u}
.gm-skip-bo .sb-md .sb-dp{--cw:6.8u;position:relative;width:var(--cw);min-height:calc(var(--cw)*1.4);cursor:pointer;border-radius:1u}
.gm-skip-bo .sb-md .sb-dp .cas{position:absolute;left:0;right:0}
.gm-skip-bo .sb-md .sb-dp .slot{position:absolute;left:0;top:0}
.gm-skip-bo .sel .sbc{transform:translateY(-1u);box-shadow:0 0 0 .3u #ffd84a,0 0 1.6u #ffd84a}
.gm-skip-bo .sb-hand{display:flex;gap:1.1u;justify-content:center;min-height:10.7u;align-items:flex-start}
.gm-skip-bo .sb-hc{--cw:7.6u;position:relative;width:var(--cw);cursor:pointer;touch-action:none;transition:transform .12s}
.gm-skip-bo .sb-hc:hover{transform:translateY(-.5u)}
.gm-skip-bo .sb-hc kbd{display:none}
.gm-skip-bo .sb-wait{align-self:center;font:700 1.4t var(--sans);color:rgba(255,255,255,.55)}
.gm-skip-bo .sb-ghost{position:absolute;pointer-events:none;z-index:45;transform:rotate(4deg) scale(1.08);filter:drop-shadow(0 .8u 1u rgba(0,0,0,.4))}
.gm-skip-bo .sb-ghost .sbc,.gm-skip-bo .tb-fly .sbc{width:100%;height:100%;aspect-ratio:auto}
.gm-skip-bo .sb-logo{display:flex;justify-content:center;align-items:center;gap:.4u;margin:.2u 0 1.2u}
.gm-skip-bo .sb-logo span{display:grid;place-items:center;width:5.6u;height:7.8u;min-width:30px;border-radius:.9u;border:.35u solid #fff;font:900 4.4t var(--sans);color:#fff;-webkit-text-stroke:.35u #1d1d3a;paint-order:stroke fill;transform:rotate(var(--r));box-shadow:0 .5u 0 rgba(0,0,0,.3);animation:sblg 2.4s ease-in-out infinite alternate}
.gm-skip-bo .sb-logo span.b{background:linear-gradient(#4b98ff,#1a51bf)}.gm-skip-bo .sb-logo span.g{background:linear-gradient(#4fcf75,#1b843e)}.gm-skip-bo .sb-logo span.r{background:linear-gradient(#ff7662,#c2261b)}
.gm-skip-bo .sb-logo span:nth-child(odd){animation-delay:-1.2s}
.gm-skip-bo .sb-logo em{font:900 4t var(--sans);font-style:normal;color:#ffd84a}
@keyframes sblg{from{translate:0 -.3u}to{translate:0 .3u}}
.gm-skip-bo .tb.port .sb-root{padding:12u 1.4u .8u}
.gm-skip-bo .tb.port .sb-bar{top:2.6u;font-size:3.6t;padding:.8u 3.4u}
.gm-skip-bo .tb.port .sb-opps{flex-wrap:wrap;gap:1u}
.gm-skip-bo .tb.port .sb-op{flex:0 0 calc(33.3% - .7u);max-width:none;--cw:5.8u;padding:1.2u 1.1u 1.6u}
.gm-skip-bo .tb.port .sb-opps.n1 .sb-op,.gm-skip-bo .tb.port .sb-opps.n2 .sb-op{flex:0 0 calc(50% - .5u);--cw:8u}
.gm-skip-bo .tb.port .sb-opps.n1 .sb-op{flex-basis:60%}
.gm-skip-bo .tb.port .sb-on{font-size:3.3t;gap:1u;margin-bottom:1.2u}
.gm-skip-bo .tb.port .sb-on .av{width:5u;height:5u;font-size:2.8t}
.gm-skip-bo .tb.port .sb-hn{font-size:2.8t}
.gm-skip-bo .tb.port .sb-hn i{width:2u;height:2.8u}
.gm-skip-bo .tb.port .sb-dp em{font-size:2.4t}
.gm-skip-bo .tb.port .cnt{font-size:2.8t;min-width:4.6u;right:-1.2u;top:-1.2u}
.gm-skip-bo .tb.port label{font-size:2.6t;margin-top:1u}
.gm-skip-bo .tb.port .sb-hint{font-size:3.1t}
.gm-skip-bo .tb.port .sb-cen{gap:1.6u}
.gm-skip-bo .tb.port .sb-bps{gap:1.2u}
.gm-skip-bo .tb.port .sb-draw,.gm-skip-bo .tb.port .sb-bp{--cw:15.4u}.gm-skip-bo .tb.port .sb-cen{gap:1.2u}
.gm-skip-bo .tb.port .sb-me{margin:0 -1.4u -.8u;gap:2.4u;padding:2u 1.4u 2u}
.gm-skip-bo .tb.port .sb-mrow{gap:1.6u}
.gm-skip-bo .tb.port .sb-st.mine{--cw:15.4u}
.gm-skip-bo .tb.port .sb-md{gap:1.2u}
.gm-skip-bo .tb.port .sb-md .sb-dp{--cw:15.4u}
.gm-skip-bo .tb.port .sb-hand{gap:1.2u;min-height:24u}
.gm-skip-bo .tb.port .sb-hc{--cw:17.6u}
.gm-skip-bo .tb.port .sb-logo span{width:11u;height:15u;font-size:8t}
.gm-skip-bo .tb.port .sb-logo{gap:.8u}
`);

  const sbFits = (c, cnt) => c === 0 || c === cnt + 1;
  const sbKey = c => c || 13;

  function SkipBo(n, cfg) {
    const E = { n, over: null, ev: [], dl: 0 };
    const sn = cfg && cfg.stock === 'short' ? 10 : n <= 4 ? 30 : 20;
    const deck = [];
    for (let v = 1; v <= 12; v++) for (let i = 0; i < 12; i++) deck.push(v);
    for (let i = 0; i < 18; i++) deck.push(0);
    shuf(deck);
    E.draw = deck; E.stock = []; E.hand = []; E.disc = []; E.done = [];
    E.build = [[], [], [], []]; E.bc = [[], [], [], []];
    for (let p = 0; p < n; p++) { E.stock.push(E.draw.splice(-sn)); E.hand.push([]); E.disc.push([[], [], [], []]); }
    E.turn = R(n); E.round = 0;
    const sortH = p => E.hand[p].sort((a, b) => sbKey(a) - sbKey(b));
    const drawTo = (p, k) => {
      const got = [];
      while (got.length < k) {
        if (!E.draw.length) {
          if (!E.done.length) break;
          E.draw = shuf(E.done); E.done = []; E.ev.push({ k: 'reshuffle' });
        }
        got.push(E.draw.pop());
      }
      if (got.length) { E.hand[p].push(...got); sortH(p); E.ev.push({ k: 'draw', p, n: got.length, priv: { [p]: { cards: got } } }); }
    };
    const startTurn = () => {
      for (let g = 0; g <= n; g++) {
        if (g === n) {
          let w = 0;
          for (let q = 1; q < n; q++) if (E.stock[q].length < E.stock[w].length) w = q;
          E.over = { win: w, stalemate: true }; E.ev.push({ k: 'win', p: w });
          return;
        }
        drawTo(E.turn, 5 - E.hand[E.turn].length);
        E.ev.push({ k: 'turn', p: E.turn });
        if (E.hand[E.turn].length) return;
        E.turn = (E.turn + 1) % n;
      }
    };
    E.start = () => startTurn();
    E.start();
    E.who = () => E.over ? [] : [E.turn];
    E.tmo = () => 0;
    E.timeout = () => {};
    E.extend = () => {};
    E.takeEv = () => { const e = E.ev; E.ev = []; return e; };
    E.act = (p, a) => {
      if (E.over || p !== E.turn || !a) return false;
      if (a.t === 'play') {
        const to = a.to | 0;
        if (to < 0 || to > 3) return false;
        const pile = E.build[to];
        let c, ev = { k: 'play', p, src: a.src, to };
        if (a.src === 'hand') { ev.i = a.i | 0; c = E.hand[p][ev.i]; }
        else if (a.src === 'stock') c = E.stock[p][E.stock[p].length - 1];
        else if (a.src === 'disc') { ev.d = a.d | 0; const st = E.disc[p][ev.d]; if (!st) return false; c = st[st.length - 1]; }
        else return false;
        if (c === undefined || !sbFits(c, pile.length)) return false;
        if (a.src === 'hand') E.hand[p].splice(ev.i, 1);
        else if (a.src === 'stock') E.stock[p].pop();
        else E.disc[p][ev.d].pop();
        pile.push(pile.length + 1); E.bc[to].push(c);
        ev.c = c; ev.val = pile.length;
        E.ev.push(ev);
        if (pile.length === 12) {
          E.done.push(...E.bc[to]); E.build[to] = []; E.bc[to] = [];
          E.ev.push({ k: 'clear', to });
        }
        if (!E.stock[p].length) { E.over = { win: p }; E.ev.push({ k: 'win', p }); return true; }
        if (a.src === 'hand' && !E.hand[p].length) {
          drawTo(p, 5);
          if (!E.hand[p].length) { E.turn = (E.turn + 1) % n; startTurn(); }
        }
        return true;
      }
      if (a.t === 'disc') {
        const i = a.i | 0, d = a.to | 0;
        if (d < 0 || d > 3 || i < 0 || i >= E.hand[p].length) return false;
        const c = E.hand[p].splice(i, 1)[0];
        E.disc[p][d].push(c);
        E.ev.push({ k: 'disc', p, c, to: d, i });
        E.turn = (E.turn + 1) % n; E.round++;
        startTurn();
        return true;
      }
      return false;
    };
    E.view = s => ({
      n, turn: E.turn, over: E.over, drawN: E.draw.length, doneN: E.done.length,
      hand: E.hand[s].slice(), handN: E.hand.map(h => h.length),
      stockN: E.stock.map(x => x.length), stockTop: E.stock.map(x => x.length ? x[x.length - 1] : null),
      disc: E.disc.map(ds => ds.map(d => d.slice())),
      build: E.build.map((b, i) => ({ n: b.length, w: b.length ? E.bc[i][E.bc[i].length - 1] === 0 : false }))
    });
    E.fallback = p => ({ t: 'disc', i: 0, to: 0 });
    E.bot = (p, diff) => sbBot(E, p, diff);
    return E;
  }

  function sbPlan(counts, hand, disc, sTop, maxDepth) {
    let nodes = 0;
    const seen = new Set();
    const rec = (cnt, hd, ds, depth) => {
      if (cnt.some(c => sbFits(sTop, c))) return [];
      if (depth === 0 || nodes > 5000) return null;
      const key = depth + '|' + cnt.slice().sort().join(',') + '|' + hd.join(',') + '|' + ds.map(d => d.join('.')).join(';');
      if (seen.has(key)) return null;
      seen.add(key);
      nodes++;
      const opts = [];
      const hs = new Set();
      hd.forEach((c, i) => { if (!hs.has(c)) { hs.add(c); opts.push({ src: 'hand', i, c }); } });
      ds.forEach((d, j) => { if (d.length) opts.push({ src: 'disc', d: j, c: d[d.length - 1] }); });
      opts.sort((a, b) => (a.c === 0) - (b.c === 0));
      for (const o of opts) {
        const tried = new Set();
        for (let to = 0; to < 4; to++) {
          if (!sbFits(o.c, cnt[to]) || tried.has(cnt[to])) continue;
          tried.add(cnt[to]);
          const c2 = cnt.slice(); c2[to] = c2[to] + 1 === 12 ? 0 : c2[to] + 1;
          let h2 = hd, d2 = ds;
          if (o.src === 'hand') { h2 = hd.slice(); h2.splice(o.i, 1); } else { d2 = ds.map(x => x.slice()); d2[o.d].pop(); }
          const r = rec(c2, h2, d2, depth - 1);
          if (r) return [{ src: o.src, i: o.i, d: o.d, c: o.c, to }, ...r];
        }
      }
      return null;
    };
    for (let d = 1; d <= maxDepth; d++) { seen.clear(); const r = rec(counts, hand, disc, d); if (r && r.length) return r; }
    return null;
  }

  function sbBot(E, p, diff) {
    const counts = E.build.map(b => b.length), hand = E.hand[p], disc = E.disc[p];
    const st = E.stock[p], sTop = st[st.length - 1];
    const play = (src, c, to, i, d) => ({ t: 'play', src, to, i, d });
    const bestPile = c => {
      const ok = counts.map((n, j) => j).filter(j => sbFits(c, counts[j]));
      if (!ok.length) return -1;
      return c === 0 ? ok.sort((a, b) => counts[b] - counts[a])[0] : ok[0];
    };
    const sp = bestPile(sTop);
    if (sp >= 0) return play('stock', sTop, sp);
    const easy = diff === 'Easy';
    {
      const plan = sbPlan(counts, hand, disc.map(d => d.slice()), sTop, diff === 'Hard' ? 6 : easy ? 1 : 2);
      if (plan) { const m = plan[0]; return play(m.src, m.c, m.to, m.i, m.d); }
    }
    const opp = [];
    for (let o = 0; o < E.n; o++) if (o !== p) opp.push(E.stock[o][E.stock[o].length - 1]);
    const cands = [];
    const consider = (src, c, i, d) => {
      for (let to = 0; to < 4; to++) {
        if (!sbFits(c, counts[to])) continue;
        if (c === 0 && !(src === 'hand' && hand.length === 1)) continue;
        let sc = (src === 'disc' ? 3 : 2) + (src === 'hand' && hand.length === 1 ? 6 : 0);
        const nc = counts[to] + 1;
        if (nc < 12 && opp.some(o => o === nc + 1)) sc -= diff === 'Hard' ? 2.5 : 0;
        if (nc === 12) sc += 2;
        if (diff === 'Hard' && sTop) sc += counts[to] < sTop ? (nc < sTop ? 3 : 4) : -1.5;
        if (src === 'disc' && disc[d].length > 1) sc += 1;
        cands.push({ sc: sc + Math.random() * .5, mv: play(src, c, to, i, d) });
      }
    };
    const seenC = new Set();
    hand.forEach((c, i) => { if (!seenC.has(c)) { seenC.add(c); consider('hand', c, i); } });
    disc.forEach((d, j) => { if (d.length) consider('disc', d[d.length - 1], 0, j); });
    cands.sort((a, b) => b.sc - a.sc);
    if (easy) { const ok = cands.filter(c => c.sc > 0); if (ok.length && Math.random() < .8) return pick(ok).mv; }
    else if (cands.length && cands[0].sc > 0) return cands[0].mv;
    const need = new Set();
    if (sTop) {
      for (let to = 0; to < 4; to++) if (counts[to] < sTop) for (let v = counts[to] + 1; v <= Math.min(12, sTop); v++) need.add(v);
    }
    let best = null;
    hand.forEach((c, i) => {
      for (let d = 0; d < 4; d++) {
        const stk = disc[d], top = stk.length ? stk[stk.length - 1] : null;
        let sc = 0;
        if (c === 0) sc -= 60;
        if (need.has(c)) sc -= 14;
        if (top === null) sc += 4 + c * .1;
        else if (top === c + 1) sc += 9;
        else if (top === c) sc += 6;
        else if (top > c) sc += 2 - (top - c) * .3;
        else sc -= 3 + (c - top) * 1.2;
        if (stk.length >= 6) sc -= 3;
        if (diff === 'Hard' && top !== null && need.has(top)) sc -= 8;
        if (diff === 'Hard' && top !== null && top < c) sc -= 3;
        if (easy) sc = sc * .5 + Math.random() * 6;
        sc += Math.random() * .4;
        if (!best || sc > best.sc) best = { sc, mv: { t: 'disc', i, to: d } };
      }
    });
    return best ? best.mv : E.fallback(p);
  }

  const SB_COL = v => v === 0 ? 'w' : v <= 4 ? 'b' : v <= 8 ? 'g' : 'r';
  const sbCard = (v, extra) => v === 0
    ? `<div class="sbc w${extra ? ' ' + extra : ''}"><div class="f"><u>SKIP</u><u>BO</u><s>&#9733;</s></div></div>`
    : `<div class="sbc ${SB_COL(v)}${extra ? ' ' + extra : ''}"><div class="f"><i>${v}</i><b>${v}</b><i class="r">${v}</i></div></div>`;
  const sbBack = extra => `<div class="sbc bk${extra ? ' ' + extra : ''}"><div class="f"><s></s></div></div>`;

  const sbUI = h => {
    const api = h.api;
    let V = null, sel = null, drag = null, statusMsg = '', info = null;
    const tgt = [];
    const root = h.board;
    root.classList.add('sb-root');

    const myCard = () => {
      if (!sel || !V) return undefined;
      if (sel.src === 'hand') return V.hand[sel.i];
      if (sel.src === 'stock') return V.stockTop[info.seat];
      const d = V.disc[info.seat][sel.d]; return d[d.length - 1];
    };
    const myTurn = () => V && !V.over && V.turn === info.seat;

    function discHTML(p, j, mine) {
      const st = V.disc[p][j], n = st.length;
      const cls = 'sb-dp' + (mine && sel && sel.src === 'hand' && myTurn() ? ' tgt' : '') + (mine && sel && sel.src === 'disc' && sel.d === j ? ' sel' : '');
      let inner = '';
      if (!n) inner = '<div class="slot"></div>';
      else if (mine) {
        const vis = st.slice(-4);
        inner = vis.map((c, i) => `<div class="cas" style="top:calc(var(--cw)*${(i * .3).toFixed(2)})">${sbCard(c, i === vis.length - 1 ? 'top' : '')}</div>`).join('') + (n > 4 ? `<em>${n}</em>` : '');
      } else {
        inner = (n > 1 ? `<div class="cas under"></div>` : '') + sbCard(st[n - 1]);
        if (n > 1) inner += `<em>${n}</em>`;
      }
      return `<div class="${cls}" data-k="d${p}_${j}" ${mine ? `data-drop="d${j}" data-src="disc" data-d="${j}"` : ''} style="${mine && n > 1 ? `height:calc(var(--cw)*${(1.4 + (Math.min(n, 4) - 1) * .3).toFixed(2)})` : ''}">${inner}</div>`;
    }

    function render() {
      if (!V || !info) return;
      const me = info.seat, n = info.n, v = V;
      const order = []; for (let k = 1; k < n; k++) order.push((me + k) % n);
      const turnName = v.turn === me ? 'Your turn' : info.names[v.turn] + (info.bot[v.turn] ? ' is thinking…' : ' is playing…');
      const opps = order.map(p => {
        const top = v.stockTop[p];
        return `<div class="sb-op${v.turn === p && !v.over ? ' turn' : ''}" data-k="p${p}"><div class="sb-on">${avatar(info.names[p], p)}<b>${esc(info.names[p])}</b><span class="sb-hn" data-k="oh${p}">${v.handN[p]}<i></i></span></div>
<div class="sb-or"><div class="sb-st" data-k="s${p}">${top === null ? '<div class="slot"></div>' : sbCard(top)}<span class="cnt">${v.stockN[p]}</span></div><div class="sb-od">${[0, 1, 2, 3].map(j => discHTML(p, j, false)).join('')}</div></div></div>`;
      }).join('');
      const c = myCard();
      const mid = v.build.map((b, j) => {
        const ok = sel && myTurn() && sbFits(c, b.n);
        return `<div class="sb-bp${ok ? ' tgt' : ''}" data-k="b${j}" data-drop="b${j}">${b.n ? `<div class="under"></div>` + sbCard(b.n, b.w ? 'wd' : '') : '<div class="slot">1</div>'}<label>${b.n ? 'next ' + (b.n + 1) : 'start'}</label></div>`;
      }).join('');
      const top = v.stockTop[me];
      const hand = !v.hand.length ? `<div class="sb-wait">${v.turn === me ? '' : 'Your hand fills up at the start of your turn.'}</div>` : v.hand.map((c, i) => `<div class="sb-hc${sel && sel.src === 'hand' && sel.i === i ? ' sel' : ''}" data-k="h${i}" data-src="hand" data-i="${i}">${sbCard(c)}<kbd>${i + 1}</kbd></div>`).join('');
      root.innerHTML = `<div class="sb-bar${v.turn === me && !v.over ? ' me' : ''}">${esc(turnName)}</div>
<div class="sb-opps n${order.length}">${opps}</div>
<div class="sb-mid"><div class="sb-hint">${myTurn() ? (sel ? 'Tap a glowing pile, or discard a hand card to end your turn.' : 'Pick a card, then a pile. Discard a hand card to end your turn.') : '&nbsp;'}</div><div class="sb-cen"><div class="sb-draw" data-k="dk"><div class="pile">${sbBack()}</div><span class="cnt">${v.drawN}</span><label>draw</label></div><div class="sb-bps">${mid}</div></div></div>
<div class="sb-me${v.turn === me && !v.over ? ' turn' : ''}"><div class="sb-mrow"><div class="sb-st mine${sel && sel.src === 'stock' ? ' sel' : ''}" data-k="s${me}" data-src="stock">${top === null ? '<div class="slot"></div>' : sbCard(top)}<span class="cnt">${v.stockN[me]}</span><label>stock</label></div>
<div class="sb-md">${[0, 1, 2, 3].map(j => discHTML(me, j, true)).join('')}</div></div><div class="sb-hand">${hand}</div></div>`;
      h.rd();
    }

    function select(s) {
      if (!myTurn()) return;
      if (sel && sel.src === s.src && sel.i === s.i && sel.d === s.d) { sel = null; render(); return; }
      if (s.src === 'disc' && !V.disc[info.seat][s.d].length) return;
      sel = s; h.snd('tap'); render();
    }
    function dropOn(drop) {
      if (!sel || !myTurn()) return false;
      let a;
      if (drop.startsWith('b')) a = { t: 'play', src: sel.src, i: sel.i, d: sel.d, to: +drop.slice(1) };
      else if (sel.src === 'hand') a = { t: 'disc', i: sel.i, to: +drop.slice(1) };
      else return false;
      if (a.t === 'play' && !sbFits(myCard(), V.build[a.to].n)) { h.snd('bad'); h.shake(h.q('b' + a.to), 4, 260); return false; }
      sel = null;
      const ok = h.send(a);
      if (!ok) { h.snd('bad'); render(); }
      return ok;
    }
    function autoPlay() {
      const c = myCard(); if (c === undefined) return;
      const ok = V.build.map((b, j) => j).filter(j => sbFits(c, V.build[j].n));
      if (!ok.length) { h.snd('bad'); return; }
      const to = c === 0 ? ok.sort((a, b) => V.build[b].n - V.build[a].n)[0] : ok[0];
      dropOn('b' + to);
    }

    api.on(root, 'click', e => {
      if (drag && drag.moved) return;
      const s = e.target.closest('[data-src]');
      if (s && root.contains(s)) {
        const o = { src: s.dataset.src, i: s.dataset.i !== undefined ? +s.dataset.i : undefined, d: s.dataset.d !== undefined ? +s.dataset.d : undefined };
        if (sel && o.src === 'disc' && sel.src === 'hand') { dropOn('d' + o.d); return; }
        if (sel && sel.src === o.src && sel.i === o.i && sel.d === o.d) { autoPlay(); return; }
        select(o); return;
      }
      const d = e.target.closest('[data-drop]');
      if (d && sel) dropOn(d.dataset.drop);
      else if (sel) { sel = null; render(); }
    });
    api.on(root, 'pointerdown', e => {
      if (e.button) return;
      const s = e.target.closest('[data-src]');
      if (!s || !myTurn()) return;
      drag = { s, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, ghost: null };
    });
    api.on(window, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
        drag.moved = true;
        const o = { src: drag.s.dataset.src, i: drag.s.dataset.i !== undefined ? +drag.s.dataset.i : undefined, d: drag.s.dataset.d !== undefined ? +drag.s.dataset.d : undefined };
        if (o.src === 'disc' && !V.disc[info.seat][o.d].length) { drag = null; return; }
        sel = o; render();
        const card = (root.querySelector(`[data-src="${o.src}"]${o.i !== undefined ? `[data-i="${o.i}"]` : ''}${o.d !== undefined ? `[data-d="${o.d}"]` : ''}`) || drag.s);
        const r = card.getBoundingClientRect(), ib = root.getBoundingClientRect(), k = ib.width / root.offsetWidth || 1;
        const g = document.createElement('div'); g.className = 'sb-ghost';
        g.innerHTML = sbCard(myCard());
        g.style.cssText = `width:${Math.min(r.width, 9 * ib.width / 100) / k}px;height:${Math.min(r.width, 9 * ib.width / 100) / k * 1.4}px`;
        root.append(g); drag.ghost = g; drag.k = k;
        const sc = root.querySelector('.sel'); if (sc) sc.style.opacity = '.35';
      }
      const ib = root.getBoundingClientRect(), g = drag.ghost;
      g.style.left = (e.clientX - ib.left) / drag.k - g.offsetWidth / 2 + 'px';
      g.style.top = (e.clientY - ib.top) / drag.k - g.offsetHeight / 2 + 'px';
    });
    const endDrag = e => {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      const d = drag;
      if (d.moved && d.ghost) {
        d.ghost.style.display = 'none';
        const el = e ? document.elementFromPoint(e.clientX, e.clientY) : null;
        d.ghost.remove();
        const t = el && el.closest ? el.closest('[data-drop]') : null;
        if (!(t && dropOn(t.dataset.drop))) { if (sel) { sel = null; } render(); }
        setTimeout(() => { drag = null; }, 0);
      } else drag = null;
    };
    api.on(window, 'pointerup', endDrag);
    api.on(window, 'pointercancel', endDrag);

    function key(e) {
      if (!myTurn()) return;
      const k = e.key.toLowerCase();
      if (/^[1-5]$/.test(k)) { if (V.hand[+k - 1] !== undefined) select({ src: 'hand', i: +k - 1 }); e.preventDefault(); }
      else if (k === 's') { select({ src: 'stock' }); e.preventDefault(); }
      else if (k === 'enter' || k === ' ') { if (sel) autoPlay(); e.preventDefault(); }
      else if (k === 'backspace') { sel = null; render(); }
      else if ('zxcv'.includes(k) && k.length === 1 && sel) { dropOn('b' + 'zxcv'.indexOf(k)); }
      else if ('qwer'.includes(k) && k.length === 1) {
        const j = 'qwer'.indexOf(k);
        if (sel && sel.src === 'hand') dropOn('d' + j); else select({ src: 'disc', d: j });
      }
    }

    function flights(es, old, snaps, first) {
      const me = info.seat;
      let t = 0;
      const step = 360;
      for (const e of es) {
        if (e.k === 'draw') {
          const mine = e.p === me;
          if (mine) {
            const prev = first ? [] : old.hand.slice(), idx = [];
            V.hand.forEach((c, i) => { const j = prev.indexOf(c); if (j >= 0) prev.splice(j, 1); else idx.push(i); });
            idx.forEach((i, m) => { h.fly({ from: snaps.dk, to: 'h' + i, html: sbBack(), hold: 'h' + i, delay: t + m * 90, dur: 380, done: () => { const el = h.q('h' + i); if (el && el.animate) el.animate([{ transform: 'rotateY(80deg) scale(1.06)' }, { transform: 'none' }], { duration: 200 }); } }); });
            if (idx.length) { for (let m = 0; m < idx.length; m++) setTimeout(() => h.snd('deal'), t + m * 90); t += idx.length * 90 + 120; }
          } else {
            for (let m = 0; m < Math.min(e.n, 5); m++) { h.fly({ from: snaps.dk, to: 'oh' + e.p, html: sbBack(), cls: 'sb-sm', delay: t + m * 70, dur: 340 }); }
            setTimeout(() => h.snd('deal'), t);
            t += 140;
          }
        } else if (e.k === 'play' || e.k === 'disc') {
          let from;
          if (e.k === 'disc') from = e.p === me ? snaps['h' + e.i] : snaps['oh' + e.p];
          else from = e.src === 'hand' ? (e.p === me ? snaps['h' + e.i] : snaps['oh' + e.p]) : e.src === 'stock' ? snaps['s' + e.p] : snaps['d' + e.p + '_' + e.d];
          const to = e.k === 'disc' ? 'd' + e.p + '_' + e.to : 'b' + e.to;
          const html = e.k === 'disc' ? sbCard(e.c) : sbCard(e.val, e.c === 0 ? 'wd' : '');
          const fc = e.k === 'play' && e.p === me && e.i !== undefined && drag === null ? null : null;
          const tt = t;
          h.fly({ from, to, html, hold: to, delay: tt, dur: 420, r0: e.p === me ? 0 : R(20) - 10, r1: e.k === 'disc' ? R(10) - 5 : 0, done: () => { h.snd('card'); } });
          if (e.k === 'play') {
            const clr = es.find(x => x.k === 'clear' && x.to === e.to);
            if (clr) setTimeout(() => { h.burst(h.q('b' + e.to), 26, ['#ffd84a', '#ff6a58', '#43c06a', '#3f8cff', '#fff'], { speed: 110, size: 9 }); h.snd('clear'); }, tt + 440);
          }
          t += step;
        } else if (e.k === 'reshuffle') { setTimeout(() => h.snd('shuffle'), t); t += 300; }
        else if (e.k === 'turn' && e.p === me) setTimeout(() => h.snd('tick'), Math.max(0, t));
        else if (e.k === 'win') {
          setTimeout(() => { const el = h.q('s' + e.p) || h.q('p' + e.p); h.burst(el, 50, ['#ffd84a', '#ff6a58', '#43c06a', '#3f8cff', '#f15bb5'], { speed: 180, size: 11, dur: 1100 }); }, t + 300);
        }
      }
    }

    return {
      start(inf) { info = inf; V = null; sel = null; drag = null; root.innerHTML = ''; },
      clear() { root.innerHTML = ''; V = null; },
      layout() { render(); },
      refresh() { render(); },
      key,
      update(v, es, first) {
        const old = V || { hand: [] };
        const snaps = {};
        const me = info.seat;
        snaps.dk = h.rect('dk');
        for (const e of es) {
          if (e.k === 'play') { const k = e.src === 'hand' ? (e.p === me ? 'h' + e.i : 'oh' + e.p) : e.src === 'stock' ? 's' + e.p : 'd' + e.p + '_' + e.d; snaps[k] = snaps[k] || h.rect(k); }
          else if (e.k === 'disc') { const k = e.p === me ? 'h' + e.i : 'oh' + e.p; snaps[k] = snaps[k] || h.rect(k); }
        }
        V = v;
        if (sel) {
          if (!myTurn()) sel = null;
          else if (sel.src === 'hand' && sel.i >= v.hand.length) sel = null;
        }
        render();
        flights(es, old, snaps, first);
      }
    };
  };

  const SB_RULES = `<p>Be the first to play every card from your <b>stock pile</b>. Build the four centre piles in order from 1 up to 12, using hand cards, the top of your stock and the top of your discard piles.</p>
<h4>Your turn</h4>
<p>Start with five cards (you draw back up to five). Play any number of cards, in any order, from your hand, your stock top, or the top of any of your four discard piles. A centre pile must go 1, 2, 3 ... 12. When it reaches 12 it is cleared away. Play all five hand cards and you draw five more and keep going.</p>
<p>Your turn ends when you <b>discard one hand card</b> onto any of your four discard piles. You may stack discards in any order; only the top card can be played.</p>
<h4>Skip-Bo cards</h4>
<p>The 18 Skip-Bo cards are wild. Play one to stand in for the next number on any centre pile.</p>
<h4>Winning</h4>
<p>Play your last stock card and you win. With 2-4 players the stock is 30 cards, with 5-6 players it is 20.</p>
<h4>Controls</h4>
<p>Tap or click a card then a pile, or drag it. Tap a selected card again to play it on the first pile it fits. Keys: <b>1</b>-<b>5</b> hand, <b>S</b> stock, <b>Z X C V</b> centre piles, <b>Q W E R</b> discard piles, <b>Enter</b> auto-play.</p>`;

  const SB_LOGO = `<div class="sb-logo">${'SKIP'.split('').map((c, i) => `<span class="${['b', 'g', 'r', 'b'][i]}" style="--r:${[-8, 4, -3, 7][i]}deg">${c}</span>`).join('')}<em>-</em>${'BO'.split('').map((c, i) => `<span class="${['g', 'r'][i]}" style="--r:${[-5, 6][i]}deg">${c}</span>`).join('')}</div>`;

  const SBX = {
    id: 'skip-bo', title: 'Skip-Bo', min: 2, max: 6, defBots: 2, defOnline: 4,
    logo: SB_LOGO, tag: 'Empty your stock pile first. Build 1 to 12, discard to end your turn.',
    rules: SB_RULES,
    extra: [{ k: 'stock', t: 'Stock pile', sub: 'Cards to get rid of', vals: ['std', 'short'], labels: ['Standard', 'Short (10)'] }],
    optDef: { stock: 'std' },
    create: (n, cfg) => SkipBo(n, cfg),
    botDelay: (e, s, d) => (d === 'Easy' ? 900 : 700) + R(500),
    ui: sbUI,
    stats: (v, info) => `<table class="tb-tbl">${v.stockN.map((c, i) => [i, c]).sort((a, b) => a[1] - b[1]).map(([i, c]) => `<tr class="${i === v.over.win ? 'win' : ''}"><td>${esc(info.names[i])}</td><td>${c ? c + ' left in stock' : 'Stock cleared'}</td></tr>`).join('')}</table>`
  };

  Ameplay.register({
    id: 'skip-bo',
    title: 'Skip-Bo',
    category: 'Board',
    tint: '#1f6fbf',
    blurb: 'Race to empty your stock pile. Build 1 to 12 in the middle, use wilds, discard to end your turn.',
    help: 'Tap a card then a pile (or drag it) · tap a selected card again to auto-play · discard a hand card to end your turn · <kbd>1</kbd>-<kbd>5</kbd> hand · <kbd>S</kbd> stock · <kbd>Z</kbd><kbd>X</kbd><kbd>C</kbd><kbd>V</kbd> piles',
    better: 'high',
    width: 960,
    format: v => v + (v === 1 ? ' win' : ' wins'),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="24" height="34" rx="4" transform="rotate(-10 20 31)"/><rect x="22" y="12" width="24" height="34" rx="4"/><rect x="36" y="16" width="24" height="34" rx="4" transform="rotate(10 48 33)"/><path d="M34 22v18M27 31h14"/></svg>',
    _t: { SkipBo, sbBot, sbPlan },
    css: BASE('skip-bo') + SB_CSS,
    mount: table(SBX)
  });

})();
