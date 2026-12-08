
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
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
  const TXQ = new Map();
  let TXU = 0;
  const txtImg = (s, size, col, w, stroke, d) => {
    const k = s + '|' + size + '|' + col + '|' + w + '|' + (stroke || '') + '|' + d;
    let e = TXQ.get(k);
    if (e) { e.u = ++TXU; return e; }
    if (TXQ.size > 260) { const all = [...TXQ.entries()].sort((a, b) => a[1].u - b[1].u); for (let i = 0; i < 120; i++) TXQ.delete(all[i][0]); }
    const c = document.createElement('canvas'), x = c.getContext('2d');
    x.font = `${w} ${size}px ${FONT}`;
    const pad = Math.ceil(size * .3) + 2, cw = Math.ceil(x.measureText(s).width + pad * 2), ch = Math.ceil(size * 1.6 + pad);
    c.width = Math.max(1, Math.ceil(cw * d)); c.height = Math.max(1, Math.ceil(ch * d));
    x.scale(d, d); txt(x, s, pad, ch / 2, size, col, 'left', w, stroke);
    e = { c, w: cw, h: ch, pad, u: ++TXU };
    TXQ.set(k, e);
    return e;
  };
  const txtC = (c, s, x, y, size, col, al = 'center', w = 900, stroke, d = 1, sc = 1) => {
    const e = txtImg(s, size, col, w, stroke, d), dw = e.w * sc, dh = e.h * sc;
    c.drawImage(e.c, al === 'left' ? x - e.pad * sc : al === 'right' ? x - (e.w - e.pad) * sc : x - dw / 2, y - dh / 2, dw, dh);
  };
  const T = (s, o) => window.gpI18n ? window.gpI18n.t(s, o) : o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s;
  const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const gpRng = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; };
  function gpStar(c, x, y, r, on, glow) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
    c.fillStyle = on ? '#ffd23a' : 'rgba(255,255,255,.18)'; c.fill();
    c.lineWidth = Math.max(1.5, r * .14); c.strokeStyle = on ? '#b07a00' : 'rgba(0,0,0,.25)'; c.stroke();
    if (on && glow) { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - r * .2, y - r * .25, r * .18, 0, TAU); c.fill(); }
  }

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

    const SR_T = 32, SR_STEP = 1 / 120, SR_G = 2300, SR_RUN = 290, SR_JV = 720, SR_WJV = 700, SR_WJX = 310, SR_FALL = 980, SR_PW = 18, SR_PH = 42, SR_PC = 22;
    const SR_ACTS = [];
    const SR_TH = [
      { n: 'Rooftops', sky: ['#14203f', '#4a6aa2'], far: '#1c2b52', near: '#152142', blk: ['#565e7e', '#6c76a0', '#a4b0e0'], acc: '#ffb23a' },
      { n: 'Foundry', sky: ['#3a1f1a', '#c2603a'], far: '#5a2f24', near: '#3e1f18', blk: ['#5e5450', '#756a64', '#a8968a'], acc: '#ff6a2a' },
      { n: 'Deep Caves', sky: ['#0a2226', '#245e5c'], far: '#113a3d', near: '#0c2c2f', blk: ['#4a6a66', '#5c837e', '#8ac2b8'], acc: '#4ff0c8' },
      { n: 'The Lab', sky: ['#1a1238', '#5b3fa8'], far: '#2a1d58', near: '#1d1442', blk: ['#4c4670', '#5f588a', '#9a90d8'], acc: '#ff4fd8' },
      { n: 'Summit', sky: ['#4a1830', '#ff9a6a'], far: '#6a2a44', near: '#451b30', blk: ['#5a4a5c', '#705e74', '#b098b8'], acc: '#ffd23a' }
    ];

    const srAct = (gold, silver, ...secs) => {
      const H = 22, rows = [];
      for (let y = 0; y < H; y++) rows.push('');
      for (const s of secs) {
        const w = Math.max(...s.map(r => r.length));
        for (let y = 0; y < H; y++) { const r = s[y - (H - s.length)]; rows[y] += (r || '').padEnd(w, ' '); }
      }
      return { map: rows, gold, silver };
    };
    SR_ACTS.push(srAct(45, 75, [
      '                                       ',
      '                         *             ',
      '                       =====           ',
      '                                       ',
      '   S                 ######            ',
      '################    #######    ########',
      '################    #######    ########',
      '################    #######    ########'
    ], [
      '                                          ',
      '                                          ',
      '                                  ##      ',
      '   C        ^^         ^^^        ##      ',
      '###########################   ####### ####',
      '###########################   ####### ####',
      '###########################   ####### ####'
    ], [
      '                    *                         ',
      '                  ====                        ',
      '                                              ',
      '             ====        ====                 ',
      '                                              ',
      '        ====                  ====            ',
      '                                              ',
      '  C                                           ',
      '######^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#########',
      '###############################################',
      '###############################################'
    ], [
      '                                               ',
      '                                               ',
      '              ##############                   ',
      '              ##############                   ',
      '              ##############       ######      ',
      '  C                                ######      ',
      '###############################^^^^##########  ',
      '###############################################',
      '###############################################'
    ], [
      '                                        ',
      '              #                         ',
      '              #           *             ',
      '              #        ======           ',
      '              #                         ',
      '              #    ######               ',
      '              #    #                    ',
      '              #    #                    ',
      '              #    #                    ',
      '              #    #                    ',
      '                   #                    ',
      '  C                #                    ',
      '#############################   ########',
      '#############################   ########'
    ], [
      '                                    ',
      '                                    ',
      '                                    ',
      '   C          o             E       ',
      '####################################',
      '####################################',
      '####################################'
    ]));
    SR_ACTS.push(srAct(50, 80, [
      '                                     ',
      '                                     ',
      '  S                                  ',
      '#########    #####  o  #####    #####',
      '#########    ####       ####    #####',
      '#########    ####       ####    #####'
    ], [
      '                                              ',
      '                         *                    ',
      '                       #####                  ',
      '                 h                            ',
      '                                              ',
      '  C                                h          ',
      '##############################################',
      '##############################################',
      '##############################################'
    ], [
      '                                                ',
      '                                                ',
      '      ##########################                ',
      '      ##########################                ',
      '      ##########################    ####        ',
      '  C                                 ####        ',
      '##################################^^####   #####',
      '#######################################   #####',
      '#######################################   #####'
    ], [
      '                 #                             ',
      '                 #                             ',
      '                 #  *                          ',
      '                 #                             ',
      '                 #    ######                   ',
      '                 #    #                        ',
      '                 #    #            j           ',
      '                 #    #                        ',
      '                 #    #                        ',
      '                 #    #                        ',
      '  C                   #                        ',
      '#############################     #########    ',
      '#############################^^^^^#########    ',
      '###############################################'
    ], [
      '                                                ',
      '                                                ',
      '                     xxx   xxx   xxx            ',
      '               xxx                              ',
      '          xxx                              *    ',
      '  C                                      xxxx   ',
      '#########^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^####',
      '################################################',
      '################################################'
    ], [
      '                                         ',
      '                                         ',
      '                                         ',
      '   C       r            o        E       ',
      '#########################################',
      '#########################################',
      '#########################################'
    ]));
    SR_ACTS.push(srAct(45, 72, [
      '                                ',
      '                                ',
      '  S                             ',
      '########     T      ####    ####',
      '########     #      ####    ####',
      '########^^^^^#^^^^^^####^^^^####',
      '################################'
    ], [
      '                       *                ',
      '                                        ',
      '                    #######             ',
      '                    #######             ',
      '                                        ',
      '                                        ',
      '  C           T                  T      ',
      '###########^^^#^^^^^^^^^^^^^^^^^^#######',
      '########################################',
      '########################################'
    ], [
      '                                             ',
      '     z                                       ',
      '                                             ',
      '                                             ',
      '                                             ',
      '                                 Z           ',
      '                               ####          ',
      '                               ####          ',
      '                               ####          ',
      '  C  T                         ####          ',
      '######                         ############  ',
      '######^^^^^^^^^^^^^^^^^^^^^^^^^############  ',
      '#############################################'
    ], [
      '                                                ',
      '                                                ',
      '                                 *              ',
      '                                                ',
      '                                                ',
      '              m          m         m            ',
      '  C                                        #####',
      '########                                   #####',
      '########^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#####',
      '################################################'
    ], [
      '                                      ',
      '                                      ',
      '                                      ',
      '              #   =====               ',
      '              #                       ',
      '              #         ====          ',
      '              #   k             *     ',
      '          ==  #      ====    ######   ',
      '              #                       ',
      '  C       T   #                       ',
      '###########^^^#^^^^^^^^^^^^^^^^^^^^^^^',
      '######################################'
    ], [
      '                                       ',
      '                                       ',
      '                                       ',
      '   C       o       o       E           ',
      '#######################################',
      '#######################################',
      '#######################################'
    ]));
    SR_ACTS.push(srAct(42, 68, [
      '                                          ',
      '                                          ',
      '                                          ',
      '         l     l     l                    ',
      '  S                                       ',
      '##########################################',
      '##########################################',
      '##########################################'
    ], [
      '      ########################################        ',
      '      ########################################        ',
      '      #                                      #        ',
      '      #   l    l    l    l    l    l   *     #        ',
      '      #                                      #        ',
      '  C                                                   ',
      '######################################################',
      '######################################################'
    ], [
      '                     #                           ',
      '                     #                           ',
      '                     #                           ',
      '                     #>                          ',
      '                     #    ######                 ',
      '                     #    #                      ',
      '                     #   <#                      ',
      '                     #    #                      ',
      '                     #>   #           *          ',
      '                     #    #        ######        ',
      '                          #                      ',
      '  C          h            #                      ',
      '###########################     ##  r    ########',
      '###########################^^^^^##^^^^^^^########',
      '#################################################'
    ], [
      '                                              ',
      '                                              ',
      '                                    *         ',
      '                                              ',
      '        xx   xx    xx    xx    xx   xx        ',
      '  C        o          o          o        ### ',
      '######^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^#####',
      '##############################################'
    ], [
      '                                         ',
      '                                         ',
      '                                         ',
      '   C    l    h      l      o      E      ',
      '#########################################',
      '#########################################',
      '#########################################'
    ]));
    SR_ACTS.push(srAct(45, 72, [
      '                                          ',
      '                                          ',
      '                                          ',
      '                         o                ',
      '  S          o                            ',
      '#######    #####     #########    ####    ',
      '#######^^^^#####^^^^^#########^^^^####    ',
      '##########################################'
    ], [
      '                   #                                ',
      '                   #                                ',
      '                   #>                               ',
      '                   #                                ',
      '                   #    ######                      ',
      '                   #   <#                           ',
      '                   #    #                           ',
      '                   #>   #          *                ',
      '                   #    #        =====              ',
      '                   #    #                           ',
      '                        #                           ',
      '  C                     #      T         T          ',
      '#########################      #^^^^^^^^^####       ',
      '#########################^^^^^^#####################'
    ], [
      '                                           ',
      '     z                                     ',
      '                                           ',
      '               o                           ',
      '                                           ',
      '                                 Z         ',
      '                               ####        ',
      '             *                 ####        ',
      '                               ####        ',
      '  C  T                         #########   ',
      '######        m                #########   ',
      '######^^^^^^^^^^^^^^^^^^^^^^^^^#########   ',
      '###########################################'
    ], [
      '                                                  ',
      '            l           l           l             ',
      '                                                  ',
      '                                                  ',
      '        ===   xx    ===   xx    ===   xx   *      ',
      '  C                                        ###    ',
      '####                                       ####   ',
      '####^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^####   ',
      '##################################################'
    ], [
      '                                                ',
      '                                                ',
      '                                                ',
      '                      r             r           ',
      '              j                                 ',
      '  C                                       E     ',
      '################################################',
      '################################################',
      '################################################'
    ]));

    function srCompile(act) {
      const rows = act.map, H = rows.length, W = Math.max(...rows.map(r => r.length));
      const g = new Uint8Array(W * H), cr = new Float32Array(W * H);
      const S = { W, H, g, cr, ents: [], saws: [], plats: [], lasers: [], zips: [], stars: [], cps: [], sx: 64, sy: 64, ex: 0, ey: 0, t: 0, run: 0, x: 0, y: 0, vx: 0, vy: 0, onG: false, coy: 0, buf: 0, jh: false, wall: 0, wallT: 0, wdir: 0, wj: 0, crouch: false, slide: 0, face: 1, dead: 0, cp: -1, cpx: 0, cpy: 0, deaths: 0, got: 0, won: 0, zip: -1, zipCd: 0, plat: -1, ph: 0, ev: [], spring: 0, prevJ: false, act };
      const code = { '#': 1, '^': 2, 'v': 3, '<': 4, '>': 5, '=': 6, 'x': 7, 'T': 8 };
      const zs = [], Zs = [], crx = [];
      for (let y = 0; y < H; y++) {
        const r = rows[y];
        for (let x = 0; x < W; x++) {
          const ch = r[x] || ' ', i = y * W + x, cx = x * SR_T + SR_T / 2, cy = y * SR_T + SR_T / 2;
          if (code[ch]) { g[i] = code[ch]; if (ch === 'x') crx.push(i); }
          else if (ch === 'S') { S.sx = cx; S.sy = (y + 1) * SR_T; }
          else if (ch === 'E') { S.ex = cx; S.ey = (y + 1) * SR_T; }
          else if (ch === 'C') S.cps.push({ x: cx, y: (y + 1) * SR_T, on: 0, f: 0 });
          else if (ch === '*') S.stars.push({ x: cx, y: cy, got: 0 });
          else if (ch === 'o') S.saws.push({ k: 0, x: cx, y: cy, x0: cx, y0: cy, r: 19, a: 0, b: 0, p: 1, ph: 0 });
          else if (ch === 'O') S.saws.push({ k: 0, x: cx, y: cy, x0: cx, y0: cy, r: 38, a: 0, b: 0, p: 1, ph: 0 });
          else if (ch === 'h') S.saws.push({ k: 1, x: cx, y: cy, x0: cx, y0: cy, r: 19, a: 3 * SR_T, b: 0, p: 2.6, ph: x * .7 });
          else if (ch === 'j') S.saws.push({ k: 1, x: cx, y: cy, x0: cx, y0: cy, r: 19, a: 0, b: 2.5 * SR_T, p: 2.2, ph: x * .9 });
          else if (ch === 'r') S.saws.push({ k: 2, x: cx, y: cy, x0: cx, y0: cy, r: 19, a: 3 * SR_T, b: 0, p: 1.7 * (x % 2 ? 1 : -1), ph: x * .5 });
          else if (ch === 'm') S.plats.push({ x0: x * SR_T, y0: y * SR_T, x: x * SR_T, y: y * SR_T, w: 3 * SR_T, a: 4 * SR_T, b: 0, p: 4, ph: 0, dx: 0, dy: 0 });
          else if (ch === 'k') S.plats.push({ x0: x * SR_T, y0: y * SR_T, x: x * SR_T, y: y * SR_T, w: 3 * SR_T, a: 0, b: 3 * SR_T, p: 3.6, ph: 0, dx: 0, dy: 0 });
          else if (ch === 'l') S.lasers.push({ x: cx, y0: y * SR_T, y1: y * SR_T, on: 0, ph: (x * .37) % 2.8, warn: 0 });
          else if (ch === 'z') zs.push([cx, y * SR_T + 6]);
          else if (ch === 'Z') Zs.push([cx, y * SR_T + 6]);
        }
      }
      for (const L of S.lasers) { let ty = Math.floor(L.y0 / SR_T) + 1; while (ty < H && !g[ty * W + Math.floor(L.x / SR_T)]) ty++; L.y1 = ty * SR_T; }
      for (const z of zs) { let bi = -1, bd = 1e9; Zs.forEach((Z, i) => { const d = Z[0] - z[0]; if (d > 0 && d < bd) { bd = d; bi = i; } }); if (bi >= 0) S.zips.push({ x1: z[0], y1: z[1], x2: Zs[bi][0], y2: Zs[bi][1] }); }
      S.crx = Int32Array.from(crx);
      S.cps.sort((a, b) => a.x - b.x);
      srSpawn(S, S.sx, S.sy);
      return S;
    }
    function srSpawn(S, x, y) {
      S.x = x; S.y = y - .01; S.vx = 0; S.vy = 0; S.onG = false; S.coy = 0; S.buf = 0; S.wall = 0; S.wallT = 0; S.wj = 0; S.crouch = false; S.slide = 0; S.zip = -1; S.zipCd = 0; S.plat = -1; S.dead = 0; S.face = 1; S.spring = 0;
    }
    const srTile = (S, tx, ty) => tx < 0 || tx >= S.W ? 1 : ty < 0 || ty >= S.H ? 0 : S.g[ty * S.W + tx];
    const srSolid = (S, tx, ty) => { const v = srTile(S, tx, ty); return v === 1 || v === 8 || (v === 7 && S.cr[ty * S.W + tx] >= 0); };
    function srEv(S, k, a, b) { S.ev.push(k, a || 0, b || 0); }
    function srKill(S, why) { if (S.dead || S.won) return; S.dead = .001; S.deaths++; srEv(S, 1, S.x, S.y - 20); S.zip = -1; }
    function srMove(S, dt) {
      const t = S.t;
      for (const s of S.saws) {
        if (s.k === 1) { const v = Math.sin(t * TAU / s.p + s.ph); s.x = s.x0 + s.a * v; s.y = s.y0 + s.b * v; }
        else if (s.k === 2) { const a = t * s.p + s.ph; s.x = s.x0 + Math.cos(a) * s.a; s.y = s.y0 + Math.sin(a) * s.a; }
      }
      for (const p of S.plats) {
        const v = Math.sin(t * TAU / p.p + p.ph), nx = p.x0 + p.a * v, ny = p.y0 + p.b * v;
        p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
      }
      for (const L of S.lasers) { const c = (t + L.ph) % 2.8; L.on = c < 1.3 ? 1 : 0; L.warn = !L.on && c > 2.4 ? 1 : 0; }
      for (let q = 0; q < S.crx.length; q++) {
        const i = S.crx[q], c = S.cr[i];
        if (c > 0) { S.cr[i] = c + dt; if (S.cr[i] > .5) { S.cr[i] = -3; srEv(S, 6, (i % S.W) * SR_T + 16, Math.floor(i / S.W) * SR_T + 16); } }
        else if (c < 0) { S.cr[i] = Math.min(0, c + dt); if (S.cr[i] === 0) { const tx = i % S.W, ty = Math.floor(i / S.W), x0 = tx * SR_T, y0 = ty * SR_T; if (S.x + SR_PW / 2 > x0 && S.x - SR_PW / 2 < x0 + SR_T && S.y > y0 && S.y - SR_PH < y0 + SR_T) S.cr[i] = -.2; } }
      }
    }
    function srHit(S, x0, y0, x1, y1) {
      const tx0 = Math.floor(x0 / SR_T), tx1 = Math.floor((x1 - .001) / SR_T), ty0 = Math.floor(y0 / SR_T), ty1 = Math.floor((y1 - .001) / SR_T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (srSolid(S, tx, ty)) return true;
      return false;
    }
    function srStep(S, inp) {
      const dt = SR_STEP;
      if (S.won) { S.won += dt; S.t += dt; srMove(S, dt); return; }
      if (S.dead) {
        S.dead += dt; S.t += dt; srMove(S, dt);
        if (S.dead > .5) { const c = S.cp >= 0 ? S.cps[S.cp] : null; srSpawn(S, c ? c.x : S.sx, c ? c.y : S.sy); srEv(S, 7, S.x, S.y); }
        return;
      }
      S.t += dt; S.run += dt;
      srMove(S, dt);
      const jEdge = inp.j && !S.prevJ; S.prevJ = inp.j;
      if (jEdge) S.buf = .13;
      else if (S.buf > 0) S.buf -= dt;
      if (S.zipCd > 0) S.zipCd -= dt;
      const ph = S.crouch ? SR_PC : SR_PH;
      if (S.zip >= 0) {
        const z = S.zips[S.zip], dx = z.x2 - z.x1, dy = z.y2 - z.y1, len = Math.hypot(dx, dy);
        S.vx = dx / len * 420; S.vy = dy / len * 420;
        S.x += S.vx * dt; S.y += S.vy * dt; S.face = dx > 0 ? 1 : -1;
        if (S.buf > 0 || S.x >= z.x2 - 4) { S.zip = -1; S.zipCd = .35; S.buf = 0; S.vy = S.x >= z.x2 - 4 ? -260 : -560; S.vx = S.face * 300; srEv(S, 2, 0, 0); }
        else if (srHit(S, S.x - SR_PW / 2, S.y - SR_PH, S.x + SR_PW / 2, S.y)) { S.zip = -1; S.zipCd = .35; }
      } else {
        let dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
        if (S.wj > 0) { S.wj -= dt; if (dir === S.wdir) dir = 0; }
        const wantC = inp.d && S.onG;
        if (wantC && !S.crouch) { S.crouch = true; if (Math.abs(S.vx) > 180) { S.slide = .55; S.vx = Math.sign(S.vx) * Math.max(Math.abs(S.vx), 340); srEv(S, 8, 0, 0); } }
        if (S.crouch && !inp.d && !srHit(S, S.x - SR_PW / 2 + 1, S.y - SR_PH, S.x + SR_PW / 2 - 1, S.y - SR_PC)) { S.crouch = false; S.slide = 0; }
        if (S.crouch && !S.onG && !srHit(S, S.x - SR_PW / 2 + 1, S.y - SR_PH, S.x + SR_PW / 2 - 1, S.y - SR_PC)) { S.crouch = false; S.slide = 0; }
        if (S.slide > 0) { S.slide -= dt; S.vx -= Math.sign(S.vx) * Math.min(Math.abs(S.vx), 260 * dt); if (Math.abs(S.vx) < 90) S.slide = 0; }
        else {
          const max = S.crouch ? SR_RUN * .38 : SR_RUN, acc = S.onG ? (dir ? 2600 : 3000) : (dir ? 1700 : 500);
          const tgt = dir * max;
          if (S.vx < tgt) S.vx = Math.min(tgt, S.vx + acc * dt); else if (S.vx > tgt) S.vx = Math.max(tgt, S.vx - acc * dt);
          if (dir) S.face = dir;
        }
        S.vy += SR_G * dt;
        if (!inp.j && S.vy < 0 && !S.spring) S.vy += SR_G * 1.25 * dt;
        if (S.vy > 0) S.spring = 0;
        const sliding = !S.onG && S.wall && dir === S.wall && S.vy > 0;
        if (sliding) S.vy = Math.min(S.vy, 150);
        if (S.vy > SR_FALL) S.vy = SR_FALL;
        if (S.onG) S.coy = .09; else if (S.coy > 0) S.coy -= dt;
        if (S.wall) S.wallT = .1, S.wdir = S.wall; else if (S.wallT > 0) S.wallT -= dt;
        if (S.buf > 0 && !(S.crouch && srHit(S, S.x - SR_PW / 2 + 1, S.y - SR_PH, S.x + SR_PW / 2 - 1, S.y - SR_PC))) {
          if (S.onG || S.coy > 0) { S.vy = -SR_JV; S.onG = false; S.coy = 0; S.buf = 0; S.crouch = false; S.slide = 0; S.plat = -1; srEv(S, 2, 0, 0); }
          else if (S.wallT > 0) { S.vy = -SR_WJV; S.vx = -S.wdir * SR_WJX; S.wj = .17; S.wallT = 0; S.buf = 0; S.face = -S.wdir; srEv(S, 3, S.x + S.wdir * 10, S.y - 20); }
        }
        if (S.plat >= 0) { const p = S.plats[S.plat]; S.x += p.dx; S.y = p.y; }
        const h2 = S.crouch ? SR_PC : SR_PH;
        S.x += S.vx * dt;
        if (srHit(S, S.x - SR_PW / 2, S.y - h2, S.x + SR_PW / 2, S.y - .5)) {
          if (S.vx > 0) S.x = Math.floor((S.x + SR_PW / 2) / SR_T) * SR_T - SR_PW / 2 - .01;
          else if (S.vx < 0) S.x = Math.ceil((S.x - SR_PW / 2) / SR_T) * SR_T + SR_PW / 2 + .01;
          else { const l = srHit(S, S.x - SR_PW / 2, S.y - h2, S.x, S.y - .5); S.x += l ? 1 : -1; }
          S.vx = 0; S.slide = 0;
        }
        const oy = S.y;
        S.y += S.vy * dt;
        const wasG = S.onG;
        S.onG = false;
        if (S.vy >= 0) {
          if (srHit(S, S.x - SR_PW / 2, S.y - 1, S.x + SR_PW / 2, S.y)) {
            S.y = Math.floor(S.y / SR_T) * SR_T; S.onG = true;
            const ty = Math.floor(S.y / SR_T), t0 = Math.floor((S.x - SR_PW / 2) / SR_T), t1 = Math.floor((S.x + SR_PW / 2 - .01) / SR_T);
            let spring = false;
            for (let tx = t0; tx <= t1; tx++) { const v = srTile(S, tx, ty); if (v === 8) spring = true; if (v === 7 && S.cr[ty * S.W + tx] === 0) S.cr[ty * S.W + tx] = .001; }
            if (spring) { S.vy = -1080; S.onG = false; S.spring = 1; S.crouch = false; S.slide = 0; srEv(S, 4, S.x, S.y); }
            else { if (!wasG && S.vy > 500) srEv(S, 5, S.vy, 0); S.vy = 0; }
          } else {
            const ty = Math.floor(S.y / SR_T);
            if (Math.floor(oy / SR_T) < ty || oy === ty * SR_T) {
              const t0 = Math.floor((S.x - SR_PW / 2) / SR_T), t1 = Math.floor((S.x + SR_PW / 2 - .01) / SR_T);
              for (let tx = t0; tx <= t1; tx++) if (srTile(S, tx, ty) === 6 && !inp.d && oy <= ty * SR_T + .5) { S.y = ty * SR_T; S.vy = 0; S.onG = true; break; }
            }
            let landed = -1;
            for (let i = 0; i < S.plats.length; i++) {
              const p = S.plats[i];
              if (S.x + SR_PW / 2 > p.x && S.x - SR_PW / 2 < p.x + p.w && oy <= p.y - p.dy + 1 && S.y >= p.y - .5) { landed = i; break; }
            }
            if (landed >= 0 && !inp.d) { S.y = S.plats[landed].y; S.vy = 0; S.onG = true; }
            S.plat = S.onG ? landed : -1;
          }
        } else {
          S.plat = -1;
          if (srHit(S, S.x - SR_PW / 2, S.y - h2, S.x + SR_PW / 2, S.y - h2 + 1)) { S.y = Math.ceil((S.y - h2) / SR_T) * SR_T + h2; S.vy = 0; S.spring = 0; }
        }
        if (S.plat >= 0 && !S.onG) S.plat = -1;
        const hh = S.crouch ? SR_PC : SR_PH;
        S.wall = 0;
        if (!S.onG) {
          if (srHit(S, S.x + SR_PW / 2, S.y - hh + 4, S.x + SR_PW / 2 + 2, S.y - 8)) S.wall = 1;
          else if (srHit(S, S.x - SR_PW / 2 - 2, S.y - hh + 4, S.x - SR_PW / 2, S.y - 8)) S.wall = -1;
        }
        if (S.zipCd <= 0 && !S.onG) {
          const hx = S.x, hy = S.y - SR_PH - 4;
          for (let i = 0; i < S.zips.length; i++) {
            const z = S.zips[i];
            if (hx < z.x1 - 4 || hx > z.x2) continue;
            const u = (hx - z.x1) / (z.x2 - z.x1), ly = z.y1 + (z.y2 - z.y1) * u;
            if (Math.abs(hy - ly) < 14) { S.zip = i; S.y = ly + SR_PH + 4; S.crouch = false; S.slide = 0; srEv(S, 9, hx, ly); break; }
          }
        }
      }
      const h3 = S.crouch ? SR_PC : SR_PH, x0 = S.x - SR_PW / 2 + 3, x1 = S.x + SR_PW / 2 - 3, y0 = S.y - h3 + 3, y1 = S.y - 2;
      const tx0 = Math.floor(x0 / SR_T), tx1 = Math.floor(x1 / SR_T), ty0 = Math.floor(y0 / SR_T), ty1 = Math.floor(y1 / SR_T);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const v = srTile(S, tx, ty);
        if (v < 2 || v > 5) continue;
        const bx = tx * SR_T, by = ty * SR_T;
        let a0 = bx + 3, a1 = bx + 29, b0 = by + 3, b1 = by + 29;
        if (v === 2) b0 = by + 14; else if (v === 3) b1 = by + 18; else if (v === 4) a0 = bx + 14; else a1 = bx + 18;
        if (x1 > a0 && x0 < a1 && y1 > b0 && y0 < b1) { srKill(S, 'spike'); return; }
      }
      for (const s of S.saws) {
        const cx = clamp(s.x, x0, x1), cy = clamp(s.y, y0, y1), dx = s.x - cx, dy = s.y - cy;
        if (dx * dx + dy * dy < (s.r - 2) * (s.r - 2)) { srKill(S, 'saw'); return; }
      }
      for (const L of S.lasers) if (L.on && L.x > x0 - 3 && L.x < x1 + 3 && y1 > L.y0 && y0 < L.y1) { srKill(S, 'laser'); return; }
      if (S.y - h3 > S.H * SR_T + 40) { srKill(S, 'fall'); return; }
      for (let i = 0; i < S.cps.length; i++) {
        const c = S.cps[i];
        if (i > S.cp && Math.abs(S.x - c.x) < 22 && S.y > c.y - 80 && S.y - h3 < c.y + 4) { S.cp = i; for (let k = 0; k <= i; k++) S.cps[k].on = 1; c.f = 1; srEv(S, 10, c.x, c.y); }
      }
      for (const s of S.stars) if (!s.got && Math.abs(S.x - s.x) < 24 && s.y > S.y - h3 - 14 && s.y < S.y + 14) { s.got = 1; S.got++; srEv(S, 11, s.x, s.y); }
      if (S.ex && Math.abs(S.x - S.ex) < 22 && S.y > S.ey - 70 && S.y - h3 < S.ey) { S.won = .001; srEv(S, 12, S.ex, S.ey); }
    }

    function srChunk(S, th, ci, CW, d) {
      const cv = document.createElement('canvas'), Hh = S.H * SR_T + 12;
      cv.width = Math.ceil((CW + 2) * d); cv.height = Math.ceil(Hh * d);
      const c = cv.getContext('2d');
      c.scale(d, d); c.translate(1 - ci * CW, 12);
      const tx0 = Math.max(0, ci * CW / SR_T - 1), tx1 = Math.min(S.W - 1, (ci + 1) * CW / SR_T), ty0 = 0, ty1 = S.H - 1;
      c.fillStyle = th.blk[0]; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const v = S.g[ty * S.W + tx]; if (v === 1 || v === 8) c.rect(tx * SR_T, ty * SR_T, SR_T, SR_T); }
      c.fill();
      c.fillStyle = th.blk[1]; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const v = S.g[ty * S.W + tx]; if ((v === 1 || v === 8) && !srSolid(S, tx, ty - 1)) c.rect(tx * SR_T, ty * SR_T, SR_T, 5); }
      c.fill();
      c.fillStyle = th.blk[2]; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const v = S.g[ty * S.W + tx]; if ((v === 1 || v === 8) && !srSolid(S, tx, ty - 1)) c.rect(tx * SR_T, ty * SR_T, SR_T, 2); }
      c.fill();
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const v = S.g[ty * S.W + tx]; if (v === 1 && ((tx * 7 + ty * 3) % 5 === 0)) { c.moveTo(tx * SR_T + 6, ty * SR_T + 14); c.lineTo(tx * SR_T + 18, ty * SR_T + 14); c.moveTo(tx * SR_T + 12, ty * SR_T + 22); c.lineTo(tx * SR_T + 26, ty * SR_T + 22); } }
      c.stroke();
      c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) { const v = S.g[ty * S.W + tx]; if (v !== 1 && v !== 8) continue; if (!srSolid(S, tx - 1, ty) && tx > 0) c.rect(tx * SR_T, ty * SR_T, 3, SR_T); if (!srSolid(S, tx + 1, ty) && tx < S.W - 1) c.rect(tx * SR_T + SR_T - 3, ty * SR_T, 3, SR_T); if (ty < S.H - 1 && !srSolid(S, tx, ty + 1)) c.rect(tx * SR_T, ty * SR_T + SR_T - 4, SR_T, 4); }
      c.fill();
      c.fillStyle = '#e6e9f2'; c.strokeStyle = '#7a8098'; c.lineWidth = 1.5; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const v = S.g[ty * S.W + tx], bx = tx * SR_T, by = ty * SR_T;
        if (v < 2 || v > 5) continue;
        for (let k = 0; k < 3; k++) {
          const a = k * 10 + 1;
          if (v === 2) { c.moveTo(bx + a, by + 32); c.lineTo(bx + a + 5, by + 12); c.lineTo(bx + a + 10, by + 32); }
          else if (v === 3) { c.moveTo(bx + a, by); c.lineTo(bx + a + 5, by + 20); c.lineTo(bx + a + 10, by); }
          else if (v === 4) { c.moveTo(bx + 32, by + a); c.lineTo(bx + 12, by + a + 5); c.lineTo(bx + 32, by + a + 10); }
          else { c.moveTo(bx, by + a); c.lineTo(bx + 20, by + a + 5); c.lineTo(bx, by + a + 10); }
        }
      }
      c.fill(); c.stroke();
      c.fillStyle = '#c23a48'; c.beginPath();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const v = S.g[ty * S.W + tx], bx = tx * SR_T, by = ty * SR_T;
        if (v < 2 || v > 5) continue;
        for (let k = 0; k < 3; k++) { const a = k * 10 + 1; if (v === 2) c.rect(bx + a + 4, by + 12, 2, 4); else if (v === 3) c.rect(bx + a + 4, by + 16, 2, 4); else if (v === 4) c.rect(bx + 12, by + a + 4, 4, 2); else c.rect(bx + 16, by + a + 4, 4, 2); }
      }
      c.fill();
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const v = S.g[ty * S.W + tx], bx = tx * SR_T, by = ty * SR_T;
        if (v === 6) { c.fillStyle = th.blk[2]; c.fillRect(bx, by, SR_T, 7); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(bx, by + 7, SR_T, 2); c.fillStyle = th.blk[1]; c.fillRect(bx + 4, by + 9, 3, 8); c.fillRect(bx + 25, by + 9, 3, 8); }
        else if (v === 8) { c.fillStyle = '#c8ccd8'; c.fillRect(bx + 8, by - 6, 3, 8); c.fillRect(bx + 21, by - 6, 3, 8); c.fillStyle = '#2fd0ff'; rrect(c, bx + 2, by - 10, SR_T - 4, 7, 3); c.fill(); }
      }
      return cv;
    }

    function srDrawMan(c, S, ftime, sc) {
      const x = S.x, y = S.y, f = S.face;
      const sp = Math.abs(S.vx);
      let pose = 'idle';
      if (S.zip >= 0) pose = 'zip';
      else if (S.slide > 0) pose = 'slide';
      else if (S.crouch) pose = 'crouch';
      else if (!S.onG && S.wall && S.vy > 0) pose = 'wall';
      else if (!S.onG) pose = S.vy < 0 ? 'jump' : 'fall';
      else if (sp > 20) pose = 'run';
      const ph = S.t * (sp / 22 + 2);
      let hip = [0, -18], neck = [0, -34], head = [0, -42], hd = 7.5, A = [], Lg = [];
      if (pose === 'idle') { const b = Math.sin(ftime * 2.5) * .8; neck = [0, -34 + b]; head = [0, -42 + b]; A = [[-4, -24, -6, -15], [4, -24, 6, -15]]; Lg = [[-4, -9, -5, 0], [4, -9, 5, 0]]; }
      else if (pose === 'run') { const s = Math.sin(ph), c2 = Math.cos(ph); hip = [0, -18 + Math.abs(c2) * -1.5]; neck = [3, -33]; head = [5, -41]; A = [[3 + s * -8, -24, 3 + s * -12, -17 + Math.abs(s) * -3], [3 + s * 8, -24, 3 + s * 12, -17 - Math.abs(s) * 3]]; Lg = [[s * 9, -9 + Math.max(0, -c2) * -4, s * 14, Math.max(0, c2) * -8], [-s * 9, -9 + Math.max(0, c2) * -4, -s * 14, Math.max(0, -c2) * -8]]; }
      else if (pose === 'jump') { hip = [0, -20]; neck = [1, -35]; head = [2, -43]; A = [[-7, -32, -10, -40], [7, -30, 11, -37]]; Lg = [[5, -12, 1, -4], [-4, -10, -8, -2]]; }
      else if (pose === 'fall') { A = [[-9, -28, -15, -33], [9, -28, 15, -33]]; Lg = [[6, -9, 9, 0], [-6, -9, -9, -1]]; }
      else if (pose === 'wall') { neck = [-2, -34]; head = [-4, -42]; A = [[5, -30, 9, -36], [4, -24, 9, -22]]; Lg = [[4, -10, 8, -4], [-3, -8, -2, 0]]; }
      else if (pose === 'slide') { hip = [-2, -8]; neck = [-12, -16]; head = [-19, -20]; A = [[-12, -10, -16, -3], [-6, -14, -2, -6]]; Lg = [[6, -6, 16, -2], [4, -4, 13, 0]]; }
      else if (pose === 'crouch') { hip = [-1, -10]; neck = [2, -21]; head = [3, -29]; A = [[4, -15, 8, -10], [-2, -15, 2, -9]]; Lg = [[6, -7, 5, 0], [-5, -6, -6, 0]]; }
      else if (pose === 'zip') { hip = [0, -18]; neck = [0, -34]; head = [-3, -40]; A = [[-3, -40, 0, -48], [4, -40, 3, -48]]; Lg = [[4, -8, 6, 0], [-3, -8, -6, -1]]; }
      c.save(); c.translate(x, y); c.scale(f * sc, sc);
      c.lineCap = 'round'; c.lineJoin = 'round';
      const stroke = (w, col) => {
        c.strokeStyle = col; c.lineWidth = w; c.beginPath();
        c.moveTo(hip[0], hip[1]); c.lineTo(neck[0], neck[1]);
        for (const a of A) { c.moveTo(neck[0], neck[1] + 3); c.lineTo(a[0], a[1]); c.lineTo(a[2], a[3]); }
        for (const l of Lg) { c.moveTo(hip[0], hip[1]); c.lineTo(l[0], l[1]); c.lineTo(l[2], l[3]); }
        c.stroke();
      };
      stroke(6.5, 'rgba(255,255,255,.85)'); stroke(4, '#0b0e18');
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(head[0], head[1], hd + 1.6, 0, TAU); c.fill();
      c.fillStyle = '#0b0e18'; c.beginPath(); c.arc(head[0], head[1], hd, 0, TAU); c.fill();
      c.restore();
    }

    const SR_CSS = `
.gm-spike-run .sr-acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,170px),1fr));gap:8px}
.gm-spike-run .sr-act{appearance:none;text-align:left;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#eaf0ff;border-radius:12px;padding:10px 12px;cursor:pointer;font-family:${FONT};min-height:96px;position:relative}
.gm-spike-run .sr-act:hover{border-color:var(--ac);background:rgba(255,255,255,.12)}
.gm-spike-run .sr-act:disabled{opacity:.38;pointer-events:none}
.gm-spike-run .sr-act b{display:block;font:900 17px/1.1 ${FONT}}
.gm-spike-run .sr-act em{display:block;font:800 11px/1 ${FONT};font-style:normal;letter-spacing:.12em;text-transform:uppercase;opacity:.6;margin-bottom:4px}
.gm-spike-run .sr-act span{display:block;font:700 12px/1.4 ${FONT};opacity:.85;margin-top:5px}
.gm-spike-run .sr-act i{position:absolute;right:10px;top:10px;width:22px;height:22px;border-radius:50%;font-style:normal}
.gm-spike-run .sr-act i.g{background:radial-gradient(circle at 35% 35%,#fff4b0,#e0a91a 60%,#9a6a00)}
.gm-spike-run .sr-act i.s{background:radial-gradient(circle at 35% 35%,#ffffff,#b8c0d0 60%,#6a7488)}
.gm-spike-run .sr-act i.b{background:radial-gradient(circle at 35% 35%,#ffd9b0,#c07a3a 60%,#7a4418)}
.gm-spike-run .sr-act.next{border-color:var(--ac)}
.gm-spike-run .sl-btns{position:absolute;top:10px;right:10px;z-index:2;display:flex;gap:8px;line-height:1}
.gm-spike-run .sl-btns button{appearance:none;width:40px;height:40px;border-radius:12px;border:2px solid rgba(255,255,255,.35);background:rgba(10,16,40,.55);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}
.gm-spike-run .sl-btns button:hover{background:rgba(10,16,40,.8)}
.gm-spike-run .sl-btns svg{width:20px;height:20px}
.gm-spike-run .sr-act span span,.gm-spike-run .sr-act em span{display:inline;font:inherit;opacity:1;margin:0}
`;

    function mountSpike(root, api) {
      const ID = 'spike-run', PORT = matchMedia('(pointer: coarse)').matches && innerHeight > innerWidth * 1.15, W = PORT ? 540 : 960, H = PORT ? 704 : 540;
      const A = makeAudio(api);
      const pad = [{ s: 'l', b: 1, t: '&#9664;', c: 'mv' }, { s: 'l', b: 2, t: '&#9654;', c: 'mv' }, { s: 'r', b: 4, t: '&#9660;' }, { s: 'r', b: 8, t: 'JUMP', c: 'big' }];
      const st = makeStage(root, api, ID, W, H, pad);
      st.audio = A;
      const ctx = st.ctx;
      const btns = document.createElement('div');
      btns.className = 'sl-btns';
      btns.innerHTML = '<button type="button" data-b="acts" aria-label="Acts" title="Acts"><svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg></button><button type="button" data-b="flag" aria-label="Back to the last flag" title="Back to the last flag (R)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg></button>';
      st.stage.append(btns);
      btns.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b || scr !== 'play') return; A.play('click'); if (b.dataset.b === 'flag') { if (S && !S.dead && !S.won) srKill(S, 'reset'); } else showMenu(); });
      const fresh = () => ({ v: 1, acts: {}, deaths: 0 });
      const P = (() => {
        const s = api.load(), f = fresh();
        if (!s || typeof s !== 'object' || Array.isArray(s)) return f;
        if (s.acts && typeof s.acts === 'object' && !Array.isArray(s.acts)) {
          for (const k of Object.keys(s.acts).slice(0, 50)) {
            const i = +k, r = s.acts[k];
            if (!(i >= 0 && i < SR_ACTS.length) || String(i) !== k || !r || typeof r !== 'object') continue;
            const t = +r.t, d = Math.floor(+r.d), st0 = Math.floor(+r.s);
            if (!(isFinite(t) && t > 0 && t < 36000)) continue;
            f.acts[k] = { t, d: isFinite(d) && d >= 0 && d < 1e6 ? d : 0, s: isFinite(st0) && st0 >= 0 && st0 <= 3 ? st0 : 0 };
          }
        }
        const dd = Math.floor(+s.deaths); if (isFinite(dd) && dd >= 0 && dd < 1e9) f.deaths = dd;
        return f;
      })();
      const persist = () => api.save(P);
      const doneN = () => Object.keys(P.acts).length;
      const medal = (i, t) => { const a = SR_ACTS[i]; return t <= a.gold ? 'g' : t <= a.silver ? 's' : 'b'; };
      const starTot = () => Object.values(P.acts).reduce((a, r) => a + r.s, 0);
      A.bank = {
        click() { A.tone('sine', 660, 900, .05, .1); },
        jump() { A.tone('square', 300, 520, .08, .045); },
        wall() { A.tone('square', 380, 640, .07, .05); A.noise('highpass', 2000, 2000, 1, .04, .05); },
        spring() { A.tone('sine', 200, 900, .25, .14); },
        land() { A.noise('lowpass', 500, 120, .8, .07, .08); },
        die() { A.noise('bandpass', 1800, 300, 1.2, .25, .2, 0, .002); A.tone('sawtooth', 420, 80, .3, .08); },
        crack() { A.noise('highpass', 1500, 700, 1, .1, .1, 0, .002); },
        slide() { A.noise('bandpass', 1200, 500, 1, .25, .05, 0, .02); },
        zip() { A.noise('bandpass', 3000, 2000, 2, .35, .05, 0, .01); },
        flag() { [784, 988, 1319].forEach((f, i) => A.tone('triangle', f, f, .14, .07, i * .07)); },
        star() { [1319, 1760, 2093].forEach((f, i) => A.tone('sine', f, f, .12, .08, i * .05)); },
        win() { [523, 659, 784, 1047, 1319].forEach((f, i) => { A.tone('square', f, f, .16, .045, i * .09); A.tone('triangle', f / 2, f / 2, .22, .08, i * .09); }); },
        spawn() { A.tone('sine', 300, 700, .14, .06); }
      };

      let scr = 'menu', S = null, actI = 0, acc = 0, ftime = 0, shake = 0, msg = '', msgT = 0, cam = { x: 0, y: 0 };
      const keys = new Set();
      const KM = { ArrowLeft: 'l', KeyA: 'l', KeyQ: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', Space: 'j' };
      const inp = { l: false, r: false, d: false, j: false }, NOIN = { l: false, r: false, d: false, j: false };
      root.gpState = () => S && { scr, act: actI, run: S.run, deaths: S.deaths, got: S.got, stars: S.stars.length, cp: S.cp, won: S.won > 0, x: S.x, y: S.y };
      const readInp = () => {
        const m = st.mask;
        inp.l = (m & 1) > 0; inp.r = (m & 2) > 0; inp.d = (m & 4) > 0; inp.j = (m & 8) > 0;
        for (const k of keys) { const v = KM[k]; if (v) inp[v] = true; }
      };
      api.on(window, 'keydown', e => {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (scr === 'result' && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); const b = st.ovEl.querySelector('[data-a="next"],[data-a="again"]'); if (b) b.click(); return; }
        if (scr !== 'play') return;
        if (KM[e.code] || e.code === 'KeyR') e.preventDefault();
        if (e.code === 'KeyR' && !e.repeat) { if (S && !S.dead && !S.won) srKill(S, 'reset'); return; }
        if (KM[e.code]) { keys.add(e.code); A.ctx(); }
      });
      api.on(window, 'keyup', e => keys.delete(e.code));
      api.on(window, 'blur', () => keys.clear());
      st.onPad = () => A.ctx();

      const fmtT = t => { const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
      function showMenu() {
        scr = 'menu'; S = null; api.score('—');
        const n = doneN();
        st.showMenu(`
<div class="gx-top"><h2 class="gx-logo" translate="no">Spike <b>Run</b></h2><div class="gx-row"><span class="gx-chip on" style="pointer-events:none"><span>Acts</span> ${n} / ${SR_ACTS.length}</span><span class="gx-chip" style="pointer-events:none"><span>Stars</span> ${starTot()} / ${SR_ACTS.length * 3}</span><span class="gx-chip" style="pointer-events:none"><span>Deaths</span> ${P.deaths}</span></div></div>
<p class="gx-tag">Run, jump, slide and wall-jump through five acts of spikes, saws and lasers. Flags save your progress.</p>
<div class="sr-acts">${SR_ACTS.map((a, i) => {
          const r = P.acts[i], ok = i === 0 || !!P.acts[i - 1];
          return `<button type="button" class="sr-act${!r && ok ? ' next' : ''}" data-a="act" data-i="${i}"${ok ? '' : ' disabled'}><em><span>Act</span> ${i + 1}</em><b>${SR_TH[i].n}</b>${r ? `<span>${fmtT(r.t)} · ${r.d} <span>deaths</span> · ${r.s}/3 ★</span><i class="${medal(i, r.t)}"></i>` : `<span>${ok ? 'Not finished yet' : 'Finish the act before'}</span>`}</button>`;
        }).join('')}</div>
<p class="gx-help"><kbd>&larr;</kbd><kbd>&rarr;</kbd> <kbd>A</kbd><kbd>D</kbd> <span>run</span> · <kbd>&uarr;</kbd> <kbd>W</kbd> <kbd>Space</kbd> <span>jump (hold for higher)</span> · <kbd>&darr;</kbd> <kbd>S</kbd> <span>crouch, slide while running</span> · <kbd>R</kbd> <span>back to the last flag</span> · <kbd>Esc</kbd> <span>pause</span><br><span>Jump while sliding down a wall to kick off it.</span> <span>Grab zip lines by jumping into them.</span> <span>Medals for fast times, three hidden stars per act.</span></p>`);
      }
      function startAct(i) {
        actI = i; S = srCompile(SR_ACTS[i]); acc = 0; msg = T(SR_TH[i].n); msgT = 2.2;
        cam.x = S.x; cam.y = S.y - 120;
        scr = 'play'; st.showPlay(); st.hideOv(); st.syncPad && st.syncPad();
        api.score('0:00.00');
      }
      function finishAct() {
        const i = actI, k = String(i), old = P.acts[k], t = Math.round(S.run * 100) / 100;
        const nb = !old || t < old.t;
        P.acts[k] = { t: nb ? t : old.t, d: nb ? S.deaths : old.d, s: Math.max(old ? old.s : 0, S.got) };
        P.deaths += S.deaths; persist();
        if (starTot() > 0) api.submit(starTot());
        scr = 'result';
        const a = SR_ACTS[i], m = medal(i, t);
        st.card('Act complete!', `<span>Act</span> ${i + 1} · ${SR_TH[i].n}`, (i < SR_ACTS.length - 1 ? st.btn('next', 'Next act') : '') + st.btn('again', 'Play again', 'alt') + st.btn('menu', 'Acts', 'alt'),
          st.stats([['Time', fmtT(t)], ['Deaths', S.deaths], ['Stars', S.got + ' / ' + S.stars.length], ['Medal', m === 'g' ? 'Gold' : m === 's' ? 'Silver' : 'Bronze']]) +
          `<p class="gx-op"><span>Gold</span> ${fmtT(a.gold)} · <span>Silver</span> ${fmtT(a.silver)}${nb && old ? ' · <span>New best time!</span>' : ''}</p>`);
      }
      st.onAct = (a, ds) => {
        A.ctx();
        if (a === 'act') startAct(+ds.i);
        else if (a === 'next') startAct(Math.min(SR_ACTS.length - 1, actI + 1));
        else if (a === 'again') startAct(actI);
        else if (a === 'menu') showMenu();
      };
      st.ovEl.addEventListener('pointerdown', e => e.stopPropagation());

      const PN = 200, PX = new Float32Array(PN), PY = new Float32Array(PN), PVX = new Float32Array(PN), PVY = new Float32Array(PN), PL = new Float32Array(PN), PM = new Float32Array(PN), PS = new Float32Array(PN), PR = new Float32Array(PN), PC = new Array(PN).fill('#fff');
      let pi = 0;
      const burst = (x, y, n, col, sp, life, size, sticks) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random() * .7); PX[pi] = x; PY[pi] = y; PVX[pi] = Math.cos(a) * v; PVY[pi] = Math.sin(a) * v - sp * .3; PL[pi] = PM[pi] = life * (.6 + Math.random() * .4); PS[pi] = size * (.6 + Math.random() * .6); PR[pi] = sticks ? Math.random() * TAU : -1; PC[pi] = col; pi = (pi + 1) % PN; } };
      function events() {
        const ev = S.ev;
        for (let i = 0; i < ev.length; i += 3) {
          const k = ev[i], a = ev[i + 1], b = ev[i + 2];
          if (k === 1) { A.play('die'); shake = 9; burst(a, b, 8, '#0b0e18', 380, .9, 12, 1); burst(a, b, 18, SR_TH[actI].acc, 320, .6, 4); }
          else if (k === 2) A.play('jump', 40);
          else if (k === 3) { A.play('wall', 40); burst(a, b, 5, '#ffffff', 120, .25, 3); }
          else if (k === 4) { A.play('spring', 60); burst(a, b, 8, '#7af0ff', 200, .4, 3); }
          else if (k === 5) { A.play('land', 80); burst(S.x, S.y, 4, 'rgba(255,255,255,.7)', 90, .25, 3); }
          else if (k === 6) { A.play('crack', 50); burst(a, b, 8, SR_TH[actI].blk[2], 160, .5, 5); }
          else if (k === 7) A.play('spawn');
          else if (k === 8) A.play('slide', 100);
          else if (k === 9) A.play('zip', 100);
          else if (k === 10) { A.play('flag'); msg = T('Checkpoint'); msgT = 1.3; burst(a, b - 50, 12, '#5aff8a', 200, .6, 4); }
          else if (k === 11) { A.play('star'); burst(a, b, 14, '#ffd23a', 220, .6, 4); }
          else if (k === 12) { A.play('win'); for (let j = 0; j < 3; j++) burst(a, b - 30, 16, ['#ffd23a', '#5ad1ff', '#ff5a9a'][j], 380, 1.2, 5); }
        }
        ev.length = 0;
      }
      let lastSc = '';
      function frame(dt) {
        if (!S || (scr !== 'play' && scr !== 'result')) return;
        ftime += dt; acc += dt;
        readInp();
        let n = 0;
        const drv = root.gpDrive;
        while (acc >= SR_STEP && n < 12) { acc -= SR_STEP; n++; srStep(S, scr === 'play' ? (drv ? drv(S) || NOIN : inp) : NOIN); }
        if (n >= 12) acc = 0;
        events();
        if (scr === 'play' && S.won > .8) finishAct();
        if (scr === 'play') { const sc = fmtT(S.run); if (sc.slice(0, -1) !== lastSc) { lastSc = sc.slice(0, -1); api.score(sc); } }
        const tx = S.x + S.face * 60 + S.vx * .25, ty = S.y - 90;
        cam.x += (tx - cam.x) * (1 - Math.pow(.01, dt)); cam.y += (ty - cam.y) * (1 - Math.pow(.02, dt));
        cam.x = clamp(cam.x, W / 2, Math.max(W / 2, S.W * SR_T - W / 2)); cam.y = clamp(cam.y, H / 2 - 64, Math.max(H / 2, S.H * SR_T - H / 2));
        shake *= Math.pow(.002, dt);
        if (msgT > 0) msgT -= dt;
        draw(dt);
      }
      api.loop(frame);
      const bgc = {};
      function bgFor(i) {
        if (bgc[i]) return bgc[i];
        const th = SR_TH[i], mk = (w, h, far) => {
          const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), R = gpRng(i * 31 + (far ? 3 : 9));
          x.fillStyle = far ? th.far : th.near;
          for (let px = 0; px < w;) {
            const bw = 40 + R() * (far ? 90 : 60), bh = h * (far ? .35 + R() * .45 : .25 + R() * .35);
            if (i === 2) { x.beginPath(); x.ellipse(px + bw / 2, h, bw * .7, bh, 0, Math.PI, 0); x.fill(); x.beginPath(); x.ellipse(px + bw / 2, 0, bw * .35, bh * .35, 0, 0, Math.PI); x.fill(); }
            else if (i === 4) { x.beginPath(); x.moveTo(px - bw * .3, h); x.lineTo(px + bw / 2, h - bh * 1.1); x.lineTo(px + bw * 1.3, h); x.fill(); }
            else { x.fillRect(px, h - bh, bw, bh); if (!far) { x.fillStyle = hex(th.acc, -.35); for (let k = 0; k < 5; k++) x.fillRect(px + 6 + R() * (bw - 14), h - bh + 10 + R() * (bh - 20), 4, 6); x.fillStyle = th.near; } }
            px += bw + (far ? 2 : 10 + R() * 24);
          }
          return c;
        };
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
        return (bgc[i] = { sky: g, far: mk(1200, 380, 1), near: mk(1500, 300, 0) });
      }
      function draw(dt) {
        const c = ctx, th = SR_TH[actI], bg = bgFor(actI);
        c.fillStyle = bg.sky; c.fillRect(0, 0, W, H);
        const par = (img, f, yb) => { const iw = img.width, ox = ((-cam.x * f) % iw + iw) % iw - iw, y = yb - (cam.y - S.H * SR_T / 2) * f * .5; for (let x = ox; x < W; x += iw) c.drawImage(img, x, y); };
        par(bg.far, .15, H - bg.far.height + 40); par(bg.near, .35, H - bg.near.height + 70);
        const ox = Math.round(W / 2 - cam.x + (shake ? (Math.random() - .5) * shake : 0)), oy = Math.round(H / 2 - cam.y + (shake ? (Math.random() - .5) * shake : 0));
        c.save(); c.translate(ox, oy);
        const dd = st.canvas.width / W, CW = 512, ch0 = Math.max(0, Math.floor((cam.x - W / 2) / CW)), ch1 = Math.min(Math.floor((S.W * SR_T - 1) / CW), Math.floor((cam.x + W / 2) / CW));
        if (!S.chunks || S.chunkD !== dd) { S.chunks = new Map(); S.chunkD = dd; }
        for (let ci = ch0; ci <= ch1; ci++) {
          let cv = S.chunks.get(ci);
          if (cv) { S.chunks.delete(ci); S.chunks.set(ci, cv); }
          else { cv = srChunk(S, th, ci, CW, dd); S.chunks.set(ci, cv); if (S.chunks.size > 5) S.chunks.delete(S.chunks.keys().next().value); }
          c.drawImage(cv, ci * CW - 1, -12, CW + 2, S.H * SR_T + 12);
        }
        for (let q = 0; q < S.crx.length; q++) {
          const i = S.crx[q], tx = i % S.W, ty = (i / S.W) | 0, bx = tx * SR_T, by = ty * SR_T;
          if (bx < cam.x - W / 2 - SR_T || bx > cam.x + W / 2) continue;
          const cr = S.cr[i];
          if (cr < 0) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.setLineDash([4, 4]); c.strokeRect(bx + 2, by + 2, SR_T - 4, SR_T - 4); c.setLineDash([]); continue; }
          const j = cr > 0 ? (Math.random() - .5) * 3 : 0;
          c.fillStyle = '#8a6a48'; c.fillRect(bx + j, by, SR_T, SR_T); c.fillStyle = '#a8865e'; c.fillRect(bx + j, by, SR_T, 5);
          c.strokeStyle = '#4a3420'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 6 + j, by + 8); c.lineTo(bx + 14 + j, by + 18); c.lineTo(bx + 10 + j, by + 28); c.moveTo(bx + 24 + j, by + 6); c.lineTo(bx + 18 + j, by + 16); c.stroke();
        }
        const L0 = cam.x - W / 2 - 60, R0 = cam.x + W / 2 + 60;
        for (const L of S.lasers) {
          if (L.x < L0 || L.x > R0) continue;
          c.fillStyle = '#4a4f66'; c.fillRect(L.x - 8, L.y0, 16, 8); c.fillRect(L.x - 8, L.y1 - 6, 16, 6);
          if (L.on) { c.fillStyle = 'rgba(255,60,90,.35)'; c.fillRect(L.x - 6, L.y0 + 8, 12, L.y1 - L.y0 - 14); c.fillStyle = '#ffd0dc'; c.fillRect(L.x - 2, L.y0 + 8, 4, L.y1 - L.y0 - 14); }
          else if (L.warn) { c.fillStyle = (ftime * 20 | 0) % 2 ? 'rgba(255,60,90,.5)' : 'rgba(255,60,90,.15)'; c.fillRect(L.x - 1, L.y0 + 8, 2, L.y1 - L.y0 - 14); }
          c.fillStyle = L.on ? '#ff3c5a' : L.warn ? '#ffa03c' : '#3a3f52'; c.fillRect(L.x - 4, L.y0 + 2, 8, 4);
        }
        for (const z of S.zips) {
          if (z.x2 < L0 || z.x1 > R0) continue;
          c.strokeStyle = '#1a1e2c'; c.lineWidth = 4; c.beginPath(); c.moveTo(z.x1, z.y1); c.lineTo(z.x2, z.y2); c.stroke();
          c.strokeStyle = '#c8ccd8'; c.lineWidth = 2; c.beginPath(); c.moveTo(z.x1, z.y1); c.lineTo(z.x2, z.y2); c.stroke();
          c.fillStyle = '#4a4f66'; c.fillRect(z.x1 - 5, z.y1 - 8, 10, 14); c.fillRect(z.x2 - 5, z.y2 - 8, 10, 14);
        }
        for (const p of S.plats) {
          if (p.x > R0 || p.x + p.w < L0) continue;
          c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(p.x0 - p.a + p.w / 2 - 1, p.y0 - p.b + 6, p.a * 2 + 2, p.b * 2 + 2);
          c.fillStyle = th.blk[2]; rrect(c, p.x, p.y, p.w, 12, 4); c.fill();
          c.fillStyle = th.acc; c.fillRect(p.x + 6, p.y + 4, p.w - 12, 3);
        }
        for (const s of S.saws) {
          if (s.x + s.r < L0 || s.x - s.r > R0) continue;
          if (s.k === 2) { c.strokeStyle = '#3a3f52'; c.lineWidth = 6; c.beginPath(); c.moveTo(s.x0, s.y0); c.lineTo(s.x, s.y); c.stroke(); c.fillStyle = '#5a6074'; c.beginPath(); c.arc(s.x0, s.y0, 8, 0, TAU); c.fill(); }
          else if (s.k === 1) { c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 4; c.beginPath(); c.moveTo(s.x0 - s.a, s.y0 - s.b); c.lineTo(s.x0 + s.a, s.y0 + s.b); c.stroke(); }
          c.save(); c.translate(s.x, s.y); c.rotate(S.t * 14);
          c.fillStyle = '#d7dbe6'; c.beginPath();
          const n = s.r > 30 ? 18 : 12;
          for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? s.r * .78 : s.r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
          c.closePath(); c.fill();
          c.fillStyle = '#9aa0b4'; c.beginPath(); c.arc(0, 0, s.r * .62, 0, TAU); c.fill();
          c.fillStyle = '#e2453c'; c.beginPath(); c.arc(0, 0, s.r * .24, 0, TAU); c.fill();
          c.restore();
        }
        for (const cp of S.cps) {
          if (cp.x < L0 || cp.x > R0) continue;
          c.fillStyle = '#c8ccd8'; c.fillRect(cp.x - 2, cp.y - 64, 4, 64);
          const wv = Math.sin(ftime * 6 + cp.x) * 3;
          c.fillStyle = cp.on ? '#3ad36a' : '#e2453c'; c.beginPath(); c.moveTo(cp.x + 2, cp.y - 64); c.quadraticCurveTo(cp.x + 16, cp.y - 60 + wv, cp.x + 30, cp.y - 56); c.lineTo(cp.x + 2, cp.y - 44); c.closePath(); c.fill();
        }
        for (const s of S.stars) {
          if (s.got || s.x < L0 || s.x > R0) continue;
          gpStar(c, s.x, s.y + Math.sin(ftime * 3 + s.x) * 3, 12, true, true);
        }
        if (S.ex) {
          const ex = S.ex, ey = S.ey - 36;
          c.save(); c.translate(ex, ey);
          for (let i = 0; i < 4; i++) { c.strokeStyle = `rgba(120,255,170,${.7 - i * .15})`; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 16 + i * 4 + Math.sin(ftime * 4 + i) * 2, 34 + i * 4, 0, 0, TAU); c.stroke(); }
          c.fillStyle = 'rgba(120,255,170,.25)'; c.beginPath(); c.ellipse(0, 0, 16, 34, 0, 0, TAU); c.fill();
          c.restore();
        }
        if (!S.dead && !(S.won > .3)) srDrawMan(c, S, ftime, 1);
        for (let i = 0; i < PN; i++) {
          if (PL[i] <= 0) continue;
          PL[i] -= dt; PVY[i] += 1300 * dt; PX[i] += PVX[i] * dt; PY[i] += PVY[i] * dt;
          c.globalAlpha = Math.max(0, PL[i] / PM[i]);
          if (PR[i] >= 0) { PR[i] += dt * 9; c.strokeStyle = PC[i]; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(PX[i] - Math.cos(PR[i]) * PS[i] / 2, PY[i] - Math.sin(PR[i]) * PS[i] / 2); c.lineTo(PX[i] + Math.cos(PR[i]) * PS[i] / 2, PY[i] + Math.sin(PR[i]) * PS[i] / 2); c.stroke(); }
          else { c.fillStyle = PC[i]; c.fillRect(PX[i] - PS[i] / 2, PY[i] - PS[i] / 2, PS[i], PS[i]); }
        }
        c.globalAlpha = 1;
        c.restore();
        c.fillStyle = 'rgba(0,0,0,.35)'; rrect(c, 10, 10, 236, 38, 10); c.fill();
        txt(c, fmtT(S.run), 22, 30, 18, '#fff', 'left', 900);
        txtC(c, '✖ ' + S.deaths, 130, 30, 16, '#ff9aa8', 'left', 900, null, dd);
        gpStar(c, 196, 29, 9, true, false); txtC(c, S.got + '/' + S.stars.length, 210, 30, 15, '#fff', 'left', 900, null, dd);
        if (msgT > 0) { c.globalAlpha = Math.min(1, msgT * 2); txtC(c, msg, W / 2, 70, 30, '#fff', 'center', 900, 'rgba(0,0,0,.5)', dd); c.globalAlpha = 1; }
      }
      showMenu();
      return { destroy() { A.destroy(); } };
    }

    Ameplay.register({
      id: 'spike-run',
      title: "Vex",
      category: 'Skill',
      tint: '#ffb23a',
      blurb: 'A stickman parkour run through five handmade acts. Run, jump, slide under saws, kick off walls, ride zip lines and dodge lasers. Flags save your progress, medals reward fast runs.',
      help: '<kbd>&larr;</kbd><kbd>&rarr;</kbd> <span>run</span> · <kbd>&uarr;</kbd> <kbd>Space</kbd> <span>jump</span> · <kbd>&darr;</kbd> <span>crouch and slide</span> · <kbd>R</kbd> <span>back to the last flag</span> · <kbd>Esc</kbd> <span>pause</span>',
      width: 960,
      better: 'high',
      format: v => v + ' ★',
      icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="34" cy="12" r="5"/><path d="M32 18l-4 16M30 24l10 4M30 24l-10 2M28 34l8 10M28 34l-8 8"/><path d="M8 58l6-10 6 10 6-10 6 10"/></svg>',
      css: sxCss('spike-run', '#ffb23a') + SR_CSS,
      engine: { SR_ACTS, srCompile, srStep, SR_STEP },
      mount: mountSpike
    });

  }
})();
