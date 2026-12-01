        const dz = v => Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85;
        const uiValCtx = (a, b, off) => off ? Math.max(uiBM.k[a] !== uiBM.k[b] && keys.has(uiBM.k[a]) ? 1 : 0, uiBM.p[a] !== uiBM.p[b] ? uiPad.v[uiBM.p[a]] || 0 : 0) : uiVal(a);
        const readInput = (v, k) => {
          const T = v.T, V = uiVal, air = !!v.car && !v.car.onGround, tr = CFG.input.trigger;
          let thr = V('thr') - uiValCtx('rev', 'roll', air), str = V('sr') - V('sl'), pit = V('pu') - V('pd'), yaw = V('yr') - V('yl');
          if (T.id !== null) { thr = clamp(-dz(T.y) * 1.25, -1, 1); str = clamp(dz(T.x) * 1.25, -1, 1); pit = -thr; yaw = str; }
          const slide = V('slide') > tr || T.slide, rl = V('arl'), rr = V('arr');
          k.throttle = thr; k.steer = str; k.pitch = pit; k.yaw = yaw; k.roll = 0;
          if (rl > 0 || rr > 0) k.roll = clamp(rr - rl, -1, 1);
          else if (uiValCtx('roll', 'rev', !air) > tr || T.slide) { k.roll = yaw; k.yaw = 0; }
          k.boost = Math.max(V('boost'), V('boost2')) > 0.5 || T.boost;
          k.jump = Math.max(V('jump'), V('jump2')) > 0.5 || T.jump || v.latch;
          k.slide = slide; v.latch = false; v.rear = V('rear') > 0.5;
          v.lookX = clamp(V('lkr') - V('lkl'), -1, 1); v.lookY = clamp(V('lkd') - V('lku'), -1, 1);
        };


        const r1 = x => Math.round(x * 10) / 10;
        const CARK = ['car', 'a', 'b', 'scorer', 'assist'];
        const ser = e => {
          const o = {};
          for (const k in e) { const x = e[k]; if (CARK.includes(k)) o[k] = x ? W.cars.indexOf(x) : -1; else if (k === 'pad') o.pad = W.pads.indexOf(x); else if (k === 'p') o.p = [r1(x.x), r1(x.y), r1(x.z)]; else if (typeof x !== 'object' || x === null) o[k] = x; }
          if (e.type === 'end') o.st = W.cars.map(c => c.st);
          return o;
        };
        const deser = o => {
          if (!o || typeof o !== 'object' || typeof o.type !== 'string') return null;
          const e = {};
          for (const k in o) { const x = o[k]; if (CARK.includes(k)) e[k] = x >= 0 ? W.cars[x] || null : null; else if (k === 'pad') e.pad = W.pads[x] || W.pads[0]; else if (k === 'p') e.p = Array.isArray(x) ? v3(+x[0] || 0, +x[1] || 0, +x[2] || 0) : v3(); else e[k] = x; }
          return e;
        };
        const applyStats = ss => { if (Array.isArray(ss)) ss.forEach((st, i) => { if (W.cars[i] && st && typeof st === 'object') W.cars[i].st = Object.assign({}, W.cars[i].st, st); }); };
        const uiNeutral = k => { k.throttle = k.steer = k.pitch = k.yaw = k.roll = 0; k.boost = k.jump = k.slide = false; return k; };
        const uiLT = new Set(['jump', 'djump', 'dodge', 'land', 'flipreset', 'touch', 'pad']);
        const uiNetRoom = () => !!(api.net && typeof api.net.room === 'function');
        const uiNetName = s => typeof s === 'string' && s.trim() ? s.replace(/[^\w .\-!?]/g, '').trim().slice(0, 16) || null : null;
        const uiPlClean = l => (Array.isArray(l) ? l : []).filter(p => p && typeof p.id === 'string').slice(0, 6).map(p => ({ id: p.id, name: uiNetName(p.name) || 'Player', host: !!p.host }));
        const uiRoomOpts = () => ({ title: 'Rocket League', sizes: [2, 4, 6], defaultSize: 2, min: 2, max: 6, bots: true, name: saved.name });
        const leaveOnline = () => { uiLbEl.hidden = true; if (!online) return; online = null; netGen++; try { api.net.close(); } catch (e) {   } };
        const uiPing = c => {
          if (!online || !online.ids) return 0;
          const id = online.ids[W.cars.indexOf(c)];
          if (!id) return 0;
          if (online.role === 'guest' && id === online.id) return api.net.rtt || 0;
          const p = (api.net.players || []).find(x => x.id === id);
          return p ? Math.round(+p.ping || 0) : 0;
        };
        const friendLeft = (msg, ttl) => {
          if (!online) return;
          online.left = true; paused = true; ui = 'left'; uiDlgClose(); uiOptEl.hidden = true; uiLd.hidden = true; uiLbEl.hidden = true;
          pz.innerHTML = `<div class="dp pnl"><h2 class="pt">${esc(ttl || 'Disconnected')}</h2><div class="dq"><i>!</i><p>${esc(msg)}</p></div><div class="db"><button class="rb on" data-a="m">Main Menu</button></div></div>`;
          pz.hidden = false; endEl.hidden = true;
        };
        const uiLbFix = () => {
          const o = online, L = o && o.L;
          if (!L) return;
          const ids = o.pl.map(p => p.id);
          L.size = clamp(Math.max(L.bots ? Math.ceil((o.psz || 2) / 2) : 1, Math.ceil(ids.length / 2)), 1, 3);
          L.tm = {}; ids.forEach((id, i) => { L.tm[id] = i % 2; });
        };
        const uiLbRender = () => {
          const o = online;
          if (!o || ui !== 'lobby') return;
          const host = o.role === 'host', code = api.net.code ? `<span class="lbc">Party<b>${esc(api.net.code)}</b></span>` : '';
          const L = o.L, n = o.pl.length, sz = L ? uiSZ[L.size] + ' · ' + (L.bots ? 'Bots fill empty seats' : 'Players only') : '';
          uiLbEl.innerHTML = `<div class="lbx pnl"><div class="lbh"><h2 class="pt">Private Match</h2>${code}</div><div class="md">${host ? 'Starting the match' : 'Waiting for the host to start the match'} · ${n} player${n === 1 ? '' : 's'}${sz ? ' · ' + esc(sz) : ''}<i class="lbw"></i></div><div class="lbb" data-h="1"><button class="rb${coarse ? '' : ' on'}" data-la="leave">Leave</button></div></div>`;
          uiLbEl.hidden = false;
        };
        let uiLbT = 0;
        const uiLbTry = force => {
          const o = online;
          if (!o || o.role !== 'host' || ui !== 'lobby' || !o.L) return;
          if (force || o.pl.every(p => o.info[p.id])) hostStart();
        };
        const uiLbEnter = () => {
          const o = online;
          if (!o) return;
          ui = 'lobby'; mode = 'online'; paused = false; uiHideAll(); hideViews(); setLayout(false); uiShowWorld();
          Object.assign(o, { G: null, H: null, votes: new Set(), left: false, evq: [] });
          if (o.role === 'host') {
            for (const k in o.info) delete o.info[k];
            o.info[o.id] = { car: saved.car, name: saved.name, ld: uiLO(saved.car) };
            o.L = { size: 1, diff: saved.diff, len: saved.len, auto: true, bots: !!o.rb, tm: {} };
            uiLbFix();
          } else api.net.send({ t: 'hi', car: saved.car, name: saved.name, ld: uiLO(saved.car) });
          uiLbRender();
          if (o.role === 'host') { const k = ++uiLbT, w0 = o; uiLbTry(); api.timeout(() => { if (!dead && k === uiLbT && online === w0) uiLbTry(true); }, 2500); }
        };
        const uiRoomAgain = async () => {
          const o = online;
          if (!o || !uiNetRoom()) return;
          const gen = netGen;
          ui = 'lobby'; mode = 'online'; paused = false; uiHideAll(); hideViews(); setLayout(false); uiShowWorld(); uiLbEl.hidden = true;
          Object.assign(o, { G: null, H: null });
          let r = null;
          try { r = await api.net.room(uiRoomOpts()); } catch (e) { r = null; }
          if (dead || gen !== netGen || online !== o) return;
          if (!r) { online = null; showMenu(); return; }
          o.pl = uiPlClean(r.players); o.psz = clamp(r.size | 0 || o.pl.length, 2, 6); o.rb = !!r.bots;
          if (ui === 'lobby') uiLbEnter();
        };
        const uiStartMsg = () => { const o = online; return { t: 'start', mid: o.mid, size: o.L.size, diff: o.L.diff, len: o.L.len, seed: o.seed, roster: o.roster, ids: o.ids }; };
        const hostStart = () => {
          const o = online;
          if (!o || o.role !== 'host' || !o.L) return;
          uiLbFix();
          const L = o.L, roster = [], ids = [], pool = BOTNAMES.filter(n => !o.pl.some(p => p.name === n));
          for (let t = 0; t < 2; t++) {
            const hs = o.pl.filter(p => L.tm[p.id] === t);
            for (let i = 0; i < (L.bots ? L.size : Math.min(3, hs.length)); i++) {
              const p = hs[i];
              if (p) { const inf = o.info[p.id] || {}, body = BODIES[inf.car] ? inf.car : 'octane'; roster.push({ team: t, slot: i, name: uiNetName(p.name) || uiNetName(inf.name) || 'Player', body, bot: false, cos: crCosOf(crLdClean(inf.ld, body), t) }); ids.push(p.id); }
              else { const body = BODY_IDS[Math.floor(Math.random() * BODY_IDS.length)]; roster.push({ team: t, slot: i, name: pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || 'Bot', body, bot: true, cos: crBotCos(t, body) }); ids.push(null); }
            }
          }
          o.mid++; o.roster = roster; o.ids = ids; o.seed = Math.floor(Math.random() * 2147483647);
          W = makeWorld({ size: Math.max(1, ...[0, 1].map(t => roster.filter(r => r.team === t).length)), diff: L.diff, len: L.len, roster, seed: o.seed });
          W.cars.forEach((c, i) => { c.cos = roster[i] && roster[i].cos || crCosOf(null, c.team); });
          const H = netHost(W);
          ids.forEach((id, i) => { if (id && id !== o.id) H.seat(id, W.cars[i]); });
          H.every = ids.filter(x => x).length > 3 ? 3 : 2;
          Object.assign(o, { H, G: null, out: [], lastK: -9, sk: 0, votes: new Set(), left: false });
          mode = 'online'; setLayout(false); uiLbEl.hidden = true;
          views[0].car = W.cars[ids.indexOf(o.id)] || null; views[1].car = null;
          startMatch(W); uiJoinLog(); beginPlay();
          api.net.send(uiStartMsg());
        };
        const guestStart = m => {
          const o = online;
          if (!o || !Array.isArray(m.roster) || !Array.isArray(m.ids) || m.roster.length !== m.ids.length || m.roster.length < 2 || m.roster.length > 6) return;
          const roster = m.roster.map(r => { const team = r && r.team ? 1 : 0, body = r && BODIES[r.body] ? r.body : 'octane'; return { team, slot: clamp((r && r.slot) | 0, 0, 2), name: uiNetName(r && r.name) || 'Player', body, bot: !!(r && r.bot), cos: crCosClean(r && r.cos, team, body) }; });
          const mi = m.ids.indexOf(o.id);
          if (mi < 0) return;
          W = makeWorld({ size: clamp(m.size | 0, 1, 3), diff: DIFF[m.diff] ? m.diff : 'pro', len: [180, 300, 600].includes(m.len) ? m.len : 300, roster, seed: Number.isFinite(m.seed) ? m.seed : undefined });
          W.cars.forEach((c, i) => { c.cos = roster[i].cos; });
          startMatch(W); W.events.length = 0;
          const me = W.cars[mi];
          Object.assign(o, { mid: m.mid, ids: m.ids.map(x => typeof x === 'string' ? x : null), roster, G: netGuest(W, me), H: null, evq: [], votes: new Set(), sent: -1, lt: -1e9, left: false });
          mode = 'online'; setLayout(false); uiLbEl.hidden = true;
          views[0].car = me; views[1].car = null;
          uiJoinLog(); beginPlay();
        };
        const uiHumans = () => online && online.ids ? online.ids.filter(x => x) : [];
        const uiVoteSync = () => {
          const o = online;
          if (!o || o.role !== 'host') return;
          const hum = uiHumans();
          for (const v of [...o.votes]) if (!hum.includes(v)) o.votes.delete(v);
          api.net.send({ t: 'vt', ids: [...o.votes] });
          if (ui === 'end') uiEndRefresh();
          if (ui === 'end' && hum.length && hum.every(id => o.votes.has(id))) hostStart();
        };
        const rematch = () => {
          const o = online;
          if (!o || o.votes.has(o.id)) return;
          o.votes.add(o.id);
          if (o.role === 'host') uiVoteSync(); else { api.net.send({ t: 'rm' }); uiEndRefresh(); }
        };
        const uiLbBack = () => { if (online && online.role === 'host') uiRoomAgain(); };
        const uiNetLeave = p => {
          const o = online;
          if (!o || o.role !== 'host' || !p || typeof p.id !== 'string') return;
          o.pl = o.pl.filter(x => x.id !== p.id); delete o.info[p.id];
          if (o.L) delete o.L.tm[p.id];
          o.votes.delete(p.id);
          const i = o.ids ? o.ids.indexOf(p.id) : -1;
          if (i >= 0 && (ui === 'play' || ui === 'end' || ui === 'left') && W.cars[i]) {
            const c = W.cars[i];
            netBot(c, true); if (o.H) o.H.unseat(p.id); o.ids[i] = null;
            const msg = `<i class="p${c.team}">${esc(c.name)}</i> left the match · a bot takes the seat`;
            if (ui === 'play') feedMsg(msg); uiLog.push(msg); if (ui === 'end') uiEndChat();
          }
          if (ui === 'lobby') { uiLbFix(); uiLbRender(); uiLbTry(); }
          if (ui === 'end') uiVoteSync();
        };
        const uiNetRejoin = p => {
          const o = online;
          if (!o || o.role !== 'host' || !p) return;
          const i = o.ids ? o.ids.indexOf(p.id) : -1;
          if (i >= 0 && o.H && (ui === 'play' || ui === 'end')) { o.H.seat(p.id, W.cars[i]); api.net.sendTo(p.id, uiStartMsg()); }
        };
        const onNet = (m, from) => {
          if (!online || !m || typeof m !== 'object' || online.left) return;
          const o = online, fid = typeof from === 'string' ? from : o.role === 'host' ? 'g' : 'h';
          if (m.t === 'qc') {
            const c = W.cars[m.c | 0];
            if (!c || isLocal(c) || !(ui === 'play' || ui === 'end') || !(m.m >= 0 && m.m < 20)) return;
            if (o.role === 'host') { if (o.ids[m.c | 0] !== fid) return; if (api.net.sendTo) for (const p of o.pl) if (p.id !== fid && p.id !== o.id) api.net.sendTo(p.id, m); }
            const cat = m.m >> 2, x = typeof m.x === 'string' && uiQCP[cat].includes(m.x) ? m.x : uiQCP[cat][m.m & 3];
            uiSay(c, m.m | 0, false, x);
            return;
          }
          if (o.role === 'host') {
            if (m.t === 'i') { if (m.m === o.mid && o.H) o.H.input(fid, m); return; }
            if (m.t === 'hi') {
              o.info[fid] = { car: BODIES[m.car] ? m.car : 'octane', name: uiNetName(m.name) || 'Player', ld: crLdClean(m.ld, BODIES[m.car] ? m.car : 'octane') };
              if (!o.room) { const p = o.pl.find(x => x.id === fid); if (p) p.name = o.info[fid].name; }
              if (ui === 'lobby') uiLbTry();
              if (o.ids && o.ids.includes(fid) && o.H && (ui === 'play' || ui === 'end')) api.net.sendTo(fid, uiStartMsg());
              return;
            }
            if (m.t === 'rm') { if (ui === 'end' && uiHumans().includes(fid)) { o.votes.add(fid); uiVoteSync(); } return; }
            return;
          }
          if (m.t === 's') { if (m.m === o.mid && o.G) { o.G.snap(m); if (Array.isArray(m.e)) for (const x of m.e) o.evq.push(x); if (m.ss) applyStats(m.ss); } return; }
          if (m.t === 'start') { guestStart(m); return; }
          if (m.t === 'vt') { o.votes = new Set(Array.isArray(m.ids) ? m.ids.filter(x => typeof x === 'string') : []); if (ui === 'end') uiEndRefresh(); }
        };
        const bindNet = () => {
          if (netBound) return;
          netBound = true;
          api.net.on('data', onNet);
          api.net.on('close', r => {
            if (!online) return;
            if (online.role === 'host') { if (!online.room) uiNetLeave({ id: 'g' }); return; }
            friendLeft(r === 'kicked' ? 'The host removed you from the lobby.' : r === 'host-left' ? 'The host left the match.' : 'The connection to the host was lost.', r === 'host-left' ? 'Host Left' : 'Disconnected');
          });
          if (uiNetRoom()) {
            api.net.on('leave', uiNetLeave);
            api.net.on('rejoin', uiNetRejoin);
            api.net.on('lobby', () => { if (online && online.role === 'guest') uiRoomAgain(); });
          }
        };
        const startOnline = async () => {
          leaveOnline(); saved.name = uiProfName() || saved.name;
          const n = api.net, gen = ++netGen;
          if (!n) { showMenu(); return; }
          bindNet();
          ui = 'lobby'; mode = 'online'; uiHideAll();
          online = { role: null, gen, room: uiNetRoom(), id: null, mid: 0, pl: [], info: {}, L: null, H: null, G: null, ids: [], roster: [], evq: [], out: [], votes: new Set(), lastK: -9, sk: 0, left: false, sent: -1, lt: -1e9, ctl: uiNeutral({}) };
          let r = null;
          try {
            if (online.room) r = await n.room(uiRoomOpts());
            else {
              const role = await n.lobby({ title: 'Rocket League · Private Match', text: 'Create a room and send the code or invite link to a friend on another device, or type their code to join.' });
              r = role === 'host' || role === 'guest' ? { role, id: role === 'host' ? 'h' : 'g', players: [{ id: 'h', name: role === 'host' ? saved.name : 'Host', host: true }, { id: 'g', name: role === 'guest' ? saved.name : 'Guest', host: false }] } : null;
            }
          } catch (e) { r = null; }
          if (dead || gen !== netGen || !online) return;
          if (!r || (r.role !== 'host' && r.role !== 'guest')) { online = null; showMenu(); return; }
          online.role = r.role; online.id = r.id; online.pl = uiPlClean(r.players); online.psz = clamp(r.size | 0 || online.pl.length, 2, 6); online.rb = !!r.bots;
          if (ui === 'lobby') uiLbEnter();
        };
        const hostSend = () => {
          const o = online;
          for (const e of W.events) o.out.push(ser(e));
          if (W.tick - o.lastK < o.H.every && W.tick >= o.lastK) return;
          o.lastK = W.tick;
          const s = o.H.snap();
          s.m = o.mid;
          if (o.out.length) s.e = o.out.splice(0);
          if (++o.sk % 30 === 0) s.ss = W.cars.map(c => c.st);
          api.net.send(s);
        };
        const guestFrame = dt => {
          const o = online, G = o.G, me = G.me, k = o.ctl, now = performance.now();
          G.rtt = clamp((api.net.rtt || 80) / 1000, 0.01, 0.6);
          G.frame(dt, () => { if (ui === 'play' && pz.hidden && uiOptEl.hidden) readInput(views[0], k); else uiNeutral(k); return netInEnc(k); }, e => {
            if (e.type === 'bounce') return true;
            if (e.car !== me || !uiLT.has(e.type)) return false;
            if (e.type === 'touch') o.lt = now;
            return true;
          });
          for (const x of o.evq) {
            const e = deser(x);
            if (!e || e.type === 'bounce') continue;
            if (e.car === me && uiLT.has(e.type) && !(e.type === 'touch' && now - o.lt > 600)) continue;
            W.events.push(e);
          }
          o.evq.length = 0;
          if (G.seq !== o.sent) { const im = G.inputs(o.mid); if (im) api.net.send(im); o.sent = G.seq; }
        };
        api.on(uiLbEl, 'click', e => {
          if (ui !== 'lobby' || !online) return;
          const b = e.target.closest('[data-la]');
          if (!b) return;
          audio(); api.sfx('tap');
          const d = b.dataset;
          if (d.la === 'leave') showMenu();
        });
