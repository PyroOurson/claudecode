(() => {
  'use strict';

  const SVG = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const ICON = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const I_UNDO = SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>');
  const I_RESET = SVG('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>');
  const I_GRID = SVG('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>');
  const I_BULB = SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>');
  const I_LOCK = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
  const I_BACK = SVG('<path d="M15 5l-7 7 7 7"/>');
  const I_PLUS = SVG('<path d="M12 5v14M5 12h14"/>');
  const STAR_P = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
  const stars = n => [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 24"><path d="${STAR_P}"/></svg>`).join('');

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stat = (k, v, cls = '') => `<div class="g-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const back = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuf = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${Math.round(lerp(x[0], y[0], t))},${Math.round(lerp(x[1], y[1], t))},${Math.round(lerp(x[2], y[2], t))})`; };
  const shade = (c, t) => t < 0 ? mix(c, '#000000', -t) : mix(c, '#ffffff', t);
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  const reveal = n => { try { n.scrollIntoView({ block: 'nearest' }); } catch (e) {} };
  function press(api, node, sel, fn) {
    api.on(node, 'pointerdown', e => { const b = e.target.closest(sel); if (!b || b.disabled || e.button) return; e.preventDefault(); fn(b, e); });
    api.on(node, 'click', e => { const b = e.target.closest(sel); if (b && !b.disabled && e.detail === 0) fn(b, e); });
  }
  function particles() {
    const list = [];
    return {
      list,
      burst(x, y, n, colors, spd = 180, life = .8, size = 4, grav = 420) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, s = spd * (.3 + Math.random() * .7);
          list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * .35, life: life * (.6 + Math.random() * .4), max: life, c: colors[i % colors.length], r: size * (.6 + Math.random() * .8), g: grav, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, sq: Math.random() < .5 });
        }
      },
      step(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life -= dt;
          if (p.life <= 0) { list[i] = list[list.length - 1]; list.pop(); continue; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.2; p.rot += p.vr * dt;
        }
      },
      draw(ctx) {
        for (const p of list) {
          ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2);
          ctx.fillStyle = p.c;
          if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); ctx.restore(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
    };
  }

  function makeSnd(api) {
    let ac = null, master = null, nbuf = null;
    const ctx = () => {
      if (!ac) {
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          master = ac.createGain(); master.gain.value = .85; master.connect(ac.destination);
          nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
          const d = nbuf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { ac = null; }
      }
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const live = () => !api.muted && ctx();
    const tone = (f, d, type = 'sine', v = .1, f2 = 0, at = 0, atk = .006) => {
      const a = live(); if (!a) return;
      try {
        const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + atk);
        g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(master); o.start(t); o.stop(t + d + .03);
      } catch (e) {}
    };
    const noise = (d, v, f0, f1, q = 1, at = 0, type = 'bandpass') => {
      const a = live(); if (!a) return;
      try {
        const t = a.currentTime + at, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
        s.buffer = nbuf; s.loop = true; s.playbackRate.value = .8 + Math.random() * .4;
        fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t);
        if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + Math.min(.02, d / 3));
        g.gain.exponentialRampToValueAtTime(.0001, t + d);
        s.connect(fl).connect(g).connect(master); s.start(t); s.stop(t + d + .03);
      } catch (e) {}
    };
    const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const PENT = [0, 2, 4, 7, 9];
    const pent = i => 60 + PENT[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);
    const arp = (notes, step = .075, type = 'triangle', v = .09, len = .4) => notes.forEach((n, i) => { tone(NOTE(n), len, type, v, 0, i * step); tone(NOTE(n + 12), len * .7, 'sine', v * .35, 0, i * step); });
    const fanfare = () => { arp([60, 64, 67, 72, 76, 79, 84], .085, 'triangle', .1, .55); tone(NOTE(84), .9, 'sine', .07, 0, .6); tone(NOTE(88), .9, 'sine', .05, 0, .66); };
    return { tone, noise, NOTE, pent, arp, fanfare, live, resume: ctx };
  }

  function makeHub(api, root, cfg) {
    const box = el('div', 'hub');
    root.append(box);
    let cp = 0, view = 'packs';
    const starsOf = pi => { let s = 0, d = 0; for (let i = 0; i < cfg.packs[pi].n; i++) { const o = cfg.info(pi, i); if (o.done) d++; s += o.stars || 0; } return { s, d }; };
    function packs() {
      view = 'packs';
      let tot = 0, totD = 0, all = 0;
      cfg.packs.forEach((p, i) => { const o = starsOf(i); tot += o.s; totD += o.d; all += p.n; });
      const rs = cfg.resume && cfg.resume();
      box.innerHTML = `<div class="hub-h"><div><h2>${cfg.title}</h2><p>${cfg.blurb}</p></div><div class="hub-tot"><b>${totD}</b><span>of ${all} solved</span><i class="stars">${stars(1)}<em>${tot}</em></i></div></div>
        ${rs ? `<button type="button" class="g-btn hub-cont" data-r="1">${rs.label}</button>` : ''}
        <div class="pk-grid">${cfg.packs.map((p, i) => {
          const lock = cfg.packLock ? cfg.packLock(i) : '';
          const o = starsOf(i);
          return `<button type="button" class="pk ${lock ? 'lock' : ''}" data-p="${i}" style="--h:${p.hue}">
            <span class="pk-art">${cfg.packArt ? cfg.packArt(i) : ''}</span>
            <span class="pk-t"><b>${p.name}</b><small>${p.sub}</small></span>
            <span class="pk-bar"><i style="width:${Math.round(o.d / p.n * 100)}%"></i></span>
            <span class="pk-n">${lock ? I_LOCK + lock : `${o.d}/${p.n}`}</span></button>`;
        }).join('')}</div>`;
    }
    function levels(pi) {
      view = 'levels'; cp = pi;
      const p = cfg.packs[pi], o = starsOf(pi);
      let h = `<div class="hub-h lv-h"><button type="button" class="g-btn ghost sm" data-b="1">${I_BACK}Packs</button><div><h2>${p.name}</h2><p>${p.sub}</p></div><div class="hub-tot"><b>${o.d}</b><span>of ${p.n}</span></div></div><div class="lv-grid">`;
      for (let i = 0; i < p.n; i++) {
        const q = cfg.info(pi, i);
        h += `<button type="button" class="lb ${q.done ? 'done' : ''} ${q.locked ? 'lock' : ''} ${q.cur ? 'cur' : ''}" data-l="${i}" ${q.locked ? 'disabled' : ''} style="--i:${i}"><span class="lb-n">${q.locked ? I_LOCK : i + 1}</span>${q.done ? `<span class="lb-s">${stars(q.stars)}</span>` : q.sub ? `<span class="lb-u">${q.sub}</span>` : ''}${q.thumb ? `<span class="lb-t" data-t="${i}"></span>` : ''}</button>`;
      }
      box.innerHTML = h + '</div>';
      if (cfg.thumb) box.querySelectorAll('[data-t]').forEach(s => { const c = cfg.thumb(pi, +s.dataset.t); if (c) s.append(c); });
      const cur = box.querySelector('.lb.cur');
      if (cur) cur.scrollIntoView({ block: 'nearest' });
    }
    api.on(box, 'click', e => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      api.sfx('tap');
      if (t.dataset.r) cfg.resume().go();
      else if (t.dataset.p != null) { if (!t.classList.contains('lock')) { cfg.snd && cfg.snd(); levels(+t.dataset.p); } else api.toast(t.querySelector('.pk-n').textContent.trim()); }
      else if (t.dataset.b) packs();
      else if (t.dataset.l != null) cfg.open(cp, +t.dataset.l);
    });
    packs();
    return {
      el: box,
      show(pi) { box.hidden = false; if (pi != null) levels(pi); else if (view === 'levels') levels(cp); else packs(); reveal(box); },
      hide() { box.hidden = true; box.textContent = ''; },
      packs
    };
  }

  function hubCss(id, a, b) {
    const g = '.gm-' + id;
    return `
${g}{--ac:${a};--ac2:${b};gap:0;justify-content:flex-start;align-items:stretch;padding:6px 0 10px}
${g} [hidden]{display:none!important}
${g} .hub{width:min(820px,100%);margin:0 auto;display:flex;flex-direction:column;gap:14px;animation:gmhub-in .45s var(--ease)}
@keyframes gmhub-in{from{opacity:0;transform:translateY(10px)}}
${g} .hub-h{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
${g} .hub-h h2{margin:0;font:900 26px/1.1 var(--sans);letter-spacing:-.02em;color:var(--ink)}
${g} .hub-h p{margin:4px 0 0;font-weight:700;font-size:13.5px;color:var(--muted);max-width:46ch}
${g} .lv-h{justify-content:flex-start}
${g} .lv-h .hub-tot{margin-left:auto}
${g} .hub-tot{display:flex;align-items:baseline;gap:7px;font-weight:800;color:var(--muted);font-size:13px}
${g} .hub-tot b{font:900 28px/1 var(--sans);color:var(--ac)}
${g} .hub-tot .stars{display:inline-flex;align-items:center;gap:3px;font-style:normal;color:#f5a623}
${g} .hub-tot .stars svg{width:17px;height:17px;fill:#f5a623}
${g} .hub-tot em{font-style:normal;font-weight:900}
${g} .hub-cont{align-self:flex-start;background:var(--ac);border-color:var(--ac)}
${g} .pk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
${g} .pk{position:relative;display:flex;flex-direction:column;gap:9px;padding:12px;border:0;border-radius:20px;background:#fff;box-shadow:0 0 0 1.5px var(--line),0 14px 28px -20px hsl(var(--h) 60% 35% / .6);text-align:left;cursor:pointer;font-family:var(--sans);transition:transform .35s var(--spring),box-shadow .25s}
${g} .pk:hover{transform:translateY(-4px);box-shadow:0 0 0 2px hsl(var(--h) 70% 60%),0 18px 30px -18px hsl(var(--h) 60% 35% / .7)}
${g} .pk:active{transform:scale(.97)}
${g} .pk.lock{opacity:.62}
${g} .pk-art{display:block;height:88px;border-radius:13px;background:linear-gradient(145deg,hsl(var(--h) 80% 90%),hsl(var(--h) 75% 80%));overflow:hidden;position:relative}
${g} .pk-art canvas,${g} .pk-art svg{position:absolute;inset:0;width:100%;height:100%}
${g} .pk-t b{display:block;font:900 17px/1.2 var(--sans);color:var(--ink)}
${g} .pk-t small{display:block;margin-top:2px;font-weight:700;font-size:12px;color:var(--muted)}
${g} .pk-bar{display:block;height:6px;border-radius:9px;background:var(--sunk);overflow:hidden}
${g} .pk-bar i{display:block;height:100%;border-radius:9px;background:hsl(var(--h) 70% 52%);transition:width .6s var(--ease)}
${g} .pk-n{display:flex;align-items:center;gap:6px;font-weight:900;font-size:12.5px;color:var(--muted)}
${g} .pk-n svg{width:14px;height:14px}
${g} .lv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:9px}
${g} .lb{position:relative;aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:0;border-radius:16px;background:linear-gradient(#fff,#f2f0fb);box-shadow:inset 0 -3px 0 var(--line-2),0 0 0 1.5px var(--line);font-family:var(--sans);color:var(--ink-2);cursor:pointer;overflow:hidden;transition:transform .3s var(--spring);animation:gmhub-in .4s var(--ease) backwards;animation-delay:calc(var(--i)*12ms)}
${g} .lb:hover{transform:translateY(-3px)}
${g} .lb:active{transform:scale(.94)}
${g} .lb-n{position:relative;z-index:1;font:900 20px/1 var(--sans)}
${g} .lb-n svg{width:18px;height:18px;color:var(--soft)}
${g} .lb-u{position:relative;z-index:1;font-size:10.5px;font-weight:800;color:var(--muted)}
${g} .lb-s{position:relative;z-index:1;display:flex;gap:1px}
${g} .lb-s svg{width:12px;height:12px;fill:#d8d4ea}
${g} .lb-s svg.on{fill:#f5a623}
${g} .lb.done{background:linear-gradient(#eafcf2,#cdf3de);box-shadow:inset 0 -3px 0 #97dcb6,0 0 0 1.5px #bfe9d1;color:#14744a}
${g} .lb.cur{outline:3px solid var(--ac);outline-offset:2px}
${g} .lb.lock{background:var(--sunk);box-shadow:inset 0 -3px 0 var(--line);cursor:default;transform:none}
${g} .lb-t{position:absolute;inset:0;z-index:0}
${g} .lb-t canvas{width:100%;height:100%;display:block;image-rendering:pixelated}
${g} .lb-t~.lb-n,${g} .lb:has(.lb-t) .lb-n{text-shadow:0 1px 3px rgba(0,0,0,.45);color:#fff}
${g} .lb:has(.lb-t){background:#fff}
${g} .top{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px 14px;flex-wrap:wrap;margin:0 auto 10px}
${g} .top .g-hud{gap:2px 18px;justify-content:flex-start}
${g} .top .g-stat{align-items:flex-start;min-width:0}
${g} .top .g-stat .v{font-size:20px}
${g} .hub .g-btn svg,${g} .top .g-btn svg,${g} .tools .g-btn svg{width:17px;height:17px}
${g} .tools{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px}
${g} .tools .g-btn{padding:0 14px}
${g} .tools .g-btn .n{min-width:18px;height:18px;padding:0 5px;margin-left:2px;border-radius:9px;background:rgba(0,0,0,.12);font-size:11px;line-height:18px;text-align:center}
${g} .gscreen{width:100%;display:flex;flex-direction:column;align-items:center;animation:gmhub-in .4s var(--ease)}
${g} .g-canvas{box-shadow:0 18px 40px -22px rgba(40,30,90,.7)}
${g} .seg{display:inline-grid;grid-template-columns:1fr 1fr;gap:3px;padding:4px;border-radius:999px;background:var(--sunk)}
${g} .seg button{display:flex;align-items:center;gap:7px;height:34px;padding:0 15px;border:0;border-radius:999px;background:none;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;transition:background .2s,color .2s,transform .2s var(--spring)}
${g} .seg button svg{width:15px;height:15px}
${g} .seg button.on{background:#fff;color:#3d4580;box-shadow:0 3px 10px -4px rgba(40,50,120,.5)}
${g} .seg button:active{transform:scale(.94)}
${g} .nm{font:900 15px/1 var(--sans);color:var(--ink);letter-spacing:-.01em}
${g} .nm small{display:block;margin-top:3px;font-size:11.5px;font-weight:800;color:var(--muted);letter-spacing:0}
${g} .tg{display:inline-flex;align-items:center;gap:8px;font-weight:800;font-size:12.5px;color:var(--muted);cursor:pointer}
${g} .tg input{position:absolute;opacity:0;pointer-events:none}
${g} .tg i{position:relative;width:34px;height:20px;flex:none;border-radius:999px;background:var(--line-2);transition:background .25s}
${g} .tg i::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .3s var(--spring)}
${g} .tg input:checked+i{background:var(--ac)}
${g} .tg input:checked+i::after{transform:translateX(14px)}
${g} .tg input:focus-visible+i{outline:2.5px solid var(--ac);outline-offset:2px}
@media (pointer:coarse){${g} .g-btn.sm{height:40px}}
`;
  }

  const W_COL = ['#ef4444', '#f97316', '#facc15', '#84cc16', '#16a34a', '#14b8a6', '#06b6d4', '#3b82f6', '#4f46e5', '#a855f7', '#ec4899', '#92400e', '#9ca3af', '#f5f5f4'];
  const W_PACKS = [
    { name: 'Droplets', sub: '3-4 colours · 2 spare tubes', k: [3, 4], e: 2, cap: 4, hue: 195 },
    { name: 'Puddles', sub: '4-6 colours · 2 spare tubes', k: [4, 6], e: 2, cap: 4, hue: 175 },
    { name: 'Streams', sub: '6-8 colours · 2 spare tubes', k: [6, 8], e: 2, cap: 4, hue: 215 },
    { name: 'Rivers', sub: '8-10 colours · 2 spare tubes', k: [8, 10], e: 2, cap: 4, hue: 245 },
    { name: 'Lagoons', sub: '8-10 colours · tall tubes', k: [8, 10], e: 2, cap: 5, hue: 275 },
    { name: 'Oceans', sub: '10-12 colours · tall tubes', k: [10, 12], e: 2, cap: 5, hue: 305 },
    { name: 'Abyss', sub: '12-14 colours · maximum chaos', k: [12, 14], e: 2, cap: 4, hue: 335 }
  ].map(p => ({ ...p, n: 20 }));
  const wTopRun = t => { const c = t.charCodeAt(t.length - 1); let n = 1; while (n < t.length && t.charCodeAt(t.length - 1 - n) === c) n++; return n; };
  const wKey = ts => ts.slice().sort().join('|');
  const wDone = (ts, cap) => ts.every(t => !t || (t.length === cap && wTopRun(t) === cap));
  function wMoves(ts, cap) {
    const out = [];
    for (let i = 0; i < ts.length; i++) {
      const a = ts[i];
      if (!a) continue;
      const r = wTopRun(a), c = a[a.length - 1], uni = r === a.length;
      let emptySeen = false;
      for (let j = 0; j < ts.length; j++) {
        if (i === j) continue;
        const b = ts[j];
        if (b.length >= cap) continue;
        if (b) { if (b[b.length - 1] !== c) continue; }
        else { if (uni || emptySeen) continue; emptySeen = true; }
        out.push([i, j, Math.min(r, cap - b.length)]);
      }
    }
    return out;
  }
  function wApply(ts, m) {
    const a = ts[m[0]], c = a[a.length - 1], r = ts.slice();
    r[m[0]] = a.slice(0, a.length - m[2]);
    r[m[1]] = ts[m[1]] + c.repeat(m[2]);
    return r;
  }
  function wHeur(ts, cap) {
    let h = 0;
    const seen = {};
    for (const t of ts) {
      if (!t) continue;
      let b = 1;
      while (b < t.length && t[b] === t[0]) b++;
      h += t.length - b;
      for (const ch of new Set(t)) seen[ch] = (seen[ch] || 0) + 1;
    }
    for (const k in seen) h += (seen[k] - 1) * 1.2;
    return h;
  }
  function wSolve(ts, cap, bfsCap = 20000, bestCap = 60000) {
    if (wDone(ts, cap)) return { path: [], exact: true };
    const start = wKey(ts);
    let seen = new Map([[start, null]]), level = [ts], depth = 0, nodes = 0;
    while (level.length && nodes < bfsCap) {
      const next = [];
      for (const s of level) {
        const sk = wKey(s);
        for (const m of wMoves(s, cap)) {
          const n = wApply(s, m), k = wKey(n);
          if (seen.has(k)) continue;
          seen.set(k, [sk, m]); nodes++;
          if (wDone(n, cap)) {
            const path = [];
            let cur = k;
            while (seen.get(cur)) { const [pk, mm] = seen.get(cur); path.push(mm); cur = pk; }
            return { path: path.reverse(), exact: true };
          }
          next.push(n);
        }
      }
      level = next; depth++;
    }
    seen = new Map([[start, null]]);
    const heap = [[wHeur(ts, cap) * 2.4, 0, ts]];
    const up = i => { while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const down = i => { for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } };
    let expanded = 0;
    while (heap.length && expanded < bestCap) {
      const top = heap[0], last = heap.pop();
      if (heap.length) { heap[0] = last; down(0); }
      const [, g, s] = top, sk = wKey(s);
      expanded++;
      for (const m of wMoves(s, cap)) {
        const n = wApply(s, m), k = wKey(n);
        if (seen.has(k)) continue;
        seen.set(k, [sk, m]);
        if (wDone(n, cap)) {
          const path = [];
          let cur = k;
          while (seen.get(cur)) { const [pk, mm] = seen.get(cur); path.push(mm); cur = pk; }
          return { path: path.reverse(), exact: false };
        }
        heap.push([g + 1 + wHeur(n, cap) * 2.4, g + 1, n]); up(heap.length - 1);
      }
    }
    return null;
  }
  const wCache = new Map();
  const W_PRE = '1.8 1.7 1.7 1.10 1.8 1.8 1.7 1.7 1.10 1.9 1.12 1.11 1.13 1.13 1.9 1.13 1.12 1.11 1.9 1.13 1.10 1.12 1.8 1.12 1.10 1.16 1.15 1.16 1.17 1.13 1.13 1.16 1.15 1.17 1.15 1.17 1.19 1.18 1.18 1.17 1.18 1.19 1.19 1.16 1.16 1.22 1.23 1.20 1.23 1.20 1.18 1.20 1.24 1.23 1.23 1.24 1.26 1.25 1.22 1.27 1.24 1.25 1.25 1.24 1.23 1.32 1.28 1.31 1.29 1.27 1.28 1.29 1.32 1.30 1.28 1.34 1.31 1.31 1.32 1.31 1.29 1.34 1.30 1.37 1.29 1.40 1.39 1.41 1.36 1.38 1.38 1.41 1.39 1.37 1.34 1.36 1.41 1.33 1.34 1.46 1.42 1.45 1.40 1.45 1.45 1.51 1.49 1.53 1.48 1.51 1.50 1.49 1.45 1.48 1.43 1.48 1.50 1.48 1.51 1.49 1.45 1.43 1.41 1.39 1.42 1.47 1.44 1.49 1.40 1.42 1.42 1.41 1.41 1.43 1.41 1.46 1.48 1.48 1.45 1.47'.split(' ');
  function wLevel(pi, li) {
    const key = pi * 100 + li;
    if (wCache.has(key)) return wCache.get(key);
    const P = W_PACKS[pi], t = P.n > 1 ? li / (P.n - 1) : 0;
    const K = Math.round(P.k[0] + (P.k[1] - P.k[0]) * t), cap = P.cap;
    const pre = (W_PRE[pi * 20 + li] || '').split('.').map(Number);
    for (let seed = pre[0] || 1; ; seed++) {
      const r = rng(pi * 7919 + li * 104729 + seed * 31);
      const layers = [];
      for (let c = 0; c < K; c++) for (let q = 0; q < cap; q++) layers.push(c);
      shuf(layers, r);
      const ts = [];
      for (let i = 0; i < K; i++) ts.push(layers.slice(i * cap, i * cap + cap));
      if (ts.some(a => a.every(v => v === a[0]))) continue;
      if (seed === pre[0] && pre[1]) {
        const res = { cap, K, tubes: ts, e: P.e, par: pre[1], seed };
        wCache.set(key, res);
        return res;
      }
      const str = ts.map(a => a.map(v => String.fromCharCode(97 + v)).join('')).concat(Array(P.e).fill(''));
      const sol = wSolve(str, cap);
      if (!sol) continue;
      const res = { cap, K, tubes: ts, e: P.e, par: sol.path.length, exact: sol.exact, sol: sol.path, seed };
      wCache.set(key, res);
      return res;
    }
  }
  const wStr = tubes => tubes.map(a => a.map(v => String.fromCharCode(97 + v)).join(''));

  function wClip(poly, g, s) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const da = a[0] * g[0] + a[1] * g[1] - s, db = b[0] * g[0] + b[1] * g[1] - s;
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return out;
  }
  const wArea = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  const wRect = (w, H) => [[-w / 2, 0], [w / 2, 0], [w / 2, H], [-w / 2, H]];
  function wSurface(w, H, area, ang) {
    const g = [Math.sin(ang), Math.cos(ang)], R = wRect(w, H);
    if (Math.abs(ang) < 1e-4) return { g, s: H - area / w };
    let lo = -(w + H), hi = w + H;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (wArea(wClip(R, g, mid)) > area) lo = mid; else hi = mid;
    }
    return { g, s: (lo + hi) / 2 };
  }
  function wSpill(V, w, H, lh) {
    if (V <= 0) return 1.9;
    const target = V * lh * w, R = wRect(w, H);
    let lo = 0, hi = 1.9;
    for (let k = 0; k < 22; k++) {
      const mid = (lo + hi) / 2, g = [Math.sin(mid), Math.cos(mid)];
      if (wArea(wClip(R, g, w / 2 * Math.sin(mid))) > target) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function wRuns(arr) {
    const r = [];
    for (const c of arr) { if (r.length && r[r.length - 1].c === c) r[r.length - 1].h++; else r.push({ c, h: 1 }); }
    return r;
  }
  function wTubePath(ctx, w, H) {
    const r = w / 2;
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(-r, H - r); ctx.arc(0, H - r, r, Math.PI, 0, true); ctx.lineTo(r, 0);
  }
  function wDrawTube(ctx, w, H, lh, bands, ang, eps, o = {}) {
    const r = w / 2;
    ctx.save();
    wTubePath(ctx, w, H); ctx.closePath();
    ctx.fillStyle = 'rgba(190,220,255,.10)'; ctx.fill();
    const V = bands.reduce((s, b) => s + b.h, 0);
    if (V > 0.001) {
      ctx.save();
      ctx.clip();
      const sf = wSurface(w, H, V * lh * w, ang + eps);
      const poly = wClip(wRect(w, H), sf.g, sf.s);
      if (poly.length > 2) {
        ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip();
        let y = H;
        for (const b of bands) {
          if (b.h <= 0.0005) continue;
          ctx.fillStyle = W_COL[b.c];
          ctx.fillRect(-r - 2, y - b.h * lh - 0.8, w + 4, b.h * lh + 1.6);
          y -= b.h * lh;
        }
        const gr = ctx.createLinearGradient(-r, 0, r, 0);
        gr.addColorStop(0, 'rgba(0,0,0,.30)'); gr.addColorStop(.16, 'rgba(255,255,255,.20)'); gr.addColorStop(.34, 'rgba(255,255,255,0)'); gr.addColorStop(.78, 'rgba(0,0,0,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.34)');
        ctx.fillStyle = gr; ctx.fillRect(-r - 2, -4, w + 4, H + 8);
        const edge = [];
        for (let i = 0; i < poly.length; i++) {
          const a = poly[i], b = poly[(i + 1) % poly.length];
          const da = a[0] * sf.g[0] + a[1] * sf.g[1] - sf.s, db = b[0] * sf.g[0] + b[1] * sf.g[1] - sf.s;
          if (Math.abs(da) < 1e-6 && Math.abs(db) < 1e-6) edge.push([a, b]);
        }
        if (edge.length) {
          ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(edge[0][0][0], edge[0][0][1]); ctx.lineTo(edge[0][1][0], edge[0][1][1]); ctx.stroke();
        }
      }
      ctx.restore();
    }
    wTubePath(ctx, w, H);
    ctx.strokeStyle = o.glow ? o.glow : 'rgba(235,245,255,.7)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = 18; }
    ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-r * .55, lh * .35); ctx.lineTo(-r * .55, Math.max(lh * .5, H - r * 1.7)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(r * .5, lh * .5); ctx.lineTo(r * .5, lh * 1.6); ctx.stroke();
    rr(ctx, -r - 4, -5, w + 8, 9, 4.5); ctx.fillStyle = 'rgba(235,245,255,.32)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  function wPackArt(pi) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 176;
    const x = c.getContext('2d'), P = W_PACKS[pi], n = 5, w = 38, lh = 24, cap = 4, H = cap * lh + 12;
    const r = rng(pi * 77 + 3);
    for (let i = 0; i < n; i++) {
      const cols = shuf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].slice(0, 7 + pi), r);
      const bands = i === n - 1 ? [] : wRuns([cols[i % cols.length], cols[(i + 1) % cols.length], cols[(i + 2) % cols.length], cols[i % cols.length]].slice(0, i === 1 ? 2 : 4));
      x.save(); x.translate(34 + i * 63, 20); wDrawTube(x, w, H, lh, bands, 0, 0); x.restore();
    }
    return c;
  }
  const WATER_CSS = hubCss('water-sort', '#1b9ad8', '#0a7fb8') + `
.gm-water-sort .pk-art{background:linear-gradient(150deg,#1b2658,#35489b)!important}
.gm-water-sort .pk-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:4px}
.gm-water-sort .g-canvas{background:#17214d;border-radius:18px;box-shadow:0 22px 44px -24px rgba(10,20,70,.85),0 0 0 2px #26336b}
.gm-water-sort .tools .g-btn:disabled{opacity:.45}
`;
  Ameplay.register({
    id: 'water-sort',
    title: 'Water Sort',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' solved',
    width: 900,
    blurb: 'Pour liquids between glass tubes until every tube holds a single colour.',
    help: 'Tap a tube, then tap where to pour · only the same colour or an empty tube accepts a pour · <kbd>Z</kbd> undo · <kbd>H</kbd> hint · <kbd>T</kbd> extra tube · <kbd>R</kbd> restart · arrows + <kbd>Space</kbd> on keyboard · digits pick a tube',
    icon: ICON('<path d="M14 8v36a10 10 0 0 0 20 0V8"/><path d="M14 30h20" stroke-width="3.5"/><path d="M40 24l10-4 6 14-10 4z" /><path d="M40 24c-3 6-2 14 4 20"/>'),
    tint: '#1b9ad8',
    css: WATER_CSS,
    mount(root, api) {
      const snd = makeSnd(api);
      const save = api.load() || {};
      save.done = save.done || {};
      const persist = () => api.save(save);
      const keyOf = (p, l) => p * 100 + l;
      const solvedCount = () => Object.keys(save.done).length;
      const packDone = pi => { let d = 0; for (let i = 0; i < W_PACKS[pi].n; i++) if (save.done[keyOf(pi, i)]) d++; return d; };
      const nextOpen = () => { for (let p = 0; p < W_PACKS.length; p++) { if (p && packDone(p - 1) < 6) break; for (let i = 0; i < W_PACKS[p].n; i++) if (!save.done[keyOf(p, i)]) return [p, i]; } return [0, 0]; };
      const hub = makeHub(api, root, {
        title: 'Water Sort', blurb: 'Sort the liquids so every tube holds one colour. Plan your pours and keep the spare tubes free.',
        packs: W_PACKS.map(p => ({ name: p.name, sub: p.sub, n: p.n, hue: p.hue })),
        packLock: pi => pi && packDone(pi - 1) < 6 ? `Solve 6 in ${W_PACKS[pi - 1].name}` : '',
        packArt: pi => `<img alt="" src="${wPackArt(pi).toDataURL()}">`,
        info: (pi, li) => { const d = save.done[keyOf(pi, li)]; return { done: !!d, stars: d ? d.s : 0, sub: '', cur: save.last && save.last[0] === pi && save.last[1] === li }; },
        resume: () => { const [p, i] = save.last && !save.done[keyOf(save.last[0], save.last[1])] ? save.last : nextOpen(); return { label: `Continue · ${W_PACKS[p].name} #${i + 1}`, go: () => open(p, i) }; },
        open: (p, i) => open(p, i)
      });

      const NARROW = window.innerWidth < 640;
      const CW = NARROW ? 560 : 900, CH = NARROW ? 780 : 600;
      const scr = el('div', 'gscreen'); scr.hidden = true;
      scr.innerHTML = `<div class="top"><button type="button" class="g-btn ghost sm" data-a="levels">${I_GRID}Levels</button><div class="nm"><span class="ttl">Water</span><small class="sub"></small></div><div class="g-hud">${stat('Moves', '0', 'mv')}${stat('Par', '0', 'pr')}${stat('Best', '–', 'bs')}</div></div>`;
      const { canvas, ctx, toLocal } = api.canvas(CW, CH, scr);
      canvas.style.touchAction = 'none';
      const tools = el('div', 'tools', `<button type="button" class="g-btn ghost sm" data-a="undo">${I_UNDO}Undo</button><button type="button" class="g-btn ghost sm" data-a="hint">${I_BULB}Hint</button><button type="button" class="g-btn ghost sm" data-a="tube">${I_PLUS}Tube<span class="n">1</span></button><button type="button" class="g-btn ghost sm" data-a="reset">${I_RESET}Restart</button>`);
      scr.append(tools); root.append(scr);
      const $ = s => scr.querySelector(s);
      const mvV = $('.mv .v'), prV = $('.pr .v'), bsV = $('.bs .v'), ttl = $('.ttl'), sub = $('.sub');
      const undoB = $('[data-a="undo"]'), tubeB = $('[data-a="tube"]'), tubeN = $('[data-a="tube"] .n');

      const fx = particles();
      let pi = 0, li = 0, lv, cap = 4, tubes = [], extra = false, moves = 0, hist = [], sel = -1, hov = -1, anims = [], pos = [], lift = [], comp = [], slosh = [], solved = false, winT = -1, hinted = false, kb = null, hintPair = null, hintT = 0, shake = [], time = 0, G = null, bubbles = [];

      const complete = i => { const t = tubes[i]; return t.length === cap && t.every(v => v === t[0]); };
      const busy = i => anims.some(a => a.from === i || a.to === i);
      function geo() {
        const n = tubes.length, maxCols = NARROW ? 5 : 8;
        const rows = Math.ceil(n / maxCols), cols = Math.ceil(n / rows);
        const top = 78, bot = 26, rowH = (CH - top - bot) / rows;
        const slotW = (CW - 30) / cols;
        const lh = clamp((rowH - 54) / cap, 16, rows === 1 ? 84 : 62);
        const th = cap * lh + 16, tw = clamp(Math.min(slotW * .6, lh * 1.1), 24, 84);
        const slots = [];
        for (let i = 0; i < n; i++) {
          const r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), c = i - r * cols;
          const x0 = (CW - inRow * slotW) / 2;
          slots.push({ x: x0 + (c + .5) * slotW, y: top + r * rowH + (rowH - th) / 2 + 8, r });
        }
        return { rows, cols, slotW, lh, th, tw, slots, rowH, top };
      }
      const rate = () => {
        const par = lv.par;
        return !hinted && !extra && moves <= Math.ceil(par * 1.25) ? 3 : moves <= Math.ceil(par * 1.8) ? 2 : 1;
      };
      function hud() {
        mvV.textContent = moves; prV.textContent = lv ? lv.par : 0;
        const d = save.done[keyOf(pi, li)];
        bsV.textContent = d ? d.m : '–';
        undoB.disabled = !hist.length || solved;
        tubeB.disabled = extra || solved;
        tubeN.textContent = extra ? 0 : 1;
        api.score(solvedCount() || '—');
      }
      function open(p, i) {
        pi = p; li = i; lv = wLevel(p, i); cap = lv.cap;
        tubes = lv.tubes.map(a => a.slice()).concat(Array.from({ length: lv.e }, () => []));
        extra = false; moves = 0; hist = []; sel = -1; hov = -1; anims = []; comp = tubes.map(() => -1); slosh = tubes.map(() => ({ t: 9, amp: 0 })); lift = tubes.map(() => 0);
        solved = false; winT = -1; hinted = false; kb = null; hintPair = null; shake = tubes.map(() => 0); fx.list.length = 0; bubbles = [];
        G = geo(); pos = G.slots.map(s => ({ x: s.x, y: s.y, s: 0 }));
        save.last = [p, i]; persist();
        ttl.textContent = `${W_PACKS[p].name} · #${i + 1}`;
        sub.textContent = `${lv.K} colours`;
        hub.hide(); scr.hidden = false; scr.style.animation = 'none'; void scr.offsetWidth; scr.style.animation = ''; reveal(scr);
        hud(); snd.resume();
      }
      function toHub() { scr.hidden = true; hub.show(pi); }
      const legal = (a, b) => {
        if (a === b || !tubes[a].length || tubes[b].length >= cap) return false;
        if (complete(a)) return false;
        const t = tubes[a], u = tubes[b];
        return !u.length || u[u.length - 1] === t[t.length - 1];
      };
      const snapshot = () => ({ tubes: tubes.map(a => a.slice()), extra, moves });
      function settle() {
        if (!anims.length) return;
        const done = anims.slice(); anims = [];
        done.forEach(a => a.end && a.end(true));
      }
      function startPour(a, b) {
        const t = tubes[a], c = t[t.length - 1];
        let r = 1; while (r < t.length && t[t.length - 1 - r] === c) r++;
        const amt = Math.min(r, cap - tubes[b].length);
        hist.push(snapshot()); if (hist.length > 200) hist.shift();
        const srcPre = t.slice(), dstPre = tubes[b].slice();
        for (let k = 0; k < amt; k++) t.pop();
        for (let k = 0; k < amt; k++) tubes[b].push(c);
        moves++;
        hintPair = null;
        let dir = pos[b].x >= pos[a].x ? 1 : -1;
        const ext = G.th * .95, tx = pos[b].x;
        if (dir > 0 ? tx - ext < 6 : tx + ext > CW - 6) { const alt = -dir; if (alt > 0 ? tx - ext >= 6 : tx + ext <= CW - 6) dir = alt; }
        const A = { from: a, to: b, amt, col: c, srcPre, dstPre, dir, t: 0, tA: .24, tB: .36 + .17 * amt, tC: .24, v0: srcPre.length, startLift: lift[a] };
        A.end = instant => {
          slosh[b] = { t: 0, amp: .14 };
          slosh[a] = { t: 0, amp: .05 };
          if (complete(b) && comp[b] < 0) {
            comp[b] = 0;
            const g = tubes.reduce((s, _, k) => s + (complete(k) ? 1 : 0), 0);
            snd.arp([snd.pent(g) + 12, snd.pent(g + 2) + 12, snd.pent(g + 4) + 12], .06, 'sine', .06, .5);
            fx.burst(pos[b].x, pos[b].y + G.th * .3, 16, [W_COL[c], '#ffffff', '#fff3a8'], 190, .8, 3.5, 160);
          }
          if (!anims.length) check();
        };
        anims.push(A); A.pose = pose(A);
        const t0 = A.tA;
        snd.tone(520, .1, 'sine', .05, 700);
        snd.noise(A.tB, .045, 700, 2300, 2.2, t0);
        for (let k = 0; k < Math.floor(A.tB / .075); k++) snd.tone(330 + Math.random() * 380 + k * 18, .07, 'sine', .028, 0, t0 + k * .075 + Math.random() * .03);
        snd.tone(260, .12, 'sine', .06, 150, t0 + A.tB);
        hud();
      }
      function tap(i) {
        if (solved || winT >= 0 || i < 0 || i >= tubes.length) return;
        snd.resume();
        if (sel < 0) {
          if (busy(i)) return;
          if (!tubes[i].length || complete(i)) { shake[i] = .3; snd.tone(150, .09, 'square', .04, 100); return; }
          sel = i; hintPair = hintPair && hintPair[0] === i ? hintPair : null;
          snd.tone(snd.NOTE(snd.pent(i) + 24), .09, 'sine', .07, snd.NOTE(snd.pent(i) + 31));
          return;
        }
        if (sel === i) { sel = -1; snd.tone(snd.NOTE(72), .08, 'sine', .05, snd.NOTE(64)); return; }
        if (busy(i) || busy(sel)) return;
        if (legal(sel, i)) { const a = sel; sel = -1; startPour(a, i); return; }
        shake[i] = .32; snd.tone(140, .12, 'square', .045, 90);
        if (tubes[i].length && !complete(i) && !busy(i)) { sel = i; snd.tone(snd.NOTE(snd.pent(i) + 24), .09, 'sine', .06, 0); }
      }
      function check() {
        if (solved || anims.length) return;
        if (!wDone(wStr(tubes), cap)) return;
        solved = true; winT = 0; sel = -1;
        const s = rate(), k = keyOf(pi, li), old = save.done[k];
        save.done[k] = { m: old ? Math.min(old.m, moves) : moves, s: Math.max(s, old ? old.s : 0), p: lv.par };
        persist(); hud();
        snd.fanfare();
        api.submit(solvedCount());
        for (let t = 0; t < 5; t++) api.timeout(() => fx.burst(CW * (.12 + Math.random() * .76), CH * (.15 + Math.random() * .5), 26, [...W_COL.slice(0, lv.K), '#ffffff'], 320, 1.3, 5, 380), t * 200);
        api.timeout(() => {
          if (!solved) return;
          const nxt = li + 1 < W_PACKS[pi].n ? [pi, li + 1] : (pi + 1 < W_PACKS.length && packDone(pi) >= 6 ? [pi + 1, 0] : null);
          api.overlay({
            kicker: `${W_PACKS[pi].name} · #${li + 1}`, title: s === 3 ? 'Crystal clear!' : 'Sorted!', text: `Par for this level is ${lv.par} pours.`,
            stats: [['Moves', moves], ['Par', lv.par], ['Stars', '★'.repeat(s) + '☆'.repeat(3 - s)]],
            button: nxt ? 'Next level' : 'Levels', secondary: nxt ? 'Levels' : null,
            onAction: () => nxt ? open(nxt[0], nxt[1]) : toHub(), onSecondary: toHub
          });
        }, 2100);
      }
      function undo() {
        settle();
        if (solved || !hist.length) return;
        const s = hist.pop();
        tubes = s.tubes; moves = s.moves;
        extra = s.extra;
        while (pos.length > tubes.length) { pos.pop(); lift.pop(); comp.pop(); slosh.pop(); shake.pop(); }
        comp = tubes.map((_, i) => complete(i) ? 99 : -1);
        sel = -1; hintPair = null;
        snd.tone(330, .09, 'triangle', .06, 220); snd.tone(250, .12, 'sine', .04, 330, .05);
        tubes.forEach((_, i) => { slosh[i] = { t: 0, amp: .08 }; });
        hud();
      }
      function reset() {
        settle();
        if (solved) return;
        if (!hist.length && !extra) return;
        hist.push(snapshot());
        tubes = lv.tubes.map(a => a.slice()).concat(Array.from({ length: lv.e }, () => []));
        extra = false; moves = 0; sel = -1; hintPair = null; hinted = false;
        while (pos.length > tubes.length) { pos.pop(); lift.pop(); comp.pop(); slosh.pop(); shake.pop(); }
        comp = tubes.map(() => -1);
        snd.noise(.35, .06, 2200, 300, 1);
        tubes.forEach((_, i) => { slosh[i] = { t: 0, amp: .1 }; });
        hud();
      }
      function addTube() {
        settle();
        if (extra || solved) return;
        hist.push(snapshot());
        tubes.push([]); extra = true; sel = -1;
        comp.push(-1); slosh.push({ t: 9, amp: 0 }); shake.push(0); lift.push(0);
        G = geo(); pos.push({ x: G.slots[tubes.length - 1].x, y: G.slots[tubes.length - 1].y, s: 0 });
        snd.arp([67, 74], .07, 'sine', .07, .3);
        hud();
      }
      function hint() {
        settle();
        if (solved) return;
        const sol = wSolve(wStr(tubes), cap);
        if (!sol) { api.toast('No way forward from here. Try undo or add a tube.'); return; }
        if (!sol.path.length) return;
        const m = sol.path[0];
        hinted = true; sel = m[0]; hintPair = [m[0], m[1]]; hintT = 2.6;
        snd.arp([79, 84], .06, 'sine', .06, .3);
      }

      api.on(canvas, 'pointerdown', e => {
        if (e.button) return;
        const p = toLocal(e);
        let best = -1, bd = 1e9;
        tubes.forEach((_, i) => {
          const s = G.slots[i], dx = Math.abs(p.x - s.x), dy = p.y - (s.y + G.th / 2);
          if (dx < G.slotW / 2 && Math.abs(dy) < G.rowH / 2 + 10) { const d = dx + Math.abs(dy) * .3; if (d < bd) { bd = d; best = i; } }
        });
        if (best >= 0) { e.preventDefault(); tap(best); }
      });
      api.on(canvas, 'pointermove', e => {
        if (e.pointerType === 'touch') return;
        const p = toLocal(e);
        hov = -1;
        tubes.forEach((_, i) => { const s = G.slots[i]; if (Math.abs(p.x - s.x) < G.slotW / 2 && Math.abs(p.y - (s.y + G.th / 2)) < G.rowH / 2) hov = i; });
      });
      api.on(canvas, 'pointerleave', () => { hov = -1; });
      press(api, scr, '[data-a]', b => {
        api.sfx('tap');
        const a = b.dataset.a;
        if (a === 'levels') toHub(); else if (a === 'undo') undo(); else if (a === 'hint') hint(); else if (a === 'reset') reset(); else if (a === 'tube') addTube();
      });
      api.on(window, 'keydown', e => {
        if (scr.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === 'z') { undo(); return; }
        if (k === 'h') { hint(); return; }
        if (k === 'r') { reset(); return; }
        if (k === 't') { addTube(); return; }
        if (/^[1-9]$/.test(k)) { tap(+k - 1); return; }
        if (k === '0') { tap(9); return; }
        const mv = { arrowleft: -1, arrowright: 1, arrowup: -G.cols, arrowdown: G.cols, a: -1, d: 1, w: -G.cols, s: G.cols };
        if (k in mv) {
          e.preventDefault();
          kb = kb == null ? Math.max(0, sel) : clamp(kb + mv[k], 0, tubes.length - 1);
        } else if (k === ' ' || k === 'enter') {
          e.preventDefault();
          if (kb == null) kb = 0;
          tap(kb);
        }
      });

      function pose(a) {
        const w = G.tw, H = G.th, lh = G.lh, d = a.dir;
        const T = pos[a.to], S = pos[a.from];
        const lip = { x: T.x - d * w * .2, y: T.y - Math.max(w * .6, 22) };
        const org = ang => ({ x: lip.x - d * w / 2 * Math.cos(ang), y: lip.y - d * w / 2 * Math.sin(ang) });
        const m = .05;
        const v0 = a.v0, vEnd = v0 - a.amt;
        const th0 = wSpill(v0, w, H, lh) + m, thE = wSpill(vEnd, w, H, lh) + m;
        const lf = Math.min(30, G.th * .12) * a.startLift;
        if (a.t < a.tA) {
          const u = easeIO(a.t / a.tA), o1 = org(d * th0);
          return { x: lerp(S.x, o1.x, u), y: lerp(S.y - lf, o1.y, u), ang: d * th0 * u, p: 0, lip, stream: 0 };
        }
        if (a.t < a.tA + a.tB) {
          const p = (a.t - a.tA) / a.tB, V = v0 - a.amt * p, th = wSpill(V, w, H, lh) + m, o = org(d * th);
          return { x: o.x, y: o.y, ang: d * th, p, lip, stream: Math.min(1, p * 9, (1 - p) * 7 + .05) };
        }
        const u = easeIO((a.t - a.tA - a.tB) / a.tC), oE = org(d * thE);
        return { x: lerp(oE.x, S.x, u), y: lerp(oE.y, S.y, u), ang: d * thE * (1 - u), p: 1, lip, stream: 0 };
      }
      function bandsOf(i) {
        const A = anims.find(a => a.from === i), B = anims.find(a => a.to === i);
        if (A) {
          const p = A.pose.p;
          const base = wRuns(A.srcPre.slice(0, A.srcPre.length - A.amt));
          const b = base.concat([{ c: A.col, h: A.amt * (1 - p) }]);
          return b.reduce((r, x) => { if (r.length && r[r.length - 1].c === x.c) r[r.length - 1].h += x.h; else r.push({ ...x }); return r; }, []);
        }
        if (B) {
          const p = B.pose.p, base = wRuns(B.dstPre);
          const b = base.concat([{ c: B.col, h: B.amt * p }]);
          return b.reduce((r, x) => { if (r.length && r[r.length - 1].c === x.c) r[r.length - 1].h += x.h; else r.push({ ...x }); return r; }, []);
        }
        return wRuns(tubes[i]);
      }
      function draw(dt) {
        time += dt;
        G = geo();
        scr.dataset.lay = [CW, ...G.slots.map(q => Math.round(q.x) + ':' + Math.round(q.y + G.th / 2))].join();
        const k = 1 - Math.exp(-dt * 13), kl = 1 - Math.exp(-dt * 18);
        tubes.forEach((_, i) => {
          const s = G.slots[i], p = pos[i];
          p.x += (s.x - p.x) * k; p.y += (s.y - p.y) * k; p.s += (1 - p.s) * k;
          lift[i] += ((sel === i ? 1 : hov === i && !busy(i) ? .28 : 0) - lift[i]) * kl;
          if (shake[i] > 0) shake[i] = Math.max(0, shake[i] - dt);
          if (comp[i] >= 0 && comp[i] < 90) comp[i] += dt;
          slosh[i].t += dt;
        });
        for (const a of anims) {
          a.t += dt;
          a.pose = pose(a);
        }
        for (let q = anims.length - 1; q >= 0; q--) {
          const a = anims[q];
          if (a.t >= a.tA + a.tB + a.tC) { anims.splice(q, 1); a.end(false); }
        }
        if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintPair = null; }
        ctx.clearRect(0, 0, CW, CH);
        const bg = ctx.createLinearGradient(0, 0, 0, CH);
        bg.addColorStop(0, '#1f2c68'); bg.addColorStop(1, '#121a42');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, CW, CH);
        for (let q = 0; q < 14; q++) {
          const x = (q * 173 + 40) % CW, y = (q * 97 + Math.sin(time * .3 + q) * 14 + 60) % CH, r = 26 + (q % 4) * 14;
          const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
          rg.addColorStop(0, 'rgba(120,160,255,.08)'); rg.addColorStop(1, 'rgba(120,160,255,0)');
          ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let r = 0; r < G.rows; r++) {
          const y = G.top + r * G.rowH + (G.rowH - G.th) / 2 + 8 + G.th + 5;
          rr(ctx, 14, y, CW - 28, 9, 4.5); ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fill();
        }
        const order = tubes.map((_, i) => i).sort((a, b) => (busy(a) && anims.find(q => q.from === a) ? 1 : 0) - (busy(b) && anims.find(q => q.from === b) ? 1 : 0));
        const w = G.tw, H = G.th, lh = G.lh;
        for (const i of order) {
          const A = anims.find(q => q.from === i), p = pos[i];
          const sl = slosh[i], eps = sl.amp * Math.sin(sl.t * 17) * Math.exp(-sl.t * 3.4) * (A ? 0 : 1);
          let x = p.x, y = p.y - Math.min(30, H * .12) * lift[i], ang = 0;
          if (A) { x = A.pose.x; y = A.pose.y; ang = A.pose.ang; }
          if (shake[i] > 0) x += Math.sin(shake[i] * 60) * 6 * (shake[i] / .3);
          const scl = p.s;
          if (!A) {
            const sh = ctx.createRadialGradient(p.x, p.y + H + 5, 0, p.x, p.y + H + 5, w * .8);
            sh.addColorStop(0, 'rgba(0,0,0,.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.save(); ctx.translate(p.x, p.y + H + 5); ctx.scale(1, .22); ctx.translate(-p.x, -(p.y + H + 5)); ctx.fillStyle = sh; ctx.fillRect(p.x - w, p.y + H + 5 - w, w * 2, w * 2); ctx.restore();
          }
          ctx.save();
          ctx.translate(x, y + (1 - scl) * H * .5); ctx.rotate(ang); ctx.scale(scl, scl);
          if (A) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8; }
          let glow = null;
          if (hintPair && hintPair[1] === i) glow = `rgba(255,236,140,${.55 + Math.sin(time * 9) * .35})`;
          else if (comp[i] >= 0 && comp[i] < 1.2) glow = `rgba(255,255,255,${.9 * (1 - comp[i] / 1.2)})`;
          else if (sel === i) glow = 'rgba(255,255,255,.95)';
          wDrawTube(ctx, w, H, lh, bandsOf(i), ang, eps, { glow });
          if (comp[i] >= 0) {
            const t = Math.min(1, comp[i] / .45), cy = lerp(-70, -6, back(t)), col = W_COL[tubes[i][0]];
            ctx.globalAlpha = Math.min(1, t * 3);
            rr(ctx, -w / 2 - 3, cy - 9, w + 6, 15, 6); ctx.fillStyle = shade(col, -.15); ctx.fill();
            rr(ctx, -w / 2 - 3, cy - 9, w + 6, 6, 3); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
            ctx.globalAlpha = 1;
          }
          ctx.restore();
          if (kb === i && !solved) {
            ctx.fillStyle = '#ffffff'; ctx.globalAlpha = .6 + Math.sin(time * 7) * .3;
            ctx.beginPath(); ctx.moveTo(p.x, p.y + H + 12); ctx.lineTo(p.x - 8, p.y + H + 24); ctx.lineTo(p.x + 8, p.y + H + 24); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
          }
          if (winT >= 0 && winT < 2) {
            const ph = Math.max(0, winT * 5 - i * .35);
            if (ph > 0 && ph < 1) { ctx.fillStyle = `rgba(255,255,255,${.4 * Math.sin(ph * Math.PI)})`; ctx.fillRect(p.x - w, p.y - 10, w * 2, H + 20); }
          }
        }
        for (const a of anims) {
          const P = a.pose;
          if (P.stream > 0.02) {
            const T = pos[a.to], tb = bandsOf(a.to), Vt = tb.reduce((s, b) => s + b.h, 0);
            const surf = T.y + H - Vt * lh, sw = w * .19 * P.stream, lx = P.lip.x + a.dir * 1.5;
            const y0 = P.lip.y, y1 = Math.max(y0 + 4, surf);
            const col = W_COL[a.col];
            ctx.save();
            const sg = ctx.createLinearGradient(lx - sw / 2, 0, lx + sw / 2, 0);
            sg.addColorStop(0, shade(col, -.15)); sg.addColorStop(.4, shade(col, .25)); sg.addColorStop(1, shade(col, -.1));
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.moveTo(lx - sw * .7, y0); ctx.lineTo(lx + sw * .7, y0); ctx.lineTo(lx + sw / 2, y1); ctx.lineTo(lx - sw / 2, y1); ctx.closePath(); ctx.fill();
            ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(lx, y1, sw * .9, sw * .3, 0, 0, 7); ctx.fill();
            ctx.restore();
            if (Math.random() < dt * 60 * .5) fx.burst(lx, y1, 1, [col, '#ffffff'], 70, .35, 2.2, 520);
          }
        }
        fx.step(dt); fx.draw(ctx);
      }
      api.loop(dt => {
        if (scr.hidden) return;
        if (winT >= 0) winT += dt;
        draw(dt);
      });
      return {};
    }
  });
})();
