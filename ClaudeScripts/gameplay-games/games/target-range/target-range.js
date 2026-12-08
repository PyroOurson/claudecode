
(() => {
  'use strict';
  const C = Ameplay.colors;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const easeOut = t => 1 - (1 - t) * (1 - t) * (1 - t);
  const easeIn = t => t * t * t;
  const backOut = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  const FONT = 'Nunito, system-ui, sans-serif';

  const css3d = id => {
    const g = '.gm-' + id;
    return `
${g}{gap:0}
${g} .w3{position:relative;width:min(100%,960px,calc((100dvh - 250px) * var(--ar,1.6)));aspect-ratio:var(--ar,1.6);border-radius:var(--r);overflow:hidden;background:#bcd6ee;box-shadow:0 22px 44px -28px rgba(31,29,43,.6);touch-action:none}
${g} .w3>canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:0;background:none}
${g} .hud{position:absolute;inset:0;pointer-events:none;color:#fff;font-family:var(--sans);font-weight:900}
${g} .pill{position:absolute;display:flex;align-items:center;gap:10px;padding:7px 15px;border-radius:999px;background:rgba(16,18,36,.46);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:15px;line-height:1.1;white-space:nowrap;box-shadow:0 8px 20px -12px rgba(0,0,0,.6)}
${g} .pill small{font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.75}
${g} .pill b{font-size:20px;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
${g} .tl{left:12px;top:12px}
${g} .tr{right:12px;top:12px}
${g} .tc{left:50%;top:12px;transform:translateX(-50%)}
${g} .ban{position:absolute;left:50%;top:36%;font-size:clamp(30px,7.4vw,76px);letter-spacing:-.035em;line-height:1;white-space:nowrap;text-align:center;opacity:0;transform:translate(-50%,-50%);text-shadow:0 3px 0 rgba(0,0,0,.16),0 10px 34px rgba(0,0,0,.4)}
${g} .ban small{display:block;margin-top:10px;font-size:clamp(12px,1.9vw,18px);letter-spacing:.01em}
${g} .ban.on{animation:${id}-ban 1.7s cubic-bezier(.2,.9,.3,1.2) both}
${g} .pop{position:absolute;font-size:clamp(14px,2.4vw,23px);line-height:1;text-align:center;white-space:nowrap;text-shadow:0 2px 0 rgba(0,0,0,.25),0 4px 14px rgba(0,0,0,.45);animation:${id}-pop .95s ease-out both}
${g} .pop small{display:block;margin-top:3px;font-size:.55em;letter-spacing:.08em}
${g} .hint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);max-width:92%;padding:7px 14px;border-radius:999px;background:rgba(16,18,36,.42);font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .hint:empty{display:none}
@keyframes ${id}-ban{0%{opacity:0;transform:translate(-50%,-50%) scale(.45)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}24%{transform:translate(-50%,-50%) scale(1)}78%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-64%) scale(.98)}}
@keyframes ${id}-pop{0%{opacity:0;transform:translate(-50%,-40%) scale(.6)}14%{opacity:1;transform:translate(-50%,-70%) scale(1.12)}100%{opacity:0;transform:translate(-50%,-210%) scale(1)}}
@media (max-width:560px){${g} .pill{padding:5px 10px;gap:6px;font-size:12px}${g} .pill b{font-size:15px}${g} .pill small{font-size:8.5px}${g} .tl{left:8px;top:8px}${g} .tr{right:8px;top:8px}${g} .tc{top:8px}${g} .hint{font-size:10.5px;bottom:8px;padding:5px 10px;white-space:normal;text-align:center;border-radius:14px;width:max-content}}
`;
  };

  function kit(THREE) {
    const texs = [];
    return {
      tex(w, h, draw, rep) {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        t.encoding = THREE.sRGBEncoding;
        t.anisotropy = 8;
        if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
        texs.push(t);
        return t;
      },
      dispose(scene) {
        const seen = new Set();
        scene.traverse(o => {
          if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
          const m = o.material;
          if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (!seen.has(x)) { seen.add(x); x.dispose(); } });
        });
        texs.forEach(t => t.dispose());
      }
    };
  }

  const uvScale = (geo, su, sv) => {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
    return geo;
  };

  const mergeGeo = (THREE, list) => {
    const P = [], N = [], U = [];
    for (const [g, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0] of list) {
      const q = g.index ? g.toNonIndexed() : g.clone();
      if (rx) q.rotateX(rx);
      if (rz) q.rotateZ(rz);
      q.scale(sx, sy, sz); q.translate(x, y, z);
      P.push(q.attributes.position.array); N.push(q.attributes.normal.array); U.push(q.attributes.uv.array);
      q.dispose();
    }
    const cat = (arr, n) => {
      const out = new Float32Array(arr.reduce((t, a) => t + a.length, 0));
      let o = 0;
      for (const a of arr) { out.set(a, o); o += a.length; }
      return new THREE.BufferAttribute(out, n);
    };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', cat(P, 3)); geo.setAttribute('normal', cat(N, 3)); geo.setAttribute('uv', cat(U, 2));
    return geo;
  };

  function skyDome(THREE, K, scene, top, mid, low, clouds) {
    const t = K.tex(1024, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, top); g.addColorStop(0.24, top); g.addColorStop(0.47, mid); g.addColorStop(0.5, mid); g.addColorStop(1, low);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < clouds; i++) {
        const cx = Math.random() * w, cy = h * rnd(0.3, 0.44), s = rnd(26, 60);
        for (let k = 0; k < 8; k++) {
          const px = cx + rnd(-2.2, 2.2) * s, py = cy + rnd(-0.2, 0.2) * s, r = s * rnd(0.5, 1.05);
          for (const off of [-w, 0, w]) {
            x.save(); x.translate(px + off, py); x.scale(1, 0.42);
            const rg = x.createRadialGradient(0, 0, 0, 0, 0, r);
            rg.addColorStop(0, 'rgba(255,255,255,.62)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
            x.fillStyle = rg; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore();
          }
        }
      }
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(330, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.renderOrder = -1;
    scene.add(m);
    return m;
  }

  function particles(THREE, scene, max, geo, mat, floor = 0, shadow = true) {
    const mesh = new THREE.InstancedMesh(geo, mat, max), d = new THREE.Object3D(), col = new THREE.Color(), ps = [];
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    d.scale.setScalar(0); d.updateMatrix();
    for (let i = 0; i < max; i++) {
      ps.push({ on: false, l: 0, m: 1, s: 1, g: 0, dr: 0, gr: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3() });
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, col.set(0xffffff));
    }
    scene.add(mesh);
    let k = 0, n = 0;
    return {
      spawn(p, vx, vy, vz, color, life, size, g = 9.8, dr = 0, gr = 0) {
        const q = ps[k];
        mesh.setColorAt(k, col.set(color));
        k = (k + 1) % max;
        if (!q.on) n++;
        q.on = true; q.l = q.m = life; q.s = size; q.g = g; q.dr = dr; q.gr = gr;
        q.p.copy(p); q.v.set(vx, vy, vz);
        q.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); q.w.set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14));
        mesh.instanceColor.needsUpdate = true;
      },
      update(dt) {
        if (!n) return;
        for (let i = 0; i < max; i++) {
          const q = ps[i];
          if (!q.on) continue;
          q.l -= dt;
          if (q.l <= 0) {
            q.on = false; n--;
            d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(0);
          } else {
            q.v.y -= q.g * dt;
            if (q.dr) q.v.multiplyScalar(Math.max(0, 1 - q.dr * dt));
            q.p.addScaledVector(q.v, dt);
            q.s += q.gr * dt;
            if (q.p.y < floor) { q.p.y = floor; if (q.v.y < 0) q.v.y *= -0.3; q.v.x *= 0.6; q.v.z *= 0.6; q.w.multiplyScalar(0.6); }
            q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; q.r.z += q.w.z * dt;
            d.position.copy(q.p); d.rotation.copy(q.r); d.scale.setScalar(Math.max(0, q.s) * Math.min(1, q.l / q.m * 4));
          }
          d.updateMatrix();
          mesh.setMatrixAt(i, d.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    };
  }

  function makeUi(api, root, canvas, ar) {
    const wrap = document.createElement('div');
    wrap.className = 'w3';
    wrap.style.setProperty('--ar', ar);
    canvas.removeAttribute('style');
    root.append(wrap);
    wrap.append(canvas);
    const hud = document.createElement('div');
    hud.className = 'hud';
    wrap.append(hud);
    const el = (cls, html = '', parent = hud) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; parent.append(e); return e; };
    const ban = el('ban');
    return {
      wrap, hud, el,
      banner(t, sub, color) {
        ban.innerHTML = t + (sub ? `<small>${sub}</small>` : '');
        ban.style.color = color || '#fff';
        ban.classList.remove('on'); void ban.offsetWidth; ban.classList.add('on');
      },
      pop(t, x, y, color) {
        const p = el('pop', t);
        p.style.left = x + '%'; p.style.top = y + '%'; p.style.color = color || '#fff';
        api.timeout(() => p.remove(), 1000);
      }
    };
  }

  const COARSE = matchMedia('(pointer: coarse)').matches;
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
  function boot(api, run, root) {
    let dead = false, cleanup = null;
    const tall = root.clientWidth && root.clientWidth < 560;
    api.gl(tall ? 640 : 960, tall ? 800 : 600).then(gl => { if (gl && !dead && api.alive) { cleanup = run(gl); fitPR(api, gl); } }).catch(e => {
      if (dead || !api.alive) return;
      console.error('[gameplay 3D]', e);
      api.overlay({ kicker: '3D', title: '3D unavailable', text: 'This game needs WebGL. Try enabling hardware acceleration or another browser.', button: null });
    });
    return { destroy() { dead = true; if (cleanup) { const c = cleanup; cleanup = null; c(); } } };
  }



  function range(root, api, gl) {
    const { THREE, renderer, canvas } = gl, V3 = THREE.Vector3;
    const K = kit(THREE), ui = makeUi(api, root, canvas, gl.w / gl.h), keys = api.keys;
    const fine = matchMedia('(pointer: fine)').matches, lockable = 'requestPointerLock' in canvas;
    renderer.toneMappingExposure = 1.05;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xdde7ee, 80, 300);
    skyDome(THREE, K, scene, '#4a93df', '#d7eaf8', '#e9ddc8', 16);
    const cam = new THREE.PerspectiveCamera(gl.w < gl.h ? 72 : 55, gl.w / gl.h, 0.03, 600);
    cam.rotation.order = 'YXZ'; cam.position.set(0, 1.6, 0); scene.add(cam);
    scene.add(new THREE.HemisphereLight(0xdcecff, 0xc9a873, 0.85));
    const sun = new THREE.DirectionalLight(0xfff0d6, 1.65);
    sun.position.set(-14, 26, 12); sun.target.position.set(0, 0, -16);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 2, far: 95 });
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun, sun.target);

    const d = new THREE.Object3D(), col = new THREE.Color(), env = [];
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85 }, o));
    const add = (geo, mat, x, y, z, o = {}) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = true;
      (o.parent || scene).add(m);
      if (o.fx) { m.userData.fx = o.fx; env.push(m); }
      return m;
    };
    const SAND = '#d4b585', WOOD = '#7a5636';

    const sandTex = K.tex(512, 512, (x, w, h) => {
      x.fillStyle = '#d8ba8c'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const px = Math.random() * w, py = Math.random() * h, r = rnd(30, 90), dark = Math.random() < 0.5;
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, dark ? 'rgba(150,110,60,.16)' : 'rgba(255,240,210,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
      }
      for (let i = 0; i < 30000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(120,88,48,.2)' : 'rgba(255,246,222,.25)'; x.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
      for (let i = 0; i < 260; i++) {
        const px = Math.random() * w, py = Math.random() * h, r = rnd(1, 3);
        x.fillStyle = pick(['#a58a66', '#8f7a63', '#b9a083']); x.beginPath(); x.ellipse(px, py, r * 1.3, r, rnd(0, 3), 0, 7); x.fill();
        x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(px - r * 0.5, py - r * 0.6, r * 0.6, r * 0.4);
      }
    }, [80, 80]);
    add(new THREE.PlaneGeometry(600, 600), M(0xffffff, { map: sandTex, roughness: 1 }), 0, 0, 0, { cast: false, fx: SAND }).rotation.x = -Math.PI / 2;

    const plankTex = K.tex(512, 256, (x, w, h) => {
      const n = 8, pw = w / n;
      for (let i = 0; i < n; i++) {
        x.fillStyle = `hsl(${rnd(24, 32)},${rnd(38, 52)}%,${rnd(38, 50)}%)`; x.fillRect(i * pw, 0, pw, h);
        for (let k = 0; k < 18; k++) {
          const gx = i * pw + rnd(3, pw - 3);
          x.strokeStyle = `rgba(70,40,15,${rnd(0.08, 0.22)})`; x.lineWidth = rnd(0.6, 1.6);
          x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + rnd(-6, 6), h * 0.3, gx + rnd(-6, 6), h * 0.7, gx + rnd(-3, 3), h); x.stroke();
        }
        x.fillStyle = 'rgba(40,20,8,.55)'; x.fillRect(i * pw, 0, 2.5, h);
        x.fillStyle = 'rgba(255,240,210,.14)'; x.fillRect(i * pw + 2.5, 0, 2, h);
        x.fillStyle = '#3b2b1e'; for (const ny of [18, h - 18]) { x.beginPath(); x.arc(i * pw + pw / 2, ny, 2.2, 0, 7); x.fill(); }
      }
    }, [1, 1]);
    const woodM = M(0xffffff, { map: plankTex }), darkWoodM = M(0x6b4a2f, { roughness: 0.9 }), steelM = M(0x7d848f, { roughness: 0.35, metalness: 0.7 }), concreteM = M(0xa7a9ad, { roughness: 0.95 });


    const postGeo = new THREE.BoxGeometry(0.3, 3.3, 0.3);
    const postList = [];
    for (const s of [-1, 1]) {
      add(uvScale(new THREE.BoxGeometry(0.3, 3, 48), 23, 1), woodM, s * 17, 1.5, -22, { fx: WOOD });
      for (let z = 1; z > -46; z -= 4) postList.push([postGeo, s * 16.8, 1.65, z]);
    }
    add(mergeGeo(THREE, postList), darkWoodM, 0, 0, 0, { fx: WOOD });
    const flagShape = new THREE.Shape();
    flagShape.moveTo(-0.17, 0); flagShape.lineTo(0.17, 0); flagShape.lineTo(0, -0.4); flagShape.closePath();
    const NF = 44, flags = new THREE.InstancedMesh(new THREE.ShapeGeometry(flagShape), M(0xffffff, { roughness: 0.8, side: THREE.DoubleSide }), NF), strPos = [];
    let fi = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 22; i++) {
      const z = 0.5 - i * 2.1, sag = 0.16 * Math.sin(((i % 2) ? 0.75 : 0.25) * Math.PI), y = 3.12 - sag * 0.6;
      d.position.set(s * 16.62, y, z); d.rotation.set(0, Math.PI / 2, rnd(-0.12, 0.12)); d.scale.setScalar(1); d.updateMatrix();
      flags.setMatrixAt(fi, d.matrix); flags.setColorAt(fi++, col.set(pick(['#ef4f4f', '#ffc93f', '#3d8bfd', '#f6f2e6', '#22b07d', '#ff7a45'])));
      strPos.push(s * 16.62, 3.15 - sag * 0.2, z + 1.05, s * 16.62, 3.15 - sag * 0.2, z - 1.05);
    }
    scene.add(flags);
    const strGeo = new THREE.BufferGeometry();
    strGeo.setAttribute('position', new THREE.Float32BufferAttribute(strPos, 3));
    scene.add(new THREE.LineSegments(strGeo, new THREE.LineBasicMaterial({ color: 0x3b2b1e })));
    add(new THREE.SphereGeometry(1, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0xb89a70, { map: sandTex, roughness: 1 }), 0, 0, -50, { fx: SAND }).scale.set(36, 7.5, 9);
    const hillGeo = new THREE.IcosahedronGeometry(1, 3), hp = hillGeo.attributes.position, hv = new V3();
    for (let i = 0; i < hp.count; i++) { hv.fromBufferAttribute(hp, i); const f = 1 + 0.08 * Math.sin(hv.x * 5.1 + hv.z * 2.3) + 0.06 * Math.cos(hv.z * 6.7 - hv.y * 3.1); hp.setXYZ(i, hv.x * f, hv.y * f, hv.z * f); }
    hillGeo.computeVertexNormals();
    const hills = new THREE.InstancedMesh(hillGeo, M(0xffffff, { roughness: 1, flatShading: true }), 9);
    for (let i = 0; i < 9; i++) {
      d.position.set(lerp(-180, 180, i / 8) + rnd(-15, 15), -rnd(4, 10), rnd(-125, -180)); d.rotation.set(0, rnd(0, 6), 0); d.scale.set(rnd(34, 58), rnd(18, 32), rnd(24, 36)); d.updateMatrix();
      hills.setMatrixAt(i, d.matrix); hills.setColorAt(i, col.set(pick(['#7fb35b', '#6da24f', '#93bd68', '#a3a865', '#86ad5e'])));
    }
    scene.add(hills);
    const coneGeo = new THREE.ConeGeometry(1, 1, 7), trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1, 6);
    coneGeo.translate(0, 0.5, 0); trunkGeo.translate(0, 0.5, 0);
    const NT = 36, trees = new THREE.InstancedMesh(coneGeo, M(0xffffff, { flatShading: true }), NT), trunks = new THREE.InstancedMesh(trunkGeo, darkWoodM, NT);
    for (let i = 0; i < NT; i++) {
      const x = (i % 2 ? 1 : -1) * rnd(19.5, 50), z = rnd(6, -80), h = rnd(4.5, 9), r = h * rnd(0.26, 0.34);
      d.rotation.set(0, rnd(0, 6), 0);
      d.position.set(x, 0, z); d.scale.set(1, h * 0.3, 1); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
      d.position.set(x, h * 0.25, z); d.scale.set(r, h * 0.8, r); d.updateMatrix(); trees.setMatrixAt(i, d.matrix);
      trees.setColorAt(i, col.set(pick(['#3f7d3a', '#4b8f45', '#356b35', '#5a9a4a'])));
    }
    trees.castShadow = trunks.castShadow = true;
    scene.add(trees, trunks);


    add(uvScale(new THREE.BoxGeometry(2.8, 0.08, 0.7), 2, 0.3), woodM, 0, 1.08, -0.75, { fx: WOOD });
    add(uvScale(new THREE.BoxGeometry(2.8, 1.04, 0.06), 2, 1), woodM, 0, 0.52, -1.08, { fx: WOOD });
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.14, 2.8, 0.14), darkWoodM, s * 1.55, 1.4, -1.15, { fx: WOOD });
    add(uvScale(new THREE.BoxGeometry(3.6, 0.12, 2.6), 3, 1), woodM, 0, 2.82, -0.2, { fx: WOOD });
    const benchTrim = [];
    for (const rx of [-1.3, -0.45, 0.45, 1.3]) benchTrim.push([new THREE.BoxGeometry(0.1, 0.16, 2.5), rx, 2.7, -0.2]);
    for (const sx of [-1, 1]) {
      benchTrim.push([new THREE.BoxGeometry(0.08, 0.7, 0.08), sx * 1.38, 2.5, -1.1, 1, 1, 1, 0, sx * 0.7]);
      benchTrim.push([new THREE.BoxGeometry(0.1, 0.1, 0.9), sx * 1.55, 0.06, -0.75]);
    }
    benchTrim.push([new THREE.BoxGeometry(3.7, 0.18, 0.08), 0, 2.74, 1.14], [new THREE.BoxGeometry(2.8, 0.1, 0.1), 0, 0.1, -1.1]);
    add(mergeGeo(THREE, benchTrim), darkWoodM, 0, 0, 0, { fx: WOOD });
    add(new THREE.BoxGeometry(0.2, 0.09, 0.13), M(0xc8a24a, { roughness: 0.6 }), -1.15, 1.165, -0.6, { cast: false });
    add(new THREE.BoxGeometry(0.22, 0.09, 0.14), M(0x3f5530, { roughness: 0.6 }), -0.95, 1.165, -0.85);
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.006, 0.006, 0.03, 8), M(0xd9a441, { roughness: 0.3, metalness: 0.85 }), -0.5 + i * 0.05, 1.135, -0.6 - i * 0.03).rotation.z = Math.PI / 2;


    for (const dz of [10, 20, 30]) {
      const t = K.tex(128, 64, (x, w, h) => {
        x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, w, h); x.strokeStyle = '#d64545'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6);
        x.fillStyle = '#2a2633'; x.font = `900 34px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(dz + ' m', w / 2, h / 2 + 2);
      });
      const fm = M(0xffffff, { map: t, roughness: 0.7 });
      for (const s of [-1, 1]) {
        add(new THREE.BoxGeometry(1.1, 0.55, 0.05), [darkWoodM, darkWoodM, darkWoodM, darkWoodM, fm, darkWoodM], s * 15.6, 2.3, -dz, { fx: WOOD });
        add(new THREE.BoxGeometry(0.08, 2.1, 0.08), darkWoodM, s * 15.6, 1.05, -dz - 0.05, { fx: WOOD });
      }
    }
    const barrelGeo = mergeGeo(THREE, [[new THREE.CylinderGeometry(0.4, 0.4, 0.9, 16), 0, 0.45, 0], [new THREE.CylinderGeometry(0.415, 0.415, 0.05, 16), 0, 0.22, 0], [new THREE.CylinderGeometry(0.415, 0.415, 0.05, 16), 0, 0.68, 0]]);
    const barrels = new THREE.InstancedMesh(barrelGeo, M(0xffffff, { roughness: 0.55, metalness: 0.2 }), 7);
    [[-15.6, -3.2, '#c0392b'], [-15.1, -4.4, '#2f6fb5'], [15.5, -3.6, '#2f6fb5'], [15.9, -5.0, '#c0392b'], [15.2, -11.5, '#2e8b57'], [-15.7, -13.5, '#2e8b57'], [-15.2, -29, '#c0392b']].forEach(([x, z, c], i) => {
      d.position.set(x, 0, z); d.rotation.set(0, rnd(0, 6), 0); d.scale.setScalar(1); d.updateMatrix(); barrels.setMatrixAt(i, d.matrix); barrels.setColorAt(i, col.set(c));
    });
    barrels.castShadow = true; barrels.receiveShadow = true; scene.add(barrels);
    const crateGeo = mergeGeo(THREE, [[new THREE.BoxGeometry(0.8, 0.8, 0.8), 0, 0.4, 0], [new THREE.BoxGeometry(0.86, 0.08, 0.86), 0, 0.04, 0], [new THREE.BoxGeometry(0.86, 0.08, 0.86), 0, 0.76, 0], [new THREE.BoxGeometry(0.08, 0.8, 0.86), -0.39, 0.4, 0], [new THREE.BoxGeometry(0.08, 0.8, 0.86), 0.39, 0.4, 0]]);
    const crates = add(crateGeo, M(0x9b7a4c, { roughness: 0.85 }), 14.6, 0, -8.2);
    add(crateGeo, M(0x8a6a40, { roughness: 0.85 }), -14.8, 0, -7.3).rotation.y = 0.5;
    crates.rotation.y = -0.3;
    const crate2 = add(crateGeo, M(0x9b7a4c, { roughness: 0.85 }), 14.9, 0.8, -8.6); crate2.scale.setScalar(0.8); crate2.rotation.y = 0.4;
    const bagGeo = new THREE.SphereGeometry(0.3, 10, 8), bags = new THREE.InstancedMesh(bagGeo, M(0xb9a27a, { roughness: 1 }), 36);
    let bi = 0;
    for (const s of [-1, 1]) for (const [ox, oz] of [[1.35, -0.6], [1.35, 0], [1.35, 0.6], [0.65, 1.3], [0, 1.3], [-0.65, 1.3], [0.65, -1.3], [0, -1.3], [-0.65, -1.3]]) for (let lv = 0; lv < 2; lv++) {
      const alongZ = Math.abs(ox) > 1;
      d.position.set(s * 14.3 + s * ox, 0.16 + lv * 0.2, -17.5 + oz); d.rotation.set(0, (alongZ ? Math.PI / 2 : 0) + rnd(-0.15, 0.15), 0); d.scale.set(1, 0.55, 0.75); d.updateMatrix();
      bags.setMatrixAt(bi++, d.matrix);
    }
    bags.castShadow = true; bags.receiveShadow = true; scene.add(bags);
    const sockTex = K.tex(64, 128, (x, w, h) => {
      for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ff6a1f'; x.fillRect(0, i * h / 6, w, h / 6); }
    });
    const sockM = new THREE.MeshStandardMaterial({ map: sockTex, roughness: 0.8, side: THREE.DoubleSide });
    const windsock = new THREE.Group(); windsock.position.set(-19.5, 0, -9); scene.add(windsock);
    add(new THREE.CylinderGeometry(0.05, 0.08, 5.4, 8), steelM, 0, 2.7, 0, { parent: windsock });
    add(new THREE.TorusGeometry(0.3, 0.02, 6, 16), steelM, 0.32, 5.35, 0, { parent: windsock, cast: false }).rotation.y = Math.PI / 2;
    const sockCone = add(new THREE.CylinderGeometry(0.3, 0.13, 1.6, 12, 4, true), sockM, 1.1, 5.25, 0, { parent: windsock, cast: false });
    sockCone.rotation.z = -Math.PI / 2 - 0.15;
    const bushGeo = new THREE.IcosahedronGeometry(1, 1), bushes = new THREE.InstancedMesh(bushGeo, M(0xffffff, { roughness: 1, flatShading: true }), 26);
    for (let i = 0; i < 26; i++) {
      const sd = i % 2 ? 1 : -1, r = rnd(0.45, 1.1);
      d.position.set(sd * rnd(18.2, 21), r * 0.5, rnd(2, -44)); d.rotation.set(rnd(0, 6), rnd(0, 6), 0); d.scale.set(r * 1.3, r * 0.8, r * 1.1); d.updateMatrix();
      bushes.setMatrixAt(i, d.matrix); bushes.setColorAt(i, col.set(pick(['#5f8f3f', '#4d8036', '#76a04a', '#6d9142'])));
    }
    bushes.castShadow = true; scene.add(bushes);
    const slotM = new THREE.MeshBasicMaterial({ color: 0x1b1a20 });
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(1.8, 1.1, 1.8), concreteM, s * 14.3, 0.55, -17.5, { fx: '#c9c4bb' });
      add(new THREE.BoxGeometry(2, 0.12, 2), darkWoodM, s * 14.3, 1.16, -17.5, { fx: WOOD });
      add(new THREE.PlaneGeometry(0.9, 0.32), slotM, s * (14.3 - 0.91), 0.75, -17.5, { cast: false }).rotation.y = -s * Math.PI / 2;
    }


    const R = 0.7, RINGS = [[1, '#f6f2e6'], [0.8, '#2b2a35'], [0.6, '#3d8bfd'], [0.4, '#ef4f4f'], [0.2, '#ffc93f']], RING_COL = ['#ffc93f', '#ef4f4f', '#3d8bfd', '#2b2a35', '#f6f2e6'];
    const faceTex = K.tex(256, 256, (x, w) => {
      const c = w / 2;
      RINGS.forEach(([r, cl]) => { x.fillStyle = cl; x.beginPath(); x.arc(c, c, r * c - 1, 0, 7); x.fill(); });
      x.lineWidth = 1.2;
      [0.9, 0.7, 0.5, 0.3, 0.1].forEach((r, i) => { x.strokeStyle = i ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(c, c, r * c, 0, 7); x.stroke(); });
      x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 1.6;
      RINGS.forEach(([r]) => { x.beginPath(); x.arc(c, c, r * c - 1, 0, 7); x.stroke(); });
      x.strokeStyle = '#2b2a35'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(c - 5, c); x.lineTo(c + 5, c); x.moveTo(c, c - 5); x.lineTo(c, c + 5); x.stroke();
      for (let i = 0; i < 2500; i++) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(Math.random() * w, Math.random() * w, 1, 1); }
    });
    const faceGeo = new THREE.CylinderGeometry(R, R, 0.06, 48);
    faceGeo.rotateX(Math.PI / 2);
    const faceMats = [M(0x5a3d26), M(0xffffff, { map: faceTex, roughness: 0.8 }), woodM];
    const legGeo = new THREE.BoxGeometry(0.07, 1.25, 0.05), holeGeo = new THREE.CircleGeometry(0.035, 10), holeM = new THREE.MeshBasicMaterial({ color: 0x17120e });
    const rimGeo = mergeGeo(THREE, [[new THREE.TorusGeometry(R + 0.01, 0.035, 8, 40), 0, 1.55, 0.02], [new THREE.TorusGeometry(R + 0.01, 0.035, 8, 40), 0, 1.55, -0.02], [new THREE.BoxGeometry(0.64, 0.07, 0.04), 0, 1.0, -0.05], [new THREE.BoxGeometry(0.64, 0.07, 0.04), 0, 0.35, -0.05], [new THREE.BoxGeometry(0.12, 0.1, 0.07), 0, 0.85, 0.0]]);
    const boards = [], swings = [];
    function board(x, z, kind) {
      const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
      const hinge = new THREE.Group(); g.add(hinge);
      const face = add(faceGeo, faceMats, 0, 1.55, 0, { parent: hinge });
      add(rimGeo, darkWoodM, 0, 0, 0, { parent: hinge });
      for (const s of [-1, 1]) add(legGeo, darkWoodM, s * 0.32, 0.62, -0.06, { parent: hinge });
      const T = { kind, g, hinge, face, st: 'down', t: 0, life: 0, hit: false, holes: [], mult: kind === 'pop' ? 1 : 2 };
      face.userData.t = T; hinge.rotation.x = -Math.PI / 2; g.visible = false;
      boards.push(T);
      return T;
    }
    const SLOTS = [[-7, -10], [-2.5, -11.5], [3, -10.5], [7.8, -12], [-10, -16.5], [-5, -17.5], [0.5, -16.5], [5.5, -18], [10.5, -17], [-7.5, -24], [-2, -25], [3.5, -23.5], [8.5, -25.5], [-12, -27]];
    const barrierGeo = uvScale(new THREE.BoxGeometry(1.9, 0.58, 0.14), 2.2, 0.35);
    const pops = SLOTS.map(([x, z]) => { add(barrierGeo, woodM, x, 0.29, z + 0.6, { fx: WOOD }); return board(x, z, 'pop'); });
    const RAILS = [{ z: -14, a: 8.5, w: 0.42, ph: 0 }, { z: -21.5, a: 10, w: -0.5, ph: 2 }];
    for (const r of RAILS) {
      add(uvScale(new THREE.BoxGeometry(2 * r.a + 3, 0.62, 0.16), 12, 0.35), woodM, 0, 0.31, r.z + 0.6, { fx: WOOD });
      add(new THREE.CylinderGeometry(0.04, 0.04, 2 * r.a + 2.4, 8), steelM, 0, 0.32, r.z, { fx: '#d0d4da' }).rotation.z = Math.PI / 2;
      r.T = board(0, r.z, 'rail');
    }
    const chainGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6);
    for (const [sx, sz] of [[-10.5, -19.5], [10.8, -22]]) {
      for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.14, 4.6, 0.14), darkWoodM, sx + s * 1.25, 2.3, sz, { fx: WOOD });
      add(new THREE.BoxGeometry(2.7, 0.16, 0.16), darkWoodM, sx, 4.55, sz, { fx: WOOD });
      const pivot = new THREE.Group(); pivot.position.set(sx, 4.45, sz); scene.add(pivot);
      const inner = new THREE.Group(); pivot.add(inner);
      for (const s of [-1, 1]) add(chainGeo, steelM, s * 0.35, -0.7, 0, { parent: inner });
      const face = add(faceGeo, faceMats, 0, -2.1, 0, { parent: inner });
      add(rimGeo, darkWoodM, 0, -3.65, 0, { parent: inner });
      const S = { kind: 'swing', pivot, inner, face, on: false, fold: 1, ph: rnd(0, 6), spin: 0, holes: [], mult: 2 };
      face.userData.t = S; swings.push(S);
    }
    const clayGeo = new THREE.LatheGeometry([[0, -0.045], [0.1, -0.045], [0.17, -0.04], [0.21, -0.012], [0.242, 0.012], [0.246, 0.026], [0.2, 0.03], [0.12, 0.04], [0.06, 0.056], [0, 0.058]].map(([x, y]) => new THREE.Vector2(x, y)), 28), clayM = M(0xff7a2e, { roughness: 0.4 }), hbGeo = new THREE.SphereGeometry(0.5, 8, 6), hbM = new THREE.MeshBasicMaterial({ visible: false });
    const clays = Array.from({ length: 6 }, () => {
      const m = add(clayGeo, clayM, 0, -5, 0), hb = new THREE.Mesh(hbGeo, hbM);
      m.visible = false; m.add(hb);
      const c = { kind: 'clay', m, hb, on: false, v: new V3() };
      hb.userData.t = c;
      return c;
    });


    const gun = new THREE.Group(); gun.scale.setScalar(0.72); cam.add(gun);
    const gunSteel = M(0x434a55, { roughness: 0.28, metalness: 0.5, emissive: 0x0d1118 }), gunDark = M(0x1d2026, { roughness: 0.5, metalness: 0.5 }), gloveM = M(0x34343f, { roughness: 0.9 });
    const roundBox = (w, h, len, r) => {
      const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
      s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
      s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
      const g = new THREE.ExtrudeGeometry(s, { depth: len - 2 * r, bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r, bevelSegments: 2, curveSegments: 3 });
      g.translate(0, 0, -(len - 2 * r) / 2);
      return g;
    };
    const gp = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; gun.add(m); return m; };
    const slide = gp(roundBox(0.046, 0.05, 0.27, 0.008), gunSteel, 0, 0.045, -0.1);
    for (let k = 0; k < 6; k++) gp(new THREE.BoxGeometry(0.05, 0.03, 0.003), gunDark, 0, 0.047, 0.005 - k * 0.008);
    gp(new THREE.BoxGeometry(0.02, 0.006, 0.05), gunDark, 0.012, 0.069, -0.07);
    gp(new THREE.BoxGeometry(0.05, 0.006, 0.17), M(C.accent, { roughness: 0.4, metalness: 0.3 }), 0, 0.03, -0.125);
    gp(roundBox(0.042, 0.032, 0.2, 0.007), gunDark, 0, 0.006, -0.085);
    gp(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 12), gunDark, 0, 0.045, -0.24, Math.PI / 2);
    gp(roundBox(0.04, 0.062, 0.13, 0.012), M(0x2c2622, { roughness: 0.95 }), 0, -0.06, 0.015, 0.28 - Math.PI / 2);
    gp(new THREE.TorusGeometry(0.022, 0.005, 6, 14, Math.PI), gunDark, 0, -0.012, -0.06, Math.PI).rotation.y = Math.PI / 2;
    gp(new THREE.BoxGeometry(0.008, 0.012, 0.01), gunDark, 0, 0.078, -0.225);
    gp(new THREE.BoxGeometry(0.03, 0.012, 0.012), gunDark, 0, 0.078, 0.025);
    gp(roundBox(0.072, 0.085, 0.1, 0.02), gloveM, 0.004, -0.065, 0.028, 0.28 - Math.PI / 2);
    gp(roundBox(0.022, 0.024, 0.075, 0.009), gloveM, -0.035, -0.01, -0.02, 0.1);
    const sleeveM = M(0x3a4963, { roughness: 0.85 }), cuffTrim = M(0xe9e6df, { roughness: 0.8 }), dotM = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
    const sleeve = gp(new THREE.CylinderGeometry(0.046, 0.056, 0.26, 14), sleeveM, 0.012, -0.17, 0.115, 0.7);
    const cuff = gp(new THREE.CylinderGeometry(0.049, 0.049, 0.03, 14), cuffTrim, 0.01, -0.092, 0.07, 0.7);
    for (const fy of [-0.036, -0.062, -0.088]) gp(new THREE.CylinderGeometry(0.0125, 0.0125, 0.05, 8), gloveM, 0.006, fy, -0.026, 0).rotation.z = Math.PI / 2;
    gp(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), gloveM, -0.028, -0.025, -0.012, Math.PI / 2 - 0.2);
    gp(new THREE.BoxGeometry(0.006, 0.022, 0.012), gunDark, 0, -0.026, -0.04);
    gp(new THREE.BoxGeometry(0.046, 0.007, 0.07), gunDark, 0, -0.018, -0.12);
    gp(new THREE.SphereGeometry(0.0042, 8, 6), dotM, 0, 0.0825, -0.2255);
    gp(new THREE.BoxGeometry(0.012, 0.004, 0.012), dotM, 0.006, 0.0825, 0.025);
    gp(new THREE.BoxGeometry(0.012, 0.004, 0.012), dotM, -0.006, 0.0825, 0.025);
    const flashTex = K.tex(128, 128, (x, w) => {
      const c = w / 2, g = x.createRadialGradient(c, c, 0, c, c, c);
      g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,220,120,.9)'); g.addColorStop(0.6, 'rgba(255,140,40,.3)'); g.addColorStop(1, 'rgba(255,100,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, w);
      x.globalCompositeOperation = 'lighter'; x.fillStyle = 'rgba(255,230,160,.8)';
      for (let i = 0; i < 6; i++) { x.save(); x.translate(c, c); x.rotate(i / 6 * Math.PI * 2 + rnd(-0.2, 0.2)); x.beginPath(); x.moveTo(0, -5); x.lineTo(c * rnd(0.75, 0.98), 0); x.lineTo(0, 5); x.fill(); x.restore(); }
    });
    const flashM = new THREE.MeshBasicMaterial({ map: flashTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const flash = new THREE.Group(); flash.position.set(0, 0.045, -0.3); gun.add(flash);
    flash.add(new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), flashM));
    const f2 = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.16), flashM); f2.rotation.y = Math.PI / 2; f2.position.z = -0.08; flash.add(f2);
    flash.visible = false;
    const flashLight = new THREE.PointLight(0xffb45a, 0, 7, 2); flashLight.position.set(0, 0.06, -0.35); gun.add(flashLight);
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.045, -0.26); gun.add(muzzle);
    const port = new THREE.Object3D(); port.position.set(0.03, 0.06, -0.06); gun.add(port);
    const tracerGeo = new THREE.BoxGeometry(0.012, 0.012, 1); tracerGeo.translate(0, 0, 0.5);
    const tracerM = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const tracer = new THREE.Mesh(tracerGeo, tracerM); tracer.frustumCulled = false; tracer.visible = false; scene.add(tracer);

    const chips = particles(THREE, scene, 360, new THREE.BoxGeometry(1, 0.35, 0.6), M(0xffffff, { roughness: 0.7 }));
    const dust = particles(THREE, scene, 140, new THREE.IcosahedronGeometry(1, 0), M(0xffffff, { roughness: 1, flatShading: true }), 0, false);
    const shells = particles(THREE, scene, 24, new THREE.CylinderGeometry(0.0065, 0.0065, 0.024, 8), M(0xd9a441, { roughness: 0.3, metalness: 0.85 }), 1.12, false);


    const hT = ui.el('pill tl', '<small>Time</small><b>60</b><small></small>'), hS = ui.el('pill tr', '<small>Score</small><b>0</b><small></small>');
    const hK = ui.el('pill tc stk'), hA = ui.el('ammo', '<i></i>'.repeat(8) + '<em></em>'), xh = ui.el('xh', '<i></i><i></i><i></i><i></i><b></b>'), hm = ui.el('hm'), hint = ui.el('hint');
    const [, tB, tS] = hT.children, [, sB, sA] = hS.children, bullets = [...hA.children].slice(0, 8), rlBar = hA.lastChild;
    const STAGES = [['Stage 1', 'Pop-up boards'], ['Stage 2', 'Moving targets · double points'], ['Stage 3', 'Clay discs · pull!']], SHORT = ['Pop-ups', 'Movers', 'Clays'];


    let st = 'intro', time = 60, score = 0, shots = 0, hits = 0, bulls = 0, claysHit = 0, claysN = 0, streak = 0, bestStreak = 0, ammo = 8, reloadT = 0, autoT = 0, stage = -1, popT = 0, clayT = 0, dbl = 0, lastSec = -1;
    let yaw = 0, pitch = 0, kick = 0, heat = 0, rec = 0, swayX = 0, swayY = 0, flashT = 0, tracerT = 0, locked = false, lockFails = 0, lockFailed = !lockable, drag = null, lastShot = null, lastFire = -1;
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ndc2 = new THREE.Vector2(), tv = new V3(), tv2 = new V3(), tv3 = new V3(), list = [];

    const updScore = () => { sB.textContent = score; sA.textContent = shots ? Math.round(hits / shots * 100) + '%' : ''; api.score(score); };
    const updAmmo = () => bullets.forEach((b, i) => b.classList.toggle('e', i >= ammo));
    const updStreak = () => { hK.classList.toggle('on', streak >= 3); if (streak >= 3) hK.innerHTML = `<small>Streak</small><b>${streak}</b>`; };
    function updHint() {
      hint.textContent = st !== 'play' || locked ? '' : !fine ? 'Tap a target to shoot · drag to look around' : !lockFailed ? 'Click the range to aim with your mouse' : 'Click a target to shoot · drag to look around';
    }
    function requestLock() {
      if (lockFailed || !lockable || !fine) return;
      try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(lockErr); } catch (e) { lockErr(); }
      api.timeout(() => { if (!locked && st === 'play') lockErr(); }, 800);
    }
    function lockErr() {
      if (lockFailed) return;
      lockFailed = true; lockFails++;
      if (lockFails < 2) api.timeout(() => { lockFailed = false; updHint(); }, 1500);
      updHint();
    }
    const releaseLock = () => { if (document.pointerLockElement === canvas) document.exitPointerLock(); };
    api.on(document, 'pointerlockchange', () => {
      const was = locked;
      locked = document.pointerLockElement === canvas;
      if (locked) lockFails = 0;
      if (was && !locked && st === 'play') pause();
      updHint();
    });
    api.on(document, 'pointerlockerror', lockErr);

    function raise(T, life) { T.g.visible = true; T.st = 'rise'; T.t = 0; T.life = life; T.hit = false; T.holes.forEach(h => T.face.remove(h)); T.holes.length = 0; }
    function drop(T, hit) { T.st = 'fall'; T.t = 0; T.hit = hit; }
    function hittable(T) {
      if (T.kind === 'swing') return T.on && T.fold < 0.25 && T.spin <= 0;
      return T.st === 'up' || (T.st === 'rise' && T.t > 0.12);
    }
    function updBoard(T, dt) {
      T.t += dt;
      if (T.st === 'rise') { const u = Math.min(1, T.t / 0.3); T.hinge.rotation.x = -Math.PI / 2 * (1 - backOut(u)); if (u >= 1) { T.st = 'up'; T.t = 0; } }
      else if (T.st === 'up') { T.hinge.rotation.x = Math.sin(T.t * 16) * 0.05 * Math.exp(-T.t * 4); if (T.life && T.t > T.life) drop(T, false); }
      else if (T.st === 'fall') { const u = Math.min(1, T.t / (T.hit ? 0.28 : 0.35)); T.hinge.rotation.x = -Math.PI / 2 * (T.hit ? easeOut(u) : easeIn(u)); if (u >= 1) { T.st = 'down'; T.t = 0; T.g.visible = false; } }
      else if (T.kind === 'rail' && stage === 1 && st === 'play' && T.t > 1) raise(T, 0);
    }
    function setStage(s) {
      stage = s;
      ui.banner(STAGES[s][0], STAGES[s][1]); api.sfx('good');
      tS.textContent = SHORT[s];
      for (const r of RAILS) if (s === 1) raise(r.T, 0); else if (r.T.st !== 'down') drop(r.T, false);
      for (const S of swings) { S.on = s === 1; S.holes.forEach(h => S.face.remove(h)); S.holes.length = 0; }
    }
    function launch() {
      const c = clays.find(q => !q.on);
      if (!c) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      c.on = true; c.m.visible = true; claysN++;
      c.m.position.set(side * 13.3, 1.1, rnd(-16, -19));
      c.v.set(-side * rnd(6.5, 9.5), rnd(8.5, 10.5), rnd(-2.2, 0.4));
      c.m.rotation.set(rnd(-0.3, 0.3), 0, side * rnd(0.1, 0.3));
      api.sfx('tap');
      for (let i = 0; i < 4; i++) dust.spawn(c.m.position, rnd(-1, 1) - side, rnd(0.3, 1), rnd(-0.5, 0.5), '#e9e2d6', rnd(0.5, 0.8), rnd(0.12, 0.2), -0.4, 2.5, 0.5);
    }
    function burst(p, n, cols, sp, life, size) {
      for (let i = 0; i < n; i++) chips.spawn(p, rnd(-sp, sp), rnd(0, sp * 1.3), rnd(-sp, sp * 0.4) + sp * 0.3, pick(cols), rnd(life * 0.6, life), rnd(size * 0.5, size));
    }
    function puff(p, color, n = 5) { for (let i = 0; i < n; i++) dust.spawn(p, rnd(-0.6, 0.6), rnd(0.2, 1.2), rnd(-0.2, 0.8), color, rnd(0.5, 0.9), rnd(0.06, 0.13), -0.3, 3, 0.35); }
    {
      const sets = new Map();
      for (const m of env) {
        if (m.parent !== scene || Array.isArray(m.material) || m.rotation.x || m.rotation.y || m.scale.x !== 1 || m.scale.y !== 1 || m.scale.z !== 1 || !m.castShadow || !m.geometry.attributes.uv) continue;
        const k = m.material.uuid + m.userData.fx;
        if (!sets.has(k)) sets.set(k, []);
        sets.get(k).push(m);
      }
      for (const g of sets.values()) {
        if (g.length < 2) continue;
        const geo = mergeGeo(THREE, g.map(m => [m.geometry, m.position.x, m.position.y, m.position.z, 1, 1, 1, 0, m.rotation.z]));
        for (const m of g) { scene.remove(m); env.splice(env.indexOf(m), 1); }
        add(geo, g[0].material, 0, 0, 0, { fx: g[0].userData.fx });
      }
    }
    function cast(v) {
      ray.setFromCamera(v, cam);
      list.length = 0;
      for (const T of boards) if (hittable(T)) list.push(T.face);
      for (const S of swings) if (hittable(S)) list.push(S.face);
      for (const c of clays) if (c.on) list.push(c.hb);
      for (const m of env) list.push(m);
      return ray.intersectObjects(list, false)[0] || null;
    }
    function marker(x, y, bull) {
      hm.style.left = x + '%'; hm.style.top = y + '%';
      hm.className = 'hm'; void hm.offsetWidth; hm.className = bull ? 'hm b on' : 'hm on';
    }
    function fire(nx, ny, assist, mx, my) {
      const now = performance.now() / 1000;
      if (st !== 'play' || reloadT > 0 || now - lastFire < 0.12) return;
      if (ammo <= 0) { api.sfx('tick'); startReload(); return; }
      lastFire = now; ammo--; shots++; updAmmo();
      if (!ammo) autoT = 0.25;
      const center = nx === 0 && ny === 0, spread = center ? 0.002 + heat * 0.012 : 0;
      heat = Math.min(1, heat + 0.3); rec = 1; kick += 0.022; flashT = 0.05;
      flash.rotation.z = rnd(0, 6.3); flash.scale.setScalar(rnd(0.8, 1.2)); flash.visible = true; flashLight.intensity = 3;
      api.sfx('hit');
      cam.updateMatrixWorld(true);
      port.getWorldPosition(tv3); tv.set(1, 0, 0).applyQuaternion(cam.quaternion); tv2.set(0, 1, 0).applyQuaternion(cam.quaternion);
      shells.spawn(tv3, tv.x * rnd(1.4, 2.2) + tv2.x * rnd(1.6, 2.4), tv.y * rnd(1.4, 2.2) + tv2.y * rnd(1.6, 2.4), tv.z * rnd(1.4, 2.2) + tv2.z * rnd(1.6, 2.4), '#d9a441', 1.6, 1, 9.8);
      ndc.set(nx + gauss() * spread, ny + gauss() * spread);
      let h = cast(ndc);
      if (assist && !(h && h.object.userData.t)) for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2;
        ndc2.set(ndc.x + Math.cos(a) * assist, ndc.y + Math.sin(a) * assist * 1.6);
        const h2 = cast(ndc2);
        if (h2 && h2.object.userData.t) { h = h2; break; }
      }
      muzzle.getWorldPosition(tv3);
      if (h) tv.copy(h.point); else tv.copy(ray.ray.direction).multiplyScalar(150).add(ray.ray.origin);
      tracer.position.copy(tv3); tracer.lookAt(tv); tracer.scale.set(1, 1, tv3.distanceTo(tv)); tracer.visible = true; tracerT = 0.07;
      const T = h && h.object.userData.t, s0 = streak;
      lastShot = { t: now, miss: !T, s0 };
      if (!T) {
        streak = 0; updStreak(); updScore();
        if (h) { if (h.object.userData.fx === SAND) puff(h.point, '#e3cfa8', 6); else { puff(h.point, '#d8cdbd', 3); burst(h.point, 6, [h.object.userData.fx || WOOD], 2, 0.6, 0.035); } }
        return;
      }
      hits++; streak++; bestStreak = Math.max(bestStreak, streak);
      let pts, label = '', color = '#fff', bull = false;
      if (T.kind === 'clay') {
        pts = 75; claysHit++; label = 'CLAY'; color = '#ffc08a';
        T.on = false; T.m.visible = false;
        tv.copy(T.v).multiplyScalar(0.35);
        for (let i = 0; i < 18; i++) chips.spawn(T.m.position, tv.x + rnd(-3, 3), tv.y + rnd(-1, 3), tv.z + rnd(-2, 2), pick(['#ff7a2e', '#ffb27a', '#e85d1a', '#3a2f2a']), rnd(0.6, 1.1), rnd(0.03, 0.07));
        puff(T.m.position, '#efe6da', 5);
      } else {
        tv.copy(h.point); T.face.worldToLocal(tv);
        const ring = Math.min(4, Math.floor(Math.hypot(tv.x, tv.y) / R * 5));
        pts = [100, 50, 30, 20, 10][ring] * T.mult;
        bull = ring === 0;
        if (bull) { bulls++; label = 'BULLSEYE'; color = '#ffd45c'; }
        const hole = new THREE.Mesh(holeGeo, holeM); hole.position.set(tv.x, tv.y, 0.032); T.face.add(hole); T.holes.push(hole);
        burst(h.point, 14, [RING_COL[ring], RING_COL[ring], '#c8a070', WOOD], 2.4, 0.8, 0.05);
        if (T.kind === 'swing') T.spin = 0.65; else drop(T, true);
      }
      const bonus = streak >= 3 ? Math.min(50, (streak - 2) * 5) : 0;
      pts += bonus; score += pts;
      updScore(); updStreak();
      tv.copy(h.point).project(cam);
      ui.pop('+' + pts + (label ? `<small>${label}</small>` : ''), clamp((tv.x + 1) * 50, 6, 94), clamp((1 - tv.y) * 50, 12, 88), color);
      marker(mx, my, bull);
      api.sfx(bull ? 'good' : 'pop');
    }
    function startReload() {
      if (reloadT > 0 || ammo === 8 || st !== 'play') return;
      reloadT = 1.1; autoT = 0; api.sfx('tap');
    }
    function pause() {
      if (st !== 'play') return;
      st = 'paused'; drag = null; updHint();
      api.overlay({ kicker: 'Paused', title: 'Target Range', text: 'The clock is stopped. Resume to keep shooting.', button: 'Resume', onAction: () => { st = 'play'; requestLock(); updHint(); } });
    }
    function startRound() {
      time = 60; score = shots = hits = bulls = claysHit = claysN = streak = bestStreak = 0; ammo = 8; reloadT = autoT = 0; stage = -1; popT = 0.5; clayT = 0.8; dbl = 0; lastSec = -1;
      yaw = pitch = kick = heat = 0;
      for (const T of boards) { T.st = 'down'; T.t = 0; T.g.visible = false; T.hinge.rotation.x = -Math.PI / 2; T.holes.forEach(h => T.face.remove(h)); T.holes.length = 0; }
      for (const c of clays) { c.on = false; c.m.visible = false; }
      st = 'play';
      hT.classList.remove('low');
      updScore(); updAmmo(); updStreak(); updHint();
      setStage(0);
    }
    function endRound() {
      st = 'over'; drag = null;
      releaseLock(); updHint();
      hK.classList.remove('on'); hT.classList.remove('low');
      const nb = api.submit(score), acc = shots ? Math.round(hits / shots * 100) : 0;
      api.sfx('win');
      api.overlay({ kicker: nb ? 'New best!' : '3D', title: 'Range closed', text: `${hits} hits from ${shots} shots · best streak ${bestStreak}.`, stats: [['Score', score], ['Accuracy', acc + '%'], ['Bullseyes', bulls], ['Clays', claysHit + '/' + claysN]], button: 'Play again', onAction: () => { startRound(); requestLock(); } });
    }


    const clampLook = () => { yaw = clamp(yaw, -1, 1); pitch = clamp(pitch, -0.4, 0.55); };
    api.on(document, 'mousemove', e => {
      if (!locked || st !== 'play') return;
      const mx = clamp(e.movementX, -150, 150), my = clamp(e.movementY, -150, 150);
      yaw -= mx * 0.0022; pitch -= my * 0.0022; clampLook();
      swayX = clamp(swayX - mx * 0.00006, -0.02, 0.02); swayY = clamp(swayY + my * 0.00006, -0.02, 0.02);
    });
    api.on(canvas, 'pointerdown', e => {
      if (st !== 'play') return;
      e.preventDefault();
      if (locked) { if (e.button === 0) fire(0, 0, 0, 50, 50); return; }
      if (e.pointerType === 'mouse' && fine && !lockFailed) { requestLock(); return; }
      const l = gl.toLocal(e), w = canvas.getBoundingClientRect().width || 960;
      fire(l.nx, l.ny, e.pointerType === 'touch' ? 34 / w : 0, l.x / gl.w * 100, l.y / gl.h * 100);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, refunded: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    api.on(canvas, 'pointermove', e => {
      if (!drag || e.pointerId !== drag.id || locked || st !== 'play') return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.moved < 12) return;
      if (!drag.refunded && lastShot && lastShot.miss && performance.now() / 1000 - lastShot.t < 0.6) {
        drag.refunded = true; ammo = Math.min(8, ammo + 1); shots = Math.max(0, shots - 1); streak = lastShot.s0; lastShot = null;
        if (ammo > 0) autoT = 0;
        updAmmo(); updScore(); updStreak();
      }
      const k = 1.6 / (canvas.getBoundingClientRect().width || 960);
      yaw -= dx * k; pitch -= dy * k; clampLook();
    });
    const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
    api.on(canvas, 'pointerup', endDrag);
    api.on(canvas, 'pointercancel', endDrag);
    api.on(hA, 'pointerdown', e => { e.preventDefault(); startReload(); });
    api.on(window, 'keydown', e => {
      if (st !== 'play') return;
      if ((e.code === 'Space' || e.code === 'KeyF') && !e.repeat) { e.preventDefault(); fire(0, 0, 0, 50, 50); }
      else if (e.code === 'KeyR') startReload();
    });


    [1, 4, 6, 10, 12].forEach(i => { pops[i].st = 'up'; pops[i].g.visible = true; pops[i].hinge.rotation.x = 0; pops[i].life = 0; });
    api.overlay({ kicker: '3D', title: 'Target Range', text: 'Sixty seconds, three stages: pop-up boards, moving targets, then clay discs. Center hits score more and streaks add bonus points. Click the range to aim with your mouse, or tap targets on touch.', button: 'Play', onAction: () => { startRound(); requestLock(); } });

    api.loop((dt, now) => {
      const t = now / 1000;
      if (st === 'play') {
        time -= dt;
        const sec = Math.ceil(time);
        if (sec !== lastSec) {
          lastSec = sec; tB.textContent = Math.max(0, sec);
          if (sec <= 5 && sec > 0) { hT.classList.add('low'); api.sfx('tick'); }
        }
        if (time <= 0) endRound();
      }
      if (st === 'play') {
        const ns = time > 40 ? 0 : time > 20 ? 1 : 2;
        if (ns !== stage) setStage(ns);
        const prog = clamp((60 - time) / 20, 0, 1);
        popT -= dt;
        if (popT <= 0) {
          popT = stage === 0 ? lerp(0.9, 0.62, prog) : stage === 1 ? 2.1 : 2.8;
          const up = pops.filter(T => T.st !== 'down').length;
          if (up < (stage === 0 ? 4 : 2)) { const free = pops.filter(T => T.st === 'down'); if (free.length) raise(pick(free), stage === 0 ? lerp(2.7, 2.0, prog) : 2.1); }
        }
        if (stage === 2) {
          clayT -= dt;
          if (clayT <= 0) { clayT = rnd(1.0, 1.4); launch(); if (Math.random() < 0.35) dbl = 0.28; }
          if (dbl > 0 && (dbl -= dt) <= 0) launch();
        }
        if (autoT > 0 && (autoT -= dt) <= 0) startReload();
        if (reloadT > 0) {
          reloadT -= dt;
          rlBar.style.setProperty('--r', (1 - Math.max(0, reloadT) / 1.1).toFixed(3));
          if (reloadT <= 0) { reloadT = 0; ammo = 8; updAmmo(); api.sfx('tap'); rlBar.style.setProperty('--r', 0); }
        }
        const kx = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0), ky = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
        if (kx || ky) { yaw += kx * 1.4 * dt; pitch += ky * 1.1 * dt; clampLook(); }
        for (const c of clays) {
          if (!c.on) continue;
          c.v.y -= 7 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.y += 15 * dt;
          if (c.m.position.y < 0.05) { c.on = false; c.m.visible = false; puff(c.m.position, '#e3cfa8', 3); }
        }
      }
      if (st !== 'paused') {
        for (const T of boards) updBoard(T, dt);
        for (const r of RAILS) { r.ph += dt * r.w; r.T.g.position.x = Math.sin(r.ph) * r.a; }
        for (const S of swings) {
          S.fold += ((S.on ? 0 : 1) - S.fold) * damp(5, dt);
          S.ph += dt * 1.9;
          S.pivot.rotation.set(-Math.PI / 2 * S.fold, 0, Math.sin(S.ph) * 0.55 * (1 - S.fold));
          if (S.spin > 0) S.spin -= dt;
          S.inner.rotation.y = S.spin > 0 ? (1 - S.spin / 0.65) * Math.PI * 2 : 0;
        }
        chips.update(dt); dust.update(dt); shells.update(dt);
      }


      kick *= Math.exp(-10 * dt); heat = Math.max(0, heat - dt * 1.4); rec *= Math.exp(-13 * dt);
      swayX *= Math.exp(-8 * dt); swayY *= Math.exp(-8 * dt);
      cam.rotation.set(pitch + kick, yaw, 0);
      const rl = reloadT > 0 ? Math.sin(Math.PI * (1 - reloadT / 1.1)) : 0;
      gun.position.set(0.14 + swayX, -0.17 + Math.sin(t * 1.7) * 0.003 + swayY - rl * 0.08, -0.36 + rec * 0.045);
      gun.rotation.set(rec * 0.32 - rl * 0.8, 0.07 + swayX * 2, rl * 0.45);
      slide.position.z = -0.1 + rec * 0.035;
      if (flashT > 0 && (flashT -= dt) <= 0) { flash.visible = false; flashLight.intensity = 0; }
      if (tracerT > 0) { tracerT -= dt; tracerM.opacity = Math.max(0, tracerT / 0.07) * 0.85; if (tracerT <= 0) tracer.visible = false; }
      xh.style.setProperty('--g', (7 + heat * 16 + rec * 6).toFixed(1) + 'px');
      renderer.render(scene, cam);
    });

    return () => { releaseLock(); K.dispose(scene); };
  }

  Ameplay.register({
    id: 'target-range-3d',
    title: 'Target Range',
    category: '3D',
    blurb: 'Pop-ups, movers and clay discs: 60 seconds on a sunny range.',
    help: 'Click the range to lock the mouse, move to aim, click to fire · <kbd>R</kbd> reload · <kbd>Esc</kbd> pauses · touch: tap targets, drag to look, tap the ammo to reload · <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> + <kbd>Space</kbd> work too',
    better: 'high',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="11"/><circle cx="32" cy="32" r="3" fill="currentColor"/><path d="M32 4v10M32 50v10M4 32h10M50 32h10"/></svg>',
    css: css3d('target-range-3d') + `
.gm-target-range-3d .w3{cursor:crosshair}
.gm-target-range-3d .tl b{min-width:2ch;text-align:center}
.gm-target-range-3d .tl.low b{color:#ffb4b4;animation:target-range-3d-beat 1s ease-in-out infinite}
.gm-target-range-3d .stk{top:60px;background:rgba(108,92,231,.82);opacity:0}
.gm-target-range-3d .stk.on{opacity:1}
.gm-target-range-3d .ammo{position:absolute;right:14px;bottom:14px;display:flex;align-items:flex-end;gap:4px;padding:10px 12px 13px;border-radius:14px;background:rgba(16,18,36,.46);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);pointer-events:auto;cursor:pointer;touch-action:none}
.gm-target-range-3d .ammo::before{content:'';position:absolute;inset:-8px}
.gm-target-range-3d .ammo i{width:7px;height:22px;border-radius:4px 4px 2px 2px;background:linear-gradient(90deg,#c58b2a,#ffe08a 45%,#c58b2a)}
.gm-target-range-3d .ammo i.e{opacity:.2}
.gm-target-range-3d .ammo em{position:absolute;left:12px;right:12px;bottom:5px;height:3px;border-radius:2px;background:#fff;transform-origin:left;transform:scaleX(var(--r,0))}
.gm-target-range-3d .xh{position:absolute;left:50%;top:50%;--g:7px}
.gm-target-range-3d .xh i{position:absolute;background:#fff;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.4)}
.gm-target-range-3d .xh i:nth-child(1){left:-1px;bottom:var(--g);width:2px;height:10px}
.gm-target-range-3d .xh i:nth-child(2){left:-1px;top:var(--g);width:2px;height:10px}
.gm-target-range-3d .xh i:nth-child(3){top:-1px;right:var(--g);width:10px;height:2px}
.gm-target-range-3d .xh i:nth-child(4){top:-1px;left:var(--g);width:10px;height:2px}
.gm-target-range-3d .xh b{position:absolute;left:-2px;top:-2px;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.4)}
.gm-target-range-3d .hm{position:absolute;left:50%;top:50%;width:28px;height:28px;margin:-14px 0 0 -14px;opacity:0}
.gm-target-range-3d .hm::before,.gm-target-range-3d .hm::after{content:'';position:absolute;left:13px;top:0;width:2.5px;height:28px;border-radius:2px;background:linear-gradient(#fff 0 32%,transparent 32% 68%,#fff 68%);transform:rotate(45deg)}
.gm-target-range-3d .hm::after{transform:rotate(-45deg)}
.gm-target-range-3d .hm.b::before,.gm-target-range-3d .hm.b::after{background:linear-gradient(#ffc93f 0 32%,transparent 32% 68%,#ffc93f 68%)}
.gm-target-range-3d .hm.on{animation:target-range-3d-hm .3s ease-out}
@keyframes target-range-3d-hm{0%{opacity:1;transform:scale(1.5)}100%{opacity:0;transform:scale(1)}}
@keyframes target-range-3d-beat{50%{transform:scale(1.15)}}
@media (max-width:560px){.gm-target-range-3d .hint{left:8px;transform:none;max-width:calc(100% - 110px)}.gm-target-range-3d .ammo{right:8px;bottom:8px;padding:7px 9px 10px;gap:3px}.gm-target-range-3d .ammo i{width:5px;height:15px}.gm-target-range-3d .stk{top:44px}}
`,
    mount(root, api) { return boot(api, gl => range(root, api, gl), root); }
  });
})();

