        const fxPV = new THREE.Vector3();
        const fxPodium = (v, S, dt) => {
          const cmr = v.camera, win = uiEnd.win, L = W.cars.filter(c => c.team === win), mv = uiEnd.mvp && uiEnd.mvp.team === win ? uiEnd.mvp : L[0], O = mv ? [mv, ...L.filter(c => c !== mv)] : L, X = [0, -250, 250], Y = [0, 110, 110], A = [0, 0.4, -0.4];
          O.forEach((c, i) => { placeCar(c, X[i] || 0, Y[i] || 0, -Math.PI / 2 + (A[i] || 0)); c.boost = 0; });
          for (const c of W.cars) if (c.team !== win) { placeCar(c, 0, 4200 + c.slot * 300, 0); c.demoT = 1e9; }
          fxSC.t += dt;
          if (!S.pf) S.pf = cmr.fov;
          if (cmr.fov !== 46) { cmr.fov = 46; cmr.updateProjectionMatrix(); }
          const pd0 = [300, 300, 440, 580][O.length] || 580; cmr.position.set(Math.sin(fxSC.t * 0.25) * 30, -pd0, 70 + pd0 * 0.12); cmr.up.set(0, 0, 1); cmr.lookAt(0, 70, 40);
          v.cam.p.copy(cmr.position); S.snap = true;
          const pd = endEl.querySelector('.pdn'); if (!pd) return;
          if (pd.childElementCount !== O.length) pd.innerHTML = O.map(c => `<div class="p${c.team}">${c === uiEnd.mvp ? '<i class="pmv">MVP</i>' : ''}<b>${esc(label(c))}</b></div>`).join('');
          cmr.updateMatrixWorld();
          O.forEach((c, i) => { const d = pd.children[i]; if (!d) return; fxPV.set(c.p.x, c.p.y, c.p.z + 62).project(cmr); d.style.left = ((fxPV.x + 1) * 50).toFixed(2) + '%'; d.style.top = ((1 - fxPV.y) * 50).toFixed(2) + '%'; });
        };
        const fxShowCam = (v, dt) => {
          const cmr = v.camera, kind = ui === 'title' ? 'title' : ui === 'menu' && uiFar() ? 'team' : ui === 'load' ? 'load' : ui === 'menu' && uiScr === 'garage' ? 'garage' : 'main', o = uiCamSpot(kind);
          fxSC.t += dt;
          const sway = kind === 'load' || kind === 'team' ? 0 : Math.sin(fxSC.t * 0.23) * (kind === 'title' ? 60 : 22);
          cP.set(o[0] + sway, o[1] + sway * 0.4, o[2]); cL.set(o[3], o[4], o[5]);
          const snap = uiCamSnap || !fxSC.k || (fxSC.k !== kind && (kind === 'title' || kind === 'load' || fxSC.k === 'title' || fxSC.k === 'load'));
          uiCamSnap = false; fxSC.k = kind;
          if (snap) { fxSC.p.copy(cP); fxSC.l.copy(cL); fxSC.f = o[6]; }
          else if (kind === 'load') { cT.copy(fxSC.l).sub(fxSC.p).normalize(); fxSC.p.addScaledVector(cT, dt * 38); }
          else { const k = 1 - Math.exp(-3.2 * dt); fxSC.p.lerp(cP, k); fxSC.l.lerp(cL, k); fxSC.f += (o[6] - fxSC.f) * k; }
          cmr.position.copy(fxSC.p); cmr.up.set(0, 0, 1); cmr.lookAt(fxSC.l);
          if (Math.abs(cmr.fov - fxSC.f) > 0.01) { cmr.fov = fxSC.f; cmr.updateProjectionMatrix(); }
          v.cam.p.copy(cmr.position);
        };
        const cameraUpdate = (v, dt) => {
          const cam = v.cam, cmr = v.camera, me = v.car, S = fxCS[v.i];
          if (fxRp.on && fxRp.show) { fxRpCam(v, S, dt); return; }
          if (ui === 'menu' || ui === 'title' || ui === 'load' || ui === 'lobby' || ui === 'wait') { fxShowCam(v, dt); S.snap = true; return; }
          if (ui === 'end' && uiEnd.on && uiEnd.pod > 0) { fxPodium(v, S, dt); return; }
          if (S.pf) { cmr.fov = S.pf; S.pf = 0; cmr.updateProjectionMatrix(); }
          if (!me || (W.state === 'end' && W.stateT > 3)) {
            cam.orbit += dt * 0.05;
            const a = cam.orbit + v.i * Math.PI;
            cmr.position.set(Math.sin(a) * 3300, -Math.cos(a) * 4300, 1150);
            cmr.up.set(0, 0, 1); cmr.lookAt(0, 0, 120);
            cam.p.copy(cmr.position); S.snap = true;
            return;
          }
          const B = W.ball, P = me.p, l = me.l;
          if (!S.kc) S.kc = makeCSCam(Object.assign({ fov: CFG.cam.fov, dist: CFG.cam.dist, height: CFG.cam.height, angle: CFG.cam.angle, stiff: CFG.cam.stiff, trans: CFG.cam.trans }, CFG.camK));
          if (S.car !== me || S.snap) { S.car = me; S.snap = false; S.kc.reset(); }
          const I = S.kin || (S.kin = { set: {}, car: [0, 0, 0], F: [0, 0, 0], U: [0, 0, 0], R: [0, 0, 0], ball: [0, 0, 0], normal: [0, 0, 0], vel: [0, 0, 0] });
          const k3 = (o, x, y, z) => { o[0] = x; o[1] = z; o[2] = -y; return o; };
          k3(I.car, P.x, P.y, P.z); k3(I.F, me.f.x, me.f.y, me.f.z); k3(I.U, me.u.x, me.u.y, me.u.z); k3(I.R, -l.x, -l.y, -l.z);
          k3(I.ball, B.p.x, B.p.y, B.p.z); k3(I.normal, me.n.x, me.n.y, me.n.z); k3(I.vel, me.v.x, me.v.y, me.v.z);
          Object.assign(I.set, { fov: fxCam.fov, dist: fxCam.dist, height: fxCam.height, angle: fxCam.angle, stiff: fxCam.stiff, trans: fxCam.trans, swivel: fxCam.swivel, invert: CFG.cam.invert });
          I.dt = dt; I.ballCam = !!v.camBall && !B.hidden; I.onGround = me.onGround; I.sup = me.sup; I.aspect = cmr.aspect; I.lookX = v.lookX || 0; I.lookY = v.lookY || 0; I.rear = !!v.rear;
          const o = S.kc.step(I);
          cP.set(o.p[0], -o.p[2], o.p[1]); cL.set(o.dir[0], -o.dir[2], o.dir[1]); cU.set(o.up[0], -o.up[2], o.up[1]);
          cam.p.copy(cP); cam.look.copy(cL); cam.up.copy(cU); cam.dir.set(cL.x, cL.y, 0); if (cam.dir.lengthSq() < 1e-8) cam.dir.set(me.f.x, me.f.y, 0); cam.dir.normalize();
          if (Math.abs(cmr.fov - o.fov) > 0.001) { cmr.fov = o.fov; cmr.updateProjectionMatrix(); }
          fxApply(v, S, cP, cL, cU);
        };


