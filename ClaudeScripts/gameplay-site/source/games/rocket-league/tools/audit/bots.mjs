import { loadSim } from './sim.mjs';
const O = loadSim();
const bodies = process.argv[2] ? process.argv[2].split(',') : O.BODY_IDS;
let tot = { goals: 0, nan: 0, still: 0, t: 0, touches: 0, demos: 0 };
for (const body of bodies) for (const [size, diffs] of [[1, ['pro', 'pro']], [2, ['allstar', 'veteran']]]) {
  const W = O.makeWorld({ size, human: false, seed: 11 + size, diffs, bodies: [body, body] }); O.startMatch(W);
  for (const c of W.cars) if (size === 1) { }
  let t = 0, goals = 0, nan = false, maxStill = 0, touches = 0, demos = 0, sumSp = 0, n = 0, maxZ = 0; const still = W.cars.map(() => 0);
  while (W.state !== 'end' && t < 420) {
    O.worldStep(W, 1 / 120); t += 1 / 120;
    for (const e of W.events) { if (e.type === 'goal') goals++; if (e.type === 'touch') touches++; if (e.type === 'demo') demos++; }
    W.events.length = 0;
    W.cars.forEach((c, i) => { if (![c.p.x, c.p.y, c.p.z, c.v.x, c.w.x, c.f.x].every(Number.isFinite)) nan = true; still[i] = W.state === 'play' && Math.hypot(c.v.x, c.v.y) < 30 && c.demoT <= 0 ? still[i] + 1 / 120 : 0; maxStill = Math.max(maxStill, still[i]); if (W.state === 'play') { sumSp += Math.hypot(c.v.x, c.v.y, c.v.z); n++; maxZ = Math.max(maxZ, c.p.z); } });
    if (!Number.isFinite(W.ball.p.x)) nan = true;
  }
  console.log(`${body.padEnd(9)} ${size}v${size} bodies=[${[...new Set(W.cars.map(c => c.body))]}] score=${W.score} goals=${goals} touches=${touches} demos=${demos} avgSpeed=${(sumSp / n).toFixed(0)} maxZ=${maxZ.toFixed(0)} nan=${nan} maxStill=${maxStill.toFixed(1)}s t=${t.toFixed(0)}`);
}
