        const STEP = 1 / CFG.hz;
        let acc = 0;
        const fxPace = { s: 1 / 60, b: 0, o: 0 };
        const fxPaceDt = dt => {
          const P = fxPace;
          if (!(dt > 0)) return dt;
          if (Math.abs(dt - P.s) > P.s * 0.35) { if (++P.o > 6) { P.s = dt; P.o = 0; P.b = 0; } P.b = 0; return dt; }
          P.o = 0; P.s += (dt - P.s) * 0.1;
          const o = P.s + clamp(P.b * 0.2, -0.002, 0.002);
          P.b = clamp(P.b + dt - o, -0.03, 0.03);
          return o;
        };
        const fxIp = { W: null, n: 0, pv: [], cu: [], bp: new Float64Array(3), bc: new Float64Array(3), on: false };
        const fxIpSnap = () => {
          if (fxIp.W !== W || fxIp.n !== W.cars.length) { fxIp.W = W; fxIp.n = W.cars.length; fxIp.pv.length = fxIp.cu.length = 0; for (let i = 0; i < fxIp.n; i++) { fxIp.pv.push(new Float64Array(12)); fxIp.cu.push(new Float64Array(12)); } fxIp.on = false; }
          for (let i = 0; i < fxIp.n; i++) { const c = W.cars[i], q = fxIp.pv[i]; q[0] = c.p.x; q[1] = c.p.y; q[2] = c.p.z; q[3] = c.f.x; q[4] = c.f.y; q[5] = c.f.z; q[6] = c.u.x; q[7] = c.u.y; q[8] = c.u.z; q[9] = c.l.x; q[10] = c.l.y; q[11] = c.l.z; }
          const B = W.ball; fxIp.bp[0] = B.p.x; fxIp.bp[1] = B.p.y; fxIp.bp[2] = B.p.z; fxIp.ok = true;
        };
        const fxIpApply = a => {
          if (!fxIp.ok || fxIp.W !== W || fxIp.n !== W.cars.length || fxIp.on || fxRp.on || online || ui !== 'play' || !(a > 0.001)) return;
          a = Math.min(a, 1); fxIp.on = true;
          for (let i = 0; i < fxIp.n; i++) {
            const c = W.cars[i], q = fxIp.pv[i], o = fxIp.cu[i];
            o[0] = c.p.x; o[1] = c.p.y; o[2] = c.p.z; o[3] = c.f.x; o[4] = c.f.y; o[5] = c.f.z; o[6] = c.u.x; o[7] = c.u.y; o[8] = c.u.z; o[9] = c.l.x; o[10] = c.l.y; o[11] = c.l.z;
            if (c.demoT > 0 || Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > 240) continue;
            const k = 1 - a;
            c.p.x = q[0] * k + o[0] * a; c.p.y = q[1] * k + o[1] * a; c.p.z = q[2] * k + o[2] * a;
            c.f.x = q[3] * k + o[3] * a; c.f.y = q[4] * k + o[4] * a; c.f.z = q[5] * k + o[5] * a;
            c.u.x = q[6] * k + o[6] * a; c.u.y = q[7] * k + o[7] * a; c.u.z = q[8] * k + o[8] * a;
            fxOrtho(c);
          }
          const B = W.ball, b = fxIp.bp, k = 1 - a; fxIp.bc[0] = B.p.x; fxIp.bc[1] = B.p.y; fxIp.bc[2] = B.p.z;
          fxIp.bj = Math.hypot(B.p.x - b[0], B.p.y - b[1], B.p.z - b[2]) < 240;
          if (fxIp.bj) { B.p.x = b[0] * k + B.p.x * a; B.p.y = b[1] * k + B.p.y * a; B.p.z = b[2] * k + B.p.z * a; }
        };
        const fxIpRestore = () => {
          if (!fxIp.on) return;
          fxIp.on = false;
          for (let i = 0; i < fxIp.n; i++) { const c = W.cars[i], o = fxIp.cu[i]; c.p.x = o[0]; c.p.y = o[1]; c.p.z = o[2]; c.f.x = o[3]; c.f.y = o[4]; c.f.z = o[5]; c.u.x = o[6]; c.u.y = o[7]; c.u.z = o[8]; c.l.x = o[9]; c.l.y = o[10]; c.l.z = o[11]; }
          const B = W.ball, b = fxIp.bc; B.p.x = b[0]; B.p.y = b[1]; B.p.z = b[2];
        };
        api.loop((dt, t) => {
          if (dead) return;
          fxQTick(dt);
          dt = fxPaceDt(dt) * uiDbgK;
          if (fxRp.on && (fxRp.W !== W || ui !== 'play')) fxRpAbort();
          if (!paused) {
            fxNow += dt;
            if (fxRp.on) fxRpTick(dt);
            else if (ui !== 'load') {
              if (online && online.role === 'guest' && online.G) guestFrame(dt);
              else {
                acc += dt;
                let n = 0;
                const host = online && online.role === 'host' && online.H && online.H.W === W && ui !== 'lobby';
                while (acc >= STEP && n < 8 && !fxRpWant()) {
                  if (ui === 'play') { const v = views[0]; if (v.car) { if (online && !(pz.hidden && uiOptEl.hidden)) uiNeutral(v.car.ctl); else readInput(v, v.car.ctl); } }
                  if (host) online.H.pre();
                  fxIpSnap(); worldStep(W, STEP); acc -= STEP; n++;
                }
                if (n >= 8) acc = 0;
                if (host) hostSend();
              }
              handleEvents();
            }
            fxIpApply(acc / STEP); visuals(dt, t / 1000); fxIpRestore();
            if (fxRp.on) fxRpPost(); else { fxRecord(); fxRpCheck(); }
          }
          fxIpApply(acc / STEP);
          cameraUpdate(views[0], paused ? 0 : dt);
          if (uiDbgCam) { const c = views[0].camera; c.position.set(uiDbgCam[0], uiDbgCam[1], uiDbgCam[2]); c.up.set(0, 0, 1); c.lookAt(uiDbgCam[3], uiDbgCam[4], uiDbgCam[5]); }
          if (shake > 0) shake = Math.max(0, shake - dt * 1.6);
          hudUpdate(dt);
          soundUpdate();
          renderViews();
          fxIpRestore();
        });

        let uiDbgCam = null, uiDbgK = 1;
        wrap.__rs = { cam: a => { uiDbgCam = a || null; }, slow: k => { uiDbgK = k > 0 ? k : 1; }, vcam: () => { const c = views[0].camera, d = c.getWorldDirection(new THREE.Vector3()); return [c.position.x, c.position.y, c.position.z, d.x, d.y, d.z, c.fov]; }, world: () => W, ui: () => ui, gar: () => ({ scr: uiScr, gc: uiGc, gf: uiGf, gi: uiGi, tier: uiTier(), pxp: saved.pxp, ld: saved.ld[saved.car], car: saved.car, rv: uiRvQ.length + (uiRvEl.hidden ? 0 : 1) }), thumb: (b, t, cos, v) => crThumb(b, t, Object.assign(crCosOf(null, t), cos || {}), v), icon: (k, id, t) => crIcon(k, id, t), fin: () => { if (ui === 'load') beginPlay(); if (ui === 'play') { W.state = 'end'; showEnd(false); } }, pass: (x, q) => { uiPassAdd(x); if (q) uiRvQ.length = 0; if (ui === 'menu') { renderMenu(); if (uiRvEl.hidden) uiRvShow(); } }, mode: () => mode, end: () => uiEnd, start: m => { if (ui === 'title' || ui === 'menu') startGame(m || 'cpu'); }, online: () => online && { role: online.role, id: online.id, mid: online.mid, ids: online.ids, left: online.left, votes: [...online.votes], seq: online.G ? online.G.seq : 0, ack: online.G ? online.G.ack : 0, n: online.G ? online.G.lastN : 0, corr: online.G ? online.G.corr : 0, nsnap: online.G ? online.G.nsnap : 0, L: online.L, pl: online.pl } };
        if (api.net && api.net.invite) { saved.play = 'online'; showMenu(); startOnline(); } else showTitle();
        return () => {
          uiRlLog(true);
          dead = true;
          try { if (AC) AC.close(); } catch (e) {   }
          AC = null;
          scene.traverse(o => { if (o.isMesh || o.isSprite || o.isPoints) {   } });
          for (const o of bin) { try { o.dispose(); } catch (e) {   } }
          bin.length = 0;
        };
      }
    }
  });

