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

  const P10_COL = ['#d93a32', '#2f6fdb', '#2f9f58', '#f2b81a'];
  const P10_ERR = { Easy: .34, Normal: .1, Hard: 0, Hardest: 0 };
  const P10_PH = [
    [['s', 3], ['s', 3]], [['s', 3], ['r', 4]], [['s', 4], ['r', 4]], [['r', 7]], [['r', 8]],
    [['r', 9]], [['s', 4], ['s', 4]], [['c', 7]], [['s', 5], ['s', 2]], [['s', 5], ['s', 3]]
  ];
  const p10Desc = i => P10_PH[i - 1].map(([k, n]) => k === 'c' ? n + ' cards of one colour' : (k === 's' ? 'set' : 'run') + ' of ' + n).join(' + ');
  const p10Num = id => id < 96;
  const p10W = id => id >= 96 && id < 104;
  const p10S = id => id >= 104;
  const p10N = id => id < 96 ? ((id % 24) >> 1) + 1 : 0;
  const p10C = id => id < 96 ? (id / 24) | 0 : -1;
  const p10Pts = id => id < 96 ? (p10N(id) >= 10 ? 10 : 5) : id < 104 ? 25 : 15;
  const p10Sum = h => h.reduce((a, c) => a + p10Pts(c), 0);

  function p10Grp(kind, ids) {
    const nat = ids.filter(p10Num), w = ids.length - nat.length;
    if (ids.some(p10S) || !nat.length) return null;
    if (kind === 's') { const n = p10N(nat[0]); return nat.every(x => p10N(x) === n) ? { k: 's', ids: ids.slice(), n } : null; }
    if (kind === 'c') { const c = p10C(nat[0]); return nat.every(x => p10C(x) === c) ? { k: 'c', ids: ids.slice(), c } : null; }
    const ns = nat.map(p10N).sort((a, b) => a - b);
    if (new Set(ns).size !== ns.length) return null;
    const lo = ns[0], hi = ns[ns.length - 1], gaps = hi - lo + 1 - ns.length;
    if (gaps > w) return null;
    let left = w - gaps;
    const up = Math.min(left, 12 - hi);
    left -= up;
    if (left > lo - 1) return null;
    const start = lo - left, byN = new Map(nat.map(x => [p10N(x), x])), wl = ids.filter(p10W), out = [], vals = [];
    for (let v = start, wi = 0; v <= hi + up; v++) { out.push(byN.has(v) ? byN.get(v) : wl[wi++]); vals.push(v); }
    return { k: 'r', ids: out, vals };
  }
  function p10Sides(g, id) {
    if (p10S(id)) return [];
    if (g.k === 's') return p10W(id) || p10N(id) === g.n ? ['x'] : [];
    if (g.k === 'c') return p10W(id) || p10C(id) === g.c ? ['x'] : [];
    const lo = g.vals[0], hi = g.vals[g.vals.length - 1], out = [];
    if (g.ids.length >= 12) return out;
    if (p10W(id)) { if (hi < 12) out.push('hi'); if (lo > 1) out.push('lo'); return out; }
    const n = p10N(id);
    if (n === hi + 1) out.push('hi');
    if (n === lo - 1) out.push('lo');
    return out;
  }
  function p10Put(g, id, side) {
    if (g.k !== 'r') { g.ids.push(id); return; }
    if (side === 'lo') { g.ids.unshift(id); g.vals.unshift(g.vals[0] - 1); } else { g.ids.push(id); g.vals.push(g.vals[g.vals.length - 1] + 1); }
  }

  function p10Opts(kind, k, inv, used) {
    const out = [];
    if (kind === 's') {
      for (let n = 1; n <= 12; n++) {
        const av = inv.byN[n].filter(x => !used.has(x));
        if (av.length) { const u = Math.min(k, av.length); out.push({ pick: av.slice(0, u), wn: k - u }); }
      }
    } else if (kind === 'r') {
      for (let st = 13 - k; st >= 1; st--) {
        const pick = []; let wn = 0;
        for (let v = st; v < st + k; v++) { const a = inv.byN[v].find(x => !used.has(x)); if (a !== undefined) pick.push(a); else wn++; }
        if (pick.length) out.push({ pick, wn });
      }
    } else {
      for (let c = 0; c < 4; c++) {
        const av = inv.byC[c].filter(x => !used.has(x));
        if (av.length) { const u = Math.min(k, av.length); out.push({ pick: av.slice(0, u), wn: k - u }); }
      }
    }
    return out;
  }
  function p10Inv(ids) {
    const inv = { byN: Array.from({ length: 14 }, () => []), byC: [[], [], [], []], W: ids.filter(p10W) };
    ids.filter(p10Num).forEach(x => { inv.byN[p10N(x)].push(x); inv.byC[p10C(x)].push(x); });
    inv.byC.forEach(a => a.sort((x, y) => p10Pts(y) - p10Pts(x)));
    return inv;
  }
  function p10Solve(ids, ph, exact) {
    const R = P10_PH[ph - 1], inv = p10Inv(ids);
    let best = null;
    const go = (gi, used, wn, picks) => {
      if (gi === R.length) {
        const nat = used.size;
        if (exact && nat + wn !== ids.length) return;
        const pts = [...used].reduce((a, x) => a + p10Pts(x), 0), cost = wn * 1000 - pts;
        if (!best || cost < best.cost) best = { cost, picks: picks.map(p => p.slice()), wn: picks.map(p => p.wn) };
        return;
      }
      for (const o of p10Opts(R[gi][0], R[gi][1], inv, used)) {
        if (wn + o.wn > inv.W.length) continue;
        const u2 = new Set(used); o.pick.forEach(x => u2.add(x));
        const pk = o.pick.slice(); pk.wn = o.wn;
        picks.push(pk); go(gi + 1, u2, wn + o.wn, picks); picks.pop();
      }
    };
    go(0, new Set(), 0, []);
    if (!best) return null;
    let wi = 0;
    const groups = best.picks.map((pk, i) => {
      const g = pk.concat(inv.W.slice(wi, wi + best.wn[i])); wi += best.wn[i];
      return p10Grp(R[i][0], g) ? g : null;
    });
    return groups.some(g => !g) ? null : groups;
  }
  function p10Need(ids, ph) {
    const R = P10_PH[ph - 1], inv = p10Inv(ids), W = inv.W.length;
    let best = [99, 0];
    const go = (gi, used, wn) => {
      if (gi === R.length) {
        const nd = Math.max(0, wn - W), cov = used.size;
        if (nd < best[0] || (nd === best[0] && cov > best[1])) best = [nd, cov];
        return;
      }
      for (const o of p10Opts(R[gi][0], R[gi][1], inv, used)) {
        const u2 = new Set(used); o.pick.forEach(x => u2.add(x));
        go(gi + 1, u2, wn + o.wn);
      }
    };
    go(0, new Set(), 0);
    return best;
  }

  function p10Deal(s, ev) {
    const deck = shuffle(Array.from({ length: 108 }, (_, i) => i), s.R);
    s.hands = Array.from({ length: s.n }, () => deck.splice(0, 10));
    const top = deck.pop();
    s.disc = [top]; s.stock = deck;
    s.lay = Array(s.n).fill(null); s.skipped = Array(s.n).fill(0); s.ready = Array(s.n).fill(false);
    s.round++; s.res = null; s.phase = 'play'; s.stage = 'draw'; s.drew = null;
    const first = (s.dealer + 1) % s.n;
    s.turn = first;
    ev.push({ k: 'deal', round: s.round, dealer: s.dealer, top });
    if (p10S(top)) { s.skipped[first]++; ev.push({ k: 'skip', p: -1, to: first }); }
    p10Skips(s, ev);
    s.deadline = s.cfg.timer ? Date.now() + s.cfg.timer * 1000 : 0;
  }
  function p10Skips(s, ev) {
    while (s.skipped[s.turn] > 0) { s.skipped[s.turn]--; ev.push({ k: 'skipped', p: s.turn }); s.turn = (s.turn + 1) % s.n; }
  }
  function p10Create(cfg, n, R) {
    const s = { cfg: { last: cfg.last === 5 ? 5 : 10, timer: cfg.timer || 0 }, n, R, round: 0, scores: Array(n).fill(0), ph: Array(n).fill(1), dealer: Math.floor(R() * n), final: null };
    const ev = [];
    p10Deal(s, ev);
    s.ev0 = ev;
    return s;
  }
  function p10Next(s, ev) {
    s.turn = (s.turn + 1) % s.n; s.stage = 'draw'; s.drew = null;
    p10Skips(s, ev);
    ev.push({ k: 'turn', p: s.turn });
    s.deadline = s.cfg.timer ? Date.now() + s.cfg.timer * 1000 : 0;
  }
  function p10End(s, out, ev) {
    const pts = s.hands.map(h => p10Sum(h));
    const done = s.lay.map(l => !!l), was = s.ph.slice();
    s.scores = s.scores.map((x, i) => x + pts[i]);
    done.forEach((d, i) => { if (d) s.ph[i]++; });
    const fin = done.map((d, i) => d && was[i] >= s.cfg.last ? i : -1).filter(i => i >= 0);
    s.res = { w: out, hands: s.hands.map(h => h.slice()), pts, scores: s.scores.slice(), done, was, ph: s.ph.slice(), round: s.round };
    s.dealer = (s.dealer + 1) % s.n;
    if (fin.length) {
      const mn = Math.min(...fin.map(i => s.scores[i]));
      s.final = { w: fin.filter(i => s.scores[i] === mn), scores: s.scores.slice(), fin };
      s.phase = 'over';
    } else s.phase = 'between';
    s.deadline = 0;
    ev.push({ k: 'out', p: out });
    ev.push({ k: 'result' });
  }
  function p10Draw(s, p, ev, from) {
    let id;
    if (from === 'disc') {
      id = s.disc[s.disc.length - 1];
      if (id === undefined || p10S(id)) return false;
      s.disc.pop();
    } else {
      if (!s.stock.length) {
        if (s.disc.length < 2) return false;
        const top = s.disc.pop();
        s.stock = shuffle(s.disc, s.R); s.disc = [top];
        ev.push({ k: 'reshuffle' });
      }
      id = s.stock.pop();
    }
    s.hands[p].push(id); s.drew = { from, id }; s.stage = 'act';
    ev.push({ k: 'draw', p, from, id });
    return true;
  }
  function p10Discard(s, p, id, to, ev) {
    const h = s.hands[p], i = h.indexOf(id);
    if (i < 0) return null;
    if (p10S(id)) {
      if (!(to >= 0 && to < s.n) || (to === p && s.n > 1)) return false;
    }
    h.splice(i, 1); s.disc.push(id);
    ev.push({ k: 'disc', p, id });
    if (p10S(id)) { s.skipped[to]++; ev.push({ k: 'skip', p, to }); }
    if (!h.length) p10End(s, p, ev); else p10Next(s, ev);
    return true;
  }
  function p10Lay(s, p, a, ev) {
    if (s.lay[p]) return 'You already laid down this hand';
    const h = s.hands[p], R = P10_PH[s.ph[p] - 1];
    let groups = a.groups;
    if (!groups) {
      const sel = Array.isArray(a.sel) && a.sel.length ? a.sel : null;
      if (sel && (new Set(sel).size !== sel.length || sel.some(x => !h.includes(x)))) return 'Invalid selection';
      groups = p10Solve(sel || h, s.ph[p], !!sel);
      if (!groups) return sel ? 'Those cards do not make Phase ' + s.ph[p] + ': ' + p10Desc(s.ph[p]) : 'You cannot lay down Phase ' + s.ph[p] + ' yet';
    }
    if (!Array.isArray(groups) || groups.length !== R.length) return 'Invalid phase';
    const all = groups.flat();
    if (new Set(all).size !== all.length || all.some(x => !h.includes(x))) return 'Invalid cards';
    const built = groups.map((g, i) => (Array.isArray(g) && g.length === R[i][1] ? p10Grp(R[i][0], g) : null));
    if (built.some(b => !b)) return 'Those cards do not make Phase ' + s.ph[p] + ': ' + p10Desc(s.ph[p]);
    s.hands[p] = h.filter(x => !all.includes(x));
    s.lay[p] = { ph: s.ph[p], groups: built };
    ev.push({ k: 'lay', p, groups: built.map(g => JSON.parse(JSON.stringify(g))) });
    if (!s.hands[p].length) p10End(s, p, ev);
    return null;
  }
  function p10Hit(s, p, a, ev) {
    if (!s.lay[p]) return 'Lay down your phase first';
    const t = s.lay[a.p], g = t && t.groups[a.g], h = s.hands[p];
    if (!g || !h.includes(a.id)) return 'Invalid hit';
    const sides = p10Sides(g, a.id);
    if (!sides.length) return 'That card does not fit there';
    const side = sides.length > 1 && sides.includes(a.side) ? a.side : sides[0] === 'x' ? 'x' : sides.includes('hi') ? 'hi' : 'lo';
    s.hands[p] = h.filter(x => x !== a.id);
    p10Put(g, a.id, side);
    ev.push({ k: 'hit', p, id: a.id, to: a.p, g: a.g, side });
    if (!s.hands[p].length) p10End(s, p, ev);
    return null;
  }
  function p10Act(s, p, a) {
    const ev = [];
    if (!a || typeof a.t !== 'string') return null;
    if (s.phase === 'between') {
      if (a.t !== 'ready' || s.ready[p]) return null;
      s.ready[p] = true;
      if (s.ready.every(Boolean)) p10Deal(s, ev);
      return { ev };
    }
    if (s.phase !== 'play' || s.turn !== p) return null;
    s.pace = { draw: 650, lay: 950, hit: 420 }[a.t] || 750;
    if (a.t === 'draw') {
      if (s.stage !== 'draw') return null;
      if (!p10Draw(s, p, ev, a.from === 'disc' ? 'disc' : 'stock')) { ev.push({ k: 'bad', p, err: a.from === 'disc' ? 'A Skip cannot be taken from the discard pile' : 'No cards left to draw' }); return { ev, bad: true }; }
      return { ev };
    }
    if (s.stage !== 'act') return null;
    if (a.t === 'lay') {
      const err = p10Lay(s, p, a, ev);
      if (err) { ev.push({ k: 'bad', p, err }); return { ev, bad: true }; }
      return { ev };
    }
    if (a.t === 'hit') {
      const err = p10Hit(s, p, a, ev);
      if (err) { ev.push({ k: 'bad', p, err }); return { ev, bad: true }; }
      return { ev };
    }
    if (a.t === 'disc') {
      const r = p10Discard(s, p, a.id, a.to, ev);
      if (r === null) return null;
      if (!r) { ev.push({ k: 'bad', p, err: 'Choose who to skip' }); return { ev, bad: true }; }
      return { ev };
    }
    return null;
  }

  function p10Targets(s, p, id) {
    const out = [];
    if (!s.lay[p]) return out;
    for (let i = 0; i < s.n; i++) {
      const t = (p + i) % s.n;
      if (!s.lay[t]) continue;
      s.lay[t].groups.forEach((g, gi) => { const sd = p10Sides(g, id); if (sd.length) out.push({ p: t, g: gi, sides: sd }); });
    }
    return out;
  }
  function p10SkipTo(s, p, lvl) {
    const c = [];
    for (let i = 1; i < s.n; i++) c.push((p + i) % s.n);
    if (lvl === 'Easy' || (lvl === 'Normal' && s.R() < .5)) return c[Math.floor(s.R() * c.length)];
    const sc = i => (s.lay[i] ? 100 : 0) + s.ph[i] * 5 - s.hands[i].length - (s.skipped[i] || 0) * 50 - (c.indexOf(i) === 0 ? -3 : 0);
    return c.slice().sort((a, b) => sc(b) - sc(a))[0];
  }
  function p10Outs(s, p, rest, nd) {
    const ph = s.ph[p], seen = new Map(), bump = id => seen.set(id, 1);
    const cnt = { W: 0, N: Array(13).fill(0), C: Array(4).fill(0) };
    const add = id => { if (p10W(id)) cnt.W++; else if (p10Num(id)) { cnt.N[p10N(id)]++; cnt.C[p10C(id)]++; } };
    s.hands[p].forEach(add);
    s.lay.forEach(l => { if (l) l.groups.forEach(g => g.ids.forEach(add)); });
    const top = s.disc[s.disc.length - 1]; if (top !== undefined) add(top);
    let outs = 0;
    const col = P10_PH[ph - 1][0][0] === 'c';
    if (!col) {
      for (let n = 1; n <= 12; n++) { const left = 8 - cnt.N[n]; if (left <= 0) continue; if (p10Need(rest.concat(n * 2 - 2), ph)[0] < nd) outs += left; }
    } else {
      for (let c = 0; c < 4; c++) { const left = 24 - cnt.C[c]; if (left > 0 && p10Need(rest.concat(c * 24), ph)[0] < nd) outs += left; }
    }
    if (8 - cnt.W > 0 && p10Need(rest.concat(96), ph)[0] < nd) outs += 8 - cnt.W;
    return outs;
  }
  function p10Pick(s, p, lvl) {
    const H = s.hands[p], ph = s.ph[p], laid = !!s.lay[p];
    let pool = H.filter(x => !p10W(x));
    if (!pool.length) pool = H.slice();
    const sc = pool.map(id => {
      const rest = H.filter(x => x !== id);
      const [nd, cov] = laid ? [0, 0] : p10Need(rest, ph);
      return { id, nd, cov, pt: p10Pts(id), outs: 0 };
    });
    sc.sort((a, b) => a.nd - b.nd || b.cov - a.cov || b.pt - a.pt || a.id - b.id);
    const best = lvl === 'Hardest';
    let nx = p;
    if (best) { for (let i = 1; i < s.n; i++) { const q = (p + i) % s.n; if (!(s.skipped && s.skipped[q])) { nx = q; break; } } }
    const feed = id => best && nx !== p && s.lay[nx] && !p10S(id) && p10Targets(s, nx, id).length ? 1 : 0;
    if ((best || lvl === 'Hard') && !laid && sc.length > 1) {
      const top = sc.filter(x => x.nd === sc[0].nd).slice(0, best ? 6 : 4);
      if (top.length > 1 && sc[0].nd > 0) {
        top.forEach(x => { x.outs = p10Outs(s, p, H.filter(y => y !== x.id), x.nd); x.fd = feed(x.id); });
        top.sort((a, b) => b.outs - a.outs || a.fd - b.fd || b.cov - a.cov || b.pt - a.pt);
        return top[0].id;
      }
    }
    if (best && sc.length > 1) {
      const top = sc.filter(x => x.nd === sc[0].nd && x.cov === sc[0].cov);
      top.forEach(x => { x.fd = feed(x.id); });
      top.sort((a, b) => a.fd - b.fd || b.pt - a.pt || a.id - b.id);
      return top[0].id;
    }
    if (s.R() < P10_ERR[lvl]) return sc[Math.floor(s.R() * Math.min(3, sc.length))].id;
    return sc[0].id;
  }
  function p10Bot(s, p, lvl) {
    if (s.phase === 'between') return { t: 'ready' };
    if (s.phase !== 'play' || s.turn !== p) return null;
    const H = s.hands[p], ph = s.ph[p];
    if (s.stage === 'draw') {
      const top = s.disc[s.disc.length - 1];
      let take = false;
      if (top !== undefined && !p10S(top)) {
        if (s.lay[p]) take = p10Targets(s, p, top).length > 0;
        else if (p10Solve(H, ph, false)) take = false;
        else { const n0 = p10Need(H, ph), n1 = p10Need(H.concat(top), ph); take = n1[0] < n0[0] || (n1[0] === n0[0] && n1[1] > n0[1]) || p10W(top); }
        if (take && s.R() < P10_ERR[lvl] * 1.5) take = false;
      }
      return { t: 'draw', from: take ? 'disc' : 'stock' };
    }
    if (!s.lay[p]) {
      const g = p10Solve(H, ph, false);
      if (g) return { t: 'lay', groups: g };
    } else if (!(s.hands[p].length > 2 && s.R() < P10_ERR[lvl] * .6)) {
      const order = H.slice().sort((a, b) => p10Pts(b) - p10Pts(a));
      for (const id of order) {
        const t = p10Targets(s, p, id);
        if (t.length) { const tg = t[0], side = tg.sides.length > 1 ? (tg.sides.includes('hi') ? 'hi' : 'lo') : tg.sides[0]; return { t: 'hit', id, p: tg.p, g: tg.g, side }; }
      }
    }
    const id = p10Pick(s, p, lvl);
    return { t: 'disc', id, to: p10S(id) ? p10SkipTo(s, p, lvl) : undefined };
  }
  function p10Fallback(s, p) {
    if (s.phase !== 'play' || s.turn !== p) return null;
    if (s.stage === 'draw') return { t: 'draw', from: 'stock' };
    const id = p10Pick(s, p, 'Easy');
    return { t: 'disc', id, to: p10S(id) ? (p + 1) % s.n : undefined };
  }
  function p10Tick(s, now) {
    if (s.phase !== 'play' || !s.deadline || now < s.deadline + 1200) return null;
    const ev = [{ k: 'timeout', p: s.turn }], p = s.turn;
    if (s.stage === 'draw' && !p10Draw(s, p, ev, 'stock')) { s.deadline = now + 5000; return { ev }; }
    const id = p10Pick(s, p, 'Easy');
    p10Discard(s, p, id, p10S(id) ? (p + 1) % s.n : undefined, ev);
    return { ev };
  }
  const p10Shift = (s, dt) => { if (s.deadline) s.deadline += dt; };
  const p10Who = s => s.phase === 'between' ? s.ready.map((r, i) => r ? -1 : i).filter(i => i >= 0) : s.phase === 'over' ? [] : [s.turn];
  function p10View(s, p) {
    const top = s.disc[s.disc.length - 1];
    return {
      seat: p, phase: s.phase, turn: s.turn, stage: s.stage, n: s.n, hand: s.hands[p].slice(), counts: s.hands.map(h => h.length),
      stock: s.stock.length, disc: top === undefined ? -1 : top, dn: s.disc.length, ph: s.ph.slice(), last: s.cfg.last,
      lay: s.lay.map(l => (l ? { ph: l.ph, groups: l.groups.map(g => JSON.parse(JSON.stringify(g))) } : null)), skipped: s.skipped.slice(),
      scores: s.scores.slice(), round: s.round, dealer: s.dealer, drew: s.turn === p && s.drew ? s.drew : null, timer: s.cfg.timer,
      tl: s.deadline ? Math.max(0, s.deadline - Date.now()) : 0, ready: s.ready.slice(), res: s.res, final: s.final
    };
  }
  function p10Fev(evs, p) {
    return evs.map(e => e.k === 'draw' && e.from === 'stock' && e.p !== p ? Object.assign({}, e, { id: -1 }) : e);
  }

  const p1Css = id => {
    const p = '.gm-' + id;
    return `
${p}{--f1:#2b5d86;--f2:#0c2236}
${p} .p1-felt{position:absolute;inset:0;pointer-events:none}
${p} .p1-felt::before{content:"";position:absolute;inset:6% 4% 30%;border-radius:40px;border:2px solid rgba(255,255,255,.07)}
${p} .p1-felt b{position:absolute;left:0;right:0;top:44%;text-align:center;font:900 calc(var(--cw)*1.1) Georgia,serif;font-style:italic;color:rgba(255,255,255,.035);white-space:nowrap}
${p} .p1-grps,${p} .p1-cards{position:absolute;inset:0;pointer-events:none}
${p} .p1-g{pointer-events:auto;position:absolute;border-radius:10px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 2px var(--oc,rgba(255,255,255,.2));transition:background .15s,box-shadow .15s}
${p} .p1-g i{position:absolute;left:-5px;top:-7px;width:16px;height:16px;border-radius:50%;background:var(--oc);color:#14161c;font:900 10px/16px var(--sans);text-align:center;font-style:normal}
${p} .p1-g.ok{background:rgba(242,195,75,.2);box-shadow:inset 0 0 0 2px var(--gold),0 0 14px rgba(242,195,75,.45);animation:p1-ok 1s ease-in-out infinite}
${p} .p1-g.hv{background:rgba(242,195,75,.42)}
@keyframes p1-ok{50%{background:rgba(242,195,75,.3)}}
${p} .p1c{position:absolute;border-radius:calc(var(--cw)*.1);box-shadow:0 1px 2px rgba(0,0,0,.5),0 3px 8px rgba(0,0,0,.3);color:#fff;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden;font-family:var(--sans);transition:filter .15s}
${p} .p1c::before{content:"";position:absolute;inset:calc(var(--cw)*.05);border-radius:calc(var(--cw)*.07);border:calc(var(--cw)*.022) solid rgba(255,255,255,.7);pointer-events:none}
${p} .p1c b{position:absolute;left:50%;top:52%;width:calc(var(--cw)*.7);height:calc(var(--cw)*.7);transform:translate(-50%,-50%);border-radius:50%;background:#fff;display:grid;place-items:center;font:900 calc(var(--cw)*.46)/1 'Trebuchet MS',var(--sans);letter-spacing:-.04em;box-shadow:0 calc(var(--cw)*.025) calc(var(--cw)*.05) rgba(0,0,0,.35)}
${p} .p1c i{position:absolute;font:900 calc(var(--cw)*.2)/1 var(--sans);font-style:normal;text-shadow:0 1px 1px rgba(0,0,0,.3)}
${p} .p1c i.t{left:calc(var(--cw)*.1);top:calc(var(--cw)*.08)}
${p} .p1c i.u{right:calc(var(--cw)*.1);bottom:calc(var(--cw)*.08);transform:rotate(180deg)}
${p} .p1c.c0{background:linear-gradient(150deg,#ef5a4f,#b3221b)}${p} .p1c.c0 b{color:#c42a22}
${p} .p1c.c1{background:linear-gradient(150deg,#4a8df0,#1d4fae)}${p} .p1c.c1 b{color:#1d55bd}
${p} .p1c.c2{background:linear-gradient(150deg,#46bd75,#1b7a3f)}${p} .p1c.c2 b{color:#1b8444}
${p} .p1c.c3{background:linear-gradient(150deg,#f8cd45,#d79a08)}${p} .p1c.c3 b{color:#b97d00}
${p} .p1c.w{background:conic-gradient(from 30deg,#ef5a4f,#f8cd45,#46bd75,#4a8df0,#b574e8,#ef5a4f)}
${p} .p1c.w b{background:#16171d;color:#fff;font-size:calc(var(--cw)*.4)}
${p} .p1c.w i{display:none}
${p} .p1c.w::after{content:"WILD";position:absolute;left:0;right:0;bottom:calc(var(--cw)*.1);text-align:center;font:900 calc(var(--cw)*.15)/1 var(--sans);letter-spacing:.08em;color:#fff;text-shadow:0 1px 2px #000}
${p} .p1c.sk{background:linear-gradient(150deg,#2b2c36,#101116)}
${p} .p1c.sk b{background:transparent;border:calc(var(--cw)*.06) solid #e8392f;color:#fff;font-size:calc(var(--cw)*.2);width:calc(var(--cw)*.62);height:calc(var(--cw)*.62);letter-spacing:.04em;position:absolute}
${p} .p1c.sk b::after{content:"";position:absolute;left:-6%;right:-6%;top:46%;height:calc(var(--cw)*.07);background:#e8392f;transform:rotate(-45deg)}
${p} .p1c.sk i{display:none}
${p} .p1c.bk{background:repeating-linear-gradient(45deg,#1c2c63 0 7px,#22367a 7px 14px)}
${p} .p1c.bk::after{content:"10";position:absolute;inset:0;display:grid;place-items:center;font:900 calc(var(--cw)*.42)/1 Georgia,serif;font-style:italic;color:#f5c542;text-shadow:0 2px 0 rgba(0,0,0,.4)}
${p} .p1c.bk b,${p} .p1c.bk i{display:none}
${p} .p1c em{position:absolute;left:50%;bottom:calc(var(--cw)*.2);transform:translateX(-50%);font:900 calc(var(--cw)*.24)/1 var(--sans);font-style:normal;background:rgba(0,0,0,.72);color:#fff;border-radius:4px;padding:1px 3px;z-index:2}
${p} .p1c.w em{bottom:auto;top:calc(var(--cw)*.05)}
${p} .p1c.h{cursor:pointer;pointer-events:auto}
${p} .p1c.sel{box-shadow:0 0 0 3px var(--gold),0 8px 18px rgba(0,0,0,.45)}
${p} .p1c.cur::after{outline:2px dashed rgba(255,255,255,.8);outline-offset:-4px}
${p} .p1c.drag{transition:none;z-index:90!important;box-shadow:0 0 0 3px var(--gold),0 14px 26px rgba(0,0,0,.55);pointer-events:none}
${p} .p1c.dim{filter:brightness(.62)}
${p} .p1-pile{position:absolute;border-radius:calc(var(--cw)*.12);cursor:default}
${p} .p1-pile.s{background:repeating-linear-gradient(45deg,#1c2c63 0 7px,#22367a 7px 14px);box-shadow:2px 2px 0 #121c44,4px 4px 0 #0c1330,0 6px 12px rgba(0,0,0,.4);border:2px solid rgba(255,255,255,.65)}
${p} .p1-pile.s::after{content:"10";position:absolute;inset:0;display:grid;place-items:center;font:900 calc(var(--cw)*.42)/1 Georgia,serif;font-style:italic;color:#f5c542;text-shadow:0 2px 0 rgba(0,0,0,.4)}
${p} .p1-pile.d{border:2px dashed rgba(255,255,255,.28)}
${p} .p1-pile.go{cursor:pointer;box-shadow:0 0 0 3px var(--gold),0 0 18px rgba(242,195,75,.6)}
${p} .p1-pile.hv{box-shadow:0 0 0 3px #7be08e,0 0 18px rgba(123,224,142,.6)}
${p} .p1-pl{position:absolute;display:flex;flex-direction:column;justify-content:center;gap:2px;pointer-events:none;color:#fff;font:800 12px var(--sans);text-shadow:0 1px 3px rgba(0,0,0,.6);z-index:4}
${p} .p1-pl h4{margin:0;font:900 calc(var(--cw)*.3)/1.1 var(--sans);color:var(--gold);letter-spacing:.02em}
${p} .p1-pl span{font:800 calc(var(--cw)*.2)/1.2 var(--sans);color:rgba(255,255,255,.9)}
${p} .p1-pl em{font:800 calc(var(--cw)*.19)/1.25 var(--sans);font-style:normal;color:rgba(255,255,255,.62);margin-top:3px}
${p} .p1-pl em.me{color:#ffd04a}
${p} .p1-top{position:absolute;display:flex;gap:6px;justify-content:center;align-items:stretch;z-index:5;pointer-events:none}
${p} .p1-c{flex:0 1 auto;display:flex;align-items:center;gap:6px;padding:3px 9px 3px 4px;border-radius:14px;background:rgba(0,0,0,.34);border:2px solid rgba(255,255,255,.14);min-width:0;position:relative;overflow:hidden;transition:border-color .2s,background .2s,box-shadow .2s}
${p} .p1-c.turn{border-color:var(--gold);background:rgba(40,34,10,.5);box-shadow:0 0 14px rgba(242,195,75,.35)}
${p} .p1-c.sk{opacity:.8}
${p} .p1-c .gx-av{width:28px;height:28px;font-size:13px}
${p} .p1-n{display:flex;flex-direction:column;min-width:0;line-height:1.15}
${p} .p1-n b{font:800 12px var(--sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:84px;display:block}
${p} .p1-n small{font:800 10.5px var(--sans);color:rgba(255,255,255,.7);white-space:nowrap}
${p} .p1-n small u{text-decoration:none;color:var(--gold)}
${p} .p1-c.me .p1-n b::after{content:" (you)";color:rgba(255,255,255,.5);font-weight:700}
${p} .p1-tm{position:absolute;left:0;bottom:0;height:3px;background:var(--gold);width:0;transition:width .25s linear}
${p} .p1-tm.lo{background:#ff6a4a}
${p} .p1-bar{position:absolute;z-index:6;display:flex;align-items:center;gap:6px}
${p} .p1-bar .sp{flex:1}
${p} .p1-b{min-height:34px;padding:0 13px;border-radius:12px;border:2px solid rgba(255,255,255,.26);background:rgba(0,0,0,.34);color:#fff;font:800 13px var(--sans);display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
${p} .p1-b:disabled{opacity:.42}
${p} .p1-b.go{background:linear-gradient(#3ec76d,#23974c);border-color:#7be08e;box-shadow:0 3px 0 #146a33}
${p} .p1-b.dc{background:linear-gradient(#e86c58,#b3402f);border-color:#ff9b8a;box-shadow:0 3px 0 #7d2417}
${p}.port .p1-c{padding:2px 6px 2px 3px;gap:4px;flex:1 1 0}
${p}.port .p1-n{overflow:hidden}
${p}.port .p1-c .gx-av{width:24px;height:24px;font-size:11px}
${p}.port .p1-n b{max-width:100%;font-size:11px}
${p}.port .p1-n small{font-size:10px}
${p}.port .p1-b{padding:0 10px;min-height:32px;font-size:12px}
${p} .p1-pick{position:absolute;z-index:30;display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:14px;background:rgba(14,18,34,.96);border:2px solid var(--gold);box-shadow:0 10px 30px rgba(0,0,0,.6)}
${p} .p1-pick p{margin:0 0 2px;font:800 12px var(--sans);color:#fff;text-align:center}
${p} .p1-pick button{min-height:36px;padding:0 14px;border-radius:10px;border:2px solid rgba(255,255,255,.3);background:rgba(255,255,255,.08);color:#fff;font:800 13px var(--sans);display:flex;align-items:center;gap:8px}
${p} .p1-fx{position:absolute;inset:0;pointer-events:none;z-index:50;overflow:hidden}
${p} .p1-mt{display:inline-grid;place-items:center;min-width:18px;height:22px;margin:1px;border-radius:4px;font:900 12px var(--sans);color:#fff;padding:0 2px}
${p} .p1-mt.c0{background:#c42a22}${p} .p1-mt.c1{background:#1d55bd}${p} .p1-mt.c2{background:#1b8444}${p} .p1-mt.c3{background:#d79a08}${p} .p1-mt.w{background:#16171d}${p} .p1-mt.s{background:#e8392f}
@media (prefers-reduced-motion:reduce){${p} .p1-g{animation:none}}
`;
  };

  function p1Ui(C) {
    const { api, stage, snd } = C;
    const flip = Flip(stage);
    stage.innerHTML = '<div class="p1-felt"><b>PHASE 10</b></div><div class="p1-grps"></div><div class="p1-pile s"></div><div class="p1-pile d"></div><div class="p1-cards"></div><div class="p1-top"></div><div class="p1-pl"></div><div class="p1-bar"></div><div class="p1-fx"></div>';
    const $ = s => stage.querySelector(s);
    const eG = $('.p1-grps'), eC = $('.p1-cards'), eTop = $('.p1-top'), eS = $('.p1-pile.s'), eD = $('.p1-pile.d'), eP = $('.p1-pl'), eBar = $('.p1-bar'), eFx = $('.p1-fx');
    const now = () => performance.now();
    let L = { W: 880, H: 550, port: false }, G = null;
    let V = null, sel = new Set(), mode = 'num', order = [], drag = null, busyUntil = 0, hints = {}, discSeq = [-1, -1], cur = -1, lastTap = { id: -1, t: 0 };
    let resT = 0, finalShown = false, deadAt = 0, lastTick = 0, lastSec = -1, pick = null, lastSig = '';
    const mine = () => !!V && V.phase === 'play' && V.turn === V.seat;
    const cardCls = id => (p10W(id) ? 'w' : p10S(id) ? 'sk' : 'c' + p10C(id));
    const cardHtml = id => (p10W(id) ? '<b>W</b>' : p10S(id) ? '<b>SKIP</b>' : `<i class="t">${p10N(id)}</i><b>${p10N(id)}</b><i class="u">${p10N(id)}</i>`);
    const sortHand = h => {
      const key = id => p10S(id) ? 1e4 + id : p10W(id) ? 9e3 + id : mode === 'col' ? p10C(id) * 100 + p10N(id) * 2 + id % 2 : p10N(id) * 10 + p10C(id) + (id % 2) * .5;
      if (mode === 'manual') {
        order = order.filter(x => h.includes(x)); h.forEach(x => { if (!order.includes(x)) order.push(x); });
        return order.slice();
      }
      return h.slice().sort((a, b) => key(a) - key(b));
    };

    function geo() {
      const { W, H, port } = L;
      const m = port ? 8 : Math.round(W * .014);
      const cw = port ? clamp(Math.min(W * .17, H * .11), 40, 74) : clamp(Math.min(W * .085, H * .15), 44, 96), ch = cw * 1.42;
      const chipH = port ? 40 : 46, topY = port ? 50 : m, y1 = topY + chipH + 8, raise = cw * .3, handTop = H - m - ch - raise, barH = port ? 34 : 38, barY = handTop - barH - 6;
      const cwP = cw * .92, chP = cwP * 1.42;
      const g = { m, cw, ch, chipH, topY, y1, raise, handTop, barH, barY, cwP, chP };
      if (port) {
        g.sx = m + 4; g.sy = y1; g.dx = g.sx + cwP + 12; g.dy = y1;
        g.bx = m; g.by = y1 + chP + 12; g.bw = W - 2 * m; g.bh = barY - 6 - g.by;
        g.px = g.dx + cwP + 14; g.py = y1; g.pw = W - m - g.px; g.ph = chP;
      } else {
        const avail = barY - 6 - y1;
        g.sx = m + 8; g.sy = y1 + 8; g.dx = g.sx + cwP + 14; g.dy = g.sy;
        g.bx = g.dx + cwP + 40; g.by = y1; g.bw = W - m - g.bx; g.bh = avail;
        g.px = m + 4; g.py = g.sy + chP + 16; g.pw = 2 * cwP + 30; g.ph = Math.max(60, avail - chP - 30);
      }
      G = g;
      stage.style.setProperty('--cw', cw + 'px');
    }
    function place(gs, cs) {
      const step = cs * .52, pad = 4, hh = cs * 1.42 + 2 * pad, out = [];
      let x = G.bx + 6, y = G.by + 10;
      for (const o of gs) {
        const n = o.g.ids.length, gw = 2 * pad + cs + (n - 1) * step;
        if (x + gw > G.bx + G.bw && x > G.bx + 8) { x = G.bx + 6; y += hh + 10; }
        out.push({ o, x, y, w: gw, h: hh, cs, step, pad });
        x += gw + 12;
      }
      return { out, h: y + hh - G.by };
    }
    function packGroups(v) {
      const gs = [];
      for (let k = 0; k < v.n; k++) { const i = (v.seat + k) % v.n; if (v.lay[i]) v.lay[i].groups.forEach((g, gi) => gs.push({ p: i, gi, g })); }
      let cs = G.cw * .85, r = place(gs, cs);
      while (r.h > G.bh && cs > G.cw * .3) { cs -= 2; r = place(gs, cs); }
      return r.out;
    }
    function fits(id) {
      const out = new Set();
      if (!V || !mine() || V.stage !== 'act' || !V.lay[V.seat]) return out;
      V.lay.forEach((l, p) => { if (l) l.groups.forEach((g, gi) => { if (p10Sides(g, id).length) out.add(p + ':' + gi); }); });
      return out;
    }

    function render(resizeOnly) {
      if (!V) return;
      if (!resizeOnly) flip.snap();
      geo();
      const v = V, items = [], boxes = [], hand = sortHand(v.hand), n = hand.length;
      const dk = drag && drag.started ? drag.id : -1;
      const step = n > 1 ? Math.min(G.cw * .8, (L.W - 2 * G.m - G.cw) / (n - 1)) : 0, tot = step * (n - 1) + G.cw, x0 = (L.W - tot) / 2;
      const myTurn = mine(), act = myTurn && v.stage === 'act', one = sel.size === 1 ? [...sel][0] : -1, ok = one >= 0 ? fits(one) : new Set();
      hand.forEach((id, i) => {
        const mid = (n - 1) / 2, dxm = (i - mid) / Math.max(1, mid), x = x0 + i * step, y = G.handTop + dxm * dxm * G.cw * .08 + (sel.has(id) ? 0 : G.raise);
        items.push({ k: 'c' + id, id, x, y, w: G.cw, z: 10 + i + (sel.has(id) ? 100 : 0), cls: 'p1c h ' + cardCls(id) + (sel.has(id) ? ' sel' : '') + (cur === i ? ' cur' : ''), hand: 1 });
      });
      const used = new Set(hand);
      packGroups(v).forEach(b => {
        const key = b.o.p + ':' + b.o.gi, oc = AV_COL[b.o.p % AV_COL.length];
        boxes.push({ k: 'g' + key, x: b.x, y: b.y, w: b.w, h: b.h, cls: 'p1-g' + (ok.has(key) ? ' ok' : '') + (drag && drag.hv === key ? ' hv' : ''), oc, p: b.o.p, gi: b.o.gi, init: initials(C.name(b.o.p)) });
        b.o.g.ids.forEach((id, i) => {
          used.add(id);
          items.push({ k: 'c' + id, id, x: b.x + b.pad + i * b.step, y: b.y + b.pad, w: b.cs, z: 5 + i, cls: 'p1c ' + cardCls(id), val: p10W(id) ? (b.o.g.vals ? b.o.g.vals[i] : b.o.g.k === 's' ? b.o.g.n : '') : '' });
        });
      });
      const dd = G.cwP, top = v.disc, under = discSeq[0];
      if (top >= 0 && !used.has(top)) { items.push({ k: 'c' + top, id: top, x: G.dx, y: G.dy, w: dd, z: 7, cls: 'p1c ' + cardCls(top) + (myTurn && v.stage === 'draw' && p10S(top) ? ' dim' : '') }); used.add(top); }
      if (under >= 0 && under !== top && !used.has(under)) items.push({ k: 'c' + under, id: under, x: G.dx + dd * .08, y: G.dy - dd * .04, w: dd, z: 6, cls: 'p1c ' + cardCls(under) + ' dim' });
      syncKeyed(eC, items.map(it => ({
        k: it.k, cls: it.cls, html: cardHtml(it.id) + (it.val !== undefined && it.val !== '' ? `<em>${it.val}</em>` : ''),
        upd(e) {
          if (it.hand) e.dataset.h = it.id; else delete e.dataset.h;
          e.style.setProperty('--cw', it.w + 'px');
          e.style.width = it.w + 'px'; e.style.height = it.w * 1.42 + 'px';
          if (it.id === dk) { e.classList.add('drag'); return; }
          e.style.left = it.x + 'px'; e.style.top = it.y + 'px'; e.style.zIndex = it.z;
        }
      })));
      syncKeyed(eG, boxes.map(b => ({
        k: b.k, cls: b.cls, html: `<i>${b.init}</i>`,
        upd(e) { e.style.left = b.x + 'px'; e.style.top = b.y + 'px'; e.style.width = b.w + 'px'; e.style.height = b.h + 'px'; e.style.setProperty('--oc', b.oc); e.dataset.p = b.p; e.dataset.gi = b.gi; e.firstChild.textContent = b.init; }
      })));
      const px = (e, x, y, w, h) => { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w + 'px'; e.style.height = h + 'px'; };
      px(eS, G.sx, G.sy, G.cwP, G.chP); px(eD, G.dx, G.dy, G.cwP, G.chP);
      eS.style.setProperty('--cw', G.cwP + 'px');
      eS.classList.toggle('go', myTurn && v.stage === 'draw'); eD.classList.toggle('go', myTurn && v.stage === 'draw' && top >= 0 && !p10S(top));
      eD.classList.toggle('hv', !!(drag && drag.hv === 'd'));
      eP.style.left = G.px + 'px'; eP.style.top = G.py + 'px'; eP.style.width = G.pw + 'px'; eP.style.height = G.ph + 'px';
      eP.style.justifyContent = L.port ? 'center' : 'flex-start';
      const pp = v.ph[v.seat], laid = !!v.lay[v.seat];
      let info = '';
      if (v.phase === 'play') {
        if (myTurn) info = v.stage === 'draw' ? 'Your turn: draw a card' : laid ? 'Hit a laid group or discard' : 'Lay down your phase or discard';
        else info = C.name(v.turn) + (C.isBot(v.turn) ? ' is thinking...' : ' is playing...');
      }
      const done = pp > v.last;
      eP.innerHTML = `<h4>${done ? 'Done' : 'Phase ' + pp}</h4><span>${done ? 'All phases complete' : p10Desc(pp)}${laid ? ' · laid' : ''}</span><em class="${myTurn ? 'me' : ''}">${esc(info)}</em>`;
      drawBar();
      if (!resizeOnly) flip.play(hints, 400);
      hints = {};
    }
    function drawBar() {
      const v = V, my = mine(), act = my && v.stage === 'act', laid = !!v.lay[v.seat], bx = G.m, bw = L.W - 2 * G.m;
      eBar.style.left = bx + 'px'; eBar.style.top = G.barY + 'px'; eBar.style.width = bw + 'px'; eBar.style.height = G.barH + 'px';
      const canLay = act && !laid && (sel.size ? !!p10Solve([...sel], v.ph[v.seat], true) : !!p10Solve(v.hand, v.ph[v.seat], false));
      const one = sel.size === 1 ? [...sel][0] : -1;
      const html = `<button class="p1-b" data-b="sort">Sort: ${mode === 'col' ? 'Colour' : mode === 'manual' ? 'Custom' : 'Number'}</button><span class="sp"></span>`
        + (my && v.stage === 'act' && !laid ? `<button class="p1-b ${canLay ? 'go' : ''}" data-b="lay" ${canLay ? '' : 'disabled'}>Lay down${sel.size ? ' (' + sel.size + ')' : ''}</button>` : '')
        + (my && v.stage === 'act' ? `<button class="p1-b dc" data-b="disc" ${one >= 0 ? '' : 'disabled'}>Discard</button>` : '')
        + (my && v.stage === 'draw' ? '<button class="p1-b go" data-b="draw">Draw</button>' : '');
      if (html !== lastSig) { eBar.innerHTML = html; lastSig = html; }
    }
    function drawTop() {
      if (!V) { eTop.innerHTML = ''; return; }
      const v = V, port = L.port;
      G || geo();
      const tl = port ? 8 : 104; eTop.style.left = tl + 'px'; eTop.style.top = G.topY + 'px'; eTop.style.width = L.W - tl - (port ? 8 : 12) + 'px'; eTop.style.height = G.chipH + 'px';
      eTop.innerHTML = Array.from({ length: v.n }, (_, i) => {
        const sk = v.skipped[i] > 0;
        return `<div class="p1-c ${i === v.turn && v.phase === 'play' ? 'turn' : ''} ${i === v.seat ? 'me' : ''} ${sk ? 'sk' : ''}" data-s="${i}">${C.avatar(i, port ? 24 : 28)}<span class="p1-n"><b>${esc(C.name(i))}</b><small>P${Math.min(v.ph[i], v.last)} · ${v.counts[i]}${port ? '' : ' cards'}${v.scores[i] ? ' · <u>' + v.scores[i] + '</u>' : ''}${v.lay[i] ? ' · ✓' : ''}${sk ? ' · skip' : ''}</small></span><span class="p1-tm"></span></div>`;
      }).join('');
    }
    const rectOf = e => { const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height }; };
    const chipRect = i => { const e = eTop.querySelector(`[data-s="${i}"]`); return e ? rectOf(e) : rectOf(eTop); };
    function fly(id, from, to) {
      if (reduced() || !G) return;
      const sb = stage.getBoundingClientRect(), f = el('div', 'p1c ' + (id >= 0 ? cardCls(id) : 'bk'), id >= 0 ? cardHtml(id) : '');
      const w = G.cwP * .7;
      f.style.setProperty('--cw', w + 'px'); f.style.width = w + 'px'; f.style.height = w * 1.42 + 'px'; f.style.transition = 'transform .5s cubic-bezier(.2,.8,.3,1),opacity .5s';
      const at = r => `translate(${r.left - sb.left + r.width / 2 - w / 2}px,${r.top - sb.top + r.height / 2 - w * .71}px)`;
      f.style.left = '0'; f.style.top = '0'; f.style.transform = at(from); eFx.append(f);
      requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = at(to) + ' scale(.6)'; f.style.opacity = '.2'; }));
      api.timeout(() => f.remove(), 700);
    }

    function update(v, evs, info) {
      const prev = V; V = v;
      if (v.phase === 'over' && !C.M.over) C.over();
      const sync = info && info.sync, newHand = !prev || prev.round !== v.round || sync;
      if (!G) geo();
      hints = {};
      if (newHand) {
        sel.clear(); order = []; discSeq = [-1, v.disc]; cur = -1; pick = null; closePick();
        if (!sync) { snd.play('deal'); busyUntil = now() + 900; const sr = rectOf(eS); v.hand.forEach(id => { hints['c' + id] = sr; }); }
      } else if (v.disc !== discSeq[1]) discSeq = [discSeq[1], v.disc];
      (evs || []).forEach(ev => {
        if (sync) return;
        if (ev.k === 'draw') {
          snd.play('draw'); busyUntil = now() + 450;
          if (ev.p === v.seat) { if (ev.from === 'stock') hints['c' + ev.id] = rectOf(eS); }
          else fly(ev.from === 'disc' ? ev.id : -1, ev.from === 'disc' ? rectOf(eD) : rectOf(eS), chipRect(ev.p));
        } else if (ev.k === 'disc') {
          snd.play('discard'); busyUntil = now() + 450;
          if (ev.p !== v.seat) hints['c' + ev.id] = chipRect(ev.p);
        } else if (ev.k === 'lay') {
          snd.play('lay'); busyUntil = now() + 700;
          if (ev.p !== v.seat) ev.groups.forEach(g => g.ids.forEach(id => { hints['c' + id] = chipRect(ev.p); }));
        } else if (ev.k === 'hit') {
          snd.play('hit'); busyUntil = now() + 450;
          if (ev.p !== v.seat) hints['c' + ev.id] = chipRect(ev.p);
        } else if (ev.k === 'skip') { snd.play('skip'); C.toast(ev.p >= 0 ? C.name(ev.p) + ' skips ' + (ev.to === v.seat ? 'you!' : C.name(ev.to)) : 'The first card is a Skip: ' + C.name(ev.to) + ' is skipped', 2000); busyUntil = now() + 600; }
        else if (ev.k === 'skipped') { C.toast((ev.p === v.seat ? 'You are' : C.name(ev.p) + ' is') + ' skipped', 1600); busyUntil = now() + 500; }
        else if (ev.k === 'reshuffle') { snd.play('shuffle'); C.toast('Discard pile shuffled into the stock', 1800); }
        else if (ev.k === 'timeout') { snd.play('warn'); C.toast(ev.p === v.seat ? 'Time is up! A card was discarded for you.' : C.name(ev.p) + ' ran out of time', 2200); }
        else if (ev.k === 'bad' && ev.p === v.seat) { C.toast(ev.err || 'Not allowed', 2200); snd.play('bad'); }
        else if (ev.k === 'turn' && ev.p === v.seat) snd.play('turn');
      });
      const have = new Set(v.hand);
      sel.forEach(id => { if (!have.has(id)) sel.delete(id); });
      if (!mine()) sel.clear();
      deadAt = v.tl ? Date.now() + v.tl : 0; lastSec = -1;
      drawTop(); render();
      api.score(v.scores[v.seat]);
      clearTimeout(resT);
      if (v.phase !== 'play') resT = setTimeout(() => { if (api.alive && V && V.phase !== 'play') showResult(V); }, v.phase === 'over' || (info && info.sync) ? 1200 : 1300);
      if (v.phase === 'play' && C.paneKey() === 'res') C.hidePane();
    }

    function closePick() { const e = stage.querySelector('.p1-pick'); if (e) e.remove(); pick = null; }
    function askSkip(id) {
      const v = V, others = Array.from({ length: v.n }, (_, i) => i).filter(i => i !== v.seat);
      if (others.length === 1) { send({ t: 'disc', id, to: others[0] }); return; }
      closePick(); pick = id;
      const e = el('div', 'p1-pick', '<p>Skip which player?</p>' + others.map(i => `<button data-to="${i}">${C.avatar(i, 24)}<span>${esc(C.name(i))}</span></button>`).join(''));
      e.style.left = Math.max(8, Math.min(L.W - 170, G.dx - 40)) + 'px'; e.style.top = (G.dy + G.chP + 8) + 'px';
      stage.append(e);
    }
    function send(a) { sel.clear(); closePick(); C.act(a); }
    function doDraw(from) {
      if (!mine() || V.stage !== 'draw') return;
      if (from === 'disc' && (V.disc < 0 || p10S(V.disc))) { C.toast('A Skip cannot be taken', 1400); snd.play('error'); return; }
      send({ t: 'draw', from });
    }
    function doLay() {
      if (!mine() || V.stage !== 'act' || V.lay[V.seat]) return;
      send(sel.size ? { t: 'lay', sel: [...sel] } : { t: 'lay' });
    }
    function doDiscard(id) {
      if (!mine() || V.stage !== 'act') return;
      if (p10S(id)) { askSkip(id); return; }
      send({ t: 'disc', id });
    }
    function doHit(id, p, gi, side) { if (mine() && V.stage === 'act') { sel.delete(id); C.act({ t: 'hit', id, p, g: gi, side }); } }
    function sideAt(box, id, x) {
      const g = V.lay[+box.dataset.p].groups[+box.dataset.gi];
      if (g.k !== 'r' || !p10W(id)) return undefined;
      const r = box.getBoundingClientRect();
      return x < r.left + r.width / 2 ? 'lo' : 'hi';
    }

    function pt(e) { const b = stage.getBoundingClientRect(), sx = b.width / stage.offsetWidth || 1; return { x: (e.clientX - b.left) / sx, y: (e.clientY - b.top) / sx }; }
    function targetAt(e) {
      const els = document.elementsFromPoint(e.clientX, e.clientY);
      const g = els.find(x => x.classList && x.classList.contains('p1-g'));
      if (g) return { k: 'g', box: g, key: g.dataset.p + ':' + g.dataset.gi };
      if (els.includes(eD) || els.some(x => x.dataset && x.dataset.k === 'c' + V.disc)) return { k: 'd' };
      const p = pt(e);
      if (p.y > G.handTop - G.ch * .25) return { k: 'hand', x: p.x };
      return null;
    }
    api.on(stage, 'pointerdown', e => {
      if (!V || C.paneOpen() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      snd.unlock();
      const pk = e.target.closest('.p1-pick button');
      if (pk) { const id = pick; if (id != null) send({ t: 'disc', id, to: +pk.dataset.to }); return; }
      if (pick != null) closePick();
      const ce = e.target.closest('.p1c.h');
      if (ce) {
        const id = +ce.dataset.h, p = pt(e), r = ce.getBoundingClientRect(), sc = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
        drag = { id, sx: p.x, sy: p.y, pid: e.pointerId, started: false, ox: (e.clientX - r.left) / sc, oy: (e.clientY - r.top) / sc, hv: null, el: ce };
        e.preventDefault(); return;
      }
      if (e.target.closest('.p1-pile.s')) { doDraw('stock'); return; }
      if (e.target.closest('.p1-pile.d') || (V.disc >= 0 && e.target.closest(`[data-k="c${V.disc}"]`))) { doDraw('disc'); return; }
      const gb = e.target.closest('.p1-g');
      if (gb && sel.size && mine() && V.stage === 'act') {
        const ids = [...sel];
        let any = false;
        ids.forEach(id => {
          const g = V.lay[+gb.dataset.p].groups[+gb.dataset.gi];
          if (p10Sides(g, id).length) { any = true; doHit(id, +gb.dataset.p, +gb.dataset.gi, sideAt(gb, id, e.clientX)); }
        });
        if (!any) { C.toast('That does not fit there', 1400); snd.play('error'); }
      }
    });
    api.on(stage, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.pid) return;
      const p = pt(e);
      if (!drag.started) {
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) < (e.pointerType === 'touch' ? 9 : 5)) return;
        drag.started = true; drag.el.classList.add('drag'); snd.play('pick');
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      }
      drag.el.style.left = (p.x - drag.ox) + 'px'; drag.el.style.top = (p.y - drag.oy - (e.pointerType === 'touch' ? G.ch * .5 : 0)) + 'px';
      const t = targetAt(Object.assign({}, { clientX: e.clientX, clientY: e.clientY - (e.pointerType === 'touch' ? G.ch * .5 : 0) }));
      const hv = t && t.k === 'g' ? (fits(drag.id).has(t.key) ? t.key : null) : t && t.k === 'd' && mine() && V.stage === 'act' ? 'd' : null;
      if (hv !== drag.hv) { drag.hv = hv; stage.querySelectorAll('.p1-g').forEach(b => b.classList.toggle('hv', b.dataset.p + ':' + b.dataset.gi === hv)); eD.classList.toggle('hv', hv === 'd'); }
      e.preventDefault();
    });
    function endDrag(e, cancel) {
      if (!drag || e.pointerId !== drag.pid) return;
      const d = drag; drag = null;
      try { stage.releasePointerCapture(d.pid); } catch (x) {}
      stage.querySelectorAll('.p1-g.hv').forEach(b => b.classList.remove('hv')); eD.classList.remove('hv');
      if (!d.started) {
        if (cancel) return;
        const t = now();
        if (lastTap.id === d.id && t - lastTap.t < 340 && mine() && V.stage === 'act') { lastTap = { id: -1, t: 0 }; doDiscard(d.id); return; }
        lastTap = { id: d.id, t };
        if (sel.has(d.id)) sel.delete(d.id); else sel.add(d.id);
        snd.play('select'); render(); return;
      }
      d.el.classList.remove('drag');
      if (!cancel) {
        const lift = e.pointerType === 'touch' ? G.ch * .5 : 0;
        const t = targetAt({ clientX: e.clientX, clientY: e.clientY - lift });
        if (t && t.k === 'g' && mine() && V.stage === 'act') {
          const g = V.lay[+t.box.dataset.p].groups[+t.box.dataset.gi];
          if (p10Sides(g, d.id).length) doHit(d.id, +t.box.dataset.p, +t.box.dataset.gi, sideAt(t.box, d.id, e.clientX));
          else { C.toast('That does not fit there', 1400); snd.play('error'); }
        } else if (t && t.k === 'd') {
          if (mine() && V.stage === 'act') doDiscard(d.id); else { C.toast(mine() ? 'Draw a card first' : 'Wait for your turn', 1400); snd.play('error'); }
        } else if (t && t.k === 'hand') {
          const hand = sortHand(V.hand).filter(x => x !== d.id), p = pt(e);
          const n = hand.length + 1, step = n > 1 ? Math.min(G.cw * .8, (L.W - 2 * G.m - G.cw) / (n - 1)) : 0, x0 = (L.W - (step * (n - 1) + G.cw)) / 2;
          const at = clamp(Math.round((p.x - G.cw / 2 - x0) / Math.max(1, step)), 0, hand.length);
          hand.splice(at, 0, d.id); order = hand; mode = 'manual'; snd.play('slide');
        }
      }
      render();
    }
    api.on(stage, 'pointerup', e => endDrag(e));
    api.on(stage, 'pointercancel', e => endDrag(e, true));
    api.on(stage, 'click', e => {
      const b = e.target.closest('.p1-b');
      if (!b || b.disabled || !V) return;
      const k = b.dataset.b;
      if (k === 'sort') { mode = mode === 'num' ? 'col' : 'num'; snd.play('shuffle'); render(); }
      else if (k === 'lay') doLay();
      else if (k === 'disc') { if (sel.size === 1) doDiscard([...sel][0]); }
      else if (k === 'draw') doDraw('stock');
    });
    api.on(window, 'keydown', e => {
      if (C.M.mode === 'title' || C.paneOpen() || !V || (e.target.closest && e.target.closest('input,textarea'))) return;
      const k = e.key.toLowerCase(), hand = sortHand(V.hand);
      if (k === 'arrowleft' || k === 'arrowright') { e.preventDefault(); cur = clamp((cur < 0 ? (k === 'arrowleft' ? hand.length : -1) : cur) + (k === 'arrowleft' ? -1 : 1), 0, hand.length - 1); render(); }
      else if (k === ' ' && cur >= 0 && cur < hand.length) { e.preventDefault(); const id = hand[cur]; if (sel.has(id)) sel.delete(id); else sel.add(id); snd.play('select'); render(); }
      else if (k === 'd') doDraw('stock');
      else if (k === 't') doDraw('disc');
      else if (k === 'l') doLay();
      else if (k === 's') { mode = mode === 'num' ? 'col' : 'num'; render(); }
      else if (k === 'enter') {
        e.preventDefault();
        if (!mine()) return;
        if (V.stage === 'draw') doDraw('stock');
        else if (sel.size === 1) doDiscard([...sel][0]);
        else if (!V.lay[V.seat]) doLay();
      } else if (k === 'backspace' || k === 'delete') { sel.clear(); render(); }
    });

    function showResult(v) {
      const res = v.res; if (!res) return;
      const over = v.phase === 'over', me = v.seat;
      const mt = id => `<i class="p1-mt ${p10W(id) ? 'w' : p10S(id) ? 's' : 'c' + p10C(id)}">${p10W(id) ? 'W' : p10S(id) ? 'S' : p10N(id)}</i>`;
      const rows = Array.from({ length: v.n }, (_, i) => i).sort((a, b) => (over ? res.scores[a] - res.scores[b] : a - b));
      const body = rows.map(i => `<tr class="${i === res.w ? 'win' : ''} ${i === me ? 'me' : ''}"><td>${esc(C.name(i))}</td><td>${res.done[i] ? '<span style="color:#7be08e">Phase ' + res.was[i] + ' done</span>' : 'Phase ' + res.was[i]}</td><td>${res.hands[i].length ? res.hands[i].slice().sort((a, b) => a - b).map(mt).join('') : '<span style="color:var(--gold)">out!</span>'}</td><td>${res.pts[i] ? '+' + res.pts[i] : '0'}</td><td>${res.scores[i]}</td></tr>`).join('');
      let title, sub;
      if (over) {
        const w = v.final.w, iWin = w.includes(me);
        title = iWin ? (w.length > 1 ? 'You share the win!' : 'You win the game!') : w.length > 1 ? 'A shared win' : C.name(w[0]) + ' wins the game';
        sub = 'Lowest score among those who finished Phase ' + v.last;
        if (!finalShown) { finalShown = true; snd.play(iWin ? 'win' : 'lose'); if (iWin) api.submit(Math.max(1, v.scores[me])); }
      } else {
        title = res.w === me ? 'You went out!' : C.name(res.w) + ' went out';
        sub = 'Hand ' + v.round + ' · ' + (res.done[me] ? 'you completed Phase ' + res.was[me] : 'you stay on Phase ' + res.was[me]);
        snd.play(res.w === me ? 'win' : 'round');
      }
      const foot = over ? C.endButtons() : v.ready[me] ? '<p>Waiting for the other players...</p>' : '<button class="gx-big g" data-a="ready">Next hand</button>';
      C.showPane('res', `<div class="gx-box wide"><p class="gx-kick">${over ? 'Game over' : 'Hand ' + v.round + ' result'}</p><h3>${esc(title)}</h3><p>${esc(sub)}</p><div style="overflow-x:auto"><table class="gx-tbl"><tr><th>Player</th><th>Phase</th><th>Cards left</th><th>Points</th><th>Total</th></tr>${body}</table></div>${foot}</div>`, a => { if (a === 'ready') { C.act({ t: 'ready' }); showResult(V); } }, '');
    }

    api.interval(() => {
      if (!V || V.phase !== 'play' || !deadAt) { stage.querySelectorAll('.p1-tm').forEach(t => { t.style.width = '0'; }); return; }
      const t = Date.now();
      if (api.paused) deadAt += t - (lastTick || t);
      lastTick = t;
      const left = deadAt - t, ch = eTop.querySelector(`[data-s="${V.turn}"] .p1-tm`);
      if (ch) { ch.style.width = Math.max(0, Math.min(100, left / (V.timer * 1000) * 100)) + '%'; ch.classList.toggle('lo', left < 10000); }
      const sec = Math.ceil(left / 1000);
      if (mine() && sec !== lastSec && sec <= 10 && sec > 0) { lastSec = sec; snd.play(sec <= 3 ? 'warn' : 'tick'); }
    }, 250);

    return {
      begin() {
        V = null; sel.clear(); order = []; drag = null; discSeq = [-1, -1]; cur = -1; finalShown = false; lastSig = ''; closePick();
        eC.innerHTML = ''; eG.innerHTML = ''; eTop.innerHTML = '';
        api.label('Score (low wins)'); api.score(0);
        geo();
      },
      update,
      resize(W, H, port) { L = { W, H, port }; geo(); if (V) { drawTop(); render(true); } },
      busy: () => now() < busyUntil || !!(drag && drag.started),
      destroy() { clearTimeout(resT); }
    };
  }

  const p1Logo = () => `<div class="p1-lg">${[[0, 3], [1, 7], [2, 10], [3, 5]].map(([c, n], i) => `<i class="c${c}" style="transform:rotate(${(i - 1.5) * 9}deg) translateY(${Math.abs(i - 1.5) * 3}px)">${n}</i>`).join('')}<i class="w" style="transform:rotate(15deg) translateY(5px)">W</i></div><h2 class="p1-name">Phase <span>10</span></h2>`;
  const p1Rules = `<h4>The goal</h4><p>Complete all 10 phases before anyone else. Each hand you try to lay down your current phase and go out; the player who finishes Phase 10 with the lowest score wins.</p>
<h4>The cards</h4><p>108 cards: 1 to 12 in four colours (two of each), 8 Wilds and 4 Skips. Everyone gets 10 cards.</p>
<h4>The 10 phases</h4><ol><li>2 sets of 3</li><li>1 set of 3 + 1 run of 4</li><li>1 set of 4 + 1 run of 4</li><li>1 run of 7</li><li>1 run of 8</li><li>1 run of 9</li><li>2 sets of 4</li><li>7 cards of one colour</li><li>1 set of 5 + 1 set of 2</li><li>1 set of 5 + 1 set of 3</li></ol>
<p>A <b>set</b> is cards of the same number, a <b>run</b> is consecutive numbers (colour does not matter), a colour group is cards of one colour. Runs do not wrap from 12 to 1.</p>
<h4>Your turn</h4><ul><li><b>Draw</b> the top card of the stock or the discard pile (a Skip cannot be taken from the discard pile).</li><li><b>Lay down</b> your phase when you have it, once per hand, all at once.</li><li>After laying down you can <b>hit</b>: add cards to any laid group, yours or others'.</li><li><b>Discard</b> one card to end your turn. Going out means playing your last card by hitting or discarding.</li></ul>
<h4>Wild and Skip</h4><p>A Wild stands for any number (or colour in a colour group), but a group needs at least one natural card. A Skip discarded makes you choose a player who loses their next turn. A Skip turned up at the start skips the first player.</p>
<h4>Scoring</h4><p>When someone goes out the others score the cards left in their hand: 1 to 9 = 5 points, 10 to 12 = 10, Skip = 15, Wild = 25. Only players who laid down their phase move on to the next phase; the others repeat it. The lowest total wins. Ties share the win.</p>
<h4>Controls</h4><p>Click or tap the stock or the discard pile to draw. Tap cards to select them, then <b>Lay down</b> (with nothing selected the game finds your phase for you). Drag a card to the discard pile to discard, onto a laid group to hit, or inside your hand to reorder. Double-tap a card to discard it. <kbd>D</kbd> stock <kbd>T</kbd> discard pile <kbd>L</kbd> lay down <kbd>S</kbd> sort <kbd>←</kbd><kbd>→</kbd> <kbd>Space</kbd> select <kbd>Enter</kbd> discard.</p>`;

  const p1CoverCard = (x, y, r, c, n, w) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-34" y="-48" width="68" height="96" rx="8" fill="${c}" stroke="#fff" stroke-width="3"/><circle cy="2" r="24" fill="#fff"/><text y="17" font-size="${n.length > 1 ? 36 : 44}" fill="${w || c}">${n}</text></g>`;

  Ameplay.register({
    id: 'phase-10',
    title: 'Phase 10',
    category: 'Board',
    tint: '#2f6fdb',
    better: 'low',
    blurb: 'The rummy race through 10 phases: sets, runs and colour groups, Wilds, Skips and hitting on laid phases. 2 to 6 players, vs the computer or online.',
    help: 'Click the stock or discard pile to draw · select cards, <kbd>L</kbd> lay down · drag to discard or hit · <kbd>Enter</kbd> discard',
    width: 1000,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="26" height="36" rx="4" transform="rotate(-10 21 32)"/><rect x="26" y="12" width="26" height="36" rx="4" transform="rotate(8 39 30)"/><path d="M33 22v16M29 26h6M42 22v14"/></svg>',
    css: baseCss('phase-10') + p1Css('phase-10') + `
.gm-phase-10 .p1-lg{display:flex;justify-content:center;gap:5px;margin:8px 0 6px;height:74px}
.gm-phase-10 .p1-lg i{display:grid;place-items:center;width:48px;height:64px;border-radius:8px;border:3px solid #fff;font:900 30px/1 'Trebuchet MS',var(--sans);font-style:normal;color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.35),0 6px 10px rgba(0,0,0,.4)}
.gm-phase-10 .p1-lg i.c0{background:${P10_COL[0]}}.gm-phase-10 .p1-lg i.c1{background:${P10_COL[1]}}.gm-phase-10 .p1-lg i.c2{background:${P10_COL[2]}}.gm-phase-10 .p1-lg i.c3{background:${P10_COL[3]}}
.gm-phase-10 .p1-lg i.w{background:conic-gradient(from 30deg,#ef5a4f,#f8cd45,#46bd75,#4a8df0,#b574e8,#ef5a4f);font-size:22px;text-shadow:0 1px 2px #000}
.gm-phase-10 .p1-name{margin:4px 0 4px;font:900 42px/1 Georgia,serif;font-style:italic;color:#fff;letter-spacing:-.5px;text-shadow:0 3px 0 rgba(0,0,0,.35)}
.gm-phase-10 .p1-name span{color:var(--gold)}
`,
    mount(root, api) {
      const S = {
        id: 'phase-10', title: 'Phase 10',
        logo: p1Logo(), tagline: '2 to 6 players · 10 phases · lowest score wins', soloSub: 'Choose your opponents',
        rules: p1Rules,
        defaults: { diff: 'Normal', opp: 2, last: 10, timer: 0 },
        options: [
          { k: 'opp', label: 'Opponents', solo: true, opts: [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']] },
          { k: 'diff', label: 'Computer', opts: [['Easy', 'Easy'], ['Normal', 'Normal'], ['Hard', 'Hard'], ['Hardest', 'Hardest']] },
          { k: 'last', label: 'Game length', sub: 'Phases to complete', opts: [[10, '10 phases'], [5, 'Short: 5']] },
          { k: 'timer', label: 'Turn timer', sub: 'Auto-discards when out of time', opts: [[0, 'Off'], [30, '30s'], [60, '60s'], [90, '90s']] }
        ],
        online: { sizes: [2, 3, 4, 5, 6], defaultSize: 4, min: 2, max: 6, bots: true },
        opponents: o => clamp(+o.opp || 2, 1, 5),
        cfg: o => ({ last: +o.last === 5 ? 5 : 10, timer: +o.timer || 0 }),
        create: p10Create, act: p10Act, view: p10View, fev: p10Fev, who: p10Who, bot: p10Bot, fallback: p10Fallback, tick: p10Tick, shift: p10Shift,
        score: (s, seat) => s.final ? Math.max(1, s.scores[seat]) : null,
        delay: s => s.phase === 'between' ? 250 : (s.pace || 700) + Math.random() * 500,
        ui: p1Ui
      };
      const C = Core(api, root, S);
      C.start();
      return { destroy() { C.destroy(); } };
    }
  });

  Ameplay.covers['phase-10'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="p1c" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#2b5d86"/><stop offset="1" stop-color="#0c2236"/></radialGradient><linearGradient id="p1w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef5a4f"/><stop offset=".35" stop-color="#f8cd45"/><stop offset=".65" stop-color="#46bd75"/><stop offset="1" stop-color="#4a8df0"/></linearGradient></defs><rect width="400" height="300" fill="url(#p1c)"/><text x="200" y="168" font-family="Georgia,serif" font-style="italic" font-weight="900" font-size="120" text-anchor="middle" fill="rgba(255,255,255,.06)">10</text><g font-family="Trebuchet MS,Arial,sans-serif" font-weight="900" text-anchor="middle">${p1CoverCard(76, 96, -9, '#d93a32', '7')}${p1CoverCard(120, 92, -3, '#2f6fdb', '7')}${p1CoverCard(164, 94, 4, '#2f9f58', '7')}${p1CoverCard(256, 96, -4, '#f2b81a', '4')}${p1CoverCard(300, 92, 2, '#d93a32', '5')}${p1CoverCard(344, 96, 8, '#2f6fdb', '6')}${p1CoverCard(60, 224, -8, '#2f6fdb', '12')}${p1CoverCard(112, 222, -2, '#f2b81a', '3')}${p1CoverCard(164, 224, 5, 'url(#p1w)', 'W', '#16171d')}<g transform="translate(236 224) rotate(-6)"><rect x="-34" y="-48" width="68" height="96" rx="8" fill="#16171d" stroke="#fff" stroke-width="3"/><circle cy="0" r="22" fill="none" stroke="#e8392f" stroke-width="7"/><path d="M-16 16L16 -16" stroke="#e8392f" stroke-width="7"/></g><g transform="translate(310 224) rotate(5)"><rect x="-34" y="-48" width="68" height="96" rx="8" fill="#1c2c63" stroke="#fff" stroke-width="3"/><text y="14" font-family="Georgia,serif" font-style="italic" font-size="42" fill="#f5c542">10</text></g></g></svg>`;

})();
