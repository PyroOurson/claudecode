const lib = require('../lib.js');
const ID = 'the-20-dollar-draft';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WHO = (process.env.DRAFT_USERS || 'ann,bob,cat,dan,eve').split(',');
(async () => {
  const b = await lib.launch();
  const V = [], fail = [], out = [];
  const must = (ok, m) => { (ok ? out : fail).push(m); console.log((ok ? 'PASS ' : 'FAIL ') + m); };
  const K = v => v.page.evaluate(() => { const r = document.querySelector('#frame .g-root'); const k = r && r._dr; if (!k) return null; const v = k.view; return { mode: k.mode, role: k.role, seat: k.seat, key: k.key, built: k.built, pane: (document.querySelector('#frame .dr-pane:not([hidden])') || {}).className || '', ph: v && v.ph, dn: v && v.dn, D: v && v.D, turn: v && v.lot ? v.lot.turn : -1, P: v && v.P.map(p => [p.nm, p.m, p.ro.length, p.bot]), J: v && v.J, ver: k.eng ? k.eng.ver : -1 }; }).catch(() => null);
  const HOST = v => v.page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; const e = k.eng; return e ? { deck: e.st.deck.map(x => x.k), dn: e.st.dn, ph: e.st.ph, cat: e.st.o.cat, pids: k.pids, spec: k.spec.map(x => x.key), keys: e.st.keys.slice(), bots: e.st.bots.slice() } : null; });
  const leakCheck = async (v, deck, cat) => v.page.evaluate(([deck, cat]) => {
    const msgs = window.__drDbg || []; window.__drDbg = [];
    const bad = [];
    for (const raw of msgs) {
      if (/"deck"|"list"|"sb":\[[^\]]*\d/.test(raw) && !/"last":\{[^}]*"sb"/.test(raw)) bad.push('field ' + raw.slice(0, 80));
      let d; try { d = JSON.parse(raw); } catch (e) { continue; }
      if (d.t !== 'v' || !d.v) continue;
      const v = d.v, seen = new Set(deck.slice(0, v.dn).map(String));
      const used = [];
      v.P.forEach(p => p.ro.forEach(x => used.push(x[0])));
      if (v.lot) used.push(v.lot.c);
      if (v.last) used.push(v.last.c);
      used.forEach(c => { if (!seen.has(String(c))) bad.push('unrevealed item ' + c + ' at reveal ' + v.dn); });
      if (v.lot && v.lot.sl && v.lot.mine == null && /"mine"/.test(raw)) bad.push('sealed bid of another drafter');
      if (v.J && v.J.bal) bad.push('ballots sent');
    }
    return { n: msgs.length, bad };
  }, [deck, cat]);
  let leaks = [], msgs = 0, domLeak = 0, domChecks = 0;
  try {
    for (let i = 0; i < 4; i++) V.push(await lib.player(b, WHO[i], { viewport: { width: 1280, height: 760 } }));
    const [h, g1, s1, s2] = V;
    for (const v of V) await v.page.addInitScript(() => { window.__drDbg = []; });
    await h.toParty(ID);
    await h.click('gohost'); await h.click('mkpriv'); await h.waitLobby(1);
    const code = (await h.lobby()).code;
    must(/^[A-Z0-9]{4}$/.test(code), 'host makes a private party (' + code + ')');
    const opts = await h.page.evaluate(() => [...document.querySelectorAll('.g-lobby select[data-n=sizesel] option')].map(o => +o.value));
    must(Math.max(...opts) === 12, 'party sizes go up to 12: ' + opts.join(','));
    await h.page.selectOption('.g-lobby select[data-n=sizesel]', '4');
    if (await h.page.evaluate(() => { const s = document.querySelector('.g-lobby [data-n="bots"]'); return !!s && s.getAttribute('aria-checked') === 'true'; })) await h.click('bots');
    for (const g of [g1, s1, s2]) { await g.toParty(ID); await g.click('gojoin'); await g.page.fill('.g-lobby .gl-code-in', code); await g.tap('.g-lobby .gl-jbtn'); await g.waitLobby(2, 120000); }
    await h.waitLobby(4, 120000);
    await sleep(1200);
    await h.click('play');
    await h.page.waitForSelector('#frame .dr-pane [data-p="go"]', { timeout: 60000 });
    const picks = await h.page.evaluate(() => [...document.querySelectorAll('#frame .dr-pl button')].map(b => [b.innerText.trim(), b.classList.contains('on')]));
    must(picks.length === 4 && picks.filter(p => p[1]).length === 2, 'host setup lists the 4 players with 2 chosen to draft: ' + JSON.stringify(picks));
    const offAllowed = await h.page.evaluate(() => !!document.querySelector('#frame .dr-pane [data-p="set:tm:0"]'));
    must(!offAllowed, 'the timer cannot be turned off online');
    for (const [i, p] of picks.entries()) if (p[1] !== (i < 2)) await h.page.click(`#frame .dr-pane [data-p="pk:${i}"]`);
    await h.page.click('#frame .dr-pane [data-p="set:tm:6"]');
    await h.page.click('#frame .dr-pane [data-p="cat:zoo"]');
    await h.page.click('#frame .dr-pane [data-p="go"]');
    await Promise.all(V.map(v => v.page.waitForFunction(() => { const k = document.querySelector('#frame .g-root')._dr; return k && k.built && k.view; }, null, { timeout: 30000, polling: 250 })));
    let S = await Promise.all(V.map(K));
    must(S[0].seat === 0 && S[1].seat === 1 && S[2].seat === -1 && S[3].seat === -1, 'seats: host drafts 0, ' + WHO[1] + ' drafts 1, the other two vote: ' + JSON.stringify(S.map(s => [s.seat, s.key])));
    must(S.every(s => s.P && s.P.length === 2 && s.D === 10), 'everyone sees the same 2-drafter, 10-reveal draft');
    const H0 = await HOST(h);
    must(H0.cat === 'zoo' && H0.deck.length === 10, 'host holds the 10-card deck for Animals for a zoo');
    await s2.page.setViewportSize({ width: 390, height: 844 }); await sleep(1200);
    const chip = await s2.page.evaluate(() => { const t = document.querySelector('#frame .dr-chip .tx'), n = document.querySelector('#frame .dr-net'), i = n && n.querySelector('i'); return { port: document.querySelector('#frame .dr-in').classList.contains('port'), tx: t && t.textContent, shown: t ? t.clientWidth + ' of ' + t.scrollWidth + ' px' : '', cut: !t || t.scrollWidth > t.clientWidth + 1, dot: !!i && !n.hidden && i.getBoundingClientRect().width > 4 }; });
    must(chip.port && !chip.cut && chip.dot, 'on a phone-sized screen the category chip shows its whole name next to the connection dot: ' + JSON.stringify(chip));
    await s2.page.setViewportSize({ width: 1280, height: 760 }); await sleep(600);
    const itemNames = await h.page.evaluate(([deck, cat, id]) => { const l = typeof Ameplay.debug.games === 'function' ? Ameplay.debug.games() : Ameplay.debug.games; const g = l.find(x => x.id === id); return g && g._t ? deck.map(c => g._t.itemName(cat, c)) : null; }, [H0.deck, H0.cat, ID]);
    must(Array.isArray(itemNames) && itemNames.length === 10, 'the test can read the 10 names in deck order from the host');
    let refreshed = false, left = false, chatDone = false, rude = false, late = null, hostRef = false;
    const t0 = Date.now();
    let lastDn = -1;
    while (Date.now() - t0 < 300000) {
      S = await Promise.all(V.map(K));
      const hs = S[0];
      if (!hs) break;
      if (hs.ph === 'pitch' || hs.ph === 'vote' || hs.ph === 'over' || hs.ph === 'agree') break;
      if (hs.dn !== lastDn) {
        lastDn = hs.dn;
        for (const [i, v] of V.entries()) {
          if (!S[i] || !S[i].built || (i === 1 && left)) continue;
          const r = await leakCheck(v, H0.deck, H0.cat).catch(() => ({ n: 0, bad: [] }));
          msgs += r.n; leaks = leaks.concat(r.bad.map(x => WHO[i] + ': ' + x));
        }
      }
      if (!chatDone && hs.dn >= 2) {
        await s1.page.click('#frame [data-a="chat"]');
        await s1.page.fill('#frame .dr-chat input', 'go Leo go!');
        await s1.page.press('#frame .dr-chat input', 'Enter');
        await s2.page.click('#frame [data-a="chat"]');
        await s2.page.fill('#frame .dr-chat input', 'that bid is crap lol');
        await s2.page.press('#frame .dr-chat input', 'Enter');
        await sleep(1500);
        const seen = await Promise.all(V.map(v => v.page.evaluate(() => (document.querySelector('#frame .g-root')._dr.chat || []).map(m => m.tx))));
        must(seen.every(c => c.includes('go Leo go!')), 'a voter’s chat message reaches all four players');
        rude = seen.every(c => !c.some(t => /crap/i.test(t)) && c.some(t => /that bid is c?\*+ lol/.test(t)));
        must(rude, 'a rude word in chat is masked for everyone: ' + JSON.stringify(seen[0].slice(-2)));
        await s1.page.click('#frame .dr-chat [data-c="x"]'); await s2.page.click('#frame .dr-chat [data-c="x"]');
        chatDone = true;
      }
      if (!refreshed && hs.dn >= 3 && hs.ph === 'bid') {
        const before = S[1].P[1];
        await g1.page.reload();
        await g1.page.waitForFunction(() => { const r = document.querySelector('#frame .g-root'); const k = r && r._dr; return k && k.built && k.view && k.seat === 1; }, null, { timeout: 60000, polling: 250 }).then(() => { refreshed = true; }).catch(() => { refreshed = 'timeout'; });
        const after = await K(g1);
        must(refreshed === true && after && after.P[1][0] === before[0] && after.P[1][2] >= before[2], WHO[1] + ' refreshes mid-draft and comes back to seat 1 of the running draft (' + JSON.stringify([before, after && after.P[1]]) + ')');
        refreshed = true;
        continue;
      }
      if (refreshed && !hostRef && hs.dn >= 4 && hs.ph === 'bid') {
        hostRef = true;
        const H1 = await HOST(h);
        await h.page.reload();
        await h.waitLobby(4, 120000).catch(() => {});
        await sleep(1500); await h.click('play');
        const pane = await h.page.waitForSelector('#frame .dr-pane [data-p="go"]', { timeout: 60000 }).then(() => h.page.evaluate(() => document.querySelector('#frame .dr-pane').innerText)).catch(() => '');
        must(/Draft in progress/.test(pane), 'after the host refreshes, the party comes back and the host is offered to resume: ' + pane.replace(/\s+/g, ' ').slice(0, 80));
        await h.page.click('#frame .dr-pane [data-p="go"]').catch(() => {});
        const ok = await Promise.all([h, g1, s1, s2].map(v => v.page.waitForFunction(() => { const r = document.querySelector('#frame .g-root'); const k = r && r._dr; return k && k.built && k.view && k.view.P; }, null, { timeout: 60000, polling: 250 }).then(() => true).catch(() => false)));
        const H2 = await HOST(h), G2 = await K(g1), S2 = await K(s1);
        must(ok.every(Boolean) && H2 && JSON.stringify(H2.deck) === JSON.stringify(H1.deck) && H2.dn === H1.dn && G2.seat === 1 && S2.seat === -1 && !H2.bots[0] && !H2.bots[1], 'the same draft resumes at reveal ' + (H2 && H2.dn) + ' with the same deck, ' + WHO[1] + ' back in seat 1 and the voters voting (' + JSON.stringify([ok, G2 && G2.seat, S2 && S2.seat, H2 && H2.bots]) + ')');
        continue;
      }
      if (refreshed && !left && hs.dn >= 6) {
        await g1.ctx.close();
        left = Date.now();
        const ok = await h.page.waitForFunction(() => { const k = document.querySelector('#frame .g-root')._dr; return k.eng && k.eng.st.bots[1] === 'hard'; }, null, { timeout: 90000, polling: 250 }).then(() => true).catch(() => false);
        must(ok, WHO[1] + ' leaves and the computer takes over the seat after ' + Math.round((Date.now() - left) / 1000) + ' s');
        continue;
      }
      if (left && !late && hs.dn >= 7) {
        late = await lib.player(b, WHO[4], { viewport: { width: 1280, height: 760 } });
        await late.page.addInitScript(() => { window.__drDbg = []; });
        await late.toParty(ID); await late.click('gojoin'); await late.page.fill('.g-lobby .gl-code-in', code); await late.tap('.g-lobby .gl-jbtn');
        const ban = await h.page.waitForSelector('#frame .dr-ban:not([hidden]) [data-b="in"]', { timeout: 60000 }).then(() => true).catch(() => false);
        const bt = ban ? await h.page.evaluate(() => document.querySelector('#frame .dr-ban').innerText) : '';
        must(ban && bt.includes('waiting to join'), 'the host sees that a late joiner is waiting: ' + bt.replace(/\s+/g, ' '));
        const dnBefore = (await HOST(h)).dn;
        await h.page.click('#frame .dr-ban [data-b="in"]');
        await h.waitLobby(4, 90000); await sleep(1200); await h.click('play');
        const ok = await Promise.all([h, s1, s2, late].map(v => v.page.waitForFunction(() => { const r = document.querySelector('#frame .g-root'); const k = r && r._dr; return k && k.built && k.view && k.view.ph; }, null, { timeout: 60000, polling: 250 }).then(() => true).catch(() => false)));
        const H1 = await HOST(h), L1 = await K(late);
        must(ok.every(Boolean) && L1 && L1.seat === -1 && H1.spec.length === 3 && H1.dn === dnBefore && JSON.stringify(H1.deck) === JSON.stringify(H0.deck), 'after Let them in, the same draft resumes at reveal ' + H1.dn + ' for everyone and the late joiner is a voter (' + JSON.stringify([ok, L1 && L1.seat, H1.spec]) + ')');
        V.push(late);
        continue;
      }
      await Promise.all([0, 1].map(async i => {
        if (i === 1 && left) return;
        const s = S[i];
        if (!s || s.ph !== 'bid' || s.turn !== i) return;
        const p = V[i].page, r = Math.random();
        const sel = r < 0.4 ? '[data-a="r1"]' : r < 0.55 ? '[data-a="r2"]' : '[data-a="pass"]';
        const el = await p.$('#frame .dr-ctl ' + sel + ':not([disabled])') || await p.$('#frame .dr-ctl [data-a="pass"]:not([disabled])');
        if (el) await el.click().catch(() => {});
      }));
      if (itemNames) for (const v of [s1, s2].concat(late ? [late] : [])) {
        const vis = await v.page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; return { dn: k.view ? k.view.dn : 0, txt: document.querySelector('#frame').innerText }; });
        domChecks++;
        if (itemNames.slice(vis.dn).some(n => vis.txt.includes(n))) domLeak++;
      }
      await sleep(400);
    }
    const fin = await h.page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr, e = k.eng; return { ro: e.st.P.map(p => p.ro.length), m: e.st.P.map(p => p.m), ph: e.st.ph }; });
    must(fin.ro.every(x => x === 5) && fin.m.every(x => x >= 0), 'the online draft fills both rosters with 5 names, money never negative: ' + JSON.stringify(fin));
    must(domChecks > 20 && !domLeak, 'a voter’s screen never showed a name before its reveal (' + domChecks + ' screen checks)');
    for (const [i, v] of V.entries()) {
      if (i === 1) continue;
      if (v === late) { const r = await leakCheck(v, H0.deck, H0.cat).catch(() => ({ n: 0, bad: [] })); msgs += r.n; leaks = leaks.concat(r.bad.map(x => 'late: ' + x)); continue; }
      const r = await leakCheck(v, H0.deck, H0.cat).catch(() => ({ n: 0, bad: [] }));
      msgs += r.n; leaks = leaks.concat(r.bad.map(x => WHO[i] + ': ' + x));
    }
    must(msgs > 50 && !leaks.length, 'no message to any guest held an unrevealed name, the deck, the list, sealed bids or ballots (' + msgs + ' messages checked)' + (leaks.length ? ': ' + leaks.slice(0, 3).join(' | ') : ''));
    await h.page.waitForFunction(() => { const k = document.querySelector('#frame .g-root')._dr; return k.view && /pitch|vote|count|over/.test(k.view.ph); }, null, { timeout: 60000, polling: 250 });
    S = await Promise.all([h, s1, s2].map(K));
    must(S[0].J && S[0].J.m === 'vote', 'three or more people are left, so the line-ups are judged by vote (' + (S[0].J && S[0].J.m) + ')');
    if (S[0].ph === 'pitch') {
      await h.page.fill('#frame .dr-jd .dr-ta', 'Elephants and lions, <b>obviously</b> the best zoo');
      await h.page.click('#frame .dr-jd [data-a="pitch"]');
    }
    await s1.page.waitForFunction(() => { const k = document.querySelector('#frame .g-root')._dr; return k.view && k.view.ph === 'vote'; }, null, { timeout: 60000, polling: 250 });
    const pitchTxt = await s1.page.evaluate(() => document.querySelector('#frame .dr-jd').innerHTML);
    must(pitchTxt.includes('Elephants and lions') && !/<b>obviously/.test(pitchTxt), 'the host’s pitch reaches the voters with the tags removed: ' + (pitchTxt.match(/Elephants[^<]*/) || [''])[0]);
    const ownDis = await h.page.evaluate(() => { const b = document.querySelector('#frame .dr-jd [data-a="vote:0"]'); return b && b.disabled; });
    must(ownDis === true, 'a drafter cannot vote for their own line-up');
    await h.page.click('#frame .dr-jd [data-a="vote:1"]');
    await s1.page.click('#frame .dr-jd [data-a="vote:0"]');
    await s2.page.click('#frame .dr-jd [data-a="vote:1"]');
    if (late) { await late.page.waitForSelector('#frame .dr-jd [data-a="vote:1"]', { timeout: 20000 }).catch(() => {}); await late.page.click('#frame .dr-jd [data-a="vote:1"]').catch(() => {}); }
    const counts = [];
    await h.page.waitForFunction(() => { const k = document.querySelector('#frame .g-root')._dr; return k.view && k.view.ph === 'count'; }, null, { timeout: 20000, polling: 100 }).catch(() => {});
    for (let i = 0; i < 30; i++) { const c = await s2.page.evaluate(() => { const v = document.querySelector('#frame .g-root')._dr.view; return v.J && v.J.sh ? v.J.sh.length : -1; }); if (counts[counts.length - 1] !== c) counts.push(c); if (await s2.page.evaluate(() => document.querySelector('#frame .g-root')._dr.view.ph === 'over')) break; await sleep(250); }
    must(counts.length >= 3, 'votes are revealed one by one on a voter’s screen: ' + counts.join(' → '));
    await sleep(800);
    S = await Promise.all([h, s1, s2].concat(late ? [late] : []).map(K));
    must(S.every(s => s.ph === 'over' && s.J.res && s.J.res.how === 'vote' && JSON.stringify(s.J.res.w) === '[1]'), 'result: seat 1 wins the vote on every screen: ' + JSON.stringify(S.map(s => s.J && s.J.res)));
    for (const [i, v] of [h, s1, s2].entries()) await v.page.screenshot({ path: require('path').join(process.env.SHOTS || require('os').tmpdir(), 'draft_online_' + i + '.png') });
    const errs = V.map((v, i) => (v.log || []).filter(l => /pageerror/.test(l)).map(l => WHO[i] + ': ' + l)).flat();
    must(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { must(false, 'crashed: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
  await b.close().catch(() => {});
  console.log(fail.length ? fail.length + ' failing' : 'all passing (' + out.length + ')');
  process.exit(fail.length ? 1 : 0);
})();
