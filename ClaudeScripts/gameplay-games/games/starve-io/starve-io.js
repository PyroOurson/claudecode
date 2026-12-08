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
const ID = 'starve';
const WORLD = 4000, TC = 5, TN = WORLD / TC, DAY = 240, CELL = 200;
const TF = 0, TW = 1, TS = 2, TWA = 3, TDP = 4;
const hash2 = (x, y, s) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 1013, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = t => t * t * (3 - 2 * t);
const vnoise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
const fbm = (x, y, s) => vnoise(x, y, s) * .55 + vnoise(x * 2.03, y * 2.03, s + 1) * .3 + vnoise(x * 4.1, y * 4.1, s + 2) * .15;
const mulberry = a => () => {
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; return d; };
const lerpAng = (a, b, t) => a + angDiff(a, b) * t;

class Grid {
  constructor() { this.m = new Map(); }
  key(cx, cy) { return (cx + 64) * 256 + (cy + 64); }
  add(o) {
    const k = this.key(Math.floor(o.x / CELL), Math.floor(o.y / CELL));
    let a = this.m.get(k);
    if (!a) this.m.set(k, a = []);
    a.push(o); o._g = k;
  }
  del(o) {
    const a = this.m.get(o._g);
    if (a) { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); }
  }
  each(x, y, r, f) {
    r += 110;
    const x0 = Math.floor((x - r) / CELL), x1 = Math.floor((x + r) / CELL), y0 = Math.floor((y - r) / CELL), y1 = Math.floor((y + r) / CELL);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
      const a = this.m.get(this.key(cx, cy));
      if (a) for (let i = 0; i < a.length; i++) f(a[i]);
    }
  }
}

const ITEMS = {
  wood: { n: 'Wood', k: 'mat' },
  stone: { n: 'Stone', k: 'mat' },
  gold: { n: 'Gold', k: 'mat' },
  diamond: { n: 'Diamond', k: 'mat' },
  fur: { n: 'Fur', k: 'mat' },
  berry: { n: 'Berries', k: 'food', food: 9, water: 3 },
  meat: { n: 'Raw meat', k: 'food', food: 16, cook: 'cooked' },
  cooked: { n: 'Cooked meat', k: 'food', food: 46 },
  pick_wood: { n: 'Wood pickaxe', k: 'tool', tier: 1, dmg: 5, cd: .5, pick: 1 },
  pick_stone: { n: 'Stone pickaxe', k: 'tool', tier: 2, dmg: 6, cd: .46, pick: 1 },
  pick_gold: { n: 'Gold pickaxe', k: 'tool', tier: 3, dmg: 7, cd: .42, pick: 1 },
  pick_diamond: { n: 'Diamond pickaxe', k: 'tool', tier: 4, dmg: 8, cd: .38, pick: 1 },
  sword_wood: { n: 'Wood sword', k: 'tool', tier: 1, dmg: 14, cd: .45 },
  sword_stone: { n: 'Stone sword', k: 'tool', tier: 2, dmg: 22, cd: .42 },
  sword_gold: { n: 'Gold sword', k: 'tool', tier: 3, dmg: 32, cd: .38 },
  sword_diamond: { n: 'Diamond sword', k: 'tool', tier: 4, dmg: 46, cd: .34 },
  campfire: { n: 'Campfire', k: 'place' },
  workbench: { n: 'Workbench', k: 'place' },
  furnace: { n: 'Furnace', k: 'place' },
  chest: { n: 'Chest', k: 'place' },
  bed: { n: 'Bed', k: 'place' },
  wall_wood: { n: 'Wood wall', k: 'place' },
  wall_stone: { n: 'Stone wall', k: 'place' },
  wall_gold: { n: 'Gold wall', k: 'place' },
  door: { n: 'Door', k: 'place' },
  spike: { n: 'Wood spikes', k: 'place' },
  spike_stone: { n: 'Stone spikes', k: 'place' },
  spike_gold: { n: 'Gold spikes', k: 'place' },
  hat: { n: 'Fur hat', k: 'wear', slot: 'head' },
  coat: { n: 'Fur coat', k: 'wear', slot: 'body' },
  bag: { n: 'Bag', k: 'bag' }
};
const IDS = Object.keys(ITEMS);
const IDX = {};
IDS.forEach((k, i) => { ITEMS[k].id = k; IDX[k] = i; });
const STACK = 99;

const ST = {
  campfire: { hs: 26, circ: 1, hp: 120, solid: 1 },
  workbench: { hs: 34, hp: 220, solid: 1 },
  furnace: { hs: 34, hp: 320, solid: 1 },
  chest: { hs: 28, hp: 220, solid: 1, snap: 1 },
  bed: { hs: 32, hp: 160, solid: 0 },
  wall_wood: { hs: 36, hp: 260, solid: 1, snap: 1 },
  wall_stone: { hs: 36, hp: 560, solid: 1, snap: 1 },
  wall_gold: { hs: 36, hp: 950, solid: 1, snap: 1 },
  door: { hs: 36, hp: 240, solid: 1, snap: 1 },
  spike: { hs: 30, hp: 120, solid: 0, snap: 1, dmg: 10 },
  spike_stone: { hs: 30, hp: 240, solid: 0, snap: 1, dmg: 17 },
  spike_gold: { hs: 30, hp: 380, solid: 0, snap: 1, dmg: 26 }
};
const SNAP = 72;

const RECIPES = [
  { id: 'pick_wood', in: { wood: 10 }, st: 0, g: 'Tools' },
  { id: 'sword_wood', in: { wood: 12 }, st: 0, g: 'Tools' },
  { id: 'campfire', in: { wood: 12 }, st: 0, g: 'Build' },
  { id: 'workbench', in: { wood: 24 }, st: 0, g: 'Build' },
  { id: 'wall_wood', in: { wood: 12 }, st: 0, g: 'Build' },
  { id: 'pick_stone', in: { wood: 8, stone: 10 }, st: 1, g: 'Tools' },
  { id: 'sword_stone', in: { wood: 8, stone: 14 }, st: 1, g: 'Tools' },
  { id: 'furnace', in: { stone: 30 }, st: 1, g: 'Build' },
  { id: 'wall_stone', in: { stone: 14 }, st: 1, g: 'Build' },
  { id: 'door', in: { wood: 16 }, st: 1, g: 'Build' },
  { id: 'chest', in: { wood: 24 }, st: 1, g: 'Build' },
  { id: 'spike', in: { wood: 8, stone: 6 }, st: 1, g: 'Build' },
  { id: 'spike_stone', in: { stone: 14, wood: 4 }, st: 1, g: 'Build' },
  { id: 'bed', in: { wood: 20, fur: 3 }, st: 1, g: 'Gear' },
  { id: 'bag', in: { fur: 6, wood: 6 }, st: 1, g: 'Gear' },
  { id: 'hat', in: { fur: 4 }, st: 1, g: 'Gear' },
  { id: 'coat', in: { fur: 8 }, st: 1, g: 'Gear' },
  { id: 'pick_gold', in: { wood: 8, stone: 8, gold: 12 }, st: 2, g: 'Tools' },
  { id: 'sword_gold', in: { wood: 8, stone: 8, gold: 16 }, st: 2, g: 'Tools' },
  { id: 'wall_gold', in: { gold: 14 }, st: 2, g: 'Build' },
  { id: 'spike_gold', in: { gold: 10, stone: 6 }, st: 2, g: 'Build' },
  { id: 'pick_diamond', in: { wood: 8, gold: 10, diamond: 12 }, st: 2, g: 'Tools' },
  { id: 'sword_diamond', in: { wood: 8, gold: 10, diamond: 16 }, st: 2, g: 'Tools' }
];
const RBY = {};
RECIPES.forEach(r => { RBY[r.id] = r; });
const STNAME = ['', 'Workbench', 'Furnace'];

const RES = {
  tree: { r: 30, left: 10, need: 0, item: 'wood', rg: 150 },
  stone: { r: 36, left: 12, need: 1, item: 'stone', rg: 170 },
  gold: { r: 34, left: 8, need: 2, item: 'gold', rg: 200 },
  diamond: { r: 32, left: 6, need: 3, item: 'diamond', rg: 260 },
  bush: { r: 26, left: 4, need: 0, item: 'berry', rg: 70 }
};
const RK = ['tree', 'stone', 'gold', 'diamond', 'bush'];

const AN = {
  rabbit: { hp: 14, sp: 150, r: 14, dmg: 0, drops: [['meat', 1, 1], ['fur', 1, .7]], n: 'Rabbit' },
  wolf: { hp: 70, sp: 172, r: 22, dmg: 14, cd: 1, aggro: 300, drops: [['meat', 2, 1], ['fur', 2, 1]], n: 'Wolf' },
  spider: { hp: 48, sp: 125, r: 18, dmg: 9, cd: .8, aggro: 250, drops: [['meat', 1, .8]], n: 'Spider' },
  dragon: { hp: 900, sp: 118, r: 58, dmg: 38, cd: 1.4, aggro: 560, drops: [['diamond', 5, 1], ['gold', 8, 1], ['meat', 5, 1], ['fur', 4, 1]], n: 'Dragon' }
};
const AK = ['rabbit', 'wolf', 'spider', 'dragon'];

const SLOTS_MAX = 16;
const phaseOf = t => (t / DAY) % 1;
const darkOf = t => {
  const p = phaseOf(t);
  if (p < .55) return 0;
  if (p < .65) return (p - .55) / .1;
  if (p < .9) return 1;
  return 1 - (p - .9) / .1;
};

function terrainAt(x, y, s) {
  const yw = 1250 + (fbm(x / 650, 3.1, s + 11) - .5) * 420;
  const ys = 2850 + (fbm(x / 620, 7.7, s + 23) - .5) * 460;
  if (y < yw) {
    const p = fbm(x / 190, y / 190, s + 31);
    return p > .73 ? TWA : TW;
  }
  if (y > ys) {
    const d = y - ys;
    const e = fbm(x / 230, y / 230, s + 41);
    if (e > .575) return TS;
    if (d < 70) return TS;
    if (d < 170 || e > .45) return TWA;
    return TDP;
  }
  if (y > ys - 70) return TS;
  const p = fbm(x / 200, y / 200, s + 31);
  if (p > .715) return TWA;
  if (p > .675) return TS;
  return TF;
}

function genTerrain(seed) {
  const t = new Uint8Array(TN * TN);
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) t[j * TN + i] = terrainAt((i + .5) * TC, (j + .5) * TC, seed);
  return t;
}

function genWorld(seed) {
  const terr = genTerrain(seed);
  const W = { seed, terr, res: [], grid: new Grid() };
  const at = (x, y) => x < 0 || y < 0 || x >= WORLD || y >= WORLD ? TDP : terr[Math.floor(y / TC) * TN + Math.floor(x / TC)];
  W.at = at;
  const step = 150;
  for (let gy = 0; gy < WORLD / step; gy++) for (let gx = 0; gx < WORLD / step; gx++) {
    const rg = mulberry(Math.imul(gx + 1, 73856093) ^ Math.imul(gy + 1, 19349663) ^ seed);
    const x = gx * step + 24 + rg() * (step - 48), y = gy * step + 24 + rg() * (step - 48);
    const tt = at(x, y), roll = rg(), vr = rg(), sz = .85 + rg() * .35;
    if (tt === TWA || tt === TDP) continue;
    if (x < 60 || y < 60 || x > WORLD - 60 || y > WORLD - 60) continue;
    let kind = -1;
    if (tt === TF) {
      const cx = Math.abs(x - 2000) / 2000, boost = 1 - cx * .3;
      if (roll < .34 * boost) kind = 0; else if (roll < .41) kind = 1; else if (roll < .435) kind = 2; else if (roll < .5) kind = 4;
    } else if (tt === TW) {
      if (roll < .24) kind = 0; else if (roll < .33) kind = 1; else if (roll < .38) kind = 2; else if (roll < .41) kind = 3;
    } else if (y > 2750) {
      if (roll < .3) kind = 0; else if (roll < .35) kind = 1; else if (roll < .39) kind = 2; else if (roll < .41) kind = 3; else if (roll < .46) kind = 4;
    } else if (roll < .12) kind = 1;
    if (kind < 0) continue;
    const k = RK[kind];
    W.res.push({ i: W.res.length, k: kind, x, y, r: RES[k].r * sz, sz, v: Math.floor(vr * 3), b: tt, left: RES[k].left, max: RES[k].left, rt: 0, hit: 0 });
  }
  W.res.forEach(r => W.grid.add(r));
  return W;
}

function findSpawn(W, rand, near) {
  for (let n = 0; n < 400; n++) {
    const x = near ? near.x + (rand() - .5) * 900 : 700 + rand() * 2600, y = near ? near.y + (rand() - .5) * 900 : 1500 + rand() * 1100;
    if (x < 100 || x > WORLD - 100 || y < 100 || y > WORLD - 100) continue;
    if (W.at(x, y) !== TF) continue;
    let ok = true;
    W.grid.each(x, y, 90, r => { if (Math.hypot(r.x - x, r.y - y) < r.r + 50) ok = false; });
    if (ok) return { x, y };
  }
  return { x: 2000, y: 2000 };
}

const FXN = ['hit', 'harv', 'num', 'boom', 'eat', 'drink', 'craft', 'place', 'hurt', 'kill', 'clank', 'swing', 'roar', 'bite', 'sleep', 'door', 'fire', 'break', 'pick', 'death'];
const FXI = {};
FXN.forEach((k, i) => { FXI[k] = i; });
const COLORS = ['#f2c48d', '#e8a46a', '#d98f5b', '#c47a4a', '#f7d6b0', '#b9d9a0', '#a6cdf0', '#f0a8c0'];
const BOTNAMES = ['Ash', 'Birch', 'Cedar', 'Dune', 'Ember', 'Frost', 'Gale', 'Hawk', 'Ivy', 'Juniper', 'Kodiak', 'Lynx', 'Moss', 'Nova', 'Onyx', 'Pine', 'Quill', 'Rowan', 'Sage', 'Thorn'];

class Sim {
  constructor(o) {
    this.seed = o.seed >>> 0;
    this.W = genWorld(this.seed);
    this.time = o.time == null ? DAY * .08 : o.time;
    this.nextId = 1;
    this.players = new Map();
    this.animals = new Map();
    this.drops = new Map();
    this.projs = new Map();
    this.structs = new Map();
    this.sg = new Grid();
    this.spikes = [];
    this.ev = [];
    this.fx = [];
    this.solo = !!o.solo;
    this.rand = Math.random;
    this.spawnT = 0;
    this.dragonT = 0;
    this.sendEv = !!o.sendEv;
    this.botN = 0;
    this.lbT = 0;
    this.lb = [];
    this.day = 1;
  }

  id() { return this.nextId++; }
  note(p, m) { if (p.notes && p.ctl !== 'bot') p.notes.push(m); }
  addFx(t, x, y, v) { this.fx.push([FXI[t], Math.round(x), Math.round(y), v == null ? 0 : v]); }
  push(e) { if (this.sendEv) this.ev.push(e); }
  slots(p) { return 8 + (p.bag ? 8 : 0); }

  addPlayer(o) {
    const sp = findSpawn(this.W, this.rand);
    const p = {
      id: o.id || this.id(), name: o.name || 'Survivor', color: o.color || COLORS[Math.floor(this.rand() * COLORS.length)], ctl: o.ctl || 'local',
      x: sp.x, y: sp.y, vx: 0, vy: 0, a: 0, hp: 100, food: 100, water: 100, cold: 100,
      inv: new Array(SLOTS_MAX).fill(null), sel: 0, bag: 0, head: null, body: null, cd: 0, swing: 0, hurt: 0,
      alive: true, sleeping: false, born: this.time, kills: 0, crafted: 0, deadT: 0, inp: { mx: 0, my: 0, a: 0, atk: 0 },
      chest: 0, notes: [], dirty: true, spk: 0, flag: 0, lastHit: -99, struct: 0, bd: null, best: 0, moved: 0, dmgBy: 0
    };
    if (o.id && o.id >= this.nextId) this.nextId = o.id + 1;
    this.players.set(p.id, p);
    this.push({ k: 'pl', id: p.id, name: p.name, color: p.color });
    return p;
  }

  removePlayer(id) {
    const p = this.players.get(id);
    if (!p) return;
    if (p.alive) this.dropAll(p);
    this.players.delete(id);
    this.push({ k: 'plx', id });
  }

  respawn(p) {
    const sp = findSpawn(this.W, this.rand);
    Object.assign(p, {
      x: sp.x, y: sp.y, vx: 0, vy: 0, hp: 100, food: 100, water: 100, cold: 100, inv: new Array(SLOTS_MAX).fill(null), sel: 0, bag: 0, head: null, body: null,
      cd: 0, swing: 0, hurt: 0, alive: true, sleeping: false, born: this.time, kills: 0, crafted: 0, chest: 0, dirty: true, bd: null, spk: 0, lastHit: -99
    });
    this.push({ k: 'pl', id: p.id, name: p.name, color: p.color });
    return p;
  }

  days(p) { return Math.max(0, ((p.alive ? this.time : p.diedAt) - p.born) / DAY); }

  count(p, id) { let n = 0; for (const s of p.inv) if (s && s.i === id) n += s.n; return n; }
  free(p, id) {
    const n = this.slots(p), stack = ITEMS[id].k === 'mat' || ITEMS[id].k === 'food' || ITEMS[id].k === 'place' ? STACK : 1;
    let f = 0;
    for (let i = 0; i < n; i++) { const s = p.inv[i]; if (!s) f += stack; else if (s.i === id && stack > 1) f += stack - s.n; }
    return f;
  }
  give(p, id, n) {
    const ns = this.slots(p), stack = ITEMS[id].k === 'mat' || ITEMS[id].k === 'food' || ITEMS[id].k === 'place' ? STACK : 1;
    if (stack > 1) for (let i = 0; i < ns && n > 0; i++) { const s = p.inv[i]; if (s && s.i === id && s.n < stack) { const a = Math.min(n, stack - s.n); s.n += a; n -= a; } }
    for (let i = 0; i < ns && n > 0; i++) if (!p.inv[i]) { const a = Math.min(n, stack); p.inv[i] = { i: id, n: a }; n -= a; }
    p.dirty = true;
    return n;
  }
  take(p, id, n) {
    for (let i = this.slots(p) - 1; i >= 0 && n > 0; i--) {
      const s = p.inv[i];
      if (s && s.i === id) { const a = Math.min(n, s.n); s.n -= a; n -= a; if (!s.n) p.inv[i] = null; }
    }
    p.dirty = true;
  }

  addDrop(id, n, x, y, skip) {
    if (n <= 0) return;
    const a = this.rand() * 6.283, d = 12 + this.rand() * 26;
    const o = { id: this.id(), i: id, n, x: clamp(x + Math.cos(a) * d, 20, WORLD - 20), y: clamp(y + Math.sin(a) * d, 20, WORLD - 20), t: 0, skip: skip || 0, sk: skip ? 1.2 : 0 };
    this.drops.set(o.id, o);
  }
  dropAll(p) {
    for (let i = 0; i < SLOTS_MAX; i++) { const s = p.inv[i]; if (s) this.addDrop(s.i, s.n, p.x, p.y); p.inv[i] = null; }
    if (p.head) this.addDrop(p.head, 1, p.x, p.y);
    if (p.body) this.addDrop(p.body, 1, p.x, p.y);
    p.head = p.body = null;
    p.dirty = true;
  }

  near(p, id, r) {
    let f = null, best = r * r;
    this.sg.each(p.x, p.y, r, s => {
      if (s.t !== id) return;
      const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
      if (d < best) { best = d; f = s; }
    });
    return f;
  }
  station(p, lv) {
    if (!lv) return true;
    if (lv === 1) return !!(this.near(p, 'workbench', 190) || this.near(p, 'furnace', 190));
    return !!this.near(p, 'furnace', 190);
  }
  fireNear(p, r) {
    let f = null;
    this.sg.each(p.x, p.y, r, s => {
      if (f) return;
      if ((s.t === 'campfire' && s.fuel > 0 || s.t === 'furnace') && (s.x - p.x) ** 2 + (s.y - p.y) ** 2 < r * r) f = s;
    });
    return f;
  }

  boxHit(s, x, y, r) {
    const d = ST[s.t];
    if (d.circ) return Math.hypot(x - s.x, y - s.y) < d.hs + r;
    const cx = clamp(x, s.x - d.hs, s.x + d.hs), cy = clamp(y, s.y - d.hs, s.y + d.hs);
    return (x - cx) ** 2 + (y - cy) ** 2 < r * r;
  }

  collide(e, r) {
    for (let it = 0; it < 2; it++) {
      this.W.grid.each(e.x, e.y, r, o => {
        if (o.left <= 0) return;
        const dx = e.x - o.x, dy = e.y - o.y, m = r + o.r, d2 = dx * dx + dy * dy;
        if (d2 >= m * m) return;
        const d = Math.sqrt(d2) || .01;
        e.x += dx / d * (m - d); e.y += dy / d * (m - d);
      });
      this.sg.each(e.x, e.y, r, s => {
        const d = ST[s.t];
        if (!d.solid || (s.t === 'door' && s.open)) return;
        if (d.circ) {
          const dx = e.x - s.x, dy = e.y - s.y, m = r + d.hs, d2 = dx * dx + dy * dy;
          if (d2 >= m * m) return;
          const q = Math.sqrt(d2) || .01;
          e.x += dx / q * (m - q); e.y += dy / q * (m - q);
          return;
        }
        const cx = clamp(e.x, s.x - d.hs, s.x + d.hs), cy = clamp(e.y, s.y - d.hs, s.y + d.hs);
        const dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
        if (d2 >= r * r) return;
        if (d2 > .0001) { const q = Math.sqrt(d2); e.x += dx / q * (r - q); e.y += dy / q * (r - q); return; }
        const ox = d.hs + r - Math.abs(e.x - s.x), oy = d.hs + r - Math.abs(e.y - s.y);
        if (ox < oy) e.x += (e.x < s.x ? -1 : 1) * ox; else e.y += (e.y < s.y ? -1 : 1) * oy;
      });
    }
    e.x = clamp(e.x, r, WORLD - r); e.y = clamp(e.y, r, WORLD - r);
  }

  addStruct(t, x, y, own, extra) {
    const d = ST[t];
    const s = Object.assign({ id: this.id(), t, x, y, own, hp: d.hp, open: 0, fuel: t === 'campfire' ? 160 : 0, inv: t === 'chest' ? new Array(12).fill(null) : null, a: 0 }, extra || {});
    if (s.id >= this.nextId) this.nextId = s.id + 1;
    this.structs.set(s.id, s);
    this.sg.add(s);
    if (d.dmg) this.spikes.push(s);
    this.push({ k: 'sa', s: this.structPack(s) });
    return s;
  }
  delStruct(s) {
    this.structs.delete(s.id);
    this.sg.del(s);
    if (ST[s.t].dmg) this.spikes = this.spikes.filter(q => q !== s);
    if (s.inv) for (const it of s.inv) if (it) this.addDrop(it.i, it.n, s.x, s.y);
    this.players.forEach(p => { if (p.chest === s.id) p.chest = 0; });
    this.push({ k: 'sd', id: s.id });
  }
  structPack(s) { return [s.id, s.t, Math.round(s.x), Math.round(s.y), s.own, s.hp, s.open, Math.round(s.fuel)]; }

  canPlace(p, t, x, y) {
    const d = ST[t];
    if (x < 60 || y < 60 || x > WORLD - 60 || y > WORLD - 60) return 'Out of bounds';
    const hs = d.hs;
    for (const [ox, oy] of [[0, 0], [hs, hs], [-hs, hs], [hs, -hs], [-hs, -hs]]) { const q = this.W.at(x + ox, y + oy); if (q === TWA || q === TDP) return 'Cannot build on water'; }
    let bad = null;
    this.W.grid.each(x, y, hs + 60, o => {
      if (o.left <= 0 || bad) return;
      const cx = clamp(o.x, x - hs, x + hs), cy = clamp(o.y, y - hs, y + hs);
      if ((o.x - cx) ** 2 + (o.y - cy) ** 2 < (o.r + 4) ** 2) bad = 'Something is in the way';
    });
    if (bad) return bad;
    this.sg.each(x, y, hs + 80, s => {
      if (bad) return;
      const q = ST[s.t];
      if (Math.abs(s.x - x) < hs + q.hs - 2 && Math.abs(s.y - y) < hs + q.hs - 2) bad = 'Something is in the way';
    });
    if (bad) return bad;
    for (const q of this.players.values()) {
      if (!q.alive) continue;
      const cx = clamp(q.x, x - hs, x + hs), cy = clamp(q.y, y - hs, y + hs);
      if ((q.x - cx) ** 2 + (q.y - cy) ** 2 < 24 * 24 && d.solid) return 'Someone is standing there';
    }
    return null;
  }

  recipeOk(p, r) {
    for (const k in r.in) if (this.count(p, k) < r.in[k]) return false;
    return true;
  }

  cmd(p, c) {
    if (!p || !p.alive) return;
    if (c.c === 'craft') {
      const r = RBY[c.r];
      if (!r) return;
      if (!this.recipeOk(p, r)) return this.note(p, 'Not enough materials');
      if (!this.station(p, r.st)) return this.note(p, 'Stand near a ' + STNAME[r.st]);
      if (r.id === 'bag' && p.bag) return this.note(p, 'You already wear a bag');
      const it = ITEMS[r.id];
      if ((it.k === 'wear') && (p[it.slot] === r.id)) return this.note(p, 'Already wearing it');
      for (const k in r.in) this.take(p, k, r.in[k]);
      const left = this.give(p, r.id, 1);
      if (left) this.addDrop(r.id, left, p.x, p.y);
      p.crafted++;
      this.addFx('craft', p.x, p.y);
      this.note(p, 'Crafted ' + it.n);
    } else if (c.c === 'use') this.use(p, c.s | 0);
    else if (c.c === 'drop') {
      const s = p.inv[c.s | 0];
      if (!s || (c.s | 0) >= this.slots(p)) return;
      p.inv[c.s | 0] = null; p.dirty = true;
      this.addDrop(s.i, s.n, p.x + Math.cos(p.a) * 30, p.y + Math.sin(p.a) * 30, p.id);
    } else if (c.c === 'place') this.place(p, c.s | 0, +c.x, +c.y);
    else if (c.c === 'int') this.interact(p);
    else if (c.c === 'cput') this.chestMove(p, c, 1);
    else if (c.c === 'cget') this.chestMove(p, c, 0);
    else if (c.c === 'cclose') p.chest = 0;
    else if (c.c === 'swap') {
      const a = c.a | 0, b = c.b | 0, n = this.slots(p);
      if (a < n && b < n && a !== b) { const t = p.inv[a]; p.inv[a] = p.inv[b]; p.inv[b] = t; p.dirty = true; }
    }
  }

  use(p, i) {
    if (i < 0 || i >= this.slots(p)) return;
    const s = p.inv[i];
    if (!s) return;
    const it = ITEMS[s.i];
    if (it.k === 'food') {
      if (it.cook) {
        const f = this.fireNear(p, 150);
        if (f) { this.take(p, s.i, 1); this.give(p, it.cook, 1); this.addFx('fire', p.x, p.y); this.note(p, 'Cooked meat'); return; }
      }
      if (p.food >= 99 && p.water >= 99) return this.note(p, 'You are not hungry');
      s.n--; if (!s.n) p.inv[i] = null;
      p.food = Math.min(100, p.food + (it.food || 0)); p.water = Math.min(100, p.water + (it.water || 0));
      if (s.i === 'cooked') p.hp = Math.min(100, p.hp + 6);
      if (s.i === 'meat') p.cold = Math.max(0, p.cold - 6);
      p.dirty = true;
      this.addFx('eat', p.x, p.y);
    } else if (it.k === 'wear') {
      const old = p[it.slot];
      p[it.slot] = s.i;
      p.inv[i] = old ? { i: old, n: 1 } : null;
      p.dirty = true;
      this.addFx('craft', p.x, p.y);
    } else if (it.k === 'bag') {
      if (p.bag) return this.note(p, 'You already wear a bag');
      p.bag = 1; p.inv[i] = null; p.dirty = true;
      this.addFx('craft', p.x, p.y);
    }
  }

  place(p, i, x, y) {
    if (i < 0 || i >= this.slots(p)) return;
    const s = p.inv[i];
    if (!s || ITEMS[s.i].k !== 'place') return;
    const t = s.i, d = ST[t];
    let mine = 0;
    for (const q of this.structs.values()) if (q.own === p.id) mine++;
    if (mine >= 150) return this.note(p, 'Too many structures');
    const dd = Math.hypot(x - p.x, y - p.y);
    if (dd > 200) { x = p.x + (x - p.x) / dd * 200; y = p.y + (y - p.y) / dd * 200; }
    if (d.snap) { x = Math.floor(x / SNAP) * SNAP + SNAP / 2; y = Math.floor(y / SNAP) * SNAP + SNAP / 2; }
    const why = this.canPlace(p, t, x, y);
    if (why) return this.note(p, why);
    s.n--; if (!s.n) p.inv[i] = null;
    p.dirty = true;
    this.addStruct(t, x, y, p.id);
    this.addFx('place', x, y);
  }

  interact(p) {
    let f = null, best = 95 * 95;
    this.sg.each(p.x, p.y, 95, s => {
      if (s.t !== 'door' && s.t !== 'chest' && s.t !== 'bed' && s.t !== 'campfire') return;
      const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2;
      if (d < best) { best = d; f = s; }
    });
    if (p.sleeping) { p.sleeping = false; return; }
    if (!f) return;
    if (f.t === 'door') { f.open = f.open ? 0 : 1; this.addFx('door', f.x, f.y); this.push({ k: 'su', id: f.id, hp: f.hp, open: f.open, fuel: f.fuel }); }
    else if (f.t === 'chest') p.chest = f.id;
    else if (f.t === 'campfire') {
      if (this.count(p, 'wood') < 1) return this.note(p, 'Add wood to the fire');
      if (f.fuel > 380) return this.note(p, 'The fire is full');
      this.take(p, 'wood', 1); f.fuel = Math.min(420, f.fuel + 45);
      this.addFx('fire', f.x, f.y);
      this.push({ k: 'su', id: f.id, hp: f.hp, open: f.open, fuel: f.fuel });
    } else if (f.t === 'bed') {
      if (this.time - p.lastHit < 6) return this.note(p, 'You cannot sleep right now');
      let danger = false;
      for (const a of this.animals.values()) if (a.k !== 'rabbit' && Math.hypot(a.x - p.x, a.y - p.y) < 380) danger = true;
      if (danger) return this.note(p, 'Enemies are too close to sleep');
      p.sleeping = true; p.sleepDark = darkOf(this.time) > .2; p.x = f.x; p.y = f.y; p.vx = p.vy = 0;
      this.addFx('sleep', p.x, p.y);
    }
  }

  chestMove(p, c, put) {
    const s = this.structs.get(p.chest);
    if (!s || !s.inv || Math.hypot(s.x - p.x, s.y - p.y) > 150) { p.chest = 0; return; }
    if (put) {
      const i = c.s | 0, it = p.inv[i];
      if (!it || i >= this.slots(p)) return;
      let rest = it.n;
      for (let k = 0; k < 12 && rest > 0; k++) { const q = s.inv[k]; if (q && q.i === it.i && ITEMS[it.i].k !== 'tool' && q.n < STACK) { const a = Math.min(rest, STACK - q.n); q.n += a; rest -= a; } }
      for (let k = 0; k < 12 && rest > 0; k++) if (!s.inv[k]) { const a = Math.min(rest, ITEMS[it.i].k === 'tool' || ITEMS[it.i].k === 'wear' || ITEMS[it.i].k === 'bag' ? 1 : STACK); s.inv[k] = { i: it.i, n: a }; rest -= a; }
      if (rest) p.inv[i].n = rest; else p.inv[i] = null;
      p.dirty = true;
    } else {
      const k = c.s | 0, it = s.inv[k];
      if (!it) return;
      const left = this.give(p, it.i, it.n);
      if (left) it.n = left; else s.inv[k] = null;
    }
    p.chestDirty = true;
  }

  hurt(p, dmg, src) {
    if (!p.alive) return;
    p.hp -= dmg; p.hurt = .25; p.lastHit = this.time;
    if (p.sleeping) p.sleeping = false;
    this.addFx('num', p.x, p.y - 30, Math.round(dmg));
    if (src && src.ctl) p.dmgBy = src.id;
    if (p.hp <= 0) this.die(p, src);
  }
  die(p, src) {
    p.alive = false; p.hp = 0; p.diedAt = this.time; p.deadT = 0; p.sleeping = false; p.chest = 0;
    this.dropAll(p);
    this.addFx('death', p.x, p.y);
    p.finalDays = this.days(p);
    p.lastCause = src && src.k ? (AN[src.k] ? AN[src.k].n : 'a creature') : src && src.ctl ? src.name : p.food <= 0 ? 'hunger' : p.water <= 0 ? 'thirst' : p.cold <= 0 ? 'the cold' : 'injuries';
    this.push({ k: 'dead', id: p.id, days: p.finalDays, kills: p.kills, cause: p.lastCause });
    if (src && src.ctl) src.kills++;
  }

  act(p) {
    const s = p.inv[p.sel], item = s ? ITEMS[s.i] : null, tool = item && item.k === 'tool' ? item : null;
    const dmg = tool ? tool.dmg : 4;
    p.cd = tool ? tool.cd : .55;
    p.swing = 1;
    const cx = p.x + Math.cos(p.a) * 50, cy = p.y + Math.sin(p.a) * 50, hr = 40;
    let best = 1e9, tg = null, kind = 0;
    for (const a of this.animals.values()) {
      const d = Math.hypot(a.x - cx, a.y - cy) - AN[a.k].r;
      if (d < hr && d < best) { best = d; tg = a; kind = 1; }
    }
    for (const q of this.players.values()) {
      if (q === p || !q.alive) continue;
      const d = Math.hypot(q.x - cx, q.y - cy) - 22;
      if (d < hr && d < best) { best = d; tg = q; kind = 2; }
    }
    this.W.grid.each(cx, cy, hr + 40, o => {
      if (o.left <= 0) return;
      const d = Math.hypot(o.x - cx, o.y - cy) - o.r;
      if (d < hr && d < best) { best = d; tg = o; kind = 3; }
    });
    this.sg.each(cx, cy, hr + 40, o => {
      if (o.own === p.id) return;
      const d = Math.hypot(o.x - cx, o.y - cy) - ST[o.t].hs;
      if (d < hr && d < best) { best = d; tg = o; kind = 4; }
    });
    this.addFx('swing', p.x, p.y);
    if (kind === 1) this.hitAnimal(p, tg, dmg);
    else if (kind === 2) { this.hurt(tg, dmg, p); tg.vx += Math.cos(p.a) * 160; tg.vy += Math.sin(p.a) * 160; this.addFx('hit', tg.x, tg.y, 0); if (tg.ctl === 'bot') tg.bd = { foe: p.id, t: this.time }; }
    else if (kind === 3) this.harvest(p, tg, tool);
    else if (kind === 4) this.hitStruct(p, tg, dmg * (tool && tool.pick ? 2.4 : 1));
    else if (this.W.at(p.x + Math.cos(p.a) * 44, p.y + Math.sin(p.a) * 44) >= TWA || this.W.at(p.x, p.y) >= TWA) {
      p.water = Math.min(100, p.water + 16);
      this.addFx('drink', p.x + Math.cos(p.a) * 40, p.y + Math.sin(p.a) * 40);
    }
  }

  hitAnimal(p, a, dmg) {
    const d = AN[a.k];
    a.hp -= dmg; a.flash = .2; a.hitBy = p.id; a.fear = 4;
    a.vx += Math.cos(p.a) * 150 / (a.k === 'dragon' ? 4 : 1); a.vy += Math.sin(p.a) * 150 / (a.k === 'dragon' ? 4 : 1);
    this.addFx('hit', a.x, a.y, 0);
    this.addFx('num', a.x, a.y - 24, Math.round(dmg));
    if (a.hp <= 0) {
      this.animals.delete(a.id);
      for (const [it, n, pr] of d.drops) if (this.rand() < pr) this.addDrop(it, n, a.x, a.y);
      p.kills++;
      this.addFx('kill', a.x, a.y);
    }
  }

  harvest(p, o, tool) {
    const def = RES[RK[o.k]], tier = tool && tool.pick ? tool.tier : 0;
    if (tier < def.need) {
      this.addFx('clank', o.x, o.y);
      return this.note(p, 'You need a ' + ['', 'wood', 'stone', 'gold'][def.need] + ' pickaxe or better');
    }
    let y = o.k === 0 ? 1 + tier : o.k === 1 ? tier : o.k === 2 ? tier - 1 : o.k === 3 ? tier - 2 : 1;
    y = Math.min(y, o.left);
    o.left -= y; o.hit = .2;
    let left = this.give(p, def.item, y);
    if (left) this.addDrop(def.item, left, p.x, p.y);
    this.addFx('harv', o.x, o.y, o.k);
    if (o.left <= 0) o.rt = 110 + this.rand() * 70;
    this.push({ k: 'r', i: o.i, l: o.left });
  }

  hitStruct(p, s, dmg) {
    s.hp -= dmg;
    this.addFx('hit', s.x, s.y, 1);
    if (s.hp <= 0) { this.addFx('break', s.x, s.y); this.delStruct(s); }
    else this.push({ k: 'su', id: s.id, hp: s.hp, open: s.open, fuel: s.fuel });
  }

  moveEnt(e, dt, r, sp) {
    const ox = e.x, oy = e.y;
    e.x += e.vx * dt; e.y += e.vy * dt;
    this.collide(e, r);
    return Math.hypot(e.x - ox, e.y - oy);
  }

  walk(p, dt, mx, my) {
    const l = Math.hypot(mx, my);
    if (l > 1) { mx /= l; my /= l; }
    const tt = this.W.at(p.x, p.y);
    const sp = 158 * (tt === TWA ? .62 : tt === TDP ? .5 : 1) * (p.cold < 10 ? .85 : 1);
    const k = Math.min(1, dt * 12);
    p.vx += (mx * sp - p.vx) * k; p.vy += (my * sp - p.vy) * k;
    this.moveEnt(p, dt, 22);
  }

  stepPlayer(p, dt) {
    p.cd -= dt; p.swing = Math.max(0, p.swing - dt * 4); p.hurt = Math.max(0, p.hurt - dt);
    const si = p.inv[p.sel];
    p.tool = si && ITEMS[si.i].k === 'tool' ? si.i : null;
    if (p.sleeping) { p.vx = p.vy = 0; return; }
    const i = p.inp;
    let mx = i.mx || 0, my = i.my || 0;
    const l = Math.hypot(mx, my);
    if (l > 1) { mx /= l; my /= l; }
    this.walk(p, dt, mx, my);
    if (p.chest) { const cs = this.structs.get(p.chest); if (!cs || Math.hypot(cs.x - p.x, cs.y - p.y) > 170) p.chest = 0; }
    p.a = i.a || 0;
    if (i.atk && p.cd <= 0) {
      const s = p.inv[p.sel], it = s ? ITEMS[s.i] : null;
      if (!it || it.k === 'tool' || it.k === 'mat' || it.k === 'wear' || it.k === 'bag') this.act(p);
      else if (it.k === 'food' && p.cd <= 0) { p.cd = .5; this.use(p, p.sel); }
    }
    if (p.knock) { p.knock = 0; }
  }

  statsStep(p, dt) {
    const d = darkOf(this.time), b = this.W.at(p.x, p.y);
    const slp = p.sleeping ? .4 : 1;
    p.food = Math.max(0, p.food - .5 * dt * slp);
    p.water = Math.max(0, p.water - (b === TW ? .6 : .78) * dt * slp);
    let base = 0;
    if (b === TW) base = lerp(1.25, 2.4, d); else base = d * .95;
    if (b === TWA) base += 1.3; else if (b === TDP) base += 2.1;
    if (p.head) base *= .75;
    if (p.body) base *= .52;
    const fire = this.fireNear(p, 200);
    if (fire) p.cold = Math.min(100, p.cold + 9 * dt);
    else if (base > 0) p.cold = Math.max(0, p.cold - base * dt);
    else p.cold = Math.min(100, p.cold + 3 * dt);
    let dm = 0;
    if (p.food <= 0) dm += 1.4;
    if (p.water <= 0) dm += 1.8;
    if (p.cold <= 0) dm += 2.2;
    if (dm > 0) { p.hp -= dm * dt; p.dmgT = (p.dmgT || 0) + dt; if (p.dmgT > 1) { p.dmgT = 0; p.hurt = .2; } if (p.hp <= 0) this.die(p, null); }
    else if (p.food > 20 && p.water > 20 && p.cold > 25) p.hp = Math.min(100, p.hp + (p.sleeping ? 3.4 : 1.3) * dt);
    if (p.sleeping && p.sleepDark && darkOf(this.time) === 0 && phaseOf(this.time) < .5) p.sleeping = false;
  }

  step(dt) {
    this.time += dt;
    const day = Math.floor(this.time / DAY) + 1;
    if (day !== this.day) { this.day = day; this.push({ k: 'day', d: day }); }
    const W = this.W;
    for (const o of W.res) {
      if (o.hit > 0) o.hit -= dt;
      if (o.left <= 0) {
        o.rt -= dt;
        if (o.rt <= 0) { o.left = o.max; this.push({ k: 'r', i: o.i, l: o.left }); }
      }
    }
    for (const p of this.players.values()) {
      if (!p.alive) { p.deadT += dt; continue; }
      if (p.ctl === 'bot') botThink(this, p, dt);
      this.stepPlayer(p, dt);
      this.statsStep(p, dt);
    }
    for (const p of this.players.values()) {
      if (p.ctl === 'bot' && !p.alive && p.deadT > 14) { this.respawn(p); p.bd = null; }
    }
    for (const a of [...this.animals.values()]) this.stepAnimal(a, dt);
    for (const q of [...this.projs.values()]) this.stepProj(q, dt);
    for (const d of [...this.drops.values()]) {
      d.t += dt; d.sk -= dt;
      if (d.t > 150) { this.drops.delete(d.id); continue; }
      for (const p of this.players.values()) {
        if (!p.alive || p.sleeping) continue;
        if (d.sk > 0 && d.skip === p.id) continue;
        if ((p.x - d.x) ** 2 + (p.y - d.y) ** 2 < 38 * 38) {
          const left = this.give(p, d.i, d.n);
          if (left < d.n) { this.addFx('pick', d.x, d.y); }
          if (left) d.n = left; else { this.drops.delete(d.id); }
          break;
        }
      }
    }
    for (const s of this.structs.values()) {
      if (s.t === 'campfire' && s.fuel > 0) {
        const was = s.fuel > 0;
        s.fuel -= dt;
        if (was && s.fuel <= 0) { s.fuel = 0; this.push({ k: 'su', id: s.id, hp: s.hp, open: s.open, fuel: 0 }); }
      }
    }
    this.spikeStep(dt);
    this.spawnStep(dt);
    this.lbT -= dt;
    if (this.lbT <= 0) { this.lbT = 1.5; this.lb = [...this.players.values()].map(p => [p.id, +this.days(p).toFixed(1), p.kills, p.alive ? 1 : 0]).sort((a, b) => b[1] - a[1]).slice(0, 8); }
  }

  spikeStep(dt) {
    if (!this.spikes.length) return;
    const ents = [...this.players.values()].filter(p => p.alive), ans = [...this.animals.values()];
    for (const s of this.spikes) {
      const d = ST[s.t];
      for (const e of ents) {
        if (e.id === s.own) continue;
        e.spk -= dt;
        if (Math.abs(e.x - s.x) < d.hs + 8 && Math.abs(e.y - s.y) < d.hs + 8 && e.spk <= 0) {
          e.spk = .6; this.hurt(e, d.dmg, null); s.hp -= 2; this.addFx('hit', e.x, e.y, 2);
        }
      }
      for (const e of ans) {
        e.spk = (e.spk || 0) - dt;
        if (Math.abs(e.x - s.x) < d.hs + 6 && Math.abs(e.y - s.y) < d.hs + 6 && e.spk <= 0) {
          e.spk = .6; e.hp -= d.dmg; e.flash = .2; s.hp -= 2; this.addFx('hit', e.x, e.y, 2);
          if (e.hp <= 0) { this.animals.delete(e.id); for (const [it, n, pr] of AN[e.k].drops) if (this.rand() < pr) this.addDrop(it, n, e.x, e.y); }
        }
      }
      if (s.hp <= 0) { this.delStruct(s); break; }
    }
  }

  leaderboard() { return this.lb; }

  saveState() {
    const res = [];
    for (const o of this.W.res) if (o.left !== o.max) res.push([o.i, o.left, Math.round(o.rt)]);
    const structs = [...this.structs.values()].map(s => ({ id: s.id, t: s.t, x: s.x, y: s.y, own: s.own, hp: s.hp, open: s.open, fuel: s.fuel, inv: s.inv }));
    const players = [...this.players.values()].map(p => ({
      id: p.id, name: p.name, color: p.color, ctl: p.ctl, x: p.x, y: p.y, hp: p.hp, food: p.food, water: p.water, cold: p.cold, inv: p.inv, sel: p.sel, bag: p.bag, head: p.head, body: p.body,
      alive: p.alive, born: p.born, kills: p.kills, crafted: p.crafted, diedAt: p.diedAt, finalDays: p.finalDays
    }));
    return { v: 1, seed: this.seed, time: this.time, nextId: this.nextId, res, structs, players, solo: this.solo };
  }

  loadState(st) {
    this.time = st.time; this.nextId = Math.max(this.nextId, st.nextId);
    for (const [i, l, rt] of st.res) { const o = this.W.res[i]; if (o) { o.left = l; o.rt = rt; } }
    for (const s of st.structs) {
      const q = this.addStruct(s.t, s.x, s.y, s.own, { id: s.id, hp: s.hp, open: s.open, fuel: s.fuel, inv: s.inv || null });
      if (s.inv) q.inv = s.inv;
    }
    this.day = Math.floor(this.time / DAY) + 1;
    return st.players;
  }
}

Sim.prototype.spawnAnimal = function (k, x, y) {
  const d = AN[k];
  const a = { id: this.id(), k, x, y, a: this.rand() * 6.283, vx: 0, vy: 0, hp: d.hp, mhp: d.hp, cd: 0, wt: 0, wa: this.rand() * 6.283, idle: 0, flash: 0, fear: 0, fb: 2, stuck: 0, sideT: 0, side: 1, anim: 0, w: this.W.at(x, y) === TW ? 1 : 0, hitBy: 0 };
  this.animals.set(a.id, a);
  return a;
};

Sim.prototype.stepAnimal = function (a, dt) {
  const d = AN[a.k], dark = darkOf(this.time);
  a.flash = Math.max(0, a.flash - dt); a.cd -= dt; a.fear -= dt; a.fb -= dt; a.sideT -= dt; a.wt -= dt;
  let tp = null, td = 1e9;
  for (const p of this.players.values()) {
    if (!p.alive || (a.k !== 'rabbit' && a.k !== 'dragon' && this.time - p.born < 10 && a.fear <= 0)) continue;
    const q = Math.hypot(p.x - a.x, p.y - a.y);
    if (q < td) { td = q; tp = p; }
  }
  let ax = 0, ay = 0, spd = 0, mode = 0;
  if (a.k === 'rabbit') {
    if (tp && (td < 210 || a.fear > 0) && td < 700) { mode = 1; ax = a.x - tp.x; ay = a.y - tp.y; spd = d.sp; }
  } else {
    const aggro = d.aggro * (a.k === 'wolf' ? .5 + .8 * dark : 1) * (tp && tp.sleeping ? .55 : 1);
    if (tp && (td < aggro || (a.fear > 0 && td < aggro * 2))) {
      mode = 2; ax = tp.x - a.x; ay = tp.y - a.y; spd = d.sp * (td < aggro * .35 ? 1 : .86);
      if (td < d.r + 24 + 6 && a.cd <= 0) {
        a.cd = d.cd; this.hurt(tp, d.dmg * (.85 + this.rand() * .3), a); this.addFx('bite', tp.x, tp.y);
      }
      if (a.k === 'dragon' && td > 150 && td < 540 && a.fb <= 0) {
        a.fb = 2.6 + this.rand() * 1.4;
        const an = Math.atan2(tp.y - a.y, tp.x - a.x) + (this.rand() - .5) * .25;
        const q = { id: this.id(), x: a.x + Math.cos(an) * 60, y: a.y + Math.sin(an) * 60, vx: Math.cos(an) * 360, vy: Math.sin(an) * 360, life: 1.7, dmg: 22, o: a.id };
        this.projs.set(q.id, q);
        this.addFx('roar', a.x, a.y);
      }
    }
  }
  if (!mode) {
    if (a.wt <= 0) { a.wt = 1.5 + this.rand() * 3.5; a.wa = this.rand() * 6.283; a.idle = this.rand() < .45 ? 1 : 0; }
    ax = Math.cos(a.wa); ay = Math.sin(a.wa); spd = a.idle ? 0 : d.sp * .32;
  }
  a.mode = mode;
  let hd = Math.atan2(ay, ax);
  if (a.sideT > 0) hd += a.side * 1.3;
  const tvx = spd ? Math.cos(hd) * spd : 0, tvy = spd ? Math.sin(hd) * spd : 0;
  const k = Math.min(1, dt * 8);
  a.vx += (tvx - a.vx) * k; a.vy += (tvy - a.vy) * k;
  const nx = a.x + a.vx * dt * 6, ny = a.y + a.vy * dt * 6;
  if (this.W.at(nx, ny) >= TWA && this.W.at(a.x, a.y) < TWA) { a.vx = a.vy = 0; if (!mode) { a.wa += 2.2; a.wt = .8; } else { a.sideT = .6; } }
  const moved = this.moveEnt(a, dt, d.r);
  if (spd && moved < spd * dt * .3) { a.stuck += dt; if (a.stuck > .35) { a.stuck = 0; a.sideT = .8; a.side = this.rand() < .5 ? -1 : 1; if (!mode) { a.wa += 2; } } } else a.stuck = 0;
  if (Math.hypot(a.vx, a.vy) > 8) { a.a = lerpAng(a.a, Math.atan2(a.vy, a.vx), Math.min(1, dt * 9)); a.anim += dt * Math.hypot(a.vx, a.vy) * .06; }
};

Sim.prototype.stepProj = function (q, dt) {
  q.life -= dt;
  q.x += q.vx * dt; q.y += q.vy * dt;
  let hit = q.life <= 0;
  if (!hit) for (const p of this.players.values()) {
    if (p.alive && Math.hypot(p.x - q.x, p.y - q.y) < 40) { this.hurt(p, q.dmg, { k: 'dragon' }); hit = true; break; }
  }
  if (!hit) this.sg.each(q.x, q.y, 30, s => {
    if (!hit && ST[s.t].solid && this.boxHit(s, q.x, q.y, 12)) { hit = true; s.hp -= 40; if (s.hp <= 0) this.delStruct(s); else this.push({ k: 'su', id: s.id, hp: s.hp, open: s.open, fuel: s.fuel }); }
  });
  if (!hit) this.W.grid.each(q.x, q.y, 30, o => { if (!hit && o.left > 0 && Math.hypot(o.x - q.x, o.y - q.y) < o.r + 10) hit = true; });
  if (hit) { this.projs.delete(q.id); this.addFx('boom', q.x, q.y); }
};

Sim.prototype.spawnStep = function (dt) {
  this.spawnT -= dt; this.dragonT -= dt;
  if (this.spawnT > 0) return;
  this.spawnT = 1.1;
  const hum = [...this.players.values()].filter(p => p.alive);
  if (!hum.length) return;
  const cnt = { rabbit: 0, wolf: 0, spider: 0, dragon: 0 };
  for (const a of this.animals.values()) {
    cnt[a.k]++;
    let m = 1e9;
    for (const p of hum) m = Math.min(m, Math.hypot(p.x - a.x, p.y - a.y));
    if (m > (a.k === 'dragon' ? 3200 : 2100)) this.animals.delete(a.id);
  }
  const dark = darkOf(this.time);
  const caps = { rabbit: 40, wolf: 12 + Math.round(dark * 8), spider: 10 + Math.round(dark * 6), dragon: 2 };
  const p = hum[Math.floor(this.rand() * hum.length)];
  const an = this.rand() * 6.283, dist = 650 + this.rand() * 750;
  const x = p.x + Math.cos(an) * dist, y = p.y + Math.sin(an) * dist;
  if (x < 80 || y < 80 || x > WORLD - 80 || y > WORLD - 80) return;
  for (const q of hum) if (Math.hypot(q.x - x, q.y - y) < 560) return;
  const tt = this.W.at(x, y);
  if (tt >= TWA || tt === TS) return;
  let free = true;
  this.W.grid.each(x, y, 50, o => { if (o.left > 0 && Math.hypot(o.x - x, o.y - y) < o.r + 30) free = false; });
  if (!free) return;
  const r = this.rand();
  let k = null;
  if (tt === TF) k = r < .5 ? 'rabbit' : r < .78 ? 'wolf' : 'spider';
  else k = r < .35 ? 'rabbit' : 'wolf';
  if (cnt[k] < caps[k]) this.spawnAnimal(k, x, y);
  if (cnt.dragon < caps.dragon && this.dragonT <= 0 && tt === TW && y < 1200) {
    let far = true;
    for (const q of hum) if (Math.hypot(q.x - x, q.y - y) < 1000) far = false;
    if (far) { this.spawnAnimal('dragon', x, y); this.dragonT = 120; }
  }
};

Sim.prototype.populate = function () {
  const rs = mulberry(this.seed ^ 0x9e3779b9);
  let n = 0, guard = 0;
  const want = { rabbit: 34, wolf: 12, spider: 9, dragon: 2 };
  const have = { rabbit: 0, wolf: 0, spider: 0, dragon: 0 };
  while (n < 75 && guard++ < 3000) {
    const x = 100 + rs() * (WORLD - 200), y = 100 + rs() * (WORLD - 200);
    const tt = this.W.at(x, y);
    if (tt >= TWA || tt === TS) continue;
    let near = false;
    for (const p of this.players.values()) if (Math.hypot(p.x - x, p.y - y) < 700) near = true;
    if (near) continue;
    let k;
    const r = rs();
    if (tt === TF) k = r < .5 ? 'rabbit' : r < .78 ? 'wolf' : 'spider'; else k = r < .12 && y < 1200 ? 'dragon' : r < .4 ? 'rabbit' : 'wolf';
    if (have[k] >= want[k]) continue;
    have[k]++; n++;
    this.spawnAnimal(k, x, y);
  }
  this.dragonT = 60;
};

function botFindRes(sim, p, kind, maxd) {
  let best = null, bd = maxd * maxd;
  sim.W.grid.each(p.x, p.y, maxd, o => {
    if (o.k !== kind || o.left <= 0) return;
    const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
    if (d < bd) { bd = d; best = o; }
  });
  return best;
}
function botFindWater(sim, p) {
  for (let r = 60; r <= 1400; r += 60) {
    let best = null, bd = 1e12;
    for (let a = 0; a < 24; a++) {
      const x = p.x + Math.cos(a * .2618) * r, y = p.y + Math.sin(a * .2618) * r;
      if (sim.W.at(x, y) >= TWA && x > 40 && y > 40 && x < WORLD - 40 && y < WORLD - 40) { const d = (x - p.x) ** 2 + (y - p.y) ** 2; if (d < bd) { bd = d; best = { x, y }; } }
    }
    if (best) return best;
  }
  return null;
}
function botTier(sim, p, pick) {
  let t = 0;
  for (const s of p.inv) if (s) { const it = ITEMS[s.i]; if (it.k === 'tool' && !!it.pick === pick && it.tier > t) t = it.tier; }
  return t;
}
function botSlot(sim, p, pick) {
  let t = 0, si = -1;
  for (let i = 0; i < 8; i++) { const s = p.inv[i]; if (s) { const it = ITEMS[s.i]; if (it.k === 'tool' && !!it.pick === pick && it.tier > t) { t = it.tier; si = i; } } }
  return si;
}
const BOT_PLAN = ['pick_wood', 'sword_wood', 'workbench', 'pick_stone', 'sword_stone', 'hat', 'coat', 'furnace', 'pick_gold', 'sword_gold', 'bag', 'pick_diamond', 'sword_diamond'];

function botNext(sim, p) {
  for (const id of BOT_PLAN) {
    const it = ITEMS[id];
    if (it.k === 'tool') { if (botTier(sim, p, !!it.pick) >= it.tier) continue; }
    else if (id === 'workbench') { if (sim.near(p, 'workbench', 600) || sim.count(p, 'workbench')) continue; }
    else if (id === 'furnace') { if (sim.near(p, 'furnace', 600) || sim.count(p, 'furnace')) continue; }
    else if (it.k === 'wear') { if (p[it.slot]) continue; if (sim.count(p, 'fur') < RBY[id].in.fur) continue; }
    else if (id === 'bag') { if (p.bag || sim.count(p, 'fur') < 6) continue; }
    return id;
  }
  return null;
}

function botThink(sim, p, dt) {
  const b = p.bd || (p.bd = { thinkT: 0, mode: '', tx: 0, ty: 0, wa: 0, wt: 0, lx: p.x, ly: p.y, st: 0, ct: 0, foe: 0, t: 0, side: 0 });
  const inp = p.inp;
  b.thinkT -= dt; b.ct -= dt; b.side -= dt;
  if (b.foe && sim.time - b.t > 15) b.foe = 0;
  if (b.thinkT <= 0) {
    b.thinkT = .25 + Math.random() * .1;
    botDecide(sim, p, b);
  }
  let tx = b.tx, ty = b.ty, mx = 0, my = 0;
  if (b.mode && b.mode !== 'idle') {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (b.mode === 'flee') { mx = -dx / (d || 1); my = -dy / (d || 1); }
    else if (d > b.stop) { mx = dx / d; my = dy / d; }
    if (b.side > 0) { const c = Math.cos(1.2 * b.sd), s = Math.sin(1.2 * b.sd); const nx = mx * c - my * s, ny = mx * s + my * c; mx = nx; my = ny; }
    if (b.mode !== 'flee' || true) inp.a = Math.atan2(dy, dx) + (b.mode === 'flee' ? Math.PI : 0);
  }
  inp.mx = mx; inp.my = my;
  inp.atk = b.act ? 1 : 0;
  b.st += dt;
  if (b.st > .7) {
    if (Math.hypot(p.x - b.lx, p.y - b.ly) < 10 && (mx || my) && !b.act) { b.side = .9; b.sd = Math.random() < .5 ? 1 : -1; }
    b.lx = p.x; b.ly = p.y; b.st = 0;
  }
}

function botDecide(sim, p, b) {
  b.act = 0; b.stop = 10;
  const dark = darkOf(sim.time);
  let foe = null, fd = 1e9;
  for (const a of sim.animals.values()) {
    if (a.k === 'rabbit') continue;
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d < 340 && d < fd) { fd = d; foe = a; }
  }
  const sw = botTier(sim, p, false), swSlot = botSlot(sim, p, false);
  if (foe) {
    const strong = foe.k === 'dragon' || (foe.k === 'wolf' && sw < 1) || p.hp < 38;
    if (strong) { b.mode = 'flee'; b.tx = foe.x; b.ty = foe.y; return; }
    b.mode = 'goto'; b.tx = foe.x; b.ty = foe.y; b.stop = 26;
    if (swSlot >= 0) p.sel = swSlot;
    if (fd < 70) b.act = 1;
    p.inp.a = Math.atan2(foe.y - p.y, foe.x - p.x);
    return;
  }
  if (b.foe) {
    const q = sim.players.get(b.foe);
    if (q && q.alive && Math.hypot(q.x - p.x, q.y - p.y) < 300 && sw >= 1) { b.mode = 'goto'; b.tx = q.x; b.ty = q.y; b.stop = 26; p.sel = swSlot; if (Math.hypot(q.x - p.x, q.y - p.y) < 70) b.act = 1; return; }
  }
  const slot = id => p.inv.findIndex((s, i) => s && s.i === id && i < sim.slots(p));
  const eat = () => {
    for (const id of ['cooked', 'berry', 'meat']) { const i = slot(id); if (i >= 0 && !(id === 'meat' && sim.fireNear(p, 150) === null && p.food > 25)) { sim.cmd(p, { c: 'use', s: i }); return true; } }
    return false;
  };
  if (p.food < 55 && b.ct <= 0) { b.ct = .8; if (eat()) return; }
  const fire = sim.fireNear(p, 260);
  if (sim.fireNear(p, 150) && slot('meat') >= 0 && b.ct <= 0) { b.ct = .5; sim.cmd(p, { c: 'use', s: slot('meat') }); }
  if (p.water < 42) {
    if (b.wp === undefined || b.wpt < sim.time - 30) { b.wp = botFindWater(sim, p); b.wpt = sim.time; }
    if (b.wp) {
      const d = Math.hypot(b.wp.x - p.x, b.wp.y - p.y);
      b.mode = 'goto'; b.tx = b.wp.x; b.ty = b.wp.y; b.stop = 4;
      if (d < 70 || sim.W.at(p.x, p.y) >= TWA) { b.act = 1; p.inp.a = Math.atan2(b.wp.y - p.y, b.wp.x - p.x); b.mode = 'idle'; b.stop = 0; p.inp.mx = p.inp.my = 0; }
      return;
    }
  }
  if (p.food < 50) {
    const bush = botFindRes(sim, p, 4, 1100);
    if (bush) return botWork(sim, p, b, bush);
    let rb = null, rd = 700;
    for (const a of sim.animals.values()) if (a.k === 'rabbit') { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < rd) { rd = d; rb = a; } }
    if (rb) { b.mode = 'goto'; b.tx = rb.x; b.ty = rb.y; b.stop = 26; if (swSlot >= 0) p.sel = swSlot; if (rd < 70) b.act = 1; p.inp.a = Math.atan2(rb.y - p.y, rb.x - p.x); return; }
  }
  if (dark > .3 || p.cold < 50) {
    if (fire) {
      const d = Math.hypot(fire.x - p.x, fire.y - p.y);
      b.mode = d > 90 ? 'goto' : 'idle'; b.tx = fire.x; b.ty = fire.y; b.stop = 70;
      if (d < 100 && fire.t === 'campfire' && fire.fuel < 70 && sim.count(p, 'wood') > 0 && b.ct <= 0) { b.ct = 2; sim.cmd(p, { c: 'int' }); }
      if (d < 100 && dark > .6 && p.food > 30 && p.water > 30) return;
      if (d < 100) return;
      return;
    }
    if (sim.count(p, 'campfire') > 0) { const i = slot('campfire'); sim.cmd(p, { c: 'place', s: i, x: p.x + 60, y: p.y }); b.ct = 1; return; }
    if (sim.count(p, 'wood') >= 12) { sim.cmd(p, { c: 'craft', r: 'campfire' }); return; }
    const tr = botFindRes(sim, p, 0, 900);
    if (tr) return botWork(sim, p, b, tr);
  }
  const nx = botNext(sim, p);
  if (nx) {
    const r = RBY[nx];
    if (sim.recipeOk(p, r)) {
      if (r.st && !sim.station(p, r.st)) {
        let s = sim.near(p, r.st === 1 ? 'workbench' : 'furnace', 900) || (r.st === 1 ? sim.near(p, 'furnace', 900) : null);
        if (s) { b.mode = 'goto'; b.tx = s.x; b.ty = s.y; b.stop = 100; return; }
        const need = r.st === 1 ? 'workbench' : 'furnace';
        if (sim.count(p, need) > 0) { sim.cmd(p, { c: 'place', s: slot(need), x: p.x + 70, y: p.y }); return; }
        if (sim.recipeOk(p, RBY[need]) && (need !== 'furnace' || sim.station(p, 1))) { sim.cmd(p, { c: 'craft', r: need }); return; }
      } else { sim.cmd(p, { c: 'craft', r: nx }); if (p.sel > 7) p.sel = 0; const it = ITEMS[nx]; if (it.k === 'wear' || it.k === 'bag') { const i = slot(nx); if (i >= 0) sim.cmd(p, { c: 'use', s: i }); } if (it.k === 'place' && nx !== 'workbench' && nx !== 'furnace') { } return; }
    }
    let missing = null, ratio = 2;
    for (const k in r.in) { const q = sim.count(p, k) / r.in[k]; if (q < ratio && q < 1) { ratio = q; missing = k; } }
    if (r.st && !sim.station(p, r.st) && !sim.near(p, r.st === 1 ? 'workbench' : 'furnace', 900)) {
      const need = r.st === 1 ? 'workbench' : 'furnace';
      const nr = RBY[need];
      for (const k in nr.in) { const q = sim.count(p, k) / nr.in[k]; if (q < ratio && q < 1 && !(need === 'furnace' && sim.count(p, 'workbench') === 0 && !sim.near(p, 'workbench', 900))) { ratio = q; missing = k; } }
    }
    if (missing) {
      const kind = { wood: 0, stone: 1, gold: 2, diamond: 3 }[missing];
      if (kind !== undefined) {
        const need = RES[RK[kind]].need;
        if (botTier(sim, p, true) >= need) { const o = botFindRes(sim, p, kind, 1600); if (o) return botWork(sim, p, b, o); }
        else { const o = botFindRes(sim, p, 0, 1600); if (o) return botWork(sim, p, b, o); }
      }
      if (missing === 'fur') {
        let rb = null, rd = 900;
        for (const a of sim.animals.values()) if (a.k === 'rabbit' || a.k === 'wolf') { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < rd) { rd = d; rb = a; } }
        if (rb && (rb.k === 'rabbit' || sw >= 1)) { b.mode = 'goto'; b.tx = rb.x; b.ty = rb.y; b.stop = 26; if (swSlot >= 0) p.sel = swSlot; if (rd < 70) b.act = 1; p.inp.a = Math.atan2(rb.y - p.y, rb.x - p.x); return; }
      }
    }
  }
  const tr = botFindRes(sim, p, 0, 1200);
  if (tr && sim.count(p, 'wood') < 60) return botWork(sim, p, b, tr);
  if (b.wt === undefined || b.wt < sim.time) { b.wt = sim.time + 4 + Math.random() * 5; b.wx = clamp(p.x + (Math.random() - .5) * 900, 150, WORLD - 150); b.wy = clamp(p.y + (Math.random() - .5) * 900, 150, WORLD - 150); }
  b.mode = 'goto'; b.tx = b.wx; b.ty = b.wy; b.stop = 30;
}

function botWork(sim, p, b, o) {
  const d = Math.hypot(o.x - p.x, o.y - p.y);
  b.mode = 'goto'; b.tx = o.x; b.ty = o.y; b.stop = o.r + 20;
  const pk = botSlot(sim, p, true);
  if (pk >= 0) p.sel = pk; else { const e = p.inv.findIndex((s, i) => !s && i < 8); if (e >= 0) p.sel = e; }
  if (d < o.r + 52) { b.act = 1; p.inp.a = Math.atan2(o.y - p.y, o.x - p.x); }
}

const OUT = '#1f2a1c';
const SPS = 2;
const sprCache = new Map();
function spr(key, w, h, fn) {
  let c = sprCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = Math.ceil(w * SPS); c.height = Math.ceil(h * SPS);
  const g = c.getContext('2d');
  g.scale(SPS, SPS); g.translate(w / 2, h / 2);
  g.lineJoin = 'round'; g.lineCap = 'round';
  fn(g);
  c._w = w; c._h = h;
  sprCache.set(key, c);
  return c;
}
function blit(ctx, c, x, y, sc) {
  sc = sc || 1;
  ctx.drawImage(c, x - c._w / 2 * sc, y - c._h / 2 * sc, c._w * sc, c._h * sc);
}
function poly(g, pts) {
  g.beginPath();
  pts.forEach((p, i) => { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
  g.closePath();
}
function fs(g, fill, stroke, lw) {
  g.fillStyle = fill; g.fill();
  g.lineWidth = lw || 3; g.strokeStyle = stroke || OUT; g.stroke();
}
function blobPts(R, n, r, j) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = r * (1 - j + R() * j * 2); pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
  return pts;
}
function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); }

function drawOak(g, v) {
  const R = mulberry(77 + v * 13);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(6, 10, 54, 48, 0, 0, 7); g.fill();
  const cs = [[0, 0, 34]];
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + R() * .4, d = 26 + R() * 6; cs.push([Math.cos(a) * d, Math.sin(a) * d, 22 + R() * 7]); }
  g.lineWidth = 8; g.strokeStyle = OUT;
  cs.forEach(c => { circ(g, c[0], c[1], c[2]); g.stroke(); });
  cs.forEach((c, i) => { circ(g, c[0], c[1], c[2]); g.fillStyle = i % 2 ? '#3a9b3f' : '#2f8a37'; g.fill(); });
  cs.forEach((c, i) => { circ(g, c[0] - c[2] * .25, c[1] - c[2] * .3, c[2] * .6); g.fillStyle = i % 2 ? '#5bbd4c' : '#4aae46'; g.fill(); });
  g.fillStyle = 'rgba(255,255,255,.18)';
  for (let i = 0; i < 6; i++) { circ(g, (R() - .5) * 60, (R() - .5) * 60, 3 + R() * 3); g.fill(); }
}
function drawPine(g, v) {
  const R = mulberry(31 + v * 7);
  g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(6, 10, 50, 46, 0, 0, 7); g.fill();
  const lay = [[50, '#26603f'], [38, '#2f7a4d'], [26, '#3a9460']];
  lay.forEach(([r, c], k) => {
    const pts = [], n = 9, rot = k * .35 + R() * .2;
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832 + rot, d = i % 2 ? r * .6 : r; pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
    poly(g, pts); fs(g, c, '#15301f', 3.5);
    const sp = [];
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.2832 + rot, d = i % 2 ? r * .46 : r * .8; sp.push([Math.cos(a) * d - 4, Math.sin(a) * d - 5]); }
    poly(g, sp); g.fillStyle = 'rgba(245,250,255,.92)'; g.fill();
  });
  circ(g, 0, 0, 7); fs(g, '#e8f1f8', '#15301f', 2);
}
function drawPalm(g, v) {
  const R = mulberry(5 + v * 11);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(6, 10, 50, 44, 0, 0, 7); g.fill();
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.2832 + R() * .3, L = 50 + R() * 8;
    g.save(); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .5, -16, L, 0); g.quadraticCurveTo(L * .5, 16, 0, 0);
    g.fillStyle = i % 2 ? '#3f9d45' : '#33893b'; g.fill(); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke();
    g.beginPath(); g.moveTo(6, 0); g.lineTo(L * .85, 0); g.strokeStyle = 'rgba(20,70,30,.7)'; g.lineWidth = 1.6; g.stroke();
    g.restore();
  }
  circ(g, 0, 0, 9); fs(g, '#8a5a2c', OUT, 3);
  circ(g, -3, -3, 3); g.fillStyle = '#c28a4e'; g.fill();
}
function stumpSpr(g) {
  circ(g, 0, 0, 22); fs(g, '#9a6b38', OUT, 3);
  circ(g, 0, 0, 14); g.strokeStyle = '#6e4a24'; g.lineWidth = 2; g.stroke();
  circ(g, 0, 0, 6); g.stroke();
}
function drawStone(g, v, kind) {
  const R = mulberry(901 + v * 17);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(5, 8, 44, 38, 0, 0, 7); g.fill();
  const pts = blobPts(R, 9, 36, .14);
  poly(g, pts); fs(g, kind === 3 ? '#8aa6b8' : '#a3adb7', kind === 3 ? '#2b4756' : '#3b434b', 3.5);
  const hi = pts.slice(0, 5).map(p => [p[0] * .72 - 3, p[1] * .72 - 4]);
  poly(g, hi); g.fillStyle = kind === 3 ? '#a9c6d6' : '#c5ced6'; g.fill();
  const lo = pts.slice(5).map(p => [p[0] * .8, p[1] * .8]);
  poly(g, lo); g.fillStyle = 'rgba(40,50,60,.22)'; g.fill();
  g.strokeStyle = 'rgba(40,50,60,.45)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-10, -2); g.lineTo(-2, 8); g.lineTo(6, 4); g.stroke();
  if (kind === 2) {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 6.2832 + .5, d = 14 + (i % 2) * 8, x = Math.cos(a) * d, y = Math.sin(a) * d;
      poly(g, blobPts(mulberry(i + v), 6, 9, .18).map(p => [p[0] + x, p[1] + y])); fs(g, '#ffd23f', '#7a5a0c', 2.4);
      circ(g, x - 2.5, y - 2.5, 2.4); g.fillStyle = '#fff3b0'; g.fill();
    }
  } else if (kind === 3) {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * 6.2832 + .3, d = 16 + (i % 2) * 6;
      g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(a + 1.57);
      poly(g, [[0, -15], [7, -4], [5, 9], [-5, 9], [-7, -4]]); fs(g, i % 2 ? '#7be8f4' : '#a8f3fa', '#1d6a7c', 2.4);
      g.beginPath(); g.moveTo(-1, -12); g.lineTo(-3, 3); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; g.stroke();
      g.restore();
    }
  }
}
function drawBush(g, v, full) {
  const R = mulberry(41 + v * 5);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(4, 8, 32, 28, 0, 0, 7); g.fill();
  const cs = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + R(), d = 12 + R() * 6; cs.push([Math.cos(a) * d, Math.sin(a) * d, 14 + R() * 4]); }
  cs.push([0, 0, 18]);
  g.lineWidth = 7; g.strokeStyle = OUT;
  cs.forEach(c => { circ(g, c[0], c[1], c[2]); g.stroke(); });
  cs.forEach((c, i) => { circ(g, c[0], c[1], c[2]); g.fillStyle = full ? (i % 2 ? '#3f9b3d' : '#358f36') : (i % 2 ? '#7d8a45' : '#6f7b3d'); g.fill(); });
  if (full) for (let i = 0; i < 7; i++) {
    const a = R() * 6.2832, d = 4 + R() * 20, x = Math.cos(a) * d, y = Math.sin(a) * d;
    circ(g, x, y, 4.2); fs(g, '#e23b4e', '#6b1020', 1.8);
    circ(g, x - 1.3, y - 1.3, 1.2); g.fillStyle = '#ffd0d6'; g.fill();
  }
}

function plank(g, w, h, base, line, n) {
  g.fillStyle = base; g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = line; g.lineWidth = 1.8;
  for (let i = 1; i < n; i++) { const y = -h / 2 + h * i / n; g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); }
}
function drawStruct(g, t) {
  const d = ST[t], hs = d.hs;
  g.fillStyle = 'rgba(0,0,0,.2)';
  if (t.startsWith('wall') || t === 'door') {
    const wood = t === 'wall_wood' || t === 'door', gold = t === 'wall_gold';
    g.fillRect(-hs + 3, -hs + 4, hs * 2, hs * 2);
    g.beginPath(); g.rect(-hs, -hs, hs * 2, hs * 2); g.save(); g.clip();
    if (wood) plank(g, hs * 2, hs * 2, t === 'door' ? '#b5824a' : '#a8743c', '#6e4a24', 4);
    else {
      g.fillStyle = gold ? '#e8b830' : '#a9b2bb'; g.fillRect(-hs, -hs, hs * 2, hs * 2);
      g.strokeStyle = gold ? '#8f6a10' : '#69737d'; g.lineWidth = 1.8;
      for (let r = 0; r < 4; r++) {
        const y = -hs + r * hs / 2; g.beginPath(); g.moveTo(-hs, y); g.lineTo(hs, y); g.stroke();
        for (let c = (r % 2 ? 0 : 1); c < 3; c++) { const x = -hs + c * hs * .66 + (r % 2 ? 0 : -hs * .33); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + hs / 2); g.stroke(); }
      }
      g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(-hs, -hs, hs * 2, 5);
    }
    g.restore();
    g.lineWidth = 4; g.strokeStyle = wood ? '#3d2a14' : gold ? '#5c4208' : '#3b434b'; g.strokeRect(-hs, -hs, hs * 2, hs * 2);
    if (t === 'door') { circ(g, hs * .5, 0, 5); fs(g, '#e8c25a', '#5c4208', 2); g.beginPath(); g.moveTo(-hs + 4, -hs + 14); g.lineTo(-hs + 14, -hs + 14); g.moveTo(-hs + 4, hs - 14); g.lineTo(-hs + 14, hs - 14); g.strokeStyle = '#3a3a3a'; g.lineWidth = 3; g.stroke(); }
  } else if (t.startsWith('spike')) {
    const c = t === 'spike' ? ['#b88a50', '#6a4620'] : t === 'spike_stone' ? ['#b4bcc4', '#4a525a'] : ['#f0c040', '#7a5a0c'];
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(2, 4, hs, hs, 0, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 18, y = (Math.floor(i / 3) - 1) * 18;
      poly(g, [[x, y - 10], [x + 9, y + 8], [x - 9, y + 8]]); fs(g, c[0], c[1], 2.4);
      g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x - 2, y + 4); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.5; g.stroke();
    }
  } else if (t === 'chest') {
    g.fillRect(-hs + 3, -hs + 4, hs * 2, hs * 2);
    g.beginPath(); g.roundRect(-hs, -hs, hs * 2, hs * 2, 6); fs(g, '#a8743c', '#3d2a14', 3.5);
    g.strokeStyle = '#6e4a24'; g.lineWidth = 1.6;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-hs + 3, -hs + i * hs / 2); g.lineTo(hs - 3, -hs + i * hs / 2); g.stroke(); }
    g.fillStyle = '#8f9aa5'; g.fillRect(-hs, -6, hs * 2, 12); g.strokeStyle = '#3b434b'; g.lineWidth = 2; g.strokeRect(-hs, -6, hs * 2, 12);
    g.fillRect(-hs + 8, -hs, 8, hs * 2); g.fillRect(hs - 16, -hs, 8, hs * 2);
    circ(g, 0, 0, 6); fs(g, '#f2c230', '#5c4208', 2);
  } else if (t === 'workbench') {
    g.fillRect(-hs + 3, -hs + 4, hs * 2, hs * 2);
    g.beginPath(); g.roundRect(-hs, -hs, hs * 2, hs * 2, 5); fs(g, '#b58650', '#3d2a14', 3.5);
    g.strokeStyle = '#7a5428'; g.lineWidth = 1.6;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(-hs + 3, -hs + i * hs * .4); g.lineTo(hs - 3, -hs + i * hs * .4); g.stroke(); }
    g.save(); g.translate(-8, -4); g.rotate(-.6); g.fillStyle = '#7a5428'; g.fillRect(-2, -2, 24, 4); poly(g, [[22, -9], [32, -9], [32, 9], [22, 9]]); fs(g, '#8f9aa5', '#3b434b', 2); g.restore();
    g.save(); g.translate(10, 12); g.rotate(.3); g.fillStyle = '#d6d6d6'; g.fillRect(-14, -3, 28, 6); g.strokeStyle = '#555'; g.lineWidth = 1.5; g.strokeRect(-14, -3, 28, 6); g.restore();
  } else if (t === 'furnace') {
    g.fillRect(-hs + 3, -hs + 4, hs * 2, hs * 2);
    g.beginPath(); g.roundRect(-hs, -hs, hs * 2, hs * 2, 7); fs(g, '#8d97a1', '#2f363d', 3.5);
    g.strokeStyle = '#5d6872'; g.lineWidth = 1.6;
    for (let r = 1; r < 4; r++) { g.beginPath(); g.moveTo(-hs + 3, -hs + r * hs / 2); g.lineTo(hs - 3, -hs + r * hs / 2); g.stroke(); }
    g.beginPath(); g.roundRect(-18, -14, 36, 28, 8); fs(g, '#2a1a12', '#1b1b1b', 2.5);
    circ(g, 0, 20, 5); fs(g, '#4a525a', '#1b1b1b', 2);
  } else if (t === 'bed') {
    g.fillRect(-hs + 3, -hs * 1.4 + 4, hs * 2, hs * 2.8);
    g.beginPath(); g.roundRect(-hs, -hs * 1.4, hs * 2, hs * 2.8, 8); fs(g, '#8a5a2c', '#3d2a14', 3.5);
    g.beginPath(); g.roundRect(-hs + 5, -hs * 1.4 + 6, hs * 2 - 10, hs * 2.8 - 12, 6); fs(g, '#e56b86', '#7a2a40', 2.5);
    g.beginPath(); g.roundRect(-hs + 9, -hs * 1.4 + 9, hs * 2 - 18, 20, 6); fs(g, '#fbfbfb', '#9a9a9a', 2);
    g.strokeStyle = 'rgba(122,42,64,.6)'; g.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-hs + 9, 4 + i * 11); g.lineTo(hs - 9, 4 + i * 11); g.stroke(); }
  } else if (t === 'campfire') {
    g.beginPath(); g.ellipse(2, 4, 34, 32, 0, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.2832; poly(g, blobPts(mulberry(i + 3), 6, 8, .2).map(p => [p[0] + Math.cos(a) * 24, p[1] + Math.sin(a) * 24])); fs(g, i % 2 ? '#9aa3ad' : '#868f99', '#2f363d', 2.4);
    }
    g.save(); g.rotate(.6); g.fillStyle = '#7a5428'; g.strokeStyle = '#2d1c0c'; g.lineWidth = 2.5;
    g.beginPath(); g.roundRect(-20, -5, 40, 10, 4); g.fill(); g.stroke(); g.rotate(1.6); g.beginPath(); g.roundRect(-20, -5, 40, 10, 4); g.fill(); g.stroke(); g.restore();
  }
}

function drawTool(g, id, s) {
  const it = ITEMS[id], tier = it.tier - 1;
  const hc = ['#c28a4e', '#aab4be', '#f2c230', '#6ee3ee'][tier], hd = ['#5a3a18', '#454e57', '#7a5a0c', '#1d6a7c'][tier];
  g.save(); g.scale(s, s);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (it.pick) {
    g.fillStyle = '#9a6b38'; g.strokeStyle = '#3d2a14'; g.lineWidth = 2.6;
    g.beginPath(); g.roundRect(0, -3, 40, 6, 2.5); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(34, -20); g.quadraticCurveTo(48, -12, 44, 0); g.quadraticCurveTo(48, 12, 34, 20); g.lineTo(37, 7); g.lineTo(37, -7); g.closePath();
    fs(g, hc, hd, 2.6);
  } else {
    g.fillStyle = '#6e4a24'; g.strokeStyle = '#2d1c0c'; g.lineWidth = 2.6;
    g.beginPath(); g.roundRect(-2, -3.5, 14, 7, 3); g.fill(); g.stroke();
    g.beginPath(); g.roundRect(10, -11, 6, 22, 2.5); fs(g, tier === 0 ? '#9a6b38' : hc, hd, 2.4);
    g.beginPath(); g.moveTo(16, -5); g.lineTo(52, -4); g.lineTo(60, 0); g.lineTo(52, 4); g.lineTo(16, 5); g.closePath();
    fs(g, tier === 0 ? '#c9965a' : hc, hd, 2.6);
    g.beginPath(); g.moveTo(20, -1.5); g.lineTo(52, -1.2); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1.6; g.stroke();
  }
  g.restore();
}

function drawIconArt(g, id, S) {
  const it = ITEMS[id], u = S / 56;
  g.save(); g.scale(u, u); g.translate(28, 28);
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (it.k === 'tool') { g.rotate(-Math.PI / 4); g.translate(-30, 0); drawTool(g, id, .95); }
  else if (it.k === 'place') {
    const d = ST[id];
    const sc = 40 / (d.hs * 2) * (id === 'bed' ? .6 : 1);
    g.scale(sc, sc); drawStruct(g, id);
    if (id === 'campfire') { poly(g, [[0, -22], [11, 2], [0, 12], [-11, 2]]); fs(g, '#ff9a2e', '#7a2a08', 2.4); poly(g, [[0, -8], [5, 4], [0, 8], [-5, 4]]); g.fillStyle = '#ffe27a'; g.fill(); }
  } else if (id === 'wood') {
    for (let i = 0; i < 3; i++) {
      g.save(); g.translate(0, -12 + i * 12); g.rotate(i === 1 ? .08 : -.05);
      g.beginPath(); g.roundRect(-20, -6, 40, 12, 5); fs(g, '#a8743c', '#3d2a14', 2.6);
      circ(g, 20, 0, 6); fs(g, '#d3a463', '#3d2a14', 2); circ(g, 20, 0, 2.5); g.strokeStyle = '#7a5428'; g.lineWidth = 1.4; g.stroke();
      g.restore();
    }
  } else if (id === 'stone') { poly(g, blobPts(mulberry(4), 8, 20, .14)); fs(g, '#a3adb7', '#3b434b', 3); poly(g, blobPts(mulberry(4), 8, 20, .14).slice(0, 4).map(p => [p[0] * .7 - 2, p[1] * .7 - 3])); g.fillStyle = '#c5ced6'; g.fill(); }
  else if (id === 'gold') {
    [[-8, 6, 13], [9, 8, 11], [0, -9, 12]].forEach(([x, y, r], i) => { poly(g, blobPts(mulberry(i + 9), 7, r, .15).map(p => [p[0] + x, p[1] + y])); fs(g, '#ffd23f', '#7a5a0c', 2.6); circ(g, x - r * .3, y - r * .3, r * .22); g.fillStyle = '#fff3b0'; g.fill(); });
  } else if (id === 'diamond') {
    poly(g, [[0, -22], [18, -8], [10, 20], [-10, 20], [-18, -8]]); fs(g, '#7be8f4', '#1d6a7c', 3);
    poly(g, [[0, -22], [8, -8], [0, 20], [-8, -8]]); g.fillStyle = '#c4f9fd'; g.fill();
    g.beginPath(); g.moveTo(-18, -8); g.lineTo(18, -8); g.strokeStyle = '#1d6a7c'; g.lineWidth = 2; g.stroke();
  } else if (id === 'fur') {
    poly(g, blobPts(mulberry(12), 12, 20, .22)); fs(g, '#b98a5b', '#4a2f14', 2.8);
    g.strokeStyle = '#8a5f33'; g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-14 + i * 7, -8); g.lineTo(-10 + i * 7, 8); g.stroke(); }
  } else if (id === 'berry') {
    [[-8, 4], [8, 6], [0, -8], [-2, 10]].forEach(([x, y]) => { circ(g, x, y, 9); fs(g, '#e23b4e', '#6b1020', 2.4); circ(g, x - 3, y - 3, 2.4); g.fillStyle = '#ffd0d6'; g.fill(); });
    poly(g, [[-2, -18], [8, -14], [2, -8]]); fs(g, '#3f9b3d', '#1f4d1e', 2);
  } else if (id === 'meat' || id === 'cooked') {
    const c = id === 'meat' ? ['#e06a6a', '#7a2020'] : ['#b5622f', '#4a2410'];
    g.rotate(-.6);
    g.beginPath(); g.ellipse(0, -4, 20, 14, 0, 0, 7); fs(g, c[0], c[1], 3);
    g.beginPath(); g.moveTo(14, 6); g.lineTo(28, 16); g.strokeStyle = '#f2ecd8'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#7a7058'; g.lineWidth = 2; g.stroke();
    circ(g, 30, 18, 5); fs(g, '#f2ecd8', '#7a7058', 2);
    g.beginPath(); g.ellipse(-5, -8, 9, 5, -.3, 0, 7); g.fillStyle = 'rgba(255,255,255,.3)'; g.fill();
  } else if (id === 'hat') {
    circ(g, 0, 2, 20); fs(g, '#8a5f33', '#3d2a14', 3); circ(g, 0, 2, 11); fs(g, '#e9dcc4', '#3d2a14', 2.4);
    circ(g, 0, -6, 6); fs(g, '#f6f0e4', '#3d2a14', 2);
  } else if (id === 'coat') {
    poly(g, [[-22, -14], [-10, -22], [10, -22], [22, -14], [26, 6], [14, 8], [14, 22], [-14, 22], [-14, 8], [-26, 6]]); fs(g, '#8a5f33', '#3d2a14', 3);
    poly(g, [[-10, -22], [0, -8], [10, -22]]); fs(g, '#f1e8d4', '#3d2a14', 2.4);
    g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 22); g.strokeStyle = '#3d2a14'; g.lineWidth = 2; g.stroke();
  } else if (id === 'bag') {
    g.beginPath(); g.roundRect(-18, -12, 36, 32, 10); fs(g, '#b9763a', '#4a2a10', 3);
    g.beginPath(); g.roundRect(-18, -12, 36, 12, 6); fs(g, '#d49554', '#4a2a10', 2.6);
    g.beginPath(); g.arc(0, -14, 9, Math.PI, 0); g.strokeStyle = '#4a2a10'; g.lineWidth = 3; g.stroke();
    circ(g, 0, -1, 3.4); fs(g, '#f2c230', '#5c4208', 1.6);
  }
  g.restore();
}

const iconCache = {};
function iconUrl(id) {
  if (iconCache[id]) return iconCache[id];
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  drawIconArt(c.getContext('2d'), id, 96);
  return iconCache[id] = c.toDataURL();
}

const SKIN_OUT = '#3a2a1c';
function drawPlayerBody(g, p, t, swing) {
  const moving = Math.hypot(p.vx || 0, p.vy || 0) > 14;
  const bob = moving ? Math.sin(t * 14) * 2 : 0;
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(3, 5, 26, 24, 0, 0, 7); g.fill();
  const sw = swing > 0 ? Math.sin((1 - swing) * Math.PI) : 0;
  const hold = p.tool;
  const hx = 25 + sw * 14, hy = 16 - sw * 6;
  if (hold) {
    g.save(); g.translate(hx, hy); g.rotate(-1.15 + (1 - Math.min(1, swing * 1.4)) * 0 + (swing > 0 ? (swing - .5) * 2.3 : 0));
    drawTool(g, hold, .92); g.restore();
  }
  circ(g, hx, hy, 8.5); fs(g, p.color, SKIN_OUT, 3);
  circ(g, 25 - sw * 2, -16 + bob * .3, 8.5); fs(g, p.color, SKIN_OUT, 3);
  circ(g, 0, 0, 24); fs(g, p.body ? '#8a5f33' : p.color, SKIN_OUT, 3.5);
  if (p.body) {
    g.strokeStyle = '#f1e8d4'; g.lineWidth = 4; circ(g, 0, 0, 21); g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
    circ(g, 0, 0, 12); g.fillStyle = 'rgba(0,0,0,.14)'; g.fill();
  }
  if (p.head) { circ(g, -1, 0, 15.5); fs(g, '#8a5f33', SKIN_OUT, 3); circ(g, -1, 0, 8.5); fs(g, '#efe3cc', SKIN_OUT, 2.2); }
  else {
    circ(g, 10, -7, 3.2); g.fillStyle = '#222'; g.fill(); circ(g, 10, 7, 3.2); g.fill();
    circ(g, 11, -7.8, 1); g.fillStyle = '#fff'; g.fill(); circ(g, 11, 6.2, 1); g.fill();
  }
}

function drawAnimal(g, a, t) {
  const k = a.k, w = Math.sin(a.anim * 3.2);
  if (k === 'rabbit') {
    const white = a.w, c = white ? '#f2f6f8' : '#bda58a', d = white ? '#7f8d96' : '#4d3c2a';
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(2, 4, 17, 13, 0, 0, 7); g.fill();
    const hop = Math.abs(w) * 3;
    g.beginPath(); g.ellipse(-3, 0, 14, 11, 0, 0, 7); fs(g, c, d, 2.6);
    circ(g, -17, 0, 4.5); fs(g, '#fff', d, 2);
    g.beginPath(); g.ellipse(7, -7 - hop * .2, 8, 3.6, -.5, 0, 7); fs(g, c, d, 2.2);
    g.beginPath(); g.ellipse(7, 7 + hop * .2, 8, 3.6, .5, 0, 7); fs(g, c, d, 2.2);
    circ(g, 8, 0, 8); fs(g, c, d, 2.4);
    circ(g, 12, -3.5, 1.9); g.fillStyle = '#111'; g.fill(); circ(g, 12, 3.5, 1.9); g.fill();
    circ(g, 16, 0, 1.8); g.fillStyle = '#e8869a'; g.fill();
  } else if (k === 'wolf') {
    const c = a.w ? '#e6edf2' : '#8c929c', d = a.w ? '#6a7a86' : '#2f343c', c2 = a.w ? '#ffffff' : '#a9aeb8';
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(3, 6, 32, 20, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-24, 0); g.quadraticCurveTo(-40, w * 8, -36, w * 14); g.lineWidth = 9; g.strokeStyle = d; g.stroke(); g.lineWidth = 5; g.strokeStyle = c; g.stroke();
    for (const [lx, ly, ph] of [[10, -13, 0], [10, 13, 3.14], [-12, -13, 3.14], [-12, 13, 0]]) { circ(g, lx + Math.sin(a.anim * 3.2 + ph) * 7, ly, 5.5); fs(g, c, d, 2.2); }
    g.beginPath(); g.ellipse(-3, 0, 26, 15, 0, 0, 7); fs(g, c, d, 3);
    g.beginPath(); g.ellipse(-3, -3, 18, 7, 0, 0, 7); g.fillStyle = c2; g.fill();
    poly(g, [[14, -9], [20, -17], [25, -8]]); fs(g, c, d, 2.2); poly(g, [[14, 9], [20, 17], [25, 8]]); fs(g, c, d, 2.2);
    circ(g, 26, 0, 12); fs(g, c, d, 3);
    g.beginPath(); g.ellipse(36, 0, 7, 5.4, 0, 0, 7); fs(g, c2, d, 2.2);
    circ(g, 41, 0, 2.6); g.fillStyle = '#111'; g.fill();
    circ(g, 29, -6, 2.4); g.fillStyle = a.mode === 2 ? '#ff4040' : '#ffd23f'; g.fill(); circ(g, 29, 6, 2.4); g.fill();
  } else if (k === 'spider') {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(3, 5, 26, 22, 0, 0, 7); g.fill();
    g.strokeStyle = '#2a1c33'; g.lineWidth = 4; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1, j = i % 4, ph = Math.sin(a.anim * 3.2 + j * 1.6 + (side > 0 ? 1.5 : 0)) * 6;
      const ba = (-0.9 + j * .62) * 1, x0 = 6 - j * 5, bx = x0 + Math.cos(ba) * 12, by = side * (10 + Math.abs(Math.sin(ba)) * 14);
      g.beginPath(); g.moveTo(x0, side * 6); g.lineTo(bx + ph * .3, by + side * 6); g.lineTo(bx + (j - 1.5) * 9 + ph, side * 30); g.stroke();
    }
    circ(g, -14, 0, 15); fs(g, '#4a2f66', '#1d1226', 3);
    circ(g, -16, -4, 4); g.fillStyle = '#7a56a0'; g.fill();
    circ(g, 6, 0, 10); fs(g, '#5d3a80', '#1d1226', 3);
    circ(g, 12, -4, 2.8); g.fillStyle = '#ff4a4a'; g.fill(); circ(g, 12, 4, 2.8); g.fill(); circ(g, 15, 0, 1.8); g.fill();
  } else if (k === 'dragon') {
    const fl = Math.sin(t * 5) * .12;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(6, 12, 80, 50, 0, 0, 7); g.fill();
    for (let i = 5; i >= 0; i--) { const sx = -44 - i * 20, sy = Math.sin(a.anim * 2 + i * .7) * 9 * (i + 1) / 4, r = 20 - i * 2.4; circ(g, sx, sy, r); fs(g, '#3d9a8a', '#16403a', 3); if (i % 2) { poly(g, [[sx - 3, sy - r], [sx + 4, sy - r - 9], [sx + 7, sy - r + 1]]); fs(g, '#d8f3ee', '#16403a', 2); } }
    for (const s of [-1, 1]) {
      g.save(); g.translate(-6, s * 22); g.rotate(s * (.5 + fl + Math.sin(a.anim * 2) * .08));
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, s * 60); g.lineTo(10, s * 52); g.lineTo(30, s * 62); g.lineTo(34, s * 24); g.closePath(); fs(g, '#4fb5a2', '#16403a', 3.4);
      g.strokeStyle = '#16403a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, s * 60); g.moveTo(0, 0); g.lineTo(10, s * 52); g.moveTo(0, 0); g.lineTo(30, s * 62); g.stroke();
      g.restore();
    }
    g.beginPath(); g.ellipse(-4, 0, 48, 28, 0, 0, 7); fs(g, '#3d9a8a', '#16403a', 3.6);
    g.beginPath(); g.ellipse(-2, 0, 38, 14, 0, 0, 7); g.fillStyle = '#d8f3ee'; g.fill();
    for (let i = 0; i < 5; i++) { poly(g, [[-30 + i * 14, -26], [-24 + i * 14, -36], [-18 + i * 14, -26]]); fs(g, '#d8f3ee', '#16403a', 2); }
    circ(g, 52, 0, 20); fs(g, '#46a898', '#16403a', 3.6);
    g.beginPath(); g.ellipse(68, 0, 15, 11, 0, 0, 7); fs(g, '#3d9a8a', '#16403a', 3);
    poly(g, [[44, -14], [34, -34], [54, -22]]); fs(g, '#f2e9c8', '#16403a', 2.4); poly(g, [[44, 14], [34, 34], [54, 22]]); fs(g, '#f2e9c8', '#16403a', 2.4);
    circ(g, 56, -10, 4.4); g.fillStyle = '#ffd23f'; g.fill(); circ(g, 56, 10, 4.4); g.fill();
    circ(g, 57, -10, 1.8); g.fillStyle = '#c00'; g.fill(); circ(g, 57, 10, 1.8); g.fill();
    circ(g, 76, -4, 2); g.fillStyle = '#16403a'; g.fill(); circ(g, 76, 4, 2); g.fill();
  }
}

function makeTerrainTex(W) {
  const c = document.createElement('canvas');
  c.width = c.height = TN;
  const g = c.getContext('2d'), im = g.createImageData(TN, TN), d = im.data;
  const pal = [[108, 188, 66], [234, 243, 248], [238, 218, 152], [84, 174, 232], [56, 138, 206]];
  const T = W.terr, wat = t => t >= TWA;
  for (let j = 0; j < TN; j++) for (let i = 0; i < TN; i++) {
    const t = T[j * TN + i], b = pal[t];
    const n = (vnoise(i / 18, j / 18, 5) - .5) * 16 + (hash2(i, j, 3) - .5) * 7;
    let r = b[0] + n, gg = b[1] + n, bl = b[2] + n * .8;
    const l = i > 0 ? T[j * TN + i - 1] : t, rt = i < TN - 1 ? T[j * TN + i + 1] : t, u = j > 0 ? T[(j - 1) * TN + i] : t, dn = j < TN - 1 ? T[(j + 1) * TN + i] : t;
    if (wat(t)) {
      if (!wat(l) || !wat(rt) || !wat(u) || !wat(dn)) { r = 176; gg = 230; bl = 248; }
      else if (t === TDP) { const w = Math.sin((i + j) * .35 + vnoise(i / 9, j / 9, 8) * 6) * 5; r += w; gg += w; bl += w; }
    } else if (wat(l) || wat(rt) || wat(u) || wat(dn)) { const k = t === TS ? .8 : .7; r *= k; gg *= k; bl *= k; }
    else if (t !== l || t !== rt || t !== u || t !== dn) { if (t === TW || l === TW || rt === TW || u === TW || dn === TW) { r = 214; gg = 236; bl = 226; } }
    const o = (j * TN + i) * 4;
    d[o] = r; d[o + 1] = gg; d[o + 2] = bl; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

const FXL = [];
const SNDS = {};
function mkAudio(api) {
  let ac = null;
  const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; };
  const tone = (f, d, type, v, f2, delay) => {
    const a = ctx(); if (!a || api.muted) return;
    const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .06, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .03);
  };
  const noise = (d, v, lo, hi) => {
    const a = ctx(); if (!a || api.muted) return;
    const n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    f.type = 'bandpass'; f.frequency.value = lo; f.Q.value = hi || 1; g.gain.value = v;
    s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start();
  };
  return {
    play(k, near) {
      const q = near == null ? 1 : near;
      if (q <= 0) return;
      switch (k) {
        case 'hit': noise(.12, .35 * q, 300, 1.2); tone(120, .1, 'triangle', .08 * q, 60); break;
        case 'harv': noise(.1, .3 * q, 700, 2); tone(220, .06, 'square', .03 * q, 130); break;
        case 'clank': tone(900, .1, 'square', .04 * q, 700); noise(.05, .2 * q, 2500, 3); break;
        case 'swing': noise(.1, .1 * q, 1400, .8); break;
        case 'eat': tone(300, .06, 'square', .04, 200); tone(260, .06, 'square', .04, 180, .09); tone(320, .05, 'square', .03, 220, .17); break;
        case 'drink': tone(500, .09, 'sine', .06, 800); tone(600, .09, 'sine', .05, 900, .1); break;
        case 'craft': tone(520, .09, 'triangle', .06); tone(780, .12, 'triangle', .06, null, .08); break;
        case 'place': tone(110, .12, 'triangle', .1 * q, 70); noise(.08, .2 * q, 400, 1); break;
        case 'hurt': tone(160, .2, 'sawtooth', .07, 70); noise(.12, .25, 500, 1); break;
        case 'bite': tone(240, .08, 'sawtooth', .06 * q, 120); noise(.08, .2 * q, 900, 2); break;
        case 'roar': tone(90, .6, 'sawtooth', .1 * q, 55); noise(.5, .2 * q, 200, .7); break;
        case 'door': tone(180, .12, 'square', .04 * q, 120); break;
        case 'fire': noise(.25, .12 * q, 1800, 1); break;
        case 'break': noise(.3, .35 * q, 350, .8); tone(90, .25, 'triangle', .1 * q, 40); break;
        case 'pick': tone(900, .06, 'sine', .04, 1300); break;
        case 'death': tone(300, .6, 'sawtooth', .08, 60); break;
        case 'kill': tone(200, .1, 'triangle', .06 * q, 90); break;
        case 'boom': noise(.4, .3 * q, 250, .7); tone(70, .35, 'sawtooth', .08 * q, 40); break;
        case 'sleep': tone(330, .5, 'sine', .04, 220); break;
        case 'day': tone(392, .25, 'triangle', .06); tone(523, .25, 'triangle', .06, null, .2); tone(659, .4, 'triangle', .06, null, .4); break;
      }
    },
    close() { try { if (ac) ac.close(); } catch (e) {} ac = null; }
  };
}

class Renderer {
  constructor(canvas, minimap, W) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.mm = minimap; this.mg = minimap.getContext('2d');
    this.W = W;
    this.tex = makeTerrainTex(W);
    this.dk = document.createElement('canvas'); this.dg = this.dk.getContext('2d');
    this.cam = { x: 2000, y: 2000 };
    this.parts = [];
    this.snow = [];
    for (let i = 0; i < 90; i++) this.snow.push({ x: Math.random(), y: Math.random(), s: .3 + Math.random() * .7 });
    this.k = 1; this.t = 0; this.shake = 0; this.mmT = 0;
    this.noteT = 0;
    this.touch = false;
  }

  resize(w, h, touch) {
    this.cv.width = w; this.cv.height = h;
    const vw = touch ? 760 : 1180, vh = touch ? 560 : 664;
    this.k = Math.min(w / vw, h / vh);
    this.dk.width = Math.ceil(w / 4); this.dk.height = Math.ceil(h / 4);
    this.touch = touch;
  }

  fx(f, me, audio) {
    const [t, x, y, v] = f, n = FXN[t];
    const d = me ? Math.hypot(me.x - x, me.y - y) : 0;
    const near = clamp(1 - d / 900, 0, 1);
    if (audio) audio.play(n, near);
    const P = this.parts;
    const burst = (cnt, col, sp, life, r) => { for (let i = 0; i < cnt; i++) { const a = Math.random() * 6.283, s = sp * (.4 + Math.random()); P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: life * (.6 + Math.random() * .6), m: life, c: col, r: r * (.6 + Math.random() * .8), ty: 0 }); } };
    if (n === 'hit') burst(6, v === 1 ? '#c8a070' : v === 2 ? '#c03030' : '#ff5a5a', 120, .4, 4);
    else if (n === 'harv') burst(7, ['#4aa84a', '#b0b8c0', '#f2c230', '#6ee3ee', '#d03a4c'][v] || '#ccc', 130, .5, 4);
    else if (n === 'num') P.push({ x, y, vx: 0, vy: -50, l: .8, m: .8, c: '#ff5a5a', s: String(v), ty: 1 });
    else if (n === 'boom') burst(16, '#ffa23a', 220, .6, 6);
    else if (n === 'kill') burst(10, '#ffffff', 180, .5, 4);
    else if (n === 'break') burst(14, '#b08850', 200, .6, 5);
    else if (n === 'death') burst(18, '#ff3a3a', 200, .8, 5);
    else if (n === 'craft') burst(8, '#ffe27a', 90, .7, 3);
    else if (n === 'drink') burst(6, '#7fd0ff', 70, .5, 3);
    else if (n === 'eat') burst(5, '#ff9a5a', 60, .5, 3);
    else if (n === 'place') burst(6, '#d8c8a0', 80, .4, 4);
    else if (n === 'fire') burst(6, '#ffb84a', 70, .6, 3);
    else if (n === 'pick') burst(4, '#fff3b0', 60, .4, 3);
    else if (n === 'sleep') P.push({ x, y: y - 30, vx: 10, vy: -20, l: 1.4, m: 1.4, c: '#bcd0ff', s: 'Z', ty: 1 });
    if (n === 'hurt' || (n === 'bite' && me && d < 60)) this.shake = .25;
  }

  draw(v, dt, audio) {
    const g = this.g, W = this.W, cw = this.cv.width, ch = this.cv.height, k = this.k;
    this.t += dt;
    const me = v.me, tgt = v.cam || me;
    if (tgt) {
      const dx = tgt.x - this.cam.x, dy = tgt.y - this.cam.y;
      if (Math.hypot(dx, dy) > 700) { this.cam.x = tgt.x; this.cam.y = tgt.y; }
      else { const a = Math.min(1, dt * 9); this.cam.x += dx * a; this.cam.y += dy * a; }
    }
    this.shake = Math.max(0, this.shake - dt);
    const sx = this.shake > 0 ? (Math.random() - .5) * 8 * this.shake * 4 : 0, sy = this.shake > 0 ? (Math.random() - .5) * 8 * this.shake * 4 : 0;
    const cx = this.cam.x + sx, cy = this.cam.y + sy;
    const hw = cw / k / 2, hh = ch / k / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#2d6f98'; g.fillRect(0, 0, cw, ch);
    g.setTransform(k, 0, 0, k, cw / 2 - cx * k, ch / 2 - cy * k);
    g.imageSmoothingEnabled = true;
    const x0 = Math.max(0, cx - hw), y0 = Math.max(0, cy - hh), x1 = Math.min(WORLD, cx + hw), y1 = Math.min(WORLD, cy + hh);
    if (x1 > x0 && y1 > y0) g.drawImage(this.tex, x0 / TC, y0 / TC, (x1 - x0) / TC, (y1 - y0) / TC, x0, y0, x1 - x0, y1 - y0);
    this.decor(g, cx, cy, hw, hh, v.time);
    const pad = 130, vis = (x, y, r) => x + r > cx - hw - pad && x - r < cx + hw + pad && y + r > cy - hh - pad && y - r < cy + hh + pad;
    const t = this.t;
    for (const d of v.drops) {
      if (!vis(d.x, d.y, 30)) continue;
      const bob = Math.sin(t * 3 + d.id) * 2;
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(d.x + 2, d.y + 8, 14, 7, 0, 0, 7); g.fill();
      g.drawImage(iconImg(d.i), d.x - 17, d.y - 17 + bob, 34, 34);
      if (d.n > 1) { g.font = '700 12px sans-serif'; g.textAlign = 'right'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(d.n, d.x + 18, d.y + 18 + bob); g.fillStyle = '#fff'; g.fillText(d.n, d.x + 18, d.y + 18 + bob); }
    }
    const low = [], high = [];
    for (const s of v.structs) { if (!vis(s.x, s.y, 80)) continue; (ST[s.t].solid ? high : low).push(s); }
    for (const s of low) this.struct(g, s, t);
    const sprRes = (o) => {
      const kind = RK[o.k];
      let c, sc = o.sz;
      if (o.left <= 0) { if (o.k !== 0) return; c = spr('stump', 56, 56, stumpSpr); sc = o.sz * .9; }
      else if (o.k === 0) { const b = o.b === TW ? 'pine' : o.b === TS ? 'palm' : 'oak'; c = spr(b + o.v, 140, 140, gg => (b === 'pine' ? drawPine : b === 'palm' ? drawPalm : drawOak)(gg, o.v)); }
      else if (o.k === 4) c = spr('bush' + o.v, 80, 80, gg => drawBush(gg, o.v, true));
      else c = spr(kind + o.v, 100, 100, gg => drawStone(gg, o.v, o.k));
      if (o.hit > 0) sc *= 1 + Math.sin(o.hit * 30) * .06;
      blit(g, c, o.x, o.y, sc);
    };
    const cells = [];
    W.grid.each(cx, cy, Math.hypot(hw, hh) + 40, o => { if (vis(o.x, o.y, 70)) cells.push(o); });
    cells.sort((a, b) => (a.k === 0) - (b.k === 0) || a.y - b.y);
    for (const o of cells) sprRes(o);
    for (const s of high) this.struct(g, s, t);
    for (const a of v.animals) {
      if (!vis(a.x, a.y, 90)) continue;
      g.save(); g.translate(a.x, a.y); g.rotate(a.a);
      if (a.flash > 0) g.globalAlpha = .55 + Math.sin(a.flash * 60) * .3;
      drawAnimal(g, a, t); g.restore();
    }
    for (const p of v.players) {
      if (!p.alive || !vis(p.x, p.y, 60)) continue;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      if (p.hurt > 0) g.globalAlpha = .6;
      if (p.sleeping) { g.globalAlpha = .9; g.rotate(1.3 - p.a + p.a); }
      drawPlayerBody(g, p, t, p.swing);
      g.restore();
    }
    for (const q of v.projs) {
      if (!vis(q.x, q.y, 40)) continue;
      const r = 17 + Math.sin(t * 20 + q.id) * 3;
      const gr = g.createRadialGradient(q.x, q.y, 2, q.x, q.y, r * 2);
      gr.addColorStop(0, 'rgba(255,240,150,1)'); gr.addColorStop(.35, 'rgba(255,150,40,.9)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r * 2, 0, 6.283); g.fill();
    }
    this.particles(g, dt);
    this.darkness(g, v, cx, cy, hw, hh, cw, ch, k);
    g.setTransform(k, 0, 0, k, cw / 2 - cx * k, ch / 2 - cy * k);
    g.textAlign = 'center';
    for (const p of v.players) {
      if (!p.alive || !vis(p.x, p.y, 60)) continue;
      g.font = '700 13px sans-serif'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(0,0,0,.65)'; g.fillStyle = p === me ? '#ffe9a8' : '#fff';
      g.strokeText(p.name, p.x, p.y - 38); g.fillText(p.name, p.x, p.y - 38);
      if (p !== me && p.hp < 100) this.bar(g, p.x, p.y - 33, 40, p.hp / 100, '#e84a4a');
    }
    for (const a of v.animals) {
      if (!vis(a.x, a.y, 90) || a.hp >= a.mhp) continue;
      this.bar(g, a.x, a.y - AN[a.k].r - 12, Math.max(30, AN[a.k].r * 1.6), a.hp / a.mhp, a.k === 'dragon' ? '#d84a4a' : '#e8a24a');
    }
    for (const s of v.structs) {
      const d = ST[s.t];
      if (s.hp < d.hp && vis(s.x, s.y, 60)) this.bar(g, s.x, s.y - d.hs - 8, d.hs * 1.4, s.hp / d.hp, '#e8c24a');
    }
    for (const q of this.parts) {
      if (q.ty !== 1) continue;
      g.globalAlpha = Math.min(1, q.l / q.m * 1.6);
      g.font = '800 17px sans-serif'; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(q.s, q.x, q.y); g.fillStyle = q.c; g.fillText(q.s, q.x, q.y);
      g.globalAlpha = 1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.weather(g, v, cw, ch, dt);
    if (this.mmT <= 0) { this.mmT = .2; this.minimap(v); } else this.mmT -= dt;
  }

  bar(g, x, y, w, f, c) {
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 7);
    g.fillStyle = c; g.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 4);
  }

  struct(g, s, t) {
    const d = ST[s.t], hs = d.hs;
    if (s.t === 'door' && s.open) {
      const c = spr('st_door', hs * 2 + 16, hs * 2 + 16, gg => drawStruct(gg, 'door'));
      g.globalAlpha = .9; g.drawImage(c, s.x - hs - 8, s.y - hs - 8, c._w * .22, c._h); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(60,40,20,.35)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.strokeRect(s.x - hs, s.y - hs, hs * 2, hs * 2); g.setLineDash([]);
      return;
    }
    const c = spr('st_' + s.t, hs * 2 + 16, (s.t === 'bed' ? hs * 2.8 : hs * 2) + 16, gg => drawStruct(gg, s.t));
    blit(g, c, s.x, s.y);
    if (s.t === 'campfire') {
      if (s.fuel > 0) {
        const f = 1 + Math.sin(t * 17 + s.id) * .12 + Math.sin(t * 29) * .08;
        g.save(); g.translate(s.x, s.y); g.scale(f, f);
        poly(g, [[0, -26], [12, -4], [8, 12], [-8, 12], [-12, -4]]); fs(g, '#ff7a1a', '#8a2a05', 2.4);
        poly(g, [[0, -16], [7, -2], [4, 9], [-4, 9], [-7, -2]]); g.fillStyle = '#ffc24a'; g.fill();
        poly(g, [[0, -6], [3, 2], [0, 7], [-3, 2]]); g.fillStyle = '#fff3b0'; g.fill();
        g.restore();
      } else { circ(g, s.x, s.y, 12); g.fillStyle = '#3a3a3a'; g.fill(); }
    } else if (s.t === 'furnace') {
      const f = .85 + Math.sin(t * 14 + s.id) * .15;
      g.save(); g.translate(s.x, s.y); g.scale(f, f);
      poly(g, [[0, -10], [8, 2], [4, 10], [-4, 10], [-8, 2]]); fs(g, '#ff8a2a', '#8a2a05', 1.6);
      poly(g, [[0, -3], [3, 3], [0, 7], [-3, 3]]); g.fillStyle = '#ffe27a'; g.fill();
      g.restore();
    }
  }

  decor(g, cx, cy, hw, hh, time) {
    const W = this.W, step = 96;
    const gx0 = Math.floor((cx - hw) / step) - 1, gx1 = Math.floor((cx + hw) / step) + 1, gy0 = Math.floor((cy - hh) / step) - 1, gy1 = Math.floor((cy + hh) / step) + 1;
    g.lineCap = 'round';
    const tf = [], tw = [], tp = [], tsd = [];
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const h = hash2(gx, gy, 77);
      if (h > .6) continue;
      const x = gx * step + hash2(gx, gy, 5) * step, y = gy * step + hash2(gx, gy, 6) * step;
      if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) continue;
      const t = W.at(x, y);
      if (t === TF) tf.push(x, y, h); else if (t === TW) tw.push(x, y, h); else if (t === TS) tsd.push(x, y, h); else tp.push(x, y, h, t);
    }
    g.strokeStyle = 'rgba(40,110,40,.55)'; g.lineWidth = 2.4; g.beginPath();
    for (let i = 0; i < tf.length; i += 3) { const x = tf[i], y = tf[i + 1]; g.moveTo(x - 6, y + 4); g.lineTo(x - 8, y - 5); g.moveTo(x, y + 4); g.lineTo(x, y - 9); g.moveTo(x + 6, y + 4); g.lineTo(x + 9, y - 4); }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < tf.length; i += 3) if (tf[i + 2] < .1) { circ(g, tf[i] + 14, tf[i + 1] + 6, 2.6); g.fill(); }
    g.strokeStyle = 'rgba(150,185,205,.7)'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i < tw.length; i += 3) { const x = tw[i], y = tw[i + 1]; g.moveTo(x - 7, y); g.lineTo(x + 7, y); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x - 5, y + 5); g.lineTo(x + 5, y - 5); }
    g.stroke();
    g.fillStyle = 'rgba(160,130,70,.5)';
    for (let i = 0; i < tsd.length; i += 3) { g.beginPath(); g.ellipse(tsd[i], tsd[i + 1], 5, 3, tsd[i + 2] * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.2; g.beginPath();
    for (let i = 0; i < tp.length; i += 4) {
      const x = tp[i], y = tp[i + 1], ph = this.t * 1.4 + tp[i + 2] * 20, w = 9 + Math.sin(ph) * 3;
      g.moveTo(x - w, y); g.quadraticCurveTo(x - w / 2, y - 4, x, y); g.quadraticCurveTo(x + w / 2, y + 4, x + w, y);
    }
    g.stroke();
  }

  particles(g, dt) {
    const P = this.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const q = P[i];
      q.l -= dt;
      if (q.l <= 0) { P.splice(i, 1); continue; }
      q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .94; q.vy *= .94;
      if (q.ty) continue;
      g.globalAlpha = Math.min(1, q.l / q.m * 1.5);
      g.fillStyle = q.c; circ(g, q.x, q.y, q.r); g.fill();
    }
    g.globalAlpha = 1;
    if (P.length > 400) P.splice(0, P.length - 400);
  }

  darkness(g, v, cx, cy, hw, hh, cw, ch, k) {
    const d = darkOf(v.time);
    if (d <= .01) return;
    const dk = this.dk, dg = this.dg, f = dk.width / cw;
    dg.globalCompositeOperation = 'source-over';
    dg.setTransform(1, 0, 0, 1, 0, 0);
    dg.clearRect(0, 0, dk.width, dk.height);
    const warm = [255, 120, 50], night = [10, 14, 46];
    const col = warm.map((w, i) => Math.round(lerp(w, night[i], Math.min(1, d * 1.3))));
    dg.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${(d * .84).toFixed(3)})`;
    dg.fillRect(0, 0, dk.width, dk.height);
    dg.globalCompositeOperation = 'destination-out';
    dg.setTransform(k * f, 0, 0, k * f, dk.width / 2 - cx * k * f, dk.height / 2 - cy * k * f);
    const light = (x, y, r, a) => {
      if (x < cx - hw - r || x > cx + hw + r || y < cy - hh - r || y > cy + hh + r) return;
      const gr = dg.createRadialGradient(x, y, r * .08, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(.55, `rgba(0,0,0,${a * .55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      dg.fillStyle = gr; dg.beginPath(); dg.arc(x, y, r, 0, 6.283); dg.fill();
    };
    for (const p of v.players) if (p.alive) light(p.x, p.y, p === v.me ? 190 : 120, p === v.me ? .85 : .6);
    for (const s of v.structs) {
      if (s.t === 'campfire' && s.fuel > 0) light(s.x, s.y, 300 + Math.sin(this.t * 11 + s.id) * 14, 1);
      else if (s.t === 'furnace') light(s.x, s.y, 190, .9);
    }
    for (const q of v.projs) light(q.x, q.y, 170, .9);
    for (const a of v.animals) if (a.k === 'dragon') light(a.x, a.y, 150, .5);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = true;
    g.drawImage(dk, 0, 0, cw, ch);
    g.setTransform(k, 0, 0, k, cw / 2 - cx * k, ch / 2 - cy * k);
    g.globalCompositeOperation = 'lighter';
    for (const s of v.structs) {
      if (s.t === 'campfire' && s.fuel > 0 && s.x > cx - hw - 300 && s.x < cx + hw + 300 && s.y > cy - hh - 300 && s.y < cy + hh + 300) {
        const r = 260 + Math.sin(this.t * 11 + s.id) * 12;
        const gr = g.createRadialGradient(s.x, s.y, 10, s.x, s.y, r);
        gr.addColorStop(0, `rgba(255,150,50,${.3 * d})`); gr.addColorStop(1, 'rgba(255,100,20,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(s.x, s.y, r, 0, 6.283); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
  }

  weather(g, v, cw, ch, dt) {
    const me = v.me;
    if (!me || this.W.at(me.x, me.y) !== TW) return;
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const s of this.snow) {
      s.y += dt * (.12 + s.s * .16); s.x += dt * (.03 + Math.sin(this.t + s.s * 9) * .02);
      if (s.y > 1) { s.y = 0; s.x = Math.random(); }
      if (s.x > 1) s.x = 0;
      g.globalAlpha = .4 + s.s * .5;
      g.beginPath(); g.arc(s.x * cw, s.y * ch, 1.5 + s.s * 2.2, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  }

  minimap(v) {
    const g = this.mg, S = this.mm.width, W = this.W;
    g.clearRect(0, 0, S, S);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.tex, 0, 0, S, S);
    const f = S / WORLD;
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, S, S);
    for (const s of v.structs) { g.fillStyle = s.own === (v.me && v.me.id) ? '#fff' : 'rgba(255,255,255,.5)'; if (s.t === 'campfire' || s.t === 'workbench' || s.t === 'furnace' || s.t === 'bed') g.fillRect(s.x * f - 1, s.y * f - 1, 3, 3); }
    for (const p of v.players) if (p.alive && p !== v.me) { g.fillStyle = '#ffd23f'; g.fillRect(p.x * f - 1.5, p.y * f - 1.5, 3, 3); }
    for (const a of v.animals) if (a.k === 'dragon') { g.fillStyle = '#ff4a4a'; g.fillRect(a.x * f - 2, a.y * f - 2, 4, 4); }
    if (v.me) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.arc(v.me.x * f, v.me.y * f, 3.4, 0, 6.283); g.fill(); g.stroke(); }
  }
}

const iconImgs = {};
function iconImg(id) {
  let im = iconImgs[id];
  if (!im) { im = iconImgs[id] = new Image(); im.src = iconUrl(id); }
  return im;
}

const CSS = `.gm-starve{gap:0}
.gm-starve .sv-wrap{position:relative;max-width:100%;touch-action:none;-webkit-user-select:none;user-select:none;border-radius:var(--r);overflow:hidden;background:#2d6f98;box-shadow:0 0 0 1px var(--line);font-family:var(--sans);color:#fff}
.gm-starve .sv-cv{display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}
.gm-starve .sv-hud{position:absolute;inset:0;pointer-events:none}
.gm-starve .sv-hud[hidden],.gm-starve .sv-ui[hidden],.gm-starve .sv-chest[hidden],.gm-starve .sv-craft[hidden],.gm-starve .sv-touch[hidden]{display:none}
.gm-starve .sv-hud>*{pointer-events:auto}
.gm-starve .sv-pn{background:rgba(18,26,34,.72);border:1.5px solid rgba(255,255,255,.14);border-radius:12px;backdrop-filter:blur(3px)}
.gm-starve .sv-day{position:absolute;left:8px;top:8px;display:flex;align-items:center;gap:8px;padding:5px 11px 5px 8px;font-weight:800;font-size:13px}
.gm-starve .sv-day svg{width:22px;height:22px;flex:none}
.gm-starve .sv-day b{font-size:14px}
.gm-starve .sv-day span{opacity:.75;font-weight:700;font-size:12px}
.gm-starve .sv-day u{display:block;width:54px;height:5px;border-radius:3px;background:rgba(255,255,255,.18);position:relative;overflow:hidden;text-decoration:none}
.gm-starve .sv-day u i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ffd45a,#ff9d3a,#6a7bd8);border-radius:3px}
.gm-starve .sv-lb{position:absolute;right:8px;top:8px;min-width:128px;max-width:200px;padding:6px 8px;font-size:12px;font-weight:700;pointer-events:none}
.gm-starve .sv-lb h4{margin:0 0 3px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;opacity:.6}
.gm-starve .sv-lbr{display:flex;gap:6px;align-items:center;line-height:1.5}
.gm-starve .sv-lbr b{width:12px;opacity:.55;font-size:11px}
.gm-starve .sv-lbr span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-starve .sv-lbr i{font-style:normal;opacity:.85}
.gm-starve .sv-lbr.me{color:#ffe08a}
.gm-starve .sv-lbr.dead{opacity:.45}
.gm-starve .sv-stats{position:absolute;left:8px;bottom:8px;display:flex;flex-direction:column;gap:5px;padding:7px 9px;width:152px}
.gm-starve .sv-st{display:flex;align-items:center;gap:6px}
.gm-starve .sv-st svg{width:17px;height:17px;flex:none}
.gm-starve .sv-st div{flex:1;height:9px;border-radius:5px;background:rgba(0,0,0,.45);overflow:hidden}
.gm-starve .sv-st i{display:block;height:100%;border-radius:5px;transition:width .15s}
.gm-starve .sv-st.low div{animation:svp .7s infinite alternate}
@keyframes svp{from{box-shadow:0 0 0 0 rgba(255,80,80,0)}to{box-shadow:0 0 0 2px rgba(255,80,80,.9)}}
.gm-starve .sv-eq{position:absolute;left:8px;bottom:128px;display:flex;gap:4px;pointer-events:none}
.gm-starve .sv-eq img{width:26px;height:26px;padding:2px;background:rgba(18,26,34,.72);border-radius:8px}
.gm-starve .sv-hot{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);display:grid;grid-template-columns:repeat(8,1fr);gap:4px;padding:5px}
.gm-starve .sv-sl{position:relative;width:48px;height:48px;border-radius:9px;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.14);cursor:pointer;padding:0;color:#fff;font-family:inherit}
.gm-starve .sv-sl img{width:100%;height:100%;display:block;pointer-events:none;-webkit-user-drag:none}
.gm-starve .sv-sl.on{border-color:#ffd45a;background:rgba(255,212,90,.2);box-shadow:0 0 10px rgba(255,212,90,.5)}
.gm-starve .sv-sl b{position:absolute;right:3px;bottom:1px;font-size:12px;font-weight:900;text-shadow:0 1px 2px #000,0 0 3px #000}
.gm-starve .sv-sl em{position:absolute;left:3px;top:0;font-size:10px;font-style:normal;font-weight:800;opacity:.55}
.gm-starve .sv-mm{position:absolute;right:8px;bottom:8px;width:112px;height:112px;border-radius:10px;border:2px solid rgba(255,255,255,.4);background:#2d6f98;pointer-events:none}
.gm-starve .sv-ctl{position:absolute;left:8px;top:52px;display:flex;flex-direction:column;gap:5px}
.gm-starve .sv-btn{border:1.5px solid rgba(255,255,255,.18);background:rgba(18,26,34,.72);color:#fff;border-radius:10px;font:800 12px var(--sans);padding:7px 11px;cursor:pointer;min-height:34px;display:flex;align-items:center;gap:6px}
.gm-starve .sv-btn:hover{background:rgba(40,56,70,.85)}
.gm-starve .sv-btn svg{width:16px;height:16px}
.gm-starve .sv-craft{position:absolute;left:8px;top:132px;bottom:136px;width:228px;overflow:auto;padding:6px;display:flex;flex-direction:column;gap:3px}
.gm-starve .sv-craft h5{margin:6px 2px 2px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;opacity:.55}
.gm-starve .sv-rc{display:grid;grid-template-columns:34px 1fr;gap:2px 8px;align-items:center;text-align:left;border:1.5px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);border-radius:9px;padding:3px 6px 3px 3px;color:#fff;font-family:inherit;cursor:pointer}
.gm-starve .sv-rc img{width:34px;height:34px;grid-row:span 2}
.gm-starve .sv-rc strong{font-size:12px;font-weight:800;line-height:1.1}
.gm-starve .sv-rc strong small{opacity:.6;font-weight:700;margin-left:4px}
.gm-starve .sv-rc div{display:flex;flex-wrap:wrap;gap:3px 6px;font-size:11px;font-weight:800}
.gm-starve .sv-rc div span{display:inline-flex;align-items:center;gap:2px;color:#ff8d8d}
.gm-starve .sv-rc div span.has{color:#b8f0b0}
.gm-starve .sv-rc div img{width:14px;height:14px;grid-row:auto}
.gm-starve .sv-rc.ok{border-color:rgba(160,255,150,.55);background:rgba(120,220,110,.16)}
.gm-starve .sv-rc.ok:hover{background:rgba(120,220,110,.3)}
.gm-starve .sv-rc.no{opacity:.62}
.gm-starve .sv-rc.nst{opacity:.8;border-color:rgba(255,200,90,.5)}
.gm-starve .sv-chest{position:absolute;left:50%;top:26%;transform:translateX(-50%);padding:8px 10px;text-align:center}
.gm-starve .sv-chest h5{margin:0 0 6px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.7}
.gm-starve .sv-chest div{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.gm-starve .sv-notes{position:absolute;left:50%;top:64px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}
.gm-starve .sv-notes div{background:rgba(18,26,34,.8);padding:5px 12px;border-radius:999px;font-weight:800;font-size:13px;animation:svn 2.6s forwards}
@keyframes svn{0%{opacity:0;transform:translateY(-6px)}8%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0}}
.gm-starve .sv-sleep{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);padding:10px 18px;font-weight:900;font-size:17px;text-align:center;pointer-events:none}
.gm-starve .sv-sleep small{display:block;font-size:12px;opacity:.7;font-weight:700}
.gm-starve .sv-touch{position:absolute;inset:0;pointer-events:none}
.gm-starve .sv-jz{position:absolute;bottom:0;top:34%;width:46%;pointer-events:auto;touch-action:none}
.gm-starve .sv-jz.l{left:0}.gm-starve .sv-jz.r{right:0}
.gm-starve .sv-jb{position:absolute;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;border:2px solid rgba(255,255,255,.4);background:rgba(255,255,255,.1);pointer-events:none;display:none}
.gm-starve .sv-jk{position:absolute;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);pointer-events:none;display:none}
.gm-starve .sv-tb{position:absolute;right:8px;display:flex;flex-direction:column;gap:6px;pointer-events:auto}
.gm-starve .sv-tb button{width:50px;height:50px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(18,26,34,.66);color:#fff;font:900 15px var(--sans)}
.gm-starve .sv-ui{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;background:radial-gradient(ellipse at 50% 40%,rgba(20,45,62,.55),rgba(8,16,24,.88));overflow:auto;z-index:5}
.gm-starve .sv-card{width:100%;max-width:560px;margin:auto;text-align:center}
.gm-starve .sv-logo{font:900 clamp(40px,8vw,72px)/1 var(--sans);letter-spacing:.04em;text-transform:uppercase;color:#fff;-webkit-text-stroke:3px #1b3a1c;paint-order:stroke fill;text-shadow:0 5px 0 #1b3a1c,0 9px 18px rgba(0,0,0,.45)}
.gm-starve .sv-logo em{font-style:normal;color:#ffd45a}
.gm-starve .sv-sub{font-weight:800;opacity:.75;margin:8px 0 18px;font-size:14px}
.gm-starve .sv-btns{display:flex;flex-direction:column;gap:9px;align-items:center}
.gm-starve .sv-big{border:0;border-radius:14px;padding:13px 26px;font:900 18px var(--sans);color:#fff;background:linear-gradient(#5ec35a,#3c9a3a);box-shadow:0 4px 0 #26692a,0 8px 16px rgba(0,0,0,.35);cursor:pointer;min-width:230px;transition:transform .08s}
.gm-starve .sv-big:hover{transform:translateY(-2px)}
.gm-starve .sv-big:active{transform:translateY(2px);box-shadow:0 1px 0 #26692a}
.gm-starve .sv-big.b{background:linear-gradient(#5aa8e6,#3a78c0);box-shadow:0 4px 0 #204b80,0 8px 16px rgba(0,0,0,.35)}
.gm-starve .sv-big.g{background:linear-gradient(#8a98a6,#64727f);box-shadow:0 4px 0 #3d4852,0 8px 16px rgba(0,0,0,.35);font-size:15px;padding:10px 22px}
.gm-starve .sv-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin-top:12px}
.gm-starve .sv-row>span{font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:.08em;opacity:.7}
.gm-starve .sv-seg{display:inline-flex;background:rgba(255,255,255,.12);border-radius:999px;padding:3px}
.gm-starve .sv-seg button{border:0;background:none;font:800 13px var(--sans);color:#d6e2ea;padding:6px 12px;border-radius:999px;cursor:pointer;min-height:32px}
.gm-starve .sv-seg button.on{background:#fff;color:#1c3a2c}
.gm-starve .sv-pan h3{font:900 32px/1.1 var(--sans);margin:4px 0 8px}
.gm-starve .sv-k{font-size:12px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;opacity:.7}
.gm-starve .sv-t{font-weight:700;opacity:.85;margin:0 0 14px}
.gm-starve .sv-stl{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:6px 0 16px}
.gm-starve .sv-stl div{background:rgba(255,255,255,.1);border-radius:12px;padding:8px 14px;min-width:84px}
.gm-starve .sv-stl b{display:block;font-size:24px;font-weight:900}
.gm-starve .sv-stl span{font-size:11px;font-weight:800;opacity:.65;text-transform:uppercase;letter-spacing:.06em}
.gm-starve .sv-help{text-align:left;font-size:13px;font-weight:600;line-height:1.5;max-width:520px;margin:0 auto 14px;background:rgba(255,255,255,.08);border-radius:12px;padding:10px 14px}
.gm-starve .sv-help b{color:#ffd45a}
.gm-starve .sv-help kbd{color:#fff;border:0;background:rgba(255,255,255,.2);border-radius:5px;padding:0 5px;font:800 12px var(--sans)}
@media (max-width:700px){
.gm-starve .sv-sl{width:38px;height:38px}
.gm-starve .sv-stats{width:118px;padding:5px 7px;gap:3px}
.gm-starve .sv-craft{width:190px;top:120px}
.gm-starve .sv-lb{display:none}
.gm-starve .sv-mm{width:84px;height:84px;top:8px;bottom:auto}
.gm-starve .sv-eq{bottom:108px}
.gm-starve .sv-day span,.gm-starve .sv-day u{display:none}
}`;

const IC = {
  hp: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.3-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.7-8 11-8 11z" fill="#e8434c" stroke="#4f0f14" stroke-width="1.6"/></svg>',
  food: '<svg viewBox="0 0 24 24"><path d="M15 3a5.5 5.5 0 0 1 1 10.8l-2 2-6.5 5a1.8 1.8 0 0 1-2.5-2.5l5-6.5 2-2A5.5 5.5 0 0 1 15 3z" fill="#e0833a" stroke="#4d2408" stroke-width="1.6"/></svg>',
  water: '<svg viewBox="0 0 24 24"><path d="M12 3c3 4.6 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.4 6-11z" fill="#4aa8f0" stroke="#0e3a63" stroke-width="1.6"/></svg>',
  cold: '<svg viewBox="0 0 24 24" fill="none" stroke="#b4ecff" stroke-width="2.4" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5.5" fill="#ffd45a" stroke="#8a5a08" stroke-width="1.6"/><g stroke="#ffd45a" stroke-width="2.2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#cfd8ff" stroke="#3a4684" stroke-width="1.6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>',
  craft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5l4 4M4 20l9-9M12 7l5-4 4 4-4 5z"/></svg>'
};

const HELP = '<b>Survive as many days as you can.</b> Keep <b>life</b>, <b>food</b>, <b>water</b> and <b>warmth</b> up.<br>' +
  '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move · mouse aims · <kbd>click</kbd> / <kbd>Space</kbd> hit, eat, place · <kbd>1</kbd>-<kbd>8</kbd> / wheel pick a slot<br>' +
  '<kbd>E</kbd> use fire / door / chest / bed · <kbd>C</kbd> crafting · <kbd>Q</kbd> drop · drag slots to swap · drink by hitting water<br>' +
  'Wood &rarr; <b>wood pickaxe</b> &rarr; stone &rarr; <b>workbench</b> &rarr; stone, then <b>furnace</b> for gold and diamond. Nights and the north are freezing: build a <b>campfire</b>, craft <b>fur</b> clothes. Dragons live in the snow.';

class Hud {
  constructor(wrap, api, cb) {
    this.api = api; this.cb = cb;
    const h = this.root = document.createElement('div');
    h.className = 'sv-hud'; h.hidden = true;
    h.innerHTML =
      '<div class="sv-day sv-pn"><span class="sv-ic"></span><div><b>Day 1</b> <span>0.0 days</span><u><i></i></u></div></div>' +
      '<div class="sv-lb sv-pn"><h4>Survivors</h4><div></div></div>' +
      '<div class="sv-ctl"><button class="sv-btn" data-b="menu" type="button">' + IC.menu + '<span>Menu</span></button><button class="sv-btn" data-b="craft" type="button">' + IC.craft + '<span>Craft</span></button></div>' +
      '<div class="sv-craft sv-pn" hidden></div>' +
      '<div class="sv-eq"></div>' +
      '<div class="sv-stats sv-pn"></div>' +
      '<div class="sv-hot sv-pn"></div>' +
      '<canvas class="sv-mm" width="224" height="224"></canvas>' +
      '<div class="sv-chest sv-pn" hidden><h5>Chest</h5><div></div></div>' +
      '<div class="sv-sleep sv-pn" hidden>Sleeping&hellip;<small>Press E to wake up</small></div>' +
      '<div class="sv-notes"></div>' +
      '<div class="sv-touch" hidden><div class="sv-jz l"></div><div class="sv-jz r"></div><div class="sv-jb"></div><div class="sv-jk"></div><div class="sv-jb"></div><div class="sv-jk"></div><div class="sv-tb"><button data-b="int" type="button">E</button></div></div>';
    wrap.append(h);
    const q = s => h.querySelector(s);
    this.mm = q('.sv-mm'); this.dayIc = q('.sv-ic'); this.dayB = q('.sv-day b'); this.dayS = q('.sv-day div span'); this.dayU = q('.sv-day u i');
    this.lbEl = q('.sv-lb div'); this.lbBox = q('.sv-lb');
    this.craftEl = q('.sv-craft'); this.chestEl = q('.sv-chest'); this.chestGrid = q('.sv-chest div');
    this.notes = q('.sv-notes'); this.sleep = q('.sv-sleep'); this.touchEl = q('.sv-touch'); this.eq = q('.sv-eq');
    this.tb = q('.sv-tb');
    this.jb = h.querySelectorAll('.sv-jb'); this.jk = h.querySelectorAll('.sv-jk');
    this.zoneL = q('.sv-jz.l'); this.zoneR = q('.sv-jz.r');
    const st = q('.sv-stats');
    this.bars = {};
    [['hp', 'Life', '#e8434c'], ['food', 'Food', '#e0833a'], ['water', 'Water', '#4aa8f0'], ['cold', 'Warmth', '#9fdcff']].forEach(([k, n, c]) => {
      const r = document.createElement('div');
      r.className = 'sv-st'; r.title = n;
      r.innerHTML = IC[k] + '<div><i style="background:' + c + ';width:100%"></i></div>';
      st.append(r);
      this.bars[k] = { r, i: r.querySelector('i') };
    });
    const hot = q('.sv-hot');
    this.slots = [];
    for (let i = 0; i < SLOTS_MAX; i++) {
      const b = document.createElement('button');
      b.className = 'sv-sl'; b.type = 'button'; b.draggable = true; b.dataset.i = i;
      b.innerHTML = '<em>' + (i < 9 ? i + 1 : '') + '</em><img alt="" hidden><b></b>';
      hot.append(b);
      this.slots.push({ b, img: b.querySelector('img'), n: b.querySelector('b'), key: '' });
    }
    this.hot = hot;
    this.buildCraft();
    this.chestSl = [];
    for (let i = 0; i < 12; i++) {
      const b = document.createElement('button');
      b.className = 'sv-sl'; b.type = 'button'; b.dataset.c = i;
      b.innerHTML = '<img alt="" hidden><b></b>';
      this.chestGrid.append(b);
      this.chestSl.push({ b, img: b.querySelector('img'), n: b.querySelector('b'), key: '' });
    }
    h.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.i != null) cb.slot(+t.dataset.i, e);
      else if (t.dataset.c != null) cb.chestGet(+t.dataset.c);
      else if (t.dataset.r) cb.craft(t.dataset.r);
      else if (t.dataset.b === 'menu') cb.menu();
      else if (t.dataset.b === 'craft') this.toggleCraft();
      else if (t.dataset.b === 'int') cb.interact();
    });
    h.addEventListener('contextmenu', e => { const t = e.target.closest('[data-i]'); e.preventDefault(); if (t) cb.drop(+t.dataset.i); });
    let drag = -1;
    hot.addEventListener('dragstart', e => { const t = e.target.closest('[data-i]'); if (t) { drag = +t.dataset.i; try { e.dataTransfer.setData('text', 'x'); } catch (x) {} } });
    hot.addEventListener('dragover', e => e.preventDefault());
    hot.addEventListener('drop', e => { e.preventDefault(); const t = e.target.closest('[data-i]'); if (t && drag >= 0 && drag !== +t.dataset.i) cb.swap(drag, +t.dataset.i); drag = -1; });
    this.sig = {};
    this.sleepOn = false;
  }

  buildCraft() {
    const el = this.craftEl;
    let last = '';
    this.rc = [];
    for (const r of RECIPES) {
      if (r.g !== last) { const h5 = document.createElement('h5'); h5.textContent = r.g; el.append(h5); last = r.g; }
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sv-rc'; b.dataset.r = r.id;
      const cost = Object.keys(r.in).map(k => '<span data-k="' + k + '" data-n="' + r.in[k] + '"><img src="' + iconUrl(k) + '" alt="">' + r.in[k] + '</span>').join('');
      b.innerHTML = '<img src="' + iconUrl(r.id) + '" alt=""><strong>' + ITEMS[r.id].n + (r.st ? '<small>' + STNAME[r.st] + '</small>' : '') + '</strong><div>' + cost + '</div>';
      el.append(b);
      this.rc.push({ b, r, chips: [...b.querySelectorAll('span')], key: '' });
    }
  }

  show(on) { this.root.hidden = !on; }
  toggleCraft(v) { this.craftEl.hidden = v == null ? !this.craftEl.hidden : !v; this.cb.layout && this.cb.layout(); }
  note(m) {
    const d = document.createElement('div');
    d.textContent = m;
    this.notes.append(d);
    while (this.notes.children.length > 3) this.notes.firstChild.remove();
    this.api.timeout(() => d.remove(), 2700);
  }

  setSlot(s, it) {
    const key = it ? it.i + ':' + it.n : '';
    if (s.key === key) return;
    s.key = key;
    if (!it) { s.img.hidden = true; s.n.textContent = ''; return; }
    s.img.hidden = false; s.img.src = iconUrl(it.i);
    s.n.textContent = it.n > 1 ? it.n : '';
  }

  sync(S) {
    const bag = S.bag ? 16 : 8;
    const sg = this.sig;
    if (sg.bag !== bag) { sg.bag = bag; this.hot.style.gridTemplateColumns = 'repeat(8,1fr)'; this.slots.forEach((s, i) => { s.b.hidden = i >= bag; }); }
    for (let i = 0; i < bag; i++) {
      const s = this.slots[i];
      this.setSlot(s, S.inv[i]);
      s.b.classList.toggle('on', i === S.sel);
    }
    for (const k of ['hp', 'food', 'water', 'cold']) {
      const v = Math.round(clamp(S[k], 0, 100)), b = this.bars[k];
      if (sg[k] !== v) { sg[k] = v; b.i.style.width = v + '%'; b.r.classList.toggle('low', v < 20); }
    }
    const day = Math.floor(S.time / DAY) + 1, ph = phaseOf(S.time), dk = darkOf(S.time);
    const dt = 'Day ' + day + (dk > .6 ? ' · Night' : dk > .05 ? ' · Dusk' : '');
    if (sg.day !== dt) { sg.day = dt; this.dayB.textContent = dt; }
    const dst = S.days.toFixed(1) + ' days';
    if (sg.dst !== dst) { sg.dst = dst; this.dayS.textContent = dst; }
    const moon = dk > .5 ? 1 : 0;
    if (sg.moon !== moon) { sg.moon = moon; this.dayIc.innerHTML = moon ? IC.moon : IC.sun; }
    this.dayU.style.width = (ph * 100).toFixed(1) + '%';
    const eq = (S.head ? 'h' : '') + (S.body ? 'b' : '');
    if (sg.eq !== eq) { sg.eq = eq; this.eq.innerHTML = (S.head ? '<img src="' + iconUrl('hat') + '" alt="">' : '') + (S.body ? '<img src="' + iconUrl('coat') + '" alt="">' : ''); }
    if (!this.craftEl.hidden) {
      const counts = {};
      for (const s of S.inv) if (s) counts[s.i] = (counts[s.i] || 0) + s.n;
      const near = [0, S.station(1), S.station(2)];
      for (const c of this.rc) {
        let ok = true;
        const key = [];
        for (const ch of c.chips) {
          const has = (counts[ch.dataset.k] || 0) >= +ch.dataset.n;
          if (!has) ok = false;
          key.push(has ? 1 : 0);
        }
        const nst = c.r.st && !near[c.r.st];
        key.push(nst ? 1 : 0);
        const ks = key.join('');
        if (c.key === ks) continue;
        c.key = ks;
        c.chips.forEach((ch, i) => ch.classList.toggle('has', key[i] === 1));
        c.b.classList.toggle('ok', ok && !nst);
        c.b.classList.toggle('no', !ok);
        c.b.classList.toggle('nst', ok && !!nst);
      }
    }
    const co = !!S.chest;
    if (this.chestEl.hidden === co) this.chestEl.hidden = !co;
    if (co) for (let i = 0; i < 12; i++) this.setSlot(this.chestSl[i], S.chest[i]);
    if (this.sleepOn !== !!S.sleeping) { this.sleepOn = !!S.sleeping; this.sleep.hidden = !this.sleepOn; }
    const lb = S.lb.map(r => '<div class="sv-lbr' + (r.me ? ' me' : '') + (r.dead ? ' dead' : '') + '"><b>' + r.n + '</b><span>' + r.name.replace(/[<>&"]/g, '') + '</span><i>' + r.days + '</i></div>').join('');
    if (sg.lb !== lb) { sg.lb = lb; this.lbEl.innerHTML = lb; }
  }
}

const STEP = 1 / 60;
const VIEW_X = 840, VIEW_Y = 600;
const NEWSEED = () => (Math.random() * 4294967295) >>> 0;
const okNum = v => typeof v === 'number' && isFinite(v);
function cleanState(st) {
  if (!st || typeof st !== 'object' || st.v !== 1 || !okNum(st.seed) || !okNum(st.time) || st.time < 0 || !okNum(st.nextId)) return null;
  if (!Array.isArray(st.res) || !Array.isArray(st.structs) || !Array.isArray(st.players)) return null;
  if (!st.res.every(r => Array.isArray(r) && okNum(r[0]) && okNum(r[1]) && okNum(r[2]))) return null;
  if (!st.structs.every(s => s && typeof s === 'object' && !!ST[s.t] && okNum(s.x) && okNum(s.y) && okNum(s.hp) && (s.inv == null || Array.isArray(s.inv)))) return null;
  for (const p of st.players) {
    if (!p || typeof p !== 'object' || !okNum(p.x) || !okNum(p.y) || !okNum(p.hp) || !okNum(p.food) || !okNum(p.water) || !okNum(p.cold) || !okNum(p.born) || !Array.isArray(p.inv)) return null;
    if (!p.inv.every(s => s == null || (typeof s === 'object' && !!ITEMS[s.i] && okNum(s.n)))) return null;
    p.inv = p.inv.map(s => s || null);
    if (p.inv.length < SLOTS_MAX) p.inv = p.inv.concat(new Array(SLOTS_MAX - p.inv.length).fill(null));
    if (!okNum(p.sel)) p.sel = 0;
    if (!okNum(p.bag)) p.bag = 0;
    if (!okNum(p.kills)) p.kills = 0;
    if (!okNum(p.crafted)) p.crafted = 0;
    p.alive = !!p.alive;
  }
  return st;
}
function cleanRun(run) {
  if (!run || typeof run !== 'object') return null;
  let st = null;
  try { st = cleanState(run.st); } catch (e) { st = null; }
  return st ? { st, at: okNum(run.at) ? run.at : 0 } : null;
}
const fin = v => typeof v === 'number' && isFinite(v);
const clean = s => String(s == null ? '' : s).replace(/[<>&"']/g, '').slice(0, 16);

class StarveGame {
  constructor(root, api) {
    this.root = root; this.api = api;
    this.coarse = matchMedia('(pointer: coarse)').matches;
    this.touch = this.coarse;
    this.audio = mkAudio(api);
    const wrap = this.wrap = document.createElement('div');
    wrap.className = 'sv-wrap';
    root.append(wrap);
    const cv = this.cv = document.createElement('canvas');
    cv.className = 'sv-cv';
    wrap.append(cv);
    this.hud = new Hud(wrap, api, {
      slot: (i, e) => this.onSlot(i, e),
      chestGet: i => this.cmd({ c: 'cget', s: i }),
      craft: id => this.cmd({ c: 'craft', r: id }),
      menu: () => this.openMenu(),
      interact: () => this.interact(),
      drop: i => this.cmd({ c: 'drop', s: i }),
      swap: (a, b) => this.cmd({ c: 'swap', a, b })
    });
    const ui = this.ui = document.createElement('div');
    ui.className = 'sv-ui';
    wrap.append(ui);
    ui.addEventListener('click', e => this.uiClick(e));
    let sv = api.load();
    if (!sv || typeof sv !== 'object') sv = {};
    this.opts = Object.assign({ bots: 3 }, sv.opts && typeof sv.opts === 'object' ? sv.opts : {});
    this.opts.bots = [0, 3, 7].includes(this.opts.bots) ? this.opts.bots : 3;
    this.run = cleanRun(sv.run);
    this.state = 'menu'; this.role = null; this.sim = null; this.me = null; this.renderer = null;
    this.paused = false; this.acc = 0; this.fxQ = []; this.evQ = [];
    this.sel = 0; this.keys = new Set(); this.mx = .5; this.my = .5; this.useMouse = false;
    this.atkKey = false; this.atkMouse = false; this.stick = [null, null]; this.tAim = null; this.tAtk = false;
    this.lastHp = 100; this.lastDay = 1; this.hudT = 0; this.saveT = 0; this.tipT = 0; this.tip = 0;
    this.G = null; this.ghost = null; this.deadAt = 0;
    this.pmap = new Map();
    this.setupInput();
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(wrap);
    api.loop((dt, now) => this.frame(dt, now));
    root.__st = this;
    this.bgEnd = bgHost(api, wrap, () => this.role === 'host' && !!this.sim && !!this.renderer, d => this.bgStep(d));
  }

  bgStep(dt) {
    const sim = this.sim, me = this.me;
    if (!sim || this.role !== 'host') return;
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < 4) {
      this.acc -= STEP; n++;
      if (me) { me.inp.mx = me.inp.my = 0; me.inp.atk = 0; }
      sim.step(STEP);
      this.hostPost();
      sim.fx.length = 0; sim.ev.length = 0;
    }
    if (n === 4) this.acc = 0;
    if (me) { this.hsaveT -= dt; if (this.hsaveT <= 0) { this.hsaveT = 4; this.hostSave(); } }
  }

  destroy() {
    this.dead = true;
    if (this.bgEnd) this.bgEnd();
    try { this.ro.disconnect(); } catch (e) {}
    this.audio.close();
    this.saveNow();
  }

  myName() {
    try {
      const p = JSON.parse(localStorage.getItem('gameplay:profile'));
      if (p && (p.username || p.displayName)) return clean(p.username || p.displayName);
    } catch (e) {}
    return 'You';
  }

  persist() { this.api.save({ opts: this.opts, run: this.run }); }

  fit() {
    const r = this.wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    const cap = 2.3e6;
    if (w * h > cap) { const s = Math.sqrt(cap / (w * h)); w = Math.round(w * s); h = Math.round(h * s); }
    if (this.renderer && (this.cv.width !== w || this.cv.height !== h || this.renderer.touch !== this.touch)) this.renderer.resize(w, h, this.touch);
  }

  setTouch(on) {
    if (this.touch === on) return;
    this.touch = on;
    this.hud.touchEl.hidden = !on || this.state !== 'play';
    this.fit();
  }

  setupInput() {
    const api = this.api, cv = this.cv, h = this.hud;
    api.on(window, 'keydown', e => this.key(e, true));
    api.on(window, 'keyup', e => this.key(e, false));
    api.on(window, 'blur', () => { this.keys.clear(); this.atkKey = false; this.atkMouse = false; });
    api.on(cv, 'pointerdown', e => {
      if (e.pointerType === 'touch') { this.setTouch(true); return; }
      this.setTouch(false);
      this.useMouse = true; this.moveMouse(e);
      if (e.button !== 0 || this.state !== 'play') return;
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      const it = this.selItem();
      if (it && ITEMS[it.i].k === 'place') this.placeAt(this.calcGhost(this.me, this.sim));
      else this.atkMouse = true;
    });
    api.on(cv, 'pointermove', e => { if (e.pointerType !== 'touch') { this.useMouse = true; this.moveMouse(e); } });
    api.on(window, 'pointerup', e => { if (e.pointerType !== 'touch') this.atkMouse = false; });
    api.on(cv, 'contextmenu', e => e.preventDefault());
    api.on(cv, 'wheel', e => {
      if (this.state !== 'play') return;
      e.preventDefault();
      const n = this.slotCount();
      this.sel = (this.sel + (e.deltaY > 0 ? 1 : -1) + n) % n;
    }, { passive: false });
    const zone = (el, idx) => {
      const base = h.jb[idx], knob = h.jk[idx];
      let pid = null, ox = 0, oy = 0, t0 = 0;
      const rect = () => h.touchEl.getBoundingClientRect();
      api.on(el, 'pointerdown', e => {
        if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
        this.setTouch(true);
        if (pid != null || this.state !== 'play') return;
        e.preventDefault();
        pid = e.pointerId; t0 = performance.now();
        try { el.setPointerCapture(pid); } catch (x) {}
        const r = rect();
        ox = e.clientX; oy = e.clientY;
        base.style.display = knob.style.display = 'block';
        base.style.left = knob.style.left = (ox - r.left) + 'px';
        base.style.top = knob.style.top = (oy - r.top) + 'px';
        this.stick[idx] = { x: 0, y: 0, d: 0 };
      });
      api.on(el, 'pointermove', e => {
        if (e.pointerId !== pid) return;
        let dx = e.clientX - ox, dy = e.clientY - oy;
        const d = Math.hypot(dx, dy), m = 52;
        if (d > m) { dx = dx / d * m; dy = dy / d * m; }
        const r = rect();
        knob.style.left = (ox - r.left + dx) + 'px'; knob.style.top = (oy - r.top + dy) + 'px';
        this.stick[idx] = { x: dx / m, y: dy / m, d: Math.min(d, m) };
      });
      const up = e => {
        if (e.pointerId !== pid) return;
        pid = null;
        base.style.display = knob.style.display = 'none';
        const s = this.stick[idx];
        this.stick[idx] = null;
        if (idx === 1 && this.state === 'play') {
          const it = this.selItem();
          if (it && ITEMS[it.i].k === 'place' && this.tGhost) this.placeAt(this.tGhost);
          else if (!s || s.d < 14) {
            if (performance.now() - t0 < 260 && it && ITEMS[it.i].k === 'food') this.cmd({ c: 'use', s: this.sel });
          }
          this.tGhost = null;
        }
      };
      api.on(el, 'pointerup', up);
      api.on(el, 'pointercancel', up);
    };
    zone(h.zoneL, 0);
    zone(h.zoneR, 1);
  }

  moveMouse(e) {
    const r = this.cv.getBoundingClientRect();
    this.mx = (e.clientX - r.left) / r.width; this.my = (e.clientY - r.top) / r.height;
  }

  slotCount() { return this.bagOn() ? 16 : 8; }
  bagOn() { return this.role === 'guest' ? !!(this.G && this.G.bag) : !!(this.me && this.me.bag); }
  inv() { return this.role === 'guest' ? (this.G ? this.G.inv : []) : (this.me ? this.me.inv : []); }
  selItem() { return this.inv()[this.sel] || null; }
  chestOpen() { return this.role === 'guest' ? !!(this.G && this.G.chest) : !!(this.me && this.me.chest); }

  key(e, down) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const c = e.code;
    if (!down) { this.keys.delete(c); if (c === 'Space') this.atkKey = false; return; }
    if (this.state !== 'play') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) { this.keys.add(c); e.preventDefault(); return; }
    if (c === 'Space') { this.atkKey = true; e.preventDefault(); const it = this.selItem(); if (it && ITEMS[it.i].k === 'place' && !e.repeat) { this.placeAt(this.calcGhost(this.me, this.sim)); this.atkKey = false; } return; }
    if (e.repeat) return;
    if (c === 'KeyE') this.interact();
    else if (c === 'KeyC') this.hud.toggleCraft();
    else if (c === 'KeyQ') this.cmd({ c: 'drop', s: this.sel });
    else if (c === 'KeyF') this.cmd({ c: 'use', s: this.sel });
    else if (/^Digit[0-9]$/.test(c)) {
      const n = c === 'Digit0' ? 9 : +c[5] - 1;
      if (n < this.slotCount()) this.onSlot(n, null, true);
    }
  }

  onSlot(i, e, keyed) {
    if (this.state !== 'play') return;
    const it = this.inv()[i] || null;
    if (this.chestOpen() && it && !keyed) { this.cmd({ c: 'cput', s: i }); return; }
    const k = it ? ITEMS[it.i].k : '';
    if (i === this.sel && it && (k === 'food' || k === 'wear' || k === 'bag')) this.cmd({ c: 'use', s: i });
    else {
      this.sel = i;
      if (it && (k === 'wear' || k === 'bag')) this.cmd({ c: 'use', s: i });
    }
  }

  interact() {
    if (this.state !== 'play') return;
    if (this.chestOpen()) this.cmd({ c: 'cclose' });
    else this.cmd({ c: 'int' });
  }

  cmd(c) {
    if (this.state !== 'play') return;
    if (this.role === 'guest') { if (this.net && this.net.connected) this.net.send({ t: 'cmd', c }); }
    else if (this.me && this.sim && !(this.paused && this.role === 'solo')) this.sim.cmd(this.me, c);
  }

  placeAt(g) {
    if (!g) return;
    this.cmd({ c: 'place', s: this.sel, x: g.x, y: g.y });
  }

  get net() { return this.api.net; }

  uiClick(e) {
    const s = e.target.closest('[data-k][data-v]');
    if (s) {
      const k = s.dataset.k;
      this.opts[k] = +s.dataset.v;
      s.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === s));
      this.persist();
      return;
    }
    const b = e.target.closest('[data-a]');
    if (!b) return;
    this.api.sfx('tap');
    const f = this.acts && this.acts[b.dataset.a];
    if (f) f(b);
  }

  panel(html, acts) {
    this.acts = acts;
    this.ui.innerHTML = html;
    this.ui.hidden = false;
    this.ui.scrollTop = 0;
  }
  hidePanel() { this.ui.hidden = true; this.acts = null; }

  seg(k, list) {
    return '<div class="sv-seg" data-kk="' + k + '">' + list.map(([v, n]) => '<button type="button" data-k="' + k + '" data-v="' + v + '" class="' + (this.opts[k] === v ? 'on' : '') + '">' + n + '</button>').join('') + '</div>';
  }

  ensureDemo() {
    if (this.demo) return;
    const sim = this.demo = new Sim({ seed: 7, solo: true, time: DAY * .12 });
    for (let i = 0; i < 4; i++) sim.addPlayer({ name: BOTNAMES[i], ctl: 'bot' });
    sim.populate();
    this.demoR = new Renderer(this.cv, this.hud.mm, sim.W);
    this.demoCam = { x: 2000, y: 2000 };
  }

  showMenu() {
    this.state = 'menu'; this.role = null; this.me = null; this.sim = null; this.G = null;
    this.paused = false;
    this.hud.show(false);
    this.hud.touchEl.hidden = true;
    this.ensureDemo();
    this.renderer = this.demoR; this.sim = this.demo;
    this.fit();
    const sv = this.run && this.run.st && this.run.st.v === 1 ? this.run : null;
    let cont = '';
    if (sv) {
      const me = sv.st.players.find(p => p.ctl === 'local');
      const dys = me ? Math.max(0, ((me.alive ? sv.st.time : me.diedAt) - me.born) / DAY) : 0;
      cont = '<button class="sv-big" data-a="cont" type="button">Continue<small>Day ' + (Math.floor(sv.st.time / DAY) + 1) + ' &middot; ' + dys.toFixed(1) + ' days survived</small></button>';
    }
    this.panel('<div class="sv-card"><div class="sv-logo">STARVE<em>.IO</em></div><div class="sv-sub">Hunger, thirst and the cold. How many days can you last?</div>' +
      '<div class="sv-btns"><button class="sv-big" data-a="play" type="button">' + (sv ? 'New game' : 'Play') + '</button>' + cont +
      '<button class="sv-big b" data-a="online" type="button">Play online<small>2 to 16 players, shared world</small></button>' +
      '<button class="sv-big g" data-a="how" type="button">How to play</button></div>' +
      '<div class="sv-row"><span>Other survivors</span>' + this.seg('bots', [[0, 'None'], [3, 'Few'], [7, 'Many']]) + '</div>' +
      '</div>', {
      play: () => this.startSolo(false),
      cont: () => this.startSolo(true),
      online: () => this.goOnline(),
      how: () => this.showHow(() => this.showMenu())
    });
  }

  showHow(back) {
    this.panel('<div class="sv-card sv-pan"><p class="sv-k">Starve.io</p><h3>How to play</h3><div class="sv-help">' + HELP + '</div><div class="sv-btns"><button class="sv-big" data-a="back" type="button">Back</button></div></div>', { back });
  }

  openMenu() {
    if (this.state !== 'play') return;
    this.state = 'panel';
    this.paused = true;
    const online = this.role !== 'solo';
    this.panel('<div class="sv-card sv-pan"><p class="sv-k">Starve.io</p><h3>Menu</h3><div class="sv-btns"><button class="sv-big" data-a="res" type="button">Resume</button><button class="sv-big g" data-a="how" type="button">How to play</button>' +
      (online ? '' : '<button class="sv-big g" data-a="new" type="button">New world</button>') +
      '<button class="sv-big g" data-a="quit" type="button">' + (online ? 'Leave game' : 'Save and quit') + '</button></div>' + (online ? '<p class="sv-t" style="margin-top:12px">Online: the world keeps running while this menu is open.</p>' : '') + '</div>', {
      res: () => this.closeMenu(),
      how: () => this.showHow(() => this.openMenuAgain()),
      new: () => { this.finishRun(); this.startSolo(false); },
      quit: () => this.quit()
    });
  }
  openMenuAgain() { this.state = 'play'; this.openMenu(); }
  closeMenu() { this.hidePanel(); this.state = 'play'; this.paused = false; }

  quit() {
    if (this.role === 'solo') { this.saveNow(); this.finishRun(true); }
    else this.leaveOnline();
    this.showMenu();
  }

  finishRun(keep) {
    const me = this.me;
    if (me && this.sim) {
      const d = this.role === 'guest' ? this.G.days : this.sim.days(me);
      if (d > 0) this.api.submit(Math.round(d * 10) / 10);
    }
    if (!keep && this.role === 'solo') { this.run = null; this.persist(); }
  }

  saveNow() {
    if (this.role === 'solo' && this.sim && this.me && this.me.alive && this.state !== 'menu') {
      this.run = { st: this.sim.saveState(), at: Date.now() };
      this.persist();
    }
  }

  restorePlayers(sim, list, pick) {
    let me = null;
    for (const s of list) {
      const ctl = pick(s);
      if (!ctl) continue;
      const p = sim.addPlayer({ id: s.id, name: s.name, color: s.color, ctl: ctl.ctl });
      Object.assign(p, { x: s.x, y: s.y, hp: s.hp, food: s.food, water: s.water, cold: s.cold, inv: s.inv, sel: s.sel, bag: s.bag, head: s.head, body: s.body, alive: s.alive, born: s.born, kills: s.kills, crafted: s.crafted, diedAt: s.diedAt, finalDays: s.finalDays, dirty: true });
      if (ctl.me) me = p;
    }
    return me;
  }

  startSolo(resume) {
    this.leaveOnline(true);
    let sim, me;
    if (resume && this.run && this.run.st) {
      try {
        const st = this.run.st;
        sim = new Sim({ seed: st.seed, solo: true, time: st.time });
        const list = sim.loadState(st);
        me = this.restorePlayers(sim, list, s => s.ctl === 'local' ? { ctl: 'local', me: 1 } : s.ctl === 'bot' ? { ctl: 'bot' } : null);
        if (!me) me = sim.addPlayer({ name: this.myName(), ctl: 'local' });
        if (!me.alive) sim.respawn(me);
      } catch (e) { sim = null; this.run = null; this.persist(); }
    }
    if (!sim) {
      sim = new Sim({ seed: NEWSEED(), solo: true });
      me = sim.addPlayer({ name: this.myName(), ctl: 'local' });
      for (let i = 0; i < this.opts.bots; i++) sim.addPlayer({ name: BOTNAMES[(i * 3 + 1) % BOTNAMES.length], ctl: 'bot' });
    }
    sim.populate();
    this.begin('solo', sim, me);
  }

  idle() { return this.state === 'menu' || this.state === 'lobby' || this.state === 'wait'; }

  begin(role, sim, me) {
    this.role = role; this.sim = sim; this.me = me;
    this.renderer = new Renderer(this.cv, this.hud.mm, sim.W);
    this.state = 'play'; this.paused = false; this.acc = 0; this.fxQ.length = 0; this.waitRespawn = false;
    this.sel = me && me.sel ? me.sel : 0;
    this.hud.show(true);
    this.hud.touchEl.hidden = !this.touch;
    this.hud.toggleCraft(false);
    this.hidePanel();
    this.lastHp = me ? me.hp : 100; this.lastDay = Math.floor(sim.time / DAY) + 1;
    this.tip = 0; this.tipT = 3; this.saveT = 6; this.hsaveT = 4;
    this.api.label('Days');
    this.api.score(0);
    this.fit();
    this.hud.sig = {};
    this.hud.slots.forEach(s => { s.key = '~'; });
    this.hud.rc.forEach(c => { c.key = ''; });
  }

  frame(dt, now) {
    if (!this.renderer) return;
    if (this.role === 'guest' && this.G && this.G.started) this.guestFrame(dt, now);
    else this.hostFrame(dt, now);
  }

  applyLocalInput() {
    const me = this.me;
    if (!me || !me.alive) return;
    const inp = me.inp, i = this.readInput(me);
    inp.mx = i.mx; inp.my = i.my; inp.a = i.a; inp.atk = i.atk;
    me.sel = this.sel;
  }

  readInput(me) {
    const k = this.keys, st = this.stick;
    let mx = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let my = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    if (st[0]) { mx += st[0].x; my += st[0].y; }
    const R = this.renderer;
    let a = me.a || 0, atk = this.atkKey || this.atkMouse;
    if (st[1] && st[1].d > 14) { a = Math.atan2(st[1].y, st[1].x); atk = true; }
    else if (this.useMouse && !this.touch) {
      const wx = R.cam.x + (this.mx * this.cv.width - this.cv.width / 2) / R.k, wy = R.cam.y + (this.my * this.cv.height - this.cv.height / 2) / R.k;
      a = Math.atan2(wy - me.y, wx - me.x);
    } else if (mx || my) a = Math.atan2(my, mx);
    const it = this.selItem();
    if (it && ITEMS[it.i].k === 'place') atk = false;
    if (this.state !== 'play') { mx = my = 0; atk = false; }
    return { mx: clamp(mx, -1, 1), my: clamp(my, -1, 1), a, atk: atk ? 1 : 0 };
  }

  hostFrame(dt, now) {
    const sim = this.sim, me = this.me, host = this.role === 'host';
    if (!(this.paused && this.role === 'solo')) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n < 4) {
        this.acc -= STEP; n++;
        if (this.state === 'play') this.applyLocalInput();
        else if (me) { me.inp.mx = me.inp.my = 0; me.inp.atk = 0; }
        sim.step(STEP);
        if (host) this.hostPost();
        if (sim.fx.length) { for (const f of sim.fx) this.fxQ.push(f); sim.fx.length = 0; }
        sim.ev.length = 0;
        if (this.idle()) this.keepDemo();
      }
      if (n === 4) this.acc = 0;
    }
    const v = this.view || (this.view = {});
    v.time = sim.time;
    v.drops = [...sim.drops.values()]; v.structs = [...sim.structs.values()]; v.animals = [...sim.animals.values()]; v.players = [...sim.players.values()]; v.projs = [...sim.projs.values()];
    v.me = me; v.cam = me;
    if (this.idle()) {
      const t = this.demoT && this.demoT.alive ? this.demoT : null;
      v.cam = t || this.demoCam;
      if (t) { this.demoCam.x = t.x; this.demoCam.y = t.y; }
      v.me = null;
    }
    this.render(v, dt);
    if (host && me) { this.hsaveT -= dt; if (this.hsaveT <= 0) { this.hsaveT = 4; this.hostSave(); } }
  }

  keepDemo() {
    if (this.demoT && this.demoT.alive) return;
    this.demoT = null;
    for (const p of this.sim.players.values()) if (p.alive) { this.demoT = p; break; }
  }

  curDays() { return this.role === 'guest' ? this.G.days : this.sim.days(this.me); }

  render(v, dt) {
    const sim = this.sim, me = this.me, R = this.renderer, A = this.audio;
    for (const f of this.fxQ) R.fx(f, v.me, A);
    this.fxQ.length = 0;
    R.draw(v, dt, A);
    if (!me || this.idle()) return;
    if (me.notes.length) { for (const m of me.notes) this.hud.note(m); me.notes.length = 0; }
    if (me.hp < this.lastHp - 2 && me.alive) { A.play('hurt'); R.shake = .22; }
    this.lastHp = me.hp;
    const day = Math.floor(sim.time / DAY) + 1;
    if (day !== this.lastDay) { this.lastDay = day; A.play('day'); this.hud.note('Day ' + day + ' begins'); }
    const days = this.curDays();
    if (me.alive) this.api.score(Math.round(days * 10) / 10);
    this.drawGhost(R, me, sim);
    this.hudT -= dt;
    if (this.hudT <= 0) { this.hudT = .07; this.hud.sync(this.hudState(days)); }
    if (!me.alive && this.state === 'play' && !this.waitRespawn) this.onDeath({ days: me.finalDays || days, kills: me.kills, crafted: me.crafted, cause: me.lastCause });
    this.tips(dt, me);
    if (this.role === 'solo') { this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 8; this.saveNow(); } }
  }

  hudState(days) {
    if (this.role === 'guest') return this.guestHud(days);
    const sim = this.sim, me = this.me;
    const rows = this.lbRows(sim.lb, id => { const q = sim.players.get(id); return q ? q.name : '?'; }, me.id, days);
    return {
      bag: me.bag, inv: me.inv, sel: this.sel, hp: me.hp, food: me.food, water: me.water, cold: me.cold, time: sim.time, days,
      head: me.head, body: me.body, station: lv => sim.station(me, lv), chest: me.chest ? ((sim.structs.get(me.chest) || {}).inv || null) : null,
      sleeping: me.sleeping, lb: rows
    };
  }

  lbRows(lb, nameOf, myId, myDays) {
    const rows = lb.map((r, i) => ({ me: r[0] === myId, dead: !r[3], n: i + 1, name: nameOf(r[0]), days: r[1].toFixed(1) }));
    if (!rows.some(r => r.me)) rows.push({ me: true, dead: false, n: '-', name: 'You', days: myDays.toFixed(1) });
    return rows;
  }

  target(me) {
    const R = this.renderer;
    if (this.stick[1] && this.stick[1].d > 14 || this.touch) {
      const s = this.stick[1];
      if (!s || s.d <= 14) return null;
      const a = Math.atan2(s.y, s.x), d = clamp(70 + s.d * 2.4, 70, 200);
      return { x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d };
    }
    if (!this.useMouse) return { x: me.x + Math.cos(me.a || 0) * 100, y: me.y + Math.sin(me.a || 0) * 100 };
    return { x: R.cam.x + (this.mx * this.cv.width - this.cv.width / 2) / R.k, y: R.cam.y + (this.my * this.cv.height - this.cv.height / 2) / R.k };
  }

  calcGhost(me, sim) {
    this.ghost = null;
    const it = this.selItem();
    if (!me || !me.alive || !it || ITEMS[it.i].k !== 'place' || this.state !== 'play') { this.tGhost = null; return null; }
    const tg = this.target(me);
    if (!tg) { this.tGhost = null; return null; }
    const t = it.i, d = ST[t];
    let x = tg.x, y = tg.y;
    const dd = Math.hypot(x - me.x, y - me.y);
    if (dd > 200) { x = me.x + (x - me.x) / dd * 200; y = me.y + (y - me.y) / dd * 200; }
    if (d.snap) { x = Math.floor(x / SNAP) * SNAP + SNAP / 2; y = Math.floor(y / SNAP) * SNAP + SNAP / 2; }
    const why = sim.canPlace(me, t, x, y);
    this.ghost = { x, y, ok: !why, t, d, why };
    if (this.stick[1]) this.tGhost = this.ghost;
    return this.ghost;
  }

  drawGhost(R, me, sim) {
    const o = this.calcGhost(me, sim);
    if (!o) return;
    const { x, y, t, d, why } = o;
    const g = R.g, cw = R.cv.width, ch = R.cv.height, k = R.k;
    g.setTransform(k, 0, 0, k, cw / 2 - R.cam.x * k, ch / 2 - R.cam.y * k);
    g.globalAlpha = .6;
    const c = spr('st_' + t, d.hs * 2 + 16, (t === 'bed' ? d.hs * 2.8 : d.hs * 2) + 16, gg => drawStruct(gg, t));
    blit(g, c, x, y);
    g.globalAlpha = .38;
    g.fillStyle = why ? '#ff2a2a' : '#35ff6a';
    if (d.circ) { g.beginPath(); g.arc(x, y, d.hs, 0, 6.283); g.fill(); } else g.fillRect(x - d.hs, y - d.hs * (t === 'bed' ? 1.4 : 1), d.hs * 2, d.hs * (t === 'bed' ? 2.8 : 2));
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  tips(dt, me) {
    this.tipT -= dt;
    if (this.tipT > 0 || this.role === 'guest' && !this.G) return;
    this.tipT = 2;
    const inv = this.inv(), cnt = id => { let n = 0; for (const s of inv) if (s && s.i === id) n += s.n; return n; };
    const tips = [
      () => this.touch ? 'Drag the right stick toward a tree to chop it' : 'WASD to move, hold left click on a tree to chop it',
      () => cnt('wood') >= 10 && !cnt('pick_wood') ? 'You have wood. Press C to craft a pickaxe' : null,
      () => cnt('pick_wood') && !cnt('pick_stone') && cnt('stone') < 10 ? 'Stones need a pickaxe. Equip it and hit gray rocks' : null,
      () => darkOf(this.sim ? this.sim.time : 0) > .15 ? 'Night is coming. Craft a campfire and stay close to it' : null,
      () => me.food < 40 ? 'Hungry? Eat berries from bushes or hunt rabbits' : null,
      () => me.water < 40 ? 'Thirsty? Hit the water with your hand to drink' : null
    ];
    const f = tips[this.tip];
    if (!f) return;
    const m = f();
    if (m) { this.hud.note(m); this.tip++; this.tipT = 7; }
    else if (this.tip === 0) this.tipT = 1;
    else if (this.tip < tips.length) { this.tip++; }
  }

  onDeath(d) {
    this.state = 'dying';
    this.keys.clear(); this.atkMouse = this.atkKey = false;
    this.audio.play('death');
    this.api.submit(Math.round(d.days * 10) / 10);
    this.api.timeout(() => this.showDeath(this.G && this.G.deadInfo || d), 1100);
  }

  showDeath(d) {
    if (this.state !== 'dying') return;
    this.state = 'dead';
    this.hud.toggleCraft(false);
    const online = this.role !== 'solo';
    this.panel('<div class="sv-card sv-pan"><p class="sv-k">You died</p><h3>' + (d.cause ? 'Killed by ' + clean(d.cause) : 'Game over') + '</h3>' +
      '<div class="sv-stl"><div><b>' + d.days.toFixed(1) + '</b><span>Days</span></div><div><b>' + (d.kills | 0) + '</b><span>Kills</span></div><div><b>' + (d.crafted | 0) + '</b><span>Crafted</span></div></div>' +
      '<div class="sv-btns"><button class="sv-big" data-a="again" type="button">' + (online ? 'Respawn' : 'Play again') + '</button><button class="sv-big g" data-a="menu" type="button">' + (online ? 'Leave game' : 'Menu') + '</button></div></div>', {
      again: () => this.respawn(),
      menu: () => { if (online) this.leaveOnline(); else { this.run = null; this.persist(); } this.showMenu(); }
    });
  }

  respawn() {
    if (this.role === 'guest') { if (this.net && this.net.connected) this.net.send({ t: 'respawn' }); this.waitRespawn = true; this.rwT = 1.2; this.hidePanel(); this.state = 'play'; return; }
    this.sim.respawn(this.me);
    this.me.inp.mx = this.me.inp.my = this.me.inp.atk = 0;
    this.sel = 0; this.lastHp = 100; this.tip = 0; this.tipT = 3;
    this.hidePanel(); this.state = 'play';
    this.hud.slots.forEach(s => { s.key = '~'; });
    if (this.role === 'solo') { this.saveT = 2; }
  }
}

const SNAPEVERY = 3;
const SAVEKEY = 'gameplay:svsave';
const RX = 860, RY = 620, FXR = 900;
const NETO = { title: 'Starve.io', sizes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], defaultSize: 8, min: 2, max: 16, bots: true };
const CMDS = ['craft', 'use', 'drop', 'place', 'int', 'cput', 'cget', 'cclose', 'swap'];
const rnd = Math.round;
const AKI = {};
AK.forEach((k, i) => { AKI[k] = i; });
const packInv = inv => inv.map(s => s ? [IDX[s.i], s.n] : 0);
const unpackInv = a => { const o = new Array(SLOTS_MAX).fill(null); (a || []).forEach((c, i) => { if (c && i < SLOTS_MAX && IDS[c[0]]) o[i] = { i: IDS[c[0]], n: c[1] }; }); return o; };

Object.assign(StarveGame.prototype, {
  async goOnline() {
    if (this.joining) return;
    this.joining = true;
    this.bindNet();
    this.leaveOnline(true);
    this.ensureDemo();
    this.renderer = this.demoR; this.sim = this.demo;
    this.state = 'lobby';
    this.hidePanel();
    this.fit();
    let r = null;
    try { r = await this.net.room(NETO); } catch (e) {}
    this.joining = false;
    if (this.dead) return;
    if (!r) { if (this.state === 'lobby') this.showMenu(); return; }
    if (r.role === 'host') this.hostReady(r); else this.guestWait(r);
  },

  bindNet() {
    if (this.bound) return;
    this.bound = true;
    const n = this.net;
    n.on('data', (m, from) => this.onData(m, from));
    n.on('leave', p => this.onLeave(p));
    n.on('rejoin', p => this.onRejoin(p));
    n.on('lobby', () => { if (this.role === 'guest') this.goOnline(); });
    n.on('close', why => this.onClose(why));
    this.api.on(window, 'pagehide', () => this.hostSave());
  },

  leaveOnline(keep) {
    const was = this.role;
    if (was === 'host' || was === 'guest') {
      if (this.me && this.sim) this.finishRun(true);
      if (!keep) { try { this.net.close(); } catch (e) {} }
      if (was === 'host' && !keep) { try { sessionStorage.removeItem(SAVEKEY); } catch (e) {} }
    }
    this.role = null; this.G = null; this.me = null; this.pmap = new Map(); this.rmap = new Map();
    this.fxQ.length = 0; this.waitRespawn = false;
    if (this.demo) { this.sim = this.demo; this.renderer = this.demoR; }
    this.hud.show(false);
    this.hud.touchEl.hidden = true;
    this.hud.toggleCraft(false);
    this.state = 'menu';
  },

  readSave() {
    try { const s = JSON.parse(sessionStorage.getItem(SAVEKEY)); return s && s.st && s.st.v === 1 ? s : null; } catch (e) { return null; }
  },

  hostSave() {
    if (this.role !== 'host' || !this.sim || this.sim === this.demo) return;
    const code = this.net.code || this.hcode;
    if (!code) return;
    try { sessionStorage.setItem(SAVEKEY, JSON.stringify({ code, at: Date.now(), st: this.sim.saveState() })); } catch (e) {}
  },

  hostReady(r) {
    const sv = this.readSave();
    this.rinfo = r;
    if (sv && sv.code === this.net.code && Date.now() - sv.at < 900000) {
      this.state = 'wait';
      const day = Math.floor(sv.st.time / DAY) + 1;
      this.panel('<div class="sv-card sv-pan"><p class="sv-k">Online</p><h3>Resume your game?</h3><p class="sv-t">Day ' + day + ' &middot; ' + sv.st.players.filter(p => p.ctl !== 'bot').length + ' survivors saved</p>' +
        '<div class="sv-btns"><button class="sv-big" data-a="res" type="button">Resume game</button><button class="sv-big g" data-a="new" type="button">New game</button></div></div>', {
        res: () => this.hostBegin(r, sv.st),
        new: () => this.hostBegin(r, null)
      });
    } else this.hostBegin(r, null);
  },

  link(nid, pid) { this.pmap.set(nid, pid); this.rmap.set(pid, nid); },

  hostBegin(r, st) {
    try { st = st ? cleanState(st) : null; } catch (e) { st = null; }
    const sim = new Sim(st ? { seed: st.seed, time: st.time, sendEv: true } : { seed: NEWSEED(), sendEv: true });
    this.pmap = new Map(); this.rmap = new Map();
    let me = null;
    const list = st ? sim.loadState(st) : [], used = new Set();
    const find = (ctl, name) => { const s = list.find(q => !used.has(q) && q.ctl === ctl && (ctl === 'local' || q.name === name)); if (s) used.add(s); return s; };
    for (const pl of r.players) {
      const host = pl.id === r.id, ctl = host ? 'local' : 'remote', s = find(ctl, pl.name);
      let p;
      if (s) { p = this.restorePlayers(sim, [s], () => ({ ctl, me: 1 })); p.name = pl.name; }
      else p = sim.addPlayer({ name: pl.name, ctl });
      this.link(pl.id, p.id);
      if (host) me = p;
    }
    const nb = r.bots ? Math.max(0, r.size - r.players.length) : 0;
    let k = 0;
    for (const s of list) if (s.ctl === 'bot' && k < nb) { this.restorePlayers(sim, [s], () => ({ ctl: 'bot' })); k++; }
    for (; k < nb; k++) sim.addPlayer({ name: BOTNAMES[(k * 3 + 2) % BOTNAMES.length], ctl: 'bot' });
    sim.populate();
    sim.ev.length = 0;
    this.snapN = 0; this.fxAcc = []; this.hcode = this.net.code;
    this.begin('host', sim, me);
    for (const pl of r.players) if (pl.id !== r.id) this.sendCfg(pl.id);
    this.hostSave();
  },

  sendCfg(nid) {
    const sim = this.sim, pid = this.pmap.get(nid);
    if (pid == null || this.role !== 'host') return;
    const res = [];
    for (const o of sim.W.res) if (o.left !== o.max) res.push([o.i, o.left]);
    this.net.sendTo(nid, {
      t: 'cfg', seed: sim.seed, time: sim.time, id: pid,
      pls: [...sim.players.values()].map(p => [p.id, p.name, p.color]),
      structs: [...sim.structs.values()].map(s => sim.structPack(s)), res
    });
    const p = sim.players.get(pid);
    if (p) { p.dirty = true; p.cSig = undefined; }
  },

  onData(m, from) {
    if (!m || typeof m !== 'object') return;
    if (this.role === 'host') this.hostMsg(m, from);
    else if (this.role === 'guest') this.guestMsg(m);
  },

  hostMsg(m, from) {
    const sim = this.sim, pid = this.pmap.get(from), p = pid != null ? sim.players.get(pid) : null;
    if (!p) return;
    if (m.t === 'in') {
      const i = p.inp;
      i.mx = fin(m.mx) ? clamp(m.mx, -1, 1) : 0;
      i.my = fin(m.my) ? clamp(m.my, -1, 1) : 0;
      if (fin(m.a)) i.a = m.a;
      i.atk = m.atk ? 1 : 0;
      if (fin(m.s)) { const s = m.s | 0; if (s >= 0 && s < sim.slots(p)) p.sel = s; }
    } else if (m.t === 'cmd') {
      const c = m.c;
      if (!c || typeof c.c !== 'string' || !CMDS.includes(c.c)) return;
      const q = { c: c.c };
      if (typeof c.r === 'string') q.r = c.r.slice(0, 24);
      for (const k of ['s', 'x', 'y', 'a', 'b']) if (fin(c[k])) q[k] = c[k];
      sim.cmd(p, q);
    } else if (m.t === 'respawn') {
      if (!p.alive && p.deadT > 1) { sim.respawn(p); p.inp.mx = p.inp.my = p.inp.atk = 0; }
    } else if (m.t === 'hi') this.sendCfg(from);
  },

  onLeave(p) {
    if (this.role !== 'host' || !p) return;
    const pid = this.pmap.get(p.id);
    if (pid == null) return;
    this.sim.removePlayer(pid);
    this.pmap.delete(p.id); this.rmap.delete(pid);
  },

  onRejoin(p) {
    if (this.role === 'host' && p) this.sendCfg(p.id);
  },

  onClose(why) {
    if (this.role !== 'guest') return;
    this.leaveOnline(true);
    this.ensureDemo();
    this.showEnd(why === 'kicked' ? 'You were removed from the party' : why === 'host-left' ? 'The host left the game' : 'Connection lost');
  },

  showEnd(title) {
    this.state = 'menu';
    this.panel('<div class="sv-card sv-pan"><p class="sv-k">Online</p><h3>' + title + '</h3><div class="sv-btns"><button class="sv-big" data-a="online" type="button">New party</button><button class="sv-big g" data-a="menu" type="button">Menu</button></div></div>', {
      online: () => this.goOnline(),
      menu: () => this.showMenu()
    });
  },

  hostPost() {
    const sim = this.sim, net = this.net;
    if (sim.fx.length) {
      for (const f of sim.fx) this.fxAcc.push(f);
      if (this.fxAcc.length > 300) this.fxAcc.splice(0, this.fxAcc.length - 300);
    }
    if (sim.ev.length) {
      const e = [];
      for (const x of sim.ev) {
        if (x.k === 'dead') {
          const nid = this.rmap.get(x.id), q = sim.players.get(x.id);
          if (nid != null && nid !== net.id) net.sendTo(nid, { t: 'dead', days: x.days, kills: x.kills, cause: x.cause, crafted: q ? q.crafted : 0 });
        } else e.push(x);
      }
      if (e.length && this.pmap.size > 1) net.send({ t: 'ev', e });
    }
    if (++this.snapN % SNAPEVERY === 0) this.sendSnaps();
  },

  sendSnaps() {
    const sim = this.sim, net = this.net, ts = rnd(sim.time * 100) / 100, lbOn = this.snapN % (SNAPEVERY * 7) === 0;
    for (const [nid, pid] of this.pmap) {
      if (nid === this.rinfo.id) continue;
      const p = sim.players.get(pid);
      if (!p) continue;
      const px = p.x, py = p.y;
      const near = (x, y) => Math.abs(x - px) < RX && Math.abs(y - py) < RY;
      const ps = [], an = [], dr = [], pj = [];
      for (const q of sim.players.values()) if (q !== p && q.alive && near(q.x, q.y)) ps.push([q.id, rnd(q.x), rnd(q.y), rnd(q.a * 100), rnd(q.hp), (q.sleeping ? 1 : 0) | (q.hurt > 0 ? 2 : 0) | (q.head ? 4 : 0) | (q.body ? 8 : 0), q.tool ? IDX[q.tool] : -1, rnd(q.swing * 100)]);
      for (const a of sim.animals.values()) if (near(a.x, a.y)) an.push([a.id, AKI[a.k], rnd(a.x), rnd(a.y), rnd(a.a * 100), rnd(a.hp), a.flash > 0 ? 1 : 0]);
      for (const d of sim.drops.values()) if (dr.length < 60 && near(d.x, d.y)) dr.push([d.id, IDX[d.i], rnd(d.x), rnd(d.y), d.n]);
      for (const q of sim.projs.values()) if (near(q.x, q.y)) pj.push([q.id, rnd(q.x), rnd(q.y)]);
      const fx = this.fxAcc.filter(f => Math.abs(f[1] - px) < FXR && Math.abs(f[2] - py) < FXR);
      const msg = {
        t: 's', ts, m: [rnd(p.x), rnd(p.y), rnd(p.hp), rnd(p.food), rnd(p.water), rnd(p.cold), (p.alive ? 1 : 0) | (p.sleeping ? 2 : 0) | (p.hurt > 0 ? 4 : 0), rnd(p.swing * 100), rnd(sim.days(p) * 100), p.kills],
        p: ps, a: an, d: dr, q: pj, f: fx
      };
      if (lbOn) msg.l = sim.lb;
      net.sendTo(nid, msg, true);
      if (p.dirty) { p.dirty = false; net.sendTo(nid, { t: 'inv', inv: packInv(p.inv), bag: p.bag, head: p.head, body: p.body }); }
      if (p.notes.length) net.sendTo(nid, { t: 'note', m: p.notes.splice(0) });
      const cs = p.chest ? sim.structs.get(p.chest) : null, sig = cs && cs.inv ? JSON.stringify(cs.inv) : '';
      if (p.cSig !== sig) { p.cSig = sig; net.sendTo(nid, { t: 'chest', inv: sig ? packInv(cs.inv) : null }); }
    }
    this.fxAcc.length = 0;
  },

  guestWait(r) {
    this.role = 'guest'; this.state = 'wait'; this.G = null; this.rinfo = r;
    this.panel('<div class="sv-card sv-pan"><p class="sv-k">Online</p><h3>Waiting for the host&hellip;</h3><p class="sv-t">Joining the world.</p></div>', {});
    const hi = () => { if (this.role === 'guest' && !this.G && this.net.connected) this.net.send({ t: 'hi' }); };
    hi();
    if (!this.hiT) this.hiT = this.api.interval(hi, 1500);
  },

  guestMsg(m) {
    const G = this.G;
    if (m.t === 'cfg') return this.guestCfg(m);
    if (!G) return;
    if (m.t === 's') this.guestSnap(m);
    else if (m.t === 'ev' && Array.isArray(m.e)) { for (const e of m.e) this.guestEv(e); }
    else if (m.t === 'inv') {
      G.inv = unpackInv(m.inv); G.bag = m.bag ? 1 : 0;
      G.me.head = typeof m.head === 'string' ? m.head : null; G.me.body = typeof m.body === 'string' ? m.body : null;
      G.me.inv = G.inv; G.me.bag = G.bag;
    } else if (m.t === 'chest') { G.chest = m.inv ? unpackInv(m.inv).slice(0, 12) : null; G.me.chest = G.chest ? 1 : 0; }
    else if (m.t === 'note' && Array.isArray(m.m)) { for (const s of m.m) G.me.notes.push(String(s).slice(0, 80)); }
    else if (m.t === 'dead') G.deadInfo = { days: fin(m.days) ? m.days : G.days, kills: m.kills | 0, crafted: m.crafted | 0, cause: m.cause || '' };
  },

  guestCfg(m) {
    if (!fin(m.seed) || !Array.isArray(m.pls)) return;
    let G = this.G;
    if (!G || G.seed !== m.seed) {
      const mirror = new Sim({ seed: m.seed, time: m.time });
      const me = { id: m.id, name: this.myName(), color: '#f2c48d', ctl: 'local', x: 0, y: 0, vx: 0, vy: 0, a: 0, hp: 100, food: 100, water: 100, cold: 100, alive: true, sleeping: false, hurt: 0, swing: 0, head: null, body: null, tool: null, kills: 0, crafted: 0, inp: { mx: 0, my: 0, a: 0, atk: 0 }, notes: [], inv: new Array(SLOTS_MAX).fill(null), bag: 0, sel: 0, chest: 0, cd: 0 };
      G = this.G = { seed: m.seed, mirror, me, names: new Map(), pv: new Map(), av: new Map(), qv: new Map(), drops: [], inv: me.inv, bag: 0, chest: null, lb: [], sn: 0, ts: m.time, tsAt: performance.now(), days: 0, inT: 0, started: false, inp: null, deadInfo: null };
    }
    const mirror = G.mirror;
    G.me.id = m.id; G.id = m.id;
    G.names.clear();
    for (const [id, name, color] of m.pls) G.names.set(id, { name: clean(name), color: /^#[0-9a-f]{3,8}$/i.test(color) ? color : '#ddd' });
    const mine = G.names.get(m.id);
    if (mine) { G.me.name = mine.name; G.me.color = mine.color; }
    for (const s of [...mirror.structs.values()]) mirror.delStruct(s);
    for (const o of mirror.W.res) o.left = o.max;
    for (const [i, l] of m.res || []) { const o = mirror.W.res[i]; if (o) o.left = l; }
    for (const s of m.structs || []) if (Array.isArray(s) && ST[s[1]]) mirror.addStruct(s[1], s[2], s[3], s[4], { id: s[0], hp: s[5], open: s[6], fuel: s[7], inv: null });
  },

  guestEv(e) {
    const G = this.G, mirror = G.mirror;
    if (!e || typeof e !== 'object') return;
    if (e.k === 'sa') { const s = e.s; if (Array.isArray(s) && ST[s[1]] && !mirror.structs.has(s[0])) mirror.addStruct(s[1], s[2], s[3], s[4], { id: s[0], hp: s[5], open: s[6], fuel: s[7], inv: null }); }
    else if (e.k === 'sd') { const s = mirror.structs.get(e.id); if (s) mirror.delStruct(s); }
    else if (e.k === 'su') { const s = mirror.structs.get(e.id); if (s) { s.hp = e.hp; s.open = e.open; s.fuel = e.fuel; } }
    else if (e.k === 'r') { const o = mirror.W.res[e.i]; if (o) o.left = e.l; }
    else if (e.k === 'pl') G.names.set(e.id, { name: clean(e.name), color: e.color });
    else if (e.k === 'plx') { G.names.delete(e.id); G.pv.delete(e.id); }
  },

  track(map, id, t, x, y, a, init, sn) {
    let e = map.get(id);
    if (!e) { e = init(); e.s = []; e.x = x; e.y = y; e.a = a; map.set(id, e); }
    e.s.push({ t, x, y, a });
    if (e.s.length > 5) e.s.shift();
    e.seen = sn;
    return e;
  },

  guestSnap(m) {
    const G = this.G, mirror = G.mirror, me = G.me, now = performance.now(), q = m.m;
    if (!Array.isArray(q) || q.length < 10) return;
    G.sn++;
    G.ts = m.ts; G.tsAt = now;
    const was = me.alive, alive = !!(q[6] & 1);
    me.hp = q[2]; me.food = q[3]; me.water = q[4]; me.cold = q[5];
    me.sleeping = !!(q[6] & 2); me.hurt = q[6] & 4 ? .2 : 0; me.swing = q[7] / 100; G.days = q[8] / 100; me.kills = q[9];
    me.alive = alive;
    if (!G.started) {
      me.x = q[0]; me.y = q[1];
      G.started = true;
      this.begin('guest', mirror, me);
      this.lastHp = me.hp;
    } else if (!was && alive) {
      me.x = q[0]; me.y = q[1]; me.vx = me.vy = 0;
      this.waitRespawn = false; this.sel = 0; this.lastHp = 100; this.tip = 0; this.tipT = 3; G.deadInfo = null;
      this.hud.slots.forEach(s => { s.key = '~'; });
    } else {
      const dx = q[0] - me.x, dy = q[1] - me.y, d = Math.hypot(dx, dy), moving = G.inp && (G.inp.mx || G.inp.my);
      const k = d > 150 || me.sleeping || !alive ? 1 : d > 40 ? .25 : !moving ? .35 : .03;
      me.x += dx * k; me.y += dy * k;
    }
    for (const e of m.p || []) {
      const nm = G.names.get(e[0]);
      const v = this.track(G.pv, e[0], now, e[1], e[2], e[3] / 100, () => ({ id: e[0], alive: true, vx: 0, vy: 0, name: '?', color: '#ddd' }), G.sn);
      if (nm) { v.name = nm.name; v.color = nm.color; }
      v.hp = e[4]; v.sleeping = !!(e[5] & 1); v.hurt = e[5] & 2 ? .2 : 0; v.head = e[5] & 4 ? 'hat' : null; v.body = e[5] & 8 ? 'coat' : null;
      v.tool = e[6] >= 0 ? IDS[e[6]] || null : null; v.swing = e[7] / 100;
    }
    for (const e of m.a || []) {
      const k = AK[e[1]];
      if (!k) continue;
      const v = this.track(G.av, e[0], now, e[2], e[3], e[4] / 100, () => ({ id: e[0], k, mhp: AN[k].hp, anim: 0, flash: 0, w: mirror.W.at(e[2], e[3]) === TW ? 1 : 0, mode: 'idle' }), G.sn);
      v.hp = e[5]; v.flash = e[6] ? .2 : 0;
    }
    for (const e of m.q || []) this.track(G.qv, e[0], now, e[1], e[2], 0, () => ({ id: e[0] }), G.sn);
    for (const mp of [G.pv, G.av, G.qv]) for (const [id, v] of mp) if (v.seen !== G.sn) mp.delete(id);
    G.drops = (m.d || []).map(e => ({ id: e[0], i: IDS[e[1]], x: e[2], y: e[3], n: e[4], t: 0 })).filter(d => d.i);
    for (const f of m.f || []) if (this.fxQ.length < 200) this.fxQ.push(f);
    if (m.l) G.lb = m.l;
  },

  lerpTrack(e, rt, dt, animal) {
    const s = e.s;
    let j = 0;
    while (j < s.length && s[j].t <= rt) j++;
    let x, y, a;
    if (j === 0) { x = s[0].x; y = s[0].y; a = s[0].a; }
    else if (j === s.length) { const l = s[j - 1]; x = l.x; y = l.y; a = l.a; }
    else {
      const p = s[j - 1], n = s[j], f = clamp((rt - p.t) / Math.max(1, n.t - p.t), 0, 1);
      if (Math.hypot(n.x - p.x, n.y - p.y) > 300) { x = n.x; y = n.y; a = n.a; }
      else { x = lerp(p.x, n.x, f); y = lerp(p.y, n.y, f); a = lerpAng(p.a, n.a, f); }
    }
    const dx = x - e.x, dy = y - e.y;
    if (dt > 0) { e.vx = dx / dt; e.vy = dy / dt; }
    if (animal) e.anim += Math.hypot(dx, dy) * .06;
    e.x = x; e.y = y; e.a = a;
  },

  guestFrame(dt, now) {
    const G = this.G, mirror = G.mirror, me = G.me, net = this.net;
    G.inp = this.readInput(me);
    this.acc += dt;
    let n = 0;
    while (this.acc >= STEP && n < 4) {
      this.acc -= STEP; n++;
      if (me.alive && !me.sleeping) mirror.walk(me, STEP, G.inp.mx, G.inp.my);
      else me.vx = me.vy = 0;
    }
    if (n === 4) this.acc = 0;
    if (me.alive) me.a = G.inp.a;
    me.sel = this.sel;
    const si = G.inv[this.sel];
    me.tool = si && ITEMS[si.i].k === 'tool' ? si.i : null;
    me.swing = Math.max(0, me.swing - dt * 4);
    me.hurt = Math.max(0, me.hurt - dt);
    G.inT -= dt;
    if (G.inT <= 0 && net.connected) {
      G.inT = .05;
      const i = G.inp;
      net.send({ t: 'in', mx: rnd(i.mx * 100) / 100, my: rnd(i.my * 100) / 100, a: rnd(i.a * 100) / 100, atk: i.atk, s: this.sel }, true);
    }
    if (this.waitRespawn && !me.alive) {
      this.rwT -= dt;
      if (this.rwT <= 0) { this.rwT = 1.2; if (net.connected) net.send({ t: 'respawn' }); }
    }
    mirror.time = G.ts + (performance.now() - G.tsAt) / 1000;
    const rt = performance.now() - 110;
    for (const e of G.pv.values()) this.lerpTrack(e, rt, dt, false);
    for (const e of G.av.values()) this.lerpTrack(e, rt, dt, true);
    for (const e of G.qv.values()) this.lerpTrack(e, rt, dt, false);
    const v = this.view || (this.view = {});
    v.time = mirror.time;
    v.drops = G.drops; v.structs = [...mirror.structs.values()]; v.animals = [...G.av.values()];
    v.players = [...G.pv.values()]; v.players.push(me); v.projs = [...G.qv.values()];
    v.me = me; v.cam = me;
    this.render(v, dt);
  },

  guestHud(days) {
    const G = this.G, me = G.me;
    const rows = this.lbRows(G.lb, id => { const q = G.names.get(id); return q ? q.name : '?'; }, G.id, days);
    return {
      bag: G.bag, inv: G.inv, sel: this.sel, hp: me.hp, food: me.food, water: me.water, cold: me.cold, time: G.mirror.time, days,
      head: me.head, body: me.body, station: lv => G.mirror.station(me, lv), chest: G.chest, sleeping: me.sleeping, lb: rows
    };
  }
});

const EXTRA = `
.gm-starve .sv-big small{display:block}
.gm-starve .sv-wrap{width:min(100%,1180px,calc((100dvh - var(--goff,250px))*1.78));aspect-ratio:1180/664;margin:0 auto}
@media (pointer:coarse) and (orientation:landscape){.gm-starve .sv-wrap{width:min(100%,calc((100dvh - var(--goff,250px))*1.6));aspect-ratio:8/5}}
@media (max-width:700px) and (orientation:portrait){.gm-starve .sv-wrap{width:100%;aspect-ratio:4/5;max-height:calc(100dvh - var(--goff,250px))}}
`;

Ameplay.register({
  id: ID,
  title: 'Starve.io',
  category: 'Action',
  tint: '#3f8f4a',
  blurb: 'Survive the wild: gather, craft and keep a fire burning through freezing nights. Solo or in a shared world with up to 16 players.',
  help: HELP,
  better: 'high',
  format: v => (Math.round(v * 10) / 10) + ' days',
  width: 1180,
  icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M32 8c6 8 11 14 11 22a11 11 0 0 1-22 0c0-4 2-7 4-9 1 3 3 4 4 4-1-6 0-10 3-17z"/><path d="M14 54l36-12M14 42l36 12"/></svg>',
  _t: { Sim, genWorld, darkOf, phaseOf, ITEMS, RECIPES, ST, AN, RES, StarveGame },
  css: CSS + EXTRA,
  mount(root, api) {
    const g = new StarveGame(root, api);
    if (api.net.invite) g.goOnline(); else g.showMenu();
    return { destroy() { g.destroy(); } };
  }
});

Ameplay.covers[ID] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="svc-g" cx="50%" cy="55%" r="65%"><stop offset="0" stop-color="#5fae52"/><stop offset="1" stop-color="#2f6a3a"/></radialGradient><radialGradient id="svc-f" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd35a" stop-opacity=".9"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient></defs><rect width="400" height="300" fill="url(#svc-g)"/><rect x="250" width="150" height="300" fill="#dff1f7" opacity=".55"/><circle cx="205" cy="165" r="95" fill="url(#svc-f)"/><g stroke="#2a1e12" stroke-width="5" stroke-linecap="round"><path d="M180 178l50-26" stroke="#8a5a2c"/><path d="M180 152l50 26" stroke="#8a5a2c"/></g><path d="M205 128c12 14 20 22 20 34a20 20 0 0 1-40 0c0-8 4-13 8-17 2 5 5 7 7 7-2-10 0-16 5-24z" fill="#ff8a1c" stroke="#7a2a08" stroke-width="4"/><path d="M205 150c6 6 9 10 9 15a9 9 0 0 1-18 0c0-4 3-7 5-9z" fill="#ffd35a"/><g stroke="#16401e" stroke-width="5"><circle cx="70" cy="70" r="38" fill="#3f9a4a"/><circle cx="60" cy="240" r="46" fill="#3f9a4a"/><circle cx="330" cy="215" r="34" fill="#9fd3e0" stroke="#4a8a9c"/></g><g stroke="#2a2a30" stroke-width="5"><circle cx="330" cy="70" r="26" fill="#9aa2ad"/><circle cx="130" cy="262" r="20" fill="#f2c230" stroke="#7a5a08"/></g><g stroke="#3a2a1a" stroke-width="4"><circle cx="278" cy="140" r="22" fill="#f2c48d"/><circle cx="296" cy="128" r="7" fill="#f2c48d"/><circle cx="296" cy="152" r="7" fill="#f2c48d"/></g></svg>`;

}
})();
