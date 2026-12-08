(() => {
  'use strict';

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const mkRng = seed => {
    let s = (seed >>> 0) || 1;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const TR = s => window.gpI18n ? gpI18n.t(s) : s;
  const TF = (s, o) => window.gpI18n ? gpI18n.t(s, o) : String(s).replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m);
  const pad2 = n => String(n).padStart(2, '0');
  const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + pad2(s % 60); };
  const fmtNum = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const svObj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const svBest = b => { const o = {}, s = svObj(b); for (const k of Object.keys(s)) { const v = s[k]; if (v && typeof v === 'object' && typeof v.score === 'number' && isFinite(v.score) && typeof v.acc === 'number' && isFinite(v.acc)) o[k] = v; } return o; };
  const SHARED = {
    get cal() { return clamp(+lsGet('gameplay:fnfosu:cal', 0) || 0, -300, 300); },
    set cal(v) { lsSet('gameplay:fnfosu:cal', clamp(Math.round(v), -300, 300)); },
    get vol() { const v = lsGet('gameplay:fnfosu:vol', .8); return clamp(typeof v === 'number' ? v : .8, 0, 1); },
    set vol(v) { lsSet('gameplay:fnfosu:vol', clamp(v, 0, 1)); }
  };

  const FORM = { a: [800, 1150, 2900], e: [420, 1750, 2600], i: [280, 2200, 2950], o: [460, 820, 2800], u: [330, 720, 2650] };
  const VOX = {
    bubba: { vow: ['a', 'o', 'a', 'e', 'o'], wave: 'sawtooth', fs: .9, vib: 4.6, vd: 16, pan: -.2, gain: 1 },
    ghoul: { vow: ['o', 'u', 'o', 'a', 'u'], wave: 'sawtooth', fs: .82, vib: 6.2, vd: 26, pan: -.15, gain: 1.05, breath: .22 },
    mirage: { vow: ['e', 'i', 'a', 'e', 'i'], wave: 'square', fs: 1.14, vib: 5.2, vd: 8, pan: -.1, gain: .85 },
    zig: { vow: ['e', 'a', 'i', 'o', 'a'], wave: 'sawtooth', fs: 1.06, vib: 5.6, vd: 14, pan: .2, gain: 1 }
  };

  function makeAudio(api, forceCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = forceCtx || new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    const master = ctx.createGain();
    comp.threshold.value = -15; comp.knee.value = 14; comp.ratio.value = 3.5; comp.attack.value = .005; comp.release.value = .2;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
    master.gain.value = .62;
    comp.connect(lim); lim.connect(master); master.connect(ctx.destination);
    let vol = SHARED.vol, lastMute = null;
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const pulses = {};
    const pulse = d => pulses[d] || (pulses[d] = (() => {
      const n = 40, re = new Float32Array(n), im = new Float32Array(n);
      for (let k = 1; k < n; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * d);
      return ctx.createPeriodicWave(re, im);
    })());
    const gn = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const fl = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; };
    const osc = (type, f, t, t1, wave) => {
      const o = ctx.createOscillator();
      if (wave) o.setPeriodicWave(wave); else o.type = type;
      o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t1);
      return o;
    };
    const noise = (t, dur) => { const s = ctx.createBufferSource(); s.buffer = nb; s.start(t, Math.random() * 1.5, dur); return s; };
    const env = (p, t, a, peak, d, sus, hold, r) => {
      const sv = Math.max(peak * sus, .0002), h = Math.max(hold, t + a + d);
      p.setValueAtTime(.0001, t); p.linearRampToValueAtTime(peak, t + a);
      p.exponentialRampToValueAtTime(sv, t + a + d);
      p.setValueAtTime(sv, h); p.exponentialRampToValueAtTime(.0001, h + r);
      return h + r;
    };
    const vib = (o, t, dur, rate, depth, delay) => {
      const l = ctx.createOscillator(), g = ctx.createGain();
      l.frequency.value = rate; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + (delay || 0)); g.gain.linearRampToValueAtTime(depth, t + (delay || 0) + .25);
      l.connect(g); g.connect(o.detune); l.start(t); l.stop(t + dur + .3);
    };

    const D = {
      k(t, v, d) {
        const o = osc('sine', 155, t, t + .4), g = gn(0);
        o.frequency.exponentialRampToValueAtTime(44, t + .12);
        g.gain.setValueAtTime(v * .95, t); g.gain.exponentialRampToValueAtTime(.001, t + .3);
        o.connect(g); g.connect(d);
        const n = noise(t, .02), f = fl('bandpass', 2600, 1), g2 = gn(0);
        g2.gain.setValueAtTime(v * .28, t); g2.gain.exponentialRampToValueAtTime(.001, t + .02);
        n.connect(f); f.connect(g2); g2.connect(d);
      },
      s(t, v, d) {
        const n = noise(t, .25), f = fl('highpass', 1400), g = gn(0);
        g.gain.setValueAtTime(v * .55, t); g.gain.exponentialRampToValueAtTime(.001, t + .2);
        n.connect(f); f.connect(g); g.connect(d);
        const o = osc('triangle', 210, t, t + .15), g2 = gn(0);
        o.frequency.exponentialRampToValueAtTime(140, t + .1);
        g2.gain.setValueAtTime(v * .38, t); g2.gain.exponentialRampToValueAtTime(.001, t + .12);
        o.connect(g2); g2.connect(d);
      },
      h(t, v, d) {
        const n = noise(t, .06), f = fl('highpass', 7500), g = gn(0);
        g.gain.setValueAtTime(v * .28, t); g.gain.exponentialRampToValueAtTime(.001, t + .045);
        n.connect(f); f.connect(g); g.connect(d);
      },
      o(t, v, d) {
        const n = noise(t, .4), f = fl('highpass', 6800), g = gn(0);
        g.gain.setValueAtTime(v * .24, t); g.gain.exponentialRampToValueAtTime(.001, t + .26);
        n.connect(f); f.connect(g); g.connect(d);
      },
      c(t, v, d) {
        for (let i = 0; i < 3; i++) {
          const n = noise(t + i * .011, .2), f = fl('bandpass', 1300, .9), g = gn(0), tt = t + i * .011;
          g.gain.setValueAtTime(v * .5, tt); g.gain.exponentialRampToValueAtTime(.001, tt + (i === 2 ? .16 : .02));
          n.connect(f); f.connect(g); g.connect(d);
        }
      },
      t(t, v, d) {
        const o = osc('sine', 190, t, t + .3), g = gn(0);
        o.frequency.exponentialRampToValueAtTime(105, t + .2);
        g.gain.setValueAtTime(v * .65, t); g.gain.exponentialRampToValueAtTime(.001, t + .24);
        o.connect(g); g.connect(d);
      },
      u(t, v, d) {
        const o = osc('sine', 280, t, t + .3), g = gn(0);
        o.frequency.exponentialRampToValueAtTime(150, t + .2);
        g.gain.setValueAtTime(v * .6, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
        o.connect(g); g.connect(d);
      },
      x(t, v, d) {
        const n = noise(t, 1.6), f = fl('highpass', 4800), g = gn(0);
        g.gain.setValueAtTime(v * .38, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.3);
        n.connect(f); f.connect(g); g.connect(d);
      },
      r(t, v, d) {
        const o = osc('square', 1700, t, t + .06), f = fl('bandpass', 1900, 3), g = gn(0);
        g.gain.setValueAtTime(v * .18, t); g.gain.exponentialRampToValueAtTime(.001, t + .04);
        o.connect(f); f.connect(g); g.connect(d);
      }
    };

    const BASS = {
      saw(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .08), o = osc('sawtooth', f0, t, end + .15), lp = fl('lowpass', 1400, 3), g = gn(0);
        lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(380, t + .16);
        env(g.gain, t, .005, v * .5, .08, .75, end - .03, .08);
        o.connect(lp); lp.connect(g); g.connect(d);
        const s = osc('sine', f0, t, end + .15), g2 = gn(0);
        env(g2.gain, t, .008, v * .55, .05, .9, end - .03, .08);
        s.connect(g2); g2.connect(d);
      },
      sq(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .08), o = osc('square', f0, t, end + .1), lp = fl('lowpass', 900, 1), g = gn(0);
        env(g.gain, t, .004, v * .36, .06, .7, end - .02, .06);
        o.connect(lp); lp.connect(g); g.connect(d);
        const s = osc('sine', f0, t, end + .1), g2 = gn(0);
        env(g2.gain, t, .006, v * .4, .05, .9, end - .02, .06);
        s.connect(g2); g2.connect(d);
      },
      pluck(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .08), o = osc('triangle', f0, t, end + .3), g = gn(0), o2 = osc('sawtooth', f0, t, end + .3), lp = fl('lowpass', 1200, 1), g2 = gn(0);
        env(g.gain, t, .004, v * .6, .25, .12, t + .25, .12);
        lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(260, t + .22);
        env(g2.gain, t, .004, v * .25, .2, .1, t + .22, .1);
        o.connect(g); g.connect(d); o2.connect(lp); lp.connect(g2); g2.connect(d);
      },
      sub(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .1), o = osc('sine', f0, t, end + .2), g = gn(0), sh = ctx.createWaveShaper();
        const c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 1.8); }
        sh.curve = c;
        env(g.gain, t, .02, v * .6, .1, .85, end - .05, .15);
        o.connect(sh); sh.connect(g); g.connect(d);
      }
    };

    const COMP = {
      pad(t, ns, dur, v, d) {
        const end = t + Math.max(dur, .1);
        ns.forEach(m => {
          const f0 = mtof(m);
          [-8, 8].forEach(c => {
            const o = osc('sawtooth', f0, t, end + .4), lp = fl('lowpass', 1500, .5), g = gn(0);
            o.detune.value = c;
            env(g.gain, t, .08, v * .09, .3, .7, end - .04, .3);
            o.connect(lp); lp.connect(g); g.connect(d);
          });
        });
      },
      stab(t, ns, dur, v, d) {
        const end = t + Math.min(Math.max(dur, .06), .36);
        ns.forEach(m => {
          const f0 = mtof(m), o = osc('sawtooth', f0, t, end + .2), o2 = osc('square', f0 * 1.003, t, end + .2), lp = fl('lowpass', 3000, 2), g = gn(0);
          lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(700, t + .2);
          env(g.gain, t, .004, v * .12, .1, .35, end - .02, .1);
          o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(d);
        });
      },
      pluck(t, ns, dur, v, d) {
        ns.forEach(m => {
          const f0 = mtof(m), o = osc('triangle', f0, t, t + .7), g = gn(0), o2 = osc('square', f0, t, t + .5), g2 = gn(0), lp = fl('lowpass', 2400, 1);
          env(g.gain, t, .004, v * .26, .35, .08, t + .3, .2);
          lp.frequency.setValueAtTime(3600, t); lp.frequency.exponentialRampToValueAtTime(500, t + .3);
          env(g2.gain, t, .003, v * .07, .15, .05, t + .15, .1);
          o.connect(g); g.connect(d); o2.connect(lp); lp.connect(g2); g2.connect(d);
        });
      },
      keys(t, ns, dur, v, d) {
        const end = t + Math.max(dur, .2);
        ns.forEach(m => {
          const f0 = mtof(m), car = osc('sine', f0, t, end + .6), mod = osc('sine', f0 * 2, t, end + .6), mg = gn(0), g = gn(0);
          mg.gain.setValueAtTime(f0 * 1.6, t); mg.gain.exponentialRampToValueAtTime(f0 * .08, t + .5);
          mod.connect(mg); mg.connect(car.frequency);
          env(g.gain, t, .004, v * .2, .9, .25, end, .35);
          car.connect(g); g.connect(d);
        });
      },
      organ(t, ns, dur, v, d) {
        const end = t + Math.max(dur, .1);
        ns.forEach(m => {
          const f0 = mtof(m);
          [1, 2, 3, 4].forEach((h, i) => {
            const o = osc('sine', f0 * h, t, end + .12), g = gn(0);
            env(g.gain, t, .012, v * .065 / (i + 1) * 2, .05, .9, end - .02, .1);
            o.connect(g); g.connect(d);
          });
        });
      },
      chip(t, ns, dur, v, d) {
        ns.forEach(m => {
          const f0 = mtof(m), o = osc('square', f0, t, t + .5, pulse(.25)), g = gn(0);
          env(g.gain, t, .003, v * .13, .12, .3, t + Math.min(dur, .3), .06);
          o.connect(g); g.connect(d);
        });
      },
      bell(t, ns, dur, v, d) {
        ns.forEach(m => {
          const f0 = mtof(m), o = osc('sine', f0, t, t + 1.4), o2 = osc('sine', f0 * 3.01, t, t + 1), g = gn(0), g2 = gn(0);
          env(g.gain, t, .003, v * .2, 1.1, .02, t + .5, .3);
          env(g2.gain, t, .002, v * .06, .4, .02, t + .2, .2);
          o.connect(g); g.connect(d); o2.connect(g2); g2.connect(d);
        });
      }
    };

    const LEAD = {
      sq(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .09), o = osc('square', f0, t, end + .1, pulse(.5)), lp = fl('lowpass', 4200, .7), g = gn(0);
        vib(o, t, dur, 5.5, 14, .22);
        env(g.gain, t, .006, v * .24, .06, .75, end - .02, .08);
        o.connect(lp); lp.connect(g); g.connect(d);
      },
      pulse(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .09), o = osc('square', f0, t, end + .1, pulse(.25)), g = gn(0);
        vib(o, t, dur, 5.8, 10, .2);
        env(g.gain, t, .004, v * .26, .05, .7, end - .02, .06);
        o.connect(g); g.connect(d);
      },
      saw(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .09), lp = fl('lowpass', 3600, 1.2), g = gn(0);
        lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(2200, t + .25);
        [-9, 9].forEach(c => { const o = osc('sawtooth', f0, t, end + .15); o.detune.value = c; vib(o, t, dur, 5.2, 12, .25); o.connect(lp); });
        env(g.gain, t, .008, v * .17, .08, .75, end - .03, .1);
        lp.connect(g); g.connect(d);
      },
      synth(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .09), lp = fl('lowpass', 3000, 1), g = gn(0);
        [-14, 0, 14].forEach(c => { const o = osc('sawtooth', f0, t, end + .2); o.detune.value = c; o.connect(lp); });
        lp.frequency.setValueAtTime(4800, t); lp.frequency.exponentialRampToValueAtTime(1800, t + .3);
        env(g.gain, t, .012, v * .15, .1, .7, end - .03, .15);
        lp.connect(g); g.connect(d);
      },
      bell(t, m, dur, v, d) {
        const f0 = mtof(m), o = osc('sine', f0, t, t + 1.6), o2 = osc('sine', f0 * 2.76, t, t + 1), o3 = osc('triangle', f0 * 2, t, t + 1), g = gn(0), g2 = gn(0), g3 = gn(0);
        env(g.gain, t, .003, v * .3, 1.2, .05, t + Math.max(dur * .7, .3), .3);
        env(g2.gain, t, .002, v * .05, .5, .02, t + .15, .2);
        env(g3.gain, t, .003, v * .1, .8, .05, t + .3, .2);
        o.connect(g); g.connect(d); o2.connect(g2); g2.connect(d); o3.connect(g3); g3.connect(d);
      },
      pluck(t, m, dur, v, d) {
        const f0 = mtof(m), o = osc('sawtooth', f0, t, t + .7), lp = fl('lowpass', 3000, 2), g = gn(0), o2 = osc('triangle', f0 * 2, t, t + .6), g2 = gn(0);
        lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(600, t + .35);
        env(g.gain, t, .003, v * .26, .4, .1, t + Math.max(.25, Math.min(dur, .6)), .2);
        env(g2.gain, t, .003, v * .1, .3, .05, t + .2, .1);
        o.connect(lp); lp.connect(g); g.connect(d); o2.connect(g2); g2.connect(d);
      },
      flute(t, m, dur, v, d) {
        const f0 = mtof(m), end = t + Math.max(dur, .1), o = osc('sine', f0, t, end + .15), o2 = osc('triangle', f0 * 2, t, end + .15), g = gn(0), g2 = gn(0);
        vib(o, t, dur, 5, 18, .3); vib(o2, t, dur, 5, 18, .3);
        env(g.gain, t, .04, v * .3, .08, .85, end - .03, .12);
        env(g2.gain, t, .04, v * .06, .08, .85, end - .03, .12);
        o.connect(g); g.connect(d); o2.connect(g2); g2.connect(d);
        const n = noise(t, Math.min(dur, .4) + .1), f = fl('bandpass', f0 * 2, 6), gg = gn(0);
        env(gg.gain, t, .03, v * .05, .1, .3, t + .2, .1);
        n.connect(f); f.connect(gg); gg.connect(d);
      }
    };

    function vox(t, m, dur, v, cfg, idx, d) {
      const f0 = mtof(m), vow = FORM[cfg.vow[idx % cfg.vow.length]], end = t + Math.max(dur, .09);
      const o = ctx.createOscillator(), out = ctx.createGain(), pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.type = cfg.wave;
      o.frequency.setValueAtTime(f0 * .94, t); o.frequency.exponentialRampToValueAtTime(f0, t + .045);
      if (cfg.vd) vib(o, t, dur, cfg.vib, cfg.vd, .18);
      env(out.gain, t, .018, v * cfg.gain, .05, .85, end - .03, .08);
      vow.forEach((f, i) => {
        const bp = fl('bandpass', f * cfg.fs, i === 0 ? 7 : 10), g = gn([3.2, 2, .9][i]);
        o.connect(bp); bp.connect(g); g.connect(out);
      });
      o.start(t); o.stop(end + .15);
      const n = noise(t, .04), hp = fl('highpass', 2800), ng = gn(0);
      ng.gain.setValueAtTime(v * .16, t); ng.gain.exponentialRampToValueAtTime(.001, t + .035);
      n.connect(hp); hp.connect(ng); ng.connect(out);
      if (cfg.breath) {
        const b = noise(t, dur + .1), bf = fl('bandpass', vow[1], 2), bg = gn(0);
        bg.gain.setValueAtTime(v * cfg.breath, t); bg.gain.linearRampToValueAtTime(0, end + .05);
        b.connect(bf); bf.connect(bg); bg.connect(out);
      }
      if (pn) { pn.pan.value = cfg.pan; out.connect(pn); pn.connect(d); } else out.connect(d);
    }

    const S = { timer: 0, sess: null, t0: 0, step: .125, rate: 1, evs: null, i: 0, song: null, o: null, ended: false, bus: null, ve: [0, 0] };
    const sfxBus = ctx.createGain();
    sfxBus.gain.value = .8; sfxBus.connect(comp);
    const mix = { d: .8, b: .9, c: .85, l: 1, x: .8 };

    function fire(e, t, s) {
      const bus = s.bus, st = s.step;
      if (e.k === 'd') { const f = D[e.n]; if (f) f(t, e.v * mix.d * (s.o.drums === false ? 0 : 1), bus.i); }
      else if (e.k === 'b') { if (s.o.bass !== false) BASS[e.i](t, e.m, e.d * st * .95, e.v * mix.b, bus.i); }
      else if (e.k === 'c') { if (s.o.comp !== false) COMP[e.i](t, e.n, e.d * st * .95, e.v * mix.c, bus.i); }
      else if (e.k === 'l') {
        const song = s.song;
        const dst = e.w === 'p' ? bus.p : e.w === 'o' ? bus.o : e.w === 'b' ? null : bus.m;
        const play = (b, who) => {
          if (song.vox) {
            const cfg = VOX[who === 'o' ? song.vox.o : song.vox.p];
            vox(t, e.m + (who === 'o' ? 0 : 0), e.d * st * .92, e.v * mix.l * .95, cfg, e.x, b);
            if (song.inst.dbl) LEAD[song.inst.dbl](t, e.m, e.d * st * .9, e.v * mix.l * .4, b);
          } else LEAD[e.i](t, e.m, e.d * st * .93, e.v * mix.l, b);
        };
        if (e.w === 'b') { play(bus.o, 'o'); play(bus.p, 'p'); }
        else play(dst, e.w);
      }
    }

    function sched() {
      const s = S;
      if (!s.evs) return;
      const hor = ctx.currentTime + .22;
      while (s.i < s.evs.length) {
        const e = s.evs[s.i], t = s.t0 + e.s * s.step;
        if (t >= hor) break;
        s.i++;
        if (t < ctx.currentTime - .05) continue;
        fire(e, Math.max(t, ctx.currentTime), s);
      }
      if (s.o.loop && s.i >= s.evs.length) { s.t0 += (s.song.steps - 4) * s.step; s.i = 0; return; }
      if (!s.ended && s.i >= s.evs.length && ctx.currentTime >= s.t0 + s.endStep * s.step) {
        s.ended = true;
        const f = s.o.onEnd;
        if (f) setTimeout(() => f(), 0);
      }
    }

    function stop(fade) {
      clearInterval(S.timer); S.timer = 0;
      const s = S.sess;
      S.evs = null; S.sess = null; S.ended = true;
      if (s) {
        try { s.gain.cancelScheduledValues(ctx.currentTime); s.gain.setTargetAtTime(0, ctx.currentTime, (fade || .05) / 3); } catch (e) {}
        setTimeout(() => { try { s.disconnect(); } catch (e) {} }, 600);
      }
    }

    function play(song, o) {
      o = o || {};
      stop(.04);
      const sess = ctx.createGain(), bus = {};
      sess.connect(comp);
      ['i', 'o', 'p', 'm'].forEach(k => { bus[k] = ctx.createGain(); bus[k].connect(sess); });
      bus.o.gain.value = bus.p.gain.value = bus.m.gain.value = 1;
      S.sess = sess; S.bus = bus; S.song = song; S.o = o;
      S.rate = o.rate || 1; S.step = song.step / S.rate;
      const from = o.from || 0;
      S.endStep = o.to != null ? o.to : song.steps;
      const lead = o.lead != null ? o.lead : .12;
      S.t0 = ctx.currentTime + lead - from * S.step;
      const evs = song.ev;
      let i = 0;
      if (from > 0) { while (i < evs.length && evs[i].s < from) i++; }
      S.evs = evs; S.i = i; S.ended = false;
      if (o.to != null) { let j = evs.length; while (j > 0 && evs[j - 1].s >= o.to) j--; S.evs = evs.slice(0, j); }
      sched();
      S.timer = setInterval(sched, 25);
      return S.t0;
    }

    return {
      ctx, S, D, fire, play, stop,
      get t0() { return S.t0; },
      get rate() { return S.rate; },
      get playing() { return !!S.evs && !S.ended; },
      bus: () => S.bus,
      now() {
        if (ctx.state !== 'running') return ctx.currentTime;
        let ts;
        try { ts = ctx.getOutputTimestamp(); } catch (e) { return ctx.currentTime; }
        if (!ts || !ts.contextTime || !ts.performanceTime) return ctx.currentTime;
        const t = ts.contextTime + (performance.now() - ts.performanceTime) / 1000, c = ctx.currentTime;
        return Math.abs(t - c) < .3 ? t : c;
      },
      at(perf) {
        const n = this.now();
        if (ctx.state !== 'running') return n;
        let ts;
        try { ts = ctx.getOutputTimestamp(); } catch (e) { return n; }
        if (!ts || !ts.contextTime || !ts.performanceTime) return n;
        const t = ts.contextTime + (perf - ts.performanceTime) / 1000;
        return clamp(t, n - .25, n);
      },
      song() { return (this.now() - S.t0) * S.rate; },
      tick() {
        const m = !!api.muted;
        vol = SHARED.vol;
        const want = (m ? 0 : vol) * .62;
        if (lastMute !== want) { master.gain.setTargetAtTime(want, ctx.currentTime, .02); lastMute = want; }
      },
      restartAt(song, T, rate, o) { const r = rate || 1, from = Math.max(0, Math.ceil((T + .05 * r) / song.step)); return play(song, Object.assign({}, o, { from, lead: Math.max(.02, (from * song.step - T) / r), rate: r })); },
      resume() { try { if (ctx.state !== 'running') return ctx.resume(); } catch (e) {} return Promise.resolve(); },
      suspend() { try { return ctx.suspend(); } catch (e) {} return Promise.resolve(); },
      close() { stop(.01); try { ctx.close(); } catch (e) {} },
      voiceMute(who, on) { const b = S.bus; if (!b || !b[who]) return; b[who].gain.cancelScheduledValues(ctx.currentTime); b[who].gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, on ? .01 : .02); },
      tone(t, f, dur, vv, type, f2) {
        const o = osc(type || 'sine', f, t, t + dur + .05), g = gn(0);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
        env(g.gain, t, .004, vv, dur * .5, .3, t + dur * .6, dur * .4);
        o.connect(g); g.connect(sfxBus);
      },
      noiseHit(t, dur, f, vv, type) {
        const n = noise(t, dur + .05), b = fl(type || 'bandpass', f, 1.2), g = gn(0);
        g.gain.setValueAtTime(vv, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
        n.connect(b); b.connect(g); g.connect(sfxBus);
      },
      sfx(name, a) {
        const t = ctx.currentTime + .005;
        if (name === 'tick') this.tone(t, 760, .05, .12, 'square');
        else if (name === 'ok') { this.tone(t, 523, .08, .16, 'square'); this.tone(t + .07, 784, .12, .16, 'square'); }
        else if (name === 'back') { this.tone(t, 523, .07, .14, 'square'); this.tone(t + .06, 330, .12, .14, 'square'); }
        else if (name === 'miss') { const f = [150, 120, 100][(Math.random() * 3) | 0]; this.tone(t, f * 1.6, .22, .22, 'sawtooth', f * .7); this.noiseHit(t, .12, 600, .1, 'lowpass'); }
        else if (name === 'fail') { [392, 349, 311, 262].forEach((f, i) => this.tone(t + i * .22, f, .34, .2, 'sawtooth', f * .96)); }
        else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => this.tone(t + i * .11, f, .2, .16, 'square')); this.tone(t + .5, 1047, .6, .14, 'triangle'); }
        else if (name === 'beep') this.tone(t, a || 880, .09, .2, 'square');
        else if (name === 'go') { this.tone(t, 1175, .22, .22, 'square'); }
        else if (name === 'hit') { this.tone(t, 320, .07, .35, 'sine', 120); this.noiseHit(t, .035, 3000, .1, 'highpass'); }
        else if (name === 'clap') { this.noiseHit(t, .09, 1500, .22); this.noiseHit(t + .012, .09, 1700, .18); }
        else if (name === 'whistle') this.tone(t, 1600, .1, .1, 'sine', 2100);
        else if (name === 'tickS') this.tone(t, 1480, .04, .13, 'sine');
        else if (name === 'rev') { this.tone(t, 900, .05, .16, 'triangle', 1300); this.noiseHit(t, .05, 2500, .08, 'highpass'); }
        else if (name === 'spin') this.tone(t, 500 + (a || 0) * 40, .06, .1, 'triangle');
        else if (name === 'spinOk') { [660, 880, 1100].forEach((f, i) => this.tone(t + i * .06, f, .1, .14, 'square')); }
        else if (name === 'sbreak') { this.tone(t, 220, .25, .25, 'sawtooth', 70); this.noiseHit(t, .2, 500, .2, 'lowpass'); }
        else if (name === 'sec') { [392, 523, 659].forEach((f, i) => this.tone(t + i * .09, f, .16, .14, 'triangle')); }
        else if (name === 'rank') { [440, 554, 659, 880].forEach((f, i) => this.tone(t + i * .13, f, .26, .15, 'triangle')); }
      },
      slideHum(on) {
        if (on && !S.hum) {
          const o = ctx.createOscillator(), g = gn(0), lp = fl('lowpass', 700, 2);
          o.type = 'sawtooth'; o.frequency.value = 110;
          const l = ctx.createOscillator(), lg = gn(18);
          l.frequency.value = 9; l.connect(lg); lg.connect(o.frequency);
          o.connect(lp); lp.connect(g); g.connect(sfxBus);
          g.gain.setTargetAtTime(.05, ctx.currentTime, .03);
          o.start(); l.start();
          S.hum = { o, l, g };
        } else if (!on && S.hum) {
          const h = S.hum; S.hum = null;
          h.g.gain.setTargetAtTime(0, ctx.currentTime, .03);
          setTimeout(() => { try { h.o.stop(); h.l.stop(); } catch (e) {} }, 250);
        }
      },
      offline(song, rate) {
        const s = { bus: null, song, o: {}, step: song.step / (rate || 1) };
        const sess = ctx.createGain(), bus = {};
        sess.connect(comp);
        ['i', 'o', 'p', 'm'].forEach(k => { bus[k] = ctx.createGain(); bus[k].connect(sess); });
        s.bus = bus;
        song.ev.forEach(e => fire(e, e.s * s.step + .05, s));
      }
    };
  }

  const SCALES = {
    maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10],
    mix: [0, 2, 4, 5, 7, 9, 10], hmin: [0, 2, 3, 5, 7, 8, 11], lyd: [0, 2, 4, 6, 7, 9, 11]
  };
  const DRUMS = {
    none: {},
    half: { k: 'x.......x.......', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
    soft: { k: 'x.......x.......', r: '........x.......', h: 'x...x...x...x...' },
    rock: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    rock2: { k: 'x.......x.x..x..', s: '....x.......x..g', h: 'x.x.x.x.x.x.x.x.', o: '..............x.' },
    funk: { k: 'x..x..x...x..x..', s: '....x..g.g..x..g', h: 'x.xxx.xxx.xxx.xx' },
    four: { k: 'x...x...x...x...', c: '....x.......x...', h: 'x.g.x.g.x.g.x.g.', o: '..x...x...x...x.' },
    dnb: { k: 'x.........x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
    dnb2: { k: 'x.........x...x.', s: '....x.......x..g', h: 'x.xxx.xxx.xxx.xx' },
    hiphop: { k: 'x.....x...x.....', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
    kickhat: { k: 'x...x...x...x...', h: '..x...x...x...x.' },
    stomp: { k: 'x...x...x...x...', s: '....x.......x...', c: '....x.......x...' },
    fill: { k: 'x.........x.....', s: '........x.x.xxxx', t: '..........x.....', u: '............x...' },
    end: { k: 'x...............', x: 'x...............', s: 'x...............' }
  };
  const BASSP = {
    sub: [[0, 'r', 16]],
    root4: [[0, 'r', 3], [4, 'r', 3], [8, 'r', 3], [12, 'r', 3]],
    eight: [[0, 'r', 2], [2, 'r', 2], [4, 'r', 2], [6, 'r', 2], [8, 'r', 2], [10, 'r', 2], [12, 'r', 2], [14, 'r', 2]],
    oct: [[0, 'r', 2], [2, 'o', 2], [4, 'r', 2], [6, 'o', 2], [8, 'r', 2], [10, 'o', 2], [12, 'r', 2], [14, 'o', 2]],
    off: [[0, 'r', 2], [3, 'r', 1], [6, 'o', 2], [8, 'r', 2], [11, 'r', 1], [14, 'o', 2]],
    funk: [[0, 'r', 3], [3, 'r', 1], [6, 'o', 1], [8, 'r', 3], [10, '5', 1], [12, 'r', 2], [14, 'f', 1], [15, '5', 1]],
    walk: [[0, 'r', 4], [4, 'f', 4], [8, '5', 4], [12, 'f', 4]],
    gallop: [[0, 'r', 1], [1, 'r', 1], [2, 'r', 2], [4, 'r', 1], [5, 'r', 1], [6, 'r', 2], [8, 'r', 1], [9, 'r', 1], [10, 'r', 2], [12, 'r', 1], [13, 'r', 1], [14, 'r', 2]],
    dnb: [[0, 'r', 3], [3, 'r', 1], [6, 'r', 2], [10, 'r', 3], [14, '5', 2]],
    half: [[0, 'r', 6], [8, 'r', 4], [12, '5', 4]]
  };
  const ARPI = [0, 1, 2, 3, 2, 1, 0, 1];
  const COMPP = {
    pad: [[0, 16, -1]],
    half: [[0, 8, -1], [8, 8, -1]],
    stab4: [[0, 3, -1], [4, 3, -1], [8, 3, -1], [12, 3, -1]],
    offs: [[2, 2, -1], [6, 2, -1], [10, 2, -1], [14, 2, -1]],
    synco: [[0, 3, -1], [3, 3, -1], [6, 2, -1], [10, 3, -1], [12, 2, -1]],
    push: [[0, 2, -1], [3, 2, -1], [6, 4, -1], [11, 2, -1], [14, 2, -1]],
    arp8: [0, 2, 4, 6, 8, 10, 12, 14].map((s, i) => [s, 2, ARPI[i]]),
    arp16: Array.from({ length: 16 }, (_, i) => [i, 1, ARPI[i % 8]])
  };

  function parseMel(str) {
    const notes = [];
    let s = 0;
    str.replace(/\|/g, ' ').trim().split(/\s+/).forEach(tok => {
      if (!tok) return;
      const m = /^([1-7.])([#b]?)([\^v]*)(?::(\d+))?(!?)$/.exec(tok);
      if (!m) return;
      const d = m[4] ? +m[4] : 2;
      if (m[1] !== '.') {
        let o = 0;
        for (const c of m[3]) o += c === '^' ? 1 : -1;
        notes.push({ s, d, deg: +m[1] + o * 7, acc: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, ac: !!m[5] });
      }
      s += d;
    });
    return { notes, len: s };
  }
  function parseChord(sc, tok) {
    const m = /^([1-7])([#b]?)([Mmsda7]*)$/.exec(tok) || ['', '1', '', ''];
    const S = SCALES[sc], d = +m[1] - 1, f = m[3], acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    const at = k => { const i = d + k; return S[i % 7] + 12 * Math.floor(i / 7); };
    const root = at(0) + acc;
    let third = at(2) + acc, fifth = at(4) + acc, sev = at(6) + acc;
    if (f.includes('M')) { third = root + 4; fifth = root + 7; sev = root + 10; }
    if (f.includes('m')) { third = root + 3; fifth = root + 7; sev = root + 10; }
    if (f.includes('d')) { third = root + 3; fifth = root + 6; }
    if (f.includes('s')) third = root + 5;
    const notes = [root, third, fifth];
    if (f.includes('7')) notes.push(sev);
    if (f.includes('a')) notes.push(root + 14);
    return { root, third, fifth, notes };
  }
  function compileSong(def) {
    const sc = def.scale, S = SCALES[sc];
    const tonic = 60 + ((def.key + 5) % 12) - 5;
    const step = 60 / def.bpm / 4;
    const mot = {};
    Object.keys(def.motifs).forEach(k => { mot[k] = parseMel(def.motifs[k]); });
    const ev = [], lead = [], sections = [], drums = [];
    let at = 0, sylN = { o: 0, p: 0, m: 0 };
    const push = e => ev.push(e);
    const deg2m = (deg, acc) => tonic + S[((deg - 1) % 7 + 7) % 7] + 12 * Math.floor((deg - 1) / 7) + acc;
    def.sec.forEach((row, si) => {
      const L = Object.assign({ prog: '1', drum: 'none', bass: null, comp: null, arp: null, crash: false, fill: false, kiai: false, vel: 1 }, def.L[row[0]]);
      const bars = row[1], who = row[2], motifs = row[3] ? row[3].split(/\s+/) : [], base = at, vel = L.vel;
      const prog = L.prog.split(/\s+/);
      const drumList = Array.isArray(L.drum) ? L.drum : [L.drum];
      const chordAt = (bar, stp) => {
        const tok = prog[bar % prog.length].split('/');
        const n = tok.length, idx = Math.min(n - 1, Math.floor(stp / (16 / n)));
        return parseChord(sc, tok[idx]);
      };
      for (let b = 0; b < bars; b++) {
        const bs = base + b * 16, last = b === bars - 1;
        let dp = DRUMS[drumList[b % drumList.length]] || {};
        if (L.fill && last && bars >= 2) dp = DRUMS.fill;
        if (L.end && last) dp = DRUMS.end;
        Object.keys(dp).forEach(k => {
          const str = dp[k];
          for (let i = 0; i < 16; i++) {
            const ch = str[i];
            if (ch === '.' || !ch) continue;
            const v = (ch === 'X' ? 1 : ch === 'g' ? .35 : .78) * vel;
            push({ s: bs + i, k: 'd', n: k, v });
            if (k === 'k' || k === 's' || k === 'h') drums.push({ s: bs + i, n: k });
          }
        });
        if (L.crash && b === 0 && si > 0) push({ s: bs, k: 'd', n: 'x', v: .8 * vel });
        if (L.bass) {
          BASSP[L.bass].forEach(([st, sym, dur]) => {
            const c = chordAt(b, st), bt = tonic - 24;
            const m = sym === 'r' ? bt + c.root : sym === 'o' ? bt + c.root + 12 : sym === '5' ? bt + c.fifth : sym === 'f' ? bt + c.third : bt + c.root;
            push({ s: bs + st, k: 'b', i: def.inst.bass, m, d: dur, v: (st % 4 === 0 ? 1 : .8) * vel });
          });
        }
        const compLine = (name, kind) => {
          COMPP[name].forEach(([st, dur, idx]) => {
            const c = chordAt(b, st), base0 = tonic - 12;
            let ns;
            if (idx < 0) ns = c.notes.map(n => base0 + n);
            else { const len = c.notes.length, j = idx % len, o = Math.floor(idx / len); ns = [base0 + c.notes[j] + 12 * (o + (kind === 'pluck' || kind === 'chip' || kind === 'bell' ? 1 : 0))]; }
            push({ s: bs + st, k: 'c', i: kind, n: ns, d: dur, v: (idx < 0 ? 1 : .8) * vel });
          });
        };
        if (L.comp) compLine(L.comp, L.ck || def.inst.comp);
        if (L.arp) compLine(L.arp, def.inst.arp);
      }
      let off = 0;
      motifs.forEach(ref => {
        const m = /^([A-Za-z][A-Za-z0-9]*)([+-]\d+)?([\^v]*)$/.exec(ref);
        if (!m || !mot[m[1]]) return;
        const mo = mot[m[1]];
        let sh = m[2] ? +m[2] : 0;
        for (const c of m[3]) sh += c === '^' ? 7 : -7;
        mo.notes.forEach(n => {
          const stp = base + off + n.s;
          if (stp >= base + bars * 16) return;
          const midi = deg2m(n.deg + sh, n.acc), w = who;
          const x = sylN[w === 'b' ? 'p' : w]++;
          const le = { s: stp, k: 'l', i: def.inst.lead, m: midi, d: n.d, v: n.ac ? 1 : .85, w, x, ac: n.ac, sec: si };
          push(le);
          lead.push(le);
        });
        off += Math.ceil(mo.len / 16) * 16;
      });
      sections.push({ n: row[0], si, start: base, end: base + bars * 16, who, kiai: !!L.kiai, hasLead: motifs.length > 0 });
      at += bars * 16;
    });
    ev.sort((a, b) => a.s - b.s);
    const steps = at + 4;
    return { id: def.id, name: def.name, artist: def.artist || 'gameplay', bpm: def.bpm, key: def.key, tonic, scale: sc, step, steps, dur: steps * step, ev, lead, drums, sections, inst: def.inst, vox: def.vox || null, def };
  }

  const SONGDEFS = [];
  const addSong = d => SONGDEFS.push(d);

  addSong({
    id: 'menu', name: 'Funky Menu', bpm: 102, key: 0, scale: 'maj',
    inst: { lead: 'sq', bass: 'sq', comp: 'stab', arp: 'pluck' },
    motifs: {
      M: '5:2 3:2 5:2 1^:4 7:2 .:4 | 6:2 4:2 6:2 1^:4 6:2 .:4',
      N: '4:2 6:2 4:2 6:4 5:2 .:4 | 5:2 7:2 5:2 2^:4 1^:2 .:4'
    },
    L: { m: { prog: '1 6 4 5', drum: 'rock', bass: 'oct', comp: 'stab4', arp: null } },
    sec: [['m', 4, 'm', 'M N'], ['m', 4, 'm', 'M N']]
  });

  addSong({
    id: 'warm-up-jam', name: 'Warm-Up Jam', bpm: 100, key: 0, scale: 'maj', vox: { o: 'bubba', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'stab', arp: 'pluck', dbl: 'sq' },
    motifs: {
      A: '5:2 5:2 6:2 5:2 3:4 .:4 | 5:2 5:2 6:2 5:2 2:4 .:4',
      B: '3:2 3:2 4:2 3:2 1:4 .:4 | 6v:2 1:2 3:2 1:2 2:6 .:2',
      B2: '3:2 3:2 4:2 3:2 5:4 .:4 | 4:2 3:2 2:2 1:2 1:8',
      H: '5:2 1^:2 1^:4 7:2 6:2 5:4 | 6:2 6:2 5:2 3:2 5:8',
      H2: '6:2 3^:2 3^:4 2^:2 1^:2 7:4 | 6:2 1^:2 6:2 4:2 4:8',
      H3: '6:2 3^:2 3^:4 2^:2 1^:2 7:4 | 6:2 1^:2 2^:2 3^:2 1^:8',
      X: '4:4 4:2 6:2 1^:4 6:4 | 5:4 5:2 7:2 2^:8',
      Y: '3^:4 3^:2 2^:2 1^:4 6:4 | 5:2 6:2 7:2 5:2 5:8'
    },
    L: {
      i: { prog: '1 5', drum: 'half', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 5 6 4', drum: 'rock', bass: 'eight', comp: 'offs' },
      c: { prog: '1 5 6 4', drum: 'rock2', bass: 'oct', comp: 'stab4', arp: 'arp8', crash: true, fill: true, kiai: true },
      b: { prog: '4 5 6 5', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 5', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['b', 4, 'o', 'X Y'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'sidewalk-strut', name: 'Sidewalk Strut', bpm: 120, key: 2, scale: 'min', vox: { o: 'bubba', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'stab', arp: 'pluck', dbl: 'sq' },
    motifs: {
      A: '1:2 .:2 1:2 3:2 5:4 3:2 1:2 | 7v:2 .:2 7v:2 1:2 3:4 .:4',
      B: '6v:2 .:2 6v:2 1:2 4:4 3:2 1:2 | 2:2 .:2 2:2 3:2 7:4 .:4',
      B2: '6v:2 .:2 6v:2 1:2 4:4 3:2 1:2 | 2:2 3:2 4:2 5:2 7:4 5:2 3:2',
      H: '5:4 5:2 4:2 3:4 1:4 | 6v:4 1:2 3:2 5:6 .:2',
      H2: '3:4 3:2 4:2 5:4 3:4 | 2:4 3:2 2:2 7v:8',
      H3: '3:4 3:2 4:2 5:4 3:4 | 2:2 2:2 3:2 2:2 1:8',
      X: '4:2 4:2 .:2 4:2 6:4 5:4 | 5:2 5:2 .:2 5:2 7:4 .:4',
      Y: '3:2 3:2 .:2 3:2 5:4 4:4 | 3:2 3:2 .:2 3:2 2:2 1:2 7#v:4'
    },
    L: {
      i: { prog: '1 6', drum: 'kickhat', bass: 'funk', comp: 'offs', vel: .8 },
      v: { prog: '1 1 6 7', drum: 'funk', bass: 'funk', comp: 'synco' },
      c: { prog: '1 6 3 7', drum: 'rock2', bass: 'eight', comp: 'stab4', arp: 'arp8', crash: true, fill: true, kiai: true },
      b: { prog: '4 7 1 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 6', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A+2 B+2'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'boombox-blitz', name: 'Boombox Blitz', bpm: 140, key: 4, scale: 'min', vox: { o: 'bubba', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'stab', arp: 'pluck', dbl: 'pulse' },
    motifs: {
      A: '1:2 1:2 .:2 1:2 3:2 .:2 5:4 | 5:2 5:2 .:2 5:2 3:2 .:2 1:4',
      B: '7v:2 7v:2 .:2 7v:2 2:2 .:2 4:4 | 3:2 3:2 .:2 3:2 1:2 .:2 7v:4',
      B2: '7v:2 7v:2 .:2 7v:2 2:2 .:2 4:4 | 3:2 3:2 .:2 5:2 4:2 3:2 2:2 1:2',
      H: '5:4 5:2 6:2 5:2 3:2 1:2 3:2 | 6:4 6:2 5:2 3:6 .:2',
      H2: '7v:4 2:2 4:2 7:6 5:2 | 5:2 3:2 5:2 1^:2 7:4 5:2 3:2',
      H3: '7v:4 2:2 4:2 7:6 5:2 | 5:2 3:2 5:2 3:2 1:8',
      X: '5:4 5:2 3:2 5:4 6:4 | 7:4 7:2 5:2 2^:6 .:2',
      Y: '3^:4 3^:2 2^:2 1^:4 7:4 | 6:2 6:2 5:2 5:2 4#:4 5:4'
    },
    L: {
      i: { prog: '1 7', drum: 'half', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 1 7 6', drum: 'rock', bass: 'gallop', comp: 'offs' },
      c: { prog: '1 6 7 1', drum: 'rock2', bass: 'eight', comp: 'stab4', arp: 'arp8', crash: true, fill: true, kiai: true },
      b: { prog: '6 7 1 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 7', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A^ B'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'haunted-hotplate', name: 'Haunted Hotplate', bpm: 110, key: 9, scale: 'hmin', vox: { o: 'ghoul', p: 'zig' },
    inst: { lead: 'vox', bass: 'pluck', comp: 'organ', arp: 'bell', dbl: 'flute' },
    motifs: {
      A: '1:4 1:2 2:2 3:4 2:2 1:2 | 7v:4 7v:2 1:2 2:4 1:4',
      B: '4:4 4:2 5:2 6:4 5:2 4:2 | 3:2 4:2 5:4 7:8',
      B2: '4:4 4:2 5:2 6:4 5:2 4:2 | 3:2 2:2 1:4 7v:8',
      H: '1^:4 7:2 6:2 5:4 3:4 | 4:4 6:2 4:2 3:8',
      H2: '4:2 6:2 1^:4 6:2 4:2 6:4 | 5:2 7:2 2^:4 1^:2 7:2 6:2 5:2',
      H3: '4:2 6:2 1^:4 6:2 4:2 6:4 | 5:2 7:2 2^:2 7:2 1^:8',
      X: '1:2 1:2 1:2 .:2 3:2 3:2 3:2 .:2 | 5:2 5:2 5:2 .:2 3:2 2:2 1:4',
      Y: '7:2 7:2 7:2 .:2 2^:2 2^:2 2^:2 .:2 | 1^:2 7:2 6:2 5:2 7:8'
    },
    L: {
      i: { prog: '1 5', drum: 'soft', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 1 4 5', drum: 'rock', bass: 'walk', comp: 'half' },
      c: { prog: '1 6 4 5', drum: 'rock2', bass: 'oct', comp: 'stab4', arp: 'arp8', crash: true, fill: true, kiai: true },
      b: { prog: '1 1 5 5', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 5', drum: 'soft', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['b', 4, 'o', 'X Y'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'midnight-snack', name: 'Midnight Snack', bpm: 130, key: 6, scale: 'min', vox: { o: 'ghoul', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'organ', arp: 'pluck', dbl: 'pulse' },
    motifs: {
      A: '1:2 .:2 1:2 .:2 3:2 .:2 5:2 .:2 | 6:2 .:2 5:2 .:2 3:2 .:2 1:2 .:2',
      B: '4:2 .:2 4:2 .:2 6:2 .:2 5:2 3:2 | 5:2 .:2 5:2 .:2 7#:4 .:4',
      B2: '4:2 .:2 4:2 .:2 6:2 .:2 5:2 3:2 | 5:2 4:2 3:2 2:2 1:8',
      H: '1^:4 1^:2 7:2 6:4 5:4 | 7:2 7:2 6:2 5:2 3:8',
      H2: '6:4 6:2 1^:2 3^:4 1^:4 | 1^:2 7:2 6:2 5:2 7#:8',
      H3: '6:4 6:2 1^:2 3^:4 1^:4 | 1^:2 7:2 6:2 5:2 1:8',
      X: '4:2 4:2 .:2 6:2 4:2 .:2 3:2 .:2 | 1:2 1:2 .:2 3:2 1:2 .:2 7v:2 .:2',
      Y: '6:2 6:2 .:2 1^:2 6:2 .:2 5:2 .:2 | 5:2 5:2 .:2 7#:2 5:2 .:2 5:4'
    },
    L: {
      i: { prog: '1 4', drum: 'kickhat', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 1 4 5M', drum: 'hiphop', bass: 'funk', comp: 'push' },
      c: { prog: '1 7 6 5M', drum: 'rock2', bass: 'eight', comp: 'stab4', arp: 'arp8', crash: true, fill: true, kiai: true },
      b: { prog: '4 1 6 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 4', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A+2 B+2'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'skeleton-shuffle', name: 'Skeleton Shuffle', bpm: 150, key: 2, scale: 'min', vox: { o: 'ghoul', p: 'zig' },
    inst: { lead: 'vox', bass: 'pluck', comp: 'organ', arp: 'pluck', dbl: 'pulse' },
    motifs: {
      A: '1:2 3:1 4:1 5:2 3:2 1:2 3:1 4:1 5:2 3:2 | 4:2 6:1 5:1 4:2 2:2 7v:2 1:2 2:2 .:2',
      B: '1:2 3:1 4:1 5:2 6:2 5:2 3:2 1:2 .:2 | 7#v:2 1:2 2:2 3:2 4:2 5:2 7#:4',
      B2: '1:2 3:1 4:1 5:2 6:2 5:2 3:2 1:2 .:2 | 7#v:2 1:2 2:2 3:2 4:2 5:2 1^:4',
      H: '5:2 5:2 6:2 5:2 3:2 1:2 3:2 5:2 | 6:2 6:2 1^:2 6:2 4:2 6:2 5:4',
      H2: '4:2 4:2 5:2 4:2 2:2 4:2 6:2 4:2 | 5:1 6:1 5:1 4:1 3:2 2:2 7#:8',
      H3: '4:2 4:2 5:2 4:2 2:2 4:2 6:2 4:2 | 5:1 6:1 5:1 4:1 3:2 2:2 1:8',
      X: '6:4 6:2 5:2 4:4 5:4 | 4:4 4:2 3:2 2:4 3:4',
      Y: '1:2 1:2 1:2 3:2 5:2 5:2 5:2 .:2 | 7#:2 7#:2 7#:2 2^:2 1^:8'
    },
    L: {
      i: { prog: '1 5M', drum: 'soft', bass: 'half', comp: 'pad', vel: .8 },
      v: { prog: '1 4 1 5M', drum: 'rock', bass: 'walk', comp: 'offs' },
      c: { prog: '1 6 4 5M', drum: 'rock2', bass: 'oct', comp: 'stab4', arp: 'arp8', crash: true, fill: true, kiai: true },
      b: { prog: '6 4 1 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 5M', drum: 'soft', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A^ B'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'neon-overdrive', name: 'Neon Overdrive', bpm: 128, key: 5, scale: 'min', vox: { o: 'mirage', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'stab', arp: 'chip', dbl: 'saw' },
    motifs: {
      A: '5:2 5:2 1^:2 5:2 3:2 5:2 1^:2 .:2 | 6:2 6:2 1^:2 6:2 4:2 6:2 1^:2 .:2',
      B: '7:2 7:2 3^:2 7:2 5:2 7:2 3^:2 .:2 | 5:2 5:2 7:2 5:2 3:2 2:2 1:4',
      B2: '7:2 7:2 3^:2 7:2 5:2 7:2 3^:2 .:2 | 5:2 5:2 7:2 5:2 3:2 5:2 7:4',
      H: '1^:4 7:2 5:2 1^:4 7:2 5:2 | 7:4 6:2 5:2 7:4 6:2 5:2',
      H2: '6:4 5:2 4:2 6:4 5:2 4:2 | 5:4 4:2 3:2 5:6 .:2',
      H3: '6:4 5:2 4:2 6:4 5:2 4:2 | 5:4 4:2 3:2 1:8',
      X: '6:2 6:2 .:2 6:2 4:2 .:2 6:4 | 7:2 7:2 .:2 7:2 5:2 .:2 7:4',
      Y: '3^:2 3^:2 .:2 3^:2 1^:2 .:2 3^:4 | 5:2 5:2 .:2 7#:2 5:2 .:2 1^:4'
    },
    L: {
      i: { prog: '1 6', drum: 'kickhat', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 6 3 7', drum: 'four', bass: 'off', comp: 'stab4' },
      c: { prog: '1 7 6 7', drum: 'four', bass: 'eight', comp: 'stab4', arp: 'arp16', crash: true, fill: true, kiai: true },
      b: { prog: '6 7 3 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 6', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A B'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'circuit-breaker', name: 'Circuit Breaker', bpm: 150, key: 1, scale: 'min', vox: { o: 'mirage', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'stab', arp: 'chip', dbl: 'saw' },
    motifs: {
      A: '1:1 1:1 1:2 3:1 3:1 3:2 5:2 3:2 1:2 .:2 | 6:1 6:1 6:2 1^:1 1^:1 1^:2 6:2 5:2 3:2 .:2',
      B: '3:1 3:1 3:2 5:1 5:1 5:2 7:2 5:2 3:2 .:2 | 7v:1 7v:1 7v:2 2:1 2:1 2:2 5:2 2:2 7v:2 .:2',
      B2: '3:1 3:1 3:2 5:1 5:1 5:2 7:2 5:2 3:2 .:2 | 7v:1 7v:1 7v:2 2:1 2:1 2:2 5:2 4:2 3:2 2:2',
      H: '5:4 5:2 3:2 5:4 6:4 | 6:4 6:2 5:2 6:4 1^:4',
      H2: '7:4 7:2 5:2 7:4 3^:4 | 2^:4 2^:2 7:2 2^:4 7:4',
      H3: '7:4 7:2 5:2 7:4 3^:4 | 2^:4 2^:2 7:2 1^:8',
      X: '4:2 4:2 .:2 4:2 6:2 .:2 4:4 | 5:2 5:2 .:2 5:2 7:2 .:2 5:4',
      Y: '6:2 6:2 .:2 6:2 1^:2 .:2 6:4 | 5:2 5:2 .:2 5:2 7#:2 .:2 5:4'
    },
    L: {
      i: { prog: '1 6', drum: 'kickhat', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 6 3 7', drum: 'dnb', bass: 'dnb', comp: 'offs' },
      c: { prog: '1 6 3 7', drum: 'dnb2', bass: 'gallop', comp: 'stab4', arp: 'arp16', crash: true, fill: true, kiai: true },
      b: { prog: '4 5 6 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 6', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A^ B'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  addSong({
    id: 'mirrorball-showdown', name: 'Mirrorball Showdown', bpm: 170, key: 7, scale: 'min', vox: { o: 'mirage', p: 'zig' },
    inst: { lead: 'vox', bass: 'saw', comp: 'stab', arp: 'chip', dbl: 'saw' },
    motifs: {
      A: '1:1 3:1 5:2 3:1 5:1 7:2 5:2 3:2 1:2 .:2 | 6v:1 1:1 3:2 1:1 3:1 5:2 3:2 1:2 6v:2 .:2',
      B: '7v:1 2:1 4:2 2:1 4:1 6:2 4:2 2:2 7v:2 .:2 | 5:2 5:2 7#:2 5:2 2^:2 7#:2 5:4',
      B2: '7v:1 2:1 4:2 2:1 4:1 6:2 4:2 2:2 7v:2 .:2 | 5:2 5:2 7#:2 5:2 2^:2 7#:2 1^:4',
      H: '5:4 5:2 3:2 1:4 3:4 | 3:4 3:2 1:2 6v:4 1:4',
      H2: '4:4 4:2 2:2 7v:4 2:4 | 7#:4 7#:2 5:2 2:4 5:4',
      H3: '4:4 4:2 2:2 7v:4 2:4 | 7#:4 7#:2 5:2 1:8',
      X: '3:2 3:2 .:2 3:2 5:2 .:2 3:4 | 4:2 4:2 .:2 4:2 6:2 .:2 4:4',
      Y: '5:2 5:2 .:2 5:2 3:2 .:2 5:4 | 5:2 5:2 .:2 7#:2 2^:2 .:2 7#:4'
    },
    L: {
      i: { prog: '1 6', drum: 'kickhat', bass: 'sub', comp: 'pad', vel: .8 },
      v: { prog: '1 6 7 5M', drum: 'dnb', bass: 'dnb', comp: 'offs' },
      c: { prog: '1 6 7 5M', drum: 'dnb2', bass: 'gallop', comp: 'stab4', arp: 'arp16', crash: true, fill: true, kiai: true },
      b: { prog: '6 7 1 5M', drum: 'half', bass: 'root4', comp: 'pad' },
      o: { prog: '1 6', drum: 'half', bass: 'sub', comp: 'pad', vel: .8, end: true }
    },
    sec: [['i', 2, 'o', ''], ['v', 4, 'o', 'A B'], ['v', 4, 'p', 'A B2'], ['c', 8, 'b', 'H H2 H H3'], ['v', 4, 'o', 'A B'], ['b', 4, 'p', 'X Y'], ['c', 8, 'b', 'H H2 H H3'], ['o', 2, 'o', '']]
  });

  const OSU_L = (v, c, p, o) => ({
    i: { prog: o, drum: 'soft', bass: 'sub', comp: 'pad', vel: .8 },
    v: Object.assign({ prog: p[0] }, v),
    c: Object.assign({ prog: p[1], crash: true, kiai: true, fill: true }, c),
    k: { prog: p[2] || p[0], drum: 'none', bass: 'sub', comp: 'pad', vel: .7 },
    o: { prog: o, drum: 'soft', bass: 'sub', comp: 'pad', vel: .8, end: true }
  });

  addSong({
    id: 'paper-planes', name: 'Paper Planes at Dawn', bpm: 110, key: 7, scale: 'maj',
    inst: { lead: 'bell', bass: 'pluck', comp: 'keys', arp: 'bell' },
    motifs: {
      A: '3:4 5:2 3:2 1:4 .:4 | 2:4 5:2 2:2 7v:4 .:4',
      A2: '1:4 3:2 1:2 6v:4 .:4 | 1:4 3:2 5:2 3:8',
      B: '6:4 5:2 3:2 6:4 5:4 | 4:4 3:2 1:2 3:8',
      H: '1^:4 7:2 5:2 3^:4 1^:4 | 7:4 5:2 7:2 2^:4 .:4',
      H2: '3^:4 2^:2 1^:2 7:4 5:4 | 1^:4 7:2 5:2 1^:8'
    },
    L: OSU_L({ drum: 'half', bass: 'root4', comp: 'half' }, { drum: 'rock', bass: 'oct', comp: 'stab4', arp: 'arp8' }, ['1 5 6 4', '4 5 6 1', '6 4 1 5'], '1 5'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A A2 A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A A2 A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'cherry-soda', name: 'Cherry Soda Skyline', bpm: 128, key: 9, scale: 'maj',
    inst: { lead: 'saw', bass: 'saw', comp: 'stab', arp: 'pluck' },
    motifs: {
      A: '5:2 5:2 3:2 5:2 1^:4 7:2 5:2 | 5:2 5:2 3:2 5:2 2^:4 1^:2 7:2',
      B: '6:2 6:2 5:2 6:2 3^:4 2^:2 1^:2 | 2^:2 2^:2 1^:2 2^:2 4^:4 2^:4',
      H: '4^:4 3^:2 2^:2 1^:4 5:4 | 5:4 7:2 5:2 7:2 2^:2 5^:4',
      H2: '3^:4 3^:2 2^:2 1^:4 7:4 | 6:2 1^:2 3^:4 2^:2 1^:2 6:4'
    },
    L: OSU_L({ drum: 'rock', bass: 'eight', comp: 'offs' }, { drum: 'four', bass: 'oct', comp: 'stab4', arp: 'arp8' }, ['1 5 6 4', '4 5 3 6', '6 4 1 5'], '1 5'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'pixel-pursuit', name: 'Pixel Pursuit', bpm: 140, key: 4, scale: 'min',
    inst: { lead: 'pulse', bass: 'sq', comp: 'chip', arp: 'chip' },
    motifs: {
      A: '1:2 3:2 5:2 3:2 1:2 3:2 5:2 1^:2 | 7:2 2^:2 4^:2 2^:2 7:2 2^:2 4^:2 2^:2',
      B: '6:2 1^:2 3^:2 1^:2 6:2 1^:2 3^:2 5^:2 | 4^:2 2^:2 7:2 2^:2 4^:4 .:4',
      H: '3^:4 3^:2 2^:2 1^:4 6:4 | 2^:4 2^:2 1^:2 7:4 2^:4',
      H2: '5:2 5:2 3:2 5:2 1^:2 3^:2 5^:4 | 5^:2 4^:2 3^:2 2^:2 1^:8'
    },
    L: OSU_L({ drum: 'rock', bass: 'eight', comp: 'offs' }, { drum: 'rock2', bass: 'gallop', comp: 'stab4', arp: 'arp16' }, ['1 7 6 7', '6 7 1 1', '6 7 1 1'], '1 7'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'midnight-metro', name: 'Midnight Metro', bpm: 118, key: 9, scale: 'min',
    inst: { lead: 'synth', bass: 'saw', comp: 'pad', arp: 'pluck' },
    motifs: {
      A: '5:4 5:2 3:2 5:4 3:4 | 4:4 4:2 3:2 4:4 6:4',
      B: '3^:4 3^:2 1^:2 5:4 3:4 | 2^:4 2^:2 1^:2 7:4 5:4',
      H: '4^:2 4^:2 4^:4 3^:2 2^:2 1^:4 | 7:2 7:2 7:4 6:2 5:2 7:4',
      H2: '1^:2 1^:2 1^:4 7:2 6:2 5:4 | 6:2 7:2 1^:2 3^:2 1^:8'
    },
    L: OSU_L({ drum: 'four', bass: 'eight', comp: 'half', arp: 'arp8' }, { drum: 'four', bass: 'oct', comp: 'stab4', arp: 'arp16', ck: 'stab' }, ['1 6 3 7', '6 7 1 1', '4 5 1 5'], '1 7'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'glass-garden', name: 'Glass Garden', bpm: 90, key: 5, scale: 'maj',
    inst: { lead: 'bell', bass: 'sub', comp: 'keys', arp: 'bell' },
    motifs: {
      A: '3:6 5:2 1^:8 | 7:6 5:2 5:8',
      B: '6:6 5:2 3:8 | 4:6 3:2 1:8',
      H: '4^:6 3^:2 2^:4 1^:4 | 7:6 5:2 7:8',
      H2: '3^:6 2^:2 1^:4 7:4 | 6:4 1^:4 3^:8'
    },
    L: OSU_L({ drum: 'soft', bass: 'half', comp: 'half', arp: 'arp8' }, { drum: 'half', bass: 'root4', comp: 'pad', arp: 'arp8' }, ['1 5 6 4', '4 5 3 6', '6 4 1 5'], '1 5'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'turbo-tangerine', name: 'Turbo Tangerine', bpm: 172, key: 2, scale: 'min',
    inst: { lead: 'saw', bass: 'saw', comp: 'stab', arp: 'chip' },
    motifs: {
      A: '1:2 1:1 3:1 5:2 3:2 1:2 3:1 5:1 1^:2 5:2 | 6:2 6:1 1^:1 5:2 1^:2 6:2 5:1 3:1 1:2 .:2',
      B: '5:2 5:1 7:1 2^:2 7:2 5:2 7:1 2^:1 4^:2 2^:2 | 1^:2 1^:1 5:1 3:2 5:2 1^:2 5:1 3:1 1:2 .:2',
      H: '6:4 6:2 1^:2 3^:4 1^:2 6:2 | 7:4 7:2 2^:2 4^:4 2^:2 7:2',
      H2: '5^:4 5^:2 3^:2 1^:4 5:4 | 5:2 5:2 7#:2 5:2 2^:2 7#:2 5:4'
    },
    L: OSU_L({ drum: 'dnb', bass: 'dnb', comp: 'offs' }, { drum: 'dnb2', bass: 'gallop', comp: 'stab4', arp: 'arp16' }, ['1 6 7 1', '6 7 1 5M', '6 4 1 5M'], '1 6'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A+2 B+2 A B'], ['c', 8, 'm', 'H H2 H H2'], ['v', 8, 'm', 'A B A+2 B+2'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'lanterns-lake', name: 'Lanterns on the Lake', bpm: 100, key: 2, scale: 'maj',
    inst: { lead: 'flute', bass: 'pluck', comp: 'pluck', arp: 'pluck' },
    motifs: {
      A: '5:4 3:2 2:2 1:4 .:4 | 6v:4 1:2 3:2 5:4 .:4',
      B: '5:4 3:2 5:2 1^:6 .:2 | 6:4 5:2 3:2 2:6 .:2',
      H: '1^:4 2^:2 3^:2 5^:4 3^:4 | 2^:4 1^:2 7:2 5:4 .:4',
      H2: '3^:4 2^:2 1^:2 6:6 .:2 | 5:4 6:2 5:2 3:8'
    },
    L: OSU_L({ drum: 'soft', bass: 'root4', comp: 'half', arp: 'arp8' }, { drum: 'half', bass: 'oct', comp: 'stab4', arp: 'arp8' }, ['1 6 4 5', '4 5 1 6', '6 4 1 5'], '1 5'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  addSong({
    id: 'zero-gravity', name: 'Zero Gravity Breakdown', bpm: 180, key: 11, scale: 'min',
    inst: { lead: 'synth', bass: 'saw', comp: 'stab', arp: 'chip' },
    motifs: {
      A: '1:1 1:1 3:2 5:2 3:2 1:2 3:1 5:1 1^:2 .:2 | 6:1 6:1 1^:2 3^:2 1^:2 6:2 1^:1 3^:1 5^:2 .:2',
      B: '7:2 7:1 2^:1 4^:2 2^:2 7:2 2^:1 4^:1 7^:2 .:2 | 1:2 1:1 3:1 5:2 3:2 1:2 5:1 3:1 1^:2 .:2',
      H: '5^:2 5^:2 3^:2 5^:2 1^:4 3^:4 | 1^:2 1^:2 6:2 1^:2 3^:4 1^:4',
      H2: '4^:4 4^:2 2^:2 7:4 2^:4 | 5:4 5:2 7#:2 2^:4 7#:4'
    },
    L: OSU_L({ drum: 'dnb', bass: 'dnb', comp: 'offs' }, { drum: 'dnb2', bass: 'gallop', comp: 'stab4', arp: 'arp16' }, ['1 6 7 1', '1 6 7 5M', '6 7 1 5M'], '1 6'),
    sec: [['i', 2, 'm', ''], ['v', 8, 'm', 'A B A B'], ['c', 8, 'm', 'H H2 H H2'], ['k', 4, 'm', ''], ['v', 8, 'm', 'A+2 B+2 A B'], ['c', 8, 'm', 'H H2 H H2'], ['o', 2, 'm', '']]
  });

  const SONGS = {};
  SONGDEFS.forEach(d => { SONGS[d.id] = compileSong(d); });

  function fnfChart(song, diff) {
    const R = mkRng(hashStr(song.id) * 7 + diff * 13 + 5);
    const st = song.step;
    const minGap = [4, 2, 1][diff];
    const keep = [];
    let lastS = -99, lastW = '';
    song.lead.forEach(n => {
      const ok = diff === 2 ? true : diff === 1 ? (n.s % 2 === 0 || n.d >= 3) : (n.s % 4 === 0 || n.d >= 4);
      if (!ok) return;
      if (n.s - lastS < minGap && n.s !== lastS) return;
      keep.push(n); lastS = n.s; lastW = n.w;
    });
    const opp = [], ply = [];
    let lane = 1, prev = null;
    const busy = [-1, -1, -1, -1];
    keep.forEach((n, ix) => {
      if (prev !== null) {
        const dm = n.m - prev;
        let step = 0;
        if (dm > 0) step = dm > 4 ? 2 : 1;
        else if (dm < 0) step = dm < -4 ? -2 : -1;
        if (step && R() < .28) step += step > 0 ? 1 : -1;
        let nl = lane + step;
        if (nl > 3) nl = 3 - (nl - 3);
        if (nl < 0) nl = -nl;
        lane = clamp(nl, 0, 3);
      }
      if (busy[lane] >= n.s) lane = (lane + 1) % 4;
      prev = n.m;
      const holdMin = diff === 0 ? 8 : 4;
      const hold = n.d >= holdMin;
      const nxt = keep[ix + 1];
      let lenSteps = n.d;
      if (nxt && nxt.s - n.s < lenSteps + 1) lenSteps = Math.max(0, nxt.s - n.s - 1);
      const len = hold && lenSteps >= 3 ? (lenSteps - .6) * st : 0;
      busy[lane] = len ? n.s + lenSteps : n.s;
      const base = { t: n.s * st, s: n.s, lane, len, m: n.m, w: n.w };
      if (n.w === 'o' || n.w === 'b') opp.push(Object.assign({}, base));
      if (n.w === 'p' || n.w === 'b') ply.push(Object.assign({}, base));
    });
    if (diff === 2) {
      const snares = song.drums.filter(d => d.n === 's');
      const taken = new Set(ply.map(n => n.s));
      const secP = song.sections.filter(s => s.who === 'p' || s.who === 'b');
      snares.forEach(d => {
        const sec = secP.find(s => d.s >= s.start && d.s < s.end);
        if (!sec) return;
        for (let k = -1; k <= 1; k++) if (taken.has(d.s + k)) return;
        const near = ply.filter(n => Math.abs(n.s - d.s) <= 2);
        if (near.length) return;
        const pl = (near[0] ? near[0].lane : (d.s * 7) % 4) % 4;
        ply.push({ t: d.s * st, s: d.s, lane: (pl + 2) % 4, len: 0, m: 0, w: 'x' });
      });
      ply.sort((a, b) => a.t - b.t);
    }
    [opp, ply].forEach(list => list.forEach((n, i) => {
      if (!n.len) return;
      for (let j = i + 1; j < list.length; j++) {
        const q = list[j];
        if (q.lane !== n.lane) continue;
        const room = q.t - n.t - 1.4 * st;
        if (n.len > room) n.len = room >= 2 * st ? room : 0;
        break;
      }
    }));
    ply.forEach((n, i) => { n.i = i; });
    return { opp, ply };
  }

  const OUT = '#1c1130';

  function calibrator(host, audio, api, o) {
    const gap = .6;
    let alive = true, base = 0, ticks = 0, diffs = [], flash = 0;
    host.innerHTML = `<div class="cal"><h2>Calibration</h2><p>${o.help}</p><div class="cal-dot"><i></i></div><div class="cal-num"><b>0</b> ms</div><div class="cal-hist"><u></u></div><p class="cal-s">Taps: <span>0</span> / 12</p><div class="cal-row"><button class="fo-b sm" data-c="-10">-10</button><button class="fo-b sm" data-c="-1">-1</button><button class="fo-b sm" data-c="+1">+1</button><button class="fo-b sm" data-c="+10">+10</button><button class="fo-b sm" data-c="0">Reset</button></div><div class="cal-row"><button class="fo-b" data-c="apply">Apply measured</button><button class="fo-b ghost" data-c="done">Done</button></div></div>`;
    const num = host.querySelector('.cal-num b'), dot = host.querySelector('.cal-dot i'), hist = host.querySelector('.cal-hist u'), cnt = host.querySelector('.cal-s span');
    const med = () => { if (!diffs.length) return null; const a = diffs.slice().sort((x, y) => x - y); return a[a.length >> 1] * 1000; };
    const show = () => { num.textContent = (SHARED.cal > 0 ? '+' : '') + SHARED.cal; const m = med(); cnt.textContent = Math.min(diffs.length, 12) + ' / 12'; hist.style.left = (50 + clamp((m == null ? 0 : m) / 3, -48, 48)) + '%'; hist.style.opacity = m == null ? 0 : 1; };
    show();
    const sched = () => {
      if (!alive) return;
      const now = audio.ctx.currentTime;
      if (!base) base = now + .6;
      while (base + ticks * gap < now + .6) {
        const t = base + ticks * gap;
        audio.tone(t, ticks % 4 === 0 ? 1320 : 880, .05, .3, 'square');
        ticks++;
      }
    };
    const iv = setInterval(sched, 90); sched();
    const tap = ts => {
      const t = audio.at(ts == null ? performance.now() : ts);
      if (!base || audio.ctx.state !== 'running') return;
      const n = Math.round((t - base) / gap);
      if (n < 1) return;
      const d = t - (base + n * gap);
      if (Math.abs(d) > .24) return;
      diffs.push(d); if (diffs.length > 12) diffs.shift();
      flash = 1; show();
      api.sfx('tap');
    };
    const kd = e => {
      if (!alive || e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); tap(e.timeStamp); }
      else if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); o.onDone(); }
    };
    const pd = e => { if (!alive) return; if (e.target.closest('.cal-dot')) { e.preventDefault(); tap(e.timeStamp); } };
    const ck = e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const v = b.dataset.c;
      if (v === 'done') o.onDone();
      else if (v === 'apply') { const m = med(); if (m != null) { SHARED.cal = m; show(); } }
      else if (v === '0') { SHARED.cal = 0; diffs = []; show(); }
      else { SHARED.cal = SHARED.cal + parseInt(v, 10); show(); }
    };
    window.addEventListener('keydown', kd, true);
    host.addEventListener('pointerdown', pd);
    host.addEventListener('click', ck);
    let raf = 0;
    const anim = () => {
      if (!alive) return;
      const ph = ((audio.ctx.currentTime - (base || 0)) / gap) % 1, p = base ? (ph + 1) % 1 : 1;
      dot.style.transform = `scale(${1 + Math.pow(1 - p, 3) * .6 + flash * .2})`;
      dot.style.opacity = .55 + Math.pow(1 - p, 3) * .45;
      flash *= .9;
      raf = requestAnimationFrame(anim);
    };
    raf = requestAnimationFrame(anim);
    return () => { alive = false; clearInterval(iv); cancelAnimationFrame(raf); window.removeEventListener('keydown', kd, true); host.removeEventListener('pointerdown', pd); host.removeEventListener('click', ck); host.innerHTML = ''; };
  }

  const SHARED_CSS = (p, accent) => `
${p} .fo-b{font:900 calc(var(--u)*2.1)/1.1 "Trebuchet MS",system-ui,sans-serif;letter-spacing:.02em;color:#fff;background:linear-gradient(#3a2a63,#241545);border:calc(var(--u)*.28) solid #0f0720;border-radius:calc(var(--u)*1.2);padding:calc(var(--u)*1.1) calc(var(--u)*2.6);cursor:pointer;box-shadow:0 calc(var(--u)*.4) 0 #0f0720,0 0 0 calc(var(--u)*.2) rgba(255,255,255,.06) inset;text-shadow:0 calc(var(--u)*.2) 0 rgba(0,0,0,.5);transition:transform .08s,filter .12s;min-width:calc(var(--u)*14);touch-action:manipulation}
${p} .fo-b:hover,${p} .fo-b.on{filter:brightness(1.25);transform:translateY(calc(var(--u)*-.2))}
${p} .fo-b.on{outline:calc(var(--u)*.3) solid ${accent}}
${p} .fo-b:active{transform:translateY(calc(var(--u)*.2))}
${p} .fo-b.ghost{background:linear-gradient(#2a2340,#1a1530);color:#c9c2ea}
${p} .fo-b.sm{padding:calc(var(--u)*.7) calc(var(--u)*1.4);min-width:0;font-size:calc(var(--u)*1.7)}
${p} .fo-b.pri{background:linear-gradient(${accent},color-mix(in srgb,${accent} 55%,#000))}
${p} .fo-b[disabled],${p} .fo-b.lock{opacity:.4;filter:grayscale(.6);cursor:not-allowed}
${p} .cal{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.1);text-align:center;color:#fff;max-width:calc(var(--u)*58)}
${p} .cal h2{margin:0;font:900 calc(var(--u)*3.4)/1 "Trebuchet MS",system-ui,sans-serif}
${p} .cal p{margin:0;font:600 calc(var(--u)*1.7)/1.35 system-ui,sans-serif;color:#d9d3f5}
${p} .cal-dot{width:calc(var(--u)*13);height:calc(var(--u)*13);border-radius:50%;background:radial-gradient(#fff,${accent} 55%,transparent 72%);display:grid;place-items:center;cursor:pointer;touch-action:none}
${p} .cal-dot i{width:calc(var(--u)*7);height:calc(var(--u)*7);border-radius:50%;background:${accent};box-shadow:0 0 calc(var(--u)*3) ${accent}}
${p} .cal-num{font:900 calc(var(--u)*3)/1 "Trebuchet MS",system-ui,sans-serif}
${p} .cal-hist{position:relative;width:calc(var(--u)*40);height:calc(var(--u)*1.2);background:linear-gradient(90deg,#ff4d5e,#ffd23f 30%,#7dff9e 50%,#ffd23f 70%,#ff4d5e);border-radius:99px;opacity:.9}
${p} .cal-hist u{position:absolute;top:-35%;width:calc(var(--u)*.7);height:170%;background:#fff;border-radius:3px;transform:translateX(-50%);transition:left .15s;box-shadow:0 0 calc(var(--u)*1) #000}
${p} .cal-row{display:flex;gap:calc(var(--u)*.9);flex-wrap:wrap;justify-content:center}
`;

  function txt(c, s, x, y, size, fill, align, lw, font) {
    c.font = `900 ${size}px ${font || '"Trebuchet MS", system-ui, sans-serif'}`;
    c.textAlign = align || 'center'; c.textBaseline = 'middle';
    if (lw !== 0) { c.lineWidth = lw || size * .22; c.lineJoin = 'round'; c.strokeStyle = OUT; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
  }

  const FNF_CSS = `
.gm-beat-duel{touch-action:none;background:#0b0618}
.gm-beat-duel .fo-wrap{position:relative;container-type:size;background:#0b0618;border-radius:10px;overflow:hidden;user-select:none;-webkit-user-select:none}
.gm-beat-duel .fo-wrap>canvas{display:block;width:100%!important;height:100%!important;aspect-ratio:auto!important}
.gm-beat-duel .fo-ui{position:absolute;inset:0;--u:1cqw;font-family:"Trebuchet MS",system-ui,sans-serif;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(var(--u)*1.2);overflow:hidden}
.gm-beat-duel .por .fo-ui{--u:2.3cqw}
.gm-beat-duel .fo-ui.off{pointer-events:none}
.gm-beat-duel .fo-ui.dim{background:rgba(8,4,20,.62);backdrop-filter:blur(3px)}
.gm-beat-duel .fo-col{display:flex;flex-direction:column;gap:calc(var(--u)*1.1);align-items:stretch}
.gm-beat-duel .fo-logo{margin:0;text-align:center;font:900 calc(var(--u)*6)/.95 "Trebuchet MS",system-ui,sans-serif;color:#ffd23f;text-shadow:0 calc(var(--u)*.45) 0 #b3401a,0 calc(var(--u)*.9) 0 #1c1130,calc(var(--u)*.3) 0 0 #1c1130,calc(var(--u)*-.3) 0 0 #1c1130;letter-spacing:.01em;transform:rotate(-2deg)}
.gm-beat-duel .fo-logo b{display:block;color:#ff5fa8;font-size:1.28em;text-shadow:0 calc(var(--u)*.45) 0 #7a1f55,0 calc(var(--u)*.9) 0 #1c1130,calc(var(--u)*.3) 0 0 #1c1130,calc(var(--u)*-.3) 0 0 #1c1130}
.gm-beat-duel .fo-sub{font:700 calc(var(--u)*1.7)/1.3 system-ui,sans-serif;color:#e7e0ff;text-align:center;text-shadow:0 2px 0 #000}
.gm-beat-duel .fo-press{font:900 calc(var(--u)*2.4)/1 "Trebuchet MS",system-ui,sans-serif;animation:fo-pulse 1.1s infinite alternate;text-shadow:0 calc(var(--u)*.3) 0 #000}
@keyframes fo-pulse{from{opacity:.45;transform:scale(.97)}to{opacity:1;transform:scale(1.03)}}
.gm-beat-duel .fo-head{position:absolute;top:calc(var(--u)*1.6);left:0;right:0;text-align:center;font:900 calc(var(--u)*3.2)/1 "Trebuchet MS",system-ui,sans-serif;text-shadow:0 calc(var(--u)*.3) 0 #000,0 0 calc(var(--u)*1.5) rgba(255,95,168,.6)}
.gm-beat-duel .fo-foot{position:absolute;bottom:calc(var(--u)*1.4);left:0;right:0;display:flex;gap:calc(var(--u)*1);justify-content:center;flex-wrap:wrap}
.gm-beat-duel .fo-weeks{display:flex;gap:calc(var(--u)*2);align-items:stretch;justify-content:center;margin-top:calc(var(--u)*3)}
.gm-beat-duel .por .fo-weeks{flex-direction:column;gap:calc(var(--u)*1.2);width:90%}
.gm-beat-duel .fo-wk{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.8);padding:calc(var(--u)*1.8);width:calc(var(--u)*26);border-radius:calc(var(--u)*1.6);border:calc(var(--u)*.3) solid #0f0720;background:linear-gradient(#2d2150,#1a1233);cursor:pointer;text-align:center;box-shadow:0 calc(var(--u)*.5) 0 #0f0720}
.gm-beat-duel .por .fo-wk{width:auto;flex-direction:row;text-align:left;gap:calc(var(--u)*1.6)}
.gm-beat-duel .fo-wk.on{outline:calc(var(--u)*.35) solid var(--c);filter:brightness(1.18)}
.gm-beat-duel .fo-wk.lock{opacity:.45;filter:grayscale(.7);cursor:not-allowed}
.gm-beat-duel .fo-wk canvas{width:calc(var(--u)*11);height:calc(var(--u)*11);flex:none;display:block}
.gm-beat-duel .fo-wk h3{margin:0;font:900 calc(var(--u)*2.3)/1.05 "Trebuchet MS",system-ui,sans-serif;color:var(--c)}
.gm-beat-duel .fo-wk p{margin:0;font:600 calc(var(--u)*1.35)/1.3 system-ui,sans-serif;color:#d6cfee}
.gm-beat-duel .fo-wk ol{margin:0;padding:0 0 0 calc(var(--u)*2);font:700 calc(var(--u)*1.35)/1.5 system-ui,sans-serif;text-align:left}
.gm-beat-duel .fo-diffs{display:flex;gap:calc(var(--u)*.9);justify-content:center}
.gm-beat-duel .fo-diffs .fo-b{min-width:calc(var(--u)*9);padding:calc(var(--u)*.8) calc(var(--u)*1.4);font-size:calc(var(--u)*1.8)}
.gm-beat-duel .fo-diffs .fo-b.sel{background:linear-gradient(var(--c,#ff5fa8),color-mix(in srgb,var(--c,#ff5fa8) 50%,#000));color:#0f0720;text-shadow:none}
.gm-beat-duel .fo-free{display:flex;gap:calc(var(--u)*2);width:92%;height:68%;margin-top:calc(var(--u)*3.5);margin-bottom:calc(var(--u)*3)}
.gm-beat-duel .por .fo-free{flex-direction:column;gap:calc(var(--u)*1);height:78%}
.gm-beat-duel .fo-list{flex:1.1;display:flex;flex-direction:column;gap:calc(var(--u)*.7);overflow-y:auto;padding:calc(var(--u)*.6);scrollbar-width:thin}
.gm-beat-duel .fo-list .fo-b{display:flex;justify-content:space-between;align-items:center;text-align:left;padding:calc(var(--u)*.7) calc(var(--u)*1.6);font-size:calc(var(--u)*1.9)}
.gm-beat-duel .fo-list .fo-b small{font:700 calc(var(--u)*1.2)/1 system-ui,sans-serif;opacity:.8}
.gm-beat-duel .fo-list .sep{font:900 calc(var(--u)*1.3)/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--c);padding:calc(var(--u)*.5) calc(var(--u)*.4) 0}
.gm-beat-duel .fo-info{flex:.9;display:flex;flex-direction:column;gap:calc(var(--u)*1.1);align-items:center;justify-content:center;background:rgba(10,6,24,.6);border-radius:calc(var(--u)*1.6);padding:calc(var(--u)*1.6);border:calc(var(--u)*.25) solid #0f0720}
.gm-beat-duel .fo-info h3{margin:0;font:900 calc(var(--u)*3)/1 "Trebuchet MS",system-ui,sans-serif;text-align:center}
.gm-beat-duel .fo-info p{margin:0;font:700 calc(var(--u)*1.5)/1.4 system-ui,sans-serif;text-align:center;color:#d9d3f5}
.gm-beat-duel .fo-rows{display:flex;flex-direction:column;gap:calc(var(--u)*.8);width:min(calc(var(--u)*56),92%);max-height:calc(100% - var(--u)*15);overflow-y:auto;margin-top:calc(var(--u)*1.5);margin-bottom:calc(var(--u)*4);padding:calc(var(--u)*.5);scrollbar-width:thin}
.gm-beat-duel .fo-b.row{display:flex;justify-content:space-between;align-items:center;gap:calc(var(--u)*1.4);padding:calc(var(--u)*.8) calc(var(--u)*1.6);font-size:calc(var(--u)*1.9);text-align:left}
.gm-beat-duel .fo-b.row .v{display:flex;align-items:center;gap:calc(var(--u)*1);min-width:calc(var(--u)*15);justify-content:flex-end}
.gm-beat-duel .fo-b.row .v i{font-style:normal;padding:0 calc(var(--u)*.7);opacity:.7;cursor:pointer}
.gm-beat-duel .fo-b.row .v i:hover{opacity:1}
.gm-beat-duel .fo-b.row .v b{min-width:calc(var(--u)*7);text-align:center;color:#ffd23f}
.gm-beat-duel .fo-res{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.9);background:rgba(12,6,28,.82);border:calc(var(--u)*.3) solid #0f0720;border-radius:calc(var(--u)*2);padding:calc(var(--u)*2.2) calc(var(--u)*3.4);box-shadow:0 calc(var(--u)*.8) 0 #0f0720;max-width:92%}
.gm-beat-duel .fo-res h2{margin:0;font:900 calc(var(--u)*3.4)/1 "Trebuchet MS",system-ui,sans-serif;text-align:center}
.gm-beat-duel .fo-rank{font:900 calc(var(--u)*13)/1 "Trebuchet MS",system-ui,sans-serif;text-shadow:0 calc(var(--u)*.7) 0 #1c1130,0 0 calc(var(--u)*3) currentColor}
.gm-beat-duel .fo-grid{display:grid;grid-template-columns:repeat(2,auto);gap:calc(var(--u)*.4) calc(var(--u)*3);font:800 calc(var(--u)*1.8)/1.3 "Trebuchet MS",system-ui,sans-serif}
.gm-beat-duel .fo-grid span{opacity:.8;text-align:left}
.gm-beat-duel .fo-grid b{text-align:right}
.gm-beat-duel .fo-btns{display:flex;gap:calc(var(--u)*1);flex-wrap:wrap;justify-content:center;margin-top:calc(var(--u)*.6)}
.gm-beat-duel .fo-pause{position:absolute;top:calc(var(--u)*1);right:calc(var(--u)*1);z-index:3;min-width:0!important;padding:calc(var(--u)*.6) calc(var(--u)*1.3)!important;font-size:calc(var(--u)*1.8)!important;opacity:.7}
.gm-beat-duel .fo-cnt{font:900 calc(var(--u)*14)/1 "Trebuchet MS",system-ui,sans-serif;text-shadow:0 calc(var(--u)*.7) 0 #1c1130}
.gm-beat-duel .fo-vs{display:flex;gap:calc(var(--u)*3);align-items:center;justify-content:center}
.gm-beat-duel .fo-vs>div{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.4);min-width:calc(var(--u)*20)}
.gm-beat-duel .fo-vs .n{font:900 calc(var(--u)*2.2)/1 "Trebuchet MS",system-ui,sans-serif}
.gm-beat-duel .fo-vs .s{font:900 calc(var(--u)*4)/1 "Trebuchet MS",system-ui,sans-serif;color:#ffd23f}
.gm-beat-duel .fo-vs .w{color:#7dff9e!important}
.gm-beat-duel .fo-key{min-width:calc(var(--u)*9)!important}
.gm-beat-duel .fo-hint{font:600 calc(var(--u)*1.3)/1.3 system-ui,sans-serif;color:#b9b0dd;text-align:center;text-shadow:0 1px 3px #000,0 0 6px rgba(0,0,0,.8)}
` + SHARED_CSS('.gm-beat-duel', '#ff5fa8');

  (window.__gpdbg = window.__gpdbg || {}).lib = { makeAudio, SONGS, fnfChart };


  const OSU_SONGS = ['paper-planes', 'cherry-soda', 'pixel-pursuit', 'midnight-metro', 'glass-garden', 'turbo-tangerine', 'lanterns-lake', 'zero-gravity'];
  const OSU_DIFFS = [
    { n: 'Easy', cs: 3.6, ar: 3.5, od: 2, sk: 4, sl: 8, hp: 3, sm: 1.1, grid: 4, gap: 4, fill: 14, fgap: 8, slMin: 6, spMin: 18, ds: 62, mg: .5, dm: 2.3, col: '#8be34f' },
    { n: 'Normal', cs: 4, ar: 5, od: 4, sk: 4, sl: 6, hp: 4, sm: 1.3, grid: 2, gap: 2, fill: 9, fgap: 4, slMin: 6, spMin: 16, ds: 84, mg: .3, dm: 2, col: '#4fc3f7' },
    { n: 'Hard', cs: 4, ar: 7.5, od: 6.5, sk: 5, sl: 5, hp: 5, sm: 1.5, grid: 1, gap: 2, fill: 6, fgap: 3, slMin: 5, spMin: 14, ds: 108, mg: .19, dm: 1.7, col: '#ffb340' },
    { n: 'Master', cs: 4.2, ar: 9, od: 8, sk: 7, sl: 4, hp: 6, sm: 1.7, grid: 1, gap: 1, fill: 4, fgap: 2, slMin: 4, spMin: 14, ds: 128, mg: .11, dm: 1.3, col: '#ff5f8f' }
  ];
  const OSU_PAL = {
    'paper-planes': 190, 'cherry-soda': 345, 'pixel-pursuit': 130, 'midnight-metro': 250, 'glass-garden': 165, 'turbo-tangerine': 25, 'lanterns-lake': 45, 'zero-gravity': 285
  };
  const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
  const osuPal = id => { const h = OSU_PAL[id] || 200; return [hsl(h, 85, 62), hsl(h + 75, 85, 62), hsl(h + 150, 80, 64), hsl(h + 215, 85, 66)]; };
  const osuRadius = cs => 54.4 - 4.48 * cs;
  const osuPreempt = ar => ar < 5 ? 1.8 - .12 * ar : ar === 5 ? 1.2 : 1.2 - .15 * (ar - 5);

  function buildPath(p0, ang, L, kind, R) {
    const raw = [];
    if (kind === 0) { raw.push([0, 0], [L, 0]); }
    else if (kind === 1) {
      const phi = .9 + R() * 1.3, rad = L / phi, sg = R() < .5 ? 1 : -1;
      for (let i = 0; i <= 20; i++) { const a = phi * i / 20; raw.push([Math.sin(a) * rad, sg * (1 - Math.cos(a)) * rad]); }
    } else {
      const off = L * (.25 + R() * .2) * (R() < .5 ? 1 : -1);
      for (let i = 0; i <= 24; i++) { const u = i / 24, b0 = (1 - u) ** 3, b1 = 3 * u * (1 - u) ** 2, b2 = 3 * u * u * (1 - u), b3 = u ** 3; raw.push([b1 * L / 3 + b2 * 2 * L / 3 + b3 * L, b1 * off - b2 * off]); }
    }
    let len = 0;
    for (let i = 1; i < raw.length; i++) len += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    const k = L / len, ca = Math.cos(ang), sa = Math.sin(ang);
    const pts = raw.map(p => [p0[0] + (p[0] * ca - p[1] * sa) * k, p0[1] + (p[0] * sa + p[1] * ca) * k]);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, L: cum[cum.length - 1] };
  }
  const inField = (pts, m) => pts.every(p => p[0] >= m && p[0] <= 512 - m && p[1] >= m && p[1] <= 384 - m);
  function pathAt(path, d) {
    const { pts, cum } = path;
    d = clamp(d, 0, path.L);
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
    const seg = cum[hi] - cum[lo] || 1, f = (d - cum[lo]) / seg;
    return [pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f, pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f];
  }
  const sliderPos = (o, u) => {
    const d = clamp(u, 0, 1) * o.rep, i = Math.min(o.rep - 1, Math.floor(d));
    let f = d - i;
    if (i % 2) f = 1 - f;
    return pathAt(o.path, f * o.path.L);
  };

  const MAPS = {};
  function osuMap(id, di) {
    const key = id + ':' + di;
    if (MAPS[key]) return MAPS[key];
    const song = SONGS[id], D = OSU_DIFFS[di], st = song.step, bs = 60 / song.bpm, R = mkRng(hashStr(id) * 31 + di * 977 + 7);
    const rad = osuRadius(D.cs), pal = osuPal(id);
    const spins = [];
    song.sections.forEach(sc => { if (sc.n === 'k' && sc.end - sc.start >= 32) { const s0 = sc.start + 8, s1 = Math.min(sc.end - 8, s0 + Math.floor(5 / st)); spins.push([s0, s1]); } });
    const inSpin = s => spins.some(p => s >= p[0] - 3 && s <= p[1] + 3);
    const cand = [];
    let lastS = -99;
    song.lead.forEach(n => {
      if (n.s % D.grid !== 0 && !(n.d >= D.slMin && n.s % 2 === 0 && D.grid <= 2)) return;
      if (n.s - lastS < D.gap || (n.s - lastS) * st < D.mg || inSpin(n.s)) return;
      cand.push({ s: n.s, d: n.d, lead: 1 }); lastS = n.s;
    });
    cand.sort((a, b) => a.s - b.s);
    const end = song.steps - 8;
    let lastD = -99;
    song.drums.forEach(h => {
      if (di > 1 || h.n === 'h') return;
      if (h.s < 16 || h.s > end || h.s - lastD < D.fgap || inSpin(h.s)) return;
      let near = 99;
      for (const n of cand) { if (n.s <= h.s && h.s < n.s + n.d) { near = 0; break; } const dd = Math.min(Math.abs(n.s - h.s), Math.abs(n.s + n.d - h.s)); if (dd < near) near = dd; }
      if (near >= D.fill && near * st >= D.mg) { cand.push({ s: h.s, d: 2, lead: 0 }); lastD = h.s; }
    });
    if (di > 1) {
      const ex = new Set();
      song.ev.forEach(e => { if (e.k === 'b' && e.s % 2 === 0) ex.add(e.s); if (di === 3 && e.k === 'c' && e.n.length === 1) ex.add(e.s); });
      song.drums.forEach(h => { if (h.n !== 'h' || di === 3) ex.add(h.s); });
      const xg = di === 2 ? 3 : 2;
      [...ex].sort((a, b) => a - b).forEach(s => {
        if (s < 16 || s > end || inSpin(s)) return;
        for (const n of cand) { if (Math.abs(n.s - s) < xg || Math.abs(n.s - s) * st < D.mg) return; if (n.lead && n.d >= D.slMin && s > n.s && s < n.s + n.d) return; }
        cand.push({ s, d: 2, lead: 0 });
      });
    }
    spins.forEach(p => cand.push({ s: p[0], d: p[1] - p[0], lead: 1, spin: 1 }));
    cand.sort((a, b) => a.s - b.s);
    const cd = [];
    let ek = 0;
    for (let i = 0; i < cand.length; i++) {
      const n = cand[i];
      cd.push(n);
      if (n.spin || n.d >= D.slMin || n.s < 16 || ++ek % D.sk !== 0 || inSpin(n.s + D.sl + 2)) continue;
      n.d = D.sl; n.lead = 1;
      while (i + 1 < cand.length && cand[i + 1].s < n.s + D.sl + 1 && !cand[i + 1].spin) i++;
    }
    cand.length = 0; cd.forEach(n => cand.push(n));
    const objs = [];
    let opp = 0, px = 256, py = 192, ang = R() * 6.283, cnt = 0, combo = 0, ci2 = 0, lastEnd = 0;
    cand.forEach((n, i) => {
      const nx = cand[i + 1], avail = nx ? nx.s - n.s : 16;
      const t = n.s * st;
      let dur = Math.min(n.d, avail - 1);
      const gapB = Math.max(.25, (n.s - (objs.length ? objs[objs.length - 1].es : n.s - 4)) * st / bs);
      const prev = objs[objs.length - 1];
      const isSp = !!n.spin;
      let sl = !isSp && n.lead && dur >= D.slMin;
      if (!sl && !isSp && avail - 1 >= D.slMin && ++opp % 6 === 0) { sl = true; dur = Math.min(avail - 1, Math.max(D.slMin, n.d)); }
      let newC = (n.s % 16 === 0 && (!prev || prev.s !== n.s)) || !prev || (prev.type === 'p') || cnt >= 10;
      if (newC) { cnt = 0; combo = combo + 1; ci2 = (ci2 + 1) % pal.length; }
      cnt++;
      const o = { t, s: n.s, newC, n: cnt, ci: ci2, type: 'c', x: 0, y: 0, ex: 0, ey: 0, et: t, es: n.s };
      if (isSp) {
        o.type = 'p'; o.x = o.ex = 256; o.y = o.ey = 192; o.et = (n.s + n.d) * st; o.es = n.s + n.d; o.cnt = cnt = 0;
        objs.push(o); px = 256; py = 192; return;
      }
      const dist = clamp(gapB * D.ds, rad * D.dm, 260) * (prev && prev.type === 'p' ? 0 : 1);
      let turn = (R() - .5) * 1.5 + (R() < .12 ? (R() < .5 ? 1 : -1) * 1.6 : 0);
      if (gapB <= .5) turn *= .35;
      let a = ang + turn, x = px + Math.cos(a) * dist, y = py + Math.sin(a) * dist;
      const m = rad + 6;
      for (let k = 0; k < 8 && (x < m || x > 512 - m || y < m || y > 384 - m); k++) {
        const toC = Math.atan2(192 - y + (R() - .5) * 120, 256 - x + (R() - .5) * 160);
        a = k < 4 ? toC : a + 1.3; x = px + Math.cos(a) * dist; y = py + Math.sin(a) * dist;
      }
      x = clamp(x, m, 512 - m); y = clamp(y, m, 384 - m);
      for (let k = 0; k < 8; k++) {
        let bad = false;
        for (let q = objs.length - 1; q >= Math.max(0, objs.length - 3); q--) { const pq = objs[q]; if (t - pq.et < 1.4 && Math.hypot(pq.x - x, pq.y - y) < rad * D.dm * .8 && !(pq.type === 'p')) bad = true; }
        if (!bad) break;
        a += 1.1; x = clamp(px + Math.cos(a) * dist, m, 512 - m); y = clamp(py + Math.sin(a) * dist, m, 384 - m);
      }
      ang = a; o.x = x; o.y = y;
      if (sl) {
        const beats = dur * st / bs;
        let L = beats * 100 * D.sm, rep = 1;
        if (L > 230 + D.sm * 40) rep = Math.min(4, Math.ceil(L / (200 + D.sm * 30)));
        const L1 = L / rep;
        let path = null;
        for (let k = 0; k < 10 && !path; k++) {
          const aa = k === 0 ? a + (R() - .5) * 1.2 : R() * 6.283, kind = R() < .35 ? 0 : R() < .6 ? 1 : 2;
          const pth = buildPath([x, y], aa, L1, kind, R);
          if (inField(pth.pts, rad * .6)) { path = pth; ang = aa; }
        }
        if (!path) { const aa = Math.atan2(192 - y, 256 - x); path = buildPath([x, y], aa, Math.min(L1, 150), 0, R); ang = aa; }
        o.type = 's'; o.path = path; o.rep = rep; o.slide = dur * st / rep; o.et = t + dur * st; o.es = n.s + dur;
        o.ticks = [];
        const td = 100 * D.sm;
        for (let i = 0; i < rep; i++) for (let d = td; d < path.L - 12; d += td) o.ticks.push({ t: t + (i + (i % 2 ? 1 - d / path.L : d / path.L)) * o.slide, ix: i, d });
        o.ticks.sort((p, q) => p.t - q.t);
        const e = pathAt(path, rep % 2 ? path.L : 0);
        o.ex = e[0]; o.ey = e[1]; px = e[0]; py = e[1];
        const tail = pathAt(path, path.L);
        if (rep % 2 === 0) { px = x; py = y; } else { px = tail[0]; py = tail[1]; }
      } else { o.ex = x; o.ey = y; px = x; py = y; o.es = n.s; }
      objs.push(o);
    });
    const breaks = [];
    for (let i = 1; i < objs.length; i++) { const g0 = objs[i - 1].et, g1 = objs[i].t; if (g1 - g0 >= 4.2) breaks.push([g0 + .8, g1 - 1.6]); }
    const dens = objs.length / Math.max(30, song.dur), stars = [1.1, 2, 3, 4.2][di] * (.75 + .5 * clamp(dens / [1.4, 2.2, 2.8, 3.6][di], .5, 1.8));
    const first = objs[0].t, last = objs[objs.length - 1].et;
    let play = last - first;
    breaks.forEach(b => { play -= b[1] - b[0]; });
    const map = { id, di, D, song, objs, breaks, stars, first, last, rad, ar: D.ar, od: D.od, cs: D.cs, hp: D.hp, pal, play, nObj: objs.length, bpm: song.bpm, sm: D.sm };
    return MAPS[key] = map;
  }


  const OSU_MODS = [
    { k: 'EZ', n: 'Relaxed', m: .6, d: 'Bigger circles, slower approach, gentler timing and health.' },
    { k: 'HR', n: 'Strict', m: 1.1, d: 'Mirrored map, smaller circles, faster approach, strict timing.' },
    { k: 'DT', n: 'Speed Up', m: 1.2, d: 'Song and notes play at 1.5x speed.' },
    { k: 'HD', n: 'Fade Out', m: 1.08, d: 'Circles fade out before you hit them.' },
    { k: 'NF', n: 'Safety Net', m: .6, d: 'Health cannot run out.' },
    { k: 'AT', n: 'Autoplay', m: 0, d: 'The computer plays. Scores are not saved.' }
  ];
  const osuGradeCol = g => ({ SS: '#ffd23f', S: '#ffe58a', A: '#7dff9e', B: '#47c8ff', C: '#c58bff', D: '#ff6a5c' }[g] || '#fff');
  const osuAccOf = n => { const t = n[0] + n[1] + n[2] + n[3]; return t ? 100 * (n[0] + n[1] * .45 + n[2] * .15) / t : 100; };
  function osuGrade(n) {
    const t = n[0] + n[1] + n[2] + n[3];
    if (!t) return 'D';
    const a = osuAccOf(n), nm = n[3];
    if (n[1] + n[2] + nm === 0) return 'SS';
    if (a >= 94 && !nm) return 'S';
    if (a >= 88 || (a >= 84 && !nm)) return 'A';
    if (a >= 78) return 'B';
    return a >= 66 ? 'C' : 'D';
  }
  const osuModMult = m => OSU_MODS.reduce((a, o) => m[o.k] ? a * o.m : a, 1) || 1;
  const osuModStr = m => OSU_MODS.filter(o => m[o.k]).map(o => o.n).join(', ') || 'None';
  const osuStarsAdj = (s, m) => s * (m.DT ? 1.4 : 1) * (m.HR ? 1.12 : 1) * (m.EZ ? .85 : 1) * (m.HD ? 1.05 : 1);

  function osuEff(map, mods) {
    const ez = !!mods.EZ, hr = !!mods.HR;
    const f = (v, a, b) => ez ? v * a : hr ? Math.min(10, v * b) : v;
    const cs = f(map.cs, .5, 1.3), ar = f(map.ar, .5, 1.4), od = f(map.od, .5, 1.4), hp = f(map.hp, .5, 1.4);
    return { cs, ar, od, hp, rad: osuRadius(cs), pre: osuPreempt(ar), w3: (80 - 6 * od) / 1000, w1: (140 - 8 * od) / 1000, w5: (200 - 10 * od) / 1000, rate: mods.DT ? 1.5 : 1, flip: hr, drain: .008 + .004 * hp };
  }

  function osuPrep(map, E) {
    const fy = y => E.flip ? 384 - y : y;
    const objs = map.objs.map((o, i) => {
      const q = Object.assign({}, o, { y: fy(o.y), ey: fy(o.ey), hd: 0, done: 0, i });
      if (o.type === 's') {
        q.path = { pts: o.path.pts.map(p => [p[0], fy(p[1])]), cum: o.path.cum, L: o.path.L };
        q.ev = o.ticks.map(k => { const p = pathAt(q.path, k.d); return { t: k.t, k: 't', h: 0, x: p[0], y: p[1] }; });
        for (let r = 1; r < o.rep; r++) { const p = pathAt(q.path, r % 2 ? q.path.L : 0); q.ev.push({ t: o.t + r * o.slide, k: 'r', h: 0, r, x: p[0], y: p[1] }); }
        q.ev.push({ t: Math.max(o.t + .01, o.et - .036), k: 'e', h: 0 });
        q.ev.sort((a, b) => a.t - b.t);
        q.nel = 1 + q.ev.length; q.got = 0; q.ei = 0; q.trk = 0;
        q.pp = new Path2D();
        q.path.pts.forEach((p, k) => q.pp[k ? 'lineTo' : 'moveTo'](p[0], p[1]));
      } else if (o.type === 'p') {
        q.rot = 0; q.fl = 0; q.la = null; q.need = Math.max(2, (o.et - o.t) / E.rate * (1.4 + .22 * E.od)); q.clr = 0;
      }
      return q;
    });
    const breaks = [];
    for (let i = 1; i < objs.length; i++) { const a = objs[i - 1].et, b = objs[i].t; if (b - a >= 4.2) breaks.push([a + .8, b - Math.max(E.pre, 1.4) - .4]); }
    const kiai = map.song.sections.filter(s => s.kiai).map(s => [s.start * map.song.step, s.end * map.song.step]);
    return { objs, breaks, kiai };
  }

  const OSU_CSS = FNF_CSS.replaceAll('.gm-beat-duel', '.gm-click-beat').replaceAll('#ff5fa8', '#ff66ab').replaceAll('255,95,168', '255,102,171') + `
.gm-click-beat .fo-wrap{background:#0a0614}
.gm-click-beat .fo-wrap.cur{cursor:none}
.gm-click-beat .fo-logo{transform:none;font-size:calc(var(--u)*10);text-shadow:0 calc(var(--u)*.5) 0 #7a1f55,0 calc(var(--u)*1) 0 #1c1130,calc(var(--u)*.3) 0 0 #1c1130,calc(var(--u)*-.3) 0 0 #1c1130}
.gm-click-beat .fo-logo b{font-size:1em;color:#fff}
.gm-click-beat .fo-free{position:absolute;top:calc(var(--u)*6);bottom:calc(var(--u)*7);left:4%;right:4%;width:auto;height:auto;margin:0}
.gm-click-beat .por .fo-ui{--u:2.6cqw}
.gm-click-beat .por .fo-rows{max-height:70%;margin-top:calc(var(--u)*2)}
.gm-click-beat .por .fo-b.row{font-size:calc(var(--u)*1.55);padding:calc(var(--u)*.6) calc(var(--u)*1.2)}
.gm-click-beat .por .fo-free{top:calc(var(--u)*5);bottom:calc(var(--u)*7.5)}
.gm-click-beat .por .fo-list{flex:.8}
.gm-click-beat .por .fo-info{flex:1.2;padding:calc(var(--u)*1);gap:calc(var(--u)*.7)}
.gm-click-beat .por .fo-info h3{font-size:calc(var(--u)*2.3)}
.gm-click-beat .por .fo-info p{font-size:calc(var(--u)*1.3)}
.gm-click-beat .por .os-st div{font-size:calc(var(--u)*1.2);padding:calc(var(--u)*.3)}
.gm-click-beat .por .os-st b{font-size:calc(var(--u)*1.7)}
.gm-click-beat .por .fo-diffs .fo-b{min-width:0;padding:calc(var(--u)*.5) calc(var(--u)*1);font-size:calc(var(--u)*1.6)}
.gm-click-beat .por .os-mods .fo-b{font-size:calc(var(--u)*1.3);padding:calc(var(--u)*.45) calc(var(--u)*1)}
.gm-click-beat .por .fo-list .fo-b{padding:calc(var(--u)*.6) calc(var(--u)*1.2);font-size:calc(var(--u)*1.7)}
.gm-click-beat .por .fo-list .fo-b small{font-size:calc(var(--u)*1.1)}
.gm-click-beat .fo-info{justify-content:flex-start;overflow-y:auto;gap:calc(var(--u)*.9);scrollbar-width:thin}
.gm-click-beat .fo-info>*{flex:none}
.gm-click-beat .fo-diffs{flex-wrap:wrap}
.gm-click-beat .fo-diffs .fo-b{min-width:calc(var(--u)*8)}
.gm-click-beat .fo-diffs .fo-b small{display:block;font:800 .62em/1 system-ui,sans-serif;opacity:.85;margin-top:calc(var(--u)*.25)}
.gm-click-beat .os-st{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--u)*.6);width:100%}
.gm-click-beat .os-st div{background:rgba(255,255,255,.07);border-radius:calc(var(--u)*.8);padding:calc(var(--u)*.5);text-align:center;font:700 calc(var(--u)*1.05)/1.2 system-ui,sans-serif;color:#cfc8ee}
.gm-click-beat .os-st b{display:block;font:900 calc(var(--u)*1.7)/1.15 "Trebuchet MS",system-ui,sans-serif;color:#fff}
.gm-click-beat .os-mods{display:flex;flex-wrap:wrap;gap:calc(var(--u)*.6);justify-content:center}
.gm-click-beat .os-mods .fo-b{min-width:0;padding:calc(var(--u)*.6) calc(var(--u)*1.2);font-size:calc(var(--u)*1.5)}
.gm-click-beat .fo-list .fo-b.sel{box-shadow:0 calc(var(--u)*.4) 0 #0f0720,0 0 0 calc(var(--u)*.25) #ff66ab inset}
.gm-click-beat .fo-b.act{background:linear-gradient(#ff66ab,#a8336f);color:#fff}
.gm-click-beat .fo-pause{top:auto;bottom:calc(var(--u)*1)}
.gm-click-beat .os-skip{position:absolute;right:calc(var(--u)*1.2);bottom:calc(var(--u)*5);z-index:3;min-width:0!important;padding:calc(var(--u)*.7) calc(var(--u)*1.8)!important;font-size:calc(var(--u)*1.8)!important}
.gm-click-beat .por .os-skip{bottom:calc(var(--u)*6)}
.gm-click-beat .os-hist{display:flex;align-items:flex-end;gap:2px;height:calc(var(--u)*4.5);width:calc(var(--u)*40);max-width:100%;border-bottom:2px solid rgba(255,255,255,.35)}
.gm-click-beat .os-hist i{flex:1;background:#47c8ff;border-radius:2px 2px 0 0;min-height:1px}
.gm-click-beat .os-hist i.m{background:#7dff9e}
.gm-click-beat .os-hist i.s{background:#ffb347}
.gm-click-beat .fo-res .fo-rank{font-size:calc(var(--u)*11)}
`;


  const circCache = {};
  function circSpr(col, R) {
    const key = col + '|' + R;
    if (circCache[key]) return circCache[key];
    const S = Math.ceil(R * 2.6), cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const x = cv.getContext('2d');
    x.translate(S / 2, S / 2);
    x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = R * .25;
    x.beginPath(); x.arc(0, 0, R * .94, 0, 7); x.fillStyle = col; x.fill();
    x.shadowBlur = 0;
    const g = x.createRadialGradient(0, -R * .25, R * .05, 0, 0, R);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, R * .94, 0, 7); x.fill();
    x.lineWidth = R * .13; x.strokeStyle = '#fff'; x.beginPath(); x.arc(0, 0, R * .9, 0, 7); x.stroke();
    return circCache[key] = cv;
  }
  const OSU_JV = [100, 40, 15];
  const OSU_JN = ['Perfect', 'Good', 'Okay'];
  const OSU_JC = ['#6fd8ff', '#7dff9e', '#ffb347', '#ff4d5e'];

  function mountOsu(root, api) {
    const por = innerWidth < innerHeight * .9 && root.clientWidth < 760;
    const W = por ? 720 : 960, H = por ? 1040 : 720, SC = por ? 1.36 : 1.5, FX = (W - 512 * SC) / 2, FY = por ? 270 : 72;
    const wrap = document.createElement('div');
    wrap.className = 'fo-wrap ' + (por ? 'por' : 'lan');
    wrap.setAttribute('data-i18n', '');
    wrap.style.width = `min(100%,${W}px,calc((100dvh - var(--goff,250px))*${(W / H).toFixed(4)}))`;
    wrap.style.aspectRatio = W + ' / ' + H;
    root.append(wrap);
    const { canvas, ctx: c, toLocal } = api.canvas(W, H, wrap);
    const ui = document.createElement('div');
    ui.className = 'fo-ui';
    wrap.append(ui);
    const audio = makeAudio(api);
    const sv = Object.assign({ best: {}, o: {}, sel: 0, di: 1, mods: {} }, svObj(api.load()));
    sv.best = svBest(sv.best);
    const O = Object.assign({ cur: 1, trail: true, fx: true, hs: true }, svObj(sv.o));
    sv.o = O;
    O.cur = clamp(+O.cur || 1, .5, 2);
    if (!sv.mods || typeof sv.mods !== 'object') sv.mods = {};
    sv.sel = clamp(sv.sel | 0, 0, OSU_SONGS.length - 1); sv.di = clamp(sv.di | 0, 0, 3);
    const persist = () => api.save(sv);
    let S = { scr: 'menu', fi: 0, d: {}, gesture: false };
    let G = null, calOff = null, calS = SHARED.cal / 1000;
    const inp = { x: 256, y: 192, kz: 0, kx: 0, m: 0, p: {}, np: 0, touch: 0, seen: 0, off: 1 };
    const px = x => FX + x * SC, py = y => FY + y * SC;
    const down = () => !!(inp.kz || inp.kx || inp.m > 0 || inp.np > 0);
    const curId = () => OSU_SONGS[sv.sel];
    const shapes = Array.from({ length: 18 }, (_, i) => { const r = mkRng(i * 7919 + 11); return { x: r() * W, y: r() * (H + 200), s: 26 + r() * 80, k: i % 3, v: 8 + r() * 20, a: r() * 6.28, w: (r() - .5) * .5 }; });
    const demo = [];
    let demoT = 0;

    function menuMusic() {
      if (!S.gesture) return;
      if (audio.playing && audio.S.song && audio.S.song.id === 'menu') return;
      audio.play(SONGS.menu, { loop: true, lead: .08, rate: 1 });
    }
    function previewSong(id) {
      if (!S.gesture) return;
      const s = SONGS[id], sec = s.sections.find(x => x.kiai) || s.sections[1] || s.sections[0];
      const from = sec.start, to = Math.min(s.steps, from + 96);
      const go = () => audio.play(s, { from, to, lead: .06, onEnd: () => { if (S.scr === 'sel' && curId() === id) go(); } });
      go();
    }
    function unlock() {
      if (S.gesture) return;
      S.gesture = true;
      audio.resume();
      if (['menu', 'opts'].includes(S.scr)) menuMusic();
      else if (S.scr === 'sel') previewSong(curId());
    }

    const diffChips = () => `<div class="fo-diffs">${OSU_DIFFS.map((d, i) => { const m = osuMap(curId(), i); return `<button class="fo-b ${sv.di === i ? 'sel' : ''}" style="--c:${d.col}" data-a="d:${i}">${d.n}<small>${osuStarsAdj(m.stars, sv.mods).toFixed(2)} &#9733;</small></button>`; }).join('')}</div>`;
    const rowSt = (label, key, val) => `<div class="fo-b row" data-a="o:${key}:1" data-l="o:${key}:-1" data-r="o:${key}:1"><span>${label}</span><span class="v"><i data-a="o:${key}:-1">&#9664;</i><b>${val}</b><i data-a="o:${key}:1">&#9654;</i></span></div>`;
    const onoff = v => v ? 'On' : 'Off';
    const bestKey = (id, d) => id + ':' + d;
    const modChips = () => `<div class="os-mods">${OSU_MODS.map(m => `<button class="fo-b sm ${sv.mods[m.k] ? 'act' : ''}" data-a="mod:${m.k}" title="${esc(m.d)}">${m.n}</button>`).join('')}</div>`;

    const R = {
      menu: () => `<h1 class="fo-logo" translate="no">CLICK<b>BEAT</b></h1><div class="fo-sub">Click the circles to the beat.<br>Original songs and maps.</div><div class="fo-col" style="min-width:calc(var(--u)*${por ? 28 : 24})"><button class="fo-b pri" data-a="play">Play</button><button class="fo-b" data-a="opts">Options</button></div><div class="fo-hint">${por ? 'Tap the circles. Drag along sliders. Spin on spinners.' : 'Move the mouse, click or press Z / X. Esc pauses.'}</div>`,
      sel: () => {
        let h = '<div class="fo-head">Song select</div><div class="fo-free"><div class="fo-list">';
        OSU_SONGS.forEach(id => { const s = SONGS[id], a = osuMap(id, 0).stars, b = osuMap(id, 3).stars, bs = [3, 2, 1, 0].map(d => sv.best[bestKey(id, d)]).find(Boolean); h += `<button class="fo-b ${id === curId() ? 'sel' : ''}" data-a="sp:${id}" data-f="ss:${id}" data-l="dd:-1" data-r="dd:1"><span>${esc(s.name)}</span><small>${a.toFixed(1)}-${b.toFixed(1)} &#9733;${bs ? ' ' + bs.grade : ''}</small></button>`; });
        return h + `</div><div class="fo-info" id="fi"></div></div><div class="fo-foot"><button class="fo-b ghost" data-a="back">Back</button><button class="fo-b pri" data-a="start">Play</button></div>`;
      },
      opts: () => `<div class="fo-head">Options</div><div class="fo-rows">${rowSt('Volume', 'vol', Math.round(SHARED.vol * 100) + '%')}${rowSt('Audio offset', 'cal', (SHARED.cal > 0 ? '+' : '') + SHARED.cal + ' ms')}<div class="fo-b row" data-a="cal"><span>Calibrate offset</span><span class="v"><b>Tap to the beat</b></span></div>${rowSt('Cursor size', 'cur', O.cur.toFixed(1) + 'x')}${rowSt('Cursor trail', 'trail', onoff(O.trail))}${rowSt('Background effects', 'fx', onoff(O.fx))}${rowSt('Hit sounds', 'hs', onoff(O.hs))}<div class="fo-b row" data-a="reset"><span>Reset records</span><span class="v"><b>${S.d.rs ? 'Press again' : ''}</b></span></div></div><div class="fo-foot"><button class="fo-b ghost" data-a="back">Back</button></div>`,
      cal: () => '<div id="calhost"></div>',
      play: () => '<button class="fo-b ghost fo-pause" data-a="pause">II</button><button class="fo-b pri os-skip" data-a="skip" hidden>Skip</button>',
      pause: () => `<div class="fo-res"><h2>Paused</h2><div class="fo-col"><button class="fo-b pri" data-a="resume">Resume</button><button class="fo-b" data-a="retry">Retry</button><button class="fo-b ghost" data-a="quit">Quit to songs</button></div><div class="fo-hint">${esc(TF('Offset {n} ms (change it in Options)', { n: (SHARED.cal > 0 ? '+' : '') + SHARED.cal }))}</div></div>`,
      resume: d => `<div class="fo-cnt">${d.n}</div>`,
      fail: d => `<div class="fo-res"><h2 style="color:#ff6a5c">You failed</h2><div class="fo-sub">${esc(TF('{s} ({d}) at {n}%. Try Safety Net or an easier difficulty.', { s: d.g.song.name, d: TR(OSU_DIFFS[d.g.di].n), n: Math.round(d.pct) }))}</div><div class="fo-btns"><button class="fo-b pri" data-a="retry">Retry</button><button class="fo-b ghost" data-a="quit">Songs</button></div></div>`,
      res: d => {
        const g = d.g, n = g.n, acc = osuAccOf(n), gr = d.grade, b = sv.best[bestKey(g.id, g.di)];
        const E = g.E, bk = 21, hist = new Array(bk).fill(0);
        g.errs.forEach(e => { hist[clamp(Math.round(e / (E.w5 * 1000) * 10) + 10, 0, 20)]++; });
        const mx = Math.max(1, ...hist);
        const avg = g.errs.length ? g.errs.reduce((a, v) => a + v, 0) / g.errs.length : 0;
        const ur = g.errs.length ? Math.sqrt(g.errs.reduce((a, v) => a + (v - avg) * (v - avg), 0) / g.errs.length) * 10 : 0;
        return `<div class="fo-res"><h2>${esc(g.song.name)} <small style="opacity:.6;font-size:.55em">${OSU_DIFFS[g.di].n}${osuModStr(g.mods) !== 'None' ? ' + ' + osuModStr(g.mods) : ''}</small></h2><div class="fo-rank" style="color:${osuGradeCol(gr)}">${gr}</div><div class="fo-grid"><span>Score</span><b>${fmtNum(g.score)}</b><span>Accuracy</span><b>${acc.toFixed(2)}%</b><span>Perfect / Good</span><b><i style="color:#6fd8ff;font-style:normal">${n[0]}</i> / <i style="color:#7dff9e;font-style:normal">${n[1]}</i></b><span>Okay / Miss</span><b><i style="color:#ffb347;font-style:normal">${n[2]}</i> / <i style="color:#ff4d5e;font-style:normal">${n[3]}</i></b><span>Max combo</span><b>${g.maxCombo}x / ${g.totCombo}x</b><span>Average error / spread</span><b>${avg >= 0 ? '+' : ''}${avg.toFixed(1)} ms / ${ur.toFixed(0)}</b>${d.rec ? '<span>Record</span><b style="color:#ffd23f">NEW BEST</b>' : b ? `<span>Best</span><b>${fmtNum(b.score)} ${b.grade}</b>` : ''}</div><div class="os-hist">${hist.map((v, i) => `<i class="${Math.abs(i - 10) * E.w5 * 100 > E.w1 * 1000 ? 's' : Math.abs(i - 10) * E.w5 * 100 > E.w3 * 1000 ? 'm' : ''}" style="height:${Math.round(100 * v / mx)}%"></i>`).join('')}</div><div class="fo-hint">Hit errors: early on the left, late on the right</div><div class="fo-btns"><button class="fo-b pri" data-a="retry">Retry</button><button class="fo-b ghost" data-a="quit">Songs</button></div></div>`;
      }
    };

    function show(name, d) {
      if (calOff) { calOff(); calOff = null; }
      S.scr = name; S.d = d || {}; S.fi = 0;
      ui.className = 'fo-ui' + (name === 'play' ? ' off' : ['pause', 'res', 'fail', 'resume'].includes(name) ? ' dim' : '');
      wrap.classList.toggle('cur', name === 'play');
      ui.innerHTML = R[name] ? R[name](S.d) : '';
      if (name === 'cal') calOff = calibrator(ui.querySelector('#calhost'), audio, api, { help: 'Press Space, Enter or tap the circle on every tick. The median error of your last taps is your offset. Positive means you hit late.', onDone: () => show('opts') });
      if (name === 'sel') { focusFirst(`[data-f="ss:${curId()}"]`); infoFor(curId()); }
      else focusFirst();
    }
    const focusables = () => [...ui.querySelectorAll('.fo-b:not(.lock):not([disabled]):not(.fo-pause):not(.os-skip)')].filter(e => !e.closest('.cal') && !e.closest('.fo-info'));
    function focusFirst(sel) {
      const list = focusables();
      let i = 0;
      if (sel) { const e = ui.querySelector(sel); if (e) i = Math.max(0, list.indexOf(e)); }
      setFocus(i, true);
    }
    function setFocus(i, silent) {
      const list = focusables();
      if (!list.length) return;
      S.fi = (i + list.length) % list.length;
      list.forEach((e, k) => e.classList.toggle('on', k === S.fi));
      const el = list[S.fi];
      el.scrollIntoView && el.scrollIntoView({ block: 'nearest' });
      if (!silent && el.dataset.f) act(el.dataset.f, el);
    }

    function infoFor(id) {
      const el = ui.querySelector('#fi');
      if (!el) return;
      const s = SONGS[id], m = osuMap(id, sv.di), E = osuEff(m, sv.mods), b = sv.best[bestKey(id, sv.di)];
      const st = osuStarsAdj(m.stars, sv.mods), sl = m.objs.filter(o => o.type === 's').length, sp = m.objs.filter(o => o.type === 'p').length;
      const pr = E.pre / E.rate, arD = pr > 1.2 ? (1.8 - pr) / .12 : 5 + (1.2 - pr) / .15, odD = (80 - E.w3 * 1000 / E.rate) / 6;
      el.style.setProperty('--c', OSU_DIFFS[sv.di].col);
      el.innerHTML = `<h3 style="color:${OSU_DIFFS[sv.di].col}">${esc(s.name)}</h3><p>${Math.round(s.bpm * E.rate)} BPM - ${fmtTime((s.dur) / E.rate)} - ${esc(TF('{n} objects', { n: m.nObj }))}</p>${diffChips()}<div class="os-st"><div><b>${E.cs.toFixed(1)}</b>Size</div><div><b>${arD.toFixed(1)}</b>Approach</div><div><b>${odD.toFixed(1)}</b>Timing</div><div><b>${E.hp.toFixed(1)}</b>Drain</div><div><b>${st.toFixed(2)}</b>Stars</div><div><b>${m.nObj - sl - sp}</b>Circles</div><div><b>${sl}</b>Sliders</div><div><b>${sp}</b>Spinners</div></div>${modChips()}<div class="fo-hint">${b ? esc(TF('Best {s} - {g} - {a}%', { s: fmtNum(b.score), g: b.grade, a: b.acc.toFixed(2) })) : esc(TR('No record yet'))} - ${esc(TF('score x{n}', { n: osuModMult(sv.mods).toFixed(2) }))}</div>`;
      el.querySelectorAll('.fo-diffs .fo-b').forEach(e => e.style.setProperty('--c', OSU_DIFFS[+e.dataset.a.split(':')[1]].col));
    }
    const refreshList = () => { if (S.scr !== 'sel') return; ui.querySelectorAll('.fo-list .fo-b').forEach(e => e.classList.toggle('sel', e.dataset.a === 'sp:' + curId())); };

    function act(a, el) {
      const p = a.split(':'), k = p[0];
      unlock();
      if (k === 'play') { audio.sfx('ok'); show('sel'); previewSong(curId()); }
      else if (k === 'opts') { audio.sfx('ok'); show('opts'); }
      else if (k === 'back') { audio.sfx('back'); audio.stop(.1); show('menu'); menuMusic(); }
      else if (k === 'ss') { const i = OSU_SONGS.indexOf(p[1]); if (i === sv.sel && audio.playing) return; sv.sel = i; persist(); infoFor(p[1]); refreshList(); previewSong(p[1]); }
      else if (k === 'd') { sv.di = +p[1]; persist(); audio.sfx('tick'); infoFor(curId()); }
      else if (k === 'dd') { sv.di = clamp(sv.di + (+p[1]), 0, 3); persist(); audio.sfx('tick'); infoFor(curId()); }
      else if (k === 'mod') {
        const m = p[1];
        sv.mods[m] = !sv.mods[m];
        if (sv.mods[m] && m === 'EZ') sv.mods.HR = false;
        if (sv.mods[m] && m === 'HR') sv.mods.EZ = false;
        persist(); audio.sfx('tick'); infoFor(curId());
      }
      else if (k === 'start') act('sp:' + curId());
      else if (k === 'sp') { if (S.scr === 'sel' && p[1] !== curId()) { act('ss:' + p[1]); return; } sv.sel = OSU_SONGS.indexOf(p[1]); persist(); audio.sfx('ok'); begin(p[1], sv.di); }
      else if (k === 'o') optStep(p[1], +p[2]);
      else if (k === 'cal') { audio.sfx('ok'); audio.stop(.1); show('cal'); }
      else if (k === 'reset') { if (S.d.rs) { sv.best = {}; persist(); S.d = {}; audio.sfx('ok'); show('opts'); } else { S.d.rs = 1; show('opts'); } }
      else if (k === 'pause') pauseGame();
      else if (k === 'resume') resumeGame();
      else if (k === 'skip') skip();
      else if (k === 'retry') begin(G.id, G.di);
      else if (k === 'quit') { audio.stop(.1); G = null; show('sel'); previewSong(curId()); }
    }
    function optStep(key, d) {
      if (key === 'vol') SHARED.vol = clamp(Math.round((SHARED.vol + d * .1) * 10) / 10, 0, 1);
      else if (key === 'cal') SHARED.cal = SHARED.cal + d * 5;
      else if (key === 'cur') O.cur = clamp(Math.round((O.cur + d * .1) * 10) / 10, .5, 2);
      else O[key] = !O[key];
      calS = SHARED.cal / 1000;
      persist(); audio.sfx('tick');
      const i = S.fi; show('opts'); setFocus(i, true);
    }

    const songT = () => (audio.now() - audio.t0) * audio.rate - calS;

    function begin(id, di) {
      const map = osuMap(id, di), mods = Object.assign({}, sv.mods), E = osuEff(map, mods), pr = osuPrep(map, E);
      calS = SHARED.cal / 1000;
      const dm = 1 + di * .15;
      let tc = 0;
      pr.objs.forEach(o => { tc += o.type === 's' ? 1 + o.ev.length + 1 : o.type === 'p' ? 0 : 1; });
      G = {
        id, di, map, song: map.song, mods, E, objs: pr.objs, breaks: pr.breaks, kiai: pr.kiai, pal: map.pal, ai: 0, hi: 0, vi: 0, hp: 1, hpv: 1, minHp: 1, score: 0, combo: 0, maxCombo: 0, totCombo: tc, n: [0, 0, 0, 0],
        errs: [], errT: [], errJ: [], pops: [], bursts: [], trail: [], dm, mm: osuModMult(mods), state: 'play', paused: false, t: -2, lt: -2, cpop: 0, kf: 0, inBreak: 0, bs: 60 / map.song.bpm, hum: 0, auto: !!mods.AT, deadAt: 0, ended: 0, firstT: pr.objs[0].t, lastE: pr.objs[pr.objs.length - 1].et
      };
      inp.kz = inp.kx = 0;
      show('play');
      audio.play(map.song, { lead: 1.2, rate: E.rate });
      api.score(0);
    }
    function skipTarget(g, T) {
      for (const b of g.breaks) if (T >= b[0] - .3 && T < b[1] - 1.5) return b[1];
      const f = g.firstT - g.E.pre - 1;
      return T < f - 2.5 ? f : 0;
    }
    function skip() {
      const g = G;
      if (!g || g.paused || g.state !== 'play') return;
      const tg = skipTarget(g, g.t);
      if (!tg) return;
      audio.stop(.05);
      audio.play(g.song, { from: Math.floor(tg / g.song.step), lead: .05, rate: g.E.rate });
      audio.sfx('sec');
    }
    function pauseGame() {
      if (!G || G.paused || S.scr !== 'play' || G.state !== 'play') return;
      G.paused = true;
      audio.slideHum(false);
      G.pt = G.t + calS;
      audio.stop(.05);
      show('pause');
    }
    function resumeGame() {
      if (!G || !G.paused) return;
      let n = 3;
      show('resume', { n });
      const tick = () => {
        if (S.scr !== 'resume' || !G || !G.paused) return;
        if (--n <= 0) { G.paused = false; audio.restartAt(G.song, G.pt, G.E.rate); G.lt = songT(); show('play'); return; }
        const e = ui.querySelector('.fo-cnt'); if (e) e.textContent = n;
        audio.sfx('beep'); api.timeout(tick, 650);
      };
      audio.sfx('beep'); api.timeout(tick, 650);
    }

    const gainHp = (g, v) => { g.hp = clamp(g.hp + v, 0, 1); };
    const comboUp = g => { g.combo++; if (g.combo > g.maxCombo) g.maxCombo = g.combo; g.cpop = performance.now(); };
    const comboBreak = g => { if (g.combo >= 20) audio.sfx('sbreak'); g.combo = 0; };
    const popAt = (g, x, y, j) => g.pops.push({ x, y, j, t: performance.now() });
    const addJ = (g, base) => { g.score += Math.round(base * (1 + Math.min(g.combo, 300) / 40) * g.dm * g.mm); };
    function judge(g, o, j, x, y) {
      g.n[j]++;
      if (j < 3) { addJ(g, OSU_JV[j]); gainHp(g, [.045, .022, .006][j]); } else gainHp(g, -(.06 + .012 * g.E.hp));
      popAt(g, x, y, j);
      o.done = 1;
    }
    function hitHead(g, o, dt) {
      const E = g.E, a = Math.abs(dt), j = a <= E.w3 ? 0 : a <= E.w1 ? 1 : 2;
      o.hd = 1; g.errs.push(dt * 1000); g.errT.push(performance.now()); g.errJ.push(j);
      if (O.hs) audio.sfx('hit');
      g.bursts.push({ x: o.x, y: o.y, ci: o.ci, t: performance.now(), k: 0 });
      comboUp(g);
      if (o.type === 'c') judge(g, o, j, o.x, o.y);
      else { o.got++; g.score += 12; gainHp(g, .012); }
    }
    function missHead(g, o) {
      o.hd = 1;
      g.bursts.push({ x: o.x, y: o.y, ci: o.ci, t: performance.now(), k: 1 });
      comboBreak(g);
      if (o.type === 'c') judge(g, o, 3, o.x, o.y); else gainHp(g, -.02);
    }
    function click(ts) {
      const g = G;
      if (!g || g.paused || g.state !== 'play' || g.auto) return;
      const T = (audio.at(ts == null ? performance.now() : ts) - audio.t0) * audio.rate - calS, E = g.E;
      while (g.hi < g.objs.length && (g.objs[g.hi].type === 'p' || g.objs[g.hi].hd)) g.hi++;
      const o = g.objs[g.hi];
      if (!o) return;
      const dt = T - o.t, rr = E.rad * (inp.touch ? 1.15 : 1);
      if (Math.hypot(inp.x - o.x, inp.y - o.y) > rr) return;
      if (dt < -E.w5) { if (-dt <= E.w5 + .09) missHead(g, o); return; }
      if (dt > E.w5) return;
      hitHead(g, o, dt);
    }

    function autoStep(g, T) {
      while (g.hi < g.objs.length && (g.objs[g.hi].type === 'p' || g.objs[g.hi].hd)) g.hi++;
      let i = g.ai;
      while (i < g.objs.length && g.objs[i].done) i++;
      const o = g.objs[i], pv = i ? g.objs[i - 1] : null;
      if (!o) return;
      if (o.type === 'p' && T >= o.t) { const a = T * 32; inp.x = 256 + Math.cos(a) * 70; inp.y = 192 + Math.sin(a) * 70; return; }
      if (o.type === 's' && T >= o.t) { const bp = sliderPos(o, (T - o.t) / (o.et - o.t)); inp.x = bp[0]; inp.y = bp[1]; if (!o.hd) hitHead(g, o, 0); return; }
      const f = pv ? [pv.ex, pv.ey] : [256, 192], ps = pv ? pv.et : o.t - 1, u = clamp((T - ps) / Math.max(.05, o.t - ps), 0, 1), e = u * u * (3 - 2 * u);
      inp.x = f[0] + (o.x - f[0]) * e; inp.y = f[1] + (o.y - f[1]) * e;
      if (o.type === 'c' && T >= o.t && !o.hd) hitHead(g, o, 0);
    }

    function proc(g, T, dtS) {
      const E = g.E;
      const dn = g.auto || down();
      let trk = 0;
      for (let i = g.ai; i < g.objs.length; i++) {
        const o = g.objs[i];
        if (o.t > T + .6) break;
        if (o.done) continue;
        if (o.type === 'c') { if (!o.hd && T > o.t + E.w5 + .008) missHead(g, o); }
        else if (o.type === 's') {
          if (!o.hd && T > o.t + E.w5 + .008) missHead(g, o);
          if (T >= o.t) {
            const bp = sliderPos(o, clamp((T - o.t) / (o.et - o.t), 0, 1));
            o.bx = bp[0]; o.by = bp[1];
            o.trk = g.auto || (dn && Math.hypot(inp.x - bp[0], inp.y - bp[1]) <= E.rad * (o.trk ? 2.4 : 1.1)) ? 1 : 0;
            if (T < o.et) trk = trk || o.trk;
            while (o.ei < o.ev.length && o.ev[o.ei].t <= T) {
              const e = o.ev[o.ei++];
              e.d = 1;
              if (o.trk) {
                e.h = 1; o.got++; comboUp(g);
                if (e.k === 't') { g.score += 4; gainHp(g, .01); if (O.hs) audio.sfx('tickS'); }
                else { g.score += 12; gainHp(g, .015); if (e.k === 'r' && O.hs) audio.sfx('rev'); }
              } else { comboBreak(g); gainHp(g, -.02); if (e.k !== 'e') g.bursts.push({ x: e.x, y: e.y, ci: o.ci, t: performance.now(), k: 2 }); }
            }
            if (T >= o.et) {
              const fr = o.got / o.nel, j = fr >= 1 ? 0 : fr >= .5 ? 1 : fr > 0 ? 2 : 3;
              judge(g, o, j, o.ex, o.ey);
            }
          }
        } else if (T >= o.t) {
          if (T < o.et) {
            const dx = inp.x - 256, dy = inp.y - 192;
            if (Math.hypot(dx, dy) > 6) {
              const a = Math.atan2(dy, dx);
              if (o.la != null) { let d = a - o.la; if (d > Math.PI) d -= 6.2832; else if (d < -Math.PI) d += 6.2832; o.rot += Math.min(.4, Math.abs(d) / 6.2832); }
              o.la = a;
            }
            while (o.rot >= o.fl + 1) { o.fl++; g.score += o.fl <= o.need ? 40 : 250; gainHp(g, .008); audio.sfx('spin', o.fl % 8); }
            if (!o.clr && o.rot >= o.need) { o.clr = 1; audio.sfx('spinOk'); }
          } else {
            const fr = o.rot / o.need, j = fr >= 1 ? 0 : fr >= .9 ? 1 : fr >= .75 ? 2 : 3;
            if (j < 3) comboUp(g); else comboBreak(g);
            judge(g, o, j, 256, 250);
          }
        }
      }
      if (trk !== g.hum) { g.hum = trk; audio.slideHum(!!trk); }
      while (g.ai < g.objs.length && g.objs[g.ai].done) g.ai++;
      g.inBreak = g.breaks.some(b => T >= b[0] && T <= b[1]) ? 1 : 0;
      if (T >= g.firstT - .3 && T <= g.lastE && !g.inBreak && !g.auto) gainHp(g, -E.drain * dtS);
    }

    function update(dt) {
      const g = G;
      if (!g || g.paused || (S.scr !== 'play')) return;
      const T = songT();
      g.t = T;
      const dtS = clamp(T - g.lt, 0, .12);
      g.lt = T;
      if (g.state !== 'play') return;
      if (g.auto) autoStep(g, T);
      proc(g, T, dtS);
      if (g.hp < g.minHp) g.minHp = g.hp;
      g.hpv += (g.hp - g.hpv) * Math.min(1, dt * 9);
      const ki = g.kiai.some(r => T >= r[0] && T < r[1]) ? 1 : 0;
      g.kf += (ki - g.kf) * Math.min(1, dt * 3);
      const sk = skipTarget(g, T), sb = ui.querySelector('.os-skip');
      if (sb) sb.hidden = !sk;
      if (g.hp <= 0 && !g.mods.NF && !g.auto) { fail(g); return; }
      if (g.ai >= g.objs.length && T > g.lastE + .9) finish(g);
      if (Math.floor(T) !== g.ls) { g.ls = Math.floor(T); api.score(g.score); }
    }
    function fail(g) {
      g.state = 'dead'; g.deadAt = performance.now();
      audio.slideHum(false); audio.stop(.35); audio.sfx('fail');
      const pct = 100 * clamp((g.t - g.firstT) / Math.max(1, g.lastE - g.firstT), 0, 1);
      api.timeout(() => { if (G === g && g.state === 'dead') show('fail', { g, pct }); }, 1500);
    }
    function finish(g) {
      if (g.state === 'end') return;
      g.state = 'end';
      audio.slideHum(false); audio.stop(.8);
      const gr = osuGrade(g.n), acc = osuAccOf(g.n);
      let rec = false;
      if (!g.auto) {
        const key = bestKey(g.id, g.di), b = sv.best[key];
        rec = !b || g.score > b.score;
        if (rec) sv.best[key] = { score: g.score, acc: +acc.toFixed(2), grade: gr, mods: osuModStr(g.mods), combo: g.maxCombo };
        persist(); api.submit(Math.max(1, g.score));
      }
      audio.sfx(gr === 'D' ? 'back' : 'rank');
      api.timeout(() => { if (G === g) show('res', { g, grade: gr, rec }); }, 1100);
    }

    function drawBG(t, hue, beat, kf) {
      const gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, `hsl(${hue},40%,${11 + kf * 4}%)`); gr.addColorStop(1, `hsl(${hue + 35},48%,${5 + kf * 3}%)`);
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      if (!O.fx) return;
      c.lineWidth = 3;
      shapes.forEach(s => {
        const y = ((s.y - t * s.v) % (H + 200) + H + 200) % (H + 200) - 100, sz = s.s * (1 + beat * .07);
        c.save(); c.translate(s.x, y); c.rotate(s.a + t * s.w);
        c.strokeStyle = `hsla(${hue + s.k * 40},75%,66%,${.09 + beat * .06 + kf * .07})`;
        c.beginPath();
        if (s.k === 0) { c.moveTo(0, -sz * .6); c.lineTo(sz * .55, sz * .4); c.lineTo(-sz * .55, sz * .4); c.closePath(); }
        else if (s.k === 1) c.arc(0, 0, sz * .5, 0, 7);
        else c.rect(-sz * .4, -sz * .4, sz * .8, sz * .8);
        c.stroke(); c.restore();
      });
    }
    function drawMenuBG() {
      const t = performance.now() / 1000, id = S.scr === 'sel' || S.scr === 'cal' ? curId() : 'paper-planes';
      const hue = OSU_PAL[id] || 330, ph = (t * 1.9) % 1, pal = osuPal(id);
      drawBG(t, S.scr === 'menu' ? 330 : hue, Math.pow(1 - ph, 3), 0);
      if (t - demoT > .5) { demoT = t; const r = mkRng((t * 977) | 0); demo.push({ x: 90 + r() * 330, y: 60 + r() * 270, t, ci: (r() * 4) | 0, n: demo.length % 4 + 1 }); }
      const R0 = 40 * SC * .8;
      for (let i = demo.length - 1; i >= 0; i--) {
        const d = demo[i], age = t - d.t;
        if (age > 1.6) { demo.splice(i, 1); continue; }
        const x = px(d.x), y = py(d.y);
        c.save();
        if (age < 1.1) {
          c.globalAlpha = clamp(age * 3, 0, 1) * .55;
          const sp = circSpr(pal[d.ci], Math.round(R0));
          c.drawImage(sp, x - sp.width / 2, y - sp.height / 2);
          c.strokeStyle = pal[d.ci]; c.lineWidth = R0 * .09; c.beginPath(); c.arc(x, y, R0 * (1 + 3 * (1 - age / 1.1)), 0, 7); c.stroke();
        } else {
          const b = (age - 1.1) / .5;
          c.globalAlpha = clamp(1 - b, 0, 1) * .5;
          const sp = circSpr(pal[d.ci], Math.round(R0)), s2 = 1 + b * .4;
          c.drawImage(sp, x - sp.width * s2 / 2, y - sp.height * s2 / 2, sp.width * s2, sp.height * s2);
        }
        c.restore();
      }
      c.fillStyle = 'rgba(6,3,16,.28)'; c.fillRect(0, 0, W, H);
    }

    function drawSpin(g, o, T, a) {
      const cx = px(256), cy = py(192), base = 150 * SC, p = clamp(o.rot / o.need, 0, 1.4);
      c.save(); c.globalAlpha = a; c.translate(cx, cy);
      const live = T >= o.t, pr = live ? clamp((T - o.t) / (o.et - o.t), 0, 1) : 0;
      const rg = c.createRadialGradient(0, 0, base * .1, 0, 0, base);
      rg.addColorStop(0, 'rgba(255,255,255,.06)'); rg.addColorStop(1, o.clr ? 'rgba(125,255,158,.22)' : 'rgba(255,255,255,.12)');
      c.fillStyle = rg; c.beginPath(); c.arc(0, 0, base, 0, 7); c.fill();
      c.save(); c.rotate(o.rot * 6.2832); c.lineWidth = 6; c.strokeStyle = o.clr ? '#7dff9e' : '#fff';
      for (let k = 0; k < 8; k++) { c.rotate(.7854); c.beginPath(); c.moveTo(base * .35, 0); c.lineTo(base * .6, 0); c.stroke(); }
      c.restore();
      c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(0, 0, base * .93, 0, 7); c.stroke();
      c.strokeStyle = o.clr ? '#7dff9e' : g.pal[o.ci]; c.beginPath(); c.arc(0, 0, base * .93, -1.5708, -1.5708 + 6.2832 * Math.min(1, p)); c.stroke();
      c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, Math.max(14, base * (1 - pr) * .98), 0, 7); c.stroke();
      c.restore();
      if (live) {
        const rps = o.fl / Math.max(.4, (T - o.t) / g.E.rate);
        txt(c, TR(o.clr ? 'CLEAR!' : 'SPIN!'), cx, cy + base * 1.18, por ? 40 : 46, o.clr ? '#7dff9e' : '#fff', 'center', 8);
        txt(c, Math.round(clamp(p, 0, 9.99) * 100) + '%   ' + (rps * 60 | 0) + ' rpm', cx, cy + base * 1.18 + (por ? 40 : 44), por ? 24 : 28, '#e7e0ff', 'center', 6);
      }
    }
    function drawObj(g, o, T, R, hd) {
      const E = g.E, a0 = clamp((T - (o.t - E.pre)) / Math.min(.4, E.pre * .66), 0, 1);
      if (o.type === 'p') { if (T < o.et + .2) drawSpin(g, o, T, T > o.et ? clamp(1 - (T - o.et) / .2, 0, 1) : a0); return; }
      const col = g.pal[o.ci];
      const head = () => {
        if (o.hd) return;
        let a = a0;
        if (hd) a = a0 * (1 - clamp((T - (o.t - E.pre * .6)) / (E.pre * .3), 0, 1));
        if (a <= .01) return;
        const x = px(o.x), y = py(o.y), sp = circSpr(col, Math.round(R));
        c.save(); c.globalAlpha = a;
        c.drawImage(sp, x - sp.width / 2, y - sp.height / 2);
        txt(c, String(o.n), x, y + R * .04, R * 1.0, '#fff', 'center', R * .1);
        if (!hd && T < o.t) {
          const s = 1 + 3 * (1 - clamp((T - (o.t - E.pre)) / E.pre, 0, 1));
          c.globalAlpha = a * .85; c.strokeStyle = col; c.lineWidth = R * .1; c.beginPath(); c.arc(x, y, R * .94 * s, 0, 7); c.stroke();
          c.globalAlpha = a * .5; c.strokeStyle = '#fff'; c.lineWidth = R * .03; c.stroke();
        }
        c.restore();
      };
      if (o.type === 'c') { head(); return; }
      let sa = a0;
      if (hd) sa = a0 * clamp(1 - (T - (o.t - E.pre * .3)) / ((o.et - o.t) + E.pre * .3), 0, 1);
      if (T > o.et) sa *= clamp(1 - (T - o.et) / .2, 0, 1);
      if (sa <= .01) return;
      c.save();
      c.translate(FX, FY); c.scale(SC, SC);
      c.lineCap = c.lineJoin = 'round';
      c.globalAlpha = sa;
      c.lineWidth = E.rad * 2; c.strokeStyle = 'rgba(255,255,255,.95)'; c.stroke(o.pp);
      c.lineWidth = E.rad * 1.72; c.strokeStyle = '#0d0822'; c.stroke(o.pp);
      c.globalAlpha = sa * .32; c.strokeStyle = col; c.stroke(o.pp);
      c.globalAlpha = sa * .16; c.lineWidth = E.rad * .8; c.stroke(o.pp);
      c.restore();
      c.save(); c.globalAlpha = sa;
      let n1 = 0;
      for (let k = o.ei; k < o.ev.length; k++) {
        const e = o.ev[k];
        if (e.k === 't') { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(px(e.x), py(e.y), R * .13, 0, 7); c.fill(); }
        else if (e.k === 'r' && !(n1 & (1 << (e.r % 2)))) {
          n1 |= 1 << (e.r % 2);
          const tip = pathAt(o.path, e.r % 2 ? o.path.L - 16 : 16), ang = Math.atan2(py(tip[1]) - py(e.y), px(tip[0]) - px(e.x));
          c.save(); c.translate(px(e.x), py(e.y)); c.rotate(ang); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = R * .06;
          c.beginPath(); c.moveTo(R * .5, 0); c.lineTo(-R * .35, -R * .42); c.lineTo(-R * .35, R * .42); c.closePath(); c.stroke(); c.fill(); c.restore();
        }
      }
      c.restore();
      if (T >= o.t && T < o.et + .1) {
        const x = px(o.bx != null ? o.bx : o.x), y = py(o.by != null ? o.by : o.y);
        c.save(); c.globalAlpha = sa;
        if (o.trk) { c.fillStyle = 'rgba(255,255,255,.1)'; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = R * .08; c.beginPath(); c.arc(x, y, R * 2.4 * (1 + Math.sin(T * 24) * .015), 0, 7); c.fill(); c.stroke(); }
        const sp = circSpr(col, Math.round(R));
        c.drawImage(sp, x - sp.width / 2, y - sp.height / 2);
        c.restore();
      }
      head();
    }

    function drawPlay() {
      const g = G, T = g.t, bf = T / g.bs, beat = Math.pow(1 - ((bf % 1) + 1) % 1, 3), hue = OSU_PAL[g.id] || 200;
      drawBG(performance.now() / 1000, hue, T > 0 ? beat * .8 : 0, g.kf);
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.roundRect(FX - 6, FY - 6, 512 * SC + 12, 384 * SC + 12, 14); c.fill();
      c.strokeStyle = `rgba(255,255,255,${.07 + g.kf * .2})`; c.lineWidth = 3; c.stroke();
      c.save();
      c.beginPath(); c.rect(0, FY - 90, W, 384 * SC + 180); c.clip();
      if (g.state === 'dead') c.translate(Math.sin(performance.now() / 22) * 3 * Math.max(0, 1 - (performance.now() - g.deadAt) / 600), 0);
      const R = g.E.rad * SC, nowP = performance.now();
      let first = g.vi;
      while (first < g.objs.length && g.objs[first].done && g.objs[first].et + .4 < T) first++;
      g.vi = first;
      let last = first;
      while (last < g.objs.length && g.objs[last].t - g.E.pre <= T) last++;
      for (let i = last - 1; i >= first; i--) drawObj(g, g.objs[i], T, R, !!g.mods.HD);
      g.bursts = g.bursts.filter(b => nowP - b.t < 320);
      g.bursts.forEach(b => {
        const age = (nowP - b.t) / 320, x = px(b.x), y = py(b.y);
        c.save();
        if (b.k === 2) { c.globalAlpha = 1 - age; c.fillStyle = '#ff4d5e'; c.beginPath(); c.arc(x, y, R * .16 * (1 + age), 0, 7); c.fill(); }
        else if (b.k === 0) { const sp = circSpr(g.pal[b.ci], Math.round(R)), s = 1 + age * .45; c.globalAlpha = (1 - age) * .9; c.drawImage(sp, x - sp.width * s / 2, y - sp.height * s / 2, sp.width * s, sp.height * s); }
        else { const sp = circSpr(g.pal[b.ci], Math.round(R)), s = 1 - age * .3; c.globalAlpha = (1 - age) * .6; c.filter = 'grayscale(1)'; c.drawImage(sp, x - sp.width * s / 2, y - sp.height * s / 2, sp.width * s, sp.height * s); }
        c.restore();
      });
      g.pops = g.pops.filter(p => nowP - p.t < 650);
      g.pops.forEach(p => {
        const age = (nowP - p.t) / 650, x = px(p.x), y = py(p.y) - R * 1.1 - age * 18;
        c.save(); c.globalAlpha = clamp(1.7 - age * 1.7, 0, 1) * (p.j === 0 ? .8 : 1);
        txt(c, p.j === 3 ? 'X' : TR(OSU_JN[p.j]), x, y, (por ? 28 : 30) * (p.j === 0 ? .8 : 1.1) * (1 + Math.max(0, .3 - age * 2)), OSU_JC[p.j], 'center', 7);
        c.restore();
      });
      c.restore();
      if (g.inBreak && T > 0) {
        const b = g.breaks.find(r => T >= r[0] && T <= r[1]);
        if (b) { c.save(); c.globalAlpha = .9; txt(c, TR('Break'), W / 2, FY + 384 * SC * .45, por ? 60 : 70, '#fff', 'center', 12); txt(c, Math.ceil(b[1] - T + 1.2) + 's', W / 2, FY + 384 * SC * .45 + (por ? 54 : 62), por ? 30 : 34, '#e7e0ff', 'center', 8); c.restore(); }
      }
      cursor(g);
      hud(g, T);
      if (g.state === 'dead') { c.fillStyle = `rgba(255,40,70,${.28 * Math.max(0, 1 - (performance.now() - g.deadAt) / 1400)})`; c.fillRect(0, 0, W, H); }
    }
    const TRL = Array.from({ length: 40 }, () => ({ x: 0, y: 0, t: -1e9 }));
    let trH = 0;
    function cursor(g) {
      const now = performance.now();
      if (inp.touch && !inp.np && now - inp.seen > 350) return;
      const x = px(inp.x), y = py(inp.y), r = 15 * O.cur * (W / 960) * (down() ? 1.12 : 1);
      if (O.trail) {
        const q = TRL[trH]; q.x = x; q.y = y; q.t = now; trH = (trH + 1) % TRL.length;
        c.save(); c.lineCap = 'round'; c.strokeStyle = '#ff9fd0';
        for (let k = 1; k < TRL.length; k++) {
          const b = TRL[(trH + k - 1) % TRL.length], a = TRL[(trH + k) % TRL.length];
          if (now - b.t > 190) continue;
          const f = 1 - (now - a.t) / 190; c.globalAlpha = f * .55; c.lineWidth = r * 1.5 * f; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(a.x, a.y); c.stroke();
        }
        c.restore();
      }
      c.save();
      c.shadowColor = '#ff66ab'; c.shadowBlur = r * (down() ? 1.8 : 1);
      c.lineWidth = r * .22; c.strokeStyle = '#fff'; c.fillStyle = 'rgba(255,102,171,.45)';
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
      c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .2, 0, 7); c.fill();
      c.restore();
    }
    function hud(g, T) {
      const E = g.E, acc = osuAccOf(g.n), judged = g.n[0] + g.n[1] + g.n[2] + g.n[3], gr = judged ? osuGrade(g.n) : 'SS';
      const bw = por ? W - 56 : 440, bx = 28, by = 30;
      c.save();
      c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.roundRect(bx - 4, by - 4, bw + 8, 26, 13); c.fill();
      const hp = clamp(g.hpv, 0, 1), low = hp < .25 && Math.floor(performance.now() / 160) % 2;
      const gr2 = c.createLinearGradient(bx, 0, bx + bw, 0); gr2.addColorStop(0, '#ff5f6d'); gr2.addColorStop(.35, '#ffd23f'); gr2.addColorStop(1, '#7dff9e');
      c.fillStyle = low ? '#ff2f4a' : gr2; c.beginPath(); c.roundRect(bx, by, Math.max(10, bw * hp), 18, 9); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.roundRect(bx + 2, by + 2, Math.max(6, bw * hp - 4), 5, 3); c.fill();
      const pr = clamp((T - g.firstT) / Math.max(1, g.lastE - g.firstT), 0, 1);
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(bx, by + 30, bw, 4); c.fillStyle = '#fff'; c.fillRect(bx, by + 30, bw * pr, 4);
      c.restore();
      txt(c, String(Math.round(g.score)).padStart(8, '0'), W - 28, por ? 106 : 38, por ? 70 : 52, '#fff', 'right', 8);
      txt(c, acc.toFixed(2) + '%', W - 28, por ? 164 : 90, por ? 36 : 30, '#e7e0ff', 'right', 6);
      txt(c, gr, W - 28 - (por ? 200 : 150), por ? 164 : 90, por ? 36 : 30, osuGradeCol(gr), 'right', 6);
      const ms = OSU_MODS.filter(m => g.mods[m.k]).map(m => TR(m.n)).join(' · ');
      if (ms) txt(c, ms, W - 28, por ? 210 : 128, por ? 26 : 22, '#ffd23f', 'right', 5);
      if (g.auto) txt(c, TR('AUTOPLAY'), W / 2, por ? 70 : 24, 24, '#6fd8ff', 'center', 6);
      const cp = Math.max(0, 1 - (performance.now() - g.cpop) / 160);
      if (g.combo > 0) txt(c, g.combo + 'x', 30, H - (por ? 44 : 40), (por ? 64 : 60) * (1 + cp * .22), '#fff', 'left', 9);
      const ew = por ? 300 : 340, ex = W / 2, ey = H - (por ? 54 : 36), sc2 = ew / 2 / E.w5;
      c.save();
      c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(ex - ew / 2, ey - 6, ew, 12);
      c.fillStyle = 'rgba(255,179,71,.55)'; c.fillRect(ex - ew / 2, ey - 6, ew, 12);
      c.fillStyle = 'rgba(125,255,158,.6)'; c.fillRect(ex - E.w1 * sc2, ey - 6, E.w1 * sc2 * 2, 12);
      c.fillStyle = 'rgba(111,216,255,.75)'; c.fillRect(ex - E.w3 * sc2, ey - 6, E.w3 * sc2 * 2, 12);
      const nowP = performance.now();
      for (let i = g.errs.length - 1; i >= 0 && nowP - g.errT[i] < 4000; i--) {
        const al = clamp(1.4 - (nowP - g.errT[i]) / 2800, 0, 1);
        c.globalAlpha = al; c.fillStyle = g.errJ[i] === 0 ? '#e6fbff' : g.errJ[i] === 1 ? '#d6ffe0' : '#ffe2b5';
        c.fillRect(ex + g.errs[i] / 1000 * sc2 - 1.5, ey - 14, 3, 28);
      }
      c.globalAlpha = 1;
      if (g.errs.length) { const n = Math.min(10, g.errs.length); let s2 = 0; for (let i = 1; i <= n; i++) s2 += g.errs[g.errs.length - i]; const mx = ex + s2 / n / 1000 * sc2; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(mx, ey - 8); c.lineTo(mx - 6, ey - 20); c.lineTo(mx + 6, ey - 20); c.closePath(); c.fill(); }
      c.fillStyle = '#fff'; c.fillRect(ex - 1, ey - 10, 2, 20);
      c.restore();
    }

    function render() {
      if (G && ['play', 'pause', 'resume', 'fail', 'res'].includes(S.scr)) { drawPlay(); return; }
      if (S.scr === 'cal') { c.fillStyle = '#120a26'; c.fillRect(0, 0, W, H); return; }
      drawMenuBG();
    }
    api.loop(dt => {
      audio.tick();
      update(dt);
      render();
    });

    const setPos = e => { const p = toLocal(e); inp.x = (p.x - FX) / SC; inp.y = (p.y - FY) / SC; inp.seen = performance.now(); };
    const kd = e => {
      unlock();
      if (S.scr === 'cal') return;
      if (S.scr === 'play') {
        if (e.code === 'Escape') { e.preventDefault(); pauseGame(); return; }
        if (e.code === 'Space') { e.preventDefault(); skip(); return; }
        if (e.code === 'KeyZ' || e.code === 'KeyX') { e.preventDefault(); if (e.repeat) return; inp[e.code === 'KeyZ' ? 'kz' : 'kx'] = 1; inp.touch = 0; click(e.timeStamp); }
        return;
      }
      if (S.scr === 'pause') { if (e.code === 'Escape') { e.preventDefault(); resumeGame(); } return; }
      if (S.scr === 'resume') { e.preventDefault(); return; }
      if (e.code === 'Escape') { e.preventDefault(); if (S.scr === 'menu') return; if (S.scr === 'sel' || S.scr === 'opts') { act('back'); return; } if (S.scr === 'fail' || S.scr === 'res') act('quit'); return; }
      if (S.scr === 'sel' && /^Digit[1-6]$/.test(e.code)) { e.preventDefault(); act('mod:' + OSU_MODS[+e.code.slice(5) - 1].k); return; }
      const list = focusables();
      if (!list.length) return;
      const el = list[S.fi] || list[0];
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); audio.sfx('tick'); setFocus(S.fi + 1); }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); audio.sfx('tick'); setFocus(S.fi - 1); }
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); if (el.dataset.l) act(el.dataset.l, el); else { audio.sfx('tick'); setFocus(S.fi - 1); } }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); if (el.dataset.r) act(el.dataset.r, el); else { audio.sfx('tick'); setFocus(S.fi + 1); } }
      else if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (!e.repeat) { const a = el.dataset.a; if (a) act(a, el); } }
    };
    const ku = e => { if (e.code === 'KeyZ') inp.kz = 0; else if (e.code === 'KeyX') inp.kx = 0; };
    api.on(window, 'keydown', kd, true);
    api.on(window, 'keyup', ku, true);
    api.on(ui, 'click', e => {
      unlock();
      const t = e.target.closest('[data-a]');
      if (!t || !ui.contains(t)) return;
      const list = focusables(), i = list.indexOf(t.closest('.fo-b'));
      if (i >= 0 && t.dataset.a.indexOf('o:') !== 0 && !t.dataset.a.startsWith('mod:') && !t.dataset.a.startsWith('d:')) { S.fi = i; list.forEach((x, k) => x.classList.toggle('on', k === i)); }
      act(t.dataset.a, t);
    });
    api.on(canvas, 'contextmenu', e => e.preventDefault());
    api.on(canvas, 'pointermove', e => { inp.touch = e.pointerType === 'touch' ? 1 : 0; setPos(e); });
    api.on(canvas, 'pointerdown', e => {
      unlock();
      if (S.scr !== 'play' || !G) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      inp.touch = e.pointerType === 'touch' ? 1 : 0;
      setPos(e);
      if (inp.touch) { inp.p[e.pointerId] = 1; inp.np = Object.keys(inp.p).length; } else inp.m++;
      click(e.timeStamp);
    });
    const up = e => { if (inp.p[e.pointerId]) { delete inp.p[e.pointerId]; inp.np = Object.keys(inp.p).length; } else if (e.pointerType !== 'touch' && inp.m > 0) inp.m--; };
    api.on(canvas, 'pointerup', up);
    api.on(canvas, 'pointercancel', up);
    const autoPause = () => { inp.kz = inp.kx = 0; inp.m = 0; inp.p = {}; inp.np = 0; if (S.scr === 'play' && G && G.state === 'play') pauseGame(); };
    api.on(window, 'blur', autoPause);
    api.on(document, 'visibilitychange', () => { if (document.hidden) autoPause(); });

    (window.__gpdbg = window.__gpdbg || {}).cb = { S: () => S, G: () => G, audio, sv, O, act, inp, click, show, W, H, SC, FX, FY, songT };
    show('menu');
    return {
      destroy() {
        if (calOff) calOff();
        audio.close();
      }
    };
  }


  Ameplay.covers['click-beat'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="os-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a0f4e"/><stop offset=".6" stop-color="#8a2a82"/><stop offset="1" stop-color="#ff66ab"/></linearGradient><radialGradient id="os-c1" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffc2e0"/><stop offset=".6" stop-color="#ff66ab"/><stop offset="1" stop-color="#b3306f"/></radialGradient><radialGradient id="os-c2" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#c8f2ff"/><stop offset=".6" stop-color="#47c8ff"/><stop offset="1" stop-color="#1f7fb0"/></radialGradient><radialGradient id="os-c3" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#d8ffd0"/><stop offset=".6" stop-color="#7dff9e"/><stop offset="1" stop-color="#2f9a52"/></radialGradient></defs><rect width="400" height="300" fill="url(#os-bg)"/><g fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="3"><path d="M30 60l22 40H8z"/><circle cx="350" cy="50" r="26"/><rect x="330" y="200" width="46" height="46" transform="rotate(20 353 223)"/><circle cx="60" cy="240" r="20"/><path d="M200 20l16 28h-32z"/></g><path d="M200 210C250 150 300 250 340 170" fill="none" stroke="#fff" stroke-width="46" stroke-linecap="round" stroke-opacity=".95"/><path d="M200 210C250 150 300 250 340 170" fill="none" stroke="#1a0b36" stroke-width="40" stroke-linecap="round"/><path d="M200 210C250 150 300 250 340 170" fill="none" stroke="#47c8ff" stroke-opacity=".3" stroke-width="40" stroke-linecap="round"/><circle cx="272" cy="198" r="23" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3"/><circle cx="272" cy="198" r="19" fill="url(#os-c2)" stroke="#fff" stroke-width="4"/><circle cx="200" cy="210" r="23" fill="url(#os-c2)" stroke="#fff" stroke-width="5"/><text x="200" y="219" text-anchor="middle" font-family="Trebuchet MS,Arial" font-weight="900" font-size="26" fill="#fff" stroke="#1c1130" stroke-width="2" paint-order="stroke">2</text><circle cx="110" cy="130" r="64" fill="none" stroke="#fff" stroke-width="5" stroke-opacity=".75"/><circle cx="110" cy="130" r="40" fill="url(#os-c1)" stroke="#fff" stroke-width="7"/><text x="110" y="145" text-anchor="middle" font-family="Trebuchet MS,Arial" font-weight="900" font-size="46" fill="#fff" stroke="#1c1130" stroke-width="3" paint-order="stroke">1</text><circle cx="318" cy="96" r="30" fill="url(#os-c3)" stroke="#fff" stroke-width="5"/><text x="318" y="108" text-anchor="middle" font-family="Trebuchet MS,Arial" font-weight="900" font-size="32" fill="#fff" stroke="#1c1130" stroke-width="2" paint-order="stroke">3</text><circle cx="318" cy="96" r="48" fill="none" stroke="#7dff9e" stroke-width="4" stroke-opacity=".8"/><g transform="translate(150 178)"><circle r="14" fill="#ff66ab" fill-opacity=".5" stroke="#fff" stroke-width="3"/><circle r="3" fill="#fff"/></g></svg>`;

  (window.__gpdbg = window.__gpdbg || {}).olib = { osuMap, osuEff, osuPrep, OSU_SONGS };

  Ameplay.register({
    id: 'click-beat',
    title: "osu!",
    category: 'Skill',
    tint: '#ff66ab',
    blurb: 'Click the circles to the beat: sliders, spinners, eight original songs with maps in four difficulties, modifiers and a timing meter.',
    help: 'Move the mouse and click the circles with <kbd>Z</kbd> <kbd>X</kbd> or the mouse buttons · hold and follow sliders · spin the spinners · tap and drag on a phone · <kbd>Space</kbd> skip · <kbd>Esc</kbd> pause · modifiers on song select (keys 1 to 6) · calibrate the audio offset in Options',
    better: 'high',
    width: 980,
    ownPause: true,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="26" r="11"/><circle cx="24" cy="26" r="19" opacity=".5"/><path d="M36 42c6-2 10 4 16-2" stroke-width="5" opacity=".6"/><circle cx="52" cy="40" r="3"/></svg>',
    css: OSU_CSS,
    mount: mountOsu
  });

})();
