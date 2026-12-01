        let AC = null, master = null, fxRv = null, noiseB = null, bstG = null, bstF = null, fxBst2 = null, fxBst3 = null, windG = null, crowdG = null, crowdF = null, fxCr2 = null, fxTyG = null, fxSqG = null, fxSqF = null;
        const fxEngV = [], fxEngO = [], FX_CROWD = 0.032;
        function audio() {
          if (AC || dead) return;
          try {
            AC = new (window.AudioContext || window.webkitAudioContext)();
            const sr = AC.sampleRate, comp = AC.createDynamicsCompressor();
            comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.24; comp.connect(AC.destination);
            master = AC.createGain(); master.gain.value = 0; master.connect(comp);
            noiseB = AC.createBuffer(1, sr * 2, sr);
            const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            const ir = AC.createBuffer(2, Math.floor(sr * 2.4), sr);
            for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c), n = q.length, a = sr * 0.01; for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.6) * (i < a ? i / a : 1); }
            const cv = AC.createConvolver(), rg = AC.createGain(); cv.buffer = ir; rg.gain.value = 0.4; cv.connect(rg).connect(master);
            fxRv = AC.createGain(); fxRv.connect(cv);
            const loop = (type, f, q, g0) => { const s = AC.createBufferSource(); s.buffer = noiseB; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = AC.createGain(); g.gain.value = g0; s.connect(fl).connect(g).connect(master); s.start(0, Math.random() * 1.8); return [g, fl]; };
            for (let i = 0; i < 1; i++) {
              const o1 = AC.createOscillator(), o2 = AC.createOscillator(), o3 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), g2 = AC.createGain(), g3 = AC.createGain();
              o1.type = 'sawtooth'; o2.type = 'square'; o3.type = 'triangle'; o1.frequency.value = 44; o2.frequency.value = 22; o3.frequency.value = 176;
              f.type = 'lowpass'; f.Q.value = 2.4; f.frequency.value = 300; g.gain.value = 0; g2.gain.value = 0.3; g3.gain.value = 0;
              o1.connect(f); o2.connect(g2).connect(f); f.connect(g).connect(master); o3.connect(g3).connect(master);
              o1.start(); o2.start(); o3.start();
              fxEngV.push({ o1, o2, o3, f, g, g3, boost: false, sup: false });
            }
            for (let i = 0; i < 4; i++) {
              const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), pn = AC.createStereoPanner ? AC.createStereoPanner() : null;
              o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.Q.value = 2; f.frequency.value = 260; g.gain.value = 0;
              o1.connect(f); const g2 = AC.createGain(); g2.gain.value = 0.3; o2.connect(g2).connect(f); f.connect(g); if (pn) g.connect(pn).connect(master); else g.connect(master);
              o1.start(); o2.start();
              fxEngO.push({ o1, o2, f, g, pn });
            }
            [bstG, bstF] = loop('bandpass', 700, 0.75, 0); [fxBst2] = loop('lowpass', 260, 0.9, 0); [fxBst3] = loop('highpass', 4200, 0.5, 0); [windG] = loop('highpass', 2300, 0.6, 0);
            [crowdG, crowdF] = loop('bandpass', 500, 0.5, FX_CROWD); [fxCr2] = loop('bandpass', 1300, 0.8, 0); [fxTyG] = loop('lowpass', 420, 0.8, 0); [fxSqG, fxSqF] = loop('bandpass', 1900, 9, 0);
          } catch (e) { try { if (AC) AC.close(); } catch (er) { } AC = null; fxEngV.length = 0; fxEngO.length = 0; }
        }
        const fxRoute = (g, rv, pan) => {
          if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p).connect(master); } else g.connect(master);
          if (rv > 0 && fxRv) { const s = AC.createGain(); s.gain.value = rv; g.connect(s).connect(fxRv); }
        };
        const tone = (f, d, type, vol, f2, delay = 0, rv = 0.12, pan = 0) => {
          if (!AC || api.muted || !(vol > 0.0002)) return;
          const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
          o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
          o.connect(g); fxRoute(g, rv, pan); o.start(t); o.stop(t + d + 0.05);
        };
        const noise = (d, f, vol, type = 'lowpass', q = 1, f2 = 0, delay = 0, rv = 0.12, pan = 0, atk = 0) => {
          if (!AC || api.muted || !(vol > 0.0002)) return;
          const t = AC.currentTime + delay, s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain();
          s.buffer = noiseB; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
          if (atk) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); } else g.gain.setValueAtTime(vol, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + d);
          s.connect(fl).connect(g); fxRoute(g, rv, pan); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05);
        };
        const fxHorn = (notes, d, vol, delay = 0) => {
          if (!AC || api.muted) return;
          const t = AC.currentTime + delay, f = AC.createBiquadFilter(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain();
          f.type = 'lowpass'; f.Q.value = 1.3; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(2300, t + 0.14); f.frequency.linearRampToValueAtTime(1500, t + d);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.07); g.gain.setValueAtTime(vol, t + d - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
          lfo.frequency.value = 5.2; lg.gain.value = 2.2; lfo.connect(lg);
          for (const n of notes) for (const dn of [-6, 6]) { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = n; o.detune.value = dn; lg.connect(o.frequency); o.connect(f); o.start(t); o.stop(t + d + 0.05); }
          f.connect(g); fxRoute(g, 0.4, 0); lfo.start(t); lfo.stop(t + d + 0.05);
        };
        const fxBoom = (vol, len, br, pan) => {
          noise(len, 1800 * br + 500, vol * 0.7, 'lowpass', 0.7, 60, 0, 0.5, pan);
          noise(len * 0.45, 2600, vol * 0.2 * br, 'highpass', 0.6, 0, 0.01, 0.35, pan);
          tone(88, len * 0.75, 'sine', vol * 0.6, 27, 0, 0.2, pan);
          tone(52, len, 'sine', vol * 0.4, 22, 0.03, 0.1, pan);
        };
        const fxBallSnd = (v, a, pan) => {
          const s = clamp(v / 3000, 0.05, 1), m = 0.92 + Math.random() * 0.16;
          tone(140 + 80 * s, 0.16 + 0.18 * s, 'sine', (0.12 + 0.34 * s) * a, 46, 0, 0.18, pan);
          noise(0.05 + 0.05 * s, 1900 + 1800 * s, (0.07 + 0.3 * s) * a, 'bandpass', 0.9, 0, 0, 0.1, pan);
          tone(322 * m, 0.22 + 0.32 * s, 'sine', (0.012 + 0.05 * s) * a, 0, 0, 0.3, pan);
          tone(547 * m, 0.18 + 0.26 * s, 'sine', (0.006 + 0.032 * s) * a, 0, 0, 0.3, pan);
          tone(869 * m, 0.12 + 0.2 * s, 'triangle', 0.02 * s * a, 0, 0, 0.3, pan);
          if (s > 0.55) noise(0.45 + 0.45 * s, 900, (s - 0.45) * 0.55 * a, 'lowpass', 0.8, 70, 0, 0.45, pan);
        };
        const fxBounceSnd = (v, a, pan) => { const s = clamp(v / 3500, 0.03, 1); tone(118 + 40 * s, 0.13 + 0.1 * s, 'sine', 0.24 * s * a, 50, 0, 0.2, pan); noise(0.07, 500 + 900 * s, 0.16 * s * a, 'lowpass', 1, 0, 0, 0.15, pan); tone(250 * (0.95 + Math.random() * 0.1), 0.18, 'sine', 0.022 * s * a, 0, 0, 0.3, pan); };
        const fxBeep = go => {
          if (go) { tone(1318.5, 0.62, 'triangle', 0.1, 0, 0, 0.25); tone(1975.5, 0.5, 'sine', 0.04, 0, 0, 0.25); tone(659.3, 0.55, 'square', 0.016, 0, 0, 0.25); }
          else { tone(659.3, 0.2, 'triangle', 0.09, 0, 0, 0.2); tone(1318.5, 0.12, 'sine', 0.025, 0, 0, 0.2); }
        };
        const fxPadSnd = (big, a) => {
          if (big) { noise(0.34, 380, 0.11 * a, 'bandpass', 1.2, 2400); tone(523.3, 0.32, 'triangle', 0.05 * a, 1046.5); tone(784, 0.3, 'sine', 0.035 * a, 1568, 0.04); tone(1046.5, 0.36, 'sine', 0.025 * a, 2093, 0.08); }
          else { tone(1046.5, 0.07, 'sine', 0.05 * a, 1568); tone(1568, 0.09, 'triangle', 0.03 * a, 2093, 0.045); }
        };
        const fxOoh = () => { noise(1.7, 430, 0.075, 'bandpass', 1.4, 330, 0, 0.3, 0, 0.35); noise(1.5, 860, 0.04, 'bandpass', 1.6, 640, 0.05, 0.3, 0, 0.35); crowdSwell(0.12, 2, 0.4); };
        const att = p => { const c = views[0].camera.position; return clamp(1 - Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) / 9000, 0.1, 1); };
        const crowdSwell = (v, dur, br = 0.4) => {
          if (!AC) return;
          const t = AC.currentTime;
          for (const [g, lv, base] of [[crowdG, v, FX_CROWD], [fxCr2, v * br, 0]]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(Math.max(lv, g.gain.value), t + 0.3); g.gain.linearRampToValueAtTime(Math.max(base, lv * 0.65), t + dur * 0.55); g.gain.linearRampToValueAtTime(base, t + dur); }
        };
        const fxPan = p => { const c = views[0].camera, e = c.matrixWorld.elements, dx = p.x - c.position.x, dy = p.y - c.position.y, dz = p.z - c.position.z, l = Math.hypot(dx, dy, dz) || 1; return clamp((dx * e[0] + dy * e[1] + dz * e[2]) / l * 0.7, -0.7, 0.7); };


        const fxCS = views.map(() => ({ car: null, kc: null, kin: null, snap: true, rs: -1, rp: new THREE.Vector3(), rsm: 0, rft: 0, rpf: null, fov0: 0 }));
        const fxW = new THREE.Vector3(0, 0, 1), cU = new THREE.Vector3(), cT = new THREE.Vector3(), cA = new THREE.Vector3(), cP = new THREE.Vector3(), cL = new THREE.Vector3(), cR = new THREE.Vector3(), cn = v3(), fxPp = v3();
        const fxGoal = { on: false, p: new THREE.Vector3() };
        let fxNow = 0;
        const fxPush = (p, m) => { const d = sdf(p.x, p.y, p.z); if (d < m) { sdfN(p.x, p.y, p.z, cn); p.x += cn.x * (m - d); p.y += cn.y * (m - d); p.z += cn.z * (m - d); } };
        const fxApply = (v, S, P, L, U) => {
          const cmr = v.camera, sk = !saved.shake ? 0 : Math.min(1.5, shake + fxQuakeAt(P));
          cmr.position.copy(P); cT.copy(L);
          if (sk > 0.003) {
            const tt = fxNow, n1 = Math.sin(tt * 41 + 1.3) * 0.6 + Math.sin(tt * 73 + 0.4) * 0.4, n2 = Math.sin(tt * 37 + 2.1) * 0.6 + Math.sin(tt * 67 + 4.2) * 0.4, n3 = Math.sin(tt * 53 + 0.7) * 0.7 + Math.sin(tt * 29 + 2.9) * 0.3;
            cR.crossVectors(L, U); if (cR.lengthSq() < 1e-6) cR.set(1, 0, 0); cR.normalize();
            cmr.position.addScaledVector(U, n1 * sk * 24).addScaledVector(cR, n2 * sk * 24);
            cT.addScaledVector(U, n3 * sk * 0.016).addScaledVector(cR, n1 * sk * 0.012).normalize();
          }
          cmr.up.copy(U);
          cT.multiplyScalar(1000).add(cmr.position); cmr.lookAt(cT);
        };
        const fxSC = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 50, k: '', t: 0 };
