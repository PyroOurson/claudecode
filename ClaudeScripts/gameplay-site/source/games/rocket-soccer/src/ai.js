  function onTouch(W, c, rs) {
    if (W.mode === 'training' && !W.pr) { trainTouch(W, c, rs); return; }
    if (W.pr) { if (W.state === 'play') W.events.push({ type: 'touch', car: c, v: rs }); return; }
    if (W.state !== 'play') return;
    const B = W.ball, sg = c.team ? -1 : 1, first = W.kickoff;
    W.clockOn = true; W.kickoff = false;
    const h = { c, t: W.time, shot: false };
    W.lastTouch = c; W.touchHist.push(h);
    if (W.touchHist.length > 12) W.touchHist.shift();
    W.events.push({ type: 'touch', car: c, v: rs });
    if (first) c.st.score += CFG.pts.first;
    c.touchT = W.time;
    if (W.pend && W.pend.c.team !== c.team) W.pend = null;
    const own = W.threat[c.team], opp = W.threat[1 - c.team];
    predict(W);
    if (own < 2.5 && W.threat[c.team] === Infinity) {
      c.st.saves++;
      if (own < 0.45) { c.st.score += CFG.pts.epicSave; W.events.push({ type: 'epicsave', car: c }); }
      else { c.st.score += CFG.pts.save; W.events.push({ type: 'save', car: c }); }
    }
    if (W.threat[1 - c.team] < 4 && (opp >= 4 || W.time - c.shotT > 3)) { h.shot = true; c.shotT = W.time; c.st.shots++; c.st.score += CFG.pts.shot; W.events.push({ type: 'shot', car: c }); }
    if (c.nwW === 0 && !c.onGround && B.p.z > 500 && c.p.z > 380 && W.time - c.airHitT > 2) { c.airHitT = W.time; award(W, c, 'aerial'); }
    const y = B.p.y * sg;
    if (y < -CFG.Y / 3 && B.v.y * sg > 300) W.pend = { k: 'clear', c, t: W.time };
    else if (y > CFG.Y / 3 && Math.abs(B.p.x) > 1300 && B.v.x * B.p.x < 0 && !h.shot) W.pend = { k: 'center', c, t: W.time };
  }
  const PB = makeBall();
  function predict(W) {
    const B = W.ball, pr = W.pred;
    vcopy(PB.p, B.p); vcopy(PB.v, B.v); vcopy(PB.w, B.w);
    W.predAt = W.time; W.predT = 0.05; W.threat[0] = W.threat[1] = Infinity;
    let done = B.hidden;
    for (let i = 0; i < PN; i++) {
      if (i > 0 && !done) { ballStep(PB, PDT / 2); ballStep(PB, PDT / 2); }
      const o = i * 6;
      pr[o] = PB.p.x; pr[o + 1] = PB.p.y; pr[o + 2] = PB.p.z; pr[o + 3] = PB.v.x; pr[o + 4] = PB.v.y; pr[o + 5] = PB.v.z;
      if (!done && Math.abs(PB.p.y) > CFG.goalLine + BR) { W.threat[PB.p.y > 0 ? 1 : 0] = i * PDT; done = true; }
    }
  }

  function angleTo(c, x, y, z = c.p.z) {
    const dx = x - c.p.x, dy = y - c.p.y, dz = z - c.p.z;
    return Math.atan2(dx * c.l.x + dy * c.l.y + dz * c.l.z, dx * c.f.x + dy * c.f.y + dz * c.f.z);
  }
  const RT = new Float32Array(PN + 2);
  function reach(c, D) {
    let s = Math.max(0, vdot(c.v, c.f)), b = D.boost >= 0.5 ? c.boost : 0, d = 0;
    const h = PDT / 3, ta = CFG.thrWheel * 4 * D.thr;
    RT[0] = 0;
    for (let i = 1; i <= PN + 1; i++) {
      for (let k = 0; k < 3; k++) {
        let a = ta * curve(CFG.drive, s);
        if (b > 0 && s < CFG.carMax - 5) { a += CFG.boostGround; b -= CFG.boostUse * h; }
        s = Math.min(CFG.carMax, s + a * h); d += s * h;
      }
      RT[i] = d;
    }
  }
  function rAt(t) {
    if (t <= 0) return 0;
    const x = t / PDT, i = x | 0;
    return i >= PN ? RT[PN] : RT[i] + (RT[i + 1] - RT[i]) * (x - i);
  }
  const SD = { x: 0, y: 1 };
  function cone(nx, ny, cx, cy, half, out) {
    const cl = Math.hypot(cx, cy) || 1;
    cx /= cl; cy /= cl;
    const dev = Math.atan2(cx * ny - cy * nx, cx * nx + cy * ny), d = clamp(dev, -half, half), cs = Math.cos(d), sn = Math.sin(d);
    out.x = cx * cs - cy * sn; out.y = cx * sn + cy * cs;
    return Math.abs(dev) - half;
  }
  function shotDir(c, D, bx, by, sg, clear) {
    let nx = bx - c.p.x, ny = by - c.p.y;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl; ny /= nl;
    const cv = c.ai && !c.ai.press ? 2.2 : clamp(nl / 1600, 0.25, 1.1);
    if (clear) {
      const gx = bx, gy = by + sg * (CFG.Y + 900), gl = Math.hypot(gx, gy) || 1;
      if (cone(nx, ny, gx / gl, gy / gl, 1.05, SD) <= cv) return SD;
      cone(nx, ny, Math.sign(bx || nx || 1), sg * 0.6, 0.8, SD);
      return SD;
    }
    const m = 160 + (1 - D.aim) * 420, gy = sg * (CFG.Y + 150) - by, lx = -(GW - m) - bx, rx = GW - m - bx;
    const ll = Math.hypot(lx, gy), rl = Math.hypot(rx, gy), cx = lx / ll + rx / rl, cy = gy / ll + gy / rl;
    const half = Math.acos(clamp((lx * rx + gy * gy) / (ll * rl), -1, 1)) / 2;
    if (by * sg > 3600 && Math.abs(bx) > 1900) { if (cone(nx, ny, -bx, sg * 3200 - by, 0.6, SD) <= cv) return SD; }
    if (cone(nx, ny, cx, cy, half, SD) <= cv) return SD;
    const ex = SD.x, ey = SD.y;
    if (cone(nx, ny, 0, sg, 1.2, SD) <= 0.05) return SD;
    SD.x = ex; SD.y = ey;
    return SD;
  }
  function jumpTime(h, dj) {
    if (h <= 0) return 0.03;
    if (h <= 74) return (-291 + Math.sqrt(291 * 291 + 1616 * h)) / 808;
    const v = dj ? 744 : 452, q = v * v - 1300 * (h - 74);
    if (q < 0) return -1;
    return 0.2 + (v - Math.sqrt(q)) / 650;
  }
  function aerialOK(c, D, x, y, z, t) {
    if (!c.onGround || c.nwW < 3 || c.u.z < 0.85 || t < 0.3 || t > 3.3) return false;
    const dj = z > 420, T = t - 0.2, vz = c.v.z + (dj ? 740 : 450);
    const px = c.p.x + c.v.x * 0.2, py = c.p.y + c.v.y * 0.2, pz = c.p.z + 75;
    const dx = x - px - c.v.x * T, dy = y - py - c.v.y * T, dz = z - pz - vz * T + 325 * T * T;
    const L = Math.hypot(dx, dy, dz), need = 2 * L / (T * T);
    if (need > (D.an || 880)) return false;
    const hl = Math.hypot(dx, dy);
    if (hl > 150 && (dx * c.f.x + dy * c.f.y) / hl < 0.75) return false;
    return c.boost >= T * CFG.boostUse * clamp(need / CFG.boostAir + 0.15, 0.3, 1) + 6;
  }
  const HIT = { ok: false, t: 0, x: 0, y: 0, z: 0, dx: 0, dy: 1, tx: 0, ty: 0, kind: '', i: 0 }, HIT2 = Object.assign({}, HIT);
  function findHit(W, c, D, clear, out) {
    const pr = W.pred, base = Math.max(0, Math.round((W.time - W.predAt) / PDT)), sg = c.team ? -1 : 1, bk = BR + c.cfg.front - 12;
    reach(c, D);
    let hfx = c.f.x, hfy = c.f.y;
    const hl = Math.hypot(hfx, hfy);
    if (hl < 0.3) { hfx = c.u.x; hfy = c.u.y; }
    const hn = Math.hypot(hfx, hfy) || 1;
    hfx /= hn; hfy /= hn;
    out.ok = false;
    for (let i = base; i < PN; i++) {
      const o = i * 6, x = pr[o], y = pr[o + 1], z = pr[o + 2], t = (i - base) * PDT;
      let kind = z < 165 ? 'g' : z < 310 && D.jump ? 'j' : z < D.aerial ? 'a' : '';
      if (D.wall && z > 200 && z < 1500 && Math.abs(x) > CFG.X - 300 && Math.abs(y) < CFG.Y - 900) kind = 'w';
      const last = i === PN - 1;
      if (!kind && !last) continue;
      const sd = shotDir(c, D, x, y, sg, clear);
      let tx = clamp(x - sd.x * bk, 60 - CFG.X, CFG.X - 60), ty = clamp(y - sd.y * bk, 60 - CFG.Y, CFG.Y - 60), tz = 17;
      if (kind === 'w') { tx = Math.sign(x) * (CFG.X - 20); ty = y - (sd.y >= 0 ? 1 : -1) * bk * 0.7; tz = Math.max(17, z - bk * 0.7); }
      const ex = tx - c.p.x, ey = ty - c.p.y;
      let dist = Math.hypot(ex, ey) + (kind === 'w' ? tz * 1.15 : 0);
      if (kind === 'a' && !last && (!aerialOK(c, D, x - sd.x * (BR + 40), y - sd.y * (BR + 40), z - 30, t) || (D.ag && c.ai && t > c.ai.opT - D.ag && !clear))) { if (z < 470 && D.flip && D.dj) kind = 'd'; else continue; }
      if (kind !== 'a' && !last) {
        const ang = Math.acos(clamp((ex * hfx + ey * hfy) / (dist || 1), -1, 1)), along = -(ex * sd.x + ey * sd.y);
        if (along > -60) dist += along * 1.6 + 350;
        if (rAt(t - D.react - ang * 0.3 - (ang > 1.9 ? 0.3 : 0) - (kind === 'w' ? 0.3 : 0)) < dist + (kind === 'j' || kind === 'd' ? 40 : 0)) continue;
      }
      out.ok = !last || !!kind; out.t = t; out.x = x; out.y = y; out.z = z; out.dx = sd.x; out.dy = sd.y; out.tx = tx; out.ty = ty; out.tz = tz; out.kind = kind || 'g'; out.i = i;
      return out;
    }
    return out;
  }
  function roleCost(W, m, sg) {
    const B = W.ball, D = m.ai ? m.ai.D || DIFF[W.diff] : DIFF.pro, pr = m.ai ? m.ai.press : 0;
    if (m.ai) m.ai.press = true;
    const h = findHit(W, m, D, W.threat[m.team] < 3 || B.p.y * sg < -CFG.Y * 0.4, HIT2);
    if (m.ai) m.ai.press = pr;
    let t = h.t + (h.ok ? 0 : 1.5);
    const ahead = (m.p.y - B.p.y) * sg;
    if (ahead > 0) t += 0.3 + ahead / 2500;
    const s = m.ai && m.ai.seq;
    if (s && (s.type === 'aerial' || s.type === 'jump' || (s.type === 'flip' && s.hit))) t -= 1.5;
    if (!m.bot) t -= 0.25;
    if (m.boost < 12) t += 0.15;
    if (!m.onGround) t += 0.2;
    return t;
  }
  function teamRoles(W, team) {
    const list = W.roles[team];
    if (W.roleT[team] === W.tick) return list;
    W.roleT[team] = W.tick;
    const sg = team ? -1 : 1, prev = W.first[team];
    list.length = 0;
    for (const m of W.cars) if (m.team === team && m.demoT <= 0) { m.rc = roleCost(W, m, sg); list.push(m); }
    list.sort((a, b) => a.rc - b.rc);
    const pi = list.indexOf(prev);
    if (pi > 0 && prev.rc < list[0].rc + 0.3) { list.splice(pi, 1); list.unshift(prev); }
    if (list.length === 3 && (list[2].p.y - list[1].p.y) * sg > 0) { const x = list[1]; list[1] = list[2]; list[2] = x; }
    W.first[team] = list[0] || null;
    return list;
  }
  function pickPad(W, c, tx, ty, big, maxDet) {
    let best = null, bd = maxDet;
    const dd = Math.hypot(tx - c.p.x, ty - c.p.y);
    for (const pd of W.pads) {
      if (pd.t > 0.3 || (big && !pd.big)) continue;
      const det = Math.hypot(pd.x - c.p.x, pd.y - c.p.y) + Math.hypot(tx - pd.x, ty - pd.y) - dd;
      if (det < bd) { bd = det; best = pd; }
    }
    return best;
  }
  function aiStep(W, c, dt) {
    const A = c.ai;
    if ((A.D || DIFF[W.diff]).hx) { hxStep(W, c, dt); return; }
    A.think -= dt;
    if (A.think <= 0) { A.think = (A.D || DIFF[W.diff]).think; aiPlan(W, c); }
    aiControl(W, c, dt);
  }
  function setPos(A, x, y, want, park) { A.mode = 'pos'; A.tx = clamp(x, -CFG.X + 300, CFG.X - 300); A.ty = clamp(y, -CFG.Y + 250, CFG.Y - 250); A.want = want; A.park = park; }
  function aiPlan(W, c) {
    const A = c.ai, D = A.D || DIFF[W.diff], B = W.ball, sg = c.team ? -1 : 1;
    if (A.seq) return;
    A.park = false; A.arrive = 0; A.want = 2300; A.kind = ''; A.pad = null; A.save = false; A.boostOK = D.boost >= 0.5;
    if (W.state !== 'play' || B.hidden) { A.mode = 'idle'; return; }
    if (W.kickoff) { kickPlan(W, c, A, D, sg); return; }
    const R = teamRoles(W, c.team), O = teamRoles(W, 1 - c.team), role = R.indexOf(c), n = R.length;
    const opp = O[0], opT = opp ? opp.rc : 9, myT = c.rc, threat = W.threat[c.team];
    A.opT = opT;
    const by = B.p.y * sg, ownY = -sg * CFG.Y, goalSide = (c.p.y - B.p.y) * sg < 120;
    const danger = threat < 3.2, clear = danger || by < -CFG.Y * 0.45;
    A.role = role;
    if (role === 0 && D.dribble && onRoof(c, B)) { A.mode = 'carry'; return; }
    if (role === 0) {
      A.press = opT < myT + 0.7 || by < -CFG.Y * 0.3;
      const h = findHit(W, c, D, clear, HIT), gd = Math.hypot(B.p.x, B.p.y - ownY), adv = myT - opT, was = A.mode === 'pos' && (A.shadow || A.retreat);
      A.shadow = A.retreat = false;
      if (D.save && danger && (!h.ok || h.t > threat - 0.2) && goalLine(W, c, A, D, sg, threat)) return;
      if (!danger && !goalSide && adv > -0.25 + (was ? -0.3 : 0) && gd < 7000 && D.rot > 0.3) { retreat(W, c, A, D, sg); padDetour(W, c, A, D); return; }
      if (!danger && adv > D.chal + (n > 1 ? 0.5 : 0) + (was ? -0.25 : 0.1) && gd > 2600 && D.rot > 0.3) { shadow(W, c, A, D, sg); padDetour(W, c, A, D); return; }
      if (c.boost < 15 && !danger && myT > 1.6 && opT > 1.4 && gd > 4000 && D.boost >= 0.5) {
        const pd = pickPad(W, c, h.tx, h.ty, true, 1400);
        if (pd) { setPos(A, pd.x, pd.y, 2300, false); A.pad = pd; return; }
      }
      A.mode = 'hit'; A.kind = h.kind; A.dx = h.dx; A.dy = h.dy;
      const err = D.err ? (W.rng() - 0.5) * D.err : 0;
      A.tx = h.tx + err * h.dy; A.ty = h.ty - err * h.dx; A.arrive = W.time + h.t; A.clear = clear;
      return;
    }
    if (!goalSide && D.rot > 0.5 && (role === n - 1 || by < 0)) { retreat(W, c, A, D, sg); return; }
    if (danger && role === n - 1) { setPos(A, clamp(B.p.x * 0.3, -500, 500), ownY + sg * 350, 2300, true); return; }
    if (D.demo && role === 1 && n > 1 && c.boost > 40 && by > 0) {
      for (const o of W.cars) if (o.team !== c.team && o.demoT <= 0 && o.onGround) {
        const d = Math.hypot(o.p.x - c.p.x, o.p.y - c.p.y);
        if (d < 1800 && d > 300 && Math.abs(angleTo(c, o.p.x, o.p.y)) < 0.45 && W.rng() < D.demo * 0.25) {
          A.mode = 'demo'; A.tgt = o; A.until = W.time + 2; return;
        }
      }
    }
    let tx, ty;
    if (role === n - 1 && n > 1 && (n === 3 || by < 0)) {
      const far = clamp((by + CFG.Y) / (2 * CFG.Y), 0, 1);
      tx = clamp(B.p.x * 0.25, -600, 600); ty = ownY + sg * (350 + far * 2400);
    } else {
      const back = n === 3 ? 1500 : 1900;
      tx = B.p.x * 0.45; ty = B.p.y - sg * back;
      if (ty * sg < -CFG.Y + 800) ty = ownY + sg * 800;
      if (n === 3 && W.first[c.team]) tx -= Math.sign(W.first[c.team].p.x - B.p.x || 1) * 500;
    }
    setPos(A, tx, ty, 2300, true);
    if (c.boost < 55 && threat > 4 && D.boost >= 0.5) {
      const pd = pickPad(W, c, A.tx, A.ty, c.boost < 25, c.boost < 25 ? 1600 : 500);
      if (pd) { A.tx = pd.x; A.ty = pd.y; A.park = false; A.pad = pd; }
    }
  }
  function padDetour(W, c, A, D) {
    if (!D.bm || c.boost >= D.bm) return;
    const pd = pickPad(W, c, A.tx, A.ty, false, c.boost < D.bm * 0.4 ? 1100 : 500);
    if (pd) { A.tx = pd.x; A.ty = pd.y; A.park = false; A.pad = pd; }
  }
  function goalLine(W, c, A, D, sg, threat) {
    const pr = W.pred, base = Math.max(0, Math.round((W.time - W.predAt) / PDT));
    let gx = W.ball.p.x;
    for (let i = base; i < PN; i++) if (pr[i * 6 + 1] * sg < -(CFG.Y - 120)) { gx = pr[i * 6]; break; }
    const tx = clamp(gx * 0.85, -GW + 140, GW - 140), ty = -sg * (CFG.Y - 260), d = Math.hypot(tx - c.p.x, ty - c.p.y);
    if ((c.p.y - W.ball.p.y) * sg > -200 && d < 400) return false;
    if (rAt(threat - 0.15) < d) return false;
    setPos(A, tx, ty, 2300, true); A.save = true; A.boostOK = true;
    return true;
  }
  function retreat(W, c, A, D, sg) {
    const B = W.ball, side = -Math.sign(B.p.x || c.p.x || 1);
    const ty = Math.min((B.p.y * sg - 1400), (c.p.y * sg - 600)) * sg;
    setPos(A, side * Math.max(900, Math.min(2600, Math.abs(c.p.x))), Math.max(ty * sg, -CFG.Y + 700) * sg, 2300, false);
    A.retreat = true;
    if ((A.ty - c.p.y) * sg > -400) setPos(A, side * 700, -sg * (CFG.Y - 500), 2300, true);
  }
  function shadow(W, c, A, D, sg) {
    const B = W.ball, dx = -B.p.x, dy = -sg * CFG.Y - B.p.y, d = Math.hypot(dx, dy) || 1;
    const k = clamp(d * 0.45, 900, 2000);
    setPos(A, B.p.x + dx / d * k, B.p.y + dy / d * k, 2300, true);
    A.shadow = true;
  }
  function kickPlan(W, c, A, D, sg) {
    if (W.kicker[c.team] === c) {
      const v = W.kv ? W.kv[c.team] : 0, slow = (D.react || 0) * 1.6;
      if (v === 1 && W.state === 'play' && W.stateT < W.kd[c.team] + slow) { setPos(A, c.p.x, c.p.y, 0, true); return; }
      if (v === 2 && (D.react || 0) < 0.2 && W.state === 'play' && W.stateT < 1.6) { setPos(A, c.p.x * 0.4, -sg * (CFG.Y * 0.55), 1400, true); return; }
      A.mode = 'kick'; return;
    }
    let rank = 0;
    for (const m of W.cars) if (m.team === c.team && m !== W.kicker[c.team] && m !== c && Math.hypot(m.p.x, m.p.y) < Math.hypot(c.p.x, c.p.y) - 1) rank++;
    if (rank === 0) { setPos(A, c.p.x * 0.25, -sg * 1700, 1600, true); return; }
    const sx = Math.sign(c.p.x || 1), pd = W.pads.find(p => p.big && p.x * sx > 0 && p.y * sg < -CFG.Y / 2);
    if (pd && pd.t <= 0 && c.boost < 90) { setPos(A, pd.x, pd.y, 2300, false); A.pad = pd; }
    else setPos(A, 0, -sg * (CFG.Y - 600), 2300, true);
  }
  const AQ = v3();
  function aimAir(c, k, fx, fy, fz, ux, uy, uz) {
    const f = c.f, l = c.l, u = c.u, w = c.w;
    let ax = f.y * fz - f.z * fy, ay = f.z * fx - f.x * fz, az = f.x * fy - f.y * fx;
    const s = Math.sqrt(ax * ax + ay * ay + az * az), th = Math.atan2(s, f.x * fx + f.y * fy + f.z * fz);
    if (s > 1e-6) { ax *= th / s; ay *= th / s; az *= th / s; } else if (th > 1) { ax = -l.x * th; ay = -l.y * th; az = -l.z * th; }
    const ep = -(ax * l.x + ay * l.y + az * l.z), ey = -(ax * u.x + ay * u.y + az * u.z), er = -Math.atan2(ux * l.x + uy * l.y + uz * l.z, ux * u.x + uy * u.y + uz * u.z);
    const rate = (e, a) => Math.sign(e) * Math.min(5.5, Math.sqrt(1.1 * a * Math.abs(e)), 9 * Math.abs(e));
    const wp = -vdot(w, l), wy = -vdot(w, u), wr = vdot(w, f);
    k.pitch = clamp((rate(ep, 12.4) - wp) * 0.9, -1, 1);
    k.yaw = clamp((rate(ey, 9.1) - wy) * 1.2, -1, 1);
    k.roll = clamp((rate(er * (Math.abs(th) < 1.2 ? 1 : 0.3), 38) - wr) * 0.35, -1, 1);
    return th;
  }
  function recover(W, c, A, k, D, dt) {
    const v = c.v;
    k.throttle = 1;
    if (c.wc || (c.nw > 0 && c.nw < 3)) {
      A.rest += dt;
      if (A.rest > 0.15 && vlen(v) < 500) {
        if (c.u.z < -0.2 || A.rest > 1.6) k.jump = !c.prevJump;
        return;
      }
    } else A.rest = 0;
    const t = 0.35, qx = c.p.x + v.x * t, qy = c.p.y + v.y * t, qz = c.p.z + v.z * t - 40;
    let nx = 0, ny = 0, nz = 1;
    if (sdf(qx, qy, qz) < 400 && !(c.p.z < 500 && v.z < 0 && Math.abs(c.p.x) < 3500 && Math.abs(c.p.y) < 4600)) { sdfN(qx, qy, qz, AQ); nx = AQ.x; ny = AQ.y; nz = AQ.z; }
    const vn = v.x * nx + v.y * ny + v.z * nz;
    let fx = v.x - nx * vn, fy = v.y - ny * vn, fz = v.z - nz * vn;
    if (Math.hypot(fx, fy, fz) < 200) { const d = c.f.x * nx + c.f.y * ny + c.f.z * nz; fx = c.f.x - nx * d; fy = c.f.y - ny * d; fz = c.f.z - nz * d; }
    if (A.mode === 'hit' || A.mode === 'pos') {
      const tx = A.tx - c.p.x, ty = A.ty - c.p.y, tn = tx * nx + ty * ny;
      const gx = tx - nx * tn, gy = ty - ny * tn, gz = -nz * tn, gl = Math.hypot(gx, gy, gz), fl = Math.hypot(fx, fy, fz) || 1;
      if (gl > 1 && c.p.z < 300) { fx = fx / fl + gx / gl * 0.6; fy = fy / fl + gy / gl * 0.6; fz = fz / fl + gz / gl * 0.6; }
    }
    const fl = Math.hypot(fx, fy, fz) || 1;
    aimAir(c, k, fx / fl, fy / fl, fz / fl, nx, ny, nz);
  }
  function drive(c, k, tx, ty, tz, want, D, boostOK) {
    const dx = tx - c.p.x, dy = ty - c.p.y, dz = tz - c.p.z;
    const lf = dx * c.f.x + dy * c.f.y + dz * c.f.z, ll = dx * c.l.x + dy * c.l.y + dz * c.l.z;
    const ang = Math.atan2(ll, lf), dist = Math.hypot(lf, ll), fs = vdot(c.v, c.f), wz = vdot(c.w, c.u);
    if (Math.abs(ang) > 2.3 && dist < 700 && fs < 300) {
      k.throttle = -1; k.steer = clamp(-Math.atan2(-ll, -lf) * 3 - wz * 0.3, -1, 1);
      return ang;
    }
    k.steer = clamp(-ang * 3.2 + wz * 0.32, -1, 1);
    if (fs < want - 60) k.throttle = D.thr; else if (fs > want + 150) k.throttle = fs > want + 450 ? -1 : 0; else k.throttle = 0.03;
    k.slide = Math.abs(ang) > 1.3 && fs > 650 && c.u.z > 0.6;
    k.boost = boostOK && c.boost > 0 && Math.abs(ang) < 0.32 && want > fs + 120 && fs < 2280 && c.nwW >= 3;
    return ang;
  }
  function predAt(W, t, o) {
    const pr = W.pred, x = clamp((t - W.predAt) / PDT, 0, PN - 1.001), i = x | 0, a = x - i, j = i * 6;
    for (let q = 0; q < 6; q++) o[q] = pr[j + q] + (pr[j + 6 + q] - pr[j + q]) * a;
    return o;
  }
  const PQ = new Float32Array(6);
  function aiControl(W, c, dt) {
    const A = c.ai, k = c.ctl, D = A.D || DIFF[W.diff], B = W.ball, sg = c.team ? -1 : 1;
    k.throttle = k.steer = k.pitch = k.yaw = k.roll = 0; k.boost = k.jump = k.slide = false;
    if (c.demoT > 0) { A.seq = null; return; }
    if (A.seq) { if (runSeq(W, c, A, A.seq, k, D, dt)) return; A.seq = null; k.throttle = k.steer = k.pitch = k.yaw = k.roll = 0; k.boost = k.jump = k.slide = false; }
    if (!c.onGround && c.nwW < 3) { recover(W, c, A, k, D, dt); return; }
    A.rest = 0;
    const fs = vdot(c.v, c.f);
    if (A.mode === 'idle') { k.throttle = Math.abs(fs) > 50 ? -Math.sign(fs) : 0; return; }
    if (c.u.z < 0.5 && c.p.z < 1400 && A.mode !== 'hit') { drive(c, k, c.p.x * 0.9, c.p.y * 0.9, 17, 1600, D, false); k.boost = false; return; }
    if (D.half && (A.mode === 'hit' || A.mode === 'pos') && c.p.z < 40 && c.u.z > 0.95 && Math.abs(fs) < 350 && W.time - A.hfT > 3) {
      const ta = angleTo(c, A.tx, A.ty), td = Math.hypot(A.tx - c.p.x, A.ty - c.p.y);
      if (Math.abs(ta) > 2.7 && td > 1600) { A.hfT = W.time; A.seq = { type: 'half', t: 0 }; runSeq(W, c, A, A.seq, k, D, dt); return; }
    }
    if (A.mode === 'kick') kickControl(W, c, A, k, D, sg);
    else if (A.mode === 'hit') hitControl(W, c, A, k, D, sg, dt);
    else if (A.mode === 'carry') carryControl(W, c, A, k, D, sg);
    else if (A.mode === 'demo') {
      const o = A.tgt;
      if (!o || o.demoT > 0 || W.time > A.until) { A.mode = 'idle'; A.think = 0; }
      else { const t = Math.hypot(o.p.x - c.p.x, o.p.y - c.p.y) / Math.max(1200, fs); drive(c, k, o.p.x + o.v.x * t, o.p.y + o.v.y * t, o.p.z, 2300, D, true); }
    } else {
      const dist = Math.hypot(A.tx - c.p.x, A.ty - c.p.y);
      if (A.park && dist < 260) {
        const ab = angleTo(c, B.p.x, B.p.y);
        if (Math.abs(ab) > 0.5) { k.throttle = fs < 350 ? 0.6 : 0; k.steer = clamp(-ab * 2, -1, 1); }
        else k.throttle = Math.abs(fs) > 40 ? clamp(-fs / 250, -1, 1) : 0;
      } else {
        let want = A.park ? Math.min(A.want, dist * 1.6 + 300) : A.want;
        drive(c, k, A.tx, A.ty, 17, want, D, A.boostOK && (A.save || (dist > 1500 && c.boost > (A.pad ? 0 : D.res || 35))));
      }
    }
    if (c.p.y * sg < -CFG.Y - 60 && A.mode !== 'hit') drive(c, k, 0, -sg * 4400, 17, 1400, D, false);
    if (Math.abs(fs) < 90 && Math.abs(k.throttle) > 0.5 && !k.slide) {
      A.stuck += dt;
      if (A.stuck > 1.1) { A.stuck = 0; A.unst++; A.seq = A.unst % 2 === 0 || c.u.z < 0.6 ? { type: 'flip', t: 0, dx: 0, dy: 0, hold: 0.2, boost: false, j: true } : { type: 'rev', t: 0, s: k.steer > 0 ? -1 : 1, th: -Math.sign(k.throttle) }; }
    } else { A.stuck = Math.max(0, A.stuck - dt * 0.5); if (Math.abs(fs) > 500) A.unst = 0; }
  }
  function onRoof(c, B) {
    if (!c.onGround || c.u.z < 0.85 || B.hidden) return false;
    const dx = B.p.x - c.p.x, dy = B.p.y - c.p.y, dz = B.p.z - c.p.z;
    const lx = dx * c.f.x + dy * c.f.y + dz * c.f.z, ly = dx * c.l.x + dy * c.l.y + dz * c.l.z, lz = dx * c.u.x + dy * c.u.y + dz * c.u.z;
    return lz > 80 && lz < 210 && lx > -50 && lx < 130 && Math.abs(ly) < 75 && Math.hypot(B.v.x - c.v.x, B.v.y - c.v.y) < 500;
  }
  function carryControl(W, c, A, k, D, sg) {
    const B = W.ball, fs = vdot(c.v, c.f);
    if (!onRoof(c, B)) { A.mode = 'idle'; A.think = 0; k.throttle = 1; return; }
    const dx = B.p.x - c.p.x, dy = B.p.y - c.p.y, dz = B.p.z - c.p.z;
    const lx = dx * c.f.x + dy * c.f.y + dz * c.f.z, ly = dx * c.l.x + dy * c.l.y + dz * c.l.z, bf = vdot(B.v, c.f);
    const ga = angleTo(c, clamp(-B.p.x * 0.3, -600, 600), sg * CFG.Y);
    k.steer = clamp(-ga * 0.6 - ly * 0.025, -0.7, 0.7);
    const th = (lx - 25) * 0.04 + (bf - fs) * 0.006;
    k.throttle = clamp(th, -1, 1);
    k.boost = th > 1.2 && fs < 1800 && c.boost > 10;
    let opp = 1e9;
    for (const o of W.cars) if (o.team !== c.team && o.demoT <= 0) opp = Math.min(opp, Math.hypot(o.p.x - c.p.x, o.p.y - c.p.y));
    if (opp < 900 || (B.p.y * sg > 3300 && Math.abs(B.p.x) < 1600) || (fs > 1300 && opp < 1500)) A.seq = { type: 'flip', t: 0, dx: 1, dy: clamp(-ga, -0.5, 0.5), hold: 0.1, boost: false, hit: true };
  }
  function kickControl(W, c, A, k, D, sg) {
    const B = W.ball, d = Math.hypot(B.p.x - c.p.x, B.p.y - c.p.y), fs = vdot(c.v, c.f), sx = Math.sign(c.p.x) || (c.team ? -1 : 1);
    const ang = drive(c, k, B.p.x + sx * D.ko, B.p.y - sg * 6, 17, 2300, D, D.kick > 0);
    if (D.kick === 0) { k.boost = false; k.throttle = 1; return; }
    k.boost = c.boost > 0 && Math.abs(ang) < 0.5;
    if (W.stateT < 0.05) A.k0 = d;
    if (D.kf && !A.kf && A.k0 > 3600 && A.k0 < 4300 && c.boost < D.kb && fs > 1150 && d > D.kf && Math.abs(ang) < 0.08) { A.kf = true; A.seq = { type: 'flip', t: 0, dx: 1, dy: 0, hold: 0.04, boost: true }; return; }
    if (d < D.kd + fs * D.kk && fs > 900) A.seq = { type: 'flip', t: 0, dx: 1, dy: clamp(-ang * 3 - sx * sg * D.ky, -1, 1), hold: 0.05, boost: true, hit: true };
  }
  function ownRisk(c, B, sg) {
    const hx = B.p.x - c.p.x, hy = B.p.y - c.p.y, hl = Math.hypot(hx, hy);
    if (hl > 1100 || hl < 1) return false;
    const ux = hx / hl, uy = hy / hl;
    if (uy * sg > -0.15) return false;
    const tt = (-sg * CFG.Y - B.p.y) / uy;
    return tt > -200 && tt < 4000 && Math.abs(B.p.x + ux * tt) < GW + 350;
  }
  function hitControl(W, c, A, k, D, sg, dt) {
    const B = W.ball, front = c.cfg.front, T = A.arrive - W.time, q = predAt(W, A.arrive, PQ);
    const bx = q[0], by = q[1], bz = q[2], bk = BR + front - 12;
    if (A.kind === 'w') {
      const wx = Math.sign(bx) * (CFG.X - 20), wy = by - (A.dy >= 0 ? 1 : -1) * bk * 0.7, wz = Math.max(17, bz - bk * 0.7);
      const wd = Math.hypot(wx - c.p.x, wy - c.p.y) + Math.max(0, wz - c.p.z) * 1.1;
      drive(c, k, wx, wy, wz, T > 0.1 ? clamp(wd / T + 120, 500, 2300) : 2300, D, A.boostOK && c.nwW >= 3);
      if (T < -0.3) A.think = 0;
      return;
    }
    const tx = clamp(bx - A.dx * bk, 60 - CFG.X, CFG.X - 60), ty = clamp(by - A.dy * bk, 60 - CFG.Y, CFG.Y - 60), d = Math.hypot(tx - c.p.x, ty - c.p.y), fs = vdot(c.v, c.f);
    const bd = Math.hypot(B.p.x - c.p.x, B.p.y - c.p.y, B.p.z - c.p.z), ab = angleTo(c, B.p.x, B.p.y, B.p.z);
    let ax = tx, ay = ty, det = false;
    const rx = c.p.x - bx, ry = c.p.y - by, al = rx * A.dx + ry * A.dy, lat = ry * A.dx - rx * A.dy, side = lat >= 0 ? 1 : -1;
    if (al > -bk * 0.55 && !A.press) {
      ax = bx - A.dx * 420 - A.dy * side * 340; ay = by - A.dy * 420 + A.dx * side * 340; det = true;
    } else if (d > 300) {
      const off = clamp(d * 0.4, 0, 900) * clamp(Math.abs(lat) / (Math.abs(al) + 1), 0.15, 1.2);
      ax = tx - A.dx * off; ay = ty - A.dy * off;
    }
    if (!det) {
      const sx = ax - c.p.x, sy = ay - c.p.y, s2 = sx * sx + sy * sy || 1, u = clamp(((B.p.x - c.p.x) * sx + (B.p.y - c.p.y) * sy) / s2, 0, 1);
      const qx = c.p.x + sx * u - B.p.x, qy = c.p.y + sy * u - B.p.y, ql = Math.hypot(qx, qy);
      if (u > 0.05 && u < 0.85 && ql < BR + 140 && Math.hypot(B.p.x - c.p.x, B.p.y - c.p.y) > 260) {
        const sd = qx * -sy + qy * sx >= 0 ? 1 : -1, sl = Math.sqrt(s2);
        ax = B.p.x - sy / sl * sd * (BR + 260); ay = B.p.y + sx / sl * sd * (BR + 260);
      }
    }
    const risky = ownRisk(c, B, sg);
    if (risky) {
      const gx = -B.p.x, gy = -sg * CFG.Y - B.p.y, gl = Math.hypot(gx, gy) || 1, px = -gy / gl, py = gx / gl, sd = (c.p.x - B.p.x) * px + (c.p.y - B.p.y) * py >= 0 ? 1 : -1;
      ax = B.p.x + px * sd * (BR + 260) + gx / gl * 260; ay = B.p.y + py * sd * (BR + 260) + gy / gl * 260;
    }
    ax = clamp(ax, -CFG.X + 120, CFG.X - 120); ay = clamp(ay, -CFG.Y + 120, CFG.Y - 120);
    let want = T > 0.05 ? d / T + 150 : 2300;
    if (A.clear || (A.kind === 'g' && T < 0.6)) want = Math.max(want, A.clear ? 2300 : 1300);
    if (A.kind === 'g' && !det) want = Math.max(want, D.gs || 0);
    const soft = D.soft && !A.press && !A.clear && A.kind === 'g' && B.p.y * sg < 2600 && vlen(B.v) < 700 && B.p.z < 130 && (A.dx * c.f.x + A.dy * c.f.y) > 0.8;
    if (soft) want = Math.min(want, Math.hypot(B.v.x, B.v.y) + 450);
    want = clamp(want, 400, 2300);
    drive(c, k, ax, ay, 17, want, D, A.boostOK);
    if (T < -0.25 || W.time - A.arrive > 0.25) { A.think = 0; }
    if (c.u.z < 0.75) return;
    if (A.kind === 'a') {
      if (T < 3.3 && aerialOK(c, D, bx - A.dx * (BR + 40), by - A.dy * (BR + 40), bz - 30, T)) A.seq = { type: 'aerial', t: 0, tHit: A.arrive, dj: bz > 420, dx: A.dx, dy: A.dy };
      return;
    }
    if (A.kind === 'j' || A.kind === 'd') {
      const dj = A.kind === 'd', jt = jumpTime(bz - 60 - c.p.z, dj);
      if (jt > 0 && T <= jt + 0.02 && d < 260 + Math.abs(fs) * T) A.seq = { type: 'jump', t: 0, hold: 0.2, dj, dodge: D.flip > 0 && !dj, tHit: A.arrive };
      return;
    }
    if (risky || soft) return;
    if (D.flip && B.p.z < 175 && bd < BR + front + 40 + Math.max(0, fs) * 0.16 && Math.abs(ab) < 0.5 && fs > 550 && W.time - c.landT > 0.15) {
      const sdot = A.dx * c.f.x + A.dy * c.f.y;
      if (sdot > 0.3 || A.clear) A.seq = { type: 'flip', t: 0, dx: 1, dy: clamp(-ab * 2.5, -1, 1), hold: 0.05, boost: false, hit: true };
    } else if (!D.flip && B.p.z > 140 && B.p.z < 260 && bd < 260 && Math.abs(ab) < 0.4) A.seq = { type: 'jump', t: 0, hold: D.hold, dj: false, dodge: false, tHit: W.time + 0.3 };
  }
  function runSeq(W, c, A, s, k, D, dt) {
    s.t += dt;
    const B = W.ball;
    if (s.type === 'half') {
      const q = s.t - 0.22;
      k.throttle = -1;
      if (q < 0) return true;
      if (q < 0.05) k.jump = true;
      else if (q < 0.07) k.jump = false;
      else if (q < 0.09) { k.jump = true; k.pitch = 1; }
      else if (q < 0.45) k.pitch = 1;
      else {
        k.throttle = 1; k.pitch = -1;
        if (c.u.z < 0.9) k.roll = Math.atan2(c.l.z, c.u.z) > 0 ? -1 : 1;
      }
      return !(c.onGround && q > 0.5) && s.t < 2;
    }
    if (s.type === 'rev') {
      k.throttle = s.th; k.steer = s.s;
      return s.t < 0.7;
    }
    if (s.type === 'flip') {
      k.throttle = 1; k.boost = s.boost && c.boost > 0;
      if (s.t < s.hold) k.jump = true;
      else if (s.t < s.hold + 0.02) k.jump = false;
      else if (!s.done) { if (!s.j) { k.jump = true; k.pitch = -s.dx; k.yaw = s.dy; } s.done = true; }
      else if (s.t > 0.75 && !c.onGround) { recover(W, c, A, k, D, dt); k.boost = false; }
      if (s.t > 0.2 && c.u.z < 0.3 && s.t > 0.75) k.boost = false;
      return !((c.onGround && s.t > 0.3) || s.t > 1.8);
    }
    if (s.type === 'jump') {
      k.throttle = 1;
      if (s.t < s.hold) k.jump = true;
      else if (s.dj && !s.djd) { if (s.t > s.hold + 0.02) { k.jump = true; s.djd = true; } }
      const bd = Math.hypot(B.p.x - c.p.x, B.p.y - c.p.y, B.p.z - c.p.z);
      if (!s.done && s.t > s.hold + 0.02 && s.dodge && !c.flipped && bd < BR + c.cfg.front + 70) {
        const ab = angleTo(c, B.p.x, B.p.y, B.p.z);
        k.jump = true; k.pitch = -1; k.yaw = clamp(-ab * 2.5, -1, 1); s.done = true;
      } else if (!c.onGround && !s.done) {
        const dx = B.p.x - c.p.x, dy = B.p.y - c.p.y, dz = B.p.z - c.p.z, dl = Math.hypot(dx, dy, dz) || 1;
        const kk = { pitch: 0, yaw: 0, roll: 0 };
        aimAir(c, kk, dx / dl, dy / dl, dz / dl, 0, 0, 1);
        if (!c.flipping) { k.pitch = kk.pitch; k.yaw = kk.yaw; k.roll = kk.roll; }
      }
      if (s.t > 0.9 && !c.onGround) recover(W, c, A, k, D, dt);
      return !((c.onGround && s.t > 0.3) || s.t > 2.2);
    }
    if (s.type === 'aerial') {
      const T = s.tHit - W.time, q = predAt(W, s.tHit, PQ), bk = BR + c.cfg.front - 20;
      if (s.t < 0.2) k.jump = true;
      else if (s.dj && !s.djd && s.t > 0.23) { k.jump = true; s.djd = true; }
      const Tc = Math.max(T, 0.04), px = q[0] - s.dx * bk, py = q[1] - s.dy * bk, pz = q[2] - 20;
      const dx = px - c.p.x - c.v.x * Tc, dy = py - c.p.y - c.v.y * Tc, dz = pz - c.p.z - c.v.z * Tc + 325 * Tc * Tc;
      const L = Math.hypot(dx, dy, dz), need = 2 * L / (Tc * Tc);
      const ex = B.p.x - c.p.x, ey = B.p.y - c.p.y, ez = B.p.z - c.p.z, el = Math.hypot(ex, ey, ez) || 1;
      const fin = T < 0.35, cor = !fin && (need > 420 || (s.t < 0.6 && need > 150));
      let fx, fy, fz;
      if (cor) { fx = dx / L; fy = dy / L; fz = dz / L; } else { fx = ex / el; fy = ey / el; fz = ez / el; }
      const kk = { pitch: 0, yaw: 0, roll: 0 }, th = aimAir(c, kk, fx, fy, fz, 0, 0, 1);
      if (s.t >= 0.04) { k.pitch = kk.pitch; k.yaw = kk.yaw; k.roll = kk.roll; }
      if (s.dj && s.t > 0.2 && s.t < 0.26) { k.pitch = k.yaw = k.roll = 0; }
      k.boost = c.boost > 0 && (cor ? th < 0.4 : fin && th < 0.25 && T > 0.04);
      k.throttle = 1;
      if (D.kick >= 2 && !c.flipped && !c.djumped && T < 0.1 && el < BR + c.cfg.front + 60 && s.t > 0.35) { k.jump = true; k.pitch = -1; k.yaw = 0; k.roll = 0; s.end = true; }
      if (s.end && s.t > 0.3) return W.time - s.tHit < 0.4 && !c.onGround;
      return !(T < -0.35 || s.t > 4.5 || (c.onGround && s.t > 0.5) || (need > 1600 && T > 0.45 && s.t > 0.5) || (c.touch && T < 0.3));
    }
    return false;
  }


