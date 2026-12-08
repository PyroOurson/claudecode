(() => {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HUES = ['#ff5d73', '#ffbe0b', '#3a86ff', '#26b37a', '#a855f7', '#ff8a3d', '#4cc9f0'];
  const myName = () => {
    try {
      const p = JSON.parse(localStorage.getItem('gameplay:profile'));
      const n = p && (p.username || p.displayName);
      if (n) return String(n).replace(/[<>&"']/g, '').slice(0, 16) || 'You';
    } catch (e) {}
    return 'You';
  };
  const tap = (el, sel, fn, lazy) => {
    let tch = false;
    el.addEventListener('pointerdown', e => { if (e.button) return; tch = lazy && e.pointerType === 'touch'; if (tch) return; const b = e.target.closest(sel); if (b && !b.disabled && el.contains(b)) { e.preventDefault(); fn(b, e); } });
    el.addEventListener('click', e => { if (e.detail && !tch) return; const b = e.target.closest(sel); if (b && !b.disabled && el.contains(b)) fn(b, e); });
  };
  let AUD = null;
  const tone = (api, f, d = .12, type = 'sine', v = .06, f2 = 0, delay = 0) => {
    if (api.muted) return;
    try {
      AUD = AUD || new (window.AudioContext || window.webkitAudioContext)();
      if (AUD.state === 'suspended') AUD.resume();
      const t = AUD.currentTime + delay, o = AUD.createOscillator(), g = AUD.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(AUD.destination); o.start(t); o.stop(t + d + .03);
    } catch (e) {}
  };
  const fanfare = api => [523, 659, 784, 1046].forEach((f, i) => tone(api, f, .22, 'triangle', .07, 0, i * .11));
  const sadTone = api => [392, 330, 262].forEach((f, i) => tone(api, f, .26, 'sine', .06, 0, i * .16));
  function confetti(root, api, n = 150) {
    const w = root.clientWidth, h = Math.max(root.clientHeight, 320), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.style.cssText = 'position:absolute;left:0;top:0;z-index:60;pointer-events:none;width:' + w + 'px;height:' + h + 'px';
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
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

  const TR_RAW = `
The quick brown fox jumps over the lazy dog.
Pack my box with five dozen liquor jugs.
How vexingly quick daft zebras jump!
Sphinx of black quartz, judge my vow.
Waltz, bad nymph, for quick jigs vex.
The early bird catches the worm, but the second mouse gets the cheese.
A stitch in time saves nine.
Actions speak louder than words.
Slow and steady wins the race.
Every cloud has a silver lining.
When the going gets tough, the tough get going.
Fortune favors the bold.
A journey of a thousand miles begins with a single step.
The pen is mightier than the sword.
Look before you leap, and think before you speak.
Where there is smoke, there is fire.
Rome was not built in a day, but they were laying bricks every hour.
Practice makes progress, and progress makes a champion.
The best time to plant a tree was twenty years ago. The second best time is now.
Honesty is the best policy, even when nobody is watching.
It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. | Jane Austen, Pride and Prejudice
It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the epoch of belief, it was the epoch of incredulity. | Charles Dickens, A Tale of Two Cities
Call me Ishmael. Some years ago, never mind how long precisely, having little or no money in my purse, and nothing particular to interest me on shore, I thought I would sail about a little and see the watery part of the world. | Herman Melville, Moby-Dick
To be, or not to be, that is the question: Whether 'tis nobler in the mind to suffer the slings and arrows of outrageous fortune, or to take arms against a sea of troubles and by opposing end them. | William Shakespeare, Hamlet
All the world's a stage, and all the men and women merely players; they have their exits and their entrances, and one man in his time plays many parts. | William Shakespeare, As You Like It
Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal. | Abraham Lincoln, Gettysburg Address
We hold these truths to be self-evident, that all men are created equal, that they are endowed by their Creator with certain unalienable Rights, that among these are Life, Liberty and the pursuit of Happiness. | Declaration of Independence
"Curiouser and curiouser!" cried Alice (she was so much surprised, that for the moment she quite forgot how to speak good English). | Lewis Carroll, Alice's Adventures in Wonderland
Once upon a midnight dreary, while I pondered, weak and weary, over many a quaint and curious volume of forgotten lore, while I nodded, nearly napping, suddenly there came a tapping, as of some one gently rapping, rapping at my chamber door. | Edgar Allan Poe, The Raven
I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived. | Henry David Thoreau, Walden
Hope is the thing with feathers that perches in the soul, and sings the tune without the words, and never stops at all. | Emily Dickinson
The only thing we have to fear is fear itself. | Franklin D. Roosevelt
There is nothing either good or bad, but thinking makes it so. | William Shakespeare, Hamlet
Better three hours too soon than a minute too late. | William Shakespeare, The Merry Wives of Windsor
The course of true love never did run smooth. | William Shakespeare, A Midsummer Night's Dream
You see, but you do not observe. The distinction is clear. | Arthur Conan Doyle, A Scandal in Bohemia
How often have I said to you that when you have eliminated the impossible, whatever remains, however improbable, must be the truth? | Arthur Conan Doyle, The Sign of the Four
It is a far, far better thing that I do, than I have ever done; it is a far, far better rest that I go to than I have ever known. | Charles Dickens, A Tale of Two Cities
I am no bird; and no net ensnares me: I am a free human being with an independent will. | Charlotte Bronte, Jane Eyre
Whenever you find yourself on the side of the majority, it is time to pause and reflect. | Mark Twain
I can resist everything except temptation. | Oscar Wilde, Lady Windermere's Fan
We are all in the gutter, but some of us are looking at the stars. | Oscar Wilde, Lady Windermere's Fan
I wandered lonely as a cloud that floats on high o'er vales and hills, when all at once I saw a crowd, a host, of golden daffodils. | William Wordsworth
Shall I compare thee to a summer's day? Thou art more lovely and more temperate. | William Shakespeare, Sonnet 18
O Captain! My Captain! our fearful trip is done, the ship has weather'd every rack, the prize we sought is won. | Walt Whitman
Two roads diverged in a yellow wood, and sorry I could not travel both and be one traveler, long I stood and looked down one as far as I could to where it bent in the undergrowth. | Robert Frost, The Road Not Taken
The tortoise and the hare agreed to race to the old oak at the end of the lane. The hare sprinted ahead, grew bored, and fell asleep in the sun, while the tortoise plodded on and crossed the line first.
A shepherd boy who cried wolf for fun soon found that nobody came when a real wolf appeared. Lies, even small ones, cost us the trust we need most.
The fox looked up at the grapes hanging high on the vine, jumped a few times, and finally walked away muttering that they were probably sour anyway.
An ant worked all summer carrying grain to its nest, while a grasshopper sang in the grass. When winter came, only one of them had dinner.
Honey bees communicate by dancing. A bee that finds flowers returns to the hive and waggles in a figure eight, and the angle and length of the waggle tell her sisters where to fly.
The octopus has three hearts, blue blood, and nine brains if you count the small cluster of nerve cells in each of its eight arms.
A group of crows is called a murder, a group of owls is called a parliament, and a group of flamingos is called a flamboyance.
Lightning is hotter than the surface of the sun, reaching about 30,000 degrees Celsius for a split second before the air around it explodes into thunder.
Sound travels about 343 meters per second in air, which means you can estimate how far away a storm is by counting the seconds between the flash and the boom.
Water is strange. It expands when it freezes, which is why ice floats, and that simple fact is the reason lakes freeze from the top down and fish survive the winter.
The human heart beats around 100,000 times a day, pumping blood through about 100,000 kilometers of vessels. That is enough to circle the Earth two and a half times.
A single cloud can weigh more than a million kilograms, yet it floats because that weight is spread across billions of tiny droplets in a huge volume of air.
Deep in the ocean, where sunlight never reaches, many animals make their own light. Jellyfish, squid, and anglerfish glow to hunt, to hide, and to find one another in the dark.
Tardigrades, also known as water bears, are microscopic animals that can survive freezing, boiling, radiation, and even the vacuum of outer space by curling into a dry ball.
The Amazon rainforest produces a great deal of the planet's oxygen, but it also uses most of it. Its real gift to the world is rain, climate control, and an enormous variety of life.
Bamboo is a grass, not a tree, and some species can grow almost a meter in a single day. Forests of it sway and creak like a ship at sea.
Mount Everest grows about four millimeters taller every year because the two great plates of rock beneath the Himalayas are still pressing together.
Venus spins so slowly that one day there lasts longer than one year. It also spins backward, so the sun rises in the west and sets in the east.
Saturn is so light for its size that, if you could find a bathtub big enough, the whole planet would float. Its rings are mostly chunks of ice, some as small as sand and some as big as houses.
Light from the sun takes about eight minutes to reach the Earth. When you look at the night sky, you are seeing stars as they were years, centuries, or even millennia ago.
The first computer bug was a real moth found trapped in a relay of the Harvard Mark II in 1947. The operators taped it into their logbook with the note: first actual case of bug being found.
Early computers filled entire rooms and had less power than a modern calculator. Today, the phone in your pocket can perform billions of operations every second.
A password should be long rather than complicated. Four unrelated words strung together are easier to remember and much harder to crack than a short jumble of symbols.
When you press a key, a tiny switch closes, a signal races along a wire, and a program somewhere decides what to do with it. All of this happens in a few thousandths of a second.
The internet is not a cloud. It is a vast tangle of cables, some of them lying on the ocean floor, carrying light from one continent to another in a fraction of a second.
Good code is like a good recipe: short, clear, and easy to follow. If you need a long note to explain a line, the line probably needs to be rewritten.
Before you trust a message that asks for money or a password, stop and check. Real companies do not rush you, and a scam always does.
To make a simple tomato sauce, warm olive oil in a pan, add chopped garlic for thirty seconds, pour in a can of crushed tomatoes, and simmer gently with a pinch of salt for twenty minutes.
Bread needs only four things: flour, water, salt, and yeast. The rest is time and patience, because the dough does most of the work while you are asleep.
Always taste as you cook. Salt wakes up flavor, acid brightens it, fat carries it, and heat changes everything, so adjust a little at a time.
Rice should be rinsed until the water runs clear, then cooked with exactly as much water as it needs. Once the lid is on, resist the urge to peek.
A cup of strong black coffee contains about 95 milligrams of caffeine, while a cup of green tea has roughly a third of that. Both are best enjoyed slowly.
Chocolate comes from the seeds of the cacao tree. The seeds are fermented, dried, roasted, and ground, then blended with sugar and milk to make the bar in your hand.
The smell of fresh bread, rain on warm pavement, and a pine forest in the morning can all bring back memories we thought we had lost.
A good map shows you where you are, where you want to go, and what lies in between. A great map also tells you which roads are worth taking just for the view.
The Great Wall of China is not one continuous wall. It is a series of walls, towers, and natural barriers built by many dynasties over more than two thousand years.
Venice is built on more than a hundred small islands, linked by about four hundred bridges. There are no cars in the old city, so everything travels by boat or on foot.
Iceland sits on the line between two tectonic plates, so it has glaciers, geysers, hot springs, and volcanoes all within a few hours' drive of each other.
The Sahara is the largest hot desert in the world, about the size of the United States. Only a small part of it is sand dunes; most of it is rock, gravel, and dry plains.
The Nile flows north for more than 6,600 kilometers, from the highlands of East Africa to the Mediterranean Sea. For thousands of years, the farms of Egypt depended on its yearly flood.
Tokyo is the largest city in the world by population, home to more than thirty million people in its wider area, yet its streets are famously clean and its trains are famously on time.
Canada has more lakes than any other country in the world. If you stood at a map and counted them all, you would be there for a very long time.
The Pacific Ocean is larger than all of the land on Earth put together. It is so deep in places that Mount Everest could sink beneath the surface with more than two kilometers to spare.
The ancient Romans built roads so well that some of them are still in use two thousand years later. They laid stone on gravel on sand, and built a gentle curve into every surface so that water ran off.
Long before there were clocks, people measured time with shadows. A simple stick in the ground, a sundial, was good enough to tell the hours on a bright day.
The printing press, invented around 1440, let people copy a book in days instead of months. Within fifty years, millions of books were circulating across Europe, and ideas spread faster than ever.
In 1969, two astronauts walked on the surface of the Moon while a third circled above. The computer that guided them had less memory than a modern greeting card.
The pyramids of Giza were built more than four thousand five hundred years ago, and for almost four thousand years the largest of them was the tallest building on the planet.
Gutenberg, Galileo, Newton, and Darwin all changed how we see the world, and each of them started with the same thing: a curious mind and a stubborn willingness to look closely.
Cleopatra lived closer in time to the first iPhone than to the building of the Great Pyramid. History is longer than it feels, and our own era is only a small part of it.
Samurai in feudal Japan followed a code of honor called bushido, which valued loyalty, courage, discipline, and skill in both the sword and the brush.
A marathon is 42.195 kilometers long, a distance first fixed at the 1908 Olympic Games in London so that the race could start at the castle and finish in front of the royal box.
Basketball was invented in 1891 by a teacher who nailed two peach baskets to the walls of a gym and wrote down thirteen simple rules for his students to follow.
In tennis, the scoring goes love, fifteen, thirty, forty, and game. Nobody is completely sure why, but many people think it comes from the quarters of a clock face.
A perfect score in ten-pin bowling is 300, which requires twelve strikes in a row. Even the best players in the world manage it only a few times in a lifetime.
The first modern Olympic Games were held in Athens in 1896, with 14 nations and 241 athletes. Today, more than 200 nations send over ten thousand athletes to each summer edition.
Good teams are not built from the best players. They are built from players who trust each other, pass the ball, and play for the name on the front of the shirt.
A violin has four strings, a guitar usually has six, and a piano has eighty-eight keys, but behind each of them is a person who practiced the same simple passage a thousand times.
The beat of a song is like a heartbeat. Tap your foot to it, and you will find that the whole room begins to move in the same rhythm without anybody planning it.
Painting a landscape takes more than copying what you see. You have to decide what to leave out, where to put the light, and which small detail will make a stranger feel they have been there.
Every great story has the same few bones: someone wants something, something stands in the way, and the person has to change to get it. Everything else is decoration.
A library is a quiet place full of loud ideas. Every shelf holds thousands of voices waiting for someone to open a cover and let them speak.
Film is made of still pictures shown so quickly that your eyes cannot separate them. At twenty-four frames per second, a thousand photographs become a moving horse, a kiss, a chase across the rooftops.
The road to the lighthouse was long and narrow, and the wind pushed against us the whole way. When the lamp finally swept over the rocks, nobody said a word.
She had never seen snow before, and she stood at the window for an hour watching it settle on the garden, the fence, and the old bicycle that nobody had ridden since summer.
The train pulled out of the station at exactly seven o'clock, and the platform slowly emptied. He folded his ticket into his pocket, leaned back, and watched the city turn into fields.
There was a small bakery on the corner of the street, and every morning the smell of warm bread rolled out the door and down the hill, waking the neighbors one by one.
At the top of the hill there stood a crooked little house with a green door, and in its garden grew roses that no one remembered planting.
The rain began softly, a whisper on the roof, and then it came down in sheets. We sat on the porch with cups of tea and watched the street turn into a river.
When the power went out, the whole building went quiet. Then someone lit a candle, someone else found a deck of cards, and by midnight the hallway was full of laughter.
The old clock in the hall had not worked for years, but nobody dared to take it down. It reminded us that some things are worth keeping simply because they were always there.
He opened the letter slowly, afraid of what it might say. It was only three lines long, and by the end of the last one he was smiling so widely that his cheeks hurt.
The market was loud and crowded, with stalls piled high with oranges, spices, and bright cloth. A boy in a red cap ran between the carts carrying a tray of warm sesame bread.
Under the bridge, the river moved slowly, brown and heavy after the rain. A heron stood in the shallows, so still that you could almost mistake it for part of the bank.
The lake was as smooth as glass at dawn. We pushed the canoe out without a sound, and the only thing that moved was the mist rising slowly off the water.
It started as a small idea in a notebook, one line in the corner of a page, and over the next ten years it turned into a company, a team of two hundred people, and a product used in forty countries.
The best way to learn something new is to teach it to someone else. Explaining an idea out loud shows you right away which parts you really understand and which parts you only thought you did.
You do not need to be great to start, but you do need to start to be great. Every expert you admire was once a beginner who kept showing up on the days when they did not feel like it.
Sleep is not wasted time. While you rest, your brain sorts the day's memories, clears out waste, and gets ready to learn again. A tired mind is a slow mind, no matter how hard it tries.
Drinking water, walking outside, and talking with a friend are three of the cheapest ways to feel better, and almost no one does them as often as they should.
A balanced day has room for work, play, food, rest, and people you love. If one of them is missing for too long, the others start to wobble.
Typing fast is not about moving your fingers faster. It is about looking ahead, keeping a steady rhythm, and trusting your hands to know where the letters are.
Speed comes from accuracy. If you slow down just enough to avoid mistakes, you will soon find that you are going faster than when you rushed and kept stopping to fix them.
Posture matters when you type. Keep your wrists straight, your shoulders relaxed, and your eyes on the screen, and you will be able to practice for much longer without getting tired.
Fifty words per minute is good, eighty is excellent, and over a hundred puts you among the fastest typists in the world. Every level starts with the same thing: a few minutes of practice every day.
The home row keys are A, S, D, F for the left hand and J, K, L, and semicolon for the right. Small bumps on the F and J keys help your fingers find their place without looking.
Remember to breathe. When you are racing against the clock, it is easy to hold your breath and tighten your arms. Loose hands and a calm mind are faster than tense ones.
The fastest typist in the world has been measured at over 200 words per minute, but even that number belongs to a short burst. The real skill is staying fast for a whole page.
In a race, the car that wins is not always the fastest one. It is the one that makes the fewest mistakes, stays calm in the last corner, and never stops believing that the finish line is close.
The engine roared, the lights turned green, and the whole field launched down the track in a cloud of smoke and noise. Within seconds, the leader had already pulled away.
A good pit stop takes less than three seconds. Four tires are changed, the car is refueled in some series, and the driver is back on the track before the crowd has finished gasping.
The race was decided on the final lap. Two cars went into the last corner side by side, and by the time the dust cleared, a tiny gap of only a few centimeters separated the winner from second place.
Champions are made in the quiet hours when nobody is watching: the early mornings, the late evenings, and the long drives home after a bad day when they promised themselves to try again.
Small habits repeated every day add up to big results. One page a day makes a book each year, one mile a day makes a marathon each month, and one kind word a day changes a whole life.
Kindness costs nothing, yet it is worth more than almost anything you can buy. A single smile can turn around a stranger's morning, and a single thank you can make someone's whole week.
To solve a hard problem, break it into small pieces. Solve the first one, then the next, and soon you will look back and wonder why the whole thing ever seemed so scary.
Failure is just information. The scientist whose experiment goes wrong learns something new, and the person who falls off a bike learns exactly how not to fall next time.
Wind turbines turn the movement of air into electricity. A single large turbine can power hundreds of homes, and the blades can be longer than a jumbo jet's wings.
Solar panels are made from thin slices of silicon that release tiny electric charges when sunlight hits them. In one hour, the sun sends the Earth more energy than humanity uses in a whole year.
A recycled aluminum can be back on the shelf as a brand new can in as little as sixty days, and making it uses only five percent of the energy needed to produce one from raw ore.
Trees talk to one another. Under the forest floor, a network of fungus threads links their roots, letting them share water, sugar, and even warnings about insects.
The blue whale is the biggest animal that has ever lived. Its heart is the size of a small car, its tongue weighs as much as an elephant, and its call can be heard hundreds of kilometers away.
Penguins cannot fly, but they are superb swimmers. Some species dive deeper than five hundred meters and stay underwater for over twenty minutes while hunting for fish.
Elephants are among the few animals that seem to mourn their dead. Herds have been seen returning to the bones of a lost friend, touching them gently with their trunks.
A cheetah can go from zero to one hundred kilometers per hour in about three seconds, but it can keep up that speed for only a few hundred meters before it has to rest.
Hummingbirds beat their wings up to eighty times a second, and they are the only birds that can fly backward. To fuel such a life, they must feed dozens of times an hour, all day long.
Dogs can smell thousands of times better than we can. A bloodhound can follow a trail that is several days old, and some dogs can even detect illness by scent alone.
Cats spend about two thirds of their lives asleep, which means a ten-year-old cat has been awake for a little over three years. They save their energy for a few moments of brilliant mischief.
There are more stars in the universe than grains of sand on all the beaches of the Earth. Each one is a sun, and many of them have planets circling them in the dark.
The Milky Way is the galaxy where we live. It contains hundreds of billions of stars, and our sun is just one of them, about two thirds of the way out along one of the spiral arms.
Black holes are not really holes. They are places where so much matter has been squeezed into so small a space that nothing, not even light, can climb out of their gravity.
A day on Mars is only about forty minutes longer than a day on Earth, which is why the scientists who drive the rovers set their wristwatches to Martian time and adjust their sleep to match.
Astronauts on the space station see sixteen sunrises and sixteen sunsets every day, because they circle the planet once every ninety minutes at a speed of nearly twenty-eight thousand kilometers per hour.
Mathematics is the language of patterns. A sunflower, a seashell, and a galaxy all follow the same spiral, and a child with a pencil can discover it by adding each number to the one before.
Zero is one of the most important numbers ever invented. Without it, we could not write large numbers easily, balance a bank account, or run any of the computers that drive the modern world.
The number pi, the ratio of a circle's circumference to its diameter, never ends and never repeats. Computers have calculated it to trillions of digits, and there is still no pattern in sight.
A prime number can be divided only by one and itself. Two is the only even prime, and mathematicians have proven that there are infinitely many primes, so the list never comes to an end.
If you fold a piece of paper in half fifty times, it would be thick enough to reach almost as far as the sun. Of course, you cannot really fold it more than seven or eight times, but the math is still amazing.
The first email was sent in 1971, the first text message in 1992, and the first photo shared on the web in 1992 as well. Since then, the pace of change has only grown faster.
Radio waves, microwaves, visible light, and X-rays are all forms of the same thing: electromagnetic waves. The only difference between them is how quickly they wiggle.
The compass works because the Earth is a giant magnet. The needle lines up with the invisible field, pointing the way for sailors, hikers, and pilots who have no other signs to follow.
Glass is made by melting sand at very high temperatures. When it cools, it becomes hard and clear, and it can be shaped into windows, lenses, bottles, and screens.
The invention of the bicycle gave ordinary people the freedom to travel farther than their feet could carry them, and for many families in the early twentieth century it was the first vehicle they ever owned.
A lighthouse does not just shine a light. Its lens bends the beam into a narrow ray, and the rotation of the lens makes each lighthouse flash in a pattern that sailors can recognize at night.
The first photographs needed several hours of exposure, so people in them had to sit perfectly still. That is one reason why so many old portraits show serious faces and no smiles.
Maps from the age of exploration were full of sea monsters and blank spaces, but they were also works of art, drawn by hand with the finest ink and sometimes decorated with gold.
Chess was invented in India more than fifteen hundred years ago, and over the centuries it traveled to Persia, to Arabia, and to Europe, changing a little with every new country that adopted it.
Jigsaw puzzles were first made as maps cut into pieces to teach children geography. Today, they are enjoyed by millions of people who like to relax by finding where each piece fits.
Origami is the art of folding paper into shapes without cutting or gluing. From a simple square, a patient hand can make a crane, a frog, a boat, or a flower with a hundred petals.
Chewing gum was originally made from the sap of a tropical tree. Today, most gum is made from synthetic rubber, but the old trees are still tapped in a few places in Central America.
Honey never spoils. Archaeologists have found pots of honey in ancient Egyptian tombs that are over three thousand years old, and the honey was still perfectly good to eat.
Popcorn pops because each kernel holds a drop of water inside a hard shell. When it is heated, the water turns to steam, pressure builds, and the kernel bursts inside out.
Bananas are berries but strawberries are not. In the strict language of botany, a berry grows from a single flower with one ovary, and by that rule bananas, grapes, and tomatoes all qualify.
A rainbow is a full circle, but from the ground we usually see only the top half. If you ever fly high enough in an airplane on a rainy day, you may see the whole ring around the shadow of the plane.
The first rule of the road is to be seen and to see. Slow down at corners, look both ways twice, and never assume that the driver of the car has noticed you.
Packing for a trip is easy once you know the rule: lay out everything you think you need, then put half of it back. You will return home with clean clothes you never wore.
The best part of any journey is not the arrival but the small surprises along the way: a friendly stranger, a hidden cafe, a view that is not in any guidebook at all.
Mountains teach patience. You cannot rush a climb, and the summit is always farther than it looks. But when you finally stand on top, the whole world is laid out below you like a map.
Every snowflake has six sides, yet no two are exactly alike. Each one forms as a tiny crystal floating through the clouds, and its shape records the temperature and humidity of its long, quiet journey.
The wind is not heard until it meets something: a tree, a wire, a chimney, a flag. In an empty desert at night, even a gale can be completely silent.
In the middle of a crowded city, a small park can feel like a different country. The traffic fades, the birds take over, and for a few minutes everything slows to the pace of a walking dog.
Thunderstorms usually form on warm afternoons, when rising air carries water vapor high into the sky and the vapor turns into towering clouds. By evening, the storm has often disappeared.
Coral reefs cover less than one percent of the ocean floor, but they are home to about a quarter of all marine species. They are often called the rainforests of the sea.
The Moon is slowly drifting away from the Earth at about the speed that your fingernails grow, nearly four centimeters each year. In a billion years, it will look noticeably smaller.
Every second, about four million tons of matter in the sun are turned into energy. And yet the sun is so enormous that it has enough fuel to keep shining for another five billion years.
Between 1 and 100, there are 25 prime numbers, 12 perfect squares or cubes, and exactly one number, 1, that is neither prime nor composite. Counting is the oldest game in the world!
At 9:45 a.m. on June 12th, 2023, the 14-car convoy left the garage, turned left at Elm Street, and headed 27.5 miles north to the track, arriving with 3 minutes to spare.
Our order #4821 includes 3 lamps, 12 chairs, and 2 tables, priced at $149.99, $39.50, and $210.00 each, with free shipping on anything over $500 (tax not included).
"Don't worry," she said, "we'll make it on time if we leave now; the traffic's light, the roads are dry, and my brother's driving, which means we'll arrive early!"
Ingredients: 2 cups flour, 1 tsp baking soda, 1/2 tsp salt, 3/4 cup sugar, 2 eggs, and 1 cup milk. Mix the dry items first, then fold in the wet ones until just combined.
Q: What has keys but cannot open locks? A: A piano! Q: What has a face and two hands but no arms or legs? A: A clock. Riddles are good practice for the fingers and the mind.
Remember: the meeting is at 3:30 p.m. in Room B-12 (not B-21). Bring your laptop, a pen, and last month's report; coffee and snacks will be provided by the front desk.
The password hint reads: first pet + birth year + favorite color. Keep it secret, keep it safe, and never share it with anyone, even if they say they work for tech support.
Whenever the weather turned cold, my grandmother would pull a heavy quilt from the cedar chest, and the whole house would smell of lavender and woodsmoke until spring finally returned.
The detective turned the key very slowly, listening for any sound from the room beyond. The door swung open on a perfectly tidy study, and yet something about it felt completely wrong.
Down by the harbor, the fishing boats rocked in the gray light, their nets heaped on the decks, their engines coughing awake one after another as the town slowly began its day.
Her first marathon felt like three different races: a joyful one for the first ten kilometers, a stubborn one in the middle, and a tearful, triumphant one in the last mile.
A good teacher is a lantern in the hallway. You may not notice the light while you are walking, but you remember how dark it was when it went out, and how far it showed you.
You cannot cross the sea merely by standing and staring at the water. You have to build the boat, learn the stars, trust your crew, and be willing to lose sight of land.
In the garden at dusk the fireflies came out, one by one, then in dozens, drifting above the lawn like slow sparks while the crickets tuned up for their long nightly concert.
When he was a boy, he took apart every clock in the house to see how it worked. Most of them never ran again, but by the age of twenty, he could repair any watch in the town.
The old library had a sliding ladder, a spiral staircase, and a smell like warm paper. It was the kind of place where a rainy afternoon could swallow a whole novel and a pot of tea.
Cooking for friends is a form of conversation. You listen to what they love, you add a pinch of something new, and when the plates come back empty, you know you have been heard.
If your keyboard feels slow, check your hands before you blame your fingers. Tense shoulders, stiff wrists, and a rushed mind each cost you a few words per minute without you noticing.
Most races are won in the first few seconds and lost in the last few meters. Start clean, stay smooth, and keep something in reserve for the final push to the line.
Thank you for typing along with me! Keep your eyes on the words ahead, let your hands do the work, and remember that every mistake you fix today is one you will not make tomorrow.
`;

  const TR_COLS = ['#e53935', '#1e88e5', '#43a047', '#fdb813', '#8e24aa', '#fb8c00', '#00acc1', '#ec407a'];
  const TR_GHOSTS = ['Turbo', 'Nitro', 'Comet', 'Blaze', 'Drift', 'Rocket', 'Zephyr', 'Bolt', 'Viper', 'Falcon', 'Sprint', 'Ranger'];
  const TR_QUOTES = TR_RAW.trim().split('\n').map(l => { const i = l.indexOf(' | '); return i < 0 ? [l, ''] : [l.slice(0, i), l.slice(i + 3)]; });
  const TR_CD = 4;
  const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10 > 3 ? 0 : n % 10]);
  const botF = (b, t) => { const u = t - b.r; return u <= 0 ? 0 : u + (.12 / .8) * (Math.cos(b.a) - Math.cos(.8 * u + b.a)) + (.07 / 2.1) * (Math.cos(b.b) - Math.cos(2.1 * u + b.b)); };
  const botP = (b, t) => b.v * botF(b, t);
  const mkBot = (w, total) => {
    const b = { w, r: .3 + rnd(60) / 100, a: Math.random() * 6.283, b: Math.random() * 6.283, acc: clamp(Math.round(99.2 - w / 45 + (Math.random() - .5) * 2.4), 82, 100) };
    const T = total / (w * 5 / 60);
    b.v = total / botF(b, T); b.fin = T;
    return b;
  };
  const prefixLen = (w, v) => { let k = 0; const m = Math.min(w.length, v.length); while (k < m && w[k] === v[k]) k++; return k; };

  function drawCar(g, x, cy, s, col, rot, moving, t) {
    g.save(); g.translate(x, cy); g.scale(s, s);
    if (moving) {
      for (let k = 0; k < 4; k++) {
        const ph = (t * 5 + k * .27) % 1;
        g.fillStyle = 'rgba(210,214,224,' + (.32 * (1 - ph)).toFixed(3) + ')';
        g.beginPath(); g.arc(-4 - ph * 22, 6 - k % 2 * 2, 1.6 + ph * 3.6, 0, 6.3); g.fill();
      }
    }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(28, 14, 29, 4, 0, 0, 6.3); g.fill();
    g.fillStyle = col; g.beginPath(); g.roundRect(0, -6, 56, 14, 5); g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.roundRect(0, 2, 56, 6, [0, 0, 5, 5]); g.fill();
    g.fillStyle = col; g.beginPath(); g.moveTo(12, -6); g.lineTo(19, -14); g.lineTo(36, -14); g.lineTo(46, -6); g.closePath(); g.fill();
    g.fillStyle = '#d3ebff'; g.beginPath(); g.moveTo(17, -6.5); g.lineTo(21.5, -12); g.lineTo(34, -12); g.lineTo(41, -6.5); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(28, -12, 1.5, 5.5);
    g.fillStyle = 'rgba(255,255,255,.78)'; g.fillRect(4, -1.5, 48, 2.2);
    g.fillStyle = '#20232b'; g.fillRect(-3, -12, 11, 2.6); g.fillRect(1, -10, 2.4, 5);
    g.fillStyle = '#fff3a0'; g.fillRect(52.5, -3, 3.5, 3.5);
    g.fillStyle = '#ff3b3b'; g.fillRect(0, -2, 2.4, 3);
    for (const wx of [12, 43]) {
      g.save(); g.translate(wx, 8);
      g.fillStyle = '#14161b'; g.beginPath(); g.arc(0, 0, 6.8, 0, 6.3); g.fill();
      g.fillStyle = '#c9ced8'; g.beginPath(); g.arc(0, 0, 3.5, 0, 6.3); g.fill();
      g.rotate(rot); g.fillStyle = '#6a7080'; g.fillRect(-3.5, -.8, 7, 1.6); g.fillRect(-.8, -3.5, 1.6, 7);
      g.restore();
    }
    g.restore();
  }

  const trCss = `
.gm-typeracer{align-items:stretch;justify-content:flex-start;gap:12px;min-height:0;padding:clamp(12px,2.2vw,22px);border-radius:20px;background:radial-gradient(120% 90% at 50% 0%,#2f64b8 0%,#173064 55%,#0d1b3a 100%);color:#fff;overflow:hidden;text-align:left}
.gm-typeracer .tr-hud{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}
.gm-typeracer .tr-title{display:flex;flex-direction:column;justify-content:center;margin-right:auto;font:900 13px/1.2 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.gm-typeracer .tr-title b{font-size:20px;letter-spacing:-.02em;color:#fff;text-transform:none}
.gm-typeracer .tr-chip{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:78px;padding:7px 12px;border-radius:14px;background:rgba(255,255,255,.13)}
.gm-typeracer .tr-chip .k{font-size:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.gm-typeracer .tr-chip .v{font-size:21px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.15}
.gm-typeracer .tr-chip .v.w{color:#ffd166}
.gm-typeracer .tr-track{position:relative;display:flex;justify-content:center}
.gm-typeracer .tr-track .g-canvas{background:#2f7d3a;border-radius:14px;box-shadow:0 6px 0 rgba(0,0,0,.28)}
.gm-typeracer .tr-cd{position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;font:900 clamp(40px,9vw,92px)/1 var(--sans);color:#fff;text-shadow:0 4px 0 rgba(0,0,0,.45),0 0 28px rgba(0,0,0,.4);letter-spacing:-.03em;text-align:center;padding:0 10px}
.gm-typeracer .tr-cd small{display:block;margin-top:6px;font-size:clamp(14px,2.4vw,20px);letter-spacing:0;text-shadow:0 2px 0 rgba(0,0,0,.45)}
.gm-typeracer .tr-cd.pop span{animation:trPop .5s var(--spring,ease-out)}
@keyframes trPop{from{transform:scale(1.6);opacity:0}to{transform:none;opacity:1}}
.gm-typeracer .tr-card{position:relative;padding:18px 22px 16px;border-radius:20px;background:#fff;color:var(--ink,#1f1d2b);box-shadow:0 8px 0 rgba(8,20,48,.45)}
.gm-typeracer .tr-text{font:500 clamp(17px,2.4vw,23px)/1.62 Georgia,'Times New Roman',serif;color:#4a4f66;word-break:normal;overflow-wrap:anywhere;user-select:none;-webkit-user-select:none;transition:filter .25s,opacity .25s}
.gm-typeracer .tr-text .w{display:inline;padding:1px 1px;border-radius:5px}
.gm-typeracer .tr-text .w.done{color:#2f9560}
.gm-typeracer .tr-text .w.cur{background:rgba(255,176,32,.2)}
.gm-typeracer .tr-text .w.cur.bad{background:rgba(255,91,91,.16)}
.gm-typeracer .tr-text .w.rdy::after{content:"";display:inline-block;width:.45em;height:3px;margin-left:1px;background:#ffb020;vertical-align:baseline;border-radius:2px;animation:trBlink 1s steps(2) infinite}
.gm-typeracer .tr-text i{font-style:normal}
.gm-typeracer .tr-text i.o{color:#1b8a4a;font-weight:700}
.gm-typeracer .tr-text i.x{background:#ff5b5b;color:#fff;border-radius:3px}
.gm-typeracer .tr-text i.n{box-shadow:inset 0 -3px 0 #ffb020}
@keyframes trBlink{50%{opacity:.2}}
.gm-typeracer .tr-src{min-height:18px;margin:8px 0 0;font:italic 700 12.5px/1.3 var(--sans);color:#7b7f95}
.gm-typeracer .tr-in{display:block;width:100%;height:48px;margin-top:10px;padding:0 16px;border:2px solid #d4d2e2;border-radius:12px;background:#f7f6fc;color:var(--ink,#1f1d2b);font:700 20px/1 var(--sans);outline:0;transition:border-color .15s,background .15s,box-shadow .15s;user-select:text;-webkit-user-select:text}
.gm-typeracer .tr-in:focus{border-color:#3a7bd5;background:#fff;box-shadow:0 0 0 4px rgba(58,123,213,.2)}
.gm-typeracer .tr-in.err{border-color:#ef4f4f;background:#ffecec;box-shadow:0 0 0 4px rgba(239,79,79,.18);color:#b41f1f}
.gm-typeracer .tr-in:disabled{opacity:.55}
.gm-typeracer .tr-card.blur .tr-text{filter:blur(5px);opacity:.5}
.gm-typeracer .tr-card .tr-focus{position:absolute;left:0;right:0;top:0;bottom:70px;display:grid;place-items:center;font:900 15px var(--sans);color:#3d3a4d;opacity:0;pointer-events:none;transition:opacity .25s}
.gm-typeracer .tr-card.blur .tr-focus{opacity:1}
.gm-typeracer .tr-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;color:rgba(255,255,255,.8);font-size:13px;font-weight:700}
.gm-typeracer .tr-btn{height:38px;padding:0 16px;border-radius:999px;border:0;background:rgba(255,255,255,.16);color:#fff;font:800 13px var(--sans);cursor:pointer;touch-action:manipulation}
.gm-typeracer .tr-btn:hover{background:rgba(255,255,255,.26)}
.gm-typeracer .tr-pane{position:absolute;inset:0;z-index:20;display:grid;place-items:safe center;padding:14px;overflow-y:auto;background:rgba(7,15,34,.78);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.gm-typeracer .tr-pane[hidden]{display:none}
.gm-typeracer.tr-menu>:not(.tr-pane){display:none}
.gm-typeracer.tr-menu .tr-pane{position:relative;inset:auto;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;overflow:visible;flex:1}
.gm-typeracer .tr-box2{width:100%;max-width:520px;padding:22px 22px 20px;border-radius:22px;background:#fff;color:var(--ink,#1f1d2b);text-align:center;box-shadow:0 12px 0 rgba(8,20,48,.4),0 30px 60px -20px rgba(0,0,0,.6);animation:trIn .45s var(--spring,ease-out)}
@keyframes trIn{from{transform:translateY(14px) scale(.95);opacity:0}}
.gm-typeracer .tr-kick{display:inline-block;margin:0 0 8px;padding:4px 12px;border-radius:999px;background:#e3edff;color:#2a62c4;font:900 11px var(--sans);letter-spacing:.1em;text-transform:uppercase}
.gm-typeracer .tr-big{margin:0 0 10px;font:900 clamp(28px,5vw,40px)/1.05 var(--sans);letter-spacing:-.035em}
.gm-typeracer .tr-p{margin:0 auto 14px;max-width:34em;font-size:14px;font-weight:600;line-height:1.55;color:#4a4863}
.gm-typeracer .tr-sec{margin:14px 0 6px;font:900 11px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:#7b7f95;text-align:left}
.gm-typeracer .tr-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.gm-typeracer .tr-bb{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 22px;border-radius:999px;border:2px solid #2a62c4;background:#2a62c4;color:#fff;font:800 15px var(--sans);cursor:pointer;touch-action:manipulation;transition:transform .12s,background .12s}
.gm-typeracer .tr-bb:hover{background:#1f50a8;border-color:#1f50a8;transform:translateY(-2px)}
.gm-typeracer .tr-bb.ghost{background:#fff;color:#1f1d2b;border-color:#d4d2e2}
.gm-typeracer .tr-bb.ghost:hover{border-color:#8a889b;background:#fff}
.gm-typeracer .tr-bb.ora{background:#ff8a1f;border-color:#ff8a1f}
.gm-typeracer .tr-bb.ora:hover{background:#e87510;border-color:#e87510}
.gm-typeracer .tr-bb.big{height:54px;padding:0 30px;font-size:17px}
.gm-typeracer .tr-bb.sm{height:36px;padding:0 14px;font-size:13px}
.gm-typeracer .tr-bb:disabled{opacity:.4;pointer-events:none}
.gm-typeracer .tr-seg{display:inline-flex;gap:2px;padding:4px;border-radius:999px;background:#eceaf5;flex-wrap:wrap;justify-content:center}
.gm-typeracer .tr-seg button{height:32px;padding:0 14px;border:0;border-radius:999px;background:none;font:800 13px var(--sans);color:#6b6785;cursor:pointer;touch-action:manipulation;white-space:nowrap}
.gm-typeracer .tr-seg button[aria-pressed="true"]{background:#fff;color:#2a62c4;box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(31,29,43,.4)}
.gm-typeracer .tr-gh{display:flex;flex-direction:column;gap:6px}
.gm-typeracer .tr-row{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:12px;background:#f3f2f9;text-align:left}
.gm-typeracer .tr-dot{flex:none;width:14px;height:14px;border-radius:50%;box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}
.gm-typeracer .tr-row b{flex:1;min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-typeracer .tr-row .tr-num{min-width:74px;text-align:center;font:900 15px var(--sans);font-variant-numeric:tabular-nums}
.gm-typeracer .tr-row button{width:30px;height:30px;border:0;border-radius:9px;background:#fff;color:#1f1d2b;font:900 17px/1 var(--sans);cursor:pointer;box-shadow:0 1px 2px rgba(31,29,43,.12);touch-action:manipulation}
.gm-typeracer .tr-row button:hover{background:#e3edff}
.gm-typeracer .tr-chips{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:8px}
.gm-typeracer .tr-chips button{height:30px;padding:0 12px;border:0;border-radius:999px;background:#eceaf5;font:800 12px var(--sans);color:#3d3a4d;cursor:pointer}
.gm-typeracer .tr-chips button:hover{background:#dcd8ee}
.gm-typeracer .tr-stats{display:flex;margin:6px 0 12px;border-radius:14px;background:#f3f2f9;overflow:hidden}
.gm-typeracer .tr-stats div{flex:1;padding:10px 6px}
.gm-typeracer .tr-stats span{display:block;font:900 10px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:#7b7f95}
.gm-typeracer .tr-stats b{font:900 22px var(--sans);font-variant-numeric:tabular-nums}
.gm-typeracer .tr-tab{width:100%;border-collapse:collapse;font-size:13.5px;text-align:left}
.gm-typeracer .tr-tab th{padding:4px 6px;font:900 10px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:#7b7f95;text-align:left}
.gm-typeracer .tr-tab td{padding:6px;border-top:1px solid #ece9f5;font-weight:700;font-variant-numeric:tabular-nums}
.gm-typeracer .tr-tab tr.me td{background:#fff6dd}
.gm-typeracer .tr-tab tr.dnf td{opacity:.5}
.gm-typeracer .tr-tab td:first-child{width:36px;font-weight:900}
.gm-typeracer .tr-tab .tr-dot{display:inline-block;vertical-align:middle;margin-right:6px}
.gm-typeracer .tr-wait{margin:8px 0 0;font-size:13px;font-weight:800;color:#6b6785}
.gm-typeracer .tr-note{margin:10px 0 0;font-size:12px;font-weight:700;color:#7b7f95}
.gm-typeracer .tr-net{position:absolute;left:50%;transform:translateX(-50%);top:4px;z-index:5;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.14);font:800 11px var(--sans);color:#d6f5e0}
.gm-typeracer .tr-net.bad{color:#ffd2d2;background:rgba(239,79,79,.3)}
.gm-typeracer .tr-net[hidden]{display:none}
@media (max-width:640px){.gm-typeracer{min-height:620px}.gm-typeracer .tr-card{padding:14px 14px 12px}.gm-typeracer .tr-chip{min-width:0;padding:6px 9px;flex:1}.gm-typeracer .tr-chip .v{font-size:18px}.gm-typeracer .tr-title{width:100%;flex-direction:row;align-items:baseline;gap:8px}.gm-typeracer .tr-in{height:44px;font-size:18px}}
@media (pointer:coarse){.gm-typeracer .tr-foot .hintk{display:none}}`;

  Ameplay.register({
    id: 'typeracer',
    title: 'Typeracer',
    category: 'Skill',
    tint: '#1f56a8',
    blurb: 'Race cars along the track by typing real passages. Fix every typo to keep moving. Practice against ghost racers at the speed you choose, or race 2 to 8 players online with a shared countdown.',
    help: 'Type the passage exactly · <kbd>Space</kbd> next word (only when the word is right) · <kbd>Backspace</kbd> fixes a typo · <kbd>Tab</kbd> restarts practice · pasting is disabled',
    better: 'high',
    format: v => v + ' wpm',
    width: 940,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 36h8l5-9h22l7 9h10v8H6z"/><circle cx="19" cy="46" r="5" fill="currentColor" stroke="none"/><circle cx="46" cy="46" r="5" fill="currentColor" stroke="none"/><path d="M12 18h6M24 18h10M40 18h4" opacity=".5"/></svg>',
    css: trCss,
    mount(root, api) {
      const saved = api.load() || {};
      const cfg = {
        gh: Array.isArray(saved.gh) && saved.gh.length ? saved.gh.map(v => clamp(Math.round(+v) || 40, 10, 220)).slice(0, 7) : [30, 50, 75],
        len: ['any', 's', 'm', 'l'].includes(saved.len) ? saved.len : 'any',
        best: +saved.best || 0
      };
      const persist = () => api.save({ gh: cfg.gh, len: cfg.len, best: cfg.best });
      root.innerHTML = `<div class="tr-hud"><div class="tr-title">Typeracer<b class="tr-sub">Practice race</b></div><div class="tr-chip"><span class="k">Time</span><b class="v tr-t">0:00</b></div><div class="tr-chip"><span class="k">WPM</span><b class="v w tr-w">0</b></div><div class="tr-chip"><span class="k">Accuracy</span><b class="v tr-a">100%</b></div><div class="tr-chip"><span class="k">Place</span><b class="v tr-pl">-</b></div></div>
<div class="tr-track"><div class="tr-cd"></div></div>
<div class="tr-card blur"><div class="tr-text" aria-live="off"></div><div class="tr-src"></div><input class="tr-in" type="text" aria-label="Type the passage here" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="text" enterkeyhint="next"><div class="tr-focus">Click or tap here to focus</div></div>
<div class="tr-foot"><span class="hintk"><kbd>Tab</kbd> restarts · <kbd>Esc</kbd> pauses practice</span><button type="button" class="tr-btn tr-quit">Quit race</button></div>
<div class="tr-net" hidden>Online</div>
<div class="tr-pane" hidden></div>`;
      const q = s => root.querySelector(s);
      const trackEl = q('.tr-track'), cdEl = q('.tr-cd'), card = q('.tr-card'), textEl = q('.tr-text'), srcEl = q('.tr-src'), input = q('.tr-in');
      const tEl = q('.tr-t'), wEl = q('.tr-w'), aEl = q('.tr-a'), pEl = q('.tr-pl'), subEl = q('.tr-sub'), pane = q('.tr-pane'), netEl = q('.tr-net');
      const M = { mode: 'solo', role: 'local', tok: 0, hooked: false, players: [], size: 2, bots: false };
      const H = { round: 0, tally: {} };
      let R = null, tx = null, cv = null, wEls = [], cEls = [], paneFn = null, lastNow = 0, used = new Set(), idleAt = 0, resumeOffered = false;
      const SK = 'gameplay:trsave';

      const showPane = (html, fn) => { pane.innerHTML = html; pane.hidden = false; root.classList.toggle('tr-menu', !R); paneFn = fn || null; pane.scrollTop = 0; };
      const hidePane = () => { pane.hidden = true; root.classList.remove('tr-menu'); paneFn = null; pane.innerHTML = ''; };
      tap(pane, '[data-a]', b => { if (paneFn) paneFn(b.dataset.a, b); });

      const pickQuote = () => {
        const ok = qq => cfg.len === 'any' || (cfg.len === 's' ? qq[0].length < 100 : cfg.len === 'm' ? qq[0].length >= 100 && qq[0].length < 190 : qq[0].length >= 190);
        let c = TR_QUOTES.map((_, i) => i).filter(i => ok(TR_QUOTES[i]) && !used.has(i));
        if (!c.length) { TR_QUOTES.forEach((x, i) => { if (ok(x)) used.delete(i); }); c = TR_QUOTES.map((_, i) => i).filter(i => ok(TR_QUOTES[i])); }
        const i = pick(c); used.add(i);
        return TR_QUOTES[i];
      };

      const curC = () => !R ? 0 : tx.done ? R.total : tx.cc + prefixLen(R.words[tx.wi], tx.val);
      const accOf = r => r.me ? (tx.keys ? Math.round((tx.keys - tx.errs) / tx.keys * 100) : 100) : r.bot ? r.b.acc : (r.k ? clamp(Math.round((r.k - r.e) / r.k * 100), 0, 100) : 100);
      const wpmNow = (c, t) => t > 1 ? Math.round(c / 5 / (t / 60)) : 0;
      const wpmFin = (r) => r.fin ? Math.round(R.total / 5 / (r.fin / 60)) : 0;
      const noPaste = () => { const n = performance.now(); if (n - idleAt > 1500) { idleAt = n; api.toast('Pasting is disabled in races'); } tone(api, 150, .08, 'square', .04); };

      function paintWord(i) {
        const w = R.words[i], el = wEls[i], cs = cEls[i];
        if (!el) return;
        if (i < tx.wi || tx.done) { if (el.className !== 'w done') { el.className = 'w done'; for (const c of cs) c.className = ''; } return; }
        if (i > tx.wi) { if (el.className !== 'w') { el.className = 'w'; for (const c of cs) c.className = ''; } return; }
        const v = tx.val, k = prefixLen(w, v), bad = v.length > k;
        el.className = 'w cur' + (bad ? ' bad' : '') + (!bad && v === w && i < R.words.length - 1 ? ' rdy' : '');
        for (let j = 0; j < w.length; j++) cs[j].className = j < k ? 'o' : j < v.length || (bad && v.length > w.length) ? 'x' : j === v.length ? 'n' : '';
        input.classList.toggle('err', bad);
      }
      function buildText() {
        textEl.innerHTML = R.words.map(w => `<span class="w">${[...w].map(c => `<i>${esc(c)}</i>`).join('')}</span>`).join(' ');
        wEls = [...textEl.children]; cEls = wEls.map(e => [...e.children]);
        srcEl.textContent = R.src ? '- ' + R.src : 'Original passage';
      }
      function resetTyping() {
        tx = { wi: 0, cc: 0, val: '', keys: 0, errs: 0, done: false };
        input.value = ''; input.classList.remove('err'); input.disabled = false;
      }
      function restoreAt(c) {
        let cc = 0, wi = 0;
        while (wi < R.words.length - 1 && cc + R.words[wi].length + 1 <= c) { cc += R.words[wi].length + 1; wi++; }
        tx.cc = cc; tx.wi = wi; tx.val = R.words[wi].slice(0, Math.max(0, Math.min(R.words[wi].length, c - cc)));
        input.value = tx.val;
        for (let i = 0; i <= wi; i++) paintWord(i);
      }
      const racing = () => R && R.phase === 'race' && !tx.done;
      const focusIn = () => { if (!R || tx.done || !pane.hidden) return; input.focus({ preventScroll: true }); setBlur(); };
      const setBlur = () => card.classList.toggle('blur', document.activeElement !== input && !!R && R.phase !== 'done' && pane.hidden);

      function commitWord() {
        const w = R.words[tx.wi];
        tx.cc += w.length + 1; tx.wi++; tx.val = ''; input.value = '';
        paintWord(tx.wi - 1); paintWord(tx.wi);
        tone(api, 880, .03, 'square', .012);
        sendProgress(true);
      }
      function typeChar(ch) {
        const w = R.words[tx.wi], last = tx.wi === R.words.length - 1;
        if (ch === ' ') {
          tx.keys++;
          if (tx.val === w && !last) { commitWord(); } else { tx.errs++; tone(api, 150, .06, 'square', .035); }
          return;
        }
        if (tx.val.length >= w.length + 6) return;
        const j = tx.val.length, ok = tx.val === w.slice(0, j) && ch === w[j];
        tx.keys++;
        if (!ok) { tx.errs++; tone(api, 150, .06, 'square', .035); }
        tx.val += ch;
        if (tx.val === w && last) { finishTyping(); return; }
        paintWord(tx.wi);
      }
      function onInput() {
        if (!racing()) { input.value = ''; if (tx) tx.val = ''; return; }
        const v = input.value, prev = tx.val;
        if (v.length - prev.length > 24) { input.value = prev; noPaste(); return; }
        if (v.length > prev.length && v.startsWith(prev)) { for (const ch of v.slice(prev.length)) { if (tx.done) break; typeChar(ch); } }
        else { tx.val = v.replace(/ /g, '').slice(0, R.words[tx.wi].length + 6); paintWord(tx.wi); }
        if (!tx.done && input.value !== tx.val) input.value = tx.val;
        updateHud();
      }
      input.addEventListener('beforeinput', e => { if (/^insertFrom(Paste|Drop|Yank)|^insertFromPasteAsQuotation/.test(e.inputType || '')) { e.preventDefault(); noPaste(); } });
      ['paste', 'drop', 'cut', 'copy', 'dragover', 'dragenter', 'contextmenu'].forEach(t => input.addEventListener(t, e => { e.preventDefault(); if (t === 'paste' || t === 'drop') noPaste(); }));
      textEl.addEventListener('copy', e => e.preventDefault());
      textEl.addEventListener('contextmenu', e => e.preventDefault());
      input.addEventListener('input', onInput);
      input.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); input.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
        else if (e.key === 'Tab') { e.preventDefault(); if (M.mode === 'solo' && R) startSolo(); }
        else if (((e.ctrlKey || e.metaKey) && /^[vxy]$/i.test(e.key)) || (e.shiftKey && e.key === 'Insert')) { e.preventDefault(); noPaste(); }
        else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
      });
      const toEnd = () => { const n = input.value.length; try { input.setSelectionRange(n, n); } catch (_) { } };
      input.addEventListener('click', toEnd);
      input.addEventListener('focus', () => { toEnd(); setBlur(); });
      input.addEventListener('blur', setBlur);
      card.addEventListener('pointerdown', () => setTimeout(focusIn, 0));
      api.on(window, 'keydown', e => {
        if (!R || !pane.hidden || tx.done || document.activeElement === input || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key && e.key.length === 1) focusIn();
      });

      function updateHud() {
        if (!R) return;
        const rt = R.t, me = R.racers[R.me];
        const c = curC();
        tEl.textContent = rt <= 0 ? '0:00' : Math.floor(Math.min(rt, tx.done && me.fin ? me.fin : rt) / 60) + ':' + String(Math.floor(Math.min(rt, tx.done && me.fin ? me.fin : rt) % 60)).padStart(2, '0');
        wEl.textContent = tx.done && me.fin ? wpmFin(me) : wpmNow(c, rt);
        aEl.textContent = accOf(me) + '%';
        const order = R.racers.map((r, i) => i).sort((a, b) => rankKey(b) - rankKey(a));
        pEl.textContent = R.phase === 'count' ? '-' : ord(order.indexOf(R.me) + 1) + '/' + R.racers.length;
      }
      const rankKey = i => { const r = R.racers[i]; return r.fin != null ? 1e6 - r.fin : (r.d || r.c || 0); };

      function sendProgress(force) {
        if (!R || !R.online || M.role !== 'guest' || R.phase !== 'race') return;
        const n = performance.now();
        const c = curC();
        if (!force && n - R.lastSend < (c === R.sentC && tx.keys === R.sentK ? 1000 : 180)) return;
        R.lastSend = n; R.sentC = c; R.sentK = tx.keys;
        const me = R.racers[R.me];
        api.net.send({ t: 'p', c, k: tx.keys, e: tx.errs, f: me.fin ? Math.round(me.fin * 1000) : 0 }, !me.fin);
      }

      function finishTyping() {
        const me = R.racers[R.me];
        tx.done = true; tx.val = ''; input.value = ''; input.classList.remove('err');
        me.fin = Math.max(.5, R.t); me.c = R.total;
        for (let i = 0; i < R.words.length; i++) paintWord(i);
        R.order.push(R.me);
        api.score(wpmFin(me));
        fanfare(api);
        input.blur(); setBlur();
        updateHud();
        if (R.online && M.role === 'guest') { sendProgress(true); cdEl.innerHTML = '<span>Finished!<small>Waiting for the other racers</small></span>'; }
        else if (R.online) { cdEl.innerHTML = '<span>Finished!<small>Waiting for the other racers</small></span>'; }
        else { R.endAt = performance.now() + 1500; }
      }

      function makeCanvas() {
        if (cv) cv.canvas.remove();
        const n = R.racers.length, narrow = root.clientWidth < 560;
        const W = narrow ? 560 : 900, lh = Math.min(50, Math.floor(300 / n)), top = 14, H = top * 2 + lh * n;
        const c = api.canvas(W, H, trackEl);
        trackEl.prepend(c.canvas);
        cv = { canvas: c.canvas, ctx: c.ctx, w: W, h: H, lh, top, gut: narrow ? 88 : 124, narrow };
      }

      function draw(t) {
        const g = cv.ctx, W = cv.w, H = cv.h, LH = cv.lh, top = cv.top, gut = cv.gut, n = R.racers.length;
        const sx = gut + 8, fx = W - (cv.narrow ? 54 : 74), cs = clamp(LH / 46, .62, 1.05), cl = 56 * cs;
        g.fillStyle = '#2f7d3a'; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.05)';
        for (let x = (cv.narrow ? 10 : 0); x < W; x += 60) g.fillRect(x, 0, 30, H);
        for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#3a3f4b' : '#343945'; g.fillRect(gut, top + i * LH, W - gut, LH); }
        g.fillStyle = '#0f2243'; g.fillRect(0, top, gut, n * LH);
        g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.setLineDash([14, 12]);
        for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(gut, top + i * LH); g.lineTo(W, top + i * LH); g.stroke(); }
        g.setLineDash([]); g.strokeStyle = '#f2f2f2'; g.lineWidth = 3;
        g.beginPath(); g.moveTo(gut, top); g.lineTo(W, top); g.moveTo(gut, top + n * LH); g.lineTo(W, top + n * LH); g.stroke();
        g.fillStyle = '#fff'; g.fillRect(sx - 4, top, 3, n * LH);
        const cq = 7, cols = Math.ceil(n * LH / cq);
        for (let j = 0; j < cols; j++) for (let k = 0; k < 2; k++) { g.fillStyle = (j + k) % 2 ? '#111' : '#fff'; g.fillRect(fx + 8 + k * cq, top + j * cq, cq, Math.min(cq, n * LH - j * cq)); }
        g.font = '900 ' + (cv.narrow ? 11 : 13) + 'px Nunito,system-ui,sans-serif'; g.textBaseline = 'middle';
        const placeIdx = R.racers.map((r, i) => i).filter(i => R.racers[i].fin != null).sort((a, b) => R.racers[a].fin - R.racers[b].fin);
        for (let i = 0; i < n; i++) {
          const r = R.racers[i], cy = top + i * LH + LH / 2;
          const frac = clamp((r.d || 0) / R.total, 0, 1);
          const x = sx + (fx - sx - cl - 6) * frac;
          if (r.me) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(gut, top + i * LH, W - gut, LH); g.fillStyle = TR_COLS[r.col]; g.fillRect(0, top + i * LH, 4, LH); }
          g.textAlign = 'left';
          let nm = r.n + (r.me ? ' (you)' : '');
          while (nm.length > 3 && g.measureText(nm).width > gut - 14) nm = nm.slice(0, -2) + '.';
          g.fillStyle = r.left ? '#8893ab' : '#fff';
          g.fillText(nm, 10, cy - (cv.narrow || LH < 36 ? 5 : 7));
          g.font = '800 ' + (cv.narrow ? 10 : 11) + 'px Nunito,system-ui,sans-serif';
          g.fillStyle = r.left ? '#8893ab' : '#ffd166';
          g.fillText(r.left ? 'left' : (r.fin != null ? wpmFin(r) : r.wpm | 0) + ' wpm', 10, cy + (cv.narrow || LH < 36 ? 7 : 9));
          g.font = '900 ' + (cv.narrow ? 11 : 13) + 'px Nunito,system-ui,sans-serif';
          const moving = r.v > 1 && !r.left && r.fin == null;
          g.globalAlpha = r.left ? .4 : 1;
          drawCar(g, x, cy - 2 * cs, cs, TR_COLS[r.col], r.rot, moving, t);
          g.globalAlpha = 1;
          if (r.fin != null) {
            const p = placeIdx.indexOf(i) + 1;
            g.fillStyle = p === 1 ? '#ffd54a' : p === 2 ? '#d5dde3' : p === 3 ? '#d99058' : '#8fa2c2';
            g.beginPath(); g.arc(W - (cv.narrow ? 20 : 28), cy, Math.min(12, LH / 2 - 3), 0, 6.3); g.fill();
            g.fillStyle = '#10213f'; g.textAlign = 'center'; g.fillText(p, W - (cv.narrow ? 20 : 28), cy + 1); g.textAlign = 'left';
          }
        }
      }

      function beginRace(s) {
        hidePane();
        const text = s.q[0];
        R = {
          text, src: s.q[1], words: text.split(' '), total: text.length, me: s.me, startPerf: s.startPerf, phase: 'count', t: -TR_CD, online: M.mode === 'online', round: s.round || 0,
          ended: false, order: [], lastSend: 0, lastSt: 0, endAt: 0, cd: 99, goUntil: 0, quote: s.q,
          racers: s.racers.map((r, i) => Object.assign({ c: 0, d: 0, v: 0, pd: 0, fin: null, wpm: 0, left: false, rot: 0, k: 0, e: 0, me: i === s.me }, r))
        };
        R.racers.forEach(r => { if (r.bot && !r.b) r.b = mkBot(r.w || 50, R.total); });
        buildText(); resetTyping();
        wEls.forEach((_, i) => paintWord(i));
        makeCanvas();
        cdEl.innerHTML = ''; cdEl.classList.remove('pop');
        subEl.textContent = R.online ? 'Online race' + (R.round > 1 ? ' ' + R.round : '') : 'Practice race';
        netEl.hidden = !R.online;
        q('.hintk').innerHTML = R.online ? '<kbd>Backspace</kbd> fixes typos · first to finish wins' : '<kbd>Tab</kbd> restarts · <kbd>Esc</kbd> pauses practice';
        tEl.textContent = '0:00'; wEl.textContent = '0'; aEl.textContent = '100%'; pEl.textContent = '-';
        api.score(0);
        if (s.restoreC) restoreAt(s.restoreC);
        lastNow = 0;
        if (s.startPerf < performance.now()) { R.phase = 'race'; R.t = (performance.now() - s.startPerf) / 1000; }
        focusIn();
      }

      function startSolo() {
        M.mode = 'solo'; M.role = 'local';
        const qq = pickQuote(), total = qq[0].length;
        const racers = [{ n: myName(), col: 1, me: true }];
        const cols = [0, 2, 3, 4, 5, 6, 7];
        cfg.gh.forEach((w, i) => racers.push({ n: TR_GHOSTS[i % TR_GHOSTS.length], col: cols[i], bot: true, w, b: mkBot(w, total) }));
        beginRace({ q: qq, racers, me: 0, startPerf: performance.now() + TR_CD * 1000 });
      }

      function standingsOf() {
        return R.racers.map((r, i) => ({ r, i })).sort((a, b) => {
          const fa = a.r.fin, fb = b.r.fin;
          if (fa != null && fb != null) return fa - fb || a.i - b.i;
          if (fa != null) return -1;
          if (fb != null) return 1;
          return (b.r.d || b.r.c) - (a.r.d || a.r.c);
        });
      }
      function makeRes() {
        if (!R.online || M.role === 'host') R.racers.forEach(r => { if (r.bot && r.fin == null) r.fin = r.b.fin; });
        return standingsOf().map((s, k) => ({ i: s.i, n: s.r.n, col: s.r.col, bot: !!s.r.bot, w: s.r.fin != null ? wpmFin(s.r) : 0, a: accOf(s.r), t: s.r.fin, p: s.r.fin != null ? k + 1 : 0 }));
      }

      function showResults(res, tally, round) {
        R.phase = 'done'; R.ended = true;
        cdEl.innerHTML = '';
        const me = res.find(x => x.i === R.me) || { p: 0, w: 0, a: 0, t: null };
        const meR = R.racers[R.me];
        let nb = false;
        if (me.p && me.w > 0) {
          api.score(me.w);
          if (me.w > cfg.best) { cfg.best = me.w; persist(); }
          nb = api.submit(me.w);
        }
        if (me.p === 1) { fanfare(api); confetti(root, api); } else if (me.p) tone(api, 440, .25, 'triangle', .06); else sadTone(api);
        const head = !me.p ? 'Did not finish' : me.p === 1 ? (R.racers.length > 1 ? 'You won!' : 'Finished!') : ord(me.p) + ' place';
        const rows = res.map(x => `<tr class="${x.i === R.me ? 'me' : ''}${x.p ? '' : ' dnf'}"><td>${x.p ? ord(x.p) : 'DNF'}</td><td><span class="tr-dot" style="background:${TR_COLS[x.col]}"></span>${esc(x.n)}${x.i === R.me ? ' (you)' : x.bot && !R.online ? ' (ghost)' : ''}</td><td>${x.p ? x.w : '-'}</td><td>${x.p ? x.a + '%' : '-'}</td><td>${x.t != null ? x.t.toFixed(1) + ' s' : '-'}</td></tr>`).join('');
        const tl = tally ? Object.keys(tally).sort((a, b) => tally[b] - tally[a]).map(k => esc(k) + ' ' + tally[k]).join(' · ') : '';
        let btns;
        if (!R.online) btns = '<button class="tr-bb ora" data-a="again">Race again</button><button class="tr-bb ghost" data-a="menu">Menu</button>';
        else if (M.role === 'host') btns = '<button class="tr-bb ora" data-a="again">Race again</button><button class="tr-bb ghost" data-a="lobby">Lobby</button><button class="tr-bb ghost" data-a="leave">Leave</button>';
        else btns = '<button class="tr-bb ghost" data-a="leave">Leave</button>';
        showPane(`<div class="tr-box2"><p class="tr-kick">${R.online ? 'Online race' + (round > 1 ? ' ' + round : '') : 'Practice race'}${nb ? ' · New best!' : ''}</p><h3 class="tr-big">${head}</h3>
<div class="tr-stats"><div><span>WPM</span><b>${me.p ? me.w : '-'}</b></div><div><span>Accuracy</span><b>${me.p ? me.a + '%' : '-'}</b></div><div><span>Time</span><b>${me.t != null ? me.t.toFixed(1) + ' s' : '-'}</b></div><div><span>Typos</span><b>${meR === R.racers[R.me] ? tx.errs : 0}</b></div></div>
<table class="tr-tab"><thead><tr><th></th><th>Racer</th><th>WPM</th><th>Acc</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table>
${tl ? `<p class="tr-note">Series wins: ${tl}</p>` : ''}<p class="tr-note">${esc(R.src || 'Original passage')} · your best ${cfg.best} wpm</p>
<div class="tr-btns">${btns}</div>${R.online && M.role === 'guest' ? '<p class="tr-wait">Waiting for the host to start the next race...</p>' : ''}</div>`, onResAct);
        saveSeries();
      }
      function onResAct(a) {
        if (a === 'again') { if (M.mode === 'solo') startSolo(); else hostBegin(); }
        else if (a === 'menu') { leaveRace(); showMenu(); }
        else if (a === 'lobby') startOnline();
        else if (a === 'leave') { leaveOnline(); }
      }

      function showMenu() {
        leaveRace(); M.mode = 'solo'; M.role = 'local'; netEl.hidden = true;
        subEl.textContent = 'Practice race';
        const rows = cfg.gh.map((w, i) => `<div class="tr-row"><span class="tr-dot" style="background:${TR_COLS[[0, 2, 3, 4, 5, 6, 7][i]]}"></span><b>${TR_GHOSTS[i % TR_GHOSTS.length]}</b><button data-a="gd" data-i="${i}" aria-label="Slower">-</button><span class="tr-num">${w} wpm</span><button data-a="gu" data-i="${i}" aria-label="Faster">+</button><button data-a="gx" data-i="${i}" aria-label="Remove ghost"${cfg.gh.length < 2 ? ' disabled' : ''}>x</button></div>`).join('');
        const seg = (k, items) => `<div class="tr-seg">${items.map(([v, t]) => `<button type="button" data-a="${k}" data-v="${v}" aria-pressed="${cfg.len === v}">${t}</button>`).join('')}</div>`;
        showPane(`<div class="tr-box2"><p class="tr-kick">Typing race</p><h3 class="tr-big">Typeracer</h3>
<p class="tr-p">Type the passage as fast as you can. Every typo turns red and must be fixed before you can move on. Your best: <b>${cfg.best || '-'}</b> wpm.</p>
<p class="tr-sec">Practice ghosts (set their speed)</p><div class="tr-gh">${rows}</div>
<div class="tr-chips"><button data-a="addg"${cfg.gh.length >= 7 ? ' disabled' : ''}>+ Add ghost</button><button data-a="pre" data-v="25,40">Easy</button><button data-a="pre" data-v="40,60,80">Medium</button><button data-a="pre" data-v="70,95,120">Hard</button><button data-a="pre" data-v="140,160,180">Hardest</button><button data-a="pre" data-v="${cfg.best || 40}">My best (${cfg.best || 40})</button></div>
<p class="tr-sec">Passage length</p>${seg('len', [['any', 'Any'], ['s', 'Short'], ['m', 'Medium'], ['l', 'Long']])}
<div class="tr-btns"><button class="tr-bb ora big" data-a="go">Start race</button></div>
<div class="tr-btns"><button class="tr-bb ghost" data-a="online">Race online (2-8)</button></div></div>`, onMenuAct);
      }
      function onMenuAct(a, b) {
        const i = +b.dataset.i;
        if (a === 'go') { hidePane(); startSolo(); return; }
        if (a === 'online') { startOnline(); return; }
        if (a === 'gd') cfg.gh[i] = clamp(cfg.gh[i] - (cfg.gh[i] > 100 ? 10 : 5), 10, 220);
        else if (a === 'gu') cfg.gh[i] = clamp(cfg.gh[i] + (cfg.gh[i] >= 100 ? 10 : 5), 10, 220);
        else if (a === 'gx') { if (cfg.gh.length > 1) cfg.gh.splice(i, 1); }
        else if (a === 'addg') cfg.gh.push(clamp((cfg.gh[cfg.gh.length - 1] || 40) + 10, 10, 220));
        else if (a === 'pre') cfg.gh = b.dataset.v.split(',').map(Number);
        else if (a === 'len') cfg.len = b.dataset.v;
        persist(); showMenu();
      }
      function leaveRace() { R = null; if (cv) { cv.canvas.remove(); cv = null; } textEl.textContent = ''; srcEl.textContent = ''; cdEl.innerHTML = ''; tx = null; }
      tap(q('.tr-foot'), '.tr-quit', () => {
        if (M.mode === 'online') { leaveOnline(); return; }
        leaveRace(); showMenu();
      });

      const saveSeries = () => {
        if (M.mode !== 'online' || M.role !== 'host') return;
        try { sessionStorage.setItem(SK, JSON.stringify({ code: api.net.code, at: Date.now(), round: H.round, tally: H.tally })); } catch (e) {}
      };

      function hostBegin() {
        const live = M.players.filter((x, i) => !i || api.net.players.some(p => p.id === x.id && !p.away));
        M.players = live;
        const humans = live.slice(0, 8);
        const total = clamp(M.bots ? Math.max(humans.length, M.size || humans.length) : humans.length, 1, 8);
        const qq = pickQuote(), len = qq[0].length;
        const racers = humans.map((p, i) => ({ n: p.name, id: p.id, col: i, me: i === 0 }));
        const names = shuffle(TR_GHOSTS.slice());
        while (racers.length < total) { const w = 35 + rnd(60); racers.push({ n: names.pop() + ' (bot)', bot: true, col: racers.length, w, b: mkBot(w, len) }); }
        H.round++;
        const sp = performance.now() + TR_CD * 1000;
        M.mode = 'online'; M.role = 'host';
        beginRace({ q: qq, racers, me: 0, startPerf: sp, round: H.round });
        R.racers.forEach((r, i) => { if (r.id && i) sendGo(r.id, i, 0); });
        saveSeries();
      }
      function sendGo(id, seat, c) {
        api.net.sendTo(id, { t: 'go', cd: Math.round(R.startPerf - performance.now()), text: R.text, src: R.src, round: R.round, you: seat, c: c || 0, rs: R.racers.map(r => [r.n, r.col, r.bot ? 1 : 0]) });
      }
      function hostEnd() {
        if (R.ended) return;
        const res = makeRes();
        const w = res[0];
        if (w && w.p === 1) H.tally[w.n] = (H.tally[w.n] || 0) + 1;
        api.net.send({ t: 'end', res, tally: H.tally, round: R.round });
        showResults(res, H.tally, R.round);
      }
      function hostTick(rt) {
        const now = performance.now();
        if (now - R.lastSt > 200) {
          R.lastSt = now;
          api.net.send({ t: 'st', rt: Math.round(rt * 1000), a: R.racers.map(r => [Math.round(r.c), r.fin != null ? Math.round(r.fin * 1000) : -1, r.fin != null ? wpmFin(r) : wpmNow(r.c, rt), accOf(r), r.left ? 1 : 0]) }, true);
        }
        if (rt < 1 || R.ended) return;
        const hum = R.racers.filter(r => !r.bot), act = hum.filter(r => !r.left);
        const firstFin = Math.min(...hum.filter(r => r.fin != null).map(r => r.fin), Infinity);
        if (act.every(r => r.fin != null) || (firstFin < Infinity && rt > firstFin + 20) || rt > 240) {
          if (!R.endAt) R.endAt = now + 1200;
        }
        if (R.endAt && now > R.endAt) hostEnd();
      }

      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (api.net.role === 'host') {
          if (d.t === 'sync') { if (M.role === 'host' && R) resend(from); return; }
          if (d.t !== 'p' || !R || M.role !== 'host' || R.phase !== 'race') return;
          const r = R.racers.find(x => x.id === from);
          if (!r || r.left || r.fin != null) return;
          const n = performance.now(), dtp = Math.max(.05, (n - (r.last || n - 200)) / 1000);
          r.last = n;
          let c = clamp(Math.floor(+d.c) || 0, 0, R.total);
          const lim = r.c + dtp * 30 + 8;
          if (c > lim) { c = Math.floor(lim); r.sus = (r.sus || 0) + 1; }
          if (c < r.c) c = r.c;
          r.c = c; r.d = c; r.k = clamp(+d.k || 0, 0, 5000); r.e = clamp(+d.e || 0, 0, 5000);
          if (c >= R.total && d.f > 0) { r.fin = clamp(d.f / 1000, R.total / 35, Math.max(R.t, R.total / 35)); R.order.push(R.racers.indexOf(r)); }
          return;
        }
        if (api.net.role !== 'guest') return;
        if (d.t === 'go' && Array.isArray(d.rs) && typeof d.text === 'string') {
          const rs = d.rs.slice(0, 8).map(a => ({ n: String(a[0]).slice(0, 18), col: clamp(+a[1] | 0, 0, 7), bot: !!a[2] }));
          const sp = performance.now() + (+d.cd || 0) - (api.net.rtt || 0) / 2;
          beginRace({ q: [String(d.text).slice(0, 400), String(d.src || '').slice(0, 80)], racers: rs, me: clamp(+d.you | 0, 0, rs.length - 1), startPerf: sp, round: +d.round || 1, restoreC: +d.c || 0 });
        } else if (d.t === 'st' && R && R.online && Array.isArray(d.a)) {
          const exp = performance.now() - (d.rt || 0) - (api.net.rtt || 0) / 2;
          if (R.phase === 'race' || R.phase === 'count') R.startPerf += (exp - R.startPerf) * .25;
          d.a.slice(0, R.racers.length).forEach((a, i) => {
            const r = R.racers[i];
            if (!r) return;
            r.left = !!a[4];
            if (i === R.me) { if (!r.fin && a[1] >= 0 && tx.done) r.fin = a[1] / 1000; return; }
            r.c = +a[0] || 0; r.wpm = +a[2] || 0; r.ac = +a[3] || 100;
            r.fin = a[1] >= 0 ? a[1] / 1000 : null;
          });
        } else if (d.t === 'end' && R && Array.isArray(d.res)) {
          R.racers.forEach(r => { r.fin = null; });
          const res = d.res.slice(0, 8).map(x => ({ i: +x.i | 0, n: String(x.n), col: clamp(+x.col | 0, 0, 7), bot: !!x.bot, w: +x.w || 0, a: +x.a || 0, t: x.t == null ? null : +x.t, p: +x.p || 0 }));
          res.forEach(x => { if (R.racers[x.i] && x.t != null) R.racers[x.i].fin = x.t; });
          if (!tx.done && res.find(x => x.i === R.me && x.p)) { tx.done = true; }
          showResults(res, d.tally || null, +d.round || 1);
        }
      }

      function resend(id) {
        const i = R.racers.findIndex(x => x.id === id);
        if (i < 1) return;
        R.racers[i].left = false;
        if (R.ended) api.net.sendTo(id, { t: 'end', res: R.lastRes || makeRes(), tally: H.tally, round: R.round });
        else sendGo(id, i, Math.round(R.racers[i].c));
      }
      function hookNet() {
        if (M.hooked) return;
        M.hooked = true;
        api.net.on('data', onData);
        api.net.on('leave', p => {
          if (M.mode !== 'online' || M.role !== 'host' || !p || !R) return;
          const r = R.racers.find(x => x.id === p.id);
          if (r && !r.left) { r.left = true; api.toast(r.n + ' left the race'); }
        });
        api.net.on('rejoin', p => {
          if (M.mode !== 'online' || M.role !== 'host' || !p || !R) return;
          resend(p.id);
        });
        api.net.on('lobby', () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); });
        api.net.on('close', reason => {
          if (M.mode !== 'online' || M.role === 'local') return;
          M.tok++; M.role = 'local';
          sadTone(api);
          const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
          const t = reason === 'kicked' ? 'The host removed you from the party.' : reason === 'host-left' ? 'The host ended the party.' : 'The connection to the host was lost.';
          if (R) R.phase = 'done';
          showPane(`<div class="tr-box2"><p class="tr-kick">Online</p><h3 class="tr-big">${h}</h3><p class="tr-p">${t}</p><div class="tr-btns"><button class="tr-bb" data-a="room">Online lobby</button><button class="tr-bb ghost" data-a="solo">Practice</button></div></div>`, a => {
            if (a === 'room') startOnline(); else { api.net.close(); leaveRace(); showMenu(); }
          });
        });
        api.interval(() => {
          if (M.mode !== 'online' || !R) return;
          const on = api.net.connected;
          netEl.classList.toggle('bad', !on);
          netEl.textContent = !on ? 'Reconnecting...' : M.role === 'host' ? (() => { const h = R.racers.filter(r => !r.bot && !r.left).length, b = R.racers.filter(r => r.bot).length; return 'Online · ' + h + (h === 1 ? ' player' : ' players') + (b ? ' + ' + b + ' bots' : ''); })() : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }, 1000);
      }
      function leaveOnline() {
        try { sessionStorage.removeItem(SK); } catch (e) {}
        M.tok++; M.mode = 'solo'; M.role = 'local'; M.players = [];
        api.net.close(); leaveRace(); showMenu();
      }
      async function startOnline() {
        M.tok++; const tok = M.tok;
        hookNet();
        leaveRace(); hidePane();
        M.mode = 'online'; M.role = null; netEl.hidden = true;
        const r = await api.net.room({ title: 'Typeracer', sizes: [2, 3, 4, 5, 6, 7, 8], defaultSize: 4, min: 2, max: 8, bots: true });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { M.mode = 'solo'; M.role = 'local'; return showMenu(); }
        M.role = r.role; M.players = r.players.slice(0, 8); M.bots = !!r.bots; M.size = +r.size || r.players.length;
        if (r.role === 'host') {
          let sv = null;
          try { const x = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (x && x.code === api.net.code && Date.now() - x.at < 432e5) sv = x; } catch (e) {}
          if (sv && !resumeOffered) {
            resumeOffered = true;
            showPane(`<div class="tr-box2"><p class="tr-kick">Online</p><h3 class="tr-big">Race series saved</h3><p class="tr-p">You were at race ${sv.round}. Resume the series with the scores kept, or start a new one.</p><div class="tr-btns"><button class="tr-bb ora big" data-a="resume">Resume game</button><button class="tr-bb ghost" data-a="new">New series</button></div></div>`, a => {
              if (a === 'resume') { H.round = sv.round || 0; H.tally = sv.tally || {}; } else { H.round = 0; H.tally = {}; }
              hostBegin();
            });
          } else { if (!sv) { H.round = 0; H.tally = {}; } hostBegin(); }
        } else {
          if (!(R && R.online)) showPane('<div class="tr-box2"><p class="tr-kick">Online</p><h3 class="tr-big">Connected!</h3><p class="tr-p">The race starts in a moment. Get your fingers ready.</p><div class="tr-btns"><button class="tr-bb ghost sm" data-a="leave">Leave</button></div></div>', a => { if (a === 'leave') leaveOnline(); });
          const ask = n => api.timeout(() => {
            if (tok !== M.tok || M.role !== 'guest' || (R && R.online)) return;
            api.net.send({ t: 'sync' });
            if (n < 20) ask(n + 1);
          }, n ? 3000 : 1200);
          ask(0);
        }
      }

      const frame = () => {
        if (!R) return;
        const now = performance.now(), gap = lastNow ? now - lastNow : 0;
        lastNow = now;
        if (!R.online && gap > 400 && R.phase !== 'done') R.startPerf += gap;
        const rt = (now - R.startPerf) / 1000, dt = Math.min(.1, gap / 1000);
        R.t = rt;
        if (R.phase === 'count') {
          const left = Math.ceil(-rt);
          if (rt >= 0) {
            R.phase = 'race'; R.goUntil = now + 800;
            cdEl.innerHTML = '<span>GO!</span>'; cdEl.classList.remove('pop'); void cdEl.offsetWidth; cdEl.classList.add('pop');
            tone(api, 1046, .35, 'square', .05);
            focusIn();
          } else if (left !== R.cd) {
            R.cd = left;
            const lbl = left > 3 ? 'Get ready' : String(left);
            cdEl.innerHTML = '<span>' + lbl + (left > 3 ? '<small>' + (R.online ? 'Everyone starts together' : 'Place your fingers on the keys') + '</small>' : '') + '</span>';
            cdEl.classList.remove('pop'); void cdEl.offsetWidth; cdEl.classList.add('pop');
            if (left <= 3) tone(api, 523, .18, 'square', .045);
          }
        } else if (R.phase === 'race' && R.goUntil && now > R.goUntil && !tx.done) { cdEl.innerHTML = ''; R.goUntil = 0; }
        const hostSide = !R.online || M.role === 'host';
        const live = R.phase === 'race';
        if (live && hostSide) {
          R.racers.forEach((r, i) => {
            if (r.bot) {
              r.c = Math.min(R.total, botP(r.b, rt));
              if (r.c >= R.total && r.fin == null) { r.fin = r.b.fin; R.order.push(i); }
              r.wpm = wpmNow(r.c, rt);
            } else if (r.me) {
              r.c = curC(); r.k = tx.keys; r.e = tx.errs; r.wpm = wpmNow(r.c, rt);
            } else if (!r.left) r.wpm = r.fin != null ? wpmFin(r) : wpmNow(r.c, rt);
          });
        } else if (live) {
          const me = R.racers[R.me];
          me.c = curC(); me.wpm = wpmNow(me.c, rt);
        }
        R.racers.forEach(r => {
          const pd = r.d || 0;
          r.d = r.me || r.bot || (R.online && M.role === 'host') ? r.c : pd + (r.c - pd) * (1 - Math.exp(-dt * 9));
          r.v = dt > 0 ? (r.d - pd) / dt : 0;
          r.rot += r.v * .09 * dt;
        });
        if (live || R.phase === 'count') {
          if (live) updateHud();
          if (R.online && M.role === 'host') hostTick(rt);
          else if (R.online && M.role === 'guest') sendProgress(false);
          else if (live) {
            if (R.endAt && now > R.endAt && !R.ended) showResults(makeRes(), null, 0);
            else if (rt > 300 && !R.ended) showResults(makeRes(), null, 0);
          }
        } else if (R.phase === 'done' && R.online && M.role === 'host' && !R.lastRes) R.lastRes = makeRes();
        if (!document.hidden) draw(now / 1000);
      };
      api.loop(frame);
      api.interval(() => { if (document.hidden && R && R.online) frame(); }, 250);

      q('.tr-track').addEventListener('pointerdown', () => setTimeout(focusIn, 0));
      root._tr = { get R() { return R; }, get tx() { return tx; }, M, H, cfg, startSolo, curC, showMenu };
      if (api.net.invite) startOnline(); else showMenu();
    }
  });

  Ameplay.covers['typeracer'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="trc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f64b8"/><stop offset="1" stop-color="#0d1b3a"/></linearGradient></defs><rect width="400" height="300" fill="url(#trc-g)"/><g transform="translate(0 40)"><rect x="0" y="40" width="400" height="48" fill="#353a46"/><rect x="0" y="88" width="400" height="48" fill="#3a3f4b"/><rect x="0" y="136" width="400" height="48" fill="#353a46"/><g stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-dasharray="16 12"><path d="M0 88H400M0 136H400"/></g><g fill="#fff"><rect x="350" y="40" width="10" height="144"/></g><g fill="#111"><rect x="350" y="40" width="10" height="10"/><rect x="360" y="50" width="10" height="10"/><rect x="350" y="60" width="10" height="10"/><rect x="360" y="70" width="10" height="10"/><rect x="350" y="80" width="10" height="10"/><rect x="360" y="90" width="10" height="10"/><rect x="350" y="100" width="10" height="10"/><rect x="360" y="110" width="10" height="10"/><rect x="350" y="120" width="10" height="10"/><rect x="360" y="130" width="10" height="10"/><rect x="350" y="140" width="10" height="10"/><rect x="360" y="150" width="10" height="10"/><rect x="350" y="160" width="10" height="10"/><rect x="360" y="170" width="10" height="10"/></g>
<g transform="translate(230 48) scale(1.4)"><rect x="0" y="-6" width="56" height="14" rx="5" fill="#e53935"/><path d="M12-6l7-8h17l10 8z" fill="#e53935"/><path d="M17-6.500l4.500-5.500H34l7 5.500z" fill="#d3ebff"/><rect x="4" y="-1.500" width="48" height="2.200" fill="#fff" opacity=".8"/><rect x="-3" y="-12" width="11" height="2.600" fill="#20232b"/><circle cx="12" cy="8" r="6.800" fill="#14161b"/><circle cx="12" cy="8" r="3.500" fill="#c9ced8"/><circle cx="43" cy="8" r="6.800" fill="#14161b"/><circle cx="43" cy="8" r="3.500" fill="#c9ced8"/></g>
<g transform="translate(120 100) scale(1.4)"><rect x="0" y="-6" width="56" height="14" rx="5" fill="#fdb813"/><path d="M12-6l7-8h17l10 8z" fill="#fdb813"/><path d="M17-6.500l4.500-5.500H34l7 5.500z" fill="#d3ebff"/><rect x="4" y="-1.500" width="48" height="2.200" fill="#fff" opacity=".8"/><rect x="-3" y="-12" width="11" height="2.600" fill="#20232b"/><circle cx="12" cy="8" r="6.800" fill="#14161b"/><circle cx="12" cy="8" r="3.500" fill="#c9ced8"/><circle cx="43" cy="8" r="6.800" fill="#14161b"/><circle cx="43" cy="8" r="3.500" fill="#c9ced8"/></g>
<g transform="translate(60 148) scale(1.4)"><rect x="0" y="-6" width="56" height="14" rx="5" fill="#1e88e5"/><path d="M12-6l7-8h17l10 8z" fill="#1e88e5"/><path d="M17-6.500l4.500-5.500H34l7 5.500z" fill="#d3ebff"/><rect x="4" y="-1.500" width="48" height="2.200" fill="#fff" opacity=".8"/><rect x="-3" y="-12" width="11" height="2.600" fill="#20232b"/><circle cx="12" cy="8" r="6.800" fill="#14161b"/><circle cx="12" cy="8" r="3.500" fill="#c9ced8"/><circle cx="43" cy="8" r="6.800" fill="#14161b"/><circle cx="43" cy="8" r="3.500" fill="#c9ced8"/></g></g>
<g font-family="Nunito, Arial Rounded MT Bold, Arial, sans-serif" font-weight="900"><rect x="40" y="236" width="320" height="38" rx="12" fill="#fff"/><text x="58" y="262" font-size="20" fill="#1b8a4a">the quick brown</text><text x="214" y="262" font-size="20" fill="#4a4f66"> fox jumps</text><rect x="196" y="244" width="3" height="22" fill="#ffb020"/></g></svg>`;
})();
