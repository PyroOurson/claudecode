const S = require('./simload.js');
const DT = 1 / S.CFG.hz, ids = Object.keys(S.BODIES);
const pick = ph => ids.find(k => S.BODIES[k].ph === ph) || ids[0];
function rig(body, car = {}, ball = {}) {
  const W = S.makeWorld({ roster: [{ team: 0, name: 'T', bot: false, body }] });
  W.pr = true; W.state = 'play';
  const c = W.cars[0], p = car.p || [0, -3000, null];
  S.placeCar(c, p[0], p[1], car.yaw == null ? Math.PI / 2 : car.yaw, p[2] == null ? undefined : p[2]);
  c.prevJump = false;
  if (car.v) { c.v.x = car.v[0]; c.v.y = car.v[1]; c.v.z = car.v[2]; if (Math.hypot(car.v[0], car.v[1]) > S.CFG.stopV) c.pk.brk = S.CFG.coastBrake; }
  c.boost = car.boost == null ? 100 : car.boost;
  const B = W.ball, bp = ball.p || [-3500, 4500, S.CFG.ballRest], bv = ball.v || [0, 0, 0];
  B.p.x = bp[0]; B.p.y = bp[1]; B.p.z = bp[2]; B.v.x = bv[0]; B.v.y = bv[1]; B.v.z = bv[2]; B.w.x = B.w.y = B.w.z = 0;
  const ctl = k => Object.assign(c.ctl, { throttle: 0, steer: 0, pitch: 0, yaw: 0, roll: 0, jump: false, boost: false, slide: false }, k);
  const step = (n = 1) => { for (let i = 0; i < n; i++) S.worldStep(W, DT); };
  return { W, c, B, ctl, step, sp: () => Math.hypot(c.v.x, c.v.y, c.v.z) };
}
const r3 = x => Math.round(x * 1000) / 1000, r1 = x => Math.round(x * 10) / 10;
const out = {};
for (const ph of ['default', 'flat']) {
  const body = pick(ph), o = out[ph] = { body };
  let g = rig(body); g.step(60); o.rest = r3(g.c.p.z);
  g = rig(body); g.ctl({ throttle: 1 }); let t = 0; while (g.sp() < 1000 && t < 2000) { g.step(); t++; } o.thr1000 = r3(t * DT); g.step(330); o.top = r1(g.sp());
  g = rig(body); g.ctl({ throttle: 1, boost: true }); t = 0; let t14 = 0; while (g.sp() < 2200 && t < 2000) { g.step(); t++; if (!t14 && g.sp() >= 1400) t14 = t; } o.boost1400 = r3(t14 * DT); o.boost2200 = r3(t * DT); g.step(240); o.boostTop = r1(g.sp());
  g = rig(body, { v: [0, 1400, 0] }); g.ctl({}); t = 0; while (g.sp() > 1 && t < 3000) { g.step(); t++; } o.coast = r3(t * DT);
  g = rig(body, { v: [0, 1400, 0] }); g.ctl({ throttle: -1 }); t = 0; const y0 = g.c.p.y; while (g.c.v.y > 1 && t < 3000) { g.step(); t++; } o.brake = r3(t * DT); o.brakeDist = r1(g.c.p.y - y0);
  o.turn = {};
  for (const v of [500, 1000, 1400, 2300]) {
    g = rig(body, { p: [0, 0, null], v: [0, v, 0] }); g.ctl({ throttle: 1, steer: 1, boost: v > 1410 }); g.step(240);
    let wz = 0, sv = 0; for (let i = 0; i < 120; i++) { g.step(); wz += Math.abs(g.c.w.z); sv += g.sp(); }
    o.turn[v] = r1(sv / wz);
  }
  g = rig(body); g.ctl({ jump: true }); g.step(1); g.ctl({}); let mz = 0; for (let i = 0; i < 300; i++) { g.step(); mz = Math.max(mz, g.c.p.z); } o.jumpTap = r1(mz - o.rest);
  g = rig(body); g.ctl({ jump: true }); mz = 0; for (let i = 0; i < 300; i++) { g.step(); if (i === 40) g.ctl({}); mz = Math.max(mz, g.c.p.z); } o.jumpHold = r1(mz - o.rest);
  g = rig(body); g.ctl({ jump: true }); mz = 0; for (let i = 0; i < 400; i++) { g.step(); if (i === 24) g.ctl({}); if (i === 26) g.ctl({ jump: true }); if (i === 28) g.ctl({}); mz = Math.max(mz, g.c.p.z); } o.jumpDouble = r1(mz - o.rest);
  g = rig(body, { v: [0, 1000, 0] }); g.ctl({ jump: true, throttle: 1 }); g.step(4); g.ctl({ throttle: 1 }); g.step(4); g.ctl({ jump: true, pitch: -1, throttle: 1 }); g.step(2); g.ctl({ throttle: 1 }); g.step(20); o.frontFlip = r1(Math.hypot(g.c.v.x, g.c.v.y));
  o.hit = {};
  for (const v of [500, 1000, 1400, 2300]) {
    g = rig(body, { p: [0, -600, null], v: [0, v, 0] }, { p: [0, 0, S.CFG.ballRest] }); g.ctl({ throttle: 1, boost: v > 1410 });
    let mb = 0; for (let i = 0; i < 240; i++) { g.step(); mb = Math.max(mb, Math.hypot(g.B.v.x, g.B.v.y, g.B.v.z)); } o.hit[v] = r1(mb);
  }
}
{
  const g = rig(pick('default'), {}, { p: [0, 0, 1000] }), pk = []; let up = false, mz = 0;
  for (let i = 0; i < 1500 && pk.length < 4; i++) { g.step(); if (g.B.v.z > 0) { up = true; mz = Math.max(mz, g.B.p.z); } else if (up) { pk.push(r1(mz)); up = false; mz = 0; } }
  out.ballBounce = pk;
  const h = rig(pick('default'), {}, { p: [0, -2000, S.CFG.ballRest], v: [0, 1000, 0] }), rl = [];
  for (let i = 1; i <= 600; i++) { h.step(); if (i === 120 || i === 240 || i === 600) rl.push(r1(Math.hypot(h.B.v.x, h.B.v.y))); }
  out.ballRoll = rl;
  let nan = 0; const W = S.makeWorld({ size: 3, human: false }); S.startMatch(W);
  const t0 = Date.now(); for (let i = 0; i < 120 * 120; i++) { S.worldStep(W, DT); W.events.length = 0; }
  for (const c of W.cars) if (!Number.isFinite(c.p.x + c.p.y + c.p.z + c.v.x + c.v.y + c.v.z)) nan++;
  if (!Number.isFinite(W.ball.p.x + W.ball.p.y + W.ball.p.z)) nan++;
  let oob = 0; for (const c of W.cars) if (Math.abs(c.p.x) > S.CFG.X + 50 || Math.abs(c.p.y) > S.CFG.Y + S.CFG.goalD + 50 || c.p.z < -5 || c.p.z > S.CFG.H + 50) oob++;
  out.botMatch = { ticks: 14400, ms: Date.now() - t0, usPerTick: Math.round((Date.now() - t0) / 14.4), nan, oob, score: W.score, state: W.state };
}
console.log(JSON.stringify(out, null, 1));
