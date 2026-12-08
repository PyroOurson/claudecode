(() => {
  'use strict';
  const FONT = "'Helvetica Neue',Helvetica,Arial,sans-serif";
  const EPOCH = 20454;
  const HUES = ['#f7da21', '#6aaa64', '#7aa7f0', '#ba81c5', '#ff8a3d', '#4cc9f0', '#ff5d73'];
  const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuf = (a, R = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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
  const popText = (root, el, txt) => {
    const r = el.getBoundingClientRect(), o = root.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'gm-pop'; s.textContent = txt;
    s.style.left = (r.left + r.width / 2 - o.left) + 'px'; s.style.top = (r.top - o.top + 6) + 'px';
    s.addEventListener('animationend', () => s.remove());
    root.append(s);
  };
  const WS_T = [["Ocean Life",["WHALE","DOLPHIN","SHARK","OCTOPUS","SQUID","JELLYFISH","SEAHORSE","TURTLE","CORAL","REEF","LOBSTER","CRAB","URCHIN","STARFISH","MANTA","EEL","OTTER","SEAL","WALRUS","PLANKTON","ANEMONE","KELP","CLAM","OYSTER","TUNA","MARLIN","BARNACLE","NARWHAL","PUFFER","ANGLER"]],["Farm Friends",["TRACTOR","BARN","SILO","HAY","COW","PIG","SHEEP","GOAT","HORSE","CHICKEN","DUCK","GOOSE","TURKEY","FARMER","FIELD","FENCE","PLOW","HARVEST","CORN","WHEAT","ORCHARD","STABLE","ROOSTER","LAMB","CALF","MEADOW","SCARECROW","WELL","COOP"]],["Outer Space",["GALAXY","PLANET","COMET","METEOR","ASTEROID","NEBULA","ORBIT","ROCKET","SATELLITE","TELESCOPE","ASTRONAUT","GRAVITY","ECLIPSE","COSMOS","SATURN","JUPITER","MARS","VENUS","NEPTUNE","URANUS","MERCURY","STAR","MOON","SOLAR","LUNAR","QUASAR","SUPERNOVA"]],["In the Kitchen",["SPATULA","WHISK","LADLE","COLANDER","GRATER","BLENDER","TOASTER","OVEN","STOVE","FRIDGE","KETTLE","SKILLET","SAUCEPAN","APRON","MIXER","TONGS","PEELER","CLEAVER","TRAY","PLATTER","MUG","SPOON","FORK","KNIFE","BOWL","CUP","TEAPOT","FREEZER"]],["Weather Watch",["THUNDER","LIGHTNING","RAINBOW","BLIZZARD","TORNADO","HURRICANE","BREEZE","DRIZZLE","FOG","MIST","FROST","SLEET","HAIL","SNOWFLAKE","MONSOON","CLOUD","STORM","GUST","HUMID","CLIMATE","FORECAST","BAROMETER","SUNSHINE","DROUGHT","FLOOD","TWISTER","SQUALL"]],["Sports Day",["SOCCER","TENNIS","HOCKEY","BASEBALL","BASKETBALL","VOLLEYBALL","GOLF","RUGBY","CRICKET","BOXING","SWIMMING","ARCHERY","FENCING","SKIING","SURFING","CYCLING","ROWING","DIVING","JUDO","KARATE","BOWLING","SKATING","CURLING","POLO","NETBALL","SQUASH","HANDBALL","SAILING"]],["Fruit Basket",["APPLE","BANANA","ORANGE","GRAPE","MANGO","PAPAYA","PEACH","PEAR","PLUM","CHERRY","LEMON","LIME","MELON","KIWI","FIG","DATE","GUAVA","LYCHEE","APRICOT","COCONUT","PINEAPPLE","BERRY","CURRANT","QUINCE","NECTARINE","TANGERINE","POMELO","PERSIMMON"]],["Around the House",["KITCHEN","BEDROOM","GARAGE","ATTIC","CELLAR","PORCH","BALCONY","HALLWAY","WINDOW","DOOR","STAIRS","ROOF","CHIMNEY","FLOOR","CEILING","CARPET","CURTAIN","SOFA","TABLE","CHAIR","LAMP","SHELF","CLOSET","PANTRY","LIBRARY","NURSERY","FOYER","DEN"]],["World Capitals",["PARIS","LONDON","ROME","MADRID","BERLIN","VIENNA","LISBON","OSLO","DUBLIN","ATHENS","CAIRO","NAIROBI","TOKYO","SEOUL","DELHI","BANGKOK","HANOI","LIMA","QUITO","OTTAWA","HAVANA","BOGOTA","CANBERRA","WARSAW","PRAGUE","BUDAPEST","HELSINKI","STOCKHOLM"]],["Musical Instruments",["PIANO","GUITAR","VIOLIN","CELLO","FLUTE","OBOE","CLARINET","TRUMPET","TROMBONE","TUBA","HARP","DRUMS","BANJO","UKULELE","SAXOPHONE","ACCORDION","BASSOON","PICCOLO","XYLOPHONE","CYMBAL","TRIANGLE","MARIMBA","MANDOLIN","HARMONICA","ORGAN","BUGLE","LUTE"]],["Jungle Animals",["TIGER","LEOPARD","JAGUAR","GORILLA","CHIMP","MONKEY","PARROT","TOUCAN","COBRA","PYTHON","ANACONDA","SLOTH","LEMUR","OKAPI","TAPIR","MACAW","GECKO","IGUANA","PANTHER","ORANGUTAN","BABOON","MANDRILL","CHAMELEON","MOSQUITO","PIRANHA","ELEPHANT","RHINO","LION"]],["Dinosaur Dig",["RAPTOR","STEGOSAURUS","TRICERATOPS","BRACHIOSAURUS","FOSSIL","EXTINCT","JURASSIC","TRIASSIC","CRETACEOUS","HERBIVORE","CARNIVORE","SKELETON","AMBER","ASTEROID","PTERODACTYL","ANKYLOSAURUS","DIPLODOCUS","ALLOSAURUS","EGGS","BONES","DIG","MUSEUM","PALEONTOLOGY","FERN","SWAMP","VOLCANO","TAIL","CLAW"]],["Back to School",["PENCIL","ERASER","RULER","BINDER","NOTEBOOK","BACKPACK","LOCKER","TEACHER","STUDENT","HOMEWORK","LESSON","RECESS","CAFETERIA","LIBRARY","GYM","PLAYGROUND","CHALK","MARKER","STAPLER","GLUE","SCISSORS","CRAYON","TEXTBOOK","QUIZ","EXAM","GRADE","DESK","BELL"]],["Gemstones & Metals",["DIAMOND","RUBY","EMERALD","SAPPHIRE","OPAL","TOPAZ","GARNET","AMETHYST","PEARL","JADE","ONYX","AGATE","QUARTZ","TURQUOISE","GOLD","SILVER","COPPER","IRON","TIN","ZINC","PLATINUM","BRONZE","BRASS","STEEL","LEAD","NICKEL","COBALT","TITANIUM"]],["Pirates Ahoy",["PIRATE","CAPTAIN","TREASURE","PARROT","CUTLASS","PLANK","ANCHOR","COMPASS","ISLAND","MAP","CHEST","SAILOR","SHIPWRECK","CANNON","FLAG","SKULL","RUM","BOOTY","CREW","DECK","MAST","HOOK","PATCH","GALLEON","LAGOON","VOYAGE","HARBOR","BUCCANEER"]],["Camping Trip",["TENT","CAMPFIRE","LANTERN","COMPASS","BACKPACK","HIKING","TRAIL","FOREST","RIVER","KAYAK","MARSHMALLOW","SLEEPING","STOVE","CANTEEN","FLASHLIGHT","BINOCULARS","MOSQUITO","FISHING","LAKE","MOUNTAIN","SUMMIT","RANGER","FIREWOOD","HAMMOCK","TARP","COOLER","KINDLING"]],["Science Lab",["ATOM","MOLECULE","ELEMENT","CELL","GENE","NEURON","ENZYME","PROTEIN","ENERGY","FORCE","MAGNET","MICROSCOPE","BEAKER","FLASK","EXPERIMENT","HYPOTHESIS","THEORY","LABORATORY","CHEMICAL","REACTION","OXYGEN","CARBON","NITROGEN","HYDROGEN","GRAVITY","VELOCITY","FRICTION"]],["Breakfast Time",["PANCAKE","WAFFLE","OMELET","BACON","SAUSAGE","TOAST","BAGEL","CEREAL","MUFFIN","CROISSANT","YOGURT","GRANOLA","OATMEAL","SYRUP","BUTTER","JAM","HONEY","COFFEE","TEA","JUICE","MILK","EGGS","PORRIDGE","SCONE","DONUT","FRUIT","CREPE"]],["Wild West",["COWBOY","SHERIFF","OUTLAW","SALOON","HORSE","SADDLE","LASSO","RANCH","CATTLE","STAMPEDE","DESERT","CANYON","CACTUS","WAGON","BANDIT","DEPUTY","SPURS","BOOTS","HOLSTER","TUMBLEWEED","PRAIRIE","FRONTIER","MARSHAL","POSSE","BUFFALO","RODEO","STAGECOACH"]],["Mythical Creatures",["DRAGON","UNICORN","PHOENIX","GRIFFIN","CENTAUR","MERMAID","TROLL","GOBLIN","GIANT","OGRE","FAIRY","GNOME","DWARF","ELF","WIZARD","WITCH","SPHINX","KRAKEN","HYDRA","PEGASUS","MINOTAUR","YETI","WEREWOLF","VAMPIRE","GHOST","GENIE","CYCLOPS","BASILISK"]],["Garden Party",["ROSE","TULIP","DAISY","LILY","ORCHID","PEONY","IRIS","POPPY","LAVENDER","JASMINE","SUNFLOWER","MARIGOLD","PANSY","VIOLET","BLOSSOM","PETAL","STEM","LEAF","SEED","SOIL","TROWEL","RAKE","SPRINKLER","GREENHOUSE","HEDGE","COMPOST","BUTTERFLY","BEE"]],["Transportation",["AIRPLANE","HELICOPTER","TRAIN","SUBWAY","TRAM","BUS","TAXI","TRUCK","BICYCLE","SCOOTER","MOTORCYCLE","FERRY","SUBMARINE","CANOE","SAILBOAT","YACHT","ROCKET","BALLOON","TRACTOR","AMBULANCE","SKATEBOARD","CARRIAGE","GONDOLA","LIMOUSINE","MINIVAN","TROLLEY","GLIDER"]],["Famous Landmarks",["EIFFEL","PYRAMID","COLOSSEUM","PARTHENON","STONEHENGE","ACROPOLIS","ALCATRAZ","NIAGARA","EVEREST","SAHARA","AMAZON","SERENGETI","VESUVIUS","BROOKLYN","PETRA","ANGKOR","KREMLIN","LOUVRE","VERSAILLES","BASTILLE","ALHAMBRA","UFFIZI","POMPEII"]],["Board Game Night",["CHESS","CHECKERS","MONOPOLY","SCRABBLE","BACKGAMMON","DOMINOES","DICE","CARDS","POKER","BRIDGE","RUMMY","BINGO","CLUE","RISK","SORRY","LUDO","MAHJONG","DARTS","PUZZLE","TRIVIA","CHARADES","JENGA","PAWN","KNIGHT","BISHOP","ROOK","QUEEN"]],["Creepy Crawlies",["SPIDER","BEETLE","BUTTERFLY","MOTH","DRAGONFLY","GRASSHOPPER","CRICKET","CICADA","LADYBUG","MANTIS","CATERPILLAR","WASP","HORNET","BEE","ANT","TERMITE","FLEA","TICK","SCORPION","CENTIPEDE","MILLIPEDE","WORM","SNAIL","SLUG","FIREFLY","MOSQUITO","COCKROACH","LOCUST"]],["Winter Wonderland",["SNOWMAN","SLED","SKIS","SKATES","MITTENS","SCARF","PARKA","BOOTS","COCOA","FIREPLACE","ICICLE","BLIZZARD","SNOWFLAKE","IGLOO","FROST","GLACIER","TOBOGGAN","BEANIE","CAROL","WREATH","LANTERN","HIBERNATE","SLEIGH","FLURRY","SNOWDRIFT","CHILL","SNOWBALL"]],["Healthy Habits",["SLEEP","EXERCISE","WATER","VEGETABLE","PROTEIN","FIBER","VITAMIN","CALCIUM","STRETCH","YOGA","JOGGING","WALKING","SWIMMING","BREATHE","MEDITATE","HYDRATE","BALANCE","ENERGY","MUSCLE","HEART","LUNGS","BONES","POSTURE","RELAX","NUTRITION","DIET","SALAD","FRUIT"]],["Ancient Worlds",["PHARAOH","PYRAMID","SPHINX","TEMPLE","GLADIATOR","EMPEROR","SENATE","LEGION","CHARIOT","SCROLL","PAPYRUS","HIEROGLYPH","MUMMY","TOMB","ORACLE","ODYSSEY","SPARTA","ATHENS","BABYLON","PERSIA","VIKING","SAMURAI","ARMOR","CATAPULT","AQUEDUCT","MOSAIC","AMPHORA","ARCHAEOLOGY"]]];

  const WS_DIR = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  const WS_D = {
    easy: { n: 10, k: 8, d: [0, 1, 2], t: 'Easy', m: 8 },
    med: { n: 12, k: 10, d: [0, 1, 2, 3], t: 'Medium', m: 12 },
    hard: { n: 15, k: 14, d: [0, 1, 2, 3, 4, 5, 6, 7], t: 'Hard', m: 15 }
  };
  const WS_COL = ['#ffd84d', '#8ee0a1', '#8ecbff', '#ffa6c1', '#c3a6ff', '#ffb27a', '#7fe3d6', '#d6e26f', '#f2a0ff', '#a3b8ff', '#ff9d9d', '#9fe870', '#ffc766', '#85d0e6'];

  function wsCount(g, n, w) {
    const seen = new Set();
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (g[r * n + c] !== w[0]) continue;
      for (const [dr, dc] of WS_DIR) {
        const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
        if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
        let ok = true;
        for (let i = 1; i < w.length; i++) if (g[(r + dr * i) * n + c + dc * i] !== w[i]) { ok = false; break; }
        if (ok) {
          const cells = [];
          for (let i = 0; i < w.length; i++) cells.push((r + dr * i) * n + c + dc * i);
          seen.add(cells.sort((a, b) => a - b).join(','));
        }
      }
    }
    return seen.size;
  }

  function wsMake(seed, ti, diff) {
    const R = mul(seed), D = WS_D[diff], n = D.n, T = WS_T[ti], pool = T[1].filter(w => w.length >= 3 && w.length <= D.m);
    for (let tries = 0; tries < 300; tries++) {
      const k = tries < 150 ? D.k : Math.max(5, D.k - 3), ws = [];
      for (const w of shuf(pool.slice(), R)) {
        if (ws.length >= k) break;
        const rv = [...w].reverse().join('');
        if (ws.some(x => x.includes(w) || x.includes(rv) || w.includes(x) || rv.includes(x))) continue;
        ws.push(w);
      }
      if (ws.length < 5) continue;
      const g = Array(n * n).fill(''), put = [];
      let fail = false;
      for (const w of ws.slice().sort((a, b) => b.length - a.length)) {
        let done = false;
        for (let a = 0; a < 500 && !done; a++) {
          const d = D.d[Math.floor(R() * D.d.length)], dr = WS_DIR[d][0], dc = WS_DIR[d][1];
          const r0 = Math.floor(R() * n), c0 = Math.floor(R() * n), r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
          if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
          let good = true;
          for (let i = 0; i < w.length; i++) { const v = g[(r0 + dr * i) * n + c0 + dc * i]; if (v && v !== w[i]) { good = false; break; } }
          if (!good) continue;
          for (let i = 0; i < w.length; i++) g[(r0 + dr * i) * n + c0 + dc * i] = w[i];
          put.push({ w, r: r0, c: c0, d }); done = true;
        }
        if (!done) { fail = true; break; }
      }
      if (fail) continue;
      const bag = ws.join('') + 'AEIOURSTLNABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (let f = 0; f < 30; f++) {
        const gg = g.map(ch => ch || bag[Math.floor(R() * bag.length)]);
        if (ws.every(w => wsCount(gg, n, w) === 1)) {
          put.sort((a, b) => a.w < b.w ? -1 : 1);
          return { name: T[0], n, g: gg, put, diff };
        }
      }
    }
    return null;
  }
  function wsBuild(day, diff) {
    const di = ['easy', 'med', 'hard'].indexOf(diff), ti = dIdx(day, WS_T.length, di * 9);
    for (let s = day * 31 + di * 7 + 1, i = 0; i < 400; i++, s += 1013) { const p = wsMake(s, ti, diff); if (p) return p; }
    return wsMake(7, 0, diff);
  }

  Ameplay.register({
    id: 'word-search',
    title: 'Word Search',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' pts',
    width: 760,
    blurb: 'Drag across the letters to find every hidden word. A new themed grid every day, plus an archive.',
    help: 'Drag from the first to the last letter of a word, in any direction · found words are struck off the list · <kbd>H</kbd> or the Hint button flashes a first letter',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="50" height="50" rx="9"/><rect x="13" y="17" width="38" height="13" rx="6.5" fill="currentColor" opacity=".22"/><path d="M19 24h.01M27 24h.01M35 24h.01M43 24h.01M19 38h.01M27 38h.01M35 38h.01M43 38h.01M19 46h.01M27 46h.01M35 46h.01M43 46h.01" stroke-width="4"/></svg>',
    css: baseCss('word-search') + `
.gm-word-search .ws-bar{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;width:100%}
.gm-word-search .ws-tm{min-width:52px;font:800 20px/1 ${FONT};font-variant-numeric:tabular-nums;letter-spacing:.02em}
.gm-word-search .ws-theme{margin:0;font:800 20px/1.1 ${FONT};letter-spacing:-.01em;text-align:center}
.gm-word-search .ws-main{display:flex;align-items:flex-start;justify-content:center;gap:22px;width:100%}
.gm-word-search .ws-board{position:relative;flex:0 1 auto;width:min(100%,540px,max(260px,calc(100dvh - 400px)));aspect-ratio:1;touch-action:none;cursor:pointer;border-radius:14px;background:#f6f7f8;border:1px solid #e1e3e6;padding:6px;box-sizing:border-box;container-type:inline-size}
.gm-word-search .ws-grid{position:absolute;inset:6px;display:grid;z-index:2;pointer-events:none}
.gm-word-search .ws-c{display:grid;place-items:center;font:700 clamp(12px,4.6cqw,26px)/1 ${FONT};color:#1a1b1c;text-transform:uppercase}
.gm-word-search .ws-c.hint{animation:gmWsHint .5s ease-in-out 5;color:#fff;background:#121213;border-radius:50%}
.gm-word-search .ws-hl{position:absolute;inset:6px;z-index:1;pointer-events:none}
.gm-word-search .ws-cap{position:absolute;border-radius:999px;transform-origin:var(--o) 50%;mix-blend-mode:multiply}
.gm-word-search .ws-cap.fnd{animation:gmWsFound .45s ease-out}
.gm-word-search .ws-cap.sel{background:rgba(255,200,0,.5)!important;outline:2px solid rgba(214,160,0,.9);outline-offset:-2px}
.gm-word-search .ws-cap.bad{animation:gmWsBad .35s forwards}
.gm-word-search .ws-words{flex:0 0 190px;list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr;gap:5px}
.gm-word-search .ws-words li{display:flex;align-items:center;gap:8px;padding:5px 10px;border-radius:8px;background:#f0f1f2;font:700 13.5px/1.1 ${FONT};letter-spacing:.04em;text-transform:uppercase;transition:background .2s,color .2s}
.gm-word-search .ws-words li i{flex:none;width:10px;height:10px;border-radius:50%;background:#c9ccd0}
.gm-word-search .ws-words li.on{color:#8a8d90;text-decoration:line-through;text-decoration-thickness:2px}
.gm-word-search .ws-ctl{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
@media (max-width:700px){.gm-word-search .ws-main{flex-direction:column;align-items:center;gap:10px}.gm-word-search .ws-words{flex:none;width:100%;grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}.gm-word-search .ws-board{width:min(100%,540px,max(280px,calc(100dvh - 470px)))}.gm-word-search .ws-words li{padding:4px 8px;font-size:12px}}
@keyframes gmWsHint{50%{transform:scale(1.35)}}
@keyframes gmWsFound{0%{opacity:.2;transform:scaleX(.4)}100%{opacity:1;transform:scaleX(1)}}
@keyframes gmWsBad{to{opacity:0}}
`,
    _t: { wsMake, wsBuild, wsCount, WS_T, WS_D },
    mount(root, api) {
      const N = nav(api, root, { open: () => begin(), stats: showStats });
      const S = N.S, selD = { diff: WS_D[S.diff] ? S.diff : 'med' };
      root.append(N.el);
      root.insertAdjacentHTML('beforeend', `<div class="ws-bar"><span class="ws-df"></span><span class="ws-tm">0:00</span><button type="button" class="pill ws-hint">Hint</button></div><h3 class="ws-theme"></h3>
        <div class="ws-main"><div class="ws-board"><div class="ws-hl"></div><div class="ws-grid"></div></div><ul class="ws-words"></ul></div>
        <div class="ws-ctl"><button type="button" class="pill dark ws-share" hidden>Share</button></div>`);
      const dfBar = segBar([['diff', [['easy', 'Easy'], ['med', 'Medium'], ['hard', 'Hard']]]], selD, () => { S.diff = selD.diff; begin(); });
      root.querySelector('.ws-df').replaceWith(dfBar);
      const board = root.querySelector('.ws-board'), grid = root.querySelector('.ws-grid'), hl = root.querySelector('.ws-hl'), list = root.querySelector('.ws-words');
      const tm = root.querySelector('.ws-tm'), theme = root.querySelector('.ws-theme'), hintB = root.querySelector('.ws-hint'), shareB = root.querySelector('.ws-share');
      let P, Pr, P0 = null, cells = [], caps = {}, items = {}, started = false, over = false, dragging = null, selCap = null, tickT = 0, lastShown = -1, gen = 0;

      function capsule(r0, c0, r1, c1, n) {
        const T = 0.82, dr = r1 - r0, dc = c1 - c0, len = Math.hypot(dr, dc), ang = Math.atan2(dr, dc) * 180 / Math.PI;
        const el = document.createElement('div');
        el.className = 'ws-cap';
        const u = 100 / n;
        el.style.cssText = `left:${(c0 + .5 - T / 2) * u}%;top:${(r0 + .5 - T / 2) * u}%;width:${(len + T) * u}%;height:${T * u}%;--o:${T / 2 / (len + T) * 100}%;transform:rotate(${ang}deg)`;
        return el;
      }
      function setTime() {
        const s = Math.floor(P0.t);
        if (s !== lastShown) { lastShown = s; tm.textContent = mmss(s); }
      }
      function info() {
        N.info(`${P0.f.length}/${Pr.put.length} found`);
        api.score(`${P0.f.length}/${Pr.put.length}`);
      }
      function begin() {
        gen++;
        const day = N.day(), key = 'd' + day + selD.diff;
        P0 = N.prog(key);
        if (!Array.isArray(P0.f)) P0.f = [];
        if (typeof P0.t !== 'number') P0.t = 0;
        P0.h = P0.h | 0;
        Pr = wsBuild(day, selD.diff);
        if (P0.f.some(i => i >= Pr.put.length)) { P0.f = []; P0.t = 0; P0.done = false; }
        over = !!P0.done; started = P0.t > 0 && !over; dragging = null; selCap = null; lastShown = -1;
        const n = Pr.n;
        grid.style.gridTemplateColumns = `repeat(${n},1fr)`;
        grid.style.gridTemplateRows = `repeat(${n},1fr)`;
        grid.innerHTML = Pr.g.map(ch => `<div class="ws-c">${ch}</div>`).join('');
        cells = [...grid.children];
        hl.innerHTML = '';
        caps = {};
        theme.textContent = Pr.name;
        list.innerHTML = Pr.put.map((p, i) => `<li data-i="${i}"><i></i><span>${p.w}</span></li>`).join('');
        items = {};
        [...list.children].forEach((li, i) => { items[i] = li; });
        P0.f.forEach(i => markFound(i, false));
        hintB.disabled = over;
        shareB.hidden = !over;
        setTime(); info(); N.persist();
      }
      function markFound(i, anim) {
        const p = Pr.put[i], d = WS_DIR[p.d], k = p.w.length - 1;
        const el = capsule(p.r, p.c, p.r + d[0] * k, p.c + d[1] * k, Pr.n);
        const col = WS_COL[i % WS_COL.length];
        el.style.background = col;
        if (anim) el.classList.add('fnd');
        hl.append(el);
        caps[i] = el;
        items[i].classList.add('on');
        items[i].querySelector('i').style.background = col;
      }
      function cellAt(e, clamp) {
        const rc = board.getBoundingClientRect(), pad = 6, s = (rc.width - pad * 2) / Pr.n;
        const fx = (e.clientX - rc.left - pad) / s, fy = (e.clientY - rc.top - pad) / s;
        return { fx, fy, r: Math.floor(fy), c: Math.floor(fx) };
      }
      function pathTo(e) {
        const q = cellAt(e), n = Pr.n, a = dragging;
        const vx = q.fx - (a.c + .5), vy = q.fy - (a.r + .5);
        if (Math.hypot(vx, vy) < .55) return { r: a.r, c: a.c, steps: 0, d: null };
        const ang = Math.round(Math.atan2(vy, vx) / (Math.PI / 4));
        const dc = Math.round(Math.cos(ang * Math.PI / 4)), dr = Math.round(Math.sin(ang * Math.PI / 4));
        const proj = (vx * dc + vy * dr) / (dc * dc + dr * dr);
        let steps = Math.max(0, Math.round(proj));
        while (steps > 0) {
          const er = a.r + dr * steps, ec = a.c + dc * steps;
          if (er >= 0 && er < n && ec >= 0 && ec < n) break;
          steps--;
        }
        return { r: a.r + dr * steps, c: a.c + dc * steps, steps, d: [dr, dc] };
      }
      function drawSel(p) {
        if (selCap) selCap.remove();
        selCap = capsule(dragging.r, dragging.c, p.r, p.c, Pr.n);
        selCap.classList.add('sel');
        hl.append(selCap);
      }
      function finish(p) {
        const n = Pr.n, a = dragging;
        dragging = null;
        const cap = selCap; selCap = null;
        const bad = () => { if (cap) { cap.classList.add('bad'); cap.addEventListener('animationend', () => cap.remove()); } };
        if (p.steps < 2) return bad();
        let s = '';
        for (let i = 0; i <= p.steps; i++) s += Pr.g[(a.r + p.d[0] * i) * n + a.c + p.d[1] * i];
        const rs = [...s].reverse().join('');
        const i = Pr.put.findIndex((x, ix) => !P0.f.includes(ix) && (x.w === s || x.w === rs));
        if (i < 0) { api.sfx('tick'); return bad(); }
        if (cap) cap.remove();
        P0.f.push(i);
        markFound(i, true);
        api.sfx('good');
        popText(root, items[i], '+' + Pr.put[i].w.length);
        info();
        if (P0.f.length === Pr.put.length) win(); else N.persist();
      }
      function win() {
        over = true; P0.done = true;
        const D = WS_D[selD.diff], k = Pr.put.length, t = P0.t;
        const pts = Math.round(k * 100 * (1 + Math.max(0, 1 - t / (k * 20)))) - P0.h * 25;
        P0.sc = Math.max(50, pts);
        const st = N.S.st;
        addRes(st, true, N.day(), N.today);
        if (!st.b[selD.diff] || t < st.b[selD.diff]) st.b[selD.diff] = Math.round(t);
        N.persist();
        hintB.disabled = true; shareB.hidden = false;
        const best = api.submit(P0.sc), my = gen;
        api.sfx('win');
        confetti(root, api);
        info();
        api.timeout(() => {
          if (my !== gen) return;
          api.overlay({
            kicker: best ? 'New best!' : 'Puzzle solved',
            title: `${Pr.name} · ${D.t}`,
            text: `Found all ${k} words in ${mmss(t)}${P0.h ? ` with ${P0.h} hint${P0.h > 1 ? 's' : ''}` : ''}.`,
            stats: [['Score', P0.sc], ['Time', mmss(t)], ['Streak', curStreak(st, N.today)], ['Best', mmss(st.b[selD.diff])]],
            button: 'Share result', onAction: share, secondary: 'Close'
          });
        }, 1100);
      }
      function share() {
        const D = WS_D[selD.diff], k = Pr.put.length;
        copy(api, `Word Search · ${Pr.name} · ${D.t}\n${dateLbl(N.day(), true)}\nFound ${k}/${k} in ${mmss(P0.t)}${P0.h ? ` · ${P0.h} hint${P0.h > 1 ? 's' : ''}` : ''}\nScore ${P0.sc}`);
      }
      function showStats() {
        const st = N.S.st;
        statsOv(api, N, [['Best ' + WS_D[selD.diff].t, st.b[selD.diff] ? mmss(st.b[selD.diff]) : '—']]);
      }
      function hint() {
        if (over || api.paused) return;
        const left = Pr.put.map((p, i) => i).filter(i => !P0.f.includes(i));
        if (!left.length) return;
        const p = Pr.put[left[Math.floor(Math.random() * left.length)]], c = cells[p.r * Pr.n + p.c];
        started = true; P0.h++; P0.t += 10;
        c.classList.add('hint');
        api.timeout(() => c.classList.remove('hint'), 2600);
        api.toast('Hint: one word starts at the highlighted letter · +10s');
        api.sfx('pop');
        N.persist();
      }

      board.addEventListener('pointerdown', e => {
        if (e.button || over || api.paused || dragging) return;
        const q = cellAt(e);
        if (q.r < 0 || q.c < 0 || q.r >= Pr.n || q.c >= Pr.n) return;
        e.preventDefault();
        try { board.setPointerCapture(e.pointerId); } catch (x) {}
        dragging = { r: q.r, c: q.c, id: e.pointerId };
        started = true;
        drawSel({ r: q.r, c: q.c });
      });
      board.addEventListener('pointermove', e => {
        if (!dragging || e.pointerId !== dragging.id) return;
        drawSel(pathTo(e));
      });
      const end = e => {
        if (!dragging || e.pointerId !== dragging.id) return;
        const p = e.type === 'pointercancel' ? { steps: 0 } : pathTo(e);
        finish(p);
      };
      board.addEventListener('pointerup', end);
      board.addEventListener('pointercancel', end);
      tap(hintB.parentNode, '.ws-hint', hint);
      tap(shareB.parentNode, '.ws-share', share);
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || blocked(api)) return;
        if (e.key === 'h' || e.key === 'H') hint();
      });
      api.loop(dt => {
        if (!started || over || !P0) return;
        P0.t += dt; tickT += dt;
        setTime();
        if (tickT > 5) { tickT = 0; N.persist(); }
      });
      begin();
    }
  });
})();
