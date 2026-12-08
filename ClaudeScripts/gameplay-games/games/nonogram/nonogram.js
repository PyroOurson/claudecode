(() => {
  'use strict';

  const SVG = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const ICON = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const I_UNDO = SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>');
  const I_REDO = SVG('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>');
  const I_RESET = SVG('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>');
  const I_GRID = SVG('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>');
  const I_BULB = SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>');
  const I_LOCK = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
  const I_BACK = SVG('<path d="M15 5l-7 7 7 7"/>');
  const I_X = SVG('<path d="M6 6l12 12M18 6L6 18"/>');
  const I_SQ = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="3.5"/></svg>';
  const STAR_P = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
  const stars = n => [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 24"><path d="${STAR_P}"/></svg>`).join('');

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stat = (k, v, cls = '') => `<div class="g-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const back = t => { t = clamp(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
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
  const CONFETTI = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#a06cd5', '#ff9f43'];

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

  function nLineSolve(cells, clue, n) {
    const k = clue.length, W = k + 1;
    const F = new Uint8Array((n + 2) * W);
    for (let i = n + 1; i >= 0; i--) {
      for (let j = k; j >= 0; j--) {
        let ok = 0;
        if (i >= n) ok = j === k ? 1 : 0;
        else {
          if (cells[i] !== 1 && F[(i + 1) * W + j]) ok = 1;
          if (!ok && j < k) {
            const c = clue[j];
            if (i + c <= n && (i + c === n || cells[i + c] !== 1)) {
              let fit = true;
              for (let t = i; t < i + c; t++) if (cells[t] === 2) { fit = false; break; }
              if (fit && F[Math.min(i + c + 1, n + 1) * W + j + 1]) ok = 1;
            }
          }
        }
        F[i * W + j] = ok;
      }
    }
    if (!F[0]) return null;
    const R = new Uint8Array((n + 2) * W), cf = new Uint8Array(n), ce = new Uint8Array(n);
    R[0] = 1;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= k; j++) {
        if (!R[i * W + j]) continue;
        if (cells[i] !== 1 && F[(i + 1) * W + j]) { ce[i] = 1; R[(i + 1) * W + j] = 1; }
        if (j < k) {
          const c = clue[j];
          if (i + c <= n && (i + c === n || cells[i + c] !== 1)) {
            let fit = true;
            for (let t = i; t < i + c; t++) if (cells[t] === 2) { fit = false; break; }
            const nx = Math.min(i + c + 1, n + 1);
            if (fit && F[nx * W + j + 1]) {
              for (let t = i; t < i + c; t++) cf[t] = 1;
              if (i + c < n) ce[i + c] = 1;
              R[nx * W + j + 1] = 1;
            }
          }
        }
      }
    }
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = cf[i] && !ce[i] ? 1 : ce[i] && !cf[i] ? 2 : cells[i];
    return out;
  }
  function nClues(line, n, at, step) {
    const out = [];
    let run = 0;
    for (let i = 0; i < n; i++) {
      if (line[at + i * step] === 1) run++;
      else if (run) { out.push(run); run = 0; }
    }
    if (run) out.push(run);
    return out;
  }
  function nAllClues(mask, n) {
    const rows = [], cols = [];
    for (let y = 0; y < n; y++) rows.push(nClues(mask, n, y * n, 1));
    for (let x = 0; x < n; x++) cols.push(nClues(mask, n, x, n));
    return { rows, cols };
  }
  function nSolve(cl, n, start) {
    const g = start ? Uint8Array.from(start) : new Uint8Array(n * n);
    const row = new Uint8Array(n), col = new Uint8Array(n);
    let changed = true, guard = 0;
    while (changed && guard++ < 200) {
      changed = false;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) row[x] = g[y * n + x];
        const o = nLineSolve(row, cl.rows[y], n);
        if (!o) return null;
        for (let x = 0; x < n; x++) if (o[x] !== row[x]) { g[y * n + x] = o[x]; changed = true; }
      }
      for (let x = 0; x < n; x++) {
        for (let y = 0; y < n; y++) col[y] = g[y * n + x];
        const o = nLineSolve(col, cl.cols[x], n);
        if (!o) return null;
        for (let y = 0; y < n; y++) if (o[y] !== col[y]) { g[y * n + x] = o[y]; changed = true; }
      }
    }
    return g;
  }
  const nUnknown = g => { let u = 0; for (let i = 0; i < g.length; i++) if (!g[i]) u++; return u; };

  const N_SPR = [
    ['Heart', ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#ee4266' }],
    ['Star', ['..y..', 'yyyyy', '.yyy.', '.y.y.', 'y...y'], { y: '#ffc933' }],
    ['Smiley', ['.yyy.', 'y.y.y', 'yyyyy', 'y.y.y', '.yyy.'], { y: '#ffd23f' }],
    ['House', ['..r..', '.rrr.', 'rrrrr', 'wwbww', 'wwbww'], { r: '#d94f3d', w: '#f3e3c3', b: '#8a5a33' }],
    ['Pine', ['..g..', '.ggg.', 'ggggg', '..b..', '..b..'], { g: '#2f9e5b', b: '#8a5a33' }],
    ['Mushroom', ['.rrr.', 'rwrwr', 'rrrrr', '.sss.', '.sss.'], { r: '#e5383b', w: '#ffffff', s: '#ead2a8' }],
    ['Mug', ['.s.s.', 'bbbbb', 'bbbbb', 'bbbbb', '.bbb.'], { b: '#6f9ceb', s: '#b8c1cc' }],
    ['Fish', ['.....', 'bb.bb', 'bbbbb', 'bb.bb', '.....'], { b: '#3aa6e8' }],
    ['Cat', ['o...o', 'ooooo', 'o.o.o', 'ooooo', '.ooo.'], { o: '#f08a24' }],
    ['Flower', ['.p.p.', '..y..', 'p.y.p', '..g..', '.ggg.'], { p: '#ff6fa5', y: '#ffd23f', g: '#3fb95f' }],
    ['Sailboat', ['..w..', '.ww.b', 'wwwwb', 'bbbbb', '.bbb.'], { w: '#e6dfcb', b: '#2d6fd6' }],
    ['Key', ['.yyy.', '.y.y.', '.yyy.', '..y..', '..yy.'], { y: '#f2b632' }],
    ['Bell', ['..y..', '.yyy.', '.yyy.', 'yyyyy', '..y..'], { y: '#f2b632' }],
    ['Cherries', ['..gg.', '.g..g', 'r.r.r', 'rrrrr', 'rrrrr'], { r: '#d62839', g: '#3fb95f' }],
    ['Ghost', ['.www.', 'wwwww', 'w.w.w', 'wwwww', 'w.w.w'], { w: '#9aa5e8' }],
    ['Arrow', ['..a..', '...a.', 'aaaaa', '...a.', '..a..'], { a: '#22b07d' }],
    ['Umbrella', ['.ppp.', 'ppppp', 'p.u.p', '..u..', '.uu..'], { p: '#8e5cf0', u: '#444b66' }],
    ['Moon', ['.yyy.', 'yy...', 'yy...', 'yy...', '.yyy.'], { y: '#f4d35e' }],
    ['Note', ['..nn.', '..n.n', '..n..', 'nnn..', 'nnn..'], { n: '#4a4e8f' }],
    ['Crown', ['y.y.y', 'yyyyy', 'yrygy', 'yyyyy', 'yyyyy'], { y: '#f2b632', r: '#e5383b', g: '#2fb36d' }],
    ['Lollipop', ['.ppp.', 'ppwpp', 'pwpwp', '.ppp.', '..s..'], { p: '#ff6fa5', w: '#ffffff', s: '#b8c1cc' }],
    ['Bug', ['k...k', '.rrr.', 'rkrkr', '.rrr.', 'k...k'], { r: '#e5383b', k: '#2b2d42' }],
    ['Duck', ['.yy..', 'yyy..', '.yyoo', '.yyy.', '.yy..'], { y: '#ffd23f', o: '#f08a24' }],
    ['Rocket', ['..w..', '.wbw.', '.www.', '.www.', 'r.f.r'], { w: '#d3dcee', b: '#4cc9f0', r: '#e5383b', f: '#ff9f1c' }]
  ];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const inPoly = (pts, x, y) => {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const segD = (u, v, x0, y0, x1, y1) => {
    const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1, t = clamp(((u - x0) * dx + (v - y0) * dy) / l, 0, 1);
    return Math.hypot(u - x0 - t * dx, v - y0 - t * dy);
  };
  const N_MOT = [
    ['Heart', (P, r) => { const c = pick(r, ['#ee4266', '#ff5d8f', '#e63946']); P.e(.3, .37, .23, .23, c); P.e(.7, .37, .23, .23, c); P.p([[.07, .46], [.93, .46], [.5, .94]], c); P.e(.27, .3, .07, .06, '#ffc2cf'); }],
    ['Star', (P) => { const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? .24 : .5; pts.push([.5 + Math.cos(a) * d, .54 + Math.sin(a) * d]); } P.p(pts, '#ffc933'); P.e(.5, .52, .1, .1, '#fff0a3'); }],
    ['House', (P, r) => { const w = pick(r, ['#f3e3c3', '#dfe9f7', '#f7d8d0']), rf = pick(r, ['#d94f3d', '#4f6fd9', '#7a4fd9']); P.r(.78, .12, .88, .42, '#9a5b3c'); P.r(.14, .44, .86, .92, w); P.p([[.06, .46], [.5, .1], [.94, .46]], rf); P.r(.42, .62, .58, .92, '#8a5a33'); P.r(.2, .54, .34, .68, '#7cc6f0'); P.r(.66, .54, .8, .68, '#7cc6f0'); }],
    ['Pine', (P) => { P.r(.43, .78, .57, .96, '#8a5a33'); P.p([[.5, .04], [.78, .4], [.22, .4]], '#2f9e5b'); P.p([[.5, .22], [.84, .62], [.16, .62]], '#278a4e'); P.p([[.5, .42], [.92, .84], [.08, .84]], '#1f7a43'); }],
    ['Flower', (P, r) => { const c = pick(r, ['#ff6fa5', '#ff9f43', '#8e7cf0']); P.r(.46, .45, .54, .95, '#3fb95f'); P.e(.3, .78, .16, .07, '#3fb95f'); P.e(.7, .68, .16, .07, '#3fb95f'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; P.e(.5 + Math.cos(a) * .2, .3 + Math.sin(a) * .2, .13, .13, c); } P.e(.5, .3, .1, .1, '#ffd23f'); }],
    ['Mushroom', (P, r) => { const c = pick(r, ['#e5383b', '#8e5cf0']); P.r(.36, .5, .64, .94, '#ead2a8'); P.e(.5, .5, .46, .4, c); P.r(.02, .5, .98, .6, 0); P.r(.04, .5, .96, .56, c); P.e(.3, .34, .08, .07, '#fff'); P.e(.6, .26, .07, .06, '#fff'); P.e(.74, .44, .06, .05, '#fff'); }],
    ['Fish', (P, r) => { const c = pick(r, ['#3aa6e8', '#ff8c42', '#2fbf8f']); P.e(.46, .5, .36, .24, c); P.p([[.72, .5], [.96, .24], [.96, .76]], shade(c, -.15)); P.e(.3, .44, .05, .05, '#fff'); P.e(.3, .44, .02, .02, '#222'); P.p([[.4, .3], [.5, .14], [.6, .32]], shade(c, -.15)); }],
    ['Cat', (P, r) => { const c = pick(r, ['#f08a24', '#8d99ae', '#5a4a42']); P.p([[.1, .5], [.12, .06], [.4, .26]], c); P.p([[.9, .5], [.88, .06], [.6, .26]], c); P.e(.5, .55, .4, .36, c); P.e(.35, .5, .05, .07, '#222'); P.e(.65, .5, .05, .07, '#222'); P.p([[.45, .62], [.55, .62], [.5, .68]], '#ff8fab'); P.l(.5, .68, .5, .76, .02, '#222'); P.l(.2, .66, .02, .62, .015, '#222'); P.l(.8, .66, .98, .62, .015, '#222'); }],
    ['Apple', (P, r) => { const c = pick(r, ['#e5383b', '#7bc043', '#f4a261']); P.e(.36, .58, .28, .32, c); P.e(.64, .58, .28, .32, c); P.l(.5, .26, .56, .1, .045, '#7a4a28'); P.e(.68, .18, .14, .07, '#3fb95f'); P.e(.3, .5, .05, .09, shade(c, .4)); }],
    ['Sun', (P) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.l(.5 + Math.cos(a) * .34, .5 + Math.sin(a) * .34, .5 + Math.cos(a) * .48, .5 + Math.sin(a) * .48, .08, '#ffb703'); } P.e(.5, .5, .25, .25, '#ffd23f'); }],
    ['Mug', (P, r) => { const c = pick(r, ['#6f9ceb', '#ef6f6c', '#59c19a']); P.e(.7, .55, .17, .2, '#b0b8c4'); P.e(.7, .55, .09, .12, 0); P.r(.16, .3, .68, .84, c); P.e(.42, .84, .26, .08, c); P.e(.42, .3, .26, .05, shade(c, -.2)); P.l(.26, .24, .3, .08, .035, '#d7dce4'); P.l(.5, .22, .46, .06, .035, '#d7dce4'); }],
    ['Rocket', (P) => { P.p([[.5, .04], [.68, .3], [.68, .72], [.32, .72], [.32, .3]], '#d3dcee'); P.p([[.5, .04], [.68, .3], [.32, .3]], '#e5383b'); P.p([[.32, .5], [.12, .78], [.32, .72]], '#e5383b'); P.p([[.68, .5], [.88, .78], [.68, .72]], '#e5383b'); P.e(.5, .46, .1, .1, '#4cc9f0'); P.p([[.38, .72], [.62, .72], [.5, .96]], '#ff9f1c'); }],
    ['Ghost', (P, r) => { const c = pick(r, ['#dfe6f7', '#c9b6ff']); P.e(.5, .4, .34, .32, c); P.r(.16, .4, .84, .86, c); for (let i = 0; i < 3; i++) P.p([[.16 + i * .226, .86], [.27 + i * .226, .7], [.38 + i * .226, .86]], 0); P.e(.38, .38, .06, .08, '#222'); P.e(.62, .38, .06, .08, '#222'); P.e(.5, .56, .05, .06, '#222'); }],
    ['Cactus', (P) => { P.r(.38, .2, .62, .8, '#3fa65b'); P.e(.5, .2, .12, .1, '#3fa65b'); P.r(.12, .42, .38, .52, '#3fa65b'); P.r(.12, .26, .22, .52, '#3fa65b'); P.r(.62, .36, .88, .46, '#3fa65b'); P.r(.78, .2, .88, .46, '#3fa65b'); P.p([[.28, .78], [.72, .78], [.66, .96], [.34, .96]], '#c06a3a'); }],
    ['Butterfly', (P, r) => { const c = pick(r, ['#ff7eb6', '#4cc9f0', '#ffb703']); P.e(.28, .34, .22, .2, c); P.e(.72, .34, .22, .2, c); P.e(.3, .68, .16, .16, shade(c, .2)); P.e(.7, .68, .16, .16, shade(c, .2)); P.r(.46, .24, .54, .8, '#2b2d42'); P.l(.5, .26, .36, .08, .015, '#2b2d42'); P.l(.5, .26, .64, .08, .015, '#2b2d42'); }],
    ['Snowman', (P) => { P.e(.5, .78, .24, .2, '#d9e5fa'); P.e(.5, .5, .18, .16, '#d9e5fa'); P.e(.5, .26, .14, .13, '#d9e5fa'); P.r(.36, .06, .64, .2, '#2b2d42'); P.r(.3, .17, .7, .2, '#2b2d42'); P.p([[.5, .27], [.68, .3], [.5, .32]], '#ff8c42'); P.e(.44, .24, .02, .02, '#222'); P.e(.56, .24, .02, .02, '#222'); P.e(.5, .5, .02, .02, '#222'); P.e(.5, .62, .02, .02, '#222'); }],
    ['Sailboat', (P) => { P.r(.48, .08, .52, .72, '#7a5a3a'); P.p([[.54, .1], [.54, .62], [.86, .62]], '#e6dfcb'); P.p([[.46, .2], [.46, .62], [.18, .62]], '#e5383b'); P.p([[.1, .72], [.9, .72], [.76, .9], [.24, .9]], '#2d6fd6'); }],
    ['Crown', (P) => { P.p([[.08, .78], [.08, .26], [.28, .5], [.5, .16], [.72, .5], [.92, .26], [.92, .78]], '#f2b632'); P.r(.08, .72, .92, .86, '#d99a1f'); P.e(.5, .62, .06, .06, '#e5383b'); P.e(.26, .64, .04, .04, '#2fb36d'); P.e(.74, .64, .04, .04, '#4cc9f0'); }],
    ['Cherries', (P) => { P.l(.3, .66, .52, .1, .03, '#4a7a3a'); P.l(.7, .7, .52, .1, .03, '#4a7a3a'); P.e(.66, .14, .16, .07, '#3fb95f'); P.e(.3, .72, .2, .2, '#d62839'); P.e(.7, .76, .2, .2, '#d62839'); P.e(.24, .66, .04, .05, '#ff9aa7'); P.e(.64, .7, .04, .05, '#ff9aa7'); }],
    ['Duck', (P) => { P.e(.46, .66, .36, .24, '#ffd23f'); P.e(.66, .32, .2, .2, '#ffd23f'); P.p([[.82, .3], [.98, .36], [.82, .42]], '#f08a24'); P.e(.7, .28, .03, .03, '#222'); P.p([[.14, .6], [.02, .5], [.2, .72]], '#ffd23f'); P.e(.42, .68, .14, .09, '#f2b632'); }],
    ['Umbrella', (P, r) => { const c = pick(r, ['#8e5cf0', '#e5383b', '#2d9cdb']); P.e(.5, .46, .44, .38, c); P.r(.0, .46, 1, .9, 0); P.r(.06, .44, .94, .52, c); for (let i = 0; i < 4; i++) P.e(.19 + i * .207, .53, .105, .07, c); P.l(.5, .5, .5, .86, .035, '#444b66'); P.e(.42, .86, .08, .06, 0); P.l(.5, .86, .4, .9, .035, '#444b66'); }],
    ['Gem', (P, r) => { const c = pick(r, ['#4cc9f0', '#ff5d8f', '#7bd88f']); P.p([[.2, .3], [.8, .3], [.96, .46], [.5, .94], [.04, .46]], c); P.p([[.2, .3], [.35, .1], [.65, .1], [.8, .3]], shade(c, .35)); P.p([[.04, .46], [.96, .46], [.5, .94]], shade(c, -.12)); P.l(.5, .3, .5, .46, .02, shade(c, .5)); }],
    ['Ice cream', (P, r) => { const c = pick(r, ['#ff8fab', '#ffd166', '#b5e48c']); P.p([[.28, .5], [.72, .5], [.5, .96]], '#e0b072'); P.e(.5, .4, .26, .22, c); P.e(.5, .22, .16, .15, shade(c, .3)); P.e(.58, .1, .05, .05, '#e5383b'); P.l(.36, .52, .5, .86, .015, '#c68c4c'); P.l(.64, .52, .5, .86, .015, '#c68c4c'); }],
    ['Strawberry', (P) => { P.p([[.16, .3], [.84, .3], [.5, .94]], '#e5383b'); P.e(.5, .34, .36, .2, '#e5383b'); P.p([[.5, .2], [.3, .06], [.4, .26]], '#3fb95f'); P.p([[.5, .2], [.7, .06], [.6, .26]], '#3fb95f'); P.r(.46, .08, .54, .26, '#3fb95f'); [[.36, .42], [.6, .42], [.48, .56], [.36, .62], [.6, .62], [.48, .76]].forEach(p => P.e(p[0], p[1], .025, .035, '#ffe58a')); }],
    ['Balloon', (P, r) => { const c = pick(r, ['#ef476f', '#118ab2', '#ffd166']); P.e(.5, .38, .3, .34, c); P.p([[.44, .7], [.56, .7], [.5, .78]], c); P.e(.38, .26, .06, .09, shade(c, .4)); P.l(.5, .78, .44, .9, .015, '#555'); P.l(.44, .9, .54, .98, .015, '#555'); }],
    ['Penguin', (P) => { P.e(.5, .54, .32, .42, '#2b2d42'); P.e(.5, .62, .2, .3, '#d9e5fa'); P.e(.4, .3, .04, .05, '#fff'); P.e(.6, .3, .04, .05, '#fff'); P.p([[.44, .36], [.56, .36], [.5, .44]], '#ff9f1c'); P.e(.38, .94, .1, .04, '#ff9f1c'); P.e(.62, .94, .1, .04, '#ff9f1c'); }],
    ['Car', (P, r) => { const c = pick(r, ['#e5383b', '#2d9cdb', '#f2b632']); P.p([[.22, .46], [.34, .26], [.66, .26], [.8, .46]], c); P.r(.06, .44, .94, .72, c); P.p([[.3, .44], [.38, .31], [.48, .31], [.48, .44]], '#bfe9ff'); P.p([[.52, .44], [.52, .31], [.62, .31], [.72, .44]], '#bfe9ff'); P.e(.28, .72, .12, .12, '#2b2d42'); P.e(.72, .72, .12, .12, '#2b2d42'); P.e(.28, .72, .05, .05, '#cfd6e4'); P.e(.72, .72, .05, .05, '#cfd6e4'); }],
    ['Robot', (P) => { P.l(.5, .06, .5, .18, .03, '#8d99ae'); P.e(.5, .06, .045, .045, '#e5383b'); P.r(.2, .18, .8, .5, '#9fb3c8'); P.r(.28, .5, .72, .58, '#8d99ae'); P.r(.14, .58, .86, .92, '#7f93aa'); P.e(.36, .32, .07, .07, '#4cc9f0'); P.e(.64, .32, .07, .07, '#4cc9f0'); P.r(.38, .42, .62, .45, '#2b2d42'); P.e(.5, .74, .08, .08, '#ffd23f'); }],
    ['Pumpkin', (P) => { P.e(.28, .6, .26, .32, '#f77f00'); P.e(.72, .6, .26, .32, '#f77f00'); P.e(.5, .6, .24, .34, '#ff9f1c'); P.r(.45, .14, .55, .3, '#4a7a3a'); P.p([[.34, .5], [.44, .5], [.39, .4]], '#2b2d42'); P.p([[.56, .5], [.66, .5], [.61, .4]], '#2b2d42'); P.p([[.34, .68], [.66, .68], [.58, .78], [.5, .7], [.42, .78]], '#2b2d42'); }],
    ['Bell', (P) => { P.e(.5, .48, .3, .32, '#f2b632'); P.r(.2, .46, .8, .74, '#f2b632'); P.r(.12, .7, .88, .8, '#d99a1f'); P.e(.5, .88, .1, .08, '#d99a1f'); P.e(.5, .1, .06, .06, '#d99a1f'); P.e(.38, .38, .05, .1, '#ffe08a'); }],
    ['Moon', (P) => { P.e(.5, .5, .42, .42, '#f4d35e'); P.e(.68, .44, .34, .36, 0); P.e(.84, .2, .035, .035, '#f4d35e'); P.e(.9, .55, .03, .03, '#f4d35e'); P.e(.78, .8, .03, .03, '#f4d35e'); }],
    ['Key', (P) => { P.e(.28, .5, .22, .22, '#f2b632'); P.e(.28, .5, .09, .09, 0); P.r(.46, .46, .94, .55, '#f2b632'); P.r(.74, .5, .8, .74, '#f2b632'); P.r(.86, .5, .92, .66, '#f2b632'); }],
    ['Palm', (P) => { P.p([[.04, .94], [.2, .78], [.8, .78], [.96, .94]], '#f4d35e'); P.p([[.46, .8], [.54, .8], [.58, .3], [.5, .3]], '#8a5a33'); [[-.3, -.05], [-.18, -.2], [.0, -.24], [.18, -.2], [.3, -.05]].forEach(p => P.l(.54, .3, .54 + p[0], .3 + p[1] * .6 + .06, .07, '#2fb36d')); P.e(.5, .31, .04, .04, '#8a5a33'); }],
    ['Cupcake', (P, r) => { const c = pick(r, ['#ff8fab', '#b8f2e6', '#ffd6a5']); P.p([[.16, .52], [.84, .52], [.74, .94], [.26, .94]], '#b5651d'); P.e(.5, .44, .38, .2, c); P.e(.5, .26, .24, .17, shade(c, .15)); P.e(.5, .1, .06, .06, '#e5383b'); P.l(.34, .54, .38, .92, .015, '#8c4b12'); P.l(.5, .54, .5, .92, .015, '#8c4b12'); P.l(.66, .54, .62, .92, .015, '#8c4b12'); }],
    ['Bunny', (P) => { P.e(.36, .2, .09, .22, '#e6dfcb'); P.e(.64, .2, .09, .22, '#e6dfcb'); P.e(.36, .2, .04, .15, '#ffb3c1'); P.e(.64, .2, .04, .15, '#ffb3c1'); P.e(.5, .62, .32, .3, '#e6dfcb'); P.e(.4, .56, .035, .045, '#222'); P.e(.6, .56, .035, .045, '#222'); P.e(.5, .66, .04, .03, '#ff8fab'); P.l(.5, .7, .5, .76, .015, '#aaa'); }],
    ['Invader', (P, r) => { const c = pick(r, ['#4cc9f0', '#7bd88f', '#ff7eb6']); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if (r() < .55 || y === 3) { P.r(.1 + x * .1, .1 + y * .1, .2 + x * .1, .2 + y * .1, c); P.r(.8 - x * .1, .1 + y * .1, .9 - x * .1, .2 + y * .1, c); } P.r(.4, .3, .5, .4, c); P.r(.5, .3, .6, .4, c); P.r(.2, .3, .3, .4, 0); P.r(.7, .3, .8, .4, 0); }]
  ];
  function nRaw(n, fn, r) {
    const g = new Uint8Array(n * n), pal = [null], cache = {};
    const col = c => { if (cache[c]) return cache[c]; pal.push(c); return cache[c] = pal.length - 1; };
    const fill = (test, c) => { const k = c === 0 ? 0 : col(c); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (test((x + .5) / n, (y + .5) / n)) g[y * n + x] = k; };
    const P = {
      r: (x0, y0, x1, y1, c) => fill((u, v) => u >= x0 && u <= x1 && v >= y0 && v <= y1, c),
      e: (cx, cy, rx, ry, c) => fill((u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1, c),
      p: (pts, c) => fill((u, v) => inPoly(pts, u, v), c),
      l: (x0, y0, x1, y1, w, c) => fill((u, v) => segD(u, v, x0, y0, x1, y1) <= w / 2, c)
    };
    fn(P, r);
    return { n, g, pal };
  }
  const N_PACKS = [
    { name: 'Tiny', sub: '5 x 5 · warm-up pictures', n: 5, count: 24, hue: 150 },
    { name: 'Small', sub: '8 x 8 · quick pixel art', n: 8, count: 24, hue: 200 },
    { name: 'Classic', sub: '10 x 10 · the standard size', n: 10, count: 30, hue: 260 },
    { name: 'Medium', sub: '15 x 15 · real brain work', n: 15, count: 30, hue: 330 },
    { name: 'Large', sub: '20 x 20 · for the patient', n: 20, count: 24, hue: 20 }
  ];
  function nPicture(pi, li) {
    const P = N_PACKS[pi], n = P.n;
    if (n === 5) {
      const s = N_SPR[li % N_SPR.length], g = new Uint8Array(25), pal = [null], map = {};
      s[1].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; if (!map[ch]) { pal.push(s[2][ch]); map[ch] = pal.length - 1; } g[y * 5 + x] = map[ch]; }));
      return { n, g, pal, name: s[0] };
    }
    const off = pi * 7;
    const m = N_MOT[(li * 1 + off) % N_MOT.length];
    const pic = nRaw(n, m[1], rng(pi * 1000 + li * 31 + 7));
    pic.name = m[0];
    return pic;
  }
  const nCache = new Map();
  function nPuzzle(pi, li) {
    const key = pi * 100 + li;
    if (nCache.has(key)) return nCache.get(key);
    const pic = nPicture(pi, li), n = pic.n, r = rng(key * 977 + 13);
    const mask = new Uint8Array(n * n), colr = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) { mask[i] = pic.g[i] ? 1 : 0; colr[i] = pic.g[i]; }
    let cl = nAllClues(mask, n), sol = nSolve(cl, n), unk = sol ? nUnknown(sol) : 1e9, flips = 0;
    for (let it = 0; it < 600 && unk > 0; it++) {
      const cand = [];
      if (sol) for (let j = 0; j < n * n; j++) if (!sol[j]) cand.push(j);
      const i = cand.length ? cand[Math.floor(r() * cand.length)] : Math.floor(r() * n * n);
      const pm = mask[i], pc = colr[i];
      if (pm) { mask[i] = 0; colr[i] = 0; }
      else {
        const x = i % n, y = (i / n) | 0, cs = [];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < n && yy < n && colr[yy * n + xx]) cs.push(colr[yy * n + xx]);
        }
        if (!cs.length) continue;
        mask[i] = 1; colr[i] = cs[Math.floor(r() * cs.length)];
      }
      const c2 = nAllClues(mask, n), s2 = nSolve(c2, n), u2 = s2 ? nUnknown(s2) : 1e9;
      if (u2 < unk || (u2 === unk && r() < .5)) { cl = c2; sol = s2; unk = u2; flips++; }
      else { mask[i] = pm; colr[i] = pc; }
    }
    const res = { n, mask, colr, pal: pic.pal, name: pic.name, rows: cl.rows, cols: cl.cols, unique: unk === 0, flips, key };
    nCache.set(key, res);
    return res;
  }

  function nThumb(pic, colored) {
    const n = pic.n, c = document.createElement('canvas');
    c.width = n; c.height = n;
    const x = c.getContext('2d');
    for (let i = 0; i < n * n; i++) {
      const k = pic.colr ? pic.colr[i] : pic.g[i];
      if (!k) continue;
      x.fillStyle = colored ? pic.pal[k] : '#3d4580';
      x.fillRect(i % n, (i / n) | 0, 1, 1);
    }
    return c;
  }
  const NONO_CSS = hubCss('nonogram', '#5b6cf0', '#4656d8') + `
.gm-nonogram .pk-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:pixelated;padding:8px}
.gm-nonogram .g-canvas{background:#fbfaff;border-radius:16px}
`;
  Ameplay.register({
    id: 'nonogram',
    title: 'Nonogram',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' solved',
    width: 860,
    blurb: 'Read the clues, fill the grid and reveal a hidden pixel-art picture in colour.',
    help: 'Drag to fill · <kbd>X</kbd> or right-click to cross · <kbd>F</kbd>/<kbd>M</kbd> switch mode · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>H</kbd> hint · arrows + <kbd>Space</kbd> on keyboard',
    icon: ICON('<rect x="14" y="14" width="40" height="40" rx="4"/><path d="M14 27h40M14 40h40M27 14v40M40 14v40"/><rect x="28" y="28" width="11" height="11" fill="currentColor"/><rect x="15" y="41" width="12" height="12" fill="currentColor"/><path d="M4 22h6M4 34h6M22 4v6M34 4v6"/>'),
    tint: '#5b6cf0',
    css: NONO_CSS,
    mount(root, api) {
      const snd = makeSnd(api);
      const save = api.load() || {};
      save.done = save.done || {}; save.prog = save.prog || {};
      save.set = Object.assign({ mistakes: false, mode: 1 }, save.set || {});
      const persist = () => api.save(save);
      const keyOf = (p, l) => p * 100 + l;
      const solvedCount = () => Object.keys(save.done).length;
      const packSolved = pi => { let d = 0; for (let i = 0; i < N_PACKS[pi].count; i++) if (save.done[keyOf(pi, i)]) d++; return d; };
      const packs = N_PACKS.map(p => ({ name: p.name, sub: p.sub, n: p.count, hue: p.hue }));
      const nextOpen = () => { for (let p = 0; p < N_PACKS.length; p++) { if (p && packSolved(p - 1) < 6) break; for (let i = 0; i < N_PACKS[p].count; i++) if (!save.done[keyOf(p, i)]) return [p, i]; } return [0, 0]; };

      const hub = makeHub(api, root, {
        title: 'Nonogram', blurb: 'Number clues tell you which cells to fill. Solve a grid to reveal a pixel-art picture.',
        packs,
        packLock: pi => pi && packSolved(pi - 1) < 6 ? `Solve 6 in ${N_PACKS[pi - 1].name}` : '',
        packArt: pi => { const c = nThumb(nPicture(pi, 0), true); return `<img alt="" src="${c.toDataURL()}">`; },
        info: (pi, li) => { const d = save.done[keyOf(pi, li)]; return { done: !!d, stars: d ? d.s : 0, thumb: !!d, sub: save.prog[keyOf(pi, li)] ? 'in progress' : '', cur: save.last && save.last[0] === pi && save.last[1] === li }; },
        thumb: (pi, li) => { const c = nThumb(nPuzzle(pi, li), true); return c; },
        resume: () => { const [p, i] = save.last && !save.done[keyOf(save.last[0], save.last[1])] ? save.last : nextOpen(); return { label: `Continue · ${N_PACKS[p].name} #${i + 1}`, go: () => open(p, i) }; },
        open: (p, i) => open(p, i)
      });

      const scr = el('div', 'gscreen'); scr.hidden = true;
      scr.innerHTML = `<div class="top"><button type="button" class="g-btn ghost sm" data-a="levels">${I_GRID}Levels</button><div class="nm"><span class="ttl">Nonogram</span><small class="sub"></small></div><div class="g-hud">${stat('Time', '0:00', 'tm')}${stat('Done', '0%', 'pc')}${stat('Mistakes', '0', 'ms')}</div></div>`;
      const { canvas, ctx, w: W, h: H, toLocal } = api.canvas(760, 760, scr);
      const tools = el('div', 'tools', `<div class="seg"><button type="button" data-m="1" class="on">${I_SQ}Fill</button><button type="button" data-m="2">${I_X}Cross</button></div>
        <button type="button" class="g-btn ghost sm" data-a="undo">${I_UNDO}Undo</button><button type="button" class="g-btn ghost sm" data-a="redo">${I_REDO}Redo</button><button type="button" class="g-btn ghost sm" data-a="hint">${I_BULB}Hint</button><button type="button" class="g-btn ghost sm" data-a="clear">${I_RESET}Clear</button>
        <label class="tg"><input type="checkbox" data-a="mist"><i></i>Mistakes mode</label>`);
      scr.append(tools); root.append(scr);
      const $ = s => scr.querySelector(s);
      const tmV = $('.tm .v'), pcV = $('.pc .v'), msV = $('.ms'), msVv = $('.ms .v'), ttl = $('.ttl'), sub = $('.sub');
      const mistBox = $('[data-a="mist"]'), undoB = $('[data-a="undo"]'), redoB = $('[data-a="redo"]');
      mistBox.checked = !!save.set.mistakes;

      const fx = particles();
      let pi = 0, li = 0, n = 5, puz, cells, anim, hist = [], redo = [], time = 0, mist = 0, hints = 0, solved = false, winT = -1, shown = false;
      let mode = save.set.mode === 2 ? 2 : 1, cs = 40, ox = 0, oy = 0, rowW = 0, colH = 0, cur = null, hover = null, flash = new Map(), hintCell = null, hintT = 0;
      let rDone = [], cDone = [], rFull = [], cFull = [], stroke = null, drag = null, lineFlash = [], fillCount = 0, saveT = 0;

      function setMode(m) {
        mode = m; save.set.mode = m;
        scr.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', +b.dataset.m === m));
      }
      function layout() {
        const f = Math.max(...puz.rows.map(c => c.reduce((a, v) => a + String(v).length * .34 + .27, 0)), .5);
        const maxC = Math.max(...puz.cols.map(c => c.length), 1);
        const rowU = f + .35, colU = maxC * .62 + .35;
        cs = Math.floor(Math.min(120, (W - 22) / (n + rowU), (H - 22) / (n + colU)));
        rowW = rowU * cs; colH = colU * cs;
        ox = Math.round((W - (rowW + n * cs)) / 2 + rowW); oy = Math.round((H - (colH + n * cs)) / 2 + colH);
        scr.dataset.lay = [ox, oy, cs, n, W].join();
      }
      function lineDone(line, clue) {
        const k = clue.length, d = new Uint8Array(k);
        if (!k) return { d, full: line.every(v => v !== 1) };
        const runs = [];
        for (let i = 0; i < line.length;) { if (line[i] === 1) { let j = i; while (j < line.length && line[j] === 1) j++; runs.push(j - i); i = j; } else i++; }
        const full = runs.length === k && runs.every((v, i) => v === clue[i]);
        if (full) { d.fill(1); return { d, full: true }; }
        let j = 0, p = 0;
        while (j < k && p < line.length) {
          while (p < line.length && line[p] === 2) p++;
          if (p >= line.length || line[p] === 0) break;
          let e = p; while (e < line.length && line[e] === 1) e++;
          if (e - p === clue[j] && (e === line.length || line[e] === 2)) { d[j++] = 1; p = e; } else break;
        }
        j = k - 1; p = line.length - 1;
        while (j >= 0 && p >= 0) {
          while (p >= 0 && line[p] === 2) p--;
          if (p < 0 || line[p] === 0) break;
          let e = p; while (e >= 0 && line[e] === 1) e--;
          if (p - e === clue[j] && (e < 0 || line[e] === 2)) { d[j--] = 1; p = e; } else break;
        }
        return { d, full: false };
      }
      function updateDone(sound) {
        const row = new Uint8Array(n), col = new Uint8Array(n);
        let newly = 0;
        for (let y = 0; y < n; y++) {
          for (let x = 0; x < n; x++) row[x] = cells[y * n + x];
          const o = lineDone(row, puz.rows[y]);
          if (o.full && !rFull[y]) { newly++; lineFlash.push([0, y, 0]); }
          rFull[y] = o.full; rDone[y] = o.d;
        }
        for (let x = 0; x < n; x++) {
          for (let y = 0; y < n; y++) col[y] = cells[y * n + x];
          const o = lineDone(col, puz.cols[x]);
          if (o.full && !cFull[x]) { newly++; lineFlash.push([1, x, 0]); }
          cFull[x] = o.full; cDone[x] = o.d;
        }
        if (sound && newly) snd.arp([72, 76, 79].slice(0, 2 + Math.min(1, newly)), .05, 'sine', .07, .3);
        fillCount = 0;
        for (let i = 0; i < n * n; i++) if (cells[i] === 1) fillCount++;
      }
      function hud() {
        let need = 0; for (let i = 0; i < n * n; i++) if (puz.mask[i]) need++;
        let ok = 0; for (let i = 0; i < n * n; i++) if (puz.mask[i] && cells[i] === 1) ok++;
        pcV.textContent = Math.round(ok / need * 100) + '%';
        msVv.textContent = mist;
        msV.style.display = save.set.mistakes ? '' : 'none';
        undoB.disabled = !hist.length || solved; redoB.disabled = !redo.length || solved;
        api.score(solvedCount() || '—');
      }
      function open(p, i) {
        pi = p; li = i; puz = nPuzzle(p, i); n = puz.n;
        const pr = save.prog[keyOf(p, i)];
        cells = new Uint8Array(n * n); anim = new Float32Array(n * n).fill(9);
        time = 0; mist = 0; hints = 0;
        if (pr && pr.c && pr.c.length === n * n && !save.done[keyOf(p, i)]) { for (let k = 0; k < n * n; k++) cells[k] = +pr.c[k] || 0; time = pr.t || 0; mist = pr.m || 0; hints = pr.h || 0; }
        hist = []; redo = []; solved = false; winT = -1; shown = false; flash.clear(); lineFlash = []; fx.list.length = 0; hintCell = null; cur = null;
        rFull = new Array(n).fill(false); cFull = new Array(n).fill(false);
        layout(); updateDone(false);
        if (save.done[keyOf(p, i)]) { solved = true; winT = 99; for (let k = 0; k < n * n; k++) cells[k] = puz.mask[k] ? 1 : 0; }
        save.last = [p, i]; persist();
        ttl.textContent = save.done[keyOf(p, i)] ? puz.name : `${N_PACKS[p].name} #${i + 1}`;
        sub.textContent = `${n} x ${n}`;
        hub.hide(); scr.hidden = false; scr.style.animation = 'none'; void scr.offsetWidth; scr.style.animation = ''; reveal(scr);
        hud(); snd.resume();
      }
      function toHub() {
        saveProg(); scr.hidden = true; hub.show(pi);
      }
      function saveProg() {
        if (solved || !cells) return;
        const k = keyOf(pi, li);
        if (cells.some(v => v)) save.prog[k] = { c: Array.from(cells).join(''), t: Math.round(time), m: mist, h: hints }; else delete save.prog[k];
        persist();
      }
      function mistake(i) {
        mist++; flash.set(i, 0);
        snd.tone(150, .22, 'sawtooth', .07, 90); snd.tone(220, .15, 'square', .03, 120);
        hud();
      }
      function setCell(i, v) {
        const prev = cells[i];
        if (prev === v) return false;
        if (save.set.mistakes && v) {
          if (v === 1 && !puz.mask[i]) { mistake(i); if (prev === 2) return false; v = 2; }
          else if (v === 2 && puz.mask[i]) { mistake(i); return false; }
        }
        if (stroke) stroke.push([i, prev, v]);
        cells[i] = v; anim[i] = 0;
        return true;
      }
      function checkWin() {
        for (let i = 0; i < n * n; i++) if ((cells[i] === 1) !== !!puz.mask[i]) return;
        solved = true; winT = 0; shown = false;
        save.prog && delete save.prog[keyOf(pi, li)];
        const pen = mist + hints;
        const stars3 = save.set.mistakes ? (pen === 0 ? 3 : pen <= 2 ? 2 : 1) : (hints === 0 ? 3 : hints <= 2 ? 2 : 1);
        const k = keyOf(pi, li), old = save.done[k];
        save.done[k] = { s: Math.max(old ? old.s : 0, stars3), t: old ? Math.min(old.t, Math.round(time)) : Math.round(time) };
        persist();
        snd.fanfare();
        for (let t = 0; t < 14; t++) api.timeout(() => snd.tone(snd.NOTE(84 + (t * 5) % 12), .25, 'sine', .035, 0), 400 + t * 90);
        api.score(solvedCount()); api.submit(solvedCount());
        const cx = ox + n * cs / 2, cy = oy + n * cs / 2;
        for (let t = 0; t < 4; t++) api.timeout(() => fx.burst(cx + (Math.random() - .5) * n * cs * .7, cy + (Math.random() - .5) * n * cs * .5, 26, CONFETTI, 300, 1.4, 5, 380), 300 + t * 280);
        ttl.textContent = puz.name;
        hud();
        const stars_ = stars3;
        api.timeout(() => {
          if (!solved) return;
          shown = true;
          const nxt = li + 1 < N_PACKS[pi].count ? [pi, li + 1] : (pi + 1 < N_PACKS.length && packSolved(pi) >= 6 ? [pi + 1, 0] : null);
          api.overlay({
            kicker: `${N_PACKS[pi].name} #${li + 1}`, title: `${puz.name}! ${'★'.repeat(stars_)}${'☆'.repeat(3 - stars_)}`,
            text: `${n} x ${n} picture solved in ${clock(time)}.`,
            stats: [['Time', clock(time)], ['Mistakes', save.set.mistakes ? mist : '–'], ['Hints', hints]],
            button: nxt ? 'Next puzzle' : 'Levels', secondary: nxt ? 'Levels' : null,
            onAction: () => nxt ? open(nxt[0], nxt[1]) : toHub(),
            onSecondary: toHub
          });
        }, 3300);
      }
      function endStroke() {
        if (!stroke) return;
        if (stroke.length) { hist.push(stroke); redo = []; if (hist.length > 400) hist.shift(); }
        stroke = null; drag = null;
        updateDone(true); hud(); checkWin(); saveProg();
      }
      function undo() {
        if (solved || !hist.length) return;
        const s = hist.pop();
        for (let k = s.length - 1; k >= 0; k--) { cells[s[k][0]] = s[k][1]; anim[s[k][0]] = 0; }
        redo.push(s); snd.tone(300, .08, 'triangle', .06, 220);
        updateDone(false); hud(); saveProg();
      }
      function redoIt() {
        if (solved || !redo.length) return;
        const s = redo.pop();
        for (const a of s) { cells[a[0]] = a[2]; anim[a[0]] = 0; }
        hist.push(s); snd.tone(300, .08, 'triangle', .06, 400);
        updateDone(false); hud(); saveProg();
      }
      function clearAll() {
        if (solved) return;
        if (!cells.some(v => v)) return;
        const s = []; for (let i = 0; i < n * n; i++) if (cells[i]) s.push([i, cells[i], 0]);
        for (const a of s) { cells[a[0]] = 0; anim[a[0]] = 0; }
        hist.push(s); redo = []; snd.noise(.25, .06, 1800, 300, 1); updateDone(false); hud(); saveProg();
      }
      function hint() {
        if (solved) return;
        const bad = [];
        for (let i = 0; i < n * n; i++) if (cells[i] && (cells[i] === 1) !== !!puz.mask[i]) bad.push(i);
        let target = null, nv = 0;
        if (bad.length) { target = bad[0]; nv = 0; }
        else {
          const known = new Uint8Array(n * n);
          for (let i = 0; i < n * n; i++) known[i] = cells[i] ? cells[i] : 0;
          const g = nSolve({ rows: puz.rows, cols: puz.cols }, n, known);
          const cand = [];
          if (g) for (let i = 0; i < n * n; i++) if (g[i] && g[i] !== cells[i]) cand.push(i);
          const fills = cand.filter(i => g[i] === 1);
          const pool = fills.length ? fills : cand;
          if (!pool.length) { for (let i = 0; i < n * n; i++) if (puz.mask[i] && cells[i] !== 1) pool.push(i); }
          target = pool[Math.floor(Math.random() * pool.length)]; nv = puz.mask[target] ? 1 : 2;
        }
        stroke = [];
        const keep = save.set.mistakes; save.set.mistakes = false;
        setCell(target, nv);
        save.set.mistakes = keep;
        hints++; hintCell = target; hintT = 0;
        snd.arp([79, 84], .07, 'sine', .07, .3);
        endStroke();
      }

      function cellAt(e) {
        const p = toLocal(e), x = Math.floor((p.x - ox) / cs), y = Math.floor((p.y - oy) / cs);
        return x >= 0 && y >= 0 && x < n && y < n ? [x, y] : null;
      }
      function paintAt(x, y) {
        if (!drag) return;
        if (drag.lock === 'r') y = drag.sy; else if (drag.lock === 'c') x = drag.sx;
        else if (x !== drag.sx || y !== drag.sy) { drag.lock = Math.abs(x - drag.sx) >= Math.abs(y - drag.sy) ? 'r' : 'c'; if (drag.lock === 'r') y = drag.sy; else x = drag.sx; }
        if (x === drag.lx && y === drag.ly) return;
        drag.lx = x; drag.ly = y;
        const i = y * n + x, c = cells[i];
        if (drag.val ? c === 0 : c === drag.erase) {
          if (setCell(i, drag.val)) {
            drag.k++;
            if (drag.val === 1) snd.tone(snd.NOTE(snd.pent(drag.k) + 12), .1, 'triangle', .07, 0);
            else if (drag.val === 2) snd.noise(.05, .05, 2600, 1800, 3);
            else snd.noise(.04, .04, 900, 500, 2);
          }
        }
      }
      function down(e) {
        if (solved || winT >= 0 || e.button === 1) return;
        snd.resume();
        const c = cellAt(e);
        if (!c) return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        const want = e.button === 2 || e.ctrlKey || e.metaKey ? (mode === 1 ? 2 : 1) : mode;
        const i = c[1] * n + c[0], val = cells[i] === want ? 0 : want;
        stroke = [];
        drag = { sx: c[0], sy: c[1], lx: c[0], ly: c[1], lock: '', val, erase: want, k: 0 };
        cur = { x: c[0], y: c[1] };
        if (setCell(i, val)) {
          drag.k++;
          if (val === 1) snd.tone(snd.NOTE(snd.pent(0) + 12), .1, 'triangle', .07, 0);
          else if (val === 2) snd.noise(.05, .05, 2600, 1800, 3);
          else snd.noise(.04, .04, 900, 500, 2);
        }
      }
      api.on(canvas, 'pointerdown', down);
      api.on(canvas, 'contextmenu', e => e.preventDefault());
      api.on(canvas, 'pointermove', e => {
        const c = cellAt(e);
        hover = c ? { x: c[0], y: c[1] } : null;
        if (drag && c) paintAt(c[0], c[1]);
      });
      api.on(canvas, 'pointerleave', () => { hover = null; });
      api.on(window, 'pointerup', () => { if (drag) endStroke(); });
      api.on(window, 'pointercancel', () => { if (drag) endStroke(); });

      press(api, scr, '[data-a],[data-m]', b => {
        api.sfx('tap');
        if (b.dataset.m) { setMode(+b.dataset.m); persist(); return; }
        const a = b.dataset.a;
        if (a === 'levels') toHub();
        else if (a === 'undo') undo();
        else if (a === 'redo') redoIt();
        else if (a === 'hint') hint();
        else if (a === 'clear') clearAll();
      });
      api.on(mistBox, 'change', () => { save.set.mistakes = mistBox.checked; persist(); hud(); });
      api.on(window, 'keydown', e => {
        if (scr.hidden || e.repeat && !/Arrow/.test(e.key)) return;
        if (e.target && e.target.tagName === 'INPUT') return;
        const k = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redoIt() : undo(); return; }
        if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redoIt(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey || solved) return;
        if (k === 'f') setMode(1);
        else if (k === 'm') setMode(mode === 1 ? 2 : 1);
        else if (k === 'u') undo();
        else if (k === 'y') redoIt();
        else if (k === 'h') hint();
        else if (k.startsWith('arrow')) {
          e.preventDefault();
          cur = cur || { x: 0, y: 0 };
          cur = { x: clamp(cur.x + (k === 'arrowright') - (k === 'arrowleft'), 0, n - 1), y: clamp(cur.y + (k === 'arrowdown') - (k === 'arrowup'), 0, n - 1) };
          if (e.shiftKey) { stroke = stroke || []; const i = cur.y * n + cur.x; if (!cells[i]) { setCell(i, mode); } }
        } else if (k === ' ' || k === 'enter' || k === 'x' || k === 'z') {
          e.preventDefault();
          cur = cur || { x: 0, y: 0 };
          const i = cur.y * n + cur.x, want = k === 'x' ? 2 : k === 'z' ? 1 : mode;
          stroke = [];
          setCell(i, cells[i] === want ? 0 : want);
          if (cells[i] === 1) snd.tone(snd.NOTE(snd.pent(2) + 12), .1, 'triangle', .07, 0); else snd.noise(.05, .05, 2600, 1800, 3);
          endStroke();
        }
      });
      api.on(window, 'keyup', e => { if (e.key === 'Shift' && stroke && !drag) endStroke(); });

      function draw(dt) {
        const t = time;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#fbfaff'; ctx.fillRect(0, 0, W, H);
        const wp = winT >= 0 ? winT : -1, lineA = wp < 0 ? 1 : Math.max(0, 1 - (wp - 1.0) / 1.0);
        const fsz = Math.max(8, cs * .52);
        ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
        if (lineA > 0) {
          ctx.globalAlpha = lineA;
          ctx.fillStyle = '#f0f1fc';
          rr(ctx, ox - rowW + 2, oy, rowW - 6, n * cs, 8); ctx.fill();
          rr(ctx, ox, oy - colH + 2, n * cs, colH - 6, 8); ctx.fill();
          if (hover && !drag) { ctx.fillStyle = '#dfe3fb'; ctx.fillRect(ox - rowW + 2, oy + hover.y * cs, rowW - 6, cs); ctx.fillRect(ox + hover.x * cs, oy - colH + 2, cs, colH - 6); }
          if (cur) { ctx.fillStyle = '#d3d9fb'; ctx.fillRect(ox - rowW + 2, oy + cur.y * cs, rowW - 6, cs); ctx.fillRect(ox + cur.x * cs, oy - colH + 2, cs, colH - 6); }
          ctx.font = `800 ${fsz}px "Segoe UI",system-ui,sans-serif`;
          for (let y = 0; y < n; y++) {
            const cl = puz.rows[y];
            let x = ox - cs * .28;
            for (let k = cl.length - 1; k >= 0; k--) {
              const s = String(cl[k]), w = s.length * fsz * .62;
              x -= w / 2; ctx.fillStyle = rDone[y] && rDone[y][k] ? '#b9bdd6' : '#2d3263';
              ctx.fillText(s, x, oy + (y + .54) * cs);
              x -= w / 2 + fsz * .5;
            }
            if (!cl.length) { ctx.fillStyle = '#b9bdd6'; ctx.fillText('0', ox - cs * .5, oy + (y + .54) * cs); }
          }
          for (let xx = 0; xx < n; xx++) {
            const cl = puz.cols[xx];
            let y = oy - cs * .22;
            for (let k = cl.length - 1; k >= 0; k--) {
              ctx.fillStyle = cDone[xx] && cDone[xx][k] ? '#b9bdd6' : '#2d3263';
              y -= fsz * .58;
              ctx.fillText(String(cl[k]), ox + (xx + .5) * cs, y);
              y -= fsz * .58;
            }
            if (!cl.length) { ctx.fillStyle = '#b9bdd6'; ctx.fillText('0', ox + (xx + .5) * cs, oy - cs * .5); }
          }
          ctx.globalAlpha = 1;
        }
        const cx = n / 2 - .5, cy = n / 2 - .5;
        for (let y = 0; y < n; y++) {
          for (let x = 0; x < n; x++) {
            const i = y * n + x, v = cells[i], px = ox + x * cs, py = oy + y * cs;
            let bg = wp >= 0 ? '#f1f3fc' : '#ffffff';
            if (lineA > 0 && ((hover && !drag && (hover.x === x || hover.y === y)) || (cur && (cur.x === x || cur.y === y)))) bg = '#eef0ff';
            ctx.fillStyle = bg; ctx.fillRect(px, py, cs, cs);
            if (v === 1) {
              const a = anim[i] = Math.min(9, anim[i] + dt);
              const s = a < .22 ? .55 + .45 * back(a / .22) : 1, pad = cs * (1 - s) / 2 + (wp >= 0 ? 0 : cs * .07);
              let col = '#3d4580';
              if (wp >= 0) {
                const dl = Math.hypot(x - cx, y - cy) * .07, q = ease((wp - 0.15 - dl) / .55);
                col = mix('#3d4580', puz.pal[puz.colr[i]] || '#3d4580', q);
                if (q > 0 && q < 1) { const b = Math.sin(q * Math.PI) * cs * .08; ctx.fillStyle = col; ctx.fillRect(px - b, py - b, cs + b * 2, cs + b * 2); continue; }
                ctx.fillStyle = col; ctx.fillRect(px, py, cs, cs);
                continue;
              }
              rr(ctx, px + pad, py + pad, cs - pad * 2, cs - pad * 2, cs * .16);
              ctx.fillStyle = col; ctx.fill();
              ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, px + pad + cs * .06, py + pad + cs * .06, (cs - pad * 2) * .6, (cs - pad * 2) * .22, cs * .08); ctx.fill();
            } else if (v === 2) {
              const a = anim[i] = Math.min(9, anim[i] + dt), s = Math.min(1, a / .14);
              const m = cs * .3;
              ctx.strokeStyle = wp >= 0 ? `rgba(170,176,210,${Math.max(0, 1 - wp * 2)})` : '#9ca3cf'; ctx.lineWidth = Math.max(1.5, cs * .075); ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(px + m, py + m); ctx.lineTo(px + m + (cs - 2 * m) * s, py + m + (cs - 2 * m) * s);
              ctx.moveTo(px + cs - m, py + m); ctx.lineTo(px + cs - m - (cs - 2 * m) * s, py + m + (cs - 2 * m) * s); ctx.stroke();
            } else anim[i] = Math.min(9, anim[i] + dt);
            if (flash.has(i)) {
              const f = flash.get(i) + dt;
              if (f > .6) flash.delete(i); else { flash.set(i, f); ctx.fillStyle = `rgba(239,79,79,${.55 * (1 - f / .6)})`; ctx.fillRect(px, py, cs, cs); }
            }
          }
        }
        if (hintCell != null && (hintT += dt) < 1.6) {
          const x = hintCell % n, y = (hintCell / n) | 0, a = Math.sin(hintT * 9) * .5 + .5;
          ctx.strokeStyle = `rgba(245,166,35,${.35 + a * .6})`; ctx.lineWidth = 3; ctx.strokeRect(ox + x * cs + 1.5, oy + y * cs + 1.5, cs - 3, cs - 3);
        }
        for (let k = lineFlash.length - 1; k >= 0; k--) {
          const f = lineFlash[k]; f[2] += dt;
          if (f[2] > .6) { lineFlash.splice(k, 1); continue; }
          const al = .35 * (1 - f[2] / .6);
          ctx.fillStyle = `rgba(90,200,150,${al})`;
          if (f[0] === 0) ctx.fillRect(ox, oy + f[1] * cs, n * cs, cs); else ctx.fillRect(ox + f[1] * cs, oy, cs, n * cs);
        }
        if (lineA > 0) {
          ctx.globalAlpha = lineA;
          for (let k = 0; k <= n; k++) {
            const strong = k % 5 === 0;
            ctx.strokeStyle = strong ? '#8b92c4' : '#d5d9ee'; ctx.lineWidth = strong ? 2 : 1;
            ctx.beginPath(); ctx.moveTo(ox + k * cs, oy); ctx.lineTo(ox + k * cs, oy + n * cs); ctx.moveTo(ox, oy + k * cs); ctx.lineTo(ox + n * cs, oy + k * cs); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
        fx.step(dt); fx.draw(ctx);
      }
      api.loop(dt => {
        if (scr.hidden) return;
        if (!solved && cells && cells.some(v => v)) { time += dt; tmV.textContent = clock(time); saveT += dt; if (saveT > 8) { saveT = 0; saveProg(); } }
        else if (!solved) tmV.textContent = clock(time);
        if (winT >= 0 && winT < 90) winT += dt;
        draw(dt);
      });
      api.on(window, 'pagehide', saveProg);
      return { destroy() { saveProg(); } };
    }
  });
})();
