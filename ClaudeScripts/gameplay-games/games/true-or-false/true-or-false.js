
(() => {
  'use strict';
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const TF_DATA = {
    Animals: [
      ['An octopus has three hearts.', 1, 'Two pump blood through the gills and one pumps it around the body.'],
      ['Bats are blind.', 0, 'Bats can see. Many also use echolocation to hunt in the dark.'],
      ['A group of crows is called a murder.', 1, 'It is the traditional collective noun for crows.'],
      ['Wild penguins live at the North Pole.', 0, 'Wild penguins live almost entirely in the Southern Hemisphere.'],
      ['Spiders are insects.', 0, 'Spiders are arachnids, with eight legs. Insects have six.'],
      ['Dolphins are mammals.', 1, 'They breathe air and feed their young on milk.'],
      ['Goldfish can only remember things for three seconds.', 0, 'Experiments show goldfish can remember things for months.'],
      ['The blue whale is the largest animal known to have ever lived.', 1, 'It is heavier than even the biggest dinosaurs.'],
      ['Koalas are a type of bear.', 0, 'Koalas are marsupials that carry their young in a pouch.'],
      ['Ostriches bury their heads in the sand when scared.', 0, 'A myth. They lower their heads to the ground to tend their nests.'],
      ['The cheetah is the fastest land animal.', 1, 'It can sprint at around 100 km/h in short bursts.'],
      ['Sharks are mammals.', 0, 'Sharks are fish. They breathe through gills.'],
      ['Butterflies can taste with their feet.', 1, 'Taste sensors on their feet help them find the right plants.'],
      ['Hummingbirds can fly backwards.', 1, 'Their figure-of-eight wingbeats let them hover and reverse.'],
      ['A starfish is a fish.', 0, 'Sea stars are echinoderms, related to sea urchins.'],
      ['Owls can turn their heads a full 360 degrees.', 0, 'Owls can turn their heads about 270 degrees.'],
      ['Camels store water in their humps.', 0, 'The humps store fat, which the camel can use for energy.'],
      ['A group of lions is called a herd.', 0, 'A group of lions is called a pride.'],
      ['Giraffes have the same number of neck bones as humans.', 1, 'Both have seven. A giraffe’s are just much longer.'],
      ['Polar bears have black skin.', 1, 'Under their see-through fur, the skin is black to soak up heat.'],
      ['Chameleons change colour mainly to blend into their background.', 0, 'They change colour mostly to signal mood and control temperature.'],
      ['Male seahorses carry the eggs until they hatch.', 1, 'The male has a brood pouch and gives birth to the young.'],
      ['Snakes have eyelids.', 0, 'Snakes have a clear scale over each eye instead of eyelids.'],
      ['Penguins are mammals.', 0, 'Penguins are flightless birds that “fly” underwater.'],
      ['Giant pandas eat mostly meat.', 0, 'Bamboo makes up about 99% of a giant panda’s diet.'],
      ['Crocodiles can stick their tongues out.', 0, 'A crocodile’s tongue is held in place by a membrane.'],
      ['Bats are the only mammals that can truly fly.', 1, 'Flying squirrels and similar animals can only glide.'],
      ['An ostrich’s eye is bigger than its brain.', 1, 'Each eye is about 5 cm across, larger than its brain.'],
      ['Dogs only see in black and white.', 0, 'Dogs see colour, mainly blues and yellows.'],
      ['Flamingos are pink because of what they eat.', 1, 'Pigments in the algae and shrimp they eat colour their feathers.'],
      ['The platypus is a mammal that lays eggs.', 1, 'It is one of the very few egg-laying mammals.'],
      ['A baby kangaroo is called a cub.', 0, 'A baby kangaroo is called a joey.'],
      ['Snails have teeth.', 1, 'They have thousands of tiny teeth on a ribbon called a radula.'],
      ['Horses can doze while standing up.', 1, 'Special locking joints let them rest on their feet.'],
      ['Electric eels are true eels.', 0, 'Electric eels are a kind of knifefish, not true eels.'],
      ['Rabbits are rodents.', 0, 'Rabbits are lagomorphs, a separate group from rodents.'],
      ['Hippos are closely related to whales.', 1, 'Whales and hippos share a common ancestor.'],
      ['A tiger’s skin is striped as well as its fur.', 1, 'The stripes show on the skin underneath the fur too.'],
      ['Adult insects have eight legs.', 0, 'Insects have six legs. Spiders, which are not insects, have eight.'],
      ['Sharks have skeletons made of bone.', 0, 'Their skeletons are made of cartilage, like your ears.'],
      ['Jellyfish have no brain.', 1, 'They have a simple net of nerves instead.'],
      ['A turtle can crawl out of its shell.', 0, 'The shell is part of its skeleton, fused to the spine and ribs.'],
      ['Crows can recognise individual human faces.', 1, 'Studies show crows remember faces for years.'],
      ['Cats have more bones than adult humans.', 1, 'Cats have around 230 bones. Adult humans have 206.'],
      ['Most frogs absorb water through their skin instead of drinking.', 1, 'Frogs take in water through a patch of skin on their belly.'],
      ['Honeybees make honey from pollen.', 0, 'Honey is made from flower nectar. Pollen is food for the young bees.']
    ],
    Space: [
      ['The Sun is a star.', 1, 'It is a medium-sized star, the closest one to Earth.'],
      ['The Moon makes its own light.', 0, 'Moonlight is sunlight reflected off the Moon’s surface.'],
      ['Venus is the hottest planet in the Solar System.', 1, 'Its thick carbon dioxide atmosphere traps heat, making it hotter than Mercury.'],
      ['Venus is the closest planet to the Sun.', 0, 'Mercury is the closest. Venus is second.'],
      ['Saturn is the largest planet in the Solar System.', 0, 'Jupiter is the largest. Saturn is second.'],
      ['Mars is red because of rusty dust on its surface.', 1, 'Iron oxide in its soil and dust gives Mars its colour.'],
      ['There is no gravity on the International Space Station.', 0, 'Gravity there is about 90% of Earth’s. Astronauts float because they are falling around Earth.'],
      ['Saturn is the only planet with rings.', 0, 'Jupiter, Uranus and Neptune have rings too, just much fainter.'],
      ['Sunlight takes about eight minutes to reach Earth.', 1, 'It takes about 8 minutes and 20 seconds.'],
      ['The Great Wall of China can be seen from the Moon with the naked eye.', 0, 'It is far too narrow to see from the Moon.'],
      ['A day on Venus is longer than a year on Venus.', 1, 'Venus spins once every 243 Earth days but orbits the Sun in 225.'],
      ['Neptune is the farthest planet from the Sun.', 1, 'Pluto, once counted, is now classed as a dwarf planet.'],
      ['Pluto is classified as a dwarf planet.', 1, 'Astronomers reclassified it in 2006.'],
      ['The Moon has a thick atmosphere like Earth’s.', 0, 'The Moon has only an extremely thin layer of gas.'],
      ['Stars twinkle because of Earth’s atmosphere.', 1, 'Moving layers of air bend their light back and forth.'],
      ['Earth is the only planet in the Solar System not named after a god.', 1, 'The other planets are named after Roman or Greek gods.'],
      ['The Sun orbits the Earth.', 0, 'Earth orbits the Sun, once a year.'],
      ['Olympus Mons on Mars is the largest volcano in the Solar System.', 1, 'It is around two and a half times as tall as Mount Everest.'],
      ['Sound travels through space just like through air.', 0, 'Space is almost a vacuum, so there is nothing to carry sound.'],
      ['A light-year is a measure of time.', 0, 'It is a distance: how far light travels in one year.'],
      ['The Sun is made mostly of helium.', 0, 'It is mostly hydrogen, about three quarters of its mass.'],
      ['Uranus spins on its side.', 1, 'Its axis is tilted by about 98 degrees.'],
      ['Mars has no moons.', 0, 'Mars has two small moons, Phobos and Deimos.'],
      ['The Milky Way is a spiral galaxy.', 1, 'It is a barred spiral galaxy with long, curved arms.'],
      ['The Moon is slowly moving away from Earth.', 1, 'It drifts about 3.8 cm farther away each year.'],
      ['Earth is closest to the Sun in July.', 0, 'Earth is closest to the Sun in early January.'],
      ['The seasons are caused by Earth’s changing distance from the Sun.', 0, 'Seasons are caused by the tilt of Earth’s axis.'],
      ['A comet’s tail points away from the Sun.', 1, 'Sunlight and the solar wind push the tail away from the Sun.'],
      ['Neil Armstrong was the first person in space.', 0, 'Yuri Gagarin was first, in 1961. Armstrong was first on the Moon.'],
      ['Saturn would float in a giant bathtub of water.', 1, 'Its average density is lower than that of water.'],
      ['The Moon has the same side facing Earth almost all the time.', 1, 'It spins once for every orbit, so we always see the same face.']
    ],
    'Human body': [
      ['Adults have more bones than newborn babies.', 0, 'Babies have around 300 bones. Many fuse, leaving 206 in adults.'],
      ['The human heart has two chambers.', 0, 'It has four: two atria and two ventricles.'],
      ['Humans use only 10% of their brains.', 0, 'Brain scans show we use virtually all of it.'],
      ['The liver is the body’s largest organ.', 0, 'The skin is the largest organ. The liver is the largest internal one.'],
      ['Blood is blue inside your veins.', 0, 'Blood is always red. Veins only look bluish through the skin.'],
      ['The thigh bone is the longest bone in the body.', 1, 'The femur is the longest and strongest bone.'],
      ['Toenails grow faster than fingernails.', 0, 'Fingernails grow several times faster.'],
      ['The smallest bone in the body is in the ear.', 1, 'The stapes, or stirrup, in the middle ear.'],
      ['Cracking your knuckles causes arthritis.', 0, 'Studies have found no link between the two.'],
      ['Red blood cells carry oxygen around the body.', 1, 'They use a protein called haemoglobin.'],
      ['Each part of the tongue can taste only one flavour.', 0, 'The “tongue map” is a myth. All areas detect all basic tastes.'],
      ['The heart beats about 100,000 times a day.', 1, 'At around 70 beats per minute, that adds up fast.'],
      ['Hair and nails keep growing after death.', 0, 'Skin dries and shrinks, which makes them look longer.'],
      ['The liver can regrow after part of it is removed.', 1, 'It can regenerate to near full size.'],
      ['Teeth are bones.', 0, 'Teeth are not bones. They can’t heal themselves the way bones do.'],
      ['Tooth enamel is the hardest substance in the human body.', 1, 'It is even harder than bone.'],
      ['A full set of adult teeth, including wisdom teeth, is 36.', 0, 'A full adult set is 32, including four wisdom teeth.'],
      ['Goosebumps are caused by tiny muscles at the base of hairs.', 1, 'The muscles contract and make the hairs stand up.'],
      ['Newborn babies have kneecaps made of solid bone.', 0, 'Their kneecaps are cartilage and turn to bone over several years.'],
      ['The left lung is slightly smaller than the right lung.', 1, 'It leaves room for the heart.'],
      ['Identical twins have identical fingerprints.', 0, 'Even identical twins have different fingerprints.'],
      ['The brain itself has no pain receptors.', 1, 'Headaches come from tissues around the brain.'],
      ['Muscles make up more of your weight than bones.', 1, 'Muscle is roughly 40% of body weight, bone about 15%.'],
      ['Humans have more than two lungs.', 0, 'Humans have two lungs.'],
      ['Your stomach is lined with acid strong enough to dissolve some metals.', 1, 'Stomach acid is hydrochloric acid, which can dissolve zinc.'],
      ['Your nose can help you taste food.', 1, 'Much of what we call flavour actually comes from smell.']
    ],
    Geography: [
      ['The Pacific is the largest ocean on Earth.', 1, 'It is larger than all the land on Earth combined.'],
      ['The Sahara is the largest desert on Earth.', 0, 'Antarctica is the largest desert. The Sahara is the largest hot desert.'],
      ['Mount Everest is the highest mountain above sea level.', 1, 'Its peak is about 8,849 m above sea level.'],
      ['The Amazon River flows into the Pacific Ocean.', 0, 'It flows east into the Atlantic.'],
      ['Sydney is the capital of Australia.', 0, 'The capital is Canberra.'],
      ['Toronto is the capital of Canada.', 0, 'The capital is Ottawa.'],
      ['Africa is the continent with the most countries.', 1, 'It has 54 countries.'],
      ['Russia stretches across two continents.', 1, 'It spans Europe and Asia.'],
      ['Greenland is mostly covered in ice.', 1, 'About 80% of Greenland is covered by an ice sheet.'],
      ['People float easily in the Dead Sea.', 1, 'Its water is so salty that people bob on the surface.'],
      ['The Nile flows from south to north.', 1, 'It flows north into the Mediterranean Sea.'],
      ['Venice is the capital of Italy.', 0, 'Rome is the capital of Italy.'],
      ['Mount Kilimanjaro is in Kenya.', 0, 'It is in Tanzania, near the border with Kenya.'],
      ['Argentina is the largest country in South America.', 0, 'Brazil is the largest. Argentina is second.'],
      ['The equator passes through Brazil.', 1, 'It crosses northern Brazil near the mouth of the Amazon.'],
      ['Switzerland has a coastline.', 0, 'Switzerland is landlocked.'],
      ['Monaco is smaller than Central Park in New York.', 1, 'Monaco covers about 2 km². Central Park is about 3.4 km².'],
      ['Japan is made up of thousands of islands.', 1, 'It has four main islands and thousands of smaller ones.'],
      ['The Atlantic is the largest ocean.', 0, 'The Pacific is the largest. The Atlantic is second.'],
      ['Lake Baikal in Russia is the deepest lake in the world.', 1, 'It is more than 1,600 m deep.'],
      ['The Panama Canal links the Atlantic and Pacific Oceans.', 1, 'Ships use it to avoid sailing around South America.'],
      ['Istanbul lies on two continents.', 1, 'It sits on both sides of the Bosphorus, in Europe and Asia.'],
      ['The Andes are the longest mountain range on land.', 1, 'They run about 7,000 km down South America.'],
      ['London is farther north than Paris.', 1, 'London is at about 51.5° N, Paris at about 48.9° N.'],
      ['Madagascar lies off the west coast of Africa.', 0, 'It lies off the south-east coast, in the Indian Ocean.'],
      ['Mount Fuji is in China.', 0, 'Mount Fuji is in Japan.'],
      ['New Zealand is north of Australia.', 0, 'New Zealand lies to the south-east of Australia.'],
      ['Egypt has land in both Africa and Asia.', 1, 'The Sinai Peninsula is in Asia.'],
      ['The Hawaiian Islands were formed by volcanoes.', 1, 'They were built up by volcanic eruptions from the sea floor.'],
      ['Greenland is the largest island in the world.', 1, 'Australia is larger but counts as a continent.'],
      ['The Great Barrier Reef is off the coast of Brazil.', 0, 'It lies off Queensland, in north-east Australia.'],
      ['Spain and Italy share the Iberian Peninsula.', 0, 'The Iberian Peninsula is shared by Spain and Portugal.'],
      ['New York City is the capital of the United States.', 0, 'The capital is Washington, D.C.'],
      ['The Danube flows through ten countries.', 1, 'More than any other river in the world.'],
      ['Venice is built on a group of small islands.', 1, 'More than 100 islands linked by bridges.'],
      ['The Amazon rainforest lies mostly in Brazil.', 1, 'About 60% of it is in Brazil.'],
      ['The Mediterranean Sea meets the Atlantic at the Strait of Gibraltar.', 1, 'The strait separates Spain from Morocco.'],
      ['The River Thames flows through Paris.', 0, 'The Thames flows through London. Paris is on the Seine.'],
      ['Iceland has active volcanoes.', 1, 'It sits on the Mid-Atlantic Ridge and has many active volcanoes.'],
      ['The Arctic is a continent.', 0, 'The Arctic is mostly frozen ocean. Antarctica is the continent.']
    ],
    History: [
      ['The Great Pyramid of Giza was built by ancient Egyptians.', 1, 'It was built around 4,500 years ago.'],
      ['Napoleon was unusually short for his time.', 0, 'At around 1.69 m he was about average for a Frenchman of his era.'],
      ['Vikings wore horned helmets into battle.', 0, 'There is no evidence. The image comes from 19th-century art and opera.'],
      ['Neil Armstrong was the first person to walk on the Moon.', 1, 'He stepped onto the Moon in July 1969.'],
      ['The Titanic sank on its first voyage.', 1, 'It sank in April 1912 after hitting an iceberg.'],
      ['Julius Caesar was the first Roman emperor.', 0, 'Augustus was the first emperor. Caesar ruled as dictator.'],
      ['World War I ended in 1945.', 0, 'World War I ended in 1918. World War II ended in 1945.'],
      ['The Berlin Wall fell in 1979.', 0, 'It fell in November 1989.'],
      ['Columbus first reached the Americas in 1492.', 1, 'He landed in the Caribbean in October 1492.'],
      ['The ancient Olympic Games began in Greece.', 1, 'They were held at Olympia, traditionally from 776 BC.'],
      ['Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid.', 1, 'She lived around 2,000 years before the Moon landing and 2,500 after the pyramid.'],
      ['The Wright brothers made their first powered flight in 1903.', 1, 'At Kitty Hawk, North Carolina.'],
      ['Marie Curie won Nobel Prizes in two different sciences.', 1, 'Physics in 1903 and Chemistry in 1911.'],
      ['Gutenberg invented his printing press in China.', 0, 'Gutenberg worked in Mainz, Germany, around 1440.'],
      ['The Statue of Liberty was a gift from the United Kingdom.', 0, 'It was a gift from France, dedicated in 1886.'],
      ['The Great Fire of London happened in 1666.', 1, 'It burned for several days in September 1666.'],
      ['The Colosseum is in Athens.', 0, 'The Colosseum is in Rome.'],
      ['The Eiffel Tower was built for the 1889 World’s Fair.', 1, 'It was the entrance arch to the Paris Exposition.'],
      ['Machu Picchu was built by the Aztecs.', 0, 'It was built by the Inca, high in the Andes of Peru.'],
      ['The Hundred Years’ War lasted exactly 100 years.', 0, 'It lasted 116 years, from 1337 to 1453.'],
      ['Einstein won his Nobel Prize for the theory of relativity.', 0, 'He won it for explaining the photoelectric effect.'],
      ['Pompeii was buried by an eruption of Mount Vesuvius.', 1, 'The eruption happened in AD 79.'],
      ['The first modern Olympic Games were held in Paris.', 0, 'They were held in Athens in 1896.'],
      ['Magna Carta dates from 1215.', 1, 'King John agreed to it at Runnymede in 1215.'],
      ['Humans and non-bird dinosaurs lived at the same time.', 0, 'They died out about 66 million years before humans appeared.'],
      ['The USA and the Soviet Union fought each other directly in the Cold War.', 0, 'They never fought each other directly. That’s why it was “cold”.'],
      ['Vincent van Gogh sold very few paintings in his lifetime.', 1, 'He became famous only after his death in 1890.'],
      ['Ancient Egyptians mummified cats.', 1, 'Huge numbers of cat mummies have been found.'],
      ['Tutankhamun’s tomb was discovered in 1922.', 1, 'It was found by Howard Carter’s team.'],
      ['Leonardo da Vinci painted the Mona Lisa.', 1, 'He worked on it in the early 1500s.'],
      ['Charles Dickens wrote Romeo and Juliet.', 0, 'William Shakespeare wrote it in the 1590s.'],
      ['The ancient Romans used the number zero in their numerals.', 0, 'Roman numerals have no symbol for zero.']
    ],
    Science: [
      ['Water boils at 100 °C at sea level.', 1, 'At higher altitudes it boils at lower temperatures.'],
      ['Lightning never strikes the same place twice.', 0, 'Tall buildings can be struck many times a year.'],
      ['Diamonds are made of carbon.', 1, 'They are carbon atoms packed in a very strong crystal.'],
      ['Sound travels faster than light.', 0, 'Light is almost a million times faster.'],
      ['Protons have a negative charge.', 0, 'Protons are positive. Electrons are negative.'],
      ['Glass is a liquid that slowly flows over centuries.', 0, 'Glass is a solid. Old windows were simply made unevenly.'],
      ['Water expands when it freezes.', 1, 'That is why ice floats and frozen pipes can burst.'],
      ['The chemical symbol for gold is Au.', 1, 'It comes from the Latin word “aurum”.'],
      ['The chemical symbol for iron is Ir.', 0, 'Iron is Fe. Ir is iridium.'],
      ['Plants take in carbon dioxide and give out oxygen.', 1, 'This happens during photosynthesis.'],
      ['In a vacuum, heavy objects fall faster than light ones.', 0, 'Without air, everything falls at the same rate.'],
      ['Bananas are slightly radioactive.', 1, 'They contain a tiny amount of radioactive potassium-40.'],
      ['Pure water is an excellent conductor of electricity.', 0, 'Pure water conducts poorly. Dissolved salts carry the current.'],
      ['Oxygen is the most common gas in Earth’s air.', 0, 'Nitrogen is about 78% of the air; oxygen about 21%.'],
      ['Helium is lighter than air.', 1, 'That is why helium balloons float.'],
      ['The north poles of two magnets attract each other.', 0, 'Like poles repel. Opposite poles attract.'],
      ['Absolute zero is 0 °C.', 0, 'Absolute zero is −273.15 °C, or 0 kelvin.'],
      ['Mercury is a metal that is liquid at room temperature.', 1, 'It is the only metal that is liquid at room temperature.'],
      ['Atoms are mostly empty space.', 1, 'The nucleus is tiny compared with the whole atom.'],
      ['Salt water freezes at a lower temperature than fresh water.', 1, 'That is why salt is spread on icy roads.'],
      ['Light travels at about 300,000 km per second.', 1, 'Nothing travels faster through empty space.'],
      ['The Statue of Liberty is green because its copper skin has weathered.', 1, 'Copper slowly forms a green layer called a patina.'],
      ['Water is made of hydrogen and nitrogen.', 0, 'Water is H₂O: two hydrogen atoms and one oxygen atom.'],
      ['Ice is denser than liquid water.', 0, 'Ice is less dense, which is why it floats.'],
      ['Diamond is the hardest natural mineral.', 1, 'It scores 10, the top of the Mohs hardness scale.'],
      ['Thunder is caused by air heated by lightning expanding rapidly.', 1, 'The sudden expansion creates a shock wave we hear as thunder.'],
      ['Acids have a pH higher than 7.', 0, 'Acids are below 7. Bases, or alkalis, are above 7.'],
      ['Plants get most of their mass from the soil.', 0, 'Most of it comes from carbon dioxide in the air.'],
      ['A fire needs oxygen to keep burning.', 1, 'Take the oxygen away and the flame goes out.'],
      ['Clouds are made of tiny water droplets or ice crystals.', 1, 'They form when water vapour cools and condenses.'],
      ['Rust forms when iron reacts with oxygen and water.', 1, 'The reddish-brown flakes are iron oxide.'],
      ['Cold air rises because it is lighter than warm air.', 0, 'Warm air is less dense, so warm air rises.'],
      ['A rainbow has red on its outer edge.', 1, 'In a main rainbow, red is on the outside and violet inside.'],
      ['Humans and bananas share some of the same genes.', 1, 'Many basic genes for running cells are shared by all living things.'],
      ['Gold is a good conductor of electricity.', 1, 'That is why it is used in electronic connectors.'],
      ['A compass needle points to the geographic South Pole.', 0, 'Its north end points towards Earth’s magnetic north.']
    ],
    Food: [
      ['Tomatoes are fruits, botanically speaking.', 1, 'They grow from a flower and contain seeds.'],
      ['Peanuts are true nuts.', 0, 'Peanuts are legumes, like peas and beans.'],
      ['Honey can stay edible for thousands of years.', 1, 'Edible honey has been found in ancient Egyptian tombs.'],
      ['White chocolate contains cocoa solids.', 0, 'It is made from cocoa butter, sugar and milk, without cocoa solids.'],
      ['The first cultivated carrots were orange.', 0, 'Early carrots were mostly purple or yellow.'],
      ['Bananas grow on trees.', 0, 'The banana plant is a giant herb, not a tree.'],
      ['Sushi always contains raw fish.', 0, 'Sushi means vinegared rice. Many kinds have no raw fish at all.'],
      ['Coffee beans are the seeds of a fruit.', 1, 'They come from the red “cherries” of the coffee plant.'],
      ['Potatoes were first grown in South America.', 1, 'They were domesticated in the Andes thousands of years ago.'],
      ['Rice is the seed of a type of grass.', 1, 'Rice is a cereal grain, like wheat and corn.'],
      ['An avocado is a berry, botanically speaking.', 1, 'It is a large berry with a single seed.'],
      ['Pineapples grow on trees.', 0, 'They grow from a low, spiky plant on the ground.'],
      ['Strawberries are true berries.', 0, 'Botanically they are not. Bananas, oddly, are.'],
      ['Bananas are berries, botanically speaking.', 1, 'Botanically, a banana is a berry.'],
      ['Chocolate is harmful to dogs.', 1, 'It contains theobromine, which dogs process very slowly.'],
      ['Cucumbers are only about half water.', 0, 'Cucumbers are about 95% water.'],
      ['Popcorn pops because water inside the kernel turns to steam.', 1, 'The steam builds pressure until the kernel bursts.'],
      ['Vanilla comes from an orchid.', 1, 'Vanilla pods are the fruit of a climbing orchid.'],
      ['Saffron comes from a flower.', 1, 'It is the dried threads from the centre of the saffron crocus.'],
      ['Brown eggs are more nutritious than white eggs.', 0, 'Shell colour depends on the breed of hen, not nutrition.'],
      ['Apples float in water.', 1, 'About a quarter of an apple’s volume is air.'],
      ['Chilli peppers get their heat from a chemical called capsaicin.', 1, 'Capsaicin triggers heat sensors in your mouth.'],
      ['Eating carrots gives you night vision.', 0, 'Carrots help healthy eyes, but the night-vision claim was wartime propaganda.'],
      ['Fortune cookies were invented in China.', 0, 'They were popularised in the United States.'],
      ['Broccoli and cabbage belong to the same plant species.', 1, 'Broccoli, cabbage, kale and cauliflower are all one species.'],
      ['Traditional dried pasta is made from durum wheat.', 1, 'Durum wheat semolina gives pasta its firm bite.'],
      ['Parmesan cheese comes from Greece.', 0, 'Parmigiano Reggiano is made in northern Italy.'],
      ['Ketchup was once sold as a medicine.', 1, 'In the 1830s, tomato ketchup pills were sold in the United States.'],
      ['Lemons contain more sugar than strawberries.', 0, 'Strawberries contain roughly twice as much sugar.'],
      ['Cashews, almonds and walnuts all grow on trees.', 1, 'They are all tree nuts.']
    ],
    Numbers: [
      ['Zero is an even number.', 1, 'It divides by 2 with no remainder.'],
      ['The angles of a triangle add up to 180 degrees.', 1, 'This is true for any flat triangle.'],
      ['Pi is exactly 3.14.', 0, 'Pi is 3.14159… and its digits go on forever.'],
      ['1 is a prime number.', 0, 'A prime has exactly two factors. 1 has only one.'],
      ['2 is the only even prime number.', 1, 'Every other even number can be divided by 2.'],
      ['A hexagon has five sides.', 0, 'A hexagon has six sides. A pentagon has five.'],
      ['A square is a special kind of rectangle.', 1, 'It has four right angles, like every rectangle.'],
      ['The square root of 64 is 6.', 0, 'The square root of 64 is 8.'],
      ['Dividing 100 by one half gives 50.', 0, 'Dividing by ½ doubles a number, so the answer is 200.'],
      ['An octagon has eight sides.', 1, 'Stop signs are octagons.'],
      ['Every prime number is odd.', 0, '2 is prime and even.'],
      ['A full circle has 360 degrees.', 1, 'A right angle is a quarter of that: 90 degrees.'],
      ['6 × 7 = 48.', 0, '6 × 7 = 42.'],
      ['A leap year has 366 days.', 1, 'The extra day is 29 February.'],
      ['0.999… repeating forever is equal to 1.', 1, 'There is no number between them, so they are equal.'],
      ['A dozen is 13.', 0, 'A dozen is 12. A “baker’s dozen” is 13.'],
      ['The Roman numeral L means 100.', 0, 'L means 50. C means 100.'],
      ['The numbers 1 to 10 add up to 55.', 1, '1 + 2 + … + 10 = 55.'],
      ['A millennium is 100 years.', 0, 'A millennium is 1,000 years. A century is 100.'],
      ['11 × 11 = 111.', 0, '11 × 11 = 121.'],
      ['15% of 200 is 30.', 1, '10% is 20 and 5% is 10, so 30.'],
      ['A cube has eight corners.', 1, 'It has 8 corners, 12 edges and 6 faces.'],
      ['One quarter is bigger than one third.', 0, 'One third (0.33) is bigger than one quarter (0.25).'],
      ['A negative number times a negative number is positive.', 1, 'For example, −2 × −3 = 6.'],
      ['A right angle measures 90 degrees.', 1, 'It is the corner of a square.'],
      ['There are 1,000 metres in a kilometre.', 1, '“Kilo” means a thousand.'],
      ['Half of a half is a third.', 0, 'Half of a half is a quarter.'],
      ['A triangle can have two right angles.', 0, 'Two right angles already make 180 degrees, leaving nothing for the third.']
    ],
    'Arts & more': [
      ['The word “alphabet” comes from the first two Greek letters.', 1, 'Alpha and beta.'],
      ['The word “bookkeeper” has three double letters in a row.', 1, 'oo, kk and ee.'],
      ['A haiku traditionally has three lines.', 1, 'Usually with 5, 7 and 5 syllables.'],
      ['Mixing red and blue paint makes green.', 0, 'Red and blue make purple. Blue and yellow make green.'],
      ['A standard piano has 88 keys.', 1, '52 white keys and 36 black keys.'],
      ['In chess, pawns can move backwards.', 0, 'Pawns only ever move forwards.'],
      ['In chess, the queen can move any number of squares in a straight line.', 1, 'Across, up, down or diagonally.'],
      ['A standard deck has 52 cards, not counting jokers.', 1, 'Four suits of 13 cards each.'],
      ['A marathon is 42.195 km long.', 1, 'That is just over 26 miles.'],
      ['The Olympic symbol has six rings.', 0, 'It has five interlocking rings.'],
      ['A football (soccer) team has 9 players on the pitch.', 0, 'Each team has 11 players, including the goalkeeper.'],
      ['Basketball was invented in the United States.', 1, 'James Naismith invented it in Massachusetts in 1891.'],
      ['In tennis, a score of zero is called “love”.', 1, 'Love, 15, 30, 40, game.'],
      ['In golf, the lowest score wins.', 1, 'Fewer strokes is better.'],
      ['On a standard keyboard, Q is on the bottom row of letters.', 0, 'Q starts the top row of letters: QWERTY.'],
      ['There are 26 letters in the English alphabet.', 1, 'From A to Z.'],
      ['Leonardo da Vinci painted The Starry Night.', 0, 'Vincent van Gogh painted it in 1889.'],
      ['Beethoven kept composing after he lost his hearing.', 1, 'He wrote his Ninth Symphony while almost completely deaf.'],
      ['Mozart was born in Salzburg.', 1, 'He was born there in 1756.'],
      ['A violin has six strings.', 0, 'A violin has four strings: G, D, A and E.'],
      ['Morse code uses dots and dashes.', 1, 'Short and long signals spell out letters.'],
      ['A palindrome reads the same forwards and backwards.', 1, 'Like “level” or “racecar”.'],
      ['Sherlock Holmes was created by Agatha Christie.', 0, 'He was created by Arthur Conan Doyle.'],
      ['Antonyms are words with the same meaning.', 0, 'Antonyms are opposites. Synonyms mean the same.'],
      ['The Statue of Liberty holds her torch in her right hand.', 1, 'Her left arm holds a tablet.'],
      ['The Leaning Tower of Pisa leans because of soft ground.', 1, 'Its foundations sank into soft soil during building.'],
      ['The Eiffel Tower is made mainly of iron.', 1, 'It is built from wrought iron.'],
      ['Big Ben is the name of the great bell in the clock tower.', 1, 'The tower itself is called the Elizabeth Tower.'],
      ['A rainbow is traditionally said to have seven colours.', 1, 'Red, orange, yellow, green, blue, indigo and violet.'],
      ['The Mona Lisa hangs in the Louvre in Paris.', 1, 'It is one of the most visited paintings in the world.'],
      ['A sonnet traditionally has 14 lines.', 1, 'Shakespeare wrote more than 150 of them.'],
      ['The bagpipes are a brass instrument.', 0, 'Bagpipes are woodwind instruments with reeds.']
    ]
  };
  const TF = [];
  for (const [cat, rows] of Object.entries(TF_DATA)) for (const [q, a, e] of rows) TF.push({ q, a: !!a, e, cat });

  Ameplay.register({
    id: 'true-false',
    title: 'True or False',
    category: 'Quiz',
    better: 'high',
    width: 760,
    blurb: 'Rapid-fire facts. Decide true or false before the timer runs out.',
    help: '<kbd>←</kbd> or <kbd>F</kbd> false · <kbd>→</kbd> or <kbd>T</kbd> true · or tap the big buttons',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="32" r="13"/><path d="M14 32l4.5 4.5L27 28"/><circle cx="44" cy="32" r="13" fill="currentColor" opacity=".3"/><path d="M39 27l10 10M49 27L39 37"/></svg>',
    css: `
.gm-true-false{gap:14px}
.gm-true-false .tf-hud{display:flex;align-items:center;justify-content:space-between;gap:10px;width:min(640px,100%)}
.gm-true-false .tf-lives{display:flex;gap:6px}
.gm-true-false .tf-lives svg{width:28px;height:28px;fill:#ff5470;filter:drop-shadow(0 2px 3px rgba(255,84,112,.35))}
.gm-true-false .tf-lives svg.gone{fill:var(--line-2);filter:none;animation:gmTfHeart .45s var(--ease)}
.gm-true-false .tf-score{font:900 30px/1 var(--sans);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.gm-true-false .tf-score.bump{animation:gmTfBump .35s var(--spring)}
.gm-true-false .tf-mult{display:flex;align-items:center;gap:8px;height:38px;padding:0 6px 0 14px;border-radius:999px;background:var(--sunk);font:800 12.5px/1 var(--sans);color:var(--muted)}
.gm-true-false .tf-mult b{display:grid;place-items:center;min-width:42px;height:28px;padding:0 8px;border-radius:999px;background:linear-gradient(135deg,#ffb238,#ff6b3d);color:#fff;font:900 15px/1 var(--sans)}
.gm-true-false .tf-mult b.pop{animation:gmTfBump .45s var(--spring)}
.gm-true-false .tf-stage{position:relative;width:min(640px,100%);padding:clamp(14px,3vw,22px);border-radius:26px;background:linear-gradient(135deg,#4f8dff 0%,#6c5ce7 55%,#b05cf0 100%);box-shadow:0 18px 40px -22px rgba(76,60,200,.7)}
.gm-true-false .tf-card{position:relative;min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:26px 22px;border-radius:20px;background:#fff;text-align:center;box-shadow:0 8px 0 rgba(30,20,90,.18);overflow:hidden}
.gm-true-false .tf-card.in{animation:gmTfIn .38s var(--spring)}
.gm-true-false .tf-card.ok{box-shadow:0 8px 0 rgba(30,20,90,.18),inset 0 0 0 4px var(--good)}
.gm-true-false .tf-card.no{box-shadow:0 8px 0 rgba(30,20,90,.18),inset 0 0 0 4px var(--bad);animation:gmTfShake .4s var(--ease)}
.gm-true-false .tf-cat{padding:5px 12px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font:900 11px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase}
.gm-true-false .tf-q{margin:0;max-width:30em;font:900 clamp(19px,3.2vw,26px)/1.3 var(--sans);letter-spacing:-.01em;color:var(--ink)}
.gm-true-false .tf-exp{max-width:32em;padding:10px 14px;border-radius:12px;background:#fff1f1;color:#a12b2b;font:700 14.5px/1.45 var(--sans)}
.gm-true-false .tf-exp b{color:#7d1d1d}
.gm-true-false .tf-stamp{position:absolute;top:14px;right:16px;padding:4px 10px;border:3px solid;border-radius:8px;font:900 15px/1 var(--sans);letter-spacing:.08em;transform:rotate(8deg);animation:gmTfStamp .3s var(--spring)}
.gm-true-false .tf-stamp.t{color:var(--good)}
.gm-true-false .tf-stamp.f{color:var(--bad)}
.gm-true-false .tf-float{position:absolute;left:50%;top:44%;font:900 30px/1 var(--sans);color:var(--good);pointer-events:none;animation:gmTfFloat .8s var(--ease) forwards}
.gm-true-false .tf-timer{height:12px;margin-top:14px;border-radius:999px;background:rgba(255,255,255,.28);overflow:hidden}
.gm-true-false .tf-timer i{display:block;height:100%;border-radius:inherit;background:#7dffb8;transform-origin:0 50%}
.gm-true-false .tf-timer i.mid{background:#ffd166}
.gm-true-false .tf-timer i.low{background:#ff6b6b}
.gm-true-false .tf-btns{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(640px,100%)}
.gm-true-false .tf-b{display:flex;align-items:center;justify-content:center;gap:10px;height:clamp(64px,11vw,80px);border:0;border-radius:20px;color:#fff;font:900 clamp(20px,3.4vw,26px)/1 var(--sans);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.gm-true-false .tf-b svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
.gm-true-false .tf-b kbd{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.3);color:#fff}
.gm-true-false .tf-f{background:linear-gradient(180deg,#ff6b6b,#ef4f4f);box-shadow:0 6px 0 #c23a3a}
.gm-true-false .tf-t{background:linear-gradient(180deg,#34cf95,#22b07d);box-shadow:0 6px 0 #178a60}
.gm-true-false .tf-b.hit{animation:gmTfPress .22s var(--ease)}
.gm-true-false .tf-b:disabled{opacity:.55}
@media (max-width:520px){.gm-true-false .tf-b kbd{display:none}.gm-true-false .tf-card{min-height:180px;padding:22px 16px}.gm-true-false .tf-mult span{display:none}}
@keyframes gmTfIn{from{opacity:0;transform:translateX(40px) scale(.96)}}
@keyframes gmTfShake{20%{transform:translateX(-8px)}40%{transform:translateX(7px)}60%{transform:translateX(-4px)}80%{transform:translateX(2px)}}
@keyframes gmTfStamp{from{transform:rotate(8deg) scale(2);opacity:0}}
@keyframes gmTfFloat{from{transform:translate(-50%,0);opacity:1}to{transform:translate(-50%,-50px);opacity:0}}
@keyframes gmTfBump{40%{transform:scale(1.25)}}
@keyframes gmTfPress{40%{transform:translateY(4px) scale(.97)}}
@keyframes gmTfHeart{0%{transform:scale(1.5)}}
`,
    mount(root, api) {
      const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15.6 2 12.4 2 8.6 2 5.5 4.4 3 7.4 3c1.9 0 3.6 1 4.6 2.5C13 4 14.7 3 16.6 3 19.6 3 22 5.5 22 8.6c0 3.8-3 7-10 12.4z"/></svg>';
      root.innerHTML = `<div class="tf-hud">
          <div class="tf-lives">${HEART.repeat(3)}</div>
          <div class="tf-score" data-s>0</div>
          <div class="tf-mult"><span data-st>Streak 0</span><b data-x>x1</b></div>
        </div>
        <div class="tf-stage">
          <div class="tf-card"><span class="tf-cat" data-c>Ready</span><p class="tf-q" data-q>Press Play to start.</p><div class="tf-exp" data-e hidden></div></div>
          <div class="tf-timer"><i data-bar></i></div>
        </div>
        <div class="tf-btns">
          <button type="button" class="tf-b tf-f" data-a="0"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>False<kbd>←</kbd></button>
          <button type="button" class="tf-b tf-t" data-a="1"><svg viewBox="0 0 24 24"><path d="M4.5 12.5l5 5L19.5 7"/></svg>True<kbd>→</kbd></button>
        </div>`;
      const $ = s => root.querySelector(s);
      const card = $('.tf-card'), qEl = $('[data-q]'), cEl = $('[data-c]'), eEl = $('[data-e]'), bar = $('[data-bar]');
      const sEl = $('[data-s]'), xEl = $('[data-x]'), stEl = $('[data-st]'), hearts = [...root.querySelectorAll('.tf-lives svg')];
      const btns = [...root.querySelectorAll('.tf-b')];
      let deck = [], qi = 0, lives = 3, score = 0, streak = 0, bestStreak = 0, correct = 0, mult = 1;
      let phase = 'idle', limit = 1, left = 1, seq = 0, skipAt = 0, barCls = '';

      const multFor = s => 1 + Math.min(4, Math.floor(s / 4));
      function hud() {
        sEl.textContent = score; stEl.textContent = 'Streak ' + streak;
        const m = multFor(streak);
        if (m !== mult) { mult = m; xEl.textContent = 'x' + m; if (m > 1) restart(xEl, 'pop'); }
        hearts.forEach((h, i) => h.classList.toggle('gone', i >= lives));
        api.score(score);
      }
      function setBar(frac) {
        bar.style.transform = `scaleX(${Math.max(0, frac).toFixed(4)})`;
        const cls = frac > .5 ? '' : frac > .25 ? 'mid' : 'low';
        if (cls !== barCls) { bar.className = cls; barCls = cls; }
      }
      let missed = [], seenNow = new Set();
      function start() {
        const sv = api.load() || {}, seen = new Set(Array.isArray(sv.seen) ? sv.seen : []);
        if (seen.size >= TF.length - 12) seen.clear();
        deck = shuffle(TF.filter((f, i) => !seen.has(i))).concat(shuffle(TF.filter((f, i) => seen.has(i)))); qi = -1;
        missed = []; seenNow = seen;
        lives = 3; score = 0; streak = 0; bestStreak = 0; correct = 0; mult = 0;
        hud(); next();
      }
      function next() {
        seq++;
        qi++;
        if (qi >= deck.length) { deck = shuffle(TF.slice()); qi = 0; }
        const f = deck[qi];
        seenNow.add(TF.indexOf(f));
        card.classList.remove('ok', 'no');
        card.querySelectorAll('.tf-stamp,.tf-float').forEach(el => el.remove());
        eEl.hidden = true;
        cEl.textContent = f.cat; qEl.textContent = f.q;
        restart(card, 'in');
        limit = Math.max(2.6, 6 - correct * .09) + Math.min(2, f.q.length * .02);
        left = limit; setBar(1);
        phase = 'ask';
      }
      function stamp(isTrue) {
        const s = document.createElement('div');
        s.className = 'tf-stamp ' + (isTrue ? 't' : 'f'); s.textContent = isTrue ? 'TRUE' : 'FALSE';
        card.append(s);
      }
      function answer(v) {
        if (phase === 'reveal') { if (performance.now() >= skipAt) { seq++; lives > 0 ? next() : over(); } return; }
        if (phase !== 'ask') return;
        const f = deck[qi], ok = v === f.a;
        if (v !== null) restart(btns[v ? 1 : 0], 'hit');
        stamp(f.a);
        if (ok) {
          streak++; correct++; bestStreak = Math.max(bestStreak, streak);
          const m = multFor(streak), pts = m * (10 + Math.round(10 * left / limit));
          score += pts;
          card.classList.add('ok');
          const fl = document.createElement('div'); fl.className = 'tf-float'; fl.textContent = '+' + pts; card.append(fl);
          restart(sEl, 'bump');
          api.sfx('good'); hud();
          phase = 'flash';
          const tok = ++seq;
          api.timeout(() => { if (tok === seq) next(); }, 520);
        } else {
          lives--; streak = 0;
          missed.push(f);
          card.classList.add('no');
          eEl.innerHTML = `<b>${f.a ? 'True.' : 'False.'}</b> ${f.e}`;
          eEl.hidden = false;
          if (v === null) cEl.textContent = 'Time’s up';
          api.sfx(lives > 0 ? 'bad' : 'lose'); hud();
          phase = 'reveal'; skipAt = performance.now() + 700;
          const tok = ++seq;
          api.timeout(() => { if (tok === seq) lives > 0 ? next() : over(); }, 3200);
        }
      }
      function over() {
        phase = 'over'; setBar(0);
        try { api.save(Object.assign(api.load() || {}, { seen: [...seenNow] })); } catch (e) {}
        const isBest = score > 0 && api.submit(score);
        api.overlay({
          kicker: isBest ? 'New best!' : 'Game over',
          title: score + ' points',
          text: (correct ? `You got ${correct} right with a best streak of ${bestStreak}.` : 'Out of lives. Read fast, answer faster!') + (missed.length ? ' Missed: ' + missed.slice(-3).map(m => `“${m.q.length > 70 ? m.q.slice(0, 68) + '…' : m.q}” is ${m.a ? 'true' : 'false'}.`).join(' ') : ''),
          stats: [['Score', score], ['Correct', correct], ['Streak', bestStreak], ['Best', api.best ?? '—']],
          button: 'Play again', onAction: start
        });
      }

      btns.forEach(b => b.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); answer(b.dataset.a === '1'); }));
      card.addEventListener('pointerdown', () => { if (phase === 'reveal') answer(undefined); });
      api.on(window, 'keydown', e => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.code === 'ArrowLeft' || e.code === 'KeyF') answer(false);
        else if (e.code === 'ArrowRight' || e.code === 'KeyT') answer(true);
      });
      api.loop(dt => {
        if (phase !== 'ask') return;
        left -= dt;
        setBar(left / limit);
        if (left <= 0) answer(null);
      });

      hud(); setBar(1);
      api.overlay({
        kicker: 'Quiz', title: 'True or False',
        text: 'Statements fly in fast. Decide if each is true or false before the bar runs out. Streaks raise your multiplier, three mistakes and you’re out.',
        stats: api.best != null ? [['Best', api.best]] : null,
        button: 'Play', onAction: start
      });
    }
  });
})();

