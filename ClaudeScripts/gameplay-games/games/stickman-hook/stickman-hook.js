
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const sgn = v => v < 0 ? -1 : v > 0 ? 1 : 0;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FONT = 'Nunito, system-ui, -apple-system, Segoe UI, sans-serif';
  const hex = (c, k) => {
    const n = parseInt(c.slice(1), 16);
    let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    r = r | 0; g = g | 0; b = b | 0;
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  };
  const txt = (c, s, x, y, size, col, al = 'center', w = 900, stroke) => {
    c.font = `${w} ${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle';
    if (stroke) { c.lineWidth = Math.max(2, size * .16); c.lineJoin = 'round'; c.strokeStyle = stroke; c.strokeText(s, x, y); }
    c.fillStyle = col; c.fillText(s, x, y);
  };
  const T = (s, o) => window.gpI18n ? window.gpI18n.t(s, o) : o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s;
  const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const gpRng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };

  const sxCss = (id, ac) => {
    const q = '.gm-' + id;
    return `
${q}{--ac:${ac};align-items:stretch;gap:12px;font-family:${FONT}}
${q} *{box-sizing:border-box}
${q} .gx-menu{position:relative;width:100%;max-width:980px;margin:0 auto;border-radius:16px;padding:clamp(12px,1.8vw,20px);color:#eaf0ff;background:radial-gradient(1200px 500px at 20% -10%,color-mix(in srgb,var(--ac) 38%,#0e1630),#0b1226 60%);box-shadow:0 16px 40px -22px rgba(5,10,30,.9);user-select:none}
${q} .gx-menu[hidden],${q} .gx-play[hidden],${q} .gx-ov[hidden]{display:none}
${q} .gx-logo{font:900 clamp(30px,5.4vw,52px)/1 ${FONT};letter-spacing:-.03em;margin:0;text-shadow:0 3px 0 rgba(0,0,0,.35)}
${q} .gx-logo b{color:var(--ac);font-weight:900}
${q} .gx-tag{margin:4px 0 10px;font-weight:700;opacity:.78;font-size:clamp(12px,1.6vw,15px)}
${q} .gx-sec{margin:10px 0 5px;font:900 11px/1 ${FONT};letter-spacing:.14em;text-transform:uppercase;opacity:.65}
${q} .gx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
${q} .gx-chip{appearance:none;border:2px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#eaf0ff;border-radius:999px;padding:8px 14px;font:800 13px/1 ${FONT};cursor:pointer;transition:transform .15s,background .15s,border-color .15s;min-height:36px}
${q} .gx-chip:hover{background:rgba(255,255,255,.16)}
${q} .gx-chip.on{background:var(--ac);border-color:var(--ac);color:#fff;box-shadow:0 6px 16px -8px var(--ac)}
${q} .gx-chip:disabled{opacity:.35;pointer-events:none}
${q} .gx-go{appearance:none;border:0;border-radius:14px;padding:14px 22px;font:900 clamp(14px,2vw,17px)/1 ${FONT};color:#fff;background:var(--ac);cursor:pointer;box-shadow:0 8px 0 color-mix(in srgb,var(--ac) 55%,#000),0 14px 24px -10px rgba(0,0,0,.6);transition:transform .12s,box-shadow .12s;min-height:48px}
${q} .gx-go:hover{transform:translateY(-2px)}
${q} .gx-go:active{transform:translateY(5px);box-shadow:0 3px 0 color-mix(in srgb,var(--ac) 55%,#000)}
${q} .gx-go.alt{background:#2c3a66;box-shadow:0 8px 0 #18213f,0 14px 24px -10px rgba(0,0,0,.6)}
${q} .gx-go.sm{padding:10px 16px;font-size:14px;min-height:40px;box-shadow:0 5px 0 color-mix(in srgb,var(--ac) 55%,#000)}
${q} .gx-go.alt.sm{box-shadow:0 5px 0 #18213f}
${q} .gx-go:disabled{opacity:.4;pointer-events:none}
${q} .gx-modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:8px;margin-top:4px}
${q} .gx-mode{appearance:none;text-align:left;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#eaf0ff;border-radius:12px;padding:10px 12px;cursor:pointer;font-family:${FONT};transition:transform .15s,border-color .15s,background .15s}
${q} .gx-mode:hover{transform:translateY(-2px);background:rgba(255,255,255,.12);border-color:var(--ac)}
${q} .gx-mode b{display:block;font-size:15px;font-weight:900;margin-bottom:3px}
${q} .gx-mode span{display:block;font-size:11px;font-weight:600;opacity:.75;line-height:1.35}
${q} .gx-orow{display:flex;align-items:center;gap:10px;margin:5px 0;flex-wrap:wrap}
${q} .gx-orow .gx-sec{margin:0;min-width:112px}
${q} .gx-orow .gx-row{gap:6px}
${q} .gx-orow .gx-chip{padding:6px 11px;min-height:30px;font-size:12px}
${q} .gx-info{margin-top:8px;padding:8px 12px;border-radius:12px;background:rgba(0,0,0,.28);font-size:13px;font-weight:600;line-height:1.45}
${q} .gx-info b{color:var(--ac)}
${q} .gx-help{margin:14px 0 0;font-size:12px;font-weight:600;opacity:.7;line-height:1.7}
${q} .gx-help kbd{background:rgba(255,255,255,.14);border-radius:5px;padding:1px 6px;font:800 11px ${FONT};color:#eaf0ff}
${q} .gx-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
${q} .gx-play{position:relative;width:100%}
${q} .gx-stage{position:relative;margin:0 auto;container-type:inline-size;border-radius:14px;overflow:hidden;background:#000;line-height:0}
${q} .gx-stage canvas{width:100%!important;border-radius:0;touch-action:none;-webkit-touch-callout:none;display:block}
${q} .gx-ov{position:absolute;inset:0;z-index:3;display:grid;place-items:center;padding:3cqw;background:rgba(6,10,26,.72);backdrop-filter:blur(4px);color:#eaf0ff;line-height:1.3;overflow:auto}
${q} .gx-oc{width:min(100%,560px);text-align:center;padding:2.4cqw 3cqw}
${q} .gx-oh{margin:0 0 1.2cqw;font:900 clamp(20px,5.2cqw,44px)/1.05 ${FONT};letter-spacing:-.02em}
${q} .gx-op{margin:0 0 2cqw;font-weight:700;font-size:clamp(11px,2cqw,16px);opacity:.88}
${q} .gx-ob{display:flex;flex-wrap:wrap;gap:1.4cqw;justify-content:center;margin-top:1.6cqw}
${q} .gx-ob .gx-go{padding:clamp(8px,1.6cqw,14px) clamp(12px,2.4cqw,22px);min-height:0;font-size:clamp(11px,2cqw,16px)}
${q} .gx-stat{display:flex;gap:2cqw;justify-content:center;margin:0 0 2cqw;flex-wrap:wrap}
${q} .gx-stat div{background:rgba(255,255,255,.1);border-radius:10px;padding:.9cqw 2cqw;min-width:11cqw}
${q} .gx-stat span{display:block;font:900 clamp(8px,1.4cqw,11px) ${FONT};letter-spacing:.1em;text-transform:uppercase;opacity:.65}
${q} .gx-stat b{font:900 clamp(14px,3.2cqw,26px) ${FONT}}
${q} .gx-pad{display:none;justify-content:space-between;align-items:flex-end;gap:10px;padding:10px 4px 2px;touch-action:none;user-select:none;-webkit-user-select:none}
${q} .gx-pad.on{display:flex}
${q} .gx-pg{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}
${q} .gx-pg.r{justify-content:flex-end}
${q} .gx-pb{width:clamp(54px,17vw,78px);height:clamp(54px,17vw,78px);border-radius:50%;border:3px solid rgba(255,255,255,.55);background:color-mix(in srgb,var(--ac) 55%,#14204a);color:#fff;font:900 clamp(11px,3.3vw,15px)/1.1 ${FONT};display:grid;place-items:center;text-align:center;touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:0 5px 0 rgba(0,0,0,.35);user-select:none;-webkit-user-select:none}
${q} .gx-pb.mv{border-radius:22px;width:clamp(62px,19vw,92px);background:#27386b}
${q} .gx-pb.on{filter:brightness(1.5);transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}
${q} .gx-pb.big{width:clamp(66px,21vw,96px);height:clamp(66px,21vw,96px)}
${q} .gx-pb.gold{background:#c78a07}
@media (max-width:640px){${q} .gx-menu{padding:12px}${q} .gx-chip{padding:7px 11px;font-size:12px}}
`;
  };

  function makeAudio(api) {
    let ac = null, mg = null, nb = null;
    const A = {};
    A.ctx = () => {
      if (api.muted) return null;
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ac = new C(); } catch (e) { return null; }
        mg = ac.createGain(); mg.gain.value = .55; mg.connect(ac.destination);
        nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    A.tone = (type, f0, f1, dur, vol, at = 0) => {
      const a = A.ctx(); if (!a || vol <= 0) return;
      const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(mg); o.start(t); o.stop(t + dur + .03);
    };
    A.noise = (ft, f0, f1, q, dur, vol, at = 0, att = .005) => {
      const a = A.ctx(); if (!a || vol <= 0) return;
      const t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nb; s.loop = true; f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(mg); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
    };
    const gate = {};
    A.play = (name, gap = 0) => {
      const f = A.bank && A.bank[name];
      if (!f || api.muted) return;
      const now = performance.now();
      if (now < (gate[name] || 0)) return;
      gate[name] = now + gap;
      try { f(A); } catch (e) {}
    };
    A.destroy = () => { try { if (ac) ac.close(); } catch (e) {} ac = null; };
    return A;
  }

  function makeStage(root, api, id, W, H, padDefs) {
    root.innerHTML = '<div class="gx-menu" data-i18n></div><div class="gx-play" data-i18n hidden><div class="gx-stage"><div class="gx-ov" hidden></div></div><div class="gx-pad"></div></div>';
    const menuEl = root.children[0], playEl = root.children[1], stage = playEl.children[0], ovEl = stage.children[0], padEl = playEl.children[1];
    const cv = api.canvas(W, H, stage);
    stage.prepend(cv.canvas);
    stage.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
    const st = { root, api, W, H, cv, ctx: cv.ctx, canvas: cv.canvas, menuEl, playEl, stage, ovEl, padEl, mask: 0, touch: matchMedia('(pointer: coarse)').matches, onAct: null, onOpt: null };
    st.showMenu = html => { st.hideOv(); menuEl.hidden = false; playEl.hidden = true; if (html != null) menuEl.innerHTML = html; };
    st.showPlay = () => { menuEl.hidden = true; playEl.hidden = false; };
    st.ov = html => { ovEl.innerHTML = html; ovEl.hidden = false; };
    st.hideOv = () => { ovEl.hidden = true; ovEl.innerHTML = ''; };
    st.btn = (a, text, cls = '', data = '') => `<button type="button" class="gx-go ${cls}" data-a="${a}" ${data}>${text}</button>`;
    st.card = (title, text, btns, extra = '') => st.ov(`<div class="gx-oc"><h3 class="gx-oh">${title}</h3>${text ? `<p class="gx-op">${text}</p>` : ''}${extra}<div class="gx-ob">${btns}</div></div>`);
    st.stats = list => `<div class="gx-stat">${list.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
    st.orow = (label, html) => `<div class="gx-orow"><span class="gx-sec">${label}</span>${html}</div>`;
    st.chips = (key, list, cur) => `<div class="gx-row">${list.map(([v, l]) => `<button type="button" class="gx-chip${JSON.stringify(v) === JSON.stringify(cur) ? ' on' : ''}" data-opt="${key}" data-val="${esc(JSON.stringify(v))}">${l}</button>`).join('')}</div>`;
    st.click = () => { const A = st.audio; if (A && A.bank && A.bank.click) A.play('click'); };
    const click = e => {
      const o = e.target.closest('[data-opt]');
      if (o && menuEl.contains(o)) { if (st.onOpt) st.onOpt(o.dataset.opt, JSON.parse(o.dataset.val)); return; }
      const a = e.target.closest('[data-a]');
      if (a && !a.disabled && st.onAct) { st.click(); st.onAct(a.dataset.a, Object.assign({}, a.dataset)); }
    };
    menuEl.addEventListener('click', click);
    ovEl.addEventListener('click', click);
    if (padDefs) {
      const side = s => padDefs.filter(b => b.s === s).map(b => `<button type="button" class="gx-pb ${b.c || ''}" data-b="${b.b}">${b.t}</button>`).join('');
      padEl.innerHTML = `<div class="gx-pg l">${side('l')}</div><div class="gx-pg r">${side('r')}</div>`;
      const ptr = new Map();
      const recompute = () => { let m = 0; for (const b of ptr.values()) m |= b; st.mask = m; padEl.querySelectorAll('[data-b]').forEach(el => el.classList.toggle('on', !!(m & +el.dataset.b))); };
      const sync = () => padEl.classList.toggle('on', st.touch);
      st.syncPad = sync; sync();
      padEl.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-b]'); if (!b) return;
        e.preventDefault(); st.touch = true; if (st.audio) st.audio.ctx();
        ptr.set(e.pointerId, +b.dataset.b); recompute();
        if (st.onPad) st.onPad(+b.dataset.b, true);
      });
      api.on(window, 'pointermove', e => {
        if (!ptr.has(e.pointerId)) return;
        const el = document.elementFromPoint(e.clientX, e.clientY), b = el && el.closest && el.closest('.gx-pad [data-b]');
        const nb = b ? +b.dataset.b : 0;
        if (nb && ptr.get(e.pointerId) !== nb) { ptr.set(e.pointerId, nb); recompute(); if (st.onPad) st.onPad(nb, true); }
      });
      const up = e => { if (ptr.delete(e.pointerId)) recompute(); };
      api.on(window, 'pointerup', up); api.on(window, 'pointercancel', up);
      api.on(window, 'pointerdown', e => { if (e.pointerType === 'touch' && !st.touch) { st.touch = true; sync(); } }, { capture: true });
      api.on(window, 'blur', () => { ptr.clear(); recompute(); });
    }
    return st;
  }

  {

    const SL_STEP = 1 / 120, SL_G = 1500, SL_R = 13, SL_RANGE = 390, SL_FLOOR = 640, SL_VMAX = 1750;
    const SL_WORLDS = [
      { n: 'Sunny Hills', th: 'hills', need: 0 },
      { n: 'Iron Works', th: 'works', need: 0 },
      { n: 'Night Sky', th: 'night', need: 0 }
    ];
    const SL_LEVELS = [];
    const SL_SKINS = [
      { id: 'ink', n: 'Classic', cost: 0, body: '#1d2333', head: '#1d2333', hat: '', trail: '#ffffff' },
      { id: 'red', n: 'Red Rocket', cost: 40, body: '#d9344a', head: '#d9344a', hat: 'band', hc: '#ffd23a', trail: '#ff8a5c' },
      { id: 'leaf', n: 'Leafy', cost: 60, body: '#2f9e57', head: '#2f9e57', hat: 'cap', hc: '#ffcf3a', trail: '#9df07a' },
      { id: 'sky', n: 'Sky Diver', cost: 80, body: '#2f7fe0', head: '#2f7fe0', hat: 'helm', hc: '#e8eef8', trail: '#9fd2ff' },
      { id: 'grape', n: 'Grape', cost: 100, body: '#7b4ad6', head: '#7b4ad6', hat: 'band', hc: '#ff6fb1', trail: '#d3a6ff' },
      { id: 'tiger', n: 'Tiger', cost: 140, body: '#f28a1c', head: '#f28a1c', hat: 'ears', hc: '#1d2333', trail: '#ffc36a' },
      { id: 'ghost', n: 'Ghost', cost: 180, body: '#e9eef7', head: '#e9eef7', hat: '', trail: '#c9d8ff', line: '#7d8aa8' },
      { id: 'king', n: 'King', cost: 0, stars: 60, body: '#2a2f45', head: '#2a2f45', hat: 'crown', hc: '#ffd23a', trail: '#ffe27a' },
      { id: 'gold', n: 'Gold Star', cost: 0, stars: 90, body: '#e0a91a', head: '#e0a91a', hat: 'halo', hc: '#fff3b0', trail: '#fff1a0' }
    ];

    const hk = (x, gap, ys, k) => ys.map((y, i) => [k || 'h', x + gap * i, y]);
    const L = (n, par, ...parts) => {
      const o = [].concat(...parts);
      let mx = 0;
      for (const q of o) if (q[0][0] === 'h' || q[0] === 'p' || q[0] === 'b') mx = Math.max(mx, q[1] + (q[0] === 'hm' ? Math.abs(q[3]) : 0));
      return { n, par, f: mx + 420, o };
    };
    SL_LEVELS.push([
      L('First Swing', 7, hk(330, 320, [170, 170, 170, 170, 170, 170, 170, 170]), [['g', 970, 420], ['g', 1610, 420], ['g', 2250, 420]]),
      L('Ups and Downs', 8, hk(330, 320, [170, 110, 210, 100, 200, 90, 190, 120, 170]), [['g', 970, 380], ['g', 1610, 380], ['g', 2250, 380], ['g', 2730, 380]]),
      L('Long Gaps', 8, [['h', 330, 170], ['h', 700, 160], ['h', 1100, 170], ['h', 1480, 150], ['h', 1880, 170], ['h', 2260, 160], ['h', 2660, 180], ['h', 3040, 170]], [['g', 900, 270], ['g', 1680, 260], ['g', 2460, 270]]),
      L('Boing', 8, hk(330, 320, [170, 160]), [['p', 1000, 600, 200, 0]], hk(1350, 320, [120, 150, 170]), [['p', 2350, 600, 200, 10]], hk(2700, 320, [110, 150, 170]), [['g', 1000, 360], ['g', 1000, 300], ['g', 2350, 330], ['g', 3180, 390]]),
      L('Climb', 10, hk(330, 300, [200, 150, 100, 50, 0, -50, -100]), hk(2450, 320, [-60, 0, 60, 120, 170]), [['g', 1696, 256], ['g', 2303, 195], ['g', 2930, 280], ['g', 3570, 380]]),
      L('Up and Over', 11, hk(330, 320, [170, 140]), [['w', 920, 330, 100, 320]], hk(1030, 320, [40, 110]), [['w', 1560, 300, 100, 350]], hk(1700, 320, [20, 100, 160]), [['w', 2560, 360, 120, 290]], hk(2700, 320, [60, 140, 170]), [['g', 970, 260], ['g', 1610, 230], ['g', 2620, 290], ['g', 1860, 150]]),
      L('Bumpers', 10, [['h', 330, 170], ['b', 650, 470, 55], ['h', 900, 150], ['b', 1180, 450, 55], ['h', 1440, 130], ['h', 1760, 160], ['b', 2060, 470, 55], ['h', 2320, 150], ['b', 2600, 440, 55], ['h', 2860, 140], ['h', 3180, 170]], [['g', 650, 300], ['g', 1180, 290], ['g', 2060, 300], ['g', 2600, 280]]),
      L('Rollercoaster', 10, hk(330, 300, [200, 150, 90, 30, -30]), [['p', 1950, 600, 220, 15]], hk(2350, 310, [60, 120, 180, 120, 60, 120, 170]), [['g', 1665, 314], ['g', 1882, 421], ['g', 2660, 400], ['g', 3280, 400], ['g', 3900, 380]]),
      L('Pad Hopper', 9, [['h', 330, 170], ['p', 720, 600, 170, 14], ['p', 1140, 600, 170, 14], ['p', 1560, 600, 170, 14], ['h', 1920, 140], ['h', 2240, 160], ['p', 2620, 600, 170, 14], ['p', 3040, 600, 170, 14], ['h', 3400, 130], ['h', 3720, 170]], [['g', 936, 325], ['g', 1321, 360], ['g', 2830, 300], ['g', 3560, 400]]),
      L('Hilltop', 10, hk(330, 320, [170, 120]), [['b', 900, 470, 50]], hk(1150, 320, [90]), [['w', 1360, 300, 100, 350]], hk(1500, 330, [0, 100]), [['p', 2120, 600, 180, 8]], hk(2450, 320, [80, 160]), [['w', 3000, 330, 100, 320]], hk(3150, 320, [40, 120, 170]), [['g', 900, 300], ['g', 1410, 220], ['g', 1532, 315], ['g', 3310, 120]])
    ]);
    SL_LEVELS.push([
      L('Sawmill', 7, hk(330, 320, [170, 150, 150, 140, 150, 160, 170]), [['s', 490, 570, 46], ['s', 810, 560, 46], ['s', 1130, 570, 46], ['s', 1450, 560, 46], ['s', 1770, 570, 46], ['s', 2090, 560, 46]], [['g', 970, 400], ['g', 1610, 400], ['g', 2250, 410]]),
      L('Drifting Hooks', 7, [['h', 330, 170], ['hm', 650, 160, 0, 70, 2.2, 0], ['hm', 970, 150, 90, 0, 2.6, 0], ['hm', 1290, 140, 0, 80, 2, 1.5], ['h', 1610, 150], ['hm', 1930, 150, 0, 90, 1.8, 0], ['hm', 2250, 150, 100, 0, 2.4, 2], ['h', 2570, 170]], [['g', 810, 380], ['g', 1450, 380], ['g', 2090, 380], ['g', 2410, 380]]),
      L('Ring Road', 8, hk(330, 320, [170, 160]), [['r', 860, 260, -15]], hk(1330, 320, [140]), [['r', 1560, 250, -20]], hk(2050, 320, [150, 160]), [['r', 2600, 250, -10]], hk(3050, 320, [150, 170]), [['g', 1060, 227], ['g', 1160, 226], ['g', 1790, 195], ['g', 2840, 236]]),
      L('Saw Gate', 7, hk(330, 330, [170, 160]), [['s', 820, 215, 38], ['s', 820, 480, 38]], hk(990, 330, [150]), [['s', 1160, 230, 38], ['s', 1160, 500, 38]], hk(1320, 330, [160]), [['s', 1490, 220, 38], ['s', 1490, 490, 38]], hk(1650, 330, [160, 150, 170]), [['g', 820, 350], ['g', 1160, 365], ['g', 1490, 355], ['g', 2150, 420]]),
      L('Swinging Saws', 7, hk(330, 320, [170, 150, 150, 150, 140, 160, 170]), [['s', 810, 390, 40, 0, 150, 2.4], ['s', 1130, 390, 40, 0, 150, 2.4, 1.2], ['s', 1450, 390, 40, 0, 150, 2], ['s', 1770, 390, 40, 0, 150, 2.2, 2]], [['g', 815, 311], ['g', 1450, 290], ['g', 2250, 400]]),
      L('Spinners', 8, hk(330, 320, [170, 150]), [['sr', 880, 360, 120, 30, 1.6, 2]], hk(1110, 330, [140]), [['sr', 1380, 350, 130, 30, -1.4, 3]], hk(1640, 330, [140, 150]), [['sr', 2140, 380, 120, 30, 1.8, 2]], hk(2380, 320, [150, 170]), [['g', 880, 360], ['g', 1380, 350], ['g', 2140, 380], ['g', 2860, 400]]),
      L('Low Ceiling', 7, hk(330, 320, [170, 150, 150, 150, 150, 150, 150, 170]), [['k', 560, 40, 1700, 30, 1], ['k', 1050, 570, 280, 30, 0], ['k', 1690, 570, 280, 30, 0]], [['g', 800, 360], ['g', 1130, 330], ['g', 1450, 330], ['g', 1770, 330], ['g', 2090, 330]]),
      L('Ring Rush', 8, [['h', 330, 170], ['r', 560, 300, -25], ['r', 1000, 160, 0], ['h', 1350, 150], ['r', 1600, 290, -30], ['r', 2050, 140, 5], ['h', 2400, 140], ['h', 2720, 160], ['r', 2960, 290, -25], ['r', 3400, 150, 0], ['h', 3760, 160], ['h', 4080, 170]], [['g', 780, 200], ['g', 1200, 179], ['g', 1830, 190], ['g', 3180, 200]]),
      L('Shift Work', 7, [['h', 330, 170], ['hm', 660, 150, 0, 90, 2, 0], ['s', 810, 530, 44, 120, 0, 2.2], ['hm', 990, 140, 0, 90, 2, 1], ['s', 1150, 530, 44, 120, 0, 2.2, 1.1], ['hm', 1320, 150, 100, 0, 2.4, 0], ['sr', 1560, 330, 110, 28, 1.8, 2], ['h', 1800, 130], ['h', 2140, 150], ['s', 2310, 520, 44, 0, 0, 1], ['hm', 2470, 150, 0, 80, 2, .5], ['h', 2800, 170]], [['g', 1150, 360], ['g', 1560, 330], ['g', 2310, 360], ['g', 2640, 400]]),
      L('The Works', 8, [['h', 330, 170], ['s', 500, 570, 46], ['hm', 650, 150, 0, 70, 2.2, 0], ['r', 860, 280, -20], ['h', 1300, 120], ['sr', 1540, 340, 120, 30, -1.6, 2], ['h', 1770, 130], ['k', 1860, 570, 420, 30, 0], ['p', 2070, 555, 160, 10], ['h', 2450, 90], ['s', 2620, 240, 40, 0, 120, 2], ['h', 2800, 140], ['hm', 3130, 150, 0, 80, 2, 0], ['k', 3200, 40, 400, 30, 1], ['h', 3460, 160], ['h', 3780, 170]], [['g', 1080, 210], ['g', 1540, 340], ['g', 2070, 320], ['g', 2975, 300], ['g', 3620, 420]])
    ]);
    SL_LEVELS.push([
      L('Crumble', 7, [['h', 330, 170]], hk(650, 320, [160, 150, 150, 150, 160], 'hc'), hk(2250, 320, [150, 170]), [['g', 810, 380], ['g', 1130, 380], ['g', 1450, 380], ['g', 1770, 380]]),
      L('Tailwind', 7, hk(330, 320, [170, 160]), [['wd', 800, -300, 1000, 940, 520, 0]], hk(1100, 380, [160, 150, 150]), hk(2200, 320, [160, 150, 170]), [['g', 1290, 220], ['g', 1670, 220], ['g', 2520, 400], ['g', 3000, 400]]),
      L('Updraft', 8, hk(330, 320, [170, 160]), [['wd', 830, -300, 260, 940, 0, -1900]], hk(1050, 320, [-80, -40]), [['wd', 1530, -300, 240, 940, 0, -1900]], hk(1750, 320, [60, 150]), [['wd', 2240, -300, 240, 940, 0, -1900]], hk(2460, 320, [-40, 60, 170]), [['g', 960, 100], ['g', 1650, 120], ['g', 2360, 120], ['g', 3100, 380]]),
      L('Star Steps', 9, [['h', 330, 170], ['hc', 620, 130], ['h', 910, 90], ['hc', 1200, 50], ['h', 1490, 10], ['b', 1720, 420, 55], ['hc', 1960, 120], ['h', 2280, 150], ['hc', 2580, 120], ['h', 2880, 150], ['h', 3200, 170]], [['g', 1099, 378], ['g', 1622, 319], ['g', 1720, 260], ['g', 2730, 380]]),
      L('Pinball', 9, [['h', 330, 170], ['b', 600, 450, 50], ['b', 790, 330, 40], ['h', 1000, 130], ['s', 1180, 570, 50], ['b', 1300, 420, 50], ['b', 1480, 300, 40], ['h', 1700, 130], ['b', 1980, 450, 50], ['h', 2220, 140], ['b', 2500, 430, 50], ['b', 2690, 310, 40], ['h', 2900, 140], ['h', 3220, 170]], [['g', 790, 210], ['g', 1480, 180], ['g', 1980, 300], ['g', 2690, 190]]),
      L('Breakaway', 8, [['h', 330, 170], ['hc', 650, 150], ['hm', 960, 140, 0, 80, 2.2, 0], ['hc', 1280, 130], ['s', 1440, 530, 44], ['hm', 1600, 140, 100, 0, 2.4, 0], ['hc', 1920, 140], ['h', 2240, 150], ['hc', 2560, 150], ['s', 2720, 530, 44], ['hm', 2880, 150, 0, 80, 2, 1], ['h', 3200, 170]], [['g', 810, 380], ['g', 1440, 360], ['g', 2080, 380], ['g', 2720, 360]]),
      L('Gauntlet', 8, [['h', 330, 170], ['h', 650, 150], ['k', 750, 570, 1500, 30, 0], ['sr', 900, 330, 110, 28, 1.6, 2], ['hc', 1150, 140], ['s', 1320, 260, 40, 0, 120, 2], ['h', 1480, 140], ['wd', 1600, -300, 520, 940, 420, 0], ['hm', 1880, 140, 0, 80, 2, 0], ['h', 2220, 140], ['sr', 2470, 330, 110, 28, -1.7, 2], ['h', 2720, 150], ['h', 3040, 170]], [['g', 900, 330], ['g', 1320, 420], ['g', 2050, 300], ['g', 2470, 330]]),
      L('Storm', 9, [['h', 330, 170], ['wd', 500, -300, 700, 940, -260, 0], ['h', 650, 150], ['h', 960, 150], ['wd', 1200, -300, 240, 940, 0, -1800], ['hc', 1450, -40], ['s', 1600, 300, 44, 0, 160, 2.2], ['h', 1760, 60], ['b', 2000, 470, 55], ['hm', 2260, 120, 90, 0, 2.2, 0], ['h', 2600, 150], ['wd', 2760, -300, 600, 940, 380, 0], ['h', 3050, 150], ['h', 3400, 170]], [['g', 800, 400], ['g', 1320, 120], ['g', 2000, 300], ['g', 2430, 400], ['g', 3220, 400]]),
      L('Long Night', 10, [['h', 330, 170], ['h', 650, 150], ['r', 860, 280, -20], ['hc', 1300, 120], ['s', 1460, 540, 44, 140, 0, 2.4], ['hm', 1620, 130, 0, 90, 2, 0], ['p', 1930, 600, 170, 10], ['h', 2280, 70], ['sr', 2520, 300, 120, 28, -1.7, 3], ['hc', 2760, 120], ['h', 3080, 140], ['wd', 3200, -300, 240, 940, 0, -1800], ['h', 3440, -40], ['hc', 3760, 60], ['h', 4080, 150], ['h', 4400, 170]], [['g', 1080, 210], ['g', 1930, 360], ['g', 2520, 300], ['g', 3320, 100], ['g', 4240, 400]]),
      L('Last Line', 9, [['h', 330, 170], ['s', 490, 570, 46], ['hm', 650, 150, 0, 80, 2, 0], ['hc', 970, 140], ['wd', 1080, -300, 220, 940, 0, -1900], ['h', 1300, -60], ['r', 1560, 60, 10], ['hc', 2000, 110], ['sr', 2240, 330, 120, 28, 1.8, 2], ['hm', 2480, 130, 100, 0, 2.4, 0], ['k', 2550, 570, 700, 30, 0], ['b', 2800, 430, 50], ['hc', 3080, 120], ['s', 3240, 250, 40, 0, 130, 2], ['h', 3400, 140], ['hm', 3720, 140, 0, 90, 2, 0], ['h', 4040, 170]], [['g', 1190, 120], ['g', 1780, 80], ['g', 2266, 272], ['g', 2800, 280], ['g', 3880, 400]])
    ]);


    function slCompile(def) {
      const S = { def, t: 0, run: 0, ph: 'ready', pt: 0, px: 100, py: 380 - SL_R, vx: 0, vy: 0, att: -1, L: 0, Lmin: 0, hold: false, prev: false, spin: 0, rot: 0, ground: true, gems: 0, gemsTot: 0, best: 0, ev: [], hooks: [], walls: [], pads: [], bumps: [], saws: [], spikes: [], gemL: [], rings: [], winds: [], fin: def.f, endless: !!def.endless, gen: 0, rng: null, die: '', tid: -1, attT: 0, lastHit: 0 };
      S.walls.push({ x: -500, y: 380, w: 640, h: 400 });
      if (def.endless) { S.rng = gpRng(def.seed || 1); S.fin = 1e9; S.gen = 0; }
      for (const o of def.o || []) slAdd(S, o);
      if (def.endless) slGen(S, 2400);
      S.gemsTot = S.gemL.length;
      slMove(S);
      return S;
    }
    function slAdd(S, o) {
      const k = o[0];
      if (k === 'h' || k === 'hm' || k === 'hc') S.hooks.push({ x: o[1], y: o[2], x0: o[1], y0: o[2], ax: k === 'hm' ? o[3] : 0, ay: k === 'hm' ? o[4] : 0, per: k === 'hm' ? o[5] : 1, ph: k === 'hm' ? o[6] || 0 : 0, c: k === 'hc', br: 0, bt: 0, vx: 0, vy: 0, pulse: 0 });
      else if (k === 'w') S.walls.push({ x: o[1], y: o[2], w: o[3], h: o[4] });
      else if (k === 'p') { const a = o[4] * Math.PI / 180; S.pads.push({ x: o[1], y: o[2], w: o[3], tx: Math.cos(a), ty: Math.sin(a), nx: Math.sin(a), ny: -Math.cos(a), sq: 0 }); }
      else if (k === 'b') S.bumps.push({ x: o[1], y: o[2], r: o[3], sq: 0 });
      else if (k === 's') S.saws.push({ x0: o[1], y0: o[2], r: o[3], ax: o[4] || 0, ay: o[5] || 0, per: o[6] || 1, ph: o[7] || 0, cx: 0, cy: 0, R: 0, sp: 0, i: 0, n: 0, x: o[1], y: o[2] });
      else if (k === 'sr') { for (let i = 0; i < o[6]; i++) S.saws.push({ x0: 0, y0: 0, r: o[4], ax: 0, ay: 0, per: 1, ph: 0, cx: o[1], cy: o[2], R: o[3], sp: o[5], i, n: o[6], x: o[1], y: o[2] }); }
      else if (k === 'k') S.spikes.push({ x: o[1], y: o[2], w: o[3], h: o[4], d: o[5] });
      else if (k === 'g') S.gemL.push({ x: o[1], y: o[2], got: 0, t: 0 });
      else if (k === 'r') { const a = o[3] * Math.PI / 180; S.rings.push({ x: o[1], y: o[2], dx: Math.cos(a), dy: Math.sin(a), cd: 0, fx: 0 }); }
      else if (k === 'wd') S.winds.push({ x: o[1], y: o[2], w: o[3], h: o[4], fx: o[5], fy: o[6] });
    }
    function slGen(S, upto) {
      const R = S.rng;
      if (!S.gen) { S.hooks.push({ x: 330, y: 170, x0: 330, y0: 170, ax: 0, ay: 0, per: 1, ph: 0, c: false, br: 0, bt: 0, vx: 0, vy: 0, pulse: 0 }); S.gen = 330; S.gy = 170; }
      while (S.gen < upto) {
        const d = Math.min(1, S.gen / 30000);
        const gap = 280 + R() * (70 + 120 * d);
        const x = S.gen + gap;
        const y = clamp(S.gy + (R() - .5) * (120 + 120 * d), 40, 230);
        const roll = R();
        if (d > .08 && roll < .12) { S.pads.push({ x: x, y: 600, w: 180, tx: 1, ty: 0, nx: 0, ny: -1, sq: 0 }); S.gemL.push({ x: x, y: 360, got: 0, t: 0 }); S.gen = x; continue; }
        const mv = d > .15 && R() < .25 + .3 * d, cr = !mv && d > .3 && R() < .2;
        S.hooks.push({ x, y, x0: x, y0: y, ax: mv && R() < .5 ? 60 + 40 * R() : 0, ay: mv ? 50 + 40 * R() : 0, per: 2 + R(), ph: R() * 6, c: cr, br: 0, bt: 0, vx: 0, vy: 0, pulse: 0 });
        if (d > .05 && R() < .35 + .3 * d) S.saws.push({ x0: x - gap / 2, y0: 520 + R() * 40, r: 40 + 10 * R(), ax: d > .4 && R() < .5 ? 90 : 0, ay: 0, per: 2.2, ph: R() * 6, cx: 0, cy: 0, R: 0, sp: 0, i: 0, n: 0, x: 0, y: 0 });
        if (R() < .55) S.gemL.push({ x: x - gap / 2, y: y + 200 + R() * 80, got: 0, t: 0 });
        S.gen = x; S.gy = y;
      }
    }
    function slMove(S) {
      const t = S.t;
      for (const h of S.hooks) {
        if (h.ax || h.ay) {
          const w = TAU / h.per, s = Math.sin(t * w + h.ph), c = Math.cos(t * w + h.ph);
          h.x = h.x0 + h.ax * s; h.y = h.y0 + h.ay * s; h.vx = h.ax * w * c; h.vy = h.ay * w * c;
        }
      }
      for (const s of S.saws) {
        if (s.n) { const a = t * s.sp + TAU * s.i / s.n; s.x = s.cx + Math.cos(a) * s.R; s.y = s.cy + Math.sin(a) * s.R; }
        else if (s.ax || s.ay) { const v = Math.sin(t * TAU / s.per + s.ph); s.x = s.x0 + s.ax * v; s.y = s.y0 + s.ay * v; }
        else { s.x = s.x0; s.y = s.y0; }
      }
    }
    function slTarget(S) {
      let best = -1, bs = 1e9;
      const dir = S.vx < -60 ? -1 : 1;
      for (let i = 0; i < S.hooks.length; i++) {
        const h = S.hooks[i];
        if (h.br) continue;
        const dx = h.x - S.px, dy = h.y - S.py;
        if (dx < -SL_RANGE || dx > SL_RANGE) continue;
        const d = Math.hypot(dx, dy);
        if (d > SL_RANGE) continue;
        let s = d;
        if (dx * dir < -30) s += 150;
        if (dy > 40) s += 120;
        if (s < bs) { bs = s; best = i; }
      }
      return best;
    }
    function slEv(S, k, a, b) { S.ev.push(k, a || 0, b || 0); }
    function slDie(S, why) {
      if (S.ph === 'dead' || S.ph === 'won') return;
      S.ph = 'dead'; S.pt = 0; S.die = why; S.att = -1;
      slEv(S, 6, S.px, S.py);
    }
    function slStep(S, hold) {
      const dt = SL_STEP;
      if (S.ph === 'dead' || S.ph === 'won') {
        S.pt += dt;
        if (S.ph === 'won') { S.vy += SL_G * .25 * dt; S.vx *= .99; S.px += S.vx * dt; S.py += S.vy * dt; S.rot += S.spin * dt; S.t += dt; slMove(S); }
        S.prev = hold;
        return;
      }
      S.t += dt;
      if (S.ph === 'run') S.run += dt;
      slMove(S);
      if (S.endless && S.px + 1600 > S.gen) slGen(S, S.gen + 1200);
      const press = hold && !S.prev;
      S.prev = hold;
      if (hold && S.att < 0) {
        const k = slTarget(S);
        if (k >= 0) {
          const h = S.hooks[k];
          if (S.ph === 'ready') { S.ph = 'run'; if (S.ground) { S.vx = 330; S.vy = -430; S.py -= 2; } }
          S.att = k; S.attT = 0;
          const d = Math.hypot(h.x - S.px, h.y - S.py);
          S.L = Math.max(36, d); S.Lmin = Math.max(36, d * .82);
          h.pulse = 1;
          if (h.c && !h.bt) h.bt = .001;
          slEv(S, 1, k, press ? 1 : 0);
        }
      } else if (!hold && S.att >= 0) {
        const h = S.hooks[S.att];
        const dx = S.px - h.x, dy = S.py - h.y, d = Math.hypot(dx, dy) || 1;
        const vt = ((S.vx - h.vx) * -dy + (S.vy - h.vy) * dx) / d;
        S.spin = clamp(vt / Math.max(60, S.L), -14, 14);
        S.att = -1;
        slEv(S, 2, 0, 0);
      }
      for (const h of S.hooks) {
        if (h.pulse > 0) h.pulse = Math.max(0, h.pulse - dt * 3);
        if (h.bt > 0 && !h.br) { h.bt += dt; if (h.bt > .85) { h.br = 1; slEv(S, 7, h.x, h.y); if (S.att >= 0 && S.hooks[S.att] === h) { S.att = -1; S.spin = 3; } } }
      }
      if (S.ph === 'ready') { S.rot = 0; return; }
      if (S.att >= 0) {
        const h = S.hooks[S.att];
        S.attT += dt;
        const dx = S.px - h.x, dy = S.py - h.y, d = Math.hypot(dx, dy) || 1;
        const tx = -dy / d, ty = dx / d;
        const vt = (S.vx - h.vx) * tx + (S.vy - h.vy) * ty;
        const sp = Math.abs(vt);
        let dir = sgn(vt);
        if (sp < 40) dir = S.px < h.x ? 1 : -1;
        const push = sp < 300 ? 620 * (1 - sp / 300) + 140 : 140;
        S.vx += tx * dir * push * dt; S.vy += ty * dir * push * dt;
        if (S.L > S.Lmin) S.L = Math.max(S.Lmin, S.L - 70 * dt);
        S.rot = Math.atan2(dx, -dy) + Math.PI;
      } else {
        S.rot += S.spin * dt;
        S.spin *= Math.pow(.6, dt);
      }
      S.vy += SL_G * dt;
      for (const w of S.winds) if (S.px > w.x && S.px < w.x + w.w && S.py > w.y && S.py < w.y + w.h) { S.vx += w.fx * dt; S.vy += w.fy * dt; }
      const dr = 1 - .06 * dt;
      S.vx *= dr; S.vy *= dr;
      const v2 = S.vx * S.vx + S.vy * S.vy;
      if (v2 > SL_VMAX * SL_VMAX) { const k = SL_VMAX / Math.sqrt(v2); S.vx *= k; S.vy *= k; }
      S.px += S.vx * dt; S.py += S.vy * dt;
      if (S.att >= 0) {
        const h = S.hooks[S.att];
        const dx = S.px - h.x, dy = S.py - h.y, d = Math.hypot(dx, dy) || 1;
        if (d > S.L) {
          const nx = dx / d, ny = dy / d;
          S.px = h.x + nx * S.L; S.py = h.y + ny * S.L;
          const vr = (S.vx - h.vx) * nx + (S.vy - h.vy) * ny;
          if (vr > 0) { S.vx -= nx * vr; S.vy -= ny * vr; }
        }
      }
      S.ground = false;
      for (const w of S.walls) {
        const cx = S.px < w.x ? w.x : S.px > w.x + w.w ? w.x + w.w : S.px, cy = S.py < w.y ? w.y : S.py > w.y + w.h ? w.y + w.h : S.py;
        let dx = S.px - cx, dy = S.py - cy, d2 = dx * dx + dy * dy;
        if (d2 >= SL_R * SL_R) continue;
        let d = Math.sqrt(d2), nx, ny;
        if (d < 1e-4) {
          const l = S.px - w.x, r = w.x + w.w - S.px, t = S.py - w.y, b = w.y + w.h - S.py, m = Math.min(l, r, t, b);
          nx = m === l ? -1 : m === r ? 1 : 0; ny = m === t ? -1 : m === b ? 1 : 0; if (nx && ny) ny = 0;
          S.px = nx ? (nx < 0 ? w.x - SL_R : w.x + w.w + SL_R) : S.px; S.py = ny ? (ny < 0 ? w.y - SL_R : w.y + w.h + SL_R) : S.py;
        } else { nx = dx / d; ny = dy / d; S.px = cx + nx * SL_R; S.py = cy + ny * SL_R; }
        const vn = S.vx * nx + S.vy * ny;
        if (vn < 0) {
          const e = ny < -.7 && vn > -260 ? 0 : .32;
          S.vx -= (1 + e) * vn * nx; S.vy -= (1 + e) * vn * ny;
          if (-vn > 220 && S.t - S.lastHit > .15) { S.lastHit = S.t; slEv(S, 5, Math.min(1, -vn / 900), 0); }
        }
        if (ny < -.7) { S.ground = true; S.vx *= Math.pow(.02, dt); }
        S.spin *= .9;
      }
      for (const p of S.pads) {
        const hw = p.w / 2, rx = S.px - p.x, ry = S.py - p.y;
        const u = clamp(rx * p.tx + ry * p.ty, -hw, hw), qx = p.x + p.tx * u, qy = p.y + p.ty * u;
        const dx = S.px - qx, dy = S.py - qy, d = Math.hypot(dx, dy);
        if (d < SL_R + 7) {
          let nx = p.nx, ny = p.ny;
          if (dx * nx + dy * ny < 0) { nx = -nx; ny = -ny; }
          const vn = S.vx * nx + S.vy * ny;
          S.px = qx + nx * (SL_R + 7); S.py = qy + ny * (SL_R + 7);
          if (vn < 60) {
            const out = clamp(-vn * 1.08, 1050, 1500);
            S.vx += nx * (out - vn); S.vy += ny * (out - vn);
            S.att = -1; S.spin = clamp(S.vx / 110, -10, 10);
            p.sq = 1; slEv(S, 3, p.x, p.y);
          }
        }
        if (p.sq > 0) p.sq = Math.max(0, p.sq - dt * 3.5);
      }
      for (const b of S.bumps) {
        const dx = S.px - b.x, dy = S.py - b.y, d = Math.hypot(dx, dy);
        if (d < b.r + SL_R && d > 1e-4) {
          const nx = dx / d, ny = dy / d, vn = S.vx * nx + S.vy * ny;
          S.px = b.x + nx * (b.r + SL_R); S.py = b.y + ny * (b.r + SL_R);
          if (vn < 0) { const out = Math.max(820, -vn * 1.05); S.vx += nx * (out - vn); S.vy += ny * (out - vn); b.sq = 1; S.spin = clamp(S.vx / 120, -10, 10); slEv(S, 4, b.x, b.y); }
        }
        if (b.sq > 0) b.sq = Math.max(0, b.sq - dt * 4);
      }
      for (const r of S.rings) {
        if (r.cd > 0) r.cd -= dt;
        if (r.fx > 0) r.fx = Math.max(0, r.fx - dt * 2.5);
        const dx = S.px - r.x, dy = S.py - r.y;
        if (r.cd <= 0 && dx * dx + dy * dy < 44 * 44) {
          const sp = Math.max(1250, Math.hypot(S.vx, S.vy));
          S.vx = r.dx * sp; S.vy = r.dy * sp; S.att = -1; S.spin = 6; r.cd = .5; r.fx = 1; slEv(S, 8, r.x, r.y);
        }
      }
      for (const g of S.gemL) {
        if (g.got) continue;
        const dx = S.px - g.x, dy = S.py - g.y;
        if (dx * dx + dy * dy < 42 * 42) { g.got = 1; S.gems++; slEv(S, 9, g.x, g.y); }
      }
      const hr = SL_R * .72;
      for (const s of S.saws) { const dx = S.px - s.x, dy = S.py - s.y, r = s.r + hr; if (dx * dx + dy * dy < r * r) { slDie(S, 'saw'); return; } }
      for (const k of S.spikes) if (S.px + hr > k.x && S.px - hr < k.x + k.w && S.py + hr > k.y && S.py - hr < k.y + k.h) { slDie(S, 'spike'); return; }
      if (S.py > SL_FLOOR + 10) { slDie(S, 'fall'); return; }
      if (S.endless) S.best = Math.max(S.best, S.px);
      else if (S.px >= S.fin) { S.ph = 'won'; S.pt = 0; S.att = -1; S.spin = 8; slEv(S, 10, S.px, S.py); }
    }

    const SL_TH = {
      hills: { sky: ['#5fb4ff', '#d4f0ff'], far: '#9cd38c', near: '#6dbb5e', floor: ['#3d9be0', '#2066b8'], wall: ['#7a5a3a', '#5a3f26', '#6cc24f'], sun: '#fff7c2', cloud: 1 },
      works: { sky: ['#3b2a6e', '#ff9e63'], far: '#6b3f6e', near: '#47294f', floor: ['#ff7a2a', '#c23a12'], wall: ['#5a5f73', '#3b3f52', '#8a90a8'], sun: '#ffd3a1', cloud: .5 },
      night: { sky: ['#0a1030', '#2e3f86'], far: '#232f66', near: '#161e48', floor: ['#3a3f7a', '#1d2152'], wall: ['#3d4670', '#262c4f', '#7c8bd6'], sun: '#eef2ff', cloud: .3, stars: 1 }
    };

    function slBg(th, w, h, far) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'), R = gpRng(far ? 7 : 13), T0 = SL_TH[th];
      x.fillStyle = far ? T0.far : T0.near;
      if (th === 'hills') {
        x.beginPath(); x.moveTo(0, h);
        for (let i = 0; i <= w; i += 8) x.lineTo(i, h * (far ? .45 : .62) + Math.sin(i / w * TAU * (far ? 2 : 3)) * h * .08 + Math.sin(i / w * TAU * 5 + 1) * h * .03);
        x.lineTo(w, h); x.fill();
        if (!far) { x.fillStyle = hex(T0.near, -.18); for (let i = 0; i < 14; i++) { const tx = R() * w, ty = h * .62 + Math.sin(tx / w * TAU * 3) * h * .08; x.beginPath(); x.arc(tx, ty - 10, 16 + R() * 10, 0, TAU); x.fill(); x.fillRect(tx - 2, ty - 6, 4, 18); } }
      } else if (th === 'works') {
        for (let i = 0; i < w;) {
          const bw = 40 + R() * 80, bh = h * (far ? .25 + R() * .3 : .2 + R() * .25);
          x.fillRect(i, h - bh, bw, bh);
          if (R() < .5) x.fillRect(i + bw * .3, h - bh - 40 - R() * 60, 12, 100);
          i += bw + (far ? 4 : 18 + R() * 30);
        }
        if (!far) { x.fillStyle = 'rgba(255,190,120,.35)'; for (let i = 0; i < 60; i++) x.fillRect(R() * w, h - R() * h * .3, 6, 8); }
      } else {
        for (let i = 0; i < w;) {
          const bw = 30 + R() * 70, bh = h * (far ? .3 + R() * .35 : .2 + R() * .3);
          x.fillRect(i, h - bh, bw, bh);
          if (!far) { x.fillStyle = 'rgba(255,230,140,.55)'; for (let k = 0; k < 6; k++) x.fillRect(i + 6 + R() * (bw - 14), h - bh + 10 + R() * (bh - 20), 5, 7); x.fillStyle = T0.near; }
          i += bw + 6 + R() * 20;
        }
      }
      return c;
    }

    function slDrawMan(c, x, y, rot, sk, hang, t, sz, flail) {
      c.save(); c.translate(x, y); c.rotate(rot); c.scale(sz, sz);
      const col = sk.body, ln = sk.line || hex(col, -.45);
      const sw = Math.sin(t * 9) * flail;
      const pts = hang ? [[-3, -36, -10, -21], [3, -36, 10, -22]] : [[-18, -19 - sw * 5, -10, -12], [18, -17 + sw * 5, 10, -11]];
      const legs = hang ? [[-5 - sw * 3, 31, -5, 20], [6 + sw * 3, 30, 5, 20]] : [[-9 + sw * 6, 30, -7, 20], [10 - sw * 6, 29, 8, 19]];
      const strokeAll = (w, cl) => {
        c.strokeStyle = cl; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(0, -11); c.lineTo(0, 9);
        for (const a of pts) { c.moveTo(0, -8); c.lineTo(a[2], a[3]); c.lineTo(a[0], a[1]); }
        for (const a of legs) { c.moveTo(0, 9); c.lineTo(a[2], a[3]); c.lineTo(a[0], a[1]); }
        c.stroke();
      };
      strokeAll(8.5, ln); strokeAll(5.5, col);
      c.fillStyle = ln; c.beginPath(); c.arc(0, -21, 10.2, 0, TAU); c.fill();
      c.fillStyle = sk.head; c.beginPath(); c.arc(0, -21, 8.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(-2.6, -24, 3, 0, TAU); c.fill();
      const hc = sk.hc || '#fff';
      if (sk.hat === 'band') { c.fillStyle = hc; c.fillRect(-8.6, -25, 17.2, 4); c.beginPath(); c.moveTo(-8, -24); c.lineTo(-16, -27 + sw * 3); c.lineTo(-15, -21 + sw * 3); c.closePath(); c.fill(); }
      else if (sk.hat === 'cap') { c.fillStyle = hc; c.beginPath(); c.arc(0, -23, 8.8, Math.PI, 0); c.fill(); c.fillRect(0, -24.5, 13, 3.4); }
      else if (sk.hat === 'helm') { c.fillStyle = hc; c.beginPath(); c.arc(0, -22, 9.6, Math.PI * .95, Math.PI * 2.05); c.fill(); c.fillStyle = '#5aa7ff'; c.fillRect(1, -24, 8, 4); }
      else if (sk.hat === 'ears') { c.fillStyle = sk.body; c.beginPath(); c.moveTo(-8, -26); c.lineTo(-6, -34); c.lineTo(-2, -28); c.moveTo(8, -26); c.lineTo(6, -34); c.lineTo(2, -28); c.fill(); c.strokeStyle = hc; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-5, -15); c.lineTo(-2, -18); c.moveTo(5, -15); c.lineTo(2, -18); c.stroke(); }
      else if (sk.hat === 'crown') { c.fillStyle = hc; c.beginPath(); c.moveTo(-7, -27); c.lineTo(-8, -35); c.lineTo(-3.5, -31); c.lineTo(0, -37); c.lineTo(3.5, -31); c.lineTo(8, -35); c.lineTo(7, -27); c.closePath(); c.fill(); }
      else if (sk.hat === 'halo') { c.strokeStyle = hc; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, -34, 8, 2.6, 0, 0, TAU); c.stroke(); }
      c.restore();
    }
    const SL_STAR_SVG = on => `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="${on ? '#ffd23a' : 'rgba(255,255,255,.18)'}" stroke="${on ? '#b07a00' : 'rgba(0,0,0,.3)'}" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    const SL_GEM_SVG = '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 3h12l4 6-10 12L2 9z" fill="#3fe0d0" stroke="#0e8a80" stroke-width="1.5" stroke-linejoin="round"/><path d="M2 9h20M9 3l3 18 3-18" fill="none" stroke="#0e8a80" stroke-width="1"/></svg>';

    const SL_CSS = `
.gm-swing-line .sl-btns{position:absolute;top:10px;right:10px;z-index:2;display:flex;gap:8px;line-height:1}
.gm-swing-line .sl-btns button{appearance:none;width:40px;height:40px;border-radius:12px;border:2px solid rgba(255,255,255,.35);background:rgba(10,16,40,.55);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}
.gm-swing-line .sl-btns button:hover{background:rgba(10,16,40,.8)}
.gm-swing-line .sl-btns svg{width:20px;height:20px}
.gm-swing-line .sl-wtabs{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}
.gm-swing-line .sl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,150px),1fr));gap:8px}
.gm-swing-line .sl-lv{appearance:none;position:relative;text-align:left;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#eaf0ff;border-radius:12px;padding:10px 12px;cursor:pointer;font-family:${FONT};min-height:84px}
.gm-swing-line .sl-lv:hover{border-color:var(--ac);background:rgba(255,255,255,.12)}
.gm-swing-line .sl-lv b{display:block;font:900 20px/1 ${FONT}}
.gm-swing-line .sl-lv span{display:block;font:700 12px/1.3 ${FONT};opacity:.8;margin:4px 0 6px}
.gm-swing-line .sl-lv i{font-style:normal;display:flex;gap:1px}
.gm-swing-line .sl-lv small{position:absolute;right:10px;top:12px;font:800 11px/1 ${FONT};opacity:.7}
.gm-swing-line .sl-lv:disabled{opacity:.38;pointer-events:none}
.gm-swing-line .sl-lv.next{border-color:var(--ac);box-shadow:0 0 0 2px color-mix(in srgb,var(--ac) 40%,transparent)}
.gm-swing-line .sl-skins{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,140px),1fr));gap:8px}
.gm-swing-line .sl-sk{appearance:none;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#eaf0ff;border-radius:12px;padding:8px;cursor:pointer;font-family:${FONT};display:flex;flex-direction:column;align-items:center;gap:4px}
.gm-swing-line .sl-sk.on{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 30%,rgba(255,255,255,.06))}
.gm-swing-line .sl-sk canvas{width:72px;height:72px}
.gm-swing-line .sl-sk b{font:900 13px/1.1 ${FONT}}
.gm-swing-line .sl-sk span{font:800 12px/1 ${FONT};opacity:.85;display:flex;align-items:center;gap:4px}
.gm-swing-line .sl-sk.lock{opacity:.6}
.gm-swing-line .sl-big{display:flex;gap:4px;justify-content:center;margin:0 0 2cqw}
.gm-swing-line .sl-big svg{width:clamp(30px,8cqw,64px);height:clamp(30px,8cqw,64px)}
.gm-swing-line .sl-pill{display:inline-flex;align-items:center;gap:5px}
.gm-swing-line .gx-mode span span{display:inline;font-size:inherit;opacity:1}
`;

    function mountSwing(root, api) {
      const ID = 'swing-line';
      const portrait = matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth * 1.15;
      const W = portrait ? 540 : 960, H = portrait ? 760 : 540;
      const A = makeAudio(api);
      const st = makeStage(root, api, ID, W, H, null);
      st.audio = A;
      const ctx = st.ctx;
      const keys = api.keys;
      const btns = document.createElement('div');
      btns.className = 'sl-btns';
      btns.innerHTML = '<button type="button" data-b="levels" aria-label="Levels" title="Levels"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg></button><button type="button" data-b="retry" aria-label="Restart level" title="Restart level (R)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg></button>';
      st.stage.append(btns);

      const SAVE_V = 1;
      const fresh = () => ({ v: SAVE_V, lv: {}, gems: 0, own: ['ink'], skin: 'ink', endless: 0, deaths: 0 });
      const P = (() => {
        const s = api.load(), f = fresh();
        if (!s || typeof s !== 'object' || Array.isArray(s)) return f;
        if (s.lv && typeof s.lv === 'object' && !Array.isArray(s.lv)) {
          for (const k of Object.keys(s.lv).slice(0, 200)) {
            const m = /^(\d)-(\d{1,2})$/.exec(k), r = s.lv[k];
            if (!m || !SL_LEVELS[+m[1]] || !SL_LEVELS[+m[1]][+m[2]] || !r || typeof r !== 'object') continue;
            const st0 = Math.floor(+r.s) & 7, t = +r.t, g = Math.floor(+r.g);
            f.lv[k] = { s: st0 | 1, t: isFinite(t) && t > 0 && t < 3600 ? t : 0, g: isFinite(g) && g >= 0 && g < 100 ? g : 0 };
          }
        }
        const gm = Math.floor(+s.gems); if (isFinite(gm) && gm >= 0 && gm < 1e7) f.gems = gm;
        if (Array.isArray(s.own)) f.own = ['ink'].concat(s.own.filter(x => typeof x === 'string' && SL_SKINS.some(k => k.id === x) && x !== 'ink')).slice(0, 40);
        if (typeof s.skin === 'string' && f.own.includes(s.skin)) f.skin = s.skin;
        const e = +s.endless; if (isFinite(e) && e > 0 && e < 1e7) f.endless = Math.floor(e);
        const dd = Math.floor(+s.deaths); if (isFinite(dd) && dd >= 0 && dd < 1e9) f.deaths = dd;
        return f;
      })();
      const persist = () => api.save(P);
      const key = (w, l) => w + '-' + l;
      const starsOf = (w, l) => { const r = P.lv[key(w, l)]; return r ? (r.s & 1) + (r.s >> 1 & 1) + (r.s >> 2 & 1) : 0; };
      const totalStars = () => { let n = 0; for (let w = 0; w < SL_LEVELS.length; w++) for (let l = 0; l < SL_LEVELS[w].length; l++) n += starsOf(w, l); return n; };
      const maxStars = () => SL_LEVELS.reduce((a, w) => a + w.length * 3, 0);
      const unlocked = (w, l) => (w === 0 && l === 0) || !!P.lv[l > 0 ? key(w, l - 1) : key(w - 1, SL_LEVELS[w - 1].length - 1)];
      const nextLevel = () => { for (let w = 0; w < SL_LEVELS.length; w++) for (let l = 0; l < SL_LEVELS[w].length; l++) if (!P.lv[key(w, l)]) return [w, l]; return [SL_LEVELS.length - 1, SL_LEVELS[SL_LEVELS.length - 1].length - 1]; };
      const skin = () => SL_SKINS.find(k => k.id === P.skin) || SL_SKINS[0];
      if (totalStars() > 0) api.submit(totalStars());

      A.bank = {
        click() { A.tone('sine', 660, 900, .05, .1); },
        grab() { A.noise('highpass', 2400, 5200, 1.2, .07, .09, 0, .002); A.tone('triangle', 520, 880, .07, .07); },
        free() { A.noise('bandpass', 900, 300, 1, .16, .05, 0, .02); },
        pad() { A.tone('sine', 180, 560, .26, .18); A.tone('triangle', 360, 1120, .2, .06, .02); },
        bump() { A.tone('square', 700, 380, .08, .06); A.tone('sine', 900, 1400, .12, .09); },
        wall() { A.tone('triangle', 150, 70, .1, .12); A.noise('lowpass', 700, 200, .8, .08, .08); },
        gem() { A.tone('sine', 1319, 1319, .07, .08); A.tone('sine', 1976, 1976, .16, .07, .06); },
        ring() { A.noise('bandpass', 600, 3200, 1.4, .35, .12, 0, .01); A.tone('sawtooth', 300, 900, .3, .04); },
        crack() { A.noise('highpass', 1800, 900, .9, .12, .12, 0, .002); A.tone('square', 200, 90, .1, .05); },
        die() { A.tone('sawtooth', 380, 90, .35, .09); A.noise('lowpass', 1200, 150, .8, .3, .16); },
        win() { [523, 659, 784, 1047].forEach((f, i) => { A.tone('square', f, f, .18, .045, i * .1); A.tone('triangle', f / 2, f / 2, .24, .08, i * .1); }); A.tone('triangle', 1319, 1319, .5, .07, .42); }
      };

      const bgCache = {};
      const getBg = th => bgCache[th] || (bgCache[th] = { far: slBg(th, 1400, Math.round(H * .7), 1), near: slBg(th, 1700, Math.round(H * .6), 0), sky: null, stars: null });
      const PN = 260, PX = new Float32Array(PN), PY = new Float32Array(PN), PVX = new Float32Array(PN), PVY = new Float32Array(PN), PL = new Float32Array(PN), PM = new Float32Array(PN), PS = new Float32Array(PN), PC = new Array(PN).fill('#fff');
      let pi = 0;
      const burst = (x, y, n, col, sp, life, size) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .7); PX[pi] = x; PY[pi] = y; PVX[pi] = Math.cos(a) * v; PVY[pi] = Math.sin(a) * v - sp * .2; PL[pi] = PM[pi] = life * (.6 + Math.random() * .4); PS[pi] = size * (.6 + Math.random() * .6); PC[pi] = col; pi = (pi + 1) % PN; } };
      const TN = 22, TRX = new Float32Array(TN), TRY = new Float32Array(TN);
      let tri = 0, trn = 0;

      let scr = 'menu', S = null, lvW = 0, lvL = 0, mode = 'level', acc = 0, hold = false, keyHold = false, ptrs = new Set(), cam = { x: 0, y: 0, z: 1 }, tryN = 1, deadShown = false, resT = 0, world = 0, endSeed = 1, shake = 0, ftime = 0, hudKey = '', hudCache = null, newBest = false;
      const Z = portrait ? 540 / 680 : H / 600;
      const view = () => ({ w: W / cam.z, h: H / cam.z });

      function levelDef(w, l) { return SL_LEVELS[w][l]; }
      function startLevel(w, l, keepTry) {
        mode = 'level'; lvW = w; lvL = l; world = w;
        S = slCompile(levelDef(w, l));
        if (!keepTry) tryN = 1;
        resetRun();
      }
      function startEndless() {
        mode = 'endless'; world = 0; endSeed = (Math.random() * 1e9) >>> 0;
        S = slCompile({ n: 'Endless', f: 1e9, par: 0, o: [], endless: 1, seed: endSeed });
        tryN = 1; resetRun();
      }
      function resetRun() {
        acc = 0; deadShown = false; trn = 0; newBest = false;
        hold = keyHold || ptrs.size > 0; S.prev = hold;
        cam.z = Z; cam.x = S.px + view().w * .2; cam.y = camY(S.py);
        scr = 'play'; st.showPlay(); st.hideOv(); btns.hidden = false;
        api.score(mode === 'endless' ? '0 m' : (lvW + 1) + '-' + (lvL + 1));
      }
      function retry() {
        if (!S) return;
        tryN++;
        if (mode === 'endless') { S = slCompile({ n: 'Endless', f: 1e9, par: 0, o: [], endless: 1, seed: endSeed = (Math.random() * 1e9) >>> 0 }); resetRun(); }
        else startLevel(lvW, lvL, true);
      }
      function camY(py) { const v = view(); return Math.min(py - v.h * .05, SL_FLOOR + 60 - v.h / 2); }

      const levelsHtml = () => {
        const w = world;
        const tabs = SL_WORLDS.map((x, i) => `<button type="button" class="gx-chip${i === w ? ' on' : ''}" data-a="world" data-w="${i}"${unlocked(i, 0) ? '' : ' disabled'}>${i + 1}. <span>${x.n}</span></button>`).join('');
        const nl = nextLevel();
        const cards = SL_LEVELS[w].map((d, l) => {
          const r = P.lv[key(w, l)], s = starsOf(w, l), ok = unlocked(w, l);
          return `<button type="button" class="sl-lv${nl[0] === w && nl[1] === l && !r ? ' next' : ''}" data-a="lv" data-w="${w}" data-l="${l}"${ok ? '' : ' disabled'}><b>${w + 1}-${l + 1}</b><span>${d.n}</span><i>${SL_STAR_SVG(s > 0)}${SL_STAR_SVG(s > 1)}${SL_STAR_SVG(s > 2)}</i>${r && r.t ? `<small>${r.t.toFixed(2)} s</small>` : ''}</button>`;
        }).join('');
        return `<div class="gx-top"><h2 class="gx-logo" translate="no">Swing <b>Line</b></h2><div class="gx-row"><span class="gx-chip on sl-pill" style="pointer-events:none">${SL_STAR_SVG(1)}<span>${totalStars()} / ${maxStars()}</span></span><span class="gx-chip sl-pill" style="pointer-events:none">${SL_GEM_SVG}<span>${P.gems}</span></span></div></div>
<div class="sl-wtabs">${tabs}</div><div class="sl-grid">${cards}</div>
<div class="gx-row" style="margin-top:12px">${st.btn('menu', 'Back', 'alt sm')}</div>`;
      };
      const skinCanvases = () => {
        st.menuEl.querySelectorAll('canvas[data-sk]').forEach(cv => {
          const sk = SL_SKINS.find(k => k.id === cv.dataset.sk); if (!sk) return;
          const d = Math.min(2, window.devicePixelRatio || 1); cv.width = 72 * d; cv.height = 72 * d;
          const c = cv.getContext('2d'); c.scale(d, d); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(0, 0, 72, 72);
          slDrawMan(c, 36, 40, .25, sk, false, .3, 1.15, .6);
        });
      };
      const skinsHtml = () => {
        const ts = totalStars();
        return `<div class="gx-top"><h2 class="gx-logo" translate="no">Swing <b>Line</b></h2><div class="gx-row"><span class="gx-chip on sl-pill" style="pointer-events:none">${SL_GEM_SVG}<span>${P.gems}</span></span></div></div>
<p class="gx-tag">Collect gems in levels and in Endless to buy outfits. Two outfits are earned with stars.</p>
<div class="sl-skins">${SL_SKINS.map(k => {
          const own = P.own.includes(k.id), on = P.skin === k.id;
          const lock = !own && (k.stars ? ts < k.stars : P.gems < k.cost);
          const price = own ? (on ? 'Selected' : 'Owned') : k.stars ? `${SL_STAR_SVG(1)}<span>${k.stars}</span>` : `${SL_GEM_SVG}<span>${k.cost}</span>`;
          return `<button type="button" class="sl-sk${on ? ' on' : ''}${lock ? ' lock' : ''}" data-a="skin" data-k="${k.id}"><canvas data-sk="${k.id}" width="72" height="72"></canvas><b>${k.n}</b><span>${own ? `<span>${price}</span>` : price}</span></button>`;
        }).join('')}</div>
<div class="gx-row" style="margin-top:12px">${st.btn('menu', 'Back', 'alt sm')}</div>`;
      };
      function showMenu() {
        scr = 'menu'; S = null; api.score('—');
        const nl = nextLevel(), done = !!P.lv[key(nl[0], nl[1])];
        st.showMenu(`
<div class="gx-top"><h2 class="gx-logo" translate="no">Swing <b>Line</b></h2><div class="gx-row"><span class="gx-chip on sl-pill" style="pointer-events:none">${SL_STAR_SVG(1)}<span>${totalStars()} / ${maxStars()}</span></span><span class="gx-chip sl-pill" style="pointer-events:none">${SL_GEM_SVG}<span>${P.gems}</span></span></div></div>
<p class="gx-tag">Hold to grab the nearest hook, let go to fly. Keep your speed, dodge the saws, reach the finish.</p>
<div class="gx-modes">
  <button type="button" class="gx-mode" data-a="play"><b>${done ? 'Play' : totalStars() ? 'Continue' : 'Play'}</b><span>${done ? 'Every level is open. Go back for missing stars.' : `<span>Level</span> ${nl[0] + 1}-${nl[1] + 1} · ${levelDef(nl[0], nl[1]).n}`}</span></button>
  <button type="button" class="gx-mode" data-a="levels"><b>Levels</b><span>Three worlds of ten levels. Three stars each: finish, every gem, beat the target time.</span></button>
  <button type="button" class="gx-mode" data-a="endless"><b>Endless</b><span>Hooks forever. How far can you swing? <span>Best</span> ${P.endless} m</span></button>
  <button type="button" class="gx-mode" data-a="skins"><b>Outfits</b><span>Spend gems on new looks for your stickman.</span></button>
</div>
<p class="gx-help"><kbd>&#128433;</kbd> <kbd>&#9757;</kbd> <kbd>Space</kbd> <span>hold to grab, release to let go</span> · <kbd>R</kbd> <span>restart level</span> · <kbd>Esc</kbd> <span>pause</span><br><span>Let go on the way up to fly far.</span> <span>Bounce pads launch you, rings boost you, cracked hooks break a moment after you grab them.</span></p>`);
      }
      function showLevels() { scr = 'levels'; S = null; st.showMenu(levelsHtml()); }
      function showSkins() { scr = 'skins'; st.showMenu(skinsHtml()); skinCanvases(); }

      function finishLevel() {
        const d = levelDef(lvW, lvL), k = key(lvW, lvL), old = P.lv[k] || { s: 0, t: 0, g: 0 };
        const all = S.gems >= S.gemsTot, fast = S.run <= d.par;
        const mask = 1 | (all ? 2 : 0) | (fast ? 4 : 0);
        const gain = S.gems;
        const nb = !old.t || S.run < old.t;
        P.lv[k] = { s: old.s | mask, t: nb ? Math.round(S.run * 100) / 100 : old.t, g: Math.max(old.g, S.gems) };
        P.gems += gain;
        persist();
        api.submit(totalStars());
        const s = starsOf(lvW, lvL), last = lvW === SL_LEVELS.length - 1 && lvL === SL_LEVELS[lvW].length - 1;
        scr = 'result';
        st.card('Level complete!', `${lvW + 1}-${lvL + 1} · ${d.n}`, (last ? '' : st.btn('next', 'Next level')) + st.btn('retry', 'Retry', 'alt') + st.btn('levels', 'Levels', 'alt'),
          `<div class="sl-big">${[1, 2, 4].map(b => SL_STAR_SVG(mask & b).replace('width="18" height="18"', '')).join('')}</div>` +
          st.stats([['Time', S.run.toFixed(2) + ' s'], ['Target', d.par + ' s'], ['Gems', S.gems + ' / ' + S.gemsTot], ['Best', P.lv[k].t.toFixed(2) + ' s']]) +
          `<p class="gx-op">${[fast ? '' : 'Beat the target time for a star.', all ? '' : 'Collect every gem in one run for a star.', s === 3 ? 'All three stars!' : '', nb && old.t ? 'New best time!' : ''].filter(Boolean).map(x => `<span>${x}</span>`).join(' ')}</p>`);
      }
      function endEndless() {
        const m = Math.floor(S.best / 40);
        const nb = m > P.endless;
        if (nb) P.endless = m;
        P.gems += S.gems; persist();
        scr = 'result';
        st.card(nb ? 'New best!' : 'Run over', '', st.btn('endless', 'Swing again') + st.btn('menu', 'Menu', 'alt'), st.stats([['Distance', m + ' m'], ['Best', P.endless + ' m'], ['Gems', '+' + S.gems]]));
      }

      st.onAct = (a, ds) => {
        A.ctx();
        if (a === 'play') { const nl = nextLevel(); startLevel(nl[0], nl[1]); }
        else if (a === 'levels') { world = scr === 'result' || scr === 'play' ? lvW : nextLevel()[0]; showLevels(); }
        else if (a === 'world') { world = +ds.w; showLevels(); }
        else if (a === 'lv') { if (unlocked(+ds.w, +ds.l)) startLevel(+ds.w, +ds.l); }
        else if (a === 'endless') startEndless();
        else if (a === 'skins') showSkins();
        else if (a === 'menu') showMenu();
        else if (a === 'retry') { if (mode === 'endless') startEndless(); else startLevel(lvW, lvL); }
        else if (a === 'next') { let w = lvW, l = lvL + 1; if (l >= SL_LEVELS[w].length) { w++; l = 0; } if (SL_LEVELS[w]) startLevel(w, l); else showLevels(); }
        else if (a === 'skin') {
          const k = SL_SKINS.find(x => x.id === ds.k); if (!k) return;
          if (P.own.includes(k.id)) P.skin = k.id;
          else if (k.stars ? totalStars() >= k.stars : P.gems >= k.cost) { if (!k.stars) P.gems -= k.cost; P.own.push(k.id); P.skin = k.id; A.play('gem'); }
          else { A.play('wall'); return; }
          persist(); showSkins();
        }
      };
      btns.addEventListener('click', e => {
        const b = e.target.closest('[data-b]'); if (!b || scr !== 'play') return;
        A.play('click');
        if (b.dataset.b === 'retry') retry(); else { world = lvW; mode === 'endless' ? showMenu() : showLevels(); }
      });

      const setHold = () => { hold = keyHold || ptrs.size > 0; };
      root.gpState = () => S && { scr, mode, w: lvW, l: lvL, ph: S.ph, run: S.run, gems: S.gems, gemsTot: S.gemsTot, tries: tryN, px: S.px, py: S.py, best: Math.floor(S.best / 40), stars: totalStars() };
      st.canvas.addEventListener('pointerdown', e => {
        if (scr !== 'play') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); A.ctx();
        ptrs.add(e.pointerId); setHold();
        try { st.canvas.setPointerCapture(e.pointerId); } catch (x) {}
      });
      const up = e => { if (ptrs.delete(e.pointerId)) setHold(); };
      api.on(window, 'pointerup', up); api.on(window, 'pointercancel', up);
      st.canvas.addEventListener('lostpointercapture', up);
      st.canvas.addEventListener('contextmenu', e => e.preventDefault());
      const HK = ['Space', 'ArrowUp', 'KeyW', 'KeyZ', 'KeyX', 'ShiftLeft', 'ShiftRight'];
      api.on(window, 'keydown', e => {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (scr === 'result' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); const b = st.ovEl.querySelector('[data-a="next"],[data-a="endless"],[data-a="retry"]'); if (b) b.click(); return; }
        if (scr === 'menu' && e.code === 'Enter' && !e.repeat) { st.onAct('play', {}); return; }
        if (scr !== 'play') return;
        if (HK.includes(e.code)) { e.preventDefault(); A.ctx(); keyHold = true; setHold(); }
        else if (e.code === 'KeyR' && !e.repeat) retry();
      });
      api.on(window, 'keyup', e => { if (HK.includes(e.code)) { keyHold = HK.some(k => k !== e.code && keys.has(k)); setHold(); } });
      api.on(window, 'blur', () => { keyHold = false; ptrs.clear(); setHold(); });

      function handleEvents() {
        const ev = S.ev;
        for (let i = 0; i < ev.length; i += 3) {
          const k = ev[i], a = ev[i + 1], b = ev[i + 2];
          if (k === 1) A.play('grab', 40);
          else if (k === 2) A.play('free', 60);
          else if (k === 3) { A.play('pad', 80); burst(a, b - 8, 10, '#ffffff', 260, .5, 4); }
          else if (k === 4) { A.play('bump', 60); burst(S.px, S.py, 8, '#ffe27a', 240, .4, 3.5); }
          else if (k === 5) { A.play('wall', 90); shake = Math.max(shake, 4 * a); }
          else if (k === 6) { A.play('die'); shake = 10; const sk = skin(); if (S.die === 'fall') { const th = SL_TH[SL_WORLDS[world].th]; burst(a, SL_FLOOR, 22, th.floor[0], 460, .9, 6); burst(a, SL_FLOOR, 16, '#ffffff', 380, .7, 4); } else { burst(a, b, 26, sk.body, 420, .9, 6); burst(a, b, 14, '#ffffff', 300, .6, 3); } P.deaths++; }
          else if (k === 7) { A.play('crack'); burst(a, b, 12, '#c9b48a', 220, .6, 4); }
          else if (k === 8) { A.play('ring', 100); burst(a, b, 16, '#7af0ff', 320, .5, 4); }
          else if (k === 9) { A.play('gem', 30); burst(a, b, 10, '#5ff0e0', 200, .5, 3.5); }
          else if (k === 10) { A.play('win'); for (let j = 0; j < 4; j++) burst(a + 60, b - 60, 18, ['#ff5a7a', '#ffd23a', '#5ad1ff', '#7aff8a'][j], 520, 1.4, 5); }
        }
        ev.length = 0;
      }

      function frame(dt) {
        if (scr !== 'play' && scr !== 'result') return;
        if (!S) return;
        ftime += dt;
        acc += dt;
        let n = 0;
        const drv = root.gpDrive;
        while (acc >= SL_STEP && n < 12) { acc -= SL_STEP; n++; slStep(S, (drv ? !!drv(S) : hold) && scr === 'play'); }
        if (n >= 12) acc = 0;
        handleEvents();
        if (scr === 'play') {
          if (S.ph === 'dead' && S.pt > .7 && !deadShown) {
            deadShown = true;
            if (mode === 'endless') endEndless(); else { persist(); retry(); return; }
          }
          if (S.ph === 'won' && S.pt > .9) finishLevel();
          if (mode === 'endless') { const m = Math.floor(S.best / 40) + ' m'; if (m !== hudKey) { hudKey = m; api.score(m); } }
        }
        const v = view();
        const look = clamp(S.vx * .22, -v.w * .12, v.w * .28);
        const tx = S.px + look, ty = camY(S.py);
        const k = 1 - Math.pow(.004, dt), ky = 1 - Math.pow(.02, dt);
        cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * ky;
        if (cam.x - v.w / 2 < -300) cam.x = -300 + v.w / 2;
        shake *= Math.pow(.002, dt);
        if (S.ph !== 'dead') { TRX[tri] = S.px; TRY[tri] = S.py; tri = (tri + 1) % TN; trn = Math.min(TN, trn + 1); }
        draw(dt);
      }
      api.loop(frame);

      function draw(dt) {
        const c = ctx, th = SL_TH[SL_WORLDS[world].th], bg = getBg(SL_WORLDS[world].th), v = view();
        if (!bg.sky) { bg.sky = c.createLinearGradient(0, 0, 0, H); bg.sky.addColorStop(0, th.sky[0]); bg.sky.addColorStop(1, th.sky[1]); }
        c.fillStyle = bg.sky; c.fillRect(0, 0, W, H);
        if (th.stars) { c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 70; i++) { const sx = ((i * 137.5 - cam.x * .03) % W + W) % W, sy = (i * 61.3) % (H * .6); c.fillRect(sx, sy, i % 3 ? 1.5 : 2.5, i % 3 ? 1.5 : 2.5); } }
        c.fillStyle = th.sun; c.globalAlpha = .9; c.beginPath(); c.arc(W * .78, H * .2, H * .09, 0, TAU); c.fill(); c.globalAlpha = .1; c.beginPath(); c.arc(W * .78, H * .2, H * .13, 0, TAU); c.fill(); c.globalAlpha = 1;
        if (th.cloud) { c.fillStyle = bg.cloud || (bg.cloud = `rgba(255,255,255,${.55 * th.cloud})`); for (let i = 0; i < 6; i++) { const sx = ((i * 380 - cam.x * .08 - ftime * 8) % (W + 400) + W + 400) % (W + 400) - 200, sy = H * (.12 + (i % 3) * .1); c.beginPath(); c.moveTo(sx + 70, sy); c.ellipse(sx, sy, 70, 16, 0, 0, TAU); c.moveTo(sx + 66, sy - 8); c.arc(sx + 30, sy - 8, 36, 0, TAU); c.moveTo(sx - 6, sy - 4); c.arc(sx - 28, sy - 4, 22, 0, TAU); c.fill(); } }
        const yo = (cam.y - 300) * cam.z;
        const par = (img, f, base) => { const iw = img.width, ox = ((-cam.x * f * cam.z) % iw + iw) % iw - iw, y = base - yo * f; for (let x = ox; x < W; x += iw) c.drawImage(img, x, y); };
        par(bg.far, .12, H - bg.far.height + 30);
        par(bg.near, .3, H - bg.near.height + 60);
        const sx = x => (x - cam.x) * cam.z + W / 2 + (shake ? (Math.random() - .5) * shake : 0), sy = y => (y - cam.y) * cam.z + H / 2;
        const ox = sx(0), oy = sy(0);
        c.save();
        c.translate(ox, oy); c.scale(cam.z, cam.z);
        const L0 = cam.x - v.w / 2 - 80, R0 = cam.x + v.w / 2 + 80, T0 = cam.y - v.h / 2 - 80, B0 = cam.y + v.h / 2 + 80;
        for (const w of S.winds) {
          if (w.x > R0 || w.x + w.w < L0) continue;
          c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(w.x, Math.max(T0, w.y), w.w, Math.min(B0, w.y + w.h) - Math.max(T0, w.y));
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.5; c.lineCap = 'round';
          const ang = Math.atan2(w.fy, w.fx), ca = Math.cos(ang), sa = Math.sin(ang), sp = Math.hypot(w.fx, w.fy) * .12;
          c.beginPath();
          for (let i = 0; i < 18; i++) {
            const u = ((i * 0.618) % 1), q = ((i * 0.377 + ftime * sp / 200) % 1);
            const px = w.fx ? w.x + q * w.w : w.x + u * w.w, py = w.fx ? w.y + u * w.h : w.y + w.h - q * w.h;
            if (py < T0 || py > B0) continue;
            c.moveTo(px, py); c.lineTo(px + ca * 34, py + sa * 34);
          }
          c.stroke();
        }
        for (const w of S.walls) {
          if (w.x > R0 || w.x + w.w < L0 || w.y > B0 || w.y + w.h < T0) continue;
          const wy = Math.max(w.y, T0 - 20), wh = Math.min(w.y + w.h, B0 + 20) - wy;
          c.fillStyle = th.wall[1]; rrect(c, w.x, wy, w.w, wh, 8); c.fill();
          c.fillStyle = th.wall[0]; rrect(c, w.x + 4, wy + 4, w.w - 8, wh - 8, 6); c.fill();
          if (w.y >= T0 - 20) { c.fillStyle = th.wall[2]; rrect(c, w.x - 2, w.y - 2, w.w + 4, 14, 6); c.fill(); }
        }
        const fy = SL_FLOOR, wav = Math.sin(ftime * 2) * 4;
        c.fillStyle = th.floor[1]; c.fillRect(L0, fy + 18, R0 - L0, Math.max(0, B0 - fy));
        c.fillStyle = th.floor[0];
        c.beginPath(); c.moveTo(L0, B0 + 40);
        for (let x = Math.floor(L0 / 40) * 40; x <= R0 + 40; x += 40) c.lineTo(x, fy + Math.sin(x * .03 + ftime * 2.4) * 5 + wav);
        c.lineTo(R0 + 40, B0 + 40); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.25)'; for (let x = Math.floor(L0 / 120) * 120; x <= R0; x += 120) c.fillRect(x + (ftime * 30 % 120), fy + 26 + (x / 120 % 3) * 14, 40, 3);
        for (const k of S.spikes) {
          if (k.x > R0 || k.x + k.w < L0) continue;
          c.fillStyle = '#d7dbe6'; c.strokeStyle = '#5a6074'; c.lineWidth = 2;
          c.beginPath();
          const n = Math.max(1, Math.round(k.w / 22)), sw = k.w / n;
          for (let i = 0; i < n; i++) { const x0 = k.x + i * sw; if (k.d) { c.moveTo(x0, k.y); c.lineTo(x0 + sw / 2, k.y + k.h); c.lineTo(x0 + sw, k.y); } else { c.moveTo(x0, k.y + k.h); c.lineTo(x0 + sw / 2, k.y); c.lineTo(x0 + sw, k.y + k.h); } }
          c.fill(); c.stroke();
          c.fillStyle = '#5a6074'; c.fillRect(k.x, k.d ? k.y - 6 : k.y + k.h, k.w, 6);
        }
        for (const p of S.pads) {
          if (p.x - p.w > R0 || p.x + p.w < L0) continue;
          c.save(); c.translate(p.x, p.y); c.rotate(Math.atan2(p.ty, p.tx));
          const sq = Math.sin(p.sq * Math.PI) * 10;
          c.fillStyle = '#3a3f52'; c.fillRect(-p.w / 2 + 10, 0, 10, 40); c.fillRect(p.w / 2 - 20, 0, 10, 40);
          c.strokeStyle = '#c8ccd8'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(-p.w / 2 + 15 - 6, 4 + i * 7 - sq * .4); c.lineTo(-p.w / 2 + 15 + 6, 7 + i * 7 - sq * .4); c.moveTo(p.w / 2 - 15 - 6, 4 + i * 7 - sq * .4); c.lineTo(p.w / 2 - 15 + 6, 7 + i * 7 - sq * .4); } c.stroke();
          c.fillStyle = '#1aa0ff'; rrect(c, -p.w / 2, -10 - sq, p.w, 16, 8); c.fill();
          c.fillStyle = '#7fd0ff'; rrect(c, -p.w / 2 + 6, -8 - sq, p.w - 12, 5, 3); c.fill();
          c.restore();
        }
        for (const b of S.bumps) {
          if (b.x - b.r > R0 || b.x + b.r < L0) continue;
          const r = b.r * (1 + Math.sin(b.sq * Math.PI) * .12);
          c.fillStyle = '#b8236a'; c.beginPath(); c.arc(b.x, b.y, r, 0, TAU); c.fill();
          c.fillStyle = '#ff4f9a'; c.beginPath(); c.arc(b.x, b.y, r * .84, 0, TAU); c.fill();
          c.fillStyle = '#ffd0e4'; c.beginPath(); c.arc(b.x, b.y, r * .4, 0, TAU); c.fill();
          c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(b.x - r * .35, b.y - r * .4, r * .18, 0, TAU); c.fill();
        }
        for (const r of S.rings) {
          if (r.x - 60 > R0 || r.x + 60 < L0) continue;
          c.save(); c.translate(r.x, r.y); c.rotate(Math.atan2(r.dy, r.dx));
          const pul = 1 + Math.sin(ftime * 6) * .05 + r.fx * .25;
          c.lineWidth = 9; c.strokeStyle = '#0e7a8a'; c.beginPath(); c.ellipse(0, 0, 14 * pul, 46 * pul, 0, 0, TAU); c.stroke();
          c.lineWidth = 5; c.strokeStyle = r.fx > 0 ? '#ffffff' : '#5ff0ff'; c.beginPath(); c.ellipse(0, 0, 14 * pul, 46 * pul, 0, 0, TAU); c.stroke();
          c.fillStyle = 'rgba(95,240,255,.8)'; for (let i = 0; i < 3; i++) { const ax = 26 + i * 16 + (ftime * 60 % 16); c.beginPath(); c.moveTo(ax, -8); c.lineTo(ax + 10, 0); c.lineTo(ax, 8); c.closePath(); c.fill(); }
          c.restore();
        }
        for (const g of S.gemL) {
          if (g.got || g.x > R0 || g.x < L0 || g.y < T0 || g.y > B0) continue;
          const by = g.y + Math.sin(ftime * 3 + g.x) * 4;
          c.fillStyle = '#0e8a80'; c.beginPath(); c.moveTo(g.x - 13, by - 4); c.lineTo(g.x - 7, by - 12); c.lineTo(g.x + 7, by - 12); c.lineTo(g.x + 13, by - 4); c.lineTo(g.x, by + 13); c.closePath(); c.fill();
          c.fillStyle = '#3fe0d0'; c.beginPath(); c.moveTo(g.x - 10, by - 4); c.lineTo(g.x - 5.5, by - 9.5); c.lineTo(g.x + 5.5, by - 9.5); c.lineTo(g.x + 10, by - 4); c.lineTo(g.x, by + 9); c.closePath(); c.fill();
          c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(g.x - 5, by - 7); c.lineTo(g.x - 1, by - 7); c.lineTo(g.x - 4, by - 2); c.closePath(); c.fill();
        }
        if (!S.endless && S.fin < R0 + 200) {
          const fx = S.fin;
          for (let y = Math.floor(T0 / 30) * 30; y < Math.min(B0, SL_FLOOR); y += 30) for (let i = 0; i < 2; i++) { c.fillStyle = ((y / 30 + i) & 1) ? '#1d2333' : '#ffffff'; c.globalAlpha = .55; c.fillRect(fx + i * 15, y, 15, 30); }
          c.globalAlpha = 1;
          c.fillStyle = '#ffd23a'; c.fillRect(fx - 4, T0, 4, SL_FLOOR - T0); c.fillRect(fx + 30, T0, 4, SL_FLOOR - T0);
        }
        for (const s of S.saws) {
          if (s.x - s.r > R0 || s.x + s.r < L0) continue;
          if (s.n && s.i === 0) { c.strokeStyle = '#3a3f52'; c.lineWidth = 8; c.beginPath(); for (let i = 0; i < s.n; i++) { const a = S.t * s.sp + TAU * i / s.n; c.moveTo(s.cx, s.cy); c.lineTo(s.cx + Math.cos(a) * s.R, s.cy + Math.sin(a) * s.R); } c.stroke(); c.fillStyle = '#5a6074'; c.beginPath(); c.arc(s.cx, s.cy, 14, 0, TAU); c.fill(); }
          if (!s.n && (s.ax || s.ay)) { c.strokeStyle = 'rgba(30,34,50,.35)'; c.lineWidth = 6; c.beginPath(); c.moveTo(s.x0 - s.ax, s.y0 - s.ay); c.lineTo(s.x0 + s.ax, s.y0 + s.ay); c.stroke(); }
          c.save(); c.translate(s.x, s.y); c.rotate(S.t * 12);
          c.fillStyle = '#c8ccd8'; c.beginPath();
          const n = 14;
          for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? s.r * .82 : s.r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          c.closePath(); c.fill();
          c.fillStyle = '#e8ecf4'; c.beginPath(); c.arc(0, 0, s.r * .7, 0, TAU); c.fill();
          c.fillStyle = '#e2453c'; c.beginPath(); c.arc(0, 0, s.r * .28, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, s.r * .5, 0, 1.6); c.stroke();
          c.restore();
        }
        const tg = S.att < 0 && (S.ph === 'run' || S.ph === 'ready') ? slTarget(S) : -1;
        S.tg = tg;
        for (let i = 0; i < S.hooks.length; i++) {
          const h = S.hooks[i];
          if (h.x > R0 || h.x < L0 || h.y > B0 || h.y < T0) continue;
          if (h.ax || h.ay) { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 3; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(h.x0 - h.ax, h.y0 - h.ay); c.lineTo(h.x0 + h.ax, h.y0 + h.ay); c.stroke(); c.setLineDash([]); }
          if (h.br) { c.globalAlpha = .35; c.fillStyle = '#8a7a5a'; c.beginPath(); c.arc(h.x - 6, h.y + 8, 5, 0, TAU); c.arc(h.x + 7, h.y + 12, 4, 0, TAU); c.fill(); c.globalAlpha = 1; continue; }
          const on = i === tg, att = i === S.att;
          const wob = h.c && h.bt > 0 ? Math.sin(h.bt * 60) * 2 : 0;
          if (on) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(h.x, h.y, 22 + Math.sin(ftime * 8) * 3, 0, TAU); c.stroke(); }
          c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.arc(h.x + 2, h.y + 3, 14, 0, TAU); c.fill();
          c.fillStyle = h.c ? '#a8855a' : '#ff5a8a'; c.beginPath(); c.arc(h.x + wob, h.y, 14 + h.pulse * 4, 0, TAU); c.fill();
          c.fillStyle = h.c ? '#d9b98a' : (att || on ? '#ffd0df' : '#ff9cbc'); c.beginPath(); c.arc(h.x + wob, h.y, 8, 0, TAU); c.fill();
          if (h.c) { c.strokeStyle = '#5a4020'; c.lineWidth = 2; c.beginPath(); c.moveTo(h.x - 8 + wob, h.y - 6); c.lineTo(h.x - 1 + wob, h.y + 1); c.lineTo(h.x - 4 + wob, h.y + 8); c.moveTo(h.x + 9 + wob, h.y - 4); c.lineTo(h.x + 3 + wob, h.y + 2); c.stroke(); }
        }
        const sk = skin();
        if (trn > 2 && S.ph !== 'dead') {
          const sp = Math.hypot(S.vx, S.vy);
          if (sp > 500) {
            c.strokeStyle = sk.trail; c.lineCap = 'round';
            for (let i = 1; i < trn; i++) {
              const a = (tri - i + TN) % TN, b = (tri - i - 1 + TN) % TN;
              c.globalAlpha = (1 - i / trn) * .45 * Math.min(1, (sp - 500) / 500); c.lineWidth = 10 * (1 - i / trn) + 1;
              c.beginPath(); c.moveTo(TRX[a], TRY[a]); c.lineTo(TRX[b], TRY[b]); c.stroke();
            }
            c.globalAlpha = 1;
          }
        }
        if (S.att >= 0 && S.ph !== 'dead') {
          const h = S.hooks[S.att], ca = Math.cos(S.rot - Math.PI / 2), sa = Math.sin(S.rot - Math.PI / 2);
          const hx = S.px + ca * 46, hy = S.py + sa * 46, k = Math.min(1, S.attT / .06);
          c.strokeStyle = '#2a2f45'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + (h.x - hx) * k, hy + (h.y - hy) * k); c.stroke();
          c.strokeStyle = '#f4f1e6'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + (h.x - hx) * k, hy + (h.y - hy) * k); c.stroke();
        } else if (tg >= 0 && S.ph === 'run') {
          const h = S.hooks[tg];
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.setLineDash([4, 9]); c.beginPath(); c.moveTo(S.px, S.py); c.lineTo(h.x, h.y); c.stroke(); c.setLineDash([]);
        }
        if (S.ph !== 'dead') { const gr = S.ph === 'ready' || (S.ground && S.att < 0); slDrawMan(c, S.px, gr ? S.py - 26 : S.py, gr ? 0 : S.rot, sk, S.att >= 0, ftime, 1.3, S.att >= 0 ? .2 : gr ? 0 : 1); }
        for (let i = 0; i < PN; i++) {
          if (PL[i] <= 0) continue;
          PL[i] -= dt; PVY[i] += 900 * dt; PX[i] += PVX[i] * dt; PY[i] += PVY[i] * dt;
          c.globalAlpha = Math.max(0, PL[i] / PM[i]); c.fillStyle = PC[i];
          c.fillRect(PX[i] - PS[i] / 2, PY[i] - PS[i] / 2, PS[i], PS[i]);
        }
        c.globalAlpha = 1;
        c.restore();
        hud(c);
      }
      function hud(c) {
        const d = S.def;
        const k = [mode, lvW, lvL, S.gems, S.gemsTot, tryN, S.ph === 'ready'].join('|');
        if (k !== hudKey || !hudCache) {
          hudKey = k;
          hudCache = {
            title: mode === 'endless' ? T('Endless') : (lvW + 1) + '-' + (lvL + 1) + '  ' + T(d.n),
            tries: T('Try {n}', { n: tryN }),
            hint: T('Hold to grab the hook'),
            hint2: T('Let go on the way up to fly')
          };
        }
        txt(c, hudCache.title, 16, 26, 18, '#fff', 'left', 900, 'rgba(0,0,0,.45)');
        if (mode === 'level') {
          txt(c, hudCache.tries, 16, 50, 13, 'rgba(255,255,255,.85)', 'left', 800, 'rgba(0,0,0,.4)');
          const bw = Math.min(W * .34, 320), bx = W / 2 - bw / 2, p = clamp((S.px - 100) / (S.fin - 100), 0, 1);
          c.fillStyle = 'rgba(0,0,0,.3)'; rrect(c, bx, 16, bw, 12, 6); c.fill();
          c.fillStyle = '#ffd23a'; rrect(c, bx, 16, Math.max(12, bw * p), 12, 6); c.fill();
          txt(c, S.run.toFixed(2) + ' s', W / 2, 46, 16, S.run <= d.par ? '#fff' : '#ffb3b3', 'center', 900, 'rgba(0,0,0,.45)');
          const gx = W / 2 + bw / 2 + 22;
          c.save(); c.translate(gx, 22); c.fillStyle = '#3fe0d0'; c.beginPath(); c.moveTo(-8, -3); c.lineTo(-4, -8); c.lineTo(4, -8); c.lineTo(8, -3); c.lineTo(0, 8); c.closePath(); c.fill(); c.restore();
          txt(c, S.gems + '/' + S.gemsTot, gx + 14, 23, 15, '#fff', 'left', 900, 'rgba(0,0,0,.45)');
        } else {
          txt(c, Math.floor(S.best / 40) + ' m', W / 2, 28, 24, '#fff', 'center', 900, 'rgba(0,0,0,.45)');
          txt(c, T('Best') + ' ' + P.endless + ' m', W / 2, 52, 13, 'rgba(255,255,255,.85)', 'center', 800, 'rgba(0,0,0,.4)');
        }
        if (S.ph === 'ready') {
          const a = .6 + Math.sin(ftime * 5) * .4;
          c.globalAlpha = a;
          txt(c, hudCache.hint, W / 2, H * .62, portrait ? 24 : 28, '#fff', 'center', 900, 'rgba(0,0,0,.5)');
          c.globalAlpha = 1;
          txt(c, hudCache.hint2, W / 2, H * .62 + 34, 16, 'rgba(255,255,255,.9)', 'center', 800, 'rgba(0,0,0,.45)');
        }
      }

      showMenu();
      return { destroy() { A.destroy(); } };
    }

    Ameplay.register({
      id: 'swing-line',
      title: "Stickman Hook",
      category: 'Skill',
      tint: '#ff4f8a',
      blurb: 'Hold to grab the nearest hook, let go to fly. Keep your momentum through 30 handmade levels of bounce pads, saws, boost rings and crumbling hooks, then see how far you get in Endless.',
      help: '<kbd>&#128433;</kbd> <kbd>Space</kbd> <span>hold to grab the nearest hook, release to let go</span> · <kbd>R</kbd> <span>restart level</span> · <kbd>Esc</kbd> <span>pause</span>',
      width: 960,
      better: 'high',
      format: v => v + ' ★',
      icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="44" cy="10" r="5"/><path d="M42 14L26 34"/><circle cx="22" cy="36" r="4"/><path d="M24 40l-6 12M20 46l-8 2M22 44l8 6"/></svg>',
      css: sxCss('swing-line', '#ff4f8a') + SL_CSS,
      engine: { SL_LEVELS, slCompile, slStep, slTarget, SL_STEP },
      mount: mountSwing
    });

  }
})();
