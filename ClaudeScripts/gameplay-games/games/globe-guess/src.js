(() => {
  'use strict';

  const WORLD = '@@WORLD@@';
  const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt'];
  const CONTS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const D2R = Math.PI / 180, MI = 0.621371, FOV = 38, ZMIN = 1.22, ZMAX = 6, ZDEF = 3.85;
  const MARK_AREA = 5000, EPOCH = 20429;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const T = (s, o) => {
    let v = s;
    try { if (window.gpI18n && typeof gpI18n.t === 'function') v = gpI18n.t(s); } catch (e) {}
    v = typeof v === 'string' ? v : s;
    return o ? v.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : v;
  };
  const langIx = () => { let l = 'en'; try { l = (window.gpI18n && gpI18n.lang) || document.documentElement.lang || 'en'; } catch (e) {} const i = LANGS.indexOf(String(l).slice(0, 2)); return i < 0 ? 0 : i; };
  const locale = () => LANGS[langIx()];
  const nf = n => { try { return new Intl.NumberFormat(locale()).format(n); } catch (e) { return String(n); } };
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`´.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^the /, '').replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte');
  const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  let DATA = null;
  function data() {
    if (DATA) return DATA;
    const W = typeof WORLD === 'string' ? JSON.parse(WORLD) : WORLD;
    const BI = new Int8Array(128);
    for (let k = 0; k < 64; k++) BI[B64.charCodeAt(k)] = k;
    const s = W.a;
    let i = 0;
    const rd = () => { let r = 0, m = 1, v; do { v = BI[s.charCodeAt(i++)]; r += (v & 31) * m; m *= 32; } while (v >= 32 && i < s.length); return r; };
    const zz = n => n % 2 ? -(n + 1) / 2 : n / 2;
    const arcs = [];
    while (i < s.length) {
      const n = zz(rd()), a = new Float32Array(2 * n);
      let x = 0, y = 0;
      for (let k = 0; k < n; k++) { x += zz(rd()); y += zz(rd()); a[2 * k] = x / W.q; a[2 * k + 1] = y / W.q; }
      arcs.push(a);
    }
    const ring = refs => {
      const out = [];
      refs.forEach((ref, ri) => {
        const a = arcs[ref < 0 ? ~ref : ref], n = a.length / 2;
        for (let k = 0; k < n; k++) {
          if (ri && !k) continue;
          const j = ref < 0 ? n - 1 - k : k;
          out.push(a[2 * j], a[2 * j + 1]);
        }
      });
      if (out.length > 4 && out[0] === out[out.length - 2] && out[1] === out[out.length - 1]) out.length -= 2;
      let off = 0, hit = false;
      const un = out.slice();
      for (let k = 2; k <= out.length; k += 2) {
        const x = k < out.length ? out[k] : out[0], d = x - out[k - 2];
        if (d > 180) { off -= 360; hit = true; } else if (d < -180) { off += 360; hit = true; }
        if (k < out.length) un[k] = out[k] + off;
      }
      return new Float32Array(hit && Math.abs(off) < 1 ? un : out);
    };
    const units = W.u.map((r, idx) => {
      const polys = r[9].map(p => {
        const rings = p.map(ring);
        let x0 = 999, y0 = 999, x1 = -999, y1 = -999;
        const o = rings[0];
        for (let k = 0; k < o.length; k += 2) { if (o[k] < x0) x0 = o[k]; if (o[k] > x1) x1 = o[k]; if (o[k + 1] < y0) y0 = o[k + 1]; if (o[k + 1] > y1) y1 = o[k + 1]; }
        for (let h = 1; h < rings.length; h++) {
          const hr = rings[h];
          let a = 999, b = -999;
          for (let k = 0; k < hr.length; k += 2) { if (hr[k] < a) a = hr[k]; if (hr[k] > b) b = hr[k]; }
          const sh = x1 > 180 && b < x0 ? 360 : x0 < -180 && a > x1 ? -360 : 0;
          if (sh) for (let k = 0; k < hr.length; k += 2) hr[k] += sh;
        }
        return { rings, bb: [x0, y0, x1, y1] };
      });
      return { i: idx, code: r[0], type: r[1], cont: r[2], area: r[3], lon: r[4], lat: r[5], rad: r[6], names: r[7], alias: r[8] ? r[8].split('|') : [], polys };
    });
    const G = units.filter(u => u.type < 2).length;
    const dk = (a, b) => {
      if (a === b) return 0;
      if (a > b) { const t = a; a = b; b = t; }
      const k = a * G - a * (a + 1) / 2 + (b - a - 1);
      const v = BI[W.d.charCodeAt(2 * k)] * 64 + BI[W.d.charCodeAt(2 * k + 1)];
      return v < 1000 ? v : 1000 + (v - 1000) * 10;
    };
    const entries = [], exact = new Map();
    units.forEach(u => {
      if (u.type > 1) return;
      const add = (txt, lang) => {
        const k = norm(txt);
        if (!k) return;
        const c = k.replace(/ /g, '');
        entries.push({ u: u.i, k, c, lang, txt });
        if (!exact.has(c)) exact.set(c, u.i);
      };
      u.names.forEach((n, li) => add(n, li));
      u.alias.forEach(n => add(n, -1));
    });
    const sov = units.filter(u => u.type === 0).map(u => u.i);
    const perm = sov.slice(), rnd = mulberry(0x61b1e);
    for (let k = perm.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); const t = perm[k]; perm[k] = perm[j]; perm[j] = t; }
    const byCode = new Map(units.map(u => [u.code, u.i]));
    DATA = { arcs, kinds: W.k, units, G, dk, entries, exact, sov, perm, byCode };
    return DATA;
  }

  const HEAT = [[0, '#8a0f2e'], [150, '#c0234a'], [500, '#d23f86'], [1200, '#b25bc9'], [2500, '#9a86e3'], [4500, '#a7b4ee'], [7500, '#c9d9f6'], [12000, '#eaf1fb']];
  const HEAT_CB = [[0, '#08306b'], [150, '#0b4a8f'], [500, '#1f6db3'], [1200, '#3f8fca'], [2500, '#6cb0dc'], [4500, '#9ccbe8'], [7500, '#c9e1f3'], [12000, '#eef6fd']];
  const WIN = '#1f9d55', WIN_CB = '#f2b01e';
  const hex = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const toHex = c => '#' + c.map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  const heat = (km, cb) => {
    const S = cb ? HEAT_CB : HEAT;
    if (km <= S[0][0]) return hex(S[0][1]);
    for (let k = 1; k < S.length; k++) {
      if (km <= S[k][0]) { const t = (km - S[k - 1][0]) / (S[k][0] - S[k - 1][0]), a = hex(S[k - 1][1]), b = hex(S[k][1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    }
    return hex(S[S.length - 1][1]);
  };
  const emo = (km, win) => win ? '\u{1F7E9}' : km < 500 ? '\u{1F7E5}' : km < 2000 ? '\u{1F7EA}' : km < 5000 ? '\u{1F7E6}' : '⬜';

  const ICON = {
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.7-2.5 2.3-2.5 3.9M12 17.2h.01"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.6-.2 4.5 1.4 5 4.4"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v5h-5"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>'
  };

  const CSS = `
.gm-globe-guess{display:block;min-height:0;padding:0;color:#17142b;font-family:var(--sans,Nunito,system-ui,sans-serif)}
.gm-globe-guess .gb{display:flex;gap:14px;align-items:stretch;width:100%}
.gm-globe-guess .gb-stage{position:relative;flex:1 1 auto;min-width:0;height:clamp(340px,calc(100dvh - var(--goff,250px)),640px);border-radius:22px;overflow:hidden;background:radial-gradient(circle at 50% 46%,#ffffff 0%,#f1f0fb 52%,#e3e1f3 100%);touch-action:none;cursor:grab;outline:0}
.gm-globe-guess .gb-stage.drag{cursor:grabbing}
.gm-globe-guess .gb-stage canvas{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;aspect-ratio:auto!important;border-radius:0;background:transparent}
.gm-globe-guess .gb-tip{position:absolute;left:0;top:0;z-index:3;pointer-events:none;padding:6px 11px 7px;border-radius:12px;background:rgba(23,20,43,.88);color:#fff;font:800 13px/1.25 var(--sans,system-ui);white-space:nowrap;transform:translate(-50%,calc(-100% - 12px));opacity:0;transition:opacity .15s;box-shadow:0 8px 20px -8px rgba(23,20,43,.5)}
.gm-globe-guess .gb-tip.on{opacity:1}
.gm-globe-guess .gb-tip small{display:block;font-weight:700;opacity:.78;font-size:11.5px}
.gm-globe-guess .gb-tip::after{content:"";position:absolute;left:var(--ax,50%);bottom:-5px;width:10px;height:10px;margin-left:-5px;background:inherit;transform:rotate(45deg);border-radius:2px}
.gm-globe-guess .gb-tip.below::after{bottom:auto;top:-5px}
.gm-globe-guess .gb-zoom{position:absolute;right:12px;bottom:12px;z-index:2;display:flex;flex-direction:column;gap:6px}
.gm-globe-guess .gb-zoom button,.gm-globe-guess .gb-ibtn{display:grid;place-items:center;width:38px;height:38px;padding:0;border:1px solid #e6e2f6;border-radius:12px;background:rgba(255,255,255,.9);color:#3d3858;cursor:pointer;box-shadow:0 4px 12px -6px rgba(40,24,110,.35);touch-action:manipulation}
.gm-globe-guess .gb-zoom button:hover,.gm-globe-guess .gb-ibtn:hover{color:#6d4cf5;border-color:#cfc6fb}
.gm-globe-guess .gb-zoom svg,.gm-globe-guess .gb-ibtn svg{width:18px;height:18px}
.gm-globe-guess .gb-chip{position:absolute;left:12px;top:12px;z-index:2;display:flex;align-items:center;gap:7px;max-width:calc(100% - 24px);padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.9);border:1px solid #e6e2f6;font:800 12.5px/1 var(--sans,system-ui);color:#3d3858;pointer-events:none}
.gm-globe-guess .gb-chip i{width:8px;height:8px;border-radius:50%;background:#6d4cf5;flex:none}
.gm-globe-guess .gb-legend{position:absolute;left:12px;bottom:12px;z-index:2;display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:rgba(255,255,255,.88);border:1px solid #e6e2f6;font:800 11px/1 var(--sans,system-ui);color:#5f5b75;pointer-events:none}
.gm-globe-guess .gb-legend b{display:block;width:90px;height:8px;border-radius:99px}
.gm-globe-guess .gb-wait{position:absolute;inset:0;z-index:4;display:grid;place-items:center;font:800 14px var(--sans,system-ui);color:#6b6785;pointer-events:none}
.gm-globe-guess .gb-side{position:relative;width:340px;flex:none;display:flex;flex-direction:column;gap:10px;min-height:0}
.gm-globe-guess .gb-tabs{display:flex;padding:4px;gap:4px;border-radius:14px;background:#f1eeff}
.gm-globe-guess .gb-tabs button{flex:1 1 auto;min-width:0;height:36px;padding:0 8px;border:0;border-radius:10px;background:transparent;color:#5f5b75;font:800 13px/1 var(--sans,system-ui);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;touch-action:manipulation}
.gm-globe-guess .gb-tabs button[aria-pressed="true"]{background:#fff;color:#17142b;box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(109,76,245,.45)}
.gm-globe-guess .gb-sub{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:20px;font:800 12.5px/1.3 var(--sans,system-ui);color:#6b6785}
.gm-globe-guess .gb-sub b{color:#17142b}
.gm-globe-guess .gb-new{position:relative;flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;margin:-4px 0;padding:0 11px 0 9px;border:0;border-radius:99px;background:#ece7ff;color:#5b3fe0;font:800 12.5px/1 var(--sans,system-ui);cursor:pointer;white-space:nowrap;touch-action:manipulation}
.gm-globe-guess .gb-new:hover{background:#e0d8ff}
.gm-globe-guess .gb-new:focus-visible{outline:2px solid #6d4cf5;outline-offset:2px}
.gm-globe-guess .gb-new svg{width:14px;height:14px;flex:none}
.gm-globe-guess .gb-new[hidden]{display:none}
.gm-globe-guess .gb-subl{min-width:0}
.gm-globe-guess .gb-card .g-ov-stats div{display:flex;flex-direction:column;justify-content:space-between}
.gm-globe-guess .gb-form{position:relative;display:flex;gap:8px}
.gm-globe-guess .gb-form .g-input{flex:1;min-width:0;height:46px;font-size:16px;font-weight:700}
.gm-globe-guess .gb-form .g-btn{height:46px;padding:0 18px}
.gm-globe-guess .gb-form.shake{animation:gbShake .4s}
.gm-globe-guess .gb-sug{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:6;display:none;max-height:300px;overflow-y:auto;padding:6px;border-radius:14px;background:#fff;border:1px solid #e6e2f6;box-shadow:0 18px 40px -16px rgba(40,24,110,.45)}
.gm-globe-guess .gb-sug.on{display:block}
.gm-globe-guess .gb-sug button{display:flex;align-items:baseline;gap:8px;width:100%;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:#17142b;font:800 14.5px/1.2 var(--sans,system-ui);text-align:left;cursor:pointer;touch-action:manipulation}
.gm-globe-guess .gb-sug button small{font-weight:700;color:#8a85a6;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-globe-guess .gb-sug button.hi,.gm-globe-guess .gb-sug button:hover{background:#f1eeff}
.gm-globe-guess .gb-sug button.done{color:#a7a2c0}
.gm-globe-guess .gb-msg{min-height:18px;font:800 12.5px/1.35 var(--sans,system-ui);color:#6b6785}
.gm-globe-guess .gb-msg.bad{color:#d93a4a}
.gm-globe-guess .gb-msg.good{color:#1f9d55}
.gm-globe-guess .gb-sum{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gm-globe-guess .gb-sum div{padding:9px 12px;border-radius:14px;background:#fbfaff;border:1px solid #ece8fb}
.gm-globe-guess .gb-sum span{display:block;font:900 10.5px/1 var(--sans,system-ui);letter-spacing:.08em;text-transform:uppercase;color:#6b6785}
.gm-globe-guess .gb-sum b{display:block;margin-top:5px;font:900 19px/1.1 var(--sans,system-ui);font-variant-numeric:tabular-nums;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-globe-guess .gb-hint{display:none;padding:9px 12px;border-radius:12px;background:#fff8e1;border:1px solid #f5e1a4;font:800 13px/1.35 var(--sans,system-ui);color:#6b5310}
.gm-globe-guess .gb-hint.on{display:block}
.gm-globe-guess .gb-tools{display:flex;gap:6px}
.gm-globe-guess .gb-tools .g-btn{flex:1 1 auto;min-width:0;height:36px;padding:0 8px;font-size:13px;gap:5px}
.gm-globe-guess .gb-tools .g-btn span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-globe-guess .gb-tools .g-btn[aria-label]{flex:none;width:34px;padding:0}
.gm-globe-guess .gb-tools .g-btn svg{width:15px;height:15px;flex:none}
.gm-globe-guess .gb-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font:900 11px/1 var(--sans,system-ui);letter-spacing:.08em;text-transform:uppercase;color:#6b6785}
.gm-globe-guess .gb-sort{display:flex;gap:2px;padding:3px;border-radius:10px;background:#f1eeff}
.gm-globe-guess .gb-sort button{height:26px;padding:0 9px;border:0;border-radius:8px;background:transparent;color:#5f5b75;font:800 11.5px/1 var(--sans,system-ui);letter-spacing:0;text-transform:none;cursor:pointer;touch-action:manipulation}
.gm-globe-guess .gb-sort button[aria-pressed="true"]{background:#fff;color:#17142b;box-shadow:0 1px 2px rgba(31,29,43,.1)}
.gm-globe-guess .gb-list{flex:1 1 0;min-height:90px;overflow-y:auto;margin:0;padding:0 2px 0 0;list-style:none;scrollbar-width:thin;scrollbar-color:#e6e2f6 transparent}
.gm-globe-guess .gb-list li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;font:800 14px/1.2 var(--sans,system-ui);cursor:pointer;touch-action:manipulation}
.gm-globe-guess .gb-list li:hover{background:#f6f4ff}
.gm-globe-guess .gb-list li.new{animation:gbIn .45s var(--ease,ease-out)}
.gm-globe-guess .gb-list i{width:16px;height:16px;flex:none;border-radius:5px;box-shadow:inset 0 0 0 1px rgba(23,20,43,.12)}
.gm-globe-guess .gb-list .n{flex:1;min-width:0;overflow-wrap:break-word}
.gm-globe-guess .gb-list .k{font-variant-numeric:tabular-nums;color:#5f5b75;white-space:nowrap}
.gm-globe-guess .gb-list .no{width:22px;text-align:right;color:#a7a2c0;font-size:12px;font-variant-numeric:tabular-nums}
.gm-globe-guess .gb-list li.win{background:#e8f7ee}
.gm-globe-guess .gb-list li.win .k{color:#1f9d55}
.gm-globe-guess .gb-empty{padding:16px 10px;text-align:center;font:700 13px/1.5 var(--sans,system-ui);color:#8a85a6}
.gm-globe-guess .gb-race{display:none;flex-direction:column;gap:4px;padding:8px;border-radius:14px;background:#fbfaff;border:1px solid #ece8fb;max-height:150px;overflow-y:auto}
.gm-globe-guess .gb-race.on{display:flex}
.gm-globe-guess .gb-race div{display:flex;align-items:center;gap:8px;padding:4px 6px;font:800 13px/1.2 var(--sans,system-ui)}
.gm-globe-guess .gb-race div span{flex:1 1 0;min-width:72px;overflow-wrap:anywhere}
.gm-globe-guess .gb-race div em{flex:0 1 auto;font-style:normal;color:#6b6785;font-size:12px;text-align:right}
.gm-globe-guess .gb-race div.me span{color:#6d4cf5}
.gm-globe-guess .gb-race div.won em{color:#1f9d55}
.gm-globe-guess .gb-race i{width:22px;height:22px;flex:none;display:grid;place-items:center;border-radius:50%;background:#ece8ff;color:#6d4cf5;font:900 10px/1 var(--sans,system-ui);font-style:normal}
.gm-globe-guess .gb-end{display:none;gap:8px}
.gm-globe-guess .gb-end.on{display:flex}
.gm-globe-guess .gb-end .g-btn{flex:1;height:42px;padding:0 14px}
.gm-globe-guess .gb-modal{z-index:20;padding:16px;overflow-y:auto;place-items:safe center;grid-template-columns:minmax(0,1fr)}
.gm-globe-guess .gb-modal.tall{place-items:start center}
.gm-globe-guess .gb-card{position:relative;width:100%;min-width:0;max-width:440px;padding:24px 22px 20px;border-radius:24px;background:#fff;box-shadow:0 24px 60px -24px rgba(40,24,110,.45);text-align:center}
.gm-globe-guess .gb-card .g-ov-title{font-size:clamp(26px,4vw,36px);margin-bottom:8px}
.gm-globe-guess .gb-card .g-ov-kicker{max-width:calc(100% - 64px)}
.gm-globe-guess .gb-card .g-ov-text{margin-bottom:14px}
.gm-globe-guess .gb-card .g-ov-stats{margin-bottom:14px}
.gm-globe-guess .gb-close{position:absolute;right:12px;top:12px;width:34px;height:34px;padding:0;border-radius:50%}
.gm-globe-guess .gb-close svg{width:16px;height:16px}
:fullscreen .gm-globe-guess{background:#f6f4ff;border-radius:16px;box-shadow:0 0 0 12px #f6f4ff}
:-webkit-full-screen .gm-globe-guess{background:#f6f4ff;border-radius:16px;box-shadow:0 0 0 12px #f6f4ff}
.gm-globe-guess .gb-card .g-btn svg,.gm-globe-guess .gb-end .g-btn svg{width:18px;height:18px;flex:none}
.gm-globe-guess .gb-dist{display:flex;flex-direction:column;gap:5px;margin:0 0 16px;text-align:left}
.gm-globe-guess .gb-dist div{display:flex;align-items:center;gap:8px;font:800 12px/1 var(--sans,system-ui);color:#5f5b75}
.gm-globe-guess .gb-dist span{width:44px;text-align:right;font-variant-numeric:tabular-nums}
.gm-globe-guess .gb-dist b{display:block;min-width:24px;padding:4px 7px;border-radius:6px;background:#d8d3ef;color:#17142b;text-align:right;font-variant-numeric:tabular-nums}
.gm-globe-guess .gb-dist div.me b{background:#6d4cf5;color:#fff}
.gm-globe-guess .gb-h4{margin:4px 0 8px;font:900 11px/1 var(--sans,system-ui);letter-spacing:.08em;text-transform:uppercase;color:#6b6785;text-align:left}
.gm-globe-guess .gb-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.gm-globe-guess .gb-btns .g-btn{flex:1 1 140px;padding:0 16px}
.gm-globe-guess .gb-opt{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 2px;border-bottom:1px solid #f0edfa;text-align:left;font:800 14px/1.3 var(--sans,system-ui)}
.gm-globe-guess .gb-opt small{display:block;margin-top:3px;font-weight:700;font-size:12px;color:#8a85a6}
.gm-globe-guess .gb-sw{position:relative;flex:none;width:46px;height:28px;border:0;border-radius:999px;background:#d3cfe4;cursor:pointer;transition:background .2s;touch-action:manipulation}
.gm-globe-guess .gb-sw::after{content:"";position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
.gm-globe-guess .gb-sw[aria-pressed="true"]{background:#6d4cf5}
.gm-globe-guess .gb-sw[aria-pressed="true"]::after{transform:translateX(18px)}
.gm-globe-guess .gb-seg{display:flex;gap:2px;padding:3px;border-radius:10px;background:#f1eeff;flex:none}
.gm-globe-guess .gb-seg button{height:30px;padding:0 12px;border:0;border-radius:8px;background:transparent;color:#5f5b75;font:800 13px/1 var(--sans,system-ui);cursor:pointer}
.gm-globe-guess .gb-seg button[aria-pressed="true"]{background:#fff;color:#17142b;box-shadow:0 1px 2px rgba(31,29,43,.1)}
.gm-globe-guess .gb-how{text-align:left;font:600 14px/1.55 var(--sans,system-ui);color:#3d3858}
.gm-globe-guess .gb-how p{margin:0 0 10px}
.gm-globe-guess .gb-scale{display:grid;grid-template-columns:8fr 1fr;gap:6px;margin:4px 0 4px}
.gm-globe-guess .gb-scale b{display:flex;height:12px;border-radius:99px;overflow:hidden}
.gm-globe-guess .gb-scale i{height:12px;border-radius:99px}
.gm-globe-guess .gb-scale+div{display:grid;grid-template-columns:4fr 4fr 1fr;gap:6px;font:800 11px/1.2 var(--sans,system-ui);color:#8a85a6;margin-bottom:12px}
.gm-globe-guess .gb-scale+div span:nth-child(2){text-align:right}
.gm-globe-guess .gb-scale+div span:nth-child(3){text-align:center}
.gm-globe-guess .gb-credit{margin-top:12px;padding-top:10px;border-top:1px solid #f0edfa;font:700 11.5px/1.5 var(--sans,system-ui);color:#8a85a6}
.gm-globe-guess .gb-share{white-space:pre-line;overflow-wrap:anywhere;margin:0 0 14px;padding:10px;border-radius:12px;background:#f6f4ff;font:700 13px/1.5 var(--sans,system-ui);color:#3d3858;text-align:center}
.gm-globe-guess .gb-menu{position:absolute;z-index:8;display:none;flex-direction:column;min-width:220px;padding:6px;border-radius:14px;background:#fff;border:1px solid #e6e2f6;box-shadow:0 18px 40px -16px rgba(40,24,110,.45)}
.gm-globe-guess .gb-menu.on{display:flex}
.gm-globe-guess .gb-menu button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:#17142b;font:800 14px/1.2 var(--sans,system-ui);text-align:left;cursor:pointer}
.gm-globe-guess .gb-menu button small{font-weight:700;font-size:12px;color:#8a85a6}
.gm-globe-guess .gb-menu button:hover{background:#f1eeff}
.gm-globe-guess .gb-menu button:disabled{opacity:.45;pointer-events:none}
@keyframes gbShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
@keyframes gbIn{from{opacity:0;transform:translateY(-6px)}}
@media (max-width:760px){
.gm-globe-guess .gb{flex-direction:column;gap:10px}
.gm-globe-guess .gb-stage{flex:none;width:100%;height:min(calc(100vw - 24px),46dvh,520px);min-height:260px;border-radius:18px}
.gm-globe-guess .gb-side{width:100%}
.gm-globe-guess .gb-list{flex:none;max-height:none;overflow:visible}
.gm-globe-guess .gb-sug{max-height:240px}
.gm-globe-guess .gb-legend{display:none}
}
@media (pointer:coarse){.gm-globe-guess .gb-new::after{content:"";position:absolute;left:-4px;right:-4px;top:-8px;bottom:-8px}.gm-globe-guess .gb-tools .g-btn{height:44px}.gm-globe-guess .gb-tools .g-btn[aria-label]{width:44px}.gm-globe-guess .gb-tabs button{height:44px}.gm-globe-guess .gb-sort button{position:relative}.gm-globe-guess .gb-sort button::after{content:"";position:absolute;left:0;right:0;top:-6px;bottom:-6px}.gm-globe-guess .gb-zoom button{width:44px;height:44px}.gm-globe-guess .gb-sort button{min-height:32px}.gm-globe-guess .gb-close{width:44px;height:44px;right:8px;top:8px}.gm-globe-guess .gb-seg button{height:44px}}
@media (pointer:coarse){.gm-globe-guess .gb-list li{min-height:44px}.gm-globe-guess .gb-sug button{min-height:44px;align-items:center}.gm-globe-guess .gb-sw::before{content:"";position:absolute;left:-2px;right:-2px;top:-8px;bottom:-8px}.gm-globe-guess .gb-end .g-btn{height:44px}}
.gm-globe-guess.gb-fit{width:var(--fw)}
.gm-globe-guess.gb-fit .gb{box-sizing:border-box;height:var(--fh);gap:10px;padding:12px}
.gm-globe-guess.gb-fit .gb-side{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
.gm-globe-guess.gb-fit .gb-list{flex:none;min-height:0;max-height:none;overflow:visible}
.gm-globe-guess.gb-fit:not(.gb-fitl) .gb{flex-direction:column}
.gm-globe-guess.gb-fit:not(.gb-fitl) .gb-stage{flex:none;width:100%;height:min(var(--fw),calc(var(--fh) * .46));min-height:0}
.gm-globe-guess.gb-fit:not(.gb-fitl) .gb-side{flex:1 1 0;width:100%}
.gm-globe-guess.gb-fit.gb-fitl .gb{flex-direction:row-reverse}
.gm-globe-guess.gb-fit.gb-fitl .gb-stage{flex:1 1 auto;width:auto;height:auto;min-height:0}
.gm-globe-guess.gb-fit.gb-fitl .gb-side{flex:none;width:min(372px,47%);height:100%}
.gm-globe-guess.gb-fit.gb-fitl .gb-tools{gap:4px}
.gm-globe-guess.gb-fit.gb-fitl .gb-tools .g-btn{padding:0 7px;font-size:12.5px}
@media (max-width:420px){.gm-globe-guess .gb-tools .g-btn{padding:0 7px;font-size:12.5px}.gm-globe-guess .gb-tools .g-btn[aria-label]{width:32px;padding:0}.gm-globe-guess .gb-tabs button{font-size:12.5px}}
@media (pointer:coarse) and (max-width:420px){.gm-globe-guess .gb-tools{gap:4px}.gm-globe-guess .gb-tools .g-btn[aria-label]{width:44px}}
`;

  const HTML = () => `
<div class="gb" data-i18n>
  <div class="gb-stage" tabindex="0" aria-label="Globe. Drag to spin, scroll or pinch to zoom.">
    <div class="gb-chip"><i></i><span class="gb-chipt"></span></div>
    <div class="gb-tip" translate="no"></div>
    <div class="gb-legend"><span>Far</span><b></b><span>Near</span></div>
    <div class="gb-zoom"><button type="button" data-z="in" aria-label="Zoom in">${ICON.plus}</button><button type="button" data-z="out" aria-label="Zoom out">${ICON.minus}</button><button type="button" data-z="home" aria-label="Show the whole globe">${ICON.home}</button></div>
  </div>
  <div class="gb-side">
    <div class="gb-tabs" role="group" aria-label="Mode"><button type="button" data-m="daily">Daily</button><button type="button" data-m="prac">Practice</button><button type="button" data-m="race">Race online</button></div>
    <div class="gb-sub"><span class="gb-subl"></span><span class="gb-subr"></span><button class="gb-new" type="button" data-n="new" hidden>${ICON.next}<span>New country</span></button></div>
    <div class="gb-race"></div>
    <div class="gb-form">
      <input class="g-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" maxlength="60" placeholder="Enter a country name" aria-label="Enter a country name">
      <button class="g-btn" type="button" data-a2="go">Guess</button>
      <div class="gb-sug" translate="no" role="listbox" translate="no"></div>
    </div>
    <div class="gb-msg" aria-live="polite"></div>
    <div class="gb-hint"></div>
    <div class="gb-sum"><div><span>Guesses</span><b class="gb-n">0</b></div><div><span>Closest border</span><b class="gb-best">—</b></div></div>
    <div class="gb-end"></div>
    <div class="gb-tools">
      <button class="g-btn ghost sm" type="button" data-t="hint">${ICON.bulb}<span>Hint</span></button>
      <button class="g-btn ghost sm" type="button" data-t="give">${ICON.flag}<span>Give up</span></button>
      <button class="g-btn ghost sm" type="button" data-t="stats" aria-label="Statistics">${ICON.chart}</button>
      <button class="g-btn ghost sm" type="button" data-t="opts" aria-label="Options">${ICON.gear}</button>
      <button class="g-btn ghost sm" type="button" data-t="how" aria-label="How to play">${ICON.help}</button>
    </div>
    <div class="gb-menu" role="menu"><button type="button" data-h="cont"><span>Reveal the continent</span><small>Marks this game as helped</small></button><button type="button" data-h="letter"><span>Reveal the first letter</span><small>Marks this game as helped</small></button></div>
    <div class="gb-head"><span>Guesses</span><div class="gb-sort" role="group" aria-label="Sort guesses"><button type="button" data-s="dist">Closest</button><button type="button" data-s="order">Order</button></div></div>
    <ul class="gb-list" translate="no"></ul>
  </div>
</div>`;

  const BUCKETS = [[1, 3], [4, 6], [7, 10], [11, 15], [16, 20], [21, 1e9]];
  const bucketOf = n => BUCKETS.findIndex(b => n >= b[0] && n <= b[1]);

  function loadSave(api, D) {
    let s = null;
    try { s = api.load(); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? clamp(Math.floor(v), a, b) : d;
    const codes = (a, max) => Array.isArray(a) ? a.filter(c => typeof c === 'string' && D.byCode.has(c) && D.units[D.byCode.get(c)].type < 2).slice(0, max) : [];
    const o = s.opts && typeof s.opts === 'object' ? s.opts : {};
    const st = s.stats && typeof s.stats === 'object' ? s.stats : {};
    const dist = Array.isArray(st.dist) && st.dist.length === 6 ? st.dist.map(v => num(v, 0, 1e6, 0)) : [0, 0, 0, 0, 0, 0];
    const out = {
      v: 1,
      mode: s.mode === 'prac' ? 'prac' : 'daily',
      opts: { mi: o.mi === true, terr: o.terr === true, cb: o.cb === true, sort: o.sort === 'order' ? 'order' : 'dist', seen: o.seen === true },
      stats: { played: num(st.played, 0, 1e6, 0), wins: num(st.wins, 0, 1e6, 0), cur: num(st.cur, 0, 1e6, 0), max: num(st.max, 0, 1e6, 0), sum: num(st.sum, 0, 1e8, 0), helped: num(st.helped, 0, 1e6, 0), last: num(st.last, 0, 1e6, 0), dist },
      daily: null,
      prac: { played: 0, wins: 0, sum: 0, recent: [], cur: null }
    };
    out.stats.wins = Math.min(out.stats.wins, out.stats.played);
    out.stats.cur = Math.min(out.stats.cur, out.stats.max = Math.max(out.stats.max, out.stats.cur));
    const d = s.daily;
    if (d && typeof d === 'object' && typeof d.day === 'number' && isFinite(d.day)) {
      out.daily = { day: Math.floor(d.day), g: codes(d.g, 400), done: d.done === true, won: d.won === true, gave: d.gave === true, helped: d.helped === true, hc: d.hc === true, hl: d.hl === true };
      if (!out.daily.done) { out.daily.won = false; out.daily.gave = false; }
    }
    const p = s.prac && typeof s.prac === 'object' ? s.prac : {};
    out.prac.played = num(p.played, 0, 1e6, 0);
    out.prac.wins = Math.min(out.prac.played, num(p.wins, 0, 1e6, 0));
    out.prac.sum = num(p.sum, 0, 1e8, 0);
    out.prac.recent = codes(p.recent, 40);
    if (p.cur && typeof p.cur === 'object' && typeof p.cur.a === 'string' && D.byCode.has(p.cur.a) && D.units[D.byCode.get(p.cur.a)].type < 2) {
      out.prac.cur = { a: p.cur.a, g: codes(p.cur.g, 400), helped: p.cur.helped === true, hc: p.cur.hc === true, hl: p.cur.hl === true };
    }
    return out;
  }

  let lastEnd = 0;
  async function mount(root, api) {
    const restarted = Date.now() - lastEnd < 1500;
    const D = data();
    const U = D.units;
    const S = loadSave(api, D);
    const persist = () => { try { api.save(S); } catch (e) {} };
    root.innerHTML = HTML();
    const q = s => root.querySelector(s), qa = s => Array.from(root.querySelectorAll(s));
    const stage = q('.gb-stage'), input = q('.gb-form input'), sug = q('.gb-sug'), msgEl = q('.gb-msg'), list = q('.gb-list'), tip = q('.gb-tip'), menu = q('.gb-menu');
    const wait = document.createElement('div');
    wait.className = 'gb-wait'; wait.textContent = 'Loading the globe…';
    stage.append(wait);

    const G = { mode: S.mode, ans: -1, g: [], over: false, won: false, gave: false, helped: false, hc: false, hl: false, day: 0, pend: new Set(), t0: 0 };
    const R = { on: false, r: 0, me: null, pl: [], s: [], w: null, host: false };
    let modal = null, sugItems = [], sugHi = -1, pickU = -1, pickT = 0, lastShown = -1, flashU = -1, flashT = 0;

    let ac = null;
    const tone = (f, d, type, vol, f2, when) => {
      if (api.muted) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
        const t = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(vol || .1, t + .012);
        g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .05);
      } catch (e) {}
    };
    const SND = {
      guess: km => { const c = clamp(1 - km / 9000, 0, 1); tone(260 + 420 * c, .16, 'triangle', .1); tone(390 + 630 * c, .22, 'sine', .06, 0, .05); },
      win: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { tone(f, .38, 'triangle', .11, 0, i * .09); tone(f * 2, .3, 'sine', .03, 0, i * .09 + .02); }),
      bad: () => tone(160, .16, 'square', .045, 120),
      hint: () => { tone(880, .22, 'sine', .07, 1320); tone(1320, .25, 'sine', .04, 0, .08); },
      lose: () => { tone(392, .24, 'triangle', .09); tone(293.66, .4, 'triangle', .09, 0, .18); },
      tap: () => tone(660, .06, 'sine', .04),
      join: () => tone(740, .12, 'sine', .06, 990)
    };

    const allowed = u => U[u] && U[u].type < 2 && (U[u].type === 0 || (G.mode === 'race' ? R.terr : S.opts.terr));
    const nameOf = u => U[u] ? U[u].names[langIx()] || U[u].names[0] : '';
    const fmtKm = km => S.opts.mi ? nf(Math.round(km * MI)) + ' mi' : nf(Math.round(km)) + ' km';
    const setMsg = (t, cls) => { msgEl.textContent = t || ''; msgEl.className = 'gb-msg' + (cls ? ' ' + cls : ''); };

    const pool = () => U.filter(u => u.type === 0 || (u.type === 1 && S.opts.terr)).map(u => u.i);
    const dailyAns = day => D.perm[((day - EPOCH) % D.perm.length + D.perm.length) % D.perm.length];

    let THREE = null, renderer = null, scene = null, cam = null, globe = null, landGeo = null, landCol = null, ranges = null, markGeo = null, markCol = null, markSize = null, markU = [], oceanMat = null;
    const view = { lon: 10, lat: 25, z: ZDEF, vlon: 0, vlat: 0, anim: null, dirty: true, w: 0, h: 0 };
    const V = {};

    const fill = (u, rgb) => {
      if (!ranges || !U[u]) return;
      const a = ranges[2 * u], n = ranges[2 * u + 1];
      for (let k = a; k < a + n; k++) { landCol[3 * k] = rgb[0]; landCol[3 * k + 1] = rgb[1]; landCol[3 * k + 2] = rgb[2]; }
      if (n) { landGeo.attributes.color.needsUpdate = true; }
      const m = markU.indexOf(u);
      if (m >= 0) { markCol[4 * m] = rgb[0]; markCol[4 * m + 1] = rgb[1]; markCol[4 * m + 2] = rgb[2]; markCol[4 * m + 3] = 1; markGeo.attributes.aCol.needsUpdate = true; }
      view.dirty = true;
    };
    const LAND = hex('#e4e1f0'), LAND_T = hex('#dcd9ea');
    const baseCol = u => U[u].type === 2 || (U[u].type === 1 && !(G.mode === 'race' ? R.terr : S.opts.terr)) ? LAND_T : LAND;
    const paintAll = () => {
      if (!ranges) return;
      U.forEach(u => fill(u.i, baseCol(u.i)));
      markU.forEach((u, m) => { markCol[4 * m + 3] = 0; markSize[m] = allowed(u) ? 1 : 0; });
      if (markGeo) { markGeo.attributes.aCol.needsUpdate = true; markGeo.attributes.aOn.needsUpdate = true; }
      G.g.forEach(x => fill(x.u, x.u === G.ans && G.won ? hex(S.opts.cb ? WIN_CB : WIN) : heat(x.d, S.opts.cb)));
      if (G.over && G.ans >= 0 && !G.won) fill(G.ans, hex(S.opts.cb ? WIN_CB : WIN));
      const lg = q('.gb-legend b');
      if (lg) lg.style.background = 'linear-gradient(90deg,' + (S.opts.cb ? HEAT_CB : HEAT).slice().reverse().map(x => x[1]).join(',') + ')';
    };

    function buildGlobe(gl) {
      THREE = gl.THREE; renderer = gl.renderer;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.outputEncoding = THREE.LinearEncoding;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      stage.prepend(gl.canvas);
      scene = new THREE.Scene();
      cam = new THREE.PerspectiveCamera(FOV, 1, .02, 30);
      globe = new THREE.Group();
      scene.add(globe);
      const V3 = THREE.Vector3;
      V.q = new THREE.Quaternion(); V.qi = new THREE.Quaternion(); V.e = new THREE.Euler(0, 0, 0, 'XYZ'); V.v = new V3(); V.o = new V3(); V.d = new V3(); V.sz = new THREE.Vector2();
      const vs = 'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vP=mv.xyz;gl_Position=projectionMatrix*mv;}';
      oceanMat = new THREE.ShaderMaterial({
        uniforms: { c1: { value: new THREE.Color('#bcd6f5') }, c2: { value: new THREE.Color('#7fa7dc') } },
        vertexShader: vs,
        fragmentShader: 'uniform vec3 c1;uniform vec3 c2;varying vec3 vN;varying vec3 vP;void main(){vec3 n=normalize(vN);vec3 v=normalize(-vP);float f=clamp(dot(n,v),0.0,1.0);vec3 col=mix(c2,c1,pow(f,0.9));vec3 L=normalize(vec3(-0.45,0.55,0.7));float s=pow(max(dot(reflect(-L,n),v),0.0),36.0)*0.16;gl_FragColor=vec4(col+s,1.0);}'
      });
      globe.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), oceanMat));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.13, 64, 32), new THREE.ShaderMaterial({
        side: THREE.BackSide, transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vP=mv.xyz;gl_Position=projectionMatrix*mv;}',
        fragmentShader: 'varying vec3 vN;varying vec3 vP;void main(){float f=dot(normalize(vN),normalize(-vP));float a=pow(clamp(1.0-abs(f)*1.05+0.05,0.0,1.0),2.6);a*=smoothstep(0.0,0.35,abs(f));gl_FragColor=vec4(0.55,0.6,0.98,a*0.55);}'
      }));
      scene.add(halo);
      const grat = [];
      const RG = 1.0012;
      const sp = (lo, la, r, arr) => { const c = Math.cos(la * D2R); arr.push(r * c * Math.sin(lo * D2R), r * Math.sin(la * D2R), r * c * Math.cos(lo * D2R)); };
      for (let la = -60; la <= 60; la += 30) for (let lo = -180; lo < 180; lo += 3) { sp(lo, la, RG, grat); sp(lo + 3, la, RG, grat); }
      for (let lo = -180; lo < 180; lo += 30) for (let la = -84; la < 84; la += 3) { sp(lo, la, RG, grat); sp(lo, la + 3, RG, grat); }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(grat, 3));
      globe.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .28, depthWrite: false })));

      const RL = 1.0028;
      const P = [], IX = [], C = [];
      ranges = new Int32Array(2 * U.length);
      const V2 = THREE.Vector2;
      const pip = (rings, x, y) => {
        let ins = false;
        for (const r of rings) {
          for (let a = 0, b = r.length - 2; a < r.length; b = a, a += 2) {
            const ya = r[a + 1], yb = r[b + 1];
            if ((ya > y) !== (yb > y) && x < (r[b] - r[a]) * (y - ya) / (yb - ya) + r[a]) ins = !ins;
          }
        }
        return ins;
      };
      V.pip = pip;
      const vtx = (lo, la) => { const c = Math.cos(la * D2R); P.push(RL * c * Math.sin(lo * D2R), RL * Math.sin(la * D2R), RL * c * Math.cos(lo * D2R)); return P.length / 3 - 1; };
      U.forEach(u => {
        const start = P.length / 3;
        u.polys.forEach(pg => {
          const rings = pg.rings;
          if (rings[0].length < 6) return;
          const [x0, y0, x1, y1] = pg.bb;
          const toV = r => { const a = []; for (let k = 0; k < r.length; k += 2) a.push(new V2(r[k], r[k + 1])); return a; };
          const contour = toV(rings[0]), holes = rings.slice(1).filter(r => r.length >= 6).map(toV);
          if (x1 - x0 > 4.8 || y1 - y0 > 4.8) {
            const sx = 4, off = .537;
            for (let gx = Math.ceil((x0 - off) / sx) * sx + off; gx < x1; gx += sx) {
              for (let gy = Math.ceil((y0 - off) / sx) * sx + off; gy < y1; gy += sx) if (pip(rings, gx, gy)) holes.push([new V2(gx, gy)]);
            }
          }
          let faces;
          try { faces = THREE.ShapeUtils.triangulateShape(contour, holes); } catch (e) { faces = []; }
          const pts = contour.concat(...holes);
          const base = P.length / 3;
          pts.forEach(p => vtx(p.x, p.y));
          faces.forEach(f => {
            const A = pts[f[0]], B = pts[f[1]], Cc = pts[f[2]];
            const cl = Math.cos((A.y + B.y + Cc.y) / 3 * D2R);
            const L = (p, r) => Math.hypot((p.x - r.x) * cl, p.y - r.y);
            const m = Math.max(L(A, B), L(B, Cc), L(Cc, A), Math.abs(A.x - B.x) * .25, Math.abs(B.x - Cc.x) * .25, Math.abs(Cc.x - A.x) * .25);
            const n = Math.min(24, Math.ceil(m / 4));
            if (n <= 1) { IX.push(base + f[0], base + f[1], base + f[2]); return; }
            const id = [];
            for (let i = 0; i <= n; i++) {
              id.push([]);
              for (let j = 0; i + j <= n; j++) {
                if (!j && !i) { id[i].push(base + f[0]); continue; }
                if (i === n && !j) { id[i].push(base + f[1]); continue; }
                if (!i && j === n) { id[i].push(base + f[2]); continue; }
                id[i].push(vtx(A.x + (B.x - A.x) * i / n + (Cc.x - A.x) * j / n, A.y + (B.y - A.y) * i / n + (Cc.y - A.y) * j / n));
              }
            }
            for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) {
              IX.push(id[i][j], id[i + 1][j], id[i][j + 1]);
              if (i + j + 1 < n) IX.push(id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]);
            }
          });
        });
        ranges[2 * u.i] = start; ranges[2 * u.i + 1] = P.length / 3 - start;
      });
      landGeo = new THREE.BufferGeometry();
      const pa = new Float32Array(P);
      landGeo.setAttribute('position', new THREE.BufferAttribute(pa, 3));
      landGeo.setAttribute('normal', new THREE.BufferAttribute(pa, 3));
      landCol = new Float32Array(P.length);
      landGeo.setAttribute('color', new THREE.BufferAttribute(landCol, 3));
      landGeo.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(IX), 1) : new THREE.BufferAttribute(new Uint16Array(IX), 1));
      V.tris = IX.length / 3; V.verts = P.length / 3;
      const landMat = new THREE.ShaderMaterial({
        vertexColors: true,
        vertexShader: 'varying vec3 vN;varying vec3 vC;varying vec3 vP;void main(){vC=color;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vP=mv.xyz;gl_Position=projectionMatrix*mv;}',
        fragmentShader: 'varying vec3 vN;varying vec3 vC;varying vec3 vP;void main(){vec3 n=normalize(vN);vec3 L=normalize(vec3(-0.45,0.55,0.7));float d=max(dot(n,L),0.0);float f=clamp(dot(n,normalize(-vP)),0.0,1.0);vec3 col=vC*(0.8+0.22*d)+vec3(0.04)*(1.0-f);gl_FragColor=vec4(col,1.0);}'
      });
      globe.add(new THREE.Mesh(landGeo, landMat));
      const BL = [], CL = [], RB = 1.0042;
      for (let k = 0; k < D.arcs.length; k++) {
        const kind = D.kinds[k];
        if (kind === 'i') continue;
        const a = D.arcs[k], out = kind === 'b' ? BL : CL;
        for (let j = 0; j + 3 < a.length; j += 2) {
          const x0 = a[j], y0 = a[j + 1], x1 = a[j + 2], y1 = a[j + 3];
          if (Math.abs(x1 - x0) > 180 || (Math.abs(x0) === 180 && x0 === x1)) continue;
          const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0) * Math.cos((y0 + y1) / 2 * D2R), Math.abs(y1 - y0)) / 1.5));
          for (let s = 0; s < n; s++) { sp(x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n, RB, out); sp(x0 + (x1 - x0) * (s + 1) / n, y0 + (y1 - y0) * (s + 1) / n, RB, out); }
        }
      }
      const lineObj = (arr, col, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op })); };
      globe.add(lineObj(CL, 0x6f6a96, .55), lineObj(BL, 0x6f6a96, .75));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(RL, 48, 4, 0, Math.PI * 2, Math.PI * (1 - 6 / 180), Math.PI * 6 / 180), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(LAND_T[0] * .92, LAND_T[1] * .92, LAND_T[2] * .92) }));
      globe.add(cap);
      markU = U.filter(u => u.type < 2 && u.area < MARK_AREA).map(u => u.i);
      const mp = [], mr = [];
      markCol = new Float32Array(4 * markU.length); markSize = new Float32Array(markU.length);
      markU.forEach(i => { const u = U[i]; sp(u.lon, u.lat, 1.0055, mp); mr.push(Math.max(u.rad * D2R, Math.sqrt(u.area / Math.PI) / 6371)); });
      markGeo = new THREE.BufferGeometry();
      markGeo.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
      markGeo.setAttribute('aRad', new THREE.Float32BufferAttribute(mr, 1));
      markGeo.setAttribute('aCol', new THREE.BufferAttribute(markCol, 4));
      markGeo.setAttribute('aOn', new THREE.BufferAttribute(markSize, 1));
      V.markMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { uPx: { value: 300 }, uDpr: { value: 1 } },
        vertexShader: 'attribute float aRad;attribute vec4 aCol;attribute float aOn;uniform float uPx;uniform float uDpr;varying vec4 vC;varying float vS;void main(){vC=aCol;float s=aRad*uPx;float sz=aOn*(s>6.0?0.0:mix(11.0,13.0,aCol.a))*uDpr;vS=sz;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=sz;}',
        fragmentShader: 'varying vec4 vC;varying float vS;void main(){vec2 p=gl_PointCoord*2.0-1.0;float r=length(p);if(r>1.0)discard;float edge=1.0-smoothstep(0.82,1.0,r);vec3 ring=vec3(0.36,0.33,0.55);float inner=step(r,0.62);vec3 col=mix(ring,vC.rgb,vC.a*step(r,0.74));float a=vC.a>0.5?edge:edge*(inner>0.5?0.0:0.95);gl_FragColor=vec4(col,a);}'
      });
      const pts = new THREE.Points(markGeo, V.markMat);
      pts.renderOrder = 2;
      globe.add(pts);
      paintAll();
      wait.remove();
    }

    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const turnTo = (lon, lat, z, dur) => {
      let dl = ((lon - view.lon) % 360 + 540) % 360 - 180;
      view.anim = { t: 0, d: dur || 1.1, l0: view.lon, a0: view.lat, z0: view.z, dl, a1: clamp(lat, -70, 70), z1: clamp(z == null ? view.z : z, ZMIN, ZMAX) };
      view.vlon = view.vlat = 0; view.dirty = true;
    };
    const zoomFor = u => clamp(1 + Math.max(U[u].rad, 1.2) * D2R * 6.4, 1.55, ZDEF);
    const focus = u => { if (U[u]) turnTo(U[u].lon, U[u].lat, Math.min(Math.max(view.z, zoomFor(u)), Math.max(zoomFor(u), 2.2))); };

    const updateCam = () => {
      const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
      if (!renderer) return;
      renderer.getSize(V.sz);
      const cv = renderer.domElement, pr = renderer.getPixelRatio();
      if (Math.abs(V.sz.x - w) > .5 || Math.abs(V.sz.y - h) > .5 || cv.width !== Math.floor(w * pr) || cv.height !== Math.floor(h * pr)) renderer.setSize(w, h, false);
      if (cam.aspect !== w / h) { cam.aspect = w / h; cam.updateProjectionMatrix(); }
      view.w = w; view.h = h;
      cam.position.set(0, 0, 1 + (view.z - 1) / Math.max(.55, Math.min(1, cam.aspect)));
      cam.lookAt(0, 0, 0);
      V.e.set(view.lat * D2R, -view.lon * D2R, 0, 'XYZ');
      globe.quaternion.setFromEuler(V.e);
      V.qi.copy(globe.quaternion).invert();
      const dz = cam.position.z - 1;
      V.markMat.uniforms.uPx.value = h / (2 * Math.tan(FOV / 2 * D2R) * dz);
      V.markMat.uniforms.uDpr.value = renderer.getPixelRatio();
    };

    const toScreen = (lon, lat, out) => {
      const c = Math.cos(lat * D2R);
      V.v.set(c * Math.sin(lon * D2R), Math.sin(lat * D2R), c * Math.cos(lon * D2R)).applyQuaternion(globe.quaternion);
      const cz = cam.position.z;
      out.vis = V.v.z > 1 / cz + .02;
      const t = Math.tan(FOV / 2 * D2R), dz = cz - V.v.z;
      out.x = (V.v.x / dz / (t * cam.aspect) * .5 + .5) * view.w;
      out.y = (-V.v.y / dz / t * .5 + .5) * view.h;
      return out;
    };
    const SC = { x: 0, y: 0, vis: false };
    const pickAt = (px, py) => {
      if (!globe) return -1;
      const t = Math.tan(FOV / 2 * D2R), nx = (px / view.w * 2 - 1) * t * cam.aspect, ny = -(py / view.h * 2 - 1) * t;
      let best = -1, bd = 16 * 16;
      markU.forEach(u => { if (!allowed(u)) return; toScreen(U[u].lon, U[u].lat, SC); if (!SC.vis) return; const d = (SC.x - px) * (SC.x - px) + (SC.y - py) * (SC.y - py); if (d < bd) { bd = d; best = u; } });
      if (best >= 0) return best;
      V.d.set(nx, ny, -1).normalize();
      const oz = cam.position.z, b = oz * V.d.z, cc = oz * oz - 1, disc = b * b - cc;
      if (disc < 0) return -1;
      const tt = -b - Math.sqrt(disc);
      V.v.set(V.d.x * tt, V.d.y * tt, oz + V.d.z * tt).applyQuaternion(V.qi);
      const lon = Math.atan2(V.v.x, V.v.z) / D2R, lat = Math.asin(clamp(V.v.y, -1, 1)) / D2R;
      for (const u of U) {
        if (u.type > 1) continue;
        for (const pg of u.polys) {
          const bb = pg.bb;
          if (lat < bb[1] || lat > bb[3]) continue;
          for (let w = -360; w <= 360; w += 360) { const x = lon + w; if (x >= bb[0] && x <= bb[2] && V.pip(pg.rings, x, lat)) return u.i; }
        }
      }
      return -1;
    };

    const tipFor = u => {
      const g = G.g.find(x => x.u === u);
      if (g) return '<b>' + esc(nameOf(u)) + '</b><small>' + (u === G.ans && G.won ? esc(T('Mystery country')) : esc(fmtKm(g.d))) + '</small>';
      if (G.over && G.ans >= 0) return '<b>' + esc(nameOf(u)) + '</b>' + (u === G.ans ? '<small>' + esc(T('Mystery country')) + '</small>' : '<small>' + esc(fmtKm(D.dk(u, G.ans))) + '</small>');
      return '';
    };
    let tipWH = null;
    const showTip = u => { pickU = u; pickT = performance.now(); const h = u >= 0 ? tipFor(u) : ''; tip.innerHTML = h; tipWH = null; lastShown = h ? u : -1; view.dirty = true; if (!h) tip.classList.remove('on'); };

    const placeTip = () => {
      if (lastShown < 0 || !U[lastShown]) { tip.classList.remove('on'); return; }
      if (flashU === lastShown && performance.now() - flashT > 2600 && pickU !== lastShown) { tip.classList.remove('on'); lastShown = -1; return; }
      toScreen(U[lastShown].lon, U[lastShown].lat, SC);
      if (!SC.vis) { tip.classList.remove('on'); return; }
      if (!tipWH) tipWH = [tip.offsetWidth, tip.offsetHeight];
      const tw = tipWH[0], th = tipWH[1], x = clamp(SC.x, tw / 2 + 6, Math.max(tw / 2 + 6, view.w - tw / 2 - 6)), below = SC.y - th - 12 < 6;
      tip.style.transform = 'translate(' + (x - tw / 2).toFixed(1) + 'px,' + (below ? SC.y + 12 : SC.y - th - 12).toFixed(1) + 'px)';
      tip.style.setProperty('--ax', clamp(SC.x - x + tw / 2, 12, Math.max(12, tw - 12)).toFixed(1) + 'px');
      tip.classList.toggle('below', below);
      tip.classList.add('on');
    };

    const frameTimes = new Float32Array(30);
    let ftI = 0, lowQ = 0, dragging = false;
    const render = () => {
      updateCam();
      renderer.render(scene, cam);
      placeTip();
      view.dirty = false;
      V.cw = renderer.domElement.width; V.ch = renderer.domElement.height;
    };
    const tick = dt => {
      if (!renderer) return;
      let moving = false;
      if (view.anim) {
        const A = view.anim;
        A.t += dt / A.d;
        const k = ease(Math.min(1, A.t));
        view.lon = A.l0 + A.dl * k; view.lat = A.a0 + (A.a1 - A.a0) * k; view.z = A.z0 + (A.z1 - A.z0) * k;
        if (A.t >= 1) view.anim = null;
        moving = true;
      } else if (!dragging && (Math.abs(view.vlon) > .01 || Math.abs(view.vlat) > .01)) {
        view.lon += view.vlon * dt; view.lat = clamp(view.lat + view.vlat * dt, -80, 80);
        const f = Math.exp(-dt * 4.2); view.vlon *= f; view.vlat *= f;
        moving = true;
      }
      if (moving) { view.lon = ((view.lon + 540) % 360) - 180; view.dirty = true; }
      if (flashU >= 0 && lastShown === flashU && performance.now() - flashT > 2600 && pickU !== flashU) { flashU = -1; view.dirty = true; }
      if (!view.dirty && view.w === stage.clientWidth && view.h === stage.clientHeight && V.cw === renderer.domElement.width && V.ch === renderer.domElement.height) return;
      const a = performance.now();
      render();
      if (moving || dragging) {
        frameTimes[ftI++ % 30] = dt * 1000;
        if (ftI % 30 === 0) {
          let s = 0; for (let k = 0; k < 30; k++) s += frameTimes[k];
          const pr = renderer.getPixelRatio();
          if (s / 30 > 26 && pr > 1.01 && lowQ < 3) { lowQ++; renderer.setPixelRatio(Math.max(1, pr * .8)); view.dirty = true; }
        }
      }
      V.cost = performance.now() - a;
    };

    const ptr = new Map();
    let downAt = null, pinch0 = 0, z0 = 0, lastMove = 0;
    const radPerPx = () => 2 * Math.tan(FOV / 2 * D2R) * Math.max(.05, cam ? cam.position.z - 1 : 2) / Math.max(1, view.h) / D2R;
    const local = e => { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) * view.w / Math.max(1, r.width), y: (e.clientY - r.top) * view.h / Math.max(1, r.height) }; };
    api.on(stage, 'pointerdown', e => {
      if (e.target.closest('button') || modal) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stage.focus({ preventScroll: true });
      try { stage.setPointerCapture(e.pointerId); } catch (x) {}
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      view.anim = null; view.vlon = view.vlat = 0;
      if (ptr.size === 1) { downAt = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false }; dragging = true; stage.classList.add('drag'); }
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); z0 = view.z; if (downAt) downAt.moved = true; }
      closeMenus();
    });
    api.on(stage, 'pointermove', e => {
      const p = ptr.get(e.pointerId);
      if (!p) {
        if (e.pointerType === 'mouse' && !modal && renderer && performance.now() - lastMove > 40) {
          lastMove = performance.now();
          const l = local(e), u = pickAt(l.x, l.y);
          if (u !== pickU) showTip(u);
        }
        return;
      }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (ptr.size >= 2) {
        const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0 > 10) { view.z = clamp(1 + (z0 - 1) * pinch0 / Math.max(10, d), ZMIN, ZMAX); view.dirty = true; }
        return;
      }
      if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) downAt.moved = true;
      const r = stage.getBoundingClientRect(), s = view.h / Math.max(1, r.height), k = radPerPx() * s;
      view.lon -= dx * k; view.lat = clamp(view.lat + dy * k, -80, 80);
      const now = performance.now(), dt = Math.max(8, now - (p.t || now - 16)) / 1000;
      p.t = now;
      view.vlon = view.vlon * .5 + (-dx * k / dt) * .5; view.vlat = view.vlat * .5 + (dy * k / dt) * .5;
      view.dirty = true;
    });
    const up = e => {
      if (!ptr.has(e.pointerId)) return;
      ptr.delete(e.pointerId);
      if (ptr.size === 1) { const [a] = [...ptr.values()]; a.t = performance.now(); return; }
      if (ptr.size) return;
      dragging = false; stage.classList.remove('drag');
      if (downAt && !downAt.moved && e.type === 'pointerup') {
        view.vlon = view.vlat = 0;
        const l = local(e), u = pickAt(l.x, l.y);
        showTip(u === pickU && e.pointerType !== 'mouse' ? -1 : u);
      } else {
        if (Math.abs(view.vlon) < 3 && Math.abs(view.vlat) < 3) view.vlon = view.vlat = 0;
        view.vlon = clamp(view.vlon, -400, 400); view.vlat = clamp(view.vlat, -300, 300);
      }
      downAt = null;
    };
    api.on(stage, 'pointerup', up);
    api.on(stage, 'pointercancel', up);
    api.on(stage, 'lostpointercapture', up);
    api.on(stage, 'pointerleave', e => { if (e.pointerType === 'mouse' && !ptr.size && pickU >= 0 && flashU !== pickU) { pickU = -1; if (flashU < 0) showTip(-1); } });
    api.on(stage, 'wheel', e => {
      if (modal) return;
      e.preventDefault();
      const f = Math.exp(clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -300, 300) * .0016);
      view.anim = null;
      view.z = clamp(1 + (view.z - 1) * f, ZMIN, ZMAX); view.dirty = true;
    }, { passive: false });
    const zoomBy = f => { const z1 = clamp(1 + (view.z - 1) * f, ZMIN, ZMAX); turnTo(view.lon, view.lat, z1, .35); };
    qa('.gb-zoom button').forEach(b => api.on(b, 'click', () => {
      SND.tap();
      if (b.dataset.z === 'in') zoomBy(.7); else if (b.dataset.z === 'out') zoomBy(1 / .7);
      else turnTo(view.lon, clamp(view.lat, -30, 45), ZDEF, .8);
    }));
    api.on(stage, 'keydown', e => {
      if (modal) return;
      const k = e.key, step = 12 * (view.z - 1) / (ZDEF - 1);
      if (k === 'ArrowLeft') turnTo(view.lon - step, view.lat, view.z, .3);
      else if (k === 'ArrowRight') turnTo(view.lon + step, view.lat, view.z, .3);
      else if (k === 'ArrowUp') turnTo(view.lon, view.lat + step, view.z, .3);
      else if (k === 'ArrowDown') turnTo(view.lon, view.lat - step, view.z, .3);
      else if (k === '+' || k === '=') zoomBy(.75);
      else if (k === '-' || k === '_') zoomBy(1 / .75);
      else return;
      e.preventDefault();
    });

    const sorted = () => {
      const a = G.g.map((x, i) => Object.assign({ i }, x));
      if (S.opts.sort === 'dist') a.sort((x, y) => (x.u === G.ans && G.won ? -1 : 0) - (y.u === G.ans && G.won ? -1 : 0) || x.d - y.d || y.i - x.i);
      else a.reverse();
      return a;
    };
    const closest = () => G.g.reduce((m, x) => x.d < m.d || (x.d === m.d && m.u < 0) ? x : m, { d: Infinity, u: -1 });
    let newestU = -1;
    const renderList = () => {
      const cb = S.opts.cb;
      if (!G.g.length) { list.innerHTML = '<li class="gb-empty" translate="yes">' + esc(T(G.mode === 'race' && !R.on ? 'Open a party to race your friends.' : 'Type a country to start. The colour shows how close its border is to the mystery country.')) + '</li>'; }
      else list.innerHTML = sorted().map(x => {
        const win = x.u === G.ans && G.won;
        const col = win ? (cb ? WIN_CB : WIN) : toHex(heat(x.d, cb));
        return '<li data-u="' + x.u + '" class="' + (win ? 'win' : '') + (x.u === newestU ? ' new' : '') + '"><span class="no">' + (x.i + 1) + '</span><i style="background:' + col + '"></i><span class="n">' + esc(nameOf(x.u)) + '</span><span class="k">' + (win ? '✓' : esc(fmtKm(x.d))) + '</span></li>';
      }).join('');
      newestU = -1;
      q('.gb-n').textContent = nf(G.g.length);
      const c = closest();
      q('.gb-best').textContent = c.u < 0 ? '—' : G.won && c.u === G.ans ? T('Found') : fmtKm(c.d);
      qa('.gb-sort button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.s === S.opts.sort)));
    };
    api.on(list, 'click', e => {
      const li = e.target.closest('li[data-u]');
      if (!li) return;
      const u = +li.dataset.u;
      focus(u); flashU = u; flashT = performance.now() + 800; showTip(u); SND.tap();
    });
    qa('.gb-sort button').forEach(b => api.on(b, 'click', () => { S.opts.sort = b.dataset.s; persist(); renderList(); SND.tap(); }));

    const dateStr = day => { const d = new Date((day || dayNo()) * 864e5); try { return d.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return d.toISOString().slice(0, 10); } };
    const renderHead = () => {
      qa('.gb-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === G.mode)));
      const l = q('.gb-subl'), r = q('.gb-subr'), chip = q('.gb-chipt');
      if (G.mode === 'daily') { l.textContent = T('Daily country · {d}', { d: dateStr(G.day) }); r.textContent = streak() ? '\u{1F525} ' + nf(streak()) : ''; chip.textContent = T('Find today’s mystery country'); }
      else if (G.mode === 'prac') { l.textContent = T('Practice · new country every game'); r.textContent = ''; chip.textContent = T('Find the mystery country'); }
      else { l.textContent = R.on ? T('Race · round {n}', { n: nf(R.r) }) : T('Race online'); r.textContent = ''; chip.textContent = R.on ? T('First to find the country wins') : T('Race online'); }
      const nb = q('.gb-new');
      nb.hidden = G.mode !== 'prac' || G.over;
      nb.lastChild.textContent = T('New country');
      if (G.over) chip.textContent = G.won ? T('You found {c}!', { c: nameOf(G.ans) }) : G.ans >= 0 ? T('The country was {c}', { c: nameOf(G.ans) }) : chip.textContent;
      const hint = q('.gb-hint'), parts = [];
      if (G.hc && G.ans >= 0) parts.push(T('Continent: {c}', { c: T(CONTS[U[G.ans].cont]) }));
      if (G.hl && G.ans >= 0) parts.push(T('First letter: {l}', { l: nameOf(G.ans).charAt(0).toUpperCase() }));
      hint.textContent = parts.join(' · '); hint.classList.toggle('on', parts.length > 0);
      const busy = G.mode === 'race' && (!R.on || (R.gave && !G.over));
      input.disabled = G.over || busy; q('[data-a2="go"]').disabled = G.over || busy;
      input.placeholder = T(G.over ? 'Game over' : G.mode === 'race' && R.gave ? 'Waiting for the others…' : busy ? 'Waiting for the race…' : 'Enter a country name');
      q('[data-t="hint"]').disabled = G.over || G.mode === 'race' || (G.hc && G.hl);
      q('[data-t="give"]').disabled = G.over || busy;
      const end = q('.gb-end');
      let eh = '';
      if (G.over && G.mode === 'daily') eh = '<button class="g-btn" type="button" data-e="res">' + esc(T('See results')) + '</button><button class="g-btn ghost" type="button" data-e="prac">' + esc(T('Practice')) + '</button>';
      else if (G.over && G.mode === 'prac') eh = '<button class="g-btn" type="button" data-e="next">' + esc(T('New country')) + '</button><button class="g-btn ghost" type="button" data-e="res">' + esc(T('Results')) + '</button>';
      else if (G.over && G.mode === 'race' && R.on) eh = (isLeader() ? '<button class="g-btn" type="button" data-e="rematch">' + esc(T('Rematch')) + '</button>' : '<button class="g-btn ghost" type="button" disabled>' + esc(T('Waiting for the host…')) + '</button>') + '<button class="g-btn ghost" type="button" data-e="res">' + esc(T('Results')) + '</button>';
      end.innerHTML = eh; end.classList.toggle('on', !!eh);
      renderRace();
    };
    const renderAll = () => { renderHead(); renderList(); };
    const streak = () => S.stats.last >= dayNo() - 1 ? S.stats.cur : 0;

    const startRound = (ans, guesses, flags) => {
      G.ans = ans; G.g = []; G.over = false; G.won = false; G.gave = false; G.pend.clear();
      G.helped = !!(flags && flags.helped); G.hc = !!(flags && flags.hc); G.hl = !!(flags && flags.hl);
      G.t0 = performance.now();
      (guesses || []).forEach(u => { if (ans >= 0) G.g.push({ u, d: D.dk(u, ans) }); });
      if (ans >= 0 && G.g.some(x => x.u === ans)) { G.over = true; G.won = true; }
      if (flags && flags.gave) { G.over = true; G.gave = true; }
      showTip(-1); flashU = -1;
      paintAll(); renderAll(); setMsg('');
      input.value = ''; closeSug();
      if (G.over && ans >= 0) focus(ans);
      else if (G.g.length) focus(closest().u);
      else if (view.z < ZDEF - .05) turnTo(view.lon, clamp(view.lat, -35, 50), ZDEF, .8);
    };

    const startDaily = () => {
      G.mode = 'daily'; S.mode = 'daily';
      const day = dayNo(); G.day = day;
      if (!S.daily || S.daily.day !== day) S.daily = { day, g: [], done: false, won: false, gave: false, helped: false, hc: false, hl: false };
      const ans = dailyAns(day);
      startRound(ans, S.daily.g.map(c => D.byCode.get(c)), { helped: S.daily.helped, hc: S.daily.hc, hl: S.daily.hl, gave: S.daily.done && !S.daily.won });
      if (S.daily.done && !G.over) { G.over = true; G.gave = true; renderAll(); }
      persist();
    };
    const startPrac = fresh => {
      G.mode = 'prac'; S.mode = 'prac';
      let c = S.prac.cur;
      if (fresh || !c || (!S.opts.terr && U[D.byCode.get(c.a)].type === 1)) {
        const p = pool(), recent = new Set(S.prac.recent.map(x => D.byCode.get(x)));
        let cand = p.filter(u => !recent.has(u));
        if (!cand.length) cand = p;
        const a = cand[Math.floor(Math.random() * cand.length)];
        c = S.prac.cur = { a: U[a].code, g: [], helped: false, hc: false, hl: false };
        S.prac.recent = [U[a].code].concat(S.prac.recent).slice(0, 40);
      }
      startRound(D.byCode.get(c.a), c.g.map(x => D.byCode.get(x)), { helped: c.helped, hc: c.hc, hl: c.hl });
      persist();
    };
    const setMode = m => {
      if (m === G.mode && m !== 'race') return;
      closeMenus();
      if (G.mode === 'race' && m !== 'race') { leaveRace(); }
      if (m === 'daily') startDaily(); else if (m === 'prac') startPrac(false); else startOnline();
      SND.tap();
    };
    qa('.gb-tabs button').forEach(b => api.on(b, 'click', () => setMode(b.dataset.m)));

    const suggest = text => {
      const qs = norm(text), qc = qs.replace(/ /g, '');
      if (!qc) return [];
      const li = langIx(), best = new Map();
      for (const e of D.entries) {
        if (!allowed(e.u)) continue;
        let sc = -1;
        if (e.c.startsWith(qc) || e.k.startsWith(qs)) sc = e.lang === li ? 0 : e.lang >= 0 ? 2 : 3;
        else if (e.k.indexOf(' ' + qs) >= 0) sc = e.lang === li ? 4 : 5;
        if (sc < 0) continue;
        if (e.c === qc) sc -= 1;
        const b = best.get(e.u);
        if (!b || sc < b.sc || (sc === b.sc && e.k.length < b.e.k.length)) best.set(e.u, { sc, e });
      }
      if (!best.size && qc.length >= 4) {
        const lim = qc.length >= 7 ? 2 : 1;
        for (const e of D.entries) {
          if (!allowed(e.u) || Math.abs(e.c.length - qc.length) > lim) continue;
          const d = edits(qc, e.c, lim);
          if (d > lim) continue;
          const sc = 10 + d * 2 + (e.lang === li ? 0 : 1) + (e.c.length < qc.length ? .5 : 0), b = best.get(e.u);
          if (!b || sc < b.sc) best.set(e.u, { sc, e, fz: 1 });
        }
      }
      return [...best.values()].sort((a, b) => a.sc - b.sc || nameOf(a.e.u).length - nameOf(b.e.u).length || nameOf(a.e.u).localeCompare(nameOf(b.e.u))).slice(0, 7).map(x => ({ u: x.e.u, fz: !!x.fz, alt: norm(x.e.txt) !== norm(nameOf(x.e.u)) && x.e.lang !== langIx() ? x.e.txt : '' }));
    };
    const EDR = [new Int16Array(64), new Int16Array(64), new Int16Array(64)];
    const edits = (a, b, lim) => {
      const n = a.length, m = b.length;
      if (n > 60 || m > 60) return lim + 1;
      let p2 = EDR[0], p1 = EDR[1], c = EDR[2];
      for (let j = 0; j <= m; j++) p1[j] = j;
      for (let i = 1; i <= n; i++) {
        c[0] = i; let lo = i;
        for (let j = 1; j <= m; j++) {
          let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
          c[j] = v; if (v < lo) lo = v;
        }
        if (lo > lim) return lim + 1;
        const t = p2; p2 = p1; p1 = c; c = t;
      }
      return p1[m];
    };
    const fitSug = () => {
      sug.style.maxHeight = '';
      const fit = root.classList.contains('gb-fit'), side = q('.gb-side'), vv = window.visualViewport;
      let r = sug.getBoundingClientRect(), lim = vv ? vv.offsetTop + vv.height : innerHeight;
      const k = r.height / Math.max(1, sug.offsetHeight) || 1;
      if (fit) lim = Math.min(lim, side.getBoundingClientRect().bottom);
      if (r.bottom <= lim - 4) return;
      if (lim - r.top < 150 * k) {
        const f = q('.gb-form').getBoundingClientRect(), d = Math.min(r.bottom - lim + 8, f.top - (fit ? side.getBoundingClientRect().top + 4 : (document.fullscreenElement ? 8 : topBar() + 8)));
        if (d > 0) { if (fit) side.scrollTop += d / k; else { try { window.scrollBy({ top: d, behavior: 'instant' }); } catch (e) {} } }
        r = sug.getBoundingClientRect();
        if (fit) lim = Math.min(vv ? vv.offsetTop + vv.height : innerHeight, side.getBoundingClientRect().bottom);
      }
      if (r.bottom > lim - 4) sug.style.maxHeight = Math.max(96, Math.floor((lim - r.top - 8) / k)) + 'px';
    };
    const closeSug = () => { sug.classList.remove('on'); sug.innerHTML = ''; sugItems = []; sugHi = -1; };
    const renderSug = () => {
      if (!sugItems.length) { closeSug(); return; }
      const done = new Set(G.g.map(x => x.u));
      sug.innerHTML = sugItems.map((s, i) => '<button type="button" role="option" data-u="' + s.u + '" class="' + (i === sugHi ? 'hi' : '') + (done.has(s.u) ? ' done' : '') + '">' + esc(nameOf(s.u)) + (s.alt ? ' <small>' + esc(s.alt) + '</small>' : '') + '</button>').join('');
      sug.classList.add('on');
      fitSug();
      const h = sug.children[sugHi];
      if (h && h.scrollIntoView) h.scrollIntoView({ block: 'nearest' });
    };
    api.on(input, 'input', () => { sugItems = suggest(input.value); sugHi = -1; renderSug(); if (msgEl.classList.contains('bad')) setMsg(''); });
    api.on(input, 'focus', () => { if (input.value) { sugItems = suggest(input.value); renderSug(); } closeMenus(); });
    api.on(input, 'blur', () => api.timeout(() => { if (document.activeElement !== input) closeSug(); }, 180));
    api.on(input, 'keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!sugItems.length) return;
        e.preventDefault();
        sugHi = (sugHi + (e.key === 'ArrowDown' ? 1 : -1) + sugItems.length + 1) % (sugItems.length + 1);
        if (sugHi === sugItems.length) sugHi = -1;
        renderSug();
      } else if (e.key === 'Enter') { e.preventDefault(); submit(); }
      else if (e.key === 'Escape' && sugItems.length) { e.preventDefault(); e.stopPropagation(); closeSug(); }
    });
    api.on(sug, 'pointerdown', e => e.preventDefault());
    api.on(sug, 'click', e => { const b = e.target.closest('button[data-u]'); if (b) { closeSug(); guess(+b.dataset.u); } });
    api.on(q('[data-a2="go"]'), 'click', () => submit());

    const fail = t => {
      setMsg(t, 'bad'); SND.bad();
      const f = q('.gb-form'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    };
    const submit = () => {
      if (G.over) return;
      const v = input.value;
      if (!norm(v)) return;
      if (sugHi >= 0 && sugItems[sugHi]) { const u = sugItems[sugHi].u; closeSug(); guess(u); return; }
      const qc = norm(v).replace(/ /g, '');
      let u = D.exact.has(qc) ? D.exact.get(qc) : -1;
      if (u >= 0 && !allowed(u)) {
        const alt = D.entries.find(e => e.c === qc && allowed(e.u));
        if (alt) u = alt.u; else { fail(T('{c} is a territory. Turn on territories in the options to guess it.', { c: nameOf(u) })); return; }
      }
      if (u < 0) {
        const s = suggest(v);
        if (s.length && s[0].fz) { sugItems = s; sugHi = 0; renderSug(); setMsg(T('Did you mean {c}?', { c: nameOf(s[0].u) })); return; }
        if (s.length === 1) u = s[0].u;
        else if (s.length > 1) { sugItems = s; sugHi = 0; renderSug(); setMsg(T('Pick a country from the list.')); return; }
        else { fail(T('“{t}” is not a country in the list.', { t: v.trim().slice(0, 40) })); return; }
      }
      closeSug();
      guess(u);
    };

    const guess = u => {
      if (G.over || !U[u] || !allowed(u)) return;
      if (G.g.some(x => x.u === u) || G.pend.has(u)) { fail(T('You already guessed {c}.', { c: nameOf(u) })); input.select(); return; }
      input.value = ''; closeSug();
      if (G.mode === 'race') {
        if (!R.on) return;
        G.pend.add(u);
        P.up({ t: 'g', r: R.r, u });
        setMsg(T('Checking…'));
        return;
      }
      addGuess(u, D.dk(u, G.ans));
      if (G.mode === 'daily' && S.daily) { S.daily.g.push(U[u].code); }
      else if (G.mode === 'prac' && S.prac.cur) S.prac.cur.g.push(U[u].code);
      if (u === G.ans) winLocal(); else persist();
    };
    const addGuess = (u, d) => {
      G.pend.delete(u);
      if (G.g.some(x => x.u === u)) return;
      G.g.push({ u, d });
      newestU = u;
      const win = u === G.ans || (G.mode === 'race' && d === 0 && R.lastWin === u);
      fill(u, win ? hex(S.opts.cb ? WIN_CB : WIN) : heat(d, S.opts.cb));
      focus(u);
      flashU = u; flashT = performance.now() + 900; pickU = -1; showTip(u); pickU = -1;
      if (!win) {
        SND.guess(d);
        const c = closest();
        setMsg(d === 0 ? T('{c} shares a border with the mystery country!', { c: nameOf(u) }) : c.u === u && G.g.length > 1 ? T('{c} is your closest guess so far.', { c: nameOf(u) }) : T('{c} is {k} away.', { c: nameOf(u), k: fmtKm(d) }), d === 0 ? 'good' : '');
      }
      renderList();
    };

    const winLocal = () => {
      G.over = true; G.won = true;
      fill(G.ans, hex(S.opts.cb ? WIN_CB : WIN));
      showTip(G.ans);
      SND.win();
      const n = G.g.length;
      if (G.mode === 'daily' && S.daily && !S.daily.done) {
        S.daily.done = true; S.daily.won = true;
        const st = S.stats;
        st.played++; st.wins++; st.sum += n;
        st.cur = st.last === S.daily.day - 1 ? st.cur + 1 : 1; st.last = S.daily.day; st.max = Math.max(st.max, st.cur);
        st.dist[bucketOf(n)]++;
        if (G.helped) st.helped++;
        if (!G.helped) { try { api.submit(n); } catch (e) {} }
      } else if (G.mode === 'prac') {
        S.prac.played++; S.prac.wins++; S.prac.sum += n; S.prac.cur = null;
        if (!G.helped) { try { api.submit(n); } catch (e) {} }
      }
      persist();
      setMsg(n === 1 ? T('You found it in 1 guess!') : T('You found it in {n} guesses!', { n: nf(n) }), 'good');
      renderAll();
      api.timeout(() => { if (G.over && G.won && !modal && G.mode !== 'race') showResults(); }, 1500);
    };
    const giveUp = skip => {
      if (G.over) return;
      if (G.mode === 'race') { if (R.on && !R.gave) { R.gave = true; P.up({ t: 'give', r: R.r }); SND.lose(); setMsg(T('You gave up. Waiting for the others…')); renderAll(); } return; }
      G.over = true; G.gave = true;
      SND.lose();
      if (G.mode === 'daily' && S.daily && !S.daily.done) {
        S.daily.done = true; S.daily.won = false; S.daily.gave = true;
        S.stats.played++; S.stats.cur = 0; S.stats.last = S.daily.day;
      } else if (G.mode === 'prac') { S.prac.played++; S.prac.cur = null; }
      persist();
      fill(G.ans, hex(S.opts.cb ? WIN_CB : WIN));
      focus(G.ans); flashU = G.ans; flashT = performance.now() + 900; showTip(G.ans);
      setMsg(T('The mystery country was {c}.', { c: nameOf(G.ans) }));
      renderAll();
      if (!skip) api.timeout(() => { if (G.over && !modal) showResults(); }, 1400);
    };

    const topBar = () => { let v = 0; try { v = parseFloat(getComputedStyle(root).getPropertyValue('--top')); } catch (e) {} return v > 0 && v < 200 ? v : 64; };
    const openModal = (html, cls) => {
      closeModal(); closeMenus(); closeSug();
      const el = document.createElement('div');
      el.className = 'g-overlay gb-modal' + (cls ? ' ' + cls : '');
      el.setAttribute('data-i18n', '');
      el.innerHTML = '<div class="gb-card" role="dialog" aria-modal="true"><button class="g-btn ghost sm gb-close" type="button" data-c="x" aria-label="Close">' + ICON.x + '</button>' + html + '</div>';
      root.append(el);
      const rr = root.getBoundingClientRect(), sc = rr.height / Math.max(1, root.offsetHeight), hd = document.fullscreenElement ? 0 : topBar();
      if (rr.top < hd - 1 || rr.bottom > innerHeight + 1) {
        el.classList.add('tall');
        const ch = el.firstChild.offsetHeight, y = hd + Math.max(12, (innerHeight - hd - ch * sc) / 2) - rr.top;
        el.style.paddingTop = Math.round(clamp(y / sc, 16, Math.max(16, root.offsetHeight - ch - 16))) + 'px';
        const cr = el.firstChild.getBoundingClientRect();
        if (cr.top < hd || cr.bottom > innerHeight) { try { window.scrollBy({ top: cr.top < hd || cr.height > innerHeight - hd ? cr.top - hd - 12 : cr.bottom - innerHeight + 12, behavior: 'instant' }); } catch (e) {} }
      }
      void el.offsetWidth; el.classList.add('show');
      modal = el;
      api.on(el, 'click', e => {
        if (e.target === el) { closeModal(); return; }
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.c === 'x') { closeModal(); SND.tap(); }
      });
      const f = el.querySelector('.gb-card button:not(.gb-close)') || el.querySelector('.gb-close');
      if (f) f.focus({ preventScroll: true });
      return el;
    };
    const closeModal = () => {
      if (!modal) return;
      const el = modal; modal = null;
      el.classList.remove('show'); el.style.pointerEvents = 'none';
      api.timeout(() => el.remove(), 300);
      stage.focus({ preventScroll: true });
    };
    api.escOwn = () => !!modal || menu.classList.contains('on') || sug.classList.contains('on');
    api.on(window, 'keydown', e => {
      if (e.key === 'Escape') {
        if (modal) { e.preventDefault(); closeModal(); }
        else if (menu.classList.contains('on')) { e.preventDefault(); closeMenus(); }
        else if (sug.classList.contains('on')) { e.preventDefault(); closeSug(); }
        return;
      }
      if (modal || e.ctrlKey || e.metaKey || e.altKey || !api.alive) return;
      const a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
      if (!root.isConnected || !root.contains(a) && a !== document.body && !(a && a.id === 'frame')) return;
      if (e.key.length === 1 && /\p{L}/u.test(e.key) && !input.disabled) { input.focus(); }
    });

    const statsHtml = () => {
      const st = S.stats, avg = st.wins ? st.sum / st.wins : 0;
      const mx = Math.max(1, ...st.dist), mine = G.mode === 'daily' && G.won ? bucketOf(G.g.length) : -1;
      const lab = ['1–3', '4–6', '7–10', '11–15', '16–20', '21+'];
      return '<div class="g-ov-stats"><div><span>' + esc(T('Played')) + '</span><b>' + nf(st.played) + '</b></div><div><span>' + esc(T('Win streak')) + '</span><b>' + nf(streak()) + '</b></div><div><span>' + esc(T('Best streak')) + '</span><b>' + nf(st.max) + '</b></div><div><span>' + esc(T('Average')) + '</span><b>' + (st.wins ? nf(Math.round(avg * 10) / 10) : '—') + '</b></div></div>' +
        '<p class="gb-h4">' + esc(T('Guesses to find the daily country')) + '</p><div class="gb-dist">' + st.dist.map((v, i) => '<div class="' + (i === mine ? 'me' : '') + '"><span>' + lab[i] + '</span><b style="width:' + Math.max(7, Math.round(v / mx * 100)) + '%">' + nf(v) + '</b></div>').join('') + '</div>' +
        (S.prac.played ? '<p class="gb-h4">' + esc(T('Practice · found: {w} of {p}', { w: nf(S.prac.wins), p: nf(S.prac.played) })) + '</p>' : '');
    };
    const shareText = () => {
      const em = G.g.map(x => emo(x.d, x.u === G.ans && G.won));
      const rows = [];
      for (let i = 0; i < em.length; i += 10) rows.push(em.slice(i, i + 10).join(''));
      const head = G.mode === 'daily' ? 'Globe Guess · ' + dateStr(G.day) : 'Globe Guess · ' + T('Practice');
      const res = G.won ? (G.g.length + ' ' + (G.g.length === 1 ? T('guess') : T('guesses'))) : T('Gave up') + ' · ' + G.g.length;
      const extra = [G.mode === 'daily' && streak() ? '\u{1F525} ' + streak() : '', G.helped ? '\u{1F4A1} ' + T('with a hint') : ''].filter(Boolean).join(' · ');
      let link = '';
      try { link = location.origin + location.pathname + '#/globe-guess'; } catch (e) {}
      return [head, (rows.length ? rows.join('\n') + ' = ' : '') + res, extra, link].filter(Boolean).join('\n');
    };
    const doShare = () => {
      const t = shareText();
      const done = () => api.toast(T('Copied to clipboard'));
      try {
        if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) { navigator.share({ text: t }).catch(() => {}); return; }
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, () => api.toast(t)); return; }
      } catch (e) {}
      api.toast(t);
    };
    const untilTomorrow = () => { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); const s = Math.max(0, Math.floor((m - n) / 1000)); return String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
    const showResults = () => {
      if (G.mode === 'race') { showRaceResults(); return; }
      const n = G.g.length, name = G.ans >= 0 ? nameOf(G.ans) : '';
      const kick = G.won ? (G.helped ? T('Found with a hint') : T('Found it!')) : T('Better luck next time');
      const title = G.won ? (n === 1 ? T('{c} in 1 guess', { c: name }) : T('{c} in {n} guesses', { c: name, n: nf(n) })) : T('It was {c}', { c: name });
      let html = '<p class="g-ov-kicker">' + esc(kick) + '</p><h3 class="g-ov-title" translate="no">' + esc(title) + '</h3>';
      const past = G.mode === 'daily' && G.day < dayNo();
      if (G.mode === 'daily') {
        html += '<p class="g-ov-text">' + esc(past ? T('Today’s country is ready.') : T('A new mystery country arrives in {t}.', { t: untilTomorrow() })) + '</p>' + statsHtml();
        html += '<div class="gb-share" translate="no">' + esc(shareText()) + '</div><div class="gb-btns">' + (past ? '<button class="g-btn" type="button" data-r="today">' + esc(T('Play today’s country')) + '</button>' : '') + '<button class="g-btn' + (past ? ' ghost' : '') + '" type="button" data-r="share">' + ICON.share + '<span>' + esc(T('Share')) + '</span></button>' + (past ? '' : '<button class="g-btn ghost" type="button" data-r="prac">' + esc(T('Practice')) + '</button>') + '</div>';
      } else {
        const avg = S.prac.wins ? Math.round(S.prac.sum / S.prac.wins * 10) / 10 : 0;
        html += '<div class="g-ov-stats"><div><span>' + esc(T('Played')) + '</span><b>' + nf(S.prac.played) + '</b></div><div><span>' + esc(T('Found')) + '</span><b>' + nf(S.prac.wins) + '</b></div><div><span>' + esc(T('Average')) + '</span><b>' + (S.prac.wins ? nf(avg) : '—') + '</b></div></div>';
        html += '<div class="gb-btns"><button class="g-btn" type="button" data-r="next">' + esc(T('New country')) + '</button><button class="g-btn ghost" type="button" data-r="share">' + ICON.share + '<span>' + esc(T('Share')) + '</span></button></div>';
      }
      const el = openModal(html);
      api.on(el, 'click', e => {
        const b = e.target.closest('[data-r]');
        if (!b) return;
        if (b.dataset.r === 'share') doShare();
        else if (b.dataset.r === 'prac') { closeModal(); setMode('prac'); }
        else if (b.dataset.r === 'next') { closeModal(); startPrac(true); SND.tap(); }
        else if (b.dataset.r === 'today') { closeModal(); startDaily(); SND.tap(); }
      });
      if (G.mode === 'daily' && !past) {
        const p = el.querySelector('.g-ov-text');
        const iv = api.interval(() => { if (modal !== el) { clearInterval(iv); return; } if (dayNo() !== G.day && G.mode === 'daily') { clearInterval(iv); showResults(); return; } p.textContent = T('A new mystery country arrives in {t}.', { t: untilTomorrow() }); }, 1000);
      }
    };
    const showStats = () => {
      const el = openModal('<p class="g-ov-kicker">' + esc(T('Statistics')) + '</p><h3 class="g-ov-title">' + esc(T('Your daily record')) + '</h3>' + statsHtml() + '<div class="gb-btns"><button class="g-btn" type="button" data-c="x">' + esc(T('Close')) + '</button></div>');
      void el;
    };
    const showHow = () => {
      const sc = S.opts.cb ? HEAT_CB : HEAT;
      openModal('<p class="g-ov-kicker">' + esc(T('How to play')) + '</p><h3 class="g-ov-title">Globe Guess</h3><div class="gb-how"><p>' + esc(T('Every game hides a mystery country. Type any country to guess it.')) + '</p><p>' + esc(T('Each guess lights up on the globe. The hotter the colour, the closer its border is to the mystery country. Neighbours are deep red.')) + '</p><div class="gb-scale"><b>' + sc.slice().reverse().map(x => '<span style="flex:1;background:' + x[1] + '"></span>').join('') + '</b><i style="background:' + (S.opts.cb ? WIN_CB : WIN) + '"></i></div><div><span>' + esc(T('Far')) + '</span><span>' + esc(T('Neighbour')) + '</span><span>' + esc(T('Found')) + '</span></div><p>' + esc(T('Distances are measured from border to border, so neighbours are 0 km apart. Drag to spin the globe, scroll or pinch to zoom, and tap a guessed country to see its name.')) + '</p><p>' + esc(T('Daily: the same country for everyone today. Practice: as many countries as you like. Race online: everyone hunts the same country and the first to find it wins.')) + '</p></div><div class="gb-credit">' + esc(T('Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com (public domain). Country names from the Unicode CLDR (Unicode License).')) + '</div><div class="gb-btns" style="margin-top:14px"><button class="g-btn" type="button" data-c="x">' + esc(T('Play')) + '</button></div>');
    };
    const showOpts = () => {
      const el = openModal('<p class="g-ov-kicker">' + esc(T('Options')) + '</p><h3 class="g-ov-title">' + esc(T('Settings')) + '</h3>' +
        '<div class="gb-opt"><div>' + esc(T('Distance unit')) + '</div><div class="gb-seg"><button type="button" data-o="km" aria-pressed="' + !S.opts.mi + '">km</button><button type="button" data-o="mi" aria-pressed="' + S.opts.mi + '">' + esc(T('miles')) + '</button></div></div>' +
        '<div class="gb-opt"><div>' + esc(T('Territories')) + '<small>' + esc(T('Greenland, Puerto Rico, Hong Kong and others can be guessed and can be the answer in practice.')) + '</small></div><button class="gb-sw" type="button" data-o="terr" aria-label="' + esc(T('Territories')) + '" aria-pressed="' + S.opts.terr + '"></button></div>' +
        '<div class="gb-opt"><div>' + esc(T('Colour-blind colours')) + '<small>' + esc(T('Blue shades for distance and yellow for the answer.')) + '</small></div><button class="gb-sw" type="button" data-o="cb" aria-label="' + esc(T('Colour-blind colours')) + '" aria-pressed="' + S.opts.cb + '"></button></div>' +
        '<div class="gb-btns" style="margin-top:16px"><button class="g-btn" type="button" data-c="x">' + esc(T('Done')) + '</button></div>');
      api.on(el, 'click', e => {
        const b = e.target.closest('[data-o]');
        if (!b) return;
        const o = b.dataset.o;
        if (o === 'km' || o === 'mi') { S.opts.mi = o === 'mi'; el.querySelectorAll('.gb-seg button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.o === o))); }
        else if (o === 'terr') {
          S.opts.terr = !S.opts.terr; b.setAttribute('aria-pressed', String(S.opts.terr));
          if (G.mode === 'prac' && !S.opts.terr && G.ans >= 0 && U[G.ans].type === 1 && !G.over) { persist(); startPrac(true); }
        }
        else if (o === 'cb') { S.opts.cb = !S.opts.cb; b.setAttribute('aria-pressed', String(S.opts.cb)); }
        SND.tap(); persist(); paintAll(); renderAll();
      });
    };
    const closeMenus = () => menu.classList.remove('on');
    const openHint = btn => {
      if (menu.classList.contains('on')) { closeMenus(); return; }
      const side = q('.gb-side'), r = btn.getBoundingClientRect(), pr = side.getBoundingClientRect(), s = (side.offsetWidth || 1) / Math.max(1, pr.width);
      menu.style.left = Math.max(0, (r.left - pr.left) * s) + 'px';
      menu.querySelector('[data-h="cont"]').disabled = G.hc; menu.querySelector('[data-h="letter"]').disabled = G.hl;
      menu.classList.add('on');
      const mh = menu.offsetHeight, room = root.classList.contains('gb-fit') ? pr.bottom : Infinity;
      const above = r.bottom + (mh + 6) / s > room && r.top - (mh + 6) / s >= pr.top;
      menu.style.top = ((above ? (r.top - pr.top) * s - mh - 6 : (r.bottom - pr.top) * s + 6) + side.scrollTop) + 'px';
    };
    api.on(menu, 'click', e => {
      const b = e.target.closest('[data-h]');
      if (!b || G.over || G.mode === 'race') return;
      if (b.dataset.h === 'cont') G.hc = true; else G.hl = true;
      G.helped = true;
      const tgt = G.mode === 'daily' ? S.daily : S.prac.cur;
      if (tgt) { tgt.helped = true; tgt.hc = G.hc; tgt.hl = G.hl; }
      persist(); closeMenus(); SND.hint(); renderHead();
    });
    qa('.gb-tools [data-t]').forEach(b => api.on(b, 'click', e => {
      e.stopPropagation();
      const t = b.dataset.t;
      if (t === 'hint') { SND.tap(); openHint(b); return; }
      closeMenus();
      if (t === 'give') confirmGive();
      else if (t === 'stats') { SND.tap(); showStats(); }
      else if (t === 'opts') { SND.tap(); showOpts(); }
      else if (t === 'how') { SND.tap(); showHow(); }
    }));
    api.on(root, 'pointerdown', e => { if (menu.classList.contains('on') && !e.target.closest('.gb-menu') && !e.target.closest('[data-t="hint"]')) closeMenus(); });
    const confirmGive = () => {
      if (G.over) return;
      const el = openModal('<p class="g-ov-kicker">' + esc(T('Give up')) + '</p><h3 class="g-ov-title">' + esc(T('Reveal the country?')) + '</h3><p class="g-ov-text">' + esc(G.mode === 'daily' ? T('This ends today’s daily game and resets your win streak.') : G.mode === 'race' ? T('You stop racing. The answer is shown when the round ends.') : T('This ends the game and shows the answer.')) + '</p><div class="gb-btns"><button class="g-btn" type="button" data-g="yes">' + esc(T('Give up')) + '</button><button class="g-btn ghost" type="button" data-c="x">' + esc(T('Keep guessing')) + '</button></div>');
      api.on(el, 'click', e => { if (e.target.closest('[data-g="yes"]')) { closeModal(); giveUp(); } });
    };
    const newCountry = () => {
      if (G.mode !== 'prac') return;
      if (G.over || (!G.g.length && !G.helped)) { closeModal(); startPrac(true); SND.tap(); return; }
      const el = openModal('<p class="g-ov-kicker">' + esc(T('New country')) + '</p><h3 class="g-ov-title">' + esc(T('Skip this country?')) + '</h3><p class="g-ov-text">' + esc(T('It counts as given up in your practice record.')) + '</p><div class="gb-btns"><button class="g-btn" type="button" data-g="skip">' + esc(T('New country')) + '</button><button class="g-btn ghost" type="button" data-c="x">' + esc(T('Keep guessing')) + '</button></div>');
      api.on(el, 'click', e => {
        if (!e.target.closest('[data-g="skip"]') || G.over || G.mode !== 'prac') return;
        closeModal();
        const a = G.ans;
        giveUp(true); startPrac(true);
        setMsg(T('It was {c}. Here is a new country.', { c: nameOf(a) }));
      });
    };
    const restartPrac = () => {
      if (G.mode !== 'prac') return;
      if (G.over || (!G.g.length && !G.helped)) { startPrac(true); return; }
      const a = G.ans;
      giveUp(true); startPrac(true);
      setMsg(T('It was {c}. Counted as given up. Here is a new country.', { c: nameOf(a) }));
    };
    api.on(q('.gb-new'), 'click', () => { closeMenus(); newCountry(); });
    api.on(q('.gb-end'), 'click', e => {
      const b = e.target.closest('[data-e]');
      if (!b) return;
      SND.tap();
      const a = b.dataset.e;
      if (a === 'res') { if (G.mode === 'race') showRaceResults(); else showResults(); }
      else if (a === 'prac') setMode('prac');
      else if (a === 'next') startPrac(true);
      else if (a === 'rematch') { if (R.on) P.up({ t: 'rm' }); }
    });

    const P = { me: null, hub: false, hooked: false };
    const isLeader = () => { try { return api.net.leader === P.me; } catch (e) { return false; } };
    const H = { r: 0, ans: -1, pl: new Map(), over: false, w: null, terr: false };
    const ROOM = { title: 'Globe Guess', sizes: [2, 3, 4, 5, 6, 8, 10, 12, 16], defaultSize: 6, min: 2 };
    const standings = () => [...H.pl.values()].map(p => [p.id, p.name, p.g.length, p.best == null ? -1 : p.best, p.st]);
    const hostSend = msg => { try { api.net.send(msg); } catch (e) {} if (P.hub) queueMicrotask(() => { if (api.alive) onClient(msg); }); };
    const hostTo = (id, msg) => { if (id === P.me) queueMicrotask(() => { if (api.alive) onClient(msg); }); else { try { api.net.sendTo(id, msg); } catch (e) {} } };
    P.up = msg => { if (P.hub) queueMicrotask(() => { if (api.alive) onHost(msg, P.me); }); else { try { api.net.send(msg); } catch (e) {} } };
    const endRound = w => {
      if (H.over) return;
      H.over = true; H.w = w;
      hostSend({ t: 'end', r: H.r, w, a: H.ans, s: standings() });
    };
    const checkEnd = () => { if (!H.over && ![...H.pl.values()].some(p => p.st === 0)) endRound(null); };
    const newRound = players => {
      H.r++; H.over = false; H.w = null; H.terr = S.opts.terr;
      const p = U.filter(u => u.type === 0 || (u.type === 1 && H.terr)).map(u => u.i);
      H.ans = p[Math.floor(Math.random() * p.length)];
      H.pl = new Map();
      players.forEach(x => H.pl.set(x.id, { id: x.id, name: String(x.name || T('Player')).slice(0, 16), g: [], best: null, st: 0, last: 0 }));
      hostSend({ t: 'st', r: H.r, terr: H.terr, s: standings() });
    };
    const onHost = (d, from) => {
      if (!d || typeof d.t !== 'string') return;
      const p = H.pl.get(from);
      if (d.t === 'g') {
        if (!p || H.over || d.r !== H.r || p.st !== 0) return;
        const u = d.u | 0;
        if (!U[u] || U[u].type > 1 || (U[u].type === 1 && !H.terr)) return;
        if (p.g.length >= 400) return;
        if (p.g.some(x => x[0] === u)) { hostTo(from, { t: 'res', r: H.r, u, dup: 1 }); return; }
        const km = D.dk(u, H.ans);
        p.g.push([u, km]);
        p.best = p.best == null ? km : Math.min(p.best, km);
        hostTo(from, { t: 'res', r: H.r, u, d: km, ok: u === H.ans ? 1 : 0 });
        if (u === H.ans) { p.st = 1; endRound(from); }
        else hostSend({ t: 'pr', r: H.r, s: standings() });
      } else if (d.t === 'give') {
        if (!p || H.over || d.r !== H.r || p.st !== 0) return;
        p.st = 2;
        hostSend({ t: 'pr', r: H.r, s: standings() });
        checkEnd();
      } else if (d.t === 'rm') {
        if (from !== api.net.leader && from !== P.me) return;
        if (from !== api.net.leader && !isLeader()) return;
        const ps = (api.net.players || []).filter(x => x.id === P.me || x.inGame !== false);
        newRound(ps.length ? ps : [...H.pl.values()].filter(x => x.st !== 3));
      }
    };
    const onClient = d => {
      if (!d || typeof d.t !== 'string' || G.mode !== 'race') return;
      if (d.t === 'st') {
        R.on = true; R.r = d.r | 0; R.terr = !!d.terr; R.w = null; R.s = Array.isArray(d.s) ? d.s : []; R.lastWin = -1; R.gave = false;
        closeModal();
        startRound(-1, [], null);
        setMsg(T('Round {n}: find the mystery country first!', { n: nf(R.r) }), 'good');
        SND.join();
        stage.focus({ preventScroll: true });
      } else if (d.t === 'res') {
        if ((d.r | 0) !== R.r) return;
        const u = d.u | 0;
        if (d.dup) { G.pend.delete(u); fail(T('You already guessed {c}.', { c: nameOf(u) })); return; }
        if (typeof d.d !== 'number' || !U[u]) return;
        if (d.ok) { R.lastWin = u; G.ans = u; }
        addGuess(u, Math.max(0, d.d));
        if (!d.ok) setMsg(msgEl.textContent, msgEl.classList.contains('good') ? 'good' : '');
      } else if (d.t === 'pr') {
        if ((d.r | 0) !== R.r) return;
        R.s = Array.isArray(d.s) ? d.s : []; renderRace();
      } else if (d.t === 'end') {
        if ((d.r | 0) !== R.r) return;
        R.s = Array.isArray(d.s) ? d.s : []; R.w = d.w == null ? null : d.w;
        const a = d.a | 0;
        if (!U[a]) return;
        G.ans = a; G.over = true; G.won = R.w === P.me; G.gave = !G.won;
        paintAll();
        if (!G.g.some(x => x.u === a)) fill(a, hex(S.opts.cb ? WIN_CB : WIN));
        focus(a); flashU = a; flashT = performance.now() + 900; showTip(a);
        if (G.won) SND.win(); else SND.lose();
        setMsg(G.won ? T('You won the race!') : T('The mystery country was {c}.', { c: nameOf(a) }), G.won ? 'good' : '');
        renderAll();
        api.timeout(() => { if (G.mode === 'race' && G.over && !modal) showRaceResults(); }, 1300);
      } else if (d.t === 'snap') {
        R.on = true; R.r = d.r | 0; R.terr = !!d.terr; R.s = Array.isArray(d.s) ? d.s : [];
        if (!P.me) { try { P.me = R.me = api.net.id; } catch (e) {} }
        R.gave = R.s.some(x => Array.isArray(x) && x[0] === P.me && x[4] === 2);
        startRound(-1, [], null);
        (Array.isArray(d.g) ? d.g : []).forEach(x => { if (Array.isArray(x) && U[x[0] | 0]) { G.g.push({ u: x[0] | 0, d: Math.max(0, +x[1] || 0) }); } });
        paintAll(); renderAll();
        if (d.end) onClient({ t: 'end', r: d.r, w: d.w, a: d.a, s: d.s });
      }
    };
    const renderRace = () => {
      const box = q('.gb-race');
      if (G.mode !== 'race' || !R.on) { box.classList.remove('on'); box.innerHTML = ''; return; }
      const rows = R.s.slice().sort((a, b) => (b[4] === 1) - (a[4] === 1) || (a[4] === 2) - (b[4] === 2) || (a[3] < 0) - (b[3] < 0) || a[3] - b[3] || a[2] - b[2]);
      box.innerHTML = rows.map(s => {
        const st = s[4] | 0, me = s[0] === P.me;
        const info = st === 1 ? T('Found it in {n}', { n: nf(s[2]) }) : st === 2 ? T('Gave up') : st === 3 ? T('Left the race') : s[2] === 1 ? T('1 guess · closest {k}', { k: fmtKm(Math.max(0, s[3])) }) : s[2] ? T('{n} guesses · closest {k}', { n: nf(s[2]), k: fmtKm(Math.max(0, s[3])) }) : T('No guesses yet');
        const nm = String(s[1] || '');
        return '<div class="' + (me ? 'me ' : '') + (st === 1 ? 'won' : '') + '"><i>' + esc(nm.slice(0, 2).toUpperCase()) + '</i><span translate="no">' + esc(nm) + (me ? ' (' + esc(T('you')) + ')' : '') + '</span><em>' + esc(info) + '</em></div>';
      }).join('');
      box.classList.add('on');
    };
    const showRaceResults = () => {
      const w = R.s.find(s => s[0] === R.w);
      renderRace();
      const kick = G.won ? T('You won the race!') : w ? T('{p} found it first', { p: String(w[1]) }) : T('Nobody found it');
      const html = '<p class="g-ov-kicker" translate="no">' + esc(kick) + '</p><h3 class="g-ov-title" translate="no">' + esc(T('It was {c}', { c: nameOf(G.ans) })) + '</h3><p class="g-ov-text">' + esc(T('You made {n}.', { n: G.g.length === 1 ? T('1 guess') : T('{n} guesses', { n: nf(G.g.length) }) })) + '</p><div class="gb-race on" style="text-align:left;margin-bottom:14px;max-height:220px">' + q('.gb-race').innerHTML + '</div><div class="gb-btns">' + (isLeader() ? '<button class="g-btn" type="button" data-q="rm">' + esc(T('Rematch')) + '</button><button class="g-btn ghost" type="button" data-q="lobby">' + esc(T('Back to the party')) + '</button>' : '<button class="g-btn ghost" type="button" data-c="x">' + esc(T('Close')) + '</button>') + '</div>';
      const el = openModal(html);
      api.on(el, 'click', e => {
        const b = e.target.closest('[data-q]');
        if (!b) return;
        closeModal();
        if (b.dataset.q === 'rm') P.up({ t: 'rm' });
        else if (P.hub) openRoom(); else P.up({ t: 'rm' });
      });
    };
    const hook = () => {
      if (P.hooked) return;
      P.hooked = true;
      api.net.on('data', (d, from) => { if (!api.alive) return; if (api.net.role === 'host') { if (d && (d.t === 'g' || d.t === 'give' || d.t === 'rm')) onHost(d, from); } else onClient(d); });
      api.net.on('leave', p => { if (api.net.role !== 'host' || !p) return; const x = H.pl.get(p.id); if (x && x.st === 0) { x.st = 3; hostSend({ t: 'pr', r: H.r, s: standings() }); checkEnd(); } });
      api.net.on('rejoin', p => {
        if (api.net.role !== 'host' || !p) return;
        const x = H.pl.get(p.id);
        if (!x) return;
        if (x.st === 3) x.st = 0;
        hostTo(p.id, { t: 'snap', r: H.r, terr: H.terr, g: x.g, s: standings(), end: H.over ? 1 : 0, w: H.over ? H.w : null, a: H.over ? H.ans : null });
        if (!H.over) hostSend({ t: 'pr', r: H.r, s: standings() });
      });
      api.net.on('lobby', () => { if (api.net.role !== 'host' && G.mode === 'race') { R.on = false; renderAll(); openRoom(); } });
      api.net.on('close', why => {
        if (G.mode !== 'race') return;
        R.on = false; P.hub = false;
        closeModal();
        api.toast(T(why === 'kicked' ? 'You were removed from the party' : why === 'host-left' ? 'The host left, so the race ended' : 'Lost connection to the party'));
        startPrac(false);
      });
    };
    const openRoom = async () => {
      hook();
      const rr = root.getBoundingClientRect(), hd = document.fullscreenElement ? 0 : topBar();
      if (rr.top < hd) { try { window.scrollBy({ top: rr.top - hd - 8, behavior: 'instant' }); } catch (e) {} }
      G.mode = 'race'; R.on = false; renderAll();
      let r = null;
      try { r = await api.net.room(ROOM); } catch (e) { r = null; }
      if (!api.alive) return;
      if (!r) { if (G.mode === 'race') { R.on = false; if (S.mode === 'daily') startDaily(); else startPrac(false); } return; }
      P.me = r.id; P.hub = r.role === 'host'; R.me = r.id;
      G.mode = 'race';
      if (P.hub) newRound(r.players || []);
      else { renderAll(); setMsg(T('Waiting for the host…')); }
    };
    const startOnline = () => {
      G.mode = 'race'; R.on = false;
      G.g = []; G.ans = -1; G.over = false; G.won = false; G.hc = G.hl = false;
      showTip(-1); paintAll(); renderAll(); setMsg('');
      openRoom();
    };
    const leaveRace = () => { R.on = false; P.hub = false; try { api.net.close(); } catch (e) {} };

    let langNow = langIx();
    const mo = new MutationObserver(() => { if (langIx() !== langNow) { langNow = langIx(); setMsg(''); renderAll(); if (lastShown >= 0) showTip(lastShown); if (input.value) { sugItems = suggest(input.value); renderSug(); } } });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    api.on(window, 'storage', e => {
      if (!api.alive || (e.key && e.key.slice(-12) !== ':globe-guess')) return;
      const n = loadSave(api, D), was = JSON.stringify([S.daily, S.prac.cur]);
      S.opts = n.opts; S.stats = n.stats; S.daily = n.daily; S.prac = n.prac;
      if (G.mode === 'race' || G.over || JSON.stringify([S.daily, S.prac.cur]) === was) { paintAll(); renderAll(); return; }
      closeMenus(); closeSug();
      if (G.mode === 'daily') startDaily(); else startPrac(false);
    });

    const fitFs = () => {
      const f = document.fullscreenElement, coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
      const st = f && f.contains(root) ? (f.querySelector('.play-stage') || f) : null;
      const on = !!st && (coarse || st.clientHeight < 560);
      if (!on) { if (root.classList.contains('gb-fit')) { root.classList.remove('gb-fit', 'gb-fitl'); root.style.removeProperty('--fw'); root.style.removeProperty('--fh'); view.dirty = true; } return; }
      const w = Math.max(280, Math.floor(st.clientWidth)), h = Math.max(260, Math.floor(st.clientHeight));
      if (root.style.getPropertyValue('--fw') === w + 'px' && root.style.getPropertyValue('--fh') === h + 'px' && root.classList.contains('gb-fit')) return;
      root.style.setProperty('--fw', w + 'px'); root.style.setProperty('--fh', h + 'px');
      root.classList.add('gb-fit'); root.classList.toggle('gb-fitl', w > h); view.dirty = true;
    };
    api.on(document, 'fullscreenchange', () => { fitFs(); requestAnimationFrame(fitFs); });
    api.on(window, 'resize', fitFs);
    fitFs();
    renderAll();
    if (api.net.invite) startOnline(); else if (S.mode === 'prac') { startPrac(false); if (restarted) restartPrac(); } else startDaily();
    if (!S.opts.seen) { S.opts.seen = true; persist(); api.timeout(() => { if (!modal && !G.g.length && G.mode !== 'race') showHow(); }, 600); }

    const gl = await api.gl(720, 640, { alpha: true, antialias: true });
    if (!gl || !api.alive) return { destroy() { mo.disconnect(); } };
    buildGlobe(gl);
    if (G.g.length) { const f = G.over && G.ans >= 0 ? G.ans : closest().u; if (f >= 0) { view.lon = U[f].lon; view.lat = clamp(U[f].lat, -60, 60); view.z = Math.max(zoomFor(f), 2.4); } }
    view.dirty = true;
    api.loop(tick);
    api.on(document, 'visibilitychange', () => { view.dirty = true; });
    root._gb = {
      D, G, S, R, view, H,
      find: t => { const c = norm(t).replace(/ /g, ''); return D.exact.has(c) ? D.exact.get(c) : -1; },
      code: u => U[u] && U[u].code, idx: c => D.byCode.has(c) ? D.byCode.get(c) : -1,
      dist: (a, b) => D.dk(a, b), suggest, guess, submit, giveUp, showResults, showRaceResults, shareText, pickAt, toScreen: (lo, la) => Object.assign({}, toScreen(lo, la, { x: 0, y: 0, vis: false })),
      stats: () => ({ tris: V.tris, verts: V.verts, cost: V.cost }), setMode, startPrac, dailyAns, dayNo
    };
    return { destroy() { lastEnd = Date.now(); mo.disconnect(); if (ac) { try { ac.close(); } catch (e) {} } ac = null; } };
  }

  Ameplay.register({
    id: 'globe-guess',
    title: 'Globe Guess',
    category: 'Brain',
    tint: '#3f7fd0',
    better: 'low',
    format: v => (v === 1 ? T('1 guess') : T('{n} guesses', { n: v })),
    width: 1040,
    blurb: 'Find the mystery country on a 3D globe. Every guess is coloured by how close its border is: the hotter the colour, the closer you are. Daily country, unlimited practice and online races.',
    help: 'Type a country, then press Enter · drag to spin the globe · scroll or pinch to zoom · arrow keys turn the globe',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="22"/><path d="M10 32h44M32 10c6 6 9 13.4 9 22s-3 16-9 22c-6-6-9-13.4-9-22s3-16 9-22z"/></svg>',
    css: CSS,
    mount
  });
})();
