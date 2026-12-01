const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mk = variant => { const P = { s: 1 / 60, b: 0, o: 0 }; return dt => { if (!(dt > 0)) return dt; const lim = variant ? Math.max(P.s * 0.35, Math.min(0.0032, P.s * 0.7)) : P.s * 0.35; if (Math.abs(dt - P.s) > lim) { if (++P.o > 6) { P.s = dt; P.o = 0; P.b = 0; } if (!variant) P.b = 0; return dt; } P.o = 0; P.s += (dt - P.s) * 0.1; const o = P.s + clamp(P.b * 0.2, -0.002, 0.002); P.b = clamp(P.b + dt - o, -0.03, 0.03); return o; }; };
function sim(hz, jitterMs, dropEvery, variant, secs = 30, switchTo = 0) {
  const pace = mk(variant), STEP = 1 / 120; let acc = 0, steps = 0, last = 0, seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  let n = 0, err2 = 0, worst = 0, prevShown = 0, ts = 0, f = 0, tot = 0;
  while (ts < secs) {
    f++; const h = switchTo && ts > secs / 2 ? switchTo : hz; let nominal = 1 / h; if (dropEvery && f % dropEvery === 0) nominal *= 2;
    const t2 = ts + nominal, stamp = t2 + (rnd() - 0.5) * 2 * jitterMs / 1000; ts = t2;
    const raw = Math.min(0.05, Math.max(0, stamp - last)); last = stamp;
    const dt = pace(raw); acc += dt; tot += dt; let k = 0;
    while (acc >= STEP && k < 8) { acc -= STEP; steps++; k++; }
    const shown = steps * STEP - STEP + acc;
    if (ts > 3) { const d = (shown - prevShown) - nominal; err2 += d * d; n++; worst = Math.max(worst, Math.abs(d)); }
    prevShown = shown;
  }
  return `${(Math.sqrt(err2 / n) * 1000).toFixed(3)} / ${(worst * 1000).toFixed(2)} / drift ${((tot - last) * 1000).toFixed(1)}`;
}
console.log('rms / worst error of shown-time advance per frame (ms) / drift after 30 s (ms)');
for (const hz of [30, 60, 75, 120, 144, 165, 240, 360]) for (const j of [0.2, 1.5]) console.log(`${String(hz).padStart(3)} Hz jitter ${j}: before ${sim(hz, j, 0, 0)}   |   after ${sim(hz, j, 0, 1)}`);
for (const hz of [60, 144, 240]) console.log(`${hz} Hz, dropped frame every 37, jitter 0.5: before ${sim(hz, 0.5, 37, 0)}   |   after ${sim(hz, 0.5, 37, 1)}`);
console.log(`60 -> 144 Hz switch mid-run (jitter 0.5): before ${sim(60, 0.5, 0, 0, 30, 144)}   |   after ${sim(60, 0.5, 0, 1, 30, 144)}`);
console.log(`144 -> 60 Hz switch mid-run (jitter 0.5): before ${sim(144, 0.5, 0, 0, 30, 60)}   |   after ${sim(144, 0.5, 0, 1, 30, 60)}`);
