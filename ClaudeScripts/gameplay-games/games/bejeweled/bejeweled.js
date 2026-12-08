
(() => {
  'use strict';
  const C = Ameplay.colors;
  const TAU = Math.PI * 2;
  const font = (s, w = 800) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const easeOut = t => 1 - (1 - t) * (1 - t) * (1 - t);
  const easeBack = t => { const u = t - 1; return 1 + 2.70158 * u * u * u + 1.70158 * u * u; };
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const tint = (h, k) => { const t = k > 0 ? 255 : 0, a = Math.abs(k); return `rgb(${rgb(h).map(v => Math.round(v + (t - v) * a)).join(',')})`; };
  const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  const fmtN = v => v == null ? '—' : Number(v).toLocaleString('en-US');

  function sprite(w, h, dpr, draw) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr); draw(x, w, h);
    return c;
  }
  function sparkle(x, cx, cy, r, a = 1) {
    x.save(); x.globalAlpha *= a; x.fillStyle = '#fff'; x.beginPath();
    x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy); x.quadraticCurveTo(cx, cy, cx, cy + r);
    x.quadraticCurveTo(cx, cy, cx - r, cy); x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill(); x.restore();
  }
  function blobs(x, W, H, list) {
    for (const [bx, by, br, bc, a] of list) {
      const g = x.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, rgba(bc, a)); g.addColorStop(1, rgba(bc, 0));
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
  }

  function makeFx() {
    const parts = [], rings = [], texts = [], beams = [], zaps = [];
    let shake = 0;
    return {
      burst(x, y, color, n, sp = 240, size = 4, grav = 700, life = .7) {
        for (let i = 0; i < n && parts.length < 900; i++) {
          const a = Math.random() * TAU, v = sp * (.25 + Math.random() * .75);
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, s: size * (.6 + Math.random() * .8), c: color, t: 0, l: life * (.6 + Math.random() * .7), g: grav, st: Math.random() < .2 });
        }
      },
      ring(x, y, c, r = 40, l = .45, w = 6) { rings.push({ x, y, c, r, t: 0, l, w }); },
      beam(x, y, w, h, c, l = .4) { beams.push({ x, y, w, h, c, t: 0, l }); },
      zap(x1, y1, x2, y2, c, l = .35) { zaps.push({ x1, y1, x2, y2, c, t: 0, l }); },
      text(x, y, s, c, z = 28, l = 1.1) { texts.push({ x, y, s, c, z, t: 0, l }); },
      kick(v) { shake = Math.max(shake, v); },
      fade() { for (const t of texts) t.t = Math.max(t.t, t.l * .8); },
      shake(ctx, dt) { shake = Math.max(0, shake - dt * 28); if (shake > .1) ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake); },
      clear() { parts.length = rings.length = texts.length = beams.length = zaps.length = 0; shake = 0; },
      update(dt) {
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          if ((p.t += dt) >= p.l) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
          p.vy += p.g * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        }
        for (const L of [rings, texts, beams, zaps]) for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) >= L[i].l) L.splice(i, 1);
      },
      draw(ctx) {
        for (const b of beams) {
          const k = b.t / b.l, a = 1 - k;
          ctx.globalAlpha = a * .85; ctx.fillStyle = b.c;
          if (b.w >= b.h) {
            const h = b.h * (1 - k * .6);
            ctx.fillRect(b.x, b.y + (b.h - h) / 2, b.w, h); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(b.x, b.y + b.h / 2 - h * .2, b.w, h * .4);
          } else {
            const w = b.w * (1 - k * .6);
            ctx.fillRect(b.x + (b.w - w) / 2, b.y, w, b.h); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(b.x + b.w / 2 - w * .2, b.y, w * .4, b.h);
          }
        }
        ctx.lineCap = 'round';
        for (const z of zaps) {
          const k = z.t / z.l;
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = z.c; ctx.lineWidth = 3.5 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(z.x1, z.y1);
          for (let i = 1; i < 6; i++) { const f = i / 6; ctx.lineTo(lerp(z.x1, z.x2, f) + rand(-7, 7), lerp(z.y1, z.y2, f) + rand(-7, 7)); }
          ctx.lineTo(z.x2, z.y2); ctx.stroke();
        }
        for (const r of rings) {
          const k = r.t / r.l;
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = r.w * (1 - k) + .5;
          ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (.25 + .75 * easeOut(k)), 0, TAU); ctx.stroke();
        }
        for (const p of parts) {
          const a = 1 - p.t / p.l;
          ctx.globalAlpha = a;
          if (p.st) sparkle(ctx, p.x, p.y, p.s * 1.6);
          else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (.5 + .5 * a), 0, TAU); ctx.fill(); }
        }
        ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        for (const t of texts) {
          const k = t.t / t.l, sc = easeBack(Math.min(1, t.t / .2));
          ctx.globalAlpha = k > .65 ? (1 - k) / .35 : 1;
          ctx.save(); ctx.translate(t.x, t.y - 36 * easeOut(k)); ctx.scale(sc, sc);
          ctx.font = font(t.z, 900); ctx.lineWidth = t.z * .22; ctx.strokeStyle = 'rgba(35,18,70,.6)';
          ctx.strokeText(t.s, 0, 0); ctx.fillStyle = t.c; ctx.fillText(t.s, 0, 0); ctx.restore();
        }
        ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
      }
    };
  }

  const GN = 8;
  const GEM_COL = ['#ff3d5a', '#ff9a1f', '#ffd23a', '#2fd17a', '#3d8bff', '#b154ff'];
  const poly = (n, r, a0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + i * TAU / n) * r, Math.sin(a0 + i * TAU / n) * r]);
  const GEM_POLY = [
    [[-.68, -.86], [.68, -.86], [.86, -.68], [.86, .68], [.68, .86], [-.68, .86], [-.86, .68], [-.86, -.68]],
    poly(6, .96, -Math.PI / 2),
    [[0, -1], [.8, 0], [0, 1], [-.8, 0]],
    [[-.42, -.96], [.42, -.96], [.72, -.66], [.72, .66], [.42, .96], [-.42, .96], [-.72, .66], [-.72, -.66]],
    poly(12, .9, 0),
    [[0, -.95], [.96, .76], [-.96, .76]]
  ];
  const gemMk = (t, s = '') => ({ t, s, x: 0, y: 0, vy: 0, tw: 0, td: 1, fx: 0, fy: 0, die: -1, born: 0, sq: 0 });
  const gcol = m => m && m.s !== 'c' ? m.t : -1;
  function gemGroups(g) {
    const runs = [];
    for (let r = 0; r < GN; r++) for (let c = 0; c < GN;) {
      const t = gcol(g[r][c]); let e = c + 1;
      if (t >= 0) while (e < GN && gcol(g[r][e]) === t) e++;
      if (t >= 0 && e - c >= 3) { const cells = []; for (let k = c; k < e; k++) cells.push(r * GN + k); runs.push({ d: 'h', t, cells }); }
      c = e;
    }
    for (let c = 0; c < GN; c++) for (let r = 0; r < GN;) {
      const t = gcol(g[r][c]); let e = r + 1;
      if (t >= 0) while (e < GN && gcol(g[e][c]) === t) e++;
      if (t >= 0 && e - r >= 3) { const cells = []; for (let k = r; k < e; k++) cells.push(k * GN + c); runs.push({ d: 'v', t, cells }); }
      r = e;
    }
    const groups = [];
    for (const run of runs) {
      const hit = groups.filter(G => run.cells.some(k => G.set.has(k)));
      let G = hit[0];
      if (!G) { G = { t: run.t, set: new Set(), runs: [] }; groups.push(G); }
      for (const H of hit.slice(1)) { H.set.forEach(k => G.set.add(k)); G.runs.push(...H.runs); groups.splice(groups.indexOf(H), 1); }
      run.cells.forEach(k => G.set.add(k)); G.runs.push(run);
    }
    for (const G of groups) {
      const max = Math.max(...G.runs.map(r => r.cells.length)), hs = G.runs.filter(r => r.d === 'h'), vs = G.runs.filter(r => r.d === 'v');
      G.at = null;
      if (hs.length && vs.length) for (const h of hs) for (const k of h.cells) if (vs.some(v => v.cells.includes(k))) G.at = k;
      G.sp = max >= 5 ? 'c' : G.at != null ? 'b' : max === 4 ? G.runs.find(r => r.cells.length === 4).d : '';
    }
    return groups;
  }
  function gemSpot(G, prefer) {
    if (prefer) for (const k of prefer) if (G.set.has(k)) return k;
    if (G.at != null) return G.at;
    const run = G.runs.reduce((a, b) => b.cells.length > a.cells.length ? b : a);
    return run.cells[run.cells.length >> 1];
  }
  function gemCommon(g) {
    const n = Array(6).fill(0);
    for (const row of g) for (const m of row) if (gcol(m) >= 0) n[m.t]++;
    return n.indexOf(Math.max(...n));
  }
  function gemExpand(g, set, done = new Set()) {
    const acts = [], queue = [...set];
    while (queue.length) {
      const k = queue.pop(), r = k / GN | 0, c = k % GN, m = g[r][c];
      if (!m || !m.s || done.has(k)) continue;
      done.add(k);
      const add = [];
      if (m.s === 'h') for (let i = 0; i < GN; i++) add.push(r * GN + i);
      else if (m.s === 'v') for (let i = 0; i < GN; i++) add.push(i * GN + c);
      else if (m.s === 'b') { for (let a = r - 1; a <= r + 1; a++) for (let b = c - 1; b <= c + 1; b++) if (a >= 0 && a < GN && b >= 0 && b < GN) add.push(a * GN + b); }
      else { const t = gemCommon(g); for (let a = 0; a < GN; a++) for (let b = 0; b < GN; b++) if (gcol(g[a][b]) === t) add.push(a * GN + b); }
      acts.push({ k, s: m.s, t: m.t, cells: add });
      for (const a of add) if (!set.has(a)) { set.add(a); queue.push(a); }
    }
    return acts;
  }
  function gemCombo(g, a, b, rng = Math.random) {
    const A = g[a.r][a.c], B = g[b.r][b.c], ka = a.r * GN + a.c, kb = b.r * GN + b.c, set = new Set([ka, kb]), done = new Set([ka, kb]);
    const add = (r, c) => { if (r >= 0 && r < GN && c >= 0 && c < GN) set.add(r * GN + c); };
    if (A.s === 'c' && B.s === 'c') { for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) add(r, c); }
    else if (A.s === 'c' || B.s === 'c') {
      const o = A.s === 'c' ? B : A, ko = o === A ? ka : kb;
      for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
        const m = g[r][c];
        if (!m || m.s === 'c' || m.t !== o.t) continue;
        if (o.s && m !== o) m.s = o.s === 'b' ? 'b' : rng() < .5 ? 'h' : 'v';
        add(r, c);
      }
      if (o.s) done.delete(ko);
    } else {
      const s1 = A.s, s2 = B.s, { r, c } = a;
      if (s1 === 'b' && s2 === 'b') { for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) add(r + i, c + j); }
      else if (s1 === 'b' || s2 === 'b') { for (let d = -1; d <= 1; d++) for (let i = 0; i < GN; i++) { add(r + d, i); add(i, c + d); } }
      else for (let i = 0; i < GN; i++) { add(r, i); add(i, c); }
    }
    return { set, done };
  }
  function gemClear(g, set, creates) {
    for (const k of set) g[k / GN | 0][k % GN] = null;
    for (const cr of creates) { const m = gemMk(cr.t, cr.s); m.x = cr.k % GN; m.y = cr.k / GN | 0; m.born = 1; g[m.y][m.x] = m; }
  }
  function gemCollapse(g, nc, rng = Math.random) {
    for (let c = 0; c < GN; c++) {
      let w = GN - 1;
      for (let r = GN - 1; r >= 0; r--) if (g[r][c]) { if (w !== r) { g[w][c] = g[r][c]; g[r][c] = null; } w--; }
      const n = w + 1;
      for (let r = w; r >= 0; r--) { const m = gemMk(rng() * nc | 0); m.x = c; m.y = r - n - .2; g[r][c] = m; }
    }
  }
  function gemLineAt(g, r, c) {
    const t = gcol(g[r][c]);
    if (t < 0) return false;
    let n = 1;
    for (let i = c - 1; i >= 0 && gcol(g[r][i]) === t; i--) n++;
    for (let i = c + 1; i < GN && gcol(g[r][i]) === t; i++) n++;
    if (n >= 3) return true;
    n = 1;
    for (let i = r - 1; i >= 0 && gcol(g[i][c]) === t; i--) n++;
    for (let i = r + 1; i < GN && gcol(g[i][c]) === t; i++) n++;
    return n >= 3;
  }
  function gemFindMove(g) {
    for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const r2 = r + dr, c2 = c + dc;
      if (r2 >= GN || c2 >= GN) continue;
      const a = g[r][c], b = g[r2][c2];
      if (!a || !b) continue;
      if (a.s === 'c' || b.s === 'c' || (a.s && b.s)) return [r, c, r2, c2];
      g[r][c] = b; g[r2][c2] = a;
      const ok = gemLineAt(g, r, c) || gemLineAt(g, r2, c2);
      g[r][c] = a; g[r2][c2] = b;
      if (ok) return [r, c, r2, c2];
    }
    return null;
  }
  function gemNewBoard(nc, rng = Math.random) {
    let g;
    for (let tries = 0; tries < 200; tries++) {
      g = Array.from({ length: GN }, () => Array(GN).fill(null));
      for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
        let t;
        do t = rng() * nc | 0;
        while ((c >= 2 && g[r][c - 1].t === t && g[r][c - 2].t === t) || (r >= 2 && g[r - 1][c].t === t && g[r - 2][c].t === t));
        g[r][c] = gemMk(t); g[r][c].x = c; g[r][c].y = r;
      }
      if (gemFindMove(g)) break;
    }
    return g;
  }
  function gemShuffle(g, rng = Math.random) {
    const all = [];
    for (const row of g) for (const m of row) all.push(m);
    for (let tries = 0; tries < 300; tries++) {
      for (let i = all.length - 1; i > 0; i--) { const j = rng() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; }
      for (let i = 0; i < all.length; i++) g[i / GN | 0][i % GN] = all[i];
      if (!gemGroups(g).length && gemFindMove(g)) return true;
    }
    return false;
  }
  const gemLevel = L => ({ moves: L < 8 ? 20 : 18, target: L < 3 ? 500 + 1000 * L : 2800 + 400 * (L - 3), nc: L < 3 ? 5 : 6 });
  const GEM_PTS = 20, SPECIAL_PTS = { h: 60, v: 60, b: 100, c: 200 };

  function drawGem(x, s, t, k = 1) {
    const col = GEM_COL[t], P = GEM_POLY[t], cx = s / 2, cy = s / 2, rad = s * .4 * k, ik = .52, ioy = -rad * .06;
    const pt = (p, f = 1, oy = 0) => [cx + p[0] * rad * f, cy + p[1] * rad * f + oy];
    const path = (f, oy) => { x.beginPath(); P.forEach((p, i) => { const [a, b] = pt(p, f, oy); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); };
    x.save(); x.shadowColor = 'rgba(30,10,60,.45)'; x.shadowBlur = s * .08; x.shadowOffsetY = s * .05;
    path(1, 0); x.fillStyle = tint(col, -.3); x.fill(); x.restore();
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = pt(P[i]), [bx, by] = pt(P[(i + 1) % P.length]), [qx, qy] = pt(P[(i + 1) % P.length], ik, ioy), [px, py] = pt(P[i], ik, ioy);
      let nx = by - ay, ny = ax - bx;
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (nx * ((ax + bx) / 2 - cx) + ny * ((ay + by) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
      const light = -.55 * nx - .83 * ny;
      x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.lineTo(qx, qy); x.lineTo(px, py); x.closePath();
      x.fillStyle = tint(col, light > 0 ? light * .55 : light * .5); x.fill();
    }
    path(ik, ioy);
    const g = x.createLinearGradient(0, cy - rad * ik, 0, cy + rad * ik);
    g.addColorStop(0, tint(col, .5)); g.addColorStop(1, tint(col, .06));
    x.fillStyle = g; x.fill();
    x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 1; x.stroke();
    x.beginPath(); for (const p of P) { const [a, b] = pt(p), [c2, d] = pt(p, ik, ioy); x.moveTo(a, b); x.lineTo(c2, d); } x.stroke();
    path(1, 0); x.strokeStyle = tint(col, -.5); x.lineWidth = s * .025; x.lineJoin = 'round'; x.stroke();
    x.save(); path(1, 0); x.clip();
    const gg = x.createLinearGradient(0, cy - rad, 0, cy);
    gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gg; x.beginPath(); x.ellipse(cx - rad * .2, cy - rad * .5, rad * .75, rad * .38, -.35, 0, TAU); x.fill(); x.restore();
    sparkle(x, cx - rad * .42, cy - rad * .4, s * .075);
  }
  function drawGemSpecial(x, s, t, sp) {
    if (sp === 'b') {
      const c = s / 2, rg = x.createRadialGradient(c, c, s * .2, c, c, s * .5);
      rg.addColorStop(0, rgba('#ffffff', .9)); rg.addColorStop(.55, rgba(GEM_COL[t], .55)); rg.addColorStop(1, rgba(GEM_COL[t], 0));
      x.fillStyle = rg; x.fillRect(0, 0, s, s);
      drawGem(x, s, t, .84);
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = s * .05; x.setLineDash([s * .09, s * .06]);
      x.beginPath(); x.arc(c, c, s * .43, 0, TAU); x.stroke(); x.setLineDash([]);
      return;
    }
    drawGem(x, s, t);
    const P = GEM_POLY[t], rad = s * .4;
    x.save(); x.beginPath(); P.forEach((p, i) => { const a = s / 2 + p[0] * rad, b = s / 2 + p[1] * rad; i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.clip();
    x.fillStyle = 'rgba(255,255,255,.72)';
    for (let i = -1; i <= 1; i++) {
      const o = s / 2 + i * s * .16 - s * .035;
      if (sp === 'h') x.fillRect(0, o, s, s * .07); else x.fillRect(o, 0, s * .07, s);
    }
    x.restore();
    x.fillStyle = '#fff';
    const arrow = (ax, ay, dx, dy) => { x.beginPath(); x.moveTo(ax + dx * 6, ay + dy * 6); x.lineTo(ax - dy * 5, ay + dx * 5); x.lineTo(ax + dy * 5, ay - dx * 5); x.closePath(); x.fill(); };
    if (sp === 'h') { arrow(s * .06, s / 2, -1, 0); arrow(s * .94, s / 2, 1, 0); } else { arrow(s / 2, s * .06, 0, -1); arrow(s / 2, s * .94, 0, 1); }
  }
  function drawColorBomb(x, s) {
    const c = s / 2, r = s * .38;
    x.save(); x.shadowColor = 'rgba(30,10,60,.5)'; x.shadowBlur = s * .08; x.shadowOffsetY = s * .05;
    const g = x.createRadialGradient(c - r * .3, c - r * .35, r * .1, c, c, r);
    g.addColorStop(0, '#9a6a48'); g.addColorStop(.6, '#4f2c18'); g.addColorStop(1, '#2a140a');
    x.fillStyle = g; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill(); x.restore();
    for (let i = 0; i < 20; i++) {
      const a = i * 2.39996, d = r * (.15 + .7 * ((i * 7) % 20) / 20);
      x.save(); x.translate(c + Math.cos(a) * d, c + Math.sin(a) * d); x.rotate(a * 1.7);
      x.fillStyle = GEM_COL[i % 6]; x.beginPath(); x.roundRect(-s * .04, -s * .014, s * .08, s * .028, s * .014); x.fill(); x.restore();
    }
    const gg = x.createLinearGradient(0, c - r, 0, c);
    gg.addColorStop(0, 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gg; x.beginPath(); x.ellipse(c - r * .15, c - r * .5, r * .65, r * .32, -.3, 0, TAU); x.fill();
    sparkle(x, c - r * .45, c - r * .45, s * .08);
  }

  const CHAIN_WORDS = ['', '', 'Nice!', 'Great!', 'Super!', 'Amazing!', 'Incredible!'];
  Ameplay.register({
    id: 'gem-swap',
    title: 'Gem Swap',
    category: 'Puzzle',
    blurb: 'Swap gems to match three, build specials and beat each goal.',
    help: 'Drag a gem or click two neighbours to swap · <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> move the cursor · <kbd>Space</kbd> pick a gem, then an arrow to swap',
    better: 'high',
    format: v => fmtN(v),
    width: 640,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10h24l12 15-24 30L8 25z"/><path d="M8 25h48M24 10l-5 15 13 30 13-30-5-15" opacity=".45"/></svg>',
    mount(root, api) {
      const W = 560, H = 640, CS = 64, BX = 24, BY = 108, BW = CS * GN, POP_T = .22;
      const { canvas, ctx, toLocal } = api.canvas(W, H);
      const dpr = canvas.width / W, fx = makeFx();
      const spr = GEM_COL.map((_, t) => ({ '': sprite(CS, CS, dpr, x => drawGem(x, CS, t)), h: sprite(CS, CS, dpr, x => drawGemSpecial(x, CS, t, 'h')), v: sprite(CS, CS, dpr, x => drawGemSpecial(x, CS, t, 'v')), b: sprite(CS, CS, dpr, x => drawGemSpecial(x, CS, t, 'b')) }));
      const cbS = sprite(CS, CS, dpr, x => drawColorBomb(x, CS));
      const bg = sprite(W, H, dpr, x => {
        const g = x.createLinearGradient(0, 0, W * .5, H);
        g.addColorStop(0, '#ff7eb3'); g.addColorStop(.5, '#9b5cff'); g.addColorStop(1, '#4433c4');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        blobs(x, W, H, [[90, 90, 220, '#ffffff', .22], [500, 560, 260, '#62d6ff', .25], [480, 160, 160, '#ffd23a', .18]]);
        x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.roundRect(BX, 8, BW, 84, 20); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1.5; x.stroke();
        x.save(); x.shadowColor = 'rgba(30,10,80,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 8;
        x.fillStyle = 'rgba(40,16,90,.55)'; x.beginPath(); x.roundRect(BX - 8, BY - 8, BW + 16, BW + 16, 22); x.fill(); x.restore();
        for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
          x.fillStyle = (r + c) & 1 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.13)';
          x.beginPath(); x.roundRect(BX + c * CS + 2, BY + r * CS + 2, CS - 4, CS - 4, 10); x.fill();
        }
        x.font = font(11, 900); x.letterSpacing = '2px'; x.fillStyle = 'rgba(255,255,255,.75)';
        x.textAlign = 'left'; x.fillText('LEVEL', 44, 34); x.textAlign = 'right'; x.fillText('GOAL', BX + BW - 20, 34); x.letterSpacing = '0px';
      });

      let B = gemNewBoard(5), state = 'ready', level = 1, total = 0, lvl = 0, cfg = gemLevel(1), moves = cfg.moves, chain = 0;
      let sel = null, cur = { r: 3, c: 3 }, kb = false, idleT = 0, hint = null, pend = null, popT = 0, popSet = null, creates = [], bar = 0, time = 0, drag = null;
      const cx = c => BX + c * CS + CS / 2, cy = r => BY + r * CS + CS / 2;
      const inb = p => p.r >= 0 && p.r < GN && p.c >= 0 && p.c < GN;

      function swapCells(p, q, dur) {
        const a = B[p.r][p.c], b = B[q.r][q.c];
        B[p.r][p.c] = b; B[q.r][q.c] = a;
        for (const m of [a, b]) { m.fx = m.x; m.fy = m.y; m.tw = m.td = dur; }
      }
      function trySwap(p, q) {
        if (state !== 'idle' || !inb(p) || !inb(q) || Math.abs(p.r - q.r) + Math.abs(p.c - q.c) !== 1 || !B[p.r][p.c] || !B[q.r][q.c]) return false;
        pend = { p, q }; swapCells(p, q, .17); state = 'swap'; hint = null; idleT = 0; sel = null; api.sfx('tick');
        return true;
      }
      function afterSwap() {
        const { p, q } = pend, A = B[q.r][q.c], Bb = B[p.r][p.c];
        pend = null;
        if (A.s === 'c' || Bb.s === 'c' || (A.s && Bb.s)) {
          moves--; chain = 1; creates = [];
          const { set, done } = gemCombo(B, q, p);
          fx.text(W / 2, BY + BW / 2, 'Combo!', '#ffe066', 44, 1.2); fx.kick(8);
          startPop(set, done, A.s === 'c' ? q : Bb.s === 'c' ? p : null);
          return;
        }
        const gr = gemGroups(B);
        if (!gr.length) { swapCells(p, q, .18); state = 'back'; api.sfx('bad'); return; }
        moves--; chain = 1; clearGroups(gr, [q.r * GN + q.c, p.r * GN + p.c]);
      }
      function clearGroups(gr, prefer) {
        const set = new Set();
        creates = [];
        for (const G of gr) { G.set.forEach(k => set.add(k)); if (G.sp) creates.push({ k: gemSpot(G, prefer), t: G.t, s: G.sp }); }
        if (creates.length) api.sfx('good');
        startPop(set, new Set(), null);
      }
      function startPop(set, done, bombAt) {
        const acts = gemExpand(B, set, done);
        if (bombAt) for (const k of set) if (k !== bombAt.r * GN + bombAt.c) fx.zap(cx(bombAt.c), cy(bombAt.r), cx(k % GN), cy(k / GN | 0), '#fff');
        for (const a of acts) {
          const r = a.k / GN | 0, c = a.k % GN, col = a.s === 'c' ? '#ffffff' : GEM_COL[a.t];
          if (a.s === 'h') fx.beam(BX, cy(r) - CS * .32, BW, CS * .64, col);
          else if (a.s === 'v') fx.beam(cx(c) - CS * .32, BY, CS * .64, BW, col);
          else if (a.s === 'b') { fx.ring(cx(c), cy(r), '#fff', CS * 2, .5, 12); fx.ring(cx(c), cy(r), col, CS * 1.4, .4, 8); fx.kick(6); }
          else { for (const k of a.cells) fx.zap(cx(c), cy(r), cx(k % GN), cy(k / GN | 0), '#fff'); fx.kick(8); }
        }
        let n = 0, sx = 0, sy = 0;
        for (const k of set) {
          const r = k / GN | 0, c = k % GN, m = B[r][c];
          if (!m) continue;
          m.die = 0; n++; sx += cx(c); sy += cy(r);
          fx.burst(cx(c), cy(r), m.s === 'c' ? '#ffffff' : GEM_COL[m.t], 5, 280, 4.5, 700, .6);
        }
        const pts = n * GEM_PTS * Math.max(1, chain) + creates.reduce((s, cr) => s + SPECIAL_PTS[cr.s], 0);
        lvl += pts; total += pts; api.score(total);
        if (n) fx.text(sx / n, sy / n, '+' + pts, '#fff', Math.min(36, 22 + chain * 3), .9);
        if (chain >= 2) fx.text(W / 2, BY + BW / 2 - 40, CHAIN_WORDS[Math.min(chain, 6)], '#ffe066', 40, 1.1);
        api.sfx(acts.length ? 'hit' : 'pop');
        popSet = set; popT = POP_T; state = 'pop';
      }
      function finishPop() {
        const dead = new Set();
        for (const k of popSet) { const m = B[k / GN | 0][k % GN]; if (m && m.die >= 0) dead.add(k); }
        gemClear(B, dead, creates);
        for (const cr of creates) fx.ring(cx(cr.k % GN), cy(cr.k / GN | 0), '#fff', CS * .9, .4, 6);
        creates = []; popSet = null;
        gemCollapse(B, cfg.nc);
        state = 'fall';
      }
      function cascade() {
        const gr = gemGroups(B);
        if (gr.length) { chain++; clearGroups(gr, null); } else endTurn();
      }
      function endTurn() {
        chain = 0;
        if (lvl >= cfg.target) return levelDone();
        if (moves <= 0) return gameOver();
        if (!gemFindMove(B)) return reshuffle();
        state = 'idle'; idleT = 0; hint = null;
      }
      function reshuffle() {
        const old = new Map();
        for (const row of B) for (const m of row) old.set(m, [m.x, m.y]);
        if (!gemShuffle(B)) B = gemNewBoard(cfg.nc);
        for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) { const m = B[r][c], o = old.get(m) || [c, r - GN]; m.fx = o[0]; m.fy = o[1]; m.tw = m.td = .5; }
        fx.text(W / 2, BY + BW / 2, 'Shuffle!', '#fff', 40, 1.2); api.sfx('tick');
        state = 'back';
      }
      function levelDone() {
        state = 'done';
        const bonus = moves * 50 * level;
        total += bonus; api.score(total); api.sfx('win');
        fx.text(W / 2, BY + BW / 2, 'Goal reached!', '#ffe066', 44, 1.4);
        for (let i = 0; i < 6; i++) fx.burst(rand(80, W - 80), rand(BY + 60, BY + BW - 60), GEM_COL[i], 14, 340, 5, 500, 1.1);
        api.timeout(() => api.overlay({ kicker: 'Level ' + level + ' complete', title: 'Sweet!', stats: [['Level score', fmtN(lvl)], ['Moves left', moves + ' × ' + 50 * level], ['Total', fmtN(total)]], button: 'Next level', onAction: () => startLevel(level + 1) }), 900);
      }
      function gameOver() {
        state = 'over'; api.sfx('lose');
        const nb = api.submit(total);
        api.timeout(() => api.overlay({ kicker: nb ? 'New best!' : 'Out of moves', title: 'Game over', text: `You needed ${fmtN(cfg.target - lvl)} more points on level ${level}.`, stats: [['Score', fmtN(total)], ['Level', level], ['Best', fmtN(api.best)]], button: 'Play again', onAction: () => { total = 0; api.score(0); startLevel(1); } }), 700);
      }
      function startLevel(L) {
        level = L; cfg = gemLevel(L); moves = cfg.moves; lvl = 0; bar = 0; chain = 0; sel = null; hint = null; creates = []; popSet = null; fx.clear();
        B = gemNewBoard(cfg.nc);
        for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) { const m = B[r][c]; m.y = r - GN - 1 - c * .35; m.vy = 0; }
        state = 'fall';
      }

      canvas.addEventListener('pointerdown', e => {
        e.preventDefault();
        kb = false;
        const p = toLocal(e), q = { r: Math.floor((p.y - BY) / CS), c: Math.floor((p.x - BX) / CS) };
        if (!inb(q)) { sel = null; return; }
        if (sel && Math.abs(sel.r - q.r) + Math.abs(sel.c - q.c) === 1) { if (!trySwap(sel, q)) sel = q; return; }
        const was = !!sel && sel.r === q.r && sel.c === q.c;
        sel = q; drag = { ...q, x: p.x, y: p.y, was, id: e.pointerId };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {   }
        api.sfx('tap');
      });
      canvas.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const p = toLocal(e), dx = p.x - drag.x, dy = p.y - drag.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < CS * .3) return;
        const from = { r: drag.r, c: drag.c }, to = Math.abs(dx) > Math.abs(dy) ? { r: from.r, c: from.c + Math.sign(dx) } : { r: from.r + Math.sign(dy), c: from.c };
        drag = null;
        trySwap(from, to);
      });
      const endDrag = e => { if (drag && e.pointerId === drag.id) { if (drag.was) sel = null; drag = null; } };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      const DIRS = { ArrowUp: [-1, 0], KeyW: [-1, 0], ArrowDown: [1, 0], KeyS: [1, 0], ArrowLeft: [0, -1], KeyA: [0, -1], ArrowRight: [0, 1], KeyD: [0, 1] };
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
        const d = DIRS[e.code];
        if (d) {
          e.preventDefault(); kb = true;
          if (sel) { const q = { r: sel.r + d[0], c: sel.c + d[1] }, from = sel; if (inb(q)) { cur = q; if (!trySwap(from, q)) sel = null; } }
          else cur = { r: clamp(cur.r + d[0], 0, GN - 1), c: clamp(cur.c + d[1], 0, GN - 1) };
        } else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault(); kb = true;
          sel = sel ? null : { ...cur };
        }
      });

      function update(dt) {
        time += dt; fx.update(dt);
        bar += (Math.min(1, lvl / cfg.target) - bar) * Math.min(1, dt * 6);
        let moving = false;
        for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
          const m = B[r][c];
          if (!m) continue;
          if (m.tw > 0) {
            m.tw = Math.max(0, m.tw - dt);
            const k = easeOut(1 - m.tw / m.td);
            m.x = lerp(m.fx, c, k); m.y = lerp(m.fy, r, k); moving = true;
          } else if (m.y < r) {
            m.x = c; m.vy += 70 * dt; m.y += m.vy * dt;
            if (m.y >= r) { m.y = r; m.sq = Math.min(.16, m.vy * .01); m.vy = 0; }
            moving = true;
          } else { m.x = c; m.y = r; }
          if (m.sq > 0) m.sq = Math.max(0, m.sq - dt * 1.4);
          if (m.born > 0) m.born = Math.max(0, m.born - dt * 3.5);
          if (m.die >= 0) m.die += dt;
        }
        if (state === 'swap' && !moving) afterSwap();
        else if (state === 'back' && !moving) { state = 'idle'; idleT = 0; }
        else if (state === 'pop' && (popT -= dt) <= 0) finishPop();
        else if (state === 'fall' && !moving) cascade();
        else if (state === 'idle' && (idleT += dt) > 5 && !hint) hint = gemFindMove(B);
      }
      function hud() {
        ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = font(30, 900); ctx.fillText(level, 44, 70);
        ctx.textAlign = 'right'; ctx.font = font(20, 900); ctx.fillText(fmtN(lvl) + ' / ' + fmtN(cfg.target), BX + BW - 20, 68);
        const mx = W / 2, my = 44;
        const g = ctx.createLinearGradient(0, my - 28, 0, my + 28); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6dcff');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, 29, 0, TAU); ctx.fill();
        ctx.strokeStyle = moves <= 3 && state === 'idle' ? `rgba(239,79,79,${.6 + .4 * Math.sin(time * 8)})` : '#8f6cff'; ctx.lineWidth = 3; ctx.stroke();
        ctx.textAlign = 'center'; ctx.fillStyle = '#8a7bb8'; ctx.font = font(9, 900); ctx.fillText('MOVES', mx, my - 9);
        ctx.fillStyle = moves <= 3 ? C.bad : C.ink; ctx.font = font(24, 900); ctx.fillText(moves, mx, my + 16);
        ctx.fillStyle = 'rgba(30,10,70,.3)'; ctx.beginPath(); ctx.roundRect(44, 78, BW - 40, 8, 4); ctx.fill();
        if (bar > .005) {
          const bg2 = ctx.createLinearGradient(44, 0, 44 + BW - 40, 0); bg2.addColorStop(0, '#ffe066'); bg2.addColorStop(1, '#ff6fae');
          ctx.fillStyle = bg2; ctx.beginPath(); ctx.roundRect(44, 78, Math.max(8, (BW - 40) * bar), 8, 4); ctx.fill();
        }
      }
      function draw(dt) {
        ctx.save(); fx.shake(ctx, dt);
        ctx.drawImage(bg, 0, 0, W, H);
        hud();
        ctx.save(); ctx.beginPath(); ctx.rect(BX - 12, BY - 4, BW + 24, BW + 16); ctx.clip();
        if (hint && state === 'idle') {
          ctx.globalAlpha = .3 + .25 * Math.sin(time * 6); ctx.fillStyle = '#fff';
          for (const [r, c] of [[hint[0], hint[1]], [hint[2], hint[3]]]) { ctx.beginPath(); ctx.roundRect(BX + c * CS + 3, BY + r * CS + 3, CS - 6, CS - 6, 12); ctx.fill(); }
          ctx.globalAlpha = 1;
        }
        if (sel) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(BX + sel.c * CS + 3, BY + sel.r * CS + 3, CS - 6, CS - 6, 12); ctx.stroke(); }
        if (kb && !sel) { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.roundRect(BX + cur.c * CS + 3, BY + cur.r * CS + 3, CS - 6, CS - 6, 12); ctx.stroke(); ctx.setLineDash([]); }
        for (let r = 0; r < GN; r++) for (let c = 0; c < GN; c++) {
          const m = B[r][c];
          if (!m) continue;
          let sc = 1;
          if (m.die >= 0) { const k = Math.min(1, m.die / POP_T); sc = k < .3 ? 1 + k * .8 : 1.24 * (1 - (k - .3) / .7); }
          if (m.born > 0) sc *= easeBack(1 - m.born * .6);
          if (sel && sel.r === r && sel.c === c) sc *= 1.08 + .03 * Math.sin(time * 9);
          if (hint && state === 'idle' && ((hint[0] === r && hint[1] === c) || (hint[2] === r && hint[3] === c))) sc *= 1 + .06 * Math.sin(time * 10);
          if (m.s === 'b' || m.s === 'c') sc *= 1 + .04 * Math.sin(time * 6 + r + c);
          if (sc <= 0) continue;
          const w = CS * sc * (1 + m.sq), h = CS * sc * (1 - m.sq), x = BX + m.x * CS + CS / 2, y = BY + m.y * CS + CS / 2;
          const img = m.s === 'c' ? cbS : spr[m.t][m.s];
          ctx.drawImage(img, x - w / 2, y - h / 2 + CS * m.sq * .5, w, h);
          if (m.die >= 0) {
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, m.die / POP_T * 2);
            ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
            ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
        fx.draw(ctx);
        ctx.restore();
      }
      api.loop(dt => { update(dt); draw(dt); });
      api.overlay({ kicker: 'Puzzle', title: 'Bejeweled', text: 'Swap neighbouring gems to line up three or more. Match 4 for a line blast, an L or T for a bomb, 5 for a colour bomb. Reach the goal before you run out of moves.', button: 'Play', onAction: () => { total = 0; api.score(0); startLevel(1); } });
    }
  });
})();

