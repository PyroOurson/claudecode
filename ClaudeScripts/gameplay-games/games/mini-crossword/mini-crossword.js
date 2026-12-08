(() => {
  'use strict';
  const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
  const EPOCH = 20454;
  const HUES = ['#f7da21', '#6aaa64', '#7aa7f0', '#ba81c5', '#ff8a3d', '#4cc9f0', '#ff5d73'];
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const stride = n => { let s = Math.max(1, Math.round(n * .382)); while (gcd(s, n) !== 1) s++; return s; };
  const dIdx = (day, n, salt = 0) => (day * stride(n) + salt) % n;
  const mmss = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const dateLbl = (day, y) => new Date(day * 864e5).toLocaleDateString(undefined, y ? { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const blocked = api => api.paused || !!document.querySelector('.g-overlay.show');

  const tap = (el, sel, fn) => {
    el.addEventListener('pointerdown', e => { if (e.button) return; const b = e.target.closest(sel); if (b && !b.disabled && el.contains(b)) { e.preventDefault(); fn(b, e); } });
    el.addEventListener('click', e => { if (e.detail) return; const b = e.target.closest(sel); if (b && !b.disabled && el.contains(b)) fn(b, e); });
  };
  function segBar(groups, sel, onPick) {
    const bar = document.createElement('div');
    bar.className = 'seg-bar';
    bar.innerHTML = groups.map(([k, items]) => `<div class="seg" role="group">${items.map(([v, t]) => `<button type="button" tabindex="-1" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`).join('');
    const sync = () => bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(sel[b.dataset.k] === b.dataset.v)));
    tap(bar, 'button', b => { if (sel[b.dataset.k] === b.dataset.v) return; sel[b.dataset.k] = b.dataset.v; sync(); onPick(b.dataset.k); });
    sync();
    bar.sync = sync;
    return bar;
  }

  const newSt = () => ({ p: 0, w: 0, cs: 0, ms: 0, ld: 0, d: {}, b: {} });
  const curStreak = (st, today) => st.ld >= today - 1 ? st.cs : 0;
  function addRes(st, win, day, today, skipP) {
    if (!skipP) st.p++;
    if (win) st.w++;
    if (day === today) {
      if (win) { st.cs = st.ld === today - 1 ? st.cs + 1 : 1; st.ld = today; st.ms = Math.max(st.ms, st.cs); }
      else { st.cs = 0; st.ld = today; }
    }
  }
  const pct = st => st.p ? Math.round(100 * st.w / st.p) : 0;

  function copy(api, text) {
    const ok = () => api.toast('Result copied to clipboard');
    const fb = () => {
      const t = document.createElement('textarea');
      t.value = text; t.style.cssText = 'position:fixed;left:-9999px;opacity:0';
      document.body.append(t); t.select();
      let good = false;
      try { good = document.execCommand('copy'); } catch (e) {}
      t.remove();
      if (good) ok(); else api.toast(text.split('\n')[0]);
    };
    if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ text }).catch(e => { if (!e || e.name !== 'AbortError') fb(); });
    else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb);
    else fb();
  }
  function flash(box, text, cls) {
    box.querySelectorAll('.msg').forEach(x => x.remove());
    const m = document.createElement('div');
    m.className = 'msg ' + (cls || '');
    m.textContent = text;
    m.addEventListener('animationend', () => m.remove());
    box.append(m);
  }

  function confetti(root, api, n = 140) {
    const w = root.clientWidth, h = Math.max(root.clientHeight, 320), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.className = 'gm-fx'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.width = w + 'px'; c.style.height = h + 'px';
    root.append(c);
    const g = c.getContext('2d'), P = [];
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      P.push({ x: w / 2 - s * w * .42, y: h * .62, vx: s * (160 + Math.random() * 560), vy: -(380 + Math.random() * 640), z: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * 14, f: Math.random() * 6, col: HUES[i % HUES.length] });
    }
    let life = 0;
    const stop = api.loop(dt => {
      life += dt;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.globalAlpha = life > 2.3 ? Math.max(0, (2.9 - life) / .6) : 1;
      for (const p of P) {
        p.vy += 900 * dt; p.vx *= 1 - 1.3 * dt; p.vy *= 1 - .5 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += dt * 9;
        const co = Math.cos(p.r) * dpr, si = Math.sin(p.r) * dpr, k = Math.cos(p.f);
        g.setTransform(co, si, -si * k, co * k, p.x * dpr, p.y * dpr);
        g.fillStyle = p.col; g.fillRect(-p.z / 2, -p.z * .3, p.z, p.z * .6);
      }
      if (life > 2.9) { stop(); c.remove(); }
    });
  }

  const baseCss = id => `
.gm-${id}{justify-content:flex-start;gap:clamp(8px,1.6vw,12px);padding:clamp(12px,2.4vw,20px);border-radius:20px;background:#fff;color:#121213;font-family:${FONT};-webkit-font-smoothing:antialiased}
.gm-${id} button{font-family:${FONT}}
.gm-${id} .seg-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gm-${id} .seg{display:inline-flex;flex-wrap:wrap;justify-content:center;gap:2px;padding:4px;border-radius:999px;background:#f0f1f2}
.gm-${id} .seg button{height:34px;padding:0 15px;border:0;border-radius:999px;background:none;font:700 13.5px/1 ${FONT};color:#5b5d60;cursor:pointer;white-space:nowrap;touch-action:manipulation}
.gm-${id} .seg button:hover{color:#121213}
.gm-${id} .seg button[aria-pressed="true"]{background:#fff;color:#121213;box-shadow:0 1px 3px rgba(0,0,0,.18)}
.gm-${id} .pill{height:36px;padding:0 16px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid #c9ccd0;border-radius:999px;background:#fff;color:#121213;font:600 14px/1 ${FONT};cursor:pointer;touch-action:manipulation;white-space:nowrap}
.gm-${id} .pill:hover:not(:disabled){background:#f4f5f6}
.gm-${id} .pill:active:not(:disabled){background:#e8e9eb}
.gm-${id} .pill:disabled{opacity:.4;cursor:default}
.gm-${id} .pill.dark{background:#121213;border-color:#121213;color:#fff}
.gm-${id} .pill.dark:hover:not(:disabled){background:#2c2d2f}
.gm-${id} .pill:focus-visible,.gm-${id} .seg button:focus-visible{outline:2px solid #3a86ff;outline-offset:2px}
.gm-${id} .nv{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}
.gm-${id} .nv-r{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.gm-${id} .nv-a{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap}
.gm-${id} .nv-a[hidden]{display:none}
.gm-${id} .nv-a .pill{height:32px;padding:0 12px}
.gm-${id} .nv-a .nv-p,.gm-${id} .nv-a .nv-n{width:32px;padding:0;font-size:20px;line-height:1}
.gm-${id} .nv-l{min-width:104px;text-align:center;font-size:13px;font-weight:700;color:#5b5d60}
.gm-${id} .nv-i{width:100%;margin:0;padding-bottom:8px;text-align:center;border-bottom:1px solid #d3d6da;font-size:13px;font-weight:700;color:#5b5d60;font-variant-numeric:tabular-nums}
.gm-${id} .msg{position:absolute;left:50%;top:0;z-index:9;transform:translateX(-50%);padding:10px 16px;border-radius:6px;background:#121213;color:#fff;font:700 14px/1.2 ${FONT};white-space:nowrap;pointer-events:none;animation:gmNgMsg 1.7s forwards}
.gm-${id} .msg.gold{background:#f7da21;color:#121213}
.gm-${id} .gm-fx{position:absolute;left:0;top:0;z-index:30;pointer-events:none}
.gm-${id} .gm-pop{position:absolute;z-index:6;pointer-events:none;font:900 22px/1 ${FONT};color:#121213;white-space:nowrap;animation:gmNgPop .9s ease-out forwards}
@keyframes gmNgMsg{0%{opacity:0;transform:translate(-50%,-6px)}8%{opacity:1;transform:translate(-50%,0)}78%{opacity:1}100%{opacity:0}}
@keyframes gmNgPop{0%{opacity:0;transform:translate(-50%,-20%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}60%{opacity:1}100%{opacity:0;transform:translate(-50%,-200%) scale(1)}}
@keyframes gmNgShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
@keyframes gmNgPopIn{50%{transform:scale(1.08)}}
@media (max-width:420px){.gm-${id} .seg button{padding:0 11px}}`;

  function nav(api, root, o) {
    const today = dayNo(), lo = Math.max(EPOCH, today - 365), saved = api.load() || {};
    const S = Object.assign({ mode: 'daily', st: newSt(), prog: {} }, saved);
    if (!S.st || typeof S.st !== 'object') S.st = newSt();
    if (!S.prog || typeof S.prog !== 'object') S.prog = {};
    S.st = Object.assign(newSt(), S.st);
    S.mode = S.mode === 'arch' ? 'arch' : 'daily';
    let arch = Math.min(today - 1, Math.max(lo, (S.arch | 0) || today - 1));
    const canArch = today - 1 >= lo;
    if (!canArch) S.mode = 'daily';
    const sel = { mode: S.mode };
    const el = document.createElement('div');
    el.className = 'nv';
    el.innerHTML = '<div class="nv-r"><span class="nv-m"></span><button type="button" class="pill nv-s">Stats</button></div><div class="nv-a" hidden><button type="button" class="pill nv-p" aria-label="Older puzzle">&#8249;</button><span class="nv-l"></span><button type="button" class="pill nv-n" aria-label="Newer puzzle">&#8250;</button><button type="button" class="pill nv-x">Random</button></div><p class="nv-i"></p>';
    const N = {
      S, el, today, extra: '',
      day: () => sel.mode === 'daily' ? today : arch,
      isToday: () => sel.mode === 'daily',
      persist() { S.mode = sel.mode; S.arch = arch; api.save(S); },
      prog(key) {
        if (!S.prog[key]) {
          S.prog[key] = {};
          const ks = Object.keys(S.prog);
          for (let i = 0; i < ks.length - 90; i++) delete S.prog[ks[i]];
        }
        return S.prog[key];
      },
      info(extra) {
        if (extra !== undefined) N.extra = extra;
        const d = N.day();
        el.querySelector('.nv-i').textContent = (sel.mode === 'daily' ? `Daily · ${dateLbl(d)} · streak ${curStreak(S.st, today)}` : `Archive · ${dateLbl(d, true)}`) + (N.extra ? ' · ' + N.extra : '');
        el.querySelector('.nv-l').textContent = dateLbl(d, true);
        el.querySelector('.nv-p').disabled = arch <= lo;
        el.querySelector('.nv-n').disabled = arch >= today - 1;
      }
    };
    const modeBar = segBar([['mode', [['daily', 'Daily'], ['arch', 'Archive']]]], sel, () => { if (sel.mode === 'arch' && !canArch) { sel.mode = 'daily'; modeBar.sync(); api.toast('The archive opens tomorrow'); return; } show(); o.open(); });
    el.querySelector('.nv-m').replaceWith(modeBar);
    const show = () => { el.querySelector('.nv-a').hidden = sel.mode !== 'arch'; };
    const go = d => { arch = Math.min(today - 1, Math.max(lo, d)); o.open(); };
    tap(el, '.nv-p', () => go(arch - 1));
    tap(el, '.nv-n', () => go(arch + 1));
    tap(el, '.nv-x', () => {
      const pool = [];
      for (let d = lo; d < today; d++) if (d !== arch && !(S.prog['d' + d] && S.prog['d' + d].done)) pool.push(d);
      const all = [];
      for (let d = lo; d < today; d++) if (d !== arch) all.push(d);
      const src = pool.length ? pool : all;
      if (src.length) go(src[Math.floor(Math.random() * src.length)]);
    });
    tap(el, '.nv-s', () => o.stats());
    show();
    return N;
  }
  function statsOv(api, N, extra, text) {
    const st = N.S.st;
    api.overlay({
      kicker: 'Statistics',
      title: 'Your stats',
      text: text || '',
      stats: [['Played', st.p], ['Win %', pct(st)], ['Streak', curStreak(st, N.today)], ['Max streak', st.ms]].concat(extra || []),
      button: 'Close'
    });
  }
  const CW_G = '##SHE,TOWEL,AMEND,PEACE,ENTER/#STAR,STAGE,TOKEN,EVENT,WENT#/#AWE#,TREAT,ERASE,NOVEL,DWELL/##MOM,WROTE,ROUTE,ASSET,PEER#/##EAT,#OATH,ANGLE,STEAM,HORSE/#CAB#,FAULT,UNDER,RAISE,#LOSE/#EYE#,CLOSE,ABUSE,TOTAL,#WHY#/##LET,#MOVE,BUYER,ALARM,RELY#/##PUB,STATE,TASTE,ALTER,YEAR#/##WAS,SCARE,EATEN,TREND,#ERA#/##RUG,STONE,HABIT,EXIT#,DINE#/##ALE,##SIX,PRINT,RIDER,OPERA/##BAT,MERGE,ACORN,SHOE#,SOME#/##SAT,#FIVE,WAGON,ADMIT,READ#/##RAP,##AGO,PEDAL,EMAIL,TURN#/##SAD,#HUGE,BEGIN,ORAL#,WORE#/##GUM,SPINE,PLAIN,AUNT#,#STY#/##RUN,PAUSE,ACRES,CHART,EEL##/##SAG,APPLE,REALM,MERE#,#KEY#/##PIN,#CITE,DUVET,ATOM#,YET##/##ADD,##LIE,JUICE,ASKED,WEED#/##CAR,GRAPE,ROMAN,ALERT,BELT#/##CUP,SHAPE,PURSE,ANGEL,#GOT#/#MET#,PEARL,ARGUE,YIELD,#TRY#/##LAB,#LOVE,MOVIE,AGED#,NOR##/##DIP,#HERE,LEMON,IRON#,PONY#/##BED,##OAR,GLORY,EAST#,MYTH#/##WHO,AHEAD,LEAVE,SAVE#,OPEN#/##HIS,#POSE,RINSE,ALOUD,MERE#/##AMP,HUMOR,OPERA,MONEY,END##/##BUD,##ONE,TRAIT,HASTE,ENTER/##PRO,#SOAR,SOUND,HINGE,ELDER/##OWN,##ARE,BASIS,EXIST,TEST#/##SEA,##PAW,STORE,LION#,YEN##/##NOW,##OWE,FAINT,ELSE#,DEER#/##HIT,SHADE,NOBLE,ALIEN,PET##/##VOW,##ACE,BAGEL,USUAL,THEN#/##SKI,#STIR,ALONE,GOOD#,OWL##/##PAN,ARISE,ROAST,CANE#,#DOT#/##SIR,#LANE,SOUND,ONCE#,BEER#/#ACT#,STRAW,ALIKE,GAMES,#SENT/##VAN,#AIDE,ARROW,REAR#,TALE#/##FED,##EVE,LEVEL,ARENA,PARTY/##FUR,#SAGE,WORLD,ARMY#,YES##/##FLY,##LIE,TWIST,HINT#,EGG##/##LIP,##ONE,AMONG,GAS##,EYE##/##HAY,##ORE,APRON,PASS#,TREE#/##TAG,#SAFE,PASTA,ALTER,DEER#/##POD,##AIR,DAILY,URN##,GET##/#RAM#,RISEN,AGILE,WIDOW,#DEN#/##CAP,STAGE,LINEN,IRON#,MEET#/##MOP,AROMA,LEVER,SAINT,ODE##/##SPY,##TEA,STEAM,LIAR#,YELL#/##FAT,#MALE,ROBIN,IDLE#,BEEN#/##HER,BRAVE,EASEL,ENTRY,#KEY#/##SON,WRITE,EIGHT,DOME#,#TAR#/##CAT,##AIR,STUDY,EASE#,APE##/##NAP,SLATE,PIVOT,OVAL#,TELL#/##GAS,#DUCK,WEARY,HERE#,ODDS#/##MAT,##ALE,AMPLE,SALON,KNEW#/##ARK,BASIN,OXIDE,WEDGE,##EEL/##STY,OPERA,RIVER,BLEND,#END#/##PAT,#RUSH,POLKA,ASSET,WEED#/##ANT,##TOO,PHONE,ROLE#,OWL##/##TAN,#LOGO,JOKER,EVENT,TENTH/##GUM,##ERA,PENNY,EAR##,ATE##/##JAW,#MUCH,FAIRY,ONCE#,EYE##/##TAR,#MILE,HUMAN,ALERT,TERM#/##BUS,#RANK,BUDDY,EDGE#,DEER#/##SKI,#SEEN,RAVEN,OVEN#,DEN##/##LID,##EVE,WAGON,APART,RELY#/##RAT,BLAME,EATEN,TWIN#,#NOD#/##IRE,##MIX,TOAST,EAGER,ARENA/##MET,##EMU,RADAR,AGAIN,TOLL#/##FEW,##AXE,SOLID,PAST#,ATE##/##PIG,STOVE,PILOT,YEAR#,#DRY#/##ARE,##LID,AMONG,SENSE,KNEE#/##YAK,##ODE,STUDY,ION##,PEG##/##ICE,##DAY,WHERE,HEAR#,ONLY#/##ALL,#TRIO,PRINT,RISE#,OPEN#/##FAN,#GLUE,COUNT,UNIT#,BED##/##RAW,##AGE,WEIRD,EASE#,TREE#/##SAT,BATCH,AWARE,RAGE#,#YES#/##TAB,#TALE,ORBIT,RULE#,BEEN#/##TOP,#SAFE,PASTE,ALTER,TEEN#/##RAY,##EVE,STAIN,HELD#,YAM##/##ILL,RADIO,OCEAN,SHARE,EEL##/##DAD,#MORE,RANGE,ALOUD,MERE#/#APT#,STRAW,ALIKE,GAMES,#SENT/##HIT,#WADE,GIVEN,AREA#,PEN##'.split('/').map(g => g.split(','));
  const CW_C = {"SHE":"Not he","TAPE":"Sticky strip","TOWEL":"Bath item","OMEN":"Sign of things to come","AMEND":"Revise, as a law","SWEAT":"Gym output","PEACE":"Absence of war","HENCE":"For that reason","ENTER":"Come in","ELDER":"Older sibling","STAR":"Sun, for one","STEW":"Slow-cooked meal","STAGE":"Theater platform","STOVE":"Kitchen heater","TOKEN":"Arcade coin","TAKEN":"Not available","EVENT":"Happening","AGENT":"Spy, perhaps","WENT":"Departed","RENT":"Landlord's due","AWE":"Wonder","TEND":"Care for","TREAT":"Halloween goodie","ARROW":"Archer's shot","ERASE":"Rub out","WEAVE":"Make cloth","NOVEL":"Book of fiction","EASEL":"Artist's stand","DWELL":"Live","TELL":"Inform","MOM":"Mother","WRAP":"Gift cover","WROTE":"Penned","ROSE":"Thorny flower","ROUTE":"Path","MOUSE":"Computer pointer","ASSET":"Valuable thing to have","OTTER":"Playful river swimmer","PEER":"Look closely","MEET":"Gather","EAT":"Have a meal","ASH":"Fireplace residue","OATH":"Solemn promise","ONTO":"Upon","ANGLE":"Corner between two lines","EAGER":"Raring to go","STEAM":"Kettle vapor","ATLAS":"Book of maps","HORSE":"Stable animal","THEME":"Central idea","CAB":"Taxi","FUR":"Mink coat material","FAULT":"Mistake, or a San Andreas feature","CANAL":"Panama feature","UNDER":"Beneath","AUDIO":"Sound, in tech","RAISE":"Lift","BLESS":"Say \"gesundheit\" to","LOSE":"Misplace","TREE":"Oak or maple","EYE":"Seeing organ","CAT":"Purring pet","CLOSE":"Near","ELBOW":"Joint in the arm","ABUSE":"Mistreat","YOUTH":"Early years","TOTAL":"Sum","ESSAY":"School paper","WHY":"Question of reason","EEL":"Slippery swimmer","LET":"Allow","BAR":"Tavern","MOVE":"Relocate","MULE":"Stubborn animal","BUYER":"Shopper","LOYAL":"Faithful","ALARM":"Wake-up device","EVERY":"Each and all","RELY":"Depend","TERM":"Semester","PUB":"British bar","STAY":"Remain","STATE":"Texas or Ohio","TALE":"Story","TASTE":"Flavor sense","PASTA":"Spaghetti, e.g.","ALTER":"Make different","UTTER":"Say","YEAR":"Twelve months","BEER":"Pub pour","WAS":"Existed","SET":"Tennis unit","SCARE":"Boo!","CARE":"Look after","EATEN":"Consumed","WATER":"H2O","TREND":"Fad","ARENA":"Stadium","ERA":"Period of time","SEND":"Dispatch","RUG":"Floor covering","SHED":"Garden storage","STONE":"Pebble","TAXI":"Cab","HABIT":"Nail-biting, e.g.","ROBIN":"Spring songbird","EXIT":"Way out","UNITE":"Join together","DINE":"Eat out","GET":"Obtain","ALE":"Pub pint","PRO":"Expert","SIX":"Half a dozen","RIP":"Tear","PRINT":"Newspaper type","ASIDE":"Whispered line on stage","RIDER":"Horse mounter","LINER":"Ocean cruise ship","OPERA":"Aida, for one","EXTRA":"Spare","BAT":"Flying mammal","MASS":"Church service","MERGE":"Combine","ECHO":"Canyon call back","ACORN":"Oak seed","BROOM":"Sweeper","SHOE":"Loafer, e.g.","AGREE":"See eye to eye","SOME":"A few","TEN":"Perfect score","SAT":"Took a seat","WAR":"Battle","FIVE":"High-___","FADE":"Lose color","WAGON":"Covered ___ (pioneer vehicle)","SIGMA":"Greek S","ADMIT":"Own up to","AVOID":"Steer clear of","READ":"Look at a book","TENT":"Camper's shelter","RAP":"Hip-hop genre","PET":"Dog or cat","AGO":"In the past","EMU":"Flightless bird","PEDAL":"Bike part","RADAR":"Aircraft detector","EMAIL":"Inbox filler","AGAIN":"Once more","TURN":"Rotate","POLL":"Survey","SAD":"Blue","BOW":"Violin accessory","HUGE":"Gigantic","HERO":"Brave figure","BEGIN":"Kick off","SUGAR":"Sweet stuff","ORAL":"Spoken","AGILE":"Nimble","WORE":"Had on","DEN":"Lion's lair","GUM":"Chewy candy","SPA":"Relaxing resort","SPINE":"Backbone","PLUS":"Addition sign","PLAIN":"Ordinary","GIANT":"Huge","AUNT":"Mom's sister","UNITY":"Oneness","STY":"Pig's home","MEN":"Gents","RUN":"Jog","PACE":"Walking speed","PAUSE":"Stop momentarily","ACHE":"Dull pain","ACRES":"Farm measures","RURAL":"Countryside","CHART":"Graph","USER":"Computer operator","NEST":"Robin's home","SAG":"Droop","ARM":"Elbow's place","APPLE":"Orchard fruit","PEEK":"Quick look","REALM":"Kingdom","SPARE":"Extra","MERE":"Nothing more than","ALLEY":"Narrow passage between buildings","KEY":"Lock opener","GEM":"Diamond, e.g.","PIN":"Bowling target","DAY":"Twenty-four hours","CITE":"Quote as evidence","CUTE":"Adorable","DUVET":"Quilted bedcover","PIVOT":"Turn on an axis","ATOM":"Tiny particle","ITEM":"Thing on a list","YET":"Still","NET":"Tennis court divider","ADD":"Sum up","JAW":"Chewing part","LIE":"Fib","USE":"Employ","JUICE":"OJ, for one","ALIKE":"Similar","ASKED":"Posed a question","DICED":"Chopped small","WEED":"Garden nuisance","DEED":"Property document","CAR":"Vehicle","GRAB":"Snatch","GRAPE":"Wine source","ROLE":"Actor's part","ROMAN":"Like Caesar","CAMEL":"Desert ride","ALERT":"Wide awake","APART":"Separated","BELT":"Waist wear","CUP":"Coffee holder","SHAPE":"Circle or square","HUNG":"Dangled","PURSE":"Handbag","CARGO":"Ship's load","ANGEL":"Halo wearer","UPSET":"Distressed","GOT":"Obtained","PEEL":"Banana skin","MET":"Got together","PAY":"Compensation","PEARL":"Oyster's gem","MERIT":"Worth","ARGUE":"Quarrel","YIELD":"Give way","TRULY":"Sincerely","TRY":"Attempt","LED":"Guided","LAB":"Scientist's workplace","MAN":"Gentleman","LOVE":"Tennis zero","LOGO":"Brand symbol","MOVIE":"Film","LOVER":"Romeo, for one","AGED":"Like fine wine","AVID":"Eager","NOR":"Neither's partner","BEE":"Honey maker","DIP":"Chip go-with","LIP":"Mouth part","HERE":"Not there","LEMON":"Sour citrus","DEMON":"Devil","IRON":"Wrinkle remover","IRONY":"Opposite of what's expected","PONY":"Small horse","PEN":"Writing tool","BED":"Place to sleep","OAR":"Rowboat paddle","LAY":"Place down","GLORY":"Fame","BOOST":"Give a lift to","EAST":"Where the sun rises","EARTH":"Our planet","MYTH":"Zeus story","DRY":"Not wet","WHO":"Question of identity","ALSO":"Too","AHEAD":"In front","HEAP":"Big pile","LEAVE":"Depart","SAVE":"Rescue","HAVEN":"Safe place","OPEN":"Not closed","ODE":"Poem of praise","HIS":"Belonging to him","RAM":"Male sheep","POSE":"Strike one for the camera","PILE":"Heap","RINSE":"Wash lightly","HONOR":"Esteem","ALOUD":"Not silently","ISSUE":"Magazine edition","SEED":"Planted thing","AMP":"Guitar booster","HOME":"Where the heart is","HUMOR":"Comedy","UPON":"On top of","MONEY":"Cash","MORE":"Additional","END":"Finish","PRAY":"Ask a higher power","BUD":"Flower in waiting","THE":"Definite article","ONE":"Single","RAN":"Sprinted","TRAIT":"Characteristic","BOAST":"Brag","HASTE":"Hurry","DETER":"Discourage","SOAR":"Fly high","SOIL":"Garden dirt","SOUND":"Noise","POUND":"Hammer away","HINGE":"Door joint","RANGE":"Stove","ORDER":"Command","OWN":"Possess","BET":"Wager","ARE":"Form of \"to be\"","AXE":"Lumberjack's tool","BASIS":"Foundation","OASIS":"Desert watering hole","EXIST":"Be","WRIST":"Watch location","TEST":"Exam","SEA":"Large body of water","SLY":"Cunning","PAW":"Dog's foot","TIE":"Dress shirt accessory","STORE":"Shop","SPOON":"Soup utensil","LION":"King of the jungle","EARN":"Make money","YEN":"Japanese currency","NOW":"At this moment","FED":"Gave food to","OWE":"Be in debt","FAINT":"Pass out","NOISE":"Racket","ELSE":"Otherwise","OWNER":"Proprietor","DEER":"Antlered animal","WET":"Soaked","HIT":"Smash","SNAP":"Break with a crack","SHADE":"Spot under a tree","HOLE":"Golf target","NOBLE":"Of high rank","ALIEN":"Extraterrestrial","IDLE":"Not working","TEEN":"Thirteen to nineteen","VOW":"Wedding promise","BUT":"However","ACE":"Top card","BAGEL":"Ring-shaped roll","VAGUE":"Not clear","USUAL":"Customary","OCEAN":"Atlantic, e.g.","THEN":"At that time","WELL":"Water source","SKI":"Slope glider","STIR":"Mix with a spoon","SLOW":"Not fast","ALONE":"By oneself","STOOL":"Bar seat","GOOD":"Not bad","KIND":"Nice","OWL":"Hooter","IRE":"Anger","PAN":"Skillet","ARC":"Curved path","ARISE":"Get up","ROAD":"Highway","ROAST":"Sunday dinner meat","PIANO":"Keyboard instrument","CANE":"Walking aid","DOT":"Period","SIR":"Knight's title","SOB":"Cry noisily","LANE":"Bowling alley strip","LONE":"Solitary","SAUCE":"Marinara or tartar","ONCE":"One time","INNER":"Interior","RED":"Stop sign color","ACT":"Perform","STRAW":"Milkshake sipper","CRIME":"Illegal act","GAMES":"Chess and checkers","SENT":"Mailed","WEST":"Where the sun sets","VAN":"Moving vehicle","ART":"Museum display","AIDE":"Presidential helper","AREA":"Region","VIRAL":"Spreading online","REAR":"Back","ADORE":"Love deeply","NEW":"Brand ___","LAP":"One time around the track","EVE":"Night before","LEVEL":"Even","FEVER":"Flu symptom","PARTY":"Birthday bash","DELAY":"Hold up","WAY":"Path","SAGE":"Wise person","SORE":"Achy","WORLD":"Globe","FARMS":"Barnyard places","ARMY":"Soldiers","UGLY":"Not pretty","YES":"Affirmative","FLY":"Buzzing insect","WIG":"Hairpiece","TWIST":"Plot turn","FLING":"Toss","HINT":"Subtle clue","LIST":"Grocery note","EGG":"Omelet ingredient","AGE":"Years lived","MAY":"Month after April","AMONG":"In the midst of","LOOSE":"Not tight","GAS":"Fill up","INN":"Small hotel","PEG":"Tent stake","HAY":"Horse feed","APT":"Fitting","ORE":"Mined material","PAR":"Golfer's goal","APRON":"Cook's cover-up","PASS":"Go by","AROSE":"Got up","TAG":"Game of chase","PAD":"Notebook","SAFE":"Secure","SALE":"Discount event","AFTER":"Behind in time","GEAR":"Equipment","POD":"Pea holder","DUG":"Excavated","AIR":"Breathable mix","DAILY":"Every day","PAINT":"Wall coating","URN":"Vase-like vessel","OIL":"Cooking fat","RAW":"Uncooked","RISEN":"Gone up","RIGID":"Stiff","WIDOW":"Surviving spouse","MELON":"Cantaloupe or honeydew","CAP":"Baseball hat","SLIM":"Thin","TIRE":"Wheel cover","LINEN":"Bedsheet fabric","CANOE":"Paddled boat","MOP":"Floor cleaner","AROMA":"Pleasant smell","LEVER":"Pry bar","SAINT":"Holy one","PART":"Piece","SPY":"Secret agent","TEA":"Earl Grey, e.g.","STEAL":"Take illegally","LIAR":"Fibber","YELL":"Shout","YAM":"Sweet potato cousin","FAT":"Not thin","RIB":"Barbecue item","MALE":"Opposite of female","MODE":"Setting","FABLE":"Aesop story","BEEN":"Was, in the past","HER":"Not him","BRAVE":"Courageous","RANK":"Military level","ENTRY":"Doorway","SON":"Father's boy","WED":"Marry","WRITE":"Pen a note","RIOT":"Wild disturbance","EIGHT":"Octet number","DOME":"Capitol topper","OTHER":"Different","TAR":"Road paving material","TAP":"Faucet","STUDY":"Hit the books","CAUSE":"Reason","EASE":"Comfort","APE":"Gorilla, for one","NAP":"Short snooze","SPOT":"Leopard's marking","SLATE":"Roofing stone","LIVE":"Reside","NAVAL":"Of the fleet","OVAL":"Egg shape","ATOLL":"Ring-shaped coral island","DUCK":"Pond swimmer","WEARY":"Tired","GUARD":"Protect","ODDS":"Betting numbers","SKY":"Blue above","MAT":"Doormat","ASK":"Pose a question","AMPLE":"More than enough","MAPLE":"Syrup source","SALON":"Hair place","ALLOW":"Permit","KNEW":"Was aware","ARK":"Noah's vessel","BASIN":"Sink","OXIDE":"Rust compound","WEDGE":"Cheese slice","RIDGE":"Mountain crest","KNEEL":"Get down on one knee","ORB":"Sphere","RIVER":"Nile or Amazon","SEVEN":"Lucky number","BLEND":"Mix together","YARD":"Lawn area","PAT":"Gentle tap","RUSH":"Hurry","POLKA":"Dot type","PULSE":"Heartbeat","THAT":"Not this","ANT":"Picnic pest","TOO":"Also","HOW":"Question of method","PHONE":"Handheld caller","NONE":"Zero","TOE":"Foot digit","TAN":"Beach souvenir","JET":"Fast plane","JOKER":"Wild card","TENTH":"Next after ninth","NORTH":"Compass point","PEA":"Pod item","PENNY":"Lincoln's coin","GENRE":"Category of music or film","EAR":"Corn unit","ATE":"Had lunch","FOE":"Enemy","MUCH":"A lot","MANY":"Numerous","FAIRY":"Tooth collector of legend","ACRE":"Land measure","HAT":"Fedora, e.g.","MILE":"Marathon unit","HUMAN":"Person","TIMER":"Kitchen device","BUS":"School ride","RUDE":"Impolite","BUDDY":"Pal","BADGE":"Sheriff's emblem","EDGE":"Brink","ROD":"Fishing pole","SEEN":"Spotted","RAVEN":"Poe bird","OVEN":"Baker's appliance","KEEN":"Sharp","LID":"Pot cover","LEGAL":"Lawful","IVORY":"Piano key material","DENT":"Fender bender result","RAT":"Lab rodent","BLAME":"Hold responsible","LAWN":"Mower's target","RATIO":"Proportion","TWIN":"Double","NOD":"Sign of agreement","MIX":"Blend","TOAST":"Breakfast bread, browned","IMAGE":"Picture","MEDAL":"Olympic prize","TOLL":"Bridge charge","FEW":"Not many","OAT":"Cereal grain","SOLID":"Not liquid","FALSE":"Untrue","PAST":"History","PIG":"Oinker","TIED":"Even in score","PILOT":"Cockpit occupant","POLAR":"Like a bear in the Arctic","SENSE":"Taste or touch","KNEE":"Joint in the leg","YAK":"Himalayan bovine","SIP":"Small drink","YOUNG":"Not old","ION":"Charged particle","ICE":"Rink surface","HEN":"Egg layer","WHERE":"Question of place","IDEAL":"Perfect","HEAR":"Listen","CARRY":"Tote","ONLY":"Solely","ALL":"Everything","TRIO":"Three musicians","TRIP":"Vacation","RISE":"Go up","LOT":"Parking space","FAN":"Cooling device","CUB":"Young bear","GLUE":"Sticky stuff","GONE":"Left","COUNT":"Tally","FLUID":"Liquid","UNIT":"Single item","WEIRD":"Odd","BATCH":"Group of cookies","AWAY":"Not home","AWARE":"Informed","RAGE":"Fury","TAB":"Browser feature","TRUE":"Not false","ORBIT":"Go around Earth","TABLE":"Dinner furniture","RULE":"Law","TOP":"Summit","PASTE":"Glue","OFTEN":"Frequently","RAY":"Sunbeam","SHY":"Timid","STAIN":"Wine spill result","HELD":"Gripped","ILL":"Under the weather","RADIO":"Dial-twisting device","SHARE":"Split","DAD":"Pop","DONOR":"Charity giver","PRIME":"Top quality","GAP":"Space between","WADE":"Walk through water","WIRE":"Electrician's roll","GIVEN":"Presented","IDEA":"Brainstorm result"};

  function cwModel(rows) {
    const cell = rows.map(r => [...r]);
    const white = (r, c) => r >= 0 && r < 5 && c >= 0 && c < 5 && cell[r][c] !== '#';
    const nums = Array(25).fill(0), A = [], D = [], ca = Array(25).fill(-1), cd = Array(25).fill(-1), sol = Array(25).fill('');
    let k = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
      if (!white(r, c)) continue;
      sol[r * 5 + c] = cell[r][c];
      const sa = !white(r, c - 1) && white(r, c + 1), sd = !white(r - 1, c) && white(r + 1, c);
      if (!sa && !sd) continue;
      nums[r * 5 + c] = ++k;
      if (sa) {
        const cs = [];
        for (let x = c; white(r, x); x++) cs.push(r * 5 + x);
        A.push({ n: k, dir: 'a', cells: cs, ans: cs.map(i => cell[Math.floor(i / 5)][i % 5]).join('') });
        cs.forEach(i => { ca[i] = A.length - 1; });
      }
      if (sd) {
        const cs = [];
        for (let y = r; white(y, c); y++) cs.push(y * 5 + c);
        D.push({ n: k, dir: 'd', cells: cs, ans: cs.map(i => cell[Math.floor(i / 5)][i % 5]).join('') });
        cs.forEach(i => { cd[i] = D.length - 1; });
      }
    }
    return { cell, nums, A, D, ca, cd, sol };
  }

  Ameplay.register({
    id: 'crossword',
    title: 'Mini Crossword',
    category: 'Puzzle',
    better: 'low',
    format: v => mmss(v),
    width: 760,
    blurb: 'A bite-sized 5x5 crossword with real clues. A new grid every day, plus an archive.',
    help: 'Type letters or tap the keys · click a square twice (or press <kbd>Space</kbd>) to flip across/down · <kbd>Tab</kbd> next clue · arrows move · <kbd>⌫</kbd> deletes',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="48" height="48" rx="6"/><path d="M24 8v48M40 8v48M8 24h48M8 40h48"/><rect x="24" y="24" width="16" height="16" fill="currentColor" opacity=".3"/><path d="M8 8h16v16H8z" fill="currentColor"/></svg>',
    css: baseCss('crossword') + `
.gm-crossword .cw-left{display:flex;flex-direction:column;gap:10px;flex:0 1 auto;width:min(100%,400px,max(250px,calc(100dvh - 380px)))}
.gm-crossword .cw-top{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%}
.gm-crossword .cw-tm{min-width:56px;font:800 22px/1 ${FONT};font-variant-numeric:tabular-nums}
.gm-crossword .cw-btns{display:flex;gap:8px}
.gm-crossword .cw-mw{position:relative}
.gm-crossword .cw-pop{position:absolute;right:0;top:calc(100% + 6px);z-index:12;display:flex;flex-direction:column;min-width:140px;padding:6px;border-radius:10px;background:#fff;border:1px solid #c9ccd0;box-shadow:0 10px 24px -8px rgba(0,0,0,.35)}
.gm-crossword .cw-pop[hidden]{display:none}
.gm-crossword .cw-pop button{height:38px;padding:0 12px;border:0;border-radius:6px;background:none;text-align:left;font:600 14px/1 ${FONT};color:#121213;cursor:pointer}
.gm-crossword .cw-pop button:hover{background:#f0f1f2}
.gm-crossword .cw-clue{display:flex;align-items:stretch;width:100%;min-height:54px;background:#a7d8ff;border-radius:6px;overflow:hidden}
.gm-crossword .cw-clue button{flex:0 0 44px;border:0;background:none;font-size:26px;line-height:1;color:#121213;cursor:pointer;touch-action:manipulation}
.gm-crossword .cw-clue button:active{background:rgba(0,0,0,.1)}
.gm-crossword .cw-ct{flex:1;display:flex;align-items:center;gap:10px;padding:6px 4px;font:500 17px/1.25 ${FONT}}
.gm-crossword .cw-ct b{flex:none;font-weight:800}
.gm-crossword .cw-main{display:flex;align-items:flex-start;justify-content:center;gap:28px;width:100%}
.gm-crossword .cw-grid{position:relative;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr);gap:1px;width:100%;aspect-ratio:1;background:#121213;border:2px solid #121213;box-sizing:border-box}
.gm-crossword .cw-c{position:relative;display:grid;place-items:center;background:#fff;cursor:pointer;container-type:size;overflow:hidden;touch-action:manipulation}
.gm-crossword .cw-c.blk{background:#121213;cursor:default}
.gm-crossword .cw-c.hl{background:#a7d8ff}
.gm-crossword .cw-c.cur{background:#ffda00}
.gm-crossword .cw-c .n{position:absolute;left:6%;top:4%;font:600 15cqh/1 ${FONT};color:#121213}
.gm-crossword .cw-c .l{font:700 52cqh/1 ${FONT};text-transform:uppercase;padding-top:12%}
.gm-crossword .cw-c.wr .l{color:#d4271c}
.gm-crossword .cw-c.wr::after{content:"";position:absolute;inset:0;background:linear-gradient(to top right,transparent calc(50% - 1px),#d4271c calc(50% - 1px),#d4271c calc(50% + 1px),transparent calc(50% + 1px))}
.gm-crossword .cw-c.rv::before{content:"";position:absolute;right:0;top:0;border-style:solid;border-width:0 24cqh 24cqh 0;border-color:transparent #3a6fd6 transparent transparent}
.gm-crossword .cw-c.pop{animation:gmCwPop .12s}
.gm-crossword .cw-c.wave{animation:gmCwWave .6s both}
.gm-crossword .cw-lists{display:flex;gap:22px;flex:0 1 330px;min-width:0;max-height:calc(100dvh - 380px);min-height:200px;overflow:auto}
.gm-crossword .cw-lists>div{flex:1;min-width:0}
.gm-crossword .cw-lists h4{margin:0 0 6px;font:800 12px/1 ${FONT};letter-spacing:.1em;text-transform:uppercase;color:#5b5d60;padding-bottom:6px;border-bottom:1px solid #d3d6da}
.gm-crossword .cw-lists ol{list-style:none;margin:0;padding:0}
.gm-crossword .cw-lists li{display:flex;gap:7px;padding:5px 6px;border-radius:5px;font:500 13.5px/1.25 ${FONT};cursor:pointer}
.gm-crossword .cw-lists li b{flex:none;width:18px;text-align:right;font-weight:800}
.gm-crossword .cw-lists li:hover{background:#f0f1f2}
.gm-crossword .cw-lists li.hl{background:#dff0ff}
.gm-crossword .cw-lists li.cur{background:#a7d8ff}
.gm-crossword .cw-lists li.ok{color:#8a8d90}
.gm-crossword .cw-kb{display:none;flex-direction:column;gap:7px;width:min(500px,100%);position:sticky;bottom:0;z-index:7;background:#fff;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px));margin-top:auto}
.gm-crossword .cw-kr{display:flex;justify-content:center;gap:5px}
.gm-crossword .cw-kb button{flex:1 1 0;min-width:0;max-width:40px;height:50px;padding:0;display:grid;place-items:center;border:0;border-radius:5px;background:#e3e5e8;color:#121213;font:700 17px/1 ${FONT};text-transform:uppercase;cursor:pointer;touch-action:manipulation}
.gm-crossword .cw-kb button:active{background:#c9ccd0}
.gm-crossword .cw-kb button.wide{flex-grow:1.5;max-width:60px}
.gm-crossword .cw-grid .msg{top:40%}
@media (pointer:coarse),(max-width:700px){.gm-crossword .cw-kb{display:flex}.gm-crossword .cw-lists{display:none}.gm-crossword .cw-left{width:min(100%,400px,max(240px,calc(100dvh - 480px)))}}
@media (max-width:560px){.gm-crossword .cw-kr:last-child{padding-right:44px}}
@media (max-width:420px){.gm-crossword .cw-ct{font-size:15px}.gm-crossword .cw-kb button{height:46px}}
@keyframes gmCwPop{50%{transform:scale(1.12)}}
@keyframes gmCwWave{0%{background:#fff}40%{background:#ffda00}100%{background:#a7d8ff}}
`,
    _t: { cwModel, CW_G, CW_C },
    mount(root, api) {
      const N = nav(api, root, { open: () => begin(), stats: showStats });
      root.append(N.el);
      const kr = r => [...r].map(k => k === '<' ? '<button type="button" tabindex="-1" class="wide" data-k="back" aria-label="Delete">&#9003;</button>' : `<button type="button" tabindex="-1" data-k="${k}">${k}</button>`).join('');
      root.insertAdjacentHTML('beforeend', `<div class="cw-main"><div class="cw-left"><div class="cw-top"><span class="cw-tm">0:00</span><div class="cw-btns">
          <div class="cw-mw"><button type="button" class="pill cw-m" data-m="chk">Check</button><div class="cw-pop" hidden><button type="button" data-s="sq">Square</button><button type="button" data-s="wd">Word</button><button type="button" data-s="pz">Puzzle</button></div></div>
          <div class="cw-mw"><button type="button" class="pill cw-m" data-m="rev">Reveal</button><div class="cw-pop" hidden><button type="button" data-s="sq">Square</button><button type="button" data-s="wd">Word</button><button type="button" data-s="pz">Puzzle</button></div></div>
        </div></div>
        <div class="cw-clue"><button type="button" tabindex="-1" class="cw-pv" aria-label="Previous clue">&#8249;</button><div class="cw-ct"><b></b><span></span></div><button type="button" tabindex="-1" class="cw-nx" aria-label="Next clue">&#8250;</button></div>
        <div class="cw-grid"></div></div><div class="cw-lists"><div><h4>Across</h4><ol class="cw-la"></ol></div><div><h4>Down</h4><ol class="cw-ld"></ol></div></div></div>
        <div class="cw-kb">${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM<'].map(r => `<div class="cw-kr">${kr(r)}</div>`).join('')}</div>`);
      const grid = root.querySelector('.cw-grid'), tm = root.querySelector('.cw-tm'), ctB = root.querySelector('.cw-ct b'), ctS = root.querySelector('.cw-ct span');
      const lists = { a: root.querySelector('.cw-la'), d: root.querySelector('.cw-ld') };
      let M, P, L, WR, RV, cur = 0, dir = 'a', over = false, started = false, tickT = 0, lastShown = -1, cs = [], gen = 0;

      const wordAt = (i, d) => d === 'a' ? M.A[M.ca[i]] : M.D[M.cd[i]];
      const word = () => wordAt(cur, dir);
      const clueOf = e => CW_C[e.ans] || '';
      const order = () => M.A.concat(M.D);
      const save = () => {
        P.l = L.map(x => x || '.').join('');
        P.v = RV.map(x => x ? 1 : 0).join('');
        N.persist();
      };
      function setTime() {
        const s = Math.floor(P.t);
        if (s !== lastShown) { lastShown = s; tm.textContent = mmss(s); api.score(mmss(s)); }
      }
      function paint() {
        const w = word(), inW = new Set(w ? w.cells : []);
        cs.forEach((el, i) => {
          if (M.sol[i] === '') return;
          el.classList.toggle('cur', i === cur);
          el.classList.toggle('hl', i !== cur && inW.has(i));
          el.classList.toggle('wr', !!WR[i]);
          el.classList.toggle('rv', !!RV[i]);
          el.querySelector('.l').textContent = L[i];
        });
        if (w) { ctB.textContent = w.n + (w.dir === 'a' ? 'A' : 'D'); ctS.textContent = clueOf(w); }
        const x = wordAt(cur, dir === 'a' ? 'd' : 'a');
        ['a', 'd'].forEach(d => (d === 'a' ? M.A : M.D).forEach((e, k) => {
          const li = lists[d].children[k];
          li.classList.toggle('cur', e === w);
          li.classList.toggle('hl', e === x);
          li.classList.toggle('ok', e.cells.every(c => L[c] && L[c] === M.sol[c]));
        }));
        const li = w && lists[dir].children[(dir === 'a' ? M.A : M.D).indexOf(w)], box = lists.a.closest('.cw-lists');
        if (li && box.offsetParent) {
          const bx = box.getBoundingClientRect(), r = li.getBoundingClientRect();
          if (r.top < bx.top) box.scrollTop += r.top - bx.top - 8;
          else if (r.bottom > bx.bottom) box.scrollTop += r.bottom - bx.bottom + 8;
        }
      }
      function begin() {
        gen++;
        const day = N.day(), idx = dIdx(day, CW_G.length, 3);
        M = cwModel(CW_G[idx]);
        P = N.prog('d' + day);
        const l = typeof P.l === 'string' && P.l.length === 25 ? P.l : '.'.repeat(25), v = typeof P.v === 'string' && P.v.length === 25 ? P.v : '0'.repeat(25);
        L = [...l].map((c, i) => M.sol[i] === '' || c === '.' ? '' : c);
        RV = [...v].map((c, i) => M.sol[i] !== '' && c === '1' && !!L[i]);
        WR = Array(25).fill(false);
        if (typeof P.t !== 'number') P.t = 0;
        over = !!P.done; started = P.t > 0 && !over; lastShown = -1;
        grid.innerHTML = '';
        cs = [];
        for (let i = 0; i < 25; i++) {
          const el = document.createElement('div');
          el.dataset.i = i;
          if (M.sol[i] === '') el.className = 'cw-c blk';
          else el.className = 'cw-c', el.innerHTML = `${M.nums[i] ? `<span class="n">${M.nums[i]}</span>` : ''}<span class="l"></span>`;
          grid.append(el); cs.push(el);
        }
        ['a', 'd'].forEach(d => {
          lists[d].innerHTML = (d === 'a' ? M.A : M.D).map((e, k) => `<li data-d="${d}" data-k="${k}"><b>${e.n}</b><span>${clueOf(e)}</span></li>`).join('');
        });
        const first = M.A[0];
        cur = first.cells[0]; dir = 'a';
        const fe = first.cells.find(c => !L[c]);
        if (fe !== undefined) cur = fe;
        paint(); setTime();
        N.info(over ? (P.as ? 'solved with help' : 'solved') : '');
        api.label('Time');
        N.persist();
      }
      function select(i, flip) {
        if (M.sol[i] === '') return;
        if (i === cur && flip) { const o = dir === 'a' ? 'd' : 'a'; if (wordAt(i, o)) dir = o; }
        else { cur = i; if (!wordAt(i, dir)) dir = dir === 'a' ? 'd' : 'a'; }
        paint();
      }
      function jumpTo(e) {
        dir = e.dir;
        const t = e.cells.find(c => !L[c]);
        cur = t !== undefined ? t : e.cells[0];
        paint();
      }
      function step(d) {
        const o = order(), w = word(), i = o.indexOf(w);
        jumpTo(o[(i + d + o.length) % o.length]);
      }
      function begun() { if (!started && !over) { started = true; } }
      function type(ch) {
        if (over || blocked(api)) return;
        begun();
        L[cur] = ch; WR[cur] = false;
        const el = cs[cur];
        restart(el, 'pop');
        const w = word(), ix = w.cells.indexOf(cur);
        if (ix < w.cells.length - 1) cur = w.cells[ix + 1];
        else if (w.cells.every(c => L[c])) {
          save(); paint();
          if (!complete()) {
            const o = order(), k = o.indexOf(w);
            for (let j = 1; j <= o.length; j++) { const e = o[(k + j) % o.length]; if (e.cells.some(c => !L[c])) { jumpTo(e); break; } }
          }
          return;
        }
        save(); paint(); complete();
      }
      function back() {
        if (over || blocked(api)) return;
        if (L[cur] && !RV[cur]) { L[cur] = ''; WR[cur] = false; }
        else {
          const w = word(), ix = w.cells.indexOf(cur);
          let t = -1;
          if (ix > 0) t = w.cells[ix - 1];
          else { const o = order(), k = o.indexOf(w); if (k > 0) { dir = o[k - 1].dir; t = o[k - 1].cells[o[k - 1].cells.length - 1]; } }
          if (t >= 0) { cur = t; if (!RV[cur]) { L[cur] = ''; WR[cur] = false; } }
        }
        save(); paint();
      }
      function move(dr, dc) {
        const axis = dr ? 'd' : 'a';
        if (axis !== dir) { if (wordAt(cur, axis)) { dir = axis; paint(); } return; }
        let r = Math.floor(cur / 5) + dr, c = cur % 5 + dc;
        while (r >= 0 && r < 5 && c >= 0 && c < 5) {
          if (M.sol[r * 5 + c] !== '') { cur = r * 5 + c; if (!wordAt(cur, dir)) dir = dir === 'a' ? 'd' : 'a'; paint(); return; }
          r += dr; c += dc;
        }
      }
      function complete() {
        const idx = [];
        for (let i = 0; i < 25; i++) if (M.sol[i] !== '') idx.push(i);
        if (!idx.every(i => L[i])) return false;
        if (idx.every(i => L[i] === M.sol[i])) { win(); return true; }
        flash(grid, 'Something is not quite right');
        return false;
      }
      function scope(s) {
        if (s === 'sq') return [cur];
        if (s === 'wd') return word().cells;
        const o = [];
        for (let i = 0; i < 25; i++) if (M.sol[i] !== '') o.push(i);
        return o;
      }
      function check(s) {
        if (over) return;
        let bad = 0;
        scope(s).forEach(i => { if (L[i] && L[i] !== M.sol[i]) { WR[i] = true; bad++; } });
        paint();
        if (bad) { api.sfx('bad'); flash(grid, bad === 1 ? '1 square is wrong' : bad + ' squares are wrong'); }
        else { api.sfx('good'); flash(grid, 'No mistakes so far'); }
        complete();
      }
      function reveal(s) {
        if (over) return;
        begun();
        scope(s).forEach(i => { if (L[i] !== M.sol[i]) { L[i] = M.sol[i]; RV[i] = true; WR[i] = false; } });
        P.as = 1;
        save(); paint();
        api.sfx('pop');
        complete();
      }
      function win() {
        over = true; P.done = true;
        const t = Math.round(P.t), as = !!P.as, st = N.S.st;
        addRes(st, !as, N.day(), N.today);
        if (!as) { st.b.n = (st.b.n | 0) + 1; st.b.s = (st.b.s | 0) + t; if (!st.b.m || t < st.b.m) st.b.m = t; }
        save();
        N.info(as ? 'solved with help' : 'solved');
        const my = gen, best = as ? false : api.submit(Math.max(1, t));
        api.sfx('win');
        cs.forEach((el, i) => { if (M.sol[i] !== '') { el.classList.remove('wr'); el.style.animationDelay = (i % 5 + Math.floor(i / 5)) * 70 + 'ms'; restart(el, 'wave'); } });
        if (!as) confetti(root, api);
        api.timeout(() => {
          if (my !== gen) return;
          api.overlay({
            kicker: best ? 'New best time!' : as ? 'Finished with help' : 'Solved',
            title: mmss(t),
            text: as ? 'You revealed some squares, so this one does not count towards your streak.' : `You solved the ${dateLbl(N.day())} Mini.`,
            stats: [['Time', mmss(t)], ['Streak', curStreak(st, N.today)], ['Best', st.b.m ? mmss(st.b.m) : '—']],
            button: 'Share result', onAction: share, secondary: 'Close'
          });
        }, 1100);
      }
      function share() {
        copy(api, `Mini Crossword · ${dateLbl(N.day(), true)}\nSolved in ${mmss(P.t)}${P.as ? ' (with help)' : ''}`);
      }
      function showStats() {
        const b = N.S.st.b;
        statsOv(api, N, [['Best time', b.m ? mmss(b.m) : '—'], ['Average', b.n ? mmss(b.s / b.n) : '—']]);
      }

      tap(grid, '.cw-c', (b, e) => {
        if (blocked(api)) return;
        select(+b.dataset.i, true);
      });
      tap(root.querySelector('.cw-lists'), 'li', b => { if (blocked(api)) return; jumpTo((b.dataset.d === 'a' ? M.A : M.D)[+b.dataset.k]); });
      tap(root.querySelector('.cw-clue'), 'button', b => { if (blocked(api)) return; step(b.classList.contains('cw-nx') ? 1 : -1); });
      tap(root.querySelector('.cw-kb'), 'button', b => { if (b.dataset.k === 'back') back(); else type(b.dataset.k); });
      const pops = [...root.querySelectorAll('.cw-pop')];
      const closePops = () => pops.forEach(p => { p.hidden = true; });
      tap(root.querySelector('.cw-btns'), '.cw-m', b => {
        const p = b.nextElementSibling, was = p.hidden;
        closePops(); p.hidden = !was;
      });
      tap(root.querySelector('.cw-btns'), '.cw-pop button', b => {
        const m = b.closest('.cw-mw').querySelector('.cw-m').dataset.m;
        closePops();
        if (blocked(api)) return;
        if (m === 'chk') check(b.dataset.s); else reveal(b.dataset.s);
      });
      api.on(document, 'pointerdown', e => { if (!e.target.closest || !e.target.closest('.cw-mw')) closePops(); });
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || blocked(api) || !M) return;
        const k = e.key;
        if (k === 'Backspace') { e.preventDefault(); back(); }
        else if (/^[a-z]$/i.test(k)) { e.preventDefault(); type(k.toUpperCase()); }
        else if (k === 'Tab' || k === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); }
        else if (k === ' ') { e.preventDefault(); select(cur, true); }
        else if (k === 'ArrowLeft') { e.preventDefault(); move(0, -1); }
        else if (k === 'ArrowRight') { e.preventDefault(); move(0, 1); }
        else if (k === 'ArrowUp') { e.preventDefault(); move(-1, 0); }
        else if (k === 'ArrowDown') { e.preventDefault(); move(1, 0); }
      });
      api.loop(dt => {
        if (!started || over || !P) return;
        P.t += dt; tickT += dt;
        setTime();
        if (tickT > 5) { tickT = 0; N.persist(); }
      });
      begin();
    }
  });
})();
