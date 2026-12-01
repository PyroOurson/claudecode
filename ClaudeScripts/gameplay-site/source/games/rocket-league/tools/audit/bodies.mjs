import { loadSim, rig, DT } from './sim.mjs';
const O = loadSim(), C = O.CFG;
const sp = c => Math.hypot(c.v.x, c.v.y, c.v.z);
console.log('| body | class | rest z | settle wobble | 0->1000 | top | turn r @1000ish | jump hold | hold+double | front flip @1000 | ground hit @1400 | wall top z | landing ok |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const id of O.BODY_IDS) {
  const out = [id, O.BODIES[id].ph];
  { const R = rig(O, { body: id, boost: 0, p: [500, -4600, null] }); R.ctl({}); R.step(240); const z = R.c.p.z; let mn = z, mx = z; for (let i = 0; i < 240; i++) { R.step(); mn = Math.min(mn, R.c.p.z); mx = Math.max(mx, R.c.p.z); } out.push(z.toFixed(3), (mx - mn).toFixed(4));
    R.ctl({ throttle: 1 }); let t = 0, t1 = NaN; while (t < 5) { R.step(); t += DT; if (isNaN(t1) && sp(R.c) >= 1000) t1 = t; } out.push(t1.toFixed(3), sp(R.c).toFixed(1)); }
  { const R = rig(O, { body: id, p: [0, 0, null], boost: 0 }); R.ctl({}); R.step(60); R.ctl({ throttle: 1, steer: 1 }); R.step(120 * 8); out.push((sp(R.c) / Math.abs(R.c.w.z)).toFixed(1) + ' @' + sp(R.c).toFixed(0)); }
  for (const dbl of [false, true]) { const R = rig(O, { body: id, boost: 0 }); R.ctl({}); R.step(120); const z0 = R.c.p.z; let mx = z0, t = 0; while (t < 3) { R.ctl({ jump: t < 0.2 || (dbl && t >= 0.2 + 2 * DT && t < 0.2 + 4 * DT) }); R.step(); t += DT; mx = Math.max(mx, R.c.p.z); } out.push((mx - z0).toFixed(1)); }
  { const R = rig(O, { body: id, v: [0, 1000, 0], boost: 0 }); R.ctl({ throttle: 1, jump: true }); R.step(6); R.ctl({ throttle: 1 }); R.step(3); R.ctl({ throttle: 1, jump: true, pitch: -1 }); R.step(1); R.ctl({ throttle: 1 }); R.step(150); out.push(sp(R.c).toFixed(1) + (R.c.onGround ? '' : ' (air)')); }
  { const R = rig(O, { body: id, p: [0, -1500, null], v: [0, 1400, 0], boost: 100, ball: { p: [0, 0, C.ballRest] } }); R.ctl({ throttle: 1 }); let hit = NaN; for (let i = 0; i < 600; i++) { R.step(); if (Math.hypot(R.B.v.x, R.B.v.y, R.B.v.z) > 50) { R.step(2); hit = Math.hypot(R.B.v.x, R.B.v.y, R.B.v.z); break; } } out.push(hit.toFixed(1)); }
  { const R = rig(O, { body: id, p: [2500, 0, null], v: [0, 2300, 0], boost: 100 }); R.W.pads.length = 0; R.ctl({ throttle: 1, boost: true }); let mz = 0, t = 0; while (t < 4) { R.step(); t += DT; mz = Math.max(mz, R.c.p.z); } out.push(mz.toFixed(0)); }
  { const R = rig(O, { body: id, p: [0, 0, 600], boost: 0, v: [300, 500, 0], w: [1.5, 2, 0.7] }); R.c.onGround = false; R.ctl({}); let ok = true, t = 0; while (t < 6) { R.step(); t += DT; if (![R.c.p.x, R.c.p.y, R.c.p.z, R.c.v.x, R.c.w.x].every(Number.isFinite) || R.c.p.z < 5 || R.c.p.z > 2100) ok = false; } out.push(ok ? 'ok (z ' + R.c.p.z.toFixed(2) + ', up ' + R.c.u.z.toFixed(2) + ')' : 'UNSTABLE'); }
  console.log('| ' + out.join(' | ') + ' |');
}
