
(() => {
  'use strict';
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const HM = {
    Animals: 'ELEPHANT,GIRAFFE,KANGAROO,PENGUIN,DOLPHIN,CHEETAH,OCTOPUS,BUTTERFLY,CROCODILE,HEDGEHOG,SQUIRREL,FLAMINGO,GORILLA,RHINOCEROS,HIPPOPOTAMUS,ZEBRA,TORTOISE,PEACOCK,LOBSTER,JELLYFISH,PORCUPINE,ARMADILLO,CHAMELEON,KOALA,PANDA,RACCOON,BEAVER,OSTRICH,PELICAN,WALRUS,MEERKAT,LEOPARD,HAMSTER,RABBIT,CAMEL,BUFFALO,SEAHORSE,SALAMANDER,GRASSHOPPER,POLAR BEAR,SEA TURTLE,GOLDFISH,WOODPECKER,ALLIGATOR,ANTELOPE,CATERPILLAR',
    Food: 'SPAGHETTI,PANCAKE,CHOCOLATE,PINEAPPLE,AVOCADO,BROCCOLI,SANDWICH,STRAWBERRY,BLUEBERRY,WATERMELON,CUCUMBER,MUSHROOM,PRETZEL,BURRITO,LASAGNA,OMELETTE,CROISSANT,CINNAMON,PUMPKIN,CARROT,NOODLES,DUMPLING,MUFFIN,WAFFLE,YOGURT,CHEESECAKE,MEATBALL,PEANUT BUTTER,FRENCH FRIES,ICE CREAM,HOT DOG,GARLIC BREAD,APPLE PIE,FRUIT SALAD,TOMATO SOUP,CUPCAKE,BAGEL,MANGO,COCONUT,RASPBERRY,GRAPEFRUIT,ZUCCHINI,CAULIFLOWER,ASPARAGUS,SPINACH,LEMONADE,CARAMEL,VANILLA,OATMEAL,MACARONI',
    Sports: 'BASKETBALL,FOOTBALL,BASEBALL,VOLLEYBALL,BADMINTON,TENNIS,SWIMMING,CYCLING,GYMNASTICS,ARCHERY,FENCING,ROWING,SURFING,SKATEBOARDING,SNOWBOARDING,MARATHON,BOXING,WRESTLING,KARATE,CRICKET,RUGBY,HOCKEY,GOLF,BOWLING,SAILING,TABLE TENNIS,ICE SKATING,HIGH JUMP,LONG JUMP,POLE VAULT,JAVELIN,TRIATHLON,HANDBALL,WATER POLO,ROCK CLIMBING,DIVING,SKIING,LACROSSE,SOFTBALL,KAYAKING',
    Countries: 'BRAZIL,CANADA,AUSTRALIA,ARGENTINA,MEXICO,JAPAN,CHINA,INDIA,EGYPT,KENYA,NIGERIA,MOROCCO,PORTUGAL,SPAIN,FRANCE,GERMANY,ITALY,GREECE,NORWAY,SWEDEN,FINLAND,DENMARK,ICELAND,IRELAND,POLAND,AUSTRIA,SWITZERLAND,BELGIUM,NETHERLANDS,THAILAND,VIETNAM,INDONESIA,PHILIPPINES,MALAYSIA,SINGAPORE,NEW ZEALAND,SOUTH AFRICA,CHILE,PERU,COLOMBIA,CUBA,JAMAICA,MONACO,CROATIA,HUNGARY,ETHIOPIA,MADAGASCAR,MONGOLIA,NEPAL',
    Movies: 'POPCORN,CINEMA,DIRECTOR,SCREENPLAY,BLOCKBUSTER,SEQUEL,TRAILER,PREMIERE,SOUNDTRACK,CAMERA,CLOSE UP,SPECIAL EFFECTS,STUNT DOUBLE,RED CARPET,MOVIE STAR,COMEDY,THRILLER,ANIMATION,DOCUMENTARY,WESTERN,MUSICAL,HORROR,ROMANCE,SCIENCE FICTION,CARTOON,SUPERHERO,VILLAIN,PLOT TWIST,HAPPY ENDING,OPENING NIGHT,BOX OFFICE,TICKET,AUDIENCE,PRODUCER,CASTING,REHEARSAL,SUBTITLES,CREDITS,FILM CREW,SPOTLIGHT',
    Science: 'ATOM,MOLECULE,GRAVITY,ELECTRON,PROTON,NEUTRON,MAGNET,TELESCOPE,MICROSCOPE,LABORATORY,EXPERIMENT,HYPOTHESIS,PHOTOSYNTHESIS,EVOLUTION,OXYGEN,HYDROGEN,CARBON,NITROGEN,ENERGY,FRICTION,VELOCITY,GALAXY,PLANET,ASTEROID,COMET,ECLIPSE,BACTERIA,GENETICS,CHEMISTRY,PHYSICS,BIOLOGY,THERMOMETER,BATTERY,CIRCUIT,ELECTRICITY,FOSSIL,SKELETON,ORBIT,SOLAR SYSTEM,BLACK HOLE,PERIODIC TABLE',
    Jobs: 'ASTRONAUT,FIREFIGHTER,TEACHER,DOCTOR,NURSE,DENTIST,PILOT,CHEF,BAKER,FARMER,CARPENTER,PLUMBER,ELECTRICIAN,MECHANIC,ARCHITECT,ENGINEER,SCIENTIST,LIBRARIAN,JOURNALIST,PHOTOGRAPHER,MUSICIAN,PAINTER,LAWYER,JUDGE,POLICE OFFICER,VETERINARIAN,PHARMACIST,ACCOUNTANT,CASHIER,GARDENER,LIFEGUARD,TAILOR,BUTCHER,FLORIST,PROGRAMMER,ASTRONOMER,ZOOKEEPER',
    'At home': 'REFRIGERATOR,TOOTHBRUSH,PILLOW,BLANKET,CURTAINS,BOOKSHELF,WARDROBE,MICROWAVE,DISHWASHER,KETTLE,TOASTER,SOFA,CARPET,MIRROR,LAMP,CANDLE,UMBRELLA,SCISSORS,BATHTUB,SHOWER,STAIRCASE,DOORBELL,WINDOW,CHIMNEY,FIREPLACE,CUPBOARD,FRYING PAN,ALARM CLOCK,WASHING MACHINE,VACUUM CLEANER,COAT HANGER,LIGHT BULB,TELEVISION,REMOTE CONTROL,LAUNDRY BASKET',
    Nature: 'MOUNTAIN,WATERFALL,RAINBOW,THUNDERSTORM,HURRICANE,TORNADO,GLACIER,DESERT,RAINFOREST,VOLCANO,CANYON,MEADOW,ISLAND,OCEAN,RIVER,LAGOON,CAVE,CLIFF,WILDFLOWER,SUNFLOWER,OAK TREE,PINE CONE,SNOWFLAKE,AVALANCHE,SUNSET,SUNRISE,MOONLIGHT,BREEZE,BLIZZARD,PEBBLE,CORAL REEF,SAND DUNE,NORTHERN LIGHTS,LIGHTNING,FOREST,SWAMP,VALLEY',
    Music: 'GUITAR,PIANO,VIOLIN,TRUMPET,SAXOPHONE,DRUMS,FLUTE,CLARINET,HARMONICA,ACCORDION,CELLO,XYLOPHONE,TAMBOURINE,UKULELE,HARP,TROMBONE,ORCHESTRA,CONDUCTOR,MELODY,RHYTHM,HARMONY,CONCERT,MICROPHONE,HEADPHONES,CHOIR,LULLABY,KEYBOARD,BANJO,BAGPIPES,TUBA,OBOE,SYMPHONY,METRONOME',
    Transport: 'BICYCLE,MOTORCYCLE,HELICOPTER,SUBMARINE,SAILBOAT,TRACTOR,AMBULANCE,FIRE ENGINE,SCOOTER,TRAIN,TRAM,CANOE,HOT AIR BALLOON,SPACESHIP,ROCKET,TAXI,FERRY,CABLE CAR,BULLDOZER,LIMOUSINE,CARAVAN,MINIBUS,YACHT,GONDOLA'
  };
  const HM_CATS = Object.keys(HM);
  const HM_LIST = HM_CATS.map(c => HM[c].split(','));
  const HM_MAX = 7;
  const HM_SVG = `<svg class="hm-art" viewBox="0 0 220 240" aria-hidden="true">
    <g class="hm-gal">
      <path pathLength="1" d="M18 222C60 218 120 224 202 219"/>
      <path pathLength="1" d="M58 222C55 160 60 90 56 26"/>
      <path pathLength="1" d="M48 28C90 24 130 30 164 26"/>
      <path pathLength="1" d="M57 72C72 56 84 44 98 29"/>
    </g>
    <g class="hm-fig">
      <path pathLength="1" d="M150 27C152 40 148 50 150 60"/>
      <path pathLength="1" d="M150 60C163 59 171 70 170 81C169 93 160 101 149 100C137 99 130 90 130 79C131 68 139 60 152 61"/>
      <path pathLength="1" d="M150 100C152 120 148 140 151 158"/>
      <path pathLength="1" d="M150 116C140 124 132 132 124 142"/>
      <path pathLength="1" d="M150 116C160 123 168 131 177 140"/>
      <path pathLength="1" d="M151 158C144 172 138 186 130 202"/>
      <path pathLength="1" d="M151 158C158 172 164 186 172 202"/>
      <g class="hm-face"><circle cx="143" cy="77" r="2.6"/><circle cx="157" cy="77" r="2.6"/><circle class="hm-cheek" cx="138.5" cy="86" r="3.4"/><circle class="hm-cheek" cx="161.5" cy="86" r="3.4"/><path class="hm-mouth" d="M142 87Q150 94 158 87"/></g>
    </g>
  </svg>`;
  const MOUTH = { happy: 'M142 87Q150 94 158 87', calm: 'M143 89Q150 91 157 89', worried: 'M143 91Q150 85 157 91', joy: 'M141 85Q150 98 159 85' };

  Ameplay.register({
    id: 'hangman',
    title: 'Hangman',
    category: 'Quiz',
    better: 'high',
    format: v => v + ' streak',
    width: 760,
    blurb: 'Guess the hidden word letter by letter before the drawing is done.',
    help: 'Type letters or tap the keyboard · <kbd>?</kbd> hint (costs a try) · <kbd>Enter</kbd> next word',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 56h28M16 56V8h26v8"/><path d="M16 18l8-10" opacity=".3"/><circle cx="42" cy="22" r="6"/><path d="M42 28v13M42 32l-7 6M42 32l7 6M42 41l-6 10M42 41l6 10"/><path d="M48 58h10" opacity=".3"/></svg>',
    css: `
.gm-hangman{gap:14px;justify-content:flex-start}
.gm-hangman .hm-top{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px;width:100%}
.gm-hangman .hm-chip{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px;border-radius:999px;background:#fff4d1;color:#8a5a00;font:900 14px/1 var(--sans);letter-spacing:.01em}
.gm-hangman .hm-chip span{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;opacity:.7}
.gm-hangman .hm-sel{height:38px;padding:0 12px;font-size:14px;border-radius:999px;cursor:pointer}
.gm-hangman .hm-lives{display:flex;align-items:center;gap:5px;height:38px;padding:0 14px;border-radius:999px;background:var(--sunk)}
.gm-hangman .hm-lives i{width:10px;height:10px;border-radius:50%;background:var(--good)}
.gm-hangman .hm-lives i.gone{background:var(--line-2);animation:gmHmLose .4s var(--ease)}
.gm-hangman .hm-lives b{margin-left:6px;font:900 13px/1 var(--sans);color:var(--ink-2);font-variant-numeric:tabular-nums}
.gm-hangman .hm-main{display:flex;align-items:center;justify-content:center;gap:18px 30px;width:100%;flex-wrap:wrap}
.gm-hangman .hm-paper{position:relative;width:min(250px,58vw);aspect-ratio:220/240;border-radius:20px;background:#fffdf5 repeating-linear-gradient(0deg,transparent 0 23px,rgba(80,120,200,.12) 23px 24px);border:1px solid #efe6cf;box-shadow:0 14px 30px -18px rgba(120,90,20,.5),inset 0 0 0 6px #fffdf5}
.gm-hangman .hm-paper::before{content:"";position:absolute;left:26px;top:0;bottom:0;width:2px;background:rgba(239,79,79,.25)}
.gm-hangman .hm-art{position:relative;width:100%;height:100%;display:block}
.gm-hangman .hm-art path{fill:none;stroke:#2b2840;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:1;opacity:0;transition:stroke-dashoffset .55s cubic-bezier(.5,.1,.3,1)}
.gm-hangman .hm-art .hm-gal path{stroke:#7a5230;stroke-width:6}
.gm-hangman .hm-art path.on{stroke-dashoffset:0;opacity:1}
.gm-hangman .hm-art.reset path,.gm-hangman .hm-art.reset .hm-face{transition:none!important}
.gm-hangman .hm-face{opacity:0;transition:opacity .3s .35s}
.gm-hangman .hm-face.on{opacity:1}
.gm-hangman .hm-face circle{fill:#2b2840;stroke:none}
.gm-hangman .hm-face .hm-cheek{fill:#ff8fa3;opacity:.55}
.gm-hangman .hm-face .hm-mouth{stroke-width:3.2;opacity:1;stroke-dasharray:none;stroke-dashoffset:0;transition:none}
.gm-hangman .hm-fig.jump{animation:gmHmJump .6s var(--spring) 2;transform-box:fill-box;transform-origin:50% 100%}
.gm-hangman .hm-paper.shake{animation:gmHmShake .38s var(--ease)}
.gm-hangman .hm-side{display:flex;flex-direction:column;align-items:center;gap:16px;flex:1 1 300px;max-width:440px;min-width:0}
.gm-hangman .hm-word{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 22px;width:100%}
.gm-hangman .hm-w{display:flex;gap:6px}
.gm-hangman .hm-t{width:var(--tw,36px);height:calc(var(--tw,36px) * 1.3);display:grid;place-items:center;border-bottom:4px solid #2b2840;border-radius:2px;font:900 calc(var(--tw,36px) * .78)/1 var(--sans);color:var(--ink)}
.gm-hangman .hm-t i{font-style:normal;transform:scale(0)}
.gm-hangman .hm-t.on i{transform:none;animation:gmHmPop .4s var(--spring)}
.gm-hangman .hm-t.on{border-color:var(--accent)}
.gm-hangman .hm-t.miss i{color:var(--bad)}
.gm-hangman .hm-t.miss{border-color:var(--bad)}
.gm-hangman .hm-t.win{animation:gmHmHop .55s var(--spring) both}
.gm-hangman .hm-kb{display:flex;flex-direction:column;gap:7px;width:min(560px,100%)}
.gm-hangman .hm-kr{display:flex;justify-content:center;gap:5px}
.gm-hangman .hm-kb button{flex:1 1 0;min-width:0;max-width:48px;height:50px;padding:0;border:0;border-radius:11px;background:#fff;box-shadow:inset 0 0 0 2px var(--line),0 3px 0 var(--line);color:var(--ink);font:900 17px/1 var(--sans);cursor:pointer;touch-action:manipulation}
.gm-hangman .hm-kb button:active{transform:translateY(2px);box-shadow:inset 0 0 0 2px var(--line-2),0 1px 0 var(--line-2)}
.gm-hangman .hm-kb button.ok{background:var(--good);color:#fff;box-shadow:0 3px 0 #178a60;animation:gmHmPop .3s var(--spring)}
.gm-hangman .hm-kb button.no{background:var(--sunk);color:var(--soft);box-shadow:none;text-decoration:line-through;animation:gmHmPop .3s var(--spring)}
.gm-hangman .hm-kb button.hint{background:#ffca3a;color:#5a3f00;box-shadow:0 3px 0 #d9a514}
.gm-hangman .hm-hint{height:38px}
@media (pointer:coarse){.gm-hangman .hm-hint,.gm-hangman .hm-sel{height:40px}}
@media (hover:hover){.gm-hangman .hm-kb button:not(.ok):not(.no):hover{box-shadow:inset 0 0 0 2px var(--accent),0 3px 0 var(--line)}}
@media (max-width:520px){.gm-hangman .hm-kb button{height:46px;font-size:15px;border-radius:9px}.gm-hangman .hm-kr{gap:4px}.gm-hangman .hm-paper{width:min(200px,52vw)}}
@keyframes gmHmPop{0%{transform:scale(.4)}100%{transform:none}}
@keyframes gmHmHop{40%{transform:translateY(-12px)}70%{transform:translateY(2px)}}
@keyframes gmHmJump{40%{transform:translateY(-10px)}}
@keyframes gmHmShake{20%{transform:translateX(-6px) rotate(-1deg)}45%{transform:translateX(5px) rotate(1deg)}70%{transform:translateX(-3px)}}
@keyframes gmHmLose{0%{transform:scale(1.6);background:var(--bad)}}
`,
    mount(root, api) {
      const saved = api.load() || {};
      let streak = Math.max(0, saved.streak | 0), recent = Array.isArray(saved.recent) ? saved.recent : [];
      let cat = HM_CATS.includes(saved.cat) ? saved.cat : 'mix';
      root.innerHTML = `<div class="hm-top">
          <div class="hm-chip"><span>Category</span><b data-cat>—</b></div>
          <select class="g-input hm-sel" aria-label="Category"><option value="mix">All categories</option>${HM_CATS.map(c => `<option value="${c}">${c}</option>`).join('')}</select>
          <div class="hm-lives">${'<i></i>'.repeat(HM_MAX)}<b data-left></b></div>
          <button type="button" class="g-btn sm ghost hm-hint">Hint</button>
        </div>
        <div class="hm-main"><div class="hm-paper">${HM_SVG}</div>
          <div class="hm-side"><div class="hm-word"></div></div>
        </div>
        <div class="hm-kb">${['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map(r => `<div class="hm-kr">${[...r].map(k => `<button type="button" tabindex="-1" data-k="${k}">${k}</button>`).join('')}</div>`).join('')}</div>`;
      const $ = s => root.querySelector(s);
      const art = $('.hm-art'), paper = $('.hm-paper'), fig = $('.hm-fig'), face = $('.hm-face'), mouth = $('.hm-mouth');
      const gal = [...root.querySelectorAll('.hm-gal path')], parts = [...root.querySelectorAll('.hm-fig > path')];
      const dots = [...root.querySelectorAll('.hm-lives i')], leftEl = $('[data-left]'), catEl = $('[data-cat]');
      const wordEl = $('.hm-word'), sel = $('.hm-sel'), hintBtn = $('.hm-hint');
      const keys = {};
      root.querySelectorAll('[data-k]').forEach(b => { keys[b.dataset.k] = b; });
      sel.value = cat;
      let word = '', used = new Set(), miss = 0, playing = false, tiles = [];
      const persist = () => api.save({ streak, recent, cat });

      function lives() {
        dots.forEach((d, i) => d.classList.toggle('gone', i >= HM_MAX - miss));
        leftEl.textContent = HM_MAX - miss + ' left';
        hintBtn.disabled = !playing || HM_MAX - miss <= 1;
        mouth.setAttribute('d', miss <= 2 ? MOUTH.happy : miss <= 4 ? MOUTH.calm : MOUTH.worried);
      }
      function newWord() {
        const ci = cat === 'mix' ? Math.floor(Math.random() * HM_CATS.length) : HM_CATS.indexOf(cat);
        const list = HM_LIST[ci], pool = list.filter(w => !recent.includes(w));
        word = pick(pool.length ? pool : list);
        recent = recent.concat(word).slice(-80); persist();
        catEl.textContent = HM_CATS[ci];
        used = new Set(); miss = 0; playing = true;
        art.classList.add('reset');
        [...gal, ...parts].forEach(p => { p.classList.remove('on'); p.style.transitionDelay = ''; });
        face.classList.remove('on'); fig.classList.remove('jump');
        void art.getBoundingClientRect();
        art.classList.remove('reset');
        gal.forEach((p, i) => { p.style.transitionDelay = i * 120 + 'ms'; p.classList.add('on'); });
        Object.values(keys).forEach(b => { b.className = ''; });
        const words = word.split(' '), longest = Math.max(...words.map(w => w.length));
        const room = wordEl.clientWidth || 300;
        wordEl.style.setProperty('--tw', Math.max(18, Math.min(38, Math.floor((room - (longest - 1) * 6) / longest))) + 'px');
        wordEl.innerHTML = words.map(w => `<div class="hm-w">${[...w].map(ch => `<div class="hm-t" data-c="${ch}"><i>${ch}</i></div>`).join('')}</div>`).join('');
        tiles = [...wordEl.querySelectorAll('.hm-t')];
        lives(); api.score(streak);
      }
      function reveal(ch) {
        let n = 0;
        tiles.forEach(t => { if (t.dataset.c === ch) { t.classList.add('on'); n++; } });
        return n;
      }
      const solved = () => tiles.every(t => t.classList.contains('on'));
      function wrong() {
        miss++;
        const p = parts[miss - 1];
        p.style.transitionDelay = ''; p.classList.add('on');
        if (miss === 2) face.classList.add('on');
        restart(paper, 'shake');
        lives();
      }
      function guess(ch) {
        if (!playing || used.has(ch)) return;
        used.add(ch);
        const b = keys[ch];
        if (word.includes(ch)) {
          reveal(ch); b.className = 'ok'; api.sfx('good');
          if (solved()) win();
        } else {
          b.className = 'no'; api.sfx('bad'); wrong();
          if (miss >= HM_MAX) lose();
        }
      }
      function hint() {
        if (!playing || HM_MAX - miss <= 1) return;
        const left = [...new Set(tiles.filter(t => !t.classList.contains('on')).map(t => t.dataset.c))];
        if (!left.length) return;
        const ch = pick(left);
        used.add(ch); keys[ch].className = 'hint';
        reveal(ch); api.sfx('pop'); wrong();
        if (solved()) win();
      }
      function win() {
        playing = false; lives();
        streak++; persist(); api.score(streak);
        const isBest = api.submit(streak);
        api.sfx('win');
        mouth.setAttribute('d', MOUTH.joy);
        if (miss >= 2) restart(fig, 'jump');
        tiles.forEach((t, i) => { t.style.animationDelay = i * 45 + 'ms'; t.classList.add('win'); });
        api.timeout(() => api.overlay({
          kicker: isBest ? 'New best!' : 'Solved',
          title: word.toLowerCase().replace(/\b\w/g, m => m.toUpperCase()),
          text: miss ? `Solved with ${miss} miss${miss > 1 ? 'es' : ''}. Keep the streak going!` : 'Flawless. Not a single miss!',
          stats: [['Streak', streak], ['Best', api.best ?? '—']],
          button: 'Next word', onAction: newWord
        }), 1000);
      }
      function lose() {
        playing = false; lives();
        const lost = streak;
        streak = 0; persist(); api.score(0);
        api.sfx('lose');
        tiles.forEach(t => { if (!t.classList.contains('on')) t.classList.add('on', 'miss'); });
        api.timeout(() => api.overlay({
          kicker: 'Out of tries',
          title: word.toLowerCase().replace(/\b\w/g, m => m.toUpperCase()),
          text: lost ? `That was the word. Your streak of ${lost} ends here.` : 'That was the word. A fresh one is waiting.',
          stats: [['Streak', lost], ['Best', api.best ?? '—']],
          button: 'Play again', onAction: newWord
        }), 1200);
      }

      root.querySelector('.hm-kb').addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        e.preventDefault(); guess(b.dataset.k);
      });
      hintBtn.addEventListener('click', hint);
      sel.addEventListener('change', () => {
        cat = sel.value; persist(); sel.blur();
        if (playing && !used.size) newWord(); else if (playing) api.toast('New category from the next word');
      });
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || (e.target && e.target.tagName === 'SELECT')) return;
        if (e.key === '?') { hint(); return; }
        if (/^[a-z]$/i.test(e.key)) guess(e.key.toUpperCase());
      });

      lives();
      api.score(streak);
      api.overlay({
        kicker: 'Quiz', title: 'Hangman',
        text: `Guess the hidden word one letter at a time. ${HM_MAX} wrong guesses and the drawing is finished. A hint reveals a letter but costs a try.`,
        stats: streak ? [['Current streak', streak], ['Best', api.best ?? '—']] : null,
        button: 'Play', onAction: newWord
      });
    }
  });
})();

