  const NET_CW = 39, NET_BW = 9, NET_PW = 17, NET_IQ = 50, NET_STEP = 1 / CFG.hz;
  const netB64e = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 4096) s += String.fromCharCode.apply(null, u8.subarray(i, i + 4096)); return btoa(s); };
  const netB64d = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const netPq = pd => pd && pd.t > 0 ? Math.min(255, Math.ceil(pd.t / 0.05)) : 0;
  function netEnc(W) {
    const cs = W.cars, B = W.ball, dv = new DataView(new ArrayBuffer((NET_BW + NET_PW + cs.length * NET_CW) * 2));
    let o = 0;
    const q = (x, s) => { const v = Math.round(x * s) || 0; dv.setInt16(o, v > 32767 ? 32767 : v < -32767 ? -32767 : v, true); o += 2; };
    const u = x => { dv.setUint16(o, x & 0xffff, true); o += 2; };
    const t = x => q(x < 32 ? x : 32, 1000);
    q(B.p.x, 5); q(B.p.y, 5); q(B.p.z, 5); q(B.v.x, 5); q(B.v.y, 5); q(B.v.z, 5); q(B.w.x, 5000); q(B.w.y, 5000); q(B.w.z, 5000);
    for (let i = 0; i < NET_PW; i++) u(netPq(W.pads[i * 2]) | netPq(W.pads[i * 2 + 1]) << 8);
    for (const c of cs) {
      const k = c.ctl;
      q(c.p.x, 5); q(c.p.y, 5); q(c.p.z, 5); q(c.v.x, 10); q(c.v.y, 10); q(c.v.z, 10); q(c.w.x, 5000); q(c.w.y, 5000); q(c.w.z, 5000);
      q(c.f.x, 32000); q(c.f.y, 32000); q(c.f.z, 32000); q(c.u.x, 32000); q(c.u.y, 32000); q(c.u.z, 32000);
      q(c.boost, 300);
      u((c.onGround ? 1 : 0) | (c.boosting ? 2 : 0) | (c.sup ? 4 : 0) | (c.jumped ? 8 : 0) | (c.jumping ? 16 : 0) | (c.djumped ? 32 : 0) | (c.flipped ? 64 : 0) | (c.flipping ? 128 : 0) | (c.autoF ? 256 : 0) | (c.wc ? 512 : 0) | (c.prevJump ? 1024 : 0) | (c.touch ? 2048 : 0) | (c.afS > 0 ? 4096 : 0) | (k.boost ? 8192 : 0) | (k.jump ? 16384 : 0) | (k.slide ? 32768 : 0));
      u(c.nw | c.nwW << 3 | (c.bot ? 64 : 0));
      t(c.jumpT); t(c.flipT); t(c.airT); t(c.ajT); t(c.afT); t(c.boostT); t(c.supT); t(c.demoT); t(c.bumpCD);
      q(c.fdx, 32000); q(c.fdy, 32000); q(c.wcn.x, 32000); q(c.wcn.y, 32000); q(c.wcn.z, 32000); q(c.slide, 30000);
      let bi = -1;
      for (let j = 0; j < cs.length; j++) if (cs[j].id === c.bumpId) bi = j;
      q(bi, 1);
      q(k.throttle, 30000); q(k.steer, 30000); q(k.pitch, 30000); q(k.yaw, 30000); q(k.roll, 30000);
    }
    return netB64e(new Uint8Array(dv.buffer));
  }
  function netDec(W, str) {
    let u8;
    try { u8 = netB64d(str); } catch (e) { return false; }
    const cs = W.cars, B = W.ball;
    if (u8.length !== (NET_BW + NET_PW + cs.length * NET_CW) * 2) return false;
    const dv = new DataView(u8.buffer);
    let o = 0;
    const r = s => { const v = dv.getInt16(o, true); o += 2; return v / s; }, ru = () => { const v = dv.getUint16(o, true); o += 2; return v; };
    vset(B.p, r(5), r(5), r(5)); vset(B.v, r(5), r(5), r(5)); vset(B.w, r(5000), r(5000), r(5000));
    for (let i = 0; i < NET_PW; i++) { const x = ru(), a = W.pads[i * 2], b = W.pads[i * 2 + 1]; if (a) a.t = (x & 255) * 0.05; if (b) b.t = (x >> 8) * 0.05; }
    for (const c of cs) {
      const k = c.ctl;
      vset(c.p, r(5), r(5), r(5)); vset(c.v, r(10), r(10), r(10)); vset(c.w, r(5000), r(5000), r(5000));
      vset(c.f, r(32000), r(32000), r(32000)); vset(c.u, r(32000), r(32000), r(32000)); ortho(c);
      c.boost = r(300);
      const fl = ru(), nw = ru();
      c.onGround = !!(fl & 1); c.boosting = !!(fl & 2); c.sup = !!(fl & 4); c.jumped = !!(fl & 8); c.jumping = !!(fl & 16); c.djumped = !!(fl & 32); c.flipped = !!(fl & 64); c.flipping = !!(fl & 128); c.autoF = !!(fl & 256); c.wc = !!(fl & 512); c.prevJump = !!(fl & 1024); c.touch = !!(fl & 2048); c.afS = fl & 4096 ? 1 : -1;
      k.boost = !!(fl & 8192); k.jump = !!(fl & 16384); k.slide = !!(fl & 32768);
      c.nw = nw & 7; c.nwW = nw >> 3 & 7; c.bot = !!(nw & 64);
      c.jumpT = r(1000); c.flipT = r(1000); c.airT = r(1000); c.ajT = r(1000); c.afT = r(1000); c.boostT = r(1000); c.supT = r(1000); c.demoT = r(1000); c.bumpCD = r(1000);
      c.fdx = r(32000); c.fdy = r(32000); vset(c.wcn, r(32000), r(32000), r(32000)); c.slide = r(30000);
      const bi = r(1);
      c.bumpId = bi >= 0 && cs[bi] ? cs[bi].id : -1;
      k.throttle = r(30000); k.steer = r(30000); k.pitch = r(30000); k.yaw = r(30000); k.roll = r(30000);
      c.dodgeT = c.flipped ? c.flipT : -1; c.fs = vdot(c.v, c.f); vset(c.vc, 0, 0, 0);
    }
    return true;
  }
  function netInEnc(k) {
    const a = x => Math.round(clamp(+x || 0, -1, 1) * NET_IQ) + NET_IQ;
    return ((((a(k.throttle) * 101 + a(k.steer)) * 101 + a(k.pitch)) * 101 + a(k.yaw)) * 101 + a(k.roll)) * 8 + (k.boost ? 1 : 0) + (k.jump ? 2 : 0) + (k.slide ? 4 : 0);
  }
  const NET_N0 = netInEnc(NOCTL);
  function netInDec(x, k) {
    x = Math.floor(+x);
    if (!(x >= 0 && x < 8.5e10)) x = NET_N0;
    const b = x % 8;
    x = (x - b) / 8;
    const g = () => { const r = x % 101; x = (x - r) / 101; return (r - NET_IQ) / NET_IQ; };
    k.roll = g(); k.yaw = g(); k.pitch = g(); k.steer = g(); k.throttle = g();
    k.boost = !!(b & 1); k.jump = !!(b & 2); k.slide = !!(b & 4);
    return k;
  }
  function netHost(W) {
    const r4 = x => Math.round(x * 1e4) / 1e4;
    const H = {
      W, g: new Map(), every: 2,
      seat(id, car) { H.g.set(id, { car, q: new Map(), next: -1, hi: -1, last: NET_N0, ack: -1, dmin: 1e9, wt: 0, bud: 0, rep: 0, skp: 0, sv: false }); },
      unseat(id) { H.g.delete(id); },
      input(id, m) {
        const g = H.g.get(id);
        if (!g || !m || !Array.isArray(m.i)) return;
        let s = Math.floor(+m.s) || 0;
        for (let j = 0; j + 1 < m.i.length && j < 96; j += 2) {
          const n = clamp(m.i[j] | 0, 0, 240), code = Math.floor(+m.i[j + 1]);
          if (!(code >= 0 && code < 8.5e10)) { s += n; continue; }
          for (let r = 0; r < n; r++, s++) if (s >= g.next && s > g.ack) { g.q.set(s, code); if (s > g.hi) g.hi = s; }
        }
        if (g.q.size > 400) { const ks = [...g.q.keys()].sort((a, b) => a - b); for (let i = 0; i < ks.length - 200; i++) g.q.delete(ks[i]); }
      },
      pre() {
        for (const g of H.g.values()) {
          const c = g.car;
          if (!g.q.has(g.next)) {
            let m = Infinity;
            for (const s of g.q.keys()) { if (s < g.next) g.q.delete(s); else if (s < m) m = s; }
            if (m === Infinity) { if (g.ack >= 0) { g.rep++; g.sv = true; } g.dmin = 0; netInDec(g.last, c.ctl); continue; }
            g.next = m;
          }
          const d = g.hi - g.next + 1;
          if (d < g.dmin) g.dmin = d;
          if (++g.wt >= 120) { g.bud = g.sv || g.dmin < 3 ? 0 : g.dmin >= 10 ? 3 : 1; g.wt = 0; g.dmin = 1e9; g.sv = false; }
          if (d > 90) { const to = g.hi - 6; for (let s = g.next; s < to; s++) g.q.delete(s); g.next = to; if (!g.q.has(g.next)) continue; }
          let code = g.q.get(g.next);
          g.q.delete(g.next); g.next++;
          if (g.bud > 0 && g.q.has(g.next) && g.hi - g.next >= 2) {
            const c2 = g.q.get(g.next);
            if (!((code & 2) && !(c2 & 2))) { code = c2; g.q.delete(g.next); g.next++; g.bud--; g.skp++; }
          }
          g.last = code; g.ack = g.next - 1;
          netInDec(code, c.ctl);
        }
      },
      snap() {
        const a = W.cars.map(() => -1);
        for (const g of H.g.values()) { const i = W.cars.indexOf(g.car); if (i >= 0) a[i] = g.ack; }
        return { t: 's', k: W.tick, tm: r4(W.time), st: W.state, sT: r4(W.stateT), cl: r4(W.clock), ot: W.ot ? 1 : 0, oT: r4(W.otT), sc: W.score.slice(), tu: W.timeUp ? 1 : 0, fl: W.flip ? 1 : 0, bh: W.ball.hidden ? 1 : 0, a, d: netEnc(W) };
      }
    };
    return H;
  }
  function netGuest(W, me) {
    W.pr = true;
    const cs = W.cars, B = W.ball, n = cs.length, mi = cs.indexOf(me);
    const E = cs.map(() => ({ p: v3(), f: v3(), u: v3(), op: v3(), of: v3(), ou: v3(), bp: v3(), bf: v3(), bu: v3(), bl: v3(), dead: false }));
    const EB = { p: v3(), op: v3(), bp: v3(), hid: false };
    const zero = e => { vset(e.op, 0, 0, 0); if (e.of) { vset(e.of, 0, 0, 0); vset(e.ou, 0, 0, 0); } };
    const G = {
      W, me, seq: 0, ack: -1, acc: 0, pend: null, hist: new Float64Array(256).fill(NET_N0), rtt: 0.1, swapped: false, lastN: 0, corr: 0, nsnap: 0, k: -1,
      rate: [12, 9, 11], cost: 0, hold: 0
    };
    const rebase = m => {
      for (let i = 0; i < n; i++) { const c = cs[i], e = E[i]; vcopy(e.p, c.p); vcopy(e.f, c.f); vcopy(e.u, c.u); e.dead = c.demoT > 0; }
      vcopy(EB.p, B.p); EB.hid = B.hidden;
      if (!netDec(W, m.d)) return false;
      W.state = String(m.st || 'play'); W.stateT = +m.sT || 0; W.clock = +m.cl || 0; W.ot = !!m.ot; W.otT = +m.oT || 0; W.timeUp = !!m.tu; W.flip = !!m.fl; W.time = +m.tm || 0; W.tick = m.k | 0;
      if (Array.isArray(m.sc)) W.score = [m.sc[0] | 0, m.sc[1] | 0];
      B.hidden = !!m.bh;
      const a = Array.isArray(m.a) ? Math.floor(+m.a[mi]) : -1;
      if (a >= 0 && a <= G.seq) G.ack = a;
      let from = a >= 0 && a <= G.seq ? a + 1 : G.seq - clamp(Math.round(G.rtt * CFG.hz) + 4, 4, 72) + 1;
      if (from < 1) from = 1;
      if (G.seq - from + 1 > 90) from = G.seq - 89;
      const e0 = W.events.length;
      for (let s = from; s <= G.seq; s++) { netInDec(G.hist[s & 255], me.ctl); worldStep(W, NET_STEP); }
      W.events.length = e0;
      G.lastN = Math.max(0, G.seq - from + 1); G.nsnap++; G.k = W.tick;
      for (let i = 0; i < n; i++) {
        const c = cs[i], e = E[i];
        if (e.dead || c.demoT > 0) { zero(e); continue; }
        const dx = e.p.x - c.p.x, dy = e.p.y - c.p.y, dz = e.p.z - c.p.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (i === mi && d > G.corr) G.corr = d;
        if (d > 420 || vdot(e.f, c.f) < 0.3 || vdot(e.u, c.u) < 0.3) { zero(e); continue; }
        e.op.x += dx; e.op.y += dy; e.op.z += dz;
        e.of.x += e.f.x - c.f.x; e.of.y += e.f.y - c.f.y; e.of.z += e.f.z - c.f.z;
        e.ou.x += e.u.x - c.u.x; e.ou.y += e.u.y - c.u.y; e.ou.z += e.u.z - c.u.z;
      }
      if (EB.hid || B.hidden) zero(EB);
      else {
        const dx = EB.p.x - B.p.x, dy = EB.p.y - B.p.y, dz = EB.p.z - B.p.z;
        if (dx * dx + dy * dy + dz * dz > 700 * 700) zero(EB); else { EB.op.x += dx; EB.op.y += dy; EB.op.z += dz; }
      }
      return true;
    };
    G.snap = m => { if (m && typeof m.d === 'string' && (!G.pend || (m.k | 0) >= (G.pend.k | 0))) G.pend = m; };
    G.restore = () => {
      if (!G.swapped) return;
      for (let i = 0; i < n; i++) { const c = cs[i], e = E[i]; vcopy(c.p, e.bp); vcopy(c.f, e.bf); vcopy(c.u, e.bu); vcopy(c.l, e.bl); }
      vcopy(B.p, EB.bp);
      G.swapped = false;
    };
    G.frame = (dt, sample, keep) => {
      G.restore();
      if (G.pend && (G.cost < 3 || G.hold >= 1)) {
        const m = G.pend, t0 = typeof performance !== 'undefined' ? performance.now() : 0;
        G.pend = null; rebase(m); G.hold = 0;
        if (t0) G.cost = G.cost * 0.8 + (performance.now() - t0) * 0.2;
      } else if (G.pend) G.hold++;
      G.acc += dt;
      let k = 0;
      while (G.acc >= NET_STEP && k < 8) {
        G.acc -= NET_STEP; k++; G.seq++;
        const code = sample();
        G.hist[G.seq & 255] = code; netInDec(code, me.ctl);
        const e0 = W.events.length;
        worldStep(W, NET_STEP);
        let j = e0;
        for (let i = e0; i < W.events.length; i++) if (keep(W.events[i])) W.events[j++] = W.events[i];
        W.events.length = j;
      }
      if (k >= 8) G.acc = 0;
      const r = G.rate, kc = Math.exp(-dt * r[0]), ko = Math.exp(-dt * r[1]), kb = Math.exp(-dt * r[2]);
      for (let i = 0; i < n; i++) { const e = E[i], kk = i === mi ? kc : ko; vscale(e.op, kk); vscale(e.of, kk); vscale(e.ou, kk); }
      vscale(EB.op, kb);
      for (let i = 0; i < n; i++) {
        const c = cs[i], e = E[i];
        vcopy(e.bp, c.p); vcopy(e.bf, c.f); vcopy(e.bu, c.u); vcopy(e.bl, c.l);
        if (c.demoT > 0) continue;
        vadd(c.p, e.op, 1); vadd(c.f, e.of, 1); vadd(c.u, e.ou, 1); ortho(c);
      }
      vcopy(EB.bp, B.p); vadd(B.p, EB.op, 1);
      G.swapped = true;
      return k;
    };
    G.inputs = mid => {
      const a = Math.max(G.ack + 1, G.seq - 23, 1);
      if (a > G.seq) return null;
      const runs = [];
      let cur = G.hist[a & 255], cnt = 0;
      for (let s = a; s <= G.seq; s++) { const x = G.hist[s & 255]; if (x === cur) cnt++; else { runs.push(cnt, cur); cur = x; cnt = 1; } }
      runs.push(cnt, cur);
      return { t: 'i', m: mid, s: a, i: runs };
    };
    return G;
  }
  function netBot(c, on) {
    c.bot = !!on;
    c.ai = on ? c.ai || newAi() : null;
    if (on) c.ctl.jump = false;
  }


