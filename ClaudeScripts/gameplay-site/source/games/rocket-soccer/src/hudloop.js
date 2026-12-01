        const uiTrHud = v => {
          const T = W.train, L = uiTrSpawns();
          if (!T) return;
          const key = [T.goals | 0, T.saves | 0, T.shotsTaken | 0, T.unlimited, T.shots, T.spawn, coarse].join('|');
          if (key === v.trKey) return;
          v.trKey = key;
          const tg = on => `<i class="${on ? 'on' : ''}">${on ? 'On' : 'Off'}</i>`;
          v.trn.innerHTML = `<div class="trp"><b>Free Play</b><span>Goals<em>${T.goals | 0}</em></span><span>Saves<em>${T.saves | 0}</em></span><span>Shots<em>${T.shotsTaken | 0}</em></span></div>${coarse ? '' : `<div class="trk"><div>${uiK('R')}Reset Ball</div><div>${uiK('T')}Reset Car</div><div>${uiK('G')}Shoot Ball At Me</div><div>${uiK('B')}Unlimited Boost ${tg(T.unlimited)}</div><div>${uiK('P')}Shot Practice ${tg(T.shots)}</div><div>${uiK('1 – ' + L.length)}Ball Spawn <i class="on">${esc(uiTrSN(T.spawn))}</i></div><div>${uiK('Esc', 'kb')}Free Play Menu</div></div>`}`;
        };
        const hudUpdate = dt => {
          uiPadTick(dt);
          for (const v of views) {
            if (v.banDur && !v.ban.hidden) { v.banT += dt; if (v.banT > v.banDur) v.ban.hidden = true; }
            if (v.qcCat >= 0) { v.qcT += dt; if (v.qcT > (v.qcCat === 4 ? 6 : 4) || ui !== 'play') uiQcClose(v); }
          }
          if (ui === 'menu' && uiScr === 'garage') {
            const k = Math.min(1, dt * 5), tz = uiGc === 'gx' ? 2.1 : 1, ta = uiGarAT + (uiGc === 'boost' || uiGc === 'trail' || (uiPv && (uiPv.k === 'boost' || uiPv.k === 'trail')) ? 2.5 : 0);
            uiGarA += (ta - uiGarA) * k; uiGarZ += (tz - uiGarZ) * k;
          } else if (ui !== 'menu') { uiGarA = uiGarAT = 0; uiGarZ = 1; }
          if (ui === 'end') uiEndTick(dt);
          if (ui === 'load') { uiLoadT += Math.min(dt, 0.1); if (uiLoadT > (mode === 'train' ? 1.1 : 1.6)) beginPlay(); }
          if (ui === 'play' && !paused) uiPT += Math.min(dt, 0.1);
          if (ui === 'play' && mode !== 'train' && W.state === 'play' && !W.ot && W.clock > 0 && W.clock <= 10) { const n = Math.ceil(W.clock); if (n !== uiCdN) { uiCdN = n; banner(String(n), '', null, 0.95); } } else if (uiCdN && (W.clock > 10 || W.state !== 'play')) uiCdN = 0;
          if (ui !== 'play' && ui !== 'end' && ui !== 'left') return;
          const tr = mode === 'train';
          const clk = W.ot ? '+' + mmss(W.otT) : mmss(Math.ceil(W.clock));
          const gm = ui === 'play' && !tr && W.state === 'countdown' && W.clock >= W.len - 0.01 && !W.ot;
          const B = W.ball, aw = saved.ifx.arw && ui === 'play' && !paused && !B.hidden && (W.state === 'play' || W.state === 'countdown') && !(fxRp.on && fxRp.show);
          for (const v of active()) {
            if (v.gmc && v.gmc.hidden === gm) v.gmc.hidden = !gm;
            if (v.barw) {
              let sh = false;
              if (aw) {
                const cm = v.camera; cm.updateMatrixWorld(); uiBV.set(B.p.x, B.p.y, B.p.z).project(cm);
                let x = uiBV.x, y = uiBV.y; const bh = uiBV.z > 1;
                if (bh) { x = -x; y = -Math.abs(y) - 1; }
                if (bh || Math.abs(x) > 0.98 || Math.abs(y) > 0.98) {
                  const m = Math.max(Math.abs(x), Math.abs(y)) || 1, k = 0.9 / m;
                  v.barw.style.left = ((x * k + 1) * 50).toFixed(2) + '%'; v.barw.style.top = ((1 - y * k) * 50).toFixed(2) + '%';
                  v.barw.style.transform = 'translate(-50%,-50%) rotate(' + (-Math.atan2(y, x)).toFixed(3) + 'rad)'; sh = true;
                }
              }
              if (v.barw.hidden === sh) v.barw.hidden = !sh;
            }
            const me = v.car, L = me ? me.team : 0, bo = me ? clamp(Math.floor(me.boost), 0, 100) : 0;
            if (tr) { if (!v.sb.hidden) v.sb.hidden = true; if (ui === 'play') uiTrHud(v); }
            else {
              const key = W.score[0] + '|' + W.score[1] + '|' + clk + '|' + L + '|' + W.ot + '|' + saved.ifx.tbm;
              if (key !== v.key) {
                v.key = key;
                v.sbL.className = 'sq c' + L; v.sbR.className = 'sq r c' + (1 - L); v.bd.classList.toggle('b', saved.ifx.tbm && L === 0); v.bd.classList.toggle('n', !saved.ifx.tbm);
                uiDig(v.sbLd, W.score[L]); uiDig(v.sbRd, W.score[1 - L]); uiDig(v.sbCd, clk);
                v.sbC.classList.toggle('ot', W.ot); v.sbC.classList.toggle('otn', W.ot && W.otT < 3);
              }
            }
            if (tr && v.key !== 'tr') { v.key = 'tr'; v.bd.classList.remove('b'); v.bd.classList.add('n'); }
            if (bo !== v.bkey) { if (bo - (v.bkey || 0) >= 8 && v.bkey !== undefined) { v.bd.classList.remove('pk'); void v.bd.offsetWidth; v.bd.classList.add('pk'); } v.bkey = bo; uiDig(v.bdNum, bo); uiBT(v, bo); v.bd.classList.toggle('full', bo >= 100); }
            if (me && !!me.boosting !== v.bbo) { v.bbo = !!me.boosting; v.bd.classList.toggle('on', v.bbo); }
            if (me) {
              const dm = me.demoT > 0 && me.demoT < 100 ? Math.ceil(me.demoT) : 0, sk = dm ? 'd' + dm : '';
              if (sk !== v.ssKey) {
                v.ssKey = sk; v.ss.className = 'ss' + (sk === 'tu' ? ' tu' : '');
                v.ss.innerHTML = dm ? `<b>Demolished</b><small>Respawn in ${dm}</small>` : sk ? '<small>0:00 · Ball must hit the ground</small>' : '';
              }
            }
          }
          if (uiTabOn) { uiTabT -= dt; if (uiTabT <= 0) { uiTabT = 0.25; uiTabRender(); } }
          const me = views[0].car;
          if (me && !tr) { const pts = me.st.score; if (pts !== lastPts) { lastPts = pts; api.score(pts); } }
          if (online && !online.left) { const pt = 'PING ' + (api.net.rtt || 0) + ' MS'; if (views[0].ping.textContent !== pt) views[0].ping.textContent = pt; }
        };
        let fxMissT = 0, fxSputT = 0;
        const soundUpdate = () => {
          if (!AC || !fxEngV.length) return;
          const t = AC.currentTime, on = (ui === 'play' || ui === 'end') && !paused && !api.muted, vs = views;
          master.gain.setTargetAtTime(api.muted || saved.mute ? 0 : (paused ? 0.3 : 0.85) * saved.vol / 85, t, 0.05);
          let bst = 0, sup = 0, wsp = 0, tyr = 0, sqq = 0, sqf = 0;
          for (let i = 0; i < 1; i++) {
            const E = fxEngV[i], v = vs[i], c = v && v.car;
            const live = !!(on && c && c.demoT <= 0 && W.state !== 'menu' && W.state !== 'end' && (!fxRp.on || fxRp.show));
            const sp = live ? vlen(c.v) : 0, th = live ? Math.abs(c.ctl.throttle || 0) : 0, b = live && c.boosting, ss = live && c.sup, gr = live && !c.onGround ? 0.82 : 1;
            E.o1.frequency.setTargetAtTime((44 + sp * 0.043 + th * 7 + (b ? 9 : 0)) * gr, t, 0.07);
            E.o2.frequency.setTargetAtTime((22 + sp * 0.0215 + th * 3.5) * gr, t, 0.07);
            E.o3.frequency.setTargetAtTime(176 + sp * 0.2 + th * 30, t, 0.09);
            E.f.frequency.setTargetAtTime(240 + sp * 0.42 + th * 260, t, 0.08);
            E.g.gain.setTargetAtTime(live ? 0.032 + sp / 2300 * 0.03 + th * 0.016 : 0, t, 0.09);
            E.g3.gain.setTargetAtTime(live ? sp / 2300 * 0.008 : 0, t, 0.12);
            if (b && !E.boost) { noise(0.3, 260, 0.16, 'lowpass', 0.9, 1900, 0, 0.12); noise(0.18, 2600, 0.05, 'bandpass', 0.8, 900, 0, 0.1); tone(70, 0.28, 'sine', 0.1, 140); }
            if (!b && E.boost) noise(0.35, 900, 0.05, 'bandpass', 0.7, 240, 0, 0.2);
            if (live && c.ctl.boost && c.boost <= 0 && t > fxSputT) { fxSputT = t + 0.16 + Math.random() * 0.1; noise(0.06, 1400, 0.05, 'bandpass', 1.4, 500); tone(95, 0.07, 'square', 0.02, 60); }
            if (ss && !E.sup) { noise(0.65, 500, 0.1, 'bandpass', 0.7, 3200, 0, 0.25); tone(320, 0.5, 'sine', 0.02, 960, 0, 0.2); }
            if (live && c.onGround) { tyr = clamp(sp / 2300, 0, 1); const lat = Math.abs(c.v.x * c.l.x + c.v.y * c.l.y + c.v.z * c.l.z); sqq = Math.max(c.slide > 0.3 && sp > 400 ? 0.5 + 0.5 * c.slide : 0, clamp((lat - 600) / 700, 0, 1)); sqf = sp; }
            E.boost = b; E.sup = ss;
            if (b) bst = live ? 0.55 + 0.45 * c.boostK : 1; if (ss) sup = 1; wsp = Math.max(wsp, sp);
          }
          const oth = [];
          if (on && W.state !== 'menu' && !fxRp.on) for (const c of W.cars) if (c !== (vs[0] && vs[0].car) && c.demoT <= 0) oth.push([Math.hypot(c.p.x - vs[0].camera.position.x, c.p.y - vs[0].camera.position.y, c.p.z - vs[0].camera.position.z), c]);
          oth.sort((a, b) => a[0] - b[0]);
          for (let i = 0; i < fxEngO.length; i++) {
            const E = fxEngO[i], q = oth[i], c = q && q[1], sp = c ? vlen(c.v) : 0, th = c ? Math.abs(c.ctl.throttle || 0) : 0, gr = c && !c.onGround ? 0.82 : 1;
            E.o1.frequency.setTargetAtTime((44 + sp * 0.043 + th * 7 + (c && c.boosting ? 9 : 0)) * gr * (1 + i * 0.015), t, 0.08);
            E.o2.frequency.setTargetAtTime((22 + sp * 0.0215 + th * 3.5) * gr * (1 + i * 0.015), t, 0.08);
            E.f.frequency.setTargetAtTime(200 + sp * 0.3 + th * 160, t, 0.1);
            E.g.gain.setTargetAtTime(c ? (0.012 + sp / 2300 * 0.016 + th * 0.006) * clamp(1.15 - q[0] / 5200, 0, 1) : 0, t, 0.1);
            if (E.pn && c) E.pn.pan.setTargetAtTime(fxPan(c.p), t, 0.08);
          }
          bstG.gain.setTargetAtTime(bst * 0.13, t, 0.035); fxBst2.gain.setTargetAtTime(bst * 0.17, t, 0.05); fxBst3.gain.setTargetAtTime(bst * 0.05, t, 0.04);
          bstF.frequency.setTargetAtTime(560 + wsp * 0.28, t, 0.1);
          fxTyG.gain.setTargetAtTime(tyr * 0.006, t, 0.08); fxSqG.gain.setTargetAtTime(sqq * 0.0045, t, 0.05); fxSqF.frequency.setTargetAtTime(1500 + sqf * 0.25, t, 0.1);
          windG.gain.setTargetAtTime(sup ? 0.05 : clamp((wsp - 1500) / 800, 0, 1) * 0.016, t, 0.12);
          crowdF.frequency.setTargetAtTime(470 + Math.sin(t * 0.37) * 55 + Math.sin(t * 1.13) * 25, t, 0.3);
          if (on && W.state === 'play' && !fxRp.on) {
            const B = W.ball, now = performance.now();
            if (Math.abs(B.p.y) > 4300 && Math.abs(B.p.x) < 1500 && B.p.z < 1000 && B.v.y * B.p.y > 0 && Math.abs(B.v.y) > 900 && now > fxMissT) { fxMissT = now + 4000; crowdSwell(0.13, 2.2, 0.5); }
          }
        };
