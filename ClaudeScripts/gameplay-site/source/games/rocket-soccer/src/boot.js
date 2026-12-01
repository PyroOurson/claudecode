  Ameplay.register({
    id: ID,
    title: 'Rocket League',
    category: '3D',
    tint: '#2f7bff',
    blurb: 'Rocket-powered car soccer: customize your car in the garage, level up the Rocket Pass, practise in Free Play and score in Duel, Doubles or Standard against bots or friends online.',
    help: '<kbd>W</kbd><kbd>S</kbd> throttle · <kbd>A</kbd><kbd>D</kbd> steer · left click boost · <kbd>Space</kbd> or right click jump, again to flip · <kbd>Shift</kbd> powerslide &amp; air roll · <kbd>Q</kbd><kbd>E</kbd> air roll · <kbd>C</kbd> ball cam · middle click rear view · <kbd>Tab</kbd> scoreboard · <kbd>1</kbd>–<kbd>4</kbd> quick chat · <kbd>Esc</kbd> pause · menus: arrows + <kbd>Enter</kbd>, <kbd>Esc</kbd> back · Free Play: <kbd>R</kbd> reset ball, <kbd>T</kbd> reset car · controller: R2/L2 throttle/reverse (L2 air rolls in the air), Circle boost, Cross jump, Square powerslide, R1 air roll left, Triangle ball cam, R3 rear view, right stick look · touch: stick + Boost/Jump/Slide',
    better: 'high',
    ownPause: true,
    width: 960,
    format: v => v + ' pts',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="44" cy="20" r="11"/><path d="M38 12l6 4 6-4M44 16v8l-6 4M44 24l6 4"/><path d="M6 46l4-8h14l6-6h10l6 8h6v6H6z"/><circle cx="16" cy="48" r="4"/><circle cx="42" cy="48" r="4"/><path d="M2 40h4"/></svg>',
    css: (CSS + CSS_FX).replace(/\$/g, '.gm-' + ID),
    sim: { CFG, BODIES, BODY_IDS, sdf, sdfN, makeWorld, startMatch, worldStep, kickoff, placeCar, ballStep, predict, makeBall, net: { enc: netEnc, dec: netDec, inEnc: netInEnc, inDec: netInDec, host: netHost, guest: netGuest, bot: netBot } },
    mount(root, api) {
      const keys = new Set();
      const coarse = matchMedia('(pointer: coarse)').matches;
      const portrait = coarse && innerWidth < innerHeight;
      const wrap = el('div', 'wrap' + (portrait ? ' portrait' : '') + (coarse ? ' touch' : ''), root);
      let cleanup = null;
      api.gl(portrait ? 540 : 960, portrait ? 800 : 600).then(v => { if (v && api.alive) cleanup = run(v); }, () => { if (api.alive) api.overlay(NO_GL); });
      return { destroy() { if (cleanup) cleanup(); cleanup = null; } };

      function run({ THREE, renderer, canvas, w, h }) {
        let dead = false;
        const bin = [], own = o => (bin.push(o), o), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        wrap.style.width = canvas.style.width; canvas.style.width = '100%'; wrap.prepend(canvas);
        const tex = (tw, th, paint, rep) => {
          const c = document.createElement('canvas'); c.width = tw; c.height = th; paint(c.getContext('2d'), tw, th);
          const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = aniso;
          if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
          return own(t);
        };
        const lin = (hx, k = 1) => new THREE.Color(hx).convertSRGBToLinear().multiplyScalar(k);
        const mergeG = list => {
          const gs = list.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n !== g) g.dispose(); return n; });
          const uv = gs.every(g => g.attributes.uv), cl = gs.every(g => g.attributes.color);
          let n = 0;
          for (const g of gs) n += g.attributes.position.count;
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), tc = uv ? new Float32Array(n * 2) : null, cc = cl ? new Float32Array(n * 3) : null;
          let o = 0;
          for (const g of gs) {
            pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
            if (uv) tc.set(g.attributes.uv.array, o * 2);
            if (cl) cc.set(g.attributes.color.array, o * 3);
            o += g.attributes.position.count; g.dispose();
          }
          const out = own(new THREE.BufferGeometry());
          out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
          if (uv) out.setAttribute('uv', new THREE.BufferAttribute(tc, 2));
          if (cl) out.setAttribute('color', new THREE.BufferAttribute(cc, 3));
          return out;
        };
        const GX = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); };
        const saved = Object.assign({ play: 'cpu', size: 1, diff: 'pro', len: 300, cam: true, car: 'octane', name: 'Player', xp: 0, wins: 0, games: 0, vol: 85, mute: false, shake: false, chatf: 'all', qc: null, cs: null, ld: null, pxp: 0, seen: null, tier: 1, ttl: '', tbo: true, tsh: false, tsp: 'center', ifx: null, sbc: null }, api.load() || {});
        delete saved.car2;
        if (!DIFF[saved.diff]) saved.diff = 'pro';
        if (!BODIES[saved.car]) saved.car = 'octane';
        if (![1, 2, 3].includes(saved.size)) saved.size = 1;
        if (![180, 300, 600].includes(saved.len)) saved.len = 300;
        if (!['cpu', 'train', 'online'].includes(saved.play)) saved.play = 'cpu';
        const uiProfName = () => { try { const pf = JSON.parse(localStorage.getItem('gameplay:profile') || 'null'), pn = pf && (pf.username || pf.displayName); return typeof pn === 'string' ? pn.replace(/[^\w .\-!?]/g, '').trim().slice(0, 16) : ''; } catch (e) { return ''; } };
        saved.name = uiProfName() || saved.name;
        if (typeof saved.name !== 'string' || !saved.name.trim()) saved.name = 'Player';
        saved.name = saved.name.replace(/[^\w .\-!?]/g, '').slice(0, 16) || 'Player';
        for (const k of ['xp', 'wins', 'games', 'pxp']) saved[k] = Number.isFinite(saved[k]) && saved[k] > 0 ? Math.floor(saved[k]) : 0;
        if (!Number.isFinite(saved.tier) || saved.tier < 1) saved.tier = 1;
        saved.vol = Number.isFinite(saved.vol) ? Math.max(0, Math.min(100, saved.vol)) : 85;
        if (!['all', 'team', 'off'].includes(saved.chatf)) saved.chatf = 'all';
        if (!Array.isArray(saved.qc) || saved.qc.length !== 5) saved.qc = null;
        if (!saved.cs || typeof saved.cs !== 'object') saved.cs = null;
        if (!saved.ld || typeof saved.ld !== 'object' || Array.isArray(saved.ld)) saved.ld = {};
        if (!Array.isArray(saved.seen)) saved.seen = [];
        saved.seen = saved.seen.filter(x => typeof x === 'string').slice(-400);
        if (typeof saved.ttl !== 'string') saved.ttl = '';
        saved.tbo = saved.tbo !== false; saved.tsh = !!saved.tsh;
        const uiIfx = saved.ifx && typeof saved.ifx === 'object' && !Array.isArray(saved.ifx) ? saved.ifx : {};
        saved.ifx = { tbm: uiIfx.tbm !== false, bci: uiIfx.bci !== false, arw: uiIfx.arw !== false, nps: Number.isFinite(uiIfx.nps) ? Math.max(50, Math.min(150, Math.round(uiIfx.nps))) : 100 };
        const uiSbK = ['goals', 'assists', 'saves', 'shots', 'demos'];
        saved.sbc = Array.isArray(saved.sbc) && saved.sbc.length === 4 && saved.sbc.every(x => uiSbK.includes(x)) ? saved.sbc : ['goals', 'assists', 'saves', 'shots'];
        if (typeof saved.tsp !== 'string') saved.tsp = 'center';
        const uiACT = [['thr', 'Throttle', 'KeyW', 'b7', 'g'], ['rev', 'Reverse', 'KeyS', 'b6', 'g'], ['sr', 'Steer Right', 'KeyD', 'lx+', 'g', 'p'], ['sl', 'Steer Left', 'KeyA', 'lx-', 'g', 'p'], ['pu', 'Pitch Up', 'KeyS', 'ly+', 'a', 'p'], ['pd', 'Pitch Down', 'KeyW', 'ly-', 'a', 'p'], ['yr', 'Yaw Right', 'KeyD', 'lx+', 'a', 'p'], ['yl', 'Yaw Left', 'KeyA', 'lx-', 'a', 'p'], ['arr', 'Air Roll Right', 'KeyE', '', 'a'], ['arl', 'Air Roll Left', 'KeyQ', 'b5', 'a'], ['boost', 'Boost', 'Mouse0', 'b1', 'x'], ['boost2', 'Boost (Alternative)', 'ShiftRight', '', 'x'], ['jump', 'Jump', 'Space', 'b0', 'x'], ['jump2', 'Jump (Alternative)', 'Mouse2', '', 'x'], ['slide', 'Powerslide', 'ShiftLeft', 'b2', 'g'], ['roll', 'Air Roll', 'ShiftLeft', 'b6', 'a'], ['cam', 'Ball Cam', 'KeyC', 'b3', 'x'], ['rear', 'Rear Camera', 'Mouse1', 'b11', 'x'], ['lkl', 'Look Left', '', 'rx-', 'x'], ['lkr', 'Look Right', '', 'rx+', 'x'], ['lku', 'Look Up', '', 'ry-', 'x'], ['lkd', 'Look Down', '', 'ry+', 'x'], ['sb', 'Scoreboard', 'Tab', 'b17', 'x'], ['qc0', 'Quick Chat: Information', 'Digit1', 'b12', 'x'], ['qc1', 'Quick Chat: Compliments', 'Digit2', 'b14', 'x'], ['qc2', 'Quick Chat: Reactions', 'Digit3', 'b15', 'x'], ['qc3', 'Quick Chat: Apologies', 'Digit4', 'b13', 'x'], ['pause', 'Pause Menu', 'Escape', 'b9', 'x', 'kp']];
        const uiBindOk = (m, c, re) => { const o = {}; if (m && typeof m === 'object' && !Array.isArray(m)) for (const a of uiACT) { const x = m[a[0]]; if (!(a[5] || '').includes(c) && typeof x === 'string' && (x === '' || re.test(x)) && x !== 'Escape' && x !== 'b9') o[a[0]] = x; } return o; };
        { const bd = saved.bind && typeof saved.bind === 'object' ? saved.bind : {}; saved.bind = { k: uiBindOk(bd.k, 'k', /^[A-Za-z][A-Za-z0-9]{0,23}$/), p: uiBindOk(bd.p, 'p', /^(b(1[0-7]|\d)|[lr][xy][+-])$/) }; }
        saved.dz = Number.isFinite(saved.dz) ? Math.max(0.05, Math.min(0.9, Math.round(saved.dz * 100) / 100)) : CFG.input.dz;
        let W = makeWorld({ size: 1, human: false, bodies: [saved.car, saved.car] });
        let paused = false, submitted = false, ui = 'title';
