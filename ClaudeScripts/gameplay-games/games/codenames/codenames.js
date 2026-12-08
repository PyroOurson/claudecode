(() => {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = n => Math.floor(Math.random() * n);
  const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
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
  const CN_RAW = `
ocean: wave whale shark ship island beach anchor pirate sail coral dolphin tide reef
sea: ship harbor sailor fish salt shell crab wave port lighthouse boat
water: river lake rain ice steam drop well bucket flood fountain pool tap
river: bridge bank flow canoe mill dam boat fish mud delta bend
fish: shark whale tuna net hook scale fin bait salmon reel pond
bird: eagle owl crow feather nest wing egg parrot swan beak flight
flight: plane wing pilot airport bird jet cloud runway ticket cockpit parachute
sky: cloud star sun moon bird plane rainbow kite balloon blue horizon
space: moon star rocket planet alien orbit comet satellite astronaut galaxy void
moon: night star orbit tide crater werewolf lunar silver eclipse month
sun: day light hot summer ray eclipse desert beach tan solar noon
star: sky night galaxy hero sheriff pentagram twinkle celebrity wish comet
weather: rain snow storm wind cloud thunder fog sun frost hurricane flood
storm: thunder lightning rain wind cloud tornado hurricane flood wave siege
winter: snow ice cold frost sled coat fireplace december penguin igloo ski
snow: winter ice flake sled ski man cold white mountain avalanche glove
ice: cube cold freeze skate hockey berg frost cream winter glacier pole
fire: flame burn match smoke hot torch dragon ash engine camp spark
hot: fire sun desert pepper summer oven steam spice sauna lava
cold: ice snow winter freezer frost penguin shiver chill north arctic
mountain: peak snow climb cliff valley summit rock cave goat ridge yeti
forest: tree wood leaf wolf bear deer moss path hunter camp owl
tree: leaf root branch bark oak pine apple wood forest fruit trunk
plant: seed leaf flower pot root soil garden sun cactus vine factory
flower: rose petal bee garden spring tulip seed bouquet pollen daisy vase
garden: flower seed hose plant shed fence gnome weed rose vegetable
farm: barn cow pig horse tractor hay corn field sheep rooster fence
animal: zoo cat dog horse cow lion tiger bear wolf fox monkey
cat: kitten whiskers purr tiger lion mouse fur claw tail litter
dog: bone puppy bark leash wolf tail collar fetch kennel bite
horse: saddle gallop pony stable race mane cowboy hoof rider carriage
bear: honey forest cave paw polar grizzly teddy hibernate cub panda
wild: forest jungle lion wolf tiger safari west savage untamed camp
jungle: monkey vine tiger parrot snake rain humid tarzan canopy safari
snake: venom fang cobra python viper scale slither hiss charmer adder
insect: bee ant fly spider beetle wasp mosquito butterfly web hive
bee: honey hive sting wax flower queen buzz wasp pollen swarm
spider: web fly silk legs insect spin tarantula trap thread
farmyard: cow pig sheep hen goat duck barn milk straw horse
food: bread cheese meat fruit pizza soup rice cake salt pie
fruit: apple orange banana grape lemon peach berry cherry melon juice
sweet: sugar candy honey cake chocolate pie jam syrup cherry dessert
sugar: sweet candy cake cube cane honey syrup coffee tooth cookie
bread: toast loaf bakery flour butter sandwich crumb yeast oven roll
cheese: mouse milk cow pizza moon cheddar slice mold cream swiss
meat: steak beef ham sausage bacon grill butcher chicken burger
breakfast: egg toast cereal bacon coffee pancake juice milk waffle morning
drink: water juice milk wine beer tea coffee cup straw thirst
coffee: bean cup espresso mug latte cafe milk sugar morning cream
tea: cup leaf kettle spoon pot sugar herb china lemon tray
wine: grape glass bottle cork vineyard red cellar toast barrel
kitchen: oven stove knife fork spoon pan pot sink fridge cook
cook: chef oven pan recipe kitchen boil bake fry stove menu
knife: blade cut sharp fork kitchen stab dagger sword butter handle
restaurant: menu waiter chef table bill tip dinner kitchen reservation order
party: balloon cake music dance guest gift candle confetti birthday
birthday: cake candle gift party balloon card age wish song
music: note song band guitar piano drum rhythm concert radio album
instrument: guitar piano drum flute violin horn harp bell trumpet organ
band: rock guitar drum concert singer stage tour fan album bass
dance: ballet tango waltz step stage disco partner music move
sing: voice song choir note opera mic karaoke tune lyric
piano: key note grand tune concert pedal black white hammer
drum: beat stick band rhythm snare roll bass skin march
guitar: string rock pick chord amp band neck strum solo
movie: film actor camera cinema popcorn screen director ticket scene sequel
theater: stage actor curtain play drama seat ticket costume audience scene
actor: stage movie role star script film costume camera fame mask
show: stage curtain audience circus magic talent act ticket performance
circus: clown tent lion trapeze acrobat juggler ringmaster elephant tightrope
magic: wand wizard trick spell hat rabbit potion witch card illusion
wizard: wand magic spell hat beard potion tower staff apprentice robe
witch: broom spell cauldron hat potion black cat magic curse
ghost: haunted spirit boo sheet spooky castle grave phantom chain halloween
monster: giant dragon beast zombie vampire werewolf scary troll cave
dragon: fire wing scale knight cave treasure tail castle breath egg
vampire: bat fang blood cape night coffin garlic stake castle bite
knight: sword armor castle horse shield lance king dragon round quest
castle: king queen tower moat knight wall drawbridge dungeon throne prince
king: queen crown throne castle royal palace chess prince kingdom ruler
queen: king crown bee palace royal throne chess jewel princess
crown: king queen jewel gold royal prince tooth head throne
royal: king queen prince crown palace throne duke jewel guard
treasure: gold chest map pirate island coin jewel diamond hunt buried
pirate: ship treasure parrot sword flag skull eyepatch hook island rum plank
gold: coin ring treasure bar rush mine medal king nugget bullion
money: coin bill bank cash dollar rich wallet pay saving purse
bank: money vault teller loan river safe account coin cash robber
shop: store buy sell cart market mall cashier price customer sale
market: shop stall fruit crowd price buy sell stock fish fair
mail: letter stamp envelope post address package box carrier deliver
letter: mail stamp envelope alphabet write post card address word
book: page library read author chapter cover novel shelf story word
library: book shelf quiet card read librarian study desk loan
school: teacher class desk book pencil student bell homework chalk test
teacher: school class chalk board lesson student grade desk ruler
paper: sheet page pen print news book fold note origami tear
write: pen pencil paper ink letter author note desk poem diary
pen: ink write paper cap pencil cage pig sign quill
art: paint brush canvas museum gallery sculpture draw color easel
paint: brush canvas color wall roller art artist red blue wet
draw: pencil sketch line paper art picture chalk comic cartoon
picture: photo frame camera draw paint wall album image portrait
camera: photo flash lens film picture tripod shutter movie snap
color: red blue green yellow paint rainbow orange purple crayon
rainbow: color sky rain arch unicorn pot gold red violet
red: blood rose cherry apple fire ruby stop heart tomato
blue: sky sea ocean jean sad whale berry sapphire
green: grass leaf frog emerald go lime forest pea envy
black: night coal crow ink dark cat spy ace panther
white: snow milk cloud paper swan ghost cotton salt wedding
yellow: sun banana lemon gold canary corn duck taxi cheese
dark: night shadow black shade cave moon gloom blind
night: dark moon star owl bed sleep dream bat midnight
sleep: bed dream pillow night nap yawn blanket snore rest
bed: sleep pillow blanket mattress dream sheet nap room night
house: home roof door window kitchen garage attic chimney garden
home: house family bed kitchen address nest sweet door
door: knob lock key window hinge knock house gate handle
window: glass curtain pane frame house view sill open
key: lock door piano chain unlock card ring board
lock: key door safe chain combination bolt padlock vault latch
glass: window mirror bottle cup lens wine crystal broken shatter
mirror: reflection glass image vain bathroom magic wall compact
clock: time hour tick tower alarm watch hand pendulum minute
time: clock hour minute watch second age late tick history
watch: wrist time clock guard eye alarm hand hunt
light: lamp bulb sun candle flash bright beam torch switch
lamp: light bulb genie desk shade bedside oil lantern
candle: wax flame wick birthday light cake dark romantic
electric: shock wire battery plug socket light current spark power
battery: charge power electric cell phone flashlight acid remote
computer: mouse keyboard screen code virus web laptop file program
phone: call ring text screen app number contact mobile camera
internet: web site email link online network wifi page browser
game: play board card dice chess win score level player
chess: king queen pawn knight bishop rook board check mate
card: ace king queen joker deck suit poker trump bridge hand
dice: roll game casino luck six cube gamble die
casino: poker dice slot chip roulette bet luck gamble cards
luck: clover horseshoe dice rabbit fortune charm lottery fate
sport: ball team game race score coach field referee medal player
ball: soccer tennis basket golf bounce kick throw round net
soccer: ball goal kick referee field net team pitch cup striker
basketball: hoop dunk court ball net team shoot dribble
tennis: racket court net serve ball match love ace
golf: club hole tee green ball caddy course swing par
swimming: pool water dive stroke goggles lane crawl float
race: car run fast track finish marathon speed lap runner
run: race jog marathon sprint fast track escape shoe
medal: gold silver bronze olympic win prize ribbon hero honor
team: group player coach captain win club squad crew
war: army battle soldier gun tank bomb general flag peace
army: soldier tank gun general camp uniform march base
soldier: army gun uniform helmet march war boot rank
weapon: sword gun bow arrow knife spear shield cannon
sword: blade knight duel steel king sheath pirate fencing
gun: bullet trigger pistol rifle shoot cowboy barrel soldier sheriff
arrow: bow target archer point sign quiver cupid direction
shield: knight armor protect guard defense captain crest
ship: sail sea captain deck crew anchor cargo port navy
boat: sail oar paddle lake fish captain row river harbor
submarine: sea periscope navy deep torpedo yellow dive
train: rail station track engine ticket conductor whistle tunnel
car: wheel engine road drive taxi race garage brake traffic
road: street highway car traffic sign path map bridge lane
bridge: river cross arch span toll tunnel card troll
city: tower street traffic building mayor subway crowd skyline
building: tower skyscraper brick floor roof elevator office construction
tower: castle clock eiffel high bell lookout tall radio
bell: ring church tower dinner jingle alarm school cow
church: bell cross priest wedding pray steeple altar choir
wedding: ring bride groom cake dress church marry vow bouquet
marry: wedding ring bride groom vow husband wife
ring: finger gold diamond wedding bell boxing circus phone
jewel: diamond ruby emerald crown gold necklace ring treasure
diamond: ring jewel carat hard sparkle baseball rich suit
clothes: shirt dress jacket hat sock shoe coat jeans scarf
hat: cap crown top cowboy wizard head brim straw hair
shoe: boot sock lace sole sneaker heel foot run
coat: jacket winter paint rain fur wool button
dress: gown wedding skirt party fashion bride princess
glove: hand boxing winter mitten baseball finger leather
body: head arm leg hand foot heart brain bone skin
head: hat brain hair eye ear nose crown boss
hand: finger thumb palm glove clap wave fist
foot: shoe toe heel sock walk kick yard
eye: see glasses blind lash pupil spy lens needle
ear: hear listen drum earring music hearing
heart: love beat valentine red blood cupid organ
brain: mind think smart head genius idea memory
bone: skeleton skull dog rib fossil dinosaur break marrow
skeleton: bone skull ribs ghost halloween closet dance
doctor: nurse hospital medicine patient clinic stethoscope surgeon pill
hospital: doctor nurse bed ambulance patient surgery ward emergency
medicine: pill doctor cure drug syrup bottle vaccine nurse
sick: flu cold fever ill hospital cough doctor tissue
science: lab experiment atom chemistry physics test theory microscope
atom: bomb science nuclear particle electron energy molecule
lab: experiment science test tube coat microscope chemist
robot: machine android metal circuit program laser factory
machine: engine robot factory gear motor press vending washing
engine: car motor train machine steam fuel piston jet
tool: hammer saw drill wrench screw nail shovel pliers
hammer: nail tool thor judge gavel smash mallet
nail: hammer finger polish toe claw screw wood
wood: tree log board forest axe carpenter plank saw
metal: iron steel gold silver copper heavy rock can
iron: metal steel clothes press man gym fist
stone: rock pebble cliff gem castle statue wall sling
rock: stone mountain band roll cliff pebble guitar
cave: bat bear dark mountain stalactite tunnel hole troll
desert: sand camel cactus dune hot oasis dry mirage pyramid
egypt: pyramid pharaoh mummy sphinx nile desert tomb camel
pyramid: egypt pharaoh triangle mummy tomb desert scheme
mummy: egypt tomb bandage pharaoh wrap curse
ancient: old history ruin egypt rome relic fossil temple
history: past war king ancient museum date book
museum: art history statue exhibit guide ticket gallery dinosaur
dinosaur: fossil bone extinct museum egg trex jurassic reptile
fossil: bone dinosaur stone ancient museum shell amber
europe: paris london rome berlin madrid alps euro castle
paris: eiffel france tower baguette art fashion louvre
london: big ben bridge tea rain thames queen bus
america: eagle flag states cowboy liberty dollar new
cowboy: horse hat boot lasso west sheriff ranch saloon cattle
west: cowboy sheriff desert saloon gold east compass sunset
spy: secret agent code mask camera bug mission glasses gadget
secret: spy hidden code lock key whisper password diary mystery
code: secret spy computer password cipher morse program signal
detective: clue mystery holmes magnifier crime case badge
crime: thief police prison robber detective gun law steal
thief: steal robber mask bag crime pocket burglar jewel
police: officer badge siren cop prison arrest law radio
prison: cell guard jail bars key escape inmate lock
law: judge court lawyer police rule justice jury crime
judge: court gavel law jury trial robe sentence
rule: law king ruler order game measure guide
ruler: king measure line queen inch rule straight leader
measure: ruler tape inch scale meter cup weigh
number: digit count zero one math seven dozen total
math: number add plus sum algebra circle angle zero
circle: round ring wheel ball zero disc orbit circus
square: box block four plaza corner tile root
triangle: pyramid three angle point bermuda pizza tip
line: queue rope string row border draw ruler straight
point: dot tip needle arrow pin sharp score
needle: thread pin sharp sew eye haystack syringe
thread: needle sew silk spider yarn cotton button
cotton: soft white plant shirt candy cloth ball
silk: soft spider worm road smooth scarf thread tie
office: desk boss meeting computer paper clerk stapler phone
boss: leader chief office king mafia manager level
mafia: godfather boss crime family gang mob
gang: crime mob group street leader pack
pack: wolf bag group card gang bundle camp
wolf: howl pack moon forest fang sheep dog hunt
lion: king mane roar jungle cat safari pride africa
tiger: stripe cat jungle orange roar claw zoo
elephant: trunk tusk ivory zoo africa memory circus huge
monkey: banana ape tree zoo tail jungle chimp swing
banana: monkey yellow peel split fruit bunch bread
apple: tree red fruit pie newton core cider doctor
orange: fruit juice peel color citrus orange tangerine vitamin
lemon: sour yellow juice tea citrus tart squeeze
sour: lemon vinegar bitter candy cream grape pickle
salt: sea shaker pepper taste crystal tear mine
pepper: salt spice hot grinder bell black chili
spice: pepper hot curry ginger cinnamon herb market
pizza: cheese slice pie italy oven dough tomato delivery
italy: pizza rome pasta venice boot tower opera
pasta: noodle spaghetti italy sauce fork macaroni boil
soup: bowl spoon hot broth chicken tomato noodle
egg: shell yolk chicken omelet easter nest hatch breakfast
chicken: egg hen rooster wing feather nugget coop farm
milk: cow white calf bottle cheese glass cream
cream: ice milk whip coffee dairy sour butter
butter: bread knife churn fly cream toast milk
cake: birthday candle sweet slice icing bake party layer
cookie: biscuit chocolate jar crumb oven monster sweet
chocolate: cocoa sweet bar candy milk brown dark truffle
candy: sweet sugar lollipop gum chocolate halloween jar
holiday: christmas vacation easter beach trip festival break
christmas: santa tree gift snow reindeer december elf stocking
santa: christmas sleigh beard reindeer gift chimney claus
gift: present ribbon box birthday wrap christmas surprise
easter: egg bunny spring chocolate basket
halloween: pumpkin ghost costume witch candy trick bat spooky
pumpkin: halloween pie orange patch lantern carve seed
travel: trip map passport suitcase ticket tour flight hotel
hotel: room bed lobby pool key tourist check bell
map: atlas compass treasure route globe travel guide legend
compass: north map needle direction sailor navigate south
globe: world earth map sphere spin planet
world: earth globe cup planet country map war
earth: planet world soil ground globe dirt quake
planet: earth mars venus orbit space jupiter saturn moon
mars: red planet rover alien space god
alien: ufo space martian green abduct planet invasion
rocket: space launch moon fire astronaut missile firework
firework: rocket spark bang night celebration colorful july
bomb: explode fuse atom blast bang tick dynamite
`;
  const CN_EXTRA = 'anvil saddle harpoon parade quiver rubble scarecrow spatula trumpet umbrella velvet waffle yacht zipper accordion blizzard cannon dumpling elevator fountain gondola hammock igloo jigsaw kayak ladder magnet orchard parachute quartz raft sandwich tent unicorn volcano windmill xylophone zeppelin avalanche bagpipe cobweb drawbridge escalator fireplace glacier harmonica iceberg joystick kangaroo lighthouse mermaid necklace octopus quicksand scooter tornado umpire vase whistle zebra pottery anchor lantern bakery blacksmith carpenter gardener sailor'.split(' ');
  const CN_STOP = new Set('ace address age angle audience author bake bang bark bill bite blind boil break buy check cell cross december direction dream draw escape experiment fast fist flash flood group guide hero image inch kick level love march match measure memory mine minute mystery nap note order play post power press price program read rhythm rich roar round row run score sell sew shoot sick sign sing soft sour spell spin spooky steal straight string swing test tick tip tune vow wish win wrap write zero tear tour trick word crowd escape hot cold dark wild sweet sharp white black red blue green yellow'.split(' '));
  const CN_ASSOC = {}, CN_INV = {}, CN_CNT = {};
  CN_RAW.trim().split('\n').forEach(l => {
    const i = l.indexOf(':');
    const c = l.slice(0, i).trim();
    const ws = l.slice(i + 1).trim().split(/\s+/).filter(w => w && w !== c);
    CN_ASSOC[c] = new Set(ws);
    ws.forEach(w => { CN_CNT[w] = (CN_CNT[w] || 0) + 1; (CN_INV[w] = CN_INV[w] || new Set()).add(c); });
    (CN_INV[c] = CN_INV[c] || new Set()).add(c);
  });
  const CN_WORDS = [...new Set([...Object.keys(CN_ASSOC), ...Object.keys(CN_CNT).filter(w => CN_CNT[w] >= 2), ...CN_EXTRA])].filter(w => !CN_STOP.has(w) && w.length >= 3).sort();
  const CN_CLUES = Object.keys(CN_ASSOC);

  const cnRel = (clue, w) => {
    let s = 0;
    const A = CN_ASSOC[clue];
    if (A && A.has(w)) s = 1;
    if (CN_ASSOC[w] && CN_ASSOC[w].has(clue)) s = Math.max(s, .9);
    const a = CN_INV[clue], b = CN_INV[w];
    if (a && b) { let k = 0; for (const x of a) if (b.has(x)) k++; s = Math.max(s, Math.min(.8, k * .24)); }
    if (clue.length >= 4 && w.length >= 4 && (w.includes(clue) || clue.includes(w))) s = Math.max(s, .75);
    if (clue.length >= 4 && w.length >= 4 && clue.slice(0, 4) === w.slice(0, 4)) s = Math.max(s, .5);
    return s;
  };
  const cnClueOk = (w, board) => {
    w = w.toLowerCase();
    if (!/^[a-z][a-z-]{1,19}$/.test(w)) return 'The clue must be one word (letters only).';
    if (tame(w) !== w) return 'Pick another clue.';
    for (const b of board) {
      if (!b.open) continue;
      const x = b.w;
      if (x === w) return 'That word is on the board.';
      if (w.length >= 4 && x.length >= 4 && (w.includes(x) || x.includes(w))) return 'The clue is too close to a board word.';
    }
    return '';
  };
  function cnPickClue(board, own, bad, soft, used) {
    const kind = new Map();
    own.forEach(i => kind.set(i, 'o')); bad.forEach(i => kind.set(i, 'b')); soft.forEach(i => kind.set(i, 's'));
    const cards = board.map((b, i) => ({ i, w: b.w })).filter(x => board[x.i].open && kind.has(x.i));
    let best = [], bestSc = -1e9;
    for (const c of CN_CLUES) {
      if (used.has(c) || cnClueOk(c, board)) continue;
      const arr = [];
      for (const x of cards) { const r = cnRel(c, x.w); if (r >= .3) arr.push({ k: kind.get(x.i), r }); }
      arr.sort((a, b) => b.r - a.r);
      let run = 0;
      while (run < arr.length && arr[run].k === 'o' && (run === 0 || arr[run].r >= .45)) run++;
      if (!run) continue;
      const nx = arr[run];
      let pen = nx ? (nx.k === 'b' ? 9 : nx.k === 's' ? 2.5 : 0) : 0, ob = 0, os = 0, oo = 0;
      arr.slice(run + 1).forEach(a => { if (a.k === 'b') ob++; else if (a.k === 's') os++; else if (a.r >= .45) oo++; });
      const sc = Math.min(run, 4) * 3 + oo * .4 - pen - ob * 2.5 - os * .6 + Math.random() * .6;
      if (sc > bestSc + .4) { bestSc = sc; best = [{ c, o: run, sc }]; }
      else if (sc > bestSc - .4) best.push({ c, o: run, sc });
    }
    if (!best.length) {
      const i = own[rnd(own.length)];
      const alt = ['thing', 'item', 'object', 'stuff', 'matter'].find(x => !used.has(x) && !cnClueOk(x, board)) || 'thing';
      return { w: alt, n: 1, hint: board[i].w };
    }
    best.sort((a, b) => b.sc - a.sc);
    const pk = best[rnd(Math.min(3, best.length))];
    return { w: pk.c, n: Math.max(1, Math.min(4, pk.o)) };
  }
  function cnDeal() {
    const out = new Set();
    for (const c of shuf(CN_CLUES.slice())) {
      if (out.size >= 20) break;
      shuf([...CN_ASSOC[c]]).filter(w => !out.has(w) && !/[ -]/.test(w)).slice(0, 3 + rnd(2)).forEach(w => out.add(w));
    }
    for (const w of shuf(CN_WORDS.slice())) { if (out.size >= 25) break; out.add(w); }
    return shuf([...out]).slice(0, 25);
  }
  function cnPickGuess(board, cands, clue, made, n) {
    const sc = cands.map(i => ({ i, s: cnRel(clue.toLowerCase(), board[i].w) + Math.random() * .06 })).sort((a, b) => b.s - a.s);
    if (!sc.length) return -1;
    const top = sc[0];
    if (made >= 1 && (top.s < .3 || (n > 0 && made >= n && top.s < .8))) return -1;
    return top.i;
  }

  function cnCreate(seats, opt) {
    const duet = opt.mode === 'duet';
    if (duet) { while (seats.length < 2) seats.push({ id: null, name: 'Ada', bot: true }); seats.length = 2; }
    const lead = i => i === 0 || (opt.leader && opt.leader() && opt.leader() === seats[i].id);
    const s = {
      duet, phase: duet ? 'play' : 'setup', round: 0, series: { r: 0, b: 0, w: 0, l: 0 }, tm: [], spy: [], botSpy: { r: false, b: false },
      board: [], key: [], rev: [], turn: 'r', start: 'r', clue: null, left: 0, made: 0, log: [], winner: null, why: '', marks: [], at: 0,
      fill: !!opt.local || !!opt.bots, used: new Set(), errs: {}, eid: 0, sel: []
    };
    const E = {
      seats, s,
      shift(ms) { if (s.at) s.at += ms; },
      botify(i) { seats[i].bot = true; seats[i].name = seats[i].name + ' (bot)'; s.at = Date.now() + 600; },
      view: null, act: null, tick: null
    };
    const fail = (i, m) => { s.errs[i] = { m, id: ++s.eid }; return true; };
    const sched = ms => { s.at = Date.now() + ms; };
    const other = t => (t === 'r' ? 'b' : 'r');
    const isBot = i => i < 0 || seats[i].bot;

    function assign() {
      const idx = shuf(seats.map((x, i) => i));
      idx.forEach((i, k) => { s.tm[i] = k % 2 ? 'b' : 'r'; s.spy[i] = false; });
      s.botSpy = { r: false, b: false };
    }
    function spyIdx(t) { return seats.findIndex((x, i) => s.tm[i] === t && s.spy[i]); }
    function opsOf(t) { return seats.map((x, i) => i).filter(i => s.tm[i] === t && !s.spy[i]); }
    function setupErr() {
      if (s.fill) {
        for (const t of ['r', 'b']) if (!seats.some((x, i) => s.tm[i] === t)) return 'Each team needs at least one player.';
        return '';
      }
      for (const t of ['r', 'b']) {
        const sp = spyIdx(t);
        if (sp < 0 || seats[sp].bot) return 'Each team needs a spymaster.';
        if (!opsOf(t).some(i => !seats[i].bot)) return 'Each team needs an operative.';
      }
      return '';
    }
    function newBoardClassic() {
      s.round++;
      const ws = cnDeal();
      s.board = ws.map(w => ({ w, open: true }));
      s.start = Math.random() < .5 ? 'r' : 'b';
      const k = [];
      for (let i = 0; i < 9; i++) k.push(s.start);
      for (let i = 0; i < 8; i++) k.push(other(s.start));
      for (let i = 0; i < 7; i++) k.push('n');
      k.push('a');
      s.key = shuf(k);
      s.rev = Array(25).fill(null);
      s.turn = s.start; s.clue = null; s.left = 0; s.made = 0; s.log = []; s.winner = null; s.why = ''; s.marks = []; s.used = new Set();
    }
    function beginClassic() {
      for (const t of ['r', 'b']) {
        let sp = spyIdx(t);
        if (sp < 0) {
          const bots = seats.map((x, i) => i).filter(i => s.tm[i] === t && seats[i].bot);
          if (bots.length) { sp = bots[0]; s.spy[sp] = true; s.botSpy[t] = false; }
          else s.botSpy[t] = true;
        } else s.botSpy[t] = false;
      }
      newBoardClassic();
      s.phase = 'play';
      sched(1200);
    }
    function newBoardDuet() {
      s.round++;
      const ws = cnDeal();
      s.board = ws.map(w => ({ w, open: true }));
      const cells = shuf([...Array(25).keys()]);
      const kA = Array(25).fill('n'), kB = Array(25).fill('n');
      const take = (n, a, b) => { for (let j = 0; j < n; j++) { const c = cells.pop(); kA[c] = a; kB[c] = b; } };
      take(3, 'g', 'g'); take(5, 'g', 'n'); take(1, 'g', 'a'); take(5, 'n', 'g'); take(1, 'a', 'g'); take(1, 'a', 'a'); take(1, 'a', 'n'); take(1, 'n', 'a');
      s.keys = [kA, kB];
      s.found = Array(25).fill(false); s.tn = Array(25).fill(0);
      s.tokens = 9; s.turn = rnd(2); s.dphase = 'clue'; s.clue = null; s.left = 0; s.made = 0; s.log = []; s.winner = null; s.why = ''; s.sel = [-1, -1]; s.used = new Set(); s.sd = -1;
    }
    if (duet) { newBoardDuet(); sched(1200); } else assign();

    const remaining = t => s.key.reduce((n, c, i) => n + (c === t && !s.rev[i] ? 1 : 0), 0);
    const dTotal = () => s.keys[0].reduce((n, c, i) => n + (c === 'g' || s.keys[1][i] === 'g' ? 1 : 0), 0);
    const dFound = () => s.found.filter(Boolean).length;
    const dDead = i => {
      if (s.found[i]) return true;
      const a = s.keys[0][i] === 'g' && !(s.tn[i] & 1), b = s.keys[1][i] === 'g' && !(s.tn[i] & 2);
      return !a && !b && s.tn[i] !== 0;
    };
    const dOpenFor = (i, k) => !s.found[i] && !(s.tn[i] & (1 << k)) && !dDead(i);

    function endGameClassic(w, why) {
      s.phase = 'over'; s.winner = w; s.why = why; s.series[w]++; s.at = 0;
      s.board.forEach(b => { b.open = true; });
    }
    function nextTurn() {
      s.turn = other(s.turn); s.clue = null; s.left = 0; s.made = 0; s.marks = []; sched(1500);
    }
    function revealClassic(i, by) {
      const c = s.key[i];
      s.rev[i] = c; s.board[i].open = false; s.made++;
      s.log.push({ k: 'rev', tm: s.turn, w: s.board[i].w, c, by });
      s.marks = [];
      if (c === 'a') { endGameClassic(other(s.turn), 'assassin'); return; }
      if (remaining('r') === 0) { endGameClassic('r', 'agents'); return; }
      if (remaining('b') === 0) { endGameClassic('b', 'agents'); return; }
      if (c === s.turn) {
        s.left--;
        if (s.left <= 0) { s.log.push({ k: 'end', tm: s.turn }); nextTurn(); } else sched(1100);
      } else { s.log.push({ k: 'end', tm: s.turn }); nextTurn(); }
    }
    function dReveal(i, by) {
      const g = s.turn;
      const c = s.keys[g][i];
      s.made++; s.sel = [-1, -1];
      if (c === 'a') {
        s.log.push({ k: 'drev', w: s.board[i].w, c: 'a', by });
        s.phase = 'over'; s.winner = 'lose'; s.why = 'assassin'; s.at = 0; s.series.l++;
        return;
      }
      if (c === 'g') {
        s.found[i] = true; s.board[i].open = false;
        s.log.push({ k: 'drev', w: s.board[i].w, c: 'g', by });
        if (dFound() >= dTotal()) { s.phase = 'over'; s.winner = 'win'; s.why = 'agents'; s.at = 0; s.series.w++; return; }
        s.left--;
        if (s.left <= 0) dEndTurn(); else sched(1100);
        return;
      }
      s.tn[i] |= 1 << g;
      if (dDead(i)) s.board[i].open = false;
      s.log.push({ k: 'drev', w: s.board[i].w, c: 'n', by });
      dEndTurn();
    }
    function dEndTurn() {
      s.log.push({ k: 'dend' });
      s.tokens--;
      s.turn = 1 - s.turn; s.clue = null; s.left = 0; s.made = 0; s.sel = [-1, -1];
      if (s.tokens <= 0) { s.dphase = 'sudden'; s.sd = s.turn; s.log.push({ k: 'sudden' }); }
      else s.dphase = 'clue';
      sched(1500);
    }
    function dSudden(i, by) {
      const g = 1 - s.sd;
      const c = s.keys[g][i];
      if (c === 'a') {
        s.log.push({ k: 'drev', w: s.board[i].w, c: 'a', by });
        s.phase = 'over'; s.winner = 'lose'; s.why = 'assassin'; s.at = 0; s.series.l++;
        return;
      }
      if (c === 'g') {
        s.found[i] = true; s.board[i].open = false;
        s.log.push({ k: 'drev', w: s.board[i].w, c: 'g', by });
        if (dFound() >= dTotal()) { s.phase = 'over'; s.winner = 'win'; s.why = 'agents'; s.at = 0; s.series.w++; return; }
        sched(1100);
        return;
      }
      s.log.push({ k: 'drev', w: s.board[i].w, c: 'n', by });
      s.phase = 'over'; s.winner = 'lose'; s.why = 'bystander'; s.at = 0; s.series.l++;
    }

    E.act = function (i, a, priv) {
      if (!a || typeof a.k !== 'string') return false;
      if (s.phase === 'setup') {
        if (a.k === 'team' && (a.tm === 'r' || a.tm === 'b')) {
          if (s.tm[i] !== a.tm) { s.tm[i] = a.tm; s.spy[i] = false; }
          return true;
        }
        if (a.k === 'spy') {
          if (s.spy[i]) { s.spy[i] = false; return true; }
          const t = s.tm[i], cur = spyIdx(t);
          if (cur >= 0 && !seats[cur].bot) return fail(i, 'Your team already has a human spymaster.');
          if (cur >= 0) s.spy[cur] = false;
          s.spy[i] = true;
          return true;
        }
        if (a.k === 'shuf' && priv) { assign(); return true; }
        if (a.k === 'start' && priv) {
          const e = setupErr();
          if (e) return fail(i, e);
          beginClassic();
          return true;
        }
        return false;
      }
      if (s.phase === 'over') {
        if (a.k === 'again' && priv) {
          if (duet) { s.phase = 'play'; newBoardDuet(); sched(1200); }
          else { s.phase = 'setup'; s.board = []; s.rev = []; }
          return true;
        }
        return false;
      }
      if (duet) {
        if (s.dphase === 'clue' && a.k === 'clue' && i === s.turn) {
          const w = String(a.w || '').trim().toLowerCase();
          const err = cnClueOk(w, s.board.map((b, k) => ({ w: b.w, open: !s.found[k] })));
          if (err) return fail(i, err);
          if (s.used.has(w)) return fail(i, 'That clue was already used.');
          const n = a.n === 'inf' ? -1 : clamp(parseInt(a.n, 10) || 0, 0, 9);
          s.used.add(w);
          s.clue = { w: w.toUpperCase(), n, by: i };
          s.left = n <= 0 ? 99 : n + 1; s.made = 0; s.dphase = 'guess';
          s.log.push({ k: 'dclue', w: s.clue.w, n, by: i });
          sched(1300);
          return true;
        }
        if (s.dphase === 'guess' && i === 1 - s.turn) {
          if (a.k === 'sel') { s.sel[i] = s.sel[i] === a.i ? -1 : a.i; return true; }
          if (a.k === 'rev' && Number.isInteger(a.i) && a.i >= 0 && a.i < 25 && dOpenFor(a.i, s.turn)) { dReveal(a.i, i); return true; }
          if (a.k === 'end' && s.made >= 1) { dEndTurn(); return true; }
        }
        if (s.dphase === 'sudden' && i === s.sd) {
          if (a.k === 'sel') { s.sel[i] = s.sel[i] === a.i ? -1 : a.i; return true; }
          if (a.k === 'rev' && Number.isInteger(a.i) && a.i >= 0 && a.i < 25 && dOpenFor(a.i, 1 - s.sd)) { dSudden(a.i, i); return true; }
        }
        return false;
      }
      if (s.phase !== 'play') return false;
      if (a.k === 'skip' && priv && !opt.local) { s.log.push({ k: 'end', tm: s.turn }); nextTurn(); return true; }
      const mine = s.tm[i] === s.turn;
      if (a.k === 'clue' && mine && s.spy[i] && !s.clue) {
        const w = String(a.w || '').trim().toLowerCase();
        const err = cnClueOk(w, s.board.map((b, k) => ({ w: b.w, open: !s.rev[k] })));
        if (err) return fail(i, err);
        if (s.used.has(w)) return fail(i, 'That clue was already used.');
        const n = a.n === 'inf' ? -1 : clamp(parseInt(a.n, 10) || 0, 0, 9);
        s.used.add(w);
        s.clue = { w: w.toUpperCase(), n, by: i };
        s.left = n <= 0 ? 99 : n + 1; s.made = 0;
        s.log.push({ k: 'clue', tm: s.turn, w: s.clue.w, n, by: i });
        sched(1300);
        return true;
      }
      if (!s.clue || !mine || s.spy[i]) return false;
      if (a.k === 'sel' && Number.isInteger(a.i) && a.i >= 0 && a.i < 25 && !s.rev[a.i]) {
        s.marks[i] = s.marks[i] === a.i ? -1 : a.i;
        return true;
      }
      if (a.k === 'rev' && Number.isInteger(a.i) && a.i >= 0 && a.i < 25 && !s.rev[a.i]) { revealClassic(a.i, i); return true; }
      if (a.k === 'end' && s.made >= 1) { s.log.push({ k: 'end', tm: s.turn }); nextTurn(); return true; }
      return false;
    };

    E.tick = function (now) {
      if (s.phase !== 'play' || !s.at || now < s.at) return false;
      if (duet) {
        if (s.dphase === 'clue') {
          const g = s.turn;
          if (!seats[g].bot) return false;
          const own = [], bad = [], soft = [];
          s.board.forEach((b, k) => {
            if (s.found[k]) return;
            const c = s.keys[g][k];
            if (c === 'g') own.push(k); else if (c === 'a' && !dDead(k)) bad.push(k); else if (!dDead(k)) soft.push(k);
          });
          let pick;
          if (!own.length) {
            pick = { w: cnPickClue(s.board.map((b, k) => ({ w: b.w, open: !dDead(k) })), [soft[0] === undefined ? 0 : soft[0]], bad, [], s.used).w, n: 0 };
          } else pick = cnPickClue(s.board.map((b, k) => ({ w: b.w, open: !s.found[k] })), own, bad, soft, s.used);
          s.used.add(pick.w);
          s.clue = { w: pick.w.toUpperCase(), n: pick.n, by: g };
          s.left = pick.n + 1; s.made = 0; s.dphase = 'guess';
          s.log.push({ k: 'dclue', w: s.clue.w, n: pick.n, by: g });
          sched(1800);
          return true;
        }
        if (s.dphase === 'guess') {
          const h = 1 - s.turn;
          if (!seats[h].bot) return false;
          const cands = s.board.map((b, k) => k).filter(k => dOpenFor(k, s.turn));
          const k = cnPickGuess(s.board, cands, s.clue.w, s.made, s.clue.n);
          if (k < 0) { dEndTurn(); return true; }
          dReveal(k, h);
          return true;
        }
        if (s.dphase === 'sudden') {
          if (!seats[s.sd].bot) return false;
          const g = 1 - s.sd;
          const cands = s.board.map((b, k) => k).filter(k => dOpenFor(k, g));
          const mine = cands.filter(k => s.keys[s.sd][k] === 'n');
          const safe = mine.length ? mine : cands.filter(k => s.keys[s.sd][k] !== 'a');
          const k = (safe.length ? safe : cands)[rnd((safe.length ? safe : cands).length)];
          if (k === undefined) return false;
          dSudden(k, s.sd);
          return true;
        }
        return false;
      }
      const t = s.turn;
      if (!s.clue) {
        const sp = s.botSpy[t] ? -1 : spyIdx(t);
        if (!(s.botSpy[t] || (sp >= 0 && seats[sp].bot))) return false;
        const own = [], bad = [], soft = [];
        s.board.forEach((b, k) => {
          if (s.rev[k]) return;
          const c = s.key[k];
          if (c === t) own.push(k); else if (c === 'a' || c === other(t)) bad.push(k); else soft.push(k);
        });
        const pick = cnPickClue(s.board.map((b, k) => ({ w: b.w, open: !s.rev[k] })), own, bad, soft, s.used);
        s.used.add(pick.w);
        s.clue = { w: pick.w.toUpperCase(), n: pick.n, by: sp };
        s.left = pick.n + 1; s.made = 0;
        s.log.push({ k: 'clue', tm: t, w: s.clue.w, n: pick.n, by: sp });
        sched(2200);
        return true;
      }
      if (opsOf(t).some(i => !seats[i].bot)) return false;
      const cands = s.board.map((b, k) => k).filter(k => !s.rev[k]);
      const k = cnPickGuess(s.board, cands, s.clue.w, s.made, s.clue.n);
      if (k < 0) { s.log.push({ k: 'end', tm: t }); nextTurn(); return true; }
      revealClassic(k, -1);
      return true;
    };

    E.view = function (i) {
      const v = { g: 'cn', duet, phase: s.phase, me: i, lead: lead(i), round: s.round, series: s.series, err: s.errs[i] || null, fill: s.fill };
      v.seats = seats.map((x, j) => ({ n: x.name, bot: x.bot, tm: s.tm[j] || null, spy: !!s.spy[j], lead: lead(j), you: j === i }));
      if (duet) {
        const g = s.turn, over = s.phase === 'over';
        v.turn = g; v.dphase = s.dphase; v.tokens = s.tokens; v.clue = s.clue; v.left = s.left >= 99 ? -1 : s.left; v.made = s.made;
        v.mykey = s.keys[i];
        v.board = s.board.map((b, k) => ({ w: b.w, f: s.found[k], tn: s.tn[k], dead: dDead(k) && !s.found[k], k: over ? [s.keys[0][k], s.keys[1][k]] : null }));
        v.sel = s.sel[i]; v.sd = s.sd;
        v.found = dFound(); v.total = dTotal();
        v.log = s.log.slice(-40);
        v.winner = s.winner; v.why = s.why;
        v.canAct = s.phase === 'play' && ((s.dphase === 'clue' && i === g) || (s.dphase === 'guess' && i === 1 - g) || (s.dphase === 'sudden' && i === s.sd));
        return v;
      }
      v.turn = s.turn; v.start = s.start;
      v.botSpy = s.botSpy;
      if (s.phase === 'setup') { v.setupErr = setupErr(); return v; }
      const spyView = s.spy[i] || s.phase === 'over';
      const mk = [];
      s.marks.forEach((m, j) => { if (m >= 0 && m !== undefined) (mk[m] = mk[m] || []).push(j); });
      v.board = s.board.map((b, k) => ({ w: b.w, c: s.rev[k], k: spyView ? s.key[k] : null, m: mk[k] || null }));
      v.clue = s.clue; v.left = s.left >= 99 ? -1 : s.left; v.made = s.made;
      v.rem = { r: remaining('r'), b: remaining('b') };
      v.sel = s.marks[i] === undefined ? -1 : s.marks[i];
      v.log = s.log.slice(-40);
      v.winner = s.winner; v.why = s.why;
      v.opsLive = opsOf(s.turn).some(j => !seats[j].bot);
      return v;
    };
    return E;
  }
  const CN_TN = { r: 'Red', b: 'Blue' };
  const cnArt = c => {
    const w = 'fill="rgba(255,255,255,.92)"';
    if (c === 'a') return `<svg viewBox="0 0 48 48"><path ${w} d="M24 5c-10 0-16 6.5-16 15 0 5.500 3 8.500 6.500 10.500V38h19v-7.500C37 28.500 40 25.500 40 20 40 11.500 34 5 24 5z"/><circle cx="17.500" cy="21" r="4.500" fill="#14141a"/><circle cx="30.500" cy="21" r="4.500" fill="#14141a"/><path d="M24 25l-2.500 5h5z" fill="#14141a"/><path d="M19 38v5M24 38v5M29 38v5" stroke="#14141a" stroke-width="2" stroke-linecap="round"/></svg>`;
    if (c === 'n') return `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="31" rx="19" ry="5.500" fill="rgba(70,55,30,.7)"/><path fill="rgba(70,55,30,.7)" d="M12 31c0-13 5-19 12-19s12 6 12 19z"/><rect x="12" y="25" width="24" height="3.500" fill="rgba(255,235,190,.7)"/><circle cx="24" cy="40" r="2" fill="rgba(70,55,30,.6)"/></svg>`;
    return `<svg viewBox="0 0 48 48"><circle cx="24" cy="14" r="8.500" ${w}/><path ${w} d="M6 45c0-11 8-18 18-18s18 7 18 18z"/><path d="M19 28l5 9 5-9" fill="rgba(0,0,0,.28)"/><path d="M24 37l-2-4h4z" fill="rgba(0,0,0,.4)"/></svg>`;
  };

  const CN_HOW = `<p class="k">Codenames</p><h3>How to play</h3>
<ul>
<li><b>Two teams, Red and Blue.</b> Each has one spymaster who sees the secret key card; everyone else is an operative.</li>
<li>The spymaster gives <b>one word and a number</b>. The word links several of their team's cards, the number says how many.</li>
<li>Operatives pick a card (tap to select, tap again or press Reveal). Your agent: keep guessing. Up to <b>number + 1</b> guesses (the "+1" rule); 0 or the infinity sign means unlimited.</li>
<li>A bystander or the other team's agent ends your turn. <b>The assassin loses the game on the spot.</b></li>
<li>The first team to reveal all its agents wins. The starting team has 9 agents, the other 8.</li>
<li>The clue cannot be a word on the board, or part of one.</li>
<li><b>Duet:</b> two players, one team. Each has a key; you take turns giving clues and guessing against your partner's key. Find all 15 agents before 9 turns run out. If the turns run out, sudden death follows: no more clues, and any wrong guess, even a bystander, loses.</li>
</ul>`;

  function cnMenu(o) {
    return `<h2>Codenames</h2>
<p class="sub">Two spymasters, one-word clues, 25 secret words. Find your agents and dodge the assassin.</p>
<div class="cn-card"><h4>Classic · 4 to 10 players</h4>
<button class="cn-btn wide" data-a="cn-online">Play online</button>
<button class="cn-btn alt wide" data-a="cn-practice">Practice with bots</button>
<div class="cn-row"><span>Practice players (you + bots)</span><select class="cn-in" data-o="size">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<option value="${n}"${(+o.size || 4) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>
<div class="cn-card"><h4>Duet · co-op for 2</h4>
<button class="cn-btn wide" data-a="cn-duet-online">Play Duet online</button>
<button class="cn-btn alt wide" data-a="cn-duet-practice">Duet with a bot partner</button></div>
<button class="cn-btn alt sm" data-a="how">How to play</button>`;
  }
  const cnActs = {
    'cn-online': X => { X.opts.mode = 'classic'; X.save(); X.online(); },
    'cn-practice': X => { X.opts.mode = 'classic'; X.save(); X.practice(); },
    'cn-duet-online': X => { X.opts.mode = 'duet'; X.save(); X.online(); },
    'cn-duet-practice': X => { X.opts.mode = 'duet'; X.save(); X.practice(); }
  };

  function cnUi(el, ctl) {
    const api = ctl.api;
    el.innerHTML = `<div class="cn-top"><span class="cn-chip on">CODENAMES</span><span class="cn-chip cn-ser"></span><span class="grow"></span><span class="cn-net"><i></i><span>Practice</span></span><button class="cn-btn alt sm" data-a="how">Rules</button><button class="cn-btn alt sm" data-a="leave">Menu</button></div>
<div class="cn-stage"><div class="cn-setup" hidden></div><div class="cn-play" hidden><div class="cn-hud"></div><div class="cn-board noanim"></div><div class="cn-act"></div></div><aside class="cn-side" hidden></aside></div>`;
    const setupEl = el.querySelector('.cn-setup'), playEl = el.querySelector('.cn-play'), hudEl = el.querySelector('.cn-hud'), boardEl = el.querySelector('.cn-board'), actEl = el.querySelector('.cn-act'), sideEl = el.querySelector('.cn-side'), serEl = el.querySelector('.cn-ser');
    let cards = [], sig = '', V = null, prev = null, lastErr = 0, wins = 0, counted = '', draft = { clue: '', num: '1' };

    const me = v => v.seats[v.me];
    const nm = (v, i) => (i >= 0 && v.seats[i] ? v.seats[i].n : 'Bot');
    const colName = (c) => c === 'r' ? 'Red' : 'Blue';

    function buildBoard(v) {
      const s = v.board.map(b => b.w).join(',');
      if (s === sig) return;
      sig = s;
      boardEl.classList.add('noanim');
      boardEl.innerHTML = v.board.map((b, i) => `<div class="cn-c" data-a="card" data-i="${i}"><div class="in"><div class="f"><span class="w${b.w.length > 9 ? ' l' : ''}">${esc(b.w.toUpperCase())}</span></div><div class="b"></div></div><div class="mk"></div></div>`).join('');
      cards = [...boardEl.children];
      api.timeout(() => boardEl.classList.remove('noanim'), 120);
    }
    function paintBoard(v) {
      v.board.forEach((b, i) => {
        const c = cards[i];
        if (!c) return;
        let cov, key = null;
        if (v.duet) { cov = b.f ? 'g' : b.dead ? 'n' : null; key = v.phase === 'over' ? null : v.mykey[i]; }
        else { cov = b.c; key = b.k; }
        const was = c.dataset.cov || '';
        if ((cov || '') !== was) {
          c.dataset.cov = cov || '';
          c.querySelector('.b').innerHTML = cov ? cnArt(cov === 'g' ? 'r' : cov === 'r' || cov === 'b' ? 'r' : cov) : '';
          c.classList.remove('r', 'b', 'n', 'a', 'g', 'cov');
          if (cov) { c.classList.add(cov, 'cov'); if (cov === 'a' && !boardEl.classList.contains('noanim')) boardEl.classList.add('shake'); }
        }
        c.classList.remove('kr', 'kb', 'kn', 'ka', 'kg', 'half', 'sel');
        if (key && !cov) c.classList.add('k' + key);
        if (v.duet && v.phase === 'over' && !cov && b.k) c.classList.add('k' + (b.k[0] === 'g' || b.k[1] === 'g' ? 'g' : b.k[0] === 'a' || b.k[1] === 'a' ? 'a' : 'n'));
        if (v.duet && !cov && b.tn) c.classList.add('half');
        if (v.sel === i && !cov) c.classList.add('sel');
        const mk = c.querySelector('.mk');
        mk.innerHTML = !cov && b.m ? b.m.map(j => `<i>${esc(nm(v, j).charAt(0).toUpperCase())}</i>`).join('') : '';
      });
      if (boardEl.classList.contains('shake')) api.timeout(() => boardEl.classList.remove('shake'), 700);
    }

    function renderSetup(v) {
      const col = t => {
        const list = v.seats.map((s, i) => ({ s, i })).filter(x => x.s.tm === t);
        const bs = v.fill && !list.some(x => x.s.spy) ? '<div class="cn-seat dim"><span class="av bot" style="--h:200">B</span><span class="nm">Bot spymaster</span></div>' : '';
        return `<div class="cn-team ${t}"><div class="th"><b>${CN_TN[t]} team</b><button class="cn-btn sm ${me(v).tm === t ? 'alt' : ''}" data-a="team" data-t="${t}" ${me(v).tm === t ? 'disabled' : ''}>Join</button></div>
${list.map(x => `<div class="cn-seat${x.s.you ? ' you' : ''}">${avatar(x.s.n, x.i, x.s.bot)}<span class="nm">${esc(x.s.n)}${x.s.you ? ' (you)' : ''}</span>${x.s.spy ? '<span class="cn-chip on">SPYMASTER</span>' : '<span class="cn-chip">operative</span>'}${x.s.bot ? '<span class="cn-chip">bot</span>' : ''}</div>`).join('')}${bs}</div>`;
      };
      const m = me(v);
      setupEl.innerHTML = `<h3>Pick your team</h3><p class="cn-hint">Choose a side. Each team has one spymaster who sees the key card${v.fill ? '. Bots fill any empty role.' : ' and at least one operative.'}</p>
<div class="cn-teams">${col('r')}${col('b')}</div>
<div class="cn-setrow"><button class="cn-btn alt" data-a="spy">${m.spy ? 'Step down as spymaster' : 'Become spymaster'}</button>
${v.lead ? `<button class="cn-btn alt" data-a="shuf">Shuffle teams</button><button class="cn-btn good" data-a="start" ${v.setupErr ? 'disabled' : ''}>Start game</button>` : '<span class="cn-hint">Waiting for the host to start...</span>'}</div>
${v.lead && v.setupErr ? `<p class="cn-hint warn">${esc(v.setupErr)}</p>` : ''}`;
    }

    function turnText(v) {
      if (v.phase === 'over') return '';
      const m = me(v);
      if (v.duet) {
        const g = v.turn;
        if (v.dphase === 'clue') return g === v.me ? 'Your turn: give your partner a clue.' : nm(v, g) + ' is thinking of a clue...';
        if (v.dphase === 'guess') return g === v.me ? 'Your partner is guessing from your key.' : 'Your turn: guess your partner\'s agents.';
        return v.sd === v.me ? 'Sudden death: pick a card.' : nm(v, v.sd) + ' is picking in sudden death.';
      }
      const T = CN_TN[v.turn];
      if (!v.clue) return m.tm === v.turn && m.spy ? 'Your turn: give a clue.' : `${T} spymaster is thinking...`;
      if (m.tm === v.turn && !m.spy) return 'Your turn: find your agents.';
      return m.tm === v.turn ? 'Your operatives are guessing.' : `${T} operatives are guessing.`;
    }

    function renderHud(v) {
      if (v.duet) {
        const clue = v.clue ? `<div class="cn-clue duet"><small>CLUE</small><b>${esc(v.clue.w)}</b><em>${v.clue.n < 0 ? '∞' : v.clue.n}</em></div>` : `<div class="cn-clue empty">${v.dphase === 'sudden' ? 'SUDDEN DEATH' : 'Waiting for a clue'}</div>`;
        hudEl.innerHTML = `<div class="cn-tile g"><b>${v.found}/${v.total}</b><small>agents found</small></div><div class="cn-mid">${clue}<div class="cn-turn">${esc(turnText(v))}</div></div><div class="cn-tile t"><b>${Math.max(0, v.tokens)}</b><small>turns left</small></div>`;
        return;
      }
      const cl = v.clue ? `<div class="cn-clue ${v.turn}"><small>${CN_TN[v.turn].toUpperCase()} CLUE</small><b>${esc(v.clue.w)}</b><em>${v.clue.n < 0 ? '∞' : v.clue.n}</em>${v.left > 0 ? `<span class="cn-chip">${v.left} guess${v.left === 1 ? '' : 'es'} left</span>` : ''}</div>` : `<div class="cn-clue empty ${v.turn}">${CN_TN[v.turn]} spymaster...</div>`;
      hudEl.innerHTML = `<div class="cn-tile r${v.turn === 'r' && v.phase !== 'over' ? ' on' : ''}"><b>${v.rem.r}</b><small>red left${v.start === 'r' ? ' · first' : ''}</small></div><div class="cn-mid">${cl}<div class="cn-turn">${esc(turnText(v))}</div></div><div class="cn-tile b${v.turn === 'b' && v.phase !== 'over' ? ' on' : ''}"><b>${v.rem.b}</b><small>blue left${v.start === 'b' ? ' · first' : ''}</small></div>`;
    }

    function renderAct(v) {
      if (v.phase === 'over') { actEl.innerHTML = ''; return; }
      const m = me(v);
      let html = '';
      const clueForm = `<div class="cn-form"><input class="cn-in" data-k="clue" maxlength="20" placeholder="One word clue" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(draft.clue)}"><select class="cn-in" data-k="num">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option value="${n}"${draft.num === String(n) ? ' selected' : ''}>${n}</option>`).join('')}<option value="inf"${draft.num === 'inf' ? ' selected' : ''}>∞</option></select><button class="cn-btn good" data-a="clue">Give clue</button></div>`;
      const guessBar = () => {
        const c = v.sel >= 0 && v.board[v.sel] ? v.board[v.sel].w.toUpperCase() : '';
        return `<div class="cn-form"><span class="cn-sel">${c ? 'Selected: <b>' + esc(c) + '</b>' : 'Tap a card to select it'}</span><button class="cn-btn good" data-a="reveal" ${c ? '' : 'disabled'}>Reveal</button><button class="cn-btn alt" data-a="end" ${v.made >= 1 ? '' : 'disabled'}>End turn</button></div>`;
      };
      if (v.duet) {
        if (v.dphase === 'clue' && v.turn === v.me) html = clueForm;
        else if (v.dphase === 'guess' && v.turn !== v.me) html = guessBar();
        else if (v.dphase === 'sudden' && v.sd === v.me) html = `<div class="cn-form"><span class="cn-sel">${v.sel >= 0 && v.board[v.sel] ? 'Selected: <b>' + esc(v.board[v.sel].w.toUpperCase()) + '</b>' : 'Tap a card to select it'}</span><button class="cn-btn good" data-a="reveal" ${v.sel >= 0 ? '' : 'disabled'}>Reveal</button></div>`;
      } else if (m.tm === v.turn) {
        if (!v.clue && m.spy) html = clueForm;
        else if (v.clue && !m.spy) html = guessBar();
      }
      if (!html && !v.duet && v.lead && ctl.online) html = `<div class="cn-form"><span class="cn-sel">Someone away? The party leader can pass the turn.</span><button class="cn-btn alt" data-a="skip">Skip turn</button></div>`;
      actEl.innerHTML = html;
    }

    function logHtml(v) {
      const rows = v.log.slice().reverse().slice(0, 14).map(e => {
        if (e.k === 'clue') return `<div class="lg ${e.tm}"><b>${CN_TN[e.tm]}</b> clue <b>${esc(e.w)} ${e.n < 0 ? '∞' : e.n}</b></div>`;
        if (e.k === 'dclue') return `<div class="lg"><b>${esc(nm(v, e.by))}</b> clue <b>${esc(e.w)} ${e.n < 0 ? '∞' : e.n}</b></div>`;
        if (e.k === 'rev') return `<div class="lg ${e.c}">${esc(e.by >= 0 ? nm(v, e.by) : 'Bots')}: <b>${esc(e.w.toUpperCase())}</b> ${e.c === 'a' ? 'was the assassin!' : e.c === 'n' ? 'bystander' : e.c === e.tm ? 'agent' : 'enemy agent'}</div>`;
        if (e.k === 'drev') return `<div class="lg ${e.c}">${esc(nm(v, e.by))}: <b>${esc(e.w.toUpperCase())}</b> ${e.c === 'a' ? 'was an assassin!' : e.c === 'n' ? 'bystander' : 'agent found'}</div>`;
        if (e.k === 'end' || e.k === 'dend') return '<div class="lg dim">turn ended</div>';
        return '<div class="lg dim">Sudden death: no more clues</div>';
      });
      return rows.join('') || '<div class="lg dim">No moves yet</div>';
    }
    function keyCard(v) {
      if (v.duet || !(me(v).spy || v.phase === 'over') || !v.board) return '';
      return `<div class="cn-key ${v.start}"><div class="kg">${v.board.map(b => `<i class="${b.k}"></i>`).join('')}</div><small>${me(v).spy ? 'Key card' : 'Key'}</small></div>`;
    }
    function renderSide(v) {
      let h = '';
      if (v.phase === 'over') {
        const win = v.duet ? v.winner === 'win' : v.winner === me(v).tm;
        const title = v.duet ? (v.winner === 'win' ? 'You found every agent!' : v.why === 'bystander' ? 'Sudden death lost' : 'The assassin got you') : CN_TN[v.winner] + ' team wins!';
        const why = v.duet ? (v.winner === 'win' ? 'Mission complete.' : v.why === 'bystander' ? 'A bystander in sudden death ends the mission.' : 'Mission failed.') : (v.why === 'assassin' ? CN_TN[v.winner === 'r' ? 'b' : 'r'] + ' picked the assassin.' : 'All ' + CN_TN[v.winner].toLowerCase() + ' agents were found.');
        h += `<div class="cn-over ${v.duet ? (win ? 'r' : 'b') : v.winner}"><b>${esc(title)}</b><span>${esc(why)}</span>${v.duet ? '' : `<span class="sc">Red ${v.series.r} - ${v.series.b} Blue</span>`}
<div class="cn-orow">${v.lead ? '<button class="cn-btn good sm" data-a="again">Play again</button>' : '<span class="cn-hint">Waiting for the host...</span>'}${ctl.canLobby ? '<button class="cn-btn alt sm" data-a="lobby">Back to lobby</button>' : ''}</div></div>`;
      }
      if (!v.duet) {
        h += `<div class="cn-roster">${['r', 'b'].map(t => `<div class="rt ${t}"><b>${CN_TN[t]}</b>${v.seats.map((s, i) => ({ s, i })).filter(x => x.s.tm === t).map(x => `<div class="rs${x.s.you ? ' you' : ''}">${x.s.spy ? '<em>SPY</em>' : ''}${esc(x.s.n)}</div>`).join('')}${v.botSpy[t] ? '<div class="rs"><em>SPY</em>Bot</div>' : ''}</div>`).join('')}</div>`;
        h += keyCard(v);
      } else {
        h += `<div class="cn-roster"><div class="rt r"><b>Partners</b>${v.seats.map(s => `<div class="rs${s.you ? ' you' : ''}">${esc(s.n)}</div>`).join('')}</div></div>`;
        h += `<div class="cn-tokens">${Array.from({ length: 9 }, (_, i) => `<i class="${i < v.tokens ? 'on' : ''}"></i>`).join('')}</div>`;
      }
      h += `<div class="cn-logt">Log</div><div class="cn-log">${logHtml(v)}</div>`;
      sideEl.innerHTML = h;
    }

    function sounds(v) {
      if (prev && prev.board && v.board && prev.phase === 'play') {
        let ch = null;
        v.board.forEach((b, i) => {
          const o = prev.board[i];
          const a = v.duet ? (b.f ? 'g' : b.dead ? 'n' : null) : b.c, bf = v.duet ? (o.f ? 'g' : o.dead ? 'n' : null) : o.c;
          if (a && !bf) ch = a;
        });
        if (ch) api.sfx(ch === 'a' ? 'lose' : v.duet ? (ch === 'g' ? 'good' : 'bad') : ch === me(v).tm ? 'good' : 'bad');
        else if (v.clue && !prev.clue) api.sfx('pop');
      }
      if (v.phase === 'over' && (!prev || prev.phase !== 'over')) {
        const win = v.duet ? v.winner === 'win' : v.winner === me(v).tm;
        api.sfx(win ? 'win' : 'lose');
        const key = v.round + ':' + v.winner;
        if (counted !== key) { counted = key; if (win) { wins++; ctl.score(wins); ctl.submit(wins); } }
      }
    }

    return {
      update(v) {
        V = v;
        if (v.err && v.err.id !== lastErr) { lastErr = v.err.id; ctl.toast(v.err.m); api.sfx('bad'); }
        ctl.keep(() => {
          serEl.textContent = v.duet ? `Duet · ${v.series.w} won` : `Red ${v.series.r} - ${v.series.b} Blue`;
          const setup = v.phase === 'setup';
          setupEl.hidden = !setup; playEl.hidden = setup; sideEl.hidden = setup;
          if (setup) { renderSetup(v); if (prev && prev.phase !== 'setup') { sig = ''; boardEl.innerHTML = ''; } }
          else {
            buildBoard(v); paintBoard(v); renderHud(v); renderAct(v); renderSide(v);
            boardEl.classList.toggle('over', v.phase === 'over');
          }
        });
        sounds(v);
        prev = v;
      },
      input(e) {
        const k = e.target.dataset && e.target.dataset.k;
        if (k === 'clue') draft.clue = e.target.value.replace(/[^A-Za-z-]/g, '');
      },
      change(e) { if (e.target.dataset && e.target.dataset.k === 'num') draft.num = e.target.value; },
      keydown(e) {
        if (e.key === 'Enter' && e.target.dataset && e.target.dataset.k === 'clue') { e.preventDefault(); this.click('clue'); }
      },
      hotkey(e) {
        if (!V) return;
        if (e.key === 'Enter' && V.sel >= 0) { e.preventDefault(); this.click('reveal'); }
        else if (e.key === 'Escape' && V.sel >= 0) ctl.send({ k: 'sel', i: V.sel });
      },
      click(a, b) {
        if (!V) return;
        if (a === 'card') {
          const i = +b.dataset.i, bd = V.board[i];
          if (!bd || (V.duet ? (bd.f || bd.dead) : bd.c)) return;
          api.sfx('tap');
          if (V.sel === i) ctl.send({ k: 'rev', i }); else ctl.send({ k: 'sel', i });
        } else if (a === 'reveal') { if (V.sel >= 0) ctl.send({ k: 'rev', i: V.sel }); }
        else if (a === 'clue') {
          if (!draft.clue) { ctl.toast('Type a one word clue.'); return; }
          ctl.send({ k: 'clue', w: draft.clue, n: draft.num });
          draft.clue = '';
        }
        else if (a === 'team') ctl.send({ k: 'team', tm: b.dataset.t });
        else if (a === 'spy' || a === 'shuf' || a === 'start' || a === 'end' || a === 'skip') ctl.send({ k: a });
        else if (a === 'again') ctl.send({ k: 'again' });
        else if (a === 'lobby') ctl.lobby();
      }
    };
  }

  const cnCss = `
.gm-codenames{--bg1:#0b1522;--bg2:#1c3453;--panel:rgba(255,255,255,.07);--panel2:rgba(255,255,255,.12);--ink:#f4efe2;--mut:#aab4c6;--line:rgba(255,255,255,.14);--acc:#e9a93b;--acc-ink:#2a1a00;--r:#d6483b;--b:#3a78d8}
.gm-codenames .cn-menu h2{background:linear-gradient(90deg,#ff7a6b,#f4efe2,#6ea8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.gm-codenames .cn-stage{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:12px;padding:12px}
.gm-codenames .cn-setup{grid-column:1/-1;display:flex;flex-direction:column;gap:12px;padding:6px 4px}
.gm-codenames .cn-setup h3{margin:0;font:900 26px var(--sans)}
.gm-codenames .cn-hint{margin:0;font:700 13px/1.4 var(--sans);color:var(--mut)}
.gm-codenames .cn-hint.warn{color:#ffb04a}
.gm-codenames .cn-teams{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.gm-codenames .cn-team{border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:7px;min-height:150px;border:2px solid var(--line)}
.gm-codenames .cn-team.r{background:linear-gradient(rgba(214,72,59,.3),rgba(214,72,59,.1));border-color:rgba(214,72,59,.6)}
.gm-codenames .cn-team.b{background:linear-gradient(rgba(58,120,216,.3),rgba(58,120,216,.1));border-color:rgba(58,120,216,.6)}
.gm-codenames .cn-team .th{display:flex;justify-content:space-between;align-items:center;font:900 16px var(--sans)}
.gm-codenames .cn-seat{display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:11px;background:rgba(0,0,0,.22);font:800 14px var(--sans)}
.gm-codenames .cn-seat.you{box-shadow:inset 0 0 0 2px var(--acc)}
.gm-codenames .cn-seat.dim{opacity:.6}
.gm-codenames .cn-seat .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-codenames .cn-setrow{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.gm-codenames .cn-play{display:flex;flex-direction:column;gap:10px;min-width:0}
.gm-codenames .cn-hud{display:grid;grid-template-columns:78px 1fr 78px;gap:10px;align-items:stretch}
.gm-codenames .cn-tile{border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px;background:var(--panel);border:2px solid transparent;text-align:center}
.gm-codenames .cn-tile b{font:900 34px/1 var(--sans)}
.gm-codenames .cn-tile small{font:800 10px var(--sans);letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.8)}
.gm-codenames .cn-tile.r{background:linear-gradient(#e0574a,#a82c22)}
.gm-codenames .cn-tile.b{background:linear-gradient(#4f8fe6,#2556a8)}
.gm-codenames .cn-tile.g{background:linear-gradient(#3fb36a,#1f7a44)}
.gm-codenames .cn-tile.t{background:linear-gradient(#e9a93b,#b4761a);color:#2a1a00}
.gm-codenames .cn-tile.t small{color:rgba(40,20,0,.8)}
.gm-codenames .cn-tile.on{border-color:#fff;box-shadow:0 0 18px rgba(255,255,255,.35)}
.gm-codenames .cn-mid{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-width:0;text-align:center}
.gm-codenames .cn-clue{display:flex;align-items:baseline;gap:9px;flex-wrap:wrap;justify-content:center;padding:6px 14px;border-radius:14px;background:var(--panel2);animation:cn-in .35s cubic-bezier(.2,1.4,.4,1)}
.gm-codenames .cn-clue small{font:900 10px var(--sans);letter-spacing:.12em;color:var(--mut)}
.gm-codenames .cn-clue b{font:900 clamp(22px,4vw,34px)/1 var(--sans);letter-spacing:.04em}
.gm-codenames .cn-clue em{font:900 clamp(20px,3.4vw,28px) var(--sans);font-style:normal;color:var(--acc)}
.gm-codenames .cn-clue.r{box-shadow:inset 0 0 0 2px var(--r)}
.gm-codenames .cn-clue.b{box-shadow:inset 0 0 0 2px var(--b)}
.gm-codenames .cn-clue.empty{font:800 15px var(--sans);color:var(--mut);animation:none}
.gm-codenames .cn-turn{font:800 13px var(--sans);color:var(--mut)}
@keyframes cn-in{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
.gm-codenames .cn-board{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(4px,.9vw,9px);width:100%;max-width:max(440px,calc((100dvh - 360px) * 1.5));margin:0 auto}
.gm-codenames .cn-board.shake{animation:cn-shake .6s}
@keyframes cn-shake{10%,90%{transform:translateX(-3px)}20%,80%{transform:translateX(5px)}30%,50%,70%{transform:translateX(-7px)}40%,60%{transform:translateX(7px)}}
.gm-codenames .cn-c{position:relative;perspective:900px;aspect-ratio:1.52;cursor:pointer}
.gm-codenames .cn-c .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.3,1.35,.5,1)}
.gm-codenames .cn-board.noanim .in{transition:none}
.gm-codenames .cn-c.cov .in{transform:rotateY(180deg)}
.gm-codenames .cn-c .f,.gm-codenames .cn-c .b{position:absolute;inset:0;border-radius:9px;backface-visibility:hidden;-webkit-backface-visibility:hidden;display:grid;place-items:center;overflow:hidden}
.gm-codenames .cn-c .f{background:linear-gradient(#f6edd6,#e0d1ab);color:#2a2418;box-shadow:0 3px 0 #9d8f6c,0 7px 10px rgba(0,0,0,.4)}
.gm-codenames .cn-c .f::after{content:"";position:absolute;left:8%;right:8%;bottom:14%;height:2px;background:rgba(60,45,20,.22)}
.gm-codenames .cn-c .w{font:900 clamp(8.5px,1.85vw,17px)/1 var(--sans);letter-spacing:.04em;text-align:center;padding:0 3px;transform:translateY(-2px)}
.gm-codenames .cn-c .w.l{font-size:clamp(7px,1.45vw,13.5px)}
.gm-codenames .cn-c .b{transform:rotateY(180deg);box-shadow:0 3px 0 rgba(0,0,0,.35),0 7px 10px rgba(0,0,0,.4)}
.gm-codenames .cn-c .b svg{width:56%;height:78%;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
.gm-codenames .cn-c.r .b{background:linear-gradient(#e0574a,#a82c22)}
.gm-codenames .cn-c.b .b{background:linear-gradient(#4f8fe6,#2556a8)}
.gm-codenames .cn-c.g .b{background:linear-gradient(#45bb74,#1f7a44)}
.gm-codenames .cn-c.n .b{background:linear-gradient(#d9c9a2,#b8a67b)}
.gm-codenames .cn-c.a .b{background:linear-gradient(#2c2c35,#0d0d12)}
.gm-codenames .cn-c.a.cov .b{animation:cn-glow 1.2s infinite alternate}
@keyframes cn-glow{to{box-shadow:0 0 22px 4px rgba(255,60,50,.65)}}
.gm-codenames .cn-c.kr .f{box-shadow:inset 0 0 0 4px var(--r),0 3px 0 #9d8f6c,0 7px 10px rgba(0,0,0,.4);background:linear-gradient(#f9dcd4,#e9b8ac)}
.gm-codenames .cn-c.kb .f{box-shadow:inset 0 0 0 4px var(--b),0 3px 0 #9d8f6c,0 7px 10px rgba(0,0,0,.4);background:linear-gradient(#d9e6fa,#adc6ee)}
.gm-codenames .cn-c.kg .f{box-shadow:inset 0 0 0 4px #2f9e5b,0 3px 0 #9d8f6c,0 7px 10px rgba(0,0,0,.4);background:linear-gradient(#d6f3df,#a5dbb8)}
.gm-codenames .cn-c.ka .f{box-shadow:inset 0 0 0 4px #14141a,0 3px 0 #9d8f6c,0 7px 10px rgba(0,0,0,.4);background:linear-gradient(#b8b4aa,#8d887c)}
.gm-codenames .cn-c.ka .f::before{content:"";position:absolute;top:6px;right:7px;width:10px;height:10px;border-radius:50%;background:#14141a}
.gm-codenames .cn-c.kn .f{background:linear-gradient(#efe4c8,#d9c9a0)}
.gm-codenames .cn-c.half .f::before{content:"";position:absolute;top:0;left:0;right:0;height:7px;background:repeating-linear-gradient(45deg,#c9b68a 0 6px,#a8946a 6px 12px)}
.gm-codenames .cn-c.sel .f{outline:3px solid var(--acc);outline-offset:-3px}
.gm-codenames .cn-c:not(.cov):hover .f{filter:brightness(1.05)}
.gm-codenames .cn-c .mk{position:absolute;left:4px;bottom:4px;display:flex;gap:2px;z-index:2}
.gm-codenames .cn-c .mk i{width:16px;height:16px;border-radius:50%;background:var(--acc);color:#2a1a00;font:900 10px/16px var(--sans);text-align:center;font-style:normal;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.gm-codenames .cn-board.over .cn-c:not(.cov){opacity:.85}
.gm-codenames .cn-act{min-height:48px}
.gm-codenames .cn-form{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center}
.gm-codenames .cn-form .cn-in{flex:1;min-width:130px;text-transform:uppercase}
.gm-codenames .cn-form select.cn-in{flex:0 0 76px;min-width:76px}
.gm-codenames .cn-sel{font:800 14px var(--sans);color:var(--mut);padding:0 8px}
.gm-codenames .cn-sel b{color:var(--ink)}
.gm-codenames .cn-side{display:flex;flex-direction:column;gap:9px;min-width:0}
.gm-codenames .cn-roster{display:grid;gap:6px}
.gm-codenames .rt{border-radius:12px;padding:6px 9px;background:var(--panel);font:700 12.5px var(--sans);display:flex;flex-direction:column;gap:2px}
.gm-codenames .rt b{font:900 12px var(--sans);letter-spacing:.06em;text-transform:uppercase}
.gm-codenames .rt.r b{color:#ff8e82}
.gm-codenames .rt.b b{color:#8db9ff}
.gm-codenames .rs.you{color:var(--acc);font-weight:900}
.gm-codenames .rs em{font:900 9px var(--sans);font-style:normal;padding:1px 5px;margin-right:5px;border-radius:5px;background:var(--acc);color:#2a1a00}
.gm-codenames .cn-key{align-self:center;padding:8px;border-radius:10px;background:#d9ceb2;display:flex;flex-direction:column;align-items:center;gap:4px;color:#2a2418;border:4px solid transparent}
.gm-codenames .cn-key.r{border-color:var(--r)}
.gm-codenames .cn-key.b{border-color:var(--b)}
.gm-codenames .cn-key small{font:900 9px var(--sans);letter-spacing:.1em;text-transform:uppercase}
.gm-codenames .cn-key .kg{display:grid;grid-template-columns:repeat(5,13px);gap:2px}
.gm-codenames .cn-key i{width:13px;height:13px;border-radius:3px;background:#efe4c8}
.gm-codenames .cn-key i.r{background:var(--r)}
.gm-codenames .cn-key i.b{background:var(--b)}
.gm-codenames .cn-key i.a{background:#14141a}
.gm-codenames .cn-tokens{display:flex;gap:4px;justify-content:center}
.gm-codenames .cn-tokens i{width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.12)}
.gm-codenames .cn-tokens i.on{background:var(--acc)}
.gm-codenames .cn-logt{font:900 11px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--mut)}
.gm-codenames .cn-log{display:flex;flex-direction:column;gap:3px;font:600 12.5px/1.35 var(--sans);max-height:230px;overflow:auto}
.gm-codenames .lg{padding:3px 7px;border-radius:7px;background:var(--panel)}
.gm-codenames .lg.r{border-left:3px solid var(--r)}
.gm-codenames .lg.b{border-left:3px solid var(--b)}
.gm-codenames .lg.a{border-left:3px solid #fff;background:rgba(0,0,0,.5)}
.gm-codenames .lg.g{border-left:3px solid #3fb36a}
.gm-codenames .lg.dim{opacity:.55}
.gm-codenames .cn-over{display:flex;flex-direction:column;gap:5px;padding:10px;border-radius:14px;text-align:center;animation:cn-in .5s cubic-bezier(.2,1.4,.4,1)}
.gm-codenames .cn-over.r{background:linear-gradient(#e0574a,#a82c22)}
.gm-codenames .cn-over.b{background:linear-gradient(#4f8fe6,#2556a8)}
.gm-codenames .cn-over b{font:900 20px/1.1 var(--sans)}
.gm-codenames .cn-over span{font:700 13px var(--sans)}
.gm-codenames .cn-over .sc{font-weight:900}
.gm-codenames .cn-orow{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
@media (max-width:760px){
.gm-codenames .cn-stage{grid-template-columns:minmax(0,1fr);padding:8px}
.gm-codenames .cn-hud{grid-template-columns:58px 1fr 58px}
.gm-codenames .cn-tile b{font-size:26px}
.gm-codenames .cn-teams{grid-template-columns:1fr}
.gm-codenames .cn-side{flex-direction:row;flex-wrap:wrap}
.gm-codenames .cn-log{max-height:140px;width:100%}
.gm-codenames .cn-roster{grid-template-columns:1fr 1fr;width:100%}
.gm-codenames .cn-c{aspect-ratio:1.2}
}
`;

  Ameplay.register({
    id: 'codenames',
    title: 'Codenames',
    category: 'Board',
    tint: '#1f4a7a',
    blurb: 'Spymasters give one-word clues, operatives find their agents. Avoid the assassin. Classic teams or 2-player Duet.',
    help: 'Tap a card to select, tap again or <kbd>Enter</kbd> to reveal · spymasters type a clue and a number · online 4 to 10, Duet for 2 · bots fill empty seats',
    better: 'high',
    format: v => v + (v === 1 ? ' win' : ' wins'),
    width: 1040,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="12" width="48" height="40" rx="5"/><path d="M8 24h48M8 38h48M24 12v40M40 12v40" opacity=".5"/><circle cx="32" cy="31" r="7" fill="currentColor"/><path d="M26 42c1-4 11-4 12 0"/></svg>',
    css: baseCss('codenames', 'cn') + waitCss('codenames', 'cn') + cnCss,
    mount(root, api) {
      return runTable(root, api, {
        p: 'cn', defaults: { mode: 'classic', size: 4 }, pmin: 2, pmax: 10, pdef: 4, max: 16,
        how: CN_HOW, menu: cnMenu, acts: cnActs, ui: cnUi, create: cnCreate,
        room: o => o.mode === 'duet' ? { title: 'Codenames Duet', sizes: [2], defaultSize: 2, min: 2, max: 2, bots: true } : { title: 'Codenames', sizes: [4, 5, 6, 7, 8, 9, 10], defaultSize: 6, min: 4, max: 10, bots: true }
      });
    }
  });
})();
