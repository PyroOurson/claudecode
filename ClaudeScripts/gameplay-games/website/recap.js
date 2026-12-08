const RC = { i: 0, n: 5, el: null, from: null, un: true, x0: null, ban: false };
const RC_ICO = {
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>'
};
function rcYear(d) {
  d = d || new Date();
  const m = d.getMonth(), day = d.getDate();
  if (m === 11) return { y: d.getFullYear(), menu: true, ban: day >= 15 };
  if (m === 0 && day <= 15) return { y: d.getFullYear() - 1, menu: true, ban: true };
  return null;
}
function rcData() {
  const ids = Object.keys(S.plays).filter(id => byId.has(id));
  const plays = ids.reduce((n, id) => n + S.plays[id], 0), time = Object.keys(S.time).filter(id => byId.has(id)).reduce((n, id) => n + S.time[id], 0);
  const top = Object.keys(S.time).filter(id => byId.has(id) && S.time[id] >= 1).sort((a, b) => S.time[b] - S.time[a]).slice(0, 3);
  const recs = Object.keys(S.best).filter(id => byId.has(id)).length;
  const days = Object.keys(S.daily).filter(k => S.daily[k].s > 0 || S.daily[k].p > 0).sort();
  let best = 0, run = 0, prev = null;
  days.forEach(k => { const t = new Date(k + 'T12:00:00').getTime(); run = prev != null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1; prev = t; if (run > best) best = run; });
  const friends = SB.user && FR.list ? FR.list.length : null, un = SB.user && SB.prof && SB.prof.username || '';
  return { plays, time, tried: ids.length, top, recs, days: days.length, streak: best, genre: pfGenre(), friends, un };
}
const rcOn = () => { const w = rcYear(); return !!w && w.menu && pfOn('recap'); };
const rcHas = () => Object.keys(S.plays).some(id => byId.has(id) && S.plays[id] > 0);
const rcT = (s, o) => { let t = auT(s); Object.keys(o || {}).forEach(k => { t = t.split('{' + k + '}').join(String(o[k])); }); return t; };
const rcP = (n, one, other, o) => { let t = pfPl(n, one, other); Object.keys(o || {}).forEach(k => { t = t.split('{' + k + '}').join(String(o[k])); }); return t; };
function rcCards(d, y) {
  const big = (v, l) => `<div class="rc-big"><b>${esc(String(v))}</b><span>${esc(l)}</span></div>`;
  const tops = d.top.map((id, i) => { const g = byId.get(id); return `<li style="--c:${tint(g)}"><span class="rc-n">${i + 1}</span><span class="rc-art">${img(g)}</span><span class="rc-tt"><b translate="no">${esc(g.title)}</b><small>${esc(fmtDur(S.time[id]))}</small></span></li>`; }).join('');
  const sum = [[pfPl(d.plays, 'Game played', 'Games played'), d.plays], [auT('Time played'), fmtDur(d.time)], [pfPl(d.tried, 'Game tried', 'Games tried'), d.tried], [auT('Longest streak'), rcP(d.streak, '{n} day', '{n} days', { n: d.streak })], [pfPl(d.recs, 'Record', 'Records'), d.recs]].concat(d.friends != null ? [[pfPl(d.friends, 'Friend', 'Friends'), d.friends]] : []);
  return [
    `<div class="rc-k">${esc(rcT('Your {y} on gameplay', { y }))}</div><h3>${esc(auT('What a year of games.'))}</h3>${big(d.plays, pfPl(d.plays, 'game played', 'games played'))}<p>${esc(d.days ? rcP(d.days, '{t} of play on {d} day.', '{t} of play over {d} different days.', { t: fmtDur(d.time), d: d.days }) : rcT('{t} of play.', { t: fmtDur(d.time) }))}</p>`,
    `<div class="rc-k">${esc(auT('Your top games'))}</div><h3>${esc(auT('The games you came back to.'))}</h3>${tops ? `<ol class="rc-top">${tops}</ol>` : `<p>${esc(auT('Play a game for a few minutes and it shows up here.'))}</p>`}`,
    `<div class="rc-k">${esc(auT('Favourite genre'))}</div><h3>${esc(d.genre ? auT(gname(d.genre)) : auT('A bit of everything'))}</h3>${big(d.tried, pfPl(d.tried, 'game tried', 'different games tried'))}<p>${esc(rcT('Out of {n} games on gameplay.', { n: byId.size }))}</p>`,
    `<div class="rc-k">${esc(auT('Your best run'))}</div><h3>${esc(auT('Keep the streak going.'))}</h3>${d.streak ? big(d.streak, pfPl(d.streak, 'day in a row', 'days in a row')) : `<p>${esc(auT('Play on a few days in a row to start a streak.'))}</p>`}${big(d.recs, pfPl(d.recs, 'personal record', 'personal records'))}`,
    `<div class="rc-k">${esc(rcT('Your {y} on gameplay', { y }))}</div><h3>${esc(auT('Thanks for playing!'))}</h3><dl class="rc-sum">${sum.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(String(v))}</dd></div>`).join('')}</dl>${d.friends != null ? `<p>${esc(rcP(d.friends, 'You made {n} friend.', 'You made {n} friends.', { n: d.friends }))}</p>` : ''}<div class="rc-save">${d.un ? `<label class="rc-un"><input type="checkbox" id="rcun"${RC.un ? ' checked' : ''}><span>${esc(auT('Show my username on the picture'))}</span></label>` : ''}<button class="btn2 pri" type="button" data-rc="save">${RC_ICO.save}<span>${esc(auT('Save as picture'))}</span></button></div>`
  ];
}
function rcOpen() {
  const w = rcYear();
  if (!w || !pfOn('recap')) return;
  rcClose(true);
  const d = rcData(), cards = rcCards(d, w.y);
  RC.n = cards.length; RC.i = 0; RC.d = d; RC.y = w.y; RC.from = document.activeElement;
  const el = document.createElement('div');
  el.className = 'rc-ov'; el.id = 'rcov';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', rcT('Your {y} on gameplay', { y: w.y }));
  el.innerHTML = `<div class="rc-box"><div class="rc-top-bar"><div class="rc-dots" role="group" aria-label="${esc(auT('Cards'))}">${cards.map((c, i) => `<button type="button" class="rc-dot" data-rc="go" data-i="${i}" aria-label="${esc(rcT('Card {i} of {n}', { i: i + 1, n: cards.length }))}"></button>`).join('')}</div><button class="rc-x" type="button" data-rc="close" aria-label="${esc(auT('Close'))}">${RC_ICO.x}</button></div>
<div class="rc-stage">${cards.map((c, i) => `<section class="rc-card rc-c${i}" data-i="${i}" aria-roledescription="${esc(auT('card'))}" aria-label="${esc(rcT('Card {i} of {n}', { i: i + 1, n: cards.length }))}">${c}</section>`).join('')}</div>
<div class="rc-nav"><button class="btn2" type="button" data-rc="prev">${RC_ICO.prev}<span>${esc(auT('Back'))}</span></button><span class="rc-pos" aria-live="polite"></span><button class="btn2 pri" type="button" data-rc="next"><span>${esc(auT('Next'))}</span>${RC_ICO.next}</button></div></div>`;
  document.body.append(el);
  RC.el = el;
  document.documentElement.classList.add('rc-lock');
  el.addEventListener('click', rcClick);
  el.addEventListener('keydown', rcKey);
  el.addEventListener('keyup', e => e.stopPropagation());
  el.addEventListener('change', e => { if (e.target.id === 'rcun') RC.un = e.target.checked; });
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('button, input, label')) RC.x0 = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => { if (!RC.x0) return; const dx = e.clientX - RC.x0[0], dy = e.clientY - RC.x0[1]; RC.x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) rcGo(RC.i + (dx < 0 ? 1 : -1)); });
  el.addEventListener('pointercancel', () => { RC.x0 = null; });
  lzScan(true);
  rcGo(0, true);
  track('recap', { act: 'open', y: w.y });
}
function rcGo(i, first) {
  const el = RC.el;
  if (!el) return;
  i = Math.max(0, Math.min(RC.n - 1, i));
  const back = i < RC.i;
  RC.i = i;
  el.querySelectorAll('.rc-card').forEach((c, j) => { const on = j === i; c.hidden = !on; c.classList.toggle('rc-in', on && !first); c.classList.toggle('rc-back', on && back); });
  el.querySelectorAll('.rc-dot').forEach((b, j) => { b.setAttribute('aria-current', j === i ? 'step' : 'false'); b.classList.toggle('on', j <= i); });
  el.querySelector('[data-rc="prev"]').disabled = i === 0;
  const nx = el.querySelector('[data-rc="next"]');
  nx.querySelector('span').textContent = auT(i === RC.n - 1 ? 'Done' : 'Next');
  el.querySelector('.rc-pos').textContent = rcT('Card {i} of {n}', { i: i + 1, n: RC.n });
  if (first) nx.focus({ preventScroll: true });
}
function rcClose(quiet) {
  const el = RC.el;
  if (!el) return;
  RC.el = null;
  el.remove();
  document.documentElement.classList.remove('rc-lock');
  const to = RC.from && RC.from.isConnected && RC.from.offsetParent ? RC.from : $('#pbtn');
  if (!quiet && to) try { to.focus({ preventScroll: true }); } catch (e) {}
}
function rcClick(e) {
  const b = e.target.closest('[data-rc]');
  if (!b) { if (e.target === RC.el) rcClose(); return; }
  const k = b.dataset.rc;
  if (k === 'close') rcClose();
  else if (k === 'prev') rcGo(RC.i - 1);
  else if (k === 'next') { if (RC.i === RC.n - 1) rcClose(); else rcGo(RC.i + 1); }
  else if (k === 'go') rcGo(+b.dataset.i);
  else if (k === 'save') rcSave(b);
}
function rcKey(e) {
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); rcClose(); return; }
  if (e.target.closest('input')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); rcGo(RC.i + 1); return; }
  if (e.key === 'ArrowLeft') { e.preventDefault(); rcGo(RC.i - 1); return; }
  if (e.key === 'Tab') {
    const f = [...RC.el.querySelectorAll('button:not([disabled]), input')].filter(x => !x.closest('[hidden]'));
    if (!f.length) return;
    const a = f.indexOf(document.activeElement);
    if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
}
function rcPicture(d, y, un) {
  const W = 1080, H = 1350, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d'), cs = getComputedStyle(document.documentElement), acc = cs.getPropertyValue('--accent').trim() || '#6d4aff', ink = cs.getPropertyValue('--accent-ink').trim() || '#fff';
  const ff = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const font = (w, s) => { x.font = w + ' ' + s + 'px ' + ff; };
  x.fillStyle = acc; x.fillRect(0, 0, W, H);
  const g = x.createRadialGradient(W * .85, H * .1, 40, W * .85, H * .1, W);
  g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, H - 150, W, 150);
  x.fillStyle = ink; x.textBaseline = 'alphabetic';
  const fit = (t, w, s, wt) => { let z = s; font(wt, z); while (z > 18 && x.measureText(t).width > w) { z -= 2; font(wt, z); } return z; };
  const P = 84;
  fit(rcT('My {y} on gameplay', { y }), W - P * 2, 72, '800'); x.fillText(rcT('My {y} on gameplay', { y }), P, 170);
  if (un) { font('600', 40); x.globalAlpha = .85; x.fillText('@' + un, P, 232); x.globalAlpha = 1; }
  const cells = [[pfPl(d.plays, 'Game played', 'Games played'), String(d.plays)], [auT('Time played'), fmtDur(d.time)], [pfPl(d.tried, 'Game tried', 'Games tried'), String(d.tried)], [auT('Longest streak'), rcP(d.streak, '{n} day', '{n} days', { n: d.streak })], [pfPl(d.recs, 'Record', 'Records'), String(d.recs)], d.friends != null ? [pfPl(d.friends, 'Friend', 'Friends'), String(d.friends)] : [auT('Favourite genre'), d.genre ? auT(gname(d.genre)) : '—']];
  const cw = (W - P * 2 - 30) / 2, ch = 170, y0 = 300;
  cells.forEach(([k, v], i) => {
    const cx = P + (i % 2) * (cw + 30), cy = y0 + Math.floor(i / 2) * (ch + 24);
    x.fillStyle = 'rgba(255,255,255,.16)';
    if (x.roundRect) { x.beginPath(); x.roundRect(cx, cy, cw, ch, 28); x.fill(); } else x.fillRect(cx, cy, cw, ch);
    x.fillStyle = ink;
    fit(v, cw - 56, 64, '800'); x.fillText(v, cx + 28, cy + 92);
    fit(k, cw - 56, 30, '600'); x.globalAlpha = .85; x.fillText(k, cx + 28, cy + 140); x.globalAlpha = 1;
  });
  const ty = y0 + 3 * (ch + 24) + 40;
  if (d.top.length) {
    font('700', 32); x.globalAlpha = .85; x.fillText(auT('Your top games'), P, ty); x.globalAlpha = 1;
    d.top.forEach((id, i) => { const t = (i + 1) + '. ' + byId.get(id).title; fit(t, W - P * 2, 46, '700'); x.fillText(t, P, ty + 62 + i * 60); });
  }
  font('800', 44); x.fillText('gameplay', P, H - 60);
  return c;
}
async function rcSave(b) {
  const d = RC.d, un = RC.un && d.un ? d.un : '';
  b.disabled = true;
  try {
    const c = rcPicture(d, RC.y, un), blob = await new Promise(r => c.toBlob(r, 'image/png'));
    if (!blob) throw new Error('no picture');
    const name = 'gameplay-' + RC.y + '.png', file = window.File ? new File([blob], name, { type: 'image/png' }) : null;
    if (file && navigator.canShare && auCoarse() && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: rcT('My {y} on gameplay', { y: RC.y }) }); track('recap', { act: 'share' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
    toast(auT('Picture saved'));
    track('recap', { act: 'save', un: un ? 1 : 0 });
  } catch (e) { toast(auT('Could not make the picture. Try again.')); }
  finally { b.disabled = false; if (RC.el && !RC.el.contains(document.activeElement)) b.focus({ preventScroll: true }); }
}
function rcItem() {
  let it = $('#rcItem');
  if (!it) {
    const st = $('#pmenu [data-go="mstats"]');
    if (!st) return;
    st.insertAdjacentHTML('afterend', `<button class="item" type="button" id="rcItem" data-gpf="recap" hidden>${RC_ICO.star}<span></span></button>`);
    it = $('#rcItem');
    it.addEventListener('click', () => { closeAll(); rcOpen(); });
  }
  const w = rcYear(), on = !!w && pfOn('recap') && rcHas();
  it.hidden = !on;
  if (on) { const t = rcT('Your {y} on gameplay', { y: w.y }); if (it.lastChild.textContent !== t) it.lastChild.textContent = t; }
}
function rcBanner() {
  const w = rcYear();
  if (RC.ban || !w || !w.ban || !pfOn('recap') || !rcHas() || cur || openK || RC.el || document.visibilityState !== 'visible') return;
  const key = 'gameplay:recap:' + w.y;
  try { if (localStorage.getItem(key)) { RC.ban = true; return; } localStorage.setItem(key, '1'); } catch (e) { return; }
  RC.ban = true;
  const el = document.createElement('div');
  el.className = 'rc-ban'; el.id = 'rcban'; el.dataset.gpf = 'recap'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', rcT('Your {y} on gameplay', { y: w.y }));
  el.innerHTML = `<span class="rc-bi">${RC_ICO.star}</span><div class="rc-bt"><b>${esc(rcT('Your {y} on gameplay is ready', { y: w.y }))}</b><span>${esc(auT('Your games, hours and best run of the year in 5 cards.'))}</span></div><button class="btn2 pri" type="button" data-rcb="open">${esc(rcT('See my {y}', { y: w.y }))}</button><button class="rc-x" type="button" data-rcb="x" aria-label="${esc(auT('Not now'))}">${RC_ICO.x}</button>`;
  el.addEventListener('click', e => { const b = e.target.closest('[data-rcb]'); if (!b) return; el.remove(); if (b.dataset.rcb === 'open') rcOpen(); track('recap', { act: 'banner', r: b.dataset.rcb }); });
  document.body.append(el);
}
function rcTick() {
  rcItem();
  if (!rcOn() && RC.el) rcClose(true);
  const bn = $('#rcban');
  if (bn && (cur || !rcOn())) bn.remove();
  if (++RC.k > 2) rcBanner();
}
RC.k = 0;
setInterval(rcTick, 1500);
document.addEventListener('keydown', e => {
  if (!RC.el || RC.el.contains(e.target)) return;
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); rcClose(); }
  else if (e.key === 'Tab') { e.preventDefault(); const f = RC.el.querySelector('[data-rc="next"]'); if (f) f.focus(); }
}, true);
