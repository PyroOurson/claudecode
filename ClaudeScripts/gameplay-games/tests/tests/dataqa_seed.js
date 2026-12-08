const lib = require('../lib.js');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-Atqc', q], { maxBuffer: 64 << 20 }).toString().trim();
const lit = s => s == null ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";
const P = 'Passw0rd123';
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.DQ_IDS || path.join(process.env.STATE_DIR || path.join(require('os').tmpdir(), 'gameplay-test-states'), 'dataqa_ids.json');
const LOW = new Set(fs.readdirSync(path.join(ROOT, 'games')).filter(f => { try { return /better:\s*['"]low/.test(fs.readFileSync(path.join(ROOT, 'games', f, f + '.js'), 'utf8')); } catch (e) { return false; } }));
const ORDER = require(path.join(ROOT, 'games', 'order.json')).filter(x => x.listed !== false);
const HIGH = ORDER.filter(x => !LOW.has(x.folder)).map(x => x.ids[0]);
const DAILY = ['word-guess', 'connections', 'crossword', 'spelling-bee', 'word-search', 'wavelength', 'trivia-crack', 'globe-guess', 'wiki-race', 'brick-bros'];
const COVER = f => fs.readFileSync(path.join(ROOT, 'games', f, 'cover.webp'));
const rnd = (() => { let s = 20261208; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })();
const pick = a => a[Math.floor(rnd() * a.length)];

const FRIENDS = [
  ['dq_f01', 'Hugo Bernard'], ['dq_f02', 'Chloé'], ['dq_f03', null], ['dq_f04', 'Maximiliana-Alexandra von Hohenz'], ['dq_f05', '🦊✨ Renard des Étoiles 🌙🎮'],
  ['dq_f06', 'محمد بن عبد الله العلي'], ['dq_f07', 'נועה כהן-לוי'], ['dq_f08', 'Inès'], ['dq_f09', 'Lucas M.'], ['dq_f10', 'Zoé ⭐'],
  ['dq_f11', 'Nathan'], ['dq_f12', 'Emma Dubois'], ['dq_f13', 'Gabriel'], ['dq_f14', 'Jade'], ['dq_f15', 'Louis'],
  ['dq_f16', 'Léo'], ['dq_f17', 'Manon'], ['dq_f18', 'Arthur'], ['dq_f19', 'Camille'], ['dq_f20', 'Raphaël'],
  ['dq_f21', 'Sarah'], ['dq_f22', 'Adam'], ['dq_f23', 'Lina'], ['dq_f24', 'Tom'], ['dq_f25', 'Alice'],
  ['dq_averylongusername', 'Bartholomew Christopherson-Smith'], ['dq_f27', 'Mia'], ['dq_f28', 'Noah'], ['dq_f29', 'Eva'], ['dq_f30', 'Jules']
];
const OTHERS = [['dq_f31', 'Rose'], ['dq_f32', 'Paul'], ['dq_f33', 'Anna'], ['dq_f34', 'Victor'], ['dq_f35', 'Clara'], ['dq_f36', 'Théo'], ['dq_f37', 'Lou'], ['dq_f38', 'Sacha'], ['dq_f39', 'Nina']];
const SOLO = [['dq_busy', 'Léa Martin', 'user', '2026-02-03'], ['dq_mid', 'Yanis', 'user', '2026-09-14'], ['dq_new0', null, 'user', null], ['dq_new1', 'Ambre', 'user', null], ['dq_new2', 'Mathis', 'user', null], ['dq_req1', 'Kenza', 'user', '2026-11-30'], ['dq_req2', 'Oscar 🐙', 'user', '2026-11-30'], ['dq_staff', 'Staff Dq', 'admin', '2025-06-01']];
const ALL = SOLO.concat(FRIENDS.map(x => [x[0], x[1], 'user', '2026-0' + (1 + Math.floor(rnd() * 9)) + '-1' + Math.floor(rnd() * 9)])).concat(OTHERS.map(x => [x[0], x[1], 'user', '2026-05-20']));
const email = u => u + '@dq.example.com';

const ids = {}, tok = {};
async function account(u, dn, role, since) {
  const c = lib.api.conf();
  let id = sql('select id from auth.users where email = ' + lit(email(u)));
  if (!id) {
    const r = await fetch(c.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c.service, Authorization: 'Bearer ' + c.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email(u), password: P, email_confirm: true, user_metadata: { username: u } }) });
    const j = await r.json();
    if (!r.ok) throw new Error('create ' + u + ' ' + JSON.stringify(j).slice(0, 200));
    id = j.id;
  }
  sql('update public.profiles set username = ' + lit(u) + ', display_name = ' + lit(dn) + ', role = ' + lit(role) + ", last_lang = 'en' where id = '" + id + "'");
  if (since) { sql("update auth.users set created_at = '" + since + " 10:00+01' where id = '" + id + "'"); sql("update public.profiles set created_at = '" + since + " 10:00+01' where id = '" + id + "'"); }
  ids[u] = id;
  return id;
}
async function login(u) { if (!tok[u]) tok[u] = (await lib.api.login(email(u), P)).access_token; return tok[u]; }
const unrate = u => { sql("delete from private.rate_hits where uid = '" + ids[u] + "'"); sql("delete from private.analytics_rate where k like '%" + ids[u] + "%'"); };
async function rpc(u, f, b) {
  const t = await login(u);
  for (let i = 0; ; i++) {
    try { return await lib.api.rpc(f, b, t); }
    catch (e) {
      const m = String(e.message) + ' ' + JSON.stringify(e.body || '');
      if (i < 2 && /rate_limited|Too many|PT429|54000/.test(m)) { unrate(u); continue; }
      throw new Error(u + ' ' + f + ': ' + m.slice(0, 300));
    }
  }
}
async function put(u, bucket, p, body, type) {
  const c = lib.api.conf();
  const r = await fetch(c.url + '/storage/v1/object/' + bucket + '/' + p, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + await login(u), 'Content-Type': type, 'x-upsert': 'false' }, body });
  if (r.status !== 200) throw new Error('upload ' + p + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return p;
}
const name = ext => crypto.randomBytes(8).toString('hex') + '.' + ext;
async function friends(a, b) {
  if (sql("select count(*) from public.friends where user_id = '" + ids[a] + "' and friend_id = '" + ids[b] + "'") !== '0') return;
  await rpc(a, 'send_friend_request', { p_username: b });
  const rid = sql("select id from public.friend_requests where from_id = '" + ids[a] + "' and to_id = '" + ids[b] + "' and status = 'pending' order by id desc limit 1");
  if (rid) await rpc(b, 'respond_friend_request', { p_id: +rid, p_accept: true });
  if (sql("select count(*) from public.friends where user_id = '" + ids[a] + "' and friend_id = '" + ids[b] + "'") === '0') sql("insert into public.friends (user_id, friend_id) values ('" + ids[a] + "', '" + ids[b] + "'), ('" + ids[b] + "', '" + ids[a] + "') on conflict do nothing");
}
async function voiceBytes() {
  const b = await lib.launch();
  try {
    const p = await (await b.newContext()).newPage();
    await p.goto('about:blank');
    const b64 = await p.evaluate(async () => {
      const ac = new AudioContext(), o = ac.createOscillator(), g = ac.createGain(), d = ac.createMediaStreamDestination();
      o.frequency.value = 330; g.gain.value = 0.2; o.connect(g); g.connect(d); o.start();
      const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm' }), parts = [];
      r.ondataavailable = e => parts.push(e.data);
      const done = new Promise(res => { r.onstop = res; });
      r.start(); await new Promise(res => setTimeout(res, 3200)); r.stop(); await done;
      const buf = new Uint8Array(await new Blob(parts, { type: 'audio/webm' }).arrayBuffer());
      let s = ''; for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
      return btoa(s);
    });
    return Buffer.from(b64, 'base64');
  } finally { await b.close(); }
}
const day = n => { const d = new Date(Date.now() - n * 864e5); return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }); };
async function plays(u, list) {
  const rows = list.map(([g, n, secs, best]) => ({ game_id: g, plays: n, seconds: secs, best, better: LOW.has(g) ? 'low' : 'high', last_played: new Date().toISOString() }));
  for (let i = 0; i < rows.length; i += 100) await rpc(u, 'sync_game_stats', { p_batch: crypto.randomUUID(), p_rows: rows.slice(i, i + 100) });
}

async function seed() {
  for (const [u, dn, role, since] of ALL) await account(u, dn, role, since);
  for (const u of ['dq_new0', 'dq_new1', 'dq_new2']) { sql("update auth.users set created_at = now() - interval '20 minutes' where id = '" + ids[u] + "'"); sql("update public.profiles set created_at = now() - interval '20 minutes' where id = '" + ids[u] + "'"); }
  for (const [f] of FRIENDS) await friends('dq_busy', f);
  for (const [f] of OTHERS) await friends('dq_f01', f);
  for (const f of ['dq_f02', 'dq_f03', 'dq_f08', 'dq_f12', 'dq_averylongusername']) await friends('dq_mid', f);
  await friends('dq_busy', 'dq_mid');
  await friends('dq_new1', 'dq_mid');
  await friends('dq_new2', 'dq_mid');
  for (const f of ['dq_f02', 'dq_f03', 'dq_f04', 'dq_f05', 'dq_f06', 'dq_f07', 'dq_f08', 'dq_f09']) for (const g of ['dq_f02', 'dq_f03', 'dq_f04', 'dq_f05', 'dq_f06', 'dq_f07', 'dq_f08', 'dq_f09']) if (f < g) await friends(f, g);
  await rpc('dq_req1', 'send_friend_request', { p_username: 'dq_busy' }).catch(() => {});
  await rpc('dq_req2', 'send_friend_request', { p_username: 'dq_busy' }).catch(() => {});

  const busyGames = HIGH.filter(g => !DAILY.includes(g)).slice(0, 55).concat(['word-guess', 'connections', 'crossword', 'spelling-bee', 'wavelength']);
  await plays('dq_busy', busyGames.map((g, i) => [g, i === 0 ? 10432 : 3 + Math.floor(rnd() * 40), i < 3 ? 9000 + i * 1800 : 600 + Math.floor(rnd() * 3000), i % 7 === 6 ? null : Math.round(100 + rnd() * (i === 1 ? 2e6 : 9000))]));
  sql("with g as (select game_id, row_number() over (order by game_id) n from public.game_stats where user_id = '" + ids.dq_busy + "') update public.game_stats s set last_played = now() - ((g.n % 40) || ' days')::interval - interval '3 hours', created_at = now() - interval '40 days' from g where s.user_id = '" + ids.dq_busy + "' and s.game_id = g.game_id");
  sql("update public.game_stats set last_played = now() - interval '2 hours' where user_id = '" + ids.dq_busy + "' and game_id in (" + busyGames.slice(0, 3).map(lit).join(',') + ')');
  sql("delete from public.play_days where user_id = '" + ids.dq_busy + "'");
  const pd = [];
  for (let i = 1; i <= 12; i++) pd.push(day(i));
  for (const i of [15, 16, 19, 22, 23, 24, 30, 33, 38, 40]) pd.push(day(i));
  sql("insert into public.play_days (user_id, day) select '" + ids.dq_busy + "', d::date from unnest(array[" + pd.map(lit).join(',') + "]) d on conflict do nothing");
  const fav = busyGames.slice(0, 6);
  for (const g of fav) sql("insert into public.favourites (user_id, game_id) values ('" + ids.dq_busy + "', " + lit(g) + ') on conflict do nothing');
  for (const g of busyGames.slice(0, 12)) await rpc('dq_busy', 'vote_game', { p_game: g, p_vote: 1 });

  const pop = busyGames.slice(0, 8), liked = busyGames.slice(0, 4);
  const crowd = FRIENDS.map(x => x[0]).concat(OTHERS.map(x => x[0]));
  for (const [k, u] of crowd.entries()) {
    const mine = pop.slice(0, 2 + (k % 6)).concat(HIGH.slice(60 + (k % 20), 64 + (k % 20)));
    await plays(u, mine.map(g => [g, 1 + Math.floor(rnd() * 30), 120 + Math.floor(rnd() * 4000), Math.round(50 + rnd() * 12000)]));
    for (const g of liked) await rpc(u, 'vote_game', { p_game: g, p_vote: k % 5 === 4 ? -1 : 1 });
  }
  await plays('dq_mid', HIGH.slice(5, 20).map(g => [g, 2 + Math.floor(rnd() * 8), 300 + Math.floor(rnd() * 900), Math.round(100 + rnd() * 900)]));
  await plays('dq_new2', [['word-guess', 1, 95, 4]]);
  sql("update public.game_stats set best_score = 2147483 where user_id = '" + ids.dq_f05 + "' and game_id = " + lit(pop[0]));
  sql("update public.game_stats set best_score = 99999999 where user_id = '" + ids.dq_f09 + "' and game_id = " + lit(pop[0]));
  sql("delete from private.home_cache");

  for (const u of crowd.concat(['dq_busy', 'dq_mid'])) await rpc(u, 'badges_mine', {});
  const earned = sql("select string_agg(badge, ',') from private.user_badges where user_id = '" + ids.dq_busy + "'").split(',');
  await rpc('dq_busy', 'profile_showcase_set', { p_pins: busyGames.slice(0, 3), p_badges: earned.slice(-3), p_audience: 'friends', p_genre: 'Arcade' });
  await rpc('dq_busy', 'friend_code_get', {});

  const vbytes = await voiceBytes();
  const B = ids.dq_busy;
  const longGroup = await rpc('dq_busy', 'chat_group_create', { p_name: 'Les meilleurs joueurs du monde entier et leurs amis 🎮', p_members: FRIENDS.slice(0, 29).map(x => ids[x[0]]) });
  const famille = await rpc('dq_busy', 'chat_group_create', { p_name: 'Famille', p_members: [ids.dq_f02, ids.dq_f03] });
  const picGroup = await rpc('dq_f02', 'chat_group_create', { p_name: 'Équipe Rocket League 🚀', p_members: [B, ids.dq_f03, ids.dq_f04, ids.dq_f05] });
  const gp = await put('dq_f02', 'dm', ids.dq_f02 + '/' + picGroup + '/' + name('webp'), COVER('rocket-league'), 'image/webp');
  await rpc('dq_f02', 'chat_group_pic', { p_group: picGroup, p_path: gp });
  const timerGroup = await rpc('dq_busy', 'chat_group_create', { p_name: 'Devoirs de maths', p_members: [ids.dq_f08, ids.dq_f09, ids.dq_f10] });
  const pollGroup = await rpc('dq_busy', 'chat_group_create', { p_name: 'Soirée jeux vendredi', p_members: FRIENDS.slice(0, 14).map(x => ids[x[0]]) });
  const bigGroup = await rpc('dq_staff', 'chat_group_create', { p_name: 'Club informatique du collège Jean Moulin 2026-2027', p_members: [B].concat(FRIENDS.slice(0, 30).map(x => ids[x[0]])).concat(OTHERS.map(x => ids[x[0]])) }).catch(e => { console.log('big group: ' + e.message); return null; });
  if (bigGroup) sql("update public.chat_members set role = 'admin' where group_id = '" + bigGroup + "' and user_id = '" + ids.dq_f01 + "'");
  Object.assign(ids, { longGroup, famille, picGroup, timerGroup, pollGroup, bigGroup });

  const TXT = ['salut', 'Tu joues à quoi ce soir ?', 'gg 😂', 'On fait une partie ?', 'je reviens dans 5 min', 'trop fort', 'Regarde ce jeu, il est vraiment bien, on peut jouer à huit en ligne avec les amis et il y a un classement', 'ok', 'demain ?', '👍', 'J’ai battu mon record sur Snake !!', 'lol', 'tu peux m’aider pour l’exo 4 ?', 'https://gameplaygames.web.app/#/snake', '*important* : contrôle de maths jeudi', 'Supercalifragilisticexpialidocious-sans-espaces-pour-tester-le-retour-a-la-ligne-dans-la-bulle'];
  const dmPeers = ['dq_f01', 'dq_f02', 'dq_f03', 'dq_f04', 'dq_f05', 'dq_f06', 'dq_f07', 'dq_f08', 'dq_averylongusername', 'dq_mid'];
  let n = 0;
  const send = async (u, kind, id, type, body, meta, reply) => { n++; return rpc(u, 'chat_send', { p_kind: kind, p_id: id, p_type: type, p_body: body, p_meta: meta || {}, p_reply: reply || null }); };
  for (const p of dmPeers) for (let i = 0; i < 18; i++) await send(i % 2 ? 'dq_busy' : p, 'dm', i % 2 ? ids[p] : B, 'text', pick(TXT));
  for (let i = 0; i < 60; i++) await send(FRIENDS[i % 29][0], 'group', longGroup, 'text', pick(TXT));
  for (let i = 0; i < 30; i++) await send(i % 3 ? FRIENDS[i % 14][0] : 'dq_busy', 'group', pollGroup, 'text', pick(TXT));
  if (bigGroup) for (let i = 0; i < 30; i++) await send(i % 4 ? (FRIENDS.concat(OTHERS))[i % 39][0] : 'dq_busy', 'group', bigGroup, 'text', pick(TXT));
  for (let i = 0; i < 20; i++) await send(['dq_busy', 'dq_f02', 'dq_f03'][i % 3], 'group', famille, 'text', pick(TXT));
  for (let i = 0; i < 12; i++) await send(['dq_busy', 'dq_f02', 'dq_f03', 'dq_f05'][i % 4], 'group', picGroup, 'text', pick(TXT));

  const f1 = ids.dq_f01, f2 = ids.dq_f02;
  const m = {};
  m.long = await send('dq_f01', 'dm', B, 'text', 'Voici le plan pour samedi : on se retrouve à 14 h devant le collège, puis on va chez Hugo pour jouer à Rocket League et à Worms. Apporte ta manette si tu peux ! '.repeat(3));
  m.reply = await send('dq_busy', 'dm', f1, 'text', 'Oui ! Je viens 🎉', null, m.long);
  m.edit = await send('dq_busy', 'dm', f1, 'text', 'On joue à 5 heures');
  await rpc('dq_busy', 'chat_edit', { p_msg: m.edit, p_body: 'On joue à 17 h finalement' });
  m.del = await send('dq_f01', 'dm', B, 'text', 'message secret supprimé');
  await rpc('dq_f01', 'chat_delete', { p_msg: m.del });
  m.img = await send('dq_f01', 'dm', B, 'image', 'Mon nouveau record 😎', { path: await put('dq_f01', 'dm', f1 + '/' + B + '/' + name('webp'), COVER('snake'), 'image/webp'), w: 640, h: 400 });
  m.once1 = await send('dq_f01', 'dm', B, 'image', null, { path: await put('dq_f01', 'dm', f1 + '/' + B + '/' + name('webp'), COVER('tetris'), 'image/webp'), w: 640, h: 400, once: true });
  m.once2 = await send('dq_f02', 'dm', B, 'image', null, { path: await put('dq_f02', 'dm', f2 + '/' + B + '/' + name('webp'), COVER('2048'), 'image/webp'), w: 640, h: 400, once: true });
  await rpc('dq_busy', 'chat_once_open', { p_msg: m.once2 });
  m.onceOld = await send('dq_f03', 'dm', B, 'image', null, { path: await put('dq_f03', 'dm', ids.dq_f03 + '/' + B + '/' + name('webp'), COVER('chess'), 'image/webp'), w: 640, h: 400, once: true });
  m.voice = await send('dq_f01', 'dm', B, 'voice', null, { path: await put('dq_f01', 'dm', f1 + '/' + B + '/' + name('webm'), vbytes, 'audio/webm'), secs: 3.2, wave: 'abcdefghijklmnopponmlkjihgfedcbaabcdefghijklmnop' });
  m.voiceLong = await send('dq_busy', 'dm', f1, 'voice', null, { path: await put('dq_busy', 'dm', B + '/' + f1 + '/' + name('webm'), vbytes, 'audio/webm'), secs: 118.4, wave: 'ponmlkjihgfedcbaabcdefghijklmnopponmlkjihgfedcbaabcdefghijklmnop' });
  m.voiceOnce = await send('dq_f02', 'dm', B, 'voice', null, { path: await put('dq_f02', 'dm', f2 + '/' + B + '/' + name('webm'), vbytes, 'audio/webm'), secs: 2.5, wave: 'aceg', once: true });
  m.locA = await send('dq_f01', 'dm', B, 'loc', null, { lat: 48.86, lng: 2.35, approx: true });
  m.locE = await send('dq_busy', 'dm', f1, 'loc', null, { lat: 43.296482, lng: 5.36978, approx: false });
  m.game = await send('dq_f01', 'dm', B, 'game', null, { g: pop[0] });
  m.chal = await send('dq_f01', 'dm', B, 'game', null, { g: pop[0], s: 4821 });
  m.chalG = await send('dq_f03', 'group', longGroup, 'game', null, { g: pop[1], s: 1250000 });
  m.invite = await send('dq_f01', 'dm', B, 'invite', null, { game: 'last-card', code: 'K7QX' });
  m.file = await send('dq_f01', 'dm', B, 'file', null, { path: await put('dq_f01', 'dm', f1 + '/' + B + '/' + name('pdf'), Buffer.from('%PDF-1.4\n%dq\n'), 'application/pdf'), name: 'Exposé histoire - la Révolution française (version finale corrigée).pdf' });
  m.fwd = await rpc('dq_busy', 'chat_forward', { p_msg: m.long, p_kind: 'dm', p_id: ids.dq_f02, p_meta: null }).catch(e => console.log('fwd: ' + e.message));
  const opts = ['Rocket League', 'Worms', 'UNO', 'Among Us', 'Skribbl', 'Geometry Dash édition spéciale du vendredi soir', 'Échecs', 'Minecraft', 'Krunker', 'Tetris', 'Puissance 4', 'Bataille navale'];
  m.poll = await send('dq_busy', 'group', pollGroup, 'poll', null, { q: 'Quel jeu pour la grande soirée de vendredi ? On vote avant jeudi soir !', opts, multi: true });
  for (const [k, [u]] of FRIENDS.slice(0, 14).entries()) await rpc(u, 'chat_poll_vote', { p_msg: m.poll, p_opts: [k % 12, (k * 5 + 3) % 12] });
  await rpc('dq_busy', 'chat_poll_vote', { p_msg: m.poll, p_opts: [0, 1, 2] });
  m.poll2 = await send('dq_f02', 'group', famille, 'poll', null, { q: 'Pizza ou pâtes ?', opts: ['Pizza', 'Pâtes'], multi: false });
  await rpc('dq_f03', 'chat_poll_vote', { p_msg: m.poll2, p_opts: [0] });
  m.mention = await send('dq_f04', 'group', longGroup, 'text', '@dq_busy tu viens jouer ?', { mn: [B] });
  m.gimg = await send('dq_f05', 'group', picGroup, 'image', 'Notre équipe 🏆', { path: await put('dq_f05', 'dm', ids.dq_f05 + '/' + picGroup + '/' + name('webp'), COVER('rocket-league'), 'image/webp'), w: 640, h: 400 });
  m.gonce = await send('dq_f05', 'group', picGroup, 'image', null, { path: await put('dq_f05', 'dm', ids.dq_f05 + '/' + picGroup + '/' + name('webp'), COVER('chess'), 'image/webp'), w: 640, h: 400, once: true });
  await rpc('dq_f03', 'chat_once_open', { p_msg: m.gonce });
  m.gvoice = await send('dq_f03', 'group', picGroup, 'voice', null, { path: await put('dq_f03', 'dm', ids.dq_f03 + '/' + picGroup + '/' + name('webm'), vbytes, 'audio/webm'), secs: 47.9, wave: 'abcabcabcpppaaa' });
  for (const id of [m.long, m.img, m.locA, m.chal]) await rpc('dq_busy', 'chat_msg_pin', { p_msg: id, p_on: true }).catch(e => console.log('pin: ' + e.message));
  await rpc('dq_busy', 'chat_msg_pin', { p_msg: m.poll, p_on: true }).catch(e => console.log('pin poll: ' + e.message));
  await rpc('dq_busy', 'chat_star', { p_msgs: [m.long, m.img, m.voice, m.locA, m.file, m.mention, m.poll, m.chalG] });
  for (const [k, e] of ['😂', '❤️', '👍', '😮', '😢', '🙏'].entries()) await rpc(FRIENDS[k][0], 'chat_react', { p_msg: m.mention, p_emoji: e }).catch(() => {});
  await rpc('dq_busy', 'chat_react', { p_msg: m.long, p_emoji: '❤️' }).catch(() => {});
  await rpc('dq_busy', 'chat_timer_set', { p_kind: 'group', p_id: timerGroup, p_secs: 86400 });
  for (let i = 0; i < 8; i++) await send(['dq_busy', 'dq_f08', 'dq_f09'][i % 3], 'group', timerGroup, 'text', 'Exo ' + (i + 1) + ' : réponse ' + Math.floor(rnd() * 100));
  await rpc('dq_busy', 'chat_timer_set', { p_kind: 'dm', p_id: ids.dq_f06, p_secs: 86400 });
  for (let i = 0; i < 4; i++) await send(i % 2 ? 'dq_busy' : 'dq_f06', 'dm', i % 2 ? ids.dq_f06 : B, 'text', 'رسالة مؤقتة ' + (i + 1));
  sql("update public.dms set created_at = now() - interval '45 days' where id = " + m.onceOld);
  sql("update public.dms set created_at = created_at - interval '50 minutes', exp_at = now() + interval '10 minutes' where group_id = '" + timerGroup + "' and kind = 'text' and exp_at is not null and id = (select min(id) from public.dms where group_id = '" + timerGroup + "' and kind = 'text' and exp_at is not null)");
  while (n < 330) await send(n % 2 ? 'dq_busy' : 'dq_f01', 'dm', n % 2 ? f1 : B, 'text', pick(TXT));
  await rpc('dq_busy', 'chat_pin', { p_kind: 'group', p_id: longGroup, p_on: true }).catch(() => {});
  await rpc('dq_busy', 'chat_mute', { p_kind: 'group', p_id: bigGroup || longGroup, p_minutes: -1 }).catch(e => console.log('mute: ' + e.message));
  await rpc('dq_busy', 'chat_archive', { p_kind: 'dm', p_id: ids.dq_f07, p_on: true }).catch(e => console.log('archive: ' + e.message));
  sql("update public.dms set created_at = now() - ((" + "(select max(id) from public.dms) - id) * interval '11 minutes') where (from_id = '" + B + "' or to_id = '" + B + "') and id < " + m.long + " and group_id is null");
  sql("update public.dms set read_at = coalesce(read_at, now()) where to_id = '" + B + "' and from_id not in ('" + f1 + "', '" + ids.dq_f02 + "', '" + ids.dq_mid + "')");
  for (let i = 0; i < 120; i++) sql("insert into public.dms (from_id, to_id, kind, body, created_at) values ('" + ids.dq_f08 + "', '" + B + "', 'text', 'ancien message " + i + "', now() - interval '30 days' + interval '" + i + " minutes')");
  Object.assign(ids, { msgs: m, pop, busyGames, liked, earned });

  const caps = ['Qui joue à Worms ce soir ? On cherche deux joueurs de plus pour une grande partie, venez nombreux, ça va être épique !! 🎮🔥', 'Nouveau record sur Snake 🐍', 'Vacances !!', 'ما رأيكم في هذه اللعبة الجديدة؟', 'Bonne nuit 🌙', 'Rechtschreibwettbewerbsvorbereitungsunterlagen', 'gg', '📚 révisions'];
  for (const [k, [u]] of FRIENDS.slice(0, 22).entries()) {
    if (k % 4 === 3) { const sp = await put(u, 'stories', ids[u] + '/' + name('webp'), COVER(pick(['snake', 'tetris', 'chess', '2048', 'uno'])), 'image/webp'); await rpc(u, 'story_post', { p_kind: 'image', p_body: k === 3 ? caps[0] : null, p_path: sp, p_w: 640, p_h: 400 }); }
    else await rpc(u, 'story_post', { p_kind: 'text', p_body: caps[k % caps.length], p_bg: k % 6, p_font: k % 3 });
    if (k % 3 === 0) await rpc(u, 'story_post', { p_kind: 'text', p_body: 'Deuxième story ' + (k + 1), p_bg: (k + 2) % 6, p_font: 0 });
  }
  const sv = await put('dq_f09', 'stories', ids.dq_f09 + '/' + name('webm'), vbytes, 'audio/webm');
  await rpc('dq_f09', 'story_post', { p_kind: 'voice', p_path: sv, p_secs: 3.2, p_wave: 'abcdefghijklmnop' }).catch(e => console.log('voice story: ' + e.message));
  await rpc('dq_busy', 'story_post', { p_kind: 'text', p_body: 'Ma story du jour 😊', p_bg: 3, p_font: 1 });
  const expired = await rpc('dq_f10', 'story_post', { p_kind: 'text', p_body: 'EXPIRED story should not show', p_bg: 1, p_font: 0 });
  sql("update public.stories set created_at = now() - interval '25 hours', expires_at = now() - interval '1 hour' where user_id = '" + ids.dq_f10 + "' and body like 'EXPIRED%'");
  const st = JSON.parse(sql("select coalesce(json_agg(id order by id), '[]') from public.stories where user_id <> '" + B + "' and deleted_at is null and expires_at > now()"));
  await rpc('dq_busy', 'story_seen', { p_ids: st.slice(0, 6) });
  const mine = +sql("select id from public.stories where user_id = '" + B + "' order by id desc limit 1");
  for (const [u] of FRIENDS.slice(0, 18)) await rpc(u, 'story_seen', { p_ids: [mine] });
  for (const [k, [u]] of FRIENDS.slice(0, 5).entries()) await rpc(u, 'story_reply', { p_id: mine, p_body: k === 0 ? 'Trop bien ta story, on joue ensemble ce soir ? Je suis dispo après 18 h' : null, p_emoji: k === 0 ? null : ['😂', '❤️', '🔥', '👍'][k - 1] });
  await rpc('dq_busy', 'story_reply', { p_id: st[0], p_body: 'Je viens !', p_emoji: null });
  Object.assign(ids, { stories: st, myStory: mine, expired });

  for (const [u, kind, id, video] of [['dq_f01', 'dm', B, false], ['dq_f02', 'dm', B, true], ['dq_f04', 'dm', B, false], ['dq_f03', 'group', famille, false]]) {
    const c = await rpc(u, 'call_start', { p_kind: kind, p_id: id, p_video: video, p_sid: null }).catch(e => { console.log('call: ' + e.message); return null; });
    const cid = c && (c.id || c.call || c);
    if (typeof cid === 'string') await rpc(u, 'call_leave', { p_id: cid }).catch(e => console.log('leave: ' + e.message));
  }
  sql("update private.calls set created_at = created_at - interval '3 hours', ended_at = coalesce(ended_at, now()) - interval '3 hours' where started_by = '" + ids.dq_f04 + "'");

  for (const [k, [u]] of FRIENDS.slice(10, 16).entries()) await rpc(u, 'play_call_open', { p_game: [pop[0], 'last-card', 'chess', pop[1], 'rocket-soccer', pop[2]][k], p_seats: 2 + (k % 4) }).catch(e => console.log('play call: ' + e.message));

  await rpc('dq_busy', 'block_user', { p_uid: ids.dq_f09 }).catch(e => console.log('block: ' + e.message));

  await rpc('dq_busy', 'story_report', { p_id: st[1], p_reason: 'harassment' }).catch(e => console.log('story report: ' + e.message));
  await rpc('dq_busy', 'chat_group_report', { p_group: picGroup, p_reason: 'inappropriate', p_details: 'Le nom et la photo du groupe se moquent d’un élève de la classe.' }).catch(e => console.log('group report: ' + e.message));
  await rpc('dq_busy', 'chat_report', { p_msg: m.once1, p_reason: 'inappropriate', p_details: 'Photo éphémère choquante' }).catch(e => console.log('once report: ' + e.message));
  await rpc('dq_busy', 'chat_report', { p_msg: m.voice, p_reason: 'harassment', p_details: null }).catch(e => console.log('voice report: ' + e.message));
  await rpc('dq_mid', 'report_user', { p_uid: ids.dq_averylongusername, p_reason: 'spam', p_details: 'Envoie le même message à tout le monde '.repeat(5), p_block: false }).catch(e => console.log('user report: ' + e.message));
  const gid = pop[0];
  sql("insert into private.ops_alerts (game_id, opened_at, since, n, peak, sessions, base, msg) values (" + lit(gid) + ", now() - interval '40 minutes', now() - interval '55 minutes', 37, 12, 148, 0.8, 'TypeError: Cannot read properties of undefined (reading ''x'') at update (game.js:1)'), ('last-card', now() - interval '3 hours', now() - interval '4 hours', 5, 3, 41, 0.2, 'Script error.')");

  sql("delete from private.home_cache");
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(ids, null, 1));
  console.log('seeded: ' + Object.keys(ids).length + ' ids, ' + n + ' messages sent through chat_send; ids in ' + OUT);
}

async function clean() {
  const us = sql("select coalesce(string_agg(quote_literal(id::text), ','), '') from auth.users where email like '%@dq.example.com'");
  if (us) {
    sql('delete from public.user_reports where reporter in (' + us + ') or target in (' + us + ')');
    sql('delete from public.chat_groups where created_by in (' + us + ')');
    sql('delete from private.calls where started_by in (' + us + ')');
    sql('delete from private.sd_ticket where ticket_id in (select id from public.tickets where user_id in (' + us + '))');
    sql('delete from auth.users where id in (' + us + ')');
  }
  sql("delete from private.ops_alerts where msg in ('Script error.') or msg like 'TypeError: Cannot read properties of undefined (reading ''x'')%'");
  sql('delete from private.home_cache');
  try { fs.unlinkSync(OUT); } catch (e) {}
  console.log('cleaned');
}

if (require.main === module) {
  const cmd = process.argv[2] || 'seed';
  (cmd === 'clean' ? clean() : cmd === 'reseed' ? clean().then(seed) : seed()).catch(e => { console.error('ERROR ' + (e.stack || e.message)); process.exit(1); });
}
module.exports = { sql, lit, ids, login, rpc, put, account, friends, email, P, OUT };
