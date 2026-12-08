
(() => {
  'use strict';
  const C = Ameplay.colors;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rand = (a, b) => a + Math.random() * (b - a);
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const COARSE = matchMedia('(pointer: coarse)').matches;
  const glSize = (root, pw, ph) => root.clientWidth && root.clientWidth < 560 ? [pw, ph] : [960, 600];
  function fitPR(api, v, hook) {
    const r = v.renderer, c = v.canvas, Q = [1, 0.75, 0.55], sz = new v.THREE.Vector2();
    let lvl = 0, cw = 0, avg = 0.016, t = -2, wait = 8, chk = 0, lf = -1, sf = 0, up = 0;
    const apply = () => {
      const d = Math.min(2, window.devicePixelRatio || 1), B = Math.max(2.4e6, (screen.width || 1920) * (screen.height || 1080) * d * d * 1.05);
      const lw = r.getSize(sz).x || v.w, pr = Math.max(0.5, Math.min(4, d * cw / lw, Math.sqrt(B / (lw * (sz.y || v.h))))) * Q[lvl];
      if (Math.abs(r.getPixelRatio() - pr) > 0.01) r.setPixelRatio(pr);
      r.shadowMap.autoUpdate = lvl < 2;
    };
    const size = () => { const w = c.getBoundingClientRect().width; if (w && Math.abs(w - cw) > Math.max(2, cw * 0.02)) { cw = w; apply(); } };
    const set = n => { lvl = n; t = 0; apply(); if (hook) hook(lvl); };
    r.forceContextLoss = () => {};
    size(); api.on(window, 'resize', size);
    api.loop(dt => {
      const f = r.info.render.frame;
      if (f === lf || !(dt > 0)) return;
      lf = f;
      if (lvl > 1 && (sf ^= 1)) r.shadowMap.needsUpdate = true;
      avg += (dt - avg) * Math.min(1, dt * 1.5); t += dt;
      if (performance.now() - chk > 500) { chk = performance.now(); size(); }
      if (t < 1.5) return;
      if (avg > 0.021 && lvl < Q.length - 1) { if (up && t < 6) wait = Math.min(64, wait * 2); up = 0; set(lvl + 1); }
      else if (avg < 0.0175 && lvl && t > wait) { up = 1; set(lvl - 1); }
    });
  }
  function stageFor(root, canvas, w, h, extra) {
    const st = el('div', 'stage');
    st.style.width = `min(100%, ${w}px, calc((100dvh - ${250 + extra}px) * ${(w / h).toFixed(4)}))`;
    canvas.style.width = '100%';
    root.prepend(st);
    st.append(canvas);
    return st;
  }

  function cubeNew(n) {
    const m = n - 1, cubies = [];
    for (let x = -m; x <= m; x += 2) for (let y = -m; y <= m; y += 2) for (let z = -m; z <= m; z += 2) {
      const pos = [x, y, z], st = [];
      for (let a = 0; a < 3; a++) if (Math.abs(pos[a]) === m) st.push([a, pos[a] > 0 ? 1 : -1]);
      cubies.push({ pos, rot: [1, 0, 0, 0, 1, 0, 0, 0, 1], st });
    }
    return { n, m, cubies };
  }
  function rotOf(axis, d) {
    if (axis === 0) return [1, 0, 0, 0, 0, -d, 0, d, 0];
    if (axis === 1) return [0, 0, d, 0, 1, 0, -d, 0, 0];
    return [0, -d, 0, d, 0, 0, 0, 0, 1];
  }
  function cubeTurn(cube, axis, layer, d) {
    const R = rotOf(axis, d);
    for (const c of cube.cubies) {
      if (c.pos[axis] !== layer) continue;
      const p = c.pos, q = c.rot, o = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(R[i * 3] * q[j] + R[i * 3 + 1] * q[3 + j] + R[i * 3 + 2] * q[6 + j]);
      c.pos = [0, 1, 2].map(i => R[i * 3] * p[0] + R[i * 3 + 1] * p[1] + R[i * 3 + 2] * p[2]);
      c.rot = o;
    }
  }
  function cubeSolved(cube) {
    const face = [-1, -1, -1, -1, -1, -1];
    for (const c of cube.cubies) for (const [a, s] of c.st) {
      const w0 = c.rot[a] * s, w1 = c.rot[3 + a] * s, w2 = c.rot[6 + a] * s;
      const f = w0 ? (w0 > 0 ? 0 : 1) : w1 ? (w1 > 0 ? 2 : 3) : (w2 > 0 ? 4 : 5), home = a * 2 + (s > 0 ? 0 : 1);
      if (face[f] < 0) face[f] = home; else if (face[f] !== home) return false;
    }
    return true;
  }
  function cubeScramble(m, len) {
    const out = [];
    let last = -1;
    while (out.length < len) {
      const axis = Math.random() * 3 | 0;
      if (axis === last) continue;
      last = axis;
      const L = []; for (let l = -m; l <= m; l += 2) L.push(l);
      out.push({ axis, layer: m > 2 ? L[Math.random() * L.length | 0] : Math.random() < 0.5 ? -m : m, dir: Math.random() < 0.5 ? -1 : 1 });
    }
    return out;
  }

  const dragTurn = (fa, s, t, sg) => { const r = 3 - fa - t; return { axis: r, dir: s * sg * (fa === (r + 1) % 3 ? 1 : -1) }; };

  const FACES = { KeyU: [1, 1, -1], KeyD: [1, -1, 1], KeyR: [0, 1, -1], KeyL: [0, -1, 1], KeyF: [2, 1, -1], KeyB: [2, -1, 1], KeyM: [0, 0, 1], KeyE: [1, 0, 1], KeyS: [2, 0, -1] };
  const fmtT = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

  function roundedBox(THREE, size, radius, B) {
    const S = 2 * (B + 1), g = new THREE.BoxGeometry(1, 1, 1, S, S, S);
    const r = radius / size, inner = 0.5 - r;
    const lv = m => m === 0 ? 0 : m === 1 ? inner : inner + r * Math.tan((m - 1) / B * Math.PI / 4);
    const P = g.attributes.position.array, N = g.attributes.normal.array, q = [0, 0, 0];
    for (let i = 0; i < P.length; i += 3) {
      let dl = 0;
      for (let k = 0; k < 3; k++) {
        const idx = Math.round((P[i + k] + 0.5) * S) - S / 2;
        q[k] = Math.sign(idx) * lv(Math.abs(idx));
        N[i + k] = q[k] - clamp(q[k], -inner, inner);
        dl += N[i + k] * N[i + k];
      }
      dl = Math.sqrt(dl) || 1;
      for (let k = 0; k < 3; k++) { N[i + k] /= dl; P[i + k] = clamp(q[k], -inner, inner) + N[i + k] * r; }
    }
    g.scale(size, size, size);
    return g;
  }
  function stickerGeo(THREE, a, rr) {
    const bs = 0.014, h = a / 2 - bs, r = rr - bs, s = new THREE.Shape();
    s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false);
    s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2, false);
    s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.012, bevelSize: bs, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, 0.012);
    return g;
  }

  Ameplay.register({
    id: 'cube-3d',
    title: "Rubik's Cube",
    category: '3D',
    blurb: "Scramble a 3D Rubik's Cube, then solve it in the fewest moves.",
    help: 'Drag a sticker to turn its layer · drag the background to look around · <kbd>U</kbd> <kbd>D</kbd> <kbd>L</kbd> <kbd>R</kbd> <kbd>F</kbd> <kbd>B</kbd> turn faces (<kbd>Shift</kbd> reverses) · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo',
    better: 'low',
    format: v => v + ' moves',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8l22 12v24L32 56 10 44V20z"/><path d="M10 20l22 12 22-12M32 32v24"/><path d="M17.3 24v24M24.7 28v24M39.3 28v24M46.7 24v24M10 28l22 12 22-12M10 36l22 12 22-12M17.3 16l22 12M24.7 12l22 12M46.7 16l-22 12M39.3 12l-22 12"/></svg>',
    css: `
.gm-cube-3d .stage{position:relative;max-width:100%;border-radius:var(--r);overflow:hidden;background:radial-gradient(110% 90% at 50% 36%,#ffffff 0%,#f3f0ff 42%,#dcd3fb 100%)}
.gm-cube-3d .stage canvas{background:transparent;cursor:grab}
.gm-cube-3d .stage canvas:active{cursor:grabbing}
.gm-cube-3d .hud{position:absolute;left:14px;top:12px;display:flex;gap:8px;pointer-events:none}
.gm-cube-3d .chip{display:flex;flex-direction:column;align-items:flex-start;min-width:74px;padding:7px 14px;border-radius:14px;background:rgba(255,255,255,.8);box-shadow:0 8px 20px -12px rgba(60,40,140,.55)}
.gm-cube-3d .chip span{font-size:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.gm-cube-3d .chip b{font-size:21px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.15}
.gm-cube-3d .tag{position:absolute;right:14px;top:14px;padding:7px 13px;border-radius:999px;background:rgba(255,255,255,.8);box-shadow:0 8px 20px -12px rgba(60,40,140,.55);font-size:12.5px;font-weight:900;color:var(--accent);pointer-events:none}
.gm-cube-3d .seg{display:inline-flex;gap:2px;padding:4px;border-radius:999px;background:var(--sunk)}
.gm-cube-3d .seg button{height:30px;padding:0 15px;border:0;border-radius:999px;background:transparent;font:800 13.5px var(--sans);color:var(--muted);cursor:pointer}
.gm-cube-3d .seg button.on{background:#fff;color:var(--ink);box-shadow:0 2px 8px -3px rgba(31,29,43,.35)}
@media (max-width:560px){.gm-cube-3d .hud{left:8px;top:8px;gap:5px}.gm-cube-3d .chip{min-width:0;padding:4px 9px;border-radius:10px}.gm-cube-3d .chip b{font-size:15px}.gm-cube-3d .tag{top:auto;right:auto;left:50%;bottom:8px;transform:translateX(-50%);padding:4px 10px;font-size:11px;white-space:nowrap}}
@media (pointer:coarse){.gm-cube-3d .seg button,.gm-cube-3d .g-btn.sm{height:40px}}
`,
    mount(root, api) {
      const bin = [];
      const own = o => { bin.push(o); return o; };
      boot().catch(e => console.error(e));
      return { destroy() { for (const o of bin) { try { o.dispose(); } catch (e) {} } bin.length = 0; } };

      async function boot() {
        const v = await api.gl(...glSize(root, 640, 800), { alpha: true });
        if (!v) return;
        fitPR(api, v);
        const { THREE, renderer, canvas, w, h, toLocal } = v;
        const col = hex => new THREE.Color(hex).convertSRGBToLinear();
        renderer.toneMappingExposure = 0.95;
        const stage = stageFor(root, canvas, w, h, 60);
        const hud = el('div', 'hud', '<div class="chip"><span>Moves</span><b>0</b></div><div class="chip"><span>Time</span><b>0:00.0</b></div>');
        const [mvEl, tmEl] = hud.querySelectorAll('b');
        const tag = el('div', 'tag');
        stage.append(hud, tag);
        const ctl = el('div', 'g-row', '<div class="seg"><button data-n="2">2x2</button><button data-n="3">3x3</button><button data-n="4">4x4</button><button data-n="5">5x5</button></div><button class="g-btn sm">Scramble</button><button class="g-btn sm ghost">Undo</button>');
        root.append(ctl);
        const segBtns = ctl.querySelectorAll('.seg button'), [scrBtn, undoBtn] = ctl.querySelectorAll('.g-btn');

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 100);

        const pm = own(new THREE.PMREMGenerator(renderer));
        const env = new THREE.Scene();
        env.background = new THREE.Color(0.11, 0.1, 0.14);
        const panel = own(new THREE.PlaneGeometry(1, 1));
        for (const [x, y, z, sx, sy, r, g, b] of [[0, 7, 0, 9, 9, 2.6, 2.6, 2.6], [-7, 2, 4, 4, 7, 1.1, 1.05, 1.4], [7, 1, -3, 4, 7, 1.4, 1.1, 0.8], [0, 1, 8, 7, 2.5, 0.8, 0.8, 0.9]]) {
          const p = new THREE.Mesh(panel, own(new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })));
          p.position.set(x, y, z); p.scale.set(sx, sy, 1); p.lookAt(0, 0, 0); env.add(p);
        }
        scene.environment = own(pm.fromScene(env, 0.03)).texture;
        renderer.setClearColor(0x000000, 0);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x8f86c4, 0.25));
        const key = new THREE.DirectionalLight(0xffffff, 1.15);
        key.position.set(2.5, 9, 4); key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004;
        Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 22 });
        key.shadow.camera.updateProjectionMatrix();
        scene.add(key);
        const floorMat = own(new THREE.ShadowMaterial({ opacity: 0.17 }));
        const floor = new THREE.Mesh(own(new THREE.PlaneGeometry(40, 40)), floorMat);
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

        const stand = new THREE.Group();
        const standTop = new THREE.Mesh(own(new THREE.CylinderGeometry(2.9, 3.0, 0.2, 72)), own(new THREE.MeshStandardMaterial({ color: col('#e9e3ff'), roughness: 0.28, metalness: 0.05 })));
        standTop.position.y = -0.11; standTop.receiveShadow = true;
        const standRing = new THREE.Mesh(own(new THREE.TorusGeometry(2.55, 0.03, 8, 96)), own(new THREE.MeshBasicMaterial({ color: col('#9b8cff'), toneMapped: false })));
        standRing.rotation.x = Math.PI / 2; standRing.position.y = 0.002;
        const standRing2 = new THREE.Mesh(own(new THREE.TorusGeometry(1.9, 0.014, 6, 96)), own(new THREE.MeshBasicMaterial({ color: col('#c9bfff'), toneMapped: false })));
        standRing2.rotation.x = Math.PI / 2; standRing2.position.y = 0.002;
        const standBase = new THREE.Mesh(own(new THREE.CylinderGeometry(3.05, 3.2, 0.34, 72)), own(new THREE.MeshStandardMaterial({ color: col('#b7a9f2'), roughness: 0.5, metalness: 0.1 })));
        standBase.position.y = -0.38;
        stand.add(standTop, standRing, standRing2, standBase);
        scene.add(stand);
        const bodyGeo = own(roundedBox(THREE, 0.96, 0.12, 3));
        const stickGeo = own(stickerGeo(THREE, 0.8, 0.13));
        const plastic = own(new THREE.MeshPhysicalMaterial({ color: col('#16171c'), roughness: 0.34, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.25 }));

        const smat = ['#e8283a', '#ff8a1c', '#f7f7f2', '#ffd21f', '#14b85c', '#1f6bff'].map(c => own(new THREE.MeshPhysicalMaterial({ color: col(c), roughness: 0.28, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.1 })));
        const cubeRoot = new THREE.Group();
        scene.add(cubeRoot);

        const CN = 170, cf = new Float32Array(CN * 12), dummy = new THREE.Object3D();
        const conf = new THREE.InstancedMesh(own(new THREE.PlaneGeometry(0.1, 0.17)), own(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })), CN);
        const confCols = [...C.hues, '#ffd21f', '#ff8fab', '#06d6a0'].map(col);
        for (let i = 0; i < CN; i++) conf.setColorAt(i, confCols[i % confCols.length]);
        conf.frustumCulled = false; conf.visible = false; scene.add(conf);
        let confT = -1;

        const saved = api.load() || {};
        let n = [2, 3, 4, 5].includes(saved.n) ? saved.n : 3, cube = null, pieces = [], meshes = [];
        let state = 'free', moves = 0, hist = [], queue = [], anim = null, t0 = 0, lastTick = performance.now(), lastShown = '';
        let yaw = 0.62, pitch = 0.48, vyaw = 0, vpitch = 0, camDist = 10.4, camD = 10.4, spin = -1, drag = null;
        const Z = new THREE.Vector3(0, 0, 1), tv = new THREE.Vector3(), lp = new THREE.Vector3(), pa = new THREE.Vector3(), pb = new THREE.Vector3();
        const AX = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
        const rm = new THREE.Matrix4(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();

        function sync(i) {
          const c = cube.cubies[i], r = c.rot, p = c.pos, g = pieces[i].g;
          g.matrix.set(r[0], r[1], r[2], p[0] / 2, r[3], r[4], r[5], p[1] / 2, r[6], r[7], r[8], p[2] / 2, 0, 0, 0, 1);
          g.matrixWorldNeedsUpdate = true;
        }
        function build() {
          pieces.forEach(p => cubeRoot.remove(p.g));
          cube = cubeNew(n); pieces = []; meshes = []; queue = []; anim = null;
          cube.cubies.forEach((c, i) => {
            const g = new THREE.Group();
            g.matrixAutoUpdate = false;
            const body = new THREE.Mesh(bodyGeo, plastic);
            body.castShadow = true; body.userData.i = i; g.add(body); meshes.push(body);
            for (const [a, s] of c.st) {
              const m = new THREE.Mesh(stickGeo, smat[a * 2 + (s > 0 ? 0 : 1)]);
              tv.set(0, 0, 0).setComponent(a, s);
              m.quaternion.setFromUnitVectors(Z, tv); m.position.copy(tv).multiplyScalar(0.468);
              m.userData.i = i; g.add(m); meshes.push(m);
            }
            cubeRoot.add(g);
            pieces.push({ g, base: new THREE.Matrix4() });
            sync(i);
          });
          floor.position.y = -(n * 0.5 + 0.8);
          stand.position.y = floor.position.y - 0.012;
          camDist = ({ 2: 7.8, 3: 10.4, 4: 13.2, 5: 16 })[n] * (w < h ? 1.5 : 1);
        }
        function setMoves(v) { moves = v; mvEl.textContent = v; api.score(v); }
        function setTag() {
          tag.textContent = `${n}x${n} · ${{ free: 'Free play', scrambling: 'Scrambling…', ready: 'Timer starts on first turn', solving: 'Solving', won: 'Solved!' }[state]}`;
        }
        function resetRun(st) { state = st; hist = []; setMoves(0); tmEl.textContent = '0:00.0'; lastShown = ''; setTag(); }
        function scrambleMoves() { for (const s of cubeScramble(cube.m, ({ 2: 12, 3: 20, 4: 40, 5: 60 })[n])) queue.push({ ...s, kind: 'scramble' }); }
        function scramble() {
          build(); resetRun('scrambling'); scrambleMoves(); api.sfx('pop');
        }
        function userMove(axis, layer, dir) {
          if (state === 'scrambling' || state === 'won') return;
          if (state === 'ready') { state = 'solving'; t0 = performance.now(); setTag(); }
          queue.push({ axis, layer, dir, kind: 'user' });
          hist.push({ axis, layer, dir });
          if (anim) anim.dur = Math.min(anim.dur, 0.1);
          setMoves(moves + 1); api.sfx('tick');
        }
        function undo() {
          if (state === 'scrambling' || state === 'won' || !hist.length) return;
          const m = hist.pop();
          queue.push({ axis: m.axis, layer: m.layer, dir: -m.dir, kind: 'undo' });
          if (anim) anim.dur = Math.min(anim.dur, 0.1);
          setMoves(Math.max(0, moves - 1)); api.sfx('tap');
        }
        function win() {
          state = 'won'; setTag();
          const secs = (performance.now() - t0) / 1000;
          let isNew, best;
          if (n === 3) { isNew = api.submit(moves); best = api.best; }
          else {
            const s = api.load() || {};
            const k = 'best' + n;
            isNew = !s[k] || moves < s[k];
            if (isNew) api.save({ ...s, [k]: moves });
            best = isNew ? moves : s[k];
          }
          spin = 0; confetti(); api.sfx('win');
          const ov = {
            kicker: isNew ? 'New best!' : 'Solved!', title: 'Cube solved',
            text: n === 3 ? 'Every face is one colour again. Can you do it in fewer moves?' : `${n}x${n} records are kept apart from the 3x3 leaderboard.`,
            stats: [['Moves', moves], ['Time', fmtT(secs)], [`${n}x${n} best`, best == null ? '—' : best]],
            button: 'Scramble again', onAction: scramble, secondary: 'Free play', onSecondary: () => resetRun('free')
          };
          api.timeout(() => { if (state === 'won') api.overlay(ov); }, 1500);
        }
        function stepTurns(dt) {
          if (!anim && queue.length) {
            const m = queue.shift(), list = [];
            cube.cubies.forEach((c, i) => { if (c.pos[m.axis] === m.layer) { list.push(i); pieces[i].base.copy(pieces[i].g.matrix); } });
            cubeTurn(cube, m.axis, m.layer, m.dir);
            anim = { m, list, t: 0, dur: m.kind === 'scramble' ? 0.075 : queue.length ? 0.1 : 0.2 };
          }
          if (!anim) return;
          anim.t += dt;
          const k = Math.min(1, anim.t / anim.dur), e = 1 - Math.pow(1 - k, 3);
          rm.makeRotationAxis(AX[anim.m.axis], e * anim.m.dir * Math.PI / 2);
          for (const i of anim.list) { const g = pieces[i].g; g.matrix.multiplyMatrices(rm, pieces[i].base); g.matrixWorldNeedsUpdate = true; }
          if (k < 1) return;
          const m = anim.m;
          anim.list.forEach(i => sync(i));
          anim = null;
          if (m.kind === 'scramble' && !queue.length) {
            if (cubeSolved(cube)) scrambleMoves();
            else { state = 'ready'; setTag(); api.sfx('pop'); }
          } else if (state === 'solving' && !queue.length && cubeSolved(cube)) win();
        }
        function confetti() {
          confT = 0; conf.visible = true;
          for (let i = 0; i < CN; i++) {
            const o = i * 12, a = rand(0, TAU), up = rand(0.2, 1), sp = rand(3, 7.5);
            cf[o] = Math.cos(a) * 0.6; cf[o + 1] = rand(-0.5, 0.8); cf[o + 2] = Math.sin(a) * 0.6;
            cf[o + 3] = Math.cos(a) * sp * (1 - up * 0.5); cf[o + 4] = up * sp * 1.1 + 2; cf[o + 5] = Math.sin(a) * sp * (1 - up * 0.5);
            for (let k = 6; k < 9; k++) cf[o + k] = rand(0, TAU);
            for (let k = 9; k < 12; k++) cf[o + k] = rand(-9, 9);
          }
        }
        function stepConfetti(dt) {
          if (confT < 0) return;
          confT += dt;
          const dr = Math.exp(-1.4 * dt);
          for (let i = 0; i < CN; i++) {
            const o = i * 12;
            cf[o + 3] *= dr; cf[o + 4] = cf[o + 4] * dr - 7 * dt; cf[o + 5] *= dr;
            for (let k = 0; k < 3; k++) { cf[o + k] += cf[o + 3 + k] * dt; cf[o + 6 + k] += cf[o + 9 + k] * dt; }
            dummy.position.set(cf[o], cf[o + 1], cf[o + 2]);
            dummy.rotation.set(cf[o + 6], cf[o + 7], cf[o + 8]);
            dummy.scale.setScalar(confT > 2.6 ? Math.max(0, 1 - (confT - 2.6) * 2.5) : 1);
            dummy.updateMatrix();
            conf.setMatrixAt(i, dummy.matrix);
          }
          conf.instanceMatrix.needsUpdate = true;
          if (confT > 3) { confT = -1; conf.visible = false; }
        }

        api.on(canvas, 'pointerdown', e => {
          if (drag || e.button > 0) return;
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
          drag = { id: e.pointerId, kind: 'orbit', x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: e.timeStamp };
          vyaw = vpitch = 0;
          if (state === 'scrambling' || state === 'won') return;
          const p = toLocal(e);
          ndc.set(p.nx, p.ny); ray.setFromCamera(ndc, camera);
          const hit = ray.intersectObjects(meshes, false)[0];
          if (!hit) return;
          const i = hit.object.userData.i, c = cube.cubies[i];
          lp.copy(hit.point); pieces[i].g.worldToLocal(lp);
          let la = 0;
          if (Math.abs(lp.y) > Math.abs(lp.getComponent(la))) la = 1;
          if (Math.abs(lp.z) > Math.abs(lp.getComponent(la))) la = 2;
          const ls = lp.getComponent(la) > 0 ? 1 : -1;

          const wn = [c.rot[la] * ls, c.rot[3 + la] * ls, c.rot[6 + la] * ls], fa = wn[0] ? 0 : wn[1] ? 1 : 2;
          Object.assign(drag, { kind: 'turn', i, fa, s: wn[fa] });
        });
        api.on(canvas, 'pointermove', e => {
          if (!drag || e.pointerId !== drag.id) return;
          if (drag.kind === 'orbit') {
            const k = 3.4 / canvas.getBoundingClientRect().width, dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
            const dt = Math.max(0.008, (e.timeStamp - drag.lt) / 1000);
            yaw -= dx * k; pitch = clamp(pitch + dy * k, -1.35, 1.35);
            vyaw = vyaw * 0.4 - dx * k / dt * 0.6; vpitch = vpitch * 0.4 + dy * k / dt * 0.6;
            drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = e.timeStamp;
          } else if (drag.kind === 'turn') {
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (dx * dx + dy * dy < 64) return;
            const c = cube.cubies[drag.i];
            pa.set(c.pos[0] / 2, c.pos[1] / 2, c.pos[2] / 2);
            pa.setComponent(drag.fa, pa.getComponent(drag.fa) + drag.s * 0.5);
            pb.copy(pa).project(camera);
            const ox = pb.x * w / 2, oy = -pb.y * h / 2;
            let best = -1, bt = 0, bs = 1;
            for (let t = 0; t < 3; t++) {
              if (t === drag.fa) continue;
              pb.copy(pa).setComponent(t, pa.getComponent(t) + 0.5).project(camera);
              const sx = pb.x * w / 2 - ox, sy = -pb.y * h / 2 - oy, d = (dx * sx + dy * sy) / (Math.hypot(sx, sy) || 1);
              if (Math.abs(d) > best) { best = Math.abs(d); bt = t; bs = d > 0 ? 1 : -1; }
            }
            const mv = dragTurn(drag.fa, drag.s, bt, bs);
            drag.kind = 'done';
            userMove(mv.axis, c.pos[mv.axis], mv.dir);
          }
        });
        const endDrag = e => {
          if (!drag || e.pointerId !== drag.id) return;
          if (drag.kind !== 'orbit' || e.timeStamp - drag.lt > 90) vyaw = vpitch = 0;
          drag = null;
        };
        api.on(canvas, 'pointerup', endDrag);
        api.on(canvas, 'pointercancel', endDrag);
        api.on(canvas, 'lostpointercapture', endDrag);
        api.on(window, 'keydown', e => {
          if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
          if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          if (e.code === 'Backspace') { e.preventDefault(); undo(); return; }
          const f = FACES[e.code];
          if (f) {
            if (!e.repeat && !(f[1] === 0 && n % 2 === 0)) userMove(f[0], f[1] * cube.m, e.shiftKey ? -f[2] : f[2]);
            return;
          }
          if (e.code === 'ArrowLeft') vyaw += 2.6;
          else if (e.code === 'ArrowRight') vyaw -= 2.6;
          else if (e.code === 'ArrowUp') vpitch -= 2;
          else if (e.code === 'ArrowDown') vpitch += 2;
        });
        const paintSeg = () => segBtns.forEach(b => b.classList.toggle('on', +b.dataset.n === n));
        segBtns.forEach(b => api.on(b, 'click', () => {
          b.blur();
          n = +b.dataset.n;
          api.save({ ...(api.load() || {}), n });
          build(); resetRun('free'); paintSeg();
        }));
        api.on(scrBtn, 'click', () => { scrBtn.blur(); api.hideOverlay(); scramble(); });
        api.on(undoBtn, 'click', () => { undoBtn.blur(); undo(); });

        build(); paintSeg(); resetRun('free');
        api.overlay({
          kicker: '3D', title: "Rubik's Cube",
          text: 'Drag a sticker to turn its layer and drag the background to look around. Scramble it, then solve it in as few moves as you can.',
          button: 'Scramble', onAction: scramble, secondary: 'Free play'
        });

        api.loop(dt => {
          stepTurns(dt);
          if (!drag || drag.kind !== 'orbit') {
            yaw += vyaw * dt; pitch += vpitch * dt;
            const f = Math.exp(-3.2 * dt);
            vyaw *= f; vpitch *= f;
            if (Math.abs(pitch) > 1.35) { pitch = clamp(pitch, -1.35, 1.35); vpitch = 0; }
          }
          camD += (camDist - camD) * damp(6, dt);
          const cp = Math.cos(pitch);
          camera.position.set(camD * cp * Math.sin(yaw), camD * Math.sin(pitch), camD * cp * Math.cos(yaw));
          camera.lookAt(0, -0.05, 0);
          floorMat.opacity = 0.17 * clamp((pitch - 0.12) / 0.3, 0, 1);
          floor.visible = floorMat.opacity > 0;
          stand.visible = pitch > -0.12;
          if (spin >= 0) {
            spin += dt / 1.6;
            const k = Math.min(1, spin), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
            cubeRoot.rotation.y = e * TAU;
            cubeRoot.position.y = Math.sin(k * Math.PI) * 0.35;
            cubeRoot.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.08);
            if (k >= 1) { spin = -1; cubeRoot.rotation.y = 0; cubeRoot.position.y = 0; }
          }
          stepConfetti(dt);
          const nw = performance.now();
          if (nw - lastTick > 250) t0 += nw - lastTick;
          lastTick = nw;
          if (state === 'solving') { const s = fmtT((performance.now() - t0) / 1000); if (s !== lastShown) tmEl.textContent = lastShown = s; }
          renderer.render(scene, camera);
        });
      }
    }
  });
})();

