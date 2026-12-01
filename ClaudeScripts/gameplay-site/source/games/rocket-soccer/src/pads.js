        const padVis = [];
        const arSwT = tex(128, 128, (g, tw) => {
          g.fillStyle = '#fff'; g.fillRect(0, 0, tw, tw); g.translate(64, 64);
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#fff2c0'); gr.addColorStop(0.75, '#e0a050'); gr.addColorStop(0.97, '#b86a20'); gr.addColorStop(1, '#ffffff');
          g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 63, 0, TAU); g.fill();
          g.lineCap = 'round';
          for (let k = 0; k < 3; k++) { g.beginPath(); for (let j = 0; j <= 40; j++) { const f = j / 40, a = k * TAU / 3 + f * 4.2, r = 8 + f * 52; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.strokeStyle = 'rgba(255,255,230,.55)'; g.lineWidth = 5; g.stroke(); g.strokeStyle = 'rgba(150,70,10,.35)'; g.lineWidth = 2; g.stroke(); }
          for (const r of [22, 40, 54]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.strokeStyle = 'rgba(160,80,10,.28)'; g.lineWidth = 2; g.stroke(); }
        });
        arSwT.center.set(0.5, 0.5);
        const arPadU = { t: { value: 0 } };
        const arGN = 'float arh2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat arn2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(arh2(i), arh2(i + vec2(1.0, 0.0)), f.x), mix(arh2(i + vec2(0.0, 1.0)), arh2(i + vec2(1.0, 1.0)), f.x), f.y); }\n';
        const arPadM = {
          base: own(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.5, envMap: arEnv, envMapIntensity: 0.7 })),
          glow: own(new THREE.MeshBasicMaterial({ map: arSwT, vertexColors: true, toneMapped: false })),
          dec: own(new THREE.MeshBasicMaterial({ map: glowT, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false })),
          flame: own(new THREE.ShaderMaterial({
            uniforms: arPadU, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
            vertexShader: 'varying vec2 vU;\nvarying vec3 vC;\nvarying vec3 vP;\nvoid main() {\n  vU = uv; vC = color; vP = position;\n  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n}',
            fragmentShader: 'uniform float t;\nvarying vec2 vU;\nvarying vec3 vC;\nvarying vec3 vP;\n' + arGN + 'void main() {\n  if (vC.r < 0.01) discard;\n  float s = vP.x * 0.031 + vP.y * 0.017;\n  float n = arn2(vec2(vU.x * 3.5 + s, vU.y * 2.2 - t * 2.4)) * 0.65 + arn2(vec2(vU.x * 8.0 - s, vU.y * 4.5 - t * 4.0)) * 0.35;\n  float e = smoothstep(0.0, 0.2, vU.x) * smoothstep(1.0, 0.8, vU.x);\n  float a = e * smoothstep(vU.y * 0.9, vU.y * 0.9 + 0.32, n) * (1.0 - vU.y) * smoothstep(0.0, 0.08, vU.y);\n  vec3 c = mix(vec3(1.0, 0.88, 0.5), vec3(1.0, 0.36, 0.04), smoothstep(0.0, 0.75, vU.y));\n  gl_FragColor = vec4(c * vC, a * 0.95);\n}'
          })),
          halo: own(new THREE.SpriteMaterial({ map: glowT, color: 0xffa030, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6, toneMapped: false })),
          orb: own(new THREE.ShaderMaterial({
            uniforms: arPadU,
            vertexShader: 'varying vec3 vN;\nvarying vec3 vV;\nvarying vec3 vO;\nvoid main() {\n  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);\n  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);\n  vO = normal;\n  vV = cameraPosition - wp.xyz;\n  gl_Position = projectionMatrix * viewMatrix * wp;\n}',
            fragmentShader: 'uniform float t;\nvarying vec3 vN;\nvarying vec3 vV;\nvarying vec3 vO;\nfloat arh3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat arn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(arh3(i), arh3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(arh3(i + vec3(0.0, 1.0, 0.0)), arh3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(arh3(i + vec3(0.0, 0.0, 1.0)), arh3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(arh3(i + vec3(0.0, 1.0, 1.0)), arh3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }\nvoid main() {\n  vec3 n = normalize(vN), v = normalize(vV), q = normalize(vO) * 2.4;\n  float f = 1.0 - abs(dot(n, v));\n  float m = arn3(q + vec3(0.0, 0.0, t * 0.4)) * 0.62 + arn3(q * 2.6 - vec3(t * 0.25)) * 0.38;\n  vec3 c = mix(vec3(0.62, 0.24, 0.03), vec3(1.0, 0.78, 0.22), smoothstep(0.28, 0.66, m));\n  c = mix(c, vec3(1.0, 0.96, 0.72), smoothstep(0.7, 0.92, m) * 0.85);\n  c += vec3(1.0, 0.5, 0.06) * pow(f, 2.0) * 0.85;\n  c += vec3(1.0) * pow(max(dot(reflect(-v, n), normalize(vec3(0.3, -0.4, 0.86))), 0.0), 28.0) * 0.55;\n  gl_FragColor = vec4(c * 1.3, 1.0);\n}'
          }))
        };
        const arPadC = { core: [1.6, 0.86, 0.26], ring: [1.25, 0.44, 0.05], slot: [1.45, 0.62, 0.1], lobe: [1.1, 0.58, 0.1], bar: [1.5, 0.7, 0.14], fill: [0.9, 0.38, 0.05], off: [0.07, 0.06, 0.055], dS: [0.5, 0.2, 0.03], dB: [0.7, 0.28, 0.04], on: [1, 1, 1] };
        const arPad = { hm: [], key: '', base: null, glow: null, dec: null, fl: null, orbs: null, gc: null, dc: null, fc: null };
        const arShp = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
        const arExt = (pts, d, bv) => new THREE.ExtrudeGeometry(arShp(pts), { depth: d, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, bv);
        const arY = (Lr, w) => { const o = [], rv = w / Math.sin(Math.PI / 3); for (let k = 0; k < 3; k++) { const a = k * TAU / 3, ux = Math.cos(a), uy = Math.sin(a); o.push([Math.cos(a - Math.PI / 3) * rv, Math.sin(a - Math.PI / 3) * rv]); for (let j = 0; j <= 8; j++) { const f = -Math.PI / 2 + Math.PI * j / 8, d = Lr - w; o.push([ux * d + (ux * Math.cos(f) - uy * Math.sin(f)) * w, uy * d + (uy * Math.cos(f) + ux * Math.sin(f)) * w]); } } return o; };
        const arTri = (Rt, r) => { const o = []; for (let k = 0; k < 3; k++) { const a = k * TAU / 3, cx = Math.cos(a) * (Rt - 2 * r), cy = Math.sin(a) * (Rt - 2 * r); for (let j = 0; j <= 6; j++) { const b = a - Math.PI / 3 + j / 6 * TAU / 3; o.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); } } return o; };
        const arUV0 = g => { const u = g.attributes.uv; if (u) for (let i = 0; i < u.count; i++) u.setXY(i, 0.02, 0.02); return g; };
        const arCurt = (pts, z0, hh, c) => {
          const pos = [], uv = [], col = [], idx = [], n = pts.length;
          pts.forEach(([x, y], i) => { pos.push(x, y, z0, x, y, z0 + hh); uv.push(i / (n - 1), 0, i / (n - 1), 1); col.push(...c, ...c); });
          for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
          return g;
        };
        const arArc = (cx, cy, r, a0, a1, n) => { const o = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
        const syncPads = () => {
          const key = W.pads.map(p => p.x + ',' + p.y + (p.big ? 'b' : 's')).join(';');
          if (key !== arPad.key) {
            for (const k of ['base', 'glow', 'dec', 'fl']) if (arPad[k]) { scene.remove(arPad[k]); arPad[k].geometry.dispose(); }
            if (arPad.orbs) scene.remove(arPad.orbs);
            for (const pv of padVis) if (pv.halo) scene.remove(pv.halo);
            padVis.length = 0; arPad.key = key;
            const bl = [], gl = [], dl = [], fl = [], nb = W.pads.filter(p => p.big).length;
            let gv = 0, dv = 0, fv = 0, bi = 0;
            for (const pd of W.pads) {
              const pv = { pk: 0, big: pd.big, on: null, n: -1, bars: [], g0: gv, g1: 0, d0: dv, d1: 0, f0: fv, f1: 0, cols: null, orb: -1, halo: null, k: 1 };
              const rot = pd.big ? Math.atan2(pd.y, pd.x) + Math.PI / 3 : 0, cr = Math.cos(rot), sr = Math.sin(rot);
              const T = g => g.rotateZ(rot).translate(pd.x, pd.y, 0), TP = ([x, y]) => [pd.x + x * cr - y * sr, pd.y + x * sr + y * cr];
              const parts = [], fls = [];
              if (pd.big) {
                bl.push(arCol(T(arExt(arTri(178, 52), 4, 3)), [0.3, 0.235, 0.14]), arCol(T(arExt(arTri(160, 44), 7, 2)), [0.05, 0.05, 0.056]), arCol(T(arExt(arY(150, 38), 4.5, 2)), [0.12, 0.125, 0.135]), arCol(T(arExt(arArc(0, 0, 60, 0, TAU, 32), 6, 1.5)), [0.36, 0.3, 0.2]));
                parts.push([arUV0(GX(new THREE.RingGeometry(44, 52, 36), 0, 0, 9.8)), 'ring'], [GX(new THREE.CircleGeometry(42, 28), 0, 0, 10), 'core']);
                for (let k = 0; k < 3; k++) {
                  const a = k * TAU / 3, ca = Math.cos(a), sa = Math.sin(a);
                  for (let j = 0; j < 4; j++) parts.push([arUV0(arBox(16, 44, 2, ca * (72 + j * 19), sa * (72 + j * 19), 8.4, a)), 'bar', j]);
                  fls.push(arCurt([-18, -6, 6, 18].map(q => TP([ca * 138 - sa * q, sa * 138 + ca * q])), 12, 60, arPadC.on));
                }
                fls.push(arCurt(arArc(0, 0, 44, 0, TAU, 14).map(TP), 16, 75, arPadC.on));
              } else {
                const lb = [[-47, -20], [-47, 20], [47, -20], [47, 20]], hx = arArc(0, 0, 42, Math.PI / 6, Math.PI / 6 + TAU, 6).map(([x, y]) => [x * 1.12, y * 0.92]);
                bl.push(arCol(T(arExt(hx, 3, 2)), [0.36, 0.27, 0.13]), arCol(T(arExt(arArc(0, 0, 33, 0, TAU, 28), 5, 1.5)), [0.3, 0.22, 0.1]), ...lb.map(([x, y]) => arCol(T(arExt(arArc(x, y, 17, Math.PI / 6, Math.PI / 6 + TAU, 6), 4, 2)), [0.36, 0.27, 0.13])));
                parts.push([GX(new THREE.CircleGeometry(27, 24), 0, 0, 8.6), 'core'], [arUV0(GX(new THREE.RingGeometry(28, 32, 28), 0, 0, 8.5)), 'ring'], ...lb.map(([x, y]) => [arUV0(GX(new THREE.CircleGeometry(11.5, 6), x, y, 8.4)), 'lobe']));
                fls.push(arCurt(arArc(0, 0, 30, 0, TAU, 16).map(TP), 8, 20, arPadC.on));
              }
              const cols = [];
              for (const [g, kind, sg] of parts) { const n = arCol(T(g), arPadC[kind]); gl.push(n); if (kind === 'bar') pv.bars.push([gv, gv + n.attributes.position.count, sg]); gv += n.attributes.position.count; const c = arPadC[kind]; for (let q = 0; q < n.attributes.position.count; q++) cols.push(c[0], c[1], c[2]); }
              pv.g1 = gv; pv.cols = new Float32Array(cols);
              for (const g of fls) { const n = g.toNonIndexed(); g.dispose(); fl.push(n); fv += n.attributes.position.count; }
              pv.f1 = fv;
              const ds = pd.big ? 460 : 190;
              dl.push(arQuad([pd.x - ds / 2, pd.y - ds / 2, 1.5], [pd.x + ds / 2, pd.y - ds / 2, 1.5], [pd.x + ds / 2, pd.y + ds / 2, 1.5], [pd.x - ds / 2, pd.y + ds / 2, 1.5], null, pd.big ? arPadC.dB : arPadC.dS).toNonIndexed());
              dv += 6; pv.d1 = dv;
              if (pd.big) {
                pv.orb = bi++;
                pv.halo = new THREE.Sprite(arPad.hm[pv.orb] || (arPad.hm[pv.orb] = own(arPadM.halo.clone()))); pv.halo.scale.set(380, 380, 1); pv.halo.position.set(pd.x, pd.y, 100); pv.halo.renderOrder = 4; scene.add(pv.halo);
              }
              padVis.push(pv);
            }
            arPad.base = new THREE.Mesh(mergeG(bl), arPadM.base); arPad.base.receiveShadow = true;
            arPad.glow = new THREE.Mesh(mergeG(gl), arPadM.glow);
            arPad.dec = new THREE.Mesh(mergeG(dl), arPadM.dec); arPad.dec.renderOrder = 1;
            arPad.fl = new THREE.Mesh(mergeG(fl), arPadM.flame); arPad.fl.renderOrder = 6;
            arPad.gc = arPad.glow.geometry.attributes.color; arPad.dc = arPad.dec.geometry.attributes.color; arPad.fc = arPad.fl.geometry.attributes.color;
            arPad.orbs = new THREE.InstancedMesh(arPad.orbG || (arPad.orbG = own(new THREE.IcosahedronGeometry(40, 3))), arPadM.orb, Math.max(1, nb));
            arPad.orbs.instanceMatrix.setUsage(THREE.DynamicDrawUsage); arPad.orbs.frustumCulled = false;
            scene.add(arPad.base, arPad.glow, arPad.dec, arPad.fl, arPad.orbs);
          }
          for (const pv of padVis) pv.on = null;
        };
        const arM4 = new THREE.Matrix4(), arQ4 = new THREE.Quaternion(), arV3 = new THREE.Vector3(), arS3 = new THREE.Vector3(), arEu = new THREE.Euler();
        let arPadLT = 0;
        const arPadTick = (dt, t) => {
          if (!arPad.glow) return;
          const arNow = performance.now() / 1000, rd = Math.min(0.1, Math.max(0, arNow - (arPadLT || arNow))); arPadLT = arNow;
          arPadU.t.value = t % 1000;
          arSwT.rotation = -t * 1.6; arPadM.glow.color.setScalar(0.9 + 0.1 * Math.sin(t * 3.4));
          let dirty = false;
          for (let i = 0; i < padVis.length && i < W.pads.length; i++) {
            const pv = padVis[i], pd = W.pads[i], on = pd.t <= 0;
            if (on !== pv.on) {
              pv.on = on; dirty = true;
              const ga = arPad.gc.array, da = arPad.dc.array, fa = arPad.fc.array, oc = arPadC.off;
              for (let q = pv.g0, j = 0; q < pv.g1; q++, j += 3) { ga[q * 3] = on ? pv.cols[j] : oc[0]; ga[q * 3 + 1] = on ? pv.cols[j + 1] : oc[1]; ga[q * 3 + 2] = on ? pv.cols[j + 2] : oc[2]; }
              const dc = pv.big ? arPadC.dB : arPadC.dS;
              for (let q = pv.d0; q < pv.d1; q++) { da[q * 3] = on ? dc[0] : 0; da[q * 3 + 1] = on ? dc[1] : 0; da[q * 3 + 2] = on ? dc[2] : 0; }
              for (let q = pv.f0 * 3; q < pv.f1 * 3; q++) fa[q] = on ? 1 : 0;
              if (pv.big) pv.n = -1;
              if (!on && pv.on !== null) pv.pk = 1;
            }
            if (pv.big && !on) {
              const n = Math.floor(clamp(1 - pd.t / (pd.cd || 10), 0, 1) * 5);
              if (n !== pv.n) { pv.n = n; dirty = true; const ga = arPad.gc.array, fc = arPadC.fill, oc = arPadC.off; for (const [a0, a1, sg] of pv.bars) { const c = sg < n ? fc : oc; for (let q = a0; q < a1; q++) { ga[q * 3] = c[0]; ga[q * 3 + 1] = c[1]; ga[q * 3 + 2] = c[2]; } } }
            }
            if (pv.pk > 0) {
              pv.pk = Math.max(0, pv.pk - rd * 3.2); dirty = true;
              const da = arPad.dc.array, dc = pv.big ? arPadC.dB : arPadC.dS, f = pv.pk * pv.pk * 5;
              for (let q = pv.d0; q < pv.d1; q++) { da[q * 3] = dc[0] * f; da[q * 3 + 1] = dc[1] * f; da[q * 3 + 2] = dc[2] * f; }
            }
            if (pv.big) {
              pv.halo.visible = on || pv.pk > 0;
              if (!on && pv.pk > 0) { pv.halo.material.opacity = pv.pk * 0.9; const hs = 380 + (1 - pv.pk) * 520; pv.halo.scale.set(hs, hs, 1); }
              if (on) {
                pv.k = Math.min(1, pv.k + dt * 4);
                const z = 100 + Math.sin(t * 2.2 + i) * 6, sc = pv.k * (0.97 + 0.03 * Math.sin(t * 6 + i));
                arEu.set(t * 0.5, 0, t * 1.1 + i); arQ4.setFromEuler(arEu); arV3.set(pd.x, pd.y, z); arS3.set(sc, sc, sc);
                pv.halo.position.z = z; pv.halo.material.opacity = 0.5 + 0.1 * Math.sin(t * 5);
                pv.halo.scale.set(380 * pv.k, 380 * pv.k, 1);
              } else if (pv.pk > 0.55) { const e = (pv.pk - 0.55) / 0.45, sc = e * (1.5 - 0.5 * e); arEu.set(t * 0.5, 0, t * 1.1 + i); arQ4.setFromEuler(arEu); arV3.set(pd.x, pd.y, 100 + (1 - e) * 60); arS3.set(sc, sc, sc); pv.k = 0; }
              else { pv.k = 0; arV3.set(pd.x, pd.y, -500); arS3.set(0.001, 0.001, 0.001); }
              arM4.compose(arV3, arQ4, arS3); arPad.orbs.setMatrixAt(pv.orb, arM4);
            }
          }
          arPad.orbs.instanceMatrix.needsUpdate = true;
          if (dirty) { arPad.gc.needsUpdate = true; arPad.dc.needsUpdate = true; arPad.fc.needsUpdate = true; }
        };
