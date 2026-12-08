(function () {
  function GL() {
    var id = uid('gl');
    _defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".4" stop-color="#fff" stop-opacity=".05"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>';
    return r(0, 0, 400, 400, 'url(#' + id + ')');
  }
  function page(x, y, w, h, rot, title, links, seed) {
    var R = rnd(seed), o = r(6, 12, w, h, '#000', 18, 'opacity=".3"') + r(0, 0, w, h, '#fff', 18) + r(0, 0, w, 6, '#e9e4ff', 3);
    o += r(18, 22, w * 0.55, 16, '#1e1a3a', 6) + r(18, 46, w - 36, 2, '#d9d4f0');
    var yy = 62, k = 0;
    while (yy < h - 18) {
      var xx = 18, end = w - 18 - (R() < 0.3 ? R() * 40 : 0);
      while (xx < end - 12) {
        var ww = Math.min(end - xx, 14 + R() * 44), lk = links && R() < 0.22 && k < links;
        if (lk) { o += r(xx, yy, ww, 9, '#6d4cf5', 4) + r(xx, yy + 11, ww, 2.5, '#6d4cf5', 1, 'opacity=".55"'); k++; }
        else o += r(xx, yy, ww, 9, '#c9c4df', 4);
        xx += ww + 6;
      }
      yy += 20;
    }
    if (title) o += t(18 + w * 0.275, 35, title, 13, '#fff');
    return g('translate(' + x + ',' + y + ') rotate(' + rot + ')', o);
  }
  function flag(x, y, s, rot) {
    var o = r(-4, -8, 8, 130, '#e8e6f2', 3) + r(-4, -8, 8, 130, '#000', 3, 'opacity=".08"');
    for (var j = 0; j < 4; j++) for (var i = 0; i < 5; i++) o += r(4 + i * 15, -8 + j * 15, 15, 15, (i + j) % 2 ? '#1b1a2c' : '#fff');
    return g('translate(' + x + ',' + y + ') scale(' + s + ') rotate(' + (rot || -8) + ')', o);
  }
  function watch(x, y, s) {
    var o = e(4, 8, 54, 54, '#000', 'opacity=".3"') + r(-10, -64, 20, 14, '#ffc93a', 5) + c(0, 0, 54, '#ffc93a') + c(0, 0, 44, '#fff') + c(0, 0, 44, '#000', 'opacity=".04"');
    o += rep(12, function (i) { var a = i / 12 * Math.PI * 2; return ln(Math.cos(a) * 34, Math.sin(a) * 34, Math.cos(a) * 40, Math.sin(a) * 40, '#2a2650', i % 3 ? 2 : 4); });
    o += ln(0, 0, 0, -30, '#2a2650', 5) + ln(0, 0, 20, 10, '#ff4b5e', 4) + c(0, 0, 5, '#2a2650');
    return g('translate(' + x + ',' + y + ') scale(' + s + ')', o);
  }
  function hop(x1, y1, x2, y2, bend, col, w) {
    var mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - bend;
    var a = Math.atan2(y2 - my, x2 - mx), hx = x2 - Math.cos(a) * 2, hy = y2 - Math.sin(a) * 2;
    var o = sk('M' + x1 + ' ' + (y1 + 5) + ' Q' + mx + ' ' + (my + 5) + ' ' + x2 + ' ' + (y2 + 5), '#000', w + 2, 'opacity=".25" stroke-dasharray="' + (w * 1.6) + ' ' + (w * 1.3) + '"');
    o += sk('M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2, col, w, 'stroke-dasharray="' + (w * 1.6) + ' ' + (w * 1.3) + '"');
    o += p([[hx, hy], [hx - Math.cos(a - 0.5) * 34, hy - Math.sin(a - 0.5) * 34], [hx - Math.cos(a + 0.5) * 34, hy - Math.sin(a + 0.5) * 34]], col);
    return o;
  }
  G['wiki-race'] = {
    icon: function () {
      var o = r(0, 0, 400, 400, rg([['#8a6cff', 0], ['#5b3fd6', 0.55], ['#2b1a7a', 1]], 0.35, 0.25, 0.95));
      o += rep(7, function (i) { return c(40 + i * 60, 360 - (i % 2) * 18, 26, '#fff', 'opacity=".05"'); });
      o += page(34, 92, 168, 214, -8, '', 4, 3);
      o += page(204, 118, 162, 206, 6, '', 3, 11);
      o += hop(118, 168, 258, 152, 96, '#ffd23a', 10);
      o += c(118, 168, 11, '#ffd23a') + c(118, 168, 5, '#fff');
      o += flag(300, 46, 0.78, 10);
      o += watch(78, 318, 0.78);
      return o + GL();
    },
    bg: function () {
      var o = r(0, 0, 960, 600, rg([['#5b3fd6', 0], ['#2b1a7a', 0.6], ['#120a3a', 1]], 0.5, 0.4, 0.9));
      var P = [[40, 60, -10, 1], [250, 330, 7, 2], [470, 40, -4, 3], [700, 300, 9, 4], [780, 30, -7, 5], [60, 360, 5, 6]];
      P.forEach(function (q) { o += page(q[0], q[1], 190, 240, q[2], '', 4, q[3]); });
      o += hop(150, 160, 330, 380, 120, '#ffd23a', 10) + hop(380, 420, 560, 140, 160, '#ffd23a', 10) + hop(600, 120, 790, 390, 90, '#ffd23a', 10);
      o += flag(860, 300, 1.3, 8);
      return o;
    }
  };
})();
