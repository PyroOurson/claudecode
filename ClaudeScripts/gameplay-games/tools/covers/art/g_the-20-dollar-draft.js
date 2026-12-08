(function () {
  function GL() {
    var id = uid('gl');
    _defs += '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".4" stop-color="#fff" stop-opacity=".04"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>';
    return r(0, 0, 400, 400, 'url(#' + id + ')');
  }
  var OL = '#1d1240';
  function back(w, h) {
    var o = r(-w / 2, -h / 2, w, h, lg(['#8a62f0', '#4527a8']), 16, 'stroke="#ffc83d" stroke-width="7"');
    o += rep(7, function (i) { return sk('M' + (-w / 2 + 8 + i * w / 7) + ' ' + (-h / 2 + 8) + ' l' + (w / 4) + ' ' + (h - 16), '#fff', 5, 'opacity=".1"'); });
    o += r(-w * 0.3, -h * 0.13, w * 0.6, h * 0.26, '#2ec27e', 6, 'stroke="#0f5c37" stroke-width="4"');
    o += c(0, 0, h * 0.09, '#bff5d8', 'stroke="#0f5c37" stroke-width="3"');
    o += t(0, h * 0.045, '$', h * 0.12, '#0f5c37');
    return o;
  }
  function front(w, h) {
    var o = r(-w / 2, -h / 2, w, h, lg(['#fffaf0', '#f3dfb4']), 16, 'stroke="#ffc83d" stroke-width="7"');
    o += c(0, -h * 0.14, h * 0.2, '#2ec27e', 'stroke="' + OL + '" stroke-width="5"');
    o += star(0, -h * 0.14, h * 0.13, h * 0.055, 5, '#fff7d6');
    o += r(-w * 0.34, h * 0.13, w * 0.68, h * 0.07, '#2a1d0e', 6, 'opacity=".85"');
    o += r(-w * 0.24, h * 0.25, w * 0.48, h * 0.05, '#2a1d0e', 5, 'opacity=".35"');
    return o;
  }
  function card(x, y, w, h, rot, f) { return g('translate(' + x + ',' + y + ') rotate(' + rot + ')', shade(w * 0.5, h * 0.06, 6, h * 0.52, 0.25) + (f ? front(w, h) : back(w, h))); }
  function bill(x, y, s, rot) {
    var o = r(-90, -46, 180, 92, '#2ec27e', 10, 'stroke="#0f5c37" stroke-width="5"');
    o += r(-80, -36, 160, 72, 'none', 6, 'stroke="#bff5d8" stroke-width="3" stroke-dasharray="7 5"');
    o += c(0, 0, 27, '#bff5d8', 'stroke="#0f5c37" stroke-width="4"');
    o += t(0, 11, '$20', 26, '#0f5c37');
    o += t(-60, -12, '20', 15, '#0f5c37') + t(60, 32, '20', 15, '#0f5c37');
    return g('translate(' + x + ',' + y + ') rotate(' + rot + ') scale(' + s + ')', o);
  }
  function gavel(x, y, s, rot) {
    var o = r(-8, -10, 150, 20, lg(['#c88a4a', '#8a5426']), 9, 'stroke="' + OL + '" stroke-width="5"');
    o += r(-62, -48, 66, 96, lg(['#e3a65c', '#a8662e']), 14, 'stroke="' + OL + '" stroke-width="6"');
    o += r(-62, -30, 66, 12, '#f3c27e', 3) + r(-62, 18, 66, 12, '#7a4520', 3);
    return g('translate(' + x + ',' + y + ') rotate(' + rot + ') scale(' + s + ')', o);
  }
  function coin(x, y, R) { return c(x, y, R, '#ffc83d', 'stroke="#8a5a00" stroke-width="' + R * 0.16 + '"') + t(x, y + R * 0.36, '$', R * 1.05, '#8a5a00'); }
  function rays(cx, cy, n, len, op) { return rep(n, function (i) { var a = (i * 360 / n) * Math.PI / 180, b = 4.5 * Math.PI / 180; return p([[cx, cy], [cx + Math.cos(a - b) * len, cy + Math.sin(a - b) * len], [cx + Math.cos(a + b) * len, cy + Math.sin(a + b) * len]], '#ffe7a8', 'opacity="' + op + '"'); }); }
  G['the-20-dollar-draft'] = {
    icon: function () {
      var o = r(0, 0, 400, 400, rg([['#6a48e0', 0], ['#33208a', 0.55], ['#150c3a', 1]], 0.5, 0.25, 0.95));
      o += rays(200, 60, 16, 460, '.07');
      o += e(200, 352, 150, 22, '#000', 'opacity=".25"');
      o += card(128, 210, 136, 186, -17, 0) + card(272, 210, 136, 186, 15, 0);
      o += card(200, 196, 150, 204, -2, 1);
      o += bill(112, 322, 0.8, -12);
      o += coin(300, 330, 26) + coin(334, 304, 20);
      o += gavel(296, 104, 0.82, 40);
      o += star(68, 70, 16, 6, 4, '#fff7d6', 0, 'opacity=".85"') + star(344, 226, 10, 4, 4, '#fff7d6', 0, 'opacity=".7"');
      return o + GL();
    },
    bg: function () {
      var o = r(0, 0, 960, 600, rg(['#5a3cc8', '#1a0f45'], 0.5, 0.35, 0.85));
      o += rays(480, 80, 22, 900, '.06');
      o += card(160, 170, 160, 220, -20, 0) + card(810, 180, 160, 220, 18, 1) + card(150, 460, 150, 206, 12, 1) + card(820, 470, 150, 206, -14, 0);
      o += card(480, 300, 190, 260, -3, 1);
      o += bill(330, 470, 1.1, -10) + bill(640, 120, 1, 14);
      o += coin(620, 470, 34) + coin(680, 520, 26) + coin(300, 140, 28);
      o += gavel(700, 260, 1.2, 35);
      return o;
    }
  };
})();
