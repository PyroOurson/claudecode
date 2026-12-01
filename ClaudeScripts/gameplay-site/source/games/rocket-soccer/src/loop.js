        const fxBl = { on: !coarse && !!renderer.capabilities.isWebGL2, w: 0, h: 0, rt: [], sz: new THREE.Vector2() };
        if (fxBl.on) {
          const VS = 'varying vec2 vU;\nvoid main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
          const SM = (fs, u) => own(new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false }));
          fxBl.hi = SM('uniform sampler2D T;\nuniform vec2 px;\nvarying vec2 vU;\nvoid main() {\n  vec3 c = (texture2D(T, vU + px * vec2(-1.0, -1.0)).rgb + texture2D(T, vU + px * vec2(1.0, -1.0)).rgb + texture2D(T, vU + px * vec2(-1.0, 1.0)).rgb + texture2D(T, vU + px * vec2(1.0, 1.0)).rgb) * 0.25;\n  float l = max(c.r, max(c.g, c.b));\n  gl_FragColor = vec4(c * smoothstep(0.74, 1.0, l), 1.0);\n}', { T: { value: null }, px: { value: new THREE.Vector2() } });
          fxBl.bl = SM('uniform sampler2D T;\nuniform vec2 d;\nvarying vec2 vU;\nvoid main() {\n  vec3 c = texture2D(T, vU).rgb * 0.2270;\n  c += (texture2D(T, vU + d).rgb + texture2D(T, vU - d).rgb) * 0.1945;\n  c += (texture2D(T, vU + d * 2.0).rgb + texture2D(T, vU - d * 2.0).rgb) * 0.1216;\n  c += (texture2D(T, vU + d * 3.0).rgb + texture2D(T, vU - d * 3.0).rgb) * 0.0540;\n  c += (texture2D(T, vU + d * 4.0).rgb + texture2D(T, vU - d * 4.0).rgb) * 0.0162;\n  gl_FragColor = vec4(c, 1.0);\n}', { T: { value: null }, d: { value: new THREE.Vector2() } });
          fxBl.mix = SM('uniform sampler2D A;\nuniform sampler2D B;\nuniform sampler2D C;\nuniform float k;\nvarying vec2 vU;\nvoid main() {\n  vec3 c = texture2D(A, vU).rgb + (texture2D(B, vU).rgb * 0.55 + texture2D(C, vU).rgb * 0.75) * k;\n  float l = dot(c, vec3(0.299, 0.587, 0.114));\n  c = mix(vec3(l), c, 0.9);\n  gl_FragColor = vec4(c, 1.0);\n}', { A: { value: null }, B: { value: null }, C: { value: null }, k: { value: 0.5 } });
          fxBl.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fxBl.sc = new THREE.Scene();
          fxBl.q = new THREE.Mesh(own(new THREE.PlaneGeometry(2, 2)), fxBl.mix); fxBl.q.frustumCulled = false; fxBl.sc.add(fxBl.q);
        }
        const fxBlSize = (W2, H2) => {
          for (const r of fxBl.rt) r.dispose();
          const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false };
          const A = own(new THREE.WebGLMultisampleRenderTarget(W2, H2, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat }));
          A.samples = 4; A.texture.encoding = THREE.sRGBEncoding;
          const q = d => own(new THREE.WebGLRenderTarget(Math.max(1, Math.round(W2 / d)), Math.max(1, Math.round(H2 / d)), o));
          fxBl.rt = [A, q(4), q(4), q(8), q(8)]; fxBl.w = W2; fxBl.h = H2;
        };
        const fxQ = { on0: fxBl.on, lv: 0, s: 0, n: 0, v: new THREE.Vector2() };
        const fxQSet = lv => {
          fxQ.lv = lv; fxBl.on = fxQ.on0 && lv < 1;
          if (lv >= 2 && sun.castShadow) { sun.castShadow = false; scene.traverse(o => { if (o.isPointLight) o.visible = false; if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.needsUpdate = true; }); }
          if (lv >= 3) { renderer.getSize(fxQ.v); renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 0.6)); renderer.setSize(fxQ.v.x, fxQ.v.y, false); for (const m of arHeavy) m.visible = false; }
        };
        try { const g = renderer.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'), r = e ? String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; if (/swiftshader|llvmpipe|software|basic render/i.test(r)) fxQSet(3); } catch (e) {   }
        wrap.fxDbg = { scene, renderer, fxQ, fxQSet, fxBl, views };
        const fxQTick = dt => {
          if (fxQ.lv >= 3 || dt <= 0 || dt > 0.25 || ui !== 'play' || paused) return;
          fxQ.s += dt; fxQ.n++;
          if (fxQ.s < 2.5) return;
          const av = fxQ.s / fxQ.n; fxQ.s = 0; fxQ.n = 0;
          if (av > 1 / 42) fxQSet(fxQ.lv + 1);
        };
        const fxPass = (m, dst) => { fxBl.q.material = m; renderer.setRenderTarget(dst); renderer.render(fxBl.sc, fxBl.cam); };
        const renderViews = () => {
          const v = views[0], pr = renderer.getPixelRatio();
          fire.mat.uniforms.scale.value = smoke.mat.uniforms.scale.value = h * pr * 0.5 / Math.tan(v.camera.fov * Math.PI / 360);
          if (!fxBl.on) { renderer.render(scene, v.camera); return; }
          renderer.getDrawingBufferSize(fxBl.sz);
          if (fxBl.sz.x !== fxBl.w || fxBl.sz.y !== fxBl.h) fxBlSize(fxBl.sz.x, fxBl.sz.y);
          const [A, B1, T1, B2, T2] = fxBl.rt, hi = fxBl.hi.uniforms, bl = fxBl.bl.uniforms, mx = fxBl.mix.uniforms;
          renderer.setRenderTarget(A); renderer.render(scene, v.camera);
          hi.T.value = A.texture; hi.px.value.set(1 / A.width, 1 / A.height); fxPass(fxBl.hi, B1);
          bl.T.value = B1.texture; bl.d.value.set(1 / B1.width, 0); fxPass(fxBl.bl, T1);
          bl.T.value = T1.texture; bl.d.value.set(0, 1 / B1.height); fxPass(fxBl.bl, B1);
          bl.T.value = B1.texture; bl.d.value.set(2 / B1.width, 0); fxPass(fxBl.bl, T2);
          bl.T.value = T2.texture; bl.d.value.set(0, 1 / B2.height); fxPass(fxBl.bl, B2);
          mx.A.value = A.texture; mx.B.value = B1.texture; mx.C.value = B2.texture; fxPass(fxBl.mix, null);
        };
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

  Ameplay.covers[ID] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rsc-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6fe0"/><stop offset="1" stop-color="#8cc4ff"/></linearGradient><linearGradient id="rsc-pitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f9a3c"/><stop offset="1" stop-color="#2f7d2e"/></linearGradient><linearGradient id="rsc-crowd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22305a"/><stop offset="1" stop-color="#2f4378"/></linearGradient><radialGradient id="rsc-ball" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#c9d1dc"/><stop offset="1" stop-color="#7d8898"/></radialGradient><radialGradient id="rsc-gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".9"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient><linearGradient id="rsc-fl" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6c8"/><stop offset=".35" stop-color="#7fc4ff"/><stop offset="1" stop-color="#2f7bff" stop-opacity="0"/></linearGradient><linearGradient id="rsc-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f95ff"/><stop offset="1" stop-color="#1f5fd6"/></linearGradient><pattern id="rsc-hex" width="36" height="20.8" patternUnits="userSpaceOnUse"><path d="M0 10.4L6 0h12l6 10.4-6 10.4H6zM24 10.4h12" fill="none" stroke="#fff" stroke-width="1" opacity=".35"/></pattern><pattern id="rsc-net" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 5L5 0 10 5 5 10z" fill="none" stroke="#ffd2a0" stroke-width="1"/></pattern></defs>
<rect width="400" height="300" fill="url(#rsc-sky)"/>
<rect width="400" height="122" fill="url(#rsc-hex)"/>
<path d="M0 64Q200 20 400 64" fill="none" stroke="#fff" stroke-width="2" opacity=".45"/>
<circle cx="56" cy="34" r="20" fill="#fff" opacity=".3"/><circle cx="56" cy="34" r="9" fill="#fff" opacity=".85"/><circle cx="344" cy="34" r="20" fill="#fff" opacity=".3"/><circle cx="344" cy="34" r="9" fill="#fff" opacity=".85"/>
<rect x="0" y="80" width="400" height="34" fill="url(#rsc-crowd)"/>
<g fill="#ff9a3c" opacity=".8"><circle cx="12" cy="88" r="2"/><circle cx="40" cy="96" r="2"/><circle cx="70" cy="86" r="2"/><circle cx="98" cy="102" r="2"/><circle cx="128" cy="90" r="2"/><circle cx="262" cy="94" r="2"/><circle cx="294" cy="86" r="2"/><circle cx="322" cy="100" r="2"/><circle cx="352" cy="90" r="2"/><circle cx="384" cy="98" r="2"/></g>
<g fill="#8fb8ff" opacity=".8"><circle cx="26" cy="100" r="2"/><circle cx="56" cy="92" r="2"/><circle cx="84" cy="94" r="2"/><circle cx="114" cy="98" r="2"/><circle cx="142" cy="86" r="2"/><circle cx="250" cy="86" r="2"/><circle cx="278" cy="100" r="2"/><circle cx="308" cy="92" r="2"/><circle cx="338" cy="96" r="2"/><circle cx="368" cy="88" r="2"/></g>
<rect x="0" y="112" width="200" height="12" fill="#13306e"/><rect x="200" y="112" width="200" height="12" fill="#5a2a10"/>
<g fill="none" stroke-width="2.4" stroke-linejoin="round"><path d="M18 114l5 4-5 4M30 114l5 4-5 4M42 114l5 4-5 4" stroke="#7fb2ff"/><path d="M382 114l-5 4 5 4M370 114l-5 4 5 4M358 114l-5 4 5 4" stroke="#ffb15c"/></g>
<rect x="0" y="123" width="200" height="3" fill="#3f8cff"/><rect x="200" y="123" width="200" height="3" fill="#ff8a2a"/>
<polygon points="0,126 400,126 400,300 0,300" fill="url(#rsc-pitch)"/>
<polygon points="0,140 400,140 400,156 0,156" fill="#55b04e" opacity=".55"/><polygon points="0,176 400,176 400,200 0,200" fill="#55b04e" opacity=".55"/><polygon points="0,232 400,232 400,270 0,270" fill="#55b04e" opacity=".55"/>
<ellipse cx="200" cy="112" rx="74" ry="32" fill="url(#rsc-gl)"/>
<rect x="160" y="92" width="80" height="34" fill="#ff7a1a" opacity=".35"/><rect x="160" y="92" width="80" height="34" fill="url(#rsc-net)" opacity=".8"/><path d="M160 126V92h80v34" fill="none" stroke="#ffb35c" stroke-width="5" stroke-linejoin="round"/>
<path d="M0 136Q200 128 400 136" fill="none" stroke="#ffb15c" stroke-width="2.5" opacity=".8"/>
<ellipse cx="200" cy="250" rx="152" ry="40" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/><path d="M0 250H400" stroke="#fff" stroke-width="4" opacity=".7"/>
<g transform="translate(308 152) rotate(-6) scale(.34)"><path d="M-86-6L-90-34Q-92-46-80-50L-66-50-44-68 2-70 32-42 62-34Q86-28 88-14L86-4 30-6z" fill="#ff7a1a"/><path d="M-38-62L0-64 24-42-34-42z" fill="#1b2638"/><circle cx="-55" cy="0" r="26" fill="#1b1c22"/><circle cx="52" cy="3" r="22" fill="#1b1c22"/></g>
<ellipse cx="272" cy="226" rx="44" ry="9" fill="#123a12" opacity=".35"/>
<g transform="translate(266 132)"><circle r="44" fill="url(#rsc-ball)"/><path d="M-10-30l15-3 9 13-9 13-15-2-6-11z" fill="#4a5363"/><path d="M-40-4l13-7 9 11-7 13-13-2z" fill="#4a5363"/><path d="M17 15l15-4 7 13-11 11-13-4z" fill="#4a5363"/><path d="M-16 6l13-2 7 12-8 10-12-2-5-9z" fill="#4a5363"/><path d="M22-26l12 4 3 13-9 6-10-7z" fill="#4a5363"/><circle r="44" fill="none" stroke="#e9f6ff" stroke-width="3" opacity=".9"/><path d="M-30 30A44 44 0 0 0 38 22" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/><circle cx="-14" cy="-20" r="9" fill="#fff" opacity=".55"/></g>
<path d="M120 252L86 262 -6 306-6 270 96 236z" fill="url(#rsc-fl)" opacity=".95"/>
<circle cx="70" cy="262" r="6" fill="#bfe2ff" opacity=".9"/><circle cx="44" cy="276" r="5" fill="#7fc4ff" opacity=".8"/><circle cx="92" cy="272" r="4" fill="#fff"/><circle cx="24" cy="290" r="4" fill="#4f95ff" opacity=".7"/>
<path d="M160 156h-44M168 176h-62M176 138h-34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65"/>
<g transform="translate(176 232) rotate(-14)"><ellipse cx="0" cy="34" rx="98" ry="12" fill="#0d2a0c" opacity=".28"/><path d="M-86-6L-90-34Q-92-46-80-50L-66-50-44-68 2-70 32-42 62-34Q86-28 88-14L86-4 30-6z" fill="url(#rsc-body)"/><path d="M-70-50l-8-12 34-6 2 8z" fill="#14254a"/><path d="M-38-62L0-64 24-42-34-42z" fill="#16233a"/><path d="M-36-42h62l-2 4h-58z" fill="#0d1626"/><path d="M-90-26h118l34 8 24 2-2 6-56-6H-88z" fill="#fff" opacity=".9"/><path d="M-92-30h8v14h-8z" fill="#1b2638"/><path d="M80-24l8 4-2 6-8-3z" fill="#eaf4ff"/><path d="M-90-36h6v6h-6z" fill="#ff3d4a"/><path d="M-82-4a28 28 0 0 1 54 0z" fill="#0e1830"/><path d="M26-4a26 26 0 0 1 52 0z" fill="#0e1830"/><path d="M22-8Q30-40 54-36 78-32 86-8z" fill="url(#rsc-body)"/><path d="M28-10Q36-34 54-32 72-30 80-10" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/><circle cx="-55" cy="0" r="26" fill="#1b1c22"/><circle cx="-55" cy="0" r="14" fill="#d6dbe4"/><path d="M-55-14v28M-69 0h28M-65-10l20 20M-65 10l20-20" stroke="#8d96a6" stroke-width="3"/><circle cx="-55" cy="0" r="4" fill="#4a5363"/><circle cx="52" cy="3" r="22" fill="#1b1c22"/><circle cx="52" cy="3" r="12" fill="#d6dbe4"/><path d="M52-9v24M40 3h24M44-5l16 16M44 11l16-16" stroke="#8d96a6" stroke-width="3"/><circle cx="52" cy="3" r="3.5" fill="#4a5363"/></g>
</svg>`;
})();

