(() => {
  'use strict';
  const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
  const EPOCH = 20454;
  const HUES = ['#f7da21', '#6aaa64', '#7aa7f0', '#ba81c5', '#ff8a3d', '#4cc9f0', '#ff5d73'];
  const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuf = (a, R = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const stride = n => { let s = Math.max(1, Math.round(n * .382)); while (gcd(s, n) !== 1) s++; return s; };
  const dIdx = (day, n, salt = 0) => (day * stride(n) + salt) % n;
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
  const CN = [[["Citrus fruits","LEMON","TANGERINE","GRAPEFRUIT","KUMQUAT"],["Shades of green","LIME","OLIVE","JADE","EMERALD"],["Kitchen herbs","BASIL","THYME","DILL","SAGE"],["Hide a body part","CHARM","SHINY","EARTH","CHINA"]],[["Gemstones","OPAL","TOPAZ","GARNET","AMETHYST"],["Snakes","COBRA","MAMBA","ADDER","ANACONDA"],["Programming languages","PYTHON","RUBY","JAVA","SWIFT"],["Cars named for animals","MUSTANG","JAGUAR","BEETLE","STINGRAY"]],[["Parts of a shoe","SOLE","HEEL","LACE","TONGUE"],["Freshwater fish","BASS","TROUT","PERCH","CARP"],["Things with a neck","BOTTLE","GUITAR","GIRAFFE","SHIRT"],["Food slang for money","BREAD","DOUGH","CHEDDAR","CABBAGE"]],[["Boats","CANOE","YACHT","FERRY","KAYAK"],["Chess pieces","KING","BISHOP","KNIGHT","PAWN"],["Crow family","CROW","ROOK","RAVEN","MAGPIE"],["Palindromes","LEVEL","RADAR","CIVIC","REFER"]],[["Pasta shapes","PENNE","FUSILLI","RIGATONI","FARFALLE"],["Pizza toppings","PEPPERONI","MUSHROOM","ANCHOVY","SAUSAGE"],["Italian cities","ROME","MILAN","VENICE","NAPLES"],["Hidden numbers","PHONE","OFTEN","WEIGHT","NETWORK"]],[["Winter sports","SKIING","CURLING","LUGE","BOBSLED"],["Things with blades","KNIFE","RAZOR","BLENDER","GRASS"],["Words after ICE","CREAM","CUBE","AGE","CAP"],["Start with an animal","BEARD","DOGMA","CATALOG","PIGMENT"]],[["Farm animals","COW","PIG","SHEEP","GOAT"],["Dog breeds","POODLE","BEAGLE","BOXER","COLLIE"],["Words before FISH","STAR","SWORD","CAT","GOLD"],["Anagrams of each other","LISTEN","SILENT","TINSEL","ENLIST"]],[["Weather","RAIN","SNOW","HAIL","SLEET"],["Trees","OAK","MAPLE","PINE","BIRCH"],["Things you can catch","COLD","BUS","WAVE","BREAK"],["Silent first letter","KNIGHT","GNAT","WRECK","PSALM"]],[["Clothing","SOCK","SCARF","GLOVE","JACKET"],["Furniture","SOFA","DESK","STOOL","SHELF"],["Words before BOX","MAIL","TOOL","JUKE","LUNCH"],["Sound like letters","BEE","SEA","EYE","TEA"]],[["Flowers","ROSE","TULIP","DAISY","LILY"],["Insects","ANT","FLY","BEETLE","MOTH"],["Words after SUN","FLOWER","BURN","SET","GLASSES"],["Sound like numbers","WON","TOO","FORE","ATE"]],[["Sandwiches","CLUB","PANINI","REUBEN","SUB"],["Dances","WALTZ","SALSA","TANGO","FOXTROT"],["Greek letters","BETA","GAMMA","SIGMA","OMEGA"],["NATO alphabet","ALPHA","DELTA","ECHO","BRAVO"]],[["Rooms","KITCHEN","ATTIC","CELLAR","GARAGE"],["Cheeses","BRIE","GOUDA","FETA","SWISS"],["Words before BALL","SNOW","EYE","FIRE","MEAT"],["Spell another word backwards","STRESSED","DRAWER","DIAPER","SPOOL"]],[["Currencies","DOLLAR","EURO","PESO","YEN"],["Metals","IRON","TIN","ZINC","COPPER"],["Words after FIRE","FLY","WORKS","PLACE","FIGHTER"],["Same spelling, two sounds","LEAD","TEAR","WIND","BOW"]],[["Shapes","CIRCLE","SQUARE","TRIANGLE","OVAL"],["Units of length","INCH","YARD","MILE","FOOT"],["Golf terms","BIRDIE","EAGLE","BOGEY","PAR"],["Things with teeth","COMB","SAW","ZIPPER","GEAR"]],[["Fruits","BANANA","GRAPE","PEAR","PEACH"],["Rivers","NILE","DANUBE","THAMES","RHINE"],["Tech companies","APPLE","AMAZON","ORACLE","TESLA"],["Words before STONE","LIME","KEY","MILE","GRAVE"]],[["Space objects","COMET","METEOR","GALAXY","NEBULA"],["Noble gases","HELIUM","NEON","ARGON","RADON"],["Words after MOON","LIGHT","WALK","STONE","SHINE"],["Hide a tree","SOAKED","FIRST","ASHEN","HELMET"]],[["Instruments","FLUTE","VIOLIN","TRUMPET","DRUM"],["Music genres","JAZZ","BLUES","FUNK","REGGAE"],["Musical directions","PIANO","FORTE","ALLEGRO","ADAGIO"],["Start with a metal","TINY","IRONY","LEADER","GOLDEN"]],[["Breakfast foods","WAFFLE","PANCAKE","OMELET","CEREAL"],["Spices","CUMIN","PAPRIKA","NUTMEG","SAFFRON"],["Nuts","ALMOND","CASHEW","PECAN","WALNUT"],["Their own opposites","SANCTION","CLEAVE","DUST","OVERSIGHT"]],[["Pixar films","UP","COCO","SOUL","BRAVE"],["Fictional detectives","HOLMES","MARPLE","POIROT","COLUMBO"],["Shakespeare plays","HAMLET","MACBETH","OTHELLO","TEMPEST"],["Start with a drink","GINGER","RUMOR","TEAM","COLANDER"]],[["Bowling terms","STRIKE","SPARE","GUTTER","SPLIT"],["Bones","FEMUR","TIBIA","ULNA","RADIUS"],["Geometry terms","ANGLE","CHORD","DIAMETER","ARC"],["Silent H","HONEST","HOUR","HEIR","HONOR"]],[["Coffee drinks","LATTE","MOCHA","ESPRESSO","CAPPUCCINO"],["Hairstyles","BOB","BUN","MULLET","BRAID"],["Words after COFFEE","TABLE","SHOP","BEAN","CUP"],["Two sets of double letters","BALLOON","ADDRESS","SUCCESS","MILLENNIUM"]],[["Painters","MONET","MANET","DEGAS","RENOIR"],["Composers","BACH","MOZART","HAYDN","VERDI"],["Poets","BYRON","KEATS","BLAKE","FROST"],["Words before BITE","SOUND","SNAKE","FLEA","BYTE"]],[["Fabrics","SILK","WOOL","LINEN","VELVET"],["Hats","BERET","FEDORA","BEANIE","FEZ"],["Shoes","LOAFER","SNEAKER","SANDAL","CLOG"],["Start with a fish","CARPET","SOLEMN","BASSOON","CODE"]],[["Cooking methods","BOIL","ROAST","BRAISE","POACH"],["Knife cuts","DICE","MINCE","CHOP","JULIENNE"],["Things you can crack","JOKE","CODE","WHIP","SAFE"],["Palindromic names","ANNA","OTTO","HANNAH","ADA"]],[["Playground","SWING","SLIDE","SEESAW","SANDBOX"],["Camping gear","TENT","LANTERN","COMPASS","CANTEEN"],["Things with a bridge","NOSE","GUITAR","SHIP","VIOLIN"],["Hidden alphabet run","DEFY","HIJACK","STUDY","NOPE"]],[["Office supplies","STAPLER","PAPERCLIP","FOLDER","MARKER"],["Computer keys","ENTER","SHIFT","TAB","ESCAPE"],["Web browsers","CHROME","SAFARI","EDGE","OPERA"],["Things that can run","BATH","ERRAND","NOSE","MARATHON"]],[["Martial arts","JUDO","KARATE","AIKIDO","SUMO"],["Gymnastics apparatus","VAULT","BEAM","FLOOR","RINGS"],["Tennis terms","ACE","LOVE","DEUCE","VOLLEY"],["Words before MAN","SNOW","POST","MILK","FIRE"]],[["Baby animals","CUB","CALF","FOAL","LAMB"],["Animal groups","PRIDE","FLOCK","SWARM","PACK"],["Male animals","BULL","STAG","ROOSTER","RAM"],["Add T to the front","RAIN","WIN","RUST","RAP"]],[["Shades of blue","NAVY","TEAL","AZURE","COBALT"],["Shades of red","CRIMSON","SCARLET","MAROON","CHERRY"],["Shades of yellow","LEMON","MUSTARD","CANARY","AMBER"],["Start with a body part","HANDLE","LEGEND","ARMOR","HEARTH"]],[["Wild cats","LION","TIGER","LEOPARD","CHEETAH"],["Kinds of bear","GRIZZLY","POLAR","PANDA","KODIAK"],["Primates","GORILLA","BABOON","LEMUR","CHIMP"],["Sound like animals","DEAR","BARE","HAIR","WAIL"]],[["School subjects","ALGEBRA","BIOLOGY","HISTORY","PHYSICS"],["Punctuation","COMMA","COLON","PERIOD","DASH"],["Parts of speech","NOUN","VERB","ADVERB","PRONOUN"],["Things you can split","ATOM","BILL","HAIRS","DIFFERENCE"]],[["Bathroom","SINK","TUB","SHOWER","TOILET"],["Garden tools","RAKE","HOE","SHOVEL","TROWEL"],["Words before WORK","HOME","TEAM","FIRE","HOUSE"],["Words after JACK","POT","KNIFE","RABBIT","HAMMER"]],[["Desserts","BROWNIE","SUNDAE","CHEESECAKE","TIRAMISU"],["Cereal grains","WHEAT","RICE","OATS","BARLEY"],["Words before BREAD","SHORT","GINGER","FLAT","CORN"],["Sound like fish","SOUL","ROW","PLACE","COY"]],[["Fairy-tale characters","CINDERELLA","RAPUNZEL","PINOCCHIO","GOLDILOCKS"],["Mythical creatures","DRAGON","GRIFFIN","PHOENIX","UNICORN"],["Greek gods","ZEUS","HERA","ARES","APOLLO"],["Hide a fantasy creature","SHELF","TROLLEY","PROGRESS","FORCE"]],[["Board games","MONOPOLY","SCRABBLE","CHESS","CHECKERS"],["Poker actions","BLUFF","RAISE","FOLD","ANTE"],["Words after BLACK","JACK","BOARD","BIRD","MAIL"],["Hide a card rank","PLACE","SMOKING","HIJACK","ATTEND"]],[["Pirate words","PLANK","PARROT","CUTLASS","TREASURE"],["Parts of a ship","MAST","HULL","KEEL","RUDDER"],["Knots","BOWLINE","GRANNY","SQUARE","SLIP"],["Words before SHIP","FRIEND","HARD","LEADER","CITIZEN"]],[["Vegetables","CARROT","CELERY","LEEK","KALE"],["Beans","PINTO","KIDNEY","NAVY","FAVA"],["Capital cities","LIMA","ROME","OSLO","PARIS"],["Start with a bird","CROWD","HENCE","SWANK","WRENCH"]],[["Oceans","ATLANTIC","PACIFIC","ARCTIC","INDIAN"],["Deserts","SAHARA","GOBI","MOJAVE","KALAHARI"],["Great Lakes","HURON","ERIE","ONTARIO","SUPERIOR"],["Anagrams of countries","PLANE","PAINS","RAIN","PURE"]],[["Parts of a book","COVER","CHAPTER","INDEX","PAGE"],["Parts of the eye","IRIS","PUPIL","RETINA","LENS"],["Things with a spine","BOOK","CACTUS","HEDGEHOG","PORCUPINE"],["Add E for a new word","CAP","PIN","HAT","KIT"]],[["Condiments","KETCHUP","MUSTARD","MAYO","RELISH"],["Sauces","PESTO","SALSA","GRAVY","RAGU"],["Words before SAUCE","SOY","HOT","APPLE","TARTAR"],["Clue suspects","PLUM","PEACOCK","WHITE","GREEN"]],[["Gym equipment","DUMBBELL","TREADMILL","KETTLEBELL","BARBELL"],["Yoga poses","COBRA","TREE","WARRIOR","CAMEL"],["Words before BELL","DOOR","BLUE","CAT","HARE"],["Anagrams of animals","BARE","REED","FLOW","ART"]],[["Zodiac signs","ARIES","VIRGO","LIBRA","TAURUS"],["Chinese zodiac","RAT","OX","RABBIT","DRAGON"],["Things with horns","RHINO","DEVIL","CAR","VIKING"],["Words after FOOT","PRINT","NOTE","HILL","STEP"]],[["Pets","CAT","DOG","HAMSTER","GOLDFISH"],["Birds of prey","EAGLE","HAWK","FALCON","OSPREY"],["Things with tails","COMET","KITE","COIN","SHIRT"],["Words before FLY","BUTTER","DRAGON","FIRE","HOUSE"]],[["Seasons","SPRING","SUMMER","AUTUMN","WINTER"],["Water features","FOUNTAIN","WATERFALL","GEYSER","WELL"],["Words before TIME","BED","LUNCH","HALF","PAST"],["Words after RAIN","BOW","COAT","DROP","FOREST"]],[["Kitchen utensils","WHISK","LADLE","SPATULA","TONGS"],["Cookware","SKILLET","WOK","SAUCEPAN","KETTLE"],["Things you can beat","EGGS","DRUM","RECORD","TRAFFIC"],["Words after BACK","PACK","YARD","BONE","FIRE"]],[["Transport","BUS","TRAIN","TAXI","FERRY"],["Bicycle parts","PEDAL","CHAIN","SADDLE","HANDLEBAR"],["Words before CAR","SIDE","RACE","CABLE","BOX"],["Words after JET","SKI","LAG","STREAM","PACK"]],[["Soccer terms","GOAL","OFFSIDE","PENALTY","CORNER"],["Basketball moves","DUNK","LAYUP","DRIBBLE","REBOUND"],["Baseball plays","BUNT","STEAL","WALK","BALK"],["Words after HOME","RUN","SICK","PAGE","MADE"]],[["Jewelry","RING","NECKLACE","BRACELET","EARRING"],["Watch parts","DIAL","HAND","STRAP","CROWN"],["Things with a crown","KING","TOOTH","PINEAPPLE","HILL"],["Hide a garden tool","SHOES","DRAKE","WHOSE","FORKED"]],[["Berries","STRAWBERRY","BLUEBERRY","RASPBERRY","CRANBERRY"],["Tropical fruits","MANGO","PAPAYA","GUAVA","LYCHEE"],["Things you can peel","BANANA","ONION","ORANGE","PAINT"],["Start with a fruit","FIGURE","PEARL","PLUMBER","DATELINE"]],[["Dinnerware","PLATE","BOWL","SAUCER","MUG"],["Cutlery","FORK","KNIFE","SPOON","CHOPSTICKS"],["Things you can set","TABLE","ALARM","RECORD","SAIL"],["Words before WARE","SILVER","HARD","SOFT","GLASS"]],[["Sea mammals","WHALE","DOLPHIN","SEAL","WALRUS"],["Shellfish","CRAB","LOBSTER","SHRIMP","OYSTER"],["Words after SEA","HORSE","SHELL","WEED","SICK"],["Words after BOOK","MARK","WORM","CASE","KEEPER"]],[["Solid shapes","CUBE","SPHERE","CONE","CYLINDER"],["Four-sided shapes","SQUARE","RECTANGLE","RHOMBUS","TRAPEZOID"],["Math operations","ADD","DIVIDE","MULTIPLY","SUBTRACT"],["Number prefixes","UNICORN","BICYCLE","TRIPOD","OCTOPUS"]],[["Chemical elements","OXYGEN","CARBON","HYDROGEN","NITROGEN"],["Precious metals","GOLD","SILVER","PLATINUM","PALLADIUM"],["Words after GOLDEN","GATE","RULE","EAGLE","RATIO"],["Words after STAR","FISH","DUST","LIGHT","SHIP"]],[["Family members","MOTHER","FATHER","SISTER","UNCLE"],["Military ranks","GENERAL","COLONEL","MAJOR","SERGEANT"],["Words after PRIVATE","EYE","SCHOOL","PROPERTY","LIFE"],["Words before LAW","BY","OUT","MARTIAL","COMMON"]],[["European countries","FRANCE","SPAIN","ITALY","GREECE"],["Pastries","DANISH","CROISSANT","ECLAIR","STRUDEL"],["Words before TOAST","FRENCH","MELBA","CINNAMON","GARLIC"],["Hide a country","PERUSE","MALIGN","MIRANDA","ROMANCE"]],[["Kitchen appliances","TOASTER","BLENDER","MICROWAVE","FRIDGE"],["Cleaning tools","MOP","BROOM","SPONGE","VACUUM"],["Words after DUST","PAN","BIN","STORM","BOWL"],["All five vowels","EDUCATION","SEQUOIA","DIALOGUE","OUTRAGEOUS"]],[["Famous bears","PADDINGTON","WINNIE","BALOO","YOGI"],["Famous mice","MICKEY","MINNIE","JERRY","STUART"],["Famous ducks","DONALD","DAFFY","DAISY","SCROOGE"],["Cartoon dogs","SNOOPY","LASSIE","PLUTO","GOOFY"]],[["Halloween","PUMPKIN","GHOST","WITCH","COSTUME"],["Christmas","TINSEL","WREATH","STOCKING","REINDEER"],["Thanksgiving","TURKEY","GRAVY","CRANBERRY","STUFFING"],["Things you can blow","KISS","FUSE","WHISTLE","BUBBLE"]],[["European capitals","PARIS","MADRID","BERLIN","VIENNA"],["Asian capitals","TOKYO","SEOUL","HANOI","BANGKOK"],["US state capitals","AUSTIN","BOSTON","DENVER","PHOENIX"],["Anagrams of capitals","MORE","SOLO","MAIL","PAIRS"]],[["Types of rock","GRANITE","MARBLE","SLATE","BASALT"],["Soil and sand","CLAY","SAND","LOAM","SILT"],["Landforms","CANYON","MESA","DELTA","PLATEAU"],["One-word bands","QUEEN","KISS","YES","RUSH"]],[["At the beach","TOWEL","BUCKET","SHOVEL","SANDCASTLE"],["Swim gear","GOGGLES","SNORKEL","FLIPPERS","WETSUIT"],["Words before GUARD","LIFE","SHIN","MUD","COAST"],["Start with a day abbreviation","MONKEY","WEDGE","FRIEND","SATIN"]],[["Desserts","PIE","CAKE","PUDDING","TART"],["Candy","LICORICE","TOFFEE","FUDGE","NOUGAT"],["Words after CHOCOLATE","CHIP","BAR","MOUSSE","FACTORY"],["Words after SWEET","HEART","TOOTH","POTATO","PEA"]],[["Dog commands","SIT","STAY","HEEL","FETCH"],["Horse gaits","WALK","TROT","CANTER","GALLOP"],["Words before HORSE","DARK","TROJAN","SEA","ROCKING"],["Hide an insect","MOTHER","WASPISH","PLANT","BEEFY"]],[["School rooms","GYM","LIBRARY","CAFETERIA","LAB"],["School supplies","PENCIL","ERASER","RULER","BINDER"],["Words after PAPER","CLIP","WEIGHT","BACK","TOWEL"],["Hide ART","PARTY","CARTON","SMART","DEPART"]]];

  const CN_COL = ['#f9df6d', '#a0c35a', '#b0c4ef', '#ba81c5'];
  const CN_SQ = ['\u{1F7E8}', '\u{1F7E9}', '\u{1F7E6}', '\u{1F7EA}'];
  const cnPuz = day => CN[dIdx(day, CN.length, 2)];

  Ameplay.register({
    id: 'connections',
    title: 'Connections',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' pts',
    width: 600,
    blurb: 'Sort sixteen words into four hidden groups of four. Watch out for red herrings.',
    help: 'Tap four words that share a link, then <kbd>Submit</kbd> (<kbd>Enter</kbd>) · <kbd>Shuffle</kbd> mixes the tiles · four mistakes and you are out · yellow is easiest, purple is trickiest',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="21" height="21" rx="4" fill="currentColor" opacity=".35"/><rect x="35" y="8" width="21" height="21" rx="4"/><rect x="8" y="35" width="21" height="21" rx="4"/><rect x="35" y="35" width="21" height="21" rx="4" fill="currentColor" opacity=".65"/></svg>',
    css: baseCss('connections') + `
.gm-connections .cn-board{position:relative;display:flex;flex-direction:column;gap:8px;width:min(100%,560px)}
.gm-connections .cn-sub{margin:0;text-align:center;font:600 16px/1.2 ${FONT}}
.gm-connections .cn-g{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:clamp(64px,17vw,80px);padding:0 10px;border-radius:7px;text-align:center;text-transform:uppercase;color:#121213}
.gm-connections .cn-g b{font:800 clamp(14px,3.8vw,17px)/1.1 ${FONT};letter-spacing:.01em}
.gm-connections .cn-g span{font:500 clamp(12px,3.3vw,16px)/1.15 ${FONT}}
.gm-connections .cn-g.in{animation:gmCnIn .5s cubic-bezier(.2,1.2,.4,1)}
.gm-connections .cn-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.gm-connections .cn-grid.fx{animation:gmCnFx .3s}
.gm-connections .cn-t{display:grid;place-items:center;height:clamp(64px,17vw,80px);padding:0 4px;border:0;border-radius:7px;background:#efefe6;color:#121213;font:700 clamp(11px,3.3vw,17px)/1.1 ${FONT};text-transform:uppercase;text-align:center;overflow-wrap:anywhere;cursor:pointer;touch-action:manipulation;transition:background .12s,color .12s,transform .12s;user-select:none}
.gm-connections .cn-t.m{font-size:clamp(10px,2.9vw,15px)}
.gm-connections .cn-t.l{font-size:clamp(9px,2.5vw,13px)}
.gm-connections .cn-t:hover:not(.sel){background:#e5e5d9}
.gm-connections .cn-t.sel{background:#5a594e;color:#fff;animation:gmNgPopIn .14s}
.gm-connections .cn-t.shk{animation:gmNgShake .45s}
.gm-connections .cn-t.jmp{animation:gmCnJump .5s both}
.gm-connections .cn-t:focus-visible{outline:2px solid #3a86ff;outline-offset:2px}
.gm-connections .cn-ms{display:flex;align-items:center;justify-content:center;gap:10px;font:500 16px/1 ${FONT};min-height:22px}
.gm-connections .cn-ms i{width:15px;height:15px;border-radius:50%;background:#5a594e;transition:transform .3s,opacity .3s}
.gm-connections .cn-ms i.x{transform:scale(0);opacity:0}
.gm-connections .cn-ctl{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.gm-connections .cn-ctl .pill{height:48px;padding:0 20px;font-size:16px;border-radius:999px}
.gm-connections .cn-ctl .pill.dark:disabled{background:#fff;color:#8a8d90;border-color:#c9ccd0;opacity:1}
.gm-connections .msg{top:-4px}
@media (max-width:420px){.gm-connections .cn-ctl .pill{padding:0 14px;font-size:15px}}
@keyframes gmCnIn{0%{transform:scale(.8);opacity:0}100%{transform:scale(1);opacity:1}}
@keyframes gmCnFx{0%{opacity:.2}100%{opacity:1}}
@keyframes gmCnJump{0%{transform:translateY(0)}35%{transform:translateY(-12px)}70%{transform:translateY(2px)}100%{transform:translateY(0)}}
`,
    _t: { CN, cnPuz },
    mount(root, api) {
      const N = nav(api, root, { open: () => begin(), stats: showStats });
      root.append(N.el);
      root.insertAdjacentHTML('beforeend', `<div class="cn-board"><p class="cn-sub">Create four groups of four!</p><div class="cn-sol"></div><div class="cn-grid"></div></div>
        <div class="cn-ms"><span>Mistakes remaining:</span><span class="cn-dots" style="display:flex;gap:6px"><i></i><i></i><i></i><i></i></span></div>
        <div class="cn-ctl"><button type="button" class="pill cn-sh">Shuffle</button><button type="button" class="pill cn-de">Deselect All</button><button type="button" class="pill dark cn-su" disabled>Submit</button><button type="button" class="pill dark cn-shr" hidden>Share</button></div>`);
      const board = root.querySelector('.cn-board'), solEl = root.querySelector('.cn-sol'), grid = root.querySelector('.cn-grid'), dots = root.querySelector('.cn-dots'), sub = root.querySelector('.cn-sub');
      const shB = root.querySelector('.cn-sh'), deB = root.querySelector('.cn-de'), suB = root.querySelector('.cn-su'), shrB = root.querySelector('.cn-shr');
      solEl.style.cssText = 'display:flex;flex-direction:column;gap:8px';
      let Z, P, sel = [], busy = false, over = false, gen = 0, gOf = {};

      const tcls = w => w.length > 9 ? ' l' : w.length > 7 ? ' m' : '';
      function render(newG) {
        solEl.innerHTML = P.s.map(g => `<div class="cn-g${g === newG ? ' in' : ''}" style="background:${CN_COL[g]}"><b>${Z[g][0]}</b><span>${Z[g].slice(1).join(', ')}</span></div>`).join('');
        grid.innerHTML = P.o.map(w => `<button type="button" class="cn-t${tcls(w)}${sel.includes(w) ? ' sel' : ''}" data-w="${w}">${w}</button>`).join('');
        grid.style.display = P.o.length ? '' : 'none';
        [...dots.children].forEach((d, i) => d.classList.toggle('x', i >= 4 - P.m));
        suB.disabled = sel.length !== 4 || busy || over;
        deB.disabled = !sel.length || busy || over;
        shB.disabled = busy || over;
        shB.hidden = deB.hidden = suB.hidden = over;
        shrB.hidden = !over;
        sub.hidden = over;
        api.score(`${P.s.length}/4`);
      }
      function begin() {
        gen++;
        const day = N.day();
        Z = cnPuz(day);
        gOf = {};
        Z.forEach((g, i) => g.slice(1).forEach(w => { gOf[w] = i; }));
        P = N.prog('d' + day);
        if (!Array.isArray(P.s)) P.s = [];
        if (!Array.isArray(P.k)) P.k = [];
        if (!Array.isArray(P.h)) P.h = [];
        P.m = P.m | 0;
        const rest = Z.flatMap((g, i) => P.s.includes(i) ? [] : g.slice(1));
        if (!Array.isArray(P.o) || P.o.length !== rest.length || !P.o.every(w => rest.includes(w))) P.o = shuf(rest, mul(day * 13 + 1));
        sel = []; busy = false; over = !!P.done;
        render();
        N.info(`No. ${day - EPOCH + 1}`);
        api.label('Groups');
        N.persist();
        if (over) shrB.hidden = false;
      }
      const msg = (t, cls) => flash(board, t, cls);
      function toggle(w) {
        if (busy || over || blocked(api)) return;
        const i = sel.indexOf(w);
        if (i >= 0) sel.splice(i, 1);
        else if (sel.length < 4) sel.push(w);
        else return;
        api.sfx('tick');
        render();
      }
      function submit() {
        if (sel.length !== 4 || busy || over || blocked(api)) return;
        const key = sel.slice().sort().join('|');
        if (P.k.includes(key)) return msg('Already guessed!');
        const cnt = [0, 0, 0, 0];
        sel.forEach(w => cnt[gOf[w]]++);
        const top = Math.max(...cnt), g = cnt.indexOf(top);
        P.k.push(key);
        P.h.push(P.o.filter(w => sel.includes(w)).map(w => gOf[w]));
        busy = true;
        const tiles = [...grid.children].filter(b => sel.includes(b.dataset.w)), my = gen;
        if (top === 4) {
          api.sfx('good');
          tiles.forEach((b, i) => { b.style.animationDelay = i * 90 + 'ms'; b.classList.add('jmp'); });
          api.timeout(() => {
            if (my !== gen) return;
            P.s.push(g); P.o = P.o.filter(w => !sel.includes(w)); sel = []; busy = false;
            render(g); N.persist();
            if (P.s.length === 4) win();
          }, 800);
        } else {
          P.m++;
          api.sfx('bad');
          tiles.forEach(b => b.classList.add('shk'));
          if (top === 3) msg('One away…');
          api.timeout(() => {
            if (my !== gen) return;
            busy = false; render(); N.persist();
            if (P.m >= 4) lose();
          }, 520);
        }
      }
      function reveal(i, done) {
        const rest = [0, 1, 2, 3].filter(g => !P.s.includes(g));
        if (!rest.length) return done();
        const g = rest[0], my = gen;
        sel = Z[g].slice(1).slice();
        render();
        api.timeout(() => {
          if (my !== gen) return;
          P.s.push(g); P.o = P.o.filter(w => !sel.includes(w)); sel = [];
          render(g);
          api.sfx('pop');
          api.timeout(() => reveal(i + 1, done), 650);
        }, 650);
      }
      function lose() {
        busy = true; over = true; P.done = true; P.lost = 1;
        addRes(N.S.st, false, N.day(), N.today);
        N.persist();
        msg('Next time!');
        api.sfx('lose');
        const my = gen;
        api.timeout(() => reveal(0, () => {
          if (my !== gen) return;
          busy = false; render(); N.persist(); N.info(`No. ${N.day() - EPOCH + 1}`);
          api.timeout(() => {
            if (my !== gen) return;
            api.overlay({ kicker: 'Out of mistakes', title: 'Better luck next time', text: 'The groups are revealed above. A new puzzle arrives tomorrow.', stats: [['Groups', P.s.length + '/4'], ['Streak', 0]], button: 'Share result', onAction: share, secondary: 'Close' });
          }, 500);
        }), 900);
      }
      function win() {
        over = true; P.done = true; busy = false;
        const st = N.S.st;
        addRes(st, true, N.day(), N.today);
        st.d[P.m] = (st.d[P.m] | 0) + 1;
        N.persist();
        render();
        const pts = 400 + 150 * (4 - P.m), best = api.submit(pts), my = gen;
        api.sfx('win');
        confetti(root, api);
        api.timeout(() => {
          if (my !== gen) return;
          api.overlay({
            kicker: best ? 'New best!' : 'Solved',
            title: ['Perfect!', 'Great!', 'Solid!', 'Phew!'][P.m],
            text: P.m ? `You made ${P.m} mistake${P.m > 1 ? 's' : ''}.` : 'Not a single mistake.',
            stats: [['Score', pts], ['Streak', curStreak(st, N.today)], ['Mistakes', P.m]],
            button: 'Share result', onAction: share, secondary: 'Close'
          });
        }, 1000);
      }
      function share() {
        copy(api, `Connections\nPuzzle No. ${N.day() - EPOCH + 1}\n` + P.h.map(r => r.map(g => CN_SQ[g]).join('')).join('\n'));
      }
      function showStats() {
        const d = N.S.st.d;
        statsOv(api, N, [], 'Mistakes in solved puzzles: ' + [0, 1, 2, 3].map(i => `${i}: ${d[i] | 0}`).join(' · '));
      }

      tap(grid, '.cn-t', b => toggle(b.dataset.w));
      tap(root.querySelector('.cn-ctl'), 'button', b => {
        if (blocked(api)) return;
        if (b === shB) { if (busy || over) return; P.o = shuf(P.o.slice()); render(); restart(grid, 'fx'); N.persist(); }
        else if (b === deB) { sel = []; render(); }
        else if (b === suB) submit();
        else share();
      });
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || blocked(api)) return;
        if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) submit(); }
        else if (e.key === 'Backspace') { e.preventDefault(); sel = []; render(); }
      });
      begin();
    }
  });
})();
