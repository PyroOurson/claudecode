
(() => {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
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

  function hash2(x, z) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z, oct) {
    let s = 0, amp = .5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, z * f); n += amp; amp *= .5; f *= 2.03; }
    return s / n;
  }

  const uiCss = id => `
.gm-${id} .wrap{position:relative;max-width:100%;container-type:inline-size;border-radius:var(--r);overflow:hidden;background:#bcd6ee;box-shadow:0 18px 40px -24px rgba(20,24,60,.55)}
.gm-${id} .wrap canvas{width:100%!important;height:100%!important;aspect-ratio:auto!important;display:block;border-radius:0}
.gm-${id} .hud{position:absolute;inset:0;pointer-events:none;font-family:var(--sans);color:#fff}
.gm-${id} .chip{position:relative;display:flex;flex-direction:column;gap:1px;padding:max(4px,1cqw) max(7px,1.6cqw);border-radius:max(8px,1.5cqw);background:rgba(16,18,40,.42);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 8px 20px -10px rgba(0,0,0,.55)}
.gm-${id} .chip .k{font-size:max(7px,1.1cqw);font-weight:900;letter-spacing:.12em;text-transform:uppercase;opacity:.72}
.gm-${id} .chip .v{font-size:max(12px,2.6cqw);font-weight:900;font-variant-numeric:tabular-nums;line-height:1.08;letter-spacing:-.02em}
.gm-${id} .chip .v small{font-size:.5em;opacity:.7;margin-left:3px}
.gm-${id} .pop{position:absolute;left:50%;top:34%;font-size:max(16px,3.3cqw);font-weight:900;white-space:nowrap;text-shadow:0 3px 0 rgba(0,0,0,.28),0 0 22px rgba(255,190,70,.9);animation:${id}-pop 1.05s cubic-bezier(.2,.8,.2,1) forwards}
.gm-${id} .pop.sm{font-size:max(12px,2cqw);top:44%;text-shadow:0 2px 0 rgba(0,0,0,.3)}
.gm-${id} .pop.bad{color:#ffd0d0;text-shadow:0 2px 0 rgba(0,0,0,.3)}
@keyframes ${id}-pop{0%{opacity:0;transform:translate(-50%,-20%) scale(.55)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.18)}28%{transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-170%) scale(.96)}}
.gm-${id} .ctl{display:none;width:100%;max-width:960px;justify-content:space-between;align-items:center;gap:12px}
.gm-${id} .pad{display:flex;gap:12px}
.gm-${id} .pad.r{margin-left:auto}
.gm-${id} .pad button{width:68px;height:68px;padding:0;border-radius:50%;border:0;background:var(--sunk);color:var(--ink);display:grid;place-items:center;touch-action:none;-webkit-user-select:none;user-select:none;cursor:pointer;box-shadow:inset 0 -4px 0 rgba(31,29,43,.12)}
.gm-${id} .pad button.on{background:var(--accent);color:#fff;box-shadow:none;transform:translateY(2px)}
.gm-${id} .pad svg{width:42%;height:42%;pointer-events:none}
@media (hover:none),(pointer:coarse){.gm-${id} .ctl{display:flex}}
.gm-${id}.touch .ctl{display:flex}
.fs .gm-${id} .ctl{position:absolute;left:0;right:0;bottom:max(12px,env(safe-area-inset-bottom));width:auto;max-width:none;padding:0 14px;box-sizing:border-box;pointer-events:none;z-index:3}
.fs .gm-${id} .pad button{pointer-events:auto;background:rgba(255,255,255,.5);opacity:.85}
.fs .gm-${id} .hud>div[style*="right"],.fs .gm-${id} .speedo{margin-right:max(0px,calc(48px - 1.6cqw))}
.fs .gm-${id} .ctl{padding-right:84px}
.fs .gm-${id} .cam{bottom:96px}
`;

  const ARROW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

  function ui(root, canvas) {
    const wrap = document.createElement('div');
    wrap.className = 'wrap';
    const cvs = canvas.style;
    for (const k of ['width', 'aspectRatio']) {
      let val = cvs[k];
      wrap.style[k] = val;
      Object.defineProperty(cvs, k, { get: () => val, set: x => { val = x; wrap.style[k] = x; } });
    }
    root.append(wrap);
    root.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') root.classList.add('touch'); });
    wrap.append(canvas);
    const hud = document.createElement('div');
    hud.className = 'hud';
    wrap.append(hud);
    const row = style => {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;display:flex;align-items:flex-start;gap:max(6px,1cqw);' + style;
      hud.append(el);
      return el;
    };
    const chip = (parent, k) => {
      const el = document.createElement('div');
      el.className = 'chip';
      el.innerHTML = `<span class="k">${k}</span><span class="v"></span>`;
      parent.append(el);
      return el.lastChild;
    };
    const pop = (text, cls) => {
      const el = document.createElement('div');
      el.className = 'pop' + (cls ? ' ' + cls : '');
      el.textContent = text;
      el.addEventListener('animationend', () => el.remove());
      hud.append(el);
    };
    let ctl = null;
    const pad = (side, defs, held) => {
      if (!ctl) { ctl = document.createElement('div'); ctl.className = 'ctl'; root.append(ctl); }
      const el = document.createElement('div');
      el.className = 'pad ' + side;
      for (const [code, svg, label] of defs) {
        const b = document.createElement('button');
        b.type = 'button'; b.innerHTML = svg; b.setAttribute('aria-label', label);
        const off = () => { held.delete(code); b.classList.remove('on'); };
        b.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation();
          held.add(code); b.classList.add('on');
          try { b.setPointerCapture(e.pointerId); } catch (err) {}
        });
        b.addEventListener('pointerup', off);
        b.addEventListener('pointercancel', off);
        b.addEventListener('lostpointercapture', off);
        b.addEventListener('contextmenu', e => e.preventDefault());
        el.append(b);
      }
      ctl.append(el);
      return el;
    };
    return { wrap, hud, row, chip, pop, pad };
  }

  function geoKit(THREE) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), up2 = new THREE.Vector3(1, 0, 0), pa = new THREE.Vector3(), pb = new THREE.Vector3();
    const BOX = new THREE.BoxGeometry(1, 1, 1), white = new THREE.Color(1, 1, 1);
    function acc() {
      const pos = [], nor = [], col = [];
      const A = {
        add(geo, x, y, z, rx, ry, rz, sx, sy, sz, c) {
          const g = geo.index ? geo.toNonIndexed() : geo.clone();
          eu.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(eu);
          m4.compose(v3.set(x || 0, y || 0, z || 0), q, s3.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
          g.applyMatrix4(m4);
          const p = g.attributes.position, n = g.attributes.normal, ca = g.attributes.color, k = c || white;
          for (let i = 0; i < p.count; i++) {
            pos.push(p.getX(i), p.getY(i), p.getZ(i));
            nor.push(n.getX(i), n.getY(i), n.getZ(i));
            if (ca && !c) col.push(ca.getX(i), ca.getY(i), ca.getZ(i)); else col.push(k.r, k.g, k.b);
          }
          g.dispose();
          return A;
        },
        box(sx, sy, sz, x, y, z, c, rx, ry, rz) { return A.add(BOX, x, y, z, rx, ry, rz, sx, sy, sz, c); },
        beam(x1, y1, z1, x2, y2, z2, w, h, c) {
          pa.set(x1, y1, z1); pb.set(x2, y2, z2);
          const len = pa.distanceTo(pb);
          m4.lookAt(pb, pa, Math.abs(pb.y - pa.y) > len * .98 ? up2 : up);
          q.setFromRotationMatrix(m4);
          eu.setFromQuaternion(q);
          return A.add(BOX, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, eu.x, eu.y, eu.z, w, h, len, c);
        },
        build() {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
          g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
          g.computeBoundingSphere();
          return g;
        }
      };
      return A;
    }
    function smooth(g0, deg) {
      const g = g0.index ? g0.toNonIndexed() : g0;
      const p = g.attributes.position, n = g.attributes.normal, cnt = p.count, map = new Map(), out = new Float32Array(cnt * 3), lim = Math.cos(deg * Math.PI / 180);
      for (let i = 0; i < cnt; i++) {
        const k = Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);
        const l = map.get(k);
        if (l) l.push(i); else map.set(k, [i]);
      }
      for (const list of map.values()) for (const i of list) {
        let x = 0, y = 0, z = 0;
        const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
        for (const j of list) {
          const mx = n.getX(j), my = n.getY(j), mz = n.getZ(j);
          if (nx * mx + ny * my + nz * mz >= lim) { x += mx; y += my; z += mz; }
        }
        const l = Math.hypot(x, y, z);
        if (l < 1e-6) { out[i * 3] = nx; out[i * 3 + 1] = ny || 1; out[i * 3 + 2] = nz; } else { out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; }
      }
      g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
      return g;
    }
    function rpoly(pts, r) {
      const sh = new THREE.Shape(), n = pts.length;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], rr = Array.isArray(r) ? r[i] : r;
        const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), a = Math.min(rr, d1 / 2.2, d2 / 2.2);
        const sx = p1[0] + (p0[0] - p1[0]) * a / d1, sy = p1[1] + (p0[1] - p1[1]) * a / d1, ex = p1[0] + (p2[0] - p1[0]) * a / d2, ey = p1[1] + (p2[1] - p1[1]) * a / d2;
        if (i === 0) sh.moveTo(sx, sy); else sh.lineTo(sx, sy);
        if (a > 0) sh.quadraticCurveTo(p1[0], p1[1], ex, ey);
      }
      sh.closePath();
      return sh;
    }
    function side(pts, width, r, bev, seg) {
      const b = bev || 0;
      const g = new THREE.ExtrudeGeometry(rpoly(pts, r), { depth: Math.max(.001, width - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg || 3 });
      g.translate(0, 0, -(width - 2 * b) / 2);
      g.rotateY(-Math.PI / 2);
      return smooth(g, 50);
    }
    function loft(secs) {
      const n = secs[0].length, pos = [], idx = [];
      for (const s of secs) for (const p of s) pos.push(p[0], p[1], p[2]);
      for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < n; i++) {
        const a = k * n + i, b = k * n + (i + 1) % n, c = (k + 1) * n + i, d = (k + 1) * n + (i + 1) % n;
        idx.push(a, c, b, b, c, d);
      }
      for (const [k, flip] of [[0, 1], [secs.length - 1, 0]]) {
        let cx = 0, cy = 0, cz = 0;
        for (const p of secs[k]) { cx += p[0]; cy += p[1]; cz += p[2]; }
        const ci = pos.length / 3;
        pos.push(cx / n, cy / n, cz / n);
        for (let i = 0; i < n; i++) {
          const a = k * n + i, b = k * n + (i + 1) % n;
          if (flip) idx.push(ci, b, a); else idx.push(ci, a, b);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    function foil(chord, thick, n, z0, y0, cam) {
      const out = [], pr = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = (1 - Math.cos(t * Math.PI)) / 2;
        pr.push([x, 5 * thick * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x * x * x - .1036 * x * x * x * x), x]);
      }
      for (let i = 0; i <= n; i++) out.push([z0 + pr[i][0] * chord, y0 + pr[i][1] * chord + (cam || 0) * Math.sin(pr[i][0] * Math.PI) * chord]);
      for (let i = n - 1; i >= 1; i--) out.push([z0 + pr[i][0] * chord, y0 - pr[i][1] * chord * .8 + (cam || 0) * Math.sin(pr[i][0] * Math.PI) * chord]);
      return out;
    }
    function tint(g, fn) {
      const p = g.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color();
      for (let i = 0; i < p.count; i++) { fn(t, p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    }
    const lc = hex => new THREE.Color(hex).convertSRGBToLinear();
    return { acc, smooth, rpoly, side, loft, foil, tint, lc, BOX };
  }

  function kit(THREE) {
    const std = (hex, o) => {
      const m = new THREE.MeshStandardMaterial(Object.assign({ color: hex, roughness: .6, metalness: 0 }, o));
      m.color.convertSRGBToLinear(); m.emissive.convertSRGBToLinear();
      return m;
    };
    const lin = hex => new THREE.Color(hex).convertSRGBToLinear();

    function sky(radius) {
      const u = {
        top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, bot: { value: new THREE.Color() },
        sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, sunAmt: { value: 1 }
      };
      const m = new THREE.ShaderMaterial({
        uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vD;\nvoid main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunAmt; varying vec3 vD;\n' +
          'void main(){ vec3 d = normalize(vD); float h = d.y;\n' +
          'vec3 c = h > 0.0 ? mix(hor, top, pow(min(h * 1.7, 1.0), 0.55)) : mix(hor, bot, min(-h * 5.0, 1.0));\n' +
          'float s = max(dot(d, sunDir), 0.0);\n' +
          'c += sunCol * (smoothstep(0.9993, 0.9997, s) * 7.0 + pow(s, 9.0) * 0.28 + pow(s, 90.0) * 0.6) * sunAmt;\n' +
          'gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), m);
      mesh.frustumCulled = false; mesh.renderOrder = -10;
      return { mesh, u };
    }

    function burst(scene, n, size) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshStandardMaterial({ roughness: .5, metalness: .2 }), n);
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const P = [], dummy = new THREE.Object3D(), tc = new THREE.Color();
      for (let i = 0; i < n; i++) {
        P.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), rx: 0, ry: 0, life: 0, s: 1 });
        im.setColorAt(i, tc.set(0xffffff));
        dummy.scale.setScalar(0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
      }
      scene.add(im);
      let next = 0, live = 0;
      return {
        fire(pos, count, speed, colors, up) {
          for (let k = 0; k < count; k++) {
            const i = next, q = P[i]; next = (next + 1) % n;
            q.p.copy(pos);
            q.v.set(rnd(-1, 1), rnd(-.2, 1) + up, rnd(-1, 1)).normalize().multiplyScalar(speed * rnd(.35, 1));
            q.life = rnd(.7, 1.4); q.s = rnd(.5, 1.5); q.rx = rnd(-9, 9); q.ry = rnd(-9, 9);
            im.setColorAt(i, tc.set(pick(colors)).convertSRGBToLinear());
          }
          im.instanceColor.needsUpdate = true;
          live = 1.6;
        },
        update(dt, g, floor, shift) {
          if (live <= 0) return;
          live -= dt;
          for (let i = 0; i < n; i++) {
            const q = P[i];
            if (q.life <= 0) { if (q.s) { q.s = 0; dummy.scale.setScalar(0); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); } continue; }
            q.life -= dt;
            q.v.y -= g * dt;
            q.p.addScaledVector(q.v, dt);
            if (shift) q.p.z += shift;
            if (q.p.y < floor) { q.p.y = floor; q.v.y *= -.35; q.v.x *= .7; q.v.z *= .7; }
            dummy.position.copy(q.p);
            dummy.rotation.set(q.rx * q.life, q.ry * q.life, 0);
            dummy.scale.setScalar(Math.max(0, q.s * Math.min(1, q.life * 2.5)));
            dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
        }
      };
    }

    function dispose(scene) {
      const seen = new Set();
      scene.traverse(o => {
        if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        for (const m of ms) {
          if (seen.has(m)) continue;
          seen.add(m);
          if (m.map) m.map.dispose();
          m.dispose();
        }
      });
    }

    function canvasTex(w, h, draw) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.redraw = (...a) => { draw(c.getContext('2d'), w, h, ...a); t.needsUpdate = true; };
      t.redraw();
      return t;
    }

    return { std, lin, sky, burst, dispose, canvasTex, G: geoKit(THREE) };
  }
  function makePreset(lin, p) {
    const o = {};
    for (const k in p) o[k] = typeof p[k] === 'string' ? lin(p[k]) : p[k];
    return o;
  }

  const SP_TIMES = [
    { top: '#2a78e4', hor: '#d8ecff', bot: '#9cc3de', fog: '#cfe3f4', sun: '#fff3df', sunI: 2.5, hemi: .95, hemiSky: '#d8eaff', el: .8, az: .6, glow: 1 },
    { top: '#3a6cd0', hor: '#ffe1bb', bot: '#c7a98f', fog: '#f1dcc4', sun: '#ffd29a', sunI: 2.2, hemi: .8, hemiSky: '#ffe2c4', el: .3, az: -.5, glow: 1.4 },
    { top: '#4a7ad6', hor: '#ffd1c0', bot: '#b9a3b5', fog: '#efd6cf', sun: '#ffc6a0', sunI: 1.9, hemi: .75, hemiSky: '#ffd8cc', el: .17, az: .35, glow: 1.6 }
  ];

  function skyModels(THREE, K, scene) {
    const { std, lin, canvasTex } = K;
    const { acc, loft, foil, tint } = K.G;
    const cR = lin('#e63946'), cC = lin('#f7f3ea'), cD = lin('#2b2d42'), cN = lin('#1d3557'), cY = lin('#ffc83d'), cW = lin('#ffffff');
    const plane = new THREE.Group();
    plane.rotation.order = 'YXZ';
    const dark = std('#2b2d42', { roughness: .5, metalness: .3 });
    const bodyM = std('#ffffff', { roughness: .32, metalness: .2, vertexColors: true });
    const chromeM = std('#dfe3e8', { roughness: .2, metalness: 1 });
    const glassM = std('#a8dcff', { roughness: .05, metalness: .5, transparent: true, opacity: .62 });
    const skinM = std('#f0b98f', { roughness: .7 }), leatherM = std('#5b3a22', { roughness: .6 }), scarfM = std('#ffffff', { roughness: .8, side: THREE.DoubleSide });
    const add = (geo, mat, x, y, z, rx, ry, rz, sh) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0);
      if (sh !== false) m.castShadow = true;
      plane.add(m);
      return m;
    };
    const fusG = new THREE.LatheGeometry([[0, 2.8], [.08, 2.74], [.16, 2.4], [.26, 1.9], [.37, 1.2], [.46, .5], [.53, -.3], [.58, -1.0], [.62, -1.8], [.645, -2.4], [.63, -2.8], [.56, -2.93]].map(p => new THREE.Vector2(p[0], -p[1])), 28);
    fusG.rotateX(-Math.PI / 2);
    tint(fusG, (c, x, y, z) => {
      const r = Math.hypot(x, y) || 1, vy = y / r;
      if (z < -2.66) c.copy(cD);
      else if (z > 2.1) c.copy(cR);
      else if (z > -2.4 && vy < .02 + Math.max(0, (z - 1.2)) * .12) c.copy(cC);
      else c.copy(cR);
      c.multiplyScalar(.82 + .18 * Math.max(0, Math.min(1, vy * .5 + .55)));
    });
    const wingSecs = (sg, T, span) => T.map(t => {
      const cut = t > .88 ? Math.sqrt(Math.max(0, 1 - Math.pow((t - .88) / .12, 2) * .92)) : 1;
      const base = 1.5 * (1 - .36 * t), chord = base * Math.max(.2, cut), zle = -1.45 + t * .22 + (base - chord) * .5;
      const s = foil(chord, .12 * (1 - .3 * t), 8, zle, 0, .02).map(([z, y]) => [sg * t * span, y - .14 + .26 * t, z]);
      return sg < 0 ? s.reverse() : s;
    });
    const WT = [0, .2, .45, .7, .84, .841, .88, .96, 1];
    const wingG = side => {
      const g = loft(wingSecs(side, WT, 3.95));
      tint(g, (c, x) => c.copy(Math.abs(x) > 3.32 ? cR : cC));
      return g;
    };
    const stabG = sg => {
      const g = loft([0, .3, .6, .85, .96, 1].map(t => {
        const ch = (.82 - .32 * t) * (t > .9 ? .5 : 1), s = foil(ch, .09, 6, 1.8 + t * .22, 0, 0).map(([z, y]) => [sg * t * 1.4, y + .12, z]);
        return sg < 0 ? s.reverse() : s;
      }));
      tint(g, (c, x, y, z) => c.copy(Math.abs(x) > 1.2 ? cR : cC));
      return g;
    };
    const finG = loft([0, .3, .6, .85, 1].map(h => {
      const ch = .95 - .45 * h * (h > .8 ? 1.2 : 1);
      return foil(Math.max(.25, ch), .1, 6, 1.9 + h * .38, 0, 0).map(([z, y]) => [y, .2 + h * .95, z]);
    }));
    tint(finG, (c, x, y) => c.copy(y > 1.0 ? cC : cR));
    const roundel = (x, s) => acc()
      .add(new THREE.CircleGeometry(.17, 20), x, .02, .9, 0, s * Math.PI / 2, 0, 1, 1, 1, cW)
      .add(new THREE.CircleGeometry(.12, 20), x + s * .003, .02, .9, 0, s * Math.PI / 2, 0, 1, 1, 1, cN)
      .add(new THREE.CircleGeometry(.06, 16), x + s * .006, .02, .9, 0, s * Math.PI / 2, 0, 1, 1, 1, cR);
    const bodyA = acc().add(fusG, 0, 0, 0).add(wingG(1), 0, 0, 0).add(wingG(-1), 0, 0, 0).add(stabG(1), 0, 0, 0).add(stabG(-1), 0, 0, 0).add(finG, 0, 0, 0);
    for (const s of [-1, 1]) {
      bodyA.add(new THREE.CircleGeometry(.17, 20), s * .434, .03, .98, 0, s * Math.PI / 2, 0, 1, 1, 1, cW);
      bodyA.add(new THREE.CircleGeometry(.12, 20), s * .437, .03, .98, 0, s * Math.PI / 2, 0, 1, 1, 1, cN);
      bodyA.add(new THREE.CircleGeometry(.06, 16), s * .44, .03, .98, 0, s * Math.PI / 2, 0, 1, 1, 1, cR);
      bodyA.add(new THREE.SphereGeometry(1, 10, 8), s * .93, -.74, -1.08, 0, 0, 0, .11, .3, .44, cR);
      bodyA.add(new THREE.CylinderGeometry(.06, .06, .16, 8), s * .93, -.9, -1.08, 0, 0, Math.PI / 2, 1, 1, 1, cC);
    }
    add(bodyA.build(), bodyM, 0, 0, 0);
    const darkA = acc();
    darkA.add(new THREE.CylinderGeometry(.5, .5, .06, 16), 0, 0, -2.93, Math.PI / 2, 0, 0);
    for (const s of [-1, 1]) {
      darkA.beam(s * .62, -.34, -1.0, s * .93, -.74, -1.08, .08, .06);
      darkA.beam(s * .45, -.3, -.7, s * .9, -.7, -1.0, .05, .05);
      darkA.add(new THREE.CylinderGeometry(.23, .23, .15, 14), s * .93, -.9, -1.08, 0, 0, Math.PI / 2);
      darkA.box(1.0, .014, .05, s * 2.5, .052, -.35);
      darkA.box(.7, .014, .05, s * .95, .14, 2.3);
    }
    darkA.beam(0, -.15, 2.45, 0, -.42, 2.62, .05, .05).add(new THREE.CylinderGeometry(.08, .08, .05, 8), 0, -.47, 2.62, 0, 0, Math.PI / 2);
    for (const z of [-.2, -.55, -.9]) {
      const sc = Math.sqrt(Math.max(0, 1 - Math.pow((z + .5) / .945, 2)));
      darkA.add(new THREE.TorusGeometry(1, .022, 4, 14, Math.PI), 0, .38, z, 0, 0, 0, .45 * sc, .405 * sc, 1);
    }
    darkA.box(.03, .03, 1.0, 0, .78, -.5);
    add(darkA.build(), dark, 0, 0, 0, 0, 0, 0, false);
    const chromeA = acc();
    for (const s of [-1, 1]) {
      chromeA.add(new THREE.CylinderGeometry(.045, .045, .55, 8), s * .5, -.2, -2.2, Math.PI / 2, .15 * s, 0);
      chromeA.add(new THREE.CylinderGeometry(.07, .07, .04, 10), s * .93, -.9, -1.08, 0, 0, Math.PI / 2);
    }
    chromeA.add(new THREE.CylinderGeometry(.012, .012, .5, 5), 0, .62, 1.2, 0, 0, 0);
    add(chromeA.build(), chromeM, 0, 0, 0, 0, 0, 0, false);
    const canopy = add(new THREE.SphereGeometry(.45, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassM, 0, .38, -.5, 0, 0, 0, false);
    canopy.scale.set(1, .9, 2.1);
    const pilot = acc();
    pilot.add(new THREE.SphereGeometry(.16, 12, 10), 0, .52, -.42, 0, 0, 0, 1, 1.05, 1, lin('#f0b98f'));
    pilot.add(new THREE.SphereGeometry(.175, 12, 10, 0, Math.PI * 2, 0, Math.PI * .58), 0, .54, -.4, 0, 0, 0, 1, 1, 1.05, lin('#5b3a22'));
    pilot.box(.31, .075, .09, 0, .55, -.54, lin('#2b2d42')); pilot.add(new THREE.CylinderGeometry(.045, .045, .03, 8), -.07, .55, -.585, Math.PI / 2, 0, 0, 1, 1, 1, lin('#9fd8ff')); pilot.add(new THREE.CylinderGeometry(.045, .045, .03, 8), .07, .55, -.585, Math.PI / 2, 0, 0, 1, 1, 1, lin('#9fd8ff'));
    pilot.box(.34, .22, .22, 0, .3, -.38, lin('#2b2d42'));
    add(pilot.build(), std('#ffffff', { roughness: .65, vertexColors: true }), 0, 0, 0, 0, 0, 0, false);
    const scarf = add(new THREE.PlaneGeometry(.12, .62), scarfM, 0, .46, -.12, Math.PI / 2, 0, 0, false);
    scarf.geometry.translate(0, .31, 0);
    scarf.position.z = -.3;
    const prop = new THREE.Group();
    prop.position.set(0, 0, -2.98);
    const propA = acc();
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-.1, 0); bladeShape.lineTo(.1, 0); bladeShape.lineTo(.07, 1.45); bladeShape.lineTo(-.07, 1.45); bladeShape.closePath();
    const bladeG = new THREE.ExtrudeGeometry(bladeShape, { depth: .04, bevelEnabled: false });
    bladeG.translate(0, 0, -.02);
    propA.add(bladeG, 0, 0, 0, 0, .35, 0, 1, 1, 1, cN).add(bladeG, 0, 0, 0, 0, .35, Math.PI, 1, 1, 1, cN);
    propA.box(.15, .3, .042, 0, 1.3, 0, cY, 0, .35, 0).box(.15, .3, .042, 0, -1.3, 0, cY, 0, .35, Math.PI);
    const spin = new THREE.LatheGeometry([[0, .45], [.1, .4], [.2, .26], [.27, .08], [.28, 0]].map(p => new THREE.Vector2(p[0], p[1])), 16);
    spin.rotateX(-Math.PI / 2);
    propA.add(spin, 0, 0, -.02, 0, 0, 0, 1, 1, 1, cR);
    const propMesh = new THREE.Mesh(propA.build(), std('#ffffff', { roughness: .4, metalness: .3, vertexColors: true, side: THREE.DoubleSide }));
    propMesh.castShadow = true;
    prop.add(propMesh);
    plane.add(prop);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(1.45, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .14, depthWrite: false, side: THREE.DoubleSide }));
    blur.position.set(0, 0, -3.0);
    plane.add(blur);
    const navL = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3b3b })), navR = new THREE.Mesh(navL.geometry, new THREE.MeshBasicMaterial({ color: 0x3bff6b }));
    navL.position.set(-3.95, .12, -1.0); navR.position.set(3.95, .12, -1.0);
    plane.add(navL, navR);
    scene.add(plane);

    const ringGeo = new THREE.TorusGeometry(6, .5, 12, 48);
    const ringMat = std('#ffc83d', { emissive: '#ffae00', emissiveIntensity: .35, metalness: .55, roughness: .3 });
    const ringHot = std('#ffe56b', { emissive: '#ffd23d', emissiveIntensity: 1.1, metalness: .4, roughness: .25 });
    const stripeA = acc();
    for (let i = 0; i < 8; i++) stripeA.add(new THREE.TorusGeometry(6, .56, 8, 6, Math.PI / 9), 0, 0, 0, 0, 0, i * Math.PI / 4 + .1);
    const stripeG = stripeA.build();
    const stripeM = std('#e63946', { roughness: .4, metalness: .3, emissive: '#7a0d18', emissiveIntensity: .35 });
    const haloG = new THREE.TorusGeometry(6, .9, 6, 40), haloM = new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const ringPool = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(ringGeo, ringMat);
      m.castShadow = true; m.visible = false;
      m.add(new THREE.Mesh(stripeG, stripeM), new THREE.Mesh(haloG, haloM));
      scene.add(m); ringPool.push({ m, on: false, x: 0, y: 0, z: 0, done: 0, t: 0 });
    }
    const balloons = [];
    const envL = [[1.35, -6.2], [2.1, -5.8], [3.2, -5.0], [4.2, -3.6], [4.8, -1.8], [4.93, -1.2], [5, 0], [4.8, 1.8], [4.2, 3.6], [3.2, 4.9], [2.0, 5.7], [.9, 6.1], [0, 6.25]].map(p => new THREE.Vector2(p[0], p[1]));
    const envG0 = new THREE.LatheGeometry(envL, 36);
    const skirtG = new THREE.CylinderGeometry(1.5, .9, 1.6, 14, 1, true);
    const wickerT = canvasTex(64, 64, (g) => {
      g.fillStyle = '#a8763f'; g.fillRect(0, 0, 64, 64);
      for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
        g.fillStyle = (x + y) % 16 ? '#8a5c2e' : '#c18f55'; g.fillRect(x + 1, y + 1, 7, 7);
      }
    });
    wickerT.wrapS = wickerT.wrapT = THREE.RepeatWrapping; wickerT.repeat.set(3, 2);
    const wicker = std('#ffffff', { roughness: .9, map: wickerT });
    const trimA = acc();
    trimA.box(1.8, .14, 1.8, 0, -8.82, 0, lin('#6b4423')).box(1.7, .1, 1.7, 0, -10.0, 0, lin('#6b4423'));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      trimA.box(.1, 1.2, .1, sx * .82, -9.4, sz * .82, lin('#6b4423'));
      trimA.beam(sx * .8, -8.8, sz * .8, sx * .6, -6.9, sz * .6, .05, .05, lin('#3b2a1c'));
      trimA.add(new THREE.SphereGeometry(.13, 6, 5), sx * .98, -9.9, sz * .3, 0, 0, 0, 1, 1.3, .8, lin('#d9c9a8'));
    }
    trimA.add(new THREE.CylinderGeometry(.22, .22, .5, 8), 0, -7.1, 0, 0, 0, 0, 1, 1, 1, lin('#454952'));
    trimA.box(.06, 1.8, .06, .45, -7.6, 0, lin('#454952')).box(.06, 1.8, .06, -.45, -7.6, 0, lin('#454952'));
    const trimG = trimA.build();
    const trimM = std('#ffffff', { roughness: .8, vertexColors: true });
    const flameG = new THREE.ConeGeometry(.3, 1.3, 8).translate(0, .65, 0).rotateX(Math.PI);
    const flameM = new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .9, depthWrite: false, fog: false });
    const BCOL = [['#ff595e', '#ffca3a'], ['#1982c4', '#f1faee'], ['#8ac926', '#ffffff'], ['#6a4c93', '#ffca3a'], ['#ff924c', '#ffffff'], ['#e63946', '#1d3557']];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group(), geo = envG0.toNonIndexed(), gp = geo.attributes.position, gc = new Float32Array(gp.count * 3), cc = new THREE.Color();
      const [a, b] = BCOL[i].map(lin), band = new THREE.Color(i % 2 ? '#2b2d42' : '#ffffff').convertSRGBToLinear();
      for (let t = 0; t < gp.count; t += 3) {
        const mx = (gp.getX(t) + gp.getX(t + 1) + gp.getX(t + 2)) / 3, my = (gp.getY(t) + gp.getY(t + 1) + gp.getY(t + 2)) / 3, mz = (gp.getZ(t) + gp.getZ(t + 1) + gp.getZ(t + 2)) / 3;
        cc.copy(Math.floor((Math.atan2(mz, mx) + Math.PI) / (Math.PI * 2) * 12) % 2 ? a : b);
        if (my > -1.75 && my < -1.25) cc.copy(band);
        if (my < -5.7) cc.copy(a);
        cc.multiplyScalar(.78 + .22 * Math.max(0, Math.min(1, (my + 6) / 8)));
        for (let k = 0; k < 3; k++) { gc[(t + k) * 3] = cc.r; gc[(t + k) * 3 + 1] = cc.g; gc[(t + k) * 3 + 2] = cc.b; }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(gc, 3));
      const env = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }));
      env.scale.set(1, 1, 1); env.castShadow = true;
      const skirt = new THREE.Mesh(skirtG, std(BCOL[i][0], { roughness: .6, side: THREE.DoubleSide }));
      skirt.position.y = -6.1;
      const basket = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), wicker);
      basket.position.y = -9.4; basket.castShadow = true;
      const trim = new THREE.Mesh(trimG, trimM);
      const flame = new THREE.Mesh(flameG, flameM);
      flame.position.y = -6.9;
      g.add(env, skirt, basket, trim, flame);
      g.visible = false;
      scene.add(g);
      balloons.push({ g, flame, on: false, x: 0, y: 0, z: 0, ph: rnd(0, 6) });
    }
    envG0.dispose();
    const cloudGeo = new THREE.IcosahedronGeometry(1, 1);
    const cloudMat = std('#ffffff', { roughness: 1, flatShading: true, emissive: '#dfe7f2', emissiveIntensity: .22, envMapIntensity: .5, vertexColors: true });
    const clouds = [];
    const cTop = lin('#ffffff'), cBot = lin('#cfdbec');
    for (let i = 0; i < 18; i++) {
      const A = acc();
      const n = 4 + (i % 3);
      for (let k = 0; k < n; k++) {
        const r = rnd(5, 10) * (k === 0 ? 1.4 : 1);
        A.add(cloudGeo, (k - n / 2) * rnd(5, 8), rnd(-1, 3) * (k === 0 ? 0 : 1), rnd(-5, 5), 0, 0, 0, r * 1.3, r * .8, r);
      }
      const geo = A.build();
      tint(geo, (c, x, y) => c.copy(cBot).lerp(cTop, Math.max(0, Math.min(1, (y + 6) / 11))));
      const c = new THREE.Mesh(geo, cloudMat);
      scene.add(c); clouds.push(c);
    }
    return { plane, prop, blur, scarf, ringPool, ringMat, ringHot, balloons, clouds };
  }

  function skyPilot(api, root, v, K) {
    const { THREE, renderer, canvas } = v;
    const { std, lin } = K;
    const U = ui(root, canvas);
    const keys = api.keys, held = new Set();
    const CH = 160, SEG = 32, CEIL = 165;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, v.w / v.h, .5, 1200);
    scene.fog = new THREE.Fog(0xffffff, 140, 560);
    const sky = K.sky(900); scene.add(sky.mesh);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
    hemi.groundColor = lin('#5d6b4a');
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(COARSE ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 420 });
    sun.shadow.bias = -.0005; sun.shadow.normalBias = .05;
    scene.add(sun, sun.target);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(new THREE.Mesh(sky.mesh.geometry, sky.mesh.material));
    let envRT = null;


    let ox = 0, oz = 0, lastCx = null, lastCz = null;
    const height = (x, z) => {
      const X = x + ox, Z = z + oz;
      let h = (fbm(X * .0032, Z * .0032, 4) - .47) * 250;
      if (h > 0) h += Math.pow(fbm(X * .009 + 31.7, Z * .009 - 12.3, 3), 3) * 150 * Math.min(1, h / 25);
      return h;
    };
    const cSea = lin('#cdb98a'), cSand = lin('#ead7a2'), cG1 = lin('#8cc85c'), cG2 = lin('#4b9a3d'), cG3 = lin('#b5c25a'), cF = lin('#3a7634'), cR = lin('#8a8077'), cR2 = lin('#a59d95'), cSnow = lin('#f6f8fb'), cShal = lin('#e9dcae'), tc = new THREE.Color();
    function colorAt(h, j, n) {
      if (h < -1.5) tc.copy(cSea).multiplyScalar(.9 + Math.max(-1, h / 40) * .25);
      else if (h < 2.4) tc.copy(h < .6 ? cShal : cSand);
      else if (h < 30) tc.copy(cG1).lerp(cG2, h / 30).lerp(cG3, clamp(n * 1.5 - .5, 0, .55));
      else if (h < 55) tc.copy(cF).lerp(cR, (h - 30) / 25 * (.7 + n * .6));
      else if (h < 84 + n * 12) tc.copy(cR).lerp(cR2, clamp((h - 55) / 33, 0, 1)).multiplyScalar(.93 + .07 * Math.sin(h * .8 + n * 7));
      else tc.copy(cSnow);
      return tc.multiplyScalar(.9 + j * .18);
    }
    const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95, envMapIntensity: .2 });
    const baseGeo = new THREE.PlaneGeometry(CH, CH, SEG, SEG);
    baseGeo.rotateX(-Math.PI / 2);
    const treeG = K.G.acc()
      .add(new THREE.CylinderGeometry(.35, .5, 2, 5), 0, 1, 0, 0, 0, 0, 1, 1, 1, lin('#6b4a2e'))
      .add(new THREE.ConeGeometry(2.4, 4.5, 6), 0, 3.8, 0, 0, 0, 0, 1, 1, 1, lin('#2f7a3a'))
      .add(new THREE.ConeGeometry(1.8, 3.6, 6), 0, 5.8, 0, 0, .5, 0, 1, 1, 1, lin('#3d9147'))
      .add(new THREE.ConeGeometry(1.1, 2.8, 6), 0, 7.6, 0, 0, 1, 0, 1, 1, 1, lin('#55ab58')).build();
    const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9, envMapIntensity: .3 });
    const treeD = new THREE.Object3D(), treeC = new THREE.Color();
    const chunks = [];
    for (let i = 0; i < 25; i++) {
      const geo = baseGeo.clone();
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
      const m = new THREE.Mesh(geo, terrainMat);
      m.receiveShadow = true; m.userData.key = '';
      const tr = new THREE.InstancedMesh(treeG, treeMat, 90);
      tr.setColorAt(0, treeC.setScalar(1)); tr.frustumCulled = false; tr.count = 0; m.add(tr); m.userData.trees = tr;
      scene.add(m); chunks.push(m);
    }
    baseGeo.dispose();
    function buildChunk(m, cx, cz) {
      m.userData.key = cx + ',' + cz;
      m.position.set(cx * CH, 0, cz * CH);
      const pos = m.geometry.attributes.position, col = m.geometry.attributes.color;
      for (let i = 0; i < pos.count; i++) {
        const wx = pos.getX(i) + cx * CH, wz = pos.getZ(i) + cz * CH, h = height(wx, wz);
        pos.setY(i, h);
        const c = colorAt(h, hash2(Math.round(wx * 3.1), Math.round(wz * 2.7)), vnoise(wx * .05 + 3.3, wz * .05 - 1.1));
        col.setXYZ(i, c.r, c.g, c.b);
      }
      pos.needsUpdate = true; col.needsUpdate = true;
      m.geometry.computeBoundingSphere();
      const tr = m.userData.trees;
      let k = 0;
      for (let i = 0; i < 110 && k < 90; i++) {
        const lx = (hash2(cx * 977 + i * 13, cz * 571 + 7) - .5) * CH, lz = (hash2(cx * 313 + 5, cz * 419 + i * 17) - .5) * CH, wx = lx + cx * CH, wz = lz + cz * CH, h = height(wx, wz);
        if (h < 3.4 || h > 50 || fbm(wx * .011 + 40, wz * .011 + 9, 2) < .5) continue;
        treeD.position.set(lx, h - .4, lz); treeD.rotation.set(0, i, 0); treeD.scale.setScalar(1 + hash2(i * 31 + cx, cz + i) * 1.1);
        treeD.updateMatrix(); tr.setMatrixAt(k, treeD.matrix);
        tr.setColorAt(k++, treeC.setScalar(.8 + hash2(i + 5, cx * 3 + cz) * .35));
      }
      tr.count = k; tr.instanceMatrix.needsUpdate = true;
      if (tr.instanceColor) tr.instanceColor.needsUpdate = true;
    }
    function updateChunks(px, pz, force) {
      const pcx = Math.round(px / CH), pcz = Math.round(pz / CH);
      if (!force && pcx === lastCx && pcz === lastCz) return;
      lastCx = pcx; lastCz = pcz;
      const need = new Set(), free = [];
      for (let dx = -2; dx <= 2; dx++) for (let dz = -3; dz <= 1; dz++) need.add((pcx + dx) + ',' + (pcz + dz));
      for (const m of chunks) { if (!force && need.has(m.userData.key)) need.delete(m.userData.key); else free.push(m); }
      for (const key of need) { const [a, b] = key.split(',').map(Number); buildChunk(free.pop(), a, b); }
    }
    const waterT = K.canvasTex(256, 256, g => {
      g.fillStyle = '#e6f2fb'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 320; i++) {
        const x = Math.random() * 256, y = Math.random() * 256, l = rnd(6, 26), hi = Math.random() < .45;
        g.strokeStyle = hi ? 'rgba(255,255,255,.7)' : 'rgba(90,150,200,.32)'; g.lineWidth = hi ? 1.6 : 2.4;
        for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + l / 2, y + dy - 2, x + dx + l, y + dy); g.stroke(); }
      }
    });
    waterT.wrapS = waterT.wrapT = THREE.RepeatWrapping; waterT.repeat.set(40, 40); waterT.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), std('#2690c4', { map: waterT, roughness: .16, metalness: .1, transparent: true, opacity: .88, envMapIntensity: .4 }));
    water.rotation.x = -Math.PI / 2; water.receiveShadow = true;
    scene.add(water);


    const { plane, prop, blur, scarf, ringPool, ringMat, ringHot, balloons, clouds } = skyModels(THREE, K, scene);
    const burst = K.burst(scene, 90, .45);
    const ringBoost = std('#59c8ff', { emissive: '#1f8fff', emissiveIntensity: 1.0, metalness: .4, roughness: .25 });
    const ringMove = std('#c77dff', { emissive: '#9d4edd', emissiveIntensity: .9, metalness: .4, roughness: .25 });
    const coinG = new THREE.CylinderGeometry(1.15, 1.15, .26, 20); coinG.rotateX(Math.PI / 2);
    const coinM = std('#ffd23d', { emissive: '#c98a00', emissiveIntensity: .55, metalness: .8, roughness: .25 });
    const coinStar = K.G.acc();
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; coinStar.box(.18, .62, .06, Math.sin(a) * .3, Math.cos(a) * .3, .14, null, 0, 0, -a); coinStar.box(.18, .62, .06, Math.sin(a) * .3, Math.cos(a) * .3, -.14, null, 0, 0, -a); }
    const coinStarG = coinStar.build(), coinStarM = std('#fff3b0', { emissive: '#ffcc33', emissiveIntensity: .4, metalness: .6, roughness: .3 });
    const coins = [];
    const coinI = new THREE.InstancedMesh(coinG, coinM, 40), starI = new THREE.InstancedMesh(coinStarG, coinStarM, 40);
    coinI.frustumCulled = starI.frustumCulled = false; coinI.count = starI.count = 0;
    scene.add(coinI, starI);
    for (let i = 0; i < 40; i++) { const m = new THREE.Object3D(); m.visible = false; scene.add(m); coins.push({ m, on: false, x: 0, y: 0, z: 0 }); }
    scene.onBeforeRender = () => {
      let k = 0;
      for (const C of coins) if (C.m.visible) { coinI.setMatrixAt(k, C.m.matrixWorld); starI.setMatrixAt(k, C.m.matrixWorld); k++; }
      coinI.count = starI.count = k;
      coinI.instanceMatrix.needsUpdate = starI.instanceMatrix.needsUpdate = true;
    };
    const canG = K.G.acc().box(1.6, 2.1, .8, 0, 0, 0).box(.5, .35, .25, .45, 1.2, 0, lin('#2b2d42')).box(.9, .16, .2, -.25, 1.15, 0, lin('#2b2d42')).box(1.3, .1, .84, 0, .4, 0, lin('#ffd23d')).build();
    const canM = std('#ffffff', { vertexColors: true, roughness: .4, metalness: .3, emissive: '#5a0a10', emissiveIntensity: .4 });
    const cans = [];
    const canHalo = new THREE.MeshBasicMaterial({ color: 0xff7a6b, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(canG, canM); const hl = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 10), canHalo); m.add(hl); m.visible = false; scene.add(m); cans.push({ m, on: false, x: 0, y: 0, z: 0 }); }
    const UPS = [
      { k: 'eng', name: 'Engine', desc: l => `+${l * 7}% cruise and boost speed`, cost: [60, 150, 300, 550, 900] },
      { k: 'tank', name: 'Fuel tank', desc: l => `+${l * 25}% flight time per tank`, cost: [60, 150, 300, 550, 900] },
      { k: 'hand', name: 'Handling', desc: l => `+${l * 15}% turn and climb response`, cost: [50, 130, 260, 480, 800] },
      { k: 'arm', name: 'Armour', desc: l => l ? `Survive ${l} crash${l > 1 ? 'es' : ''} per flight` : 'Survive crashes per flight', cost: [150, 400, 900] }
    ];
    const SV = Object.assign({ coins: 0, eng: 0, tank: 0, hand: 0, arm: 0 }, api.load() || {});
    const persist = () => api.save(SV);
    const lvl = k => SV[k] || 0;


    const left = U.row('left:max(10px,1.6cqw);top:max(10px,1.6cqw)');
    const hFuel = U.chip(left, 'Fuel'), hAlt = U.chip(left, 'Altitude');
    hFuel.innerHTML = '<i class="bar"><i></i></i>';
    const fuelBar = hFuel.firstChild.firstChild;
    const right = U.row('right:max(10px,1.6cqw);top:max(10px,1.6cqw);flex-direction:row-reverse');
    const hScore = U.chip(right, 'Score'), hRings = U.chip(right, 'Rings'), hCoins = U.chip(right, 'Coins'), hMult = U.chip(right, 'Chain');
    const hArm = U.chip(left, 'Armour');
    hMult.parentNode.style.background = 'rgba(108,92,231,.8)';
    const arrow = document.createElement('div');
    arrow.className = 'arrow';
    arrow.innerHTML = ARROW('M9 5l7 7-7 7');
    U.hud.append(arrow);
    U.pad('r', [['BO', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>', 'Boost']], held);

    const aim = { on: false, x: 0, y: 0, touch: false };
    const setAim = e => { const p = v.toLocal(e); aim.x = p.nx; aim.y = p.ny; aim.on = true; aim.touch = e.pointerType !== 'mouse'; };
    canvas.addEventListener('pointerdown', e => { setAim(e); if (aim.touch) try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
    canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons || aim.touch) setAim(e); });
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') aim.on = false; });
    const lift = e => { if (e.pointerType !== 'mouse') aim.on = false; };
    api.on(window, 'pointerup', lift);
    api.on(window, 'pointercancel', lift);

    const pos = new THREE.Vector3(), fw = new THREE.Vector3(), camT = new THREE.Vector3(), look = new THREE.Vector3(), lookT = new THREE.Vector3(), sd = new THREE.Vector3(), tmp = new THREE.Vector3();
    let S = null, mode = 'ready', last = null, clock = 0, ts = 1, preset = SP_TIMES[0];
    const rings = [];
    const score = () => S.pts + Math.floor(S.dist);
    const diff = () => 1 - Math.exp(-S.dist / 4500);

    function applySky() {
      const p = makePreset(lin, preset), u = sky.u;
      u.top.value.copy(p.top); u.hor.value.copy(p.hor); u.bot.value.copy(p.bot); u.sunCol.value.copy(p.sun); u.sunAmt.value = p.glow;
      sd.set(Math.sin(p.az) * Math.cos(p.el), Math.sin(p.el), -Math.cos(p.az) * Math.cos(p.el));
      u.sunDir.value.copy(sd);
      scene.fog.color.copy(p.fog);
      sun.color.copy(p.sun); sun.intensity = p.sunI;
      hemi.color.copy(p.hemiSky); hemi.intensity = p.hemi;
      const rt = pmrem.fromScene(envScene, 0, .1, 1000);
      if (envRT) envRT.dispose();
      envRT = rt; scene.environment = rt.texture;
    }

    function placeBalloon(a, b, inPath) {
      const B = balloons.find(o => !o.on);
      if (!B) return;
      const t = rnd(.35, .65), side = Math.random() < .5 ? -1 : 1;
      B.x = lerp(a.x, b.x, t) + (inPath ? rnd(-2, 2) : side * rnd(11, 18));
      B.z = lerp(a.z, b.z, t);
      B.y = Math.max(lerp(a.y, b.y, t) + rnd(-3, 5), height(B.x, B.z) + 16);
      B.on = true; B.g.visible = true;
    }

    function addRing() {
      const R = ringPool.find(r => !r.on);
      if (!R) return false;
      const k = diff(), z = last.z - rnd(95, 130), x = last.x + rnd(-1, 1) * (14 + 22 * k);
      let hm = -99;
      for (let i = 1; i <= 5; i++) {
        const t = i / 5, px = lerp(last.x, x, t), pz = lerp(last.z, z, t);
        hm = Math.max(hm, height(px, pz), height(px + 7, pz), height(px - 7, pz));
      }
      const y = clamp(Math.max(clamp(last.y + rnd(-15, 15), 26, 95), hm + 17), 26, CEIL - 20);
      const n = S ? S.made = (S.made || 0) + 1 : 0, r = Math.random();
      const kind = n > 3 && r < .14 ? 'boost' : n > 5 && r < .14 + .18 + k * .2 ? 'move' : 'gold';
      Object.assign(R, { on: true, x, y, z, x0: x, done: 0, t: 0, kind, amp: kind === 'move' ? rnd(5, 8) : 0, ph: rnd(0, 6), mat: kind === 'boost' ? ringBoost : kind === 'move' ? ringMove : ringMat });
      R.m.position.set(x, y, z); R.m.scale.setScalar(1); R.m.visible = true; R.m.material = R.mat;
      rings.push(R);
      if (rings.length > 1 && Math.random() < .55) {
        const nC = 5 + Math.floor(Math.random() * 3), arc = Math.random() < .5 ? rnd(-6, 6) : 0;
        for (let i = 0; i < nC; i++) {
          const C = coins.find(c => !c.on);
          if (!C) break;
          const t = .22 + i / (nC - 1) * .56;
          C.x = lerp(last.x, x, t) + Math.sin(t * Math.PI) * arc; C.y = lerp(last.y, y, t) + Math.sin(t * Math.PI) * Math.abs(arc) * .6; C.z = lerp(last.z, z, t);
          C.y = Math.max(C.y, height(C.x, C.z) + 8);
          C.on = true; C.m.visible = true; C.m.position.set(C.x, C.y, C.z);
        }
      } else if (rings.length > 2 && Math.random() < .2) {
        const C = cans.find(c => !c.on);
        if (C) {
          const t = rnd(.4, .6), sd2 = Math.random() < .5 ? -1 : 1;
          C.x = lerp(last.x, x, t) + sd2 * rnd(6, 11); C.z = lerp(last.z, z, t); C.y = Math.max(lerp(last.y, y, t) + rnd(-4, 4), height(C.x, C.z) + 10);
          C.on = true; C.m.visible = true; C.m.position.set(C.x, C.y, C.z);
        }
      }
      if (rings.length > 2 && Math.random() < .22 + .4 * k) placeBalloon(last, R, k > .35 && Math.random() < .3);
      last = { x, y, z };
      return true;
    }

    function placeCloud(c, ahead) {
      const low = Math.random() < .22;
      c.position.set(pos.x + rnd(-480, 480), low ? rnd(55, 80) : rnd(100, 150), pos.z - (ahead ? rnd(350, 750) : rnd(-150, 700)));
      c.rotation.y = rnd(0, 6);
      c.scale.setScalar(rnd(.8, 1.6));
    }

    function reset(play) {
      for (let tries = 0; tries < 40; tries++) {
        ox = rnd(-9e4, 9e4); oz = rnd(-9e4, 9e4);
        let ok = true;
        for (let z = 0; z > -420 && ok; z -= 20) for (const x of [-24, 0, 24]) if (height(x, z) > 30) { ok = false; break; }
        if (ok) break;
      }
      preset = play ? pick(SP_TIMES) : SP_TIMES[0];
      applySky();
      S = { made: 0, coins: 0, arm: lvl('arm'), inv: 0, boostT: 0, yaw: 0, pitch: 0, roll: 0, sx: 0, sy: 0, speed: 30, fuel: 100, dist: 0, pts: 0, rings: 0, chain: 0, mult: 1, tick: 0, crashT: 0, why: '', spin: 0, low: false, shown: '' };
      pos.set(0, 55, 0);
      for (const R of ringPool) { R.on = false; R.m.visible = false; }
      rings.length = 0;
      for (const B of balloons) { B.on = false; B.g.visible = false; }
      for (const C of coins.concat(cans)) { C.on = false; C.m.visible = false; }
      last = { x: 0, y: 55, z: -20 };
      while (rings.length < 7) addRing();
      plane.visible = true;
      plane.position.copy(pos);
      plane.rotation.set(0, 0, 0);
      updateChunks(pos.x, pos.z, true);
      for (const c of clouds) placeCloud(c, false);
      camera.position.set(0, 60, 14);
      look.set(0, 55, -12);
      camera.fov = 62; camera.updateProjectionMatrix();
    }

    function start() {
      reset(true);
      mode = 'run'; ts = 1;
      api.score(0);
    }

    function crash(why, B) {
      if (mode !== 'run') return;
      if (S.inv > 0) return;
      if (S.arm > 0) {
        S.arm--; S.inv = 1.8;
        if (B) { B.on = false; B.g.visible = false; }
        else { pos.y = Math.max(height(pos.x, pos.z), 0) + 6; S.pitch = .45; }
        burst.fire(pos, 30, 12, ['#cfd4da', '#ffd166', '#8d99ae', '#ffffff'], .6);
        U.pop('Armour saved you! ' + S.arm + ' left', 'bad');
        api.sfx('hit');
        return;
      }
      mode = 'crash'; S.crashT = 0; S.why = S.fuel <= 0 ? 'Out of fuel' : why; ts = .3;
      burst.fire(pos, 60, 16, why === 'Splashdown' ? ['#ffffff', '#cfefff', '#7fc8f8', '#e63946'] : ['#ff9f1c', '#ffd166', '#e63946', '#2b2d42', '#f7f3ea'], .8);
      plane.visible = false;
      api.sfx('hit');
      api.score(score());
    }

    function finish() {
      mode = 'over';
      const t = score(), nb = api.submit(t);
      api.score(t);
      SV.coins += S.coins; persist();
      api.overlay({
        kicker: nb ? 'New best!' : S.why,
        title: 'Game over',
        text: S.fuel <= 0 ? 'Out of fuel. Fly through more rings to keep the tank topped up.' : 'Rings refuel the plane, and chaining them raises your multiplier.',
        stats: [['Score', t.toLocaleString()], ['Rings', S.rings], ['Coins', '+' + S.coins], ['Best', api.best != null ? api.best.toLocaleString() : '—']],
        button: 'Play again', onAction: start, secondary: 'Hangar', onSecondary: hangar
      });
    }

    function hangar() {
      const pips = (l, m) => Array.from({ length: m }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
      const rows = UPS.map(u => {
        const l = lvl(u.k), max = u.cost.length, c = u.cost[l];
        const btn = l >= max ? '<span class="sp-max">MAX</span>' : `<button type="button" class="sp-buy" data-up="${u.k}" ${SV.coins < c ? 'disabled' : ''}>${c} <b>●</b></button>`;
        return `<div class="sp-row"><div class="sp-n"><b>${u.name}</b><small>${u.desc(Math.max(1, l + (l < max ? 1 : 0)))}${l < max ? ' (next)' : ''}</small><span class="sp-pips">${pips(l, max)}</span></div>${btn}</div>`;
      }).join('');
      api.overlay({
        kicker: 'Upgrades', title: 'Hangar',
        text: `<span class="sp-hg"><span class="sp-bank">● ${SV.coins.toLocaleString()} coins</span>Collect coins in flight and spend them here. Upgrades are saved.${rows}</span>`,
        button: 'Fly', onAction: start, secondary: 'Back', onSecondary: menu
      });
    }
    api.on(window, 'click', e => {
      const b = e.target.closest && e.target.closest('.sp-buy');
      if (!b || b.disabled) return;
      const u = UPS.find(x => x.k === b.dataset.up), l = lvl(u.k), c = u.cost[l];
      if (c == null || SV.coins < c) return;
      SV.coins -= c; SV[u.k] = l + 1; persist();
      api.sfx('good');
      hangar();
    });
    function menu() {
      api.overlay({
        kicker: '3D', title: 'Sky Pilot',
        text: 'Fly through rings for points and fuel, and chain them to raise your multiplier. Blue rings give a free speed boost, purple rings drift sideways, red cans refuel you, and coins buy upgrades in the hangar. Steer clear of mountains, the sea and hot-air balloons.',
        stats: [['Coins', SV.coins.toLocaleString()], ['Engine', 'Lv ' + lvl('eng')], ['Tank', 'Lv ' + lvl('tank')], ['Armour', 'Lv ' + lvl('arm')]],
        button: 'Play', onAction: start, secondary: 'Hangar', onSecondary: hangar
      });
    }

    function ringCheck(z0) {
      for (const R of rings) {
        if (R.done || R.z > z0 || R.z < pos.z) continue;
        const t = (z0 - R.z) / Math.max(1e-4, z0 - pos.z);
        const cx = lerp(tmp.x, pos.x, t), cy = lerp(tmp.y, pos.y, t);
        if (Math.hypot(cx - R.x, cy - R.y) < 5.6) {
          R.done = 1;
          S.rings++; S.chain++;
          S.mult = Math.min(5, 1 + Math.floor(S.chain / 3));
          const add = (R.kind === 'move' ? 200 : R.kind === 'boost' ? 150 : 100) * S.mult;
          S.pts += add; S.coins += R.kind === 'gold' ? 1 : 3;
          S.fuel = Math.min(100, S.fuel + 13);
          if (R.kind === 'boost') S.boostT = 2.6;
          U.pop((R.kind === 'boost' ? 'Boost! ' : '') + '+' + add + (S.mult > 1 ? '  x' + S.mult : ''));
          burst.fire(lookT.set(R.x, R.y, R.z), 26, 9, ['#ffd23d', '#fff3b0', '#ffae00'], 0);
          api.sfx(S.mult > 1 ? 'good' : 'pop');
        } else {
          R.done = 2;
          if (S.chain >= 3) U.pop('Chain lost', 'bad');
          S.chain = 0; S.mult = 1;
          api.sfx('tick');
        }
      }
    }

    function fly(dt) {
      const k = diff();
      const kx = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
      const ky = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
      let ix = kx, iy = ky;
      if (!kx && !ky && aim.on) {
        const dz = (a, d) => Math.abs(a) < d ? 0 : a - Math.sign(a) * d;
        ix = clamp(dz(aim.x, .05) * 1.7, -1, 1);
        iy = clamp(dz(aim.y + .12, .05) * 1.9, -1, 1);
      }
      const engine = S.fuel > 0;
      S.boostT = Math.max(0, S.boostT - dt); S.inv = Math.max(0, S.inv - dt);
      const free = S.boostT > 0;
      const boost = engine && (free || (S.fuel > 3 && (keys.has('Space') || held.has('BO'))));
      if (!engine) { ix *= .5; iy = Math.min(iy, -.6); }
      if (pos.y > CEIL - 15) iy = Math.min(iy, -(pos.y - CEIL + 15) / 15);
      const hk = 1 + lvl('hand') * .15, ek = 1 + lvl('eng') * .07;
      S.sx = damp(S.sx, ix, 5 * hk, dt); S.sy = damp(S.sy, iy, 5 * hk, dt);
      S.yaw = clamp(S.yaw - S.sx * 1.0 * hk * dt, -1.1, 1.1);
      S.pitch = damp(S.pitch, S.sy * .5, 3.2 * hk, dt);
      S.roll = damp(S.roll, -S.sx * .85, 4 * hk, dt);
      S.speed = damp(S.speed, (boost ? 48 * ek + (free ? 6 : 0) : engine ? (30 + k * 6) * ek : 20) - S.pitch * 9, boost ? 2.2 : 1.1, dt);
      S.fuel = Math.max(0, S.fuel - (3 + 2.4 * k + (boost && !free ? 10 : 0)) * dt / (1 + lvl('tank') * .25));
      S.boost = boost;
      for (const C of coins) {
        if (!C.on) continue;
        if (Math.abs(C.z - pos.z) < 3.4 && Math.hypot(C.x - pos.x, C.y - pos.y) < 3.6) { C.on = false; C.m.visible = false; S.coins++; S.pts += 10; api.sfx('tick'); burst.fire(lookT.set(C.x, C.y, C.z), 6, 5, ['#ffd23d', '#fff3b0'], 0); }
      }
      for (const C of cans) {
        if (!C.on) continue;
        if (Math.abs(C.z - pos.z) < 3.6 && Math.hypot(C.x - pos.x, C.y - pos.y) < 4) { C.on = false; C.m.visible = false; S.fuel = Math.min(100, S.fuel + 30); U.pop('Fuel +30%', 'sm'); api.sfx('good'); }
      }
      tmp.copy(pos);
      fw.set(-Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch));
      pos.addScaledVector(fw, S.speed * dt);
      S.dist = Math.max(S.dist, -pos.z);
      ringCheck(tmp.z);
      const h = height(pos.x, pos.z);
      if (pos.y - .9 < Math.max(h, 0)) crash(h < 0 ? 'Splashdown' : 'Crashed');
      for (const B of balloons) {
        if (!B.on) continue;
        const dx = pos.x - B.x, dy = (pos.y - B.y) / 1.2, dz = pos.z - B.z;
        if (dx * dx + dy * dy + dz * dz < 33 || Math.hypot(pos.x - B.x, pos.y - B.y + 9.4, pos.z - B.z) < 2.2) crash('Hit a balloon', B);
      }
      if ((S.tick -= dt) <= 0) { S.tick = .2; api.score(score()); }
    }

    function view(dt, rdt) {
      fw.set(-Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), -Math.cos(S.yaw) * Math.cos(S.pitch));
      camT.set(pos.x + Math.sin(S.yaw) * 13, pos.y + 4.2 - Math.sin(S.pitch) * 5, pos.z + Math.cos(S.yaw) * 13);
      const g = Math.max(height(camT.x, camT.z), 0) + 2.5;
      if (camT.y < g) camT.y = g;
      const kk = mode === 'run' || mode === 'ready' ? 5 : 1.2;
      camera.position.x = damp(camera.position.x, camT.x, kk, rdt);
      camera.position.y = damp(camera.position.y, camT.y, kk * .8, rdt);
      camera.position.z = damp(camera.position.z, camT.z, kk, rdt);
      lookT.copy(pos).addScaledVector(fw, 12);
      look.x = damp(look.x, lookT.x, 8, rdt); look.y = damp(look.y, lookT.y, 8, rdt); look.z = damp(look.z, lookT.z, 8, rdt);
      camera.lookAt(look);
      camera.rotateZ(S.roll * .3);
      const fov = 62 + clamp((S.speed - 30) / 18, 0, 1) * 13;
      if (Math.abs(camera.fov - fov) > .01) { camera.fov = damp(camera.fov, fov, 3, rdt); camera.updateProjectionMatrix(); }
      sky.mesh.position.copy(camera.position);
      water.position.set(pos.x, 0, pos.z);
      waterT.offset.set(pos.x / 37.5 + clock * .004, -pos.z / 37.5 + clock * .002);
      sun.target.position.copy(pos);
      sun.position.copy(pos).addScaledVector(sd, 200);
    }

    function hudAll() {
      const f = S.fuel / 100;
      fuelBar.style.transform = `scaleX(${f.toFixed(3)})`;
      const low = f < .25;
      if (low !== S.low) { S.low = low; fuelBar.parentNode.classList.toggle('low', low); if (low && S.fuel > 0 && mode === 'run') { U.pop('Low fuel! Fly through rings', 'bad'); api.sfx('bad'); } }
      const s = `${Math.round(pos.y)}|${score()}|${S.rings}|${S.mult}|${S.coins}|${S.arm}`;
      if (s !== S.shown) {
        S.shown = s;
        hCoins.textContent = mode === 'ready' ? SV.coins.toLocaleString() : S.coins;
        hArm.textContent = '◆'.repeat(S.arm) || '—';
        hArm.parentNode.style.display = lvl('arm') ? '' : 'none';
        hAlt.innerHTML = Math.round(pos.y) + '<small>m</small>';
        hScore.textContent = mode === 'ready' ? 0 : score().toLocaleString();
        hRings.textContent = S.rings;
        hMult.textContent = 'x' + S.mult;
        hMult.parentNode.style.display = S.mult > 1 ? '' : 'none';
      }
      const R = rings.find(r => !r.done);
      let show = false;
      if (R && mode === 'run') {
        tmp.set(R.x, R.y, R.z).project(camera);
        const behind = tmp.z > 1;
        let x = behind ? -tmp.x : tmp.x, y = behind ? -tmp.y : tmp.y;
        if (behind || Math.abs(x) > .94 || Math.abs(y) > .9) {
          const s2 = 1 / Math.max(Math.abs(x) / .86, Math.abs(y) / .78, 1e-3);
          x *= s2; y *= s2; show = true;
          arrow.style.left = (50 + x * 50) + '%'; arrow.style.top = (50 - y * 50) + '%';
          arrow.style.transform = `translate(-50%,-50%) rotate(${-Math.atan2(y, x)}rad)`;
        }
      }
      if (show !== S.arrow) { S.arrow = show; arrow.style.display = show ? '' : 'none'; }
    }

    api.loop(rdt => {
      clock += rdt;
      if (mode === 'crash') {
        S.crashT += rdt; ts = damp(ts, 1, 1, rdt);
        if (S.crashT > 1.8) finish();
      }
      const dt = rdt * ts;
      if (mode === 'run') fly(dt);
      else if (mode === 'ready') {
        S.yaw = Math.sin(clock * .4) * .15; S.roll = -Math.cos(clock * .4) * .2; S.pitch = 0; S.speed = 30;
        fw.set(-Math.sin(S.yaw), 0, -Math.cos(S.yaw));
        pos.addScaledVector(fw, S.speed * dt);
        pos.y = damp(pos.y, Math.max(60, height(pos.x, pos.z - 60) + 30), 1, dt);
      }
      if (mode === 'run' || mode === 'ready') {
        plane.position.copy(pos);
        plane.rotation.set(S.pitch, S.yaw, S.roll);
        plane.visible = !(S.inv > 0 && (clock * 12) % 1 < .4);
        const spin = S.fuel > 0 ? (S.boost ? 70 : 45) : 6;
        prop.rotation.z += spin * dt;
        scarf.rotation.z = Math.sin(clock * 14) * .22 + S.sx * .3;
        blur.material.opacity = S.fuel > 0 ? .12 + (S.boost ? .1 : 0) : 0;
      }
      updateChunks(pos.x, pos.z, false);
      for (const R of rings) {
        if (R.done === 1) {
          R.t += dt;
          R.m.scale.setScalar(1 + R.t * 2.2);
          if (R.t > .3) R.m.visible = false;
        } else R.m.rotation.z += dt * .4;
      }
      const nextR = rings.find(r => !r.done);
      for (const R of rings) {
        R.m.material = R === nextR && R.kind === 'gold' ? ringHot : R.mat;
        if (R.kind === 'move' && R.done !== 1) { R.x = R.x0 + Math.sin(clock * 1.3 + R.ph) * R.amp; R.m.position.x = R.x; }
      }
      for (const C of coins) if (C.on) { C.m.rotation.y = clock * 3 + C.x; if (C.z > pos.z + 30) { C.on = false; C.m.visible = false; } }
      for (const C of cans) if (C.on) { C.m.rotation.y = clock * 1.5; C.m.position.y = C.y + Math.sin(clock * 2 + C.x) * .5; if (C.z > pos.z + 30) { C.on = false; C.m.visible = false; } }
      if (nextR) nextR.m.scale.setScalar(1 + Math.sin(clock * 6) * .04);
      for (let i = rings.length; i--;) {
        const R = rings[i];
        if (R.z > pos.z + 40) { R.on = false; R.m.visible = false; rings.splice(i, 1); }
      }
      while (rings.length < 7 && addRing());
      for (const B of balloons) {
        if (!B.on) continue;
        if (B.z > pos.z + 60) { B.on = false; B.g.visible = false; continue; }
        B.g.position.set(B.x, B.y + Math.sin(clock * .8 + B.ph) * 1.2, B.z);
        const fl = .75 + .25 * Math.sin(clock * 22 + B.ph * 5);
        B.flame.scale.set(fl, .8 + .4 * Math.sin(clock * 17 + B.ph), fl);
      }
      for (const c of clouds) if (c.position.z > pos.z + 150 || Math.abs(c.position.x - pos.x) > 620) placeCloud(c, true);
      burst.update(dt, mode === 'crash' || mode === 'over' ? 6 : 2, -50, 0);
      view(dt, rdt);
      hudAll();
      renderer.render(scene, camera);
    });

    reset(false);
    menu();
    return () => { coinI.dispose(); starI.dispose(); K.dispose(scene); if (envRT) envRT.dispose(); pmrem.dispose(); };
  }

  Ameplay.register({
    id: 'sky-pilot',
    title: 'Sky Pilot',
    category: '3D',
    blurb: 'Fly a little prop plane through rings over endless islands, collect coins and upgrade it in the hangar.',
    help: 'Steer with the mouse or touch, or <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> / <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> · <kbd>Space</kbd> boost',
    better: 'high',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M32 12v34"/><path d="M8 28h48l-4 6H12z"/><path d="M24 50h16"/><path d="M32 46v4"/><path d="M26 12h12"/><circle cx="32" cy="22" r="4"/><circle cx="52" cy="12" r="6" opacity=".5"/></svg>',
    css: uiCss('sky-pilot') + `
.gm-sky-pilot .bar{display:block;width:max(84px,13cqw);height:max(8px,1.1cqw);margin-top:max(4px,.6cqw);border-radius:99px;background:rgba(255,255,255,.22);overflow:hidden}
.gm-sky-pilot .bar i{display:block;width:100%;height:100%;border-radius:inherit;background:linear-gradient(90deg,#22b07d,#8be3b0);transform-origin:left center}
.gm-sky-pilot .bar.low i{background:linear-gradient(90deg,#ef4f4f,#ff9f80);animation:sky-pilot-blink .5s steps(2) infinite}
@keyframes sky-pilot-blink{50%{opacity:.35}}
.gm-sky-pilot .arrow{position:absolute;width:max(30px,4.2cqw);height:max(30px,4.2cqw);display:none;color:#ffd23d;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))}
.gm-sky-pilot .arrow svg{width:100%;height:100%}
.gm-sky-pilot .wrap canvas{cursor:crosshair}
.g-overlay .sp-hg{display:block;text-align:left}
.g-overlay .sp-bank{display:block;text-align:center;font-weight:900;font-size:18px;color:#c98a00;margin-bottom:6px}
.g-overlay .sp-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line,rgba(0,0,0,.08))}
.g-overlay .sp-row:first-of-type{margin-top:8px}
.g-overlay .sp-n{flex:1;display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;min-width:0}
.g-overlay .sp-n b{font-weight:900;color:var(--ink)}
.g-overlay .sp-n small{font-size:12px;color:var(--muted)}
.g-overlay .sp-pips{display:flex;gap:3px;margin-top:2px}
.g-overlay .sp-pips i{width:16px;height:6px;border-radius:3px;background:var(--sunk,rgba(0,0,0,.1))}
.g-overlay .sp-pips i.on{background:var(--accent,#6c5ce7)}
.g-overlay .sp-buy{height:34px;padding:0 12px;border:0;border-radius:999px;background:var(--accent,#6c5ce7);color:#fff;font:800 13px/1 var(--sans);cursor:pointer;white-space:nowrap}
.g-overlay .sp-buy b{color:#ffd23d}
.g-overlay .sp-buy:disabled{opacity:.4;cursor:default}
.g-overlay .sp-max{font:900 12px/1 var(--sans);color:var(--muted);letter-spacing:.1em}`,
    mount(root, api) {
      let cleanup = null;
      api.gl(...glSize(root, 720, 720)).then(v => { if (v && api.alive) { cleanup = skyPilot(api, root, v, kit(v.THREE)); fitPR(api, v); } });
      return { destroy() { if (cleanup) cleanup(); } };
    }
  });
})();

