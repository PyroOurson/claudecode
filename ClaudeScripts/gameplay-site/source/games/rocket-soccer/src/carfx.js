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


