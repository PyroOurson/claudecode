
(() => {
  'use strict';
  const C = Ameplay.colors;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const easeOut = t => 1 - (1 - t) * (1 - t) * (1 - t);
  const smooth = t => t * t * (3 - 2 * t);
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



  function penalty(root, api, gl) {
    const { THREE, renderer, canvas } = gl, V3 = THREE.Vector3;
    const K = kit(THREE), ui = makeUi(api, root, canvas, gl.w / gl.h), keys = api.keys;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const GW = 3.66, GH = 2.44, GZ = -11, BR = 0.11, PR = 0.06, G = 9.81, KD = 0.011, KM = 0.0062, ND = 2, NT = 0.8, WMAX = 110, KZ = GZ + 0.4, L = 2.2;
    renderer.toneMappingExposure = 0.9;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xcfe0ee, 70, 220);
    skyDome(THREE, K, scene, '#3e8ad8', '#cfe5f8', '#dce8f0', 12);
    const W = gl.w, H = gl.h, cam = new THREE.PerspectiveCamera(W < H ? 60 : 38, W / H, 0.1, 600);
    const CAM0 = new V3(0, 1.5, 4.4), LOOK0 = new V3(0, 1.05, GZ), camPos = CAM0.clone(), camLook = LOOK0.clone(), camT = new V3(), lookT = new V3();
    cam.position.copy(CAM0); cam.lookAt(LOOK0);
    let shake = 0;

    scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x4f8a3c, 0.62));
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
    sun.position.set(-8, 20, 10); sun.target.position.set(0, 0, -5);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 60 });
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun, sun.target);

    const d = new THREE.Object3D(), col = new THREE.Color();
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7 }, o));
    const add = (geo, mat, x, y, z, parent = scene, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };


    const grass = K.tex(1024, 1024, (x, w, h) => {
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#3f9b3f' : '#4dad49'; x.fillRect(0, i * h / 8, w, h / 8); }
      for (let i = 0; i < 30000; i++) {
        const l = rnd(-1, 1);
        x.fillStyle = l > 0 ? `rgba(210,255,160,${l * 0.11})` : `rgba(10,55,15,${-l * 0.16})`;
        x.fillRect(Math.random() * w, Math.random() * h, 1.5, rnd(2, 5));
      }
    }, [3, 3]);
    const pitch = add(new THREE.PlaneGeometry(132, 132), M(0xffffff, { map: grass, roughness: 0.95 }), 0, 0, GZ, scene, false);
    pitch.rotation.x = -Math.PI / 2;
    const lineM = M(0xf6f8f2, { roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const line = (x0, z0, x1, z1) => { const m = add(new THREE.PlaneGeometry(Math.abs(x1 - x0) + 0.12, Math.abs(z1 - z0) + 0.12), lineM, (x0 + x1) / 2, 0.004, (z0 + z1) / 2, scene, false); m.rotation.x = -Math.PI / 2; };
    line(-34, GZ, 34, GZ);
    line(-9.16, GZ, -9.16, GZ + 5.5); line(9.16, GZ, 9.16, GZ + 5.5); line(-9.16, GZ + 5.5, 9.16, GZ + 5.5);
    line(-20.16, GZ, -20.16, GZ + 16.5); line(20.16, GZ, 20.16, GZ + 16.5); line(-20.16, GZ + 16.5, 20.16, GZ + 16.5);
    add(new THREE.CircleGeometry(0.14, 24), lineM, 0, 0.004, 0, scene, false).rotation.x = -Math.PI / 2;


    const white = M(0xffffff, { roughness: 0.3, metalness: 0.05 }), tube = M(0xd5d9e3, { roughness: 0.5, metalness: 0.3 });
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(PR, PR, GH + PR, 20), white, s * (GW + PR), (GH + PR) / 2, GZ);
    add(new THREE.CylinderGeometry(PR, PR, 2 * (GW + 2 * PR), 20), white, 0, GH + PR, GZ).rotation.z = Math.PI / 2;
    const rod = (a, b) => { const dv = b.clone().sub(a), m = add(new THREE.CylinderGeometry(0.025, 0.025, dv.length(), 8), tube, 0, 0, 0); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), dv.normalize()); };
    for (const s of [-1, 1]) {
      rod(new V3(s * GW, GH, GZ), new V3(s * GW, GH, GZ - NT));
      rod(new V3(s * GW, GH, GZ - NT), new V3(s * GW, 0, GZ - ND));
      rod(new V3(s * GW, 0.02, GZ), new V3(s * GW, 0.02, GZ - ND));
    }
    rod(new V3(-GW, 0.02, GZ - ND), new V3(GW, 0.02, GZ - ND));
    rod(new V3(-GW, GH, GZ - NT), new V3(GW, GH, GZ - NT));


    const netM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
    const grid = (nu, nv, f) => {
      const pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [], v = new V3();
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const k = j * (nu + 1) + i;
        f(i / nu, j / nv, v); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z;
        if (i < nu) idx.push(k, k + 1);
        if (j < nv) idx.push(k, k + nu + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
      const m = new THREE.LineSegments(geo, netM); scene.add(m); return m;
    };
    const NU = 48, NV = 18;
    const back = grid(NU, NV, (u, v, o) => o.set(lerp(-GW, GW, u), v * GH, lerp(GZ - ND, GZ - NT, v)));
    const backBase = back.geometry.attributes.position.array.slice();
    for (const s of [-1, 1]) grid(12, NV, (u, v, o) => o.set(s * GW, v * GH, GZ - u * lerp(ND, NT, v)));
    grid(NU, 5, (u, v, o) => o.set(lerp(-GW, GW, u), GH, GZ - v * NT));
    const NN = new V3(0, ND - NT, -GH).normalize();
    let wob = null;
    const netHit = (p, sp) => { wob = { u: clamp((p.x + GW) / (2 * GW), 0, 1), v: clamp(p.y / GH, 0, 1), a: clamp(sp * 0.035, 0.1, 0.6), t: 0 }; };
    function netUpdate(dt) {
      if (!wob) return;
      wob.t += dt;
      const arr = back.geometry.attributes.position.array, k = wob.a * Math.exp(-wob.t * 2.4) * Math.cos(wob.t * 12);
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const du = (i / NU - wob.u) * 7.32, dv = (j / NV - wob.v) * 2.6, n = (j * (NU + 1) + i) * 3;
        const f = k * Math.exp(-(du * du + dv * dv) / 1.4) * Math.sin(Math.PI * i / NU) * Math.sin(Math.PI * j / NV);
        arr[n] = backBase[n] + NN.x * f; arr[n + 1] = backBase[n + 1] + NN.y * f; arr[n + 2] = backBase[n + 2] + NN.z * f;
      }
      back.geometry.attributes.position.needsUpdate = true;
      if (wob.t > 3) wob = null;
    }


    const adTex = K.tex(1024, 64, (x, w, h) => {
      [['#6c5ce7', 'gameplay'], ['#ff8a3d', 'PLAY FREE'], ['#1f1d2b', '3D GAMES'], ['#22b07d', 'PENALTY KICK']].forEach(([bg, t], i) => {
        x.fillStyle = bg; x.fillRect(i * 256, 0, 256, h);
        x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(i * 256, 0, 256, h / 2);
        x.fillStyle = '#fff'; x.font = `900 ${t.length > 9 ? 27 : 34}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillText(t, i * 256 + 128, h / 2 + 2);
      });
    }, [4.6, 1]);
    const adSide = M(0x23263a), adM = new THREE.MeshBasicMaterial({ map: adTex });
    add(new THREE.BoxGeometry(70, 0.9, 0.15), [adSide, adSide, adSide, adSide, adM, adSide], 0, 0.45, GZ - 5);


    const ROWS = 12, RD = 1.2, RH = 0.6, Z0 = -19, Y0 = 1.1;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(0, Y0);
    for (let r = 0, y = Y0; r < ROWS; r++) { shape.lineTo((r + 1) * RD, y); y += RH; shape.lineTo((r + 1) * RD, y); }
    shape.lineTo(ROWS * RD + 1, Y0 + ROWS * RH); shape.lineTo(ROWS * RD + 1, 0); shape.lineTo(0, 0);
    const stand = add(new THREE.ExtrudeGeometry(shape, { depth: 96, bevelEnabled: false }), M(0x8e98b0, { roughness: 0.95 }), -48, 0, Z0, scene, false);
    stand.rotation.y = Math.PI / 2;
    const topY = Y0 + ROWS * RH, backZ = Z0 - ROWS * RD - 1;
    const roofM = M(0x2c3044, { metalness: 0.2 });
    add(new THREE.BoxGeometry(96, 14, 0.6), M(0x3a4058), 0, 7, backZ, scene, false);
    add(new THREE.BoxGeometry(96, 0.5, 10), roofM, 0, topY + 3.6, backZ + 4.5, scene, false);
    add(new THREE.BoxGeometry(96, 1.1, 0.35), M(C.accent, { roughness: 0.5 }), 0, topY + 3.4, backZ + 9.5, scene, false);
    const lampM = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
    const lamps = [], lampA = new THREE.BoxGeometry(1.4, 0.12, 0.4), lampB = new THREE.BoxGeometry(0.55, 0.55, 0.12);
    for (let x = -44; x <= 44; x += 4) lamps.push([lampA, x, topY + 3.3, backZ + 8.6]);
    for (const x of [-30, -12, 12, 30]) add(new THREE.BoxGeometry(0.4, 3.6, 0.4), roofM, x, topY + 1.8, backZ + 1.5, scene, false);

    const boardTex = K.tex(1024, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#1b1840'); g.addColorStop(0.5, '#2c2470'); g.addColorStop(1, '#1b1840');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffd24a'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `900 76px ${FONT}`; x.fillStyle = '#fff'; x.fillText('PENALTY KICK', w / 2, 92);
      x.font = `900 40px ${FONT}`; x.fillStyle = '#9be15d'; x.fillText('SHOOT-OUT', w / 2, 170);
      x.fillStyle = 'rgba(0,0,0,.28)';
      for (let i = 0; i < w; i += 4) x.fillRect(i, 0, 1, h);
      for (let i = 0; i < h; i += 4) x.fillRect(0, i, w, 1);
    });
    add(new THREE.BoxGeometry(12.6, 3.0, 0.3), M(0x15132b, { roughness: 0.5 }), 0, 10.0, backZ + 0.45, scene, false);
    add(new THREE.PlaneGeometry(12, 2.5), new THREE.MeshBasicMaterial({ map: boardTex }), 0, 10.0, backZ + 0.62, scene, false);
    for (const sx of [-1, 1]) for (const k of [0, 1, 2]) lamps.push([lampB, sx * (9.6 + k * 0.9), 10.0, backZ + 0.45]);
    add(mergeGeo(THREE, lamps), lampM, 0, 0, 0, scene, false);
    const seats = [];
    for (let r = 0; r < ROWS; r++) for (let x = -46; x <= 46; x += 0.62) if (Math.random() < 0.9) seats.push([x + rnd(-0.07, 0.07), Y0 + r * RH, Z0 - (r + 0.55) * RD]);
    const NC = seats.length, bodyGeo = new THREE.BoxGeometry(0.44, 0.56, 0.3), headGeo = new THREE.SphereGeometry(0.13, 10, 8);
    bodyGeo.translate(0, 0.28, 0); headGeo.translate(0, 0.7, 0);
    const crowdM = M(0xffffff, { roughness: 0.85 });
    const bodies = new THREE.InstancedMesh(bodyGeo, crowdM, NC), heads = new THREE.InstancedMesh(headGeo, crowdM, NC);
    const baseY = new Float32Array(NC), ph = new Float32Array(NC), fq = new Float32Array(NC), am = new Float32Array(NC);
    const SHIRTS = ['#e8414f', '#f4f4f4', '#3d7bfd', '#ffc84a', '#6c5ce7', '#22b07d', '#ff8a3d', '#2a2840'], SKIN = ['#f1c7a5', '#e0a37a', '#c68642', '#8d5524', '#ffdbb4'];
    seats.forEach(([x, y, z], i) => {
      d.position.set(x, y, z); d.rotation.set(0, rnd(-0.25, 0.25), 0); d.scale.setScalar(rnd(0.9, 1.08)); d.updateMatrix();
      bodies.setMatrixAt(i, d.matrix); heads.setMatrixAt(i, d.matrix);
      bodies.setColorAt(i, col.set(x < -9 ? pick(['#e8414f', '#e8414f', '#f4f4f4']) : x > 9 ? pick(['#3d7bfd', '#3d7bfd', '#f4f4f4']) : pick(SHIRTS)));
      heads.setColorAt(i, col.set(Math.random() < 0.14 ? pick(['#2a2233', '#e8414f', '#3d7bfd', '#ffc84a']) : pick(SKIN)));
      baseY[i] = y; ph[i] = rnd(0, 6.28); fq[i] = rnd(7, 11); am[i] = rnd(0.4, 1);
    });
    scene.add(bodies, heads);
    let exc = 0.12;
    function crowd(t) {
      const a = bodies.instanceMatrix.array, b = heads.instanceMatrix.array, e = exc * 0.42;
      for (let i = 0; i < NC; i++) { const o = Math.max(0, Math.sin(t * fq[i] + ph[i])) * e * am[i]; a[i * 16 + 13] = b[i * 16 + 13] = baseY[i] + o; }
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    }


    const ballTex = K.tex(512, 256, (x, w, h) => {
      x.fillStyle = '#f7f7f3'; x.fillRect(0, 0, w, h);
      const phi = (1 + Math.sqrt(5)) / 2, a = new V3(), b = new V3(), n = new V3(), q = new V3();
      const toUV = v => [((Math.atan2(v.z, -v.x) / (2 * Math.PI)) + 1) % 1 * w, Math.acos(clamp(v.y, -1, 1)) / Math.PI * h];
      for (const [vx, vy, vz] of [[0, 1, phi], [0, -1, phi], [0, 1, -phi], [0, -1, -phi], [1, phi, 0], [-1, phi, 0], [1, -phi, 0], [-1, -phi, 0], [phi, 0, 1], [-phi, 0, 1], [phi, 0, -1], [-phi, 0, -1]]) {
        n.set(vx, vy, vz).normalize();
        a.set(0, 1, 0); if (Math.abs(n.y) > 0.9) a.set(1, 0, 0);
        a.cross(n).normalize(); b.crossVectors(n, a);
        const pts = [];
        for (let k = 0; k < 50; k++) {
          const ang = k / 50 * Math.PI * 2, rr = 0.36 * Math.cos(Math.PI / 5) / Math.cos((ang % (2 * Math.PI / 5)) - Math.PI / 5);
          q.copy(n).multiplyScalar(Math.cos(rr)).addScaledVector(a, Math.sin(rr) * Math.cos(ang)).addScaledVector(b, Math.sin(rr) * Math.sin(ang));
          pts.push(toUV(q));
        }
        let lo = w, hi = 0;
        pts.forEach(p => { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); });
        const wrapX = hi - lo > w / 2;
        if (wrapX) pts.forEach(p => { if (p[0] < w / 2) p[0] += w; });
        for (const off of wrapX ? [0, -w] : [0]) {
          x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0] + off, p[1]) : x.moveTo(p[0] + off, p[1])); x.closePath();
          x.fillStyle = '#23212f'; x.fill();
        }
      }
    });
    const ball = add(new THREE.SphereGeometry(BR, 32, 20), M(0xffffff, { map: ballTex, roughness: 0.42 }), 0, BR, 0);


    const JERSEYS = [0x8fe01c, 0xff6a14, 0xff3d8b, 0x12c4dc, 0xffc400, 0x9b45f5];
    const numTex = K.tex(128, 128, (x, w, h) => {
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 6; i++) x.fillRect(i * 24 + 4, 0, 10, h);
      x.fillStyle = '#d7d7d7'; x.beginPath(); x.moveTo(42, 0); x.lineTo(64, 24); x.lineTo(86, 0); x.fill();
      x.font = `900 66px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(25,25,35,.6)'; x.fillText('1', 64, 76);
      x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 108, w, 20); x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(28, 36, 9, 0, 7); x.fill();
    });
    const gloveTex = K.tex(64, 64, (x, w, h) => {
      x.fillStyle = '#f7f7fa'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#d9dbe6'; for (const fx of [14, 26, 38, 50]) x.fillRect(fx, 38, 1.5, 26);
      x.fillStyle = '#2b2d44'; x.fillRect(0, 0, w, 12);
      x.fillStyle = '#ff7a45'; x.beginPath(); x.moveTo(10, 18); x.lineTo(32, 32); x.lineTo(54, 18); x.lineTo(54, 25); x.lineTo(32, 39); x.lineTo(10, 25); x.fill();
    });
    const faceTex = K.tex(128, 96, (x, w, h) => {
      x.fillStyle = '#fff'; for (const ex of [0.33, 0.67]) { x.beginPath(); x.ellipse(w * ex, h * 0.46, 8.5, 6.5, 0, 0, 7); x.fill(); }
      x.fillStyle = '#3a2a22'; for (const ex of [0.34, 0.68]) { x.beginPath(); x.arc(w * ex, h * 0.47, 4.3, 0, 7); x.fill(); }
      x.fillStyle = '#fff'; for (const ex of [0.35, 0.69]) { x.beginPath(); x.arc(w * ex, h * 0.45, 1.4, 0, 7); x.fill(); }
      x.strokeStyle = '#3b2416'; x.lineWidth = 3; x.lineCap = 'round';
      x.beginPath(); x.moveTo(w * 0.24, h * 0.3); x.quadraticCurveTo(w * 0.33, h * 0.25, w * 0.42, h * 0.3); x.stroke();
      x.beginPath(); x.moveTo(w * 0.58, h * 0.3); x.quadraticCurveTo(w * 0.67, h * 0.25, w * 0.76, h * 0.3); x.stroke();
      x.strokeStyle = '#8a3b2e'; x.lineWidth = 2.4;
      x.beginPath(); x.moveTo(w * 0.4, h * 0.78); x.quadraticCurveTo(w * 0.5, h * 0.86, w * 0.6, h * 0.78); x.stroke();
      x.fillStyle = 'rgba(255,110,110,.22)'; for (const ex of [0.24, 0.76]) { x.beginPath(); x.ellipse(w * ex, h * 0.64, 8, 5, 0, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(120,60,40,.2)'; x.beginPath(); x.ellipse(w * 0.5, h * 0.62, 3.5, 2.5, 0, 0, 7); x.fill();
    });
    const shirt = M(JERSEYS[0], { roughness: 0.65 }), shirtF = M(JERSEYS[0], { map: numTex, roughness: 0.65 });
    const shortsM = M(0x23213a, { roughness: 0.7 }), skinM = M(0xe0a47c, { roughness: 0.6 }), gloveM = M(0xffffff, { map: gloveTex, roughness: 0.5 }), bootM = M(0x1d1d24, { roughness: 0.35, metalness: 0.1 }), hairM = M(0x3b2416, { roughness: 0.9 }), cuffM = M(C.accent, { roughness: 0.5 });
    const trimM = M(0xf4f4f8, { roughness: 0.55 }), soleM = M(0xf2f2f2, { roughness: 0.6 }), faceM = new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
    const kp = grp(scene, 0, 0, KZ), hips = grp(kp, 0, 0.95, 0);
    const torsoGeo = new THREE.BoxGeometry(0.46, 0.62, 0.26), tpos = torsoGeo.attributes.position;
    for (let i = 0; i < tpos.count; i++) { const y = tpos.getY(i) / 0.31; tpos.setX(i, tpos.getX(i) * (1 + y * 0.07)); tpos.setZ(i, tpos.getZ(i) * (1 + y * 0.03)); }
    torsoGeo.computeVertexNormals();
    const torso = add(torsoGeo, [shirt, shirt, shirt, shirt, shirtF, shirt], 0, 0.35, 0, hips);
    const shortsMesh = add(new THREE.BoxGeometry(0.47, 0.24, 0.28), shortsM, 0, -0.02, 0, hips);
    add(mergeGeo(THREE, [[new THREE.TorusGeometry(0.078, 0.016, 8, 20), 0, 0.655, 0.01, 1, 1, 1, Math.PI / 2]]), trimM, 0, 0, 0, hips, false);
    add(new THREE.BoxGeometry(0.49, 0.035, 0.29), cuffM, 0, 0.1, 0, hips, false);
    add(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinM, 0, 0.7, 0, hips);
    const head = add(new THREE.SphereGeometry(0.13, 18, 14), skinM, 0, 0.84, 0, hips);
    add(new THREE.SphereGeometry(0.138, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM, 0, 0.012, -0.012, head);
    add(new THREE.SphereGeometry(0.1345, 16, 8, Math.PI / 2 - 1.05, 2.1, 0, 1.12), hairM, 0, 0.012, 0, head, false);
    add(new THREE.SphereGeometry(0.1325, 20, 12, Math.PI / 2 - 0.9, 1.8, 0.9, 1.2), faceM, 0, 0, 0, head, false);
    add(mergeGeo(THREE, [[new THREE.SphereGeometry(0.03, 8, 6), 0.13, -0.005, 0, 0.6, 1.2, 1], [new THREE.SphereGeometry(0.03, 8, 6), -0.13, -0.005, 0, 0.6, 1.2, 1], [new THREE.SphereGeometry(0.026, 8, 6), 0, -0.02, 0.13, 1, 0.9, 1.1]]), skinM, 0, 0, 0, head, false);
    add(mergeGeo(THREE, [[new THREE.SphereGeometry(0.05, 8, 6), 0, 0.01, -0.1, 1, 0.8, 0.9], [new THREE.SphereGeometry(0.03, 8, 6), 0.09, 0.0, 0.0], [new THREE.SphereGeometry(0.03, 8, 6), -0.09, 0.0, 0.0]]), hairM, 0, 0.05, -0.03, head, false);
    const arms = {}, legs = {};
    const fingerGeo = mergeGeo(THREE, [-0.04, -0.013, 0.013, 0.04].map((x, i) => [new THREE.CylinderGeometry(0.0155, 0.0155, 0.07, 6), x, -0.095 - (i === 1 || i === 2 ? 0.008 : 0), 0.0, 1, 1, 1]).concat([[new THREE.CylinderGeometry(0.0165, 0.0165, 0.07, 6), 0.07, -0.03, 0, 1, 1, 1, 0, 0.5]]));
    const bootGeo = mergeGeo(THREE, [[new THREE.BoxGeometry(0.105, 0.075, 0.2), 0, 0.01, -0.02], [new THREE.SphereGeometry(0.0525, 10, 8), 0, -0.004, 0.1, 1, 0.75, 1.15]]);
    const soleGeo = mergeGeo(THREE, [[new THREE.BoxGeometry(0.108, 0.02, 0.2), 0, -0.037, -0.02], [new THREE.CylinderGeometry(0.0545, 0.0545, 0.02, 12), 0, -0.037, 0.08, 1, 1, 1.15]]);
    const shortLegGeo = new THREE.CylinderGeometry(0.099, 0.094, 0.25, 10), sockBandGeo = new THREE.CylinderGeometry(0.073, 0.07, 0.035, 10), kneeGeo = new THREE.SphereGeometry(0.068, 10, 8), shoulderGeo = new THREE.SphereGeometry(0.075, 10, 8), sleeveGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.03, 10);
    for (const s of [-1, 1]) {
      const sh = grp(hips, s * 0.29, 0.6, 0), upper = add(new THREE.CylinderGeometry(0.065, 0.055, 0.3, 10), shirt, 0, -0.15, 0, sh);
      add(shoulderGeo, shirt, 0, 0, 0, sh, false);
      add(sleeveGeo, cuffM, 0, -0.27, 0, sh, false);
      const el = grp(sh, 0, -0.3, 0), fore = add(new THREE.CylinderGeometry(0.052, 0.045, 0.26, 10), skinM, 0, -0.13, 0, el);
      add(new THREE.BoxGeometry(0.12, 0.05, 0.085), cuffM, 0, -0.26, 0, el);
      const glove = add(new THREE.BoxGeometry(0.13, 0.17, 0.075), gloveM, 0, -0.34, 0, el);
      add(fingerGeo, gloveM, 0, -0.34 - 0.085, 0, el, false);
      arms[s] = { sh, el, upper, fore, glove };
      const hp = grp(hips, s * 0.12, -0.08, 0), thigh = add(new THREE.CylinderGeometry(0.088, 0.072, 0.43, 10), skinM, 0, -0.215, 0, hp);
      add(shortLegGeo, shortsM, 0, 0.09, 0, thigh, false);
      const kn = grp(hp, 0, -0.43, 0), shin = add(new THREE.CylinderGeometry(0.07, 0.055, 0.43, 10), shirt, 0, -0.215, 0, kn);
      add(kneeGeo, skinM, 0, 0, 0, kn, false);
      add(sockBandGeo, trimM, 0, -0.38, 0, kn, false);
      add(new THREE.CylinderGeometry(0.056, 0.058, 0.035, 10), trimM, 0, -0.06, 0, kn, false);
      const boot = add(bootGeo, bootM, 0, -0.46, 0.05, kn);
      add(soleGeo, soleM, 0, 0, 0, boot, false);
      legs[s] = { hp, kn, thigh, shin, boot };
    }
    const KS = [[arms[-1].glove, 0.15, 1], [arms[1].glove, 0.15, 1], [arms[-1].fore, 0.09], [arms[1].fore, 0.09], [arms[-1].upper, 0.09], [arms[1].upper, 0.09], [head, 0.16], [torso, 0.24, 0, 0.14], [torso, 0.24, 0, -0.14], [shortsMesh, 0.2], [legs[-1].thigh, 0.11], [legs[1].thigh, 0.11], [legs[-1].shin, 0.09], [legs[1].shin, 0.09], [legs[-1].boot, 0.1], [legs[1].boot, 0.1]]
      .map(([o, r, g, oy]) => ({ o, r, glove: !!g, off: new V3(0, oy || 0, 0), c: new V3() }));
    const P = { x: 0, y: 0, rot: 0, hip: 0.95, arm: 0.8, elb: 0.55, th: -0.36, kn: 0.62, sp: 0.18 }, IP = Object.assign({}, P);
    function applyPose() {
      kp.position.set(P.x, P.y, KZ); kp.rotation.z = P.rot; hips.position.y = P.hip;
      for (const s of [-1, 1]) {
        arms[s].sh.rotation.z = s * P.arm; arms[s].el.rotation.z = s * P.elb;
        legs[s].hp.rotation.set(P.th, 0, s * P.sp); legs[s].kn.rotation.x = P.kn;
      }
    }
    const dive = { on: false, type: 'dive', t0: 0, dur: 0.5, x0: 0, d: 0, side: 1, th: 0, lift: 0 };
    function keeperPose(t, f) {
      if (!dive.on) {
        const amp = 0.25 + Math.min(0.15, round * 0.03);
        Object.assign(IP, { x: amp * Math.sin(t * 1.3), y: 0, rot: 0, hip: 0.95 + 0.02 * Math.sin(t * 7), arm: 0.8 + 0.1 * Math.sin(t * 3.4), elb: 0.55, th: -0.36, kn: 0.62, sp: 0.18 });
        const q = 1 - Math.pow(0.84, f);
        for (const k in IP) P[k] += (IP[k] - P[k]) * q;
      } else {
        const u = (shotT - dive.t0) / dive.dur, b = easeOut(clamp(u, 0, 1)), f = smooth(clamp((shotT - dive.t0 - dive.dur - 0.2) / 0.4, 0, 1));
        P.x = dive.x0 + dive.d * b;
        if (dive.type === 'dive') {
          const th = lerp(dive.th, Math.max(dive.th, 1.48), f);
          Object.assign(P, { rot: -dive.side * th * b, y: lerp(dive.lift * Math.sin(b * Math.PI / 2), 0.17, f), hip: lerp(0.95, 1.0, b), arm: lerp(0.8, Math.PI - 0.2, b), elb: lerp(0.55, 0.05, b), th: lerp(-0.36, 0.1, b), kn: lerp(0.62, 0.25, b), sp: lerp(0.18, 0.32, b) });
        } else if (dive.type === 'up') {
          Object.assign(P, { rot: -dive.d * 0.15 * b, y: dive.lift * Math.sin(b * Math.PI / 2) * (1 - f), hip: 1.0, arm: lerp(0.8, Math.PI - 0.15, b), elb: lerp(0.55, 0.05, b), th: lerp(-0.36, 0, b), kn: lerp(0.62, 0.15, b), sp: 0.12 });
        } else if (dive.type === 'block') {
          Object.assign(P, { rot: 0, y: 0, hip: lerp(0.95, 0.7, b), arm: lerp(0.8, 1.3, b), elb: lerp(0.55, 0.1, b), th: lerp(-0.36, -0.9, b), kn: lerp(0.62, 1.5, b), sp: lerp(0.18, 0.45, b) });
        } else {
          Object.assign(P, { rot: 0, y: 0, hip: 0.95, arm: 0.8, elb: 0.55, th: -0.36, kn: 0.62, sp: 0.18 });
        }
      }
      applyPose();
    }
    function updSpheres() { kp.updateMatrixWorld(true); for (const s of KS) s.c.copy(s.off).applyMatrix4(s.o.matrixWorld); }
    const setJersey = r => { const c = JERSEYS[(r - 1) % JERSEYS.length]; shirt.color.setHex(c); shirtF.color.setHex(c); };


    const ringM = M(0xffc84a, { emissive: 0xff9a1f, emissiveIntensity: 0.65, roughness: 0.3, metalness: 0.4 }), ringGeo = new THREE.TorusGeometry(0.44, 0.045, 10, 40);
    const rings = [0, 1].map(() => { const m = add(ringGeo, ringM, 0, 1, GZ); m.visible = false; return { m, on: false, x: 0, y: 0 }; });
    const SPOTS = [[-1, 1], [1, 1], [-1, 0], [1, 0]];
    function setRings() {
      const sp = SPOTS.slice().sort(() => Math.random() - 0.5), n = round >= 3 ? 2 : 1;
      rings.forEach((r, i) => {
        r.on = i < n;
        r.m.visible = r.on;
        if (!r.on) return;
        r.x = sp[i][0] * (GW - 0.62); r.y = sp[i][1] ? GH - 0.58 : 0.62;
        r.m.position.set(r.x, r.y, GZ);
      });
    }


    const retM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthTest: false });
    const ret = new THREE.Group(), retArrow = new THREE.Mesh(new THREE.CircleGeometry(0.11, 3), retM);
    [new THREE.Mesh(new THREE.RingGeometry(0.26, 0.32, 40), retM), new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), retM), retArrow].forEach(m => { m.renderOrder = 10; ret.add(m); });
    scene.add(ret);


    const TRN = 26, trail = new THREE.InstancedMesh(new THREE.SphereGeometry(BR * 0.75, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), TRN);
    trail.frustumCulled = false; scene.add(trail);
    const trP = Array.from({ length: TRN }, () => new V3());
    let trN = 0, trK = 0, trAcc = 0;
    const chips = particles(THREE, scene, 420, new THREE.BoxGeometry(1, 0.25, 1.3), M(0xffffff, { roughness: 0.6, side: THREE.DoubleSide }));


    let round = 1, score = 0, st = 'intro', shotN = 0, goalsR = 0, res = [], goals = 0, shotsTot = 0, ringsHit = 0, skill = null;
    let shotT = 0, resT = 0, inGoal = false, crossed = false, touched = false, caught = false, postHit = 0, shot = null;
    let kbMode = false, aimX = 0, aimY = 1.3, curl = 0, charging = false, chargeT = 0, power = 0, path = null, pid = null;
    const ringHits = [], plan = { guess: false, gx: 0, gy: 0 };
    const bp = new V3(0, BR, 0), bv = new V3(), bw = new V3(), tv = new V3(), tmp = new V3(), acc = new V3(), cross = new V3(), sp0 = new V3(), sv0 = new V3(), sw0 = new V3(), axis = new V3(), tq = new THREE.Quaternion(), pv = new V3();
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    const skillFor = r => { const l = r - 1; return { react: Math.max(0.15, 0.3 - l * 0.03), dur: Math.max(0.34, 0.5 - l * 0.03), reach: Math.min(1.6, 0.95 + l * 0.12), lift: Math.min(1.1, 0.7 + l * 0.08), noise: Math.max(0.2, 0.55 - l * 0.07), read: Math.min(0.75, l * 0.14), guess: Math.min(0.32, l * 0.07), catchV: 15 + l * 1.5 }; };
    skill = skillFor(1);

    const sw = ui.el('sw', `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polyline points=""/></svg>`), poly = sw.querySelector('polyline');
    const hR = ui.el('pill tl'), hD = ui.el('pill tc dots', '<i></i>'.repeat(5)), hS = ui.el('pill tr'), hint = ui.el('hint'), pw = ui.el('pw', '<i></i><s></s>');
    hud();
    function hud() { hR.innerHTML = `<small>Round</small><b>${round}</b>`; hS.innerHTML = `<small>Score</small><b>${score}</b>`; }
    function updDots() { [...hD.children].forEach((e, i) => { e.className = i < res.length ? (res[i] ? 'g' : 'x') : i === res.length && st !== 'over' && st !== 'intro' ? 'c' : ''; }); }

    const FRAME = [[-GW - PR, 0, -GW - PR, GH + PR], [GW + PR, 0, GW + PR, GH + PR], [-GW - PR, GH + PR, GW + PR, GH + PR]].map(([x0, y0, x1, y1]) => {
      const a = new V3(x0, y0, GZ), dd = new V3(x1 - x0, y1 - y0, 0);
      return { a, d: dd, l2: dd.lengthSq() };
    });

    function integrate(p, v, w, h) {
      const s = v.length();
      acc.set(-KD * s * v.x + KM * (w.y * v.z - w.z * v.y), -KD * s * v.y + KM * (w.z * v.x - w.x * v.z) - G, -KD * s * v.z + KM * (w.x * v.y - w.y * v.x));
      v.addScaledVector(acc, h); p.addScaledVector(v, h); w.multiplyScalar(1 - 0.2 * h);
    }
    function solve(tx, ty, S, w) {
      let ax = tx, ay = ty;
      for (let k = 0; k < 6; k++) {
        sv0.set(ax, ay - BR, GZ).normalize().multiplyScalar(S);
        sp0.set(0, BR, 0); tv.copy(sv0); sw0.copy(w);
        let i = 0;
        while (sp0.z > GZ && i++ < 900) integrate(sp0, tv, sw0, 1 / 240);
        ax += tx - sp0.x; ay += ty - sp0.y;
      }
      return sv0.set(ax, ay - BR, GZ).normalize().multiplyScalar(S);
    }
    function hitSeg(s) {
      tv.subVectors(bp, s.a);
      tmp.copy(s.a).addScaledVector(s.d, clamp(tv.dot(s.d) / s.l2, 0, 1));
      tv.subVectors(bp, tmp);
      const dd = tv.length(), m = BR + PR;
      if (dd >= m || dd < 1e-6) return;
      tv.multiplyScalar(1 / dd); bp.copy(tmp).addScaledVector(tv, m);
      const vn = bv.dot(tv);
      if (vn >= 0) return;
      bv.addScaledVector(tv, -1.6 * vn); bw.multiplyScalar(0.5);
      if (-vn > 2 && st === 'flight') {
        postHit++; api.sfx('hit'); shake = 0.3;
        for (let i = 0; i < 12; i++) chips.spawn(bp, rnd(-2, 2), rnd(0, 3), rnd(-1, 2), '#ffffff', rnd(0.4, 0.8), rnd(0.02, 0.04));
      }
    }
    function physStep(h, live) {
      const pz = bp.z;
      integrate(bp, bv, bw, h);
      if (bp.y < BR) {
        bp.y = BR;
        if (bv.y < 0) bv.y = bv.y < -1 ? -bv.y * 0.5 : 0;
        bv.x *= 1 - 1.6 * h; bv.z *= 1 - 1.6 * h; bw.multiplyScalar(1 - 4 * h);
      }
      for (const s of FRAME) hitSeg(s);
      if (pz > GZ && bp.z <= GZ) {
        cross.copy(bp); crossed = true;
        if (live) for (const r of rings) if (r.on && Math.hypot(bp.x - r.x, bp.y - r.y) < 0.4) ringHits.push(r);
        if (Math.abs(bp.x) < GW && bp.y < GH) inGoal = true;
        else if (live) resolve('miss');
      }
      if (inGoal && bp.z > GZ) inGoal = false;
      if (inGoal) {
        if (live && bp.z < GZ - BR) resolve('goal');
        const bz = lerp(GZ - ND, GZ - NT, clamp(bp.y / GH, 0, 1)) + BR;
        if (bp.z < bz) { bp.z = bz; if (bv.z < -1.5) netHit(bp, -bv.z); if (bv.z < 0) { bv.z *= -0.12; bv.x *= 0.45; bv.y *= 0.6; } }
        if (bp.x < -GW + BR) { bp.x = -GW + BR; bv.x = Math.abs(bv.x) * 0.2; } else if (bp.x > GW - BR) { bp.x = GW - BR; bv.x = -Math.abs(bv.x) * 0.2; }
        if (bp.y > GH - BR) { bp.y = GH - BR; if (bv.y > 0) bv.y *= -0.2; }
      } else if (pz >= GZ - 4.9 + BR && bp.z < GZ - 4.9 + BR && bp.y < 0.95 && Math.abs(bp.x) < 34) { bp.z = GZ - 4.9 + BR; bv.z *= -0.35; bv.x *= 0.6; }
    }
    function keeperHit() {
      for (const s of KS) {
        tv.subVectors(bp, s.c);
        const dd = tv.length(), m = BR + s.r;
        if (dd >= m || dd < 1e-6) continue;
        tv.multiplyScalar(1 / dd);
        const vn = bv.dot(tv);
        if (vn >= 0) continue;
        bp.copy(s.c).addScaledVector(tv, m);
        const b = dive.on ? clamp((shotT - dive.t0) / dive.dur, 0, 1) : 0;
        if (s.glove && bv.length() < skill.catchV && b > 0.55) { caught = true; bv.set(0, 0, 0); bw.set(0, 0, 0); resolve('save'); return; }
        bv.addScaledVector(tv, -1.5 * vn).multiplyScalar(0.62); bv.x += rnd(-1, 1); bv.y += rnd(0.5, 2);
        bw.multiplyScalar(0.3); touched = true; api.sfx('hit'); shake = 0.15;
        for (let i = 0; i < 8; i++) chips.spawn(bp, rnd(-2, 2), rnd(0, 2.5), rnd(0, 2), '#ffffff', rnd(0.3, 0.6), rnd(0.015, 0.03));
        if (bv.z > -2) resolve('save');
        return;
      }
    }
    function startDive(tx, ty, type) {
      const x0 = P.x, dx = tx - x0, D = Math.abs(dx), side = dx < 0 ? -1 : 1;
      Object.assign(dive, { on: true, t0: shotT, x0, side, type: type || 'dive', dur: skill.dur, th: 0, lift: 0 });
      if (type === 'watch') { dive.d = clamp(dx, -0.4, 0.4); return; }
      if (D < 0.6) {
        dive.d = dx;
        if (ty > 1.6) { dive.type = 'up'; dive.lift = clamp(ty - L, 0, skill.lift * 0.6); } else dive.type = 'block';
        return;
      }
      const th = clamp(Math.atan2(D, Math.max(0.15, ty - 0.2)), 0.3, 1.5);
      dive.th = th;
      dive.d = side * clamp(D - L * Math.sin(th), 0, skill.reach);
      dive.lift = clamp(ty - L * Math.cos(th), 0.15 * Math.sin(th), skill.lift);
    }
    function think() {
      if (dive.on) return;
      if (plan.guess && shotT >= 0.05) return startDive(plan.gx, plan.gy);
      if (shotT < skill.react) return;
      const tc = Math.max(0.01, (bp.z - GZ) / Math.max(1, -bv.z));
      let px = bp.x + bv.x * tc, py = bp.y + bv.y * tc - 0.5 * G * tc * tc;
      px = lerp(px, shot.tx, skill.read) + gauss() * skill.noise;
      py = lerp(py, shot.ty, skill.read) + gauss() * skill.noise * 0.6;
      if (Math.abs(px) > GW + 0.6 || py > GH + 0.6) return startDive(clamp(px, -1, 1) * 0.3, 1, 'watch');
      startDive(clamp(px, -GW - 0.2, GW + 0.2), clamp(py, 0.15, GH + 0.2));
    }

    function newShot() {
      st = 'aim';
      bp.set(0, BR, 0); bv.set(0, 0, 0); bw.set(0, 0, 0); ball.visible = true;
      inGoal = crossed = touched = caught = false; postHit = 0; shotT = 0; dive.on = false; trN = 0;
      ringHits.length = 0;
      setRings(); updDots();
      hint.textContent = round === 1 && shotN < 2 ? (coarse ? 'Swipe from the ball to the goal · curve the swipe to bend it' : 'Swipe from the ball to the goal, or aim with arrows and hold Space') : '';
    }
    function kick(tx, ty, pw0, c) {
      if (st !== 'aim') return;
      const S = 17 + pw0 * 15, sig = 0.07 + Math.max(0, pw0 - 0.6) * 1.15;
      tx += gauss() * sig; ty = Math.max(0.15, ty + gauss() * sig * 0.75);
      bw.set(0, c * WMAX, 0);
      bv.copy(solve(tx, ty, S, bw)); bp.set(0, BR, 0);
      shot = { tx, ty, S, c };
      plan.guess = Math.random() < skill.guess; plan.gx = (Math.random() < 0.5 ? -1 : 1) * rnd(1.4, 3.2); plan.gy = rnd(0.3, 2);
      st = 'flight'; shotT = 0; shotN++; shotsTot++;
      api.sfx('tap'); shake = 0.06; hint.textContent = '';
      for (let i = 0; i < 16; i++) chips.spawn(bp, rnd(-1.4, 1.4), rnd(1, 3.2), rnd(-0.5, 1.6), pick(['#3d9a3f', '#5bb553', '#2f7d33', '#7cc867']), rnd(0.5, 0.9), rnd(0.03, 0.05));
    }
    function resolve(kind) {
      if (st !== 'flight') return;
      st = 'result'; resT = 0;
      const ok = kind === 'goal';
      res.push(ok);
      let pts = 0, label, sub = '', color = '#fff';
      tmp.copy(bp).project(cam);
      const sx = (tmp.x + 1) * 50, sy = (1 - tmp.y) * 50;
      if (ok) {
        goals++; goalsR++; pts = 100;
        const bonus = [];
        for (const r of ringHits) { pts += 150; ringsHit++; bonus.push('Ring +150'); r.on = false; r.m.visible = false; for (let i = 0; i < 26; i++) chips.spawn(r.m.position, rnd(-3, 3), rnd(-1, 4), rnd(-2, 2), pick(['#ffc84a', '#ffe08a', '#ff9a1f']), rnd(0.6, 1.1), rnd(0.03, 0.06), 6); }
        if (Math.abs(cross.x) > GW - 0.9 && cross.y > GH - 0.75) { pts += 50; bonus.push('Top corner +50'); }
        if (Math.abs(shot.c) > 0.55) { pts += 25; bonus.push('Curler +25'); }
        if (postHit) { pts += 25; bonus.push('In off the post +25'); }
        if (shot.S > 29) { pts += 25; bonus.push('Rocket +25'); }
        label = 'GOAL!'; sub = bonus.join(' · ');
        exc = 1; shake = Math.max(shake, 0.12); api.sfx('good');
        for (let i = 0; i < 140; i++) tmp.set(rnd(-6, 6), rnd(3, 5.5), GZ - rnd(1, 3)), chips.spawn(tmp, rnd(-2, 2), rnd(0, 3), rnd(0, 3), pick(api.colors.hues), rnd(2, 3.4), rnd(0.06, 0.09), 1.6, 1.4);
      } else if (kind === 'save') {
        label = caught ? 'CAUGHT!' : 'SAVED!'; color = '#ffe08a'; exc = 0.35; api.sfx('bad');
      } else {
        label = postHit ? 'POST!' : !crossed ? 'MISSED!' : cross.y >= GH ? 'OVER!' : 'WIDE!'; color = '#ffd0d0'; exc = 0.2; api.sfx('bad');
      }
      score += pts; hud(); api.score(score);
      ui.banner(label, sub, color);
      if (pts) ui.pop('+' + pts, clamp(sx, 8, 92), clamp(sy, 15, 85), '#ffe08a');
      updDots();
    }
    function afterShot() {
      if (shotN - goalsR > 2) return gameOver();
      if (shotN >= 5) {
        round++; shotN = 0; goalsR = 0; res = []; skill = skillFor(round); setJersey(round); hud();
        ui.banner('Round ' + round, 'The keeper gets sharper', '#ffe08a'); api.sfx('win');
      }
      newShot();
    }
    function gameOver() {
      st = 'over'; updDots(); ret.visible = false;
      const nb = api.submit(score);
      api.sfx('lose');
      api.overlay({ kicker: nb ? 'New best!' : '3D', title: 'Full time', text: `You reached round ${round}. Score 3 of 5 to beat each round.`, stats: [['Score', score], ['Goals', goals + '/' + shotsTot], ['Round', round], ['Rings', ringsHit]], button: 'Play again', onAction: reset });
    }
    function reset() {
      round = 1; score = 0; shotN = goalsR = goals = shotsTot = ringsHit = 0; res = []; skill = skillFor(1); setJersey(1);
      hud(); api.score(0); newShot();
    }


    const screenY = y => { tmp.set(0, y, GZ).project(cam); return (1 - tmp.y) * H / 2; };
    function unproject(px, py, out) {
      ndc.set(px / (W / 2) - 1, 1 - py / (H / 2)); ray.setFromCamera(ndc, cam);
      const o = ray.ray.origin, dd = ray.ray.direction, k = (GZ - o.z) / Math.min(-1e-3, dd.z);
      return out.set(o.x + dd.x * k, o.y + dd.y * k, GZ);
    }
    function swipeShot(p) {
      const s = p[0], e = p[p.length - 1], dx = e.x - s.x, dy = e.y - s.y, len = Math.hypot(dx, dy);
      if (len < 40 || dy > -25) return;
      let j = p.length - 1;
      while (j > 0 && e.t - p[j - 1].t < 120) j--;
      if (j === p.length - 1 && j > 0) j--;
      const q = p[j], fl = Math.hypot(e.x - q.x, e.y - q.y) / H, ft = Math.max(16, e.t - q.t) / 1000;
      const pw0 = clamp((fl / ft - 0.8) / 3.2, 0, 1);
      let dev = 0;
      for (const r of p) { const c = (dx * (r.y - s.y) - dy * (r.x - s.x)) / len; if (Math.abs(c) > Math.abs(dev)) dev = c; }
      const c = Math.abs(dev / len) < 0.05 ? 0 : clamp(dev / len * 3.2, -1, 1);
      const yb = screenY(0), yt = screenY(GH), minY = yb - (yb - yt) * 0.15;
      let ex = e.x, ey = e.y;
      if (ey > minY) { const k = (minY - s.y) / dy; ex = s.x + dx * k; ey = minY; }
      unproject(ex, ey, pv);
      kick(clamp(pv.x, -9, 9), clamp(pv.y, 0.2, 5), pw0, c);
    }
    const drawSwipe = () => poly.setAttribute('points', path.map(q => q.x.toFixed(1) + ',' + q.y.toFixed(1)).join(' '));
    function release() { const p = path; path = null; sw.classList.add('fade'); if (p && p.length > 1) swipeShot(p); }
    api.on(canvas, 'pointerdown', e => {
      if (st !== 'aim' || charging) return;
      e.preventDefault();
      kbMode = false;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      const l = gl.toLocal(e);
      path = [{ x: l.x, y: l.y, t: e.timeStamp }]; pid = e.pointerId;
      sw.classList.remove('fade'); drawSwipe();
    });
    api.on(canvas, 'pointermove', e => {
      if (!path || e.pointerId !== pid) return;
      const l = gl.toLocal(e), last = path[path.length - 1];
      if (Math.hypot(l.x - last.x, l.y - last.y) < 3) return;
      path.push({ x: l.x, y: l.y, t: e.timeStamp }); drawSwipe();
      if (l.y < 4) release();
    });
    api.on(canvas, 'pointerup', e => {
      if (!path || e.pointerId !== pid) return;
      const l = gl.toLocal(e);
      path.push({ x: l.x, y: l.y, t: e.timeStamp });
      release();
    });
    api.on(canvas, 'pointercancel', () => { path = null; sw.classList.add('fade'); });


    api.on(window, 'keydown', e => {
      if (st !== 'aim') return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !charging && !path) { charging = true; chargeT = 0; power = 0; kbMode = true; } }
      else if (e.code === 'KeyA' || e.code === 'KeyD') { curl = clamp(curl + (e.code === 'KeyA' ? 0.5 : -0.5), -1, 1); kbMode = true; }
      else if (e.code.startsWith('Arrow')) kbMode = true;
    });
    api.on(window, 'keyup', e => {
      if (e.code !== 'Space' || !charging) return;
      charging = false; pw.classList.remove('on');
      if (st === 'aim') kick(aimX, aimY, power, curl);
    });

    newShot(); st = 'intro'; updDots();
    api.overlay({ kicker: '3D', title: 'Penalty Kick', text: 'Swipe from the ball toward the goal: a faster swipe is a harder shot, a curved swipe bends the ball. Score 3 of 5 to beat each round, and thread the gold rings for bonus points.', button: 'Play', onAction: reset });

    api.loop((dt, now) => {
      const t = now / 1000;
      if (st === 'aim') {
        aimX = clamp(aimX + ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * 3.2 * dt, -GW - 0.8, GW + 0.8);
        aimY = clamp(aimY + ((keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0)) * 2.4 * dt, 0.2, GH + 0.8);
        if (charging) { chargeT += dt; const u = chargeT / 0.95 % 2; power = u < 1 ? u : 2 - u; }
        keeperPose(t, dt * 60);
      } else if (st === 'flight') {
        const n = Math.max(4, Math.ceil(dt * 300)), h = dt / n;
        for (let i = 0; i < n && st === 'flight'; i++) {
          shotT += h; think(); keeperPose(t, h * 300); updSpheres(); physStep(h, true);
          if (st === 'flight' && !caught) keeperHit();
          if (st === 'flight' && (shotT > 3 || bp.z > 8 || (postHit && !inGoal && bv.z > 0.5) || (bp.y <= BR + 1e-3 && bv.lengthSq() < 0.3))) resolve(touched ? 'save' : 'miss');
        }
      } else if (st === 'result') {
        resT += dt; shotT += dt; keeperPose(t, dt * 60);
        if (caught) { kp.updateMatrixWorld(true); arms[-1].glove.getWorldPosition(tv); arms[1].glove.getWorldPosition(tmp); bp.addVectors(tv, tmp).multiplyScalar(0.5); bp.z += 0.12; }
        else if (ball.visible) { const n = Math.max(4, Math.ceil(dt * 300)), h = dt / n; for (let i = 0; i < n; i++) physStep(h, false); if (bp.z < -19 || bp.z > 12) ball.visible = false; }
        if (resT > 1.9) afterShot();
      } else keeperPose(t, dt * 60);


      ball.position.copy(bp);
      if (st === 'flight' || st === 'result') {
        const k = bp.y <= BR + 0.01 ? 1 / BR : 0.3 / BR;
        axis.set(bv.z * k + bw.x, bw.y, -bv.x * k + bw.z);
        const a = axis.length();
        if (a > 1e-4 && !caught) ball.quaternion.premultiply(tq.setFromAxisAngle(axis.multiplyScalar(1 / a), a * dt));
        trAcc += dt;
        if (st === 'flight' && trAcc > 0.012) { trAcc = 0; trP[trK].copy(bp); trK = (trK + 1) % TRN; trN = Math.min(TRN, trN + 1); }
        if (st === 'result' && trAcc > 0.03) { trAcc = 0; trN = Math.max(0, trN - 1); }
      }
      for (let i = 0; i < TRN; i++) {
        const j = (trK - 1 - i + TRN * 2) % TRN;
        d.position.copy(trP[j]); d.rotation.set(0, 0, 0); d.scale.setScalar(i < trN && st !== 'aim' ? 1 - i / TRN : 0); d.updateMatrix();
        trail.setMatrixAt(i, d.matrix);
      }
      trail.instanceMatrix.needsUpdate = true;

      exc = lerp(exc, 0.12, damp(0.7, dt));
      crowd(t);
      netUpdate(dt);
      chips.update(dt);
      rings.forEach((r, i) => { if (r.on) { r.m.rotation.y = Math.sin(t * 2 + i) * 0.35; r.m.scale.setScalar(1 + 0.05 * Math.sin(t * 6 + i)); } });
      ret.visible = st === 'aim' && kbMode;
      if (ret.visible) {
        ret.position.set(aimX, aimY, GZ + 0.05);
        retArrow.visible = curl !== 0;
        retArrow.position.set(curl < 0 ? 0.48 : -0.48, 0, 0);
        retArrow.rotation.z = curl < 0 ? 0 : Math.PI;
        retArrow.scale.setScalar(0.8 + Math.abs(curl) * 0.5);
      }
      pw.classList.toggle('on', charging);
      if (charging) pw.style.setProperty('--p', (power * 100).toFixed(1) + '%');


      if (st === 'flight' || st === 'result') {
        camT.set(bp.x * 0.28, 1.45 + Math.max(0, bp.y - 1.2) * 0.25, clamp(bp.z + 7, GZ + 7.5, CAM0.z));
        lookT.set(bp.x * 0.5, lerp(LOOK0.y, bp.y, 0.4), Math.min(lerp(LOOK0.z, bp.z, 0.3), camT.z - 4));
      } else {
        camT.set(CAM0.x + Math.sin(t * 0.4) * 0.05, CAM0.y + Math.sin(t * 0.6) * 0.025, CAM0.z);
        lookT.copy(LOOK0);
      }
      const ck = st === 'aim' ? 4.5 : 2.6;
      camPos.lerp(camT, damp(ck, dt)); camLook.lerp(lookT, damp(ck + 1, dt));
      shake *= Math.exp(-6 * dt);
      cam.position.copy(camPos); cam.position.x += rnd(-1, 1) * shake * 0.3; cam.position.y += rnd(-1, 1) * shake * 0.3;
      cam.lookAt(camLook);
      renderer.render(scene, cam);
    });

    return () => K.dispose(scene);
  }

  Ameplay.register({
    id: 'penalty-3d',
    title: 'Penalty Kick',
    category: '3D',
    blurb: 'Bend it past a sharper keeper. Score 3 of 5 to advance.',
    help: 'Swipe from the ball to the goal (faster = harder, curve the swipe to bend it) · or <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> aim, <kbd>A</kbd> <kbd>D</kbd> curl, hold and release <kbd>Space</kbd> to shoot',
    better: 'high',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 46V14h50v32"/><path d="M7 14l7 7h36l7-7M14 21v25M50 21v25M24 21v25M32 21v25M40 21v25" opacity=".4"/><circle cx="32" cy="48" r="8"/><path d="M28.5 45l3.5-2 3.5 2-1.3 4h-4.4z"/></svg>',
    css: css3d('penalty-3d') + `
.gm-penalty-3d .dots{gap:7px;padding:9px 13px}
.gm-penalty-3d .dots i{width:13px;height:13px;border-radius:50%;background:rgba(255,255,255,.18);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55)}
.gm-penalty-3d .dots i.g{background:#22b07d;box-shadow:inset 0 0 0 2px rgba(255,255,255,.85)}
.gm-penalty-3d .dots i.x{background:#ef4f4f;box-shadow:inset 0 0 0 2px rgba(255,255,255,.85)}
.gm-penalty-3d .dots i.c{background:#fff;animation:penalty-3d-blink 1s ease-in-out infinite}
@keyframes penalty-3d-blink{50%{transform:scale(.72);opacity:.65}}
.gm-penalty-3d .pw{position:absolute;right:16px;top:50%;width:16px;height:46%;transform:translateY(-50%);border-radius:999px;background:rgba(16,18,36,.45);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55);overflow:hidden;opacity:0}
.gm-penalty-3d .pw.on{opacity:1}
.gm-penalty-3d .pw i{position:absolute;inset:0;background:linear-gradient(to top,#22b07d,#9be15d 45%,#ffc84a 64%,#ef4f4f 88%);clip-path:inset(calc(100% - var(--p,0%)) 0 0 0)}
.gm-penalty-3d .pw s{position:absolute;left:0;right:0;bottom:60%;height:2px;background:#fff}
.gm-penalty-3d .sw{position:absolute;inset:0}
.gm-penalty-3d .sw svg{display:block;width:100%;height:100%}
.gm-penalty-3d .sw polyline{fill:none;stroke:#fff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;opacity:.9;vector-effect:non-scaling-stroke}
.gm-penalty-3d .sw.fade polyline{opacity:0;transition:opacity .45s}
`,
    mount(root, api) { return boot(api, gl => penalty(root, api, gl), root); }
  });
})();

