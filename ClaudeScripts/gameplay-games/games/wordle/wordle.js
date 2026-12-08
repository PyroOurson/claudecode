
(() => {
  'use strict';
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const HUES = ['#ff5d73', '#ffbe0b', '#3a86ff', '#26b37a', '#a855f7', '#ff8a3d', '#4cc9f0'];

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
    return bar;
  }
  const kitCss = id => `
.gm-${id} .seg-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gm-${id} .seg{display:inline-flex;flex-wrap:wrap;justify-content:center;gap:2px;padding:4px;border-radius:999px;background:var(--sunk)}
.gm-${id} .seg button{height:34px;padding:0 15px;border:0;border-radius:999px;background:none;font:800 13.5px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap;touch-action:manipulation}
.gm-${id} .seg button:hover{color:var(--ink)}
.gm-${id} .seg button[aria-pressed="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(108,92,231,.55)}
.gm-${id} .mn{display:flex;flex-direction:column;align-items:center;gap:14px;width:min(580px,100%);margin:auto;padding:26px clamp(16px,3vw,28px);border-radius:24px;background:#fff;box-shadow:0 22px 44px -26px rgba(31,29,43,.55);text-align:center}
.gm-${id} .mn[hidden],.gm-${id} .gm-play[hidden]{display:none}
.gm-${id} .mn-k{margin:0;padding:5px 12px;border-radius:999px;background:var(--accent-soft);font-size:11.5px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
.gm-${id} .mn-t{margin:0;font:900 clamp(34px,5vw,46px)/1 var(--sans);letter-spacing:-.035em;color:var(--ink)}
.gm-${id} .mn-p{margin:0;max-width:30em;font-size:14.5px;font-weight:600;line-height:1.55;color:var(--ink-2)}
.gm-${id} .mn-b{margin:0;font-size:13px;font-weight:800;color:var(--muted)}
.gm-${id} .mn .g-btn{min-width:160px;height:52px;font-size:17px}
.gm-${id} .gm-fx{position:absolute;left:0;top:0;z-index:30;pointer-events:none}
.gm-${id} .gm-pop{position:absolute;z-index:6;pointer-events:none;font:900 26px/1 var(--sans);color:#fff;white-space:nowrap;-webkit-text-stroke:5px rgba(31,29,43,.25);paint-order:stroke fill;animation:gmQzPop .9s var(--ease) forwards}
@media (pointer:coarse){.gm-${id} .seg button{min-height:40px}}
@media (max-width:560px){.gm-${id} .mn{gap:10px;padding:18px 14px}}
@keyframes gmQzPop{0%{opacity:0;transform:translate(-50%,-20%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}60%{opacity:1}100%{opacity:0;transform:translate(-50%,-200%) scale(1)}}`;

  function confetti(root, api, n = 150) {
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

  function scoreGuess(guess, answer) {
    const res = Array(5).fill('absent'), left = {};
    for (let i = 0; i < 5; i++) {
      if (guess[i] === answer[i]) res[i] = 'correct';
      else left[answer[i]] = (left[answer[i]] || 0) + 1;
    }
    for (let i = 0; i < 5; i++) {
      if (res[i] !== 'correct' && left[guess[i]] > 0) { res[i] = 'present'; left[guess[i]]--; }
    }
    return res;
  }

  const ORD = ['1st', '2nd', '3rd', '4th', '5th'];
  function hardMiss(guess, hist) {
    for (const [p, res] of hist) {
      for (let i = 0; i < 5; i++) if (res[i] === 'correct' && guess[i] !== p[i]) return `${ORD[i]} letter must be ${p[i].toUpperCase()}`;
      const need = {};
      for (let i = 0; i < 5; i++) if (res[i] !== 'absent') need[p[i]] = (need[p[i]] || 0) + 1;
      for (const ch in need) {
        let n = 0;
        for (const x of guess) if (x === ch) n++;
        if (n < need[ch]) return `Guess must contain ${ch.toUpperCase()}` + (need[ch] > 1 ? ` ${need[ch]} times` : '');
      }
    }
    return '';
  }

  const WG_ANSWERS = 'abbey abort above abuse actor acute adapt adept admit adopt adore adult after again agent agile agree ahead alarm album alert alien align alike alive allow alone along alter amaze amber ample angel anger angle angry ankle apart apple apply apron arena argue arise armor aroma arrow aside asset audio audit avoid awake award aware awful bacon badge badly bagel baker basic basin batch beach beard beast begin being belly below bench berry birth black blade blame bland blank blast blaze bleak blend bless blind blink bliss block blond blood bloom blown bluff blunt blush board boast bonus boost booth bound brain brake brand brave bread break breed brick bride brief bring brisk broad broke brook broom brown brush build built bunch burst buyer cabin cable camel candy canoe cargo carry catch cause cedar chain chair chalk charm chart chase cheap check cheek cheer chess chest chief child chill choir chord chose civic civil claim clamp clash class clean clear clerk click cliff climb cling clock close cloth cloud clown coach coast cobra cocoa comet comic coral couch cough count court cover crack craft crane crash crawl crazy cream creek crisp cross crowd crown crude cruel crumb crush crust cubic curve cycle daily dairy daisy dance dealt death debut decay delay delta dense depth diary digit diner dirty ditch dizzy dodge doubt dough dozen draft drain drama drawn dream dress drift drill drink drive drove dwarf eager eagle early earth easel eaten eight elbow elder elect elite empty enemy enjoy enter entry equal error essay event every exact exist extra fable faint fairy faith false fancy fault feast fence ferry fever fiber field fifth fight final first flame flash fleet flesh flint float flock flood floor flour fluid flute focus foggy force forge forty found frame fresh front frost fruit fully funny gauge ghost giant given glass globe glory glove grace grade grain grand grape graph grass grave great greed green greet grief grill grind groan group grove guard guess guest guide habit happy harsh hatch heart heavy hedge hello hobby honey honor horse hotel house human humor hurry ideal image index inner input issue ivory jelly jewel joint jolly judge juice kayak knife knock known label labor large laser later laugh layer learn lemon level light limit linen liver local lodge logic loose lucky lunar lunch magic major maple march match mayor medal melon mercy merit metal meter might minor model money month moral motor mount mouse mouth movie music naive nerve never night noble noise north novel nurse ocean offer often olive onion opera orbit order other otter outer owner paint panel panic paper party pasta patch pause peace peach pearl pedal penny phase phone photo piano piece pilot pitch pixel pizza place plain plane plant plate plaza point polar porch pound power press price pride prime print prize proof proud pulse punch pupil puppy purse queen quest quick quiet quilt quite quote radio raise rally ranch range rapid raven reach react ready realm rebel refer relax reply rider ridge rifle right rigid rival river roast robin robot rocky rough round route royal rural salad sauce scale scarf scene scent scoop score scout screw shade shake shape share shark sharp sheep sheet shelf shell shift shine shirt shock shore short shout sight silly since skate skill skirt skull slate sleep slice slide slope small smart smell smile smoke snack snake sneak solar solid solve sound south space spare spark speak speed spell spend spice spike spine spoon sport spray squad stack staff stage stair stamp stand start state steam steel steep stick still stone stood store storm story stove straw strip study stuff style sugar sunny super sweet swift swing sword table taste teach teeth thank theme thick thief thing think third thorn three throw thumb tiger timer title toast today token tooth topic torch total touch tough tower toxic trace track trade trail train trait treat trend trial tribe trick truck truly trunk trust truth tulip twist uncle under union unity until upper upset urban usual valid value valve video vinyl virus visit vital vivid vocal voice wagon waste watch water whale wheat wheel while white whole woman world worry worth wound write wrong yacht yeast yield young youth zebra'.split(' ');
  const WG_VALID = new Set([...WG_ANSWERS, ...'adieu aeros aping aspen buzzy gypsy karma lares mealy myrrh nares roate salet soare sower xerox zonal aback abase abate abbot abhor abide abode about abyss ached aches acids acing acorn acres acrid acted adage added adder adobe adorn aegis affix afire afoot afoul agape agate agave aging aglow agony agora aided aides ailed aimed aired aisle algae alias alibi alkyl allay alley allot alloy aloft aloof aloud alpha altar altos amass amble amend amino amiss amity among amped amply amuck amuse angst anime anise annex annoy annul anode antsy anvil aorta aptly arbor ardor areas argon armed arose array arson artsy ascot ashen ashes asked askew assay atlas atoll atoms atone attic aught augur aunts aunty aural auras autos avail avert avian await awash awoke axial axiom axles azure backs baggy bails baked bakes balls balmy banal bands bangs banjo banks barbs bards bared barge barks barns baron basal based bases basil basis baste bathe baths baton bawdy bayou beads beady beaks beams beans bears beats beaux beech beefs beefy beeps beers befit began begat begun beige belch belie belle bells belts bends bendy beret berth beset bests betas bevel bicep bidet bight bigot biker bikes bilge bills binds binge bingo biome birch birds bison biter bites blabs blare blase bleat bleed bleep blimp bling blips blitz bloat blogs bloke blows bluer blurb blurs blurt boats bodes bogus boils bolts bombs bonds boned bones booed books booms boots booty booze boozy borax bored bores borne boron bosom boson bossy botch bough bouts bowed bowel bowls boxed boxer boxes bozos brace brags braid brash brass brats bravo brawl brawn brays brews briar bribe brine brink briny broil brood broth brunt brute bucks buddy budge buffs buggy bugle bulbs bulge bulky bulls bully bumps bumpy bunny buoys burbs burly burns burnt burps burro buses bushy busts butte bylaw bytes byway cacao cache cacti cadet cadre cafes caged cages cagey cairn cakes calls calms calyx cameo camps canal canes canny canon caped caper capes carat cards cared cares carny carob carol carts carve cased cases caste casts cater caved caves cease ceded cello cells cents chafe chaff champ chant chaos chaps chasm chats cheat cheep chefs chemo chews chick chide chili chime chimp chins chips chirp chock choke chomp chops chore chuck chump chums chunk churn chute cider cigar cinch circa cited cites clack clade clams clang clank clans claps clasp claws clays cleat cleft clink clips cloak clods clogs clone clots clout clove clubs cluck clued clues clump clung clunk coals coats cocky codec coded codes codex coeds coils coins colas colds colic colon color colts comas combo combs comes comfy comma conch condo cones conga conic cooks cools copes cords cores corks corns corny corps costs could coupe coups coven covet cowed cower crabs crags cramp crank crass crate crave craze creak credo creed creep crepe crept crest crews cribs cried crier cries crime crimp croak crock crone crony crook croon crops crows crypt cubed cubes cuffs cults cumin cuppa curbs cured cures curls curly curry curse curvy cushy cutie cynic cysts daddy dally dandy dared dares darks darts dated dates datum daunt dawns dazed deals deans dears debit debts debug decaf decal decks decor decoy decry deeds deems defer deity delve demon demos demur denim dents depot derby desks deter detox deuce devil dials diced dicey diets dilly dimer dimes dimly dinar dined dines dings dingy dinky diode dippy disco discs disks ditto ditty ditzy divas dived diver dives divvy docks dodgy doers doggy dogma doing dolls dolly domed domes donor donut doors doozy doped dopes dopey dorks dorky dorms dosed doses dotes douse doves dowdy dowel downs downy dowry dozed dozer drags drake drank drape drawl draws dread dregs dried drier dries drips droll drone drool droop drops dross drown drugs drums drunk dryer dryly ducal duchy ducks ducts dudes duels duets dukes dully dummy dumps dumpy dunce dunes dunks duped dusky dusts dusty duvet dweeb dwell dwelt dying earns eased eases eater eaves ebony ebook edema edged edges edict edits eerie egret eject eking elegy elfin elope elude elves email embed ember emcee emits enact ended endow enema ennui ensue envoy epics epoch epoxy equip erase erect erode erred erupt ether ethic ethos evade evict evoke exalt exams excel execs exert exile exits expel expos extol exult faced faces facet facts faded fades fails fairs faked faker fakes falls famed fangs farce fared fares farms fatal fated fates fatty fauna favor faxed faxes fears feats feeds feels feign feint fella felon femur feral ferns fetal fetch fetus feuds fewer fibre ficus fiefs fiend fiery fifty filed files filet fills filly films filth finch finds fined finer fines fired fires firms fishy fists fiver fives fixed fixer fixes fizzy fjord flags flail flair flake flaky flank flaps flare flask flaws fleas fleck flees flick flier flies fling flips flirt flops flora floss flout flown flows fluff fluke flung flunk flush foals foams foamy focal foils folds folio folks folly fonts foods fools foray forgo forks forms forte forth forts forum fouls fours foxes foyer frail frank fraud freak freed frees frets friar fried fries frill frisk frock frogs froth frown froze fudge fuels fugue fumed fumes funds fungi funky furor furry fused fuses fussy futon fuzzy gable gaffe gains gales galls gamer games gamma gamut gangs gases gassy gated gates gaudy gaunt gauze gavel gazed gazes gears geeks geeky geese genes genie genre gents genus germs getup ghoul giddy gifts girls girly girth giver gives gizmo glade gland glare glaze gleam glean glebe glens glide glint glitz gloat gloom gloss glows glued glues glyph gnash gnats gnome goals goats godly gofer going golds golem golfs golly goner goods goody gooey goofy goose gorge gouge gourd gowns grabs graft grail grams grant grasp grate gravy graze grids grime grimy grins gripe grips grits groin groom grope gross grout growl grown grows grubs gruel gruff grump grunt guava guild guile guilt guise gulag gulch gulfs gulls gully gulps gummy gurus gushy gusto gusts gusty gutsy hacks hacky haiku hails hairs hairy halls halts halve hands handy hangs hanky hardy harem hares harms harps harpy haste hasty hated hater hates hauls haunt haven havoc hazel heads heady heals heaps heard hears heath heats heave heels hefty heirs heist helix hells helms helps hence herbs herds heron hexes hides highs hiked hiker hikes hills hilly hinge hints hippo hippy hired hires hissy hitch hives hoard hocks hoist hokey holds holed holes holly homes honed honks hoods hooey hooks hooky hoops hoped hopes horde horns hosed hoses hosts hotly hound hours hovel hover howdy howls hubby huffy hullo hulls humid humph humps humus hunch hunks hunky hunts hurts husks husky hutch hydra hyena hymns hyped hyper icing icons ideas idiom idiot idled idols igloo imams imply inane inbox incur indie inept inert infer ingot inked inlay inlet intro ionic irate irked irons irony isles islet itchy items jacks jaded jails jaunt jazzy jeans jeeps jerks jerky jests jetty jiffy jocks joins joist joked joker jokes jolts joust juicy julep jumbo jumps jumpy junky junta juror kabob kaput kebab keeps kendo ketch keyed khaki kicks kiddo kills kilns kilos kinds kings kinks kiosk kites kitty kiwis klutz knack knave knead kneed kneel knees knelt knits knobs knoll knots knows koala kooks kooky kopek kudos laced laces lacks laden ladle lager laity lakes lambs lamps lance lands lanes lanky lapel lapse larch larva lasso lasts latch lathe latte lawns leads leafy leaks leaky leans leant leaps leapt lease leash least leave ledge leech lefty legal leggy lemma lemur lends leper levee lever libel licks liege lifer lifts liked liken likes lilac limbo limbs limes limps lined liner lines lingo links lions lipid lippy lists liter lithe lived lives livid llama loads loans loath lobby lobed lobes locks locus lofts lofty login logos loner looks looms loony loops loopy lords lorry loser loses lotto lotus louse lousy loved lover loves lovey lower lowly loyal lucid lucks lumen lumps lumpy lunge lungs lupin lupus lurch lured lures lurid lurks lusts lying lymph lyric macho macro madam madly magma maids mails maize maker makes males malls manes manga mango mangy mania manic manly manor manse marks marry marsh masks mason masts mated mates matey maths matte mauve maxim maybe mazes meals means meant meats meaty media medic meets melee melts memos menus merge merry messy metre metro midge midst miles milks milky mills mimes mimic mince minds mined miner mines mints minty minus mirth miser mists misty mites mitre mixed mixer mixes moans moats mocha mocks modal modem modes mogul moist molar molds moldy moles monks mooch moods moody moons moose moped mopes mopey moray moron morph mosey mossy motel moths motif motto mould mound mourn mousy moved mover moves mowed mower mucus muddy mufti muggy mulch mules mummy mumps munch mural murky muses mushy musty muted myths nacho nadir nails naked named names nanny nappy nasal nasty natty naval navel neato necks needs needy neigh nerds nerdy nests newer newly nicer niche niece nifty nines ninja ninny ninth nippy nixed nobly nodes noisy nomad noons noose norms nosed noses nosey notch noted notes nouns nudge nuked nutty nylon nymph oasis oaths obese obeys obits oboes occur ochre oddly odors odour ogres oiled older oldie omega omens omits onset oomph oozes opens opine opium optic organ ought ounce outdo outed ovary ovate ovens overt ovoid owing owned oxide ozone paced pacer paces packs pagan paged pager pages pails pains pairs paled paleo paler pales palms palsy panda panes pangs pants papal parka parks parse parts paste pasts pasty paths patio paved pawns payee payer peaks peaky pears pecan pecks peeks peels peeps peers peeve pelts penal pence penne peony peppy perch peril perks perky perps pesky pesos pesto pests petal petty phage phony picks picky piers piety piggy piled piles pills pinch pines pinks pinky pints pious piped piper pipes pithy pivot pixie plaid plait plank plans plays plead pleas pleat plied plots plows pluck plugs plumb plume plump plums plush poach poems poets poise poked poker pokes poles polio polka polls ponds pooch pools popes poppy pores ports posed poser poses posse posts potty pouch pours pouty prank prawn prays preen preys prick pried pries prior prism privy probe promo proms prone prong props prose prove prowl proxy prude prune psalm psych pudgy puffs puffy puked pulls pumas pumps punks punts puree purer purge pushy putty pylon quack quail quake qualm quart quasi quays quell query queue quill quips quirk quits quota quoth rabbi rabid raced racer races racks radar radii radon rafts raged rages raids rails rains rainy rajah raked rakes ramps ranks rants rarer rated rates ratio ratty raved raves rayon razed razor reads rears rebut recap recur redid redox reeds reefs reeks reels refit regal rehab reign reins relay relic remit remix renal renew rents repay repel rerun reset resin rests retro retry reuse revel revue rhino rhyme rides riffs rifts rigor riled rinds rings rinks rinse riots ripen riper risen rises risks risky rites ritzy rivet roach roads roams roars robes rocks rodeo rogue roles rolls rondo roofs rooms roomy roost roots roped ropes roses rotor rouge rouse roust rover rowdy rowed rower rubes ruddy rugby ruins ruled ruler rules rumba rummy rumor runes runic runny rupee rusts rusty sable sadly safer safes sagas sages sails saint sales salon salsa salts salty salve samba sands sandy saner sappy sarge sassy satin satyr saucy sauna saute saved saver saves savor savvy sawed scabs scald scalp scaly scams scans scant scare scars scary scion scoff scold scone scoot scope scorn scour scowl scram scrap scrub scrum scuba scuff seals seams seats sects sedan sedge seeds seedy seeks seems seeps seers segue seize sells semis sends sense sepia serfs serif serum serve setup seven sever sewed sewer sexes shack shady shaft shaky shale shall shame shank shard shave shawl sheaf shear sheds sheen sheer sheik shied shins shiny ships shire shirk shoal shoes shone shook shoot shops shots shove shown shows showy shred shrew shrub shrug shunt shush shuts shyly sicko sided sides sidle siege sieve sighs sigma signs silks silky sinew singe sings sinks sinus sired siren sitar sited sites sixes sixth sixty sized sizes skids skied skier skies skiff skimp skink skins skips skits skulk skunk slabs slack slain slams slang slant slaps slash slave slays sleds sleek sleet slept slick slime slimy sling slink slips slits slobs sloop slosh sloth slots slows slugs slump slums slung slunk slurp slush slyly smack smash smear smelt smirk smite smock smoky snags snail snaps snare snarl sneer snide sniff snipe snobs snoop snore snort snout snows snowy snuck snuff soaps soapy soars sober socks sodas sofas softy soggy soils soles solos sonar songs sonic sooth sooty sorry sorts souls soups soupy souse sowed spade spank spans spars spasm spate spawn spear speck specs spelt spent sperm spews spicy spied spiel spies spiky spill spilt spins spiny spire spite spits splat split spoil spoke spoof spook spool spore spots spout spree sprig spurn spurs spurt squab squat squid stabs stags staid stain stake stale stalk stall stank stare stark stars stash stats stave stays steak steal steed steer stems steno steps stern stews stiff sting stink stint stirs stock stoic stoke stole stomp stony stool stoop stops stork stout strap stray strep strut stubs stuck studs stump stung stunk stunt stupa suave suing suite suits sulfa sulky sunup surfs surge surly sushi sutra swabs swamp swans swaps swarm swath swear sweat sweep swell swept swill swims swine swipe swirl swish swoon swoop swore sworn swung synch synod synth syrup tabby taboo tacit tacks tacky tacos taffy taiga tails taint taken taker takes tales talks tally talon tamed tamer tango tangy tanks tapas taped taper tapes tardy tarot tarts tasks tasty taunt tawny taxed taxes taxis taxon teams tears teary tease techs teddy teeny telex tells telly tempo temps tempt tends tenet tenor tense tenth tents tepid terms terns tests testy tetra texts thane thaws theft their there these theta thigh thins thong those threw throb thugs thump thyme tiara tibia ticks tidal tides tiers tight tilde tiled tiles tilts timed times timid tinge tipsy tired tires titan tithe tizzy toads togas tombs tonal toned tones tongs tonic tonne tools topaz torso torus totem tours towed towel towns toxin toyed tract tramp traps trash trawl trays tread trees triad tried tries trill trims trios tripe trips trite troll troop trope trout trove truce truer trump truss tryst tubby tubes tucks tulle tummy tumor tuned tuner tunes tunic turbo turns tutor tuxes tweak tweed tween tweet twerp twice twigs twine twins twirl twits tying tykes typed types tyres udder ulcer ultra uncut undid undue unfit unify unite units unlit unmet untie unwed unzip upped urged urges urine usage users usher using usurp utter vague valet valor vamps vapid vapor vases vault vegan veils veins venom vents venue verbs verge verse verve vests vexed vials vibes vicar vices views vigil vigor villa vines viola viper viral visas visor vista vixen vodka vogue voids volts vomit voted voter votes vouch vowed vowel vying wacky wades wafer waged wager wages wails waist waits waive waken wakes walks walls waltz wands waned wants wards wares warms warns warts wasps waved waver waves waxed waxes wears weary weave wedge weeds weedy weeks weeny weeps weepy weigh weird wells welts whack wharf where which whiff whims whine whiny whips whirl whisk whist whizz whoop whorl whose wicks widen wider widow width wield wimps wimpy winch winds windy wines wings winks wiped wiper wipes wired wires wiser wispy witch witty wives woken women wonky woody wooed woozy words wordy works worms wormy worse worst would woven wowed wraps wrath wreak wreck wrest wring wrist writs wrote wrung wryly yards yarns yawns yearn years yells yelps yodel yokel yours yucca yucky yummy zeros zesty zilch zippy zoned zones zooms'.split(' ')]);
  const WG_MORE = 'aahedaaliiaarghabacaabaciabaftabakaabampabashabbasabbesabeamabeleabetsablerablesabmhoabohmaboilabomaaboonabrisabutsabuzzabyesabysmacariacerbacetaachooacidyaciniackeeacmesacmicacnedacnesacockacoldacredactinacylsaddaxaddleadeemadiosaditsadmanadmenadmixadoboadownadozeaduncadustadytaadzesaeciaaedesaeonsaerieafarsaforeafritagamaagarsagazeageneagersaggeraggieaggroaghasagiosagismagistagleeagletagleyagmasagoneagonsagriaaguesaholdahullaideraimeraioliairerairnsairthairtsaitchaiverajivaajugaakeesakelaakenealackalamoalandalanealangalansalantalaryalatealbasalcidalderaldolalecsalefsalephalfasalgalalgasalgidalginalgoralgumalifsalinealistaliyaalkydalleeallodallylalmahalmasalmehalmesalmudalmugaloesalohaaloinalthoalulaalumsalwayamahsamainambitambosambryamebaameeramensamentamiasamiceamiciamideamidoamidsamiesamigaamigoamineaminsamirsammosamniaamnicamoksamoleamortamourampulamylsanconanearaneleanentangasanileanilsanimaanimianionankhsankusanlasannalannasanoasanoleanomyansaeantaeantasantedantesanticantisantraantreapaceapeakapeekapersaperyaphidaphisapianapishapneaapodsaportappalappelapresapsesapsisapteraquaeaquasaraksarcedarcusardebareaearealarecaareicareteargalargilargleargolargotargusarhatariasarielarilsarlesarmerarmetaroidarpenarrasarrisarsisartalartelarumsarvalarvosarylsasanaascusasdicashedaskeraskoiaskosasperaspicaspisassaiasterastirasylaatapsataxyatiltatmanatmasatomyatonyatopyatriaatripattaraudadaugeraulicauraeauraraureiauresauricaurisaurumauxinavantavastavensaversavgasavionavisoavowsawingawnedawolsaxelsaxileaxilsaxingaxionaxiteaxledaxmanaxmenaxoneaxonsayahsayinsazansazideazidoazineazlonazoicazoleazonsazoteazothbaaedbaalsbabasbabelbabesbabkababoobabulbabusbaccabaddybaffsbaffybahtsbairnbaithbaitsbaizabaizebalasbaldsbaldybaledbalerbalesbalksbalkyballybalmsbalsabancobandybanedbanesbannsbantybarbebardebarerbaresbarfsbaricbarkybarmsbarmybarnybarrebaryebaserbasksbassibassobassybastsbatedbatesbatikbattsbattubattybaudsbaulkbawdsbawlsbawtybayedbazarbazoobeakybeamybeanobeausbeautbebopbecapbecksbedelbedewbedimbeerybeetsbefogbegetbegotbegumbeigybelaybelgabemasbemixbenesbennebennibennybentsbergsbermebermsberylbesombesotbetelbethsbetonbettabevorbewigbezelbezilbhangbhootbhutsbialibialybibbsbiblebicesbiddybidedbiderbidesbieldbiersbiffsbiffybifidbiglybijoubikedbikiebilbobilesbilgybilksbillybimahbimasbimbobinalbindibinesbinitbintsbiontbiotabipedbipodbirksbirlebirlsbirrsbirsebisesbisksbitsybittsbittybizesblahsblainblamsblateblatsblawnblawsblearblebsblentblestbletsblimyblinibliteblobsblocsbloopblotsblowyblubsbluedbluesbluetblueyblumeblypeboarsboartbobbybocceboccibochebocksbodedboffoboffsboganbogeyboggybogiebogleboheaboingboitebolarbolasboldsbolesbollsbolosbolusbombeboneybongobongsbonksbonnebonnybonzeboobyboogyboomyboonsboorsboralborasborerboricbortsbortybortzbosksboskybosunbotasbotelbothybottsboulebourgbournbousebousybovidbowerbowseboyarboylaboyosbrachbractbradsbraesbrailbrakybrankbransbrantbravabravibrawsbraxybrazabrazebreambredebreesbrensbrentbrevebrierbriesbrigsbrillbrimsbrinsbriosbritsbrittbrockbromebromobroncbroosbrosebrosybrowsbrughbruinbruitbrumebruskbubalbubbybuckobuffibuffobuffybuhlsbuhrsbulgybulksbullabumfsbumphbuncobundsbundtbungsbunkobunksbunnsbuntsbunyaburanburasburdsburetburghburgsburinburkeburlsburrsburrybursabursebusbybusedbusksbustybutchbuteobutlebuttsbuttybututbutylbuxombwanabyresbyrlsbyssicabalcabbycabercabobcacascaddycadescadgecadgycadiscaecacaffscagercahowcaidscainscairdcajoncakedcakeycalfscalifcalixcalkscallacalvecamascamescampicampocampycanedcanercanidcannacansocanstcantocantscantycaphscaponcaposcaputcarbocarbscarercaretcarexcarkscarlecarlscarnscaromcarpicarpscarrscarsecartecasascaskscaskycasuscatescattycauldcaulkcaulscavercaviecavilcawedcebidcecalcecumcedercedescedisceibaceilscelebcellacellicelomceltscensecentoceorlcepescerciceredceresceriacericceroscestacesticeteschadschamschangchapechaptchardcharecharkcharrcharscharychawschayschelachertchethchevychewychiaochiaschicochicschielchilechimbchinachinechinochirkchirmchirochirrchitschivechivychokycholochookchottchowschubschufachuffchugschurlchurrchylechymecibolciliacimexcinescionscirescirriciscocissycistscitercivetciviecivvyclachcladsclagsclaptclaroclaryclastclaveclavicleekclefsclepecleptclewscliftclimeclinecliptclombclompclonkclonsclootclopsclourcloysclozecoactcoalacoalycoaptcoaticobbscobbycobiacoblecocascoccicocoscodascodencodercodoncoffscogoncohogcohoscoifscoigncoirscokedcokescoledcolescolincollycologcolzacomaecomalcombecomercomixcommycompocompscomptcomteconedconeycongecongoconinconksconkyconnscontecontoconuscoochcooedcooeecooercooeycoofscookycoolycoombcoopscooptcootscopalcopedcopencopercopracopsecorbycoredcorercorgicoriacorkycormscornucorsecoseccosescosetcoseycosiecostacotancotedcotescottacoudecouthcovedcovescoveycovincowlscowrycoxaecoxalcoxedcoxescoyedcoyercoylycoypucozencozescozeycoziecraalcrakecramscrapecrapscrawscreelcremecrepycresscrickcripecrocicrocscroftcrorecroupcrozecruckcrudscruetcrumpcruorcruracrusecrwthcubbycubebcubercubitcuddycuifscuingcuishcukesculchculetculexcullscullyculmsculpaculticupelcupidcuppycurchcurdscurdycurercuretcurfscuriacuriecuriocurnscurrscurstcuseccuskscuspscussocutchcutercutescuteycutincutiscuttycutupcyanocyanscybercycadcycascyclocydercylixcymaecymarcymascymescymolcytonczarsdacesdachadadasdadosdaffsdaffydaggadagosdahlsdalesdamandamardamesdamnsdampsdangsdaniodarbsdarerdaricdarnsdashidashydaterdatosdattodaubedaubsdaubydautsdavendavitdaweddawendawksdawtsdazesdeadsdeairdearydeashdeavedebardebyedecosdedaldeedydeepsdeersdeetsdefatdefisdefogdegasdegumdeicedeifydeigndeilsdeismdeistdekeddekesdekkodeleddelesdelfsdelftdelisdellsdellydemesdemitdemobdenesdeoxyderatderaydermadermsderrydesexdevasdeveldevondewandewardewaxdeweddexesdexiedhaksdhalsdhobidholedhotidhowsdhutidiazodicerdicesdickydicotdictadictydidiedidosdidstdienedightdikeddikerdikesdikeydillsdingedingodinksdintsdiolsdipsodirerdirgedirksdirlsdirtsdiscidishydismeditasditesditsydivandivotdiwandixitdizendjinndjinsdoatsdobbydobiedobladobradodosdoestdoethdoffsdogesdogeydoggodogiedoilydoitsdojosdolcedolcidoleddolesdolmadolordoltsdomaldomicdonasdoneedongadongsdonnadonnedonsydoolydoomsdoomydopasdoperdormydorpsdorrsdorsadortydoserdotaldoteddoterdottydoucedoumadoumsdouradovendoweddowerdowiedowsedoxiedoyendoylydozesdrabsdraffdraildramsdratsdravedraysdreardreckdreeddreesdreksdrestdribsdrilydriptdroitdroptdroukdrubsdruiddrupedrusedryadduadsdualsducatducesduckyduddydudedduffsduitsdukedduliadullsdulsedumasdumbsdumkadumkydunamdunchdungsdungyduntsduomiduomoduperdupesdupleduraldurasduredduresdurnsdurocdurosdurradurrsdurstdurumdusksdutchdwinedyadsdyersdykeddykeydyneldyneseagreearedearlseastseavedebbedebbetebonsechedechesechoseclatecrusedgeredifyedileeduceeductegadsegersegesteggareggedeggereidereidoseikonelainelandelanselateelemielideelinteloineluteelverembarembayembowemeeremendemeryemeusemirsemmeremmetemojiemoteemydeemydsenateenderendueenokienolsenormenowsenrolenskyentiaenureenvoienzymeosinepactepeesephahephasephodephorepodeequidergotericaerneseroseerseseructerugoervilescarescoteskareskeressesesterestopetapeethyletnasetudeetuisetweeetymaeurosevensevertevilseviteewersexineexonsexpatexudeexurbeyerseyingeyraseyreseyrieeyrirfacerfaciafaddyfaderfadgefadosfaenafaeryfaginfakeyfakirfamesfanesfangafannyfanonfanosfanumfaqirfaradfarcifarcyfardsfarerfarlefarlsfarosfartsfastsfatlyfatsofatwafaughfauldfaunsfauvefavasfavesfavusfawnsfawnyfayedfazedfazesfeasefeazefecalfecesfecksfeezefeistfelidfellsfellyfeltsfemesfemmefendsfennyfeodsfeoffferesferiaferlyfermifernyfessefetasfetedfetesfetidfetorfeuarfeuedfeyerfeylyfezesfiarsfiatsficesfichefichuficinfidgefidosfifedfiferfifesfilarfilchfilerfillefillofilmyfilosfilumfinisfinksfinnyfinosfiordfiquefirerfirnsfirryfirthfiscsfitchfitlyfixitfjeldflabsflackflamsflamyflansflatsflawyflaxyflaysfleamfleerflewsfleysflicsfliedfliteflitsflocsfloesflogsflongflotaflubsfluedfluesflukyflumeflumpfluorflutyfluytflybyflyerflytefoehnfogeyfogiefohnsfoinsfoistfoliafolkyfondsfondufootsfootyforamforbsforbyfordofordsforesforkyformefossafossefountfoveafowlsfoxedfragsfrancfrapsfrassfratsfraysfreerfremdfrenafrerefrierfrigsfrisefrithfritsfrittfritzfrizzfroesfrondfronsfrorefroshfrowsfrugsfrumpfryerfubsyfucusfugalfuggyfugiofuglefugusfujisfullsfumerfumetfundifungofunksfuranfurlsfurzefurzyfuseefuselfusilfustyfuzedfuzeefuzesfuzilfycesfykesfyttegabbygaddigadidgadisgaffsgagedgagergagesgailygaitsgalahgalasgalaxgaleagallygalopgamasgamaygambagambegambsgamedgameygamicgamingammygampsganefganevganjaganofgaolsgapedgapergapesgappygarbsgarnigarthgaspsgastsgatorgaudsgaultgaumsgaursgaussgauzygavotgawksgawkygawpsgawsygayalgayergaylygazargazergeckogecksgeestgeldsgeleegelidgeltsgemmagemmygemotgenetgenicgeniigenipgenoagenomgenrogenuageodegeoidgerahgermygessogestegestsgetasgeumsghastghatsghautghazigheesghyllgibedgibergibesgigasgighegigotgiguegildsgillsgillygiltsgimelgimmegimpsgimpyginksginnygipongipsygirdsgirnsgirongirosgirshgirtsgismogistsglacegladsgladyglairglansglaryglazyglebagledegledsgleedgleekgleesgleetgleysglialgliasgliffglimeglimsgloamglobsgloggglomsglopsglostgloutglozegluerglueyglugsglumegluonglutsgnarlgnarrgnarsgnawngnawsgoadsgobangobosgodetgoersgogosgombogonadgonefgongsgoniagonifgonofgonzogoofsgookygoonsgoonygoopsgoopygoosygoralgoredgoresgorpsgorsegorsygoutsgoutygowangowdsgowksgoxesgoyimgraalgradsgramagrampgranagransgrapygraysgrebegreekgreesgregogreysgridegriffgriftgrigsgriotgriptgripygristgrithgroatgrogsgroszgrotsgruesgrumeguacoguanoguansguarsgucksgudesguffsguidsguirogulargulesgulfygulpygumbogummagunksgunkygunnyguppygurgegurrygurshgussyguttaguttyguyedguyotgybedgybesgyralgyredgyresgyrongyrosgyrusgyvedgyveshaafshaarshabushacekhadalhadedhadeshadjihadsthaemshaetshafishafizhaftshahashaikahaikshajeshajishajjihakeshakimhaledhalerhaleshalidhallohalmahalmshaloshalvahamalhameshammyhamzahancehankshansahansehantshaolehapaxhaplyhardsharedharksharlsharryhartshaspshaughhaulmhautehaverhaveshawedhawkshawsehayedhayerhazanhazedhazerhazeshebesheckshederhedgyheedsheezeheftsheighheilshelioheloshelothelvehemalhemeshemicheminhempshempyhennahenryhentsherbyheresherlshermahermshernsherosherryhertzhestshethsheuchheughhewedhewerhexadhexedhexerhexylhickshidedhiderhighthilarhillohiltshilumhilushindshinnyhirerhistshivedhoagyhoarshoaryhoboshocushodadhoershoganhoggshoickhoisehokedhokeshokkuhokumholeyholkshollaholloholmsholtshomedhomerhomeyhonanhondahonerhoneshongshonkyhoochhoodyhoofshookahoolyhootshootyhoperhoppyhorahhoralhorashorsthorsyhoselhosenhostahotchhourihoweshowffhowfshowkshoyashoylehuckshuffshugerhulashulkshulkyhumichumpyhurdshurlshurlyhursthussyhuzzahydrohyinghylashymenhyoidhypeshyphahyposhyraxhysoniambiiambsichoriciericilyickericticictusidleridlesidyllidylsiglusihramikatsikonsileacilealileumileusiliaciliadilialiliumillerimagoimaumimbedimbueimideimidoimidsimineiminoimmiximpedimpelimpisinaptinarminbyeincogincusindolindowindriindueinfixinfosinfraingleinioninkerinkleinnedinsetinterintisinureinurninvariodiciodidiodiniotasiradeiridsiringirokoironeisbasisledisseiistleitheriviediviesixiasixoraixtleizarsjabotjacaljackyjadesjagerjaggsjaggyjagrajakesjalapjalopjambejambsjammyjanesjantyjapanjapedjaperjapesjarlsjatosjauksjaupsjavasjawanjawedjebeljeersjefesjehadjehusjellsjemmyjennyjeridjerryjessejetesjetonjewedjibbsjibedjiberjibesjiffsjihadjillsjiltsjimmyjimpyjingojinksjinnijinnsjismsjivedjiverjivesjiveyjnanajockojoeysjohnsjokeyjolesjoltyjonesjoramjorumjotasjottyjoualjouksjoulejowarjowedjowlsjowlyjoyedjubasjubesjudasjudosjugaljugumjujusjukedjukesjuncojunksjuntojupesjuponjuraljuratjureljustsjutesjuttykababkabarkadiskafirkaguskaiakkaifskailskainskakaskakiskalamkaleskalifkalpakameskamikkanaskaneskanjikaonskapaskaphskapokkappakaratkarnskarookarstkartskashakataskaurikaurykavaskayoskazookbarskebarkebobkeckskedgekeefskeekskeelskeenskeetskeevekefirkeirskelepkelimkellykelpskelpykempskemptkenafkenchkenoskepiskerbskerfskernekernskerryketolkevelkevilkexeskhadikhafskhanskhaphkhatskhedakhethkhetskhoumkiangkibbekibbikibeikibeskiblakickykiddykiefskierskilimkiltskiltykinaskineskininkinkykinoskirkskirnskissykistskitedkiterkithekithskivasklongkloofklugeknapsknarsknaurknellknishknopsknospknoutknurlknurskoanskoelskohlskoinekolaskoloskonkskophskopjekoppakoraikoratkorunkotoskotowkraalkraftkraitkrautkreepkrillkronakronekroonkrubikuduskudzukugelkukrikulakkumyskurtakuruskussokvasskyackkyakskyarskyatskylixkyriekyteskythelaarilabialabralacerlaceyladedladerladeslaevolaganlaharlaichlaicslaighlairdlairslaithlakedlakerlakhslallslamaslambylamedlamerlameslamialanailapinlapislardslardylareelargolarislarkslarkylarumlasedlaseslatedlatenlatexlathilathslathylatkelauanlaudslauralavaslavedlaverlaveslawedlawnylaxerlaxlylayedlayuplazarlazedlazesleachleadyleafslearslearyleavylebenledgyleeksleersleeryleetsleftslegerlegeslegitlehrslehualemanleneslenislenoslenselentoleoneleptaletchletheletupleudslevinlewislexeslexislezzylianalianeliangliardliarsliberlibralibrilichilichtlicitlidarlidoslienslierslieuslieveliganligerlikerliltslimanlimaslimbalimbilimbylimedlimenlimeylimnslimoslimpalinaclindylineylingalingslingylininlinkylinnslinoslintslintylinumlipinliraslirotlislelispslitailitaslitholitrelivenlivrellanoloachloafsloamsloamylobarloboslochslocoslocumlodenlodesloessloganlogesloggylogialogoiloinslollslollylongelongsloobylooedlooeyloofaloofslooieloonslootslopedloperlopesloppyloralloranloreslorislosellossylotahlotasloticlotoslotteloughlouielouisloupeloupslourslouryloutslovatlowedloweslowseloxedloxesluauslubesluceslucreludesludicluffaluffslugedlugerlugeslullsluluslunasluneslunetlungilunksluntslurerlustylususlutealutedlutesluxeslweislyardlyartlyaselycealyceelynchlyreslysedlyseslysinlysislyssalyticlyttamaarsmabesmacawmacedmacermacesmachemachsmacksmaclemaconmadremafiamaficmagesmagotmagusmahoemailemaillmaimsmainsmairsmaistmakarmakosmalarmalicmalmsmalmymaltsmaltymamasmambamambomameymamiemammamammymanasmanedmangemannamanosmantamanusmaquimarcsmaresmargemariamarlsmarlymarsemartsmarvymasermashymassamassemassymatermatinmattsmatzamatzomaudsmaulsmaundmautsmavenmaviemavinmavismawedmaxesmaxismayanmayasmayedmayosmaystmazedmazermbirameadsmeanymeccamediimeedsmeinymeldsmelicmellsmemesmenadmendsmensamensementameousmeowsmerermeresmerksmerlemerlsmesasmeshymesicmesnemesonmetedmetesmethsmetismewedmewlsmezesmezzomiaoumiaowmiasmmiaulmicasmichemicksmicramicromiddymidismiensmiffsmiffymiggsmikedmikesmikramilchmilermiliamillemilosmilpamiltsmiltymimedmimeomimerminaeminasmincymingyminimminisminkeminksminnymiredmiresmirexmirksmirkymirzamisdomisesmisosmissymitermitismittsmixupmizenmodusmoggymohelmohurmoilsmoiramoiremojosmokesmolalmolasmollsmollymoltomoltsmomesmommamommymomusmonadmonasmondemondomongomoniemonosmontemooedmoolamoolsmoonymoorsmoorymootsmopermoraemorasmorelmoresmornsmorromorsemortsmosksmossomostemostsmotesmotetmoteymothymottemottsmouchmouesmoultmoxasmoxiemozosmucidmucinmucksmuckymucormucromudramuffsmuggsmuhlymujikmulctmuledmuleymullamullsmummsmumusmungomunismuonsmurasmuredmuresmurexmuridmurksmurramurremurrsmurrymuscamusedmusermusksmuskymussymusthmustsmutchmutermutesmutonmuttsmuzzymynahmynasmyoidmyomamyopemyopymysidmythynaansnabesnabisnabobnacrenadasnaevinaggynaiadnaifsnairanalednamernanasnancenancynapesnappenarconarcsnardsnaricnarisnarksnarkynatalnatchnatesnavarnavesnavvynawabnazisneapsnearsneathneatsneemsneepsnegusneifsneistnellynemasneonsnerolnertsnertznervynetopnettsnettyneuksneumeneumsnevesnevusnewelnewienewsynewtsnexusngweenicadnicksnicolnidalnidednidesnidusnievenighsnihilnillsnimbininonnipasniseinisusniternitesnitidnitonnitrenitronittynivalnixesnixienizamnobbynocksnodalnoddynodusnoelsnoggsnohownoilsnoilynoirsnolosnomasnomennomesnomoinomosnonasnoncenonesnonetnonylnooksnookynopalnorianorisnotalnoternotumnovaenovasnowaynowtsnubbynubianuchanudernudesnudienudzhnukesnullsnumbsnumennurdsnurlsnutsynyalaoakenoakumoaredoasesoastsoatenoateroavesobeahobeliobiasobjetoboleoboliobolsocherochryockerocreaoctadoctaloctanoctetoctyloculiodderodeonodeumodistodiumodyleodylsofaysoffaloffedofterogamsogeesoghamogiveogledogleroglesohiasohingohmicoidiaoileroinksokapiokaysokehsokrasoldenoleicoleinoleosoleumoliosollasologyomasaomberombreomersoneryoniumonticoohedoorieootidoozedopahsopalsopingopsinoptedorachoralsorangorateorbedorcasorcinordosoreadorgicoribiorielorlesorlopormerornisorpinorrisorthoorzososierosmicosmolossiaostiaottarottosoupheouphsourieouseloustsoutbyoutgooutreouzelouzosovalsoversovineovoliovoloovuleowletowsenoxbowoxeyeoxidsoximeoximsoxlipoxteroyerspacaspachapactspaddypadispadlepadrepadripaeanpaeonpagodpaikspaisapaisepaleapaletpallspallypalmypalpipalpspampapandypanedpangapannepansypantopantypapaspapawpappipappyparasparchpardipardspardyparedpareoparerparespareupargepargoparisparleparolparrsparryparveparvopaseopasespashapassepatedpatenpaterpatespatinpatlypatsypattypavanpaverpavespavidpavinpavispawedpawerpawkypawlspaxespayedpayorpeagepeagspealspeanspeartpeasepeatspeatypeavypechspeckypedespedropeenspeerypeinspeisepekanpekespekinpekoepelespelfspelonpendspenespengopennapennipeonspeplapeposperduperdypereaperispermsperrypersepestypeterpetitpettipettopeweepewitphialphloxphonophonsphotsphphtphutsphylaphylepianspibalpicalpicaspicotpiculpietapigmypiingpikaspikedpikerpikespikispilafpilarpilaupilawpileapileipilispiluspimaspimpspinaspinedpineypingopingspinkopinnapinnypinonpinotpintapintopinuppionspipalpipetpipitpiquepirnspirogpiscopisospistepitaspithspitonpixesplackplageplashplasmplatsplatyplayaplebeplebsplenaplewsplicaplierpliesplinkplodsplonkplopsplotzploysplumyplunkplyerpockspockypodgypodiapoesypogeypoilupoindpokeypoledpolerpolispolospolyppolyspomespommypompsponceponespongspoodspoofypoohspoonspoopspooripoppapopsyporedporgyporksporkypositpotsypottopouffpoufspoultpoutspoxedpoxespoyoupraamprahupramsprangpraosprasepratepratsprauspreedpreesprepspresapreseprestprexypricyprierprigsprillprimaprimiprimoprimpprimsprinkprionpriseprissproasprodsproemprofsprogsproleprosoprossprostprosyprowsprutapryerpseudpshawpsoaepsoaipsoaspubespubicpubispucespuckapuckspudicpuggypujahpujaspukespukkapuledpulerpulespulikpulispulpspulpypunaspungspunkapunkypunnypuntopuntypupaepupalpupaspurdapurinpurispurlspurrspursypusesputonputtiputtoputtspygmypyinspyoidpyranpyrespyricpyxespyxiepyxisqaidsqanatqophsquadsquaffquagsquaisquakyqualequantquarequarkquashquassquatequeanquernqueysquidsquiffquinsquintquipuquirequirtquodsquoinquoitqurshrabatrabicraconradixraffsragasrageeraggyragisraiasrajasrajesrakeerakerrakisralesralphrameerametramierammyramusrancerandsrandyraneerangyranidranisrapheraredraresrasedraserrasesraspsraspyratalratanratchratelraterratheratosravelraverravinrawerrawinrawlyraxedraxesrayahrayasrayedrazeerazerrazesreaddrealsreamsreapsrearmreatareaverebarrebberebecrebidreboprebusrebuyreccerecksreconrectarectirectorecutredanreddsrededredesrediaredipredlyredonredosredryredubreduxredyereedyreefyreekyreestreeverefedrefelrefixreflyrefryregesregmaregnarehemreifsreifyreinkreiverekeyreletrelitremanremapremetremexrendsrenigreninrentereoilrepegrepinreposrepotreppsreproreranrerigresawresayreseeresewresidresodresowretagretaxretchretemretiaretierevetrewanrewaxrewedrewetrewinrewonrexesrheasrheumrhombrhumbrhytarialsriantriataribbyribesricedricerricesricinricksridgyrielsriferrilesrileyrillerillsrimedrimerrimesriojaripedripesriserrishirisusrivedrivenrivesriyalroansrobedroblerogerroilsroilyrolfsromanromeorompsroodsrooksrookyrooserootyroperropeyroquerosedrosetrosinrotasrotchrotesrotisrotlsrotosrotterouenrouesroupsroupyrouthroutsrovedrovenrovesrowanrowelrowenrowthruanarublerubusrucherucksruddsruderruersrufferuffsrugaerugalruingrumenrumpsrungsruntsruntyrusesrushyrusksruthsrutinruttyrykedrykesryndsryotssabedsabersabessabinsabirsabotsabrasabresackssacrasadessadhesadhusadissagersaggysagossagumsahibsaicesaidssaigasainssaithsajousakersakessakissalalsalepsalicsallysalmisalolsalpasalpssalvosambosameksampssanedsanessangasanghsantosapidsaporsaransardssareesarinsarissarkssarkysarodsarossasinsataysatedsatemsatessatissauchsaughsaulssaultsaurysavinsavoysawersaxessayersayidsaystscadsscagsscallscampscapescarpscartscatsscattscaupscaurscenascendschavschmoschulschwascopsscotsscowsscragscreescrimscripscrodscudiscudoscudssculkscullsculpscumsscupsscurfscutascutescutsseamysearssebumseccosedersedgysedumseelsseelyseepysegnisegnosegosseifsseineseiseseismselahselfsselleselvasemessengisennasenorsensasentesentisepalsepicsepoyseptaseptsseracseraiseralseredsererseressergeserinserowserryservosetaesetalsetonsettssewansewarsextosextsshadsshagsshahsshakoshaltshalyshamssharnshaulshawmshawnshawsshaysshealsheasshendshentsheolsherdshewnshewsshielshiershiesshillshilyshimsshirrshistshivashiveshivsshlepshoatshoedshoershogsshojishoolshoonshoosshorlshornshoteshottshoyushrisshtikshuckshulnshulsshunsshuteshyersialssibbssibylsicessickssieursiftssigilsikersikessildssilexsillssilossiltssiltysilvasimarsimassimpssinessinhssipedsipessireesiressirrasirupsisalsisessissysitupsitussiversixmosixtesizarsizerskagsskaldskatsskeanskeedskeenskeesskeetskegsskeinskelmskelpskeneskepsskewsskieyskimoskimsskintskirlskirrskiteskiveskoalskoshskuasskyedskyeyslagsslakeslankslatsslatyslawsslewsslierslilyslimsslipesliptsloesslogssloidslojdslopssloydslubssluedsluessluffslurbslursslyerslypesmaltsmarmsmazesmeeksmerksmewssmithsmogssmoltsmotesmutssnafusnakysnarksnashsnathsnawssneapsnecksnedssnellsnibssnicksnipssnitssnogssnoodsnooksnoolsnootsnotssnubssnugssnyessoakssoavesockosoclesoddysodicsodomsofarsoftasoftssojassokessokolsolansoldisoldosoledsoleisolonsolumsolussomassondesonessonlysonnysonsysooeysookssootssophssophysoporsoppysorassorbssordssorelsorersoressorgosornssorussothssotolsoughsoukssourssowarsoyassoyuzsozinspacyspadospaedspaesspahispailspaitspakespalespallspangspatsspaysspeanspeelspeerspeilspeirspicaspickspierspiffspiksspilespirtspiryspitzspivssplayspodespoorspragspratspritspruesprugspudsspuedspuesspumespumyspunksputasquawsquegsquibstadestagystaigstanestangstaphsteadsteeksteinstelastelesterestetsstichstiedstiesstilestiltstimestimystipestirkstirpstoaestoaistoasstoatstobsstogystomastookstopestoptstossstoupstourstowpstowsstrewstriastropstrowstroystrumstullstumsstunsstupesturtstyedstyesstylistymysubahsubassubersuckssucresuddssudorsudsysuedesuerssuetssuetysughssuintsulcisulfosulkssullysulussumacsummasumossumpssunnasunnssupessuprasurahsuralsurassurdssurersurfysurgysurrasuttaswageswagsswailswainswaleswamiswamyswangswankswardswareswarfswartswashswatsswaysswedesweerswigsswinkswissswithswiveswobsswopsswotsswounsyceesycessykessylissylphsylvasyncssyphssyrensysoptabertabestabidtablatabortabuntabustacestacettachetachstactstaelstafiatahrstainstajestakintalartalastalcstalertalkytaluktalustamaltamestamistammytampstangstankatansytantotapirtapistardotaredtarestargetarnstaroctaroktarostarpstarretarrytarsitartytassetatartatertatestattytaupetautstawedtawertawietawsetaxertaxustazzatazzeteakstealsteatstechytectateelsteemsteensteffsteguateiidteindtelaetelesteliatelicteloitelostempitenchteniatenontentytepaltepastepeetepoyteraitercetergaterneterraterryterseteslatestatethsteuchteughtewedtexasthacktharmthebethecathegntheinthensthermthewsthewythillthinethiolthirltholethorothorpthousthrawthripthroethrumthudsthujathunkthurlthuyathymithymyticaltidedtiffstigontikestikistilaktilertillstilthtincttineatinedtinestingstinnytintstipistippytirlstirostitertitistitretoadytoddytoffstoffytoftstofustogaetoguetoiletoilstoitstokaytokedtokertokestolantolastoledtolestollstolustolyltomantomestommytonditondotonertoneytongatonustoonstootstopedtopeetopertopestophetophitophstopistopoitopostoquetorahtorastorcstorestorictoriitorostorottorsetorsitorsktortetortstotedtotertotestousetoutstowietownytoyertoyontoyostragitraiktramstranktranqtranstrapttrasstravetreedtreentrekstresstretstrewstreystriactricetriertrigotrigstriketrinetrioltroaktrocktrodetroistroketromptronatronetrooztrothtrotstrowstroystruedtruestrugstrulltrymatsadetsaditsarstskedtsubatubaetubaltubastubedtubertufastuffstuftstuftytulestumidtumpstunastungstunnytupiktuqueturdsturfsturfyturksturpstushytuskstuteetuttituttytutustuyertwaestwaintwangtwiertwilltwinytwirptwixttwyertyeestyerstynedtynestypaltypeytypictypostyppstyredtyrostythetzarsuhlanukaseulamaulansulemaulnadulnaeulnarulnasulpanulvasumbelumberumbosumbraumiacumiakumiaqumpedunaisunaptunarmunaryunausunbanunbarunbidunboxuncapunciauncosuncoyuncusundeeunfedunfixungotunhatunhipunlayunledunletunmanunmewunmixunpegunpenunpinunrigunripunsayunsetunsewunsexunwitunwonupbowupbyeupdosupdryupenduplituraeiurareurariuraseurateurbiaurealureasuredoureicurgerurialursaeusneausqueusuryuteriutileuvealuveasuvulavacuavagalvagusvailsvairsvakilvalesvalsevandavanedvanesvangsvarasvariavarixvarnavarusvarvevasalvastsvastyvaticvatusvauntvealsvealyveenaveepsveersveeryvegieveinyvelarveldsveldtvelumvenaevenalvendsvengeveninversoverstvertsvertuvestavetchvexervexesvexilviandvicedvichyviersviewyvigasvilervillivillsvimenvinalvinasvincavinedvinicvinosviolsvireoviresvirgaviridvirlsvirtuvisedvisesvitaevittavivasvizirvizorvlogsvocesvodunvogievoilavoilevolarvoledvolesvoltavoltevoltivolvavomervowervroomvrouwvrowsvuggsvuggyvughsvulgowackewackowackswaddywadedwaderwadiswaffswaftswahoowaifswainswairswakedwakerwaledwalerwaleswallawallywameswamuswaneswaneywanlywaredwarkswarpswartywashywaspywastswatapwattswaughwaukswaulswaveywawlswaxenwaxerwealdwealsweanswebbyweberwechtwedelwedgyweensweestweetsweftsweirswekaswelchweldswellywelshwenchwendswennywestswetlywhamowhamswhangwhapswhatswhaupwhealwheenwheepwhelkwhelmwhelpwhenswhetswhewswheyswhidswhigswhinswhiptwhirrwhirswhishwhitswhitywhompwhoofwhopswhortwhosowhumpwiddywideswifedwifeswiftywiganwiggywightwikiswilcowildswiledwileswillswillywiltswincewinedwineywingywinoswinzewirerwirrawisedwiseswishawispswistswitanwitedwiteswithewithywivedwiverwizenwizeswoadswoaldwodgewofulwoldswolfswombswombywonkswontswoodswooerwoofswoolswoolywoopswooshwortswrackwrangwraptwrenswrickwriedwrierwrieswrothwryerwurstwussywyledwyleswyndswynnswytedwytesxebecxeniaxenicxenonxericxerusxylanxylemxylolxylylxystixystsyacksyaffsyageryagisyahooyairdyamenyamunyangsyanksyapokyaponyareryaudsyauldyaupsyawedyawlsyawpsyeansyecchyechsyechyyeggsyelksyentayenteyerbayerksyesesyetisyettsyeuksyeukyyikesyillsyinceyipesyirdsyirrsyirthylemsyobboyocksyodhsyodleyogasyogeeyoghsyogicyoginyogisyokedyokesyolksyolkyyomimyonicyonisyoresyournyouseyowedyowesyowieyowlsyuansyucasyucchyucksyugasyulanyulesyuponyurtayurtszairezamiazanzazappyzarfszaxeszayinzazenzealszebeczebuszeinszerkszestszetaszibetzillszincszincyzinebzingszingyzinkyziramzitiszizitzlotezlotyzoeaezoealzoeaszombizonerzonkszooidzookszoonszootyzorilzoriszowiezymes';
  for (let i = 0; i < WG_MORE.length; i += 5) WG_VALID.add(WG_MORE.slice(i, i + 5));
  const WG_BACK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z"/><path d="m17.5 9.5-5 5M12.5 9.5l5 5"/></svg>';
  const dayNo = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const dailyWord = day => WG_ANSWERS[(day * 7919) % WG_ANSWERS.length];

  Ameplay.register({
    id: 'word-guess',
    title: 'Five Letters',
    category: 'Puzzle',
    better: 'high',
    format: v => v + ' streak',
    width: 560,
    blurb: 'Find the hidden five-letter word in six guesses. Daily or unlimited.',
    help: 'Type a word and press <kbd>Enter</kbd> · <kbd>⌫</kbd> deletes · green = right spot · yellow = wrong spot · grey = not in the word',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="17" width="8" height="8" rx="2"/><rect x="17" y="17" width="8" height="8" rx="2" fill="currentColor" opacity=".3"/><rect x="28" y="17" width="8" height="8" rx="2"/><rect x="39" y="17" width="8" height="8" rx="2"/><rect x="50" y="17" width="8" height="8" rx="2" fill="currentColor" opacity=".3"/><rect x="6" y="28" width="8" height="8" rx="2" fill="currentColor"/><rect x="17" y="28" width="8" height="8" rx="2" fill="currentColor"/><rect x="28" y="28" width="8" height="8" rx="2"/><rect x="39" y="28" width="8" height="8" rx="2" fill="currentColor"/><rect x="50" y="28" width="8" height="8" rx="2"/><rect x="6" y="39" width="8" height="8" rx="2" fill="currentColor"/><rect x="17" y="39" width="8" height="8" rx="2" fill="currentColor"/><rect x="28" y="39" width="8" height="8" rx="2" fill="currentColor"/><rect x="39" y="39" width="8" height="8" rx="2" fill="currentColor"/><rect x="50" y="39" width="8" height="8" rx="2" fill="currentColor"/></svg>',
    css: kitCss('word-guess') + `
.gm-word-guess{justify-content:flex-start;gap:clamp(8px,1.6vw,12px);padding:clamp(12px,2.4vw,20px);border-radius:20px;background:#fff;color:#121213;font-family:'Helvetica Neue',Arial,sans-serif}
.gm-word-guess .wg-bar{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.gm-word-guess .seg{background:#f0f1f2}
.gm-word-guess .seg button[aria-pressed="true"]{color:#121213;box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(63,125,57,.6)}
.gm-word-guess .wg-hard{display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 14px;border:0;border-radius:999px;background:#f0f1f2;color:#5b5d60;font:700 13.5px/1 'Helvetica Neue',Arial,sans-serif;cursor:pointer;touch-action:manipulation}
.gm-word-guess .wg-hard::before{content:"";width:28px;height:16px;border-radius:999px;background:#878a8c;box-shadow:inset -12px 0 0 2px #fff;transition:background .2s,box-shadow .2s}
.gm-word-guess .wg-hard[aria-pressed="true"]{color:#121213}
.gm-word-guess .wg-hard[aria-pressed="true"]::before{background:#6aaa64;box-shadow:inset 12px 0 0 2px #fff}
.gm-word-guess .wg-info{margin:-2px 0 0;padding-bottom:10px;width:100%;text-align:center;border-bottom:1px solid #d3d6da;font-size:13px;font-weight:700;color:#5b5d60;font-variant-numeric:tabular-nums}
.gm-word-guess .wg-grid{display:grid;gap:5px;width:clamp(200px,calc((100dvh - 540px) * .83),330px);max-width:100%}
.gm-word-guess .wg-grid.fresh{animation:gmWgIn .4s var(--ease)}
.gm-word-guess .wg-row{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.gm-word-guess .wg-row.shake{animation:gmWgShake .4s}
.gm-word-guess .wg-tile{aspect-ratio:1;display:grid;place-items:center;border:2px solid #d3d6da;border-radius:0;background:#fff;color:#121213;font:700 clamp(22px,5.8vw,32px)/1 'Helvetica Neue',Arial,sans-serif;text-transform:uppercase}
.gm-word-guess .wg-tile.filled{border-color:#878a8c}
.gm-word-guess .wg-tile.pop{animation:gmWgPop .1s}
.gm-word-guess .wg-tile.flip{animation:gmWgFlip .26s linear}
.gm-word-guess .wg-tile.jump{animation:gmWgJump .55s var(--ease) both}
.gm-word-guess .wg-tile.correct{background:#6aaa64;border-color:#6aaa64;color:#fff}
.gm-word-guess .wg-tile.present{background:#c9b458;border-color:#c9b458;color:#fff}
.gm-word-guess .wg-tile.absent{background:#787c7e;border-color:#787c7e;color:#fff}
.gm-word-guess .wg-kb{display:flex;flex-direction:column;gap:8px;width:min(500px,100%)}
.gm-word-guess .wg-kr{display:flex;justify-content:center;gap:6px}
.gm-word-guess .wg-kb button{flex:1 1 0;min-width:0;max-width:43px;height:58px;padding:0;display:grid;place-items:center;border:0;border-radius:4px;background:#d3d6da;color:#121213;font:700 14px/1 'Helvetica Neue',Arial,sans-serif;text-transform:uppercase;cursor:pointer;touch-action:manipulation}
.gm-word-guess .wg-kb button.wide{flex-grow:1.55;max-width:66px;font-size:12px}
.gm-word-guess .wg-kb button:active{filter:brightness(.9)}
.gm-word-guess .wg-kb button.correct{background:#6aaa64;color:#fff}
.gm-word-guess .wg-kb button.present{background:#c9b458;color:#fff}
.gm-word-guess .wg-kb button.absent{background:#787c7e;color:#fff}
@media (max-width:640px){.gm-word-guess .wg-grid{width:clamp(200px,calc((100dvh - 500px) * .83),330px)}}
@media (max-width:420px){.gm-word-guess .wg-kb button{height:48px}.gm-word-guess .wg-kr{gap:4px}.gm-word-guess .seg button{padding:0 11px}.gm-word-guess .wg-hard{padding:0 11px}}
@keyframes gmWgIn{from{opacity:0;transform:translateY(8px)}}
@keyframes gmWgPop{50%{transform:scale(1.1)}}
@keyframes gmWgFlip{0%{transform:rotateX(0);animation-timing-function:ease-in}50%{transform:rotateX(90deg);animation-timing-function:ease-out}100%{transform:rotateX(0)}}
@keyframes gmWgJump{40%{transform:translateY(-16px)}70%{transform:translateY(2px)}}
@keyframes gmWgShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
`,
    mount(root, api) {
      const FLIP = 260, RANK = { absent: 1, present: 2, correct: 3 }, STATES = ['correct', 'present', 'absent'];
      const saved = api.load() || {};
      let streak = Math.max(0, saved.streak | 0), recent = Array.isArray(saved.recent) ? saved.recent : [];
      let dStreak = Math.max(0, saved.dStreak | 0), dLast = saved.dLast | 0, live = !!saved.live;
      let daily = saved.daily && typeof saved.daily === 'object' && Array.isArray(saved.daily.g) ? saved.daily : null;
      const sel = { mode: saved.mode === 'unl' ? 'unl' : 'daily' };
      let hard = !!saved.hard;
      const persist = () => api.save({ streak, recent, dStreak, dLast, daily, live, mode: sel.mode, hard });
      if (live) {
        live = false;
        if (streak > 0) api.timeout(() => api.toast('Unfinished word counted as a loss'), 600);
        streak = 0; persist();
      }
      const key = k => k === '>' ? '<button type="button" tabindex="-1" class="wide" data-k="enter">Enter</button>'
        : k === '<' ? `<button type="button" tabindex="-1" class="wide" data-k="back" aria-label="Delete">${WG_BACK}</button>`
        : `<button type="button" tabindex="-1" data-k="${k}">${k}</button>`;
      root.innerHTML = `<div class="wg-bar"><button type="button" tabindex="-1" class="wg-hard" aria-pressed="false">Hard mode</button></div><p class="wg-info"></p>
        <div class="wg-grid">${('<div class="wg-row">' + '<div class="wg-tile"></div>'.repeat(5) + '</div>').repeat(6)}</div>
        <div class="wg-kb">${['qwertyuiop', 'asdfghjkl', '>zxcvbnm<'].map(r => `<div class="wg-kr">${[...r].map(key).join('')}</div>`).join('')}</div>`;
      const grid = root.querySelector('.wg-grid'), kb = root.querySelector('.wg-kb'), rows = [...grid.children], tiles = rows.map(r => [...r.children]);
      const hardB = root.querySelector('.wg-hard'), info = root.querySelector('.wg-info'), barEl = root.querySelector('.wg-bar');
      const keys = {};
      kb.querySelectorAll('[data-k]').forEach(b => { keys[b.dataset.k] = b; });
      let answer = '', row = 0, cur = '', busy = false, over = false, known = {}, hist = [], gen = 0;
      const curStreak = () => sel.mode === 'daily' ? dStreak : streak;
      const setInfo = () => {
        hardB.setAttribute('aria-pressed', String(hard));
        info.textContent = (sel.mode === 'daily' ? `Daily word · ${new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · daily streak ${dStreak}` : `Unlimited · win streak ${streak}`) + (hard ? ' · hard' : '');
        api.score(curStreak());
      };

      function clearBoard() {
        row = 0; cur = ''; busy = false; over = false; known = {}; hist = []; gen++;
        tiles.flat().forEach(t => { t.className = 'wg-tile'; t.textContent = ''; t.style.animationDelay = ''; });
        Object.values(keys).forEach(b => b.classList.remove(...STATES));
        restart(grid, 'fresh');
      }
      function markKeys(guess, res) {
        res.forEach((s, i) => {
          const k = guess[i];
          if (known[k] && RANK[known[k]] >= RANK[s]) return;
          known[k] = s;
          keys[k].classList.remove(...STATES);
          keys[k].classList.add(s);
        });
      }
      function begin() {
        clearBoard();
        if (sel.mode === 'daily') {
          const day = dayNo();
          answer = dailyWord(day);
          if (!daily || daily.day !== day || daily.g.some(g => typeof g !== 'string' || g.length !== 5)) daily = { day, g: [], done: false, won: false };
          if (dLast < day - 1) dStreak = 0;
          daily.g.slice(0, 6).forEach((g, r) => {
            const res = scoreGuess(g, answer);
            tiles[r].forEach((t, i) => { t.textContent = g[i]; t.className = 'wg-tile filled ' + res[i]; });
            markKeys(g, res); hist.push([g, res]);
          });
          row = Math.min(5, daily.g.length);
          if (daily.done || daily.g.length >= 6) { over = true; daily.done = true; const my = gen; api.timeout(() => { if (my === gen) dailyDone(); }, 350); }
        } else {
          const pool = WG_ANSWERS.filter(w => !recent.includes(w));
          answer = pick(pool.length ? pool : WG_ANSWERS);
          recent = recent.concat(answer).slice(-150);
        }
        persist(); setInfo();
      }
      function switchMode(m) {
        if (sel.mode === 'unl' && live && !over) { live = false; streak = 0; api.toast('Word abandoned · streak reset'); }
        sel.mode = m; modeBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === m)));
        api.hideOverlay();
        begin();
      }

      const modeBar = segBar([['mode', [['daily', 'Daily'], ['unl', 'Unlimited']]]], sel, () => { const m = sel.mode; sel.mode = m === 'daily' ? 'unl' : 'daily'; switchMode(m); });
      barEl.prepend(modeBar);
      function type(ch) {
        if (busy || over || cur.length >= 5) return;
        const t = tiles[row][cur.length];
        cur += ch;
        t.textContent = ch;
        t.classList.add('filled');
        restart(t, 'pop');
      }
      function back() {
        if (busy || over || !cur.length) return;
        cur = cur.slice(0, -1);
        const t = tiles[row][cur.length];
        t.textContent = '';
        t.classList.remove('filled', 'pop');
      }
      function reject(msg) {
        restart(rows[row], 'shake');
        api.toast(msg); api.sfx('bad');
      }
      function submit() {
        if (busy || over) return;
        if (cur.length < 5) return reject('Not enough letters');
        if (!WG_VALID.has(cur)) return reject('Not in word list');
        if (hard) { const m = hardMiss(cur, hist); if (m) return reject(m); }
        busy = true;
        const r = row, guess = cur, res = scoreGuess(guess, answer), my = gen;
        hist.push([guess, res]);
        if (sel.mode === 'daily') daily.g.push(guess); else live = true;
        persist();
        res.forEach((s, i) => {
          const t = tiles[r][i];
          api.timeout(() => { if (my !== gen) return; t.classList.remove('pop'); t.classList.add('flip'); }, i * FLIP);
          api.timeout(() => { if (my === gen) t.classList.add(s); }, i * FLIP + FLIP / 2);
        });
        api.sfx('tap');
        api.timeout(() => {
          if (my !== gen) return;
          markKeys(guess, res);
          if (guess === answer) win(r);
          else if (r === 5) lose();
          else { row++; cur = ''; busy = false; }
        }, 5 * FLIP + 30);
      }
      function win(r) {
        over = true;
        if (sel.mode === 'daily') { daily.done = true; daily.won = true; dStreak = dLast === daily.day - 1 ? dStreak + 1 : 1; dLast = daily.day; }
        else { streak++; live = false; }
        persist(); setInfo();
        const s = curStreak(), isBest = api.submit(s), my = gen;
        api.sfx('win');
        confetti(root, api);
        tiles[r].forEach((t, i) => { t.classList.remove('flip'); t.style.animationDelay = i * 90 + 'ms'; restart(t, 'jump'); });
        api.timeout(() => {
          if (my !== gen) return;
          if (sel.mode === 'daily') return dailyDone(isBest);
          api.overlay({
            kicker: isBest ? 'New best!' : 'Solved',
            title: ['Genius!', 'Magnificent!', 'Impressive!', 'Splendid!', 'Great!', 'Phew!'][r],
            text: `Solved in ${r + 1} ${r ? 'guesses' : 'guess'}${hard ? ' on hard mode' : ''}.`,
            stats: [['Word', answer.toUpperCase()], ['Win streak', streak], ['Best', api.best ?? '—']],
            button: 'Next word', onAction: begin
          });
        }, 1200);
      }
      function lose() {
        over = true;
        const lost = streak;
        if (sel.mode === 'daily') { daily.done = true; daily.won = false; dStreak = 0; }
        else { streak = 0; live = false; }
        persist(); setInfo();
        api.sfx('lose');
        const my = gen;
        api.timeout(() => {
          if (my !== gen) return;
          if (sel.mode === 'daily') return dailyDone();
          api.overlay({
            kicker: 'The word was',
            title: answer.toUpperCase(),
            text: lost ? `Your win streak of ${lost} ends here. A fresh word is waiting.` : 'A fresh word is waiting.',
            stats: [['Win streak', 0], ['Best', api.best ?? '—']],
            button: 'Next word', onAction: begin
          });
        }, 700);
      }
      function dailyDone(isBest) {
        const n = daily.g.length;
        api.overlay({
          kicker: isBest ? 'New best!' : daily.won ? 'Daily solved' : 'Daily missed',
          title: daily.won ? `Solved in ${n}` : answer.toUpperCase(),
          text: (daily.won ? '' : 'That was today’s word. ') + 'A new daily word arrives tomorrow. Unlimited mode has fresh words any time.',
          stats: [['Word', answer.toUpperCase()], ['Daily streak', dStreak], ['Best', api.best ?? '—']],
          button: 'Play unlimited', onAction: () => switchMode('unl'),
          secondary: 'See board'
        });
      }

      tap(hardB.parentNode, '.wg-hard', () => {
        if ((row > 0 || busy) && !over) return api.toast('Hard mode can only change before your first guess');
        hard = !hard; persist(); setInfo(); api.sfx('pop');
        api.toast(hard ? 'Hard mode: revealed hints must be used' : 'Hard mode off');
      });
      kb.addEventListener('pointerdown', e => {
        const b = e.target.closest('[data-k]');
        if (!b || e.button) return;
        e.preventDefault();
        const k = b.dataset.k;
        if (k === 'enter') submit(); else if (k === 'back') back(); else type(k);
      });
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) submit(); }
        else if (e.key === 'Backspace') { e.preventDefault(); back(); }
        else if (/^[a-z]$/i.test(e.key)) type(e.key.toLowerCase());
      });

      begin();
    }
  });
})();

