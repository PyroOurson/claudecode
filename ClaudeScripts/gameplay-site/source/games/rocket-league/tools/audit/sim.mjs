import fs from 'fs';
import vm from 'vm';
const ROOT = process.env.RL_SRC || decodeURIComponent(new URL('../../src', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
export function loadSim(file = ROOT + '/physics.js') {
  const st = fs.readFileSync(ROOT + '/setup.js', 'utf8'), bi = st.indexOf('Object.assign(BODIES, {'), be = st.indexOf('});', bi) + 3;
  const src = fs.readFileSync(file, 'utf8') + '\n' + st.slice(bi, be) + '\nfor (const k in BODIES) if (!BODY_IDS.includes(k)) BODY_IDS.push(k);\nglobalThis.__SIM = { CFG, PHYS, BODIES, BODY_IDS, makeWorld, worldStep, placeCar, sdf, sdfN, makeBall, ballStep, startMatch, kickoff, predict };\n})();\n';
  const ctx = { Math, console, Float32Array, Float64Array, Uint8Array, Int16Array, Int32Array, Uint16Array, Uint32Array, DataView, ArrayBuffer, Array, Object, JSON, Number, String, Infinity, NaN, isFinite, Set, Map, Symbol, Error, Date, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') };
  ctx.globalThis = ctx;
  vm.runInNewContext(src, ctx);
  return ctx.__SIM;
}
export function loadCam(file = ROOT + '/visuals.js') {
  const t = fs.readFileSync(file, 'utf8');
  const a = t.indexOf('const makeCSCam = K => {'), b = t.indexOf('        let AC = null');
  const body = t.slice(a, b);
  const ctx = { Math, Float64Array, Number, console }; ctx.globalThis = ctx;
  vm.runInNewContext(body + '\nglobalThis.__C = makeCSCam;', ctx);
  return ctx.__C;
}
export const DT = 1 / 120;
export function rig(O, { body = 'octane', p = [0, -3000, null], yaw = Math.PI / 2, v, w, boost = 100, ball } = {}) {
  const W = O.makeWorld({ roster: [{ team: 0, name: 'T', bot: false, body }] });
  W.pr = true; W.state = 'play';
  const c = W.cars[0];
  O.placeCar(c, p[0], p[1], yaw, p[2] == null ? undefined : p[2]);
  c.prevJump = false;
  if (v) { Object.assign(c.v, { x: v[0], y: v[1], z: v[2] }); if (Math.hypot(v[0], v[1]) > O.CFG.stopV) c.pk.brk = O.CFG.coastBrake; }
  if (w) Object.assign(c.w, { x: w[0], y: w[1], z: w[2] });
  c.boost = boost;
  const B = W.ball, bp = (ball && ball.p) || [-3500, 4500, O.CFG.ballRest], bv = (ball && ball.v) || [0, 0, 0], bw = (ball && ball.w) || [0, 0, 0];
  Object.assign(B.p, { x: bp[0], y: bp[1], z: bp[2] }); Object.assign(B.v, { x: bv[0], y: bv[1], z: bv[2] }); Object.assign(B.w, { x: bw[0], y: bw[1], z: bw[2] });
  const ctl = k => Object.assign(c.ctl, { throttle: 0, steer: 0, pitch: 0, yaw: 0, roll: 0, jump: false, boost: false, slide: false }, k);
  const step = (n = 1) => { for (let i = 0; i < n; i++) O.worldStep(W, DT); };
  return { W, c, B, ctl, step };
}
