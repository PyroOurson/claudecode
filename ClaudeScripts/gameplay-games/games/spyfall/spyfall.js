(() => {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = n => Math.floor(Math.random() * n);
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const pick = a => a[rnd(a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const RUDE = /(^|[^a-z])(f+u+c*k+|sh+i+t+|b+i+t+c+h+|c+u+n+t+|n+i+gg+(?:e+r+|a+)|f+a+g+(?:g*o+t+)?|r+e+t+a+r+d+(?:e+d+|s+)|wh+o+r+e+|s+l+u+t+|d+i+c+k+h+e+a+d+|p+u+s+s+y+|c+o+c+k+s+u+c+k+|a+s+s+h+o+l+e+|b+a+s+t+a+r+d+|w+a+n+k+|t+w+a+t+|p+o+r+n+o*|r+a+p+e+|k+y+s+|p+e+d+o+|put(?:e|ain)|salop(?:e|ard)|conn(?:ard|asse)|encul[eé]|merde|niqu(?:e|er))(?:s|e[dr]|ing|y)?(?![a-z])/g;
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
  const tame = s => {
    s = String(s == null ? '' : s);
    const n = s.replace(/[A-Z013457@$]/g, c => LEET[c] || c.toLowerCase());
    let o = '', at = 0, m;
    RUDE.lastIndex = 0;
    while ((m = RUDE.exec(n))) { const i = m.index + m[1].length, j = m.index + m[0].length; o += s.slice(at, i) + s[i] + '*'.repeat(j - i - 1); at = j; }
    return o + s.slice(at);
  };
  const fmtT = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const BOT_NAMES = ['Ada', 'Bruno', 'Cleo', 'Dario', 'Esme', 'Finn', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kiko', 'Lola', 'Milo', 'Nia', 'Otto', 'Pia', 'Quin', 'Rosa', 'Sven', 'Tala'];
  const HUES = [4, 28, 48, 96, 150, 176, 200, 222, 262, 292, 322, 344];
  const avatar = (name, i, bot) => `<span class="av${bot ? ' bot' : ''}" style="--h:${HUES[i % HUES.length]}">${esc((name || '?').trim().charAt(0).toUpperCase() || '?')}</span>`;
  const myName = () => {
    try {
      const p = JSON.parse(localStorage.getItem('gameplay:profile'));
      const n = p && (p.username || p.displayName);
      if (n) return String(n).replace(/[<>&"']/g, '').slice(0, 16) || 'You';
    } catch (e) {}
    return 'You';
  };
  const botSeats = (humans, total) => {
    const seats = humans.map(h => ({ id: h.id || null, name: h.name, bot: false }));
    const names = shuf(BOT_NAMES.filter(n => !seats.some(s => s.name === n)));
    while (seats.length < total) seats.push({ id: null, name: names.pop() || 'Bot' + seats.length, bot: true });
    return seats;
  };
  const words = s => (s || '').toLowerCase().match(/[a-z']+/g) || [];

  const baseCss = (id, p) => `
.gm-${id}{gap:0;justify-content:flex-start;align-items:stretch;user-select:none;-webkit-user-select:none}
.gm-${id} [hidden]{display:none!important}
.gm-${id} .${p}-app{position:relative;width:100%;max-width:1040px;margin:0 auto;color:var(--ink);font-family:var(--sans);border-radius:20px;background:radial-gradient(120% 90% at 50% 0,var(--bg2),var(--bg1));box-shadow:0 14px 40px rgba(8,10,24,.32);overflow:hidden;min-height:min(640px,calc(100dvh - 170px))}
.gm-${id} .${p}-app button{font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.gm-${id} .${p}-app input,.gm-${id} .${p}-app select,.gm-${id} .${p}-app textarea{font-family:var(--sans);user-select:text;-webkit-user-select:text}
.gm-${id} .${p}-menu{padding:22px 18px 26px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.gm-${id} .${p}-menu h2{margin:4px 0 0;font:900 clamp(30px,6vw,46px)/1 var(--sans);letter-spacing:-.03em}
.gm-${id} .${p}-menu .sub{margin:0;max-width:34em;font:600 15px/1.5 var(--sans);color:var(--mut)}
.gm-${id} .${p}-card{width:100%;max-width:440px;background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:14px;text-align:left;display:flex;flex-direction:column;gap:10px}
.gm-${id} .${p}-card h4{margin:0;font:900 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.gm-${id} .${p}-row{display:flex;align-items:center;justify-content:space-between;gap:10px;font:800 14px var(--sans)}
.gm-${id} .${p}-row>span:first-child{color:var(--mut);font-weight:700}
.gm-${id} .${p}-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 20px;border-radius:14px;border:0;background:var(--acc);color:var(--acc-ink,#fff);font:900 15px/1.1 var(--sans);box-shadow:inset 0 -4px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.28);transition:transform .12s,filter .12s}
.gm-${id} .${p}-btn:hover{filter:brightness(1.08)}
.gm-${id} .${p}-btn:active{transform:translateY(2px)}
.gm-${id} .${p}-btn:disabled{opacity:.4;pointer-events:none}
.gm-${id} .${p}-btn.alt{background:var(--panel2);color:var(--ink);box-shadow:inset 0 0 0 2px var(--line)}
.gm-${id} .${p}-btn.warn{background:#d6453d;color:#fff}
.gm-${id} .${p}-btn.good{background:#2f9e5b;color:#fff}
.gm-${id} .${p}-btn.sm{min-height:36px;padding:0 13px;font-size:13px;border-radius:11px}
.gm-${id} .${p}-btn.wide{width:100%}
.gm-${id} .${p}-in{min-height:44px;padding:0 14px;border-radius:12px;border:2px solid var(--line);background:rgba(0,0,0,.28);color:var(--ink);font:800 16px var(--sans);outline:0;min-width:0}
.gm-${id} .${p}-in:focus{border-color:var(--acc)}
.gm-${id} select.${p}-in{padding:0 8px}
.gm-${id} .${p}-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:99px;background:var(--panel2);font:800 11px var(--sans);letter-spacing:.04em;color:var(--mut);white-space:nowrap}
.gm-${id} .${p}-chip.on{background:var(--acc);color:var(--acc-ink,#fff)}
.gm-${id} .av{flex:none;width:30px;height:30px;border-radius:50%;display:inline-grid;place-items:center;font:900 14px var(--sans);color:#fff;background:hsl(var(--h) 55% 46%);box-shadow:inset 0 -3px 0 rgba(0,0,0,.2),0 0 0 2px rgba(255,255,255,.16)}
.gm-${id} .av.bot{background:hsl(var(--h) 18% 40%);border-radius:9px}
.gm-${id} .${p}-pane{position:absolute;inset:0;z-index:30;display:flex;align-items:flex-start;justify-content:center;padding:14px;background:rgba(6,8,20,.74);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);overflow:auto}
.gm-${id} .${p}-box{width:100%;max-width:520px;margin:0 auto;position:sticky;top:14px;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.5);animation:${p}-in .3s cubic-bezier(.2,1.3,.4,1)}
.gm-${id} .${p}-box h3{margin:0;font:900 24px var(--sans);letter-spacing:-.02em}
.gm-${id} .${p}-box p,.gm-${id} .${p}-box li{margin:0;font:600 14px/1.5 var(--sans);color:var(--ink)}
.gm-${id} .${p}-box ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px}
.gm-${id} .${p}-box .k{font:900 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--acc)}
@keyframes ${p}-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
.gm-${id} .${p}-top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);background:rgba(0,0,0,.18);flex-wrap:wrap}
.gm-${id} .${p}-top .grow{flex:1}
.gm-${id} .${p}-net{display:flex;align-items:center;gap:6px;font:800 11px var(--sans);color:var(--mut)}
.gm-${id} .${p}-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
.gm-${id} .${p}-net.bad i{background:#ff5b4b}
.gm-${id} .${p}-tm{font:900 20px var(--sans);font-variant-numeric:tabular-nums;letter-spacing:.02em}
.gm-${id} .${p}-tm.low{color:#ff7a6b;animation:${p}-pulse .6s infinite alternate}
@keyframes ${p}-pulse{to{opacity:.55}}
.gm-${id} .${p}-toast{position:absolute;left:50%;bottom:14px;transform:translate(-50%,20px);padding:9px 16px;border-radius:99px;background:rgba(10,12,28,.92);border:1px solid var(--line);font:800 13px var(--sans);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;z-index:40;max-width:92%;text-align:center}
.gm-${id} .${p}-toast.show{opacity:1;transform:translate(-50%,0)}
.gm-${id} .${p}-log{display:flex;flex-direction:column;gap:5px;overflow:auto;font:600 13px/1.4 var(--sans)}
.gm-${id} kbd{font:800 11px var(--sans);padding:1px 6px;border-radius:5px;background:var(--panel2);border:1px solid var(--line)}
@media (max-width:640px){.gm-${id} .${p}-app{border-radius:14px}}
`;

  function runTable(root, api, G) {
    const P = G.p;
    root.innerHTML = `<div class="${P}-app"><div class="${P}-menu"></div><div class="${P}-game" hidden></div><div class="${P}-pane" hidden></div><div class="${P}-toast"></div></div>`;
    const app = root.firstChild, menuEl = app.children[0], gameEl = app.children[1], paneEl = app.children[2], toastEl = app.children[3];
    const M = { mode: 'menu', eng: null, seat: 0, tok: 0, view: null, dl: 0, hooked: false, lastTick: Date.now(), room: null };
    const opts = Object.assign({}, G.defaults, api.load() || {});
    const saveOpts = () => api.save(opts);
    let ui = null, toastT = 0;

    const ctl = {
      api, opts, P,
      get mode() { return M.mode; },
      get seat() { return M.seat; },
      get online() { return M.mode === 'host' || M.mode === 'guest'; },
      get canLobby() { return M.mode === 'host'; },
      send(a) {
        if (M.mode === 'guest') { api.net.send({ t: 'a', a }); return; }
        if (!M.eng) return;
        M.eng.act(M.seat, a, true);
        push();
      },
      toast(t) {
        toastEl.textContent = t; toastEl.classList.add('show');
        clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2400);
      },
      pane(html) { paneEl.innerHTML = `<div class="${P}-box">${html}</div>`; paneEl.hidden = false; },
      closePane() { paneEl.hidden = true; paneEl.innerHTML = ''; },
      score(v) { api.score(v); },
      submit(v) { api.submit(v); }
    };

    const keep = fn => {
      const a = document.activeElement;
      let k = null, val, s0, s1;
      if (a && gameEl.contains(a) && a.dataset && a.dataset.k) { k = a.dataset.k; val = a.value; try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) {} }
      fn();
      if (k) {
        const n = gameEl.querySelector('[data-k="' + k + '"]');
        if (n) { if (val !== undefined && n.value !== val) n.value = val; n.focus({ preventScroll: true }); try { n.setSelectionRange(s0, s1); } catch (e) {} }
      }
    };
    ctl.keep = keep;

    function toMenu() {
      M.mode = 'menu'; M.eng = null; M.view = null; M.dl = 0; ui = null;
      gameEl.hidden = true; gameEl.innerHTML = ''; ctl.closePane();
      menuEl.hidden = false; menuEl.innerHTML = G.menu(opts);
      api.score(0);
    }
    function showGame() {
      menuEl.hidden = true; gameEl.hidden = false;
      if (!ui) { gameEl.innerHTML = ''; ui = G.ui(gameEl, ctl); }
    }
    function show(v) {
      M.view = v; M.dl = v.tl != null ? performance.now() + v.tl : 0;
      showGame();
      ui.update(v);
      tmTick();
    }
    const SK = 'gameplay:' + P + 'save';
    const wipe = () => { try { sessionStorage.removeItem(SK); } catch (e) {} };
    function saveHost() {
      if (M.mode !== 'host' || !M.eng) return;
      try {
        if (M.eng.s.phase === 'series') wipe();
        else sessionStorage.setItem(SK, JSON.stringify({ code: api.net.code, at: Date.now(), s: M.eng.s, names: M.eng.seats.map(x => x.name), bots: M.eng.seats.map(x => !!x.bot) }));
      } catch (e) {}
    }
    function push() {
      const e = M.eng;
      if (!e) return;
      saveHost();
      const done = e.s.phase === 'over' || e.s.phase === 'series';
      if (!done) M.told = 0;
      else if (!M.told && M.mode === 'host') {
        M.told = 1;
        const nw = (api.net.players || []).filter(p => !p.host && p.inGame === false).length;
        if (nw) ctl.toast(nw + (nw > 1 ? ' players are' : ' player is') + ' waiting. Go back to the lobby to let them in.');
      }
      e.seats.forEach((s, i) => {
        if (s.bot) return;
        if (i === M.seat) show(e.view(i));
        else if (M.mode === 'host' && s.id) api.net.sendTo(s.id, { t: 'v', v: e.view(i) });
      });
    }
    function tmTick() {
      const left = M.dl ? M.dl - performance.now() : null;
      gameEl.querySelectorAll('[data-tm]').forEach(el => {
        el.textContent = left == null ? '--' : fmtT(left);
        el.classList.toggle('low', left != null && left < 10000);
      });
    }
    function begin(seats, extra) {
      M.eng = G.create(seats, Object.assign({}, opts, extra || {}, { leader: () => (M.mode === 'host' ? api.net.leader : null) }));
      M.seat = 0; M.lastTick = Date.now();
      ui = null; gameEl.innerHTML = '';
      push();
    }
    function practice() {
      M.tok++; M.mode = 'local';
      const n = clamp(+opts.size || G.pdef, G.pmin, G.pmax);
      begin(botSeats([{ id: 'me', name: myName() }], n), { local: true });
    }
    function hostStart(r) {
      let sv = null;
      try {
        const x = JSON.parse(sessionStorage.getItem(SK) || 'null');
        if (x && x.code === api.net.code && x.s && x.names && Date.now() - x.at < 432e5 && x.s.phase !== 'series') sv = x;
      } catch (e) {}
      if (!sv) return freshStart(r);
      const used = {}, map = {};
      for (const g of r.players.slice(1)) {
        const q = sv.names.findIndex((nm, i) => i > 0 && !sv.bots[i] && !used[i] && nm === g.name);
        if (q < 0) return freshStart(r);
        used[q] = 1; map[q] = g;
      }
      const left = sv.names.filter((nm, i) => i > 0 && !sv.bots[i] && !used[i]).length;
      M.mode = 'host'; M.eng = null; M.pend = { r, sv, map }; ui = null;
      menuEl.hidden = true; gameEl.hidden = false;
      gameEl.innerHTML = `<div class="${P}-wait"><h3>Game in progress</h3><p>A saved game was found for this party.${left ? ' ' + left + ' missing player' + (left > 1 ? 's' : '') + ' will be replaced by bots.' : ''}</p><div class="${P}-wrow"><button class="${P}-btn good" data-a="resume">Resume game</button><button class="${P}-btn alt" data-a="fresh">New game</button><button class="${P}-btn alt" data-a="leave">Leave</button></div></div>`;
    }
    function resume() {
      const { r, sv, map } = M.pend || {};
      if (!sv) return;
      M.pend = null;
      const seats = sv.names.map((nm, i) => ({ id: i === 0 ? r.players[0].id : (map[i] ? map[i].id : null), name: nm, bot: i > 0 && !!sv.bots[i] }));
      M.eng = G.create(seats, Object.assign({}, opts, { local: false, bots: !!r.bots, leader: () => (M.mode === 'host' ? api.net.leader : null) }));
      const st = M.eng.s;
      Object.keys(st).forEach(k => { delete st[k]; });
      Object.assign(st, JSON.parse(JSON.stringify(sv.s)));
      M.eng.shift(Date.now() - sv.at);
      sv.names.forEach((nm, i) => { if (i > 0 && !sv.bots[i] && !map[i]) M.eng.botify(i); });
      M.seat = 0; M.lastTick = Date.now(); ui = null; gameEl.innerHTML = '';
      push();
      ctl.toast('Game resumed');
    }
    function fresh() { const p = M.pend; M.pend = null; wipe(); if (p) freshStart(p.r); }
    function freshStart(r) {
      const seats = r.players.map(p => ({ id: p.id, name: p.name, bot: false }));
      const total = r.bots ? Math.max(seats.length, Math.min(G.max, +r.size || seats.length)) : seats.length;
      const names = shuf(BOT_NAMES.filter(n => !seats.some(s => s.name === n)));
      while (seats.length < total) seats.push({ id: null, name: names.pop() || 'Bot' + seats.length, bot: true });
      M.mode = 'host';
      begin(seats, { local: false, bots: !!r.bots });
    }
    async function online() {
      const tok = ++M.tok;
      hook();
      ctl.closePane();
      M.mode = 'lobby'; M.eng = null; ui = null; gameEl.innerHTML = '';
      const r = await api.net.room(G.room(opts));
      if (!api.alive || tok !== M.tok) return;
      if (!r) { toMenu(); return; }
      M.room = r;
      if (r.role === 'host') hostStart(r);
      else {
        M.mode = 'guest'; M.eng = null; M.view = null;
        menuEl.hidden = true; gameEl.hidden = false;
        gameEl.innerHTML = `<div class="${P}-wait"><div class="spin"></div><p>Connected. Waiting for the host to deal...</p><button class="${P}-btn alt sm" data-a="leave">Leave</button></div>`;
        ui = null;
        const ask = n => api.timeout(() => {
          if (tok !== M.tok || M.mode !== 'guest' || M.view) return;
          api.net.send({ t: 'sync' });
          if (n < 20) ask(n + 1);
        }, n ? 3000 : 1200);
        ask(0);
      }
    }
    function leave() {
      M.tok++; wipe();
      try { api.net.close(); } catch (e) {}
      toMenu();
    }
    const flood = {};
    const rateOk = id => { const now = performance.now(), b = flood[id] || (flood[id] = { t: now, n: 0 }); if (now - b.t > 1000) { b.t = now; b.n = 0; } return ++b.n <= 15; };
    function hook() {
      if (M.hooked) return;
      M.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !api.alive) return;
        if (M.mode === 'host' && M.eng) {
          const i = M.eng.seats.findIndex(s => s.id === from && !s.bot);
          if (i < 0 || !rateOk(from)) return;
          if (d.t === 'sync') { api.net.sendTo(from, { t: 'v', v: M.eng.view(i) }); return; }
          if (d.t !== 'a' || !d.a || typeof d.a !== 'object') return;
          const priv = from === api.net.leader || i === 0;
          if (M.eng.act(i, d.a, priv)) push();
          else api.net.sendTo(from, { t: 'v', v: M.eng.view(i) });
        } else if (M.mode === 'guest' && d.t === 'v' && d.v) show(d.v);
      });
      api.net.on('leave', p => {
        if (M.mode !== 'host' || !M.eng || !p) return;
        const i = M.eng.seats.findIndex(s => s.id === p.id && !s.bot);
        if (i < 0) return;
        const nm = M.eng.seats[i].name;
        M.eng.botify(i);
        ctl.toast(nm + ' left. A bot takes the seat.');
        push();
      });
      api.net.on('rejoin', p => {
        if (M.mode !== 'host' || !M.eng || !p) return;
        const i = M.eng.seats.findIndex(s => s.id === p.id && !s.bot);
        if (i >= 0) api.net.sendTo(p.id, { t: 'v', v: M.eng.view(i) });
      });
      api.net.on('lobby', () => { if (M.mode === 'guest') online(); });
      api.net.on('close', reason => {
        if (M.mode !== 'guest') return;
        M.tok++; M.mode = 'closed'; M.eng = null; M.view = null; M.dl = 0;
        ctl.closePane(); toastEl.classList.remove('show');
        api.sfx('lose');
        const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
        const t = reason === 'kicked' ? 'The host removed you from the party.' : reason === 'host-left' ? 'The host ended the party.' : 'The connection to the party was lost.';
        menuEl.hidden = true; gameEl.hidden = false; ui = null;
        gameEl.innerHTML = `<div class="${P}-wait"><h3>${h}</h3><p>${t}</p><div class="${P}-wrow"><button class="${P}-btn" data-a="online">New party</button><button class="${P}-btn alt" data-a="leave">Menu</button></div></div>`;
      });
    }

    const common = {
      practice, online, resume, fresh,
      leave,
      lobby() { if (M.mode === 'host') { wipe(); online(); } },
      how() { ctl.pane(G.how + `<button class="${P}-btn" data-a="closepane">Got it</button>`); },
      closepane() { ctl.closePane(); }
    };
    api.on(app, 'click', e => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      const a = b.dataset.a;
      if (common[a]) { api.sfx('tap'); common[a](b); return; }
      if (G.acts && G.acts[a]) { api.sfx('tap'); G.acts[a]({ opts, save: saveOpts, practice, online, menu: () => { menuEl.innerHTML = G.menu(opts); } }, b); return; }
      if (ui && ui.click) ui.click(a, b, e);
    });
    api.on(app, 'change', e => {
      const o = e.target.dataset && e.target.dataset.o;
      if (o) {
        const t = e.target;
        opts[o] = t.type === 'checkbox' ? t.checked : (t.value !== '' && !isNaN(+t.value) ? +t.value : t.value);
        saveOpts();
        if (M.mode === 'menu') { menuEl.innerHTML = G.menu(opts); }
        return;
      }
      if (ui && ui.change) ui.change(e);
    });
    api.on(app, 'input', e => { if (ui && ui.input) ui.input(e); });
    api.on(app, 'keydown', e => {
      if (e.key === 'Escape' && !paneEl.hidden) { ctl.closePane(); return; }
      if (ui && ui.keydown) ui.keydown(e);
    });
    api.on(window, 'keydown', e => {
      if (M.mode === 'menu' || !ui || !ui.hotkey) return;
      if (e.target && e.target.closest && e.target.closest('input,textarea,select')) return;
      ui.hotkey(e);
    });

    api.interval(() => {
      const t = Date.now(), dt = t - M.lastTick;
      M.lastTick = t;
      if (!M.eng || M.mode === 'guest' || M.mode === 'lobby') return;
      if (M.mode === 'local' && api.paused) { M.eng.shift(dt); return; }
      if (M.eng.tick(t)) push();
    }, 250);
    api.interval(() => {
      tmTick();
      const nets = gameEl.querySelectorAll('.' + P + '-net');
      if (nets.length) {
        const on = M.mode === 'local' || api.net.connected;
        nets.forEach(n => {
          n.classList.toggle('bad', !on);
          n.lastChild.textContent = M.mode === 'local' ? 'Practice' : !on ? 'Reconnecting...' : (M.mode === 'host' ? 'Hosting' : 'Online') + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        });
      }
    }, 500);

    ctl.leave = leave; ctl.lobby = common.lobby; ctl.toMenu = toMenu;
    if (api.net.invite) online(); else toMenu();
    return { destroy() { M.tok++; } };
  }

  const waitCss = (id, p) => `
.gm-${id} .${p}-wait{min-height:min(520px,calc(100dvh - 190px));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:20px}
.gm-${id} .${p}-wait p{margin:0;font:700 15px var(--sans);color:var(--mut)}
.gm-${id} .${p}-wait h3{margin:0;font:900 26px var(--sans)}
.gm-${id} .${p}-wrow{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.gm-${id} .${p}-wait .spin{width:34px;height:34px;border-radius:50%;border:4px solid var(--line);border-top-color:var(--acc);animation:${p}-spin .8s linear infinite}
@keyframes ${p}-spin{to{transform:rotate(360deg)}}
`;
  const SF_RAW = `
Airplane|air|Pilot,Co-pilot,Flight attendant,Air marshal,Economy passenger,First class passenger,Mechanic,Nervous flyer|seat,wing,landing,turbulence,cabin,altitude,takeoff,pilot,boarding
Airport|air|Check-in agent,Security officer,Customs officer,Baggage handler,Air traffic controller,Pilot,Duty-free clerk,Stranded traveler|gate,terminal,luggage,passport,runway,flight,security,delay,boarding
Amusement Park|fun|Ride operator,Mascot,Ticket seller,Thrill seeker,Parent,Face painter,Food vendor,Lost kid|ride,roller,coaster,ticket,queue,cotton,candy,ferris,wheel,mascot
Animal Shelter|nature|Vet,Volunteer,Dog walker,Adopting family,Receptionist,Groomer,Trainer,Night keeper|dog,cat,adopt,kennel,leash,bark,volunteer,vet,rescue
Aquarium|sea|Diver,Ticket clerk,Marine biologist,School teacher,Shark feeder,Gift shop clerk,Tank cleaner,Curious kid|fish,tank,shark,glass,tunnel,water,jellyfish,feeding,tickets
Bakery|food|Head baker,Cashier,Apprentice,Delivery driver,Pastry chef,Regular customer,Food critic,Early shopper|bread,flour,oven,dough,croissant,cake,pastry,sugar,fresh
Bank|money|Teller,Manager,Security guard,Customer,Robber,Loan officer,Armored car driver,Auditor|vault,money,teller,loan,account,cash,safe,deposit,counter
Beach|nature|Lifeguard,Surfer,Sunbather,Ice cream seller,Photographer,Child with bucket,Beach volleyball player,Tourist|sand,wave,sun,towel,sea,surf,shell,sunscreen,umbrella
Bowling Alley|fun|Shoe clerk,League champion,Birthday kid,Snack bar cook,Lane mechanic,First-timer,Scorekeeper,Arcade attendant|pins,lane,strike,shoes,ball,gutter,spare,score,arcade
Casino|fun|Dealer,Gambler,Bouncer,Pit boss,Waitress,High roller,Card counter,Security officer|chips,dice,poker,slot,roulette,bet,jackpot,cards,table
Cathedral|build|Priest,Organist,Choir singer,Tourist,Pilgrim,Bell ringer,Candle seller,Groom|organ,bell,pray,altar,candle,mass,window,choir,stone,wedding
Circus Tent|fun|Ringmaster,Clown,Acrobat,Lion tamer,Juggler,Strongman,Popcorn seller,Magician|clown,trapeze,tent,lion,juggle,tightrope,popcorn,ring,act,acrobat
Construction Site|land|Foreman,Crane operator,Bricklayer,Electrician,Architect,Safety inspector,Welder,Delivery driver|crane,helmet,cement,brick,scaffold,hammer,drill,bulldozer,building
Cruise Ship|sea|Captain,Bartender,Cabin steward,Passenger,Entertainer,Chef,Lifeguard,Photographer|deck,cabin,buffet,pool,port,ocean,sail,anchor,voyage
Day Spa|nature|Masseuse,Receptionist,Manicurist,Client,Yoga teacher,Facial specialist,Sauna attendant,Owner|massage,towel,robe,sauna,relax,oil,facial,steam,candle,pool
Embassy|build|Ambassador,Diplomat,Security guard,Visa officer,Tourist,Translator,Secretary,Refugee|visa,passport,flag,ambassador,diplomat,treaty,country,passport,immunity
Escape Room|fun|Game master,Puzzle solver,Team leader,Nervous player,Clue reader,Timekeeper,Birthday guest,Actor in costume|clue,lock,puzzle,key,timer,code,door,hint,team
Farm|nature|Farmer,Shepherd,Veterinarian,Tractor driver,Milkmaid,Visiting child,Beekeeper,Fruit picker|barn,tractor,cow,hay,field,chicken,milk,corn,pig,harvest
Farmers Market|food|Cheese maker,Fruit seller,Beekeeper,Street musician,Baker,Flower seller,Bargain hunter,Market inspector|stall,fresh,vegetables,honey,basket,price,organic,crowd,sample
Fire Station|mil|Fire chief,Firefighter,Dispatcher,Paramedic,Rookie,Dalmatian owner,Cook,Mechanic|siren,hose,ladder,truck,alarm,helmet,pole,flame,rescue,hydrant
Hospital|med|Surgeon,Nurse,Patient,Anesthetist,Visitor,Receptionist,Paramedic,Pharmacist|surgery,ward,bed,doctor,nurse,emergency,bandage,ambulance,scalpel,medicine
Hotel|build|Receptionist,Bellhop,Maid,Manager,Guest,Concierge,Chef,Night guard|room,lobby,key,reception,suite,luggage,bed,elevator,checkout,minibar
Library|school|Librarian,Student,Author,Researcher,Reading child,Night janitor,Book thief,Volunteer|book,shelf,quiet,reading,card,study,novel,borrow,silence,page
Lighthouse|sea|Keeper,Painter,Tourist,Coast guard,Ship captain,Radio operator,Fisherman,Historian|light,tower,coast,rocks,beam,storm,ships,stairs,wave,harbor
Military Base|mil|Colonel,Private,Sergeant,Medic,Pilot,Cook,Spy,Radio operator|soldier,tank,uniform,barracks,rank,salute,gate,drill,march,gun
Movie Studio|fun|Director,Actor,Stuntman,Camera operator,Costume designer,Makeup artist,Producer,Extra|camera,scene,script,action,costume,set,film,lights,cut,actor
Museum|school|Curator,Guard,Tour guide,Tourist,Art student,Restorer,Thief,Child on a school trip|painting,statue,exhibit,ancient,guide,gallery,dinosaur,ticket,glass,history
Observatory|space|Astronomer,Tour guide,Night guard,Student,Telescope technician,Visiting family,Radio operator,Science journalist|telescope,stars,dome,night,planet,lens,sky,moon,mountain
Ocean Liner|sea|Captain,Radio officer,Stoker,Waiter,First class passenger,Third class passenger,Musician,Stowaway|hull,funnel,lifeboat,iceberg,deck,ocean,steam,voyage,cargo,anchor
Passenger Train|land|Conductor,Driver,Ticket inspector,Commuter,Tourist,Dining car cook,Pickpocket,Student|rail,station,ticket,platform,carriage,tunnel,whistle,track,commuter,wagon
Pirate Ship|sea|Captain,Cook,Cabin boy,Navigator,Gunner,Prisoner,Parrot keeper,Lookout|treasure,plank,cannon,flag,rum,sword,map,sail,island,parrot
Polar Station|nature|Climatologist,Doctor,Radio operator,Cook,Mechanic,Geologist,Visiting journalist,Dog handler|ice,snow,cold,research,penguin,sled,glacier,blizzard,heater,expedition
Police Station|mil|Detective,Chief,Desk officer,Suspect,Lawyer,Witness,Cadet,Forensic analyst|badge,cell,arrest,crime,handcuffs,report,interrogation,siren,evidence,detective
Restaurant|food|Chef,Waiter,Host,Dishwasher,Food critic,Customer,Sommelier,Manager|menu,table,order,tip,kitchen,bill,dinner,plate,reservation,dessert
School|school|Teacher,Principal,Student,Janitor,Cafeteria cook,Gym coach,Substitute,Parent|class,homework,bell,desk,blackboard,exam,recess,lesson,grade,playground
Science Fair|school|Judge,Nervous student,Proud parent,Science teacher,Volcano builder,Robot team captain,Reporter,Janitor|project,poster,volcano,experiment,ribbon,prize,table,robot,judge
Service Station|land|Attendant,Mechanic,Trucker,Cashier,Family on a trip,Tourist,Biker,Police officer|fuel,pump,tire,oil,petrol,truck,snacks,highway,wash,garage
Ski Resort|nature|Instructor,Snowboarder,Lift operator,Ski patrol,Beginner,Cafe owner,Photographer,Tourist|snow,lift,slope,ski,helmet,boots,chalet,mountain,avalanche,cold
Space Station|space|Commander,Engineer,Scientist,Astronaut,Doctor,Cosmonaut,Tourist,Mission controller|orbit,gravity,rocket,module,earth,float,airlock,dock,spacesuit,experiment
Submarine|sea|Captain,Sonar operator,Cook,Engineer,Torpedo officer,Navigator,Medic,Radio operator|dive,periscope,depth,torpedo,sonar,hatch,ocean,pressure,crew,silent
Summer Camp|nature|Counselor,Camper,Cook,Lifeguard,Camp director,Nurse,Bus driver,Homesick kid|tent,campfire,cabin,lake,canoe,marshmallow,hike,songs,bunk
Supermarket|shop|Cashier,Stocker,Manager,Butcher,Customer,Security guard,Bagger,Delivery driver|aisle,cart,shelf,checkout,fruit,discount,freezer,receipt,basket,groceries
Theater|fun|Actor,Director,Prompter,Stagehand,Costume designer,Critic,Usher,Spectator|stage,curtain,audience,rehearsal,seat,script,applause,play,drama,lights
University|school|Professor,Student,Dean,Librarian,Researcher,Janitor,Teaching assistant,Visiting speaker|lecture,campus,degree,exam,thesis,dorm,professor,research,diploma,classroom
Zoo|nature|Keeper,Veterinarian,Tourist,Tour guide,Child,Photographer,Souvenir seller,Escaped monkey enthusiast|cage,lion,monkey,feed,elephant,animals,ticket,tiger,giraffe,enclosure
`;
  const SF_ICONS = {
    air: '<path d="M4 30l22-4L40 8l4 2-8 18 14 2 8-6 3 2-6 10 6 10-3 2-8-6-14 2 8 18-4 2-14-18-22-4z" transform="scale(.8) translate(2 4)"/>',
    sea: '<path d="M6 36h52l-8 14H14z"/><path d="M30 8v26M30 10l16 22H30z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M4 54q7-6 14 0t14 0 14 0 14 0" fill="none" stroke="currentColor" stroke-width="3"/>',
    land: '<rect x="6" y="22" width="40" height="22" rx="4"/><rect x="46" y="30" width="12" height="14" rx="3"/><circle cx="16" cy="46" r="6"/><circle cx="46" cy="46" r="6"/>',
    build: '<path d="M6 54V26l12-8v36zM20 54V12l14-6 12 6v42zM48 54V28l10 6v20z"/><path d="M26 22h4M36 22h4M26 32h4M36 32h4M26 42h4M36 42h4" stroke="#fff" stroke-width="3" opacity=".6"/>',
    nature: '<path d="M32 6c14 8 18 20 10 30-3 4-6 5-10 6-4-1-7-2-10-6C14 26 18 14 32 6z"/><path d="M32 40v18" stroke="currentColor" stroke-width="4"/>',
    fun: '<path d="M6 30L32 8l26 22z"/><path d="M12 30h40v24H12z" opacity=".8"/><path d="M28 54V40h8v14" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>',
    food: '<path d="M10 28h44c0 14-9 22-22 22S10 42 10 28z"/><path d="M22 20c0-5 4-4 4-9M32 20c0-5 4-4 4-9M42 20c0-5 4-4 4-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    med: '<rect x="8" y="8" width="48" height="48" rx="10"/><path d="M32 18v28M18 32h28" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
    mil: '<path d="M32 4l22 8v18c0 14-9 24-22 30C19 54 10 44 10 30V12z"/><path d="M32 18l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#fff" opacity=".75"/>',
    school: '<path d="M32 8L4 22l28 14 28-14z"/><path d="M14 30v14c0 6 8 10 18 10s18-4 18-10V30l-18 9z" opacity=".8"/>',
    space: '<path d="M32 4c10 6 14 18 12 30l-6 6H26l-6-6C18 22 22 10 32 4z"/><circle cx="32" cy="24" r="5" fill="#fff" opacity=".8"/><path d="M20 38l-8 10 10-2zM44 38l8 10-10-2zM28 44h8l-4 12z" opacity=".85"/>',
    shop: '<path d="M8 20h48l-4 30H12z"/><path d="M22 20c0-8 4-12 10-12s10 4 10 12" fill="none" stroke="currentColor" stroke-width="4"/>',
    money: '<circle cx="32" cy="32" r="24"/><path d="M32 16v32M24 24h12a5 5 0 010 10H28a5 5 0 000 10h12" fill="none" stroke="#fff" stroke-width="4" opacity=".8" stroke-linecap="round"/>'
  };
  const SF_LOCS = SF_RAW.trim().split('\n').map(l => {
    const p = l.split('|');
    return { n: p[0], ic: p[1], r: p[2].split(','), kw: [...new Set(p[3].split(','))] };
  });
  const SF_HUE = { air: 205, sea: 195, land: 28, build: 265, nature: 140, fun: 330, food: 18, med: 350, mil: 215, school: 45, space: 250, shop: 160, money: 52 };
  const SF_QS = ['What do you usually do here in the morning?', 'Would you bring a child to this place?', 'What is the most annoying thing about it?', 'Do you need to dress up for it?', 'Is it better at night or during the day?', 'What kind of noise do you hear most?', 'How much does a visit cost?', 'Would you come here on your own?', 'What do you smell first when you arrive?', 'Who do you meet most often here?', 'What is the weather like for you right now?', 'What would you do if the lights went out?', 'Is it more of a job or a hobby for you?', 'What do you carry with you here?', 'Is it crowded where you are?', 'What happens if you are late?'];
  const SF_ANS_OK = ['Honestly, it is exactly what you would expect. Lots of {k} around.', 'I mostly think about the {k}, to be fair.', 'It depends on the day, but the {k} never goes away.', 'As a {r}, I would say the {k} matters most.', 'Everyone knows about the {k} here.', 'Pretty typical for a {r}. The {k} again.', 'Yes, as you would expect around here.', 'Not really, only when it gets busy.', 'It depends who you ask, but mostly yes.', 'Pretty often, honestly.'];
  const SF_ANS_SPY = ['Hard to say, it depends.', 'Same as for most people, I suppose.', 'Hmm, it varies a lot.', 'I would rather not say much about that.', 'Normal, nothing special.', 'It is a bit like you described.', 'Sometimes yes, sometimes no.', 'Pretty usual, really.'];

  function sfCreate(seats, opt) {
    const lead = i => i === 0 || (opt.leader && opt.leader() && opt.leader() === seats[i].id);
    const n = seats.length;
    const s = {
      phase: 'play', round: 0, rounds: clamp(+opt.rounds || 5, 1, 20), mins: clamp(+opt.mins || 8, 3, 15), scores: Array(n).fill(0), log: [], bag: [], loc: 0, spy: 0, roles: [], turn: null,
      rt: 0, dl: 0, tdl: 0, vote: null, result: null, acc: [], at: 0, sus: [], tally: SF_LOCS.map(() => 0), errs: {}, eid: 0, acted: 0, spyHist: [], final: null, fillQ: 0
    };
    const E = {
      seats, s,
      shift(ms) { if (s.dl) s.dl += ms; if (s.tdl) s.tdl += ms; if (s.at) s.at += ms; if (s.vote) s.vote.dl += ms; if (s.final) s.final.dl += ms; },
      botify(i) {
        seats[i].bot = true; seats[i].name = seats[i].name + ' (bot)'; s.at = Date.now() + 800;
        if (s.vote && s.vote.to !== i && s.vote.ballots[i] === undefined) s.vote.ballots[i] = null;
      }
    };
    const fail = (i, m) => { s.errs[i] = { m, id: ++s.eid }; return true; };
    const now = () => Date.now();
    const sched = (a, b) => { s.at = now() + a + rnd(b || 1); };

    function newRound() {
      s.round++;
      if (!s.bag.length) s.bag = shuf([...Array(n).keys()]);
      s.spy = s.bag.pop();
      s.loc = rnd(SF_LOCS.length);
      const roles = shuf(SF_LOCS[s.loc].r.slice());
      s.roles = seats.map((x, i) => (i === s.spy ? null : roles.pop()));
      s.log = []; s.vote = null; s.final = null; s.result = null; s.acc = Array(n).fill(0); s.sus = Array(n).fill(0); s.tally = SF_LOCS.map(() => 0);
      const first = rnd(n);
      s.turn = { by: first, to: -1, prev: -1, stage: 'ask', q: '' };
      s.rt = s.mins * 60000; s.dl = now() + s.rt; s.tdl = now() + 75000;
      s.phase = 'play';
      sched(3500, 3000);
    }
    newRound();

    function kwHits(text) {
      const w = words(text);
      return SF_LOCS.map(l => l.kw.reduce((c, k) => c + (w.includes(k) ? 1 : 0), 0));
    }
    function addText(by, text, isAnswer) {
      const h = kwHits(text);
      h.forEach((c, i) => { s.tally[i] += c; });
      if (isAnswer && by !== s.spy) {
        if (text.charAt(0) === '(') return;
        if (h[s.loc] === 0) s.sus[by] += 1; else s.sus[by] = Math.max(0, s.sus[by] - .5);
      } else if (isAnswer && by === s.spy) {
        if (text.charAt(0) !== '(' && h[s.loc] === 0) s.sus[by] += 1;
      }
    }
    function endRound(winner, how, extra) {
      const pts = Array(n).fill(0);
      let bonus = -1;
      if (winner === 'spy') pts[s.spy] = how === 'time' ? 2 : 4;
      else {
        for (let i = 0; i < n; i++) if (i !== s.spy) pts[i] = 1;
        if (extra && extra.accuser >= 0 && extra.accuser !== s.spy) { pts[extra.accuser] += 1; bonus = extra.accuser; }
      }
      pts.forEach((p, i) => { s.scores[i] += p; });
      s.result = Object.assign({ winner, how, pts, bonus }, extra || {});
      s.phase = 'over'; s.vote = null; s.final = null; s.at = 0;
    }
    function resolveVote() {
      const v = s.vote;
      const voters = seats.map((x, i) => i).filter(i => i !== v.to);
      const yes = voters.every(i => v.ballots[i] === true);
      s.log.push({ k: 'vres', by: v.by, to: v.to, ok: yes, ballots: Object.assign({}, v.ballots) });
      const pausedLeft = v.pausedLeft;
      s.vote = null;
      if (yes) {
        if (v.to === s.spy) endRound('town', 'accuse', { accuser: v.by, accused: v.to });
        else endRound('spy', 'accuse', { accuser: v.by, accused: v.to });
        return;
      }
      s.phase = 'play'; s.dl = now() + pausedLeft; s.tdl = now() + 45000; sched(2500, 2500);
    }
    function maybeFinishVote() {
      const v = s.vote;
      const voters = seats.map((x, i) => i).filter(i => i !== v.to);
      if (voters.every(i => v.ballots[i] !== undefined)) resolveVote();
    }
    function resolveFinal() {
      const f = s.final, c = Array(n).fill(0);
      Object.keys(f.ballots).forEach(k => { const t = f.ballots[k]; if (t >= 0) c[t]++; });
      const mx = Math.max(...c), top = c.map((x, i) => ({ x, i })).filter(o => o.x === mx && mx > 0);
      s.log.push({ k: 'fres', counts: c });
      if (top.length === 1 && top[0].i === s.spy) endRound('town', 'time', { accused: s.spy, accuser: -1, counts: c });
      else endRound('spy', 'time', { accused: top.length === 1 ? top[0].i : -1, counts: c });
    }
    function startFinal() {
      s.phase = 'final'; s.final = { ballots: {}, dl: now() + 50000 }; s.at = now() + 2500;
      s.log.push({ k: 'time' });
    }
    function advanceTurn(to, byWho) {
      s.turn = { by: to, to: -1, prev: byWho, stage: 'ask', q: '' };
      s.tdl = now() + 75000; sched(2500, 3500);
    }

    E.act = function (i, a, priv) {
      if (!a || typeof a.k !== 'string') return false;
      if (s.phase === 'over') {
        if (a.k === 'next' && priv) {
          if (s.round >= s.rounds) { s.phase = 'series'; return true; }
          newRound(); return true;
        }
        return false;
      }
      if (s.phase === 'series') {
        if (a.k === 'restart' && priv) { s.scores = Array(n).fill(0); s.round = 0; s.bag = []; newRound(); return true; }
        return false;
      }
      if (s.phase === 'play') {
        const T = s.turn;
        if (a.k === 'ask' && T.stage === 'ask' && T.by === i) {
          const to = a.to;
          if (!Number.isInteger(to) || to < 0 || to >= n || to === i) return fail(i, 'Pick another player to question.');
          if (to === T.prev && n > 2) return fail(i, 'No return questions: pick someone else.');
          const q = tame(String(a.q || '').trim().slice(0, 160)) || '(asked aloud)';
          T.to = to; T.q = q; T.stage = 'answer'; s.tdl = now() + 75000;
          addText(i, q, false);
          s.log.push({ k: 'q', by: i, to, q });
          sched(2000, 3000);
          return true;
        }
        if (a.k === 'answer' && T.stage === 'answer' && T.to === i) {
          const t = tame(String(a.a || '').trim().slice(0, 160)) || '(answered aloud)';
          addText(i, t, true);
          s.log.push({ k: 'a', by: i, text: t });
          advanceTurn(i, T.by);
          return true;
        }
        if (a.k === 'accuse') {
          const to = a.to;
          if (!Number.isInteger(to) || to < 0 || to >= n || to === i) return false;
          if (s.acc[i]) return fail(i, 'You already accused someone this round.');
          s.acc[i] = 1;
          const pausedLeft = Math.max(1000, s.dl - now());
          s.vote = { by: i, to, ballots: { [i]: true }, dl: now() + 40000, pausedLeft };
          s.phase = 'vote';
          s.log.push({ k: 'acc', by: i, to });
          s.at = now() + 1800;
          maybeFinishVote();
          return true;
        }
        if (a.k === 'guess' && i === s.spy) {
          const l = a.loc;
          if (!Number.isInteger(l) || l < 0 || l >= SF_LOCS.length) return false;
          s.log.push({ k: 'sg', by: i, loc: l });
          if (l === s.loc) endRound('spy', 'guess', { guess: l });
          else endRound('town', 'badguess', { guess: l, accuser: -1 });
          return true;
        }
        return false;
      }
      if (s.phase === 'vote') {
        const v = s.vote;
        if (a.k === 'vote' && i !== v.to && v.ballots[i] === undefined) {
          v.ballots[i] = !!a.yes;
          if (!a.yes) { resolveVote(); return true; }
          maybeFinishVote();
          return true;
        }
        return false;
      }
      if (s.phase === 'final') {
        if (a.k === 'fvote' && Number.isInteger(a.to) && a.to >= 0 && a.to < n && a.to !== i && s.final.ballots[i] === undefined) {
          s.final.ballots[i] = a.to;
          if (Object.keys(s.final.ballots).length >= n) resolveFinal();
          return true;
        }
        return false;
      }
      return false;
    };

    function botAnswer(b) {
      const l = SF_LOCS[s.loc];
      if (b === s.spy) {
        const heard = [];
        s.log.forEach(e => { if (e.k === 'a' || e.k === 'q') heard.push(...words(e.text || e.q)); });
        const cands = SF_LOCS.map((x, i) => ({ i, c: s.tally[i] })).sort((p, q) => q.c - p.c);
        const kws = cands[0] && cands[0].c > 0 ? SF_LOCS[cands[0].i].kw.filter(k => heard.includes(k)) : [];
        if (kws.length && Math.random() < .55) return `Well, ${pick(kws)} is part of it, I would say.`;
        return pick(SF_ANS_SPY);
      }
      return pick(SF_ANS_OK).replace('{k}', pick(l.kw)).replace('{r}', s.roles[b].toLowerCase());
    }
    function botGuess() {
      const c = SF_LOCS.map((x, i) => ({ i, c: s.tally[i] })).sort((p, q) => q.c - p.c);
      return c[0].c > 0 ? { i: c[0].i, c: c[0].c, m: c[0].c - c[1].c } : null;
    }
    function botSuspect(b) {
      const cands = seats.map((x, i) => ({ i, v: s.sus[i] + Math.random() * .6 })).filter(o => o.i !== b).sort((p, q) => q.v - p.v);
      return cands[0];
    }

    E.tick = function (t) {
      if (s.phase === 'over' || s.phase === 'series') return false;
      if (s.phase === 'play') {
        if (t >= s.dl) { startFinal(); return true; }
        const T = s.turn;
        if (t >= s.tdl && !seats[T.stage === 'ask' ? T.by : T.to].bot) {
          if (T.stage === 'ask') {
            const who = T.by;
            s.log.push({ k: 'skip', by: who });
            const opts = seats.map((x, i) => i).filter(i => i !== who && i !== T.prev);
            advanceTurn((opts.length ? pick(opts) : (who + 1) % n), who);
          } else {
            s.log.push({ k: 'a', by: T.to, text: '(no answer)' });
            advanceTurn(T.to, T.by);
          }
          return true;
        }
        if (t < s.at) return false;
        if (s.spy >= 0 && seats[s.spy].bot) {
          const g = botGuess();
          const left = s.dl - t;
          if (g && ((g.c >= 4 && g.m >= 2 && s.log.filter(e => e.k === 'a').length >= n + 2 && Math.random() < .05) || (left < 40000 && g.c >= 1))) {
            s.log.push({ k: 'sg', by: s.spy, loc: g.i });
            if (g.i === s.loc) endRound('spy', 'guess', { guess: g.i }); else endRound('town', 'badguess', { guess: g.i, accuser: -1 });
            return true;
          }
        }
        const bots = seats.map((x, i) => i).filter(i => seats[i].bot && i !== s.spy);
        if (bots.length && s.log.filter(e => e.k === 'a').length >= 6 && Math.random() < .045) {
          const b = pick(bots);
          if (!s.acc[b]) {
            const sus = botSuspect(b);
            if (sus && sus.i !== b && s.sus[sus.i] >= 2) {
              s.acc[b] = 1;
              const pausedLeft = Math.max(1000, s.dl - t);
              s.vote = { by: b, to: sus.i, ballots: { [b]: true }, dl: t + 40000, pausedLeft };
              s.phase = 'vote'; s.log.push({ k: 'acc', by: b, to: sus.i }); s.at = t + 1800;
              return true;
            }
          }
        }
        if (T.stage === 'ask' && seats[T.by].bot) {
          const opts = seats.map((x, i) => i).filter(i => i !== T.by && (i !== T.prev || n <= 2));
          const to = pick(opts);
          const q = pick(SF_QS);
          T.to = to; T.q = q; T.stage = 'answer'; s.tdl = t + 75000;
          addText(T.by, q, false);
          s.log.push({ k: 'q', by: T.by, to, q });
          sched(2200, 3000);
          return true;
        }
        if (T.stage === 'answer' && seats[T.to].bot) {
          const text = botAnswer(T.to);
          addText(T.to, text, true);
          s.log.push({ k: 'a', by: T.to, text });
          advanceTurn(T.to, T.by);
          return true;
        }
        return false;
      }
      if (s.phase === 'vote') {
        const v = s.vote;
        if (t >= v.dl) {
          seats.forEach((x, i) => { if (i !== v.to && v.ballots[i] === undefined) v.ballots[i] = false; });
          resolveVote();
          return true;
        }
        if (t < s.at) return false;
        const pend = seats.map((x, i) => i).filter(i => i !== v.to && v.ballots[i] === undefined && seats[i].bot);
        if (!pend.length) return false;
        const b = pend[0];
        let yes;
        if (b === s.spy) yes = v.to !== s.spy ? Math.random() < .5 : false;
        else {
          const mx = Math.max(...s.sus.filter((x, i) => i !== b));
          yes = s.sus[v.to] >= Math.max(1, mx - .01) && s.sus[v.to] >= 1 ? true : Math.random() < .12;
        }
        v.ballots[b] = yes;
        if (!yes) { resolveVote(); return true; }
        maybeFinishVote();
        s.at = t + 1200 + rnd(1500);
        return true;
      }
      if (s.phase === 'final') {
        const f = s.final;
        if (t >= f.dl) { resolveFinal(); return true; }
        if (t < s.at) return false;
        const pend = seats.map((x, i) => i).filter(i => seats[i].bot && f.ballots[i] === undefined);
        if (pend.length) {
          const b = pend[0];
          let to;
          if (b === s.spy) to = pick(seats.map((x, i) => i).filter(i => i !== b));
          else to = botSuspect(b).i;
          f.ballots[b] = to;
          s.at = t + 900 + rnd(1200);
          if (Object.keys(f.ballots).length >= n) resolveFinal();
          return true;
        }
        return false;
      }
      return false;
    };

    E.view = function (i) {
      const v = { g: 'sf', phase: s.phase, me: i, lead: lead(i), round: s.round, rounds: s.rounds, scores: s.scores, err: s.errs[i] || null, n };
      v.players = seats.map((x, j) => ({ n: x.name, bot: x.bot, you: j === i, acc: !!s.acc[j], lead: lead(j) }));
      v.isSpy = i === s.spy;
      if (!v.isSpy) { v.loc = s.loc; v.role = s.roles[i]; }
      v.turn = s.turn; v.log = s.log.slice(-60);
      v.locs = SF_LOCS.map(l => l.n);
      v.rt = Math.max(0, s.phase === 'play' ? s.dl - now() : s.vote ? s.vote.pausedLeft : s.phase === 'final' ? 0 : 0);
      if (s.phase === 'play') v.tl = Math.max(0, s.dl - now());
      if (s.phase === 'vote') { v.tl = Math.max(0, s.vote.dl - now()); v.vote = { by: s.vote.by, to: s.vote.to, ballots: s.vote.ballots, mine: s.vote.ballots[i] }; }
      if (s.phase === 'final') { v.tl = Math.max(0, s.final.dl - now()); v.fv = s.final.ballots[i] === undefined ? -1 : s.final.ballots[i]; v.fvoted = Object.keys(s.final.ballots).map(Number); }
      if (s.phase === 'over' || s.phase === 'series') {
        v.result = s.result; v.spy = s.spy; v.loc = s.loc; v.roles = s.roles; v.locName = SF_LOCS[s.loc].n;
        v.guessName = s.result && s.result.guess !== undefined ? SF_LOCS[s.result.guess].n : null;
      }
      return v;
    };
    return E;
  }
  const SF_HOW = `<p class="k">Spyfall</p><h3>How to play</h3>
<ul>
<li><b>Everyone except one player knows the secret location</b> and gets a role there. One player is the <b>spy</b> and knows nothing.</li>
<li>On your turn, <b>question another player</b> about the place. They answer, then it is their turn to question someone. No return questions: you cannot question the player who just questioned you.</li>
<li>Type your question and answer, or ask aloud and just press the button. Answers must be vague enough that the spy cannot work out the place, but clear enough that the others trust you.</li>
<li><b>Accuse</b> a player at any time (once per round). Everyone else must agree, so the vote is unanimous. If the accused is the spy, the group wins. If not, the spy wins.</li>
<li>The spy can <b>guess the location</b> at any time. Right: the spy wins. Wrong: the group wins.</li>
<li>If the timer runs out, everybody votes for the suspected spy. The spy wins unless the vote clearly lands on them.</li>
<li><b>Points:</b> spy wins 4 (2 if time ran out); group wins give each non-spy 1, plus 1 more to the player whose accusation was right.</li>
</ul>`;

  function sfMenu(o) {
    return `<h2>Spyfall</h2>
<p class="sub">One of you is the spy and does not know where you are. Ask clever questions, spot the liar, or bluff your way out.</p>
<div class="sf-card"><h4>3 to 8 players</h4>
<button class="sf-btn wide" data-a="online">Play online</button>
<button class="sf-btn alt wide" data-a="practice">Practice with bots</button>
<div class="sf-row"><span>Practice players (you + bots)</span><select class="sf-in" data-o="size">${[3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${(+o.size || 5) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
<div class="sf-row"><span>Round length</span><select class="sf-in" data-o="mins">${[4, 6, 8, 10].map(n => `<option value="${n}"${(+o.mins || 8) === n ? ' selected' : ''}>${n} min</option>`).join('')}</select></div>
<div class="sf-row"><span>Rounds</span><select class="sf-in" data-o="rounds">${[1, 3, 5, 8].map(n => `<option value="${n}"${(+o.rounds || 5) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>
<button class="sf-btn alt sm" data-a="how">How to play</button>`;
  }

  function sfUi(el, ctl) {
    const api = ctl.api;
    el.innerHTML = `<div class="sf-top"><span class="sf-chip on">SPYFALL</span><span class="sf-chip sf-rd"></span><span class="grow"></span><span class="sf-tm" data-tm>--</span><span class="grow"></span><span class="sf-net"><i></i><span>Practice</span></span><button class="sf-btn alt sm" data-a="how">Rules</button><button class="sf-btn alt sm" data-a="leave">Menu</button></div>
<div class="sf-stage"><div class="sf-left"></div><div class="sf-right"></div></div><div class="sf-over" hidden></div>`;
    const leftEl = el.querySelector('.sf-left'), rightEl = el.querySelector('.sf-right'), rdEl = el.querySelector('.sf-rd'), overEl = el.querySelector('.sf-over'), stageEl = el.querySelector('.sf-stage');
    let V = null, prev = null, lastErr = 0, struck = new Set(), draft = { to: -1, q: '', a: '', hide: false, guessing: false }, total = 0, counted = '';

    const nm = (v, i) => (i >= 0 && v.players[i] ? v.players[i].n : '?');
    const locIcon = (name, i) => {
      const L = SF_LOCS[i];
      return `<svg viewBox="0 0 64 64" fill="currentColor">${SF_ICONS[L.ic]}</svg>`;
    };
    function locGrid(v) {
      return `<div class="sf-locs${draft.guessing ? ' guess' : ''}">${SF_LOCS.map((L, i) => `<button class="sf-loc${struck.has(i) ? ' x' : ''}${v.phase === 'over' && v.loc === i ? ' hit' : ''}" style="--h:${SF_HUE[L.ic]}" data-a="loc" data-i="${i}">${locIcon(L.n, i)}<span>${esc(L.n)}</span></button>`).join('')}</div>`;
    }
    function myCard(v) {
      if (v.isSpy) return `<div class="sf-me spy"><small>YOUR CARD</small><b>You are the SPY</b><span>You do not know the location. Listen, bluff, and guess before the others catch you.</span></div>`;
      if (draft.hide) return `<div class="sf-me"><small>YOUR CARD</small><b>Hidden</b><button class="sf-btn alt sm" data-a="peek">Show card</button></div>`;
      const L = SF_LOCS[v.loc];
      return `<div class="sf-me" style="--h:${SF_HUE[L.ic]}"><small>YOUR CARD</small><div class="sf-ml"><span class="ic">${locIcon(L.n, v.loc)}</span><b>${esc(L.n)}</b></div><span>Your role: <b>${esc(v.role)}</b></span><button class="sf-btn alt sm" data-a="peek">Hide card</button></div>`;
    }
    function logHtml(v) {
      const rows = [];
      v.log.slice().reverse().forEach(e => {
        if (e.k === 'q') rows.push(`<div class="lg q"><b>${esc(nm(v, e.by))}</b> asks <b>${esc(nm(v, e.to))}</b>: ${esc(e.q)}</div>`);
        else if (e.k === 'a') rows.push(`<div class="lg a"><b>${esc(nm(v, e.by))}</b>: ${esc(e.text)}</div>`);
        else if (e.k === 'acc') rows.push(`<div class="lg w"><b>${esc(nm(v, e.by))}</b> accuses <b>${esc(nm(v, e.to))}</b>!</div>`);
        else if (e.k === 'vres') rows.push(`<div class="lg w">Vote on ${esc(nm(v, e.to))}: ${e.ok ? 'unanimous' : 'not unanimous'}.</div>`);
        else if (e.k === 'skip') rows.push(`<div class="lg dim">${esc(nm(v, e.by))} ran out of time. Turn skipped.</div>`);
        else if (e.k === 'sg') rows.push(`<div class="lg w"><b>${esc(nm(v, e.by))}</b> reveals: <b>I am the spy</b>. Guess: ${esc(v.locs[e.loc])}</div>`);
        else if (e.k === 'time') rows.push('<div class="lg w">Time is up!</div>');
      });
      return rows.join('') || '<div class="lg dim">The first question is coming...</div>';
    }
    function turnPanel(v) {
      const T = v.turn, myTurnAsk = T.stage === 'ask' && T.by === v.me, myAns = T.stage === 'answer' && T.to === v.me;
      let h = '';
      if (v.phase === 'play') {
        if (myTurnAsk) {
          const opts = v.players.map((p, i) => ({ p, i })).filter(x => x.i !== v.me && x.i !== T.prev);
          h = `<div class="sf-turn mine"><b>Your turn: question someone</b><div class="sf-form"><select class="sf-in" data-k="to">${opts.map(x => `<option value="${x.i}"${draft.to === x.i ? ' selected' : ''}>${esc(x.p.n)}</option>`).join('')}</select><input class="sf-in" data-k="q" maxlength="160" placeholder="Your question (or ask aloud)" autocomplete="off" value="${esc(draft.q)}"><button class="sf-btn alt sm" data-a="rq" title="Random question">Idea</button><button class="sf-btn good" data-a="ask">Ask</button></div></div>`;
        } else if (myAns) {
          h = `<div class="sf-turn mine"><b>${esc(nm(v, T.by))} asks you</b><p class="sf-q">${esc(T.q)}</p><div class="sf-form"><input class="sf-in" data-k="a" maxlength="160" placeholder="Your answer (or answer aloud)" autocomplete="off" value="${esc(draft.a)}"><button class="sf-btn good" data-a="answer">Answer</button></div></div>`;
        } else if (T.stage === 'ask') h = `<div class="sf-turn"><b>${esc(nm(v, T.by))}</b> is choosing who to question...</div>`;
        else h = `<div class="sf-turn"><b>${esc(nm(v, T.by))}</b> asks <b>${esc(nm(v, T.to))}</b><p class="sf-q">${esc(T.q)}</p></div>`;
      } else if (v.phase === 'vote') {
        const vt = v.vote, elig = v.me !== vt.to && vt.mine === undefined;
        const bl = v.players.map((p, i) => i !== vt.to ? `<span class="sf-b ${vt.ballots[i] === undefined ? '' : vt.ballots[i] ? 'y' : 'n'}">${esc(p.n)} ${vt.ballots[i] === undefined ? '...' : vt.ballots[i] ? 'yes' : 'no'}</span>` : '').join('');
        h = `<div class="sf-turn vote"><b>${esc(nm(v, vt.by))} accuses ${esc(nm(v, vt.to))}!</b><p class="sf-q">Everyone except ${esc(nm(v, vt.to))} must agree. Is ${esc(nm(v, vt.to))} the spy?</p><div class="sf-ballots">${bl}</div>${elig ? '<div class="sf-form"><button class="sf-btn good" data-a="vote" data-y="1">Yes, the spy</button><button class="sf-btn warn" data-a="vote" data-y="0">No</button></div>' : v.me === vt.to ? '<p class="sf-q">The others are voting on you...</p>' : '<p class="sf-q">Your vote is in.</p>'}</div>`;
      } else if (v.phase === 'final') {
        h = `<div class="sf-turn vote"><b>Time is up! Vote for the spy</b><p class="sf-q">Whoever gets the most votes is accused. If it is not the spy, the spy wins.</p>${v.fv < 0 ? `<div class="sf-form wrap">${v.players.map((p, i) => i !== v.me ? `<button class="sf-btn alt" data-a="fvote" data-i="${i}">${esc(p.n)}</button>` : '').join('')}</div>` : `<p class="sf-q">You voted for <b>${esc(nm(v, v.fv))}</b>. Waiting for the others (${v.fvoted.length}/${v.n})...</p>`}</div>`;
      }
      return h;
    }
    function playersHtml(v) {
      const T = v.turn;
      return `<div class="sf-pl">${v.players.map((p, i) => {
        const tags = v.phase === 'play' ? (T.stage === 'ask' && T.by === i ? '<em>asking</em>' : T.stage === 'answer' && T.to === i ? '<em class="b">answering</em>' : '') : '';
        const can = v.phase === 'play' && i !== v.me && !v.players[v.me].acc;
        return `<div class="sf-p${p.you ? ' you' : ''}">${avatar(p.n, i, p.bot)}<span class="nmw"><span class="nm">${esc(p.n)}${p.you ? ' (you)' : ''}</span>${tags}</span><span class="sc">${v.scores[i]}</span>${can ? `<button class="sf-btn sm warn" data-a="accuse" data-i="${i}">Accuse</button>` : ''}</div>`;
      }).join('')}</div>`;
    }
    function renderOver(v) {
      const R = v.result, spyName = nm(v, v.spy);
      const win = v.phase === 'series' ? false : (R.winner === 'spy') === v.isSpy;
      let head, why;
      if (R.how === 'guess') { head = 'The spy found the location'; why = `${spyName} guessed ${v.guessName} correctly.`; }
      else if (R.how === 'badguess') { head = 'The spy guessed wrong'; why = `${spyName} guessed ${v.guessName}. It was ${v.locName}.`; }
      else if (R.how === 'accuse') { head = R.winner === 'town' ? 'The spy was caught!' : 'Wrong accusation'; why = R.winner === 'town' ? `${nm(v, R.accused)} was the spy.` : `${nm(v, R.accused)} was innocent. The spy was ${spyName}.`; }
      else { head = R.winner === 'town' ? 'The vote found the spy!' : 'The spy got away'; why = R.winner === 'town' ? `${spyName} was the spy.` : `The spy was ${spyName}.`; }
      const rows = v.players.map((p, i) => ({ p, i })).sort((a, b) => v.scores[b.i] - v.scores[a.i]);
      if (v.phase === 'series') {
        const top = Math.max(...v.scores);
        overEl.innerHTML = `<div class="sf-box"><p class="k">Final standings</p><h3>${rows.filter(r => v.scores[r.i] === top).map(r => esc(r.p.n)).join(' & ')} win${rows.filter(r => v.scores[r.i] === top).length > 1 ? '' : 's'}!</h3><div class="sf-score">${rows.map(r => `<div class="${v.scores[r.i] === top ? 'top' : ''}">${avatar(r.p.n, r.i, r.p.bot)}<span class="nm">${esc(r.p.n)}</span><b>${v.scores[r.i]}</b></div>`).join('')}</div><div class="sf-orow">${v.lead ? '<button class="sf-btn good" data-a="restart">Play again</button>' : '<span class="sf-hint">Waiting for the host...</span>'}${ctl.canLobby ? '<button class="sf-btn alt" data-a="lobby">Back to lobby</button>' : ''}</div></div>`;
        return;
      }
      overEl.innerHTML = `<div class="sf-box"><p class="k">Round ${v.round} of ${v.rounds} · ${esc(v.locName)}</p><h3 class="${win ? 'w' : 'l'}">${esc(head)}</h3><p>${esc(why)}</p>
<div class="sf-roles">${v.players.map((p, i) => `<div class="${i === v.spy ? 'spy' : ''}">${avatar(p.n, i, p.bot)}<span class="nm">${esc(p.n)}</span><em>${i === v.spy ? 'SPY' : esc(v.roles[i])}</em><b>${R.pts[i] ? '+' + R.pts[i] : ''}</b></div>`).join('')}</div>
<div class="sf-orow">${v.lead ? `<button class="sf-btn good" data-a="next">${v.round >= v.rounds ? 'Final results' : 'Next round'}</button>` : '<span class="sf-hint">Waiting for the host...</span>'}</div></div>`;
    }

    return {
      update(v) {
        V = v;
        if (v.err && v.err.id !== lastErr) { lastErr = v.err.id; ctl.toast(v.err.m); api.sfx('bad'); }
        if (prev && prev.round !== v.round) { struck = new Set(); draft.guessing = false; draft.q = ''; draft.a = ''; }
        ctl.keep(() => {
          rdEl.textContent = `Round ${v.round}/${v.rounds}`;
          const over = v.phase === 'over' || v.phase === 'series';
          overEl.hidden = !over;
          if (over) renderOver(v);
          el.querySelector('.sf-top').classList.toggle('paused', v.phase !== 'play');
          leftEl.innerHTML = myCard(v) + `<div class="sf-turnbox">${turnPanel(v)}</div>` + `<div class="sf-lgt">Questions and answers</div><div class="sf-log">${logHtml(v)}</div>`;
          rightEl.innerHTML = `<div class="sf-lgt">Players${v.phase === 'play' ? '' : ''}</div>${playersHtml(v)}<div class="sf-lgt">Locations <span class="sf-hint">${v.isSpy ? (draft.guessing ? 'Tap the location to guess' : 'Tap to strike out') : 'Tap to strike out'}</span></div>${v.isSpy && v.phase === 'play' ? `<button class="sf-btn ${draft.guessing ? 'warn' : 'alt'} sm" data-a="gmode">${draft.guessing ? 'Cancel guess' : 'I know the location!'}</button>` : ''}${locGrid(v)}`;
          stageEl.classList.toggle('dim', over);
        });
        if ((v.phase === 'over' || v.phase === 'series') && (!prev || prev.phase !== v.phase)) { try { overEl.firstChild.scrollIntoView({ block: 'center' }); } catch (e) {} }
        if (v.phase === 'play' && prev && v.log.length > prev.log.length) api.sfx('pop');
        if (v.phase === 'vote' && (!prev || prev.phase !== 'vote')) api.sfx('bad');
        if ((v.phase === 'over' || v.phase === 'series') && (!prev || (prev.phase !== v.phase))) {
          if (v.phase === 'over') {
            const win = (v.result.winner === 'spy') === v.isSpy;
            api.sfx(win ? 'win' : 'lose');
            const key = v.round + ':' + v.result.how;
            if (counted !== key) { counted = key; total += v.result.pts[v.me] || 0; ctl.score(total); ctl.submit(total); }
          }
        }
        prev = v;
      },
      input(e) {
        const k = e.target.dataset && e.target.dataset.k;
        if (k === 'q') draft.q = e.target.value;
        else if (k === 'a') draft.a = e.target.value;
      },
      change(e) { if (e.target.dataset && e.target.dataset.k === 'to') draft.to = +e.target.value; },
      keydown(e) {
        const k = e.target.dataset && e.target.dataset.k;
        if (e.key === 'Enter' && (k === 'q' || k === 'a')) { e.preventDefault(); this.click(k === 'q' ? 'ask' : 'answer'); }
      },
      click(a, b) {
        if (!V) return;
        const v = V;
        if (a === 'ask') {
          const sel = leftEl.querySelector('[data-k="to"]');
          const to = sel ? +sel.value : draft.to;
          ctl.send({ k: 'ask', to, q: draft.q });
          draft.q = ''; draft.to = -1;
        } else if (a === 'answer') { ctl.send({ k: 'answer', a: draft.a }); draft.a = ''; }
        else if (a === 'rq') { draft.q = pick(SF_QS); const i = leftEl.querySelector('[data-k="q"]'); if (i) { i.value = draft.q; i.focus(); } }
        else if (a === 'peek') { draft.hide = !draft.hide; this.update(v); }
        else if (a === 'accuse') {
          const i = +b.dataset.i;
          ctl.pane(`<p class="k">Accusation</p><h3>Accuse ${esc(nm(v, i))}?</h3><p>Everybody else must vote. If all agree and ${esc(nm(v, i))} is not the spy, the spy wins. You can accuse only once per round.</p><div class="sf-orow"><button class="sf-btn warn" data-a="doacc" data-i="${i}">Accuse</button><button class="sf-btn alt" data-a="closepane">Cancel</button></div>`);
        } else if (a === 'doacc') { ctl.closePane(); ctl.send({ k: 'accuse', to: +b.dataset.i }); }
        else if (a === 'vote') ctl.send({ k: 'vote', yes: b.dataset.y === '1' });
        else if (a === 'fvote') ctl.send({ k: 'fvote', to: +b.dataset.i });
        else if (a === 'gmode') { draft.guessing = !draft.guessing; this.update(v); }
        else if (a === 'loc') {
          const i = +b.dataset.i;
          if (v.isSpy && draft.guessing && v.phase === 'play') {
            ctl.pane(`<p class="k">Final answer</p><h3>Is it the ${esc(v.locs[i])}?</h3><p>If you are right, you win the round. If you are wrong, the group wins.</p><div class="sf-orow"><button class="sf-btn good" data-a="doguess" data-i="${i}">Yes, ${esc(v.locs[i])}</button><button class="sf-btn alt" data-a="closepane">Cancel</button></div>`);
          } else { if (struck.has(i)) struck.delete(i); else struck.add(i); b.classList.toggle('x', struck.has(i)); }
        } else if (a === 'doguess') { ctl.closePane(); draft.guessing = false; ctl.send({ k: 'guess', loc: +b.dataset.i }); }
        else if (a === 'next') ctl.send({ k: 'next' });
        else if (a === 'restart') ctl.send({ k: 'restart' });
        else if (a === 'lobby') ctl.lobby();
      }
    };
  }

  const sfCss = `
.gm-spyfall{--bg1:#0d0c14;--bg2:#272340;--panel:rgba(255,255,255,.06);--panel2:rgba(255,255,255,.11);--ink:#f1eee6;--mut:#a7a4b8;--line:rgba(255,255,255,.13);--acc:#f2a900;--acc-ink:#241800}
.gm-spyfall .sf-menu h2{letter-spacing:.02em;color:var(--acc);text-shadow:0 3px 0 rgba(0,0,0,.4)}
.gm-spyfall .sf-top .sf-tm{font-size:26px}
.gm-spyfall .sf-top.paused .sf-tm{opacity:.55}
.gm-spyfall .sf-stage{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:12px;padding:12px}
.gm-spyfall .sf-stage.dim{opacity:.35;pointer-events:none}
.gm-spyfall .sf-left,.gm-spyfall .sf-right{display:flex;flex-direction:column;gap:9px;min-width:0}
.gm-spyfall .sf-me{border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;background:linear-gradient(135deg,hsl(var(--h,40) 45% 30%),hsl(var(--h,40) 40% 18%));border:2px solid hsl(var(--h,40) 55% 50%/.55)}
.gm-spyfall .sf-me small{font:900 10px var(--sans);letter-spacing:.14em;color:rgba(255,255,255,.7)}
.gm-spyfall .sf-me b{font:900 24px/1.1 var(--sans)}
.gm-spyfall .sf-me span{font:700 14px/1.4 var(--sans);color:rgba(255,255,255,.9)}
.gm-spyfall .sf-me .sf-btn{align-self:flex-start}
.gm-spyfall .sf-me .sf-ml{display:flex;align-items:center;gap:10px}
.gm-spyfall .sf-me .ic{width:38px;height:38px;color:hsl(var(--h,40) 80% 75%);display:grid}
.gm-spyfall .sf-me.spy{background:linear-gradient(135deg,#5a1530,#220a15);border-color:#ff5a7a}
.gm-spyfall .sf-me.spy b{color:#ff8aa0}
.gm-spyfall .sf-turnbox{min-height:20px}
.gm-spyfall .sf-turn{border-radius:14px;padding:11px 13px;background:var(--panel2);display:block;font:700 14px/1.4 var(--sans)}
.gm-spyfall .sf-turn>*+*{margin-top:7px}
.gm-spyfall .sf-turn.mine{background:linear-gradient(#3a3050,#2a2340);box-shadow:inset 0 0 0 2px var(--acc)}
.gm-spyfall .sf-turn.vote{box-shadow:inset 0 0 0 2px #ff6b5a;background:linear-gradient(#3b2030,#2a1523)}
.gm-spyfall .sf-q{margin:0;font:700 15px/1.4 var(--sans);color:var(--ink);font-style:italic}
.gm-spyfall .sf-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.gm-spyfall .sf-form.wrap{justify-content:center}
.gm-spyfall .sf-form .sf-in{flex:1 1 150px}
.gm-spyfall .sf-form select.sf-in{flex:0 0 130px}
.gm-spyfall .sf-ballots{display:flex;gap:6px;flex-wrap:wrap}
.gm-spyfall .sf-b{padding:3px 9px;border-radius:99px;background:rgba(255,255,255,.1);font:800 12px var(--sans)}
.gm-spyfall .sf-b.y{background:#2f9e5b}
.gm-spyfall .sf-b.n{background:#d6453d}
.gm-spyfall .sf-lgt{font:900 11px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--mut);display:flex;gap:8px;align-items:center}
.gm-spyfall .sf-hint{font:700 11px var(--sans);letter-spacing:0;text-transform:none;color:var(--mut)}
.gm-spyfall .sf-log{display:flex;flex-direction:column;gap:4px;max-height:260px;overflow:auto;font:600 13px/1.4 var(--sans)}
.gm-spyfall .lg{padding:5px 9px;border-radius:9px;background:var(--panel)}
.gm-spyfall .lg.q{border-left:3px solid #6aa7ff}
.gm-spyfall .lg.a{border-left:3px solid var(--acc);margin-left:14px}
.gm-spyfall .lg.w{border-left:3px solid #ff6b5a;background:rgba(255,107,90,.12)}
.gm-spyfall .lg.dim{opacity:.55}
.gm-spyfall .sf-pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}
.gm-spyfall .sf-p{display:flex;align-items:center;gap:7px;padding:5px 8px;border-radius:11px;background:var(--panel);font:800 13.5px var(--sans);min-width:0}
.gm-spyfall .sf-p.you{box-shadow:inset 0 0 0 2px var(--acc)}
.gm-spyfall .sf-p .nmw{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.gm-spyfall .sf-p .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-spyfall .sf-p .sf-btn.sm{min-height:30px;padding:0 10px;font-size:12px}
.gm-spyfall .sf-p em{font:900 9px var(--sans);font-style:normal;padding:2px 6px;border-radius:6px;background:var(--acc);color:#241800;text-transform:uppercase;letter-spacing:.05em}
.gm-spyfall .sf-p em.b{background:#6aa7ff}
.gm-spyfall .sf-p .sc{font:900 15px var(--sans);color:var(--acc);min-width:16px;text-align:right}
.gm-spyfall .sf-locs{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:5px}
.gm-spyfall .sf-loc{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 3px 5px;border-radius:10px;border:1px solid var(--line);background:linear-gradient(hsl(var(--h) 30% 24%),hsl(var(--h) 28% 16%));color:hsl(var(--h) 70% 80%);cursor:pointer;min-height:62px}
.gm-spyfall .sf-loc svg{width:22px;height:22px}
.gm-spyfall .sf-loc span{font:800 10.5px/1.15 var(--sans);color:var(--ink);text-align:center}
.gm-spyfall .sf-loc.x{opacity:.3;text-decoration:line-through}
.gm-spyfall .sf-loc.hit{box-shadow:0 0 0 2px var(--acc);opacity:1}
.gm-spyfall .sf-locs.guess .sf-loc{animation:sf-wob .9s infinite alternate;border-color:#ff6b5a}
@keyframes sf-wob{to{transform:rotate(-1.5deg) scale(1.03)}}
.gm-spyfall .sf-over{position:absolute;inset:0;z-index:25;display:flex;align-items:flex-start;justify-content:center;padding:14px;background:rgba(6,6,16,.78);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);overflow:auto}
.gm-spyfall .sf-box{width:100%;max-width:560px;margin:0 auto;position:sticky;top:14px;background:var(--bg2);border:1px solid var(--line);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.5);animation:sf-in .35s cubic-bezier(.2,1.3,.4,1)}
@keyframes sf-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
.gm-spyfall .sf-box h3{margin:0;font:900 26px var(--sans)}
.gm-spyfall .sf-box h3.w{color:#6be39a}
.gm-spyfall .sf-box h3.l{color:#ff8a7a}
.gm-spyfall .sf-box p{margin:0;font:600 14px/1.5 var(--sans)}
.gm-spyfall .sf-box .k{font:900 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--acc)}
.gm-spyfall .sf-roles,.gm-spyfall .sf-score{display:flex;flex-direction:column;gap:5px}
.gm-spyfall .sf-roles>div,.gm-spyfall .sf-score>div{display:flex;align-items:center;gap:8px;padding:5px 9px;border-radius:11px;background:var(--panel);font:800 13.5px var(--sans)}
.gm-spyfall .sf-roles .spy{background:rgba(255,90,122,.2);box-shadow:inset 0 0 0 2px #ff5a7a}
.gm-spyfall .sf-score .top{box-shadow:inset 0 0 0 2px var(--acc)}
.gm-spyfall .sf-roles .nm,.gm-spyfall .sf-score .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-spyfall .sf-roles em{font:700 12px var(--sans);font-style:normal;color:var(--mut)}
.gm-spyfall .sf-roles b,.gm-spyfall .sf-score b{font:900 15px var(--sans);color:var(--acc);min-width:24px;text-align:right}
.gm-spyfall .sf-orow{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
@media (max-width:760px){
.gm-spyfall .sf-stage{grid-template-columns:minmax(0,1fr);padding:8px}
.gm-spyfall .sf-log{max-height:180px}
.gm-spyfall .sf-locs{grid-template-columns:repeat(auto-fill,minmax(80px,1fr))}
}
`;

  Ameplay.register({
    id: 'spyfall',
    title: 'Spyfall',
    category: 'Board',
    tint: '#3b2f6b',
    blurb: 'One of you is a spy who does not know the location. Question each other, catch the liar or bluff your way out.',
    help: 'Ask and answer questions in turn · accuse a player (everyone must agree) · the spy can guess the place at any time · 3 to 8 players online, bots fill seats',
    better: 'high',
    format: v => v + ' pts',
    width: 1040,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 28h48M14 28c0-8 6-14 18-14s18 6 18 14"/><path d="M18 28v8a14 14 0 0028 0v-8"/><circle cx="26" cy="38" r="4"/><circle cx="38" cy="38" r="4"/><path d="M30 38h4"/></svg>',
    css: baseCss('spyfall', 'sf') + waitCss('spyfall', 'sf') + sfCss,
    mount(root, api) {
      return runTable(root, api, {
        p: 'sf', defaults: { size: 5, mins: 8, rounds: 5 }, pmin: 3, pmax: 8, pdef: 5, max: 8,
        how: SF_HOW, menu: sfMenu, ui: sfUi, create: sfCreate,
        room: () => ({ title: 'Spyfall', sizes: [3, 4, 5, 6, 7, 8], defaultSize: 6, min: 3, max: 8, bots: true })
      });
    }
  });
})();
