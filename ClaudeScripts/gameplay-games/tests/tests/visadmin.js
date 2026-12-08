const lib = require('../lib.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const OUT = process.env.VA_OUT || path.join(process.env.STATE_DIR ? path.dirname(process.env.STATE_DIR) : os.tmpdir(), 'visadmin');
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-Atq'], { input: q, encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const list = (k, d) => (process.env[k] || d).split(',').map(s => s.trim()).filter(Boolean);
const q = s => s == null ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";

const VA = [
  ['va_maximilian_schmid', 'Maximilian Alexander Schmidt-Kö', 'maximilian.alexander.schmidt-koenigsberger@gymnasium-am-stadtpark-musterstadt.example.de'],
  ['va_rindfleisch', 'Rindfleischetikettierungsüberwac', 'rindfleischetikettierungsueberwachungsaufgabenuebertragungsgesetz@example.com'],
  ['va_emoji_gamer', '🎮🎮🎮 Gamer Pro 🎮🎮🎮', 'emoji.gamer@example.com'],
  ['va_arabic', 'محمد عبد الرحمن الهاشمي', 'arabic.name@example.com'],
  ['va_japanese', '山田太郎のゲームアカウントです', 'yamada.taro@example.jp'],
  ['va_wwwwwwwwwwwwwwwww', 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', 'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww@wwwwwwwwwwwwwwwwwww.example.com', { admin: 1 }],
  ['va_locked_long', 'Locked Person With A Long Name', 'locked.long@example.com', { lock: 'Repeated harassment of several players in direct messages and party chat after two warnings; the messages are kept for the school. '.repeat(3).slice(0, 480), until: 30 }],
  ['va_locked_perm', 'Permanently Locked', 'locked.perm@example.com', { lock: 'Cheating', until: 0 }],
  ['va_nouser', null, 'no.username.at.all@example.com', { nouser: 1 }],
  ['va_unconfirmed', 'Unconfirmed Email', 'unconfirmed.address.for.a.student@lycee-international-de-saint-germain-en-laye.example.fr', { unconf: 1 }],
  ['va_admin_frieda', 'Frieda Großmann-Übelhör', 'frieda.grossmann@example.de', { admin: 1 }],
  ['vaa1', null, 'a@b.co'],
  ['va_bad1', 'Bad Name Kid', 'bad.name.kid@example.com', { un: 'xx_shithead_xx_2014' }],
  ['va_bad2', 'Staff Pretender', 'staff.pretender.with.a.rather.long.address@example.com', { un: 'moderator_helper' }],
  ['va_bad3', 'Tiny', 'tiny.name@example.com', { un: 'abc' }]
];
for (let i = 1; i <= 30; i++) VA.push(['va_player_' + String(i).padStart(2, '0'), ['Lucas', 'Emma', 'Noah', 'Léa', 'Jonas', 'Mia', 'Hugo', 'Sofia', 'Ömer', 'Zoé'][i % 10] + ' ' + ['Martin', 'Bernard', 'Müller', 'Dubois', 'Schneider', 'Rossi', 'Silva', 'Lefèvre-Durand', 'Van den Berghe', 'Nguyen'][(i * 7) % 10], 'va.player' + i + '@example.com', i % 9 === 0 ? { lock: 'Spam', until: 7 } : i % 11 === 0 ? { unconf: 1 } : {}]);
const PW = 'Passw0rd123';
const GAMES = ['2048', 'chess', 'snake', 'minesweeper', 'the-20-dollar-draft', 'touchdown-dynasty', 'basketball-legends', 'mahjong-solitaire', 'spider-solitaire', 'tomb-of-the-mask', 'the-quiet-house', 'exploding-kittens', 'nine-mens-morris', 'chinese-checkers', 'target-range-3d', 'blockcraft-3d', 'pyramid-solitaire', 'wiki-race', 'globe-guess', 'low-lap', 'worms', 'among-us', 'bloons-td', 'cookie-baker', 'garden-defense', 'rocket-soccer', 'slither', 'tetra', 'sudoku', 'typing', 'paper-land', 'moto-stunts', 'highway-3d', 'penalty-3d', 'last-card', 'poker', 'durak', 'skribbl', 'codenames', 'word-bomb'];

async function seedUsers() {
  const c = lib.api.conf();
  const ids = {};
  for (const [un, dn, email, o = {}] of VA) {
    let id = sql(`select id from auth.users where email = ${q(email)}`);
    if (!id) {
      const r = await fetch(c.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c.service, Authorization: 'Bearer ' + c.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PW, email_confirm: !o.unconf, user_metadata: { username: un } }) });
      const j = await r.json();
      if (!r.ok) { console.log('could not create', email, JSON.stringify(j).slice(0, 200)); continue; }
      id = j.id;
    }
    ids[un] = id;
  }
  const s = ['begin;', 'set local session_replication_role = replica;'];
  VA.forEach(([un, dn, email, o = {}], i) => {
    const id = ids[un]; if (!id) return;
    const ago = (i * 37) % 360 + 1, seen = (i * 13) % 40;
    s.push(`update public.profiles set username = ${o.nouser ? 'null' : q(o.un || un)}, display_name = ${q(dn)}, role = ${o.admin ? "'admin'" : "'user'"}, locked = ${o.lock ? 'true' : 'false'}, locked_reason = ${q(o.lock || null)}, locked_until = ${o.lock && o.until ? `now() + interval '${o.until} days'` : 'null'}, last_seen = now() - interval '${seen} days ${i} hours', last_lang = '${['en', 'fr', 'de', 'es', 'it', 'pt'][i % 6]}', last_game = ${q(GAMES[i % GAMES.length])}, created_at = now() - interval '${ago} days' where id = '${id}';`);
    s.push(`update auth.users set created_at = now() - interval '${ago} days', last_sign_in_at = now() - interval '${seen} days ${i * 2} hours' where id = '${id}';`);
  });
  s.push('commit;');
  sql(s.join('\n'));
  const all = sql(`select id from public.profiles where username like 'va\\_%' or username = 'vaa1' or id in (select id from auth.users where email = 'no.username.at.all@example.com')`).split('\n').filter(Boolean);
  const ann = sql(`select id from public.profiles where username = 'ann_player'`), bob = sql(`select id from public.profiles where username = 'bob_player'`);
  const own = sql(`select id from public.profiles where username = 'tester1'`), dan = sql(`select id from public.profiles where username = 'adm_dan'`);
  for (const u of all.slice(0, 20)) for (const f of all.slice(0, 8)) if (u !== f) sql(`insert into public.friends (user_id, friend_id) values ('${u}', '${f}') on conflict do nothing`);
  const gs = ['begin;', 'set local session_replication_role = replica;'];
  all.forEach((u, i) => { for (let k = 0; k < 1 + (i % 12); k++) gs.push(`insert into public.game_stats (user_id, game_id, plays, seconds_played, best_score, best_better, last_played) values ('${u}', '${GAMES[(i + k * 3) % GAMES.length]}', ${1 + (i * k * 7) % 900}, ${60 + (i * k * 997) % 400000}, ${(i * k * 131) % 99999}, 'high', now() - interval '${k} days') on conflict do nothing;`); });
  gs.push('commit;');
  try { sql(gs.join('\n')); } catch (e) { console.log('game_stats seed: ' + String(e.message).split('\n')[0]); }
  return { all, ann, bob, own, dan };
}

function seedRest(U) {
  if (sql("select count(*) from public.tickets where subject like 'VA %'") !== '0') return;
  const pick = (a, i) => a[((i % a.length) + a.length) % a.length];
  const S = ['begin;', 'set local session_replication_role = replica;'];
  const SUBJ = ['VA I cannot save my progress in Touchdown Dynasty when I play in fullscreen on my school Chromebook and then come back the next day', 'VA Help', 'VA 🎮🎮🎮 game crashed 🎮🎮🎮', 'VA Mein Spielstand ist weg, nachdem ich mich auf einem anderen Gerät angemeldet habe', 'VA Je ne peux plus me connecter depuis que j’ai changé mon adresse e-mail de l’école', 'VA https://gameplaygames.web.app/#/the-20-dollar-draft?party=ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'VA Someone keeps inviting me to parties', 'VA Account locked by mistake?'];
  const BODY = ['Hi, when I play the game in fullscreen and leave, my progress is gone the next day. I tried twice on the school Chromebook and once at home. Can you check please? Thank you very much!', 'https://gameplaygames.web.app/#/touchdown-dynasty/very/long/path/without/any/spaces/that/should/wrap/somewhere/instead/of/overflowing/the/ticket/bubble/abcdefghijklmnopqrstuvwxyz0123456789', 'ok', 'Bonjour, je ne peux plus me connecter depuis hier. J’ai essayé de réinitialiser le mot de passe mais je ne reçois pas l’e-mail. Merci de votre aide.\n\nLigne 2\nLigne 3', 'Danke!'];
  for (let i = 0; i < 36; i++) {
    const u = pick(U.all, i * 5 + 1), d = 60 - i;
    S.push(`with t as (insert into public.tickets (user_id, subject, status, created_at, updated_at) values ('${u}', ${q((pick(SUBJ, i) + (i > 7 ? ' #' + i : '')).slice(0, 120))}, '${i % 4 === 3 ? 'closed' : 'open'}', now() - interval '${d} days', now() - interval '${d * 20} minutes') returning id)
      insert into public.ticket_messages (ticket_id, author_id, body, is_admin, created_at) select t.id, x.a, x.b, x.adm, now() - interval '${d} days' + x.o * interval '7 minutes' from t, (values ${Array.from({ length: 1 + (i % 6) }, (_, k) => `(${k % 2 ? `'${U.dan}'::uuid` : `'${u}'::uuid`}, ${q(pick(BODY, i + k))}, ${k % 2 ? 'true' : 'false'}, ${k})`).join(', ')}) x(a, b, adm, o);`);
  }
  const DET = [null, 'He keeps sending me the same link over and over again in the party chat, and when I mute him he joins my next party with another account. Please do something, it has been going on for a week now and my friends left the game because of it.', 'cheater', 'Ceci est un signalement très long pour vérifier que le texte passe à la ligne correctement dans le tableau des signalements sans casser la mise en page. '.repeat(4), 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'];
  const MSG = n => ({ messages: Array.from({ length: n }, (_, k) => ({ kind: k === 2 ? 'image' : k === 3 ? 'invite' : 'text', from_reported: k % 2 === 0, body: k % 2 ? 'stop' : 'you are so bad at this game lol, uninstall, https://example.com/some/very/long/link/that/does/not/break/anywhere/at/all/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', meta: k === 3 ? { game: 'the-20-dollar-draft' } : {} })) });
  for (let i = 0; i < 32; i++) {
    const r = pick(U.all, i * 3), t = pick(U.all, i * 7 + 2);
    S.push(`insert into public.user_reports (reporter, target, target_username, reason, details, context, status, created_at) values ('${r}', '${t}', (select username from public.profiles where id = '${t}'), '${pick(['spam', 'harassment', 'cheating', 'inappropriate', 'other'], i)}', ${q(pick(DET, i))}, '${JSON.stringify(MSG(i % 5)).replace(/'/g, "''")}'::jsonb, '${i % 6 === 5 ? 'closed' : 'open'}', now() - interval '${i * 9} hours');`);
  }
  const ACT = [['lock', i => ({ reason: pick(['Spam', 'Harassment in party chat after two warnings, the messages were reported by three different players from the same school and confirmed by the teacher', 'Cheating'], i), until: new Date(Date.now() + 864e5 * 7).toISOString() })], ['unlock', () => ({})], ['username', i => ({ from: 'old_name_' + i, to: 'va_player_' + String(i % 30 + 1).padStart(2, '0') })], ['display_name', () => ({ from: 'Rindfleischetikettierungsüberwac' })], ['ticket_reply', i => ({ subject: pick(SUBJ, i) })], ['ticket_status', i => ({ status: i % 2 ? 'closed' : 'open', subject: pick(SUBJ, i) })], ['view_chat', () => ({})], ['role', i => ({ to: i % 3 ? 'user' : 'admin' })], ['ip_ban', i => ({ net: '2a01:0e0a:01ab:cdef:' + i + '::/64', reason: 'Ban evasion with several accounts from the same network, see the reports of last week' })], ['site', () => ({ before: { banner: '' }, after: { banner: 'The site will be down for maintenance on Saturday from 08:00 to 10:00 (Paris time). Your progress is saved.', disabled_games: ['worms', 'among-us', 'touchdown-dynasty'] } })], ['group_delete', () => ({ name: 'Les meilleurs joueurs du monde entier 🎮🎮🎮 et leurs amis' })], ['device_ban', () => ({ reason: 'Device ban after repeated new accounts' })], ['email', () => ({ from: 'maximilian.alexander.schmidt-koenigsberger@gymnasium-am-stadtpark-musterstadt.example.de' })], ['party_pull', () => ({})], ['chat_delete_group', () => ({})], ['rate_reset', () => ({})], ['delete_user', () => ({ username: 'deleted_player_name' })], ['some_new_action', () => ({})]];
  for (let i = 0; i < 160; i++) {
    const [a, f] = pick(ACT, i);
    S.push(`insert into public.admin_log (at, admin_id, action, target_user, detail) values (now() - interval '${i * 11} hours', '${i % 3 ? U.dan : U.own}', '${a}', ${a === 'site' || a === 'ip_ban' ? 'null' : `'${pick(U.all, i)}'`}, '${JSON.stringify(f(i)).replace(/'/g, "''")}'::jsonb);`);
  }
  const ITI = ['VA Add a multiplayer mode to Touchdown Dynasty with leagues, seasons, trades between friends and a draft day', 'VA Dark mode for the game page', 'VA Bug: the 20 dollar draft freezes', 'VA Mehr Kartenspiele bitte', 'VA Pouvoir changer la couleur du serpent dans Snake et garder le meilleur score par couleur', 'VA 🎮'];
  for (let i = 0; i < 40; i++) {
    S.push(`insert into public.ideas (user_id, kind, title, body, game, status, reply, reply_at, reply_by, created_at, updated_at) values ('${pick(U.all, i * 3 + 1)}', '${pick(['game', 'improvement', 'bug', 'patch', 'other'], i)}', ${q((pick(ITI, i) + (i > 5 ? ' ' + i : '')).slice(0, 100))}, ${q(pick(['It would be really cool if you could play with your friends in leagues, with seasons and trades, like in the real NFL. '.repeat(3), 'Short idea body here.', 'https://example.com/a/very/long/link/without/spaces/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'], i))}, ${i % 3 ? q(pick(GAMES, i)) : 'null'}, '${pick(['new', 'seen', 'planned', 'done', 'declined'], i)}', ${i % 4 === 1 ? q('Thanks! We will look at it after the holidays. ' + 'More text. '.repeat(i % 3 * 10)) : 'null'}, ${i % 4 === 1 ? 'now()' : 'null'}, ${i % 4 === 1 ? `'${U.own}'` : 'null'}, now() - interval '${i * 2} days', now() - interval '${i} days');`);
  }
  S.push(`update public.site_flags set banner = 'The site will be down for maintenance on Saturday from 08:00 to 10:00 (Paris time). Your progress is saved in your account, nothing is lost.', banner_level = 'info', banner_until = now() + interval '30 days', disabled_games = array['worms', 'among-us', 'touchdown-dynasty'], disabled_msg = 'This game is being fixed. Try again a bit later.' where id = 1;`);
  S.push('commit;');
  sql(S.join('\n'));
}

function seedEvents(U, days) {
  if (+sql("select count(*) from public.analytics_events where session_id like 'vas%'") > 1000) return;
  const users = [U.ann, U.bob].concat(U.all).filter(Boolean);
  const G = GAMES.map(g => `'${g}'`).join(','), UA = users.map(u => `'${u}'`).join(',');
  sql(`
drop table if exists va_ev;
create table va_ev (n bigserial primary key, t timestamptz, sid text, vid text, uid uuid, event text, game text, props jsonb, device text);
do $$
declare
  g text[] := array[${G}];
  us uuid[] := array[${UA}]::uuid[];
  cc text[] := array['FR','DE','US','GB','BE','CH','CA','ES','IT','PT','MA','NL'];
  cn text[] := array['France','Germany','United States','United Kingdom','Belgium','Switzerland','Canada','Spain','Italy','Portugal','Morocco','Netherlands'];
  rg text[] := array['Provence-Alpes-Côte d''Azur','Nordrhein-Westfalen','California','England','Bruxelles-Capitale','Genève','Québec','Comunidad de Madrid','Lombardia','Lisboa','Casablanca-Settat','Noord-Holland'];
  er text[] := array['TypeError: Cannot read properties of undefined (reading ''getBoundingClientRect'') at https://gameplaygames.web.app/gameplay/a-very-long-file-name-for-a-game-bundle.js:1:23456','ReferenceError: x is not defined','Script error.','Failed to fetch dynamically imported module: https://gameplaygames.web.app/gameplay/chunk-abcdef0123456789abcdef0123456789.js'];
  d int; i int; k int; n int; t0 timestamptz; sid text; vid text; uid uuid; dev text; gm text; dur int; act int; j int; ci int; f float;
begin
  perform setseed(0.27);
  for d in 0..${days} loop
    n := 6 + floor(random() * 14 + (${days} - d) * 0.12)::int;
    for i in 1..n loop
      sid := 'vas' || d || 'x' || i;
      vid := 'vav' || floor(random() * 140)::int;
      uid := case when random() < 0.55 then us[1 + floor(random() * array_length(us, 1))::int] else null end;
      dev := case when random() < 0.62 then 'desktop' when random() < 0.85 then 'phone' else 'tablet' end;
      t0 := (((now() at time zone 'Europe/Paris')::date - d)::timestamp + make_interval(mins => (7 * 60 + floor(random() * 15 * 60))::int)) at time zone 'Europe/Paris';
      if t0 > now() then t0 := now() - make_interval(mins => i); end if;
      ci := 1 + floor(random() * 12)::int;
      dur := 30 + floor(random() * random() * 5400)::int;
      insert into va_ev (t, sid, vid, uid, event, game, props, device) values
        (t0, sid, vid, uid, 'session', null, jsonb_build_object('os', case dev when 'desktop' then 'Windows' else 'Android' end, 'browser', 'Chrome', 'ref', case when random() < 0.5 then 'direct' else 'classroom.google.com' end), dev),
        (t0, sid, vid, uid, 'env_dev', null, jsonb_build_object('osv', case dev when 'desktop' then 'Windows 10' else 'Android 14' end, 'brv', 'Chrome 131', 'gpu', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Laptop GPU (0x00002757) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'cores', 8, 'mem', 8, 'model', case when dev = 'desktop' then null else 'SM-A546B Galaxy A54 5G' end), dev),
        (t0, sid, vid, uid, 'env_geo', null, jsonb_build_object('cc', cc[ci], 'country', cn[ci], 'region', rg[ci], 'net', '4g', 'ctype', case when random() < 0.7 then 'wifi' else 'cellular' end, 'tz', 'Europe/Paris', 'vpn', random() < 0.04), dev),
        (t0, sid, vid, uid, 'env_scr', null, jsonb_build_object('vw', case dev when 'desktop' then 1366 else 390 end, 'vh', case dev when 'desktop' then 768 else 844 end, 'dpr', 1, 'ptr', case dev when 'desktop' then 'fine' else 'coarse' end), dev),
        (t0 + interval '1 second', sid, vid, uid, 'view', null, jsonb_build_object('v', 'home'), dev),
        (t0 + interval '3 seconds', sid, vid, uid, 'vitals', null, jsonb_build_object('lcp', 400 + floor(random() * 4000), 'cls', round((random() * 0.3)::numeric, 3), 'inp', 40 + floor(random() * 500), 'fcp', 300 + floor(random() * 2000), 'ttfb', 50 + floor(random() * 900), 'load', 900 + floor(random() * 6000), 'rdy', 600 + floor(random() * 5000), 'v', 'home'), dev);
      if random() < 0.3 then
        insert into va_ev (t, sid, vid, uid, event, game, props, device) values (t0 + interval '4 seconds', sid, vid, uid, 'search', null, jsonb_build_object('q', case when random() < 0.3 then 'zzz nothing found here for a very long query' else g[1 + floor(random() * 10)::int] end, 'n', floor(random() * 4)::int), dev);
      end if;
      for k in 1..(1 + floor(random() * 3)::int) loop
        f := random();
        gm := g[1 + floor(f * f * array_length(g, 1))::int];
        act := 20 + floor(random() * random() * 2400)::int;
        insert into va_ev (t, sid, vid, uid, event, game, props, device) values
          (t0 + make_interval(secs => 5 + k * 10), sid, vid, uid, 'tile_click', gm, jsonb_build_object('src', 'grid', 'pos', k), dev),
          (t0 + make_interval(secs => 5 + k * 10), sid, vid, uid, 'game_open', gm, jsonb_build_object('v', sid || 'g' || k), dev),
          (t0 + make_interval(secs => 8 + k * 10), sid, vid, uid, 'game_launch', gm, jsonb_build_object('v', sid || 'g' || k, 'ms', 200 + floor(random() * 3000), 'lt', 300), dev);
        if random() < 0.85 then
          insert into va_ev (t, sid, vid, uid, event, game, props, device) values (t0 + make_interval(secs => 10 + k * 10), sid, vid, uid, 'game_play', gm, jsonb_build_object('v', sid || 'g' || k), dev);
          j := 120;
          while j < act and j < 2400 loop
            insert into va_ev (t, sid, vid, uid, event, game, props, device) values (t0 + make_interval(secs => 8 + k * 10 + j), sid, vid, uid, 'game_active', gm, jsonb_build_object('v', sid || 'g' || k, 'sec', j), dev);
            j := j + 120;
          end loop;
        end if;
        insert into va_ev (t, sid, vid, uid, event, game, props, device) values
          (t0 + make_interval(secs => 9 + k * 10 + act), sid, vid, uid, 'game_active', gm, jsonb_build_object('v', sid || 'g' || k, 'sec', act), dev),
          (t0 + make_interval(secs => 10 + k * 10 + act), sid, vid, uid, 'game_time', gm, jsonb_build_object('sec', act, 'fps', 30 + floor(random() * 31), 'fr', act * 50, 'sl', floor(random() * 5), 'lf', floor(random() * 3)), dev),
          (t0 + make_interval(secs => 10 + k * 10 + act), sid, vid, uid, 'game_quit', gm, jsonb_build_object('v', sid || 'g' || k, 'sec', act + 2, 'act', act, 'why', 'exit', 'rounds', 1 + floor(random() * 9), 'rs', 1, 'ab', 0), dev);
        if random() < 0.06 then
          insert into va_ev (t, sid, vid, uid, event, game, props, device) values (t0 + make_interval(secs => 12 + k * 10), sid, vid, uid, 'error', gm, jsonb_build_object('where', 'window', 'msg', er[1 + floor(random() * 4)::int]), dev);
        end if;
        if random() < 0.12 then
          insert into va_ev (t, sid, vid, uid, event, game, props, device) values
            (t0 + make_interval(secs => 14 + k * 10), sid, vid, uid, 'party_create', gm, jsonb_build_object('game', gm, 'size', 4, 'pub', 1, 'peer', 1, 'rt', 1), dev),
            (t0 + make_interval(secs => 15 + k * 10), sid, vid, uid, case when random() < 0.8 then 'party_join' else 'party_fail' end, gm, jsonb_build_object('game', gm, 'via', case when random() < 0.6 then 'peer' else 'rt-relay' end, 'ms', 200 + floor(random() * 9000), 'why', 'host-left'), dev),
            (t0 + make_interval(secs => 16 + k * 10 + act), sid, vid, uid, 'party_end', gm, jsonb_build_object('game', gm, 'role', 'host', 'sec', act, 'drops', floor(random() * 3), 'players', 2 + floor(random() * 6)), dev);
        end if;
      end loop;
      insert into va_ev (t, sid, vid, uid, event, game, props, device) values (t0 + make_interval(secs => dur), sid, vid, uid, 'sess_sum', null, jsonb_build_object('final', true, 'dur', dur, 'vis', dur, 'route', case when random() < 0.85 then 'direct' else 'relay' end, 'rq', 10, 'rqf', 0, 'rq5', 0, 'rq4', 0, 'rql', 0, 'rqt', 1000), dev);
    end loop;
  end loop;
end $$;
delete from va_ev where t > now();
insert into public.analytics_events (client_at, session_id, visitor_id, user_id, event, game_id, props, device) select now(), sid, vid, uid, event, game, props || jsonb_build_object('_n', n), device from va_ev order by n;
update public.analytics_events e set created_at = v.t, client_at = v.t, props = e.props - '_n' from va_ev v where e.session_id like 'vas%' and (e.props ->> '_n')::bigint = v.n;
drop table va_ev;
`);
}

async function seed() {
  const U = await seedUsers();
  seedRest(U);
  seedEvents(U, +(process.env.VA_DAYS || 120));
  console.log('seed: ' + sql(`select (select count(*) from public.profiles) || ' profiles, ' || (select count(*) from public.tickets) || ' tickets, ' || (select count(*) from public.user_reports) || ' reports, ' || (select count(*) from public.admin_log) || ' log lines, ' || (select count(*) from public.ideas) || ' ideas, ' || (select count(*) from public.analytics_events) || ' events'`));
}

const SIZES = { 1920: [1920, 1080], 1366: [1366, 768], 1280: [1280, 720], 1024: [1024, 768], phone: [390, 844, true], 1088: [1088, 768], 1376: [1376, 768] };
const WHO = { admin: 'dan', owner: 'owner' };
const SC = [];
const scr = (id, go, o = {}) => SC.push(Object.assign({ id, go }, o));
const ev = (p, f, a) => p.evaluate(f, a);
const admin = async x => { await x.hash('#/admin'); await x.p.waitForSelector('#adt tbody tr[data-uid]', { timeout: 60000 }).catch(() => {}); await sleep(900); };
const tab = t => async x => { await admin(x); await x.tap('[data-adtab="' + t + '"]'); await sleep(1500); };
const sub = (k, wait) => async x => { await tab('stats')(x); await x.tap('[data-stsub="' + k + '"]'); await x.p.waitForFunction(() => !document.querySelector('#adstats .sx-busy, #adstats .sk'), null, { timeout: wait || 60000 }).catch(() => {}); await sleep(1200); };
const card = un => async x => { await admin(x); await ev(x.p, u => { const r = [...document.querySelectorAll('#adt tbody tr[data-uid]')].find(r => r.textContent.includes('@' + u) || r.textContent.includes(u)); if (r) r.click(); }, un); await sleep(2500); };
scr('users', admin, { main: 1 });
scr('users-unbad', async x => { await admin(x); await ev(x.p, () => { const d = document.querySelector('#adunbad'); if (d) d.open = true; }); await sleep(600); });
scr('users-search', async x => { await admin(x); await x.p.fill('#adq', 'va_'); await sleep(800); });
scr('users-none', async x => { await admin(x); await x.p.fill('#adq', 'zzzzqqq'); await sleep(800); });
scr('users-locked', async x => { await admin(x); await x.p.selectOption('#adf', 'locked'); await sleep(800); });
scr('card-long', card('va_maximilian_schmid'), { main: 1, full: 1 });
scr('card-wide', card('va_wwwwwwwwwwwwwwwww'), { full: 1 });
scr('card-locked', card('va_locked_long'), { full: 1 });
scr('card-msgs', async x => { await card('ann_player')(x); await x.tap('#adcshow'); await sleep(2500); }, { full: 1 });
scr('card-nouser', card('no.username.at.all'), {});
scr('create', async x => { await admin(x); await x.tap('[data-adnew]'); await sleep(700); }, { main: 1 });
scr('create-err', async x => { await admin(x); await x.tap('[data-adnew]'); await sleep(500); await x.p.fill('#anem', 'not an email'); await x.p.fill('#anun', 'a'); await x.p.fill('#anpw', 'x'); await x.tap('#adnews'); await sleep(900); });
scr('tickets', tab('tickets'), { main: 1 });
scr('ticket-open', async x => { await tab('tickets')(x); await x.tap('#tka .tk-item'); await sleep(1500); }, { full: 1 });
scr('st-ov', sub('ov'), { main: 1, full: 1 });
scr('st-act', sub('act'), { full: 1 });
scr('st-use', sub('use'), { full: 1 });
scr('st-perf', sub('perf'), { full: 1 });
scr('st-err', sub('err'), { full: 1 });
scr('st-par', sub('par'), { full: 1 });
scr('st-hl', sub('hl'), { full: 1 });
scr('st-ins', sub('ins', 120000), { full: 1 });
scr('st-data', sub('data', 120000), { main: 1, full: 1 });
scr('st-data-custom', async x => { await sub('data', 120000)(x); await ev(x.p, () => { const s = document.querySelector('[data-sdf="range"]'); if (s) { s.value = 'c'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); await sleep(2500); });
scr('st-7', async x => { await sub('ov')(x); await x.tap('[data-strng="7"]'); await sleep(3000); });
scr('log', tab('log'), { main: 1, full: 1 });
scr('site', tab('site'), { main: 1, full: 1 });
scr('ideas', tab('ideas'), { main: 1 });
scr('idea-open', async x => { await tab('ideas')(x); await x.tap('.ida-item'); await sleep(1500); }, { full: 1 });
scr('diag', async x => { await admin(x); if (await x.p.$('[data-adtab="diag"]')) { await x.tap('[data-adtab="diag"]'); await sleep(2000); } }, { owner: 1 });

function vaAudit(o) {
  const W = innerWidth, H = innerHeight, out = [], seen = new Set();
  const nm = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const where = e => { const p = []; for (let x = e; x && x !== document.body && p.length < 4; x = x.parentElement) p.unshift(nm(x)); return p.join(' > '); };
  const add = (k, e, d) => { const id = k + '|' + where(e); if (seen.has(id) || out.length > 200) return; seen.add(id); const r = e.getBoundingClientRect(); out.push({ k, at: where(e), d: String(d == null ? '' : d).slice(0, 160), r: [Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)] }); };
  const root = document.querySelector('#vAdmin');
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05 || x.hidden) return false; } return true; };
  const txt = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
  const titled = e => { for (let x = e; x && x !== root; x = x.parentElement) if (x.getAttribute('title') || x.getAttribute('aria-label') && x.tagName !== 'SECTION') return true; return false; };
  if (document.documentElement.scrollWidth > W + 1) add('hscroll', document.documentElement, document.documentElement.scrollWidth + ' > ' + W);
  const scope = [...document.querySelectorAll('#vAdmin *, dialog[open] *, .toast *, .tw *')].filter(e => !e.closest('svg, script, style, [aria-hidden="true"], .sk'));
  const clipOf = e => { let h = null; for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (/auto|scroll/.test(c.overflowX)) return { x, s: 1 }; if (!h && /hidden|clip/.test(c.overflowX)) h = { x, s: 0 }; } return h; };
  for (const e of scope) {
    if (!vis(e)) continue;
    const c = getComputedStyle(e), r = e.getBoundingClientRect(), t = txt(e), pe = e.parentElement, pc = pe ? getComputedStyle(pe) : null, abs = /absolute|fixed/.test(c.position);
    if (t) {
      if (/\bundefined\b|\bNaN\b|\bnull\b|\[object Object\]|\{[a-z]{1,8}\}/.test(t)) add('token', e, t);
      if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(c.overflowX)) add(c.textOverflow === 'ellipsis' && !/flex|grid/.test(c.display) ? (titled(e) ? 'ellipsis' : 'ellipsis-notitle') : 'clip-x', e, t + ' (' + e.scrollWidth + '>' + e.clientWidth + ')');
      else if (e.scrollHeight > e.clientHeight + 2 && /hidden|clip/.test(c.overflowY) && c.webkitLineClamp === 'none' && e.clientHeight > 0) add('clip-y', e, t + ' (' + e.scrollHeight + '>' + e.clientHeight + ')');
      else if (e.scrollWidth > e.clientWidth + 4 && c.display !== 'inline' && c.overflowX === 'visible' && e.clientWidth > 0) add('spill', e, t + ' (' + e.scrollWidth + '>' + e.clientWidth + ')');
      if (parseFloat(c.fontSize) < 10.5 && !e.closest('svg')) add('tiny', e, c.fontSize + ' ' + t.slice(0, 30));
      if (/^(TD|TH)$/.test(e.tagName) || e.closest('td,th') && c.display !== 'inline') { const cell = e.closest('td,th'), rg = document.createRange(); rg.selectNodeContents(e); const lines = new Set([...rg.getClientRects()].map(q => Math.round(q.top))).size; if (cell && cell.getBoundingClientRect().width < 64 && lines >= 3 && t.length > 6) add('squeezed', cell, Math.round(cell.getBoundingClientRect().width) + 'px, ' + lines + ' lines: ' + t.slice(0, 40)); }
    }
    if (!abs && pe && pc && pc.overflowX === 'visible' && pe !== root && r.width > 2) { const pr = pe.getBoundingClientRect(); if (r.right > pr.right + 3 && pr.width > 0 && !/inline/.test(c.display) && !e.closest('[class*="scroll"]')) { const cl = clipOf(e); if (!cl || !cl.s) add('wider', e, Math.round(r.width) + ' in ' + Math.round(pr.width) + ' (' + nm(pe) + ')'); } }
    if (r.right > W + 1 && !abs) { const cl = clipOf(e); if (!cl || !cl.s) add('offscreen', e, Math.round(r.left) + '..' + Math.round(r.right)); }
    if (/^(svg|canvas)$/i.test(e.tagName)) {}
    if (o.phone && /^(BUTTON|A|SELECT|INPUT)$/.test(e.tagName) && (r.height < 30 || r.width < 30) && !e.closest('table')) add('target', e, Math.round(r.width) + 'x' + Math.round(r.height));
  }
  for (const s of document.querySelectorAll('#vAdmin svg, #vAdmin canvas')) {
    if (!vis(s)) continue;
    const cardE = s.closest('.st-card, .sd-card, .tile, .apc-card, .ins-c'); if (!cardE) continue;
    const r = s.getBoundingClientRect(), cr = cardE.getBoundingClientRect();
    if (r.right > cr.right + 1 || r.left < cr.left - 1) add('chart-wide', s, Math.round(r.width) + ' in card ' + Math.round(cr.width));
  }
  for (const g of document.querySelectorAll('#vAdmin .tiles, #vAdmin .st-grid, #vAdmin .apc-q, #vAdmin .ins-kpis, #vAdmin .sx-kpis, #vAdmin .mx-k, #vAdmin .sd-grid')) {
    if (!vis(g)) continue;
    const K = [...g.children].filter(vis), rows = {};
    K.forEach(k => { const t = Math.round(k.getBoundingClientRect().top); (rows[t] = rows[t] || []).push(k); });
    Object.values(rows).forEach(R => { if (R.length < 2) return; const hs = R.map(k => Math.round(k.getBoundingClientRect().height)); if (Math.max(...hs) - Math.min(...hs) > 3) add('uneven', g, hs.join('/')); });
  }
  const seenPair = new Set();
  for (const e of scope) {
    if (!vis(e) || !e.parentElement) continue;
    const c = getComputedStyle(e); if (/absolute|fixed|sticky/.test(c.position) || c.display === 'contents' || /^(I|S|EM|B|SMALL|SPAN|CODE)$/.test(e.tagName) && c.display === 'inline') continue;
    const sib = [...e.parentElement.children].filter(s => s !== e && vis(s) && !/absolute|fixed|sticky/.test(getComputedStyle(s).position) && !s.closest('svg'));
    const a = e.getBoundingClientRect();
    for (const s of sib) {
      const b = s.getBoundingClientRect(), ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 3 && oy > 3) { const k = [where(e), where(s)].sort().join('|'); if (!seenPair.has(k)) { seenPair.add(k); add('overlap', e, nm(s) + ' ' + Math.round(ox) + 'x' + Math.round(oy)); } }
    }
  }
  for (const d of document.querySelectorAll('dialog[open], .adm-dlg[open]')) { const r = d.getBoundingClientRect(); if ((r.bottom > H + 1 || r.top < -1) && d.scrollHeight <= d.clientHeight) add('dialog-tall', d, Math.round(r.top) + '..' + Math.round(r.bottom)); }
  const sc = [...document.querySelectorAll('#vAdmin *')].filter(e => { const c = getComputedStyle(e); return /auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 4 && vis(e); });
  sc.forEach(e => { let p = e.parentElement; while (p && p !== document.body) { if (sc.includes(p)) { add('nested-scroll', e, 'inside ' + nm(p)); break; } p = p.parentElement; } });
  return out;
}

async function combo(b, c, report) {
  const [w, h, mobile] = SIZES[c.size], z = c.zoom || 1;
  const vp = { viewport: { width: Math.round(w / z), height: Math.round(h / z) }, dpr: z, mobile: !!mobile };
  const init = ([lang, theme]) => { try { localStorage.setItem('gameplay:lang', lang); const v = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); v.prefs = Object.assign(v.prefs || {}, { theme }); localStorage.setItem('gameplay:v1', JSON.stringify(v)); localStorage.setItem('gameplay:seen', '999'); } catch (e) {} };
  const v = await lib.player(b, WHO[c.role], Object.assign({ setup: x => x.ctx.addInitScript(init, [c.lang, c.theme]) }, vp));
  if (process.env.VA_MOTION !== '1') await v.page.emulateMedia({ reducedMotion: 'reduce' });
  const p = v.page, tag = [c.role, c.size + (z !== 1 ? '@' + z : ''), c.theme, c.lang].join('-'), dir = path.join(OUT, 'shots', tag);
  const fresh = async () => { await p.goto(new URL('', lib.BASE).href); await v.ready(); await p.evaluate(([lang, theme]) => { if (window.gpI18n && gpI18n.lang !== lang) gpI18n.set(lang); const t = document.querySelector('#smenu .seg button[data-t="' + theme + '"]'); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); const cl = document.querySelector('#clmodal:not([hidden]) [data-close], .cl-x'); if (cl) cl.click(); }, [c.lang, c.theme]); await sleep(700); };
  const x = { p, v, c, fallback: [] };
  x.tap = async sel => { const el = p.locator(sel).first(); try { await el.click({ timeout: 3000 }); } catch (e) { const ok = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel); x.fallback.push(sel + (ok ? ' (not clickable)' : ' (missing)')); } };
  x.hash = async hsh => { await p.evaluate(hh => { location.hash = hh; }, hsh); await sleep(800); };
  for (const s of SC) {
    if ((c.main && !s.main) || (s.owner && c.role !== 'owner') || (process.env.VA_ONLY && !new RegExp(process.env.VA_ONLY).test(s.id))) continue;
    x.fallback = [];
    let err = null, iss = [], shot = null;
    try { await fresh(); await s.go(x); } catch (e) { err = String(e.message || e).split('\n')[0].slice(0, 200); }
    if (s.full) { try { await p.evaluate(async () => { const H = document.documentElement.scrollHeight; for (let y = 0; y < H; y += innerHeight * 0.7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 300)); }); } catch (e) {} }
    try { iss = await p.evaluate(vaAudit, { phone: !!mobile }); } catch (e) { err = err || 'audit: ' + e.message; }
    if (process.env.VA_SHOTS !== '0') { try { fs.mkdirSync(dir, { recursive: true }); shot = path.join(dir, s.id + '.png'); await p.screenshot({ path: shot, fullPage: !!s.full && process.env.VA_FULL !== '0', timeout: 120000 }); } catch (e) {} }
    report.push({ combo: tag, screen: s.id, shot, err, click: x.fallback, issues: iss });
    process.stdout.write(err || iss.length ? '!' : '.');
  }
  await v.close();
}

function plan() {
  const P = [];
  for (const role of list('VA_ROLES', 'owner')) for (const size of list('VA_SIZES', '1366')) for (const theme of list('VA_THEMES', 'light')) for (const lang of list('VA_LANGS', 'en')) for (const zoom of list('VA_ZOOMS', '1')) P.push({ role, size, theme, lang, zoom: +zoom, main: process.env.VA_MAIN === '1' });
  return P;
}

function summary(report) {
  const by = {};
  report.forEach(r => (r.err ? [{ k: 'error', at: r.err, d: '' }] : []).concat(r.issues, r.click.map(c => ({ k: 'click', at: c, d: '' }))).forEach(i => { const key = i.k + ' | ' + i.at; (by[key] = by[key] || { d: i.d, n: [] }).n.push(r.combo + '/' + r.screen); }));
  const lines = Object.keys(by).sort().map(k => k + '\n    ' + (by[k].d ? by[k].d + '\n    ' : '') + by[k].n.length + 'x: ' + by[k].n.slice(0, 8).join(', '));
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, 'summary.txt'), lines.join('\n'));
}

async function resize() {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await lib.launch(), found = {}, ids = list('VA_ONLY_R', 'users,card-long,st-ov,st-act,st-use,st-perf,st-par,st-hl,st-ins,st-data,log,site,ideas,ticket-open');
  const v = await lib.player(b, 'owner', { viewport: { width: 1024, height: 768 }, setup: x => x.ctx.addInitScript(() => { try { localStorage.setItem('gameplay:lang', 'en'); localStorage.setItem('gameplay:seen', '999'); } catch (e) {} }) });
  await v.page.emulateMedia({ reducedMotion: 'reduce' });
  const p = v.page, x = { p, v, fallback: [] };
  x.tap = async sel => { try { await p.locator(sel).first().click({ timeout: 3000 }); } catch (e) { await p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); }, sel); } };
  x.hash = async hh => { await p.evaluate(z => { location.hash = z; }, hh); await sleep(800); };
  for (const s of SC.filter(s => ids.includes(s.id))) {
    await p.setViewportSize({ width: 1024, height: 768 });
    try { await p.goto(new URL('', lib.BASE).href); await v.ready(); await s.go(x); } catch (e) { console.log(s.id + ': ' + e.message.split('\n')[0]); continue; }
    for (let w = 1024; w <= 1920; w += +(process.env.VA_STEP || 24)) {
      await p.setViewportSize({ width: w, height: 768 }); await sleep(250);
      const iss = await p.evaluate(vaAudit, {}).catch(() => []);
      iss.filter(i => !/^(tiny|token|ellipsis)$/.test(i.k)).forEach(i => { const k = s.id + ' | ' + i.k + ' | ' + i.at; (found[k] = found[k] || { d: i.d, w: [] }).w.push(w); });
    }
    process.stdout.write('.');
  }
  await b.close();
  const lines = Object.keys(found).sort().map(k => k + '\n    ' + found[k].d + '\n    at ' + found[k].w[0] + '..' + found[k].w[found[k].w.length - 1] + ' (' + found[k].w.length + ' widths)');
  fs.writeFileSync(path.join(OUT, 'resize.txt'), lines.join('\n'));
  console.log('\n' + lines.join('\n'));
}

async function walk() {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await lib.launch();
  const report = [];
  for (const c of plan()) { process.stdout.write('\n' + JSON.stringify(c) + ' '); try { await combo(b, c, report); } catch (e) { report.push({ combo: JSON.stringify(c), screen: '-', err: String(e.message).slice(0, 300), issues: [], click: [] }); } summary(report); }
  await b.close();
  console.log('\nscreens: ' + report.length + '\nreport: ' + path.join(OUT, 'summary.txt'));
}

const CK = [];
const ck = (name, size, go, fn, o = {}) => CK.push(Object.assign({ name, size, go, fn }, o));
const selFits = s => { const o = s.options[s.selectedIndex]; if (!o) return true; const c = getComputedStyle(s), m = document.createElement('span'); m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + c.font; m.textContent = o.textContent; document.body.append(m); const w = m.getBoundingClientRect().width; m.remove(); return w + parseFloat(c.paddingLeft) + 22 <= s.clientWidth; };
ck('ms-input', '1366', tab('log'), () => { const i = document.querySelector('#admsq'), c = getComputedStyle(i); return { ok: parseFloat(c.borderTopLeftRadius) >= 8 && parseFloat(c.fontSize) >= 14 && i.getBoundingClientRect().height >= 40 && c.borderTopColor !== 'rgb(0, 0, 0)' && c.borderTopColor !== 'rgb(118, 118, 118)', d: [c.borderTopLeftRadius, c.fontSize, c.borderTopColor, Math.round(i.getBoundingClientRect().height)].join(' ') }; });
ck('card-q', '1366', card('va_maximilian_schmid'), () => { const B = [...document.querySelectorAll('#adpq b')], cut = B.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent); return { ok: B.length === 6 && !cut.length, d: cut.join(', ') || B.length + ' values' }; });
ck('card-kv', '1366', card('va_maximilian_schmid'), () => { const S = [...document.querySelectorAll('#adpd details[open] .apc-kv > span')], two = S.filter(s => { const g = document.createRange(); g.selectNodeContents(s); return new Set([...g.getClientRects()].map(r => Math.round(r.top))).size > 1; }).map(s => s.textContent); return { ok: S.length > 5 && !two.length, d: two.join(', ') || S.length + ' labels' }; });
ck('reports', '1366', tab('log'), () => { const t = document.querySelector('#adab .ab-t'), tw = t.closest('.adm-tw'), bad = [...t.querySelectorAll('.ab-acts .btn2')].filter(b => { const r = b.getBoundingClientRect(), c = b.closest('td').getBoundingClientRect(); return r.right > c.right + 1 || r.left < c.left - 1; }).length; return { ok: tw.scrollWidth <= tw.clientWidth + 1 && !bad, d: tw.scrollWidth + ' / ' + tw.clientWidth + ', clipped buttons ' + bad }; });
ck('tiles-align', '1366', sub('ov'), () => { const B = [...document.querySelectorAll('#adstats .st-tiles .tile > b')].map(b => Math.round(b.getBoundingClientRect().top)), rows = {}; [...document.querySelectorAll('#adstats .st-tiles .tile')].forEach((t, i) => { const k = Math.round(t.getBoundingClientRect().top); (rows[k] = rows[k] || []).push(B[i]); }); const bad = Object.values(rows).filter(r => Math.max(...r) - Math.min(...r) > 1); return { ok: B.length > 3 && !bad.length, d: JSON.stringify(Object.values(rows)) }; });
ck('sd-select', '1366', sub('data', 120000), new Function('return (' + selFits + ')(document.querySelector(\'[data-sdf="acct"]\')) ? { ok: true, d: "fits" } : { ok: false, d: document.querySelector(\'[data-sdf="acct"]\').clientWidth + "px" }'));
ck('titles', '1366', async x => { await admin(x); await x.p.fill('#adq', 'maximilian'); await sleep(700); }, () => { const L = [...document.querySelectorAll('#adt tbody td, #adt tbody td .adm-wn b')].filter(e => e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]') && !e.querySelector('[title]')); return { ok: !L.length, d: L.map(e => e.textContent.slice(0, 30)).join(' | ') }; });
ck('tk-title', '1366', tab('tickets'), () => { const L = [...document.querySelectorAll('#tka .tk-it b')].filter(e => e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]')); return { ok: document.querySelectorAll('#tka .tk-it b').length > 5 && !L.length, d: L.length + ' cut without title' }; });
ck('ida-title', '1366', tab('ideas'), () => { const L = [...document.querySelectorAll('.ida-item b')].filter(e => e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]')); return { ok: document.querySelectorAll('.ida-item b').length > 5 && !L.length, d: L.length + ' cut without title' }; });
ck('wheel', '1366', card('va_maximilian_schmid'), () => { const L = ['#adusers .adm-tw', '#adpg', '#adph'].map(s => document.querySelector(s)).filter(Boolean).map(e => getComputedStyle(e).overscrollBehaviorY); return { ok: L.length === 3 && L.every(v => v === 'auto'), d: L.join(' ') }; });
ck('ins-ell', '1366', sub('perf'), () => { const L = [...document.querySelectorAll('#adstats .ins-bk')].filter(e => e.scrollWidth > e.clientWidth + 1 && /flex|grid/.test(getComputedStyle(e).display) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())); return { ok: document.querySelectorAll('#adstats .ins-bk').length > 5 && !L.length, d: L.length + ' cut without ellipsis' + (L[0] ? ': ' + L[0].textContent.slice(0, 40) : '') }; });
ck('search-pill', '1366', sub('ov'), () => { const P = [...document.querySelectorAll('#adstats .ins-bk .adm-pill')], bad = P.filter(p => p.getBoundingClientRect().right > p.closest('.ins-bk').getBoundingClientRect().right + 1); return { ok: P.length > 0 && !bad.length, d: bad.length + ' of ' + P.length + ' pills cut' }; });
ck('top-title', '1024', sub('ov'), () => { const L = [...document.querySelectorAll('#adstats .sx-tpn b, #adstats .sx-tpn small')].filter(e => e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]')); return { ok: document.querySelectorAll('#adstats .sx-tpn b').length > 2 && !L.length, d: L.length + ' cut without title' + (L[0] ? ': ' + L[0].textContent : '') }; });
ck('card-name', '1024', card('va_wwwwwwwwwwwwwwwww'), () => { const n = document.querySelector('#adpn'); return { ok: n.scrollWidth <= n.clientWidth + 1 || n.title === n.textContent, d: n.scrollWidth + '>' + n.clientWidth + ' title "' + n.title + '"' }; });
ck('sd-squeeze', '1366', sub('data', 120000), () => { const L = [...document.querySelectorAll('.sd-tab td')].filter(td => { const r = td.getBoundingClientRect(); return r.width > 0 && r.width < 64 && td.textContent.trim().length > 6 && r.height > 3 * 17 + 14; }); return { ok: document.querySelectorAll('.sd-tab td').length > 50 && !L.length, d: L.length + ' squeezed cells' + (L[0] ? ': ' + L[0].textContent + ' ' + Math.round(L[0].getBoundingClientRect().width) + 'px' : '') }; });
const selH = () => { const S = [...document.querySelectorAll('#vAdmin select, dialog[open] select')].filter(s => s.getBoundingClientRect().width > 0), low = S.filter(s => s.getBoundingClientRect().height < 34); return { ok: S.length > 0 && !low.length, d: S.length + ' selects, low: ' + low.map(s => (s.id || s.dataset.sdf) + ' ' + Math.round(s.getBoundingClientRect().height)).join(', ') }; };
ck('sel-data', 'phone', sub('data', 120000), selH);
ck('sel-create', 'phone', async x => { await admin(x); await x.tap('[data-adnew]'); await sleep(700); }, selH);
ck('sel-card', 'phone', card('va_maximilian_schmid'), selH);
const rowAlign = sel => { const rows = {}; [...document.querySelectorAll(sel)].filter(t => t.getBoundingClientRect().width > 0).forEach(t => { const k = Math.round(t.getBoundingClientRect().top), b = t.querySelector(':scope > b'); if (b) (rows[k] = rows[k] || []).push(Math.round(b.getBoundingClientRect().top - t.getBoundingClientRect().top)); }); const R = Object.values(rows).filter(r => r.length > 1), bad = R.filter(r => Math.max(...r) - Math.min(...r) > 1); return { ok: R.length > 0 && !bad.length, d: JSON.stringify(R) }; };
ck('gk-align', 'phone', sub('ov'), rowAlign, { arg: '#adstats .sx-gc > .sx-gk' });
const wordsFit = sel => { const T = [...document.querySelectorAll(sel)].filter(t => t.getBoundingClientRect().width > 0), split = t => { const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const re = /\S+/g; for (let m; (m = re.exec(n.textContent));) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); if (new Set([...g.getClientRects()].map(r => Math.round(r.top))).size > 1) return m[0]; } } return ''; }, bad = T.map(split).filter(Boolean); return { ok: T.length > 3 && !bad.length, d: bad.length + ' of ' + T.length + ' cells break a word' + (bad[0] ? ': ' + bad[0] : '') }; };
ck('reports-words', 'phone', tab('log'), wordsFit, { arg: '#adab .ab-t tbody td:nth-child(3)' });
ck('reports-words', '1024', tab('log'), wordsFit, { arg: '#adab .ab-t tbody td:nth-child(3)' });
const repCells = () => { const t = document.querySelector('#adab .ab-t'), bad = [...t.querySelectorAll('.ab-acts .btn2')].filter(b => { const r = b.getBoundingClientRect(), c = b.closest('td').getBoundingClientRect(); return r.right > c.right + 1 || r.left < c.left - 1; }).length, cut = [...t.querySelectorAll('tbody td')].filter(d => d.scrollWidth > d.clientWidth + 1), thin = [...t.querySelectorAll('tbody td')].filter(d => d.querySelector('.al-u') && d.getBoundingClientRect().width < 120); return { ok: !bad && !cut.length && !thin.length, d: 'clipped buttons ' + bad + ', cut cells ' + cut.length + (cut[0] ? ' (' + cut[0].textContent.slice(0, 30) + ')' : '') + ', thin name cells ' + thin.length }; };
ck('report-cells', '1366', tab('log'), repCells);
ck('report-cells', '1024', tab('log'), repCells);
const evenRows = sel => { const rows = {}; [...document.querySelectorAll(sel)].filter(t => t.getBoundingClientRect().width > 0).forEach(t => { const k = Math.round(t.getBoundingClientRect().top); rows[k] = (rows[k] || 0) + 1; }); const n = Object.values(rows); return { ok: n.length > 0 && n.every(x => x === n[0]), d: n.join('+') }; };
for (const s of ['1024', '1280', '1366', 'phone']) ck('head-tiles', s, admin, evenRows, { arg: '.adm-tiles > .tile' });
ck('gate-text', '1366', async x => { await tab('site')(x); await sleep(1500); }, () => { const t = (document.querySelector('#sfpw') || {}).textContent || ''; return { ok: t.length > 20 && !/Since Never/.test(t), d: (t.match(/[^.]*straight in[^.]*\./) || [''])[0].trim() }; });
const roleOnce = async x => { await card('va_player_05')(x); await x.p.evaluate(() => document.querySelector('#adpanel [data-adrole="admin"]').click()); await sleep(300); };
const roleFit = () => { const R = document.querySelector('#adpanel .apc-role'), rr = R.getBoundingClientRect(), B = [...R.querySelectorAll('.btn2')].filter(b => !b.hidden), W = B.map(b => Math.round(b.getBoundingClientRect().width)), bad = B.filter(b => b.getBoundingClientRect().right > rr.right + 1 || b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1); return { ok: B.some(b => b.classList.contains('dangerfill')) && !bad.length && Math.max(...W) - Math.min(...W) <= 1, d: W.join('/') + ' ' + B.map(b => b.textContent).join(' | ') + (bad.length ? ' overflow' : '') }; };
ck('role-confirm', 'phone', roleOnce, roleFit);
ck('role-confirm', '1366', roleOnce, roleFit);

ck('risk-name', '1024', sub('ins', 120000), () => { const N = [...document.querySelectorAll('#adstats .sx-tpn')].filter(e => e.offsetParent), thin = N.filter(e => e.getBoundingClientRect().width < 60); return { ok: N.length > 3 && !thin.length, d: thin.length + ' of ' + N.length + ' names under 60 px' + (thin[0] ? ' (' + Math.round(thin[0].getBoundingClientRect().width) + ' px ' + thin[0].textContent.slice(0, 20) + ')' : '') }; });
ck('legend-title', '1376', sub('ov'), () => { const L = [...document.querySelectorAll('#adstats .sx-dr span')], cut = L.filter(e => e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]')); return { ok: L.length > 2 && !cut.length, d: cut.length + ' cut without title' + (cut[0] ? ': ' + cut[0].textContent : '') }; });
ck('tk-meta', '1088', async x => { await tab('tickets')(x); await x.p.evaluate(() => { const i = [...document.querySelectorAll('#tka .tk-item')].find(e => /no\.username|@example/.test(e.textContent)); (i || document.querySelector('#tka .tk-item')).click(); }); await sleep(1500); }, () => { const m = document.querySelector('#tka .tk-meta'), r = m.getBoundingClientRect(), bad = [...m.children].filter(c => c.getBoundingClientRect().right > r.right + 1); return { ok: m.children.length > 1 && !bad.length, d: bad.map(c => c.textContent + ' ' + Math.round(c.getBoundingClientRect().width) + ' in ' + Math.round(r.width)).join(', ') || 'fits' }; });

ck('sd-words', 'phone', sub('data', 120000), wordsFit, { arg: '.sd-tab td:not(:has(.sd-det))' });
ck('sd-words', '1366', sub('data', 120000), wordsFit, { arg: '.sd-tab td:not(:has(.sd-det))' });

ck('donut-label', '1366', sub('ov'), () => { const S = [...document.querySelectorAll('#adstats .sx-dc small')], cut = S.filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1); return { ok: S.length > 0 && !cut.length, d: S.map(e => e.textContent + ' ' + e.scrollWidth + '/' + e.clientWidth).join(', ') }; }, { lang: 'de' });
ck('table-jump', '1366', async x => { const u = '**/rpc/admin_username_problems*', d = r => setTimeout(() => r.continue().catch(() => {}), 700); await x.p.route(u, d); await x.p.evaluate(() => { window.__tj = []; const f = () => { const r = document.querySelector('#adt tbody tr[data-uid]'); if (r) window.__tj.push(Math.round(r.getBoundingClientRect().top + scrollY)); if (window.__tj.length < 400) requestAnimationFrame(f); }; f(); }); await admin(x); await sleep(3000); await x.p.unroute(u, d); }, () => { const T = [...new Set(window.__tj)]; return { ok: T.length === 1, d: T.length ? 'first row at ' + T.join(' then ') : 'no rows' }; });
const tapArea = sel => { const E = [...document.querySelectorAll(sel)].filter(e => e.offsetParent).slice(0, 6), bad = [], co = matchMedia('(pointer:coarse)').matches; for (const e of E) { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), cx = r.left + r.width / 2; if ([r.top - 3, r.bottom + 3].some(y => { const h = document.elementFromPoint(cx, y); return !h || !e.contains(h); })) bad.push(e.className + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); } return { ok: co && E.length > 0 && !bad.length, d: (co ? 'coarse' : 'fine') + ', ' + bad.length + ' of ' + E.length + ' without 3 px of tap room' + (bad[0] ? ': ' + bad[0] : '') }; };
ck('tap-area', 'phone', card('va_maximilian_schmid'), tapArea, { arg: '#adpdl .adm-cp' });
ck('tap-area', 'phone', sub('data', 120000), tapArea, { arg: '.sd-csv, .sd-more' });
ck('tap-area', 'phone', async x => { await tab('site')(x); await sleep(1500); }, tapArea, { arg: '.sfa-row > .sw' });

async function check() {
  const only = process.env.VA_CHECK ? new RegExp(process.env.VA_CHECK) : null, res = [];
  if (!sql("select 1 from public.profiles where username = 'va_maximilian_schmid'")) await seed();
  const b = await lib.launch();
  const by = {};
  CK.filter(c => !only || only.test(c.name)).forEach(c => { const k = c.size + '|' + (c.lang || 'en') + '|' + (c.theme || 'light'); (by[k] = by[k] || []).push(c); });
  for (const k of Object.keys(by)) {
    const [size, lang, theme] = k.split('|'), [w, h, mobile] = SIZES[size];
    const v = await lib.player(b, 'owner', { viewport: { width: w, height: h }, mobile: !!mobile, setup: x => x.ctx.addInitScript(([l, t]) => { try { localStorage.setItem('gameplay:lang', l); localStorage.setItem('gameplay:seen', '999'); const o = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); o.prefs = Object.assign(o.prefs || {}, { theme: t }); localStorage.setItem('gameplay:v1', JSON.stringify(o)); } catch (e) {} }, [lang, theme]) });
    await v.page.emulateMedia({ reducedMotion: 'reduce' });
    const p = v.page, x = { p, v, fallback: [] };
    x.tap = async sel => { try { await p.locator(sel).first().click({ timeout: 3000 }); } catch (e) { await p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); }, sel); } };
    x.hash = async hh => { await p.evaluate(z => { location.hash = z; }, hh); await sleep(800); };
    for (const c of by[k]) {
      let r;
      try { await p.goto(new URL('', lib.BASE).href); await v.ready(); await p.evaluate(l => { if (window.gpI18n && gpI18n.lang !== l) gpI18n.set(l); }, lang); await sleep(500); await c.go(x); r = await p.evaluate(c.fn, c.arg); } catch (e) { r = { ok: false, d: 'error: ' + String(e.message).split('\n')[0].slice(0, 160) }; }
      res.push([c.name, size, r.ok, r.d]);
      console.log((r.ok ? 'PASS ' : 'FAIL ') + c.name + ' (' + size + ' ' + lang + ') ' + (r.d || ''));
    }
    await v.close();
  }
  await b.close();
  const bad = res.filter(r => !r[2]).length;
  console.log((bad ? 'FAIL ' : 'PASS ') + (res.length - bad) + '/' + res.length);
  process.exit(bad ? 1 : 0);
}

module.exports = { seed, VA, vaAudit };
if (require.main === module) {
  const cmd = process.argv[2] || 'check';
  (async () => {
    if (cmd === 'seed') await seed();
    else if (cmd === 'seed-users') await seedUsers();
    else if (cmd === 'walk') await walk();
    else if (cmd === 'resize') await resize();
    else await check();
  })().catch(e => { console.error(e); process.exit(1); });
}
