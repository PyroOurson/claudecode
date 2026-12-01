const path = require('path'), fs = require('fs');
const { launchCtx } = require(path.join(__dirname, '..', '..', '..', 't', 'lib.js'));
const HTML = process.env.RS_HTML || path.join(__dirname, '..', 'build', 'dev.html');
async function open(o = {}) {
  const { b, ctx } = await launchCtx({ viewport: { width: o.w || 1600, height: o.h || 900 }, dpr: o.dpr || 1, mobile: o.mobile });
  const store = Object.assign({ best: {}, plays: {}, recent: [], muted: true, theater: o.theater !== false }, o.store || {});
  await ctx.addInitScript(s => { try { if (!localStorage.getItem('gameplay:v1')) localStorage.setItem('gameplay:v1', s); } catch (e) {} }, JSON.stringify(store));
  await ctx.addInitScript(q => { try { if (q !== 'auto') localStorage.setItem('gmrs:q', q); } catch (e) {} }, o.q == null ? '0' : String(o.q));
  if (o.init) await ctx.addInitScript(o.init);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message.slice(0, 400)));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load|CORS|ERR_FAILED/.test(m.text())) errs.push('ERR ' + m.text().slice(0, 400)); });
  await p.goto('file://' + HTML + '#/rocket-soccer');
  await p.waitForTimeout(1500);
  const ck = p.locator('#ckterms');
  if (await ck.isVisible().catch(() => false)) { await ck.check(); await p.locator('[data-ckc]').first().click(); await p.waitForTimeout(400); }
  if (!(await p.$('#frame .g-root .wrap'))) await p.evaluate(() => Ameplay.debug.open('rocket-soccer')).catch(() => {});
  await p.waitForSelector('#frame .g-root .wrap', { timeout: 60000 });
  await p.waitForTimeout(o.wait || 2500);
  const box = () => p.evaluate(() => { const r = document.querySelector('#frame .g-root .wrap').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
  const shot = async f => { fs.mkdirSync(path.dirname(path.resolve(f)), { recursive: true }); await p.screenshot({ path: f, clip: await box() }); };
  const ev = s => p.evaluate(s).catch(e => { errs.push('EVAL ' + e.message.slice(0, 300)); });
  const rs = c => ev('(() => { const R = document.querySelector(".wrap").__rs, W = R.world(); ' + c + ' })()');
  const state = (s, ms) => p.waitForFunction(x => document.querySelector('.wrap').__rs.world().state === x, s, { timeout: ms || 180000 }).catch(() => errs.push('never reached ' + s));
  return { b, ctx, p, errs, box, shot, ev, rs, state, wait: ms => p.waitForTimeout(ms), close: () => b.close() };
}
module.exports = { open };
