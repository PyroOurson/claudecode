
(() => {
  'use strict';
  const ID = 'rocket-soccer';

  const CFG = {
    hz: 120, g: 650,
    X: 4144, Y: 5056, H: 2096, corner: 8048, ramp: 256, ceilR: 490, cornerR: 900,
    goalW: 892.755, goalH: 642.775, goalD: 880, postK: 24, goalR: 100, goalLine: 5060.25,
    ballR: 91.75, ballRest: 93.65, ballVis: 93.25, ballMax: 6000, ballDrag: 0.03, ballCR: 0.6, ballMu: 0.35, ballMaxW: 6, ballMass: 30, ballRestV: 10, ballGap: 1.915, ballSplit: 0.8,
    carMass: 180, carRest: 17.02, carRespawnZ: 36,
    carMax: 2300, boostGround: 2975 / 3, boostAir: 3175 / 3, airThrottle: 200 / 3,
    boostUse: 100 / 3, boostMin: 0.1, superStart: 2200, superKeep: 2100, superKeepT: 1,
    facets: 8, rampBack: 160, rampBlend: 400, thrWheel: 400, brakeWheel: 875, rollK: 113.73963 * 60, fricK: 60, stopV: 25, coastBrake: 0.15,
    jumpImp: 875 / 3, jumpAcc: 4375 / 3, jumpMin: 0.025, jumpMax: 0.2, jumpPad: 1 / 40, jumpPre: 0.62, dodgeWindow: 1.25, dodgeDead: 0.5,
    flipImp: 500, flipTime: 0.65, flipZDamp: 0.35, flipZStart: 0.15, flipZEnd: 0.21, flipSide: 1.9, flipBack: 2.5, flipBackX: 16 / 15, flipTX: 260, flipTY: 224, flipLock: 0.3,
    airT: [130, 95, 400], airD: [30, 20, 50], torqueK: Math.PI * 2 / 65536 * 1000, maxW: 5.5,
    afImp: 200, afTorque: 50, afTime: 0.4, afNormZ: Math.SQRT1_2, afRoll: 2.8, arForce: 100, arTorque: 80,
    susK: 500, susC: 25, susR: 40, susTravel: 12, susSub: 2.5, susScale: [36 - 1 / 4, 54 + 1 / 4 + 1.5 / 100],
    sticky: 0.5, slideRise: 5, slideFall: 2, hbLat: 0.1, worldMu: 0.3, worldCR: 0.3, worldRestV: 10, worldSplit: 0.8, splitTurn: 0.1, boxMargin: 2, solverIt: 10, carCarMu: 0.09, carCarCR: 0.1, carCarGap: 1.855, carBallMu: 2,
    padBig: [100, 10, 208], padSmall: [12, 4, 144], padH: 95, padZ: [73.05, 70.05],
    kickBoost: 100 / 3, demoTime: 3, bumpCD: 0.25, bumpFwd: 64.5,
    steer: [[0, .53356], [500, .3193], [1000, .18203], [1500, .1057], [1750, .08507], [3000, .03454]],
    slideSteer: [[0, .39235], [2500, .1261]],
    drive: [[0, 1], [1400, .1], [1410, 0]],
    latF: [[0, 1], [1, .2]], hbLong: [[0, .5], [1, .9]], noStick: [[0, .1], [.7075, .5], [1, 1]],
    hit: [[0, .65], [500, .65], [2300, .55], [4600, .3]],
    bumpG: [[0, 5 / 6], [1400, 1100], [2200, 1530]], bumpA: [[0, 5 / 6], [1400, 1390], [2200, 1945]], bumpUp: [[0, 2 / 6], [1400, 278], [2200, 417]],
    spawns: [[-2049.43, -2558.46, .25], [2049.43, -2558.46, .75], [-256.18, -3837.7, .5], [256.18, -3837.7, .5], [0, -4605.2, .5]],
    respawns: [[-2305.61, -4605.2], [-2689.88, -4605.2], [2305.61, -4605.2], [2689.88, -4605.2]],
    big: [[-3586.51, 0], [3586.51, 0], [-3074.15, 4093.54], [3074.15, 4093.54], [-3074.15, -4093.54], [3074.15, -4093.54]],
    small: [[0, -4237.46], [-1793.25, -4181.49], [1793.25, -4181.49], [-940.66, -3306.02], [940.66, -3306.02], [0, -2814.31], [-3586.51, -2482.51], [3586.51, -2482.51], [-1789.25, -2298.62], [1789.25, -2298.62], [-2049.43, -1035.38], [0, -1023.39], [2049.43, -1035.38], [-1024.72, 0], [1024.72, 0], [-2049.43, 1035.38], [0, 1023.39], [2049.43, 1035.38], [-1789.25, 2298.62], [1789.25, 2298.62], [-3586.51, 2482.51], [3586.51, 2482.51], [0, 2814.31], [-940.66, 3306.02], [940.66, 3306.02], [-1793.25, 4181.49], [1793.25, 4181.49], [0, 4237.46]],
    cam: { fov: 110, dist: 270, height: 100, angle: -3, stiff: 0.35, swivel: 4, trans: 1, invert: true, shake: false, ballCam: true },
    camK: { rateA: 6.32, rateB: 2.03, rateC: 4.14, nRate: -10.46, stiffK: 2.427, fastRate: -13.39, slowRate: -2.03, ballLift: 0.005, ballPitch: 0.8, ballRate: -8.59,
      distLag: 0.05, distLagMin: -50, fovSup: 10, fovRateSup: 40, fovSpeed: 5, fovRate: 25, roll: -0.1, swivelBack: 3, lookPitch: Math.PI / 3, lookYaw: -Math.PI * 13 / 18, pitchMax: Math.PI * 17 / 36 },
    input: { dz: 0.12, trigger: 0.15, lookDz: 0.3 },
    rules: { countdown: 3, goalT: 3, replayMax: 10, replayLead: 2, replayPre: 4, aftermath: 3, slowPre: 0.25, slowPost: 0.1, slowRate: 0.25, slowDef: 200 },
    pts: { goal: 100, assist: 50, save: 50, epicSave: 75, shot: 20, clear: 20, center: 10, aerial: 25, demo: 10, first: 10 }
  };

  const PHYS = {
    default: { hb: [60.5, 43.15, 19.4], off: [13.9, 0, 20.82545], gap: 1.855, cz: 20.82545, wf: [51.5208, 25.7003, 12.53], wb: [-33.9722, 29.3003, 15.03], sr: [38.83545, 37.13545] },
    flat: { hb: [65.5, 42.7, 16.975], off: [9.02, 0, 15.825], gap: 1.615, cz: 15.825, wf: [50.6065, 30.91005, 12.03], wb: [-35.0165, 32.81005, 13.53], sr: [34.035, 33.935] },
  };
  const BODIES = {
    octane: { name: 'Octane', hitbox: 'Octane', ph: 'default', wf: [51.25, 25.9, 12.5], wb: [-33.75, 29.5, 15] },
    fennec: { name: 'Fennec', hitbox: 'Octane', ph: 'default', wf: [51.25, 25.9, 12.5], wb: [-33.75, 29.5, 15] },
    dominus: { name: 'Dominus', hitbox: 'Dominus', ph: 'flat', wf: [50.3, 31.1, 12], wb: [-34.75, 33, 13.5] },
  };
  const BODY_IDS = Object.keys(BODIES);
  Object.assign(BODIES, {
    breakout: { name: 'Breakout', hitbox: 'Dominus', ph: 'flat', wf: [51.5, 26.67, 13.5], wb: [-35.75, 35, 15] },
    merc: { name: 'Merc', hitbox: 'Octane', ph: 'default', wf: [51.25, 25.9, 15], wb: [-33.75, 29.5, 15] },
    venom: { name: 'Venom', hitbox: 'Octane', ph: 'default', wf: [51.25, 25.9, 12.5], wb: [-34, 29.5, 15] },
    paladin: { name: 'Paladin', hitbox: 'Dominus', ph: 'flat', mdl: 'dominus', wf: [49.97, 27.8, 12.5], wb: [-35.43, 20.28, 17] }
  });
  for (const k in BODIES) if (!BODY_IDS.includes(k)) BODY_IDS.push(k);
  const DEF_BODY = 'octane';
  const TAU = Math.PI * 2, BR = CFG.ballR, BRW = CFG.ballRest;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const curve = (c, x) => {
    if (x <= c[0][0]) return c[0][1];
    for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const a = c[i - 1], b = c[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    return c[c.length - 1][1];
  };
  const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const vset = (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; };
  const vcopy = (o, a) => vset(o, a.x, a.y, a.z);
  const vdot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const vlen = a => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
  const vadd = (o, a, s) => { o.x += a.x * s; o.y += a.y * s; o.z += a.z * s; return o; };
  const vscale = (o, s) => { o.x *= s; o.y *= s; o.z *= s; return o; };
  const vcross = (o, a, b) => vset(o, a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const vnorm = o => { const l = vlen(o); return l > 1e-9 ? vscale(o, 1 / l) : o; };
  function vrot(o, ax, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), d = vdot(ax, o) * (1 - c);
    return vset(o, o.x * c + (ax.y * o.z - ax.z * o.y) * s + ax.x * d, o.y * c + (ax.z * o.x - ax.x * o.z) * s + ax.y * d, o.z * c + (ax.x * o.y - ax.y * o.x) * s + ax.z * d);
  }


  const RR = CFG.ramp, AX = CFG.X - RR, AY = CFG.Y - RR, AC = CFG.corner - RR * Math.SQRT2;
  const GW = CFG.goalW, GH = CFG.goalH, GB = CFG.Y + CFG.goalD, PK = CFG.postK, HT = CFG.H, V1 = AC - AX, V2 = AC - AY, GR = CFG.goalR;
  function segD(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    let t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = px - ax - dx * t, ey = py - ay - dy * t;
    return Math.sqrt(ex * ex + ey * ey);
  }
  const RCN = CFG.cornerR, CXN = CFG.X - RCN, CYN = CFG.Y - RCN, CCN = CFG.corner - RCN * Math.SQRT2, W1N = CCN - CXN, W2N = CCN - CYN;
  function octR(x, y) {
    const s = Math.max(x - CXN, y - CYN, (x + y - CCN) * Math.SQRT1_2);
    if (s <= 0) return s;
    return Math.min(segD(x, y, CXN, -W1N, CXN, W1N), segD(x, y, CXN, W1N, W2N, CYN), segD(x, y, W2N, CYN, -W2N, CYN));
  }
  const FN = CFG.facets, FT = [], FC = [], FS = [];
  for (let k = 0; k < FN; k++) { const a = Math.PI / 2 * (k + 0.5) / FN; FC.push(Math.cos(a)); FS.push(Math.sin(a)); if (k) FT.push(Math.tan(Math.PI / 2 * k / FN)); }
  const FK = Math.cos(Math.PI / 4 / FN), RBK = CFG.rampBack, RBL = 1 / CFG.rampBlend;
  function fil(h, v, r) {
    const p = r - h, q = r - v;
    if (p <= 0 || q <= 0) return h < v ? h : v;
    let k = 0;
    while (k < FN - 1 && q > p * FT[k]) k++;
    return r * FK - p * FC[k] - q * FS[k];
  }
  const SFZ = RCN >= Math.max(RR, CFG.rampBack, CFG.ceilR) ? Math.min(RCN, HT / 2) : -Infinity;
  function sdf(x, y, z) {
    const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y;
    if (z <= SFZ && ax <= CXN && ay <= CYN && ax + ay <= CCN) return z;
    const h = RCN - octR(ax, ay), sb = ay - AY - Math.max(ax - AX, (ax + ay - AC) * Math.SQRT1_2);
    const wb = sb * RBL + 0.5, rf = wb <= 0 ? RR : wb >= 1 ? RBK : RR + (RBK - RR) * wb;
    const df = fil(h, z, rf), dc = fil(h, HT - z, CFG.ceilR);
    let d = df < dc ? df : dc;
    const qa = GR - GW + ax, qb = GR - GB + ay, qc = GR - GH + z, qd = GR - z;
    let dg;
    if (qa <= 0 && qb <= 0 && qc <= 0 && qd <= 0) dg = Math.min(GW - ax, GH - z, GB - ay);
    else { const a = qa > 0 ? qa : 0, b = qb > 0 ? qb : 0, e = qc > 0 ? qc : 0, f = qd > 0 ? qd : 0; dg = GR - Math.sqrt(a * a + b * b + e * e + f * f); }
    const hk = PK - Math.abs(d - dg);
    d = (d > dg ? d : dg) + (hk > 0 ? hk * hk / (4 * PK) : 0);
    return d < z ? d : z;
  }
  function sdfN(x, y, z, o) {
    o.x = sdf(x + 1, y, z) - sdf(x - 1, y, z); o.y = sdf(x, y + 1, z) - sdf(x, y - 1, z); o.z = sdf(x, y, z + 1) - sdf(x, y, z - 1);
    const l = Math.sqrt(o.x * o.x + o.y * o.y + o.z * o.z) || 1;
    o.x /= l; o.y /= l; o.z /= l;
    return o;
  }


  const makeBall = () => ({ p: v3(0, 0, CFG.ballRest), v: v3(), w: v3(), v0: v3(), n: v3(0, 0, 1), floor: false, hidden: false, scored: false });
  function bounce(b, n, vn, vp) {
    const v = b.v, w = b.w, e = -vp > CFG.ballRestV ? CFG.ballCR : 0, dn = -e * vp - vn;
    const sx = v.x - n.x * vn + BR * (n.y * w.z - n.z * w.y), sy = v.y - n.y * vn + BR * (n.z * w.x - n.x * w.z), sz = v.z - n.z * vn + BR * (n.x * w.y - n.y * w.x);
    v.x += n.x * dn; v.y += n.y * dn; v.z += n.z * dn;
    const sl = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (sl > 1e-3) {
      const k = Math.min(sl / 3.5, CFG.ballMu * dn) / sl, fx = -sx * k, fy = -sy * k, fz = -sz * k, A = 2.5 / BR;
      v.x += fx; v.y += fy; v.z += fz;
      w.x += A * (fy * n.z - fz * n.y); w.y += A * (fz * n.x - fx * n.z); w.z += A * (fx * n.y - fy * n.x);
    }
  }
  function ballStep(b, dt) { const imp = ballPre(b, dt); ballMove(b, dt); return imp; }
  function ballPre(b, dt) {
    const p = b.p, v = b.v;
    vscale(v, Math.pow(1 - CFG.ballDrag, dt));
    const px = v.x, py = v.y, pz = v.z;
    vset(b.v0, px, py, pz);
    v.z -= CFG.g * dt;
    b.floor = false;
    let imp = 0;
    const d = sdf(p.x, p.y, p.z);
    if (d < BR + CFG.ballGap) {
      const n = sdfN(p.x, p.y, p.z, b.n), vn = vdot(v, n);
      if (vn < 0) { const vp = px * n.x + py * n.y + pz * n.z; imp = -vp; bounce(b, n, vn, vp); }
      if (d < BR) vadd(p, n, CFG.ballSplit * (BR - d));
      if (n.z > 0.7 && p.z < BRW + 30) b.floor = true;
    }
    return imp;
  }
  function ballMove(b, dt) {
    const p = b.p, v = b.v, w = b.w;
    vadd(p, v, dt);
    const sp = vlen(v);
    if (sp > CFG.ballMax) vscale(v, CFG.ballMax / sp);
    const wl = vlen(w);
    if (wl > CFG.ballMaxW) vscale(w, CFG.ballMaxW / wl);
  }


  const CC = {};
  function carCfg(id) {
    if (CC[id]) return CC[id];
    const b = PHYS[BODIES[id].ph] || PHYS.default, h = b.hb, o = b.off, m3 = CFG.carMass / 3;
    const I = [m3 * (h[1] * h[1] + h[2] * h[2]), m3 * (h[0] * h[0] + h[2] * h[2]), m3 * (h[0] * h[0] + h[1] * h[1])];
    const wh = [];
    for (let i = 0; i < 4; i++) {
      const fr = i < 2, q = fr ? b.wf : b.wb, rest = b.sr[fr ? 0 : 1] - CFG.susTravel;
      wh.push({ x: q[0], y: i % 2 ? -q[1] : q[1], z: b.cz, r: q[2], rest, len: rest + CFG.susTravel + q[2] - CFG.susSub, push: rest + q[2] - CFG.susSub, k: CFG.susScale[fr ? 0 : 1], fr });
    }
    const M = CFG.boxMargin, hc = [h[0] - M, h[1] - M, h[2] - M], pts = [];
    let rad = 0;
    for (let sx = -1; sx <= 1; sx++) for (let sy = -1; sy <= 1; sy++) for (let sz = -1; sz <= 1; sz++) {
      if (!sx && !sy && !sz) continue;
      const q = [o[0] + sx * hc[0], sy * hc[1], o[2] + sz * hc[2]];
      pts.push(q); rad = Math.max(rad, Math.hypot(q[0], q[1], q[2]));
    }
    return (CC[id] = { b, h, hc, o, I, wh, pts, gap: b.gap, rad: rad + M, front: o[0] + h[0] });
  }
  let carSeq = 0;
  const NOCTL = { throttle: 0, steer: 0, pitch: 0, yaw: 0, roll: 0, boost: false, jump: false, slide: false };
  const newSt = () => ({ score: 0, goals: 0, assists: 0, saves: 0, shots: 0, demos: 0, boost: 0 });
  const newAi = () => ({ mode: 'idle', role: 0, tx: 0, ty: 0, arrive: 0, want: 2300, think: 0, seq: null, stuck: 0, unst: 0, rest: 0, park: false, kind: '', dx: 0, dy: 1, D: null, pad: null, press: true, clear: false, shadow: false, retreat: false, boostOK: false, tgt: null, until: 0, kf: false, k0: 0, hfT: 0, save: false, opT: 9 });
  function makeCar(team, name, bot, body) {
    body = BODIES[body] ? body : 'octane';
    return {
      id: carSeq++, team, name, bot, slot: 0, body, cfg: carCfg(body),
      p: v3(), v: v3(), w: v3(), f: v3(1, 0, 0), l: v3(0, 1, 0), u: v3(0, 0, 1), n: v3(0, 0, 1),
      F: v3(), T: v3(), vc: v3(), pv: v3(), pw: v3(), v0: v3(), hx: v3(), hit: false, tf: 0, wcn: v3(0, 0, 1),
      wh: [0, 1, 2, 3].map(() => ({ pf: 0, hit: 0, t: 0, sl: 0, rv: 0, inv: 1, push: 0, cx: 0, cy: 0, cz: 0, nx: 0, ny: 0, nz: 1, hx: 0, hy: 0, hz: 0, jx: 0, jy: 0, jz: 0 })),
      wz: [0, 0, 0, 0],
      boost: 0, boosting: false, boostT: 0, boostK: 0, onGround: true, nw: 4, nwW: 4, jumped: false, jumping: false, jumpT: 0, djumped: false, flipped: false, flipping: false, flipT: 0, fdx: 0, fdy: 0,
      airT: 0, ajT: 0, autoF: false, afT: 0, afS: 0, wc: false, steerA: 0,
      dodgeT: -1, xiT: -9, sup: false, supT: 0, slide: 0, prevJump: false, demoT: 0, touch: false, touchT: -9, fs: 0, bumpId: -1, bumpCD: 0, resetT: -9, airHitT: -9, shotT: -9, landT: 0, rc: 0,
      ctl: { throttle: 0, steer: 0, pitch: 0, yaw: 0, roll: 0, boost: false, jump: false, slide: false }, pk: { thr: 0, eng: 0, brk: 1, steerA: 0, hb: 0 },
      st: newSt(),
      ai: bot ? newAi() : null
    };
  }
  function placeCar(c, x, y, yaw, z) {
    vset(c.p, x, y, z == null ? CFG.carRest : z); vset(c.v, 0, 0, 0); vset(c.w, 0, 0, 0); vset(c.vc, 0, 0, 0);
    vset(c.f, Math.cos(yaw), Math.sin(yaw), 0); vset(c.l, -Math.sin(yaw), Math.cos(yaw), 0); vset(c.u, 0, 0, 1); vset(c.n, 0, 0, 1);
    c.onGround = true; c.nw = c.nwW = 4; c.jumped = c.jumping = c.djumped = c.flipped = c.flipping = c.autoF = false;
    c.jumpT = c.flipT = c.airT = c.ajT = c.afT = 0; c.dodgeT = -1; c.wc = false; c.prevJump = true;
    c.sup = false; c.supT = 0; c.slide = 0; c.boosting = false; c.boostT = 0; c.boostK = 0; c.touch = false; c.demoT = 0; c.fs = 0; c.steerA = 0;
    c.boost = CFG.kickBoost; Object.assign(c.pk, { thr: 0, eng: 0, brk: 1, steerA: 0, hb: 0 }); for (const s of c.wh) s.pf = 0;
    if (c.ai) { c.ai.seq = null; c.ai.stuck = 0; c.ai.rest = 0; c.ai.mode = 'idle'; c.ai.think = 0; c.ai.pad = null; c.ai.kf = false; }
  }
  function ortho(c) { vnorm(c.f); vnorm(vcross(c.l, c.u, c.f)); vcross(c.u, c.f, c.l); }
  function rotCar(c, ax, ang) { vrot(c.f, ax, ang); vrot(c.u, ax, ang); ortho(c); }
  const T1 = v3(), T2 = v3(), T3 = v3(), IW = v3();

  function iwm(c, x, y, z) {
    const I = c.cfg.I, f = c.f, l = c.l, u = c.u;
    const a = (x * f.x + y * f.y + z * f.z) / I[0], b = (x * l.x + y * l.y + z * l.z) / I[1], d = (x * u.x + y * u.y + z * u.z) / I[2];
    return vset(IW, f.x * a + l.x * b + u.x * d, f.y * a + l.y * b + u.y * d, f.z * a + l.z * b + u.z * d);
  }
  function cImp(c, jx, jy, jz, rx, ry, rz) {
    const m = CFG.carMass;
    c.v.x += jx / m; c.v.y += jy / m; c.v.z += jz / m;
    const q = iwm(c, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx);
    c.w.x += q.x; c.w.y += q.y; c.w.z += q.z;
  }
  function cDen(c, rx, ry, rz, nx, ny, nz) {
    const ax = ry * nz - rz * ny, ay = rz * nx - rx * nz, az = rx * ny - ry * nx, q = iwm(c, ax, ay, az);
    return 1 / CFG.carMass + ax * q.x + ay * q.y + az * q.z;
  }

  function wheelRay(W, c, wd, s, dt) {
    const p = c.p, f = c.f, l = c.l, u = c.u, v = c.v, w = c.w;
    const hx = p.x + f.x * wd.x + l.x * wd.y + u.x * wd.z, hy = p.y + f.y * wd.x + l.y * wd.y + u.y * wd.z, hz = p.z + f.z * wd.x + l.z * wd.y + u.z * wd.z;
    s.hx = hx; s.hy = hy; s.hz = hz;
    const L = wd.len;
    let t = -1, hit = 0, d = sdf(hx, hy, hz);
    if (d <= 0) t = 0;
    else if (d < L + 1) {
      let tt = 0;
      for (let i = 0; i < 12; i++) {
        tt += d;
        if (tt > L) break;
        d = sdf(hx - u.x * tt, hy - u.y * tt, hz - u.z * tt);
        if (d < 0.15) { t = tt; break; }
      }
    }
    if (t >= 0) hit = 1;
    const B = W.ball;
    if (!B.hidden) {
      const mx = hx - B.p.x, my = hy - B.p.y, mz = hz - B.p.z, bb = mx * u.x + my * u.y + mz * u.z, cc = mx * mx + my * my + mz * mz - BR * BR;
      if (cc <= 0) { t = 0; hit = 2; }
      else if (bb > 0) {
        const disc = bb * bb - cc;
        if (disc >= 0) { const tb = bb - Math.sqrt(disc); if (tb <= L && (!hit || tb < t)) { t = tb; hit = 2; } }
      }
    }
    if (!hit) { s.hit = 0; s.sl = wd.rest + CFG.susTravel; s.rv = 0; s.inv = 1; s.push = 0; return 0; }
    const cx = hx - u.x * t, cy = hy - u.y * t, cz = hz - u.z * t;
    s.cx = cx; s.cy = cy; s.cz = cz; s.t = t; s.hit = hit;
    if (hit === 1) { sdfN(cx, cy, cz, T3); s.nx = T3.x; s.ny = T3.y; s.nz = T3.z; }
    else { s.nx = (cx - B.p.x) / BR; s.ny = (cy - B.p.y) / BR; s.nz = (cz - B.p.z) / BR; }
    const nx = s.nx, ny = s.ny, nz = s.nz;
    s.sl = clamp(t - wd.r, wd.rest - CFG.susTravel, wd.rest + CFG.susTravel);
    const rx = cx - p.x, ry = cy - p.y, rz = cz - p.z;
    const pv = nx * (v.x + w.y * rz - w.z * ry) + ny * (v.y + w.z * rx - w.x * rz) + nz * (v.z + w.x * ry - w.y * rx), den = nx * u.x + ny * u.y + nz * u.z;
    if (den > 0.1) { s.inv = 1 / den; s.rv = pv / den; } else { s.inv = 10; s.rv = 0; }
    s.push = 0;
    if (hit === 1 && t < wd.push) {
      const im = (0.2 * (wd.push - t) / dt - pv) / cDen(c, rx, ry, rz, nx, ny, nz);
      if (im > 0) s.push = im / 4;
    }
    return hit;
  }

  function carPre(W, c, dt) {
    const k = W.state === 'countdown' ? NOCTL : c.ctl, cf = c.cfg, p = c.p, v = c.v, w = c.w, f = c.f, l = c.l, u = c.u, m = CFG.carMass, B = W.ball;
    const jp = k.jump && !c.prevJump;
    vset(c.F, 0, 0, -CFG.g); vset(c.T, 0, 0, 0);
    let nc = 0, nW = 0, sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < 4; i++) {
      const s = c.wh[i], wd = cf.wh[i], h = wheelRay(W, c, wd, s, dt);
      if (h) { nc++; if (h === 1) nW++; sx += s.nx; sy += s.ny; sz += s.nz; }
      c.wz[i] = wd.z - s.sl;
    }
    const wasG = c.onGround, wasW = c.nwW;
    c.onGround = nc >= 3; c.nw = nc; c.nwW = nW;
    if (nc) { const q = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; sx /= q; sy /= q; sz /= q; vset(c.n, sx, sy, sz); }
    if (nW >= 3 && wasW < 3 && c.airT > 0.25) { c.landT = W.time; W.events.push({ type: 'land', car: c }); }
    if (c.onGround && !wasG && nW === 0 && (c.jumped || c.djumped || c.flipped) && W.time - c.resetT > 0.4) { c.resetT = W.time; W.events.push({ type: 'flipreset', car: c }); }
    const fwd = vdot(v, f), af = Math.abs(fwd);
    c.slide = clamp(c.slide + (k.slide ? CFG.slideRise : -CFG.slideFall) * dt, 0, 1);
    const pk = c.pk, thr = pk.thr, eng = pk.eng, brk = pk.brk, hb = pk.hb;
    c.steerA = pk.steerA;
    {
      let t = k.throttle, b = 0;
      if (k.boost && c.boost > 0) t = 1;
      let e = t;
      if (!k.slide) {
        if (Math.abs(t) >= 0.001) { if (af > CFG.stopV && Math.sign(t) !== Math.sign(fwd)) { b = 1; e = 0; } }
        else { e = 0; b = af < CFG.stopV ? 1 : CFG.coastBrake; }
      }
      let ds = curve(CFG.drive, af);
      if (nc < 3) ds /= 4;
      let sa = curve(CFG.steer, af);
      if (c.slide > 0) sa += (curve(CFG.slideSteer, af) - sa) * c.slide;
      pk.thr = t; pk.eng = e * ds; pk.brk = b; pk.steerA = sa * k.steer; pk.hb = c.slide;
    }
    const sticky = thr !== 0, cs = Math.cos(c.steerA), sn = Math.sin(c.steerA);
    for (let i = 0; i < 4; i++) {
      const s = c.wh[i], wd = cf.wh[i];
      s.jx = s.jy = s.jz = 0;
      if (!s.hit) { s.pf = 0; continue; }
      let ax = l.x, ay = l.y, az = l.z;
      if (wd.fr) { ax = l.x * cs + f.x * sn; ay = l.y * cs + f.y * sn; az = l.z * cs + f.z * sn; }
      const nx = s.nx, ny = s.ny, nz = s.nz;
      const hrx = s.hx - p.x, hry = s.hy - p.y, hrz = s.hz - p.z;
      const hvx = v.x + w.y * hrz - w.z * hry, hvy = v.y + w.z * hrx - w.x * hrz, hvz = v.z + w.x * hry - w.y * hrx;
      const latV = Math.abs(hvx * ax + hvy * ay + hvz * az);
      const lonV = Math.abs(hvx * (ay * nz - az * ny) + hvy * (az * nx - ax * nz) + hvz * (ax * ny - ay * nx));
      const fci = latV > 5 ? latV / (lonV + latV) : 0;
      const pf = s.pf; s.pf = fci;
      let latF = curve(CFG.latF, pf), lonF = 1;
      if (hb > 0) { latF *= (CFG.hbLat - 1) * hb + 1; lonF *= (curve(CFG.hbLong, pf) - 1) * hb + 1; }
      if (!sticky) { const q = curve(CFG.noStick, nz); latF *= q; lonF *= q; }
      const pa = ax * nx + ay * ny + az * nz;
      let ex = ax - nx * pa, ey = ay - ny * pa, ez = az - nz * pa;
      const el = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (el < 1e-6) continue;
      ex /= el; ey /= el; ez /= el;
      const gx = ey * nz - ez * ny, gy = ez * nx - ex * nz, gz = ex * ny - ey * nx;
      const rx = s.cx - p.x, ry = s.cy - p.y, rz = s.cz - p.z;
      let vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx;
      if (s.hit === 2) {
        const bx = s.cx - B.p.x, by = s.cy - B.p.y, bz = s.cz - B.p.z, bw = B.w;
        vx -= B.v.x + bw.y * bz - bw.z * by; vy -= B.v.y + bw.z * bx - bw.x * bz; vz -= B.v.z + bw.x * by - bw.y * bx;
      }
      const side = -0.2 * (vx * ex + vy * ey + vz * ez) / cDen(c, rx, ry, rz, ex, ey, ez);
      let roll = 0;
      if (eng === 0) { if (brk) { const lim = m * CFG.brakeWheel * brk; roll = clamp(-(vx * gx + vy * gy + vz * gz) * CFG.rollK, -lim, lim); } }
      else roll = eng * m * CFG.thrWheel;
      const a1 = roll * lonF * dt, a2 = side * latF * CFG.fricK * dt;
      s.jx = gx * a1 + ex * a2; s.jy = gy * a1 + ey * a2; s.jz = gz * a1 + ez * a2;
    }
    if (nW > 0) {
      const sc = CFG.sticky + (thr !== 0 || af > CFG.stopV ? 1 - Math.abs(sz) : 0);
      c.F.x -= sx * sc * CFG.g; c.F.y -= sy * sc * CFG.g; c.F.z -= sz * sc * CFG.g;
    }
    if (nc < 3) airTorque(c, k, nc === 0); else c.flipping = false;
    jumpUpd(W, c, k, jp, dt);
    autoFlip(c, jp, dt);
    dodgeUpd(W, c, k, jp, fwd, dt);
    if (k.throttle && ((nc > 0 && nc < 4) || c.wc)) autoRoll(c, nc);
    c.wc = false;
    for (let i = 0; i < 4; i++) {
      const s = c.wh[i], wd = cf.wh[i];
      if (!s.hit) continue;
      const fz = ((wd.rest - s.sl) * CFG.susK * s.inv - (s.rv < 0 ? CFG.susC : CFG.susR) * s.rv) * wd.k;
      if (fz > 0) { const j = fz * dt + s.push; cImp(c, s.nx * j, s.ny * j, s.nz * j, s.cx - p.x, s.cy - p.y, s.cz - p.z); }
    }
    for (let i = 0; i < 4; i++) {
      const s = c.wh[i];
      if (!s.hit || !(s.jx || s.jy || s.jz)) continue;
      let rx = s.cx - p.x, ry = s.cy - p.y, rz = s.cz - p.z;
      const d = rx * u.x + ry * u.y + rz * u.z;
      rx -= u.x * d; ry -= u.y * d; rz -= u.z * d;
      cImp(c, s.jx, s.jy, s.jz, rx, ry, rz);
    }
    if (c.boost > 0) c.boosting = c.boosting ? (k.boost || c.boostT < CFG.boostMin) : k.boost; else c.boosting = false;
    if (c.boosting) { c.boostT += dt; c.st.boost += Math.min(c.boost, CFG.boostUse * dt); c.boost = Math.max(0, c.boost - CFG.boostUse * dt); vadd(c.F, f, c.onGround ? CFG.boostGround : CFG.boostAir); } else c.boostT = 0;
    c.boostK = clamp(c.boostK + (c.boosting ? dt * 10 : -dt * 6.5), 0, 1);
  }

  function airTorque(c, k, ctl) {
    const f = c.f, l = c.l, u = c.u, w = c.w, T = c.T;
    let air = false;
    if (c.flipping) c.flipping = c.flipped && c.flipT < CFG.flipTime;
    if (c.flipping) {
      if (c.fdx || c.fdy) {
        let ps = 1;
        if (c.fdx !== 0 && k.pitch !== 0 && Math.sign(c.fdx) === Math.sign(k.pitch)) { ps = 1 - Math.min(Math.abs(k.pitch), 1); air = true; }
        vadd(T, l, c.fdx * ps * CFG.flipTY); vadd(T, f, c.fdy * CFG.flipTX);
      } else air = true;
    } else air = true;
    if (air && ctl && !c.autoF) {
      let ps = 1;
      if (k.pitch || k.yaw || k.roll) { if (c.flipping) ps = 0; else if (c.flipped && c.flipT < CFG.flipTime + CFG.flipLock) ps = 0; }
      const wp = -vdot(w, l), wy = -vdot(w, u), wr = vdot(w, f), K = CFG.torqueK, AT = CFG.airT, AD = CFG.airD;
      const ap = (k.pitch * ps * AT[0] - wp * AD[0] * (1 - Math.abs(k.pitch * ps))) * K;
      const ay = (k.yaw * AT[1] - wy * AD[1] * (1 - Math.abs(k.yaw))) * K;
      const ar = (k.roll * AT[2] - wr * AD[2]) * K;
      vadd(T, l, -ap); vadd(T, u, -ay); vadd(T, f, ar);
    }
    if (k.throttle) vadd(c.F, f, k.throttle * CFG.airThrottle);
  }

  function jumpUpd(W, c, k, jp, dt) {
    if (c.onGround && !c.jumping && !(c.jumped && c.jumpT < CFG.jumpMin + CFG.jumpPad)) { c.jumped = false; c.jumpT = 0; }
    if (c.jumping) c.jumping = c.jumpT < CFG.jumpMin || (k.jump && c.jumpT < CFG.jumpMax - 1e-6);
    else if (c.onGround && jp) { c.jumping = true; c.jumpT = 0; vadd(c.v, c.u, CFG.jumpImp); W.events.push({ type: 'jump', car: c }); }
    if (c.jumping) { c.jumped = true; vadd(c.F, c.u, CFG.jumpAcc * (c.jumpT < CFG.jumpMin ? CFG.jumpPre : 1)); }
    if (c.jumping || c.jumped) c.jumpT += dt;
  }

  function autoFlip(c, jp, dt) {
    if (jp && c.wc && c.wcn.z > CFG.afNormZ) {
      const r = Math.atan2(c.l.z, c.u.z);
      if (Math.abs(r) > CFG.afRoll) { c.afT = CFG.afTime * Math.abs(r) / Math.PI; c.afS = r > 0 ? 1 : -1; c.autoF = true; vadd(c.v, c.u, -CFG.afImp); }
    }
    if (c.autoF) {
      if (c.afT <= 0) { c.autoF = false; c.afT = 0; }
      else { vadd(c.w, c.f, -c.afS * CFG.afTorque * dt); c.afT -= dt; }
    }
  }

  function dodgeUpd(W, c, k, jp, fwd, dt) {
    if (c.onGround) { c.djumped = false; c.flipped = false; c.airT = 0; c.ajT = 0; c.flipT = 0; }
    else {
      c.airT += dt;
      if (c.jumped && !c.jumping) c.ajT += dt; else c.ajT = 0;
      if (jp && c.ajT < CFG.dodgeWindow && !c.djumped && !c.flipped && !c.autoF) {
        if (Math.abs(k.yaw) + Math.abs(k.pitch) + Math.abs(k.roll) >= CFG.dodgeDead) {
          c.flipT = 0; c.flipped = true; c.flipping = true;
          let dx = -k.pitch, dy = k.yaw + k.roll;
          if (Math.abs(dy) < 0.1 && Math.abs(dx) < 0.1) dx = dy = 0;
          else { const q = Math.hypot(dx, dy); dx /= q; dy /= q; }
          c.fdx = dx; c.fdy = dy;
          if (Math.abs(dx) < 0.1) dx = 0;
          if (Math.abs(dy) < 0.1) dy = 0;
          if (dx || dy) {
            const ratio = Math.abs(fwd) / CFG.carMax, back = Math.abs(fwd) < 100 ? dx < 0 : (dx >= 0) !== (fwd >= 0);
            let ix = dx * CFG.flipImp * (((back ? CFG.flipBack : 1) - 1) * ratio + 1);
            const iy = dy * CFG.flipImp * ((CFG.flipSide - 1) * ratio + 1);
            if (back) ix *= CFG.flipBackX;
            const hl = Math.hypot(c.f.x, c.f.y);
            if (hl > 1e-6) { const fx = c.f.x / hl, fy = c.f.y / hl; c.v.x += fx * ix + fy * iy; c.v.y += fy * ix - fx * iy; }
          }
          W.events.push({ type: 'dodge', car: c });
        } else { vadd(c.v, c.u, CFG.jumpImp); c.djumped = true; W.events.push({ type: 'djump', car: c }); }
      }
    }
    if (c.flipping) {
      c.flipT += dt;
      if (c.flipT <= CFG.flipTime + 1e-6 && c.flipT >= CFG.flipZStart && (c.v.z < 0 || c.flipT < CFG.flipZEnd)) c.v.z *= Math.pow(1 - CFG.flipZDamp, dt * 120);
    } else if (c.flipped) c.flipT += dt;
    c.dodgeT = c.flipped ? c.flipT : -1;
  }

  function autoRoll(c, nc) {
    const g = nc > 0 ? c.n : c.wcn, f = c.f, l = c.l;
    const clx = g.y * f.z - g.z * f.y, cly = g.z * f.x - g.x * f.z, clz = g.x * f.y - g.y * f.x;
    const cfx = cly * g.z - clz * g.y, cfy = clz * g.x - clx * g.z, cfz = clx * g.y - cly * g.x;
    const lf = 1 - clamp(l.x * clx + l.y * cly + l.z * clz, 0, 1), ff = 1 - clamp(f.x * cfx + f.y * cfy + f.z * cfz, 0, 1);
    const rs = vdot(l, g) >= 0 ? -1 : 1, ps = vdot(f, g) >= 0 ? 1 : -1;
    vadd(c.T, f, rs * lf * CFG.arTorque); vadd(c.T, l, ps * ff * CFG.arTorque);
    vadd(c.F, g, -CFG.arForce);
  }

  const CP = [];
  for (let i = 0; i < 26; i++) CP.push({ rx: 0, ry: 0, rz: 0, nx: 0, ny: 0, nz: 0, d: 0, tg: 0, dn: 0, j: 0, tx: 0, ty: 0, tz: 0, td: 0, jt: 0 });
  function carWorld(W, c, dt) {
    const cf = c.cfg, p = c.p, f = c.f, l = c.l, u = c.u, v = c.v, w = c.w;
    const ox = v.x, oy = v.y, oz = v.z, ax = w.x, ay = w.y, az = w.z;
    vset(c.v0, ox, oy, oz);
    vadd(v, c.F, dt); vadd(w, c.T, dt);
    const PV = c.pv, PW = c.pw;
    vset(PV, 0, 0, 0); vset(PW, 0, 0, 0);
    if (sdf(p.x, p.y, p.z) > cf.rad + cf.gap) return;
    let n = 0, deep = null;
    for (const o of cf.pts) {
      const rx = f.x * o[0] + l.x * o[1] + u.x * o[2], ry = f.y * o[0] + l.y * o[1] + u.y * o[2], rz = f.z * o[0] + l.z * o[1] + u.z * o[2];
      const d = sdf(p.x + rx, p.y + ry, p.z + rz) - CFG.boxMargin;
      if (d >= cf.gap) continue;
      const q = CP[n++];
      sdfN(p.x + rx, p.y + ry, p.z + rz, T1);
      q.rx = rx; q.ry = ry; q.rz = rz; q.nx = T1.x; q.ny = T1.y; q.nz = T1.z; q.d = -d; q.j = 0; q.jt = 0;
      if (!deep || q.d > deep.d) deep = q;
    }
    if (!n) return;
    c.wc = true; vset(c.wcn, deep.nx, deep.ny, deep.nz);
    for (let i = 0; i < n; i++) {
      const q = CP[i];
      const vp = q.nx * (ox + ay * q.rz - az * q.ry) + q.ny * (oy + az * q.rx - ax * q.rz) + q.nz * (oz + ax * q.ry - ay * q.rx);
      q.tg = vp < -CFG.worldRestV ? -CFG.worldCR * vp : 0; q.dn = cDen(c, q.rx, q.ry, q.rz, q.nx, q.ny, q.nz);
      let tx = v.x + w.y * q.rz - w.z * q.ry, ty = v.y + w.z * q.rx - w.x * q.rz, tz = v.z + w.x * q.ry - w.y * q.rx;
      const vn = tx * q.nx + ty * q.ny + tz * q.nz;
      tx -= q.nx * vn; ty -= q.ny * vn; tz -= q.nz * vn;
      const tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
      if (tl > 1e-6) { q.tx = tx / tl; q.ty = ty / tl; q.tz = tz / tl; }
      else { const a = Math.abs(q.nz) > Math.SQRT1_2, k = a ? 1 / Math.hypot(q.ny, q.nz) : 1 / Math.hypot(q.nx, q.ny); if (a) { q.tx = 0; q.ty = -q.nz * k; q.tz = q.ny * k; } else { q.tx = -q.ny * k; q.ty = q.nx * k; q.tz = 0; } }
      q.td = cDen(c, q.rx, q.ry, q.rz, q.tx, q.ty, q.tz);
    }
    for (let it = 0; it < CFG.solverIt; it++) {
      for (let i = 0; i < n; i++) {
        const q = CP[i], vn = q.nx * (v.x + w.y * q.rz - w.z * q.ry) + q.ny * (v.y + w.z * q.rx - w.x * q.rz) + q.nz * (v.z + w.x * q.ry - w.y * q.rx);
        const nj = Math.max(0, q.j + (q.tg - vn) / q.dn), dj = nj - q.j;
        q.j = nj;
        if (dj) cImp(c, q.nx * dj, q.ny * dj, q.nz * dj, q.rx, q.ry, q.rz);
      }
      for (let i = 0; i < n; i++) {
        const q = CP[i], lim = CFG.worldMu * q.j;
        const vt = q.tx * (v.x + w.y * q.rz - w.z * q.ry) + q.ty * (v.y + w.z * q.rx - w.x * q.rz) + q.tz * (v.z + w.x * q.ry - w.y * q.rx);
        const nj = clamp(q.jt - vt / q.td, -lim, lim), dj = nj - q.jt;
        q.jt = nj;
        if (dj) cImp(c, q.tx * dj, q.ty * dj, q.tz * dj, q.rx, q.ry, q.rz);
      }
    }
    for (let it = 0; it < CFG.solverIt; it++) for (let i = 0; i < n; i++) {
      const q = CP[i];
      if (q.d <= 0) continue;
      const pv = q.nx * (PV.x + PW.y * q.rz - PW.z * q.ry) + q.ny * (PV.y + PW.z * q.rx - PW.x * q.rz) + q.nz * (PV.z + PW.x * q.ry - PW.y * q.rx);
      const nj = Math.max(0, (q.pj || 0) + (q.d * CFG.worldSplit / dt - pv) / q.dn), dj = nj - (q.pj || 0);
      q.pj = nj;
      if (dj) { const m = CFG.carMass; PV.x += q.nx * dj / m; PV.y += q.ny * dj / m; PV.z += q.nz * dj / m; const r = iwm(c, q.ry * q.nz - q.rz * q.ny, q.rz * q.nx - q.rx * q.nz, q.rx * q.ny - q.ry * q.nx); PW.x += r.x * dj; PW.y += r.y * dj; PW.z += r.z * dj; }
    }
    for (let i = 0; i < n; i++) CP[i].pj = 0;
  }
  function carMove(c, dt) {
    const PV = c.pv, PW = c.pw, w = c.w, tx = w.x + PW.x * CFG.splitTurn, ty = w.y + PW.y * CFG.splitTurn, tz = w.z + PW.z * CFG.splitTurn, wl = Math.sqrt(tx * tx + ty * ty + tz * tz);
    c.p.x += (c.v.x + PV.x) * dt; c.p.y += (c.v.y + PV.y) * dt; c.p.z += (c.v.z + PV.z) * dt;
    if (wl > 1e-7) { vset(T2, tx / wl, ty / wl, tz / wl); rotCar(c, T2, wl * dt); }
  }

  function carPost(W, c, dt) {
    vadd(c.v, c.vc, 1); vset(c.vc, 0, 0, 0);
    const s2 = vdot(c.v, c.v);
    if (s2 > CFG.carMax * CFG.carMax) vscale(c.v, CFG.carMax / Math.sqrt(s2));
    const wl = vlen(c.w);
    if (wl > CFG.maxW) vscale(c.w, CFG.maxW / wl);
    if (c.sup && c.supT < CFG.superKeepT) c.sup = s2 >= CFG.superKeep * CFG.superKeep; else c.sup = s2 >= CFG.superStart * CFG.superStart;
    c.supT = c.sup ? c.supT + dt : 0;
    if (c.bumpCD > 0) c.bumpCD -= dt;
    c.prevJump = c.ctl.jump;
    c.fs = vdot(c.v, c.f);
  }

  function respawn(W, c) {
    const r = CFG.respawns[Math.floor(W.rng() * 4)], s = c.team ? -1 : 1;
    placeCar(c, r[0] * s, r[1] * s, c.team ? -Math.PI / 2 : Math.PI / 2, CFG.carRespawnZ);
    c.prevJump = false;
    W.events.push({ type: 'respawn', car: c });
  }
  function demolish(W, vic, att) {
    if (W.pr) { vic.demoT = CFG.demoTime; vic.boosting = false; vic.sup = false; return; }
    vic.demoT = CFG.demoTime; vic.boosting = false; vic.sup = false;
    att.st.demos++; att.st.score += CFG.pts.demo;
    W.events.push({ type: 'demo', a: att, b: vic, p: v3(vic.p.x, vic.p.y, vic.p.z) });
  }
  function bumpTry(W, a, b, cx, cy, cz) {
    if (a.bumpId === b.id && a.bumpCD > 0) return;
    const av = a.v0, bv = b.v0, dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, dl = Math.sqrt(dx * dx + dy * dy + dz * dz), sp = vlen(av);
    if (dl < 1e-3 || sp < 1e-3 || av.x * dx + av.y * dy + av.z * dz <= 0) return;
    const vx = av.x / sp, vy = av.y / sp, vz = av.z / sp, toward = (av.x * dx + av.y * dy + av.z * dz) / dl, away = bv.x * vx + bv.y * vy + bv.z * vz;
    if (toward <= away) return;
    if ((cx - a.p.x) * a.f.x + (cy - a.p.y) * a.f.y + (cz - a.p.z) * a.f.z <= CFG.bumpFwd) return;
    if (a.sup && a.team !== b.team && W.state !== 'end') demolish(W, b, a);
    else {
      const base = curve(b.onGround ? CFG.bumpG : CFG.bumpA, toward), up = curve(CFG.bumpUp, toward), hu = b.onGround ? b.u : null;
      b.vc.x += vx * base + (hu ? hu.x : 0) * up; b.vc.y += vy * base + (hu ? hu.y : 0) * up; b.vc.z += vz * base + (hu ? hu.z : 1) * up;
      W.events.push({ type: 'bump', a, b, v: toward });
    }
    a.bumpId = b.id; a.bumpCD = CFG.bumpCD;
  }
  const OA = { c: v3(), a: [v3(), v3(), v3()], h: null }, OB = { c: v3(), a: [v3(), v3(), v3()], h: null }, SN = v3(), SP = v3();
  function obbOf(c, o) {
    const O = c.cfg.o;
    vset(o.c, c.p.x + c.f.x * O[0] + c.u.x * O[2], c.p.y + c.f.y * O[0] + c.u.y * O[2], c.p.z + c.f.z * O[0] + c.u.z * O[2]);
    vcopy(o.a[0], c.f); vcopy(o.a[1], c.l); vcopy(o.a[2], c.u); o.h = c.cfg.h;
  }
  function support(o, nx, ny, nz, sgn, out) {
    vcopy(out, o.c);
    for (let i = 0; i < 3; i++) {
      const a = o.a[i], d = (a.x * nx + a.y * ny + a.z * nz) * sgn;
      if (d > 0.12) vadd(out, a, o.h[i]); else if (d < -0.12) vadd(out, a, -o.h[i]);
    }
    return out;
  }
  function sat(A, B) {
    const tx = B.c.x - A.c.x, ty = B.c.y - A.c.y, tz = B.c.z - A.c.z;
    let best = Infinity, bx = 0, by = 0, bz = 0, kind = 0;
    const test = (lx, ly, lz, k) => {
      let ra = 0, rb = 0;
      for (let i = 0; i < 3; i++) { ra += A.h[i] * Math.abs(A.a[i].x * lx + A.a[i].y * ly + A.a[i].z * lz); rb += B.h[i] * Math.abs(B.a[i].x * lx + B.a[i].y * ly + B.a[i].z * lz); }
      const d = tx * lx + ty * ly + tz * lz, ov = ra + rb - Math.abs(d);
      if (ov < 0) return false;
      const sc = k === 2 ? ov * 1.05 + 1 : ov;
      if (sc < best) { best = sc; const s = d < 0 ? -1 : 1; bx = lx * s; by = ly * s; bz = lz * s; kind = k; SN.d = ov; }
      return true;
    };
    for (let i = 0; i < 3; i++) if (!test(A.a[i].x, A.a[i].y, A.a[i].z, 0)) return 0;
    for (let i = 0; i < 3; i++) if (!test(B.a[i].x, B.a[i].y, B.a[i].z, 1)) return 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const a = A.a[i], b = B.a[j];
      let lx = a.y * b.z - a.z * b.y, ly = a.z * b.x - a.x * b.z, lz = a.x * b.y - a.y * b.x;
      const ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
      if (ll < 1e-3) continue;
      if (!test(lx / ll, ly / ll, lz / ll, 2)) return 0;
    }
    vset(SN, bx, by, bz); SN.k = kind;
    const ov = SN.d;
    if (kind === 0) { support(B, bx, by, bz, -1, SP); vadd(SP, SN, ov / 2); }
    else if (kind === 1) { support(A, bx, by, bz, 1, SP); vadd(SP, SN, -ov / 2); }
    else { support(A, bx, by, bz, 1, SP); support(B, bx, by, bz, -1, T1); vset(SP, (SP.x + T1.x) / 2, (SP.y + T1.y) / 2, (SP.z + T1.z) / 2); }
    return ov;
  }
  const CCP = [];
  for (let i = 0; i < 8; i++) CCP.push({ x: 0, y: 0, z: 0, d: 0, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, tg: 0, dn: 0, j: 0, tx: 0, ty: 0, tz: 0, td: 0, jt: 0 });
  const PG = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  function ccManifold(A, B, nx, ny, nz, kind) {
    if (kind === 2) { CCP[0].x = SP.x; CCP[0].y = SP.y; CCP[0].z = SP.z; CCP[0].d = SN.d; return 1; }
    const R = kind === 0 ? A : B, I = kind === 0 ? B : A, s = kind === 0 ? 1 : -1, rx = nx * s, ry = ny * s, rz = nz * s;
    let ri = 0, rd = -1;
    for (let i = 0; i < 3; i++) { const d = Math.abs(R.a[i].x * rx + R.a[i].y * ry + R.a[i].z * rz); if (d > rd) { rd = d; ri = i; } }
    let ii = 0, id = -1;
    for (let i = 0; i < 3; i++) { const d = Math.abs(I.a[i].x * rx + I.a[i].y * ry + I.a[i].z * rz); if (d > id) { id = d; ii = i; } }
    const ia = I.a[ii], isg = (ia.x * rx + ia.y * ry + ia.z * rz) > 0 ? -1 : 1;
    const j1 = (ii + 1) % 3, j2 = (ii + 2) % 3, u1 = I.a[j1], u2 = I.a[j2], h1 = I.h[j1], h2 = I.h[j2];
    const fcx = I.c.x + ia.x * I.h[ii] * isg, fcy = I.c.y + ia.y * I.h[ii] * isg, fcz = I.c.z + ia.z * I.h[ii] * isg;
    let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b], k) => { const p = PG[k]; p[0] = fcx + u1.x * h1 * a + u2.x * h2 * b; p[1] = fcy + u1.y * h1 * a + u2.y * h2 * b; p[2] = fcz + u1.z * h1 * a + u2.z * h2 * b; return p; });
    let pg = 4;
    for (let k = 1; k <= 2; k++) {
      const ax = R.a[(ri + k) % 3], he = R.h[(ri + k) % 3], cc = R.c.x * ax.x + R.c.y * ax.y + R.c.z * ax.z;
      for (const sg of [1, -1]) {
        const out = [], lim = he;
        for (let m = 0; m < poly.length; m++) {
          const P = poly[m], Q = poly[(m + 1) % poly.length];
          const dp = (P[0] * ax.x + P[1] * ax.y + P[2] * ax.z - cc) * sg - lim, dq = (Q[0] * ax.x + Q[1] * ax.y + Q[2] * ax.z - cc) * sg - lim;
          if (dp <= 0) out.push(P);
          if ((dp <= 0) !== (dq <= 0)) { const t = dp / (dp - dq), X = PG[pg++ & 15]; X[0] = P[0] + (Q[0] - P[0]) * t; X[1] = P[1] + (Q[1] - P[1]) * t; X[2] = P[2] + (Q[2] - P[2]) * t; out.push(X); }
        }
        poly = out;
        if (!poly.length) return 0;
      }
    }
    const ra = R.a[ri], rs = (ra.x * rx + ra.y * ry + ra.z * rz) > 0 ? 1 : -1, face = (R.c.x * ra.x + R.c.y * ra.y + R.c.z * ra.z) * rs + R.h[ri];
    const cand = [];
    for (const P of poly) { const d = face - (P[0] * ra.x + P[1] * ra.y + P[2] * ra.z) * rs; if (d > -CFG.carCarGap) cand.push([P[0], P[1], P[2], d]); }
    if (!cand.length) return 0;
    cand.sort((a, b) => b[3] - a[3]);
    const pick = cand.length <= 4 ? cand : [cand[0]];
    if (cand.length > 4) {
      while (pick.length < 4) {
        let best = null, bd = -1;
        for (const q of cand) { if (pick.includes(q)) continue; let m = Infinity; for (const p of pick) m = Math.min(m, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2); if (m > bd) { bd = m; best = q; } }
        pick.push(best);
      }
    }
    let n = 0;
    for (const q of pick) { const C = CCP[n++]; C.x = q[0]; C.y = q[1]; C.z = q[2]; C.d = q[3]; }
    return n;
  }
  const ccVel = (c, rx, ry, rz) => [c.v.x + c.w.y * rz - c.w.z * ry, c.v.y + c.w.z * rx - c.w.x * rz, c.v.z + c.w.x * ry - c.w.y * rx];
  function carCar(W, dt) {
    const cs = W.cars;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j];
      if (a.demoT > 0 || b.demoT > 0) continue;
      const qx = b.p.x - a.p.x, qy = b.p.y - a.p.y, qz = b.p.z - a.p.z;
      if (qx * qx + qy * qy + qz * qz > 260 * 260) continue;
      obbOf(a, OA); obbOf(b, OB);
      const pen = sat(OA, OB);
      if (pen <= 0) continue;
      const nx = SN.x, ny = SN.y, nz = SN.z;
      bumpTry(W, a, b, SP.x, SP.y, SP.z);
      if (b.demoT <= 0 && a.demoT <= 0) bumpTry(W, b, a, SP.x, SP.y, SP.z);
      const n = ccManifold(OA, OB, nx, ny, nz, SN.k);
      for (let k = 0; k < n; k++) {
        const C = CCP[k];
        C.ax = C.x - a.p.x; C.ay = C.y - a.p.y; C.az = C.z - a.p.z; C.bx = C.x - b.p.x; C.by = C.y - b.p.y; C.bz = C.z - b.p.z;
        const ua = [a.v0.x + a.w.y * C.az - a.w.z * C.ay, a.v0.y + a.w.z * C.ax - a.w.x * C.az, a.v0.z + a.w.x * C.ay - a.w.y * C.ax];
        const ub = [b.v0.x + b.w.y * C.bz - b.w.z * C.by, b.v0.y + b.w.z * C.bx - b.w.x * C.bz, b.v0.z + b.w.x * C.by - b.w.y * C.bx];
        const vp = (ub[0] - ua[0]) * nx + (ub[1] - ua[1]) * ny + (ub[2] - ua[2]) * nz;
        C.tg = vp < -CFG.worldRestV ? -CFG.carCarCR * vp : 0; C.j = 0; C.jt = 0;
        C.dn = cDen(a, C.ax, C.ay, C.az, nx, ny, nz) + cDen(b, C.bx, C.by, C.bz, nx, ny, nz);
        const va = ccVel(a, C.ax, C.ay, C.az), vb = ccVel(b, C.bx, C.by, C.bz);
        let tx = vb[0] - va[0], ty = vb[1] - va[1], tz = vb[2] - va[2];
        const vn = tx * nx + ty * ny + tz * nz;
        tx -= nx * vn; ty -= ny * vn; tz -= nz * vn;
        const tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
        if (tl > 1e-6) { C.tx = tx / tl; C.ty = ty / tl; C.tz = tz / tl; C.td = cDen(a, C.ax, C.ay, C.az, C.tx, C.ty, C.tz) + cDen(b, C.bx, C.by, C.bz, C.tx, C.ty, C.tz); } else C.td = 0;
      }
      for (let it = 0; it < CFG.solverIt; it++) for (let k = 0; k < n; k++) {
        const C = CCP[k];
        let va = ccVel(a, C.ax, C.ay, C.az), vb = ccVel(b, C.bx, C.by, C.bz);
        const vn = (vb[0] - va[0]) * nx + (vb[1] - va[1]) * ny + (vb[2] - va[2]) * nz;
        const nj = Math.max(0, C.j + (C.tg - vn) / C.dn), dj = nj - C.j;
        C.j = nj;
        if (dj) { cImp(a, -nx * dj, -ny * dj, -nz * dj, C.ax, C.ay, C.az); cImp(b, nx * dj, ny * dj, nz * dj, C.bx, C.by, C.bz); }
        if (!C.td) continue;
        va = ccVel(a, C.ax, C.ay, C.az); vb = ccVel(b, C.bx, C.by, C.bz);
        const vt = (vb[0] - va[0]) * C.tx + (vb[1] - va[1]) * C.ty + (vb[2] - va[2]) * C.tz, lim = CFG.carCarMu * C.j;
        const tj = clamp(C.jt - vt / C.td, -lim, lim), dt2 = tj - C.jt;
        C.jt = tj;
        if (dt2) { cImp(a, -C.tx * dt2, -C.ty * dt2, -C.tz * dt2, C.ax, C.ay, C.az); cImp(b, C.tx * dt2, C.ty * dt2, C.tz * dt2, C.bx, C.by, C.bz); }
      }
      const pc = pen * CFG.worldSplit / 2;
      a.p.x -= nx * pc; a.p.y -= ny * pc; a.p.z -= nz * pc; b.p.x += nx * pc; b.p.y += ny * pc; b.p.z += nz * pc;
    }
  }

  function carBall(W, c) {
    const B = W.ball, cf = c.cfg, H = cf.hc, O = cf.o, M = CFG.boxMargin, p = c.p, f = c.f, l = c.l, u = c.u;
    c.hit = false; c.tf = 0;
    const hx = p.x + f.x * O[0] + u.x * O[2], hy = p.y + f.y * O[0] + u.y * O[2], hz = p.z + f.z * O[0] + u.z * O[2];
    const rx = B.p.x - hx, ry = B.p.y - hy, rz = B.p.z - hz;
    if (rx * rx + ry * ry + rz * rz > 250 * 250) { c.touch = false; return; }
    const lx = rx * f.x + ry * f.y + rz * f.z, ly = rx * l.x + ry * l.y + rz * l.z, lz = rx * u.x + ry * u.y + rz * u.z;
    const qx = clamp(lx, -H[0], H[0]), qy = clamp(ly, -H[1], H[1]), qz = clamp(lz, -H[2], H[2]);
    const cx = hx + f.x * qx + l.x * qy + u.x * qz, cy = hy + f.y * qx + l.y * qy + u.y * qz, cz = hz + f.z * qx + l.z * qy + u.z * qz;
    let nx = B.p.x - cx, ny = B.p.y - cy, nz = B.p.z - cz, pen;
    const dist = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (dist - M >= BR + cf.gap) { c.touch = false; return; }
    if (dist < 1e-4) {
      const ex = H[0] - Math.abs(lx), ey = H[1] - Math.abs(ly), ez = H[2] - Math.abs(lz), A = ex < ey && ex < ez ? f : ey < ez ? l : u, s = (A === f ? lx : A === l ? ly : lz) < 0 ? -1 : 1;
      nx = A.x * s; ny = A.y * s; nz = A.z * s; pen = BR + M + Math.min(ex, ey, ez);
    } else { nx /= dist; ny /= dist; nz /= dist; pen = BR + M - dist; }
    const v0 = c.v0, b0 = B.v0, rvx = b0.x - v0.x, rvy = b0.y - v0.y, rvz = b0.z - v0.z, rs = Math.min(Math.sqrt(rvx * rvx + rvy * rvy + rvz * rvz), 4600);
    const fresh = !c.touch;
    if (rs > 0 && (fresh || W.tick > c.xiT + 1 || c.xiT > W.tick)) {
      c.xiT = W.tick; c.hit = true;
      let dx = B.p.x - p.x, dy = B.p.y - p.y, dz = (B.p.z - p.z) * 0.35;
      let dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= dl; dy /= dl; dz /= dl;
      const fd = (dx * f.x + dy * f.y + dz * f.z) * 0.35;
      dx -= f.x * fd; dy -= f.y * fd; dz -= f.z * fd;
      dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const k = rs * curve(CFG.hit, rs) / dl;
      vset(c.hx, dx * k, dy * k, dz * k);
    }
    const rcx = cx - p.x, rcy = cy - p.y, rcz = cz - p.z, w = c.w, bw = B.w, mb = CFG.ballMass;
    const rel = o => vset(o, B.v.x + BR * (ny * bw.z - nz * bw.y) - (c.v.x + w.y * rcz - w.z * rcy), B.v.y + BR * (nz * bw.x - nx * bw.z) - (c.v.y + w.z * rcx - w.x * rcz), B.v.z + BR * (nx * bw.y - ny * bw.x) - (c.v.z + w.x * rcy - w.y * rcx));
    rel(T1);
    let vn = T1.x * nx + T1.y * ny + T1.z * nz;
    if (vn < 0) {
      let tx = T1.x - nx * vn, ty = T1.y - ny * vn, tz = T1.z - nz * vn;
      const tl = Math.sqrt(tx * tx + ty * ty + tz * tz), ft = tl > 1e-6;
      if (ft) { tx /= tl; ty /= tl; tz /= tl; }
      const dn = 1 / mb + cDen(c, rcx, rcy, rcz, nx, ny, nz), dt2 = ft ? 3.5 / mb + cDen(c, rcx, rcy, rcz, tx, ty, tz) : 1;
      let jn = 0, jt = 0;
      const app = (x, y, z, j, spin) => {
        B.v.x += x * j / mb; B.v.y += y * j / mb; B.v.z += z * j / mb; cImp(c, -x * j, -y * j, -z * j, rcx, rcy, rcz);
        if (spin) { const s = 2.5 * j / (mb * BR); bw.x -= (ny * z - nz * y) * s; bw.y -= (nz * x - nx * z) * s; bw.z -= (nx * y - ny * x) * s; }
      };
      for (let it = 0; it < CFG.solverIt; it++) {
        rel(T1); vn = T1.x * nx + T1.y * ny + T1.z * nz;
        const nj = Math.max(0, jn - vn / dn); app(nx, ny, nz, nj - jn, false); jn = nj;
        if (!ft) continue;
        rel(T1);
        const vt = T1.x * tx + T1.y * ty + T1.z * tz, lim = CFG.carBallMu * jn, tj = clamp(jt - vt / dt2, -lim, lim);
        app(tx, ty, tz, tj - jt, true); jt = tj;
      }
    }
    if (pen > 0) { const k = pen * CFG.worldSplit; B.p.x += nx * k * 6 / 7; B.p.y += ny * k * 6 / 7; B.p.z += nz * k * 6 / 7; p.x -= nx * k / 7; p.y -= ny * k / 7; p.z -= nz * k / 7; }
    c.touch = true;
    if (fresh) c.tf = rs || 1e-9;
  }
  function carBallHit(W, c) {
    const B = W.ball;
    if (c.hit) { vadd(B.v, c.hx, 1); const sp = vlen(B.v); if (sp > CFG.ballMax) vscale(B.v, CFG.ballMax / sp); c.hit = false; }
    if (c.tf) { onTouch(W, c, c.tf); c.tf = 0; }
  }


