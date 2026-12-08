(() => {
  'use strict';

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mulberry = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BOT_NAMES = ['Ada', 'Bruno', 'Chloe', 'Dmitri', 'Esme', 'Felix', 'Gwen', 'Hugo', 'Iris', 'Jonas', 'Kira', 'Leo', 'Maya', 'Nils', 'Olga', 'Pablo'];
  const AV_COL = ['#e2b43a', '#4aa3e8', '#e8624a', '#58c27d', '#b574e8', '#e88ab4', '#5fd0cf', '#c8c85a'];
  const initials = n => esc(String(n || '?').trim().charAt(0).toUpperCase() || '?');
  const SEG = (k, opts, cur) => `<div class="gx-seg" data-k="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(cur) ? 'on' : ''}">${t}</button>`).join('')}</div>`;

  function Sound(api) {
    let ac = null, master = null, noise = null;
    const audio = () => {
      if (api.muted) return null;
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        try { ac = new A(); } catch (e) { return null; }
        master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate >> 1, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const nz = (t, dur, f, q, vol, f2, type) => {
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise; bp.type = type || 'bandpass'; bp.frequency.setValueAtTime(f, t); if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur); bp.Q.value = q;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(bp); bp.connect(g); g.connect(master); s.start(t, Math.random() * .3); s.stop(t + dur + .02);
    };
    const tn = (t, dur, type, f0, f1, vol) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
    };
    const chord = (t, fs, dur, type, vol, gap) => fs.forEach((f, i) => tn(t + i * (gap || .07), dur, type, f, f * 1.003, vol));
    const sounds = {
      deal: t => nz(t, .06, 3400, 1.2, .26),
      flip: t => { nz(t, .07, 2800, .9, .3); nz(t + .03, .05, 1200, 1, .15); },
      slide: t => nz(t, .16, 1400, .8, .32, 4200),
      draw: t => { nz(t, .15, 1500, .9, .34, 3800); nz(t + .1, .05, 2600, 1, .2); },
      discard: t => { nz(t, .07, 2600, .8, .42); nz(t, .06, 600, 1, .3); },
      shuffle: t => { for (let i = 0; i < 14; i++) nz(t + i * .034, .05, 2200 + Math.random() * 1800, 1.1, .22); },
      tile: t => { nz(t, .035, 3200, 2.2, .55); tn(t, .05, 'sine', 900, 500, .06); },
      place: t => { nz(t, .04, 2400, 2, .5); tn(t, .07, 'triangle', 420, 260, .09); },
      pick: t => nz(t, .05, 2000, 1.4, .3),
      select: t => tn(t, .04, 'sine', 700, 700, .05),
      click: t => tn(t, .05, 'sine', 600, 600, .045),
      snap: t => { tn(t, .13, 'sawtooth', 220, 110, .06); tn(t + .1, .18, 'square', 150, 80, .045); },
      error: t => tn(t, .12, 'square', 170, 120, .04),
      knock: t => { tn(t, .08, 'triangle', 190, 90, .22); nz(t, .06, 500, 1, .4); tn(t + .13, .1, 'triangle', 170, 80, .22); nz(t + .13, .06, 450, 1, .4); },
      gin: t => chord(t, [523, 659, 784, 1047, 1319], .35, 'triangle', .08, .08),
      win: t => { chord(t, [523, 659, 784, 1047, 1319], .32, 'triangle', .08, .09); tn(t + .5, .8, 'sine', 1047, 1047, .05); },
      lose: t => chord(t, [392, 349, 311, 262], .32, 'triangle', .07, .14),
      round: t => chord(t, [440, 554, 659], .26, 'triangle', .06, .08),
      turn: t => { tn(t, .08, 'sine', 880, 880, .045); tn(t + .08, .12, 'sine', 1320, 1320, .04); },
      tick: t => tn(t, .03, 'square', 1500, 1500, .02),
      warn: t => { tn(t, .09, 'square', 880, 880, .05); tn(t + .12, .09, 'square', 880, 880, .05); },
      skip: t => { tn(t, .1, 'square', 440, 300, .05); tn(t + .1, .16, 'square', 300, 160, .05); },
      wild: t => chord(t, [392, 523, 659, 880, 1175], .28, 'triangle', .06, .05),
      lay: t => { nz(t, .25, 800, .7, .25, 3000); chord(t + .05, [392, 494, 587], .25, 'triangle', .06, .05); },
      hit: t => { nz(t, .06, 2600, .8, .38); tn(t + .03, .12, 'triangle', 660, 880, .06); },
      layoff: t => { nz(t, .06, 2600, .8, .36); tn(t + .02, .1, 'triangle', 520, 700, .06); },
      undercut: t => { chord(t, [330, 262, 196], .3, 'sawtooth', .05, .12); },
      bad: t => tn(t, .14, 'square', 170, 120, .04)
    };
    return { play(k) { if (!audio()) return; try { const f = sounds[k]; if (f) f(ac.currentTime + .005); } catch (e) {} }, unlock: audio, close() { try { if (ac) ac.close(); } catch (e) {} } };
  }

  const baseCss = (id) => {
    const p = '.gm-' + id;
    return `
${p}{gap:0;font-family:var(--sans);--gold:#f2c34b}
${p} [hidden]{display:none!important}
${p} .gx-wrap{position:relative;width:min(100%,980px,calc((100dvh - var(--goff,250px))*1.6));aspect-ratio:16/10;border-radius:18px;overflow:hidden;box-shadow:0 12px 34px rgba(8,30,20,.34);background:radial-gradient(ellipse at 50% 42%,var(--f1) 0%,var(--f2) 100%);container-type:size;color:#fff;touch-action:manipulation;margin:0 auto}
${p}.port .gx-wrap{width:min(100%,520px,calc((100dvh - var(--goff,250px))*.64));aspect-ratio:100/156}
${p} .gx-wrap::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 0 3px rgba(0,0,0,.18),inset 0 0 80px rgba(0,0,0,.28);z-index:3}
${p} .gx-stage{position:absolute;inset:0;overflow:hidden;z-index:1}
${p} .gx-wrap button{font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
${p} .gx-hud{position:absolute;left:8px;top:8px;display:flex;gap:6px;align-items:center;z-index:6}
${p} .gx-ib{width:38px;height:38px;border-radius:12px;border:2px solid rgba(255,255,255,.22);background:rgba(0,0,0,.32);color:#fff;display:grid;place-items:center;padding:0}
${p} .gx-ib:hover{background:rgba(0,0,0,.5)}
${p} .gx-ib svg{width:20px;height:20px}
${p} .gx-net{position:absolute;right:10px;top:10px;z-index:6;display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:12px;background:rgba(0,0,0,.34);font:800 11px var(--sans)}
${p} .gx-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
${p} .gx-net.bad i{background:#ff5b4b}
${p} .gx-toast{position:absolute;left:50%;top:14%;transform:translate(-50%,-8px);z-index:9;padding:9px 18px;border-radius:999px;background:rgba(10,14,22,.86);border:2px solid rgba(255,255,255,.2);font:800 14px var(--sans);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}
${p} .gx-toast.show{opacity:1;transform:translate(-50%,0)}
${p} .gx-pane{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(3,14,10,.58);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);overflow:auto;touch-action:pan-y}
${p} .gx-pane.solid{background:radial-gradient(ellipse at 50% 38%,var(--f1),var(--f2));-webkit-backdrop-filter:none;backdrop-filter:none}
${p} .gx-box{width:100%;max-width:420px;margin:auto;background:linear-gradient(#26345a,#141c33);border:3px solid rgba(255,255,255,.16);border-radius:22px;padding:16px 16px 14px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.45);animation:gx-in .35s cubic-bezier(.2,1.4,.4,1)}
${p} .gx-box.wide{max-width:600px}
${p} .gx-box.clear{background:none;border:0;box-shadow:none;padding:6px}
@keyframes gx-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
${p} .gx-box h3{margin:2px 0 8px;font:900 22px var(--sans)}
${p} .gx-box p{margin:6px 0;font:700 14px/1.4 var(--sans);color:rgba(255,255,255,.86)}
${p} .gx-kick{font:900 11px var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:var(--gold)!important;margin:0 0 2px!important}
${p} .gx-big{display:block;width:100%;min-height:52px;margin:8px 0;border:0;border-radius:16px;color:#fff;font:900 19px/1.05 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.28);box-shadow:inset 0 -5px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.3);padding:6px 10px;transition:transform .12s,filter .12s}
${p} .gx-big:hover{filter:brightness(1.08)}
${p} .gx-big:active{transform:translateY(2px)}
${p} .gx-big small{display:block;font:800 12px var(--sans);opacity:.88;text-shadow:none;margin-top:2px}
${p} .gx-big.g{background:linear-gradient(#45c463,#1f8a3a)}
${p} .gx-big.b{background:linear-gradient(#3d8cf0,#1659b5)}
${p} .gx-big.r{background:linear-gradient(#ff5d4d,#cf2117)}
${p} .gx-big.y{background:linear-gradient(#ffd84a,#e6a800);color:#2a1e00;text-shadow:none}
${p} .gx-big.n{background:linear-gradient(#5a6485,#394260)}
${p} .gx-sm{min-height:42px;padding:0 14px;border-radius:14px;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font:800 14px var(--sans);margin:4px}
${p} .gx-sm:hover{background:rgba(255,255,255,.18)}
${p} .gx-row{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
${p} .gx-opt{display:flex;align-items:center;gap:10px;margin:7px 0;text-align:left}
${p} .gx-opt>span{flex:0 0 36%;font:800 13px/1.2 var(--sans);color:rgba(255,255,255,.88)}
${p} .gx-opt>span small{display:block;font:700 11px/1.25 var(--sans);color:rgba(255,255,255,.55);margin-top:2px}
${p} .gx-seg{flex:1;display:flex;gap:5px}
${p} .gx-seg button{flex:1;min-height:40px;border-radius:12px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:900 13px var(--sans);padding:0 4px}
${p} .gx-seg button.on{background:var(--gold);border-color:#fff;color:#1b1b1f}
${p} .gx-sec{margin:12px 0 2px!important;text-align:left;font:900 11px var(--sans)!important;letter-spacing:1.3px;text-transform:uppercase;color:var(--gold)!important}
${p} .gx-rules{text-align:left}
${p} .gx-rules p,${p} .gx-rules li{font:700 13px/1.45 var(--sans)!important}
${p} .gx-rules ul{margin:4px 0;padding-left:18px}
${p} .gx-rules h4{margin:10px 0 2px;font:900 13px var(--sans);color:var(--gold);letter-spacing:.5px}
${p} .gx-rules kbd{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:0 5px;font:800 11px var(--sans)}
${p} .gx-tbl{width:100%;border-collapse:collapse;margin:8px 0;font:800 14px var(--sans)}
${p} .gx-tbl td,${p} .gx-tbl th{padding:6px 5px;border-bottom:1px solid rgba(255,255,255,.1);text-align:right}
${p} .gx-tbl th{font:900 10px var(--sans);letter-spacing:1px;text-transform:uppercase;color:rgba(255,255,255,.55)}
${p} .gx-tbl td:first-child,${p} .gx-tbl th:first-child{text-align:left}
${p} .gx-tbl tr.win td{color:var(--gold)}
${p} .gx-tbl tr.me td:first-child{text-decoration:underline dotted}
${p} .gx-av{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;border:2px solid #fff;font:900 14px var(--sans);color:#1b1b1f;flex:none;box-shadow:0 2px 6px rgba(0,0,0,.35)}
${p} .gx-title{margin:6px 0 10px}
${p} .gx-tag{font:800 13px var(--sans);color:rgba(255,255,255,.85);margin:4px 0 8px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
@media (pointer:coarse){${p} .gx-sm{min-height:46px}${p} .gx-seg button{min-height:44px}}
`;
  };

  function Core(api, root, S) {
    const opt = Object.assign({}, S.defaults, api.load() || {});
    const save = () => api.save(opt);
    const snd = Sound(api);
    const M = { mode: 'title', role: 'local', seat: 0, n: 0, seats: [], s: null, tok: 0, players: [], size: 0, bots: false, hooked: false, bt: 0, meta: null, pausedAt: 0, view: null, ui: null, over: false };
    const wrap = el('div', 'gx-wrap'), stage = el('div', 'gx-stage'), hud = el('div', 'gx-hud'), netEl = el('div', 'gx-net'), toastEl = el('div', 'gx-toast'), pane = el('div', 'gx-pane');
    const ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    const ICON_HELP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.8M12 17h.01"/></svg>';
    hud.innerHTML = `<button class="gx-ib" data-u="menu" aria-label="Menu">${ICON_MENU}</button><button class="gx-ib" data-u="rules" aria-label="Rules">${ICON_HELP}</button>`;
    netEl.innerHTML = '<i></i><span>Online</span>'; netEl.hidden = true;
    pane.hidden = true;
    wrap.append(stage, hud, netEl, toastEl, pane); root.append(wrap);
    const C = { api, root, wrap, stage, opt, M, snd, pane, save, ui: null };
    root.classList.add('gx-root'); root._gx = C;
    let paneFn = null, paneKey = '', toastT = 0;
    const T = { rnd: Math.random };

    C.toast = (msg, ms) => { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), ms || 1800); };
    C.showPane = (key, html, fn, cls) => {
      paneKey = key; paneFn = fn || null;
      pane.className = 'gx-pane' + (cls ? ' ' + cls : ''); pane.innerHTML = html; pane.hidden = false; pane.scrollTop = 0;
    };
    C.hidePane = () => { pane.hidden = true; paneKey = ''; paneFn = null; pane.innerHTML = ''; };
    C.paneKey = () => paneKey;
    C.paneOpen = () => !pane.hidden;

    const nameOf = i => (M.meta && M.meta.names[i]) || 'Player';
    C.name = nameOf;
    C.isBot = i => !!(M.meta && M.meta.bot[i]);
    C.avatar = (i, sz) => `<span class="gx-av" style="background:${AV_COL[i % AV_COL.length]};${sz ? `width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .48)}px` : ''}">${initials(nameOf(i))}</span>`;

    const optionRows = (online) => (S.options || []).filter(o => (!o.solo || !online) && (!o.show || o.show(opt, online))).map(o => `<div class="gx-opt"><span>${o.label}${o.sub ? `<small>${o.sub}</small>` : ''}</span>${SEG(o.k, o.opts, opt[o.k])}</div>`).join('');
    function showTitle() {
      M.mode = 'title';
      const drawn = () => {
        C.showPane('title', `<div class="gx-box wide" style="max-width:460px"><div class="gx-title">${S.logo}</div><p class="gx-tag">${S.tagline}</p>
<button class="gx-big g" data-a="solo">Play vs CPU<small>${S.soloSub || ''}</small></button>
<button class="gx-big b" data-a="online">Play online<small>${S.onlineSub || 'Friends with a party code'}</small></button>
<p class="gx-sec">Settings</p>${optionRows(false)}
<div class="gx-row"><button class="gx-sm" data-a="rules">How to play</button></div></div>`, a => {
          if (a === 'solo') startSolo();
          else if (a === 'online') startOnline();
          else if (a === 'rules') showRules('title');
        }, 'solid');
      };
      stageClear(); drawn(); C.redrawTitle = drawn;
      if (C.ui && C.ui.title) C.ui.title();
    }
    function stageClear() { stage.innerHTML = ''; netEl.hidden = true; }
    function showRules(back) {
      C.showPane('rules', `<div class="gx-box wide"><p class="gx-kick">How to play</p><h3>${S.title}</h3><div class="gx-rules">${S.rules}</div><div class="gx-row"><button class="gx-big g" data-a="back" style="max-width:240px">${back === 'title' ? 'Back' : 'Resume'}</button></div></div>`, a => {
        if (a === 'back') { if (back === 'title') showTitle(); else C.hidePane(); }
      }, back === 'title' ? 'solid' : '');
    }
    C.showRules = showRules;
    function gameMenu() {
      if (M.mode === 'title') return;
      const online = M.mode === 'online';
      C.showPane('menu', `<div class="gx-box"><p class="gx-kick">${online ? 'Online' : 'Menu'}</p><h3>${S.title}</h3>
<button class="gx-big g" data-a="resume">Resume</button>
${!online ? '<button class="gx-big y" data-a="again">New game</button>' : ''}
<div class="gx-row"><button class="gx-sm" data-a="rules">How to play</button><button class="gx-sm" data-a="leave">${online ? 'Leave party' : 'Main menu'}</button></div></div>`, a => {
        if (a === 'resume') C.hidePane();
        else if (a === 'again') { C.hidePane(); startSolo(); }
        else if (a === 'rules') showRules('game');
        else if (a === 'leave') { if (online) leaveOnline(); else showTitle(); }
      });
    }
    C.gameMenu = gameMenu;
    api.on(hud, 'click', e => {
      const b = e.target.closest('[data-u]'); if (!b) return;
      snd.unlock(); snd.play('click');
      if (b.dataset.u === 'menu') { if (M.mode === 'title') return; if (paneKey === 'menu') C.hidePane(); else gameMenu(); }
      else if (b.dataset.u === 'rules') { if (paneKey === 'rules') { if (M.mode === 'title') showTitle(); else C.hidePane(); } else showRules(M.mode === 'title' ? 'title' : 'game'); }
    });
    api.on(pane, 'click', e => {
      snd.unlock();
      const sg = e.target.closest('.gx-seg button');
      if (sg && paneKey === 'title') {
        const k = sg.parentNode.dataset.k, o = S.options.find(x => x.k === k), v = o.opts.find(x => String(x[0]) === sg.dataset.v)[0];
        opt[k] = v; save(); snd.play('click'); C.redrawTitle(); return;
      }
      const b = e.target.closest('[data-a]'); if (!b) return;
      snd.play('click');
      const a = b.dataset.a;
      if (a === 'again') { if (M.mode === 'online') { if (M.role === 'host') rematch(); } else { startSolo(); } return; }
      if (a === 'menu') { if (M.mode === 'online') leaveOnline(); else showTitle(); return; }
      if (a === 'lobby') { startOnline(); return; }
      if (a === 'leave') { leaveOnline(); return; }
      if (paneFn) paneFn(a, b);
    });

    C.endButtons = () => {
      if (M.mode === 'online') return M.role === 'host' ? '<button class="gx-big g" data-a="again">Rematch</button><div class="gx-row"><button class="gx-sm" data-a="lobby">Back to lobby</button><button class="gx-sm" data-a="leave">Leave</button></div>' : '<p>Waiting for the host to start a rematch…</p><div class="gx-row"><button class="gx-sm" data-a="leave">Leave</button></div>';
      return '<button class="gx-big g" data-a="again">Play again</button><div class="gx-row"><button class="gx-sm" data-a="menu">Main menu</button></div>';
    };

    function metaNow() { return { n: M.seats.length, names: M.seats.map(s => s.name), bot: M.seats.map(s => s.kind === 'bot'), mode: M.mode, cfg: M.cfg }; }
    function beginUi(seat, meta) {
      M.meta = meta; M.seat = seat; M.view = null; M.over = false;
      C.hidePane(); stageClear(); netEl.hidden = M.mode !== 'online';
      if (C.ui && C.ui.destroy) C.ui.destroy();
      stage.innerHTML = '';
      C.ui = S.ui(C);
      C.ui.begin(meta, seat);
      fit();
    }
    function pushAll(evs, only) {
      if (!M.s) return;
      M.meta = metaNow();
      M.seats.forEach((st, i) => {
        if (only != null && only !== i) return;
        if (st.kind === 'bot') return;
        const v = S.view(M.s, i), fe = S.fev ? S.fev(evs || [], i, M.s) : (evs || []);
        v.names = M.meta.names; v.bot = M.meta.bot;
        if (i === M.seat) { M.view = v; C.ui.update(v, fe, {}); }
        else if (st.kind === 'net' && st.id) api.net.sendTo(st.id, { t: 'v', v, ev: fe, meta: { names: M.meta.names, bot: M.meta.bot } });
      });
      const w = S.score ? S.score(M.s, M.seat) : null;
      if (w != null) api.score(w);
    }
    C.push = pushAll;

    function doAct(seat, a) {
      if (!M.s || M.role === 'guest') return false;
      let r;
      try { r = S.act(M.s, seat, a); } catch (e) { console.error(e); r = null; }
      if (!r) { if (seat !== M.seat) pushAll([], seat); return false; }
      pushAll(r.ev || []);
      if (S.after) S.after(M.s, C);
      driveBots();
      return true;
    }
    C.act = a => {
      if (M.mode === 'title') return false;
      if (M.role === 'guest') { api.net.send({ t: 'a', a }); return true; }
      return doAct(M.seat, a);
    };
    function driveBots() {
      clearTimeout(M.bt);
      if (!M.s || M.role === 'guest') return;
      const w = S.who(M.s);
      const b = w.find(i => M.seats[i] && M.seats[i].kind === 'bot');
      if (b == null) return;
      const tok = M.tok, d = S.delay ? S.delay(M.s, b, M.seats[b]) : 800;
      const go = () => {
        if (tok !== M.tok || !M.s) return;
        if (api.paused || (C.ui && C.ui.busy && C.ui.busy())) { M.bt = setTimeout(go, 250); return; }
        const w2 = S.who(M.s);
        if (!w2.includes(b)) return driveBots();
        const a = S.bot(M.s, b, M.seats[b].lvl, M.seats[b]);
        if (!a || !doAct(b, a)) {
          const fb = S.fallback && S.fallback(M.s, b);
          if (!fb || !doAct(b, fb)) { M.bt = setTimeout(driveBots, 1000); }
        }
      };
      M.bt = setTimeout(go, d);
    }
    C.driveBots = driveBots; C.doAct = doAct; C.S = S;

    function makeSeats(mode) {
      const lvl = opt.diff || 'Normal';
      const pool = shuffle(BOT_NAMES.slice(), Math.random);
      let me = 'You';
      try { const pr = JSON.parse(localStorage.getItem('gameplay:profile')); if (pr && (pr.username || pr.displayName)) me = String(pr.username || pr.displayName).slice(0, 16); } catch (e) {}
      const seats = [{ name: me, kind: 'me' }];
      const k = mode === 'solo' ? S.opponents(opt) : 0;
      for (let i = 0; i < k; i++) seats.push({ name: pool.pop(), kind: 'bot', lvl });
      return seats;
    }
    function newMatch() {
      M.tok++; clearTimeout(M.bt); M.over = false;
      M.cfg = S.cfg(opt, M);
      const seed = M.cfg.seed != null ? M.cfg.seed : null;
      T.rnd = seed != null ? mulberry(seed) : Math.random;
      M.s = S.create(M.cfg, M.seats.length, T.rnd);
      M.meta = metaNow();
      beginUi(0, M.meta);
      if (M.mode === 'online') M.seats.forEach((st, i) => { if (st.kind === 'net' && st.id) api.net.sendTo(st.id, { t: 'setup', seat: i, meta: { n: M.seats.length, names: M.meta.names, bot: M.meta.bot, mode: 'online', cfg: M.cfg } }); });
      pushAll(M.s.ev0 || []);
      driveBots();
    }
    function startSolo() {
      leaveNet();
      M.mode = 'solo'; M.role = 'local'; M.seats = makeSeats('solo');
      newMatch();
    }
    function leaveNet() { if (M.mode === 'online' || api.online) { try { api.net.close(); } catch (e) {} } M.players = []; }
    function leaveOnline() { M.tok++; clearTimeout(M.bt); M.s = null; M.role = 'local'; leaveNet(); showTitle(); }
    function rematch() { if (M.role !== 'host') return; newMatch(); }
    C.rematch = rematch;
    C.over = () => { M.over = true; };

    function hookNet() {
      if (M.hooked) return;
      M.hooked = true;
      api.net.on('data', onData);
      api.net.on('leave', p => { if (M.mode === 'online' && M.role === 'host' && p) seatToBot(p.id); });
      api.net.on('rejoin', p => { if (M.mode === 'online' && M.role === 'host' && p) sendSync(p.id); });
      api.net.on('lobby', () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); });
      api.net.on('close', reason => {
        if (M.mode !== 'online' || M.role === 'local') return;
        M.tok++; M.role = 'local'; M.s = null; clearTimeout(M.bt);
        snd.play('lose');
        const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
        const t = reason === 'kicked' ? 'The host removed you from the party.' : reason === 'host-left' ? 'The host ended the game.' : 'The connection to the host was lost.';
        C.showPane('left', `<div class="gx-box"><p class="gx-kick">Online</p><h3>${h}</h3><p>${t}</p><button class="gx-big g" data-a="lobby">Online lobby</button><button class="gx-big n" data-a="menu">Main menu</button></div>`, null, 'solid');
        M.mode = 'online';
      });
      api.interval(() => {
        if (M.mode !== 'online' || netEl.hidden) return;
        const on = api.net.connected || M.role === 'host';
        netEl.classList.toggle('bad', !on && M.role === 'guest');
        const hn = M.seats.filter(s => s.kind === 'net').length;
        netEl.lastChild.textContent = M.role === 'guest' && !api.net.connected ? 'Reconnecting…' : M.role === 'host' ? 'Online · ' + (hn + 1) + ' players' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
      }, 1000);
    }
    function sendSync(id) {
      if (M.role !== 'host' || !M.s) return;
      const i = M.seats.findIndex(s => s.id === id);
      if (i < 0) return;
      M.meta = metaNow();
      api.net.sendTo(id, { t: 'setup', seat: i, meta: { n: M.seats.length, names: M.meta.names, bot: M.meta.bot, mode: 'online', cfg: M.cfg } });
      const v = S.view(M.s, i); v.names = M.meta.names; v.bot = M.meta.bot;
      api.net.sendTo(id, { t: 'v', v, ev: [], meta: { names: M.meta.names, bot: M.meta.bot }, sync: 1 });
    }
    function seatToBot(id) {
      const i = M.seats.findIndex(s => s.id === id);
      if (i < 0) return;
      const st = M.seats[i];
      st.kind = 'bot'; st.lvl = opt.diff || 'Normal'; st.id = null; st.name = st.name + ' (CPU)';
      C.toast(st.name.replace(' (CPU)', '') + ' left. A CPU takes the seat.');
      pushAll([]); driveBots();
    }
    function onData(d, from) {
      if (!d || !d.t || !api.alive || M.mode !== 'online') return;
      if (api.net.role === 'host') {
        if (M.role !== 'host' || !M.s) return;
        const i = M.seats.findIndex(s => s.id === from);
        if (i < 0 || i === M.seat || M.seats[i].kind !== 'net') return;
        if (d.t === 'a' && d.a && typeof d.a === 'object') doAct(i, d.a);
      } else {
        if (d.t === 'setup') {
          M.tok++; M.mode = 'online'; M.role = 'guest'; M.cfg = d.meta.cfg;
          beginUi(d.seat, d.meta);
        } else if (d.t === 'v' && M.role === 'guest' && C.ui) {
          M.meta = Object.assign({}, M.meta, d.meta); d.v.names = d.meta.names; d.v.bot = d.meta.bot;
          M.view = d.v; C.ui.update(d.v, d.ev || [], { sync: !!d.sync });
        }
      }
    }
    async function startOnline() {
      M.tok++; const tok = M.tok;
      clearTimeout(M.bt); M.s = null;
      hookNet();
      C.hidePane(); stageClear(); M.mode = 'online'; M.role = null; M.meta = null;
      if (C.ui && C.ui.destroy) { C.ui.destroy(); C.ui = null; }
      C.showPane('conn', '<div class="gx-box"><p class="gx-kick">Online</p><h3>Opening the party…</h3></div>', null, 'solid');
      const o = Object.assign({ title: S.title }, S.online);
      const r = await api.net.room(o);
      if (!api.alive || tok !== M.tok) return;
      if (!r) { M.mode = 'title'; M.role = 'local'; return showTitle(); }
      M.role = r.role; M.players = r.players.slice(0, 8); M.bots = !!r.bots; M.size = +r.size || r.players.length;
      if (r.role === 'host') {
        const lvl = opt.diff || 'Normal', pool = shuffle(BOT_NAMES.slice(), Math.random);
        const live = M.players.filter((x, i) => !i || api.net.players.some(q => q.id === x.id && !q.away));
        M.seats = live.map((p, i) => ({ name: p.name, kind: i === 0 ? 'me' : 'net', id: i === 0 ? null : p.id }));
        const want = r.bots ? Math.max(M.seats.length, M.size) : M.seats.length;
        while (M.seats.length < Math.min(want, S.online.max)) M.seats.push({ name: pool.pop(), kind: 'bot', lvl });
        newMatch();
      } else {
        C.showPane('wait', '<div class="gx-box"><p class="gx-kick">Online</p><h3>Connected!</h3><p>Waiting for the host to deal…</p><div class="gx-row"><button class="gx-sm" data-a="leave">Leave</button></div></div>', null, 'solid');
        netEl.hidden = false;
      }
    }
    C.startOnline = startOnline;

    let lastPort = null;
    function fit() {
      const w = root.clientWidth || wrap.clientWidth, port = w < 600;
      if (port !== lastPort) { lastPort = port; root.classList.toggle('port', port); }
      const r = wrap.getBoundingClientRect();
      if (C.ui && C.ui.resize && r.width) C.ui.resize(r.width, r.height, port);
    }
    C.fit = fit;
    if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => fit()); ro.observe(wrap); ro.observe(root); api.timeout(() => {}, 0); }
    api.on(window, 'resize', fit);
    C.port = () => !!lastPort;

    C.start = () => {
      fit();
      api.interval(() => {
        if (!M.s || M.role === 'guest' || !S.tick) return;
        if (api.paused) { if (!M.pausedAt) M.pausedAt = Date.now(); return; }
        if (M.pausedAt) { if (S.shift) S.shift(M.s, Date.now() - M.pausedAt); M.pausedAt = 0; }
        let r = null;
        try { r = S.tick(M.s, Date.now()); } catch (e) { console.error(e); }
        if (r) { pushAll(r.ev || []); driveBots(); }
      }, 300);
      if (api.net.invite) startOnline(); else showTitle();
    };
    C.destroy = () => { M.tok++; clearTimeout(M.bt); snd.close(); if (C.ui && C.ui.destroy) C.ui.destroy(); };
    return C;
  }

  const Flip = (stage) => {
    let prev = new Map();
    return {
      snap() { prev = new Map(); stage.querySelectorAll('[data-k]').forEach(e => { const r = e.getBoundingClientRect(); prev.set(e.dataset.k, r); }); },
      rect(k) { return prev.get(k); },
      play(hints, dur, delays) {
        if (reduced()) return;
        stage.querySelectorAll('[data-k]').forEach(e => {
          const k = e.dataset.k, r = (hints && hints[k]) || prev.get(k);
          if (!r || !e.animate) return;
          const n = e.getBoundingClientRect();
          if (!n.width) return;
          const dx = r.left - n.left, dy = r.top - n.top, sx = r.width / n.width || 1, sy = r.height / n.height || 1;
          if (Math.abs(dx) + Math.abs(dy) < 1.5 && Math.abs(sx - 1) < .02) return;
          e.style.zIndex = 40;
          const a = e.animate([{ transformOrigin: '0 0', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: dur || 380, easing: 'cubic-bezier(.2,.8,.25,1)', delay: (delays && delays[k]) || 0, fill: 'backwards' });
          const done = () => { e.style.zIndex = ''; };
          a.onfinish = done; a.oncancel = done;
        });
      }
    };
  };

  function syncKeyed(parent, items) {
    const have = new Map();
    Array.from(parent.children).forEach(c => { if (c.dataset && c.dataset.k != null) have.set(c.dataset.k, c); });
    items.forEach((it, i) => {
      let e = have.get(it.k);
      if (e) have.delete(it.k);
      else { e = el('div', it.cls || ''); e.dataset.k = it.k; if (it.html != null) e.innerHTML = it.html; if (it.init) it.init(e); e._fresh = true; }
      if (it.cls != null && e.className !== it.cls) e.className = it.cls;
      if (parent.children[i] !== e) parent.insertBefore(e, parent.children[i] || null);
      if (it.upd) it.upd(e);
    });
    have.forEach(e => e.remove());
  }

  const GIN_RN = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const gRk = id => id % 13, gSu = id => (id / 13) | 0;
  const gPts = id => Math.min(10, (id % 13) + 1);
  const gSum = a => { let t = 0; for (const x of a) t += gPts(x); return t; };

  function ginCands(ids) {
    const res = [], byR = new Map(), bySR = new Map();
    ids.forEach((id, i) => {
      const r = gRk(id);
      if (!byR.has(r)) byR.set(r, []);
      byR.get(r).push(i);
      bySR.set(gSu(id) * 13 + r, i);
    });
    const add = list => { let m = 0, v = 0; for (const i of list) { m |= 1 << i; v += gPts(ids[i]); } res.push({ m, v, n: list.length, ids: list.map(i => ids[i]) }); };
    byR.forEach(l => {
      if (l.length === 3) add(l);
      else if (l.length === 4) { add(l); for (let k = 0; k < 4; k++) add(l.filter((x, j) => j !== k)); }
    });
    for (let s = 0; s < 4; s++) {
      for (let a = 0; a < 11; a++) {
        const run = [];
        for (let r = a; r < 13; r++) {
          const i = bySR.get(s * 13 + r);
          if (i === undefined) break;
          run.push(i);
          if (run.length >= 3) add(run.slice());
        }
      }
    }
    return res;
  }
  const ginMemo = new Map();
  function ginBest(ids) {
    const key = ids.slice().sort((a, b) => a - b).join(',');
    let o = ginMemo.get(key);
    if (o) return o;
    const c = ginCands(ids);
    let bv = -1, bn = -1, bsel = [];
    const sel = [];
    const rec = (i, used, val, cnt) => {
      if (val > bv || (val === bv && cnt > bn)) { bv = val; bn = cnt; bsel = sel.slice(); }
      for (let j = i; j < c.length; j++) if (!(c[j].m & used)) { sel.push(j); rec(j + 1, used | c[j].m, val + c[j].v, cnt + c[j].n); sel.pop(); }
    };
    rec(0, 0, 0, 0);
    const melds = bsel.map(j => c[j].ids), inM = new Set(); melds.forEach(m => m.forEach(x => inM.add(x)));
    const dead = ids.filter(x => !inM.has(x));
    o = { melds, dead, dw: gSum(dead) };
    if (ginMemo.size > 6000) ginMemo.clear();
    ginMemo.set(key, o);
    return o;
  }
  const ginIsSet = m => gRk(m[0]) === gRk(m[1]);
  function ginCanLay(melds, id) {
    const out = [], r = gRk(id), s = gSu(id);
    melds.forEach((m, i) => {
      if (ginIsSet(m)) { if (gRk(m[0]) === r && m.length < 4 && !m.some(x => gSu(x) === s)) out.push(i); }
      else if (gSu(m[0]) === s) {
        let lo = 99, hi = -1; for (const x of m) { lo = Math.min(lo, gRk(x)); hi = Math.max(hi, gRk(x)); }
        if (r === lo - 1 || r === hi + 1) out.push(i);
      }
    });
    return out;
  }
  function ginLayAdd(m, id) { m.push(id); if (!ginIsSet(m)) m.sort((a, b) => gRk(a) - gRk(b)); }

  const GIN_DEF = { target: 100, gin: 25, under: 25, big: 31, knockMax: 10, bigOn: true };

  function ginDeal(s) {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i), s.R);
    s.hands = [[], []];
    const nd = 1 - s.dealer;
    for (let i = 0; i < 10; i++) { s.hands[nd].push(deck.pop()); s.hands[s.dealer].push(deck.pop()); }
    s.disc = [deck.pop()]; s.stock = deck; s.kdisc = null;
    s.phase = 'up1'; s.turn = nd; s.drew = null; s.kn = null; s.res = null; s.stockOnly = false; s.handNo++;
    s.picks = [[], []]; s.turns = [0, 0]; s.ready = [true, true];
    return [{ k: 'deal' }];
  }
  function ginCreate(cfg, n, R) {
    const s = { cfg: Object.assign({}, GIN_DEF, cfg), R, scores: [0, 0], boxes: [0, 0], dealer: R() < .5 ? 0 : 1, handNo: 0, phase: 'up1', final: null, seatBot: [false, false] };
    s.ev0 = ginDeal(s);
    return s;
  }
  function ginEndHand(s, res, ev) {
    s.res = res; s.phase = 'between'; s.ready = [false, false];
    s.hands.forEach((h, i) => { res.hands = res.hands || []; res.hands[i] = h.slice(); });
    if (res.w >= 0) { s.scores[res.w] += res.pts; s.boxes[res.w]++; }
    res.scores = s.scores.slice();
    ev.push({ k: 'result', kind: res.kind, w: res.w });
    let champ = -1;
    if (res.w >= 0 && s.scores[res.w] >= s.cfg.target) champ = res.w;
    if (champ >= 0) {
      const lo = 1 - champ, tot = s.scores.slice();
      tot[champ] += 100 + 25 * s.boxes[champ]; tot[lo] += 25 * s.boxes[lo];
      const shut = s.boxes[lo] === 0;
      if (shut) tot[champ] *= 2;
      s.final = { w: champ, game: 100, box: [25 * s.boxes[0], 25 * s.boxes[1]], shut, tot, hands: s.boxes.slice() };
      res.over = true; s.phase = 'over';
    }
    s.dealer = res.kind === 'draw' ? s.dealer : 1 - s.dealer;
  }
  function ginShow(s, ev, kind, k, d, knDisc) {
    const o = 1 - k;
    let pts = 0, w = k;
    if (kind === 'gin') pts = s.cfg.gin + ginBest(s.hands[o]).dw;
    else if (kind === 'big') pts = s.cfg.big + ginBest(s.hands[o]).dw;
    else {
      const dwK = s.kn.dw, dwO = ginBest(s.hands[o]).dw;
      if (dwK < dwO) pts = dwO - dwK; else { w = o; kind = 'undercut'; pts = dwK - dwO + s.cfg.under; }
    }
    const res = { kind, w, pts, k, dwK: s.kn ? s.kn.dw : 0, dwO: ginBest(s.hands[o]).dw, melds: [[], []] };
    const bk = s.kn ? null : ginBest(s.hands[k]), bo = ginBest(s.hands[o]);
    res.dead = [[], []];
    if (s.kn) { res.melds[k] = s.kn.melds.map(m => m.slice()); res.dead[k] = s.kn.dead.slice(); res.lay = s.kn.lay.slice(); }
    else { res.melds[k] = bk.melds; res.dead[k] = bk.dead; res.lay = []; }
    res.melds[o] = bo.melds; res.dead[o] = bo.dead;
    if (knDisc != null) res.kdisc = knDisc;
    ginEndHand(s, res, ev);
  }
  function ginAct(s, p, a) {
    const ev = [];
    if (!a || typeof a.t !== 'string') return null;
    const ph = s.phase, h = s.hands[p];
    if (ph === 'between') {
      if (a.t !== 'ready' || s.ready[p]) return null;
      s.ready[p] = true;
      if (s.ready[0] && s.ready[1]) {
        if (s.final) { s.phase = 'over'; ev.push({ k: 'over' }); }
        else ev.push(...ginDeal(s));
      }
      return { ev };
    }
    if (ph === 'over') return null;
    if (s.turn !== p) return null;
    if (ph === 'up1' || ph === 'up2') {
      if (a.t === 'take') {
        const id = s.disc.pop(); h.push(id); s.drew = { id, from: 'disc' }; s.picks[p].push(id); s.stockOnly = false;
        ev.push({ k: 'draw', p, from: 'disc', id }); s.phase = 'discard'; return { ev };
      }
      if (a.t === 'pass') {
        ev.push({ k: 'pass', p });
        if (ph === 'up1') { s.phase = 'up2'; s.turn = 1 - p; }
        else { s.phase = 'draw'; s.turn = 1 - p; s.stockOnly = true; }
        return { ev };
      }
      return null;
    }
    if (ph === 'draw') {
      if (a.t === 'stock') {
        const id = s.stock.pop(); h.push(id); s.drew = { id, from: 'stock' }; s.stockOnly = false; s.phase = 'discard';
        ev.push({ k: 'draw', p, from: 'stock', id }); return { ev };
      }
      if (a.t === 'take' && !s.stockOnly) {
        const id = s.disc.pop(); h.push(id); s.drew = { id, from: 'disc' }; s.picks[p].push(id); s.phase = 'discard';
        ev.push({ k: 'draw', p, from: 'disc', id }); return { ev };
      }
      return null;
    }
    if (ph === 'discard') {
      if (a.t === 'big') {
        if (!s.cfg.bigOn || h.length !== 11 || ginBest(h).dw !== 0) return null;
        ev.push({ k: 'knock', p, kind: 'big' });
        ginShow(s, ev, 'big', p, 0, null); return { ev };
      }
      if ((a.t === 'disc' || a.t === 'knock') && h.includes(a.c)) {
        if (s.drew && s.drew.from === 'disc' && s.drew.id === a.c) return null;
        const rest = h.filter(x => x !== a.c), b = ginBest(rest);
        if (a.t === 'disc') {
          h.splice(h.indexOf(a.c), 1); s.disc.push(a.c); s.turns[p]++; s.drew = null;
          ev.push({ k: 'disc', p, id: a.c });
          if (s.stock.length <= 2) { ginEndHand(s, { kind: 'draw', w: -1, pts: 0, melds: [[], []] }, ev); return { ev }; }
          s.phase = 'draw'; s.turn = 1 - p; return { ev };
        }
        if (b.dw > s.cfg.knockMax) return null;
        s.hands[p] = rest; s.kdisc = a.c; s.drew = null;
        const gin = b.dw === 0;
        s.kn = { p, melds: b.melds.map(m => m.slice()), dead: b.dead.slice(), dw: b.dw, gin, lay: [] };
        ev.push({ k: 'knock', p, kind: gin ? 'gin' : 'knock', id: a.c });
        if (gin) { ginShow(s, ev, 'gin', p, 0, a.c); return { ev }; }
        s.phase = 'layoff'; s.turn = 1 - p; return { ev };
      }
      return null;
    }
    if (ph === 'layoff') {
      if (a.t === 'lay') {
        if (!h.includes(a.c)) return null;
        const opts = ginCanLay(s.kn.melds, a.c);
        const m = opts.includes(a.m) ? a.m : opts[0];
        if (m == null) return null;
        ginLayAdd(s.kn.melds[m], a.c); h.splice(h.indexOf(a.c), 1); s.kn.lay.push([a.c, m]);
        ev.push({ k: 'lay', p, id: a.c, m }); return { ev };
      }
      if (a.t === 'done') { ginShow(s, ev, 'knock', s.kn.p, 0, s.kdisc); return { ev }; }
      return null;
    }
    return null;
  }
  function ginView(s, p) {
    const o = 1 - p, rev = s.phase === 'between' || s.phase === 'over';
    const v = {
      seat: p, phase: s.phase, turn: s.turn, dealer: s.dealer, handNo: s.handNo, target: s.cfg.target, scores: s.scores.slice(), boxes: s.boxes.slice(),
      hand: s.hands[p].slice(), oppN: s.hands[o].length, stockN: s.stock.length, disc: s.disc.slice(), drew: s.turn === p && s.drew ? s.drew : null,
      stockOnly: !!s.stockOnly, ready: s.ready.slice(), final: s.final, cfg: { gin: s.cfg.gin, under: s.cfg.under, big: s.cfg.big, bigOn: s.cfg.bigOn, knockMax: s.cfg.knockMax }
    };
    if (s.kn) v.kn = { p: s.kn.p, melds: s.kn.melds.map(m => m.slice()), dw: s.kn.dw, gin: s.kn.gin, lay: s.kn.lay.slice() };
    if (rev && s.res) { v.res = s.res; v.oppHand = s.hands[o].slice(); }
    return v;
  }
  function ginFev(evs, p) { return evs.map(e => (e.k === 'draw' && e.from === 'stock' && e.p !== p) || (e.k === 'knock' && e.p !== p) ? Object.assign({}, e, { id: -1 }) : e); }

  const ginUnseen = (s, p) => {
    const seen = new Set(s.hands[p]); s.disc.forEach(x => seen.add(x));
    if (s.kn) { s.kn.melds.forEach(m => m.forEach(x => seen.add(x))); }
    return seen;
  };
  function ginPotential(s, p, rest, b) {
    const seen = ginUnseen(s, p), dead = b.dead;
    const live = id => (seen.has(id) ? 0 : 1);
    let pot = 0;
    for (let i = 0; i < dead.length; i++) for (let j = i + 1; j < dead.length; j++) {
      const a = dead[i], c = dead[j];
      if (gRk(a) === gRk(c)) {
        for (let su = 0; su < 4; su++) { const id = su * 13 + gRk(a); if (id !== a && id !== c) pot += live(id) * 1.2; }
      } else if (gSu(a) === gSu(c)) {
        const lo = Math.min(gRk(a), gRk(c)), hi = Math.max(gRk(a), gRk(c)), su = gSu(a);
        if (hi - lo === 1) { if (lo > 0) pot += live(su * 13 + lo - 1); if (hi < 12) pot += live(su * 13 + hi + 1); }
        else if (hi - lo === 2) pot += live(su * 13 + lo + 1) * .9;
      }
    }
    return pot;
  }
  function ginDanger(s, p, id) {
    const o = 1 - p, pk = s.picks[o];
    let d = 0;
    for (const x of pk) {
      if (gRk(x) === gRk(id)) d += 3;
      if (gSu(x) === gSu(id) && Math.abs(gRk(x) - gRk(id)) <= 2) d += 3 - Math.abs(gRk(x) - gRk(id)) * .8;
    }
    return d;
  }
  function ginFeeds(s, p, id) {
    const o = 1 - p, seen = ginUnseen(s, p), held = new Set(s.picks[o].filter(x => !seen.has(x)));
    const u = Math.min(.6, s.hands[o].length / Math.max(8, 52 - seen.size - held.size));
    const w = x => x === id ? 0 : held.has(x) ? 1 : seen.has(x) ? 0 : u;
    const r = gRk(id), su = gSu(id), at = k => k < 0 || k > 12 ? 0 : w(su * 13 + k);
    const q = [0, 1, 2, 3].filter(x => x !== su).map(x => w(x * 13 + r));
    return q[0] * q[1] + q[0] * q[2] + q[1] * q[2] + at(r - 2) * at(r - 1) + at(r - 1) * at(r + 1) + at(r + 1) * at(r + 2);
  }
  function ginBestDiscard(s, p, lvl) {
    const top = lvl === 'Hardest';
    if (top) lvl = 'Hard';
    const h = s.hands[p], forbid = s.drew && s.drew.from === 'disc' ? s.drew.id : -1;
    let best = null;
    for (const d of h) {
      if (d === forbid) continue;
      const rest = h.filter(x => x !== d), b = ginBest(rest);
      let sc = -b.dw * 10 + gPts(d) * (lvl === 'Easy' ? 0 : .2);
      if (lvl !== 'Easy') sc += ginPotential(s, p, rest, b) * (lvl === 'Hard' ? 1.7 : 1.2);
      if (lvl === 'Hard') sc -= ginDanger(s, p, d) * 1.3;
      if (top) sc -= ginFeeds(s, p, d) * 9;
      if (lvl === 'Normal' || lvl === 'Hard') {
        const sib = b.melds.some(m => m.includes(d));
        if (sib) sc -= 40;
      }
      if (!best || sc > best.sc) best = { d, sc, dw: b.dw, b };
    }
    return best;
  }
  function ginWantsDisc(s, p, lvl) {
    if (lvl === 'Hardest') lvl = 'Hard';
    const h = s.hands[p], c = s.disc[s.disc.length - 1], cur = ginBest(h).dw;
    const h11 = h.concat([c]);
    let bestAfter = 999, joins = false;
    for (const d of h11) {
      if (d === c) continue;
      const rest = h11.filter(x => x !== d), b = ginBest(rest);
      if (b.dw < bestAfter) bestAfter = b.dw;
      if (b.dw <= cur && b.melds.some(m => m.includes(c))) joins = true;
    }
    if (lvl === 'Easy') return joins && Math.random() < .6;
    if (bestAfter === 0) return true;
    if (joins) return true;
    if (lvl === 'Hard' && bestAfter <= cur - gPts(c) && cur <= 18) return true;
    return false;
  }
  function ginBotKnock(s, p, lvl, bd) {
    if (lvl === 'Hardest') lvl = 'Hard';
    const h = s.hands[p];
    let kb = null;
    for (const d of h) {
      if (s.drew && s.drew.from === 'disc' && s.drew.id === d) continue;
      const b = ginBest(h.filter(x => x !== d));
      if (b.dw <= s.cfg.knockMax && (!kb || b.dw < kb.dw || (b.dw === kb.dw && gPts(d) > gPts(kb.d)))) kb = { d, dw: b.dw };
    }
    if (!kb) return null;
    if (kb.dw === 0) return { t: 'knock', c: kb.d };
    if (lvl === 'Easy') return Math.random() < .75 ? { t: 'knock', c: kb.d } : null;
    const stockN = s.stock.length, picks = s.picks[1 - p].length, tur = s.turns[1 - p];
    if (lvl === 'Normal') return kb.dw <= 6 || (kb.dw <= 10 && stockN <= 18) ? { t: 'knock', c: kb.d } : null;
    const est = Math.max(4, 48 - 3.3 * tur - 4 * picks);
    if (kb.dw <= 2 || (kb.dw + 2 < est && kb.dw <= 10) || stockN <= 6) return { t: 'knock', c: kb.d };
    if (kb.dw <= 5 && bd && bd.dw <= 2) return null;
    return null;
  }
  function ginBot(s, p, lvl) {
    const h = s.hands[p], ph = s.phase;
    if (ph === 'between') return { t: 'ready' };
    if (ph === 'up1' || ph === 'up2') return ginWantsDisc(s, p, lvl) ? { t: 'take' } : { t: 'pass' };
    if (ph === 'draw') return !s.stockOnly && ginWantsDisc(s, p, lvl) ? { t: 'take' } : { t: 'stock' };
    if (ph === 'discard') {
      if (s.cfg.bigOn && h.length === 11 && ginBest(h).dw === 0) return { t: 'big' };
      const bd = ginBestDiscard(s, p, lvl);
      const k = ginBotKnock(s, p, lvl, bd);
      if (k) return k;
      if (lvl === 'Easy' && Math.random() < .25) {
        const forbid = s.drew && s.drew.from === 'disc' ? s.drew.id : -1;
        const c = h.filter(x => x !== forbid); return { t: 'disc', c: c[Math.floor(Math.random() * c.length)] };
      }
      return { t: 'disc', c: bd.d };
    }
    if (ph === 'layoff') {
      const dead = ginBest(h).dead;
      let pick = null;
      for (const id of dead.slice().sort((a, b) => gPts(b) - gPts(a))) {
        const o = ginCanLay(s.kn.melds, id);
        if (o.length) { pick = { t: 'lay', c: id, m: o[0] }; break; }
      }
      return pick || { t: 'done' };
    }
    return null;
  }
  const ginWho = s => s.phase === 'between' ? [0, 1].filter(i => !s.ready[i]) : s.phase === 'over' ? [] : [s.turn];

  const SUIT_PATH = [
    'M12 1.5C12 1.5 3 8.6 3 14.4a4.6 4.6 0 0 0 8 3.1c-.1 1.9-.9 3.3-2.5 4.5h7c-1.6-1.2-2.4-2.6-2.5-4.5a4.6 4.6 0 0 0 8-3.1C21 8.6 12 1.5 12 1.5z',
    'M12 22C12 22 2.4 15.4 2.4 8.8A5.1 5.1 0 0 1 12 6.3a5.1 5.1 0 0 1 9.6 2.5C21.6 15.4 12 22 12 22z',
    'M12 1.2 20.6 12 12 22.8 3.4 12z',
    'M12 1.6a4.7 4.7 0 0 0-4.3 6.6A4.9 4.9 0 1 0 10.6 16.6c-.1 2-.9 3.3-2.4 4.4h7.6c-1.5-1.1-2.3-2.4-2.4-4.4A4.9 4.9 0 1 0 16.3 8.2 4.7 4.7 0 0 0 12 1.6z'
  ];
  const cardUri = svg => "url('data:image/svg+xml;utf8," + encodeURIComponent(svg).replace(/'/g, '%27') + "')";
  const pipAt = (s, x, y, sz, col, rot) => `<path d="${SUIT_PATH[s]}" fill="${col}" transform="translate(${x - sz / 2} ${y - sz / 2}) scale(${sz / 24})${rot ? ` rotate(180 12 12)` : ''}"/>`;
  const PIPS = {
    1: [[50, 70]], 2: [[50, 30], [50, 110]], 3: [[50, 30], [50, 70], [50, 110]],
    4: [[30, 30], [70, 30], [30, 110], [70, 110]], 5: [[30, 30], [70, 30], [50, 70], [30, 110], [70, 110]],
    6: [[30, 30], [70, 30], [30, 70], [70, 70], [30, 110], [70, 110]], 7: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70], [30, 110], [70, 110]],
    8: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70], [50, 90], [30, 110], [70, 110]],
    9: [[30, 30], [70, 30], [30, 57], [70, 57], [50, 70], [30, 83], [70, 83], [30, 110], [70, 110]],
    10: [[30, 30], [70, 30], [50, 44], [30, 57], [70, 57], [30, 83], [70, 83], [50, 96], [30, 110], [70, 110]]
  };
  function courtArt(r, s, col) {
    const robe = col === '#d1202c' ? '#c9262f' : '#26324f', trim = '#e2b43a', sk = '#f4d6ae', hair = r === 11 ? '#7a4a1e' : '#3a2a1a';
    let half = `<path d="M24 70 Q27 50 50 48 Q73 50 76 70 Z" fill="${robe}" stroke="#222" stroke-width="1"/><path d="M36 52 L50 66 L64 52" fill="none" stroke="${trim}" stroke-width="2"/><circle cx="50" cy="40" r="9" fill="${sk}" stroke="#222" stroke-width="1"/>`;
    if (r === 12) half += `<path d="M39 38 Q38 28 50 27 Q62 28 61 38 Q58 31 50 32 Q42 31 39 38Z" fill="${hair}"/><path d="M39 38 Q36 50 40 56 L43 46Z M61 38 Q64 50 60 56 L57 46Z" fill="${hair}"/><path d="M41 28 L43 21 L47 26 L50 19 L53 26 L57 21 L59 28Z" fill="${trim}" stroke="#222" stroke-width=".8"/>`;
    else if (r === 13 - 1 + 0 && false) half += '';
    else if (r === 11) half += `<path d="M39 36 Q40 26 50 26 Q61 26 61 36Z" fill="${robe}" stroke="#222" stroke-width=".8"/><path d="M40 34 Q50 30 62 34 L64 30 Q50 27 38 31Z" fill="${trim}"/><path d="M58 28 Q70 16 74 24 Q66 22 60 31Z" fill="#fff" stroke="#999" stroke-width=".6"/>`;
    else half += `<path d="M41 44 Q50 62 59 44 Q58 52 50 55 Q42 52 41 44Z" fill="#cfcfcf" stroke="#777" stroke-width=".6"/><path d="M40 33 L42 22 L46 28 L50 20 L54 28 L58 22 L60 33Z" fill="${trim}" stroke="#222" stroke-width=".8"/><circle cx="50" cy="26" r="1.6" fill="#d1202c"/>`;
    half += `<circle cx="46.5" cy="40" r="1" fill="#222"/><circle cx="53.5" cy="40" r="1" fill="#222"/>`;
    const sc = `<g transform="rotate(180 50 70)">${half}</g>`;
    return `<rect x="22" y="22" width="56" height="96" rx="3" fill="#fbf3dc" stroke="${col}" stroke-width="1.4"/><path d="M22 70 L78 70" stroke="${col}" stroke-width=".8" opacity=".5"/><g>${half}</g>${sc}${pipAt(s, 30, 30 + 3, 11, col)}${pipAt(s, 70, 110 - 3, 11, col, 1)}`;
  }
  const faceCache = new Map();
  function cardFace(id) {
    let u = faceCache.get(id);
    if (u) return u;
    const r = id % 13, s = (id / 13) | 0, col = s === 1 || s === 2 ? '#d1202c' : '#17171c', rn = GIN_RN[r];
    let g = '';
    if (r >= 10) g = courtArt(r, s, col);
    else PIPS[r + 1].forEach(([x, y]) => { g += pipAt(s, x, y, r === 0 ? 40 : 17, col, y > 70); });
    const idx = `<text x="14" y="${rn === '10' ? 22 : 23}" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-weight="700" font-size="${rn === '10' ? 19 : 22}" fill="${col}" ${rn === '10' ? 'letter-spacing="-1.5"' : ''}>${rn}</text>${pipAt(s, 14, 36, 13, col)}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><rect x=".6" y=".6" width="98.8" height="138.8" rx="8" fill="#fff" stroke="#b9b9c2" stroke-width="1.2"/>${g}${idx}<g transform="rotate(180 50 70)">${idx}</g></svg>`;
    u = cardUri(svg); faceCache.set(id, u); return u;
  }
  let backUri = null;
  function cardBack() {
    if (backUri) return backUri;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><defs><pattern id="p" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#1c3f93"/><path d="M0 5h10M5 0v10" stroke="#3f68c4" stroke-width="1.2"/><circle cx="5" cy="5" r="1.6" fill="#8fb0ee"/></pattern></defs><rect x=".6" y=".6" width="98.8" height="138.8" rx="8" fill="#fff" stroke="#b9b9c2" stroke-width="1.2"/><rect x="6" y="6" width="88" height="128" rx="4" fill="url(#p)" stroke="#102a69" stroke-width="1.5"/><rect x="14" y="14" width="72" height="112" rx="3" fill="none" stroke="#e9eefc" stroke-width="1.6"/><ellipse cx="50" cy="70" rx="19" ry="26" fill="#12327a" stroke="#e9eefc" stroke-width="1.6"/><path d="M50 52 58 70 50 88 42 70Z" fill="#e9eefc"/></svg>`;
    backUri = cardUri(svg); return backUri;
  }

  const gnCss = (id) => {
    const p = '.gm-' + id;
    return `
${p}{--f1:#2d8a55;--f2:#0d3d24}
${p} .gn-tbl{position:absolute;inset:0;pointer-events:none}
${p} .gn-tbl::before{content:"";position:absolute;left:8%;right:8%;top:10%;bottom:6%;border-radius:50%;border:2px solid rgba(255,255,255,.08);box-shadow:inset 0 0 60px rgba(0,0,0,.18)}
${p} .gn-tbl b{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:900 calc(var(--cw)*.62) var(--sans);letter-spacing:.12em;color:rgba(255,255,255,.045);text-transform:uppercase;white-space:nowrap}
${p} .gn-cards{position:absolute;inset:0}
${p} .gcw{position:absolute;pointer-events:auto;transition:filter .2s}
${p} .gc{position:absolute;inset:0;border-radius:calc(var(--cw)*.09);background-size:100% 100%;background-repeat:no-repeat;box-shadow:0 1px 2px rgba(0,0,0,.45),0 3px 9px rgba(0,0,0,.28);transition:transform .2s cubic-bezier(.2,.8,.3,1),box-shadow .2s,filter .2s}
${p} .gcw.hit{cursor:pointer}
${p} .gcw.hit:hover .gc{transform:translateY(calc(var(--cw)*-.1)) rotate(var(--r,0deg))}
${p} .gcw.sel .gc{transform:translateY(calc(var(--cw)*-.26)) rotate(var(--r,0deg));box-shadow:0 0 0 3px var(--gold),0 8px 18px rgba(0,0,0,.4)}
${p} .gcw.dim .gc{filter:brightness(.62) saturate(.8)}
${p} .gcw.lay .gc{box-shadow:0 0 0 3px #5be2ff,0 3px 9px rgba(0,0,0,.28)}
${p} .gcw.new .gc{animation:gn-pop .45s cubic-bezier(.2,1.3,.4,1)}
@keyframes gn-pop{from{transform:scale(.7) rotateY(90deg);opacity:0}to{transform:none;opacity:1}}
${p} .gcw.drag{z-index:60!important}
${p} .gcw.drag .gc{transition:none;box-shadow:0 14px 26px rgba(0,0,0,.5)}
${p} .gn-score{position:absolute;left:50%;top:8px;transform:translateX(-50%);display:flex;align-items:center;gap:calc(var(--cw)*.12);padding:5px 12px;border-radius:999px;background:rgba(0,0,0,.34);border:2px solid rgba(255,255,255,.14);font:900 calc(var(--cw)*.17) var(--sans);white-space:nowrap;z-index:5}
${p} .gn-score .s{display:flex;align-items:center;gap:6px;padding:2px 8px 2px 2px;border-radius:999px;border:2px solid transparent;transition:border-color .2s,background .2s}
${p} .gn-score .s.on{border-color:var(--gold);background:rgba(242,195,75,.14)}
${p} .gn-score .s .gx-av{width:calc(var(--cw)*.36);height:calc(var(--cw)*.36);font-size:calc(var(--cw)*.17);position:relative}
${p} .gn-score .s .dl{position:absolute;right:-5px;bottom:-5px;width:calc(var(--cw)*.2);height:calc(var(--cw)*.2);border-radius:50%;background:#fff;color:#111;font:900 calc(var(--cw)*.12) var(--sans);display:grid;place-items:center;border:1px solid #111}
${p} .gn-score .m{font:800 calc(var(--cw)*.12) var(--sans);color:rgba(255,255,255,.7);text-align:center;line-height:1.15}
${p} .gn-score .m b{display:block;color:#fff;font-size:calc(var(--cw)*.14)}
${p} .gn-status{position:absolute;left:8%;right:8%;text-align:center;font:900 calc(var(--cw)*.2) var(--sans);text-shadow:0 2px 4px rgba(0,0,0,.55);pointer-events:none;z-index:4;min-height:1.3em}
${p} .gn-status small{display:block;font:700 calc(var(--cw)*.14) var(--sans);opacity:.8}
${p} .gn-lbl{position:absolute;text-align:center;font:900 calc(var(--cw)*.13) var(--sans);letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.62);pointer-events:none;z-index:2;white-space:nowrap}
${p} .gn-act{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:calc(var(--cw)*.12);z-index:7;pointer-events:none}
${p} .gn-act button{pointer-events:auto;min-height:calc(var(--cw)*.6);padding:0 calc(var(--cw)*.3);border-radius:calc(var(--cw)*.3);border:3px solid #fff;font:900 calc(var(--cw)*.2) var(--sans);color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.35),0 8px 14px rgba(0,0,0,.3);text-shadow:0 2px 0 rgba(0,0,0,.25)}
${p} .gn-act button:active{transform:translateY(2px)}
${p} .gn-act .k{background:linear-gradient(#ff5d4d,#c71b10)}
${p} .gn-act .g{background:linear-gradient(#45c463,#1f8a3a)}
${p} .gn-act .n{background:linear-gradient(#5a6485,#394260)}
${p} .gn-act .y{background:linear-gradient(#ffd84a,#e6a800);color:#2a1e00;text-shadow:none}
${p} .gn-act .pulse{animation:gn-pulse .7s infinite alternate}
@keyframes gn-pulse{from{transform:scale(1)}to{transform:scale(1.07)}}
${p} .gn-dw{position:absolute;left:10px;z-index:5;padding:4px 10px;border-radius:12px;background:rgba(0,0,0,.4);font:800 calc(var(--cw)*.14) var(--sans);pointer-events:none}
${p} .gn-dw b{color:var(--gold)}
${p} .gn-tools{position:absolute;right:10px;z-index:5;display:flex;gap:6px}
${p} .gn-tools button{padding:0 10px;min-height:calc(var(--cw)*.4);border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(0,0,0,.36);color:#fff;font:800 calc(var(--cw)*.13) var(--sans)}
${p} .gn-tools button.on{background:var(--gold);color:#1b1b1f;border-color:#fff}
${p} .gn-pile{position:absolute;border-radius:calc(var(--cw)*.1);z-index:1}
${p} .gn-pile.glow{box-shadow:0 0 0 4px rgba(242,195,75,.9),0 0 26px 6px rgba(242,195,75,.5);animation:gn-glow 1s infinite alternate}
@keyframes gn-glow{from{box-shadow:0 0 0 3px rgba(242,195,75,.6),0 0 12px 2px rgba(242,195,75,.3)}to{box-shadow:0 0 0 4px rgba(242,195,75,1),0 0 28px 8px rgba(242,195,75,.6)}}
${p} .gn-pile.hit{cursor:pointer}
${p} .gn-res{position:absolute;left:4%;right:4%;text-align:center;z-index:6;pointer-events:none}
${p} .gn-res h4{margin:0;font:900 calc(var(--cw)*.34) var(--sans);text-shadow:0 3px 0 rgba(0,0,0,.4);color:var(--gold)}
${p} .gn-res p{margin:2px 0 0;font:800 calc(var(--cw)*.16) var(--sans);color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.6)}
${p} .gn-side{position:absolute;left:10px;z-index:5;font:900 calc(var(--cw)*.14) var(--sans);color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.6);pointer-events:none}
${p} .gn-side small{opacity:.75;font-weight:800;margin-left:6px}
${p} .gn-meld{position:absolute;border-radius:calc(var(--cw)*.08);z-index:1;pointer-events:none;background:rgba(255,255,255,.07);border:2px dashed rgba(255,255,255,.22)}
${p} .gn-meld.tgt{pointer-events:auto;cursor:pointer;border-color:var(--gold);background:rgba(242,195,75,.22);animation:gn-glow 1s infinite alternate}
${p} .gn-drop{position:absolute;border-radius:calc(var(--cw)*.12);border:3px dashed rgba(255,255,255,.55);background:rgba(255,255,255,.1);z-index:1;pointer-events:none;opacity:0;transition:opacity .15s}
${p} .gn-drop.on{opacity:1}
`;
  };

  function ginUi(C) {
    const { api, stage, snd, M } = C;
    const flip = Flip(stage);
    stage.innerHTML = `<div class="gn-tbl"><b>Gin Rummy</b></div><div class="gn-cards"></div>`;
    const layer = stage.querySelector('.gn-cards'), tbl = stage.querySelector('.gn-tbl');
    const parts = {};
    const mk = (cls, name, html) => { const e = el('div', cls, html); stage.append(e); parts[name] = e; return e; };
    mk('', 'melds'); stage.insertBefore(parts.melds, layer);
    mk('gn-score', 'score'); mk('gn-status', 'status'); mk('gn-act', 'act'); mk('gn-lbl', 'lblS'); mk('gn-lbl', 'lblD'); mk('gn-dw', 'dw'); mk('gn-tools', 'tools');
    mk('gn-pile', 'pS'); mk('gn-pile', 'pD'); mk('gn-res', 'res'); mk('gn-side', 'sideO'); mk('gn-side', 'sideM'); mk('gn-drop', 'drop');
    parts.tools.innerHTML = '<button data-s="auto">Auto</button><button data-s="suit">Suit</button><button data-s="rank">Rank</button>';
    let L = { W: 880, H: 550, port: false, cw: 80, ch: 112 };
    let V = null, sel = -1, layPick = -1, order = [], sortMode = 'auto', drag = null, lastHand = -1, busyUntil = 0, finalT = 0, hintTgt = -1, selMeld = false;
    const now = () => performance.now();

    function resize(W, H, port) {
      const cw = port ? clamp(Math.min(W * .165, H * .115), 38, 80) : clamp(Math.min(W * .092, H * .15), 40, 100);
      L = { W, H, port, cw, ch: cw * 1.4 };
      stage.style.setProperty('--cw', cw + 'px');
      if (V) render(V, [], true);
    }
    function sortedHand(v) {
      const h = v.hand.slice();
      if (sortMode === 'suit') return { ids: h.sort((a, b) => gSu(a) - gSu(b) || gRk(a) - gRk(b)), groups: null };
      if (sortMode === 'rank') return { ids: h.sort((a, b) => gRk(a) - gRk(b) || gSu(a) - gSu(b)), groups: null };
      if (sortMode === 'manual') {
        order = order.filter(x => h.includes(x)); h.forEach(x => { if (!order.includes(x)) order.push(x); });
        return { ids: order.slice(), groups: null };
      }
      const b = ginBest(h);
      const gs = b.melds.map(m => m.slice().sort((a, c) => gSu(a) - gSu(c) || gRk(a) - gRk(c)));
      gs.sort((a, c) => gRk(a[0]) - gRk(c[0]) || gSu(a[0]) - gSu(c[0]));
      const dead = b.dead.slice().sort((a, c) => gRk(a) - gRk(c) || gSu(a) - gSu(c));
      if (dead.length) gs.push(dead);
      const ids = gs.flat();
      return { ids, groups: gs.map(g => g.length), dead: dead.length ? gs.length - 1 : -1 };
    }
    function handPos(n, groups) {
      const { W, H, port, cw, ch } = L, avail = W * (port ? .97 : .9);
      const gap = groups ? groups.length - 1 : 0, gw = cw * .2;
      let step = Math.min(cw * .74, (avail - cw - gap * gw) / Math.max(1, n - 1));
      step = Math.max(step, cw * .3);
      const total = (n - 1) * step + cw + gap * gw, x0 = (W - total) / 2, y = H - ch - (port ? 12 : H * .035);
      const out = []; let gi = 0, left = groups ? groups[0] : 1e9, x = x0;
      for (let i = 0; i < n; i++) {
        if (groups && left === 0) { gi++; left = groups[gi]; x += gw; }
        out.push({ x, y, grp: gi }); x += step; left--;
      }
      return out;
    }

    function status(v) {
      const me = v.seat, mine = v.turn === me, ph = v.phase, on = v.names[1 - me];
      if (ph === 'up1' || ph === 'up2') return mine ? ['Take the upcard or pass', ph === 'up2' ? 'The other player passed' : ''] : [`${on} is considering the upcard`, ''];
      if (ph === 'draw') return mine ? [v.stockOnly ? 'Draw from the stock' : 'Draw from the stock or take the discard', v.stockOnly ? 'Both players passed the upcard' : ''] : [`${on} is drawing…`, ''];
      if (ph === 'discard') return mine ? ['Discard a card', canKnockAny(v) ? 'You can knock - or keep going for gin' : 'Tap a card, then Discard (or drag it up)'] : [`${on} is thinking…`, ''];
      if (ph === 'layoff') return mine ? ['Lay off your cards', `${on} knocked - add cards to their melds, then press Done`] : [`${on} is laying off cards…`, ''];
      return ['', ''];
    }
    function knockOptions(v) {
      const h = v.hand; if (h.length !== 11) return null;
      let best = null;
      for (const d of h) {
        if (v.drew && v.drew.from === 'disc' && v.drew.id === d) continue;
        const b = ginBest(h.filter(x => x !== d));
        if (b.dw <= v.cfg.knockMax) {
          const o = { d, dw: b.dw };
          if (!best || o.dw < best.dw || (o.dw === best.dw && gPts(d) > gPts(best.d))) best = o;
        }
      }
      return best;
    }
    const canKnockAny = v => v.turn === v.seat && v.phase === 'discard' && !!knockOptions(v);
    function knockFor(v, id) {
      if (v.drew && v.drew.from === 'disc' && v.drew.id === id) return null;
      const b = ginBest(v.hand.filter(x => x !== id));
      return b.dw <= v.cfg.knockMax ? b.dw : null;
    }

    function boardGeom(groups) {
      const { W, port, cw } = L;
      let bw = cw * (port ? .62 : .74);
      const need = (w, rt) => groups.reduce((a, g) => a + (g.length - 1) * w * rt + w, 0) + (groups.length - 1) * w * .4;
      const lim = W * .95;
      if (need(bw, .3) > lim) bw *= lim / need(bw, .3);
      let rt = .56; while (need(bw, rt) > lim && rt > .3) rt -= .02;
      return { bw, bh: bw * 1.4, rt, gw: bw * .4 };
    }
    function boardCards(v, pos) {
      const res = v.res, kn = v.kn;
      return (melds, dead, y) => {
        const groups = melds.concat(dead.length ? [dead] : []);
        const g = boardGeom(groups), step = g.bw * g.rt;
        const widths = groups.map(x => (x.length - 1) * step + g.bw);
        const total = widths.reduce((a, b) => a + b, 0) + (groups.length - 1) * g.gw;
        let x = (L.W - total) / 2;
        const rows = [];
        groups.forEach((grp, gi) => {
          const isDead = gi >= melds.length;
          grp.forEach((id, i) => pos.push({ k: 'c' + id, id, x: x + i * step, y, w: g.bw, h: g.bh, z: 10 + i, lay: !isDead && (res ? (res.lay || []).some(l => l[0] === id) : (kn && kn.lay.some(l => l[0] === id))), face: 1, dim: isDead ? 1 : 0 }));
          if (!isDead) rows.push({ x: x - 5, y: y - 5, w: widths[gi] + 10, h: g.bh + 10, mi: gi });
          x += widths[gi] + g.gw;
        });
        return { rows, bh: g.bh, endX: x - g.gw, startX: (L.W - total) / 2, bw: g.bw, step };
      };
    }

    function layoutAll(v) {
      const { W, H, port, cw, ch } = L, pos = [], me = v.seat, op = 1 - me;
      const showdown = (v.phase === 'between' || v.phase === 'over') && v.res;
      const lay = v.phase === 'layoff';
      const pw = cw, ph = ch;
      const cy = port ? H * .335 : H * .36;
      const sx = W / 2 - cw * .62 - (port ? 0 : cw * .18), dxp = W / 2 + cw * .62 + (port ? 0 : cw * .18);
      const R = { pS: { x: sx - cw / 2, y: cy - ch / 2, w: cw, h: ch }, pD: { x: dxp - cw / 2, y: cy - ch / 2, w: cw, h: ch } };
      v.__R = R;
      const info = { tgt: [], meldRects: [], handIds: [], handPos: [], R };
      if (!showdown && !lay) {
        for (let i = 0; i < 3; i++) if (v.stockN > i * 8 || (i === 0 && v.stockN > 0)) pos.push({ k: 'stk' + i, x: R.pS.x - i * 1.5, y: R.pS.y - i * 1.5, w: cw, h: ch, z: 1 + i, back: 1 });
        const top = v.disc.slice(-3);
        top.forEach((id, i) => {
          const rot = (((id * 37) % 11) - 5) * (i === top.length - 1 ? .3 : .8);
          pos.push({ k: 'c' + id, id, x: R.pD.x + (i - (top.length - 1)) * 1.5, y: R.pD.y + (i - (top.length - 1)) * 1.5, w: cw, h: ch, z: 1 + i, face: 1, rot, disc: i === top.length - 1 });
        });
      }
      const oppKn = lay && v.kn && v.kn.p === op;
      if (!showdown && !oppKn) {
        const on = v.oppN, ow = cw * (port ? .52 : .6), oh = ow * 1.4, avail = W * (port ? .62 : .5);
        const step = Math.min(ow * .55, (avail - ow) / Math.max(1, on - 1)), tot = (on - 1) * step + ow, x0 = (W - tot) / 2, oy = port ? 78 : H * .12;
        for (let i = 0; i < on; i++) pos.push({ k: 'o' + i, x: x0 + i * step, y: oy, w: ow, h: oh, z: 1 + i, back: 1, rot: (i - (on - 1) / 2) * 1.6 });
        info.oppY = oy; info.oppH = oh;
      }
      if (lay || showdown) {
        const place = boardCards(v, pos);
        if (lay && v.kn) {
          const knocker = v.kn.p, y1 = port ? H * .2 : H * .22;
          const mine = knocker === me;
          const meldsFull = v.kn.melds;
          const o = place(meldsFull, mine ? v.hand.filter(x => !meldsFull.flat().includes(x)) : [], y1);
          info.meldRects = o.rows; info.bh = o.bh; info.layY = y1; info.allRows = o.rows;
          if (!mine) {
            const dn = v.oppN - (meldsFull.reduce((a, m) => a + m.length, 0) - v.kn.lay.length);
            for (let i = 0; i < dn; i++) pos.push({ k: 'o' + i, x: o.endX + o.bw * .4 + i * o.step, y: y1, w: o.bw, h: o.bh, z: 10 + i, back: 1 });
          }
        } else if (showdown) {
          const r = v.res, y0 = port ? H * .3 : H * .235, y1 = port ? H * .56 : H * .56;
          const o = place(r.melds[op], r.dead ? r.dead[op] : [], y0);
          const o2 = place(r.melds[me], r.dead ? r.dead[me] : [], y1);
          info.rowY = [y0, y1]; info.bh = o.bh; info.allRows = o.rows.concat(o2.rows);
        }
      }
      if (!showdown && !(lay && v.kn && v.kn.p === me)) {
        const { ids, groups, dead } = sortedHand(v);
        const hp = handPos(ids.length, groups);
        ids.forEach((id, i) => pos.push({ k: 'c' + id, id, x: hp[i].x, y: hp[i].y, w: cw, h: ch, z: 20 + i, face: 1, hand: 1, i, dw: groups && hp[i].grp === dead }));
        info.handIds = ids; info.handPos = hp;
      }
      return { pos, info };
    }

    function canDiscard(v) { return v.turn === v.seat && v.phase === 'discard'; }

    function render(v, evs, resizeOnly) {
      V = v;
      const { W, H, port, cw, ch } = L, me = v.seat, op = 1 - me;
      const mine = v.turn === me;
      if (!resizeOnly) flip.snap();
      const { pos, info } = layoutAll(v);
      const R = info.R;
      const showdown = (v.phase === 'between' || v.phase === 'over') && v.res;
      const lay = v.phase === 'layoff';
      const items = pos.map(p => ({
        k: p.k,
        cls: 'gcw' + (p.hand && sel === p.id ? ' sel' : '') + (p.lay ? ' lay' : '') + (p.dim && showdown ? ' dim' : '') + (p.hand || p.disc || (lay && mine && v.kn.p !== me && p.id != null && v.hand.includes(p.id)) ? ' hit' : ''),
        html: '<div class="gc"></div>',
        upd(e) {
          const s = e.style;
          s.left = p.x + 'px'; s.top = p.y + 'px'; s.width = p.w + 'px'; s.height = p.h + 'px'; s.zIndex = p.z || 1;
          const g = e.firstChild;
          if (p.back) { if (g.dataset.f !== 'b') { g.dataset.f = 'b'; g.style.backgroundImage = cardBack(); } }
          else { const f = 'f' + p.id; if (g.dataset.f !== f) { g.dataset.f = f; g.style.backgroundImage = cardFace(p.id); } }
          g.style.setProperty('--r', (p.rot || 0) + 'deg'); if (!(p.hand && sel === p.id)) g.style.transform = p.rot ? `rotate(${p.rot}deg)` : '';
          else g.style.transform = '';
          if (e._fresh && !p.back && !resizeOnly && (showdown || lay) && !p.hand) e.classList.add('new');
          e._fresh = false;
        }
      }));
      syncKeyed(layer, items);
      const t = ((V.phase === 'between' || V.phase === 'over') ? 0 : 0);
      for (const e of layer.querySelectorAll('.gcw.new')) { const x = e; setTimeout(() => x.classList.remove('new'), 520); }
      Object.assign(parts.pS.style, { left: R.pS.x + 'px', top: R.pS.y + 'px', width: cw + 'px', height: ch + 'px', display: showdown || lay ? 'none' : '' });
      Object.assign(parts.pD.style, { left: R.pD.x + 'px', top: R.pD.y + 'px', width: cw + 'px', height: ch + 'px', display: showdown || lay ? 'none' : '' });
      const canStock = mine && v.phase === 'draw', canDisc = mine && ((v.phase === 'draw' && !v.stockOnly) || v.phase === 'up1' || v.phase === 'up2') && v.disc.length > 0;
      const canStk = mine && v.phase === 'draw';
      parts.pS.className = 'gn-pile' + (canStk ? ' glow hit' : '');
      parts.pD.className = 'gn-pile' + (canDisc ? ' glow hit' : '');
      parts.lblS.style.cssText = `left:${R.pS.x}px;top:${R.pS.y + ch + 6}px;width:${cw}px;display:${showdown || lay ? 'none' : ''}`;
      parts.lblD.style.cssText = `left:${R.pD.x}px;top:${R.pD.y + ch + 6}px;width:${cw}px;display:${showdown || lay ? 'none' : ''}`;
      parts.lblS.textContent = `Stock ${v.stockN}`; parts.lblD.textContent = v.disc.length ? 'Discard' : '';
      const st = status(v);
      parts.status.innerHTML = st[0] + (st[1] ? `<small>${st[1]}</small>` : '');
      parts.status.style.top = (showdown ? -999 : (lay ? (info.layY + info.bh + 16) : R.pS.y + ch + 6 + cw * .3)) + 'px';
      parts.status.style.display = showdown ? 'none' : '';
      scoreBar(v);
      actions(v, info);
      const hp = info.handPos;
      const handTop = hp.length ? hp[0].y : H - ch;
      parts.dw.style.display = 'none'; parts.tools.style.display = 'none';
      if (!showdown && info.handIds.length) {
        const h = v.hand, dw = v.phase === 'discard' && h.length === 11 ? (knockBest(v)) : ginBest(h).dw;
        parts.dw.style.display = ''; parts.dw.style.top = (handTop - cw * .42) + 'px';
        parts.dw.innerHTML = `Deadwood <b>${dw}</b>`;
        parts.tools.style.display = ''; parts.tools.style.top = (handTop - cw * .46) + 'px';
        parts.tools.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.s === sortMode));
      }
      renderRes(v, info);
      const tg = lay && layPick >= 0 ? ginCanLay(v.kn.melds, layPick) : [];
      parts.melds.innerHTML = (info.allRows || []).map(r => `<div class="gn-meld${lay && tg.includes(r.mi) ? ' tgt' : ''}" style="left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px"></div>`).join('');
      if (!resizeOnly) {
        const hints = {}, delays = {};
        const rect = e => { const r = layer.getBoundingClientRect(); return e; };
        const pr = k => flip.rect(k);
        const stockRect = parts.pS.getBoundingClientRect(), discRect = parts.pD.getBoundingClientRect();
        (evs || []).forEach(ev => {
          if (ev.k === 'draw') {
            if (ev.p === me) hints['c' + ev.id] = ev.from === 'stock' ? stockRect : (flip.rect('c' + ev.id) || discRect);
            else { const k = 'o' + (v.oppN - 1); hints[k] = ev.from === 'stock' ? stockRect : (flip.rect('c' + ev.id) || discRect); }
          } else if (ev.k === 'disc' && ev.p !== me) {
            const r = flip.rect('o' + v.oppN) || flip.rect('o' + (v.oppN - 1));
            if (r) hints['c' + ev.id] = r;
          }
        });
        if (evs && evs.some(e => e.k === 'deal')) {
          let i = 0;
          layer.querySelectorAll('.gcw').forEach(e => { if (/^(c|o)/.test(e.dataset.k) && !hints[e.dataset.k]) { hints[e.dataset.k] = stockRect; delays[e.dataset.k] = i * 55; i++; } });
          busyUntil = now() + 20 * 55 + 500;
          for (let j = 0; j < 12; j++) api.timeout(() => snd.play('deal'), j * 90);
        }
        flip.play(hints, 420, delays);
        sounds(v, evs);
      }
    }
    flip.rect = flip.rect || null;
    function knockBest(v) {
      let best = 999;
      for (const d of v.hand) { if (v.drew && v.drew.from === 'disc' && v.drew.id === d) continue; best = Math.min(best, ginBest(v.hand.filter(x => x !== d)).dw); }
      return best;
    }
    function scoreBar(v) {
      const me = v.seat, op = 1 - me;
      const side = (s, name) => `<div class="s ${v.turn === s && v.phase !== 'between' && v.phase !== 'over' ? 'on' : ''}">${C.avatar(s, Math.round(L.cw * .36)).replace('</span>', v.dealer === s ? '<i class="dl">D</i></span>' : '</span>')}<span>${esc(name)} <b>${v.scores[s]}</b></span></div>`;
      parts.score.innerHTML = `${side(op, v.names[op])}<div class="m">Hand ${v.handNo}<b>to ${v.target}</b></div>${side(me, v.names[me])}`;
      parts.score.style.top = (L.port ? 48 : 8) + 'px';
    }
    function actions(v, info) {
      const { H, W, cw, ch, port } = L, me = v.seat, mine = v.turn === me;
      const btns = [];
      if (mine && (v.phase === 'up1' || v.phase === 'up2')) { btns.push(['n', 'Pass', 'pass']); }
      if (mine && v.phase === 'discard') {
        const ko = knockOptions(v);
        if (v.cfg.bigOn && v.hand.length === 11 && ginBest(v.hand).dw === 0) btns.push(['y pulse', 'Big Gin! +' + v.cfg.big, 'big']);
        if (sel >= 0 && v.hand.includes(sel) && !(v.drew && v.drew.from === 'disc' && v.drew.id === sel)) {
          btns.push(['n', 'Discard', 'disc']);
          const kd = knockFor(v, sel);
          if (kd != null) btns.push([kd === 0 ? 'y pulse' : 'k pulse', kd === 0 ? 'Gin!' : `Knock (${kd})`, 'knock']);
        } else if (ko) btns.push([ko.dw === 0 ? 'y pulse' : 'k pulse', ko.dw === 0 ? 'Gin!' : `Knock (${ko.dw})`, 'knockAuto']);
      }
      if (mine && v.phase === 'layoff') {
        btns.push(['g', 'Lay off all', 'layall']); btns.push(['k', 'Done', 'done']);
      }
      const showdown = (v.phase === 'between' || v.phase === 'over') && v.res;
      if (v.phase === 'between' && !v.ready[me]) btns.push(['g', 'Next hand', 'ready']);
      parts.act.innerHTML = btns.map(b => `<button class="${b[0]}" data-b="${b[2]}">${b[1]}</button>`).join('');
      const hp = info.handPos;
      let y = hp.length ? hp[0].y - cw * (port ? 1.18 : .8) : H - ch - cw;
      if (showdown) y = H - cw * .9;
      if (v.phase === 'layoff' && v.kn.p === me) y = H * .72;
      parts.act.style.top = y + 'px';
    }
    function resText(v) {
      const r = v.res, me = v.seat, w = r.w;
      const who = w === me ? 'You' : v.names[w], K = r.k;
      if (r.kind === 'draw') return ['Draw', 'The stock ran down to two cards - no score. Same dealer deals again.'];
      if (r.kind === 'gin') return [w === me ? 'GIN!' : v.names[w] + ' went Gin', `${who} scored ${r.pts} (25 bonus + ${r.dwO} deadwood)`];
      if (r.kind === 'big') return [w === me ? 'BIG GIN!' : v.names[w] + ' went Big Gin', `${who} scored ${r.pts} (${v.cfg.big} bonus + ${r.dwO} deadwood)`];
      if (r.kind === 'undercut') return [w === me ? 'UNDERCUT!' : 'Undercut!', `${who} scored ${r.pts} (${r.dwK - r.dwO} difference + ${v.cfg.under} undercut bonus) - deadwood ${r.dwO} vs ${r.dwK}`];
      return [w === me ? 'You win the hand' : v.names[w] + ' wins the hand', `${who} knocked with ${r.dwK} against ${r.dwO} and scored ${r.pts}`];
    }
    function renderRes(v, info) {
      const showdown = (v.phase === 'between' || v.phase === 'over') && v.res;
      const { W, H, port, cw, ch } = L, me = v.seat, op = 1 - me;
      const e = parts.res, so = parts.sideO, sm = parts.sideM, drop = parts.drop;
      so.style.display = sm.style.display = 'none'; drop.classList.remove('on');
      if (!showdown) { e.style.display = 'none'; return; }
      const r = v.res, t = resText(v);
      e.style.display = ''; e.style.top = (port ? 94 : 56) + 'px';
      e.innerHTML = `<h4>${t[0]}</h4><p>${esc(t[1])}</p>`;
      const bh = info.bh;
      so.style.display = sm.style.display = '';
      const dl = (s, k) => `${esc(v.names[s])}<small>deadwood ${k === 'k' ? (r.k === s ? r.dwK : r.dwO) : 0}</small>`;
      so.style.top = (info.rowY[0] - cw * .22) + 'px'; so.innerHTML = `${esc(v.names[op])}<small>deadwood ${r.k === op ? r.dwK : r.dwO}</small>`;
      sm.style.top = (info.rowY[1] - cw * .22) + 'px'; sm.innerHTML = `${esc(v.names[me])}<small>deadwood ${r.k === me ? r.dwK : r.dwO}</small>`;
      if (v.phase === 'over') parts.act.innerHTML = '<button class="g" data-b="final">Final result</button>';
    }
    function sounds(v, evs) {
      (evs || []).forEach(ev => {
        if (ev.k === 'draw') snd.play(ev.from === 'stock' ? 'draw' : 'slide');
        else if (ev.k === 'disc') snd.play('discard');
        else if (ev.k === 'pass') snd.play('click');
        else if (ev.k === 'knock') snd.play(ev.kind === 'knock' ? 'knock' : 'gin');
        else if (ev.k === 'lay') snd.play('layoff');
        else if (ev.k === 'result') {
          if (ev.kind === 'undercut') snd.play('undercut');
          else if (ev.kind === 'draw') snd.play('round');
          else if (ev.w === v.seat) snd.play(ev.kind === 'gin' || ev.kind === 'big' ? 'gin' : 'round');
          else snd.play('error');
        }
      });
    }

    function actBtn(b) {
      const v = V; if (!v) return;
      if (b === 'pass') C.act({ t: 'pass' });
      else if (b === 'disc') { if (sel >= 0) { const c = sel; sel = -1; C.act({ t: 'disc', c }); } }
      else if (b === 'knock') { if (sel >= 0) { const c = sel; sel = -1; C.act({ t: 'knock', c }); } }
      else if (b === 'knockAuto') { const ko = knockOptions(v); if (ko) { sel = -1; C.act({ t: 'knock', c: ko.d }); } }
      else if (b === 'big') C.act({ t: 'big' });
      else if (b === 'done') C.act({ t: 'done' });
      else if (b === 'layall') layAll(v);
      else if (b === 'ready') C.act({ t: 'ready' });
      else if (b === 'final') showFinal(v);
    }
    function layAll(v) {
      const dead = ginBest(v.hand).dead.slice().sort((a, b) => gPts(b) - gPts(a));
      let melds = v.kn.melds.map(m => m.slice()), n = 0;
      let changed = true;
      while (changed) {
        changed = false;
        for (const id of dead) {
          if (!v.hand.includes(id) || melds.flat().includes(id)) continue;
          const o = ginCanLay(melds, id);
          if (o.length) { ginLayAdd(melds[o[0]], id); C.act({ t: 'lay', c: id, m: o[0] }); changed = true; n++; }
        }
      }
      if (!n) C.toast('No cards can be laid off');
    }

    function handClick(id) {
      const v = V; if (!v) return;
      snd.unlock();
      if (v.phase === 'layoff' && v.turn === v.seat && v.hand.includes(id)) {
        const o = ginCanLay(v.kn.melds, id);
        if (!o.length) { C.toast('That card does not fit any meld'); snd.play('error'); return; }
        if (o.length > 1) { layPick = layPick === id ? -1 : id; snd.play('select'); if (layPick >= 0) C.toast('Tap the meld to add it to'); render(v, [], true); return; }
        layPick = -1; C.act({ t: 'lay', c: id, m: o[0] }); return;
      }
      if (v.phase !== 'discard' || v.turn !== v.seat) { sel = sel === id ? -1 : id; snd.play('select'); render(v, [], true); return; }
      if (sel === id) {
        if (v.drew && v.drew.from === 'disc' && v.drew.id === id) { C.toast('You cannot discard the card you just took'); snd.play('error'); return; }
        sel = -1; C.act({ t: 'disc', c: id }); return;
      }
      sel = id; snd.play('select'); render(v, [], true);
    }
    api.on(layer, 'pointerdown', e => {
      snd.unlock();
      const w = e.target.closest('.gcw'); if (!w || !V) return;
      const k = w.dataset.k;
      if (k[0] !== 'c') return;
      const id = +k.slice(1);
      if (!V.hand.includes(id)) { if (V.disc[V.disc.length - 1] === id) pileDisc(); return; }
      const r = layer.getBoundingClientRect();
      drag = { id, w, x0: e.clientX, y0: e.clientY, ox: e.clientX - w.getBoundingClientRect().left, oy: e.clientY - w.getBoundingClientRect().top, moved: false, pid: e.pointerId, lx: parseFloat(w.style.left), ly: parseFloat(w.style.top) };
      try { layer.setPointerCapture(e.pointerId); } catch (x) {}
    });
    api.on(layer, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.pid) return;
      const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
      if (!drag.moved && Math.hypot(dx, dy) > 8) { drag.moved = true; drag.w.classList.add('drag'); }
      if (drag.moved) {
        drag.w.style.left = drag.lx + dx + 'px'; drag.w.style.top = drag.ly + dy + 'px';
        const v = V, over = overDiscard(e);
        parts.drop.classList.toggle('on', over && canDiscard(v));
        if (over && canDiscard(v)) Object.assign(parts.drop.style, { left: v.__R.pD.x - 4 + 'px', top: v.__R.pD.y - 4 + 'px', width: L.cw + 8 + 'px', height: L.ch + 8 + 'px' });
      }
    });
    function overDiscard(e) {
      const lr = layer.getBoundingClientRect(), R = V.__R.pD, x = e.clientX - lr.left, y = e.clientY - lr.top;
      return x > R.x - L.cw * .3 && x < R.x + R.w + L.cw * .3 && y > R.y - L.ch * .3 && y < R.y + R.h + L.ch * .5;
    }
    const endDrag = (e, cancel) => {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      const d = drag; drag = null;
      parts.drop.classList.remove('on');
      d.w.classList.remove('drag');
      try { layer.releasePointerCapture(d.pid); } catch (x) {}
      const v = V;
      if (!d.moved) { if (!cancel) handClick(d.id); return; }
      const lr = layer.getBoundingClientRect(), cx = e.clientX - lr.left;
      if (canDiscard(v) && overDiscard(e) && !(v.drew && v.drew.from === 'disc' && v.drew.id === d.id)) { sel = -1; C.act({ t: 'disc', c: d.id }); return; }
      const ids = sortedHand(v).ids.filter(x => x !== d.id), hp = handPos(ids.length + 1, null);
      let idx = 0;
      const ctr = cx - L.cw / 2;
      const all = sortedHand(v).ids.filter(x => x !== d.id);
      const poss = handPos(all.length + 1, null);
      idx = 0; for (let i = 0; i < poss.length; i++) if (ctr > poss[i].x - 2) idx = i;
      all.splice(Math.min(idx, all.length), 0, d.id);
      order = all; sortMode = 'manual'; snd.play('slide');
      render(v, [], true);
    };
    api.on(layer, 'pointerup', e => endDrag(e));
    api.on(layer, 'pointercancel', e => endDrag(e, true));
    function pileDisc() {
      const v = V; if (!v || v.turn !== v.seat) return;
      if (v.phase === 'up1' || v.phase === 'up2' || (v.phase === 'draw' && !v.stockOnly)) C.act({ t: 'take' });
      else if (v.phase === 'draw' && v.stockOnly) { C.toast('Draw from the stock first'); snd.play('error'); }
    }
    api.on(stage, 'click', e => {
      snd.unlock();
      const b = e.target.closest('[data-b]');
      if (b) { actBtn(b.dataset.b); return; }
      const s = e.target.closest('[data-s]');
      if (s) { sortMode = s.dataset.s; sel = -1; snd.play('click'); render(V, [], true); return; }
      if (!V) return;
      const rect = layer.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top, R = V.__R;
      const inR = r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
      if (layPick >= 0 && V.phase === 'layoff' && V.turn === V.seat && V.kn) {
        const rr = (layoutAll(V).info.allRows || []).find(inR);
        if (rr && ginCanLay(V.kn.melds, layPick).includes(rr.mi)) { const c = layPick; layPick = -1; C.act({ t: 'lay', c, m: rr.mi }); return; }
      }
      if (inR(R.pS) && V.turn === V.seat && V.phase === 'draw') { sel = -1; C.act({ t: 'stock' }); }
      else if (inR(R.pD) && !e.target.closest('.gcw.sel')) pileDisc();
    });
    api.on(window, 'keydown', e => {
      if (C.M.mode === 'title' || C.paneOpen() || !V) return;
      const v = V, k = e.key.toLowerCase();
      if (k === 'd' && v.phase === 'draw' && v.turn === v.seat) C.act({ t: 'stock' });
      else if (k === 't' && v.turn === v.seat) pileDisc();
      else if (k === 'p' && (v.phase === 'up1' || v.phase === 'up2') && v.turn === v.seat) C.act({ t: 'pass' });
      else if (k === 'k' && canKnockAny(v)) actBtn(sel >= 0 && knockFor(v, sel) != null ? 'knock' : 'knockAuto');
      else if ((k === 'enter' || k === ' ') && v.phase === 'discard' && sel >= 0 && v.turn === v.seat) { e.preventDefault(); actBtn('disc'); }
      else if (k === 'enter' && v.phase === 'between' && !v.ready[v.seat]) C.act({ t: 'ready' });
      else if (k === 'arrowleft' || k === 'arrowright') {
        const ids = sortedHand(v).ids; if (!ids.length) return;
        let i = ids.indexOf(sel); i = i < 0 ? (k === 'arrowleft' ? ids.length - 1 : 0) : clamp(i + (k === 'arrowleft' ? -1 : 1), 0, ids.length - 1);
        sel = ids[i]; snd.play('select'); render(v, [], true);
      }
    });

    function showFinal(v) {
      const f = v.final; if (!f) return;
      const me = v.seat, w = f.w, win = w === me;
      const rows = [0, 1].map(s => `<tr class="${s === w ? 'win' : ''} ${s === me ? 'me' : ''}"><td>${esc(v.names[s])}</td><td>${v.scores[s]}</td><td>${f.hands[s]}</td><td>${s === w ? '+100' : '-'}</td><td>+${f.box[s]}</td><td><b>${f.tot[s]}</b></td></tr>`).join('');
      C.showPane('final', `<div class="gx-box wide"><p class="gx-kick">${win ? 'Victory' : 'Defeat'}</p><h3>${win ? 'You win the game!' : esc(v.names[w]) + ' wins the game'}</h3>
<table class="gx-tbl"><tr><th>Player</th><th>Points</th><th>Hands won</th><th>Game</th><th>Boxes</th><th>Total</th></tr>${rows}</table>
${f.shut ? '<p>Shutout! The winner\'s total is doubled.</p>' : ''}${C.endButtons()}</div>`, null, '');
    }
    let finalShown = false;
    function update(v, evs, info) {
      if (!C.M.over && v.phase === 'over') { C.over(); }
      const had = V;
      if (v.hand.length && !had) lastHand = v.handNo;
      if (had && had.handNo !== v.handNo) { sel = -1; if (sortMode === 'manual') order = []; }
      if (sel >= 0 && !v.hand.includes(sel)) sel = -1;
      if (v.phase !== 'discard' && v.phase !== 'layoff') sel = -1;
      layPick = -1;
      if (info && info.sync) { V = null; }
      render(v, info && info.sync ? [] : evs, false);
      api.score(v.scores[v.seat]);
      if (v.phase === 'discard' && v.turn === v.seat && !(had && had.phase === 'discard' && had.turn === had.seat)) snd.play('turn');
      if (v.phase === 'over') {
        if (!finalShown) {
          finalShown = true;
          const win = v.final.w === v.seat;
          api.timeout(() => { snd.play(win ? 'win' : 'lose'); }, 700);
          if (win) { api.submit(v.final.tot[v.seat]); }
          finalT = setTimeout(() => { if (api.alive && V && V.phase === 'over') showFinal(V); }, 3200);
        }
      } else { finalShown = false; clearTimeout(finalT); }
    }
    return {
      begin(meta, seat) { V = null; sel = -1; order = []; sortMode = 'auto'; finalShown = false; clearTimeout(finalT); layer.innerHTML = ''; api.label('Points'); api.score(0); resize(L.W, L.H, L.port); },
      update, resize,
      busy: () => now() < busyUntil,
      destroy() { clearTimeout(finalT); }
    };
  }

  const ginLogo = () => `<div class="gn-fan">${[[11 * 1 + 13 * 0, -16], [12 + 13, -5], [0, 6], [9 + 26, 17]].map(([id, r], i) => `<i style="background-image:${cardFace(id)};transform:rotate(${r}deg) translateY(${Math.abs(r) * .5}px)"></i>`).join('')}</div><h2 class="gn-logo"><span>Gin</span> Rummy</h2>`;
  const ginRules = `<h4>The goal</h4><p>Two players. Form your 10 cards into melds and keep the unmatched cards (deadwood) low. Win hands until you reach the target score (100).</p>
<h4>Melds</h4><ul><li><b>Set</b>: 3 or 4 cards of the same rank.</li><li><b>Run</b>: 3 or more cards in sequence of the same suit. Ace is always low (A-2-3 is a run, Q-K-A is not).</li></ul>
<h4>Card values</h4><p>Ace 1, number cards face value, J Q K 10. Deadwood is the total of the cards left outside melds.</p>
<h4>The deal</h4><p>10 cards each and the top card of the stock turned up. The player who did not deal may take the upcard or pass; then the dealer may take it. If both pass, the non-dealer must draw from the stock.</p>
<h4>A turn</h4><p>Draw the top of the stock or take the top of the discard pile, then discard one card. You may not discard the card you just took from the discard pile.</p>
<h4>Knocking</h4><p>When your deadwood is 10 or less after discarding you may knock. The other player then <b>lays off</b>: adds unmatched cards to your melds (extending runs or the 4th card of a set).</p>
<ul><li>If your deadwood is lower than theirs you score the difference.</li><li><b>Undercut</b>: if theirs is equal or lower they score the difference plus 25.</li><li><b>Gin</b>: knock with no deadwood at all. No laying off; you score 25 plus their deadwood.</li><li><b>Big Gin</b>: all 11 cards melded without discarding scores 31 plus their deadwood.</li></ul>
<h4>Draws</h4><p>If the stock is down to 2 cards and the player who drew discards without knocking, the hand is a draw: no score, the same dealer deals again.</p>
<h4>Game bonus</h4><p>First to 100 wins the game: +100 and +25 for every hand won (the loser also gets 25 per hand won). If the loser won no hand at all (a shutout) the winner's total is doubled.</p>
<h4>Controls</h4><p>Tap the stock or the discard pile to draw. Tap a card to pick it up, tap it again (or press <kbd>Discard</kbd>) to discard, or drag it onto the discard pile. Drag cards sideways to reorder. <kbd>D</kbd> draw, <kbd>T</kbd> take discard, <kbd>P</kbd> pass, <kbd>K</kbd> knock, <kbd>&larr;</kbd><kbd>&rarr;</kbd> select, <kbd>Enter</kbd> discard.</p>`;

  Ameplay.register({
    id: 'gin-rummy',
    title: 'Gin Rummy',
    category: 'Board',
    tint: '#2d8a55',
    blurb: 'Meld your cards, knock with 10 or less, go Gin or undercut your rival. Vs the computer or online.',
    help: 'Tap the stock or discard to draw · tap a card then Discard (or drag it to the pile) · Knock when deadwood is 10 or less · <kbd>D</kbd> draw <kbd>K</kbd> knock',
    width: 960,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="14" width="26" height="38" rx="4" transform="rotate(-10 23 33)"/><rect x="28" y="12" width="26" height="38" rx="4" transform="rotate(9 41 31)"/><path d="M41 24c-2.5-3.5-7-1.5-5.8 2.2.7 2.2 4 4.4 5.8 6 1.8-1.6 5.1-3.8 5.8-6C48 22.5 43.5 20.5 41 24z"/></svg>',
    css: baseCss('gin-rummy') + gnCss('gin-rummy') + `
.gm-gin-rummy .gn-fan{position:relative;height:96px;width:210px;margin:0 auto 4px}
.gm-gin-rummy .gn-fan i{position:absolute;top:0;width:62px;height:87px;border-radius:7px;background-size:100% 100%;box-shadow:0 3px 8px rgba(0,0,0,.4);left:calc(50% - 31px + var(--o,0px))}
.gm-gin-rummy .gn-fan i:nth-child(1){--o:-72px}.gm-gin-rummy .gn-fan i:nth-child(2){--o:-24px}.gm-gin-rummy .gn-fan i:nth-child(3){--o:24px}.gm-gin-rummy .gn-fan i:nth-child(4){--o:72px}
.gm-gin-rummy .gn-logo{margin:2px 0 4px;font:900 44px/1 Georgia,'Times New Roman',serif;font-style:italic;color:#fff;letter-spacing:-.5px;text-shadow:0 3px 0 rgba(0,0,0,.35)}
.gm-gin-rummy .gn-logo span{color:var(--gold)}
`,
    mount(root, api) {
      const S = {
        id: 'gin-rummy', title: 'Gin Rummy',
        logo: ginLogo(), tagline: 'Two players · 10 cards · race to 100', soloSub: 'One opponent',
        rules: ginRules,
        defaults: { diff: 'Normal', target: 100, bigOn: true },
        options: [
          { k: 'diff', label: 'Opponent', opts: [['Easy', 'Easy'], ['Normal', 'Normal'], ['Hard', 'Hard'], ['Hardest', 'Hardest']] },
          { k: 'target', label: 'Play to', opts: [[50, '50'], [100, '100'], [150, '150']] },
          { k: 'bigOn', label: 'Big Gin', sub: '11 melded cards, 31 bonus', opts: [[true, 'On'], [false, 'Off']] }
        ],
        online: { sizes: [2], defaultSize: 2, min: 2, max: 2, bots: false },
        opponents: () => 1,
        cfg: opt => ({ target: +opt.target || 100, bigOn: opt.bigOn !== false }),
        create: ginCreate, act: ginAct, view: ginView, fev: ginFev, who: ginWho, bot: ginBot,
        delay: (s, p) => s.phase === 'between' ? 200 : s.phase === 'layoff' ? 650 : 750 + Math.random() * 700,
        ui: ginUi
      };
      const C = Core(api, root, S);
      C.start();
      return { destroy() { C.destroy(); } };
    }
  });

  Ameplay.covers['gin-rummy'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="gnc" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#3da468"/><stop offset=".65" stop-color="#1c6e43"/><stop offset="1" stop-color="#0b3a22"/></radialGradient></defs><rect width="400" height="300" fill="url(#gnc)"/><ellipse cx="200" cy="150" rx="170" ry="115" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"/><g transform="translate(112 160) rotate(-18)"><rect x="-48" y="-70" width="96" height="140" rx="9" fill="#000" opacity=".25" transform="translate(4 7)"/><rect x="-48" y="-70" width="96" height="140" rx="9" fill="#fff"/><text x="-30" y="-44" font-family="Georgia,serif" font-weight="700" font-size="26" fill="#17171c" text-anchor="middle">A</text><path d="M0-30C0-30-26-8-26 12a12 12 0 0 0 22 7c0 8-3 14-9 19h26c-6-5-9-11-9-19a12 12 0 0 0 22-7C26-8 0-30 0-30z" fill="#17171c" transform="translate(0 4) scale(.92)"/></g><g transform="translate(288 160) rotate(17)"><rect x="-48" y="-70" width="96" height="140" rx="9" fill="#000" opacity=".25" transform="translate(4 7)"/><rect x="-48" y="-70" width="96" height="140" rx="9" fill="#fff"/><text x="-30" y="-44" font-family="Georgia,serif" font-weight="700" font-size="26" fill="#d1202c" text-anchor="middle">K</text><rect x="-28" y="-40" width="56" height="84" rx="4" fill="#fbf3dc" stroke="#d1202c" stroke-width="2"/><path d="M-14-6l4-22 10 12 10-12 4 22z" fill="#e2b43a" stroke="#222"/><circle cx="0" cy="8" r="11" fill="#f4d6ae" stroke="#222"/><path d="M-26 40q0-22 26-22t26 22z" fill="#c9262f" stroke="#222"/></g><g transform="translate(200 150) rotate(-2)"><rect x="-48" y="-70" width="96" height="140" rx="9" fill="#000" opacity=".25" transform="translate(4 7)"/><rect x="-48" y="-70" width="96" height="140" rx="9" fill="#fff"/><text x="-30" y="-44" font-family="Georgia,serif" font-weight="700" font-size="24" fill="#d1202c" text-anchor="middle">10</text><g fill="#d1202c"><path id="gh" d="M0-4C0-4-9-10-9-16a5 5 0 0 1 9-2 5 5 0 0 1 9 2C9-10 0-4 0-4z" transform="translate(-16 -24) scale(1.1)"/><use href="#gh" x="32"/><use href="#gh" y="30"/><use href="#gh" x="32" y="30"/><use href="#gh" x="16" y="-12"/><use href="#gh" y="62"/><use href="#gh" x="32" y="62"/><use href="#gh" x="16" y="82"/></g></g><g fill="#f2c34b" font-family="Georgia,serif" font-style="italic" font-weight="900" font-size="46" text-anchor="middle" stroke="#0b3a22" stroke-width="5" paint-order="stroke"><text x="200" y="278">GIN!</text></g></svg>`;

})();
