import { loadSim, loadCam, rig, DT } from './sim.mjs';
const O = loadSim(), C = O.CFG, makeCSCam = loadCam(process.env.CAMSRC);
const K = Object.assign({ fov: C.cam.fov, dist: C.cam.dist, height: C.cam.height, angle: C.cam.angle, stiff: C.cam.stiff, trans: C.cam.trans }, C.camK);
const k3 = (x, y, z) => [x, z, -y];
function run(hz, scen, ballCam) {
  const R = rig(O, { p: [0, -2000, null], v: [0, 800, 0], boost: 100, ball: { p: [1500, 1500, 600] } });
  R.W.pads.length = 0;
  const cam = makeCSCam(K), fdt = 1 / hz, out = [];
  let acc = 0, t = 0, tick = 0;
  const pv = { p: [0, 0, 0], f: [0, 0, 0], u: [0, 0, 0], l: [0, 0, 0] }, cp = a => { const c = R.c; a.p = [c.p.x, c.p.y, c.p.z]; a.f = [c.f.x, c.f.y, c.f.z]; a.u = [c.u.x, c.u.y, c.u.z]; a.l = [c.l.x, c.l.y, c.l.z]; };
  cp(pv);
  for (let fr = 0; t < 4 - 1e-9; fr++) {
    acc += fdt; t += fdt;
    while (acc >= DT - 1e-12) { cp(pv); R.ctl(scen(tick * DT)); R.step(); tick++; acc -= DT; }
    const a = Math.max(0, acc / DT), c = R.c, L = (q, w) => q.map((x, i) => x * (1 - a) + w[i] * a), cu = {}; cp(cu);
    const P = L(pv.p, cu.p), F = L(pv.f, cu.f), U = L(pv.u, cu.u), Lf = L(pv.l, cu.l), B = R.B;
    const I = { set: { fov: K.fov, dist: K.dist, height: K.height, angle: K.angle, stiff: K.stiff, trans: K.trans, swivel: C.cam.swivel, invert: true }, car: k3(...P), F: k3(...F), U: k3(...U), R: k3(-Lf[0], -Lf[1], -Lf[2]), ball: k3(B.p.x, B.p.y, B.p.z), normal: k3(c.n.x, c.n.y, c.n.z), vel: k3(c.v.x, c.v.y, c.v.z), dt: fdt, ballCam, onGround: c.onGround, sup: c.sup, aspect: 16 / 9, lookX: 0, lookY: 0, rear: false };
    const o = cam.step(I);
    out.push({ t, p: [o.p[0] - P[0], -o.p[2] - P[1], o.p[1] - P[2]], d: [o.dir[0], -o.dir[2], o.dir[1]], fov: o.fov });
  }
  return out;
}
const at = (tr, t) => { let i = 1; while (i < tr.length - 1 && tr[i].t < t) i++; const a = tr[i - 1], b = tr[i], k = (t - a.t) / (b.t - a.t), L = (x, y) => x.map((q, j) => q + (y[j] - q) * k); return { p: L(a.p, b.p), d: L(a.d, b.d) }; };
const scen = {
  'aerial turn (jump, boost up, yaw)': t => t < 0.2 ? { throttle: 1, jump: true } : t < 0.35 ? { throttle: 1, pitch: 1 } : t < 2.2 ? { throttle: 1, boost: true, pitch: t < 0.7 ? 1 : 0, yaw: t > 0.8 && t < 1.6 ? 1 : 0 } : { throttle: 1 },
  'ground slalom': t => ({ throttle: 1, boost: t > 0.5 && t < 2, steer: Math.sin(t * 3) > 0 ? 1 : -1 }),
};
for (const bc of [false, true]) for (const [name, f] of Object.entries(scen)) {
  const ref = run(60, f, bc);
  console.log(`\n${name} | ${bc ? 'ball cam' : 'car cam'} | worst deviation from the 60 Hz camera (offset from car, view direction)`);
  for (const hz of [30, 75, 120, 144, 165, 240]) {
    const tr = run(hz, f, bc); let wp = 0, wa = 0, wt = 0;
    for (let t = 0.1; t < 3.95; t += 0.05) { const a = at(ref, t), b = at(tr, t); const dp = Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]); const dot = Math.min(1, a.d[0] * b.d[0] + a.d[1] * b.d[1] + a.d[2] * b.d[2]); const da = Math.acos(dot) * 180 / Math.PI; if (da > wa) { wa = da; wt = t; } if (dp > wp) wp = dp; }
    console.log(`  ${String(hz).padStart(3)} Hz: position ${wp.toFixed(1)} uu, view angle ${wa.toFixed(2)} deg (at t=${wt.toFixed(2)})`);
  }
}
