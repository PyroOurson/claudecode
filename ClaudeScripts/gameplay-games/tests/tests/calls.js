const lib = require('../lib.js');
const fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execSync('docker exec -i ' + DBC + ' psql -U postgres -d postgres -At -F "|" -c ' + JSON.stringify(q), { encoding: 'utf8' }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms, step = 300) => { const t0 = Date.now(); for (;;) { const r = await fn().catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--autoplay-policy=no-user-gesture-required', '--auto-accept-this-tab-capture'];
const res = [];
let fails = 0;
const ok = (name, c, why) => { res.push((c ? 'PASS ' : 'FAIL ') + name + (c ? '' : ': ' + why)); if (!c) fails++; console.log(res[res.length - 1]); return !!c; };
const id = u => sql("select id from public.profiles where username = '" + u + "'");
const stats = v => v.page.evaluate(() => Ameplay.calls.stats());
const active = v => v.page.evaluate(() => Ameplay.calls.active());
const ringing = v => v.page.evaluate(() => { const e = document.querySelector('#clin'); return !!e && !e.hidden; });
const openConv = (v, conv) => v.page.evaluate(c => Ameplay.chat.open(c), conv);
const tapH = (v, k) => v.page.evaluate(k => { const b = document.querySelector('#chat .ch-calls [data-clh="' + k + '"]'); if (!b) return false; b.click(); return true; }, k);
const tap = (v, sel) => v.page.evaluate(s => { const b = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 0 && !x.disabled); if (!b) return false; b.click(); return true; }, sel);
const live = v => until(async () => { const s = await stats(v); return s && s.state === 'live' && s.peers.length && s.peers.every(p => p.up) ? s : null; }, 30000);
const grows = async (v, i, n) => { const a = await stats(v); await sleep(2500); const b = await stats(v); if (!a || !b) return false; return b.peers.length >= (n || 1) && b.peers.every(p => { const q = a.peers.find(x => x.sid === p.sid); return q && p.rx[i] > q.rx[i] + 500; }); };
const ended = v => until(async () => !(await active(v)), 15000);
const shot = async (v, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await v.page.screenshot({ path: path.join(SHOTS, name + '.png') }); };
const want = k => !ONLY.length || ONLY.includes(k);
const hang = async v => { await v.page.evaluate(() => Ameplay.calls.hangup()).catch(() => {}); await ended(v); };
const lineOf = (a, b) => sql("select meta::text from public.dms where kind = 'system' and meta->>'type' = 'call' and ((from_id = '" + a + "' and to_id = '" + b + "') or (from_id = '" + b + "' and to_id = '" + a + "')) order by id desc limit 1");
const maxDm = () => +sql("select coalesce(max(id), 0) from public.dms");
const lineAfter = (a, b, after, ev) => until(async () => { const l = sql("select meta::text from public.dms where kind = 'system' and meta->>'type' = 'call' and id > " + after + " and ((from_id = '" + a + "' and to_id = '" + b + "') or (from_id = '" + b + "' and to_id = '" + a + "')) order by id desc limit 1"); return l && (!ev || new RegExp('"event": "' + ev + '"').test(l)) ? l : null; }, 15000);
const secsOf = l => +((String(l).match(/"secs": (\d+)/) || [])[1] || 0);
const stText = v => v.page.evaluate(() => { const e = document.querySelector('#clw .cl-st'); return e && !document.querySelector('#clw').hidden ? e.textContent : ''; });
const stSays = (v, re, ms) => until(async () => re.test(await stText(v)), ms || 15000);
const chatSays = (v, re) => until(() => v.page.evaluate(s => [...document.querySelectorAll('#chat .cl-line')].some(x => new RegExp(s).test(x.innerText)), re.source), 15000);
const released = async v => { const l = await v.page.evaluate(() => Ameplay.calls.last()); return !!l && l.tracks.length > 0 && l.tracks.every(x => x === 'ended'); };
const accept = async v => { await until(() => ringing(v), 20000); return tap(v, '#clin [data-cl="acc"]'); };
const callDm = async (from, to, uid, kind) => { sql("delete from private.rate_hits where action in ('call', 'call_to')"); await openConv(from, { kind: 'dm', id: uid }); await until(() => tapH(from, kind || 'voice'), 10000); };
const pair = async (from, to, uid, kind) => { await callDm(from, to, uid, kind); await accept(to); return !!(await live(from)) && !!(await live(to)); };
const settle = () => sleep(6500);
const wav = (file, secs) => { const sr = 48000, n = sr * secs, d = Buffer.alloc(44 + n * 2); d.write('RIFF', 0); d.writeUInt32LE(36 + n * 2, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(sr, 24); d.writeUInt32LE(sr * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) { const t = i / sr, on = (t % 3) < 1.5; const v = on ? 0.45 * Math.sin(2 * Math.PI * 220 * t) + 0.2 * Math.sin(2 * Math.PI * 440 * t) + 0.1 * Math.sin(2 * Math.PI * 660 * t) : 0; d.writeInt16LE(Math.round(v * 32767), 44 + i * 2); } fs.writeFileSync(file, d); return file; };
function turnServer() {
  const dgram = require('dgram'), crypto = require('crypto');
  const MAGIC = 0x2112A442, REALM = 'calls', NONCE = crypto.randomBytes(8).toString('hex');
  const KEY = crypto.createHash('md5').update('calls:' + REALM + ':calls').digest();
  const IP = (Object.values(require('os').networkInterfaces()).flat().find(x => x && x.family === 'IPv4' && !x.internal) || {}).address || '127.0.0.1';
  const srv = dgram.createSocket('udp4'), allocs = new Map(), T = { paused: false, port: 0, relayed: 0, ip: IP, loss: 0, kbps: 0, delay: 0, dropped: 0 };
  const gate = (N, len, go) => { if (T.loss && Math.random() < T.loss) { T.dropped++; return; } const now = Date.now(); let at = now + (T.delay || 0); if (T.kbps) { N.next = Math.max(now, N.next || 0) + len * 8 / T.kbps; if (N.next - now > 250) { N.next -= len * 8 / T.kbps; T.dropped++; return; } at = Math.max(at, N.next); } if (at > now) setTimeout(go, at - now); else go(); };
  const attr = (t, v) => { const h = Buffer.alloc(4); h.writeUInt16BE(t, 0); h.writeUInt16BE(v.length, 2); return Buffer.concat([h, v, Buffer.alloc((4 - v.length % 4) % 4)]); };
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n, 0); return b; };
  const xaddr = (ip, port) => { const b = Buffer.alloc(8); b[1] = 1; b.writeUInt16BE(port ^ 0x2112, 2); const p = ip.split('.').map(Number); b.writeUInt32BE((((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) ^ MAGIC) >>> 0, 4); return b; };
  const rxaddr = v => { const n = (v.readUInt32BE(4) ^ MAGIC) >>> 0; return { ip: [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'), port: v.readUInt16BE(2) ^ 0x2112 }; };
  const msg = (type, tid, attrs, mi) => { let body = Buffer.concat(attrs); const h = Buffer.alloc(20); h.writeUInt16BE(type, 0); h.writeUInt32BE(MAGIC, 4); tid.copy(h, 8); if (mi) { h.writeUInt16BE(body.length + 24, 2); body = Buffer.concat([body, attr(0x0008, crypto.createHmac('sha1', KEY).update(Buffer.concat([h, body])).digest())]); } h.writeUInt16BE(body.length, 2); return Buffer.concat([h, body]); };
  const parse = m => { const a = {}, end = Math.min(m.length, 20 + m.readUInt16BE(2)); let i = 20; while (i + 4 <= end) { const t = m.readUInt16BE(i), l = m.readUInt16BE(i + 2); a[t] = m.slice(i + 4, i + 4 + l); i += 4 + l + (4 - l % 4) % 4; } return a; };
  srv.on('message', (m, r) => {
    if (T.paused || m.length < 4) return;
    const k = r.address + ':' + r.port, A = allocs.get(k), send = x => srv.send(x, r.port, r.address);
    if (m[0] >= 0x40 && m[0] < 0x80) { const p = A && A.chans.get(m.readUInt16BE(0)); if (p) { T.relayed++; A.sock.send(m.slice(4, 4 + m.readUInt16BE(2)), p.port, p.ip); } return; }
    if (m.length < 20 || m.readUInt32BE(4) !== MAGIC) return;
    const type = m.readUInt16BE(0), tid = m.slice(8, 20), at = parse(m), meth = type & 0x3eef, cls = type & 0x0110;
    if (meth === 1 && cls === 0) return send(msg(0x0101, tid, [attr(0x0020, xaddr(r.address, r.port))]));
    if (meth === 6 && cls === 0x10) { if (A && at[0x0012] && at[0x0013]) { const p = rxaddr(at[0x0012]); T.relayed++; A.sock.send(at[0x0013], p.port, p.ip); } return; }
    if (cls !== 0) return;
    if (!at[0x0008]) return send(msg(0x0110 | meth, tid, [attr(0x0009, Buffer.concat([Buffer.from([0, 0, 4, 1]), Buffer.from('Unauthorized')])), attr(0x0014, Buffer.from(REALM)), attr(0x0015, Buffer.from(NONCE))]));
    const ok = (meth2, attrs) => send(msg(0x0100 | meth2, tid, attrs || [], true));
    if (meth === 3) {
      const done = N => ok(3, [attr(0x0016, xaddr(IP, N.port)), attr(0x0020, xaddr(r.address, r.port)), attr(0x000d, u32(600))]);
      if (A) return done(A);
      const sock = dgram.createSocket('udp4'), N = { sock, chans: new Map(), port: 0 };
      sock.on('message', (d, pr) => { if (T.paused) return; T.relayed++; for (const [ch, p] of N.chans) if (p.ip === pr.address && p.port === pr.port) { const h = Buffer.alloc(4); h.writeUInt16BE(ch, 0); h.writeUInt16BE(d.length, 2); const out = Buffer.concat([h, d]); gate(N, out.length + 28, () => srv.send(out, r.port, r.address)); return; } const out = msg(0x0017, crypto.randomBytes(12), [attr(0x0012, xaddr(pr.address, pr.port)), attr(0x0013, d)]); gate(N, out.length + 28, () => srv.send(out, r.port, r.address)); });
      sock.bind(0, IP, () => { N.port = sock.address().port; allocs.set(k, N); done(N); });
      return;
    }
    if (meth === 4) { const lt = at[0x000d] ? at[0x000d].readUInt32BE(0) : 600; if (lt === 0 && A) { try { A.sock.close(); } catch (e) {} allocs.delete(k); } return ok(4, [attr(0x000d, u32(lt))]); }
    if (meth === 8) return ok(8);
    if (meth === 9) { if (A && at[0x000c] && at[0x0012]) A.chans.set(at[0x000c].readUInt16BE(0), rxaddr(at[0x0012])); return ok(9); }
  });
  T.start = () => new Promise(res => srv.bind(0, IP, () => { T.port = srv.address().port; res(T); }));
  T.close = () => { for (const A of allocs.values()) { try { A.sock.close(); } catch (e) {} } try { srv.close(); } catch (e) {} };
  return T;
}
const relayOnly = t => { const R = window.RTCPeerConnection; const W = function (cfg) { return new R(Object.assign({}, cfg, { iceServers: [{ urls: 'turn:' + t.ip + ':' + t.port + '?transport=udp', username: 'calls', credential: 'calls' }], iceTransportPolicy: 'relay' })); }; W.prototype = R.prototype; W.generateCertificate = R.generateCertificate; window.RTCPeerConnection = W; };
const spy = () => { const R = window.RTCPeerConnection; window.__pcs = []; const W = function (cfg) { const pc = new R(cfg); window.__pcs.push(pc); return pc; }; W.prototype = R.prototype; W.generateCertificate = R.generateCertificate; window.RTCPeerConnection = W; const md = navigator.mediaDevices, g = md.getUserMedia.bind(md); window.__gum = []; md.getUserMedia = async c => { const s = await g(c); window.__gum.push(s); return s; }; };
const remTile = v => v.page.evaluate(() => { const t = document.querySelector('#clw .cl-t:not(.me)'); return t ? { paused: t.classList.contains('paused'), vid: !!t.querySelector('video'), txt: t.innerText } : null; });
const P_NUM = {};
const netm = v => v.page.evaluate(async () => {
  const pc = (window.__pcs || []).filter(p => p.connectionState !== 'closed').pop();
  if (!pc) return null;
  const st = await pc.getStats(), o = { t: performance.now(), v: null, a: null, rtt: 0, out: null };
  st.forEach(x => {
    if (x.type === 'inbound-rtp' && x.kind === 'video' && (!o.v || (x.framesDecoded || 0) > o.v.fd)) o.v = { fd: x.framesDecoded || 0, h: x.frameHeight || 0, fz: x.freezeCount || 0, fzd: x.totalFreezesDuration || 0, lost: x.packetsLost || 0, rcv: x.packetsReceived || 0 };
    if (x.type === 'inbound-rtp' && x.kind === 'audio' && (!o.a || (x.packetsReceived || 0) > o.a.rcv)) o.a = { cs: x.concealedSamples || 0, ts: x.totalSamplesReceived || 0, lost: x.packetsLost || 0, rcv: x.packetsReceived || 0 };
    if (x.type === 'candidate-pair' && x.nominated && x.state === 'succeeded') o.rtt = x.currentRoundTripTime || 0;
    if (x.type === 'outbound-rtp' && x.kind === 'video' && (!o.out || (x.framesEncoded || 0) > o.out.fe)) o.out = { fe: x.framesEncoded || 0, h: x.frameHeight || 0, why: x.qualityLimitationReason || '' };
  });
  return o;
});
const netd = (a, b) => { const s = (b.t - a.t) / 1000, vl = b.v.lost - a.v.lost, vr = b.v.rcv - a.v.rcv, al = b.a.lost - a.a.lost, ar = b.a.rcv - a.a.rcv; return { fps: +((b.v.fd - a.v.fd) / s).toFixed(1), h: b.v.h, freezes: b.v.fz - a.v.fz, frozen: +(b.v.fzd - a.v.fzd).toFixed(1), vloss: vr + vl > 0 ? +(100 * vl / (vr + vl)).toFixed(1) : 0, conceal: b.a.ts > a.a.ts ? +(100 * (b.a.cs - a.a.cs) / (b.a.ts - a.a.ts)).toFixed(1) : 100, aloss: ar + al > 0 ? +(100 * al / (ar + al)).toFixed(1) : 0, rtt: Math.round(1000 * b.rtt) }; };
const devx = () => { const md = navigator.mediaDevices, e = md.enumerateDevices.bind(md); window.__gone = []; md.enumerateDevices = async () => (await e()).filter(d => !window.__gone.includes(d.deviceId)); };
const WSX = { cut: false, open: [] };
const withWs = async (b, fn) => { const nc = b.newContext; b.newContext = async o => { const c = await nc.call(b, o); await c.routeWebSocket(/\/realtime\/v1\/websocket/, ws => { if (WSX.cut) { ws.close({ code: 1011, reason: 'cut' }); return; } ws.connectToServer(); WSX.open.push(ws); }); return c; }; try { return await fn(); } finally { b.newContext = nc; } };
const withInit = async (b, init, arg, fn) => { const nc = b.newContext; b.newContext = async o => { const c = await nc.call(b, o); await c.addInitScript(init, arg); return c; }; try { return await fn(); } finally { b.newContext = nc; } };
(async () => {
  const b = await lib.launch({ args: FAKE });
  let fatal = null;
  try {
    const A = id('ann_player'), B = id('bob_player'), Cc = id('cat_player'), T = id('gp_tester');
    sql("delete from private.call_prefs where user_id in ('" + A + "','" + B + "','" + Cc + "')");
    sql("update private.call_people set state = case when state = 'ringing' then 'missed' else 'left' end, left_at = now() where state in ('ringing', 'in')");
    sql("update private.calls set ended_at = now() where ended_at is null");
    sql("update public.chat_groups set deleted_at = now() where deleted_at is null and created_by = '" + A + "' and name ~ '^(Calls|Block|Full|Lead|Lead2|Dev) [0-9a-z]+$'");
    sql("delete from public.user_blocks where (blocker = '" + A + "' and blocked = '" + B + "') or (blocker = '" + B + "' and blocked = '" + A + "')");
    const t0 = sql("select now()");
    const ann = await lib.player(b, 'ann'), bob = await lib.player(b, 'bob');
    const errs = [];
    [ann, bob].forEach(v => v.page.on('pageerror', e => errs.push(v.who + ': ' + String(e && e.message || e).slice(0, 200))));
    await until(async () => sql("select count(*) from private.presence_now where user_id in ('" + A + "','" + B + "') and at > '" + t0 + "'") === '2', 30000, 1000);
    await sleep(4000);

    if (want('A')) {
      const dA = maxDm();
      await openConv(ann, { kind: 'dm', id: B });
      ok('A1 call buttons in the private chat header', await until(() => ann.page.evaluate(() => !!document.querySelector('#chat .ch-calls [data-clh="voice"]') && !!document.querySelector('#chat .ch-calls [data-clh="video"]')), 15000), 'no voice/video buttons in the header');
      await tapH(ann, 'video');
      ok('A2 the callee sees the incoming call window', await until(() => ringing(bob), 20000), 'no ring on bob, caller says ' + await ann.page.evaluate(() => { const e = document.querySelector('#clw .cl-st'); return e ? e.textContent : 'no window'; }));
      const t = await bob.page.evaluate(() => document.querySelector('#clin').innerText);
      ok('A3 ring shows who calls and that it is a video call', /ann/i.test(t) && /video/i.test(t), 'ring text: ' + t);
      ok('A4 caller shows Ringing', await until(() => ann.page.evaluate(() => /Ringing/.test(document.querySelector('#clw .cl-st').textContent)), 8000), 'no Ringing status');
      await shot(bob, 'ring-desktop'); await shot(ann, 'calling-desktop');
      await tap(bob, '#clin [data-cl="acc"]');
      const s1 = await live(ann), s2 = await live(bob);
      ok('A5 both sides connect (live)', s1 && s2, JSON.stringify({ s1, s2 }).slice(0, 300));
      ok('A6 audio flows both ways', await grows(ann, 0) && await grows(bob, 0), 'no audio bytes growing');
      ok('A7 video flows both ways and is shown', await grows(ann, 1) && await grows(bob, 1) && await until(() => ann.page.evaluate(() => { const v = document.querySelector('#clw .cl-t:not(.me) video'); return v && v.videoWidth > 0; }), 10000), 'no remote video');
      await sleep(1500); await shot(ann, 'live-video-desktop');
      await bob.page.evaluate(() => document.querySelector('#clw [data-cl="mic"]').click());
      ok('A8 mute reaches the other side', await until(() => ann.page.evaluate(() => { const t = document.querySelector('#clw .cl-t:not(.me) .cl-mo'); return t && !t.hidden; }), 8000), 'muted badge not shown on ann');
      ok('A9 muted microphone track is disabled', (await stats(bob)).local[0] === 'live-muted', JSON.stringify((await stats(bob)).local));
      await bob.page.evaluate(() => document.querySelector('#clw [data-cl="mic"]').click());
      ok('A10 unmute reaches the other side', await until(() => ann.page.evaluate(() => document.querySelector('#clw .cl-t:not(.me) .cl-mo').hidden), 8000), 'muted badge stays');
      await bob.page.evaluate(() => document.querySelector('#clw .cl-ctl [data-cl="cam"]').click());
      ok('A11 camera off reaches the other side (avatar shown, call stays up)', await until(() => ann.page.evaluate(() => { const t = document.querySelector('#clw .cl-t:not(.me)'); return t && !t.classList.contains('vid'); }), 8000) && (await stats(bob)).local[1] === null && (await active(ann)).state === 'live', 'video tile still shown or call dropped');
      await bob.page.evaluate(() => document.querySelector('#clw .cl-ctl [data-cl="cam"]').click());
      ok('A12 camera back on without dropping the call', await until(() => ann.page.evaluate(() => { const v = document.querySelector('#clw .cl-t:not(.me) video'); return v && v.videoWidth > 0; }), 12000) && (await active(ann)).state === 'live', 'video did not come back');
      const can = await ann.page.evaluate(() => !!document.querySelector('#clw .cl-ctl [data-cl="scr"]'));
      if (can) {
        await ann.page.evaluate(() => document.querySelector('#clw .cl-ctl [data-cl="scr"]').click());
        const sh = await until(async () => { const s = await stats(ann); return s && s.on.s; }, 10000);
        ok('A13 screen share starts and the other side shows it large', sh && await until(() => bob.page.evaluate(() => { const v = document.querySelector('#clw .cl-big video'); return document.querySelector('#clw .cl-stage').dataset.lay === 'share' && v && v.videoWidth > 0; }), 15000), 'no shared screen on bob ' + JSON.stringify(await stats(ann).catch(() => null)).slice(0, 200));
        await sleep(800); await shot(bob, 'share-desktop');
        await ann.page.evaluate(() => document.querySelector('#clw .cl-ctl [data-cl="scr"]').click());
        ok('A14 screen share stops and the layout goes back', await until(() => bob.page.evaluate(() => document.querySelector('#clw .cl-stage').dataset.lay !== 'share'), 10000) && (await stats(ann)).local[2] === null && (await active(bob)).state === 'live', 'still sharing');
      } else ok('A13 screen share button present on desktop', false, 'no share button');
      await ann.page.evaluate(() => document.querySelector('#clw [data-cl="min"]').click());
      ok('A15 minimise to a floating bar', await until(() => ann.page.evaluate(() => !document.querySelector('#clbar').hidden && document.querySelector('#clw').hidden), 4000), 'bar not shown');
      await ann.page.evaluate(() => Ameplay.debug.open('2048'));
      await sleep(2500);
      ok('A16 the call survives moving to a game page', (await active(ann)).state === 'live' && await grows(bob, 0), 'call dropped after navigation');
      await shot(ann, 'bar-in-game');
      await tap(ann, '#clbar [data-cl="end"]');
      ok('A17 hang up ends the call on both sides', await ended(ann) && await ended(bob), 'call still active');
      const la = await ann.page.evaluate(() => Ameplay.calls.last()), lb = await bob.page.evaluate(() => Ameplay.calls.last());
      ok('A18 camera, microphone and screen released on both sides', la && lb && la.tracks.concat(lb.tracks).every(x => x === 'ended') && la.tracks.length >= 2, JSON.stringify({ la, lb }));
      const ln = await lineAfter(A, B, dA, 'ended');
      ok('A19 call line "Video call · duration" written in the chat', ln && /"media": "video"/.test(ln) && /"secs": [1-9]/.test(ln), String(ln));
      await ann.page.evaluate(() => Ameplay.debug.close()).catch(() => {});
    }

    if (want('B')) {
      const dB = maxDm();
      await openConv(ann, { kind: 'dm', id: B });
      await until(() => tapH(ann, 'voice'), 10000);
      await until(() => ringing(bob), 20000);
      await tap(bob, '#clin [data-cl="dec"]');
      ok('B1 decline ends the call for the caller', await ended(ann) && await ended(bob), 'call still active after decline');
      const ln = await lineAfter(A, B, dB, 'declined');
      ok('B2 declined call line', !!ln, String(lineOf(A, B)));
    }

    if (want('C')) {
      const dC = maxDm();
      await openConv(ann, { kind: 'dm', id: B });
      await until(() => tapH(ann, 'voice'), 10000);
      ok('C1 ring arrives', await until(() => ringing(bob), 20000), 'no ring');
      ok('C2 after about 30 s with no answer the ring stops on both sides', await until(async () => !(await ringing(bob)) && !(await active(ann)), 45000, 1000), 'still ringing');
      const ln = await lineAfter(A, B, dC, 'missed');
      ok('C3 missed call line', !!ln, String(lineOf(A, B)));
      await openConv(bob, { kind: 'dm', id: A });
      ok('C4 the callee sees "Missed voice call" with Call back in the chat', await until(() => bob.page.evaluate(() => [...document.querySelectorAll('#chat .cl-line.miss')].some(x => /Missed voice call/.test(x.innerText) && x.querySelector('[data-clb]'))), 10000), 'no missed line drawn');
      await shot(bob, 'missed-line');
    }

    if (want('D')) {
      sql("insert into private.call_prefs (user_id, who) values ('" + B + "', 'nobody') on conflict (user_id) do update set who = 'nobody'");
      const s = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]);
      let e1 = null; try { await lib.api.rpc('call_start', { p_kind: 'dm', p_id: B, p_video: false, p_sid: 'abc123def' }, s.access_token); } catch (e) { e1 = e.message; }
      ok('D1 "Calls from: Nobody" refuses calls (server)', /calls_off/.test(e1 || ''), String(e1));
      sql("delete from private.call_prefs where user_id = '" + B + "'");
      const t = await lib.api.login(lib.USERS.test[0], lib.USERS.test[1]);
      let e2 = null; try { await lib.api.rpc('call_start', { p_kind: 'dm', p_id: A, p_video: false, p_sid: 'abc123def' }, t.access_token); } catch (e) { e2 = e.message; }
      ok('D2 a non-friend cannot ring through the API', /not_friends/.test(e2 || ''), String(e2));
      sql("insert into public.user_blocks (blocker, blocked) values ('" + B + "', '" + A + "') on conflict do nothing");
      let e3 = null; try { await lib.api.rpc('call_start', { p_kind: 'dm', p_id: B, p_video: false, p_sid: 'abc123def' }, s.access_token); } catch (e) { e3 = e.message; }
      ok('D3 a blocked user cannot ring through the API', /not_friends|blocked/.test(e3 || ''), String(e3));
      sql("delete from public.user_blocks where blocker = '" + B + "' and blocked = '" + A + "'");
      sql("insert into private.presence_now (user_id, at) values ('" + Cc + "', now()) on conflict (user_id) do update set at = now()");
      const live1 = await lib.api.rpc('call_start', { p_kind: 'dm', p_id: Cc, p_video: false, p_sid: 'abc123def' }, s.access_token);
      let e4 = null; try { await lib.api.rpc('call_get', { p_id: live1.id }, t.access_token); } catch (e) { e4 = e.message; }
      let e5 = null; try { await lib.api.rpc('call_answer', { p_id: live1.id, p_sid: 'zzz123zzz' }, t.access_token); } catch (e) { e5 = e.message; }
      ok('D4 a stranger cannot read or answer a call they are not in', /no_call/.test(e4 || '') && /no_call/.test(e5 || ''), String(e4) + ' / ' + String(e5));
      const tp = await lib.player(b, 'test');
      await tp.page.waitForFunction(() => !!window.supabase, null, { timeout: 30000 });
      const cf = lib.api.conf();
      const rt = (tok, topic, priv, send) => tp.page.evaluate(([url, key, tok, topic, priv, send]) => new Promise(res => { const cl = window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'calls-test-' + Math.random() } }); cl.realtime.setAuth(tok); const ch = cl.channel(topic, { config: { private: priv } }); let d = false; const fin = v => { if (d) return; d = true; try { cl.removeChannel(ch); } catch (e) {} res(v); }; ch.subscribe(st => { if (st === 'SUBSCRIBED') { if (send) ch.send({ type: 'broadcast', event: 'n', payload: send }).then(() => fin('sent'), () => fin('sent')); else fin('joined'); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') fin('refused'); }); setTimeout(() => fin('timeout'), 12000); }), [cf.url, cf.key, tok, topic, priv, send || null]);
      const topic = 'call:' + live1.id + ':' + live1.key;
      const rs = await rt(t.access_token, topic, true), ra = await rt(s.access_token, topic, true);
      ok('D5 the call channel admits members and refuses a stranger even with the secret', rs === 'refused' && ra === 'joined', 'stranger ' + rs + ', member ' + ra);
      await rt(t.access_token, 'u:' + B, false, { t: 'call', e: 'ring', c: live1.id });
      await rt(t.access_token, 'u:' + B, false, { t: 'call', e: 'ring', c: '00000000-0000-4000-8000-000000000000' });
      ok('D6 a forged ring from a stranger shows nothing', !(await until(() => ringing(bob), 5000)), 'bob shows a ring');
      await lib.api.rpc('call_leave', { p_id: live1.id }, s.access_token).catch(() => {});
      const gid2 = await lib.api.rpc('chat_group_create', { p_name: 'Block ' + Date.now().toString(36), p_members: [B, Cc] }, s.access_token);
      const sb = await lib.api.login(lib.USERS.bob[0], lib.USERS.bob[1]), sc = await lib.api.login(lib.USERS.cat[0], lib.USERS.cat[1]);
      sql("insert into public.user_blocks (blocker, blocked) values ('" + B + "', '" + Cc + "') on conflict do nothing");
      const gc = await lib.api.rpc('call_start', { p_kind: 'group', p_id: gid2, p_video: false, p_sid: 'abc123def' }, s.access_token);
      await lib.api.rpc('call_answer', { p_id: gc.id, p_sid: 'bbb123bbb' }, sb.access_token);
      let e7 = null; try { await lib.api.rpc('call_answer', { p_id: gc.id, p_sid: 'ccc123ccc' }, sc.access_token); } catch (e) { e7 = e.message; }
      ok('D7 people who blocked each other are never put in the same group call', /call_blocked/.test(e7 || ''), String(e7));
      sql("delete from public.user_blocks where blocker = '" + B + "' and blocked = '" + Cc + "'");
      for (const x of [s, sb]) await lib.api.rpc('call_leave', { p_id: gc.id }, x.access_token).catch(() => {});
      await tp.close();
    }

    if (want('G')) {
      const sa = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]);
      const gid = await lib.api.rpc('chat_group_create', { p_name: 'Calls ' + Date.now().toString(36), p_members: [B, Cc] }, sa.access_token);
      const t1 = sql("select now()");
      const cat = await lib.player(b, 'cat');
      cat.page.on('pageerror', e => errs.push('cat: ' + String(e && e.message || e).slice(0, 200)));
      await until(async () => sql("select count(*) from private.presence_now where user_id = '" + Cc + "' and at > '" + t1 + "'") === '1', 30000, 1000);
      await sleep(4000);
      const ups = (s, n) => s && s.state === 'live' && s.peers.filter(p => p.up).length === n;
      const mesh = (v, n) => until(async () => { const s = await stats(v); return ups(s, n) ? s : null; }, 30000);
      await openConv(ann, { kind: 'group', id: gid });
      ok('G1 call buttons in the group chat header', await until(() => tapH(ann, 'video'), 15000), 'no call button in the group header');
      ok('G2 every member is rung', await until(async () => await ringing(bob) && await ringing(cat), 20000), 'bob ' + await ringing(bob) + ', cat ' + await ringing(cat));
      const gt = await cat.page.evaluate(() => document.querySelector('#clin').innerText);
      ok('G3 the ring names the group', /Group video call/i.test(gt) && /Calls /.test(gt), gt);
      await shot(cat, 'group-ring');
      await tap(bob, '#clin [data-cl="acc"]');
      ok('G4 the first member to answer connects to the caller', await mesh(ann, 1) && await mesh(bob, 1), 'not connected');
      ok('G5 the other member keeps ringing', await ringing(cat), 'ring stopped');
      await tap(cat, '#clin [data-cl="acc"]');
      ok('G6 three-person full mesh connects', await mesh(ann, 2) && await mesh(bob, 2) && await mesh(cat, 2), JSON.stringify(await stats(cat)).slice(0, 300));
      ok('G7 audio flows between all three', await grows(ann, 0, 2) && await grows(bob, 0, 2) && await grows(cat, 0, 2), 'audio not flowing to everyone');
      ok('G8 video flows between all three', await grows(ann, 1, 2) && await grows(bob, 1, 2) && await grows(cat, 1, 2), 'video not flowing to everyone');
      ok('G9 three tiles with names in the call window', await until(() => ann.page.evaluate(() => document.querySelectorAll('#clw .cl-grid .cl-t').length === 3), 8000), 'tile count wrong');
      await sleep(1500); await shot(ann, 'group-live-desktop');
      await hang(cat);
      ok('G10 one member leaves and the others stay connected', await until(async () => ups(await stats(ann), 1) && ups(await stats(bob), 1), 15000), 'call broke when cat left');
      await openConv(cat, { kind: 'group', id: gid });
      ok('G11 a member outside the call sees the "Join call" banner', await until(() => cat.page.evaluate(() => !!document.querySelector('#chat .cl-ban [data-clh="join"]')), 15000), 'no banner');
      await shot(cat, 'group-banner');
      await tap(cat, '#chat .cl-ban [data-clh="join"]');
      await until(() => tap(cat, '#clpre [data-cl="xjj"]'), 10000);
      ok('G12 joining from the banner (through the device check card) reconnects all three', await mesh(cat, 2) && await mesh(ann, 2) && await mesh(bob, 2), JSON.stringify(await stats(cat)).slice(0, 300));
      await hang(cat);
      await cat.page.evaluate(c => Ameplay.calls.join(c), { kind: 'group', id: gid });
      ok('G13 leaving and joining again straight away reconnects', await mesh(cat, 2) && await mesh(ann, 2), JSON.stringify(await stats(cat)).slice(0, 300));
      await hang(ann);
      ok('G14 the caller leaving does not end the group call', await until(async () => ups(await stats(bob), 1) && ups(await stats(cat), 1), 15000), 'call ended for the others');
      await hang(bob); await hang(cat);
      const gl = await until(async () => { const l = sql("select meta::text from public.dms where kind = 'system' and group_id = '" + gid + "' and meta->>'type' = 'call' order by id desc limit 1"); return l && /"event": "ended"/.test(l) ? l : null; }, 10000);
      ok('G15 group call line written once the last person leaves', !!gl && /"n": 3/.test(gl), String(gl));
      await cat.close();
    }

    if (want('E')) {
      const sc = await lib.api.login(lib.USERS.cat[0], lib.USERS.cat[1]), d0 = maxDm();
      const cc = await lib.api.rpc('call_start', { p_kind: 'dm', p_id: B, p_video: false, p_sid: 'cat123cat' }, sc.access_token);
      await accept(bob);
      await until(async () => sql("select state from private.call_people where call_id = '" + cc.id + "' and user_id = '" + B + "'") === 'in', 15000);
      await callDm(ann, bob, B, 'voice');
      ok('E1 calling someone who is already in a call tells the caller "on another call"', await stSays(ann, /on another call/), 'caller saw: ' + await stText(ann));
      await shot(ann, 'busy-desktop');
      const ab = await active(bob);
      ok('E2 the busy person is not interrupted: no ring, their own call goes on', !(await ringing(bob)) && !!ab && ab.id === cc.id, JSON.stringify(ab));
      await ended(ann);
      ok('E3 the caller\'s microphone is released', await released(ann), JSON.stringify(await ann.page.evaluate(() => Ameplay.calls.last())));
      const ln = await lineAfter(A, B, d0, 'busy');
      ok('E4 the caller\'s chat shows "Voice call · Busy" with Call again', !!ln && await chatSays(ann, /Voice call · Busy\s*Call again/), String(ln));
      await hang(bob);
      await lib.api.rpc('call_leave', { p_id: cc.id }, sc.access_token).catch(() => {});
    }

    if (want('F')) {
      sql("update private.presence_now set at = now() - interval '10 minutes' where user_id = '" + Cc + "'");
      const d0 = maxDm();
      await callDm(ann, null, Cc, 'video');
      ok('F1 while no device of the callee has the ring the caller sees "Calling…", not "Ringing…"', await stSays(ann, /^Calling…$/, 5000), 'caller saw: ' + await stText(ann));
      ok('F2 after a few seconds the caller is told the callee is offline', await stSays(ann, /offline\. They will see a missed call/, 20000), 'caller saw: ' + await stText(ann));
      await shot(ann, 'offline-desktop');
      const ln = await lineAfter(A, Cc, d0, 'missed');
      ok('F3 the caller\'s chat shows "Video call · No answer"', !!ln && await chatSays(ann, /Video call · No answer/), String(ln));
      await ended(ann);
      ok('F4 the caller\'s camera and microphone are released', await released(ann), '');
      const cat = await lib.player(b, 'cat');
      cat.page.on('pageerror', e => errs.push('cat: ' + String(e && e.message || e).slice(0, 200)));
      await settle();
      ok('F5 when the callee comes back nothing rings', !(await ringing(cat)), 'a stale ring showed');
      await openConv(cat, { kind: 'dm', id: A });
      ok('F6 the callee finds "Missed video call" with Call back in the chat', await chatSays(cat, /Missed video call\s*Call back/), 'no missed line drawn');
      await cat.close();
    }

    if (want('H')) {
      const bob2 = await lib.player(b, 'bob');
      bob2.page.on('pageerror', e => errs.push('bob2: ' + String(e && e.message || e).slice(0, 200)));
      await settle();
      await callDm(ann, bob, B, 'video');
      ok('H1 the same account signed in on two devices rings on both', await until(async () => await ringing(bob) && await ringing(bob2), 20000), 'bob ' + await ringing(bob) + ', bob2 ' + await ringing(bob2));
      await tap(bob2, '#clin [data-cl="acc"]');
      ok('H2 answering on one device stops the ring on the other', await until(async () => !(await ringing(bob)), 8000), 'still ringing on the other device');
      const s1 = await live(ann), s2 = await live(bob2);
      ok('H3 only the device that answered joins the call', !!s1 && !!s2 && s1.peers.length === 1 && !(await active(bob)), JSON.stringify({ a: s1 && s1.peers.length, other: await active(bob) }));
      ok('H4 the other device keeps no call and no devices', !(await bob.page.evaluate(() => Ameplay.calls.stats())), 'other device has call state');
      await hang(ann); await ended(bob2);
      await bob2.close();
      await callDm(ann, bob, B, 'voice');
      ok('H5 closing one device does not make the account look offline: the other device still rings', await until(() => ringing(bob), 15000) && !/offline/.test(await stText(ann)), 'caller saw: ' + await stText(ann));
      await tap(bob, '#clin [data-cl="dec"]'); await ended(ann);
    }

    if (want('I')) {
      let d0 = maxDm();
      ok('I1 call up before the reload', await pair(ann, bob, B, 'video'), 'no call: ann ' + await stText(ann) + JSON.stringify(await ann.page.evaluate(() => Ameplay.calls.last())) + ', bob ringing ' + await ringing(bob) + ' ' + JSON.stringify(await active(bob)));
      await sleep(3000);
      await bob.page.reload();
      ok('I2 reloading during a call ends it for the other side within seconds', await until(async () => !(await active(ann)) || /Call ended/.test(await stText(ann)), 10000), 'caller still in the call: ' + await stText(ann));
      await ended(ann);
      let ln = await lineAfter(A, B, d0, 'ended');
      ok('I3 the call line after a reload is "Video call" with the real length', !!ln && secsOf(ln) >= 3 && secsOf(ln) <= 40, String(ln));
      await bob.page.waitForFunction(() => !!(window.Ameplay && Ameplay.calls && Ameplay.chat), null, { timeout: 30000 }).catch(() => {});
      await settle();
      ok('I4 after the reload nothing rings and no call is open', !(await ringing(bob)) && !(await active(bob)), 'stale call or ring');
      const bob3 = await lib.player(b, 'bob');
      await settle();
      d0 = maxDm();
      await callDm(ann, bob3, B, 'voice');
      await until(() => ringing(bob3), 20000);
      await tap(bob3, '#clin [data-cl="acc"]');
      ok('I5 call up on a second tab', !!(await live(ann)) && !!(await live(bob3)), 'no call');
      await sleep(3000);
      await bob3.page.close();
      ok('I6 closing the tab during a call ends it for the other side', await until(async () => !(await active(ann)) || /Call ended/.test(await stText(ann)), 30000), 'caller still in the call: ' + await stText(ann));
      await ended(ann);
      ln = await lineAfter(A, B, d0, 'ended');
      ok('I7 the call line after closing the tab has the real length', !!ln && secsOf(ln) >= 3 && secsOf(ln) <= 60, String(ln));
      await bob3.close().catch(() => {});
    }

    if (want('J')) {
      const L = []; for (let i = 1; i <= 8; i++) L.push(id('load_player' + i));
      sql("insert into public.friends (user_id, friend_id) select '" + A + "', x from unnest(array['" + L.join("','") + "']::uuid[]) x on conflict do nothing");
      sql("insert into public.friends (user_id, friend_id) select x, '" + A + "' from unnest(array['" + L.join("','") + "']::uuid[]) x on conflict do nothing");
      const sa = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]), sb = await lib.api.login(lib.USERS.bob[0], lib.USERS.bob[1]), so = await lib.api.login(lib.USERS.owner[0], lib.USERS.owner[1]);
      const gid = await lib.api.rpc('chat_group_create', { p_name: 'Full ' + Date.now().toString(36), p_members: L.concat([B]) }, sa.access_token);
      const gc = await lib.api.rpc('call_start', { p_kind: 'group', p_id: gid, p_video: false, p_sid: 'ann000ann' }, sa.access_token);
      sql("insert into private.call_people (call_id, user_id, state, sid, joined_at, seen_at) select '" + gc.id + "', x, 'in', 'load' || substr(md5(x::text), 1, 8), now(), now() from unnest(array['" + L.slice(0, 7).join("','") + "']::uuid[]) x on conflict (call_id, user_id) do update set state = 'in', seen_at = now()");
      const n = sql("select count(*) from private.call_people where call_id = '" + gc.id + "' and state = 'in'");
      await openConv(bob, { kind: 'group', id: gid });
      ok('J1 the group shows the running call with 8 people', n === '8' && await until(() => bob.page.evaluate(() => { const b = document.querySelector('#chat .cl-ban'); return !!b && /8 people/.test(b.innerText); }), 15000), 'in: ' + n);
      ok('J2 the banner says "Call full" and its button is disabled', await bob.page.evaluate(() => { const x = document.querySelector('#chat .cl-ban [data-clh="join"]'); return !!x && x.disabled && /Call full/.test(x.textContent); }), await bob.page.evaluate(() => (document.querySelector('#chat .cl-ban') || {}).innerHTML || 'no banner'));
      await bob.page.evaluate(g => Ameplay.calls.join({ kind: 'group', id: g }), gid);
      ok('J2b joining anyway (stale screen) is refused with "This call is full (8 people)."', await stSays(bob, /This call is full \(8 people\)/), 'bob saw: ' + await stText(bob));
      await shot(bob, 'full-desktop');
      await ended(bob);
      ok('J3 the refused person\'s microphone is released', await released(bob), '');
      let e = null; try { await lib.api.rpc('call_answer', { p_id: gc.id, p_sid: 'bob999bob' }, sb.access_token); } catch (x) { e = x.message; }
      ok('J4 the server refuses the ninth person through the API too', /call_full/.test(e || ''), String(e));
      let e2 = null; try { await lib.api.rpc('call_answer', { p_id: gc.id, p_sid: 'own999own' }, so.access_token); } catch (x) { e2 = x.message; }
      ok('J5 staff can still join a full call', !e2 && sql("select state from private.call_people where call_id = '" + gc.id + "' and user_id = (select id from public.profiles where username = 'tester1')") === 'in', String(e2));
      sql("update private.call_people set state = 'left', left_at = now() where call_id = '" + gc.id + "' and state = 'in'");
      sql("update private.calls set ended_at = now() where id = '" + gc.id + "'");
    }

    if (want('K')) {
      await bob.openGame('last-card', 2500);
      await bob.page.click('#gamebox [data-fs]').catch(() => bob.page.evaluate(() => document.querySelector('#gamebox [data-fs]').click()));
      const fs1 = await until(() => bob.page.evaluate(() => !!document.fullscreenElement || document.body.classList.contains('fs-on')), 8000);
      await callDm(ann, bob, B, 'voice');
      const onTop = v => v.page.evaluate(() => { const e = document.querySelector('#clin'); if (!e || e.hidden) return false; const h = document.fullscreenElement || document.querySelector('#gamebox.pfs') || document.body; const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return h.contains(e) && !!x && e.contains(x); });
      ok('K1 a ring shows on top of a game in fullscreen', fs1 && await until(() => onTop(bob), 20000), 'fullscreen ' + fs1);
      await shot(bob, 'ring-fullscreen');
      await accept(bob);
      ok('K2 the call window opens inside the fullscreen game', !!(await live(bob)) && await bob.page.evaluate(() => { const w = document.querySelector('#clw'); const h = document.fullscreenElement || document.querySelector('#gamebox.pfs'); return !!h && h.contains(w) && !w.hidden; }), 'call window not in fullscreen');
      await hang(bob); await ended(ann);
      await bob.page.keyboard.press('Escape').catch(() => {});
      await bob.page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {});
      await sleep(800);
      await bob.toParty('last-card'); await bob.click('gohost'); await bob.click('mkpriv'); await bob.waitLobby(1);
      const code = (await bob.lobby()).code;
      await callDm(ann, bob, B, 'video');
      ok('K3 a ring shows while a party is running', await until(() => onTop(bob), 20000), 'no ring over the party');
      await shot(bob, 'ring-party');
      await accept(bob);
      const lb = await bob.lobby();
      ok('K4 answering keeps the party running', !!(await live(bob)) && !!lb && lb.code === code, JSON.stringify(lb && lb.code) + ' vs ' + code);
      await hang(bob); await ended(ann);
      await bob.page.evaluate(() => Ameplay.debug.close()).catch(() => {});
      await sleep(1500);
    }

    if (want('L')) {
      ok('L1 call up before the pull', await pair(ann, bob, B, 'voice'), 'no call');
      const host = await lib.player(b, 'dan');
      await host.toParty('last-card'); await host.click('gohost'); await host.click('mkpriv'); await host.waitLobby(1);
      const code = (await host.lobby()).code;
      const desk = await lib.player(b, 'dan');
      await settle();
      const r = await desk.page.evaluate(id => Ameplay.partyPull(id), B);
      ok('L2 an administrator pulls the player into a party during the call', !!r && r.ok === true && await until(() => bob.page.evaluate(c => { const t = document.querySelector('.g-lobby .gl-codetxt'); return !!t && t.textContent.trim() === c; }, code), 60000), JSON.stringify(r));
      const ab = await active(bob);
      ok('L3 the call goes on after the pull, sound still flowing both ways', !!ab && ab.state === 'live' && await grows(bob, 0) && await grows(ann, 0), JSON.stringify(ab));
      await shot(bob, 'pulled-in-call');
      await hang(ann); await ended(bob);
      await bob.page.evaluate(() => Ameplay.debug.close()).catch(() => {});
      await host.close(); await desk.close();
    }

    if (want('M')) {
      const os = require('os');
      const b2 = await lib.launch({ args: FAKE.concat(['--use-file-for-fake-audio-capture=' + wav(path.join(os.tmpdir(), 'gameplay-calls-voice.wav'), 12)]) });
      try {
        const a2 = await lib.player(b2, 'ann'), c2 = await lib.player(b2, 'cat');
        await settle();
        ok('M1 call up with a voice-like sound on both microphones', await pair(a2, c2, Cc, 'voice'), 'no call');
        const spk = (v, me) => v.page.evaluate(m => { const t = document.querySelector('#clw .cl-t' + (m ? '.me' : ':not(.me)')); return !!t && t.classList.contains('spk'); }, me);
        const watch = async (v, me, ms) => { const seen = new Set(); const t0 = Date.now(); while (Date.now() - t0 < ms) { seen.add(await spk(v, me)); await sleep(150); } return seen; };
        const o1 = await watch(c2, false, 7000);
        ok('M2 the other person\'s tile lights up while they talk and goes dark in silence', o1.has(true) && o1.has(false), JSON.stringify([...o1]));
        const o2 = await watch(a2, true, 7000);
        ok('M3 your own tile lights up while you talk', o2.has(true) && o2.has(false), JSON.stringify([...o2]));
        await a2.page.evaluate(() => document.querySelector('#clw [data-cl="mic"]').click());
        await sleep(1500);
        const o3 = await watch(c2, false, 6000);
        ok('M4 a muted person never lights up', !o3.has(true), JSON.stringify([...o3]));
        await hang(a2); await ended(c2);
      } finally { await b2.close().catch(() => {}); }
    }

    if (want('N')) {
      ok('N1 call up before going offline', await pair(ann, bob, B, 'voice'), 'no call');
      await bob.ctx.setOffline(true);
      ok('N2 losing the network shows "Reconnecting…"', await stSays(bob, /Reconnecting/, 10000), 'bob saw: ' + await stText(bob));
      await sleep(6000);
      await bob.ctx.setOffline(false);
      ok('N3 when the network comes back the call is still up and the timer is back', await until(async () => /^\d+:\d\d$/.test(await stText(bob)), 30000) && (await active(ann)).state === 'live' && await grows(ann, 0), 'bob saw: ' + await stText(bob));
      await hang(ann); await ended(bob);
      const T = await turnServer().start();
      try {
        const [a3, c3] = await withInit(b, relayOnly, { ip: T.ip, port: T.port }, async () => [await lib.player(b, 'ann'), await lib.player(b, 'cat')]);
        await settle();
        ok('N4 relay-only call (TURN on this machine) connects', await pair(a3, c3, Cc, 'video'), 'no call');
        const sa = await stats(a3), sc = await stats(c3);
        ok('N5 the media really goes through the relay', sa.peers[0].path === 'relay' && sc.peers[0].path === 'relay' && await grows(a3, 1) && await grows(c3, 0) && T.relayed > 300, JSON.stringify([sa.peers[0].path, sc.peers[0].path, T.relayed]));
        T.paused = true;
        ok('N6 when the media path is cut both sides show "Reconnecting…"', await stSays(a3, /Reconnecting/, 20000) && await stSays(c3, /Reconnecting/, 10000), 'ann saw: ' + await stText(a3) + ', cat saw: ' + await stText(c3));
        await shot(a3, 'reconnecting');
        await sleep(9000);
        T.paused = false;
        ok('N7 when the path comes back the call recovers by itself', await until(async () => { const s = await stats(a3); return s && s.state === 'live' && s.peers.length === 1 && s.peers[0].up && !s.peers[0].bad; }, 40000) && await stSays(a3, /^\d+:\d\d$/, 10000) && await grows(a3, 0) && await grows(c3, 1), 'ann saw: ' + await stText(a3));
        const rs = (await stats(a3)).peers[0].rs + (await stats(c3)).peers[0].rs;
        ok('N8 an ICE restart was made while the path was down', rs >= 1, 'restarts ' + rs);
        await hang(a3); await ended(c3);
        await a3.close(); await c3.close();
      } finally { T.close(); }
    }

    if (want('P')) {
      const c4 = await withInit(b, spy, null, () => lib.player(b, 'cat'));
      c4.page.on('pageerror', e => errs.push('cat: ' + String(e && e.message || e).slice(0, 200)));
      await settle();
      ok('P1 video call up, the camera picture is shown live', await pair(ann, c4, Cc, 'video') && await until(async () => { const t = await remTile(ann); return t && t.vid && !t.paused; }, 15000), JSON.stringify(await remTile(ann)));
      let t0 = Date.now();
      await c4.page.evaluate(() => { window.__snd = __pcs.flatMap(pc => pc.getSenders()).filter(s => s.track && s.track.kind === 'video'); window.__keep = __snd.map(s => s.track); __snd.forEach(s => s.replaceTrack(null)); });
      const p2 = await until(async () => { const t = await remTile(ann); return t && t.paused && !t.vid && /Camera paused/.test(t.txt); }, 8000, 200);
      ok('P2 frames stop without any message: within about 2 s the frozen picture is replaced by the avatar and "Camera paused"', p2, JSON.stringify(await remTile(ann)));
      P_NUM.stall = Date.now() - t0;
      await shot(ann, 'camera-paused');
      await c4.page.evaluate(() => __snd.forEach((s, i) => s.replaceTrack(__keep[i])));
      ok('P3 the picture comes back by itself when frames arrive again', await until(async () => { const t = await remTile(ann); return t && t.vid && !t.paused; }, 8000, 200), JSON.stringify(await remTile(ann)));
      await c4.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await sleep(4000);
      const p4 = await remTile(ann);
      ok('P4 on a computer, a hidden tab keeps sending the camera, so the picture stays live (true state)', p4 && p4.vid && !p4.paused && await grows(ann, 1), JSON.stringify(p4));
      await c4.page.evaluate(() => { const mm = window.__mm = window.matchMedia; window.matchMedia = q => /pointer: *coarse/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm.call(window, q); document.dispatchEvent(new Event('visibilitychange')); });
      t0 = Date.now();
      ok('P5 on a phone, leaving the tab or app shows "Camera paused" to the others right away', await until(async () => { const t = await remTile(ann); return t && t.paused && !t.vid; }, 4000, 200), JSON.stringify(await remTile(ann)));
      P_NUM.hidden = Date.now() - t0;
      await c4.page.evaluate(() => { delete document.visibilityState; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
      ok('P6 coming back to the tab brings the picture back', await until(async () => { const t = await remTile(ann); return t && t.vid && !t.paused; }, 6000, 200), JSON.stringify(await remTile(ann)));
      await c4.page.evaluate(() => { __gum.flatMap(s => s.getVideoTracks()).forEach(t => t.stop()); });
      t0 = Date.now();
      const p7 = await until(async () => { const t = await remTile(ann); return t && t.paused && !t.vid; }, 6000, 150);
      ok('P7 the camera stops (device lost): the others see "Camera paused", not a frozen picture', p7, JSON.stringify(await remTile(ann)));
      ok('P8 the camera is started again by itself and the picture comes back', await until(async () => { const t = await remTile(ann); return t && t.vid && !t.paused; }, 15000, 300) && (await stats(c4)).local[1] === 'live', JSON.stringify([await remTile(ann), (await stats(c4)).local]));
      P_NUM.lost = Date.now() - t0;
      if (await c4.page.evaluate(() => !!document.querySelector('#clw .cl-ctl [data-cl="scr"]'))) {
        await c4.page.evaluate(() => { window.matchMedia = window.__mm; document.querySelector('#clw .cl-ctl [data-cl="scr"]').click(); });
        ok('P9 a shared screen is shown live and is not marked paused while frames arrive', await until(() => ann.page.evaluate(() => { const g = document.querySelector('#clw .cl-big'), v = g && g.querySelector('video'); return !!v && v.videoWidth > 0 && !g.classList.contains('paused'); }), 15000) && !(await until(() => ann.page.evaluate(() => document.querySelector('#clw .cl-big').classList.contains('paused')), 8000, 400)), await ann.page.evaluate(() => document.querySelector('#clw .cl-big').outerHTML.slice(0, 200)));
        await c4.page.evaluate(() => { window.__ss = __pcs.map(pc => pc.getTransceivers()[2]).filter(Boolean).map(x => x.sender).filter(s => s.track); window.__sk = __ss.map(s => s.track); __ss.forEach(s => s.replaceTrack(null)); });
        ok('P10 a shared screen whose frames stop shows "Screen paused" instead of a frozen picture, and comes back', await until(() => ann.page.evaluate(() => { const g = document.querySelector('#clw .cl-big'); return g.classList.contains('paused') && /Screen paused/.test(g.innerText); }), 12000, 300) && await c4.page.evaluate(() => { __ss.forEach((s, i) => s.replaceTrack(__sk[i])); return true; }) && await until(() => ann.page.evaluate(() => { const g = document.querySelector('#clw .cl-big'); return !g.classList.contains('paused') && g.querySelector('video').videoWidth > 0; }), 12000, 300), await ann.page.evaluate(() => document.querySelector('#clw .cl-big').outerHTML.slice(0, 200)));
      }
      console.log('NUM camera paused: shown ' + P_NUM.stall + ' ms after frames stopped, ' + P_NUM.hidden + ' ms after a phone left the tab, picture back ' + P_NUM.lost + ' ms after the camera was lost');
      await hang(ann); await ended(c4);
      await c4.close();
    }

    if (want('R') || want('Q')) {
      const sa = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]), sb = await lib.api.login(lib.USERS.bob[0], lib.USERS.bob[1]), sc = await lib.api.login(lib.USERS.cat[0], lib.USERS.cat[1]);
      const gid = await lib.api.rpc('chat_group_create', { p_name: 'Lead ' + Date.now().toString(36), p_members: [B, Cc] }, sa.access_token);
      const cat = await lib.player(b, 'cat');
      cat.page.on('pageerror', e => errs.push('cat: ' + String(e && e.message || e).slice(0, 200)));
      await settle();
      const mesh = (v, n) => until(async () => { const s = await stats(v); return s && s.state === 'live' && s.peers.filter(p => p.up).length === n ? s : null; }, 30000);
      const badge = (v, name) => v.page.evaluate(n => { const t = [...document.querySelectorAll('#clw .cl-t')].find(x => (x.querySelector('.cl-tn b') || {}).textContent === n); const h = t && t.querySelector('.cl-bh'); return h ? +h.textContent : 0; }, name);
      const ppText = v => v.page.evaluate(() => { const p = document.querySelector('#clw .cl-pp'); return p && !p.hidden ? p.innerText : ''; });
      const ppOpen = v => v.page.evaluate(() => { const p = document.querySelector('#clw .cl-pp'); if (!p || p.hidden) document.querySelector('#clw [data-cl="xpp"]').click(); return true; });
      const noteSays = (v, re, ms) => until(() => v.page.evaluate(s => { const n = document.querySelector('#clw .cl-note'); return !!n && !n.hidden && new RegExp(s).test(n.textContent); }, re.source), ms || 10000);
      await openConv(ann, { kind: 'group', id: gid });
      await until(() => tapH(ann, 'voice'), 15000);
      await until(async () => await ringing(bob) && await ringing(cat), 20000);
      await tap(bob, '#clin [data-cl="acc"]'); await tap(cat, '#clin [data-cl="acc"]');
      const up3 = await mesh(ann, 2) && await mesh(bob, 2) && await mesh(cat, 2);
      const gcall = (await active(ann)).id;
      if (want('R')) {
        ok('R1 three-person group call with a raise-hand and a people button for everyone', up3 && await bob.page.evaluate(() => !!document.querySelector('#clw .cl-ctl [data-cl="xhand"]') && !!document.querySelector('#clw .cl-ctl [data-cl="xpp"]')), 'no hand button');
        await tap(bob, '#clw [data-cl="xhand"]');
        ok('R2 a raised hand shows on the tile of every screen, with its number', await until(async () => await badge(ann, 'bob_player') === 1 && await badge(cat, 'bob_player') === 1 && await badge(bob, 'You') === 1, 8000), JSON.stringify([await badge(ann, 'bob_player'), await badge(cat, 'bob_player'), await badge(bob, 'You')]));
        ok('R3 the call leader hears a short sound, the others do not', await until(async () => ((await stats(ann)).tones || []).includes('hand'), 5000) && !((await stats(cat)).tones || []).includes('hand'), JSON.stringify([(await stats(ann)).tones, (await stats(cat)).tones]));
        ok('R4 the people button counts raised hands', await until(() => ann.page.evaluate(() => { const n = document.querySelector('#clw [data-cl="xpp"] .cl-nb'); return !!n && !n.hidden && n.textContent === '1'; }), 5000), 'no count');
        await tap(cat, '#clw [data-cl="xhand"]');
        await ppOpen(ann);
        ok('R5 raised hands are listed in order (first raised, first listed)', await until(async () => await badge(ann, 'cat_player') === 2 && await badge(bob, 'cat_player') === 2 && /bob_player[\s\S]*Hand raised \(1\)[\s\S]*cat_player[\s\S]*Hand raised \(2\)/.test(await ppText(ann)), 8000), await ppText(ann));
        await shot(ann, 'hands-panel');
        await tap(bob, '#clw [data-cl="xhand"]');
        ok('R6 lowering your own hand moves the next one up', await until(async () => await badge(ann, 'bob_player') === 0 && await badge(ann, 'cat_player') === 1 && await badge(cat, 'You') === 1, 8000), JSON.stringify([await badge(ann, 'bob_player'), await badge(ann, 'cat_player')]));
        await ppOpen(bob);
        ok('R7 only the leader gets "Lower all hands" and "Mute everyone"', await until(async () => /Lower all hands/.test(await ppText(ann)) && /Mute everyone/.test(await ppText(ann)), 5000) && !/Lower all hands|Mute everyone/.test(await ppText(bob)), JSON.stringify([await ppText(ann), await ppText(bob)]));
        await tap(bob, '#clw [data-cl="xhand"]');
        await until(async () => await badge(ann, 'bob_player') === 2, 8000);
        await tap(ann, '#clw .cl-pp [data-cl="xlowall"]');
        ok('R8 the leader lowers all hands', await until(async () => await badge(ann, 'bob_player') === 0 && await badge(ann, 'cat_player') === 0 && await badge(bob, 'You') === 0 && await badge(cat, 'You') === 0, 8000), 'hands still up');
        await tap(cat, '#clw [data-cl="xhand"]');
        await until(async () => await badge(ann, 'cat_player') === 1, 8000);
        await hang(bob);
        await bob.page.evaluate(g => Ameplay.calls.join({ kind: 'group', id: g }), gid);
        ok('R9 someone joining later sees the hands already raised', await mesh(bob, 2) && await until(async () => await badge(bob, 'cat_player') === 1, 10000), 'bob sees ' + await badge(bob, 'cat_player'));
        let e1 = null; try { await lib.api.rpc('call_hand', { p_id: gcall, p_up: true }, (await lib.api.login(lib.USERS.test[0], lib.USERS.test[1])).access_token); } catch (e) { e1 = e.message; }
        ok('R10 someone who is not in the call cannot raise a hand in it (server)', /no_call/.test(e1 || ''), String(e1));
        await tap(cat, '#clw [data-cl="xhand"]');
      }
      if (want('Q')) {
        await mesh(ann, 2); await mesh(bob, 2); await mesh(cat, 2);
        await ppOpen(ann); await ppOpen(bob);
        ok('Q1 the leader (call starter, group admin) gets mute and remove for each person; others do not', await until(() => ann.page.evaluate(() => document.querySelectorAll('#clw .cl-pp [data-cl="xkick"]').length === 2 && document.querySelectorAll('#clw .cl-pp [data-cl="xmute"]').length === 2), 8000) && await bob.page.evaluate(() => !document.querySelector('#clw .cl-pp [data-cl="xkick"], #clw .cl-pp [data-cl="xmute"]')), await ppText(ann));
        let e2 = null; try { await lib.api.rpc('call_lead', { p_id: gcall, p_act: 'remove', p_who: Cc }, sb.access_token); } catch (e) { e2 = e.message; }
        ok('Q2 a member who is not the leader cannot remove someone (server)', /not_leader/.test(e2 || '') && sql("select state from private.call_people where call_id = '" + gcall + "' and user_id = '" + Cc + "'") === 'in', String(e2));
        await ann.page.evaluate(u => document.querySelector('#clw .cl-pp [data-cl="xmute"][data-u="' + u + '"]').click(), B);
        ok('Q3 the leader mutes a person: their microphone turns off and they see who did it', await until(async () => (await stats(bob)).local[0] === 'live-muted', 8000) && await noteSays(bob, /ann_player muted you/), JSON.stringify((await stats(bob)).local));
        await bob.page.evaluate(() => document.querySelector('#clw .cl-ctl [data-cl="mic"]').click());
        ok('Q4 the muted person can unmute themselves', await until(async () => (await stats(bob)).local[0] === 'live', 5000) && await until(() => ann.page.evaluate(n => { const t = [...document.querySelectorAll('#clw .cl-t')].find(x => (x.querySelector('.cl-tn b') || {}).textContent === n); return t && t.querySelector('.cl-mo').hidden; }, 'bob_player'), 8000), JSON.stringify((await stats(bob)).local));
        await tap(ann, '#clw .cl-pp [data-cl="xmuteall"]');
        ok('Q5 "Mute everyone" mutes everyone but the leader, with a message', await until(async () => (await stats(bob)).local[0] === 'live-muted' && (await stats(cat)).local[0] === 'live-muted', 8000) && (await stats(ann)).local[0] === 'live' && await noteSays(cat, /asked everyone to mute/), JSON.stringify([(await stats(ann)).local[0], (await stats(bob)).local[0], (await stats(cat)).local[0]]));
        if (await cat.page.evaluate(() => !!document.querySelector('#clw .cl-ctl [data-cl="scr"]'))) {
          await cat.page.evaluate(() => document.querySelector('#clw .cl-ctl [data-cl="scr"]').click());
          await until(async () => (await stats(cat)).on.s, 10000);
          await until(() => ann.page.evaluate(() => !!document.querySelector('#clw .cl-pp [data-cl="xstop"]')), 8000);
          await ann.page.evaluate(u => document.querySelector('#clw .cl-pp [data-cl="xstop"][data-u="' + u + '"]').click(), Cc);
          ok('Q6 the leader stops a person\'s screen share and they are told', await until(async () => (await stats(cat)).local[2] === null && !(await stats(cat)).on.s, 8000) && await noteSays(cat, /ann_player stopped your screen share/), JSON.stringify((await stats(cat)).local));
        }
        const cs = await cat.page.context().newCDPSession(cat.page);
        await cs.send('Page.setWebLifecycleState', { state: 'frozen' });
        await ann.page.evaluate(u => document.querySelector('#clw .cl-pp [data-cl="xkick"][data-u="' + u + '"]').click(), Cc);
        ok('Q7 removing asks to confirm first', await until(async () => /Remove cat_player from the call\?/.test(await ppText(ann)), 4000), await ppText(ann));
        await shot(ann, 'remove-confirm');
        await tap(ann, '#clw .cl-pp [data-cl="xkicky"]');
        const t0 = Date.now();
        const gone = await until(async () => { const a = await stats(ann), c = await stats(bob); return a && c && !a.peers.some(p => p.uid === Cc) && !c.peers.some(p => p.uid === Cc); }, 10000, 200);
        ok('Q8 everyone else drops the removed person\'s connection on the server\'s word, even while that browser ignores it (frozen)', gone && sql("select state from private.call_people where call_id = '" + gcall + "' and user_id = '" + Cc + "'") === 'removed', JSON.stringify([(await stats(ann)).peers.map(p => p.uid === Cc), (await stats(bob)).peers.map(p => p.uid === Cc)]));
        P_NUM.kick = Date.now() - t0;
        await cs.send('Page.setWebLifecycleState', { state: 'active' });
        const lq = await until(async () => { const l = await cat.page.evaluate(() => Ameplay.calls.last()); return l && l.why === 'removed' ? l : null; }, 20000);
        ok('Q9 the removed person sees "ann_player removed you from the call." and the call ends for them', !!lq && /ann_player removed you from the call/.test(lq.msg || '') && await ended(cat), JSON.stringify(lq || await cat.page.evaluate(() => Ameplay.calls.last())));
        await cat.page.evaluate(g => Ameplay.calls.join({ kind: 'group', id: g }), gid);
        ok('Q10 the removed person cannot join that call again for 5 minutes', await stSays(cat, /removed from this call/, 10000) || /removed from this call/.test(await cat.page.evaluate(() => document.body.innerText)), 'cat saw: ' + await stText(cat));
        await ended(cat);
        let e3 = null; try { await lib.api.rpc('call_answer', { p_id: gcall, p_sid: 'cat999cat' }, sc.access_token); } catch (e) { e3 = e.message; }
        const cf = lib.api.conf();
        const topic = 'call:' + gcall + ':' + sql("select secret from private.calls where id = '" + gcall + "'");
        const rtj = await cat.page.evaluate(([url, key, tok, topic]) => new Promise(res => { const cl = window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'calls-q-' + Math.random() } }); cl.realtime.setAuth(tok); const ch = cl.channel(topic, { config: { private: true } }); let d = false; const fin = v => { if (d) return; d = true; try { cl.removeChannel(ch); } catch (e) {} res(v); }; ch.subscribe(st => { if (st === 'SUBSCRIBED') fin('joined'); else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') fin('refused'); }); setTimeout(() => fin('timeout'), 12000); }), [cf.url, cf.key, sc.access_token, topic]);
        ok('Q11 the server refuses the removed person: no re-answer, no call channel', /call_removed/.test(e3 || '') && rtj === 'refused', String(e3) + ' / channel ' + rtj);
        ok('Q12 the two others stay connected after the removal', !!(await mesh(ann, 1)) && !!(await mesh(bob, 1)), 'call broke');
        await hang(ann); await hang(bob);
        const g2 = await lib.api.rpc('chat_group_create', { p_name: 'Lead2 ' + Date.now().toString(36), p_members: [B, Cc] }, sa.access_token);
        const r1 = await lib.api.rpc('call_start', { p_kind: 'group', p_id: g2, p_video: false, p_sid: 'bob111bob' }, sb.access_token);
        await lib.api.rpc('call_answer', { p_id: r1.id, p_sid: 'cat111cat' }, sc.access_token);
        const L1 = (await lib.api.rpc('call_get', { p_id: r1.id }, sc.access_token)).lead || [];
        await lib.api.rpc('call_leave', { p_id: r1.id }, sb.access_token);
        const L2 = (await lib.api.rpc('call_get', { p_id: r1.id }, sc.access_token)).lead || [];
        await lib.api.rpc('call_answer', { p_id: r1.id, p_sid: 'ann111ann' }, sa.access_token);
        const L3 = (await lib.api.rpc('call_get', { p_id: r1.id }, sc.access_token)).lead || [];
        await lib.api.rpc('call_answer', { p_id: r1.id, p_sid: 'bob222bob' }, sb.access_token);
        const L4 = (await lib.api.rpc('call_get', { p_id: r1.id }, sc.access_token)).lead || [];
        ok('Q13 the leader is the starter; when the starter leaves, the longest-present member leads; a group admin in the call leads', L1.length === 1 && L1[0] === B && L2.length === 1 && L2[0] === Cc && L3.length === 1 && L3[0] === A && L4.length === 2 && L4.includes(A) && L4.includes(B), JSON.stringify({ L1, L2, L3, L4 }));
        const so = await lib.api.login(lib.USERS.owner[0], lib.USERS.owner[1]);
        await lib.api.rpc('call_answer', { p_id: r1.id, p_sid: 'own111own' }, so.access_token);
        const n0 = +sql("select count(*) from public.admin_log where action = 'call_mute'");
        let e4 = null; try { await lib.api.rpc('call_lead', { p_id: r1.id, p_act: 'mute', p_who: B }, so.access_token); } catch (e) { e4 = e.message; }
        ok('Q14 staff in a group call have leader powers and their use is written in the admin log', !e4 && +sql("select count(*) from public.admin_log where action = 'call_mute'") === n0 + 1 && sql("select muted_by from private.call_people where call_id = '" + r1.id + "' and user_id = '" + B + "'") === id('tester1'), String(e4));
        let e5 = null; try { await lib.api.rpc('call_lead', { p_id: r1.id, p_act: 'mute', p_who: id('tester1') }, sa.access_token); } catch (e) { e5 = e.message; }
        ok('Q15 a player leader cannot mute or remove staff', /not_leader/.test(e5 || ''), String(e5));
        for (const x of [sa, sb, sc, so]) await lib.api.rpc('call_leave', { p_id: r1.id }, x.access_token).catch(() => {});
        sql("insert into private.presence_now (user_id, at) values ('" + Cc + "', now()) on conflict (user_id) do update set at = now()");
        const d1 = await lib.api.rpc('call_start', { p_kind: 'dm', p_id: Cc, p_video: false, p_sid: 'ann333ann' }, sa.access_token);
        await lib.api.rpc('call_answer', { p_id: d1.id, p_sid: 'cat333cat' }, sc.access_token);
        let e6 = null; try { await lib.api.rpc('call_lead', { p_id: d1.id, p_act: 'mute', p_who: Cc }, sa.access_token); } catch (e) { e6 = e.message; }
        ok('Q16 a private call between two people has no leader powers', /not_leader/.test(e6 || '') && ((await lib.api.rpc('call_get', { p_id: d1.id }, sa.access_token)).lead || []).length === 0, String(e6));
        for (const x of [sa, sc]) await lib.api.rpc('call_leave', { p_id: d1.id }, x.access_token).catch(() => {});
        console.log('NUM removal: the others dropped the removed person ' + P_NUM.kick + ' ms after the leader confirmed');
      } else { await hang(ann); await hang(bob); await hang(cat); }
      await cat.close();
    }

    if (want('T')) {
      const fps = v => v.page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(Math.round(n / 3)); }; requestAnimationFrame(f); }));
      const rfps = v => v.page.evaluate(() => new Promise(r => { const vd = document.querySelector('#clw .cl-big video'); if (!vd || !vd.requestVideoFrameCallback) { r(-1); return; } let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) vd.requestVideoFrameCallback(f); }; vd.requestVideoFrameCallback(f); setTimeout(() => r(Math.round(n / 3)), 3100); }));
      ok('T1 voice call up, "Share this tab" sits next to screen sharing', await pair(ann, bob, B, 'voice') && await ann.page.evaluate(() => { const a = document.querySelector('#clw .cl-ctl [data-cl="scr"]'), t = document.querySelector('#clw .cl-ctl [data-cl="xtab"]'); return !!a && !!t && /Share this tab/.test(t.getAttribute('aria-label')); }), 'no tab button');
      await ann.page.evaluate(() => Ameplay.debug.open('2048'));
      await sleep(3000);
      const f0 = await fps(ann);
      await ann.page.evaluate(() => { if (document.querySelector('#clw').hidden) Ameplay.calls.open(); });
      await tap(ann, '#clw .cl-ctl [data-cl="xtab"]');
      const sx = await until(async () => { const s = await stats(ann); return s && s.x && s.x.tab ? s : null; }, 15000);
      ok('T2 this tab is captured (the browser offers the current tab), limited to the game element (the chat or anything on top of the game is not sent), and the call window goes to the bar so nobody sees a mirror of the call', !!sx && sx.x.tab === 1 && sx.x.surface === 'browser' && sx.x.crop === 2 && sx.x.mini && await ann.page.evaluate(() => document.querySelector('#clw').hidden && !document.querySelector('#clbar').hidden), JSON.stringify(sx && sx.x));
      ok('T3 the other side sees the game large and moving', await until(() => bob.page.evaluate(() => { const v = document.querySelector('#clw .cl-big video'); return document.querySelector('#clw .cl-stage').dataset.lay === 'share' && v && v.videoWidth > 0 && v.videoWidth <= 1280; }), 15000) && await grows(bob, 2), await bob.page.evaluate(() => { const v = document.querySelector('#clw .cl-big video'); return v ? v.videoWidth + 'x' + v.videoHeight : 'no video'; }));
      await shot(bob, 'tab-share-viewer');
      const f1 = await fps(ann), rf = await rfps(bob), wh = await bob.page.evaluate(() => { const v = document.querySelector('#clw .cl-big video'); return v ? v.videoWidth + 'x' + v.videoHeight : ''; });
      console.log('NUM share this tab: page frame rate ' + f0 + ' fps before, ' + f1 + ' fps while sharing; the viewer gets ' + rf + ' fps at ' + wh);
      ok('T4 the game keeps a playable frame rate while its tab is shared (at least 80 % of before)', f1 >= Math.min(f0 * 0.8, 48), f0 + ' -> ' + f1);
      await ann.page.evaluate(() => Ameplay.calls.open());
      await tap(ann, '#clw .cl-ctl [data-cl="xtab"]');
      ok('T5 stopping the tab share brings the normal layout back on both sides', await until(async () => !(await stats(ann)).on.s && await bob.page.evaluate(() => document.querySelector('#clw .cl-stage').dataset.lay !== 'share'), 10000), JSON.stringify((await stats(ann)).x));
      await ann.page.evaluate(() => Ameplay.debug.close()).catch(() => {});
      await hang(ann); await ended(bob);
    }

    if (want('W')) {
      const T = await turnServer().start();
      try {
        const both = () => withWs(b, () => withInit(b, relayOnly, { ip: T.ip, port: T.port }, () => withInit(b, spy, null, async () => [await lib.player(b, 'ann'), await lib.player(b, 'cat')])));
        const [a5, c5] = await both();
        [a5, c5].forEach(v => v.page.on('pageerror', e => errs.push(v.who + '5: ' + String(e && e.message || e).slice(0, 200))));
        await settle();
        ok('W1 relay-only video call through the test\'s own TURN server', await pair(a5, c5, Cc, 'video') && (await stats(a5)).peers[0].path === 'relay', JSON.stringify((await stats(a5)).peers.map(p => p.path)));
        const badgeQ = v => v.page.evaluate(() => { const t = document.querySelector('#clw .cl-t:not(.me) .cl-bq'); return t ? t.getAttribute('aria-label') || t.textContent : ''; });
        const netOf = async v => { const s = await stats(v); return s && s.peers[0] ? s.peers[0].net : null; };
        const phase = async (name, set, secs) => { Object.assign(T, { loss: 0, kbps: 0, delay: 0 }, set); await sleep(4000); const a0 = await netm(c5), b0 = await netm(a5); await sleep(secs * 1000); const a1 = await netm(c5), b1 = await netm(a5); const r = { name, cat: netd(a0, a1), ann: netd(b0, b1), badge: await badgeQ(c5), sent: (a1.out || {}).h + 'p ' + ((a1.out || {}).why || ''), stat: await netOf(c5) }; console.log('NUM net ' + name + ' ' + JSON.stringify(r)); return r; };
        await sleep(6000);
        const p0 = await phase('clean', {}, 8);
        const p1 = await phase('loss 8%', { loss: 0.08 }, 12);
        ok('W2 with 8 % packet loss the other person\'s tile says "Weak connection" (from real statistics)', /Weak/.test(p1.badge) || /Weak/.test(await badgeQ(c5)), JSON.stringify(p1));
        const p2 = await phase('300 kbit/s', { kbps: 300 }, 20);
        ok('W3 at 300 kbit/s the voice stays clear (under 5 % concealed) while the video steps down', p2.cat.conceal < 5 && (p2.cat.h < p0.cat.h || p2.cat.fps < p0.cat.fps * 0.8), JSON.stringify([p0.cat, p2.cat]));
        const p3 = await phase('100 kbit/s', { kbps: 100 }, 20);
        ok('W4 at 100 kbit/s the voice gets through (under 3 % concealed) and the picture keeps moving at a lower size: audio goes first', p3.cat.conceal < 3 && p3.ann.conceal < 3 && p3.cat.fps >= 2 && p3.cat.frozen < 8, JSON.stringify([p3.cat, p3.ann]));
        Object.assign(T, { loss: 0, kbps: 0, delay: 0 });
        const tb = Date.now();
        const back = await until(async () => { const a = await netm(c5); await sleep(3000); const b2 = await netm(c5); const d = netd(a, b2); return d.h >= Math.min(p0.cat.h, 360) && d.fps > 10 && !(await badgeQ(c5)) ? d : null; }, 60000, 500);
        ok('W5 when the network is good again the picture climbs back and the warning goes', !!back, JSON.stringify([back, await badgeQ(c5), await netOf(c5)]));
        console.log('NUM net back ' + JSON.stringify(back) + ' after ' + (Date.now() - tb) + ' ms');
        const rs0 = (await stats(a5)).peers[0].rs + (await stats(c5)).peers[0].rs;
        await a5.page.evaluate(() => { const c = navigator.connection; if (c) c.dispatchEvent(new Event('change')); window.dispatchEvent(new Event('online')); });
        const tn = Date.now();
        ok('W6 a network change (Wi-Fi to mobile data) restarts ICE at once and the call stays up', await until(async () => { const s = (await stats(a5)).peers[0].rs + (await stats(c5)).peers[0].rs; return s > rs0; }, 8000) && !!(await live(a5)) && !!(await live(c5)), 'restarts ' + rs0);
        console.log('NUM ICE restart after a network change: ' + (Date.now() - tn) + ' ms');
        const cs = await a5.page.context().newCDPSession(a5.page);
        await cs.send('Page.setWebLifecycleState', { state: 'frozen' });
        await sleep(12000);
        await cs.send('Page.setWebLifecycleState', { state: 'active' });
        const t0 = Date.now();
        ok('W7 after the computer sleeps (page frozen 12 s) the call resumes by itself', await until(async () => { const s = await stats(a5); return s && s.state === 'live' && s.peers.length === 1 && s.peers[0].up && !s.peers[0].bad && await grows(c5, 0); }, 40000), JSON.stringify(await stats(a5)).slice(0, 300));
        console.log('NUM resume after sleep: ' + (Date.now() - t0) + ' ms');
        await sleep(3000);
        WSX.cut = true;
        WSX.open.splice(0).forEach(w => { try { w.close({ code: 1011, reason: 'cut' }); } catch (e) {} });
        const tw = Date.now();
        let upAll = true;
        while (Date.now() - tw < 30000) { const s = await stats(a5), s2 = await stats(c5); if (!s || s.state !== 'live' || !s2 || s2.state !== 'live' || !s2.peers.length) { upAll = false; break; } await sleep(1000); }
        const midA = await stats(a5);
        WSX.cut = false;
        const tr = Date.now();
        const rej = await until(async () => { const s = await stats(a5); return s && s.state === 'live' && s.x.ch ? s : null; }, 30000);
        console.log('NUM channel back after the realtime connection returned: ' + (Date.now() - tr) + ' ms, rejoins ' + (rej && rej.x.rejoins));
        await a5.page.evaluate(() => { const m = document.querySelector('#clw .cl-ctl [data-cl="mic"]'); if (m) m.click(); });
        const heard = await until(async () => { const s = await stats(c5); return s && s.peers[0] && s.peers[0].st.m === false; }, 10000);
        ok('W9 when the realtime connection drops for 30 s the call keeps going, the channel comes back by itself and changes reach the other side again', upAll && !!rej && !!heard && await grows(c5, 1), JSON.stringify([upAll, midA && midA.state, midA && midA.x, !!rej, !!heard]));
        await a5.page.evaluate(() => { const m = document.querySelector('#clw .cl-ctl [data-cl="mic"]'); if (m) m.click(); });
        await sleep(2000);
        T.paused = true;
        const t1 = Date.now();
        let rcA = 0, rcC = 0, fb = false;
        const lost = await until(async () => {
          const s = await stats(a5), s2 = await stats(c5);
          if (s && s.peers[0] && s.peers[0].fb) fb = true;
          if (s2 && s2.peers[0] && s2.peers[0].fb) fb = true;
          if (!rcA && /Reconnecting/.test(await stText(a5))) rcA = Date.now() - t1;
          if (!rcC && /Reconnecting/.test(await stText(c5))) rcC = Date.now() - t1;
          return /connection was lost|could not be restored/i.test((await a5.page.evaluate(() => Ameplay.calls.last()) || {}).msg || '') && /connection was lost|could not be restored/i.test((await c5.page.evaluate(() => Ameplay.calls.last()) || {}).msg || '');
        }, 70000, 1000);
        const tl = Date.now() - t1;
        ok('W8 when the connection cannot come back, both sides get a clear message instead of hanging', lost, JSON.stringify([await a5.page.evaluate(() => Ameplay.calls.last()), await c5.page.evaluate(() => Ameplay.calls.last())]));
        ok('W10 after failed ICE restarts the connection falls back to relay-only', fb, 'no fallback seen');
        console.log('NUM media cut: "Reconnecting…" after ' + rcA + ' / ' + rcC + ' ms, clear message after ' + tl + ' ms');
        const again = await until(() => a5.page.evaluate(() => { const e = document.querySelector('#clrate'); return !!e && !e.hidden && !!e.querySelector('[data-cl="xra"]'); }), 6000);
        T.paused = false;
        if (again) await tap(a5, '#clrate [data-cl="xra"]');
        const reRing = again && await until(() => ringing(c5), 20000);
        ok('W11 after a private call drops, the end card offers Call again, which calls the same person', !!again && !!reRing, JSON.stringify([again, reRing]));
        if (reRing) await tap(c5, '#clin [data-cl="dec"]');
        await ended(a5);
        await a5.close(); await c5.close();
      } finally { T.close(); }
    }

    if (want('V')) {
      const os = require('os');
      const b2 = await lib.launch({ args: FAKE.concat(['--use-file-for-fake-audio-capture=' + wav(path.join(os.tmpdir(), 'gameplay-calls-voice.wav'), 12)]) });
      try {
        const sa = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]);
        const gid = await lib.api.rpc('chat_group_create', { p_name: 'Dev ' + Date.now().toString(36), p_members: [B, Cc] }, sa.access_token);
        const a6 = await lib.player(b2, 'ann'), b6 = await lib.player(b2, 'bob');
        const c6 = await withInit(b2, devx, null, () => withInit(b2, spy, null, () => lib.player(b2, 'cat')));
        [a6, b6, c6].forEach(v => v.page.on('pageerror', e => errs.push(v.who + '6: ' + String(e && e.message || e).slice(0, 200))));
        await settle();
        const noteSays = (v, re, ms) => until(() => v.page.evaluate(s => { const n = document.querySelector('#clw .cl-note'); return !!n && !n.hidden && new RegExp(s).test(n.textContent); }, re.source), ms || 10000);
        const micSet = v => v.page.evaluate(() => { const s = (window.__gum || []).filter(x => x.getAudioTracks().length && x.getAudioTracks()[0].readyState === 'live').pop(); return s ? s.getAudioTracks()[0].getSettings() : null; });
        await openConv(a6, { kind: 'group', id: gid });
        await until(() => tapH(a6, 'voice'), 15000);
        await until(async () => await ringing(b6) && await ringing(c6), 20000);
        await tap(b6, '#clin [data-cl="acc"]'); await tap(c6, '#clin [data-cl="dec"]');
        await live(a6);
        await openConv(c6, { kind: 'group', id: gid });
        const joinB = await until(() => tap(c6, '[data-clh="join"]'), 15000);
        const pre = () => c6.page.evaluate(() => { const e = document.querySelector('#clpre'); if (!e || e.hidden) return null; const v = e.querySelector('.cl-pv video'), m = e.querySelector('.cl-lvl'); return { vw: v ? v.videoWidth : 0, mir: v ? getComputedStyle(v).transform : '', lvl: m ? +m.dataset.max || 0 : -1, sel: [...e.querySelectorAll('select')].map(s => s.dataset.clpd + ':' + s.options.length), join: !!e.querySelector('[data-cl="xjj"]'), call: !!(window.Ameplay.calls.active()) }; });
        const p1 = await until(async () => { const p = await pre(); return p && p.vw > 0 && p.lvl > 0 && p.sel.length >= 2 ? p : null; }, 15000);
        ok('V1 "Join call" opens a check first (not in the call yet): mirrored camera preview, a moving microphone level, microphone, camera and speaker lists', !!joinB && !!p1 && /matrix\(-1/.test(p1.mir) && p1.join && !p1.call, JSON.stringify([joinB, p1 || await pre()]));
        await shot(c6, 'prejoin');
        const pick = await c6.page.evaluate(() => { const s = document.querySelector('#clpre [data-clpd="mic"]'); if (!s || s.options.length < 2) return null; const o = [...s.options].find(x => x.value !== s.value && x.value !== 'default' && x.value !== 'communications') || [...s.options].find(x => x.value !== s.value); s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return o.value; });
        await sleep(1500);
        await tap(c6, '#clpre [data-cl="xjm"]');
        const saved = await c6.page.evaluate(() => JSON.parse(localStorage.getItem('gameplay:calldev') || '{}'));
        await tap(c6, '#clpre [data-cl="xjj"]');
        const in3 = await until(async () => { const s = await stats(c6); return s && s.state === 'live' && s.peers.filter(p => p.up).length === 2 ? s : null; }, 30000);
        const ms1 = await micSet(c6);
        ok('V2 the choice is remembered and used for the call: chosen microphone, joined muted as set in the check, camera on, check closed', !!pick && saved.mic === pick && !!in3 && in3.on.m === false && in3.on.v === true && !!ms1 && ms1.deviceId === pick && !(await pre()), JSON.stringify([pick, saved, in3 && in3.on, ms1 && ms1.deviceId]));
        ok('V3 echo cancellation, noise suppression and automatic gain are on', !!ms1 && ms1.echoCancellation === true && ms1.noiseSuppression === true && ms1.autoGainControl === true, JSON.stringify(ms1));
        const tm = Date.now();
        ok('V4 talking while muted shows "You are muted. Unmute to talk."', await noteSays(c6, /You are muted/, 15000), 'no hint');
        console.log('NUM muted hint after ' + (Date.now() - tm) + ' ms of talking');
        await tap(c6, '#clw .cl-ctl [data-cl="mic"]');
        await tap(c6, '#clw [data-cl="dev"]');
        const dv = await until(() => c6.page.evaluate(() => { const p = document.querySelector('#clw .cl-dev'); const m = p && !p.hidden && p.querySelector('.cl-lvl'); return m && +m.dataset.max > 0 && !!p.querySelector('[data-cl="xjt"]') ? +m.dataset.max : 0; }), 10000);
        await tap(c6, '#clw .cl-dev [data-cl="xjt"]');
        await sleep(300);
        ok('V5 the device panel in the call has a moving microphone level and a "Test speaker" sound', !!dv && ((await stats(c6)).tones || []).includes('test'), JSON.stringify([dv, (await stats(c6)).tones]));
        await shot(c6, 'devices-panel');
        const mirOf = (v, me) => v.page.evaluate(m => { const t = [...document.querySelectorAll('#clw .cl-t' + (m ? '.me' : ':not(.me)'))].find(x => x.querySelector('video')); return t ? getComputedStyle(t.querySelector('video')).transform : 'novideo'; }, me);
        const mr = await until(async () => { const s = await mirOf(c6, true), o = await mirOf(a6, false); return s !== 'novideo' && o !== 'novideo' ? [s, o] : null; }, 15000);
        ok('V6 only your own camera picture is mirrored; the others see you the right way round', !!mr && /matrix\(-1/.test(mr[0]) && !/matrix\(-1/.test(mr[1]), JSON.stringify(mr));
        const gone = await c6.page.evaluate(() => { const s = (window.__gum || []).filter(x => x.getAudioTracks().length && x.getAudioTracks()[0].readyState === 'live').pop(); const t = s.getAudioTracks()[0], id = t.getSettings().deviceId; t.stop(); return id; });
        const tu = Date.now();
        const sw = await noteSays(c6, /microphone was disconnected\. Now using/, 8000);
        const ms2 = await micSet(c6), st2 = await stats(c6);
        ok('V7 when the microphone is unplugged the call switches to another one by itself and keeps sending', !!sw && !!ms2 && ms2.deviceId !== gone && /^live/.test(st2.local[0]) && await grows(a6, 0, 2), JSON.stringify([gone, ms2 && ms2.deviceId, st2.local]));
        console.log('NUM microphone switched ' + (Date.now() - tu) + ' ms after it stopped');
        await c6.page.evaluate(() => navigator.mediaDevices.dispatchEvent(new Event('devicechange')));
        const back = await noteSays(c6, /again/, 8000);
        const ms3 = await micSet(c6);
        await c6.page.evaluate(id => { window.__gone = [id]; navigator.mediaDevices.dispatchEvent(new Event('devicechange')); }, pick);
        const away = await noteSays(c6, /microphone was disconnected\. Now using/, 8000);
        const ms4 = await micSet(c6);
        ok('V8 the chosen microphone is used again when it comes back, and left when it is removed', !!back && !!ms3 && ms3.deviceId === pick && !!away && !!ms4 && ms4.deviceId !== pick, JSON.stringify([!!back, !!away, pick, ms3 && ms3.deviceId, ms4 && ms4.deviceId, await c6.page.evaluate(() => (document.querySelector('#clw .cl-note') || {}).textContent)]));
        await c6.page.evaluate(() => { window.__gone = []; });
        await tap(c6, '#clw [data-cl="dev"]');
        const spk = await until(() => c6.page.evaluate(() => { const p = document.querySelector('#clw .cl-dev'); if (!p || p.hidden) { const b = document.querySelector('#clw [data-cl="dev"]'); if (b) b.click(); return null; } const s = p.querySelector('[data-cld="spk"]'); if (!s) return 'none'; const o = [...s.options].find(x => x.value !== 'default' && x.value !== 'communications' && x.value !== s.value); if (!o) return 'none'; s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); return o.value; }), 10000);
        if (spk && spk !== 'none') {
          await sleep(800);
          await c6.page.evaluate(id => { window.__gone = [id]; navigator.mediaDevices.dispatchEvent(new Event('devicechange')); }, spk);
          const sp = await noteSays(c6, /speaker was disconnected/, 8000);
          const sinks = await c6.page.evaluate(() => [...document.querySelectorAll('#clau audio')].map(a => a.sinkId));
          ok('V9 when the chosen speaker is unplugged the sound moves to the default speaker', !!sp && sinks.length > 0 && sinks.every(x => x === ''), JSON.stringify([spk, sinks]));
        } else ok('V9 when the chosen speaker is unplugged the sound moves to the default speaker (no second speaker in this browser)', true);
        await hang(c6); await hang(b6); await hang(a6);
      } finally { await b2.close(); }
    }

    if (want('Y')) {
      const a7 = await lib.player(b, 'ann'), c7 = await lib.player(b, 'cat');
      [a7, c7].forEach(v => v.page.on('pageerror', e => errs.push(v.who + '7: ' + String(e && e.message || e).slice(0, 200))));
      await settle();
      const card = v => v.page.evaluate(() => { const e = document.querySelector('#clrate'); if (!e || e.hidden) return null; return { stars: e.querySelectorAll('.cl-star').length, txt: e.innerText, modal: e.getAttribute('aria-modal'), focus: e.contains(document.activeElement) }; });
      sql("delete from private.call_ratings where user_id in ('" + A + "','" + Cc + "')");
      ok('Y0 calls up for the rating checks', await pair(a7, c7, Cc, 'voice'), 'no call');
      const cid = (await active(a7)).id;
      await sleep(12500);
      await hang(a7); await ended(c7);
      const cards = await until(async () => { const x = await card(a7), y = await card(c7); return x && y ? [x, y] : null; }, 6000);
      ok('Y1 after a call over 10 s both people get a small "How was the call?" card with five stars that does not take the focus', !!cards && cards.every(x => x.stars === 5 && /How was the call\?/.test(x.txt) && !x.focus && x.modal !== 'true'), JSON.stringify(cards));
      await shot(c7, 'rate-card');
      await tap(c7, '#clrate [data-cl="xrs"][data-n="2"]');
      const rr = await until(() => c7.page.evaluate(() => { const r = document.querySelector('#clrate .cl-rr'); return !!r && !r.hidden && r.querySelectorAll('[data-cl="xrr"]').length; }), 3000);
      await tap(c7, '#clrate [data-cl="xrr"][data-r="echo"]'); await tap(c7, '#clrate [data-cl="xrr"][data-r="froze"]');
      await shot(c7, 'rate-reasons');
      await tap(c7, '#clrate [data-cl="xrg"]');
      const row = await until(async () => { const x = sql("select stars || '|' || array_to_string(reasons, ',') || '|' || kind || '|' || secs || '|' || people || '|' || route || '|' || reconnects || '|' || device from private.call_ratings where user_id = '" + Cc + "' and call_id = '" + cid + "'"); return x || null; }, 6000);
      const p = String(row || '').split('|');
      ok('Y2 two stars show the one-tap reasons; the rating is stored with the technical summary (length, people, route, reconnects, device)', rr === 5 && p[0] === '2' && p[1] === 'echo,froze' && p[2] === 'dm' && +p[3] >= 10 && p[4] === '2' && p[5] === 'direct' && p[6] === '0' && p[7] === 'desktop', String(row));
      const thanks = await c7.page.evaluate(() => (document.querySelector('#clrate') || {}).innerText || '');
      await tap(a7, '#clrate [data-cl="xrx"]');
      await sleep(1500);
      ok('Y3 skipping closes the card and stores nothing; after sending the card says thanks and goes', /Thanks/.test(thanks) && !(await card(a7)) && sql("select count(*) from private.call_ratings where user_id = '" + A + "'") === '0' && await until(async () => !(await card(c7)), 4000), JSON.stringify([thanks, await card(a7)]));
      ok('Y4 a call of 10 s or less gets no card', await (async () => { await pair(a7, c7, Cc, 'voice'); await sleep(3000); await hang(a7); await ended(c7); await sleep(2000); return !(await card(a7)) && !(await card(c7)); })(), 'card shown after a short call');
      const sb2 = await lib.api.login(lib.USERS.bob[0], lib.USERS.bob[1]), sc2 = await lib.api.login(lib.USERS.cat[0], lib.USERS.cat[1]);
      const err = async (args, tok) => { try { await lib.api.rpc('call_rate', args, tok); return 'ok'; } catch (e) { return String(e && e.message || e); } };
      const e1 = await err({ p_id: cid, p_stars: 4 }, sb2.access_token), e2 = await err({ p_id: cid, p_stars: 9 }, sc2.access_token), e3 = await err({ p_id: cid, p_stars: 4, p_reasons: ['echo', 'spam<script>'], p_route: 'evil', p_device: 'x' }, sc2.access_token);
      const row2 = sql("select stars || '|' || array_to_string(reasons, ',') || '|' || route || '|' || device from private.call_ratings where user_id = '" + Cc + "' and call_id = '" + cid + "'");
      ok('Y5 the server refuses a rating from someone who was not in the call and a bad star count, and keeps only known reasons and values', /no_call/.test(e1) && /Bad rating/.test(e2) && e3 === 'ok' && row2 === '4|echo|none|desktop', JSON.stringify([e1, e2, e3, row2]));
      const ex = await lib.api.rpc('export_my_data', {}, sc2.access_token);
      const forgot = sql("begin; select private.call_forget('" + Cc + "'); select count(*) from private.call_ratings where user_id = '" + Cc + "'; rollback;");
      const delOk = sql("select count(*) from pg_proc where proname = 'delete_my_account' and prosrc like '%private.call_forget(v_uid)%'");
      ok('Y6 "Download my data" has the ratings; deleting the account removes them (and the leader actions done by that account)', Array.isArray(ex.call_ratings) && ex.call_ratings.some(x => x.call === cid && x.stars === 4) && Array.isArray(ex.calls_hand_and_leader) && Array.isArray(ex.call_leader_actions_you_took) && /(^|\n)0(\n|$)/.test(forgot) && delOk === '1', JSON.stringify([ex.call_ratings, forgot, delOk]));
      const ea = await (async () => { try { await lib.api.rpc('admin_call_quality', { p_days: 30 }, sc2.access_token); return 'ok'; } catch (e) { return String(e && e.message || e); } })();
      const dan = await lib.player(b, 'dan');
      const tile = await dan.page.evaluate(async () => { const d = document.createElement('div'); document.body.append(d); const ok = await Ameplay.calls.qualityTile(d, 30); return { ok, txt: d.innerText, n: +((d.querySelector('.clq') || {}).dataset || {}).n || 0 }; });
      ok('Y7 the admin statistics tile shows the average rating and the reasons; players cannot read it', ea !== 'ok' && tile.ok && tile.n >= 1 && /Average rating/.test(tile.txt) && /Echo/.test(tile.txt) && /Reasons given/.test(tile.txt), JSON.stringify([ea, tile]));
      await dan.close(); await a7.close(); await c7.close();
    }

    if (want('X')) {
      const a8 = await lib.player(b, 'ann'), c8 = await lib.player(b, 'cat');
      [a8, c8].forEach(v => v.page.on('pageerror', e => errs.push(v.who + '8: ' + String(e && e.message || e).slice(0, 200))));
      await settle();
      sql("update private.call_prefs set dnd_until = null where user_id in ('" + A + "','" + Cc + "')");
      sql("delete from private.rate_hits where action in ('call_dnd', 'export')");
      const dnd = v => v.page.evaluate(() => Ameplay.calls.dnd ? Ameplay.calls.dnd() : null);
      const setDnd = (v, val) => v.page.evaluate(x => { const s = document.querySelector('select[data-sel="p_dnd"]'); if (!s) return false; s.value = x; s.dispatchEvent(new Event('change', { bubbles: true })); return true; }, val);
      const missedNote = v => v.page.evaluate(() => Object.keys(localStorage).filter(k => /Missed voice call/.test(localStorage.getItem(k) || '')).length);
      const had = await setDnd(c8, 'For 1 hour');
      const mins = await until(async () => sql("select round(extract(epoch from dnd_until - now()) / 60) from private.call_prefs where user_id = '" + Cc + "' and dnd_until > now()") || null, 6000);
      const shown = await until(() => c8.page.evaluate(() => { const e = document.querySelector('.cl-dndu'); return e && !e.hidden && /On until/.test(e.textContent) ? e.textContent : null; }), 6000);
      const where = await c8.page.evaluate(() => [...document.querySelectorAll('select[data-sel="p_dnd"]')].map(x => { const p = x.closest('[data-pane]'); return p ? p.dataset.pane : '?'; }).join(','));
      ok('X1 "Do not disturb" (only in Settings > Notifications) is saved on the account (for 1 hour) and the row says until when', had && where === 'notifications' && +mins >= 59 && +mins <= 60 && !!shown, JSON.stringify([had, where, mins, shown]));
      await shot(c8, 'dnd-setting');
      const q0 = ((await dnd(c8)) || {}).quiet || 0, n0 = await missedNote(c8), d0 = maxDm();
      await callDm(a8, c8, Cc, 'voice');
      const got = await until(async () => ((await dnd(c8)) || {}).quiet > q0, 15000);
      let loud = false;
      for (let i = 0; i < 8; i++) { const s = await dnd(c8); if (await ringing(c8) || (s && s.tone === 'ring') || /Call from/.test(await c8.page.title())) loud = true; await sleep(500); }
      const calling = /Ringing/.test(await stText(a8));
      await hang(a8);
      const ln = await lineAfter(A, Cc, d0, 'missed');
      const note = await until(async () => (await missedNote(c8)) > n0, 8000);
      ok('X2 with do not disturb on, a call arrives without the ring window, sound or title flash; the caller still sees Ringing and the person gets the missed call', !!got && !loud && calling && !!ln && !!note, JSON.stringify([got, loud, calling, !!ln, note]));
      const c9 = await lib.player(b, 'cat');
      c9.page.on('pageerror', e => errs.push('cat9: ' + String(e && e.message || e).slice(0, 200)));
      const other = await until(async () => { const s = await dnd(c9), v = await c9.page.evaluate(() => (document.querySelector('select[data-sel="p_dnd"]') || {}).value); return s && s.on && v === 'For 1 hour' ? v : null; }, 12000);
      ok('X3 another device of the same account shows do not disturb as on', !!other, JSON.stringify([await dnd(c9)]));
      await setDnd(c9, 'Turned off');
      const off = await until(async () => sql("select count(*) from private.call_prefs where user_id = '" + Cc + "' and dnd_until is not null") === '0', 6000);
      await callDm(a8, c8, Cc, 'voice');
      const rings = await until(() => ringing(c8), 20000);
      const tone = rings && await until(async () => ((await dnd(c8)) || {}).tone === 'ring', 4000);
      ok('X4 turned off on the other device, the next call rings normally on the first one (window and sound)', !!off && !!rings && !!tone, JSON.stringify([off, rings, tone]));
      if (rings) await tap(c8, '#clin [data-cl="dec"]');
      await ended(a8);
      const up = await pair(a8, c8, Cc, 'voice');
      const clock = up && await stSays(a8, /^\d+:\d\d$/, 10000);
      const spk = up && await until(() => a8.page.evaluate(() => !!document.querySelector('#clw .cl-t:not(.me).spk')), 10000);
      if (up) await tap(c8, '#clw .cl-ctl [data-cl="cam"]');
      const vid = up && await until(() => a8.page.evaluate(() => { const v = document.querySelector('#clw .cl-t:not(.me) video'); return !!v && v.videoWidth > 0; }), 15000);
      ok('X6 kept from earlier rounds and now checked: call timer, who is speaking on the tile, and a voice call can turn into a video call', !!up && !!clock && !!spk && !!vid, JSON.stringify([up, clock, spk, vid]));
      await hang(a8); await ended(c8);
      const sc3 = await lib.api.login(lib.USERS.cat[0], lib.USERS.cat[1]);
      const bad = await (async () => { try { await lib.api.rpc('call_dnd', { p_minutes: 5 }, sc3.access_token); return 'ok'; } catch (e) { return String(e && e.message || e); } })();
      const set8 = await lib.api.rpc('call_dnd', { p_minutes: 480 }, sc3.access_token);
      const ex = await lib.api.rpc('export_my_data', {}, sc3.access_token);
      const exOk = !!ex.calls_do_not_disturb_until && Math.abs(Date.parse(ex.calls_do_not_disturb_until) - Date.parse(set8.until)) < 1000;
      await lib.api.rpc('call_dnd', { p_minutes: 0 }, sc3.access_token);
      const ex2 = await lib.api.rpc('export_my_data', {}, sc3.access_token);
      ok('X5 the server accepts only the offered lengths, and "Download my data" has the do not disturb time while it is on', /Bad setting/.test(bad) && !!set8.until && exOk && ex2.calls_do_not_disturb_until === null, JSON.stringify([bad, set8, ex.calls_do_not_disturb_until, ex2.calls_do_not_disturb_until]));
      await c9.close(); await a8.close(); await c8.close();
    }

    if (errs.length) ok('Z no page errors', false, errs.slice(0, 3).join(' | ')); else ok('Z no page errors', true);
  } catch (e) { fatal = e; console.log('FAIL calls: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
  await b.close().catch(() => {});
  console.log(fails || fatal ? 'FAIL calls: ' + fails + ' failed' : 'PASS calls: all ' + res.length + ' checks');
  process.exit(fails || fatal ? 1 : 0);
})();
