
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, q = a[i]; a[i] = a[j]; a[j] = q; } return a; };
  const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; if (parent) parent.append(e); return e; };
  const hexRGB = hx => [((hx >> 16) & 255) / 255, ((hx >> 8) & 255) / 255, (hx & 255) / 255];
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
  const NO_GL = { kicker: '3D', title: '3D unavailable', text: 'Your browser could not start WebGL. Try another browser or turn on hardware acceleration.', button: null };

  function grain(g, w, h, a, n) {
    for (let i = 0; i < n; i++) {
      const v = Math.random() < .5 ? 0 : 255;
      g.fillStyle = `rgba(${v},${v},${v},${(Math.random() * a).toFixed(3)})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  }
  function cracks(g, s, n, a) {
    g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      let x = Math.random() * s, y = Math.random() * s;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += rnd(-12, 12); y += rnd(-12, 12); g.lineTo(x, y); }
      g.stroke();
    }
  }
  const stonePainter = (light, sat) => (g, s) => {
    const u = s / 256;
    g.fillStyle = `hsl(260,12%,${light - 24}%)`; g.fillRect(0, 0, s, s);
    grain(g, s, s, .22, s * s / 5);
    const rows = 4, bh = s / rows, bw = s / 2;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0, y = r * bh;
      for (let c = 0; c < 2; c++) {
        const x = c * bw + off, l = light + rnd(-9, 9), hu = rnd(18, 40), sa = rnd(sat - 5, sat + 5), soot = Math.random() < .2, moss = Math.random() < .2, crack = Math.random() < .14, chip = Math.random() < .25;
        for (const xx of x + bw > s ? [x, x - s] : [x]) {
          const gr = g.createLinearGradient(0, y, 0, y + bh);
          gr.addColorStop(0, `hsl(${hu},${sa}%,${l + 8}%)`); gr.addColorStop(1, `hsl(${hu},${sa}%,${l - 8}%)`);
          g.save();
          g.fillStyle = gr; g.beginPath(); g.roundRect(xx + 3 * u, y + 3 * u, bw - 6 * u, bh - 6 * u, 7 * u); g.fill(); g.clip();
          for (let i = 0; i < 70; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,240,220,.1)' : 'rgba(0,0,0,.12)'; g.fillRect(xx + Math.random() * bw, y + Math.random() * bh, 1 + Math.random() * 2 * u, 1 + Math.random() * 2 * u); }
          if (soot) { const sg = g.createLinearGradient(0, y, 0, y + bh); sg.addColorStop(0, 'rgba(10,8,12,.34)'); sg.addColorStop(.7, 'rgba(10,8,12,0)'); g.fillStyle = sg; g.fillRect(xx, y, bw, bh); }
          if (moss) { const mx = xx + rnd(.2, .8) * bw, mg = g.createRadialGradient(mx, y + bh, 0, mx, y + bh, bh * .8); mg.addColorStop(0, 'rgba(84,134,60,.5)'); mg.addColorStop(1, 'rgba(84,134,60,0)'); g.fillStyle = mg; g.fillRect(xx, y, bw, bh); }
          if (crack) { g.strokeStyle = 'rgba(20,14,16,.55)'; g.lineWidth = 1.2 * u; g.beginPath(); let cx = xx + rnd(.2, .8) * bw, cy = y + 4 * u; g.moveTo(cx, cy); for (let k = 0; k < 5; k++) { cx += rnd(-10, 10) * u; cy += bh / 6; g.lineTo(cx, cy); } g.stroke(); }
          if (chip) { const cx = Math.random() < .5 ? xx + 4 * u : xx + bw - 4 * u, cy = y + (Math.random() < .5 ? 4 * u : bh - 4 * u); g.fillStyle = 'rgba(30,22,24,.5)'; g.beginPath(); g.arc(cx, cy, rnd(5, 9) * u, 0, TAU); g.fill(); }
          g.restore();
          g.fillStyle = 'rgba(255,240,220,.17)'; g.fillRect(xx + 8 * u, y + 5 * u, bw - 16 * u, 3 * u);
          g.fillStyle = 'rgba(255,240,220,.08)'; g.fillRect(xx + 4 * u, y + 8 * u, 2 * u, bh - 16 * u);
          g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(xx + 8 * u, y + bh - 8 * u, bw - 16 * u, 3 * u);
          g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(xx + bw - 7 * u, y + 8 * u, 2 * u, bh - 16 * u);
        }
      }
    }
    grain(g, s, s, .1, s * s / 9);
    cracks(g, s, 4, .24);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(90,${(120 + Math.random() * 50) | 0},70,${rnd(.15, .4).toFixed(2)})`; g.fillRect(Math.random() * s, ((Math.random() * rows) | 0) * bh - 2 + Math.random() * 4, 2, 2); }
  };
  function paintFlags(g, s) {
    g.fillStyle = '#14111b'; g.fillRect(0, 0, s, s);
    grain(g, s, s, .2, s * s / 6);
    const b = s / 2, u = s / 256;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const l = rnd(26, 38), x = i * b, y = j * b, hu = rnd(22, 40);
      const gr = g.createRadialGradient(x + b / 2, y + b / 2, 4, x + b / 2, y + b / 2, b * .78);
      gr.addColorStop(0, `hsl(${hu},12%,${l + 7}%)`); gr.addColorStop(1, `hsl(${hu},10%,${l - 6}%)`);
      g.save();
      g.fillStyle = gr; g.beginPath(); g.roundRect(x + 4 * u, y + 4 * u, b - 8 * u, b - 8 * u, 9 * u); g.fill(); g.clip();
      for (let k = 0; k < 90; k++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,235,210,.08)' : 'rgba(0,0,0,.14)'; g.fillRect(x + Math.random() * b, y + Math.random() * b, 1 + Math.random() * 2 * u, 1 + Math.random() * 2 * u); }
      const wg = g.createRadialGradient(x + b * rnd(.3, .7), y + b * rnd(.3, .7), 0, x + b / 2, y + b / 2, b * .6);
      wg.addColorStop(0, 'rgba(255,225,190,.1)'); wg.addColorStop(1, 'rgba(255,225,190,0)'); g.fillStyle = wg; g.fillRect(x, y, b, b);
      if (Math.random() < .35) { g.strokeStyle = 'rgba(8,6,10,.6)'; g.lineWidth = 1.3 * u; g.beginPath(); let cx = x + rnd(.2, .8) * b, cy = y + 6 * u; g.moveTo(cx, cy); for (let k = 0; k < 6; k++) { cx += rnd(-12, 12) * u; cy += b / 7; g.lineTo(cx, cy); } g.stroke(); }
      g.restore();
      g.strokeStyle = 'rgba(255,235,210,.16)'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x + 8 * u, y + 5.5 * u); g.lineTo(x + b - 8 * u, y + 5.5 * u); g.moveTo(x + 5.5 * u, y + 8 * u); g.lineTo(x + 5.5 * u, y + b - 8 * u); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.moveTo(x + 8 * u, y + b - 5.5 * u); g.lineTo(x + b - 8 * u, y + b - 5.5 * u); g.moveTo(x + b - 5.5 * u, y + 8 * u); g.lineTo(x + b - 5.5 * u, y + b - 8 * u); g.stroke();
    }
    grain(g, s, s, .12, s * s / 8);
    cracks(g, s, 3, .3);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(80,${(120 + Math.random() * 60) | 0},60,${rnd(.2, .5).toFixed(2)})`; const t = Math.random() < .5; g.fillRect(t ? Math.random() * s : b * ((Math.random() * 2) | 0) - 2 + Math.random() * 4, t ? b * ((Math.random() * 2) | 0) - 2 + Math.random() * 4 : Math.random() * s, 2, 2 + Math.random() * 2); }
  }
  function paintFlame(g, s) {
    for (let i = 0; i < 9; i++) {
      const k = 1 - i * .095, cx = s / 2, a = i < 4 ? .13 : .2;
      g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath();
      g.moveTo(cx, s * (.03 + i * .02));
      g.bezierCurveTo(cx + s * .34 * k, s * .42, cx + s * .36 * k, s * .78, cx, s * (.96 - i * .018));
      g.bezierCurveTo(cx - s * .36 * k, s * .78, cx - s * .34 * k, s * .42, cx, s * (.03 + i * .02));
      g.fill();
    }
  }
  function paintGlow(g, s) {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.22, 'rgba(255,255,255,.6)'); r.addColorStop(.55, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  }
  function paintMoon(g, s) {
    const c = s / 2, r = g.createRadialGradient(c - s * .08, c - s * .08, 0, c, c, s * .44);
    r.addColorStop(0, '#ffffff'); r.addColorStop(1, '#d9d6f2');
    g.fillStyle = r; g.beginPath(); g.arc(c, c, s * .44, 0, TAU); g.fill();
    g.fillStyle = 'rgba(150,145,190,.35)';
    for (const [x, y, rr] of [[.4, .4, .08], [.6, .55, .11], [.45, .66, .06], [.62, .33, .05]]) { g.beginPath(); g.arc(s * x, s * y, s * rr, 0, TAU); g.fill(); }
  }
  function paintSwirl(g, s) {
    const c = s / 2, r = g.createRadialGradient(c, c, 0, c, c, c);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(.35, 'rgba(255,255,255,.35)'); r.addColorStop(.92, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
    g.lineCap = 'round';
    for (let a = 0; a < 6; a++) for (let t = 0; t < 1; t += .02) {
      const a1 = a * TAU / 6 + t * 4.4, a2 = a * TAU / 6 + (t + .02) * 4.4, r1 = t * c * .94, r2 = (t + .02) * c * .94;
      g.strokeStyle = `rgba(255,255,255,${(.75 * (1 - t)).toFixed(3)})`; g.lineWidth = 2 + 9 * t;
      g.beginPath(); g.moveTo(c + Math.cos(a1) * r1, c + Math.sin(a1) * r1); g.lineTo(c + Math.cos(a2) * r2, c + Math.sin(a2) * r2); g.stroke();
    }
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
        build(uvs) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
          g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
          if (uvs) {
            const uv = new Float32Array(pos.length / 3 * 2);
            for (let i = 0; i < pos.length / 3; i++) {
              const ax = Math.abs(nor[i * 3]), ay = Math.abs(nor[i * 3 + 1]), az = Math.abs(nor[i * 3 + 2]);
              if (ax >= ay && ax >= az) { uv[i * 2] = pos[i * 3 + 2] * uvs; uv[i * 2 + 1] = pos[i * 3 + 1] * uvs; }
              else if (ay >= az) { uv[i * 2] = pos[i * 3] * uvs; uv[i * 2 + 1] = pos[i * 3 + 2] * uvs; }
              else { uv[i * 2] = pos[i * 3] * uvs; uv[i * 2 + 1] = pos[i * 3 + 1] * uvs; }
            }
            g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          }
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
    function top(pts, height, r, bev, seg) {
      const b = bev || 0;
      const g = new THREE.ExtrudeGeometry(rpoly(pts.map(p => [p[0], -p[1]]), r), { depth: Math.max(.001, height - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: seg || 3 });
      g.translate(0, 0, b);
      g.rotateX(-Math.PI / 2);
      return smooth(g, 50);
    }
    function rbox(sx, sy, sz, r, seg) {
      const g = new THREE.BoxGeometry(sx, sy, sz, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, hx = sx / 2 - r, hy = sy / 2 - r, hz = sz / 2 - r, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        v.set(x - Math.max(-hx, Math.min(hx, x)), y - Math.max(-hy, Math.min(hy, y)), z - Math.max(-hz, Math.min(hz, z)));
        const l = v.length();
        if (l > 1e-6) {
          v.multiplyScalar(1 / l);
          p.setXYZ(i, Math.max(-hx, Math.min(hx, x)) + v.x * r, Math.max(-hy, Math.min(hy, y)) + v.y * r, Math.max(-hz, Math.min(hz, z)) + v.z * r);
          n.setXYZ(i, v.x, v.y, v.z);
        }
      }
      return g;
    }
    function tint(g, fn) {
      const p = g.attributes.position, c = new Float32Array(p.count * 3), t = new THREE.Color();
      for (let i = 0; i < p.count; i++) { fn(t, p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    }
    return { acc, smooth, rpoly, side, top, rbox, tint, BOX };
  }

  function kit(THREE, renderer, wrap, canvas) {
    const bin = [], own = o => (bin.push(o), o), aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const tex = (s, paint) => {
      const c = document.createElement('canvas'); c.width = c.height = s; paint(c.getContext('2d'), s);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = aniso;
      return own(t);
    };
    wrap.style.width = canvas.style.width; canvas.style.width = '100%'; wrap.prepend(canvas);
    return { own, tex, dispose() { for (const o of bin) { try { o.dispose(); } catch (e) {   } } bin.length = 0; } };
  }
  const PVS = `attribute vec3 pcolor; attribute float alpha; attribute float size; uniform float scale; varying vec3 vC; varying float vA;
void main() { vC = pcolor; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = alpha > 0.0 ? size * scale / -mv.z : 0.0; gl_Position = projectionMatrix * mv; }`;
  const PFS = `uniform sampler2D map; varying vec3 vC; varying float vA;
void main() { vec4 t = texture2D(map, gl_PointCoord); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(vC * t.rgb, a); }`;
  function particles(THREE, own, n, map, additive) {
    const geo = own(new THREE.BufferGeometry());
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), alp = new Float32Array(n), siz = new Float32Array(n);
    const vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n), s0 = new Float32Array(n), s1 = new Float32Array(n), a0 = new Float32Array(n), grav = new Float32Array(n), drag = new Float32Array(n);
    const attr = (a, k) => new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', attr(pos, 3)); geo.setAttribute('pcolor', attr(col, 3)); geo.setAttribute('alpha', attr(alp, 1)); geo.setAttribute('size', attr(siz, 1));
    const mat = own(new THREE.ShaderMaterial({ uniforms: { map: { value: map }, scale: { value: 400 } }, vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    const obj = new THREE.Points(geo, mat); obj.frustumCulled = false; obj.renderOrder = additive ? 6 : 5;
    let head = 0, live = 0;
    return {
      obj, mat,
      emit(x, y, z, vx, vy, vz, l, r, g, b, sa, sb, al, gr, dr) {
        const i = head, i3 = i * 3; head = (head + 1) % n;
        pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z; vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
        col[i3] = r; col[i3 + 1] = g; col[i3 + 2] = b;
        life[i] = max[i] = l; s0[i] = sa; s1[i] = sb; a0[i] = al == null ? 1 : al; grav[i] = gr || 0; drag[i] = dr || 0;
        live = 1;
      },
      update(dt) {
        if (!live) return;
        let any = 0;
        for (let i = 0; i < n; i++) {
          if (life[i] <= 0) { alp[i] = 0; continue; }
          life[i] -= dt;
          if (life[i] <= 0) { alp[i] = 0; continue; }
          any = 1;
          const i3 = i * 3, k = drag[i] ? Math.exp(-drag[i] * dt) : 1;
          vel[i3] *= k; vel[i3 + 1] = vel[i3 + 1] * k - grav[i] * dt; vel[i3 + 2] *= k;
          pos[i3] += vel[i3] * dt; pos[i3 + 1] += vel[i3 + 1] * dt; pos[i3 + 2] += vel[i3 + 2] * dt;
          const t = life[i] / max[i];
          alp[i] = a0[i] * (t < .4 ? t / .4 : 1); siz[i] = s1[i] + (s0[i] - s1[i]) * t;
        }
        live = any;
        const a = geo.attributes;
        a.position.needsUpdate = a.pcolor.needsUpdate = a.alpha.needsUpdate = a.size.needsUpdate = true;
      },
      clear() { life.fill(0); alp.fill(0); live = 1; }
    };
  }

  const MZ = { S: 4, T: .6, H: 3.4, R: .42 };
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const mzX0 = i => (i >> 1) * (MZ.S + MZ.T) + (i & 1 ? MZ.T : 0);
  const mzSz = i => (i & 1 ? MZ.S : MZ.T);
  const mzIdx = (v, W) => { const P = MZ.S + MZ.T, k = Math.floor(v / P), i = 2 * k + (v - k * P < MZ.T ? 0 : 1); return i < 0 ? 0 : i >= W ? W - 1 : i; };
  function genMaze(n, rand) {
    const W = 2 * n + 1, g = new Uint8Array(W * W).fill(1), seen = new Uint8Array(n * n), stack = [0], opts = [];
    seen[0] = 1; g[W + 1] = 0;
    while (stack.length) {
      const c = stack[stack.length - 1], cx = c % n, cy = (c / n) | 0;
      opts.length = 0;
      for (const [dx, dy] of D4) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < n && y < n && !seen[y * n + x]) opts.push(dx, dy); }
      if (!opts.length) { stack.pop(); continue; }
      const k = ((rand() * opts.length / 2) | 0) * 2, dx = opts[k], dy = opts[k + 1], nc = (cy + dy) * n + cx + dx;
      seen[nc] = 1;
      g[(2 * cy + 1 + dy) * W + 2 * cx + 1 + dx] = 0;
      g[(2 * (cy + dy) + 1) * W + 2 * (cx + dx) + 1] = 0;
      stack.push(nc);
    }
    return { n, W, g };
  }
  function mazeLayout(n, rand) {
    const m = genMaze(n, rand), { W, g } = m;
    const open = (cx, cy, dx, dy) => g[(2 * cy + 1 + dy) * W + 2 * cx + 1 + dx] === 0;
    const dist = new Int32Array(n * n).fill(-1), q = [0];
    dist[0] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], cx = c % n, cy = (c / n) | 0;
      for (const [dx, dy] of D4) if (open(cx, cy, dx, dy)) { const nc = c + dy * n + dx; if (dist[nc] < 0) { dist[nc] = dist[c] + 1; q.push(nc); } }
    }
    let exit = 0;
    for (let c = 0; c < n * n; c++) if (dist[c] > dist[exit]) exit = c;
    const deg = c => D4.reduce((s, [dx, dy]) => s + (open(c % n, (c / n) | 0, dx, dy) ? 1 : 0), 0);
    const cand = [];
    for (let c = 1; c < n * n; c++) if (c !== exit && deg(c) === 1) cand.push(c);
    for (let c = 1; cand.length < 3 && c < n * n; c++) if (c !== exit && !cand.includes(c)) cand.push(c);
    const md = (a, b) => Math.abs(a % n - b % n) + Math.abs(((a / n) | 0) - ((b / n) | 0));
    const keys = [];
    while (keys.length < 3) {
      let best = -1, bs = -1e9;
      for (const c of cand) {
        if (keys.includes(c)) continue;
        let s = Math.min(md(c, 0), md(c, exit));
        for (const k of keys) s = Math.min(s, md(c, k));
        s += dist[c] * .2 + rand() * 1.5;
        if (s > bs) { bs = s; best = c; }
      }
      keys.push(best);
    }
    return { n, W, g, dist, exit, keys, open };
  }
  function mazeCollide(m, p) {
    const { W, g } = m, R = MZ.R;
    for (let pass = 0; pass < 2; pass++) {
      const i0 = mzIdx(p.x - R, W), i1 = mzIdx(p.x + R, W), j0 = mzIdx(p.z - R, W), j1 = mzIdx(p.z + R, W);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!g[j * W + i]) continue;
        const a = mzX0(i), b = a + mzSz(i), c = mzX0(j), d = c + mzSz(j);
        const qx = p.x < a ? a : p.x > b ? b : p.x, qz = p.z < c ? c : p.z > d ? d : p.z;
        const dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        if (d2 > 1e-9) { const dd = Math.sqrt(d2), k = (R - dd) / dd; p.x += dx * k; p.z += dz * k; }
        else {
          const l = p.x - a, r = b - p.x, u = p.z - c, w = d - p.z, mn = Math.min(l, r, u, w);
          if (mn === l) p.x = a - R; else if (mn === r) p.x = b + R; else if (mn === u) p.z = c - R; else p.z = d + R;
        }
      }
    }
    return p;
  }

  function wallGeometry(THREE, m) {
    const { W, g } = m, H = MZ.H, pos = [], nor = [], uv = [], col = [], idx = [];
    const quad = (P, n, U, C) => {
      const e1 = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], e2 = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]];
      const cx = e1[1] * e2[2] - e1[2] * e2[1], cy = e1[2] * e2[0] - e1[0] * e2[2], cz = e1[0] * e2[1] - e1[1] * e2[0];
      const o = cx * n[0] + cy * n[1] + cz * n[2] < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3], v = pos.length / 3;
      for (const k of o) { pos.push(P[k][0], P[k][1], P[k][2]); nor.push(n[0], n[1], n[2]); uv.push(U[k][0], U[k][1]); col.push(C[k][0], C[k][1], C[k][2]); }
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    };
    const YS = [0, .7, H - .55, H], SH = [.66, 1.12, 1.12, .96];
    const face = (ax, az, bx, bz, nx, nz) => {
      const len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, ua = (nx ? az : ax) / 2, ub = (nx ? bz : bx) / 2;
      const uo = Math.random() * 4, vo = Math.floor(Math.random() * 4) * .25, tn = .98 + Math.random() * .16, moss = Math.random() < .24, dark = Math.random() < .12 ? .86 : 1;
      const cl = (k, s) => { const w = k < 1 && moss ? .84 : 1, b = tn * dark * s; return [b * (w < 1 ? w * .94 : 1), b, b * (w < 1 ? w * .9 : 1)]; };
      for (let k = 0; k < 3; k++) {
        const y0 = YS[k], y1 = YS[k + 1];
        quad([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [nx, 0, nz], [[ua + uo, y0 / 2 + vo], [ub + uo, y0 / 2 + vo], [ub + uo, y1 / 2 + vo], [ua + uo, y1 / 2 + vo]], [cl(k, SH[k]), cl(k, SH[k]), cl(k + 1, SH[k + 1]), cl(k + 1, SH[k + 1])]);
      }
      const e = .05, a0x = ax - tx * e, a0z = az - tz * e, b0x = bx + tx * e, b0z = bz + tz * e, uA = ua - e / 2 + uo, uB = ub + e / 2 + uo;
      const d1 = .06, h1 = .32, c1 = [.78, .78, .78], c2 = [.96, .96, .96];
      quad([[a0x + nx * d1, 0, a0z + nz * d1], [b0x + nx * d1, 0, b0z + nz * d1], [b0x + nx * d1, h1, b0z + nz * d1], [a0x + nx * d1, h1, a0z + nz * d1]], [nx, 0, nz], [[uA, 0], [uB, 0], [uB, h1 / 2], [uA, h1 / 2]], [c1, c1, c2, c2]);
      quad([[a0x, h1, a0z], [b0x, h1, b0z], [b0x + nx * d1, h1, b0z + nz * d1], [a0x + nx * d1, h1, a0z + nz * d1]], [0, 1, 0], [[uA, 0], [uB, 0], [uB, d1], [uA, d1]], [c2, c2, c2, c2]);
      const d2 = .09, h2 = H - .3, c3 = [1.14, 1.14, 1.14], c4 = [.8, .8, .8];
      quad([[a0x + nx * d2, h2, a0z + nz * d2], [b0x + nx * d2, h2, b0z + nz * d2], [b0x + nx * d2, H, b0z + nz * d2], [a0x + nx * d2, H, a0z + nz * d2]], [nx, 0, nz], [[uA, h2 / 2], [uB, h2 / 2], [uB, H / 2], [uA, H / 2]], [c3, c3, c3, c3]);
      quad([[a0x, h2, a0z], [b0x, h2, b0z], [b0x + nx * d2, h2, b0z + nz * d2], [a0x + nx * d2, h2, a0z + nz * d2]], [0, -1, 0], [[uA, 0], [uB, 0], [uB, d2], [uA, d2]], [c4, c4, c4, c4]);
    };
    const openAt = (i, j) => i >= 0 && j >= 0 && i < W && j < W && g[j * W + i] === 0;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      if (!g[j * W + i]) continue;
      const a = mzX0(i), b = a + mzSz(i), c = mzX0(j), d = c + mzSz(j);
      if (openAt(i + 1, j)) face(b, d, b, c, 1, 0);
      if (openAt(i - 1, j)) face(a, c, a, d, -1, 0);
      if (openAt(i, j + 1)) face(a, d, b, d, 0, 1);
      if (openAt(i, j - 1)) face(b, c, a, c, 0, -1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    return geo;
  }

  const KEY_SVG = '<svg class="key" viewBox="0 0 24 24"><circle cx="7" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2.6"/><path fill="currentColor" d="M10.5 10.7H22v2.6h-1.8v3.2h-2.6v-3.2h-1.5v2.2h-2.6v-2.2h-3z"/></svg>';
  const ARW = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const fmtS = v => v.toFixed(1) + ' s';

  Ameplay.register({
    id: 'maze-3d',
    title: 'Maze Escape 3D',
    category: '3D',
    blurb: 'Grab three keys and escape torch-lit stone mazes as fast as you can.',
    help: '<kbd>W</kbd> <kbd>S</kbd> move · <kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd> turn · click to mouse-look · <kbd>M</kbd> map · d-pad on touch',
    better: 'low',
    format: v => v + ' s',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="48" height="48" rx="4"/><path d="M8 22h26M46 8v24M20 34v22M32 34h14M32 34v10M46 46h10"/><circle cx="40" cy="22" r="3"/></svg>',
    css: `
.gm-maze-3d [hidden]{display:none!important}
.gm-maze-3d .wrap{position:relative;max-width:100%;border-radius:var(--r);overflow:hidden;background:#1d1836;box-shadow:0 22px 50px -28px rgba(29,24,54,.85)}
.gm-maze-3d .wrap>.g-canvas{display:block;width:100%;border-radius:0;cursor:pointer;background:#1d1836}
.gm-maze-3d .hud{position:absolute;left:12px;top:12px;display:flex;gap:8px;flex-wrap:wrap;pointer-events:none}
.gm-maze-3d .pill{display:flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:999px;background:rgba(18,14,40,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:#fff;font:800 14px/1 var(--sans);font-variant-numeric:tabular-nums}
.gm-maze-3d .pill span{font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
.gm-maze-3d .key{width:20px;height:20px;color:#ffd166;opacity:.28}
.gm-maze-3d .key.on{opacity:1;filter:drop-shadow(0 0 6px rgba(255,190,60,.95))}
.gm-maze-3d .map{position:absolute;right:12px;top:12px;width:170px;height:170px;border-radius:16px;background:rgba(18,14,40,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);pointer-events:none}
.gm-maze-3d .mapbtn{position:absolute;right:12px;bottom:12px;height:34px;padding:0 14px;border:0;border-radius:999px;background:rgba(18,14,40,.55);color:#fff;font:800 13px/1 var(--sans);cursor:pointer;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.gm-maze-3d .msg{position:absolute;left:0;right:0;top:24%;text-align:center;color:#fff;font:900 30px/1.1 var(--sans);letter-spacing:-.02em;text-shadow:0 4px 22px rgba(0,0,0,.55);opacity:0;pointer-events:none}
.gm-maze-3d .msg.show{animation:gm-maze-3d-msg 2.4s var(--ease) both}
@keyframes gm-maze-3d-msg{0%{opacity:0;transform:translateY(12px) scale(.9)}12%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0}}
.gm-maze-3d .hint{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);padding:9px 15px;border-radius:999px;background:rgba(18,14,40,.55);color:#fff;font:700 13px/1 var(--sans);white-space:nowrap;pointer-events:none}
.gm-maze-3d .dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:rgba(255,255,255,.65);box-shadow:0 0 0 2px rgba(0,0,0,.2);pointer-events:none}
.gm-maze-3d .flash{position:absolute;inset:0;background:#d9f7ff;opacity:0;pointer-events:none}
.gm-maze-3d .flash.on{animation:gm-maze-3d-flash .9s ease-out}
@keyframes gm-maze-3d-flash{0%{opacity:.95}100%{opacity:0}}
.gm-maze-3d .pad{position:absolute;left:14px;bottom:14px;display:none;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,56px);gap:6px}
.gm-maze-3d .wrap.touch .pad{display:grid}
.gm-maze-3d .pad button{display:grid;place-items:center;padding:0;border:0;border-radius:16px;background:rgba(255,255,255,.2);color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.38);touch-action:none;cursor:pointer}
.gm-maze-3d .pad button.on{background:rgba(255,255,255,.5)}
.gm-maze-3d .pad svg{width:24px;height:24px}
.gm-maze-3d .pad [data-d=f]{grid-column:2;grid-row:1}
.gm-maze-3d .pad [data-d=l]{grid-column:1;grid-row:2}
.gm-maze-3d .pad [data-d=b]{grid-column:2;grid-row:2}
.gm-maze-3d .pad [data-d=r]{grid-column:3;grid-row:2}
@media (max-width:640px){
.gm-maze-3d .hud{left:8px;top:8px;gap:5px}
.gm-maze-3d .pill{height:26px;padding:0 9px;font-size:12px;gap:4px}
.gm-maze-3d .pill span{font-size:8px;letter-spacing:.08em}
.gm-maze-3d .key{width:14px;height:14px}
.gm-maze-3d .map{width:92px;height:92px;right:8px;top:8px;border-radius:12px}
.gm-maze-3d .mapbtn{right:8px;bottom:8px;height:28px;padding:0 10px;font-size:12px}
.gm-maze-3d .pad{left:8px;bottom:8px;grid-template-columns:repeat(3,42px);grid-template-rows:repeat(2,42px);gap:4px}
.gm-maze-3d .msg{font-size:19px}
.gm-maze-3d .hint{font-size:11px;bottom:auto;top:40px}
}
.gm-maze-3d .wrap.touch .mapbtn{height:40px;padding:0 14px}`,
    mount(root, api) {
      const keys = api.keys;
      const wrap = el('div', 'wrap', root);
      let cleanup = null;
      api.gl(...glSize(root, 640, 800)).then(v => { if (v && api.alive) { cleanup = run(v); fitPR(api, v); } }, () => { if (api.alive) api.overlay(NO_GL); });
      return { destroy() { if (cleanup) cleanup(); } };

      function run({ THREE, renderer, canvas, w, h }) {
        const K = kit(THREE, renderer, wrap, canvas), own = K.own, tex = K.tex;
        const { S, T } = MZ, P = S + T, SIZES = [7, 11, 15], EYE = 1.62;

        const scene = new THREE.Scene(), FOG = 0x1d1836;
        scene.background = new THREE.Color(FOG);
        scene.fog = new THREE.Fog(FOG, 3, 23);
        const cam = new THREE.PerspectiveCamera(w < h ? 84 : 72, w / h, .05, 220);
        cam.rotation.order = 'YXZ';
        scene.add(new THREE.HemisphereLight(0x8f86e6, 0x3a2a1c, .42));
        const moonL = new THREE.DirectionalLight(0xb4c2ff, .36); moonL.position.set(-5, 12, 4); scene.add(moonL);
        const lantern = new THREE.PointLight(0xd6dcff, .5, 7, 1.5); scene.add(lantern);
        const lights = [];
        for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xff9440, 0, 10, 1.6); l.userData.t = null; scene.add(l); lights.push(l); }
        const pLight = new THREE.PointLight(0x7b5cff, 1, 11, 1.5); scene.add(pLight);

        const stoneT = tex(512, stonePainter(40, 10)), flagT = tex(512, paintFlags), glowT = tex(64, paintGlow), swirlT = tex(256, paintSwirl), moonT = tex(128, paintMoon), flameT = tex(64, paintFlame);
        const wallM = own(new THREE.MeshStandardMaterial({ map: stoneT, bumpMap: stoneT, bumpScale: .045, roughness: .95, vertexColors: true })), stoneP = own(new THREE.MeshStandardMaterial({ map: stoneT, bumpMap: stoneT, bumpScale: .045, roughness: .95 }));
        const floorM = own(new THREE.MeshStandardMaterial({ map: flagT, bumpMap: flagT, bumpScale: .03, roughness: .9 }));
        const ironM = own(new THREE.MeshStandardMaterial({ color: 0x2c2a33, roughness: .55, metalness: .5 }));
        const goldM = own(new THREE.MeshStandardMaterial({ color: 0xffc23d, roughness: .3, metalness: .5, emissive: 0x8a5500, emissiveIntensity: .6 }));
        const flameM = own(new THREE.SpriteMaterial({ map: glowT, color: 0xff8a2a, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        const coreM = own(new THREE.SpriteMaterial({ map: glowT, color: 0xfff0b0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        const flameMidM = own(new THREE.SpriteMaterial({ map: flameT, color: 0xff9a30, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        const flameCoreM = own(new THREE.SpriteMaterial({ map: flameT, color: 0xfff0b0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        const torchM = own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .45 }));
        const gemM = own(new THREE.MeshStandardMaterial({ color: 0x38d6ff, emissive: 0x2a9ad0, emissiveIntensity: 1.2, roughness: .2, metalness: .1 }));
        const keyGlowM = own(new THREE.SpriteMaterial({ map: glowT, color: 0xffa820, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        const GK = geoKit(THREE), acc = GK.acc, cc = hex => new THREE.Color(hex);
        const G = (() => {
          const iron = cc('#2c2a33'), wood = cc('#7a5230'), cloth = cc('#c9b48a'), bowl = cc('#3a3640'), coal = cc('#ff7a2a');
          const T = acc();
          T.box(.2, .46, .05, 0, 0, .02, iron);
          for (const sx of [-1, 1]) for (const sy of [-1, 1]) T.box(.035, .035, .03, sx * .07, sy * .18, .05, cc('#6d6a78'));
          T.beam(0, -.1, .04, 0, -.06, .24, .06, .06, iron);
          T.add(new THREE.CylinderGeometry(.04, .045, .62, 8), 0, .1, .26, .4, 0, 0, 1, 1, 1, wood);
          T.add(new THREE.TorusGeometry(.085, .022, 6, 14), 0, .02, .27, -1.171, 0, 0, 1, 1, 1, iron);
          T.add(new THREE.CylinderGeometry(.062, .062, .12, 8), 0, .26, .34, .4, 0, 0, 1, 1, 1, cloth);
          T.add(new THREE.CylinderGeometry(.105, .06, .15, 10), 0, .39, .37, .4, 0, 0, 1, 1, 1, bowl);
          T.add(new THREE.CylinderGeometry(.085, .085, .02, 10), 0, .46, .39, .4, 0, 0, 1, 1, 1, coal);
          const K = acc();
          K.add(new THREE.TorusGeometry(.14, .036, 8, 18), 0, .32, 0);
          for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * Math.PI * 2 / 3; K.add(new THREE.TorusGeometry(.055, .028, 6, 12), Math.cos(a) * .2, .32 + Math.sin(a) * .2, 0); }
          K.add(new THREE.CylinderGeometry(.034, .034, .56, 8), 0, -.1, 0);
          K.add(new THREE.TorusGeometry(.046, .018, 6, 10), 0, .14, 0, Math.PI / 2, 0, 0).add(new THREE.TorusGeometry(.046, .018, 6, 10), 0, .06, 0, Math.PI / 2, 0, 0).add(new THREE.TorusGeometry(.046, .018, 6, 10), 0, -.3, 0, Math.PI / 2, 0, 0);
          K.box(.11, .05, .045, .08, -.38, 0).box(.14, .05, .045, .09, -.29, 0).box(.1, .05, .045, .07, -.2, 0);
          K.add(new THREE.SphereGeometry(.04, 8, 6), 0, -.39, 0);
          return {
            torch: own(T.build()), key: own(K.build()), gem: own(new THREE.SphereGeometry(.058, 12, 10).translate(0, .32, 0))
          };
        })();

        const sky = new THREE.Group(); scene.add(sky);
        {
          const sp = [];
          for (let i = 0; i < 650; i++) { const a = Math.random() * TAU, e = Math.asin(rnd(.12, 1)), r = 150; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
          const sg = own(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
          sky.add(new THREE.Points(sg, own(new THREE.PointsMaterial({ color: 0xe6e0ff, size: 1.7, sizeAttenuation: false, fog: false, transparent: true, opacity: .9 }))));
          const halo = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: glowT, color: 0x8f96ff, opacity: .5, fog: false, blending: THREE.AdditiveBlending, depthWrite: false })));
          halo.position.set(-60, 92, -72); halo.scale.setScalar(60); sky.add(halo);
          const moon = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: moonT, fog: false, depthWrite: false })));
          moon.position.set(-60, 92, -72); moon.scale.setScalar(16); sky.add(moon);
        }

        const fx = particles(THREE, own, 520, glowT, true); scene.add(fx.obj);

        const portal = new THREE.Group(); scene.add(portal);
        const ringM = own(new THREE.MeshStandardMaterial({ color: 0x2b2250, emissive: 0x6a4cff, emissiveIntensity: .5, roughness: .4, metalness: .3 }));
        const discM = own(new THREE.MeshBasicMaterial({ map: swirlT, color: 0x6a4cff, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
        const pRing = new THREE.Mesh(own(new THREE.TorusGeometry(1.2, .13, 10, 40)), ringM); pRing.position.y = 1.55; portal.add(pRing);
        const disc = new THREE.Mesh(own(new THREE.CircleGeometry(1.1, 40)), discM); disc.position.y = 1.55; portal.add(disc);
        const bxu = (sx, sy, sz) => {
          const g = new THREE.BoxGeometry(sx, sy, sz), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
          for (let i = 0; i < p.count; i++) {
            const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
            uv.setXY(i, (ax > .5 ? p.getZ(i) : p.getX(i)) * .5, (ay > .5 ? p.getZ(i) : p.getY(i)) * .5);
          }
          return own(g);
        };
        const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; portal.add(m); return m; };
        for (const sx of [-1, 1]) {
          part(bxu(.72, .32, .72), stoneP, sx * 1.55, .16, 0); part(bxu(.46, 2.5, .46), stoneP, sx * 1.55, 1.57, 0); part(bxu(.68, .28, .68), stoneP, sx * 1.55, 3.0, 0);
        }
        part(bxu(3.7, .45, .62), stoneP, 0, 3.15, 0); part(bxu(4.1, .14, .82), stoneP, 0, 3.46, 0); part(bxu(.5, .6, .68), stoneP, 0, 3.17, .0);
        for (const x of [-1.6, -.8, 0, .8, 1.6]) part(bxu(.52, .24, .52), stoneP, x, 3.66, 0);
        part(own(new THREE.CylinderGeometry(1.7, 1.9, .14, 28)), stoneP, 0, .07, .35);
        const floorRing = part(own(new THREE.RingGeometry(1.3, 1.46, 40)), ringM, 0, .16, .35); floorRing.rotation.x = -Math.PI / 2; floorRing.castShadow = false;
        part(own(new THREE.TorusGeometry(1.46, .08, 8, 40)), stoneP, 0, 1.55, -.02);
        const runes = new THREE.Group(); runes.position.y = 1.55; portal.add(runes);
        { const rg = own(new THREE.BoxGeometry(.07, .15, .05)); for (let i = 0; i < 12; i++) { const r = new THREE.Mesh(rg, ringM), a = i / 12 * TAU; r.position.set(Math.cos(a) * 1.6, Math.sin(a) * 1.6, .04); r.rotation.z = a + Math.PI / 2; runes.add(r); } }
        const sockG = own(new THREE.CylinderGeometry(.16, .16, .06, 14).rotateX(Math.PI / 2));
        for (const x of [-.5, 0, .5]) part(sockG, ironM, x, 3.15, .31);
        const orbG = own(new THREE.SphereGeometry(.11, 12, 10));
        const orbOffM = own(new THREE.MeshStandardMaterial({ color: 0x3a3550, roughness: .4 }));
        const orbOnM = own(new THREE.MeshStandardMaterial({ color: 0xffc23d, emissive: 0xffa000, emissiveIntensity: 1.2 }));
        const orbs = [-.5, 0, .5].map(x => { const o = new THREE.Mesh(orbG, orbOffM); o.position.set(x, 3.15, .32); portal.add(o); return o; });

        const hud = el('div', 'hud', wrap, `<div class="pill"><span>Maze</span><b class="lv">1/3</b></div><div class="pill">${KEY_SVG.repeat(3)}</div><div class="pill"><span>Time</span><b class="tm">0.0 s</b></div>`);
        const lvEl = hud.querySelector('.lv'), tmEl = hud.querySelector('.tm'), keyEls = hud.querySelectorAll('.key');
        const MS = 170, dpr = Math.min(2, window.devicePixelRatio || 1), mapC = el('canvas', 'map', wrap), mctx = mapC.getContext('2d');
        mapC.width = mapC.height = MS * dpr;
        const mapBtn = el('button', 'mapbtn', wrap, 'Map');
        const msg = el('div', 'msg', wrap), hint = el('div', 'hint', wrap, 'Click the view for mouse-look');
        el('div', 'dot', wrap);
        const flashEl = el('div', 'flash', wrap);
        const pad = el('div', 'pad', wrap, `<button data-d="f" aria-label="Forward">${ARW('M6 15l6-6 6 6')}</button><button data-d="l" aria-label="Turn left">${ARW('M15 6l-6 6 6 6')}</button><button data-d="b" aria-label="Back">${ARW('M6 9l6 6 6-6')}</button><button data-d="r" aria-label="Turn right">${ARW('M9 6l6 6-6 6')}</button>`);
        const padS = { f: 0, b: 0, l: 0, r: 0 };

        let lv = null, level = 0, state = 'ready', times = [0, 0, 0], levelT = 0, keysGot = 0, mapOn = true, locked = false, touch = false;
        let time = 0, lightT = 0, lastSec = -1, lastTm = '', yaw = 0, pitch = 0, turnV = 0, vx = 0, vz = 0, bob = 0, bobAmp = 0, drag = null;
        const pos = { x: 0, z: 0 };

        function cellAt(x, z) { const n = lv.n; return clamp(Math.floor(z / P), 0, n - 1) * n + clamp(Math.floor(x / P), 0, n - 1); }
        function buildLevel(i) {
          if (lv) { scene.remove(lv.group); lv.geos.forEach(g => g.dispose()); }
          level = i; levelT = 0; keysGot = 0; fx.clear();
          const n = SIZES[i], m = mazeLayout(n, Math.random), group = new THREE.Group(), geos = [];
          const cx = c => (c % n) * P + T + S / 2, cz = c => ((c / n) | 0) * P + T + S / 2;
          const wg = wallGeometry(THREE, m); geos.push(wg);
          group.add(new THREE.Mesh(wg, wallM));
          const L = n * P + T, fg = new THREE.PlaneGeometry(L + 2, L + 2); geos.push(fg);
          flagT.repeat.set((L + 2) / 2, (L + 2) / 2);
          const floor = new THREE.Mesh(fg, floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(L / 2, 0, L / 2); group.add(floor);

          const torches = [], want = Math.round(n * n * .24), used = new Set();
          for (const c of [0, ...shuffle([...Array(n * n).keys()])]) {
            if (torches.length >= want) break;
            if (used.has(c) || c === m.exit) continue;
            const x = c % n, y = (c / n) | 0, sides = D4.filter(([dx, dy]) => !m.open(x, y, dx, dy));
            if (!sides.length) continue;
            used.add(c);
            const [dx, dy] = sides[(Math.random() * sides.length) | 0];
            const tx = cx(c) + dx * (S / 2 - .05), tz = cz(c) + dy * (S / 2 - .05);
            const t = new THREE.Group(); t.position.set(tx, 2.15, tz); t.rotation.y = Math.atan2(-dx, -dy);
            t.add(new THREE.Mesh(G.torch, torchM));
            const fl = new THREE.Sprite(flameM); fl.position.set(0, .56, .4); t.add(fl);
            const mid = new THREE.Sprite(flameMidM); mid.position.set(0, .45, .39); mid.center.set(.5, .1); t.add(mid);
            const core = new THREE.Sprite(flameCoreM); core.position.set(0, .45, .39); core.center.set(.5, .1); t.add(core);
            group.add(t);
            torches.push({ c, fl, mid, core, x: tx - dx * .55, z: tz - dy * .55, fx: tx - dx * .25, fz: tz - dy * .25, ph: Math.random() * 20, s: 0 });
          }
          const keyObjs = m.keys.map(c => {
            const k = new THREE.Group(); k.position.set(cx(c), 1.1, cz(c));
            const kb = new THREE.Mesh(G.key, goldM), gem = new THREE.Mesh(G.gem, gemM); kb.rotation.z = gem.rotation.z = .45; k.add(kb, gem);
            const gl = new THREE.Sprite(keyGlowM); gl.scale.setScalar(1.5); k.add(gl);
            group.add(k);
            return { c, obj: k, got: false, x: cx(c), z: cz(c), ph: Math.random() * TAU };
          });
          const e = m.exit, [ox, oy] = D4.find(([dx, dy]) => m.open(e % n, (e / n) | 0, dx, dy));
          portal.position.set(cx(e) - ox * (S / 2 - .55), 0, cz(e) - oy * (S / 2 - .55));
          portal.rotation.y = Math.atan2(ox, oy);
          pLight.position.set(cx(e) - ox * .6, 1.8, cz(e) - oy * .6);
          ringM.emissive.setHex(0x6a4cff); ringM.emissiveIntensity = .5; discM.color.setHex(0x6a4cff); discM.opacity = .22; pLight.color.setHex(0x7b5cff); pLight.intensity = .9;
          orbs.forEach(o => { o.material = orbOffM; });
          const [sx, sy] = D4.find(([dx, dy]) => m.open(0, 0, dx, dy));
          pos.x = cx(0); pos.z = cz(0); yaw = Math.atan2(-sx, -sy); pitch = 0; vx = vz = 0; turnV = 0;
          scene.add(group);
          lv = { n, m, group, geos, torches, keyObjs, L, explored: new Uint8Array(n * n), dist: new Int16Array(n * n), lastCell: -1, ex: cx(e), ez: cz(e) };
          lv.explored[0] = 1;
          lvEl.textContent = `${i + 1}/3`;
          keyEls.forEach(k => k.classList.remove('on'));
          assignLights();
        }
        function bfsFrom(c) {
          const n = lv.n, d = lv.dist, m = lv.m, q = [c];
          d.fill(999); d[c] = 0;
          for (let i = 0; i < q.length; i++) {
            const u = q[i], x = u % n, y = (u / n) | 0;
            for (const [dx, dy] of D4) if (m.open(x, y, dx, dy)) { const v = u + dy * n + dx; if (d[v] === 999) { d[v] = d[u] + 1; q.push(v); } }
          }
        }
        function assignLights() {
          const c = cellAt(pos.x, pos.z);
          if (c !== lv.lastCell) { lv.lastCell = c; bfsFrom(c); }
          for (const t of lv.torches) t.s = lv.dist[t.c] * 5 + Math.hypot(t.x - pos.x, t.z - pos.z);
          const best = lv.torches.slice().sort((a, b) => a.s - b.s);
          lights.forEach((l, i) => { const t = best[i] && best[i].s < 32 ? best[i] : null; l.userData.t = t; if (t) l.position.set(t.x, 2.6, t.z); else l.intensity = 0; });
        }
        const flick = (ph, t) => .82 + .1 * Math.sin(t * 11 + ph) + .08 * Math.sin(t * 23.7 + ph * 3.1);
        function burst(x, y, z, hex, n, sp) {
          const [r, g, b] = hexRGB(hex);
          for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = rnd(-1, 1), v = rnd(.5, 1) * sp, q = Math.sqrt(1 - u * u); fx.emit(x, y, z, Math.cos(a) * q * v, u * v + 1, Math.sin(a) * q * v, rnd(.5, 1.1), r, g, b, rnd(.12, .22), .02, 1, 2.5, 2); }
        }
        function say(t) { msg.textContent = t; msg.classList.remove('show'); void msg.offsetWidth; msg.classList.add('show'); }
        const total = () => times.slice(0, level).reduce((a, b) => a + b, 0) + levelT;
        function unlock() { if (locked && document.exitPointerLock) document.exitPointerLock(); }
        function collect(k) {
          k.got = true; lv.group.remove(k.obj); keysGot++;
          api.sfx('good'); burst(k.x, 1.1, k.z, 0xffc23d, 46, 3);
          keyEls[keysGot - 1].classList.add('on'); orbs[keysGot - 1].material = orbOnM;
          if (keysGot === 3) {
            ringM.emissive.setHex(0x3fe0ff); ringM.emissiveIntensity = 1.5; discM.color.setHex(0x52e6ff); discM.opacity = .95; pLight.color.setHex(0x52e6ff); pLight.intensity = 2.2;
            api.sfx('pop'); say('Portal unlocked! Find the exit');
          } else say(`Key ${keysGot} of 3`);
        }
        function levelDone() {
          state = 'between'; times[level] = levelT; unlock(); api.sfx('win');
          flashEl.classList.remove('on'); void flashEl.offsetWidth; flashEl.classList.add('on');
          if (level < 2) {
            api.overlay({
              kicker: `Maze ${level + 1} of 3 cleared`, title: 'Escaped!',
              text: `Next up: a bigger ${SIZES[level + 1]} × ${SIZES[level + 1]} maze. Keys hide in dead ends.`,
              stats: [['This maze', fmtS(levelT)], ['Total', fmtS(total())]],
              button: 'Next maze', onAction: () => { buildLevel(level + 1); state = 'play'; say('Find 3 keys'); }
            });
          } else {
            const sc = Math.max(1, Math.round(total())), isBest = api.submit(sc);
            api.score(sc);
            api.overlay({
              kicker: isBest ? 'New best!' : 'You escaped', title: 'Maze master', text: 'All three mazes cleared. Can you find the keys faster?',
              stats: [['Total', sc + ' s'], ['Maze 1', fmtS(times[0])], ['Maze 2', fmtS(times[1])], ['Maze 3', fmtS(times[2])]],
              button: 'Play again', onAction: () => { times = [0, 0, 0]; lastSec = -1; buildLevel(0); state = 'play'; say('Find 3 keys'); }
            });
          }
        }

        function setTouch() { if (touch) return; touch = true; wrap.classList.add('touch'); hint.textContent = 'Drag the view to look around'; }
        if (window.matchMedia && matchMedia('(pointer: coarse)').matches) setTouch();
        function look(dx, dy) { if (state !== 'play') return; yaw -= dx * .0023; pitch = clamp(pitch - dy * .0023, -1.1, 1.1); }
        function toggleMap() { mapOn = !mapOn; mapC.hidden = !mapOn; mapBtn.textContent = mapOn ? 'Map' : 'Map off'; api.sfx('tick'); }
        pad.querySelectorAll('button').forEach(b => {
          const d = b.dataset.d, off = () => { padS[d] = 0; b.classList.remove('on'); };
          api.on(b, 'pointerdown', e => { e.preventDefault(); setTouch(); padS[d] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (er) {   } });
          api.on(b, 'pointerup', off); api.on(b, 'pointercancel', off); api.on(b, 'lostpointercapture', off);
        });
        api.on(mapBtn, 'pointerdown', e => { e.preventDefault(); toggleMap(); });
        api.on(window, 'keydown', e => { if (e.code === 'KeyM' && !e.repeat) toggleMap(); });
        api.on(canvas, 'pointerdown', e => {
          if (e.pointerType === 'touch') setTouch();
          else if (state === 'play' && !locked && canvas.requestPointerLock) {
            try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (er) {   }
          }
          drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
        });
        api.on(window, 'pointermove', e => {
          if (locked) { look(e.movementX || 0, e.movementY || 0); return; }
          if (drag && e.pointerId === drag.id) { const k = e.pointerType === 'touch' ? 1.5 : 1; look((e.clientX - drag.x) * k, (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY; }
        });
        const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
        api.on(window, 'pointerup', endDrag); api.on(window, 'pointercancel', endDrag);
        api.on(document, 'pointerlockchange', () => { locked = document.pointerLockElement === canvas; });
        api.on(document, 'pointerlockerror', () => { hint.textContent = 'Drag the view to look around'; });

        function move(dt) {
          const k = c => keys.has(c);
          const fwd = (k('KeyW') || k('ArrowUp') || padS.f ? 1 : 0) - (k('KeyS') || k('ArrowDown') || padS.b ? 1 : 0);
          let turn = (k('ArrowRight') || padS.r ? 1 : 0) - (k('ArrowLeft') || padS.l ? 1 : 0), strafe = (k('KeyE') ? 1 : 0) - (k('KeyQ') ? 1 : 0);
          const ad = (k('KeyD') ? 1 : 0) - (k('KeyA') ? 1 : 0);
          if (locked) strafe += ad; else turn += ad;
          turnV = damp(turnV, clamp(turn, -1, 1) * 2.5, 16, dt); yaw -= turnV * dt;
          strafe = clamp(strafe, -1, 1);
          const sx = -Math.sin(yaw), sz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
          let mx = sx * fwd + rx * strafe, mz = sz * fwd + rz * strafe;
          const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
          vx = damp(vx, mx * 4.6, 13, dt); vz = damp(vz, mz * 4.6, 13, dt);
          const ox = pos.x, oz = pos.z;
          pos.x += vx * dt; pos.z += vz * dt; mazeCollide(lv.m, pos);
          const moved = Math.hypot(pos.x - ox, pos.z - oz);
          bob += moved * 1.5; bobAmp = damp(bobAmp, dt > 0 && moved / dt > .6 ? 1 : 0, 8, dt);
          lv.explored[cellAt(pos.x, pos.z)] = 1;
          for (const kk of lv.keyObjs) if (!kk.got && Math.hypot(kk.x - pos.x, kk.z - pos.z) < 1.05) collect(kk);
          if (keysGot === 3 && Math.hypot(portal.position.x - pos.x, portal.position.z - pos.z) < 1.6) levelDone();
        }

        function drawMap() {
          const g = mctx, n = lv.n, m = lv.m, ex = lv.explored, pd = 9, sc = (MS - pd * 2) / lv.L, X = v => pd + v * sc;
          g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, MS, MS);
          g.fillStyle = 'rgba(255,205,140,.3)';
          for (let c = 0; c < n * n; c++) {
            if (!ex[c]) continue;
            const x = c % n, y = (c / n) | 0, x0 = x * P + T, z0 = y * P + T;
            g.fillRect(X(x0), X(z0), S * sc, S * sc);
            if (m.open(x, y, 1, 0)) g.fillRect(X(x0 + S), X(z0), T * sc, S * sc);
            if (m.open(x, y, 0, 1)) g.fillRect(X(x0), X(z0 + S), S * sc, T * sc);
            if (m.open(x, y, -1, 0) && !ex[c - 1]) g.fillRect(X(x0 - T), X(z0), T * sc, S * sc);
            if (m.open(x, y, 0, -1) && !ex[c - n]) g.fillRect(X(x0), X(z0 - T), S * sc, T * sc);
          }
          g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = n > 11 ? 1.6 : 2; g.lineCap = 'round'; g.beginPath();
          for (let c = 0; c < n * n; c++) {
            if (!ex[c]) continue;
            const x = c % n, y = (c / n) | 0, x0 = x * P + T / 2, z0 = y * P + T / 2, x1 = x0 + P, z1 = z0 + P;
            if (!m.open(x, y, 1, 0)) { g.moveTo(X(x1), X(z0)); g.lineTo(X(x1), X(z1)); }
            if (!m.open(x, y, -1, 0)) { g.moveTo(X(x0), X(z0)); g.lineTo(X(x0), X(z1)); }
            if (!m.open(x, y, 0, 1)) { g.moveTo(X(x0), X(z1)); g.lineTo(X(x1), X(z1)); }
            if (!m.open(x, y, 0, -1)) { g.moveTo(X(x0), X(z0)); g.lineTo(X(x1), X(z0)); }
          }
          g.stroke();
          for (const k of lv.keyObjs) if (!k.got && ex[k.c]) { g.fillStyle = '#ffc23d'; g.beginPath(); g.arc(X(k.x), X(k.z), 3.6, 0, TAU); g.fill(); }
          if (ex[m.exit]) { g.strokeStyle = keysGot === 3 ? '#52e6ff' : '#8f7bff'; g.lineWidth = 2.5; g.beginPath(); g.arc(X(lv.ex), X(lv.ez), 4.5, 0, TAU); g.stroke(); }
          g.save(); g.translate(X(pos.x), X(pos.z)); g.rotate(-yaw);
          const fov = g.createRadialGradient(0, 0, 0, 0, 0, 22); fov.addColorStop(0, 'rgba(255,255,255,.35)'); fov.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = fov; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 22, -Math.PI / 2 - .6, -Math.PI / 2 + .6); g.closePath(); g.fill();
          g.fillStyle = '#fff'; g.strokeStyle = '#6c5ce7'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(0, -6); g.lineTo(4.5, 4.5); g.lineTo(0, 2.5); g.lineTo(-4.5, 4.5); g.closePath(); g.fill(); g.stroke();
          g.restore();
        }

        function animate(dt) {
          lightT -= dt;
          if (lightT <= 0) { lightT = .15; assignLights(); }
          for (const t of lv.torches) {
            const f = flick(t.ph, time), w = Math.sin(time * 9 + t.ph * 2);
            t.fl.scale.set(1.9 * f, 2.2 * f, 1);
            t.mid.scale.set(.5 * (.92 + .1 * Math.sin(time * 17 + t.ph)), .98 * f + .08 * w, 1); t.mid.position.x = Math.sin(time * 7 + t.ph) * .014;
            t.core.scale.set(.27 * f, .62 * f + .05 * w, 1);
          }
          for (const l of lights) {
            const t = l.userData.t;
            if (!t) continue;
            l.intensity = 2.8 * flick(t.ph, time);
            if (Math.random() < dt * 6) fx.emit(t.fx + rnd(-.05, .05), 2.62, t.fz + rnd(-.05, .05), rnd(-.25, .25), rnd(.5, 1.1), rnd(-.25, .25), rnd(.7, 1.4), 1, rnd(.45, .7), .15, .08, .02, 1, -.15, .4);
          }
          for (const k of lv.keyObjs) {
            if (k.got) continue;
            k.obj.rotation.y += dt * 1.8; k.obj.position.y = 1.1 + Math.sin(time * 2.2 + k.ph) * .12;
            if (Math.random() < dt * 5) fx.emit(k.x + rnd(-.3, .3), .7 + Math.random() * .9, k.z + rnd(-.3, .3), 0, rnd(.2, .5), 0, rnd(.6, 1.1), 1, .8, .3, .1, .02, 1);
          }
          const open = keysGot === 3;
          disc.rotation.z -= dt * (open ? 2.4 : .5); runes.rotation.z += dt * (open ? .9 : .15);
          ringM.emissiveIntensity = (open ? 1.4 : .45) + Math.sin(time * 3) * (open ? .35 : .12);
          pLight.intensity = (open ? 2.2 : .8) + Math.sin(time * 3) * .25;
          if (Math.random() < dt * (open ? 40 : 5)) {
            const a = Math.random() * TAU, ry = portal.rotation.y, lx = Math.cos(a) * 1.2, ly = 1.55 + Math.sin(a) * 1.2;
            const [r, g, b] = open ? [.35, .9, 1] : [.5, .4, 1];
            fx.emit(portal.position.x + lx * Math.cos(ry), ly, portal.position.z - lx * Math.sin(ry), -Math.cos(a) * Math.cos(ry) * .9, -Math.sin(a) * .9, Math.cos(a) * Math.sin(ry) * .9, rnd(.8, 1.3), r, g, b, .14, .02, 1);
          }
          fx.mat.uniforms.scale.value = h * renderer.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360));
          fx.update(dt);
        }

        buildLevel(0);
        api.score(0);
        api.overlay({
          kicker: '3D', title: 'Maze Escape 3D',
          text: 'Find the 3 golden keys hidden in dead ends, then step through the glowing portal. Three mazes, each bigger than the last. Lowest total time wins.',
          button: 'Play', onAction: () => { state = 'play'; say('Find 3 keys'); }
        });

        api.loop(dt => {
          time += dt;
          if (state === 'play') { levelT += dt; move(dt); }
          else { vx = vz = 0; bobAmp = damp(bobAmp, 0, 8, dt); }
          animate(dt);
          cam.position.set(pos.x, EYE - Math.abs(Math.sin(bob)) * .07 * bobAmp + .035 * bobAmp, pos.z);
          cam.rotation.set(pitch, yaw, Math.sin(bob) * .008 * bobAmp);
          lantern.position.copy(cam.position); sky.position.copy(cam.position);
          const tt = fmtS(total());
          if (tt !== lastTm) { lastTm = tt; tmEl.textContent = tt; }
          const sec = Math.floor(total());
          if (state === 'play' && sec !== lastSec) { lastSec = sec; api.score(sec); }
          const hv = locked || touch || state !== 'play';
          if (hint.hidden !== hv) hint.hidden = hv;
          if (mapOn) drawMap();
          renderer.render(scene, cam);
        });

        return () => {
          if (document.pointerLockElement === canvas && document.exitPointerLock) document.exitPointerLock();
          if (lv) lv.geos.forEach(g => g.dispose());
          K.dispose();
        };
      }
    }
  });
})();

