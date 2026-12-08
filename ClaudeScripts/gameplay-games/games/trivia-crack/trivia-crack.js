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
  const parseQ = raw => raw.trim().split('\n').map(l => l.split('|')).filter(a => a.length === 5);

  const QA_ART = `
Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael|Botticelli
Who painted the ceiling of the Sistine Chapel?|Michelangelo|Leonardo da Vinci|Donatello|Titian
Which artist painted The Starry Night?|Vincent van Gogh|Claude Monet|Paul Cezanne|Edvard Munch
Who painted The Persistence of Memory with its melting clocks?|Salvador Dali|Pablo Picasso|Rene Magritte|Joan Miro
Which painter is famous for The Scream?|Edvard Munch|Gustav Klimt|Egon Schiele|Henri Matisse
Who painted Girl with a Pearl Earring?|Johannes Vermeer|Rembrandt|Frans Hals|Jan van Eyck
Which movement was Claude Monet a founder of?|Impressionism|Cubism|Surrealism|Baroque
Pablo Picasso co-founded which art movement with Georges Braque?|Cubism|Fauvism|Dadaism|Futurism
Who painted Guernica?|Pablo Picasso|Francisco Goya|Diego Velazquez|Salvador Dali
Who created the sculpture David in Florence, finished in 1504?|Michelangelo|Bernini|Donatello|Rodin
Who painted The Last Supper?|Leonardo da Vinci|Raphael|Caravaggio|El Greco
Which artist is known for his soup can paintings?|Andy Warhol|Roy Lichtenstein|Jackson Pollock|Keith Haring
Who sculpted The Thinker?|Auguste Rodin|Constantin Brancusi|Henry Moore|Alberto Giacometti
Which painter is known for dripping and pouring paint onto canvas?|Jackson Pollock|Mark Rothko|Willem de Kooning|Franz Kline
The Birth of Venus was painted by which artist?|Sandro Botticelli|Titian|Giorgione|Tintoretto
Which Dutch painter created The Night Watch?|Rembrandt|Vermeer|Rubens|Van Dyck
Which artist painted the Water Lilies series?|Claude Monet|Edgar Degas|Pierre-Auguste Renoir|Camille Pissarro
Who painted The Kiss, covered in gold leaf, in 1907-08?|Gustav Klimt|Egon Schiele|Alphonse Mucha|Marc Chagall
Who is the Mexican painter famous for her self-portraits and unibrow?|Frida Kahlo|Georgia O'Keeffe|Tamara de Lempicka|Diego Rivera
What are the three primary colors in painting?|Red, yellow and blue|Red, green and blue|Orange, green and purple|Black, white and red
Mixing blue and yellow paint gives which color?|Green|Purple|Orange|Brown
Which museum in Paris houses the Mona Lisa?|The Louvre|Musee d'Orsay|Centre Pompidou|Petit Palais
In which city is the Uffizi Gallery?|Florence|Rome|Venice|Milan
Which city is home to the Prado Museum?|Madrid|Barcelona|Lisbon|Seville
In which city is the Rijksmuseum?|Amsterdam|Rotterdam|Brussels|The Hague
Who designed the Guggenheim Museum in Bilbao?|Frank Gehry|Zaha Hadid|Renzo Piano|Norman Foster
Which architect designed the Sagrada Familia in Barcelona?|Antoni Gaudi|Santiago Calatrava|Le Corbusier|Oscar Niemeyer
The Eiffel Tower was built for the World's Fair of which year?|1889|1789|1900|1925
The Eiffel Tower is named after which engineer?|Gustave Eiffel|Georges Haussmann|Victor Horta|Auguste Perret
The Taj Mahal was built by Shah Jahan as a memorial to whom?|His wife Mumtaz Mahal|His mother|His father Jahangir|His son Dara Shikoh
In which country is the Parthenon?|Greece|Italy|Turkey|Egypt
Which Roman amphitheater was used for gladiator fights?|The Colosseum|The Pantheon|The Forum|The Circus Maximus
What style of architecture is Notre-Dame de Paris?|Gothic|Baroque|Romanesque|Neoclassical
Which Italian city has the Leaning Tower?|Pisa|Florence|Siena|Bologna
Who wrote the play Romeo and Juliet?|William Shakespeare|Christopher Marlowe|Ben Jonson|John Webster
Who wrote the novel Pride and Prejudice?|Jane Austen|Charlotte Bronte|George Eliot|Mary Shelley
Who wrote 1984?|George Orwell|Aldous Huxley|Ray Bradbury|H. G. Wells
Who wrote The Great Gatsby?|F. Scott Fitzgerald|Ernest Hemingway|John Steinbeck|William Faulkner
Who wrote Don Quixote?|Miguel de Cervantes|Lope de Vega|Federico Garcia Lorca|Gabriel Garcia Marquez
Who wrote The Divine Comedy?|Dante Alighieri|Petrarch|Boccaccio|Virgil
Who wrote the novel Les Miserables?|Victor Hugo|Alexandre Dumas|Gustave Flaubert|Emile Zola
Who wrote Crime and Punishment?|Fyodor Dostoevsky|Leo Tolstoy|Anton Chekhov|Ivan Turgenev
Which author created the detective Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Wilkie Collins
Which author wrote Frankenstein?|Mary Shelley|Emily Bronte|Jane Austen|Bram Stoker
Who wrote The Hobbit?|J. R. R. Tolkien|C. S. Lewis|Roald Dahl|Philip Pullman
Who wrote the Harry Potter series?|J. K. Rowling|Suzanne Collins|Stephenie Meyer|Rick Riordan
Who wrote Moby-Dick?|Herman Melville|Nathaniel Hawthorne|Mark Twain|Jack London
Who wrote Alice's Adventures in Wonderland?|Lewis Carroll|Beatrix Potter|J. M. Barrie|Kenneth Grahame
Who wrote The Little Prince?|Antoine de Saint-Exupery|Jules Verne|Albert Camus|Jean-Paul Sartre
Which poet wrote The Raven?|Edgar Allan Poe|Walt Whitman|Robert Frost|Emily Dickinson
Which Greek poet is credited with the Iliad and the Odyssey?|Homer|Sophocles|Hesiod|Euripides
Who wrote the plays Hamlet, Macbeth and Othello?|William Shakespeare|Oscar Wilde|Samuel Beckett|George Bernard Shaw
In which Shakespeare play does the character Prospero appear?|The Tempest|Twelfth Night|King Lear|Much Ado About Nothing
Who composed the Four Seasons?|Antonio Vivaldi|Johann Sebastian Bach|George Frideric Handel|Claudio Monteverdi
Who composed the Ninth Symphony that includes the Ode to Joy?|Ludwig van Beethoven|Wolfgang Amadeus Mozart|Johannes Brahms|Franz Schubert
Who composed The Magic Flute?|Wolfgang Amadeus Mozart|Joseph Haydn|Gioachino Rossini|Giuseppe Verdi
Which composer wrote the ballet Swan Lake?|Pyotr Ilyich Tchaikovsky|Sergei Rachmaninoff|Igor Stravinsky|Sergei Prokofiev
Which composer wrote the opera La Traviata?|Giuseppe Verdi|Giacomo Puccini|Gaetano Donizetti|Vincenzo Bellini
Which composer was almost completely deaf when he wrote his later works, including the Ninth Symphony?|Ludwig van Beethoven|Frederic Chopin|Franz Liszt|Robert Schumann
Who composed The Rite of Spring?|Igor Stravinsky|Claude Debussy|Maurice Ravel|Bela Bartok
Which instrument has 88 keys on a standard model?|Piano|Organ|Harpsichord|Accordion
How many strings does a standard violin have?|4|5|6|3
Which instrument family does the flute belong to?|Woodwind|Brass|Strings|Percussion
Which of these is a brass instrument?|Trombone|Clarinet|Oboe|Cello
What is the term for a gradual increase in volume in music?|Crescendo|Diminuendo|Staccato|Legato
How many members were in the Beatles?|4|3|5|6
Which band released the album The Dark Side of the Moon?|Pink Floyd|Led Zeppelin|The Rolling Stones|Queen
Who is known as the King of Pop?|Michael Jackson|Elvis Presley|Prince|Little Richard
Which band had a lead singer called Freddie Mercury?|Queen|The Who|Genesis|Deep Purple
What is the art of beautiful handwriting called?|Calligraphy|Typography|Cartography|Heraldry
What is the Japanese art of paper folding called?|Origami|Ikebana|Kintsugi|Bonsai
What is the Japanese art of repairing broken pottery with gold called?|Kintsugi|Raku|Sumi-e|Ukiyo-e
What is a painting done on wet plaster called?|Fresco|Mosaic|Tempera|Gouache
Which art technique uses small colored tiles to make a picture?|Mosaic|Collage|Etching|Lithography
What do we call a painting of a person?|A portrait|A still life|A landscape|A seascape
What is the term for a picture of objects such as fruit and flowers on a table?|Still life|Landscape|Genre scene|Vanitas
Which Italian word means light and dark contrast in painting?|Chiaroscuro|Sfumato|Impasto|Pentimento
Which famous painting technique of Leonardo creates soft, smoky transitions?|Sfumato|Pointillism|Cloisonne|Grisaille
Which painter created A Sunday Afternoon on the Island of La Grande Jatte?|Georges Seurat|Paul Signac|Camille Pissarro|Henri Rousseau
Which Renaissance artist painted The School of Athens?|Raphael|Michelangelo|Titian|Giotto
Which Dutch painter is famous for his Sunflowers series?|Vincent van Gogh|Piet Mondrian|Jan Steen|Hieronymus Bosch
Which Dutch painter is known for grids of black lines and blocks of primary colors?|Piet Mondrian|Wassily Kandinsky|Kazimir Malevich|Paul Klee
Which painter is known for The Garden of Earthly Delights?|Hieronymus Bosch|Pieter Bruegel|Albrecht Durer|Hans Holbein
Who painted American Gothic?|Grant Wood|Edward Hopper|Norman Rockwell|Andrew Wyeth
Who painted Nighthawks, set in a late-night diner?|Edward Hopper|Andrew Wyeth|Georgia O'Keeffe|Thomas Hart Benton
Which Spanish artist painted Las Meninas?|Diego Velazquez|Francisco Goya|El Greco|Bartolome Murillo
Which Catalan artist is famous for dream-like, curving melting forms and a waxed moustache?|Salvador Dali|Joan Miro|Antoni Tapies|Pablo Gargallo
Who painted The Treachery of Images, with the words This is not a pipe?|Rene Magritte|Max Ernst|Giorgio de Chirico|Yves Tanguy
Which anonymous street artist is famous for stenciled work such as Girl with Balloon?|Banksy|Shepard Fairey|Invader|JR
In theater, what is the area of the stage closest to the audience called?|Downstage|Upstage|Backstage|Wings
What is a play with no spoken words, using only gesture, called?|Mime|Opera|Farce|Monologue
Which London theater is famous for staging Shakespeare plays in a reconstructed building on the Thames?|Shakespeare's Globe|The Old Vic|Drury Lane|The Palladium
Which dance style originated in Argentina and is danced in a close embrace?|Tango|Salsa|Flamenco|Samba
Which dance is associated with Spain and features guitar and castanets?|Flamenco|Waltz|Polka|Foxtrot
In which Russian city is the Bolshoi Theatre?|Moscow|Saint Petersburg|Kazan|Novosibirsk
Who wrote the opera Carmen?|Georges Bizet|Jacques Offenbach|Hector Berlioz|Camille Saint-Saens
Which author wrote One Hundred Years of Solitude?|Gabriel Garcia Marquez|Jorge Luis Borges|Isabel Allende|Mario Vargas Llosa
Which novelist wrote To Kill a Mockingbird?|Harper Lee|Toni Morrison|Maya Angelou|Flannery O'Connor
Which poet wrote Leaves of Grass?|Walt Whitman|Ralph Waldo Emerson|Henry Wadsworth Longfellow|Carl Sandburg
Which author wrote The Catcher in the Rye?|J. D. Salinger|Jack Kerouac|Kurt Vonnegut|Philip Roth
Who wrote the fairy tale The Ugly Duckling?|Hans Christian Andersen|The Brothers Grimm|Charles Perrault|Aesop
What do we call a three-line Japanese poem with 5-7-5 syllables?|Haiku|Sonnet|Limerick|Ode
How many lines does a sonnet have?|14|12|10|16
Which architect designed Fallingwater, the house built over a waterfall?|Frank Lloyd Wright|Mies van der Rohe|Louis Sullivan|Philip Johnson
The Sydney Opera House was designed by an architect from which country?|Denmark|Australia|England|Finland
Which pharaoh is famous for the gold funeral mask found in his tomb in 1922?|Tutankhamun|Ramesses II|Akhenaten|Khufu
Which ancient wonder was a huge statue at the entrance to the harbor of Rhodes?|Colossus of Rhodes|Statue of Zeus|Lighthouse of Alexandria|Hanging Gardens
Which famous statue was given to the United States by France?|Statue of Liberty|Lincoln Memorial|Mount Rushmore|Christ the Redeemer
`;

  const QA_SCI = `
What is the chemical symbol for gold?|Au|Ag|Gd|Go
What is the chemical symbol for water?|H2O|HO2|CO2|H2O2
What is the chemical symbol for sodium?|Na|So|Sd|S
What is the chemical symbol for iron?|Fe|Ir|In|I
What gas do plants absorb from the air for photosynthesis?|Carbon dioxide|Oxygen|Nitrogen|Hydrogen
What gas do humans need to breathe to survive?|Oxygen|Helium|Methane|Argon
What is the most abundant gas in Earth's atmosphere?|Nitrogen|Oxygen|Carbon dioxide|Argon
How many planets are in our solar system?|8|9|7|10
Which planet is known as the Red Planet?|Mars|Venus|Jupiter|Mercury
Which is the largest planet in our solar system?|Jupiter|Saturn|Neptune|Earth
Which planet is closest to the sun?|Mercury|Venus|Mars|Earth
Which planet has the most visible rings?|Saturn|Uranus|Neptune|Jupiter
What is the name of our galaxy?|The Milky Way|Andromeda|Triangulum|Whirlpool
What is the closest star to Earth?|The Sun|Proxima Centauri|Sirius|Betelgeuse
What force keeps us on the ground?|Gravity|Magnetism|Friction|Inertia
Who developed the theory of general relativity?|Albert Einstein|Isaac Newton|Niels Bohr|Galileo Galilei
Who is famous for discovering the laws of motion and universal gravitation?|Isaac Newton|Johannes Kepler|James Clerk Maxwell|Michael Faraday
Who proposed the theory of evolution by natural selection?|Charles Darwin|Gregor Mendel|Louis Pasteur|Alfred Wegener
Who discovered penicillin in 1928?|Alexander Fleming|Louis Pasteur|Joseph Lister|Robert Koch
Who is known as the father of genetics for his work on pea plants?|Gregor Mendel|Charles Darwin|James Watson|Thomas Hunt Morgan
Which scientist discovered radium and polonium and won two Nobel Prizes?|Marie Curie|Rosalind Franklin|Lise Meitner|Dorothy Hodgkin
What is the speed of light in a vacuum, approximately?|300,000 km per second|30,000 km per second|3,000 km per second|3 million km per second
What is the boiling point of water at sea level in Celsius?|100|90|110|212
What is the freezing point of water in Celsius?|0|-10|10|32
What is the hardest natural substance?|Diamond|Quartz|Steel|Topaz
What is the largest organ of the human body?|The skin|The liver|The brain|The lungs
How many bones does an adult human have?|206|186|226|256
How many chambers does the human heart have?|4|2|3|5
Which organ pumps blood around the body?|The heart|The liver|The kidney|The stomach
Which part of the blood carries oxygen?|Red blood cells|White blood cells|Platelets|Plasma
Which blood cells help fight infection?|White blood cells|Red blood cells|Platelets|Hemoglobin
What do we call animals that eat only plants?|Herbivores|Carnivores|Omnivores|Insectivores
What do we call animals that eat both plants and meat?|Omnivores|Herbivores|Carnivores|Detritivores
What is the process by which plants make food using sunlight?|Photosynthesis|Respiration|Fermentation|Digestion
What is the green pigment in plants that absorbs sunlight?|Chlorophyll|Carotene|Melanin|Keratin
What is the powerhouse of the cell?|Mitochondria|Nucleus|Ribosome|Golgi apparatus
What molecule carries genetic information in living things?|DNA|ATP|RNA polymerase|Glucose
Who is credited with discovering the double helix structure of DNA in 1953, together with Crick?|James Watson|Linus Pauling|Francis Bacon|Erwin Schrodinger
How many chromosomes do humans normally have?|46|23|44|48
What is the study of fungi called?|Mycology|Botany|Zoology|Entomology
What is the study of insects called?|Entomology|Ornithology|Herpetology|Ichthyology
What is the study of birds called?|Ornithology|Ichthyology|Mammalogy|Entomology
What is the largest mammal in the world?|Blue whale|African elephant|Giraffe|Sperm whale
What is the fastest land animal?|Cheetah|Lion|Pronghorn|Greyhound
How many legs does an insect have?|6|8|4|10
How many legs does a spider have?|8|6|10|4
Which group of animals are cold-blooded and include snakes and lizards?|Reptiles|Mammals|Birds|Amphibians
What do caterpillars turn into?|Butterflies or moths|Beetles|Dragonflies|Bees
Which animal is the only mammal capable of true flight?|Bat|Flying squirrel|Sugar glider|Flying lemur
Which planet has the Great Red Spot?|Jupiter|Mars|Saturn|Neptune
What is the name of the force that opposes motion between two surfaces in contact?|Friction|Tension|Gravity|Buoyancy
What do you call a substance that speeds up a chemical reaction without being used up?|Catalyst|Solvent|Reagent|Solute
What is the pH of pure water?|7|0|14|1
Which acid is found in the human stomach?|Hydrochloric acid|Sulfuric acid|Nitric acid|Acetic acid
What is the most common element in the universe?|Hydrogen|Oxygen|Helium|Carbon
What is the lightest element?|Hydrogen|Helium|Lithium|Carbon
What is the atomic number of carbon?|6|12|8|4
What particles orbit the nucleus of an atom?|Electrons|Protons|Neutrons|Quarks
What particle in the nucleus has a positive charge?|Proton|Electron|Neutron|Photon
Which metal is liquid at room temperature?|Mercury|Lead|Tin|Zinc
Which metal is the best conductor of electricity among common metals?|Silver|Iron|Aluminum|Lead
What is the chemical formula of table salt?|NaCl|KCl|NaOH|CaCO3
What is the main gas responsible for the greenhouse effect that humans emit by burning fossil fuels?|Carbon dioxide|Neon|Oxygen|Helium
What are the three states of matter commonly taught in school?|Solid, liquid and gas|Hot, cold and warm|Metal, wood and stone|Atom, ion and molecule
What is it called when a liquid turns into a gas?|Evaporation|Condensation|Sublimation|Freezing
What is it called when a gas turns into a liquid?|Condensation|Evaporation|Melting|Deposition
What unit is used to measure electric current?|Ampere|Volt|Ohm|Watt
What unit is used to measure force?|Newton|Joule|Pascal|Watt
What unit is used to measure frequency?|Hertz|Decibel|Lumen|Tesla
What device measures atmospheric pressure?|Barometer|Thermometer|Anemometer|Hygrometer
What is the layer of gases surrounding the Earth called?|The atmosphere|The lithosphere|The biosphere|The hydrosphere
Which layer of the Earth lies between the crust and the core?|The mantle|The lithosphere only|The stratosphere|The magnetosphere
What causes the tides on Earth?|The Moon's gravity|Wind|Earth's rotation only|The sun's heat
What causes the seasons on Earth?|The tilt of Earth's axis|Distance from the sun|Ocean currents|The Moon
Roughly how long does it take the Earth to orbit the sun?|365 days|30 days|400 days|52 days
How long does the Moon take to orbit the Earth, roughly?|About 27 days|About 7 days|About 365 days|About 3 days
Which scientist first used a telescope to observe moons orbiting Jupiter?|Galileo Galilei|Nicolaus Copernicus|Tycho Brahe|Edwin Hubble
What was the name of the first artificial satellite launched in 1957?|Sputnik 1|Explorer 1|Vostok 1|Apollo 1
Who was the first human in space, in 1961?|Yuri Gagarin|Neil Armstrong|Alan Shepard|John Glenn
Who was the first person to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|Michael Collins
What is the name of the telescope launched in 1990 that orbits the Earth?|Hubble Space Telescope|James Webb Space Telescope|Kepler|Spitzer
What is a group of stars forming a pattern in the sky called?|A constellation|A galaxy|A nebula|A cluster of planets
What is the name of the biggest moon of Saturn?|Titan|Europa|Ganymede|Io
Which is the hottest planet in the solar system?|Venus|Mercury|Mars|Jupiter
What is the largest bone in the human body?|Femur|Tibia|Humerus|Spine
What is the smallest bone in the human body?|Stapes|Hyoid|Patella|Coccyx
What vitamin do we get mainly from sunlight?|Vitamin D|Vitamin C|Vitamin A|Vitamin B12
Which vitamin is found in oranges and prevents scurvy?|Vitamin C|Vitamin K|Vitamin D|Vitamin E
What does a seismograph measure?|Earthquakes|Wind speed|Rainfall|Ocean tides
What is the scale used to measure the hardness of minerals?|Mohs scale|Richter scale|Beaufort scale|Kelvin scale
What is the name for a scientist who studies rocks?|Geologist|Meteorologist|Astronomer|Botanist
What is the name for a scientist who studies weather?|Meteorologist|Geologist|Volcanologist|Cartographer
What does a thermometer measure?|Temperature|Pressure|Humidity|Wind speed
What type of energy does a moving object have?|Kinetic energy|Potential energy|Thermal energy|Chemical energy
What kind of energy is stored in a stretched rubber band?|Potential energy|Kinetic energy|Sound energy|Nuclear energy
Which type of rock is formed from cooled magma or lava?|Igneous|Sedimentary|Metamorphic|Fossil
Which part of a plant absorbs water from the soil?|Roots|Leaves|Petals|Stem only
What do bees collect from flowers to make honey?|Nectar|Pollen only|Sap|Dew
What is the term for animals that are active at night?|Nocturnal|Diurnal|Crepuscular|Migratory
What is the name of the process by which a caterpillar becomes a butterfly?|Metamorphosis|Mutation|Migration|Evolution
Which sense organ contains the retina?|The eye|The ear|The nose|The tongue
What do we call a computer program that fixes a problem in code?|A patch|A virus|A cookie|A firewall
What does CPU stand for?|Central Processing Unit|Computer Personal Unit|Central Program Utility|Core Processing Utility
How many bits are in a byte?|8|4|16|10
Who is often called the first computer programmer, for her notes on Babbage's Analytical Engine?|Ada Lovelace|Grace Hopper|Hedy Lamarr|Margaret Hamilton
Which language is mostly used to add interactivity to web pages?|JavaScript|SQL|COBOL|Fortran
What does the acronym USB stand for?|Universal Serial Bus|United System Board|Ultra Speed Bridge|Universal Storage Block
`;

  const QA_SPO = `
How many players are on the field for one team in a soccer match?|11|10|9|12
How many players from one team are on the court in a basketball game?|5|6|7|4
How many players are on a volleyball team on the court?|6|5|7|9
How many players are on the field for one team in a rugby union match?|15|13|11|17
Which country has won the most FIFA World Cups?|Brazil|Germany|Italy|Argentina
Which country won the 2022 FIFA World Cup?|Argentina|France|Brazil|Croatia
Which country hosted the 2018 FIFA World Cup?|Russia|Brazil|Qatar|Germany
Which country hosted the 2014 FIFA World Cup?|Brazil|South Africa|Germany|Argentina
Which country won the first FIFA World Cup in 1930?|Uruguay|Brazil|Argentina|Italy
Which player is nicknamed La Pulga and won the 2022 World Cup with Argentina?|Lionel Messi|Angel Di Maria|Sergio Aguero|Diego Maradona
Which Portuguese forward has scored the most goals in the history of men's international football?|Cristiano Ronaldo|Eusebio|Luis Figo|Pepe
Which Brazilian player is the only one to have won three World Cups?|Pele|Ronaldo|Romario|Garrincha
Whose Hand of God goal came against England in the 1986 World Cup?|Diego Maradona|Pele|Johan Cruyff|Franz Beckenbauer
How long is a standard soccer match without extra time?|90 minutes|80 minutes|100 minutes|120 minutes
What color card does a referee show to send a soccer player off?|Red|Yellow|Blue|Green
What is the maximum number of points scored by a single shot in basketball under regular rules?|3|2|4|5
Which NBA player is nicknamed His Airness?|Michael Jordan|LeBron James|Kobe Bryant|Magic Johnson
Which basketball team did Michael Jordan win six championships with?|Chicago Bulls|Los Angeles Lakers|Boston Celtics|Detroit Pistons
How many points is a touchdown worth in American football?|6|7|3|5
How many points is a field goal worth in American football?|3|2|6|1
How many players are on the field for one team in American football?|11|9|12|15
What do you call the American football championship game?|The Super Bowl|The World Series|The Stanley Cup|The Final Four
What is a score of three strikes in a row in bowling called?|A turkey|A spare|A split|A gutter
How many pins are used in ten-pin bowling?|10|9|12|8
In baseball, how many strikes make an out?|3|4|2|5
How many bases are there on a baseball diamond including home plate?|4|3|5|6
How many innings are in a standard professional baseball game?|9|7|10|12
What is the term for hitting the ball out of the park in baseball?|Home run|Grand slam only|Triple|Bunt
Which sport is played at Wimbledon?|Tennis|Cricket|Golf|Badminton
What surface is the French Open played on?|Clay|Grass|Hard court|Carpet
Which tennis player has won the most men's singles Grand Slam titles, with 24?|Novak Djokovic|Roger Federer|Rafael Nadal|Pete Sampras
Which tennis player is nicknamed the King of Clay and won the French Open 14 times?|Rafael Nadal|Roger Federer|Novak Djokovic|Andy Murray
What is the term for a score of zero in tennis?|Love|Nil|Duck|Zero
How many sets must a man win to take a Grand Slam match in the best-of-five format?|3|2|4|5
How many holes are on a standard golf course?|18|9|12|24
What is it called when you score one stroke under par on a hole?|Birdie|Eagle|Bogey|Albatross
What is it called when you score two strokes under par on a hole?|Eagle|Birdie|Bogey|Condor
What is the name of the famous golf tournament held every year in Augusta, Georgia?|The Masters|The Open Championship|The US Open|The PGA Championship
Who won the Tour de France seven times in a row from 1999 to 2005 before being stripped of the titles?|Lance Armstrong|Miguel Indurain|Chris Froome|Eddy Merckx
What color jersey does the overall leader of the Tour de France wear?|Yellow|Green|Pink|White
How many players are on the ice for one team in ice hockey, including the goalie?|6|5|7|11
What trophy is awarded to the NHL champion?|The Stanley Cup|The Vince Lombardi Trophy|The Larry O'Brien Trophy|The Commissioner's Trophy
Which country is the sport of sumo wrestling from?|Japan|China|South Korea|Mongolia
Which martial art, from Korea, is known for high kicks and is an Olympic sport?|Taekwondo|Judo|Karate|Kung fu
In which sport do you perform a slam dunk?|Basketball|Volleyball|Handball|Netball
In which art or sport is a pirouette a common move?|Ballet|Archery|Weightlifting|Sailing
How many rings are on the Olympic flag?|5|4|6|7
In which city were the first modern Olympic Games held in 1896?|Athens|Paris|London|Rome
Which city hosted the 2016 Summer Olympics?|Rio de Janeiro|London|Beijing|Tokyo
Which city hosted the 2012 Summer Olympics?|London|Beijing|Athens|Sydney
Which city hosted the 2008 Summer Olympics?|Beijing|Athens|Atlanta|Barcelona
Which city hosted the 2024 Summer Olympics?|Paris|Los Angeles|Tokyo|Rome
Which country hosted the 2020 Summer Olympics, held in 2021?|Japan|China|South Korea|Brazil
Who is the Jamaican sprinter who holds the world record in the 100 meters, set in 2009?|Usain Bolt|Yohan Blake|Asafa Powell|Justin Gatlin
What is the length of a marathon?|42.195 km|40 km|45 km|50 km
How many events are in a decathlon?|10|7|8|12
What do you call the part of a track and field event in which athletes jump over a bar with a long pole?|Pole vault|High jump|Hurdles|Javelin
Which Olympic swimmer won eight gold medals at the 2008 Beijing Games?|Michael Phelps|Ian Thorpe|Mark Spitz|Ryan Lochte
In which sport do competitors use a shuttlecock?|Badminton|Squash|Table tennis|Tennis
In which sport do teams compete for the America's Cup?|Sailing|Rowing|Surfing|Water polo
Which sport uses the terms scrum, lineout and try?|Rugby|Handball|Lacrosse|Cricket
How many wickets must be taken to dismiss a cricket team?|10|11|9|8
What is the name of the trophy contested by England and Australia in cricket?|The Ashes|The Calcutta Cup|The Davis Cup|The Ryder Cup
How many players are on a cricket team on the field?|11|9|12|15
Which sport has the Ryder Cup?|Golf|Tennis|Cricket|Rugby
Which sport has the Davis Cup?|Tennis|Golf|Polo|Squash
In Formula 1, how many points does a driver get for winning a race in the current system?|25|10|20|15
Which Formula 1 driver won seven world championships, tied with Michael Schumacher?|Lewis Hamilton|Sebastian Vettel|Ayrton Senna|Alain Prost
Which Formula 1 driver won four titles in a row from 2010 to 2013?|Sebastian Vettel|Fernando Alonso|Jenson Button|Kimi Raikkonen
Which Brazilian driver was a three-time Formula 1 world champion and died at Imola in 1994?|Ayrton Senna|Nelson Piquet|Emerson Fittipaldi|Rubens Barrichello
In which city is the Monaco Grand Prix held?|Monte Carlo|Nice|Cannes|Genoa
Which country does the Ferrari Formula 1 team come from?|Italy|Germany|France|Spain
What is the name of the famous 24-hour endurance car race held in France?|24 Hours of Le Mans|Dakar Rally|Targa Florio|Mille Miglia
Which sport is played on a table with a net and a small celluloid ball?|Table tennis|Squash|Badminton|Pickleball
Which sport features a puck?|Ice hockey|Field hockey|Lacrosse|Curling
Which winter sport involves sliding stones across ice toward a target called the house?|Curling|Bobsled|Luge|Skeleton
In which sport is the Stanley Cup awarded?|Ice hockey|Baseball|Basketball|Lacrosse
Which sport combines cross-country skiing and rifle shooting?|Biathlon|Nordic combined|Skeleton|Slalom
In which sport would you hear the term birdie, apart from golf?|Badminton|Table tennis|Squash|Tennis
How many points does a free throw count for in basketball?|1|2|3|0
How many minutes are in a quarter of an NBA game?|12|10|15|8
What is the name of the Spanish football club based in Madrid with white shirts?|Real Madrid|Atletico Madrid|Sevilla|Valencia
Which English football club plays at Old Trafford?|Manchester United|Liverpool|Chelsea|Arsenal
Which English football club plays at Anfield?|Liverpool|Everton|Manchester City|Leeds United
Which Italian club is nicknamed the Old Lady?|Juventus|AC Milan|Inter Milan|Roma
Which German club is based in Munich and has won the most Bundesliga titles?|Bayern Munich|Borussia Dortmund|Schalke 04|RB Leipzig
Which club did Kylian Mbappe leave in 2024 to join Real Madrid?|Paris Saint-Germain|Olympique de Marseille|Olympique Lyonnais|Lille
Which competition is the top European club football tournament?|UEFA Champions League|UEFA Europa League|Copa Libertadores|Copa del Rey
In which stadium does FC Barcelona play?|Camp Nou|Santiago Bernabeu|Wanda Metropolitano|Mestalla
Who scored the most goals in a single World Cup tournament with 13 goals in 1958?|Just Fontaine|Gerd Muller|Pele|Eusebio
Which country is the home of the sport of judo?|Japan|China|Korea|Thailand
Which wrestler-turned-actor goes by the nickname The Rock?|Dwayne Johnson|John Cena|Hulk Hogan|Dave Bautista
Which boxer was originally named Cassius Clay?|Muhammad Ali|Mike Tyson|Joe Frazier|George Foreman
The Ironman World Championship in Hawaii is a race in which sport?|Triathlon|Marathon|Cycling|Swimming
Which tennis player won a calendar-year Grand Slam in 1988 and a Golden Slam including Olympic gold?|Steffi Graf|Martina Navratilova|Serena Williams|Chris Evert
Which American gymnast won four gold medals at the 2016 Rio Olympics?|Simone Biles|Gabby Douglas|Nastia Liukin|Aly Raisman
Which sport is played with a racket and a ball against a wall in a four-walled court?|Squash|Tennis|Badminton|Cricket
Which sport has a Grand Slam made up of the Australian Open, French Open, Wimbledon and US Open?|Tennis|Golf|Squash|Badminton
In rugby union, how many points is a try worth?|5|3|6|7
What is the name of the area in front of the goal that only the goalkeeper may handle the ball in, in soccer?|The penalty area|The center circle|The corner arc|The technical area
Which country does the football club Boca Juniors come from?|Argentina|Brazil|Uruguay|Chile
In which sport can you score a hat-trick, apart from soccer?|Ice hockey|Golf|Rowing|Archery
Which athlete is known for the Fosbury Flop technique in high jump?|Dick Fosbury|Carl Lewis|Bob Beamon|Sergey Bubka
How many players are on a standard handball team on the court, including the goalkeeper?|7|6|9|11
Which sport is played on the largest field: soccer, rugby, polo or tennis?|Polo|Soccer|Rugby|Tennis
`;

  const QA_ENT = `
Which film features a ship that hits an iceberg in 1912, starring Leonardo DiCaprio and Kate Winslet?|Titanic|Poseidon|The Abyss|Pearl Harbor
Who directed the movies Jaws and E.T. the Extra-Terrestrial?|Steven Spielberg|George Lucas|James Cameron|Ridley Scott
Who directed Pulp Fiction?|Quentin Tarantino|Martin Scorsese|Guy Ritchie|David Fincher
Who directed the Lord of the Rings film trilogy?|Peter Jackson|Sam Raimi|Christopher Nolan|Tim Burton
Who directed Inception and The Dark Knight?|Christopher Nolan|Denis Villeneuve|Zack Snyder|Ridley Scott
What is the name of the wizard school in the Harry Potter series?|Hogwarts|Beauxbatons|Durmstrang|Ilvermorny
Who plays Jack Sparrow in the Pirates of the Caribbean films?|Johnny Depp|Orlando Bloom|Brad Pitt|Hugh Jackman
Which animated film features a lion cub named Simba?|The Lion King|Madagascar|Jungle Book|Tarzan
In Toy Story, what is the name of the cowboy doll?|Woody|Buzz|Rex|Slinky
In which animated film does a clownfish named Marlin search for his son?|Finding Nemo|Shark Tale|Moana|Ice Age
Which Disney film features the song Let It Go?|Frozen|Tangled|Moana|Brave
In The Lion King, what is the name of Simba's villainous uncle?|Scar|Mufasa|Zazu|Rafiki
Which actress voices Elsa in Frozen?|Idina Menzel|Kristen Bell|Auli'i Cravalho|Anna Kendrick
Which superhero is also known as Bruce Wayne?|Batman|Superman|Iron Man|Daredevil
Which superhero is Peter Parker?|Spider-Man|Ant-Man|Hawkeye|Doctor Strange
What is Tony Stark's superhero name?|Iron Man|Thor|Black Panther|War Machine
Which Marvel hero wields a hammer called Mjolnir?|Thor|Captain America|Hulk|Loki
Which actor played Black Panther in the Marvel Cinematic Universe?|Chadwick Boseman|Michael B. Jordan|Idris Elba|Anthony Mackie
In Star Wars, who is Luke Skywalker's father?|Darth Vader|Obi-Wan Kenobi|Han Solo|Emperor Palpatine
Who created Star Wars?|George Lucas|Steven Spielberg|J. J. Abrams|Gene Roddenberry
What is the name of the green creature in Star Wars who trains Jedi?|Yoda|Chewbacca|Jabba|Jar Jar Binks
In The Matrix, which pill does Neo take to learn the truth?|The red pill|The blue pill|The green pill|The white pill
Which film series features a character named Dom Toretto?|Fast and Furious|Mission: Impossible|The Transporter|Need for Speed
Who played the Joker in The Dark Knight, winning a posthumous Oscar?|Heath Ledger|Joaquin Phoenix|Jared Leto|Jack Nicholson
How many Academy Awards did The Lord of the Rings: The Return of the King win?|11|7|9|13
Which animated studio produced Toy Story, Up and Inside Out?|Pixar|DreamWorks|Illumination|Blue Sky
Which studio made Shrek?|DreamWorks|Pixar|Illumination|Sony Pictures Animation
In Shrek, who voices Donkey?|Eddie Murphy|Mike Myers|Cameron Diaz|Antonio Banderas
What is the name of the yellow minions' boss in Despicable Me?|Gru|Dr. Nefario|Vector|Scarlet Overkill
Which Japanese animation studio produced Spirited Away?|Studio Ghibli|Toei Animation|Madhouse|Gainax
Who directed Spirited Away?|Hayao Miyazaki|Isao Takahata|Makoto Shinkai|Mamoru Hosoda
In which TV series do the characters Ross, Rachel, Monica, Chandler, Joey and Phoebe appear?|Friends|Seinfeld|How I Met Your Mother|Cheers
Which TV series is set in the fictional land of Westeros?|Game of Thrones|The Witcher|Vikings|The Last Kingdom
Which TV show features a chemistry teacher turned drug manufacturer named Walter White?|Breaking Bad|The Wire|Ozark|Dexter
Which TV series features the Upside Down and a girl named Eleven?|Stranger Things|Dark|The OA|Black Mirror
Which animated TV family lives at 742 Evergreen Terrace?|The Simpsons|The Griffins|The Flintstones|The Jetsons
In SpongeBob SquarePants, where does SpongeBob live?|A pineapple under the sea|A rock|A boot|A sand castle
What is the name of the coffee shop in the TV series Friends?|Central Perk|Cafe Nervosa|Monk's Cafe|Luke's Diner
Who is the lead singer of U2?|Bono|The Edge|Sting|Chris Martin
Who is the lead singer of Coldplay?|Chris Martin|Bono|Thom Yorke|Brandon Flowers
Which singer is known for the albums 1989 and Folklore?|Taylor Swift|Adele|Katy Perry|Billie Eilish
Which British singer released the albums 19, 21, 25 and 30?|Adele|Dua Lipa|Amy Winehouse|Ellie Goulding
Which Barbadian singer is known for the song Umbrella?|Rihanna|Beyonce|Alicia Keys|Nicki Minaj
Which singer is known as the Queen of Pop?|Madonna|Cher|Whitney Houston|Janet Jackson
Which artist is known for the albums Thriller and Bad?|Michael Jackson|Prince|Stevie Wonder|Lionel Richie
Which singer was known as the King of Rock and Roll?|Elvis Presley|Chuck Berry|Buddy Holly|Johnny Cash
Which band sang Bohemian Rhapsody?|Queen|Led Zeppelin|Pink Floyd|Genesis
Which band was formed in Liverpool and included John, Paul, George and Ringo?|The Beatles|The Kinks|The Who|The Hollies
Which band wrote the song Smells Like Teen Spirit?|Nirvana|Pearl Jam|Soundgarden|Foo Fighters
Which rapper's real name is Marshall Mathers?|Eminem|Jay-Z|Snoop Dogg|50 Cent
Which South Korean group is known for the songs Dynamite and Butter?|BTS|Blackpink|EXO|Stray Kids
Which K-pop song by Psy became the first YouTube video to reach one billion views?|Gangnam Style|Dynamite|Ddu-Du Ddu-Du|Fantastic Baby
Which singer performed the song Shape of You?|Ed Sheeran|Justin Bieber|Sam Smith|Shawn Mendes
What is the best-selling video game franchise from Nintendo featuring a plumber in a red cap?|Super Mario|Zelda|Metroid|Kirby
In The Legend of Zelda, what is the name of the hero?|Link|Zelda|Ganon|Navi
Which video game features a creature collecting franchise with Pikachu?|Pokemon|Digimon|Yu-Gi-Oh|Monster Hunter
What is the name of the blue hedgehog from Sega?|Sonic|Knuckles|Tails|Shadow
Which video game is a sandbox where you mine and craft blocks?|Minecraft|Roblox|Terraria|Fortnite
Which game features battle royale with a Battle Bus and building structures?|Fortnite|Apex Legends|PUBG|Call of Duty: Warzone
Which game series has the character Master Chief?|Halo|Gears of War|Doom|Destiny
Which classic arcade game features a yellow character eating dots and avoiding ghosts?|Pac-Man|Space Invaders|Galaga|Donkey Kong
Which falling-blocks puzzle game was created by Alexey Pajitnov?|Tetris|Columns|Bejeweled|Puyo Puyo
Which Nintendo console introduced motion controls in 2006?|Wii|GameCube|Switch|Wii U
Which company makes the PlayStation?|Sony|Sega|Microsoft|Nintendo
Which company makes the Xbox?|Microsoft|Sony|Nintendo|Atari
What is the name of the princess Mario often rescues?|Princess Peach|Princess Daisy|Princess Zelda|Princess Rosalina
What is the name of Mario's brother?|Luigi|Wario|Toad|Yoshi
Who wrote the Hunger Games trilogy?|Suzanne Collins|Veronica Roth|Stephenie Meyer|Cassandra Clare
What is the name of the main character in The Hunger Games?|Katniss Everdeen|Tris Prior|Bella Swan|Hermione Granger
Who is the author of The Chronicles of Narnia?|C. S. Lewis|J. R. R. Tolkien|Roald Dahl|Philip Pullman
Which author wrote Charlie and the Chocolate Factory?|Roald Dahl|Enid Blyton|Dr. Seuss|Michael Morpurgo
Who wrote the Diary of a Wimpy Kid books?|Jeff Kinney|Rick Riordan|Dav Pilkey|Lemony Snicket
In Percy Jackson, what is Percy's father's name?|Poseidon|Zeus|Hades|Apollo
Which fictional detective lives at 221B Baker Street?|Sherlock Holmes|Hercule Poirot|Miss Marple|Philip Marlowe
Which city is known for the Hollywood sign?|Los Angeles|San Francisco|New York|Las Vegas
In which city is Broadway, famous for theatrical productions?|New York City|Chicago|Los Angeles|Boston
Which Italian city hosts the Venice Film Festival?|Venice|Rome|Milan|Turin
Which French city hosts a famous film festival each May with the Palme d'Or?|Cannes|Nice|Lyon|Marseille
What is the highest award at the Oscars called?|Best Picture|Best Director|Best Actor|Best Screenplay
What is the name of the statue awarded at the Oscars?|Oscar|Emmy|Grammy|Tony
Which award is given for the best music recordings in the United States?|The Grammy|The Emmy|The Tony|The Oscar
Which award honors theater in New York?|The Tony Award|The Emmy|The Grammy|The BAFTA
Which actor played Forrest Gump?|Tom Hanks|Tom Cruise|Kevin Costner|Robin Williams
Which actress played Katniss Everdeen in The Hunger Games films?|Jennifer Lawrence|Emma Stone|Shailene Woodley|Kristen Stewart
Which actor played Wolverine in the X-Men films for many years?|Hugh Jackman|Ryan Reynolds|Patrick Stewart|Christian Bale
Which actor played the title role in the film Gladiator?|Russell Crowe|Joaquin Phoenix|Mel Gibson|Brad Pitt
Which actress played the title role in Mary Poppins in 1964?|Julie Andrews|Audrey Hepburn|Judy Garland|Shirley Temple
Which musical includes the songs Do-Re-Mi and My Favorite Things?|The Sound of Music|Mary Poppins|Oliver!|My Fair Lady
Which musical tells the story of Simba on the stage with costumes and puppets?|The Lion King|Wicked|Hamilton|Cats
Which musical is about the life of Alexander Hamilton?|Hamilton|Rent|Chicago|Les Miserables
Which musical is based on the Wizard of Oz from the witch's point of view?|Wicked|Matilda|Cats|Evita
What is the name of the magical land in the Wizard of Oz where Dorothy lands?|Oz|Narnia|Wonderland|Neverland
What is the name of the boy who never grows up in J. M. Barrie's play?|Peter Pan|Tom Sawyer|Pinocchio|Mowgli
Who is the green character that steals Christmas in the Dr. Seuss story?|The Grinch|Sam-I-Am|The Lorax|Horton
What color is Kermit the Frog?|Green|Blue|Yellow|Red
In which city is the TV show The Office (US version) set?|Scranton|Boston|Pittsburgh|Buffalo
In which TV show does a family live in the town of Springfield and the dad works at a nuclear plant?|The Simpsons|Family Guy|South Park|King of the Hill
Which streaming service produced the series The Crown?|Netflix|Disney+|Amazon Prime Video|HBO Max
Which streaming service has the series The Mandalorian?|Disney+|Netflix|Hulu|Apple TV+
What is the name of the Instagram-owning company that was previously named Facebook?|Meta|Alphabet|X Corp|Snap
Which short-video app is owned by ByteDance?|TikTok|Snapchat|Vine|Triller
What is the name of the largest video-sharing website, founded in 2005?|YouTube|Vimeo|Dailymotion|Twitch
`;

  const QA_GEO = `
What is the capital of France?|Paris|Lyon|Marseille|Nice
What is the capital of Italy?|Rome|Milan|Venice|Naples
What is the capital of Spain?|Madrid|Barcelona|Seville|Valencia
What is the capital of Germany?|Berlin|Munich|Frankfurt|Hamburg
What is the capital of the United Kingdom?|London|Edinburgh|Manchester|Cardiff
What is the capital of Portugal?|Lisbon|Porto|Faro|Coimbra
What is the capital of Greece?|Athens|Thessaloniki|Sparta|Crete
What is the capital of Turkey?|Ankara|Istanbul|Izmir|Antalya
What is the capital of Russia?|Moscow|Saint Petersburg|Kazan|Sochi
What is the capital of Poland?|Warsaw|Krakow|Gdansk|Wroclaw
What is the capital of Austria?|Vienna|Salzburg|Graz|Innsbruck
What is the capital of Switzerland?|Bern|Zurich|Geneva|Basel
What is the capital of Sweden?|Stockholm|Gothenburg|Malmo|Uppsala
What is the capital of Norway?|Oslo|Bergen|Trondheim|Stavanger
What is the capital of Ireland?|Dublin|Cork|Galway|Belfast
What is the capital of Japan?|Tokyo|Kyoto|Osaka|Hiroshima
What is the capital of China?|Beijing|Shanghai|Hong Kong|Guangzhou
What is the capital of South Korea?|Seoul|Busan|Incheon|Pyongyang
What is the capital of India?|New Delhi|Mumbai|Kolkata|Bangalore
What is the capital of Thailand?|Bangkok|Phuket|Chiang Mai|Pattaya
What is the capital of Vietnam?|Hanoi|Ho Chi Minh City|Da Nang|Hue
What is the capital of Indonesia?|Jakarta|Bali|Surabaya|Bandung
What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth
What is the capital of New Zealand?|Wellington|Auckland|Christchurch|Queenstown
What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
What is the capital of the United States?|Washington, D.C.|New York City|Los Angeles|Chicago
What is the capital of Mexico?|Mexico City|Guadalajara|Cancun|Monterrey
What is the capital of Brazil?|Brasilia|Rio de Janeiro|Sao Paulo|Salvador
What is the capital of Argentina?|Buenos Aires|Cordoba|Rosario|Mendoza
What is the capital of Chile?|Santiago|Valparaiso|Lima|Concepcion
What is the capital of Peru?|Lima|Cusco|Quito|Arequipa
What is the capital of Colombia?|Bogota|Medellin|Cali|Cartagena
What is the capital of Egypt?|Cairo|Alexandria|Giza|Luxor
What is the capital of Morocco?|Rabat|Marrakech|Casablanca|Fez
What is the capital of Nigeria?|Abuja|Lagos|Kano|Ibadan
What is the capital of Kenya?|Nairobi|Mombasa|Kisumu|Nakuru
What is the capital of South Africa, where the executive branch sits?|Pretoria|Cape Town|Johannesburg|Durban
What is the capital of Saudi Arabia?|Riyadh|Jeddah|Mecca|Dammam
What is the capital of Iran?|Tehran|Isfahan|Tabriz|Shiraz
What is the largest country in the world by area?|Russia|Canada|China|United States
Which country has the largest population?|India|China|United States|Indonesia
What is the smallest country in the world by area?|Vatican City|Monaco|San Marino|Liechtenstein
What is the largest ocean on Earth?|Pacific Ocean|Atlantic Ocean|Indian Ocean|Arctic Ocean
What is the longest river in Africa?|The Nile|The Congo|The Niger|The Zambezi
Which river flows through Paris?|The Seine|The Loire|The Rhone|The Garonne
Which river flows through London?|The Thames|The Severn|The Mersey|The Tyne
Which river flows through Cairo?|The Nile|The Tigris|The Euphrates|The Jordan
Which is the longest river in South America?|The Amazon|The Orinoco|The Parana|The Magdalena
Which river runs through Vienna, Budapest and Belgrade?|The Danube|The Rhine|The Elbe|The Vistula
What is the highest mountain in the world above sea level?|Mount Everest|K2|Kangchenjunga|Mont Blanc
What is the highest mountain in Africa?|Mount Kilimanjaro|Mount Kenya|Mount Stanley|Mount Meru
What is the highest mountain in Europe outside the Caucasus?|Mont Blanc|The Matterhorn|Mount Etna|Monte Rosa
Which mountain range separates Europe from Asia in Russia?|The Ural Mountains|The Alps|The Carpathians|The Caucasus
Which mountain range runs along the west coast of South America?|The Andes|The Rockies|The Alps|The Himalayas
What is the largest desert in the world (including polar deserts)?|Antarctic Desert|Sahara Desert|Gobi Desert|Arabian Desert
What is the largest hot desert in the world?|Sahara|Gobi|Kalahari|Arabian Desert
Which is the largest island in the world?|Greenland|Madagascar|Borneo|New Guinea
Which country is made up of more than 17,000 islands including Java and Sumatra?|Indonesia|Philippines|Japan|Malaysia
Which sea lies between Europe and Africa?|The Mediterranean Sea|The Baltic Sea|The Red Sea|The Black Sea
Which sea is the saltiest and lowest point on land, bordering Jordan and Israel?|The Dead Sea|The Caspian Sea|The Red Sea|The Aral Sea
Which is the biggest lake in Africa?|Lake Victoria|Lake Tanganyika|Lake Malawi|Lake Chad
Which is the deepest lake in the world?|Lake Baikal|Lake Superior|Lake Tanganyika|Lake Titicaca
Which are the Great Lakes shared by Canada and the United States?|Superior, Michigan, Huron, Erie, Ontario|Victoria, Albert, Edward, George, Kyoga|Geneva, Constance, Como, Garda, Maggiore|Baikal, Ladoga, Onega, Peipus, Balkhash
Which country is shaped like a boot?|Italy|Greece|Portugal|Croatia
Which country occupies an entire continent by itself?|Australia|Greenland|Madagascar|New Zealand
How many continents are there?|7|5|6|8
Which is the smallest continent by land area?|Australia (Oceania)|Europe|Antarctica|South America
Which is the coldest continent?|Antarctica|Asia|North America|Europe
On which continent is Egypt located?|Africa|Asia|Europe|South America
Which two countries share the longest international border?|Canada and the United States|Russia and China|India and Pakistan|Argentina and Chile
Which country has the most time zones, counting overseas territories?|France|Russia|United States|United Kingdom
Which strait separates Spain from Morocco?|Strait of Gibraltar|Bosphorus|Strait of Hormuz|Dover Strait
Which canal connects the Mediterranean and the Red Sea?|Suez Canal|Panama Canal|Kiel Canal|Corinth Canal
Which canal connects the Atlantic and the Pacific Oceans through Central America?|Panama Canal|Suez Canal|Erie Canal|Grand Canal
Which waterfall lies on the border of Zambia and Zimbabwe?|Victoria Falls|Niagara Falls|Iguazu Falls|Angel Falls
Which is the tallest waterfall in the world, in Venezuela?|Angel Falls|Niagara Falls|Victoria Falls|Yosemite Falls
In which country can you find the ancient city of Machu Picchu?|Peru|Mexico|Bolivia|Chile
In which country is Petra, the rose-red city carved in rock?|Jordan|Egypt|Saudi Arabia|Syria
In which country is Angkor Wat?|Cambodia|Thailand|Vietnam|Laos
In which country is the Taj Mahal?|India|Pakistan|Bangladesh|Nepal
In which city is the Christ the Redeemer statue?|Rio de Janeiro|Sao Paulo|Lima|Buenos Aires
Which city is called the Big Apple?|New York City|Los Angeles|Chicago|Boston
Which country is home to the kangaroo and the koala?|Australia|New Zealand|South Africa|Indonesia
Which country is known as the Land of the Rising Sun?|Japan|China|South Korea|Thailand
Which country is known as the Land of Fire and Ice?|Iceland|Norway|Greenland|Finland
Which country has a maple leaf on its flag?|Canada|Australia|Switzerland|Ireland
Which country has one of only two square national flags, showing a white cross on red?|Switzerland|Denmark|Norway|Georgia
Which country's flag features a red circle on a white background?|Japan|Bangladesh|South Korea|Palau
Which European country is known for its fjords?|Norway|Denmark|Poland|Belgium
Which European country is famous for tulips and windmills?|The Netherlands|Belgium|Denmark|Germany
Which country is the origin of pizza and pasta?|Italy|Greece|Spain|France
In which country is the city of Marrakech?|Morocco|Egypt|Tunisia|Algeria
Which city is the capital of Catalonia in Spain?|Barcelona|Madrid|Valencia|Girona
Which city on the Bosphorus lies in both Europe and Asia?|Istanbul|Ankara|Athens|Baku
Which is the most populous city in Africa, in Nigeria?|Lagos|Cairo|Johannesburg|Kinshasa
Which is the most populous country in Africa?|Nigeria|Ethiopia|Egypt|South Africa
Which US state is the largest by area?|Alaska|Texas|California|Montana
Which US state is made up entirely of islands?|Hawaii|Alaska|Maine|Florida
What is the capital of the US state of California?|Sacramento|Los Angeles|San Francisco|San Diego
What is the capital of Texas?|Austin|Houston|Dallas|San Antonio
Which line of latitude circles the Earth at 0 degrees?|The Equator|The Tropic of Cancer|The Prime Meridian|The Arctic Circle
Which line of longitude passes through Greenwich, London?|The Prime Meridian|The Equator|The Tropic of Capricorn|The International Date Line
Which tropic lies in the northern hemisphere?|Tropic of Cancer|Tropic of Capricorn|Arctic Circle|Antarctic Circle
Which country does the territory of Gibraltar border?|Spain|Portugal|France|Morocco
Which small country sits between France and Spain in the Pyrenees?|Andorra|Monaco|Luxembourg|Liechtenstein
Which small European country is bordered by France and has the Grand Prix on its streets?|Monaco|San Marino|Malta|Andorra
`;

  const QA_HIS = `
In which year did World War II end?|1945|1939|1918|1950
In which year did World War I begin?|1914|1912|1918|1905
In which year did the Titanic sink?|1912|1905|1914|1920
In which year did Christopher Columbus first reach the Americas?|1492|1392|1520|1607
In which year did the French Revolution begin?|1789|1776|1804|1815
In which year was the Declaration of Independence signed in the United States?|1776|1789|1812|1865
Who was the first President of the United States?|George Washington|Thomas Jefferson|Abraham Lincoln|John Adams
Who was the US President during the Civil War?|Abraham Lincoln|Ulysses S. Grant|Andrew Jackson|James Buchanan
Who was the first woman to fly solo across the Atlantic Ocean?|Amelia Earhart|Bessie Coleman|Harriet Quimby|Jacqueline Cochran
Who led the Soviet Union during most of World War II?|Joseph Stalin|Vladimir Lenin|Nikita Khrushchev|Leon Trotsky
Who was the British Prime Minister during most of World War II?|Winston Churchill|Neville Chamberlain|Clement Attlee|Margaret Thatcher
Which French general became Emperor in 1804?|Napoleon Bonaparte|Charles de Gaulle|Louis XIV|Marshal Foch
At which battle was Napoleon finally defeated in 1815?|Waterloo|Austerlitz|Trafalgar|Borodino
Which admiral defeated the French and Spanish at Trafalgar in 1805?|Horatio Nelson|Francis Drake|John Hawkins|Arthur Wellesley
Which ancient civilization built the pyramids at Giza?|Ancient Egyptians|Aztecs|Romans|Sumerians
Which ancient civilization built Machu Picchu?|The Incas|The Aztecs|The Mayas|The Olmecs
Which ancient civilization built Chichen Itza?|The Maya|The Incas|The Aztecs|The Toltecs
Who was the famous queen of Egypt who allied with Julius Caesar and Mark Antony?|Cleopatra|Nefertiti|Hatshepsut|Isis
Which Roman general crossed the Rubicon in 49 BC?|Julius Caesar|Augustus|Pompey|Mark Antony
Who was the first Roman Emperor?|Augustus|Julius Caesar|Nero|Trajan
Which Roman emperor is said to have played the lyre while Rome burned?|Nero|Caligula|Commodus|Tiberius
What was the ancient Greek city-state famous for its warriors?|Sparta|Athens|Corinth|Thebes
Which city-state is considered the birthplace of democracy?|Athens|Sparta|Rome|Troy
Who was the Macedonian king who conquered Persia and reached India?|Alexander the Great|Philip II|Leonidas|Pericles
Which Greek philosopher was the teacher of Alexander the Great?|Aristotle|Socrates|Plato|Pythagoras
Which Greek philosopher was condemned to drink hemlock?|Socrates|Plato|Aristotle|Diogenes
Which wall was built by the Romans across northern England?|Hadrian's Wall|The Great Wall|The Berlin Wall|Offa's Dyke
In which year did the Berlin Wall fall?|1989|1961|1975|1991
In which year did the Berlin Wall go up?|1961|1949|1973|1989
In which year did the Soviet Union dissolve?|1991|1985|1989|1999
Which US President was assassinated in Dallas in 1963?|John F. Kennedy|Lyndon B. Johnson|Richard Nixon|Abraham Lincoln
Which US President was assassinated in 1865 at Ford's Theatre?|Abraham Lincoln|James Garfield|William McKinley|Andrew Johnson
Who was the first man to travel into space?|Yuri Gagarin|Neil Armstrong|Alan Shepard|Valentina Tereshkova
In which year did humans first land on the Moon?|1969|1961|1972|1957
Who was the first woman in space, in 1963?|Valentina Tereshkova|Sally Ride|Svetlana Savitskaya|Mae Jemison
Which civil rights leader gave the I Have a Dream speech in 1963?|Martin Luther King Jr.|Malcolm X|Rosa Parks|Frederick Douglass
Who led the Indian independence movement through nonviolent resistance?|Mahatma Gandhi|Jawaharlal Nehru|Subhas Chandra Bose|Sardar Patel
Who was the first President of South Africa after apartheid, elected in 1994?|Nelson Mandela|Desmond Tutu|F. W. de Klerk|Thabo Mbeki
Who was the first female Prime Minister of the United Kingdom?|Margaret Thatcher|Theresa May|Elizabeth I|Indira Gandhi
Which queen ruled England for 63 years until 1901?|Queen Victoria|Queen Elizabeth I|Queen Anne|Queen Mary I
Which English queen was on the throne when the Spanish Armada was defeated in 1588?|Elizabeth I|Mary I|Victoria|Anne
Which English king had six wives?|Henry VIII|Richard III|Edward I|Charles II
In which year was the Battle of Hastings fought?|1066|1215|1415|1666
Which document, signed in 1215, limited the power of the English king?|Magna Carta|Domesday Book|Bill of Rights|Act of Union
Which great fire destroyed much of London in 1666?|The Great Fire of London|The Great Smog|The Blitz|The Great Stink
Which plague killed about a third of Europe's population in the 14th century?|The Black Death|The Spanish flu|Smallpox|Cholera
Which war lasted from 1337 to 1453 between England and France?|The Hundred Years' War|The Thirty Years' War|The Wars of the Roses|The Seven Years' War
Which English king was killed at Bosworth Field in 1485?|Richard III|Henry VI|Edward IV|John
Which Italian explorer is credited with first sailing for Spain across the Atlantic in 1492?|Christopher Columbus|Marco Polo|Amerigo Vespucci|Giovanni Caboto
Which Portuguese navigator led the first voyage to sail around the world, ended after his death?|Ferdinand Magellan|Vasco da Gama|Bartolomeu Dias|Pedro Alvares Cabral
Which Portuguese explorer was the first European to reach India by sea?|Vasco da Gama|Ferdinand Magellan|Henry the Navigator|Bartolomeu Dias
Who led the Spanish conquest of the Aztec Empire?|Hernan Cortes|Francisco Pizarro|Ponce de Leon|Vasco Nunez de Balboa
Which Venetian traveler wrote about his journeys to China in the 13th century?|Marco Polo|Ibn Battuta|Leif Erikson|Amerigo Vespucci
Which Viking explorer is believed to have reached North America around the year 1000?|Leif Erikson|Erik the Red|Ragnar Lodbrok|Harald Hardrada
What was the name of the ship that carried the Pilgrims to America in 1620?|The Mayflower|The Santa Maria|The Endeavour|The Beagle
Which scientist traveled on the HMS Beagle and later wrote On the Origin of Species?|Charles Darwin|Alfred Wallace|Thomas Huxley|Joseph Hooker
Who painted the ceiling of the Sistine Chapel during the Renaissance?|Michelangelo|Raphael|Caravaggio|Bernini
Which Italian city is considered the birthplace of the Renaissance?|Florence|Rome|Venice|Milan
Which German invented the movable-type printing press around 1440?|Johannes Gutenberg|Martin Luther|Albrecht Durer|Johannes Kepler
Which monk started the Protestant Reformation in 1517?|Martin Luther|John Calvin|Thomas More|Erasmus
Which Chinese dynasty built much of the Great Wall that survives today?|The Ming Dynasty|The Han Dynasty|The Tang Dynasty|The Song Dynasty
Who was the first emperor of unified China?|Qin Shi Huang|Kublai Khan|Emperor Wu|Confucius
Which Mongol leader founded the Mongol Empire in 1206?|Genghis Khan|Kublai Khan|Attila|Tamerlane
Which Mongol ruler became the first emperor of the Yuan Dynasty in China?|Kublai Khan|Genghis Khan|Ogedei Khan|Batu Khan
Who was the leader of the Huns who threatened Rome in the 5th century?|Attila|Alaric|Hannibal|Spartacus
Which Carthaginian general crossed the Alps with elephants to attack Rome?|Hannibal|Hasdrubal|Scipio|Hamilcar
Which Ottoman city was conquered in 1453, ending the Byzantine Empire?|Constantinople|Athens|Jerusalem|Alexandria
Which empire was ruled by Suleiman the Magnificent?|The Ottoman Empire|The Mughal Empire|The Persian Empire|The Byzantine Empire
Which Mughal emperor built the Taj Mahal?|Shah Jahan|Akbar|Babur|Aurangzeb
Who was the leader of Nazi Germany from 1933 to 1945?|Adolf Hitler|Otto von Bismarck|Paul von Hindenburg|Heinrich Himmler
Which event in December 1941 brought the United States into World War II?|The attack on Pearl Harbor|The Battle of Britain|D-Day|The sinking of the Lusitania
What was the code name for the Allied invasion of Normandy in 1944?|Operation Overlord|Operation Barbarossa|Operation Market Garden|Operation Torch
On what date did the D-Day landings take place in 1944?|June 6|May 8|December 7|August 6
Which diary was written by a Jewish girl hiding in Amsterdam during WWII?|The Diary of Anne Frank|The Diary of Samuel Pepys|The Book Thief|Schindler's List
Which two Japanese cities were hit by atomic bombs in 1945?|Hiroshima and Nagasaki|Tokyo and Osaka|Kyoto and Nara|Kobe and Yokohama
Which treaty ended World War I with Germany?|Treaty of Versailles|Treaty of Paris|Treaty of Vienna|Treaty of Utrecht
Who was the Archduke whose assassination in 1914 triggered World War I?|Franz Ferdinand|Franz Joseph|Karl I|Rudolf
In which city was Archduke Franz Ferdinand assassinated?|Sarajevo|Vienna|Belgrade|Budapest
Which revolution in 1917 brought the Bolsheviks to power in Russia?|The October Revolution|The French Revolution|The Glorious Revolution|The Velvet Revolution
Who led the Bolsheviks in the 1917 Russian Revolution?|Vladimir Lenin|Joseph Stalin|Leon Trotsky|Nicholas II
Who was the last Tsar of Russia?|Nicholas II|Alexander III|Peter the Great|Ivan the Terrible
Who founded the city of Saint Petersburg in 1703?|Peter the Great|Catherine the Great|Ivan the Terrible|Alexander I
Which Chinese leader founded the People's Republic of China in 1949?|Mao Zedong|Deng Xiaoping|Sun Yat-sen|Chiang Kai-shek
Which crisis in 1962 brought the United States and the Soviet Union close to nuclear war?|The Cuban Missile Crisis|The Berlin Airlift|The Suez Crisis|The Bay of Pigs invasion
Who was the Cuban revolutionary leader who took power in 1959?|Fidel Castro|Che Guevara|Fulgencio Batista|Simon Bolivar
Which South American liberator helped free Venezuela, Colombia, Ecuador, Peru and Bolivia from Spanish rule?|Simon Bolivar|Jose de San Martin|Bernardo O'Higgins|Francisco de Miranda
Which US document begins with the words We the People?|The Constitution|The Declaration of Independence|The Bill of Rights|The Gettysburg Address
Which amendment to the US Constitution abolished slavery?|The 13th Amendment|The 1st Amendment|The 19th Amendment|The 15th Amendment
Which amendment gave women the right to vote in the US?|The 19th Amendment|The 13th Amendment|The 15th Amendment|The 26th Amendment
Who invented the telephone and patented it in 1876?|Alexander Graham Bell|Thomas Edison|Nikola Tesla|Guglielmo Marconi
Which brothers made the first powered airplane flight in 1903?|The Wright brothers|The Montgolfier brothers|The Lumiere brothers|The Grimm brothers
Who invented the practical incandescent light bulb in 1879 and held over 1,000 patents?|Thomas Edison|Nikola Tesla|Benjamin Franklin|Michael Faraday
Who developed the first successful polio vaccine in the 1950s?|Jonas Salk|Louis Pasteur|Edward Jenner|Alexander Fleming
Which industrial revolution invention by James Watt improved the efficiency of the steam engine?|The separate condenser|The spinning jenny|The telegraph|The cotton gin
Which ancient wonder was a tomb built for King Mausolus?|The Mausoleum at Halicarnassus|The Hanging Gardens of Babylon|The Pharos of Alexandria|The Temple of Artemis
Which ancient writing system used pictures and was used in Egypt?|Hieroglyphs|Cuneiform|Runes|Linear B
Which stone, discovered in 1799, helped scholars decipher Egyptian hieroglyphs?|The Rosetta Stone|The Blarney Stone|The Moabite Stone|The Black Obelisk
Which civilization invented cuneiform, one of the earliest forms of writing?|The Sumerians|The Romans|The Phoenicians|The Minoans
Which island civilization had a palace at Knossos and a legendary labyrinth?|The Minoans|The Mycenaeans|The Etruscans|The Phoenicians
Which Greek poet's epic describes the Trojan War?|Homer|Hesiod|Virgil|Sophocles
Which 1066 conqueror became King of England after the Battle of Hastings?|William the Conqueror|Harold Godwinson|Edward the Confessor|Canute
Which English ruler led the country during the Civil War and became Lord Protector?|Oliver Cromwell|Charles I|William of Orange|Thomas Wolsey
Which American president signed the Emancipation Proclamation in 1863?|Abraham Lincoln|Ulysses S. Grant|Andrew Jackson|Theodore Roosevelt
Which American civil rights activist refused to give up her bus seat in Montgomery in 1955?|Rosa Parks|Harriet Tubman|Ruby Bridges|Coretta Scott King
Who was the first woman to win a Nobel Prize?|Marie Curie|Mother Teresa|Jane Addams|Bertha von Suttner
`;

  const TC = [
    { k: 'art', n: 'Art', col: '#f97316', who: 'Beret Bea', ic: 'M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.5-1.9-.4-1.2.4-2.1 1.5-2.1H17a4 4 0 0 0 4-4c0-5-4-10-9-10zM7.5 12a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zM10.5 8a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zM15.5 8a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z',
      acc: '<ellipse cx="22" cy="13" rx="14" ry="6" fill="#d1432f"/><circle cx="25" cy="6.500" r="2.400" fill="#d1432f"/><path d="M14 36q10 6 20 0" stroke="#7c2d12" stroke-width="0" fill="none"/>' },
    { k: 'sci', n: 'Science', col: '#22c55e', who: 'Prof. Bubbles', ic: 'M9 2.500h6v2h-1V9l5.400 9.200A2 2 0 0 1 17.700 21H6.300a2 2 0 0 1-1.700-2.800L10 9V4.500H9z',
      acc: '<path d="M10 21q-5-9 2-12 1-6 8-4 4-3 9 1 7 0 7 7 5 3 1 8-3-6-7-7-8-3-14 2-3 2-6 5z" fill="#f3f4f6"/><circle cx="18" cy="27" r="5.200" fill="#cfe8ff" stroke="#334155" stroke-width="1.800"/><circle cx="30" cy="27" r="5.200" fill="#cfe8ff" stroke="#334155" stroke-width="1.800"/><path d="M23 27h2" stroke="#334155" stroke-width="1.800"/>' },
    { k: 'spo', n: 'Sports', col: '#ef4444', who: 'Captain Goal', ic: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 2.100V11H4.100A8 8 0 0 1 11 4.100zm2 0A8 8 0 0 1 19.900 11H13zM4.100 13H11v6.900A8 8 0 0 1 4.100 13zm8.900 0h6.900A8 8 0 0 1 13 19.900z',
      acc: '<path d="M10 20q0-12 14-12t14 12z" fill="#3b2a1a"/><rect x="9" y="17" width="30" height="5.500" rx="2.500" fill="#fff" stroke="#e2e8f0"/><rect x="9" y="19" width="30" height="2.500" fill="#2563eb"/>' },
    { k: 'ent', n: 'Entertainment', col: '#ec4899', who: 'Starla Spot', ic: 'M12 2l2.900 6.300 6.900.7-5.200 4.600 1.500 6.800L12 16.900 5.900 20.400l1.500-6.800L2.200 9l6.900-.7z',
      acc: '<path d="M9 22q-1-14 15-14t15 14q-8-7-15-7t-15 7z" fill="#a855f7"/><rect x="10.500" y="22.500" width="12.500" height="8" rx="3.500" fill="#111827"/><rect x="25" y="22.500" width="12.500" height="8" rx="3.500" fill="#111827"/><path d="M23 26h2" stroke="#111827" stroke-width="2"/>' },
    { k: 'geo', n: 'Geography', col: '#3b82f6', who: 'Globe Gus', ic: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
      acc: '<ellipse cx="24" cy="17" rx="20" ry="4.200" fill="#a16207"/><path d="M12 17q0-12 12-12t12 12z" fill="#ca8a04"/><rect x="12" y="12.500" width="24" height="3.500" fill="#78350f"/>' },
    { k: 'his', n: 'History', col: '#eab308', who: 'Sir Scroll', ic: 'M12 2L2 7v2h20V7zM4 11h2v7H4zm5 0h2v7H9zm4 0h2v7h-2zm5 0h2v7h-2zM2 20h20v2H2z',
      acc: '<path d="M8 23q0-17 16-17t16 17h-5q0-8-11-8t-11 8z" fill="#b45309"/><rect x="21.500" y="1" width="5" height="13" rx="2.500" fill="#dc2626"/>' }
  ];
  const TCQ = [QA_ART, QA_SCI, QA_SPO, QA_ENT, QA_GEO, QA_HIS].map(parseQ);
  const TC_CROWN = 'M3 8l4.500 4L12 4l4.500 8L21 8l-2 11H5z';
  const TC_PU = [
    { n: 'Bomb', k: 'q', d: 'Removes two wrong answers', svg: '<circle cx="10" cy="14.500" r="7" fill="currentColor"/><path d="M15 9.500l4-4" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" fill="none"/><path d="M20 2v3M23 5h-3M22 3l-2 2" stroke="currentColor" stroke-width="1.600" stroke-linecap="round" fill="none"/>' },
    { n: 'Double chance', k: 'w', d: 'A second try if your first answer is wrong', svg: '<circle cx="8.500" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2.600"/><circle cx="15.500" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2.600"/>' },
    { n: 'Extra time', k: 'e', d: 'Adds 15 seconds', svg: '<circle cx="12" cy="13.500" r="8" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 8.500v5.500l3.500 2M9 2h6" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" fill="none"/>' },
    { n: 'Skip', k: 'r', d: 'Swaps the question for a new one', svg: '<path d="M4 5l10 7-10 7z" fill="currentColor"/><path d="M18 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' }
  ];
  const SPIN_MS = 3400, LAND_MS = 900, REV_MS = 1900, CEL_MS = 2600, QSECS = 20, IDLE_MS = 45000;
  const TAU = Math.PI * 2, SLICE = TAU / 7;
  const svgI = (d, cls) => `<svg class="${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`;
  const chrSvg = i => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23.500" fill="${TC[i].col}"/><circle cx="24" cy="28" r="14" fill="#ffd9b8"/><circle cx="18.500" cy="28" r="1.900" fill="#1f2937"/><circle cx="29.500" cy="28" r="1.900" fill="#1f2937"/><path d="M19 34q5 4 10 0" stroke="#7c2d12" stroke-width="1.800" fill="none" stroke-linecap="round"/>${TC[i].acc}</svg>`;
  const mkGame = c => {
    const base = [.5, .66, .82, .95][c.diff] || .66, top = c.diff === 3;
    return {
      seq: 0, evn: 0, ev: null, gain: null, cfg: { target: c.target, secs: QSECS, diff: c.diff },
      S: c.names.map((n, i) => ({ n, bot: !!c.bots[i], cr: [0, 0, 0, 0, 0, 0], pu: [1, 1, 1, 1], st: 0, r: 0, w: 0 })),
      sk: TC.map(() => clamp(base + (Math.random() - .5) * (top ? .06 : .22), .3, top ? .98 : .95)),
      u: TC.map(() => []), turn: rnd(2), ph: 'spin', tm: IDLE_MS, tmax: 0, ct: 0, spin: null, q: null, duel: null, da: [null, null], cel: null, cn: false, win: -1, hold: false
    };
  };
  const bump = G => { G.seq++; };
  const evt = (G, k, o) => { G.ev = Object.assign({ id: ++G.evn, k }, o || {}); bump(G); };
  const botT = (G, lo, hi) => { G.ct = G.S[G.turn].bot ? lo + rnd(hi - lo + 1) : 0; };
  const setPh = (G, ph, tm) => { G.ph = ph; G.tm = tm; G.ct = 0; bump(G); };
  const nCr = s => s.cr.reduce((a, b) => a + b, 0);
  const thinkMs = G => G.cfg.diff === 3 ? 1900 + rnd(2400) : 2200 + rnd(4200) + (2 - G.cfg.diff) * 1300;
  function pq(G, ci) {
    const bank = TCQ[ci], u = G.u[ci];
    if (u.length >= bank.length) u.length = 0;
    let i;
    do i = rnd(bank.length); while (u.includes(i));
    u.push(i);
    const r = bank[i], o = shuffle(r.slice(1));
    return { c: ci, t: r[0], o, a: o.indexOf(r[1]), m: 'n', rm: [], dbl: 0, tr: [], rev: -1, pk: -1, ok: null, bp: 0, tt: 0 };
  }
  function startAsk(G, ci, m) {
    G.q = pq(G, ci); G.q.m = m;
    G.da = [null, null];
    setPh(G, 'ask', G.cfg.secs * 1000); G.tmax = G.tm;
    G.ct = G.S[G.turn].bot ? thinkMs(G) : 0;
  }
  function passTurn(G) {
    G.turn = 1 - G.turn; G.cn = false; G.S.forEach(s => { s.st = 0; });
    setPh(G, 'spin', IDLE_MS); botT(G, 900, 1600);
    evt(G, 'turn');
  }
  function toSpin(G) { setPh(G, 'spin', IDLE_MS); botT(G, 900, 1600); }
  function givePU(G, seat) {
    const k = rnd(4);
    G.S[seat].pu[k]++; G.gain = { id: (G.gain ? G.gain.id : 0) + 1, s: seat, k };
  }
  function win(G, seat) { G.win = seat; setPh(G, 'over', 0); evt(G, 'over', { s: seat }); }
  function finishQ(G, ok, pk) {
    const q = G.q, s = G.S[G.turn];
    q.rev = q.a; q.pk = pk; q.ok = ok;
    if (ok) s.r++; else s.w++;
    setPh(G, 'rev', REV_MS);
    evt(G, ok ? 'right' : 'wrong', { s: G.turn });
  }
  function celebrate(G, k, c, seat) {
    G.cel = { k, c, s: seat };
    setPh(G, 'cel', CEL_MS);
    evt(G, k === 'def' ? 'def' : 'crown', { s: seat, c });
  }
  function afterQ(G) {
    const s = G.S[G.turn], q = G.q;
    if (q.ok) {
      if (q.m === 'c') { s.cr[q.c] = 1; givePU(G, G.turn); celebrate(G, 'crown', q.c, G.turn); return; }
      s.st++;
      if (s.st % 3 === 0) { G.cn = true; givePU(G, G.turn); evt(G, 'streak', { s: G.turn }); }
      toSpin(G);
    } else passTurn(G);
  }
  function afterCel(G) {
    const c = G.cel;
    if (nCr(G.S[c.s]) >= G.cfg.target) return win(G, c.s);
    if (c.k === 'def') passTurn(G); else toSpin(G);
  }
  function land(G) {
    const sl = G.spin.sl;
    if (sl < 6) startAsk(G, sl, 'n');
    else { setPh(G, 'crown', IDLE_MS); botT(G, 1300, 2200); evt(G, 'landc'); }
  }
  function startDuel(G, c) {
    G.duel = { c, ch: G.turn, sc: [0, 0], n: 0 };
    nextDuel(G);
  }
  function nextDuel(G) {
    const c = G.duel.c;
    G.q = pq(G, c); G.q.m = 'd'; G.da = [null, null];
    setPh(G, 'duel', G.cfg.secs * 1000); G.tmax = G.tm;
    G.ct = G.S.some(s => s.bot) ? thinkMs(G) + 800 : 0;
  }
  function revealDuel(G) {
    const q = G.q, d = G.duel;
    q.rev = q.a;
    for (let i = 0; i < 2; i++) { if (G.da[i] === null) G.da[i] = -1; if (G.da[i] === q.a) { d.sc[i]++; G.S[i].r++; } else G.S[i].w++; }
    d.n++;
    setPh(G, 'drev', REV_MS + 500);
    evt(G, 'drev');
  }
  function afterDuelQ(G) {
    const d = G.duel, left = 3 - d.n, diff = d.sc[d.ch] - d.sc[1 - d.ch];
    if (d.n < 3 && Math.abs(diff) <= left) return nextDuel(G);
    if (diff === 0 && d.n < 6) return nextDuel(G);
    const ch = d.ch, w = diff > 0 ? ch : 1 - ch;
    if (w === ch) {
      G.S[ch].cr[d.c] = 1; G.S[1 - ch].cr[d.c] = 0; givePU(G, ch);
      celebrate(G, 'steal', d.c, ch);
    } else celebrate(G, 'def', d.c, 1 - ch);
  }
  function usePU(G, seat, k) {
    const q = G.q, s = G.S[seat];
    if (G.ph !== 'ask' || seat !== G.turn || !s.pu[k] || q.rev >= 0 || q.pp && q.pp.includes(k)) return false;
    if (k === 0 && q.rm.length) return false;
    if (k === 1 && q.dbl) return false;
    q.pp = (q.pp || []).concat(k);
    s.pu[k]--;
    if (k === 0) q.rm = shuffle([0, 1, 2, 3].filter(i => i !== q.a && !q.tr.includes(i))).slice(0, 2);
    else if (k === 1) q.dbl = 1;
    else if (k === 2) { G.tm += 15000; G.tmax += 15000; }
    else { const m = q.m; G.q = pq(G, q.c); G.q.m = m; G.q.pp = [3]; G.tm = G.cfg.secs * 1000; G.tmax = G.tm; G.ct = G.S[G.turn].bot ? thinkMs(G) : 0; }
    evt(G, 'pu', { s: seat, k });
    return true;
  }
  function answer(G, seat, i) {
    const q = G.q;
    if (G.ph === 'duel') {
      if (G.da[seat] !== null || !(i >= 0 && i < 4)) return;
      G.da[seat] = i; bump(G);
      if (G.da[0] !== null && G.da[1] !== null) revealDuel(G);
      return;
    }
    if (G.ph !== 'ask' || seat !== G.turn || !(i >= 0 && i < 4) || q.rm.includes(i) || q.tr.includes(i)) return;
    if (i === q.a) finishQ(G, true, i);
    else if (q.dbl === 1) { q.dbl = 2; q.tr.push(i); G.ct = G.S[seat].bot ? 1100 : 0; evt(G, 'dbl', { s: seat }); }
    else finishQ(G, false, i);
  }
  function pickCrown(G, seat, c, duel) {
    if (G.ph !== 'crown' || seat !== G.turn || !(c >= 0 && c < 6)) return;
    const me = G.S[seat], op = G.S[1 - seat];
    if (me.cr[c]) return;
    if (duel) { if (!op.cr[c]) return; startDuel(G, c); }
    else startAsk(G, c, 'c');
  }
  function autoPick(G) {
    const seat = G.turn, me = G.S[seat], op = G.S[1 - seat];
    const lack = [0, 1, 2, 3, 4, 5].filter(i => !me.cr[i]);
    if (!lack.length) return;
    const du = lack.filter(i => op.cr[i]);
    if (me.bot) {
      const best = lack.slice().sort((a, b) => G.sk[b] - G.sk[a]);
      const dd = du.slice().sort((a, b) => G.sk[b] - G.sk[a]);
      if (dd.length && Math.random() < .45) return pickCrown(G, seat, dd[0], true);
      return pickCrown(G, seat, best[0], false);
    }
    pickCrown(G, seat, pick(lack), false);
  }
  function act(G, seat, a) {
    if (!a || G.ph === 'over') return;
    if (a.t === 'spin') {
      if (G.ph !== 'spin' || seat !== G.turn) return;
      const sl = G.cn ? 6 : rnd(7);
      G.cn = false;
      G.spin = { n: (G.spin ? G.spin.n : 0) + 1, sl, j: (Math.random() - .5) * .62 };
      setPh(G, 'spinning', SPIN_MS + LAND_MS);
      evt(G, 'spin', { s: seat });
    } else if (a.t === 'pick') pickCrown(G, seat, a.c | 0, !!a.d);
    else if (a.t === 'ans') answer(G, seat, a.i | 0);
    else if (a.t === 'pu') usePU(G, seat, a.k | 0);
  }
  function botAsk(G) {
    const s = G.S[G.turn], q = G.q, p = G.sk[q.c];
    const know = Math.random() < (q.dbl === 2 ? .5 : p);
    if (!know && !q.bp) {
      q.bp = 1;
      if (s.pu[0] && !q.rm.length && rnd(10) < 6) { usePU(G, G.turn, 0); G.ct = 900; return; }
      if (s.pu[1] && !q.dbl && rnd(10) < 5) { usePU(G, G.turn, 1); G.ct = 900; return; }
      if (s.pu[3] && q.m === 'n' && rnd(10) < 3) { usePU(G, G.turn, 3); return; }
    }
    const wr = [0, 1, 2, 3].filter(i => i !== q.a && !q.rm.includes(i) && !q.tr.includes(i));
    answer(G, G.turn, know || !wr.length ? q.a : pick(wr));
    if (G.ph === 'ask') G.ct = Math.max(G.ct, 1100);
  }
  function tick(G, d) {
    if (G.ph === 'over' || G.hold) return;
    G.tm -= d;
    if (G.ct > 0) G.ct -= d;
    const bt = G.S[G.turn].bot;
    switch (G.ph) {
      case 'spin': if (bt ? G.ct <= 0 : G.tm <= 0) act(G, G.turn, { t: 'spin' }); break;
      case 'spinning': if (G.tm <= 0) land(G); break;
      case 'crown': if (bt ? G.ct <= 0 : G.tm <= 0) autoPick(G); break;
      case 'ask':
        if (G.tm <= 0) finishQ(G, false, -1);
        else if (bt && G.ct <= 0) botAsk(G);
        break;
      case 'rev': if (G.tm <= 0) afterQ(G); break;
      case 'duel':
        if (G.tm <= 0) revealDuel(G);
        else if (G.ct <= 0 && G.ct !== -1) {
          const i = G.S.findIndex((s, k) => s.bot && G.da[k] === null);
          if (i < 0) { G.ct = -1; break; }
          const q = G.q, wr = [0, 1, 2, 3].filter(x => x !== q.a);
          answer(G, i, Math.random() < G.sk[q.c] ? q.a : pick(wr));
          if (G.ph === 'duel') G.ct = 1000;
        }
        break;
      case 'drev': if (G.tm <= 0) afterDuelQ(G); break;
      case 'cel': if (G.tm <= 0) afterCel(G); break;
    }
  }
  function mkView(G, seat) {
    const q = G.q, rv = !!q && q.rev >= 0, d = G.duel, show = G.ph === 'drev' || G.ph === 'cel' || G.ph === 'over';
    return {
      seq: G.seq, you: seat, cfg: G.cfg, turn: G.turn, ph: G.ph, tm: Math.round(G.tm), tmax: G.tmax, sp: G.spin, cn: G.cn, win: G.win, ev: G.ev, gain: G.gain, cel: G.cel, hold: G.hold,
      S: G.S.map(s => ({ n: s.n, bot: s.bot, cr: s.cr, pu: s.pu, st: s.st, r: s.r, w: s.w })),
      q: q && { c: q.c, t: q.t, o: q.o, m: q.m, rm: q.rm, dbl: q.dbl, tr: q.tr, rev: q.rev, pk: q.pk, ok: q.ok, a: rv ? q.a : undefined },
      du: d && { c: d.c, ch: d.ch, sc: d.sc, n: d.n },
      da: G.da.map((x, i) => x === null ? null : show || i === seat ? x : -2)
    };
  }

  const tcCss = `
.gm-trivia-crack{align-items:stretch;justify-content:flex-start;gap:12px;min-height:0;padding:clamp(10px,2vw,20px);border-radius:20px;background:radial-gradient(120% 90% at 50% 0%,#7a3df0 0%,#4a1fb5 52%,#2a1170 100%);color:#fff;overflow:hidden;text-align:left}
.gm-trivia-crack button{font-family:var(--sans)}
.gm-trivia-crack .tc-top{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:stretch}
.gm-trivia-crack .tc-pl{display:flex;gap:10px;align-items:center;min-width:0;padding:8px 12px;border-radius:16px;background:rgba(255,255,255,.11);border:2px solid transparent;transition:background .25s,border-color .25s,box-shadow .25s}
.gm-trivia-crack .tc-pl.on{border-color:#ffd166;background:rgba(255,255,255,.2);box-shadow:0 0 0 4px rgba(255,209,102,.18)}
.gm-trivia-crack .tc-pl.r{flex-direction:row-reverse;text-align:right}
.gm-trivia-crack .tc-av{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font:900 20px var(--sans);box-shadow:inset 0 -4px 0 rgba(0,0,0,.22)}
.gm-trivia-crack .tc-pi{min-width:0;flex:1}
.gm-trivia-crack .tc-pi>b{display:block;font-size:15px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-trivia-crack .tc-crs{display:flex;gap:4px;margin:5px 0 3px}
.gm-trivia-crack .tc-pl.r .tc-crs,.gm-trivia-crack .tc-pl.r .tc-mt{justify-content:flex-end}
.gm-trivia-crack .tc-cr{position:relative;flex:none;width:28px;height:28px;border-radius:50%;transition:transform .3s}
.gm-trivia-crack .tc-cr svg{display:block;width:100%;height:100%}
.gm-trivia-crack .tc-cr.off svg{filter:grayscale(1) brightness(.55);opacity:.35}
.gm-trivia-crack .tc-cr.on{box-shadow:0 0 0 2px #ffd166}
.gm-trivia-crack .tc-cr.on::after{content:"";position:absolute;left:50%;top:-8px;width:14px;height:11px;margin-left:-7px;background:#ffd166;clip-path:polygon(0 100%,0 20%,25% 55%,50% 0,75% 55%,100% 20%,100% 100%)}
.gm-trivia-crack .tc-mt{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;font-weight:800;color:rgba(255,255,255,.8)}
.gm-trivia-crack .tc-pips{display:inline-flex;gap:3px;align-items:center}
.gm-trivia-crack .tc-pip{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22)}
.gm-trivia-crack .tc-pip.on{background:#ffd166;box-shadow:0 0 6px #ffd166}
.gm-trivia-crack .tc-cn{color:#ffd166;font-weight:900}
.gm-trivia-crack .tc-pc{display:inline-flex;align-items:center;gap:2px}
.gm-trivia-crack .tc-pc svg{width:13px;height:13px;color:#fff}
.gm-trivia-crack .tc-pc.z{opacity:.35}
.gm-trivia-crack .tc-vs{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:132px;text-align:center}
.gm-trivia-crack .tc-vs b{font:900 17px var(--sans);letter-spacing:-.01em}
.gm-trivia-crack .tc-vs small{font:800 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.gm-trivia-crack .tc-stage{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:440px}
.gm-trivia-crack .tc-stage>div{width:100%}
.gm-trivia-crack .tc-stage>div[hidden]{display:none}
.gm-trivia-crack .tc-wheel{position:relative;display:flex;flex-direction:column;align-items:center;gap:6px}
.gm-trivia-crack .tc-wheel .g-canvas{background:none;width:min(100%,400px)!important;max-height:420px}
.gm-trivia-crack .tc-wcv{position:relative;width:min(100%,400px)}
.gm-trivia-crack .tc-wcv .g-canvas{width:100%!important}
.gm-trivia-crack .tc-spin{position:absolute;left:50%;top:50.5%;width:24%;aspect-ratio:1;transform:translate(-50%,-50%);border:0;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe9a8,#ffb020 70%);color:#5a2a00;font:900 clamp(13px,2.4vw,18px)/1 var(--sans);letter-spacing:.04em;cursor:pointer;box-shadow:0 5px 0 #b8710b,0 8px 18px rgba(0,0,0,.35);touch-action:manipulation;transition:transform .12s,box-shadow .12s,opacity .2s}
.gm-trivia-crack .tc-spin:hover:not(:disabled){transform:translate(-50%,-52%) scale(1.04)}
.gm-trivia-crack .tc-spin:active:not(:disabled){transform:translate(-50%,-47%);box-shadow:0 2px 0 #b8710b}
.gm-trivia-crack .tc-spin:disabled{opacity:.55;cursor:default;box-shadow:0 3px 0 #7a5010;filter:grayscale(.4)}
.gm-trivia-crack .tc-spin.pulse:not(:disabled){animation:tcPulse 1.1s ease-in-out infinite}
@keyframes tcPulse{50%{transform:translate(-50%,-50%) scale(1.08)}}
.gm-trivia-crack .tc-say{margin:0;min-height:26px;font:900 clamp(15px,2.4vw,19px)/1.3 var(--sans);text-align:center;text-shadow:0 2px 0 rgba(0,0,0,.25)}
.gm-trivia-crack .tc-q{max-width:760px;margin:0 auto;border-radius:20px;background:#fff;color:var(--ink,#1f1d2b);overflow:hidden;box-shadow:0 8px 0 rgba(20,8,60,.45),0 24px 40px -18px rgba(0,0,0,.6);animation:tcIn .35s var(--spring,ease-out)}
@keyframes tcIn{from{transform:translateY(12px) scale(.97);opacity:0}}
.gm-trivia-crack .tc-qh{display:flex;align-items:center;gap:10px;padding:10px 16px;color:#fff;font:900 16px var(--sans)}
.gm-trivia-crack .tc-qh svg{width:26px;height:26px;flex:none}
.gm-trivia-crack .tc-tag{padding:3px 10px;border-radius:999px;background:rgba(0,0,0,.2);font:800 11px var(--sans);letter-spacing:.06em;text-transform:uppercase}
.gm-trivia-crack .tc-tm{margin-left:auto;font:900 20px var(--sans);font-variant-numeric:tabular-nums}
.gm-trivia-crack .tc-tm.low{animation:tcBlink .6s steps(2) infinite}
@keyframes tcBlink{50%{opacity:.4}}
.gm-trivia-crack .tc-tb{height:6px;background:rgba(0,0,0,.12)}
.gm-trivia-crack .tc-tb i{display:block;height:100%;width:100%;background:var(--c);transform-origin:left;transition:background .3s}
.gm-trivia-crack .tc-tb i.low{background:#ef4444}
.gm-trivia-crack .tc-qb{padding:16px 18px 16px}
.gm-trivia-crack .tc-qt{margin:0 0 14px;font:800 clamp(18px,2.7vw,25px)/1.32 var(--sans);letter-spacing:-.01em}
.gm-trivia-crack .tc-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.gm-trivia-crack .tc-o{position:relative;display:flex;align-items:center;gap:10px;min-height:54px;padding:8px 12px;border:2px solid #e2dff0;border-radius:14px;background:#faf9ff;color:inherit;text-align:left;font:700 clamp(14px,2vw,17px)/1.25 var(--sans);cursor:pointer;touch-action:manipulation;transition:transform .12s,border-color .12s,background .12s,opacity .2s}
.gm-trivia-crack .tc-o:hover:not(:disabled){border-color:var(--c);background:#fff;transform:translateY(-2px)}
.gm-trivia-crack .tc-o:disabled{cursor:default}
.gm-trivia-crack .tc-o kbd{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:var(--c);color:#fff;font:900 14px var(--sans);box-shadow:none;border:0;padding:0}
.gm-trivia-crack .tc-o.ok{border-color:#16a34a;background:#dcfce7;animation:tcOk .5s}
.gm-trivia-crack .tc-o.ok kbd{background:#16a34a}
.gm-trivia-crack .tc-o.bad,.gm-trivia-crack .tc-o.tried{border-color:#ef4444;background:#fee2e2}
.gm-trivia-crack .tc-o.bad kbd,.gm-trivia-crack .tc-o.tried kbd{background:#ef4444}
.gm-trivia-crack .tc-o.bad{animation:tcShake .4s}
.gm-trivia-crack .tc-o.dim{opacity:.45}
.gm-trivia-crack .tc-o.gone{visibility:hidden}
.gm-trivia-crack .tc-o.mine{border-color:var(--c);background:#fff}
.gm-trivia-crack .tc-o em{margin-left:auto;font:900 10px var(--sans);font-style:normal;letter-spacing:.06em;text-transform:uppercase;padding:2px 7px;border-radius:999px;background:#1f1d2b;color:#fff}
.gm-trivia-crack .tc-o em+em{margin-left:4px}
@keyframes tcOk{40%{transform:scale(1.04)}}
@keyframes tcShake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.gm-trivia-crack .tc-qf{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px;min-height:42px}
.gm-trivia-crack .tc-pu{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 12px;border:2px solid #e2dff0;border-radius:999px;background:#fff;color:#3d3a4d;font:800 13px var(--sans);cursor:pointer;touch-action:manipulation;transition:transform .12s,border-color .12s,background .12s}
.gm-trivia-crack .tc-pu svg{width:20px;height:20px}
.gm-trivia-crack .tc-pu b{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--c);color:#fff;font-size:12px}
.gm-trivia-crack .tc-pu kbd{display:none;font:800 10px var(--sans);padding:1px 5px;border-radius:5px;background:#eceaf5;box-shadow:none;border:0;color:#6b6785}
.gm-trivia-crack .tc-pu:hover:not(:disabled){border-color:var(--c);transform:translateY(-2px)}
.gm-trivia-crack .tc-pu:disabled{opacity:.4;cursor:default}
.gm-trivia-crack .tc-pu.armed{border-color:var(--c);background:#f3efff}
.gm-trivia-crack .tc-res{margin-left:auto;font:900 16px var(--sans)}
.gm-trivia-crack .tc-res.ok{color:#16a34a}
.gm-trivia-crack .tc-res.bad{color:#dc2626}
.gm-trivia-crack .tc-wait{font:800 14px var(--sans);color:#6b6785}
.gm-trivia-crack .tc-ds{display:flex;gap:8px;align-items:center;justify-content:center;margin-bottom:10px;font:900 15px var(--sans)}
.gm-trivia-crack .tc-ds span{padding:3px 12px;border-radius:999px;background:#f1eefb;font-size:16px}
.gm-trivia-crack .tc-pick{max-width:780px;margin:0 auto;text-align:center}
.gm-trivia-crack .tc-ph{margin:0 0 12px;font:900 clamp(16px,2.6vw,21px)/1.3 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.25)}
.gm-trivia-crack .tc-pg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.gm-trivia-crack .tc-pt{display:flex;flex-direction:column;align-items:center;gap:3px;padding:12px 8px;border-radius:16px;background:#fff;color:var(--ink,#1f1d2b);border-bottom:5px solid var(--c)}
.gm-trivia-crack .tc-pt.own{opacity:.55}
.gm-trivia-crack .tc-pa{display:block;width:54px;height:54px}
.gm-trivia-crack .tc-pa svg{display:block;width:100%;height:100%}
.gm-trivia-crack .tc-pt b{font-size:14px}
.gm-trivia-crack .tc-pt small{font:800 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;color:#6b6785}
.gm-trivia-crack .tc-pb{width:100%;height:34px;margin-top:4px;border:0;border-radius:999px;background:var(--c);color:#fff;font:800 12.5px var(--sans);cursor:pointer;touch-action:manipulation;transition:transform .12s,filter .12s}
.gm-trivia-crack .tc-pb:hover{transform:translateY(-2px);filter:brightness(1.08)}
.gm-trivia-crack .tc-pb.duel{background:#1f1d2b}
.gm-trivia-crack .tc-pbd{margin-top:4px;font:900 11px var(--sans);color:#6b6785;letter-spacing:.06em;text-transform:uppercase}
.gm-trivia-crack .tc-cl{max-width:520px;margin:0 auto;padding:22px;border-radius:22px;background:#fff;color:var(--ink,#1f1d2b);text-align:center;border-bottom:8px solid var(--c);animation:tcIn .4s var(--spring,ease-out)}
.gm-trivia-crack .tc-cl .big{position:relative;width:110px;height:110px;margin:6px auto 10px;animation:tcBob 1.2s ease-in-out infinite}
.gm-trivia-crack .tc-cl .big svg{display:block;width:100%;height:100%}
.gm-trivia-crack .tc-cl .big::after{content:"";position:absolute;left:50%;top:-26px;width:60px;height:44px;margin-left:-30px;background:#ffd166;clip-path:polygon(0 100%,0 20%,25% 55%,50% 0,75% 55%,100% 20%,100% 100%);animation:tcDrop .6s var(--spring,ease-out)}
@keyframes tcBob{50%{transform:translateY(-6px)}}
@keyframes tcDrop{from{transform:translateY(-40px);opacity:0}}
.gm-trivia-crack .tc-cl h3{margin:0 0 4px;font:900 clamp(22px,4vw,30px)/1.1 var(--sans);letter-spacing:-.02em}
.gm-trivia-crack .tc-cl p{margin:0;font:700 14px/1.5 var(--sans);color:#4a4863}
.gm-trivia-crack .tc-cl.def .big{filter:grayscale(.2)}
.gm-trivia-crack .tc-cl.def .big::after{display:none}
.gm-trivia-crack .tc-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;color:rgba(255,255,255,.8);font-size:13px;font-weight:700}
.gm-trivia-crack .tc-btn{height:38px;padding:0 16px;border-radius:999px;border:0;background:rgba(255,255,255,.16);color:#fff;font:800 13px var(--sans);cursor:pointer;touch-action:manipulation}
.gm-trivia-crack .tc-btn:hover{background:rgba(255,255,255,.26)}
.gm-trivia-crack .tc-net{position:absolute;left:50%;transform:translateX(-50%);top:4px;z-index:5;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,.14);font:800 11px var(--sans);color:#d6f5e0}
.gm-trivia-crack .tc-net.bad{color:#ffd2d2;background:rgba(239,79,79,.3)}
.gm-trivia-crack .tc-net[hidden]{display:none}
.gm-trivia-crack .tc-hold{position:absolute;left:50%;top:6px;z-index:6;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:#ffb020;color:#3a2200;font:900 12px var(--sans)}
.gm-trivia-crack .tc-hold[hidden]{display:none}
.gm-trivia-crack .tc-pane{position:absolute;inset:0;z-index:20;display:grid;place-items:safe center;padding:14px;overflow-y:auto;background:rgba(20,8,60,.8);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.gm-trivia-crack .tc-pane[hidden]{display:none}
.gm-trivia-crack.tc-menu>:not(.tc-pane){display:none}
.gm-trivia-crack.tc-menu .tc-pane{position:relative;inset:auto;background:none;-webkit-backdrop-filter:none;backdrop-filter:none;overflow:visible;flex:1}
.gm-trivia-crack .tc-box{width:100%;max-width:520px;padding:22px 22px 20px;border-radius:22px;background:#fff;color:var(--ink,#1f1d2b);text-align:center;box-shadow:0 12px 0 rgba(20,8,60,.4),0 30px 60px -20px rgba(0,0,0,.6);animation:tcIn .45s var(--spring,ease-out)}
.gm-trivia-crack .tc-kick{display:inline-block;margin:0 0 8px;padding:4px 12px;border-radius:999px;background:#efe9ff;color:#6a2cd0;font:900 11px var(--sans);letter-spacing:.1em;text-transform:uppercase}
.gm-trivia-crack .tc-big{margin:0 0 10px;font:900 clamp(28px,5vw,40px)/1.05 var(--sans);letter-spacing:-.035em}
.gm-trivia-crack .tc-p{margin:0 auto 12px;max-width:34em;font-size:14px;font-weight:600;line-height:1.55;color:#4a4863}
.gm-trivia-crack .tc-sec{margin:14px 0 6px;font:900 11px var(--sans);letter-spacing:.1em;text-transform:uppercase;color:#7b7f95}
.gm-trivia-crack .tc-seg{display:inline-flex;gap:2px;padding:4px;border-radius:999px;background:#eceaf5;flex-wrap:wrap;justify-content:center}
.gm-trivia-crack .tc-seg button{height:32px;padding:0 16px;border:0;border-radius:999px;background:none;font:800 13px var(--sans);color:#6b6785;cursor:pointer;touch-action:manipulation;white-space:nowrap}
.gm-trivia-crack .tc-seg button[aria-pressed="true"]{background:#fff;color:#6a2cd0;box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(31,29,43,.4)}
.gm-trivia-crack .tc-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.gm-trivia-crack .tc-bb{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 22px;border-radius:999px;border:2px solid #6a2cd0;background:#6a2cd0;color:#fff;font:800 15px var(--sans);cursor:pointer;touch-action:manipulation;transition:transform .12s,background .12s}
.gm-trivia-crack .tc-bb:hover{background:#5520b0;border-color:#5520b0;transform:translateY(-2px)}
.gm-trivia-crack .tc-bb.ghost{background:#fff;color:#1f1d2b;border-color:#d4d2e2}
.gm-trivia-crack .tc-bb.ghost:hover{border-color:#8a889b;background:#fff}
.gm-trivia-crack .tc-bb.ora{background:#ff8a1f;border-color:#ff8a1f}
.gm-trivia-crack .tc-bb.ora:hover{background:#e87510;border-color:#e87510}
.gm-trivia-crack .tc-bb.big{height:54px;padding:0 30px;font-size:17px}
.gm-trivia-crack .tc-bb.sm{height:36px;padding:0 14px;font-size:13px}
.gm-trivia-crack .tc-rules{display:grid;gap:6px;margin:6px 0 0;padding:0;list-style:none;text-align:left;font-size:13px;font-weight:600;line-height:1.45;color:#4a4863}
.gm-trivia-crack .tc-rules li{display:flex;gap:8px;align-items:flex-start}
.gm-trivia-crack .tc-rules svg{flex:none;width:18px;height:18px;margin-top:1px;color:#6a2cd0}
.gm-trivia-crack .tc-ovs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 10px}
.gm-trivia-crack .tc-ovp{padding:10px 8px;border-radius:14px;background:#f3f2f9}
.gm-trivia-crack .tc-ovp.w{background:#fff3cf;box-shadow:0 0 0 2px #ffd166}
.gm-trivia-crack .tc-ovp b{display:block;margin-bottom:4px;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-trivia-crack .tc-ovp .tc-crs{justify-content:center}
.gm-trivia-crack .tc-ovp span{display:block;margin-top:4px;font:700 12px var(--sans);color:#6b6785}
.gm-trivia-crack .tc-note{margin:10px 0 0;font-size:12px;font-weight:700;color:#7b7f95}
@media (max-width:640px){
.gm-trivia-crack{gap:8px}
.gm-trivia-crack .tc-top{grid-template-columns:1fr 1fr}
.gm-trivia-crack .tc-vs{grid-column:1/-1;grid-row:1;flex-direction:row;gap:10px;min-width:0}
.gm-trivia-crack .tc-pl,.gm-trivia-crack .tc-pl.r{flex-direction:column;align-items:flex-start;text-align:left;padding:8px}
.gm-trivia-crack .tc-pl.r .tc-crs,.gm-trivia-crack .tc-pl.r .tc-mt{justify-content:flex-start}
.gm-trivia-crack .tc-av{display:none}
.gm-trivia-crack .tc-cr{width:19px;height:19px}
.gm-trivia-crack .tc-crs{gap:2px}
.gm-trivia-crack .tc-pi{min-width:0;max-width:100%}
.gm-trivia-crack .tc-stage{min-height:380px}
.gm-trivia-crack .tc-opts{grid-template-columns:1fr}
.gm-trivia-crack .tc-o{min-height:46px}
.gm-trivia-crack .tc-qb{padding:12px}
.gm-trivia-crack .tc-pg{grid-template-columns:repeat(2,1fr)}
.gm-trivia-crack .tc-pu span{display:none}
.gm-trivia-crack .tc-box{padding:18px 14px 16px}
}
@media (pointer:fine){.gm-trivia-crack .tc-pu kbd{display:inline-block}}`;

  Ameplay.register({
    id: 'trivia-crack',
    title: 'Trivia Crack',
    category: 'Quiz',
    tint: '#6a2cd0',
    blurb: 'Spin the wheel, answer questions in six categories and collect all the character crowns. Land three right answers in a row for a crown spin, challenge your rival to a duel and play bomb, double chance, extra time and skip power-ups. Solo against the CPU or 1v1 online.',
    help: '<kbd>Space</kbd> spin · <kbd>1</kbd>-<kbd>4</kbd> or <kbd>A</kbd>-<kbd>D</kbd> answer · <kbd>Q</kbd> bomb <kbd>W</kbd> double chance <kbd>E</kbd> extra time <kbd>R</kbd> skip',
    better: 'high',
    format: v => v + ' pts',
    width: 940,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="34" r="22"/><path d="M32 34V12M32 34l19-11M32 34l19 11M32 34L13 45M32 34L13 23"/><path d="M24 6l4 5 4-7 4 7 4-5-1 8H25z" fill="currentColor" stroke="none"/></svg>',
    css: tcCss,
    mount(root, api) {
      const saved = api.load() || {};
      const cfg = { diff: [0, 1, 2, 3].includes(saved.diff) ? saved.diff : 1, target: [3, 4, 6].includes(saved.target) ? saved.target : 6, best: +saved.best || 0 };
      const persist = () => api.save({ diff: cfg.diff, target: cfg.target, best: cfg.best });
      const DN = ['Easy', 'Medium', 'Hard', 'Hardest'];
      root.innerHTML = `<div class="tc-top"><div class="tc-pl"></div><div class="tc-vs"><b class="tc-turn"></b><small class="tc-goal"></small></div><div class="tc-pl r"></div></div>
<div class="tc-stage"><div class="tc-wheel" hidden><div class="tc-wcv"><button type="button" class="tc-spin" aria-label="Spin the wheel">SPIN</button></div><p class="tc-say"></p></div><div class="tc-pick" hidden></div><div class="tc-q" hidden></div><div class="tc-cl" hidden></div></div>
<div class="tc-bar"><span class="tc-hint">Spin, answer, collect crowns</span><button type="button" class="tc-btn tc-quit">Quit match</button></div>
<div class="tc-net" hidden>Online</div><div class="tc-hold" hidden>Opponent reconnecting...</div>
<div class="tc-pane" hidden></div>`;
      const $ = s => root.querySelector(s);
      const plEls = [...root.querySelectorAll('.tc-pl')], turnEl = $('.tc-turn'), goalEl = $('.tc-goal'), wheelBox = $('.tc-wheel'), wcv = $('.tc-wcv'), spinBtn = $('.tc-spin'), sayEl = $('.tc-say');
      const pickBox = $('.tc-pick'), qBox = $('.tc-q'), celBox = $('.tc-cl'), pane = $('.tc-pane'), netEl = $('.tc-net'), holdEl = $('.tc-hold'), hintEl = $('.tc-hint');
      const wc = api.canvas(400, 420, wcv);
      wcv.prepend(wc.canvas);
      const wg = wc.ctx;
      const icP = TC.map(c => new Path2D(c.ic)), crP = new Path2D(TC_CROWN);
      let G = null, V = null, mode = 'solo', role = 'local', tok = 0, hooked = false, lastSeq = -1, lastStep = 0, lastEv = 0, lastGain = 0, rtAt = 0, paneFn = null, overShown = false, lastSec = -1, lastQkey = '';
      const W = { a: -Math.PI / 2, a0: 0, a1: 0, n: 0, t0: 0, idx: -99, flick: 0 };
      const SK = 'gameplay:tcsave';
      const guest = () => role === 'guest';

      const showPane = (html, fn) => { pane.innerHTML = html; pane.hidden = false; root.classList.toggle('tc-menu', !V); paneFn = fn || null; pane.scrollTop = 0; };
      const hidePane = () => { pane.hidden = true; root.classList.remove('tc-menu'); paneFn = null; pane.innerHTML = ''; };
      tap(pane, '[data-a]', b => { if (paneFn) paneFn(b.dataset.a, b); });

      const send = a => {
        if (!V) return;
        if (guest()) api.net.send({ t: 'a', a });
        else if (G) { act(G, 0, a); flush(); }
      };
      const tmNow = now => guest() || !G ? (V.hold ? V.tm : V.tm - (now - rtAt)) : G.tm;
      const fmt = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

      const plHtml = (si, k) => {
        const s = V.S[si], mine = si === V.you, on = V.turn === si;
        const pips = [0, 1, 2].map(i => `<i class="tc-pip${on && V.cn || i < s.st % 3 ? ' on' : ''}"></i>`).join('');
        const pus = TC_PU.map((p, i) => `<span class="tc-pc${s.pu[i] ? '' : ' z'}" title="${p.n}"><svg viewBox="0 0 24 24" fill="none">${p.svg}</svg>${s.pu[i]}</span>`).join('');
        return `<div class="tc-av" style="background:${mine ? '#7c4dff' : '#ff8a3d'}">${esc((s.n.trim()[0] || '?').toUpperCase())}</div><div class="tc-pi"><b>${esc(s.n)}${mine ? ' (you)' : ''}</b><div class="tc-crs">${TC.map((c, i) => `<i class="tc-cr ${s.cr[i] ? 'on' : 'off'}" title="${c.who} - ${c.n}">${chrSvg(i)}</i>`).join('')}</div><div class="tc-mt"><span class="tc-pips" title="Right answers in a row">${pips}</span>${on && V.cn ? '<span class="tc-cn">Crown spin!</span>' : ''}${pus}</div></div>`;
      };

      const optHtml = () => {
        const q = V.q, c = TC[q.c], rev = q.rev >= 0, duel = V.ph === 'duel' || V.ph === 'drev', mine = V.turn === V.you;
        const myAns = duel ? V.da[V.you] : null;
        return q.o.map((t, i) => {
          let cl = 'tc-o', tags = '';
          const gone = q.rm.includes(i), tried = q.tr.includes(i);
          if (gone) cl += ' gone';
          if (tried) cl += ' tried';
          if (rev) { cl += i === q.a ? ' ok' : (!duel && i === q.pk) || (duel && V.da.includes(i)) ? ' bad' : ' dim'; }
          else if (duel && myAns === i) cl += ' mine';
          if (duel && rev) V.da.forEach((x, s) => { if (x === i) tags += `<em>${s === V.you ? 'You' : 'Opp'}</em>`; });
          const dis = gone || tried || rev || (duel ? myAns !== null : !mine);
          return `<button type="button" class="${cl}" data-i="${i}" style="--c:${c.col}"${dis ? ' disabled' : ''}><kbd>${'ABCD'[i]}</kbd><span>${esc(t)}</span>${tags}</button>`;
        }).join('');
      };

      function qHtml() {
        const q = V.q, c = TC[q.c], rev = q.rev >= 0, duel = V.ph === 'duel' || V.ph === 'drev', mine = V.turn === V.you, me = V.S[V.you], op = V.S[1 - V.you];
        let tag = q.m === 'c' ? 'Crown question' : 'Question';
        let top = '';
        if (duel) {
          const d = V.du, cur = V.ph === 'drev' ? d.n : d.n + 1;
          tag = 'Duel - round ' + cur;
          top = `<div class="tc-ds"><b>${esc(me.n)}</b><span>${d.sc[V.you]} - ${d.sc[1 - V.you]}</span><b>${esc(op.n)}</b></div>`;
        }
        let foot;
        if (rev && !duel) foot = `<span class="tc-res ${q.ok ? 'ok' : 'bad'}">${q.ok ? 'Correct!' : q.pk < 0 ? 'Time is up!' : 'Not quite'}</span>`;
        else if (rev) foot = `<span class="tc-res ${V.da[V.you] === q.a ? 'ok' : 'bad'}">${V.da[V.you] === q.a ? 'You got it!' : V.da[V.you] < 0 ? 'Too slow' : 'Missed it'}</span>`;
        else if (duel) foot = `<span class="tc-wait">${V.da[V.you] !== null ? 'Answer locked. Waiting for ' + esc(op.n) + '...' : 'Both players answer the same question. Be fast and right.'}</span>`;
        else if (mine) foot = TC_PU.map((p, i) => `<button type="button" class="tc-pu${q.pp && q.pp.includes(i) || (i === 1 && q.dbl) ? ' armed' : ''}" data-k="${i}" style="--c:${c.col}" title="${p.d}"${!me.pu[i] || (q.pp && q.pp.includes(i)) || (i === 0 && q.rm.length) || (i === 1 && q.dbl) ? ' disabled' : ''}><svg viewBox="0 0 24 24" fill="none">${p.svg}</svg><span>${p.n}</span><b>${me.pu[i]}</b><kbd>${p.k.toUpperCase()}</kbd></button>`).join('');
        else foot = `<span class="tc-wait">${esc(op.n)} is thinking...</span>`;
        return `<div class="tc-qh" style="background:${c.col}">${svgI(c.ic)}<b>${c.n}</b><span class="tc-tag">${tag}</span><span class="tc-tm"></span></div><div class="tc-tb" style="--c:${c.col}"><i></i></div><div class="tc-qb">${top}<p class="tc-qt">${esc(q.t)}</p><div class="tc-opts">${optHtml()}</div><div class="tc-qf">${foot}</div></div>`;
      }

      function pickHtml() {
        const me = V.S[V.you], op = V.S[1 - V.you], mine = V.turn === V.you;
        return `<p class="tc-ph">${mine ? 'Crown slice! Pick a character to win' : esc(V.S[V.turn].n) + ' landed on the crown slice'}</p><div class="tc-pg">${TC.map((c, i) => {
          const own = me.cr[i], opp = op.cr[i];
          let acts = '';
          if (own) acts = '<span class="tc-pbd">You hold it</span>';
          else if (mine) acts = `<button type="button" class="tc-pb" data-c="${i}">Win the crown</button>${opp ? `<button type="button" class="tc-pb duel" data-c="${i}" data-d="1">Challenge to a duel</button>` : ''}`;
          else if (opp) acts = '<span class="tc-pbd">Rival holds it</span>';
          return `<div class="tc-pt${own ? ' own' : ''}" style="--c:${c.col}"><i class="tc-pa">${chrSvg(i)}</i><b>${c.who}</b><small>${c.n}</small>${acts}</div>`;
        }).join('')}</div>`;
      }

      function celHtml() {
        const c = V.cel, ch = TC[c.c], nm = c.s === V.you ? 'You' : esc(V.S[c.s].n), loser = esc(V.S[1 - c.s].n);
        const mineC = c.s === V.you;
        if (c.k === 'def') return `<span class="big">${chrSvg(c.c)}</span><h3>${nm === 'You' ? 'You defended' : nm + ' defended'} ${ch.who}!</h3><p>${ch.n} crown stays put. The challenger loses the turn.</p>`;
        return `<span class="big">${chrSvg(c.c)}</span><h3>${mineC ? 'You won' : nm + ' won'} ${ch.who}!</h3><p>${c.k === 'steal' ? (mineC ? 'You stole the ' + ch.n + ' crown from ' + loser + '.' : 'The ' + ch.n + ' crown was stolen from you.') : 'The ' + ch.n + ' crown is ' + (mineC ? 'yours.' : 'theirs.')}</p>`;
      }

      function render() {
        if (!V) return;
        const ph = V.ph, mine = V.turn === V.you;
        plEls[0].innerHTML = plHtml(V.you); plEls[1].innerHTML = plHtml(1 - V.you);
        plEls[0].classList.toggle('on', V.turn === V.you && ph !== 'over'); plEls[1].classList.toggle('on', V.turn !== V.you && ph !== 'over');
        turnEl.textContent = ph === 'over' ? 'Game over' : ph === 'duel' || ph === 'drev' ? 'Duel!' : mine ? 'Your turn' : V.S[V.turn].n + "'s turn";
        goalEl.textContent = 'First to ' + V.cfg.target + ' crowns';
        holdEl.hidden = !V.hold;
        const wv = ph === 'spin' || ph === 'spinning';
        wheelBox.hidden = !wv; pickBox.hidden = ph !== 'crown';
        const qv = ph === 'ask' || ph === 'rev' || ph === 'duel' || ph === 'drev';
        qBox.hidden = !qv; celBox.hidden = ph !== 'cel';
        if (wv) {
          spinBtn.disabled = !(ph === 'spin' && mine);
          spinBtn.classList.toggle('pulse', ph === 'spin' && mine);
          spinBtn.style.visibility = ph === 'spinning' ? 'hidden' : '';
          const nm = V.S[V.turn].n;
          sayEl.textContent = ph === 'spin' ? (mine ? (V.cn ? 'Crown spin! Spin to land on the crown' : 'Your turn - spin the wheel!') : nm + ' is about to spin...') : '';
        }
        if (ph === 'crown') pickBox.innerHTML = pickHtml();
        if (qv) { qBox.innerHTML = qHtml(); lastSec = -1; }
        if (ph === 'cel') { celBox.className = 'tc-cl' + (V.cel.k === 'def' ? ' def' : ''); celBox.style.setProperty('--c', TC[V.cel.c].col); celBox.innerHTML = celHtml(); }
        hintEl.textContent = hintFor();
        if (ph === 'over' && !overShown) { overShown = true; showOver(); }
      }
      const hintFor = () => {
        const ph = V.ph, mine = V.turn === V.you;
        if (ph === 'spin') return mine ? 'Press Space or tap SPIN' : 'Waiting for the other player';
        if (ph === 'ask') return mine ? 'Answer with 1-4 or A-D. Use a power-up if you are stuck' : 'Waiting for the answer';
        if (ph === 'crown') return mine ? 'Win a crown, or challenge your rival for one they hold' : 'Waiting for the pick';
        return 'Three right in a row earns a crown spin';
      };

      function showOver() {
        try { sessionStorage.removeItem(SK); } catch (e) {}
        const w = V.win, you = w === V.you, S = V.S;
        let pts = 0, nb = false;
        if (mode === 'solo') {
          pts = S[V.you].r * 10 + S[V.you].cr.reduce((a, b) => a + b, 0) * 50 + (you ? 200 + V.cfg.diff * 100 : 0);
          api.score(pts);
          if (pts > cfg.best) { cfg.best = pts; persist(); nb = true; }
          api.submit(pts);
        }
        if (you) { fanfare(api); confetti(root, api); } else sadTone(api);
        const card = si => { const s = S[si], tot = s.r + s.w; return `<div class="tc-ovp${w === si ? ' w' : ''}"><b>${esc(s.n)}${si === V.you ? ' (you)' : ''}</b><div class="tc-crs">${TC.map((c, i) => `<i class="tc-cr ${s.cr[i] ? 'on' : 'off'}">${chrSvg(i)}</i>`).join('')}</div><span>${s.cr.reduce((a, b) => a + b, 0)} crowns - ${s.r}/${tot} right</span></div>`; };
        let btns;
        if (mode === 'solo') btns = '<button class="tc-bb ora" data-a="again">Play again</button><button class="tc-bb ghost" data-a="menu">Menu</button>';
        else if (role === 'host') btns = '<button class="tc-bb ora" data-a="rematch">Rematch</button><button class="tc-bb ghost" data-a="leave">Leave</button>';
        else btns = '<button class="tc-bb ghost" data-a="leave">Leave</button>';
        showPane(`<div class="tc-box"><p class="tc-kick">${mode === 'solo' ? 'vs CPU ' + DN[V.cfg.diff] : 'Online 1v1'}${nb ? ' - New best!' : ''}</p><h3 class="tc-big">${you ? 'You win!' : esc(S[w].n) + ' wins'}</h3><p class="tc-p">${you ? 'All those crowns look great on you.' : 'So close. One more match?'}</p><div class="tc-ovs">${card(V.you)}${card(1 - V.you)}</div>${mode === 'solo' ? `<p class="tc-note">${pts} points - your best ${cfg.best}</p>` : ''}<div class="tc-btns">${btns}</div>${mode !== 'solo' && role === 'guest' ? '<p class="tc-note">Waiting for the host to start a rematch...</p>' : ''}</div>`, a => {
          if (a === 'again') startSolo();
          else if (a === 'menu') { quit(); showMenu(); }
          else if (a === 'rematch') startOnline();
          else if (a === 'leave') leaveOnline();
        });
      }

      function evs() {
        const e = V.ev;
        if (V.gain && V.gain.id !== lastGain) { if (V.gain.s === V.you) api.toast('+1 ' + TC_PU[V.gain.k].n); lastGain = V.gain.id; }
        if (!e || e.id === lastEv) return;
        lastEv = e.id;
        const mineE = e.s === V.you;
        if (e.k === 'right') { [523, 659, 784].forEach((f, i) => tone(api, f, .16, 'triangle', .06, 0, i * .07)); }
        else if (e.k === 'wrong') { tone(api, 196, .35, 'sawtooth', .05, 140); }
        else if (e.k === 'drev') { const ok = V.da[V.you] === V.q.a; if (ok) [523, 659, 784].forEach((f, i) => tone(api, f, .16, 'triangle', .06, 0, i * .07)); else tone(api, 196, .35, 'sawtooth', .05, 140); }
        else if (e.k === 'crown') { fanfare(api); if (mineE) confetti(root, api, 90); }
        else if (e.k === 'def') { tone(api, 330, .25, 'triangle', .06); tone(api, 494, .3, 'triangle', .06, 0, .12); }
        else if (e.k === 'streak') { [659, 880, 1175].forEach((f, i) => tone(api, f, .18, 'triangle', .06, 0, i * .08)); if (mineE) api.toast('Three in a row! Crown spin next'); }
        else if (e.k === 'pu' || e.k === 'dbl') tone(api, 880, .12, 'square', .035, 1320);
        else if (e.k === 'landc') [784, 988, 1319].forEach((f, i) => tone(api, f, .2, 'triangle', .06, 0, i * .09));
        else if (e.k === 'turn') tone(api, 392, .12, 'sine', .04);
        else if (e.k === 'spin') tone(api, 200, .4, 'sine', .04, 600);
      }

      function gotView() {
        if (V.ph !== 'over') overShown = false;
        if (mode === 'solo' && V.S) api.score(V.S[V.you].r * 10 + V.S[V.you].cr.reduce((a, b) => a + b, 0) * 50);
        if (!pane.hidden && paneFn === waitFn && V.ph !== 'over') hidePane();
        evs();
        render();
      }
      const waitFn = a => { if (a === 'leave') leaveOnline(); };

      function flush() {
        if (!G || G.seq === lastSeq) return;
        lastSeq = G.seq;
        V = mkView(G, 0); rtAt = performance.now();
        if (mode === 'online' && role === 'host') { api.net.send({ t: 's', v: mkView(G, 1) }); saveHost(); }
        gotView();
      }
      function saveHost() {
        try { if (G && G.ph !== 'over') sessionStorage.setItem(SK, JSON.stringify({ code: api.net.code, at: Date.now(), G })); } catch (e) {}
      }

      function newGameUI() { V = null; lastSeq = -1; lastEv = 0; lastGain = 0; overShown = false; W.n = 0; hidePane(); }
      function quit() { G = null; V = null; lastSeq = -1; qBox.hidden = true; celBox.hidden = true; pickBox.hidden = true; wheelBox.hidden = true; plEls.forEach(p => { p.innerHTML = ''; }); }

      function startSolo() {
        tok++; mode = 'solo'; role = 'local';
        newGameUI(); netEl.hidden = true;
        G = mkGame({ names: [myName(), 'CPU ' + DN[cfg.diff]], bots: [false, true], target: cfg.target, diff: cfg.diff });
        lastStep = performance.now();
        api.score(0);
        flush();
      }

      function showMenu() {
        quit(); mode = 'solo'; role = 'local'; netEl.hidden = true; holdEl.hidden = true;
        const seg = (k, items, cur) => `<div class="tc-seg">${items.map(([v, t]) => `<button type="button" data-a="${k}" data-v="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
        showPane(`<div class="tc-box"><p class="tc-kick">Quiz showdown</p><h3 class="tc-big">Trivia Crack</h3>
<ul class="tc-rules"><li>${svgI(TC_CROWN)}<span>Spin the wheel and answer a question from the category it lands on. Keep going while you are right.</span></li><li>${svgI(TC[4].ic)}<span>Three right in a row gives a crown spin. On the crown slice you pick a character to win, or challenge a rival to a duel for one they hold.</span></li><li>${svgI(TC[1].ic)}<span>Bomb, double chance, extra time and skip power-ups help on tough questions.</span></li></ul>
<p class="tc-sec">CPU level</p>${seg('diff', [[0, 'Easy'], [1, 'Medium'], [2, 'Hard'], [3, 'Hardest']], cfg.diff)}
<p class="tc-sec">Crowns to win</p>${seg('target', [[3, '3'], [4, '4'], [6, 'All 6']], cfg.target)}
<div class="tc-btns"><button class="tc-bb ora big" data-a="go">Play vs CPU</button></div><div class="tc-btns"><button class="tc-bb ghost" data-a="online">Play online (1v1)</button></div><p class="tc-note">${cfg.best ? 'Best score ' + cfg.best + ' pts · ' : ''}${TCQ.reduce((a, b) => a + b.length, 0)} questions</p></div>`, (a, b) => {
          if (a === 'go') { startSolo(); }
          else if (a === 'online') startOnline();
          else { cfg[a] = +b.dataset.v; persist(); showMenu(); }
        });
      }

      tap(root.querySelector('.tc-bar'), '.tc-quit', () => { if (mode === 'online') leaveOnline(); else { quit(); showMenu(); } });
      tap(spinBtn.parentElement, '.tc-spin', () => { if (V && V.ph === 'spin' && V.turn === V.you) send({ t: 'spin' }); }, false);
      tap(qBox, '.tc-o', b => { if (V && V.q) send({ t: 'ans', i: +b.dataset.i }); });
      tap(qBox, '.tc-pu', b => { if (V && V.ph === 'ask') send({ t: 'pu', k: +b.dataset.k }); });
      tap(pickBox, '.tc-pb', b => { if (V && V.ph === 'crown' && V.turn === V.you) send({ t: 'pick', c: +b.dataset.c, d: !!b.dataset.d }); });
      api.on(window, 'keydown', e => {
        if (!V || !pane.hidden || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        const k = (e.key || '').toLowerCase(), mine = V.turn === V.you;
        if ((k === ' ' || k === 'enter') && V.ph === 'spin' && mine) { e.preventDefault(); send({ t: 'spin' }); return; }
        if (V.ph === 'ask' || V.ph === 'duel') {
          const i = '1234'.includes(k) && k ? +k - 1 : 'abcd'.includes(k) && k ? 'abcd'.indexOf(k) : -1;
          if (k.length === 1 && i >= 0) { e.preventDefault(); send({ t: 'ans', i }); return; }
          const p = TC_PU.findIndex(x => x.k === k);
          if (p >= 0 && V.ph === 'ask' && mine) { e.preventDefault(); send({ t: 'pu', k: p }); }
        }
      });

      function drawWheel(now) {
        const g = wg, cx = 200, cy = 212, R = 168, t = now / 1000;
        g.clearRect(0, 0, 400, 420);
        g.save();
        g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
        g.fillStyle = '#2a1170'; g.beginPath(); g.arc(cx, cy, R + 20, 0, TAU); g.fill();
        g.restore();
        const g1 = g.createLinearGradient(0, cy - R, 0, cy + R); g1.addColorStop(0, '#5a2fd0'); g1.addColorStop(1, '#2a1170');
        g.fillStyle = g1; g.beginPath(); g.arc(cx, cy, R + 20, 0, TAU); g.fill();
        g.lineWidth = 3; g.strokeStyle = '#ffd166'; g.beginPath(); g.arc(cx, cy, R + 20, 0, TAU); g.stroke();
        const lit = V && V.ph === 'spinning' ? t * 14 : t * 2;
        for (let i = 0; i < 21; i++) {
          const a = i / 21 * TAU, on = (Math.floor(lit) + i) % 2 === 0;
          g.fillStyle = on ? '#fff3b0' : '#ffb020'; g.globalAlpha = on ? 1 : .55;
          g.beginPath(); g.arc(cx + Math.cos(a) * (R + 10), cy + Math.sin(a) * (R + 10), 3.2, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
        const landed = V && V.ph === 'spinning' && V.sp && (now - W.t0) >= SPIN_MS, hl = landed ? V.sp.sl : -1;
        for (let i = 0; i < 7; i++) {
          const a0 = W.a + i * SLICE;
          g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a0 + SLICE); g.closePath();
          g.fillStyle = i < 6 ? TC[i].col : '#7c3aed'; g.fill();
          g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
          g.save(); g.translate(cx, cy); g.rotate(a0 + SLICE / 2); g.translate(R * .66, 0); g.rotate(Math.PI / 2);
          const sz = 50; g.translate(-sz / 2, -sz / 2); g.scale(sz / 24, sz / 24);
          g.fillStyle = i < 6 ? '#fff' : '#ffd166';
          g.fill(i < 6 ? icP[i] : crP, 'evenodd');
          g.restore();
          if (hl >= 0) {
            g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a0, a0 + SLICE); g.closePath();
            g.fillStyle = i === hl ? 'rgba(255,255,255,' + (.18 + .14 * Math.sin(t * 12)) + ')' : 'rgba(20,6,60,.45)'; g.fill();
          }
        }
        const rg = g.createRadialGradient(cx, cy, R * .1, cx, cy, R); rg.addColorStop(0, 'rgba(255,255,255,.28)'); rg.addColorStop(.7, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(0,0,0,.18)');
        g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, R * .27, 0, TAU); g.fill();
        g.save(); g.translate(cx, cy - R - 22); g.rotate(W.flick * -.5);
        g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6; g.shadowOffsetY = 3;
        g.fillStyle = '#ffd166'; g.strokeStyle = '#7a4a00'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(-15, -10); g.lineTo(15, -10); g.lineTo(0, 30); g.closePath(); g.fill(); g.stroke();
        g.restore();
      }

      function wheelStep(now) {
        if (!V || !V.sp) return;
        const sp = V.sp, target = -Math.PI / 2 - (sp.sl + .5 + sp.j) * SLICE;
        if (W.n !== sp.n) {
          W.n = sp.n; W.a0 = ((W.a % TAU) + TAU) % TAU;
          W.a1 = W.a0 + 5 * TAU + ((((target - W.a0) % TAU) + TAU) % TAU);
          const el = V.ph === 'spinning' ? SPIN_MS + LAND_MS - tmNow(now) : SPIN_MS + LAND_MS;
          W.t0 = now - el;
        }
        if (V.ph === 'spinning') {
          const x = clamp((now - W.t0) / SPIN_MS, 0, 1);
          W.a = W.a0 + (W.a1 - W.a0) * (1 - Math.pow(1 - x, 3.8));
        } else W.a = W.a1;
        const idx = Math.floor((-Math.PI / 2 - W.a) / SLICE);
        if (idx !== W.idx) { if (W.idx !== -99 && V.ph === 'spinning') { W.flick = 1; tone(api, 700 + rnd(80), .04, 'square', .02); } W.idx = idx; }
        W.flick = Math.max(0, W.flick - .09);
      }

      function uiFrame(now) {
        if (!V) return;
        if (V.ph === 'spin' || V.ph === 'spinning') { wheelStep(now); drawWheel(now); }
        if (V.ph === 'ask' || V.ph === 'duel') {
          const left = tmNow(now), tmEl = qBox.querySelector('.tc-tm'), bar = qBox.querySelector('.tc-tb i');
          if (tmEl) {
            tmEl.textContent = fmt(left); tmEl.classList.toggle('low', left < 5000);
            bar.style.transform = 'scaleX(' + clamp(left / Math.max(1, V.tmax), 0, 1).toFixed(4) + ')'; bar.classList.toggle('low', left < 5000);
            const sec = Math.ceil(left / 1000);
            if (sec !== lastSec) { lastSec = sec; if (sec <= 5 && sec > 0 && (V.ph === 'duel' || V.turn === V.you)) tone(api, 880, .06, 'square', .03); }
          }
        }
      }

      function step() {
        if (!G || (mode !== 'solo' && role !== 'host')) return;
        const now = performance.now();
        let d = Math.min(now - lastStep, mode === 'solo' ? 100 : 120000);
        lastStep = now;
        while (d > 0 && G) { const x = Math.min(d, 1000); tick(G, x); d -= x; }
        flush();
      }
      api.loop(() => { step(); if (V) uiFrame(performance.now()); });

      function onData(d) {
        if (!d || !d.t || !api.alive || mode !== 'online') return;
        if (api.net.role === 'host') {
          if (d.t === 'a' && G && role === 'host') { act(G, 1, d.a); flush(); }
          else if (d.t === 'sync' && G && role === 'host') api.net.send({ t: 's', v: mkView(G, 1) });
          return;
        }
        if (d.t === 's' && d.v && d.v.S) { role = 'guest'; V = d.v; rtAt = performance.now(); gotView(); }
      }
      function hookNet() {
        if (hooked) return;
        hooked = true;
        api.net.on('data', onData);
        api.net.on('leave', () => {
          if (mode !== 'online' || role !== 'host' || !G || G.ph === 'over') return;
          G.hold = true; bump(G); flush();
          showPane(`<div class="tc-box"><p class="tc-kick">Online</p><h3 class="tc-big">Opponent left</h3><p class="tc-p">Your rival left the match. Carry on against the CPU from the same position, or go back to the lobby.</p><div class="tc-btns"><button class="tc-bb ora" data-a="cpu">Continue vs CPU</button><button class="tc-bb ghost" data-a="lobby">Back to lobby</button></div></div>`, a => {
            if (a === 'cpu') {
              G.S[1].bot = true; G.S[1].n = 'CPU ' + DN[cfg.diff]; G.hold = false; bump(G);
              try { sessionStorage.removeItem(SK); } catch (e) {}
              api.net.close(); mode = 'solo'; role = 'local'; netEl.hidden = true; lastStep = performance.now(); hidePane(); flush();
            } else startOnline();
          });
        });
        api.net.on('rejoin', () => {
          if (mode !== 'online' || role !== 'host' || !G) return;
          if (paneFn && pane.innerHTML.includes('Opponent left')) hidePane();
          G.hold = false; bump(G); lastSeq = -1; flush();
        });
        api.net.on('lobby', () => { if (mode === 'online' && role === 'guest') startOnline(); });
        api.net.on('close', reason => {
          if (mode !== 'online' || role === 'local') return;
          tok++; role = 'local'; sadTone(api);
          const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
          const t = reason === 'kicked' ? 'The host removed you from the party.' : reason === 'host-left' ? 'The host ended the party.' : 'The connection to the host was lost.';
          showPane(`<div class="tc-box"><p class="tc-kick">Online</p><h3 class="tc-big">${h}</h3><p class="tc-p">${t}</p><div class="tc-btns"><button class="tc-bb" data-a="room">Online lobby</button><button class="tc-bb ghost" data-a="solo">Menu</button></div></div>`, a => {
            if (a === 'room') startOnline(); else { api.net.close(); quit(); mode = 'solo'; showMenu(); }
          });
        });
        api.interval(() => {
          if (mode !== 'online') return;
          const on = api.net.connected;
          netEl.hidden = false; netEl.classList.toggle('bad', !on);
          netEl.textContent = !on ? 'Reconnecting...' : role === 'host' ? 'Online - hosting' : 'Online' + (api.net.rtt ? ' - ' + api.net.rtt + ' ms' : '');
          if (role === 'host' && G) {
            const g = api.net.players.find(p => !p.host), h = !!(g && g.away);
            if (h !== G.hold && G.ph !== 'over') { G.hold = h; bump(G); }
            step();
          }
        }, 300);
      }
      function leaveOnline() {
        try { sessionStorage.removeItem(SK); } catch (e) {}
        tok++; mode = 'solo'; role = 'local';
        api.net.close(); quit(); showMenu();
      }

      async function startOnline() {
        tok++; const my = tok;
        hookNet();
        quit(); hidePane();
        mode = 'online'; role = null; netEl.hidden = true;
        const r = await api.net.room({ title: 'Trivia Crack', sizes: [2], defaultSize: 2, min: 2, max: 2, bots: false });
        if (!api.alive || my !== tok) return;
        if (!r) { mode = 'solo'; role = 'local'; return showMenu(); }
        role = r.role;
        if (r.role === 'host') {
          let sv = null;
          try { const x = JSON.parse(sessionStorage.getItem(SK) || 'null'); if (x && x.code === api.net.code && Date.now() - x.at < 432e5 && x.G && x.G.S) sv = x; } catch (e) {}
          const names = [r.players[0].name, r.players[1] ? r.players[1].name : 'Player 2'];
          const begin = resume => {
            newGameUI(); lastStep = performance.now();
            if (resume) { G = sv.G; G.S[0].n = names[0]; G.S[1].n = names[1]; G.S[1].bot = false; G.hold = false; bump(G); }
            else G = mkGame({ names, bots: [false, false], target: cfg.target, diff: cfg.diff });
            lastSeq = -1; flush();
          };
          if (sv) {
            showPane(`<div class="tc-box"><p class="tc-kick">Online</p><h3 class="tc-big">Match saved</h3><p class="tc-p">Your last online match is still here. Resume it where you stopped, or start a new one.</p><div class="tc-btns"><button class="tc-bb ora big" data-a="resume">Resume game</button><button class="tc-bb ghost" data-a="new">New match</button></div></div>`, a => { hidePane(); begin(a === 'resume'); });
          } else begin(false);
        } else {
          if (!V) {
            newGameUI();
            showPane('<div class="tc-box"><p class="tc-kick">Online</p><h3 class="tc-big">Connected!</h3><p class="tc-p">The match starts in a moment. Get ready to spin.</p><div class="tc-btns"><button class="tc-bb ghost sm" data-a="leave">Leave</button></div></div>', waitFn);
          }
          const ask = n => api.timeout(() => {
            if (my !== tok || role !== 'guest' || V) return;
            api.net.send({ t: 'sync' });
            if (n < 20) ask(n + 1);
          }, n ? 3000 : 1200);
          ask(0);
        }
      }

      root._tc = { get G() { return G; }, get V() { return V; }, cfg, act: (s, a) => { if (G) { act(G, s, a); flush(); } }, tick: d => { if (G) { tick(G, d); flush(); } }, startSolo };
      if (api.net.invite) startOnline(); else showMenu();
    }
  });

  Ameplay.covers['trivia-crack'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="tcc-g" cx=".5" cy="0" r="1.1"><stop offset="0" stop-color="#7a3df0"/><stop offset=".6" stop-color="#4a1fb5"/><stop offset="1" stop-color="#2a1170"/></radialGradient></defs><rect width="400" height="300" fill="url(#tcc-g)"/><g transform="translate(200 160)"><circle r="108" fill="#2a1170" stroke="#ffd166" stroke-width="4"/><g stroke="#fff" stroke-width="4"><path d="M0 0L-0 -92A92 92 0 0 1 72 -57z" fill="#f97316"/><path d="M0 0L72 -57A92 92 0 0 1 90 20z" fill="#22c55e"/><path d="M0 0L90 20A92 92 0 0 1 40 83z" fill="#ef4444"/><path d="M0 0L40 83A92 92 0 0 1 -40 83z" fill="#ec4899"/><path d="M0 0L-40 83A92 92 0 0 1 -90 20z" fill="#3b82f6"/><path d="M0 0L-90 20A92 92 0 0 1 -72 -57z" fill="#eab308"/><path d="M0 0L-72 -57A92 92 0 0 1 0 -92z" fill="#7c3aed"/></g><circle r="26" fill="#fff"/><path d="M-14 8l-3-18 10 8 7-14 7 14 10-8-3 18z" fill="#ffb020"/><path d="M-14 -128l14 36 14-36z" fill="#ffd166" stroke="#7a4a00" stroke-width="4"/></g></svg>`;
})();
