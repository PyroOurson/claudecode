const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const [src, out] = process.argv.slice(2);
const pass = (process.env.GATE_PASS || '').trim(), gkey = (process.env.GATE_KEY || '').trim();
const plan = JSON.parse(fs.readFileSync(path.join(src, 'plan.json'), 'utf8'));
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const dirOut = path.join(out, plan.dir);
fs.mkdirSync(out, { recursive: true });
fs.rmSync(dirOut, { recursive: true, force: true });
fs.mkdirSync(dirOut, { recursive: true });
const manifest = [];
const put = (rel, buf) => {
  fs.writeFileSync(path.join(out, rel), buf);
  manifest.push(rel + ' ' + buf.length + ' ' + crypto.createHash('sha256').update(buf).digest('hex'));
};
const fonts = (/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/.exec(html) || [])[1] || '';
const consts = fs.readFileSync(path.join(__dirname, '..', 'website', 'consts.js'), 'utf8');
const sbUrl = (process.env.GP_SB_URL || '').trim() || (/const SUPABASE_DIRECT = '([^']+)'/.exec(consts) || [])[1], sbRelays = process.env.GP_SB_RELAYS != null ? JSON.parse(process.env.GP_SB_RELAYS || '[]') : JSON.parse(((/const SUPABASE_RELAYS = (\[[^\]]*\])/.exec(consts) || [])[1] || '[]').replace(/'/g, '"')), sbKey = (process.env.GP_SB_KEY || '').trim() || (/const SUPABASE_ANON_KEY = '([^']+)'/.exec(consts) || [])[1], gId = (/const GOOGLE_CLIENT_ID = '([^']*)'/.exec(consts) || [])[1] || '';
const vendor = path.join(__dirname, 'vendor');
if (fs.existsSync(vendor)) fs.readdirSync(vendor).sort().forEach(f => put(plan.dir + f, fs.readFileSync(path.join(vendor, f))));
const check = fs.readFileSync(path.join(__dirname, 'check.html'), 'utf8').split('%%SB_DIRECT%%').join(sbUrl || '').split('"%%SB_RELAYS%%"').join(JSON.stringify(sbRelays)).split('%%SB_KEY%%').join(sbKey || '').split('%%GOOGLE_ID%%').join(gId);
put(plan.dir + 'check.html', Buffer.from(check, 'utf8'));
if (!pass && !gkey) {
  plan.files.forEach(f => put(plan.dir + f, fs.readFileSync(path.join(src, 'files', f))));
  const page = html.replace('"%%GPKEY%%"', 'null');
  fs.writeFileSync(path.join(out, 'index.html'), page);
  fs.writeFileSync(path.join(dirOut, 'manifest.txt'), manifest.join('\n') + '\n');
  console.log('gate2: public build', out, 'index', page.length, 'files', plan.files.length);
  process.exit(0);
}
(async () => {
if (!sbUrl || !sbKey) { console.error('gate2: SUPABASE_DIRECT or SUPABASE_ANON_KEY missing in website/consts.js'); process.exit(1); }
const salt = Buffer.from('gameplay-gate-v1');
const iter = 310000;
const key = gkey ? Buffer.from(gkey, 'base64') : crypto.pbkdf2Sync(Buffer.from(pass, 'utf8'), salt, iter, 32, 'sha256');
if (key.length !== 32) { console.error('gate2: GATE_KEY must be 32 bytes in base64'); process.exit(1); }
const okSlot = o => !!(o && typeof o === 'object' && typeof o.s === 'string' && typeof o.i === 'string' && typeof o.c === 'string' && o.n > 0);
let slot = null;
if (process.env.GATE_SLOT) { try { slot = JSON.parse(process.env.GATE_SLOT); } catch (e) {} }
else if (typeof fetch === 'function') {
  try {
    const h = { apikey: sbKey, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(sbKey)) h.Authorization = 'Bearer ' + sbKey;
    const r = await fetch(sbUrl.replace(/\/+$/, '') + '/rest/v1/rpc/get_gate_slot', { method: 'POST', headers: h, body: '{}' });
    if (r.ok) slot = await r.json();
  } catch (e) {}
}
if (!okSlot(slot)) { console.error('gate2: could not read the site password slot from Supabase (get_gate_slot). Check the internet connection, or set GATE_SLOT to the JSON it returns.'); process.exit(1); }
if (typeof slot.o === 'string') console.log('gate2: the site password is switched off in Supabase right now; the copy in the page keeps only the password slot, never the key');
slot = { v: 1, s: slot.s, n: slot.n, i: slot.i, c: slot.c };
const seal = buf => {
  const gz = zlib.gzipSync(buf, { level: 9 });
  const iv = crypto.createHmac('sha256', key).update(gz).digest().subarray(0, 12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  return { gz, iv, ct: Buffer.concat([c.update(gz), c.final(), c.getAuthTag()]) };
};
let total = 0;
plan.files.forEach(f => {
  const { iv, ct } = seal(fs.readFileSync(path.join(src, 'files', f)));
  const base = f.replace(/\.[a-z0-9]+$/i, '');
  const buf = Buffer.concat([iv, ct]);
  total += buf.length;
  put(plan.dir + base + '.bin', buf);
  put(plan.dir + base + '.json', Buffer.from(JSON.stringify(buf.toString('base64')), 'ascii'));
});
const pre = plan.pre || (plan.packs || []).slice(0, 6), pres = plan.pres || pre;
const langs = plan.lang && typeof plan.lang === 'object' ? plan.lang : {};
const GATE_T = {"fr": ["Saisis le mot de passe", "Ce site est privé.", "Mot de passe", "Déverrouiller", "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.", "Impossible d’ouvrir le site. Réessaie plus tard.", "Lancer un test de connexion", "Chargement", "Créé par Gabriel Courtin", "Tu peux réessayer maintenant.", "Trop de tentatives", "Trop de mauvais mots de passe sur cet ordinateur. Réessaie dans {t}.", "Il te reste {n} tentative", "Il te reste {n} tentatives", "Prochain mauvais mot de passe\u202f: {n} min d’attente", "Mot de passe incorrect", "Mets ton navigateur à jour pour ouvrir ce site."], "es": ["Escribe la contraseña", "Este sitio es privado.", "Contraseña", "Desbloquear", "No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.", "No se pudo abrir el sitio. Inténtalo más tarde.", "Hacer una prueba de conexión", "Cargando", "Creado por Gabriel Courtin", "Ya puedes volver a intentarlo.", "Demasiados intentos", "Demasiadas contraseñas incorrectas en este ordenador. Vuelve a intentarlo en {t}.", "Te queda {n} intento", "Te quedan {n} intentos", "Próxima contraseña incorrecta: espera de {n} min", "Contraseña incorrecta", "Actualiza tu navegador para abrir este sitio."], "de": ["Gib das Passwort ein", "Diese Seite ist privat.", "Passwort", "Entsperren", "Der Server ist nicht erreichbar. Prüf deine Verbindung und versuch es noch einmal.", "Die Seite konnte nicht geöffnet werden. Versuch es später noch einmal.", "Verbindungstest starten", "Wird geladen", "Erstellt von Gabriel Courtin", "Du kannst es jetzt noch einmal versuchen.", "Zu viele Versuche", "Zu viele falsche Passwörter auf diesem Computer. Versuch es in {t} noch einmal.", "Noch {n} Versuch", "Noch {n} Versuche", "Nächstes falsches Passwort: {n} Min. warten", "Falsches Passwort", "Aktualisiere deinen Browser, um diese Seite zu öffnen."], "it": ["Inserisci la password", "Questo sito è privato.", "Password", "Sblocca", "Impossibile raggiungere il server. Controlla la connessione e riprova.", "Impossibile aprire il sito. Riprova più tardi.", "Esegui un test di connessione", "Caricamento", "Creato da Gabriel Courtin", "Ora puoi riprovare.", "Troppi tentativi", "Troppe password sbagliate su questo computer. Riprova tra {t}.", "Ti resta {n} tentativo", "Ti restano {n} tentativi", "Prossima password sbagliata: attesa di {n} min", "Password sbagliata", "Aggiorna il browser per aprire questo sito."], "pt": ["Escreve a palavra-passe", "Este site é privado.", "Palavra-passe", "Desbloquear", "Não foi possível contactar o servidor. Verifica a tua ligação e tenta de novo.", "Não foi possível abrir o site. Tenta mais tarde.", "Fazer um teste de ligação", "A carregar", "Criado por Gabriel Courtin", "Já podes tentar de novo.", "Demasiadas tentativas", "Demasiadas palavras-passe erradas neste computador. Tenta de novo daqui a {t}.", "Resta {n} tentativa", "Restam {n} tentativas", "Próxima palavra-passe errada: espera de {n} min", "Palavra-passe errada", "Atualiza o teu navegador para abrir este site."]};
const early = Object.keys(langs).length ? `<script>try{(()=>{const l=localStorage.getItem('gameplay:lang'),g=${JSON.stringify(langs)};if(!g.hasOwnProperty(l))return;let p=false;try{p=sessionStorage.getItem('gameplay:paths')==='1'}catch(e){}p=p||/(^|\\.)(web\\.app|firebaseapp\\.com)$/i.test(location.hostname);const f=fetch((p?location.origin+'/':new URL('.',location.href).href)+${JSON.stringify(plan.dir)}+g[l]+'.bin').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()});f.catch(()=>{});window.__gpLP={l,f}})()}catch(e){}</script>` : '';
const { gz, iv, ct } = seal(Buffer.from(html, 'utf8'));
const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>gameplay</title><link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='%236d4cf5'/%3E%3Cpath d='M12.5 10v12l10-6z' fill='%23fff' stroke='%23fff' stroke-width='1.6' stroke-linejoin='round'/%3E%3C/svg%3E">
${fonts ? '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preload" as="style" href="' + fonts + '">\n' : ''}<style>
:root{color-scheme:light;--bg:#f6f4ff;--card:#fff;--ink:#17142b;--muted:#6b6785;--accent:#6d4cf5;--ink-a:#fff;--line:#e6e2f6;--bad:#d93a4a;--soft:#ece8ff}
:root.dk{color-scheme:dark;--bg:#12101f;--card:#1b182d;--ink:#f0eeff;--muted:#a29fc0;--accent:#8e74ff;--ink-a:#12101f;--line:#2f2a50;--bad:#ff6b7a;--soft:#2b2552}
*{box-sizing:border-box}html,body{height:100%;margin:0}
body{display:grid;place-items:center;padding:16px;background:var(--bg);color:var(--ink);font:16px/1.4 "Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.c{width:100%;max-width:360px;padding:32px 24px;border-radius:22px;background:var(--card);border:1px solid var(--line);box-shadow:0 24px 60px -30px rgba(31,29,43,.45);text-align:center}
.lg{display:inline-flex;align-items:center;gap:10px;margin-bottom:18px;font-weight:800;font-size:22px;letter-spacing:-.03em}
.lg i{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--accent);color:var(--ink-a);font-style:normal;font-size:14px}
h1{margin:0 0 6px;font-size:20px}p{margin:0 0 18px;color:var(--muted);font-size:14px}
input{width:100%;padding:13px 14px;border-radius:12px;border:1.5px solid var(--line);background:transparent;color:inherit;font-size:16px;outline:none}
input{font-family:inherit}input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(109,76,245,.2)}
button{width:100%;margin-top:12px;padding:13px;border:0;border-radius:12px;background:var(--accent);color:var(--ink-a);font-weight:800;font-size:16px;font-family:inherit;cursor:pointer}
button:disabled{opacity:.6;cursor:default}
.m{min-height:20px;margin:12px 0 0;font-size:14px;color:var(--muted)}.m.b{color:var(--bad)}
.c{animation:in .45s cubic-bezier(.22,.8,.2,1)}@keyframes in{from{opacity:0;transform:translateY(12px) scale(.97)}}
button{transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .2s}button:active{transform:scale(.97)}
.sp{position:fixed;inset:0;display:grid;place-items:center;padding:16px;animation:fade .3s .2s backwards}
.sp[hidden]{display:none}.sp{grid-template-rows:auto auto;align-content:center}.by{margin:18px 0 0;font-size:12.5px;font-weight:600;color:var(--muted);text-align:center}.sp .by{margin-top:16px}@keyframes spin{to{transform:rotate(360deg)}}@keyframes fade{from{opacity:0}}
.sp>div{width:min(481px,100%);padding:40px;border-radius:26px;background:var(--card);border:1px solid var(--line);box-shadow:0 14px 36px -10px rgba(60,40,150,.12)}
.sp i{display:block;height:52px;margin-top:16px;border-radius:11px;background:var(--soft) linear-gradient(100deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%) 0 0/300% 100% no-repeat;animation:sh 1.5s linear infinite}
.sp i:first-child{width:62%;height:34px;margin:0}.sp i:nth-child(2){width:88%;height:15px;margin:14px 0 28px}
@keyframes sh{from{background-position:100% 0}to{background-position:0 0}}
button.bz{position:relative;color:transparent}button.bz::after{content:"";position:absolute;inset:0;margin:auto;width:18px;height:18px;border-radius:50%;border:2.5px solid var(--ink-a);border-right-color:transparent;animation:spin .7s linear infinite}
@media (prefers-reduced-motion:reduce){.sp i,button.bz::after{animation:none}}
.pw{-webkit-text-security:disc;text-security:disc;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.shake{animation:shk .35s}@keyframes shk{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
.sk2{position:fixed;inset:0;padding:0 16px;display:flex;flex-direction:column;animation:fade .3s .15s backwards}.sk2[hidden]{display:none}
.sk2-top{height:64px;flex:none;display:flex;align-items:center;gap:10px}.sk2-top i{width:34px;height:34px;border-radius:10px;background:var(--accent)}.sk2-top b{width:104px;height:18px;border-radius:8px}
.sk2-body{flex:1;min-height:0;display:grid;grid-template-columns:184px minmax(0,1fr);gap:24px}.sk2-side{margin-bottom:16px;border-radius:18px;background:var(--card);border:1px solid var(--line)}
.sk2-main{min-width:0;overflow:hidden}.sk2-bar{height:46px;margin:8px 0 14px;border-radius:14px;max-width:640px}
.sk2-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:22px 18px;align-content:start}.sk2-grid i{aspect-ratio:16/10;border-radius:16px}
.sk2 b,.sk2-bar,.sk2-grid i{display:block;background:var(--soft) linear-gradient(100deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%) 0 0/300% 100% no-repeat;animation:sh 1.5s linear infinite}
@media (max-width:820px){.sk2-body{grid-template-columns:1fr}.sk2-side{display:none}.sk2-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px}}
@media (prefers-reduced-motion:reduce){.sk2 b,.sk2-bar,.sk2-grid i{animation:none}}
</style><script>try{var t=(JSON.parse(localStorage.getItem('gameplay:v1')||'{}')||{}).prefs||{};if(t.theme==='dark'||(t.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.className='dk'}catch(e){}</script></head><body>
<div class="sp" id="sp" hidden aria-label="Loading"><div><i></i><i></i><i></i><i></i><i></i></div><p class="by">gameplay · Made by Gabriel Courtin</p></div><div class="sk2" id="sps" hidden aria-label="Loading"><div class="sk2-top"><i></i><b></b></div><div class="sk2-body"><div class="sk2-side"></div><div class="sk2-main"><div class="sk2-bar"></div><div class="sk2-grid">${'<i></i>'.repeat(15)}</div></div></div></div><form class="c" id="f" style="visibility:hidden" autocomplete="off" onsubmit="return false"><div class="lg"><i>&#9654;</i>gameplay</div><h1 id="h">Enter the password</h1><p id="t">This site is private.</p><input id="p" class="pw" type="text" placeholder="Password" autofocus aria-label="Password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-bwignore data-form-type="other"><button id="b">Unlock</button><div class="m" id="m" role="alert"></div><p class="by">Made by Gabriel Courtin</p></form><script>try{document.getElementById(localStorage.getItem('sb-gameplay-auth')&&!/[?&]gpauth=/.test(location.search)?'sps':'sp').hidden=false}catch(e){document.getElementById('sp').hidden=false}</script>${early}
<script>
(() => {
  const D = { u: ${JSON.stringify(sbUrl)}, r: ${JSON.stringify(sbRelays)}, a: ${JSON.stringify(sbKey)}, i: '${iv.toString('base64')}', c: '${ct.toString('base64')}', d: ${JSON.stringify(plan.dir)}, p: ${JSON.stringify(pre)}, q: ${JSON.stringify(pres)}, l: ${JSON.stringify(slot)} };
  const K = 'gameplay:gate', MAX = 5;
  const GT = window.__gpT = { t0: Math.round(performance.now()) };
  const mark = (k, v) => { GT[k] = v === undefined ? Math.round(performance.now()) : v; };
  const $ = id => document.getElementById(id);
  const GL = (() => { const W = ${JSON.stringify(GATE_T)}; let l = ''; try { l = localStorage.getItem('gameplay:lang') || ''; } catch (e) {} if (l !== 'en' && !W[l]) l = (navigator.languages || [navigator.language || '']).map(x => String(x).slice(0, 2).toLowerCase()).find(x => x === 'en' || W[x]) || ''; return W[l] ? { l, t: W[l] } : null; })();
  const gt = (i, s) => GL ? GL.t[i] : s;
  if (GL) { document.documentElement.lang = GL.l; $('h').textContent = gt(0); $('t').textContent = gt(1); $('p').placeholder = gt(2); $('p').setAttribute('aria-label', gt(2)); $('b').textContent = gt(3); ['sp', 'sps'].forEach(i => $(i).setAttribute('aria-label', gt(7))); document.querySelectorAll('.by').forEach(e => { e.textContent = e.textContent.replace('Made by Gabriel Courtin', gt(8)); }); }
  const b64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  const enc = u => btoa(String.fromCharCode.apply(null, u));
  const CK = ';max-age=34560000;path=/;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : '');
  const rd = () => { let o = {}; try { o = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) {} const ck = (document.cookie.match(/gpgate=(\\d+)/) || [])[1]; if (ck && +ck > (o.f || 0)) o.f = +ck; if (!o.k) { const kc = (document.cookie.match(/(?:^|; )gpk=([^;]+)/) || [])[1]; if (kc) { try { o.k = decodeURIComponent(kc); } catch (e) {} } } return o; };
  const wr = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} try { document.cookie = 'gpgate=' + (o.f || 0) + CK; document.cookie = o.k ? 'gpk=' + encodeURIComponent(o.k) + CK : 'gpk=;max-age=0;path=/'; } catch (e) {} };
  let st = rd();
  const WAITS = [30, 120, 600, 3600], H0 = $('h').textContent;
  const waitFor = f => f < MAX ? 0 : WAITS[Math.min(f - MAX, WAITS.length - 1)] * 1000;
  if ((st.f || 0) >= MAX && !(st.u > 0)) st.u = Date.now() + waitFor(st.f);
  let tick = 0;
  const lock = () => {
    const ms = (st.u || 0) - Date.now();
    if (ms <= 0) { clearInterval(tick); tick = 0; $('p').disabled = false; $('b').disabled = false; $('b').classList.remove('bz'); $('h').textContent = H0; $('m').className = 'm'; $('m').textContent = gt(9, 'You can try again now.'); $('p').focus(); return; }
    $('p').disabled = true; $('b').disabled = true; $('h').textContent = gt(10, 'Too many tries');
    const s = Math.ceil(ms / 1000), mm = Math.floor(s / 60), ss = s % 60;
    $('m').className = 'm b'; $('m').textContent = gt(11, 'Too many wrong passwords on this computer. Try again in {t}.').replace('{t}', mm + ':' + (ss < 10 ? '0' : '') + ss);
    if (!tick) tick = setInterval(lock, 1000);
  };
  const warm = () => {
    if (window.__gpPre || !signed) return;
    let paths = false;
    try { paths = sessionStorage.getItem('gameplay:paths') === '1'; } catch (e) {}
    paths = paths || /(^|\\.)(web\\.app|firebaseapp\\.com)$/i.test(location.hostname);
    if (/^#\\/[\\w-]/.test(location.hash) || (paths && location.pathname.replace(/\\//g, ''))) return;
    const root = paths ? location.origin + '/' : new URL('.', location.href).href;
    window.__gpPre = {};
    const w = innerWidth, c = w <= 640 ? (w - 44) / 2 : w <= 900 ? (w - 70) / 3 : w <= 1180 ? (w - 250) / 4 : (w - 250) / 5;
    (c * (devicePixelRatio || 1) > 680 ? D.p : D.q).forEach(f => { const p = fetch(root + D.d + f + '.bin').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); p.catch(() => {}); window.__gpPre[f] = p; });
  };
  const lp = raw => {
    const q = window.__gpLP;
    if (!q) return Promise.resolve();
    if (!q.d) q.d = (async () => {
      const b = new Uint8Array(await Promise.race([q.f, new Promise((_, j) => setTimeout(() => j(new Error('slow')), 8000))]));
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12));
      window.__gpL = { l: q.l, r: await new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).text() };
    })().catch(() => {});
    return q.d;
  };
  const write = (txt, raw) => { txt = txt.replace('"%%GPKEY%%"', JSON.stringify(enc(raw))); window.__gpVW = innerWidth; document.open(); document.write(txt); document.close(); };
  const put = (txt, raw) => { if (window.__gpLP && !window.__gpL) lp(raw).then(() => write(txt, raw)); else write(txt, raw); };
  const show = async raw => {
    const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(D.i) }, key, b64(D.c));
    return new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  };
  const SBK = 'gameplay:sb';
  const get = async u => {
    const h = { apikey: D.a, 'Content-Type': 'application/json' };
    if (/^eyJ/.test(D.a)) h.Authorization = 'Bearer ' + D.a;
    const r = await fetch(u + '/rest/v1/rpc/get_gate_slot', { method: 'POST', headers: h, body: '{}', cache: 'no-store', credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const o = await r.json();
    if (!o || typeof o.s !== 'string' || typeof o.i !== 'string' || typeof o.c !== 'string' || !(o.n > 0)) throw new Error('no slot');
    return o;
  };
  const ALL = [D.u].concat(D.r);
  const SBF = 'gameplay:sbforce';
  let only = null;
  try { const q = new URLSearchParams(location.search).get('sb'); if (q !== null) { if (q === '' || q === 'auto') sessionStorage.removeItem(SBF); else sessionStorage.setItem(SBF, q); } only = sessionStorage.getItem(SBF); } catch (e) {}
  const pool = only == null ? ALL : /^\\d+$/.test(only) && ALL[+only] ? [ALL[+only]] : ALL;
  if (only != null && pool.length === 1) window.__gpSbOnly = true;
  const slot = ms => new Promise((res, rej) => {
    let n = 0, over = false, grace = 0, first = null, dFail = false;
    const end = (u, o) => { if (over) return; over = true; clearTimeout(grace); clearTimeout(lim); window.__gpSbUrl = u; window.__gpSbDown = false; mark('slot'); mark('route', u === D.u ? 'direct' : 'relay'); try { sessionStorage.setItem(SBK, u); } catch (e) {} res(o); };
    const fail = () => { if (over) return; over = true; clearTimeout(grace); clearTimeout(lim); window.__gpSbDown = true; mark('slotFail'); rej(new Error('unreachable')); };
    const lim = setTimeout(() => { if (first) end(first[0], first[1]); else fail(); }, ms);
    if (!pool.length) { fail(); return; }
    const direct = pool[0] === D.u;
    pool.forEach(u => get(u).then(o => {
      if (u === D.u || !direct || dFail) { end(u, o); return; }
      if (!first) { first = [u, o]; grace = setTimeout(() => end(u, o), 1500); }
    }, () => { n++; if (u === D.u) dFail = true; if (n >= pool.length) fail(); else if (first && dFail) end(first[0], first[1]); }));
  });
  const reach = () => { let c = null; try { c = sessionStorage.getItem(SBK); } catch (e) {} if (c && pool.indexOf(c) >= 0) { window.__gpSbUrl = c; window.__gpSbDown = false; return Promise.resolve(); } return slot(6000).then(() => {}, () => {}); };
  const pk = pw => { const u = new TextEncoder().encode(pw), k = crypto.subtle.importKey('raw', u, 'PBKDF2', false, ['deriveBits']); u.fill(0); return k; };
  const unwrap = async (base, o) => {
    const kek = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: b64(o.s), iterations: o.n, hash: 'SHA-256' }, base, 256), 'AES-GCM', false, ['decrypt']);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(o.i) }, kek, b64(o.c)));
  };
  const soft = m => { $('b').classList.remove('bz'); $('b').disabled = false; $('m').className = 'm b'; $('m').textContent = m; };
  if (!(window.CSS && CSS.supports && CSS.supports('-webkit-text-security', 'disc'))) $('p').type = 'password';
  ['copy', 'cut', 'dragstart', 'selectstart', 'contextmenu'].forEach(t => $('p').addEventListener(t, e => e.preventDefault()));
  $('p').addEventListener('select', e => { const n = e.target.value.length; e.target.setSelectionRange(n, n); });
  const ok = !!(window.crypto && crypto.subtle && window.DecompressionStream);
  if (!ok) { $('t').textContent = gt(16, 'Please update your browser to open this site.'); $('p').remove(); $('b').remove(); return; }
  const left = () => { const n = MAX - (st.f || 0); return n > 0 ? (n === 1 ? gt(12, '{n} try left') : gt(13, '{n} tries left')).replace('{n}', n) : gt(14, 'Next wrong password: wait {n} min').replace('{n}', Math.round(waitFor((st.f || 0) + 1) / 60000 || 1)); };
  if (st.f && st.f < MAX) $('m').textContent = left();
  let signed = false;
  try { signed = !!localStorage.getItem('sb-gameplay-auth') && !/[?&]gpauth=/.test(location.search); } catch (e) {}
  const view = on => { const f = $('f'); f.style.visibility = on ? '' : 'hidden'; $('sp').hidden = on || signed; $('sps').hidden = on || !signed; if (on) { f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; } };
  let asked = false;
  const ask = () => { if (asked) return; asked = true; mark('form'); view(true); if ((st.f || 0) >= MAX && (st.u || 0) > Date.now()) lock(); else $('p').focus(); };
  const opened = async o => {
    if (!o || typeof o.o !== 'string' || o.o.length !== 44) return false;
    let raw, txt;
    try { raw = b64(o.o); if (raw.length !== 32) return false; txt = await show(raw); } catch (x) { return false; }
    st = rd(); st.f = 0; st.u = 0; st.k = o.o; wr(st); warm(); view(false); mark('path', 'open'); mark('show');
    requestAnimationFrame(() => put(txt, raw));
    return true;
  };
  const free = () => {
    view(false);
    slot(8000).then(opened, () => false).then(x => { if (!x) ask(); });
  };
  let raw0 = null;
  if (st.k) { try { raw0 = b64(st.k); } catch (e) { delete st.k; wr(st); } }
  if (raw0) { view(false); const raw = raw0; window.__gpReach = reach(); lp(raw); const sp = show(raw); warm(); sp.then(t => { wr(st); mark('path', 'key'); mark('show'); put(t, raw); }, () => { delete st.k; wr(st); window.__gpReach = null; free(); }); }
  else free();
  $('f').addEventListener('submit', async e => {
    e.preventDefault();
    let pw = $('p').value;
    if (!pw) return;
    $('p').value = '';
    const kp = pk(pw);
    pw = null;
    kp.catch(() => {});
    $('b').disabled = true; $('b').classList.add('bz'); $('m').className = 'm'; $('m').textContent = '';
    let o, raw = null, txt = null;
    try { o = await slot(8000); }
    catch (x) { o = D.l; }
    if (o && o.o && await opened(o)) return;
    if (!o) { soft(gt(4, 'Could not reach the server. Check your connection and try again.')); $('m').insertAdjacentHTML('beforeend', ' <a href="' + (/(^|\\.)(web\\.app|firebaseapp\\.com)$/i.test(location.hostname) ? '/check' : D.d + 'check.html') + '" style="color:inherit">' + gt(6, 'Run a connection check') + '</a>'); return; }
    try { raw = await unwrap(await kp, o); } catch (x) { raw = null; }
    if (raw) {
      try { txt = await show(raw); } catch (x) { txt = null; }
      if (txt == null) { soft(gt(5, 'Could not open the site. Try again later.')); return; }
    }
    if (txt != null) { st.f = 0; st.u = 0; st.k = enc(raw); wr(st); warm(); view(false); mark('path', 'password'); mark('show'); requestAnimationFrame(() => put(txt, raw)); return; }
    $('b').classList.remove('bz');
    {
      st = rd(); st.f = (st.f || 0) + 1; delete st.k; st.u = st.f >= MAX ? Date.now() + waitFor(st.f) : 0; wr(st);
      if (st.f >= MAX) { lock(); return; }
      $('b').disabled = false; $('p').focus();
      $('m').className = 'm b'; $('m').textContent = gt(15, 'Wrong password') + ' · ' + left();
      $('f').classList.remove('shake'); void $('f').offsetWidth; $('f').classList.add('shake');
    }
  });
})();
</script></body></html>
`;
fs.writeFileSync(path.join(out, 'index.html'), page);
fs.writeFileSync(path.join(dirOut, 'manifest.txt'), manifest.join('\n') + '\n');
console.log('gate2:', out, 'index', page.length, 'bytes (payload html', html.length, 'gz', gz.length + ')', 'files', plan.files.length, 'total', total);
})();
