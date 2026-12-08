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

  const rkJ = id => id >= 104;
  const rkC = id => ((id % 52) / 13) | 0;
  const rkN = id => (id % 13) + 1;
  const rkVal = id => rkJ(id) ? 30 : rkN(id);
  const RK_INIT = 30;

  function rkRunOf(ids) {
    const L = ids.length;
    if (L < 3 || L > 13) return null;
    const nj = ids.filter(x => !rkJ(x));
    if (!nj.length) return null;
    const c = rkC(nj[0]);
    if (nj.some(x => rkC(x) !== c)) return null;
    let st = null, ok = true;
    for (let i = 0; i < L; i++) if (!rkJ(ids[i])) {
      const s = rkN(ids[i]) - i;
      if (st === null) st = s; else if (st !== s) { ok = false; break; }
    }
    if (ok && st >= 1 && st + L - 1 <= 13) return { order: ids.slice(), start: st };
    const by = {};
    for (const x of nj) { const n = rkN(x); if (by[n] !== undefined) return null; by[n] = x; }
    const ns = nj.map(rkN).sort((a, b) => a - b), lo = ns[0], hi = ns[ns.length - 1];
    const js = L - ns.length, gaps = hi - lo + 1 - ns.length;
    if (js < gaps) return null;
    const spare = js - gaps, up = Math.min(spare, 13 - hi), down = spare - up;
    if (down > lo - 1) return null;
    const start = lo - down, jk = ids.filter(rkJ), order = [];
    for (let n = start; n < start + L; n++) order.push(by[n] != null ? by[n] : jk.pop());
    return { order, start };
  }
  function rkGrpOf(ids) {
    const L = ids.length;
    if (L < 3 || L > 4) return null;
    const nj = ids.filter(x => !rkJ(x));
    if (!nj.length) return null;
    const n = rkN(nj[0]);
    if (nj.some(x => rkN(x) !== n)) return null;
    if (new Set(nj.map(rkC)).size !== nj.length) return null;
    return { order: ids.slice(), n };
  }
  function rkSet(ids) {
    const r = rkRunOf(ids), g = rkGrpOf(ids);
    let a = null;
    if (r) { let pts = 0; for (let i = 0; i < ids.length; i++) pts += r.start + i; a = { kind: 'run', order: r.order, pts, start: r.start }; }
    if (g) { const pts = g.n * ids.length; if (!a || pts > a.pts) a = { kind: 'group', order: g.order, pts }; }
    return a;
  }
  const rkTotal = rack => rack.reduce((a, x) => a + rkVal(x), 0);

  function rkCheck(s, p, sets) {
    if (!Array.isArray(sets) || sets.length > 60) return { err: 'Invalid move' };
    const seen = new Set();
    for (const st of sets) {
      if (!Array.isArray(st) || st.length > 13) return { err: 'Invalid move' };
      for (const id of st) {
        if (!Number.isInteger(id) || id < 0 || id > 105 || seen.has(id)) return { err: 'Invalid move' };
        seen.add(id);
      }
    }
    const old = new Set();
    s.table.forEach(st => st.forEach(id => old.add(id)));
    for (const id of old) if (!seen.has(id)) return { err: 'Tiles from the table cannot go back to your rack' };
    const rack = new Set(s.racks[p]), played = [];
    for (const id of seen) if (!old.has(id)) { if (!rack.has(id)) return { err: 'Invalid move' }; played.push(id); }
    if (!played.length) return { err: 'Play at least one tile from your rack' };
    const out = [], bad = [];
    sets.forEach((st, i) => {
      const r = rkSet(st);
      if (r) out.push(r); else { out.push(null); bad.push(i); }
    });
    if (bad.length) return { err: 'Some sets are not valid', bad };
    let meldPts = 0;
    if (!s.melded[p]) {
      const left = out.map((r, i) => ({ k: sets[i].slice().sort((a, b) => a - b).join(','), r }));
      for (const os of s.table) {
        const k = os.slice().sort((a, b) => a - b).join(',');
        const j = left.findIndex(x => x.k === k);
        if (j < 0) return { err: 'Before your first meld you cannot touch the table' };
        left.splice(j, 1);
      }
      meldPts = left.reduce((a, x) => a + x.r.pts, 0);
      if (meldPts < RK_INIT) return { err: 'Your first meld must total at least ' + RK_INIT + ' points (you have ' + meldPts + ')', meld: meldPts };
    }
    return { ok: true, sets: out.map(r => r.order), played, meldPts };
  }

  function rkSolve(avail, rackC, jAvail, jRack, need30, cap, ms, hard) {
    const rem = Int8Array.from(avail), NEG = -1e9, memo = new Map(), t0 = performance.now(), JP = hard ? 40 : 0;
    let jr = jAvail, nodes = 0, bust = false;
    const keyOf = (t, s) => { let k = t + ',' + jr + ',' + s + ','; for (let i = t; i < 52; i++) k += rem[i]; return k; };
    function go(t, sum) {
      if (bust) return NEG;
      while (t < 52 && rem[t] === 0) t++;
      if (t === 52) return Math.max(0, jr - jRack) === 0 && (!need30 || sum >= RK_INIT) ? 0 : NEG;
      const k = keyOf(t, need30 ? Math.min(sum, RK_INIT) : 0), m = memo.get(k);
      if (m) return m.v;
      if (++nodes > cap || ((nodes & 127) === 0 && performance.now() - t0 > ms)) { bust = true; return NEG; }
      const c = (t / 13) | 0, n = t % 13 + 1;
      let best = NEG, bm = null;
      const take = (shape, gain, val) => {
        const v = gain + go(t, sum + val);
        if (v > best) { best = v; bm = { s: shape.slice(), val }; }
      };
      const oth = [];
      for (let c2 = c + 1; c2 < 4; c2++) if (rem[c2 * 13 + n - 1] > 0) oth.push(c2 * 13 + n - 1);
      rem[t]--;
      const subs = (i, pick) => {
        if (i === oth.length) {
          const sz = 1 + pick.length;
          for (let j = 0; j <= 2 && j <= jr; j++) {
            const L = sz + j;
            if (L < 3 || L > 4) continue;
            for (const y of pick) rem[y]--;
            jr -= j;
            const shape = [t, ...pick];
            for (let q = 0; q < j; q++) shape.push(-1);
            take(shape, L * 100 - j * JP, n * L);
            jr += j;
            for (const y of pick) rem[y]++;
          }
          return;
        }
        pick.push(oth[i]); subs(i + 1, pick); pick.pop(); subs(i + 1, pick);
      };
      subs(0, []);
      rem[t]++;
      for (let lead = 0; lead <= 2 && lead <= jr && n - lead >= 1; lead++) {
        rem[t]--; jr -= lead;
        const shape = [];
        for (let q = 0; q < lead; q++) shape.push(-1);
        shape.push(t);
        const ext = (x, ju) => {
          if (bust) return;
          const len = shape.length;
          if (len >= 3) {
            let val = 0; const st = n - lead;
            for (let q = 0; q < len; q++) val += st + q;
            take(shape, len * 100 - ju * JP, val);
          }
          if (x > 13) return;
          const y = c * 13 + x - 1;
          if (rem[y] > 0) { rem[y]--; shape.push(y); ext(x + 1, ju); shape.pop(); rem[y]++; }
          if (jr > 0) { jr--; shape.push(-1); ext(x + 1, ju + 1); shape.pop(); jr++; }
        };
        ext(n + 1, lead);
        jr += lead; rem[t]++;
      }
      if (rem[t] <= rackC[t]) {
        const keep = rem[t]; rem[t] = 0;
        const v = go(t + 1, sum);
        rem[t] = keep;
        if (v > best) { best = v; bm = null; }
      }
      if (!bust) memo.set(k, { v: best, m: bm });
      return best;
    }
    const v = go(0, 0);
    if (bust || v <= NEG / 2) return null;
    rem.set(avail); jr = jAvail;
    const out = [];
    let t = 0, sum = 0;
    for (let guard = 0; guard < 200; guard++) {
      while (t < 52 && rem[t] === 0) t++;
      if (t === 52) break;
      const m = memo.get(keyOf(t, need30 ? Math.min(sum, RK_INIT) : 0));
      if (!m || m.v <= NEG / 2) return null;
      if (!m.m) { rem[t] = 0; continue; }
      out.push(m.m.s); sum += m.m.val;
      for (const y of m.m.s) { if (y < 0) jr--; else rem[y]--; }
    }
    return out;
  }

  function rkPlan(s, p, lvl) {
    const rack = s.racks[p], table = s.table, melded = s.melded[p];
    const top = lvl === 'Hardest', hard = top || lvl === 'Hard', cap = top ? 400000 : hard ? 90000 : 12000, ms = top ? 140 : hard ? 110 : 40;
    const queues = tbl => {
      const q = Array.from({ length: 52 }, () => []), jq = [], avail = new Int8Array(52), rc = new Int8Array(52);
      let jA = 0, jR = 0;
      for (const st of tbl) for (const id of st) { if (rkJ(id)) { jq.push(id); jA++; } else { q[id % 52].push(id); avail[id % 52]++; } }
      for (const id of rack) { if (rkJ(id)) { jq.push(id); jA++; jR++; } else { q[id % 52].push(id); avail[id % 52]++; rc[id % 52]++; } }
      return { q, jq, avail, rc, jA, jR };
    };
    const pickSets = budget => {
      const sc = table.map((st, i) => {
        const r0 = rkSet(st), nj = st.filter(x => !rkJ(x));
        let v = 0;
        for (const r of rack) {
          if (rkJ(r)) { v += .6; continue; }
          const rc = rkC(r), rn = rkN(r);
          if (r0 && r0.kind === 'run') {
            const a = r0.start, e = a + st.length - 1;
            if (rc === rkC(nj[0])) v += rn >= a - 1 && rn <= e + 1 ? 3 : rn >= a - 3 && rn <= e + 3 ? 1 : 0;
            if (st.some(x => !rkJ(x) && rkN(x) === rn)) v += 1.5;
          } else if (nj.length && rkN(nj[0]) === rn) v += 3;
        }
        return { i, v, n: st.length };
      }).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
      const sel = []; let tn = 0;
      for (const x of sc) { if (tn + x.n > budget) continue; sel.push(x.i); tn += x.n; }
      return sel;
    };
    const build = (shapes, Q) => shapes.map(sh => sh.map(y => y < 0 ? Q.jq.shift() : Q.q[y].shift()));
    const easy = () => {
      const rk = rack.slice(), tb = table.map(x => x.slice());
      let moved = 0;
      if (melded) {
        let again = true;
        while (again) {
          again = false;
          for (let k = 0; k < rk.length && !again; k++) {
            const id = rk[k];
            if (rkJ(id) && Math.random() < .85) continue;
            for (let i = 0; i < tb.length && !again; i++) {
              for (const cand of [tb[i].concat(id), [id].concat(tb[i])]) {
                const r = rkSet(cand);
                if (r) { tb[i] = r.order; rk.splice(k, 1); moved++; again = true; break; }
              }
            }
          }
        }
      }
      const avail = new Int8Array(52), rc = new Int8Array(52), q = Array.from({ length: 52 }, () => []), jq = [];
      for (const id of rk) { if (rkJ(id)) jq.push(id); else { q[id % 52].push(id); avail[id % 52]++; rc[id % 52]++; } }
      const sh = rkSolve(avail, rc, jq.length, jq.length, !melded, 8000, 30, false);
      let add = [];
      if (sh && sh.length) add = sh.map(x => x.map(y => y < 0 ? jq.shift() : q[y].shift()));
      if (!moved && !add.length) return null;
      return tb.concat(add);
    };
    if (lvl === 'Easy') return easy();
    if (!melded) {
      const Q = queues([]);
      const sh = rkSolve(Q.avail, Q.rc, Q.jA, Q.jR, true, cap, ms, hard);
      if (!sh || !sh.length) return easy();
      return table.map(x => x.slice()).concat(build(sh, Q));
    }
    let budget = hard ? 46 : 28;
    for (let tr = 0; tr < 2; tr++) {
      const all = table.map((_, i) => i), tiles = table.reduce((a, x) => a + x.length, 0);
      const sel = tiles > budget ? pickSets(budget) : all;
      const chosen = sel.map(i => table[i]), frozen = table.filter((_, i) => !sel.includes(i));
      const Q = queues(chosen);
      const sh = rkSolve(Q.avail, Q.rc, Q.jA, Q.jR, false, cap, ms, hard);
      if (sh) {
        const sets = build(sh, Q), tot = sets.reduce((a, x) => a + x.length, 0), tt = chosen.reduce((a, x) => a + x.length, 0);
        if (tot <= tt) return null;
        return frozen.concat(sets);
      }
      budget = Math.floor(budget / 2);
    }
    return easy();
  }

  function rkDeal(s, ev) {
    const R = s.R;
    const pool = shuffle(Array.from({ length: 106 }, (_, i) => i), R);
    s.racks = Array.from({ length: s.n }, () => pool.splice(0, 14));
    s.pool = pool; s.table = []; s.melded = Array(s.n).fill(false); s.passes = 0; s.tn = 0; s.res = null; s.phase = 'play'; s.ready = Array(s.n).fill(false);
    s.round++;
    let first;
    if (s.round === 1) {
      const dr = Array.from({ length: s.n }, () => pool[Math.floor(R() * pool.length)]);
      const sc = dr.map(x => rkJ(x) ? 14 : rkN(x)), mx = Math.max(...sc), top = sc.map((v, i) => v === mx ? i : -1).filter(i => i >= 0);
      first = top[Math.floor(R() * top.length)];
      ev.push({ k: 'first', tiles: dr, w: first });
    } else first = (s.starter + 1) % s.n;
    s.starter = first; s.turn = first;
    s.deadline = s.cfg.timer ? Date.now() + s.cfg.timer * 1000 : 0;
    ev.push({ k: 'deal', round: s.round });
  }
  function rkCreate(cfg, n, R) {
    const s = { cfg: { rounds: cfg.rounds || 1, timer: cfg.timer || 0, penalty: !!cfg.penalty }, n, R, round: 0, scores: Array(n).fill(0), wins: Array(n).fill(0), final: null, starter: 0, ready: [] };
    const ev = [];
    rkDeal(s, ev);
    s.ev0 = ev;
    return s;
  }
  function rkEnd(s, ev, w, blocked) {
    const tot = s.racks.map(rkTotal), pts = Array(s.n).fill(0);
    for (let i = 0; i < s.n; i++) if (i !== w) { pts[i] = -tot[i]; pts[w] += tot[i]; }
    for (let i = 0; i < s.n; i++) s.scores[i] += pts[i];
    s.wins[w]++;
    s.res = { w, blocked, tot, pts, racks: s.racks.map(r => r.slice()), scores: s.scores.slice(), round: s.round };
    s.phase = 'between'; s.ready = Array(s.n).fill(false); s.deadline = 0;
    ev.push({ k: 'result', w, blocked });
    if (s.round >= s.cfg.rounds) {
      const mx = Math.max(...s.scores), ws = s.scores.map((v, i) => v === mx ? i : -1).filter(i => i >= 0);
      s.final = { w: ws, scores: s.scores.slice(), wins: s.wins.slice() };
      s.res.over = true; s.phase = 'over';
    }
  }
  function rkNext(s, ev) {
    s.turn = (s.turn + 1) % s.n; s.tn++;
    s.deadline = s.cfg.timer ? Date.now() + s.cfg.timer * 1000 : 0;
    ev.push({ k: 'turn', p: s.turn });
  }
  function rkDraw(s, p, ev, n, pen) {
    const ids = [];
    for (let i = 0; i < n && s.pool.length; i++) { const id = s.pool.pop(); s.racks[p].push(id); ids.push(id); }
    ev.push({ k: pen ? 'pen' : 'draw', p, ids });
    if (!ids.length) { s.passes++; ev.push({ k: 'pass', p }); } else s.passes = 0;
    if (!s.pool.length && s.passes >= s.n) {
      const tot = s.racks.map(rkTotal), mn = Math.min(...tot);
      let w = -1;
      for (let i = 0; i < s.n; i++) if (tot[i] === mn && (w < 0 || s.racks[i].length < s.racks[w].length)) w = i;
      rkEnd(s, ev, w, true);
      return;
    }
    rkNext(s, ev);
  }
  function rkAct(s, p, a) {
    const ev = [];
    if (!a || typeof a.t !== 'string') return null;
    if (s.phase === 'between') {
      if (a.t !== 'ready' || s.ready[p]) return null;
      s.ready[p] = true;
      if (s.ready.every(Boolean)) rkDeal(s, ev);
      return { ev };
    }
    if (s.phase !== 'play' || s.turn !== p) return null;
    if (a.t === 'draw') { rkDraw(s, p, ev, 1, false); return { ev }; }
    if (a.t === 'pen') { if (!s.cfg.penalty) return null; rkDraw(s, p, ev, 3, true); return { ev }; }
    if (a.t === 'play') {
      const r = rkCheck(s, p, a.sets);
      if (!r.ok) { ev.push({ k: 'bad', p, err: r.err, bad: r.bad || [] }); return { ev, bad: true }; }
      const rk = s.racks[p], pl = new Set(r.played);
      s.racks[p] = rk.filter(x => !pl.has(x));
      s.table = r.sets; s.melded[p] = true; s.passes = 0;
      ev.push({ k: 'play', p, ids: r.played });
      if (!s.racks[p].length) { rkEnd(s, ev, p, false); return { ev }; }
      rkNext(s, ev);
      return { ev };
    }
    return null;
  }
  function rkTick(s, now) {
    if (s.phase !== 'play' || !s.deadline || now < s.deadline + 1200) return null;
    const ev = [{ k: 'timeout', p: s.turn }];
    rkDraw(s, s.turn, ev, 1, false);
    return { ev };
  }
  function rkView(s, p) {
    const rev = s.phase === 'between' || s.phase === 'over';
    const v = {
      seat: p, phase: s.phase, turn: s.turn, tn: s.tn, n: s.n, pool: s.pool.length, table: s.table.map(x => x.slice()), rack: s.racks[p].slice(),
      counts: s.racks.map(r => r.length), melded: s.melded.slice(), scores: s.scores.slice(), wins: s.wins.slice(), round: s.round, rounds: s.cfg.rounds,
      timer: s.cfg.timer, tl: s.deadline ? Math.max(0, s.deadline - Date.now()) : 0, penalty: s.cfg.penalty, ready: s.ready.slice(), final: s.final, starter: s.starter
    };
    if (rev && s.res) v.res = s.res;
    return v;
  }
  function rkFev(evs, p) {
    return evs.map(e => (e.k === 'draw' || e.k === 'pen') && e.p !== p ? Object.assign({}, e, { ids: e.ids.map(() => -1) }) : e);
  }
  function rkBot(s, p, lvl) {
    if (s.phase === 'between') return { t: 'ready' };
    if (s.phase !== 'play') return null;
    let sets = null;
    try { sets = rkPlan(s, p, lvl); } catch (e) { console.error(e); }
    if (sets && lvl === 'Easy' && Math.random() < .12) sets = null;
    if (sets) return { t: 'play', sets };
    return { t: 'draw' };
  }
  const rkWho = s => s.phase === 'between' ? s.ready.map((r, i) => r ? -1 : i).filter(i => i >= 0) : s.phase === 'over' ? [] : [s.turn];
  const rkShift = (s, dt) => { if (s.deadline) s.deadline += dt; };

  const RK_COL = ['#23252c', '#1c5fd4', '#d8291f', '#ec8a00'];
  const RK_JOKER = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80"><circle cx="30" cy="38" r="21" fill="none" stroke="#d8291f" stroke-width="5"/><circle cx="22" cy="31" r="3.6" fill="#1d1e24"/><circle cx="38" cy="31" r="3.6" fill="#1d1e24"/><path d="M17.5 43c3 11 22 11 25 0" fill="none" stroke="#1d1e24" stroke-width="4.4" stroke-linecap="round"/><path d="M30 6l3 6 6-3-1 7M30 6l-3 6-6-3 1 7" fill="none" stroke="#ec8a00" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>')}")`;

  const rkCss = id => {
    const p = '.gm-' + id;
    return `
${p}{--f1:#2b5473;--f2:#10263a}
${p} .rk-tbl{position:absolute;border-radius:16px;background:linear-gradient(rgba(0,0,0,.2),rgba(0,0,0,.28));box-shadow:inset 0 0 0 2px rgba(255,255,255,.08),inset 0 8px 24px rgba(0,0,0,.3);overflow:hidden}
${p} .rk-tbl::after{content:"RUMMIKUB";position:absolute;inset:0;display:grid;place-items:center;font:900 calc(var(--tw,40px)*1.5)/1 Georgia,serif;font-style:italic;letter-spacing:.06em;color:rgba(255,255,255,.035);pointer-events:none}
${p} .rk-tbl.empty::before{content:attr(data-hint);position:absolute;left:0;right:0;top:42%;text-align:center;font:800 14px var(--sans);color:rgba(255,255,255,.4);padding:0 18px}
${p} .rk-rack{position:absolute;border-radius:16px;background:linear-gradient(#efe7d0,#d6ccae 60%,#c4b88f);box-shadow:inset 0 3px 5px rgba(255,255,255,.65),inset 0 -7px 10px rgba(90,70,30,.35),0 10px 22px rgba(0,0,0,.42),0 0 0 2px rgba(80,60,20,.35)}
${p} .rk-slot{position:absolute;border-radius:calc(var(--tw)*.14);background:rgba(110,86,40,.16);box-shadow:inset 0 2px 3px rgba(70,50,10,.4),inset 0 -1px 0 rgba(255,255,255,.4)}
${p} .rk-lay{position:absolute;left:0;top:0;width:0;height:0;touch-action:none}
${p} .rk-t{position:absolute;left:0;top:0;width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.15);background:linear-gradient(160deg,#fffdf3 0%,#f6eed4 50%,#e9dcb6 100%);box-shadow:0 calc(var(--tw)*.07) 0 #b4a06c,0 calc(var(--tw)*.11) calc(var(--tw)*.16) rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.65),inset 0 -3px 4px rgba(150,120,60,.28);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:'Arial Rounded MT Bold','Trebuchet MS',var(--sans);font-weight:900;font-size:calc(var(--tw)*.66);line-height:1;user-select:none;-webkit-user-select:none;cursor:grab;transform-origin:0 0;transition:transform .24s cubic-bezier(.2,.8,.25,1),opacity .2s,box-shadow .15s;will-change:transform;touch-action:none;z-index:3}
${p} .rk-t b{font-weight:900;letter-spacing:-.05em;margin-top:-.06em}
${p} .rk-t i{display:block;width:.24em;height:.24em;border:calc(var(--tw)*.055) solid currentColor;border-radius:50%;margin-top:.06em;box-sizing:border-box}
${p} .rk-t.c0{color:${RK_COL[0]}}${p} .rk-t.c1{color:${RK_COL[1]}}${p} .rk-t.c2{color:${RK_COL[2]}}${p} .rk-t.c3{color:${RK_COL[3]}}
${p} .rk-t.jk{background:linear-gradient(160deg,#fffdf3 0%,#f6eed4 50%,#e9dcb6 100%)}
${p} .rk-t.jk::before{content:"";position:absolute;inset:8% 6% 6%;background:${RK_JOKER} center/contain no-repeat}
${p} .rk-t.jk b,${p} .rk-t.jk i{display:none}
${p} .rk-t.in{z-index:2}
${p} .rk-t.drag{transition:none;z-index:60;cursor:grabbing;box-shadow:0 calc(var(--tw)*.07) 0 #b4a06c,0 calc(var(--tw)*.28) calc(var(--tw)*.4) rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.65)}
${p} .rk-t.sel{box-shadow:0 calc(var(--tw)*.07) 0 #b4a06c,0 0 0 3px #f2c34b,0 0 18px 4px rgba(242,195,75,.6)}
${p} .rk-t.nw::after{content:"";position:absolute;left:20%;right:20%;bottom:calc(var(--tw)*.07);height:max(3px,calc(var(--tw)*.07));border-radius:3px;background:#f2a900}
${p} .rk-t.lp{animation:rk-lp 1.8s ease-out 1}
@keyframes rk-lp{0%,40%{filter:drop-shadow(0 0 8px #ffe27a) brightness(1.1)}100%{filter:none}}
${p} .rk-t.shk{animation:rk-shk .4s}
@keyframes rk-shk{20%{margin-left:-5px}40%{margin-left:5px}60%{margin-left:-3px}80%{margin-left:3px}}
${p} .rk-trays{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
${p} .rk-set{position:absolute;border-radius:calc(var(--tw)*.2);background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14);transition:left .22s cubic-bezier(.2,.8,.25,1),top .22s cubic-bezier(.2,.8,.25,1),width .22s cubic-bezier(.2,.8,.25,1),height .22s,background .2s,box-shadow .2s;pointer-events:none}
${p} .rk-set.ok{background:rgba(120,230,150,.1);box-shadow:inset 0 0 0 1.5px rgba(130,235,160,.3)}
${p} .rk-set.part{background:rgba(255,200,90,.1);box-shadow:inset 0 0 0 1.5px rgba(255,205,110,.38)}
${p} .rk-set.bad{background:rgba(255,80,60,.16);box-shadow:inset 0 0 0 2px rgba(255,105,85,.7)}
${p} .rk-set.gap{background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);border-radius:calc(var(--tw)*.2)}
${p} .rk-set.lock{background:rgba(255,255,255,.035)}
${p} .rk-set .gr{position:absolute;left:3px;top:50%;width:6px;height:36%;transform:translateY(-50%);border-radius:3px;background:repeating-linear-gradient(rgba(255,255,255,.35) 0 2px,transparent 2px 5px);opacity:.8}
${p} .rk-grip{position:absolute;z-index:4;cursor:grab;touch-action:none;display:none}
${p} .rk-top{position:absolute;display:flex;gap:6px;justify-content:center;align-items:stretch;z-index:5;pointer-events:none}
${p} .rk-pl{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 5px;border-radius:14px;background:rgba(0,0,0,.34);border:2px solid rgba(255,255,255,.14);min-width:0;transition:border-color .2s,background .2s,box-shadow .2s;position:relative;overflow:hidden}
${p} .rk-pl.turn{border-color:var(--gold);background:rgba(40,34,10,.5);box-shadow:0 0 14px rgba(242,195,75,.35)}
${p} .rk-pl .gx-av{width:30px;height:30px;font-size:14px}
${p} .rk-pn{display:flex;flex-direction:column;min-width:0;line-height:1.15}
${p} .rk-pn b{font:800 12px var(--sans);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:92px}
${p} .rk-pn small{font:800 11px var(--sans);color:rgba(255,255,255,.66);white-space:nowrap}
${p} .rk-pn small u{text-decoration:none;color:var(--gold)}
${p} .rk-pl.me .rk-pn b::after{content:" (you)";color:rgba(255,255,255,.5);font-weight:700}
${p} .rk-tm{position:absolute;left:0;bottom:0;height:3px;background:var(--gold);width:0;transition:width .25s linear}
${p} .rk-tm.lo{background:#ff6a4a}
${p} .rk-pool{position:absolute;z-index:5;display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:12px;background:rgba(0,0,0,.34);font:800 12px var(--sans);pointer-events:none;color:rgba(255,255,255,.9)}
${p} .rk-pool i{display:block;width:16px;height:21px;border-radius:3px;background:linear-gradient(160deg,#fffdf3,#e9dcb6);box-shadow:2px 2px 0 #b4a06c,4px 4px 0 #8f7f52}
${p} .rk-info{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:absolute;z-index:5;pointer-events:none;text-align:center;font:800 13px var(--sans);color:rgba(255,255,255,.86);text-shadow:0 1px 3px rgba(0,0,0,.7)}
${p} .rk-info.warn{color:#ffd04a}
${p} .rk-bar{position:absolute;z-index:6;display:flex;align-items:center;gap:6px}
${p} .rk-bar .sp{flex:1}
${p} .rk-b{min-height:36px;padding:0 12px;border-radius:12px;border:2px solid rgba(255,255,255,.26);background:rgba(0,0,0,.34);color:#fff;font:800 13px var(--sans);display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
${p} .rk-b:hover:not(:disabled){background:rgba(255,255,255,.16)}
${p} .rk-b:disabled{opacity:.38;cursor:default}
${p} .rk-b svg{width:16px;height:16px}
${p} .rk-b.go{background:linear-gradient(#45c463,#1f8a3a);border-color:rgba(255,255,255,.7);box-shadow:inset 0 -3px 0 rgba(0,0,0,.2);font-size:14px;padding:0 16px}
${p} .rk-b.dr{background:linear-gradient(#ffd84a,#e6a800);color:#2a1e00;border-color:#fff;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18);font-size:14px;padding:0 16px}
${p} .rk-b.go:disabled{background:linear-gradient(#59705f,#3d5143);box-shadow:none}
${p} .rk-b.on{background:var(--gold);color:#1b1b1f}
${p} .rk-meld{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:10px;background:rgba(0,0,0,.34);font:800 12px var(--sans)}
${p} .rk-meld u{text-decoration:none;color:#ff9f8a}
${p} .rk-meld.ok u{color:#7be08e}
${p} .rk-fx{position:absolute;left:0;top:0;pointer-events:none;z-index:50}
${p} .rk-fl{position:absolute;left:0;top:0;border-radius:4px;background:linear-gradient(160deg,#fffdf3,#e9dcb6);box-shadow:0 3px 0 #b4a06c,0 6px 10px rgba(0,0,0,.4);transition:transform .55s cubic-bezier(.3,.7,.3,1),opacity .55s}
${p} .rk-mt{display:inline-grid;place-items:center;min-width:20px;height:25px;margin:1px;padding:0 1px;border-radius:4px;background:linear-gradient(160deg,#fffdf3,#e9dcb6);box-shadow:0 2px 0 #b4a06c;font:900 13px var(--sans)}
${p} .rk-mt.c0{color:${RK_COL[0]}}${p} .rk-mt.c1{color:${RK_COL[1]}}${p} .rk-mt.c2{color:${RK_COL[2]}}${p} .rk-mt.c3{color:${RK_COL[3]}}
${p} .rk-mt.jk{background:#fff3c9 ${RK_JOKER} center/70% no-repeat;color:transparent}
${p} .rk-res td:nth-child(2){text-align:left;max-width:190px;line-height:1.2}
${p}.port .rk-b{padding:0 9px;min-height:34px;font-size:12px}
${p}.port .rk-bar{gap:4px}${p}.port .rk-meld{padding:4px 6px}${p}.port .rk-b[data-b=run],${p}.port .rk-b[data-b=grp]{padding:0 7px}
${p}.port .rk-pl{padding:3px 7px 3px 4px;gap:5px}
${p}.port .rk-pl .gx-av{width:26px;height:26px;font-size:12px}
${p}.port .rk-pn b{max-width:56px;font-size:11px}
${p}.port .rk-pn small{font-size:10px}
@media (prefers-reduced-motion:reduce){${p} .rk-t,${p} .rk-set{transition:none!important}}
`;
  };

  function rkUi(C) {
    const { api, stage, snd } = C;
    stage.innerHTML = '<div class="rk-tbl"></div><div class="rk-rack"></div><div class="rk-trays"></div><div class="rk-lay"></div><div class="rk-top"></div><div class="rk-pool"><i></i><span></span></div><div class="rk-info"></div><div class="rk-bar"></div><div class="rk-fx"></div>';
    const $ = s => stage.querySelector(s);
    const eTbl = $('.rk-tbl'), eRack = $('.rk-rack'), eTrays = $('.rk-trays'), eLay = $('.rk-lay'), eTop = $('.rk-top'), ePool = $('.rk-pool'), eInfo = $('.rk-info'), eBar = $('.rk-bar'), eFx = $('.rk-fx');
    const now = () => performance.now();
    let L = { W: 880, H: 550, port: false, tw: 0 };
    let V = null, D = { sets: [], locked: false }, snap = null, hist = [], slots = [], els = new Map(), drag = null, selId = -1, sortMode = '';
    let hints = new Map(), lastPlayed = new Set(), busyUntil = 0, deadAt = 0, lastTick = 0, lastSec = -1, resT = 0, finalShown = false, lockT = 0, scrollY = 0, tapT = 0, tapId = -1, lastSig = '';
    const mine = () => !!V && V.phase === 'play' && V.turn === V.seat && !D.locked;
    const clone = a => a.map(x => x.slice());
    const cls = id => (rkJ(id) ? 'jk' : 'c' + rkC(id));
    const tileHtml = id => (rkJ(id) ? '' : `<b>${rkN(id)}</b><i></i>`);

    function geom() {
      const { W, H, port } = L;
      const m = Math.max(8, Math.round(W * .016)), pad = 8, n = V ? V.rack.length : 14;
      const avail = W - 2 * m - 2 * pad;
      let tw, gap, cols;
      if (port) { cols = clamp(Math.round(avail / 33), 9, 12); gap = 2; tw = Math.floor((avail + gap) / cols) - gap; }
      else { tw = clamp(Math.floor(Math.min(W * .052, H * .11)), 26, 68); gap = Math.max(2, Math.round(tw * .07)); cols = Math.floor((avail + gap) / (tw + gap)); }
      const th = Math.round(tw * 1.34);
      const rows = Math.max(port ? 3 : 2, Math.ceil((n + 2) / cols));
      const rh = rows * (th + gap) - gap + 2 * pad, rack = { x: m, y: H - m - rh, w: W - 2 * m, h: rh };
      const inner = cols * (tw + gap) - gap, sx = rack.x + (rack.w - inner) / 2;
      const barH = port ? 40 : 44, barY = rack.y - barH - 5, topH = port ? 100 : 80;
      L = Object.assign(L, { m, pad, tw, th, gap, cols, rows, rack, sx, barH, barY, tbl: { x: m, y: topH, w: W - 2 * m, h: Math.max(60, barY - 6 - topH) } });
      const need = rows * cols;
      if (slots.length < need) while (slots.length < need) slots.push(null);
      else if (slots.length > need) { const extra = slots.slice(need).filter(x => x != null); slots.length = need; extra.forEach(id => { const i = slots.indexOf(null); if (i >= 0) slots[i] = id; }); }
    }
    const slotPos = i => ({ x: L.sx + (i % L.cols) * (L.tw + L.gap), y: L.rack.y + L.pad + Math.floor(i / L.cols) * (L.th + L.gap) });

    function flow(sets, gap, k) {
      const T = L.tbl, tw = L.tw * k, th = L.th * k, st = tw + Math.max(1, tw * .04), hw = 9, tp = Math.max(3, tw * .12), sg = Math.max(8, tw * .38);
      const items = [];
      sets.forEach((s, i) => { if (s.length || (gap && gap.set === i)) items.push({ i, ids: s.slice() }); });
      if (gap) {
        if (gap.k === 'set') { const it = items.find(x => x.i === gap.set); if (it) it.ids.splice(gap.at, 0, null); else items.push({ i: gap.set, ids: [null] }); }
        else { const pos = items.findIndex(x => x.i >= gap.at); items.splice(pos < 0 ? items.length : pos, 0, { i: -1, ids: [null], g: 1 }); }
      }
      const x0 = T.x + 8, trays = [];
      let x = x0, y = T.y + 8 - scrollY, row = 0, bottom = y;
      const hh = th + 2 * tp, rowH = hh + 9;
      for (const it of items) {
        const w = hw + tp + it.ids.length * st - (st - tw) + tp;
        if (x + w > T.x + T.w - 8 && x > x0 + 1) { x = x0; y += rowH; row++; }
        const tr = { i: it.i, g: it.g, x, y, w, h: hh, row, tiles: [] };
        it.ids.forEach((id, j) => { if (id != null) tr.tiles.push({ id, x: x + hw + tp + j * st, y: y + tp }); });
        trays.push(tr);
        x += w + sg; bottom = Math.max(bottom, y + hh);
      }
      return { k, tw, th, st, sg, trays, rowH, content: bottom + scrollY - T.y + 8 };
    }
    function tableLayout(sets, gap) {
      const T = L.tbl;
      let r = null;
      for (let k = 1.12; k >= .52; k -= .04) { r = flow(sets, gap, k); if (r.content <= T.h) return r; }
      return r;
    }
    const canTouchSet = i => !!V && (V.melded[V.seat] || (D.sets[i] || []).every(id => !snapIds().has(id)));
    let snapSet = null;
    const snapIds = () => { if (!snapSet) { snapSet = new Set(); (snap ? snap.sets : []).forEach(s => s.forEach(x => snapSet.add(x))); } return snapSet; };
    const placedIds = () => { const o = []; D.sets.forEach(s => s.forEach(id => { if (!snapIds().has(id)) o.push(id); })); return o; };
    const canRack = id => !snapIds().has(id);

    function tileEl(id) {
      let e = els.get(id);
      if (!e) {
        e = el('div', 'rk-t ' + cls(id), tileHtml(id)); e.dataset.id = id; e._fresh = true;
        eLay.append(e); els.set(id, e);
      }
      return e;
    }
    const chipRect = s => {
      const c = eTop.querySelector(`[data-s="${s}"]`) || ePool, r = c.getBoundingClientRect(), b = stage.getBoundingClientRect();
      return { x: r.left - b.left + r.width / 2 - L.tw / 2, y: r.top - b.top + r.height / 2 - L.th / 2 };
    };
    const poolRect = () => { const r = ePool.getBoundingClientRect(), b = stage.getBoundingClientRect(); return { x: r.left - b.left + 8 - L.tw / 2, y: r.top - b.top + r.height / 2 - L.th / 2 }; };

    function setInfo(s) {
      if (s.length < 3) return s.length ? 'part' : '';
      return rkSet(s) ? 'ok' : 'bad';
    }

    function render() {
      if (!V || !L.tw) return;
      const dr = drag && drag.started ? drag : null;
      const tl = tableLayout(D.sets, dr ? dr.gap : null);
      L.tl = tl;
      const myTurn = mine();
      const pos = new Map();
      slots.forEach((id, i) => { if (id != null && !(dr && dr.ids.includes(id))) { const q = slotPos(i); pos.set(id, { x: q.x, y: q.y, s: 1, z: 2 }); } });
      tl.trays.forEach(t => t.tiles.forEach(tt => pos.set(tt.id, { x: tt.x, y: tt.y, s: tl.k, z: 3 })));
      if (dr) dr.ids.forEach((id, j) => pos.set(id, { x: dr.gx - dr.ox + dr.offs[j].x, y: dr.gy - dr.oy - dr.lift + dr.offs[j].y, s: dr.sc, z: 60, drag: 1 }));
      const placed = new Set(placedIds());
      const sig = L.tw + ',' + L.W;
      pos.forEach((q, id) => {
        const e = tileEl(id), tr = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) scale(${q.s.toFixed(3)})`;
        if (e._fresh) {
          e._fresh = false;
          const h = hints.get(id);
          if (h && !reduced()) {
            e.style.transition = 'none'; e.style.opacity = '0';
            e.style.transform = `translate(${h.x.toFixed(1)}px,${h.y.toFixed(1)}px) scale(${(h.s || .5)})`;
            void e.offsetWidth;
            e.style.transition = ''; e.style.transitionDelay = (h.d || 0) + 'ms'; e.style.opacity = '';
            const d = h.d || 0; setTimeout(() => { e.style.transitionDelay = ''; }, d + 500);
          } else { e.style.transition = 'none'; e.style.transform = tr; void e.offsetWidth; e.style.transition = ''; }
        }
        if (e._tr !== tr) { e.style.transform = tr; e._tr = tr; }
        if (e._z !== q.z) { e.style.zIndex = q.z; e._z = q.z; }
        const on = (c, v) => { if (e['_' + c] !== v) { e.classList.toggle(c, v); e['_' + c] = v; } };
        on('drag', !!q.drag); on('sel', selId === id); on('nw', placed.has(id)); on('lp', lastPlayed.has(id));
      });
      els.forEach((e, id) => { if (!pos.has(id)) { e.remove(); els.delete(id); } });
      hints = new Map();
      const trayItems = tl.trays.map((t, n) => {
        const info = t.g ? 'gap' : setInfo(D.sets[t.i] || []);
        const lock = !t.g && !!V && !V.melded[V.seat] && myTurn && !canTouchSet(t.i);
        return { k: t.g ? 'g' : 's' + t.i, cls: 'rk-set ' + info + (lock ? ' lock' : ''), t, html: t.g ? '' : '<span class="gr"></span>' };
      });
      syncKeyed(eTrays, trayItems.map(x => ({ k: x.k, cls: x.cls, html: x.html, upd(e) { const t = x.t; e.style.left = t.x + 'px'; e.style.top = t.y + 'px'; e.style.width = t.w + 'px'; e.style.height = t.h + 'px'; if (e._fresh) { e._fresh = false; e.style.transition = 'none'; void e.offsetWidth; e.style.transition = ''; } } })));
      drawGrips(tl);
      if (L.tbl) {
        const has = D.sets.some(s => s.length);
        eTbl.classList.toggle('empty', !has && !(dr && dr.gap));
        eTbl.dataset.hint = myTurn ? (V.melded[V.seat] ? 'Drag tiles here to make a new set' : 'Make a first meld of at least 30 points') : '';
      }
      updateBar();
    }

    function drawGrips(tl) {
      let g = eLay.parentNode.querySelectorAll('.rk-grip');
      const want = mine() && !(drag && drag.started) ? tl.trays.filter(t => !t.g && canTouchSet(t.i)) : [];
      g.forEach((e, i) => { if (i >= want.length) e.remove(); });
      g = eLay.parentNode.querySelectorAll('.rk-grip');
      want.forEach((t, i) => {
        let e = g[i];
        if (!e) { e = el('div', 'rk-grip'); eLay.parentNode.insertBefore(e, eLay.nextSibling); }
        e.style.display = 'block'; e.style.left = t.x + 'px'; e.style.top = t.y + 'px'; e.style.width = '14px'; e.style.height = t.h + 'px'; e.dataset.set = t.i;
      });
    }

    function meldPts() {
      let pts = 0;
      D.sets.forEach(s => {
        if (!s.length || s.some(id => snapIds().has(id))) return;
        const r = rkSet(s); if (r) pts += r.pts;
      });
      return pts;
    }

    function updateBar() {
      const my = mine(), v = V;
      const placed = placedIds().length, dirty = hist.length > 0 || placed > 0;
      const bad = D.sets.some(s => s.length && !rkSet(s));
      const I = { undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>', reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>' };
      const meld = my && !v.melded[v.seat] ? meldPts() : -1;
      const html = `<button class="rk-b ${sortMode === 'run' ? 'on' : ''}" data-b="run" title="Sort 1-2-3 (runs)">1-2-3</button><button class="rk-b ${sortMode === 'grp' ? 'on' : ''}" data-b="grp" title="Sort 7-7-7 (groups)">7-7-7</button>`
        + (meld >= 0 && placed ? `<span class="rk-meld ${meld >= RK_INIT ? 'ok' : ''}"><span class="lb">First meld </span><u>${meld}</u>/${RK_INIT}</span>` : '')
        + '<span class="sp"></span>'
        + (my ? `<button class="rk-b" data-b="undo" ${hist.length ? '' : 'disabled'} title="Undo (Z)">${I.undo}<span class="lb">Undo</span></button><button class="rk-b" data-b="reset" ${dirty ? '' : 'disabled'} title="Put everything back (R)">${I.reset}<span class="lb">Reset</span></button>` : '')
        + (my ? (placed ? `<button class="rk-b go" data-b="end" title="End turn (Enter)">End turn</button>` : `<button class="rk-b dr" data-b="draw" title="Draw (D)">${v.pool ? 'Draw tile' : 'Pass'}${v.pool ? ' <small>(' + v.pool + ')</small>' : ''}</button>`) : '');
      if (html !== lastSig) { eBar.innerHTML = html; lastSig = html; }
      eBar.querySelectorAll('.lb').forEach(x => { x.style.display = L.port ? 'none' : ''; });
      const turnName = C.name(v.turn);
      let info = '';
      if (v.phase === 'play') info = my ? (bad && placed ? (L.port ? 'Fix red sets' : 'Fix the highlighted sets, then end your turn') : v.melded[v.seat] ? 'Your turn' : (L.port ? 'Meld 30+ points' : 'Your turn: first meld needs 30+ points')) : (v.turn === v.seat ? '' : turnName + (C.isBot(v.turn) ? ' is thinking...' : ' is playing...'));
      eInfo.textContent = info; eInfo.classList.toggle('warn', my);
    }

    function layoutDom() {
      const { W, H, port, tbl, rack, barY, barH, m } = L;
      stage.style.setProperty('--tw', L.tw + 'px'); stage.style.setProperty('--th', L.th + 'px');
      const pos = (e, x, y, w, h) => { e.style.left = x + 'px'; e.style.top = y + 'px'; if (w != null) { e.style.width = w + 'px'; e.style.height = h + 'px'; } };
      pos(eTbl, tbl.x, tbl.y, tbl.w, tbl.h); pos(eRack, rack.x, rack.y, rack.w, rack.h);
      pos(eBar, m, barY, W - 2 * m, barH);
      if (port) { pos(eTop, 8, 50, W - 16, 42); eTop.style.height = '42px'; pos(ePool, W - 96, 8, null); ePool.style.top = '10px'; ePool.style.left = 'auto'; ePool.style.right = '10px'; pos(eInfo, 100, 14, W - 214, 30); eInfo.style.left = '100px'; eInfo.style.width = (W - 212) + 'px'; }
      else { pos(eTop, 104, 8, W - 104 - 200, 44); eTop.style.height = '44px'; ePool.style.left = 'auto'; ePool.style.right = '10px'; ePool.style.top = '48px'; pos(eInfo, tbl.x, tbl.y + 8, tbl.w, 20); eInfo.style.top = '58px'; eInfo.style.width = tbl.w + 'px'; }
      eRack.innerHTML = '';
      for (let i = 0; i < L.rows * L.cols; i++) { const q = slotPos(i), s = el('div', 'rk-slot'); s.style.cssText = `left:${q.x - rack.x}px;top:${q.y - rack.y}px;width:${L.tw}px;height:${L.th}px`; eRack.append(s); }
    }
    function resize(W, H, port) {
      L.W = W; L.H = H; L.port = port;
      geom(); layoutDom(); drawTop();
      if (V) render();
    }

    function drawTop() {
      if (!V) { eTop.innerHTML = ''; return; }
      const v = V;
      eTop.innerHTML = Array.from({ length: v.n }, (_, i) => {
        const cnt = v.counts[i];
        return `<div class="rk-pl ${i === v.turn && v.phase === 'play' ? 'turn' : ''} ${i === v.seat ? 'me' : ''}" data-s="${i}">${C.avatar(i)}<span class="rk-pn"><b>${esc(C.name(i))}</b><small>${cnt} tile${cnt === 1 ? '' : 's'}${v.rounds > 1 || v.scores[i] ? ' · <u>' + v.scores[i] + '</u>' : ''}${v.melded[i] ? ' · ✓' : ''}</small></span><span class="rk-tm"></span></div>`;
      }).join('');
      ePool.lastChild.textContent = 'Pool ' + v.pool;
    }

    function fitSlots() {
      const have = new Set(V.rack);
      slots = slots.map(id => (id != null && have.has(id) ? id : null));
      const inSlots = new Set(slots.filter(x => x != null));
      const onTable = new Set(); D.sets.forEach(s => s.forEach(x => onTable.add(x)));
      for (const id of V.rack) if (!inSlots.has(id) && !onTable.has(id)) { const i = slots.indexOf(null); if (i >= 0) slots[i] = id; else slots.push(id); }
    }
    function sortRack(mode) {
      const ids = slots.filter(x => x != null);
      const key = id => rkJ(id) ? 1e6 : mode === 'run' ? rkC(id) * 20 + rkN(id) : rkN(id) * 10 + rkC(id);
      ids.sort((a, b) => key(a) - key(b) || a - b);
      const out = Array(slots.length).fill(null);
      const spare = out.length - ids.length;
      let groups = 0, last = null;
      ids.forEach(id => { const g = rkJ(id) ? 'j' : mode === 'run' ? rkC(id) : rkN(id); if (last !== null && g !== last) groups++; last = g; });
      const gaps = groups <= spare - 0 && L.cols * L.rows >= ids.length + groups;
      let i = 0; last = null;
      ids.forEach(id => {
        const g = rkJ(id) ? 'j' : mode === 'run' ? rkC(id) : rkN(id);
        if (gaps && last !== null && g !== last && i % L.cols !== 0) i++;
        out[i++] = id; last = g;
      });
      slots = out;
    }
    function snapshot() { return JSON.stringify({ s: D.sets, k: slots }); }
    function restore(str) { const o = JSON.parse(str); D.sets = o.s; slots = o.k; }
    function pushHist() { hist.push(snapshot()); if (hist.length > 80) hist.shift(); }
    function normalize() {
      D.sets = D.sets.filter(s => s.length).map(s => { const r = rkSet(s); return r ? r.order : s; });
    }
    function initDraft(v, spawn) {
      D = { sets: clone(v.table), locked: false };
      snap = { sets: clone(v.table), slots: null }; snapSet = null; hist = []; selId = -1;
      fitSlots();
      if (sortMode && v.turn !== v.seat) sortRack(sortMode);
      snap.slots = slots.slice();
    }
    function revertDraft(sound) {
      if (!snap) return;
      D.sets = clone(snap.sets); slots = snap.slots.slice(); hist = []; selId = -1;
      fitSlots();
      if (sound) snd.play('snap');
    }

    function placeSlot(id, at) {
      if (slots[at] == null) { slots[at] = id; return; }
      let j = -1, bd = 1e9;
      for (let k = 0; k < slots.length; k++) if (slots[k] == null) { const d = Math.abs(k - at) + (Math.floor(k / L.cols) !== Math.floor(at / L.cols) ? 6 : 0); if (d < bd) { bd = d; j = k; } }
      if (j < 0) { slots.push(null); j = slots.length - 1; }
      if (j > at) for (let k = j; k > at; k--) slots[k] = slots[k - 1];
      else for (let k = j; k < at; k++) slots[k] = slots[k + 1];
      slots[at] = id;
    }
    function removeFrom(src, ids) {
      if (src.k === 'rack') ids.forEach(id => { const i = slots.indexOf(id); if (i >= 0) slots[i] = null; });
      else { const s = D.sets[src.si]; ids.forEach(id => { const i = s.indexOf(id); if (i >= 0) s.splice(i, 1); }); }
    }
    function putBack(src, ids) {
      if (src.k === 'rack') { ids.forEach((id, j) => { if (slots[src.slot + j] == null && !slots.includes(id)) slots[src.slot + j] = id; else placeSlot(id, src.slot); }); }
      else { const s = D.sets[src.si]; s.splice(clamp(src.ti, 0, s.length), 0, ...ids); }
    }

    function dropAt(gx, gy, bs) {
      const R = L.rack, T = L.tbl;
      if (gx >= R.x - 6 && gx <= R.x + R.w + 6 && gy >= R.y - 12 && gy <= R.y + R.h + 8) {
        let best = 0, bd = 1e9;
        for (let i = 0; i < slots.length; i++) { const q = slotPos(i), d = Math.hypot(gx - (q.x + L.tw / 2), gy - (q.y + L.th / 2)); if (d < bd) { bd = d; best = i; } }
        return { k: 'rack', slot: best };
      }
      if (gx >= T.x && gx <= T.x + T.w && gy >= T.y - 14 && gy <= T.y + T.h) {
        const base = bs || (drag && drag.base) || L.tl;
        let hit = null, hd = 1e9;
        const mg = Math.max(base.sg / 2, base.tw * .5);
        for (const tr of base.trays) {
          if (tr.g || !canTouchSet(tr.i)) continue;
          const dx = Math.max(tr.x - gx, 0, gx - (tr.x + tr.w));
          if (dx <= mg && gy >= tr.y - 6 && gy <= tr.y + tr.h + 6 && dx < hd) { hd = dx; hit = tr; }
        }
        if (hit) {
          let at = 0;
          hit.tiles.forEach(t => { if (gx > t.x + base.tw / 2) at++; });
          return { k: 'set', set: hit.i, at };
        }
        let at = D.sets.length;
        for (const tr of base.trays) {
          if (tr.g) continue;
          if (gy < tr.y - 6 || (gy <= tr.y + tr.h + 6 && gx < tr.x + tr.w / 2)) { at = tr.i; break; }
        }
        return { k: 'new', at };
      }
      return null;
    }
    const sameT = (a, b) => (!a && !b) || (a && b && a.k === b.k && a.set === b.set && a.at === b.at && a.slot === b.slot);
    function apply(ids, tgt, src) {
      if (tgt.k === 'rack') {
        if (ids.some(id => !canRack(id))) { C.toast('Tiles from the table cannot go back to your rack'); snd.play('error'); return false; }
        let at = tgt.slot;
        ids.forEach(id => { placeSlot(id, at); at = Math.min(slots.length - 1, slots.indexOf(id) + 1); });
      } else if (tgt.k === 'set') D.sets[tgt.set].splice(tgt.at, 0, ...ids);
      else D.sets.splice(tgt.at, 0, ids.slice());
      return true;
    }
    function dropDrag(dg) {
      const tgt = dropAt(dg.gx, dg.gy - dg.lift, dg.base);
      let ok = false;
      if (tgt && (tgt.k === 'rack' || mine()) && apply(dg.ids, tgt, dg.src)) {
        ok = true; hist.push(dg.before); if (hist.length > 80) hist.shift();
        if (tgt.k === 'rack' || dg.src.k === 'rack') { if (sortMode) { sortMode = ''; lastSig = ''; } }
        snd.play(tgt.k === 'rack' ? 'pick' : 'place');
      }
      if (!ok) { putBack(dg.src, dg.ids); snd.play('pick'); }
      normalize();
    }

    function splitAt(si, ti) {
      const s = D.sets[si];
      if (!s || ti <= 0 || ti >= s.length) return;
      pushHist();
      D.sets.splice(si, 1, s.slice(0, ti), s.slice(ti));
      normalize(); snd.play('snap'); render();
    }

    function pt(e) { const b = stage.getBoundingClientRect(), sx = b.width / stage.offsetWidth || 1; return { x: (e.clientX - b.left) / sx, y: (e.clientY - b.top) / sx }; }
    function findTile(id) {
      const i = slots.indexOf(id);
      if (i >= 0) return { k: 'rack', slot: i };
      for (let si = 0; si < D.sets.length; si++) { const ti = D.sets[si].indexOf(id); if (ti >= 0) return { k: 'set', si, ti }; }
      return null;
    }
    api.on(stage, 'pointerdown', e => {
      if (!V || D.locked || C.paneOpen() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      snd.unlock();
      const p = pt(e);
      const gripEl = e.target.closest('.rk-grip');
      if (gripEl && mine()) {
        const si = +gripEl.dataset.set, ids = D.sets[si].slice(), tl = L.tl, tr = tl.trays.find(t => t.i === si);
        if (!tr) return;
        drag = { id: ids[0], ids, src: { k: 'setall', si, ti: 0 }, sx: p.x, sy: p.y, gx: p.x, gy: p.y, pid: e.pointerId, started: false, whole: true, offs: tr.tiles.map(t => ({ x: t.x - tr.tiles[0].x, y: t.y - tr.tiles[0].y })), ox: p.x - tr.tiles[0].x, oy: p.y - tr.tiles[0].y, sc: tl.k, lift: 0 };
        e.preventDefault(); return;
      }
      const te = e.target.closest('.rk-t');
      if (!te) {
        if (selId >= 0 && mine()) tapDrop(p);
        else if (L.tl && L.tl.content > L.tbl.h && p.y > L.tbl.y && p.y < L.tbl.y + L.tbl.h) drag = { scroll: true, sy: p.y, s0: scrollY, pid: e.pointerId, started: true };
        return;
      }
      const id = +te.dataset.id, src = findTile(id);
      if (!src) return;
      const onTable = src.k === 'set';
      if (onTable && !mine()) return;
      if (onTable && !(V.melded[V.seat] || !snapIds().has(id) || false)) { C.toast('Make your first meld of 30 points before touching the table'); snd.play('error'); te.classList.remove('shk'); void te.offsetWidth; te.classList.add('shk'); return; }
      const q = onTable ? (() => { const tr = L.tl.trays.find(t => t.i === src.si); const t = tr && tr.tiles.find(x => x.id === id); return t || { x: p.x, y: p.y }; })() : slotPos(src.slot);
      const sc = onTable ? L.tl.k : 1;
      const gsc = Math.max(sc, 1) * 1.08;
      drag = { id, ids: [id], src, sx: p.x, sy: p.y, gx: p.x, gy: p.y, pid: e.pointerId, started: false, offs: [{ x: 0, y: 0 }], ox: (p.x - q.x) * (gsc / sc), oy: (p.y - q.y) * (gsc / sc), sc: gsc, lift: e.pointerType === 'touch' ? L.th * .9 : 0 };
      e.preventDefault();
    });
    function startDrag() {
      const dg = drag;
      dg.started = true; dg.before = snapshot();
      if (dg.whole) { removeFrom({ k: 'set', si: dg.src.si }, dg.ids); dg.src = { k: 'set', si: dg.src.si, ti: 0 }; }
      else removeFrom(dg.src, dg.ids);
      dg.base = tableLayout(D.sets, null);
      dg.gap = null; selId = -1;
      snd.play('pick');
    }
    api.on(stage, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.pid) return;
      const p = pt(e);
      if (drag.scroll) { scrollY = clamp(drag.s0 + (drag.sy - p.y), 0, Math.max(0, L.tl.content - L.tbl.h)); render(); return; }
      drag.gx = p.x; drag.gy = p.y;
      if (!drag.started) {
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) < (e.pointerType === 'touch' ? 9 : 5)) return;
        startDrag();
        try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      }
      const dg = drag;
      const tgt = dropAt(dg.gx, dg.gy - dg.lift, dg.base);
      let gap = null;
      if (tgt && tgt.k !== 'rack') gap = tgt;
      if (!sameT(gap, dg.gap)) { dg.gap = gap; }
      render();
      e.preventDefault();
    });
    function endDrag(e, cancel) {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      const dg = drag; drag = null;
      try { stage.releasePointerCapture(dg.pid); } catch (x) {}
      if (dg.scroll) return;
      if (!dg.started) { if (!cancel) tapTile(dg, e); return; }
      if (cancel) { putBack(dg.src, dg.ids); normalize(); render(); return; }
      dropDrag(dg);
      render();
    }
    api.on(stage, 'pointerup', e => endDrag(e));
    api.on(stage, 'pointercancel', e => endDrag(e, true));
    api.on(stage, 'wheel', e => {
      if (!L.tl || L.tl.content <= L.tbl.h) return;
      const p = pt(e);
      if (p.y < L.tbl.y || p.y > L.tbl.y + L.tbl.h) return;
      e.preventDefault(); scrollY = clamp(scrollY + e.deltaY, 0, L.tl.content - L.tbl.h); render();
    }, { passive: false });
    api.on(stage, 'contextmenu', e => {
      const te = e.target.closest('.rk-t');
      if (te && mine()) { e.preventDefault(); const f = findTile(+te.dataset.id); if (f && f.k === 'set' && (V.melded[V.seat] || !snapIds().has(+te.dataset.id))) splitAt(f.si, f.ti); }
    });

    function tapDrop(p) {
      if (selId < 0) return;
      const src = findTile(selId); if (!src) { selId = -1; return; }
      const tgt = dropAt(p.x, p.y);
      if (!tgt || (tgt.k !== 'rack' && !mine())) { selId = -1; render(); return; }
      const before = snapshot();
      removeFrom(src, [selId]);
      if (apply([selId], tgt, src)) { hist.push(before); snd.play(tgt.k === 'rack' ? 'pick' : 'place'); } else putBack(src, [selId]);
      selId = -1; normalize(); render();
    }
    function tapTile(dg, e) {
      const id = dg.id, t = now();
      if (selId >= 0 && selId !== id) { tapDrop(pt(e)); return; }
      const f = findTile(id);
      if (f && f.k === 'set' && mine() && tapId === id && t - tapT < 380) {
        tapId = -1; selId = -1;
        if (V.melded[V.seat] || !snapIds().has(id)) splitAt(f.si, f.ti);
        return;
      }
      tapId = id; tapT = t;
      if (selId === id) selId = -1; else { selId = id; snd.play('select'); }
      render();
    }

    function doDraw() {
      if (!mine()) return;
      revertDraft(false);
      D.locked = true; clearTimeout(lockT); lockT = setTimeout(() => { D.locked = false; render(); }, 2500);
      C.act({ t: 'draw' }); render();
    }
    function endTurn() {
      if (!mine()) return;
      if (!placedIds().length) { doDraw(); return; }
      normalize();
      const fake = { table: V.table, racks: { [V.seat]: V.rack }, melded: V.melded };
      const r = rkCheck(fake, V.seat, D.sets);
      if (!r.ok) {
        snd.play('bad'); C.toast(r.err, 2600);
        const bad = new Set(); D.sets.forEach(s => { if (s.length && !rkSet(s)) s.forEach(id => bad.add(id)); });
        bad.forEach(id => { const e = els.get(id); if (e) { e.classList.remove('shk'); void e.offsetWidth; e.classList.add('shk'); } });
        render(); return;
      }
      D.locked = true; clearTimeout(lockT); lockT = setTimeout(() => { D.locked = false; render(); }, 2500);
      snd.play('lay');
      C.act({ t: 'play', sets: r.sets });
      render();
    }
    function undo() { if (!mine() || !hist.length) return; restore(hist.pop()); fitSlots(); snd.play('pick'); render(); }
    function reset() { if (!mine()) return; revertDraft(true); render(); }

    api.on(eBar, 'click', e => {
      const b = e.target.closest('[data-b]'); if (!b || b.disabled) return;
      snd.unlock();
      const k = b.dataset.b;
      if (k === 'run' || k === 'grp') { sortMode = sortMode === k ? '' : k; if (sortMode) { sortRack(sortMode); } snd.play('shuffle'); }
      else if (k === 'undo') return undo();
      else if (k === 'reset') return reset();
      else if (k === 'end') return endTurn();
      else if (k === 'draw') return doDraw();
      lastSig = ''; render();
    });
    api.on(window, 'keydown', e => {
      if (C.M.mode === 'title' || C.paneOpen() || !V || e.target.closest && e.target.closest('input,textarea')) return;
      const k = e.key.toLowerCase();
      if (k === 'enter') { e.preventDefault(); if (mine()) endTurn(); }
      else if (k === 'd' && mine() && !placedIds().length) doDraw();
      else if ((k === 'z' || k === 'backspace') && mine()) { e.preventDefault(); undo(); }
      else if (k === 'r' && mine()) reset();
      else if (k === 's') { sortMode = sortMode === 'run' ? 'grp' : sortMode === 'grp' ? '' : 'run'; if (sortMode) sortRack(sortMode); snd.play('shuffle'); lastSig = ''; render(); }
    });

    function showResult(v) {
      const res = v.res; if (!res) return;
      const over = v.phase === 'over', win = res.w === v.seat;
      const me = v.seat;
      const rows = Array.from({ length: v.n }, (_, i) => ({ i, p: res.pts[i], tot: res.scores[i], rack: res.racks[i], left: res.tot[i] })).sort((a, b) => (over ? b.tot - a.tot : a.i - b.i));
      const mt = id => rkJ(id) ? '<i class="rk-mt jk"></i>' : `<i class="rk-mt c${rkC(id)}">${rkN(id)}</i>`;
      const body = rows.map(r => `<tr class="${r.i === res.w ? 'win' : ''} ${r.i === me ? 'me' : ''}"><td>${esc(C.name(r.i))}${C.isBot(r.i) ? '' : ''}</td><td>${r.rack.length ? r.rack.slice().sort((a, b) => a - b).map(mt).join('') : '<span style="color:var(--gold)">out!</span>'}</td><td>${r.p > 0 ? '+' : ''}${r.p}</td><td>${r.tot}</td></tr>`).join('');
      let title, sub;
      if (over) {
        const w = v.final.w, iWin = w.includes(me);
        title = iWin ? (w.length > 1 ? 'You share the win!' : 'You win the game!') : C.name(w[0]) + ' wins the game';
        sub = v.rounds > 1 ? 'Final standings after ' + v.rounds + ' rounds' : 'Final scores';
        if (!finalShown) { finalShown = true; snd.play(iWin ? 'win' : 'lose'); if (iWin) api.submit(Math.max(1, v.scores[me])); }
      } else {
        title = win ? 'You went out!' : C.name(res.w) + (res.blocked ? ' wins the blocked round' : ' went out');
        sub = res.blocked ? 'The pool is empty and nobody can play: the lowest rack wins' : v.rounds > 1 ? 'Round ' + v.round + ' of ' + v.rounds : 'Tiles left count against you';
        snd.play(win ? 'win' : 'round');
      }
      const ready = v.ready[me];
      const foot = over ? C.endButtons() : (ready ? '<p>Waiting for the other players...</p>' : '<button class="gx-big g" data-a="ready">Next round</button>');
      C.showPane('res', `<div class="gx-box wide rk-res"><p class="gx-kick">${over ? 'Game over' : 'Round ' + v.round + ' result'}</p><h3>${esc(title)}</h3><p>${esc(sub)}</p><div style="overflow-x:auto"><table class="gx-tbl"><tr><th>Player</th><th>Tiles left</th><th>Round</th><th>Total</th></tr>${body}</table></div>${foot}</div>`, a => { if (a === 'ready') { C.act({ t: 'ready' }); showResult(V); } }, '');
    }

    function update(v, evs, info) {
      const prev = V; V = v;
      if (v.phase === 'over' && !C.M.over) C.over();
      const sync = info && info.sync;
      if (sync) { els.forEach(e => e.remove()); els.clear(); slots = []; D = { sets: [], locked: false }; snap = null; }
      const newRound = !prev || prev.round !== v.round || sync;
      const newTurn = newRound || prev.tn !== v.tn || prev.phase !== v.phase;
      const gk = L.rows * 100 + L.cols; geom();
      const relay = !eRack.children.length || L.rows * 100 + L.cols !== gk || eRack.children.length !== L.rows * L.cols;
      hints = new Map(); lastPlayed = new Set();
      const pr = poolRect();
      if (newRound) {
        if (!sync) { snd.play('shuffle'); finalShown = false; C.hidePane(); }
        v.rack.forEach((id, i) => hints.set(id, { x: pr.x, y: pr.y, s: .5, d: 60 + i * 55 }));
      }
      let dly = 0;
      (evs || []).forEach(ev => {
        if (sync) return;
        if (ev.k === 'play') {
          if (ev.p !== v.seat) {
            const cr = chipRect(ev.p);
            ev.ids.forEach((id, i) => { hints.set(id, { x: cr.x, y: cr.y, s: .4, d: i * 70 }); lastPlayed.add(id); });
            ev.ids.forEach((id, i) => api.timeout(() => snd.play('place'), 120 + i * 70));
            busyUntil = now() + 500 + ev.ids.length * 70;
          } else ev.ids.forEach(id => lastPlayed.add(id));
        } else if (ev.k === 'draw' || ev.k === 'pen') {
          if (ev.p === v.seat) ev.ids.forEach((id, i) => { if (id >= 0) hints.set(id, { x: pr.x, y: pr.y, s: .5, d: i * 120 }); });
          else flyTile(ev.p, ev.ids.length);
          snd.play('draw'); busyUntil = now() + 450;
        } else if (ev.k === 'timeout') { snd.play('warn'); if (ev.p === v.seat) C.toast('Time is up! A tile is drawn for you.', 2400); else C.toast(C.name(ev.p) + ' ran out of time', 1600); }
        else if (ev.k === 'first') C.toast(C.name(ev.w) + ' draws the highest tile and starts', 2200);
        else if (ev.k === 'bad' && ev.p === v.seat) { C.toast(ev.err || 'Invalid move', 2400); snd.play('bad'); }
        else if (ev.k === 'pass' && ev.p !== v.seat) C.toast(C.name(ev.p) + ' passes (pool is empty)', 1600);
      });
      if (newTurn || !D.sets.length && v.table.length) {
        if (v.turn === v.seat && prev && prev.turn !== v.seat && v.phase === 'play') snd.play('turn');
        initDraft(v);
      } else if (v.turn !== v.seat) { D.sets = clone(v.table); }
      scrollY = 0;
      deadAt = v.tl ? Date.now() + v.tl : 0; lastSec = -1;
      drawTop(); if (relay) layoutDom(); render();
      api.score(v.scores[v.seat]);
      clearTimeout(resT);
      if (v.phase !== 'play') resT = setTimeout(() => { if (api.alive && V && V.phase !== 'play') showResult(V); }, v.phase === 'over' || (info && info.sync) ? 1500 : 1400);
      if (v.phase === 'play' && C.paneKey() === 'res') C.hidePane();
    }
    function flyTile(seat, n) {
      if (reduced()) return;
      const a = poolRect(), b = chipRect(seat);
      for (let i = 0; i < Math.min(n, 3); i++) {
        const f = el('div', 'rk-fl'); f.style.width = L.tw * .6 + 'px'; f.style.height = L.th * .6 + 'px';
        f.style.transform = `translate(${a.x}px,${a.y}px)`; eFx.append(f);
        api.timeout(() => { f.style.transform = `translate(${b.x}px,${b.y}px) scale(.5)`; f.style.opacity = '0'; }, 20 + i * 140);
        api.timeout(() => f.remove(), 800 + i * 140);
      }
    }

    api.interval(() => {
      if (!V || V.phase !== 'play' || !deadAt) { stage.querySelectorAll('.rk-tm').forEach(t => { t.style.width = '0'; }); return; }
      const t = Date.now();
      if (api.paused) { deadAt += t - (lastTick || t); }
      lastTick = t;
      const left = deadAt - t, tot = V.timer * 1000, ch = eTop.querySelector(`[data-s="${V.turn}"] .rk-tm`);
      if (ch) { ch.style.width = Math.max(0, Math.min(100, left / tot * 100)) + '%'; ch.classList.toggle('lo', left < 10000); }
      const sec = Math.ceil(left / 1000);
      if (V.turn === V.seat && sec !== lastSec && sec <= 10 && sec > 0) { lastSec = sec; snd.play(sec <= 3 ? 'warn' : 'tick'); }
      if (V.turn === V.seat && left <= 0 && !D.locked) { D.locked = true; revertDraft(true); render(); }
    }, 250);

    return {
      begin() {
        V = null; D = { sets: [], locked: false }; snap = null; snapSet = null; hist = []; slots = []; selId = -1; drag = null; sortMode = '';
        els.forEach(e => e.remove()); els.clear(); eLay.innerHTML = ''; finalShown = false; scrollY = 0; lastSig = '';
        api.label('Points'); api.score(0);
        geom(); layoutDom();
      },
      update, resize,
      busy: () => now() < busyUntil || !!(drag && drag.started),
      destroy() { clearTimeout(resT); clearTimeout(lockT); }
    };
  }

  const rkLogo = () => `<div class="rk-lg">${[[1, 1], [2, 2], [0, 3], [3, 4]].map(([c, n], i) => `<i class="c${c}" style="transform:rotate(${(i - 1.5) * 7}deg) translateY(${Math.abs(i - 1.5) * 3}px)">${n}</i>`).join('')}<i class="jk" style="transform:rotate(14deg) translateY(5px)"></i></div><h2 class="rk-name">Rummi<span>kub</span></h2>`;
  const rkRules = `<h4>The goal</h4><p>Be the first to play every tile from your rack onto the table. When someone goes out, the others lose points for the tiles they still hold.</p>
<h4>The tiles</h4><p>106 tiles: the numbers 1 to 13 in four colours, twice, plus two jokers. Everyone starts with 14 tiles. The highest tile drawn at the start decides who plays first.</p>
<h4>Sets</h4><ul><li><b>Run</b>: 3 or more consecutive numbers of the same colour (4-5-6). 13 does not wrap to 1.</li><li><b>Group</b>: 3 or 4 tiles of the same number in different colours (7-7-7).</li><li>A <b>joker</b> stands for any tile. Take one from the table by replacing it with the tile it stands for, and use that joker in a set in the same turn.</li></ul>
<h4>Your turn</h4><ul><li>Play at least one tile from your rack, or draw one tile from the pool.</li><li>Your <b>first meld</b> must add up to 30 points or more using only tiles from your rack. You cannot touch the table before that.</li><li>After that you can rearrange the table freely: add to sets, split them, combine tiles from several sets, take jokers, as long as every set is valid when you end your turn and no table tile goes back to your rack.</li><li>If the table is not valid when you end your turn, the move is refused and you can fix it or undo. When the turn timer runs out everything snaps back and you draw a tile.</li></ul>
<h4>Scoring</h4><p>The winner scores the total of all the tiles left in the other racks, and each other player loses the total of their own rack. Number tiles are worth their number, a joker 30. When the pool is empty and nobody can play, the lowest rack wins. The highest total after the last round wins.</p>
<h4>Controls</h4><p>Drag tiles with the mouse or your finger: from the rack to the table, between sets, or back to the rack (only tiles you placed this turn). Drop a tile between two tiles of a set to insert it, or on an empty spot to start a new set. Drag the grip on the left of a set to move the whole set. <b>Double-tap</b> (or right-click) a tile to split its set there. You can also tap a tile, then tap where it goes. <kbd>Enter</kbd> end turn, <kbd>D</kbd> draw, <kbd>Z</kbd> undo, <kbd>R</kbd> reset, <kbd>S</kbd> sort.</p>`;

  const rkCoverTile = (x, y, w, h, fs, n, c) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="6" fill="#8f7f52" transform="translate(0 3)"/><rect width="${w}" height="${h}" rx="6" fill="url(#rkt)"/><text x="${w / 2}" y="${h * .68}" font-size="${fs}" fill="${c}">${n}</text></g>`;
  const rkCoverRow = (list, y, w, h, fs) => list.map(([x, n, c]) => rkCoverTile(x, y, w, h, n.length > 1 ? fs * .8 : fs, n, c)).join('');

  Ameplay.register({
    id: 'rummikub',
    title: 'Rummikub',
    category: 'Board',
    tint: '#e0852a',
    blurb: 'The tile-rummy classic: runs, groups, jokers and a 30-point first meld. Rearrange the whole table. Vs the computer or online.',
    help: 'Drag tiles to the table or between sets · double-tap a tile to split a set · <kbd>Enter</kbd> end turn <kbd>D</kbd> draw <kbd>Z</kbd> undo',
    width: 1000,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="14" width="22" height="30" rx="4"/><rect x="21" y="22" width="22" height="30" rx="4"/><rect x="36" y="12" width="22" height="30" rx="4"/><path d="M17 24v10M13 30h8M47 22v10"/></svg>',
    css: baseCss('rummikub') + rkCss('rummikub') + `
.gm-rummikub .rk-lg{display:flex;justify-content:center;gap:5px;margin:8px 0 6px;height:74px}
.gm-rummikub .rk-lg i{display:grid;place-items:center;width:48px;height:64px;border-radius:8px;background:linear-gradient(160deg,#fffdf3,#e9dcb6);box-shadow:0 3px 0 #b4a06c,0 6px 10px rgba(0,0,0,.4);font:900 36px/1 'Trebuchet MS',var(--sans);font-style:normal}
.gm-rummikub .rk-lg i.c0{color:${RK_COL[0]}}.gm-rummikub .rk-lg i.c1{color:${RK_COL[1]}}.gm-rummikub .rk-lg i.c2{color:${RK_COL[2]}}.gm-rummikub .rk-lg i.c3{color:${RK_COL[3]}}
.gm-rummikub .rk-lg i.jk{background:${RK_JOKER} center/75% auto no-repeat,linear-gradient(160deg,#fffdf3,#e9dcb6)}
.gm-rummikub .rk-name{margin:4px 0 4px;font:900 42px/1 Georgia,serif;font-style:italic;color:#fff;letter-spacing:-.5px;text-shadow:0 3px 0 rgba(0,0,0,.35)}
.gm-rummikub .rk-name span{color:var(--gold)}
`,
    mount(root, api) {
      const S = {
        id: 'rummikub', title: 'Rummikub',
        logo: rkLogo(), tagline: '2 to 4 players · 106 tiles · first meld 30', soloSub: 'Choose your opponents',
        rules: rkRules,
        defaults: { diff: 'Normal', opp: 1, rounds: 1, timer: 0 },
        options: [
          { k: 'opp', label: 'Opponents', solo: true, opts: [[1, '1'], [2, '2'], [3, '3']] },
          { k: 'diff', label: 'Computer', opts: [['Easy', 'Easy'], ['Normal', 'Normal'], ['Hard', 'Hard'], ['Hardest', 'Hardest']] },
          { k: 'rounds', label: 'Rounds', opts: [[1, '1'], [3, '3'], [5, '5']] },
          { k: 'timer', label: 'Turn timer', sub: 'Snaps back and draws', opts: [[0, 'Off'], [30, '30s'], [60, '60s'], [90, '90s'], [120, '2m']] }
        ],
        online: { sizes: [2, 3, 4], defaultSize: 4, min: 2, max: 4, bots: true },
        opponents: o => clamp(+o.opp || 1, 1, 3),
        cfg: o => ({ rounds: +o.rounds || 1, timer: +o.timer || 0 }),
        create: rkCreate, act: rkAct, view: rkView, fev: rkFev, who: rkWho, bot: rkBot, tick: rkTick, shift: rkShift,
        score: (s, seat) => s.final ? Math.max(0, s.scores[seat]) : null,
        delay: (s, p) => s.phase === 'between' ? 250 : 900 + Math.random() * 900,
        ui: rkUi
      };
      const C = Core(api, root, S);
      C.start();
      return { destroy() { C.destroy(); } };
    }
  });

  Ameplay.covers['rummikub'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="rkc" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#3a6d92"/><stop offset="1" stop-color="#0e2336"/></radialGradient><linearGradient id="rkt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffdf3"/><stop offset="1" stop-color="#e5d7ac"/></linearGradient><linearGradient id="rkr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe7d0"/><stop offset="1" stop-color="#b9ad86"/></linearGradient></defs><rect width="400" height="300" fill="url(#rkc)"/><g font-family="Trebuchet MS,Arial,sans-serif" font-weight="900" text-anchor="middle">${rkCoverRow([[20, '1', '#1c5fd4'], [68, '2', '#1c5fd4'], [116, '3', '#1c5fd4'], [164, '4', '#1c5fd4'], [240, '9', '#d8291f'], [288, '9', '#23252c'], [336, '9', '#ec8a00']], 30, 40, 54, 32)}${rkCoverRow([[44, '11', '#d8291f'], [92, '12', '#d8291f'], [140, '13', '#d8291f'], [240, '5', '#ec8a00'], [288, '5', '#1c5fd4']], 100, 40, 54, 32)}<g transform="translate(336 100)"><rect width="40" height="54" rx="6" fill="#8f7f52" transform="translate(0 3)"/><rect width="40" height="54" rx="6" fill="url(#rkt)"/><circle cx="20" cy="29" r="13" fill="none" stroke="#d8291f" stroke-width="3.5"/><circle cx="15" cy="25" r="2.4" fill="#1d1e24"/><circle cx="25" cy="25" r="2.4" fill="#1d1e24"/><path d="M11 32c2 8 16 8 18 0" fill="none" stroke="#1d1e24" stroke-width="3" stroke-linecap="round"/></g><rect x="30" y="190" width="340" height="86" rx="14" fill="url(#rkr)" stroke="#7a6a3a" stroke-width="2"/>${rkCoverRow([[44, '2', '#23252c'], [84, '6', '#1c5fd4'], [124, '6', '#ec8a00'], [164, '10', '#d8291f'], [204, '3', '#1c5fd4'], [244, '8', '#23252c'], [284, '12', '#ec8a00'], [324, '1', '#d8291f']], 206, 34, 46, 27)}</g></svg>`;

})();
