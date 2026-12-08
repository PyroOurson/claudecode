(() => {
  'use strict';
function bgHost(api, root, want, fn) {
  let w = null, iv = 0, last = 0, raf = 0, dead = false;
  const stop = () => { if (w) { try { w.terminate(); } catch (e) {} w = null; } if (iv) { clearInterval(iv); iv = 0; } };
  const tick = () => {
    if (dead) return;
    if (!root.isConnected) { dead = true; stop(); return; }
    const now = performance.now();
    if (!document.hidden || now - raf < 250 || !want()) { last = now; return; }
    let dt = Math.min(1, (now - last) / 1000);
    last = now;
    while (dt > 1e-6) { const d = Math.min(.05, dt); dt -= d; fn(d, now); }
  };
  const start = () => {
    stop(); last = performance.now();
    try { const u = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},33)'], { type: 'text/javascript' })); w = new Worker(u); URL.revokeObjectURL(u); w.onmessage = tick; w.onerror = () => { w = null; if (!iv && !dead) iv = setInterval(tick, 250); }; }
    catch (e) { w = null; iv = setInterval(tick, 250); }
  };
  api.loop(() => { raf = performance.now(); });
  api.on(document, 'visibilitychange', () => { if (dead) return; if (document.hidden && want()) start(); else stop(); });
  return () => { dead = true; stop(); };
}
{
const BK_ID = 'bonk';
const PH = (() => {
  const SLOP = .3, BETA = .2, BMAX = 100, BTHR = 90, ITER = 10;
  let UID = 1;
  let SI = 0;

  function area(p) {
    let s = 0;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }
    return s / 2;
  }

  function body(o) {
    const b = {
      id: UID++, kind: o.kind || 0, x: o.x || 0, y: o.y || 0, a: o.a || 0, vx: 0, vy: 0, w: 0,
      r: o.r || 0, e: o.e == null ? .3 : o.e, f: o.f == null ? .4 : o.f,
      cat: o.cat == null ? 1 : o.cat, mask: o.mask == null ? 0xffff : o.mask,
      sensor: !!o.sensor, dth: !!o.dth, damp: o.damp || 0, adamp: o.adamp || 0, gs: o.gs == null ? 1 : o.gs,
      im: 0, ii: 0, im0: 0, ii0: 0, mv: o.mv || null, data: o.data || null, touch: -9, tnx: 0, tny: 0,
      lp: null, ln: null, wv: null, wn: null, fixedRot: !!o.fixedRot, dead: false, ax0: 0, ay0: 0, aa0: 0,
      x0: 0, y0: 0, a0: 0, box: [0, 0, 0, 0], im1: 0
    };
    if (o.pts) {
      let pts = o.pts.map(p => [p[0], p[1]]);
      if (area(pts) < 0) pts.reverse();
      const A = area(pts);
      if (b.kind === 2) {
        let cx = 0, cy = 0;
        for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], c = p[0] * q[1] - q[0] * p[1]; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; }
        cx /= 6 * A; cy /= 6 * A;
        pts = pts.map(p => [p[0] - cx, p[1] - cy]);
        const cs = Math.cos(b.a), sn = Math.sin(b.a);
        b.x += cx * cs - cy * sn; b.y += cx * sn + cy * cs;
        let num = 0, den = 0;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], q = pts[(i + 1) % pts.length], c = Math.abs(p[0] * q[1] - q[0] * p[1]);
          num += c * (p[0] * p[0] + p[0] * q[0] + q[0] * q[0] + p[1] * p[1] + p[1] * q[1] + q[1] * q[1]);
          den += c;
        }
        const d = o.density == null ? 1 : o.density, m = d * A;
        b.im = 1 / m; b.ii = b.fixedRot ? 0 : 1 / (d * num / 12);
      }
      b.lp = pts.map(p => ({ x: p[0], y: p[1] }));
      b.ln = pts.map((p, i) => { const q = pts[(i + 1) % pts.length], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return { x: dy / l, y: -dx / l }; });
      b.wv = b.lp.map(() => ({ x: 0, y: 0 }));
      b.wn = b.ln.map(() => ({ x: 0, y: 0 }));
    } else if (b.kind === 2) {
      const d = o.density == null ? 1 : o.density, m = d * Math.PI * b.r * b.r;
      b.im = 1 / m; b.ii = b.fixedRot ? 0 : 2 / (m * b.r * b.r);
    }
    b.im0 = b.im; b.ii0 = b.ii;
    xform(b);
    return b;
  }

  function xform(b) {
    if (b.r && !b.lp) { b.box[0] = b.x - b.r; b.box[1] = b.y - b.r; b.box[2] = b.x + b.r; b.box[3] = b.y + b.r; return; }
    const c = Math.cos(b.a), s = Math.sin(b.a);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < b.lp.length; i++) {
      const p = b.lp[i], v = b.wv[i], n = b.ln[i], m = b.wn[i];
      v.x = b.x + c * p.x - s * p.y; v.y = b.y + s * p.x + c * p.y;
      m.x = c * n.x - s * n.y; m.y = s * n.x + c * n.y;
      if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y;
    }
    b.box[0] = x0; b.box[1] = y0; b.box[2] = x1; b.box[3] = y1;
  }

  function circCirc(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y, rr = A.r + B.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return null;
    const d = Math.sqrt(d2), nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : -1;
    return { nx, ny, pts: [{ x: A.x + nx * A.r, y: A.y + ny * A.r, pen: rr - d, id: 0 }] };
  }

  function circPoly(C, P) {
    const cx = C.x, cy = C.y, r = C.r, wv = P.wv, wn = P.wn, n = wv.length;
    let best = -1e9, bi = 0;
    for (let i = 0; i < n; i++) {
      const s = wn[i].x * (cx - wv[i].x) + wn[i].y * (cy - wv[i].y);
      if (s > r) return null;
      if (s > best) { best = s; bi = i; }
    }
    const v1 = wv[bi], v2 = wv[(bi + 1) % n];
    const ex = v2.x - v1.x, ey = v2.y - v1.y;
    const u1 = (cx - v1.x) * ex + (cy - v1.y) * ey, u2 = -((cx - v2.x) * ex + (cy - v2.y) * ey);
    let nx, ny, pen, px, py;
    if (best > 1e-6 && (u1 <= 0 || u2 <= 0)) {
      const v = u1 <= 0 ? v1 : v2, dx = cx - v.x, dy = cy - v.y, d = Math.hypot(dx, dy);
      if (d > r) return null;
      nx = d > 1e-6 ? dx / d : wn[bi].x; ny = d > 1e-6 ? dy / d : wn[bi].y;
      pen = r - d; px = v.x; py = v.y;
    } else {
      nx = wn[bi].x; ny = wn[bi].y; pen = r - best;
      px = cx - nx * best; py = cy - ny * best;
    }
    return { nx: -nx, ny: -ny, pts: [{ x: px, y: py, pen, id: bi }] };
  }

  function sepEdge(A, B) {
    let best = -1e9;
    const av = A.wv, an = A.wn, bv = B.wv;
    for (let i = 0; i < av.length; i++) {
      const nx = an[i].x, ny = an[i].y, vx = av[i].x, vy = av[i].y;
      let s = 1e9;
      for (let j = 0; j < bv.length; j++) { const d = nx * (bv[j].x - vx) + ny * (bv[j].y - vy); if (d < s) s = d; }
      if (s > best) { best = s; SI = i; }
    }
    return best;
  }

  function polyPoly(A, B) {
    const sa = sepEdge(A, B), ia = SI;
    if (sa > 0) return null;
    const sb = sepEdge(B, A), ib = SI;
    if (sb > 0) return null;
    let R, I, ri, flip;
    if (sb > sa + .0005) { R = B; I = A; ri = ib; flip = true; } else { R = A; I = B; ri = ia; flip = false; }
    const rn = R.wn[ri];
    let ii = 0, md = 1e9;
    for (let i = 0; i < I.wn.length; i++) { const d = rn.x * I.wn[i].x + rn.y * I.wn[i].y; if (d < md) { md = d; ii = i; } }
    const p1 = I.wv[ii], p2 = I.wv[(ii + 1) % I.wv.length];
    const r1 = R.wv[ri], r2 = R.wv[(ri + 1) % R.wv.length];
    let tx = r2.x - r1.x, ty = r2.y - r1.y;
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    let q1 = { x: p1.x, y: p1.y }, q2 = { x: p2.x, y: p2.y };
    const o1 = tx * r1.x + ty * r1.y, o2 = tx * r2.x + ty * r2.y;
    let d1 = tx * q1.x + ty * q1.y - o1, d2 = tx * q2.x + ty * q2.y - o1;
    if (d1 < 0 && d2 < 0) return null;
    if (d1 < 0) { const k = d1 / (d1 - d2); q1 = { x: q1.x + (q2.x - q1.x) * k, y: q1.y + (q2.y - q1.y) * k }; }
    else if (d2 < 0) { const k = d2 / (d2 - d1); q2 = { x: q2.x + (q1.x - q2.x) * k, y: q2.y + (q1.y - q2.y) * k }; }
    d1 = tx * q1.x + ty * q1.y - o2; d2 = tx * q2.x + ty * q2.y - o2;
    if (d1 > 0 && d2 > 0) return null;
    if (d1 > 0) { const k = d1 / (d1 - d2); q1 = { x: q1.x + (q2.x - q1.x) * k, y: q1.y + (q2.y - q1.y) * k }; }
    else if (d2 > 0) { const k = d2 / (d2 - d1); q2 = { x: q2.x + (q1.x - q2.x) * k, y: q2.y + (q1.y - q2.y) * k }; }
    const pts = [];
    const s1 = rn.x * (q1.x - r1.x) + rn.y * (q1.y - r1.y), s2 = rn.x * (q2.x - r1.x) + rn.y * (q2.y - r1.y);
    if (s1 <= .01) pts.push({ x: q1.x, y: q1.y, pen: -s1, id: ri * 64 + ii * 8 + 1 });
    if (s2 <= .01) pts.push({ x: q2.x, y: q2.y, pen: -s2, id: ri * 64 + ii * 8 + 2 });
    if (!pts.length) return null;
    return flip ? { nx: -rn.x, ny: -rn.y, pts } : { nx: rn.x, ny: rn.y, pts };
  }

  function collide(A, B) {
    if (A.lp) {
      if (B.lp) return polyPoly(A, B);
      const m = circPoly(B, A);
      if (m) { m.nx = -m.nx; m.ny = -m.ny; }
      return m;
    }
    return B.lp ? circPoly(A, B) : circCirc(A, B);
  }

  function World(o = {}) {
    const W = {
      bodies: [], joints: [], gx: 0, gy: o.gy == null ? 1000 : o.gy, t: 0, frame: 0,
      cache: new Map(), hits: [], touchHits: [], over: [], contacts: []
    };

    W.add = b => { W.bodies.push(b); return b; };
    W.remove = b => {
      const i = W.bodies.indexOf(b);
      if (i >= 0) W.bodies.splice(i, 1);
      b.dead = true;
      W.joints = W.joints.filter(j => j.a !== b && j.b !== b);
    };
    W.addJoint = j => { W.joints.push(j); return j; };
    W.removeJoint = j => { const i = W.joints.indexOf(j); if (i >= 0) W.joints.splice(i, 1); };

    function pairOk(A, B) {
      if (!(A.im || B.im)) return false;
      if (!((A.cat & B.mask) && (B.cat & A.mask))) return false;
      const a = A.box, b = B.box;
      return !(a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1]);
    }

    W.step = h => {
      const bs = W.bodies, n = bs.length;
      W.frame++;
      W.over = [];
      for (let i = 0; i < n; i++) {
        const b = bs[i];
        if (b.kind === 1 && b.mv) {
          const p = b.mv(W.t + h);
          b.vx = (p.x - b.x) / h; b.vy = (p.y - b.y) / h;
          let da = p.a - b.a; b.w = da / h;
          b.tx = p.x; b.ty = p.y; b.ta = p.a;
        } else if (b.kind === 2) {
          b.vy += W.gy * b.gs * h;
          if (b.damp) { const k = 1 / (1 + b.damp * h); b.vx *= k; b.vy *= k; }
          if (b.adamp) b.w *= 1 / (1 + b.adamp * h);
          if (b.pre) b.pre(b, h);
        }
      }
      const cons = [];
      for (let i = 0; i < n; i++) {
        const A = bs[i];
        for (let j = i + 1; j < n; j++) {
          const B = bs[j];
          if (!pairOk(A, B)) continue;
          const m = collide(A, B);
          if (!m) continue;
          if (A.sensor || B.sensor) { W.over.push(A.sensor ? { s: A, b: B } : { s: B, b: A }); continue; }
          cons.push({ A, B, m, key: A.id + ':' + B.id });
        }
      }
      const next = new Map();
      for (const c of cons) {
        const { A, B, m } = c;
        const nx = m.nx, ny = m.ny, tx = -ny, ty = nx;
        const mu = Math.sqrt(A.f * B.f), e = A.e * B.e;
        c.mu = mu;
        for (const p of m.pts) {
          p.rax = p.x - A.x; p.ray = p.y - A.y; p.rbx = p.x - B.x; p.rby = p.y - B.y;
          const rnA = p.rax * ny - p.ray * nx, rnB = p.rbx * ny - p.rby * nx;
          const rtA = p.rax * ty - p.ray * tx, rtB = p.rbx * ty - p.rby * tx;
          const k = A.im + B.im + A.ii * rnA * rnA + B.ii * rnB * rnB;
          const kt = A.im + B.im + A.ii * rtA * rtA + B.ii * rtB * rtB;
          p.mn = k > 0 ? 1 / k : 0; p.mt = kt > 0 ? 1 / kt : 0;
          const vax = A.vx - A.w * p.ray, vay = A.vy + A.w * p.rax, vbx = B.vx - B.w * p.rby, vby = B.vy + B.w * p.rbx;
          const vn = (vbx - vax) * nx + (vby - vay) * ny;
          p.bounce = vn < -BTHR ? -e * vn : 0;
          p.bias = Math.min(BMAX, Math.max(0, p.pen - SLOP) * BETA / h);
          const prev = W.cache.get(c.key + ':' + p.id);
          p.jn = prev ? prev[0] : 0; p.jt = prev ? prev[1] : 0;
          if (!prev && vn < -BTHR * .6) W.hits.push({ x: p.x, y: p.y, v: -vn, a: A, b: B });
          if (A.cat & 2) { A.touch = W.frame; A.tnx = -nx; A.tny = -ny; }
          if (B.cat & 2) { B.touch = W.frame; B.tnx = nx; B.tny = ny; }
          if (A.dth && B.cat & 2) B.dthHit = true;
          if (B.dth && A.cat & 2) A.dthHit = true;
          const jx = p.jn * nx + p.jt * tx, jy = p.jn * ny + p.jt * ty;
          A.vx -= A.im * jx; A.vy -= A.im * jy; A.w -= A.ii * (p.rax * jy - p.ray * jx);
          B.vx += B.im * jx; B.vy += B.im * jy; B.w += B.ii * (p.rbx * jy - p.rby * jx);
        }
      }
      for (const j of W.joints) if (j.pre) j.pre(j, h);
      for (let it = 0; it < ITER; it++) {
        for (const j of W.joints) j.solve(j, h);
        for (const c of cons) {
          const { A, B, m } = c, nx = m.nx, ny = m.ny, tx = -ny, ty = nx;
          for (const p of m.pts) {
            let vax = A.vx - A.w * p.ray, vay = A.vy + A.w * p.rax, vbx = B.vx - B.w * p.rby, vby = B.vy + B.w * p.rbx;
            const vt = (vbx - vax) * tx + (vby - vay) * ty;
            let dt = -vt * p.mt;
            const mx = c.mu * p.jn, jt0 = p.jt;
            p.jt = Math.max(-mx, Math.min(mx, jt0 + dt)); dt = p.jt - jt0;
            let jx = dt * tx, jy = dt * ty;
            A.vx -= A.im * jx; A.vy -= A.im * jy; A.w -= A.ii * (p.rax * jy - p.ray * jx);
            B.vx += B.im * jx; B.vy += B.im * jy; B.w += B.ii * (p.rbx * jy - p.rby * jx);
            vax = A.vx - A.w * p.ray; vay = A.vy + A.w * p.rax; vbx = B.vx - B.w * p.rby; vby = B.vy + B.w * p.rbx;
            const vn = (vbx - vax) * nx + (vby - vay) * ny;
            const target = Math.max(p.bias, p.bounce);
            let dn = (target - vn) * p.mn;
            const jn0 = p.jn;
            p.jn = Math.max(0, jn0 + dn); dn = p.jn - jn0;
            jx = dn * nx; jy = dn * ny;
            A.vx -= A.im * jx; A.vy -= A.im * jy; A.w -= A.ii * (p.rax * jy - p.ray * jx);
            B.vx += B.im * jx; B.vy += B.im * jy; B.w += B.ii * (p.rbx * jy - p.rby * jx);
          }
        }
      }
      for (const c of cons) for (const p of c.m.pts) next.set(c.key + ':' + p.id, [p.jn, p.jt]);
      W.cache = next;
      for (let i = 0; i < n; i++) {
        const b = bs[i];
        if (b.kind === 2) {
          b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
        } else if (b.kind === 1 && b.mv) {
          b.x = b.tx; b.y = b.ty; b.a = b.ta;
        }
        xform(b);
      }
      W.t += h;
    };

    W.ray = (x0, y0, dx, dy, maxT, ok) => {
      let best = null;
      for (const b of W.bodies) {
        if (ok && !ok(b)) continue;
        let t = null, nx = 0, ny = 0;
        if (b.lp) {
          const bx = b.box;
          if (bx[2] < Math.min(x0, x0 + dx * maxT) || bx[0] > Math.max(x0, x0 + dx * maxT) || bx[3] < Math.min(y0, y0 + dy * maxT) || bx[1] > Math.max(y0, y0 + dy * maxT)) continue;
          let lo = 0, hi = maxT, hitN = null, inside = true;
          for (let i = 0; i < b.wv.length; i++) {
            const n = b.wn[i], v = b.wv[i];
            const num = n.x * (v.x - x0) + n.y * (v.y - y0), den = n.x * dx + n.y * dy;
            if (Math.abs(den) < 1e-9) { if (num < 0) { inside = false; lo = 1e9; break; } continue; }
            const tt = num / den;
            if (den < 0) { if (tt > lo) { lo = tt; hitN = n; } }
            else if (tt < hi) hi = tt;
            if (lo > hi) break;
          }
          if (lo <= hi && lo < 1e8 && hitN) { t = lo; nx = hitN.x; ny = hitN.y; }
        } else {
          const fx = x0 - b.x, fy = y0 - b.y, a = dx * dx + dy * dy, bb = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - b.r * b.r;
          const disc = bb * bb - 4 * a * c;
          if (disc >= 0 && c > 0) {
            const tt = (-bb - Math.sqrt(disc)) / (2 * a);
            if (tt >= 0 && tt <= maxT) { t = tt; const px = x0 + dx * tt - b.x, py = y0 + dy * tt - b.y, l = Math.hypot(px, py) || 1; nx = px / l; ny = py / l; }
          }
        }
        if (t != null && t >= 0 && (!best || t < best.t)) best = { t, b, nx, ny, x: x0 + dx * t, y: y0 + dy * t };
      }
      return best;
    };

    W.pointIn = (x, y, ok) => {
      for (const b of W.bodies) {
        if (ok && !ok(b)) continue;
        if (x < b.box[0] || x > b.box[2] || y < b.box[1] || y > b.box[3]) continue;
        if (b.lp) {
          let inn = true;
          for (let i = 0; i < b.wv.length; i++) if (b.wn[i].x * (x - b.wv[i].x) + b.wn[i].y * (y - b.wv[i].y) > 0) { inn = false; break; }
          if (inn) return b;
        } else if ((x - b.x) ** 2 + (y - b.y) ** 2 <= b.r * b.r) return b;
      }
      return null;
    };
    return W;
  }

  function pin(a, b, wx, wy) {
    const A = a, B = b;
    const ca = Math.cos(A.a), sa = Math.sin(A.a), dx = wx - A.x, dy = wy - A.y;
    const la = { x: ca * dx + sa * dy, y: -sa * dx + ca * dy };
    let lb;
    if (B) { const cb = Math.cos(B.a), sb = Math.sin(B.a), ex = wx - B.x, ey = wy - B.y; lb = { x: cb * ex + sb * ey, y: -sb * ex + cb * ey }; }
    else lb = { x: wx, y: wy };
    return {
      a: A, b: B || null, la, lb, jx: 0, jy: 0,
      pre(j, h) {
        const a = j.a, b = j.b;
        const ca = Math.cos(a.a), sa = Math.sin(a.a);
        j.rax = ca * j.la.x - sa * j.la.y; j.ray = sa * j.la.x + ca * j.la.y;
        if (b) { const cb = Math.cos(b.a), sb = Math.sin(b.a); j.rbx = cb * j.lb.x - sb * j.lb.y; j.rby = sb * j.lb.x + cb * j.lb.y; }
        else { j.rbx = 0; j.rby = 0; }
        const bx = b ? b.x : 0, by = b ? b.y : 0, ibm = b ? b.im : 0, ibi = b ? b.ii : 0;
        const k11 = a.im + ibm + a.ii * j.ray * j.ray + ibi * j.rby * j.rby;
        const k12 = -a.ii * j.rax * j.ray - ibi * j.rbx * j.rby;
        const k22 = a.im + ibm + a.ii * j.rax * j.rax + ibi * j.rbx * j.rbx;
        const det = k11 * k22 - k12 * k12;
        j.i11 = det ? k22 / det : 0; j.i12 = det ? -k12 / det : 0; j.i22 = det ? k11 / det : 0;
        const px = (b ? b.x + j.rbx : j.lb.x) - (a.x + j.rax), py = (b ? b.y + j.rby : j.lb.y) - (a.y + j.ray);
        j.bx = px * .2 / h; j.by = py * .2 / h;
        void bx; void by;
        a.vx -= a.im * j.jx; a.vy -= a.im * j.jy; a.w -= a.ii * (j.rax * j.jy - j.ray * j.jx);
        if (b) { b.vx += b.im * j.jx; b.vy += b.im * j.jy; b.w += b.ii * (j.rbx * j.jy - j.rby * j.jx); }
      },
      solve(j) {
        const a = j.a, b = j.b;
        const vax = a.vx - a.w * j.ray, vay = a.vy + a.w * j.rax;
        const vbx = b ? b.vx - b.w * j.rby : 0, vby = b ? b.vy + b.w * j.rbx : 0;
        const cx = vbx - vax + j.bx, cy = vby - vay + j.by;
        const ix = -(j.i11 * cx + j.i12 * cy), iy = -(j.i12 * cx + j.i22 * cy);
        j.jx += ix; j.jy += iy;
        a.vx -= a.im * ix; a.vy -= a.im * iy; a.w -= a.ii * (j.rax * iy - j.ray * ix);
        if (b) { b.vx += b.im * ix; b.vy += b.im * iy; b.w += b.ii * (j.rbx * iy - j.rby * ix); }
      }
    };
  }

  function rope(a, la, b, lb, len) {
    return {
      a, b, la, lb, len, j: 0, rope: true,
      pre(j, h) {
        const a = j.a, b = j.b, ca = Math.cos(a.a), sa = Math.sin(a.a);
        j.rax = ca * j.la.x - sa * j.la.y; j.ray = sa * j.la.x + ca * j.la.y;
        if (b.kind === 0 && !b.mv) { j.rbx = 0; j.rby = 0; j.px = j.lb.x; j.py = j.lb.y; }
        else { const cb = Math.cos(b.a), sb = Math.sin(b.a); j.rbx = cb * j.lb.x - sb * j.lb.y; j.rby = sb * j.lb.x + cb * j.lb.y; j.px = b.x + j.rbx; j.py = b.y + j.rby; }
        const dx = j.px - (a.x + j.rax), dy = j.py - (a.y + j.ray), d = Math.hypot(dx, dy) || 1;
        j.nx = dx / d; j.ny = dy / d; j.d = d;
        const rnA = j.rax * j.ny - j.ray * j.nx, rnB = j.rbx * j.ny - j.rby * j.nx;
        const k = a.im + b.im + a.ii * rnA * rnA + b.ii * rnB * rnB;
        j.m = k ? 1 / k : 0;
        j.bias = Math.max(0, d - j.len) * .15 / h;
        j.slack = d < j.len;
        if (j.slack) { j.j = 0; return; }
        const ix = j.j * j.nx, iy = j.j * j.ny;
        a.vx += a.im * ix; a.vy += a.im * iy; a.w += a.ii * (j.rax * iy - j.ray * ix);
        b.vx -= b.im * ix; b.vy -= b.im * iy; b.w -= b.ii * (j.rbx * iy - j.rby * ix);
      },
      solve(j) {
        if (j.slack) return;
        const a = j.a, b = j.b;
        const vax = a.vx - a.w * j.ray, vay = a.vy + a.w * j.rax, vbx = b.vx - b.w * j.rby, vby = b.vy + b.w * j.rbx;
        const vn = (vax - vbx) * j.nx + (vay - vby) * j.ny;
        let d = -(vn - j.bias) * j.m;
        const j0 = j.j;
        j.j = Math.max(0, j0 + d); d = j.j - j0;
        const ix = d * j.nx, iy = d * j.ny;
        a.vx += a.im * ix; a.vy += a.im * iy; a.w += a.ii * (j.rax * iy - j.ray * ix);
        b.vx -= b.im * ix; b.vy -= b.im * iy; b.w -= b.ii * (j.rbx * iy - j.rby * ix);
      }
    };
  }

  function anchor(b, wx, wy) {
    if (b.kind === 0 && !b.mv) return { x: wx, y: wy };
    const c = Math.cos(b.a), s = Math.sin(b.a), dx = wx - b.x, dy = wy - b.y;
    return { x: c * dx + s * dy, y: -s * dx + c * dy };
  }

  return { body, World, pin, rope, xform, anchor };
})();

const PR = 14, BR = 22, MARGIN = 100;
const MODES = [
  { name: 'Classic', desc: 'Knock everyone else off the map. Last ball standing scores.' },
  { name: 'Arrows', desc: 'Aim with the mouse and shoot arrows that bonk your rivals away.' },
  { name: 'Grapple', desc: 'Throw a grappling hook at walls and rivals, swing and bonk.' },
  { name: 'Football', desc: 'Two teams, one big ball. Push it into the other goal.' }
];
const PAL = {
  sky: { bg: ['#6fb7ee', '#bfe3fb'], fill: '#7a5c3d', edge: '#3b2a1a', top: '#9bc76a' },
  dusk: { bg: ['#2b1f4f', '#8a4b8f'], fill: '#4b4570', edge: '#1b1633', top: '#b6a8f0' },
  night: { bg: ['#0f1a2e', '#264063'], fill: '#56677f', edge: '#0b1220', top: '#9fc3e8' },
  mint: { bg: ['#1f5f5b', '#58b9a5'], fill: '#2f7f74', edge: '#0e3a35', top: '#a8f0d4' },
  sand: { bg: ['#d99a4e', '#f6d79b'], fill: '#a8703a', edge: '#5c3414', top: '#f1c27d' },
  ice: { bg: ['#7fb2d8', '#e1f1fb'], fill: '#a9d3ea', edge: '#3d6c8c', top: '#f4fbff' },
  slate: { bg: ['#2a2d3a', '#4b5068'], fill: '#6b708a', edge: '#171926', top: '#c9cde6' },
  grass: { bg: ['#4aa0d8', '#a6dcef'], fill: '#6d4c2f', edge: '#2d1d10', top: '#58b84a' },
  fire: { bg: ['#3a0f10', '#b3401e'], fill: '#5d3a33', edge: '#200808', top: '#ff9a52' },
  pitch: { bg: ['#1f7a3a', '#2fa04d'], fill: '#3c4a5c', edge: '#141b24', top: '#cfe1f2' }
};
const rc = (x, y, w, h, a, o) => Object.assign({ x, y, a: a || 0, w, h, pts: [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], t: 's' }, o || {});
const pg = (x, y, pts, o) => Object.assign({ x, y, a: 0, pts, t: 's' }, o || {});
const ci = (x, y, r, o) => Object.assign({ x, y, r, t: 's' }, o || {});
const sp = (...a) => a.map(p => [p[0], p[1]]);
const top = (x, y, w, h) => y - h / 2 - PR - 2;

function bridge(ax, ay, bx, by, n, th, sag) {
  const L = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    L.push([ax + (bx - ax) * u, ay + (by - ay) * u + sag * 4 * u * (1 - u)]);
  }
  return { chain: L, th };
}

const MAPS = [
  {
    name: 'Simple 1', pal: 'sky', m: [0, 1, 2],
    shapes: [rc(365, 380, 440, 26, 0, { grass: 1 }), rc(75, 290, 110, 20, 0, { grass: 1 }), rc(655, 290, 110, 20, 0, { grass: 1 })],
    spawns: sp([185, 350], [245, 350], [305, 350], [365, 350], [425, 350], [485, 350], [545, 350], [75, 262], [655, 262])
  },
  {
    name: 'Twin Islands', pal: 'grass', m: [0, 1, 2],
    shapes: [rc(190, 380, 250, 26, 0, { grass: 1 }), rc(540, 380, 250, 26, 0, { grass: 1 }), rc(365, 270, 90, 16, 0, { grass: 1 })],
    spawns: sp([110, 350], [170, 350], [230, 350], [470, 350], [530, 350], [590, 350], [650, 350], [365, 242], [130, 350])
  },
  {
    name: 'Archipelago', pal: 'mint', m: [0, 1, 2],
    shapes: [rc(130, 370, 150, 20, -.08), rc(365, 425, 170, 20), rc(605, 360, 150, 20, .08), rc(250, 245, 130, 18), rc(485, 235, 130, 18), rc(365, 330, 70, 14)],
    spawns: sp([120, 343], [380, 396], [610, 333], [250, 220], [485, 210], [330, 396], [150, 345], [575, 335], [365, 304])
  },
  {
    name: 'Bounce Pit', pal: 'dusk', m: [0, 1, 2], g: .85,
    shapes: [rc(365, 485, 730, 40, 0, { t: 'b' }), rc(170, 330, 160, 18), rc(560, 330, 160, 18), rc(365, 225, 130, 16), rc(35, 400, 70, 16, 0, { t: 'b' }), rc(695, 400, 70, 16, 0, { t: 'b' })],
    spawns: sp([130, 302], [210, 302], [520, 302], [600, 302], [335, 197], [395, 197], [365, 440], [300, 440], [430, 440])
  },
  {
    name: 'Spinner', pal: 'night', m: [0, 1, 2],
    shapes: [rc(365, 445, 300, 24), rc(70, 390, 120, 16), rc(660, 390, 120, 16), rc(365, 330, 290, 14, 0, { mv: { k: 'rot', w: 1.5 } }), ci(365, 330, 16, { t: 's' })],
    spawns: sp([300, 415], [430, 415], [365, 415], [70, 362], [660, 362], [95, 362], [635, 362], [250, 415], [480, 415])
  },
  {
    name: 'Sky Rails', pal: 'sky', m: [0, 1, 2],
    shapes: [
      rc(365, 440, 190, 22, 0, { grass: 1 }),
      rc(250, 360, 150, 18, 0, { mv: { k: 'osc', dx: 140, dy: 0, T: 5.2, ph: 0 } }),
      rc(480, 290, 150, 18, 0, { mv: { k: 'osc', dx: -140, dy: 0, T: 5.2, ph: 0 } }),
      rc(365, 190, 100, 16, 0, { mv: { k: 'osc', dx: 0, dy: 50, T: 3.4, ph: 0 } }),
      rc(60, 300, 90, 16), rc(670, 300, 90, 16)
    ],
    spawns: sp([330, 410], [400, 410], [60, 272], [670, 272], [365, 410], [90, 272], [640, 272], [300, 410], [430, 410])
  },
  {
    name: 'Death Walls', pal: 'fire', m: [0, 1, 2],
    shapes: [rc(365, 410, 520, 26), rc(70, 300, 22, 360, 0, { t: 'd' }), rc(660, 300, 22, 360, 0, { t: 'd' }), rc(365, 105, 520, 22, 0, { t: 'd' }), rc(365, 300, 160, 16), rc(210, 230, 90, 14), rc(520, 230, 90, 14)],
    spawns: sp([160, 380], [230, 380], [300, 380], [430, 380], [500, 380], [570, 380], [365, 272], [210, 202], [520, 202])
  },
  {
    name: 'Seesaw', pal: 'sand', m: [0, 1, 2],
    shapes: [
      rc(365, 380, 380, 16, 0, { kind: 2, pin: [365, 380], dens: 1.4 }),
      rc(190, 450, 70, 24), rc(540, 450, 70, 24), ci(365, 380, 12, { t: 'g' }),
      rc(55, 320, 110, 16), rc(675, 320, 110, 16), rc(365, 230, 110, 14)
    ],
    spawns: sp([260, 350], [470, 350], [55, 292], [675, 292], [365, 202], [320, 350], [415, 350], [90, 292], [640, 292])
  },
  {
    name: 'Ice Rink', pal: 'ice', m: [0, 1, 2],
    shapes: [rc(365, 400, 560, 24, 0, { t: 'i' }), rc(120, 290, 110, 16, 0, { t: 'i' }), rc(610, 290, 110, 16, 0, { t: 'i' }), rc(365, 330, 40, 40, 0), rc(365, 200, 100, 14, 0, { t: 'i' })],
    spawns: sp([150, 372], [215, 372], [280, 372], [450, 372], [515, 372], [580, 372], [120, 262], [610, 262], [365, 172])
  },
  {
    name: 'The Funnel', pal: 'slate', m: [0, 1, 2],
    shapes: [pg(0, 0, sp([40, 170], [60, 150], [320, 360], [300, 385])), pg(0, 0, sp([690, 170], [670, 150], [410, 360], [430, 385])), rc(365, 440, 110, 18, 0, { t: 'b' }), rc(365, 250, 70, 14)],
    spawns: sp([90, 135], [150, 168], [210, 205], [640, 135], [580, 168], [520, 205], [365, 222], [275, 275], [455, 275])
  },
  {
    name: 'Pillars', pal: 'fire', m: [0, 1, 2],
    shapes: [
      rc(365, 492, 740, 24, 0, { t: 'd' }),
      rc(110, 420, 60, 300, 0, { top: 'b' }), rc(260, 400, 60, 340, 0, { top: 'b' }), rc(470, 400, 60, 340, 0, { top: 'b' }), rc(620, 420, 60, 300, 0, { top: 'b' }),
      rc(365, 260, 110, 14)
    ],
    spawns: sp([110, 260], [260, 230], [470, 230], [620, 260], [365, 232], [160, 260], [570, 260], [310, 230], [420, 230])
  },
  {
    name: 'Windmill', pal: 'dusk', m: [0, 1, 2],
    shapes: [
      rc(365, 440, 40, 130), rc(100, 370, 160, 18), rc(630, 370, 160, 18),
      rc(365, 300, 300, 12, 0, { mv: { k: 'rot', w: .9, ph: 0 } }), rc(365, 300, 12, 300, 0, { mv: { k: 'rot', w: .9, ph: 0 } }),
      ci(365, 300, 18, { t: 's' }), rc(365, 480, 300, 24)
    ],
    spawns: sp([100, 342], [160, 342], [630, 342], [570, 342], [60, 342], [670, 342], [330, 452], [400, 452], [365, 452])
  },
  {
    name: 'Rope Bridge', pal: 'grass', m: [0, 1, 2],
    shapes: [rc(80, 400, 160, 220, 0, { grass: 1 }), rc(650, 400, 160, 220, 0, { grass: 1 }), rc(365, 160, 120, 16, 0, { mv: { k: 'osc', dx: 130, dy: 0, T: 6 } })],
    chains: [bridge(160, 292, 570, 292, 7, 10, 34)],
    spawns: sp([50, 270], [110, 270], [650, 270], [600, 270], [80, 270], [680, 270], [130, 270], [620, 270], [365, 135])
  },
  {
    name: 'Phantom Floor', pal: 'night', m: [0, 1, 2],
    shapes: [rc(150, 380, 200, 22), rc(365, 380, 200, 22, 0, { t: 'g' }), rc(580, 380, 200, 22), rc(365, 290, 110, 16), rc(160, 250, 90, 14, 0, { t: 'g' }), rc(570, 250, 90, 14, 0, { t: 'g' })],
    spawns: sp([110, 350], [170, 350], [540, 350], [610, 350], [365, 262], [140, 350], [590, 350], [330, 262], [400, 262])
  },
  {
    name: 'Bumper Arena', pal: 'mint', m: [0, 1, 2], g: .95,
    shapes: [rc(365, 440, 520, 20), ci(220, 330, 30, { t: 'b' }), ci(510, 330, 30, { t: 'b' }), ci(365, 395, 26, { t: 'b' }), rc(110, 320, 90, 14), rc(620, 320, 90, 14), ci(365, 240, 22, { t: 'b' })],
    spawns: sp([150, 412], [300, 412], [430, 412], [580, 412], [110, 292], [620, 292], [365, 330], [200, 412], [530, 412])
  },
  {
    name: 'Open Plains', pal: 'grass', m: [1], g: .9,
    shapes: [rc(365, 410, 640, 24, 0, { grass: 1 }), rc(140, 300, 110, 16, 0, { grass: 1 }), rc(590, 300, 110, 16, 0, { grass: 1 }), rc(365, 215, 100, 16, 0, { grass: 1 }), rc(365, 330, 20, 70)],
    spawns: sp([90, 380], [200, 380], [290, 380], [440, 380], [530, 380], [640, 380], [140, 272], [590, 272], [365, 187])
  },
  {
    name: 'Ceiling Garden', pal: 'mint', m: [2], g: .9,
    shapes: [
      rc(140, 110, 130, 18), rc(365, 80, 170, 18), rc(590, 110, 130, 18), rc(250, 210, 80, 16), rc(480, 210, 80, 16),
      rc(365, 330, 140, 16), rc(100, 400, 120, 16), rc(630, 400, 120, 16), rc(365, 450, 80, 14, 0, { t: 'b' })
    ],
    spawns: sp([100, 372], [630, 372], [365, 302], [250, 182], [480, 182], [140, 82], [590, 82], [330, 302], [400, 302])
  },
  {
    name: 'Cliffside', pal: 'sand', m: [0, 1, 2],
    shapes: [pg(0, 0, sp([0, 330], [300, 330], [330, 360], [330, 500], [0, 500])), pg(0, 0, sp([730, 250], [450, 250], [420, 280], [420, 500], [730, 500])), rc(375, 170, 100, 16, 0, { mv: { k: 'osc', dx: 0, dy: 70, T: 4 } })],
    spawns: sp([60, 300], [130, 300], [200, 300], [270, 300], [500, 220], [570, 220], [640, 220], [690, 220], [375, 142])
  },
  {
    name: 'Pitch', pal: 'pitch', m: [3], fb: 1, W: 900, H: 440, g: .8,
    shapes: [rc(450, 430, 900, 40), rc(450, 10, 900, 40), rc(5, 230, 10, 440), rc(895, 230, 10, 440), rc(35, 262, 70, 12), rc(865, 262, 70, 12)],
    goals: [{ team: 0, x: 40, y: 339, w: 60, h: 142 }, { team: 1, x: 860, y: 339, w: 60, h: 142 }],
    ball: [450, 300],
    ts: [sp([330, 380], [270, 380], [210, 380], [150, 380]), sp([570, 380], [630, 380], [690, 380], [750, 380])]
  },
  {
    name: 'Mini Pitch', pal: 'night', m: [3], fb: 1, W: 700, H: 440, g: .8,
    shapes: [rc(350, 430, 700, 40), rc(350, 10, 700, 40), rc(5, 230, 10, 440), rc(695, 230, 10, 440), rc(35, 262, 70, 12), rc(665, 262, 70, 12), rc(350, 340, 18, 140, 0, { top: 'b' })],
    goals: [{ team: 0, x: 40, y: 339, w: 60, h: 142 }, { team: 1, x: 660, y: 339, w: 60, h: 142 }],
    ball: [350, 250],
    ts: [sp([270, 380], [220, 380], [170, 380], [120, 380]), sp([430, 380], [480, 380], [530, 380], [580, 380])]
  },
  {
    name: 'Bumper Cup', pal: 'dusk', m: [3], fb: 1, W: 900, H: 440, g: .8,
    shapes: [
      rc(450, 430, 900, 40), rc(450, 10, 900, 40), rc(5, 230, 10, 440), rc(895, 230, 10, 440), rc(35, 262, 70, 12), rc(865, 262, 70, 12),
      ci(450, 240, 28, { t: 'b' }), ci(300, 170, 18, { t: 'b' }), ci(600, 170, 18, { t: 'b' }), rc(450, 395, 120, 14, 0, { t: 'b' }),
      rc(250, 300, 90, 14), rc(650, 300, 90, 14)
    ],
    goals: [{ team: 0, x: 40, y: 339, w: 60, h: 142 }, { team: 1, x: 860, y: 339, w: 60, h: 142 }],
    ball: [450, 120],
    ts: [sp([330, 380], [250, 380], [170, 380], [110, 380]), sp([570, 380], [650, 380], [730, 380], [790, 380])]
  }
];
MAPS.forEach(m => { m.W = m.W || 730; m.H = m.H || 500; m.g = m.g || 1; if (m.fb) m.spawns = m.ts[0].concat(m.ts[1]); });

function mapsFor(mode) { return MAPS.map((m, i) => i).filter(i => MAPS[i].m.includes(mode)); }

function posePart(s, t) {
  const mv = s.mv;
  if (!mv) return { x: s.x, y: s.y, a: s.a };
  if (mv.k === 'rot') return { x: s.x, y: s.y, a: s.a + mv.w * t + (mv.ph || 0) };
  const k = Math.sin(t * Math.PI * 2 / mv.T + (mv.ph || 0));
  return { x: s.x + mv.dx * k, y: s.y + mv.dy * k, a: s.a };
}

const PCOL = ['#e8524a', '#3f8fe0', '#4fc26a', '#f4c030', '#a566dc', '#f08a30', '#28c4c4', '#ee66b0'];
const TCOL = ['#e5483f', '#3b7fe0'];
const BOT_NAMES = ['Bonkbot', 'Roller', 'Pinball', 'Dizzy', 'Orbit', 'Bumper', 'Wobble', 'Marble'];
const FS = 1 / 60, SUBS = 2, JUMP = 345, ARROW_V = 760, HOOK_R = 460, KICK_V = 460;
const COUNT_T = 2.4, REND_T = 2.6, SHRINK_AT = 38;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function makeArena(cfg) {
  const A = {
    cfg, mode: cfg.mode, players: [], phase: 'idle', pt: 0, clock: 0, round: 0, map: -1, world: null, ghosts: [], parts: [], arrows: [], ball: null, dyn: [],
    ev: [], acc: 0, shrink: 0, play: 0, winner: -1, matchWinner: -1, scores: [], R: rng(cfg.seed || 1), ticks: 0, mapOrder: [], frozenWt: 0, rend: '', aid: 0
  };
  const fb = cfg.mode === 3;
  cfg.players.forEach((pl, i) => {
    A.players.push({
      i, name: pl.name, col: pl.col || PCOL[i % PCOL.length], team: fb ? (pl.team == null ? i % 2 : pl.team) : -1, bot: !!pl.bot, skill: pl.skill == null ? 1 : pl.skill,
      body: null, alive: false, heavy: false, inp: { l: 0, r: 0, u: 0, d: 0, h: 0, a: 0, ax: 0, ay: 0 }, cd: 0, jcd: 0, hook: null, hookHeld: false, score: 0, kick: 0, diedAt: 0, wasA: 0, resp: 0,
      bs: { t: 0, tx: 0, ty: 0, hold: 0, tg: -1 }
    });
  });
  A.scores = fb ? [0, 0] : A.players.map(() => 0);
  const pool = mapsFor(cfg.mode);

  function pickMap() {
    if (cfg.map >= 0 && MAPS[cfg.map] && MAPS[cfg.map].m.includes(cfg.mode)) return cfg.map;
    if (!A.mapOrder.length) { A.mapOrder = pool.slice(); for (let i = A.mapOrder.length - 1; i > 0; i--) { const j = Math.floor(A.R() * (i + 1)); [A.mapOrder[i], A.mapOrder[j]] = [A.mapOrder[j], A.mapOrder[i]]; } }
    return A.mapOrder.pop();
  }

  function build(mi) {
    const M = MAPS[mi];
    const w = PH.World({ gy: 1000 * M.g });
    A.world = w; A.ghosts = []; A.parts = []; A.dyn = []; A.arrows = []; A.ball = null; A.map = mi;
    for (const s of M.shapes) {
      if (s.t === 'g') { A.ghosts.push(s); continue; }
      const kind = s.kind || (s.mv ? 1 : 0), pose = posePart(s, 0);
      const e = s.t === 'b' ? 1.5 : s.t === 'i' ? .35 : .75, f = s.t === 'i' ? .015 : .5;
      const b = PH.body({ kind, x: pose.x, y: pose.y, a: pose.a, pts: s.pts, r: s.r, e, f, cat: 1, dth: s.t === 'd', mv: s.mv ? (t => posePart(s, t)) : null, density: s.dens, adamp: kind === 2 ? .3 : 0 });
      w.add(b);
      A.parts.push({ s, b });
      if (kind === 2) A.dyn.push(b);
      if (s.pin) w.addJoint(PH.pin(b, null, s.pin[0], s.pin[1]));
      if (s.top === 'b') {
        const cap = PH.body({ kind: 0, x: s.x, y: s.y - s.h / 2 + 5, pts: [[-s.w / 2, -5], [s.w / 2, -5], [s.w / 2, 5], [-s.w / 2, 5]], e: 1.5, f: .4, cat: 1 });
        w.add(cap); A.parts.push({ s: Object.assign({}, rc(s.x, s.y - s.h / 2 + 5, s.w, 10, 0, { t: 'b' })), b: cap });
      }
    }
    for (const ch of M.chains || []) {
      const L = ch.chain, planks = [];
      for (let i = 0; i < L.length - 1; i++) {
        const a = L[i], c = L[i + 1], len = Math.hypot(c[0] - a[0], c[1] - a[1]) + 3;
        const ang = Math.atan2(c[1] - a[1], c[0] - a[0]);
        const b = PH.body({ kind: 2, x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, a: ang, pts: [[-len / 2, -ch.th / 2], [len / 2, -ch.th / 2], [len / 2, ch.th / 2], [-len / 2, ch.th / 2]], e: .2, f: .7, cat: 16, mask: 2 | 4 | 8, density: .5, adamp: 1.5, damp: .3 });
        w.add(b); planks.push(b); A.dyn.push(b);
        A.parts.push({ s: { x: 0, y: 0, a: 0, w: len, h: ch.th, pts: [[-len / 2, -ch.th / 2], [len / 2, -ch.th / 2], [len / 2, ch.th / 2], [-len / 2, ch.th / 2]], t: 's', plank: 1 }, b });
      }
      w.addJoint(PH.pin(planks[0], null, L[0][0], L[0][1]));
      for (let i = 0; i < planks.length - 1; i++) w.addJoint(PH.pin(planks[i], planks[i + 1], L[i + 1][0], L[i + 1][1]));
      w.addJoint(PH.pin(planks[planks.length - 1], null, L[L.length - 1][0], L[L.length - 1][1]));
    }
    if (M.fb) {
      const bl = PH.body({ kind: 2, x: M.ball[0], y: M.ball[1], r: BR, e: .95, f: .25, cat: 8, mask: 1 | 2 | 16, damp: .1, adamp: .25, density: .55 });
      w.add(bl); A.ball = bl;
    }
  }

  function setHeavy(p, on) {
    if (p.heavy === on || !p.body) return;
    p.heavy = on;
    const b = p.body;
    b.im = on ? b.im0 / 3.4 : b.im0; b.ii = on ? b.ii0 / 3.4 : b.ii0;
    b.f = on ? .8 : .45;
  }

  function spawnPoint(p, k) {
    const M = MAPS[A.map];
    if (M.fb) {
      const mem = A.players.filter(q => q.team === p.team), idx = mem.indexOf(p), L = M.ts[p.team];
      return L[idx % L.length];
    }
    return M.spawns[k % M.spawns.length];
  }

  function place() {
    const M = MAPS[A.map], w = A.world;
    const order = M.spawns.map((_, i) => i);
    if (!M.fb) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(A.R() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    A.players.forEach((p, i) => {
      const pt = spawnPoint(p, order[i % order.length]);
      p.heavy = false;
      p.body = PH.body({ kind: 2, x: pt[0], y: pt[1], r: PR, e: .9, f: .45, cat: 2, mask: 0xffff, damp: .05, adamp: .6, density: 1, data: p });
      w.add(p.body);
      p.alive = true; p.hook = null; p.cd = 0; p.jcd = 0; p.kick = 0; p.hookHeld = false; p.resp = 0; p.diedAt = 0; p.bs.t = 0;
      p.ox = pt[0]; p.oy = pt[1]; p.oa = 0;
    });
  }

  A.newRound = () => {
    const mi = pickMap();
    build(mi);
    place();
    A.round++; A.phase = 'count'; A.pt = A.round === 1 && cfg.first ? COUNT_T + .8 : COUNT_T; A.play = 0; A.shrink = 0; A.winner = -1; A.rend = '';
    A.ev.push({ k: 'round', map: mi, rd: A.round });
  };

  A.start = (sc, rd) => { A.round = rd || 0; A.scores = sc && sc.length ? sc.slice() : fb ? [0, 0] : A.players.map(() => 0); A.players.forEach(p => { p.score = 0; }); A.matchWinner = -1; A.mapOrder = []; A.newRound(); };

  function kill(p, why) {
    if (!p.alive) return;
    p.alive = false; p.diedAt = A.clock;
    A.ev.push({ k: 'die', i: p.i, x: p.body.x, y: p.body.y, vx: p.body.vx, vy: p.body.vy, col: p.col, why });
    dropHook(p);
    A.world.remove(p.body);
    p.body.dead = true;
  }

  function dropHook(p) {
    if (p.hook) { A.world.removeJoint(p.hook.j); p.hook = null; }
  }

  function solidOk(self) { return b => b !== self && !b.sensor && (b.cat & (1 | 2 | 8 | 16)) && !b.arrow; }

  function doHook(p) {
    const b = p.body, dx = p.inp.ax - b.x, dy = p.inp.ay - b.y, d = Math.hypot(dx, dy) || 1;
    const h = A.world.ray(b.x, b.y, dx / d, dy / d, HOOK_R, solidOk(b));
    if (!h) { A.ev.push({ k: 'hook', i: p.i, x: b.x + dx / d * HOOK_R, y: b.y + dy / d * HOOK_R, ok: 0 }); return; }
    const tb = h.b, len = Math.max(30, Math.hypot(h.x - b.x, h.y - b.y));
    const j = PH.rope(b, { x: 0, y: 0 }, tb, PH.anchor(tb, h.x, h.y), len);
    A.world.addJoint(j);
    p.hook = { j, tb, len };
    A.ev.push({ k: 'hook', i: p.i, x: h.x, y: h.y, ok: 1 });
  }

  function shootArrow(p) {
    const b = p.body, dx = p.inp.ax - b.x, dy = p.inp.ay - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const ar = PH.body({
      kind: 2, x: b.x + ux * (PR + 15), y: b.y + uy * (PR + 15), a: Math.atan2(uy, ux), pts: [[-14, -2.2], [14, -2.2], [14, 2.2], [-14, 2.2]],
      e: .2, f: .2, cat: 4, mask: 1 | 2 | 8, density: .42, gs: .3, fixedRot: true, dth: !!cfg.deadly
    });
    ar.vx = ux * ARROW_V + b.vx * .35; ar.vy = uy * ARROW_V + b.vy * .35;
    ar.id = ++A.aid; ar.arrow = true; ar.owner = p.i; ar.born = A.play; ar.hitf = false; ar.pre = (q) => { if (!q.hitf) q.a = Math.atan2(q.vy, q.vx); };
    A.world.add(ar); A.arrows.push(ar);
    b.vx -= ux * 55; b.vy -= uy * 55;
    A.ev.push({ k: 'shoot', i: p.i, x: ar.x, y: ar.y });
  }

  function drive(p, dt) {
    const b = p.body, inp = p.inp;
    const hv = !!inp.h;
    setHeavy(p, hv);
    const dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    const acc = hv ? 520 : 1450, vmax = hv ? 210 : 340;
    if (dir) {
      const v = b.vx * dir;
      if (v < vmax) b.vx += dir * Math.min(acc * dt, vmax - v);
      b.w += dir * (hv ? 4 : 11) * dt * 4;
    }
    if (inp.d) b.vy += 800 * dt;
    if (hv) b.vy += 1200 * dt;
    p.jcd -= dt;
    if (inp.u && p.jcd <= 0 && A.world.frame - b.touch <= 6) {
      let nx = b.tnx, ny = b.tny - 1;
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const J = hv ? JUMP * .6 : JUMP;
      b.vx += nx * J * .8; b.vy = Math.min(b.vy, 0) + ny * J;
      p.jcd = .22;
      A.ev.push({ k: 'jump', i: p.i, x: b.x, y: b.y + PR });
    }
    p.cd -= dt; p.kick -= dt;
    const mode = A.mode;
    if (mode === 1) {
      if (inp.a && p.cd <= 0) { p.cd = .62; shootArrow(p); }
    } else if (mode === 2) {
      if (inp.a && !p.hookHeld && !p.hook && p.cd <= 0) { p.hookHeld = true; doHook(p); }
      if (!inp.a) { p.hookHeld = false; if (p.hook) { dropHook(p); p.cd = .2; } }
      if (p.hook) {
        if (inp.d) p.hook.j.len = Math.max(36, p.hook.j.len - 170 * dt);
        if (p.hook.tb.dead) dropHook(p);
      }
    } else if (mode === 3) {
      if (inp.a && p.cd <= 0) {
        p.cd = .38; p.kick = .16;
        const ball = A.ball;
        if (ball) {
          const dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy);
          if (d < PR + BR + 20) {
            const k = d || 1;
            ball.vx += dx / k * KICK_V; ball.vy += dy / k * KICK_V - 40;
            b.vx -= dx / k * 60; b.vy -= dy / k * 60;
            A.ev.push({ k: 'kick', x: ball.x, y: ball.y });
          }
        }
        A.ev.push({ k: 'swing', i: p.i });
      }
    }
  }

  function killBox() {
    const M = MAPS[A.map];
    return { x0: -MARGIN + A.shrink, x1: M.W + MARGIN - A.shrink, y0: -320, y1: M.H + MARGIN - A.shrink };
  }

  function endRound(win, label) {
    A.winner = win; A.phase = 'rend'; A.pt = REND_T; A.rend = label || '';
    if (A.mode === 3) { A.scores[win]++; }
    else if (win >= 0) { A.scores[win]++; A.players[win].score = A.scores[win]; }
    const T = cfg.target;
    let mw = -1;
    for (let i = 0; i < A.scores.length; i++) if (A.scores[i] >= T) { if (mw < 0 || A.scores[i] > A.scores[mw]) mw = i; }
    A.ev.push({ k: 'rend', win, scores: A.scores.slice(), mw });
    if (mw >= 0) { A.matchWinner = mw; A.pt = REND_T + .6; }
  }

  function tickPlay(dt) {
    const w = A.world, M = MAPS[A.map];
    A.play += dt;
    if (A.mode !== 3 && A.play > SHRINK_AT) A.shrink = Math.min(400, (A.play - SHRINK_AT) * 11);
    for (const p of A.players) {
      if (!p.alive) continue;
      if (p.bot) botThink(A, p, dt);
      drive(p, dt);
    }
    for (const ar of A.arrows) { if (ar.hitf && !ar.dying) { ar.dying = A.play + .09; } }
    for (let s = 0; s < SUBS; s++) w.step(dt / SUBS);
    for (const h of w.hits) {
      const ar = h.a.arrow ? h.a : h.b.arrow ? h.b : null;
      if (ar) ar.hitf = true;
      if (h.v > 120) A.ev.push({ k: 'hit', x: h.x, y: h.y, v: h.v, fb: h.a === A.ball || h.b === A.ball, ar: !!ar });
    }
    w.hits = [];
    for (const ar of A.arrows) {
      if (ar.dying && A.play >= ar.dying || A.play - ar.born > 3.2 || ar.y > M.H + 300 || ar.x < -400 || ar.x > M.W + 400) { w.remove(ar); ar.gone = true; }
    }
    A.arrows = A.arrows.filter(a => !a.gone);
    const kb = killBox();
    for (const p of A.players) {
      if (!p.alive) continue;
      const b = p.body;
      if (b.dthHit) { b.dthHit = false; if (A.mode === 3) { respawn(p, 1.4); continue; } kill(p, 'death'); continue; }
      if (b.x < kb.x0 || b.x > kb.x1 || b.y < kb.y0 || b.y > kb.y1) {
        if (A.mode === 3) { respawn(p, 1.4); continue; }
        kill(p, 'out');
      }
      if (p.hook && p.hook.tb.dead) dropHook(p);
    }
    if (A.mode === 3) tickFootball(dt);
    else {
      const alive = A.players.filter(p => p.alive);
      if (alive.length <= 1 && A.players.length > 1) {
        if (alive.length === 1) endRound(alive[0].i, 'win');
        else {
          const last = A.players.slice().sort((a, b) => b.diedAt - a.diedAt)[0];
          endRound(last.i, 'win');
        }
      }
    }
  }

  function respawn(p, delay) {
    const b = p.body, pt = spawnPoint(p, p.i);
    dropHook(p);
    setHeavy(p, false);
    b.x = pt[0]; b.y = pt[1]; b.vx = 0; b.vy = 0; b.w = 0; b.a = 0; PH.xform(b);
    p.ox = b.x; p.oy = b.y;
    A.ev.push({ k: 'respawn', x: b.x, y: b.y, col: p.col });
  }

  function tickFootball(dt) {
    const bl = A.ball, M = MAPS[A.map];
    if (!bl) return;
    for (let t = 0; t < 2; t++) {
      const g = M.goals[t];
      if (Math.abs(bl.x - g.x) < g.w / 2 && Math.abs(bl.y - g.y) < g.h / 2 + 4) {
        const win = 1 - t;
        A.ev.push({ k: 'goal', team: win, x: bl.x, y: bl.y });
        endRound(win, 'goal');
        return;
      }
    }
    if (bl.x < -80 || bl.x > M.W + 80 || bl.y < -200 || bl.y > M.H + 120) { bl.x = M.ball[0]; bl.y = M.ball[1]; bl.vx = 0; bl.vy = 0; bl.w = 0; }
  }

  A.tick = () => {
    const dt = FS;
    A.clock += dt * 1000; A.ticks++;
    const w = A.world;
    if (w) {
      for (const p of A.players) if (p.body) { p.ox = p.body.x; p.oy = p.body.y; p.oa = p.body.a; }
      if (A.ball) { A.ball.ox = A.ball.x; A.ball.oy = A.ball.y; A.ball.oa = A.ball.a; }
      for (const b of A.dyn) { b.ox = b.x; b.oy = b.y; b.oa = b.a; }
      for (const b of A.arrows) { b.ox = b.x; b.oy = b.y; b.oa = b.a; }
    }
    if (A.phase === 'count') {
      A.pt -= dt;
      for (const p of A.players) if (p.bot && p.alive) p.bs.t = 0;
      if (A.pt <= 0) { A.phase = 'play'; A.ev.push({ k: 'go' }); }
    } else if (A.phase === 'play') tickPlay(dt);
    else if (A.phase === 'rend') {
      A.pt -= dt;
      if (A.mode === 3 && w) { for (let s = 0; s < SUBS; s++) w.step(dt / SUBS); w.hits = []; }
      else if (w) { for (const p of A.players) if (p.alive && p.bot) { p.inp.l = p.inp.r = p.inp.u = p.inp.a = 0; } for (const p of A.players) if (p.alive) drive(p, dt); for (let s = 0; s < SUBS; s++) w.step(dt / SUBS); w.hits = []; }
      if (A.pt <= 0) {
        if (A.matchWinner >= 0) { A.phase = 'mend'; A.ev.push({ k: 'mend', mw: A.matchWinner }); }
        else A.newRound();
      }
    }
  };

  A.advance = dt => {
    A.acc += dt;
    let n = 0;
    while (A.acc >= FS && n < 5) { A.acc -= FS; n++; A.tick(); }
    if (n === 5) A.acc = 0;
    return A.acc / FS;
  };

  A.drain = () => { const e = A.ev; A.ev = []; return e; };
  return A;
}

function botThink(A, p, dt) {
  botCore(A, p, dt);
  if (A.mode === 2) {
    const bs = p.bs;
    if (p.hook) bs.ht = (bs.ht || 0) + dt; else bs.ht = 0;
    bs.nh = Math.max(0, (bs.nh || 0) - dt);
    if (bs.ht > 1.15) { bs.nh = 1.1; bs.ht = 0; }
    if (bs.nh > 0) p.inp.a = 0;
  }
}

function botCore(A, p, dt) {
  const b = p.body, s = p.skill, inp = p.inp, M = MAPS[A.map], bs = p.bs;
  bs.t -= dt;
  const R = A.R;
  if (bs.t > 0) { return; }
  const dtb = [.2, .12, .06][s] * (.7 + R() * .6);
  bs.t = dtb;
  if ((inp.l || inp.r) && Math.abs(b.vx) < 30 && A.phase === 'play') bs.stuck = (bs.stuck || 0) + dtb; else bs.stuck = 0;
  const stuckJump = bs.stuck > .35;
  if (stuckJump) bs.stuck = 0;
  inp.l = inp.r = inp.u = inp.d = inp.h = inp.a = 0;
  const w = A.world;
  if (A.mode === 3) { botFoot(A, p); if (stuckJump) inp.u = 1; return; }
  let foe = null, fd = 1e9;
  for (const q of A.players) { if (q === p || !q.alive) continue; const d = Math.hypot(q.body.x - b.x, q.body.y - b.y); if (d < fd) { fd = d; foe = q; } }
  const ok = bb => bb !== b && !bb.sensor && bb.cat === 1;
  const look = b.vx * .5;
  const gd = w.ray(b.x + look, b.y, 0, 1, 230, ok);
  const gh = w.ray(b.x, b.y, 0, 1, 230, ok);
  const grounded = A.world.frame - b.touch <= 6;
  let danger = !gd || !gh;
  const kb = { x0: -MARGIN + A.shrink, x1: M.W + MARGIN - A.shrink };
  if (b.x < 20 + A.shrink * .8 || b.x > M.W - 20 - A.shrink * .8) danger = true;
  if (danger) {
    let best = null, bd = 1e9;
    for (const sp of M.spawns) {
      const d = Math.hypot(sp[0] - b.x, (sp[1] - b.y) * (sp[1] < b.y ? 1.6 : .8));
      if (d < bd && sp[0] > kb.x0 + 60 && sp[0] < kb.x1 - 60) { bd = d; best = sp; }
    }
    if (!best) best = [M.W / 2, M.H / 2];
    const dx = best[0] - b.x;
    if (Math.abs(dx) > 8) { if (dx > 0) inp.r = 1; else inp.l = 1; }
    if (best[1] < b.y - 20 && grounded) inp.u = 1;
    if (best[1] < b.y - 80 && Math.abs(dx) < 60 && R() < .5) inp.u = 1;
    if (A.mode === 2) {
      const tx = best[0] + (R() - .5) * 60, ty = Math.min(best[1] - 90, b.y - 120);
      inp.ax = tx; inp.ay = ty;
      if (!p.hook && b.vy > -50) inp.a = 1;
      if (p.hook && Math.hypot(p.hook.j.px - b.x, p.hook.j.py - b.y) > 20) inp.a = 1;
      if (p.hook) { inp.d = 1; }
    } else if (A.mode === 1 && foe && fd < 450 && R() < .3) { inp.ax = foe.body.x; inp.ay = foe.body.y; inp.a = 1; }
    if (A.mode === 1 && foe && !inp.a) { inp.ax = foe.body.x; inp.ay = foe.body.y; }
    return;
  }
  if (A.mode === 2 && p.hook) { inp.a = R() < .35 ? 1 : 0; }
  if (!foe) return;
  const fx = foe.body.x, fy = foe.body.y, cx = M.W / 2;
  const outDir = fx >= cx ? 1 : -1;
  let tx = fx - outDir * (PR * 2 + 4) * (s === 0 ? .6 : 1);
  if (Math.abs(fx - cx) < 60) tx = fx + (b.x < fx ? -1 : 1) * 10;
  if (A.mode === 1) {
    const dd = Math.abs(fx - b.x);
    const vx = foe.body.vx, vy = foe.body.vy;
    const tt = Math.min(1, Math.hypot(fx - b.x, fy - b.y) / ARROW_V);
    const err = [.32, .14, .05][s];
    inp.ax = fx + vx * tt * .85 + (R() - .5) * err * 300 * tt;
    inp.ay = fy + vy * tt * .85 - 150 * tt * tt + (R() - .5) * err * 300 * tt;
    const blocked = w.ray(b.x, b.y, (fx - b.x) / (fd || 1), (fy - b.y) / (fd || 1), fd - PR, bb => bb.cat === 1 && !bb.sensor);
    if (fd < 560 && (!blocked || s === 0) && R() < [.4, .6, .85][s]) inp.a = 1;
    if (dd < 130 && fd < 150) { tx = b.x > fx ? b.x + 90 : b.x - 90; }
    else tx = fx - outDir * 160;
    if (b.x < kb.x0 + 140) tx = b.x + 80; if (b.x > kb.x1 - 140) tx = b.x - 80;
    if (Math.abs(tx - b.x) > 24) { if (tx > b.x) inp.r = 1; else inp.l = 1; }
    if (R() < .12 && grounded) inp.u = 1;
    return;
  }
  const dx = tx - b.x;
  if (stuckJump) inp.u = 1;
  if (Math.abs(dx) > 6) { if (dx > 0) inp.r = 1; else inp.l = 1; }
  if (grounded && (fy < b.y - 50 || R() < [.04, .07, .1][s])) inp.u = 1;
  if (fd < 62 + s * 8) {
    const closing = (foe.body.x - b.x) * (b.vx) > 0;
    if (R() < [.35, .55, .8][s] && (closing || s === 2)) inp.h = 1;
    if (foe.heavy && s > 0 && fd < 80) { inp.l = inp.r = 0; if (R() < .6) { if (b.x > foe.body.x) inp.r = 1; else inp.l = 1; } }
  }
  if (fy > b.y + 20 && fd < 100 && s > 0) inp.d = 1;
  if (A.mode === 2) {
    inp.ax = fx; inp.ay = fy;
    if (!p.hook && fd < 380 && fd > 90 && R() < .5) inp.a = 1;
    else if (p.hook) { inp.a = fd > 60 ? 1 : 0; inp.d = 1; }
  }
}

function botFoot(A, p) {
  const b = p.body, inp = p.inp, M = MAPS[A.map], bl = A.ball, s = p.skill, R = A.R;
  if (!bl) return;
  const dir = p.team === 0 ? 1 : -1;
  const mem = A.players.filter(q => q.team === p.team), idx = mem.indexOf(p);
  const keeper = mem.length >= 2 && idx === mem.length - 1;
  const ownGoal = M.goals[p.team];
  const bx = bl.x, by = bl.y;
  let tx;
  const behind = (b.x - bx) * dir < -4;
  if (keeper && (bx - ownGoal.x) * dir > 260) {
    tx = ownGoal.x + dir * 90;
    if (Math.abs(by - b.y) < 70) tx = ownGoal.x + dir * 110;
  } else {
    const aim = Math.atan2(M.goals[1 - p.team].y - by, M.goals[1 - p.team].x - bx);
    tx = bx - Math.cos(aim) * (PR + BR + 6);
    if (!behind) tx = bx - dir * (PR + BR + 40);
    else if (Math.abs(b.x - tx) < 40) tx = bx;
  }
  const dx = tx - b.x;
  const spd = Math.abs(dx);
  if (spd > 8) { if (dx > 0) inp.r = 1; else inp.l = 1; }
  const grounded = A.world.frame - b.touch <= 6;
  const dist = Math.hypot(bx - b.x, by - b.y);
  if (grounded && by < b.y - 30 && Math.abs(bx - b.x) < 90 && R() < .6) inp.u = 1;
  if (grounded && !behind && dist < 80 && by < b.y - 10 && R() < .3) inp.u = 1;
  if (dist < PR + BR + 18 && behind !== false) {
    const gdx = M.goals[1 - p.team].x - bx;
    if (gdx * dir > 0 || s === 0) inp.a = 1;
    if (R() < [.3, .45, .6][s]) inp.h = 1;
  }
  if (A.phase !== 'play') { inp.l = inp.r = inp.u = inp.a = inp.h = 0; }
}

const CW = 960, CH = 600;
const partCache = {};

function renderParts(mi) {
  if (partCache[mi]) return partCache[mi];
  const M = MAPS[mi], L = [];
  let dyn = 0;
  for (const s of M.shapes) {
    if (s.t === 'g') { L.push({ s, ghost: 1, dyn: -1 }); continue; }
    const k = s.kind || (s.mv ? 1 : 0);
    L.push({ s, dyn: k === 2 ? dyn++ : -1 });
    if (s.top === 'b') L.push({ s: rc(s.x, s.y - s.h / 2 + 5, s.w, 10, 0, { t: 'b' }), dyn: -1 });
  }
  for (const ch of M.chains || []) {
    for (let i = 0; i < ch.chain.length - 1; i++) {
      const a = ch.chain[i], c = ch.chain[i + 1], len = Math.hypot(c[0] - a[0], c[1] - a[1]) + 3;
      L.push({ s: { w: len, h: ch.th, pts: [[-len / 2, -ch.th / 2], [len / 2, -ch.th / 2], [len / 2, ch.th / 2], [-len / 2, ch.th / 2]], t: 's', plank: 1, x: 0, y: 0, a: 0 }, dyn: dyn++ });
    }
  }
  partCache[mi] = L;
  return L;
}

function mixc(a, b, k) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round((pa >> 16) * (1 - k) + (pb >> 16) * k), g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k), bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

function camFor(mi, cw, ch) {
  const M = MAPS[mi], pad = 46;
  const sc = Math.min((cw - 20) / (M.W + pad), (ch - 20) / (M.H + pad));
  return { sc, ox: (cw - M.W * sc) / 2, oy: (ch - M.H * sc) / 2 + (M.fb ? 8 : 0) };
}

function drawBack(ctx, mi, cw, ch, cam, tm) {
  const M = MAPS[mi], P = PAL[M.pal];
  const g = ctx.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  ctx.save();
  if (M.pal === 'sky' || M.pal === 'grass') {
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 233 + tm * (6 + i * 2)) % (cw + 200)) - 100, y = 60 + (i * 97) % 280;
      for (const [dx, dy, r] of [[0, 0, 26], [28, 6, 20], [-26, 8, 18], [8, -14, 20]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, 7); ctx.fill(); }
    }
  } else if (M.pal === 'night' || M.pal === 'dusk' || M.pal === 'slate') {
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 46; i++) { const x = (i * 211.7) % cw, y = (i * 137.3) % (ch * .8), r = (i % 3) * .5 + .6; ctx.globalAlpha = .4 + .4 * Math.sin(tm * 1.3 + i); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (M.pal !== 'slate') { ctx.fillStyle = 'rgba(255,248,220,.9)'; ctx.beginPath(); ctx.arc(cw * .82, 90, 28, 0, 7); ctx.fill(); ctx.fillStyle = P.bg[0]; ctx.beginPath(); ctx.arc(cw * .82 + 10, 84, 25, 0, 7); ctx.fill(); }
  } else if (M.pal === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 40; i++) { const x = (i * 97.3 + Math.sin(tm + i) * 14) % cw, y = (i * 61.1 + tm * (20 + i % 7 * 4)) % ch; ctx.beginPath(); ctx.arc(x, y, 1.5 + i % 3, 0, 7); ctx.fill(); }
  } else if (M.pal === 'fire') {
    for (let i = 0; i < 26; i++) { const x = (i * 83.7) % cw, y = ch - ((tm * (24 + i % 5 * 8) + i * 53) % ch); ctx.fillStyle = 'rgba(255,' + (140 + i % 4 * 25) + ',60,' + (.2 + (y / ch) * .5) + ')'; ctx.beginPath(); ctx.arc(x + Math.sin(tm + i) * 10, y, 1.5 + i % 3, 0, 7); ctx.fill(); }
  } else if (M.pal === 'mint' || M.pal === 'sand') {
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 190 - 60, ch); ctx.lineTo(i * 190 + 60, 0); ctx.lineTo(i * 190 + 120, 0); ctx.lineTo(i * 190 + 10, ch); ctx.fill(); }
  } else if (M.pal === 'pitch') {
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)'; ctx.fillRect(i * cw / 12, 0, cw / 12, ch); }
  }
  ctx.restore();
  if (M.fb) {
    ctx.save();
    ctx.translate(cam.ox, cam.oy); ctx.scale(cam.sc, cam.sc);
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(M.W / 2, 30); ctx.lineTo(M.W / 2, M.H - 30); ctx.stroke();
    ctx.beginPath(); ctx.arc(M.W / 2, M.H / 2 + 10, 64, 0, 7); ctx.stroke();
    ctx.restore();
  }
}

function pathPoly(ctx, s, pose) {
  const c = Math.cos(pose.a), sn = Math.sin(pose.a);
  ctx.beginPath();
  s.pts.forEach((p, i) => { const x = pose.x + c * p[0] - sn * p[1], y = pose.y + sn * p[0] + c * p[1]; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
}

function drawPart(ctx, pt, pose, P, tm) {
  const s = pt.s;
  const t = s.t;
  ctx.save();
  ctx.lineJoin = 'round';
  if (s.r) {
    ctx.beginPath(); ctx.arc(pose.x, pose.y, s.r, 0, 7);
    if (t === 'g') { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (t === 'b') { ctx.fillStyle = '#45e08a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#146b3a'; ctx.stroke(); ctx.beginPath(); ctx.arc(pose.x, pose.y, s.r * (.45 + .1 * Math.sin(tm * 6)), 0, 7); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.stroke(); }
    else { ctx.fillStyle = P.fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = P.edge; ctx.stroke(); ctx.beginPath(); ctx.arc(pose.x - s.r * .3, pose.y - s.r * .3, s.r * .35, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); }
    ctx.restore();
    return;
  }
  pathPoly(ctx, s, pose);
  if (t === 'g') {
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    return;
  }
  let fill = P.fill, edge = P.edge;
  if (t === 'b') { fill = '#45e08a'; edge = '#146b3a'; }
  else if (t === 'i') { fill = '#bfe9fb'; edge = '#4c8fb4'; }
  else if (t === 'd') { fill = '#d83a3a'; edge = '#5a0c0c'; }
  else if (s.plank) { fill = '#a77a46'; edge = '#4a3015'; }
  ctx.fillStyle = fill; ctx.fill();
  ctx.save(); ctx.clip();
  const b = polyBox(s, pose);
  if (t === 's' && !s.plank) {
    const g = ctx.createLinearGradient(0, b[1], 0, b[3]);
    g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,.18)');
    ctx.fillStyle = g; ctx.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
    if (s.grass) {
      ctx.translate(pose.x, pose.y); ctx.rotate(pose.a);
      ctx.fillStyle = P.top; ctx.fillRect(-s.w / 2 - 2, -s.h / 2 - 2, s.w + 4, 9);
      ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(-s.w / 2 - 2, -s.h / 2 + 7, s.w + 4, 2);
    }
  } else if (t === 'd') {
    ctx.fillStyle = '#5a0c0c';
    for (let x = b[0] - (b[3] - b[1]); x < b[2] + 20; x += 18) { ctx.beginPath(); ctx.moveTo(x, b[3]); ctx.lineTo(x + 8, b[3]); ctx.lineTo(x + 8 + (b[3] - b[1]), b[1]); ctx.lineTo(x + (b[3] - b[1]), b[1]); ctx.fill(); }
  } else if (t === 'b') {
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    const k = (Math.sin(tm * 6) + 1) / 2;
    ctx.globalAlpha = .5 + .3 * k;
    for (let x = b[0]; x < b[2]; x += 20) ctx.fillRect(x, b[1] + 1, 8, 3);
  } else if (t === 'i') {
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillRect(b[0], b[1], b[2] - b[0], 4);
    ctx.globalAlpha = .5; ctx.fillStyle = '#fff';
    for (let x = b[0] + 10; x < b[2]; x += 44) { ctx.beginPath(); ctx.moveTo(x, b[3]); ctx.lineTo(x + 12, b[3]); ctx.lineTo(x + 30, b[1]); ctx.lineTo(x + 18, b[1]); ctx.fill(); }
  }
  ctx.restore();
  pathPoly(ctx, s, pose);
  ctx.lineWidth = 3; ctx.strokeStyle = edge; ctx.stroke();
  ctx.restore();
}

function polyBox(s, pose) {
  const c = Math.cos(pose.a), sn = Math.sin(pose.a);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of s.pts) { const x = pose.x + c * p[0] - sn * p[1], y = pose.y + sn * p[0] + c * p[1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}

function partPose(pt, v) {
  if (pt.dyn >= 0 && v.dy && v.dy[pt.dyn]) { const d = v.dy[pt.dyn]; return { x: d[0], y: d[1], a: d[2] }; }
  if (pt.dyn >= 0) return { x: pt.s.x, y: pt.s.y, a: pt.s.a };
  return posePart(pt.s, v.wt);
}

function drawBall(ctx, x, y, a, r, col, heavy, ringCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const base = heavy ? mixc(col, '#1a1a22', .62) : col;
  const g = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
  g.addColorStop(0, mixc(base, '#ffffff', .5)); g.addColorStop(.5, base); g.addColorStop(1, mixc(base, '#000000', .28));
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = heavy ? 3.4 : 2.4; ctx.strokeStyle = heavy ? '#000' : '#14141c'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r - 1.5, 0);
  ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(r * .46, 0, r * .17, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  if (heavy) { ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); }
  ctx.restore();
  if (ringCol) { ctx.beginPath(); ctx.arc(x, y, r + 3.5, 0, 7); ctx.strokeStyle = ringCol; ctx.lineWidth = 2.6; ctx.stroke(); }
}

function drawFootball(ctx, x, y, a, r) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const g = ctx.createRadialGradient(-r * .3, -r * .35, 2, 0, 0, r);
  g.addColorStop(0, '#fff'); g.addColorStop(1, '#cdd3dc');
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.fillStyle = '#20242c';
  const pent = (px, py, rr) => { ctx.beginPath(); for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * 1.2566; ctx.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); };
  pent(0, 0, r * .36);
  for (let i = 0; i < 5; i++) { const an = i * 1.2566 + .3; pent(Math.cos(an) * r * .88, Math.sin(an) * r * .88, r * .22); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.lineWidth = 2.6; ctx.strokeStyle = '#14141c'; ctx.stroke();
  ctx.restore();
}

function drawArrow(ctx, x, y, a, col) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.strokeStyle = '#14141c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(13, 0); ctx.stroke();
  ctx.strokeStyle = col || '#f2e2b3'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(13, 0); ctx.stroke();
  ctx.fillStyle = '#14141c';
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(9, -5); ctx.lineTo(9, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(10.5, -3); ctx.lineTo(10.5, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col || '#ff5a4a';
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-19, -4.5); ctx.lineTo(-11, -4.5); ctx.lineTo(-8, 0); ctx.lineTo(-11, 4.5); ctx.lineTo(-19, 4.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function makeFx() {
  const ps = [], rings = [];
  return {
    ps, rings, shake: 0,
    burst(x, y, col, n, sp, life, size) {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random() * .7); ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, t: life, col, size: size * (.5 + Math.random() * .6), g: 400 }); }
    },
    ring(x, y, col, r1, life) { rings.push({ x, y, col, r1, life, t: life }); },
    update(dt) {
      for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.t -= dt; if (p.t <= 0) { ps.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (let i = rings.length - 1; i >= 0; i--) { rings[i].t -= dt; if (rings[i].t <= 0) rings.splice(i, 1); }
      this.shake = Math.max(0, this.shake - dt * 30);
    },
    draw(ctx) {
      for (const p of ps) { ctx.globalAlpha = Math.max(0, p.t / p.life); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
      for (const r of rings) { const k = 1 - r.t / r.life; ctx.globalAlpha = (1 - k) * .8; ctx.strokeStyle = r.col; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r1 * (.3 + k), 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  };
}

function drawScene(ctx, v, fx, UI) {
  const mi = v.map, M = MAPS[mi], P = PAL[M.pal];
  const cam = camFor(mi, CW, CH);
  UI.cam = cam;
  const tm = performance.now() / 1000;
  drawBack(ctx, mi, CW, CH, cam, tm);
  ctx.save();
  const sh = fx.shake;
  ctx.translate(cam.ox + (sh ? (Math.random() - .5) * sh : 0), cam.oy + (sh ? (Math.random() - .5) * sh : 0));
  ctx.scale(cam.sc, cam.sc);
  if (!M.fb) {
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    const kx0 = -MARGIN + v.shrink, kx1 = M.W + MARGIN - v.shrink, ky1 = M.H + MARGIN - v.shrink;
    ctx.save();
    ctx.beginPath(); ctx.rect(-900, -900, 3000, 3000); ctx.rect(0, 0, M.W, M.H);
    ctx.fill('evenodd');
    ctx.restore();
    if (v.shrink > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(220,40,40,.28)';
      ctx.beginPath(); ctx.rect(-900, -900, 3000, 3000); ctx.rect(kx0, -900, kx1 - kx0, ky1 + 900);
      ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(255,70,70,.8)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.strokeRect(kx0, -200, kx1 - kx0, ky1 + 200);
      ctx.restore();
    }
  } else {
    for (let t = 0; t < 2; t++) {
      const g = M.goals[t];
      ctx.fillStyle = mixc(TCOL[t], '#ffffff', .0); ctx.globalAlpha = .22;
      ctx.fillRect(g.x - g.w / 2, g.y - g.h / 2, g.w, g.h);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
      for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(g.x - g.w / 2 + i * g.w / 6, g.y - g.h / 2); ctx.lineTo(g.x - g.w / 2 + i * g.w / 6, g.y + g.h / 2); ctx.stroke(); }
      for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(g.x - g.w / 2, g.y - g.h / 2 + i * g.h / 6); ctx.lineTo(g.x + g.w / 2, g.y - g.h / 2 + i * g.h / 6); ctx.stroke(); }
    }
  }
  const parts = renderParts(mi);
  for (const pt of parts) if (pt.ghost) drawPart(ctx, pt, partPose(pt, v), P, tm);
  for (const pt of parts) if (!pt.ghost) drawPart(ctx, pt, partPose(pt, v), P, tm);
  for (const pt of parts) {
    if (pt.s.pin) { ctx.beginPath(); ctx.arc(pt.s.pin[0], pt.s.pin[1], 6, 0, 7); ctx.fillStyle = '#e0e0e0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#222'; ctx.stroke(); }
  }
  for (const ch of M.chains || []) for (const p of [ch.chain[0], ch.chain[ch.chain.length - 1]]) { ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fillStyle = '#ddd'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#222'; ctx.stroke(); }
  for (const p of v.pl) {
    if (p.alive && p.hook) {
      ctx.strokeStyle = '#14141c'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.hook[0], p.hook[1]); ctx.stroke();
      ctx.strokeStyle = mixc(p.col, '#ffffff', .4); ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.hook[0], p.hook[1], 4.5, 0, 7); ctx.fillStyle = '#e8e8e8'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#14141c'; ctx.stroke();
    }
  }
  if (v.bl) drawFootball(ctx, v.bl[0], v.bl[1], v.bl[2], BR);
  for (const a of v.ar) drawArrow(ctx, a[0], a[1], a[2], null);
  for (const p of v.pl) {
    if (!p.alive) continue;
    const ring = M.fb ? TCOL[p.team] : null;
    drawBall(ctx, p.x, p.y, p.a, PR, p.col, p.heavy, ring);
    if (p.kick > 0) { ctx.beginPath(); ctx.arc(p.x, p.y, PR + 9, 0, 7); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3; ctx.stroke(); }
  }
  fx.draw(ctx);
  ctx.font = '800 ' + (11.5 * Math.min(1.7, 1 + ((UI.hs || 1) - 1) * .6)) + 'px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (const p of v.pl) {
    if (!p.alive) continue;
    const y = p.y - PR - 8;
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,12,24,.85)';
    ctx.strokeText(p.name, p.x, y);
    ctx.fillStyle = p.me ? '#ffe680' : '#fff';
    ctx.fillText(p.name, p.x, y);
    if (p.me && v.phase === 'count') { ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.moveTo(p.x - 5, y - 16); ctx.lineTo(p.x + 5, y - 16); ctx.lineTo(p.x, y - 9); ctx.fill(); }
  }
  ctx.restore();
  drawHud(ctx, v, UI, cam);
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function outText(ctx, s, x, y, fill, stroke, lw) {
  ctx.lineWidth = lw || 5; ctx.strokeStyle = stroke || 'rgba(10,12,24,.9)'; ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

function drawHud(ctx, v, UI, cam) {
  const M = MAPS[v.map], fb = M.fb, hs = UI.hs || 1, W = CW / hs, H = CH / hs;
  ctx.save();
  ctx.scale(hs, hs);
  ctx.textBaseline = 'alphabetic';
  if (fb) {
    const cx = W / 2, y = 34;
    rrect(ctx, cx - 120, y - 24, 240, 40, 12); ctx.fillStyle = 'rgba(8,12,28,.72)'; ctx.fill();
    ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = TCOL[0]; ctx.fillText(String(v.scores[0]), cx - 70, y + 7);
    ctx.fillStyle = TCOL[1]; ctx.fillText(String(v.scores[1]), cx + 70, y + 7);
    ctx.fillStyle = '#fff'; ctx.font = '900 14px system-ui, sans-serif'; ctx.fillText('FIRST TO ' + v.target, cx, y + 5);
    ctx.font = '800 10px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.65)';
    ctx.fillText('RED', cx - 70, y - 13); ctx.fillText('BLUE', cx + 70, y - 13);
  } else {
    const rows = v.pl.map((p, i) => ({ p, s: v.scores[i] }));
    const rh = 22, x = 12, y = 12;
    const w = 168, h = rows.length * rh + 26;
    rrect(ctx, x, y, w, h, 10); ctx.fillStyle = 'rgba(8,12,28,.62)'; ctx.fill();
    ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.fillText('FIRST TO ' + v.target, x + 10, y + 16);
    rows.forEach((r, i) => {
      const yy = y + 22 + i * rh;
      ctx.globalAlpha = r.p.alive || v.phase === 'count' ? 1 : .45;
      ctx.beginPath(); ctx.arc(x + 17, yy + 11, 6.5, 0, 7); ctx.fillStyle = r.p.col; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#000'; ctx.stroke();
      ctx.font = '800 12.5px system-ui, sans-serif'; ctx.fillStyle = r.p.me ? '#ffe680' : '#fff';
      ctx.fillText(r.p.name.length > 11 ? r.p.name.slice(0, 10) + '.' : r.p.name, x + 30, yy + 15);
      ctx.textAlign = 'right'; ctx.font = '900 14px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(String(r.s), x + w - 10, yy + 15); ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    });
  }
  ctx.textAlign = 'center';
  ctx.font = '800 11px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.7)';
  const lbl = 'ROUND ' + v.round + '  ·  ' + M.name.toUpperCase();
  if (fb) ctx.fillText(lbl, W / 2, 66); else ctx.fillText(lbl, W / 2, 20);
  const ph = v.phase;
  if (ph === 'count') {
    const n = Math.ceil(v.pt);
    if (v.pt > 0) {
      ctx.font = '900 86px system-ui, sans-serif';
      const k = 1 - (v.pt - Math.floor(v.pt));
      ctx.save(); ctx.translate(W / 2, H / 2 - 10); ctx.scale(1 + k * .25, 1 + k * .25);
      ctx.globalAlpha = Math.max(0, Math.min(1, v.pt * 2.5));
      outText(ctx, n > 3 ? 'GET READY' : String(n), 0, 30, '#fff', 'rgba(20,30,70,.9)', 10);
      ctx.restore();
    }
  } else if (ph === 'play' && v.play < .7) {
    ctx.font = '900 70px system-ui, sans-serif';
    ctx.globalAlpha = 1 - v.play / .7;
    outText(ctx, 'GO!', W / 2, H / 2 + 20, '#ffe680', 'rgba(60,30,0,.9)', 10);
    ctx.globalAlpha = 1;
  } else if (ph === 'rend' || ph === 'mend') {
    let txt = '', col = '#fff';
    if (fb) { if (v.win >= 0) { txt = 'GOAL!'; col = TCOL[v.win]; } }
    else if (v.win >= 0 && v.pl[v.win]) { txt = v.pl[v.win].name === 'You' ? 'You win the round' : v.pl[v.win].name + ' wins the round'; col = v.pl[v.win].col; }
    else txt = 'Draw';
    ctx.font = '900 44px system-ui, sans-serif';
    outText(ctx, txt, W / 2, H / 2 - 10, mixc(col, '#ffffff', .25), 'rgba(10,14,30,.92)', 9);
    if (fb && v.win >= 0) { ctx.font = '800 20px system-ui, sans-serif'; outText(ctx, (v.win === 0 ? 'RED' : 'BLUE') + ' scores', W / 2, H / 2 + 26, '#fff', 'rgba(10,14,30,.92)', 6); }
  }
  if (v.shrink > 0 && ph === 'play') {
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.globalAlpha = .6 + .4 * Math.sin(performance.now() / 160);
    outText(ctx, 'THE ARENA IS CLOSING IN', W / 2, H - 22, '#ff8a80', 'rgba(40,0,0,.9)', 6);
    ctx.globalAlpha = 1;
  }
  const me = UI.me >= 0 ? v.pl[UI.me] : null;
  ctx.scale(1 / hs, 1 / hs);
  if (me && me.alive && (v.mode === 1 || v.mode === 2) && UI.aim && !UI.touch) {
    const ax = UI.aim.x * cam.sc + cam.ox, ay = UI.aim.y * cam.sc + cam.oy;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, 9, 0, 7); ctx.moveTo(ax - 15, ay); ctx.lineTo(ax - 4, ay); ctx.moveTo(ax + 4, ay); ctx.lineTo(ax + 15, ay); ctx.moveTo(ax, ay - 15); ctx.lineTo(ax, ay - 4); ctx.moveTo(ax, ay + 4); ctx.lineTo(ax, ay + 15); ctx.stroke();
    const mx = me.x * cam.sc + cam.ox, my = me.y * cam.sc + cam.oy;
    ctx.setLineDash([3, 7]); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ax, ay); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.scale(hs, hs);
  if (me && !me.alive && ph === 'play' && !fb) {
    ctx.font = '800 14px system-ui, sans-serif';
    outText(ctx, 'You are out. Watching the rest of the round…', W / 2, H - 20, '#fff', 'rgba(10,14,30,.9)', 5);
  }
  if (UI.hint > 0 && ph !== 'mend') {
    ctx.globalAlpha = Math.min(1, UI.hint);
    ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
    outText(ctx, UI.hintText, W / 2, H - 8, '#fff', 'rgba(10,14,30,.9)', 4);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawPreview(cv, mi) {
  const ctx = cv.getContext('2d'), M = MAPS[mi], P = PAL[M.pal];
  const w = cv.width, h = cv.height;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, P.bg[0]); g.addColorStop(1, P.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const sc = Math.min(w / (M.W + 20), h / (M.H + 20));
  ctx.save();
  ctx.translate((w - M.W * sc) / 2, (h - M.H * sc) / 2); ctx.scale(sc, sc);
  const v = { wt: 0, dy: null };
  for (const pt of renderParts(mi)) drawPart(ctx, pt, partPose(pt, v), P, 0);
  ctx.restore();
}

const BK_CSS = `.gm-bonk{gap:0}
.gm-bonk .bk-wrap{position:relative;width:min(100%,960px,calc((100dvh - var(--goff,250px))*1.6));margin:0 auto;border-radius:var(--r);overflow:hidden;background:#101830;box-shadow:0 0 0 1px var(--line);touch-action:none;-webkit-user-select:none;user-select:none}
.gm-bonk .bk-wrap canvas{display:block;width:100% !important;height:auto;aspect-ratio:960/600;border-radius:0;background:#101830;cursor:crosshair}
.gm-bonk .bk-ui{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:10px;background:rgba(8,14,36,.74);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);overflow:auto;font-family:var(--sans);color:#fff}
.gm-bonk .bk-ui[hidden]{display:none}
.gm-bonk .bk-card{width:100%;max-width:760px;margin:auto;text-align:center}
.gm-bonk .bk-logo{display:inline-flex;align-items:center;gap:10px;font:900 italic clamp(34px,7vw,58px)/1 var(--sans);letter-spacing:-.02em;color:#fff;text-shadow:0 4px 0 #1b3a8a,0 0 24px rgba(90,140,255,.55)}
.gm-bonk .bk-logo i{display:inline-block;width:.8em;height:.8em;border-radius:50%;background:radial-gradient(circle at 32% 30%,#fff 0,#ffd95a 22%,#f08a30 70%,#a04a10);box-shadow:0 0 0 3px #14141c;animation:bkbob 1.6s ease-in-out infinite}
.gm-bonk .bk-logo span{color:#ffd95a}
@keyframes bkbob{50%{transform:translateY(-8px) rotate(30deg)}}
.gm-bonk .bk-tag{margin:4px 0 12px;font-weight:800;font-size:14px;color:#b9c8f5}
.gm-bonk .bk-modes{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.gm-bonk .bk-mode{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 6px;border:2px solid #2d4284;border-radius:14px;background:#15234f;color:#fff;cursor:pointer;font-family:var(--sans);transition:transform .12s,border-color .12s,background .12s}
.gm-bonk .bk-mode:hover{transform:translateY(-2px);border-color:#6f93ff}
.gm-bonk .bk-mode.on{border-color:#ffd95a;background:#233a80;box-shadow:0 0 0 3px rgba(255,217,90,.25)}
.gm-bonk .bk-mode canvas{width:52px;height:34px;border-radius:6px}
.gm-bonk .bk-mode b{font-size:14px;font-weight:900}
.gm-bonk .bk-desc{margin:8px 0 2px;min-height:34px;font-weight:700;font-size:12.5px;color:#c7d3fb}
.gm-bonk .bk-opts{display:flex;flex-direction:column;gap:7px;margin-top:6px;align-items:center}
.gm-bonk .bk-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;width:100%}
.gm-bonk .bk-row>span{font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.07em;color:#8ea3e6;min-width:70px;text-align:right}
.gm-bonk .bk-seg{display:inline-flex;flex-wrap:wrap;justify-content:center;background:#0d1638;border-radius:999px;padding:3px}
.gm-bonk .bk-seg button{border:0;background:none;font:800 12.5px var(--sans);color:#9fb2ee;padding:6px 11px;border-radius:999px;cursor:pointer;min-height:32px}
.gm-bonk .bk-seg button.on{background:#ffd95a;color:#1b1b2e}
.gm-bonk .bk-maps{display:flex;gap:6px;overflow-x:auto;max-width:100%;padding:3px;scrollbar-width:thin}
.gm-bonk .bk-map{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px;border:2px solid transparent;border-radius:10px;background:#0d1638;color:#c7d3fb;cursor:pointer;font:800 10px var(--sans)}
.gm-bonk .bk-map canvas{width:84px;height:56px;border-radius:6px;display:block}
.gm-bonk .bk-map.on{border-color:#ffd95a;color:#fff}
.gm-bonk .bk-sw{display:inline-flex;gap:5px}
.gm-bonk .bk-sw button{width:24px;height:24px;border-radius:50%;border:2px solid #14141c;cursor:pointer;padding:0}
.gm-bonk .bk-sw button.on{box-shadow:0 0 0 3px #ffd95a}
.gm-bonk .bk-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.gm-bonk .bk-b{border:0;border-radius:999px;min-height:44px;padding:0 24px;font:900 15px var(--sans);color:#fff;background:#3a69e8;cursor:pointer;box-shadow:0 4px 0 #1f3f9c;transition:transform .1s}
.gm-bonk .bk-b:hover{transform:translateY(-2px)}
.gm-bonk .bk-b:active{transform:translateY(2px);box-shadow:0 1px 0 #1f3f9c}
.gm-bonk .bk-b.g{background:#2fbf5b;box-shadow:0 4px 0 #17803a}
.gm-bonk .bk-b.y{background:#ffd95a;color:#1b1b2e;box-shadow:0 4px 0 #b99318}
.gm-bonk .bk-b.s{background:#44507c;box-shadow:0 4px 0 #262f52;min-height:38px;font-size:13px;padding:0 16px}
.gm-bonk .bk-pan h3{margin:2px 0 4px;font:900 clamp(26px,5vw,40px)/1.05 var(--sans);letter-spacing:-.02em}
.gm-bonk .bk-pan p{margin:0 0 10px;color:#c7d3fb;font-weight:700;font-size:14px}
.gm-bonk .bk-k{display:inline-block;margin-bottom:6px;padding:4px 11px;border-radius:999px;background:#233a80;font-size:11px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#ffd95a}
.gm-bonk .bk-sb{display:flex;flex-direction:column;gap:5px;max-width:320px;margin:8px auto 12px}
.gm-bonk .bk-sb div{display:flex;align-items:center;gap:9px;padding:6px 12px;border-radius:10px;background:#15234f;font-weight:800;font-size:14px}
.gm-bonk .bk-sb div.w{background:#3a3a14;box-shadow:inset 0 0 0 2px #ffd95a}
.gm-bonk .bk-sb i{width:14px;height:14px;border-radius:50%;border:2px solid #14141c;flex:none}
.gm-bonk .bk-sb b{margin-left:auto;font-size:17px}
.gm-bonk .bk-how{text-align:left;max-width:560px;margin:0 auto 6px;font-size:13px;line-height:1.5;font-weight:700;color:#d6defc}
.gm-bonk .bk-how kbd{display:inline-block;padding:1px 7px;border-radius:6px;background:#0d1638;border:1px solid #3d539a;font:800 12px var(--sans);color:#ffd95a}
.gm-bonk .bk-how li{margin:3px 0}
.gm-bonk .bk-mb{position:absolute;right:8px;top:8px;z-index:4;width:36px;height:36px;border-radius:50%;border:0;background:rgba(8,14,36,.55);color:#fff;display:grid;place-items:center;cursor:pointer}
.gm-bonk .bk-mb[hidden]{display:none}
.gm-bonk .bk-mb.arm{width:auto;padding:0 14px;border-radius:999px;background:#d8342c;font:900 13px var(--sans)}
.gm-bonk .bk-tc{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;justify-content:space-between;align-items:flex-end;padding:8px 10px;pointer-events:none}
.gm-bonk .bk-tc[hidden]{display:none}
.gm-bonk .bk-tc div{display:flex;gap:8px;align-items:flex-end}
.gm-bonk .bk-tc button{pointer-events:auto;width:58px;height:58px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(20,34,90,.55);color:#fff;font:900 16px var(--sans);touch-action:none;display:grid;place-items:center;padding:0}
.gm-bonk .bk-tc button.on{background:rgba(255,217,90,.7);color:#1b1b2e}
.gm-bonk .bk-tc button[hidden]{display:none}
@media (max-width:700px) and (orientation:portrait){.gm-bonk .bk-wrap{width:100%;aspect-ratio:3/4;container-type:inline-size;max-height:calc(100dvh - var(--goff,250px));background:#0c1330}.gm-bonk .bk-wrap canvas{position:absolute;left:0;top:0}.gm-bonk .bk-tc{top:62.5cqw;align-items:center;padding:6px 12px calc(10px + env(safe-area-inset-bottom,0px))}.gm-bonk .bk-tc button{width:66px;height:66px;font-size:20px}.gm-bonk .bk-tc div{gap:10px}.gm-bonk .bk-tc div+div{max-width:152px;flex-wrap:wrap;justify-content:flex-end;flex-direction:row-reverse}.gm-bonk .bk-tc{align-items:flex-end}.gm-bonk .bk-mode canvas{display:none}.gm-bonk .bk-modes{grid-template-columns:repeat(4,1fr)}.gm-bonk .bk-mode{padding:10px 2px}.gm-bonk .bk-logo{font-size:38px}}
@media (max-width:640px){.gm-bonk .bk-row>span{min-width:0;width:100%;text-align:center}.gm-bonk .bk-ui{align-items:flex-start}}`;

const BK_ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="38" r="14" fill="currentColor" fill-opacity=".18"/><circle cx="46" cy="22" r="9"/><path d="M33 34l7-7M24 38h.01M8 54h48"/></svg>';

Ameplay.register({
  id: BK_ID,
  title: 'Bonk.io',
  category: 'Action',
  tint: '#f08a30',
  blurb: 'Physics ball arena: bonk your rivals off the map in Classic, Arrows, Grapple and Football.',
  help: '<kbd>←</kbd><kbd>→</kbd> roll · <kbd>↑</kbd> jump · <kbd>X</kbd> heavy · <kbd>Space</kbd>/click shoot, hook or kick · mouse aims · touch buttons · online 2 to 8',
  better: 'high',
  format: v => v + ' wins',
  width: 960,
  _t: { PH, MAPS, makeArena, MODES, mapsFor },
  icon: BK_ICON,
  css: BK_CSS,
  mount(root, api) {
    const coarse = matchMedia('(pointer: coarse)').matches;
    const saved = Object.assign({ mode: 0, map: -1, target: 3, bots: 3, skill: 1, deadly: 0, team: 2, col: 0, rw: 0, seen: 0 }, api.load() || {});
    const persist = () => api.save(saved);
    let myName = 'You';
    try { const p = JSON.parse(localStorage.getItem('gameplay:profile') || 'null'); if (p && (p.username || p.displayName)) myName = String(p.username || p.displayName).slice(0, 14); } catch (e) {}
    const wrap = document.createElement('div');
    wrap.className = 'bk-wrap';
    root.append(wrap);
    const cvo = api.canvas(CW, CH, wrap);
    const cv = cvo.canvas, ctx = cvo.ctx;
    const ui = document.createElement('div');
    ui.className = 'bk-ui';
    wrap.append(ui);
    const mb = document.createElement('button');
    mb.className = 'bk-mb'; mb.type = 'button'; mb.hidden = true; mb.setAttribute('aria-label', 'Menu');
    mb.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
    wrap.append(mb);
    const tc = document.createElement('div');
    tc.className = 'bk-tc'; tc.hidden = true;
    tc.innerHTML = '<div><button data-k="l">◀</button><button data-k="r">▶</button></div><div><button data-k="d" hidden>▼</button><button data-k="h">X</button><button data-k="a">●</button><button data-k="u">▲</button></div>';
    wrap.append(tc);

    const snd = (() => {
      let ac = null;
      const t = (f, d, ty, v, f2, dl) => {
        if (api.muted) return;
        try {
          ac = ac || new (window.AudioContext || window.webkitAudioContext)();
          if (ac.state === 'suspended') ac.resume();
          const n = ac.currentTime + (dl || 0), o = ac.createOscillator(), g = ac.createGain();
          o.type = ty; o.frequency.setValueAtTime(f, n);
          if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
          g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d);
          o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .03);
        } catch (e) {}
      };
      return {
        t,
        bonk: v => t(150 + Math.min(v, 900) * .22, .1, 'triangle', Math.min(.14, .035 + v / 8000), 70),
        pop: () => { t(480, .28, 'sawtooth', .05, 70); t(900, .12, 'square', .03, 200); },
        jump: () => t(320, .09, 'sine', .035, 560),
        shoot: () => t(980, .13, 'square', .02, 260),
        hook: () => t(200, .12, 'square', .035, 60),
        kick: () => t(130, .15, 'triangle', .13, 55),
        beep: () => t(660, .12, 'sine', .07),
        go: () => t(1040, .3, 'sine', .08),
        win: () => [523, 659, 784, 1046].forEach((f, i) => t(f, .22, 'triangle', .07, 0, i * .09)),
        goal: () => { [392, 523, 659, 784].forEach((f, i) => t(f, .3, 'sawtooth', .04, 0, i * .08)); t(120, .5, 'triangle', .1, 50); },
        lose: () => t(330, .5, 'sine', .07, 120)
      };
    })();

    const fx = makeFx();
    const demoCfg = () => ({ mode: 0, map: -1, target: 999, seed: (Math.random() * 1e9) | 0, players: [0, 1, 2, 3].map(i => ({ name: BOT_NAMES[i], bot: true, skill: 1, col: PCOL[i + 1] })) });
    const G = { state: 'menu', A: null, demo: null, me: -1, pl: [], mode: 0, role: null, hooked: false, pids: [], buf: [], off: 0, offSet: false, isq: 0, lastSend: 0, lastSig: '', gv: null, lastCount: -1, seq: 0 };
    const UI = { me: -1, aim: { x: 365, y: 250 }, touch: coarse, cam: camFor(0, CW, CH), hint: 0, hintText: '' };
    const keys = new Set();
    const touchKeys = { l: 0, r: 0, u: 0, d: 0, h: 0, a: 0 };
    let mouseA = 0, touchAim = 0, menuOpts = null;

    const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyX: 'h', ShiftLeft: 'h', ShiftRight: 'h', Space: 'a', KeyZ: 'a' };
    api.on(window, 'keydown', e => {
      const k = KEYMAP[e.code];
      if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
      if (!ui.hidden) return;
      e.preventDefault();
      keys.add(e.code);
    });
    api.on(window, 'keyup', e => { keys.delete(e.code); });
    api.on(window, 'blur', () => keys.clear());

    function readInput() {
      const o = { l: 0, r: 0, u: 0, d: 0, h: 0, a: 0, ax: UI.aim.x, ay: UI.aim.y };
      for (const c of keys) { const k = KEYMAP[c]; if (k) o[k] = 1; }
      for (const k in touchKeys) if (touchKeys[k]) o[k] = 1;
      if (mouseA || touchAim) o.a = 1;
      return o;
    }

    function toWorld(e) {
      const p = cvo.toLocal(e), c = UI.cam;
      return { x: (p.x - c.ox) / c.sc, y: (p.y - c.oy) / c.sc };
    }
    api.on(cv, 'pointermove', e => { if (e.pointerType === 'mouse' || touchAim) UI.aim = toWorld(e); });
    api.on(cv, 'pointerdown', e => {
      UI.aim = toWorld(e);
      if (e.pointerType === 'mouse') { if (e.button === 0) mouseA = 1; }
      else if (G.mode === 1 || G.mode === 2) { touchAim = e.pointerId; touchKeys.a = 0; }
      if (e.pointerType !== 'mouse') UI.touch = true;
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
    });
    const pu = e => { if (e.pointerType === 'mouse') mouseA = 0; else if (touchAim === e.pointerId) touchAim = 0; };
    api.on(cv, 'pointerup', pu);
    api.on(cv, 'pointercancel', pu);
    api.on(cv, 'contextmenu', e => e.preventDefault());
    api.on(window, 'pointerup', e => { if (e.pointerType === 'mouse') mouseA = 0; });

    const tcDown = new Map();
    api.on(tc, 'pointerdown', e => {
      const b = e.target.closest('button[data-k]');
      if (!b) return;
      e.preventDefault(); UI.touch = true;
      touchKeys[b.dataset.k] = 1; b.classList.add('on'); tcDown.set(e.pointerId, b);
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
    });
    const tcUp = e => { const b = tcDown.get(e.pointerId); if (!b) return; touchKeys[b.dataset.k] = 0; b.classList.remove('on'); tcDown.delete(e.pointerId); };
    api.on(tc, 'pointerup', tcUp); api.on(tc, 'pointercancel', tcUp);

    function setTouchLayout(mode) {
      tc.hidden = !(coarse || UI.touch) || ui.hidden === false;
      const bd = tc.querySelector('[data-k="d"]'), ba = tc.querySelector('[data-k="a"]');
      bd.hidden = mode !== 2; ba.hidden = mode === 0;
      ba.textContent = mode === 1 ? '➶' : mode === 2 ? '⚓' : '⚽';
    }

    function colOf(i) { return PCOL[i % PCOL.length]; }

    function panel(html, onClick) {
      ui.hidden = false; ui.innerHTML = html;
      ui.onclick = e => { const b = e.target.closest('[data-a]'); if (b && onClick) { snd.t(520, .05, 'sine', .05); onClick(b.dataset.a, b); } };
      tc.hidden = true;
    }
    function hidePanel() { ui.hidden = true; ui.innerHTML = ''; ui.onclick = null; setTouchLayout(G.mode); tc.hidden = !(coarse || UI.touch); }

    const seg = (k, opts, cur) => `<div class="bk-seg" data-k="${k}">${opts.map(([v, t]) => `<button data-a="opt" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;

    function showMenu() {
      G.state = 'menu'; mb.hidden = true; tc.hidden = true; G.A = null; G.gv = null; G.role = null; G.me = -1; UI.me = -1;
      if (api.net.role) api.net.close();
      try { sessionStorage.removeItem('gameplay:bksave'); } catch (e) {}
      if (!G.demo) { G.demo = makeArena(demoCfg()); G.demo.start(); }
      renderMenu();
    }

    function renderMenu() {
      const m = saved.mode, fb = m === 3;
      const maps = mapsFor(m);
      if (saved.map >= 0 && !maps.includes(saved.map)) saved.map = -1;
      const botOpts = fb ? seg('team', [[1, '1 v 1'], [2, '2 v 2'], [3, '3 v 3'], [4, '4 v 4']], saved.team) : seg('bots', [1, 2, 3, 4, 5, 6, 7].map(n => [n, String(n)]), saved.bots);
      const tgt = fb ? seg('target', [[3, '3 goals'], [5, '5 goals'], [7, '7 goals'], [10, '10 goals']], saved.target) : seg('target', [[1, '1 win'], [3, '3 wins'], [5, '5 wins'], [7, '7 wins'], [10, '10 wins']], saved.target);
      ui.hidden = false;
      ui.innerHTML = `<div class="bk-card"><div class="bk-logo"><i></i>BONK<span>.IO</span></div><div class="bk-tag">Roll, bonk and shove everyone off the map.</div>
<div class="bk-modes">${MODES.map((md, i) => `<button class="bk-mode ${i === m ? 'on' : ''}" data-a="mode" data-v="${i}"><canvas width="104" height="68" data-pv="${mapsFor(i)[0]}"></canvas><b>${md.name}</b></button>`).join('')}</div>
<div class="bk-desc">${MODES[m].desc}</div>
<div class="bk-opts"><div class="bk-row"><span>Map</span><div class="bk-maps"><button class="bk-map ${saved.map < 0 ? 'on' : ''}" data-a="map" data-v="-1"><canvas width="168" height="112" data-rnd="1"></canvas>Random</button>${maps.map(i => `<button class="bk-map ${saved.map === i ? 'on' : ''}" data-a="map" data-v="${i}"><canvas width="168" height="112" data-pv="${i}"></canvas>${MAPS[i].name}</button>`).join('')}</div></div>
<div class="bk-row"><span>First to</span>${tgt}</div>
<div class="bk-row"><span>${fb ? 'Teams' : 'Opponents'}</span>${botOpts}</div>
<div class="bk-row"><span>Bots</span>${seg('skill', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']], saved.skill)}</div>
${m === 1 ? `<div class="bk-row"><span>Arrows</span>${seg('deadly', [[0, 'Knockback'], [1, 'Deadly']], saved.deadly)}</div>` : ''}
<div class="bk-row"><span>Your ball</span><div class="bk-sw">${PCOL.map((c, i) => `<button data-a="col" data-v="${i}" class="${saved.col === i ? 'on' : ''}" style="background:${c}" aria-label="Color ${i + 1}"></button>`).join('')}</div></div></div>
<div class="bk-btns"><button class="bk-b g" data-a="play">Play vs bots</button><button class="bk-b" data-a="online">Play online</button><button class="bk-b s" data-a="how">How to play</button></div>${saved.rw ? `<p class="bk-tag" style="margin:8px 0 0">Rounds won: ${saved.rw}</p>` : ''}</div>`;
      ui.onclick = e => { const b = e.target.closest('[data-a]'); if (b) menuClick(b); };
      ui.querySelectorAll('canvas[data-pv]').forEach(c => drawPreview(c, +c.dataset.pv));
      ui.querySelectorAll('canvas[data-rnd]').forEach(c => { const x = c.getContext('2d'); x.fillStyle = '#0d1638'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#ffd95a'; x.font = '900 70px system-ui'; x.textAlign = 'center'; x.fillText('?', c.width / 2, c.height / 2 + 24); });
      const sel = ui.querySelector('.bk-map.on'); if (sel) { try { sel.parentNode.scrollLeft = Math.max(0, sel.offsetLeft - 120); } catch (e) {} }
    }

    function menuClick(b) {
      const a = b.dataset.a, v = b.dataset.v;
      snd.t(520, .05, 'sine', .05);
      if (a === 'mode') { saved.mode = +v; saved.map = -1; if (saved.mode === 3 && ![3, 5, 7, 10].includes(saved.target)) saved.target = 3; persist(); renderMenu(); }
      else if (a === 'map') { saved.map = +v; persist(); renderMenu(); }
      else if (a === 'opt') { const k = b.parentNode.dataset.k; saved[k] = +v; persist(); renderMenu(); }
      else if (a === 'col') { saved.col = +v; persist(); renderMenu(); }
      else if (a === 'play') startSolo();
      else if (a === 'online') goOnline();
      else if (a === 'how') showHow();
    }

    function showHow() {
      panel(`<div class="bk-card bk-pan"><span class="bk-k">How to play</span><h3>Bonk.io</h3><ul class="bk-how"><li><kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> roll left and right, <kbd>↑</kbd> / <kbd>W</kbd> jump when touching something, <kbd>↓</kbd> / <kbd>S</kbd> dive.</li><li><kbd>X</kbd> or <kbd>Shift</kbd> (hold) turns you heavy: more mass, harder bonks, slower rolling.</li><li><b>Classic</b>: ball collisions only. Fall off the map or touch a red death surface and you are out. Last ball standing wins the round.</li><li><b>Arrows</b>: aim with the mouse, <kbd>Space</kbd> or click shoots. Arrows knock rivals away (or kill, in Deadly mode).</li><li><b>Grapple</b>: hold click or <kbd>Space</kbd> to hook what you aim at, <kbd>↓</kbd> reels the rope in, release to let go. You can hook rivals too.</li><li><b>Football</b>: push or kick (<kbd>Space</kbd>) the big ball into the other goal.</li><li>Green surfaces are bouncy, pale blue ones are icy, red ones are deadly and dashed ones are only decoration.</li><li>Touch: on-screen buttons, tap the arena to aim and shoot.</li></ul><div class="bk-btns"><button class="bk-b" data-a="back">Back</button></div></div>`, () => renderMenu());
    }

    function soloCfg() {
      const fb = saved.mode === 3;
      const pl = [];
      const used = new Set([saved.col]);
      const free = () => { for (let i = 0; i < PCOL.length; i++) if (!used.has(i)) { used.add(i); return i; } return 0; };
      if (fb) {
        const k = saved.team;
        pl.push({ name: myName, col: PCOL[saved.col], team: 0 });
        let bn = 0;
        for (let i = 1; i < k * 2; i++) { const team = i % 2; pl.push({ name: BOT_NAMES[bn++ % BOT_NAMES.length], bot: true, skill: saved.skill, col: PCOL[free()], team }); }
      } else {
        pl.push({ name: myName, col: PCOL[saved.col] });
        for (let i = 0; i < saved.bots; i++) pl.push({ name: BOT_NAMES[i % BOT_NAMES.length], bot: true, skill: saved.skill, col: PCOL[free()] });
      }
      return { mode: saved.mode, map: saved.map, target: saved.target, deadly: !!saved.deadly, seed: (Math.random() * 1e9) | 0, players: pl, first: 1 };
    }

    function begin(A, me, state) {
      G.A = A; G.pl = A.players; G.me = me; UI.me = me; G.state = state; G.mode = A.mode; G.lastCount = -1;
      mb.hidden = false; fx.ps.length = 0; fx.rings.length = 0;
      UI.hint = 7; UI.hintText = hintFor(A.mode);
      hidePanel(); setTouchLayout(A.mode);
      api.score(saved.rw);
    }
    function hintFor(m) {
      if (UI.touch) return ['Buttons to roll and jump · hold X to get heavy', 'Tap the arena to aim and shoot arrows', 'Tap to hook a target · ▼ reels in', 'Push the ball into the other goal'][m];
      return ['Arrows roll · Up jump · hold X to get heavy', 'Aim with the mouse · click or Space to shoot', 'Hold click or Space to hook · Down reels in', 'Push the ball into the other goal · Space kicks'][m];
    }

    function startSolo() {
      const A = makeArena(soloCfg());
      A.start();
      begin(A, 0, 'solo');
    }

    function lerp(a, b, k) { return a + (b - a) * k; }

    function viewOf(A, al) {
      const w = A.world;
      const v = { map: A.map, wt: w ? w.t : 0, mode: A.mode, phase: A.phase, pt: Math.max(0, A.pt), play: A.play, round: A.round, target: A.cfg.target, scores: A.scores, shrink: A.shrink, win: A.winner, pl: [], ar: [], bl: null, dy: null };
      for (const p of A.players) {
        const b = p.body;
        const o = { alive: p.alive, col: p.col, name: p.bot ? p.name : p.name, team: p.team, heavy: p.heavy, kick: p.kick, me: p.i === G.me, hook: null, x: 0, y: 0, a: 0 };
        if (b && p.alive) { o.x = lerp(p.ox == null ? b.x : p.ox, b.x, al); o.y = lerp(p.oy == null ? b.y : p.oy, b.y, al); o.a = lerp(p.oa == null ? b.a : p.oa, b.a, al); if (p.hook && p.hook.j.px != null) o.hook = [p.hook.j.px, p.hook.j.py]; }
        v.pl.push(o);
      }
      if (w) {
        for (const a of A.arrows) v.ar.push([lerp(a.ox == null ? a.x : a.ox, a.x, al), lerp(a.oy == null ? a.y : a.oy, a.y, al), a.a]);
        if (A.ball) v.bl = [lerp(A.ball.ox == null ? A.ball.x : A.ball.ox, A.ball.x, al), lerp(A.ball.oy == null ? A.ball.y : A.ball.oy, A.ball.y, al), A.ball.a];
        v.dy = A.dyn.map(b => [lerp(b.ox == null ? b.x : b.ox, b.x, al), lerp(b.oy == null ? b.y : b.oy, b.y, al), b.a]);
      }
      return v;
    }

    function handleEv(e, v) {
      switch (e.k) {
        case 'hit':
          fx.burst(e.x, e.y, '#fff', Math.min(9, 2 + e.v / 120), 120 + e.v * .15, .35, 2.2);
          if (e.v > 520) fx.shake = Math.min(7, fx.shake + e.v / 260);
          snd.bonk(e.v);
          break;
        case 'die': fx.burst(e.x, e.y, e.col, 30, 300, .9, 4.4); fx.ring(e.x, e.y, e.col, 52, .6); fx.shake = 8; snd.pop(); break;
        case 'jump': fx.burst(e.x, e.y, 'rgba(255,255,255,.8)', 4, 70, .3, 2); snd.jump(); break;
        case 'shoot': snd.shoot(); break;
        case 'hook': fx.ring(e.x, e.y, e.ok ? '#fff' : 'rgba(255,255,255,.4)', 14, .3); snd.hook(); break;
        case 'kick': fx.burst(e.x, e.y, '#fff', 10, 220, .4, 3); fx.ring(e.x, e.y, '#fff', 36, .3); snd.kick(); break;
        case 'goal': for (let i = 0; i < 70; i++) fx.burst(e.x, e.y, ['#ffd95a', TCOL[e.team], '#fff'][i % 3], 1, 420, 1.3, 4); fx.shake = 9; snd.goal(); break;
        case 'respawn': fx.ring(e.x, e.y, e.col, 40, .5); break;
        case 'go': snd.go(); break;
        case 'rend':
          if (G.me >= 0 && e.win >= 0) {
            const mine = G.mode === 3 ? (e.win === (G.pl[G.me] && G.pl[G.me].team)) : e.win === G.me;
            if (mine && G.mode !== 3) { saved.rw++; persist(); api.score(saved.rw); api.submit(saved.rw); }
            if (mine) snd.win(); else if (G.mode !== 3) snd.lose();
          }
          break;
        case 'round': fx.ps.length = 0; fx.rings.length = 0; break;
      }
    }

    function matchOver(mw, scores) {
      G.state = G.state === 'guest' ? 'guest' : G.state;
      mb.hidden = true;
      const A = G.A, gv = G.gv;
      const pls = A ? A.players : G.pl;
      const fb = G.mode === 3;
      const name = fb ? (mw === 0 ? 'Red' : 'Blue') + ' team' : pls[mw].name;
      const meWon = fb ? (G.me >= 0 && pls[G.me].team === mw) : mw === G.me;
      let rows = '';
      if (fb) rows = [0, 1].map(t => `<div class="${t === mw ? 'w' : ''}"><i style="background:${TCOL[t]}"></i>${t ? 'Blue' : 'Red'}<b>${scores[t]}</b></div>`).join('');
      else rows = pls.map((p, i) => ({ p, s: scores[i] })).sort((a, b) => b.s - a.s).map(r => `<div class="${pls[mw] === r.p ? 'w' : ''}"><i style="background:${r.p.col}"></i>${r.p.name}<b>${r.s}</b></div>`).join('');
      const online = G.state === 'host' || G.state === 'guest';
      const btns = G.state === 'guest' ? '<p>Waiting for the host…</p><div class="bk-btns"><button class="bk-b s" data-a="leave">Leave</button></div>'
        : online ? '<div class="bk-btns"><button class="bk-b g" data-a="lobby">Rematch</button><button class="bk-b s" data-a="leave">Leave</button></div>'
        : '<div class="bk-btns"><button class="bk-b g" data-a="again">Play again</button><button class="bk-b s" data-a="menu">Menu</button></div>';
      if (meWon) snd.win();
      panel(`<div class="bk-card bk-pan"><span class="bk-k">${meWon ? 'Victory' : 'Match over'}</span><h3>${meWon && !fb ? 'You win!' : name + ' wins!'}</h3><div class="bk-sb">${rows}</div>${btns}</div>`, a => {
        if (a === 'again') { const c = soloCfg(); const A2 = makeArena(c); A2.start(); begin(A2, 0, 'solo'); }
        else if (a === 'menu' || a === 'leave') showMenu();
        else if (a === 'lobby') goOnline();
      });
    }

    const MBI = mb.innerHTML;
    api.on(mb, 'click', () => {
      if ((G.state === 'host' || G.state === 'guest') && !mb.classList.contains('arm')) {
        mb.classList.add('arm'); mb.textContent = 'Leave?';
        api.timeout(() => { mb.classList.remove('arm'); mb.innerHTML = MBI; }, 2500);
        return;
      }
      mb.classList.remove('arm'); mb.innerHTML = MBI;
      showMenu();
    });

    function pushHostSave(sc, rd) {
      const A = G.A;
      if (G.state !== 'host' || !A) return;
      try {
        sessionStorage.setItem('gameplay:bksave', JSON.stringify({ code: api.net.code, at: Date.now(), mode: A.mode, map: A.cfg.map, target: A.cfg.target, deadly: !!A.cfg.deadly, size: G.size, bots: G.botsOn, sc, rd, names: A.players.map(p => p.bot ? null : p.name), teams: A.players.map(p => p.team) }));
      } catch (e) {}
    }

    function hookNet() {
      G.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !G.role) return;
        if (G.role === 'host') {
          if (d.t === 'i') {
            const i = G.pids.indexOf(from);
            if (i < 1 || !G.A) return;
            if (!d.r) { if (!(d.s > (G.is[from] || 0))) return; G.is[from] = d.s; }
            const p = G.A.players[i], k = d.k | 0;
            if (p && !p.bot) p.inp = { l: k & 1, r: (k >> 1) & 1, u: (k >> 2) & 1, d: (k >> 3) & 1, h: (k >> 4) & 1, a: (k >> 5) & 1, ax: +d.ax || 0, ay: +d.ay || 0 };
          }
          return;
        }
        if (d.t === 'cfg') guestCfg(d);
        else if (d.t === 'ev') guestEv(d);
        else if (d.t === 's') {
          d.rt = performance.now();
          const o = d.rt - d.T;
          G.off = G.offSet ? Math.min(o, G.off + 1) : o; G.offSet = true;
          const B = G.buf;
          let j = B.length;
          while (j > 0 && B[j - 1].T > d.T) j--;
          if (j > 0 && B[j - 1].T === d.T) return;
          B.splice(j, 0, d);
          if (B.length > 40) B.splice(0, B.length - 40);
        }
      });
      api.net.on('leave', p => {
        if (G.role !== 'host' || !p || !G.A) return;
        const i = G.pids.indexOf(p.id);
        if (i < 1) return;
        const pl = G.A.players[i];
        G.pids[i] = null;
        if (pl && !pl.bot) { pl.bot = true; pl.skill = saved.skill; pl.name = pl.name.slice(0, 11) + ' (bot)'; pl.inp = { l: 0, r: 0, u: 0, d: 0, h: 0, a: 0, ax: 0, ay: 0 }; api.toast(p.name + ' left. A bot takes over.'); sendCfgAll(); }
      });
      api.net.on('rejoin', p => {
        if (G.role !== 'host' || !p || !G.A) return;
        const i = G.pids.indexOf(p.id);
        if (i < 1) return;
        sendCfg(p.id, i);
        api.net.sendTo(p.id, stateMsg());
      });
      api.net.on('lobby', () => { if (G.role === 'guest') goOnline(); });
      api.net.on('close', why => {
        if (!G.role) return;
        G.role = null; G.state = 'left'; mb.hidden = true; G.gv = null;
        panel(`<div class="bk-card bk-pan"><span class="bk-k">Online</span><h3>${why === 'kicked' ? 'You were removed' : why === 'host-left' ? 'The host left' : 'Connection lost'}</h3><p>${why === 'host-left' ? 'The host ended the game.' : why === 'kicked' ? 'The host removed you from the game.' : 'The connection to the host was lost.'}</p><div class="bk-btns"><button class="bk-b" data-a="lobby">Online lobby</button><button class="bk-b s" data-a="menu">Menu</button></div></div>`, a => { if (a === 'lobby') goOnline(); else showMenu(); });
        snd.lose();
      });
    }

    function cfgMsg(i) {
      const A = G.A;
      return { t: 'cfg', me: i, mode: A.mode, map: A.cfg.map, target: A.cfg.target, deadly: !!A.cfg.deadly, pl: A.players.map(p => ({ n: p.name, c: p.col, t: p.team, b: p.bot ? 1 : 0 })) };
    }
    function stateMsg() {
      const A = G.A;
      return { t: 'ev', e: [], ph: A.phase, pt: A.pt, sc: A.scores.slice(), rd: A.round, map: A.map, win: A.winner, mw: A.matchWinner, T: A.clock, play: A.play };
    }
    function sendCfg(id, i) { api.net.sendTo(id, cfgMsg(i)); }
    function sendCfgAll() { G.pids.forEach((id, i) => { if (i && id) sendCfg(id, i); }); }

    function guestCfg(d) {
      G.state = 'guest'; G.mode = d.mode; G.me = d.me; UI.me = d.me; G.buf = []; G.offSet = false; G.pl = d.pl.map(p => ({ name: p.n, col: p.c, team: p.t, bot: !!p.b }));
      G.gv = { map: d.map >= 0 ? d.map : mapsFor(d.mode)[0], mode: d.mode, target: d.target, deadly: d.deadly, phase: 'count', pt: 2, play: 0, round: 0, scores: G.mode === 3 ? [0, 0] : d.pl.map(() => 0), win: -1, shrink: 0, mw: -1 };
      mb.hidden = false; fx.ps.length = 0; fx.rings.length = 0;
      UI.hint = 7; UI.hintText = hintFor(d.mode);
      hidePanel(); setTouchLayout(d.mode);
    }
    const PHN = { count: 0, play: 1, rend: 2, mend: 3 }, PHS = ['count', 'play', 'rend', 'mend'];

    function guestEv(d) {
      const g = G.gv;
      if (!g) return;
      if (d.ph != null) { g.at = performance.now(); g.phase = d.ph; g.pt = d.pt; g.scores = d.sc; g.round = d.rd; g.win = d.win; g.mw = d.mw; if (d.map != null && d.map !== g.map) { g.map = d.map; } if (d.play != null) g.play = d.play; }
      for (const e of d.e) {
        if (e.k === 'round') { g.map = e.map; G.buf = []; G.offSet = false; }
        handleEv(e, g);
        if (e.k === 'mend') { matchOver(e.mw, g.scores); }
      }
    }

    function guestView(now) {
      const g = G.gv, B = G.buf;
      if (!g) return null;
      const el = (now - (g.at || now)) / 1000, v = { map: g.map, wt: 0, mode: g.mode, phase: g.phase, pt: Math.max(0, g.pt - (g.phase === 'play' ? 0 : el)), play: g.play + (g.phase === 'play' ? el : 0), round: g.round, target: g.target, scores: g.scores, shrink: 0, win: g.win, pl: [], ar: [], bl: null, dy: null };
      const n = G.pl.length;
      const mk = i => ({ alive: false, col: G.pl[i].col, name: G.pl[i].name, team: G.pl[i].team, heavy: false, kick: 0, me: i === G.me, hook: null, x: 0, y: 0, a: 0 });
      for (let i = 0; i < n; i++) v.pl.push(mk(i));
      if (!B.length) return v;
      const r = now - G.off - 95;
      while (B.length > 2 && B[1].T <= r) B.shift();
      const A = B[0], C = B.length > 1 ? B[1] : A;
      const al = C === A ? 0 : Math.max(0, Math.min(1, (r - A.T) / (C.T - A.T)));
      const ang = (a, b) => { let d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return a + d * al; };
      v.wt = lerp(A.wt, C.wt, al); v.shrink = al > .5 ? C.sh : A.sh;
      for (let i = 0; i < n; i++) {
        const a = A.p[i], c = C.p[i] || a, o = v.pl[i];
        if (!a) continue;
        const f = al > .5 ? c[3] : a[3];
        o.alive = !!(f & 1); o.heavy = !!(f & 2); o.kick = (f & 8) ? .1 : 0;
        o.x = lerp(a[0], c[0], al); o.y = lerp(a[1], c[1], al); o.a = ang(a[2], c[2]);
        if (f & 4) o.hook = [c[4], c[5]];
      }
      const pm = new Map(A.ar.map(q => [q[0], q]));
      for (const q of C.ar) { const p0 = pm.get(q[0]) || q; v.ar.push([lerp(p0[1], q[1], al), lerp(p0[2], q[2], al), q[3]]); }
      if (C.bl) { const a = A.bl || C.bl; v.bl = [lerp(a[0], C.bl[0], al), lerp(a[1], C.bl[1], al), ang(a[2], C.bl[2])]; }
      v.dy = C.dy.map((c, i) => { const a = A.dy[i] || c; return [lerp(a[0], c[0], al), lerp(a[1], c[1], al), ang(a[2], c[2])]; });
      return v;
    }

    function snapOf(A) {
      const R = x => Math.round(x * 10) / 10, Rr = x => Math.round(x * 100) / 100;
      const M = MAPS[A.map];
      return {
        t: 's', T: Math.round(A.clock), wt: Rr(A.world.t), sh: Math.round(A.shrink),
        p: A.players.map(p => {
          const b = p.body;
          if (!p.alive || !b) return [0, 0, 0, 0, 0, 0];
          const f = 1 | (p.heavy ? 2 : 0) | (p.hook ? 4 : 0) | (p.kick > 0 ? 8 : 0);
          return p.hook ? [R(b.x), R(b.y), Rr(b.a), f, R(p.hook.j.px), R(p.hook.j.py)] : [R(b.x), R(b.y), Rr(b.a), f, 0, 0];
        }),
        ar: A.arrows.map(a => [a.id, R(a.x), R(a.y), Rr(a.a)]),
        bl: A.ball ? [R(A.ball.x), R(A.ball.y), Rr(A.ball.a)] : 0,
        dy: A.dyn.map(b => [R(b.x), R(b.y), Rr(b.a)])
      };
    }

    function hostLoopNet(evs) {
      const A = G.A;
      if (evs.length) {
        const out = evs.filter(e => e.k !== 'hit' || e.v > 260).slice(0, 24);
        api.net.send({ t: 'ev', e: out, ph: A.phase, pt: A.pt, sc: A.scores.slice(), rd: A.round, map: A.map, win: A.winner, mw: A.matchWinner, play: A.play });
      }
      if (A.world && Math.abs(A.ticks - (G.snapTick || 0)) >= 2) { G.snapTick = A.ticks; api.net.send(snapOf(A), true); }
    }

    function guestInputSend(now) {
      const o = readInput();
      const k = o.l | (o.r << 1) | (o.u << 2) | (o.d << 3) | (o.h << 4) | (o.a << 5);
      const ax = Math.round(o.ax), ay = Math.round(o.ay);
      const hard = String(k);
      const sig = k + ',' + ax + ',' + ay;
      if (sig !== G.lastSig || now - G.lastSend > 120) {
        const ch = hard !== G.lastHard;
        G.lastSig = sig; G.lastHard = hard; G.lastSend = now;
        api.net.send({ t: 'i', k, ax, ay, s: ++G.isq, r: ch ? 1 : 0 }, !ch);
      }
    }

    async function goOnline() {
      if (!G.hooked) hookNet();
      G.state = 'lobby'; G.role = null; ui.hidden = true; mb.hidden = true; tc.hidden = true; G.A = null; G.gv = null;
      const r = await api.net.room({ title: 'Bonk.io', sizes: [2, 3, 4, 5, 6, 7, 8], defaultSize: 4, min: 2, max: 8, bots: true });
      if (!api.alive) return;
      if (!r) { showMenu(); return; }
      G.role = r.role; G.is = {};
      if (r.role === 'host') hostPrep(r);
      else panel('<div class="bk-card bk-pan"><span class="bk-k">Online</span><h3>Connected</h3><p>Waiting for the host to start…</p><div class="bk-btns"><button class="bk-b s" data-a="leave">Leave</button></div></div>', () => showMenu());
    }

    function onlinePlayers(r) {
      const fb = saved.mode === 3;
      const humans = r.players.slice(0, 8);
      const size = Math.max(humans.length, +r.size || humans.length);
      const nb = r.bots ? size - humans.length : 0;
      const pl = humans.map((h, i) => ({ name: h.name, col: PCOL[i], team: fb ? i % 2 : undefined }));
      for (let i = 0; i < nb; i++) { const k = humans.length + i; pl.push({ name: BOT_NAMES[i % BOT_NAMES.length], bot: true, skill: saved.skill, col: PCOL[k % PCOL.length], team: fb ? k % 2 : undefined }); }
      return { pl, pids: humans.map(h => h.id), size, botsOn: !!r.bots };
    }

    function hostPrep(r) {
      G.lastRoom = r;
      let sv = null;
      try {
        const x = JSON.parse(sessionStorage.getItem('gameplay:bksave') || 'null');
        if (x && x.code === api.net.code && Date.now() - x.at < 432e5) sv = x;
      } catch (e) {}
      const keep = saved.mode;
      if (sv) saved.mode = sv.mode;
      const op = onlinePlayers(r);
      G.size = op.size; G.botsOn = op.botsOn;
      if (sv && (sv.names.length !== op.pl.length || sv.names.filter(Boolean).length !== op.pl.filter(p => !p.bot).length)) { sv = null; saved.mode = keep; }
      if (!sv) return hostBegin(op, null);
      panel(`<div class="bk-card bk-pan"><span class="bk-k">Online</span><h3>Match in progress</h3><p>Saved match: ${MODES[sv.mode].name}, round ${sv.rd + 1}, score ${sv.sc.join(' - ')}.</p><div class="bk-btns"><button class="bk-b g" data-a="resume">Resume match</button><button class="bk-b y" data-a="new">New match</button><button class="bk-b s" data-a="leave">Leave</button></div></div>`, a => {
        if (a === 'resume') hostBegin(op, sv);
        else if (a === 'new') { saved.mode = keep; hostBegin(onlinePlayers(r), null); }
        else showMenu();
      });
    }

    function hostBegin(op, sv) {
      const cfg = { mode: saved.mode, map: sv ? sv.map : saved.map, target: sv ? sv.target : saved.target, deadly: sv ? sv.deadly : !!saved.deadly, seed: (Math.random() * 1e9) | 0, players: op.pl, first: 1 };
      let order = op.pl;
      G.pids = op.pids.slice();
      if (sv) {
        const hum = op.pl.filter(p => !p.bot), bots = op.pl.filter(p => p.bot);
        const seat = sv.names.map(() => null);
        seat[0] = hum.shift();
        sv.names.forEach((n, i) => { if (i && n) { const k = hum.findIndex(p => p.name === n); if (k >= 0) seat[i] = hum.splice(k, 1)[0]; } });
        sv.names.forEach((n, i) => { if (!seat[i]) seat[i] = n ? hum.shift() : bots.shift(); });
        order = seat;
        G.pids = order.map(p => { const k = op.pl.indexOf(p); return k >= 0 && k < op.pids.length ? op.pids[k] : null; });
        order.forEach((p, i) => { p.col = PCOL[i % PCOL.length]; if (sv.teams && cfg.mode === 3) p.team = sv.teams[i]; });
        cfg.players = order;
      }
      const A = makeArena(cfg);
      if (sv) { A.start(sv.sc, sv.rd); } else A.start();
      G.A = A;
      G.pl = A.players;
      begin(A, 0, 'host');
      G.role = 'host';
      for (let i = 1; i < A.players.length; i++) if (G.pids[i]) sendCfg(G.pids[i], i);
      pushHostSave(A.scores.slice(), A.round - 1);
    }

    function onMend(A, scores, mw) {
      try { sessionStorage.removeItem('gameplay:bksave'); } catch (e) {}
      matchOver(mw, scores);
    }

    let hsT = 0;
    api.loop((dt, now) => {
      fx.update(dt);
      if ((hsT -= dt) < 0) { hsT = .5; UI.hs = Math.max(1, Math.min(2.2, 700 / (cv.clientWidth || 960))); }
      if (UI.hint > 0) UI.hint -= dt * .6;
      if (G.state === 'solo' || G.state === 'host') {
        const A = G.A;
        if (!A) return;
        const me = A.players[G.me];
        if (me && !me.bot) { const o = readInput(); if (!me.alive) { o.l = o.r = o.u = o.d = o.h = o.a = 0; } me.inp = o; }
        const al = A.advance(dt);
        const evs = A.drain();
        const v0 = viewOf(A, al);
        for (const e of evs) { handleEv(e, v0); if (e.k === 'rend') { pushHostSave(A.scores.slice(), A.round); } if (e.k === 'mend') onMend(A, A.scores, e.mw); }
        if (G.state === 'host') hostLoopNet(evs);
        const v = viewOf(A, al);
        if (A.phase === 'count') { const c = Math.ceil(A.pt); if (c !== G.lastCount && c <= 3 && c > 0) { snd.beep(); } G.lastCount = c; }
        drawScene(ctx, v, fx, UI);
      } else if (G.state === 'guest') {
        guestInputSend(now);
        const v = guestView(now);
        if (v) {
          if (v.phase === 'count') { const c = Math.ceil(v.pt); if (c !== G.lastCount && c <= 3 && c > 0) snd.beep(); G.lastCount = c; }
          drawScene(ctx, v, fx, UI);
        }
      } else if (G.demo) {
        const A = G.demo;
        const al = A.advance(dt);
        A.drain();
        if (A.phase === 'mend') { A.start(); }
        drawScene(ctx, viewOf(A, al), fx, UI);
      } else {
        ctx.fillStyle = '#101830'; ctx.fillRect(0, 0, CW, CH);
      }
    });

    const bgEnd = bgHost(api, root, () => G.state === 'host' && !!G.A, d => {
      const A = G.A;
      if (!A || G.state !== 'host') return;
      const al = A.advance(d), evs = A.drain(), v0 = viewOf(A, al);
      for (const e of evs) { handleEv(e, v0); if (e.k === 'rend') pushHostSave(A.scores.slice(), A.round); if (e.k === 'mend') onMend(A, A.scores, e.mw); }
      hostLoopNet(evs);
    });
    root.__bk = { G };
    G.demo = makeArena(demoCfg()); G.demo.start();
    if (api.net.invite) { G.state = 'menu'; goOnline(); }
    else showMenu();
    return { destroy() { bgEnd(); try { snd.t(1, .01, 'sine', .0001); } catch (e) {} } };
  }
});

Ameplay.covers[BK_ID] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="bkc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4fb8"/><stop offset="1" stop-color="#0f1a45"/></linearGradient><radialGradient id="bkc-b" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffd95a"/><stop offset=".75" stop-color="#f08a30"/><stop offset="1" stop-color="#a04a10"/></radialGradient></defs><rect width="400" height="300" fill="url(#bkc-g)"/><path d="M0 232h160l30 10h60l30-10h120v68H0z" fill="#1c2a5c" stroke="#0a1030" stroke-width="5"/><rect x="40" y="206" width="130" height="26" rx="4" fill="#4b5ca8" stroke="#0a1030" stroke-width="5"/><rect x="236" y="168" width="124" height="22" rx="4" fill="#3fbf6a" stroke="#0a1030" stroke-width="5"/><g stroke="#0a1030" stroke-width="5"><circle cx="118" cy="176" r="30" fill="url(#bkc-b)"/><circle cx="278" cy="136" r="30" fill="#3f8fe0"/><circle cx="196" cy="96" r="30" fill="#e8524a"/></g><g stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M222 110l22 20M170 80l-20-14M144 160l-26-26" fill="none"/></g><circle cx="108" cy="168" r="6" fill="#0a1030"/><circle cx="270" cy="128" r="6" fill="#0a1030"/><circle cx="188" cy="88" r="6" fill="#0a1030"/><text x="200" y="40" text-anchor="middle" font-family="system-ui,sans-serif" font-size="34" font-weight="900" font-style="italic" fill="#fff" stroke="#0a1030" stroke-width="6" paint-order="stroke">BONK</text></svg>`;

}
})();
