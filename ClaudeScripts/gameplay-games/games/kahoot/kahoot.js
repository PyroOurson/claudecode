(() => {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ri = n => Math.floor(Math.random() * n);
const pick = a => a[ri(a.length)];
const rr = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const PCOL = ['#e21b3c', '#1368ce', '#e6a100', '#26890c', '#864cbf', '#ff6f00', '#00a3a3', '#d6336c', '#4c6ef5', '#74b816', '#c2255c', '#0c8599', '#e8590c', '#5f3dc4', '#2b8a3e', '#a61e4d'];
const BOTN = ['Ada', 'Bolt', 'Cleo', 'Dash', 'Echo', 'Fizz', 'Gus', 'Hana', 'Ivy', 'Jett', 'Kiki', 'Luna', 'Milo', 'Nova', 'Otto', 'Pip', 'Quill', 'Rex', 'Suki', 'Tux', 'Uma', 'Vex', 'Wren', 'Yuki', 'Zed', 'Blip', 'Chip', 'Dot', 'Nix', 'Taco', 'Beep', 'Sparky'];
const botNames = (n, taken) => {
  const t = new Set((taken || []).map(x => String(x).toLowerCase()));
  const out = [];
  for (const b of shuf(BOTN)) { if (out.length >= n) break; if (!t.has(b.toLowerCase())) out.push(b); }
  while (out.length < n) out.push('Bot ' + (out.length + 1));
  return out;
};
const myName = () => {
  try { const p = JSON.parse(localStorage.getItem('gameplay:profile') || '{}'); return String(p.username || p.displayName || localStorage.getItem('gameplay:netname') || 'You').slice(0, 14); } catch (e) { return 'You'; }
};
const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
const avatar = (n, c, bot, sz) => `<span class="pg-av" style="background:${PCOL[c % PCOL.length]};${sz ? `width:${sz}px;height:${sz}px;font-size:${Math.round(sz * .5)}px` : ''}">${bot ? '<svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9.5 13h.01M14.5 13h.01M9 16.5h6"/></svg>' : esc(initial(n))}</span>`;

function makeSnd(api) {
  let ac = null, mg = null, mt = null, mus = null;
  const ctx = () => {
    if (api.muted) return null;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = 1; mg.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    } catch (e) { return null; }
  };
  const tone = (f, d, type = 'sine', v = .08, t0 = 0, f2 = 0) => {
    const c = ctx(); if (!c) return;
    const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(mg); o.start(t); o.stop(t + d + .04);
  };
  const noise = (d, v = .15, f = 800, t0 = 0, q = .7, type = 'lowpass') => {
    const c = ctx(); if (!c) return;
    const n = Math.max(1, Math.floor(c.sampleRate * d)), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
    s.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(fl).connect(g).connect(mg); s.start(t); s.stop(t + d + .02);
  };
  const N = { c4: 261.63, d4: 293.66, e4: 329.63, f4: 349.23, g4: 392, a4: 440, b4: 493.88, c5: 523.25, d5: 587.33, e5: 659.25, g5: 783.99, a5: 880, c6: 1046.5 };
  const S = {
    ctx, tone, noise,
    tap: () => tone(520, .05, 'sine', .05),
    tick: (f = 1200) => tone(f, .03, 'square', .02),
    good: () => { tone(660, .1, 'sine', .08); tone(990, .16, 'sine', .08, .08); },
    bad: () => tone(220, .22, 'sawtooth', .05, 0, 110),
    shake: () => { tone(160, .12, 'square', .04, 0, 110); tone(140, .12, 'square', .04, .1, 100); },
    pass: () => tone(500, .09, 'triangle', .06, 0, 900),
    life: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .14, 'triangle', .08, i * .07)),
    boom: () => { noise(.7, .5, 900); noise(.5, .35, 200, 0, 1); tone(110, .5, 'sawtooth', .12, 0, 30); },
    fuse: () => noise(.06, .04, 3000, 0, 1, 'highpass'),
    win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, .22, 'triangle', .09, i * .11)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .25, 'sine', .08, i * .16)),
    pop: () => tone(880, .06, 'sine', .05, 0, 440),
    whoosh: () => noise(.25, .08, 1500, 0, .5, 'bandpass'),
    drum: () => { tone(120, .18, 'sine', .22, 0, 40); noise(.05, .08, 5000, 0, 1, 'highpass'); },
    cheer: () => { for (let i = 0; i < 9; i++) noise(.5, .05, 1800 + ri(1500), i * .05, .8, 'bandpass'); },
    jingle: () => [N.c5, N.e5, N.g5, N.c6].forEach((f, i) => tone(f, .2, 'square', .04, i * .09)),
    reveal: () => { tone(330, .12, 'triangle', .07); tone(494, .12, 'triangle', .07, .1); tone(659, .3, 'triangle', .08, .2); },
    stop() { clearInterval(mt); mt = null; mus = null; },
    music(tempo) {
      if (mt) { mus.tempo = tempo; return; }
      const c = ctx(); if (!c) return;
      mus = { tempo, step: 0, next: c.currentTime + .05 };
      const BASS = [110, 0, 110, 0, 110, 0, 130.8, 0, 110, 0, 110, 0, 164.8, 0, 98, 0, 110, 0, 110, 0, 110, 0, 130.8, 0, 87.3, 0, 87.3, 0, 98, 98.0, 110, 0];
      const LEAD = [440, 523.3, 659.3, 523.3, 440, 523.3, 659.3, 880, 392, 493.9, 587.3, 493.9, 392, 493.9, 587.3, 784, 349.2, 440, 523.3, 440, 349.2, 440, 523.3, 698.5, 329.6, 415.3, 493.9, 415.3, 329.6, 415.3, 493.9, 659.3];
      mt = setInterval(() => {
        const c2 = ctx(); if (!c2 || !mus) return;
        while (mus.next < c2.currentTime + .25) {
          const s = mus.step % 32, t = mus.next - c2.currentTime, sp = 60 / mus.tempo / 4;
          if (BASS[s]) tone(BASS[s], sp * 1.7, 'sawtooth', .035, t);
          if (s % 2 === 0 || mus.tempo > 150) tone(LEAD[s], sp * .8, 'square', .016, t);
          if (s % 4 === 2) noise(.03, .03, 7000, t, 1, 'highpass');
          if (s % 8 === 0) { tone(75, .14, 'sine', .12, t, 38); }
          mus.step++; mus.next += sp;
        }
      }, 90);
    },
    close() { S.stop(); try { if (ac) ac.close(); } catch (e) {} ac = null; }
  };
  return S;
}
const pgRows = (pod, me, fmt) => { const top = pod.slice(0, 5); if (!top.some(x => x.i === me)) top.push(pod.find(x => x.i === me)); return top.map(x => `<div class="pg-lrow${x.i === me ? ' me' : ''}" style="margin:4px 0;padding:5px 12px;animation:none"><span class="rk">${x.r + 1}</span>${avatar(x.n, x.c, x.bot, 28)}<span class="nm">${esc(x.n)}</span><span class="pt">${fmt(x.pts)}</span></div>`).join(''); };
const pgPodium = (pod, port) => {
  const ord = [pod[1], pod[0], pod[2]], cls = ['p2', 'p1', 'p3'], hh = [150, 215, 105], lb = ['2', '1', '3'];
  return `<div class="pg-pod">${ord.map((x, i) => x ? `<div class="pg-pc ${cls[i]}">${avatar(x.n, x.c, x.bot)}<div class="nm">${esc(x.n)}</div><div class="pt">${x.pts.toLocaleString('en')} pts</div><div class="blk" data-h="${Math.round(hh[i] * (port ? .75 : 1))}">${lb[i]}</div></div>` : '<div class="pg-pc"></div>').join('')}</div>`;
};
const pgPodiumFx = (K, el) => {
  K.snd.stop(); K.snd.win(); setTimeout(() => K.snd.cheer(), 600);
  requestAnimationFrame(() => el.querySelectorAll('.blk').forEach((b, i) => setTimeout(() => { b.style.height = b.dataset.h + 'px'; K.snd.drum(); }, 400 + i * 450)));
  for (let i = 0; i < 46; i++) {
    const c = document.createElement('i'); c.className = 'pg-conf';
    c.style.left = Math.random() * 100 + '%'; c.style.background = pick(['#ffd24a', '#e21b3c', '#1368ce', '#26890c', '#fff', '#ff6f00']);
    c.style.animationDuration = rr(2.4, 4.6) + 's'; c.style.animationDelay = rr(0, 2) + 's';
    el.append(c);
  }
};

function pgCss(id, extra) {
  const g = '.gm-' + id;
  return `
${g}{gap:0;font-family:Nunito,"Segoe UI",system-ui,-apple-system,Roboto,sans-serif}
${g} [hidden]{display:none!important}
${g} *{box-sizing:border-box}
${g} .pg{position:relative;overflow:hidden;border-radius:18px;color:#fff;box-shadow:0 10px 30px rgba(10,10,40,.3);max-width:100%;touch-action:manipulation;margin:0 auto}
${g} .pg-in{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden}
${g} .pg-game{position:absolute;inset:0}
${g} .pg-av{display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;color:#fff;font-weight:900;font-size:17px;flex:none;border:2px solid rgba(255,255,255,.55);text-shadow:0 1px 2px rgba(0,0,0,.35)}
${g} .pg-pane{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(8,6,28,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
${g} .pg-pane.solid{background:var(--pgbg)}
${g} .pg-box{width:100%;max-width:520px;max-height:100%;overflow:auto;background:linear-gradient(#2c2f5c,#1b1d3e);border:3px solid rgba(255,255,255,.16);border-radius:22px;padding:18px 20px 16px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.5)}
${g} .pg-box h3{margin:2px 0 6px;font-size:26px;font-weight:900;letter-spacing:-.01em}
${g} .pg-box p{margin:4px 0 8px;font-size:14.5px;line-height:1.4;color:#dfe3ff}
${g} .pg-kick{font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#ffd24a}
${g} .pg-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:100%;margin:8px 0 0;min-height:48px;padding:8px 16px;border-radius:14px;border:0;font-weight:900;font-size:17px;line-height:1.1;font-family:inherit;color:#fff;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.28);transition:transform .08s,filter .15s;touch-action:manipulation}
${g} .pg-btn:hover{filter:brightness(1.1)}
${g} .pg-btn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.28)}
${g} .pg-btn small{display:block;font-size:12px;font-weight:700;opacity:.8}
${g} .pg-btn.green{background:#26890c}${g} .pg-btn.blue{background:#1368ce}${g} .pg-btn.gold{background:#d89e00}${g} .pg-btn.red{background:#c62a3f}${g} .pg-btn.gray{background:#4b4f7c}${g} .pg-btn.purple{background:#7a43c4}
${g} .pg-btn.sm{min-height:38px;font-size:14px;width:auto;padding:6px 14px;display:inline-flex;flex-direction:row}
${g} .pg-btn:disabled{opacity:.4;pointer-events:none}
${g} .pg-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
${g} .pg-row .pg-btn{flex:1;min-width:120px}
${g} .pg-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:7px 0;text-align:left}
${g} .pg-opt>span{font-size:14px;font-weight:800;color:#e9ebff}
${g} .pg-seg{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
${g} .pg-seg button{min-width:38px;height:34px;padding:0 10px;border-radius:10px;border:2px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font-weight:800;font-size:14px;font-family:inherit;cursor:pointer}
${g} .pg-seg button.on{background:#ffd24a;border-color:#ffd24a;color:#22243f}
${g} .pg-net{position:absolute;right:8px;top:8px;z-index:12;display:flex;align-items:center;gap:6px;padding:4px 9px;border-radius:12px;background:rgba(0,0,0,.34);font-weight:800;font-size:11px;font-family:inherit;color:#fff;pointer-events:none}
${g} .pg-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
${g} .pg-net.bad i{background:#ff5b4b}
${g} .pg-menu{position:absolute;left:8px;top:8px;z-index:12;width:38px;height:38px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(0,0,0,.34);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0}
${g} .pg-menu svg{width:20px;height:20px}
${g} .pg-in.port .pg-box{max-width:100%}
${g} .pg-lrow{display:flex;align-items:center;gap:12px;background:#fff;color:#222;border-radius:12px;padding:8px 14px;font-weight:900;font-size:20px;box-shadow:0 4px 0 rgba(0,0,0,.25);position:relative;overflow:hidden;animation:pg-slide .5s both}
${g} .pg-lrow.me{outline:4px solid #ffd24a}
${g} .pg-lrow .fill{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(0,0,0,.06),rgba(0,0,0,.14));width:0;transition:width 1s}
${g} .pg-lrow>*{position:relative}
${g} .pg-lrow .rk{width:26px;font-size:22px;color:var(--pgacc,#46178f)}
${g} .pg-lrow .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .pg-lrow .gn{font-size:14px;color:#26890c}
${g} .pg-lrow .gn.z{color:#999}
${g} .pg-lrow .ar{font-size:14px;width:22px;text-align:center}
${g} .pg-lrow .pt{min-width:70px;text-align:right}
${g} .pg-lrow .stk{font-size:13px;color:#e8590c}
${g} .pg-pod{flex:1;display:flex;align-items:flex-end;justify-content:center;gap:8px;padding-top:8px}
${g} .pg-pc{display:flex;flex-direction:column;align-items:center;width:190px;min-width:0}
${g} .pg-pc .nm{font-weight:900;font-size:21px;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 0 rgba(0,0,0,.3)}
${g} .pg-pc .pt{font-weight:900;font-size:16px;opacity:.9;margin-bottom:6px}
${g} .pg-pc .blk{width:100%;border-radius:10px 10px 0 0;display:flex;align-items:flex-start;justify-content:center;padding-top:8px;font-weight:900;font-size:42px;height:0;transition:height 1.1s cubic-bezier(.2,1.1,.4,1);text-shadow:0 3px 0 rgba(0,0,0,.25)}
${g} .pg-pc.p1 .blk{background:linear-gradient(#ffd24a,#d89e00)}${g} .pg-pc.p2 .blk{background:linear-gradient(#e6ecf5,#a0acbf)}${g} .pg-pc.p3 .blk{background:linear-gradient(#e0a070,#a8672f)}
${g} .pg-pc .pg-av{width:46px;height:46px;font-size:23px;margin-bottom:4px}
${g} .pg-conf{position:absolute;top:-12px;width:10px;height:14px;animation:pg-fall linear forwards;z-index:2;pointer-events:none}
${g} .pg-in.port .pg-pc{width:30%}
${g} .pg-in.port .pg-lrow{font-size:16px;padding:7px 10px}
${g} .pg-in.port .pg-pc .nm{font-size:15px}
${g} .pg-in.port .pg-pc .blk{font-size:32px}
@keyframes pg-slide{from{transform:translateX(-60px);opacity:0}to{transform:none;opacity:1}}
@keyframes pg-fall{to{transform:translateY(640px) rotate(540deg)}}
${extra || ''}`;
}

function party(root, api, D) {
  const SK = 'gameplay:pg:' + D.id;
  const wrap = document.createElement('div'), S = document.createElement('div'), G = document.createElement('div');
  wrap.className = 'pg'; S.className = 'pg-in'; G.className = 'pg-game';
  wrap.append(S); S.append(G);
  root.append(wrap);
  const paneEl = document.createElement('div'); paneEl.className = 'pg-pane'; paneEl.hidden = true; S.append(paneEl);
  const netEl = document.createElement('div'); netEl.className = 'pg-net'; netEl.hidden = true; netEl.innerHTML = '<i></i><span>Online</span>'; S.append(netEl);
  const menuBtn = document.createElement('button'); menuBtn.className = 'pg-menu'; menuBtn.hidden = true; menuBtn.setAttribute('aria-label', 'Menu');
  menuBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'; S.append(menuBtn);
  const snd = makeSnd(api);
  const K = { api, root, wrap, S, G, snd, D, mode: 'menu', role: 'local', eng: null, seat: 0, pids: [], human: [], seats: [], view: null, vAt: 0, ver: -1, tok: 0, port: false, scene: 'menu', built: false, size: 0 };
  let paneH = null, paneKey = '', lastT = performance.now(), saveAt = 0, hooked = false, ro = null, destroyed = false;
  const W = () => K.port ? 400 : 960, H = () => K.port ? 720 : 600;

  function fit(force) {
    const port = (root.clientWidth || 800) < 640;
    if (force || port !== K.port) {
      K.port = port;
      wrap.style.width = `min(100%, ${W()}px, calc((100dvh - var(--goff, 250px)) * ${(W() / H()).toFixed(4)}))`;
      wrap.style.aspectRatio = `${W()} / ${H()}`;
      S.style.width = W() + 'px'; S.style.height = H() + 'px';
      S.classList.toggle('port', port); wrap.classList.toggle('port', port);
      if (K.built && D.relayout) D.relayout(K);
      if (K.view && K.built) D.draw(K, K.view, true);
    }
    const w = wrap.clientWidth;
    if (w) S.style.transform = `scale(${w / W()})`;
  }
  K.fit = fit;
  K.left = () => K.view ? Math.max(0, (K.view.left || 0) - (performance.now() - K.vAt)) : 0;
  K.isBoss = () => K.role !== 'guest' || (api.net.leader && api.net.leader === api.net.id);

  function hidePane() { paneEl.hidden = true; paneEl.innerHTML = ''; paneH = null; paneKey = ''; }
  function showPane(key, html, handler, solid) {
    paneKey = key; paneH = handler; paneEl.className = 'pg-pane' + (solid ? ' solid' : '');
    paneEl.innerHTML = html; paneEl.hidden = false;
    const f = paneEl.querySelector('textarea,input'); if (f && !K.port) setTimeout(() => f.focus(), 30);
  }
  K.pane = showPane; K.hidePane = hidePane; K.paneKey = () => paneKey;
  paneEl.addEventListener('click', e => {
    const el = e.target.closest('[data-p]'); if (!el || !paneH) return;
    snd.tap();
    const p = el.dataset.p;
    if (p.startsWith('set:')) {
      const [, k, v] = p.split(':');
      if (D.defaults && k in D.defaults) { K.setOpt(k, typeof D.defaults[k] === 'number' ? +v : v); if (paneKey === 'menu') return D.menu(K); }
    }
    paneH(p, el, e);
  });
  paneEl.addEventListener('input', e => { if (paneH && e.target.dataset && e.target.dataset.pi) paneH('input:' + e.target.dataset.pi, e.target, e); });
  const btn = (p, cls, label, sub) => `<button class="pg-btn ${cls}" data-p="${p}">${label}${sub ? `<small>${sub}</small>` : ''}</button>`;
  const seg = (key, list, cur) => `<div class="pg-seg">${list.map(([v, l]) => `<button data-p="set:${key}:${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const optRow = (label, key, list, cur) => `<div class="pg-opt"><span>${label}</span>${seg(key, list, cur)}</div>`;
  K.btn = btn; K.seg = seg; K.optRow = optRow;

  S.addEventListener('click', e => {
    if (e.target.closest('.pg-pane')) return;
    const el = e.target.closest('[data-k]');
    if (el) { const k = el.dataset.k; snd.tap(); kitCmd(k); return; }
    const a = e.target.closest('[data-a]');
    if (a && D.click) D.click(K, a, e);
  });
  menuBtn.addEventListener('click', () => { snd.tap(); openInGame(); });

  function kitCmd(k) {
    if (k === 'again') { if (K.role === 'guest') api.net.send({ t: 'a', a: { k: '_again' } }); else rematch(); }
    else if (k === 'lobby') { if (K.role === 'guest') api.net.send({ t: 'a', a: { k: '_lobby' } }); else startOnline(); }
    else if (k === 'menu') leaveToMenu();
  }

  function loadOpt() { const s = api.load() || {}; return Object.assign({}, D.defaults, s.opt || {}); }
  function saveOpt(o) { const s = api.load() || {}; s.opt = o; api.save(s); }
  K.opt = loadOpt();
  K.setOpt = (k, v) => { K.opt[k] = v; saveOpt(K.opt); };
  K.stat = () => (api.load() || {}).stat || {};
  K.addStat = (k, n) => { const s = api.load() || {}; s.stat = s.stat || {}; s.stat[k] = (s.stat[k] || 0) + n; api.save(s); return s.stat[k]; };
  K.bestStat = (k, v) => { const s = api.load() || {}; s.stat = s.stat || {}; if (!(s.stat[k] >= v)) { s.stat[k] = v; api.save(s); } return s.stat[k]; };

  function showMenu() {
    stopGame();
    K.mode = 'menu'; K.role = 'local';
    D.menu(K);
  }
  K.showMenu = showMenu;

  function stopGame() {
    K.tok++; K.eng = null; K.view = null; K.built = false; K.scene = 'menu'; G.innerHTML = '';
    snd.stop(); netEl.hidden = true; menuBtn.hidden = true;
    if (D.reset) D.reset(K);
  }

  function seatsFromPlayers(players, size, bots) {
    const humans = players.slice(0, D.max || 16).map(p => ({ name: p.name, bot: false, pid: p.id }));
    const seats = humans.slice();
    if (bots) {
      const cap = Math.min(size, D.botCap || size), nb = Math.max(0, cap - seats.length);
      const nm = botNames(nb, seats.map(s => s.name));
      for (let i = 0; i < nb; i++) seats.push({ name: nm[i], bot: true, pid: null });
    }
    return seats;
  }

  function adopt(seats, eng) {
    K.seats = seats; K.eng = eng; K.pids = seats.map(s => s.pid || null); K.human = seats.map(s => !s.bot);
    K.seat = Math.max(0, seats.findIndex(s => s.pid === (api.net.role ? api.net.id : null)));
    if (K.mode === 'solo') K.seat = 0;
    if (K.role === 'host') K.seat = 0;
    K.ver = -1;
  }

  function begin() {
    hidePane();
    K.built = false; G.innerHTML = '';
    D.build(K); K.built = true;
    menuBtn.hidden = false;
    netEl.hidden = K.mode !== 'online';
    fit(true);
    refresh(true);
  }

  function myView() { return K.eng.view(K.seat); }
  function refresh(force) {
    const e = K.eng; if (!e) return;
    if (!force && e.ver === K.ver) return;
    K.ver = e.ver;
    K.view = myView(); K.vAt = performance.now();
    D.draw(K, K.view, false);
    if (K.mode === 'online' && K.role === 'host') {
      K.pids.forEach((id, q) => { if (id && q !== K.seat && K.human[q]) api.net.sendTo(id, { t: 'v', s: q, v: e.view(q) }); });
      saveHost();
    }
    if (e.over && !K.overDone) {
      K.overDone = true; if (D.onOver) D.onOver(K, K.view); try { sessionStorage.removeItem(SK); } catch (x) {}
      const nw = K.mode === 'online' && K.role === 'host' ? (api.net.players || []).filter(p => !p.host && p.inGame === false).length : 0;
      if (nw) api.toast(nw + (nw > 1 ? ' players are' : ' player is') + ' waiting. Go back to the lobby to let them in.');
    }
  }
  K.refresh = refresh;

  function saveHost(force) {
    if (K.mode !== 'online' || K.role !== 'host' || !K.eng) return;
    const now = performance.now();
    if (!force && now - saveAt < 600) return;
    saveAt = now;
    try {
      if (K.eng.over) sessionStorage.removeItem(SK);
      else sessionStorage.setItem(SK, JSON.stringify({ code: api.net.code, at: Date.now(), st: K.eng.st, seats: K.seats.map((s, i) => ({ name: s.name, bot: !K.human[i] })) }));
    } catch (e) {}
  }

  function act(a) {
    if (!K.eng && K.role !== 'guest') return false;
    if (K.role === 'guest') { api.net.send({ t: 'a', a }); return true; }
    const ok = K.eng.act(K.seat, a, true);
    refresh();
    return ok;
  }
  K.act = act;
  K.cmd = k => kitCmd(k);

  function tick() {
    const now = performance.now(), host = K.mode === 'online' && K.role === 'host';
    let dt = Math.min(now - lastT, host ? 120000 : 1000); lastT = now;
    if (destroyed || !K.eng || K.role === 'guest') return;
    if (api.paused && !host) return;
    while (dt > 0 && K.eng) { const d = Math.min(dt, 500); K.eng.step(d); dt -= d; }
    refresh();
  }

  async function ready() {
    if (!D.prepare || K.prepared) return true;
    showPane('load', '<div class="pg-box"><h3>Loading…</h3><p>Preparing the game data.</p></div>', null, true);
    try { await D.prepare(K); K.prepared = true; return true; } catch (e) {
      showPane('loadfail', `<div class="pg-box"><h3>Could not load</h3><p>This browser cannot prepare the game data.</p>${btn('back', 'gray', 'Back')}</div>`, () => leaveToMenu(), true);
      return false;
    }
  }

  async function startSolo() {
    stopGame();
    const tok = ++K.tok;
    if (!(await ready()) || tok !== K.tok || !api.alive) return;
    K.mode = 'solo'; K.role = 'local';
    const seats = D.soloSeats(K);
    adopt(seats, D.make(K, seats, K.opt, null));
    K.overDone = false;
    begin();
  }
  K.startSolo = startSolo;

  async function rematch() {
    if (K.role === 'guest' || !K.eng) return;
    if (!(await ready())) return;
    const seats = K.seats.map((s, i) => ({ name: s.name, bot: !K.human[i], pid: K.human[i] ? s.pid : null }));
    const opt = K.eng.st.o || K.opt;
    K.tok++;
    adopt(seats, D.make(K, seats, opt, null));
    K.overDone = false;
    begin();
    if (K.mode === 'online') K.pids.forEach((id, q) => { if (id && q !== K.seat && K.human[q]) api.net.sendTo(id, { t: 'start', s: q }); });
    refresh(true);
  }

  async function startOnline() {
    stopGame();
    const tok = ++K.tok;
    hook();
    K.mode = 'online'; K.role = null;
    const r = await api.net.room({ title: D.title, sizes: D.sizes, defaultSize: D.defaultSize, min: D.min || 2, max: D.max || 16, bots: !!D.bots });
    if (!api.alive || tok !== K.tok) return;
    if (!r) { K.mode = 'menu'; K.role = 'local'; return showMenu(); }
    K.role = r.role; K.players = r.players; K.size = +r.size || r.players.length; K.botsOn = !!r.bots;
    if (r.role === 'host') hostStart();
    else {
      if (!K.built) showPane('wait', `<div class="pg-box"><p class="pg-kick">Online</p><h3>Connected</h3><p>Waiting for the host to start the game…</p><div class="pg-row">${btn('leave', 'gray sm', 'Leave')}</div></div>`, a => { if (a === 'leave') leaveToMenu(); }, true);
      const ask = n => api.timeout(() => {
        if (tok !== K.tok || K.role !== 'guest' || K.built) return;
        api.net.send({ t: 'sync' });
        if (n < 20) ask(n + 1);
      }, n ? 3000 : 1200);
      ask(0);
    }
  }
  K.startOnline = startOnline;

  function hostStart() {
    let sv = null;
    try {
      const x = JSON.parse(sessionStorage.getItem(SK) || 'null');
      if (x && x.code === api.net.code && x.st && Date.now() - x.at < 432e5 && !D.finished(x.st)) sv = x;
    } catch (e) {}
    if (!sv) return newOnline();
    const used = {}, map = {};
    for (const p of K.players.slice(1)) {
      const q = sv.seats.findIndex((s, i) => i > 0 && !s.bot && !used[i] && s.name === p.name);
      if (q < 0) return newOnline();
      used[q] = 1; map[q] = p;
    }
    const gone = sv.seats.filter((s, i) => i > 0 && !s.bot && !used[i]).length;
    showPane('resume', `<div class="pg-box"><p class="pg-kick">Online</p><h3>Game in progress</h3><p>${esc(D.resumeText(sv.st))}${gone ? ` ${gone} missing player${gone > 1 ? 's' : ''} will be replaced by bots.` : ''}</p>${btn('go', 'green', 'Resume game')}${btn('new', 'gold', 'New game')}${btn('leave', 'gray sm', 'Leave')}</div>`, a => {
      if (a === 'go') resumeOnline(sv, map); else if (a === 'new') newOnline(); else leaveToMenu();
    }, true);
  }

  async function newOnline() {
    if (!(await ready())) return;
    const seats = seatsFromPlayers(K.players, K.size, K.botsOn);
    if (seats.length < (D.min || 2)) {
      showPane('few', `<div class="pg-box"><h3>Not enough players</h3><p>${esc(D.title)} needs at least ${D.min || 2} players. Turn on bots in the lobby or invite friends.</p>${btn('lobby', 'blue', 'Back to lobby')}${btn('leave', 'gray sm', 'Leave')}</div>`, a => { if (a === 'lobby') startOnline(); else leaveToMenu(); }, true);
      return;
    }
    K.role = 'host'; K.mode = 'online';
    adopt(seats, D.make(K, seats, loadOpt(), null));
    K.overDone = false;
    begin();
    K.pids.forEach((id, q) => { if (id && q !== K.seat && K.human[q]) api.net.sendTo(id, { t: 'start', s: q }); });
    refresh(true);
  }

  async function resumeOnline(sv, map) {
    if (!(await ready())) return;
    const seats = sv.seats.map((s, i) => i === 0 ? { name: s.name, bot: false, pid: api.net.id } : map[i] ? { name: s.name, bot: false, pid: map[i].id } : { name: s.name, bot: true, pid: null });
    K.role = 'host'; K.mode = 'online';
    adopt(seats, D.make(K, seats, sv.st.o, JSON.parse(JSON.stringify(sv.st))));
    seats.forEach((s, i) => { if (s.bot && !sv.seats[i].bot) K.eng.setBot(i); });
    K.overDone = false;
    begin();
    K.pids.forEach((id, q) => { if (id && q !== K.seat && K.human[q]) api.net.sendTo(id, { t: 'start', s: q }); });
    refresh(true);
    api.toast('Game resumed');
  }

  function leaveToMenu() {
    try { sessionStorage.removeItem(SK); } catch (e) {}
    if (K.mode === 'online') { try { api.net.close(); } catch (e) {} }
    K.mode = 'menu'; K.role = 'local';
    showMenu();
  }
  K.leave = leaveToMenu;

  function openInGame() {
    const boss = K.isBoss();
    showPane('ingame', `<div class="pg-box"><p class="pg-kick">${esc(D.title)}</p><h3>Menu</h3>${btn('resume', 'green', 'Resume')}<div class="pg-row">${btn('how', 'gray sm', 'How to play')}${K.mode !== 'online' || K.role === 'host' ? btn('restart', 'gold sm', 'Restart') : ''}</div>${D.ingame ? D.ingame(K) : ''}${btn('quit', 'red', K.mode === 'online' ? 'Leave game' : 'Quit to menu')}</div>`, a => {
      if (a === 'resume') hidePane();
      else if (a === 'how') showHow(openInGame);
      else if (a === 'restart') { hidePane(); rematch(); }
      else if (a === 'quit') leaveToMenu();
      else if (D.ingameAct) D.ingameAct(K, a);
    });
  }
  function showHow(back) {
    showPane('how', `<div class="pg-box"><h3>How to play</h3>${D.howto}${btn('back', 'green', 'OK')}</div>`, () => (back ? back() : showMenu()));
  }
  K.showHow = showHow;

  const flood = {};
  const rateOk = id => { const now = performance.now(), b = flood[id] || (flood[id] = { t: now, n: 0 }); if (now - b.t > 1000) { b.t = now; b.n = 0; } return ++b.n <= 15; };
  function onData(d, from) {
    if (!d || !api.alive) return;
    if (K.role === 'host') {
      if (!K.eng) return;
      const q = K.pids.indexOf(from);
      if (q < 0 || !K.human[q] || !rateOk(from)) return;
      if (d.t === 'sync') { api.net.sendTo(from, { t: 'start', s: q }); api.net.sendTo(from, { t: 'v', s: q, v: K.eng.view(q) }); return; }
      if (d.t !== 'a') return;
      const a = d.a || {};
      if (a.k === '_again' || a.k === '_lobby') {
        const boss = api.net.leader === from;
        if (!boss) return;
        if (a.k === '_again') rematch(); else startOnline();
        return;
      }
      let ok = false;
      try { ok = K.eng.act(q, a, api.net.leader === from); } catch (e) { console.error(e); }
      if (!ok) api.net.sendTo(from, { t: 'v', s: q, v: K.eng.view(q) });
      refresh();
    } else if (K.role === 'guest' || (K.role === null && K.mode === 'online')) {
      if (d.t === 'start') {
        K.seat = d.s | 0; K.mode = 'online'; K.overDone = false;
        hidePane(); K.view = null; K.built = false; G.innerHTML = '';
        D.build(K); K.built = true; menuBtn.hidden = false; netEl.hidden = false; fit(true);
      } else if (d.t === 'v' && d.v) {
        K.seat = d.s | 0;
        if (!K.built) { hidePane(); G.innerHTML = ''; D.build(K); K.built = true; menuBtn.hidden = false; netEl.hidden = false; fit(true); }
        K.view = d.v; K.vAt = performance.now();
        D.draw(K, K.view, false);
        if (K.view.over && !K.overDone) { K.overDone = true; if (D.onOver) D.onOver(K, K.view); }
        else if (!K.view.over) K.overDone = false;
      }
    }
  }

  function hook() {
    if (hooked) return;
    hooked = true;
    api.net.on('data', onData);
    api.net.on('leave', p => {
      if (K.mode !== 'online' || K.role !== 'host' || !p || !K.eng) return;
      const q = K.pids.indexOf(p.id);
      if (q < 0 || !K.human[q]) return;
      K.human[q] = false; K.pids[q] = null;
      K.eng.setBot(q); refresh();
      api.toast(p.name + ' left. A bot takes over.');
    });
    api.net.on('rejoin', p => {
      if (K.mode !== 'online' || K.role !== 'host' || !K.eng || !p) return;
      const q = K.pids.indexOf(p.id);
      if (q >= 0 && K.human[q]) { api.net.sendTo(p.id, { t: 'start', s: q }); api.net.sendTo(p.id, { t: 'v', s: q, v: K.eng.view(q) }); }
    });
    api.net.on('lobby', () => { if (K.mode === 'online' && K.role === 'guest') startOnline(); });
    api.net.on('close', reason => {
      if (K.mode !== 'online' || K.role === 'local') return;
      K.tok++; K.role = 'local'; K.eng = null; snd.stop();
      const hd = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
      const tx = reason === 'kicked' ? 'The host removed you from the party.' : reason === 'host-left' ? 'The host ended the game.' : 'The connection to the host was lost.';
      showPane('left', `<div class="pg-box"><p class="pg-kick">Online</p><h3>${hd}</h3><p>${tx}</p>${btn('room', 'green', 'Online lobby')}${btn('menu', 'gray sm', 'Menu')}</div>`, a => {
        if (a === 'room') startOnline(); else { try { api.net.close(); } catch (e) {} K.mode = 'menu'; showMenu(); }
      }, true);
    });
  }

  api.interval(() => {
    tick();
    if (K.mode === 'online' && K.built) {
      const on = api.net.connected, n = K.role === 'host' ? K.human.filter(Boolean).length : (api.net.players || []).length;
      netEl.classList.toggle('bad', !on);
      netEl.lastChild.textContent = !on ? 'Reconnecting…' : K.role === 'host' ? 'Online · ' + n + ' players' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
    }
  }, 50);
  api.loop((dt, t) => { if (K.built && D.frame) D.frame(K, dt, t); });
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => fit()); ro.observe(root); ro.observe(wrap); }
  api.on(window, 'resize', () => fit());
  api.on(window, 'keydown', e => { if (K.built && D.key && paneEl.hidden) D.key(K, e); });

  fit(true);
  K.showMenuInit = () => { if (api.net.invite) startOnline(); else showMenu(); };
  K.showMenuInit();
  root._pg = K;
  return { destroy() { destroyed = true; K.tok++; snd.close(); if (ro) ro.disconnect(); } };
}

const KQ = {
  'Geography': [
    'What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth',
    'Which river is the longest in Africa?|The Nile|The Congo|The Niger|The Zambezi',
    'Mount Kilimanjaro is found in which country?|Tanzania|Kenya|Uganda|Ethiopia',
    'Which is the smallest country in the world by area?|Vatican City|Monaco|San Marino|Liechtenstein',
    'Which is the largest ocean on Earth?|Pacific|Atlantic|Indian|Arctic',
    'Which major city lies on both Europe and Asia?|Istanbul|Athens|Cairo|Moscow',
    'The Amazon River mostly flows through which country?|Brazil|Peru|Colombia|Venezuela',
    'What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal',
    'Which is the largest hot desert in the world?|Sahara|Gobi|Kalahari|Arabian',
    'Marrakech is a famous city in which country?|Morocco|Egypt|Tunisia|Algeria',
    'Which mountain is the highest above sea level?|Mount Everest|K2|Kangchenjunga|Mont Blanc',
    'What is the capital of Japan?|Tokyo|Kyoto|Osaka|Hiroshima',
    'Which continent has the most countries?|Africa|Asia|Europe|South America',
    'Lake Titicaca sits on the border of Peru and which other country?|Bolivia|Chile|Ecuador|Argentina',
    'What is the capital of Brazil?|Brasilia|Rio de Janeiro|Sao Paulo|Salvador',
    'Which strait separates Spain from Morocco?|Strait of Gibraltar|Bosphorus|Strait of Hormuz|Dover Strait',
    'Which country is shaped like a boot?|Italy|Greece|Portugal|Croatia',
    'What is the capital of Egypt?|Cairo|Alexandria|Giza|Luxor',
    'Which is the largest US state by area?|Alaska|Texas|California|Montana',
    'Which river flows through Paris?|The Seine|The Loire|The Rhine|The Thames',
    'Which is the largest island in the world that is not a continent?|Greenland|Madagascar|Borneo|New Guinea',
    'Petra, the rose-red city carved into rock, is in which country?|Jordan|Israel|Syria|Saudi Arabia',
    'What is the capital of South Korea?|Seoul|Busan|Incheon|Pyongyang',
    'Ankara is the capital of which country?|Turkey|Iran|Iraq|Greece',
    'Which sea is so salty that people float easily on it?|The Dead Sea|The Red Sea|The Black Sea|The Caspian Sea',
    'Which mountain range forms part of the border between Europe and Asia in Russia?|The Urals|The Alps|The Carpathians|The Pyrenees',
    'Which country shares a land border with Monaco?|France|Italy|Spain|Switzerland',
    'Reykjavik is the capital of which country?|Iceland|Norway|Finland|Ireland',
    'Which is the deepest known ocean trench?|Mariana Trench|Puerto Rico Trench|Java Trench|Tonga Trench',
    'Which Italian city is built on a lagoon and is famous for its canals?|Venice|Naples|Verona|Genoa',
    'Which country gave the Statue of Liberty to the United States?|France|England|Spain|Italy',
    'What is the capital of Argentina?|Buenos Aires|Santiago|Lima|Montevideo',
    'Which country has the city of Timbuktu?|Mali|Niger|Chad|Sudan',
    'Which river runs through Baghdad?|The Tigris|The Euphrates|The Jordan|The Nile',
    '~Australia is both a country and a continent.|T',
    '~Sydney is the capital of Australia.|F',
    '~Russia spans eleven time zones.|T',
    '~Switzerland is a member of the European Union.|F'
  ],
  'Science': [
    'What is the chemical symbol for gold?|Au|Ag|Gd|Go',
    'How many bones does an adult human body have?|206|180|212|300',
    'Which gas do plants take in from the air for photosynthesis?|Carbon dioxide|Oxygen|Nitrogen|Hydrogen',
    'What is the hardest natural substance on Earth?|Diamond|Quartz|Steel|Topaz',
    'Which part of the cell is called its powerhouse?|Mitochondria|Nucleus|Ribosome|Golgi apparatus',
    'Which blood cells carry oxygen around the body?|Red blood cells|White blood cells|Platelets|Plasma',
    'At sea level, water boils at what temperature in Celsius?|100|90|110|212',
    'Roughly how fast does light travel?|300,000 km per second|30,000 km per second|3,000,000 km per second|3,000 km per second',
    'What is the atomic number of hydrogen?|1|2|0|8',
    'Which scientist developed the theory of general relativity?|Albert Einstein|Isaac Newton|Niels Bohr|Galileo Galilei',
    'What is the chemical symbol for sodium?|Na|So|S|Sd',
    'Which vitamin does your skin make in sunlight?|Vitamin D|Vitamin C|Vitamin A|Vitamin B12',
    'Which gas makes up most of Earth\'s atmosphere?|Nitrogen|Oxygen|Carbon dioxide|Argon',
    'Who discovered penicillin?|Alexander Fleming|Louis Pasteur|Marie Curie|Joseph Lister',
    'The study of earthquakes is called what?|Seismology|Meteorology|Volcanology|Geology',
    'Which metal is liquid at room temperature?|Mercury|Lead|Tin|Aluminium',
    'How many chromosomes does a typical human cell have?|46|23|44|48',
    'What is the SI unit of electrical resistance?|Ohm|Volt|Ampere|Watt',
    'What does DNA stand for?|Deoxyribonucleic acid|Dioxyribonucleic acid|Deoxyribose nucleic anhydride|Dynamic nucleic acid',
    'What is the coloured part of the eye called?|Iris|Pupil|Cornea|Retina',
    'What is the pH of pure water?|7|0|14|1',
    'Sound travels fastest through which of these?|Steel|Air|Water|A vacuum',
    'What is the chemical formula of table salt?|NaCl|KCl|NaOH|CaCO3',
    'Which gas makes your voice squeaky when you breathe it in?|Helium|Neon|Argon|Oxygen',
    'What is the largest organ of the human body?|Skin|Liver|Brain|Small intestine',
    'Which element has the symbol Fe?|Iron|Fluorine|Lead|Francium',
    'Which of these is NOT a state of matter?|Energy|Solid|Liquid|Gas',
    'Which force pulls objects towards the centre of the Earth?|Gravity|Magnetism|Friction|Inertia',
    'Which organ pumps blood around the body?|Heart|Liver|Lungs|Kidney',
    'What is the freezing point of water in Fahrenheit?|32|0|100|212',
    'What type of energy does a stretched rubber band store?|Elastic potential|Kinetic|Thermal|Nuclear',
    '~Lightning is hotter than the surface of the Sun.|T',
    '~Humans only use 10 percent of their brains.|F',
    '~Water expands when it freezes.|T',
    '~Sound can travel through space.|F'
  ],
  'History': [
    'In which year did World War II end?|1945|1944|1946|1939',
    'Who was the first President of the United States?|George Washington|Thomas Jefferson|Abraham Lincoln|John Adams',
    'Which civilisation built Machu Picchu?|The Inca|The Aztec|The Maya|The Olmec',
    'In which year did the Berlin Wall fall?|1989|1991|1985|1979',
    'Who was the first person to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|Michael Collins',
    'Julius Caesar was a famous leader of which ancient state?|Rome|Greece|Egypt|Persia',
    'In which year did the Titanic sink?|1912|1905|1920|1898',
    'Whose tomb did Howard Carter discover in 1922?|Tutankhamun|Ramses II|Khufu|Cleopatra',
    'In which year did the French Revolution begin?|1789|1776|1804|1815',
    'Who led Britain for most of World War II?|Winston Churchill|Neville Chamberlain|Clement Attlee|Margaret Thatcher',
    'Which Roman wall was built across the north of England?|Hadrian\'s Wall|Offa\'s Dyke|The Maginot Line|The Pale',
    'In which year did Columbus first reach the Americas?|1492|1452|1520|1607',
    'Who led the Soviet Union during the Cuban Missile Crisis?|Nikita Khrushchev|Joseph Stalin|Leonid Brezhnev|Mikhail Gorbachev',
    'Napoleon Bonaparte was emperor of which country?|France|Italy|Spain|Austria',
    'The Magna Carta was sealed in 1215 in which country?|England|France|Scotland|Spain',
    'In which year did the Great Fire of London happen?|1666|1566|1766|1066',
    'Which ancient wonder stood on the island of Pharos?|The Lighthouse of Alexandria|The Colossus|The Hanging Gardens|The Temple of Artemis',
    'Who nailed the 95 Theses to a church door in 1517?|Martin Luther|John Calvin|Henry VIII|Erasmus',
    'Marie Curie won Nobel Prizes in which two subjects?|Physics and Chemistry|Medicine and Peace|Chemistry and Literature|Physics and Medicine',
    'Which city was the capital of the Byzantine Empire?|Constantinople|Athens|Rome|Alexandria',
    'The Vikings came mainly from which region?|Scandinavia|Iberia|The Balkans|The Caucasus',
    'In which century did the Black Death hit Europe hardest?|14th|12th|16th|18th',
    'What was the name of the ship that carried the Pilgrims to America in 1620?|Mayflower|Santa Maria|Endeavour|Beagle',
    'The Cold War was mainly a rivalry between the USA and which country?|The Soviet Union|China|Germany|Japan',
    'Who was the first emperor of a unified China?|Qin Shi Huang|Kublai Khan|Sun Yat-sen|Confucius',
    'The Renaissance began in which country?|Italy|France|England|Spain',
    'Which empire built the Colosseum?|Roman|Greek|Ottoman|Byzantine',
    'Which explorer led the first expedition to sail around the world (though he died on the way)?|Ferdinand Magellan|Vasco da Gama|James Cook|Francis Drake',
    'Which queen ruled Britain from 1837 to 1901?|Victoria|Elizabeth I|Anne|Mary I',
    'Who was the first woman to fly solo across the Atlantic?|Amelia Earhart|Bessie Coleman|Harriet Quimby|Beryl Markham',
    '~The Great Fire of London started in a bakery.|T',
    '~Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid.|T',
    '~Napoleon was far shorter than the average man of his time.|F',
    '~The Roman Empire fell in the year 476 in the West.|T'
  ],
  'Movies & TV': [
    'Which film features the line "I\'ll be back"?|The Terminator|Predator|Die Hard|RoboCop',
    'Who directed Jurassic Park (1993)?|Steven Spielberg|James Cameron|George Lucas|Ridley Scott',
    'In The Lion King, what is the name of Simba\'s father?|Mufasa|Scar|Rafiki|Zazu',
    'What is the name of the toy cowboy in Toy Story?|Woody|Buzz|Rex|Slinky',
    'Which fictional city is Batman\'s home?|Gotham City|Metropolis|Star City|Central City',
    'Which TV series features the Iron Throne?|Game of Thrones|The Witcher|Vikings|Merlin',
    'Who played Jack Dawson in Titanic?|Leonardo DiCaprio|Brad Pitt|Matt Damon|Tom Cruise',
    'What kind of fish is Nemo in Finding Nemo?|Clownfish|Angelfish|Pufferfish|Blue tang',
    'In The Matrix, which colour pill does Neo take?|Red|Blue|Green|Yellow',
    'Which Hogwarts house is Harry Potter sorted into?|Gryffindor|Slytherin|Ravenclaw|Hufflepuff',
    'Which animated film features a snowman called Olaf?|Frozen|Moana|Tangled|Brave',
    'Which green ogre stars in a 2001 animated film?|Shrek|Fiona|Donkey|Lord Farquaad',
    'In The Simpsons, what is Homer\'s job?|Nuclear safety inspector|Teacher|Police officer|Bartender',
    'Which TV series follows chemistry teacher Walter White?|Breaking Bad|Better Call Saul|The Wire|Ozark',
    'What is the name of the coffee shop in Friends?|Central Perk|Java Joe\'s|The Grind|Monk\'s Cafe',
    'Which director made Inception and Interstellar?|Christopher Nolan|Denis Villeneuve|David Fincher|Quentin Tarantino',
    'What is the name of SpongeBob\'s pet snail?|Gary|Patrick|Squidward|Plankton',
    'In the Pixar film Up, what lifts the house into the air?|Balloons|A rocket|Helicopter blades|Giant birds',
    'Who plays Iron Man in the Marvel films?|Robert Downey Jr.|Chris Evans|Chris Hemsworth|Mark Ruffalo',
    'In Stranger Things, what is the alternate dimension called?|The Upside Down|The Void|The Shadow Realm|The Dark Side',
    'The musical film Mamma Mia! is built around songs by which band?|ABBA|Queen|The Beatles|Bee Gees',
    'Forrest Gump says life is like a box of what?|Chocolates|Cookies|Candy|Crayons',
    'Which fictional African nation is Black Panther from?|Wakanda|Genovia|Sokovia|Latveria',
    'Which 2019 film was the first non-English language film to win Best Picture at the Oscars?|Parasite|Roma|Amelie|Life Is Beautiful',
    'Squid Game is set in which country?|South Korea|Japan|China|Thailand',
    'Which wizard says "You shall not pass!"?|Gandalf|Dumbledore|Merlin|Saruman',
    'What is the name of the lion cub who becomes king in The Lion King?|Simba|Nala|Kovu|Kion',
    'In Shrek, what is the name of the talking donkey\'s best friend?|Shrek|Puss in Boots|Pinocchio|Gingy',
    '~The Lord of the Rings films were mostly shot in New Zealand.|T',
    '~Peppa Pig was created by Walt Disney.|F',
    '~The Wizard of Oz film switches from black-and-white to colour when Dorothy reaches Oz.|T',
    '~Darth Vader\'s original name is Anakin Skywalker.|T'
  ],
  'Music': [
    'How many strings does a standard guitar have?|6|4|5|7',
    'Which band recorded Bohemian Rhapsody?|Queen|The Rolling Stones|Led Zeppelin|Pink Floyd',
    'Who is known as the King of Pop?|Michael Jackson|Elvis Presley|Prince|Justin Timberlake',
    'How many keys does a standard piano have?|88|76|92|100',
    'Which composer wrote the Fifth Symphony with its famous four-note opening?|Beethoven|Mozart|Bach|Haydn',
    'The Beatles came from which English city?|Liverpool|Manchester|London|Birmingham',
    'Which singer released the 2011 album 21?|Adele|Taylor Swift|Rihanna|Beyonce',
    'Which instrument is Yo-Yo Ma famous for playing?|Cello|Violin|Viola|Double bass',
    'In music, what does "forte" mean?|Loud|Soft|Fast|Slow',
    'ABBA came from which country?|Sweden|Norway|Denmark|Finland',
    'Which brass instrument has a slide?|Trombone|Trumpet|Tuba|French horn',
    'Which rapper released Lose Yourself in 2002?|Eminem|Jay-Z|50 Cent|Snoop Dogg',
    'Which of these is a woodwind instrument?|Clarinet|Trumpet|Violin|Timpani',
    'Who is the lead singer of U2?|Bono|The Edge|Sting|Chris Martin',
    'Which pop star is known as the Queen of Pop?|Madonna|Britney Spears|Cher|Lady Gaga',
    'Which singer was born Stefani Germanotta?|Lady Gaga|Katy Perry|Pink|Lorde',
    'Who created the musical Hamilton?|Lin-Manuel Miranda|Andrew Lloyd Webber|Stephen Sondheim|Alan Menken',
    'Which musical genre originated in Jamaica?|Reggae|Salsa|Flamenco|Bossa nova',
    'Who sang Shape of You?|Ed Sheeran|Sam Smith|Shawn Mendes|Harry Styles',
    'Which country is the home of the tango?|Argentina|Spain|Cuba|Mexico',
    'Which composer kept writing music after losing his hearing?|Beethoven|Mozart|Vivaldi|Chopin',
    'How many players are in a string quartet?|4|3|5|6',
    'Which instrument family does a snare drum belong to?|Percussion|Brass|Strings|Woodwind',
    'How many lines does a musical staff have?|5|4|6|8',
    'Which Italian word means to play gently and softly?|Piano|Allegro|Presto|Crescendo',
    'Which instrument has pedals, strings and a soundboard, and is played with 10 fingers?|Piano|Accordion|Flute|Banjo',
    'Which artist toured the record-breaking Eras Tour?|Taylor Swift|Beyonce|Adele|Ed Sheeran',
    '~A violin has four strings.|T',
    '~The recorder is a brass instrument.|F',
    '~Mozart was born in Austria.|T',
    '~A trio has five performers.|F'
  ],
  'Sports': [
    'How many players does a football (soccer) team have on the pitch?|11|9|10|12',
    'Which country won the 2018 FIFA World Cup?|France|Croatia|Brazil|Germany',
    'In tennis, what is a score of zero called?|Love|Nil|Duck|Zero',
    'How many points is a try worth in rugby union?|5|3|7|6',
    'Which sport uses a shuttlecock?|Badminton|Tennis|Squash|Table tennis',
    'Which city hosted the 2016 Summer Olympics?|Rio de Janeiro|London|Tokyo|Beijing',
    'Who holds the men\'s 100 metres world record of 9.58 seconds?|Usain Bolt|Carl Lewis|Tyson Gay|Justin Gatlin',
    'How long is a marathon?|42.195 km|40 km|26 km|50 km',
    'How many points is a shot from behind the arc worth in basketball?|3|2|4|1',
    'Which colour jersey does the leader of the Tour de France wear?|Yellow|Green|Red|White',
    'In golf, what is one stroke under par on a hole called?|Birdie|Eagle|Bogey|Albatross',
    'How many rings are on the Olympic flag?|5|4|6|7',
    'Which basketball star is nicknamed King James?|LeBron James|Kobe Bryant|Michael Jordan|Stephen Curry',
    'How many balls are bowled in a cricket over?|6|5|8|10',
    'Which sport features wrestlers called rikishi?|Sumo|Judo|Karate|Aikido',
    'The Super Bowl is the championship game of which sport?|American football|Baseball|Basketball|Ice hockey',
    'How many players from one team are on court in volleyball?|6|5|7|8',
    'Which Formula 1 team is based in Maranello, Italy?|Ferrari|McLaren|Williams|Red Bull',
    'Which country has won the most men\'s football World Cups?|Brazil|Germany|Italy|Argentina',
    'Lionel Messi captained which national team to the 2022 World Cup title?|Argentina|Spain|Portugal|Brazil',
    'What is the maximum score in a single game of ten-pin bowling?|300|200|250|400',
    'Which tennis Grand Slam is played on clay?|French Open|Wimbledon|US Open|Australian Open',
    'How many holes are played in a full round of golf?|18|9|12|24',
    'What is the disc used in ice hockey called?|Puck|Ball|Shuttle|Quoit',
    'The Monaco Grand Prix is a race in which sport?|Formula 1|MotoGP|Rallying|Cycling',
    'In which sport do players score a "goal" by putting the ball into a net using a stick on ice?|Ice hockey|Curling|Lacrosse|Water polo',
    'Which country invented the sport of judo?|Japan|China|Korea|Thailand',
    'What is the name of the trophy given to the winner of the Wimbledon men\'s singles?|The Challenge Cup|The Davis Cup|The Ryder Cup|The Calcutta Cup',
    '~A baseball team has nine players on the field.|T',
    '~The Olympic Games are held every three years.|F',
    '~A standard football (soccer) match lasts 90 minutes, not counting added time.|T',
    '~In tennis, a deuce means the score is tied at 40-40.|T'
  ],
  'Food & Drink': [
    'Which country is sushi from?|Japan|China|Korea|Thailand',
    'What is the main ingredient of guacamole?|Avocado|Tomato|Pepper|Cucumber',
    'Which cheese is traditionally used on a pizza Margherita?|Mozzarella|Cheddar|Gouda|Brie',
    'What is the main ingredient of hummus?|Chickpeas|Lentils|Kidney beans|Peas',
    'Which spice is the most expensive by weight?|Saffron|Cinnamon|Paprika|Turmeric',
    'Which fruit is dried to make raisins?|Grapes|Plums|Figs|Dates',
    'Croissants are most associated with which country?|France|Austria|Belgium|Italy',
    'Which Italian dessert\'s name means "pick me up"?|Tiramisu|Panna cotta|Gelato|Cannoli',
    'Which nut is used to make marzipan?|Almond|Hazelnut|Walnut|Cashew',
    'Which vegetable is the main ingredient of sauerkraut?|Cabbage|Carrot|Beetroot|Turnip',
    'Which grain is used to make traditional sake?|Rice|Wheat|Barley|Corn',
    'Which Spanish dish is made with rice and saffron?|Paella|Risotto|Biryani|Jambalaya',
    'Which fruit is nicknamed the king of fruits in Southeast Asia?|Durian|Mango|Mangosteen|Lychee',
    'Which type of pastry is used to make profiteroles?|Choux|Puff|Filo|Shortcrust',
    'Which country produces the most coffee in the world?|Brazil|Colombia|Vietnam|Ethiopia',
    'Which ingredient makes bread dough rise?|Yeast|Salt|Sugar|Butter',
    'Miso is a paste made from fermented what?|Soybeans|Rice|Fish|Seaweed',
    'Chocolate is made from the beans of which tree?|Cacao|Coffee|Carob|Cola',
    'Which cheese is traditionally in a Greek salad?|Feta|Halloumi|Ricotta|Parmesan',
    'Which vitamin are citrus fruits famous for?|Vitamin C|Vitamin K|Vitamin D|Vitamin B12',
    'What gives chilli peppers their heat?|Capsaicin|Piperine|Caffeine|Menthol',
    'Camembert cheese comes from which country?|France|Italy|Switzerland|Netherlands',
    'A flat white is a type of what?|Coffee|Tea|Wine|Bread',
    'Which pasta\'s name means "little tongues"?|Linguine|Penne|Fusilli|Farfalle',
    'Pizza originated in which Italian city?|Naples|Rome|Milan|Florence',
    'Which fruit has its seeds on the outside?|Strawberry|Blueberry|Cherry|Grape',
    'What is the main ingredient in a traditional French omelette?|Eggs|Potatoes|Cream|Flour',
    'Which Mexican dish is a folded tortilla with filling?|Taco|Pretzel|Bagel|Crepe',
    'Which drink is made by steeping dried leaves in hot water?|Tea|Espresso|Cider|Cocoa',
    'Which country is famous for the dish poutine?|Canada|France|Belgium|Ireland',
    '~Honey almost never spoils if stored properly.|T',
    '~Tomatoes are botanically a fruit.|T',
    '~Peanuts grow on trees.|F',
    '~Bananas are naturally slightly radioactive.|T'
  ],
  'Tech & Games': [
    'What does CPU stand for?|Central Processing Unit|Computer Personal Unit|Central Program Utility|Core Processing Unit',
    'Which company makes the iPhone?|Apple|Samsung|Nokia|Microsoft',
    'In Minecraft, what is the name of the green mob that explodes?|Creeper|Zombie|Skeleton|Enderman',
    'What does HTML stand for?|HyperText Markup Language|HighText Machine Language|Hyper Transfer Markup Language|Home Tool Markup Language',
    'Who does Mario usually rescue from Bowser?|Princess Peach|Princess Zelda|Samus|Kirby',
    'How many squares make up each piece in Tetris?|4|3|5|6',
    'Who founded Microsoft with Paul Allen?|Bill Gates|Steve Jobs|Mark Zuckerberg|Elon Musk',
    'Which game series stars Link and is set in Hyrule?|The Legend of Zelda|Final Fantasy|Dragon Quest|Metroid',
    'What does WWW stand for?|World Wide Web|World Wide Wire|Web Wide World|Wide World Web',
    'Which sandbox game by Mojang has sold over 300 million copies?|Minecraft|Terraria|Roblox|Fortnite',
    'What does USB stand for?|Universal Serial Bus|Unified System Block|Universal Storage Box|United Serial Bus',
    'Which language is mainly used to style web pages?|CSS|SQL|Python|C++',
    'Which company makes the PlayStation?|Sony|Nintendo|Microsoft|Sega',
    'How many bits are in a byte?|8|4|16|10',
    'Which Pokemon is Ash\'s partner in the anime?|Pikachu|Charmander|Squirtle|Bulbasaur',
    'Which battle royale game features the Battle Bus?|Fortnite|Apex Legends|Warzone|Rocket League',
    'Which company owns the Android operating system?|Google|Apple|Microsoft|Samsung',
    'What does AI stand for?|Artificial Intelligence|Automated Interface|Advanced Internet|Applied Integration',
    'Which keyboard shortcut copies selected text on Windows?|Ctrl+C|Ctrl+V|Ctrl+X|Ctrl+Z',
    'Which company was founded by Jeff Bezos?|Amazon|eBay|Alibaba|Walmart',
    'In which year was the first iPhone released?|2007|2005|2009|2010',
    'Which console came bundled with Wii Sports?|Nintendo Wii|Xbox 360|PlayStation 3|GameCube',
    'What colour is Sonic the Hedgehog?|Blue|Red|Yellow|Green',
    'In Pac-Man, what chases you around the maze?|Ghosts|Robots|Aliens|Monsters',
    'Which Nintendo character wears a green cap and is Mario\'s brother?|Luigi|Wario|Yoshi|Toad',
    'What does a "pixel" stand for?|Picture element|Pixel element|Picture exchange|Programmed cell',
    'What is the name of Apple\'s voice assistant?|Siri|Alexa|Cortana|Bixby',
    'Which of these is a web browser?|Firefox|Photoshop|Excel|Spotify',
    '~The first computer mouse was made of wood.|T',
    '~Bluetooth is named after a Viking king.|T',
    '~A gigabyte is smaller than a megabyte.|F',
    '~The Space Invaders arcade game was released in the 1970s.|T'
  ],
  'Animals & Nature': [
    'What is the largest mammal in the world?|Blue whale|African elephant|Giraffe|Hippopotamus',
    'How many legs does a spider have?|8|6|10|12',
    'Which animal is nicknamed the ship of the desert?|Camel|Horse|Llama|Donkey',
    'Which flightless bird lives in Antarctica?|Penguin|Ostrich|Kiwi|Emu',
    'What is a group of lions called?|A pride|A pack|A herd|A flock',
    'Which is the fastest land animal?|Cheetah|Lion|Pronghorn|Greyhound',
    'What is a baby kangaroo called?|A joey|A cub|A pup|A kit',
    'Which animal has the longest neck?|Giraffe|Camel|Ostrich|Llama',
    'What do giant pandas mainly eat?|Bamboo|Fish|Berries|Eucalyptus',
    'How many hearts does an octopus have?|3|1|2|8',
    'Which insect produces silk?|Silkworm|Bee|Ant|Beetle',
    'Which is the only mammal that can truly fly?|Bat|Flying squirrel|Sugar glider|Colugo',
    'What are baby swans called?|Cygnets|Goslings|Ducklings|Cubs',
    'Which is the largest species of big cat?|Tiger|Lion|Jaguar|Leopard',
    'A group of crows is traditionally called what?|A murder|A parliament|A gaggle|A pod',
    'Which tree produces acorns?|Oak|Beech|Maple|Pine',
    'A butterfly develops inside a what?|Chrysalis|Nest|Shell|Hive',
    'What is the largest bird in the world?|Ostrich|Emu|Albatross|Condor',
    'What colour is a polar bear\'s skin?|Black|White|Pink|Grey',
    'How many compartments does a cow\'s stomach have?|4|2|3|5',
    'Which bird can rotate its head about 270 degrees?|Owl|Eagle|Parrot|Penguin',
    'What is the smallest bird in the world?|Bee hummingbird|Wren|Sparrow|Finch',
    'Which plant catches and digests insects?|Venus flytrap|Cactus|Fern|Orchid',
    'What is a male honey bee called?|A drone|A worker|A queen|A soldier',
    'Which ocean animal has eight arms and ejects ink?|Octopus|Jellyfish|Starfish|Seahorse',
    'What do koalas mainly eat?|Eucalyptus leaves|Bamboo|Grass|Fruit',
    'Which animal is the tallest on Earth?|Giraffe|Elephant|Ostrich|Moose',
    'What is the process by which plants make food using sunlight?|Photosynthesis|Respiration|Fermentation|Digestion',
    '~Goldfish only have a three-second memory.|F',
    '~A shrimp\'s heart is in its head.|T',
    '~Sharks are mammals.|F',
    '~Octopuses have blue blood.|T'
  ],
  'Books & Art': [
    'Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael|Botticelli',
    'Who wrote Romeo and Juliet?|William Shakespeare|Charles Dickens|Jane Austen|Christopher Marlowe',
    'Who painted The Starry Night?|Vincent van Gogh|Claude Monet|Pablo Picasso|Salvador Dali',
    'Who wrote the Harry Potter books?|J.K. Rowling|Suzanne Collins|Roald Dahl|J.R.R. Tolkien',
    'In which city is the Louvre museum?|Paris|London|Rome|Madrid',
    'Who wrote Pride and Prejudice?|Jane Austen|Emily Bronte|Charlotte Bronte|Mary Shelley',
    'Who wrote The Hobbit?|J.R.R. Tolkien|C.S. Lewis|George R.R. Martin|Roald Dahl',
    'Who wrote the novel 1984?|George Orwell|Aldous Huxley|Ray Bradbury|H.G. Wells',
    'Who painted the ceiling of the Sistine Chapel?|Michelangelo|Raphael|Leonardo da Vinci|Donatello',
    'Which Dutch painter made Girl with a Pearl Earring?|Johannes Vermeer|Rembrandt|Vincent van Gogh|Frans Hals',
    'Who wrote The Little Prince?|Antoine de Saint-Exupery|Victor Hugo|Jules Verne|Albert Camus',
    'Which author created Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Charles Dickens',
    'Which epic poem tells of Odysseus\'s journey home?|The Odyssey|The Iliad|The Aeneid|Beowulf',
    'Which artist sculpted the marble statue of David in Florence?|Michelangelo|Donatello|Bernini|Rodin',
    'Who painted The Scream?|Edvard Munch|Gustav Klimt|Egon Schiele|Henri Matisse',
    'Who wrote Matilda and Charlie and the Chocolate Factory?|Roald Dahl|Dr. Seuss|Enid Blyton|Judy Blume',
    'Who wrote Don Quixote?|Miguel de Cervantes|Gabriel Garcia Marquez|Lope de Vega|Federico Garcia Lorca',
    'Pablo Picasso co-founded which art movement with Georges Braque?|Cubism|Impressionism|Surrealism|Baroque',
    'Who wrote A Christmas Carol?|Charles Dickens|Mark Twain|Oscar Wilde|Thomas Hardy',
    'Who is the heroine of The Hunger Games?|Katniss Everdeen|Bella Swan|Tris Prior|Hermione Granger',
    'Who wrote The Lion, the Witch and the Wardrobe?|C.S. Lewis|J.R.R. Tolkien|Roald Dahl|E. Nesbit',
    'Haiku is a short poem form from which country?|Japan|China|Korea|India',
    'Salvador Dali was born in which country?|Spain|France|Italy|Mexico',
    'Claude Monet is associated with which art movement?|Impressionism|Cubism|Surrealism|Baroque',
    'In Greek mythology, who is the king of the gods?|Zeus|Poseidon|Hades|Apollo',
    'In Norse mythology, Thor is the god of what?|Thunder|The sea|Wisdom|Love',
    'Who wrote The Adventures of Tom Sawyer?|Mark Twain|Herman Melville|Jack London|Nathaniel Hawthorne',
    'Which Shakespeare play features the characters Macbeth and Lady Macbeth?|Macbeth|Hamlet|Othello|King Lear',
    '~Shakespeare wrote Don Quixote.|F',
    '~The Louvre is one of the most visited museums in the world.|T',
    '~Vincent van Gogh sold hundreds of paintings during his lifetime.|F',
    '~Leonardo da Vinci was also an inventor and engineer.|T'
  ],
  'Space': [
    'Which planet is closest to the Sun?|Mercury|Venus|Mars|Earth',
    'Which planet has the most famous rings?|Saturn|Jupiter|Uranus|Neptune',
    'Which is the largest planet in our solar system?|Jupiter|Saturn|Neptune|Earth',
    'What is the name of our galaxy?|The Milky Way|Andromeda|Triangulum|Whirlpool',
    'Which planet is known as the Red Planet?|Mars|Venus|Mercury|Jupiter',
    'How many planets are in our solar system?|8|9|7|10',
    'Who was the first human in space?|Yuri Gagarin|Neil Armstrong|Alan Shepard|John Glenn',
    'What is the name of Earth\'s natural satellite?|The Moon|Phobos|Titan|Europa',
    'Which planet is the hottest in our solar system?|Venus|Mercury|Mars|Jupiter',
    'What is the explosive death of a massive star called?|A supernova|A nebula|A pulsar|A quasar',
    'Which planet spins on its side?|Uranus|Neptune|Saturn|Mars',
    'Which space telescope was launched in 1990?|Hubble|James Webb|Kepler|Spitzer',
    'Roughly how long does sunlight take to reach Earth?|8 minutes|8 seconds|8 hours|1 day',
    'What is the largest moon of Saturn?|Titan|Europa|Ganymede|Io',
    'In which year did Apollo 11 land on the Moon?|1969|1965|1972|1961',
    'What is the Great Red Spot?|A giant storm on Jupiter|A volcano on Mars|A crater on the Moon|A sea on Europa',
    'Which planet is farthest from the Sun?|Neptune|Uranus|Saturn|Mars',
    'What does ISS stand for?|International Space Station|Interstellar Shuttle System|International Satellite Service|Integrated Space Shuttle',
    'What is Pluto classified as?|A dwarf planet|A moon|An asteroid|A comet',
    'Which body\'s pull is the main cause of the tides on Earth?|The Moon|The Sun|Jupiter|Mars',
    'Which NASA rover landed on Mars in 2021?|Perseverance|Curiosity|Opportunity|Spirit',
    'About how often does Halley\'s Comet return to the inner solar system?|Every 76 years|Every 10 years|Every 200 years|Every 500 years',
    'What is the name of the first artificial satellite, launched in 1957?|Sputnik 1|Explorer 1|Vostok 1|Apollo 1',
    'What is the Sun mostly made of?|Hydrogen and helium|Iron and nickel|Oxygen and carbon|Rock and ice',
    'Which planet has the largest volcano in the solar system, Olympus Mons?|Mars|Venus|Earth|Mercury',
    '~There is no sound in space.|T',
    '~The Sun is a planet.|F',
    '~A day on Mars is about 24 and a half hours long.|T',
    '~Astronauts on the ISS see about 16 sunrises every day.|T'
  ],
  'General Knowledge': [
    'How many days are in a leap year?|366|365|364|367',
    'What is the plural of mouse (the animal)?|Mice|Mouses|Mouse|Meese',
    'Which language has the most native speakers?|Mandarin Chinese|English|Spanish|Hindi',
    'How many continents are there?|7|5|6|8',
    'How many sides does a hexagon have?|6|5|7|8',
    'What is the square root of 144?|12|14|10|16',
    'In which language would you say "Bonjour"?|French|Spanish|Italian|Portuguese',
    'What does the Latin phrase "carpe diem" mean?|Seize the day|Live and learn|Time flies|Eat well',
    'How many minutes are in a day?|1,440|1,200|1,600|1,000',
    'What number does the Roman numeral XIV represent?|14|16|9|19',
    'Pi rounded to two decimal places is what?|3.14|3.41|3.12|3.16',
    'How many letters are in the English alphabet?|26|24|25|28',
    'Which of these is a prime number?|13|15|21|27',
    'How many degrees are in a right angle?|90|45|180|60',
    'What currency does Japan use?|Yen|Won|Yuan|Ringgit',
    'What currency does Monaco use?|Euro|Franc|Pound|Swiss franc',
    'Which language is mainly spoken in Brazil?|Portuguese|Spanish|French|Italian',
    'What colour do you get by mixing blue and yellow?|Green|Purple|Orange|Brown',
    'How many colours are in a rainbow?|7|6|8|5',
    'Which month has the fewest days?|February|April|June|November',
    'What is 15 percent of 200?|30|25|20|35',
    'Which Roman numeral is 9?|IX|XI|VIIII|VX',
    'Which animal is on the national flag of Wales?|A red dragon|A lion|A unicorn|An eagle',
    'How many squares are on a chessboard?|64|32|81|100',
    'How many cards are in a standard deck, without jokers?|52|48|54|40',
    'Who is the Greek god of the sea?|Poseidon|Zeus|Hades|Apollo',
    'What is the main language spoken in Egypt?|Arabic|Turkish|Coptic|Persian',
    'How many hours are in a week?|168|144|120|180',
    'Which word describes an animal that only eats plants?|Herbivore|Carnivore|Omnivore|Insectivore',
    'What is the opposite of ancient?|Modern|Old|Historic|Aged',
    '~Zero is an even number.|T',
    '~There are 100 centimetres in a metre.|T',
    '~A kilometre is shorter than a mile.|T',
    '~The word "inflammable" means the same as "flammable".|T'
  ]
};

const KH_CATS = Object.keys(KQ);
const KH_TILE = [{ c: '#e21b3c', d: '#a8122b', s: '<path d="M12 3 22 21H2z"/>' }, { c: '#1368ce', d: '#0d4a96', s: '<path d="M12 1.5 22.5 12 12 22.5 1.5 12z"/>' }, { c: '#d89e00', d: '#a37600', s: '<circle cx="12" cy="12" r="10"/>' }, { c: '#26890c', d: '#1a6208', s: '<rect x="3" y="3" width="18" height="18" rx="1.5"/>' }];
const khShape = i => `<svg viewBox="0 0 24 24" fill="#fff">${KH_TILE[i].s}</svg>`;

function khParse(txt) {
  const out = [], errs = [];
  const blocks = String(txt || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.split('\n').map(s => s.trim()).filter(Boolean)).filter(b => b.length);
  blocks.forEach((b, bi) => {
    const q = b[0], ans = b.slice(1);
    if (ans.length < 2 || ans.length > 4) return errs.push(`Question ${bi + 1}: needs 2 to 4 answers`);
    const cs = ans.map((a, i) => a[0] === '*' ? i : -1).filter(i => i >= 0);
    if (cs.length !== 1) return errs.push(`Question ${bi + 1}: mark exactly one correct answer with *`);
    const a = ans.map(s => tame(s.replace(/^\*\s*/, '').slice(0, 80)));
    if (a.some(s => !s)) return errs.push(`Question ${bi + 1}: empty answer`);
    out.push({ q: tame(q.slice(0, 160)), a, c: cs[0], tf: false, ord: 1 });
  });
  if (out.length > 60) { out.length = 60; errs.push('Only the first 60 questions are used'); }
  return { qs: out, errs };
}

function khQuestions(o) {
  if (o.cq && o.cq.length) {
    let qs = o.cq.map(q => Object.assign({}, q));
    if (o.shuf !== 0) qs = shuf(qs);
    qs = qs.slice(0, Math.max(1, +o.n || qs.length));
    return qs.map(q => {
      if (q.a.length > 2 || o.mix) { const idx = shuf(q.a.map((_, i) => i)); return { q: q.q, a: idx.map(i => q.a[i]), c: idx.indexOf(q.c), tf: false }; }
      return { q: q.q, a: q.a, c: q.c, tf: false };
    });
  }
  const cats = o.cats && o.cats.length ? o.cats.filter(c => KQ[c]) : KH_CATS;
  let pool = [];
  for (const c of (cats.length ? cats : KH_CATS)) for (const l of KQ[c]) pool.push(l);
  pool = shuf(pool).slice(0, Math.max(1, +o.n || 10));
  return pool.map(l => {
    if (l[0] === '~') { const p = l.slice(1).split('|'); return { q: p[0], a: ['True', 'False'], c: p[1] === 'T' ? 0 : 1, tf: true }; }
    const p = l.split('|'), idx = shuf([0, 1, 2, 3]);
    return { q: p[0], a: idx.map(i => p[1 + i]), c: idx.indexOf(0), tf: false };
  });
}

function khEngine(seats, opt, loaded) {
  const o = Object.assign({ n: 10, t: 20, lv: 'mix', cats: [], cq: null }, opt || {});
  let st = loaded;
  if (!st) {
    const Q = khQuestions(o);
    st = {
      g: 'kh', T: 0, o: { n: o.n, t: o.t, lv: o.lv, cats: o.cats, custom: !!(o.cq && o.cq.length) }, Q, qi: -1, ph: 'intro', dl: 3400, t0: 0, tot: 3400, cnt: [0, 0, 0, 0],
      P: seats.map((s, i) => ({ n: s.name, bot: !!s.bot, lv: s.bot ? (o.lv === 'mix' ? ri(3) : { easy: 0, normal: 1, hard: 2, hardest: 3 }[o.lv] || 1) : 1, c: i, pts: 0, str: 0, bst: 0, gain: 0, ok: null, ans: -1, ms: 0, cor: 0, pr: 0, bn: 0 }))
    };
  }
  let ver = 1, plans = null;
  const E = { st, get ver() { return ver; }, get over() { return st.ph === 'podium'; } };
  const bump = () => { ver++; };
  const T_ = () => Math.max(5, +st.o.t || 20) * 1000;
  const ranks = () => st.P.map((p, i) => i).sort((a, b) => st.P[b].pts - st.P[a].pts || a - b);
  const q = () => st.Q[st.qi];
  const nextQ = () => {
    st.qi++;
    st.P.forEach(p => { p.ans = -1; p.ms = 0; p.gain = 0; p.ok = null; });
    st.cnt = [0, 0, 0, 0];
    const rk = ranks(); rk.forEach((i, r) => { st.P[i].pr = r; });
    st.fin = 0; st.ph = 'read'; const rd = clamp(1800 + q().q.length * 38, 2600, 6500); st.tot = rd; st.dl = st.T + rd;
    bump();
  };
  const startAsk = () => {
    st.ph = 'ask'; st.t0 = st.T; st.tot = T_(); st.dl = st.T + st.tot;
    plans = st.P.map((p, i) => {
      if (!p.bot) return null;
      const acc = [.42, .66, .88, .97][p.lv], right = Math.random() < acc, c = q().c, n = q().a.length;
      let ans = c;
      if (!right) { do { ans = ri(n); } while (ans === c); }
      if (p.lv === 3) return { at: st.t0 + Math.min(st.tot * .8, rr(850, 1900) + 22 * q().a.join('').length), ans };
      const f = [[.38, .95], [.18, .7], [.08, .42]][p.lv];
      return { at: st.t0 + rr(f[0], f[1]) * st.tot, ans };
    });
    bump();
  };
  const closeAsk = () => {
    const Q = q(), tt = T_();
    st.cnt = [0, 0, 0, 0];
    st.P.forEach(p => {
      if (p.ans >= 0) st.cnt[p.ans]++;
      if (p.ans === Q.c) {
        p.str++; p.bst = Math.max(p.bst, p.str); p.cor++;
        const base = Math.round(1000 * (1 - (clamp(p.ms, 0, tt) / tt) / 2)), bonus = p.str > 1 ? Math.min(500, (p.str - 1) * 100) : 0;
        p.bn = bonus; p.gain = base + bonus; p.pts += p.gain; p.ok = true;
      } else { p.str = 0; p.bn = 0; p.gain = 0; p.ok = p.ans < 0 ? null : false; }
    });
    st.ph = 'rev'; st.tot = 5600; st.dl = st.T + 5600;
    bump();
  };
  const afterRev = () => {
    if (st.qi >= st.Q.length - 1) { st.ph = 'podium'; st.dl = 0; st.tot = 0; bump(); return; }
    st.ph = 'board'; st.tot = 6000; st.dl = st.T + 6000; bump();
  };
  E.step = dt => {
    if (st.ph === 'podium') return;
    st.T += dt;
    if (st.ph === 'intro') { if (st.T >= st.dl) nextQ(); return; }
    if (st.ph === 'read') { if (st.T >= st.dl) startAsk(); return; }
    if (st.ph === 'ask') {
      if (!plans) {
        plans = st.P.map((p, i) => {
          if (!p.bot || p.ans >= 0) return null;
          const c = q().c, acc = [.42, .66, .88, .97][p.lv], right = Math.random() < acc;
          let ans = c; if (!right) { do { ans = ri(q().a.length); } while (ans === c); }
          return { at: st.T + rr(.1, .85) * (st.dl - st.T), ans };
        });
      }
      let all = true;
      st.P.forEach((p, i) => {
        const pl = plans[i];
        if (p.bot && pl && p.ans < 0 && st.T >= pl.at) { p.ans = pl.ans; p.ms = st.T - st.t0; bump(); }
        if (p.ans < 0) all = false;
      });
      if (all && !st.fin) { st.fin = 1; st.dl = Math.min(st.dl, st.T + 900); }
      if (st.T >= st.dl) { st.fin = 0; closeAsk(); }
      return;
    }
    if (st.ph === 'rev') { if (st.T >= st.dl) afterRev(); return; }
    if (st.ph === 'board') { if (st.T >= st.dl) nextQ(); return; }
  };
  E.act = (seat, a, boss) => {
    if (!a) return false;
    const p = st.P[seat];
    if (a.k === 'ans') {
      if (st.ph !== 'ask' || !p || p.ans >= 0) return false;
      const i = a.i | 0; if (i < 0 || i >= q().a.length) return false;
      const el = st.T - st.t0;
      p.ans = i; p.ms = clamp(a.ms >= 0 ? +a.ms : el, Math.max(0, el - 1500), el);
      bump(); return true;
    }
    if (a.k === 'skip' && boss) {
      if (st.ph === 'ask') { closeAsk(); return true; }
      if (st.ph === 'read') { startAsk(); return true; }
      if (st.ph === 'rev') { afterRev(); return true; }
      if (st.ph === 'board') { nextQ(); return true; }
      if (st.ph === 'intro') { nextQ(); return true; }
    }
    return false;
  };
  E.setBot = seat => {
    const p = st.P[seat]; if (!p || p.bot) return;
    p.bot = true; p.lv = 1; plans = null; bump();
  };
  E.view = seat => {
    const Q = q(), P = st.P, rk = ranks();
    const left = st.ph === 'podium' ? 0 : Math.max(0, st.dl - st.T);
    const me = P[seat];
    const v = { g: 'kh', ph: st.ph, qi: st.qi, n: st.Q.length, left, tot: st.tot, me: seat, np: P.length, over: st.ph === 'podium', t: T_(), cat: !!st.o.custom };
    if (Q && st.ph !== 'intro') {
      v.q = Q.q; v.tf = Q.tf;
      if (st.ph !== 'read') v.a = Q.a;
      v.ans = me.ans;
      v.answered = P.filter(p => p.ans >= 0).length;
    }
    v.my = { pts: me.pts, str: me.str, rank: rk.indexOf(seat) };
    if (st.ph === 'rev' || st.ph === 'board' || st.ph === 'podium') {
      v.c = Q ? Q.c : -1; v.cnt = st.cnt;
      v.res = { ok: me.ok, gain: me.gain, bn: me.bn, str: me.str, pts: me.pts, rank: rk.indexOf(seat), ans: me.ans };
    }
    if (st.ph === 'board' || st.ph === 'rev') {
      v.board = rk.slice(0, 5).map((i, r) => ({ i, r, n: P[i].n, bot: P[i].bot, c: P[i].c, pts: P[i].pts, gain: P[i].gain, pr: P[i].pr, str: P[i].str }));
      if (rk.indexOf(seat) >= 5) v.board.push({ i: seat, r: rk.indexOf(seat), n: me.n, bot: me.bot, c: me.c, pts: me.pts, gain: me.gain, pr: me.pr, str: me.str, me: 1 });
      const r = rk.indexOf(seat);
      if (r > 0) v.behind = P[rk[r - 1]].pts - me.pts;
    }
    if (st.ph === 'podium') {
      v.pod = rk.map((i, r) => ({ i, r, n: P[i].n, bot: P[i].bot, c: P[i].c, pts: P[i].pts, cor: P[i].cor, bst: P[i].bst }));
    }
    return v;
  };
  return E;
}

const khHow = `<p><b>Goal:</b> score the most points. Read the question, then tap the matching coloured shape before the timer runs out.</p><p>The faster a correct answer, the more points (up to 1000). Answer correctly several times in a row for a <b>streak bonus</b> of up to +500. Wrong or missing answers score nothing and reset your streak.</p><p>After each question you see who is ahead; the top three stand on the podium at the end. <kbd>1</kbd>-<kbd>4</kbd> pick an answer.</p><p>The host can write a custom quiz in the menu.</p>`;

function khCss() {
  return pgCss('kahoot', `
.gm-kahoot{--pgbg:#46178f}
.gm-kahoot .pg{background:#46178f}
.gm-kahoot .pg-in{background:radial-gradient(circle at 50% -10%,#6a2fc2 0,#46178f 55%,#2f0f68 100%)}
.gm-kahoot .kh{position:absolute;inset:0;display:flex;flex-direction:column;padding:50px 16px 14px;gap:10px;font-family:inherit;color:#fff}
.gm-kahoot .kh-head{position:absolute;left:0;right:0;top:0;height:50px;display:flex;align-items:center;justify-content:center;gap:14px;pointer-events:none}
.gm-kahoot .kh-chip{padding:5px 14px;border-radius:12px;background:rgba(0,0,0,.28);font-weight:900;font-size:15px}
.gm-kahoot .kh-q{flex:0 0 auto;background:#fff;color:#222;border-radius:14px;padding:14px 20px;text-align:center;font-weight:900;font-size:30px;line-height:1.18;display:flex;align-items:center;justify-content:center;min-height:118px;box-shadow:0 5px 0 rgba(0,0,0,.25)}
.gm-kahoot .kh-q.big{flex:1;font-size:40px;min-height:0}
.gm-kahoot .kh-q.s{font-size:26px}.gm-kahoot .kh-q.xs{font-size:21px}
.gm-kahoot .kh-mid{flex:0 0 60px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.gm-kahoot .kh-timer{width:60px;height:60px;border-radius:50%;background:#fff;color:#46178f;display:grid;place-items:center;font-weight:900;font-size:30px;box-shadow:0 4px 0 rgba(0,0,0,.25);position:relative}
.gm-kahoot .kh-timer svg{position:absolute;inset:-4px;width:68px;height:68px;transform:rotate(-90deg)}
.gm-kahoot .kh-timer circle{fill:none;stroke:#ffd24a;stroke-width:5;stroke-linecap:round;transition:stroke .2s}
.gm-kahoot .kh-timer.low{color:#c62a3f;animation:kh-pulse .5s infinite alternate}
.gm-kahoot .kh-pill{background:rgba(0,0,0,.28);border-radius:14px;padding:8px 16px;font-weight:900;font-size:17px;min-width:110px;text-align:center}
.gm-kahoot .kh-pill b{font-size:26px;display:block;line-height:1}
.gm-kahoot .kh-skip{pointer-events:auto;height:30px;padding:0 14px;border-radius:12px;border:0;background:rgba(0,0,0,.4);color:#fff;font-weight:900;font-size:14px;font-family:inherit;cursor:pointer}
.gm-kahoot .kh-tiles{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:10px}
.gm-kahoot .kh-tiles.two{grid-template-columns:1fr 1fr;grid-auto-rows:1fr}
.gm-kahoot .kh-t{position:relative;display:flex;align-items:center;gap:14px;border:0;border-radius:12px;padding:8px 16px;color:#fff;text-align:left;font-weight:900;font-size:24px;line-height:1.12;font-family:inherit;cursor:pointer;box-shadow:0 6px 0 var(--d);background:var(--c);transition:transform .08s,opacity .3s,filter .3s;overflow:hidden;min-height:0}
.gm-kahoot .kh-t:active{transform:translateY(4px);box-shadow:0 2px 0 var(--d)}
.gm-kahoot .kh-t svg{width:46px;height:46px;flex:none;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
.gm-kahoot .kh-t span{flex:1;min-width:0;word-break:break-word}
.gm-kahoot .kh-t.s{font-size:19px}.gm-kahoot .kh-t.xs{font-size:15px}
.gm-kahoot .kh-t.pick{outline:5px solid #fff;outline-offset:-5px}
.gm-kahoot .kh-t.dim{opacity:.32;filter:grayscale(.5)}
.gm-kahoot .kh-t.lock{pointer-events:none}
.gm-kahoot .kh-t.dim.pick{opacity:.75;filter:none}
.gm-kahoot .kh-t .mk{position:absolute;right:12px;top:10px;width:40px;height:40px;border-radius:50%;background:#fff;display:grid;place-items:center}
.gm-kahoot .kh-t .mk svg{width:26px;height:26px;filter:none}
.gm-kahoot .kh-t .ct{position:absolute;right:14px;bottom:8px;font-size:26px;font-weight:900;opacity:.95}
.gm-kahoot .kh-t .bar{position:absolute;left:0;bottom:0;height:7px;background:rgba(255,255,255,.7);width:0;transition:width .7s}
.gm-kahoot .kh-banner{flex:0 0 auto;border-radius:14px;padding:10px 16px;text-align:center;font-weight:900;font-size:24px;box-shadow:0 5px 0 rgba(0,0,0,.25);animation:kh-in .4s}
.gm-kahoot .kh-banner small{display:block;font-size:14px;opacity:.9;font-weight:800}
.gm-kahoot .kh-banner.ok{background:#26890c}.gm-kahoot .kh-banner.no{background:#c62a3f}.gm-kahoot .kh-banner.na{background:#4b4f7c}
.gm-kahoot .kh-wait{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;font-weight:900;font-size:26px}
.gm-kahoot .kh-wait .dots i{display:inline-block;width:10px;height:10px;border-radius:50%;background:#fff;margin:0 3px;animation:kh-dot 1s infinite}
.gm-kahoot .kh-wait .dots i:nth-child(2){animation-delay:.2s}.gm-kahoot .kh-wait .dots i:nth-child(3){animation-delay:.4s}
.gm-kahoot .kh-logo{font-weight:900;font-size:78px;letter-spacing:-.03em;text-shadow:0 6px 0 rgba(0,0,0,.3);animation:kh-in .5s}
.gm-kahoot .kh-sub{font-size:22px;font-weight:800;opacity:.9}
.gm-kahoot .kh-bd{flex:1;display:flex;flex-direction:column;justify-content:center;gap:9px}
.gm-kahoot .kh-bd h2{margin:0 0 4px;text-align:center;font-size:32px;font-weight:900;text-shadow:0 3px 0 rgba(0,0,0,.25)}
.gm-kahoot .kh-end{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:6px}
.gm-kahoot .kh-end .pg-btn{width:auto;min-width:150px;margin:0}
.gm-kahoot .pg-in.port .kh{padding:50px 12px 12px}
.gm-kahoot .pg-in.port .kh-q{font-size:21px;min-height:96px;padding:10px 12px}
.gm-kahoot .pg-in.port .kh-q.s{font-size:18px}.gm-kahoot .pg-in.port .kh-q.xs{font-size:15px}
.gm-kahoot .pg-in.port .kh-q.big{font-size:28px}
.gm-kahoot .pg-in.port .kh-t{font-size:19px;padding:8px 10px;gap:8px}
.gm-kahoot .pg-in.port .kh-t svg{width:32px;height:32px}
.gm-kahoot .pg-in.port .kh-t.s{font-size:15px}.gm-kahoot .pg-in.port .kh-t.xs{font-size:12px}
.gm-kahoot .pg-in.port .kh-tiles{gap:8px}
.gm-kahoot .pg-in.port .kh-logo{font-size:56px}
.gm-kahoot .kh-cats{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:4px 0 8px}
.gm-kahoot .kh-cats button{padding:5px 10px;border-radius:999px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#fff;font-weight:800;font-size:12.5px;font-family:inherit;cursor:pointer}
.gm-kahoot .kh-cats button.on{background:#ffd24a;color:#22243f;border-color:#ffd24a}
.gm-kahoot .kh-ta{width:100%;height:230px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(0,0,0,.3);color:#fff;font:600 14px/1.4 "Courier New",monospace;padding:10px;resize:vertical;outline:0}
.gm-kahoot .kh-err{font-size:12.5px;color:#ff9d92;text-align:left;max-height:70px;overflow:auto}
.gm-kahoot .kh-ok{font-size:13px;color:#8fe39a;text-align:left}
@keyframes kh-pulse{from{transform:scale(1)}to{transform:scale(1.12)}}
@keyframes kh-in{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes kh-dot{0%,100%{transform:translateY(0);opacity:.5}50%{transform:translateY(-8px);opacity:1}}
`);
}

const khFmt = n => n.toLocaleString('en');
const khSize = (s, a, b) => s.length > b ? ' xs' : s.length > a ? ' s' : '';

const KH_D = {
  id: 'kahoot', title: 'Kahoot', sizes: [2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16], defaultSize: 8, min: 2, max: 16, bots: true, botCap: 16,
  defaults: { n: 10, t: 20, lv: 'mix', cats: [], bots: 4, useCustom: false },
  howto: khHow,
  finished: st => st.ph === 'podium',
  resumeText: st => `Saved game: question ${Math.max(1, st.qi + 1)} of ${st.Q.length}.`,
  soloSeats(K) { const n = clamp(+K.opt.bots || 4, 1, 15); const nm = botNames(n, [myName()]); return [{ name: myName(), bot: false, pid: null }].concat(nm.map(x => ({ name: x, bot: true, pid: null }))); },
  make(K, seats, opt, st) {
    const o = Object.assign({}, opt);
    if (!st && K.opt.useCustom) { const c = khParse(localStorage.getItem('gameplay:kahoot:cq') || ''); if (c.qs.length) o.cq = c.qs; }
    return khEngine(seats, o, st);
  },
  menu(K) {
    const o = K.opt, s = K.stat();
    let cq = { qs: [] };
    try { cq = khParse(localStorage.getItem('gameplay:kahoot:cq') || ''); } catch (e) {}
    const cats = KH_CATS.map(c => `<button data-p="cat:${esc(c)}" class="${o.cats.includes(c) ? 'on' : ''}">${esc(c)}</button>`).join('');
    const nq = KH_CATS.reduce((a, c) => a + KQ[c].length, 0);
    K.pane('menu', `<div class="pg-box" style="max-width:560px"><p class="pg-kick">Party quiz · 1 to 16 players</p><h3>Kahoot</h3>
<div class="pg-opt"><span>Questions</span>${K.seg('qs', [[0, 'Built-in (' + nq + ')'], [1, 'My quiz' + (cq.qs.length ? ' (' + cq.qs.length + ')' : '')]], o.useCustom ? 1 : 0)}</div>
${o.useCustom && cq.qs.length ? '' : `<div class="kh-cats">${cats}</div><p style="font-size:12px;margin:0 0 6px">${o.cats.length ? o.cats.length + ' categories selected' : 'All categories'}</p>`}
${K.optRow('Number', 'n', o.useCustom && cq.qs.length ? [[5, '5'], [10, '10'], [20, '20'], [60, 'All']] : [[5, '5'], [10, '10'], [15, '15'], [20, '20']], o.n)}
${K.optRow('Seconds per question', 't', [[10, '10'], [20, '20'], [30, '30'], [45, '45']], o.t)}
${K.optRow('Bots (solo)', 'bots', [[2, '2'], [4, '4'], [6, '6'], [9, '9']], o.bots)}
${K.optRow('Bot skill', 'lv', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard'], ['hardest', 'Hardest'], ['mix', 'Mixed']], o.lv)}
${K.btn('solo', 'green', 'Play vs bots')}${K.btn('online', 'blue', 'Host a game', 'Online 2 to 16 players, bots can fill empty seats')}<div class="pg-row">${K.btn('custom', 'purple sm', 'Write a custom quiz')}${K.btn('how', 'gray sm', 'How to play')}</div>${s.best ? `<p>Best score: ${khFmt(s.best)} · Games won: ${s.wins || 0}</p>` : ''}</div>`, a => {
      if (a === 'solo') K.startSolo(); else if (a === 'online') K.startOnline();
      else if (a === 'how') K.showHow(() => KH_D.menu(K));
      else if (a === 'custom') KH_D.editor(K);
      else if (a.startsWith('cat:')) { const c = a.slice(4), i = o.cats.indexOf(c); if (i >= 0) o.cats.splice(i, 1); else o.cats.push(c); K.setOpt('cats', o.cats); KH_D.menu(K); }
      else if (a.startsWith('set:qs:')) { K.setOpt('useCustom', a.endsWith(':1')); if (a.endsWith(':1') && !cq.qs.length) KH_D.editor(K); else KH_D.menu(K); }
    }, true);
  },
  editor(K) {
    const raw = localStorage.getItem('gameplay:kahoot:cq') || '';
    const sample = 'What is the capital of France?\n*Paris\nLyon\nNice\nMarseille\n\nWater boils at 100 degrees Celsius.\n*True\nFalse';
    K.pane('editor', `<div class="pg-box" style="max-width:600px"><p class="pg-kick">Custom quiz</p><h3>Write your questions</h3><p style="font-size:13px;margin:0 0 6px;text-align:left">One block per question, blocks separated by an empty line. First line is the question, then 2 to 4 answers; put <b>*</b> before the correct one.</p><textarea class="kh-ta" data-pi="ta" spellcheck="false" placeholder="${esc(sample)}">${esc(raw)}</textarea><div class="kh-ok" data-st></div><div class="kh-err" data-er></div><div class="pg-row">${K.btn('save', 'green sm', 'Save and use')}${K.btn('sample', 'gray sm', 'Insert example')}${K.btn('clear', 'red sm', 'Clear')}${K.btn('back', 'gray sm', 'Back')}</div></div>`, (a, el) => {
      const ta = K.root.querySelector('.kh-ta'), stEl = K.root.querySelector('[data-st]'), er = K.root.querySelector('[data-er]');
      const upd = () => { const r = khParse(ta.value); stEl.textContent = r.qs.length ? r.qs.length + ' valid question' + (r.qs.length > 1 ? 's' : '') : ''; er.innerHTML = r.errs.map(esc).join('<br>'); return r; };
      if (a === 'input:ta') upd();
      else if (a === 'sample') { ta.value = (ta.value ? ta.value.trim() + '\n\n' : '') + sample; upd(); }
      else if (a === 'clear') { ta.value = ''; localStorage.removeItem('gameplay:kahoot:cq'); K.setOpt('useCustom', false); upd(); }
      else if (a === 'save') { const r = upd(); if (!r.qs.length) return; localStorage.setItem('gameplay:kahoot:cq', ta.value); K.setOpt('useCustom', true); KH_D.menu(K); }
      else if (a === 'back') KH_D.menu(K);
    }, true);
    setTimeout(() => { const ta = K.root.querySelector('.kh-ta'); if (ta) ta.dispatchEvent(new Event('input', { bubbles: true })); }, 0);
  },
  reset(K) { K.kh = null; },
  build(K) {
    K.kh = { scene: '', el: null, last: 0, tickSec: -1, rp: -1, music: false };
    K.G.innerHTML = '<div class="kh"></div>';
    K.kh.el = K.G.firstChild;
  },
  tileHtml(v, i, cls, extra) {
    const t = v.tf ? [1, 0][i] : i, T = KH_TILE[t], txt = v.a[i];
    return `<button class="kh-t${khSize(txt, 22, 42)}${cls || ''}" data-a="ans" data-i="${i}" style="--c:${T.c};--d:${T.d}">${khShape(t)}<span>${esc(txt)}</span>${extra || ''}</button>`;
  },
  draw(K, v, re) {
    const h = K.kh; if (!h) return;
    const sc = v.ph + ':' + v.qi;
    const fresh = sc !== h.scene || re;
    if (fresh) {
      h.scene = sc; h.sel = -1; h.tickSec = -1;
      h.el.innerHTML = KH_D.scene(K, v);
      KH_D.onScene(K, v);
    }
    KH_D.update(K, v);
  },
  head(K, v) {
    const lb = { intro: 'Start', read: 'Skip', ask: 'End now', rev: 'Next', board: 'Next' }[v.ph];
    return `<div class="kh-head"><span class="kh-chip">${Math.max(1, v.qi + 1)} / ${v.n}</span>${v.my ? `<span class="kh-chip">${khFmt(v.my.pts)} pts</span>` : ''}${lb && K.isBoss() ? `<button class="kh-skip" data-a="skip">${lb}</button>` : ''}</div>`;
  },
  qcard(v, cls) { const q = v.q || ''; return `<div class="kh-q${cls || ''}${khSize(q, 70, 120)}">${esc(q)}</div>`; },
  scene(K, v) {
    const ph = v.ph;
    if (ph === 'intro') return `${KH_D.head(K, v)}<div class="kh-wait"><div class="kh-logo">Kahoot!</div><div class="kh-sub">${v.n} questions · get ready</div><div class="dots"><i></i><i></i><i></i></div></div>`;
    if (ph === 'read') return `${KH_D.head(K, v)}<div class="kh-sub" style="text-align:center;font-weight:900">Question ${v.qi + 1}</div>${KH_D.qcard(v, ' big')}<div class="kh-mid"><div class="kh-pill" style="margin:auto;background:rgba(0,0,0,.2)">Get ready…</div></div>`;
    if (ph === 'ask') {
      return `${KH_D.head(K, v)}${KH_D.qcard(v)}<div class="kh-mid"><div class="kh-timer"><svg viewBox="0 0 68 68"><circle cx="34" cy="34" r="30" pathLength="100" stroke-dasharray="100 100"/></svg><span data-t></span></div><div class="kh-pill"><b data-ac>0</b>answers</div></div><div class="kh-tiles">${v.a.map((_, i) => KH_D.tileHtml(v, i, '')).join('')}</div>`;
    }
    if (ph === 'rev') {
      const r = v.res, tiles = v.a.map((_, i) => KH_D.tileHtml(v, i, (i === v.c ? '' : ' dim') + (i === r.ans ? ' pick' : '') + ' lock', `<span class="ct">${v.cnt[i]}</span><span class="bar" data-bar="${i}"></span>${i === v.c ? `<span class="mk"><svg viewBox="0 0 24 24" fill="none" stroke="#26890c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5 10 18 20 6"/></svg></span>` : ''}`)).join('');
      let ban;
      if (r.ok === true) ban = `<div class="kh-banner ok">Correct! +${khFmt(r.gain)}<small>${r.str > 1 ? 'Answer streak ' + r.str + (r.bn ? ' · +' + r.bn + ' bonus' : '') : 'Nice one'}</small></div>`;
      else if (r.ok === false) ban = `<div class="kh-banner no">Incorrect<small>Better luck next time</small></div>`;
      else ban = `<div class="kh-banner na">Time's up<small>You did not answer</small></div>`;
      return `${KH_D.head(K, v)}${KH_D.qcard(v, ' s')}${ban}<div class="kh-tiles">${tiles}</div>`;
    }
    if (ph === 'board') {
      const mx = Math.max(1, ...v.board.map(b => b.pts));
      const rows = v.board.map((b, i) => {
        const mv = b.pts && b.pr > b.r ? '<span class="ar" style="color:#26890c">▲</span>' : b.pts && b.pr < b.r ? '<span class="ar" style="color:#c62a3f">▼</span>' : '<span class="ar"></span>';
        return `<div class="pg-lrow${b.i === v.me ? ' me' : ''}" style="animation-delay:${i * .12}s"><span class="fill" data-w="${Math.max(6, Math.round(b.pts / mx * 100))}"></span><span class="rk">${b.r + 1}</span>${avatar(b.n, b.c, b.bot, 30)}<span class="nm">${esc(b.n)}</span>${b.str > 1 ? `<span class="stk">🔥${b.str}</span>` : ''}<span class="gn${b.gain ? '' : ' z'}">${b.gain ? '+' + khFmt(b.gain) : '+0'}</span>${mv}<span class="pt">${khFmt(b.pts)}</span></div>`;
      }).join('');
      return `${KH_D.head(K, v)}<div class="kh-bd"><h2>Scoreboard</h2>${rows}${v.behind > 0 ? `<div class="kh-sub" style="text-align:center;font-size:17px">${khFmt(v.behind)} points behind the player ahead of you</div>` : ''}</div>`;
    }
    if (ph === 'podium') return `${KH_D.head(K, v)}<div class="kh-sub" style="text-align:center;font-weight:900;font-size:30px;margin-top:2px">Podium</div>${pgPodium(v.pod, K.port)}`;
    return '';
  },
  onScene(K, v) {
    const h = K.kh, el = h.el, snd = K.snd;
    if (v.ph === 'intro') { snd.jingle(); }
    if (v.ph === 'read') { snd.stop(); snd.whoosh(); h.music = false; }
    if (v.ph === 'ask') { h.music = true; snd.music(118); }
    if (v.ph === 'rev') {
      snd.stop();
      if (v.res.ok === true) snd.good(); else if (v.res.ok === false) snd.bad(); else snd.shake();
      const tot = Math.max(1, v.cnt.reduce((a, b) => a + b, 0));
      requestAnimationFrame(() => el.querySelectorAll('[data-bar]').forEach(b => { b.style.width = (v.cnt[+b.dataset.bar] / tot * 100) + '%'; }));
    }
    if (v.ph === 'board') {
      snd.drum();
      requestAnimationFrame(() => el.querySelectorAll('.fill').forEach(f => { f.style.width = f.dataset.w + '%'; }));
    }
    if (v.ph === 'podium') {
      snd.stop(); snd.win(); setTimeout(() => snd.cheer(), 600);
      pgPodiumFx(K, el);
    }
  },
  update(K, v) {
    const h = K.kh, el = h.el;
    if (v.ph === 'ask') {
      const ac = el.querySelector('[data-ac]'); if (ac) ac.textContent = v.answered + '/' + v.np;
      const tiles = el.querySelectorAll('.kh-t');
      if (v.ans >= 0 && h.sel !== v.ans) {
        h.sel = v.ans;
        tiles.forEach((t, i) => { t.classList.add('lock'); t.classList.toggle('pick', i === v.ans); t.classList.toggle('dim', i !== v.ans); });
        const m = el.querySelector('.kh-mid .kh-pill');
        if (m) m.innerHTML = '<b>✓</b>sent';
      }
    }
    if (v.over && !h.endShown) { h.endShown = true; setTimeout(() => KH_D.over(K), 4200); }
    if (!v.over) h.endShown = false;
  },
  frame(K) {
    const h = K.kh, v = K.view; if (!h || !v || v.ph !== 'ask') return;
    const left = K.left(), f = clamp(left / v.tot, 0, 1), s = Math.ceil(left / 1000);
    const t = h.el.querySelector('[data-t]');
    if (t && h.tickSec !== s) {
      h.tickSec = s; t.textContent = s;
      const tm = h.el.querySelector('.kh-timer'); if (tm) tm.classList.toggle('low', s <= 5);
      if (s <= 5 && s > 0) K.snd.tick(900 + (5 - s) * 100);
    }
    const c = h.el.querySelector('.kh-timer circle');
    if (c) { c.setAttribute('stroke-dasharray', (f * 100) + ' 100'); c.setAttribute('stroke', f < .25 ? '#ff5b4b' : '#ffd24a'); }
    if (h.music) K.snd.music(f < .3 ? 156 : f < .6 ? 134 : 118);
  },
  click(K, el) {
    const a = el.dataset.a;
    if (a === 'ans') {
      const v = K.view; if (!v || v.ph !== 'ask' || v.ans >= 0) return;
      const i = +el.dataset.i;
      const ms = Math.round(v.t - K.left());
      el.classList.add('pick');
      K.act({ k: 'ans', i, ms });
      if (K.role === 'guest') { K.kh.sel = i; K.view.ans = i; KH_D.update(K, K.view); K.snd.pop(); } else K.snd.pop();
    } else if (a === 'skip') K.act({ k: 'skip' });
  },
  key(K, e) {
    const v = K.view; if (!v || v.ph !== 'ask' || v.ans >= 0) return;
    const i = '1234'.indexOf(e.key);
    if (i >= 0 && i < v.a.length) { const t = K.kh.el.querySelectorAll('.kh-t')[i]; if (t) t.click(); }
  },
  over(K) {
    const v = K.view; if (!v || !v.over) return;
    const me = v.pod.find(x => x.i === v.me), boss = K.isBoss();
    K.pane('over', `<div class="pg-box"><p class="pg-kick">Final results</p><h3>${me.r === 0 ? 'You won!' : 'You finished #' + (me.r + 1)}</h3><p>${khFmt(me.pts)} points · ${me.cor} of ${v.n} correct · best streak ${me.bst}</p>${pgRows(v.pod, v.me, khFmt)}${boss ? K.btn('again', 'green', K.mode === 'online' ? 'Play again' : 'Play again') : '<p>Waiting for the host…</p>'}${K.mode === 'online' && boss ? K.btn('lobby', 'blue', 'Back to lobby') : ''}${K.btn('quit', 'red', K.mode === 'online' ? 'Leave' : 'Menu')}</div>`, a => {
      if (a === 'again') { K.hidePane(); K.cmd('again'); } else if (a === 'lobby') K.cmd('lobby'); else if (a === 'quit') K.leave();
    });
  },
  onOver(K, v) {
    const me = v.pod.find(x => x.i === v.me);
    K.bestStat('best', me.pts);
    if (me.r === 0) K.addStat('wins', 1);
    K.api.score(me.pts); K.api.submit(me.pts);
  }
};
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
const qpFmt = n => n.toLocaleString('en');

const IC = b => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ICON_KH = IC('<path d="M16 8l9 15H7z" fill="currentColor" opacity=".35"/><path d="M47 8l9 9-9 9-9-9z" fill="currentColor" opacity=".35"/><circle cx="16" cy="45" r="9" fill="currentColor" opacity=".35"/><rect x="38" y="36" width="18" height="18" rx="2" fill="currentColor" opacity=".35"/><path d="M16 8l9 15H7zM47 8l9 9-9 9-9-9z"/><circle cx="16" cy="45" r="9"/><rect x="38" y="36" width="18" height="18" rx="2"/>');
const fmtPts = v => qpFmt(v) + ' pts';
Ameplay.register({
  id: 'kahoot', title: 'Kahoot', category: 'Quiz', tint: '#7a43c4',
  blurb: 'A fast party quiz: read the question, tap the coloured shape, race the clock and keep your streak. Over 390 questions, or write your own quiz.',
  help: 'Tap a coloured answer or press <kbd>1</kbd> to <kbd>4</kbd> · faster answers score more · streaks add bonus points · the host can write a custom quiz in the menu · solo vs bots or online 2 to 16',
  width: 960, format: fmtPts, icon: ICON_KH, css: khCss(),
  _t: { khEngine, khParse, khQuestions, KQ, KH_D },
  mount: (root, api) => party(root, api, KH_D)
});

const covText = (x, y, s, t, f) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="${s}" fill="${f}">${t}</text>`;
Ameplay.covers['kahoot'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="khc-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a2fc2"/><stop offset="1" stop-color="#2f0f68"/></linearGradient></defs><rect width="400" height="300" fill="url(#khc-bg)"/><rect x="40" y="26" width="320" height="76" rx="14" fill="#fff"/>${covText(200, 76, 30, 'Which one is right?', '#2b1a4f')}${KH_TILE.map((t, i) => { const x = 40 + (i % 2) * 164, y = 122 + (i >> 1) * 82; return `<rect x="${x}" y="${y}" width="156" height="70" rx="10" fill="${t.d}"/><rect x="${x}" y="${y}" width="156" height="64" rx="10" fill="${t.c}"/><g transform="translate(${x + 14} ${y + 12}) scale(1.7)" fill="#fff">${t.s}</g>${i === 1 ? `<path d="M${x + 112} ${y + 32}l12 12 22-26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : ''}`; }).join('')}<circle cx="352" cy="40" r="26" fill="#ffd24a"/>${covText(352, 50, 30, '12', '#5a3a00')}</svg>`;

})();
