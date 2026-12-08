(() => {
'use strict';
const TAU = Math.PI * 2, PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = t => t * t * (3 - 2 * t);
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const ID = 'low-lap', G = '.gm-' + ID;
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
const mkRng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mad3 = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len3 = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const nrm3 = a => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const qrot = (q, v) => {
  const x = q[0], y = q[1], z = q[2], w = q[3];
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
};
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
];
const qnrm = q => { const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
const qAxis = (ax, a) => { const s = Math.sin(a / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(a / 2)]; };
const qBasis = (r, u, b) => {
  const m00 = r[0], m10 = r[1], m20 = r[2], m01 = u[0], m11 = u[1], m21 = u[2], m02 = b[0], m12 = b[1], m22 = b[2];
  const tr = m00 + m11 + m22;
  let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
  else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; q = [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
  else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; q = [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
  else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; q = [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s]; }
  return qnrm(q);
};
const qSlerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
  if (d < 0) { d = -d; s = -1; }
  let k0, k1;
  if (d > 0.9995) { k0 = 1 - t; k1 = t; }
  else { const th = Math.acos(d), sn = Math.sin(th); k0 = Math.sin((1 - t) * th) / sn; k1 = Math.sin(t * th) / sn; }
  return [a[0] * k0 + b[0] * k1 * s, a[1] * k0 + b[1] * k1 * s, a[2] * k0 + b[2] * k1 * s, a[3] * k0 + b[3] * k1 * s];
};
const hex2lin = h => { const n = parseInt(h.slice(1), 16); return [Math.pow(((n >> 16) & 255) / 255, 2.2), Math.pow(((n >> 8) & 255) / 255, 2.2), Math.pow((n & 255) / 255, 2.2)]; };
const fmtT = ms => {
  if (ms == null || !isFinite(ms)) return '--:--.---';
  const neg = ms < 0; ms = Math.abs(Math.round(ms));
  const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, k = ms % 1000;
  return (neg ? '-' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + String(k).padStart(3, '0');
};
const fmtD = ms => (ms >= 0 ? '+' : '-') + fmtT(Math.abs(ms));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64e = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray ? bytes.subarray(i, i + 8192) : bytes.slice(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const b64d = str => { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; const s = atob(str), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
const CELL = 20, HALF = 10, HU = 5, GY = -0.35, THK = 0.7;
const rotXZ = (x, z, r) => (r === 0 ? [x, z] : r === 1 ? [-z, x] : r === 2 ? [-x, -z] : [z, -x]);
const SEASONS = [
  { name: 'Coast', key: 'coast', pal: ['#5f6676', '#ff6b57', '#f6f3ea', '#3a3f50', '#4a5063', '#454b5d', '#2fd4c0', '#4b5163', '#737b8d', '#878ea0', '#626a7c', '#15171e', '#f7f5ef', '#ff5a4f', '#2fd4c0', '#2fd4c0', '#b9b5a8'], ground: '#3fbcc6', ground2: '#2f9fb0', hill: ['#78c06e', '#5aa65c', '#e3cf98'], sky: ['#2b8ef0', '#86cdfa', '#fff0d6'], fog: '#cdeefa', sun: '#fff3dc', cloud: '#ffffff', gmu: 0.55, tint: '#3fbcc6', li: [0.62, 0.8] },
  { name: 'City', key: 'city', pal: ['#464c66', '#ff3fa4', '#e8ecff', '#252839', '#33374d', '#2f3348', '#3ff0ff', '#363a52', '#555b7a', '#646a8a', '#4d5370', '#0e0f16', '#eef1ff', '#ff3fa4', '#3ff0ff', '#3ff0ff', '#5f6584'], ground: '#23253a', ground2: '#181a2a', hill: ['#2a2e4a', '#23263e', '#323858'], sky: ['#070a1f', '#251c58', '#7d3d92'], fog: '#3b2d68', sun: '#b4c2ff', cloud: '#3b2f6b', gmu: 0.4, tint: '#7d3d92', li: [0.62, 0.5] },
  { name: 'Canyon', key: 'canyon', pal: ['#5d5560', '#ff8a3d', '#fbead2', '#3f3337', '#55484d', '#4d4146', '#ffd166', '#54474c', '#7b6f76', '#8d8088', '#6c6168', '#17121a', '#fbf3e6', '#ff7a3d', '#ffd166', '#ffd166', '#a8857a'], ground: '#c2683f', ground2: '#7d3a2e', hill: ['#b5543a', '#94402f', '#d47a4c'], sky: ['#33256a', '#d8607e', '#ffb46a'], fog: '#eaa07a', sun: '#ffb37a', cloud: '#ffc2a8', gmu: 0.7, tint: '#d8607e', li: [0.58, 0.85] }
];
SEASONS.forEach(s => { s.lp = s.pal.map(hex2lin); });
const PROFS = {
  road: { pts: [[-5.9, 0], [-5, 0], [5, 0], [5.9, 0]], seg: [{ c: 'k', kd: 1 }, { c: 0, kd: 1 }, { c: 'k', kd: 1 }], bot: [0, 3] },
  boost: { pts: [[-5.9, 0], [-5, 0], [5, 0], [5.9, 0]], seg: [{ c: 'k', kd: 1 }, { c: 7, kd: 3 }, { c: 'k', kd: 1 }], bot: [0, 3] },
  wallL: { pts: [[-13, 12], [-13, 8], [-12.39, 4.94], [-10.66, 2.34], [-8.06, 0.61], [-5, 0], [5, 0], [5.9, 0]], seg: [{ c: 3, kd: 2 }, { c: 3, kd: 2 }, { c: 3, kd: 2 }, { c: 3, kd: 2 }, { c: 3, kd: 2 }, { c: 0, kd: 1 }, { c: 'k', kd: 1 }], bot: [-1, 7] },
  tube: { pts: [[-5.6, 4], [-5.6, 0], [5.6, 0], [5.6, 4]], seg: [{ c: 3, kd: 2 }, { c: 5, kd: 1 }, { c: 3, kd: 2 }], bot: [1, 2] },
  wide: { pts: [[-10, 0], [10, 0]], seg: [{ c: 8, kd: 1 }], bot: [0, 1] }
};
PROFS.wallR = { pts: PROFS.wallL.pts.map(p => [-p[0], p[1]]).reverse(), seg: PROFS.wallL.seg.slice().reverse(), bot: [PROFS.wallL.pts.length - 1 - 7, -1] };
const PIECES = [], DEF = {};
function addDef(id, name, cat, o) {
  const d = Object.assign({ id, name, cat, idx: PIECES.length, prof: 'road', exit: [0, -1, 0, 0], cells: null }, o);
  PIECES.push(d); DEF[id] = d; return d;
}
const straightFn = nc => s => [0, 0, HALF - s * nc * CELL];
const curveFn = (k, dir) => { const R = (k + 0.5) * CELL; return s => { const a = s * PI / 2; return [dir * R * (1 - Math.cos(a)), 0, HALF - R * Math.sin(a)]; }; };
const slopeFn = (nc, n) => s => [0, n * HU * (s - Math.sin(TAU * s) / TAU), HALF - s * nc * CELL];
const kickFn = (nc, rise) => s => [0, rise * s * s, HALF - s * nc * CELL];
const LOOP_R = 16;
const loopFn = side => s => { const t = s * TAU; return [side * CELL * (t - Math.sin(t)) / TAU, LOOP_R * (1 - Math.cos(t)), HALF - LOOP_R * Math.sin(t)]; };
const loopUp = s => { const t = s * TAU; return [0, Math.cos(t), Math.sin(t)]; };
const sbendFn = side => s => [side * CELL * (s - Math.sin(TAU * s) / TAU), 0, HALF - s * 3 * CELL];
addDef('st', 'Straight', 'Road', { fn: straightFn(1) });
addDef('st2', 'Straight 2', 'Road', { fn: straightFn(2), exit: [0, -2, 0, 0] });
addDef('bo', 'Boost', 'Road', { fn: straightFn(1), prof: 'boost', chev: true });
addDef('ni', 'Narrow in', 'Road', { fn: straightFn(1), wf: s => 1 - 0.42 * sstep(s) });
addDef('nr', 'Narrow', 'Road', { fn: straightFn(1), wf: () => 0.58 });
addDef('no', 'Narrow out', 'Road', { fn: straightFn(1), wf: s => 0.58 + 0.42 * sstep(s) });
addDef('nb', 'Narrow boost', 'Road', { fn: straightFn(1), prof: 'boost', chev: true, wf: () => 0.58 });
addDef('sa', 'Start', 'Gates', { fn: straightFn(1), gate: 'start' });
addDef('ck', 'Checkpoint', 'Gates', { fn: straightFn(1), gate: 'cp' });
addDef('fi', 'Finish', 'Gates', { fn: straightFn(1), gate: 'fin' });
[1, 2, 3].forEach(k => {
  addDef('cl' + k, 'Curve L' + k, 'Curves', { fn: curveFn(k - 1, -1), exit: [-k, -(k - 1), 0, -1] });
  addDef('cr' + k, 'Curve R' + k, 'Curves', { fn: curveFn(k - 1, 1), exit: [k, -(k - 1), 0, 1] });
});
[2, 3].forEach(k => {
  addDef('bl' + k, 'Banked L' + k, 'Banked', { fn: curveFn(k - 1, -1), bank: s => -0.46 * Math.sin(PI * s), exit: [-k, -(k - 1), 0, -1] });
  addDef('br' + k, 'Banked R' + k, 'Banked', { fn: curveFn(k - 1, 1), bank: s => 0.46 * Math.sin(PI * s), exit: [k, -(k - 1), 0, 1] });
});
addDef('su1', 'Slope up', 'Slopes', { fn: slopeFn(1, 1), exit: [0, -1, 1, 0] });
addDef('sd1', 'Slope down', 'Slopes', { fn: slopeFn(1, -1), exit: [0, -1, -1, 0] });
addDef('sul', 'Long slope up', 'Slopes', { fn: slopeFn(2, 1), exit: [0, -2, 1, 0] });
addDef('sdl', 'Long slope down', 'Slopes', { fn: slopeFn(2, -1), exit: [0, -2, -1, 0] });
addDef('su2', 'Steep up', 'Slopes', { fn: slopeFn(2, 2), exit: [0, -2, 2, 0] });
addDef('sd2', 'Steep down', 'Slopes', { fn: slopeFn(2, -2), exit: [0, -2, -2, 0] });
addDef('rp', 'Kicker', 'Jumps', { fn: kickFn(1, 2.5), exit: [0, -1, 0, 0] });
addDef('rp2', 'Big kicker', 'Jumps', { fn: kickFn(2, 5), exit: [0, -2, 1, 0] });
addDef('lpl', 'Loop left', 'Loops', { fn: loopFn(-1), up: loopUp, prof: 'tube', exit: [-1, 0, 0, 0], ds: 2.5 });
addDef('lpr', 'Loop right', 'Loops', { fn: loopFn(1), up: loopUp, prof: 'tube', exit: [1, 0, 0, 0], ds: 2.5 });
addDef('wl', 'Wall left', 'Walls', { fn: straightFn(1), prof: 'wallL' });
addDef('wr', 'Wall right', 'Walls', { fn: straightFn(1), prof: 'wallR' });
addDef('wcl', 'Wall curve L', 'Walls', { fn: curveFn(2, -1), prof: 'wallR', bank: s => -0.24 * Math.sin(PI * s), exit: [-3, -2, 0, -1] });
addDef('wcr', 'Wall curve R', 'Walls', { fn: curveFn(2, 1), prof: 'wallL', bank: s => 0.24 * Math.sin(PI * s), exit: [3, -2, 0, 1] });
addDef('sl', 'S-bend L', 'Curves', { fn: sbendFn(-1), exit: [-1, -3, 0, 0] });
addDef('sr', 'S-bend R', 'Curves', { fn: sbendFn(1), exit: [1, -3, 0, 0] });
addDef('pl', 'Plane', 'Blocks', { fn: straightFn(1), prof: 'wide', N: 2, nopillar: false });
addDef('wd', 'Wedge', 'Blocks', { fn: s => [0, HU * s, HALF - s * CELL], prof: 'wide', N: 2, exit: [0, -1, 1, 0] });
addDef('blk', 'Block', 'Blocks', { custom: true, cells: [[0, 0, 0]] });
const CATS = ['Road', 'Curves', 'Banked', 'Slopes', 'Jumps', 'Loops', 'Walls', 'Gates', 'Blocks'];
const PIDX = { start: DEF.sa.idx, cp: DEF.ck.idx, fin: DEF.fi.idx };

function posAt(d, s) {
  const p = d.fn(s);
  if (d.bank) { const b = d.bank(s); return [p[0], p[1] + 5.9 * Math.sin(Math.abs(b)), p[2]]; }
  return p;
}
function frameAt(d, s) {
  const e = 1e-4, a = posAt(d, clamp(s - e, 0, 1)), b = posAt(d, clamp(s + e, 0, 1)), p = posAt(d, s);
  const f = nrm3(sub3(b, a));
  const r0 = nrm3(crs3(f, d.up ? d.up(s) : [0, 1, 0])), u0 = crs3(r0, f);
  const ro = d.bank ? d.bank(s) : 0;
  if (!ro) return { p, f, r: r0, u: u0 };
  const c = Math.cos(ro), sn = Math.sin(ro);
  return { p, f, r: sub3(mul3(r0, c), mul3(u0, sn)), u: add3(mul3(u0, c), mul3(r0, sn)) };
}
function lenOf(d) {
  let l = 0, q = posAt(d, 0);
  for (let i = 1; i <= 48; i++) { const p = posAt(d, i / 48); l += len3(sub3(p, q)); q = p; }
  return l;
}
function mq(m, a, b, c, dd, ci, kd) {
  const P = m.p;
  P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], dd[0], dd[1], dd[2]);
  m.ci.push(ci, ci); m.kd.push(kd, kd);
}
function mt(m, a, b, c, ci, kd) {
  m.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  m.ci.push(ci); m.kd.push(kd);
}
function obox(m, c, ax, ay, az, hx, hy, hz, ci, kd) {
  const pt = (sx, sy, sz) => [c[0] + ax[0] * hx * sx + ay[0] * hy * sy + az[0] * hz * sz, c[1] + ax[1] * hx * sx + ay[1] * hy * sy + az[1] * hz * sz, c[2] + ax[2] * hx * sx + ay[2] * hy * sy + az[2] * hz * sz];
  const v = [pt(-1, -1, -1), pt(1, -1, -1), pt(1, 1, -1), pt(-1, 1, -1), pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1)];
  [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]].forEach(q => mq(m, v[q[0]], v[q[1]], v[q[2]], v[q[3]], ci, kd));
}
function gateGeo(m, d, f) {
  const kind = d.gate, col = kind === 'cp' ? 15 : 12;
  const at = (u, v, w) => add3(f.p, add3(mul3(f.r, u), add3(mul3(f.u, v), mul3(f.f, w))));
  for (const sx of [-1, 1]) {
    obox(m, at(sx * 6.7, 0.5, 0), f.r, f.u, f.f, 0.55, 0.5, 0.65, 11, 255);
    obox(m, at(sx * 6.7, 4.3, 0), f.r, f.u, f.f, 0.22, 3.4, 0.38, col, 255);
    obox(m, at(sx * 6.7, 7.85, 0), f.r, f.u, f.f, 0.34, 0.2, 0.5, kind === 'cp' ? 14 : 13, 255);
  }
  if (kind === 'cp') {
    obox(m, at(0, 7.3, 0), f.r, f.u, f.f, 6.5, 0.09, 0.09, 15, 255);
    obox(m, at(0, 6.75, 0), f.r, f.u, f.f, 6.5, 0.05, 0.05, 15, 255);
    mq(m, at(-5, 0.03, -0.2), at(5, 0.03, -0.2), at(5, 0.03, 0.2), at(-5, 0.03, 0.2), 14, 255);
    return;
  }
  obox(m, at(0, 8.35, 0), f.r, f.u, f.f, 7.1, 0.62, 0.3, 11, 255);
  for (const w of [-0.32, 0.32]) {
    if (kind === 'start') {
      mq(m, at(-6.7, 8.02, w), at(6.7, 8.02, w), at(6.7, 8.36, w), at(-6.7, 8.36, w), 13, 255);
      mq(m, at(-6.7, 8.5, w), at(6.7, 8.5, w), at(6.7, 8.64, w), at(-6.7, 8.64, w), 12, 255);
    } else for (let i = 0; i < 14; i++) {
      const u0 = -6.85 + i * 0.95;
      mq(m, at(u0, 7.85, w), at(u0 + 0.42, 7.85, w), at(u0 + 0.82, 8.85, w), at(u0 + 0.4, 8.85, w), 12, 255);
    }
  }
  if (kind === 'start') {
    mq(m, at(-5, 0.03, -0.3), at(5, 0.03, -0.3), at(5, 0.03, 0.3), at(-5, 0.03, 0.3), 12, 255);
    for (const w of [-0.8, 0.6]) mq(m, at(-5, 0.03, w), at(5, 0.03, w), at(5, 0.03, w + 0.2), at(-5, 0.03, w + 0.2), 13, 255);
  } else {
    mq(m, at(-5, 0.03, -0.9), at(5, 0.03, -0.9), at(5, 0.03, 0.9), at(-5, 0.03, 0.9), 11, 255);
    for (let i = 0; i < 10; i++) { const u0 = -5 + i; mq(m, at(u0, 0.06, -0.9), at(u0 + 0.5, 0.06, -0.9), at(u0 + 0.95, 0.06, 0.9), at(u0 + 0.45, 0.06, 0.9), 12, 255); }
  }
}
function chevGeo(m, d, N) {
  for (const s of [0.18, 0.39, 0.6, 0.81]) {
    const f = frameAt(d, s), k = d.wf ? d.wf(s) : 1, at = (u, w) => add3(f.p, add3(mul3(f.r, u * k), add3(mul3(f.u, 0.05), mul3(f.f, w))));
    mq(m, at(-3.2, -1.2), at(0, 1.4), at(0, 0.2), at(-3.2, -2.4), 6, 3);
    mq(m, at(0, 1.4), at(3.2, -1.2), at(3.2, -2.4), at(0, 0.2), 6, 3);
  }
}
const LOCAL = {};
function buildLocal(d) {
  const m = { p: [], ci: [], kd: [], gates: [] };
  if (d.custom) {
    const h = HALF, y = HU, T = [-h, y, -h], A = [h, y, -h], B = [h, y, h], C = [-h, y, h];
    mq(m, T, A, B, C, 9, 1);
    mq(m, [-h, 0, h], [h, 0, h], [h, y, h], [-h, y, h], 10, 2);
    mq(m, [h, 0, -h], [-h, 0, -h], [-h, y, -h], [h, y, -h], 10, 2);
    mq(m, [-h, 0, -h], [-h, 0, h], [-h, y, h], [-h, y, -h], 10, 2);
    mq(m, [h, 0, h], [h, 0, -h], [h, y, -h], [h, y, h], 10, 2);
    return fin(m);
  }
  const P = PROFS[d.prof], N = d.N || Math.max(1, Math.ceil(lenOf(d) / (d.ds || 2.5)));
  const fr = [], rings = [];
  for (let i = 0; i <= N; i++) {
    const f = frameAt(d, i / N); fr.push(f);
    const wf = d.wf ? d.wf(i / N) : 1;
    rings.push(P.pts.map(q => add3(f.p, add3(mul3(f.r, q[0] * wf), mul3(f.u, q[1])))));
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < P.seg.length; j++) {
    const sg = P.seg[j], ci = sg.c === 'k' ? (i & 1 ? 1 : 2) : sg.c;
    mq(m, rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j], ci, sg.kd);
  }
  const a = P.bot[0], b = P.bot[1];
  for (let i = 0; i < N; i++) {
    const du = mul3(fr[i].u, -THK), dn = mul3(fr[i + 1].u, -THK);
    if (a >= 0) mq(m, rings[i][a], rings[i + 1][a], add3(rings[i + 1][a], dn), add3(rings[i][a], du), 4, 255);
    if (b >= 0) mq(m, rings[i][b], rings[i + 1][b], add3(rings[i + 1][b], dn), add3(rings[i][b], du), 4, 255);
    if (a >= 0 && b >= 0) mq(m, add3(rings[i][a], du), add3(rings[i][b], du), add3(rings[i + 1][b], dn), add3(rings[i + 1][a], dn), 4, 255);
  }
  if (d.gate) { const f = frameAt(d, 0.5); gateGeo(m, d, f); m.gates.push({ kind: d.gate, f }); }
  if (d.chev) chevGeo(m, d, N);
  return fin(m);
}
function fin(m) { return { p: Float32Array.from(m.p), ci: Uint8Array.from(m.ci), kd: Uint8Array.from(m.kd), gates: m.gates }; }
const localOf = d => LOCAL[d.idx] || (LOCAL[d.idx] = buildLocal(d));
const cellOf = (x, y, z) => [Math.floor((x + HALF) / CELL + 1e-6), Math.floor(y / HU + 1e-6), Math.floor((z + HALF) / CELL + 1e-6)];
function cellsLocal(d) {
  if (d.cells) return d.cells;
  const m = localOf(d), set = new Map();
  for (let i = 0; i < m.kd.length; i++) {
    if (m.kd[i] === 255) continue;
    const o = i * 9, c = [0, 0, 0];
    for (let k = 0; k < 3; k++) c[k] = (m.p[o + k] + m.p[o + 3 + k] + m.p[o + 6 + k]) / 3;
    for (let v = 0; v < 3; v++) {
      const q = [0, 0, 0];
      for (let k = 0; k < 3; k++) q[k] = m.p[o + v * 3 + k] * 0.9 + c[k] * 0.1;
      const cl = cellOf(q[0], q[1], q[2]);
      set.set(cl.join(','), cl);
    }
  }
  d.cells = [...set.values()];
  return d.cells;
}
function cellsOfPiece(pc) {
  const d = PIECES[pc[0]], out = [];
  for (const c of cellsLocal(d)) { const r = rotXZ(c[0], c[2], pc[4]); out.push([pc[1] + r[0], pc[3] + c[1], pc[2] + r[1]]); }
  return out;
}
const ckey = c => c[0] + ',' + c[1] + ',' + c[2];
function exitOf(pc) {
  const d = PIECES[pc[0]], r = rotXZ(d.exit[0], d.exit[1], pc[4]);
  return { cx: pc[1] + r[0], cz: pc[2] + r[1], lv: pc[3] + d.exit[2], dir: (pc[4] + d.exit[3] + 4) & 3 };
}
function walk(str) {
  let cx = 0, cz = 0, lv = 0, dir = 0;
  const out = [];
  for (let tok of str.trim().split(/\s+/)) {
    if (!tok) continue;
    let n = 1; const mm = /^(.+)\*(\d+)$/.exec(tok);
    if (mm) { tok = mm[1]; n = +mm[2]; }
    for (let k = 0; k < n; k++) {
      let g;
      if ((g = /^@(-?\d+),(-?\d+),(\d+),([0-3])$/.exec(tok))) { cx = +g[1]; cz = +g[2]; lv = +g[3]; dir = +g[4]; }
      else if ((g = /^G(\d+)$/i.exec(tok))) { const r = rotXZ(0, -g[1], dir); cx += r[0]; cz += r[1]; }
      else if ((g = /^H([+-]\d+)$/i.exec(tok))) lv += +g[1];
      else if ((g = /^M([LR])(\d+)$/i.exec(tok))) { const r = rotXZ((g[1].toUpperCase() === 'R' ? 1 : -1) * g[2], 0, dir); cx += r[0]; cz += r[1]; }
      else if (/^T[LR]$/i.test(tok)) dir = (dir + (tok[1].toUpperCase() === 'R' ? 1 : 3)) & 3;
      else {
        const d = DEF[tok.toLowerCase()];
        if (!d) throw new Error('bad token ' + tok);
        const pc = [d.idx, cx, cz, lv, dir]; out.push(pc);
        const e = exitOf(pc); cx = e.cx; cz = e.cz; lv = e.lv; dir = e.dir;
      }
    }
  }
  return out;
}
const CODE_VER = 2;
const fnv32 = (b, n) => { let h = 0x811c9dc5; for (let i = 0; i < n; i++) h = Math.imul(h ^ b[i], 0x01000193); return h >>> 0; };
function encodeTrack(t) {
  const nm = new TextEncoder().encode(String(t.name || '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 40)), n = t.pieces.length;
  const b = new Uint8Array(5 + nm.length + n * 4 + 4);
  let o = 0;
  b[o++] = CODE_VER; b[o++] = t.season & 3; b[o++] = nm.length; b.set(nm, o); o += nm.length;
  b[o++] = n & 255; b[o++] = (n >> 8) & 255;
  for (const p of t.pieces) { b[o++] = p[0]; b[o++] = (p[1] + 128) & 255; b[o++] = (p[2] + 128) & 255; b[o++] = (p[3] & 63) | ((p[4] & 3) << 6); }
  const h = fnv32(b, o);
  b[o++] = h & 255; b[o++] = (h >>> 8) & 255; b[o++] = (h >>> 16) & 255; b[o++] = h >>> 24;
  return 'LL' + b64e(b.subarray(0, o));
}
function decodeTrack(code) {
  try {
    code = String(code).trim();
    if (code.length < 12 || code.length > 4000 || code.slice(0, 2) !== 'LL' || !/^[A-Za-z0-9_-]+$/.test(code.slice(2))) return null;
    const b = b64d(code.slice(2)), L = b.length;
    if (L < 13 || b[0] !== CODE_VER || b64e(b) !== code.slice(2)) return null;
    if (fnv32(b, L - 4) !== ((b[L - 4] | (b[L - 3] << 8) | (b[L - 2] << 16) | (b[L - 1] << 24)) >>> 0)) return null;
    let o = 1; const season = b[o++], nl = b[o++];
    if (season > 2 || o + nl + 2 > L) return null;
    const name = new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(o, o + nl)); o += nl;
    if (name.length > 40 || /[\u0000-\u001f\u007f]/.test(name)) return null;
    const n = b[o] | (b[o + 1] << 8); o += 2;
    if (n < 1 || n > 600 || o + n * 4 + 4 !== L) return null;
    const pieces = [];
    for (let i = 0; i < n; i++) {
      const t = b[o++], x = b[o++] - 128, z = b[o++] - 128, w = b[o++];
      if (t >= PIECES.length || (w & 63) > 40 || x < -120 || x > 120 || z < -120 || z > 120) return null;
      pieces.push([t, x, z, w & 63, w >> 6]);
    }
    return { name, season, pieces };
  } catch (e) { return null; }
}
const worldPt = (pl, v) => { const r = rotXZ(v[0], v[2], pl.r); return [r[0] + pl.ox, v[1] + pl.oy, r[1] + pl.oz]; };
const worldVec = (pl, v) => { const r = rotXZ(v[0], v[2], pl.r); return [r[0], v[1], r[1]]; };
function Hash(P, K, cs) {
  const n = K.length, h = { P, K, cs, n, map: new Map(), nrm: new Float32Array(n * 3), stamp: new Int32Array(n), q: 0 };
  const key = (x, y, z) => ((x + 2048) * 4096 + (y + 2048)) * 4096 + (z + 2048);
  h.key = key;
  for (let i = 0; i < n; i++) {
    const o = i * 9, ax = P[o], ay = P[o + 1], az = P[o + 2], bx = P[o + 3], by = P[o + 4], bz = P[o + 5], cx = P[o + 6], cy = P[o + 7], cz = P[o + 8];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az, e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    h.nrm[i * 3] = nx / l; h.nrm[i * 3 + 1] = ny / l; h.nrm[i * 3 + 2] = nz / l;
    const x0 = Math.floor(Math.min(ax, bx, cx) / cs), x1 = Math.floor(Math.max(ax, bx, cx) / cs);
    const y0 = Math.floor(Math.min(ay, by, cy) / cs), y1 = Math.floor(Math.max(ay, by, cy) / cs);
    const z0 = Math.floor(Math.min(az, bz, cz) / cs), z1 = Math.floor(Math.max(az, bz, cz) / cs);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const k = key(x, y, z); let a = h.map.get(k);
      if (!a) { a = []; h.map.set(k, a); }
      a.push(i);
    }
  }
  return h;
}
const HIT = { t: 0, nx: 0, ny: 1, nz: 0, kd: 0, tri: -1 };
function castRay(h, ox, oy, oz, dx, dy, dz) {
  let best = 2, bk = 0, bn = -1, nx = 0, ny = 1, nz = 0;
  if (h) {
    const P = h.P, cs = h.cs, ex = ox + dx, ey = oy + dy, ez = oz + dz;
    const x0 = Math.floor((Math.min(ox, ex) - 0.02) / cs), x1 = Math.floor((Math.max(ox, ex) + 0.02) / cs);
    const y0 = Math.floor((Math.min(oy, ey) - 0.02) / cs), y1 = Math.floor((Math.max(oy, ey) + 0.02) / cs);
    const z0 = Math.floor((Math.min(oz, ez) - 0.02) / cs), z1 = Math.floor((Math.max(oz, ez) + 0.02) / cs);
    const q = ++h.q;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const a = h.map.get(h.key(x, y, z));
      if (!a) continue;
      for (let ii = 0; ii < a.length; ii++) {
        const i = a[ii];
        if (h.stamp[i] === q) continue;
        h.stamp[i] = q;
        const o = i * 9, ax = P[o], ay = P[o + 1], az = P[o + 2];
        const e1x = P[o + 3] - ax, e1y = P[o + 4] - ay, e1z = P[o + 5] - az, e2x = P[o + 6] - ax, e2y = P[o + 7] - ay, e2z = P[o + 8] - az;
        const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz;
        if (det > -1e-9 && det < 1e-9) continue;
        const f = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az;
        const u = f * (sx * hx + sy * hy + sz * hz);
        if (u < -1e-6 || u > 1 + 1e-6) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = f * (dx * qx + dy * qy + dz * qz);
        if (v < -1e-6 || u + v > 1 + 1e-6) continue;
        const t = f * (e2x * qx + e2y * qy + e2z * qz);
        if (t < 0 || t > 1 || t >= best) continue;
        best = t; bn = i;
      }
    }
    if (bn >= 0) {
      bk = h.K[bn]; nx = h.nrm[bn * 3]; ny = h.nrm[bn * 3 + 1]; nz = h.nrm[bn * 3 + 2];
      if (nx * dx + ny * dy + nz * dz > 0) { nx = -nx; ny = -ny; nz = -nz; }
    }
  }
  if (dy < -1e-9) {
    const tg = (GY - oy) / dy;
    if (tg >= 0 && tg <= 1 && tg < best) { best = tg; bk = 0; bn = -2; nx = 0; ny = 1; nz = 0; }
  } else if (dy > 1e-9) {
    const tg = (GY - oy) / dy;
    if (tg >= 0 && tg <= 1 && tg < best) { best = tg; bk = 0; bn = -2; nx = 0; ny = -1; nz = 0; }
  }
  if (bn === -1) return null;
  HIT.t = best; HIT.nx = nx; HIT.ny = ny; HIT.nz = nz; HIT.kd = bk; HIT.tri = bn;
  return HIT;
}
function compileTrack(tr, opt) {
  opt = opt || {};
  const S = SEASONS[tr.season || 0];
  const P = [], CI = [], KD = [], placed = [], gates = [], occ = new Map();
  let overlap = 0, minY = 1e9, maxY = -1e9, minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < tr.pieces.length; i++) {
    const pc = tr.pieces[i], d = PIECES[pc[0]];
    if (!d) continue;
    const m = localOf(d), r = pc[4] & 3;
    const pl = { i, d, pc, r, ox: pc[1] * CELL, oy: pc[3] * HU, oz: pc[2] * CELL, t0: KD.length };
    for (let j = 0; j < m.p.length; j += 3) {
      const q = rotXZ(m.p[j], m.p[j + 2], r), x = q[0] + pl.ox, y = m.p[j + 1] + pl.oy, z = q[1] + pl.oz;
      P.push(x, y, z);
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    for (let j = 0; j < m.ci.length; j++) { CI.push(m.ci[j]); KD.push(m.kd[j]); }
    for (const g of m.gates) {
      gates.push({ kind: g.kind, piece: i, p: worldPt(pl, g.f.p), n: worldVec(pl, g.f.f), r: worldVec(pl, g.f.r), u: worldVec(pl, g.f.u), hw: 7.5 });
    }
    if (d.fn && !opt.nopillars && d.cat !== 'Loops' && d.cat !== 'Walls') {
      const ss = lenOf(d) > 30 ? [0.25, 0.75] : [0.5];
      for (const s of ss) {
        const f = frameAt(d, s), wp = worldPt(pl, f.p), top = wp[1] - THK - 0.05, h = top - GY;
        if (h > 1.2 && d.cat !== 'Banked') {
          const hw = d.prof === 'wide' ? 1.6 : 0.8, E = [1, 0, 0], U = [0, 1, 0], F = [0, 0, 1];
          const m2 = { p: [], ci: [], kd: [] };
          obox(m2, [wp[0], GY + h / 2, wp[2]], E, U, F, hw, h / 2, hw, 16, 255);
          for (let j = 0; j < m2.p.length; j++) P.push(m2.p[j]);
          for (let j = 0; j < m2.ci.length; j++) { CI.push(m2.ci[j]); KD.push(m2.kd[j]); }
        }
      }
    }
    pl.t1 = KD.length;
    for (const c of cellsOfPiece(pc)) { const k = ckey(c); if (occ.has(k) && occ.get(k) !== i) overlap++; occ.set(k, i); }
    placed.push(pl);
  }
  const starts = gates.filter(g => g.kind === 'start'), fins = gates.filter(g => g.kind === 'fin'), cps = gates.filter(g => g.kind === 'cp');
  const T = { tr, S, placed, gates, starts, fins, cps, overlap, occ, minY, bounds: [minX, maxX, minZ, maxZ], ntri: KD.length, P: Float32Array.from(P), CI: Uint8Array.from(CI), KD: Uint8Array.from(KD) };
  T.ok = starts.length >= 1 && fins.length >= 1 && !overlap;
  T.err = !starts.length ? 'Needs a start gate.' : !fins.length ? 'Needs a finish gate.' : overlap ? 'Pieces overlap.' : '';
  if (starts.length) {
    const g = starts[0];
    T.start = { p: add3(g.p, mul3(g.u, 1.1)), q: qBasis(g.r, g.u, mul3(g.n, -1)), n: g.n };
  }
  if (opt.physics !== false) {
    let cnt = 0; for (let i = 0; i < KD.length; i++) if (KD[i] !== 255) cnt++;
    const Pc = new Float32Array(cnt * 9), Kc = new Uint8Array(cnt);
    let k = 0;
    for (let i = 0; i < KD.length; i++) if (KD[i] !== 255) { for (let j = 0; j < 9; j++) Pc[k * 9 + j] = T.P[i * 9 + j]; Kc[k++] = KD[i]; }
    T.hash = Hash(Pc, Kc, 12);
    T.mu = [S.gmu, 1, 0.9, 1];
  }
  if (opt.route !== false && T.ok) { T.route = buildRoute(T); orderGates(T); }
  return T;
}
function pieceEnds(pl) {
  const d = pl.d, a = frameAt(d, 0), b = frameAt(d, 1);
  return { a: worldPt(pl, a.p), af: worldVec(pl, a.f), b: worldPt(pl, b.p), bf: worldVec(pl, b.f) };
}
function buildRoute(T) {
  const items = T.placed.filter(pl => pl.d.fn && !pl.d.custom && pl.d.cat !== 'Blocks');
  const ends = new Map(); items.forEach(pl => ends.set(pl, pieceEnds(pl)));
  const startPl = T.placed[T.starts[0].piece];
  if (!ends.has(startPl)) return null;
  const used = new Set([startPl]), chain = [startPl];
  let cur = startPl;
  for (let guard = 0; guard < 600; guard++) {
    const e = ends.get(cur);
    let best = null, bd = 1e9, gap = false;
    for (const pl of items) {
      if (used.has(pl)) continue;
      const q = ends.get(pl), dv = sub3(q.a, e.b), dist = len3(dv);
      if (dist < 4 && dot3(q.af, e.bf) > 0.9 && dist < bd) { bd = dist; best = pl; gap = false; }
    }
    if (!best) {
      for (const pl of items) {
        if (used.has(pl)) continue;
        const q = ends.get(pl), dv = sub3(q.a, e.b), dist = len3(dv);
        const hv = [e.bf[0], 0, e.bf[2]], hn = nrm3(hv), fwd = dot3(dv, hn);
        const lat = Math.abs(dv[0] * hn[2] - dv[2] * hn[0]);
        if (fwd > 3 && fwd < 220 && lat < 22 && dot3(q.af, e.bf) > 0.6 && dist < bd) { bd = dist; best = pl; gap = true; }
      }
    }
    if (!best) break;
    chain.push(best); used.add(best); best.gapBefore = gap; cur = best;
    if (best.d.gate === 'fin') break;
  }
  const pts = [];
  for (let ci = 0; ci < chain.length; ci++) {
    const pl = chain[ci], d = pl.d, n = Math.max(2, Math.ceil(lenOf(d) / 3));
    if (pl.gapBefore && pts.length) {
      const last = pts[pts.length - 1], fr = frameAt(d, 0), p1 = worldPt(pl, fr.p), steps = Math.max(2, Math.ceil(len3(sub3(p1, last.p)) / 6));
      for (let k = 1; k < steps; k++) { const t = k / steps; pts.push({ p: [lerp(last.p[0], p1[0], t), lerp(last.p[1], p1[1], t) + sinS(t * PI) * 8, lerp(last.p[2], p1[2], t)], f: last.f, r: last.r, u: [0, 1, 0], air: 1, pc: ci, loop: 0 }); }
    }
    for (let k = 0; k <= n; k++) {
      if (k === 0 && pts.length && !pl.gapBefore) continue;
      const fr = frameAt(d, k / n);
      pts.push({ p: worldPt(pl, fr.p), f: worldVec(pl, fr.f), r: worldVec(pl, fr.r), u: worldVec(pl, fr.u), air: 0, pc: ci, loop: d.cat === 'Loops' ? 1 : 0, kick: d.cat === 'Jumps' ? 1 : 0, wall: d.cat === 'Walls' ? 1 : 0 });
    }
  }
  let acc = 0;
  for (let i = 0; i < pts.length; i++) { if (i) acc += len3(sub3(pts[i].p, pts[i - 1].p)); pts[i].s = acc; }
  return { pts, chain, total: acc, ok: chain.some(pl => pl.d.gate === 'fin') };
}
function orderGates(T) {
  const R = T.route;
  if (!R) return;
  const info = [];
  T.gates.forEach(g => {
    const ci = R.chain.indexOf(T.placed[g.piece]);
    g.order = ci;
    if (ci >= 0) { const q = R.pts.findIndex(p => p.pc === ci && !p.air); g.s = q >= 0 ? R.pts[q].s : 0; }
    else g.s = -1;
  });
  T.cps.sort((a, b) => (a.order < 0 ? 1e9 : a.order) - (b.order < 0 ? 1e9 : b.order));
  T.cps.forEach((g, i) => { g.idx = i; });
}
const CARP = {
  m: 900, g: 14, Ip: 1500, Iy: 1700, Ir: 1000, k: 26000, kq: 52000, cd: 3300, Lr: 1.0, wr: 0.42,
  A0: 13, Vt: 64, aRev: 8, Vrev: 12, aBrake: 26, mu: 2.3, lat: 0.55, aBoost: 30, boostMax: 95
};
const WHL = [[-0.95, 0.05, -1.35, 1], [0.95, 0.05, -1.35, 1], [-0.95, 0.05, 1.3, 0], [0.95, 0.05, 1.3, 0]];
const BODYP = [[-0.85, -0.5, -1.9], [0.85, -0.5, -1.9], [-0.85, -0.5, 1.8], [0.85, -0.5, 1.8], [-0.8, 0.5, -0.9], [0.8, 0.5, -0.9], [-0.8, 0.5, 1.1], [0.8, 0.5, 1.1], [0, 0.85, 0.1], [0, -0.3, -2.2], [0, -0.3, 2.1]];
const MU0 = [0.55, 1, 0.9, 1];
const steerMax = v => { const x = v / 18; return 0.62 / (1 + x * Math.sqrt(x)); };
const atanP = z => { const s = z * z; return z * (0.99997726 + s * (-0.33262347 + s * (0.19354346 + s * (-0.11643287 + s * (0.05265332 + s * -0.0117212))))); };
const atan2D = (y, x) => {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (!ax && !ay) return 0;
  let a = ax >= ay ? atanP(ay / ax) : PI / 2 - atanP(ax / ay);
  if (x < 0) a = PI - a;
  return y < 0 ? -a : a;
};
const asinD = x => atan2D(x, Math.sqrt(Math.max(0, 1 - x * x)));
const sinS = x => { const s = x * x; return x * (1 - s / 6 * (1 - s / 20 * (1 - s / 42 * (1 - s / 72 * (1 - s / 110))))); };
const cosS = x => { const s = x * x; return 1 - s / 2 * (1 - s / 12 * (1 - s / 30 * (1 - s / 56 * (1 - s / 90)))); };
const qr = (q, x, y, z, o) => {
  const a = q[0], b = q[1], c = q[2], w = q[3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  o[0] = x + w * tx + (b * tz - c * ty); o[1] = y + w * ty + (c * tx - a * tz); o[2] = z + w * tz + (a * ty - b * tx);
  return o;
};
function Car(T) {
  const P = CARP, NB = BODYP.length, iv = 1 / P.m;
  const c = { T, p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], str: 0, steps: 0, events: [], air: 0, boost: 0, impact: 0, grounded: 0, kd: 1, wh: [], off: 0, stall: 0, lastN: [0, 1, 0], spd: 0 };
  for (let i = 0; i < 4; i++) c.wh.push({ g: 0, ext: P.Lr - 0.12, skid: 0, spin: 0, steer: 0, p: [0, 0, 0], n: [0, 1, 0], kd: 1, N: 0, smoke: 0 });
  const R = [0, 0, 0], U = [0, 0, 0], B = [0, 0, 0], F = [0, 0, 0], R2 = [0, 0, 0], U2 = [0, 0, 0], B2 = [0, 0, 0], ia = [0, 0, 0], p0 = [0, 0, 0], old = new Float64Array(NB * 3), v = c.v, w = c.w;
  const invI = (tx, ty, tz) => {
    const a = (tx * R[0] + ty * R[1] + tz * R[2]) / P.Ip, b = (tx * U[0] + ty * U[1] + tz * U[2]) / P.Iy, d = (tx * B[0] + ty * B[1] + tz * B[2]) / P.Ir;
    ia[0] = R[0] * a + U[0] * b + B[0] * d; ia[1] = R[1] * a + U[1] * b + B[1] * d; ia[2] = R[2] * a + U[2] * b + B[2] * d;
  };
  const imp = (rx, ry, rz, jx, jy, jz) => {
    v[0] += jx * iv; v[1] += jy * iv; v[2] += jz * iv;
    invI(ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx);
    w[0] += ia[0]; w[1] += ia[1]; w[2] += ia[2];
  };
  const meff = (rx, ry, rz, dx, dy, dz) => {
    invI(ry * dz - rz * dy, rz * dx - rx * dz, rx * dy - ry * dx);
    return 1 / (iv + (ia[1] * rz - ia[2] * ry) * dx + (ia[2] * rx - ia[0] * rz) * dy + (ia[0] * ry - ia[1] * rx) * dz);
  };
  c.reset = (p, q, vv) => {
    for (let k = 0; k < 3; k++) { c.p[k] = p[k]; c.v[k] = vv ? vv[k] : 0; c.w[k] = 0; }
    for (let k = 0; k < 4; k++) c.q[k] = q[k];
    c.str = 0; c.air = 0; c.boost = 0; c.events.length = 0; c.off = 0; c.impact = 0; c.stall = 0;
  };
  c.step = (inp, dt) => {
    const q = c.q;
    qr(q, 1, 0, 0, R); qr(q, 0, 1, 0, U); qr(q, 0, 0, 1, B); F[0] = -B[0]; F[1] = -B[1]; F[2] = -B[2];
    const hash = c.T ? c.T.hash : null, mu = c.T && c.T.mu ? c.T.mu : MU0;
    for (let i = 0; i < NB; i++) { const b = BODYP[i]; for (let k = 0; k < 3; k++) old[i * 3 + k] = c.p[k] + R[k] * b[0] + U[k] * b[1] + B[k] * b[2]; }
    p0[0] = c.p[0]; p0[1] = c.p[1]; p0[2] = c.p[2];
    const up = inp.up || 0, dn = inp.dn || 0, st = clamp(inp.st || 0, -1, 1), hb = inp.hb || 0;
    const spd = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]), vF = v[0] * F[0] + v[1] * F[1] + v[2] * F[2];
    const rate = (st !== 0 && (st > 0) === (c.str > 0 || c.str === 0)) ? 6 : 9;
    if (inp.analog) c.str = st; else c.str += clamp(st - c.str, -rate * dt, rate * dt);
    const delta = c.str * steerMax(spd), cdl = cosS(delta), sdl = sinS(delta);
    v[1] -= P.g * dt;
    let grounded = 0, boostHit = 0, nsx = 0, nsy = 0, nsz = 0, offroad = 0;
    for (let i = 0; i < 4; i++) {
      const L = WHL[i], wh = c.wh[i];
      const mx = p0[0] + R[0] * L[0] + U[0] * L[1] + B[0] * L[2], my = p0[1] + R[1] * L[0] + U[1] * L[1] + B[1] * L[2], mz = p0[2] + R[2] * L[0] + U[2] * L[1] + B[2] * L[2];
      const hit = castRay(hash, mx, my, mz, -U[0] * P.Lr, -U[1] * P.Lr, -U[2] * P.Lr);
      wh.steer = L[3] ? delta : 0;
      wh.skid = 0; wh.smoke = 0;
      if (!hit) { wh.g = 0; wh.ext = Math.min(P.Lr, wh.ext + 3 * dt); wh.spin += (vF / P.wr) * dt * 0.5; continue; }
      const dist = hit.t * P.Lr, nx = hit.nx, ny = hit.ny, nz = hit.nz, kd = hit.kd;
      const cpx = mx - U[0] * dist, cpy = my - U[1] * dist, cpz = mz - U[2] * dist, rx = cpx - c.p[0], ry = cpy - c.p[1], rz = cpz - c.p[2];
      wh.g = 1; wh.ext = dist; wh.p[0] = cpx; wh.p[1] = cpy; wh.p[2] = cpz; wh.n[0] = nx; wh.n[1] = ny; wh.n[2] = nz; wh.kd = kd;
      grounded++; nsx += nx; nsy += ny; nsz += nz;
      if (kd === 3) boostHit = 1;
      if (kd === 0) offroad++;
      const x = P.Lr - dist;
      let Fn = P.k * x + P.kq * x * x * x;
      const vn = (v[0] + w[1] * rz - w[2] * ry) * nx + (v[1] + w[2] * rx - w[0] * rz) * ny + (v[2] + w[0] * ry - w[1] * rx) * nz;
      Fn += -P.cd * vn * (vn < 0 ? 1 : 0.55);
      if (Fn < 0) Fn = 0;
      if (Fn > 160000) Fn = 160000;
      wh.N = Fn;
      imp(rx, ry, rz, nx * Fn * dt, ny * Fn * dt, nz * Fn * dt);
      const sdx = L[3] ? F[0] * cdl + R[0] * sdl : F[0], sdy = L[3] ? F[1] * cdl + R[1] * sdl : F[1], sdz = L[3] ? F[2] * cdl + R[2] * sdl : F[2];
      const sn = sdx * nx + sdy * ny + sdz * nz;
      let fx = sdx - nx * sn, fy = sdy - ny * sn, fz = sdz - nz * sn;
      const fl = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      let lx = fy * nz - fz * ny, ly = fz * nx - fx * nz, lz = fx * ny - fy * nx;
      const ll = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1; lx /= ll; ly /= ll; lz /= ll;
      const ru = rx * U[0] + ry * U[1] + rz * U[2], ax = rx - U[0] * ru, ay = ry - U[1] * ru, az = rz - U[2] * ru;
      const vcx = v[0] + w[1] * az - w[2] * ay, vcy = v[1] + w[2] * ax - w[0] * az, vcz = v[2] + w[0] * ay - w[1] * ax;
      const vl = vcx * fx + vcy * fy + vcz * fz, vs = vcx * lx + vcy * ly + vcz * lz;
      const surf = mu[kd] === undefined ? 1 : mu[kd];
      const ratio = Math.abs(vs) / (Math.abs(vl) + 4), sf = 1 - 0.22 * sstep(clamp((ratio - 0.12) / 0.45, 0, 1));
      const me = P.mu * surf * (1 + 0.55 * Math.min(1, (spd / 50) * (spd / 50))) * sf * (inp.grip || 1) * (!L[3] && hb ? 0.4 : 1);
      const Fmax = me * Math.max(Fn, 0.25 * P.m * P.g / 4);
      const Jxm = Fmax * dt;
      const mL = meff(ax, ay, az, fx, fy, fz);
      let Fx = 0;
      if (hb && !L[3] && vF > 1.5) Fx = -Math.sign(vl) * P.aBrake * 0.55 * P.m / 4;
      else if (dn > 0 && vF > 1.5) Fx = -Math.sign(vl) * dn * P.aBrake * P.m / 4;
      else if (dn > 0 && !up) Fx = vF > -P.Vrev ? -dn * P.aRev * P.m / 4 : 0;
      else if (up > 0) Fx = vF < 0 ? up * P.A0 * P.m / 4 * 1.4 : vF < P.Vt ? up * P.A0 * (1 - (vF / P.Vt) * (vF / P.Vt)) * P.m / 4 : 0;
      else Fx = -Math.sign(vl) * (0.8 + 0.0006 * vF * vF + (kd === 0 ? 3.5 : 0)) * P.m / 4;
      let Jx = clamp(Fx * dt, -Jxm, Jxm);
      if ((dn > 0 && vF > 1.5) || (!up && !dn) || (hb && !L[3])) { const lim = Math.abs(vl) * mL; if (Math.abs(Jx) > lim) Jx = Math.sign(Jx) * lim; }
      const Jm = Math.sqrt(Math.max(0, Jxm * Jxm - Jx * Jx));
      const Jd = -vs * meff(ax, ay, az, lx, ly, lz) * P.lat;
      const J = clamp(Jd, -Jm, Jm);
      imp(ax, ay, az, fx * Jx + lx * J, fy * Jx + ly * J, fz * Jx + lz * J);
      wh.spin += (vl / P.wr) * dt;
      const sl = Math.abs(Jd) > Jm * 0.92 ? Math.abs(vs) : 0;
      wh.skid = (sl > 1.6 ? clamp((sl - 0.8) / 6, 0, 1) : 0) || (dn > 0 && vF > 8 && Math.abs(Jx) >= Jxm * 0.95 ? 0.7 : 0);
      wh.smoke = wh.skid || (up > 0 && kd === 0 && spd > 6 ? 0.5 : 0);
      if (kd === 0) wh.smoke = Math.max(wh.smoke, spd > 8 ? 0.4 : 0);
    }
    c.grounded = grounded; c.off = grounded && offroad >= grounded ? c.off + dt : 0;
    if (grounded) { c.air = 0; const l = Math.sqrt(nsx * nsx + nsy * nsy + nsz * nsz) || 1; c.lastN[0] = nsx / l; c.lastN[1] = nsy / l; c.lastN[2] = nsz / l; } else c.air += dt;
    if (boostHit) c.boost = 0.3;
    if (c.boost > 0) {
      c.boost -= dt;
      if (grounded && vF < P.boostMax) { v[0] += F[0] * P.aBoost * dt; v[1] += F[1] * P.aBoost * dt; v[2] += F[2] * P.aBoost * dt; }
    }
    if (!grounded) {
      const pitch = (-up + dn) * 6, yaw = -st * 5.5;
      w[0] += (R[0] * pitch + U[0] * yaw) * dt; w[1] += (R[1] * pitch + U[1] * yaw) * dt; w[2] += (R[2] * pitch + U[2] * yaw) * dt;
      if (!up && !dn && spd > 8 && c.air > 0.12) {
        const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1, des = asinD(clamp(v[1] / l, -1, 1)), cur = asinD(clamp(F[1], -1, 1)), e = clamp((des - cur) * 4, -2, 2);
        w[0] += R[0] * e * dt; w[1] += R[1] * e * dt; w[2] += R[2] * e * dt;
      }
      const k = 1 / (1 + 0.7 * dt); w[0] *= k; w[1] *= k; w[2] *= k;
    } else {
      const wy = w[0] * U[0] + w[1] * U[1] + w[2] * U[2], k = Math.min(1, 1.6 * dt);
      w[0] -= U[0] * wy * k; w[1] -= U[1] * wy * k; w[2] -= U[2] * wy * k;
      const k2 = 1 / (1 + 0.9 * dt); w[0] *= k2; w[1] *= k2; w[2] *= k2;
    }
    c.p[0] += v[0] * dt; c.p[1] += v[1] * dt; c.p[2] += v[2] * dt;
    {
      const a0 = w[0] * dt * 0.5, a1 = w[1] * dt * 0.5, a2 = w[2] * dt * 0.5, b0 = q[0], b1 = q[1], b2 = q[2], b3 = q[3];
      const x0 = b0 + a0 * b3 + a1 * b2 - a2 * b1, x1 = b1 - a0 * b2 + a1 * b3 + a2 * b0, x2 = b2 + a0 * b1 - a1 * b0 + a2 * b3, x3 = b3 - a0 * b0 - a1 * b1 - a2 * b2;
      const l = Math.sqrt(x0 * x0 + x1 * x1 + x2 * x2 + x3 * x3) || 1;
      q[0] = x0 / l; q[1] = x1 / l; q[2] = x2 / l; q[3] = x3 / l;
    }
    qr(q, 1, 0, 0, R2); qr(q, 0, 1, 0, U2); qr(q, 0, 0, 1, B2);
    let imax = 0;
    for (let i = 0; i < NB; i++) {
      const b = BODYP[i], o = i * 3;
      const npx = c.p[0] + R2[0] * b[0] + U2[0] * b[1] + B2[0] * b[2], npy = c.p[1] + R2[1] * b[0] + U2[1] * b[1] + B2[1] * b[2], npz = c.p[2] + R2[2] * b[0] + U2[2] * b[1] + B2[2] * b[2];
      const dx = npx - old[o], dy = npy - old[o + 1], dz = npz - old[o + 2];
      if (npy < GY) {
        const rx = npx - c.p[0], ry = npy - c.p[1], rz = npz - c.p[2], vpy = v[1] + w[2] * rx - w[0] * rz;
        if (vpy < 0) imp(rx, ry, rz, 0, -vpy * meff(rx, ry, rz, 0, 1, 0), 0);
        c.p[1] += GY - npy;
        imax = Math.max(imax, -vpy);
        continue;
      }
      if (dx * dx + dy * dy + dz * dz < 1e-10) continue;
      const hit = castRay(hash, old[o], old[o + 1], old[o + 2], dx, dy, dz);
      if (!hit) continue;
      const nx = hit.nx, ny = hit.ny, nz = hit.nz, t = hit.t;
      const pen = Math.min(0.6, (old[o] + dx * t - npx) * nx + (old[o + 1] + dy * t - npy) * ny + (old[o + 2] + dz * t - npz) * nz);
      const rx = npx - c.p[0], ry = npy - c.p[1], rz = npz - c.p[2];
      const vpx = v[0] + w[1] * rz - w[2] * ry, vpy = v[1] + w[2] * rx - w[0] * rz, vpz = v[2] + w[0] * ry - w[1] * rx, vn = vpx * nx + vpy * ny + vpz * nz;
      if (vn < 0) {
        const j = -(1 + (vn < -4 ? 0.12 : 0)) * vn * meff(rx, ry, rz, nx, ny, nz);
        imp(rx, ry, rz, nx * j, ny * j, nz * j);
        const tx = vpx - nx * vn, ty = vpy - ny * vn, tz = vpz - nz * vn, tl = Math.sqrt(tx * tx + ty * ty + tz * tz);
        if (tl > 1e-3) { const ux = tx / tl, uy = ty / tl, uz = tz / tl, jt = Math.min(0.45 * j, tl * meff(rx, ry, rz, ux, uy, uz)); imp(rx, ry, rz, -ux * jt, -uy * jt, -uz * jt); }
        if (-vn > imax) imax = -vn;
      }
      if (pen > 0) { c.p[0] += nx * pen * 0.8; c.p[1] += ny * pen * 0.8; c.p[2] += nz * pen * 0.8; }
    }
    c.impact = imax;
    c.steps++;
    c.spd = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    const gs = c.T && c.T.gates;
    if (gs) for (let i = 0; i < gs.length; i++) {
      const g = gs[i], gp = g.p, gn = g.n;
      const d0 = (p0[0] - gp[0]) * gn[0] + (p0[1] - gp[1]) * gn[1] + (p0[2] - gp[2]) * gn[2], d1 = (c.p[0] - gp[0]) * gn[0] + (c.p[1] - gp[1]) * gn[1] + (c.p[2] - gp[2]) * gn[2];
      if (d0 < 0 && d1 >= 0) {
        const f = d0 / (d0 - d1), ex = p0[0] + (c.p[0] - p0[0]) * f - gp[0], ey = p0[1] + (c.p[1] - p0[1]) * f - gp[1], ez = p0[2] + (c.p[2] - p0[2]) * f - gp[2];
        const lr = ex * g.r[0] + ey * g.r[1] + ez * g.r[2], lu = ex * g.u[0] + ey * g.u[1] + ez * g.u[2];
        if (Math.abs(lr) <= g.hw && lu > -4 && lu < 14) c.events.push({ g, f });
      }
    }
  };
  return c;
}
function prepRoute(R, skill) {
  const pts = R.pts, n = pts.length, lim = new Float32Array(n), aLat = 23 * (skill || 1);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)], ds = Math.max(1, b.s - a.s);
    const k = Math.abs(dot3(sub3(b.f, a.f), pts[i].r)) / ds;
    let l = k > 1e-4 ? Math.sqrt(aLat / k) : 80;
    const kc = -(b.f[1] - a.f[1]) / ds;
    if (kc > 1e-4) l = Math.min(l, Math.sqrt(11 / kc));
    if (pts[i].air || pts[i].kick) l = 80;
    if (pts[i].loop) l = Math.max(l, 34);
    lim[i] = clamp(l, 13, 80);
  }
  for (let i = n - 2; i >= 0; i--) { const ds = pts[i + 1].s - pts[i].s; lim[i] = Math.min(lim[i], Math.sqrt(lim[i + 1] * lim[i + 1] + 2 * 17 * ds)); }
  R.lim = lim; R.skill = skill || 1;
}
function Bot(T, car, skill) {
  const R = T.route, b = { idx: 0, stuck: 0, noProg: 0, done: false, lastS: 0, resets: 0, dist: 0, progress: 0 }, sk = skill || 1, out = { up: 0, dn: 0, st: 0, analog: true }, Fv = [0, 0, 0], Rv = [0, 0, 0];
  R.limc = R.limc || {};
  if (!R.limc[sk]) { prepRoute(R, sk); R.limc[sk] = R.lim; }
  const lim = R.limc[sk], pts = R.pts, n = pts.length;
  b.input = dt => {
    const c = car, cp = c.p;
    let bi = b.idx, bd = 1e12;
    for (let i = Math.max(0, b.idx - 3); i < Math.min(n, b.idx + 30); i++) { const p = pts[i].p, dx = p[0] - cp[0], dy = p[1] - cp[1], dz = p[2] - cp[2], l = dx * dx + dy * dy + dz * dz; if (l < bd) { bd = l; bi = i; } }
    b.idx = bi;
    b.dist = Math.sqrt(bd);
    const spd = Math.sqrt(c.v[0] * c.v[0] + c.v[1] * c.v[1] + c.v[2] * c.v[2]);
    if (pts[bi].s > b.lastS + 0.5) { b.lastS = pts[bi].s; b.noProg = 0; } else b.noProg += dt;
    b.progress = pts[bi].s / R.total;
    if (b.noProg > 4 || b.dist > 60 || cp[1] < T.minY - 40) b.stuck = 1;
    const Ld = pts[bi].loop || pts[Math.min(n - 1, bi + 4)].loop ? 6 : 7 + 0.42 * spd;
    let ti = bi; while (ti < n - 1 && pts[ti].s - pts[bi].s < Ld) ti++;
    const tp = pts[ti].p, tx = tp[0] - cp[0], ty = tp[1] - cp[1], tz = tp[2] - cp[2];
    qr(c.q, 0, 0, -1, Fv); qr(c.q, 1, 0, 0, Rv);
    const lat = tx * Rv[0] + ty * Rv[1] + tz * Rv[2], fwd = tx * Fv[0] + ty * Fv[1] + tz * Fv[2], ang = atan2D(lat, Math.max(0.1, fwd));
    let st = 0, up = 1, dn = 0;
    if (c.grounded) {
      const dReq = 2.7 * 2 * sinS(ang) / Math.max(4, Math.sqrt(lat * lat + fwd * fwd));
      st = clamp(dReq / Math.max(0.02, steerMax(spd)) * 1.1, -1, 1);
      const lt = lim[Math.min(n - 1, bi + 3)];
      up = clamp((lt - spd) / 3, 0, 1); dn = spd > lt + 2 ? clamp((spd - lt) / 5, 0, 1) : 0;
      if (spd < 2 && lt > 5) { up = 1; dn = 0; }
    }
    else { up = 0; dn = 0; }
    out.up = up; out.dn = dn; out.st = st;
    return out;
  };
  return b;
}
const GH = 30, DT = 1 / 120;
const SMOKE = [0.88, 0.88, 0.92, 0.4], DIRT = [0.72, 0.6, 0.4, 0.45], SPARK = [1, 0.8, 0.3, 1], FLAME = [1, 0.62, 0.15, 0.95];
const qSlerpTo = (a, b, t, o) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
  if (d < 0) { d = -d; s = -1; }
  let k0, k1;
  if (d > 0.9995) { k0 = 1 - t; k1 = t; }
  else { const th = Math.acos(d), sn = Math.sin(th); k0 = Math.sin((1 - t) * th) / sn; k1 = Math.sin(t * th) / sn; }
  o[0] = a[0] * k0 + b[0] * k1 * s; o[1] = a[1] * k0 + b[1] * k1 * s; o[2] = a[2] * k0 + b[2] * k1 * s; o[3] = a[3] * k0 + b[3] * k1 * s;
  return o;
};
function packGhost(arr, ms) {
  const n = arr.length / 8;
  if (!n) return null;
  const out = new Int16Array(n * 8), o0 = [arr[0], arr[1], arr[2]];
  let qx = Math.round(o0[0] * 100), qy = Math.round(o0[1] * 100), qz = Math.round(o0[2] * 100);
  for (let i = 0; i < n; i++) {
    const nx = Math.round(arr[i * 8] * 100), ny = Math.round(arr[i * 8 + 1] * 100), nz = Math.round(arr[i * 8 + 2] * 100);
    out[i * 8] = clamp(nx - qx, -32000, 32000); out[i * 8 + 1] = clamp(ny - qy, -32000, 32000); out[i * 8 + 2] = clamp(nz - qz, -32000, 32000);
    qx += out[i * 8]; qy += out[i * 8 + 1]; qz += out[i * 8 + 2];
    for (let k = 0; k < 4; k++) out[i * 8 + 3 + k] = Math.round(clamp(arr[i * 8 + 3 + k], -1, 1) * 32767);
    out[i * 8 + 7] = Math.round(clamp(arr[i * 8 + 7], -1, 1) * 32767);
  }
  return { t: ms, n, o: [Math.round(o0[0] * 100), Math.round(o0[1] * 100), Math.round(o0[2] * 100)], d: b64e(new Uint8Array(out.buffer)) };
}
function unpackGhost(g) {
  if (!g || typeof g !== 'object' || typeof g.d !== 'string' || !Number.isInteger(g.n) || g.n < 2 || g.n > GH * 900 || !okT(g.t) || !Array.isArray(g.o) || g.o.length !== 3 || !g.o.every(Number.isFinite)) return null;
  try {
    const raw = b64d(g.d), n = g.n;
    if (raw.length !== n * 16) return null;
    const i16 = new Int16Array(raw.buffer, raw.byteOffset, n * 8), out = new Float32Array(n * 8);
    let x = g.o[0], y = g.o[1], z = g.o[2];
    for (let i = 0; i < n; i++) {
      x += i16[i * 8]; y += i16[i * 8 + 1]; z += i16[i * 8 + 2];
      out[i * 8] = x / 100; out[i * 8 + 1] = y / 100; out[i * 8 + 2] = z / 100;
      for (let k = 0; k < 4; k++) out[i * 8 + 3 + k] = i16[i * 8 + 3 + k] / 32767;
      out[i * 8 + 7] = i16[i * 8 + 7] / 32767;
    }
    return { t: g.t, n, a: out };
  } catch (e) { return null; }
}
const GQA = [0, 0, 0, 1], GQB = [0, 0, 0, 1];
function ghostAt(G, ms, out) {
  const f = Math.max(0, ms) / 1000 * GH, i = Math.min(G.n - 1, Math.floor(f)), j = Math.min(G.n - 1, i + 1), t = Math.min(1, f - i), a = G.a;
  const o = out || { p: [0, 0, 0], q: [0, 0, 0, 1], s: 0, done: false };
  for (let k = 0; k < 3; k++) o.p[k] = lerp(a[i * 8 + k], a[j * 8 + k], t);
  GQA[0] = a[i * 8 + 3]; GQA[1] = a[i * 8 + 4]; GQA[2] = a[i * 8 + 5]; GQA[3] = a[i * 8 + 6]; GQB[0] = a[j * 8 + 3]; GQB[1] = a[j * 8 + 4]; GQB[2] = a[j * 8 + 5]; GQB[3] = a[j * 8 + 6];
  qSlerpTo(GQA, GQB, t, o.q);
  o.s = lerp(a[i * 8 + 7], a[j * 8 + 7], t); o.done = f >= G.n - 1;
  return o;
}
const OFFICIAL = [{"id":"s1","name":"Sunny Start","season":0,"diff":1,"str":"sa st*3 cr3 st*2 cl3 st*3 ck st*2 cl2 st*2 cr2 st*3 bo st*2 cr3 st*2 cl1 cr1 st*3 fi","au":20825,"ask":2.35},
{"id":"s2","name":"Rolling Hills","season":0,"diff":1,"str":"sa st*2 su1 st sd1 st*2 sr st*2 sl st*2 ck su1 su1 st sd1 sd1 st*2 cr2 st*2 bo st*2 cl2 sul st sdl st*2 fi","au":28878,"ask":2.1},
{"id":"s5","name":"Split Decision","season":0,"diff":2,"str":"sa st*2 cr2 st*2 ck st pl pl @6,-5,0,1 pl pl @6,-3,0,1 pl pl @8,-5,0,1 ni nb nr nb no @8,-3,0,1 st*5 @13,-5,0,1 pl pl @13,-3,0,1 pl pl @13,-4,0,1 pl pl st cl2 st*2 ck st lpr st*2 cl3 st*3 fi","au":20889,"ask":1.25},
{"id":"s3","name":"Kicker Lane","season":0,"diff":2,"str":"sa st*3 rp G2 st*2 cr2 st*2 ck bl2 st br2 st*2 rp2 G3 st*2 cl3 st bo st*2 rp G2 st*3 fi","au":21300,"ask":2.4,"gk":1.159},
{"id":"s4","name":"Loop Valley","season":0,"diff":3,"str":"sa st*3 bo lpr st*2 cl3 st*2 ck wl*3 st*2 cr3 st*2 lpl st*2 wcr st*2 bo st*2 fi","au":22511,"ask":2.4},
{"id":"s6","name":"Needle Point","season":0,"diff":3,"str":"sa st*2 ni nr*3 no st cr2 st ck st*2 rp G2 st ni nr*2 no cl2 st*2 bo st*2 ck cr3 st ni nr no st*2 fi","au":19223,"ask":2.4},
{"id":"w1","name":"Night Shift","season":1,"diff":2,"str":"sa st*3 bo st*2 cr2 st cr2 st*3 ck cl1 cl1 st*3 bo st*3 cr3 st*2 cl3 st*2 ck bl2 st*2 br2 st*3 fi","au":27503,"ask":1.45},
{"id":"w2","name":"Skyline","season":1,"diff":2,"str":"sa st*2 sul st*2 sul st sdl st*2 cr2 su2 st sd2 st*2 ck cl2 su1 st*2 sd1 bo st*2 sdl st*3 fi","au":26639,"ask":2.35},
{"id":"w3","name":"Neon Spiral","season":1,"diff":3,"str":"sa st*3 br3 st bl3 st*2 ck lpr st*2 bo st cl3 st lpl st*2 ck br2 st*2 bl2 st*2 sl st sr st*2 ck cr2 bl3 st*2 bo st*3 fi","au":34619,"ask":2.25},
{"id":"w4","name":"Downtown Gauntlet","season":1,"diff":4,"str":"sa st*2 bo rp G2 st*3 cr2 sl st*2 sr ck st cl3 wl*2 st wcr st*2 ck bo lpl st*3 cr3 su1 su1 st*2 sd2 st*2 fi","au":30920,"ask":2.35},
{"id":"w5","name":"Afterglow","season":1,"diff":4,"str":"sa st*2 bo st wl*3 st cr2 st ck ni nr*2 no st rp2 G3 st*2 cl3 st wr*2 st ck bo lpl st*2 ni nr nr no st cr1 cl1 st*2 fi","au":25221,"ask":2.25},
{"id":"d1","name":"Dune Sprint","season":2,"diff":3,"str":"sa st*3 bo st*3 cl3 st*3 bo st*2 ck cr3 st*3 bo st*2 sl st sr st*3 ck cl2 st*2 bo st*3 cr3 sl st*2 sr st ck cl3 st*3 bo st*4 fi","au":30035,"ask":2.4},
{"id":"d2","name":"Canyon Run","season":2,"diff":3,"str":"sa st*3 bo rp2 G3 st*2 cr3 wr*3 ck st*2 wcl st*2 rp G2 st*3 ck cr2 bl3 st*2 wl*3 bo st*3 fi","au":22185,"ask":2},
{"id":"d5","name":"Twin Canyons","season":2,"diff":4,"str":"sa st*3 bo st*2 ck st pl pl @-1,-9,0,0 pl pl @1,-9,0,0 pl pl @-1,-11,0,0 st rp G2 st st @1,-11,0,0 st*6 @-1,-17,0,0 pl pl @1,-17,0,0 pl pl @0,-17,0,0 pl pl st cr3 st*2 ck wl*3 st cl2 st lpl st*2 ni nr nr no st cr2 st*2 fi","au":22706,"ask":2.526},
{"id":"d3","name":"Mirage Loops","season":2,"diff":4,"str":"sa st*3 bo lpl st*2 cr3 st*2 ck lpr st*2 lpl st*2 bo rp2 G3 st*2 ck cl3 st*2 lpr st*3 fi","au":29953,"ask":2.17},
{"id":"d4","name":"Sandstorm Grand Prix","season":2,"diff":5,"str":"sa st*3 bo st*2 cr3 st*2 bl3 st*2 ck lpr st*2 wcl st bo rp G2 st*4 cl2 sl st*2 sr ck su2 st sd2 st*3 cr1 cr1 st*2 lpl st cl3 wr*2 st*2 ck bo rp2 G3 st*3 fi","au":40649,"ask":2.186},
{"id":"d6","name":"Mesa Gauntlet","season":2,"diff":5,"str":"sa st*3 bo lpr st ni nr*2 no st cl3 wr*2 st ck rp2 G3 st*2 cr2 sl st sr st ck st*2 bo st bo lpl st*2 ni nb nr no st cr3 st*2 ck su2 st sd2 st*2 cl2 st*3 fi","au":42474,"ask":1.3}];
const medTimes = (au, gk) => [1.45, 1.2, gk || 1.06, 1].map(k => k === 1 ? au : Math.ceil(au * k / 100) * 100);
{ const nn = [0, 0, 0]; OFFICIAL.forEach((t, i) => { t.idx = i; t.n = ++nn[t.season]; t.med = medTimes(t.au, t.gk); t.tr = { name: t.name, season: t.season, pieces: walk(t.str) }; }); }
function makeView(THREE, renderer, canvas, w, h, narrow) {
  const bin = [], own = x => (bin.push(x), x);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(70, w / h, 0.25, 3200);
  scene.add(cam);
  const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.62);
  const sun = new THREE.DirectionalLight(0xffffff, 0.78);
  const SH = 70, SM = COARSE ? 1024 : 2048;
  sun.castShadow = true;
  sun.shadow.mapSize.set(SM, SM);
  Object.assign(sun.shadow.camera, { left: -SH, right: SH, top: SH, bottom: -SH, near: 10, far: 400 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12;
  scene.add(hemi, sun, sun.target);
  const SUNDIR = new THREE.Vector3(-0.42, 0.78, 0.34).normalize();
  const lamb = (o) => own(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, o || {})));
  const MAT = { track: lamb(), scen: lamb(), car: lamb({ side: THREE.FrontSide }), ghost: lamb({ side: THREE.FrontSide, transparent: true, opacity: 0.5, depthWrite: false }), prev: lamb({ transparent: true, opacity: 0.62, depthWrite: false }) };
  const bagGeo = (P, C) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  };
  function Bag() {
    const P = [], C = [], m4 = new THREE.Matrix4(), v = new THREE.Vector3();
    return {
      add(geo, mat, col) {
        const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mat); P.push(v.x, v.y, v.z); C.push(col[0], col[1], col[2]); }
      },
      box(c, s, col, ry) { m4.compose(new THREE.Vector3(c[0], c[1], c[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(s[0], s[1], s[2])); this.add(UG.box, m4.clone(), col); },
      cone(c, r, hh, col, seg, ry) { m4.compose(new THREE.Vector3(c[0], c[1], c[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(r, hh, r)); this.add(seg > 5 ? UG.cone7 : UG.cone5, m4.clone(), col); },
      cyl(c, r, hh, col, ry) { m4.compose(new THREE.Vector3(c[0], c[1], c[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(r, hh, r)); this.add(UG.cyl6, m4.clone(), col); },
      ico(c, s, col, ry) { m4.compose(new THREE.Vector3(c[0], c[1], c[2]), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry || 0), new THREE.Vector3(s[0], s[1], s[2])); this.add(UG.ico, m4.clone(), col); },
      prism(pts, x0, x1, col) {
        const n = pts.length, mx = (x0 + x1) / 2; let mz = 0, my = 0;
        for (const q of pts) { mz += q[0] / n; my += q[1] / n; }
        const tri = (a, b, c) => {
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
          const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
          const ox = (a[0] + b[0] + c[0]) / 3 - mx, oy = (a[1] + b[1] + c[1]) / 3 - my, oz = (a[2] + b[2] + c[2]) / 3 - mz;
          const q = nx * ox + ny * oy + nz * oz < 0 ? [a, c, b] : [a, b, c];
          for (const v of q) { P.push(v[0], v[1], v[2]); C.push(col[0], col[1], col[2]); }
        };
        const V = (x, k) => [x, pts[k][1], pts[k][0]];
        for (let i = 1; i < n - 1; i++) { tri(V(x1, 0), V(x1, i), V(x1, i + 1)); tri(V(x0, 0), V(x0, i), V(x0, i + 1)); }
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(V(x0, i), V(x1, i), V(x1, j)); tri(V(x0, i), V(x1, j), V(x0, j)); }
      },
      geo() { return bagGeo(Float32Array.from(P), Float32Array.from(C)); }
    };
  }
  const UG = { box: own(new THREE.BoxGeometry(1, 1, 1)), cone5: own(new THREE.ConeGeometry(1, 1, 5)), cone7: own(new THREE.ConeGeometry(1, 1, 7)), cyl6: own(new THREE.CylinderGeometry(1, 1, 1, 6)), ico: own(new THREE.IcosahedronGeometry(1, 0)) };
  const skyG = own(new THREE.SphereGeometry(2400, 16, 10)), skyM = own(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(skyG.attributes.position.count * 3), 3));
  const sky = new THREE.Mesh(skyG, skyM); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
  function setSky(S) {
    const p = skyG.attributes.position, c = skyG.attributes.color, top = hex2lin(S.sky[0]), mid = hex2lin(S.sky[1]), hor = hex2lin(S.sky[2]);
    for (let i = 0; i < p.count; i++) {
      const t = clamp(p.getY(i) / 2400, 0, 1), k = t < 0.25 ? t / 0.25 : (t - 0.25) / 0.75, A = t < 0.25 ? hor : mid, B = t < 0.25 ? mid : top;
      c.setXYZ(i, lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k));
    }
    c.needsUpdate = true;
  }
  let trackMesh = null, scenery = null, groundMesh = null, cloudMesh = null, hillMesh = null, curS = null, cityMesh = null, cityFar = null, cityGlow = null, cityM = null, glowMat = null;
  const cityLog = [];
  const glowM = () => glowMat || (glowMat = own(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));
  function cityTex() {
    if (cityM) return cityM;
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 128; return c; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d'), r = mkRng(77), lit = ['#ffd58a', '#ffc46a', '#ffe6bd', '#9ff0ff', '#ff9ad6'];
    x.fillStyle = '#d6d9ec'; x.fillRect(0, 0, 128, 128); y.fillStyle = '#000'; y.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const px = i * 16 + 3, py = j * 16 + 4, on = r() < 0.42, k = r();
      x.fillStyle = on ? '#70748f' : '#262b48'; x.fillRect(px, py, 10, 9);
      if (on) { y.globalAlpha = 0.5 + r() * 0.5; y.fillStyle = lit[k < 0.45 ? 0 : k < 0.62 ? 1 : k < 0.72 ? 2 : k < 0.88 ? 3 : 4]; y.fillRect(px, py, 10, 9); y.globalAlpha = 1; }
    }
    const t = c => { const q = own(new THREE.CanvasTexture(c)); q.encoding = THREE.sRGBEncoding; q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 4; return q; };
    cityM = own(new THREE.MeshLambertMaterial({ vertexColors: true, map: t(a), emissive: 0xffffff, emissiveMap: t(b) }));
    return cityM;
  }
  function CBag() {
    const P = [], C = [], U = [], RU = 1.5 / 128;
    const quad = (a, b, c, d, col, u0, u1, v0, v1) => {
      P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
      U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      for (let i = 0; i < 6; i++) C.push(col[0], col[1], col[2]);
    };
    return {
      blk(x, y0, z, w, h, d, ry, col, sc, ou, ov) {
        const cs = Math.cos(ry), sn = Math.sin(ry), hw = w / 2, hd = d / 2, y1 = y0 + h, K = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]].map(p => [x + p[0] * cs + p[1] * sn, z - p[0] * sn + p[1] * cs]);
        for (let i = 0; i < 4; i++) {
          const p = K[i], q = K[(i + 1) & 3], L = i & 1 ? d : w;
          if (sc) quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, ou, ou + L / (2.4 * sc * 8), ov, ov + h / (3.2 * sc * 8));
          else quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], col, RU, RU, 0.5, 0.5);
        }
        const rc = sc ? [col[0] * 0.62, col[1] * 0.62, col[2] * 0.66] : col;
        quad([K[0][0], y1, K[0][1]], [K[1][0], y1, K[1][1]], [K[2][0], y1, K[2][1]], [K[3][0], y1, K[3][1]], rc, RU, RU, 0.5, 0.5);
      },
      geo() { const g = bagGeo(Float32Array.from(P), Float32Array.from(C)); g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(U), 2)); return g; }
    };
  }
  const groundM = own(new THREE.MeshLambertMaterial({ color: 0x5aa05a }));
  const groundG = own(new THREE.PlaneGeometry(9000, 9000)); groundG.rotateX(-PI / 2);
  groundMesh = new THREE.Mesh(groundG, groundM); groundMesh.position.y = GY - 0.02; groundMesh.receiveShadow = true; scene.add(groundMesh);
  function setSeason(S) {
    if (curS === S) return; curS = S;
    setSky(S);
    scene.fog = new THREE.Fog(new THREE.Color(S.fog).convertSRGBToLinear(), 260, 1700);
    scene.background = scene.fog.color.clone();
    groundM.color.set(S.ground).convertSRGBToLinear();
    hemi.color.set(S.sky[1]).convertSRGBToLinear(); hemi.groundColor.set(S.ground2).convertSRGBToLinear();
    sun.color.set(S.sun).convertSRGBToLinear();
    hemi.intensity = S.li[0]; sun.intensity = S.li[1];
  }
  function buildScenery(T, S) {
    if (scenery) { scene.remove(scenery); scenery.geometry.dispose(); scenery = null; }
    if (hillMesh) { scene.remove(hillMesh); hillMesh.geometry.dispose(); hillMesh = null; }
    if (cloudMesh) { scene.remove(cloudMesh); cloudMesh.geometry.dispose(); cloudMesh = null; }
    [cityMesh, cityFar, cityGlow].forEach(m => { if (m) { scene.remove(m); m.geometry.dispose(); } }); cityMesh = cityFar = cityGlow = null; cityLog.length = 0;
    const rng = mkRng(T.tr.pieces.length * 7919 + (T.tr.season || 0) * 31 + (T.tr.pieces[3] ? T.tr.pieces[3][1] * 17 : 5));
    const B = new Bag(), H = new Bag(), K = new Bag();
    const [x0, x1, z0, z1] = T.bounds, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rad = Math.max(x1 - x0, z1 - z0) / 2 + 60;
    const cols = new Set();
    T.occ.forEach((v, k) => { const s = k.split(','); cols.add(s[0] + ',' + s[2]); });
    const near = (x, z, m) => { const ix = Math.floor((x + HALF) / CELL), iz = Math.floor((z + HALF) / CELL); for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) if (cols.has((ix + a) + ',' + (iz + b))) return true; return false; };
    const lp = S.hill.map(hex2lin), th = S.key;
    const sand = hex2lin('#ecd9a6'), palmT = hex2lin('#8a6a46'), leaf = hex2lin('#3f9f58'), leaf2 = hex2lin('#5cbc63');
    const bld = ['#6f78b0', '#7d86c0', '#646c9e', '#8a8cb4', '#6a7aa0', '#8c7fb6'].map(hex2lin), lots = new Set(), CW = 2.4, FH = 3.2, CN = CBag(), CF = CBag(), CG = new Bag();
    const pave = hex2lin('#5b6082'), roofC = hex2lin('#353852'), neon = [hex2lin('#ff3fa4'), hex2lin('#3ff0ff'), hex2lin('#ffb84a')], beacon = hex2lin('#ff3048');
    cityLog.length = 0;
    const tower = (G, GL, x, z, w, d, h, ry, col, far) => {
      const sc = far ? 2 : 1, y0 = far ? GY : GY + 0.22;
      if (!far) { G.blk(x, GY, z, w + 3, 0.22, d + 3, ry, pave, 0); G.blk(x, y0 + FH, z, w + 0.6, 0.35, d + 0.6, ry, roofC, 0); }
      let y = y0, ww = w, dd = d, left = h;
      const parts = h > FH * 8 * sc && rng() < 0.45 ? (rng() < 0.35 ? 3 : 2) : 1;
      for (let k = 0; k < parts; k++) {
        const ph = k === parts - 1 ? left : FH * sc * Math.max(2, Math.round(left * (0.5 + rng() * 0.2) / (FH * sc)));
        G.blk(x, y, z, ww, ph, dd, ry, col, sc, ((rng() * 8) | 0) / 8, ((rng() * 8) | 0) / 8);
        y += ph; left -= ph; ww = Math.max(CW * 2 * sc, CW * sc * Math.round(ww * 0.72 / (CW * sc))); dd = Math.max(CW * 2 * sc, CW * sc * Math.round(dd * 0.72 / (CW * sc)));
      }
      const q = rng();
      if (q < 0.3 && !far) G.blk(x + (rng() - 0.5) * ww * 0.4, y, z + (rng() - 0.5) * dd * 0.4, ww * 0.35, 1.6, dd * 0.3, ry, roofC, 0);
      else if (q < 0.55 && h > 30) { const sh = (far ? 24 : 8) + rng() * (far ? 30 : 8); G.blk(x, y, z, sc * 0.7, sh, sc * 0.7, ry, roofC, 0); GL.box([x, y + sh + 0.5 * sc, z], [1.1 * sc, 1.1 * sc, 1.1 * sc], beacon, ry); }
      if (rng() < (far ? 0.35 : 0.22)) GL.box([x, y - 0.4 * sc, z], [ww + 0.3, 0.32 * sc, dd + 0.3], neon[(rng() * 3) | 0], ry);
      cityLog.push([x, z, GY, y, w, d]);
    };
    const rockC = [hex2lin('#b85a3c'), hex2lin('#9a4a34'), hex2lin('#d58a5a')], bush = hex2lin('#8a8f4e');
    const N = clamp(Math.round(rad * 0.9), 120, 520);
    for (let i = 0; i < N; i++) {
      const a = rng() * TAU, r = 30 + Math.pow(rng(), 0.7) * (rad + 380), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (near(x, z, 1)) continue;
      const s = 0.75 + rng() * 1.1, ry = rng() * 6;
      if (th === 'coast') {
        B.ico([x, GY - 0.35, z], [4.2 * s, 0.9, 3.6 * s], sand, ry);
        if (rng() < 0.7) {
          const lean = (rng() - 0.5) * 1.4, h = 5.5 * s;
          B.cyl([x, GY + h * 0.25, z], 0.28 * s, h * 0.5, palmT, ry);
          B.cyl([x + lean * 0.5, GY + h * 0.7, z], 0.24 * s, h * 0.45, palmT, ry);
          for (let k = 0; k < 6; k++) { const an = ry + k * TAU / 6, L = 2.3 * s; B.box([x + lean + Math.cos(an) * L * 0.5, GY + h * 0.94, z + Math.sin(an) * L * 0.5], [L, 0.16 * s, 0.7 * s], k & 1 ? leaf : leaf2, -an); }
        }
      } else if (th === 'city') {
        if (rng() < 0.45) continue;
        const ix = Math.floor((x + HALF) / CELL), iz = Math.floor((z + HALF) / CELL), lk = ix + ',' + iz;
        if (lots.has(lk)) continue;
        lots.add(lk);
        const w = CW * (3 + ((rng() * 4) | 0)), d = CW * (3 + ((rng() * 4) | 0)), tall = !near(ix * CELL, iz * CELL, 2), h = FH * Math.round((tall ? (5 + rng() * 9) * (rng() < 0.15 ? 1.7 : 1) : 3 + rng() * 4) * s);
        tower(CN, CG, ix * CELL + (rng() - 0.5) * (CELL - w - 3) * 0.8, iz * CELL + (rng() - 0.5) * (CELL - d - 3) * 0.8, w, d, h, ((rng() * 4) | 0) * PI / 2, bld[(rng() * bld.length) | 0], false);
      } else {
        const q = rng();
        if (q < 0.4) { const h = (4 + rng() * 9) * s; B.box([x, GY + h / 2, z], [2.2 * s, h, 2.2 * s], rockC[(rng() * 3) | 0], ry); B.box([x, GY + h + 0.4 * s, z], [2.9 * s, 0.8 * s, 2.9 * s], rockC[2], ry + 0.4); }
        else if (q < 0.75) B.ico([x, GY + 0.5 * s, z], [1.6 * s, 1.1 * s, 1.4 * s], bush, ry);
        else B.ico([x, GY + 0.6 * s, z], [2.4 * s, 1.6 * s, 2.0 * s], lp[(rng() * 3) | 0], ry);
      }
    }
    if (th === 'city') cols.forEach(k => { const [ci, cj] = k.split(',').map(Number); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const ix = ci + a, iz = cj + b, lk = ix + ',' + iz; if (lots.has(lk) || near(ix * CELL, iz * CELL, 1)) continue; lots.add(lk); if (rng() < 0.4) continue; const w = CW * (3 + ((rng() * 4) | 0)), d = CW * (3 + ((rng() * 4) | 0)); tower(CN, CG, ix * CELL + (rng() - 0.5) * (CELL - w - 3) * 0.8, iz * CELL + (rng() - 0.5) * (CELL - d - 3) * 0.8, w, d, FH * (2 + ((rng() * (near(ix * CELL, iz * CELL, 2) ? 5 : 10)) | 0)), ((rng() * 4) | 0) * PI / 2, bld[(rng() * bld.length) | 0], false); } });
    const rk = th === 'canyon' ? hex2lin('#a4553a') : hex2lin('#b9b2a2');
    if (th !== 'city') for (let i = 0; i < 70; i++) { const a = rng() * TAU, r = 25 + rng() * (rad + 300), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (near(x, z, 1)) continue; const s = 0.7 + rng() * 2.4; B.ico([x, GY + 0.5 * s, z], [1.6 * s, 1.0 * s, 1.3 * s], rk, rng() * 6); }
    scenery = new THREE.Mesh(B.geo(), MAT.scen); scenery.castShadow = true; scenery.receiveShadow = true; scene.add(scenery);
    const NH = 26;
    for (let i = 0; i < NH; i++) {
      const a = (i / NH) * TAU + rng() * 0.2, r = rad + 520 + rng() * 700, hh = 90 + rng() * 210, rr = hh * (1.3 + rng() * 0.9), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const c = lp[(rng() * 3) | 0];
      if (th === 'city') { const w = CW * 2 * (6 + ((rng() * 9) | 0)), d = CW * 2 * (5 + ((rng() * 8) | 0)); tower(CF, CG, x, z, w, d, FH * 2 * Math.round(hh * 1.2 / (FH * 2)), ((rng() * 4) | 0) * PI / 2 + (rng() - 0.5) * 0.3, bld[(rng() * bld.length) | 0], true); }
      else if (th === 'canyon') { H.cyl([x, GY + hh * 0.3, z], rr * 0.5, hh * 0.6, c, rng() * 6); H.cyl([x, GY + hh * 0.64, z], rr * 0.4, hh * 0.1, lp[2], rng() * 6); }
      else { H.cone([x, GY + hh * 0.5 - 4, z], rr, hh, c, 7, rng() * 6); H.ico([x, GY + 0.5, z], [rr * 1.2, 5, rr * 1.2], sand, 0); }
    }
    if (th === 'city') for (let i = 0; i < 30; i++) { const a = rng() * TAU, r = rad + 330 + rng() * 200, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (near(x, z, 2)) continue; tower(CF, CG, x, z, CW * 2 * (4 + ((rng() * 5) | 0)), CW * 2 * (4 + ((rng() * 5) | 0)), FH * 2 * Math.round((14 + rng() * 26) / 2), ((rng() * 4) | 0) * PI / 2, bld[(rng() * bld.length) | 0], true); }
    if (th !== 'city') for (let i = 0; i < 18; i++) { const a = rng() * TAU, r = rad + 100 + rng() * 520, hh = 20 + rng() * 40, rr = hh * (2 + rng() * 2), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; H.ico([x, GY + hh * 0.18, z], [rr, hh, rr * 0.8], lp[(rng() * 3) | 0], rng() * 6); }
    hillMesh = new THREE.Mesh(H.geo(), MAT.scen); hillMesh.receiveShadow = false; scene.add(hillMesh);
    if (th === 'city') {
      const M = cityTex();
      cityMesh = new THREE.Mesh(CN.geo(), M); cityMesh.castShadow = true; cityMesh.receiveShadow = true; scene.add(cityMesh);
      cityFar = new THREE.Mesh(CF.geo(), M); scene.add(cityFar);
      cityGlow = new THREE.Mesh(CG.geo(), glowM()); scene.add(cityGlow);
    }
    const cc = hex2lin(S.cloud);
    if (th !== 'city') for (let i = 0; i < 16; i++) {
      const a = rng() * TAU, r = rng() * (rad + 900), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = 140 + rng() * 120, n = 4 + ((rng() * 3) | 0);
      for (let k = 0; k < n; k++) { const s = 14 + rng() * 14; K.ico([x + (k - n / 2) * 18 + rng() * 6, y + rng() * 8, z + rng() * 14], [s * 1.5, s * 0.7, s], cc, rng() * 6); }
    }
    cloudMesh = new THREE.Mesh(K.geo(), own(new THREE.MeshBasicMaterial({ vertexColors: true, fog: true })));
    scene.add(cloudMesh);
  }
  let scS = null;
  function setTrack(T, lite) {
    const S = T.S;
    setSeason(S);
    if (trackMesh) { scene.remove(trackMesh); trackMesh.geometry.dispose(); trackMesh = null; }
    const n = T.CI.length, C = new Float32Array(n * 9);
    for (let i = 0; i < n; i++) { const c = S.lp[T.CI[i]] || S.lp[0], sh = 1 + ((i * 2654435761 >>> 0) % 100) / 2200 - 0.02; for (let k = 0; k < 3; k++) { C[i * 9 + k * 3] = c[0] * sh; C[i * 9 + k * 3 + 1] = c[1] * sh; C[i * 9 + k * 3 + 2] = c[2] * sh; } }
    trackMesh = new THREE.Mesh(bagGeo(T.P, C), MAT.track); trackMesh.castShadow = true; trackMesh.receiveShadow = true; trackMesh.frustumCulled = false;
    scene.add(trackMesh);
    if ((!lite || !scenery || scS !== S) && T.placed.length) { buildScenery(T, S); scS = S; }
    if (scenery) scenery.visible = !lite;
    if (cityMesh) cityMesh.visible = cityGlow.visible = !lite;
  }
  const wheelG = (() => {
    const B = new Bag(), tire = hex2lin('#16161d'), rim = hex2lin('#3b4050');
    const R = 0.46, Wd = 0.4, m = new THREE.Matrix4();
    const tg = new THREE.CylinderGeometry(R, R, Wd, 12); tg.rotateZ(PI / 2);
    B.add(tg, m, tire);
    const rg = new THREE.CylinderGeometry(R * 0.66, R * 0.66, Wd + 0.04, 5); rg.rotateZ(PI / 2);
    B.add(rg, m, rim);
    const hg = new THREE.BoxGeometry(Wd + 0.08, R * 0.22, R * 0.22); B.add(hg, m, hex2lin('#d5d9e2'));
    return own(B.geo());
  })();
  const bodyCache = {};
  function bodyGeo(c1, c2) {
    const key = c1 + c2;
    if (bodyCache[key]) return bodyCache[key];
    const B = new Bag(), a = hex2lin(c1), b = hex2lin(c2), dk = hex2lin('#1b1c26'), gl = hex2lin('#1d2433'), lt = hex2lin('#fff3d2'), rl = hex2lin('#ff3b46'), wh = hex2lin('#f4f4f8');
    B.box([0, -0.36, 0], [1.8, 0.16, 4.3], dk);
    B.prism([[-2.28, -0.32], [2.18, -0.32], [2.22, 0.02], [2.08, 0.27], [0.95, 0.24], [-0.95, 0.16], [-2.3, -0.1]], -0.96, 0.96, a);
    for (const zc of [-1.35, 1.3]) for (const sx of [-1, 1]) B.prism([[zc - 0.74, -0.2], [zc + 0.74, -0.2], [zc + 0.52, 0.2], [zc - 0.52, 0.2]], sx < 0 ? -1.2 : 0.86, sx < 0 ? -0.86 : 1.2, a);
    B.prism([[-0.95, 0.14], [1.05, 0.21], [0.72, 0.64], [-0.22, 0.68]], -0.7, 0.7, gl);
    B.prism([[-0.2, 0.66], [0.7, 0.62], [0.62, 0.71], [-0.12, 0.75]], -0.6, 0.6, b);
    for (const xs of [[-0.36, -0.14], [0.14, 0.36]]) {
      B.prism([[-2.31, -0.12], [-0.95, 0.14], [-0.95, 0.19], [-2.31, -0.07]], xs[0], xs[1], b);
      B.prism([[0.95, 0.22], [2.09, 0.25], [2.09, 0.3], [0.95, 0.27]], xs[0], xs[1], b);
    }
    B.box([0.975, -0.12, 0.0], [0.03, 0.09, 3.3], b);
    B.box([-0.975, -0.12, 0.0], [0.03, 0.09, 3.3], b);
    B.box([0.975, 0.03, -0.15], [0.03, 0.26, 0.26], wh);
    B.box([-0.975, 0.03, -0.15], [0.03, 0.26, 0.26], wh);
    B.box([0.55, -0.16, -2.3], [0.5, 0.06, 0.05], lt);
    B.box([-0.55, -0.16, -2.3], [0.5, 0.06, 0.05], lt);
    B.box([0, 0.1, 2.2], [1.6, 0.07, 0.05], rl);
    B.box([0, -0.3, 2.2], [1.4, 0.1, 0.12], dk);
    B.box([0, -0.36, -2.33], [1.9, 0.06, 0.26], dk);
    B.box([0, 0.33, 2.13], [1.7, 0.05, 0.22], b);
    return (bodyCache[key] = own(B.geo()));
  }
  function mkTag(txt, col) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d'); x.font = 'italic 700 34px "Trebuchet MS",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 7; x.strokeStyle = 'rgba(10,16,40,.85)'; x.strokeText(txt, 128, 34); x.fillStyle = col || '#fff'; x.fillText(txt, 128, 34);
    const t = own(new THREE.CanvasTexture(c)); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })));
    s.scale.set(4.6, 1.15, 1); s.renderOrder = 20;
    return s;
  }
  const _q = new THREE.Quaternion(), _p = new THREE.Vector3();
  function mkCar(c1, c2, ghost, label, tagCol) {
    const g = new THREE.Group(), body = new THREE.Mesh(bodyGeo(c1, c2), ghost ? MAT.ghost : MAT.car);
    body.castShadow = !ghost; g.add(body);
    const wh = [];
    for (let i = 0; i < 4; i++) {
      const sw = new THREE.Group(), m = new THREE.Mesh(wheelG, ghost ? MAT.ghost : MAT.car); m.castShadow = !ghost;
      sw.add(m); sw.position.set(WHL[i][0], -0.4, WHL[i][2]); if (WHL[i][0] < 0) m.scale.x = -1;
      g.add(sw); wh.push({ sw, m, spin: 0 });
    }
    const tag = label ? mkTag(label, tagCol) : null;
    if (tag) { tag.position.set(0, 2.3, 0); g.add(tag); }
    g.frustumCulled = false;
    scene.add(g);
    return { g, body, wh, tag, set(p, q, steer, spin, ext, sk) {
      g.position.set(p[0], p[1], p[2]); g.quaternion.set(q[0], q[1], q[2], q[3]);
      for (let i = 0; i < 4; i++) {
        const w = wh[i]; w.sw.position.y = 0.05 - (ext ? ext[i] : 0.88) + 0.44;
        w.sw.rotation.y = WHL[i][3] ? -steer * (i === 0 ? 1 : 1) : 0;
        w.m.rotation.x = spin ? spin[i] : w.m.rotation.x + 0.1;
      }
    }, dispose() { scene.remove(g); } };
  }
  const SPR = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return own(new THREE.CanvasTexture(c)); })();
  function Particles(n) {
    const g = own(new THREE.BufferGeometry()), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), siz = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(siz, 1));
    const m = own(new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 }, uMap: { value: SPR } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uScale; varying vec4 vC; void main(){ vC=aC; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=aS*uScale/max(0.5,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D uMap; varying vec4 vC; void main(){ vec4 t=texture2D(uMap,gl_PointCoord); gl_FragColor=vec4(vC.rgb,vC.a*t.a); if(gl_FragColor.a<0.01) discard; }'
    }));
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
    const vel = new Float32Array(n * 3), life = new Float32Array(n), ml = new Float32Array(n), s0 = new Float32Array(n), s1 = new Float32Array(n), c0 = new Float32Array(n * 4);
    let k = 0;
    return {
      pts, m,
      spawn(p, v, l, a, b, col4) { const i = k; k = (k + 1) % n; pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2]; vel[i * 3] = v[0]; vel[i * 3 + 1] = v[1]; vel[i * 3 + 2] = v[2]; life[i] = ml[i] = l; s0[i] = a; s1[i] = b; for (let j = 0; j < 4; j++) c0[i * 4 + j] = col4[j]; },
      update(dt, grav) {
        for (let i = 0; i < n; i++) {
          if (life[i] <= 0) { col[i * 4 + 3] = 0; siz[i] = 0; continue; }
          life[i] -= dt; const t = 1 - life[i] / ml[i];
          pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          vel[i * 3 + 1] -= grav * dt; const dr = Math.exp(-1.6 * dt); vel[i * 3] *= dr; vel[i * 3 + 2] *= dr;
          siz[i] = lerp(s0[i], s1[i], t);
          col[i * 4] = c0[i * 4]; col[i * 4 + 1] = c0[i * 4 + 1]; col[i * 4 + 2] = c0[i * 4 + 2]; col[i * 4 + 3] = c0[i * 4 + 3] * (1 - t) * Math.min(1, t * 8);
        }
        g.attributes.position.needsUpdate = true; g.attributes.aC.needsUpdate = true; g.attributes.aS.needsUpdate = true;
      },
      clear() { life.fill(0); }
    };
  }
  const smoke = Particles(260), sparks = Particles(180);
  sparks.m.blending = THREE.AdditiveBlending;
  const SK = 900, skP = new Float32Array(SK * 18), skG = own(new THREE.BufferGeometry());
  skG.setAttribute('position', new THREE.BufferAttribute(skP, 3)); skG.setDrawRange(0, SK * 6);
  const skM = own(new THREE.MeshBasicMaterial({ color: 0x0b0b10, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, fog: true }));
  const skMesh = new THREE.Mesh(skG, skM); skMesh.frustumCulled = false; skMesh.renderOrder = 2; scene.add(skMesh);
  let skI = 0, skDirty = false;
  const skL = new Float64Array(36), skOn = [0, 0, 0, 0];
  const sv = (o, x, y, z) => { skP[o] = x; skP[o + 1] = y; skP[o + 2] = z; };
  function skid(i, p, n, r, on) {
    if (!on) { skOn[i] = 0; return; }
    const qx = p[0] + n[0] * 0.035, qy = p[1] + n[1] * 0.035, qz = p[2] + n[2] * 0.035, rx = r[0] * 0.2, ry = r[1] * 0.2, rz = r[2] * 0.2, L = skL, k = i * 9;
    if (skOn[i]) {
      const dd = Math.abs(L[k] - qx) + Math.abs(L[k + 1] - qy) + Math.abs(L[k + 2] - qz);
      if (dd < 0.25) return;
      if (dd < 4) {
        const o = skI * 18;
        sv(o, L[k + 3], L[k + 4], L[k + 5]); sv(o + 3, L[k + 6], L[k + 7], L[k + 8]); sv(o + 6, qx + rx, qy + ry, qz + rz);
        sv(o + 9, L[k + 3], L[k + 4], L[k + 5]); sv(o + 12, qx + rx, qy + ry, qz + rz); sv(o + 15, qx - rx, qy - ry, qz - rz);
        skI = (skI + 1) % SK; skDirty = true;
      }
    }
    skOn[i] = 1;
    L[k] = qx; L[k + 1] = qy; L[k + 2] = qz; L[k + 3] = qx - rx; L[k + 4] = qy - ry; L[k + 5] = qz - rz; L[k + 6] = qx + rx; L[k + 7] = qy + ry; L[k + 8] = qz + rz;
  }
  function clearSkids() { skP.fill(0); skI = 0; skG.attributes.position.needsUpdate = true; skOn.fill(0); smoke.clear(); sparks.clear(); }
  const C = { p: [0, 5, 10], f: [0, 0, -1], u: [0, 1, 0], pos: [0, 5, 10], init: false, mode: 0, shake: 0, fov: 70 };
  const CAMS = [{ d: 7.4, h: 2.7, la: 6, fov: 68 }, { d: 11.5, h: 4.6, la: 8, fov: 66 }, { d: 0.2, h: 0.65, la: 30, fov: 82, fwd: 0.9 }];
  const CF = [0, 0, 0], CU = [0, 0, 0], CT = [0, 0, 0], CS = [0, 0, 0], CUP = [0, 0, 0], CD = [0, 0, 0];
  const n3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; a[0] /= l; a[1] /= l; a[2] /= l; return a; };
  function camFollow(p, q, v, dt, grounded, snap, mode) {
    const Fc = qr(q, 0, 0, -1, CF), Uc = qr(q, 0, 1, 0, CU), spd = Math.hypot(v[0], v[1], v[2]), M = CAMS[mode == null ? C.mode : mode], f = C.f, u = C.u;
    CT[0] = Fc[0]; CT[1] = Fc[1]; CT[2] = Fc[2];
    if (spd > 7) { const k = grounded ? 0.28 : 0.5; for (let j = 0; j < 3; j++) CT[j] = Fc[j] * (1 - k) + v[j] / spd * k; n3(CT); }
    if (!C.init || snap) { for (let j = 0; j < 3; j++) { f[j] = CT[j]; u[j] = Uc[j]; } C.init = true; }
    const rf = 1 - Math.exp(-(grounded ? 7 : 3.2) * dt), ru = 1 - Math.exp(-3.4 * dt);
    for (let j = 0; j < 3; j++) { f[j] = f[j] * (1 - rf) + CT[j] * rf; u[j] = u[j] * (1 - ru) + Uc[j] * ru; }
    n3(f); n3(u);
    CS[0] = f[1] * u[2] - f[2] * u[1]; CS[1] = f[2] * u[0] - f[0] * u[2]; CS[2] = f[0] * u[1] - f[1] * u[0]; n3(CS);
    CUP[0] = CS[1] * f[2] - CS[2] * f[1]; CUP[1] = CS[2] * f[0] - CS[0] * f[2]; CUP[2] = CS[0] * f[1] - CS[1] * f[0];
    if (M.fwd) for (let j = 0; j < 3; j++) CD[j] = p[j] - Fc[j] * M.fwd + Uc[j] * M.h;
    else { const hh = M.h + spd * 0.006; for (let j = 0; j < 3; j++) CD[j] = p[j] - f[j] * M.d + CUP[j] * hh; }
    if (!C.pinit || snap) { for (let j = 0; j < 3; j++) C.pos[j] = CD[j]; C.pinit = true; }
    const rp = 1 - Math.exp(-(M.fwd ? 60 : 22) * dt);
    for (let j = 0; j < 3; j++) C.pos[j] = lerp(C.pos[j], CD[j], rp);
    let x = C.pos[0], y = Math.max(C.pos[1], GY + 0.7), z = C.pos[2];
    if (C.shake > 0.001) { C.shake *= Math.exp(-6 * dt); x += (Math.random() - 0.5) * C.shake; y += (Math.random() - 0.5) * C.shake; z += (Math.random() - 0.5) * C.shake; }
    cam.position.set(x, y, z);
    cam.up.set(CUP[0], CUP[1], CUP[2]);
    const lf = M.fwd ? Fc : f, lu = M.fwd ? 0.3 : 0.9;
    cam.lookAt(p[0] + lf[0] * M.la + CUP[0] * lu, p[1] + lf[1] * M.la + CUP[1] * lu, p[2] + lf[2] * M.la + CUP[2] * lu);
    const tfov = M.fov + clamp(spd - 20, 0, 70) * 0.2 + (narrow ? 12 : 0);
    if (Math.abs(tfov - C.fov) > 0.05) { C.fov = lerp(C.fov, tfov, 1 - Math.exp(-4 * dt)); cam.fov = C.fov; cam.updateProjectionMatrix(); }
  }
  function followLight(p) {
    const st = (2 * SH) / SM, x = Math.round(p[0] / st) * st, y = Math.round(p[1] / st) * st, z = Math.round(p[2] / st) * st;
    sun.target.position.set(x, y, z); sun.position.set(x + SUNDIR.x * 160, y + SUNDIR.y * 160, z + SUNDIR.z * 160);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    sky.position.copy(cam.position);
  }
  function resize(nw, nh) { cam.aspect = nw / nh; cam.updateProjectionMatrix(); }
  function render() {
    const sc = renderer.domElement.height / (2 * Math.tan(cam.fov * PI / 360));
    smoke.m.uniforms.uScale.value = sc; sparks.m.uniforms.uScale.value = sc;
    if (skDirty) { skG.attributes.position.needsUpdate = true; skDirty = false; }
    renderer.render(scene, cam);
  }
  function dispose() { bin.forEach(x => { try { x.dispose(); } catch (e) {} }); [trackMesh, scenery, hillMesh, cloudMesh, cityMesh, cityFar, cityGlow].forEach(m => m && m.geometry.dispose()); }
  const clouds = () => cloudMesh && (cloudMesh.position.x = (performance.now() / 1000) * 1.5 % 400);
  return { THREE, scene, cam, renderer, MAT, mkCar, setTrack, setSeason, smoke, sparks, skid, clearSkids, camFollow, followLight, render, resize, dispose, C, CAMS, Bag, bagGeo, own, clouds, mkTag, get trackMesh() { return trackMesh; }, get city() { return { log: cityLog, mesh: cityMesh, far: cityFar, glow: cityGlow, clouds: cloudMesh }; }, V3 };
}
function makeAudio(api, prefs) {
  let ctx = null, master = null, eng = null, nbuf = null, musicOn = false, nextT = 0, step = 0, mus = null;
  const N = {};
  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    nbuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    mus = ctx.createGain(); mus.gain.value = 0; mus.connect(master);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start();
    eng = { o1, o2, f, g };
    const mk = (type, freq, q) => { const s = ctx.createBufferSource(); s.buffer = nbuf; s.loop = true; const f2 = ctx.createBiquadFilter(); f2.type = type; f2.frequency.value = freq; if (q) f2.Q.value = q; const g2 = ctx.createGain(); g2.gain.value = 0; s.connect(f2); f2.connect(g2); g2.connect(master); s.start(); return { s, f: f2, g: g2 }; };
    N.skid = mk('bandpass', 1700, 3); N.wind = mk('lowpass', 500, 0.5); N.off = mk('lowpass', 900, 0.7);
    return ctx;
  }
  const vol = () => api.muted ? 0 : (prefs.sfx == null ? 1 : prefs.sfx);
  function tone(f0, f1, dur, type, v, when) {
    const c = ensure(); if (!c || !vol()) return;
    const t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * vol(), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function burst(freq, dur, v, type) {
    const c = ensure(); if (!c || !vol()) return;
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = nbuf; f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.2), t + dur);
    g.gain.setValueAtTime(v * vol(), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const SFX = {
    beep() { tone(520, 520, 0.16, 'square', 0.12); },
    go() { tone(1040, 1040, 0.4, 'square', 0.14); tone(520, 520, 0.4, 'triangle', 0.1); },
    cp() { tone(880, 880, 0.1, 'square', 0.1); tone(1320, 1320, 0.18, 'square', 0.1, 0.09); },
    fin() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, 'square', 0.1, i * 0.1)); },
    pb() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, f, 0.2, 'triangle', 0.13, i * 0.08)); },
    medal() { tone(784, 784, 0.12, 'triangle', 0.12); tone(1175, 1175, 0.3, 'triangle', 0.12, 0.12); },
    hit(v) { burst(500 + v * 25, 0.22, clamp(v / 14, 0.1, 0.5)); tone(90, 40, 0.2, 'sine', clamp(v / 18, 0.1, 0.4)); },
    boost() { burst(2200, 0.5, 0.18, 'bandpass'); tone(300, 900, 0.4, 'sawtooth', 0.04); },
    reset() { tone(660, 330, 0.18, 'triangle', 0.1); },
    place() { tone(440, 440, 0.05, 'square', 0.06); },
    del() { tone(300, 160, 0.09, 'square', 0.06); },
    err() { tone(160, 120, 0.16, 'sawtooth', 0.07); },
    land(v) { burst(300 + v * 20, 0.18, clamp(v / 16, 0.08, 0.35)); },
    tap() { tone(700, 700, 0.04, 'square', 0.05); }
  };
  function drive(spd, thr, skid, off, air, on) {
    if (!ctx || !eng) return;
    const t = ctx.currentTime, v = on ? vol() : 0;
    const base = 52 + Math.min(spd, 95) * 2.1 + thr * 22;
    eng.o1.frequency.setTargetAtTime(base, t, 0.05); eng.o2.frequency.setTargetAtTime(base * 0.5, t, 0.05);
    eng.f.frequency.setTargetAtTime(380 + spd * 18 + thr * 260, t, 0.08);
    eng.g.gain.setTargetAtTime(v * (0.045 + thr * 0.03), t, 0.06);
    N.skid.g.gain.setTargetAtTime(v * skid * 0.12, t, 0.04); N.skid.f.frequency.setTargetAtTime(1300 + spd * 14, t, 0.1);
    N.wind.g.gain.setTargetAtTime(v * Math.pow(Math.min(spd, 100) / 100, 1.6) * 0.16, t, 0.1); N.wind.f.frequency.setTargetAtTime(300 + spd * 14, t, 0.1);
    N.off.g.gain.setTargetAtTime(v * off * Math.min(1, spd / 30) * 0.09, t, 0.08);
  }
  const CH = [[0, 3, 7, 10], [5, 8, 12, 15], [3, 7, 10, 14], [7, 10, 14, 17]];
  function sched() {
    if (!ctx || !musicOn || api.muted) return;
    const mv = prefs.music == null ? 0.6 : prefs.music;
    mus.gain.setTargetAtTime(mv * 0.5, ctx.currentTime, 0.2);
    while (nextT < ctx.currentTime + 0.4) {
      if (nextT < ctx.currentTime) nextT = ctx.currentTime;
      const bar = (step >> 3) & 3, k = step & 7, ch = CH[bar], root = 110 * Math.pow(2, -2 / 12);
      const fr = s => root * Math.pow(2, s / 12);
      const t = nextT, mk = (f, d, ty, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(mus); o.start(t); o.stop(t + d + 0.05); };
      if (k === 0) mk(fr(ch[0] - 12), 0.9, 'triangle', 0.16);
      if (k === 4) mk(fr(ch[0] - 12), 0.4, 'triangle', 0.12);
      mk(fr(ch[k & 3] + 12), 0.28, 'square', 0.035);
      if (k % 2 === 0) mk(fr(ch[(k >> 1) % 4] + 24), 0.2, 'triangle', 0.03);
      nextT += 0.19; step++;
    }
  }
  api.interval(sched, 120);
  return {
    play(n, a) { if (api.muted) return; const c = ensure(); if (!c) return; if (c.state !== 'running') c.resume().catch(() => {}); try { SFX[n](a); } catch (e) {} },
    drive,
    music(on) { musicOn = on; const c = ensure(); if (c && on && c.state !== 'running') c.resume().catch(() => {}); if (mus && !on) mus.gain.setTargetAtTime(0, ctx.currentTime, 0.2); },
    wake() { const c = ensure(); if (c && c.state !== 'running') c.resume().catch(() => {}); },
    close() { musicOn = false; if (ctx) { try { ctx.close(); } catch (e) {} ctx = null; } }
  };
}
const CSS = `
${G}{--pn:rgba(15,17,24,.82);--pn2:rgba(255,255,255,.07);--ln:rgba(255,255,255,.13);--tx:#f3f4f7;--tx2:#a3a9b8;--ac:#ff5a4f;--ac2:#ff7663;--tl:#26cdb7;--yl:#ffc24a;--gn:#5ff0d9;--rd:#ff5a4f;--bl:#8fb6ff;position:relative;background:#0f1117;color:var(--tx);font-family:"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;font-variant-numeric:tabular-nums;user-select:none;-webkit-user-select:none;overflow:hidden}
${G} .stage{position:relative;width:100%;margin:0 auto;container-type:inline-size;background:#0f1117;overflow:hidden;touch-action:none}
${G} .stage canvas{display:block;width:100%;height:100%;outline:0}
${G} .pt-ui{position:absolute;inset:0;font-size:clamp(10px,1.6cqw,18px);pointer-events:none}
@container (max-width:620px){${G} .pt-ui{font-size:clamp(11px,3.3cqw,14px)}}
${G} .pt-ui>*{pointer-events:none}
${G} .pt-ui button,${G} .pt-ui input,${G} .pt-ui select,${G} .pt-ui textarea,${G} .pt-ui .clk{pointer-events:auto}
${G} .pt-ui [hidden]{display:none!important}
${G} .pt-b{font:inherit;font-weight:700;letter-spacing:.01em;color:var(--tx);background:rgba(28,31,42,.88);border:1px solid var(--ln);border-radius:.7em;padding:.6em 1.15em;cursor:pointer;transition:background .12s,transform .08s,border-color .12s}
${G} .pt-b:hover{background:rgba(48,52,68,.95);border-color:rgba(255,255,255,.28)}
${G} .pt-b:active{transform:scale(.97)}
${G} .pt-b.pri{background:var(--ac);border-color:transparent;color:#fff;box-shadow:0 .3em 1em rgba(255,90,79,.32)}
${G} .pt-b.pri:hover{background:var(--ac2)}
${G} .pt-b.go{background:#fff;color:#14161d;border-color:transparent}
${G} .pt-b.go:hover{background:#e8eaf0}
${G} .pt-b.red{background:linear-gradient(rgba(255,90,79,.16),rgba(255,90,79,.16)),#11131b;border-color:rgba(255,90,79,.55);color:#ffb3ad}
${G} .pt-b.sm{padding:.42em .85em;font-size:.82em;border-radius:.6em}
${G} .pt-b[disabled]{opacity:.4;cursor:default}
${G} .pt-b.on{background:var(--tl);color:#05231f;border-color:transparent}
${G} .scr{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1em;pointer-events:none}
${G} .scr.blur{background:rgba(8,9,14,.5);backdrop-filter:blur(.4em);-webkit-backdrop-filter:blur(.4em);pointer-events:auto}
${G} .scr.mn{align-items:flex-start;padding-left:7%;box-sizing:border-box;background:linear-gradient(90deg,rgba(8,9,14,.62),rgba(8,9,14,0) 60%)}
${G} .logo{width:min(24em,56%);filter:drop-shadow(0 .25em .6em rgba(0,0,0,.45))}
${G} .menu{display:flex;flex-direction:column;gap:.5em;width:min(15em,50%)}
${G} .scr.mn .sub{text-align:left}
${G} .menu .pt-b{font-size:1.18em;padding:.72em 1.1em;text-align:left}
${G} .sub{color:var(--tx2);font-size:.9em;text-align:center;max-width:36em;line-height:1.45}
${G} .panel{background:rgba(16,18,26,.95);border:1px solid var(--ln);border-radius:1em;box-shadow:0 1em 3em rgba(0,0,0,.5);padding:1.2em 1.4em;max-width:94%;max-height:92%;overflow:auto;pointer-events:auto;box-sizing:border-box}
${G} .panel h2{margin:0 0 .5em;font-weight:800;font-size:1.55em;letter-spacing:-.01em}
${G} .panel h3{margin:1em 0 .45em;font-size:.78em;color:var(--tx2);text-transform:uppercase;letter-spacing:.14em;font-weight:700}
${G} .row{display:flex;gap:.7em;align-items:center;flex-wrap:wrap}
${G} .row.sp{justify-content:space-between}
${G} .bar{position:absolute;left:0;right:0;top:0;display:flex;gap:.6em;align-items:center;padding:.6em .8em;background:linear-gradient(180deg,rgba(8,9,14,.85),rgba(8,9,14,0));pointer-events:none}
${G} .bar>*{pointer-events:auto}
${G} .tabs{display:flex;gap:.2em;background:rgba(16,18,26,.85);border:1px solid var(--ln);border-radius:.8em;padding:.2em;flex-wrap:wrap}
${G} .tab{font:inherit;font-weight:700;color:var(--tx2);background:transparent;border:0;border-radius:.6em;padding:.42em .95em;cursor:pointer}
${G} .tab:hover{color:#fff}
${G} .tab.on{color:#fff;background:var(--ac)}
${G} .sel{position:absolute;inset:3.4em .8em .8em;display:flex;gap:.8em;pointer-events:none;min-height:0}
${G} .grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(11.5em,1fr));gap:.7em;align-content:start;padding:.2em;pointer-events:auto;min-width:0}
${G} .card{position:relative;background:rgba(20,22,31,.94);border:1px solid var(--ln);border-radius:.85em;padding:.5em;cursor:pointer;text-align:left;color:var(--tx);font:inherit;transition:transform .1s,border-color .1s}
${G} .card:hover{border-color:rgba(255,255,255,.32);transform:translateY(-.1em)}
${G} .card.on{border-color:var(--ac);box-shadow:0 0 0 .12em var(--ac)}
${G} .card .th{display:block;width:100%;aspect-ratio:16/10;border-radius:.55em;background:#0b0d12}
${G} .card b{display:block;margin-top:.4em;font-size:1.02em;font-weight:800}
${G} .card small{display:flex;justify-content:space-between;color:var(--tx2);font-size:.85em}
${G} .card .lk{position:absolute;inset:0;background:rgba(8,9,14,.62);display:flex;align-items:center;justify-content:center;border-radius:.8em;font-size:1.4em}
${G} .side{width:min(21em,44%);flex:none;display:flex;flex-direction:column;gap:.6em;overflow:auto;pointer-events:auto}
${G} .med{display:flex;gap:.45em;align-items:center}
${G} .med i{display:inline-block;width:1em;height:1em;border-radius:.3em;transform:rotate(45deg) scale(.82)}
${G} .med i.g{background:#ffc24a}${G} .med i.s{background:#d4d9e3}${G} .med i.b{background:#d98a52}${G} .med i.n{background:#2c303e}
${G} .med i.a,${G} .mt i.a{background:#26cdb7;box-shadow:0 0 .45em rgba(38,205,183,.7)}
${G} .mt{display:grid;grid-template-columns:auto auto;gap:.3em 1.4em;align-items:center;margin:.6em 0;text-align:left}
${G} .mt span{display:flex;align-items:center;gap:.5em;color:var(--tx2);font-weight:700}
${G} .mt span.got{color:var(--tx)}
${G} .mt b{font-weight:700;text-align:right}
${G} .mt i{display:inline-block;width:.85em;height:.85em;border-radius:.25em;transform:rotate(45deg);opacity:.4}
${G} .mt span.got i{opacity:1}
${G} .mt i.g{background:#ffc24a}${G} .mt i.s{background:#d4d9e3}${G} .mt i.b{background:#d98a52}
${G} .st{color:var(--yl);letter-spacing:.04em}
${G} table.lb{width:100%;border-collapse:collapse;font-size:.92em}
${G} table.lb td,${G} table.lb th{padding:.3em .4em;text-align:left;border-bottom:1px solid rgba(255,255,255,.07)}
${G} table.lb tr.me td{color:var(--ac2);font-weight:700}
${G} table.lb td.t{text-align:right}
${G} .hud-time{position:absolute;left:.8em;top:.8em;background:var(--pn);border:1px solid var(--ln);border-radius:.9em;padding:.4em .95em .55em;min-width:10em;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
${G} .hud-time .cur{font-size:2.3em;font-weight:800;letter-spacing:-.01em;line-height:1.08}
${G} .hud-time .cur.done{color:var(--yl)}
${G} .hud-time .rw{display:flex;gap:.45em;align-items:center;font-size:.86em;color:var(--tx2);margin-top:.1em}
${G} .hud-time .rw b{color:var(--tx);font-weight:700}
${G} .hud-time .dl{margin-left:auto;padding:.05em .5em;border-radius:.45em;font-weight:800}
${G} .hud-time .dl:empty{display:none}
${G} .hud-time .dl.g{background:rgba(38,205,183,.22);color:var(--gn)}
${G} .hud-time .dl.r{background:rgba(255,90,79,.22);color:#ff9a90}
${G} .hud-cp{position:absolute;left:50%;top:.8em;transform:translateX(-50%);display:flex;align-items:center;gap:.45em;background:var(--pn);border:1px solid var(--ln);border-radius:2em;padding:.3em 1em;font-weight:800;font-size:1.25em}
${G} .hud-cp svg{width:.95em;height:.95em}
${G} .hud-spd{position:absolute;right:.9em;bottom:.9em;text-align:right;background:var(--pn);border:1px solid var(--ln);border-radius:1em;padding:.35em 1em .55em;min-width:6.2em}
${G} .hud-spd b{font-size:2.5em;font-weight:800;line-height:1}
${G} .hud-spd small{margin-left:.35em;font-size:.78em;color:var(--tx2);letter-spacing:.06em}
${G} .hud-spd i{display:block;height:.24em;border-radius:.2em;background:rgba(255,255,255,.12);margin-top:.35em;overflow:hidden}
${G} .hud-spd u{display:block;height:100%;background:linear-gradient(90deg,var(--tl),var(--ac));transform-origin:left;transform:scaleX(0)}
${G} .hud-split{position:absolute;left:50%;top:3.6em;transform:translateX(-50%);font-weight:800;font-size:1.3em;background:var(--pn);border-radius:.6em;padding:.12em .7em}
${G} .hud-split:empty{display:none}
${G} .hud-rank{position:absolute;left:.8em;top:6.4em;display:flex;flex-direction:column;gap:.2em;font-size:.92em;font-weight:700}
${G} .hud-rank div{background:var(--pn);border-left:.25em solid var(--c,#fff);padding:.15em .7em .15em .55em;min-width:11em;display:flex;justify-content:space-between;gap:1em;border-radius:.2em .55em .55em .2em}
${G} .hud-rank div.me{background:rgba(255,90,79,.38)}
${G} .hud-rank div span:last-child{font-weight:600;color:var(--tx2)}
${G} .hud-clock{position:absolute;right:.8em;top:.8em;background:var(--pn);border:1px solid var(--ln);border-radius:.8em;padding:.2em .75em;font-weight:800;font-size:1.45em}
${G} .hud-clock.low{color:#ff9a90;animation:ptp .5s ease-in-out infinite alternate}
${G} .hud-btns{position:absolute;left:.8em;bottom:.8em;display:flex;gap:.35em;flex-wrap:wrap}
${G} .hud-btns .pt-b{font-size:.85em;background:var(--pn)}
${G} .hud-msg{position:absolute;left:0;right:0;top:30%;text-align:center;font-weight:900;font-size:6.5em;color:#fff;text-shadow:0 .04em .3em rgba(0,0,0,.45);letter-spacing:-.02em;pointer-events:none}
${G} .hud-msg.sm{font-size:2.4em;font-weight:800;top:30%}
${G} .hud-toast{position:absolute;left:50%;top:4.6em;transform:translateX(-50%);font-weight:700;font-size:1.3em;background:var(--pn);border:1px solid var(--ln);border-radius:2em;padding:.3em 1em;white-space:nowrap;opacity:0;transition:opacity .25s}
${G} .hud-toast.on{opacity:1}
${G} .fin{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);width:min(31em,92%);box-sizing:border-box;background:rgba(16,18,26,.95);border:1px solid var(--ln);border-radius:1.1em;box-shadow:0 1em 3em rgba(0,0,0,.5);text-align:center;padding:1em 1.2em 1.2em;pointer-events:auto}
${G} .fin h2{margin:0;font-size:1.15em;font-weight:700;color:var(--tx2);letter-spacing:.02em}
${G} .fin .tm{font-size:3em;font-weight:900;letter-spacing:-.01em;margin:.05em 0}
${G} .fin .pbn{display:inline-block;background:var(--ac);color:#fff;font-weight:800;padding:.15em .85em;border-radius:2em;letter-spacing:.04em;animation:ptp .6s ease-in-out infinite alternate}
@keyframes ptp{to{transform:scale(1.07)}}
${G} .fin .row{justify-content:center;margin-top:.7em}
${G} .fin .sub{text-align:center}
${G} .tc{position:absolute;inset:0;pointer-events:none}
${G} .tb{position:absolute;width:6.2em;height:6.2em;background:rgba(15,17,24,.42);border:1px solid rgba(255,255,255,.28);border-radius:50%;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.92);font-size:1.4em;pointer-events:auto;touch-action:none}
${G} .tb.on{background:rgba(255,90,79,.62);border-color:transparent}
${G} .tb.sm{width:3.4em;height:3.4em;font-size:1.2em;border-radius:.9em}
${G} .tb.gas{background:rgba(38,205,183,.34)}
${G} .tb.gas.on{background:rgba(38,205,183,.72)}
${G} .tb svg{width:46%;height:46%;fill:currentColor}
${G} .edit-top{position:absolute;left:0;right:0;top:0;display:flex;gap:.35em;align-items:center;padding:.4em .5em;background:rgba(13,15,21,.95);border-bottom:1px solid var(--ln);flex-wrap:wrap;pointer-events:auto}
${G} .edit-top input[type=text]{font:inherit;color:var(--tx);background:#0a0b10;border:1px solid var(--ln);border-radius:.55em;padding:.38em .65em;width:11em}
${G} .edit-pal{position:absolute;right:0;top:3.6em;bottom:2.4em;width:min(15em,38%);background:rgba(13,15,21,.94);border-left:1px solid var(--ln);overflow:auto;padding:.45em;pointer-events:auto;box-sizing:border-box}
${G} .edit-pal h4{margin:.6em 0 .3em;font-size:.72em;color:var(--tx2);text-transform:uppercase;letter-spacing:.14em;font-weight:700}
${G} .edit-pal .pg{display:grid;grid-template-columns:repeat(2,1fr);gap:.3em}
${G} .pcb{font:inherit;font-size:.86em;color:var(--tx);background:rgba(255,255,255,.05);border:1px solid var(--ln);border-radius:.6em;padding:.3em .2em;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:.15em;font-weight:600}
${G} .pcb svg{width:100%;height:2.4em}
${G} .pcb.on{background:rgba(255,90,79,.28);border-color:var(--ac);color:#fff}
${G} .pcb:hover{border-color:rgba(255,255,255,.3)}
${G} .edit-bot{position:absolute;left:0;right:0;bottom:0;display:flex;gap:.6em;align-items:center;padding:.38em .7em;background:rgba(13,15,21,.95);border-top:1px solid var(--ln);font-weight:600;pointer-events:auto;flex-wrap:wrap}
${G} .edit-bot .ok{color:var(--gn)}${G} .edit-bot .bad{color:#ff9a90}
${G} textarea.code{width:100%;min-height:7em;font:12px Consolas,"Courier New",monospace;color:var(--tx);background:#0a0b10;border:1px solid var(--ln);border-radius:.6em;padding:.55em;box-sizing:border-box;resize:vertical;user-select:text;-webkit-user-select:text}
${G} textarea.code::selection{background:var(--ac);color:#fff}
${G} .edit-bot [data-k=estat]{display:flex;flex-wrap:wrap;gap:.3em 1.2em}
${G} .nar .hud-time{left:.5em;top:.5em;transform:scale(.86);transform-origin:top left}
${G} .nar .hud-cp{top:.6em;font-size:1.05em}
${G} .nar .hud-spd{right:.5em;top:.5em;bottom:auto;transform:scale(.8);transform-origin:top right}
${G} .nar .hud-split{top:5.6em}
${G} .nar .hud-clock{top:5.3em;right:.5em;font-size:1.15em}
${G} .nar .hud-rank{top:10.4em;font-size:.85em}
${G} .nar .hud-btns{left:0;right:0;bottom:0;justify-content:center;gap:.2em}
${G} .nar .tb:not(.sm){width:4.6em;height:4.6em}
${G} .nar .tb[data-t=rt]{left:5.9em!important}
${G} .nar .tb[data-t=dn]{right:5.9em!important}
${G} .nar .tb.sm{top:6.6em!important}
${G} .nar .scr:has(>.sel){justify-content:flex-start;align-items:stretch;gap:0}
${G} .nar .scr:has(>.sel)>.bar{position:relative;flex-wrap:wrap;padding:.5em .6em}
${G} .nar .sel{flex-direction:column;position:relative;inset:auto;flex:1;min-height:0;margin:0 .6em .6em}
${G} .nar .panel>.row:last-child{position:sticky;bottom:-1.2em;margin:.6em -1.4em -1.2em;padding:.7em 1.4em 1.2em;background:rgba(16,18,26,.98);border-top:1px solid var(--ln);z-index:1}
${G} .nar .grid{flex:none;display:flex;overflow-x:auto;overflow-y:hidden;gap:.6em;padding:.2em .2em .4em}
${G} .nar .grid .card{flex:0 0 10.5em}
${G} .nar .side{width:auto;flex:1;min-height:0}
${G} .tch .hud-btns [data-a=cpr],${G} .tch .hud-btns [data-a=cam]{display:none}
${G} .nar.tch .hud-btns{top:5.1em;bottom:auto}
${G} .nar.tch .hud-split,${G} .nar.tch .hud-toast{top:9.4em}
@media (pointer:coarse){${G} .pt-ui{font-size:max(clamp(10px,1.6cqw,18px),calc(11px*var(--tk,1)))}${G} .pt-b,${G} .tab,${G} .tb.sm,${G} .pcb{min-height:calc(44px*var(--tk,1));min-width:calc(44px*var(--tk,1))}${G} button.sw{width:calc(40px*var(--tk,1));height:calc(40px*var(--tk,1));position:relative}${G} button.sw::after{content:"";position:absolute;inset:-4px;border-radius:50%}${G} input[type=range]{height:calc(44px*var(--tk,1))}${G} .edit-top input[type=text]{min-height:calc(44px*var(--tk,1));box-sizing:border-box}}
@media (pointer:coarse){@container (max-width:620px){${G} .pt-ui{font-size:max(clamp(11px,3.3cqw,14px),calc(11px*var(--tk,1)))}}}
${G} .tch:not(.nar) .hud-spd{left:50%;right:auto;transform:translateX(-50%);bottom:.8em}
${G} .tch:not(.nar) .hud-btns{left:50%;transform:translateX(-50%);top:3.5em;bottom:auto;flex-wrap:nowrap}
${G} .tch:not(.nar) .hud-split,${G} .tch:not(.nar) .hud-toast{top:8.2em}
${G} .tch:not(.nar) .hud-rank{top:10.6em}
${G} .pt-ui:not(.nar) .tb.sm{top:5em!important}
@media (pointer:coarse){${G} .pt-ui:not(.nar) .sel{top:max(3.4em,calc(44px*var(--tk,1) + 1.3em))}${G} .pt-ui:not(.nar) .panel>.row:last-child{position:sticky;bottom:-1.2em;margin:.6em -1.4em -1.2em;padding:.7em 1.4em 1.2em;background:rgba(16,18,26,.98);border-top:1px solid var(--ln);z-index:1}}
${G} input.in{font:inherit;color:var(--tx);background:#0a0b10;border:1px solid var(--ln);border-radius:.55em;padding:.42em .7em;box-sizing:border-box}
${G} .sw{width:2.1em;height:2.1em;border-radius:50%;border:2px solid rgba(255,255,255,.18);cursor:pointer;padding:0}
${G} .sw.on{outline:.16em solid var(--ac);outline-offset:.1em}
${G} .kv{display:grid;grid-template-columns:auto 1fr;gap:.35em 1em;align-items:center}
${G} .kv>span:nth-child(odd){color:var(--tx2)}
${G} kbd{display:inline-block;background:#0a0b10;border:1px solid var(--ln);border-bottom-width:2px;border-radius:.35em;padding:.05em .45em;font-family:inherit;font-weight:700;margin:0 .1em}
${G} input[type=range]{accent-color:#ff5a4f;width:10em}
${G} .pl-row{display:flex;justify-content:space-between;gap:1em;padding:.28em .5em;border-bottom:1px solid rgba(255,255,255,.07);align-items:center}
${G} .pl-row i{display:inline-block;width:.8em;height:.8em;border-radius:50%;margin-right:.5em}
${G} .pl-row.me{background:rgba(255,90,79,.22);border-radius:.45em}
${G} .tt{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:var(--pn);border:1px solid var(--ln);border-radius:.6em;padding:.5em 1em;font-weight:700;pointer-events:none}
`;
const CAR_COLS = ['#ff5a4f', '#18b7a7', '#3d7bff', '#f2f2f2', '#2b2f3c', '#ffb02e', '#8e5cf0', '#62c24f'];
const ACC_COLS = ['#f4f1ea', '#1c2030', '#18b7a7', '#ff5a4f', '#ffb02e', '#3d7bff', '#8e5cf0', '#62c24f'];
const RIVALS = [['Nova', '#ff5fb0'], ['Kestrel', '#35d684'], ['Ember', '#ff9a2e'], ['Orbit', '#a56bff'], ['Glacier', '#5fd7ff'], ['Dune', '#e8c15a'], ['Mamba', '#c6ff4d']];
const NETCOL = ['#ffd23a', '#e5322d', '#2f7bff', '#35c46a', '#ff7a1a', '#9b5cf0', '#5fd7ff', '#ff5fb0'];
const FLAG = '<svg viewBox="0 0 24 24"><path d="M5 2v20h2.4v-8H20l-3-5.5L20 3H7.4V2z" fill="#ff5a4f"/></svg>';
const LOGO = `<svg class="logo" translate="no" viewBox="0 0 520 170" xmlns="http://www.w3.org/2000/svg"><g font-family="'Segoe UI Variable Display','Segoe UI',system-ui,Arial,sans-serif" font-weight="900" font-size="108"><text x="18" y="104" fill="#ffffff" textLength="236" lengthAdjust="spacingAndGlyphs">LOW</text><text x="282" y="104" fill="#ff5a4f" textLength="212" lengthAdjust="spacingAndGlyphs">LAP</text></g><path d="M22 138C150 150 330 150 440 134S514 110 506 86" fill="none" stroke="#26cdb7" stroke-width="8" stroke-linecap="round"/><circle cx="506" cy="84" r="9" fill="#26cdb7"/></svg>`;
const MEDN = ['', 'Bronze', 'Silver', 'Gold', 'Author'], MEDC = ['', 'b', 's', 'g', 'a'];
const SEAS = ['Coast', 'City', 'Canyon'];
const GHM = ['Ghost: best', 'Ghost: author', 'Ghost: both', 'Ghost: off'];
const okT = v => typeof v === 'number' && isFinite(v) && v > 0 && v < 36e5;
const BADK = { __proto__: 1, constructor: 1, prototype: 1 };
function cleanSave(sv) {
  const o = sv && typeof sv === 'object' && !Array.isArray(sv) ? sv : {};
  const map = (v, f) => { const r = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).slice(0, 400).forEach(k => { if (k.length < 40 && !BADK[k]) { const x = f(v[k]); if (x !== undefined) r[k] = x; } }); return r; };
  const P = {
    best: map(o.best, v => okT(v) ? Math.round(v) : undefined),
    med: map(o.med, v => Number.isInteger(v) && v >= 1 && v <= 4 ? v : undefined),
    lb: map(o.lb, v => Array.isArray(v) ? v.filter(e => e && okT(e.t)).slice(0, 10).map(e => ({ t: Math.round(e.t), d: Number.isFinite(+e.d) ? +e.d : 0 })) : undefined),
    split: map(o.split, v => Array.isArray(v) && v.length <= 64 && v.every(okT) ? v.map(Math.round) : undefined),
    custom: (Array.isArray(o.custom) ? o.custom : []).filter(c => c && typeof c.id === 'string' && c.id.length < 40 && !BADK[c.id] && typeof c.code === 'string' && c.code.length < 20000 && decodeTrack(c.code)).slice(0, 200).map(c => ({ id: c.id, name: String(c.name || '').slice(0, 30), code: c.code, sc: typeof c.sc === 'string' && /^[2-9A-HJ-NP-Z]{6}$/.test(c.sc) ? c.sc : undefined })),
    played: Number.isFinite(+o.played) && +o.played >= 0 ? Math.min(1e9, Math.floor(+o.played)) : 0,
    wipe: Number.isFinite(+o.wipe) && +o.wipe > 0 ? Math.floor(+o.wipe) : 0,
    set: o.set && typeof o.set === 'object' && !Array.isArray(o.set) ? o.set : {},
    draft: null
  };
  const d = o.draft;
  if (d && typeof d === 'object' && Array.isArray(d.pieces) && d.pieces.length <= 600 && d.pieces.every(q => Array.isArray(q) && q.length === 5 && q.every(Number.isInteger) && PIECES[q[0]] && Math.abs(q[1]) <= 120 && Math.abs(q[2]) <= 120 && q[3] >= 0 && q[3] <= 40 && q[4] >= 0 && q[4] <= 3)) P.draft = { id: typeof d.id === 'string' && d.id.length < 40 ? d.id : null, name: String(d.name || 'My track').slice(0, 30), season: clamp(d.season | 0, 0, 2), pieces: d.pieces.map(q => q.slice()), dn: d.dn === 1 ? 1 : 0 };
  const s = P.set, num = (v, a, b, def) => Number.isFinite(+v) ? clamp(+v, a, b) : def;
  P.set = { cam: num(s.cam, 0, 2, 0) | 0, kmh: s.kmh === 0 ? 0 : 1, sfx: num(s.sfx, 0, 1, 1), music: num(s.music, 0, 1, 0.5), shadow: s.shadow === 0 ? 0 : 1, gm: num(s.gm, 0, 3, 0) | 0, c1: num(s.c1, 0, CAR_COLS.length - 1, 0) | 0, c2: num(s.c2, 0, ACC_COLS.length - 1, 0) | 0, touch: ['auto', 'on', 'off'].includes(s.touch) ? s.touch : 'auto', tags: s.tags === 0 ? 0 : 1, mins: [3, 5, 10].includes(s.mins) ? s.mins : 5 };
  return P;
}
const AUTH = new Map();
function authorJob(track, T) {
  const car = Car(T); car.reset(T.start.p, T.start.q);
  const b = Bot(T, car, track.ask), a = [];
  const J = { track, done: false, res: null, n: 0, cp: 0, split: [] };
  const push = () => a.push(car.p[0], car.p[1], car.p[2], car.q[0], car.q[1], car.q[2], car.q[3], Math.min(1, car.spd / 100));
  push();
  J.step = ms => {
    const end = performance.now() + ms;
    while (!J.done && performance.now() < end) {
      for (let k = 0; k < 60 && !J.done; k++) {
        car.step(b.input(DT), DT); J.n++;
        for (let i = 0; i < car.events.length; i++) {
          const ev = car.events[i], t = (J.n - 1 + ev.f) * DT * 1000;
          if (ev.g.kind === 'cp' && ev.g.idx === J.cp) { J.cp++; J.split.push(Math.round(t)); }
          else if (ev.g.kind === 'fin' && J.cp >= T.cps.length) { J.done = true; J.res = { t: Math.round(t), n: 0, a: null, split: J.split }; }
        }
        car.events.length = 0;
        if (!(J.n & 3)) push();
        if (!J.done && (b.stuck || J.n > 120 * 300)) J.done = true;
      }
    }
    if (J.done && J.res && !J.res.a) { push(); J.res.a = Float32Array.from(a); J.res.n = a.length / 8; }
    return J.done;
  };
  return J;
}
const SIM = { OFFICIAL, PIECES, DEF, compileTrack, walk, Car, Bot, encodeTrack, decodeTrack, castRay, cleanSave, authorJob, medTimes, packGhost, unpackGhost };
function run(root, wrap, api, V) {
  const { THREE, renderer, canvas, w, h } = V;
  wrap.style.width = canvas.style.width; wrap.style.aspectRatio = canvas.style.aspectRatio;
  canvas.style.width = '100%'; canvas.style.height = '100%'; wrap.append(canvas);
  const narrow = h > w;
  fitPR(api, V);
  const view = makeView(THREE, renderer, canvas, w, h, narrow);
  const tr = (s, o) => window.gpI18n ? gpI18n.t(s, o) : o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s;
  const P = cleanSave(api.load());
  const prefs = P.set;
  let saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => api.save(P), 250); };
  const audio = makeAudio(api, prefs);
  const ui = document.createElement('div'); ui.className = narrow ? 'pt-ui nar' : 'pt-ui'; wrap.append(ui);
  let tkT = 0, tkV = 0;
  const tkSet = () => { const k = wrap.offsetWidth ? wrap.getBoundingClientRect().width / wrap.offsetWidth : 1, v = COARSE ? Math.round(Math.min(1.45, Math.max(1, 1 / (k || 1))) * 100) / 100 : 1; if (v !== tkV) { tkV = v; ui.style.setProperty('--tk', v); } };
  tkSet();
  ui.innerHTML = `<div class="hud" hidden>
<div class="hud-time"><div class="cur" data-k="cur">00:00.000</div><div class="rw"><span>Best</span><b data-k="rec">--:--.---</b><span class="dl" data-k="dif"></span></div></div>
<div class="hud-cp">${FLAG}<span data-k="cp">0/0</span></div><div class="hud-spd"><b data-k="spd">0</b><small data-k="unit">km/h</small><i><u data-k="sbar"></u></i></div>
<div class="hud-split" data-k="split"></div><div class="hud-rank" data-k="rank"></div><div class="hud-clock" data-k="clock" hidden></div><div class="hud-msg" data-k="msg"></div><div class="hud-toast" data-k="toast"></div>
<div class="hud-btns"><button class="pt-b sm" data-a="exit">Exit</button><button class="pt-b sm" data-a="restart">Restart</button><button class="pt-b sm" data-a="cpr">Checkpoint</button><button class="pt-b sm" data-a="cam">Camera</button></div></div>
<div class="tc" hidden><button class="tb sm" data-t="cam" aria-label="Camera" style="left:.6em;top:4.4em"><svg viewBox="0 0 24 24"><path d="M3 7h12a2 2 0 0 1 2 2v1.5l4-2.5v8l-4-2.5V15a2 2 0 0 1-2 2H3z"/></svg></button><button class="tb sm" data-t="rst" aria-label="Back to checkpoint" style="right:.6em;top:4.4em"><svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 1-6.6 9.4l2-.7A5 5 0 1 0 12 7v3L7 6l5-4z"/></svg></button><button class="tb" data-t="lf" aria-label="Steer left" style="left:.8em;bottom:1.6em"><svg viewBox="0 0 24 24"><path d="M4 12l15-9v18z"/></svg></button><button class="tb" data-t="rt" aria-label="Steer right" style="left:8.2em;bottom:1.6em"><svg viewBox="0 0 24 24"><path d="M20 12L5 3v18z"/></svg></button><button class="tb gas" data-t="up" aria-label="Accelerate" style="right:.8em;bottom:1.6em"><svg viewBox="0 0 24 24"><path d="M12 4l9 15H3z"/></svg></button><button class="tb" data-t="dn" aria-label="Brake" style="right:8.2em;bottom:1.6em"><svg viewBox="0 0 24 24"><path d="M12 20L3 5h18z"/></svg></button></div>
<div class="scr" data-k="scr"></div><div class="edt" data-k="edt" hidden></div><div class="fin" data-k="fin" hidden></div>`;
  const q = s => ui.querySelector(s), hud = q('.hud'), tcEl = q('.tc'), scr = q('[data-k=scr]'), edt = q('[data-k=edt]'), finEl = q('[data-k=fin]');
  const hk = {}; ui.querySelectorAll('.hud [data-k]').forEach(e => { hk[e.dataset.k] = e; });
  const OFFI = OFFICIAL;
  const label = t => t.custom ? t.name : tr(SEAS[t.season]) + ' ' + t.n;
  const trackList = () => OFFI.concat(P.custom.map(c => customTrack(c)).filter(Boolean));
  function customTrack(c) {
    const d = decodeTrack(c.code); if (!d) return null;
    return { id: c.id, name: c.name || d.name || tr('Custom track'), season: d.season, custom: true, tr: { name: c.name || d.name, season: d.season, pieces: d.pieces }, code: c.code, sc: c.sc, med: null };
  }
  const trackById = id => trackList().find(t => t.id === id) || OFFI[0];
  const cache = new Map();
  function compiled(track, full) {
    const k = track.id + (track.code || '') + (track.tr.pieces.length) + (full === false ? 'l' : 'f');
    let T = cache.get(k);
    if (!T) { T = compileTrack(track.tr, full === false ? { physics: false } : {}); cache.set(k, T); if (cache.size > 10) cache.delete(cache.keys().next().value); }
    return T;
  }
  let job = null;
  function authorFor(track, start) {
    if (!track.au) return null;
    if (AUTH.has(track.id)) return AUTH.get(track.id);
    if (start !== false && (!job || job.track !== track)) { let T; try { T = compiled(track); } catch (e) { return null; } if (T.ok && T.route) job = authorJob(track, T); }
    return null;
  }
  function jobStep(ms) { if (!job) return; if (job.step(ms)) { AUTH.set(job.track.id, job.res); const t = job.track; job = null; if (R && R.track === t) addGhosts(R); } }
  const thumbs = new Map();
  function thumb(track) {
    const k = track.id + (track.code || '');
    if (thumbs.has(k)) return thumbs.get(k);
    const S = SEASONS[track.tr.season], T = compiled(track, false);
    let pts = [];
    if (T.route && T.route.pts.length) pts = T.route.pts.map(p => [p.p[0], p.p[2]]);
    else T.placed.filter(pl => pl.d.fn).forEach(pl => { const e = pieceEnds(pl); pts.push([e.a[0], e.a[2]], [e.b[0], e.b[2]]); });
    let svg = '';
    if (pts.length > 1) {
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
      const sc = Math.min(140 / Math.max(10, x1 - x0), 84 / Math.max(10, z1 - z0)), ox = 80 - (x0 + x1) / 2 * sc, oz = 50 - (z0 + z1) / 2 * sc;
      const d = pts.filter((p, i) => i % 2 === 0 || i === pts.length - 1).map((p, i) => (i ? 'L' : 'M') + (p[0] * sc + ox).toFixed(1) + ' ' + (p[1] * sc + oz).toFixed(1)).join('');
      const a = pts[0], b = pts[pts.length - 1];
      svg = `<path d="${d}" fill="none" stroke="#14161d" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${(a[0] * sc + ox).toFixed(1)}" cy="${(a[1] * sc + oz).toFixed(1)}" r="5" fill="#35d684"/><circle cx="${(b[0] * sc + ox).toFixed(1)}" cy="${(b[1] * sc + oz).toFixed(1)}" r="5" fill="#ffd23a"/>`;
    }
    const out = `<svg class="th" viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g${track.season}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.sky[1]}"/><stop offset=".62" stop-color="${S.sky[2]}"/><stop offset=".62" stop-color="${S.ground}"/><stop offset="1" stop-color="${S.ground2}"/></linearGradient></defs><rect width="160" height="100" fill="url(#g${track.season})" opacity=".55"/>${svg}</svg>`;
    thumbs.set(k, out); return out;
  }
  const medOf = (track, ms) => !track.med || ms == null ? 0 : ms <= track.med[3] ? 4 : ms <= track.med[2] ? 3 : ms <= track.med[1] ? 2 : ms <= track.med[0] ? 1 : 0;
  const medHtml = m => `<span class="med">${[1, 2, 3, 4].map(k => `<i class="${m >= k ? MEDC[k] : 'n'}"></i>`).join('')}</span>`;
  const nFin = n => n === 1 ? tr('1 track finished') : tr('{n} tracks finished', { n });
  const medCount = () => Object.keys(P.med).reduce((a, k) => a + (OFFI.some(t => t.id === k) ? P.med[k] : 0), 0);
  const ghostKey = id => 'gameplay:low-lap:gh:' + id;
  const loadGhost = id => { try { return unpackGhost(JSON.parse(localStorage.getItem(ghostKey(id)))); } catch (e) { return null; } };
  const saveGhost = (id, g) => { try { localStorage.setItem(ghostKey(id), JSON.stringify(g)); } catch (e) {} };
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 90 ? tr('just now') : s < 5400 ? tr('{n} min ago', { n: Math.round(s / 60) }) : s < 129600 ? tr('{n} h ago', { n: Math.round(s / 3600) }) : tr('{n} d ago', { n: Math.round(s / 86400) }); };
  function addScore(track, ms) {
    const l = P.lb[track.id] || (P.lb[track.id] = []), e = { t: Math.round(ms), d: Date.now() };
    l.push(e); l.sort((a, b) => a.t - b.t); if (l.length > 10) l.length = 10;
    return l.indexOf(e);
  }
  const S = { screen: '', mode: 'menu', sel: OFFI[0].id, tab: 0 };
  let R = null, net = null;
  const toastEl = hk.toast; let toastT = 0;
  function toast(t, ms, col) { toastEl.textContent = t; toastEl.style.color = col || ''; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms || 1600); }
  const setMsg = (t, sm) => { hk.msg.textContent = t || ''; hk.msg.className = 'hud-msg' + (sm ? ' sm' : ''); };
  const medTable = (t, m) => `<div class="mt">${[4, 3, 2, 1].map(k => `<span class="${m >= k ? 'got' : ''}"><i class="${MEDC[k]}"></i>${tr(MEDN[k])}</span><b>${fmtT(t.med[k - 1])}</b>`).join('')}</div>`;
  const T_ = {
    menu() {
      return `${LOGO}<div class="menu"><button class="pt-b pri" data-a="play">Play</button><button class="pt-b" data-a="online">Online</button><button class="pt-b" data-a="editor">Track editor</button><button class="pt-b" data-a="garage">Garage</button><button class="pt-b" data-a="settings">Settings</button><button class="pt-b" data-a="help">How to play</button></div><div class="sub">${tr('{n} / {m} medals', { n: medCount(), m: OFFI.length * 4 })} &middot; ${nFin(Object.keys(P.best).filter(k => OFFI.some(t => t.id === k)).length)}</div>`;
    },
    select() {
      const list = trackList(), tabs = ['Coast', 'City', 'Canyon', 'Custom'], online = S.mode === 'net';
      const cur = list.filter(t => S.tab === 3 ? t.custom : (!t.custom && t.season === S.tab));
      if (!cur.find(t => t.id === S.sel)) S.sel = cur.length ? cur[0].id : S.sel;
      const sel = cur.find(t => t.id === S.sel);
      if (sel && !online) authorFor(sel);
      const cards = cur.map(t => { const m = P.med[t.id] || 0, b = P.best[t.id]; return `<button class="card${t.id === S.sel ? ' on' : ''}" data-a="pick" data-id="${esc(t.id)}">${thumb(t)}<b translate="no">${esc(label(t))}</b><small><span translate="no">${t.custom ? '' : esc(tr(t.name))}</span>${t.med ? medHtml(m) : ''}</small><small><span>${t.custom ? tr('Custom') : '<span class="st">' + '&#9733;'.repeat(t.diff) + '</span>'}</span><span>${b ? fmtT(b) : '--:--.---'}</span></small></button>`; }).join('') || `<div class="sub" style="grid-column:1/-1;padding:2em">No custom tracks yet. Build one in the track editor or paste a track code.<br><br><button class="pt-b pri" data-a="imp">Import a track</button></div>`;
      let side = '';
      if (sel) {
        const b = P.best[sel.id], m = P.med[sel.id] || 0, lb = P.lb[sel.id] || [];
        side = `<div class="panel"><h2 translate="no">${esc(label(sel))}</h2>${sel.custom ? '' : `<div class="sub" style="text-align:left;margin:-.4em 0 .6em" translate="no">${esc(tr(sel.name))}</div>`}${sel.med ? medTable(sel, m) : ''}<div class="kv" style="margin-top:.6em"><span>Your best</span><b>${b ? fmtT(b) : tr('No time yet')}</b><span>Pieces</span><b>${sel.tr.pieces.length}</b></div>
${online ? `<h3>Session</h3><div class="row"><button class="pt-b sm" data-a="mins">${tr('{n} minutes', { n: prefs.mins })}</button></div>` : `<h3>Your times</h3><table class="lb">${lb.length ? lb.map((e, i) => `<tr class="${e.t === b ? 'me' : ''}"><td>${i + 1}</td><td class="t">${fmtT(e.t)}</td><td>${e.d ? ago(e.d) : ''}</td></tr>`).join('') : `<tr><td>No times yet.</td></tr>`}</table><h3>Options</h3><div class="row"><button class="pt-b sm" data-a="gm">${tr(GHM[prefs.gm])}</button></div>`}
<div class="row" style="margin-top:.8em"><button class="pt-b go" data-a="${online ? 'nstart' : 'race'}">${online ? tr('Start session') : tr('Race')}</button>${sel.custom ? `<button class="pt-b sm" data-a="exp" data-id="${esc(sel.id)}">Share</button><button class="pt-b sm" data-a="ed" data-id="${esc(sel.id)}">Edit</button><button class="pt-b sm red" data-a="del" data-id="${esc(sel.id)}">Delete</button>` : ''}</div></div>`;
      }
      return `<div class="bar"><button class="pt-b sm" data-a="${online ? 'nlobby' : 'menu'}">${online ? tr('Lobby') : tr('Back')}</button><div class="tabs">${tabs.map((n, i) => `<button class="tab${S.tab === i ? ' on' : ''}" data-a="tab" data-i="${i}">${tr(n)}</button>`).join('')}</div>${S.tab === 3 ? '<button class="pt-b sm" data-a="imp">Import</button>' : ''}</div><div class="sel"><div class="grid">${cards}</div><div class="side">${side}</div></div>`;
    },
    garage() {
      return `<div class="bar"><button class="pt-b sm" data-a="menu">Back</button></div><div class="panel" style="margin-left:auto;margin-right:3%"><h2>Garage</h2><h3>Body</h3><div class="row">${CAR_COLS.map((c, i) => `<button class="sw${prefs.c1 === i ? ' on' : ''}" data-a="c1" data-i="${i}" aria-label="${tr('Colour')} ${i + 1}" style="background:${c}"></button>`).join('')}</div><h3>Stripes and wings</h3><div class="row">${ACC_COLS.map((c, i) => `<button class="sw${prefs.c2 === i ? ' on' : ''}" data-a="c2" data-i="${i}" aria-label="${tr('Colour')} ${i + 1}" style="background:${c}"></button>`).join('')}</div><div class="row" style="margin-top:.8em"><button class="pt-b sm" data-a="rnd">Random</button><button class="pt-b sm" data-a="dflt">Default</button></div></div>`;
    },
    settings() {
      const on = k => prefs[k] ? 'on' : '';
      return `<div class="panel" style="min-width:min(26em,90%)"><h2>Settings</h2><div class="kv"><span>Camera</span><span class="row"><button class="pt-b sm" data-a="s-cam">${tr(['Chase', 'Far', 'Hood'][prefs.cam])}</button></span><span>Speed unit</span><span class="row"><button class="pt-b sm" data-a="s-unit">${prefs.kmh ? 'km/h' : 'mph'}</button></span><span>Sound effects</span><input type="range" min="0" max="1" step=".05" value="${prefs.sfx}" data-k="sfx" aria-label="${tr('Sound effects')}"><span>Music</span><input type="range" min="0" max="1" step=".05" value="${prefs.music}" data-k="music" aria-label="${tr('Music')}"><span>Shadows</span><span class="row"><button class="pt-b sm ${on('shadow')}" data-a="s-shadow">${tr(prefs.shadow ? 'On' : 'Off')}</button></span><span>Ghost</span><span class="row"><button class="pt-b sm" data-a="s-gm">${tr(GHM[prefs.gm])}</button></span><span>Name tags</span><span class="row"><button class="pt-b sm ${on('tags')}" data-a="s-tags">${tr(prefs.tags ? 'On' : 'Off')}</button></span><span>Touch controls</span><span class="row"><button class="pt-b sm" data-a="s-touch">${tr(prefs.touch === 'auto' ? 'Auto' : prefs.touch === 'on' ? 'Always' : 'Never')}</button></span></div><div class="row" style="margin-top:1em"><button class="pt-b" data-a="menu">Back</button><button class="pt-b sm red" data-a="wipe">Reset progress</button></div></div>`;
    },
    help() {
      const tch = `<span>Touch</span><span>${tr('Steer with the arrows on the left, gas and brake on the right. The top buttons change the camera and take you back to the checkpoint.')}</span>`;
      return `<div class="panel" style="max-width:min(50em,94%)"><h2>How to play</h2><div class="kv">${touchOn() ? tch : ''}<span>Drive</span><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>&#8593;</kbd><kbd>&#8592;</kbd><kbd>&#8595;</kbd><kbd>&#8594;</kbd> &middot; ${tr('gamepad: triggers and stick')}</span><span>Handbrake</span><span><kbd>Space</kbd></span><span>Back to checkpoint</span><span><kbd>R</kbd> &middot; ${tr('gamepad')} B</span><span>Restart</span><span><kbd>Enter</kbd> / <kbd>Backspace</kbd> &middot; ${tr('gamepad')} Y</span><span>Camera</span><span><kbd>C</kbd></span><span>Ghost</span><span><kbd>G</kbd></span><span>In the air</span><span>${tr('up and down tilt the car, left and right turn it. Land on all four wheels to keep your speed.')}</span>${touchOn() ? '' : tch}</div><div class="sub" style="text-align:left;margin-top:.8em;max-width:none">Drive through every checkpoint in order, then cross the finish line. Yellow boost pads add speed, loops and wall rides need speed. Beat the bronze, silver, gold and author times, race your best run as a ghost, build your own tracks in the editor and share them with a code. Online, everyone drives the same track at the same time as ghosts: the best time when the clock runs out wins.</div><div class="row" style="margin-top:1em"><button class="pt-b" data-a="menu">Back</button></div></div>`;
    }
  };
  function show(name, arg) {
    S.screen = name; scr.className = 'scr' + (name === 'menu' ? ' mn' : ' blur');
    scr.innerHTML = name ? T_[name](arg) : '';
    syncTouch();
  }
  const hideScr = () => { S.screen = ''; scr.innerHTML = ''; scr.className = 'scr'; syncTouch(); };
  function panel(html) { S.screen = 'panel'; scr.className = 'scr blur'; scr.innerHTML = `<div class="panel">${html}</div>`; syncTouch(); }
  const pressed = { up: 0, dn: 0, lf: 0, rt: 0 };
  const touchOn = () => prefs.touch === 'on' || (prefs.touch === 'auto' && COARSE);
  function syncTouch() { tcEl.hidden = !(touchOn() && S.mode === 'race' && !S.screen && R && !R.watch && R.st !== 'fin'); ui.classList.toggle('tch', !tcEl.hidden); }
  tcEl.querySelectorAll('.tb').forEach(b => {
    const t = b.dataset.t, key = { up: 'up', dn: 'dn', lf: 'lf', rt: 'rt' }[t];
    const dn = e => { e.preventDefault(); audio.wake(); try { b.setPointerCapture(e.pointerId); } catch (x) {} if (key) { pressed[key] = 1; b.classList.add('on'); } else if (t === 'cam') cycleCam(); else if (t === 'rst') resetCp(); };
    const upf = () => { if (key) { pressed[key] = 0; b.classList.remove('on'); } };
    b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', upf); b.addEventListener('pointercancel', upf); b.addEventListener('lostpointercapture', upf);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  const KEYS = api.keys, SYN = new Set();
  const padDrive = () => !!R && !R.watch && (S.mode === 'race' || (S.mode === 'edit' && !!E && E.testing));
  const kd = c => KEYS.has(c) && !(SYN.has(c) && padDrive());
  api.on(window, 'keydown', e => { if (e.gpSyn) SYN.add(e.code); else SYN.delete(e.code); }, true);
  api.on(window, 'keyup', e => SYN.delete(e.code), true);
  const IN = { up: 0, dn: 0, st: 0, hb: 0, analog: false }, PAD = { on: false, up: 0, dn: 0, st: 0, hb: 0, b: [] };
  function readPad() {
    PAD.on = false;
    let gp = null;
    try { const l = navigator.getGamepads ? navigator.getGamepads() : null; if (l) for (let i = 0; i < l.length; i++) if (l[i] && l[i].connected) { gp = l[i]; break; } } catch (e) {}
    if (!gp) return;
    const bt = i => { const x = gp.buttons[i]; return x ? (typeof x === 'object' ? (x.pressed ? Math.max(0.5, x.value || 1) : x.value || 0) : x) : 0; };
    const ax = gp.axes[0] || 0, dz = 0.15;
    PAD.on = true; PAD.up = Math.max(bt(7), bt(0)); PAD.dn = Math.max(bt(6), bt(2)); PAD.st = Math.abs(ax) < dz ? 0 : Math.sign(ax) * (Math.abs(ax) - dz) / (1 - dz);
    if (bt(14) > 0.5) PAD.st = -1; if (bt(15) > 0.5) PAD.st = 1;
    PAD.hb = bt(5) > 0.5 ? 1 : 0;
    const prev = PAD.b; PAD.b = [bt(1) > 0.5, bt(3) > 0.5, bt(9) > 0.5, bt(4) > 0.5];
    if (S.mode === 'race' && R && !R.watch) {
      if (PAD.b[0] && !prev[0]) resetCp();
      if ((PAD.b[1] && !prev[1]) || (PAD.b[2] && !prev[2] && R.st === 'fin')) restartRace();
      if (PAD.b[3] && !prev[3]) cycleCam();
    }
  }
  function readInput() {
    const up = kd('KeyW') || kd('ArrowUp') || pressed.up, dn = kd('KeyS') || kd('ArrowDown') || pressed.dn, l = kd('KeyA') || kd('ArrowLeft') || pressed.lf, r = kd('KeyD') || kd('ArrowRight') || pressed.rt;
    IN.up = up ? 1 : 0; IN.dn = dn ? 1 : 0; IN.st = (r ? 1 : 0) - (l ? 1 : 0); IN.hb = kd('Space') ? 1 : 0; IN.analog = false;
    if (PAD.on) {
      if (PAD.up > IN.up) IN.up = PAD.up; if (PAD.dn > IN.dn) IN.dn = PAD.dn;
      if (!IN.st && PAD.st) { IN.st = PAD.st; IN.analog = true; }
      if (PAD.hb) IN.hb = 1;
    }
    return IN;
  }
  function cycleCam() { prefs.cam = (prefs.cam + 1) % 3; view.C.mode = prefs.cam; toast(tr(['Chase camera', 'Far camera', 'Hood camera'][prefs.cam]), 900); save(); }
  function applyPrefs() {
    view.C.mode = prefs.cam;
    renderer.shadowMap.enabled = !!prefs.shadow;
    view.scene.traverse(o => { if (o.isMesh && o.material.isMeshLambertMaterial) o.material.needsUpdate = true; });
    audio.music(S.mode === 'menu' || S.mode === 'edit' || S.mode === 'net');
    syncTouch();
  }
  function handleClick(e) {
    const b = e.target.closest('[data-a]');
    if (!b || !ui.contains(b)) return;
    audio.wake();
    const a = b.dataset.a, id = b.dataset.id;
    audio.play('tap');
    switch (a) {
      case 'menu': goMenu(); break;
      case 'play': S.mode = 'menu'; show('select'); break;
      case 'online': goOnline(); break;
      case 'editor': openEditor(); break;
      case 'garage': show('garage'); break;
      case 'settings': show('settings'); break;
      case 'help': show('help'); break;
      case 'tab': S.tab = +b.dataset.i; show('select'); break;
      case 'pick': S.sel = id; show('select'); break;
      case 'gm': case 's-gm': prefs.gm = (prefs.gm + 1) % 4; save(); show(a === 'gm' ? 'select' : 'settings'); break;
      case 'mins': prefs.mins = { 3: 5, 5: 10, 10: 3 }[prefs.mins] || 5; save(); show('select'); break;
      case 'race': startRace(trackById(S.sel), { kind: 'solo' }); break;
      case 'c1': prefs.c1 = +b.dataset.i; save(); show('garage'); restyleCar(); break;
      case 'c2': prefs.c2 = +b.dataset.i; save(); show('garage'); restyleCar(); break;
      case 'rnd': prefs.c1 = (Math.random() * CAR_COLS.length) | 0; prefs.c2 = (Math.random() * ACC_COLS.length) | 0; save(); show('garage'); restyleCar(); break;
      case 'dflt': prefs.c1 = 0; prefs.c2 = 0; save(); show('garage'); restyleCar(); break;
      case 's-cam': prefs.cam = (prefs.cam + 1) % 3; view.C.mode = prefs.cam; save(); show('settings'); break;
      case 's-unit': prefs.kmh = prefs.kmh ? 0 : 1; save(); show('settings'); break;
      case 's-shadow': prefs.shadow = prefs.shadow ? 0 : 1; applyPrefs(); save(); show('settings'); break;
      case 's-tags': prefs.tags = prefs.tags ? 0 : 1; save(); show('settings'); break;
      case 's-touch': prefs.touch = prefs.touch === 'auto' ? 'on' : prefs.touch === 'on' ? 'off' : 'auto'; save(); show('settings'); break;
      case 'wipe': panel(`<h2>Reset progress?</h2><div class="sub">This deletes your times, medals, ghosts and custom tracks on this device. It cannot be undone.</div><div class="row" style="margin-top:1em"><button class="pt-b red" data-a="wipe2">Delete everything</button><button class="pt-b" data-a="settings">Cancel</button></div>`); break;
      case 'wipe2': { OFFI.concat(P.custom).forEach(t => { try { localStorage.removeItem(ghostKey(t.id)); } catch (e) {} }); P.best = {}; P.med = {}; P.lb = {}; P.split = {}; P.custom = []; P.draft = null; P.wipe = Date.now(); E = null; api.save(P); show('menu'); break; }
      case 'exit': exitRace(); break;
      case 'restart': case 'retry': restartRace(); break;
      case 'cpr': resetCp(); break;
      case 'cam': cycleCam(); break;
      case 'watch': watchRun(); break;
      case 'next': nextTrack(); break;
      case 'tracks': exitRace(); break;
      case 'imp': importDialog(); break;
      case 'exp': exportDialog(trackById(id), 'selb'); break;
      case 'selb': show('select'); break;
      case 'del': { const t = trackById(id); panel(`<h2>Delete this track?</h2><div class="sub"><span translate="no">${esc(t.name)}</span> &middot; ${tr('It will be removed from this device.')}</div><div class="row" style="margin-top:1em"><button class="pt-b red" data-a="del2" data-id="${esc(id)}">Delete</button><button class="pt-b" data-a="play">Cancel</button></div>`); break; }
      case 'del2': P.custom = P.custom.filter(c => c.id !== id); delete P.best[id]; delete P.lb[id]; delete P.split[id]; try { localStorage.removeItem(ghostKey(id)); } catch (e) {} save(); S.tab = 3; show('select'); break;
      case 'ed': openEditor(id); break;
      case 'closep': hideScr(); break;
      default: if (netClick(a, b)) break; edClick(a, b, e);
    }
  }
  ui.addEventListener('click', handleClick);
  ui.addEventListener('input', e => {
    const k = e.target.dataset && e.target.dataset.k;
    if (k === 'sfx') { prefs.sfx = +e.target.value; save(); audio.play('tap'); }
    else if (k === 'music') { prefs.music = +e.target.value; save(); }
  });
  ui.addEventListener('keydown', e => { if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) e.stopPropagation(); });
  ui.addEventListener('contextmenu', e => e.preventDefault());
  api.on(window, 'keydown', e => {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
    if (e.gpSyn && padDrive()) return;
    audio.wake();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Backspace'].includes(e.code) && (S.mode === 'race' || S.mode === 'edit')) e.preventDefault();
    if (e.repeat) { if (S.mode === 'edit') edKey(e); return; }
    if (S.mode === 'race' && R) {
      if (R.watch) { if (e.code === 'Space') R.watch.pause = !R.watch.pause; else if (e.code === 'ArrowLeft') R.watch.t = Math.max(0, R.watch.t - 2000); else if (e.code === 'ArrowRight') R.watch.t += 2000; else if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Backspace') endWatch(); return; }
      if (e.code === 'KeyR') resetCp();
      else if (e.code === 'Enter' || e.code === 'Backspace' || e.code === 'Delete') { if (!S.screen) restartRace(); }
      else if (e.code === 'KeyC') cycleCam();
      else if (e.code === 'KeyG') { prefs.gm = (prefs.gm + 1) % 4; save(); toast(tr(GHM[prefs.gm]), 900); addGhosts(R); }
    } else if (S.mode === 'edit') edKey(e);
  });
  const IDLE = { up: 0, dn: 0, st: 0, hb: 0 }, FEED = { up: 0, dn: 0, st: 0, hb: 0, analog: true };
  function dropGhosts(r) { r.gh.forEach(g => g.m.dispose()); r.gh.length = 0; }
  function addGhosts(r) {
    if (!r || r.kind !== 'solo') return;
    dropGhosts(r);
    const gm = prefs.gm, c1 = CAR_COLS[prefs.c1], c2 = ACC_COLS[prefs.c2];
    if (gm === 0 || gm === 2) { const g = r.pbG || (r.pbG = loadGhost(r.track.id)); if (g) r.gh.push({ G: g, m: view.mkCar(c1, c2, true, prefs.tags ? tr('Best') : null, '#ffd23a'), s: 0, sp: [0, 0, 0, 0] }); }
    if (gm === 1 || gm === 2) { const a = authorFor(r.track); if (a && a.a) r.gh.push({ G: a, m: view.mkCar('#2fd3c0', '#f4f4f8', true, prefs.tags ? tr('Author') : null, '#5fe8d6'), s: 0, sp: [0, 0, 0, 0] }); }
  }
  function restyleCar() { if (R && R.kind !== 'online') { R.carM.dispose(); R.carM = view.mkCar(CAR_COLS[prefs.c1], ACC_COLS[prefs.c2], false); } }
  function endRace() {
    const r = R; if (!r) return;
    r.carM.dispose(); dropGhosts(r);
    if (r.peers) r.peers.forEach(p => p.m && p.m.dispose());
    view.clearSkids(); view.C.shake = 0;
    R = null; hud.hidden = true; finEl.hidden = true; finEl.innerHTML = ''; setMsg('');
    hk.rank.innerHTML = ''; hk.split.textContent = ''; hk.clock.hidden = true;
    audio.drive(0, 0, 0, 0, 0, false);
    syncTouch();
  }
  function startRace(track, o) {
    o = o || {};
    endRace();
    let T;
    try { T = compiled(track); } catch (e) { toast(tr('This track cannot be raced'), 2500, '#ff7b74'); return false; }
    if (!T.ok || !T.start || !T.route || !T.route.ok) { toast(tr(T.err || 'This track cannot be raced'), 2500, '#ff7b74'); return false; }
    const demo = o.kind === 'demo';
    S.mode = demo ? (S.mode === 'net' ? 'net' : 'menu') : 'race';
    if (!demo) hideScr();
    view.setTrack(T);
    view.clearSkids();
    const car = Car(T);
    car.reset(T.start.p, T.start.q);
    const r = R = {
      track, T, kind: o.kind || 'solo', opts: o, car, carM: view.mkCar(CAR_COLS[prefs.c1], ACC_COLS[prefs.c2], false), st: 'count', cdT: demo ? 0.01 : (o.cd || 3.2), cdN: 9, acc: 0, nextCp: 0, cpT: [], last: null, rec: [], pi: 0, prog: 0,
      gh: [], pbG: null, pp: car.p.slice(), pq: car.q.slice(), dp: [0, 0, 0], dq: [0, 0, 0, 1], snap: 1, sp: [0, 0, 0, 0], ex: [0, 0, 0, 0], im: 0, fin: null, dif: null, thr: 0, wasAir: 0, boostOn: 0, hitT: 0, rkT: 0, dd: 0, hint: 0, bot: null, resets: 0, feed: o.feed || null, fkb: !!o.kb
    };
    if (demo) r.bot = Bot(T, car, 1.4);
    else addGhosts(r);
    r.rec.push(car.p[0], car.p[1], car.p[2], car.q[0], car.q[1], car.q[2], car.q[3], 0);
    hud.hidden = demo;
    hk.unit.textContent = prefs.kmh ? 'km/h' : 'mph';
    hk.cp.textContent = '0/' + T.cps.length;
    hk.rank.hidden = r.kind !== 'online';
    hud.querySelector('[data-a=restart]').hidden = r.kind === 'online' && !!o.locked;
    view.C.mode = prefs.cam;
    view.smoke.clear(); view.sparks.clear();
    audio.music(false);
    syncTouch();
    stepRace(0);
    return true;
  }
  function restartRace() {
    const r = R; if (!r) return;
    if (r.watch) { endWatch(); return; }
    if (r.kind === 'demo') return;
    if (r.kind === 'online' && (!net || net.st !== 'race')) return;
    const o = Object.assign({}, r.opts, { cd: 1.2 });
    const peers = r.peers;
    if (r.kind === 'online') r.peers = null;
    startRace(r.track, o);
    if (o.kind === 'online' && R) { R.peers = peers; R.net = r.net; hk.rank.hidden = false; }
  }
  function nextTrack() {
    const r = R; if (!r) return;
    const l = r.track.custom ? trackList().filter(t => t.custom) : OFFI, i = l.findIndex(t => t.id === r.track.id), n = l[(i + 1) % l.length];
    S.sel = n.id; S.tab = n.custom ? 3 : n.season; startRace(n, { kind: 'solo' });
  }
  function exitRace() {
    const r = R;
    if (r && r.kind === 'test') { endRace(); openEditor(); return; }
    if (r && r.kind === 'online') { leaveNet(); goMenu(); return; }
    endRace(); S.mode = 'menu'; show('select'); startDemo();
  }
  function goMenu() {
    if (net) leaveNet();
    if (S.mode === 'edit') edLeave();
    S.mode = 'menu';
    if (!R || R.kind !== 'demo') { endRace(); startDemo(); }
    show('menu'); applyPrefs();
  }
  function startDemo() {
    if (S.mode !== 'menu' && S.mode !== 'net') return;
    startRace(OFFI[(Math.random() * OFFI.length) | 0], { kind: 'demo' });
    audio.music(true);
  }
  function resetCp(auto) {
    const r = R; if (!r || r.st !== 'run' || r.watch) return;
    const c = r.car;
    if (r.last) c.reset(r.last.p, r.last.q);
    else if (r.kind === 'online' || r.kind === 'test') c.reset(r.T.start.p, r.T.start.q);
    else { restartRace(); return; }
    for (let k = 0; k < 3; k++) r.pp[k] = c.p[k]; for (let k = 0; k < 4; k++) r.pq[k] = c.q[k];
    r.snap = 1; r.resets++; view.clearSkids();
    audio.play('reset'); if (!auto) toast(tr('Back to checkpoint'), 800);
  }
  function onGate(ev) {
    const r = R, g = ev.g;
    if (r.st !== 'run') return;
    const ms = (r.car.steps - 1 + ev.f) * DT * 1000;
    if (g.kind === 'cp') {
      if (g.idx !== r.nextCp) return;
      r.nextCp++; r.cpT.push(ms);
      r.last = { p: add3(g.p, mul3(g.u, 1.2)), q: qBasis(g.r, g.u, mul3(g.n, -1)) };
      hk.cp.textContent = r.nextCp + '/' + r.T.cps.length;
      const best = r.kind === 'online' ? r.netSplit : P.split[r.track.id], bt = best ? best[g.idx] : null;
      audio.play('cp');
      if (bt != null) { r.dif = ms - bt; splitMsg(r.dif); }
      else toast(fmtT(ms), 1300);
    } else if (g.kind === 'fin') {
      if (r.nextCp >= r.T.cps.length) finish(ms);
      else toast(tr('Missed checkpoint {n}', { n: r.nextCp + 1 }), 1600, '#ff7b74');
    }
  }
  let splitTm = 0;
  function splitMsg(d) {
    hk.split.textContent = fmtD(d); hk.split.style.color = d <= 0 ? '#5ff0d9' : '#ff9a90';
    clearTimeout(splitTm); splitTm = setTimeout(() => { hk.split.textContent = ''; }, 2500);
  }
  function finish(ms) {
    const r = R, t = r.track;
    ms = Math.round(ms);
    r.st = 'fin'; r.fin = ms; r.rec.push(r.car.p[0], r.car.p[1], r.car.p[2], r.car.q[0], r.car.q[1], r.car.q[2], r.car.q[3], Math.min(1, r.car.spd / 100)); r.recFin = Float32Array.from(r.rec);
    audio.play('fin'); setMsg('');
    syncTouch();
    if (r.kind === 'solo') {
      const prev = P.best[t.id], pb = prev == null || ms < prev, med = medOf(t, ms), pm = P.med[t.id] || 0;
      P.played++;
      if (pb) { P.best[t.id] = ms; P.split[t.id] = r.cpT.map(Math.round); saveGhost(t.id, packGhost(r.rec, ms)); r.pbG = null; }
      if (med > pm) P.med[t.id] = med;
      addScore(t, ms);
      const mc = medCount(); if (mc > 0) api.submit(mc);
      if (med > pm) setTimeout(() => audio.play('medal'), 500);
      if (pb && prev != null) setTimeout(() => audio.play('pb'), 300);
      save();
      showFin(r, { pb, prev, med, newMed: med > pm });
    } else if (r.kind === 'online') onlineFinished(ms);
    else showFin(r, {});
  }
  function showFin(r, o) {
    const t = r.track, solo = r.kind === 'solo';
    let body = '';
    if (solo && t.med) {
      const nx = o.med < 4 ? t.med[o.med] : null;
      body = `<div class="row">${medHtml(o.med)}${o.med ? `<b class="mn m${o.med}">${tr(MEDN[o.med] + ' medal')}</b>` : ''}</div>${nx != null ? `<div class="sub">${tr('Next: {m} {t}', { m: tr(MEDN[o.med + 1]), t: fmtT(nx) })} (${fmtD(r.fin - nx)})</div>` : ''}`;
    }
    if (solo && o.prev != null) body += `<div class="row"><span class="sub">${tr('Previous best')} ${fmtT(o.prev)}</span><b style="color:${r.fin - o.prev <= 0 ? '#35d684' : '#ff7b74'}">${fmtD(r.fin - o.prev)}</b></div>`;
    finEl.hidden = false;
    finEl.innerHTML = `<h2 translate="no">${esc(label(t))}</h2><div class="tm">${fmtT(r.fin)}</div>${o.pb && o.prev != null ? `<div class="pbn">${tr('New record')}</div>` : ''}${body}<div class="row"><button class="pt-b go" data-a="retry">Retry</button>${solo ? '<button class="pt-b pri" data-a="next">Next track</button><button class="pt-b" data-a="watch">Watch replay</button>' : ''}<button class="pt-b" data-a="tracks">${tr(r.kind === 'test' ? 'Editor' : 'Tracks')}</button></div>`;
  }
  function watchRun() {
    const r = R; if (!r || !r.recFin || !r.recFin.length) return;
    r.watch = { G: { n: r.recFin.length / 8, a: r.recFin }, t: 0, pause: false, tmp: { p: [0, 0, 0], q: [0, 0, 0, 1], s: 0 }, last: [r.recFin[0], r.recFin[1], r.recFin[2]], v: [0, 0, 0], sp: 0 };
    finEl.hidden = true; r.snap = 1; setMsg(tr('Replay: Space pause, arrows seek, Enter exit'), 1);
    r.gh.forEach(g => { g.m.g.visible = false; });
    syncTouch();
  }
  function endWatch() {
    const r = R; if (!r || !r.watch) return;
    r.watch = null; setMsg(''); finEl.hidden = false;
    r.snap = 1;
  }
  function stepWatch(dt) {
    const r = R, w = r.watch;
    if (!w.pause) w.t += dt * 1000;
    const dur = (w.G.n - 1) / GH * 1000;
    if (w.t > dur + 600) { endWatch(); return; }
    w.t = Math.max(0, w.t);
    ghostAt(w.G, Math.min(w.t, dur), w.tmp);
    const p = w.tmp.p, k = dt > 0.0005 && !w.pause ? 1 / dt : 0;
    w.v[0] = (p[0] - w.last[0]) * k; w.v[1] = (p[1] - w.last[1]) * k; w.v[2] = (p[2] - w.last[2]) * k;
    w.last[0] = p[0]; w.last[1] = p[1]; w.last[2] = p[2];
    w.sp += w.tmp.s * 100 / 0.45 * dt;
    r.sp.fill(w.sp);
    r.carM.set(p, w.tmp.q, 0, r.sp, null);
    view.camFollow(p, w.tmp.q, w.v, dt, 1, r.snap, prefs.cam); r.snap = 0;
    view.followLight(p);
  }
  function updProg(r) {
    const pts = r.T.route && r.T.route.pts; if (!pts) return;
    const c = r.car.p; let bi = r.pi, bd = 1e12;
    for (let i = Math.max(0, r.pi - 4); i < Math.min(pts.length, r.pi + 40); i++) { const p = pts[i].p, dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], l = dx * dx + dy * dy + dz * dz; if (l < bd) { bd = l; bi = i; } }
    r.pi = bi; r.prog = r.fin != null ? 1 : pts[bi].s / r.T.route.total;
  }
  function stepRace(dt) {
    const r = R;
    if (!r) return;
    if (r.watch) { stepWatch(dt); return; }
    const c = r.car;
    if (r.st === 'count') {
      r.cdT -= dt;
      const n = Math.ceil(r.cdT - 0.2);
      if (r.kind !== 'demo' && n !== r.cdN) {
        r.cdN = n;
        if (n >= 1 && n <= 3) { setMsg(String(n)); audio.play('beep'); }
        else if (n <= 0) { setMsg(tr('GO!')); audio.play('go'); setTimeout(() => { if (R === r && r.st !== 'count' && !r.hint) setMsg(''); }, 900); }
      }
      if (n <= 0) { r.st = 'run'; r.acc = 0; }
      return;
    }
    r.acc = Math.min(r.acc + dt, DT * 8);
    const run = r.st === 'run';
    let inp = r.kind === 'demo' || r.feed ? null : run ? readInput() : IDLE;
    r.thr = inp ? inp.up : 1;
    while (r.acc >= DT) {
      r.acc -= DT;
      for (let k = 0; k < 3; k++) r.pp[k] = c.p[k]; for (let k = 0; k < 4; k++) r.pq[k] = c.q[k];
      if (r.kind === 'demo') inp = r.bot.input(DT);
      else if (r.feed) { const f = r.feed, i = c.steps * 4; if (run && i < f.length) { FEED.up = f[i]; FEED.dn = f[i + 1]; FEED.st = f[i + 2]; FEED.hb = f[i + 3]; FEED.analog = !r.fkb; inp = FEED; } else inp = IDLE; r.thr = inp.up; }
      c.step(inp, DT);
      if (c.events.length) { if (r.st === 'run') for (let i = 0; i < c.events.length; i++) { onGate(c.events[i]); if (R !== r) return; } c.events.length = 0; }
      if (r.st === 'run' && !(c.steps & 3)) r.rec.push(c.p[0], c.p[1], c.p[2], c.q[0], c.q[1], c.q[2], c.q[3], Math.min(1, c.spd / 100));
      if (c.impact > r.im) r.im = c.impact;
      if (r.kind === 'demo' && (r.bot.stuck || r.bot.idx >= r.T.route.pts.length - 3)) r.dd += DT;
    }
    if (r.T.route) updProg(r);
    if (c.p[1] < r.T.minY - 45 && r.st === 'run') resetCp(true);
  }
  function wheelData(car, sp, ex) { for (let i = 0; i < 4; i++) { sp[i] = car.wh[i].spin; ex[i] = car.wh[i].ext; } }
  const _gs = { p: [0, 0, 0], q: [0, 0, 0, 1], s: 0, done: false };
  function drawRace(dt) {
    const r = R; if (!r) return;
    const c = r.car, spd = c.spd;
    if (!r.watch) {
      const a = r.st === 'count' ? 1 : clamp(r.acc / DT, 0, 1), p = r.dp, q = r.dq;
      for (let k = 0; k < 3; k++) p[k] = lerp(r.pp[k], c.p[k], a);
      qSlerpTo(r.pq, c.q, a, q);
      wheelData(c, r.sp, r.ex);
      r.carM.set(p, q, c.wh[0].steer, r.sp, r.ex);
      view.camFollow(p, q, c.v, dt, c.grounded, r.snap, prefs.cam); r.snap = 0;
      view.followLight(p);
      effects(r, c, dt, spd);
    }
    const ms = r.st === 'run' ? c.steps * DT * 1000 : r.st === 'fin' ? r.fin : 0;
    for (let i = 0; i < r.gh.length; i++) {
      const g = r.gh[i], G = g.G;
      if (!r.watch && ms <= G.t + 400) {
        ghostAt(G, r.st === 'count' ? 0 : ms, _gs); g.s += _gs.s * 100 / 0.45 * dt; g.sp.fill(g.s);
        g.m.set(_gs.p, _gs.q, 0, g.sp, null); g.m.g.visible = true;
      } else g.m.g.visible = false;
    }
    view.smoke.update(dt, -1.2); view.sparks.update(dt, 14);
    if (r.kind === 'demo') { if (r.dd > 1.2) startDemo(); return; }
    if (r.peers) drawPeers(r, dt);
    hudUpdate(r, c, ms, spd, dt);
    let sk = 0; for (let i = 0; i < 4; i++) if (c.wh[i].g) sk = Math.max(sk, c.wh[i].skid);
    audio.drive(spd, r.thr, sk, c.off > 0 ? 1 : 0, c.grounded ? 0 : 1, !r.watch);
  }
  const _ev = [0, 0, 0], _ev2 = [0, 0, 0], _sp = [0, 0, 0], _B = [0, 0, 0], _Rt = [0, 0, 0];
  const rnd = () => Math.random() - 0.5;
  function effects(r, c, dt, spd) {
    qr(c.q, 1, 0, 0, _Rt); qr(c.q, 0, 0, 1, _B);
    const now = performance.now();
    for (let i = 0; i < 4; i++) {
      const w = c.wh[i];
      view.skid(i, w.p, w.n, _Rt, !!(w.g && w.skid > 0.3));
      if (w.g && w.smoke > 0 && Math.random() < w.smoke * dt * 45) {
        const dirt = w.kd === 0;
        _ev[0] = rnd() * 2; _ev[1] = 0.8 + Math.random(); _ev[2] = rnd() * 2;
        view.smoke.spawn(w.p, _ev, 0.7 + Math.random() * 0.5, 0.6, 2.8, dirt ? DIRT : SMOKE);
      }
    }
    if (r.im > 3.2 && now - r.hitT > 120) {
      r.hitT = now;
      const n = Math.min(10, 3 + (r.im | 0));
      for (let i = 0; i < n; i++) { _ev[0] = rnd() * 12; _ev[1] = Math.random() * 7; _ev[2] = rnd() * 12; view.sparks.spawn(c.p, _ev, 0.35 + Math.random() * 0.3, 0.4, 0.08, SPARK); }
      if (r.wasAir > 0.25 && r.im > 5) audio.play('land', r.im); else audio.play('hit', r.im);
      view.C.shake = Math.min(0.55, view.C.shake + r.im * 0.025);
    }
    r.im = 0;
    r.wasAir = c.grounded ? 0 : r.wasAir + dt;
    if (c.boost > 0.01) {
      if (!r.boostOn) audio.play('boost');
      r.boostOn = 1;
      for (let k = 0; k < 3; k++) _sp[k] = c.p[k] + _B[k] * 2.3;
      for (let k = 0; k < 2; k++) { const f = 14 + Math.random() * 6; _ev2[0] = _B[0] * f + rnd() * 3; _ev2[1] = _B[1] * f + (Math.random() - 0.3) * 3; _ev2[2] = _B[2] * f + rnd() * 3; view.sparks.spawn(_sp, _ev2, 0.3, 0.55, 0.05, FLAME); }
    } else r.boostOn = 0;
    if (c.off > 2.5 && r.st === 'run') { if (!r.hint) { r.hint = 1; setMsg(tr(COARSE ? 'Tap the arrow to get back' : 'Press R to get back'), 1); } } else if (r.hint) { r.hint = 0; if (r.st === 'run') setMsg(''); }
  }
  function hudUpdate(r, c, ms, spd, dt) {
    const best = r.kind === 'online' ? r.netBest : P.best[r.track.id];
    const tx = fmtT(ms);
    if (r.hT !== tx) { r.hT = tx; hk.cur.textContent = tx; }
    const done = r.st === 'fin';
    if (r.hD !== done) { r.hD = done; hk.cur.className = done ? 'cur done' : 'cur'; }
    const bv = best || 0;
    if (r.hB !== bv) { r.hB = bv; hk.rec.textContent = best ? fmtT(best) : '--:--.---'; }
    const dv = r.dif == null ? 1e9 : r.dif;
    if (r.hF !== dv) { r.hF = dv; hk.dif.textContent = r.dif == null ? '' : fmtD(r.dif); hk.dif.className = r.dif == null ? 'dl' : r.dif <= 0 ? 'dl g' : 'dl r'; }
    const s = Math.round(spd * 3.6 * (prefs.kmh ? 1 : 0.621));
    if (r.sv !== s) { r.sv = s; hk.spd.textContent = s; hk.sbar.style.transform = 'scaleX(' + Math.min(1, s / (prefs.kmh ? 320 : 200)).toFixed(3) + ')'; }
    r.rkT -= dt;
    if (r.rkT <= 0 && r.kind === 'online') { r.rkT = 0.25; rankHud(r); }
  }
  let EG = null, edGeos = {}, draftTm = 0, edRO = null;
  const CATCOL = { Road: '#9fb4ff', Curves: '#7ee0a8', Banked: '#5fd7ff', Slopes: '#ffb15f', Jumps: '#ff7b74', Loops: '#d28bff', Walls: '#ffe066', Gates: '#ffffff', Blocks: '#b0b8d0' };
  const edFrom = (id, name, season, pieces, dn) => ({ id, name, dn: dn ? 1 : 0, season, pieces: pieces.map(p => p.slice()), undo: [], redo: [], sel: DEF.st.idx, erase: false, T: null, dirty: true, testing: false, mouse: null, mouseIn: false, occ: new Set(), cam: { t: [0, 0, 0], yaw: 0.7, pitch: 0.85, dist: 120 }, ready: false, hov: null, del: -1, cur: null });
  const edNew = () => edFrom(null, tr('My track'), 0, [[DEF.sa.idx, 0, 0, 0, 0]], 1);
  function edCur() {
    const l = E.pieces[E.pieces.length - 1];
    if (!l) return { cx: 0, cz: 0, lv: 0, r: 0 };
    const e = exitOf(l);
    return { cx: e.cx, cz: e.cz, lv: Math.max(0, e.lv), r: e.dir };
  }
  let E = null;
  function pieceIcon(d) {
    const col = CATCOL[d.cat] || '#fff';
    if (d.custom) return `<svg viewBox="0 0 40 24"><path d="M8 9l12-5 12 5v9l-12 5-12-5z" fill="${col}" opacity=".85"/><path d="M8 9l12 5 12-5M20 14v9" stroke="#0c1230" fill="none" stroke-width="1.4"/></svg>`;
    const pts = [];
    for (let i = 0; i <= 16; i++) { const p = d.fn(i / 16); pts.push([p[0], p[2], p[1]]); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
    const w = Math.max(12, x1 - x0), h = Math.max(12, z1 - z0), sc = Math.min(32 / w, 18 / h), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const path = pts.map((p, i) => (i ? 'L' : 'M') + (20 + (p[0] - cx) * sc).toFixed(1) + ' ' + (12 + (p[1] - cz) * sc).toFixed(1)).join('');
    const up = pts[16][2] - pts[0][2];
    const arrow = Math.abs(up) > 1 ? `<path d="M34 ${up > 0 ? 8 : 16}l3 ${up > 0 ? -4 : 4}l3 ${up > 0 ? 4 : -4}z" fill="${col}"/>` : '';
    const mark = d.gate ? `<circle cx="20" cy="12" r="3" fill="${col}"/>` : '';
    return `<svg viewBox="0 0 40 24"><path d="${path}" fill="none" stroke="#0c1230" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="${col}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${mark}${arrow}</svg>`;
  }
  function edBuildUi() {
    const pal = CATS.map(c => `<h4>${c}</h4><div class="pg">${PIECES.filter(d => d.cat === c).map(d => `<button class="pcb" data-a="e-pick" data-i="${d.idx}" title="${d.name}">${pieceIcon(d)}<span>${d.name}</span></button>`).join('')}</div>`).join('');
    edt.innerHTML = `<div class="edit-top"><button class="pt-b sm" data-a="e-menu">Menu</button><input type="text" data-k="ename" maxlength="30" aria-label="Track name"><button class="pt-b sm" data-a="e-season"></button><button class="pt-b sm" data-a="e-undo">Undo</button><button class="pt-b sm" data-a="e-redo">Redo</button><button class="pt-b sm" data-a="e-erase">Erase</button><button class="pt-b sm" data-a="e-rot">Rotate</button><button class="pt-b sm" data-a="e-lvm">Lower</button><button class="pt-b sm" data-a="e-lvp">Raise</button><button class="pt-b sm go" data-a="e-test">Test drive</button><button class="pt-b sm pri" data-a="e-save">Save</button><button class="pt-b sm" data-a="e-share">Share</button><button class="pt-b sm" data-a="imp">Import</button><button class="pt-b sm red" data-a="e-new">New</button></div><div class="edit-pal">${pal}</div><div class="edit-bot"><span data-k="estat"></span><span data-k="ehint" style="margin-left:auto;opacity:.7;font-weight:600"></span></div>`;
    const nm = edt.querySelector('input[data-k=ename]'), et = edt.querySelector('.edit-top'), eb = edt.querySelector('.edit-bot'), ep = edt.querySelector('.edit-pal');
    if (typeof ResizeObserver === 'function') { edRO = new ResizeObserver(() => { ep.style.top = et.offsetHeight + 'px'; ep.style.bottom = eb.offsetHeight + 'px'; }); edRO.observe(et); edRO.observe(eb); }
    nm.addEventListener('keydown', e => e.stopPropagation());
    nm.addEventListener('input', () => { E.name = nm.value.slice(0, 30); E.dn = 0; edDraft(); });
  }
  function edInit() {
    const TH = V.THREE;
    if (!edt.dataset.ready) { edBuildUi(); edt.dataset.ready = 1; }
    if (!EG) {
      const g = {};
      const N = 26, gp = [];
      for (let i = -N; i <= N + 1; i++) { const o = (i - 0.5) * CELL; gp.push(o, 0, -N * CELL - HALF, o, 0, (N + 1) * CELL - HALF, -N * CELL - HALF, 0, o, (N + 1) * CELL - HALF, 0, o); }
      const gg = view.own(new TH.BufferGeometry()); gg.setAttribute('position', new TH.Float32BufferAttribute(gp, 3));
      g.grid = new TH.LineSegments(gg, view.own(new TH.LineBasicMaterial({ color: 0x0b1030, transparent: true, opacity: 0.22, depthWrite: false })));
      const bx = view.own(new TH.EdgesGeometry(new TH.BoxGeometry(CELL, HU, CELL))); bx.translate(0, HU / 2, 0);
      g.box = new TH.LineSegments(bx, view.own(new TH.LineBasicMaterial({ color: 0xffd23a, depthTest: false, transparent: true })));
      g.box2 = new TH.LineSegments(bx, view.own(new TH.LineBasicMaterial({ color: 0x5fd7ff, depthTest: false, transparent: true, opacity: 0.8 })));
      const st = view.own(new TH.BufferGeometry()); st.setAttribute('position', new TH.Float32BufferAttribute([0, 0, 0, 0, -1, 0], 3));
      g.stem = new TH.LineSegments(st, view.own(new TH.LineBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.6 })));
      g.pm = new TH.Mesh(edGeo(0), view.own(new TH.MeshLambertMaterial({ color: 0x66ff99, emissive: 0x143a22, transparent: true, opacity: 0.62, depthWrite: false, side: TH.DoubleSide })));
      g.dm = new TH.Mesh(edGeo(0), view.own(new TH.MeshLambertMaterial({ color: 0xff4040, emissive: 0x501010, transparent: true, opacity: 0.7, depthWrite: false, side: TH.DoubleSide })));
      g.pm.renderOrder = 5; g.dm.renderOrder = 5; g.box.renderOrder = 6; g.box2.renderOrder = 6;
      g.rc = new TH.Raycaster(); g.v2 = new TH.Vector2();
      g.all = [g.grid, g.box, g.box2, g.stem, g.pm, g.dm];
      g.all.forEach(o => { o.frustumCulled = false; view.scene.add(o); });
      EG = g;
      edBind();
    }
  }
  function edGeo(i) {
    if (edGeos[i]) return edGeos[i];
    const m = localOf(PIECES[i]), g = view.own(new V.THREE.BufferGeometry());
    g.setAttribute('position', new V.THREE.BufferAttribute(m.p, 3)); g.computeVertexNormals();
    return (edGeos[i] = g);
  }
  const edHide = () => { if (EG) EG.all.forEach(o => { o.visible = false; }); };
  const edShow = () => { if (EG) { EG.grid.visible = true; } };
  function edLeave() { edt.hidden = true; edHide(); if (E) E.mouseIn = false; scenerySync(); }
  function scenerySync() { view.cam.up.set(0, 1, 0); }
  function openEditor(id) {
    if (S.mode !== 'edit') endRace();
    if (net) leaveNet();
    hideScr(); hud.hidden = true; finEl.hidden = true; setMsg('');
    S.mode = 'edit';
    if (id) { const c = P.custom.find(x => x.id === id), d = c && decodeTrack(c.code); if (d) E = edFrom(c.id, c.name || d.name, d.season, d.pieces); }
    if (!E) E = P.draft && P.draft.pieces ? edFrom(P.draft.id, P.draft.dn ? tr('My track') : P.draft.name, P.draft.season, P.draft.pieces, P.draft.dn) : edNew();
    edInit();
    E.testing = false; E.cur = edCur(); E.dirty = true; E.mouseIn = false;
    edt.hidden = false; edShow();
    edt.querySelector('input[data-k=ename]').value = E.name;
    view.cam.fov = 55; view.C.fov = 55; view.cam.updateProjectionMatrix(); view.C.init = false; view.C.pinit = false;
    view.clearSkids();
    audio.music(true); audio.drive(0, 0, 0, 0, 0, false);
    syncTouch();
  }
  function edDraft() { clearTimeout(draftTm); draftTm = setTimeout(() => { if (E) { P.draft = { id: E.id, name: E.name, season: E.season, pieces: E.pieces, dn: E.dn }; save(); } }, 400); }
  function edCheck() {
    const T = E.T || compileTrack({ name: E.name, season: E.season, pieces: E.pieces }, { physics: false }), out = [];
    if (!T.starts.length) out.push(tr('Add a start.'));
    if (!T.fins.length) out.push(tr('Add a finish.'));
    if (T.overlap) out.push(tr('Some pieces overlap.'));
    if (T.starts.length && T.fins.length && !T.overlap) {
      if (!T.route || !T.route.ok) out.push(tr('The finish cannot be reached from the start.'));
      else { const lost = T.cps.filter(g => g.order < 0).length; if (lost) out.push(lost === 1 ? tr('A checkpoint is not on the way from the start to the finish.') : tr('{n} checkpoints are not on the way from the start to the finish.', { n: lost })); }
    }
    return out;
  }
  function edRebuild() {
    E.dirty = false;
    const tr0 = { name: E.name, season: E.season, pieces: E.pieces };
    E.T = compileTrack(tr0, { physics: false });
    view.setTrack(E.T, true);
    E.occ = new Set(); E.pieces.forEach(pc => cellsOfPiece(pc).forEach(c => E.occ.add(ckey(c))));
    edDraft();
    const T = E.T, st = edt.querySelector('[data-k=estat]'), bad = edCheck();
    E.ok = !bad.length;
    st.innerHTML = `<span>${(E.pieces.length === 1 ? tr('1 piece') : tr('{n} pieces', { n: E.pieces.length }))}</span><span>${tr('Height {n}', { n: E.cur.lv })}</span>${E.ok ? `<span class="ok">${tr('Ready to race')} &middot; ${Math.round(T.route.total)} m &middot; ${(T.cps.length === 1 ? tr('1 checkpoint') : tr('{n} checkpoints', { n: T.cps.length }))}</span>` : `<span class="bad">${esc(bad[0])}</span>`}`;
    edt.querySelector('[data-a=e-season]').textContent = tr(SEAS[E.season]);
    edt.querySelector('[data-a=e-erase]').classList.toggle('on', E.erase);
    edt.querySelectorAll('.pcb').forEach(b => b.classList.toggle('on', +b.dataset.i === E.sel && !E.erase));
    edt.querySelector('[data-k=ehint]').textContent = tr(COARSE ? 'Tap to place, drag to turn the view, pinch to zoom' : 'Click to place, R rotate, Q/E height, X erase, drag to turn, right-drag to move, wheel to zoom');
  }
  function edValid(pc) {
    const d = PIECES[pc[0]];
    if (pc[3] < 0 || pc[3] > 40 || pc[1] < -120 || pc[1] > 120 || pc[2] < -120 || pc[2] > 120) return tr('Too far away');
    const e = exitOf(pc); if (e.lv < 0) return tr('Too low');
    if (E.pieces.length >= 400) return tr('The track is full (400 pieces)');
    if (d.gate === 'start' && E.pieces.some(p => PIECES[p[0]].gate === 'start')) return tr('Only one start');
    if (d.gate === 'fin' && E.pieces.some(p => PIECES[p[0]].gate === 'fin')) return tr('Only one finish');
    for (const c of cellsOfPiece(pc)) if (E.occ.has(ckey(c))) return tr('This space is taken');
    return '';
  }
  function edPush() { E.undo.push(E.pieces.map(p => p.slice())); if (E.undo.length > 120) E.undo.shift(); E.redo.length = 0; }
  function edPlace(cx, cz, lv, r) {
    if (E.dirty) edRebuild();
    const pc = [E.sel, cx, cz, lv, r & 3], bad = edValid(pc);
    if (bad) { audio.play('err'); toast(bad, 900, '#ff7b74'); return false; }
    edPush(); E.pieces.push(pc);
    const e = exitOf(pc); E.cur = { cx: e.cx, cz: e.cz, lv: e.lv, r: e.dir };
    E.dirty = true; audio.play('place');
    return true;
  }
  function edUndo() { if (!E.undo.length) return; E.redo.push(E.pieces); E.pieces = E.undo.pop(); E.cur = edCur(); E.dirty = true; audio.play('del'); }
  function edRedo() { if (!E.redo.length) return; E.undo.push(E.pieces); E.pieces = E.redo.pop(); E.cur = edCur(); E.dirty = true; audio.play('place'); }
  function edDelete(i) {
    if (i < 0 || i >= E.pieces.length) return;
    edPush(); E.pieces.splice(i, 1); E.cur = edCur(); E.dirty = true; audio.play('del');
  }
  function edTest() {
    if (E.dirty) edRebuild();
    const bad = edCheck();
    if (bad.length) { audio.play('err'); toast(bad[0], 2200, '#ff7b74'); return; }
    const t0 = { name: E.name, season: E.season, pieces: E.pieces.map(p => p.slice()) };
    const track = { id: '__test', name: E.name, season: E.season, custom: true, tr: t0, code: encodeTrack(t0), med: null };
    E.testing = true; edt.hidden = true; edHide();
    if (!startRace(track, { kind: 'test' })) { E.testing = false; edt.hidden = false; edShow(); S.mode = 'edit'; E.dirty = true; view.setTrack(E.T, true); }
  }
  function edSave() {
    if (E.dirty) edRebuild();
    const t0 = { name: E.name, season: E.season, pieces: E.pieces }, code = encodeTrack(t0);
    const id = E.id || 'c' + Date.now().toString(36), e = P.custom.find(x => x.id === id);
    if (e) { if (e.code !== code) { delete P.best[id]; delete P.lb[id]; delete P.split[id]; e.sc = undefined; try { localStorage.removeItem(ghostKey(id)); } catch (x) {} } e.name = E.name; e.code = code; } else P.custom.push({ id, name: E.name, code });
    E.id = id; E.dn = 0; edDraft(); save();
    toast(tr(E.ok ? 'Saved to your custom tracks' : 'Saved. The track is not finished yet.'), 1600, E.ok ? '#35d684' : '#ffd23a'); audio.play('cp');
  }
  const SC_OK = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/, scFmt = c => c.slice(0, 3) + '-' + c.slice(3);
  const acct = () => { const a = window.Ameplay && Ameplay.account; return a && a.enabled && typeof a.rpc === 'function' ? a : null; };
  function exportDialog(t, back) {
    const a = acct(), signed = !!(a && a.signedIn);
    S.expT = t;
    panel(`<h2>Share track</h2><div class="sub" style="text-align:left;margin-bottom:.6em">Copy this code and send it to a friend. They paste it in Import to drive your track.</div><textarea class="code" readonly data-k="code" aria-label="${tr('Track code')}">${esc(t.code)}</textarea><div class="row" style="margin-top:.8em"><button class="pt-b pri" data-a="copy">Copy code</button>${signed ? `<button class="pt-b sm" data-a="short">${t.sc ? tr('Short code: {c}', { c: scFmt(t.sc) }) : tr('Get a short code')}</button>` : ''}<button class="pt-b" data-a="${back || 'closep'}">Close</button></div><div class="sub" data-k="scm" style="text-align:left;margin-top:.4em"></div>`);
    const ta = scr.querySelector('textarea'); ta.addEventListener('keydown', e => e.stopPropagation()); setTimeout(() => ta.select(), 30);
  }
  function shortCode() {
    const t = S.expT, m = scr.querySelector('[data-k=scm]'); if (!t || !m) return;
    if (t.sc) { m.textContent = tr('Short code: {c}', { c: scFmt(t.sc) }); return; }
    m.textContent = tr('Getting a short code...');
    Promise.resolve().then(() => acct().rpc('level_share', { p_game: ID, p_body: t.code })).then(c => {
      const code = typeof c === 'string' ? c : null;
      if (!code || !SC_OK.test(code)) throw new Error('bad');
      t.sc = code; const e = P.custom.find(x => x.id === t.id && x.code === t.code); if (e) { e.sc = code; save(); }
      if (S.expT === t && m.isConnected) { m.innerHTML = `${esc(tr('Short code: {c}', { c: scFmt(code) }))} &middot; ${esc(tr('Friends can type it in Import.'))}`; const b = scr.querySelector('[data-a=short]'); if (b) b.textContent = tr('Short code: {c}', { c: scFmt(code) }); }
    }).catch(() => { if (m.isConnected) m.textContent = tr('Could not get a short code right now. The long code above always works.'); });
  }
  function importDialog() {
    S.impFrom = S.mode;
    panel(`<h2>Import track</h2><div class="sub" style="text-align:left;margin-bottom:.6em">Paste a track code (it starts with LL) or type a 6-letter short code.</div><textarea class="code" data-k="code" placeholder="LL... / ABC234" aria-label="${tr('Track code')}"></textarea><div class="row" style="margin-top:.8em"><button class="pt-b pri" data-a="doimp">Import</button><button class="pt-b" data-a="${S.mode === 'edit' ? 'closep' : 'selb'}">Cancel</button></div>`);
    const ta = scr.querySelector('textarea'); ta.addEventListener('keydown', e => e.stopPropagation()); setTimeout(() => ta.focus(), 30);
  }
  function addImported(dec, sc) {
    let first = null;
    dec.forEach(d => { const code = encodeTrack(d), ex = P.custom.find(c => c.code === code); if (ex) { first = first || ex.id; return; } const id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); P.custom.push({ id, name: (d.name || tr('Imported track')).slice(0, 30), code, sc }); first = first || id; });
    if (P.custom.length > 200) P.custom.splice(0, P.custom.length - 200);
    save(); audio.play('cp');
    toast(dec.length > 1 ? tr('{n} tracks imported', { n: dec.length }) : tr('Track imported'), 1600, '#35d684');
    if (S.impFrom === 'edit') { hideScr(); openEditor(first); }
    else { S.mode = S.mode === 'net' ? 'net' : 'menu'; S.tab = 3; S.sel = first; show('select'); }
  }
  function doImport() {
    const ta = scr.querySelector('textarea'), txt = String(ta ? ta.value : '').slice(0, 200000), list = txt.split(/[\s,;]+/).filter(s => s.slice(0, 2) === 'LL');
    const dec = list.slice(0, 50).map(c => decodeTrack(c)).filter(Boolean);
    if (dec.length) { addImported(dec); return; }
    const raw = txt.trim(), sc = raw.length <= 12 ? raw.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    if (!list.length && SC_OK.test(sc)) {
      if (!acct()) { toast(tr('Short codes need a connection to the site. Ask your friend for the long code.'), 2600, '#ff7b74'); audio.play('err'); return; }
      toast(tr('Looking up {c}...', { c: scFmt(sc) }), 1500);
      Promise.resolve().then(() => acct().rpc('level_get', { p_game: ID, p_code: sc })).then(body => {
        const d = typeof body === 'string' && decodeTrack(body);
        if (!d) { toast(tr('No track has this code'), 1800, '#ff7b74'); audio.play('err'); return; }
        if (S.screen === 'panel') addImported([d], sc);
      }).catch(() => { toast(tr('Could not reach the server. Try again, or ask for the long code.'), 2600, '#ff7b74'); audio.play('err'); });
      return;
    }
    toast(tr(list.length ? 'That track code is damaged' : 'No track code found'), 1800, '#ff7b74'); audio.play('err');
  }
  function edClick(a, b, e) {
    switch (a) {
      case 'copy': { const ta = scr.querySelector('textarea'); if (ta) { ta.select(); const ok = () => toast(tr('Code copied'), 1200, '#35d684'); try { navigator.clipboard.writeText(ta.value).then(ok, () => { document.execCommand('copy'); ok(); }); } catch (x) { try { document.execCommand('copy'); ok(); } catch (y) {} } } return true; }
      case 'doimp': doImport(); return true;
      case 'short': shortCode(); return true;
    }
    if (a.slice(0, 2) !== 'e-' || !E) return false;
    switch (a) {
      case 'e-menu': goMenu(); break;
      case 'e-pick': E.sel = +b.dataset.i; E.erase = false; E.dirty = true; break;
      case 'e-season': edPush(); E.season = (E.season + 1) % 3; E.dirty = true; break;
      case 'e-undo': edUndo(); break;
      case 'e-redo': edRedo(); break;
      case 'e-erase': E.erase = !E.erase; E.dirty = true; break;
      case 'e-rot': E.cur.r = (E.cur.r + 1) & 3; break;
      case 'e-lvm': E.cur.lv = Math.max(0, E.cur.lv - 1); E.dirty = true; break;
      case 'e-lvp': E.cur.lv = Math.min(40, E.cur.lv + 1); E.dirty = true; break;
      case 'e-test': edTest(); break;
      case 'e-save': edSave(); break;
      case 'e-share': { const code = encodeTrack({ name: E.name, season: E.season, pieces: E.pieces }), c = P.custom.find(x => x.id === E.id && x.code === code); exportDialog({ id: E.id, name: E.name, code, sc: c && c.sc }); break; }
      case 'e-new': panel(`<h2>New track?</h2><div class="sub">The current track is replaced. You can still undo it.</div><div class="row" style="margin-top:1em"><button class="pt-b red" data-a="e-new2">New track</button><button class="pt-b" data-a="closep">Cancel</button></div>`); break;
      case 'e-new2': edPush(); E.pieces = [[DEF.sa.idx, 0, 0, 0, 0]]; E.id = null; E.name = tr('My track'); E.dn = 1; edt.querySelector('input[data-k=ename]').value = E.name; E.cur = edCur(); E.dirty = true; E.cam.t = [0, 0, 0]; hideScr(); break;
      default: return false;
    }
    return true;
  }
  function edKey(e) {
    if (!E || E.testing || S.screen) return;
    const k = e.code, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && k === 'KeyZ') { e.shiftKey ? edRedo() : edUndo(); e.preventDefault(); return; }
    if (ctrl && k === 'KeyY') { edRedo(); e.preventDefault(); return; }
    if (ctrl) return;
    switch (k) {
      case 'KeyR': E.cur.r = (E.cur.r + (e.shiftKey ? 3 : 1)) & 3; break;
      case 'KeyQ': case 'PageDown': E.cur.lv = Math.max(0, E.cur.lv - 1); E.dirty = true; break;
      case 'KeyE': case 'PageUp': E.cur.lv = Math.min(40, E.cur.lv + 1); E.dirty = true; break;
      case 'KeyX': E.erase = !E.erase; E.dirty = true; break;
      case 'Delete': case 'Backspace': edDelete(E.del >= 0 ? E.del : E.pieces.length - 1); break;
      case 'Enter': case 'Space': if (!E.erase) edPlace(E.cur.cx, E.cur.cz, E.cur.lv, E.cur.r); break;
      case 'KeyT': edTest(); break;
      case 'BracketLeft': case 'BracketRight': { const n = PIECES.length, d = k === 'BracketLeft' ? -1 : 1; E.sel = (E.sel + d + n) % n; E.erase = false; E.dirty = true; break; }
    }
  }
  function edRay() {
    if (!E.mouse) return null;
    const rc = EG.rc; EG.v2.set(E.mouse[0], E.mouse[1]); rc.setFromCamera(EG.v2, view.cam);
    return rc.ray;
  }
  function edHover() {
    E.hov = null; E.del = -1;
    if (!E.mouseIn) return;
    const ray = edRay(); if (!ray) return;
    const o = ray.origin, d = ray.direction;
    if (E.erase) {
      let bt = 1e9, bi = -1;
      for (let i = 0; i < E.pieces.length; i++) {
        for (const c of cellsOfPiece(E.pieces[i])) {
          const lo = [c[0] * CELL - HALF, c[1] * HU, c[2] * CELL - HALF], hi = [c[0] * CELL + HALF, c[1] * HU + HU + 8, c[2] * CELL + HALF];
          let t0 = 0, t1 = 1e9, ok = true;
          const oo = [o.x, o.y, o.z], dd = [d.x, d.y, d.z];
          for (let k = 0; k < 3; k++) {
            if (Math.abs(dd[k]) < 1e-9) { if (oo[k] < lo[k] || oo[k] > hi[k]) { ok = false; break; } }
            else { let a = (lo[k] - oo[k]) / dd[k], b = (hi[k] - oo[k]) / dd[k]; if (a > b) { const t = a; a = b; b = t; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; } }
          }
          if (ok && t0 < bt) { bt = t0; bi = i; }
        }
      }
      E.del = bi;
      return;
    }
    const y0 = E.cur.lv * HU;
    if (d.y > -1e-4) return;
    const t = (y0 - o.y) / d.y; if (t < 0) return;
    E.hov = { cx: Math.round((o.x + d.x * t) / CELL), cz: Math.round((o.z + d.z * t) / CELL) };
  }
  function edFrame(dt) {
    if (!E || E.testing) return;
    const cm = E.cam, cam = view.cam;
    const ae = document.activeElement, typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
    if (!typing && !S.screen) {
      const sp = cm.dist * 0.9 * dt * (KEYS.has('ShiftLeft') ? 2.2 : 1), fx = -Math.sin(cm.yaw), fz = -Math.cos(cm.yaw), rx = Math.cos(cm.yaw), rz = -Math.sin(cm.yaw);
      const f = (kd('KeyW') || kd('ArrowUp') ? 1 : 0) - (kd('KeyS') || kd('ArrowDown') ? 1 : 0), r = (kd('KeyD') || kd('ArrowRight') ? 1 : 0) - (kd('KeyA') || kd('ArrowLeft') ? 1 : 0);
      cm.t[0] += (fx * f + rx * r) * sp; cm.t[2] += (fz * f + rz * r) * sp;
      if (kd('KeyF')) { const c = E.cur; cm.t[0] += (c.cx * CELL - cm.t[0]) * Math.min(1, dt * 6); cm.t[2] += (c.cz * CELL - cm.t[2]) * Math.min(1, dt * 6); cm.t[1] += (c.lv * HU - cm.t[1]) * Math.min(1, dt * 6); }
    }
    if (E.dirty) edRebuild();
    const cp = Math.cos(cm.pitch);
    cam.position.set(cm.t[0] + cm.dist * cp * Math.sin(cm.yaw), cm.t[1] + cm.dist * Math.sin(cm.pitch), cm.t[2] + cm.dist * cp * Math.cos(cm.yaw));
    cam.up.set(0, 1, 0); cam.lookAt(cm.t[0], cm.t[1], cm.t[2]); cam.updateMatrixWorld();
    view.followLight(cm.t);
    edHover();
    const g = EG, c = E.cur, d = PIECES[E.sel];
    g.grid.visible = true; g.grid.position.set(Math.round(cm.t[0] / CELL) * CELL, GY + 0.06, Math.round(cm.t[2] / CELL) * CELL);
    const hv = E.hov, at = hv || { cx: c.cx, cz: c.cz };
    g.pm.visible = !E.erase; g.dm.visible = E.del >= 0;
    if (!E.erase) {
      const pc = [E.sel, at.cx, at.cz, c.lv, c.r], bad = edValid(pc);
      if (g.pm.geometry !== edGeo(E.sel)) g.pm.geometry = edGeo(E.sel);
      g.pm.position.set(at.cx * CELL, c.lv * HU, at.cz * CELL); g.pm.rotation.y = -c.r * PI / 2;
      g.pm.material.color.set(bad ? 0xff5a5a : 0x66ff99); g.pm.material.emissive.set(bad ? 0x501414 : 0x143a22);
      g.box.visible = true; g.box.position.set(at.cx * CELL, c.lv * HU, at.cz * CELL);
      g.stem.visible = c.lv > 0; g.stem.position.set(at.cx * CELL, c.lv * HU, at.cz * CELL); g.stem.scale.y = c.lv * HU;
      g.box2.visible = !!hv && (hv.cx !== c.cx || hv.cz !== c.cz); g.box2.position.set(c.cx * CELL, c.lv * HU, c.cz * CELL);
    } else {
      g.box.visible = false; g.box2.visible = false; g.stem.visible = false;
      if (E.del >= 0) { const p = E.pieces[E.del]; if (g.dm.geometry !== edGeo(p[0])) g.dm.geometry = edGeo(p[0]); g.dm.position.set(p[1] * CELL, p[3] * HU, p[2] * CELL); g.dm.rotation.y = -p[4] * PI / 2; }
    }
  }
  let edBound = false;
  function edBind() {
    if (edBound) return; edBound = true;
    const ptr = new Map();
    const ndc = e => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1]; };
    const live = () => S.mode === 'edit' && E && !E.testing && !S.screen;
    canvas.addEventListener('contextmenu', e => { if (S.mode === 'edit') e.preventDefault(); });
    canvas.addEventListener('pointerdown', e => {
      if (!live()) return;
      audio.wake(); try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, moved: 0, btn: e.button, shift: e.shiftKey });
      E.mouse = ndc(e); E.mouseIn = true;
    });
    canvas.addEventListener('pointermove', e => {
      if (!live()) return;
      if (e.pointerType === 'mouse' || ptr.size) { E.mouse = ndc(e); E.mouseIn = true; }
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y, cm = E.cam, hh = canvas.clientHeight || 400;
      if (ptr.size >= 2) {
        const o = [...ptr.entries()].find(([k]) => k !== e.pointerId)[1], d0 = Math.hypot(p.x - o.x, p.y - o.y), d1 = Math.hypot(e.clientX - o.x, e.clientY - o.y);
        if (d0 > 8) cm.dist = clamp(cm.dist * d0 / Math.max(8, d1), 25, 700);
        p.moved += 99;
        const k = cm.dist / hh * 1.2;
        cm.t[0] -= (Math.cos(cm.yaw) * dx / 2) * k; cm.t[2] -= (-Math.sin(cm.yaw) * dx / 2) * k;
        cm.t[0] += (-Math.sin(cm.yaw) * dy / 2) * k; cm.t[2] += (-Math.cos(cm.yaw) * dy / 2) * k;
      } else {
        p.moved += Math.abs(dx) + Math.abs(dy);
        if (p.moved >= 6) {
          if (p.btn === 2 || p.shift) {
            const k = cm.dist / hh * 1.2;
            cm.t[0] -= Math.cos(cm.yaw) * dx * k; cm.t[2] += Math.sin(cm.yaw) * dx * k;
            cm.t[0] += -Math.sin(cm.yaw) * dy * k; cm.t[2] += -Math.cos(cm.yaw) * dy * k;
          } else { cm.yaw -= dx * 0.006; cm.pitch = clamp(cm.pitch + dy * 0.006, 0.12, 1.5); }
        }
      }
      p.x = e.clientX; p.y = e.clientY;
    });
    const up = e => {
      const p = ptr.get(e.pointerId); if (!p) return;
      const n = ptr.size; ptr.delete(e.pointerId);
      if (!live() || e.type === 'pointercancel') return;
      if (n === 1 && p.moved < 6 && p.btn === 0 && !p.shift) {
        E.mouse = ndc(e); E.mouseIn = true; edHover();
        if (E.erase) { if (E.del >= 0) edDelete(E.del); }
        else if (E.hov) edPlace(E.hov.cx, E.hov.cz, E.cur.lv, E.cur.r);
      }
      if (e.pointerType !== 'mouse') E.mouseIn = false;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && E) E.mouseIn = false; });
    canvas.addEventListener('wheel', e => {
      if (!live()) return; e.preventDefault();
      if (e.shiftKey) { E.cur.lv = clamp(E.cur.lv + (e.deltaY < 0 ? 1 : -1), 0, 40); E.dirty = true; }
      else E.cam.dist = clamp(E.cam.dist * Math.exp(e.deltaY * 0.0012), 25, 700);
    }, { passive: false });
  }
  let netHooked = false;
  const meId = () => api.net.id;
  const NROOM = { title: 'Low Lap', sizes: [2, 3, 4, 5, 6, 7, 8], defaultSize: 8, min: 2, max: 8 };
  function leaveNet() {
    if (net) { try { api.net.close(); } catch (e) {} }
    net = null;
  }
  function goOnline() {
    if (!api.net) { toast(tr('Online play is not available here'), 2000, '#ff7b74'); return; }
    if (S.mode === 'edit') edLeave();
    S.mode = 'menu';
    if (!R || R.kind !== 'demo') { endRace(); startDemo(); }
    S.mode = 'net'; hideScr(); audio.music(true);
    if (!netHooked) hookNet();
    net = null;
    api.net.room(NROOM).then(r => {
      if (!api.alive) return;
      if (!r) { if (S.mode === 'net') goMenu(); return; }
      net = { role: r.role, players: r.players.slice(), rd: 0, best: {}, ro: [], st: 'wait', track: null, endAt: 0, msg: null, mins: prefs.mins };
      if (r.role === 'host') hubPick();
      else waitPanel(tr('Connected. The host is picking a track.'));
    });
  }
  function waitPanel(t) { S.mode = 'net'; if (!R) startDemo(); panel(`<h2>Online</h2><div class="sub">${esc(t)}</div><div class="row" style="margin-top:1em"><button class="pt-b red" data-a="n-leave">Leave</button></div>`); }
  function hubPick() {
    if (!net) return;
    net.st = 'pick'; S.mode = 'net';
    if (R && R.kind === 'online') endRace();
    if (!R) startDemo();
    api.net.send({ t: 'pick' });
    show('select');
  }
  const roster = () => (api.net.players || net.players).filter(p => p && p.id).slice(0, 8).map((p, i) => [p.id, String(p.name || 'Player').slice(0, 16), i]);
  function hubStart(track, same) {
    const n = net; if (!n) return;
    let T; try { T = compiled(track); } catch (e) { T = null; }
    if (!T || !T.ok || !T.route || !T.route.ok) { toast(tr('This track cannot be raced'), 2000, '#ff7b74'); return; }
    n.rd++; n.best = {}; n.st = 'race'; n.mins = same ? n.mins : prefs.mins; n.ro = roster();
    n.endAt = Date.now() + 3400 + n.mins * 60000;
    const code = track.code || encodeTrack({ name: track.name, season: track.season, pieces: track.tr.pieces });
    n.msg = { t: 'trk', rd: n.rd, id: track.id, name: track.custom ? track.name : '', code, mins: n.mins, ro: n.ro };
    api.net.send(Object.assign({ left: n.endAt - Date.now() }, n.msg));
    beginOnline(track, n.ro, n.rd, n.endAt, false);
  }
  function beginOnline(track, ro, rd, endAt, late) {
    const n = net; if (!n) return;
    n.st = 'race'; n.track = track; n.rd = rd; n.ro = ro; n.endAt = endAt;
    if (!startRace(track, { kind: 'online', cd: late ? 1.2 : 3.2 })) { toast(tr('This track cannot be raced'), 2000, '#ff7b74'); leaveNet(); goMenu(); return; }
    const r = R; r.peers = new Map(); r.netBest = null; r.netSplit = null;
    const me = meId();
    ro.forEach(x => {
      if (x[0] === me) return;
      const col = NETCOL[x[2] % 8];
      const pe = { id: x[0], name: x[1], col, m: view.mkCar(col, '#f4f4f8', true, prefs.tags ? x[1] : null, col), tp: null, tv: [0, 0, 0], tq: [0, 0, 0, 1], p: r.T.start.p.slice(), q: r.T.start.q.slice(), pr: 0, spd: 0, ts: 0, sp: [0, 0, 0, 0], spin: 0, raw: null };
      pe.m.set(pe.p, pe.q, 0, null, null); r.peers.set(x[0], pe);
    });
    hk.rank.hidden = false; hk.clock.hidden = false;
  }
  function onlineFinished(ms) {
    const n = net, r = R; if (!n) return;
    const me = meId(), prev = n.best[me];
    if (prev == null || ms < prev) { n.best[me] = ms; r.netBest = ms; r.netSplit = r.cpT.map(Math.round); }
    if (n.role === 'host') hubTally(); else api.net.send({ t: 'fin', rd: n.rd, ms });
    const pos = standings().findIndex(e => e.id === me) + 1;
    finEl.hidden = false;
    finEl.innerHTML = `<h2>Finish</h2><div class="tm">${fmtT(ms)}</div>${prev == null || ms < prev ? `<div class="pbn">${tr('New session best')}</div>` : ''}<div class="row"><b>${tr('Position {n}', { n: pos })}</b><span class="sub">${tr('Best')} ${fmtT(n.best[me])}</span></div><div class="row"><button class="pt-b go" data-a="retry">Drive again</button><button class="pt-b red" data-a="n-leave">Leave</button></div>`;
  }
  function standings() {
    const n = net; if (!n) return [];
    return n.ro.map(x => ({ id: x[0], name: x[1], ci: x[2], t: n.best[x[0]] })).sort((a, b) => a.t != null && b.t != null ? a.t - b.t : a.t != null ? -1 : b.t != null ? 1 : a.ci - b.ci);
  }
  function hubTally() { const n = net; if (n && n.role === 'host' && n.st === 'race') api.net.send({ t: 'rs', rd: n.rd, b: n.best }); }
  function hubCheck() { const n = net; if (n && n.role === 'host' && n.st === 'race' && Date.now() >= n.endAt) hubEnd(); }
  function hubEnd() {
    const n = net; if (!n || n.st !== 'race') return;
    n.st = 'results';
    api.net.send({ t: 'end', rd: n.rd, b: n.best, ro: n.ro });
    showResults();
  }
  function showResults() {
    const n = net; if (!n) return;
    const me = meId(), hub = n.role === 'host', rows = standings();
    endRace(); S.mode = 'net'; if (!R) startDemo();
    panel(`<h2>Results</h2><div class="sub" style="margin-bottom:.6em" translate="no">${esc(n.track ? label(n.track) : '')}</div>${rows.map((r, i) => `<div class="pl-row${r.id === me ? ' me' : ''}"><span><i style="background:${NETCOL[r.ci % 8]}"></i>${i + 1}. <span translate="no">${esc(r.name)}</span>${r.id === me ? ' ' + tr('(you)') : ''}</span><b>${r.t != null ? fmtT(r.t) : tr('No time')}</b></div>`).join('')}<div class="row" style="margin-top:1em">${hub ? '<button class="pt-b go" data-a="n-again">Rematch</button><button class="pt-b pri" data-a="n-new">New track</button><button class="pt-b" data-a="n-lobby">Lobby</button>' : `<span class="sub">${tr('Waiting for the host...')}</span>`}<button class="pt-b red" data-a="n-leave">Leave</button></div>`);
  }
  function netClick(a) {
    switch (a) {
      case 'nstart': if (net && net.role === 'host') hubStart(trackById(S.sel)); return true;
      case 'nlobby': case 'n-lobby': if (net && net.role === 'host') { endRace(); net.st = 'wait'; hideScr(); api.net.room(NROOM).then(r => { if (!api.alive || !net) return; if (!r) { leaveNet(); goMenu(); return; } net.players = r.players.slice(); hubPick(); }); } return true;
      case 'n-again': if (net && net.track) hubStart(net.track, true); return true;
      case 'n-new': if (net) hubPick(); return true;
      case 'n-leave': leaveNet(); goMenu(); return true;
    }
    return false;
  }
  const f2 = (v, k) => Math.round(v * k) / k;
  const pose = r => { const c = r.car; return [meId(), f2(c.p[0], 100), f2(c.p[1], 100), f2(c.p[2], 100), f2(c.q[0], 1000), f2(c.q[1], 1000), f2(c.q[2], 1000), f2(c.q[3], 1000), f2(c.spd, 10), f2(r.prog, 1000)]; };
  const okPose = a => Array.isArray(a) && a.length === 10 && typeof a[0] === 'string' && a.slice(1).every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 1e5);
  function applyPose(r, a) {
    const pe = r.peers.get(a[0]); if (!pe) return;
    const now = performance.now();
    if (pe.tp) {
      const dt = (now - pe.ts) / 1000;
      if (dt > 0.004 && dt < 0.6) { const k = 0.5; for (let i = 0; i < 3; i++) pe.tv[i] = lerp(pe.tv[i], (a[1 + i] - pe.tp[i]) / dt, k); }
      else if (dt >= 0.6) { pe.tv.fill(0); for (let i = 0; i < 3; i++) pe.p[i] = a[1 + i]; }
    } else pe.tp = [0, 0, 0];
    for (let i = 0; i < 3; i++) pe.tp[i] = a[1 + i];
    for (let i = 0; i < 4; i++) pe.tq[i] = a[4 + i];
    const l = Math.hypot(pe.tq[0], pe.tq[1], pe.tq[2], pe.tq[3]) || 1; for (let i = 0; i < 4; i++) pe.tq[i] /= l;
    pe.ts = now; pe.spd = a[8]; pe.pr = clamp(a[9], 0, 1);
  }
  const _g = [0, 0, 0];
  function drawPeers(r, dt) {
    const now = performance.now();
    r.peers.forEach(pe => {
      if (pe.tp) {
        const age = Math.min(0.12, (now - pe.ts) / 1000), k = Math.min(1, dt * 14);
        for (let i = 0; i < 3; i++) _g[i] = pe.tp[i] + pe.tv[i] * age;
        if (Math.hypot(_g[0] - pe.p[0], _g[1] - pe.p[1], _g[2] - pe.p[2]) > 25) { for (let i = 0; i < 3; i++) pe.p[i] = _g[i]; }
        else for (let i = 0; i < 3; i++) pe.p[i] += (_g[i] - pe.p[i]) * k;
        qSlerpTo(pe.q, pe.tq, k, pe.q);
        pe.spin += pe.spd / 0.45 * dt; pe.sp.fill(pe.spin);
        pe.m.set(pe.p, pe.q, 0, pe.sp, null);
      }
      pe.m.g.visible = true;
    });
  }
  function rankHud(r) {
    const n = net; if (!n) return;
    const me = meId(), left = Math.max(0, n.endAt - Date.now()), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
    const ck = mm + ':' + String(ss).padStart(2, '0');
    if (hk.clock.textContent !== ck) { hk.clock.textContent = ck; hk.clock.classList.toggle('low', left < 30000); }
    const h = standings().map((e, i) => { const pe = r.peers && r.peers.get(e.id); return `<div class="${e.id === me ? 'me' : ''}" style="--c:${NETCOL[e.ci % 8]}"><span translate="no">${i + 1}. ${esc(e.name)}</span><span>${e.t != null ? fmtT(e.t) : Math.round((e.id === me ? r.prog : pe ? pe.pr : 0) * 100) + '%'}</span></div>`; }).join('');
    if (r.rh !== h) { r.rh = h; hk.rank.innerHTML = h; }
  }
  function onData(d, from) {
    const n = net; if (!d || typeof d !== 'object' || !n) return;
    if (n.role === 'host') {
      hubCheck();
      if (d.t === 'p' && d.rd === n.rd && R && R.peers && okPose(d.a)) { const pe = R.peers.get(from); if (pe) { d.a[0] = from; applyPose(R, d.a); pe.raw = d.a; } }
      else if (d.t === 'fin' && d.rd === n.rd && n.st === 'race' && okT(d.ms) && d.ms > 2000 && n.ro.some(x => x[0] === from)) { const ms = Math.round(d.ms); if (n.best[from] == null || ms < n.best[from]) { n.best[from] = ms; hubTally(); } }
      return;
    }
    switch (d.t) {
      case 'trk': {
        if (!(d.rd >= n.rd) || !Array.isArray(d.ro)) return;
        const dec = decodeTrack(d.code); if (!dec) return;
        const off = OFFI.find(t => t.id === d.id && encodeTrack(t.tr) === d.code);
        const track = off || { id: 'net' + d.rd, name: String(d.name || dec.name || '').slice(0, 30), season: dec.season, custom: true, tr: { name: dec.name, season: dec.season, pieces: dec.pieces }, code: d.code, med: null };
        const ro = d.ro.filter(x => Array.isArray(x) && typeof x[0] === 'string').slice(0, 8).map(x => [x[0], String(x[1] || 'Player').slice(0, 16), clamp(x[2] | 0, 0, 7)]);
        n.best = {}; n.mins = d.mins;
        beginOnline(track, ro, d.rd, Date.now() + clamp(+d.left || 0, 0, 11 * 60000), !!d.late);
        break;
      }
      case 'pick': if (n.st !== 'pick') { n.st = 'pick'; if (R && R.kind === 'online') endRace(); waitPanel(tr('The host is picking a track.')); } break;
      case 'ps': if (d.rd === n.rd && R && R.peers && Array.isArray(d.a)) { const me = meId(); for (const a of d.a) if (okPose(a) && a[0] !== me) applyPose(R, a); } break;
      case 'rs': if (d.rd === n.rd && d.b && typeof d.b === 'object') { n.best = {}; for (const k in d.b) if (okT(d.b[k])) n.best[k] = d.b[k]; } break;
      case 'end': if (d.rd >= n.rd) { n.rd = d.rd; n.best = {}; if (d.b) for (const k in d.b) if (okT(d.b[k])) n.best[k] = d.b[k]; if (Array.isArray(d.ro)) n.ro = d.ro.filter(x => Array.isArray(x) && typeof x[0] === 'string').slice(0, 8); n.st = 'results'; showResults(); } break;
    }
  }
  function hookNet() {
    netHooked = true;
    api.net.on('data', onData);
    api.net.on('leave', pl => {
      const n = net; if (!n || n.role !== 'host' || !pl) return;
      n.players = n.players.filter(p => p.id !== pl.id);
      if (n.ro.some(x => x[0] === pl.id)) toast(tr('{name} left', { name: pl.name || tr('A player') }), 1600);
      if (R && R.peers && R.peers.has(pl.id)) { const pe = R.peers.get(pl.id); pe.m.dispose(); R.peers.delete(pl.id); }
    });
    api.net.on('join', pl => { if (net && net.role === 'host' && pl && !net.players.some(p => p.id === pl.id)) net.players.push(pl); });
    api.net.on('rejoin', pl => {
      const n = net; if (!n || n.role !== 'host' || !pl) return;
      if (n.st === 'race' && n.msg) { api.net.sendTo(pl.id, Object.assign({}, n.msg, { late: 1, left: n.endAt - Date.now() })); api.net.sendTo(pl.id, { t: 'rs', rd: n.rd, b: n.best }); }
      else if (n.st === 'results' && n.msg) api.net.sendTo(pl.id, { t: 'end', rd: n.rd, b: n.best, ro: n.ro });
      else if (n.st === 'pick') api.net.sendTo(pl.id, { t: 'pick' });
    });
    api.net.on('lobby', () => { if (net && net.role === 'guest') { endRace(); goOnline(); } });
    api.net.on('close', why => {
      if (!net) return;
      net = null;
      endRace(); S.mode = 'menu';
      panel(`<h2>${tr(why === 'kicked' ? 'You were removed from the party' : why === 'host-left' ? 'The host left' : 'Connection lost')}</h2><div class="sub">The online session has ended.</div><div class="row" style="margin-top:1em"><button class="pt-b pri" data-a="menu">Menu</button></div>`);
      startDemo();
    });
    api.interval(() => {
      const n = net; if (!n || !R || R.kind !== 'online' || R.st === 'count' || !R.peers) return;
      if (n.role === 'guest') api.net.send({ t: 'p', rd: n.rd, a: pose(R) }, true);
    }, 33);
    api.interval(() => {
      const n = net; if (!n || n.role !== 'host') return;
      hubCheck();
      if (!R || R.kind !== 'online' || !R.peers || n.st !== 'race') return;
      const a = [pose(R)];
      R.peers.forEach(pe => { if (pe.raw) a.push(pe.raw); });
      api.net.send({ t: 'ps', rd: n.rd, a }, true);
    }, 50);
  }
  let rafT = 0, bgT = 0;
  root.__pt = { get R() { return R; }, get S() { return S; }, get P() { return P; }, get net() { return net; }, OFFI, sim: SIM, author: t => authorFor(t), jobStep: ms => jobStep(ms), race: (id, o) => startRace(trackById(id), Object.assign({ kind: 'solo' }, o || {})), track: id => trackById(id), get E() { return E; }, edPlace: (cx, cz, lv, r, sel) => { if (E) { if (sel != null) E.sel = sel; return edPlace(cx, cz, lv, r); } return false; }, edCheck: () => { if (!E) return null; if (E.dirty) edRebuild(); return edCheck(); }, edTest: () => edTest(), finT: () => R && R.fin, keys: () => readInput(), get city() { return view && view.city; } };
  api.loop(dt => {
    rafT = performance.now();
    if (rafT - tkT > 500) { tkT = rafT; tkSet(); }
    view.clouds();
    readPad();
    if (S.mode === 'edit' && E && !E.testing) edFrame(dt);
    else if (R) { stepRace(dt); drawRace(dt); }
    if (job) jobStep(R && R.kind !== 'demo' && R.st === 'count' ? 6 : 2);
    view.render();
  });
  api.interval(() => {
    const now = performance.now();
    if (net && net.role === 'host') hubCheck();
    if (now - rafT < 400 || !R || R.kind !== 'online' || !net || net.role !== 'host') { bgT = 0; return; }
    let left = Math.min(5, (now - (bgT || rafT)) / 1000);
    bgT = now;
    while (left > 1e-4 && R && R.kind === 'online') { const d = Math.min(left, DT * 8); stepRace(d); left -= d; }
  }, 200);
  api.on(window, 'storage', e => {
    if (e.key !== 'gameplay:save:low-lap' || !e.newValue) return;
    let o; try { o = cleanSave(JSON.parse(e.newValue)); } catch (x) { return; }
    if (o.wipe > P.wipe) { P.best = {}; P.med = {}; P.lb = {}; P.split = {}; P.wipe = o.wipe; }
    const was = new Map(P.custom.map(c => [c.id, c.code])), now = new Map(o.custom.map(c => [c.id, c.code]));
    was.forEach((code, id) => { if (now.get(id) !== code) { delete P.best[id]; delete P.med[id]; delete P.lb[id]; delete P.split[id]; } });
    Object.keys(o.best).forEach(id => { if (P.best[id] == null || o.best[id] < P.best[id]) { P.best[id] = o.best[id]; if (o.split[id]) P.split[id] = o.split[id]; } });
    Object.keys(o.med).forEach(id => { P.med[id] = Math.max(P.med[id] || 0, o.med[id]); });
    Object.keys(o.lb).forEach(id => { const m = new Map(); (P.lb[id] || []).concat(o.lb[id]).forEach(x => m.set(x.t + ':' + x.d, x)); P.lb[id] = [...m.values()].sort((a, b) => a.t - b.t).slice(0, 10); });
    const ps = JSON.stringify(P.set); P.custom = o.custom; Object.assign(P.set, o.set); if (!E) P.draft = o.draft; P.played = Math.max(P.played, o.played); if (ps !== JSON.stringify(P.set)) applyPrefs();
    if (R) R.pbG = null;
    if (S.screen === 'select') show('select');
  });
  api.on(window, 'blur', () => { audio.drive(0, 0, 0, 0, 0, false); pressed.up = pressed.dn = pressed.lf = pressed.rt = 0; SYN.clear(); tcEl.querySelectorAll('.tb.on').forEach(b => b.classList.remove('on')); });
  api.on(document, 'visibilitychange', () => { if (document.hidden) audio.drive(0, 0, 0, 0, 0, false); });
  const lmo = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (E && E.dn) { E.name = tr('My track'); const nm = edt.querySelector('input[data-k=ename]'); if (nm) nm.value = E.name; if (S.mode === 'edit') edDraft(); } }) : null;
  if (lmo) lmo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (api.net && api.net.invite) goOnline();
  else { S.mode = 'menu'; startDemo(); show('menu'); applyPrefs(); }
  return () => {
    clearTimeout(saveT); clearTimeout(draftTm); clearTimeout(splitTm); clearTimeout(toastT); if (edRO) edRO.disconnect(); if (lmo) lmo.disconnect();
    if (E && S.mode === 'edit') P.draft = { id: E.id, name: E.name, season: E.season, pieces: E.pieces, dn: E.dn };
    api.save(P);
    if (net) leaveNet();
    endRace(); audio.close(); view.dispose();
    delete root.__pt;
  };
}

Ameplay.register({
  id: ID, title: 'Low Lap', category: '3D', tint: '#ff5a4f',
  blurb: 'Low-poly time trial racer: loops, wall rides and jumps, chase the author medal and your own ghost, build tracks and race friends online.',
  help: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: drive · <kbd>Space</kbd> handbrake · <kbd>R</kbd> back to checkpoint · <kbd>Enter</kbd> restart · <kbd>C</kbd> camera · <kbd>G</kbd> ghosts · gamepad and touch work too',
  better: 'high', width: 960,
  format: v => { const s = v === 1 ? '{n} medal' : '{n} medals'; return typeof gpI18n !== 'undefined' && gpI18n.t ? gpI18n.t(s, { n: v }) : s.replace('{n}', v); },
  icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 52C8 38 22 36 28 30S34 14 46 12"/><path d="M14 56c0-12 12-14 18-20s6-18 20-22" opacity=".45"/><path d="M44 8v14M44 8h12l-3 4 3 4H44"/><circle cx="14" cy="50" r="3"/></svg>',
  css: CSS,
  sim: SIM,
  mount(root, api) {
    const wrap = document.createElement('div'); wrap.className = 'stage'; wrap.setAttribute('data-i18n', ''); root.append(wrap);
    let cleanup = null;
    const narrow = root.clientWidth && root.clientWidth < 560;
    api.gl(narrow ? 600 : 960, narrow ? 900 : 600).then(v => { if (v && api.alive) cleanup = run(root, wrap, api, v); });
    return { destroy() { if (cleanup) cleanup(); } };
  }
});

Ameplay.covers[ID] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="llc-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b8ef0"/><stop offset=".7" stop-color="#86cdfa"/><stop offset="1" stop-color="#fff0d6"/></linearGradient></defs><rect width="400" height="300" fill="url(#llc-s)"/><path d="M0 150h400v150H0z" fill="#3fbcc6"/><path d="M150 150h100l120 150H30z" fill="#5f6676"/><path d="M150 150l-120 150h-14l124-150zM250 150l120 150h14L260 150z" fill="#ff6b57"/><path d="M150 236h100l8 34H142z" fill="#ff5a4f"/><path d="M162 216h76l10 20H152z" fill="#1d2433"/><path d="M190 216h6l-2 54h-8zM206 216h6l6 54h-8z" fill="#f4f1ea"/><text x="200" y="96" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="900" font-size="64" fill="#fff">LOW <tspan fill="#ff5a4f">LAP</tspan></text></svg>`;
})();
