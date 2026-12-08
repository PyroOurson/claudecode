
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = 'Nunito, "Arial Rounded MT Bold", system-ui, sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeBack = t => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tr = (s, o) => { const g = typeof window !== 'undefined' && window.gpI18n; return g ? g.t(s, o) : o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const RK = id => id % 13 + 1;
  const ST = id => (id / 13) | 0;
  const RL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const RED = '#d4272d', BLK = '#15161d';
  const suitCol = s => s === 1 || s === 2 ? RED : BLK;
  const deck52 = () => [...Array(52).keys()];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const NAMES = ['Rosa', 'Theo', 'Kai', 'Mila', 'Otto', 'Jade', 'Leo', 'Nora', 'Ivy', 'Finn', 'Zoe', 'Hugo'];
  const AVC = ['#e8553d', '#f2a93b', '#3fae6a', '#3a8fe0', '#8d5fd3', '#e05a9c', '#2fb5b0', '#7c8a99'];
  const SKIN = ['#f6d1b0', '#e9b58f', '#c98f66', '#8e5a3c', '#f2c6a0', '#d9a07a', '#fbdcc0', '#a8704c'];
  const HAIR = ['#3b2a20', '#1c1c24', '#b5651d', '#e1b04a', '#7a3b2e', '#5a5a66', '#2a1a4a', '#c8c8d0'];
  const ICON_MENU = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';

  function suitPath(x, s, z) {
    x.beginPath();
    if (s === 1) {
      x.moveTo(0, .5 * z);
      x.bezierCurveTo(-.95 * z, -.08 * z, -.42 * z, -.68 * z, 0, -.2 * z);
      x.bezierCurveTo(.42 * z, -.68 * z, .95 * z, -.08 * z, 0, .5 * z);
    } else if (s === 2) {
      x.moveTo(0, -.56 * z); x.lineTo(.4 * z, 0); x.lineTo(0, .56 * z); x.lineTo(-.4 * z, 0);
    } else if (s === 0) {
      x.moveTo(0, -.52 * z);
      x.bezierCurveTo(-1.0 * z, .08 * z, -.46 * z, .66 * z, 0, .22 * z);
      x.bezierCurveTo(.46 * z, .66 * z, 1.0 * z, .08 * z, 0, -.52 * z);
      x.moveTo(-.04 * z, .16 * z); x.quadraticCurveTo(-.05 * z, .42 * z, -.24 * z, .54 * z);
      x.lineTo(.24 * z, .54 * z); x.quadraticCurveTo(.05 * z, .42 * z, .04 * z, .16 * z);
    } else {
      const c = (cx, cy, r) => { x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, TAU); };
      c(0, -.27 * z, .23 * z); c(-.27 * z, .06 * z, .23 * z); c(.27 * z, .06 * z, .23 * z); c(0, -.02 * z, .2 * z);
      x.moveTo(-.04 * z, .1 * z); x.quadraticCurveTo(-.05 * z, .4 * z, -.24 * z, .54 * z);
      x.lineTo(.24 * z, .54 * z); x.quadraticCurveTo(.05 * z, .4 * z, .04 * z, .1 * z);
    }
    x.closePath();
  }
  function rrPath(x, cx, cy, w, h, r) { x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, r); }

  const PIPS = {
    2: [[1, 0], [1, 1]],
    3: [[1, 0], [1, .5], [1, 1]],
    4: [[0, 0], [2, 0], [0, 1], [2, 1]],
    5: [[0, 0], [2, 0], [1, .5], [0, 1], [2, 1]],
    6: [[0, 0], [2, 0], [0, .5], [2, .5], [0, 1], [2, 1]],
    7: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [0, 1], [2, 1]],
    8: [[0, 0], [2, 0], [1, .25], [0, .5], [2, .5], [1, .75], [0, 1], [2, 1]],
    9: [[0, 0], [2, 0], [0, 1 / 3], [2, 1 / 3], [1, .5], [0, 2 / 3], [2, 2 / 3], [0, 1], [2, 1]],
    10: [[0, 0], [2, 0], [1, 1 / 6], [0, 1 / 3], [2, 1 / 3], [0, 2 / 3], [2, 2 / 3], [1, 5 / 6], [0, 1], [2, 1]]
  };

  function drawCourt(x, r, s, cw, ch) {
    const red = s === 1 || s === 2, main = red ? '#c8322e' : '#26325c', alt = red ? '#f0b53d' : '#d9a52d';
    const fw = cw * .62, fh = ch * .7;
    x.save();
    x.fillStyle = '#fdf4dd'; x.strokeStyle = suitCol(s); x.lineWidth = Math.max(1, cw * .012);
    x.beginPath(); x.rect(-fw / 2, -fh / 2, fw, fh); x.fill(); x.stroke();
    x.beginPath(); x.rect(-fw / 2, -fh / 2, fw, fh); x.clip();
    x.fillStyle = red ? 'rgba(210,50,45,.07)' : 'rgba(40,50,95,.07)';
    x.fillRect(-fw / 2, -fh / 2, fw, fh / 2);
    for (let h = 0; h < 2; h++) {
      x.save();
      if (h) x.rotate(Math.PI);
      x.translate(0, -fh * .25);
      const u = cw / 100;
      x.fillStyle = main;
      x.beginPath(); x.moveTo(-27 * u, 26 * u); x.quadraticCurveTo(-26 * u, 6 * u, -9 * u, 3 * u); x.lineTo(9 * u, 3 * u); x.quadraticCurveTo(26 * u, 6 * u, 27 * u, 26 * u); x.closePath(); x.fill();
      x.fillStyle = alt; x.beginPath(); x.moveTo(-4 * u, 3 * u); x.lineTo(4 * u, 3 * u); x.lineTo(0, 26 * u); x.closePath(); x.fill();
      x.fillStyle = alt; x.fillRect(-27 * u, 20 * u, 54 * u, 3.4 * u);
      x.fillStyle = '#f2cba2'; x.beginPath(); x.arc(0, -6 * u, 10.5 * u, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1 * u;
      x.beginPath(); x.arc(-3.8 * u, -7 * u, 1 * u, 0, TAU); x.arc(3.8 * u, -7 * u, 1 * u, 0, TAU); x.fillStyle = '#222'; x.fill();
      x.beginPath(); x.arc(0, -3 * u, 3.4 * u, .2, Math.PI - .2); x.stroke();
      if (r === 13) {
        x.fillStyle = '#6a4a2a'; x.beginPath(); x.moveTo(-9 * u, -3 * u); x.quadraticCurveTo(0, 14 * u, 9 * u, -3 * u); x.quadraticCurveTo(0, 6 * u, -9 * u, -3 * u); x.fill();
        x.fillStyle = alt; x.beginPath(); x.moveTo(-11 * u, -14 * u); x.lineTo(-11 * u, -24 * u); x.lineTo(-5.5 * u, -18 * u); x.lineTo(0, -26 * u); x.lineTo(5.5 * u, -18 * u); x.lineTo(11 * u, -24 * u); x.lineTo(11 * u, -14 * u); x.closePath(); x.fill();
        x.strokeStyle = '#a97910'; x.stroke();
      } else if (r === 12) {
        x.fillStyle = '#7b4a24'; x.beginPath(); x.moveTo(-11.5 * u, -8 * u); x.quadraticCurveTo(-13 * u, -22 * u, 0, -20 * u); x.quadraticCurveTo(13 * u, -22 * u, 11.5 * u, -8 * u); x.lineTo(12 * u, 6 * u); x.lineTo(8 * u, 4 * u); x.lineTo(8 * u, -9 * u); x.quadraticCurveTo(0, -14 * u, -8 * u, -9 * u); x.lineTo(-8 * u, 4 * u); x.lineTo(-12 * u, 6 * u); x.closePath(); x.fill();
        x.fillStyle = alt; x.beginPath(); x.moveTo(-8 * u, -17 * u); x.lineTo(-8 * u, -23 * u); x.lineTo(-3 * u, -19 * u); x.lineTo(0, -25 * u); x.lineTo(3 * u, -19 * u); x.lineTo(8 * u, -23 * u); x.lineTo(8 * u, -17 * u); x.closePath(); x.fill();
      } else {
        x.fillStyle = main; x.beginPath(); x.moveTo(-12 * u, -10 * u); x.quadraticCurveTo(0, -30 * u, 12 * u, -10 * u); x.lineTo(14 * u, -8 * u); x.lineTo(-14 * u, -8 * u); x.closePath(); x.fill();
        x.fillStyle = alt; x.fillRect(-14 * u, -10 * u, 28 * u, 2.4 * u);
        x.strokeStyle = alt; x.lineWidth = 2 * u; x.beginPath(); x.moveTo(8 * u, -15 * u); x.quadraticCurveTo(22 * u, -26 * u, 20 * u, -8 * u); x.stroke();
      }
      x.fillStyle = suitCol(s); x.save(); x.translate(-18 * u, 14 * u); suitPath(x, s, 9 * u); x.fill(); x.restore();
      x.restore();
    }
    x.restore();
  }

  function drawFace(x, id, cw, ch) {
    const r = RK(id), s = ST(id), col = suitCol(s);
    x.fillStyle = '#fff'; x.strokeStyle = 'rgba(30,30,50,.28)'; x.lineWidth = 1;
    rrPath(x, 0, 0, cw, ch, cw * .09); x.fill(); x.stroke();
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle';
    const fs = cw * (r === 10 ? .22 : .26);
    for (let k = 0; k < 2; k++) {
      x.save();
      if (k) x.rotate(Math.PI);
      x.translate(-cw / 2 + cw * .15, -ch / 2 + ch * .1);
      x.font = `900 ${fs}px ${FONT}`; x.fillText(RL[r], 0, 0);
      x.translate(0, cw * .2 + ch * .015); suitPath(x, s, cw * .17); x.fill();
      x.restore();
    }
    if (r >= 11) drawCourt(x, r, s, cw, ch);
    else if (r === 1) { x.save(); suitPath(x, s, s === 0 ? cw * .62 : cw * .54); x.fill(); x.restore(); }
    else {
      const colX = [-cw * .2, 0, cw * .2], y0 = -ch * .29, y1 = ch * .29, z = cw * .21;
      for (const [c, rw] of PIPS[r]) {
        x.save(); x.translate(colX[c], lerp(y0, y1, rw));
        if (rw > .5) x.rotate(Math.PI);
        suitPath(x, s, z); x.fill(); x.restore();
      }
    }
  }

  function drawBack(x, cw, ch, c1, c2) {
    x.fillStyle = '#fff'; x.strokeStyle = 'rgba(30,30,50,.3)'; x.lineWidth = 1;
    rrPath(x, 0, 0, cw, ch, cw * .09); x.fill(); x.stroke();
    const m = cw * .07;
    rrPath(x, 0, 0, cw - m * 2, ch - m * 2, cw * .05);
    const g = x.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
    g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill();
    x.save(); x.clip();
    x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = Math.max(1, cw * .018);
    const st = cw * .14;
    for (let i = -ch; i < cw + ch; i += st) {
      x.beginPath(); x.moveTo(-cw / 2 + i, -ch / 2); x.lineTo(-cw / 2 + i - ch, ch / 2); x.stroke();
      x.beginPath(); x.moveTo(-cw / 2 + i - ch, -ch / 2); x.lineTo(-cw / 2 + i, ch / 2); x.stroke();
    }
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = Math.max(1, cw * .02);
    rrPath(x, 0, 0, cw - m * 3.2, ch - m * 3.2, cw * .04); x.stroke();
    x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(0, 0, cw * .24, cw * .24, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? cw * .08 : cw * .19; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    x.closePath(); x.fill();
  }

  function Core(root, api, c) {
    api.on(root, 'contextmenu', e => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
    const K = { api, root, W: c.W, H: c.H, port: false, dpr: 1, t: 0, cw: 84, ch: 118, shake: 0, frame: null, onFit: null, back: c.back || ['#2457b8', '#102e6b'] };
    const wrap = document.createElement('div'); wrap.className = 'cg-wrap';
    const cv = document.createElement('canvas');
    const ui = document.createElement('div'); ui.className = 'cg-ui';
    const pane = document.createElement('div'); pane.className = 'cg-pane'; pane.hidden = true;
    const netEl = document.createElement('div'); netEl.className = 'cg-net'; netEl.hidden = true; netEl.innerHTML = '<i></i><span>Online</span>';
    ui.append(netEl, pane); wrap.append(cv, ui); root.append(wrap);
    const ctx = cv.getContext('2d');
    Object.assign(K, { wrap, cv, ui, pane, ctx, netEl });
    const opt = Object.assign({}, c.defaults || {}, api.load() || {});
    K.opt = opt;
    K.saveOpt = () => api.save(opt);

    let ac = null, master = null, noiseB = null;
    const audio = () => {
      if (api.muted) return null;
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        try { ac = new A(); } catch (e) { return null; }
        master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
        noiseB = ac.createBuffer(1, ac.sampleRate >> 1, ac.sampleRate);
        const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const nz = (t, dur, f, q, vol, f2, type) => {
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noiseB; bp.type = type || 'bandpass'; bp.frequency.setValueAtTime(f, t); if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur); bp.Q.value = q;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(bp); bp.connect(g); g.connect(master); s.start(t, Math.random() * .3); s.stop(t + dur + .02);
    };
    const tn = (t, dur, type, f0, f1, vol) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
    };
    K.sfx = (k, d) => {
      if (!audio()) return;
      const t = ac.currentTime + .005 + (d || 0);
      try {
        if (k === 'card') { nz(t, .08, 2600, .8, .42); nz(t, .05, 700, 1, .22); }
        else if (k === 'deal') nz(t, .05, 3400, 1.2, .22);
        else if (k === 'draw') nz(t, .14, 1500, .9, .28, 3800);
        else if (k === 'flip') { nz(t, .06, 3000, 1.1, .3); nz(t + .05, .07, 1200, .8, .22); }
        else if (k === 'slap') { nz(t, .1, 1800, .7, .5); tn(t, .12, 'triangle', 220, 90, .1); }
        else if (k === 'shuf') for (let i = 0; i < 12; i++) nz(t + i * .035, .05, 2200 + Math.random() * 1800, 1.1, .2);
        else if (k === 'eight') [392, 523, 659, 880].forEach((f, i) => tn(t + i * .055, .25, 'triangle', f, f * 1.01, .07));
        else if (k === 'skip') { tn(t, .1, 'square', 440, 300, .045); tn(t + .1, .14, 'square', 300, 180, .045); }
        else if (k === 'rev') { tn(t, .16, 'triangle', 300, 900, .07); tn(t + .16, .16, 'triangle', 900, 300, .07); }
        else if (k === 'plus') { tn(t, .22, 'triangle', 240, 110, .1); nz(t, .1, 300, .8, .18); }
        else if (k === 'turn') { tn(t, .08, 'sine', 880, 880, .045); tn(t + .08, .12, 'sine', 1320, 1320, .04); }
        else if (k === 'bad') tn(t, .14, 'square', 170, 110, .04);
        else if (k === 'tap') tn(t, .05, 'sine', 600, 600, .035);
        else if (k === 'ding') { tn(t, .3, 'sine', 1319, 1319, .06); tn(t, .5, 'sine', 2637, 2637, .02); }
        else if (k === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => tn(t + i * .09, .3, 'triangle', f, f, .08)); tn(t + .5, .7, 'sine', 1047, 1047, .05); }
        else if (k === 'lose') [392, 349, 311, 262].forEach((f, i) => tn(t + i * .14, .3, 'triangle', f, f * .98, .07));
        else if (k === 'drum') { tn(t, .22, 'sine', 130, 55, .3); nz(t, .12, 400, .6, .16, 120, 'lowpass'); }
        else if (k === 'roll') for (let i = 0; i < 9; i++) { tn(t + i * .075, .1, 'sine', 120 + i * 6, 60, .12 + i * .012); nz(t + i * .075, .05, 500, .8, .06 + i * .008); }
        else if (k === 'war') { tn(t, .5, 'sawtooth', 110, 55, .09); tn(t, .5, 'square', 165, 82, .04); tn(t + .12, .35, 'sawtooth', 146, 73, .07); nz(t, .45, 900, .5, .12, 100, 'lowpass'); }
        else if (k === 'speed') { tn(t, .1, 'square', 880, 880, .05); tn(t + .1, .22, 'square', 1320, 1760, .05); }
        else if (k === 'tick') tn(t, .04, 'square', 1500, 1500, .03);
        else if (k === 'go') { tn(t, .3, 'square', 1046, 1046, .06); tn(t, .3, 'sine', 523, 523, .06); }
        else if (k === 'whoosh') nz(t, .22, 700, .6, .18, 3200);
      } catch (e) {}
    };
    K.audio = audio;

    const timers = [], flights = [], parts = [], pops = [], banners = [];
    K.after = (s, fn) => { const o = { at: K.t + s, fn }; timers.push(o); return o; };
    K.cancel = o => { const i = timers.indexOf(o); if (i >= 0) timers.splice(i, 1); };
    K.reset = () => { timers.length = 0; flights.length = 0; parts.length = 0; pops.length = 0; banners.length = 0; K.shake = 0; };
    K.flights = flights;
    K.fly = o => { o.t0 = K.t + (o.delay || 0); o.dur = o.dur || .35; flights.push(o); return o; };
    K.busy = () => flights.length > 0;

    const sprites = new Map();
    K.setCard = (cw, ch) => { if (cw !== K.cw || ch !== K.ch) { K.cw = cw; K.ch = ch; sprites.clear(); } };
    const pad = () => Math.ceil(K.cw * .14);
    const spr = id => {
      const key = id < 0 ? 'b' + (K.backKey || '') : id;
      let s = sprites.get(key);
      if (s) return s;
      const cw = K.cw, ch = K.ch, p = pad(), k = K.dpr * 1.25;
      const c2 = document.createElement('canvas');
      c2.width = Math.ceil((cw + p * 2) * k); c2.height = Math.ceil((ch + p * 2) * k);
      const x = c2.getContext('2d'); x.scale(k, k); x.translate(cw / 2 + p, ch / 2 + p);
      x.shadowColor = 'rgba(0,0,0,.38)'; x.shadowBlur = cw * .08; x.shadowOffsetY = cw * .04;
      if (id < 0) drawBack(x, cw, ch, K.back[0], K.back[1]); else drawFace(x, id, cw, ch);
      s = { c: c2, w: cw + p * 2, h: ch + p * 2 };
      sprites.set(key, s);
      return s;
    };
    K.setBack = (a, b) => { K.back = [a, b]; K.backKey = a + b; };
    K.card = (id, x, y, rot, s, o) => {
      const sp = spr(id);
      ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
      const sx = o && o.sx != null ? o.sx : 1;
      ctx.scale((s || 1) * sx, s || 1);
      if (o && o.alpha != null) ctx.globalAlpha = o.alpha;
      if (o && o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 20; }
      ctx.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
      if (o && o.dim) { ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(8,12,24,' + o.dim + ')'; rrPath(ctx, 0, 0, K.cw, K.ch, K.cw * .09); ctx.fill(); }
      ctx.restore();
    };
    K.rr = (x, y, w, h, r, fill, stroke, lw) => {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
    };
    K.text = (s, x, y, size, fill, o) => {
      o = o || {};
      if (typeof s === 'string') s = tr(s);
      ctx.save();
      ctx.font = `${o.weight || 900} ${size}px ${FONT}`;
      ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
      if (o.alpha != null) ctx.globalAlpha = o.alpha;
      if (o.shadow) { ctx.shadowColor = o.shadow; ctx.shadowBlur = o.blur || 6; ctx.shadowOffsetY = 2; }
      if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.lw || size * .16; ctx.strokeStyle = o.stroke; ctx.strokeText(s, x, y); }
      ctx.fillStyle = fill; ctx.fillText(s, x, y);
      ctx.restore();
    };
    K.suit = (s, x, y, z, fill, alpha) => {
      ctx.save(); ctx.translate(x, y); if (alpha != null) ctx.globalAlpha = alpha;
      ctx.fillStyle = fill || suitCol(s); suitPath(ctx, s, z); ctx.fill(); ctx.restore();
    };
    K.avatar = (cx, cy, r, i, o) => {
      o = o || {};
      ctx.save(); ctx.translate(cx, cy);
      if (o.ring) { ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, TAU); ctx.fillStyle = o.ring; ctx.shadowColor = o.ring; ctx.shadowBlur = 16; ctx.fill(); ctx.shadowBlur = 0; }
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = AVC[i % 8]; ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(0, r * .95, r * .75, r * .5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = SKIN[(i * 3 + 1) % 8]; ctx.beginPath(); ctx.arc(0, r * .05, r * .5, 0, TAU); ctx.fill();
      const hc = HAIR[(i * 5 + 2) % 8], kind = (i * 7 + 3) % 5;
      ctx.fillStyle = hc;
      if (kind === 0) { ctx.beginPath(); ctx.arc(0, -r * .1, r * .53, Math.PI * 1.02, Math.PI * 1.98); ctx.fill(); }
      else if (kind === 1) { ctx.beginPath(); ctx.arc(0, -r * .08, r * .55, Math.PI, TAU); ctx.lineTo(r * .55, r * .4); ctx.lineTo(r * .4, r * .4); ctx.lineTo(r * .4, -r * .1); ctx.lineTo(-r * .4, -r * .1); ctx.lineTo(-r * .4, r * .4); ctx.lineTo(-r * .55, r * .4); ctx.fill(); }
      else if (kind === 2) { ctx.beginPath(); ctx.arc(0, -r * .1, r * .52, Math.PI, TAU); ctx.fill(); ctx.fillStyle = AVC[(i + 3) % 8]; ctx.fillRect(-r * .6, -r * .22, r * 1.2, r * .12); ctx.beginPath(); ctx.arc(0, -r * .25, r * .45, Math.PI, TAU); ctx.fill(); }
      else if (kind === 3) { ctx.beginPath(); ctx.arc(0, -r * .12, r * .55, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); ctx.beginPath(); ctx.arc(-r * .5, -r * .02, r * .17, 0, TAU); ctx.arc(r * .5, -r * .02, r * .17, 0, TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(0, -r * .16, r * .5, Math.PI, TAU); ctx.fill(); ctx.fillRect(-r * .5, -r * .16, r * .12, r * .4); ctx.fillRect(r * .38, -r * .16, r * .12, r * .4); }
      ctx.fillStyle = '#1b1b24';
      ctx.beginPath(); ctx.arc(-r * .18, r * .02, r * .06, 0, TAU); ctx.arc(r * .18, r * .02, r * .06, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#1b1b24'; ctx.lineWidth = Math.max(1, r * .05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, r * .14, r * .17, .25, Math.PI - .25); ctx.stroke();
      if (i % 3 === 1) { ctx.beginPath(); ctx.arc(-r * .18, r * .02, r * .13, 0, TAU); ctx.moveTo(r * .31, r * .02); ctx.arc(r * .18, r * .02, r * .13, 0, TAU); ctx.moveTo(-r * .05, r * .02); ctx.lineTo(r * .05, r * .02); ctx.stroke(); }
      ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = o.edge || 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
      if (o.dim) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }
      ctx.restore();
    };

    K.burst = (x, y, n, o) => {
      o = o || {};
      const cols = o.colors || ['#ffd23f', '#ff5d73', '#4cc9f0', '#7bd88f', '#fff'];
      for (let i = 0; i < n; i++) {
        const a = o.up ? -Math.PI / 2 + rnd(-o.spread || -.9, o.spread || .9) : rnd(0, TAU), sp = rnd(o.min || 90, o.max || 380);
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g == null ? 520 : o.g, life: rnd(.7, 1.5) * (o.life || 1), age: 0, size: rnd(o.s0 || 4, o.s1 || 9), col: pick(cols), rot: rnd(0, TAU), vr: rnd(-9, 9), shape: o.shape || 'rect' });
      }
    };
    K.pop = (text, x, y, o) => {
      o = o || {};
      if (o.key) for (let i = pops.length - 1; i >= 0; i--) if (pops[i].key === o.key) pops.splice(i, 1);
      pops.push({ key: o.key, text, x, y, col: o.color || '#fff', size: o.size || 26, t0: K.t, life: o.life || 1.1, rise: o.rise == null ? 46 : o.rise, stroke: o.stroke || '#121214' });
    };
    K.banner = (text, sub, o) => {
      o = o || {};
      banners.push({ text, sub, t0: K.t, dur: o.dur || 1.5, c1: o.c1 || '#ffd23f', c2: o.c2 || '#ff7a18', band: o.band || 'rgba(10,10,20,.62)', size: o.size || 72, y: o.y });
    };

    const drawFx = dt => {
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        if (K.t < f.t0) { if (f.hold) K.card(f.id, f.x0, f.y0, f.r0 || 0, f.s0 == null ? 1 : f.s0); continue; }
        const p = clamp((K.t - f.t0) / f.dur, 0, 1), e = (f.ease || easeInOut)(p);
        if (f.tgt) { const q = f.tgt(); f.x1 = q[0]; f.y1 = q[1]; f.r1 = q[2]; if (q[3] != null) f.s1 = q[3]; }
        const x = lerp(f.x0, f.x1, e), y = lerp(f.y0, f.y1, e) - (f.arc ? Math.sin(p * Math.PI) * f.arc : 0);
        const r = lerp(f.r0 || 0, f.r1 || 0, e), s = lerp(f.s0 == null ? 1 : f.s0, f.s1 == null ? 1 : f.s1, e) * (f.lift ? 1 + Math.sin(p * Math.PI) * f.lift : 1);
        let id = f.id, sx = 1;
        if (f.flip) {
          const q = clamp((p - (f.fa || 0)) / (f.fb || 1 - (f.fa || 0)), 0, 1);
          sx = Math.abs(Math.cos(q * Math.PI)); id = q < .5 ? -1 : f.id;
          if (sx < .02) sx = .02;
        }
        K.card(id, x, y, r, s, { sx, alpha: f.alpha, glow: f.glow });
        if (p >= 1) { flights.splice(i, 1); if (f.done) f.done(); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const q = parts[i]; q.age += dt;
        if (q.age > q.life) { parts.splice(i, 1); continue; }
        q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; q.vx *= 1 - dt * .6;
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.globalAlpha = clamp((q.life - q.age) / .4, 0, 1); ctx.fillStyle = q.col;
        if (q.shape === 'dot') { ctx.beginPath(); ctx.arc(0, 0, q.size * .5, 0, TAU); ctx.fill(); }
        else if (q.shape === 'spark') { ctx.fillRect(-q.size * .15, -q.size, q.size * .3, q.size * 2); }
        else ctx.fillRect(-q.size / 2, -q.size / 3, q.size, q.size * .66);
        ctx.restore();
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i], p = (K.t - q.t0) / q.life;
        if (p >= 1) { pops.splice(i, 1); continue; }
        K.text(q.text, q.x, q.y - q.rise * easeOut(p), q.size * (p < .15 ? .6 + easeBack(p / .15) * .4 : 1), q.col, { stroke: q.stroke, alpha: p > .7 ? (1 - p) / .3 : 1 });
      }
      for (let i = banners.length - 1; i >= 0; i--) {
        const b = banners[i], p = (K.t - b.t0) / b.dur;
        if (p >= 1) { banners.splice(i, 1); continue; }
        const sc = p < .14 ? .3 + easeBack(p / .14) * .7 : 1 + Math.sin(p * 9) * .01, al = p > .8 ? (1 - p) / .2 : 1, y = b.y == null ? K.H * .42 : b.y;
        ctx.save(); ctx.globalAlpha = al;
        const bh = b.size * 1.5 * Math.min(1, sc);
        ctx.fillStyle = b.band; ctx.fillRect(0, y - bh / 2, K.W, bh);
        ctx.translate(K.W / 2, y); ctx.scale(sc, sc);
        const g = ctx.createLinearGradient(0, -b.size / 2, 0, b.size / 2); g.addColorStop(0, b.c1); g.addColorStop(1, b.c2);
        K.text(b.text, 0, 0, b.size, g, { stroke: '#121214', lw: b.size * .12, shadow: 'rgba(0,0,0,.5)', blur: 14 });
        if (b.sub) K.text(b.sub, 0, b.size * .62, b.size * .27, '#fff', { stroke: '#121214', weight: 800 });
        ctx.restore();
      }
    };
    K.fxActive = () => flights.length > 0 || banners.length > 0;

    K.loop = fn => {
      api.loop((dtc, tt) => {
        const dt = dtc;
        K.t += dt;
        for (let i = 0; i < timers.length;) {
          if (timers[i].at <= K.t) { const o = timers.splice(i, 1)[0]; try { o.fn(); } catch (e) { console.error(e); } } else i++;
        }
        ctx.save();
        if (K.shake > .2) { ctx.translate(rnd(-K.shake, K.shake), rnd(-K.shake, K.shake)); K.shake *= Math.pow(.02, dt); } else K.shake = 0;
        if (K.bgc) ctx.drawImage(K.bgc, 0, 0, K.W, K.H);
        fn(dt, K.t);
        drawFx(dt);
        ctx.restore();
      });
    };

    K.fit = force => {
      const port = (root.clientWidth || 800) < 640;
      if (!force && port === K.port && K.W) return;
      K.port = port; K.W = port ? c.PW : c.W; K.H = port ? c.PH : c.H;
      K.dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(K.W * K.dpr); cv.height = Math.round(K.H * K.dpr); ctx.setTransform(K.dpr, 0, 0, K.dpr, 0, 0);
      wrap.style.width = `min(100%, ${K.W}px, calc((100dvh - var(--goff, 250px)) * ${(K.W / K.H).toFixed(4)}))`;
      wrap.style.aspectRatio = `${K.W} / ${K.H}`;
      wrap.classList.toggle('cg-port', port);
      sprites.clear();
      const b = document.createElement('canvas'); b.width = Math.round(K.W * K.dpr); b.height = Math.round(K.H * K.dpr);
      const bx = b.getContext('2d'); bx.scale(K.dpr, K.dpr); c.bg(bx, K.W, K.H, port); K.bgc = b;
      if (K.onFit) K.onFit();
    };
    api.on(window, 'resize', () => K.fit(false));
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => K.fit(false)); ro.observe(root); api.alive && (K.ro = ro); }

    K.pct = (el, x, y) => { el.style.left = (x / K.W * 100) + '%'; el.style.top = (y / K.H * 100) + '%'; };
    K.loc = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * K.W / r.width, y: (e.clientY - r.top) * K.H / r.height }; };

    let paneFn = null;
    K.show = (html, fn, cls) => { pane.className = 'cg-pane' + (cls ? ' ' + cls : ''); pane.innerHTML = html; pane.hidden = false; paneFn = fn || null; pane.scrollTop = 0; };
    K.hide = () => { pane.hidden = true; pane.innerHTML = ''; paneFn = null; };
    K.paneOpen = () => !pane.hidden;
    K.seg = (key, items, cur) => `<div class="cg-seg" data-k="${key}">${items.map(([v, l]) => `<button type="button" data-o="${key}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    K.optRow = (label, sub, key, items) => `<div class="cg-opt"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span>${K.seg(key, items, opt[key])}</div>`;
    api.on(pane, 'click', e => {
      const o = e.target.closest('[data-o]');
      if (o) {
        const k = o.dataset.o; let v = o.dataset.v;
        if (v === 'true') v = true; else if (v === 'false') v = false; else if (v !== '' && !isNaN(+v)) v = +v;
        opt[k] = v; K.saveOpt(); K.sfx('tap');
        o.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === o));
        if (K.onOpt) K.onOpt(k, v);
        return;
      }
      const b = e.target.closest('[data-a]');
      if (!b) return;
      K.sfx('tap');
      if (paneFn) paneFn(b.dataset.a, b);
    });
    K.btn = (cls, html, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; if (label) b.setAttribute('aria-label', label); ui.append(b); return b; };
    K.menuBtn = K.btn('cg-ico', ICON_MENU, 'Menu'); K.menuBtn.hidden = true;
    K.netBadge = (txt, bad) => { netEl.hidden = !txt; if (txt) { netEl.lastChild.textContent = txt; netEl.classList.toggle('bad', !!bad); } };
    K.rules = html => `<div class="cg-rules">${html}</div>`;
    return K;
  }

  const SHARED_CSS = `
.GM{gap:0}
.GM [hidden]{display:none!important}
.GM .cg-wrap{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(10,20,30,.3);touch-action:none;background:#14301f;font-family:var(--sans)}
.GM .cg-wrap>canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
.GM .cg-ui{position:absolute;inset:0;pointer-events:none;color:#fff}
.GM .cg-ui button{pointer-events:auto;font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.GM .cg-ico{position:absolute;left:10px;top:10px;width:44px;height:44px;border-radius:14px;border:2px solid rgba(255,255,255,.22);background:rgba(0,0,0,.3);color:#fff;display:grid;place-items:center;padding:0;z-index:3}
.GM .cg-ico:hover{background:rgba(0,0,0,.45)}
.GM .cg-net{position:absolute;right:10px;top:10px;display:flex;align-items:center;gap:6px;padding:4px 9px;border-radius:12px;background:rgba(0,0,0,.34);font:800 11px var(--sans);z-index:3}
.GM .cg-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
.GM .cg-net.bad i{background:#ff5b4b}
.GM .cg-pane{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:12px;pointer-events:auto;background:rgba(3,10,16,.58);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);overflow:auto;touch-action:pan-y;z-index:5}
.GM .cg-pane.clear{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}
.GM .cg-pane.top{align-items:flex-start;padding-top:48px}
.GM .cg-box{width:100%;max-width:400px;margin:auto;background:linear-gradient(#27345a,#141b33);border:3px solid rgba(255,255,255,.16);border-radius:22px;padding:16px 16px 14px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.45);animation:cg-in .22s ease-out}
.GM .cg-box.wide{max-width:540px}
@keyframes cg-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
.GM .cg-box h3{margin:2px 0 8px;font:900 23px var(--sans);letter-spacing:.2px;color:#fff}
.GM .cg-box p{margin:6px 0;font:700 14px/1.4 var(--sans);color:rgba(255,255,255,.86)}
.GM .cg-kick{font:900 11px var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:var(--cg-hi,#ffd23f)!important;margin:0 0 2px!important}
.GM .cg-big{display:block;width:100%;min-height:52px;margin:8px 0;border:0;border-radius:16px;color:#fff;font:900 19px/1.05 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.28);box-shadow:inset 0 -5px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.3);padding:6px 10px;transition:transform .12s}
.GM .cg-big:hover{transform:translateY(-1px)}
.GM .cg-big:active{transform:translateY(2px)}
.GM .cg-big small{display:block;font:800 12px var(--sans);opacity:.88;text-shadow:none;margin-top:2px}
.GM .cg-big.green{background:linear-gradient(#45c463,#1f8a3a)}
.GM .cg-big.blue{background:linear-gradient(#3d8cf0,#1659b5)}
.GM .cg-big.red{background:linear-gradient(#ff6a55,#cf2a1c)}
.GM .cg-big.gold{background:linear-gradient(#ffd84a,#e6a000);color:#2a1e00;text-shadow:none}
.GM .cg-big.slate{background:linear-gradient(#56627f,#333c58)}
.GM .cg-sm{min-height:42px;padding:0 14px;border-radius:13px;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font:800 14px var(--sans);margin:4px}
.GM .cg-sm:hover{background:rgba(255,255,255,.2)}
.GM .cg-row{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
.GM .cg-opt{display:flex;align-items:center;gap:10px;margin:8px 0;text-align:left}
.GM .cg-opt>span{flex:0 0 36%;font:800 13px/1.2 var(--sans);color:rgba(255,255,255,.88)}
.GM .cg-opt>span small{display:block;font:700 11px/1.25 var(--sans);color:rgba(255,255,255,.55);margin-top:2px}
.GM .cg-seg{flex:1;display:flex;gap:5px;flex-wrap:wrap}
.GM .cg-seg button{flex:1;min-height:40px;border-radius:12px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:900 13px var(--sans);padding:0 4px}
.GM .cg-seg button.on{background:var(--cg-hi,#ffd23f);border-color:#fff;color:#1b1b1f}
.GM .cg-sec{margin:12px 0 2px!important;text-align:left;font:900 11px var(--sans)!important;letter-spacing:1.3px;text-transform:uppercase;color:var(--cg-hi,#ffd23f)!important}
.GM .cg-logo{display:inline-block;margin:6px 0 4px;font:900 54px/.95 var(--sans);font-style:italic;letter-spacing:-1px;color:var(--cg-logo,#ffe27a);-webkit-text-stroke:3px #121214;paint-order:stroke fill;text-shadow:3px 4px 0 #121214,0 10px 22px rgba(0,0,0,.45)}
.GM .cg-tag{font:800 13px var(--sans);color:rgba(255,255,255,.85);margin:6px 0 10px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.GM .cg-title{width:100%;max-width:380px;text-align:center;margin:auto}
.GM .cg-tbl{width:100%;border-collapse:collapse;margin:8px 0;font:800 14px var(--sans);color:#fff}
.GM .cg-tbl td{padding:6px 4px;border-bottom:1px solid rgba(255,255,255,.1);text-align:right}
.GM .cg-tbl td:first-child{text-align:left}
.GM .cg-tbl tr.win td{color:var(--cg-hi,#ffd23f)}
.GM .cg-tbl i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:7px;vertical-align:-1px;border:2px solid #fff}
.GM .cg-bar{height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:3px}
.GM .cg-bar b{display:block;height:100%;background:var(--cg-hi,#ffd23f);border-radius:3px}
.GM .cg-rules{text-align:left}
.GM .cg-rules p{font:700 13px/1.45 var(--sans)!important}
.GM .cg-rules kbd{background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)}
.GM .cg-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 6px}
.GM .cg-cols button{height:74px;border-radius:18px;border:4px solid #fff;font:900 17px var(--sans);color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.3);box-shadow:inset 0 -6px 0 rgba(0,0,0,.2),0 6px 14px rgba(0,0,0,.3)}
.GM .cg-stats{display:flex;margin:10px 0;border-radius:14px;background:rgba(255,255,255,.08);overflow:hidden}
.GM .cg-stats div{flex:1;padding:8px 6px;border-right:1px solid rgba(255,255,255,.1)}
.GM .cg-stats div:last-child{border-right:0}
.GM .cg-stats span{display:block;font:900 9.5px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.6)}
.GM .cg-stats b{font:900 19px var(--sans);font-variant-numeric:tabular-nums}
`;
  const css = (id, extra) => SHARED_CSS.replace(/\.GM/g, '.gm-' + id) + (extra || '').replace(/\.GM/g, '.gm-' + id);

  const iconSvg = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WAR_BACKS = { blue: ['#2457b8', '#102e6b'], red: ['#c0392b', '#6e150c'], green: ['#1f8a5a', '#0c4a30'], purple: ['#7b4cc4', '#34175f'] };

  const sAdj = (a, b) => { const d = Math.abs(RK(a) - RK(b)); return d === 1 || d === 12; };

  function SpGame() {
    const d = shuffle(deck52());
    const s = { hand: [[], []], draw: [[], []], side: [[], []], cen: [[], []], phase: 'idle', winner: -1, plays: [0, 0], flips: 0, shuffles: 0 };
    for (let p = 0; p < 2; p++) {
      const c = d.splice(0, 26);
      s.cen[p] = [c.pop()];
      s.side[p] = c.splice(0, 5);
      s.hand[p] = c.splice(0, 5);
      s.draw[p] = c;
    }
    let ev = [];
    const top = i => s.cen[i][s.cen[i].length - 1];
    const can = p => s.hand[p].some(id => id != null && (sAdj(id, top(0)) || sAdj(id, top(1))));
    const view = p => ({
      hand: s.hand[p].slice(), oh: s.hand[1 - p].map(x => x != null), dn: [s.draw[p].length, s.draw[1 - p].length],
      sn: [s.side[0].length, s.side[1].length], top: [top(0), top(1)], cen: s.cen.map(a => a.slice(-4)), cn: [s.cen[0].length, s.cen[1].length], ph: s.phase
    });
    const check = () => {
      if (s.phase === 'play' && !can(0) && !can(1)) { s.phase = 'stuck'; ev.push({ k: 'stuck' }); }
    };
    const g = {
      s, view, can, top,
      take() { const e = ev; ev = []; return e; },
      deal() { ev.push({ k: 'deal', views: [view(0), view(1)] }); },
      start() { s.phase = 'play'; ev.push({ k: 'go' }); check(); },
      act(p, slot, pile) {
        if (s.phase !== 'play' || !(p === 0 || p === 1) || !(pile === 0 || pile === 1) || !Number.isInteger(slot) || slot < 0 || slot > 4) return false;
        const id = s.hand[p][slot];
        if (id == null || !sAdj(id, top(pile))) return false;
        s.cen[pile].push(id); s.plays[p]++;
        const ref = s.draw[p].length ? s.draw[p].pop() : null;
        s.hand[p][slot] = ref;
        ev.push({ k: 'play', p, slot, id, pile, ref, dn: s.draw[p].length });
        if (!s.draw[p].length && s.hand[p].every(x => x == null)) { s.phase = 'over'; s.winner = p; ev.push({ k: 'over', w: p, left: [0, 1].map(q => s.draw[q].length + s.hand[q].filter(x => x != null).length) }); return true; }
        check();
        return true;
      },
      flip() {
        if (s.phase !== 'stuck') return;
        if (!s.side[0].length && !s.side[1].length) {
          const pool = [];
          for (let i = 0; i < 2; i++) { const t = s.cen[i].pop(); pool.push(...s.cen[i]); s.cen[i] = [t]; }
          shuffle(pool); s.shuffles++;
          s.side[0] = pool.splice(0, pool.length >> 1); s.side[1] = pool;
          ev.push({ k: 'shuf', sn: [s.side[0].length, s.side[1].length], cn: [1, 1], top: [top(0), top(1)] });
        }
        const cards = [-1, -1];
        for (let i = 0; i < 2; i++) {
          const src = s.side[i].length ? s.side[i] : s.side[1 - i];
          const c = src.pop();
          if (c != null) { s.cen[i].push(c); cards[i] = c; }
        }
        s.flips++;
        ev.push({ k: 'flip', cards, sn: [s.side[0].length, s.side[1].length], top: [top(0), top(1)], cn: [s.cen[0].length, s.cen[1].length] });
        s.phase = 'play';
        check();
      }
    };
    return g;
  }

  function spFilter(e, me) {
    if (e.k === 'deal') return { k: 'deal', view: e.views[me] };
    if (e.k === 'play' && e.p !== me) return Object.assign({}, e, { ref: e.ref == null ? null : -2 });
    return e;
  }

  const SP_AI = { Casual: { react: 1.9, chain: .8, smart: 0 }, Quick: { react: 1.15, chain: .6, smart: 1 }, Lightning: { react: .6, chain: .75, smart: 2 }, Hardest: { react: .45, chain: .85, smart: 3 } };

  function spMoves(g, p) {
    const h = g.s.hand[p], out = [];
    for (let i = 0; i < 5; i++) if (h[i] != null) for (let pile = 0; pile < 2; pile++) if (sAdj(h[i], g.top(pile))) out.push({ slot: i, pile });
    return out;
  }

  function spChain(ids, t0, t1) {
    let best = 0;
    for (let i = 0; i < ids.length; i++) {
      const a = sAdj(ids[i], t0), b = sAdj(ids[i], t1);
      if (!a && !b) continue;
      const rest = ids.slice(0, i).concat(ids.slice(i + 1));
      if (a) best = Math.max(best, 1 + spChain(rest, ids[i], t1));
      if (b) best = Math.max(best, 1 + spChain(rest, t0, ids[i]));
    }
    return best;
  }

  function spOpen(g, p, a, b) {
    const c = new Int8Array(15).fill(4), f = r => c[r === 1 ? 13 : r - 1] + c[r === 13 ? 1 : r + 1];
    for (const id of g.s.hand[p]) if (id != null) c[RK(id)]--;
    for (const pile of g.s.cen) for (const id of pile) c[RK(id)]--;
    return f(RK(a)) + (RK(a) === RK(b) ? 0 : f(RK(b)));
  }
  function spBot(g, p, P) {
    const mv = spMoves(g, p);
    if (!mv.length) return null;
    if (!P.smart) return pick(mv);
    const h = g.s.hand[p];
    let best = [], bv = -1;
    for (const m of mv) {
      const rest = []; for (let i = 0; i < 5; i++) if (i !== m.slot && h[i] != null) rest.push(h[i]);
      const t = [g.top(0), g.top(1)]; t[m.pile] = h[m.slot];
      let v = spChain(rest, t[0], t[1]) + Math.random() * (P.smart > 1 ? .01 : .9);
      if (P.smart > 2) v -= spOpen(g, p, t[0], t[1]) * .03;
      if (v > bv) { bv = v; best = [m]; }
    }
    return best[0];
  }

  function spBg(x, W, H, port) {
    const g = x.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, Math.max(W, H) * .75);
    g.addColorStop(0, '#1f5f78'); g.addColorStop(.55, '#0f2f45'); g.addColorStop(1, '#07141f');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalAlpha = .04; x.fillStyle = '#fff';
    for (let i = 0; i < 1500; i++) x.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2);
    x.globalAlpha = 1;
    const cy = port ? 318 : 300;
    x.strokeStyle = 'rgba(120,220,255,.16)'; x.lineWidth = 3;
    x.beginPath(); x.moveTo(W * .06, cy); x.lineTo(W * .94, cy); x.stroke();
    x.setLineDash([10, 12]); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2;
    x.beginPath(); x.arc(W / 2, cy, port ? 96 : 160, 0, TAU); x.stroke();
    x.setLineDash([]);
    x.save(); x.globalAlpha = .05; x.fillStyle = '#9fe8ff';
    for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(W / 2 + (i - 4) * W * .12 - 18, H); x.lineTo(W / 2 + (i - 4) * W * .12 + 18, H); x.lineTo(W / 2 + (i - 4) * W * .06, cy + 30); x.closePath(); x.fill(); }
    x.restore();
  }

  const SP_RULES = `<h3>How to play</h3><div class="cg-rules">
<p><b>Goal:</b> be the first to get rid of all your cards. There are no turns: both players play at the same time.</p>
<p><b>Setup:</b> you hold five cards and have a draw pile. Each time you play a card the next one from your draw pile refills your hand. Two piles sit in the middle, and each side has a small stack of spare cards.</p>
<p><b>Playing:</b> put a card from your hand on either middle pile if it is <b>one rank higher or lower</b> than the top card. Ace and King count as neighbours, so the ranks wrap around (Q-K-A-2).</p>
<p><b>Stuck?</b> When neither player has a move, a card from each spare stack is flipped onto its pile at the same time. If the spare stacks run out, the middle piles are shuffled into new ones.</p>
<p><b>Both play at once.</b> If you both go for the same pile, whoever's card lands first stays; the other is sent back to your hand.</p>
<p>Drag a card to a pile, or just tap it. <kbd>1</kbd>-<kbd>5</kbd> play a card, <kbd>Z</kbd>/<kbd>&larr;</kbd> and <kbd>X</kbd>/<kbd>&rarr;</kbd> choose the pile when both fit.</p></div>`;

  const SP_CSS = `
.GM{--cg-hi:#7be0ff;--cg-logo:#7be0ff}
`;

  Ameplay.register({
    id: 'speed',
    title: 'Speed',
    category: 'Board',
    tint: '#d6402b',
    blurb: 'The real-time card duel: no turns, just play up or down a rank onto the two middle piles faster than your rival. Four CPU levels, or race a friend online.',
    help: 'Drag or tap cards \u00b7 <kbd>1</kbd>\u2013<kbd>5</kbd> play \u00b7 <kbd>Z</kbd>/<kbd>X</kbd> or arrows pick the pile',
    width: 960,
    better: 'low',
    format: v => v + 's',
    icon: iconSvg('<rect x="6" y="14" width="22" height="32" rx="4" fill="currentColor" fill-opacity=".14"/><rect x="34" y="14" width="22" height="32" rx="4"/><path d="M22 54l10-8-10-2 12-10M40 6l-6 8 8 2" stroke-width="2.5"/>'),
    css: css('speed', SP_CSS),
    _t: { SpGame, spBot, spFilter, SP_AI },
    mount(root, api) {
      const K = Core(root, api, { id: 'speed', W: 960, H: 600, PW: 360, PH: 640, defaults: { diff: 'Quick', hints: true, back: 'red', wins: 0 }, bg: spBg, back: WAR_BACKS.red });
      const FINE = !!(window.matchMedia && matchMedia('(pointer: fine)').matches);
      const opt = K.opt, ctx = K.ctx;
      if (!SP_AI[opt.diff]) opt.diff = 'Quick';
      K.setBack(...(WAR_BACKS[opt.back] || WAR_BACKS.red));
      const M = { mode: 'cpu', role: 'local', eng: null, tok: 0, names: ['You', 'Rival'], av: [0, 3], pids: [], hooked: false, clk: 0, q: [], bot: { at: 0, idle: true }, evn: 0, got: 0, last: null, shown: false, t0: 0, secs: 0, cpuSeat: true, myPlays: 0, flips: 0, syncAt: 0 };
      const D = { hand: [null, null, null, null, null], opp: [false, false, false, false, false], dn: [15, 15], sn: [5, 5], top: [-1, -1], cen: [[], []], cn: [1, 1], ph: 'idle', hold: {}, ohold: {}, pend: {}, px: [], py: [], ox: [], pulse: [0, 0], pref: 0, kb: false, drag: null, hover: -1, faceDown: false };
      let scene = 'title', viewer = 0, L = null;

      function layout() {
        const P = K.port, W = K.W;
        K.setCard(P ? 58 : 84, P ? 81 : 118);
        L = P
          ? { P, cy: 318, pile: [W / 2 - 62, W / 2 + 62], side: [28, W - 28], sideS: .7, hy: 566, hstep: 64, oy: 108, ostep: 38, os: .58, md: { x: W - 40, y: 470 }, od: { x: W - 36, y: 76 }, mav: { x: 32, y: 464 }, oav: { x: 92, y: 44 }, av: 19 }
          : { P, cy: 300, pile: [W / 2 - 96, W / 2 + 96], side: [W / 2 - 260, W / 2 + 260], sideS: .8, hy: 514, hstep: 106, oy: 78, ostep: 60, os: .62, md: { x: W - 104, y: 514 }, od: { x: W - 104, y: 96 }, mav: { x: 92, y: 514 }, oav: { x: 92, y: 78 }, av: 27 };
        D.px = []; D.py = []; D.ox = [];
      }
      K.onFit = layout;
      const pilePos = i => ({ x: L.pile[i], y: L.cy });
      const sidePos = i => ({ x: L.side[i], y: L.cy });
      const present = i => D.hand[i] != null || D.hold[i];
      const opresent = i => D.opp[i] || D.ohold[i];
      const vis = i => { let n = 0; for (let k = 0; k < i; k++) if (present(k)) n++; return n; };
      const ovis = i => { let n = 0; for (let k = 0; k < i; k++) if (opresent(k)) n++; return n; };
      const cnt = () => { let n = 0; for (let k = 0; k < 5; k++) if (present(k)) n++; return n; };
      const ocnt = () => { let n = 0; for (let k = 0; k < 5; k++) if (opresent(k)) n++; return n; };
      const hpos = i => ({ x: K.W / 2 + (vis(i) - (cnt() - 1) / 2) * L.hstep, y: L.hy });
      const opos = i => ({ x: K.W / 2 + (ovis(i) - (ocnt() - 1) / 2) * L.ostep, y: L.oy });
      const legal = id => id != null && id >= 0 && (sAdj(id, D.top[0]) || sAdj(id, D.top[1]));
      const lpiles = id => [0, 1].filter(i => sAdj(id, D.top[i]));
      const SPD = () => SP_AI[opt.diff];
      const nm = p => (p === viewer ? 'You' : M.names[p] || 'Rival');
      const myLeft = () => D.hand.filter(x => x != null).length + D.dn[0];
      const opLeft = () => D.opp.filter(Boolean).length + D.dn[1];

      function applyView(v) {
        D.hand = v.hand.slice(); D.opp = v.oh.slice(); D.dn = v.dn.slice(); D.sn = v.sn.slice(); D.top = v.top.slice();
        D.cen = v.cen.map(a => a.slice()); D.cn = v.cn.slice(); D.ph = v.ph;
        D.hold = {}; D.ohold = {}; D.pend = {}; D.drag = null;
      }

      function land(pile, id) {
        const c = D.cen[pile]; c.push(id); if (c.length > 4) c.shift();
        D.pulse[pile] = 1; K.sfx('card');
        const p = pilePos(pile);
        K.burst(p.x, p.y, 7, { shape: 'dot', colors: ['#fff', '#aeeaff'], min: 40, max: 160, g: 80, s0: 2, s1: 4, life: .45 });
      }

      function handleEvent(e) {
        switch (e.k) {
          case 'deal': {
            const v = e.view || e.views[viewer];
            K.reset(); applyView(v); D.ph = 'ready'; D.cen = [[], []]; D.faceDown = true; M.shown = false; M.myPlays = 0; M.flips = 0;
            K.sfx('shuf');
            for (let i = 0; i < 5; i++) {
              D.hold[i] = true; D.ohold[i] = true;
              const hp = hpos(i), op = opos(i), id = v.hand[i];
              K.fly({ id, x0: L.md.x, y0: L.md.y, x1: hp.x, y1: hp.y, flip: true, fa: .5, fb: .5, dur: .42, delay: .1 + i * .09, done: () => { D.hold[i] = false; K.sfx('deal'); } });
              K.fly({ id: -1, x0: L.od.x, y0: L.od.y, x1: op.x, y1: op.y, s0: 1, s1: L.os, dur: .42, delay: .14 + i * .09, done: () => { D.ohold[i] = false; } });
            }
            return;
          }
          case 'cd':
            K.pop(String(e.n), K.W / 2, K.H / 2, { size: L.P ? 80 : 120, life: .85, rise: 0, color: '#ffe27a' });
            K.sfx('tick');
            return;
          case 'go':
            D.ph = 'play'; D.faceDown = false; M.t0 = K.t;
            [0, 1].forEach(i => { const p = pilePos(i), id = D.top[i]; D.cen[i] = []; K.fly({ id, x0: p.x, y0: p.y, x1: p.x, y1: p.y, flip: true, fa: 0, fb: .8, dur: .45, done: () => land(i, id) }); });
            K.banner('SPEED!', 'Empty your hand first', { c1: '#c8f4ff', c2: '#1fa6e0', band: 'rgba(5,25,45,.7)', size: L.P ? 56 : 84, dur: 1.1, y: K.H * (L.P ? .42 : .45) });
            K.sfx('go');
            return;
          case 'play': {
            const me = e.p === viewer, to = pilePos(e.pile);
            D.top[e.pile] = e.id; D.cn[e.pile]++; if (D.ph === 'stuck') D.ph = 'play';
            if (me) {
              M.myPlays++;
              const from = D.pend[e.slot] || { x: D.px[e.slot] == null ? hpos(e.slot).x : D.px[e.slot], y: D.py[e.slot] == null ? L.hy : D.py[e.slot] };
              delete D.pend[e.slot];
              D.hand[e.slot] = e.ref; D.dn[0] = e.dn;
              K.fly({ id: e.id, x0: from.x, y0: from.y, x1: to.x, y1: to.y, r1: rnd(-.22, .22), dur: .2, done: () => land(e.pile, e.id) });
              if (e.ref != null) {
                D.hold[e.slot] = true; const hp = hpos(e.slot);
                K.fly({ id: e.ref, x0: L.md.x, y0: L.md.y, x1: hp.x, y1: hp.y, flip: true, fa: .45, fb: .55, dur: .36, delay: .05, done: () => { D.hold[e.slot] = false; } });
              }
            } else {
              const from = { x: D.ox[e.slot] == null ? opos(e.slot).x : D.ox[e.slot], y: L.oy };
              D.opp[e.slot] = e.ref != null; D.dn[1] = e.dn;
              K.fly({ id: e.id, x0: from.x, y0: from.y, x1: to.x, y1: to.y, s0: L.os, s1: 1, r1: rnd(-.22, .22), flip: true, fa: 0, fb: .5, dur: .26, done: () => land(e.pile, e.id) });
              if (e.ref != null) {
                D.ohold[e.slot] = true; const op = opos(e.slot);
                K.fly({ id: -1, x0: L.od.x, y0: L.od.y, x1: op.x, y1: op.y, s0: 1, s1: L.os, dur: .3, delay: .05, done: () => { D.ohold[e.slot] = false; } });
              }
            }
            return;
          }
          case 'stuck':
            D.ph = 'stuck'; K.sfx('tick');
            return;
          case 'flip': {
            D.top = e.top.slice(); D.cn = e.cn.slice(); D.ph = 'play'; M.flips++;
            const before = D.sn.slice();
            [0, 1].forEach(i => {
              const id = e.cards[i]; if (id < 0) return;
              const sp = sidePos(before[i] > 0 || before[1 - i] === 0 ? i : 1 - i), p = pilePos(i);
              K.fly({ id, x0: sp.x, y0: sp.y, x1: p.x, y1: p.y, s0: L.sideS, s1: 1, flip: true, fa: .1, fb: .7, lift: .25, dur: .55, delay: i * .05, done: () => land(i, id) });
            });
            D.sn = e.sn.slice();
            K.pop('SPEED!', K.W / 2, L.cy - (L.P ? 84 : 104), { size: L.P ? 30 : 40, color: '#8be8ff', life: 1 });
            K.sfx('speed'); K.shake = Math.max(K.shake, 6);
            return;
          }
          case 'shuf': {
            D.sn = e.sn.slice(); D.cn = e.cn.slice(); D.top = e.top.slice();
            const keep = D.cen.map(a => a[a.length - 1]);
            D.cen = [[keep[0]], [keep[1]]];
            for (let i = 0; i < 8; i++) { const a = i & 1, p = pilePos(a), sp = sidePos(a); K.fly({ id: -1, x0: p.x, y0: p.y, x1: sp.x, y1: sp.y, s1: L.sideS, dur: .4, delay: i * .04, arc: 30, r1: rnd(-.5, .5) }); }
            K.pop('Shuffling piles', K.W / 2, L.cy - (L.P ? 80 : 100), { size: L.P ? 18 : 24, color: '#ffe27a' });
            K.sfx('shuf');
            return;
          }
          case 'over': {
            D.ph = 'over'; M.last = e; M.secs = Math.max(1, Math.round(K.t - M.t0));
            const win = e.w === viewer;
            K.sfx(win ? 'win' : 'lose');
            K.banner(win ? 'YOU WIN!' : 'YOU LOSE', win ? 'Hand and deck cleared' : tr('{name} was faster', { name: nm(e.w) }), { c1: win ? '#fff1a8' : '#ffb0a0', c2: win ? '#ff9a1c' : '#c0392b', size: L.P ? 52 : 84, dur: 1.8, y: K.H / 2 });
            if (win) K.burst(K.W / 2, K.H / 2, 100, { up: true, spread: 1.3, min: 250, max: 700 });
            K.after(1.9, showOver);
            return;
          }
          case 'sync':
            K.reset(); applyView(e.view);
            return;
        }
      }

      const later = (sec, fn) => { M.q.push({ at: M.clk + sec, fn }); };
      function flush(ev) {
        if (!ev.length) return;
        ev.forEach(e => {
          handleEvent(e);
          if (e.k === 'stuck') { const tok = M.tok; later(1, () => { if (tok === M.tok && M.eng) { M.eng.flip(); flush(M.eng.take()); } }); }
          if (e.k === 'flip' || e.k === 'go') M.bot.at = Math.max(M.bot.at, M.clk + SPD().react * rnd(.6, 1.1));
        });
        if (M.role === 'host' && M.pids[1] && !M.cpuSeat) { M.evn++; api.net.sendTo(M.pids[1], { t: 'ev', n: M.evn, es: ev.map(e => spFilter(e, 1)) }); }
        else if (M.role === 'host') M.evn++;
      }

      function simTick(dt) {
        if (M.role === 'guest' || !M.eng) return;
        if (M.mode !== 'online' && K.paneOpen()) return;
        M.clk += dt;
        for (let i = 0; i < M.q.length;) { if (M.q[i].at <= M.clk) { const o = M.q.splice(i, 1)[0]; o.fn(); } else i++; }
        const g = M.eng;
        if (g.s.phase === 'play' && M.cpuSeat) {
          const P = SPD(), B = M.bot;
          if (M.clk >= B.at) {
            const m = spBot(g, 1, P);
            if (!m) { B.idle = true; B.at = M.clk + .05; }
            else if (B.idle) { B.idle = false; B.at = M.clk + P.react * rnd(.55, 1.05); }
            else { g.act(1, m.slot, m.pile); flush(g.take()); B.at = M.clk + P.react * P.chain * rnd(.7, 1.3); }
          }
        }
        if (M.role === 'host' && M.pids[1] && !M.cpuSeat) {
          M.syncAt += dt;
          if (M.syncAt > 1) { M.syncAt = 0; api.net.sendTo(M.pids[1], { t: 'fs', n: M.evn, view: g.view(1) }, true); }
        }
      }

      function bump(msg, x, y) { K.sfx('bad'); K.pop(msg, x, y, { size: L.P ? 16 : 20, color: '#ff9a8a', life: .7, rise: 24 }); }

      function tryPlay(slot, pile, from) {
        if (scene !== 'game' || K.paneOpen() || D.ph !== 'play') return false;
        const id = D.hand[slot];
        if (id == null || D.pend[slot]) return false;
        const lp = lpiles(id);
        const pos = from || { x: D.px[slot], y: D.py[slot] };
        if (!lp.length) { bump('No match', pos.x, pos.y - 40); return false; }
        if (pile == null) pile = lp.length === 1 ? lp[0] : (lp.includes(D.pref) ? D.pref : lp[0]);
        else if (!lp.includes(pile)) { bump('Not \u00b11', pos.x, pos.y - 40); return false; }
        D.pend[slot] = pos;
        if (M.role === 'guest') {
          api.net.send({ t: 'act', slot, pile });
          const tok = M.tok;
          api.timeout(() => { if (tok === M.tok) delete D.pend[slot]; }, 900);
          return true;
        }
        if (M.eng.act(viewer, slot, pile)) flush(M.eng.take());
        else { delete D.pend[slot]; bump('Too late!', pos.x, pos.y - 40); }
        return true;
      }

      function slotAt(p) {
        for (let k = 4; k >= 0; k--) {
          if (D.hand[k] == null || D.pend[k] || D.hold[k]) continue;
          const x = D.px[k], y = D.py[k];
          if (x != null && Math.abs(p.x - x) < K.cw / 2 + 3 && Math.abs(p.y - y) < K.ch / 2 + 3) return k;
        }
        return -1;
      }
      api.on(K.cv, 'pointerdown', e => {
        K.audio();
        if (scene !== 'game' || K.paneOpen() || D.ph !== 'play' || D.drag) return;
        const p = K.loc(e), k = slotAt(p);
        if (k < 0) return;
        try { K.cv.setPointerCapture(e.pointerId); } catch (x) {}
        D.drag = { slot: k, id: D.hand[k], dx: D.px[k] - p.x, dy: D.py[k] - p.y, x: D.px[k], y: D.py[k], sx: p.x, sy: p.y, pid: e.pointerId };
      });
      api.on(K.cv, 'pointermove', e => {
        const p = K.loc(e);
        if (D.drag && e.pointerId === D.drag.pid) { D.drag.x = p.x + D.drag.dx; D.drag.y = p.y + D.drag.dy; return; }
        D.hover = scene === 'game' && !K.paneOpen() ? slotAt(p) : -1;
        K.cv.style.cursor = D.hover >= 0 ? 'pointer' : '';
      });
      const endDrag = e => {
        const d = D.drag;
        if (!d || e.pointerId !== d.pid) return;
        D.drag = null;
        const p = K.loc(e), moved = Math.hypot(p.x - d.sx, p.y - d.sy);
        D.px[d.slot] = d.x; D.py[d.slot] = d.y;
        if (moved < 12) { tryPlay(d.slot, null); return; }
        let best = -1, bd = K.cw * 1.35;
        for (let i = 0; i < 2; i++) { const q = pilePos(i), dd = Math.hypot(d.x - q.x, d.y - q.y); if (dd < bd) { bd = dd; best = i; } }
        if (best >= 0) tryPlay(d.slot, best, { x: d.x, y: d.y });
      };
      api.on(K.cv, 'pointerup', endDrag);
      api.on(K.cv, 'pointercancel', e => { if (D.drag && e.pointerId === D.drag.pid) D.drag = null; });
      api.on(window, 'keydown', e => {
        if (scene !== 'game' || K.paneOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === 'z' || k === 'arrowleft') { D.pref = 0; D.kb = true; e.preventDefault(); }
        else if (k === 'x' || k === 'arrowright') { D.pref = 1; D.kb = true; e.preventDefault(); }
        else if (k >= '1' && k <= '5') {
          const n = +k - 1; let c = -1;
          for (let i = 0; i < 5; i++) if (present(i) && !D.hold[i]) { c++; if (c === n) { D.kb = true; tryPlay(i, null); break; } }
        }
      });

      function drawStack(n, x, y, s, max) {
        const k = Math.min(max, Math.ceil(n / 3));
        if (n <= 0) { K.rr(x - K.cw * s / 2, y - K.ch * s / 2, K.cw * s, K.ch * s, K.cw * s * .1, 'rgba(0,0,0,.18)', 'rgba(255,255,255,.28)', 2); return; }
        for (let i = k; i >= 0; i--) K.card(-1, x - i * .6, y - i * 1.7, 0, s);
      }

      function drawBoard(t, dt) {
        const P = L.P;
        for (let i = 0; i < 5; i++) {
          if (present(i)) {
            const h = hpos(i);
            if (D.px[i] == null) { D.px[i] = h.x; D.py[i] = h.y; }
            const f = Math.min(1, dt * 16);
            D.px[i] += (h.x - D.px[i]) * f; D.py[i] += (h.y - D.py[i]) * f;
          } else { D.px[i] = null; D.py[i] = null; }
          if (opresent(i)) { const o = opos(i); D.ox[i] = D.ox[i] == null ? o.x : D.ox[i] + (o.x - D.ox[i]) * Math.min(1, dt * 14); } else D.ox[i] = null;
        }
        [0, 1].forEach(i => { D.pulse[i] = Math.max(0, D.pulse[i] - dt * 3); });
        const dragging = D.drag && D.ph === 'play';
        [0, 1].forEach(i => {
          const s = sidePos(i);
          drawStack(D.sn[i], s.x, s.y, L.sideS, 4);
          if (D.sn[i] > 0) K.text(String(D.sn[i]), s.x, s.y + K.ch * L.sideS / 2 + 16, P ? 12 : 15, 'rgba(255,255,255,.75)', { stroke: 'rgba(0,0,0,.6)' });
        });
        [0, 1].forEach(i => {
          const p = pilePos(i), c = D.cen[i];
          const lg = dragging && sAdj(D.drag.id, D.top[i]);
          if (lg) { ctx.save(); ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = 26; K.rr(p.x - K.cw / 2 - 5, p.y - K.ch / 2 - 5, K.cw + 10, K.ch + 10, K.cw * .13, 'rgba(125,255,176,.18)', '#7dffb0', 3); ctx.restore(); }
          else if (D.ph === 'play') K.rr(p.x - K.cw / 2 - 3, p.y - K.ch / 2 - 3, K.cw + 6, K.ch + 6, K.cw * .12, null, 'rgba(255,255,255,.16)', 2);
          if (D.faceDown) K.card(-1, p.x, p.y, 0, 1);
          c.forEach((id, k) => {
            const top = k === c.length - 1, r = top ? ((id * 37) % 11 - 5) * .012 : ((id * 53) % 13 - 6) * .03;
            K.card(id, p.x + (top ? 0 : ((id * 29) % 9 - 4)), p.y + (top ? 0 : ((id * 17) % 7 - 3)), r, 1 + (top ? D.pulse[i] * .05 : 0), top && D.pulse[i] > 0 ? { glow: 'rgba(160,230,255,' + D.pulse[i] + ')' } : null);
          });
        });
        if (D.kb && D.ph === 'play') { const p = pilePos(D.pref); ctx.save(); ctx.fillStyle = '#ffe27a'; ctx.translate(p.x, p.y + K.ch / 2 + 14); ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(8, 4); ctx.lineTo(0, -6); ctx.closePath(); ctx.fill(); ctx.restore(); }

        const od = L.od, md = L.md;
        drawStack(D.dn[1], od.x, od.y, 1, 5); K.text(String(D.dn[1]), od.x, od.y + K.ch / 2 + 15, P ? 12 : 15, '#fff', { stroke: 'rgba(0,0,0,.65)' });
        drawStack(D.dn[0], md.x, md.y, 1, 5); K.text(String(D.dn[0]), md.x, md.y + (P ? -K.ch / 2 - 12 : K.ch / 2 + 15), P ? 12 : 15, '#fff', { stroke: 'rgba(0,0,0,.65)' });
        const info = (a, p, left) => {
          K.avatar(a.x, a.y, L.av, M.av[p] || 0, {});
          K.text(nm(p), a.x, a.y + L.av + 13, P ? 11 : 14, '#fff', { stroke: 'rgba(0,0,0,.7)' });
          K.text(tr('{n} left', { n: left }), a.x, a.y + L.av + (P ? 25 : 31), P ? 10 : 12, '#9ad9ee', { stroke: 'rgba(0,0,0,.6)', weight: 800 });
        };
        info(L.oav, 1 - viewer, opLeft()); info(L.mav, viewer, myLeft());

        for (let i = 0; i < 5; i++) if (opresent(i) && !D.ohold[i] && D.ox[i] != null) K.card(-1, D.ox[i], L.oy, 0, L.os);
        const pl = D.ph === 'play';
        for (let i = 0; i < 5; i++) {
          if (D.hand[i] == null || D.hold[i] || (D.drag && D.drag.slot === i)) continue;
          const pe = D.pend[i], id = D.hand[i], lift = i === D.hover && !D.drag ? -12 : 0;
          K.card(id, pe ? pe.x : D.px[i], (pe ? pe.y : D.py[i]) + lift, 0, 1, { alpha: pe ? .65 : 1, glow: pl && opt.hints && !pe && legal(id) ? '#8be8ff' : null, dim: pl && opt.hints && !pe && !legal(id) ? .28 : 0 });
        }
        if (pl && !P && FINE) {
          let c = 0;
          for (let i = 0; i < 5; i++) { if (!present(i) || D.hold[i]) continue; c++; if (D.hand[i] == null || D.px[i] == null || D.pend[i]) continue; K.text(String(c), D.px[i], D.py[i] + K.ch / 2 + 13, 12, 'rgba(255,255,255,.5)', { stroke: 'rgba(0,0,0,.55)', weight: 800 }); }
          if (!D.kb) [0, 1].forEach(i => { const p = pilePos(i); K.text(i ? 'X' : 'Z', p.x, p.y + K.ch / 2 + 15, 12, 'rgba(255,255,255,.45)', { stroke: 'rgba(0,0,0,.55)', weight: 800 }); });
        }
        if (D.drag) K.card(D.drag.id, D.drag.x, D.drag.y, 0, 1.08, { glow: '#fff' });

        if (D.ph === 'stuck') {
          const k = (Math.sin(t * 8) + 1) / 2;
          K.text('No moves\u2026', K.W / 2, L.cy + K.ch / 2 + (P ? 34 : 38), P ? 18 : 22, '#ffe27a', { stroke: 'rgba(0,0,0,.7)', alpha: .6 + k * .4 });
        } else if (pl && !opt.tip && K.t - M.t0 < 12) {
          K.text('Drag a card onto a pile - one rank up or down', K.W / 2, L.cy + K.ch / 2 + (P ? 34 : 40), P ? 12 : 16, 'rgba(255,255,255,.7)', { stroke: 'rgba(0,0,0,.6)' });
        }
        if (M.mode === 'online' && M.role === 'host' && M.cpuSeat && scene === 'game') K.text('CPU', L.oav.x, L.oav.y - L.av - 8, 10, '#ffe27a', { stroke: 'rgba(0,0,0,.6)' });
      }

      function drawTitle(t) {
        const cx = K.W / 2, cy = K.port ? 90 : 92, s = K.port ? .8 : 1;
        [[-1, 6], [1, 20]].forEach(([o, id], i) => K.card(id, cx + o * (K.port ? 56 : 80), cy + Math.sin(t * 3 + i * 3) * 5, o * .2 + Math.sin(t * 3 + i * 3) * .03, s));
        K.text('\u00b11', cx, cy, K.port ? 24 : 32, '#8be8ff', { stroke: '#06121c', alpha: .8 + Math.sin(t * 5) * .2 });
      }

      K.loop((dt, t) => {
        if (scene === 'title') { drawTitle(t); return; }
        simTick(dt);
        drawBoard(t, dt);
      });

      function showTitle() {
        scene = 'title'; K.menuBtn.hidden = true; K.netBadge('');
        M.tok++; M.eng = null; M.role = 'local'; M.mode = 'cpu'; M.q = [];
        K.reset(); D.ph = 'idle'; D.drag = null; D.cen = [[], []]; layout();
        K.show(`<div class="cg-title"><div class="cg-logo">SPEED</div><p class="cg-tag">No turns. Be faster.</p>
<button class="cg-big gold" data-a="cpu">Play vs CPU<small>${opt.diff} opponent</small></button>
<button class="cg-big blue" data-a="online">Play online<small>1 v 1 with a friend</small></button>
<div class="cg-row"><button class="cg-sm" data-a="opts">Options</button><button class="cg-sm" data-a="rules">How to play</button></div>${opt.wins ? `<p style="font-size:12px;opacity:.7">Games won: ${opt.wins}${opt.best ? ' \u00b7 best ' + opt.best + 's' : ''}</p>` : ''}</div>`, a => {
          if (a === 'cpu') newMatch(false);
          else if (a === 'online') startOnline();
          else if (a === 'opts') showOpts('title');
          else if (a === 'rules') showRules('title');
        }, 'clear');
      }
      function showRules(back) { K.show(`<div class="cg-box wide">${SP_RULES}<button class="cg-big slate" data-a="back">Back</button></div>`, () => (back === 'game' ? showMenu() : showTitle())); }
      function showOpts(back) {
        K.show(`<div class="cg-box wide"><p class="cg-kick">Options</p><h3>Game setup</h3>
${K.optRow('CPU speed', 'Reaction time of the computer', 'diff', [['Casual', 'Casual'], ['Quick', 'Quick'], ['Lightning', 'Lightning'], ['Hardest', 'Hardest']])}
${K.optRow('Hints', 'Highlight cards you can play', 'hints', [[true, 'On'], [false, 'Off']])}
${K.optRow('Card back', '', 'back', [['red', 'Red'], ['blue', 'Blue'], ['green', 'Green'], ['purple', 'Purple']])}
<button class="cg-big green" data-a="back">Done</button></div>`, () => (back === 'game' ? showMenu() : showTitle()));
      }
      K.onOpt = k => { if (k === 'back') { K.setBack(...WAR_BACKS[opt.back]); K.fit(true); } };
      function showMenu() {
        K.show(`<div class="cg-box"><p class="cg-kick">${M.mode === 'online' ? 'Menu (game continues)' : 'Paused'}</p><h3>Menu</h3>
<button class="cg-big green" data-a="resume">Resume</button>
<button class="cg-big blue" data-a="rules">How to play</button>
<button class="cg-big slate" data-a="opts">Options</button>
${M.mode === 'online' ? '' : '<button class="cg-big gold" data-a="new">Restart</button>'}
<button class="cg-big red" data-a="quit">${M.mode === 'online' ? 'Leave game' : 'Quit to menu'}</button></div>`, a => {
          if (a === 'resume') K.hide();
          else if (a === 'rules') showRules('game');
          else if (a === 'opts') showOpts('game');
          else if (a === 'new') newMatch(false);
          else if (a === 'quit') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
        });
      }
      K.menuBtn.addEventListener('click', () => { if (scene === 'game') { if (K.paneOpen()) K.hide(); else showMenu(); } });

      function newMatch(online) {
        M.tok++;
        if (!online) { M.mode = 'cpu'; M.role = 'local'; M.cpuSeat = true; M.names = ['You', pick(NAMES)]; M.av = [0, 3 + Math.floor(Math.random() * 5)]; M.pids = []; }
        viewer = 0;
        M.eng = SpGame(); M.q = []; M.clk = 0; M.bot = { at: 0, idle: true }; M.evn = 0; M.shown = false; M.last = null; M.syncAt = 0;
        scene = 'game'; K.menuBtn.hidden = false; K.hide();
        K.netBadge(online ? 'Online' : '');
        if (online) { M.cpuSeat = !M.pids[1]; if (M.pids[1]) api.net.sendTo(M.pids[1], { t: 'setup', names: M.names, av: M.av }); }
        const g = M.eng, tok = M.tok;
        g.deal(); flush(g.take());
        [[.9, 3], [1.7, 2], [2.5, 1]].forEach(([s, n]) => later(s, () => { if (tok === M.tok) flush([{ k: 'cd', n }]); }));
        later(3.3, () => { if (tok === M.tok) { g.start(); flush(g.take()); } });
      }

      function showOver() {
        if (M.shown || scene !== 'game' || !M.last) return;
        M.shown = true;
        const e = M.last, win = e.w === viewer;
        if (win && (M.mode === 'online' || opt.diff !== 'Casual')) { opt.wins = (opt.wins || 0) + 1; opt.tip = true; if (!opt.best || M.secs < opt.best) opt.best = M.secs; K.saveOpt(); api.submit(M.secs); }
        const canNext = M.role !== 'guest';
        K.show(`<div class="cg-box"><p class="cg-kick">Game over</p><h3>${win ? 'You win!' : esc(nm(e.w)) + ' wins'}</h3>
<div class="cg-stats"><div><span>Time</span><b>${M.secs}s</b></div><div><span>Your plays</span><b>${M.myPlays}</b></div><div><span>Speed flips</span><b>${M.flips}</b></div><div><span>Your cards left</span><b>${e.left[viewer]}</b></div></div>
${M.mode === 'online' ? (canNext ? '<button class="cg-big green" data-a="again">Rematch</button><button class="cg-big blue" data-a="lobby">Back to lobby</button>' : '<p>Waiting for the host\u2026</p>') : '<button class="cg-big green" data-a="again">Play again</button>'}
<button class="cg-big slate" data-a="quit">${M.mode === 'online' ? 'Leave' : 'Menu'}</button></div>`, a => {
          if (a === 'again') newMatch(M.mode === 'online');
          else if (a === 'lobby') startOnline();
          else if (a === 'quit') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
        });
      }

      function leaveOnline() { M.tok++; M.mode = 'cpu'; M.role = 'local'; M.eng = null; M.pids = []; api.net.close(); showTitle(); }
      function hookNet() {
        if (M.hooked) return;
        M.hooked = true;
        api.net.on('data', onData);
        api.net.on('leave', p => {
          if (M.mode === 'online' && M.role === 'host' && p && p.id === M.pids[1] && M.eng && !M.cpuSeat) {
            M.cpuSeat = true; M.bot = { at: M.clk + 1, idle: true }; M.names[1] += ' (CPU)'; api.toast('Opponent left. A CPU takes over.');
          }
        });
        api.net.on('rejoin', p => { if (M.mode === 'online' && M.role === 'host' && M.eng && p && p.id === M.pids[1]) sendSync(p.id); });
        api.net.on('lobby', () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); });
        api.net.on('close', reason => {
          if (M.mode !== 'online' || !M.role || M.role === 'local') return;
          M.tok++; M.role = 'local'; M.eng = null; K.sfx('lose'); K.reset();
          const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
          K.show(`<div class="cg-box"><p class="cg-kick">Online</p><h3>${h}</h3><p>The game ended.</p><button class="cg-big green" data-a="room">Online lobby</button><button class="cg-big red" data-a="cpu">Play vs CPU</button></div>`, a => {
            if (a === 'room') startOnline(); else { api.net.close(); newMatch(false); }
          });
        });
        api.interval(() => {
          if (M.mode !== 'online' || scene !== 'game') return;
          const on = api.net.connected;
          K.netBadge(!on && M.role === 'guest' ? 'Reconnecting\u2026' : 'Online' + (M.role === 'guest' && api.net.rtt ? ' \u00b7 ' + api.net.rtt + ' ms' : ''), !on && M.role === 'guest');
        }, 1000);
      }
      function sendSync(id) {
        api.net.sendTo(id, { t: 'setup', names: M.names, av: M.av, resync: 1 });
        api.net.sendTo(id, { t: 'sync', n: M.evn, view: M.eng.view(1) });
        const s = M.eng.s;
        if (s.phase === 'over') api.net.sendTo(id, { t: 'ev', n: M.evn, es: [{ k: 'over', w: s.winner, left: [0, 1].map(q => s.draw[q].length + s.hand[q].filter(x => x != null).length) }] });
      }
      async function startOnline() {
        M.tok++; const tok = M.tok;
        hookNet();
        K.hide(); scene = 'title'; K.menuBtn.hidden = true; K.reset(); D.cen = [[], []]; D.ph = 'idle';
        M.mode = 'online'; M.role = null; M.eng = null;
        const r = await api.net.room({ title: 'Speed', sizes: [2], defaultSize: 2, min: 2, max: 2, bots: false });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { M.mode = 'cpu'; return showTitle(); }
        M.role = r.role;
        if (r.role === 'host') {
          M.names = [r.players[0].name, (r.players[1] || {}).name || 'Player']; M.av = [1, 4]; M.pids = [r.players[0].id, (r.players[1] || {}).id];
          newMatch(true);
        } else K.show(`<div class="cg-box"><p class="cg-kick">Online</p><h3>Connected!</h3><p>Waiting for the host to deal\u2026</p><button class="cg-sm" data-a="leave">Leave</button></div>`, a => { if (a === 'leave') leaveOnline(); });
      }
      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (api.net.role === 'host') {
          if (M.role !== 'host' || !M.eng || from !== M.pids[1] || M.cpuSeat) return;
          if (d.t === 'act') {
            if (M.eng.act(1, d.slot, d.pile)) flush(M.eng.take());
            else api.net.sendTo(from, { t: 'no', slot: d.slot });
          }
          return;
        }
        if (d.t === 'setup') {
          M.tok++; M.mode = 'online'; M.role = 'guest'; viewer = 1; M.names = d.names; M.av = d.av; M.got = 0;
          if (!d.resync) { K.reset(); D.pend = {}; D.cen = [[], []]; }
          scene = 'game'; K.menuBtn.hidden = false; K.hide(); K.netBadge('Online');
        } else if (M.role !== 'guest') return;
        else if (d.t === 'ev') { M.got = d.n; d.es.forEach(handleEvent); }
        else if (d.t === 'no') { const p = D.pend[d.slot]; delete D.pend[d.slot]; bump('Too late!', p ? p.x : K.W / 2, (p ? p.y : L.hy) - 40); }
        else if (d.t === 'sync') { M.got = d.n; K.reset(); applyView(d.view); }
        else if (d.t === 'fs') {
          if (d.n !== M.got || K.busy() || D.drag || Object.keys(D.pend).length || D.ph === 'idle' || D.ph === 'ready') return;
          const v = d.view;
          if (JSON.stringify([v.hand, v.top, v.dn, v.sn]) !== JSON.stringify([D.hand, D.top, D.dn, D.sn])) applyView(v);
        }
      }

      K.fit(true);
      root._t = { M, D, K, SPD, get viewer() { return viewer; }, get scene() { return scene; }, tryPlay, legal, hpos, pilePos, sendSync };
      if (api.net.invite) startOnline(); else showTitle();
      return { destroy() { M.tok++; if (K.ro) K.ro.disconnect(); } };
    }
  });

  const CV_FONT = 'Nunito, Arial Rounded MT Bold, Arial, sans-serif';
  const cvTxt = (t, x, y, s, f, sw, extra) => `<text x="${x}" y="${y}" font-family="${CV_FONT}" font-weight="900" font-size="${s}" fill="${f}" stroke="#121214" stroke-width="${sw}" paint-order="stroke" text-anchor="middle"${extra || ''}>${t}</text>`;
  const cvCard = (x, y, r, rank, suit, s, face) => {
    const col = suit === '\u2665' || suit === '\u2666' ? '#d62839' : '#17171b';
    return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s || 1})"><rect x="-48" y="-68" width="96" height="136" rx="10" fill="#000" opacity=".28" transform="translate(4 7)"/><rect x="-48" y="-68" width="96" height="136" rx="10" fill="#fff"/>${face || ''}<text x="-35" y="-40" font-family="${CV_FONT}" font-weight="900" font-size="26" fill="${col}" text-anchor="middle">${rank}</text><text x="-35" y="-17" font-family="Arial, sans-serif" font-size="22" fill="${col}" text-anchor="middle">${suit}</text>${face ? '' : `<text x="4" y="24" font-family="Arial, sans-serif" font-size="68" fill="${col}" text-anchor="middle">${suit}</text>`}</g>`;
  };
  const cvBack = (x, y, r, c1, c2, s) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s || 1})"><rect x="-48" y="-68" width="96" height="136" rx="10" fill="#000" opacity=".28" transform="translate(4 7)"/><rect x="-48" y="-68" width="96" height="136" rx="10" fill="#fff"/><rect x="-42" y="-62" width="84" height="124" rx="7" fill="${c1}"/><rect x="-36" y="-56" width="72" height="112" rx="5" fill="none" stroke="${c2}" stroke-width="3" opacity=".6"/><path d="M0-26l7 17h19l-15 11 6 18-17-11-17 11 6-18-15-11h19z" fill="#fff" opacity=".9"/></g>`;

  Ameplay.covers['speed'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="sp-g" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="#23708c"/><stop offset=".6" stop-color="#0f3550"/><stop offset="1" stop-color="#06131e"/></radialGradient></defs><rect width="400" height="300" fill="url(#sp-g)"/><g stroke="#9fe8ff" stroke-linecap="round" opacity=".55"><path d="M10 70H110M30 100H150M0 130H90M20 172H130M10 202H110M40 232H150" stroke-width="5"/><path d="M290 70H390M250 100H370M310 130H400M270 172H380M290 202H390M250 232H360" stroke-width="5"/></g>${cvBack(54, 232, -8, '#c0392b', '#ffb0a0', .55)}${cvBack(346, 232, 8, '#c0392b', '#ffb0a0', .55)}${cvCard(134, 140, -9, '9', '\u2660', 1.05)}${cvCard(266, 140, 9, 'Q', '\u2666', 1.05)}<g transform="translate(200 142) rotate(-4)"><path d="M-14-78l-40 70h30l-14 66 54-84h-32l26-52z" fill="#ffd23f" stroke="#121214" stroke-width="6" stroke-linejoin="round"/></g>${cvTxt('\u00b11', 200, 268, 44, '#8be8ff', 7)}</svg>`;

})();
