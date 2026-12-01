  const PDT = 1 / 30, PN = 120;
  const DIFF = {
    rookie: { kd: 260, kk: 0.24, ko: 0, ky: 0, think: 0.3, react: 0.3, aim: 0.3, err: 300, thr: 0.92, boost: 0.25, flip: 0, kick: 0, jump: 1, aerial: 0, wall: 0, demo: 0, dribble: 0, rot: 0.25, chal: 0.1, hold: 0.06 },
    semipro: { gs: 1000, kd: 260, kk: 0.24, ko: 0, ky: 0, think: 0.25, react: 0.35, aim: 0.6, err: 260, thr: 1, boost: 1, flip: 1, kick: 1, jump: 1, aerial: 0, wall: 0, demo: 0, dribble: 0, rot: 0.5, chal: 0.35, hold: 0.1 },
    pro: { gs: 1200, kd: 260, kk: 0.24, ko: 0, ky: 0, think: 0.12, react: 0.12, aim: 0.8, err: 90, thr: 1, boost: 1, flip: 1, kick: 1, jump: 1, aerial: 760, wall: 1, demo: 0, dribble: 0.3, rot: 0.85, chal: 0.35, hold: 0.12 },
    veteran: { gs: 1200, half: 1, kd: 260, kk: 0.24, ko: 0, ky: 0, think: 0.09, react: 0.07, aim: 0.8, err: 60, thr: 1, boost: 1, flip: 1, kick: 1, jump: 1, aerial: 1000, wall: 1, demo: 0.1, dribble: 0.4, rot: 0.9, chal: 0.3, hold: 0.14 },
    allstar: { gs: 1200, half: 1, kd: 260, kk: 0.24, ko: 0, ky: 0, think: 0.05, react: 0.02, aim: 0.8, err: 0, thr: 1, boost: 1, flip: 1, kick: 1, jump: 1, aerial: 1300, wall: 1, demo: 0.3, dribble: 0.6, rot: 0.95, chal: 0.25, hold: 0.16, save: 1 },
    hardest: { hx: 1, gs: 1200, half: 1, kd: 260, kk: 0.24, ko: 0, ky: 0, think: 0.05, react: 0.12, aim: 0.8, err: 0, thr: 1, boost: 1, flip: 1, kick: 1, jump: 1, aerial: 1300, wall: 1, demo: 0.3, dribble: 0.6, rot: 0.95, chal: 0.25, hold: 0.16, save: 1 }
  };
  const DIFF_IDS = ['rookie', 'semipro', 'pro', 'veteran', 'allstar', 'hardest'], DIFF_NAMES = { rookie: 'Rookie', semipro: 'Semi-Pro', pro: 'Pro', veteran: 'Veteran', allstar: 'All-Star', hardest: 'Hardest' };
  const BOTNAMES = ['Armstrong', 'Bandit', 'Beast', 'Boomer', 'Buzz', 'Casper', 'Caveman', 'C-Block', 'Centice', 'Chipper', 'Cougar', 'Dude', 'Foamer', 'Fury', 'Gerwin', 'Goose', 'Heater', 'Hollywood', 'Hound', 'Iceman', 'Imp', 'Jester', 'Junker', 'Khan', 'Marley', 'Maverick', 'Merlin', 'Middy', 'Mountain', 'Myrtle', 'Outlaw', 'Poncho', 'Rainmaker', 'Raja', 'Rex', 'Roundhouse', 'Sabretooth', 'Saltie', 'Samara', 'Scout', 'Shepard', 'Slider', 'Squall', 'Sticks', 'Stinger', 'Storm', 'Sultan', 'Sundown', 'Swabbie', 'Tex', 'Tusk', 'Viper', 'Wolfman', 'Yuri'];
  function rngOf(seed) {
    if (seed == null) return Math.random;
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function makeWorld(o = {}) {
    const W = {
      size: clamp(o.size || 1, 1, 3), diff: DIFF[o.diff] ? o.diff : 'pro', len: o.len || 300, cars: [], ball: makeBall(), pads: [], events: [], score: [0, 0],
      clock: o.len || 300, state: 'menu', stateT: 0, time: 0, tick: 0, ot: false, otT: 0, clockOn: false, timeUp: false, kickoff: false, kicker: [null, null],
      touchHist: [], lastTouch: null, pred: new Float32Array(PN * 6), predAt: 0, predT: 0, threat: [Infinity, Infinity], cd: 3, rng: rngOf(o.seed),
      roles: [[], []], roleT: [-1, -1], first: [null, null], pend: null, flip: false, mode: o.mode === 'training' ? 'training' : 'match', train: null
    };
    const ts = W.size, human = o.human !== false, bodies = o.bodies || [], pool = BOTNAMES.slice();
    if (W.mode === 'training') {
      W.cars.push(makeCar(0, o.names ? String(o.names[0] || 'You') : 'You', false, bodies[0]));
      W.size = 1; W.diff = 'pro';
      W.train = { unlimited: !!o.unlimited, shots: !!o.shots, spawn: TRAIN_SPAWNS.includes(o.spawn) ? o.spawn : 'center', goals: 0, saves: 0, shotsTaken: 0, conceded: 0, resetT: -1, shotT: -1, shot: false, idleT: 0, was: !!o.shots };
    }
    else if (Array.isArray(o.roster)) for (const r of o.roster) {
      const c = makeCar(r.team ? 1 : 0, String(r.name || 'Player'), !!r.bot, r.body);
      c.slot = clamp(r.slot | 0, 0, 2);
      W.cars.push(c);
    }
    else for (let t = 0; t < 2; t++) for (let i = 0; i < ts; i++) {
      const isMe = human && t === 0 && i === 0, isP2 = !!o.p2 && t === 1 && i === 0, bot = !(isMe || isP2);
      let name, body;
      if (bot) { name = pool.splice(Math.floor(W.rng() * pool.length), 1)[0]; body = BODY_IDS[Math.floor(W.rng() * BODY_IDS.length)]; if (!human && i === 0 && BODIES[bodies[t]]) body = bodies[t]; }
      else { name = isMe ? (o.names ? o.names[0] : 'You') : (o.names ? o.names[1] : 'P2'); body = isMe ? bodies[0] : bodies[1]; }
      const c = makeCar(t, name, bot, body);
      c.slot = i;
      if (c.ai && o.diffs && o.diffs[t]) { const q = o.diffs[t]; c.ai.D = typeof q === 'object' ? Object.assign({}, DIFF[q.base] || DIFF[W.diff], q) : DIFF[q] || null; }
      W.cars.push(c);
    }
    for (const [x, y] of CFG.big) W.pads.push({ x, y, z: CFG.padZ[0], big: true, amt: CFG.padBig[0], cd: CFG.padBig[1], r: CFG.padBig[2], t: 0 });
    for (const [x, y] of CFG.small) W.pads.push({ x, y, z: CFG.padZ[1], big: false, amt: CFG.padSmall[0], cd: CFG.padSmall[1], r: CFG.padSmall[2], t: 0 });
    kickoffPlace(W);
    if (W.train) trainReset(W, 'all');
    return W;
  }
  function kickoffPlace(W) {
    const idx = [0, 1, 2, 3, 4];
    for (let i = 4; i > 0; i--) { const j = Math.floor(W.rng() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const c of W.cars) {
      const sp = CFG.spawns[idx[c.slot]], s = c.team ? -1 : 1;
      placeCar(c, sp[0] * s, sp[1] * s, sp[2] * Math.PI + (c.team ? Math.PI : 0));
    }
    const B = W.ball;
    vset(B.p, 0, 0, CFG.ballRest); vset(B.v, 0, 0, 0); vset(B.w, 0, 0, 0); B.hidden = false; B.scored = false;
    for (const pd of W.pads) pd.t = 0;
    for (let t = 0; t < 2; t++) {
      const s = t ? -1 : 1;
      let best = null, bd = 1e9;
      for (const c of W.cars) if (c.team === t) {
        const d = Math.hypot(c.p.x, c.p.y) + c.p.x * s * 0.001;
        if (d < bd - 1) { bd = d; best = c; }
      }
      W.kicker[t] = best;
    }
  }
  function startMatch(W) {
    if (W.mode === 'training') { trainStart(W); return; }
    W.score = [0, 0]; W.clock = W.len; W.ot = false; W.otT = 0; W.timeUp = false;
    for (const c of W.cars) c.st = newSt();
    kickoff(W);
  }
  function kickoff(W) {
    kickoffPlace(W);
    W.state = 'countdown'; W.stateT = 0; W.kickoff = true; W.clockOn = false; W.cd = CFG.rules.countdown; W.touchHist = []; W.lastTouch = null; W.pend = null;
    W.threat[0] = W.threat[1] = Infinity; W.first[0] = W.first[1] = null;
    W.kv = [0, 1].map(() => { const r = Math.random(); return r < 0.62 ? 0 : r < 0.88 ? 1 : 2; });
    W.kd = [0, 1].map(() => 0.12 + Math.random() * 0.55);
    W.events.push({ type: 'countdown', n: CFG.rules.countdown });
  }
  function worldStep(W, dt) {
    W.time += dt; W.stateT += dt; W.tick++;
    if (W.state === 'menu') return;
    const cd = W.state === 'countdown';
    if (cd) {
      const n = CFG.rules.countdown - Math.floor(W.stateT);
      if (n !== W.cd && n > 0) { W.cd = n; W.events.push({ type: 'countdown', n }); }
      if (W.stateT >= CFG.rules.countdown) { W.state = 'play'; W.stateT = 0; W.events.push({ type: 'go' }); if (!W.pr) predict(W); }
    } else {
      if (!W.pr) {
        W.predT -= dt;
        if (W.predT <= 0) predict(W);
        for (let i = 0, n = W.cars.length; i < n; i++) { const c = W.cars[W.tick % 2 ? n - 1 - i : i]; if (c.bot) aiStep(W, c, dt); }
      }
    }
    for (const c of W.cars) {
      if (c.demoT > 0) { c.demoT -= dt; if (c.demoT <= 0) { if (W.pr) c.demoT = 1e-3; else respawn(W, c); } continue; }
      carPre(W, c, dt);
    }
    const B = W.ball, live = !B.hidden && !cd;
    if (live) { const imp = ballPre(B, dt); if (imp > 180) W.events.push({ type: 'bounce', v: imp }); }
    for (const c of W.cars) if (c.demoT <= 0) carWorld(W, c, dt);
    W.flip = !W.flip;
    if (!B.hidden) for (let i = 0, n = W.cars.length; i < n; i++) { const c = W.cars[W.flip ? n - 1 - i : i]; if (c.demoT <= 0) carBall(W, c); }
    carCar(W);
    for (const c of W.cars) if (c.demoT <= 0) carMove(c, dt);
    if (live) ballMove(B, dt);
    if (!B.hidden) for (const c of W.cars) if (c.demoT <= 0) carBallHit(W, c);
    for (const c of W.cars) if (c.demoT <= 0) carPost(W, c, dt);
    if (!cd) for (const pd of W.pads) {
      if (pd.t > 0) { pd.t -= dt; continue; }
      for (const c of W.cars) {
        if (c.demoT > 0 || c.boost >= 100) continue;
        const dx = c.p.x - pd.x, dy = c.p.y - pd.y;
        if (dx * dx + dy * dy < pd.r * pd.r && Math.abs(c.p.z - pd.z) < CFG.padH) {
          c.boost = Math.min(100, c.boost + pd.amt); pd.t = pd.cd;
          W.events.push({ type: 'pad', car: c, pad: pd });
          break;
        }
      }
    }
    if (W.pr) return;
    if (W.state === 'play') playRules(W, dt);
    else if (W.state === 'goal' && W.stateT > CFG.rules.goalT + 1e-6) {
      const out = W.timeUp || W.clock <= 0;
      if (W.ot || (out && W.score[0] !== W.score[1])) endMatch(W);
      else { if (out) { W.ot = true; W.otT = 0; W.timeUp = false; W.events.push({ type: 'overtime' }); } kickoff(W); }
    }
  }
  function playRules(W, dt) {
    if (W.mode === 'training') { trainRules(W, dt); return; }
    const B = W.ball;
    if (W.clockOn) {
      if (W.ot) W.otT += dt;
      else if (W.clock > 0) { W.clock -= dt; if (W.clock <= 0) { W.clock = 0; W.timeUp = true; W.events.push({ type: 'timeup' }); } }
    }
    if (Math.abs(B.p.y) > CFG.goalLine + BR) { scoreGoal(W, B.p.y > 0 ? 0 : 1); return; }
    const pd = W.pend;
    if (pd) {
      const c = pd.c, sg = c.team ? -1 : 1, y = B.p.y * sg;
      if (W.time - pd.t > 3.5) W.pend = null;
      else if (pd.k === 'clear' && y > -CFG.Y / 3 + 200) { award(W, c, 'clear'); W.pend = null; }
      else if (pd.k === 'center' && Math.abs(B.p.x) < 900 && y > CFG.Y * 0.55) { award(W, c, 'center'); W.pend = null; }
    }
    if (W.timeUp && B.floor) {
      if (W.score[0] !== W.score[1]) endMatch(W);
      else { W.ot = true; W.otT = 0; W.timeUp = false; W.events.push({ type: 'overtime' }); kickoff(W); }
    }
  }
  function award(W, c, k) {
    c.st.score += CFG.pts[k];
    W.events.push({ type: k, car: c });
  }
  function scoreGoal(W, team) {
    const B = W.ball;
    W.score[team]++;
    let scorer = null, si = -1;
    for (let i = W.touchHist.length - 1; i >= 0; i--) if (W.touchHist[i].c.team === team) { scorer = W.touchHist[i].c; si = i; break; }
    if (scorer && si < W.touchHist.length - 1 && W.time - W.touchHist[si].t > 8) scorer = null;
    let assist = null, scorerShot = false;
    if (scorer) {
      scorerShot = W.touchHist[si].shot;
      for (let i = si - 1; i >= 0; i--) {
        const h = W.touchHist[i];
        if (W.touchHist[si].t - h.t > 5) break;
        if (h.c === scorer) continue;
        if (h.c.team === team) assist = h.c;
        break;
      }
    }
    if (scorer) {
      scorer.st.goals++; scorer.st.score += CFG.pts.goal;
      if (!scorerShot) { scorer.st.shots++; scorer.st.score += CFG.pts.shot; }
    }
    if (assist) { assist.st.assists++; assist.st.score += CFG.pts.assist; }
    W.events.push({ type: 'goal', team, scorer, assist, speed: vlen(B.v), p: v3(B.p.x, B.p.y, B.p.z) });
    W.state = 'goal'; W.stateT = 0; B.scored = true; W.pend = null;
  }
  function endMatch(W) {
    W.state = 'end'; W.stateT = 0; W.ball.hidden = true;
    W.events.push({ type: 'end', winner: W.score[0] > W.score[1] ? 0 : 1 });
  }

  const TRAIN_SPAWNS = ['center', 'random', 'roll', 'air', 'wall'];
  function trainStart(W) {
    W.score = [0, 0]; W.clock = W.len; W.ot = false; W.otT = 0; W.timeUp = false; W.clockOn = false; W.kickoff = false;
    W.state = 'play'; W.stateT = 0; W.touchHist = []; W.lastTouch = null; W.pend = null;
    for (const c of W.cars) c.st = newSt();
    for (const pd of W.pads) pd.t = 0;
    trainReset(W, 'all');
  }
  function trainBall(W, x, y, z, vx, vy, vz) {
    const B = W.ball;
    vset(B.p, x, y, z); vset(B.v, vx, vy, vz); vset(B.w, 0, 0, 0); B.hidden = false;
    W.train.resetT = -1; W.train.shot = false; W.train.idleT = 0; W.lastTouch = null;
    W.events.push({ type: 'tball' });
    if (!W.pr) predict(W);
  }
  function trainShot(W) {
    const T = W.train, c = W.cars[0], r = W.rng;
    if (!T || !c) return;
    const sx = (r() - 0.5) * 5000, sy = 400 + r() * 2400, sz = 100 + r() * 500;
    const gx = (r() - 0.5) * 1300, gy = -CFG.Y - 60, gz = 110 + r() * 420, t = 1.7 + r() * 1.1;
    let vx = (gx - sx) / t, vy = (gy - sy) / t, vz = (gz - sz) / t + CFG.g * t / 2;
    const sp = Math.hypot(vx, vy, vz);
    if (sp > 3600) { vx *= 3600 / sp; vy *= 3600 / sp; vz *= 3600 / sp; }
    trainBall(W, sx, sy, sz, vx, vy, vz);
    T.shot = true; T.shotT = W.time; T.shotsTaken++;
    W.events.push({ type: 'tshot', n: T.shotsTaken });
  }
  function trainReset(W, what) {
    const T = W.train, c = W.cars[0];
    if (!T) return;
    if ((what === 'car' || what === 'all') && c) { placeCar(c, 0, -4608, Math.PI / 2); c.boost = 100; c.prevJump = false; W.events.push({ type: 'treset', car: c }); }
    if (what !== 'ball' && what !== 'all') return;
    if (T.shots) { trainShot(W); return; }
    const r = W.rng, k = T.spawn, p = c ? c.p : v3(0, -4608, 17), f = c ? c.f : v3(0, 1, 0), hl = Math.hypot(f.x, f.y) || 1, fx = f.x / hl, fy = f.y / hl;
    const cl = (x, m) => clamp(x, -m, m);
    if (k === 'random') trainBall(W, (r() - 0.5) * 6000, (r() - 0.5) * 7000, CFG.ballRest, 0, 0, 0);
    else if (k === 'roll') { const d = 2200 + r() * 800, x = cl(p.x + fx * d, 3400), y = cl(p.y + fy * d, 4300), s = 700 + r() * 700, a = (r() - 0.5) * 0.5, dx = p.x - x, dy = p.y - y, dl = Math.hypot(dx, dy) || 1, ca = Math.cos(a), sa = Math.sin(a); trainBall(W, x, y, CFG.ballRest, (dx * ca - dy * sa) / dl * s, (dx * sa + dy * ca) / dl * s, 0); }
    else if (k === 'air') { const d = 1300 + r() * 900; trainBall(W, cl(p.x + fx * d, 3300), cl(p.y + fy * d, 4200), 650 + r() * 700, (r() - 0.5) * 200, (r() - 0.5) * 200, 250 + r() * 250); }
    else if (k === 'wall') { const sd = r() < 0.5 ? -1 : 1, y = (r() - 0.5) * 5000; trainBall(W, sd * 2600, y, CFG.ballRest, sd * (1500 + r() * 600), (r() - 0.5) * 500, 0); }
    else trainBall(W, 0, 0, CFG.ballRest, 0, 0, 0);
  }
  function trainTouch(W, c, rs) {
    const T = W.train;
    if (W.state !== 'play') return;
    W.lastTouch = c; c.touchT = W.time;
    W.events.push({ type: 'touch', car: c, v: rs });
    if (T.shot && W.threat[0] < 3) { const t0 = W.threat[0]; predict(W); if (W.threat[0] === Infinity) { T.shot = false; T.saves++; c.st.saves++; W.events.push({ type: 'tsave', car: c, epic: t0 < 0.45 }); } }
  }
  function trainRules(W, dt) {
    const T = W.train, B = W.ball, c = W.cars[0];
    if (T.unlimited) for (const m of W.cars) if (!m.bot) m.boost = 100;
    if (T.resetT >= 0) { if (W.time >= T.resetT) trainReset(W, 'ball'); return; }
    if (B.hidden) return;
    if (Math.abs(B.p.y) > CFG.goalLine + BR) {
      const team = B.p.y > 0 ? 0 : 1;
      if (team === 0) { T.goals++; if (c) c.st.goals++; } else T.conceded++;
      W.events.push({ type: 'tgoal', team, p: v3(B.p.x, B.p.y, B.p.z), speed: vlen(B.v), car: W.lastTouch, shot: T.shot });
      B.hidden = true; vset(B.v, 0, 0, 0); T.shot = false; T.resetT = W.time + 1.6;
      return;
    }
    if (T.shots && !T.was) { T.was = true; trainShot(W); return; }
    T.was = T.shots;
    if (T.shots) {
      const sp = vlen(B.v);
      T.idleT = sp < 250 && B.floor ? T.idleT + dt : 0;
      if (W.time - T.shotT > 9 || T.idleT > 1.2 || (!T.shot && W.time - T.shotT > 3 && W.threat[0] === Infinity && (B.v.y > 600 || B.p.y > 1500))) trainShot(W);
    }
  }
  function diffOf(W, c) {
    const D = c && c.ai && c.ai.D;
    if (D) for (const k of DIFF_IDS) if (DIFF[k] === D) return k;
    return W ? W.diff : 'pro';
  }
