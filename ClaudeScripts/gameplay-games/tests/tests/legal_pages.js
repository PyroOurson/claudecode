const lib = require('../lib.js');
const { visitor } = lib;
const must = (c, m) => { if (!c) throw new Error(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await lib.launch();
  let fail = null;
  try {
    const v = await visitor(b, {});
    await v.goto('', 1200);
    const early = await v.page.evaluate(() => performance.getEntriesByType('resource').filter(r => /\/gameplay\//.test(r.name)).length);
    const link = await v.page.$('#ckbar [data-legal="privacy"], #ckbar a[href*="privacy"]');
    must(link, 'no privacy link in the cookie notice');
    await link.evaluate(e => e.click());
    await v.page.waitForFunction(() => { const d = document.querySelector('#lgdoc'); return !!d && d.innerText.length > 40000; }, null, { timeout: 60000 });
    const sheet = await v.page.evaluate(() => ({ title: document.querySelector('#lgt').textContent, len: document.querySelector('#lgdoc').innerText.length }));
    must(/Privacy/.test(sheet.title), 'wrong sheet title: ' + sheet.title);
    await v.close();
    const p = await lib.player(b, 'ann');
    const out = {}, txt = {};
    for (const k of ['terms', 'privacy', 'cookies']) {
      await p.page.evaluate(x => { location.hash = '#/' + x; }, k);
      await p.page.waitForFunction(x => { const d = document.querySelector('#doc'); const a = document.querySelector('.ltabs a[aria-current="page"]'); return !!d && d.innerText.length > 40000 && !!a && a.dataset.legal === x; }, k, { timeout: 60000 });
      txt[k] = await p.page.evaluate(() => document.querySelector('#doc').innerText);
      out[k] = txt[k].trim().split(/\s+/).length;
      await sleep(300);
    }
    must(!/That test has been removed/.test(txt.cookies) && /once per visit the Service places in the page/.test(txt.cookies) && /test for content-blocking software described in Section 44\.3/.test(txt.cookies), 'Cookie Policy 44.3 and 23.11 must describe the content-blocker test that runs now');
    must(/20\.17 Content blocker count/.test(txt.privacy) && /Content blocker count \(Section 20\.17\)\s+3 years/.test(txt.privacy) && !/or content-blocker test;/.test(txt.privacy), 'Privacy Policy needs 20.17 and its retention row for the content blocker count');
    must(/Only if you have accepted analytics, when the word filter refuses a text/.test(txt.privacy) && /Notes of texts refused by the word filter\s+90 days/.test(txt.privacy), 'Privacy Policy 20.11 must describe word filter refusals noted only with analytics consent');
    must(/the topic you may choose for it/.test(txt.privacy) && /Each time a closed ticket is opened again/.test(txt.privacy), 'Privacy Policy 14.1 and 20.13 must describe the ticket topic and the reopen note');
    must(/school days, weekends and French school holidays/.test(txt.privacy) && /15\.16 School calendar/.test(txt.privacy), 'Privacy Policy must describe the school calendar and its log entry');
    must(!/expire after about an hour/.test(txt.privacy) && /downloads the file directly with your own signed-in session/.test(txt.privacy) && /14\.4 Files of conversations and temporary links/.test(txt.cookies), 'chat files must be described as downloaded with the player session, without long-lived links');
    must(!/but do not display its content/.test(txt.privacy) && /a link that works for 120 seconds/.test(txt.privacy) && /can no longer open the pictures, voice messages and files you sent/.test(txt.privacy), 'staff chat file links and the block rule for files must be described');
    must(/adds a player to a group of which the administrator is not a member/.test(txt.privacy) && /less than 14 days earlier/.test(txt.privacy) && /except players you have blocked or who have blocked you/.test(txt.privacy) && /leaves the group or is removed from it/.test(txt.privacy), 'group adds, old invitations, data download and call key renewal must be described');
    must(/up to 1,000 characters in all/.test(txt.privacy) && /60 messages and 12 groups an hour/.test(txt.privacy) && /without an Account, from one IP address/.test(txt.privacy), 'repeat reports and signed-out vote limits must be described');
    const hc = await p.page.evaluate(() => { const L = Ameplay.debug.ops.help(), f = id => (L.find(x => x.id === id) || { a: [] }).a.join(' '); return { contact: f('contact'), parents: f('parents') }; });
    must(!/Staff can still call you/.test(hc.contact) && /can call you unless Calls from is set to Nobody/.test(hc.contact), 'the help answer "Who can contact me?" must say staff can call you only while Calls from is not Nobody: ' + hc.contact.slice(-160));
    must(/group chat/.test(hc.parents), 'the parents answer must mention group chats');
    const wn = async () => { await p.page.evaluate(() => { location.hash = '#/'; }); await sleep(600); await p.page.click('#sbtn'); await sleep(250); await p.page.click('#clopen'); await p.page.waitForFunction(() => { const e = document.querySelector('#clp'); return !!e && !e.hidden && document.querySelectorAll('#clpb li').length > 5; }, null, { timeout: 15000 }); await sleep(900); };
    await wn();
    const cl = await p.page.evaluate(() => ({ legal: [...document.querySelectorAll('#clpb a[data-cllg]')].map(a => a.dataset.cllg + '=' + a.getAttribute('href') + '=' + a.textContent), panes: [...document.querySelectorAll('#clpb a[data-clgo]')].map(a => a.dataset.clgo + '=' + a.textContent), raw: (document.querySelector('#clpb').textContent.match(/\{[a-z:]+\}/g) || []).length, html: [...document.querySelectorAll('#clpb li')].every(li => [...li.querySelectorAll('*')].every(x => x.matches('span.mtext, span.mtext > a[data-cllg], span.mtext > a[data-clgo]'))) }));
    must(cl.raw === 0 && cl.html, 'What\'s new shows only allow-listed links (no raw {tokens}, no other markup): ' + JSON.stringify(cl));
    must(cl.legal.some(x => /^terms=.*\/terms=Terms of Service$/.test(x)) && cl.legal.some(x => /^cookies=/.test(x)) && cl.panes.some(x => x === 'privacy=Settings, Privacy') && cl.panes.some(x => x === 'legal=Settings, Help and legal'), 'What\'s new lines link to the legal pages and Settings sections: ' + JSON.stringify(cl));
    await p.page.click('#clpb a[data-cllg="cookies"]');
    await p.page.waitForFunction(() => { const a = document.querySelector('.ltabs a[aria-current="page"]'), e = document.querySelector('#clp'); return !!a && a.dataset.legal === 'cookies' && e.hidden; }, null, { timeout: 30000 });
    await wn();
    await p.page.click('#clpb a[data-clgo="privacy"]');
    await p.page.waitForFunction(() => { const b = document.querySelector('#snav button[aria-current="true"]'), e = document.querySelector('#clp'); return !!b && b.dataset.p === 'privacy' && b.getClientRects().length > 0 && e.hidden; }, null, { timeout: 15000 });
    await p.page.evaluate(() => { location.hash = '#/terms'; });
    await p.page.waitForFunction(() => { const d = document.querySelector('#doc'); return !!d && d.innerText.length > 40000; }, null, { timeout: 60000 });
    await p.page.reload({ waitUntil: 'domcontentloaded', timeout: 180000 });
    await p.ready();
    await p.page.waitForFunction(() => { const d = document.querySelector('#doc'); return !!d && d.innerText.length > 40000; }, null, { timeout: 60000 });
    console.log('PASS legal pages load on demand: cookie notice sheet ' + sheet.len + ' characters; words shown: ' + JSON.stringify(out) + '; What\'s new links: ' + cl.legal.length + ' to legal pages and ' + cl.panes.length + ' to Settings sections, both open their target; help centre call and group chat answers checked; content blocker, word filter, ticket topic and school calendar texts checked; chat files, staff links, blocks, group adds, invitations, data download, call keys, repeat reports and vote limits checked; direct reload of a legal page works; files fetched before any legal page was opened: ' + early);
  } catch (e) { fail = e; console.log('FAIL legal pages: ' + String(e && e.message || e).split('\n')[0]); }
  await b.close().catch(() => {});
  process.exit(fail ? 1 : 0);
})();
