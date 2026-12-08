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
  const STAR_P = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
  const stars = n => [0, 1, 2].map(i => `<svg class="${i < n ? 'on' : ''}" viewBox="0 0 24 24"><path d="${STAR_P}"/></svg>`).join('');

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stat = (k, v, cls = '') => `<div class="g-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;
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

  const F_DATA = {
    5: [
      '0kRRR,00RR,09DL,04LDLDL,0oULLLLUUR',
      '0kRR,0oLUU,01DD,0jUUULL,08LDDLLUUU',
      '0jLLL,00RDD,0cUR,02RRDDL,0oLLLLUUU',
      '06RRR,0nRUUL,0mLU,0iLULLDD,05URRRR',
      '08LL,0jDL,0mLU,0bRD,0kUUUURRRRDDLD',
      '0kUR,0aRU,05URRDD,03DDDLDL,04DDDDL',
      '09LLL,0fDR,0gRDR,0oUL,04LLLLDDRRRR',
      '03RD,0oUULL,0kRRR,0fUUURR,08LLDDRR',
      '04DL,03LL,0bLDDR,00DRRDRD,0eDDLLUL',
      '0kUU,04DD,0nLLUU,06RDD,05URRRDDDRD',
      '04LL,00RD,0hRU,0gURURRDDD,0nLLLUUU',
      '04DD,0oUL,0gUUR,03DDLDDR,0lLUUUURR',
      '00DDD,0kRU,07RD,0cDR,0bUURRRDDDDLL',
      '0oUU,04DLLL,0hLU,0kUUUURRR,0cRDDLL',
      '0kUUU,00RR,0iUL,03DLLDDR,04DDDDLLL',
      '0nUU,0gRU,0oUUUUL,08LULLD,06DLDDRR',
      '04DDD,0oLU,0mULU,0lLUUURR,0cRUULLL',
      '04LL,0gULU,06UL,0oUUULLDD,0dDDLLLU',
      '04DDD,0mLL,07LU,0oLULLL,02RDDLLLUU',
      '0gUU,07RD,0cDR,09ULLLLDDDD,0eDDLLL',
      '0kURU,0lRRU,0hUR,06RRRDDD,04LLLLDD',
      '09LLL,0gUR,0hRDR,0jUL,04LLLLDDDDRR',
      '01DDD,0mUU,0jUUUL,00DDDDR,0oLUUULU',
      '04DD,0jDL,0gUUL,0iUUULLL,0aDDRRUUU',
      '0kUU,05UR,06DD,0hRUU,0lRRRUUUULLDD',
      '00RR,04LD,09DLL,0jLLLUUR,0oLLLLUUU',
      '02RRDD,00RDR,0lRR,08DLLLU,0kURRRRD',
      '0oUU,09UL,06DD,0dLD,0iDLLLUUUURRDR',
      '0kRR,0oLUL,0dULL,0fRUR,0aUURRRRDDD',
      '0cDDLL,01LDD,0bDL,0jUUULL,06RRDDDR',
      '0nLU,0cLD,00DDDDR,0oULUULL,0eUULLL',
      '0fUUU,0gRR,0bUR,0cRUULL,0kRRRRUUUU',
      '00RRR,0iDL,0hLD,0oUULLL,0kUUURRRRU',
      '0kUUU,00RD,0nUUU,0hDL,0gURUURRDDDD',
      '0oLLL,0hURU,0iRU,09ULLLLDD,0kURUUR',
      '0kUU,04DD,0jLUUULL,0oLLLUU,00DRRDD',
      '04LL,01LDD,0kURR,0cRD,0lRRRUUULLLD',
      '09LDD,0kRUU,0fUU,00RD,0eDDLLUUUURR',
      '0oLU,0jUU,07ULLD,0mLLUURU,0gRURUUR',
      '04LLL,0oLL,0fURRRR,09LLLLU,0kRURRR',
      '04DD,0oLLUU,0lLU,0gUURRDDR,03LLLDD',
      '00RR,08LLL,0aDRR,0kRRRUULL,0oUUUUL',
      '0gRDR,0cRR,0iRD,04LLLLD,09LLLDLDDR',
      '0kRR,04DL,01DD,03LDDRRDDL,00DDDRRR',
      '0oLLL,0hRU,0aUR,0kURURUR,00RRRRDDD',
      '04LL,0kUUU,09LD,0iLUULUL,0bDDRRRUU',
      '0hUU,0lLUU,05RDD,00RRRDDD,04DDDDLL',
      '0fRR,0iUL,04DLLL,0eDDLLLL,0bLUURRR',
      '0kRR,0nRU,0fURR,08LLL,00RRRRDDLDLL',
      '0kRRR,0oULL,0aUU,01DRR,02RRDDLLLDL',
      '0kRU,06DRR,0iLD,0nRUUULL,04LLLLDDD',
      '0iUU,03LL,00DRRD,0bDR,0aDDRRRRUUUU',
      '04LL,05DDD,09LD,00RDRDDRRU,0bDDRRR',
      '0kURU,06RD,0nRUU,0aUURRRR,09LDDLDL',
      '0kRRR,0eUU,00DRR,01RRDDLL,0oULLLLU',
      '0oLL,0cLD,0jUUULL,00DDDDR,01DRRDDL',
      '04DDD,0kRR,07DL,00RRRDDDDR,0hLLUUR',
      '0oUU,0kRRR,0aRR,05URRRRD,06RRDDLLL',
      '04LL,0dDDLL,0kUR,0hULLUU,0oUUULLLU',
      '04LD,0cRD,0lUUURU,01LDDDD,09DDDLLU'
    ],
    6: [
      '0sLLL,0fLDL,0dURRRDDL,0vRRRRUU,0hUULLLLLDDDDD',
      '00DDD,09DDR,0sLLUUU,0vRRRRUUULU,0bULLLLDDDDLD',
      '0lUULLDL,05DDLDDLLLD,0wRRRUU,0uUURRU,0aULLLLD',
      '05DD,0sLU,0jUURURRDDDRDDLLL,01LDDDDD,09DLDDLD',
      '0pUUU,0aDL,0qDLLUUUUURR,03RRDDDDDLLU,09LDDRRD',
      '0uUU,0mUU,04RDDDDDLLLLUU,0qUULLUURRR,07RRDDDR',
      '0lDL,0kLD,0aDLLLU,0mDDLLLLUUUUURR,0zUUUUULLDL',
      '0gLD,0oRRUUL,05LLLLLDDDR,0mDLDLLL,0yRUUUULLLL',
      '0zLL,04DDD,0lLUU,0fUULLDDDD,00DDDDDRRURRRUUUU',
      '0cRRR,0vUR,0rULLLDD,0zUUUUULLLLL,06RRRRDDDDLL',
      '0sUUU,0qLUUU,01LD,0fUURRDDDDDL,02DDDRDDLLLUUU',
      '0uUUU,0gUL,0fDRRUUULL,0zLLLLUUUULU,0tLLLUUUUL',
      '0sRU,0hULLD,06DDDDRRRRR,00RDDDDRRURU,05LLLDDD',
      '0uRU,0aDDD,0rUUL,09LLDDRD,0wRRRUUUUULLLLLDDDD',
      '0gDD,0rUL,07RRRUR,0fLLDDR,03LLLDDDDDRRRRRUUUU',
      '0zUUU,09LDDL,06URRRR,0mDDLLLL,05DLDLDDLLLUURU',
      '0bLLL,0pUR,0hLDD,00DDDDDRRU,0nDDLLUUULLUURRRR',
      '0tUULU,0mLUU,07RDD,0zLULLLUU,0xLLLUUUUURRRRRD',
      '08RR,0oURR,0uRURRU,0wRRUUULLLU,0cUURRRRRDDDDD',
      '0gUU,0pUU,07RD,05DDDLDLLU,0lUUULLLDDDDDRRRRRU',
      '0vRRU,07DDD,0qURU,0eURRDDDD,0zUUUUULLLLLDDDDD',
      '0eRRD,0nDLL,0lLDDRRR,0aLLLDDD,0hUULLLLLDDDDDR',
      '0zLL,0mUU,08DLDD,00DDDDDRRUURUU,07URRRRDDDDLL',
      '0dDRR,0fRDDLLL,0aLULLL,0oUUURRD,0uRRRRRUUUUUL',
      '07DDDRR,05DDD,03DD,04DDDDRD,0lLUUULLDDDDDRRRR',
      '06RR,05LD,0bDL,0jDDR,0uUUURRDDRDRRUU,00RRRDDDRD',
      '0yLL,0qLD,0zULLULLLDD,0nUUULLL,06DRRRRD,0aLLLUL',
      '05DDD,0uRR,06RR,04DDDDRD,0eLLDDRRRDR,00RRRDDDLL',
      '05DD,0zLUL,07DDD,0qURU,0eUR,0xLLLUUUUURRRRDDDRD',
      '0uRRR,0zLU,0tUL,0dUURRRR,00DDDDRRRUURRU,0jRUURR',
      '0uRRU,0xRR,0jURR,0mUULLLU,0kRDRRUUUULLL,0pLUUUU',
      '00RR,0rLL,0jRRU,0zUUUUL,05LLDLDL,07LDDDDRRRRUUU',
      '0uUUR,0zLLL,0fDR,07RRRRU,0kULLUURRRR,0gRDDLLLLD',
      '04DD,0qRR,07LU,0mLUUULL,0uUUURRU,05DDDDDLLLLUUR',
      '00RRDR,0zLL,06RDRRRU,03RRDDDL,0tLLULLD,0cDDDRRU',
      '0uUU,09DLD,0qRU,0sUURUU,0nDDLLLLUUULUUR,0aULLDL',
      '05DD,0qULL,03DLL,0uUR,02LLDDRRRDDR,04DDDRDDLLLL',
      '0gLDD,0pUUR,02RRR,0zUUUULLLLU,0vLUUUUU,0mDDLLUU',
      '01DR,0eRU,0sLULLU,0hUULLL,0vLUUUUU,0aDDRDDLLLUL',
      '0zLL,0gUU,0oDRRUUUU,0mLUUULLDD,05DDDDLL,00DDDRD',
      '0zLL,0jUUR,0sRU,05DLLDLD,0uRRURURUR,04LLLLDDDDR',
      '0uRR,0sUUU,02LL,0fDLL,06RRRURRDD,0eLLDDRRRDRRUU',
      '0bLL,07DDL,0kRR,0cUURRRRR,0oRRRRRUULLLU,0zLLLLL',
      '0sLU,06RD,0oDR,0hUULLLLL,0cDRRUR,0pRDRRRUULUULL',
      '0uUU,0cRD,0eRD,0kDLD,00RRRRRDDDDDLLL,06RRRRDDDL',
      '0iRRR,0cRU,0gUL,08DR,0uRRRRRU,06URRRRRDDDLDLLLL',
      '04DD,0pRU,0jURU,0mLUUULLD,0yRUUUUU,00DDDDDRRRUR',
      '0uUU,04RD,0mLU,01DRDDDRRRD,0yLLLUUULUU,02RDRDRD',
      '05DD,0sLUU,00DD,0dUURRRDDDRD,0pRUUUR,0jLDDRRRRR',
      '0uRRR,0mLUL,0cRDR,0yULLLLU,0zUUUUULLLL,0gULLLLU',
      '0zLLUL,09LD,0fDL,0wLUUUU,0mUUULLLLDDDDD,0sRUUUU',
      '0sLLLL,0aDL,09LLD,0lRRUUU,0eDLLUUURRRR,0uRRRRRU',
      '0vUUU,07RD,0gDR,0zULL,0hUULLLLLDDDDD,0aLDDLDDRR',
      '05DDD,0yLU,0gUULLD,0zULULUU,0oDRRUUULU,0pULUUUR',
      '0xRUUU,0oRU,0kUL,0iUUURRRRR,0uRRURUU,0zUUUULLLL',
      '0mUU,0pRU,0eLD,0yULUUULLLU,01RRRRDDDDD,0cDDDRRR',
      '05LL,0uUUU,0qURRU,01RDD,0rRRUUULLD,0zLLLLUUUULU',
      '06RD,0zLL,0bLD,0fDR,05LLLLL,09LDDLD,0hDDLLLDLLUUU',
      '0bLL,00RD,06DR,0wLU,0sRUUL,05LLLDDRDR,0zLLULULLDD',
      '05LLL,0uUU,0jDD,0rRD,0gLLLLUU,0zUULLLDDR,0hULLLLU'
    ],
    7: [
      '1cLUU,0wDL,0zUUURURRRR,16RUUURURR,1aLLUURURRU,07URRRRRRDDDDD',
      '0qLLLD,13LLD,0jLLLLDDDD,1cUUUUULLLLLLDDDDD,06LLLLLL,0vRRDDLL',
      '0pLDLLL,0lRR,14LLLLLD,0yDDLLLLL,0rUULLLLL,06LLLLLLDDRRRRRDDL',
      '08DRD,09RRDDD,0hDD,0uDRRRUUUU,1cLLLLLUUU,15UUUUULLLLLLDDDDDD',
      '16URR,0xUUULL,09DRR,07DDDRRRD,14LUULLLUU,00RRRRRRDDDDDDLLLLL',
      '16RRR,1cLL,09RDR,0xLLLLULUUU,0bRDDLLLULUU,02RRRRDDDDDLLLLLLU',
      '0dLL,09RD,0sDDRRRRRR,06LLLLLDDRDRRURR,0rLDLLLLULUUU,10RRRRRU',
      '16RR,0tUU,13UUUULUL,1cUUUUUULL,00DDDDDRRUU,0cDDDDDLLUUUULULU',
      '0zRR,02LDDDR,0bDLL,0wUL,00DDDDRRRDRRUUUUULLDL,16RRRRRRUUUUUU',
      '06LLLLL,0zRUURRR,0uRR,0sUURRRRR,16RRRRRRUU,11RRRUURUULLLLLLU',
      '0cLL,0pLL,0uLUU,16RRRRRR,0lUUURRRRRRDDDDDLL,0sDRRRURRUULLLUL',
      '11RURUU,13RD,0fDDDDRRR,00RRRRRRDDD,16UUUUURRDDD,1cUULUUULLDD',
      '0wUURU,0fUURR,16RUUURUR,0uDDRRRRUU,0zUUUUU,09RRURRDDDLDDLLUU',
      '05RD,17URRR,0hRDRRDDD,0kLULLLDDR,08DDDRRRRDDLLL,04LLLLDDDDDD',
      '12LU,0tURUU,10LUUUUU,0cDDDDD,0fUURRDDDD,16RRRRUUUUUURRDDDDDD',
      '07RRR,0jDLL,0xDLLL,0eRRRRUR,16UUURRDRR,0tDDRRRRRUUUUUULLLLLL',
      '0uRR,0cDLLLULL,00RRRDR,04RRDDDDDLLLLLULUUR,0zDRRRRRR,0mRRRRD',
      '0dUL,0mUURR,0jDDDLLLLL,0cLULLLLDDDDRRRU,16RRRRRRUUUU,0wUULLD',
      '00DDD,1cULLLUU,0yLL,1bLLLLLUU,0uUURRDRRUUULLLLL,0jULLLLDDDDR',
      '15DLLLU,0pDL,10RUUR,06LLLLLLDDDDDDRR,0tUURRRRDDDL,08RRRRRDDD',
      '0oRU,0kLD,16RRRRRR,0dLLLLLDDD,0hLDDRRRRU,06LLLLLLDDDDDRRRRRR',
      '1cUUUU,0jLD,08RDDD,0vUUURRR,06LLLLLLDDDDDDRRRRRU,0qDLDLLLUUU',
      '00RRRR,0dDLL,13LL,15LULLLU,16UUUUURRRRRUR,1cLLLLLUUUURRDRRRD',
      '19RRU,10UUUUU,0uUURR,03RRRDDDDDD,0vURRUULLLU,0xLDLLDLLUUUUUU',
      '14ULLLU,08DRR,0iUL,0oRRUUULLLD,0sDDRRR,06DDDDDDLLULLLUULUUUR',
      '0rUUU,07DD,10RRRR,0gRD,0fURRRDDDLLU,0mDLDDRRRRRRUULUUUULLLLL',
      '1cLLLLL,15LLLL,0eRR,0bRD,16URURRRRR,0iLULLLU,0sURRRRRRUUULLLLL',
      '1cUU,0mUUU,0xURUUU,05DDLDDDRD,0zDRRRR,03LDDDDLLUUUU,04DLDDDDLL',
      '0wDLLL,06LL,0jLULU,0hLD,0mUURU,01LDDDDRRRURRDD,0cRDDDDDLLLLLLU',
      '06DL,16RUU,13LULUL,0zUUURRRDRRRDDD,07RRRRDRR,00RRRRR,0wRDDLLLU',
      '10RRRRR,0gDL,00RRRRRR,0bRRDDDLLUL,0fLDDRRR,0zDRRRRRR,07RRRDRRD',
      '10UU,01RRRRR,0bRRD,0rLULLUL,00DRDRDDD,14LLUUR,0wRRDDLLLLLLUUUU',
      '1cLLLL,0zUR,0xLULUL,0qULU,0vLULLUUURR,0fURRURRD,06DDDDDLLLLLDL',
      '05DD,0wLLL,10LUUR,0oLU,0eRURRD,07URRRRDDDRDDLLLDLL,06DDDDDDLLL',
      '1cLL,0pLD,11UULLD,0zRU,06LLLLLL,0wRUULLLLL,07RRRRRRDDDDLLLDLLL',
      '0cLLL,0eDDDD,0pLLLD,13LDL,17URURRRDDL,1cUUULULLLLUL,00RRRRRRDD',
      '0cLLLL,16UURU,18RU,0yLD,0fRDRRRR,0lUUURRRRRRDDLLL,15DLLUULLDLD',
      '06LLLLL,00DRRR,0jDRD,0mDDR,1bLULULU,19LLLUUUURRRRURRD,1cULULUL',
      '00RRRR,16UU,0rDDLLL,0pLL,0fRRRRRU,1cLLLLLUUULUURRRRRUR,0qDLLLD',
      '0rUUU,14LUUUU,04LDDDD,02DL,05DDDDRDDLLLULL,0mLDDDRR,0tRUULLUUR',
      '0uUU,0qLU,1bULLLLUUULUU,09RDDDRR,0jULULLLD,05RDDDDDD,1aLLLLUUU',
      '06DLDDD,14LUU,05LDDLL,0vUL,03LLLDDDDDR,12LULUUURR,0kDDDDLLLLLL',
      '1cLL,0iRD,16RRRUUL,0tURRRDR,11LLUUUUURRD,0cLLDLLU,03RRRDDDDDLL',
      '06DDDD,1bLUU,05DLLL,0pLDDD,10UUR,04LLLLDDDDDDRRUU,08DRRRRDDDRD',
      '06DD,13LL,10URRR,0mRUR,0oRUULLLD,0xDDLLLL,1cUUULUUULLLLLDDDDDD',
      '14LLL,0sUR,09RR,0pDRRUUUU,0zRURRUUR,15DLLLLLL,0nULLUU,0qUUULLLLD',
      '16UUU,1cUU,06DL,11UU,0kDLDDD,08RRRDR,0pDDDLLLUUU,12UUULLLUURRRRR',
      '06DDDD,1cULUL,1bLULUL,19LU,17UUUUR,0bDDLL,0hULL,0qUUULLLLLDDDDDD',
      '06DD,05DDDRD,04DD,0pLU,03DLDDDRRRDR,08DDDDDRR,1cLLULL,02LLDDDDDD',
      '00DDDD,16URUU,17RUUUR,14LL,0vRRU,01DDRRRD,09URRRRD,0aRRDRDDDDLLL',
      '17UURUU,1bULUU,1aLLU,12UUUR,03RDRDDD,05RDDDDDD,0eUURRDR,08DDLDDD',
      '06DD,00DD,1cUUULU,05DL,11RUULUUURR,13UUULU,0xDDLLLLUUR,01DDDLDDD',
      '06DDDD,1cULULUUU,1bLU,08DRR,0nLD,0uDL,02LLDDDDDDRRRUUU,0qUUULLDL',
      '0zRRR,14LUL,0xUU,00RRRR,0aDLL,05DLDDLLDLL,0mLUURR,06DDDDDDLLLLLL',
      '1cLLLLL,16URR,0mUR,0nRU,0rLUU,00RRRRRRDD,0sRRRDRRR,0yLLUUULLLLDD',
      '0rDD,0aLL,0lDD,16RUUU,0pDDDLLU,04LLLLDDRRDDRD,0dDLDDDDR,06LDLDLD',
      '06LLLL,00RDRDR,0fDD,10RUR,0xLULL,0qULUL,12RRRUUUUL,1cLLLLLLUUUUU',
      '00DDD,0wLL,0fUURRR,09DR,0aRRU,06DDDDDDLLLL,17URRRRUUU,16UURURRRU',
      '00RRRR,06LDLL,13UU,07RRDD,0uLUUL,0lDDD,14UUULLDDDL,10DRRRRRUUUUU',
      '06LL,0dLLD,1cLL,0kLDD,11UUUULU,0rDDLLUULUUUL,00DDDDDD,0fDDDDRRUU'
    ],
    8: [
      '09DDDD,1bLLDDR,1iRD,0lLD,1kUUUUUUURRRRRRRDDDDLLLDDD,0jDDDDDL,1lURUUUUURRRRDDL',
      '0pUR,19UUL,0qRURRR,1mLLUUUUUUURRR,09RRRURRR,10LLLDDRRDRRRRUUU,0dRRDDLDDDLLULL',
      '1iULL,0oDDDDRRRRRRRUU,1eLUUUULUURR,0kLLDDDRDRR,13UUUULLLL,0eDDDLLLU,09RRRRDDL',
      '1kRRR,0eDDDD,15URUURRD,18URUUULLLLDD,05RRDDDDDDLLU,16DLLUUUUUURRRR,1rLLLULUUU',
      '0zRUUU,0bDD,18LLUUUUL,1rUUUUUUU,15UUULUURRRRRDDDD,19DLLLLLUUU,1kRRRRRRUUUUUUU',
      '1kRUUU,1rLLL,19LLLDD,1nURRRRUUULULLLL,0eLLLLLDDRDRR,0rRRDRD,1cUUUUUURRRRRRRDD',
      '1kRRRRR,07LL,1qRUU,0fLLLULLLLDDDDDDRRRR,1iLULLLLUUUURRD,0rRURRRDDLD,0iDDRRRUR',
      '1iULUU,0lLD,1hLUUL,1eLUURURU,16RDDLLLUUUUUUU,09URRRRRRDDDDDDDLLL,12UUULLLLDLD',
      '1cRR,1rLLLU,1aUUU,0rLUU,0cRRRDDDDDLL,00DDDDDRRURRUULU,07LLLLLLDDDD,1kRRRUURRUUU',
      '00RR,0cRRRDD,0hDRRRD,18LULL,0iULLDDDDRR,0mDDRDDDLLLLLLL,1cRRRRR,07LLLLDDRRDDDRD',
      '1kRRR,1hRUU,0iDR,15URRRUUL,0uLDDLLL,09RRRRDR,0eULLLLLLDDRD,07DDDDDDDLLLULLLLUUU',
      '1kUUUU,0gRDDD,0lDL,1lURR,00RRRRRRRDDDDD,0rDRRDDDRR,0kLLDDDRRDDLL,1jLUUUUULLLLLL',
      '00DDDD,02DRRRR,01DDDDDLDDRRR,16UUURRD,0rDDRRRUU,03RRRRDDLLDDL,1hRRUUU,1dRRRDRRR',
      '00DD,1eUU,0iDR,12DDLLLUURUUL,0hDLDDDD,0lULLLLU,18RUURUUULLLL,0xDDDRRRRRRUUUUUUU',
      '07LL,1kUUUUU,08RDRD,17RU,0mDD,13UUULLD,1iLLLLUURUUUL,00RRRRDDDRDDRRDDLLLLLLUUUU',
      '0dDDD,0sDLLU,0rUL,1iLDLLLLL,16LUUUURR,0kUURRDDDDDLLD,17DLLLUUUUUURRR,07DDDDDDDL',
      '07LLLL,0nLDDD,0kLLDD,0xUU,0vDDDLLUU,1lRRRRRR,0fLLLLLULL,1kURRRRUU,09LDDDDRRRUURRU',
      '06DD,0cLDDDD,0xUR,0aDL,07DDDDDD,00RRRRRDDDRDDDDR,0yDLLUUUUR,18DLLLL,0kDDRDDDLLLLL',
      '1kRRRRR,00DDDDR,0yUL,0jDRRR,0kRR,1cRRRRRRDR,14RRRRRRRD,0hRURRRRRDDDLLLL,09URRRRRR',
      '0tDDDD,0zUUUL,09DR,1eLUU,0gUURRRRRRR,1rUUUUUULLL,1oUULLUULLD,14DDRRRU,1qUUUUULLDD',
      '1rLLLL,15URUUU,07LLLD,0dRRDD,1aLLUU,16RUUURRRD,0pUUURRD,00DDDDDDR,0tDRRDDLLLLLDLL',
      '0eDD,03LLDD,1aULU,0dDLDDL,17LUUUU,15UULUUU,0rUURURRRDDDDDDLL,19LDLLLLUU,1rLLLLLLL',
      '1iUU,15RRU,18UUL,0nUL,0mLU,0gUURRRRRRR,0cDLLDDL,1dRRRRUUURRD,1bDDLLLLLLLUUUURUURR',
      '1rUUUUU,07LLL,0jDD,0yUU,0dDLDDDLLLL,1kRRRRRRUUU,0aLDDDL,1cRRRRRUUURUUR,0oUUURRRDR',
      '07DD,06DDLD,0uRD,0aRD,1fRDRRRUULULLL,1lLUUUUUUU,1nLULUUUUUURRR,0iDDDRRRDR,0rRUURU',
      '1rUUU,04RR,0hDD,0mLDDD,1eRU,1hLUULU,07DLLLLULLL,0sULLDDDLD,0nDLDDDDLLLLLLUUUUUURR',
      '07DLDDD,0xLUUU,0pUU,17LUUUUULL,1dRRDRRRUULUUU,1rUUUUU,0zUUUURRR,0dLDDDDDR,15LDDRR',
      '1kUUU,1rLLL,1eUR,0kLLUL,04RRRDD,0lULLULLLDDR,1aULULLLD,0oRDDDDRRUR,0eDDRDDDLLULUL',
      '07LLL,0fLLLD,0lRR,0aLD,0yDR,11RRD,1rLLULLLLUUURU,0zRDRRDR,0vLLLLUUULLLDDDDDDDRRRR',
      '1rUUU,0eDL,0dLLDLL,0kDRD,10LL,0wDDRRRR,0xDRRRRDDLLLLL,0rLLLUURR,1qUUUURUUULLLLLLL',
      '08RRDDL,14DDRR,0yRD,1gUU,0kRUR,0mDDD,16LULUUR,1rLLLLULL,0cLDDRR,11DDRRUUUUUULLLLLLL',
      '00RRDD,1kUUUUU,08RDDDD,1mRUUU,1rLLL,0nLL,18UR,19RU,0fLLLDDRRRDDDLLL,07LLLLDDDLDDDLD',
      '09RR,07DD,06DDL,04RD,12DL,11LDL,0xUR,1iLLLLLLUUU,03LLLDDRRRRU,1kRRRRRRRUUUULLLLDLDL',
      '1rUU,1qUUL,1cRRRR,16RRURU,0uULLD,0hDR,1kRRRRRU,09RDRDDLLDL,0bRRRRDDDL,07LLLLLLLDDDD',
      '1kUUU,16DRRR,1iULLLU,09DR,0aRU,10URU,05DRD,0pLUUURR,04DDLDLDLDDDRRRRRRUUULL,06RDDDL'
    ],
    9: [
      '08DDDDDD,0fDDDDDD,0jDDDRRU,12URU,0kULLDDDD,27LLLLLLLUURRRRUUUUUL,00RRRRRDDDDDDDLLLL,28ULUUUUUUUL',
      '0zUUULL,0pDLDDRD,1oLLLL,13LU,0uUL,11UUURRRDDD,0gLDLDDDLLLLDDRRRRRR,17RDDDDLLLLLLLLUUUUUUUURRRRRD',
      '0aRRRRRR,0zLDLLLL,0xLLL,20RRRRRRRR,0sRDDRRRRRRU,11DDRRRRRRR,00DDDDDDDRRRRRRRR,01RRRRRRRDDLLLLLLL',
      '0kLDD,0tDRR,17UUULLLULLLL,1hUUUUULLL,27LLLLLLLUUUUUUURRRDR,0uRRDDLLLLDDRRRR,0nRDDDRDR,1kRRRRDRRD',
      '00DDDD,06DRDDLLD,0dDLDDD,1eLUU,1jDRRRRRRUUU,16DDLLLLUUUUUR,28UUUUUUUUL,27LLLLLLLUUURUUUUURRRRDDR',
      '0pLLLLL,1oLLL,15LL,1aUUUURRRRRR,03LLLDDDDDDDD,1cRRRUULLL,04RRRRDDDDDDDDLLLLLLLUU,0yDDDDLLLLLUUUU',
      '00RDRR,09DRR,10RRR,1mDLL,1lLLDL,15DDDRRUUUUUU,0rRRRURURRDDDDD,02RRRRRRDDDDDDDDLLLLLLLL,1iURRRRUURU',
      '28LL,1lLLLD,0wDL,0vLDLL,22RRRURURUUUU,1nURUUULLLLLL,1yRUUUUUULLLLLLLL,00RRRRRRRR,20RURRRUULLLLUURR',
      '1fLLLL,0pDL,0oLDL,0mLD,1qDLLLLLLLUUU,0aDDLDDDDDRRRRRRRR,0iUURRRRRR,1kRRRRRURUUUU,08LDLLLLLDDDRRRRR',
      '08DLLLLL,0aRDRR,0jDRRRRU,18UULLD,1kRRURR,1nRR,0yDLLLLLL,1gRDDLLLLLLLUURR,28LLLLLLLLUUUUUUUURRRRRRR',
      '0pDL,17LLUL,1aDRDRDR,22LU,0rUUURRRR,28LLLUL,0gLDLLLDDRDRRRDR,20UUUURUUURRRRURRRDDDDD,0kDDDRDRRRDRR',
      '1rRRRRR,0hLLLLD,0xDDDLL,15DL,1aRUUR,11UUU,20RRRRRRURUUUU,0kRUURRRRR,27RUUUUUULLLDLDLDDLLLUUUUUURRD',
      '00RRRRRR,09RRR,0iRRRDD,1kURRUR,1lRR,1oUL,08LDLLLDDRRD,0hDDDDDDDLLLLLLLLUUUUUR,0tDLDDDRRRRRRUUUUULL',
      '0aRRRRR,1rRRRRRR,0yLLLLLL,1jUUR,1lRUR,1iUUUUUURRRRRRRRDDDDLDDD,1nRUULLLDLD,0jRRRRRRU,1hDDDLLLLLLLL',
      '20RRRRRR,0gDDDDD,1jRRR,1aRRRRD,0nLD,0wDLLLL,28LULLLLLLLUUUUURR,1zUUUUUUULLL,0sRRUULLL,00RRRRDRRDDDDD',
      '01DDDDDD,1vUU,14RD,1fDLD,0oURRD,0mDLDDDD,0bURRRRRR,00DDDDDDDD,0pDRDDDDDLLLLLL,21URUUUUURURRDDRDRDDDL',
      '20UUUUUU,0bRRR,1xLUUULL,1lLD,0nRUULLLLLL,1oURUUUUU,1uRUULLUUR,1pDDLLLLLLUUUUU,09RDRRRDRRD,08DDDDDDDD',
      '20URUUUU,0vRD,14DR,0uDDDRRRUUU,06LLLLLL,1hUUUUU,28UULUUUULLLL,21RRRRRRU,1xLLLLUUUUUL,1iUUUUURRRRRRRU',
      '09RR,08LLL,1xUUUUL,13ULLLD,1sLUUR,1tUL,11RDRDDRRUUU,0iRRRUULLL,1yUUUUULLLDDDD,20RRRRRRRRUUUUUUULLLLU',
      '00RRRRR,09RRRR,20RRRR,0gDL,16DDD,0iRDDDD,0uDDRD,1lDR,1yUUUULLUURUR,0rDDDDRRUUUUURRDDRDDDDRRRUUUUUUUU',
      '25LUUU,14LLDLD,1cDLDL,11LU,0sUL,1uDLLLUUU,1yULUUUULLL,0fLLLLLL,0kDRRRDDDDRDRRUUUUUUUU,00RRRRRRRDDDDD',
      '00DDDDDD,20URUUUU,1vRRU,0zLLLL,0eRRR,26RUUULLDL,08LLLLDDRRRR,25LLUUUUUUUL,28UUUULLLLD,03LLDDRDDDDDDL',
      '00DDDD,1zLL,01DRD,02RRDD,0cDDLD,1lRURURUUUL,1kURURURU,0gDDDDLDLDLLLLU,28LLLLLLLLUUURUUU,1pRUUUUUULLL',
      '0hLLL,20RRRRRR,1kLLUUUR,1vRURU,1xRDR,14LDLL,1hUULLLLLUULL,08LLLLDDRRRR,11RUULLUURRR,1zULUULLDLDLDLLL',
      '08DDDDDD,28ULUUU,25LLLLU,1dULU,0vUL,0cRRU,06DDLDDDDDLLLULUUUUUU,27LUUUUURUUU,04LLDDDDDRDR,00DDDDDDDD',
      '00DDDDDD,20URU,21RUURUR,24RU,0uURRR,0vRR,23URURUULLLUUURRRR,26RRUULU,0gDDDLDDDR,1bLUUUUURRRRRRRDDDDD',
      '08LLLL,0rDRR,0yDRD,20UUURR,21UUR,1yLULUUL,1lDLD,23RRU,1vUULUULLULUURRRDRRRRR,0zULLLLLLUL,0vRRDDRDRDDLL',
      '00RRRRRR,28LL,1zLLLDL,1hLLLL,08LDLLLL,0hDLLLL,0zDLLL,0jDRDDDDL,11DD,0yLLLDLDDRRRRR,1vLDLLLUUUUUUURRDRD',
      '07DDDDD,1pLUUU,1yLDLLUL,1wUUULULL,06DLLDLL,0wUR,1dDLLDL,1jURRU,12LUUURR,08DDDDDDDDL,05LLLLLDDDDDDDDRRR',
      '28UUU,20UU,00DD,0bDDLLDDR,11RDDLDD,0yUULLL,0cDRRRDD,1nLLU,1dUL,1uRRRUULUULL,1tDRRRRRUUUURUUUULLLLLLLDD'
    ],
    10: [
      '0bDRD,0eDDDD,1hDRRRU,1jURURU,1fUULUUURRRRRD,0zURURRDDDDDDDLLLLL,06RRRDDDDDDDDDLLLLLLLLLUUUUU,0cRDDDLDDLDD,1bDDDLLLLLD',
      '24UUUU,0lURRDDDD,0mDDDDR,09DDDDDDDDD,0qLDDDDDLLLD,2bRRDRRRUUU,1sUUUUURRRDDDDDDDL,14DDDDDRRRR,29UUUUULUUURRRRRRRRDDDDD',
      '0lURRR,0mDRRRDD,0sLD,1kUUU,20UUURRDDRRRUU,09DLLLLDLL,1hDDRRRRRUUUURU,08LLLLLLLLDDDRDDDDDRRRRRRRRUUUU,2rLLLLLLLLLUUUUU',
      '1oRRR,1kLU,1aUULLL,29RRRRRRRRUUU,0rDDDDLLLULLLLU,0uRDRRRUR,12UULLLULLL,0aDRRDR,00RDRRR,2rLLLLLLLLLUURRRRRRRRUUURUUUULLL',
      '0mDRR,1dUUUULLLL,10DRDDRD,17DDDR,2qULU,2dRUUUL,2lLLUUUUUUUURRDRRDDLDDRD,0hRDDDDRDDDD,11ULULLULLLLDDDDDDDDD,16DDDDRRDRRR',
      '26UL,09DLD,1bLUUUU,0eDDL,25LLLLLUUUUUUL,0nUURRDDDDDL,02LLDDRDDDDDDRRRRRRRRD,2qLLLLLLLLUUUUUU,08LDDDRDDLLDLLLUUR,27UUUUU',
      '2rLLLLLL,1mLDL,0iDLDD,0hLDDDD,1qRRRUU,0dLDD,0pDLDDLLLDDD,0fLDLDDLLUUU,13UUULLLLLLLLLDDDDDDDDDRRUURRRRRRU,2bRRRRRRUUUULU',
      '2rLLL,0bDDDDDD,1wRUUL,0iLLLLLLDDDDDDR,0sLLDLD,24LLDLLLLD,2hLLLLDLLLL,1aRURRUUULLLLLLLLLDDDDDDD,1mLLLLUUUR,0nDDDDRRRRDRR',
      '1oUUUUUURR,0iDLDD,29RRR,24ULUURU,1iUULUL,06LDLD,1sLUULULUURRUR,1kRDDDLLULLLUULU,0zURURURRDDDDDDDDD,12DDDDDDLLLLLLLLUURU',
      '2rUUUUUU,09DDL,05LLLLL,25DL,0wLDDDDRRRURURRU,1rLUURUULL,08DLDLDDLLDL,11RDDDLLDLDLLLL,07LDLDDL,0oULLLLDDDDDDDDRRRRRRRRUU',
      '00DDDD,1pRUU,1jURUR,0dDR,0iLDLLDLDDDL,0eRRURRRDDLDDLDLDL,1hUULUUURRR,2hDLLLLLLLLL,13DDLDLDLLLLLLLUURUUUUU,1xDLDLLLLLLLL',
      '2rLLL,0cRRRRR,0mRR,1mDLLL,10DL,0xLDDDDDRR,1sURRRUU,13UUULLLLLLLLDDDDDDDD,26LLLLLUUURURURRRU,12DRDDDDLLLLDLLLLLUUUUUUUUU',
      '2rUUUUUU,00RRRDRR,0iLLDLLL,0vURU,1lLLL,2aRRR,04RRRRRDDLD,2fLULLLLLDDR,1wUULLLLLDLLLDDDD,0bLDDDRRURRRRRU,2lRRRRRUULULLLLLL',
      '01RRRRR,0iDL,0lDDDDDR,12DLDDD,0zLL,21ULU,1hRRD,29RRRRRRRUUU,1sDRRUUULLLLU,0bRDRRRRDR,0dRRRRURRDDDDDDDDDLLLLLLLLLUUUUUUUUU',
      '09DLLLLD,0mRRDRD,1hDLDDR,21RURRD,2nRURU,17RDRRUURR,1mRDDDDLL,0xLDDLDDD,0uUUURRR,08LLLLDLLLDDDLDDDDDRRRRURU,2gUULUURRUULLL',
      '2rLL,2hLLULUU,0lRUR,19DLLD,27LULUULU,23DLLLLUUUUULUUR,1gDDRRUR,0wDRRURURRD,1dUUUULLLLLLLLL,1xULUUUULLLLDLD,2eDLLLLLLUUUUU',
      '0iDDDDDD,0hDDDDD,2pLULU,2aUR,2bRUUR,0cDRRDDL,1gUUR,2qULULUUUUUU,00DDDDDDDDD,0dRRDDDDLLDL,2nLLLLUUUUUUUUURRRRRRRRDDDDDDDDD',
      '09LLLL,0nRDRRR,2eLL,20URU,1gUUR,17RDR,1bRUULLL,19RDRRDDDD,0dLDLDDDDDDRRURURRR,0bLDDDDDDDDRRRRRRRUULL,2rUUUUUUUULLLLLULLLL',
      '1nUU,0aRRRR,16DDD,1vUULLLLD,1wDLLU,1kLDDL,00RRRRRDRRR,2gLLLLLUURU,1xDDDLLLLLLLLLUUUUUUURRDRRRRRRDD,0vDDDDDR,06RRRDDLLLLLL',
      '2iUU,2aURUR,2bRURU,18RUUR,2gLUUUU,1aURUUL,0iDDDDDD,2dRUUULLLUU,0mDDDDLLUUUUUURRRR,1fUUUURRDRD,1zDDRRRRRRRRUUUUUUUUULLLLDL',
      '06LLLLLD,2fLULL,0iDDDDD,0rLDD,0pLLLDD,1qURUU,0zLDDDRR,19DR,0uDDDDDRRRRR,1rDLLUUUUULUU,2iRRRRRRRRUULUUUU,2rUUUUUUUUULLDLLLLL',
      '2rUU,1mUUUU,2fLLLLL,25LL,1vLLUUL,15RRUR,1kRUUUU,0kURRRRRRDDD,0wURRRD,1gLLUURU,1iDDLLLD,1hDLLLDDDRRRRRRRRUUURUUUUUULLLLLLLLL',
      '2rLLL,0uUUURRR,2aUU,16RR,1tRRRUU,0nRRURURRD,0hDLDDDR,0sRUU,2cLUUULLDDD,1bURRDDDD,05LDLLDDRRRDDLDDRRRRDR,2fLLDLLLLLUUUUURUUU',
      '09LL,0bRRRRD,2jRUUUUU,0wRDDDDD,0sDDLLLL,25DDLLU,23RD,1yUUUUUUURR,2qUUUULLLL,03RRRDDDLLULLLDDDDDDLD,11UURRDDDDDDDD,1vLLLDDDL',
      '09DDDDD,26LD,08DLL,1bUUL,10DLLDDL,1hUUUR,0dRRDDL,1vULLDDL,0sDDDDRDDD,00DDDDDDDDDRRRRRRRRU,07LLLLLDDDDDDDRDRRRUU,01DDDDDDDDR',
      '2rUUU,2iRRR,06DD,20LLUU,23UL,0zLLD,0vUURRRU,28RRRUULLUULUUUURRR,07DDDLDLL,2dRUUULLLLUUURRRUU,08DDDDLDDDDDLLLUU,2qUUUURUUUUU',
      '2iUUUUU,09DDDDDD,2kUU,0qLL,0nDRRRD,1iDR,2mUURRDR,2dDRRRU,0bDRDDDDLDDD,2lUUUUURRDRDRDRRDD,0cRRRRRDDDD,1fUULUUURRRRRRRRDDDDDD',
      '01DDD,2gLLLDL,2kUURRU,0dDD,10RD,2cLD,2oRRRUU,09LLLLLLLDDDDDLLDDD,1uRURRUUUULLLLLDDDL,1kULUURRRDD,15LUUUU,1xLDLLLUULLDLLDDDL',
      '0iDLDDLL,0zLDDRR,1lDLLLL,2fUL,2eLUL,16UR,13UUULLLLLLLLL,20RDRDRRRRUUUU,2lLULUURURU,2rUUUUULU,2jLUUUUUUUURRRRRRR,10ULLLLLDDD',
      '09LLLL,2qUUUUU,0mDDDDDDR,2nRRU,0sDL,0rLU,0oDDRDR,1uLDDR,1iLDD,17UUULLDDDDDDD,0hRRDDDDDDDD,24RUUULULUULULLLLDDDDDDDDDRRRRUUU'
    ],
    11: [
      '0kDD,0jDD,21LLUUUL,1aDRDRDRRR,1nULUURRRDDDRR,2pLUURUULLUUULLLLULLDD,00DDDDDDDDDD,04RRRRRRDDDDDD,2sDRRRRRRRRR,2nLLLLULULUUURUU,2eRDDLLLLLLLLULU',
      '2jLLL,0jDLDDDD,1vUUUUR,1nRUUL,00RDRRRRRR,1cLDDRRRUUUU,1wUUURURR,2wRRRRRUUUU,32URRRRURRRRRUUUURUU,0aLLLLLLLL,0bDDDDDDRRRRRRRRUUUURUUR,3cLLLLLLLLL',
      '2rRUU,2pLLLLU,0oRRRRRR,1fLLL,19DR,1xDD,1rUULLLLLL,0mUURRRR,22LULLLLUL,2gUUUUURUURRRRURRRRRDDDDDDDDDLLLLL,3cLLLLLLLLLL,1vRDDDRRUUURRDRRRUUUUUULLL',
      '32RRR,2oUUU,2mRU,12DLDDLL,11UL,0nRDD,2bURUURURUULUL,0xUURRRRRDR,00RRRRRRDR,0yDLDDDDDRRRRDRRRRRRUUUUU,0uLDLDDLDDLLLLUURRUU,09RDDDDLDDDDDLLLLULLLL',
      '2zLLLL,2iLU,0pLDDDRD,1gDDDDL,1yURUUL,10DR,0yDDDRDRRRURUUU,0gRRRDDRDDDDDDDLLLLLLLLL,2gUUUUUUR,0vUULLLLLLLLL,3cUUUUUUUUUU,0bRRRRDRRRDDDDDLDLLLDLLL',
      '2sRRR,2oRRU,1aRUR,1yRURU,1qURRUR,1iDLLD,1vDDRRRRDR,15LLLDLDLD,0lLLLLLLLLLD,0wLLLLLLLLDLDDRDDRRRRDRDRRR,0aLLLLLLLLLLDDDDDDDDDDRRRRRRRRRR,24LDLLUL',
      '3cUUUUU,0zDD,1xLDDDR,2lRUU,2jRDRRRUURUUULUUL,28RUULUUUULL,2rRUUUUUUUR,03LLLDDDDDDDD,21ULUULUURRRDD,0aDDDDLDDDDDD,2aUUULUUUURRRRRDDD,2oDDLLLLLLLL',
      '0aLL,3cUULU,1fUL,1yDR,0oDRDRDRDRD,1aDRDDDDLLLUUR,30DLLLLLLLLL,2wRRRUUURUUUU,1pULULUL,2fUUUUUULLDDDDLDDDLLLD,0hLLLLLDDDDDRDDL,0rRRUULLLLLLLDDDDDD',
      '0mRDDDD,2iRRRD,0zDDDRD,2yLUUL,10DDRR,0bRRDRRDRRR,00RRRDRRRRRRDDDDDDDDD,1cRRDDLLD,1rDDDDDLLLLLLLLUUUUUUU,2vLLLUUR,3cUUUUUUUUUULLLLLL,2nUUUURUULLL',
      '3cUUUU,3bUUU,1hUUUUL,2mLU,27RRUU,1aRDD,37LLLLLUUUU,2yUULULUULUL,0nURRRRRDRDDRD,2sRRRRRDRRUUUURURUUUUU,1lDLDDRRR,21ULUULULLLDLD,1kLUUUUURRRRRRRDRDD',
      '02DDDDDD,0kLLLULL,0tRRDDDL,2oLL,29UUU,11RDRD,20LU,0qLDDDDDLD,2vRRRRRUULL,00RDDDDDDDDDRRURRUR,1gLDDRRRUUUUUULLL,15LLULULLU,2fDDDLLLLLLLLLLUUUUUUUUU',
      '03DDRDR,04DR,05RRR,1rDLLDL,2oUL,2sUURRD,01DDDDRDRR,0tDLDLLLULUUU,2nLLLUULLLU,0lDDDDLDDDDLLLLLLLU,0rRURRDD,1zURRURRUUUUR,00DDDDDDDDDDRRRRRRRRRRUUUU',
      '0cDDD,2yRRRU,2pUR,2wULUURRU,1bDR,1wRD,27DR,12LD,2xURRUURRUUUUUU,2aRRUURRUUUUU,1oURUULLLDLDDLDDDDRRR,1fUUULLLLLD,1gUUUULLLLLLLLDDDDDDDDDDRRRRRRRRRR',
      '0aLLLLLL,0dDDDDD,0pRRR,0vLLDLDLL,2vRRR,2pUL,1hDDLLD,2bULU,1pRR,2aDRRRDRRUUUUUULLDL,1xDLDDDLLUUUUUUUUUU,0wULLLLLLLULLDDDDDDDDD,3cLLLLLLLUURUUULUURR',
      '30UUUUU,26RURU,11DDD,2kRRRUU,00DRR,01RRDRR,04RRRRRD,0vLULLD,0oLLDDD,19URRURRDRRU,2bUURRDDDDLLLLLL,16LDLLLDDDLLDLLD,0aDDDDDDDDDDLLLLLLLLLLUUUURURUR',
      '28URUUU,29RUU,2nLUUU,2cUU,1aLUU,0oUL,0gRRDR,0rRDRRRUUL,1uDDDDRRRRRRRRUUUUUULLLU,1bDLDDDRRRDRR,3cLUUUUUU,0eULLLDDDDDRDDDDRRR,0zRURUURRRRRRDDDDDDDDD',
      '3cUUUU,2zLL,2cLL,1hUUULLL,0uLL,2hURRRUR,0qDLLDD,06RRRRDDDDDLDDDDDLLLLL,1rUULLLUUULLLLL,0dLLDDDDDDDDRRURR,1cLDDLLUUUURRUR,32RRRURRURRRUULLU,1qULLDL',
      '2jUU,1qDR,0fDDDR,1hUUU,0sUR,20DRRRUULUU,06RRRRDDDDDDDDLLLLLLUUULUUUU,2aUURURUURU,13LUUULLLLLDDD,36RRRRRR,1kDDDDDRRURRRRRRR,32UUUUUURUUU,0dDDDDDDDD',
      '00RRRR,08DDL,0hDLLLLL,25RRRU,2dLLLD,1kUR,1oLDDDLLLLD,32RURRRRRURR,1zRUULLLULL,0iULLDLLLLLDDDDDRRUR,34RRRRRRRRUUUUULL,11RRRRRUUU,2yRRUUULLUURRRUUUU',
      '32URRR,2gRRR,25RUUUR,1wURUULLU,29DDRR,30ULUUU,2zLULLUU,20ULUU,0uLLLULL,0hRRRDDLLLD,24UUUUUULLLLLLLLLL,2bRUUURRDDDRDDDLLLLLLLLL,1uUUUUURRDRRDDDDLDL'
    ],
    12: [
      '01DDDDD,0rURRR,1aLD,1mDDLLLU,1xLULLD,0lLLDLLLDDDDDR,0zDDDDDDLLLLLLLL,0bLLLLLLLLLDDDRDDDDLDDRRRRRRRRR,3zLLLLLLLLLLLUUUUUUUUUUU,1eDDLDDDDRRRRRRRRRR,2mLLLLULUUURRRURRUR',
      '0oRR,14RRRRRRDD,1cRDDDDDD,1lLDDDRD,35UUU,3gUUUU,3iLDLLLLLUUUUUU,0cRRRRRRRRRRRU,39LULUUUULLLLLDDDDDD,0aLLLLLLLLLL,10RRRURRRRRRRRDDDDDDDDDLLLLL,3fUUUUURRRDDDDRDRRRUUUULU',
      '0bDDDDDD,1vUUULLLL,3vLULLUL,3lULLD,2tLLUU,2gUUL,3tLLLLUUUUUUUU,0pRDRRRRDDDDDDL,3zUUUULUUUUUUULLLLLLLLLLDDDDDDDDDDD,2hUUULLLDDDDDDR,0dRRRRRRRRDDDDDDL,0wDDDDLDDRRRDDDLLU',
      '0yDDDD,19LDDD,37ULUL,34LULULU,2fULUL,1rRR,0mLDLLLLLLLLDLDDDDDDDD,2pDRDRRRRRRURR,1dRRRRRDDLLDDRDR,3dDRRRRRRRRRR,0kLLLLLLLLD,00RRRRRRRRRRRDDDDDDDLLUUU,12RRRRRDDDDRDRRRDDLL',
      '2dUUUUURRRR,12RDRDRRRD,22DRDDL,1hRRRDDRR,2jLUL,1nULULLDL,19DR,0vLDLL,2mLLDLLLU,0dRRRRRRRRRRD,1eDRDRDDDRRRRRURRUUULL,3aRDDLLLLLLLLLLLUUUUUUUUUUURRRRRRRRRRR,3mLLLLLLLLLUUR',
      '38RUU,32UUUUUU,0hRRD,0uDRRUR,19DDDLDD,1kDLDL,2iLUUR,1jLLUULUL,00DDDDDDDDDDDRRRRR,3bDDLLULLULLLLUUUUU,0eDRDRDDDDDRRRU,3wLLULLLLLUUUUUUUUUURRRRRRRRRRDDDDDDDD,0kRRDDDDDDDDD',
      '3oRU,0oRRRRRRRR,0yLDLLLL,33RRRRR,2fULU,21UURRD,2pLUUUUURRRRDRR,1lLDDLLLDDRRRRD,1aDDLDDLLL,0mLLLLLLLLLL,2dRDRRUUURRRU,3cURRDRRRRRRRRUUUU,3qRRRRRRRRRUUUUUUUUUUULLLLLLLLLLL',
      '3mLLLLLLL,2kLLLU,30RURRRU,2oUR,0rLLUL,0oDR,2fLULLUURRURRU,1kUULLLULLLULL,2tRRRRUULLLULLDL,1iRDRRUUU,3cRRURRRRRRRRUUUUUUUULLLL,17LLDLLDLL,3oRRRRRRRRRRRUUUUUUUUUUULLLLLLLL',
      '0bLLLLL,1yURUU,0nLDDLDDD,2wLLLLL,2qURRRRRU,0xULLLLUL,0gLULLL,0eLLDDDDR,0wDLLLLD,1sRUR,12RDDDRRRURUR,3dRRRRRRRRRUUUURU,20DDDDDRRRRRRRRRRRUUUU,0vLLLLLLDDRDDLDDDRRRRRRRRUULUU',
      '3oRRRRRR,3zULL,0yDDDDDD,19LLLLLLL,1lLLLLLLLD,2xUUULLLL,2eURU,2fRR,1sDRRD,2jUR,3yLLLULLLLLLL,2kDLLLLLLLUUUUUURRRRRRRRUR,0kLLLLLLLLDDDDDDDDRRRRRRR,00RRRRRRRRRRRDDDDDDDDDLLLD',
      '0bDL,3hRRRRRUU,2wULULLD,2iDL,1tURR,1uRRUR,28RURUUL,0vULLLLLLDDDDDDD,3rLLUURUUUUUUU,15LDDDDDDRRRU,0kRDRRDDDDLDLDDL,33UUUUUUURRRDRRU,2nDDDDLLLLLLLULL,3oUUUUUUUUUUURRRRRRRRRR',
      '3oUUUUUU,1mLUULLULLD,3lLUULLL,39UUUU,0uDRRDDD,14UU,26RU,3iLLLLUUUUUUUU,11UUURRRRRRRDRRDD,1jLDLDDRRR,0eRDDDDDDDD,3zUUUUUUUUUUULL,15DLDDDDDRRRDDRRRUUUUUU,3uLLLLLUUUUUUULUUUU',
      '3zLLLLLL,0bLLLLLLL,3dUUURUUUU,0eDRRRRRR,1gDD,2sDLD,1iDRDD,1jRRDDDD,2rLDDDRRUR,37RRRUUUUUUUR,1wDDDLLUULUU,0nLLDDLLLLLLDDDDRRDDRDRRRRRUUUUUUU,0kLLLLLULLDDDDDD,3pLUUUUUUUUUUU',
      '3zLLLLLLL,3nLLLLLL,3oRRRURUR,0bLDDDDDD,2kULLLLDL,31URUUR,1fUR,17RUUL,1sRRRRRDDRD,08RDDDDLLLUUR,38LLULLLDLDLLUUUUUUUUUURRRRR,0nDDDDDDDDLLULLULL,1gRUULLLDDDR,07LDLLLLLDDDDDD',
      '0bLLLLL,3zUUUUUUU,0oRRRDRR,1dDRRRR,31RUU,24RD,2gDRRUUUR,2kDDDL,3cUURUURRDDDRR,0mRDDLDDDDDDDD,3qRRRRRRRUUUUUUUUL,0wLDDRDDLDDDLDLLLLLDL,2cUUUURRDRRRRUULLULLLL,0yLULLLLULLLLL',
      '0dDDDLDDR,2xUUUUU,0kLLLLLLD,2qRURURU,2sRURUUR,12RU,27DDL,1iRUULLLD,1yDDDDLDLLLLLLLL,1sLDLDLDDRRRRRRRUUUUUUURU,3mDLLLLLLLLLLUUUU,0mDDDRDDDDDDD,10UUURRRRRRRRRRRDDD,16LDLLLDL',
      '0mDDD,3yRUUU,2bLULUUU,39LLLULL,2vRRUULUU,2kLLLLU,27LLULUURR,1hRDR,1jURU,0rURRR,1eDDDDDDRRRRRR,2nLDDDLDLLLLLLLLLUUUUUUUUUUURRRRRRRR,3dUUUUUUUUU,35LLUUUUUULUU,0sRRRURRURRDDDDD',
      '0bDD,0aDDDR,1nLDLDLL,1zDLDLDL,2yRU,0kLLLLLDDD,0sRRRRRDDL,1wLULLDD,2kLDLLLLLLU,3zLULLLLLLLLLL,3xLLLLLLLLL,2fUULUUUUURRRRRRRD,1uDDLLUUUURRRR,3nULLLLLLLLLLLUUUUUUUU,2eULUUUUUUL',
      '3oRURRRRR,2oUUUUUUUU,2pUUUUUUUU,3mUUU,38ULLLLLLU,1zULULLL,15RURRRRU,0lLULLLLD,0jLLD,09RRDDD,03DDRDDRRRRRDR,3cURRRRRRRDRRUU,3qRRRRRRRRRUUUUULLDLLLLLL,1wLLLLLUU,28LLLLLLUUUUUU',
      '00RRRRRR,3cDRRR,3dRRRDRR,0zDLDLD,1nDLDLLUU,3jDR,39RD,1eRRRRDDL,1tLDLD,1rLDD,0nLDLDLLDDDDLLLDLLLU,16LLLLLDDD,0bLLDLDLLLLLLL,08LDLLLLLLLDDDDDDDDRRRRRURRRURRRU,2xRRDDDLLULULLDL',
      '3oRRR,01DDDDD,2eDDDR,3mLLLLL,0bLDDDDDD,0eURRRRRR,2vLUUULUL,0tRRRRDDDDDRD,3dLUUUUUUUUUU,2hULULUU,23DDDRDDRRRRRRRU,0sDRRDRDDD,0nDDDDDDDDLLLLLLULU,17RDDDDDR,31UUURUUUURURRRRRRU',
      '3zUUUUU,3oUUUUUUU,3yUUUUULU,0bLLLLLL,1yRUUUL,0pUR,0fDLDDRD,13RURRRRRD,1aDLLULLLD,1gDRDDR,33UUUR,2gDDRRR,2tRRUULU,1iRDRDDDDDLLLLLLUUUUU,0nLLLLLLLULLLLDDDRDDDDDDDDRRRRRRRRUUUU',
      '3zLLLLLLLL,0lLLL,31URRRRRRR,2xULL,0xLLL,1pRRRRRRR,15UULLLDD,0sDDRRUR,1jRUR,0bLLLLLLLLL,3fRRRRRRRRUUUUUUUU,0nLDDDDDDDDLLLLLLLLDDLL,3dLUUURRRRRRURRRUU,00RDDDDRRUU,0cDDDDDRRRRR',
      '3pUUUU,3qUUUUUL,11RRRRDDL,3zLLLLLLU,3nLLLLLU,2lULLU,1kLU,00DDDDRRRR,1uUUURRDRDDL,2hDDLDD,3oUUUUUURRRDD,2yUUUUUUUULLLLLLDLL,0bDDDDDDDDDLLULUL,38LULUULLDDLDDD,03LLDDRRRRURRRRD',
      '00RRRRRRRR,3zUUUUUUUUU,0bLLDLLLL,0cRRRRDRR,0oRRR,3yUUUUUUUU,3dUUUULUUR,1sRDDRRRUU,27UUR,2tDRR,1eDL,2fDDDDRRRRRRUUUUUUUUL,26UULLLDDLDDDDDLLUUUU,0nLDLLLDLLLLLLL,2uRRDDLLLLUUUU',
      '06RRRRR,0lRRD,3lLLLULLL,2wURU,1xLDLDLLL,0vDLDLDLLU,1gUL,15UR,3vRRRUUUUU,0sLLDDDDDLDDDRRRR,0xRDRDDDDDDDD,2fURRRURUR,3uLLLLLLUUUUUUUUUUURRRRRDRRRDDRDRD,21UUUUURRR,32URRRRRDRRU',
      '3oRRR,2iRDRRRRU,2kRR,0bLDDDDD,22LLUUU,1eRUUULL,1kLLLUU,0vDL,2oRRRRUUUUUUUR,3zLLLLLLLULLLL,30RRRRRDRRRRRR,0pLUURRRRRRRRRDD,3bLLLLLULUURRRRRRUUUUU,0qDLDDRRDDLLL,0uURRDDRDDLLLL',
      '0bLDLLLLL,0nDLLLLLL,1lDDDDDD,3cDRRRRRU,1kDDDDDDL,1tDDLDLDD,0pDDDDR,2pRDD,12DD,1jDLDDDLDLD,00RRRRRRRRR,1mDDDDDDDLLLLUURUUU,1rUUULULLDDDDDDDDRD,2dRRURUURR,0fRDDRRRRRRRDDDDDDDD',
      '0bDDD,3mLLLUL,0kDDLD,0jDLLLLDD,38RURUUUL,2lUL,2wULLU,2vLLDLLU,2sULUURUR,24RD,14RRDDL,3aRDDLLLLLULLLLLUUUU,0aDDDDRDDDD,0dDDDDRDDDD,05LLLLLDDDDDDDDDDDRRRRR,1eUUURRRRURRRDDDDLDLD',
      '0cRRDRRR,0uDLLL,3oUUUUUU,0xLDD,19DDLLL,2lDDRD,3lLUUU,3hLULLD,35ULLLUUU,2hLU,0kRRDDDDDLLLDDD,11RDRRRRRUUULLLLULLL,0pLDDRDDDDDDDRRU,04RRRRRRRDDDDDDD,2mDRDDDLLLLLLL,3jLUUUULULLDD',
      '0vRUR,1aDDDDDD,3oUURRRDDL,3yULUUU,3xLLLLL,2eRUUU,3pUR,1wLDDRD,2vLUUU,34DRRR,06LLLLLLDDDDDDDD,2rLLUUUUUUURRRR,22UUURRRRRRRURU,28RUULLLLDDD,1gDDDDRDRRRD,0qRRRRURURRRRDDDDDDDDDDD',
      '3oUUUUUU,0aDDDLDD,09DDLD,08DLDDLDL,07LLLLLLL,1jRDDRD,2kLUULLLU,22URUURRU,0uULLDLL,1eULU,26LLLDDD,2tDRR,2xRUUUURUUUU,3aLLULLULLDD,2pDDDRRRRRRRRRR,1zDDDDDLLLLLLLLLUUULUUULUUURRR',
      '0bDDDDDD,3zLLLLLL,0cRR,0oRRDRDDL,1eLUL,1cDRDRRD,20DRRDD,0rURR,1sRUURRU,3hRUURRUU,2xRD,39LL,1gUURRURRRDDD,3jRRRRUUULLUULLDDLLDDLDDLLLLUUU,0wDDLLDDLLDDLDDLLUU,00RRRRRRRRRRDDDDDD',
      '1zDDDD,0dDDD,2dDDDDRRR,0iRRRRDDLD,0xLLL,13URRDRR,18DLLLLU,3lUU,2uLLUUUR,28LDLLU,1oUUUUURRRR,37URURUULLLD,22RDDDRRRDRRU,3oUUUUURURR,3zULUUUUUURUUUULLLLLLDLLLDDDR,3yLLLLLULLLUUU',
      '3zLLLLLLLL,2pUUUURUU,11LUUURR,0pURRURRR,0tDLDDDDD,2tUUUUR,0mRDDD,19LDDLLDDD,2vRURRRUULL,2jURRR,1lRUULUL,3aLLLLLLLLUUUU,1jULUULLDLDDDDDD,3dULUUUUU,0wLUURRRR,3cDRRURRRRRRRRRUULL',
      '01DDD,0mDDDDDD,0gDD,2yLUU,0tRRRD,1kLULLDLD,1vDLDDR,21RDRDD,2dDRDDR,03RRDRRRRDDDDLD,3zLLLLLLLLLLUU,2jRDDLLLUUUURU,3oUUUUUURRRUUUULU,06RRRRRDDDDDDDDDLL,00DDDDRRUU,3nLLLLLLLUUUUL',
      '0dRDRRUU,1dDDD,0bLLLLL,13RD,1qDRDRD,2eDLD,2rDL,19LLL,3kUUUUU,3jUUU,0fULLLDDDDDDDDDDD,3mUUUUUUUULLLLLDD,0pDRDRDRD,3pURRRRRUUUURU,34RUUUURURRRDDDDDD,3qRRRRRRRRRUUUUUUUUUULLLLLLU',
      '00DDDDD,2dDDDR,12UUU,1aUU,0xDLDL,04DDD,2xLLL,1xLDLL,06LDDDDLD,2gLLUUULUUUU,1vLUUUURUR,2qRRRURRRRU,1lRDDDDDLLLLLLLL,1tDLLUUUUUU,3zLLLLLLL,1pDLDDDDDRRRURRRRRRRRUUUUUUUUUULLDLDLD',
      '0bDDLDDDD,09LDDLL,0iLDLL,0gLLLLDDDD,0pDDDDLD,3oUUURRDD,31DDRRR,3fUUU,3jLUUU,00RRRRRRRD,3vLLULUUUUL,2dRUUURRRRRRRDDDRDDDL,1bDDDDDDDDLLLUURU,0qDRRRRRRRUURU,1rRRRRRDDDLD,2jULLDDD',
      '3yUU,3xUUU,0pRRRRRRR,2nULU,1zUUULLDLL,1aDLDL,1uDLDDL,1hDLDDLDD,1gLDD,3fRURRUU,3uRRUUU,2kLDDDLLDLLLUUUUUUU,1vDRRDRDRDDD,00RRRRRRRRRRR,1kLLULLLLLDDDDDDDD,0nLLLLLLLLLLLDDDDDDDDDD'
    ],
    13: [
      '1wRR,2sLDLLLLLU,2eLDLLL,08LLLLLLLLDDD,4eLLUUUUUUUURURRRRRRRRRRU,1vURRRRRRRRR,35DLLLLLLLUUURRRRURRRDR,0fRRRRRRRURRR,37DDDLLLLLLL,1uDDDDDRRRRRRRRRUUURUUL,0nDLLLLLLLLLU,0oRDDDDDDDDDDDLLLLLLLLLULL',
      '4cRRR,3rDRRRRR,2oLUUURR,2bUR,30LUUUUURRRRDDDLD,2hLDDLLUL,39DRRRRURRDRRRRRD,2wUUUUUUUURRRRRRRRRRRRDDDDDDDLDDLLLLULL,0zRDDLLDD,3zRRRRDRRRRRRRRUUUU,3aUUUUUUUURRRRRRRRRRDDDDLLDD,3cLUUUUUUURRRRRRDR',
      '49UULUUU,3oUUURUUU,3dRUUUURR,4lLULUULUU,33UUL,3sLLLUURUUUURRRR,23DDDRDDD,0eRRRRRRRRRRRDDDDD,1uUUURRRRRRRRRRDDDDDRDDDDDLL,45LLLLLUUUUURUUURRRRRRR,48ULUUUUURURU,0cLLLLLLLLLLLLDDDDDDDDDDDDRRRRRRR',
      '42RUU,2hDDDD,4mLUULULU,3tDRD,20RDRDDDRDDRD,2bDRDDDDDR,0tDRRRRRRDD,40UURUULLUUUUUUU,1oLLLLLDDDDDDLD,36UUUUUULLLLLLULLDDDDDL,2xLDDDDRRRRRUUUULUUURRDRDRD,0iRRRRRRDDDDRDDDDDDD,1sUUUULLLLLLLLLLLDDDDD',
      '40RRRRRRU,3sLLLU,0oLLLLL,2pRRR,1eDL,2uLULLLLL,16LDDDD,21LLLLD,37RUUUUUUUULLLLLLLLLLLL,3lDDDLLL,2hULLULLLLLLDDDRRDRRRRD,3oLUUUUUUUURRRDRRRRRRUR,3bURRDRRRRDRR,36DRDDLLLDLLLLLLLLUUUUUUUUUUURRRRRDRRRR',
      '0cDDDDDDD,0nLLLLLL,0sDDDDD,34UU,1mLL,2pUULLDDD,3jLLLULLUU,3bURUUUUURRRRD,4oLLULLLLLLLLL,2hDDRDDDL,3kDLLLLLULLL,1cLDDLDD,3rLLLLUUUUUUUUURRDRRRRRRRDDLDDDDR,4lLLLLLLLLLUUUUUUUUUUUURRRRRRRRRRRDDDDDLDD',
      '4nUUUUUU,4cRRRRR,3zRRU,14DDDDDD,49LLLULLL,15DRRRRRRRR,2nRDRDRRD,3vUUUL,2pRDR,0oLLLLLLLLLLL,3eLULUURRRRRRRDDDD,00RRRRRRRRRRRRDDLLLLLLLLLLLLDDDDDDDDR,4mLLLLULLLUULUUUURRRRRRRRRU,16RRRRRRRRRDDDDDDDDD',
      '00RDDDDDD,0gDDDDD,11LDLDDDD,0zLDDDD,2yDRRRRRR,3iULUL,33LUL,2nURRRUUU,0jLDDD,0aLLLLLLLLDDDDDD,0cLDLLLLDLDDDLLUUUU,1sDLDDDDDDLLLLLLLLLLLUUUUUUUUUU,4cRRRRRRRRRRRRUUUUUU,31LLULLDDDRRRRRRRRRUUUUUURURUU',
      '00DDDDDDD,4bLLLLLLL,41URUUUUU,17RR,3eUUUU,2tURUU,23UURU,10LLLDDDDDD,1bRDDDDDRRU,3dUUUUURRDDDDDR,3yLLLLLLLLDLDLLUUURUUUUURUURRR,4cUUUURUUUUUUUURRRRRRRRR,1oDDDDDRRRRUUUUUUUUU,4gRRRRRRRR,15UURRRRRRRRRU',
      '0mLLL,16DR,2aDDDR,3hLLULUU,34LUL,2rUUL,1zDR,3qRRRRDRR,0zLLLLLLLDDDDDDDDD,0bDDDDDDDDD,17RRRRRDDDDDDDRRDR,0cDDDDDDDDDD,04LLLLDDDDDDDDDDDDRRRRRR,4oLLLLLULLLLUUUUUURRURRR,3jUUUUUUUUULLLLLDLLLLDDDDDDDDDD',
      '2nURRR,0mLLLLLDD,0nDLL,1dDLLLL,1cLLULL,19LDL,03RRRRRRRRDDDDD,4oLLLLLLLLLLLLUUUUUUUUUUU,2vDDDLLLLLLL,23LLLLLLLUUUULU,4bLLLLLLLLULLUUUUUUUU,00RDDDDDDDDDDDRR,29DDDRRRURRRR,2sRRDDLLLL,0cDDDDDDLLLLDLLLDL',
      '00RR,0cLLLLLL,1eLLDLDLDLL,1rLDLDL,1nLDLLDDR,19RR,34LDLLLLU,4cUUUUUUUUUURRR,2iDLDDDDLLLLLLLLLD,4fRRRRRRRRRUUUU,30RRURRRDDLDLLLLLLUUURUU,0nLLLLLULLDLLL,1uUURRRUU,4dUUUUUURUURRRUURRRRRRUR,12DDDLDLDDDDL',
      '48LLU,18DRDRRU,0uDLDDDDDR,2dRDRRD,2qDRRDRR,3xRUULUUL,2fURRRDD,10LL,1bRD,07RRRRRDDDDL,1qURUULLL,1kDRDRDD,19ULULLLLDDDDDDDDDDRRRRRDRRRRRR,3oRRRRURRDRRDRR,0tLDDDDDDDRRRUULU,4hLLLLLUUUUUUUUUUUURRRRRRDRDDD',
      '00RRRRRDR,10LLD,0qRRRDR,3vLLL,20DDRDDLL,33LUUUUL,3dLULLU,2aLULL,2mLUL,30URUULULLULL,06RRRRRRDDDDLDDD,1hLDDDDDRRDRRRUU,4aUUULUUULUU,25DDDDDDDLLLLLLLLLLLLUUR,0wRURRRRDDLD,40RRRRRRRRRUULUUULUULULLULULLLL',
      '0fDD,40RRR,28DDRD,0hDDDRDR,3fURR,2pURUR,2qRURUUL,1nURRRUU,0mDLLL,00DDDDDDDDD,1mULUURRR,1qDDDDDDLLDLLLUUUUULUL,3sRURRUU,0gDDDLDLDDDDRDRRUUULU,3nLDDRRRRRRRRRRRRUUUUUUUUUUUU,1hUUUURRRRRRRRRRDDDDDDDDDDDLL',
      '0kLLLLLL,4aLLLLL,3aRRU,1cLLLLLLLL,13DR,2sUUULLLLL,1yLLU,1iDLL,2rUULLD,26RD,3kUUUUUUUULLLULLLLLLLL,2xRUURRRDRRU,3hLLLLDLLLD,3xLUUUUUUUULLLLLLLLLLU,09RRRDDDDDDDDDDDDLLLLLLLLLLLLUUUUU,41RRRURRRRUULLLLLUL',
      '00RRRR,48UUUUU,26UURRR,18RRRD,3oUURURRD,30DL,3pRRURUR,3sRU,2qLULLLUL,2dUULL,1uDRD,13RRRRDDRR,0cDDDDDDDDDDDD,49UUUUUUUUUULLLLDLLLLLL,0xRRDDDLDDDDDDLLLLLLLUUU,2kLDDDDDRRRRRRRRRRRUUUUUUUUUUUULLLLLLDLLLLL',
      '4eUUUUUU,0tDD,0nDLLLLL,3uULLLLDDRR,3rRRD,2oRUR,2qRU,32RRRDDR,0mLLLLLDDRRRRRR,4gLUUUUUUULUUUURURRRRRRRRDDDD,31LUURURRRRDD,4dUUUUUUUUUUU,2iDDDDDDLLL,4hRRRURRRUULUUUUULLLLLLD,4cUUUUUUUUUUUURR,37UUURUUUUU',
      '0cDDDDD,2uDDDD,2lURUUUU,1cLLLLDD,30DDRR,22DDD,3vULUUUU,3uLUULU,20DD,4cUUUUUUUUUUUU,41UUULUUUUUUUURRRRRRRRRRDDDDDLDDDDDDLLL,0wRRRRDDLLLLDDLDDDR,0nLLLLLLLLDDDD,42UUUURUUUUUR,4hRRRRRRRUUUUUUL,45LLDLLLUUU',
      '00RRRRRRRR,15RRDR,0nRDDDLDDD,1dUL,1nDDDD,3sLUUUUUL,1iRDDRD,2zRDDDLLU,2mLDDRD,1uULUUURRRRRRR,3uLULUUUUUULULLLLD,0wRDRRDDDDDRD,44RRRRRR,1oDDDDDRDRRUUUUU,1vDLDDDDD,0yURURRRDDDDDDDDDDDDLLLLLLLLLLLLUUUUUUU',
      '0oDDDDDDD,26UUUUUR,3wUUUUU,43LLD,4dUUUURUUU,14URURRRRR,2fDDDDL,1xDDDDR,33ULUUU,4fRRURRRRRRUURUUUUUUUUULLL,00RRRRRRRRDRRDDDLDL,1cULLDLLDDDDDRD,0wLLDDLDDDDDLD,3yDDLLLLLL,3pRRRRURUUULUURU,0tDLDLDDDLDDDDD',
      '37UUUUUUU,0mDDDDLLD,2xRRRDRR,2qRUR,34RU,0fRDRRR,0xDLL,1uDDR,1xLUL,33DRRRUUUUUUUU,2aRUULULLULU,2oLLULU,31RUUUURRUUULLLLULLLLDDD,05RRRRRRRDDDDDDDDDLDLLLLLLLLULLLUUUUURU,3yDDLLLLLLLLLLLLUURR,40RRRRRRRRRR',
      '0eDDDDDDR,3hRRRRU,0tRRR,16RRRDRDR,37LUL,35LUULLU,2qDLLLUUU,2pLUUULLD,24LUULU,10ULLD,1rUUUULLLLL,2xDDDRRRRDRRRRRRR,0hLLDDDDDRDDLDDRRRRDRRRRRR,3cRRRRDRRRRR,4gLLLLUUUUUUUUUUUURRRRRDRRDDRDRDDRR,0cDDDDDDDL',
      '4cRRRR,3zRRRRRD,4oUUUU,3mRRRRR,4iUUR,0eRRRRR,2hUUL,23DLLULLL,2dLDLLLU,22ULLLLLL,08RRRRDDDDDDDLDDDDD,2xUUUUUURRRRRRRRRR,46DRRRUUUUULLL,47RUUULLLLLLLUUURRDR,1eLLLLLLLLLD,3uULLLLLLLLUUUUUUUUURRRRRRRDRRRR',
      '3kLLLLLLL,0bDDD,1rLUU,09LDDD,2tLLU,0vLDDDDDL,29UUU,22DR,44RRRRRRRUUUUUUUUUUU,4eRRRRRRRRRR,23RDDDLLLLLLLLDDLL,2jUUUUUUURRRRRRRDDDD,4cRURRRURRRRRRR,2cUUUUULLLLLDDDDDDDLDDD,18DDDDRRUURURUUURU,0tLDDDDDDDL'
    ],
    14: [
      '5dURUUUL,28DDLDL,2yLDDL,1tLLLLDDD,43RURRDRD,4kLU,24RR,4fLLLUURUUUUUULU,3gUUUUULULLLLLLLL,3eRUUUULULLLLLLDDDDDDDL,14ULLLLLLLLLLLDDDDDD,27DLLLDDLDDRDRR,5cULLLLLLLLLUUUURUUUU,5bLLLLLLLLLUUUUUUUUUUUUURRRRRRRRRRRRRDDDDDDDDDDDDDL',
      '4qUUUUUUU,0fDRR,4rUUU,4iLLULUUUUURU,43RRDR,3eLLLU,2lUUUULLL,4sDLLLLUUUUUUUUU,17LUUURRRRRDDDDLDDD,1cRDDDLDDDRRRRDRD,18DLDDDDDDDD,3tUUUUUUUULLLLLU,07RRRRRDDDDDDDDDDDDLLLLLL,1eDDDDRRUUUUU,0gRRDDLDDDDDRDDDRDDRRRRRRRRUUUUUUUUUUUUU',
      '00RRRRRRRRR,4zUUUUUUU,1tLLDLLLLD,2gRRRRUR,38DRR,39RRDRDR,3rUL,49UUUUUUUUUL,4nDDLLLLLLLLLLLLUUUUUUUUUURRRRURRRRRUURRR,30DDDDDLLLLLLLL,1gLLLLDLLLLDDDDDDDRRRRRRR,1hDLDDLDLLLLLLDDDRRRR,0eRRRRRRRRR,0pDRDDDDDDDDDD,0wLLLLDDDDDDDDDDD',
      '4wRRR,1vDDDDDDL,20RRRDRDDRD,3qURRD,36DRD,3yDRR,2kLD,0wRRRRRRRRRDDDDDDDDD,2lULLLULLLLU,3rDLLLULUULULL,1eRRRRDDDDDDD,0rLLLLLLLLLLLLDDDDDDDDDDDRRRRRRURRRRRDR,4gLULUULUL,0uRDRRRRDRRRDDDLL,5fLLLLLLLLLLLLLUUUUUUUUUUUUURRRRRRRRRRRRR',
      '5fLLL,4wLLLLLLUUU,2oDDDL,22DRDDDR,23RURRRD,26LDLDDRDR,2xRDRD,2kRDR,31DLD,1iUULLLLLLLULLLLL,0iLLLLDDDDDDDDDDDD,1pLLDDDRDDDRRRRRRRR,4mLLLLLLLLLUUULUUUUURRRRRRRRDD,2mRURRDDDDDDDLLLLDLLLLLLLLUUUUUUUUUUURRRRRRRRRRD,06RRRRRRRDDDDLL',
      '4kRU,1gLLLLLLL,4qRUR,27LLLLLLLDD,2yLLLLLDLDD,4hLLUL,4cLUUUUUUUUU,4mUULUUUUUUUULLLLLLLL,46UUUUUULLLLLLLLU,0dDDDDDDDDDDDDLLLLUUULL,00RRRRRRRRRRRRDDDDDDDD,52UUUUUUUUUUUURRDRRRRRRRR,4pDRRRRRRRRRRRR,3zURRRDRRDDLLLL,38RRRRRUULLLLLL',
      '00DDDDDDDDD,0dLLL,15LDDDDDDDD,3tUUUUUUU,0yRRR,38RRRR,1pRDRRR,1rRRR,5eLLLLLLLLLLLUU,4gRRRRDRRRD,12DLLLLLLDDRDRRRRRU,40URRRRRRUU,3dULLLLLU,1jDDDDDDDDLLULLLLLLDLLUUUUUUUUURRURRR,52UUURUUUUUUUUUURRRRRRRRDRRRR,4xLLLLLLLUUUUUUUUUUURR',
      '3xRUUUU,40UUU,3fLUUUURU,1tLLLLD,24RDDDD,42RRRRU,27LDDDD,2lDDD,0dLLLLLLLLLLLLDDDD,2iDDDLDDLLLLLUUU,48DDLLLLLDLLLLLLL,31UURUUULLDLLLLLLDDDRDD,00DDDDDDDRDD,0mLLLLLLDDDDLD,4oRRRRRRURRRRRUURUUURUUUUULLLLDLLLLLLDDDDDDDD,33DDDDDDLLLLL',
      '0dDDDDDDDDD,4zLUUUUU,4bURRRRRRR,3kUUUUUU,0uRDDDDDDDR,38UUU,1bRRRD,3nUUUURU,1rDRDDLD,2jLDDDRRU,50ULUUUUURUUUUUU,32DDDRDDDLLLLULLLLLL,1pLUURRRRRDDD,5aLLLLLLLLUUU,1uUUULLLLLLLLLDDDDDDDD,4pRURRRRRRRUUUUURURUUUUULLLLLLLLLLLDDDDDDDDD',
      '0dDDDDD,4oRRRR,4aRRRRRDR,1gULLLU,0kDLLL,2sDRRRRRRR,1oDDRRRRUULL,25LLU,0tRDRDDDD,1aRRRRRDDDDLLLLL,04LLLLDDDDDR,2cDDDDRRRRRRDRDRRRRUUUU,52RRRRRRRRRRRRUUUUUULUU,43RDRRUUUUUUURUUULLL,0fRRRRURRRRRRRDDDDDDRDDDDDDD,45ULLLLLLLLUUURUULU',
      '5fLLLLLLLLL,52UUUUUU,0fRRRRR,3gDDLLLLLL,3tLLLLLLDLD,29LUULUL,4dUURURRRR,30ULUULULLL,26DLLLLL,24LLLU,2sUUUURRDRRRD,1iUULLLLLDLLLLLLDDD,4fRRRRRRRRUUUUL,54UUUUURURRRRRRDRRUURUULUUL,51LLLLLLLLLLD,2pUUUUUULLLLLLLLLLLLLDDDDDDRDDDDDDD',
      '4uLLLLLLUUR,0jLLLLDDDDD,4iULLLLLD,4bRUULUURU,38RRRRRRD,19DRDDLD,2uRUUU,2wRRRRUUUUL,1dRDRD,1rDRDR,5fLLLLLLLLLLLLL,2jLUUULL,0pLLLLLDLLLLDDDR,3iUUUUUUUUURRRRRRRRRRRRDDDDDDDDDDDLLLUULLLLLLUL,4eRRRDRRRRRRUUUUUUUUUUUU,0zRRRRDDDDDDDDL',
      '4lUUUUUUURU,4kLULLLD,0aLDLDLLLLL,0uDRRRRRR,27DDD,3rLLLL,39RU,1mRRRRRRRUURURUR,2pDDDDDDDLLLL,46UUUUUUURURURU,41LUUURURRDD,08LLLLLLLLDDDDDDD,4fLLUUUUURURRRRDDD,21LDDDDDDDRRRRRUR,52UUUUURUUUUUUURRRRRR,3jDDDDRRRRRRRURRRRUUUUUUURUUU',
      '0qLDDDDL,50UUUUUULLL,0oLLLLLLLL,1dLDLDDL,1bLLL,17DRRRD,4aUUUUURRD,2rDRRRDDLLL,3lLL,2jDDLDLD,42RURURRDDDL,52RRRRRRRRRRRRRUUUUUUUUUU,4oRURRRRRRRURU,39URUURURUR,2uLUULLLUUUUURRRRRRRRRRRRRDDLDDD,4qRRRRRRRRRUUUUULLLUURURUULLLLLLLLLU'
    ]
  };

  const F_COL = ['#ff2d2d', '#16c447', '#2f6bff', '#ffe135', '#ff8f1f', '#25d9f0', '#ff3fd0', '#a3162c', '#b44bf2', '#f4f4f4', '#8d95a3', '#b8f02a', '#d4a86a', '#5a4ff0', '#12b8a0', '#ffa8e6'];
  const F_PACKS = [
    { name: 'Regular', sub: '5 x 5 · easy flows', size: 5, hue: 140 },
    { name: 'Regular', sub: '6 x 6 · a little more room', size: 6, hue: 170 },
    { name: 'Regular', sub: '7 x 7 · things get crowded', size: 7, hue: 200 },
    { name: 'Regular', sub: '8 x 8 · plan ahead', size: 8, hue: 225 },
    { name: 'Regular', sub: '9 x 9 · tangled paths', size: 9, hue: 255 },
    { name: 'Extreme', sub: '10 x 10 · for flow veterans', size: 10, hue: 285 },
    { name: 'Extreme', sub: '11 x 11 · no free cells', size: 11, hue: 315 },
    { name: 'Extreme', sub: '12 x 12 · serious business', size: 12, hue: 340 },
    { name: 'Mania', sub: '13 x 13 · huge boards', size: 13, hue: 10 },
    { name: 'Mania', sub: '14 x 14 · the full grid', size: 14, hue: 35 }
  ].map(p => ({ ...p, name: `${p.name} ${p.size}x${p.size}`, items: (F_DATA[p.size] || []) })).filter(p => p.items.length);
  const fCache = new Map();
  function fPuzzle(pi, li) {
    const key = pi * 1000 + li;
    if (fCache.has(key)) return fCache.get(key);
    const P = F_PACKS[pi], s = P.items[li], W = P.size, paths = [];
    s.split(',').forEach(t => {
      let c = parseInt(t.slice(0, 2), 36);
      const p = [c];
      for (const ch of t.slice(2)) { c += ch === 'U' ? -W : ch === 'D' ? W : ch === 'L' ? -1 : 1; p.push(c); }
      paths.push(p);
    });
    const res = { W, H: W, sol: paths, ends: paths.map(p => [p[0], p[p.length - 1]]) };
    fCache.set(key, res);
    return res;
  }
  function fThumb(pi, li, size) {
    const p = fPuzzle(pi, li), c = document.createElement('canvas'), W = p.W;
    c.width = c.height = size;
    const x = c.getContext('2d'), cs = size / W;
    x.fillStyle = '#0d0d16'; x.fillRect(0, 0, size, size);
    x.lineCap = 'round'; x.lineJoin = 'round';
    p.sol.forEach((path, k) => {
      x.strokeStyle = F_COL[k]; x.lineWidth = cs * .42; x.beginPath();
      path.forEach((i, j) => { const px = (i % W + .5) * cs, py = ((i / W | 0) + .5) * cs; j ? x.lineTo(px, py) : x.moveTo(px, py); });
      x.stroke();
      x.fillStyle = F_COL[k];
      p.ends[k].forEach(i => { x.beginPath(); x.arc((i % W + .5) * cs, ((i / W | 0) + .5) * cs, cs * .3, 0, 7); x.fill(); });
    });
    return c;
  }
  const FLOW_CSS = hubCss('flow-free', '#2f6bff', '#1f54d6') + `
.gm-flow-free .pk-art{background:#0d0d16!important}
.gm-flow-free .pk-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:6px}
.gm-flow-free .g-canvas{background:#0b0b12;border-radius:14px;box-shadow:0 22px 44px -24px rgba(10,10,40,.8),0 0 0 2px #1c1c2c}
.gm-flow-free .lb:has(.lb-t){background:#0d0d16}
.gm-flow-free .lb-t canvas{image-rendering:auto;opacity:.9}
`;
  Ameplay.register({
    id: 'flow-free',
    title: 'Flow Free',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' solved',
    width: 860,
    blurb: 'Connect matching colours with pipes and fill every square of the board. Pipes break when crossed.',
    help: 'Drag from a dot to draw a pipe · cross another pipe to break it · fill the whole board · <kbd>Z</kbd> undo · <kbd>H</kbd> hint · <kbd>R</kbd> restart · keyboard: arrows move, <kbd>Space</kbd> grabs and drops',
    icon: ICON('<circle cx="14" cy="14" r="6" fill="currentColor"/><circle cx="50" cy="50" r="6" fill="currentColor"/><circle cx="50" cy="14" r="6" fill="currentColor"/><circle cx="14" cy="50" r="6" fill="currentColor"/><path d="M14 20v14a10 10 0 0 0 10 10h20"/><path d="M50 20v6a8 8 0 0 1-8 8H30"/>'),
    tint: '#2f6bff',
    css: FLOW_CSS,
    mount(root, api) {
      const snd = makeSnd(api);
      const save = api.load() || {};
      save.done = save.done || {}; save.hints = save.hints == null ? 5 : save.hints; save.earn = save.earn || 0;
      const persist = () => api.save(save);
      const keyOf = (p, l) => p * 1000 + l;
      const solvedCount = () => Object.keys(save.done).length;
      const packDone = pi => { let d = 0; for (let i = 0; i < F_PACKS[pi].items.length; i++) if (save.done[keyOf(pi, i)]) d++; return d; };
      const nextOpen = () => { for (let p = 0; p < F_PACKS.length; p++) { if (p && packDone(p - 1) < 8) break; for (let i = 0; i < F_PACKS[p].items.length; i++) if (!save.done[keyOf(p, i)]) return [p, i]; } return [0, 0]; };
      const starsOf = d => d ? (d.perfect ? 3 : d.m <= d.f * 1.6 ? 2 : 1) : 0;
      const hub = makeHub(api, root, {
        title: 'Flow Free', blurb: 'Join every pair of dots with a pipe. Cover all the squares and do it in as few moves as you can.',
        packs: F_PACKS.map(p => ({ name: p.name, sub: p.sub, n: p.items.length, hue: p.hue })),
        packLock: pi => pi && packDone(pi - 1) < 8 ? `Solve 8 in ${F_PACKS[pi - 1].name}` : '',
        packArt: pi => `<img alt="" src="${fThumb(pi, 0, 160).toDataURL()}">`,
        thumb: (pi, li) => fThumb(pi, li, 120),
        info: (pi, li) => { const d = save.done[keyOf(pi, li)]; return { done: !!d, stars: starsOf(d), thumb: !!d, sub: '', cur: save.last && save.last[0] === pi && save.last[1] === li }; },
        resume: () => { const [p, i] = save.last && !save.done[keyOf(save.last[0], save.last[1])] ? save.last : nextOpen(); return { label: `Continue · ${F_PACKS[p].name} #${i + 1}`, go: () => open(p, i) }; },
        open: (p, i) => open(p, i)
      });

      const scr = el('div', 'gscreen'); scr.hidden = true;
      scr.innerHTML = `<div class="top"><button type="button" class="g-btn ghost sm" data-a="levels">${I_GRID}Levels</button><div class="nm"><span class="ttl">Flow</span><small class="sub"></small></div><div class="g-hud">${stat('Flows', '0/0', 'fl')}${stat('Moves', '0', 'mv')}${stat('Best', '–', 'bs')}${stat('Pipe', '0%', 'pp')}</div></div>`;
      const Z = 720;
      const { canvas, ctx, toLocal } = api.canvas(Z, Z, scr);
      canvas.style.touchAction = 'none';
      const tools = el('div', 'tools', `<button type="button" class="g-btn ghost sm" data-a="undo">${I_UNDO}Undo</button><button type="button" class="g-btn ghost sm" data-a="hint">${I_BULB}Hint<span class="n"></span></button><button type="button" class="g-btn ghost sm" data-a="reset">${I_RESET}Restart</button>`);
      scr.append(tools); root.append(scr);
      const $ = s => scr.querySelector(s);
      const flV = $('.fl .v'), mvV = $('.mv .v'), bsV = $('.bs .v'), ppV = $('.pp .v'), ttl = $('.ttl'), sub = $('.sub'), undoB = $('[data-a="undo"]'), hintN = $('[data-a="hint"] .n');

      const fx = particles();
      let pi = 0, li = 0, P, W, N, cs, paths, owner, vis, dotAt, moves = 0, lastC = -1, hist = [], solved = false, winT = -1, perfect = false;
      let act = -1, pos = null, changed = false, snap = null, rings = [], pulse = [], kb = null, hintFlash = [], time = 0, cutFlash = [], hinted = false;

      const colorOf = c => F_COL[c];
      const complete = c => { const p = paths[c]; return p.length > 1 && dotAt[p[p.length - 1]] === c; };
      const flows = () => { let k = 0; for (let c = 0; c < paths.length; c++) if (complete(c)) k++; return k; };
      const covered = () => { let k = 0; for (let c = 0; c < paths.length; c++) k += paths[c].length; return k; };
      function rebuild() {
        owner.fill(-1);
        paths.forEach((p, c) => p.forEach(i => { owner[i] = c; }));
      }
      function hud() {
        const f = flows(), cv = covered();
        flV.textContent = `${f}/${paths.length}`; mvV.textContent = moves;
        const d = save.done[keyOf(pi, li)];
        bsV.textContent = d ? d.m : '–';
        ppV.textContent = Math.round(cv / N * 100) + '%';
        undoB.disabled = !hist.length || solved;
        hintN.textContent = save.hints;
        api.score(solvedCount() || '—');
      }
      function open(p, i) {
        pi = p; li = i; P = fPuzzle(p, i); W = P.W; N = W * W; cs = Z / W;
        paths = P.ends.map(e => []); owner = new Int8Array(N).fill(-1); vis = paths.map(() => 0); dotAt = new Int8Array(N).fill(-1);
        P.ends.forEach(([a, b], c) => { dotAt[a] = c; dotAt[b] = c; });
        moves = 0; lastC = -1; hist = []; solved = false; winT = -1; perfect = false; hinted = false; act = -1; pos = null; rings = []; pulse = []; hintFlash = []; fx.list.length = 0; kb = null; cutFlash = [];
        save.last = [p, i]; persist();
        ttl.textContent = `${F_PACKS[p].name} · #${i + 1}`;
        sub.textContent = `${P.ends.length} flows`;
        hub.hide(); scr.hidden = false; scr.style.animation = 'none'; void scr.offsetWidth; scr.style.animation = ''; reveal(scr);
        hud(); snd.resume();
      }
      function toHub() { scr.hidden = true; hub.show(pi); }
      const copyPaths = () => paths.map(p => p.slice());
      function begin(cell) {
        if (solved || winT >= 0) return false;
        const c = dotAt[cell] >= 0 ? dotAt[cell] : owner[cell];
        if (c < 0) return false;
        snap = { paths: copyPaths(), moves, lastC };
        changed = false;
        if (dotAt[cell] >= 0) {
          const old = paths[c];
          if (old.length !== 1 || old[0] !== cell) changed = true;
          if (old.length > 1) snd.noise(.08, .04, 1200, 500, 1.5);
          paths[c] = [cell];
          snd.tone(snd.NOTE(snd.pent(c) + 12), .14, 'sine', .08, 0);
          pulse.push({ cell, c, t: 0 });
        } else {
          const idx = paths[c].indexOf(cell);
          if (idx < paths[c].length - 1) { paths[c].length = idx + 1; changed = true; }
        }
        act = c; rebuild(); hud();
        return true;
      }
      function step(nx) {
        const c = act, p = paths[c], head = p[p.length - 1];
        if (p.length > 1 && nx === p[p.length - 2]) { p.pop(); owner[head] = -1; changed = true; snd.tone(snd.NOTE(snd.pent(p.length)), .04, 'sine', .035, 0); return true; }
        if (complete(c)) return false;
        const hx = head % W, hy = (head / W) | 0, nxx = nx % W, nyy = (nx / W) | 0;
        if (Math.abs(hx - nxx) + Math.abs(hy - nyy) !== 1) return false;
        const di = dotAt[nx];
        if (di >= 0 && di !== c) return false;
        if (di === c && nx === p[0]) return false;
        if (owner[nx] === c) {
          const idx = p.indexOf(nx);
          for (let k = idx + 1; k < p.length; k++) owner[p[k]] = -1;
          p.length = idx + 1; changed = true;
          return true;
        }
        if (owner[nx] >= 0) {
          const d = owner[nx], q = paths[d], idx = q.indexOf(nx);
          const cutCells = q.slice(idx);
          for (const i of cutCells) { owner[i] = -1; cutFlash.push({ cell: i, c: d, t: 0 }); }
          q.length = idx;
          snd.noise(.14, .1, 2600, 400, 2); snd.tone(190, .12, 'square', .045, 90);
          fx.burst((nx % W + .5) * cs, ((nx / W | 0) + .5) * cs, 8, [colorOf(d)], 120, .45, 3, 100);
        }
        p.push(nx); owner[nx] = c; changed = true;
        if (di === c) {
          snd.arp([snd.pent(c), snd.pent(c + 2), snd.pent(c + 4)], .05, 'sine', .07, .4);
          rings.push({ cell: nx, c, t: 0 });
          fx.burst((nx % W + .5) * cs, ((nx / W | 0) + .5) * cs, 10, [colorOf(c), '#ffffff'], 150, .6, 3.5, 60);
        } else snd.tone(snd.NOTE(snd.pent(p.length) + 12), .05, 'sine', .04, 0);
        return true;
      }
      function moveTo(cell) {
        if (act < 0) return;
        let guard = 0;
        for (;;) {
          const p = paths[act], head = p[p.length - 1];
          if (head === cell || guard++ > 60) break;
          const hx = head % W, hy = (head / W) | 0, tx = cell % W, ty = (cell / W) | 0, dx = tx - hx, dy = ty - hy;
          let nx;
          const alt = [];
          if (Math.abs(dx) >= Math.abs(dy)) { if (dx) alt.push(head + Math.sign(dx)); if (dy) alt.push(head + Math.sign(dy) * W); }
          else { if (dy) alt.push(head + Math.sign(dy) * W); if (dx) alt.push(head + Math.sign(dx)); }
          let ok = false;
          for (nx of alt) { if (step(nx)) { ok = true; break; } }
          if (!ok) break;
          if (complete(act)) break;
        }
        hud();
      }
      function finish() {
        if (act < 0) return;
        const c = act; act = -1; pos = null; if (kb) kb.drawing = -1;
        if (changed) {
          hist.push(snap); if (hist.length > 100) hist.shift();
          if (paths[c].length > 1) { if (lastC !== c) moves++; lastC = c; }
          if (!complete(c)) snd.tone(220, .08, 'sine', .03, 180);
        }
        snap = null; changed = false;
        hud(); check();
      }
      function check() {
        if (solved) return;
        if (flows() === paths.length && covered() === N) {
          solved = true; winT = 0; perfect = !hinted && moves <= paths.length;
          const k = keyOf(pi, li), old = save.done[k];
          save.done[k] = { m: old ? Math.min(old.m, moves) : moves, f: paths.length, perfect: perfect || (old && old.perfect) || false };
          if (!old) { save.earn++; if (save.earn % 3 === 0) { save.hints = Math.min(12, save.hints + 1); } }
          persist(); hud();
          snd.fanfare(); if (perfect) snd.arp([84, 88, 91, 96], .07, 'sine', .06, .8);
          api.submit(solvedCount());
          for (let t = 0; t < 5; t++) api.timeout(() => fx.burst(Z * (.15 + Math.random() * .7), Z * (.2 + Math.random() * .5), 28, F_COL, 320, 1.4, 5, 380), t * 220);
          api.timeout(() => {
            if (!solved) return;
            const nxt = li + 1 < F_PACKS[pi].items.length ? [pi, li + 1] : (pi + 1 < F_PACKS.length && packDone(pi) >= 8 ? [pi + 1, 0] : null);
            const st = starsOf(save.done[k]);
            api.overlay({
              kicker: `${F_PACKS[pi].name} · #${li + 1}`, title: perfect ? 'Perfect!' : 'Level complete', text: perfect ? 'Every flow drawn in a single move.' : `You need ${paths.length} moves for a perfect.`,
              stats: [['Moves', moves], ['Flows', paths.length], ['Stars', '★'.repeat(st) + '☆'.repeat(3 - st)]],
              button: nxt ? 'Next level' : 'Levels', secondary: nxt ? 'Levels' : null,
              onAction: () => nxt ? open(nxt[0], nxt[1]) : toHub(), onSecondary: toHub
            });
          }, 1900);
        }
      }
      function undo() {
        if (solved || !hist.length) return;
        const s = hist.pop();
        paths = s.paths; moves = s.moves; lastC = s.lastC; rebuild();
        vis = paths.map(p => Math.min(p.length, 1));
        snd.tone(330, .09, 'triangle', .06, 220); hud();
      }
      function reset() {
        if (solved) return;
        if (!paths.some(p => p.length)) return;
        snap = { paths: copyPaths(), moves, lastC };
        hist.push(snap);
        paths = P.ends.map(() => []); rebuild(); moves = 0; lastC = -1; snd.noise(.3, .06, 2000, 300, 1); hud();
      }
      function hint() {
        if (solved || act >= 0) return;
        if (save.hints <= 0) { api.toast('No hints left. Solve more levels to earn another.'); return; }
        const todo = [];
        P.sol.forEach((s, c) => { const p = paths[c]; if (!(p.length === s.length && p.every((v, i) => v === s[i]) || p.length === s.length && p.every((v, i) => v === s[s.length - 1 - i]))) todo.push(c); });
        if (!todo.length) return;
        const c = todo.find(k => paths[k].length < 2) ?? todo[0];
        snap = { paths: copyPaths(), moves, lastC }; hist.push(snap);
        const s = P.sol[c];
        for (const i of s) {
          const d = owner[i];
          if (d >= 0 && d !== c) { const q = paths[d], idx = q.indexOf(i); for (const k of q.slice(idx)) owner[k] = -1; q.length = idx; }
        }
        paths[c].forEach(i => { owner[i] = -1; });
        paths[c] = s.slice(); rebuild();
        save.hints--; persist();
        moves++; lastC = c; hinted = true;
        hintFlash.push({ c, t: 0 });
        snd.arp([79, 84, 88], .06, 'sine', .07, .35);
        hud(); check();
      }

      const cellOf = e => {
        const p = toLocal(e);
        pos = p;
        const x = Math.floor(p.x / cs), y = Math.floor(p.y / cs);
        return x >= 0 && y >= 0 && x < W && y < W ? y * W + x : -1;
      };
      api.on(canvas, 'pointerdown', e => {
        if (e.button) return;
        snd.resume();
        const cell = cellOf(e);
        if (cell < 0) return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        begin(cell);
      });
      api.on(canvas, 'pointermove', e => {
        const cell = cellOf(e);
        if (act >= 0 && cell >= 0) moveTo(cell);
      });
      api.on(window, 'pointerup', finish);
      api.on(window, 'pointercancel', finish);
      press(api, scr, '[data-a]', b => {
        api.sfx('tap');
        const a = b.dataset.a;
        if (a === 'levels') toHub(); else if (a === 'undo') undo(); else if (a === 'hint') hint(); else if (a === 'reset') reset();
      });
      api.on(window, 'keydown', e => {
        if (scr.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key.toLowerCase();
        if (k === 'z') { undo(); return; }
        if (k === 'h') { hint(); return; }
        if (k === 'r') { reset(); return; }
        const dirs = { arrowup: -W, arrowdown: W, arrowleft: -1, arrowright: 1, w: -W, s: W, a: -1, d: 1 };
        if (k in dirs) {
          e.preventDefault();
          kb = kb || { cell: Math.floor(N / 2), drawing: -1 };
          const cx = kb.cell % W, cy = (kb.cell / W) | 0;
          const nx = k === 'arrowleft' || k === 'a' ? cx - 1 : k === 'arrowright' || k === 'd' ? cx + 1 : cx, ny = k === 'arrowup' || k === 'w' ? cy - 1 : k === 'arrowdown' || k === 's' ? cy + 1 : cy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= W) return;
          const cell = ny * W + nx;
          if (kb.drawing >= 0 && act >= 0) { moveTo(cell); const h = paths[act]; kb.cell = h[h.length - 1]; if (complete(act)) finish(); }
          else kb.cell = cell;
        } else if (k === ' ' || k === 'enter') {
          e.preventDefault();
          kb = kb || { cell: Math.floor(N / 2), drawing: -1 };
          if (act >= 0) { finish(); kb.drawing = -1; } else if (begin(kb.cell)) kb.drawing = act;
        }
      });

      function drawPath(c, alpha, wid) {
        const p = paths[c];
        if (p.length < 1) return;
        const v = vis[c], full = Math.floor(v), frac = v - full;
        ctx.strokeStyle = colorOf(c); ctx.lineWidth = wid; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha = alpha;
        ctx.beginPath();
        const pt = i => [(p[i] % W + .5) * cs, ((p[i] / W | 0) + .5) * cs];
        let a = pt(0); ctx.moveTo(a[0], a[1]);
        const n = Math.min(p.length, Math.max(1, full));
        for (let i = 1; i < n; i++) { a = pt(i); ctx.lineTo(a[0], a[1]); }
        if (n < p.length && frac > 0 && n >= 1) { const b = pt(n), l = pt(n - 1); ctx.lineTo(l[0] + (b[0] - l[0]) * frac, l[1] + (b[1] - l[1]) * frac); }
        else if (p.length === 1) ctx.lineTo(a[0] + .01, a[1]);
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      function draw(dt) {
        time += dt;
        ctx.clearRect(0, 0, Z, Z);
        ctx.fillStyle = '#0b0b12'; ctx.fillRect(0, 0, Z, Z);
        const wp = winT >= 0 ? winT : -1;
        for (let c = 0; c < paths.length; c++) {
          const tgt = paths[c].length;
          vis[c] = vis[c] < tgt ? Math.min(tgt, vis[c] + dt * 80) : tgt;
        }
        for (let c = 0; c < paths.length; c++) {
          const col = colorOf(c);
          ctx.fillStyle = col; ctx.globalAlpha = wp >= 0 ? .28 : .2;
          paths[c].forEach(i => ctx.fillRect((i % W) * cs + 1, ((i / W) | 0) * cs + 1, cs - 2, cs - 2));
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = '#2b2b42'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k <= W; k++) { ctx.moveTo(k * cs, 0); ctx.lineTo(k * cs, Z); ctx.moveTo(0, k * cs); ctx.lineTo(Z, k * cs); }
        ctx.stroke();
        for (const f of cutFlash) { f.t += dt; }
        cutFlash = cutFlash.filter(f => f.t < .4);
        for (const f of cutFlash) { ctx.fillStyle = colorOf(f.c); ctx.globalAlpha = .5 * (1 - f.t / .4); ctx.fillRect((f.cell % W) * cs, ((f.cell / W) | 0) * cs, cs, cs); ctx.globalAlpha = 1; }
        const bounce = wp >= 0 ? 1 + Math.sin(Math.min(wp, .6) / .6 * Math.PI) * .12 : 1;
        for (let c = 0; c < paths.length; c++) {
          const hf = hintFlash.find(h => h.c === c);
          drawPath(c, 1, cs * .34 * bounce * (c === act ? 1.08 : 1));
          if (hf) { ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 22 * (1 - hf.t / .9); drawPath(c, .9 * (1 - hf.t / .9), cs * .34); ctx.restore(); }
        }
        hintFlash.forEach(h => { h.t += dt; }); hintFlash = hintFlash.filter(h => h.t < .9);
        P.ends.forEach(([a, b], c) => {
          const done = complete(c), col = colorOf(c);
          for (const i of [a, b]) {
            const x = (i % W + .5) * cs, y = ((i / W | 0) + .5) * cs;
            const pu = pulse.find(q => q.cell === i);
            let r = cs * .31 * (pu ? 1 + Math.sin(Math.min(1, pu.t / .25) * Math.PI) * .25 : 1);
            if (!done && c !== act) r *= 1 + Math.sin(time * 3 + c) * .03;
            ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = cs * (done ? .3 : .22) + (c === act ? cs * .25 : 0);
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
            ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(x - r * .28, y - r * .3, r * .4, 0, 7); ctx.fill();
          }
        });
        pulse.forEach(q => { q.t += dt; }); pulse = pulse.filter(q => q.t < .35);
        for (const r of rings) {
          r.t += dt;
          const x = (r.cell % W + .5) * cs, y = ((r.cell / W | 0) + .5) * cs, k = r.t / .6;
          ctx.strokeStyle = colorOf(r.c); ctx.globalAlpha = Math.max(0, 1 - k); ctx.lineWidth = cs * .08;
          ctx.beginPath(); ctx.arc(x, y, cs * (.3 + k * .9), 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
        }
        rings = rings.filter(r => r.t < .6);
        if (act >= 0 && pos) {
          ctx.fillStyle = colorOf(act); ctx.globalAlpha = .28;
          ctx.beginPath(); ctx.arc(pos.x, pos.y, cs * .8, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        }
        if (kb && !scr.hidden) {
          const x = (kb.cell % W) * cs, y = ((kb.cell / W) | 0) * cs;
          ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = .55 + Math.sin(time * 6) * .25; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, cs - 6, cs - 6); ctx.globalAlpha = 1;
        }
        if (wp >= 0 && wp < 1.8) {
          const k = wp / 1.8;
          ctx.fillStyle = `rgba(255,255,255,${.2 * Math.sin(k * Math.PI)})`; ctx.fillRect(0, 0, Z, Z);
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
