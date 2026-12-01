        const crM4 = new THREE.Matrix4(), crV1 = new THREE.Vector3(), crV2 = new THREE.Vector3(), crV3 = new THREE.Vector3();
        const crTC = [[0.3, 0.56, 1], [1, 0.56, 0.22]], crTH = [0, 0, 0];
        let crClock = 0;
        const crSteerMax = (s, c) => {
          if (!c || !c.length) return 0.4;
          if (s <= c[0][0]) return c[0][1];
          for (let i = 1; i < c.length; i++) if (s <= c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * (s - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
          return c[c.length - 1][1];
        };
        const carVisuals = (dt, t) => {
          const d = Math.min(Math.max(dt || 0, 0), 0.05);
          crClock += d;
          for (const cv of carVis) {
            const c = cv.car;
            if (!c) continue;
            if (cv.body !== c.body) crSetBody(cv, c.body);
            crSync(cv);
            const S = cv.s, alive = c.demoT <= 0;
            cv.g.visible = alive;
            cv.sh.visible = alive && !sun.castShadow && !!c.onGround;
            cv.tag.visible = alive && ui === 'play';
            if (!alive) { for (const f of cv.fl) f.g.visible = false; for (const tr of cv.trails) { tr.n = 0; tr.m.visible = false; } S.reset = true; S.bt = 0; continue; }
            const fx = c.f.x, fy = c.f.y, fz = c.f.z, lx = c.l.x, ly = c.l.y, lz = c.l.z, ux = c.u.x, uy = c.u.y, uz = c.u.z, vx = c.v.x, vy = c.v.y, vz = c.v.z;
            crV1.set(fx, fy, fz); crV2.set(lx, ly, lz); crV3.set(ux, uy, uz);
            crM4.makeBasis(crV1, crV2, crV3); crM4.setPosition(c.p.x, c.p.y, c.p.z);
            cv.g.matrix.copy(crM4); cv.g.matrixWorldNeedsUpdate = true;
            const tp = Math.hypot(c.p.x - S.px, c.p.y - S.py, c.p.z - S.pz) > Math.hypot(vx, vy, vz) * d * 1.5 + 120;
            if (S.reset || tp || d <= 0) {
              S.vx = vx; S.vy = vy; S.vz = vz; S.gr = c.onGround; S.vu = vx * ux + vy * uy + vz * uz;
              if (S.reset || tp) { S.z = S.zv = S.pi = S.pv = S.ro = S.rv = S.ap = S.apv = S.ar = S.arv = 0; S.sw.fill(0); for (const tr of cv.trails) tr.n = 0; }
              S.reset = false;
            }
            const id = d > 0 ? 1 / d : 0, ax = (vx - S.vx) * id, ay = (vy - S.vy) * id, az = (vz - S.vz) * id;
            S.vx = vx; S.vy = vy; S.vz = vz; S.px = c.p.x; S.py = c.p.y; S.pz = c.p.z;
            const gnd = c.onGround, aF = Math.max(-4000, Math.min(4000, ax * fx + ay * fy + az * fz)), aL = Math.max(-4000, Math.min(4000, ax * lx + ay * ly + az * lz));
            const yr = c.w ? c.w.x * ux + c.w.y * uy + c.w.z * uz : 0;
            const tP = gnd ? Math.max(-0.05, Math.min(0.06, -aF * 1.7e-5)) : 0, tR = gnd ? Math.max(-0.065, Math.min(0.065, aL * 1.3e-5 + (c.slide || 0) * Math.sign(yr) * 0.035)) : 0;
            S.pv += ((tP - S.pi) * 130 - S.pv * 13) * d; S.pi += S.pv * d;
            S.rv += ((tR - S.ro) * 130 - S.rv * 13) * d; S.ro += S.rv * d;
            const vu = vx * ux + vy * uy + vz * uz;
            if (gnd && !S.gr) S.zv -= Math.min(150, Math.max(0, -S.vu) * 0.1);
            if (!gnd && S.gr) S.zv += 22;
            S.gr = gnd; S.vu = vu;
            S.zv += (-S.z * 260 - S.zv * 15) * d; S.z = Math.max(-5, Math.min(3.5, S.z + S.zv * d));
            cv.bg.position.z = S.z; cv.bg.rotation.set(S.ro, S.pi, 0);
            if (cv.ant) {
              const tA = Math.max(-0.3, Math.min(0.3, -aF * 5e-5)) - Math.min(0.22, Math.hypot(vx, vy, vz) * 9e-5), tB = Math.max(-0.3, Math.min(0.3, aL * 5e-5));
              S.apv = (S.apv || 0) + ((tA - (S.ap || 0)) * 110 - (S.apv || 0) * 5) * d; S.ap = Math.max(-0.5, Math.min(0.5, (S.ap || 0) + S.apv * d));
              S.arv = (S.arv || 0) + ((tB - (S.ar || 0)) * 110 - (S.arv || 0) * 5) * d; S.ar = Math.max(-0.5, Math.min(0.5, (S.ar || 0) + S.arv * d));
              cv.ant.rotation.set(S.ar, S.ap, 0);
            }
            const th = c.ctl ? c.ctl.throttle || 0 : 0;
            if (gnd) S.ws = c.fs || 0; else S.ws += (th * 2300 - S.ws) * Math.min(1, d * (th ? 2.5 : 0.5));
            S.af = (S.af + S.ws * d / cv.rf) % TAU; S.ab = (S.ab + S.ws * d / cv.rb) % TAU;
            const as = Math.abs(c.fs || 0), sm = crSteerMax(as, CFG.steer), sl = c.slide || 0;
            S.sa += (-(c.ctl ? c.ctl.steer || 0 : 0) * (sm + (CFG.slideSteer ? crSteerMax(as, CFG.slideSteer) - sm : 0) * sl) - S.sa) * Math.min(1, d * 14);
            S.wd += ((gnd ? 0 : 3.2) - S.wd) * Math.min(1, d * (gnd ? 25 : 6));
            const sus = c.cfg && c.wz && c.wz.length === 4;
            for (let i = 0; i < cv.wheels.length; i++) {
              const wh = cv.wheels[i];
              wh.spin.rotation.y = wh.front ? S.af : S.ab; if (wh.front) wh.piv.rotation.z = S.sa;
              if (sus && i < 4) { const wd = c.cfg.wh[i], tg = Math.max(-6, Math.min(6, (wd.rest - wd.z + c.wz[i]) * 0.5)); S.sw[i] += (tg - S.sw[i]) * Math.min(1, d * (tg > S.sw[i] ? 34 : 13)); wh.piv.position.z = wh.z + S.sw[i]; }
              else wh.piv.position.z = wh.z - S.wd;
            }
            S.bt += ((c.boosting ? 1 : 0) - S.bt) * Math.min(1, d * (c.boosting ? 18 : 10));
            for (const f of cv.fl) {
              f.g.visible = true; f.o.visible = f.c.visible = S.bt > 0.04;
              const k = Math.max(S.bt, 0.09), r = f.r, q = 0.88 + Math.random() * 0.24, w = 0.55 + 0.45 * Math.min(1, k * 3);
              f.o.scale.set(r * k * (10.5 + Math.random() * 2.5), r * 1.7 * q * w, r * 1.7 * q * w);
              f.c.scale.set(r * k * (5.2 + Math.random() * 1.4), r * 0.62 * q * w, r * 0.62 * q * w);
              f.s.scale.setScalar(r * (0.8 + k * (6.5 + Math.random() * 2)));
            }
            if (c.boosting) {
              const BC = crBoostCol(c), fc = [BC.a, BC.b], bs = cv.bs || {};
              S.ea += d * 200; S.es += d * (bs.dense ? 110 : 95);
              while (S.ea >= 1) {
                S.ea -= 1;
                for (const f of cv.fl) {
                  const b = Math.random() * d, ex = c.p.x + fx * f.x + lx * f.y + ux * (f.z + S.z) - vx * b, ey = c.p.y + fy * f.x + ly * f.y + uy * (f.z + S.z) - vy * b, ez = c.p.z + fz * f.x + lz * f.y + uz * (f.z + S.z) - vz * b;
                  const cc = Math.random() < 0.35 ? fc[1] : fc[0], sp = 380 + Math.random() * 300;
                  fire.emit(ex + R() * 2.5, ey + R() * 2.5, ez + R() * 2.5, vx * 0.25 - fx * sp + R() * 70, vy * 0.25 - fy * sp + R() * 70, vz * 0.25 - fz * sp + R() * 70, 0.07 + Math.random() * 0.07, cc[0] * 0.6, cc[1] * 0.6, cc[2] * 0.6, f.r * 4.2, f.r * 1.6, 0, 3);
                  if (bs.sp && Math.random() < 0.18 * bs.sp) fire.emit(ex, ey, ez, vx * 0.4 - fx * 260 + R() * 160, vy * 0.4 - fy * 260 + R() * 160, vz * 0.4 - fz * 260 + R() * 160 + 60, 0.5 + Math.random() * 0.5, fc[1][0], fc[1][1], fc[1][2], f.r * 1.3, f.r * 0.2, -120, 1.2);
                }
              }
              while (S.es >= 1) {
                S.es -= 1;
                const sm = BC.smoke;
                if (!sm) continue;
                for (const f of cv.fl) {
                  const b = Math.random() * d, ex = c.p.x + fx * (f.x - 14) + lx * f.y + ux * f.z - vx * b, ey = c.p.y + fy * (f.x - 14) + ly * f.y + uy * f.z - vy * b, ez = c.p.z + fz * (f.x - 14) + lz * f.y + uz * f.z - vz * b;
                  smoke.emit(ex + R() * 3, ey + R() * 3, ez + R() * 3, vx * 0.02 - fx * 30 + R() * 10, vy * 0.02 - fy * 30 + R() * 10, vz * 0.02 - fz * 30 + R() * 10, 0.5 + Math.random() * 0.2, sm[0], sm[1], sm[2], f.r * (bs.dense ? 4.6 : 3.8), f.r * 2.6, -6, 3);
                }
              }
            } else S.ea = S.es = 0;
            const TS = cv.ts || crCat.trail[0], tc = TS.c || (TS.glow ? cv.pcol || crTC[cv.team] : crTC[cv.team]), [tx, ty, tz] = cv.tr, pv = !!c.prevTrail, tw = 4.5 * (TS.w || 1), tj = TS.j || 0;
            for (let k = 0; k < 2; k++) {
              const tr = cv.trails[k], sy = k ? -ty : ty, N = tr.N;
              tr.head = (tr.head + 1) % N;
              const h = tr.head, jx = tj ? R() * tj * 9 : 0, jz = tj ? R() * tj * 9 : 0;
              tr.hx[h] = c.p.x + fx * tx + lx * (sy + jx) + ux * (tz + jz); tr.hy[h] = c.p.y + fy * tx + ly * (sy + jx) + uy * (tz + jz); tr.hz[h] = c.p.z + fz * tx + lz * (sy + jx) + uz * (tz + jz); tr.ht[h] = crClock; tr.hs[h] = c.sup || pv ? 1 : 0;
              if (tr.n < N) tr.n++;
              let any = false;
              for (let i = 0; i < N; i++) {
                const j = (h - Math.min(i, tr.n - 1) + N) % N, a = pv ? Math.pow(1 - i / N, 1.5) * 0.6 : tr.hs[j] * Math.pow(Math.max(0, 1 - (crClock - tr.ht[j]) / 0.11), 1.5) * 0.9, w = tw * (1 - 0.6 * i / N), o = i * 12;
                const X = pv ? tr.hx[h] - fx * i * 14 + (tj ? R() * tj * 6 : 0) : tr.hx[j], Y = pv ? tr.hy[h] - fy * i * 14 + (tj ? R() * tj * 6 : 0) : tr.hy[j], Z = pv ? tr.hz[h] - fz * i * 14 : tr.hz[j];
                if (a > 0.01) any = true;
                tr.pos[o] = X + lx * w * 0.55 + ux * 2.4; tr.pos[o + 1] = Y + ly * w * 0.55 + uy * 2.4; tr.pos[o + 2] = Z + lz * w * 0.55 + uz * 2.4;
                tr.pos[o + 3] = X - lx * w * 0.55 + ux * 2.4; tr.pos[o + 4] = Y - ly * w * 0.55 + uy * 2.4; tr.pos[o + 5] = Z - lz * w * 0.55 + uz * 2.4;
                tr.pos[o + 6] = X + lx * w; tr.pos[o + 7] = Y + ly * w; tr.pos[o + 8] = Z + lz * w;
                tr.pos[o + 9] = X - lx * w; tr.pos[o + 10] = Y - ly * w; tr.pos[o + 11] = Z - lz * w;
                const cc = TS.rb ? crHue((i / N + crClock * 0.5) % 1, crTH) : tc;
                for (let q = 0; q < 12; q += 3) { const wk = q < 6 ? 0.4 : 0; tr.col[o + q] = a * (cc[0] + (1 - cc[0]) * wk); tr.col[o + q + 1] = a * (cc[1] + (1 - cc[1]) * wk); tr.col[o + q + 2] = a * (cc[2] + (1 - cc[2]) * wk); }
              }
              tr.m.visible = any;
              if (any) { tr.g.attributes.position.needsUpdate = true; tr.g.attributes.color.needsUpdate = true; }
            }
            cv.tag.position.set(c.p.x, c.p.y, c.p.z + cv.tz);
          }
        };

        let arLW = null, arL0 = 0, arL1 = 0;
        const arSunV = new THREE.Vector3(), arSunP = new THREE.Vector3(), arSunQ = new THREE.Vector3();
        const worldVisuals = (dt, t) => {
          arBallTick(dt, t);
          if (W !== arLW) { arLW = W; arL0 = W.score[0]; arL1 = W.score[1]; }
          else {
            if (W.score[0] > arL0) arGoalFlash(0);
            if (W.score[1] > arL1) arGoalFlash(1);
            arL0 = W.score[0]; arL1 = W.score[1];
          }
          arPadTick(dt, t);
          arFlashTick(dt);
          arCrowdTick(dt, t);
          arScrTick();
          if (views[0] && views[0].camera) { views[0].camera.getWorldDirection(arSunV); const k = clamp((arSunV.dot(arSunD) - 0.2) / 0.8, 0, 1); arSunH.material.opacity = 0.18 + 0.6 * k * k; arRays.material.opacity = 0.03 + 0.12 * k;
            const cam = views[0].camera; arSunP.copy(arSunD).multiplyScalar(50000).project(cam);
            const on = k > 0 && arSunP.z < 1 && Math.abs(arSunP.x) < 1.2 && Math.abs(arSunP.y) < 1.2 && !(typeof fxQ === 'object' && fxQ.lv >= 3), e = on ? Math.max(0.4, 1 - Math.hypot(arSunP.x, arSunP.y) * 0.45) : 0;
            for (const fl of arFlare) { fl.sp.visible = on; if (!on) continue; arSunQ.set(arSunP.x * (1 - fl.f), arSunP.y * (1 - fl.f), 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(1000).add(cam.position); fl.sp.position.copy(arSunQ); fl.sp.scale.set(fl.sz, fl.sz, 1); fl.sp.material.opacity = fl.o * e * k; }
          }
        };

        const fxVisuals = (dt, t) => {
          fxDebUpdate(dt); fxSk.update(dt); fire.update(dt); smoke.update(dt); fxSpark.update(dt); fxShkUpdate(dt); fxFlUpdate(dt);
          if (fxLt.t >= 0) { fxLt.t += dt; const k = fxLt.t / fxLt.d; if (k >= 1) { fxLt.t = -1; fxLight.intensity = 0; } else fxLight.intensity = fxLt.i * (1 - k) * (1 - k); }
          for (let i = fxQk.length - 1; i >= 0; i--) { fxQk[i].t += dt; if (fxQk[i].t >= fxQk[i].d) fxQk.splice(i, 1); }
          fxBoostFx(dt); fxWheelFx(dt);
        };
        const fxWheelFx = dt => {
          if (ui !== 'play' || W.state === 'menu' || dt <= 0 || fxQ.lv >= 3) return;
          for (let ci = 0; ci < W.cars.length; ci++) {
            const c = W.cars[ci];
            if (c.demoT > 0 || !c.onGround || !c.cfg || (fxRp.on && fxRp.show)) { fxSk.end(ci * 2); fxSk.end(ci * 2 + 1); continue; }
            const sp = vlen(c.v), slip = Math.abs(c.v.x * c.l.x + c.v.y * c.l.y + c.v.z * c.l.z), sl = c.slide || 0;
            const k = Math.max(sl > 0.2 ? clamp((slip - 150) / 600, 0, 1) * sl : 0, clamp((slip - 500) / 700, 0, 1), sp > 1250 ? 0.12 * clamp((sp - 1250) / 900, 0, 1) : 0);
            const mk = c.nw >= 3 && c.n.z > 0.97 && c.p.z < 40 ? Math.max(sl > 0.3 && sp > 350 ? 0.55 + 0.4 * sl : 0, clamp((slip - 800) / 800, 0, 1) * 0.7) : 0;
            for (let i = 2; i < 4; i++) {
              const kq = ci * 2 + i - 2;
              if (mk > 0) { const q = c.cfg.wh[i]; fxSk.add(kq, c.p.x + c.f.x * q.x + c.l.x * q.y, c.p.y + c.f.y * q.x + c.l.y * q.y, 1.4, mk * 0.6); } else fxSk.end(kq);
            }
            if (k <= 0) continue;
            for (let i = 2; i < 4; i++) {
              if (Math.random() > k * 34 * dt) continue;
              const q = c.cfg.wh[i], x = c.p.x + c.f.x * q.x + c.l.x * q.y - c.u.x * 14, y = c.p.y + c.f.y * q.x + c.l.y * q.y - c.u.y * 14, z = c.p.z + c.f.z * q.x + c.l.z * q.y - c.u.z * 14, g = 0.55 + Math.random() * 0.12;
              smoke.emit(x, y, z, c.v.x * 0.18 + R() * 40 + c.u.x * 60, c.v.y * 0.18 + R() * 40 + c.u.y * 60, c.v.z * 0.18 + R() * 40 + c.u.z * 60, 0.45 + Math.random() * 0.4, g, g, g * 0.92, 16 + 10 * k, 60 + 50 * k, -25, 2.6);
            }
          }
        };
        let fxWA = 0;
        const fxBoostFx = dt => {
          const c = views[0] && views[0].car;
          if (!c || c.demoT > 0 || ui !== 'play' || (fxRp.on && fxRp.show) || W.state === 'menu') return;
          const sp = vlen(c.v);
          if (!c.sup && sp < 1900) { fxWA = 0; return; }
          fxWA += dt * (c.sup ? 90 : 30) * clamp((sp - 1700) / 600, 0, 1);
          const cm = views[0].camera.position, ix = c.v.x / (sp || 1), iy = c.v.y / (sp || 1), iz = c.v.z / (sp || 1);
          while (fxWA >= 1) {
            fxWA -= 1;
            const d = fxDir(0, 0, 0, false), r = 140 + Math.random() * 260, ax = cm.x + ix * (260 + Math.random() * 500) + d.x * r, ay = cm.y + iy * (260 + Math.random() * 500) + d.y * r, az = cm.z + iz * 300 + d.z * r * 0.7;
            fxSpark.emit(ax, ay, az, c.v.x * 0.15 - ix * 1400, c.v.y * 0.15 - iy * 1400, c.v.z * 0.15 - iz * 1400, 0.16 + Math.random() * 0.08, 0.55, 0.62, 0.7, 1.4, 0.07, 0, 0);
          }
        };
        const visuals = (dt, t) => { carVisuals(dt, t); worldVisuals(dt, t); fxVisuals(dt, t); };


