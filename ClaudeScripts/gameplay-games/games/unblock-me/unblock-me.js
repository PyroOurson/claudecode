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
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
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

  const U_DATA = [
    '2:bba....fa....faRRcgiid.cg.hd....hdee',
    '2:.h.gg..h.dd..hRRf.bcccf.b..af.beea..',
    '2:.cakk.dcallbd.aRRbjeei..j.fi..ggfihh',
    '2:e....ieg.hhibgcRRfbjcd.f.jcdkf.aadk.',
    '2:ggg......a...RRa..fd.hhhfdbbccfdee..',
    '2:.ggg.....bb...RRi.cddfi.c.ef..hhefaa',
    '3:cclbeekklb..j.RR.ajh..gajhiigaff.ddd',
    '3:k.iiiak..ggaRR.j..bbfj..ddfjce..hhce',
    '3:..lcggbblc..fRRa..fhhaiif.jjed.kk.ed',
    '3:lc.ffflcdd.i.ehRRi.ehb.kg.hbjkgaabjk',
    '3:abbhffam.hkkamRRdljjggdlii.e...cce..',
    '3:e.dddkecc..k.RRg.jhffg.jh.bga.iib.a.',
    '3:..ccee.hlkk.jhlRRaj..bgajiibgaff.ddd',
    '3:hhi.ddc.iffjceRRkj.e.bk.gg.b.....baa',
    '3:...kkkd..hh.d.RR.iffgc.ieegcaj.bbcaj',
    '3:ff.d....kdeel.kRRjlckbbjac.ggga.iihh',
    '3:hhg.kkd.g.ccdRRb.ali.bealiffeal.jjj.',
    '3:a.kbbba.k.ggRRei..hheif.dd.ifc.jj..c',
    '4:jbiiihjbcc.hRRlg..edlg.fedlgkf..aakf',
    '4:bbjj..allhh.aRRe..aggeddff.c.i.kkc.i',
    '4:.cc.kkgiidf.gRRdfeghjj.ebh....b.aaa.',
    '4:bfff..b...aaRRd..hccdekhiijek.ggje..',
    '4:dgg...d..aa.RRc.....c..h.fc..h.feebb',
    '4:...ccc.hh..ejRRd.ejggdffbaklllbakii.',
    '4:..ccc..kke.gdRRe.gdjj.iibahfffbahll.',
    '4:..ddgg.mmmlljecRRajecbkajiibka.hhfff',
    '4:.hcckkgh.diigRRdf.g.jjf.b.e...b.eaaa',
    '4:lee.hhldd.bbc.RRkgci..kgcijj.gaa.fff',
    '4:..eee.hh.i.dbRRi.db.ggaa.j.ccc.j..ff',
    '4:ihhh.aiff..akRRj.dkbbjcd..ejc...egg.',
    '5:iijg..eejg..hRRga.hdk.af.dkccf.d..bb',
    '5:..agg.iiac..RRac.djh.bbdjh.kkkee.ff.',
    '5:..ahhhb.akkdbRR..dejj.g.e.ffgi.cc..i',
    '5:.bbbfjeea.fjRRa...gccd..g..diihh.dkk',
    '5:e..biieggb.deRR..dafchhkafc..k...jjj',
    '5:.i.deeji.d..jRRd.a..bb.ahff...h.ggcc',
    '5:ca.bbbcaefjjRRefd...efd.hi....higg..',
    '5:.hh.a...ddaeRRi..egkif..gkjfcc.kjfbb',
    '5:dffbm.dccbm..geRRakge.lakjj.lakiihhh',
    '5:ff...e.gg.jeRRdbj..kdb..ikcbaaikc.hh',
    '5:cabbbicaeediRR.fdgjk.f.gjk.f.g....hh',
    '5:a..eeeakkd.f.RRd.f.hh.jjgibbb.gi..cc',
    '6:a.gggbajj.ebRRf.e.hhfi..ccdi....di..',
    '6:k..ccck.fiieRRfd.ebhhdggba.....a.jj.',
    '6:...fa....faghRRf.ghcbb...c.ee....dd.',
    '6:b.aiiib.allhRR..kheccdkgejjd.gff.dmm',
    '6:bb.hh.a..iigaRRe.gaffedd.jjcl..kkcl.',
    '6:j.eiiij.effhRR..ahdd.kalgcck.lg..kbb',
    '6:.e..ccfe.giifRRg.h.lbddh.lbkkkjjb.aa',
    '6:..ggafhh.cafRRec...jeckk.jdbb..jdii.',
    '6:.c.f...c.f.iRR.f.ih.bb.gh.eeag..dda.',
    '6:.gg.jjd..ccadhfRRamhfbeamllbe.mkkiii',
    '6:..alllc.a.bbc.RR.idd.e.ifjjekhfggekh',
    '6:bldfffbldeaaRRke.hcckejh.ii.j...gg..',
    '7:..ccjjgg.fe.aRRfedabbhhda.......ii..',
    '7:....f...ggf...RRf.ceddd.ce.a..ce.abb',
    '7:iddae.i..ae.RRga.fbjghhfbjgll..cc.kk',
    '7:..d.hhggd..jRRk.cjeikac.ei.aff.i.abb',
    '7:ddda.....abbcRR..icllffikhjeeekhjgg.',
    '7:.bb.e..dd.ei.cRReihcggg.hc.j.fhaaj.f',
    '6:h.cccah.bffaRRbeg.dd.eg.iije....j...',
    '6:aceebbach.jjRRhg.f...gif.ddgi...kkk.',
    '6:g.cfffg.cdd..RR.aejhhiaejbbi.lkk.i.l',
    '6:giecddgiec..RRec..faa...f..hh.jjbb..',
    '6:ed..cced.ii..RRga..bbga....ghhjjff..',
    '7:..keee..kccjdRRb.jdhhbaafggg..fii...',
    '7:gajjj.ga.bbhRRdkfh.edkfhcedk..cii...',
    '7:jddiigj.bbhgjRReh.c.fekkclf....laaa.',
    '7:...icc...i..RR.ia.edbba.edgg...hh.ff',
    '7:bbl.cc..lhhagRRieagk.ieagkff...ddjjj',
    '7:..aiii..ad..bRRdkhbccdkhejj..geff..g',
    '7:gg.jjac.f..achfRRakh.bd.keebd.klliii',
    '7:.aadgg.hhdk.lRRbk.leebccl..iif.jj..f',
    '7:ee.bb.gghj..RRhjf.ac.jf.ac.dd..iii..',
    '7:...ii....ckkRR.c.dhjabbdhjafffeea.gg',
    '8:.ebff..eb.iiRRb..gjj...gc.hhh.c.ddaa',
    '8:..jii.ffj....RRga..e.ga.hebgddhebcc.',
    '8:...dddc..abbcRRa.kffll.kjhieeejhigg.',
    '8:iggbb.i.eejaidRRjafdlkhhf.lk..ccc...',
    '8:bb.hffajjh..a.RRdka.ggdk...eiicc.e..',
    '8:....fe.dd.fe.cRRf.gchhhigc.a.ig..abb',
    '8:.abbbkla.iiklRRh.gjfdhcgjfdhcg..dee.',
    '8:.ffaiibb.adcRR..dce.gghhe..jj.e.kk..',
    '8:chidddchibbkRR.a.kjllaffj..eee...gg.',
    '8:i..bhhif.bjjifaRRmcca.lmed..lkedgggk',
    '9:..eff.ggeikj.RRikjadbilladb.hh.dcc..',
    '9:kmabggkmabeek..RRj.cllijhc..ifhddd.f',
    '9:hhj.....jiikRR.dakegfda.egfdcc.gbb..',
    '9:j.e.ddj.ec..RRec...aac..hi.ff.higgbb',
    '9:ifabhhifabjjiRR.lm.dcclmed...keggg.k',
    '9:...deej..d..jRRd.a..bb.ahi.ff.higgcc',
    '9:k..jjjk.ebffRReb.hgddb.hg..cci.aa..i',
    '9:..ffdicc..di..RRdi.eaaa..e..hh.ebbgg',
    '9:eei.bbggikf.RR.kf.ac.k.hacdd.h.jjj..',
    '9:jdiii.jd.aa.RRek.ghhek.gfbbb..f..cc.',
    '10:k...jjk.egffRReg..d.ehh.dbccci.baa.i',
    '10:dc.hjjdcah..RRah.beea..bi.....iff.gg',
    '10:..jgggd.j.aedRR.ae...chhiffc..i..cbb',
    '10:acjee.acjd..RRjd.i...bbifff....hhgg.',
    '10:..abbb..adeeRR.df.gccdfkg.jiikhhj...',
    '10:b.eee.baa.igRRd.igccd.....jhh...j.ff',
    '10:beee..b.cdaaRRcdkgjj.dkg..i.hh..iff.',
    '10:.diill.d.aa.RRkgebj.kgebj..gcchh..ff',
    '10:..jj....hkkiRRhdaiegfda.egfdcc.gbb..',
    '10:bhhh..bkkdj.RR.dj.e..dcce.aiigffa..g',
    '11:hfaiiihfadeeRR.dmgllbbmgj.kkk.j..cc.',
    '11:...ff...jchhRRjc.....cd.egiidaeg.bba',
    '11:ij.addij.aefRRgaef..ghh.b.gll.bcckk.',
    '11:..eeecggja.cRRjah.dffahkd..iikbb....',
    '11:..bajjf.baddfRRaie.kg.ie.kg.cc.k..hh',
    '11:cc..hgff..hgbRR.hjbiaaajbi.d.j.i.dee',
    '11:ddgg..lmm.bblRRhkfci.hkfci.jjfcaaeee',
    '11:hd.ggghd.iaaeRRi..ebbff...kjjj..k.cc',
    '11:c..fhhc..f..RR.f.a.bb.gaeiddg.eijjkk',
    '11:ghicc.ghi...RRia.ebffadebjjad.......',
    '12:....ff..hcjjRRhcb.aidcbkaidggk.iee..',
    '12:i.egg.i.echh.RRca..j.caf.jdbbf.jd...',
    '12:ehllddehiij.eRR.jck.aggck.ab..fffb..',
    '12:.gggdakk..daRR.j.fbccj.fb.ijee..i.hh',
    '12:.kkcbb...cffRRdce.a.d.ehaijj.h.iggg.',
    '11:h..ccch.ff.aRRb.gaddbeg...jeii..je..',
    '11:..i.hhffijagkRRjagke.j...ebdd..ebcc.',
    '11:gl.djjgledk.RRedka..ebbaf..hh.fii.cc',
    '11:hicckkhi..g.h.RRgfb.ejjfb.ed..aaad..',
    '11:.ff.e..gg.ehbRR.ehbiccc.bi.a...i.add',
    '12:d.gggkd.jc.kRRjcae.hhcaei.ff..ibb...',
    '12:c..lllcbbeki.RRekiddae.hf.ajjhf...gg',
    '12:cjahh.cja...RRag.b.ddg.bi..g..ieeff.',
    '12:..ghhha.g.ddaRRf..ee.f..kjbbbikj.cci',
    '12:.ee.dh....dh.RR.dhcb.aaacbffjjcbiigg',
    '12:dd.bggll.bk.jeRRkajec..aj.ciia.hhfff',
    '12:.ggg.b..jjdbRRfid..kfihhakci..a.c.ee',
    '12:.eb.cc.eb.iiRRbg..fddg.hflkkkh.ljjaa',
    '13:i.jkhhi.jkff.RRka..e..ag.ebddg.ebcc.',
    '13:hkkkllheeeggRR.afbi..afbi..jddcc.j..',
    '13:.ddffh.aabjhRR.bj.ceelkkc..lggcii...',
    '13:.ccc.g.afiigdafRRkdhfjekbh.jekb..jll',
    '13:...hffgejhaagejRRdgi.mmdbi..ckblllck',
    '13:h.aiiih.adeeRR.d...llbbgjfkkkgjf.cc.',
    '13:gbbb..geedf.RRadfjccad.j..k.iihhk...',
    '13:iddd..igg.haRRc.haeecf....bfkkjjbf..',
    '13:bl.fffblaajhRRdejhccde....keii..kgg.',
    '14:.iii.h.cc..hjb.RRfjbkg.fedkg.fedkgaa',
    '14:f.eeelfddhalRR.ha.ggch.ki.cbbki..jj.',
    '14:chhdd.c..bffRRib...eibkj.eggkj..aa..',
    '14:bb.kkjii.flj.RRfl.ahhdeea..dggacc...',
    '14:cc.ffd.eekidRR.ki.abbjlla..jgga...hh',
    '14:...cc...bfhhRRbf..ddb..gejjj.ge.iiaa',
    '14:.bbb.gii..cg.aRRcg.adh..jfdh..jfdhee',
    '14:..ggffccc..jRRhe.jd.he..dbbeaadiiikk',
    '15:jjj...f..d.efRRdaeikkda.i.chhg..cbbg',
    '15:...bbb..aeejRRadfjgccdf.g.kdii..k.hh',
    '15:ii.aa.ee.jhkRR.jhkfggcddf..cbbf..ll.',
    '15:..kkk.bggd..bRRdjfcc.djfh.aiilh.aeel',
    '15:affc..ajjcb.RRhcb..ih....idgg..id.ee',
    '15:j..dd.j.iaeeRRiagc.hbagc.hbkk..hff..',
    '15:.kkkhj.effhjde.RRid.lc.ibglc.ibglcaa',
    '15:a.fggga.fekkiRRe..ijjddh.lbbbh.lcc..',
    '16:aabbk.gg.ek.iRRe.lijjffli..dcc...dhh',
    '16:h.iii.h..f.gRRjf.g..jfbb.ceea..cdda.',
    '16:.jjjbghee.bghakRRcfakd.cflkd.c.l.dii',
    '16:.ellkk.egaabRRgi.b...if.dccif.d.jjhh',
    '16:..bbb..ggj..RRej....ejiia.fddca.fhhc',
    '16:bbhhl.ii.elgRR.e.gaffcdda..cjja.kk..',
    '16:d.leeed.lcc..RRb..fhhbaafjgggk.jii.k',
    '16:.fhhkk.fdd.eRRba.e..bac.iggac.i..jjj',
    '16:.l.kkk.l.ff.RRjhebggjheba.dhcca.dii.',
    '17:bgkki.bgcfi.RRcfha...jha..dj....djee',
    '17:..cddd..c.ggRRb..aeebfhaikkfh.ijjf..',
    '17:.llee...bggfRRbk.fhhbk..cjiii.cjddaa',
    '17:.gggilhcc.ilhbjRRf.bjk.fedjk.fed.kaa',
    '17:djjig.d.aig.RRafec.hbfec.hbf.k...llk',
    '17:jhhca.jiicagRRfc.g.ef....edbb..edkk.',
    '17:fffia.gddia.gRRi.ehhc..ej.cbblj..kkl',
    '17:lleeidff.bidRR.b..jccaa.j..kggj..khh',
    '18:.kaaff.kcbhhRRcb.ej....ejii.dejgggd.',
    '18:kddgjhk.igjhRRi..mealllmeacc.m.ffbb.',
    '18:..fffklc...klcRRae.bbjaeg.hjiig.hjdd',
    '18:hjggaahjfkiiRRfk..e.fcc.e.ll.d..bb.d',
    '18:.g..ff.g.kkcRRjb.ci.jbaai.jhhhdd..ee',
    '17:bbddicjj.gicRR.g..laahh.l..feelkkf..',
    '17:.ddffall.mmakRR.hakicbh.kicbjjgg.eee',
    '17:.d.bb.ed.hhgeRRf.g..afcc..aiiijja...',
    '17:ajj.i.affki.RRek...dek.h.dbggh.dbcc.',
    '18:.j.ggg.jh.ciRRh.ciddh...keeb.akffb.a',
    '18:.hhhbaiff.baiRRj.dll.j.dk.ejcck.egg.',
    '18:.gccje.gakjeRRakfb..dhfb..dh..ii.h..',
    '18:ajjj..a..hff.RRh....dhggccd.ebkkiieb',
    '18:.hikkk.hi...RRig.ejj.g.efcc.baf.ddba',
    '18:.iffcc.i.dd.bRRg..b.hgeek.hjjak.h..a',
    '19:..eee...caagRRcdigkkjdi.b.jdhhbff...',
    '19:..bcccj.bklljRRk..eiffggeiaaad.hh..d',
    '19:..ceeeffch.gRR.h.g.aa.kkmjjbbdmlliid',
    '19:.iii...ff.ebRRhkebjjhk..a.dkcca.dgg.',
    '19:.iddff.i.ll.RRcbhak.cbhakjj..akggeee',
    '19:b.lllgb..hhgi.RRkficcdkf..adjj..adee',
    '19:k.dllgk.de.g.RReji.cccjiabhh.iabffmm',
    '20:ciffddcihgeeRRhg....hllbk.jj.bk..aa.',
    '20:hjggaahjfkiiRRfk....fccde..llde...bb',
    '20:..ckkk..cbjj.RRb...adll.gadiifghheef',
    '20:..kbbbggk.fcRR.jfcaiij..a.ejdd..e.hh',
    '20:.fff.illbc.iRRbc..gg..ddeaakkmehhjjm',
    '20:..kbbbggk..caRRifcahhif...eidd..e.jj',
    '21:bbb..gdda.igRRaci.kkhc..e.hcffe..jj.',
    '21:.ejggdkejc.dkRRcl.kmmmlf..haafiih.bb',
    '21:hhb..d..b.kd.RR.kjgliiijglfmeeccfmaa',
    '21:jjjb.kgglb.kRRl....ee.ccdaaiihd..ffh',
    '21:.bhhhg.bjf.gRRjf....j.aaeii.kde.cckd',
    '21:c..kkkc.fbeeRRfb.j.agddj.agii...llhh',
    '21:..abbbddac.gRR.cig.kkci.e.hff.e.hjj.',
    '22:hhh...iikl.fRRkl.fddbb.mcaaeemcgg.jj',
    '22:hhhj..kkgjebRRgjeb....iia.dcc.a.d.ff',
    '22:k.eeb.k.gabjRRgacj...dci.hfdci.hfdll',
    '22:.cddbbkc.ajjkRRa....ill.f.iggef.ihhe',
    '22:..cgggmmcd.j.RRd.jhhee.afbbllafii.kk',
    '22:..flllddfm.b.RRm.bii.jjgahhccgaee.kk',
    '22:bbbdk.eeadkiRRad.if..cc.f.j.hh..j.gg',
    '23:l..jgglk.jiilkRRdb.aaadb..eccf..ehhf',
    '23:gfffjjghhdda.RRb.accebii..ekkk..lll.',
    '23:.alldd.a.kcceRRk..e.jgghi.jbbhi.j.ff',
    '23:.iii.a.ggkcajRRkc.j.fkbbl.fddel.hh.e',
    '23:iie..lk.e.mlkbRRmd.bcccd..hgaaffhgjj',
    '23:iii..h.b...h.bgRRdaagf.de.gfjje.cc..',
    '24:.iffcc.ikjmhRRkjmheaabbdegg..d....ll',
    '24:.hhhffjkkggajRRb.accdbee..diii.lll..',
    '24:ggg.ch.i..ch.iRR.addkb.aj.kbeej.kff.',
    '24:ddbg..cebgmmceRR.jaalk.j..lkffhhii..',
    '24:.diiff.dbc.eRRbc.eaa.mmkh.gglkhjj.l.',
    '24:..iccc..iehhfRRe.df.jggd.bj.aa.bllkk',
    '24:.jddmm.jkfheRRkfhecllaabcii..b..gg..',
    '25:hhh.ea.g..ea.g.RRkddc..kf.cbiif.cbjj',
    '25:.llljjheekkahRRb.a.ccbii..dfff..dggg',
    '25:.cccgd.iibgdRRfb....fbkka.h.eea.h.jj',
    '25:hhg.mb.ig.mbeiRR.felll.f..dkccaadkjj',
    '25:gghm..ilhmddilRR.keecb.k..cbff.jjaa.',
    '25:a..hh.a.fjbbRRfj...k.jcc.k.ddeiigg.e',
    '26:g.cccfg..e.fRR.eahkjjeahk.dii.bbd...',
    '26:.eeebf.gh.bf.ghRRaiihk.aj..kccj..dd.',
    '26:c..ejjcmmebkRRd.bkaadfhlgggfhl...ii.',
    '26:.gg.cd.ah.cdeahRRke.fffk..lijjbblimm',
    '25:iiikke...lceRRflc.hhfjjga.bb.ga..ddd',
    '25:..kkkiaadf.iRRdf..hllggbhccjjbee....',
    '26:ggg..jhhek.jRRek.fabbiifa.llcc.ddmm.',
    '26:bii.mablc.ma.lcRRj..hhhj..dfkkeedfgg',
    '26:lhhj..l.gjiiRRgj...effdk.eccdk.bbaa.',
    '26:h.gjj.h.gellRR.e...c.edd.ckkbfiiaabf',
    '27:j.kk..j.fillRRfi...c.idd.chhbeggaabe',
    '27:d...kkd...bbRRefclaaefclhhhgim.jjgim',
    '27:bkkk..b.ggjfRRadjfh.adcchiid.lee...l',
    '27:g..hh.g..fiiRRdf...adfbb.aeelckkjjlc',
    '28:..abbbddacig.RRcige.hcjje.h.ff...kk.',
    '28:.kkkjj.ggaahRRcd.hbbcdeef..lllf..iii',
    '28:jjjkk...e.ccRRe.hdggaahdb...iib..ff.',
    '29:c.jjjicbb..ifRR.lhfddelh..aekkggae..',
    '29:.jjj.laam.clRRmhcf.eehdfgbbid.g..ikk',
    '29:ggghebl..heblRRjk.ffajkd..accd..ii..',
    '29:..efffiie.kbRRdhkba.dhggacch...jj...',
    '30:.bbbf...aafjRR.dlj.ccdl.k.gieek.gihh',
    '30:fff.ll..ic.gRRic.gahheeja.kkdjbbb.d.',
    '30:.gggjjhhid.bRRid.bcc.dlla.ffe.a.kke.',
    '30:eee.mkiiglmkRRglbh..ffbhj..caaj..cdd',
    '31:l.g.hhl.gmjj.RRmkabb.dkafffdci.ee.ci',
    '31:kkkggd..eh.dRReh.f.iillfa.bbj.acccj.',
    '31:.aa.cdhek.cdhekRRgiik..gl..fbblmmfjj',
    '32:iiigg...eh.dRReh.da.jjlla.bbkfccc.kf',
    '32:b..ee.b.chiiRRchmf.aakmfdddklg..jjlg',
    '32:..ghhhkkgj.baRRjebaiije...d.ccffd...',
    '32:.cccfkll.efk.RReai.ggbaid.hbmmd.h.jj',
    '33:..hiiiffhk..aRRke.ajjke...dccbggd..b',
    '33:a.kkbba.h..lRRh..l.eeffgjjjcdgii.cd.',
    '33:.bddhh.bi...RRi..gceekkgcjjamflllamf',
    '33:jjjhhd..ei.dRRei..a.kkgga.bblfccc.lf',
    '34:cccbbeggfa.eRRfa..iddahhikk.j.ll..j.',
    '34:.ejjimceh.imc.hRRkbbhd.kf..dggfllaa.',
    '34:ddd..bcc.ikb.RRikhfeej.hf.ajggllamm.',
    '34:..fh....fhccRR.dkliaadklibbbej..ggej',
    '35:bbbjfhgeejfhg.RRdkiia.dk..amll.ccm..',
    '35:jjj..g...hhgcRRldfcaaldf..bmeekkbmii',
    '35:bbbkgi.ffkgi.RRde.hjjde.h.ammlcca..l',
    '36:...gee..igjjRRifbcdaafbcdkkkmlhh..ml',
    '36:jjjeed..l..dRRl..kaggiikabbfh.cccfh.',
    '36:..ejll..ejbbRR.cghiaacghikkkdm..ffdm',
    '36:mffflbmkkglbRR.gjdeea.jd..aicc...ihh',
    '37:...kcc..hkeeRRhfjdlaafjdlbbbgm..iigm',
    '37:...jcc..kjeeRRkdab.ggdabihhhlfi.mmlf',
    '37:ddd.lbfccjlbfRRj.ieeak.i..akgg.mm.hh',
    '37:heeekihgg.ki.RRjbfllmjbf..mcaadd.c..',
    '38:.kkkcf.aahcfRR.hd.g.eed.g.ijbbllij..',
    '38:iiifjj..lfkkRRlf.cbeeaacb.hhg.dd..g.',
    '38:.bbbheii.fhecRRfj.ckk.j...agddllag..',
    '39:.lllg...hhgdRR.eidbjjei.b.afcckkaf..',
    '39:dcccibdjjgib.RRgkf..mmkf..aheellah..',
    '39:.hhheb.ffiebmRRildmgg.ld..akccjjak..',
    '39:fhhh.ef.jj.eRRcikmbbcikm...allgg.add',
    '40:jjj.ciaa.gciRR.gdmekk.dme.lfbbhhlf..',
    '40:.dddik.hhmikRR.mgcjllfgcj.afbbeea...',
    '40:jjjl..chhl.gcRRmdgaabmd...beefkkii.f',
    '40:bbb.giff..giRR.kelhjjkelh.admmccad..',
    '41:d.lllhdjji.hRRciegbbcaeg...aff.mmkk.',
    '41:.gggbf..kkbfRR.lcjmhhlcjm.idaaeeid..'
  ];

  const U_PACKS = [
    { name: 'Beginner', sub: 'Gentle slides · 2-7 moves', hue: 40 },
    { name: 'Intermediate', sub: 'Plan two steps ahead · 6-12 moves', hue: 28 },
    { name: 'Advanced', sub: 'Traffic jams · 11-18 moves', hue: 14 },
    { name: 'Expert', sub: 'Deep puzzles · 17-26 moves', hue: 350 },
    { name: 'Grandmaster', sub: 'Brutal · up to 41 moves', hue: 320 }
  ].map((p, i) => ({ ...p, n: 60, from: i * 60 }));
  const uParse = s => {
    const [d, g] = s.split(':'), cells = {}, order = ['R'];
    for (let i = 0; i < 36; i++) { const ch = g[i]; if (ch === '.') continue; if (!cells[ch]) { cells[ch] = []; if (ch !== 'R') order.push(ch); } cells[ch].push(i); }
    const bl = order.map(ch => {
      const cs = cells[ch], h = cs.length > 1 ? (cs[1] - cs[0] === 1 ? 1 : 0) : 1;
      return { h, fixed: h ? (cs[0] / 6 | 0) : cs[0] % 6, len: cs.length, pos: h ? cs[0] % 6 : (cs[0] / 6 | 0), red: ch === 'R' };
    });
    return { d: +d, bl };
  };
  const uLevel = (pi, li) => uParse(U_DATA[U_PACKS[pi].from + li]);
  const uOcc = (bl, p, skip = -1) => {
    const o = new Int8Array(36).fill(-1);
    for (let i = 0; i < bl.length; i++) {
      if (i === skip) continue;
      const b = bl[i];
      for (let k = 0; k < b.len; k++) o[b.h ? b.fixed * 6 + p[i] + k : (p[i] + k) * 6 + b.fixed] = i;
    }
    return o;
  };
  function uSolve(bl, start, cap = 800000) {
    const n = bl.length, key = p => { let k = 0; for (let i = 0; i < n; i++) k = k * 6 + p[i]; return k; };
    const seen = new Map([[key(start), null]]);
    let level = [start];
    if (start[0] === 4) return { path: [], states: 1 };
    while (level.length && seen.size < cap) {
      const next = [];
      for (const p of level) {
        const o = uOcc(bl, p), pk = key(p);
        for (let i = 0; i < n; i++) {
          const b = bl[i];
          for (const dir of [-1, 1]) {
            let q = p[i];
            for (;;) {
              const f = dir < 0 ? q - 1 : q + b.len;
              if (f < 0 || f > 5) break;
              if (o[b.h ? b.fixed * 6 + f : f * 6 + b.fixed] >= 0) break;
              q += dir;
              const np = p.slice(); np[i] = q;
              const k = key(np);
              if (seen.has(k)) continue;
              seen.set(k, [pk, i, q]);
              if (i === 0 && q === 4) {
                const path = [];
                let cur = k;
                while (seen.get(cur)) { const [qk, bi, bp] = seen.get(cur); path.push([bi, bp]); cur = qk; }
                return { path: path.reverse(), states: seen.size };
              }
              next.push(np);
            }
          }
        }
      }
      level = next;
    }
    return null;
  }

  const U_WOOD = [['#e9b86c', '#c98e45'], ['#dba85e', '#b97c36'], ['#efc880', '#d09a52'], ['#d29a55', '#ad7032'], ['#e2b06a', '#c0853f'], ['#f0cf8f', '#d6a35d']];
  function uDrawBlock(ctx, x, y, w, h, bi, horiz, red, lifted, glow) {
    const r = Math.min(w, h) * .2;
    ctx.save();
    ctx.shadowColor = `rgba(40,20,0,${lifted ? .5 : .32})`; ctx.shadowBlur = lifted ? 22 : 9; ctx.shadowOffsetY = lifted ? 9 : 4;
    rr(ctx, x, y, w, h, r);
    const g = ctx.createLinearGradient(x, y, x + (horiz ? 0 : w), y + (horiz ? h : 0));
    const [a, b] = red ? ['#f0575c', '#b81f2b'] : U_WOOD[bi % U_WOOD.length];
    g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5; ctx.strokeStyle = red ? '#7d1019' : '#8a5a26'; ctx.stroke();
    ctx.save();
    rr(ctx, x, y, w, h, r); ctx.clip();
    if (!red) {
      ctx.strokeStyle = 'rgba(110,62,18,.2)'; ctx.lineWidth = 1.4;
      const n = 5;
      for (let k = 0; k < n; k++) {
        const t = (k + .6 + ((bi * 37 + k * 13) % 10) / 20) / (n + .6);
        ctx.beginPath();
        if (horiz) { const yy = y + h * t; ctx.moveTo(x, yy); for (let s = 0; s <= 8; s++) ctx.lineTo(x + w * s / 8, yy + Math.sin(s * .9 + bi + k) * 2.2); }
        else { const xx = x + w * t; ctx.moveTo(xx, y); for (let s = 0; s <= 8; s++) ctx.lineTo(xx + Math.sin(s * .9 + bi + k) * 2.2, y + h * s / 8); }
        ctx.stroke();
      }
    }
    const ins = Math.min(w, h) * .13;
    rr(ctx, x + ins, y + ins, w - ins * 2, h - ins * 2, r * .6);
    ctx.fillStyle = red ? 'rgba(255,255,255,.10)' : 'rgba(255,240,200,.18)'; ctx.fill();
    ctx.strokeStyle = red ? 'rgba(90,0,10,.35)' : 'rgba(110,62,18,.35)'; ctx.lineWidth = 1.8; ctx.stroke();
    const hl = ctx.createLinearGradient(x, y, x, y + h);
    hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(.35, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,.14)');
    ctx.fillStyle = hl; ctx.fillRect(x, y, w, h);
    ctx.restore();
    if (red) {
      const cx = x + w / 2, cy = y + h / 2, s = Math.min(w, h) * .22;
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      ctx.beginPath(); ctx.moveTo(cx - s * .2, cy - s * .75); ctx.lineTo(cx + s * 1.0, cy); ctx.lineTo(cx - s * .2, cy + s * .75); ctx.lineTo(cx - s * .2, cy + s * .3); ctx.lineTo(cx - s * 1.1, cy + s * .3); ctx.lineTo(cx - s * 1.1, cy - s * .3); ctx.lineTo(cx - s * .2, cy - s * .3); ctx.closePath(); ctx.fill();
    }
    if (glow) { rr(ctx, x, y, w, h, r); ctx.strokeStyle = glow; ctx.lineWidth = 4; ctx.shadowColor = glow; ctx.shadowBlur = 16; ctx.stroke(); }
    ctx.restore();
  }
  function uThumb(lv, size) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), cs = size / 6;
    x.fillStyle = '#e7cfa2'; x.fillRect(0, 0, size, size);
    lv.bl.forEach((b, i) => {
      x.fillStyle = b.red ? '#d9333f' : U_WOOD[i % U_WOOD.length][1];
      const px = (b.h ? b.pos : b.fixed) * cs + 1.5, py = (b.h ? b.fixed : b.pos) * cs + 1.5;
      rr(x, px, py, (b.h ? b.len : 1) * cs - 3, (b.h ? 1 : b.len) * cs - 3, cs * .22); x.fill();
    });
    return c;
  }
  const UNBLOCK_CSS = hubCss('unblock-me', '#c9822f', '#a8671d') + `
.gm-unblock-me .pk-art{background:linear-gradient(145deg,#f3dcae,#e0b673)!important}
.gm-unblock-me .pk-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:4px}
.gm-unblock-me .g-canvas{background:#b98a52;border-radius:18px;box-shadow:0 22px 44px -22px rgba(70,40,10,.8),0 0 0 2px #8a6030}
.gm-unblock-me .lb-t canvas{image-rendering:auto;opacity:.92}
.gm-unblock-me .lb:has(.lb-t){background:#e7cfa2}
.gm-unblock-me .lb-u{color:#7a5328}
`;
  Ameplay.register({
    id: 'unblock-me',
    title: 'Unblock Me',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' solved',
    width: 760,
    blurb: 'Slide the wooden blocks out of the way and free the red block through the exit on the right.',
    help: 'Drag a block along its length · free the red block · fewer moves earn more stars · <kbd>Z</kbd> undo · <kbd>H</kbd> hint · <kbd>R</kbd> restart · keyboard: <kbd>Tab</kbd> picks a block, arrows slide it',
    icon: ICON('<rect x="8" y="8" width="48" height="48" rx="6"/><rect x="14" y="26" width="22" height="12" rx="3" fill="currentColor"/><rect x="40" y="14" width="10" height="22" rx="3"/><rect x="14" y="14" width="22" height="8" rx="3"/><rect x="40" y="42" width="10" height="8" rx="3"/><path d="M58 32h4"/>'),
    tint: '#c9822f',
    css: UNBLOCK_CSS,
    mount(root, api) {
      const snd = makeSnd(api);
      const save = api.load() || {};
      save.done = save.done || {};
      const persist = () => api.save(save);
      const keyOf = (p, l) => p * 100 + l;
      const solvedCount = () => Object.keys(save.done).length;
      const packDone = pi => { let d = 0; for (let i = 0; i < U_PACKS[pi].n; i++) if (save.done[keyOf(pi, i)]) d++; return d; };
      const nextOpen = () => { for (let p = 0; p < U_PACKS.length; p++) { if (p && packDone(p - 1) < 10) break; for (let i = 0; i < U_PACKS[p].n; i++) if (!save.done[keyOf(p, i)]) return [p, i]; } return [0, 0]; };
      const hub = makeHub(api, root, {
        title: 'Unblock Me', blurb: 'Slide the blocks to clear a path for the red one. Every level is solvable, and the minimum move count is shown.',
        packs: U_PACKS.map(p => ({ name: p.name, sub: p.sub, n: p.n, hue: p.hue })),
        packLock: pi => pi && packDone(pi - 1) < 10 ? `Solve 10 in ${U_PACKS[pi - 1].name}` : '',
        packArt: pi => `<img alt="" src="${uThumb(uLevel(pi, 30), 140).toDataURL()}">`,
        thumb: (pi, li) => uThumb(uLevel(pi, li), 96),
        info: (pi, li) => { const d = save.done[keyOf(pi, li)]; return { done: !!d, stars: d ? d.s : 0, thumb: !!d, sub: d ? '' : `${uLevel(pi, li).d} moves`, cur: save.last && save.last[0] === pi && save.last[1] === li }; },
        resume: () => { const [p, i] = save.last && !save.done[keyOf(save.last[0], save.last[1])] ? save.last : nextOpen(); return { label: `Continue · ${U_PACKS[p].name} #${i + 1}`, go: () => open(p, i) }; },
        open: (p, i) => open(p, i)
      });

      const Z = 640, FW = 20, CS = 92, OX = (Z - CS * 6) / 2, OY = (Z - CS * 6) / 2;
      const scr = el('div', 'gscreen'); scr.hidden = true;
      scr.innerHTML = `<div class="top"><button type="button" class="g-btn ghost sm" data-a="levels">${I_GRID}Levels</button><div class="nm"><span class="ttl">Unblock</span><small class="sub"></small></div><div class="g-hud">${stat('Moves', '0', 'mv')}${stat('Min', '0', 'mn')}${stat('Best', '–', 'bs')}</div></div>`;
      const { canvas, ctx, toLocal } = api.canvas(Z, Z, scr);
      canvas.style.touchAction = 'none';
      const tools = el('div', 'tools', `<button type="button" class="g-btn ghost sm" data-a="undo">${I_UNDO}Undo</button><button type="button" class="g-btn ghost sm" data-a="hint">${I_BULB}Hint</button><button type="button" class="g-btn ghost sm" data-a="reset">${I_RESET}Restart</button>`);
      scr.append(tools); root.append(scr);
      const $ = s => scr.querySelector(s);
      const mvV = $('.mv .v'), mnV = $('.mn .v'), bsV = $('.bs .v'), ttl = $('.ttl'), sub = $('.sub'), undoB = $('[data-a="undo"]');

      const fx = particles();
      let pi = 0, li = 0, lv, bl = [], cur = [], vp = [], tgt = [], moves = 0, hist = [], drag = null, solved = false, winT = -1, hinted = false, hintBlk = -1, hintT = 0, hintTo = 0, time = 0, kbSel = -1, kbRun = null, hov = -1, exitT = 0;

      function hud() {
        mvV.textContent = moves; mnV.textContent = lv ? lv.d : 0;
        const d = save.done[keyOf(pi, li)];
        bsV.textContent = d ? d.m : '–';
        undoB.disabled = !hist.length || solved;
        api.score(solvedCount() || '—');
      }
      function open(p, i) {
        pi = p; li = i; lv = uLevel(p, i); bl = lv.bl;
        cur = bl.map(b => b.pos); vp = cur.slice(); tgt = cur.slice();
        moves = 0; hist = []; drag = null; solved = false; winT = -1; hinted = false; hintBlk = -1; kbSel = -1; kbRun = null; hov = -1; exitT = 0; fx.list.length = 0;
        save.last = [p, i]; persist();
        ttl.textContent = `${U_PACKS[p].name} · #${i + 1}`;
        sub.textContent = `${bl.length} blocks`;
        hub.hide(); scr.hidden = false; scr.style.animation = 'none'; void scr.offsetWidth; scr.style.animation = ''; reveal(scr);
        hud(); snd.resume();
      }
      function toHub() { scr.hidden = true; hub.show(pi); }
      const range = i => {
        const b = bl[i], o = uOcc(bl, cur, i);
        let lo = cur[i], hi = cur[i];
        const at = q => o[b.h ? b.fixed * 6 + q : q * 6 + b.fixed];
        while (lo - 1 >= 0 && at(lo - 1) < 0) lo--;
        while (hi + b.len <= 5 && at(hi + b.len) < 0) hi++;
        return [lo, hi];
      };
      const knock = (v = 1) => {
        snd.noise(.09, .08 * v, 500, 160, 1.2, 0, 'lowpass');
        snd.tone(150, .09, 'sine', .09 * v, 70);
        snd.tone(1100, .03, 'triangle', .03 * v, 700);
      };
      function commit(snapPos) {
        hist.push({ cur: snapPos, moves }); if (hist.length > 200) hist.shift();
        moves++; hintBlk = -1;
        hud();
        if (cur[0] === 4) win();
      }
      function win() {
        solved = true; winT = 0; exitT = 0; tgt[0] = 6.4;
        const s = moves <= lv.d && !hinted ? 3 : moves <= Math.ceil(lv.d * 1.5) ? 2 : 1;
        const k = keyOf(pi, li), old = save.done[k];
        save.done[k] = { m: old ? Math.min(old.m, moves) : moves, s: Math.max(s, old ? old.s : 0), d: lv.d };
        persist(); hud();
        snd.noise(.5, .07, 400, 2400, 1.1, .05);
        snd.fanfare();
        api.submit(solvedCount());
        for (let t = 0; t < 4; t++) api.timeout(() => fx.burst(Z * (.2 + Math.random() * .6), Z * (.25 + Math.random() * .4), 26, ['#f0575c', '#f6c453', '#fff3c4', '#e9b86c', '#ffffff'], 320, 1.3, 5, 380), 250 + t * 220);
        api.timeout(() => {
          if (!solved) return;
          const nxt = li + 1 < U_PACKS[pi].n ? [pi, li + 1] : (pi + 1 < U_PACKS.length && packDone(pi) >= 10 ? [pi + 1, 0] : null);
          api.overlay({
            kicker: `${U_PACKS[pi].name} · #${li + 1}`, title: s === 3 ? 'Perfectly freed!' : 'Free at last!', text: moves <= lv.d ? 'You matched the minimum number of moves.' : `The minimum for this puzzle is ${lv.d} moves.`,
            stats: [['Moves', moves], ['Minimum', lv.d], ['Stars', '★'.repeat(s) + '☆'.repeat(3 - s)]],
            button: nxt ? 'Next level' : 'Levels', secondary: nxt ? 'Levels' : null,
            onAction: () => nxt ? open(nxt[0], nxt[1]) : toHub(), onSecondary: toHub
          });
        }, 1900);
      }
      const flushKb = () => { kbRun = null; };
      function undo() {
        flushKb();
        if (solved || !hist.length) return;
        const s = hist.pop();
        cur = s.cur.slice(); tgt = cur.slice(); moves = s.moves; hintBlk = -1;
        snd.tone(330, .09, 'triangle', .06, 220); hud();
      }
      function reset() {
        flushKb();
        if (solved || (!hist.length && !drag)) return;
        hist.push({ cur: cur.slice(), moves });
        cur = bl.map(b => b.pos); tgt = cur.slice(); moves = 0; hintBlk = -1;
        snd.noise(.3, .06, 2000, 300, 1); hud();
      }
      function hint() {
        flushKb();
        if (solved || drag) return;
        const r = uSolve(bl, cur);
        if (!r || !r.path.length) return;
        const [i, q] = r.path[0];
        hinted = true; hintBlk = i; hintTo = q; hintT = 3;
        snd.arp([79, 84], .06, 'sine', .06, .3);
      }
      const blockAt = p => {
        const cx = Math.floor((p.x - OX) / CS), cy = Math.floor((p.y - OY) / CS);
        if (cx < 0 || cy < 0 || cx > 5 || cy > 5) return -1;
        return uOcc(bl, cur)[cy * 6 + cx];
      };
      api.on(canvas, 'pointerdown', e => {
        if (e.button || solved) return;
        snd.resume();
        const p = toLocal(e), i = blockAt(p);
        if (i < 0) return;
        e.preventDefault();
        flushKb();
        try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        const b = bl[i], ax = b.h ? p.x - OX : p.y - OY;
        const [lo, hi] = range(i);
        drag = { i, lo, hi, grab: ax - vp[i] * CS, start: cur.slice(), last: cur[i] };
        kbSel = i;
        snd.tone(520, .05, 'sine', .04, 600);
      });
      api.on(canvas, 'pointermove', e => {
        const p = toLocal(e);
        if (!drag) { hov = solved ? -1 : blockAt(p); canvas.style.cursor = hov >= 0 ? 'grab' : ''; return; }
        const b = bl[drag.i], ax = b.h ? p.x - OX : p.y - OY;
        const q = clamp((ax - drag.grab) / CS, drag.lo, drag.hi);
        vp[drag.i] = q; tgt[drag.i] = q;
        const n = Math.round(q);
        if (n !== drag.last) { drag.last = n; snd.tone(980 + (n % 3) * 90, .025, 'triangle', .035, 0); }
      });
      const release = () => {
        if (!drag) return;
        const d = drag; drag = null;
        const n = clamp(Math.round(vp[d.i]), d.lo, d.hi);
        cur[d.i] = n; tgt[d.i] = n;
        if (n !== d.start[d.i]) { knock(); commit(d.start); }
        else snd.tone(300, .05, 'sine', .03, 0);
      };
      api.on(window, 'pointerup', release);
      api.on(window, 'pointercancel', release);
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
        if (solved) return;
        if (k === 'tab' || k === ' ' || k === 'n') {
          e.preventDefault(); flushKb();
          kbSel = (kbSel + (e.shiftKey ? bl.length - 1 : 1)) % bl.length;
          snd.tone(660, .05, 'sine', .04, 0);
          return;
        }
        const dir = { arrowleft: ['h', -1], arrowright: ['h', 1], arrowup: ['v', -1], arrowdown: ['v', 1], a: ['h', -1], d: ['h', 1], w: ['v', -1], s: ['v', 1] }[k];
        if (!dir) return;
        e.preventDefault();
        if (kbSel < 0) kbSel = 0;
        const i = kbSel;
        if (!!bl[i].h !== (dir[0] === 'h')) {
          snd.tone(140, .08, 'square', .03, 100);
          return;
        }
        const [lo, hi] = range(i), n = clamp(cur[i] + dir[1], lo, hi);
        if (n === cur[i]) { snd.tone(140, .08, 'square', .03, 100); return; }
        if (!kbRun || kbRun.i !== i) { hist.push({ cur: cur.slice(), moves }); moves++; hintBlk = -1; kbRun = { i, t: 0 }; }
        kbRun.t = 0; cur[i] = n; tgt[i] = n;
        snd.tone(980, .03, 'triangle', .04, 0); knock(.5);
        hud();
        if (cur[0] === 4) win();
      });

      function draw(dt) {
        time += dt;
        const k = 1 - Math.exp(-dt * 22);
        for (let i = 0; i < bl.length; i++) {
          if (drag && drag.i === i) continue;
          const d = tgt[i] - vp[i];
          vp[i] = Math.abs(d) < .002 ? tgt[i] : vp[i] + d * (solved && i === 0 ? 1 - Math.exp(-dt * 5) : k);
        }
        if (kbRun && (kbRun.t += dt) > .7) kbRun = null;
        if (hintT > 0) { hintT -= dt; if (hintT <= 0) hintBlk = -1; }
        ctx.clearRect(0, 0, Z, Z);
        const bg = ctx.createLinearGradient(0, 0, Z, Z);
        bg.addColorStop(0, '#c99a60'); bg.addColorStop(1, '#a87a45');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, Z, Z);
        ctx.strokeStyle = 'rgba(90,52,16,.12)'; ctx.lineWidth = 1.5;
        for (let q = 0; q < 26; q++) { const y = q * 26 + 6; ctx.beginPath(); ctx.moveTo(0, y); for (let s = 0; s <= 10; s++) ctx.lineTo(Z * s / 10, y + Math.sin(s * .8 + q) * 3); ctx.stroke(); }
        const bx = OX - FW, by = OY - FW, bw = CS * 6 + FW * 2;
        ctx.save();
        ctx.shadowColor = 'rgba(40,20,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
        rr(ctx, bx, by, bw, bw, 24);
        const fg = ctx.createLinearGradient(bx, by, bx + bw, by + bw);
        fg.addColorStop(0, '#7a4a22'); fg.addColorStop(1, '#4f2d12');
        ctx.fillStyle = fg; ctx.fill();
        ctx.restore();
        rr(ctx, bx + 3, by + 3, bw - 6, bw - 6, 21); ctx.strokeStyle = 'rgba(255,220,160,.25)'; ctx.lineWidth = 2; ctx.stroke();
        const ex = OX + CS * 6, ey = OY + CS * 2;
        ctx.save();
        rr(ctx, OX - 6, OY - 6, CS * 6 + 12, CS * 6 + 12, 12); ctx.fillStyle = '#e8d1a4'; ctx.fill();
        ctx.fillStyle = '#e8d1a4'; ctx.fillRect(ex - 6, ey + 6, FW + 8, CS - 12);
        const fl = ctx.createLinearGradient(0, OY, 0, OY + CS * 6);
        fl.addColorStop(0, 'rgba(255,255,255,.18)'); fl.addColorStop(1, 'rgba(120,70,20,.16)');
        ctx.fillStyle = fl; ctx.fillRect(OX, OY, CS * 6, CS * 6);
        ctx.strokeStyle = 'rgba(120,76,28,.22)'; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let q = 1; q < 6; q++) { ctx.moveTo(OX + q * CS, OY); ctx.lineTo(OX + q * CS, OY + CS * 6); ctx.moveTo(OX, OY + q * CS); ctx.lineTo(OX + CS * 6, OY + q * CS); }
        ctx.stroke();
        ctx.restore();
        const pulse = .5 + Math.sin(time * 4) * .5;
        ctx.fillStyle = `rgba(255,255,255,${.55 + pulse * .35})`;
        const ax = ex + FW / 2 + 2 + pulse * 3, ay = ey + CS / 2;
        ctx.beginPath(); ctx.moveTo(ax - 7, ay - 12); ctx.lineTo(ax + 8, ay); ctx.lineTo(ax - 7, ay + 12); ctx.closePath(); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, Z, Z); ctx.clip();
        const order = bl.map((_, i) => i).sort((a, b) => ((drag && drag.i === a) - (drag && drag.i === b)) || (a === 0) - (b === 0));
        for (const i of order) {
          const b = bl[i], p = vp[i], x = b.h ? OX + p * CS : OX + b.fixed * CS, y = b.h ? OY + b.fixed * CS : OY + p * CS;
          const w = (b.h ? b.len : 1) * CS, h = (b.h ? 1 : b.len) * CS, g = 4;
          const lift = drag && drag.i === i;
          let alpha = 1;
          if (i === 0 && solved && p > 4.2) alpha = clamp(1 - (p - 4.2) / 2, 0, 1);
          ctx.globalAlpha = alpha;
          const glow = hintBlk === i ? `rgba(255,255,255,${.6 + Math.sin(time * 9) * .35})` : (kbSel === i && !solved && !drag ? 'rgba(255,255,255,.55)' : null);
          uDrawBlock(ctx, x + g, y + g, w - g * 2, h - g * 2, i, b.h, b.red, lift || (hov === i && !drag), glow);
          ctx.globalAlpha = 1;
        }
        if (hintBlk >= 0) {
          const b = bl[hintBlk], p = hintTo, a = 0.35 + Math.sin(time * 7) * .2;
          const x = b.h ? OX + p * CS : OX + b.fixed * CS, y = b.h ? OY + b.fixed * CS : OY + p * CS, w = (b.h ? b.len : 1) * CS, h = (b.h ? 1 : b.len) * CS;
          rr(ctx, x + 6, y + 6, w - 12, h - 12, 14);
          ctx.setLineDash([10, 8]); ctx.lineDashOffset = -time * 30; ctx.strokeStyle = `rgba(255,255,255,${.6 + a})`; ctx.lineWidth = 3.5; ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.restore();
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
