import { loadSim, rig, DT } from './sim.mjs';
const O = loadSim(), C = O.CFG;
const rows = [];
const row = (name, got, exp, tol, unit = '') => rows.push({ name, got, exp, tol, unit, ok: exp == null ? null : Math.abs(got - exp) <= tol });
const sp = c => Math.hypot(c.v.x, c.v.y, c.v.z);
const settle = R => { R.ctl({}); R.step(60); };
const curve = (c, x) => { if (x <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const a = c[i - 1], b = c[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return c[c.length - 1][1]; };
const integ = (acc, v0, pred, max = 20) => { let v = v0, t = 0; while (t < max) { v += acc(v) * DT; t += DT; if (pred(v)) return t; } return NaN; };

{ const R = rig(O, { boost: 0, p: [500, -4600, null] }); settle(R); row('car rest height (default body)', R.c.p.z, 17.0, 0.1, 'uu');
  R.ctl({ throttle: 1 }); let t = 0, t1000 = NaN; while (t < 5) { R.step(); t += DT; if (isNaN(t1000) && sp(R.c) >= 1000) t1000 = t; }
  row('throttle 0->1000', t1000, integ(v => 1600 * curve(C.drive, v), 0, v => v >= 1000), 0.02, 's');
  row('throttle top speed', sp(R.c), 1410, 1.5, 'uu/s');
  R.ctl({}); let tc = 0; while (sp(R.c) > 1 && tc < 10) { R.step(); tc += DT; }
  row('coast from top speed to 0', tc, 1410 / 525, 0.08, 's'); }
{ const R = rig(O, { boost: 100, p: [500, -4600, null] }); settle(R); R.W.pads.length = 0; R.ctl({ throttle: 1, boost: true }); let t = 0, t14 = NaN, t22 = NaN, sup = NaN; while (t < 2.9) { R.step(); t += DT; if (isNaN(t14) && sp(R.c) >= 1400) t14 = t; if (isNaN(t22) && sp(R.c) >= 2200) t22 = t; if (isNaN(sup) && R.c.sup) sup = t; }
  const a = v => 1600 * curve(C.drive, v) + 2975 / 3;
  row('boost 0->1400', t14, integ(a, 0, v => v >= 1400), 0.02, 's');
  row('boost 0->2200', t22, integ(a, 0, v => v >= 2200), 0.02, 's');
  row('supersonic flag at', sup, t22, 0.02, 's');
  row('boost top speed', sp(R.c), 2300, 0.5, 'uu/s');
  row('boost used in 2.9 s', 100 - R.c.boost, 2.9 * 100 / 3, 0.6, ''); }
{ const R = rig(O, { boost: 100 }); settle(R); R.ctl({ boost: true }); R.step(1); R.ctl({}); const b0 = R.c.boost; R.step(30); row('min boost burst (tap)', (100 - R.c.boost), 0.1 * 100 / 3, 0.35, 'boost'); }
{ const R = rig(O, { v: [0, 1400, 0], boost: 0 }); R.ctl({ throttle: -1 }); let t = 0; const y0 = R.c.p.y; while (R.c.v.y > 0 && t < 5) { R.step(); t += DT; }
  row('brake 1400->0 time', t, 1400 / 3500, 0.02, 's'); row('brake 1400->0 distance', R.c.p.y - y0, 1400 * 1400 / 7000, 8, 'uu'); }
for (const v0 of [1400, 2300]) {
  const R = rig(O, { p: [0, 0, null], v: [0, v0, 0], boost: 100 });
  R.ctl({ throttle: v0 >= 1400 ? 1 : 0.0, steer: 1, boost: v0 > 1410 }); R.step(4);
  let best = null;
  for (let i = 0; i < 240; i++) { R.step(); const s = Math.hypot(R.c.v.x, R.c.v.y), w = Math.abs(R.c.w.z); if (Math.abs(s - v0) < 40 && w > 0.05) { const r = s / w; if (!best || Math.abs(s - v0) < best.d) best = { d: Math.abs(s - v0), r, s }; } }
  const k = v0 < 500 ? 0.0069 - 5.84e-6 * v0 : v0 < 1000 ? 0.00561 - 3.26e-6 * v0 : v0 < 1500 ? 0.0043 - 1.95e-6 * v0 : v0 < 1750 ? 0.003025 - 1.1e-6 * v0 : 0.0018 - 4e-7 * v0;
  row('turn radius v/yawrate near ' + v0, best ? best.r : NaN, 1 / k, 1 / k * 0.2, 'uu');
}
{ const R = rig(O, { p: [0, 0, null], boost: 0 }); settle(R); R.ctl({ throttle: 1, steer: 1 }); R.step(120 * 8); row('full-lock steady speed', sp(R.c), 1234, 25, 'uu/s'); row('full-lock steady yaw rate', Math.abs(R.c.w.z), null, 0, 'rad/s'); }
const jumpH = (hold, dbl) => { const R = rig(O, { boost: 0 }); settle(R); const z0 = R.c.p.z; let mx = z0, t = 0, d = false; while (t < 3) { R.ctl({ jump: t < hold || (dbl && t >= hold + 2 * DT && t < hold + 4 * DT) }); R.step(); t += DT; mx = Math.max(mx, R.c.p.z); } return mx - z0; };
row('jump tap height (reference sim 72.2)', jumpH(DT, false), 72.2, 1, 'uu');
row('jump full-hold height (reference sim 214.9)', jumpH(0.2, false), 214.9, 1, 'uu');
row('jump hold + double jump (reference sim 469.1)', jumpH(0.2, true), 469.1, 4, 'uu');
{ const R = rig(O, { boost: 0 }); settle(R); R.ctl({ jump: true }); R.step(3); R.ctl({}); R.step(160); R.ctl({ jump: true }); R.step(1); row('double jump expires 1.25 s after jump (flag)', R.c.djumped ? 1 : 0, 0, 0, ''); }
{ const R = rig(O, { boost: 0, p: [0, 0, 1700] }); R.c.onGround = false; R.ctl({}); R.step(180); const vz0 = R.c.v.z; R.ctl({ jump: true }); R.step(1); row('fell without jumping: jump still available after 1.5 s', R.c.djumped || R.c.flipped ? 1 : 0, 1, 0, ''); }
const flip = (v0, dir) => { const R = rig(O, { v: [0, v0, 0], boost: 0 }); R.ctl({ throttle: 1, jump: true }); R.step(6); R.ctl({ throttle: 1 }); R.step(3); R.ctl({ throttle: 1, jump: true, pitch: dir === 'f' ? -1 : dir === 'b' ? 1 : 0, yaw: dir === 's' ? 1 : 0 }); R.step(1); return { R, vx: R.c.v.x, vy: R.c.v.y }; };
{ const a = flip(1000, 'f'); row('front flip from 1000: forward speed just after', a.vy, null, 0, 'uu/s (expect ~1000+500 +throttle)');
  const b = flip(1000, 's'); row('side flip from 1000: sideways speed', Math.abs(b.vx), 500 * (0.9 * 1000 / 2300 + 1), 12, 'uu/s');
  const c = flip(1000, 'b'); row('back flip from 1000: forward speed change', c.vy - 1000, -500 * (1.5 * 1000 / 2300 + 1) * 16 / 15, 40, 'uu/s');
  const R = a.R; R.ctl({ throttle: 1 }); let t = 0, mw = 0; while (t < 0.6) { R.step(); t += DT; mw = Math.max(mw, Math.hypot(R.c.w.x, R.c.w.y, R.c.w.z)); } row('flip max angular speed', mw, 5.5, 0.01, 'rad/s'); }
{ const a = flip(1000, 'f'); const R = a.R; R.ctl({ pitch: 1 }); R.step(30); row('flip cancel: pitch rate after 0.25 s of opposite stick', Math.abs(R.c.w.x) + Math.abs(R.c.w.y), null, 0, 'rad/s (small = cancelled)'); }
const air = axis => { const R = rig(O, { p: [0, 0, 1000], boost: 0 }); R.c.onGround = false; R.ctl({ [axis]: 1 }); R.step(1); const w1 = Math.hypot(R.c.w.x, R.c.w.y, R.c.w.z); R.step(1); const w2 = Math.hypot(R.c.w.x, R.c.w.y, R.c.w.z); R.step(200); return { acc: (w2 - w1) / DT, max: Math.hypot(R.c.w.x, R.c.w.y, R.c.w.z) }; };
{ const p = air('pitch'), y = air('yaw'), r = air('roll'); row('air pitch accel', p.acc, 12.46, 0.25, 'rad/s2'); row('air yaw accel', y.acc, 9.11, 0.2, 'rad/s2'); row('air roll accel (2nd tick, damped)', r.acc, 38.34 - 38.34 / 120 * 50 * C.torqueK, 0.1, 'rad/s2'); row('air max angular speed', Math.max(p.max, y.max, r.max), 5.5, 0.01, 'rad/s'); }
{ const R = rig(O, { p: [0, 0, 1000], boost: 100 }); R.c.onGround = false; R.ctl({ boost: true }); R.step(2); const v1 = R.c.v.y; R.step(1); row('air boost accel', (R.c.v.y - v1) / DT, 3175 / 3, 2, 'uu/s2');
  const R2 = rig(O, { p: [0, 0, 1000], boost: 0 }); R2.c.onGround = false; R2.ctl({ throttle: 1 }); R2.step(2); const u1 = R2.c.v.y; R2.step(1); row('air throttle accel', (R2.c.v.y - u1) / DT, 200 / 3, 1, 'uu/s2');
  const R3 = rig(O, { p: [0, 0, 1000], boost: 0 }); R3.c.onGround = false; R3.ctl({}); R3.step(2); const z1 = R3.c.v.z; R3.step(1); row('gravity', (R3.c.v.z - z1) / DT, -650, 0.5, 'uu/s2'); }
{ const b = O.makeBall(); b.p.z = 1000; let t = 0, pk = [], up = false, mx = 0; while (t < 12 && pk.length < 4) { const vz0 = b.v.z; O.ballStep(b, DT); t += DT; if (b.v.z > 0) { up = true; mx = Math.max(mx, b.p.z); } else if (up) { pk.push(mx); up = false; mx = 0; } }
  let h = 1000 - C.ballR, ex = []; for (let i = 0; i < 4; i++) { h *= 0.36; ex.push(h + C.ballR); }
  for (let i = 0; i < 3; i++) row('ball drop from 1000: bounce peak ' + (i + 1), pk[i], ex[i], ex[i] * 0.06, 'uu (drag-free estimate)'); }
{ const b = O.makeBall(); b.p.z = 1000; b.v.x = 0; b.v.y = 0; b.v.z = 0; b.v.x = 9000; O.ballStep(b, DT); row('ball max speed', Math.hypot(b.v.x, b.v.y, b.v.z), 6000, 6, 'uu/s');
  const b2 = O.makeBall(); b2.p.z = 1000; b2.w.x = 50; O.ballStep(b2, DT); row('ball max spin', Math.hypot(b2.w.x, b2.w.y, b2.w.z), 6, 0.001, 'rad/s');
  const b3 = O.makeBall(); b3.p.z = 1000; b3.v.x = 1000; for (let i = 0; i < 120; i++) { b3.v.z = 0; b3.p.z = 1000; O.ballStep(b3, DT); } row('ball air drag: 1000 after 1 s', Math.abs(b3.v.x), 970, 1, 'uu/s');
  const b4 = O.makeBall(); for (let i = 0; i < 240; i++) O.ballStep(b4, DT); row('ball rest height', b4.p.z, 93.15, 0.6, 'uu'); }
for (const v0 of [500, 1400, 2300]) { const R = rig(O, { p: [0, -1500, null], v: [0, v0, 0], boost: 100, ball: { p: [0, 0, C.ballRest] } }); R.ctl({ throttle: 1, boost: v0 > 1410 }); let hit = NaN; for (let i = 0; i < 600; i++) { R.step(); const s = Math.hypot(R.B.v.x, R.B.v.y, R.B.v.z); if (s > 50) { R.step(2); hit = Math.hypot(R.B.v.x, R.B.v.y, R.B.v.z); break; } } row('ground hit, car at ~' + v0 + ': ball speed', hit, null, 0, 'uu/s'); }
{ const R = rig(O, { p: [2500, 0, null], v: [0, 2300, 0], boost: 100 }); R.W.pads.length = 0; R.ctl({ throttle: 1, boost: true }); let maxZ = 0, t = 0; while (t < 4) { R.step(); t += DT; maxZ = Math.max(maxZ, R.c.p.z); } row('drive up back wall at 2300: max height reached', maxZ, null, 0, 'uu (ceiling ' + C.H + ')'); }
{ const R = rig(O, { boost: 0, p: [3584, 0, null], yaw: 0 }); const pad = R.W.pads.find(p => p.big); R.c.p.x = pad.x - 400; R.c.p.y = pad.y; R.ctl({ throttle: 1 }); let got = NaN; for (let i = 0; i < 400; i++) { R.step(); if (R.c.boost > 50 && isNaN(got)) got = pad.x - R.c.p.x; } row('big pad: boost after pickup', R.c.boost, 100, 0.01, ''); row('big pad pickup distance', got, 208, 14, 'uu');
  }
{ const R = rig(O, { boost: 0, p: [3584, 0, null], yaw: 0 }); const pad = R.W.pads.find(p => p.big); R.c.p.x = pad.x - 100; R.c.p.y = pad.y; R.ctl({}); R.step(2); let t = 0; while (pad.t > 0 && t < 20) { R.step(); t += DT; } row('big pad respawn', t, 10, 0.05, 's');
  const sm = R.W.pads.find(p => !p.big); R.c.p.x = sm.x; R.c.p.y = sm.y; R.c.boost = 0; R.step(2); const got = R.c.boost; t = 0; while (sm.t > 0 && t < 20) { R.step(); t += DT; } row('small pad amount', got, 12, 0.01, ''); row('small pad respawn', t, 4, 0.05, 's'); }
{ const R = rig(O, { p: [0, -2000, null], v: [0, 2300, 0], boost: 100 }); const W = R.W; row('pads: count big/small', W.pads.filter(p => p.big).length * 100 + W.pads.filter(p => !p.big).length, 628, 0, ''); }
console.log('| check | measured | expected | ok |'); console.log('|---|---|---|---|');
for (const r of rows) console.log(`| ${r.name} | ${Number.isFinite(r.got) ? Math.round(r.got * 1000) / 1000 : r.got} ${r.unit} | ${r.exp == null ? '-' : Math.round(r.exp * 1000) / 1000} | ${r.ok == null ? 'info' : r.ok ? 'OK' : 'DIFF'} |`);
