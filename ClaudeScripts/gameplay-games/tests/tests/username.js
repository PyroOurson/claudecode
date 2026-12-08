const lib = require('../lib.js');
const { execFileSync, execFile } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const noNews = p => p.waitForSelector('#clp:not([hidden])', { timeout: 3000 }).then(() => p.click('#clp [data-clx]'), () => {});
const BAD = {
  en: ['fuck', 'FuCk_You', 'f.u.c.k', 'f u c k', 'f-u-c-k', 'fuuuuck', 'fück', 'fuсk', 'ｆｕｃｋ', 'sh1t_lord', '5hit', 'shït', 'ѕhit', 'b1tch', 'biiitch99', 'a55hole', 'asshole_king', 'c0ck', 'dickhead', 'p.u.s.s.y', 'pussy_slayer', 'wh0re', 'slut', 'n1gger', 'nigga', 'faggot', 'f4gg0t', 'retard', 'cunt', 'motherfucker', 'xXfuckXx', 'porn_star', 'rapist', 'nazi_boy', 'hitler', 'cum_lord', 'jizz', 'dildo', 'p3nis', 'vagina', 'bastard', 'tw4t', 'wanker', 'kys_now', 'killyourself'],
  fr: ['merde', 'putain', 'p.u.t.a.i.n', 'pute', 'salope', 's4l0pe', 'connard', 'conasse', 'enculé', 'encule_toi', 'nique_ta_mere', 'pétasse', 'batard', 'bâtard', 'tapette', 'bougnoule', 'chatte', 'branleur', 'fdp'],
  es: ['puta', 'put0', 'mierda', 'cabron', 'cabrón', 'gilipollas', 'pendejo', 'coño', 'joder', 'maricon', 'maricón', 'zorra', 'hijodeputa', 'chinga_tu_madre', 'verga', 'culero', 'polla', 'follar', 'sudaca'],
  de: ['scheisse', 'scheiße', 'sch3isse', 'arschloch', 'fotze', 'wichser', 'hurensohn', 'schlampe', 'missgeburt', 'spast', 'schwuchtel', 'fick_dich', 'ficken', 'nutte', 'kanake', 'arsch', 'hure', 'heil_hitler'],
  it: ['cazzo', 'c4zz0', 'vaffanculo', 'stronzo', 'puttana', 'troia', 'merda', 'coglione', 'minchia', 'frocio', 'frociata', 'porca_troia', 'figa', 'zoccola', 'bocchinaro', 'culattone', 'mignotta'],
  pt: ['caralho', 'porra', 'foda_se', 'fodase', 'buceta', 'viado', 'cuzao', 'arrombado', 'puta_que_pariu', 'filho_da_puta', 'piroca', 'piroquinha', 'punheta', 'punhetinha', 'xoxota', 'corno']
};
const OK = {
  en: ['scunthorpe', 'classic_gamer', 'grass_hopper', 'assassin', 'passion', 'bassist', 'cassandra', 'shiitake', 'therapist', 'analyst', 'hancock', 'peacock', 'cocktail', 'dickens', 'sussex', 'essex', 'middlesex', 'button', 'butterfly', 'buttercup', 'hello_kitty', 'spice_girl', 'grape_juice', 'drapes', 'skyscraper', 'documents', 'cucumber', 'circumference', 'arsenal', 'parsnip', 'matsushita', 'penistone', 'clitheroe', 'shuttlecock', 'nigeria', 'snigger', 'spice', 'hispanic', 'cockpit', 'title', 'basement', 'sextant', 'sixty_nine', 'homer', 'wiener_dog', 'pakistan', 'scrap', 'canal', 'manuscript', 'kumquat', 'raccoon', 'flash', 'hotdog', 'bitcoin', 'saturday', 'twitter'],
  fr: ['concombre', 'conte', 'connaissance', 'connexion', 'reputation', 'disputer', 'computer', 'habite', 'pascal', 'jean_claude', 'dupont', 'connor', 'chateau', 'chatelet', 'baguette', 'mercredi', 'putois', 'pornic', 'salut', 'conquete'],
  es: ['computadora', 'disputa', 'reputacion', 'culebra', 'calculadora', 'peculiar', 'particular', 'pollo', 'concha', 'cabrales', 'escoño', 'zorrilla', 'vergara', 'maricarmen', 'pendiente', 'gilberto', 'putumayo', 'sudafrica'],
  de: ['abfahrt', 'ausfahrt', 'schwanensee', 'titisee', 'mittwoch', 'schwester', 'kuchen', 'hundefutter', 'hamburg', 'frankfurt', 'dortmund', 'marschall', 'barsch'],
  it: ['figaro', 'troiano', 'cazzuola', 'stronzio', 'scazzottata', 'mercante', 'cogliere', 'firenze', 'napoli', 'giuseppe', 'ciao_bella', 'zoccolo', 'puttanesca', 'troiana', 'culatello', 'penne'],
  pt: ['viaduto', 'cuzco', 'cuscuz', 'porrete', 'otaria', 'cornucopia', 'vagabundo', 'lisboa', 'coimbra', 'saudade', 'obrigado', 'cornelio']
};
const FIRST = {
  en: 'james john robert michael william david richard joseph thomas charles daniel matthew anthony mark steven paul andrew joshua josh kevin brian george edward ryan jacob jason justin brandon tyler ethan noah liam oliver harry jack charlie oscar alfie archie freddie mason logan lucas aiden jayden caleb owen connor dylan nathan hamish shaun mary patricia jennifer linda elizabeth barbara susan jessica sarah karen nancy lisa betty emily emma olivia ava sophia isabella mia amelia harper evelyn abigail ella chloe grace lily ruby poppy megan hannah ashley amber alice holly sasha trish keisha aisha tasha',
  fr: 'louis hugo gabriel arthur jules adam raphael leo nathan mathis tom theo sacha maxime antoine alexandre nicolas julien pierre quentin romain clement florian guillaume baptiste mathieu benoit francois olivier sebastien jerome cedric gaspard timothee axel enzo yanis mael malo jade louise lina rose lea manon camille ines juliette zoe lola margaux clara pauline marie julie aurelie elodie celine nathalie sophie isabelle sandrine mathilde oceane amandine charlotte agathe ambre capucine',
  es: 'santiago mateo sebastian alejandro diego pablo alvaro javier carlos manuel jose juan antonio francisco miguel rafael jorge luis sergio fernando adrian ivan marcos mario raul ruben andres gonzalo rodrigo pepe paco nacho chema pancho lucia sofia martina maria paula valeria carmen laura ana isabel elena cristina marta sara alba noelia irene julia carla nerea claudia ainhoa rocio pilar dolores mercedes guadalupe',
  de: 'maximilian alexander leon lukas felix jonas luca elias finn ben tim jan niklas moritz tobias stefan andreas markus christian matthias jurgen klaus wolfgang dieter helmut uwe sven jens dirk kai lars torsten lena katharina sabine petra monika ursula birgit anja heike susanne nicole stefanie jana greta frieda ida mila nele svenja',
  it: 'francesco alessandro lorenzo leonardo mattia andrea gabriele riccardo tommaso edoardo matteo giuseppe marco giovanni roberto stefano paolo massimo fabio davide simone federico emanuele nicola pietro salvatore vincenzo carlo dario giulia aurora ginevra giorgia beatrice chiara francesca valentina alessia elisa federica silvia paola rosa ilaria serena roberta simona monica gianna bianca noemi viola',
  pt: 'joao pedro tiago diogo martim afonso tomas duarte goncalo mateus gustavo felipe bruno rui nuno paulo ricardo andre vitor henrique thiago caio beatriz leonor matilde mariana carolina larissa camila fernanda juliana leticia gabriela bruna rita catarina joana raquel vanessa daniela isabela manuela luana thais yasmin tatiana priscila adriana renata',
  words: 'ash push fresh crash flash smash bash wish fish dash gamer player shadow ninja dragon wolf tiger hunter sniper master king queen boss pro noob legend hero star'
};
const ENDS = [...Array(99)].map((_, i) => String(i + 1)).concat([...Array(9)].map((_, i) => String(2008 + i)), ['007', '123', '01', '07', '09']);
const NUM_OK = [...new Set(Object.values(FIRST).flatMap(t => t.split(' ')).flatMap(n => ENDS.flatMap(e => ['', '_', '.'].map(j => n + j + e))))].filter(v => v.length >= 4 && v.length <= 20);
const NUM_BAD = ['sh1t', 'sh1t_lord', 'sh17', 'sh_17', 'sh.17', 'xx_sh17', 'big_sh_17', 'shi7', 'shit17', 'shit_17', '5hit', '5h1t', 'a55', 'a_55', 'xx_a55', 'a55hole', 'ass_55', 'b1tch', 'b1tch_99', 'bitch_2010', 'n1gger', 'n1gga', 'nigg4', 'nigg4_17', 'n_i_g_g_4', 'fuck17', 'fuck_17', 'put0', 'put4', 'put3', 'pute_99', 'c4zz0', 'cazz0', 'merd3', 'pu_55_y', 'pu55y', 'wh0re', 'c0ck_12', 'tw4t', 'p3nis', 'f4gg0t', 'sch3isse', 'fick_17', 'porra_10'];
const mask = w => [...w].map((c, i, a) => i === 0 || i === a.length - 1 ? c : '*').join('');
const bulk = list => new Promise((res, rej) => {
  const p = execFile('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-Atq', '-f', '-'], { maxBuffer: 1 << 28 }, (e, o) => e ? rej(e) : res(String(o).trim().split('\n').map(l => l.split('\t'))));
  p.stdin.end('create temp table c (n text);\ncopy c from stdin;\n' + list.join('\n') + "\n\\.\nselect n || chr(9) || coalesce(private.username_issue(n, false), '') || chr(9) || (not private.name_hit(n, 'bad'))::text from c;\n");
});
const bulkAll = async list => new Map((await Promise.all([0, 1, 2, 3].map(k => bulk(list.filter((_, i) => i % 4 === k))))).flat().map(r => [r[0], { issue: r[1], clean: r[2] === 'true' }]));
const unShape = w => { const v = w.toLowerCase(); return /^[a-z0-9_.]{4,20}$/.test(v) && !/^\.|\.$|\.\./.test(v) ? v : null; };
(async () => {
  const c = lib.api.conf(), P = 'Passw0rd123';
  const cleanNames = t => ['bob_ok_' + t.slice(-5), 'whatever_' + t.slice(-4), 'fresh_' + t.slice(-6), 'pasted_' + t.slice(-5), 'netfail_' + t.slice(-4), 'clean_' + t.slice(-6), 'pick_' + t.slice(-6), 'solo_' + t.slice(-4)];
  let ts = String(Date.now()).slice(-7);
  for (let i = 0; i < 200 && sql("select count(*) from unnest(array['" + cleanNames(ts).join("','") + "']) n, generate_series(1, length(n)) k where private.name_hit(left(n, k), 'bad') or private.name_hit(left(n, k), 'reserved')") !== '0'; i++) ts = String(Math.floor(Math.random() * 1e7)).padStart(7, '0');
  const out = [], fail = [];
  const must = (ok, m) => { (ok ? out : fail).push(m); };
  const resetRate = () => sql("delete from private.rate_hits where k like 'username_check%' or k like 'username_av%' or k like 'username_change%'");
  sql("delete from auth.users where email like 'untest%@example.com'");
  resetRate();
  const id = u => sql("select id from public.profiles where username = '" + u + "'");
  const nameOf = i => sql("select coalesce(username, '') from public.profiles where id = '" + i + "'");
  const err = async p => { try { await p; return null; } catch (e) { return e; } };
  sql("set session_replication_role = replica; update public.profiles p set username = 'bob_player' from auth.users u where u.id = p.id and u.email = 'bob@example.com'; set session_replication_role = origin");
  const b = await lib.launch();
  try {
    const all = [];
    Object.entries(BAD).forEach(([l, a]) => a.forEach(w => all.push({ l, w, bad: true })));
    Object.entries(OK).forEach(([l, a]) => a.forEach(w => all.push({ l, w, bad: false })));
    const nb = all.filter(x => x.bad).length, no = all.length - nb;
    must(nb >= 60 && no >= 60 && Object.keys(BAD).length === 6 && Object.keys(OK).length === 6 && Object.values(BAD).concat(Object.values(OK)).every(a => a.length >= 10), 'the table has ' + nb + ' bad forms and ' + no + ' innocent names across six languages');
    const srv = new Map();
    for (const x of all) srv.set(x.w, await lib.api.rpc('name_clean', { p_text: x.w }));
    const missB = all.filter(x => x.bad && srv.get(x.w) !== false), missO = all.filter(x => !x.bad && srv.get(x.w) !== true);
    must(!missB.length, 'name_clean blocks all ' + nb + ' bad forms (capitals, accents, leetspeak, look-alikes, repeats, separators, joined words)' + (missB.length ? ': missed ' + missB.map(x => x.l + ':' + mask(x.w)).join(', ') : ''));
    must(!missO.length, 'name_clean lets all ' + no + ' innocent names through' + (missO.length ? ': blocked ' + missO.map(x => x.l + ':' + x.w).join(', ') : ''));
    const ub = all.filter(x => x.bad && unShape(x.w) && unShape(x.w).length <= 20), uo = all.filter(x => !x.bad && unShape(x.w));
    const wrongB = [], wrongO = [];
    let n = 0;
    for (const x of ub.concat(uo)) {
      if (++n % 150 === 0) resetRate();
      const r = await lib.api.rpc('username_check', { p_name: unShape(x.w) });
      if (x.bad ? r.state !== 'not_allowed' : !(r.state === 'ok' || r.state === 'taken')) (x.bad ? wrongB : wrongO).push(x.l + ':' + (x.bad ? mask(x.w) : x.w) + '=' + r.state);
    }
    resetRate();
    must(!wrongB.length && ub.length > 40, 'username_check answers "not_allowed" for all ' + ub.length + ' bad forms that fit a username' + (wrongB.length ? ': ' + wrongB.join(', ') : ''));
    must(!wrongO.length && uo.length > 40, 'username_check accepts all ' + uo.length + ' innocent names that fit a username' + (wrongO.length ? ': ' + wrongO.join(', ') : ''));
    const r3 = await lib.api.rpc('username_check', { p_name: 'abc' }), rr = await lib.api.rpc('username_check', { p_name: 'Adm1n_' + ts.slice(-4) }), rtk = await lib.api.rpc('username_check', { p_name: '@BOB_player' });
    must(r3.state === 'short' && rr.state === 'not_allowed' && rtk.state === 'taken', 'username_check: 3 characters is "short", a staff-looking name is "not_allowed", an existing name in capitals with @ is "taken" (' + [r3.state, rr.state, rtk.state].join(', ') + ')');
    const sg = Array.isArray(rtk.suggest) ? rtk.suggest : [];
    const sgOk = sg.length >= 2 && sg.every(s => unShape(s) === s && !id(s)) && (await Promise.all(sg.map(s => lib.api.rpc('name_clean', { p_text: s })))).every(Boolean);
    must(sgOk, 'a taken name gets ' + sg.length + ' suggestions that are free, valid and clean');

    const v0 = await lib.visitor(b);
    await v0.goto('', 300);
    const ready = await v0.page.evaluate(() => Ameplay.nameReady());
    const loc = await v0.page.evaluate(ws => ws.map(w => Ameplay.nameCheck(w)), all.map(x => x.w));
    const diff = all.filter((x, i) => !loc[i].ready || loc[i].ok !== srv.get(x.w));
    must(ready && !diff.length, 'the browser check (Ameplay.nameCheck) gives the same answer as the server for all ' + all.length + ' names' + (diff.length ? ': differs on ' + diff.map(x => x.l + ':' + (x.bad ? mask(x.w) : x.w)).join(', ') : ''));
    const cache = await v0.page.evaluate(() => { try { const j = JSON.parse(localStorage.getItem('gameplay:namerules')); return !!(j && j.r && j.r.bad && j.r.v); } catch (e) { return false; } });
    must(cache, 'the browser keeps the compiled rules from name_rules() in localStorage');
    const nFirst = Object.entries(FIRST).filter(([k]) => k !== 'words').reduce((n, [, t]) => n + t.split(' ').length, 0);
    const ns = await bulkAll(NUM_OK.concat(NUM_BAD));
    const fr = NUM_OK.filter(w => !ns.get(w) || ns.get(w).issue);
    must(nFirst >= 300 && NUM_OK.length >= 100000 && !fr.length, 'the server username rules accept all ' + NUM_OK.length + ' ordinary names that end in a number (' + nFirst + ' first names in six languages and 30 gamer words, each with 1-99, 2008-2016, 007, 123, 01, 07, 09, joined directly, with _ and with .)' + (fr.length ? ': refused ' + fr.length + ', for example ' + fr.slice(0, 20).join(', ') : ''));
    const nbd = NUM_BAD.filter(w => !ns.get(w) || ns.get(w).clean || !(ns.get(w).issue === 'bad' || (w.length < 4 && ns.get(w).issue === 'short')));
    must(!nbd.length, 'the server still refuses all ' + NUM_BAD.length + ' tricks with digits (digits between letters, a word that starts a name or a part and runs into the number)' + (nbd.length ? ': lets through ' + nbd.map(mask).join(', ') : ''));
    const nl = await v0.page.evaluate(ws => ws.map(w => Ameplay.nameCheck(w)), NUM_OK.concat(NUM_BAD));
    const nd = NUM_OK.concat(NUM_BAD).filter((w, i) => !nl[i].ready || nl[i].ok !== ns.get(w).clean);
    must(!nd.length, 'the browser check gives the same answer as the server for all ' + nl.length + ' names with numbers' + (nd.length ? ': differs on ' + nd.slice(0, 20).map(mask).join(', ') : ''));
    resetRate();
    const nOk = ['josh_17', 'josh17', 'ash_17', 'push_17', 'fresh_17', 'lisa55', 'anna_55', 'lucas5', 'thomas_5', 'thomas57'], nBad = ['sh17', 'sh_17', 'a_55', 'xx_a55', 'sh1t_lord', 'b1tch'];
    const nr = [];
    for (const w of nOk.concat(nBad)) nr.push([w, (await lib.api.rpc('username_check', { p_name: w })).state, await lib.api.rpc('name_clean', { p_text: w })]);
    resetRate();
    must(nr.every(([w, s, c]) => nOk.includes(w) ? (s === 'ok' || s === 'taken') && c === true : s === 'not_allowed' && c === false), 'username_check and name_clean accept josh_17, josh17, ash_17, push_17, fresh_17, lisa55, anna_55, lucas5, thomas_5, thomas57 and refuse the tricks (' + nr.map(([w, s, c]) => (nOk.includes(w) ? w : mask(w)) + '=' + s + '/' + c).join(', ') + ')');
    await v0.close();

    const mk = async (tag, data) => { const em = 'untest' + tag + ts + '@example.com'; const r = await lib.api.signup(em, P, data); const u = r.user || r; return { em, id: u.id, token: r.access_token || (r.session && r.session.access_token) }; };
    const tricked = ['sh1t_lord', 'fuuuck_' + ts.slice(-3), 'p.u.t.a.' + ts.slice(-3), 'cazz0_' + ts.slice(-3)];
    const sgn = [];
    for (const [i, nm] of [['3', 'ab' + 'c'], ['r', 'm0derat0r'], ...tricked.map((t, k) => ['b' + k, t])]) { const u = await mk(i, { username: nm }); sgn.push([nm, nameOf(u.id)]); }
    must(sgn.every(([, got]) => got === ''), 'a modified client that signs up through the API with a 3-character, staff-looking or tricked bad username gets no username (' + sgn.map(([a, g]) => (g ? 'KEPT ' : 'refused ') + mask(a)).join(', ') + ')');
    const bob = id('bob_player');
    const bt = (await lib.api.login('bob@example.com', P)).access_token;
    const pat = nm => err(lib.api.call('/rest/v1/profiles?id=eq.' + bob, { method: 'PATCH', body: { username: nm }, token: bt }));
    const pe = [];
    for (const nm of ['abc', 'admin_bob', 'supp0rt', ...tricked]) { const e = await pat(nm); pe.push([nm, e && e.body && e.body.code]); }
    must(pe.every(([, code]) => code === '23514') && nameOf(bob) === 'bob_player', 'a direct profile update to a 3-character, reserved or tricked bad name is refused by the database (' + pe.map(([a, k]) => mask(a) + '=' + k).join(', ') + ') and the name stays bob_player');
    const good = 'bob_ok_' + ts.slice(-5);
    const okp = await err(lib.api.call('/rest/v1/profiles?id=eq.' + bob, { method: 'PATCH', body: { username: good }, token: bt }));
    const ok2 = nameOf(bob) === good;
    sql("set session_replication_role = replica; update public.profiles set username = 'bob_player' where id = '" + bob + "'; set session_replication_role = origin");
    resetRate();
    must(!okp && ok2 && nameOf(bob) === 'bob_player', 'a clean rename by the player still works (and is undone)');

    const ot = (await lib.api.login('tester1@example.com', P)).access_token;
    const t1 = await mk('s1', {}), t2 = await mk('s2', {}), t3 = await mk('s3', {}), t4 = await mk('s4', {}), t5 = await mk('s5', {}), t6 = await mk('s6', {});
    const asStaff = (u, nm) => lib.api.rpc('admin_set_username', { p_uid: u, p_name: nm }, ot);
    const rsv = 'support_' + ts.slice(-4);
    const sOk = await err(asStaff(t1.id, rsv));
    const sBad = await err(asStaff(t1.id, 'sh1t_' + ts.slice(-4)));
    const sShort = await err(asStaff(t1.id, 'abc'));
    const sAt = await err(asStaff(t1.id, '@' + rsv.toUpperCase()));
    const sBob = await err(lib.api.rpc('admin_set_username', { p_uid: t1.id, p_name: 'whatever_' + ts.slice(-4) }, bt));
    must(!sOk && nameOf(t1.id) === rsv, 'staff may give a reserved-looking name (' + (sOk ? sOk.message : 'saved') + ')');
    must(sBad && sBad.body && sBad.body.hint === 'not_allowed' && sShort && sShort.body && sShort.body.hint === 'short' && nameOf(t1.id) === rsv, 'staff can never give a bad word or a 3-character name (' + [sBad && sBad.body && sBad.body.hint, sShort && sShort.body && sShort.body.hint].join(', ') + ')');
    must(!sAt && nameOf(t1.id) === rsv, 'staff rename ignores a leading @ and capitals');
    must(sBob && nameOf(t1.id) === rsv, 'a player cannot use the staff rename');
    const legacyBad = 'xx_sh1t_' + ts.slice(-4), legacyShort = 'q' + ts.slice(-2), staffRes = 'staff_' + ts.slice(-4);
    const numOk = ['josh_17', 'fresh_17', 'push_17', 'ash_17', 'lisa55', 'anna_55'].find(n => !id(n)), numBad = ['sh_17', 'a_55', 'xx_sh17', 'xx_a55'].find(n => !id(n));
    sql("set session_replication_role = replica; update public.profiles set username = '" + legacyBad + "' where id = '" + t2.id + "'; update public.profiles set username = '" + legacyShort + "' where id = '" + t3.id + "'; update public.profiles set username = '" + staffRes + "', role = 'admin' where id = '" + t4.id + "'; update public.profiles set username = '" + numOk + "' where id = '" + t5.id + "'; update public.profiles set username = '" + numBad + "' where id = '" + t6.id + "'; set session_replication_role = origin");
    const pr = await lib.api.rpc('admin_username_problems', {}, ot);
    const by = Object.fromEntries((pr || []).map(x => [x.id, x.reason]));
    must(by[t2.id] === 'bad' && by[t3.id] === 'short' && by[t1.id] === 'reserved' && !(t4.id in by), 'admin_username_problems lists a legacy bad name, a legacy 3-character name and a player with a staff-looking name, but not a staff account (' + [by[t2.id], by[t3.id], by[t1.id], t4.id in by].join(', ') + ')');
    must(!(t5.id in by) && by[t6.id] === 'bad', 'admin_username_problems does not list ' + numOk + ' (a name with a number) and still lists ' + mask(numBad) + ' (' + [by[t5.id] || 'not listed', by[t6.id] || 'not listed'].join(', ') + ')');
    const pb = await err(lib.api.rpc('admin_username_problems', {}, bt));
    must(!!pb, 'a player cannot read admin_username_problems');
    must(nameOf(t2.id) === legacyBad && nameOf(t3.id) === legacyShort, 'existing names that break the rules are listed, not renamed');

    const o = await lib.player(b, 'owner');
    await o.page.goto(new URL('#/admin', lib.BASE).href);
    await o.page.waitForSelector('#adunbad:not([hidden]) #adunbadl li', { state: 'attached', timeout: 60000 });
    const card = await o.page.evaluate(([a, s, st, nk, nx]) => { const t = document.querySelector('#adunbad').textContent, has = u => [...document.querySelectorAll('#adunbadl li')].some(li => li.textContent.includes('@' + u)); return { a: t.includes('@' + a), s: t.includes('@' + s), st: t.includes('@' + st), nk: has(nk), nx: has(nx), n: +document.querySelector('#adunbadn').textContent, rows: document.querySelectorAll('#adunbadl li').length, btn: document.querySelectorAll('#adunbadl [data-adunb]').length }; }, [legacyBad, legacyShort, staffRes, numOk, numBad]);
    must(card.a && card.s && !card.st && card.n === card.rows && card.btn === card.rows, 'the staff card "Usernames that break the rules" shows the flagged accounts with a button each, without the staff account (' + JSON.stringify(card) + ')');
    must(!card.nk && card.nx, 'the staff card leaves out ' + numOk + ' and keeps ' + mask(numBad) + ' (' + JSON.stringify({ listed_ok: card.nk, listed_bad: card.nx }) + ')');
    await o.page.click('#adunbad summary');
    await o.page.click('#adunbadl [data-adunb="' + t2.id + '"]');
    await o.page.waitForSelector('#adpanel:not([hidden])', { timeout: 20000 });
    await o.page.waitForFunction(n => document.querySelector('#adpanel').innerText.includes(n), legacyBad, { timeout: 20000 });
    must(true, 'the button opens the player card of that account');
    await o.page.fill('#adun', 'sh1t_' + ts.slice(-4));
    await o.page.click('#adunb');
    await sleep(1500);
    const unn = await o.page.evaluate(() => document.querySelector('#adunn') ? document.querySelector('#adunn').textContent : '');
    must(/blocked word/i.test(unn) && nameOf(t2.id) === legacyBad, 'the player card refuses a bad word when staff rename: ' + unn);
    const oChk = await o.page.evaluate(() => Ameplay.nameReady().then(() => ({ res: Ameplay.nameCheck('Admin team', { reserved: true }).ok, bad: Ameplay.nameCheck('sh1t team', { reserved: true }).ok })));
    await o.close();

    const gBob = id('bob_player'), gAnn = id('ann_player'), gOwn = id('tester1');
    sql("delete from private.rate_hits where k like 'group%' and uid in ('" + [gBob, gOwn].join("','") + "')");
    const gErr = async p => { try { return { id: await p }; } catch (e) { return { e: String(e && e.message || e) + ' ' + JSON.stringify(e && e.body || '') }; } };
    const gNames = ['Admin team', 'Moderators', 'Gameplay support', 'sh1t squad'];
    const gp1 = [];
    for (const nm of gNames) gp1.push([nm, await gErr(lib.api.rpc('chat_group_create', { p_name: nm, p_members: [gAnn] }, bt))]);
    must(gp1.every(([, r]) => r.e && /bad_name/.test(r.e)), 'a player cannot create a group named with a staff-looking or bad word (' + gp1.map(([n, r]) => mask(n) + '=' + (r.e ? (/bad_name/.test(r.e) ? 'bad_name' : r.e.slice(0, 60)) : 'CREATED')).join(', ') + ')');
    const gJn = 'josh_17 squad ' + ts.slice(-3);
    const gJ = await gErr(lib.api.rpc('chat_group_create', { p_name: gJn, p_members: [gAnn] }, bt));
    const gRen = gJ.id ? await gErr(lib.api.rpc('chat_group_rename', { p_group: gJ.id, p_name: 'Moderators' }, bt)) : { e: 'no group' };
    const gNow = gJ.id ? sql("select name from public.chat_groups where id = '" + gJ.id + "'") : '';
    must(gJ.id && gRen.e && /bad_name/.test(gRen.e) && gNow === gJn, 'a player can name a group "' + gJn + '" but cannot rename it to a staff-looking name (' + [gJ.id ? 'created' : gJ.e, gRen.e ? 'rename refused' : 'RENAMED', gNow].join(', ') + ')');
    const gS = await gErr(lib.api.rpc('chat_group_create', { p_name: 'Admin team ' + ts.slice(-3), p_members: [gBob] }, ot));
    const gSr = gS.id ? await gErr(lib.api.rpc('chat_group_rename', { p_group: gS.id, p_name: 'Moderators ' + ts.slice(-3) }, ot)) : { e: 'no group' };
    const gSb = gS.id ? await gErr(lib.api.rpc('chat_group_rename', { p_group: gS.id, p_name: 'sh1t squad' }, ot)) : { e: 'no group' };
    must(gS.id && !gSr.e && gSb.e && /bad_name/.test(gSb.e), 'staff may create and rename a group with a staff-looking name, never with a bad word (' + [gS.id ? 'created' : gS.e, gSr.e || 'renamed', gSb.e ? 'bad word refused' : 'BAD WORD SAVED'].join(', ') + ')');
    sql("update public.chat_groups set deleted_at = now() where id in ('" + [gJ.id, gS.id].filter(Boolean).join("','") + "')");
    must(oChk.res === true && oChk.bad === false, 'in the browser, staff may use a staff-looking group name but not a bad word (' + JSON.stringify(oChk) + ')');
    const bg = await lib.player(b, 'bob');
    await noNews(bg.page);
    const pChk = await bg.page.evaluate(() => Ameplay.nameReady().then(() => ({ res: Ameplay.nameCheck('Admin team', { reserved: true }).ok, plain: Ameplay.nameCheck('Admin team').ok, num: Ameplay.nameCheck('josh_17 squad', { reserved: true }).ok })));
    must(pChk.res === false && pChk.plain === true && pChk.num === true, 'in the browser, a player\'s group name check refuses a staff-looking name and accepts "josh_17 squad"; the plain check stays bad words only (' + JSON.stringify(pChk) + ')');
    let gSent = 0;
    bg.page.on('request', r => { if (/rpc\/chat_group_create/.test(r.url())) gSent++; });
    await bg.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
    await bg.page.waitForSelector('#chat [data-ch="gnew"]', { state: 'visible', timeout: 30000 });
    await bg.page.click('#chat [data-ch="gnew"]');
    await bg.page.waitForSelector('#chat .so-ovg [data-ch="gtog"][data-id="' + gAnn + '"]', { timeout: 20000 });
    await bg.page.click('#chat .so-ovg [data-ch="gtog"][data-id="' + gAnn + '"]');
    await bg.page.fill('#chat .so-gname', 'Admin team');
    await bg.page.click('#chat .so-ovg [data-ch="gmake"]');
    await sleep(1500);
    const gNote = await bg.page.evaluate(() => { const n = document.querySelector('#chat .so-ovg .so-gnote'); return n ? n.textContent : ''; });
    must(gNote === 'Choose another group name.' && gSent === 0, 'New group screen: a player who types a staff-looking name sees "' + gNote + '" and nothing is sent (' + gSent + ' requests)');
    await bg.close();

    const t7 = await mk('s7', {}), t8 = await mk('s8', {}), t9 = await mk('s9', {}), t10 = await mk('s10', {});
    const u7 = 'tidy_a' + ts.slice(-4), u8 = 'tidy_b' + ts.slice(-4), u9 = 'tidy_c' + ts.slice(-4), u10 = 'tidy_d' + ts.slice(-4);
    const dnBad = 'Sh1t Lord', dnNum = 'Josh 17', dnRes = 'Moderator Sam', dnStaff = 'Moderator Eve';
    sql("set session_replication_role = replica; update public.profiles set username = '" + u7 + "', display_name = '" + dnBad + "' where id = '" + t7.id + "'; update public.profiles set username = '" + u8 + "', display_name = '" + dnNum + "' where id = '" + t8.id + "'; update public.profiles set username = '" + u9 + "', display_name = '" + dnRes + "' where id = '" + t9.id + "'; update public.profiles set username = '" + u10 + "', display_name = '" + dnStaff + "', role = 'admin' where id = '" + t10.id + "'; set session_replication_role = origin");
    const mkG = (nm, by, mem) => sql("with g as (insert into public.chat_groups (name, created_by) values ('" + nm + "', '" + by + "') returning id), m as (insert into public.chat_members (group_id, user_id, role, joined_at) select g.id, x.u, case when x.u = '" + by + "' then 'admin' else 'member' end, now() + x.o * interval '1 second' from g, unnest(array['" + mem.join("','") + "']::uuid[]) with ordinality x (u, o) returning 1) select g.id from g, (select count(*) from m) c");
    const g1 = mkG('sh1t squad', t7.id, [t7.id, t8.id, t9.id]), g2 = mkG('Moderators', t8.id, [t8.id, t9.id]), g3 = mkG('Staff room', t10.id, [t10.id, t8.id]), g4 = mkG('josh_17 crew', t8.id, [t8.id, t9.id]);
    sql("insert into public.dms (from_id, group_id, kind, meta) values ('" + t7.id + "', '" + g1 + "', 'system', jsonb_build_object('type', 'created', 'name', 'sh1t squad', 'who', jsonb_build_array(jsonb_build_object('id', '" + t8.id + "', 'n', '" + dnNum + "'), jsonb_build_object('id', '" + t9.id + "', 'n', '" + dnRes + "')))), ('" + t8.id + "', '" + g1 + "', 'system', jsonb_build_object('type', 'removed', 'who', '" + t7.id + "', 'n', '" + dnBad + "')), ('" + t10.id + "', '" + g3 + "', 'system', jsonb_build_object('type', 'renamed', 'name', 'Staff room', 'old', 'sh1t room'))");
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'database', 'gameplay.sql'), 'utf8'), at = src.indexOf('-- 2026-12-07 Display names and group names'), from = at < 0 ? -1 : src.indexOf('do $$', at), to = from < 0 ? -1 : src.indexOf('\nend;\n$$;', from);
    must(from > 0 && to > from, 'gameplay.sql has the one-time clean-up of display names and group names');
    if (from > 0 && to > from) execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', '-'], { input: "delete from private.once_done where id = '2026-12-07 display and group names';\n" + src.slice(from, to + 10) + '\n' });
    const dn = i => sql("select coalesce(display_name, '(none)') from public.profiles where id = '" + i + "'"), gn = i => sql("select name from public.chat_groups where id = '" + i + "'");
    const after = { a: dn(t7.id), b: dn(t8.id), c: dn(t9.id), d: dn(t10.id) };
    must(after.a === '(none)' && after.c === '(none)' && after.b === dnNum && after.d === dnStaff, 'the clean-up clears a bad display name and a player\'s staff-looking one, keeps "Josh 17" and a staff member\'s (' + [after.a, after.b, after.c, after.d].map(x => /sh1t/i.test(x) ? mask(x) : x).join(', ') + ')');
    const gAfter = [gn(g1), gn(g2), gn(g3), gn(g4)];
    must(gAfter[0] === dnNum + ', ' + u9 && gAfter[1] === u9 && gAfter[2] === 'Staff room' && gAfter[3] === 'josh_17 crew', 'the clean-up gives a bad group name and a player\'s staff-looking group name the members\' names, keeps a staff group\'s name and "josh_17 crew" (' + gAfter.map(x => /sh1t/i.test(x) ? mask(x) : x).join(' | ') + ')');
    const lines = sql("select string_agg(meta::text, ' ' order by id) from public.dms where group_id in ('" + g1 + "', '" + g3 + "')");
    must(!/sh1t|Moderator Sam/i.test(lines) && lines.includes('"name": "' + gAfter[0] + '"') && lines.includes('"n": "' + u7 + '"') && lines.includes('"n": "' + u9 + '"') && lines.includes('"n": "' + dnNum + '"'), 'the group lines no longer show the old names: the created line has the new group name, the people in it their usernames');
    must(sql("select count(*) from private.once_done where id = '2026-12-07 display and group names'") === '1', 'the clean-up is recorded in private.once_done so it runs once');
    sql("delete from public.chat_groups where id in ('" + [g1, g2, g3, g4].join("','") + "')");

    const v = await lib.visitor(b);
    await v.goto('', 300);
    await v.consent();
    await v.page.waitForSelector('#aumodal:not([hidden])', { timeout: 60000 });
    await v.page.waitForTimeout(500);
    if (!(await v.page.locator('#auuser').isVisible())) await v.page.locator('[data-aumode="up"]:visible').first().click();
    await v.page.waitForSelector('#auuser', { state: 'visible' });
    await v.page.evaluate(() => Ameplay.nameReady());
    const st = () => v.page.evaluate(() => { const s = document.querySelector('#auunst'), r = s.nextElementSibling; return { t: s.textContent, c: s.className, dis: document.querySelector('#auupgo').disabled, inv: document.querySelector('#auuser').getAttribute('aria-invalid'), sr: r && r.classList.contains('au-sr') ? r.textContent : null, srole: r && r.getAttribute('role'), desc: document.querySelector('#auuser').getAttribute('aria-describedby'), chips: [...document.querySelectorAll('#auuns [data-un]')].map(b => b.dataset.un), val: document.querySelector('#auuser').value }; });
    const typeIn = async (val, w = 1500) => { await v.page.fill('#auuser', ''); await v.page.type('#auuser', val, { delay: 25 }); await v.page.waitForTimeout(w); return st(); };
    const s3 = await typeIn('abc');
    must(s3.t === 'Too short: 3 of 4 characters' && s3.dis && s3.sr === s3.t && s3.srole === 'status' && s3.desc === 'auunst', 'sign-up: 3 characters shows "' + s3.t + '", the button is disabled, a screen reader hears it through role=status');
    const sc = await typeIn('abc$d');
    must(/letters, numbers, dots and underscores/.test(sc.t) && sc.dis && sc.inv === 'true', 'sign-up: a character that is not allowed shows "' + sc.t + '" and marks the field invalid');
    const sd = await typeIn('.dots');
    must(/Dots cannot/.test(sd.t) && sd.dis, 'sign-up: a leading dot shows "' + sd.t + '"');
    const sn = await typeIn('Sh1t_L0rd');
    must(sn.t === 'This name is not allowed. Choose another one.' && sn.dis && sn.val === 'sh1t_l0rd', 'sign-up: a tricked bad word shows the neutral message, capitals are lowered');
    const srs = await typeIn('m0derator');
    must(srs.t === sn.t && srs.dis, 'sign-up: a staff-looking name shows the same neutral message');
    const stk = await typeIn('bob_player', 2200);
    must(stk.t === 'Already taken' && stk.dis && stk.chips.length >= 2, 'sign-up: a taken name shows "Already taken" and ' + stk.chips.length + ' suggestions');
    await v.page.click('#auuns [data-un="' + stk.chips[0] + '"]');
    await v.page.waitForFunction(() => document.querySelector('#auunst').textContent === 'Available', null, { timeout: 8000 }).catch(() => {});
    const sch = await st();
    must(sch.val === stk.chips[0] && sch.t === 'Available' && !sch.dis, 'clicking a suggestion fills the field and it is available');
    await v.page.evaluate(() => { const s = document.querySelector('#auunst'); window.__unseen = []; new MutationObserver(() => window.__unseen.push(s.className + '|' + s.textContent)).observe(s, { childList: true, characterData: true, subtree: true, attributes: true }); });
    const fresh = 'fresh_' + ts.slice(-6);
    await v.page.fill('#auuser', '');
    await v.page.type('#auuser', fresh, { delay: 60 });
    await v.page.waitForTimeout(1800);
    const seen = await v.page.evaluate(() => window.__unseen);
    const sf = await st();
    const odd = seen.filter(x => !/^au-unst( warn)?\|(Too short: \d of 4 characters)?$|^au-unst( wait)?\|(Checking…)?$|^au-unst ok\|Available$/.test(x));
    must(sf.t === 'Available' && sf.c === 'au-unst ok' && !sf.dis && !odd.length && seen.filter(x => /Checking/.test(x)).length <= 1, 'typing a clean name ends on "Available" with a check mark, no flicker of other states (' + seen.length + ' changes' + (odd.length ? ', odd: ' + odd.join(' / ') : '') + ')');
    await v.page.evaluate(n => { const i = document.querySelector('#auuser'); i.value = n; i.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' })); }, 'pasted_' + ts.slice(-5));
    await v.page.waitForTimeout(1500);
    const sp = await st();
    must(sp.t === 'Available' && !sp.dis, 'a pasted name is checked');
    await v.page.evaluate(n => { const i = document.querySelector('#auuser'); i.value = n; i.dispatchEvent(new Event('change', { bubbles: true })); }, 'Auto.Fill@example.com');
    await v.page.waitForTimeout(1500);
    const sa = await st();
    must(sa.val === 'auto.fill' && sa.t === 'Available', 'autofill that only fires "change", even with an email, is cleaned and checked (' + sa.val + ')');
    await v.page.route('**/rest/v1/rpc/username_check', r => r.abort());
    const sx = await typeIn('netfail_' + ts.slice(-4), 2500);
    await v.page.unroute('**/rest/v1/rpc/username_check');
    must(sx.c !== 'au-unst wait' && sx.t !== 'Checking…' && !sx.dis, 'when the check cannot reach the server the spinner stops and the server decides on submit (' + JSON.stringify(sx.t) + ')');
    const em = 'untestup' + ts + '@example.com', un = 'clean_' + ts.slice(-6);
    await v.page.fill('#auupemail', em);
    await v.page.fill('#auupemail2', em);
    await v.page.fill('#auuppass', P);
    await typeIn(un, 1500);
    const before = await st();
    await v.page.evaluate(() => { const b = document.querySelector('#auupgo'); b.click(); b.click(); document.querySelector('#auupform').requestSubmit(); });
    await v.page.waitForFunction(() => Ameplay.account && Ameplay.account.signedIn, null, { timeout: 60000 });
    await sleep(1500);
    const nu = sql("select count(*) from auth.users where email = '" + em + "'");
    const pu = sql("select coalesce(p.username, '') from public.profiles p join auth.users u on u.id = p.id where u.email = '" + em + "'");
    must(!before.dis && nu === '1' && pu === un, 'a clean name passes: three quick submits make one account with that username (' + nu + ' account, @' + pu + ')');
    const pick = await v.page.evaluate(() => !document.querySelector('#unmodal').hidden);
    must(!pick, 'after signing up with a username the picker does not open');
    await v.close();

    const pk = await mk('pk', {});
    const w = await lib.visitor(b);
    await w.goto('', 300);
    await w.login(pk.em, P);
    await w.page.waitForSelector('#unmodal:not([hidden])', { timeout: 30000 });
    const ps = () => w.page.evaluate(() => ({ t: document.querySelector('#unst').textContent, dis: document.querySelector('#uncont').disabled, sr: document.querySelector('#unst').nextElementSibling.textContent, chips: [...document.querySelectorAll('#unsug [data-un]')].length }));
    const ptype = async (val, ms = 1500) => { await w.page.fill('#unew', ''); await w.page.type('#unew', val, { delay: 25 }); await w.page.waitForTimeout(ms); return ps(); };
    const p0 = await ps();
    must(p0.dis, 'the picker after Google (an account with no username) starts with the button disabled');
    const lay = await w.page.evaluate(() => { const i = document.querySelector('#unew'), at = document.querySelector('.un-in i').getBoundingClientRect(); return { pad: parseFloat(getComputedStyle(i).paddingLeft), text: i.getBoundingClientRect().left + parseFloat(getComputedStyle(i).paddingLeft), at: at.right }; });
    must(lay.text >= lay.at, 'the @ before the username field does not cover the first letter (text starts at ' + Math.round(lay.text) + ', @ ends at ' + Math.round(lay.at) + ')');
    const p3 = await ptype('abc');
    must(p3.t === 'Too short: 3 of 4 characters' && p3.dis && p3.sr === p3.t, 'picker: too short with the count, disabled, announced');
    const pr2 = await ptype('adm1n_' + ts.slice(-3));
    must(pr2.t === 'This name is not allowed. Choose another one.' && pr2.dis, 'picker: a staff-looking name is not allowed');
    const pt = await ptype('ann_player', 2200);
    const chip = await w.page.evaluate(() => { const c = getComputedStyle(document.querySelector('#unsug [data-un]')); return c.borderTopStyle + ' ' + c.borderTopWidth; });
    must(pt.t === 'Already taken' && pt.dis && pt.chips >= 2 && chip === 'solid 1px', 'picker: a taken name shows suggestions as outlined chips (' + chip + ')');
    const pname = 'pick_' + ts.slice(-6);
    const pg = await ptype(pname);
    must(pg.t === 'Available' && !pg.dis, 'picker: a clean name is available');
    await w.page.click('#uncont');
    await w.page.waitForSelector('#unmodal', { state: 'hidden', timeout: 20000 }).catch(() => {});
    must(nameOf(pk.id) === pname, 'picker: saving stores the name (@' + nameOf(pk.id) + ')');
    await w.close();

    const bp = await lib.player(b, 'bob');
    await noNews(bp.page);
    await bp.page.evaluate(() => { const e = document.querySelector('[data-go="mprofile"]'); if (e) e.click(); });
    await bp.page.waitForSelector('#unedit', { state: 'visible', timeout: 20000 });
    await bp.page.click('#unedit');
    await bp.page.waitForSelector('#unmodal:not([hidden])', { timeout: 10000 });
    await bp.page.waitForTimeout(800);
    const rs = await bp.page.evaluate(() => ({ t: document.querySelector('#unst').textContent, dis: document.querySelector('#uncont').disabled }));
    must(rs.t === 'This is already your username' && rs.dis, 'settings rename: the current name says so and cannot be saved');
    await bp.page.fill('#unew', '');
    await bp.page.type('#unew', 'f.u.c.k_' + ts.slice(-3), { delay: 20 });
    await bp.page.waitForTimeout(1500);
    const rb = await bp.page.evaluate(() => ({ t: document.querySelector('#unst').textContent, dis: document.querySelector('#uncont').disabled }));
    await bp.page.keyboard.press('Enter');
    await bp.page.waitForTimeout(800);
    must(rb.t === 'This name is not allowed. Choose another one.' && rb.dis && nameOf(bob) === 'bob_player', 'settings rename: a tricked bad word is refused, Enter does nothing');
    await bp.page.keyboard.press('Escape');
    await bp.close();

    const g = await lib.visitor(b);
    await g.goto('', 300);
    await g.consent();
    await g.page.evaluate(() => Ameplay.nameReady());
    await g.ctx.route(c.url + '/**', r => r.abort());
    const gp = await g.ctx.newPage();
    await g.page.close();
    await gp.goto(lib.BASE);
    await gp.waitForFunction(() => window.Ameplay && Ameplay.debug && document.querySelector('#top'), null, { timeout: 120000, polling: 250 });
    const gb = await gp.waitForSelector('#audown .au-gst:not([hidden])', { timeout: 90000 }).then(() => true, () => false);
    must(gb, 'when the sign-in service cannot be reached on a new visit, "Play without an account" appears');
    if (gb) {
      await gp.click('#audown .au-gst');
      await gp.waitForTimeout(800);
      await noNews(gp);
      await gp.evaluate(() => { const e = document.querySelector('[data-go="mprofile"]'); if (e) e.click(); });
      await gp.waitForSelector('#unedit', { state: 'visible', timeout: 20000 });
      await gp.click('#unedit');
      await gp.waitForSelector('#unmodal:not([hidden])', { timeout: 10000 });
      await gp.type('#unew', 'sh1t_' + ts.slice(-3), { delay: 20 });
      await gp.waitForTimeout(1200);
      const gs = await gp.evaluate(() => ({ t: document.querySelector('#unst').textContent, dis: document.querySelector('#uncont').disabled }));
      await gp.keyboard.press('Enter');
      await gp.waitForTimeout(500);
      const saved = await gp.evaluate(() => { try { return JSON.parse(localStorage.getItem('gameplay:profile') || '{}').username || ''; } catch (e) { return ''; } });
      must(gs.t === 'This name is not allowed. Choose another one.' && gs.dis && !/sh1t/.test(saved), 'playing without an account: a bad local username is refused with the cached rules (' + gs.t + ')');
      await gp.fill('#unew', '');
      await gp.type('#unew', 'solo_' + ts.slice(-4), { delay: 20 });
      await gp.waitForTimeout(800);
      const gs2 = await gp.evaluate(() => ({ t: document.querySelector('#unst').textContent, dis: document.querySelector('#uncont').disabled, v: document.querySelector('#unew').value, a: document.activeElement && document.activeElement.id }));
      await gp.keyboard.press('Enter');
      await gp.waitForTimeout(800);
      const saved2 = await gp.evaluate(() => { try { return JSON.parse(localStorage.getItem('gameplay:profile') || '{}').username || ''; } catch (e) { return ''; } });
      must(saved2 === 'solo_' + ts.slice(-4), 'playing without an account: a clean local username is saved (' + saved2 + ' ' + JSON.stringify(gs2) + ')');
    }
    await g.close();
  } catch (e) { fail.push('error: ' + String(e && e.message || e).split('\n')[0]); }
  await b.close();
  try { sql("delete from auth.users where email like 'untest%@example.com'"); resetRate(); } catch (e) {}
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? fail.length + ' failing' : 'all passing');
  process.exit(fail.length ? 1 : 0);
})();
