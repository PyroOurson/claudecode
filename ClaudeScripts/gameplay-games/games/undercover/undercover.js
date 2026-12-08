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
  const UC_RAW = `
knife|fork|kitchen,metal,cutlery,dinner|sharp,cut,blade,steak|prongs,pasta,spike,stab
coffee|tea|hot,drink,cup,morning|bean,espresso,caffeine,latte|leaf,kettle,herbal,biscuit
cat|dog|pet,fur,animal,home|purr,whiskers,mouse,independent|bark,leash,walk,loyal
sun|moon|sky,bright,round,space|day,hot,summer,tan|night,craters,tide,silver
rain|snow|weather,cold,wet,sky|umbrella,drops,puddle,storm|flakes,sled,white,ski
bike|motorbike|wheels,ride,road,helmet|pedal,chain,exercise,effort|engine,fuel,loud,speed
pizza|burger|fast food,cheese,meal,round|slice,italy,oven,tomato|bun,beef,fries,patty
guitar|violin|music,strings,instrument,wood|pick,strum,rock,frets|bow,orchestra,classical,chin
beach|desert|sand,sun,hot,holiday|sea,waves,towel,shells|camel,dunes,cactus,dry
pen|pencil|write,paper,desk,school|ink,cap,signature,blue|eraser,lead,sharpen,wood
bread|toast|breakfast,bakery,slice,butter|loaf,flour,sandwich,crust|toaster,crispy,jam,brown
shoes|boots|feet,wear,laces,pair|sneakers,sports,run,comfortable|leather,winter,mud,tall
castle|palace|king,royal,big,stone|knights,moat,tower,drawbridge|garden,luxury,gold,guards
wolf|fox|animal,forest,tail,wild|howl,pack,moon,gray|cunning,red,sly,den
football|rugby|ball,team,pitch,sport|goal,kick,round,world cup|tackle,oval,scrum,try
apple|pear|fruit,tree,sweet,juicy|red,core,pie,cider|green,soft,yellow,shape
chocolate|candy|sweet,sugar,treat,kids|cocoa,bar,melt,dark|lollipop,colorful,gum,sticky
lion|tiger|cat,jungle,roar,wild|mane,king,savanna,pride|stripes,orange,asia,solitary
ship|boat|water,sea,sail,captain|big,cargo,deck,crew|small,oars,lake,fishing
plane|helicopter|fly,pilot,sky,travel|wings,runway,airport,jet|blades,hover,rotor,rescue
doctor|nurse|hospital,health,patient,uniform|prescription,surgery,diagnosis,coat|bed,injection,care,shift
teacher|professor|school,class,lesson,students|board,homework,chalk,grades|university,lecture,research,thesis
river|lake|water,fish,nature,fresh|flow,bridge,current,banks|still,swim,calm,boat
mountain|hill|high,climb,nature,view|snow,peak,alpine,ski|grass,small,walk,green
ring|bracelet|jewelry,wear,gold,shiny|finger,wedding,diamond,engagement|wrist,charm,chain,clasp
piano|organ|keys,music,instrument,notes|grand,pedals,hammer,concert|church,pipes,huge,wedding
pyramid|temple|ancient,stone,religion,tourists|egypt,pharaoh,triangle,mummy|pray,monks,altar,asia
spider|ant|insect,legs,tiny,crawl|web,silk,venom,eight|colony,queen,hill,march
jacket|coat|clothes,warm,zip,winter|sleeves,leather,pockets,denim|long,wool,heavy,rain
cake|pie|dessert,sweet,oven,slice|birthday,candles,icing,layers|crust,apple,filling,crumble
sword|dagger|blade,weapon,sharp,metal|knight,long,duel,king|short,hidden,stab,assassin
book|magazine|read,pages,paper,words|novel,library,chapter,author|glossy,monthly,ads,celebrity
phone|tablet|screen,apps,touch,battery|call,pocket,sms,number|big,reading,drawing,wifi
wine|beer|drink,alcohol,glass,party|grape,cork,red,vineyard|foam,hops,pub,bottle
pirate|viking|ship,sea,sword,beard|treasure,parrot,patch,rum|horns,helmet,norse,raid
robot|alien|science,metal,future,movie|circuit,program,machine,battery|ufo,planet,green,invasion
supermarket|market|buy,food,shopping,fruit|trolley,aisle,checkout,fridge|stalls,fresh,haggle,outdoor
carpet|rug|floor,home,soft,pattern|wall,vacuum,wide,fitted|small,mat,door,weave
bus|tram|transport,city,passengers,ticket|road,driver,stop,wheels|rails,wires,line,electric
cinema|theater|screen,seats,tickets,show|popcorn,movie,film,dark|stage,actors,curtain,play
jam|honey|sweet,breakfast,spread,jar|fruit,strawberry,toast,sticky|bees,golden,hive,bear
salt|pepper|kitchen,table,seasoning,shaker|white,sea,crystals,tears|black,spicy,grind,sneeze
shark|dolphin|ocean,fish,swim,animal|teeth,fin,danger,jaws|smart,jump,friendly,show
spoon|fork|cutlery,kitchen,metal,eat|soup,dessert,stir,round|prongs,pasta,tines,stab
mirror|window|glass,wall,room,frame|reflection,face,bathroom,vanity|view,curtain,open,outside
tent|cabin|camping,sleep,nature,forest|canvas,pegs,sleeping bag,zip|wood,fireplace,roof,rent
farmer|gardener|plants,outdoors,soil,work|tractor,cows,crops,barn|flowers,hose,lawn,roses
detective|spy|secret,mystery,hat,case|clues,crime,magnifier,police|agent,mission,gadgets,code
Santa|snowman|winter,christmas,white,cold|gifts,reindeer,beard,chimney|carrot,melting,scarf,snow
bank|casino|money,cash,building,security|vault,loan,account,teller|chips,gamble,roulette,slot
snake|worm|long,crawl,no legs,ground|venom,scales,hiss,charmer|soil,slimy,fishing,wriggle
bridge|tunnel|cross,road,travel,engineering|river,cables,arch,toll|mountain,dark,underground,train
lamp|candle|light,room,glow,night|bulb,shade,switch,desk|wax,flame,wick,birthday
dress|skirt|clothes,woman,fashion,fabric|wedding,long,gown,party|waist,short,pleats,school
bottle|can|drink,container,recycle,shop|glass,cap,cork,label|metal,open,soda,tin
brain|heart|organ,body,important,beat|thinking,memory,skull,neurons|love,blood,pump,valentine
gold|silver|metal,shiny,medal,precious|first,ring,treasure,bar|second,coin,moon,spoon
fire|smoke|danger,burn,gray,hot|flames,wood,camp,matches|chimney,cloud,alarm,smell
hammer|screwdriver|tool,metal,handle,toolbox|nail,smash,wood,thor|screw,turn,tip,flat
camel|horse|animal,ride,desert,farm|hump,sand,thirst,oasis|saddle,gallop,mane,race
snowboard|ski|snow,winter,mountain,slope|board,one,tricks,boots|poles,two,downhill,lift
pasta|rice|food,boil,dinner,carbohydrates|italy,spaghetti,sauce,fork|asia,grains,paddy,sushi
tooth|nail|body,hard,white,clean|dentist,brush,smile,fairy|finger,polish,cut,manicure
sock|glove|clothes,pair,wear,warm|foot,sneakers,hole,laundry|hand,finger,winter,boxing
stadium|arena|crowd,sport,seats,big|football,pitch,fans,chant|concert,circle,gladiator,stage
hotel|hostel|sleep,travel,room,reception|luxury,stars,pool,breakfast|cheap,backpack,dorm,young
clock|watch|time,hands,numbers,tick|wall,tower,alarm,pendulum|wrist,strap,smart,pocket
candy|ice cream|sweet,dessert,kids,sugar|wrapper,lollipop,gum,colorful|cone,cold,scoop,summer
envelope|parcel|post,mail,paper,address|letter,stamp,seal,flat|box,tape,delivery,heavy
jungle|forest|trees,animals,green,nature|monkeys,hot,humid,vines|pine,autumn,deer,picnic
horse|donkey|animal,farm,ride,hooves|gallop,race,mane,saddle|stubborn,ears,bray,carry
ocean|sea|water,blue,waves,salt|deep,whales,vast,atlantic|shore,gentle,mediterranean,boats
juice|soda|drink,glass,cold,sweet|orange,fresh,vitamin,fruit|bubbles,can,fizzy,cola
beard|mustache|face,hair,man,shave|long,wizard,santa,full|lip,thin,curly,dali
sandwich|burger|food,bread,lunch,fillings|ham,slices,picnic,toasted|beef,patty,fries,fast
thunder|lightning|storm,sky,weather,loud|boom,rumble,drums,clap|flash,bolt,bright,strike
swimming pool|bathtub|water,wet,swim,tiles|laps,lifeguard,dive,chlorine|soap,bubbles,bathroom,rubber duck
whale|elephant|big,animal,heavy,mammal|ocean,spout,blue,song|trunk,tusks,africa,memory
spaghetti|noodles|pasta,long,boil,sauce|italy,meatballs,tomato,fork|asia,chopsticks,soup,ramen
ghost|zombie|scary,halloween,dead,movie|spirit,white,boo,haunt|brains,walk,undead,apocalypse
vampire|werewolf|monster,night,scary,legend|blood,fangs,cape,coffin|moon,howl,fur,silver
teacher|principal|school,adult,authority,students|class,lesson,grade,desk|office,boss,rules,detention
tree|bush|plant,green,garden,leaves|trunk,tall,wood,shade|small,hedge,berries,trim
printer|scanner|office,paper,machine,computer|ink,print,cartridge,toner|copy,glass,document,digital
lemon|lime|fruit,sour,citrus,juice|yellow,tea,sharp,pie|green,cocktail,mojito,mexican
banana|plantain|fruit,tropical,yellow,peel|monkey,smoothie,sweet,split|fry,savory,cooked,starch
bicycle|scooter|wheels,ride,street,helmet|pedal,chain,gears,saddle|kick,fold,deck,stand
soup|stew|hot,bowl,spoon,winter|broth,sip,noodle,starter|thick,slow,chunks,pot
pancake|waffle|breakfast,syrup,batter,sweet|flip,round,flat,pan|grid,iron,squares,crisp
tornado|hurricane|storm,wind,danger,spin|funnel,twister,narrow,plains|ocean,eye,huge,season
library|bookshop|books,shelves,quiet,read|borrow,card,return,free|buy,price,new,counter
pillow|cushion|soft,rest,stuffing,cover|bed,sleep,head,night|sofa,sit,decor,square
ladder|stairs|climb,steps,up,height|rungs,lean,carry,paint|rail,indoor,floor,landing
whistle|bell|sound,signal,loud,metal|referee,blow,lips,train|ring,tower,door,chime
`;
  const UC_PAIRS = UC_RAW.trim().split('\n').map(l => {
    const p = l.split('|');
    return { a: p[0].toLowerCase(), b: p[1].toLowerCase(), sh: p[2].split(','), ha: p[3].split(','), hb: p[4].split(',') };
  });
  const UC_STOCK = ['thing', 'common', 'useful', 'popular', 'normal', 'everyday', 'familiar', 'simple', 'nice', 'classic'];
  const UC_PTS = { civ: 2, uc: 10, mw: 6 };

  function ucCreate(seats, opt) {
    const lead = i => i === 0 || (opt.leader && opt.leader() && opt.leader() === seats[i].id);
    const n = seats.length;
    const s = {
      phase: 'deal', round: 0, games: 0, gamesTotal: clamp(+opt.rounds || 3, 1, 10), scores: Array(n).fill(0), roles: [], words: [], alive: [], pair: null, swap: false, mwOn: !!opt.mw, ucCount: 0,
      descs: [], order: [], cur: 0, dl: 0, at: 0, ballots: {}, cand: null, tied: false, elim: -1, result: null, ready: {}, pairBag: [], errs: {}, eid: 0, timer: clamp(+opt.timer === 0 ? 0 : (+opt.timer || 60), 0, 180), mwGuess: null, votesLast: null, lastVotes: null, elims: []
    };
    const E = {
      seats, s,
      shift(ms) { if (s.dl) s.dl += ms; if (s.at) s.at += ms; },
      botify(i) { seats[i].bot = true; seats[i].name = seats[i].name + ' (bot)'; s.at = Date.now() + 800; s.ready[i] = true; }
    };
    const fail = (i, m) => { s.errs[i] = { m, id: ++s.eid }; return true; };
    const now = () => Date.now();
    const sched = (a, b) => { s.at = now() + a + rnd(b || 1); };
    const aliveIdx = () => seats.map((x, i) => i).filter(i => s.alive[i]);
    const isImp = i => s.roles[i] !== 'civ';
    const roleName = r => (r === 'civ' ? 'Civilian' : r === 'uc' ? 'Undercover' : 'Mr. White');
    const myWord = i => s.words[i];

    function counts() {
      const mw = s.mwOn && n >= 5 ? 1 : 0;
      let uc = clamp(+opt.uc || 0, 0, 10);
      if (!uc) uc = Math.max(1, Math.round(n / 4));
      uc = clamp(uc, 1, Math.max(1, Math.floor((n - 1) / 2) - mw));
      return { uc, mw };
    }
    function deal() {
      s.games++; s.round = 0;
      if (!s.pairBag.length) s.pairBag = shuf(UC_PAIRS.map((p, i) => i));
      s.pair = UC_PAIRS[s.pairBag.pop()];
      s.swap = Math.random() < .5;
      const civW = s.swap ? s.pair.b : s.pair.a, ucW = s.swap ? s.pair.a : s.pair.b;
      const { uc, mw } = counts();
      s.ucCount = uc;
      const roles = shuf([...Array(uc).fill('uc'), ...Array(mw).fill('mw'), ...Array(n - uc - mw).fill('civ')]);
      s.roles = roles;
      s.words = roles.map(r => (r === 'civ' ? civW : r === 'uc' ? ucW : null));
      s.civW = civW; s.ucW = ucW;
      s.alive = Array(n).fill(true); s.descs = []; s.result = null; s.elim = -1; s.ready = {}; s.mwGuess = null; s.lastVotes = null; s.elims = [];
      seats.forEach((x, i) => { if (x.bot) s.ready[i] = true; });
      s.phase = 'deal'; s.dl = now() + 30000; sched(1500, 1500);
    }
    function startDesc() {
      s.round++;
      const live = aliveIdx();
      let start = s.round === 1 ? live.filter(i => s.roles[i] !== 'mw') : live;
      const first = pick(start.length ? start : live);
      const k = live.indexOf(first);
      s.order = live.slice(k).concat(live.slice(0, k));
      s.cur = 0; s.descs.push([]); s.phase = 'desc';
      s.dl = s.timer ? now() + s.timer * 1000 : 0; sched(2200, 2500);
    }
    function startVote(runoff) {
      s.phase = 'vote'; s.ballots = {}; s.cand = runoff || null;
      s.dl = now() + 70000; sched(2500, 3000);
    }
    function endGame(win, extra) {
      const pts = Array(n).fill(0);
      if (win === 'civ') seats.forEach((x, i) => { if (s.roles[i] === 'civ') pts[i] = UC_PTS.civ; });
      else if (win === 'imp') seats.forEach((x, i) => { if (s.alive[i] && s.roles[i] === 'uc') pts[i] = UC_PTS.uc; else if (s.alive[i] && s.roles[i] === 'mw') pts[i] = UC_PTS.mw; });
      else if (win === 'mw') seats.forEach((x, i) => { if (s.roles[i] === 'mw') pts[i] = UC_PTS.mw; });
      pts.forEach((p, i) => { s.scores[i] += p; });
      s.result = Object.assign({ win, pts }, extra || {});
      s.phase = 'over'; s.dl = 0; s.at = 0;
    }
    function checkEnd() {
      const live = aliveIdx();
      const imp = live.filter(isImp).length, civ = live.length - imp;
      if (imp === 0) { endGame('civ'); return true; }
      if (imp >= civ) { endGame('imp'); return true; }
      return false;
    }
    function afterElim() {
      if (checkEnd()) return;
      startDesc();
    }
    function tally() {
      const c = {};
      Object.keys(s.ballots).forEach(k => { const t = s.ballots[k]; if (t >= 0) c[t] = (c[t] || 0) + 1; });
      s.lastVotes = Object.assign({}, s.ballots);
      const keys = Object.keys(c).map(Number);
      let target;
      if (!keys.length) target = pick(s.cand || aliveIdx());
      else {
        const mx = Math.max(...keys.map(k => c[k]));
        const top = keys.filter(k => c[k] === mx);
        if (top.length > 1 && !s.cand) { s.tied = top; startVote(top); s.log2 = 'tie'; return; }
        target = top.length > 1 ? pick(top) : top[0];
      }
      eliminate(target);
    }
    function eliminate(t) {
      s.elim = t; s.alive[t] = false; s.cand = null; s.elims.push({ i: t, role: s.roles[t], round: s.round });
      if (s.roles[t] === 'mw') {
        s.phase = 'mw'; s.dl = now() + 40000; s.at = now() + 1800;
        return;
      }
      s.phase = 'reveal'; s.ready = {}; seats.forEach((x, i) => { if (x.bot || !s.alive[i]) s.ready[i] = true; }); s.dl = now() + 9000; s.at = now() + 1000;
    }
    function ucHints(w) {
      const P = UC_PAIRS.find(p => p.a === w || p.b === w);
      if (!P) return [];
      return P.sh.concat(w === P.a ? P.ha : P.hb);
    }
    function descScore(text, w, hints) {
      const t = words(text).join(' ');
      if (!t) return 0;
      if (hints.some(h => h === t || words(h).join(' ') === t)) return 1;
      if (hints.some(h => t.includes(h) || h.includes(t))) return .6;
      return 0;
    }
    function allDescs() { const out = []; s.descs.forEach(r => r.forEach(d => out.push(d))); return out; }
    function botDescribe(b) {
      const used = new Set(allDescs().map(d => d.t.toLowerCase()));
      const w = s.words[b];
      if (w) {
        const P = UC_PAIRS.find(p => p.a === w || p.b === w);
        const own = w === P.a ? P.ha : P.hb;
        const pool = (s.round === 1 ? P.sh.concat(P.sh, own) : own.concat(P.sh)).filter(h => !used.has(h) && !h.includes(w));
        return pick(pool.length ? pool : UC_STOCK.filter(h => !used.has(h)).concat(['thing']));
      }
      const said = allDescs().map(d => d.t.toLowerCase());
      let best = null, bs = 0;
      UC_PAIRS.forEach(p => {
        const pool = p.sh.concat(p.ha, p.hb);
        const sc = said.filter(t => pool.includes(t)).length;
        if (sc > bs) { bs = sc; best = p; }
      });
      if (best) {
        const pool = best.sh.filter(h => !used.has(h) && !said.includes(h));
        if (pool.length) return pick(pool);
      }
      return pick(UC_STOCK.filter(h => !used.has(h)).concat(['thing']));
    }
    function suspicion(b) {
      const w = s.words[b], hints = w ? ucHints(w) : [];
      const P = w ? UC_PAIRS.find(p => p.a === w || p.b === w) : null;
      const other = P ? (w === P.a ? P.hb : P.ha) : [];
      const sc = {};
      aliveIdx().forEach(i => { if (i !== b) sc[i] = 0; });
      s.descs.forEach(r => r.forEach(d => {
        if (d.s === b || sc[d.s] === undefined) return;
        if (w) {
          if (descScore(d.t, w, hints) >= .6) sc[d.s] -= 1;
          else if (descScore(d.t, w, other) >= .6) sc[d.s] += 1.2;
          else sc[d.s] += .3;
        } else sc[d.s] += Math.random() - .5;
      }));
      return sc;
    }
    function botVote(b) {
      const sc = suspicion(b);
      const cand = (s.cand || aliveIdx()).filter(i => i !== b);
      if (!cand.length) return -1;
      const arr = cand.map(i => ({ i, v: (sc[i] || 0) + Math.random() * 1.1 })).sort((p, q) => q.v - p.v);
      return arr[0].i;
    }
    function botMwGuess() {
      const said = allDescs().map(d => d.t.toLowerCase());
      let best = null, bs = -1;
      UC_PAIRS.forEach(p => {
        const poolA = p.sh.concat(p.ha), poolB = p.sh.concat(p.hb);
        const a = said.filter(t => poolA.includes(t)).length, b = said.filter(t => poolB.includes(t)).length;
        if (a > bs) { bs = a; best = p.a; }
        if (b > bs) { bs = b; best = p.b; }
      });
      return best || pick(UC_PAIRS).a;
    }

    E.act = function (i, a, priv) {
      if (!a || typeof a.k !== 'string') return false;
      if (s.phase === 'over') {
        if (a.k === 'next' && priv) {
          if (s.games >= s.gamesTotal) { s.phase = 'series'; return true; }
          deal(); return true;
        }
        return false;
      }
      if (s.phase === 'series') {
        if (a.k === 'restart' && priv) { s.scores = Array(n).fill(0); s.games = 0; s.pairBag = []; deal(); return true; }
        return false;
      }
      if (s.phase === 'deal') {
        if (a.k === 'ready') { s.ready[i] = true; if (seats.every((x, j) => s.ready[j])) startDesc(); return true; }
        return false;
      }
      if (s.phase === 'desc') {
        if (a.k !== 'say' || s.order[s.cur] !== i || !s.alive[i]) return false;
        const t = String(a.t || '').trim().replace(/\s+/g, ' ').slice(0, 28);
        if (!t) return fail(i, 'Type a hint first.');
        if (words(t).length > 3) return fail(i, 'Use one word, or at most three.');
        if (tame(t) !== t) return fail(i, 'Pick another hint.');
        const w = s.words[i];
        const lw = t.toLowerCase();
        if (w && (lw.includes(w.toLowerCase()) || (lw.length >= 4 && w.toLowerCase().includes(lw)))) return fail(i, 'You cannot say your own word.');
        if (allDescs().some(d => d.t.toLowerCase() === lw)) return fail(i, 'That hint was already used.');
        s.descs[s.descs.length - 1].push({ s: i, t });
        s.cur++;
        if (s.cur >= s.order.length) startVote(); else { s.dl = s.timer ? now() + s.timer * 1000 : 0; sched(1800, 2500); }
        return true;
      }
      if (s.phase === 'vote') {
        if (a.k !== 'vote' || !s.alive[i] || s.ballots[i] !== undefined) return false;
        const t = a.to;
        if (!Number.isInteger(t) || t === i || !s.alive[t] || (s.cand && !s.cand.includes(t))) return fail(i, 'Pick another player.');
        s.ballots[i] = t;
        if (aliveIdx().every(j => s.ballots[j] !== undefined)) tally();
        return true;
      }
      if (s.phase === 'mw') {
        if (a.k !== 'guess' || i !== s.elim) return false;
        const g = String(a.w || '').trim().toLowerCase();
        if (!g) return fail(i, 'Type your guess.');
        const ok = g === s.civW.toLowerCase();
        s.mwGuess = { w: g, ok };
        if (ok) endGame('mw', { mwOk: true }); else { s.phase = 'reveal'; s.ready = {}; seats.forEach((x, j) => { if (x.bot || !s.alive[j]) s.ready[j] = true; }); s.dl = now() + 9000; s.at = now() + 1000; }
        return true;
      }
      if (s.phase === 'reveal') {
        if (a.k === 'ready') { s.ready[i] = true; if (seats.every((x, j) => s.ready[j])) afterElim(); return true; }
        return false;
      }
      return false;
    };

    E.tick = function (t) {
      const ph = s.phase;
      if (ph === 'over' || ph === 'series') return false;
      if (ph === 'deal') {
        if (t >= s.dl) { startDesc(); return true; }
        return false;
      }
      if (ph === 'desc') {
        const who = s.order[s.cur];
        if (seats[who].bot) {
          if (t < s.at) return false;
          const d = botDescribe(who);
          s.descs[s.descs.length - 1].push({ s: who, t: d });
          s.cur++;
          if (s.cur >= s.order.length) startVote(); else { s.dl = s.timer ? t + s.timer * 1000 : 0; sched(1500, 2200); }
          return true;
        }
        if (s.dl && t >= s.dl) {
          s.descs[s.descs.length - 1].push({ s: who, t: '(passed)' });
          s.cur++;
          if (s.cur >= s.order.length) startVote(); else { s.dl = s.timer ? t + s.timer * 1000 : 0; sched(800, 800); }
          return true;
        }
        return false;
      }
      if (ph === 'vote') {
        if (t >= s.dl) { aliveIdx().forEach(i => { if (s.ballots[i] === undefined) s.ballots[i] = -1; }); tally(); return true; }
        if (t < s.at) return false;
        const pend = aliveIdx().filter(i => seats[i].bot && s.ballots[i] === undefined);
        if (!pend.length) return false;
        const b = pend[0];
        s.ballots[b] = botVote(b);
        sched(900, 1500);
        if (aliveIdx().every(j => s.ballots[j] !== undefined)) tally();
        return true;
      }
      if (ph === 'mw') {
        if (seats[s.elim].bot) {
          if (t < s.at) return false;
          const g = botMwGuess();
          const ok = g === s.civW.toLowerCase();
          s.mwGuess = { w: g, ok };
          if (ok) endGame('mw', { mwOk: true }); else { s.phase = 'reveal'; s.ready = {}; seats.forEach((x, j) => { if (x.bot || !s.alive[j]) s.ready[j] = true; }); s.dl = t + 9000; s.at = t + 1000; }
          return true;
        }
        if (t >= s.dl) {
          s.mwGuess = { w: '(no guess)', ok: false };
          s.phase = 'reveal'; s.ready = {}; seats.forEach((x, j) => { if (x.bot || !s.alive[j]) s.ready[j] = true; }); s.dl = t + 9000; s.at = t + 1000;
          return true;
        }
        return false;
      }
      if (ph === 'reveal') {
        if (t >= s.dl || seats.every((x, j) => s.ready[j])) { afterElim(); return true; }
        return false;
      }
      return false;
    };

    E.view = function (i) {
      const v = { g: 'uc', phase: s.phase, me: i, lead: lead(i), game: s.games, games: s.gamesTotal, round: s.round, scores: s.scores, err: s.errs[i] || null, n };
      v.players = seats.map((x, j) => ({ n: x.name, bot: x.bot, you: j === i, alive: s.alive[j], rdy: !!s.ready[j] }));
      v.word = s.words[i]; v.mw = s.roles[i] === 'mw';
      v.descs = s.descs; v.order = s.order; v.cur = s.cur;
      v.timer = s.timer;
      if (s.dl) v.tl = Math.max(0, s.dl - now());
      v.elims = s.elims; v.counts = { civ: n - s.ucCount - (s.roles.includes('mw') ? 1 : 0), uc: s.ucCount, mw: s.roles.includes('mw') ? 1 : 0 };
      if (s.phase === 'vote') { v.voted = Object.keys(s.ballots).map(Number); v.cand = s.cand; v.mine = s.ballots[i] === undefined ? null : s.ballots[i]; v.tie = !!s.cand; }
      if (s.phase === 'mw') { v.elim = s.elim; }
      if (s.phase === 'reveal' || s.phase === 'mw' || s.phase === 'over') {
        v.lastVotes = s.lastVotes;
        if (s.elim >= 0 && s.phase !== 'mw') { v.elim = s.elim; v.elimRole = s.roles[s.elim]; }
        v.mwGuess = s.mwGuess;
      }
      if (s.phase === 'over' || s.phase === 'series') {
        v.result = s.result; v.roles = s.roles; v.words = s.words; v.civW = s.civW; v.ucW = s.ucW;
      }
      return v;
    };
    deal();
    return E;
  }

  const UC_HOW = `<p class="k">Undercover</p><h3>How to play</h3>
<ul>
<li>Everyone gets a secret word. <b>Civilians</b> share one word; the <b>undercover</b> players get a similar but different word. Nobody is told their role, so you must work out if you are in the minority.</li>
<li>With 5 or more players there can also be <b>Mr. White</b>: no word at all, bluffing from the others' hints.</li>
<li>Each round, everyone in turn types <b>one hint</b> (one word, up to three). You cannot say your own word and cannot repeat a hint.</li>
<li>After the hints, everyone <b>votes</b> to eliminate a suspect. A tie leads to a runoff between the tied players. The eliminated player's role is revealed.</li>
<li>If <b>Mr. White</b> is voted out, they get one guess at the civilians' word. A correct guess wins the game for Mr. White.</li>
<li>Civilians win when every undercover and Mr. White are out. The imposters win when they equal the civilians in number.</li>
<li><b>Points:</b> civilians +2 each, undercover +10, Mr. White +6 (+6 for a correct final guess).</li>
</ul>`;

  function ucMenu(o) {
    const sel = (k, arr, def, f) => `<select class="uc-in" data-o="${k}">${arr.map(x => `<option value="${x}"${(o[k] === undefined || o[k] === '' ? def : +o[k]) === x ? ' selected' : ''}>${f ? f(x) : x}</option>`).join('')}</select>`;
    return `<h2>Undercover</h2>
<p class="sub">Everyone has a secret word, but one of you has a different one. Give hints, find the odd one out, and do not give your word away.</p>
<div class="uc-card"><h4>3 to 12 players</h4>
<button class="uc-btn wide" data-a="online">Play online</button>
<button class="uc-btn alt wide" data-a="practice">Practice with bots</button>
<div class="uc-row"><span>Practice players (you + bots)</span>${sel('size', [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 6)}</div>
<div class="uc-row"><span>Undercover players</span>${sel('uc', [0, 1, 2, 3], 0, x => (x ? x : 'Auto'))}</div>
<div class="uc-row"><span>Mr. White (5+ players)</span><input type="checkbox" class="uc-chk" data-o="mw"${o.mw ? ' checked' : ''}></div>
<div class="uc-row"><span>Hint time</span>${sel('timer', [0, 30, 60, 90], 60, x => (x ? x + ' s' : 'No limit'))}</div>
<div class="uc-row"><span>Games</span>${sel('rounds', [1, 3, 5], 3)}</div></div>
<button class="uc-btn alt sm" data-a="how">How to play</button>`;
  }

  const UC_ROLE = { civ: 'Civilian', uc: 'Undercover', mw: 'Mr. White' };

  function ucUi(el, ctl) {
    const api = ctl.api;
    el.innerHTML = `<div class="uc-top"><span class="uc-chip on">UNDERCOVER</span><span class="uc-chip uc-rd"></span><span class="grow"></span><span class="uc-tm" data-tm>--</span><span class="grow"></span><span class="uc-net"><i></i><span>Practice</span></span><button class="uc-btn alt sm" data-a="how">Rules</button><button class="uc-btn alt sm" data-a="leave">Menu</button></div>
<div class="uc-stage"><div class="uc-left"></div><div class="uc-right"></div></div><div class="uc-over" hidden></div>`;
    const leftEl = el.querySelector('.uc-left'), rightEl = el.querySelector('.uc-right'), rdEl = el.querySelector('.uc-rd'), overEl = el.querySelector('.uc-over'), stageEl = el.querySelector('.uc-stage');
    let V = null, prev = null, lastErr = 0, draft = { t: '', g: '', hide: false }, counted = '';
    const nm = (v, i) => (i >= 0 && v.players[i] ? v.players[i].n : '?');

    function myCard(v) {
      const c = v.counts, mix = `${c.civ} civilians · ${c.uc} undercover${c.mw ? ' · 1 Mr. White' : ''}`;
      if (v.mw) return `<div class="uc-me mw"><small>YOUR WORD</small><b>No word</b><span>You are <b>Mr. White</b>. Listen to the hints, blend in. If you are voted out, guess the civilians' word to win.</span><span class="mix">${mix}</span></div>`;
      if (draft.hide) return `<div class="uc-me"><small>YOUR WORD</small><b>Hidden</b><button class="uc-btn alt sm" data-a="peek">Show word</button><span class="mix">${mix}</span></div>`;
      return `<div class="uc-me"><small>YOUR WORD</small><b class="w">${esc(v.word)}</b><span>You might be a civilian or an undercover. Compare the hints to find out.</span><button class="uc-btn alt sm" data-a="peek">Hide word</button><span class="mix">${mix}</span></div>`;
    }
    function panel(v) {
      const me = v.players[v.me], ph = v.phase;
      if (ph === 'deal') {
        const k = v.players.filter(p => p.rdy).length;
        return `<div class="uc-turn mine"><b>New game: memorise your word</b><p class="uc-q">Nobody knows who the undercover is, not even the undercover. Press ready when you have it.</p>${me.rdy ? `<p class="uc-q">Waiting for the others (${k}/${v.n})...</p>` : '<div class="uc-form"><button class="uc-btn good" data-a="ready">I am ready</button></div>'}</div>`;
      }
      if (ph === 'desc') {
        const sp = v.order[v.cur];
        if (sp === v.me) return `<div class="uc-turn mine"><b>Your turn: give a hint</b><p class="uc-q">One word (up to three) that fits your word without giving it away.</p><div class="uc-form"><input class="uc-in" data-k="t" maxlength="28" placeholder="Your hint" autocomplete="off" value="${esc(draft.t)}"><button class="uc-btn good" data-a="say">Say it</button></div></div>`;
        return `<div class="uc-turn"><b>${esc(nm(v, sp))}</b> is thinking of a hint...${v.cur > 0 ? `<p class="uc-q">${v.cur} of ${v.order.length} done this round.</p>` : ''}</div>`;
      }
      if (ph === 'vote') {
        const can = me.alive && v.mine === null;
        const who = v.tie ? `Tie! Runoff between ${v.cand.map(i => esc(nm(v, i))).join(' and ')}.` : 'Who is the odd one out?';
        return `<div class="uc-turn vote"><b>Vote to eliminate</b><p class="uc-q">${who}</p><p class="uc-q">${!me.alive ? 'You are out. Watch the vote.' : can ? 'Press Vote next to a player.' : v.mine === -1 ? 'You did not vote.' : `You voted for <b>${esc(nm(v, v.mine))}</b>. Waiting (${v.voted.length}/${v.players.filter(p => p.alive).length})...`}</p></div>`;
      }
      if (ph === 'mw') {
        if (v.elim === v.me) return `<div class="uc-turn mine"><b>You were voted out, Mr. White!</b><p class="uc-q">Guess the civilians' word. If you are right you win.</p><div class="uc-form"><input class="uc-in" data-k="g" maxlength="30" placeholder="The civilians' word" autocomplete="off" value="${esc(draft.g)}"><button class="uc-btn good" data-a="guess">Guess</button></div></div>`;
        return `<div class="uc-turn vote"><b>${esc(nm(v, v.elim))} was Mr. White!</b><p class="uc-q">One last chance: they are guessing the civilians' word...</p></div>`;
      }
      if (ph === 'reveal') {
        const e = v.elim, tally = {};
        Object.keys(v.lastVotes || {}).forEach(k => { const t = v.lastVotes[k]; if (t >= 0) (tally[t] = tally[t] || []).push(nm(v, +k)); });
        const rows = Object.keys(tally).map(t => `<div class="uc-vt"><b>${esc(nm(v, +t))}</b> <span>${tally[t].map(esc).join(', ')}</span></div>`).join('');
        const g = v.mwGuess ? `<p class="uc-q">Mr. White guessed <b>${esc(v.mwGuess.w)}</b>: wrong.</p>` : '';
        return `<div class="uc-turn vote"><b>${esc(nm(v, e))} is out: ${UC_ROLE[v.elimRole]}</b>${g}<div class="uc-votes">${rows}</div>${me.rdy ? '<p class="uc-q">Waiting for the others...</p>' : '<div class="uc-form"><button class="uc-btn good" data-a="ready">Continue</button></div>'}</div>`;
      }
      return '';
    }
    function playersHtml(v) {
      const out = {};
      (v.elims || []).forEach(e => { out[e.i] = e.role; });
      const cur = v.phase === 'desc' ? v.order[v.cur] : -1;
      return `<div class="uc-pl">${v.players.map((p, i) => {
        const hints = [];
        v.descs.forEach(r => r.forEach(d => { if (d.s === i) hints.push(`<i${d.t === '(passed)' ? ' class="ps"' : ''}>${esc(d.t)}</i>`); }));
        let tag = '';
        if (!p.alive) tag = `<em class="o">${out[i] ? UC_ROLE[out[i]] : 'Out'}</em>`;
        else if (i === cur) tag = '<em>hinting</em>';
        else if (v.phase === 'vote') tag = (v.voted || []).includes(i) ? '<em class="b">voted</em>' : '';
        const canVote = v.phase === 'vote' && v.players[v.me].alive && v.mine === null && p.alive && i !== v.me && (!v.cand || v.cand.includes(i));
        return `<div class="uc-p${p.you ? ' you' : ''}${p.alive ? '' : ' dead'}${i === cur ? ' cur' : ''}"><div class="h">${avatar(p.n, i, p.bot)}<span class="nm">${esc(p.n)}${p.you ? ' (you)' : ''}</span>${tag}<span class="sc">${v.scores[i]}</span>${canVote ? `<button class="uc-btn sm warn" data-a="vote" data-i="${i}">Vote</button>` : ''}</div>${hints.length ? `<div class="hs">${hints.join('')}</div>` : ''}</div>`;
      }).join('')}</div>`;
    }
    function renderOver(v) {
      const R = v.result, rows = v.players.map((p, i) => ({ p, i })).sort((a, b) => v.scores[b.i] - v.scores[a.i]);
      if (v.phase === 'series') {
        const top = Math.max(...v.scores), tops = rows.filter(r => v.scores[r.i] === top);
        overEl.innerHTML = `<div class="uc-box"><p class="k">Final standings</p><h3>${tops.map(r => esc(r.p.n)).join(' & ')} win${tops.length > 1 ? '' : 's'}!</h3><div class="uc-score">${rows.map(r => `<div class="${v.scores[r.i] === top ? 'top' : ''}">${avatar(r.p.n, r.i, r.p.bot)}<span class="nm">${esc(r.p.n)}</span><b>${v.scores[r.i]}</b></div>`).join('')}</div><div class="uc-orow">${v.lead ? '<button class="uc-btn good" data-a="restart">Play again</button>' : '<span class="uc-hint">Waiting for the host...</span>'}${ctl.canLobby ? '<button class="uc-btn alt" data-a="lobby">Back to lobby</button>' : ''}</div></div>`;
        return;
      }
      const head = R.win === 'civ' ? 'The civilians win!' : R.win === 'mw' ? 'Mr. White guessed the word!' : 'The imposters win!';
      const won = (R.pts[v.me] || 0) > 0;
      overEl.innerHTML = `<div class="uc-box"><p class="k">Game ${v.game} of ${v.games}</p><h3 class="${won ? 'w' : 'l'}">${head}</h3><p>Civilians had <b>${esc(v.civW)}</b>. Undercover had <b>${esc(v.ucW)}</b>.${R.mwOk ? ' Mr. White got it right.' : ''}</p>
<div class="uc-roles">${v.players.map((p, i) => `<div class="${v.roles[i]}">${avatar(p.n, i, p.bot)}<span class="nm">${esc(p.n)}</span><em>${UC_ROLE[v.roles[i]]}${v.words[i] ? ': ' + esc(v.words[i]) : ''}</em><b>${R.pts[i] ? '+' + R.pts[i] : ''}</b></div>`).join('')}</div>
<div class="uc-orow">${v.lead ? `<button class="uc-btn good" data-a="next">${v.game >= v.games ? 'Final results' : 'Next game'}</button>` : '<span class="uc-hint">Waiting for the host...</span>'}</div></div>`;
    }
    function say() {
      const i = leftEl.querySelector('[data-k="t"]'), t = i ? i.value : draft.t;
      ctl.send({ k: 'say', t }); draft.t = '';
    }

    return {
      update(v) {
        V = v;
        if (v.err && v.err.id !== lastErr) { lastErr = v.err.id; ctl.toast(v.err.m); api.sfx('bad'); }
        if (prev && prev.game !== v.game) { draft.t = ''; draft.g = ''; }
        ctl.keep(() => {
          rdEl.textContent = `Game ${v.game}/${v.games}` + (v.round ? ` · Round ${v.round}` : '');
          const over = v.phase === 'over' || v.phase === 'series';
          overEl.hidden = !over;
          if (over) renderOver(v);
          leftEl.innerHTML = myCard(v) + `<div class="uc-turnbox">${panel(v)}</div>`;
          rightEl.innerHTML = `<div class="uc-lgt">Players and hints</div>${playersHtml(v)}`;
          stageEl.classList.toggle('dim', over);
        });
        if ((v.phase === 'over' || v.phase === 'series') && (!prev || prev.phase !== v.phase)) { try { overEl.firstChild.scrollIntoView({ block: 'center' }); } catch (e) {} }
        if (prev && v.phase === 'desc' && prev.phase === 'desc' && (v.cur !== prev.cur || v.round !== prev.round)) api.sfx('pop');
        if (v.phase === 'vote' && (!prev || prev.phase !== 'vote')) api.sfx('tick');
        if ((v.phase === 'reveal' || v.phase === 'mw') && (!prev || prev.phase !== v.phase)) api.sfx(v.phase === 'mw' ? 'hit' : (v.elimRole === 'civ' ? 'bad' : 'good'));
        if ((v.phase === 'over' || v.phase === 'series') && (!prev || prev.phase !== v.phase) && v.phase === 'over') {
          api.sfx((v.result.pts[v.me] || 0) > 0 ? 'win' : 'lose');
          const key = v.game + ':' + v.result.win;
          if (counted !== key) { counted = key; ctl.score(v.scores[v.me]); ctl.submit(v.scores[v.me]); }
        }
        prev = v;
      },
      input(e) {
        const k = e.target.dataset && e.target.dataset.k;
        if (k === 't') draft.t = e.target.value;
        else if (k === 'g') draft.g = e.target.value;
      },
      keydown(e) {
        const k = e.target.dataset && e.target.dataset.k;
        if (e.key === 'Enter' && (k === 't' || k === 'g')) { e.preventDefault(); this.click(k === 't' ? 'say' : 'guess'); }
      },
      click(a, b) {
        if (!V) return;
        if (a === 'say') say();
        else if (a === 'guess') {
          const i = leftEl.querySelector('[data-k="g"]');
          ctl.send({ k: 'guess', w: i ? i.value : draft.g }); draft.g = '';
        } else if (a === 'ready') ctl.send({ k: 'ready' });
        else if (a === 'vote') ctl.send({ k: 'vote', to: +b.dataset.i });
        else if (a === 'peek') { draft.hide = !draft.hide; this.update(V); }
        else if (a === 'next') ctl.send({ k: 'next' });
        else if (a === 'restart') ctl.send({ k: 'restart' });
        else if (a === 'lobby') ctl.lobby();
      }
    };
  }

  const ucCss = `
.gm-undercover{--bg1:#08141a;--bg2:#183841;--panel:rgba(255,255,255,.06);--panel2:rgba(255,255,255,.11);--ink:#eaf6f3;--mut:#9fb8b6;--line:rgba(255,255,255,.13);--acc:#5ee0c0;--acc-ink:#04241c}
.gm-undercover .uc-menu h2{color:var(--acc);text-shadow:0 3px 0 rgba(0,0,0,.4)}
.gm-undercover .uc-chk{width:24px;height:24px;accent-color:var(--acc)}
.gm-undercover .uc-top .uc-tm{font-size:26px}
.gm-undercover .uc-stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:12px;padding:12px}
.gm-undercover .uc-stage.dim{opacity:.35;pointer-events:none}
.gm-undercover .uc-left,.gm-undercover .uc-right{display:flex;flex-direction:column;gap:9px;min-width:0}
.gm-undercover .uc-me{border-radius:16px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;background:linear-gradient(135deg,#1f5c58,#0f2f33);border:2px solid rgba(94,224,192,.5)}
.gm-undercover .uc-me small{font:900 10px var(--sans);letter-spacing:.14em;color:rgba(255,255,255,.7)}
.gm-undercover .uc-me b{font:900 24px/1.1 var(--sans)}
.gm-undercover .uc-me b.w{font-size:34px;letter-spacing:.01em;text-transform:capitalize;color:#fff}
.gm-undercover .uc-me span{font:700 13.5px/1.4 var(--sans);color:rgba(255,255,255,.88)}
.gm-undercover .uc-me .mix{font-size:11.5px;color:var(--mut)}
.gm-undercover .uc-me .uc-btn{align-self:flex-start}
.gm-undercover .uc-me.mw{background:linear-gradient(135deg,#e9ecef,#98a3ab);border-color:#fff;color:#14202a}
.gm-undercover .uc-me.mw small,.gm-undercover .uc-me.mw span,.gm-undercover .uc-me.mw b{color:#14202a}
.gm-undercover .uc-turnbox{min-height:20px}
.gm-undercover .uc-turn{border-radius:14px;padding:11px 13px;background:var(--panel2);display:block;font:700 14px/1.4 var(--sans)}
.gm-undercover .uc-turn>*+*{margin-top:7px}
.gm-undercover .uc-turn.mine{background:linear-gradient(#1b4a4c,#143036);box-shadow:inset 0 0 0 2px var(--acc)}
.gm-undercover .uc-turn.vote{box-shadow:inset 0 0 0 2px #ff6b5a;background:linear-gradient(#3b2030,#2a1523)}
.gm-undercover .uc-q{margin:0;font:600 13.5px/1.4 var(--sans);color:var(--ink)}
.gm-undercover .uc-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.gm-undercover .uc-form .uc-in{flex:1 1 150px}
.gm-undercover .uc-votes{display:flex;flex-direction:column;gap:3px}
.gm-undercover .uc-vt{font:700 13px var(--sans)}
.gm-undercover .uc-vt span{color:var(--mut);font-weight:600}
.gm-undercover .uc-lgt{font:900 11px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
.gm-undercover .uc-hint{font:700 11px var(--sans);color:var(--mut)}
.gm-undercover .uc-pl{display:flex;flex-direction:column;gap:6px}
.gm-undercover .uc-p{padding:6px 9px;border-radius:12px;background:var(--panel);display:flex;flex-direction:column;gap:5px;min-width:0}
.gm-undercover .uc-p.you{box-shadow:inset 0 0 0 2px var(--acc)}
.gm-undercover .uc-p.cur{background:var(--panel2);box-shadow:inset 0 0 0 2px #ffd36a}
.gm-undercover .uc-p.dead{opacity:.5}
.gm-undercover .uc-p .h{display:flex;align-items:center;gap:7px;font:800 13.5px var(--sans);min-width:0}
.gm-undercover .uc-p .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-undercover .uc-p.dead .nm{text-decoration:line-through}
.gm-undercover .uc-p em{font:900 9px var(--sans);font-style:normal;padding:2px 6px;border-radius:6px;background:#ffd36a;color:#241800;text-transform:uppercase;letter-spacing:.05em}
.gm-undercover .uc-p em.b{background:#6aa7ff}
.gm-undercover .uc-p em.o{background:#ff6b5a;color:#fff}
.gm-undercover .uc-p .sc{font:900 15px var(--sans);color:var(--acc);min-width:16px;text-align:right}
.gm-undercover .uc-p .hs{display:flex;gap:5px;flex-wrap:wrap}
.gm-undercover .uc-p .hs i{font:800 12.5px var(--sans);font-style:normal;padding:2px 9px;border-radius:99px;background:rgba(94,224,192,.18);border:1px solid rgba(94,224,192,.4)}
.gm-undercover .uc-p .hs i.ps{opacity:.5}
.gm-undercover .uc-over{position:absolute;inset:0;z-index:25;display:flex;align-items:flex-start;justify-content:center;padding:14px;background:rgba(4,10,14,.8);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);overflow:auto}
.gm-undercover .uc-box{width:100%;max-width:560px;margin:0 auto;position:sticky;top:14px;background:var(--bg2);border:1px solid var(--line);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 50px rgba(0,0,0,.5);animation:uc-in .35s cubic-bezier(.2,1.3,.4,1)}
.gm-undercover .uc-box h3{margin:0;font:900 26px var(--sans)}
.gm-undercover .uc-box h3.w{color:#6be39a}
.gm-undercover .uc-box h3.l{color:#ff8a7a}
.gm-undercover .uc-box p{margin:0;font:600 14px/1.5 var(--sans)}
.gm-undercover .uc-box .k{font:900 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--acc)}
.gm-undercover .uc-roles,.gm-undercover .uc-score{display:flex;flex-direction:column;gap:5px}
.gm-undercover .uc-roles>div,.gm-undercover .uc-score>div{display:flex;align-items:center;gap:8px;padding:5px 9px;border-radius:11px;background:var(--panel);font:800 13.5px var(--sans)}
.gm-undercover .uc-roles .uc{background:rgba(255,211,106,.16);box-shadow:inset 0 0 0 2px #ffd36a}
.gm-undercover .uc-roles .mw{background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 2px #fff}
.gm-undercover .uc-score .top{box-shadow:inset 0 0 0 2px var(--acc)}
.gm-undercover .uc-roles .nm,.gm-undercover .uc-score .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-undercover .uc-roles em{font:700 12px var(--sans);font-style:normal;color:var(--mut)}
.gm-undercover .uc-roles b,.gm-undercover .uc-score b{font:900 15px var(--sans);color:var(--acc);min-width:24px;text-align:right}
.gm-undercover .uc-orow{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
@keyframes uc-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
@media (max-width:760px){.gm-undercover .uc-stage{grid-template-columns:minmax(0,1fr);padding:8px}}
`;

  Ameplay.register({
    id: 'undercover',
    title: 'Undercover',
    category: 'Board',
    tint: '#1d5a58',
    blurb: 'Everyone has a secret word, but one player has a slightly different one. Give hints, find the odd one out, beware Mr. White.',
    help: 'Type one-word hints in turn · vote out the suspect · Mr. White (no word) gets a last guess · 3 to 12 players online, bots fill seats',
    better: 'high',
    format: v => v + ' pts',
    width: 1040,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 26c0-8 10-12 22-12s22 4 22 12c0 12-8 24-22 24S10 38 10 26z"/><path d="M16 28c4-4 10-4 12 0-2 4-8 4-12 0zM48 28c-4-4-10-4-12 0 2 4 8 4 12 0z"/><path d="M26 42c4 2 8 2 12 0"/></svg>',
    css: baseCss('undercover', 'uc') + waitCss('undercover', 'uc') + ucCss,
    mount(root, api) {
      return runTable(root, api, {
        p: 'uc', defaults: { size: 6, uc: 0, mw: false, timer: 60, rounds: 3 }, pmin: 3, pmax: 12, pdef: 6, max: 12,
        how: UC_HOW, menu: ucMenu, ui: ucUi, create: ucCreate,
        room: () => ({ title: 'Undercover', sizes: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], defaultSize: 6, min: 3, max: 12, bots: true })
      });
    }
  });
})();
