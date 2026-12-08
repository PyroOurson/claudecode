(function () {
  function GL() {
    var id = uid('gl');
    _defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity=".03"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>';
    return r(0, 0, 400, 400, 'url(#' + id + ')');
  }
  function isle(x, y, w, h, a, b) {
    return e(x, y, w * 1.25, h * 0.16, '#ecd9a6') + p([[x - w, y], [x - w * 0.15, y - h], [x, y]], a) + p([[x - w * 0.15, y - h], [x + w * 0.9, y], [x, y]], b);
  }
  function palm(x, y, s) {
    var o = e(x, y + 2 * s, 14 * s, 3.2 * s, '#ecd9a6');
    o += p([[x - 1.6 * s, y], [x + 1.6 * s, y], [x + 4 * s, y - 24 * s], [x + 1.4 * s, y - 24 * s]], '#8a6a46');
    o += p([[x + 2.7 * s, y - 24 * s], [x - 10 * s, y - 20 * s], [x - 13 * s, y - 15 * s]], '#3f9f58') + p([[x + 2.7 * s, y - 24 * s], [x + 16 * s, y - 21 * s], [x + 18 * s, y - 15 * s]], '#3f9f58');
    o += p([[x + 2.7 * s, y - 24 * s], [x - 7 * s, y - 29 * s], [x - 12 * s, y - 26 * s]], '#5cbc63') + p([[x + 2.7 * s, y - 24 * s], [x + 12 * s, y - 30 * s], [x + 16 * s, y - 27 * s]], '#5cbc63');
    return o;
  }
  function road(cx, top, bot, wt, wb, n) {
    var o = '', i;
    for (i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n, k0 = t0 * t0, k1 = t1 * t1;
      var y0 = top + (bot - top) * k0, y1 = top + (bot - top) * k1, w0 = wt + (wb - wt) * k0, w1 = wt + (wb - wt) * k1;
      var c0 = cx - (1 - t0) * (1 - t0) * 70, c1 = cx - (1 - t1) * (1 - t1) * 70;
      var e0 = w0 * 0.12, e1 = w1 * 0.12, col = i % 2 ? '#ff6b57' : '#f6f3ea';
      o += p([[c0 - w0, y0], [c0 + w0, y0], [c1 + w1, y1], [c1 - w1, y1]], i % 2 ? '#5f6676' : '#646b7c');
      o += p([[c0 - w0 - e0, y0], [c0 - w0, y0], [c1 - w1, y1], [c1 - w1 - e1, y1]], col);
      o += p([[c0 + w0, y0], [c0 + w0 + e0, y0], [c1 + w1 + e1, y1], [c1 + w1, y1]], col);
    }
    return o;
  }
  function loop(x, y, rr, s) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="none" stroke="#3a3f50" stroke-width="' + 15 * s + '"/><circle cx="' + x + '" cy="' + y + '" r="' + rr + '" fill="none" stroke="#5f6676" stroke-width="' + 9 * s + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (rr + 7 * s) + '" fill="none" stroke="#ff6b57" stroke-width="' + 2.4 * s + '" stroke-dasharray="' + 7 * s + ' ' + 7 * s + '"/>';
  }
  function gate(x, y, w, h, s) {
    var o = '';
    [-1, 1].forEach(function (k) {
      o += r(x + k * w - 4 * s, y - 6 * s, 8 * s, 6 * s, '#1a1c24', 1.5 * s) + r(x + k * w - 2 * s, y - h, 4 * s, h - 6 * s, '#f4f1ea') + r(x + k * w - 3 * s, y - h - 3 * s, 6 * s, 4 * s, '#ff5a4f', 1 * s);
    });
    o += r(x - w - 6 * s, y - h - 14 * s, 2 * w + 12 * s, 12 * s, '#1a1c24', 3 * s) + r(x - w - 4 * s, y - h - 11 * s, 2 * w + 8 * s, 5 * s, '#ff5a4f', 1.5 * s) + r(x - w - 4 * s, y - h - 5 * s, 2 * w + 8 * s, 1.6 * s, '#f4f1ea');
    return o;
  }
  function car(x, y, s) {
    var o = e(x, y + 34 * s, 70 * s, 9 * s, '#000', 'opacity=".26"');
    o += r(x - 60 * s, y + 6 * s, 22 * s, 30 * s, '#16161d', 5 * s) + r(x + 38 * s, y + 6 * s, 22 * s, 30 * s, '#16161d', 5 * s);
    o += p([[x - 64 * s, y + 24 * s], [x - 66 * s, y], [x - 54 * s, y - 14 * s], [x - 34 * s, y - 16 * s], [x + 34 * s, y - 16 * s], [x + 54 * s, y - 14 * s], [x + 66 * s, y], [x + 64 * s, y + 24 * s]], '#ff5a4f');
    o += p([[x - 64 * s, y + 24 * s], [x - 66 * s, y], [x - 54 * s, y - 14 * s], [x - 50 * s, y + 24 * s]], '#e0463d') + p([[x + 64 * s, y + 24 * s], [x + 66 * s, y], [x + 54 * s, y - 14 * s], [x + 50 * s, y + 24 * s]], '#e0463d');
    o += p([[x - 36 * s, y - 16 * s], [x - 26 * s, y - 44 * s], [x + 26 * s, y - 44 * s], [x + 36 * s, y - 16 * s]], '#1d2433');
    o += p([[x - 26 * s, y - 44 * s], [x - 23 * s, y - 50 * s], [x + 23 * s, y - 50 * s], [x + 26 * s, y - 44 * s]], '#f4f1ea');
    o += r(x - 44 * s, y - 20 * s, 88 * s, 6 * s, '#ff7b66', 2 * s);
    o += r(x - 13 * s, y - 15 * s, 8 * s, 15 * s, '#f4f1ea') + r(x + 5 * s, y - 15 * s, 8 * s, 15 * s, '#f4f1ea');
    o += r(x - 50 * s, y + 3 * s, 100 * s, 5 * s, '#ff2f3c', 2 * s);
    o += r(x - 40 * s, y + 18 * s, 80 * s, 8 * s, '#1b1c26', 2 * s);
    o += r(x - 66 * s, y + 6 * s, 3 * s, 3 * s, '#f4f1ea') + r(x + 63 * s, y + 6 * s, 3 * s, 3 * s, '#f4f1ea');
    return o;
  }
  function scene(W, H, hz) {
    var o = r(0, 0, W, H, lg(['#2b8ef0', ['#86cdfa', 0.6], ['#fff0d6', 1]]));
    o += e(W * 0.2, hz * 0.32, 44, 13, '#fff', 'opacity=".95"') + e(W * 0.26, hz * 0.28, 28, 11, '#fff', 'opacity=".95"') + e(W * 0.8, hz * 0.2, 36, 10, '#fff', 'opacity=".9"');
    o += r(0, hz, W, H - hz, lg(['#5fcdd4', '#2fa6b4']));
    o += isle(W * 0.12, hz + 2, W * 0.16, hz * 0.36, '#78c06e', '#5aa65c') + isle(W * 0.56, hz + 2, W * 0.2, hz * 0.44, '#8fcb80', '#6db06a') + isle(W * 0.9, hz + 2, W * 0.14, hz * 0.3, '#e3cf98', '#cdb67e');
    return o;
  }
  G['low-lap'] = {
    icon: function () {
      var o = scene(400, 400, 210);
      o += loop(320, 166, 40, 1);
      o += palm(40, 250, 1.3) + palm(372, 248, 1.2) + palm(86, 226, 0.8);
      o += road(208, 212, 410, 10, 196, 14);
      o += gate(186, 250, 46, 36, 1);
      o += car(200, 322, 1.12);
      return o + GL();
    },
    bg: function () {
      var o = scene(960, 600, 300);
      o += loop(770, 214, 76, 1.6) + loop(160, 246, 50, 1.2);
      o += palm(90, 360, 2.2) + palm(880, 350, 2) + palm(300, 320, 1.3) + palm(650, 318, 1.2);
      o += road(480, 300, 620, 18, 420, 16);
      o += car(480, 470, 2);
      return o;
    }
  };
})();
