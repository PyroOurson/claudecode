
(() => {
  'use strict';
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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
  const popText = (root, el, txt) => {
    const r = el.getBoundingClientRect(), o = root.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'gm-pop'; s.textContent = txt;
    s.style.left = (r.left + r.width / 2 - o.left) + 'px'; s.style.top = (r.top - o.top + 6) + 'px';
    s.addEventListener('animationend', () => s.remove());
    root.append(s);
  };
  const menu = (k, t, p) => `<div class="mn"><p class="mn-k">${k}</p><h2 class="mn-t">${t}</h2><p class="mn-p">${p}</p><div class="mn-x"></div><button type="button" class="g-btn mn-go">Play</button><p class="mn-b"></p></div>`;

  const TRIVIA = [];
  Object.entries({
    Science: [
      ['What is the chemical symbol for gold?', 'Au', 'Ag', 'Gd', 'Go'],
      ['Which gas do plants absorb from the air for photosynthesis?', 'Carbon dioxide', 'Oxygen', 'Nitrogen', 'Hydrogen'],
      ['What is the hardest natural substance?', 'Diamond', 'Quartz', 'Granite', 'Topaz'],
      ['How many bones are in the adult human body?', '206', '186', '212', '230', 1],
      ["Which organelle produces most of a cell's energy?", 'Mitochondrion', 'Ribosome', 'Nucleus', 'Golgi apparatus', 1],
      ["What is the most abundant gas in Earth's atmosphere?", 'Nitrogen', 'Oxygen', 'Argon', 'Carbon dioxide'],
      ['At sea level, water boils at what temperature?', '100 °C', '90 °C', '110 °C', '120 °C'],
      ['Which particle carries a negative electric charge?', 'Electron', 'Proton', 'Neutron', 'Photon'],
      ['Which blood cells carry oxygen around the body?', 'Red blood cells', 'White blood cells', 'Platelets', 'Plasma cells'],
      ['What is the chemical symbol for sodium?', 'Na', 'So', 'Sd', 'Sn', 1],
      ['What is the atomic number of carbon?', '6', '8', '12', '4', 1],
      ['Which organ produces insulin?', 'Pancreas', 'Liver', 'Kidney', 'Spleen'],
      ['Roughly how fast does light travel in a vacuum?', '300,000 km/s', '30,000 km/s', '3,000,000 km/s', '150,000 km/s'],
      ['Which element has the chemical symbol Fe?', 'Iron', 'Fluorine', 'Lead', 'Fermium'],
      ['What is the pH of pure water at 25 °C?', '7', '0', '5', '14', 1],
      ['Who developed the theory of general relativity?', 'Albert Einstein', 'Isaac Newton', 'Niels Bohr', 'Max Planck'],
      ['What is the largest organ of the human body?', 'Skin', 'Liver', 'Brain', 'Lungs'],
      ['What is the chemical formula of table salt?', 'NaCl', 'KCl', 'NaOH', 'HCl'],
      ['How many chambers does the human heart have?', '4', '2', '3', '6'],
      ['What do we call water in its solid form?', 'Ice', 'Steam', 'Dew', 'Fog'],
      ['Which organ pumps blood around the body?', 'Heart', 'Lungs', 'Liver', 'Kidneys'],
      ['What is the chemical formula for water?', 'H₂O', 'CO₂', 'O₂', 'H₂O₂'],
      ['What is the most abundant element in the universe?', 'Hydrogen', 'Helium', 'Oxygen', 'Carbon', 1],
      ['What is the chemical symbol for potassium?', 'K', 'P', 'Po', 'Pt', 1],
      ['Who formulated the three laws of motion?', 'Isaac Newton', 'Galileo Galilei', 'Johannes Kepler', 'Albert Einstein', 1],
      ['What is the SI unit of electrical resistance?', 'Ohm', 'Volt', 'Ampere', 'Watt', 1],
      ['Which vitamin does the skin make when exposed to sunlight?', 'Vitamin D', 'Vitamin C', 'Vitamin A', 'Vitamin K', 1],
      ['Roughly how fast does sound travel in air at 20 °C?', '343 m/s', '143 m/s', '743 m/s', '1,243 m/s', 1],
      ['Which noble gas glows bright red-orange in advertising signs?', 'Neon', 'Argon', 'Xenon', 'Krypton', 1],
      ['Which part of the eye controls how much light enters it?', 'Iris', 'Retina', 'Cornea', 'Optic nerve', 1]
    ],
    History: [
      ['In which year did World War II end?', '1945', '1939', '1944', '1950'],
      ['Who was the first President of the United States?', 'George Washington', 'Thomas Jefferson', 'John Adams', 'Abraham Lincoln'],
      ['Which civilization built Machu Picchu?', 'The Inca', 'The Aztecs', 'The Maya', 'The Olmecs'],
      ['In which year did the Berlin Wall fall?', '1989', '1985', '1991', '1979'],
      ['Which ocean liner sank on its maiden voyage in 1912?', '<i>Titanic</i>', '<i>Lusitania</i>', '<i>Britannic</i>', '<i>Queen Mary</i>'],
      ['Who was the first person to walk on the Moon?', 'Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'Michael Collins'],
      ['Which Roman city was buried by Mount Vesuvius in AD 79?', 'Pompeii', 'Ostia', 'Capua', 'Ravenna'],
      ['Who was the principal author of the US Declaration of Independence?', 'Thomas Jefferson', 'Benjamin Franklin', 'George Washington', 'John Hancock', 1],
      ['In which year did Columbus first reach the Americas?', '1492', '1488', '1500', '1519'],
      ['What was the first artificial satellite to orbit Earth?', 'Sputnik 1', 'Explorer 1', 'Vostok 1', 'Telstar 1'],
      ['Which French leader was defeated at the Battle of Waterloo?', 'Napoleon Bonaparte', 'Louis XIV', 'Charles de Gaulle', 'Louis XVI'],
      ['Which country gave the Statue of Liberty to the United States?', 'France', 'United Kingdom', 'Spain', 'Italy'],
      ['Who was the British prime minister for most of World War II?', 'Winston Churchill', 'Neville Chamberlain', 'Clement Attlee', 'Anthony Eden'],
      ['In which year was Magna Carta sealed?', '1215', '1066', '1415', '1314', 1],
      ['In which year did the French Revolution begin?', '1789', '1776', '1799', '1815', 1],
      ['Who was the first woman to win a Nobel Prize?', 'Marie Curie', 'Rosalind Franklin', 'Ada Lovelace', 'Florence Nightingale'],
      ['Who was the first emperor of Rome?', 'Augustus', 'Julius Caesar', 'Nero', 'Caligula', 1],
      ['In which country did the Industrial Revolution begin?', 'Great Britain', 'France', 'Germany', 'United States'],
      ['Which ancient wonder stood in the Egyptian city of Alexandria?', 'The Lighthouse', 'The Colossus', 'The Hanging Gardens', 'The Mausoleum', 1],
      ['Which ancient people built the pyramids at Giza?', 'The Egyptians', 'The Romans', 'The Greeks', 'The Persians'],
      ['Which ship carried the Pilgrims to America in 1620?', '<i>Mayflower</i>', '<i>Santa María</i>', '<i>Endeavour</i>', '<i>Beagle</i>'],
      ['In which year did the Battle of Hastings take place?', '1066', '1086', '1056', '1166', 1],
      ['Which empire was ruled by Suleiman the Magnificent?', 'Ottoman Empire', 'Mughal Empire', 'Persian Empire', 'Byzantine Empire', 1],
      ['Who was the first emperor of a unified China?', 'Qin Shi Huang', 'Kublai Khan', 'Sun Yat-sen', 'Liu Bang', 1],
      ['In which year did the American Civil War end?', '1865', '1861', '1870', '1859', 1],
      ['Which treaty formally ended World War I between Germany and the Allies?', 'Treaty of Versailles', 'Treaty of Paris', 'Treaty of Utrecht', 'Treaty of Westphalia', 1],
      ['Who was the last Tsar of Russia?', 'Nicholas II', 'Alexander III', 'Peter the Great', 'Ivan IV', 1],
      ['Which ancient city is traditionally said to have had the Hanging Gardens?', 'Babylon', 'Nineveh', 'Ur', 'Carthage', 1],
      ['Whose expedition was the first to sail around the world (1519–1522)?', 'Ferdinand Magellan', 'Vasco da Gama', 'Francis Drake', 'James Cook', 1],
      ['Which Roman emperor ordered a wall built across northern Britain around AD 122?', 'Hadrian', 'Augustus', 'Nero', 'Constantine', 1]
    ],
    'Arts & Literature': [
      ['Who painted the <i>Mona Lisa</i>?', 'Leonardo da Vinci', 'Michelangelo', 'Raphael', 'Titian'],
      ['Who wrote <i>Romeo and Juliet</i>?', 'William Shakespeare', 'Christopher Marlowe', 'Charles Dickens', 'John Milton'],
      ['Who wrote the novel <i>1984</i>?', 'George Orwell', 'Aldous Huxley', 'Ray Bradbury', 'H. G. Wells'],
      ['Who painted <i>The Starry Night</i>?', 'Vincent van Gogh', 'Claude Monet', 'Paul Cézanne', 'Edvard Munch'],
      ['Who composed the <i>Moonlight Sonata</i>?', 'Ludwig van Beethoven', 'Wolfgang Amadeus Mozart', 'Frédéric Chopin', 'Johann Sebastian Bach', 1],
      ['Who wrote <i>Pride and Prejudice</i>?', 'Jane Austen', 'Charlotte Brontë', 'Emily Brontë', 'Mary Shelley'],
      ['In which city is the Louvre museum?', 'Paris', 'London', 'Rome', 'Madrid'],
      ['Who carved the marble statue of <i>David</i> completed in 1504?', 'Michelangelo', 'Auguste Rodin', 'Antonio Canova', 'Henry Moore'],
      ['Who wrote <i>Don Quixote</i>?', 'Miguel de Cervantes', 'Gabriel García Márquez', 'Lope de Vega', 'Jorge Luis Borges', 1],
      ['Who painted <i>Girl with a Pearl Earring</i>?', 'Johannes Vermeer', 'Rembrandt', 'Frans Hals', 'Vincent van Gogh', 1],
      ['Which ancient Greek poet is credited with <i>The Odyssey</i>?', 'Homer', 'Virgil', 'Sophocles', 'Ovid'],
      ['How many lines does a traditional sonnet have?', '14', '10', '12', '16', 1],
      ['Who composed <i>The Four Seasons</i>?', 'Antonio Vivaldi', 'Johann Sebastian Bach', 'George Frideric Handel', 'Joseph Haydn'],
      ['Which author created Sherlock Holmes?', 'Arthur Conan Doyle', 'Agatha Christie', 'Edgar Allan Poe', 'Wilkie Collins'],
      ["In <i>Moby-Dick</i>, what is the name of the ship's captain?", 'Ahab', 'Nemo', 'Hook', 'Flint', 1],
      ['Who painted the ceiling of the Sistine Chapel?', 'Michelangelo', 'Raphael', 'Leonardo da Vinci', 'Caravaggio'],
      ['Who wrote <i>War and Peace</i>?', 'Leo Tolstoy', 'Fyodor Dostoevsky', 'Anton Chekhov', 'Ivan Turgenev'],
      ['Salvador Dalí is most associated with which art movement?', 'Surrealism', 'Cubism', 'Impressionism', 'Pop art', 1],
      ['Who wrote <i>The Great Gatsby</i>?', 'F. Scott Fitzgerald', 'Ernest Hemingway', 'John Steinbeck', 'William Faulkner'],
      ['How many keys does a standard modern piano have?', '88', '76', '72', '96'],
      ['Who wrote <i>Harry Potter and the Philosopher’s Stone</i>?', 'J. K. Rowling', 'Roald Dahl', 'C. S. Lewis', 'Philip Pullman'],
      ['How many strings does a standard violin have?', '4', '5', '6', '3'],
      ['Who wrote <i>Frankenstein</i>?', 'Mary Shelley', 'Bram Stoker', 'Edgar Allan Poe', 'Percy Bysshe Shelley'],
      ['Who wrote <i>Crime and Punishment</i>?', 'Fyodor Dostoevsky', 'Leo Tolstoy', 'Nikolai Gogol', 'Ivan Turgenev', 1],
      ['Who composed the opera <i>The Magic Flute</i>?', 'Wolfgang Amadeus Mozart', 'Giuseppe Verdi', 'Richard Wagner', 'Giacomo Puccini', 1],
      ['Who painted <i>The Persistence of Memory</i>, with its melting clocks?', 'Salvador Dalí', 'René Magritte', 'Joan Miró', 'Max Ernst', 1],
      ['Who wrote the epic poem <i>Paradise Lost</i>?', 'John Milton', 'Geoffrey Chaucer', 'Edmund Spenser', 'John Donne', 1],
      ['In which country is Shakespeare’s <i>Hamlet</i> set?', 'Denmark', 'Norway', 'Sweden', 'Scotland', 1],
      ['Who painted <i>The Birth of Venus</i>?', 'Sandro Botticelli', 'Titian', 'Raphael', 'Giotto', 1]
    ],
    Nature: [
      ['What is the largest mammal on Earth?', 'Blue whale', 'African elephant', 'Sperm whale', 'Giraffe'],
      ['How many legs does a spider have?', '8', '6', '10', '12'],
      ['What is the fastest land animal?', 'Cheetah', 'Lion', 'Pronghorn', 'Greyhound'],
      ['Bees make honey from which substance collected from flowers?', 'Nectar', 'Pollen', 'Sap', 'Dew'],
      ['What is a baby kangaroo called?', 'Joey', 'Kit', 'Cub', 'Calf'],
      ['Which of these flightless birds breeds in Antarctica?', 'Penguin', 'Ostrich', 'Emu', 'Kiwi'],
      ['What is the tallest living animal?', 'Giraffe', 'African elephant', 'Ostrich', 'Moose'],
      ['How many hearts does an octopus have?', '3', '1', '2', '4', 1],
      ['What kind of animal is a Komodo dragon?', 'Lizard', 'Snake', 'Crocodile', 'Turtle'],
      ['What is the largest species of shark?', 'Whale shark', 'Great white shark', 'Basking shark', 'Tiger shark', 1],
      ['What is the process by which a caterpillar becomes a butterfly?', 'Metamorphosis', 'Photosynthesis', 'Migration', 'Hibernation'],
      ['Which tree produces acorns?', 'Oak', 'Maple', 'Pine', 'Birch'],
      ['What is a group of lions called?', 'A pride', 'A pack', 'A herd', 'A school'],
      ['Which mammal is capable of true flight?', 'Bat', 'Flying squirrel', 'Sugar glider', 'Colugo', 1],
      ['What do giant pandas mainly eat?', 'Bamboo', 'Eucalyptus', 'Fish', 'Berries'],
      ['What is the largest bird in the world?', 'Ostrich', 'Emu', 'Albatross', 'Andean condor'],
      ['What are animals that eat only plants called?', 'Herbivores', 'Carnivores', 'Omnivores', 'Insectivores'],
      ['What do snakes mainly use their forked tongues for?', 'Smelling', 'Hearing', 'Drinking', 'Breathing', 1],
      ['Which part of a plant absorbs water from the soil?', 'Roots', 'Leaves', 'Flowers', 'Petals'],
      ['How many legs does an insect have?', '6', '8', '4', '10'],
      ['Which big cat is known as the “king of the jungle”?', 'Lion', 'Tiger', 'Leopard', 'Jaguar'],
      ['Which is the only continent with no native ants?', 'Antarctica', 'Australia', 'Europe', 'South America', 1],
      ['What is a male honeybee called?', 'Drone', 'Worker', 'Buck', 'Jack', 1],
      ['Which land mammal has the longest pregnancy?', 'Elephant', 'Giraffe', 'Rhinoceros', 'Hippopotamus', 1],
      ['Which bird can fly backwards?', 'Hummingbird', 'Kingfisher', 'Swift', 'Sparrow', 1],
      ['What is the green pigment in plants called?', 'Chlorophyll', 'Carotene', 'Melanin', 'Haemoglobin', 1],
      ['What is a group of crows called?', 'A murder', 'A parliament', 'A gaggle', 'A pod', 1],
      ['How many compartments does a cow’s stomach have?', '4', '2', '3', '6', 1],
      ['Which bird is the fastest in a hunting dive?', 'Peregrine falcon', 'Golden eagle', 'Common swift', 'Albatross', 1],
      ['Which plant produces the largest single flower in the world?', 'Rafflesia', 'Sunflower', 'Lotus', 'Magnolia', 1]
    ],
    Geography: [
      ['What is the capital of Japan?', 'Tokyo', 'Kyoto', 'Osaka', 'Seoul'],
      ['What is the largest ocean on Earth?', 'Pacific', 'Atlantic', 'Indian', 'Arctic'],
      ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth', 1],
      ['What is the largest country by area?', 'Russia', 'Canada', 'China', 'United States'],
      ['In which country is Mount Kilimanjaro?', 'Tanzania', 'Kenya', 'Uganda', 'Ethiopia', 1],
      ['What is the capital of Canada?', 'Ottawa', 'Toronto', 'Vancouver', 'Montreal'],
      ['What is the highest mountain above sea level?', 'Mount Everest', 'K2', 'Kangchenjunga', 'Mont Blanc'],
      ['What is the largest hot desert in the world?', 'Sahara', 'Gobi', 'Kalahari', 'Arabian'],
      ['How many continents are there in the most widely taught model?', '7', '5', '6', '8'],
      ['What is the capital of Italy?', 'Rome', 'Milan', 'Venice', 'Florence'],
      ['In which country is the city of Marrakesh?', 'Morocco', 'Algeria', 'Tunisia', 'Egypt', 1],
      ['Most of the Amazon rainforest lies in which country?', 'Brazil', 'Peru', 'Colombia', 'Venezuela'],
      ['What is the smallest country in the world by area?', 'Vatican City', 'Monaco', 'San Marino', 'Liechtenstein'],
      ['Which river flows through London?', 'Thames', 'Seine', 'Danube', 'Severn'],
      ['Oslo is the capital of which country?', 'Norway', 'Sweden', 'Denmark', 'Finland'],
      ['Which US state is made up entirely of islands?', 'Hawaii', 'Alaska', 'California', 'Florida'],
      ['What is the largest of the Great Lakes?', 'Lake Superior', 'Lake Michigan', 'Lake Huron', 'Lake Erie', 1],
      ['What is the capital of Egypt?', 'Cairo', 'Alexandria', 'Luxor', 'Giza'],
      ['Which line divides Earth into the Northern and Southern Hemispheres?', 'The Equator', 'Tropic of Cancer', 'Prime Meridian', 'Arctic Circle'],
      ['What is the capital of France?', 'Paris', 'Lyon', 'Marseille', 'Nice'],
      ['On which continent is Brazil?', 'South America', 'Africa', 'North America', 'Europe'],
      ['What is the longest river in South America?', 'Amazon', 'Paraná', 'Orinoco', 'Magdalena', 1],
      ['What is the capital of Turkey?', 'Ankara', 'Istanbul', 'Izmir', 'Antalya', 1],
      ['What is the capital of New Zealand?', 'Wellington', 'Auckland', 'Christchurch', 'Hamilton', 1],
      ['Which strait separates Spain from Morocco?', 'Strait of Gibraltar', 'Bosporus', 'Strait of Hormuz', 'Strait of Dover', 1],
      ['What is the deepest lake in the world?', 'Lake Baikal', 'Lake Tanganyika', 'Lake Superior', 'Lake Victoria', 1],
      ['Which African country has the largest population?', 'Nigeria', 'Ethiopia', 'Egypt', 'South Africa', 1],
      ['Which country has more lakes than any other?', 'Canada', 'Russia', 'Finland', 'United States', 1],
      ['What is the longest mountain range above sea level?', 'Andes', 'Himalayas', 'Rocky Mountains', 'Alps', 1]
    ],
    Sport: [
      ['How many players does each side have on the field in soccer?', '11', '9', '10', '12'],
      ['In which sport would you perform a slam dunk?', 'Basketball', 'Volleyball', 'Tennis', 'Rugby'],
      ['How many years normally separate two Summer Olympic Games?', '4', '2', '3', '5'],
      ['In tennis, what is a score of zero called?', 'Love', 'Nil', 'Duck', 'Zip'],
      ['How many holes are played in a standard round of golf?', '18', '9', '12', '24'],
      ['In which country were the ancient Olympic Games held?', 'Greece', 'Italy', 'Egypt', 'Turkey'],
      ['What is a perfect score in ten-pin bowling?', '300', '200', '250', '400', 1],
      ['How many rings are on the Olympic flag?', '5', '4', '6', '7'],
      ['How many balls are in a standard over in cricket?', '6', '4', '5', '8', 1],
      ['Which sport uses a shuttlecock?', 'Badminton', 'Squash', 'Table tennis', 'Lacrosse'],
      ['How long is a marathon?', '42.195 km', '40 km', '45 km', '50 km'],
      ['In which sport can you score a try?', 'Rugby', 'Cricket', 'Soccer', 'Baseball'],
      ['How many players per team are on a basketball court at once?', '5', '6', '7', '4'],
      ['The Tour de France is a race in which sport?', 'Cycling', 'Running', 'Motor racing', 'Sailing'],
      ['In which sport are “birdie” and “eagle” scoring terms?', 'Golf', 'Tennis', 'Cricket', 'Darts'],
      ['How many points is a touchdown worth in American football?', '6', '3', '7', '5'],
      ['Which martial art’s name means “the gentle way”?', 'Judo', 'Karate', 'Taekwondo', 'Kung fu', 1],
      ['In Olympic archery, what colour is the innermost ring of the target?', 'Gold', 'Red', 'Blue', 'Black', 1],
      ['What is the maximum break in snooker without a free ball?', '147', '140', '155', '180', 1],
      ['How many players does a volleyball team have on court?', '6', '5', '7', '8'],
      ['Which colour card sends a soccer player off the field?', 'Red', 'Yellow', 'Blue', 'Green'],
      ['How many minutes does a standard soccer match last, before stoppage time?', '90', '80', '100', '60'],
      ['Which country won the first FIFA World Cup in 1930?', 'Uruguay', 'Brazil', 'Argentina', 'Italy', 1],
      ['How many players does a rugby union team have on the field?', '15', '13', '11', '12', 1],
      ['Which city hosted the first modern Olympic Games in 1896?', 'Athens', 'Paris', 'London', 'Rome', 1],
      ['What is the diameter of a basketball hoop’s rim?', '18 inches', '16 inches', '20 inches', '22 inches', 1],
      ['How many squares are on a chessboard?', '64', '81', '100', '48', 1],
      ['Which tennis Grand Slam tournament is played on clay?', 'French Open', 'Wimbledon', 'US Open', 'Australian Open', 1],
      ['How long is an Olympic swimming pool?', '50 m', '25 m', '100 m', '75 m', 1]
    ],
    Technology: [
      ['What does CPU stand for?', 'Central Processing Unit', 'Central Program Utility', 'Computer Personal Unit', 'Core Processing Utility'],
      ['What does HTML stand for?', 'HyperText Markup Language', 'HighText Machine Language', 'Hyperlink Text Management Language', 'Home Tool Markup Language'],
      ['Who co-founded Microsoft with Paul Allen?', 'Bill Gates', 'Steve Jobs', 'Steve Wozniak', 'Larry Page'],
      ['What does URL stand for?', 'Uniform Resource Locator', 'Universal Reference Link', 'Unified Routing Locator', 'Uniform Retrieval Link'],
      ['How many bits are in a byte?', '8', '4', '10', '16'],
      ['What does Wi-Fi use to carry data?', 'Radio waves', 'Infrared light', 'Ultrasound', 'Visible light'],
      ['What is the binary number 1010 in decimal?', '10', '8', '12', '5', 1],
      ['Who invented the World Wide Web?', 'Tim Berners-Lee', 'Vint Cerf', 'Alan Turing', 'Bill Gates', 1],
      ['What does RAM stand for?', 'Random Access Memory', 'Read Access Memory', 'Rapid Action Memory', 'Run-time Allocated Memory'],
      ['Which programming language shares its name with an Indonesian island?', 'Java', 'Python', 'Ruby', 'Swift', 1],
      ['What does GPS stand for?', 'Global Positioning System', 'General Positioning Service', 'Global Pointing Satellite', 'Geographic Position Sensor'],
      ['Who proposed a famous test of machine intelligence in 1950?', 'Alan Turing', 'John von Neumann', 'Charles Babbage', 'Claude Shannon', 1],
      ['What does PDF stand for?', 'Portable Document Format', 'Printable Data File', 'Public Document Format', 'Page Description File'],
      ['What does LAN stand for?', 'Local Area Network', 'Large Access Network', 'Linked Area Node', 'Long Area Network'],
      ['Who is often called the first computer programmer?', 'Ada Lovelace', 'Grace Hopper', 'Mary Somerville', 'Alan Turing', 1],
      ['What does USB stand for?', 'Universal Serial Bus', 'Unified System Bus', 'Universal Signal Board', 'Ultra Speed Bus'],
      ['Which company makes the iPhone?', 'Apple', 'Samsung', 'Google', 'Nokia'],
      ['In computing, what does “AI” stand for?', 'Artificial intelligence', 'Automated interface', 'Advanced integration', 'Analog input'],
      ['What is malicious software that demands payment to unlock files called?', 'Ransomware', 'Spyware', 'Adware', 'Firmware'],
      ['What device moves the pointer on a computer screen?', 'Mouse', 'Monitor', 'Speaker', 'Scanner'],
      ['What does “www” stand for in a web address?', 'World Wide Web', 'World Web Wide', 'Wide World Web', 'Web World Wide'],
      ['Which company makes the Windows operating system?', 'Microsoft', 'Apple', 'IBM', 'Intel'],
      ['What does SQL stand for?', 'Structured Query Language', 'Simple Query Logic', 'Standard Question Language', 'Sequential Query List', 1],
      ['In which year was the first iPhone released?', '2007', '2005', '2009', '2010', 1],
      ['Who co-founded Apple with Steve Jobs and Ronald Wayne?', 'Steve Wozniak', 'Bill Gates', 'Paul Allen', 'Larry Ellison', 1],
      ['What is 2 to the power of 10?', '1024', '1000', '512', '2048', 1],
      ['What does HTTP stand for?', 'HyperText Transfer Protocol', 'High Transfer Text Protocol', 'Hyperlink Text Transfer Process', 'Host Text Transfer Protocol', 1],
      ['What does DNS turn domain names into?', 'IP addresses', 'Passwords', 'Email addresses', 'File names', 1],
      ['Which programming language was created by Guido van Rossum?', 'Python', 'Java', 'C++', 'Ruby', 1],
      ['What does CSS stand for in web design?', 'Cascading Style Sheets', 'Computer Style Sheets', 'Creative Style System', 'Colour Styling Syntax', 1]
    ],
    Language: [
      ['What is the plural of “mouse” (the animal)?', 'Mice', 'Mouses', 'Meese', 'Mices'],
      ['Which word is a synonym of “happy”?', 'Joyful', 'Gloomy', 'Weary', 'Bitter'],
      ['What is the opposite of “ancient”?', 'Modern', 'Antique', 'Elderly', 'Historic'],
      ['How many letters are in the English alphabet?', '26', '24', '25', '28'],
      ['How do you say “thank you” in French?', 'Merci', 'Gracias', 'Danke', 'Grazie'],
      ['What is the Spanish word for “dog”?', 'Perro', 'Gato', 'Casa', 'Pájaro'],
      ['What are words that sound alike but differ in meaning called?', 'Homophones', 'Synonyms', 'Antonyms', 'Acronyms', 1],
      ['What does the prefix “bi-” mean?', 'Two', 'One', 'Three', 'Half'],
      ['Which language has the most native speakers?', 'Mandarin Chinese', 'English', 'Spanish', 'Hindi'],
      ['Which word reads the same forwards and backwards?', 'Level', 'Lever', 'Label', 'Lemon'],
      ['What does <i>carpe diem</i> mean?', 'Seize the day', 'Love conquers all', 'Know thyself', 'Time flies', 1],
      ['How do you say “thank you” in Japanese?', 'Arigatou', 'Konnichiwa', 'Sayonara', 'Ohayou'],
      ['What is the past tense of “swim”?', 'Swam', 'Swum', 'Swimmed', 'Swammed'],
      ['What is a word with the opposite meaning of another called?', 'Antonym', 'Synonym', 'Homonym', 'Pronoun'],
      ['From which language does the word “kindergarten” come?', 'German', 'Dutch', 'French', 'Swedish', 1],
      ['What does “e.g.” mean?', 'For example', 'That is', 'And so on', 'Note well'],
      ['How do you say “hello” in German?', 'Hallo', 'Hola', 'Bonjour', 'Ciao'],
      ['What is a word like NASA, formed from initial letters, called?', 'Acronym', 'Anagram', 'Palindrome', 'Homonym', 1],
      ['What is the opposite of “hot”?', 'Cold', 'Warm', 'Wet', 'Dry'],
      ['Which of these letters is a vowel?', 'E', 'B', 'K', 'T'],
      ['Which punctuation mark ends a direct question?', 'Question mark', 'Semicolon', 'Colon', 'Apostrophe'],
      ['What is the Latin plural of “cactus”?', 'Cacti', 'Cactae', 'Cacta', 'Cactis', 1],
      ['What is a word that imitates a sound, like “buzz”, called?', 'Onomatopoeia', 'Alliteration', 'Hyperbole', 'Metaphor', 1],
      ['What is the official language of Brazil?', 'Portuguese', 'Spanish', 'French', 'Italian', 1],
      ['What does the Latin phrase <i>et cetera</i> mean?', 'And the rest', 'For example', 'In good faith', 'By itself', 1],
      ['How many letters are in the modern Greek alphabet?', '24', '26', '22', '28', 1],
      ['What is a comparison using “like” or “as” called?', 'Simile', 'Metaphor', 'Idiom', 'Irony', 1],
      ['Which alphabet is used to write Russian?', 'Cyrillic', 'Latin', 'Greek', 'Arabic', 1]
    ],
    Space: [
      ['Which planet is closest to the Sun?', 'Mercury', 'Venus', 'Mars', 'Earth'],
      ['Which planet is known as the Red Planet?', 'Mars', 'Jupiter', 'Venus', 'Saturn'],
      ['What is the largest planet in our solar system?', 'Jupiter', 'Saturn', 'Neptune', 'Uranus'],
      ['How many planets are in our solar system?', '8', '7', '9', '10'],
      ['What is the name of our galaxy?', 'The Milky Way', 'Andromeda', 'Triangulum', 'Sombrero'],
      ['Who was the first human in space?', 'Yuri Gagarin', 'Neil Armstrong', 'Alan Shepard', 'John Glenn'],
      ['Which planet has the most prominent ring system?', 'Saturn', 'Jupiter', 'Uranus', 'Neptune'],
      ['What is the closest star to Earth?', 'The Sun', 'Proxima Centauri', 'Sirius', 'Polaris'],
      ['About how long does sunlight take to reach Earth?', '8 minutes', '8 seconds', '8 hours', '8 days', 1],
      ['What is the hottest planet in our solar system?', 'Venus', 'Mercury', 'Mars', 'Jupiter'],
      ['What does a light-year measure?', 'Distance', 'Time', 'Brightness', 'Speed'],
      ['Which planet spins on its side, tilted about 98°?', 'Uranus', 'Neptune', 'Saturn', 'Venus', 1],
      ['Which space telescope was launched in 1990?', 'Hubble', 'Kepler', 'Spitzer', 'James Webb', 1],
      ['Which former ninth planet was reclassified as a dwarf planet in 2006?', 'Pluto', 'Ceres', 'Eris', 'Haumea'],
      ["Roughly how strong is the Moon's surface gravity compared to Earth's?", 'About one sixth', 'About one half', 'About one tenth', 'About one third', 1],
      ['Titan is a moon of which planet?', 'Saturn', 'Jupiter', 'Neptune', 'Uranus', 1],
      ['Which program first landed humans on the Moon?', 'Apollo', 'Gemini', 'Mercury', 'Artemis'],
      ['What are stars mostly made of?', 'Hydrogen and helium', 'Oxygen and nitrogen', 'Iron and nickel', 'Carbon and silicon'],
      ['Which force keeps the planets in orbit around the Sun?', 'Gravity', 'Magnetism', 'Friction', 'Static electricity'],
      ['What is a space rock that reaches the ground called?', 'Meteorite', 'Comet', 'Nebula', 'Quasar'],
      ['Which star is at the centre of our solar system?', 'The Sun', 'Sirius', 'Polaris', 'Vega'],
      ['What is the largest moon in the solar system?', 'Ganymede', 'Titan', 'Callisto', 'Europa', 1],
      ['Which planet has the shortest day?', 'Jupiter', 'Saturn', 'Earth', 'Mars', 1],
      ['What is the boundary around a black hole beyond which nothing can escape?', 'Event horizon', 'Photon sphere', 'Accretion disc', 'Corona', 1],
      ['Who was the first woman in space?', 'Valentina Tereshkova', 'Sally Ride', 'Svetlana Savitskaya', 'Mae Jemison', 1],
      ['In which year did Apollo 11 land on the Moon?', '1969', '1967', '1971', '1965', 1],
      ['What is the giant volcano on Mars called?', 'Olympus Mons', 'Mauna Kea', 'Valles Marineris', 'Elysium Planitia', 1],
      ['Phobos and Deimos are moons of which planet?', 'Mars', 'Jupiter', 'Venus', 'Neptune', 1]
    ],
    Food: [
      ['Sushi is most closely associated with which country?', 'Japan', 'China', 'Korea', 'Thailand'],
      ['What is the main ingredient of guacamole?', 'Avocado', 'Tomato', 'Lime', 'Pea'],
      ['Which nut is used to make marzipan?', 'Almond', 'Peanut', 'Cashew', 'Walnut'],
      ['What is tofu made from?', 'Soybeans', 'Rice', 'Wheat', 'Chickpeas'],
      ['What is the most expensive spice by weight?', 'Saffron', 'Cinnamon', 'Paprika', 'Turmeric', 1],
      ['Which pasta’s name means “little ears”?', 'Orecchiette', 'Farfalle', 'Penne', 'Fusilli', 1],
      ['Paella comes from which country?', 'Spain', 'Italy', 'Portugal', 'Mexico'],
      ['What is the main ingredient of hummus?', 'Chickpeas', 'Lentils', 'Fava beans', 'Peas'],
      ['Risotto is traditionally made with which grain?', 'Rice', 'Barley', 'Quinoa', 'Millet'],
      ['Which microorganism makes bread dough rise?', 'Yeast', 'Algae', 'Mould', 'Plankton'],
      ['Japanese miso is made mainly from which fermented ingredient?', 'Soybeans', 'Seaweed', 'Fish', 'Mushrooms', 1],
      ['Pho is a noodle soup from which country?', 'Vietnam', 'Thailand', 'China', 'Cambodia', 1],
      ['Which spice gives curry powder much of its yellow colour?', 'Turmeric', 'Cumin', 'Ginger', 'Cinnamon'],
      ['Which vegetable gives borscht its deep red colour?', 'Beetroot', 'Carrot', 'Potato', 'Onion', 1],
      ['Which cheese is traditional on a Margherita pizza?', 'Mozzarella', 'Cheddar', 'Gouda', 'Brie'],
      ['Wine is traditionally made by fermenting which fruit?', 'Grapes', 'Apples', 'Pears', 'Oranges'],
      ['Which Italian dessert layers coffee-soaked ladyfingers with mascarpone?', 'Tiramisu', 'Panna cotta', 'Cannoli', 'Gelato'],
      ['Raisins are made by drying which fruit?', 'Grapes', 'Plums', 'Figs', 'Apricots'],
      ['What is the main ingredient of a traditional omelette?', 'Eggs', 'Flour', 'Milk', 'Potatoes'],
      ['Kimchi is a traditional dish from which country?', 'Korea', 'Japan', 'China', 'Vietnam'],
      ['Prunes are dried versions of which fruit?', 'Plums', 'Grapes', 'Figs', 'Dates'],
      ['Which country is most famous for maple syrup?', 'Canada', 'Brazil', 'India', 'Egypt'],
      ['Japanese sake is brewed from which grain?', 'Rice', 'Barley', 'Wheat', 'Millet'],
      ['Manchego cheese comes from which country?', 'Spain', 'Italy', 'France', 'Greece', 1],
      ['Which pastry is used to make profiteroles?', 'Choux pastry', 'Puff pastry', 'Filo pastry', 'Shortcrust pastry', 1],
      ['Gazpacho is a cold soup made mainly from which ingredient?', 'Tomatoes', 'Potatoes', 'Lentils', 'Pumpkin', 1],
      ['Which Japanese dish is thinly sliced raw fish served without rice?', 'Sashimi', 'Tempura', 'Ramen', 'Udon', 1],
      ['Traditional feta cheese is made mainly from which milk?', 'Sheep’s milk', 'Cow’s milk', 'Buffalo milk', 'Camel milk', 1],
      ['Which herb gives classic pesto alla genovese its green colour?', 'Basil', 'Parsley', 'Mint', 'Coriander', 1],
      ['Goulash is a national dish of which country?', 'Hungary', 'Austria', 'Poland', 'Czechia', 1]
    ]
  }).forEach(([c, list]) => list.forEach(([q, a, w1, w2, w3, h]) => TRIVIA.push({ q, a, w: [w1, w2, w3], c, h: !!h })));
  const CAT_COL = { Science: '#3d8bfd', History: '#c26a2b', 'Arts & Literature': '#a855f7', Nature: '#26a96c', Geography: '#0e9aa7', Sport: '#ef476f', Technology: '#5a63e8', Language: '#f28c28', Space: '#3b2d8f', Food: '#d9480f' };
  const ICON_OK = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  const ICON_NO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  Ameplay.register({
    id: 'trivia',
    title: 'Trivia',
    category: 'Quiz',
    better: 'high',
    width: 760,
    blurb: 'Ten topics, two difficulties, fifteen seconds a question.',
    help: '<kbd>1</kbd>–<kbd>4</kbd> or <kbd>A</kbd>–<kbd>D</kbd> to answer · <kbd>F</kbd> 50:50 · <kbd>S</kbd> skip · tap an option',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 10h36a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H28l-9 8v-8h-5a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6z"/><path d="M27 22a5 5 0 1 1 7.5 4.33c-1.5.87-2.5 1.9-2.5 3.67v1.5"/><circle cx="32" cy="37" r="1.7" fill="currentColor" stroke="none"/></svg>',
    css: kitCss('trivia') + `
.gm-trivia{justify-content:flex-start;align-items:stretch;gap:0;min-height:520px;padding:clamp(14px,2.6vw,24px);border-radius:20px;background:radial-gradient(120% 90% at 50% 15%,#ffe49c 0%,#ffcb52 62%,#f4ae30 100%);overflow:hidden}
.gm-trivia .tv-cats{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-bottom:10px}
.gm-trivia .tv-cats button{height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--sunk);color:var(--ink-2);font:800 13.5px/1 var(--sans);cursor:pointer;touch-action:manipulation}
.gm-trivia .tv-cats button[aria-pressed="true"]{background:var(--cc);color:#fff;box-shadow:0 4px 0 rgba(31,29,43,.2)}
.gm-trivia .gm-play{display:flex;flex-direction:column;flex:1}
.gm-trivia .tv-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.gm-trivia .tv-num{padding:7px 13px;border-radius:999px;background:rgba(255,255,255,.75);font-size:13px;font-weight:800;color:var(--ink-2);font-variant-numeric:tabular-nums}
.gm-trivia .tv-num b{color:var(--ink);font-weight:900}
.gm-trivia .tv-cat{padding:7px 13px;border-radius:999px;background:var(--cc,#7b4fd6);color:#fff;font-size:11.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}
.gm-trivia .tv-life{display:flex;gap:6px;margin-left:auto}
.gm-trivia .tv-life button{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border:0;border-radius:999px;background:#fff;color:var(--ink);font:900 13px/1 var(--sans);cursor:pointer;box-shadow:0 3px 0 rgba(160,105,10,.45);touch-action:manipulation}
.gm-trivia .tv-life button:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(160,105,10,.45)}
.gm-trivia .tv-life button:disabled{opacity:.45;cursor:default;box-shadow:none;transform:none}
.gm-trivia .tv-life kbd{height:18px;min-width:18px;padding:0 4px;font-size:10px}
.gm-trivia .tv-time{height:12px;margin-top:12px;border-radius:999px;background:rgba(255,255,255,.55);overflow:hidden;box-shadow:inset 0 2px 3px rgba(150,95,0,.22)}
.gm-trivia .tv-time i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#1fa36d,#7ed957);transform-origin:left center}
.gm-trivia .tv-time i.low{background:linear-gradient(90deg,#e8383d,#ff8a5c)}
.gm-trivia .tv-stage{flex:1;display:flex;flex-direction:column;justify-content:center;padding:18px 0;transition:transform .2s var(--ease),opacity .16s var(--ease)}
.gm-trivia .tv-stage.out{opacity:0;transform:translateX(-24px)}
.gm-trivia .tv-stage.pre{opacity:0;transform:translateX(24px);transition:none}
.gm-trivia .tv-q{display:grid;place-items:center;min-height:3.4em;margin:0 0 18px;padding:20px 24px;border-radius:24px;background:#fff;font:900 clamp(21px,3.4vw,30px)/1.2 var(--sans);letter-spacing:-.015em;color:var(--ink);text-align:center;text-wrap:balance;box-shadow:0 7px 0 rgba(196,128,16,.4)}
.gm-trivia .tv-opts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.gm-trivia .tv-opt{--c:#7b4fd6;--d:#5c33b3;display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 16px 10px 10px;border:0;border-radius:18px;background:var(--c);color:#fff;font:800 16px/1.25 var(--sans);text-align:left;cursor:pointer;box-shadow:0 5px 0 var(--d);touch-action:manipulation}
.gm-trivia .tv-opt:active{transform:translateY(3px);box-shadow:0 2px 0 var(--d)}
.gm-trivia .tv-opt i{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#fff;color:var(--c);font:900 17px/1 var(--sans);font-style:normal}
.gm-trivia .tv-opt[data-i="1"]{--c:#26b37a;--d:#1a8a5c}
.gm-trivia .tv-opt[data-i="2"]{--c:#ef476f;--d:#c32d52}
.gm-trivia .tv-opt[data-i="3"]{--c:#3d8bfd;--d:#2766c9}
.gm-trivia .tv-opt.right{--c:#22b07d;--d:#167a55}
.gm-trivia .tv-opt.right i{animation:gmTvPing .45s var(--spring)}
.gm-trivia .tv-opt.bad{--c:#ef4f4f;--d:#b42f2f;animation:gmTvShake .36s}
.gm-trivia .tv-opt.dim{opacity:.38}
.gm-trivia .tv-opt.gone{opacity:.16;pointer-events:none}
.gm-trivia .tv-dots{display:flex;justify-content:center;gap:8px}
.gm-trivia .tv-dots i{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.55)}
.gm-trivia .tv-dots i.cur{background:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.45)}
.gm-trivia .tv-dots i.ok{background:#22b07d}
.gm-trivia .tv-dots i.no{background:#ef4f4f}
@media (max-width:560px){.gm-trivia{min-height:0}.gm-trivia .tv-opts{grid-template-columns:1fr;gap:9px}.gm-trivia .tv-opt{min-height:52px;font-size:15px}.gm-trivia .tv-opt i{width:32px;height:32px;font-size:15px}.gm-trivia .tv-q{padding:16px;font-size:20px;margin-bottom:14px}.gm-trivia .tv-life{margin-left:0}}
@media (pointer:coarse){.gm-trivia .tv-cats button,.gm-trivia .tv-life button{min-height:40px}.gm-trivia .tv-life kbd{display:none}}
@keyframes gmTvShake{25%{transform:translateX(-7px)}50%{transform:translateX(6px)}75%{transform:translateX(-3px)}}
@keyframes gmTvPing{40%{transform:scale(1.3)}}
`,
    mount(root, api) {
      const LIMIT = 15, ROUND = 10, CATS = ['Mixed', ...Object.keys(CAT_COL)];
      const saved = api.load() || {};
      let recent = Array.isArray(saved.recent) ? saved.recent : [];
      const bests = saved.bests && typeof saved.bests === 'object' ? saved.bests : {};
      const sel = { cat: CATS.includes(saved.cat) ? saved.cat : 'Mixed', diff: saved.diff === 'hard' ? 'hard' : 'easy' };
      const persist = () => api.save({ recent, bests, cat: sel.cat, diff: sel.diff });
      root.innerHTML = menu('Quiz', 'Trivia', 'Ten questions, fifteen seconds each. Faster answers score more, hard questions score more still. One 50:50 and one skip per round.') +
        `<div class="gm-play" hidden><div class="tv-top"><span class="tv-num">Question <b>1</b> / ${ROUND}</span><span class="tv-cat"></span><span class="tv-life"><button type="button" tabindex="-1" data-l="fifty">50:50<kbd>F</kbd></button><button type="button" tabindex="-1" data-l="skip">Skip<kbd>S</kbd></button></span></div><div class="tv-time"><i></i></div><div class="tv-stage"></div><div class="tv-dots">${'<i></i>'.repeat(ROUND)}</div></div>`;
      const $ = s => root.querySelector(s);
      const mn = $('.mn'), play = $('.gm-play'), num = $('.tv-num b'), cat = $('.tv-cat'), bar = $('.tv-time i'), bestEl = $('.mn-b');
      const stage = $('.tv-stage'), dots = [...root.querySelectorAll('.tv-dots i')], fiftyB = $('[data-l="fifty"]'), skipB = $('[data-l="skip"]');
      const cats = document.createElement('div');
      cats.className = 'tv-cats';
      cats.innerHTML = CATS.map(c => `<button type="button" tabindex="-1" data-c="${c}" style="--cc:${CAT_COL[c] || '#6c5ce7'}">${c}</button>`).join('');
      const syncCats = () => cats.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.c === sel.cat)));
      const key = () => sel.cat + '|' + sel.diff;
      const showBest = () => { bestEl.textContent = bests[key()] ? `Best in ${sel.cat} · ${sel.diff === 'hard' ? 'Hard' : 'Easy'}: ${bests[key()]}` : 'No score in this mode yet'; };
      tap(cats, 'button', b => { sel.cat = b.dataset.c; syncCats(); showBest(); persist(); });
      $('.mn-x').append(cats, segBar([['diff', [['easy', 'Easy'], ['hard', 'Hard']]]], sel, () => { showBest(); persist(); }));
      syncCats(); showBest();

      let run = [], spare = [], opts = [], btns = [], idx = 0, score = 0, right = 0, state = 'menu', t0 = 0, fifty = true, skip = true;
      const pool = () => {
        const inCat = TRIVIA.map((_, i) => i).filter(i => sel.cat === 'Mixed' || TRIVIA[i].c === sel.cat);
        const exact = inCat.filter(i => TRIVIA[i].h === (sel.diff === 'hard'));
        return exact.length >= ROUND + 2 ? exact : exact.concat(shuffle(inCat.filter(i => !exact.includes(i))).slice(0, ROUND + 2 - exact.length));
      };
      function newRun() {
        const all = pool(), fresh = all.filter(i => !recent.includes(i));
        const q = shuffle(fresh.length >= ROUND + 2 ? fresh : all);
        run = q.slice(0, ROUND); spare = q.slice(ROUND);
        if (spare.length < 2) spare = spare.concat(shuffle(all.filter(i => !run.includes(i))));
        recent = recent.concat(run).slice(-150);
        persist();
        idx = 0; score = 0; right = 0; fifty = true; skip = true;
        api.score(0);
        dots.forEach(d => { d.className = ''; });
      }
      function render() {
        const q = TRIVIA[run[idx]];
        opts = shuffle([q.a, ...q.w]);
        num.textContent = idx + 1;
        cat.textContent = q.c + (q.h ? ' · Hard' : '');
        cat.style.setProperty('--cc', CAT_COL[q.c]);
        dots.forEach((d, i) => d.classList.toggle('cur', i === idx));
        stage.innerHTML = `<h3 class="tv-q">${q.q}</h3><div class="tv-opts">${opts.map((o, i) => `<button type="button" class="tv-opt" data-i="${i}" tabindex="-1"><i>${'ABCD'[i]}</i><span>${o}</span></button>`).join('')}</div>`;
        btns = [...stage.querySelectorAll('.tv-opt')];
        bar.classList.remove('low'); bar.style.transform = 'scaleX(1)';
        fiftyB.disabled = !fifty; skipB.disabled = !skip || !spare.length;
      }
      const go = () => { state = 'ask'; t0 = performance.now(); };
      function swap() {
        state = 'swap';
        stage.classList.add('out');
        api.timeout(() => {
          render();
          stage.classList.remove('out');
          stage.classList.add('pre'); void stage.offsetWidth; stage.classList.remove('pre');
          go();
        }, 170);
      }
      function answer(i) {
        if (state !== 'ask') return;
        state = 'reveal';
        fiftyB.disabled = skipB.disabled = true;
        const t = Math.min(LIMIT, (performance.now() - t0) / 1000), q = TRIVIA[run[idx]], ok = i >= 0 && opts[i] === q.a;
        btns.forEach((b, j) => {
          if (opts[j] === q.a) { b.classList.add('right'); b.firstChild.innerHTML = ICON_OK; }
          else if (j === i) { b.classList.add('bad'); b.firstChild.innerHTML = ICON_NO; }
          else b.classList.add('dim');
        });
        dots[idx].classList.add(ok ? 'ok' : 'no');
        if (ok) {
          right++;
          const base = q.h ? 150 : 100, pts = base + Math.round(base * (1 - t / LIMIT));
          score += pts;
          api.score(score); api.sfx('good');
          popText(root, btns[i], '+' + pts);
        } else {
          api.sfx('bad');
          if (i < 0) api.toast('Out of time');
        }
        api.timeout(() => { if (++idx < ROUND) swap(); else finish(); }, ok ? 850 : 1350);
      }
      function useFifty() {
        if (state !== 'ask' || !fifty) return;
        fifty = false; fiftyB.disabled = true;
        const a = TRIVIA[run[idx]].a;
        shuffle(btns.filter((b, j) => opts[j] !== a)).slice(0, 2).forEach(b => { b.classList.add('gone'); b.disabled = true; });
        api.sfx('pop');
      }
      function useSkip() {
        if (state !== 'ask' || !skip || !spare.length) return;
        skip = false;
        run[idx] = spare.shift();
        recent.push(run[idx]); persist();
        api.sfx('tap');
        swap();
      }
      function start() {
        if (state !== 'menu' && state !== 'done') return;
        mn.hidden = true; play.hidden = false;
        newRun(); render(); go();
      }
      function showMenu() { state = 'menu'; play.hidden = true; mn.hidden = false; showBest(); }
      function finish() {
        state = 'done';
        const k = key(), prev = bests[k] || 0;
        if (score > prev) { bests[k] = score; persist(); }
        const isBest = api.submit(score);
        if (right >= 7 || isBest) { confetti(root, api); api.sfx('win'); }
        api.overlay({
          kicker: isBest ? 'New best!' : `${sel.cat} · ${sel.diff === 'hard' ? 'Hard' : 'Easy'}`,
          title: right === ROUND ? 'Flawless!' : right >= 8 ? 'Excellent!' : right >= 5 ? 'Well played' : 'Good effort',
          stats: [['Score', score], ['Correct', `${right}/${ROUND}`], ['Mode best', Math.max(prev, score)]],
          button: 'Play again', onAction: start,
          secondary: 'Change quiz', onSecondary: showMenu
        });
      }

      tap(stage, '.tv-opt', b => answer(+b.dataset.i));
      tap(fiftyB.parentNode, 'button', b => b === fiftyB ? useFifty() : useSkip());
      tap(mn, '.mn-go', start);
      api.on(window, 'keydown', e => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (state === 'menu') { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); start(); } return; }
        const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code), k = e.key.toLowerCase();
        if (k === 'f') return useFifty();
        if (k === 's') return useSkip();
        const i = n ? n[1] - 1 : k.length === 1 ? 'abcd'.indexOf(k) : -1;
        if (i >= 0 && btns[i] && !btns[i].disabled) answer(i);
      });
      let lastNow = 0;
      api.loop((dt, now) => {
        const gap = lastNow ? now - lastNow : 0;
        lastNow = now;
        if (state !== 'ask') return;
        if (gap > 400) t0 = Math.min(now, t0 + gap);
        const k = 1 - (performance.now() - t0) / 1000 / LIMIT;
        bar.style.transform = `scaleX(${Math.max(0, k)})`;
        if (k < 1 / 3) bar.classList.add('low');
        if (k <= 0) answer(-1);
      });
    }
  });
})();

