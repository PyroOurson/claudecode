
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = 'Nunito, "Arial Rounded MT Bold", system-ui, sans-serif';
  const FCJK = '"Noto Serif CJK TC","Noto Serif TC","Songti TC","PMingLiU","MingLiU","Yu Mincho","Hiragino Mincho ProN","SimSun","Microsoft JhengHei","Microsoft YaHei",serif';
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];

  let cjkOK = null;
  function hasCJK() {
    if (cjkOK !== null) return cjkOK;
    cjkOK = true;
    try {
      const c = document.createElement('canvas'); c.width = 44; c.height = 44;
      const x = c.getContext('2d', { willReadFrequently: true });
      const sig = ch => {
        x.clearRect(0, 0, 44, 44); x.font = '32px ' + FCJK; x.fillStyle = '#000'; x.textBaseline = 'alphabetic'; x.fillText(ch, 4, 34);
        const d = x.getImageData(0, 0, 44, 44).data; let a = 0, b = 0;
        for (let i = 3; i < d.length; i += 4) { a += d[i]; b += d[i] * (i % 997); }
        return a + ':' + b;
      };
      cjkOK = sig('萬') !== sig('龘') && sig('發') !== sig('龘') && sig('東') !== sig('龘');
    } catch (e) { cjkOK = true; }
    return cjkOK;
  }
  function rrp(x, px, py, w, h, r) {
    x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
  }
  function glyph(x, ch, fb, size, col, cx, cy, wgt, emboss) {
    x.font = (wgt || 800) + ' ' + size + 'px ' + (hasCJK() ? FCJK : FONT);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const s = hasCJK() ? ch : fb;
    if (emboss) { x.fillStyle = 'rgba(255,255,255,.95)'; x.fillText(s, cx + emboss, cy + emboss); }
    x.fillStyle = col; x.fillText(s, cx, cy);
  }

  const PINC = { G: ['#0b6d38', '#1fae5c'], R: ['#b9121a', '#ee3d45'], B: ['#10357f', '#3375d6'] };
  function disc(x, cx, cy, r, c) {
    const [d, l] = PINC[c];
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = d; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .8, 0, TAU); x.fillStyle = '#fcfbf3'; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .66, 0, TAU); x.fillStyle = l; x.fill();
    if (r > 5) {
      x.fillStyle = '#fcfbf3';
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; x.beginPath(); x.arc(cx + Math.cos(a) * r * .42, cy + Math.sin(a) * r * .42, r * .11, 0, TAU); x.fill(); }
    }
    x.beginPath(); x.arc(cx, cy, r * .27, 0, TAU); x.fillStyle = d; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .11, 0, TAU); x.fillStyle = '#fcfbf3'; x.fill();
  }
  function bigDisc(x, cx, cy, r) {
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = PINC.B[0]; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .92, 0, TAU); x.fillStyle = '#fcfbf3'; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .86, 0, TAU); x.fillStyle = PINC.G[0]; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .7, 0, TAU); x.fillStyle = '#fcfbf3'; x.fill();
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12; x.beginPath(); x.arc(cx + Math.cos(a) * r * .78, cy + Math.sin(a) * r * .78, r * .045, 0, TAU); x.fillStyle = PINC.G[1]; x.fill();
    }
    for (let i = 0; i < 8; i++) {
      x.save(); x.translate(cx, cy); x.rotate(i * TAU / 8);
      x.beginPath(); x.ellipse(0, -r * .39, r * .13, r * .24, 0, 0, TAU); x.fillStyle = i % 2 ? PINC.R[1] : PINC.R[0]; x.fill();
      x.restore();
    }
    x.beginPath(); x.arc(cx, cy, r * .2, 0, TAU); x.fillStyle = '#f2b81c'; x.fill();
    x.beginPath(); x.arc(cx, cy, r * .08, 0, TAU); x.fillStyle = PINC.R[0]; x.fill();
  }
  const SC = { G: ['#0a6a33', '#34c46f'], R: ['#a3101a', '#f0525a'], B: ['#0e3a86', '#4684e6'] };
  function stick(x, cx, cy, len, sw, c, tilt) {
    x.save(); x.translate(cx, cy); x.rotate(tilt || 0);
    const [d, l] = SC[c], g = x.createLinearGradient(-sw / 2, 0, sw / 2, 0);
    g.addColorStop(0, d); g.addColorStop(.4, l); g.addColorStop(1, d);
    rrp(x, -sw / 2, -len / 2, sw, len, sw * .42); x.fillStyle = g; x.fill();
    x.lineWidth = Math.max(.5, sw * .08); x.strokeStyle = 'rgba(0,0,0,.45)'; x.stroke();
    x.fillStyle = d;
    x.fillRect(-sw / 2, -sw * .14, sw, sw * .28);
    x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(-sw * .32, -sw * .14, sw * .64, Math.max(.5, sw * .06));
    x.fillStyle = d;
    x.fillRect(-sw / 2, -len / 2 + len * .17, sw, sw * .18); x.fillRect(-sw / 2, len / 2 - len * .17 - sw * .18, sw, sw * .18);
    x.restore();
  }
  function bird(x, w, h) {
    x.save(); x.translate(w / 2, h / 2); x.scale(w / 100, h / 130);
    const fan = [[-64, '#0e3a86'], [-44, '#0a6a33'], [-24, '#d4a017'], [-4, '#a3101a'], [16, '#0a6a33']];
    for (const [a, c] of fan) {
      x.save(); x.translate(-8, 14); x.rotate((a - 20) * Math.PI / 180);
      x.beginPath(); x.ellipse(0, 28, 9, 30, 0, 0, TAU); x.fillStyle = c; x.fill();
      x.beginPath(); x.ellipse(0, 46, 4.5, 6, 0, 0, TAU); x.fillStyle = '#fcfbf3'; x.fill();
      x.beginPath(); x.arc(0, 46, 2.2, 0, TAU); x.fillStyle = '#0e3a86'; x.fill();
      x.restore();
    }
    x.beginPath(); x.ellipse(0, 6, 24, 16, -.35, 0, TAU); x.fillStyle = '#0a8a45'; x.fill();
    x.beginPath(); x.ellipse(-4, 8, 14, 8, -.5, 0, TAU); x.fillStyle = '#a3101a'; x.fill();
    x.beginPath(); x.ellipse(2, 7, 9, 4, -.5, 0, TAU); x.fillStyle = '#f0525a'; x.fill();
    x.beginPath(); x.moveTo(12, -2); x.quadraticCurveTo(26, -14, 24, -34); x.lineTo(34, -34); x.quadraticCurveTo(36, -10, 20, 8); x.closePath(); x.fillStyle = '#0a8a45'; x.fill();
    x.beginPath(); x.arc(30, -38, 10, 0, TAU); x.fillStyle = '#0a8a45'; x.fill();
    x.beginPath(); x.moveTo(39, -40); x.lineTo(52, -35); x.lineTo(39, -33); x.closePath(); x.fillStyle = '#f2a516'; x.fill();
    x.beginPath(); x.arc(32, -40, 2.6, 0, TAU); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.arc(32.6, -40, 1.3, 0, TAU); x.fillStyle = '#111'; x.fill();
    x.strokeStyle = '#a3101a'; x.lineWidth = 2.4; x.lineCap = 'round';
    for (const a of [-10, 0, 10]) { x.beginPath(); x.moveTo(28, -48); x.lineTo(28 + a * .5, -58); x.stroke(); }
    x.strokeStyle = '#b8860b'; x.lineWidth = 2.4;
    x.beginPath(); x.moveTo(4, 20); x.lineTo(2, 34); x.moveTo(10, 20); x.lineTo(12, 34); x.stroke();
    x.strokeStyle = '#0a6a33'; x.lineWidth = 5; x.beginPath(); x.moveTo(-26, 36); x.lineTo(30, 36); x.stroke();
    x.fillStyle = '#0a6a33'; x.fillRect(-4, 33.5, 3, 5);
    x.restore();
  }
  const SOU = {
    2: [[.5, .27, 'G'], [.5, .73, 'B']],
    3: [[.5, .27, 'G'], [.3, .73, 'G'], [.7, .73, 'G']],
    4: [[.3, .27, 'G'], [.7, .27, 'B'], [.3, .73, 'B'], [.7, .73, 'G']],
    5: [[.3, .26, 'G'], [.7, .26, 'G'], [.5, .5, 'R'], [.3, .74, 'G'], [.7, .74, 'G']],
    6: [[.2, .27, 'G'], [.5, .27, 'B'], [.8, .27, 'G'], [.2, .73, 'G'], [.5, .73, 'B'], [.8, .73, 'G']],
    7: [[.5, .18, 'R'], [.2, .5, 'G'], [.5, .5, 'B'], [.8, .5, 'G'], [.2, .83, 'G'], [.5, .83, 'B'], [.8, .83, 'G']],
    8: [[.17, .27, 'G', .38], [.39, .27, 'G', -.38], [.61, .27, 'G', .38], [.83, .27, 'G', -.38], [.17, .73, 'G', -.38], [.39, .73, 'G', .38], [.61, .73, 'G', -.38], [.83, .73, 'G', .38]],
    9: [[.2, .17, 'G'], [.5, .17, 'G'], [.8, .17, 'G'], [.2, .5, 'R'], [.5, .5, 'R'], [.8, .5, 'R'], [.2, .83, 'B'], [.5, .83, 'B'], [.8, .83, 'B']]
  };
  const PIN = {
    2: [[.5, .27, 'G'], [.5, .73, 'R']],
    3: [[.27, .2, 'B'], [.5, .5, 'R'], [.73, .8, 'G']],
    4: [[.3, .27, 'G'], [.7, .27, 'B'], [.3, .73, 'B'], [.7, .73, 'G']],
    5: [[.3, .25, 'G'], [.7, .25, 'B'], [.5, .5, 'R'], [.3, .75, 'B'], [.7, .75, 'G']],
    6: [[.3, .2, 'G'], [.7, .2, 'G'], [.3, .58, 'R'], [.7, .58, 'R'], [.3, .84, 'R'], [.7, .84, 'R']],
    7: [[.25, .15, 'G'], [.5, .26, 'G'], [.75, .37, 'G'], [.3, .65, 'R'], [.7, .65, 'R'], [.3, .87, 'R'], [.7, .87, 'R']],
    8: [[.3, .14, 'B'], [.7, .14, 'B'], [.3, .38, 'B'], [.7, .38, 'B'], [.3, .62, 'B'], [.7, .62, 'B'], [.3, .86, 'B'], [.7, .86, 'B']],
    9: [[.2, .17, 'G'], [.5, .17, 'G'], [.8, .17, 'G'], [.2, .5, 'R'], [.5, .5, 'R'], [.8, .5, 'R'], [.2, .83, 'B'], [.5, .83, 'B'], [.8, .83, 'B']]
  };
  function petals(x, n, r0, rl, rw, col, rot) {
    for (let i = 0; i < n; i++) {
      x.save(); x.rotate(rot + i * TAU / n);
      x.beginPath(); x.ellipse(0, -r0 - rl / 2, rw, rl / 2, 0, 0, TAU); x.fillStyle = col; x.fill();
      x.restore();
    }
  }
  function flowerArt(x, k, w, h) {
    const cx = w / 2, cy = h * .4, u = w / 64;
    x.save(); x.translate(cx, cy); x.scale(u, u);
    if (k === 34) {
      x.strokeStyle = '#6b3a1f'; x.lineWidth = 2.6; x.lineCap = 'round';
      x.beginPath(); x.moveTo(-22, 26); x.quadraticCurveTo(-4, 10, 14, 14); x.quadraticCurveTo(24, 16, 24, 2); x.stroke();
      for (const [px, py, s] of [[0, -2, 1], [-18, 14, .7], [22, 0, .75], [10, -16, .55]]) {
        x.save(); x.translate(px, py); x.scale(s, s);
        petals(x, 5, 3, 10, 6.2, '#ee6a98', 0);
        x.beginPath(); x.arc(0, 0, 3.2, 0, TAU); x.fillStyle = '#f7d54b'; x.fill();
        x.restore();
      }
    } else if (k === 35) {
      x.strokeStyle = '#1a8a45'; x.lineWidth = 3.4; x.lineCap = 'round';
      for (const a of [-1, 0, 1]) { x.beginPath(); x.moveTo(a * 4, 28); x.quadraticCurveTo(a * 20, 4, a * 26 + (a ? 0 : 0), -16 + (a ? 6 : 0)); x.stroke(); }
      x.save(); x.translate(0, -8);
      for (const a of [-1, 1]) { x.save(); x.rotate(a * .9); x.beginPath(); x.ellipse(0, -9, 5, 11, 0, 0, TAU); x.fillStyle = '#a45bd6'; x.fill(); x.restore(); }
      x.beginPath(); x.ellipse(0, -10, 5.5, 12, 0, 0, TAU); x.fillStyle = '#c387ee'; x.fill();
      x.beginPath(); x.ellipse(0, 4, 7, 5, 0, 0, TAU); x.fillStyle = '#7b3fb0'; x.fill();
      x.beginPath(); x.arc(0, 3, 2, 0, TAU); x.fillStyle = '#f7d54b'; x.fill();
      x.restore();
    } else if (k === 36) {
      petals(x, 18, 2, 19, 2.6, '#f2a516', 0);
      petals(x, 14, 2, 14, 2.9, '#f7c948', .2);
      petals(x, 10, 1, 8, 2.8, '#ffe27a', .1);
      x.beginPath(); x.arc(0, 0, 3.2, 0, TAU); x.fillStyle = '#b9651a'; x.fill();
    } else {
      x.strokeStyle = '#0f8a47'; x.lineWidth = 5.4; x.lineCap = 'round';
      for (const sx of [-9, 9]) { x.beginPath(); x.moveTo(sx, 28); x.lineTo(sx + (sx < 0 ? -2 : 2), -26); x.stroke(); }
      x.strokeStyle = '#0a5f2e'; x.lineWidth = 2;
      for (const sx of [-9, 9]) for (const yy of [-12, 2, 16]) { x.beginPath(); x.moveTo(sx - 4, yy); x.lineTo(sx + 4, yy); x.stroke(); }
      x.fillStyle = '#25b565';
      for (const [px, py, a] of [[-12, -18, -.9], [14, -8, .9], [-14, 6, -1.2], [16, 12, 1.2]]) { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.ellipse(0, -8, 3.6, 10, 0, 0, TAU); x.fill(); x.restore(); }
    }
    x.restore();
  }
  function seasonArt(x, k, w, h) {
    const cx = w / 2, cy = h * .4, u = w / 64;
    x.save(); x.translate(cx, cy); x.scale(u, u);
    if (k === 38) {
      petals(x, 5, 3, 12, 6.5, '#f58aa8', .3);
      petals(x, 5, 2, 8, 4, '#ffd0dc', .6);
      x.beginPath(); x.arc(0, 0, 3.4, 0, TAU); x.fillStyle = '#f7d54b'; x.fill();
    } else if (k === 39) {
      x.fillStyle = '#f7a21b';
      for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * TAU / 12); x.beginPath(); x.moveTo(-3, -13); x.lineTo(0, -24); x.lineTo(3, -13); x.closePath(); x.fill(); x.restore(); }
      x.beginPath(); x.arc(0, 0, 12.5, 0, TAU); x.fillStyle = '#ffcf3a'; x.fill();
      x.beginPath(); x.arc(0, 0, 8, 0, TAU); x.fillStyle = '#ff9a1a'; x.fill();
    } else if (k === 40) {
      x.beginPath(); x.moveTo(0, -24); x.lineTo(6, -14); x.lineTo(16, -18); x.lineTo(12, -6); x.lineTo(24, -4); x.lineTo(14, 6); x.lineTo(20, 14); x.lineTo(6, 14); x.lineTo(4, 26); x.lineTo(0, 16); x.lineTo(-4, 26); x.lineTo(-6, 14); x.lineTo(-20, 14); x.lineTo(-14, 6); x.lineTo(-24, -4); x.lineTo(-12, -6); x.lineTo(-16, -18); x.lineTo(-6, -14); x.closePath();
      x.fillStyle = '#e0561b'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#8c2b0a'; x.stroke();
      x.beginPath(); x.moveTo(0, -18); x.lineTo(0, 24); x.stroke();
    } else {
      x.strokeStyle = '#3d86d6'; x.lineWidth = 3; x.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        x.save(); x.rotate(i * Math.PI / 3);
        x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 24); x.stroke();
        for (const s of [-1, 1]) for (const yy of [-14, 14]) { x.beginPath(); x.moveTo(0, yy); x.lineTo(7, yy + s * 7); x.moveTo(0, yy); x.lineTo(-7, yy + s * 7); x.stroke(); }
        x.restore();
      }
    }
    x.restore();
  }

  function faceArt(x, kind, w, h, red) {
    const cx = w / 2, cy = h / 2, em = w >= 30 ? Math.max(.4, w * .012) : 0;
    if (kind < 9) {
      glyph(x, NUMS[kind], String(kind + 1), w * .56, red ? '#d1101a' : '#15151a', cx, h * .31, 800, em);
      glyph(x, '萬', 'M', w * .54, '#c4161c', cx, h * .72, 800, em);
      if (red) { x.beginPath(); x.arc(w * .2, h * .16, w * .06, 0, TAU); x.fillStyle = '#d1101a'; x.fill(); }
    } else if (kind < 18) {
      const n = kind - 8;
      const x0 = w * .12, x1 = w * .88, y0 = h * .11, y1 = h * .89, bw = x1 - x0, bh = y1 - y0;
      if (n === 1) { bigDisc(x, cx, cy, w * .37); if (red) { x.beginPath(); x.arc(cx, cy, w * .1, 0, TAU); x.fillStyle = '#d1101a'; x.fill(); } }
      else {
        const r = n <= 3 ? w * .21 : n <= 5 ? w * .175 : n === 6 ? w * .15 : n === 7 ? w * .135 : n === 8 ? w * .125 : w * .135;
        for (const [u, v, c] of PIN[n]) { disc(x, x0 + u * bw, y0 + v * bh, r, c); }
        if (red && n === 5) { disc(x, x0 + .5 * bw, y0 + .5 * bh, r * 1.12, 'R'); x.beginPath(); x.arc(x0 + .5 * bw, y0 + .5 * bh, r * .5, 0, TAU); x.fillStyle = '#d1101a'; x.fill(); x.beginPath(); x.arc(x0 + .5 * bw, y0 + .5 * bh, r * .2, 0, TAU); x.fillStyle = '#fcfbf3'; x.fill(); }
      }
    } else if (kind < 27) {
      const n = kind - 17;
      if (n === 1) { bird(x, w, h); return; }
      const x0 = w * .14, x1 = w * .86, y0 = h * .08, y1 = h * .92, bw = x1 - x0, bh = y1 - y0;
      const rows = n <= 2 ? 2 : n <= 3 ? 2 : n <= 6 ? 2 : n === 7 ? 3 : n === 8 ? 2 : 3;
      const len = n <= 6 || n === 8 ? bh * .45 : bh * .3, sw = w * (n === 9 || n === 7 || n === 6 || n === 8 ? .12 : .145);
      for (const [u, v, c, t] of SOU[n]) {
        let cc = c;
        if (red && n === 5 && c === 'R') cc = 'R';
        stick(x, x0 + u * bw, y0 + v * bh, n === 7 && v < .3 ? bh * .28 : len, sw, cc, t || 0);
      }
      if (red && n === 5) { x.beginPath(); x.arc(w * .2, h * .16, w * .06, 0, TAU); x.fillStyle = '#d1101a'; x.fill(); }
      void rows;
    } else if (kind < 31) {
      glyph(x, ['東', '南', '西', '北'][kind - 27], ['E', 'S', 'W', 'N'][kind - 27], w * .8, '#15151a', cx, cy + h * .01, 800, em);
    } else if (kind === 31) {
      x.lineJoin = 'round';
      rrp(x, w * .17, h * .13, w * .66, h * .74, w * .06); x.lineWidth = w * .07; x.strokeStyle = '#1b4fa8'; x.stroke();
      rrp(x, w * .27, h * .22, w * .46, h * .56, w * .03); x.lineWidth = w * .028; x.strokeStyle = '#4f86dc'; x.stroke();
    } else if (kind === 32) {
      glyph(x, '發', 'F', w * .8, '#0b8a3e', cx, cy + h * .01, 800, em);
    } else if (kind === 33) {
      glyph(x, '中', 'C', w * .82, '#d1101a', cx, cy + h * .01, 800, em);
    } else if (kind < 38) {
      const col = ['#d9366f', '#8f4fc9', '#d98a0c', '#168a47'][kind - 34];
      rrp(x, w * .08, h * .07, w * .84, h * .86, w * .08); x.lineWidth = Math.max(.8, w * .028); x.strokeStyle = col; x.globalAlpha = .55; x.stroke(); x.globalAlpha = 1;
      flowerArt(x, kind, w, h);
      glyph(x, ['梅', '蘭', '菊', '竹'][kind - 34], ['1', '2', '3', '4'][kind - 34], w * .3, col, cx, h * .78, 800, 0);
      x.font = '800 ' + (w * .17) + 'px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = col; x.fillText(String(kind - 33), w * .13, h * .1);
    } else {
      const col = ['#d9366f', '#e07a0c', '#c8441c', '#2f78c8'][kind - 38];
      rrp(x, w * .08, h * .07, w * .84, h * .86, w * .08); x.lineWidth = Math.max(.8, w * .028); x.strokeStyle = col; x.globalAlpha = .55; x.stroke(); x.globalAlpha = 1;
      seasonArt(x, kind, w, h);
      glyph(x, ['春', '夏', '秋', '冬'][kind - 38], ['1', '2', '3', '4'][kind - 38], w * .3, col, cx, h * .78, 800, 0);
      x.font = '800 ' + (w * .17) + 'px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillStyle = col; x.fillText(String(kind - 37), w * .13, h * .1);
    }
  }

  const SPR = new Map();
  const dprNow = () => Math.min(window.devicePixelRatio || 1, 2);
  function sprite(kind, w, o) {
    o = o || {};
    const dpr = dprNow(), key = kind + '|' + w + '|' + (o.red ? 1 : 0) + '|' + (o.shade || 0) + '|' + (o.thin ? 1 : 0) + '|' + dpr;
    let s = SPR.get(key);
    if (s) return s;
    if (SPR.size > 900) SPR.clear();
    const h = Math.round(w * 1.3), d = o.thin ? Math.max(1, Math.round(w * .07)) : Math.max(2, Math.round(w * .13)), cw = w + d, ch = h + d;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(cw * dpr); cv.height = Math.ceil(ch * dpr);
    const x = cv.getContext('2d');
    x.scale(dpr, dpr);
    const r = Math.max(2, w * .13);
    rrp(x, d, d, w, h, r);
    let g = x.createLinearGradient(d, d, d + w, d + h); g.addColorStop(0, '#1d8a58'); g.addColorStop(1, '#0a4f31');
    x.fillStyle = g; x.fill();
    rrp(x, d * .5, d * .5, w, h, r); g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e7dfc0'); g.addColorStop(1, '#bcb28b'); x.fillStyle = g; x.fill();
    x.lineWidth = 1; x.strokeStyle = 'rgba(0,0,0,.42)'; rrp(x, d, d, w, h, r); x.stroke();
    rrp(x, 0, 0, w, h, r);
    if (kind < 0) {
      g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2fa86c'); g.addColorStop(1, '#14744a');
      x.fillStyle = g; x.fill();
      x.save(); rrp(x, 0, 0, w, h, r); x.clip();
      x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = Math.max(.6, w * .02);
      for (let i = -h; i < w + h; i += Math.max(3, w * .17)) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); x.beginPath(); x.moveTo(i + h, 0); x.lineTo(i, h); x.stroke(); }
      x.restore();
      rrp(x, w * .1, w * .1, w * .8, h - w * .2, r * .6); x.lineWidth = Math.max(.7, w * .03); x.strokeStyle = 'rgba(255,255,255,.35)'; x.stroke();
    } else {
      g = x.createLinearGradient(0, 0, w * .6, h); g.addColorStop(0, '#fffef8'); g.addColorStop(1, '#f1e9cd');
      x.fillStyle = g; x.fill();
      x.save(); rrp(x, 0, 0, w, h, r); x.clip();
      x.lineWidth = Math.max(1, w * .05); x.strokeStyle = 'rgba(255,255,255,.95)'; rrp(x, w * .02, w * .02, w - w * .04, h - w * .04, r); x.stroke();
      x.lineWidth = Math.max(1, w * .035); x.strokeStyle = 'rgba(150,130,80,.35)'; rrp(x, -w * .01, -w * .01, w + w * .02, h + w * .02, r); x.stroke();
      x.restore();
      x.save(); x.translate(w * .06, h * .05); faceArt(x, kind, w * .88, h * .9, o.red); x.restore();
    }
    x.lineWidth = 1; x.strokeStyle = 'rgba(60,45,20,.5)'; rrp(x, 0, 0, w, h, r); x.stroke();
    if (o.shade) { rrp(x, 0, 0, w, h, r); x.fillStyle = 'rgba(30,50,80,' + o.shade + ')'; x.fill(); }
    s = { cv, w, h, d, cw, ch };
    SPR.set(key, s);
    return s;
  }

  function mkAudio(api) {
    let ac = null, master = null, noise = null;
    function A() {
      if (api.muted) return null;
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ac = new C(); } catch (e) { return null; }
        master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate >> 1, ac.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    function nz(t, dur, f, q, vol, f2) {
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = noise; bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, t); if (f2) bp.frequency.exponentialRampToValueAtTime(f2, t + dur); bp.Q.value = q;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(bp); bp.connect(g); g.connect(master); s.start(t, Math.random() * .3); s.stop(t + dur + .02);
    }
    function tn(t, dur, type, f0, f1, vol) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
    }
    function play(k) {
      if (!A()) return;
      const t = ac.currentTime + .005;
      try {
        if (k === 'clack') { nz(t, .045, 2100, 1.6, .55); nz(t, .07, 520, 1.2, .35); tn(t, .07, 'sine', 210, 95, .22); }
        else if (k === 'soft') { nz(t, .05, 1500, 1.2, .3); tn(t, .06, 'sine', 160, 90, .12); }
        else if (k === 'select') { tn(t, .06, 'sine', 720, 900, .05); nz(t, .025, 3000, 1, .12); }
        else if (k === 'match') { nz(t, .05, 2200, 1.4, .4); [784, 1047].forEach((f, i) => tn(t + .03 + i * .08, .22, 'sine', f, f, .07)); }
        else if (k === 'bad') { tn(t, .16, 'triangle', 220, 140, .08); }
        else if (k === 'deal') { for (let i = 0; i < 6; i++) nz(t + i * .045, .035, 2400 + Math.random() * 900, 1.3, .24); }
        else if (k === 'shuffle') { for (let i = 0; i < 26; i++) nz(t + i * .03, .04, 1500 + Math.random() * 2000, 1.2, .18); }
        else if (k === 'call') { tn(t, .22, 'sawtooth', 330, 520, .06); tn(t + .1, .26, 'square', 440, 660, .045); nz(t, .05, 2000, 1, .3); }
        else if (k === 'riichi') { tn(t, .3, 'triangle', 880, 880, .07); tn(t + .12, .4, 'triangle', 1318, 1318, .06); nz(t, .06, 1800, 1, .3); }
        else if (k === 'win') [523, 659, 784, 1047, 1318].forEach((f, i) => tn(t + i * .09, .4, 'sine', f, f, .08));
        else if (k === 'lose') { tn(t, .5, 'sine', 330, 150, .07); tn(t + .25, .5, 'sine', 247, 110, .06); }
        else if (k === 'tick') tn(t, .03, 'square', 1500, 1500, .015);
        else if (k === 'hint') { tn(t, .12, 'sine', 988, 988, .05); tn(t + .1, .16, 'sine', 1319, 1319, .05); }
        else if (k === 'turn') { tn(t, .09, 'sine', 660, 660, .045); }
      } catch (e) {}
    }
    return play;
  }

  const H = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };


  const MJ_LAYOUTS = (() => {
    const out = [];
    const mk = (id, name, blurb, f) => {
      const t = [];
      const add = (c, r, z) => t.push([Math.round(c * 2), Math.round(r * 2), z]);
      const asc = (z, r0, c0, rows, dc, dr) => rows.forEach((s, r) => { for (let c = 0; c < s.length; c++) if (s[c] === 'X') add(c0 + c + (dc || 0), r0 + r + (dr || 0), z); });
      const box = (z, c0, r0, cw, rh, dc, dr) => { for (let r = 0; r < rh; r++) for (let c = 0; c < cw; c++) add(c0 + c + (dc || 0), r0 + r + (dr || 0), z); };
      f({ add, asc, box });
      const seen = new Set(), slots = [];
      for (const [x, y, z] of t) { const k = x + ',' + y + ',' + z; if (!seen.has(k)) { seen.add(k); slots.push({ x, y, z }); } }
      if (slots.length % 2) slots.pop();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zm = 0;
      for (const s of slots) { x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x); y1 = Math.max(y1, s.y); zm = Math.max(zm, s.z); }
      slots.forEach(s => { s.x -= x0; s.y -= y0; });
      const n = slots.length;
      const above = slots.map(() => []), left = slots.map(() => []), right = slots.map(() => []);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const a = slots[i], b = slots[j], dx = b.x - a.x, dy = b.y - a.y;
        if (b.z > a.z && Math.abs(dx) < 2 && Math.abs(dy) < 2) above[i].push(j);
        if (b.z === a.z && Math.abs(dy) < 2) { if (dx === -2) left[i].push(j); else if (dx === 2) right[i].push(j); }
      }
      const order = slots.map((s, i) => i).sort((a, b) => slots[a].z - slots[b].z || slots[a].y - slots[b].y || slots[a].x - slots[b].x);
      out.push({ id, name, blurb, slots, n, above, left, right, order, w: x1 - x0 + 2, h: y1 - y0 + 2, zmax: zm });
    };
    mk('turtle', 'Turtle', 'The classic Shanghai layout', ({ add, asc, box }) => {
      asc(0, 0, 0, [' XXXXXXXXXXXX  ', '   XXXXXXXX    ', '  XXXXXXXXXX   ', ' XXXXXXXXXXXX  ', ' XXXXXXXXXXXX  ', '  XXXXXXXXXX   ', '   XXXXXXXX    ', ' XXXXXXXXXXXX  ']);
      add(0, 3.5, 0); add(13, 3.5, 0); add(14, 3.5, 0);
      box(1, 4, 1, 6, 6); box(2, 5, 2, 4, 4); box(3, 6, 3, 2, 2); add(6.5, 3.5, 4);
    });
    mk('pyramid', 'Pyramid', 'Climb the stepped pyramid', ({ add, box }) => {
      box(0, 0, 0, 12, 6); box(1, 1, 1, 10, 4); box(2, 2, 2, 8, 2);
      for (let c = 3; c <= 8; c++) add(c, 2.5, 3);
      for (let c = 4; c <= 7; c++) add(c, 2.5, 4);
      add(5, 2.5, 5); add(6, 2.5, 5);
    });
    mk('fortress', 'Fortress', 'Walls, towers and a hidden keep', ({ add, asc, box }) => {
      asc(0, 0, 0, ['XXXXXXXXXXXXXX', 'XX          XX', 'X  XXXXXXXX  X', 'X  X      X  X', 'X  X      X  X', 'X  XXXXXXXX  X', 'XX          XX', 'XXXXXXXXXXXXXX']);
      box(0, 5, 3, 4, 2);
      for (const [c, r] of [[0, 0], [12, 0], [0, 6], [12, 6]]) { box(1, c, r, 2, 2); box(2, c, r, 2, 2); add(c + .5, r + .5, 3); }
      box(1, 4, 2, 6, 1); box(1, 4, 5, 6, 1); box(1, 6, 3, 2, 2);
      add(6, 3.5, 2); add(7, 3.5, 2);
    });
    mk('cross', 'Cross', 'Four arms meeting in the middle', ({ add, box }) => {
      box(0, 4, 0, 4, 2); box(0, 0, 2, 12, 4); box(0, 4, 6, 4, 2);
      box(1, 2, 2, 8, 4); box(2, 4, 2, 4, 4); box(3, 4, 3, 4, 2); box(4, 5, 3, 2, 2);
      add(5, 3.5, 5); add(6, 3.5, 5);
    });
    mk('hourglass', 'Hourglass', 'Two funnels, tightly stacked', ({ asc }) => {
      asc(0, 0, 0, ['XXXXXXXXXXXXXX', ' XXXXXXXXXXXX ', '  XXXXXXXXXX  ', '   XXXXXXXX   ', '   XXXXXXXX   ', '  XXXXXXXXXX  ', ' XXXXXXXXXXXX ', 'XXXXXXXXXXXXXX']);
      asc(1, 0, 2, ['XXXXXXXXXX', ' XXXXXXXX ', '  XXXXXX  ', '   XXXX   ', '   XXXX   ', '  XXXXXX  ', ' XXXXXXXX ', 'XXXXXXXXXX']);
    });
    mk('peaks', 'Twin Peaks', 'Two mountains joined by a pass', ({ add, box }) => {
      for (const dc of [0, 8]) { box(0, 0, 0, 7, 6, dc); box(1, 1, 1, 5, 4, dc); box(2, 2, 2, 3, 2, dc); }
      box(0, 7, 1, 1, 4);
      add(3, 2.5, 3); add(11, 2.5, 3);
    });
    mk('starter', 'Starter', 'A small, friendly warm-up', ({ box }) => {
      box(0, 0, 0, 12, 4); box(1, 2, 1, 8, 2);
    });
    return out;
  })();

  function mjShuffle(a, R) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  const mjGroup = k => k < 34 ? k : k < 38 ? 100 : 101;
  const mjMatch = (a, b) => mjGroup(a) === mjGroup(b);
  function mjPairTypes(count, R) {
    const all = [];
    for (let k = 0; k < 34; k++) all.push([k, k], [k, k]);
    const fl = mjShuffle([34, 35, 36, 37], R), se = mjShuffle([38, 39, 40, 41], R);
    all.push([fl[0], fl[1]], [fl[2], fl[3]], [se[0], se[1]], [se[2], se[3]]);
    return mjShuffle(all, R).slice(0, count);
  }
  function mjFreeAt(L, alive, i) {
    if (!alive[i]) return false;
    for (const j of L.above[i]) if (alive[j]) return false;
    let l = false, r = false;
    for (const j of L.left[i]) if (alive[j]) { l = true; break; }
    if (!l) return true;
    for (const j of L.right[i]) if (alive[j]) { r = true; break; }
    return !r;
  }
  function mjDeal(L, R, types, slotsAlive) {
    const n = L.n;
    for (let attempt = 0; attempt < 60; attempt++) {
      const alive = new Uint8Array(n);
      const idx = [];
      for (let i = 0; i < n; i++) if (!slotsAlive || slotsAlive[i]) { alive[i] = 1; idx.push(i); }
      const pairs = [];
      let ok = true, left = idx.length;
      while (left > 0) {
        const free = [];
        for (const i of idx) if (alive[i] && mjFreeAt(L, alive, i)) free.push(i);
        if (free.length < 2) { ok = false; break; }
        let a = -1, b = -1;
        for (let tries = 0; tries < 14; tries++) {
          const p = free[Math.floor(R() * free.length)];
          let q = free[Math.floor(R() * free.length)];
          if (p === q) q = free[(free.indexOf(p) + 1) % free.length];
          alive[p] = 0; alive[q] = 0;
          let cnt = 0;
          if (left > 2) for (const i of idx) { if (alive[i] && mjFreeAt(L, alive, i)) { cnt++; if (cnt >= 2) break; } }
          if (left <= 2 || cnt >= 2) { a = p; b = q; break; }
          alive[p] = 1; alive[q] = 1;
        }
        if (a < 0) {
          a = free[0]; b = free[1]; alive[a] = 0; alive[b] = 0;
        }
        pairs.push([a, b]); left -= 2;
      }
      if (!ok) continue;
      const tp = types ? types.slice() : mjPairTypes(pairs.length, R);
      mjShuffle(tp, R);
      const kinds = new Int16Array(n).fill(-1);
      pairs.forEach(([a, b], k) => {
        const t = tp[k];
        if (R() < .5) { kinds[a] = t[0]; kinds[b] = t[1]; } else { kinds[a] = t[1]; kinds[b] = t[0]; }
      });
      return { kinds, solution: pairs };
    }
    return null;
  }
  function mjGame(L, seed, opt) {
    opt = opt || {};
    const R = mulberry(seed);
    const types = mjPairTypes(L.n / 2, R);
    let deal = null;
    for (let t = 0; t < 8 && !deal; t++) deal = mjDeal(L, R, types);
    const G = { L, seed, kinds: deal.kinds, solution: deal.solution, alive: new Uint8Array(L.n).fill(1), left: L.n, hist: [], R };
    G.free = i => mjFreeAt(L, G.alive, i);
    G.freeList = () => { const o = []; for (let i = 0; i < L.n; i++) if (G.alive[i] && mjFreeAt(L, G.alive, i)) o.push(i); return o; };
    G.can = (i, j) => i !== j && G.alive[i] && G.alive[j] && mjMatch(G.kinds[i], G.kinds[j]) && mjFreeAt(L, G.alive, i) && mjFreeAt(L, G.alive, j);
    G.pairs = () => {
      const f = G.freeList(), o = [];
      for (let a = 0; a < f.length; a++) for (let b = a + 1; b < f.length; b++) if (mjMatch(G.kinds[f[a]], G.kinds[f[b]])) o.push([f[a], f[b]]);
      return o;
    };
    G.remove = (i, j) => {
      if (!G.can(i, j)) return false;
      G.alive[i] = 0; G.alive[j] = 0; G.left -= 2; G.hist.push([i, j]);
      return true;
    };
    G.undo = () => {
      const p = G.hist.pop();
      if (!p) return null;
      G.alive[p[0]] = 1; G.alive[p[1]] = 1; G.left += 2;
      return p;
    };
    G.hint = () => {
      const ps = G.pairs();
      if (!ps.length) return null;
      let best = null, bs = -1;
      for (const [a, b] of ps) {
        G.alive[a] = 0; G.alive[b] = 0;
        let c = 0;
        for (let i = 0; i < L.n; i++) if (G.alive[i] && mjFreeAt(L, G.alive, i)) c++;
        G.alive[a] = 1; G.alive[b] = 1;
        const s = c + Math.random() * .9;
        if (s > bs) { bs = s; best = [a, b]; }
      }
      return best;
    };
    G.reshuffle = () => {
      const idx = [], ks = [];
      for (let i = 0; i < L.n; i++) if (G.alive[i]) { idx.push(i); ks.push(G.kinds[i]); }
      const byG = new Map();
      for (const k of ks) { const g = mjGroup(k); if (!byG.has(g)) byG.set(g, []); byG.get(g).push(k); }
      const types2 = [];
      for (const arr of byG.values()) { mjShuffle(arr, G.R); for (let i = 0; i + 1 < arr.length; i += 2) types2.push([arr[i], arr[i + 1]]); }
      let d = null;
      for (let t = 0; t < 12 && !d; t++) d = mjDeal(L, G.R, types2, G.alive);
      if (!d) return false;
      G.kinds = d.kinds;
      G.hist = [];
      return true;
    };
    return G;
  }

  const MS_RULES = `<h3>How to play</h3><div class="ms-rules">
<p><b>Goal:</b> clear the board by removing matching pairs of tiles.</p>
<p><b>Free tiles.</b> A tile can be picked when nothing lies on top of it <i>and</i> it can slide out to the left or to the right (at least one of its sides is open). Blocked tiles are shaded.</p>
<p><b>Matching.</b> Two free tiles match when they are identical. All four <b>Flowers</b> (plum, orchid, chrysanthemum, bamboo) match each other, and all four <b>Seasons</b> match each other, even though no two of them look the same.</p>
<p><b>Every deal can be solved.</b> Boards are built backwards from a finished game, so a winning order always exists from the start. If you get stuck, use <b>Undo</b> or <b>Shuffle</b>, which re-deals the remaining tiles and keeps the board solvable.</p>
<p><b>Time.</b> Your clock runs while you play. A Hint costs 15 s and a Shuffle costs 30 s. Undo is free.</p>
<p><b>Keys:</b> <kbd>H</kbd> hint, <kbd>U</kbd> undo, <kbd>S</kbd> shuffle, <kbd>N</kbd> new deal, <kbd>M</kbd> menu, arrow keys move the cursor, <kbd>Enter</kbd> picks a tile.</p></div>`;

  const MS_CSS = `
.gm-mahjong-solitaire{gap:0}
.gm-mahjong-solitaire [hidden]{display:none!important}
.gm-mahjong-solitaire .ms-wrap{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(8,40,25,.32);background:#0f5a37;display:flex;flex-direction:column;font-family:var(--sans);color:#fff}
.gm-mahjong-solitaire .ms-bar{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;padding:8px 10px;background:linear-gradient(#173d2b,#10301f);border-bottom:2px solid rgba(0,0,0,.35)}
.gm-mahjong-solitaire .ms-stat{display:flex;flex-direction:column;align-items:center;min-width:54px;line-height:1.1}
.gm-mahjong-solitaire .ms-stat span{font:900 9.5px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.55)}
.gm-mahjong-solitaire .ms-stat b{font:900 19px var(--sans);font-variant-numeric:tabular-nums}
.gm-mahjong-solitaire .ms-stat small{font:800 10px var(--sans);color:#ffd36b;min-height:11px}
.gm-mahjong-solitaire .ms-sp{flex:1}
.gm-mahjong-solitaire .ms-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 13px;border-radius:12px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.09);color:#fff;font:800 13px var(--sans);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;white-space:nowrap}
.gm-mahjong-solitaire .ms-b:hover{background:rgba(255,255,255,.18)}
.gm-mahjong-solitaire .ms-b:disabled{opacity:.4;cursor:default}
.gm-mahjong-solitaire .ms-b svg{width:17px;height:17px;flex:none}
.gm-mahjong-solitaire .ms-b.pri{background:#f1b92a;border-color:#fff3c9;color:#2b1d00}
.gm-mahjong-solitaire .ms-narrow .ms-b span{display:none}
.gm-mahjong-solitaire .ms-narrow .ms-b{padding:0 10px;min-width:40px}
.gm-mahjong-solitaire canvas{display:block;width:100%;height:auto;touch-action:none;cursor:pointer}
.gm-mahjong-solitaire .ms-pane{position:absolute;inset:0;z-index:5;display:flex;align-items:flex-start;justify-content:center;padding:12px;background:rgba(4,22,14,.72);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);overflow:auto}
.gm-mahjong-solitaire .ms-pane.clear{background:rgba(4,22,14,.28);-webkit-backdrop-filter:none;backdrop-filter:none}
.gm-mahjong-solitaire .ms-box{width:100%;max-width:640px;margin:auto;background:linear-gradient(#245a40,#143826);border:3px solid rgba(255,255,255,.16);border-radius:20px;padding:16px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.5);animation:ms-in .25s ease-out}
@keyframes ms-in{from{transform:scale(.94);opacity:0}to{transform:none;opacity:1}}
.gm-mahjong-solitaire .ms-box h2{margin:0 0 4px;font:900 28px var(--sans);letter-spacing:-.02em}
.gm-mahjong-solitaire .ms-box h3{margin:2px 0 8px;font:900 22px var(--sans)}
.gm-mahjong-solitaire .ms-box p{margin:6px 0;font:700 14px/1.45 var(--sans);color:rgba(255,255,255,.86)}
.gm-mahjong-solitaire .ms-kick{font:900 11px var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:#ffd36b!important;margin:0 0 2px!important}
.gm-mahjong-solitaire .ms-lays{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:8px;margin:12px 0}
.gm-mahjong-solitaire .ms-lay{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 6px 8px;border-radius:14px;border:2px solid rgba(255,255,255,.16);background:rgba(0,0,0,.2);color:#fff;font:800 13px var(--sans);cursor:pointer}
.gm-mahjong-solitaire .ms-lay canvas{width:100%;height:auto;border-radius:8px;background:#0f4a2d;cursor:pointer}
.gm-mahjong-solitaire .ms-lay small{font:700 10.5px var(--sans);color:rgba(255,255,255,.65)}
.gm-mahjong-solitaire .ms-lay.on{border-color:#ffd36b;background:rgba(255,211,107,.16)}
.gm-mahjong-solitaire .ms-lay:hover{border-color:rgba(255,255,255,.5)}
.gm-mahjong-solitaire .ms-row{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:8px 0}
.gm-mahjong-solitaire .ms-big{display:block;width:100%;min-height:50px;margin:8px 0;border:0;border-radius:15px;color:#fff;font:900 18px/1.05 var(--sans);cursor:pointer;box-shadow:inset 0 -5px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.3);touch-action:manipulation}
.gm-mahjong-solitaire .ms-big.gold{background:linear-gradient(#ffd84a,#e6a800);color:#2a1e00}
.gm-mahjong-solitaire .ms-big.green{background:linear-gradient(#45c463,#1f8a3a)}
.gm-mahjong-solitaire .ms-big.red{background:linear-gradient(#ff6a5a,#cf2a1c)}
.gm-mahjong-solitaire .ms-sm{min-height:42px;padding:0 16px;border-radius:13px;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font:800 14px var(--sans);cursor:pointer}
.gm-mahjong-solitaire .ms-opt{display:flex;align-items:center;justify-content:center;gap:10px;margin:8px 0;font:800 14px var(--sans)}
.gm-mahjong-solitaire .ms-tg{position:relative;width:46px;height:26px;border-radius:13px;border:0;background:rgba(255,255,255,.22);cursor:pointer;padding:0}
.gm-mahjong-solitaire .ms-tg::after{content:'';position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .18s}
.gm-mahjong-solitaire .ms-tg[aria-checked=true]{background:#2fb35a}
.gm-mahjong-solitaire .ms-tg[aria-checked=true]::after{transform:translateX(20px)}
.gm-mahjong-solitaire .ms-stats{display:flex;margin:10px 0;border-radius:14px;background:rgba(0,0,0,.25);overflow:hidden}
.gm-mahjong-solitaire .ms-stats div{flex:1;padding:9px 4px;border-right:1px solid rgba(255,255,255,.1)}
.gm-mahjong-solitaire .ms-stats div:last-child{border:0}
.gm-mahjong-solitaire .ms-stats span{display:block;font:900 10px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.55)}
.gm-mahjong-solitaire .ms-stats b{font:900 19px var(--sans);font-variant-numeric:tabular-nums}
.gm-mahjong-solitaire .ms-rules{text-align:left}
.gm-mahjong-solitaire .ms-rules p{font:700 13px/1.45 var(--sans)!important}
.gm-mahjong-solitaire .ms-rules kbd{background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)}
@media (pointer:coarse){.gm-mahjong-solitaire .ms-b{height:44px}}
`;

  function msIcon(n) {
    const p = {
      hint: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.2 1.1 2V16h5v-.2c0-.8.4-1.5 1.1-2A6 6 0 0 0 12 3z"/>',
      undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
      shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
      menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
      neu: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'
    }[n];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  }
  const msFmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function mountSolitaire(root, api) {
    const sv = Object.assign({ layout: 'turtle', hl: true, best: {}, played: 0 }, api.load() || {});
    if (!MJ_LAYOUTS.some(l => l.id === sv.layout)) sv.layout = 'turtle';
    const save = () => api.save(sv);
    const snd = mkAudio(api);

    const wrap = H('div', 'ms-wrap');
    const bar = H('div', 'ms-bar');
    bar.innerHTML = `<button class="ms-b" data-a="menu" aria-label="Menu and layouts">${msIcon('menu')}<span data-u="lay">Turtle</span></button>
<div class="ms-stat"><span>Tiles</span><b data-u="left">144</b><small>&nbsp;</small></div>
<div class="ms-stat"><span>Moves</span><b data-u="moves">0</b><small>&nbsp;</small></div>
<div class="ms-stat"><span>Time</span><b data-u="time">0:00</b><small data-u="pen">&nbsp;</small></div>
<i class="ms-sp"></i>
<button class="ms-b" data-a="hint" aria-label="Hint (H)">${msIcon('hint')}<span>Hint</span></button>
<button class="ms-b" data-a="undo" aria-label="Undo (U)">${msIcon('undo')}<span>Undo</span></button>
<button class="ms-b" data-a="shuffle" aria-label="Shuffle (S)">${msIcon('shuffle')}<span>Shuffle</span></button>
<button class="ms-b" data-a="new" aria-label="New deal (N)">${msIcon('neu')}<span>New</span></button>`;
    const cv = H('canvas');
    const pane = H('div', 'ms-pane'); pane.hidden = true;
    wrap.append(bar, cv, pane); root.append(wrap);
    const ctx = cv.getContext('2d');
    const $ = s => bar.querySelector(s);
    const uLay = $('[data-u=lay]'), uLeft = $('[data-u=left]'), uMoves = $('[data-u=moves]'), uTime = $('[data-u=time]'), uPen = $('[data-u=pen]');
    const bHint = $('[data-a=hint]'), bUndo = $('[data-a=undo]'), bShuf = $('[data-a=shuffle]');

    const S = { scene: 'title', G: null, L: null, sel: -1, hover: -1, cur: -1, hint: null, hintT: 0, time: 0, pen: 0, nmoves: 0, nhints: 0, nshuf: 0, nundo: 0, fade: [], parts: [], pop: new Map(), shake: null, dirty: true, paused: true, shown: '', winAt: 0, conf: [], stuckT: 0, best: false };
    let W = 960, Hh = 640, U = 50, OX = 0, OY = 0, bg = null, DPR = 1, PORT = null, freeC = [];

    function metrics() {
      const L = S.L, d = Math.max(2, Math.round(U * .13));
      return { w: Math.round(U), h: Math.round(U * 1.3), d, hx: U / 2, hy: U * .65, L };
    }
    function fit(force) {
      const L = S.L || MJ_LAYOUTS[0];
      const port = (root.clientWidth || 900) < 640;
      if (!force && port === PORT && S.L && cv.dataset.l === L.id) return;
      PORT = port; cv.dataset.l = L.id;
      W = port ? 420 : 960;
      const pad = port ? 8 : 22, tw = L.w / 2, th = L.h / 2, lift = L.zmax * .13;
      const uw = (W - pad * 2) / (tw + lift + .16);
      let hh = port ? Math.round((th * 1.3 + lift + .2) * uw + pad * 2 + 6) : 640;
      hh = clamp(hh, port ? 250 : 400, 700);
      const uh = (hh - pad * 2) / (th * 1.3 + lift + .2);
      U = Math.floor(Math.min(uw, uh));
      Hh = hh;
      DPR = dprNow();
      cv.width = Math.round(W * DPR); cv.height = Math.round(Hh * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const m = metrics();
      const bw = tw * U + lift * U, bh = th * U * 1.3 + lift * U;
      OX = Math.round((W - bw) / 2 + lift * U); OY = Math.round((Hh - bh) / 2 + lift * U + (port ? 0 : 2));
      wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px) - 56px) * ${(W / (Hh + 56)).toFixed(4)}))`;
      wrap.classList.toggle('ms-narrow', port);
      bg = null; S.dirty = true; void m;
    }
    function drawBg() {
      const c = H('canvas'); c.width = Math.round(W * DPR); c.height = Math.round(Hh * DPR);
      const x = c.getContext('2d'); x.scale(DPR, DPR);
      const g = x.createRadialGradient(W / 2, Hh * .45, 40, W / 2, Hh / 2, Math.max(W, Hh) * .75);
      g.addColorStop(0, '#2a9a63'); g.addColorStop(.6, '#157345'); g.addColorStop(1, '#0a3e26');
      x.fillStyle = g; x.fillRect(0, 0, W, Hh);
      x.globalAlpha = .06; x.strokeStyle = '#fff'; x.lineWidth = 1;
      for (let i = -Hh; i < W + Hh; i += 6) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + Hh, Hh); x.stroke(); }
      x.globalAlpha = .05; x.strokeStyle = '#000';
      for (let i = -Hh; i < W + Hh; i += 6) { x.beginPath(); x.moveTo(i + Hh, 0); x.lineTo(i, Hh); x.stroke(); }
      x.globalAlpha = 1;
      const v = x.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * .35, W / 2, Hh / 2, Math.max(W, Hh) * .78);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)');
      x.fillStyle = v; x.fillRect(0, 0, W, Hh);
      bg = c;
    }
    function pos(i, m) {
      const s = S.L.slots[i];
      return { x: OX + s.x * m.hx - s.z * m.d, y: OY + s.y * m.hy - s.z * m.d };
    }
    function drawTile(i, m, now) {
      const G = S.G, L = S.L, kind = G.kinds[i];
      let { x, y } = pos(i, m);
      const free = freeC[i], dim = sv.hl && !free;
      const sp = sprite(kind, m.w, { shade: dim ? .26 : 0 });
      let scale = 1, alpha = 1;
      if (S.shake && S.shake.i === i) { const t = (now - S.shake.t0) / 320; if (t < 1) x += Math.sin(t * 26) * (1 - t) * 4; else S.shake = null; S.dirty = true; }
      const pp = S.pop.get(i);
      if (pp != null) { const t = (now - pp) / 260; if (t < 1) { const tt = Math.max(0, t); scale = .7 + .3 * easeOut(tt); alpha = tt; S.dirty = true; } else S.pop.delete(i); }
      const sel = S.sel === i, hov = S.hover === i && free;
      if (sel) y -= m.d * .6;
      const r = Math.max(2, m.w * .13);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; rrp(ctx, x + m.d * 1.5, y + m.d * 1.7, m.w, m.h, r); ctx.fill();
      if (scale !== 1 || alpha !== 1) {
        ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x + m.w / 2, y + m.h / 2); ctx.scale(scale, scale); ctx.translate(-m.w / 2, -m.h / 2);
        ctx.drawImage(sp.cv, 0, 0, sp.cw, sp.ch); ctx.restore();
      } else ctx.drawImage(sp.cv, x, y, sp.cw, sp.ch);
      if (hov && !sel) { rrp(ctx, x, y, m.w, m.h, r); ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill(); }
      void L;
      return { x, y, r };
    }
    function outline(i, m, col, w, glow) {
      const { x, y } = pos(i, m), r = Math.max(2, m.w * .13), yy = y - (S.sel === i ? m.d * .6 : 0);
      ctx.save();
      if (glow) { ctx.shadowColor = col; ctx.shadowBlur = glow; }
      rrp(ctx, x - 1, yy - 1, m.w + 2, m.h + 2, r + 1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
      ctx.restore();
    }
    function recomputeFree() {
      const G = S.G;
      freeC = new Array(G.L.n);
      for (let i = 0; i < G.L.n; i++) freeC[i] = G.alive[i] ? mjFreeAt(G.L, G.alive, i) : false;
    }
    function render(now) {
      if (!bg) drawBg();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.drawImage(bg, 0, 0, W, Hh);
      if (!S.G) return;
      const m = metrics(), G = S.G, L = S.L;
      for (const i of L.order) if (G.alive[i]) drawTile(i, m, now);
      if (S.sel >= 0) {
        for (let i = 0; i < L.n; i++) if (freeC[i] && i !== S.sel && mjMatch(G.kinds[i], G.kinds[S.sel])) outline(i, m, 'rgba(255,225,120,.75)', 2, 0);
        outline(S.sel, m, '#ffd84a', 3, 14);
      }
      if (S.cur >= 0 && G.alive[S.cur]) { ctx.save(); ctx.setLineDash([5, 4]); outline(S.cur, m, '#fff', 2, 0); ctx.restore(); }
      if (S.hint) {
        const t = (now - S.hintT) / 1000;
        if (t < 3.2) { const k = .55 + .45 * Math.sin(t * 9); for (const i of S.hint) if (G.alive[i]) outline(i, m, `rgba(90,230,255,${k})`, 4, 18); S.dirty = true; } else S.hint = null;
      }
      for (let k = S.fade.length - 1; k >= 0; k--) {
        const f = S.fade[k], t = (now - f.t0) / 360;
        if (t >= 1) { S.fade.splice(k, 1); continue; }
        for (const i of [f.a, f.b]) {
          const s = L.slots[i], x = OX + s.x * m.hx - s.z * m.d, y = OY + s.y * m.hy - s.z * m.d;
          const sp = sprite(G.kinds[i], m.w, {}), sc = 1 + .22 * easeOut(t);
          ctx.save(); ctx.globalAlpha = 1 - t * t; ctx.translate(x + m.w / 2, y + m.h / 2 - t * 10); ctx.scale(sc, sc); ctx.translate(-m.w / 2, -m.h / 2);
          ctx.drawImage(sp.cv, 0, 0, sp.cw, sp.ch); ctx.restore();
        }
        S.dirty = true;
      }
      for (let k = S.parts.length - 1; k >= 0; k--) {
        const p = S.parts[k], dt = 1 / 60;
        p.life -= dt; if (p.life <= 0) { S.parts.splice(k, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.rot += p.vr * dt;
        ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 2.2); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col;
        const s = p.s; ctx.beginPath();
        for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, r = q % 2 ? s * .35 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill(); ctx.restore();
        S.dirty = true;
      }
      for (let k = S.conf.length - 1; k >= 0; k--) {
        const p = S.conf[k], dt = 1 / 60;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.rot += p.vr * dt;
        if (p.y > Hh + 80) { S.conf.splice(k, 1); continue; }
        const sp = sprite(p.k, p.w, {});
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(sp.cv, -sp.w / 2, -sp.h / 2, sp.cw, sp.ch); ctx.restore();
        S.dirty = true;
      }
    }

    function sparkle(i, m) {
      const { x, y } = pos(i, m), cols = ['#fff6c2', '#ffd84a', '#7cf0ff', '#ffb3d1'];
      for (let k = 0; k < 9; k++) {
        const a = Math.random() * TAU, v = 60 + Math.random() * 150;
        S.parts.push({ x: x + m.w / 2, y: y + m.h / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: .55 + Math.random() * .35, rot: Math.random() * 3, vr: (Math.random() - .5) * 8, s: 3 + Math.random() * 4, col: cols[k % 4] });
      }
    }

    function hud() {
      const G = S.G;
      uLay.textContent = S.L ? S.L.name : '';
      if (!G) return;
      const nm = G.pairs().length;
      uLeft.textContent = G.left; uMoves.textContent = nm;
      uMoves.style.color = nm === 0 && G.left > 0 ? '#ff8a7a' : '';
      const t = Math.floor(S.time + S.pen);
      const s = msFmt(t);
      if (uTime.textContent !== s) { uTime.textContent = s; api.score(s); }
      uPen.innerHTML = S.pen ? '+' + S.pen + 's' : '&nbsp;';
      bUndo.disabled = !G.hist.length || S.scene !== 'play';
      bHint.disabled = S.scene !== 'play' || !nm;
      bShuf.disabled = S.scene !== 'play';
    }

    function showPane(k, html, fn, cls) {
      pane.dataset.k = k; pane.className = 'ms-pane' + (cls ? ' ' + cls : '');
      pane.innerHTML = '<div class="ms-box">' + html + '</div>';
      pane.hidden = false; pane.scrollTop = 0; S.paused = true;
      pane.onclick = e => {
        const b = e.target.closest('[data-a]');
        if (b) { snd('soft'); fn(b.dataset.a, b); }
      };
    }
    function hidePane() { pane.hidden = true; pane.dataset.k = ''; S.paused = false; S.dirty = true; }

    function newGame(seedIn, layoutId) {
      const L = MJ_LAYOUTS.find(l => l.id === (layoutId || sv.layout)) || MJ_LAYOUTS[0];
      const seed = seedIn != null ? seedIn : Math.floor(Math.random() * 1e9) + 1;
      S.L = L; S.G = mjGame(L, seed);
      S.seed = seed;
      Object.assign(S, { scene: 'play', sel: -1, hover: -1, cur: -1, hint: null, time: 0, pen: 0, nmoves: 0, nhints: 0, nshuf: 0, nundo: 0, fade: [], parts: [], conf: [], shake: null, best: false, paused: false });
      S.pop = new Map();
      fit(true); recomputeFree(); hud(); hidePane();
      L.order.forEach((i, k) => S.pop.set(i, performance.now() + k * 4));
      snd('shuffle');
      S.dirty = true;
    }
    function removePair(a, b) {
      const G = S.G, m = metrics();
      if (!G.remove(a, b)) return;
      S.nmoves++;
      S.fade.push({ a, b, t0: performance.now() });
      sparkle(a, m); sparkle(b, m);
      snd('match');
      S.sel = -1; S.hint = null; S.cur = -1;
      recomputeFree(); hud(); S.dirty = true;
      if (G.left === 0) return win();
      if (!G.pairs().length) { S.stuckT = performance.now() + 700; }
    }
    function win() {
      S.scene = 'won'; S.winAt = performance.now();
      const m = metrics();
      for (let k = 0; k < 60; k++) S.conf.push({ x: Math.random() * W, y: -40 - Math.random() * 300, vx: (Math.random() - .5) * 120, vy: Math.random() * 80, rot: Math.random() * 6, vr: (Math.random() - .5) * 7, k: Math.floor(Math.random() * 42), w: Math.max(22, Math.round(m.w * .55)) });
      snd('win'); hud();
      const total = Math.max(1, Math.round(S.time + S.pen));
      const prev = sv.best[S.L.id];
      S.best = prev == null || total < prev;
      if (S.best) sv.best[S.L.id] = total;
      sv.played++; save();
      api.submit(total);
      setTimeout(() => { if (api.alive && S.scene === 'won') showWin(total, prev); }, 2200);
    }
    function showWin(total, prev) {
      showPane('win', `<p class="ms-kick">${S.best ? 'New best time' : 'Board cleared'}</p><h2>You cleared the ${S.L.name}!</h2>
<div class="ms-stats"><div><span>Time</span><b>${msFmt(S.time)}</b></div><div><span>Penalty</span><b>+${S.pen}s</b></div><div><span>Total</span><b>${msFmt(total)}</b></div></div>
<p>${S.nmoves} moves · ${S.nhints} hint${S.nhints === 1 ? '' : 's'} · ${S.nshuf} shuffle${S.nshuf === 1 ? '' : 's'} · ${S.nundo} undo${S.nundo === 1 ? '' : 's'}${prev != null && !S.best ? ' · best ' + msFmt(prev) : ''}</p>
<button class="ms-big gold" data-a="new">New deal</button>
<div class="ms-row"><button class="ms-sm" data-a="again">Replay this deal</button><button class="ms-sm" data-a="menu">Layouts</button></div>`, a => {
        if (a === 'new') newGame(); else if (a === 'again') newGame(S.seed); else if (a === 'menu') menu();
      }, 'clear');
    }
    function showStuck() {
      S.scene = 'stuck';
      showPane('stuck', `<p class="ms-kick">No matches left</p><h3>You are out of moves</h3><p>${S.G.left} tiles remain. Undo your last moves, or shuffle the remaining tiles into a new solvable arrangement (+30 s).</p>
<button class="ms-big gold" data-a="shuffle">Shuffle tiles</button>
<div class="ms-row"><button class="ms-sm" data-a="undo">Undo</button><button class="ms-sm" data-a="again">Restart deal</button><button class="ms-sm" data-a="new">New deal</button></div>`, a => {
        S.scene = 'play';
        if (a === 'shuffle') { hidePane(); doShuffle(); }
        else if (a === 'undo') { hidePane(); doUndo(); }
        else if (a === 'again') newGame(S.seed);
        else if (a === 'new') newGame();
      }, 'clear');
    }
    function doHint() {
      if (S.scene !== 'play' || S.paused) return;
      const h = S.G.hint();
      if (!h) { api.toast('No moves available'); return; }
      S.hint = h; S.hintT = performance.now(); S.sel = -1; S.nhints++; S.pen += 15; snd('hint'); hud(); S.dirty = true;
    }
    function doUndo() {
      if (S.scene !== 'play' || S.paused) return;
      const p = S.G.undo();
      if (!p) return;
      S.nundo++; S.sel = -1; S.hint = null; S.nmoves = Math.max(0, S.nmoves - 1);
      const now = performance.now(); S.pop.set(p[0], now); S.pop.set(p[1], now);
      snd('soft'); recomputeFree(); hud(); S.dirty = true;
    }
    function doShuffle() {
      if (S.scene !== 'play' || S.paused) return;
      if (!S.G.reshuffle()) { api.toast('Could not shuffle'); return; }
      S.nshuf++; S.pen += 30; S.sel = -1; S.hint = null; S.cur = -1;
      const now = performance.now();
      S.L.order.forEach((i, k) => { if (S.G.alive[i]) S.pop.set(i, now + k * 3); });
      snd('shuffle'); recomputeFree(); hud(); S.dirty = true;
      if (!S.G.pairs().length) S.stuckT = performance.now() + 900;
    }
    function menu() {
      S.paused = true;
      const cells = MJ_LAYOUTS.map(l => `<button class="ms-lay${l.id === sv.layout ? ' on' : ''}" data-a="L:${l.id}"><canvas width="150" height="100" data-p="${l.id}"></canvas><span>${l.name}</span><small>${l.n} tiles${sv.best[l.id] ? ' · best ' + msFmt(sv.best[l.id]) : ''}</small></button>`).join('');
      showPane('menu', `<p class="ms-kick">Mahjong Solitaire</p><h2>Choose a layout</h2><p>Match free pairs to clear the board. Every deal is solvable.</p>
<div class="ms-lays">${cells}</div>
<div class="ms-opt"><span>Shade blocked tiles</span><button class="ms-tg" data-a="hl" role="switch" aria-checked="${sv.hl}" aria-label="Shade blocked tiles"></button></div>
<button class="ms-big gold" data-a="play">${S.G && S.scene === 'play' ? 'New deal on ' + MJ_LAYOUTS.find(l => l.id === sv.layout).name : 'Play'}</button>
<div class="ms-row">${S.G && (S.scene === 'play' || S.scene === 'stuck') ? '<button class="ms-sm" data-a="resume">Resume game</button>' : ''}<button class="ms-sm" data-a="rules">How to play</button></div>`, (a, b) => {
        if (a.startsWith('L:')) {
          sv.layout = a.slice(2); save();
          pane.querySelectorAll('.ms-lay').forEach(e => e.classList.toggle('on', e.dataset.a === a));
          const pb = pane.querySelector('[data-a=play]'); pb.textContent = 'New deal on ' + MJ_LAYOUTS.find(l => l.id === sv.layout).name;
        } else if (a === 'hl') { sv.hl = !sv.hl; b.setAttribute('aria-checked', String(sv.hl)); save(); S.dirty = true; }
        else if (a === 'play') newGame();
        else if (a === 'resume') { hidePane(); if (S.scene === 'stuck') S.scene = 'play'; }
        else if (a === 'rules') showPane('rules', MS_RULES + '<button class="ms-big gold" data-a="back">Got it</button>', () => menu());
      });
      pane.querySelectorAll('canvas[data-p]').forEach(c => {
        const l = MJ_LAYOUTS.find(q => q.id === c.dataset.p), x = c.getContext('2d');
        const k = Math.min(140 / (l.w + l.zmax), 92 / (l.h * 1.25 + l.zmax)) ;
        const ox = (150 - l.w * k) / 2, oy = (100 - l.h * k * 1.25) / 2;
        x.fillStyle = '#0f4a2d'; x.fillRect(0, 0, 150, 100);
        for (const i of l.order) {
          const s = l.slots[i], px = ox + s.x * k - s.z * k * .22, py = oy + s.y * k * 1.25 - s.z * k * .22;
          x.fillStyle = '#0a4f31'; x.fillRect(px + k * .25, py + k * .25, k * 2 - .5, k * 2.5 - .5);
          x.fillStyle = ['#fbf6e0', '#f4ecc6', '#ecdfa8', '#e2d089', '#d8c16c', '#cdb255'][s.z]; x.fillRect(px, py, k * 2 - .5, k * 2.5 - .5);
        }
      });
    }

    function hit(mx, my) {
      const m = metrics(), G = S.G, L = S.L;
      for (let k = L.order.length - 1; k >= 0; k--) {
        const i = L.order[k];
        if (!G.alive[i]) continue;
        const { x, y } = pos(i, m);
        if (mx >= x && mx <= x + m.w + m.d * .6 && my >= y && my <= y + m.h + m.d * .6) return i;
      }
      return -1;
    }
    function click(i) {
      const G = S.G;
      if (S.scene !== 'play' || S.paused) return;
      S.hint = null;
      if (i < 0) { S.sel = -1; S.dirty = true; return; }
      if (S.sel === i) { S.sel = -1; snd('soft'); S.dirty = true; return; }
      if (!freeC[i]) { S.shake = { i, t0: performance.now() }; snd('bad'); S.dirty = true; return; }
      if (S.sel < 0) { S.sel = i; snd('select'); S.dirty = true; return; }
      if (G.can(S.sel, i)) removePair(S.sel, i);
      else { S.sel = i; snd('select'); S.dirty = true; }
    }
    const loc = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * Hh / r.height }; };
    api.on(cv, 'pointerdown', e => {
      if (S.scene !== 'play' || !S.G) return;
      const p = loc(e);
      S.cur = -1;
      click(hit(p.x, p.y));
    });
    api.on(cv, 'pointermove', e => {
      if (S.scene !== 'play' || !S.G || e.pointerType === 'touch') return;
      const p = loc(e), i = hit(p.x, p.y);
      if (i !== S.hover) { S.hover = i; S.dirty = true; cv.style.cursor = i >= 0 && freeC[i] ? 'pointer' : 'default'; }
    });
    api.on(cv, 'pointerleave', () => { if (S.hover >= 0) { S.hover = -1; S.dirty = true; } });
    bar.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      snd('soft');
      const a = b.dataset.a;
      if (a === 'menu') menu();
      else if (a === 'hint') doHint();
      else if (a === 'undo') doUndo();
      else if (a === 'shuffle') doShuffle();
      else if (a === 'new') { if (S.scene === 'play' && S.G.left < S.L.n - 2) showPane('conf', `<h3>Start a new deal?</h3><p>Your current game will be lost.</p><button class="ms-big gold" data-a="yes">New deal</button><div class="ms-row"><button class="ms-sm" data-a="again">Restart this deal</button><button class="ms-sm" data-a="no">Keep playing</button></div>`, a2 => { if (a2 === 'yes') newGame(); else if (a2 === 'again') newGame(S.seed); else hidePane(); }); else newGame(); }
    });
    function moveCursor(dx, dy) {
      const free = S.G.freeList();
      if (!free.length) return;
      const m = metrics();
      if (S.cur < 0 || !S.G.alive[S.cur]) { S.cur = free.sort((a, b) => S.L.slots[a].y - S.L.slots[b].y || S.L.slots[b].z - S.L.slots[a].z || S.L.slots[a].x - S.L.slots[b].x)[0]; S.dirty = true; return; }
      const c = pos(S.cur, m);
      let best = -1, bv = 1e9;
      for (const i of free) {
        if (i === S.cur) continue;
        const p = pos(i, m), ddx = p.x - c.x, ddy = p.y - c.y;
        const along = dx ? ddx * dx : ddy * dy, across = dx ? Math.abs(ddy) : Math.abs(ddx);
        if (along <= 1) continue;
        const v = along + across * 2.2;
        if (v < bv) { bv = v; best = i; }
      }
      if (best >= 0) { S.cur = best; snd('tick'); S.dirty = true; }
    }
    api.on(window, 'keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if (!pane.hidden) {
        if ((k === 'enter' || k === ' ') && pane.dataset.k === 'menu') { e.preventDefault(); newGame(); }
        return;
      }
      if (!S.G || S.scene !== 'play') return;
      if (k === 'h') doHint();
      else if (k === 'u') doUndo();
      else if (k === 's') doShuffle();
      else if (k === 'n') newGame();
      else if (k === 'm') menu();
      else if (k === 'arrowleft') { e.preventDefault(); moveCursor(-1, 0); }
      else if (k === 'arrowright') { e.preventDefault(); moveCursor(1, 0); }
      else if (k === 'arrowup') { e.preventDefault(); moveCursor(0, -1); }
      else if (k === 'arrowdown') { e.preventDefault(); moveCursor(0, 1); }
      else if (k === 'enter' || k === ' ') { e.preventDefault(); if (S.cur < 0) moveCursor(1, 0); else click(S.cur); }
    });
    api.on(window, 'resize', () => fit(false));
    api.on(document, 'visibilitychange', () => { S.dirty = true; });

    let last = performance.now(), lastSec = -1;
    api.loop((dt, now) => {
      if (S.scene === 'play' && !S.paused && !document.hidden) { S.time += dt; const s = Math.floor(S.time + S.pen); if (s !== lastSec) { lastSec = s; hud(); } }
      if (S.stuckT && now > S.stuckT) { S.stuckT = 0; if (S.scene === 'play' && !S.paused && S.G && S.G.left > 0 && !S.G.pairs().length) showStuck(); }
      if (S.dirty || S.fade.length || S.parts.length || S.conf.length || S.hint || S.shake) { S.dirty = false; render(now); }
      last = now;
    });
    void last;

    fit(true);
    S.L = MJ_LAYOUTS.find(l => l.id === sv.layout);
    S.G = mjGame(S.L, 20260101 + sv.played);
    S.seed = 20260101 + sv.played;
    S.scene = 'title';
    fit(true); recomputeFree(); hud();
    S.L.order.forEach(i => S.pop.set(i, performance.now()));
    menu();
    root._ms = { S, get G() { return S.G; }, newGame, hit, pos: i => pos(i, metrics()), click, doHint, doShuffle, doUndo, free: () => freeC, scene: () => S.scene, pane: () => pane.hidden ? '' : pane.dataset.k, fit, size: () => [W, Hh, U], menu };
  }

  Ameplay.register({
    id: 'mahjong-solitaire',
    title: 'Mahjong Solitaire',
    category: 'Board',
    tint: '#1f8a57',
    blurb: 'Clear the board of ivory tiles by matching free pairs. Seven stacked layouts, hints, undo and always-solvable deals.',
    help: 'Click or tap two matching free tiles · <kbd>H</kbd> hint · <kbd>U</kbd> undo · <kbd>S</kbd> shuffle · <kbd>N</kbd> new deal · arrows + <kbd>Enter</kbd> to play by keyboard',
    width: 960,
    better: 'low',
    format: v => msFmt(v),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="26" height="36" rx="5"/><rect x="14" y="8" width="26" height="36" rx="5" fill="currentColor" fill-opacity=".14"/><path d="M27 18v18M20 27h14"/><rect x="30" y="20" width="26" height="36" rx="5" fill="currentColor" fill-opacity=".1"/><circle cx="43" cy="38" r="7"/><circle cx="43" cy="38" r="2.5"/></svg>',
    _t: { MJ_LAYOUTS, mjGame, mjDeal, mjFreeAt, mjMatch },
    css: MS_CSS,
    mount: mountSolitaire
  });
})();
