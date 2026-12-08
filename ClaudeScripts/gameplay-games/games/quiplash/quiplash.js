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

const pgEsc = e => { if (e.key === 'Escape' && !e.repeat) { e.target.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); } };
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

const QP_PROMPTS = `The worst thing to hear from your dentist while they hold a drill
A terrible name for a pet goldfish
What the pigeon outside your window is really thinking
The least helpful thing a GPS could say
A bad slogan for a funeral home
The secret ingredient in Grandma's famous soup
Something you should never put in a microwave
A terrible thing to yell at a wedding
What your phone does when you are not looking
The worst name for a boat
An awkward thing to say to your boss at the urinal
Something a ghost would complain about
A bad title for a children's book
The real reason the chicken crossed the road
What the Mona Lisa is smiling about
A rejected flavour of ice cream
The worst thing to find in your sandwich
Something no one wants to hear from a pilot mid-flight
A terrible superpower
The worst thing to say on a first date
A bad name for a perfume
What your cat does while you are at work
The worst place to hide during hide and seek
A rejected Olympic sport
A terrible thing to put on your CV
The weirdest thing a person could collect
What the Loch Ness Monster does on weekends
A poor choice for a tattoo
The worst advice your uncle ever gave you
Something you would not want to hear a surgeon say
A terrible name for a heavy metal band
A bad reason to be late for work
The worst thing to name your baby
What aliens think when they see our fashion
Something that sounds fake but is totally true
A terrible theme for a birthday party
The worst thing to bring to a potluck
What a vending machine would say if it could talk
A terrible way to propose
The worst hat in history
A rejected tagline for a car company
An unexpected thing to find in a treasure chest
What you whisper to your plants when no one is around
A bad name for a restaurant
The worst excuse for not doing your homework
Something grandparents should not know how to do
The last thing you want to hear on a rollercoaster
A bad time to start laughing
Something that is secretly very hard to do
The worst job for a very tall person
A terrible name for a superhero
What your fridge thinks about at 3 a.m.
A rejected Disney sidekick
A terrible gift for a newborn
The worst thing a lifeguard could say
A bad place to keep your passport
Something a dragon would be embarrassed about
What the moon thinks of humans
The worst thing to learn on your wedding day
A terrible name for a cooking show
A rule that should exist in every school
Something that should come with a warning label
The worst thing to say to a police officer
A bad lullaby lyric
What the squirrel stole and why
Something you should do before you are 30 but probably will not
A really bad way to wake someone up
The worst thing to be chased by
A terrible idea for a theme park ride
What is under your bed, really
The least romantic thing to say on Valentine's Day
A terrible name for a bakery
The worst thing to do in a library
What your dog would say if it could talk for one minute
A terrible name for a new colour
Something you would be shocked to find in a hotel room
A bad slogan for a mattress shop
The most useless app you can imagine
A terrible thing to say as a magician's assistant
The worst thing to hear when you wake up from surgery
What the Wi-Fi password should really be
A superpower that sounds great but is actually awful
The worst thing for a mime to say
A bad name for a luxury yacht
Something you should never trust a toddler with
The worst thing a robot could say about humans
A terrible fortune cookie message
An animal that deserves its own reality show
A rejected pizza topping
The worst ringtone for a funeral
What a seagull says when it steals your chips
A bad name for a baby dragon
A bad first sentence for a novel
What your teacher does on weekends
A rejected name for a roller coaster
The worst possible thing to hear from the other side of a bathroom stall
What your socks talk about in the washing machine
Something that is not a good reason to call an ambulance
A terrible name for a candle
The worst way to start a speech
What the invisible man complains about
Something you can only do once
A bad tip for first-time campers
The worst thing to see on a bus at 7 a.m.
A rejected Hogwarts class
The most suspicious thing to say at an airport
A bad reason to ask for a pay rise
What a penguin would say if it ran for president
A terrible nickname for a grandparent
The worst thing to wear to a job interview
An unusual thing to hear from a barber
The least popular holiday of the year
The worst thing to discover in your attic
A bad name for a pirate ship
Something you should never say to a hungry bear
The worst possible name for a new phone
A question you should never ask a mermaid
What your reflection does when you leave the room
A terrible mascot for a bank
What a haunted house really needs
A bad sign to hang in a hospital
The worst thing to hear from a taxi driver
A rejected board game
What the last piece of pizza is thinking
The worst way to end a phone call with your mother
Something you can find in every grandma's handbag
A terrible reason to cancel a wedding
The worst reality show you can imagine
A terrible idea for a school mascot
Something a wizard should never forget
An unexpected side effect of a miracle diet
What the sun says when it sets
A bad place to propose
Something that is perfectly normal in your family but weird to everyone else
A good name for a dog that is also a terrible name for a cat
What a cow thinks about tractors
A terrible thing to say during a moment of silence
Something you should never Google at work
A rejected ride at the county fair
What your toaster does when it is angry
A bad motto for a school
The worst thing to hear in a dark forest
A weird thing to do on a first date
The most embarrassing thing to say into a microphone that is still on
A terrible new law that should be passed
Something an astronaut would never admit
The worst thing to find in a bowl of soup
A bad name for a lifeguard
A rejected cereal mascot
Something people do that makes no sense
What you would name your cruise ship
The worst piece of furniture to own
A bad word for a bad day
A terrible thing to hide in a birthday cake
What a toddler says to a stranger at the supermarket
A terrible idea for a gift from a boss
The worst way to be introduced at a party
What your mother's voicemail would say if it were honest
A bad thing to learn about your neighbour
A bad name for a pet rock
What a traffic cone dreams about
Something that makes a terrible pillow
The worst thing about being a superhero
An odd use for a garden gnome
A bad thing to say when meeting your partner's parents
Something strange to say at a funeral
The worst thing to do at a silent disco
A rejected title for a famous movie
What the mailman fears most
The worst advice for a first-time parent
A good thing to bring to a desert island, other than food
A terrible job for a clown
Something you would hate to see written on a cake
What a unicorn does on its day off
The worst thing a tour guide could say
A poor name for a skatepark
Something that should not be bigger than a human
The worst thing to hear at a magic show
A terrible name for a daycare
Something you should not feed a goat
The worst voicemail to leave
What happens in Vegas should have stayed in
A bad way to say thank you
A rejected name for a type of bread
The worst place to wake up
A terrible subject for a school project
Something a snowman would regret
A bad idea for an extreme sport
The worst thing to get stuck in an elevator with
A good name for a mop, a bad name for a baby
The worst way to cheer up a friend
A terrible place to build a sandcastle
What you hear when you put your ear to a haunted seashell
A rejected pop song title
Something a wizard keeps in the fridge
What would be the worst thing to sneeze out
A terrible catchphrase for a game show host
The world's most unnecessary invention
A bad name for a gym
A weird thing to say to a barista
Something you do when no one is watching but should not
A rejected Pixar movie
What a caveman would say about your phone
A bad reason to fire someone
A terrible name for a brand of toothpaste
Something it is okay to eat with your hands but should not be
What the stars are doing when we look away
The worst thing to see through a keyhole
A terrible way to say hello
What the hamster is plotting
Something you can do with a spoon that is not eating
A bad tip for a job interview
The worst thing to say to a stranger's baby
A rejected sport for the Winter Games
A disappointing secret ingredient
What the world's laziest superhero would do
A terrible fact to learn about your pet
The worst name for a medical clinic
Something that is hard to explain to an alien
A bad word to have on your licence plate
A rejected tourist slogan for your town
Something you would hate to lose in a river
A bad name for a hairdresser
What the ocean is whispering to the shore
A strange thing to hear on a baby monitor
The best name for a horse that never wins
A good excuse for being three hours late
Something that is quietly ruining your life
A terrible thing to use as a bookmark
What a scarecrow says to a crow
A bad idea for the last day on Earth
A terrible Halloween costume
What the cheapest restaurant in town is famous for
Something you would find in a pirate's pocket
A rejected video game character
The worst reason to get a puppy
A really bad time for the power to go out
What Santa does the rest of the year
What your future self would say to you
Something no one has ever said out loud
What the snowman mutters when the sun comes out
A terrible nickname for the Prime Minister
A bad title for an autobiography
A new rule for the Olympics
A terrible name for a nightclub
The worst thing to say at a job interview when asked about your weaknesses
An odd request for a hotel concierge
What is the hardest thing about being a dragon?
The worst thing to be allergic to
An embarrassing thing to find in your search history
Something that is totally fine when it is a cat but weird when it is a person
A terrible time to propose to someone
The worst thing a knight could say
The worst app notification
A terrible thing to inherit from your grandparents
A strange hobby for a mummy
The real name of the Easter Bunny
The worst thing to find in a hotel pool
A terrible thing to have at the bottom of your school bag
Something you would never expect from a fortune teller
The worst thing to hear from your hairdresser
A rejected name for a new continent
Something your future robot butler will say
What lives in the back of your wardrobe
A bad thing to say when you are caught sleeping at work
The first thing aliens would steal from Earth
The worst thing to say in an elevator
A rejected prize at a school science fair
Something an ice cream truck should never play
A terrible new use for a trampoline
What the scariest word in the dictionary is
An unlikely job for a dinosaur
The worst way to clean your house
Something a pirate would say at a dentist
What the inside of a teenager's room smells like
A bad name for a tiny dog
A weird thing to ask a genie
The worst thing about being a ghost
What the dishwasher said to the sink
A terrible theme song for a cooking show
A new feature that should never be added to a car
Something a fish would say about humans
What goes through a goat's mind
A bad slogan for a dating app
Something unexpectedly popular in a country far away
A terrible name for an energy drink
Something people lie about on social media
A bad reason to use a time machine
What a snail yells when it is going really fast
Something that does not belong in a school lunch box
The worst place to find a spider
The strangest thing in your grandmother's house
Bad news to get from a fortune teller
A terrible career for a cat
What your hamster does at night
A bad name for a perfume for men
The worst thing a stranger could ask to borrow
What the Queen would put on a pizza
An embarrassing ringtone to have in a meeting
The worst word for a baby's first word
A strange rule at your family dinners
The worst thing to say to an astronaut
An unusual excuse for a day off work
A dangerous thing to do with a banana
A terrible thing to put on a pizza
Something no one ever says about the weather
A bad slogan for a bicycle
What you would see in a very boring museum
A bad name for a new planet
Something you should not do while driving a bus
What a bored lifeguard thinks about
What a very honest weather forecaster would say
A new emergency number that should exist
A bad name for a theme restaurant
Something the Tooth Fairy does with the teeth
Terrible advice to give to a graduating class
A rejected feature for a smartphone
A bad thing to forget at the airport
A bad time to hiccup`;

const QP_LASH = `The best thing about being a pirate is
Worst name for a restaurant on the Moon:
My secret talent is
The thing that always ruins a family reunion:
The worst thing a genie could grant you:
Next summer's blockbuster is called
The worst possible gift for your boss:
What I would tell my younger self:
A terrible slogan for a new country:
In the future, children will learn about our time and say
The least convincing thing to say to a judge:
The secret ingredient in a perfect day is
My dream job would be
What makes a perfect superhero
The world would be better if
A terrible name for a new planet
Nothing ruins a party like
This is how I would spend a million pounds
The worst thing to say to a stranger on a train
You know you are old when
The strangest thing in my bag right now is
How I would make a villain's day worse
A terrible superhero team name
The best excuse for being late
A new holiday called
Surprise! Inside the box was
The worst thing about the future
What a grumpy robot would put on its CV
Why the dinosaurs really disappeared
What happens when you finally meet your hero
A terrible first line for a wedding speech
The reason I got arrested was
Next year's most popular baby name is
Something that should be illegal but is not
What I found in the back of the fridge
The headline of tomorrow's newspaper
My last words will be
How aliens summarise humanity in one sentence
A terrible bumper sticker
The worst thing to say right before a road trip
The secret to a long life
When I was your age, we used to
The worst thing to hear on your first day at work
My biggest regret in life is
A truly awful superpower
The best thing about waking up at 4 a.m. is
Welcome to my TED talk. Today I will explain
If animals could vote, they would elect`;

const QP_ADJ = `moist,haunted,suspicious,legally distinct,gluten-free,slightly damp,overconfident,emotionally unavailable,deeply average,medieval,sparkly,screaming,tiny,enormous,cursed,reheated,sentient,unlicensed,organic,mildly toxic,vintage,disappointing,lukewarm,anxious,unsupervised,secretly French,shiny,sticky,surprisingly fast,extra crunchy,suspiciously cheap,shy,hairy,over-caffeinated,inflatable,municipal,passive-aggressive,glittery,bootleg,sleepy`.split(',');
const QP_NOUN = `goblin,spreadsheet,uncle,trombone,pigeon,mayonnaise,toaster,accountant,wizard,potato,raccoon,sock,bagpipe,cousin,llama,sandwich,duck,trampoline,mannequin,hamster,landlord,pancake,sausage,cactus,ferret,lawnmower,moustache,casserole,ghost,grandma,traffic cone,banana,sofa,nephew,walrus,disco ball,cheese wheel,umbrella,magician,squirrel`.split(',');
const QP_BOT = `My ex's new haircut
A raccoon in a trench coat
Whatever Dave is having
Soup, but with extra feelings
Nothing, and that's the problem
Three goats in a trench coat
A very long hug from a stranger
Gluten
Sir Reginald the Moist
The sound of a trombone falling down stairs
Mum's disappointed face
Expired yoghurt with confidence
A 14-year-old with a dream
That one guy from accounting
Absolutely nothing, sir
A haunted printer
Stuffing in a hat
Legally, I can't say
Tuesday
A stern talking-to from a goose
Free samples
Three raccoons and a lawyer
Grandpa's other family
Karen's manager
The great sandwich betrayal of 1997
Bees. Just bees.
My emotional support potato
Dad's jokes, but louder
An overpriced candle
Two penguins in a lift
Sheer vibes
Brian
A thousand tiny angry elves
Mild panic
A fish with legs
Shrek's cousin
A pillow fort with a mortgage
Wi-Fi that works
Chaos, with a side of fries
A very small horse
Sweaty cheese
The fridge light going out
A man named Gerald
Whoever invented the stairs
A gently used wizard hat
Pasta that has seen things
The existential dread of a toaster
Somebody's lost sock
Nine hours of silence
My inner child, screaming
Four ducks in a coat
Dinner at 3 p.m.
Beige
A snail with a briefcase
A hug from a bear, briefly
An unpaid internship
A leaky boat full of cheese
Regret, mostly
The mayor's secret tattoo
Disappointed pigeons
Seven angry mimes
A trampoline at a funeral
The last slice, stolen
Midnight snacks and bad decisions
A wet sock
Aunt Linda's famous lasagne
Seriously, who knows
An onion crying in a cupboard
A sleepy giraffe
Moist bread
My landlord's cat
A slightly haunted hat
Kevin, again
Too many forks
A butler named Steve
The fear of cheese
Free hugs, with conditions
A dentist's grudge
An underground pizza cult
Hot dog water
A beautiful disaster
Whatever you do, don't look
Napping, professionally
A singing fridge
Giraffe on a skateboard
Exactly 14 squirrels
Everything but the kitchen sink
Quantum cheese
My mum's WhatsApp group
A gift card to nowhere
Dad's old sandals
A mystery stain
Two toddlers in a trench coat
A cheese-based emergency
The wrong kind of hat
Unlimited breadsticks
Uncle Bob's special punch
A dancing potato
One angry swan
Two hot dogs and a dream`.split('\n');

const QP_PL = QP_PROMPTS.split('\n').map(s => s.trim()).filter(Boolean);
const QP_LL = QP_LASH.split('\n').map(s => s.trim()).filter(Boolean);
const QP_AA = [].concat(QP_ADJ).join(',').split(',').map(s => s.trim()).filter(Boolean);
const QP_NN = [].concat(QP_NOUN).join(',').split(',').map(s => s.trim()).filter(Boolean);
const QP_BB = [].concat(QP_BOT).join('\n').split('\n').map(s => s.trim()).filter(Boolean);
const qpCap = s => s.charAt(0).toUpperCase() + s.slice(1);
const qpBotAns = () => {
  const r = Math.random(), a = pick(QP_AA), n = pick(QP_NN);
  if (r < .5) return pick(QP_BB);
  if (r < .75) return `${/^[aeiou]/.test(a) ? 'An' : 'A'} ${a} ${n}`;
  if (r < .88) return `${qpCap(n)}s, but ${a}`;
  return `My ${a} ${n}`;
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
const qpClean = s => tame(String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90));
const qpFmt = n => n.toLocaleString('en');

function qpEngine(seats, opt, loaded) {
  const o = Object.assign({ rounds: 2, wt: 75, vt: 15 }, opt || {});
  const n = seats.length;
  let st = loaded, ver = 1, plans = null;
  if (!st) {
    st = {
      g: 'qp', T: 0, o: { rounds: o.rounds, wt: o.wt, vt: o.vt }, ph: 'intro', rd: 0, dl: 3400, tot: 3400, di: -1, fin: 0,
      pl: shuf(QP_PL.map((_, i) => i)).slice(0, 40), pn: 0, duels: [], ls: null,
      P: seats.map((s, i) => ({ n: s.name, bot: !!s.bot, c: i, pts: 0, pr: 0, gain: 0, w: 0, q: 0 }))
    };
  }
  const E = { st, get ver() { return ver; }, get over() { return st.ph === 'over'; } };
  const bump = () => { ver++; };
  const per = () => n > 8 ? 1 : 2;
  const ranks = () => st.P.map((p, i) => i).sort((a, b) => st.P[b].pts - st.P[a].pts || a - b);
  const go = (ph, ms) => { st.ph = ph; st.tot = ms; st.dl = st.T + ms; st.fin = 0; plans = null; bump(); };
  const early = () => { if (!st.fin) { st.fin = 1; st.dl = Math.min(st.dl, st.T + 900); } };
  const cur = () => st.duels[st.di];
  const pend = s => { const r = []; st.duels.forEach((d, i) => { const j = d.a.indexOf(s); if (j >= 0 && d.t[j] === null) r.push(i); }); return r; };
  const mkDuels = () => {
    const order = shuf(st.P.map((_, i) => i)), pairs = [];
    if (per() === 2) for (let j = 0; j < n; j++) pairs.push([order[j], order[(j + 1) % n]]);
    else { for (let j = 0; j + 1 < n; j += 2) pairs.push([order[j], order[j + 1]]); if (n % 2) pairs.push([order[n - 1], order[0]]); }
    return shuf(pairs).map(pr => ({ p: QP_PL[st.pl[st.pn++ % st.pl.length]], a: pr, t: [null, null], v: [[], []], g: [0, 0], qp: false, auto: false }));
  };
  const startRound = () => {
    st.rd++;
    st.duels = mkDuels(); st.di = -1;
    const rk = ranks(); rk.forEach((s, r) => { st.P[s].pr = r; st.P[s].gain = 0; });
    go('write', Math.round(st.o.wt * 1000 * (per() === 1 ? .65 : 1)));
  };
  const startLash = () => {
    st.rd = st.o.rounds + 1;
    const rk = ranks(); rk.forEach((s, r) => { st.P[s].pr = r; st.P[s].gain = 0; });
    st.ls = { p: pick(QP_LL), t: Array(n).fill(null), ord: [], pk: Array(n).fill(null), sb: Array(n).fill(0), vc: Array(n).fill(0), g: Array(n).fill(0) };
    go('lw', Math.round(st.o.wt * 600));
  };
  const roundEnd = () => go('rb', 5200);
  const startVote = () => go('duel', st.o.vt * 1000);
  const autoRes = (d, j) => {
    const m = st.rd;
    d.auto = true; d.g[j] = 1000 * m;
    st.P[d.a[j]].pts += d.g[j]; st.P[d.a[j]].gain += d.g[j]; st.P[d.a[j]].w++;
    go('res', 5200);
  };
  const nextDuel = () => {
    for (st.di++; st.di < st.duels.length; st.di++) {
      const d = cur(), a = d.t[0] !== null, b = d.t[1] !== null;
      if (a && b) return startVote();
      if (a || b) return autoRes(d, a ? 0 : 1);
    }
    roundEnd();
  };
  const closeVote = () => {
    const d = cur(), nv = n - 2, m = st.rd, c = [d.v[0].length, d.v[1].length];
    d.g = c.map(x => nv ? Math.round(x / nv * 1000) * m : 0);
    d.qp = nv >= 2 && (c[0] === nv || c[1] === nv);
    if (d.qp) d.g[c[0] === nv ? 0 : 1] += 250 * m;
    d.a.forEach((s, j) => { st.P[s].pts += d.g[j]; st.P[s].gain += d.g[j]; });
    if (c[0] !== c[1]) { const w = d.a[c[0] > c[1] ? 0 : 1]; st.P[w].w++; if (d.qp) st.P[w].q++; }
    go('res', d.qp ? 7000 : 5600);
  };
  const lashVote = () => {
    const L = st.ls;
    L.ord = shuf(st.P.map((_, i) => i).filter(s => L.t[s] !== null));
    if (L.ord.length < 2) return lashRes();
    go('lv', Math.max(20000, st.o.vt * 1600));
  };
  const lashRes = () => {
    const L = st.ls;
    L.pk.forEach(pk => { if (pk) pk.forEach(k => { L.vc[L.ord[k]]++; }); });
    st.P.forEach((p, s) => { L.g[s] = L.vc[s] * 200; p.pts += L.g[s]; p.gain += L.g[s]; });
    go('lr', 11000);
  };
  const finish = () => { st.ph = 'over'; st.dl = 0; st.tot = 0; plans = null; bump(); };
  const afterRb = () => { if (st.rd < st.o.rounds) startRound(); else startLash(); };
  const afterRes = () => nextDuel();

  const lashPick = s => {
    const L = st.ls, c = L.ord.map((x, k) => k).filter(k => L.ord[k] !== s);
    return shuf(c.map(k => ({ k, w: Math.random() + (L.t[L.ord[k]].length > 8 && L.t[L.ord[k]].length < 48 ? .35 : 0) }))).sort((a, b) => b.w - a.w).slice(0, Math.min(3, c.length)).map(x => x.k);
  };
  const duelPick = d => {
    const w = d.t.map(t => Math.random() + (t.length > 8 && t.length < 48 ? .3 : 0));
    return w[0] >= w[1] ? 0 : 1;
  };

  E.step = dt => {
    if (st.ph === 'over') return;
    st.T += dt;
    const ph = st.ph, T = st.T;
    if (ph === 'intro') { if (T >= st.dl) startRound(); return; }
    if (ph === 'write') {
      if (!plans) plans = st.P.map((p, s) => p.bot ? pend(s).map(d => ({ d, at: T + rr(.12, .7) * (st.dl - T) })) : null);
      st.P.forEach((p, s) => {
        if (!p.bot || !plans[s]) return;
        plans[s].forEach(it => {
          if (it.done || T < it.at) return;
          it.done = 1;
          const dd = st.duels[it.d], j = dd.a.indexOf(s);
          if (dd.t[j] === null) { dd.t[j] = qpBotAns(); bump(); }
        });
      });
      if (st.P.every((p, s) => !pend(s).length)) early();
      if (T >= st.dl) nextDuel();
      return;
    }
    if (ph === 'duel') {
      const d = cur();
      if (!plans) plans = st.P.map((p, s) => p.bot && !d.a.includes(s) && !d.v[0].includes(s) && !d.v[1].includes(s) ? { at: T + 900 + rr(.1, .75) * Math.max(500, st.dl - T - 900), i: duelPick(d) } : null);
      st.P.forEach((p, s) => {
        const pl = plans[s];
        if (pl && !pl.done && T >= pl.at) { pl.done = 1; d.v[pl.i].push(s); bump(); }
      });
      if (st.P.every((p, s) => d.a.includes(s) || d.v[0].includes(s) || d.v[1].includes(s))) early();
      if (T >= st.dl) closeVote();
      return;
    }
    if (ph === 'res') { if (T >= st.dl) afterRes(); return; }
    if (ph === 'rb') { if (T >= st.dl) afterRb(); return; }
    if (ph === 'lw') {
      const L = st.ls;
      if (!plans) plans = st.P.map((p, s) => p.bot && L.t[s] === null ? { at: T + rr(.12, .7) * (st.dl - T) } : null);
      st.P.forEach((p, s) => { const pl = plans[s]; if (pl && !pl.done && T >= pl.at) { pl.done = 1; L.t[s] = qpBotAns(); bump(); } });
      if (st.P.every((p, s) => L.t[s] !== null)) early();
      if (T >= st.dl) lashVote();
      return;
    }
    if (ph === 'lv') {
      const L = st.ls;
      if (!plans) plans = st.P.map((p, s) => p.bot && !L.sb[s] ? { at: T + 1500 + rr(.1, .7) * Math.max(500, st.dl - T - 1500) } : null);
      st.P.forEach((p, s) => { const pl = plans[s]; if (pl && !pl.done && T >= pl.at) { pl.done = 1; L.pk[s] = lashPick(s); L.sb[s] = 1; bump(); } });
      if (st.P.every((p, s) => L.sb[s])) early();
      if (T >= st.dl) lashRes();
      return;
    }
    if (ph === 'lr') { if (T >= st.dl) finish(); }
  };

  E.act = (seat, a, boss) => {
    if (!a || !st.P[seat]) return false;
    const ph = st.ph;
    if (a.k === 'ans' && ph === 'write') {
      const d = st.duels[a.d | 0]; if (!d) return false;
      const j = d.a.indexOf(seat), t = qpClean(a.s);
      if (j < 0 || d.t[j] !== null || !t) return false;
      d.t[j] = t; bump(); return true;
    }
    if (a.k === 'lw' && ph === 'lw') {
      const t = qpClean(a.s);
      if (st.ls.t[seat] !== null || !t) return false;
      st.ls.t[seat] = t; bump(); return true;
    }
    if (a.k === 'vote' && ph === 'duel') {
      const d = cur(), i = a.i | 0;
      if (i < 0 || i > 1 || d.a.includes(seat) || d.v[0].includes(seat) || d.v[1].includes(seat)) return false;
      d.v[i].push(seat); bump(); return true;
    }
    if (a.k === 'lv' && ph === 'lv') {
      const L = st.ls;
      if (L.sb[seat]) return false;
      const pk = [...new Set((Array.isArray(a.picks) ? a.picks : []).map(x => x | 0))].filter(k => k >= 0 && k < L.ord.length && L.ord[k] !== seat).slice(0, 3);
      L.pk[seat] = pk; if (a.sub) L.sb[seat] = 1;
      bump(); return true;
    }
    if (a.k === 'skip' && boss) {
      if (ph === 'intro') startRound();
      else if (ph === 'write') { st.P.forEach((p, s) => { if (p.bot) pend(s).forEach(i => { const dd = st.duels[i], j = dd.a.indexOf(s); if (dd.t[j] === null) dd.t[j] = qpBotAns(); }); }); nextDuel(); }
      else if (ph === 'duel') { const d = cur(); st.P.forEach((p, s) => { if (p.bot && !d.a.includes(s) && !d.v[0].includes(s) && !d.v[1].includes(s)) d.v[duelPick(d)].push(s); }); closeVote(); }
      else if (ph === 'res') afterRes();
      else if (ph === 'rb') afterRb();
      else if (ph === 'lw') { st.P.forEach((p, s) => { if (p.bot && st.ls.t[s] === null) st.ls.t[s] = qpBotAns(); }); lashVote(); }
      else if (ph === 'lv') { st.P.forEach((p, s) => { if (p.bot && !st.ls.sb[s]) { st.ls.pk[s] = lashPick(s); st.ls.sb[s] = 1; } }); lashRes(); }
      else if (ph === 'lr') finish();
      else return false;
      return true;
    }
    return false;
  };

  E.setBot = s => { const p = st.P[s]; if (!p || p.bot) return; p.bot = true; plans = null; bump(); };

  const who = s => ({ s, n: st.P[s].n, c: st.P[s].c, bot: st.P[s].bot });
  E.view = seat => {
    const P = st.P, rk = ranks(), me = P[seat], ph = st.ph;
    const v = { g: 'qp', ph, rd: st.rd, nr: st.o.rounds, left: ph === 'over' ? 0 : Math.max(0, st.dl - st.T), tot: st.tot, me: seat, np: n, over: ph === 'over', my: { pts: me.pts, rank: rk.indexOf(seat) }, names: P.map((p, s) => who(s)) };
    if (ph === 'write') {
      v.mine = st.duels.map((d, i) => ({ d: i, p: d.p, t: d.t[d.a.indexOf(seat)], in: d.a.includes(seat) })).filter(m => m.in);
      v.done = P.map((p, s) => !pend(s).length);
    }
    if (ph === 'duel') {
      const d = cur();
      v.di = st.di; v.nd = st.duels.length;
      v.d = { p: d.p, a: d.t.slice(), in: d.a.includes(seat), mine: d.a.indexOf(seat), vote: d.v[0].includes(seat) ? 0 : d.v[1].includes(seat) ? 1 : -1, nv: n - 2, voted: d.v[0].length + d.v[1].length };
    }
    if (ph === 'res') {
      const d = cur();
      v.di = st.di; v.nd = st.duels.length;
      const c = [d.v[0].length, d.v[1].length];
      v.d = { p: d.p, qp: d.qp, auto: d.auto, nv: n - 2, a: d.a.map((s, j) => Object.assign(who(s), { t: d.t[j], votes: d.v[j].map(x => who(x)), gain: d.g[j], win: d.auto ? d.t[j] !== null : c[j] > c[1 - j] })), tie: !d.auto && c[0] === c[1] };
    }
    if (ph === 'rb') {
      v.board = rk.map((s, r) => ({ s, r, n: P[s].n, c: P[s].c, bot: P[s].bot, pts: P[s].pts, gain: P[s].gain, pr: P[s].pr }));
    }
    if (ph === 'lw' || ph === 'lv' || ph === 'lr') {
      const L = st.ls;
      v.lp = L.p;
      if (ph === 'lw') { v.mine = L.t[seat]; v.done = P.map((p, s) => L.t[s] !== null); }
      if (ph === 'lv') {
        v.ans = L.ord.map((s, k) => ({ k, t: L.t[s], mine: s === seat }));
        v.picks = L.pk[seat] || []; v.sub = !!L.sb[seat];
        v.nsub = L.sb.filter(Boolean).length;
      }
      if (ph === 'lr') v.lres = L.ord.concat(P.map((p, s) => s).filter(s => L.t[s] !== null && !L.ord.includes(s))).map(s => Object.assign(who(s), { t: L.t[s], votes: L.vc[s], gain: L.g[s] })).sort((a, b) => b.votes - a.votes);
    }
    if (ph === 'over') v.pod = rk.map((s, r) => ({ i: s, r, n: P[s].n, bot: P[s].bot, c: P[s].c, pts: P[s].pts, w: P[s].w, q: P[s].q }));
    return v;
  };
  return E;
}

const qpHow = `<p><b>Goal:</b> be the funniest. Everybody gets short prompts to answer. Each prompt goes to two players; everyone else votes for the answer they like best.</p><p>A vote is worth up to 1000 points (double in round 2). If one answer gets <b>every</b> vote that is a <b>QUIPLASH</b> with a bonus.</p><p>The <b>Last Lash</b> finale: everybody answers the same prompt, then each player picks up to three favourite answers (not their own).</p><p>Bigger parties still all vote: only the two authors sit out. <kbd>1</kbd>/<kbd>2</kbd> or arrows vote, <kbd>Enter</kbd> sends an answer.</p>`;

function qpCss() {
  return pgCss('quiplash', `
.gm-quiplash{--pgbg:#6a1244;--pgacc:#b3166f}
.gm-quiplash .pg-in{background:radial-gradient(circle at 50% -15%,#c0207f 0,#6a1244 50%,#2b0a2e 100%)}
.gm-quiplash .qp{position:absolute;inset:0;display:flex;flex-direction:column;padding:52px 18px 14px;gap:10px;color:#fff}
.gm-quiplash .qp-head{position:absolute;left:0;right:0;top:0;height:50px;display:flex;align-items:center;justify-content:center;gap:12px;pointer-events:none}
.gm-quiplash .qp-skip{pointer-events:auto;height:30px;padding:0 14px;border-radius:12px;border:0;background:rgba(0,0,0,.4);color:#fff;font-weight:900;font-size:14px;font-family:inherit;cursor:pointer}
.gm-quiplash .qp-chip{padding:5px 14px;border-radius:12px;background:rgba(0,0,0,.3);font-weight:900;font-size:15px}
.gm-quiplash .qp-bar{position:absolute;left:0;top:0;height:6px;background:#ffd24a;width:100%;transform-origin:0 50%;z-index:6}
.gm-quiplash .qp-pr{flex:0 0 auto;background:#fff;color:#2b0a2e;border-radius:16px;padding:14px 22px;text-align:center;font-weight:900;font-size:30px;line-height:1.18;min-height:104px;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 rgba(0,0,0,.28)}
.gm-quiplash .qp-pr.s{font-size:24px}.gm-quiplash .qp-pr.xs{font-size:20px}
.gm-quiplash .qp-pr.big{flex:1;font-size:42px}
.gm-quiplash .qp-sub{text-align:center;font-weight:800;font-size:17px;opacity:.9}
.gm-quiplash .qp-logo{font-weight:900;font-size:84px;letter-spacing:-.03em;text-shadow:0 6px 0 rgba(0,0,0,.3);animation:qp-pop .5s;transform:rotate(-3deg)}
.gm-quiplash .qp-mid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}
.gm-quiplash .qp-write{display:flex;flex-direction:column;gap:8px;width:100%;max-width:640px;margin:0 auto}
.gm-quiplash .qp-in{width:100%;height:58px;border-radius:14px;border:3px solid #ffd24a;background:#fff;color:#2b0a2e;font-weight:800;font-size:22px;font-family:inherit;padding:0 16px;outline:0}
.gm-quiplash .qp-in:disabled{opacity:.5}
.gm-quiplash .qp-cnt{display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:14px;opacity:.9}
.gm-quiplash .qp-send{height:54px}
.gm-quiplash .qp-done{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;max-width:520px}
.gm-quiplash .qp-done span{position:relative}
.gm-quiplash .qp-done span.ok::after{content:"✓";position:absolute;right:-4px;bottom:-4px;width:18px;height:18px;border-radius:50%;background:#26890c;color:#fff;font-size:12px;display:grid;place-items:center;border:2px solid #fff}
.gm-quiplash .qp-done span:not(.ok){opacity:.45}
.gm-quiplash .qp-duel{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:stretch}
.gm-quiplash .qp-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border:0;border-radius:18px;background:#fff;color:#2b0a2e;padding:18px 20px;font-weight:900;font-size:28px;line-height:1.18;font-family:inherit;text-align:center;cursor:pointer;box-shadow:0 7px 0 rgba(0,0,0,.3);transition:transform .12s,opacity .3s,box-shadow .2s;word-break:break-word;min-height:0;overflow:hidden}
.gm-quiplash .qp-card:hover:not(.lock){transform:translateY(-4px)}
.gm-quiplash .qp-card.s{font-size:23px}.gm-quiplash .qp-card.xs{font-size:19px}
.gm-quiplash .qp-card.lock{cursor:default}
.gm-quiplash .qp-card.pick{outline:6px solid #ffd24a;outline-offset:-6px}
.gm-quiplash .qp-card.dim{opacity:.5}
.gm-quiplash .qp-card.win{box-shadow:0 0 0 6px #ffd24a,0 0 40px rgba(255,210,74,.7)}
.gm-quiplash .qp-card .key{position:absolute;left:12px;top:10px;width:30px;height:30px;border-radius:9px;background:#b3166f;color:#fff;font-size:16px;display:grid;place-items:center}
.gm-quiplash .qp-card .tag{position:absolute;right:12px;top:10px;font-size:12px;font-weight:900;background:#2b0a2e;color:#fff;border-radius:8px;padding:3px 8px}
.gm-quiplash .qp-by{display:flex;align-items:center;gap:8px;font-size:17px;color:#b3166f;animation:qp-pop .4s both .5s}
.gm-quiplash .qp-votes{display:flex;gap:3px;flex-wrap:wrap;justify-content:center;max-width:100%}
.gm-quiplash .qp-votes .pg-av{animation:qp-pop .35s both}
.gm-quiplash .qp-gain{font-size:30px;color:#26890c;animation:qp-pop .4s both .9s}
.gm-quiplash .qp-gain.z{color:#999}
.gm-quiplash .qp-stamp{position:absolute;left:50%;top:44%;z-index:8;transform:translate(-50%,-50%) rotate(-8deg);font-weight:900;font-size:76px;color:#ffd24a;text-shadow:0 5px 0 #7a1450,0 0 30px rgba(255,210,74,.8);-webkit-text-stroke:2px #7a1450;pointer-events:none;animation:qp-stamp .6s both}
.gm-quiplash .qp-foot{flex:0 0 auto;text-align:center;font-weight:800;font-size:16px;opacity:.95;min-height:22px}
.gm-quiplash .qp-bd{flex:1;display:flex;flex-direction:column;justify-content:center;gap:7px;min-height:0}
.gm-quiplash .qp-bd h2{margin:0 0 4px;text-align:center;font-size:32px;font-weight:900;text-shadow:0 3px 0 rgba(0,0,0,.25)}
.gm-quiplash .qp-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;align-content:start;padding:2px 4px 8px}
.gm-quiplash .qp-grid .qp-card{font-size:19px;min-height:84px;padding:14px 16px;box-shadow:0 5px 0 rgba(0,0,0,.3)}
.gm-quiplash .qp-grid .qp-card .num{position:absolute;right:10px;top:8px;width:30px;height:30px;border-radius:50%;background:#ffd24a;color:#2b0a2e;font-size:16px;display:none;place-items:center}
.gm-quiplash .qp-grid .qp-card.pick .num{display:grid}
.gm-quiplash .qp-lr{display:flex;align-items:center;gap:12px;background:#fff;color:#2b0a2e;border-radius:12px;padding:7px 14px;font-weight:900;box-shadow:0 4px 0 rgba(0,0,0,.28);animation:pg-slide .5s both;position:relative;overflow:hidden}
.gm-quiplash .qp-lr .tx{flex:1;min-width:0;font-size:17px;line-height:1.2}
.gm-quiplash .qp-lr .by{font-size:12.5px;color:#b3166f;display:block}
.gm-quiplash .qp-lr .vt{font-size:19px;min-width:70px;text-align:right}
.gm-quiplash .qp-lr .vt small{display:block;font-size:12px;color:#26890c}
.gm-quiplash .qp-lr.top{outline:4px solid #ffd24a}
.gm-quiplash .pg-in.port .qp{padding:50px 12px 12px;gap:8px}
.gm-quiplash .pg-in.port .qp-pr{font-size:21px;padding:10px 14px;min-height:88px}
.gm-quiplash .pg-in.port .qp-pr.s{font-size:18px}.gm-quiplash .pg-in.port .qp-pr.xs{font-size:15px}
.gm-quiplash .pg-in.port .qp-pr.big{font-size:28px}
.gm-quiplash .pg-in.port .qp-logo{font-size:58px}
.gm-quiplash .pg-in.port .qp-duel{grid-template-columns:1fr;gap:10px}
.gm-quiplash .pg-in.port .qp-card{font-size:21px;padding:12px 14px}
.gm-quiplash .pg-in.port .qp-card.s{font-size:18px}.gm-quiplash .pg-in.port .qp-card.xs{font-size:15px}
.gm-quiplash .pg-in.port .qp-grid{grid-template-columns:1fr}
.gm-quiplash .pg-in.port .qp-stamp{font-size:38px}
.gm-quiplash .pg-in.port .qp-in{height:52px;font-size:19px}
.gm-quiplash .pg-in.port .qp-lr .tx{font-size:14px}
@keyframes qp-pop{from{transform:scale(.5);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes qp-stamp{0%{transform:translate(-50%,-50%) rotate(-8deg) scale(3);opacity:0}60%{transform:translate(-50%,-50%) rotate(-8deg) scale(.9);opacity:1}100%{transform:translate(-50%,-50%) rotate(-8deg) scale(1);opacity:1}}
`);
}

const qpSize = (s, a, b) => s.length > b ? ' xs' : s.length > a ? ' s' : '';

const QP_D = {
  id: 'quiplash', title: 'Quiplash', sizes: [3, 4, 5, 6, 7, 8, 10, 12, 16], defaultSize: 6, min: 3, max: 16, bots: true, botCap: 16,
  defaults: { rounds: 2, wt: 75, vt: 15, bots: 3 },
  howto: qpHow,
  finished: st => st.ph === 'over',
  resumeText: st => st.ph === 'lw' || st.ph === 'lv' || st.ph === 'lr' ? 'Saved game: the Last Lash.' : `Saved game: round ${Math.max(1, st.rd)} of ${st.o.rounds}.`,
  soloSeats(K) { const n = clamp(+K.opt.bots || 3, 2, 15); const nm = botNames(n, [myName()]); return [{ name: myName(), bot: false, pid: null }].concat(nm.map(x => ({ name: x, bot: true, pid: null }))); },
  make: (K, seats, opt, st) => qpEngine(seats, opt, st),
  menu(K) {
    const o = K.opt, s = K.stat();
    K.pane('menu', `<div class="pg-box"><p class="pg-kick">Party game · 3 to 16 players</p><h3>Quiplash</h3><p>Answer silly prompts, vote for the funniest, win the Last Lash.</p>
${K.optRow('Bots (solo)', 'bots', [[2, '2'], [3, '3'], [5, '5'], [7, '7']], o.bots)}
${K.optRow('Rounds', 'rounds', [[1, '1 + Last Lash'], [2, '2 + Last Lash']], o.rounds)}
${K.optRow('Writing time', 'wt', [[45, '45s'], [75, '75s'], [120, '120s']], o.wt)}
${K.optRow('Voting time', 'vt', [[10, '10s'], [15, '15s'], [25, '25s']], o.vt)}
${K.btn('solo', 'green', 'Play vs bots', 'You and ' + o.bots + ' bots')}${K.btn('online', 'blue', 'Play online', '3 to 16 players, bots can fill empty seats')}${K.btn('how', 'gray sm', 'How to play')}${s.best ? `<p>Best score: ${qpFmt(s.best)} · Wins: ${s.wins || 0} · Quiplashes: ${s.quip || 0}</p>` : ''}</div>`, a => {
      if (a === 'solo') K.startSolo(); else if (a === 'online') K.startOnline(); else if (a === 'how') K.showHow(() => QP_D.menu(K));
    }, true);
  },
  reset(K) { K.qp = null; },
  build(K) {
    K.qp = { scene: '', el: null, tickSec: -1, sent: new Set(), cur: 0, picks: [], end: false };
    K.G.innerHTML = '<div class="qp"></div>';
    K.qp.el = K.G.firstChild;
    K.qp.el.addEventListener('input', e => { if (e.target.classList.contains('qp-in')) { const n = K.qp.el.querySelector('[data-n]'); if (n) n.textContent = e.target.value.length + ' / 90'; } });
    K.qp.el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('qp-in')) { e.preventDefault(); QP_D.send(K); } pgEsc(e); e.stopPropagation(); });
  },
  head(K, v) {
    const lab = v.rd > v.nr ? 'Last Lash' : `Round ${v.rd} / ${v.nr}`, lb = { intro: 'Start', write: 'Skip ahead', duel: 'End vote', res: 'Next', rb: 'Next', lw: 'Skip ahead', lv: 'End vote', lr: 'Podium' }[v.ph];
    return `<div class="qp-bar" data-bar></div><div class="qp-head"><span class="qp-chip">${v.ph === 'intro' ? 'Quiplash' : lab}</span><span class="qp-chip">${qpFmt(v.my.pts)} pts</span>${lb && K.isBoss() ? `<button class="qp-skip" data-a="skip">${lb}</button>` : ''}</div>`;
  },
  card(t, cls, attrs, inner, after) { return `<button class="qp-card${qpSize(t || '', 38, 70)}${cls || ''}" ${attrs || ''}>${inner || ''}<span>${t == null ? '(no answer)' : esc(t)}</span>${after || ''}</button>`; },
  prompt(p, cls) { return `<div class="qp-pr${qpSize(p, 52, 86)}${cls || ''}">${esc(p)}</div>`; },
  doneRow(v) { return `<div class="qp-done">${v.names.map((x, s) => `<span class="${v.done[s] ? 'ok' : ''}" title="${esc(x.n)}">${avatar(x.n, x.c, x.bot, 34)}</span>`).join('')}</div>`; },
  nextOpen(K, v) {
    const h = K.qp;
    return v.mine.findIndex(m => m.t === null && !h.sent.has(v.rd + ':' + m.d));
  },
  draw(K, v, re) {
    const h = K.qp; if (!h) return;
    let sc = v.ph + ':' + v.rd;
    if (v.ph === 'write') sc += ':' + (QP_D.nextOpen(K, v));
    if (v.ph === 'duel' || v.ph === 'res') sc += ':' + v.di;
    if (v.ph === 'lw') sc += ':' + (v.mine === null && !h.sent.has('L') ? 'o' : 'c');
    if (sc !== h.scene || re) {
      const prevIn = h.el.querySelector('.qp-in'), val = prevIn && sc === h.scene ? prevIn.value : '';
      h.scene = sc;
      h.el.innerHTML = QP_D.scene(K, v);
      const inp = h.el.querySelector('.qp-in');
      if (inp && val) inp.value = val;
      QP_D.onScene(K, v);
    }
    QP_D.update(K, v);
  },
  scene(K, v) {
    const ph = v.ph, H = QP_D.head(K, v);
    if (ph === 'intro') return `${H}<div class="qp-mid"><div class="qp-logo">Quiplash!</div><div class="qp-sub">Write funny answers. Vote for the best. ${v.nr} round${v.nr > 1 ? 's' : ''} and the Last Lash.</div></div>`;
    if (ph === 'write') {
      const i = QP_D.nextOpen(K, v), tot = v.mine.length;
      if (i < 0) return `${H}<div class="qp-mid"><div class="qp-logo" style="font-size:54px">Answers sent!</div><div class="qp-sub" data-w></div>${QP_D.doneRow(v)}</div>`;
      const m = v.mine[i];
      return `${H}<div class="qp-sub">Prompt ${v.mine.filter(x => x.t !== null || K.qp.sent.has(v.rd + ':' + x.d)).length + 1} of ${tot}</div>${QP_D.prompt(m.p)}<div class="qp-write"><input class="qp-in" maxlength="90" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="Type your funniest answer"><div class="qp-cnt"><span data-w></span><span data-n>0 / 90</span></div><button class="pg-btn green qp-send" data-a="send" data-d="${m.d}">Send answer</button></div>${QP_D.doneRow(v)}`;
    }
    if (ph === 'duel') {
      const d = v.d, lock = d.in || d.vote >= 0;
      return `${H}${QP_D.prompt(d.p, ' s')}<div class="qp-duel">${[0, 1].map(j => QP_D.card(d.a[j], (lock ? ' lock' : '') + (d.in && d.mine === j ? ' pick' : '') + (d.vote === j ? ' pick' : '') + (d.vote >= 0 && d.vote !== j ? ' dim' : ''), `data-a="vote" data-i="${j}"`, `<b class="key">${j + 1}</b>${d.in && d.mine === j ? '<b class="tag">YOURS</b>' : ''}`)).join('')}</div><div class="qp-foot" data-foot></div>`;
    }
    if (ph === 'res') {
      const d = v.d;
      const cards = d.a.map((x, j) => {
        const by = `<div class="qp-by">${avatar(x.n, x.c, x.bot, 28)}<span>${esc(x.n)}</span></div>`;
        const vt = d.auto ? '' : `<div class="qp-votes">${x.votes.map((q, k) => `<span style="animation-delay:${.3 + k * .12}s;display:inline-block" class="pg-av-w">${avatar(q.n, q.c, q.bot, 26)}</span>`).join('')}</div>`;
        return QP_D.card(x.t, (x.win ? ' win' : d.tie ? '' : ' dim') + ' lock', '', '', `${d.auto && x.t === null ? '' : by}<div style="font-size:15px;color:#555">${d.auto ? (x.t === null ? 'Out of time' : 'Opponent had no answer') : x.votes.length + ' vote' + (x.votes.length === 1 ? '' : 's')}</div>${vt}<div class="qp-gain${x.gain ? '' : ' z'}">+${qpFmt(x.gain)}</div>`);
      }).join('');
      return `${H}${QP_D.prompt(d.p, ' s')}<div class="qp-duel">${cards}</div>${d.qp ? '<div class="qp-stamp">QUIPLASH!</div>' : ''}`;
    }
    if (ph === 'rb') {
      const mx = Math.max(1, ...v.board.map(b => b.pts));
      const rows = v.board.slice(0, 8).map((b, i) => {
        const mv = b.pr > b.r ? '<span class="ar" style="color:#26890c">▲</span>' : b.pr < b.r ? '<span class="ar" style="color:#c62a3f">▼</span>' : '<span class="ar"></span>';
        return `<div class="pg-lrow${b.s === v.me ? ' me' : ''}" style="animation-delay:${i * .1}s"><span class="fill" data-w="${Math.max(6, Math.round(b.pts / mx * 100))}"></span><span class="rk">${b.r + 1}</span>${avatar(b.n, b.c, b.bot, 30)}<span class="nm">${esc(b.n)}</span><span class="gn${b.gain ? '' : ' z'}">+${qpFmt(b.gain)}</span>${mv}<span class="pt">${qpFmt(b.pts)}</span></div>`;
      }).join('');
      const me = v.board.find(b => b.s === v.me);
      return `${H}<div class="qp-bd"><h2>${v.rd >= v.nr ? 'Get ready for the Last Lash' : 'Scores after round ' + v.rd}</h2>${rows}${me && me.r >= 8 ? `<div class="qp-sub">You are #${me.r + 1} with ${qpFmt(me.pts)}</div>` : ''}</div>`;
    }
    if (ph === 'lw') {
      if (v.mine !== null || K.qp.sent.has('L')) return `${H}${QP_D.prompt(v.lp, ' s')}<div class="qp-mid"><div class="qp-logo" style="font-size:54px">Answer sent!</div><div class="qp-sub" data-w></div>${QP_D.doneRow(v)}</div>`;
      return `${H}<div class="qp-sub">Last Lash · everyone answers</div>${QP_D.prompt(v.lp)}<div class="qp-write"><input class="qp-in" maxlength="90" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="Finish the sentence"><div class="qp-cnt"><span data-w></span><span data-n>0 / 90</span></div><button class="pg-btn green qp-send" data-a="send" data-d="L">Send answer</button></div>${QP_D.doneRow(v)}`;
    }
    if (ph === 'lv') {
      return `${H}${QP_D.prompt(v.lp, ' s')}<div class="qp-sub" data-lvh></div><div class="qp-grid">${v.ans.map(a => QP_D.card(a.t, a.mine ? ' lock dim' : '', `data-a="pk" data-k="${a.k}"`, `<b class="num"></b>${a.mine ? '<b class="tag">YOURS</b>' : ''}`)).join('')}</div><button class="pg-btn green qp-send" data-a="lvsend" style="margin:0 auto;width:min(360px,100%)">Send my votes</button>`;
    }
    if (ph === 'lr') {
      const rows = v.lres.slice(0, 7).map((x, i) => `<div class="qp-lr${i === 0 && x.votes ? ' top' : ''}" style="animation-delay:${i * .12}s">${avatar(x.n, x.c, x.bot, 32)}<span class="tx">${esc(x.t)}<span class="by">${esc(x.n)}</span></span><span class="vt">${x.votes} vote${x.votes === 1 ? '' : 's'}<small>+${qpFmt(x.gain)}</small></span></div>`).join('');
      return `${H}${QP_D.prompt(v.lp, ' xs')}<div class="qp-bd" style="gap:6px">${rows}</div>`;
    }
    if (ph === 'over') return `${H}<div class="qp-sub" style="font-size:30px;font-weight:900">Podium</div>${pgPodium(v.pod, K.port)}`;
    return '';
  },
  onScene(K, v) {
    const h = K.qp, el = h.el, snd = K.snd;
    h.tickSec = -1;
    if (v.ph === 'intro') { snd.jingle(); }
    if (v.ph === 'write' || v.ph === 'lw') { if (!h.mus) { h.mus = true; snd.music(92); } const i = el.querySelector('.qp-in'); if (i && !K.port) i.focus(); }
    else if (h.mus && v.ph !== 'over') { h.mus = false; snd.stop(); }
    if (v.ph === 'lv') h.picks = (v.picks || []).slice();
    if (v.ph === 'duel' || v.ph === 'lv') snd.whoosh();
    if (v.ph === 'res') { snd.reveal(); if (v.d.qp) { setTimeout(() => { snd.win(); snd.cheer(); }, 500); } }
    if (v.ph === 'rb') { snd.drum(); requestAnimationFrame(() => el.querySelectorAll('.fill').forEach(f => { f.style.width = f.dataset.w + '%'; })); }
    if (v.ph === 'lr') snd.reveal();
    if (v.ph === 'over') { h.mus = false; pgPodiumFx(K, el); }
  },
  update(K, v) {
    const h = K.qp, el = h.el;
    const w = el.querySelector('[data-w]');
    if (w && (v.ph === 'write' || v.ph === 'lw')) {
      const n = v.done.filter(Boolean).length;
      w.textContent = `${n} of ${v.np} players finished`;
    }
    if (v.ph === 'duel') {
      const f = el.querySelector('[data-foot]');
      const d = v.d;
      if (f) f.textContent = d.in ? `Your answer is up! ${d.voted} of ${d.nv} votes in` : d.vote >= 0 ? `Vote locked · ${d.voted} of ${d.nv}` : `Pick your favourite · ${d.voted} of ${d.nv} voted`;
      el.querySelectorAll('.qp-card').forEach((c, j) => {
        const locked = d.in || d.vote >= 0;
        c.classList.toggle('lock', locked);
        c.classList.toggle('pick', d.vote === j || (d.in && d.mine === j));
        c.classList.toggle('dim', d.vote >= 0 && d.vote !== j);
      });
    }
    if (v.ph === 'lv') {
      const t = el.querySelector('[data-lvh]');
      const picks = v.sub ? v.picks : h.picks;
      if (t) t.textContent = v.sub ? `Votes sent · ${v.nsub} of ${v.np} done` : `Pick up to 3 favourites (${picks.length}/3)`;
      el.querySelectorAll('[data-a="pk"]').forEach(c => {
        const k = +c.dataset.k, at = picks.indexOf(k);
        c.classList.toggle('pick', at >= 0);
        c.querySelector('.num').textContent = at + 1;
        if (v.sub) c.classList.add('lock');
      });
      const b = el.querySelector('[data-a="lvsend"]'); if (b) b.disabled = v.sub;
    }
    if (v.over && !h.end) { h.end = true; setTimeout(() => QP_D.over(K), 4200); }
    if (!v.over) h.end = false;
  },
  frame(K) {
    const h = K.qp, v = K.view; if (!h || !v || !v.tot) return;
    const left = K.left(), f = clamp(left / v.tot, 0, 1), bar = h.el.querySelector('[data-bar]');
    if (bar) { bar.style.transform = `scaleX(${f})`; bar.style.background = f < .2 ? '#ff5b4b' : '#ffd24a'; }
    const s = Math.ceil(left / 1000);
    if (h.tickSec !== s) { h.tickSec = s; if (s <= 5 && s > 0 && ['write', 'duel', 'lw', 'lv'].includes(v.ph)) K.snd.tick(900 + (5 - s) * 120); }
  },
  send(K) {
    const h = K.qp, v = K.view, el = h.el; if (!v) return;
    const inp = el.querySelector('.qp-in'), b = el.querySelector('.qp-send'); if (!inp || !b) return;
    const s = qpClean(inp.value); if (!s) { inp.focus(); return; }
    const d = b.dataset.d;
    h.sent.add(d === 'L' ? 'L' : v.rd + ':' + d);
    K.act(d === 'L' ? { k: 'lw', s } : { k: 'ans', d: +d, s });
    K.snd.pop();
    if (K.role === 'guest') QP_D.draw(K, v, true);
  },
  click(K, el) {
    const a = el.dataset.a, v = K.view, h = K.qp; if (!v) return;
    if (a === 'send') QP_D.send(K);
    else if (a === 'vote') {
      if (v.ph !== 'duel' || v.d.in || v.d.vote >= 0) return;
      const i = +el.dataset.i;
      K.act({ k: 'vote', i }); K.snd.pop();
      if (K.role === 'guest') { v.d.vote = i; QP_D.update(K, v); }
    } else if (a === 'pk') {
      if (v.ph !== 'lv' || v.sub) return;
      const k = +el.dataset.k, i = h.picks.indexOf(k);
      if (i >= 0) h.picks.splice(i, 1); else if (h.picks.length < 3) h.picks.push(k); else return;
      K.snd.tap(); QP_D.update(K, v);
      K.act({ k: 'lv', picks: h.picks.slice() });
    } else if (a === 'lvsend') {
      if (v.ph !== 'lv' || v.sub) return;
      K.act({ k: 'lv', picks: h.picks.slice(), sub: 1 }); K.snd.pop();
      if (K.role === 'guest') { v.sub = true; v.picks = h.picks.slice(); QP_D.update(K, v); }
    } else if (a === 'skip') K.act({ k: 'skip' });
  },
  key(K, e) {
    const v = K.view; if (!v || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    if (v.ph === 'duel' && !v.d.in && v.d.vote < 0) {
      const i = e.key === '1' || e.key === 'ArrowLeft' ? 0 : e.key === '2' || e.key === 'ArrowRight' ? 1 : -1;
      if (i >= 0) { const c = K.qp.el.querySelectorAll('.qp-card')[i]; if (c) c.click(); }
    }
    if ((v.ph === 'write' || v.ph === 'lw') && /^[a-zA-Z]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { const t = K.qp.el.querySelector('.qp-in'); if (t) t.focus(); }
  },
  over(K) {
    const v = K.view; if (!v || !v.over) return;
    const me = v.pod.find(x => x.i === v.me), boss = K.isBoss();
    K.pane('over', `<div class="pg-box"><p class="pg-kick">Final results</p><h3>${me.r === 0 ? 'You won!' : 'You finished #' + (me.r + 1)}</h3><p>${qpFmt(me.pts)} points · ${me.w} duel${me.w === 1 ? '' : 's'} won · ${me.q} Quiplash${me.q === 1 ? '' : 'es'}</p>${pgRows(v.pod, v.me, qpFmt)}${boss ? K.btn('again', 'green', 'Play again') : '<p>Waiting for the host…</p>'}${K.mode === 'online' && boss ? K.btn('lobby', 'blue', 'Back to lobby') : ''}${K.btn('quit', 'red', K.mode === 'online' ? 'Leave' : 'Menu')}</div>`, a => {
      if (a === 'again') { K.hidePane(); K.cmd('again'); } else if (a === 'lobby') K.cmd('lobby'); else if (a === 'quit') K.leave();
    });
  },
  onOver(K, v) {
    const me = v.pod.find(x => x.i === v.me);
    K.bestStat('best', me.pts);
    if (me.r === 0) K.addStat('wins', 1);
    if (me.q) K.addStat('quip', me.q);
    K.api.score(me.pts); K.api.submit(me.pts);
  }
};

const IC = b => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ICON_QP = IC('<path d="M6 10h30a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H20l-8 7v-7H6a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z"/><path d="M26 38v4a4 4 0 0 0 4 4h14l8 7v-7h4a4 4 0 0 0 4-4V28a4 4 0 0 0-4-4h-8"/><path d="M12 18h20M12 24h12"/>');
const fmtPts = v => qpFmt(v) + ' pts';
Ameplay.register({
  id: 'quiplash', title: 'Quiplash', category: 'Brain', tint: '#d6336c',
  blurb: 'Write the funniest answers to silly prompts, then vote on the duels. Win every vote for a Quiplash, and finish with the Last Lash.',
  help: 'Type an answer and press <kbd>Enter</kbd> · vote with a click, <kbd>1</kbd>/<kbd>2</kbd> or the arrows · everyone who is not in the duel votes · online 3 to 16, bots can fill empty seats',
  width: 960, format: fmtPts, icon: ICON_QP, css: qpCss(),
  _t: { qpEngine, QP_D, QP_PL, QP_LL },
  mount: (root, api) => party(root, api, QP_D)
});

const covText = (x, y, s, t, f) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="${s}" fill="${f}">${t}</text>`;
Ameplay.covers['quiplash'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="qpc-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6336c"/><stop offset="1" stop-color="#4a0e3c"/></linearGradient></defs><rect width="400" height="300" fill="url(#qpc-bg)"/><rect x="30" y="24" width="340" height="58" rx="14" fill="#fff"/>${covText(200, 62, 22, 'Worst name for a pet goldfish', '#2b0a2e')}<g transform="rotate(-3 110 160)"><path d="M26 108h168a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12h-92l-30 26v-26H26a12 12 0 0 1-12-12v-66a12 12 0 0 1 12-12z" fill="#fff"/>${covText(110, 148, 24, 'Sushi', '#2b0a2e')}${covText(110, 178, 15, '3 votes', '#d6336c')}</g><g transform="rotate(3 290 170)"><path d="M206 120h168a12 12 0 0 1 12 12v66a12 12 0 0 1-12 12h-12v26l-30-26h-126a12 12 0 0 1-12-12v-66a12 12 0 0 1 12-12z" fill="#ffd24a"/>${covText(290, 160, 22, 'Lunch (again)', '#2b0a2e')}${covText(290, 190, 15, 'QUIPLASH!', '#7a1450')}</g>${covText(200, 272, 26, 'VOTE', '#fff')}</svg>`;

})();
