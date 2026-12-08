(() => {
  'use strict';
  const WR_DATA = {"items":[["Q144","an","e","Dog","Chien","Canis familiaris","Haushund","Canis lupus familiaris","Cão"],["Q146","an","e","Cat","Chat","Felis catus","Hauskatze","Felis silvestris catus","Gato"],["Q726","an","e","Horse","Cheval","Equus ferus caballus","Hauspferd","Equus ferus caballus","Cavalo"],["Q5113","an","e","Bird","Oiseau","Aves","Vögel","Aves","Aves"],["Q152","an","e","Fish","Poisson","Pez","Fische","Pesce","Peixe"],["Q1390","an","e","Insect","Insecte","Insecta","Insekten","Insecta","Insetos"],["Q140","an","e","Lion","Lion","Panthera leo","Löwe","Panthera leo","Leão"],["Q830","an","e","Cattle","Bos taurus","Bos taurus","Hausrind","Bos taurus","Bos taurus"],["Q7377","an","e","Mammal","Mammifère","Mammalia","Säugetiere","Mammalia","Mamíferos"],["Q10811","an","e","Reptile","Reptiles","Reptilia","Reptilien","Reptilia","Répteis"],["Q7378","an","m","Elephant","Éléphant","Elephantidae","Elefanten","Elephantidae","Elefante"],["Q19939","an","m","Tiger","Tigre","Panthera tigris","Tiger","Panthera tigris","Tigre"],["Q862089","an","m","Giraffe","Girafe","","Giraffen","Giraffa","Girafa"],["Q9147","an","m","Penguin","Sphenisciformes","Spheniscidae","Pinguine","Spheniscidae","Pinguim"],["Q7372","an","m","Shark","Requin","Selachii","Haie","Selachimorpha","Tubarão"],["Q7369","an","m","Dolphin","Dauphin","Delphinidae","Delfine","Delfino","Golfinho"],["Q1865281","an","m","Whale","Baleine","Balaenidae","Wale","Balena",""],["Q18498","an","m","Wolf","Canis lupus","Canis lupus","Wolf","Canis lupus","Lobo-cinzento"],["Q11788","an","m","Bear","Ursidae","Ursidae","Bären","Ursidae","Ursidae"],["Q2092297","an","m","Eagle","Aigle","Águila","Adler (Biologie)","",""],["Q25222","an","m","Owl","Strigiformes","Strigiformes","Eulen","Strigiformes","Strigiformes"],["Q11946202","an","m","Butterfly","Rhopalocères","Rhopalocera","","Farfalla","Borboleta"],["Q102857","an","m","Honey bee","Apis (insecte)","Apis (género)","Honigbienen","Apis",""],["Q7386","an","m","Ant","Fourmi","Formicidae","Ameisen","Formicidae","Formiga"],["Q1357","an","m","Spider","Araneae","Araneae","Webspinnen","Araneae","Aranha"],["Q53636","an","m","Frog","Anoures","Anura","Froschlurche","Anura","Anura"],["Q2102","an","m","Snake","Serpentes","Serpentes","Schlangen","Serpentes","Serpente"],["Q43169","an","m","Crocodile","","Crocodylidae","Echte Krokodile","Crocodylidae","Crocodilo"],["Q223044","an","m","Turtle","Tortue","Testudines","Schildkröten","Testudines","Tartaruga"],["Q5070208","an","m","Kangaroo","Kangourou","Canguro","Kängurus","","Canguru"],["Q36611","an","m","Gorilla","Gorille","Gorilla","Gorillas","Gorilla","Gorila"],["Q4126704","an","m","Chimpanzee","Pan troglodytes","Pan troglodytes","Gemeiner Schimpanse","Pan troglodytes","Chimpanzé-comum"],["Q32789","an","m","Zebra","Zèbre","Cebra","Zebras","Zebra","Zebra"],["Q7375","an","m","Camel","Camelus","Camelus","Altweltkamele","Camelus","Camelo"],["Q33609","an","m","Polar bear","Ours blanc","Ursus maritimus","Eisbär","Ursus maritimus","Urso-polar"],["Q9394","an","m","Rabbit","Lapin","Oryctolagus cuniculus","Kaninchen","Coniglio","Coelho"],["Q8331","an","m","Fox","Renard","Vulpini","","Vulpini","Raposa"],["Q23390","an","m","Deer","Cervidae","Cervidae","Hirsche","Cervidae","Cervídeos"],["Q31431","an","m","Parrot","Psittaciformes","Psittaciformes","Papageien","Psittaciformes","Psitaciformes"],["Q430","an","m","Dinosaur","Dinosauria","Dinosauria","Dinosaurier","Dinosauria","Dinossauros"],["Q14332","an","m","Tyrannosaurus","Tyrannosaurus","Tyrannosaurus","Tyrannosaurus","Tyrannosaurus","Tiranossauro"],["Q9482","an","m","Squirrel","Sciuridae","Sciuridae","Hörnchen","Sciuridae","Esquilo"],["Q28425","an","m","Bat","Chiroptera","Chiroptera","Fledertiere","Chiroptera","Morcego"],["Q15343","an","h","Platypus","Ornithorynque","Ornithorhynchus anatinus","Schnabeltier","Ornithorhynchus anatinus","Ornitorrinco"],["Q22718","an","h","Axolotl","Axolotl","Ambystoma mexicanum","Axolotl","Ambystoma mexicanum","Ambystoma mexicanum"],["Q159426","an","h","Narwhal","Narval","Monodon monoceros","Narwal","Monodon monoceros","Narval"],["Q5194","an","h","Tardigrade","Tardigrada","Tardigrada","Bärtierchen","Tardigrada","Tardigrada"],["Q33602","an","h","Giant panda","Panda géant","Ailuropoda melanoleuca","Großer Panda","Ailuropoda melanoleuca","Panda-gigante"],["Q36101","an","h","Koala","Koala","Phascolarctos cinereus","Koala","Phascolarctos cinereus","Coala"],["Q37686","an","h","Chameleon","Chamaeleonidae","Chamaeleonidae","Chamäleons","Chamaeleonidae","Camaleão"],["Q40152","an","h","Octopus","Octopoda","Octopoda","Kraken","Octopoda","Polvo"],["Q30178","an","h","Jellyfish","Méduse (animal)","Medusozoa","Qualle","Medusa (zoologia)","Água-viva (animal)"],["Q74363","an","h","Seahorse","Hippocampe (poisson)","Hippocampus","Seepferdchen","Hippocampus","Cavalo-marinho"],["Q3901583","an","h","Flamingo","","Phoenicopteridae","Flamingos","Phoenicopteridae",""],["Q43624","an","h","Hummingbird","Trochilidae","Trochilidae","Kolibris","Trochilidae","Beija-flor"],["Q25420","an","h","Firefly","Lampyridae","Lampyridae","Leuchtkäfer","Lampyridae","Vaga-lume"],["Q25327","an","h","Coccinellidae","Coccinellidae","Coccinellidae","Marienkäfer","Coccinellidae","Joaninha"],["Q2274076","an","h","Sloth","Paresseux","Folivora","Faultiere","Folivora","Folivora"],["Q6120","an","h","Hedgehog","","Erinaceinae","Stacheligel","Erinaceinae",""],["Q41960","an","h","Red panda","Ailurus fulgens","Ailurus fulgens","Westlicher Kleiner Panda","Ailurus fulgens","Panda-vermelho"],["Q82037","an","h","Okapi","Okapi","Okapia johnstoni","Okapi","Okapia johnstoni","Ocapi"],["Q4504","an","h","Komodo dragon","Dragon de Komodo","Varanus komodoensis","Komodowaran","Varanus komodoensis","Dragão-de-komodo"],["Q42196","an","h","Blue whale","Baleine bleue","Balaenoptera musculus","Blauwal","Balaenoptera musculus","Baleia-azul"],["Q1536199","an","h","Manta ray","Manta (genre)","","","Manta (zoologia)",""],["Q161829","an","h","Emperor penguin","Manchot empereur","Aptenodytes forsteri","Kaiserpinguin","Aptenodytes forsteri","Pinguim-imperador"],["Q30197","an","h","Snow leopard","Panthère des neiges","Panthera uncia","Schneeleopard","Panthera uncia","Leopardo-das-neves"],["Q104840543","an","h","Armadillo","Tatou","","","","Cingulata"],["Q131538","an","h","Capybara","Hydrochoerus hydrochaeris","Hydrochoerus hydrochaeris","Capybara","Hydrochoerus hydrochaeris","Capivara"],["Q134015","an","h","Meerkat","Suricate","Suricata suricatta","Erdmännchen","Suricata suricatta","Suricata suricatta"],["Q1192405","an","h","Lemur","","Lemuroidea","Lemuren","",""],["Q1325045","an","h","Toucan","Ramphastidae","Ramphastidae","Tukane","Ramphastidae","Tucano"],["Q201251","an","h","Peafowl","Paon","","","","Pavão"],["Q25349","an","h","Starfish","Étoile de mer","Asteroidea","Seesterne","Asteroidea","Estrela-do-mar"],["Q3699044","an","h","Woolly mammoth","Mammouth laineux","Mammuthus primigenius","Wollhaarmammut","Mammuthus primigenius","Mamute-lanoso"],["Q43502","an","h","Dodo","Dodo (oiseau)","Raphus cucullatus","Dodo","Raphus cucullatus","Dodô"],["Q14384","an","h","Triceratops","Triceratops","Triceratops","Triceratops","Triceratops","Triceratops"],["Q14388","an","h","Stegosaurus","Stegosaurus","Stegosaurus","Stegosaurus","Stegosaurus","Stegosaurus"],["Q283","na","e","Water","Eau","Agua","Wasser","Acqua","Água"],["Q9430","na","e","Ocean","Océan","Océano","Ozean","Oceano","Oceano"],["Q4022","na","e","River","Rivière","Río","Fluss","Fiume","Rio"],["Q8502","na","e","Mountain","Montagne","Montaña","Berg","Montagna","Montanha"],["Q4421","na","e","Forest","Forêt","Bosque","Wald","Foresta","Floresta"],["Q8514","na","e","Desert","Désert","Desierto","Wüste","Deserto","Deserto"],["Q23442","na","e","Island","Île","Isla","Insel","Isola","Ilha"],["Q7925","na","e","Rain","Pluie","Lluvia","Regen","Pioggia","Chuva"],["Q7561","na","e","Snow","Neige","Nieve","Schnee","Neve","Neve"],["Q10884","na","e","Tree","Arbre","Árbol","Baum","Albero","Árvore"],["Q506","na","e","Flower","Fleur","Flor","Blüte","Fiore","Flor"],["Q8072","na","e","Volcano","Volcan","Volcán","Vulkan","Vulcano","Vulcão"],["Q11663","na","e","Weather","Temps (météorologie)","Tiempo atmosférico","Wetter","Tempo (meteorologia)","Tempo (meteorologia)"],["Q1052","na","m","Rainbow","Arc-en-ciel","Arcoíris","Regenbogen","Arcobaleno","Arco-íris"],["Q33741","na","m","Lightning","Foudre","Rayo","Blitz","Fulmine","Raio (meteorologia)"],["Q8081","na","m","Tornado","Tornade","Tornado","Tornado","Tromba d'aria","Tornado"],["Q7944","na","m","Earthquake","Séisme","Terremoto","Erdbeben","Terremoto","Sismo"],["Q35666","na","m","Glacier","Glacier","Glaciar","Gletscher","Ghiacciaio","Geleira"],["Q3783","na","m","Amazon River","Amazone (fleuve)","Río Amazonas","Amazonas","Rio delle Amazzoni","Rio Amazonas"],["Q513","na","m","Mount Everest","Everest","Monte Everest","Mount Everest","Everest","Monte Evereste"],["Q6583","na","m","Sahara","Sahara","Sahara","Sahara","Deserto del Sahara","Deserto do Saara"],["Q3392","na","m","Nile","Nil","Nilo","Nil","Nilo","Rio Nilo"],["Q177567","na","m","Amazon rainforest","Forêt amazonienne","Selva amazónica","Amazonas-Regenwald","","Amazônia"],["Q8074","na","m","Cloud","Nuage","Nube","Wolke","Nuvola","Nuvem"],["Q8094","na","m","Wind","Vent","Viento","Wind","Vento","Vento"],["Q11292","na","m","Coral reef","Récif corallien","Arrecife de coral","Korallenriff","Barriera corallina","Recife de coral"],["Q34038","na","m","Waterfall","Chute d'eau","Cascada","Wasserfall","Cascata",""],["Q35509","na","m","Cave","Grotte","Cueva","Höhle","Grotta","Caverna"],["Q23397","na","m","Lake","Lac","Lago","See","Lago","Lago"],["Q47568","na","m","Iceberg","Iceberg","Iceberg","Eisberg","Iceberg","Iceberg"],["Q34687","na","m","Rose","Rosier","Rosa","Rosen","Rosa (botanica)","Rosa"],["Q12004","na","m","Oak","Chêne","","Eichen","Quercus","Carvalho"],["Q643352","na","m","Grass","Herbe","","Gras","",""],["Q83093","na","m","Mushroom","Champignon","Seta","Fruchtkörper","Fungo epigeo","Cogumelo"],["Q40609","na","h","Aurora","Aurore polaire","Aurora polar","Polarlicht","Aurora polare","Aurora polar"],["Q83471","na","h","Geyser","Geyser","Géiser","Geysir","","Gêiser"],["Q177197","na","h","Stalactite","Stalactite","","","",""],["Q40614","na","h","Fossil","Fossile","Fósil","Fossil","Fossile","Fóssil"],["Q34221","na","h","Niagara Falls","Chutes du Niagara","Cataratas del Niágara","Niagarafälle","Cascate del Niagara","Cataratas do Niágara"],["Q39231","na","h","Mount Fuji","Mont Fuji","Monte Fuji","Fuji (Vulkan)","Fuji (monte)","Monte Fuji"],["Q118841","na","h","Grand Canyon","Grand Canyon","Gran Cañón","Grand Canyon","Grand Canyon","Grand Canyon"],["Q7343","na","h","Great Barrier Reef","Grande Barrière de corail","Gran Barrera de Coral","Great Barrier Reef","Grande barriera corallina","Grande Barreira de Coral"],["Q23883","na","h","Dead Sea","Mer Morte","Mar Muerto","Totes Meer","Mar Morto","Mar Morto"],["Q510","na","h","Mariana Trench","Fosse des Mariannes","Fosa de las Marianas","Marianengraben","Fossa delle Marianne","Fossa das Marianas"],["Q155825","na","h","Venus flytrap","Dionée attrape-mouche","Dionaea muscipula","Venusfliegenfalle","Dionaea muscipula","Dioneia"],["Q171497","na","h","Common sunflower","Tournesol","Helianthus annuus","Sonnenblume","Helianthus annuus","Girassol"],["Q93201","na","h","Tulip","Tulipe","Tulipa","Tulpen","Tulipa",""],["Q14560","na","h","Cactus","Cactaceae","Cactaceae","Kakteengewächse","Cactaceae","Cactáceas"],["Q670887","na","h","Bamboo","Bambusoideae","Bambusoideae","Bambus","Bambusoideae","Bambusoídeas"],["Q157991","na","h","Adansonia","Adansonia","Adansonia","Affenbrotbäume","Adansonia","Baobá"],["Q149851","na","h","Sequoiadendron giganteum","Séquoia géant","Sequoiadendron giganteum","Riesenmammutbaum","Sequoiadendron giganteum","Sequoiadendron giganteum"],["Q16528","na","h","Nelumbo nucifera","Nelumbo nucifera","Nelumbo nucifera","Indische Lotosblume","Nelumbo nucifera",""],["Q45776","na","h","Fjord","Fjord","Fiordo","Fjord","Fiordo",""],["Q37602","na","h","Hail","Grêle","Granizo","Hagel","Grandine","Granizo"],["Q37477","na","h","Fog","Brouillard","Niebla","Nebel","Nebbia",""],["Q42967","na","h","Monsoon","Mousson","Monzón","Monsun","Monsone","Monção"],["Q25391","na","h","Dune","Dune","Duna","Düne","Duna","Duna"],["Q525","sp","e","Sun","Soleil","Sol","Sonne","Sole","Sol"],["Q405","sp","e","Moon","Lune","Luna","Mond","Luna","Lua"],["Q2","sp","e","Earth","Terre","Tierra","Erde","Terra","Terra"],["Q523","sp","e","Star","Étoile","Estrella","Stern","Stella","Estrela"],["Q634","sp","e","Planet","Planète","Planeta","Planet","Pianeta","Planeta"],["Q544","sp","e","Solar System","Système solaire","Sistema solar","Sonnensystem","Sistema solare","Sistema Solar"],["Q1","sp","e","Universe","Univers","Universo","Universum","Universo","Universo"],["Q318","sp","e","Galaxy","Galaxie","Galaxia","Galaxie","Galassia","Galáxia"],["Q111","sp","m","Mars","Mars (planète)","Marte (planeta)","Mars (Planet)","Marte (astronomia)","Marte (planeta)"],["Q319","sp","m","Jupiter","Jupiter (planète)","Júpiter (planeta)","Jupiter (Planet)","Giove (astronomia)","Júpiter (planeta)"],["Q193","sp","m","Saturn","Saturne (planète)","Saturno (planeta)","Saturn (Planet)","Saturno (astronomia)","Saturno (planeta)"],["Q313","sp","m","Venus","Vénus (planète)","Venus (planeta)","Venus (Planet)","Venere (astronomia)","Vénus (planeta)"],["Q308","sp","m","Mercury (planet)","Mercure (planète)","Mercurio (planeta)","Merkur (Planet)","Mercurio (astronomia)","Mercúrio (planeta)"],["Q332","sp","m","Neptune","Neptune (planète)","Neptuno (planeta)","Neptun (Planet)","Nettuno (astronomia)","Netuno"],["Q324","sp","m","Uranus","Uranus (planète)","Urano (planeta)","Uranus (Planet)","Urano (astronomia)","Urano (planeta)"],["Q589","sp","m","Black hole","Trou noir","Agujero negro","Schwarzes Loch","Buco nero","Buraco negro"],["Q321","sp","m","Milky Way","Voie lactée","Vía Láctea","Milchstraße","Via Lattea","Via Láctea"],["Q3559","sp","m","Comet","Comète","Cometa","Komet","Cometa","Cometa"],["Q3863","sp","m","Asteroid","Astéroïde","Asteroide","Asteroid","Asteroide","Asteroide"],["Q11631","sp","m","Astronaut","Astronaute","Astronauta","Raumfahrer","Astronauta","Astronauta"],["Q25271","sp","m","International Space Station","Station spatiale internationale","Estación Espacial Internacional","Internationale Raumstation","Stazione spaziale internazionale","Estação Espacial Internacional"],["Q43653","sp","m","Apollo 11","Apollo 11","Apolo 11","Apollo 11","Apollo 11","Apollo 11"],["Q4213","sp","m","Telescope","Télescope","Telescopio","Teleskop","Telescopio","Telescópio"],["Q26540","sp","m","Satellite","Satellite artificiel","Satélite artificial","Satellit (Raumfahrt)","Satellite artificiale","Satélite artificial"],["Q323","sp","m","Big Bang","Big Bang","Big Bang","Urknall","Big Bang","Big Bang"],["Q3887","sp","m","Solar eclipse","Éclipse solaire","Eclipse solar","Sonnenfinsternis","Eclissi solare","Eclipse solar"],["Q8928","sp","m","Constellation","Constellation","Constelación","Sternbild","Costellazione","Constelação"],["Q23054","sp","h","Halley's Comet","Comète de Halley","Cometa Halley","Halleyscher Komet","Cometa di Halley","Cometa Halley"],["Q339","sp","h","Pluto","Pluton (planète naine)","Plutón (planeta enano)","Pluto","Plutone (astronomia)","Plutão"],["Q2513","sp","h","Hubble Space Telescope","Hubble (télescope spatial)","Telescopio espacial Hubble","Hubble-Weltraumteleskop","Telescopio spaziale Hubble","Telescópio espacial Hubble"],["Q60186","sp","h","Meteorite","Météorite","Meteorito","Meteorit","Meteorite","Meteorito"],["Q3937","sp","h","Supernova","Supernova","Supernova","Supernova","Supernova","Supernova"],["Q42372","sp","h","Nebula","Nébuleuse","Nebulosa","Nebel (Astronomie)","Nebulosa","Nebulosa"],["Q44559","sp","h","Exoplanet","Exoplanète","Planeta extrasolar","Exoplanet","Pianeta extrasolare","Exoplaneta"],["Q48806","sp","h","Space Shuttle","Navette spatiale américaine","Transbordador STS","Space Shuttle","Space Shuttle","Ônibus espacial"],["Q80811","sp","h","Sputnik 1","Spoutnik 1","Sputnik 1","Sputnik 1","Sputnik 1","Sputnik-1"],["Q48469","sp","h","Voyager 1","Voyager 1","Voyager 1","Voyager 1","Voyager 1","Voyager 1"],["Q2469","sp","h","Andromeda Galaxy","Galaxie d'Andromède","Galaxia de Andrómeda","Andromedagalaxie","Galassia di Andromeda","Galáxia de Andrômeda"],["Q520","sp","h","Olympus Mons","Olympus Mons","Olympus Mons","Olympus Mons","Olympus Mons","Monte Olimpo (Marte)"],["Q194","sp","h","Rings of Saturn","Anneaux de Saturne","Anillos de Saturno","Ringe des Saturn","Anelli di Saturno","Anéis de Saturno"],["Q3143","sp","h","Europa (moon)","Europe (lune)","Europa (satélite)","Europa (Mond)","Europa (astronomia)","Europa (satélite)"],["Q2565","sp","h","Titan (moon)","Titan (lune)","Titán (satélite)","Titan (Mond)","Titano (astronomia)","Titã (satélite)"],["Q186447","sp","h","James Webb Space Telescope","James Webb (télescope spatial)","Telescopio espacial James Webb","James-Webb-Weltraumteleskop","Telescopio spaziale James Webb","Telescópio Espacial James Webb"],["Q10460","sp","h","Big Dipper","","El Carro (asterismo)","Großer Bär","Grande Carro",""],["Q336","sc","e","Science","Science","Ciencia","Wissenschaft","Scienza","Ciência"],["Q395","sc","e","Mathematics","Mathématiques","Matemáticas","Mathematik","Matematica","Matemática"],["Q413","sc","e","Physics","Physique","Física","Physik","Fisica","Física"],["Q2329","sc","e","Chemistry","Chimie","Química","Chemie","Chimica","Química"],["Q420","sc","e","Biology","Biologie","Biología","Biologie","Biologia","Biologia"],["Q68","sc","e","Computer","Ordinateur","Computadora","Computer","Computer","Computador"],["Q75","sc","e","Internet","Internet","Internet","Internet","Internet","Internet"],["Q12725","sc","e","Electricity","Électricité","Electricidad","Elektrizität","Elettricità","Eletricidade"],["Q9128","sc","e","Light","Lumière","Luz","Licht","Luce","Luz"],["Q11379","sc","e","Energy","Énergie (physique)","Energía","Energie","Energia","Energia"],["Q11016","sc","e","Technology","Technologie","Tecnología","Technologie","Tecnologia","Tecnologia"],["Q7430","sc","m","DNA","Acide désoxyribonucléique","Ácido desoxirribonucleico","Desoxyribonukleinsäure","DNA","Ácido desoxirribonucleico"],["Q11982","sc","m","Photosynthesis","Photosynthèse","Fotosíntesis","Photosynthese","Fotosintesi clorofilliana","Fotossíntese"],["Q9121","sc","m","Atom","Atome","Átomo","Atom","Atomo","Átomo"],["Q11412","sc","m","Gravity","Gravitation","Gravedad","Gravitation","Interazione gravitazionale","Gravidade"],["Q3294789","sc","m","Magnetism","Magnétisme","Magnetismo","Magnetismus","Magnetismo","Magnetismo"],["Q11012","sc","m","Robot","Robot","Robot","Roboter","Robot","Robô"],["Q22645","sc","m","Smartphone","Smartphone","Teléfono inteligente","Smartphone","Smartphone","Smartphone"],["Q7889","sc","m","Video game","Jeu vidéo","Videojuego","Computerspiel","Videogioco","Jogo eletrônico"],["Q11035","sc","m","Telephone","Téléphone","Teléfono","Telefon","Telefono","Telefone"],["Q872","sc","m","Radio","Radiocommunication","Radiocomunicación","Funktechnik","Radio (elettronica)","Rádio"],["Q289","sc","m","Television","Télévision","Televisión","Fernsehen","Televisione","Televisão"],["Q144334","sc","m","Printing press","Presse typographique","Imprenta","Druckpresse","Torchio tipografico","Prensa móvel"],["Q446","sc","m","Wheel","Roue","Rueda","Rad","Ruota","Roda"],["Q34735","sc","m","Compass","Boussole","Brújula","Kompass","Bussola","Bússola"],["Q196538","sc","m","Microscope","Microscope","Microscopio","","Microscopio","Microscópio"],["Q10693","sc","m","Periodic table","Tableau périodique des éléments","Tabla periódica de los elementos","Periodensystem","Tavola periodica degli elementi","Tabela periódica"],["Q629","sc","m","Oxygen","Oxygène","Oxígeno","Sauerstoff","Ossigeno","Oxigénio"],["Q623","sc","m","Carbon","Carbone","Carbono","Kohlenstoff","Carbonio","Carbono"],["Q897","sc","m","Gold","Or","Oro","Gold","Oro","Ouro"],["Q677","sc","m","Iron","Fer","Hierro","Eisen","Ferro","Ferro"],["Q12760","sc","m","Steam engine","Machine à vapeur","Máquina de vapor","Dampfmaschine","Motore a vapore","Motor a vapor"],["Q47616","sc","m","Incandescent light bulb","Lampe à incandescence","Lámpara incandescente","Glühlampe","Lampada a incandescenza","Lâmpada incandescente"],["Q267298","sc","m","Electric battery","Pile électrique","Batería (electricidad)","Batterie (Elektrotechnik)","Pila (elettrotecnica)","Bateria (eletricidade)"],["Q38867","sc","m","Laser","Laser","Láser","Laser","Laser","Laser"],["Q31087","sc","m","Calculator","Calculatrice","Calculadora","Taschenrechner","Calcolatrice","Calculadora"],["Q15328","sc","m","Camera","Caméra","Cámara fotográfica","","","Câmera"],["Q376","sc","m","Clock","Horloge","Reloj","Uhr","Orologio","Relógio"],["Q646","sc","m","Thermometer","Thermomètre","Termómetro","Thermometer","Termometro","Termômetro"],["Q5283","sc","m","Diamond","Diamant","Diamante","Diamant","Diamante","Diamante"],["Q35197","sc","m","Mirror","Miroir","Espejo","Spiegel","Specchio","Espelho"],["Q79897","sc","h","Morse code","Code Morse international","Código morse","Morsecode","Codice Morse","Código Morse"],["Q79894","sc","h","Braille","Braille","Braille","Brailleschrift","Braille","Braille"],["Q856","sc","h","Barcode","Code-barres","Código de barras","Strichcode","Codice a barre","Código de barras"],["Q12203","sc","h","QR code","Code QR","Código QR","QR-Code","Codice QR","Código QR"],["Q1049294","sc","h","Emoji","Émoji","Emoji","Emoji","Emoji","Emoji"],["Q15411420","sc","h","Velcro","Fermeture autoagrippante","Cierre de gancho y bucle","Klettverschluss","Chiusura a strappo",""],["Q101761","sc","h","Zipper","Fermeture éclair","Cremallera (indumentaria)","Reißverschluss","Cerniera lampo",""],["Q12806","sc","h","Abacus","Abaque (calcul)","Ábaco","Abakus (Rechenhilfsmittel)","Abaco","Ábaco"],["Q80793","sc","h","Sundial","Cadran solaire","Reloj de sol","Sonnenuhr","Meridiana","Relógio de sol"],["Q180049","sc","h","Kaleidoscope","Kaléidoscope","","Kaleidoskop","",""],["Q47043","sc","h","Rubik's Cube","Rubik's Cube","Cubo de Rubik","Zauberwürfel","Cubo di Rubik","Cubo de Rubik"],["Q527628","sc","h","Holography","Holographie","Holografía","Holografie","Olografia","Holografia"],["Q217941","sc","h","Solar panel","Capteur solaire photovoltaïque","Panel fotovoltaico","Solarmodul","Pannello fotovoltaico","Painel solar fotovoltaico"],["Q49833","sc","h","Wind turbine","Éolienne","Aeroturbina","Windkraftanlage","Turbina eolica","Aerogerador"],["Q229367","sc","h","3D printing","Impression 3D","Impresión 3D","3D-Druck","Stampa 3D","Impressão 3D"],["Q167","sc","h","Pi","Pi","Número π","Kreiszahl","Pi greco","Pi"],["Q23835349","sc","h","Fibonacci sequence","Suite de Fibonacci","Sucesión de Fibonacci","Fibonacci-Folge","Successione di Fibonacci","Sequência de Fibonacci"],["Q49008","sc","h","Prime number","Nombre premier","Número primo","Primzahl","Numero primo","Número primo"],["Q160047","sc","h","Maglev","Train à sustentation magnétique","Tren de levitación magnética","Magnetschwebebahn","Treno a levitazione magnetica","Maglev"],["Q12190","sc","h","Penicillin","Pénicilline","Penicilina","Penicilline","Penicillina","Penicilina"],["Q560","sc","h","Helium","Hélium","Helio","Helium","Elio","Hélio"],["Q43533","sc","h","Crystal","Cristal","Cristal","Kristall","Cristallo","Cristal"],["Q20702","sc","h","Pendulum","Pendule (physique)","Péndulo","Pendel","Pendolo","Pêndulo"],["Q40164","sc","h","Lever","Levier (mécanique)","Palanca","Hebel (Physik)","Leva (fisica)",""],["Q48378","sc","h","Pulley","Poulie","Polea","","",""],["Q7802","fo","e","Bread","Pain","Pan","Brot","Pane","Pão"],["Q5090","fo","e","Rice","Riz","Arroz","Reis","Riso (alimento)","Arroz"],["Q8495","fo","e","Milk","Lait","Leche","Milch","Latte","Leite"],["Q3314483","fo","e","Fruit","Fruit (alimentation)","Fruta","Obst","Frutta",""],["Q11004","fo","e","Vegetable","Légume","Verdura","Gemüse","",""],["Q195","fo","e","Chocolate","Chocolat","Chocolate","Schokolade","Cioccolato","Chocolate"],["Q10943","fo","e","Cheese","Fromage","Queso","Käse","Formaggio","Queijo"],["Q89","fo","e","Apple","Pomme","Manzana","Kulturapfel","Mela","Maçã"],["Q11002","fo","e","Sugar","Sucre","Azúcar","Zucker","","Açúcar"],["Q6097","fo","e","Tea","Thé","Té","Tee","Tè","Chá"],["Q8486","fo","e","Coffee","Café","Café","Kaffee","Caffè","Café"],["Q177","fo","m","Pizza","Pizza","Pizza","Pizza","Pizza","Pizza"],["Q178","fo","m","Pasta","Pâtes alimentaires","Pasta","Pasta","Pasta",""],["Q503","fo","m","Banana","Banane","Banana","Bananen","Banana","Banana"],["Q13191","fo","m","Orange (fruit)","Orange (fruit)","Naranja (fruta)","Orange (Frucht)","Citrus × sinensis","Laranja"],["Q13158","fo","m","Strawberry","","Fragaria × ananassa","Gartenerdbeere","Fragaria × ananassa","Morango"],["Q10998","fo","m","Potato","Pomme de terre","Solanum tuberosum","Kartoffel","Solanum tuberosum","Batata"],["Q23501","fo","m","Tomato","Tomate","Solanum lycopersicum","Tomate","Solanum lycopersicum","Tomate"],["Q11575","fo","m","Maize","Maïs","Zea mays","Mais","Zea mays","Milho"],["Q10987","fo","m","Honey","Miel","Miel","Honig","Miele","Mel"],["Q13233","fo","m","Ice cream","Crème glacée","Helado","Speiseeis","Gelato","Sorvete"],["Q13276","fo","m","Cake","","Pastel","","","Bolo"],["Q11254","fo","m","Salt","Sel alimentaire","Sal común","Speisesalz","Sale da cucina","Sal de cozinha"],["Q93165","fo","m","Olive oil","Huile d'olive","Aceite de oliva","Olivenöl","Olio di oliva","Azeite"],["Q34172","fo","m","Butter","Beurre","Mantequilla","Butter","Burro","Manteiga"],["Q44541","fo","m","Pancake","Pancake","Panqueque","Pfannkuchen","Pancake",""],["Q6663","fo","m","Hamburger","Hamburger","Hamburguesa","Hamburger","Hamburger (panino)","Hambúrguer"],["Q28803","fo","m","Sandwich","Sandwich","Sándwich","Sandwich","Sandwich","Sanduíche"],["Q41415","fo","m","Soup","Soupe","Sopa","Suppe","",""],["Q10978","fo","m","Grape","Raisin","Uva","Weintraube","Uva","Uva"],["Q500","fo","m","Lemon","Citronnier","Citrus × limon","Zitrone","Citrus × limon","Limão"],["Q81","fo","m","Carrot","Carotte","Daucus carota subsp. sativus","Karotte","Daucus carota","Cenoura"],["Q15645384","fo","m","Wheat","Blé","Triticum","Weizen","Triticum","Trigo"],["Q46383","fo","h","Sushi","Sushi","Sushi","Sushi","Sushi","Sushi"],["Q207832","fo","h","Croissant","Croissant (viennoiserie)","Cruasán","Croissant","Croissant",""],["Q165112","fo","h","Popcorn","Pop-corn","Palomitas de maíz","Popcorn","Popcorn","Pipoca"],["Q375","fo","h","Waffle","Gaufre","Gofre","Waffel","",""],["Q160525","fo","h","Pretzel","Bretzel","","Brezel","Brezel",""],["Q402563","fo","h","Maple syrup","Sirop d'érable","Jarabe de arce","Ahornsirup","Sciroppo d'acero","Xarope de ácer"],["Q13241","fo","h","Vanilla","Vanille","Vanilla planifolia","Vanille (Gewürz)","","Baunilha"],["Q28165","fo","h","Cinnamon","Cannelle","Canela","Zimt","Cinnamomum verum",""],["Q37153","fo","h","Avocado","Avocatier","Persea americana","Avocado","Persea americana","Persea americana"],["Q1493","fo","h","Pineapple","Ananas","Ananas comosus","Ananas","Ananas comosus","Ananás"],["Q3342808","fo","h","Coconut","Noix de coco","Coco","","",""],["Q37383","fo","h","Peanut","Arachide","Arachis hypogaea","Erdnuss","Arachis hypogaea","Amendoim"],["Q208172","fo","h","Baguette","Baguette (pain)","Baguette","Baguette","",""],["Q212121","fo","h","Paella","Paella","Paella","Paella","Paella","Paelha"],["Q191655","fo","h","Taco","Taco","Taco","","",""],["Q234646","fo","h","Ramen","Rāmen","Ramen","Ramen","Ramen",""],["Q141898","fo","h","Kimchi","Kimchi","Kimchi","Kimchi","Kimchi","Kimchi"],["Q169","fo","h","Mango","Mangue","Mango (fruta)","Mango","","Manga (fruta)"],["Q13194","fo","h","Kiwifruit","Kiwi","Kiwi","Kiwifrucht","Kiwi (frutto)","Actinidia deliciosa"],["Q13188","fo","h","Pomegranate","Grenadier commun","Punica granatum","Granatapfel","Punica granatum","Romã"],["Q25434","fo","h","Saffron","Safran (épice)","Crocus sativus","","Zafferano (spezia)","Crocus sativus"],["Q272198","fo","h","Marshmallow","Guimauve (confiserie)","Malvavisco","Marshmallow","Marshmallow",""],["Q12200","fo","h","Crêpe","Crêpe","Crepe","Crêpe","Crespella",""],["Q12478","fo","h","Macaron","Macaron","Macarrón (galleta)","Macaron","Macaron",""],["Q1362405","fo","h","Gelato","","Gelato","","Gelato",""],["Q1854639","fo","h","Dumpling","","Dumpling","","",""],["Q20026","fo","h","Spaghetti","Spaghetti","Espagueti","Spaghetti","Spaghetti","Espaguete"],["Q638","ar","e","Music","Musique","Música","Musik","Musica","Música"],["Q11629","ar","e","Painting","Peinture (art)","Pintura","Malerei","Pittura","Pintura"],["Q571","ar","e","Book","Livre","Libro","Buch","Libro","Livro"],["Q11424","ar","e","Film","Film (cinéma)","Película","","Film","Filme"],["Q11639","ar","e","Dance","Danse","Danza","Tanz","Danza","Dança"],["Q735","ar","e","Art","Art","Arte","Kunst","Arte","Arte"],["Q11635","ar","e","Theatre","Théâtre","Teatro","Theater","Teatro","Teatro"],["Q482","ar","e","Poetry","Poésie","Poesía","Poesie","Poesia","Poesia"],["Q5994","ar","m","Piano","Piano","Piano","Klavier","Pianoforte","Piano"],["Q6607","ar","m","Guitar","Guitare","Guitarra","Gitarre","Chitarra","Guitarra"],["Q8355","ar","m","Violin","Violon","Violín","Violine","Violino","Violino"],["Q11404","ar","m","Drum","Tambour (instrument)","Tambor","Trommel","Tamburo","Tambor"],["Q42998","ar","m","Orchestra","Orchestre","Orquesta","Orchester","Orchestra","Orquestra"],["Q1344","ar","m","Opera","Opéra","Ópera","Oper","Opera lirica","Ópera"],["Q41425","ar","m","Ballet","Ballet","Ballet","Ballett","Balletto","Balé"],["Q11634","ar","m","Sculpture","Sculpture","Escultura","Bildhauerkunst","Scultura","Escultura"],["Q11633","ar","m","Photography","Photographie","Fotografía","Fotografie","Fotografia","Fotografia"],["Q1004","ar","m","Comics","Bande dessinée","Historieta","Comic","Fumetto","Banda desenhada"],["Q11425","ar","m","Animation","Animation (audiovisuel)","Animación","Animation","Animazione","Animação"],["Q11399","ar","m","Rock music","Rock","Rock","Rockmusik","Rock","Rock"],["Q8341","ar","m","Jazz","Jazz","Jazz","Jazz","Jazz","Jazz"],["Q12418","ar","m","Mona Lisa","La Joconde","La Gioconda","Mona Lisa","Gioconda","Mona Lisa"],["Q45585","ar","m","The Starry Night","La Nuit étoilée (1889)","La noche estrellada","Sternennacht","Notte stellata","A Noite Estrelada"],["Q8337","ar","m","Harry Potter","Harry Potter","Harry Potter","Harry Potter","Harry Potter","Harry Potter"],["Q8261","ar","m","Novel","Roman (littérature)","Novela","Roman","Romanzo","Romance"],["Q699","ar","m","Fairy tale","Conte merveilleux","Cuento de hadas","Märchen","Fiaba","Conto de fadas"],["Q47928","ar","m","Circus","Cirque","Circo","Zirkus","Circo","Circo"],["Q11642","ar","m","Pottery","Poterie","Alfarería","Töpferei","Ceramica","Olaria"],["Q8347","ar","h","Bagpipes","Cornemuse","Gaita","Sackpfeife","","Gaita de fole"],["Q189388","ar","h","Didgeridoo","Didjeridoo","Didyeridú","Didgeridoo","Didgeridoo",""],["Q9798","ar","h","Saxophone","Saxophone","Saxofón","Saxophon","Sassofono","Saxofone"],["Q47369","ar","h","Harp","Harpe","Arpa","Harfe","Arpa","Harpa"],["Q79838","ar","h","Accordion","Accordéon","Acordeón","Akkordeon","Fisarmonica","Acordeão"],["Q61285","ar","h","Ukulele","Ukulélé","Ukelele","Ukulele","Ukulele","Ukulele"],["Q165666","ar","h","Xylophone","Xylophone","Xilófono","Xylophon","Xilofono",""],["Q133067","ar","h","Mosaic","Mosaïque","Mosaico","Mosaik","Mosaico","Mosaico"],["Q1473346","ar","h","Stained glass","Vitrail","Vitral","","Vetrata","Vitral"],["Q37707","ar","h","Haiku","Haïku","Haiku","Haiku","Haiku","Haiku"],["Q12681","ar","h","Calligraphy","Calligraphie","Caligrafía","Kalligrafie","Calligrafia","Caligrafia"],["Q588750","ar","h","Puppetry","Théâtre de marionnettes","Teatro de títeres","Puppentheater","Teatro di figura","Teatro de fantoches"],["Q40415","ar","h","Impressionism","Impressionnisme","Impresionismo","Impressionismus","Impressionismo","Impressionismo"],["Q25338","ar","h","The Little Prince","Le Petit Prince","El principito","Der kleine Prinz","Il piccolo principe","Le Petit Prince"],["Q480","ar","h","Don Quixote","Don Quichotte","Don Quijote de la Mancha","Don Quijote","Don Chisciotte della Mancia","Dom Quixote"],["Q193705","ar","h","The Nutcracker","Casse-Noisette","El cascanueces","Der Nussknacker","Lo schiaccianoci",""],["Q12016","ar","h","The Four Seasons (Vivaldi)","Les Quatre Saisons","Las cuatro estaciones","Die vier Jahreszeiten","Le quattro stagioni",""],["Q83357","ar","h","Origami","Origami","Origami","Origami","Origami","Origâmi"],["Q6502703","ar","h","Pinocchio","Pinocchio","Pinocho","Pinocchio","Pinocchio","Pinóquio"],["Q92640","ar","h","Alice's Adventures in Wonderland","Les Aventures d'Alice au pays des merveilles","Las aventuras de Alicia en el país de las maravillas","Alice im Wunderland","Le avventure di Alice nel Paese delle Meraviglie","Alice no País das Maravilhas"],["Q11841","ar","h","Cinderella","Cendrillon","La Cenicienta","Aschenputtel","Cenerentola","Cinderela"],["Q744536","ar","h","The Adventures of Tintin","Les Aventures de Tintin","Las aventuras de Tintín","Tim und Struppi","Le avventure di Tintin","As Aventuras de Tintim"],["Q42490","ar","h","Asterix","Astérix","Astérix el Galo","Asterix","Asterix","Asterix"],["Q11934","ar","h","Mickey Mouse","Mickey Mouse","Mickey Mouse","Micky Maus","Topolino","Mickey Mouse"],["Q864","ar","h","Pokémon","Pokémon","Pokémon","Pokémon","Pokémon","Pokémon"],["Q4802838","ar","h","Super Mario","Super Mario","Super Mario","Super Mario","Super Mario","Super Mario"],["Q11768","hi","e","Ancient Egypt","Égypte antique","Antiguo Egipto","Altes Ägypten","Antico Egitto","Antigo Egito"],["Q2277","hi","e","Roman Empire","Empire romain","Imperio romano","Römische Kaiserzeit","Impero romano","Império Romano"],["Q11772","hi","e","Ancient Greece","Grèce antique","Antigua Grecia","Antikes Griechenland","Antica Grecia","Grécia Antiga"],["Q12554","hi","e","Middle Ages","Moyen Âge","Edad Media","Mittelalter","Medioevo","Idade Média"],["Q4692","hi","e","Renaissance","Renaissance","Renacimiento","Renaissance","Rinascimento","Renascimento"],["Q2269","hi","e","Industrial Revolution","Révolution industrielle","Revolución Industrial","Industrielle Revolution","Rivoluzione industriale","Revolução Industrial"],["Q12567","hi","m","Vikings","Vikings","Vikingo","Wikinger","Vichinghi","Vikings"],["Q37110","hi","m","Pharaoh","Pharaon","Faraón","Pharao","Faraone","Faraó"],["Q102083","hi","m","Knight","Chevalier (chevalerie)","Caballero","Ritter","Cavaliere","Cavaleiro"],["Q23413","hi","m","Castle","Château fort","Castillo","Burg","Castello","Castelo"],["Q38142","hi","m","Samurai","Samouraï","Samurái","Samurai","Samurai","Samurai"],["Q2608489","hi","m","Aztec Empire","Empire aztèque","Imperio azteca","Aztekenreich","Impero azteco",""],["Q28573","hi","m","Inca Empire","Empire inca","Imperio incaico","Inkareich","Impero inca","Império Inca"],["Q28567","hi","m","Maya civilization","Civilisation maya","Cultura maya","Maya-Zivilisation","Maya","Civilização maia"],["Q12544","hi","m","Byzantine Empire","Empire byzantin","Imperio bizantino","Byzantinisches Reich","Impero bizantino","Império Bizantino"],["Q11759","hi","m","Stone Age","Âge de la pierre","Edad de Piedra","Steinzeit","Età della pietra","Idade da Pedra"],["Q11761","hi","m","Bronze Age","Âge du bronze","Edad del Bronce","Bronzezeit","Età del bronzo","Idade do Bronze"],["Q11767","hi","m","Mesopotamia","Mésopotamie","Mesopotamia","Mesopotamien","Mesopotamia","Mesopotâmia"],["Q36288","hi","m","Silk Road","Route de la soie","Ruta de la Seda","Seidenstraße","Via della seta","Rota da Seda"],["Q133641","hi","m","Age of Discovery","Grandes découvertes","Era de los Descubrimientos","Zeitalter der Entdeckungen","Età delle scoperte","Era dos Descobrimentos"],["Q8409","hi","m","Alexander the Great","Alexandre le Grand","Alejandro Magno","Alexander der Große","Alessandro Magno","Alexandre, o Grande"],["Q489772","hi","m","Seven Wonders of the Ancient World","Sept Merveilles du monde","Siete maravillas del mundo antiguo","Weltwunder","Sette meraviglie del mondo","Sete maravilhas do mundo"],["Q48584","hi","h","Rosetta Stone","Pierre de Rosette","Piedra de Rosetta","Stein von Rosette","Stele di Rosetta","Pedra de Roseta"],["Q12154","hi","h","Tutankhamun","Toutânkhamon","Tutankamón","Tutanchamun","Tutankhamon","Tutancâmon"],["Q47672","hi","h","Terracotta Army","Armée de terre cuite","Guerreros de terracota","Mausoleum Qin Shihuangdis","Esercito di terracotta","Exército de terracota"],["Q43332","hi","h","Pompeii","Pompéi","Pompeya","Pompeji","Pompei (città antica)","Pompeia"],["Q50193","hi","h","Trojan Horse","Cheval de Troie","Caballo de Troya","Trojanisches Pferd","Cavallo di Troia","Cavalo de Troia"],["Q41931","hi","h","Hanging Gardens of Babylon","Jardins suspendus de Babylone","Jardines Colgantes de Babilonia","Hängende Gärten der Semiramis","Giardini pensili di Babilonia","Jardins Suspensos da Babilónia"],["Q435","hi","h","Library of Alexandria","Bibliothèque d'Alexandrie","Biblioteca de Alejandría","Bibliothek von Alexandria","Biblioteca di Alessandria","Biblioteca de Alexandria"],["Q12519","hi","h","Magna Carta","Magna Carta","Carta Magna","Magna Carta","Magna Carta","Magna Carta"],["Q187483","hi","h","Bayeux Tapestry","Tapisserie de Bayeux","Tapiz de Bayeux","Teppich von Bayeux","Arazzo di Bayeux","Tapeçaria de Bayeux"],["Q43244","hi","h","Lighthouse of Alexandria","Phare d'Alexandrie","Faro de Alejandría","Pharos von Alexandria","Faro di Alessandria","Farol de Alexandria"],["Q41553","hi","h","Colossus of Rhodes","Colosse de Rhodes","Coloso de Rodas","Koloss von Rhodos","Colosso di Rodi","Colosso de Rodes"],["Q25173","hi","h","Titanic","Titanic","RMS Titanic","Titanic (Schiff)","RMS Titanic","RMS Titanic"],["Q187093","hi","h","Mayflower","Mayflower","Mayflower","Mayflower","Mayflower",""],["Q132659","hi","h","Egyptian hieroglyphs","Écriture hiéroglyphique égyptienne","Jeroglíficos egipcios","Ägyptische Hieroglyphen","Geroglifici egizi","Hieróglifos egípcios"],["Q401","hi","h","Cuneiform","Écriture cunéiforme","Escritura cuneiforme","Keilschrift","Scrittura cuneiforme","Escrita cuneiforme"],["Q93304","hi","h","Code of Hammurabi","Code de Hammurabi","Código de Hammurabi","Codex Hammurapi","Codice di Hammurabi","Código de Hamurabi"],["Q3044","hi","h","Charlemagne","Charlemagne","Carlomagno","Karl der Große","Carlo Magno","Carlos Magno"],["Q90","pl","e","Paris","Paris","París","Paris","Parigi","Paris"],["Q84","pl","e","London","Londres","Londres","London","Londra","Londres"],["Q220","pl","e","Rome","Rome","Roma","Rom","Roma","Roma"],["Q60","pl","e","New York City","New York","Nueva York","New York City","New York","Nova Iorque"],["Q1490","pl","e","Tokyo","Tokyo","Tokio","Präfektur Tokio","Tokyo","Tóquio"],["Q46","pl","e","Europe","Europe","Europa","Europa","Europa","Europa"],["Q15","pl","e","Africa","Afrique","África","Afrika","Africa","África"],["Q48","pl","e","Asia","Asie","Asia","Asien","Asia","Ásia"],["Q49","pl","e","North America","Amérique du Nord","América del Norte","Nordamerika","America del Nord","América do Norte"],["Q18","pl","e","South America","Amérique du Sud","América del Sur","Südamerika","America meridionale","América do Sul"],["Q51","pl","e","Antarctica","Antarctique","Antártida","Antarktika","Antartide","Antártida"],["Q25322","pl","e","Arctic","Arctique","Ártico","Arktis","Artide","Ártico"],["Q64","pl","e","Berlin","Berlin","Berlín","Berlin","Berlino","Berlim"],["Q2807","pl","e","Madrid","Madrid","Madrid","Madrid","Madrid","Madrid"],["Q597","pl","e","Lisbon","Lisbonne","Lisboa","Lissabon","Lisbona","Lisboa"],["Q243","pl","m","Eiffel Tower","Tour Eiffel","Torre Eiffel","Eiffelturm","Torre Eiffel","Torre Eiffel"],["Q12501","pl","m","Great Wall of China","Grande Muraille","Gran Muralla china","Chinesische Mauer","Grande muraglia cinese","Grande Muralha da China"],["Q9202","pl","m","Statue of Liberty","Statue de la Liberté","Estatua de la Libertad","Freiheitsstatue","Statua della Libertà","Estátua da Liberdade"],["Q10285","pl","m","Colosseum","Colisée","Coliseo","Kolosseum","Colosseo","Coliseu"],["Q12508","pl","m","Giza pyramid complex","Pyramides de Gizeh","Necrópolis de Guiza","Pyramiden von Gizeh","",""],["Q9141","pl","m","Taj Mahal","Taj Mahal","Taj Mahal","Taj Mahal","Taj Mahal","Taj Mahal"],["Q41225","pl","m","Big Ben","Big Ben","Big Ben","Big Ben","Big Ben","Big Ben"],["Q19675","pl","m","Louvre","Musée du Louvre","Museo del Louvre","Louvre","Museo del Louvre","Museu do Louvre"],["Q641","pl","m","Venice","Venise","Venecia","Venedig","Venezia","Veneza"],["Q39054","pl","m","Leaning Tower of Pisa","Tour de Pise","Torre de Pisa","Schiefer Turm von Pisa","Torre di Pisa","Torre de Pisa"],["Q45178","pl","m","Sydney Opera House","Opéra de Sydney","Ópera de Sídney","Sydney Opera House","Teatro dell'Opera di Sydney","Ópera de Sydney"],["Q44440","pl","m","Golden Gate Bridge","Pont du Golden Gate","Puente Golden Gate","Golden Gate Bridge","Golden Gate Bridge","Ponte Golden Gate"],["Q676203","pl","m","Machu Picchu","Machu Picchu","Machu Picchu","Machu Picchu","Machu Picchu","Machu Picchu"],["Q39671","pl","m","Stonehenge","Stonehenge","Stonehenge","Stonehenge","Stonehenge","Stonehenge"],["Q131013","pl","m","Acropolis of Athens","Acropole d'Athènes","Acrópolis de Atenas","Akropolis (Athen)","Acropoli di Atene","Acrópole de Atenas"],["Q10288","pl","m","Parthenon","Parthénon","Partenón","Parthenon","Partenone","Partenon"],["Q2981","pl","m","Notre-Dame de Paris","Cathédrale Notre-Dame de Paris","Catedral de Notre Dame de París","Kathedrale Notre-Dame de Paris","Cattedrale di Notre-Dame","Catedral de Notre-Dame de Paris"],["Q48435","pl","m","Sagrada Família","Sagrada Família","Templo Expiatorio de la Sagrada Familia","Sagrada Família","Sagrada Família","Templo Expiatório da Sagrada Família"],["Q42182","pl","m","Buckingham Palace","Palais de Buckingham","Palacio de Buckingham","Buckingham Palace","Buckingham Palace","Palácio de Buckingham"],["Q11259","pl","m","Times Square","Times Square","Times Square","Times Square","Times Square","Times Square"],["Q34006","pl","m","Hollywood, Los Angeles","Hollywood","Hollywood","Hollywood","Hollywood","Hollywood"],["Q8678","pl","m","Rio de Janeiro","Rio de Janeiro","Río de Janeiro","Rio de Janeiro","Rio de Janeiro","Rio de Janeiro"],["Q727","pl","m","Amsterdam","Amsterdam","Ámsterdam","Amsterdam","Amsterdam","Amesterdão"],["Q1492","pl","m","Barcelona","Barcelone","Barcelona","Barcelona","Barcellona","Barcelona"],["Q1741","pl","m","Vienna","Vienne (Autriche)","Viena","Wien","Vienna","Viena"],["Q1085","pl","m","Prague","Prague","Praga","Prag","Praga","Praga"],["Q406","pl","m","Istanbul","Istanbul","Estambul","Istanbul","Istanbul","Istambul"],["Q85","pl","m","Cairo","Le Caire","El Cairo","Kairo","Il Cairo","Cairo"],["Q956","pl","m","Beijing","Pékin","Pekín","Peking","Pechino","Pequim"],["Q3130","pl","m","Sydney","Sydney","Sídney","Sydney","Sydney","Sydney"],["Q1489","pl","m","Mexico City","Mexico","Ciudad de México","Mexiko-Stadt","Città del Messico","Cidade do México"],["Q1486","pl","m","Buenos Aires","Buenos Aires","Buenos Aires","Buenos Aires","Buenos Aires","Buenos Aires"],["Q20350","pl","h","Moai","Moaï","Moái","Moai","Moai","Moai"],["Q43473","pl","h","Angkor Wat","Angkor Vat","Angkor Wat","Angkor Wat","Angkor Wat","Angkor Wat"],["Q5788","pl","h","Petra","Pétra","Petra","Petra (Jordanien)","Petra (Giordania)","Petra"],["Q5859","pl","h","Chichen Itza","Chichén Itzá","Chichén Itzá","Chichén Itzá","Chichén Itzá","Chichén Itzá"],["Q4152","pl","h","Neuschwanstein Castle","Château de Neuschwanstein","Neuschwanstein","Schloss Neuschwanstein","Castello di Neuschwanstein","Castelo de Neuschwanstein"],["Q20892","pl","h","Mont-Saint-Michel","Le Mont-Saint-Michel","Monte Saint-Michel (comuna)","Le Mont-Saint-Michel","Le Mont-Saint-Michel","Monte Saint-Michel"],["Q47476","pl","h","Alhambra","Alhambra (Grenade)","Alhambra","Alhambra","Alhambra","Alhambra"],["Q2946","pl","h","Palace of Versailles","Château de Versailles","Palacio de Versalles","Schloss Versailles","Reggia di Versailles","Palácio de Versalhes"],["Q83125","pl","h","Tower Bridge","Tower Bridge","Puente de la Torre","Tower Bridge","Tower Bridge","Ponte da Torre"],["Q82425","pl","h","Brandenburg Gate","Porte de Brandebourg","Puerta de Brandeburgo","Brandenburger Tor","Porta di Brandeburgo","Portão de Brandemburgo"],["Q64436","pl","h","Arc de Triomphe","Arc de triomphe de l'Étoile","Arco de Triunfo de París","Arc de Triomphe de l’Étoile","Arco di Trionfo (Parigi)","Arco do Triunfo (França)"],["Q12495","pl","h","Burj Khalifa","Burj Khalifa","Burj Khalifa","Burj Khalifa","Burj Khalifa","Burj Khalifa"],["Q9188","pl","h","Empire State Building","Empire State Building","Empire State Building","Empire State Building","Empire State Building","Empire State Building"],["Q80290","pl","h","Forbidden City","Cité interdite","Ciudad Prohibida","Verbotene Stadt","Città Proibita","Cidade Proibida"],["Q130958","pl","h","Great Sphinx of Giza","Sphinx de Gizeh","Gran Esfinge de Guiza","Große Sphinx von Gizeh","Grande Sfinge di Giza","Grande Esfinge de Gizé"],["Q185382","pl","h","Trevi Fountain","Fontaine de Trevi","Fontana di Trevi","Trevi-Brunnen","Fontana di Trevi","Fontana di Trevi"],["Q180901","pl","h","Atomium","Atomium","Atomium","Atomium","",""],["Q1374","pl","h","Matterhorn","Cervin","Cervino","Matterhorn","Cervino","Matterhorn"],["Q583","pl","h","Mont Blanc","Mont Blanc","Mont Blanc","Mont Blanc","Monte Bianco","Monte Branco"],["Q7296","pl","h","Mount Kilimanjaro","Kilimandjaro","Kilimanjaro","Kilimandscharo","Kilimangiaro","Quilimanjaro"],["Q38095","pl","h","Galápagos Islands","Îles Galápagos","Islas Galápagos","Galapagosinseln","Galápagos","Galápagos"],["Q33910","pl","h","Uluru","Uluru/Ayers Rock","Uluru","Uluru","Uluṟu","Uluru"],["Q5513","pl","h","Lake Baikal","Lac Baïkal","Lago Baikal","Baikalsee","Lago Bajkal","Lago Baical"],["Q43278","pl","h","Victoria Falls","Chutes Victoria","Cataratas Victoria","Victoriafälle","Cascate Vittoria","Cataratas de Vitória"],["Q36332","pl","h","Iguazu Falls","Chutes d'Iguazú","Cataratas del Iguazú","Iguazú-Wasserfälle","","Cataratas do Iguaçu"],["Q351","pl","h","Yellowstone National Park","Parc national de Yellowstone","Parque nacional de Yellowstone","Yellowstone-Nationalpark","Parco nazionale di Yellowstone","Parque Nacional de Yellowstone"],["Q14452","pl","h","Easter Island","Île de Pâques","Isla de Pascua","Osterinsel","Isola di Pasqua","Ilha de Páscoa"],["Q937","pe","m","Albert Einstein","Albert Einstein","Albert Einstein","Albert Einstein","Albert Einstein","Albert Einstein"],["Q935","pe","m","Isaac Newton","Isaac Newton","Isaac Newton","Isaac Newton","Isaac Newton","Isaac Newton"],["Q7186","pe","m","Marie Curie","Marie Curie","Marie Curie","Marie Curie","Marie Curie","Marie Curie"],["Q762","pe","m","Leonardo da Vinci","Léonard de Vinci","Leonardo da Vinci","Leonardo da Vinci","Leonardo da Vinci","Leonardo da Vinci"],["Q254","pe","m","Wolfgang Amadeus Mozart","Wolfgang Amadeus Mozart","Wolfgang Amadeus Mozart","Wolfgang Amadeus Mozart","Wolfgang Amadeus Mozart","Wolfgang Amadeus Mozart"],["Q255","pe","m","Ludwig van Beethoven","Ludwig van Beethoven","Ludwig van Beethoven","Ludwig van Beethoven","Ludwig van Beethoven","Ludwig van Beethoven"],["Q692","pe","m","William Shakespeare","William Shakespeare","William Shakespeare","William Shakespeare","William Shakespeare","William Shakespeare"],["Q1035","pe","m","Charles Darwin","Charles Darwin","Charles Darwin","Charles Darwin","Charles Darwin","Charles Darwin"],["Q307","pe","m","Galileo Galilei","Galilée (savant)","Galileo Galilei","Galileo Galilei","Galileo Galilei","Galileu Galilei"],["Q5593","pe","m","Pablo Picasso","Pablo Picasso","Pablo Picasso","Pablo Picasso","Pablo Picasso","Pablo Picasso"],["Q5588","pe","h","Frida Kahlo","Frida Kahlo","Frida Kahlo","Frida Kahlo","Frida Kahlo","Frida Kahlo"],["Q9036","pe","h","Nikola Tesla","Nikola Tesla","Nikola Tesla","Nikola Tesla","Nikola Tesla","Nikola Tesla"],["Q8743","pe","h","Thomas Edison","Thomas Edison","Thomas Alva Edison","Thomas Alva Edison","Thomas Edison","Thomas Edison"],["Q7259","pe","h","Ada Lovelace","Ada Lovelace","Ada Lovelace","Ada Lovelace","Ada Lovelace","Ada Lovelace"],["Q1615","pe","h","Neil Armstrong","Neil Armstrong","Neil Armstrong","Neil Armstrong","Neil Armstrong","Neil Armstrong"],["Q7327","pe","h","Yuri Gagarin","Youri Gagarine","Yuri Gagarin","Juri Alexejewitsch Gagarin","Jurij Gagarin","Iuri Gagarin"],["Q3355","pe","h","Amelia Earhart","Amelia Earhart","Amelia Earhart","Amelia Earhart","Amelia Earhart","Amelia Earhart"],["Q33977","pe","h","Jules Verne","Jules Verne","Julio Verne","Jules Verne","Jules Verne","Júlio Verne"],["Q535","pe","h","Victor Hugo","Victor Hugo","Victor Hugo","Victor Hugo","Victor Hugo","Victor Hugo"],["Q5682","pe","h","Miguel de Cervantes","Miguel de Cervantes","Miguel de Cervantes","Miguel de Cervantes","Miguel de Cervantes","Miguel de Cervantes"],["Q1067","pe","h","Dante Alighieri","Dante Alighieri","Dante Alighieri","Dante Alighieri","Dante Alighieri","Dante Alighieri"],["Q1339","pe","h","Johann Sebastian Bach","Jean-Sébastien Bach","Johann Sebastian Bach","Johann Sebastian Bach","Johann Sebastian Bach","Johann Sebastian Bach"],["Q296","pe","h","Claude Monet","Claude Monet","Claude Monet","Claude Monet","Claude Monet","Claude Monet"],["Q6101","pe","h","Marco Polo","Marco Polo","Marco Polo","Marco Polo","Marco Polo","Marco Polo"],["Q529","pe","h","Louis Pasteur","Louis Pasteur","Louis Pasteur","Louis Pasteur","Louis Pasteur","Louis Pasteur"],["Q36322","pe","h","Jane Austen","Jane Austen","Jane Austen","Jane Austen","Jane Austen","Jane Austen"],["Q5673","pe","h","Hans Christian Andersen","Hans Christian Andersen","Hans Christian Andersen","Hans Christian Andersen","Hans Christian Andersen","Hans Christian Andersen"],["Q8704","pe","h","Walt Disney","Walt Disney","Walt Disney","Walt Disney","Walt Disney","Walt Disney"],["Q882","pe","h","Charlie Chaplin","Charlie Chaplin","Charles Chaplin","Charlie Chaplin","Charlie Chaplin","Charlie Chaplin"],["Q93182","pe","h","Louis Braille","Louis Braille","Louis Braille","Louis Braille","Louis Braille","Louis Braille"],["Q20882","pe","h","Gustave Eiffel","Gustave Eiffel","Gustave Eiffel","Gustave Eiffel","Gustave Eiffel","Gustave Eiffel"],["Q34286","pe","h","Alexander Graham Bell","Alexander Graham Bell","Alexander Graham Bell","Alexander Graham Bell","Alexander Graham Bell","Alexander Graham Bell"],["Q35820","pe","h","Wright brothers","Orville et Wilbur Wright","Hermanos Wright","Brüder Wright","Fratelli Wright","Irmãos Wright"],["Q17714","pe","h","Stephen Hawking","Stephen Hawking","Stephen Hawking","Stephen Hawking","Stephen Hawking","Stephen Hawking"],["Q7474","pe","h","Rosalind Franklin","Rosalind Franklin","Rosalind Franklin","Rosalind Franklin","Rosalind Franklin","Rosalind Franklin"],["Q10261","pe","h","Pythagoras","Pythagore","Pitágoras","Pythagoras","Pitagora","Pitágoras"],["Q868","pe","h","Aristotle","Aristote","Aristóteles","Aristoteles","Aristotele","Aristóteles"],["Q25328","pe","h","Antoni Gaudí","Antoni Gaudí","Antoni Gaudí","Antoni Gaudí","Antoni Gaudí","Antoni Gaudí"],["Q8958","pe","h","Johannes Gutenberg","Johannes Gutenberg","Johannes Gutenberg","Johannes Gutenberg","Johannes Gutenberg","Johannes Gutenberg"],["Q2736","sg","e","Association football","Football","Fútbol","Fußball","Calcio (sport)","Futebol"],["Q5372","sg","e","Basketball","Basket-ball","Baloncesto","Basketball","Pallacanestro","Basquetebol"],["Q847","sg","e","Tennis","Tennis","Tenis","Tennis","Tennis","Ténis"],["Q5389","sg","e","Olympic Games","Jeux olympiques","Juegos Olímpicos","Olympische Spiele","Giochi olimpici","Jogos Olímpicos"],["Q349","sg","e","Sport","Sport","Deporte","Sport","Sport","Desporto"],["Q718","sg","m","Chess","Échecs","Ajedrez","Schach","Scacchi","Xadrez"],["Q6388","sg","m","Swimming","Natation","Natación","Schwimmen","Nuoto","Natação"],["Q53121","sg","m","Cycling","Cyclisme","Ciclismo","Fahrradfahren","Ciclismo","Ciclismo"],["Q1734","sg","m","Volleyball","Volley-ball","Voleibol","Volleyball","Pallavolo","Voleibol"],["Q5369","sg","m","Baseball","Baseball","Béisbol","Baseball","Baseball","Basebol"],["Q5849","sg","m","Rugby union","Rugby à XV","Rugby union","Rugby Union","Rugby a 15","Rugby union"],["Q5377","sg","m","Golf","Golf","Golf","Golf (Sport)","Golf","Golfe"],["Q41466","sg","m","Ice hockey","Hockey sur glace","Hockey sobre hielo","Eishockey","Hockey su ghiaccio","Hóquei no gelo"],["Q130949","sg","m","Skiing","Ski","Esquí","Skifahren","Sci",""],["Q159992","sg","m","Surfing","Surf","Surf","Wellenreiten","Surf","Surfe"],["Q842284","sg","m","Skateboarding","Skateboard","Monopatinaje","Skateboarding","Skateboard (sport)","Skate"],["Q43450","sg","m","Gymnastics","Gymnastique","Gimnasia","Turnen","","Ginástica"],["Q3312129","sg","m","Track and field","Athlétisme","Atletismo","","",""],["Q40244","sg","m","Marathon","Marathon (sport)","Maratón","Marathonlauf","Maratona (atletica leggera)","Maratona"],["Q19317","sg","m","FIFA World Cup","Coupe du monde de football","Copa Mundial de Fútbol","Fußball-Weltmeisterschaft","Campionato mondiale di calcio","Copa do Mundo FIFA"],["Q33881","sg","m","Tour de France","Tour de France","Tour de Francia","Tour de France","Tour de France","Tour de France"],["Q1968","sg","m","Formula One","Formule 1","Fórmula 1","Formel 1","Formula 1","Fórmula 1"],["Q3930","sg","m","Table tennis","Tennis de table","Tenis de mesa","Tischtennis","Tennistavolo","Tênis de mesa"],["Q7291","sg","m","Badminton","Badminton","Bádminton","Badminton","Badminton","Badmínton"],["Q8418","sg","m","Handball","Handball","Balonmano","Handball","Pallamano","Andebol"],["Q11420","sg","m","Judo","Judo","Judo","Judo","Judo","Judo"],["Q131436","sg","m","Board game","Jeu de société","Juego de tablero","Brettspiel","Gioco da tavolo","Jogo de tabuleiro"],["Q47883","sg","m","Playing card","Carte à jouer","Baraja","Spielkarte","Carte da gioco","Jogos de cartas"],["Q181008","sg","m","Jigsaw puzzle","Puzzle","Rompecabezas","Puzzle","Puzzle","Quebra-cabeça"],["Q170484","sg","m","Lego","Lego","Lego (juguete)","","","Lego"],["Q44914","sg","h","Sudoku","Sudoku","Sudoku","Sudoku","Sudoku","Sudoku"],["Q32907","sg","h","Dominoes","Dominos (jeu)","Dominó","Domino","Domino","Dominó"],["Q83207","sg","h","Crossword","Mots croisés","Crucigrama","Kreuzworträtsel","Parole crociate",""],["Q183621","sg","h","Yo-yo","Yo-yo","Yo-yo","Jo-Jo","Yo-yo","Ioiô"],["Q42861","sg","h","Kite","Cerf-volant","Cometa (juguete)","Drachen","Aquilone",""],["Q327911","sg","h","Trampoline","Trampoline (appareil)","Cama elástica","Trampolin","","Cama elástica"],["Q131689","sg","h","Frisbee","Frisbee","Frisbee","Frisbee","Frisbee",""],["Q172809","sg","h","Tenpin bowling","Bowling","Bowling","Bowling","Bowling","Boliche"],["Q136851","sg","h","Curling","Curling","Curling","Curling","Curling","Curling"],["Q12100","sg","h","Fencing","Escrime","Esgrima","Fechten","Scherma (sport)",""],["Q178131","sg","h","Snowboarding","Snowboard","Snowboard","","Snowboard","Snowboard"],["Q7707","sg","h","Water polo","Water-polo","Waterpolo","Wasserball","Pallanuoto","Polo aquático"],["Q40561","sg","h","Sumo","Sumo","Sumo","Sumō","Sumo","Sumô"],["Q5375","sg","h","Cricket","Cricket","Críquet","Cricket","Cricket","Críquete"],["Q177275","sg","h","Bobsleigh","Bobsleigh","Bobsleigh","Bobsport","Bob",""],["Q27981","sg","h","Hopscotch","","Rayuela (juego)","Himmel und Hölle (Hüpfspiel)","Campana (gioco)","Amarelinha"],["Q171957","sg","h","Hide-and-seek","","Escondite","Versteckspiel","Nascondino",""],["Q102843","sg","h","Tug of war","Tir à la corde","","Tauziehen","",""],["Q200199","sg","h","Marble (toy)","Jeu de billes","Canica","Murmelspiel","Biglia","Berlinde"],["Q71910","sg","h","Tetris","Tetris","Tetris","Tetris","Tetris","Tetris"],["Q173626","sg","h","Pac-Man","Pac-Man","Pac-Man","Pac-Man","Pac-Man","Pac-Man"],["Q49740","sg","h","Minecraft","Minecraft","Minecraft","Minecraft","Minecraft","Minecraft"],["Q12263","sg","h","Mahjong","Mah-jong","Mahjong","Mah-Jongg","Mah Jong","Mahjong"],["Q11413","sg","h","Go (game)","Go (jeu)","Go","Go (Spiel)","Go (gioco)","Go"],["Q11411","sg","h","Backgammon","Backgammon","Backgammon","Backgammon","Backgammon","Gamão"],["Q170436","sg","h","Scrabble","Scrabble","Scrabble","Scrabble","Scrabble","Scrabble"],["Q194326","sg","h","Juggling","Jonglerie","Malabarismo","Jonglieren","",""],["Q223924","sg","h","Unicycle","Monocycle","Monociclo","Einrad","Monociclo",""],["Q3947","ev","e","House","Maison","Casa","","Casa","Casa"],["Q3914","ev","e","School","École","Escuela","Schule","Scuola","Escola"],["Q11460","ev","e","Clothing","Vêtement","Ropa","Kleidung","Abbigliamento","Roupa"],["Q1368","ev","e","Money","Monnaie","Dinero","Geld","Denaro","Dinheiro"],["Q11422","ev","e","Toy","Jouet","Juguete","Spielzeug","Giocattolo","Brinquedo"],["Q11472","ev","e","Paper","Papier","Papel","Papier","Carta","Papel"],["Q11469","ev","e","Glass","Verre","Vidrio","Glas","Vetro","Vidro"],["Q287","ev","e","Wood","Bois","Madera","Holz","Legno","Madeira"],["Q1075","ev","e","Color","Couleur","Color","Farbe","Colore","Cor"],["Q315","ev","e","Language","Langage","Lenguaje","Sprache","Linguaggio","Linguagem"],["Q9779","ev","e","Alphabet","Alphabet","Alfabeto","Alphabet","Alfabeto","Alfabeto"],["Q11563","ev","e","Number","Nombre","Número","Zahl","Numero","Número"],["Q14674","ev","m","Pencil","Crayon","Lápiz","Bleistift","Matita","Lápis"],["Q41607","ev","m","Umbrella","Parapluie","Paraguas","Regenschirm","Ombrello",""],["Q15026","ev","m","Chair","Chaise","Silla","Stuhl (Möbel)","Sedia",""],["Q14748","ev","m","Table (furniture)","Table","Mesa","Tisch","Tavolo","Mesa"],["Q36794","ev","m","Door","Porte (architecture)","Puerta","Tür","Porta","Porta"],["Q35473","ev","m","Window","Fenêtre","Ventana","Fenster","Finestra","Janela"],["Q42177","ev","m","Bed","Lit (mobilier)","Cama","Bett","Letto","Cama"],["Q22676","ev","m","Shoe","Chaussure","Zapato","Schuh","Scarpa","Sapato"],["Q80151","ev","m","Hat","Chapeau","Sombrero","Hut","Copricapo","Chapéu"],["Q37501","ev","m","Glasses","Lunettes","Gafas","Brille","Occhiale","Óculos"],["Q178794","ev","m","Watch","Montre (horlogerie)","Reloj (complemento)","","",""],["Q228039","ev","m","Lock and key","Serrure","Cerradura","Schloss (Technik)","Serratura","Fechadura (dispositivo)"],["Q12888135","ev","m","Candle","Bougie","Vela (iluminación)","Kerze","Candela (illuminazione)","Vela"],["Q34396","ev","m","Soap","Savon","Jabón","Seife","Sapone","Sabão"],["Q134205","ev","m","Toothbrush","Brosse à dents","Cepillo de dientes","Zahnbürste","Spazzolino da denti","Escova de dentes"],["Q40847","ev","m","Scissors","","Tijera","Schere","Forbici","Tesoura"],["Q18545","ev","m","Ball","","Pelota","Ball","Palla (sport)",""],["Q168658","ev","m","Doll","Poupée","Muñeca","Puppe","Bambola","Boneca"],["Q213477","ev","m","Teddy bear","Ours en peluche","","Teddybär","Orsacchiotto",""],["Q9706","ev","m","Balloon","","","","",""],["Q5843","ev","m","Backpack","Sac à dos","Mochila","Rucksack","",""],["Q11032","ev","m","Newspaper","Journal","Periódico","Zeitung","Giornale","Jornal"],["Q37930","ev","m","Postage stamp","Timbre postal","Sello postal","Briefmarke","Francobollo","Selo postal"],["Q41207","ev","m","Coin","Pièce de monnaie","Moneda","Münze","Moneta",""],["Q47433","ev","m","Banknote","Billet de banque","Papel moneda","Banknote","Banconota","Papel-moeda"],["Q12132","ev","m","Calendar","Calendrier","Calendario","Kalender","Calendario","Calendário"],["Q4006","ev","m","Map","Carte géographique","Mapa","Karte (Kartografie)","Mappa","Mapa"],["Q14660","ev","m","Flag","Drapeau","Bandera","Flagge","Bandiera","Bandeira"],["Q8353","ev","h","Paper clip","Trombone (papeterie)","","Büroklammer","",""],["Q39715","ev","h","Lighthouse","Phare","Faro","Leuchtturm","Faro","Farol"],["Q101805","ev","h","Igloo","Igloo","Iglú","Iglu","","Iglu"],["Q38720","ev","h","Windmill","Moulin à vent","Molino de viento","Windmühle","Mulino a vento","Moinho de vento"],["Q5784194","ev","h","Tree house","","","Baumhaus","Casa sull'albero",""],["Q262046","ev","h","Snow globe","Boule à neige","","Schneekugel","",""],["Q179904","ev","h","Hourglass","Sablier","Reloj de arena","Sanduhr","Clessidra",""],["Q245005","ev","h","Teapot","Théière","","Teekanne","Teiera","Bule"],["Q81895","ev","h","Spoon","Cuillère","Cuchara","Essbesteck","",""],["Q81980","ev","h","Chopsticks","Baguettes (couverts asiatiques)","Palillos","Essstäbchen","Bacchette (gastronomia)",""],["Q851478","ev","h","Rubber duck","Canard en plastique","Patito de goma","Quietscheentchen","Paperella di gomma",""],["Q489157","ev","h","Stapler","Agrafeuse","Grapadora","Heftklammer","Spillatrice",""],["Q171888","ev","h","Eraser","Gomme à effacer","Goma de borrar","Radiergummi","Gomma per cancellare",""],["Q69158","ev","h","Crayon","","Crayón","","","Giz de cera"],["Q221994","ev","h","Piggy bank","","Hucha","Spardose","",""],["Q524738","ev","h","Weather vane","Girouette","Veleta","Windrichtungsgeber","",""],["Q155518","ev","h","Cuckoo clock","","Reloj de cuco","Kuckucksuhr","Orologio a cucù","Relógio cuco"],["Q1365218","ev","h","Music box","Boîte à musique","Caja de música","Spieldose","Carillon",""],["Q23664","ev","h","Vacuum flask","","Termo","Isolierkanne","","Garrafa térmica"],["Q160464","ev","h","Button","Bouton (couture)","Botón (indumentaria)","Knopf","Bottone",""],["Q43663","ev","h","Sock","Chaussette","Calcetín","Strumpf","",""],["Q191022","ev","h","Scarf","","Bufanda","Schal","",""],["Q131704","ev","h","Sandal","Sandale","","Sandale","Sandalo",""],["Q1420","tr","e","Car","Automobile","Automóvil","Automobil","Autovettura","Automóvel"],["Q870","tr","e","Train","Train","Tren","Zug (Schienenverkehr)","Treno","Trem"],["Q11446","tr","e","Ship","Navire","Barco","Schiff","Nave","Navio"],["Q197","tr","e","Airplane","Avion","Avión","Flugzeug","Aeroplano","Avião"],["Q11442","tr","e","Bicycle","Vélo","Bicicleta","Fahrrad","Bicicletta","Bicicleta"],["Q35872","tr","e","Boat","Bateau","Bote","Boot","","Barco"],["Q5638","tr","e","Bus","Autobus","Autobús","Omnibus","Autobus","Ônibus"],["Q43193","tr","e","Truck","Camion","Camión","Lastkraftwagen","Autocarro",""],["Q41291","tr","m","Rocket","Fusée (astronautique)","Cohete","Rakete","Razzo","Foguete espacial"],["Q34486","tr","m","Helicopter","Hélicoptère","Helicóptero","Hubschrauber","Elicottero","Helicóptero"],["Q2811","tr","m","Submarine","Sous-marin","Submarino","U-Boot","Sottomarino","Submarino"],["Q34493","tr","m","Motorcycle","Moto","Motocicleta","Motorrad","Motocicletta","Motocicleta"],["Q3407658","tr","m","Tram","Tramway","Tranvía","Straßenbahn","Tram","Elétrico"],["Q5503","tr","m","Rapid transit","Métro","Metro (sistema de transporte)","U-Bahn","Metropolitana","Metropolitano"],["Q82650","tr","m","Taxi","Taxi","Taxi","Taxi","Taxi","Táxi"],["Q39495","tr","m","Tractor","Tracteur agricole","Tractor","Traktor","Trattore agricolo","Trator"],["Q170483","tr","m","Sailing ship","Voilier","Embarcación de vela","Segelschiff","",""],["Q12280","tr","m","Bridge","Pont","Puente","Brücke","Ponte","Ponte"],["Q34442","tr","m","Road","Route","Carretera","Straße","Strada",""],["Q1248784","tr","m","Airport","Aéroport","Aeropuerto","Flughafen","Aeroporto","Aeroporto"],["Q12284","tr","m","Canal","Canal (voie d'eau)","Canal (ingeniería)","Kanal (Wasserbau)","","Canal (hidráulica)"],["Q44782","tr","m","Port","Port","Puerto","Hafen","Porto","Porto (transporte)"],["Q1551574","tr","h","Hot air balloon","Montgolfière","Globo de aire caliente","Heißluftballon","Mongolfiera","Balão de ar quente"],["Q133585","tr","h","Airship","Ballon dirigeable","Dirigible","Luftschiff","Dirigibile","Dirigível"],["Q185757","tr","h","Hovercraft","Aéroglisseur","Aerodeslizador","Luftkissenfahrzeug","Hovercraft","Hovercraft"],["Q182916","tr","h","Gondola","Gondole","","Gondel (Bootstyp)","Gondola",""],["Q5609555","tr","h","Cable car (railway)","","Tranvía con tracción por cable","Kabelstraßenbahn","",""],["Q182634","tr","h","Rickshaw","Rickshaw","","Rikscha","","Riquixá"],["Q171043","tr","h","Steam locomotive","Locomotive à vapeur","Locomotora de vapor","Dampflokomotive","Locomotiva a vapore","Locomotiva a vapor"],["Q129337","tr","h","TGV","TGV","TGV","TGV","TGV","Train à Grande Vitesse"],["Q164338","tr","h","Shinkansen","Shinkansen","Shinkansen","Shinkansen","Shinkansen","Shinkansen"],["Q6505","tr","h","Concorde","Concorde (avion)","Concorde","Concorde","Concorde","Concorde"],["Q179246","tr","h","Kayak","Kayak","Kayak","Kajak","Kayak",""],["Q171529","tr","h","Canoe","","Canoa","Kanu","Canoa",""],["Q181388","tr","h","Sled","Traîneau","Trineo","Schlitten","Slitta",""],["Q187934","tr","h","Monorail","Monorail","Monorriel","Einschienenbahn","Monorotaia","Monocarril"],["Q142031","tr","h","Funicular","Funiculaire","Funicular","Standseilbahn","Funicolare","Funicular"],["Q7350","tr","h","Panama Canal","Canal de Panama","Canal de Panamá","Panamakanal","Canale di Panama","Canal do Panamá"],["Q899","tr","h","Suez Canal","Canal de Suez","Canal de Suez","Suezkanal","Canale di Suez","Canal de Suez"],["Q10257","tr","h","Channel Tunnel","Tunnel sous la Manche","Eurotúnel","Eurotunnel","Tunnel della Manica","Eurotúnel"]],"cq":["Q16","Q17","Q20","Q27","Q28","Q29","Q30","Q31","Q32","Q33","Q34","Q35","Q36","Q37","Q38","Q39","Q40","Q41","Q43","Q45","Q55","Q77","Q79","Q96","Q114","Q115","Q117","Q142","Q145","Q148","Q155","Q159","Q183","Q184","Q189","Q191","Q211","Q212","Q213","Q214","Q215","Q217","Q218","Q219","Q221","Q222","Q224","Q225","Q227","Q228","Q229","Q230","Q232","Q233","Q235","Q236","Q237","Q238","Q241","Q242","Q244","Q252","Q258","Q262","Q265","Q298","Q334","Q347","Q398","Q399","Q403","Q408","Q414","Q419","Q423","Q424","Q574","Q657","Q664","Q668","Q672","Q678","Q683","Q685","Q686","Q691","Q695","Q697","Q702","Q709","Q710","Q711","Q712","Q717","Q730","Q733","Q734","Q736","Q739","Q750","Q754","Q757","Q760","Q763","Q766","Q769","Q774","Q778","Q781","Q783","Q784","Q786","Q790","Q792","Q794","Q796","Q800","Q801","Q804","Q805","Q810","Q811","Q813","Q817","Q819","Q822","Q826","Q833","Q836","Q837","Q842","Q843","Q846","Q851","Q854","Q858","Q863","Q865","Q869","Q874","Q878","Q881","Q884","Q889","Q902","Q912","Q916","Q917","Q921","Q924","Q928","Q929","Q945","Q948","Q953","Q954","Q958","Q962","Q963","Q965","Q967","Q970","Q971","Q974","Q977","Q983","Q986","Q1000","Q1005","Q1006","Q1007","Q1008","Q1009","Q1011","Q1013","Q1014","Q1016","Q1019","Q1020","Q1025","Q1027","Q1028","Q1029","Q1030","Q1032","Q1033","Q1036","Q1037","Q1039","Q1041","Q1042","Q1044","Q1045","Q1049","Q1050","Q1246","Q21203","Q23681","Q25279","Q26273","Q26988","Q29999","Q34020","Q34754","Q188736","Q219060","Q756617","Q141591957","Q142195195"],"ct":{"en":["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Aruba","Australia","Austria","Azerbaijan","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia (region)","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cambodia","Cameroon","Canada","Cape Verde","Central African Republic","Chad","Chile","China","Colombia","Comoros","Cook Islands","Costa Rica","Croatia","Cuba","Curaçao","Cyprus","Czech Republic","Danish Realm","Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Federated States of Micronesia","Fiji","Finland","France","Gabon","Georgia (country)","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Israel","Italy","Ivory Coast","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kingdom of the Netherlands","Kiribati","Kosovo","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","Niue","North Korea","North Macedonia","Northern Cyprus","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Republic of Ireland","Republic of the Congo","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Sint Maarten","Slovakia","Slovenia","Solomon Islands","Somalia","Somaliland","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","São Tomé and Príncipe","Taiwan","Tajikistan","Tamil Eelam (1984–2009)","Tanzania","Thailand","The Bahamas","The Gambia","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"],"fr":["Afghanistan","Afrique du Sud","Albanie","Algérie","Allemagne","Andorre","Angola","Antigua-et-Barbuda","Arabie saoudite","Argentine","Arménie","Aruba","Australie","Autriche","Azerbaïdjan","Bahamas","Bahreïn","Bangladesh","Barbade","Belgique","Belize","Bhoutan","Birmanie","Biélorussie","Bolivie","Bosnie (région)","Bosnie-Herzégovine","Botswana","Brunei","Brésil","Bulgarie","Burkina Faso","Burundi","Bénin","Cambodge","Cameroun","Canada","Cap-Vert","Chili","Chine","Chypre (pays)","Chypre du Nord","Colombie","Comores (pays)","Corée du Nord","Corée du Sud","Costa Rica","Croatie","Cuba","Curaçao","Côte d'Ivoire","Danemark","Danemark (pays constitutif)","Djibouti","Dominique (pays)","Espagne","Estonie","Eswatini","Fidji","Finlande","France","Gabon","Gambie","Ghana","Grenade (pays)","Grèce","Guatemala","Guinée","Guinée équatoriale","Guinée-Bissau","Guyana","Géorgie (pays)","Haïti","Honduras","Hongrie","Inde","Indonésie","Irak","Iran","Irlande (pays)","Islande","Israël","Italie","Jamaïque","Japon","Jordanie","Kazakhstan","Kenya","Kirghizistan","Kiribati","Kosovo","Koweït","Laos","Lesotho","Lettonie","Liban","Liberia","Libye","Liechtenstein","Lituanie","Luxembourg","Macédoine du Nord","Madagascar","Malaisie","Malawi","Maldives","Mali","Malte","Maroc","Maurice (pays)","Mauritanie","Mexique","Moldavie","Monaco","Mongolie","Monténégro","Mozambique","Namibie","Nauru","Nicaragua","Niger","Nigeria","Niue","Norvège","Nouvelle-Zélande","Népal","Oman","Ouganda","Ouzbékistan","Pakistan","Palaos","Palestine (État)","Panama","Papouasie-Nouvelle-Guinée","Paraguay","Pays-Bas","Pays-Bas (pays constitutif)","Philippines","Pologne","Portugal","Pérou","Qatar","Roumanie","Royaume-Uni","Russie","Rwanda","République centrafricaine","République dominicaine","République du Congo","République démocratique du Congo","Saint-Christophe-et-Niévès","Saint-Marin","Saint-Martin (royaume des Pays-Bas)","Saint-Vincent-et-les-Grenadines","Sainte-Lucie","Salvador","Samoa","Sao Tomé-et-Principe","Serbie","Seychelles","Sierra Leone","Singapour","Slovaquie","Slovénie","Somalie","Somaliland","Soudan","Soudan du Sud","Sri Lanka","Suisse","Suriname","Suède","Syrie","Sénégal","Tadjikistan","Tanzanie","Taïwan","Tchad","Tchéquie","Thaïlande","Timor oriental","Togo","Tonga","Trinité-et-Tobago","Tunisie","Turkménistan","Turquie","Tuvalu","Ukraine","Uruguay","Vanuatu","Vatican","Venezuela","Vietnam","Yémen","Zambie","Zimbabwe","Égypte","Émirats arabes unis","Équateur (pays)","Érythrée","États fédérés de Micronésie","États-Unis","Éthiopie","Îles Cook","Îles Marshall","Îles Salomon"],"es":["Afganistán","Albania","Alemania","Andorra","Angola","Antigua y Barbuda","Arabia Saudita","Argelia","Argentina","Armenia","Aruba","Australia","Austria","Azerbaiyán","Bahamas","Bangladés","Barbados","Baréin","Belice","Benín","Bielorrusia","Birmania","Bolivia","Bosnia (región)","Bosnia y Herzegovina","Botsuana","Brasil","Brunéi","Bulgaria","Burkina Faso","Burundi","Bután","Bélgica","Cabo Verde","Camboya","Camerún","Canadá","Catar","Chad","Chile","Chipre","Chipre del Norte","Ciudad del Vaticano","Colombia","Comoras","Corea del Norte","Corea del Sur","Costa Rica","Costa de Marfil","Croacia","Cuba","Curazao","Dinamarca","Dominica","Ecuador","Egipto","El Salvador","Emiratos Árabes Unidos","Eritrea","Eslovaquia","Eslovenia","España","Estados Federados de Micronesia","Estados Unidos","Estonia","Etiopía","Filipinas","Finlandia","Fiyi","Francia","Gabón","Gambia","Georgia","Ghana","Granada (país)","Grecia","Guatemala","Guinea","Guinea Ecuatorial","Guinea-Bisáu","Guyana","Haití","Honduras","Hungría","India","Indonesia","Irak","Irlanda","Irán","Islandia","Islas Cook","Islas Marshall","Islas Salomón","Israel","Italia","Jamaica","Japón","Jordania","Kazajistán","Kenia","Kirguistán","Kiribati","Kosovo","Kuwait","Laos","Lesoto","Letonia","Liberia","Libia","Liechtenstein","Lituania","Luxemburgo","Líbano","Macedonia del Norte","Madagascar","Malasia","Malaui","Maldivas","Mali","Malta","Marruecos","Mauricio","Mauritania","Moldavia","Mongolia","Montenegro","Mozambique","México","Mónaco","Namibia","Nauru","Nepal","Nicaragua","Nigeria","Niue","Noruega","Nueva Zelanda","Níger","Omán","Pakistán","Palaos","Palestina","Panamá","Papúa Nueva Guinea","Paraguay","Países Bajos","Perú","Polonia","Portugal","Reino Unido","Reino de Dinamarca","Reino de los Países Bajos","República Centroafricana","República Checa","República Democrática del Congo","República Dominicana","República Popular China","República de China","República del Congo","Ruanda","Rumania","Rusia","Samoa","San Cristóbal y Nieves","San Marino","San Martín (Países Bajos)","San Vicente y las Granadinas","Santa Lucía","Santo Tomé y Príncipe","Senegal","Serbia","Seychelles","Sierra Leona","Singapur","Siria","Somalia","Somalilandia","Sri Lanka","Suazilandia","Sudáfrica","Sudán","Sudán del Sur","Suecia","Suiza","Surinam","Tailandia","Tanzania","Tayikistán","Timor Oriental","Togo","Tonga","Trinidad y Tobago","Turkmenistán","Turquía","Tuvalu","Túnez","Ucrania","Uganda","Uruguay","Uzbekistán","Vanuatu","Venezuela","Vietnam","Yemen","Yibuti","Zambia","Zimbabue"],"de":["Afghanistan","Albanien","Algerien","Andorra","Angola","Antigua und Barbuda","Argentinien","Armenien","Aruba","Aserbaidschan","Australien","Bahamas","Bahrain","Bangladesch","Barbados","Belarus","Belgien","Belize","Benin","Bhutan","Bolivien","Bosnien","Bosnien und Herzegowina","Botswana","Brasilien","Brunei","Bulgarien","Burkina Faso","Burundi","Chile","Cookinseln","Costa Rica","Curaçao","Demokratische Republik Kongo","Deutschland","Dominica","Dominikanische Republik","Dschibuti","Dänemark","Ecuador","El Salvador","Elfenbeinküste","Eritrea","Estland","Eswatini","Fidschi","Finnland","Frankreich","Föderierte Staaten von Mikronesien","Gabun","Gambia","Georgien","Ghana","Grenada","Griechenland","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Indien","Indonesien","Irak","Iran","Irland","Island","Israel","Italien","Jamaika","Japan","Jemen","Jordanien","Kambodscha","Kamerun","Kanada","Kap Verde","Kasachstan","Katar","Kenia","Kirgisistan","Kiribati","Kolumbien","Komoren","Kosovo","Kroatien","Kuba","Kuwait","Königreich Dänemark","Königreich der Niederlande","Laos","Lesotho","Lettland","Libanon","Liberia","Libyen","Liechtenstein","Litauen","Luxemburg","Madagaskar","Malawi","Malaysia","Malediven","Mali","Malta","Marokko","Marshallinseln","Mauretanien","Mauritius","Mexiko","Monaco","Mongolei","Montenegro","Mosambik","Myanmar","Namibia","Nauru","Nepal","Neuseeland","Nicaragua","Niederlande","Niger","Nigeria","Niue","Nordkorea","Nordmazedonien","Norwegen","Oman","Osttimor","Pakistan","Palau","Palästina (Staat)","Panama","Papua-Neuguinea","Paraguay","Peru","Philippinen","Polen","Portugal","Republik China (Taiwan)","Republik Kongo","Republik Moldau","Republik Zypern","Ruanda","Rumänien","Russland","Salomonen","Sambia","Samoa","San Marino","Saudi-Arabien","Schweden","Schweiz","Senegal","Serbien","Seychellen","Sierra Leone","Simbabwe","Singapur","Sint Maarten","Slowakei","Slowenien","Somalia","Somaliland","Spanien","Sri Lanka","St. Kitts und Nevis","St. Lucia","St. Vincent und die Grenadinen","Sudan","Suriname","Syrien","São Tomé und Príncipe","Südafrika","Südkorea","Südsudan","Tadschikistan","Tansania","Thailand","Togo","Tonga","Trinidad und Tobago","Tschad","Tschechien","Tunesien","Turkmenistan","Tuvalu","Türkei","Türkische Republik Nordzypern","Uganda","Ukraine","Ungarn","Uruguay","Usbekistan","Vanuatu","Vatikanstadt","Venezuela","Vereinigte Arabische Emirate","Vereinigte Staaten","Vereinigtes Königreich","Vietnam","Volksrepublik China","Zentralafrikanische Republik","Ägypten","Äquatorialguinea","Äthiopien","Österreich"],"it":["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua e Barbuda","Arabia Saudita","Argentina","Armenia","Aruba","Australia","Austria","Azerbaigian","Bahamas","Bahrein","Bangladesh","Barbados","Belgio","Belize","Benin","Bhutan","Bielorussia","Birmania","Bolivia","Bosnia","Bosnia ed Erzegovina","Botswana","Brasile","Brunei","Bulgaria","Burkina Faso","Burundi","Cambogia","Camerun","Canada","Capo Verde","Ciad","Cile","Cina","Cipro","Cipro del Nord","Città del Vaticano","Colombia","Comore","Corea del Nord","Corea del Sud","Costa Rica","Costa d'Avorio","Croazia","Cuba","Curaçao","Danimarca","Dominica","ESwatini","Ecuador","Egitto","El Salvador","Emirati Arabi Uniti","Eritrea","Estonia","Etiopia","Figi","Filippine","Finlandia","Francia","Gabon","Gambia","Georgia","Germania","Ghana","Giamaica","Giappone","Gibuti","Giordania","Grecia","Grenada","Guatemala","Guinea","Guinea Equatoriale","Guinea-Bissau","Guyana","Haiti","Honduras","India","Indonesia","Iran","Iraq","Irlanda","Islanda","Isole Cook","Isole Marshall","Isole Salomone","Israele","Italia","Kazakistan","Kenya","Kirghizistan","Kiribati","Kosovo","Kuwait","Laos","Lesotho","Lettonia","Libano","Liberia","Libia","Liechtenstein","Lituania","Lussemburgo","Macedonia del Nord","Madagascar","Malawi","Malaysia","Maldive","Mali","Malta","Marocco","Mauritania","Mauritius","Messico","Moldavia","Mongolia","Montenegro","Mozambico","Namibia","Nauru","Nepal","Nicaragua","Niger","Nigeria","Niue","Norvegia","Nuova Zelanda","Oman","Paesi Bassi","Pakistan","Palau (stato)","Panama","Papua Nuova Guinea","Paraguay","Perù","Polonia","Portogallo","Principato di Monaco","Qatar","Regno Unito","Regno dei Paesi Bassi","Regno di Danimarca","Repubblica Ceca","Repubblica Centrafricana","Repubblica Democratica del Congo","Repubblica Dominicana","Repubblica del Congo","Romania","Ruanda","Russia","Saint Kitts e Nevis","Saint Lucia","Saint Vincent e Grenadine","Samoa","San Marino","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Sint Maarten","Siria","Slovacchia","Slovenia","Somalia","Somaliland","Spagna","Sri Lanka","Stati Federati di Micronesia","Stati Uniti d'America","Stato di Palestina","Sudafrica","Sudan","Sudan del Sud","Suriname","Svezia","Svizzera","São Tomé e Príncipe","Tagikistan","Taiwan","Tanzania","Thailandia","Timor Est","Togo","Tonga","Trinidad e Tobago","Tunisia","Turchia","Turkmenistan","Tuvalu","Ucraina","Uganda","Ungheria","Uruguay","Uzbekistan","Vanuatu","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"],"pt":["Afeganistão","Albânia","Alemanha","Andorra","Angola","Antígua e Barbuda","Argentina","Argélia","Arménia","Aruba","Arábia Saudita","Austrália","Azerbaijão","Bahamas","Bahrein","Bangladesh","Barbados","Belize","Benim","Bielorrússia","Bolívia","Botswana","Brasil","Brunei","Bulgária","Burquina Fasso","Burundi","Butão","Bélgica","Bósnia (região)","Bósnia e Herzegovina","Cabo Verde","Camarões","Camboja","Canadá","Catar","Cazaquistão","Chade","Chile","China","Chipre","Chéquia","Colômbia","Comores","Coreia do Norte","Coreia do Sul","Costa Rica","Costa do Marfim","Croácia","Cuba","Curaçau","Dinamarca","Djibuti","Dominica","Egito","El Salvador","Emirados Árabes Unidos","Equador","Eritreia","Eslováquia","Eslovénia","Espanha","Essuatíni","Estado da Palestina","Estados Federados da Micronésia","Estados Unidos","Estónia","Etiópia","Fiji","Filipinas","Finlândia","França","Gabão","Gana","Geórgia","Granada (país)","Grécia","Guatemala","Guiana","Guiné","Guiné Equatorial","Guiné-Bissau","Gâmbia","Haiti","Honduras","Hungria","Ilhas Cook","Ilhas Marshall","Ilhas Salomão","Indonésia","Iraque","Irlanda","Irã","Islândia","Israel","Itália","Iémen","Jamaica","Japão","Jordânia","Kiribati","Kosovo","Kuwait","Laos","Lesoto","Letónia","Libéria","Liechtenstein","Lituânia","Luxemburgo","Líbano","Líbia","Macedónia do Norte","Madagáscar","Malawi","Maldivas","Mali","Malta","Malásia","Marrocos","Mauritânia","Maurícia","Moldávia","Mongólia","Montenegro","Moçambique","Myanmar","México","Mónaco","Namíbia","Nauru","Nepal","Nicarágua","Nigéria","Niue","Noruega","Nova Zelândia","Níger","Omã","Palau","Panamá","Papua-Nova Guiné","Paquistão","Paraguai","Países Baixos","Peru","Polónia","Portugal","Quirguistão","Quénia","Reino Unido","Reino da Dinamarca","Reino dos Países Baixos","República Centro-Africana","República Democrática do Congo","República Dominicana","República Turca de Chipre do Norte","República do Congo","Romênia","Ruanda","Rússia","Samoa","San Marino","Santa Lúcia","Seicheles","Senegal","Serra Leoa","Singapura","Somalilândia","Somália","Sri Lanka","Sudão","Sudão do Sul","Suriname","Suécia","Suíça","São Cristóvão e Neves","São Martinho (Países Baixos)","São Tomé e Príncipe","São Vicente e Granadinas","Sérvia","Síria","Tailândia","Taiwan","Tajiquistão","Tanzânia","Timor-Leste","Togo","Tonga","Trindade e Tobago","Tunísia","Turquemenistão","Turquia","Tuvalu","Ucrânia","Uganda","Uruguai","Usbequistão","Vanuatu","Vaticano","Venezuela","Vietnã","Zimbabwe","Zâmbia","África do Sul","Áustria","Índia"]}};
  const ID = 'wiki-race';
  const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt'];
  const LNAME = { en: 'English', fr: 'Français', es: 'Español', de: 'Deutsch', it: 'Italiano', pt: 'Português' };
  const THEMES = [['an', 'Animals'], ['na', 'Nature'], ['sp', 'Space'], ['sc', 'Science'], ['fo', 'Food'], ['ar', 'Arts'], ['hi', 'History'], ['pl', 'Places'], ['pe', 'People'], ['sg', 'Sports and games'], ['ev', 'Everyday things'], ['tr', 'Transport']];
  const DIFFS = [['e', 'Easy'], ['m', 'Medium'], ['h', 'Hard']];
  const D0 = Date.UTC(2026, 11, 7);
  const MAXP = 80, GRACE = 120000, SIZES = [2, 3, 4, 5, 6, 7, 8, 10, 12, 16];
  const CL = [0, 5, 8, 12, 20], TL = [0, 60, 120, 300, 600];
  const NSRE = /^(Special|Spécial|Especial|Spezial|Speciale|Category|Catégorie|Categoría|Kategorie|Categoria|File|Image|Fichier|Archivo|Datei|Bild|Ficheiro|Arquivo|Imagem|Help|Aide|Ayuda|Hilfe|Aiuto|Ajuda|Wikipedia|Wikipédia|WP|Project|Projet|Proyecto|Progetto|Projeto|Portal|Portail|Portale|Template|Modèle|Plantilla|Vorlage|Predefinição|Talk|Discussion|Discusión|Diskussion|Discussione|Discussão|User|Utilisateur|Usuario|Usuário|Utilizador|Benutzer|Utente|Draft|Brouillon|Module|Modul|Modulo|Módulo|MediaWiki|TimedText|Book|Gadget|Anexo|Wikiproyecto|Référence|Media|Média|Medio|Medium|Mídia)\s*:/i;
  const DROP_SEC = new Set(['references', 'notes', 'external links', 'further reading', 'bibliography', 'sources', 'citations', 'footnotes', 'works cited', 'notes and references', 'explanatory notes', 'general references', 'cited sources', 'general and cited references', 'notes et references', 'liens externes', 'bibliographie', 'referencias', 'notas', 'enlaces externos', 'bibliografia', 'fuentes', 'notas y referencias', 'einzelnachweise', 'weblinks', 'literatur', 'anmerkungen', 'quellen', 'belege', 'fussnoten', 'note', 'collegamenti esterni', 'altri progetti', 'fonti', 'note e riferimenti', 'referencias y notas', 'ligacoes externas', 'leitura adicional', 'fontes', 'notas e referencias', 'referencias bibliograficas', 'liens', 'lien externe']);
  const DROP_TAG = new Set(['script', 'style', 'link', 'meta', 'noscript', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'select', 'option', 'optgroup', 'textarea', 'label', 'fieldset', 'svg', 'math', 'video', 'audio', 'source', 'track', 'template', 'canvas', 'map', 'area', 'frame', 'frameset', 'base', 'title', 'head', 'dialog', 'slot', 'applet', 'param', 'xml', 'xmp', 'plaintext', 'noembed', 'noframes', 'marquee', 'menu', 'details', 'summary']);
  const KEEP = { p: 'p', ul: 'ul', ol: 'ol', li: 'li', dl: 'dl', dt: 'dt', dd: 'dd', blockquote: 'blockquote', pre: 'pre', b: 'b', strong: 'b', i: 'i', em: 'i', u: 'u', s: 's', del: 's', strike: 's', ins: 'u', sub: 'sub', sup: 'sup', small: 'small', abbr: 'abbr', cite: 'cite', q: 'q', code: 'code', tt: 'code', var: 'i', kbd: 'code', samp: 'code', mark: 'mark', br: 'br', hr: 'hr', caption: 'caption', thead: 'thead', tbody: 'tbody', tfoot: 'tfoot', tr: 'tr', th: 'th', td: 'td', figure: 'figure', figcaption: 'figcaption', center: 'div', div: 'div', ruby: 'ruby', rt: 'rt', rp: 'rp' };
  const JUNK = new Set(['mw-editsection', 'hatnote', 'dablink', 'rellink', 'homonymie', 'reference', 'mw-ref', 'reflist', 'references', 'mw-references-wrap', 'mw-references-columns', 'refbegin', 'refend', 'navbar', 'noprint', 'metadata', 'ambox', 'ombox', 'tmbox', 'fmbox', 'cmbox', 'imbox', 'mbox-small', 'sistersitebox', 'side-box', 'portalbox', 'portal-bar', 'authority-control', 'mw-empty-elt', 'shortdescription', 'mw-cite-backlink', 'catlinks', 'printfooter', 'mw-indicators', 'toc', 'mw-kartographer-maplink', 'mw-kartographer-map', 'mw-kartographer-container', 'geo-default', 'geo-nondefault', 'geo-multi-punct', 'mw-collapsible-toggle', 'asbox', 'stub', 'sisterproject', 'sister-bar', 'error', 'Z3988', 'mw-tmh-player', 'mediaContainer', 'coordinates', 'mwe-math-mathml-inline', 'mwe-math-mathml-display', 'mwe-math-mathml-a11y', 'cite-bracket', 'mw-jump-link', 'magnify', 'need_ref', 'need_ref_tag', 'mw-hidden-catlinks', 'mw-file-element-missing', 'haudio', 'noexcerpt']);
  const JUNK_ID = new Set(['coordinates', 'toc', 'normdaten', 'catlinks', 'siteSub', 'contentSub', 'jump-to-nav', 'stub', 'Bandeau-portail']);
  const SENS = /suicid|murder|meurtre|\bmord|omicid|assassin|asesin|ermordet|serial kill|terroris|genocid|génocid|völkermord|massacre|massaker|masacre|\bstrage\b|\brape\b|\bviol\b|vergewaltig|sexual (?:abuse|violence|assault)|sex crime|abus sexuel|pornogra|\bporn|\berotic|érotique|\berotik|nudit|nudism|desnud|\bnackt|\bnudi\b|\bdrogas?\b|\bdrogues?\b|recreational drug|psychoactive|cannabis|(?:^|[^-a-z])alcoholic (?:beverage|drink)|boissons? alcoolis|bebidas? alcoh[oó]lica|alkoholische getr|bevande alcoliche|\btortur|\bnazis?\b|nazismo|nazisme|holocaust|shoah|\bexecuted\b|hingerichtet|giustiziat|ejecutad|executad|firearm|prostitu|p[eéä]+dophil|self-harm|automutil|hate group/i;
  const RUDE = /(^|[^a-z])(f+u+c*k+|sh+i+t+|b+i+t+c+h+|c+u+n+t+|n+i+gg+(?:e+r+|a+)|f+a+g+(?:g*o+t+)?|wh+o+r+e+|s+l+u+t+|p+u+s+s+y+|c+o+c+k+|a+s+s+h+o+l+e+|p+o+r+n+o*|put(?:e|ain)|salop(?:e|ard)|conn(?:ard|asse)|encul[eé]|merde|niqu(?:e|er)|nazi|hitler|hentai|xxx|sexy?)(?:s|e[dr]|ing|y)?(?![a-z])/i;

  const T = (s, o) => {
    const g = window.gpI18n;
    let v = s;
    if (g && typeof g.t === 'function') { try { v = g.t(s); } catch (e) {} }
    return o ? String(v).replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : v;
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const siteLang = () => { const g = window.gpI18n; const l = g && typeof g.lang === 'string' ? g.lang : 'en'; return LANGS.includes(l) ? l : 'en'; };
  const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
  const pad = n => (n < 10 ? '0' : '') + n;
  const fmtT = (ms, tenth) => {
    ms = Math.max(0, ms || 0);
    const s = tenth ? Math.floor(ms / 100) / 10 : Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60), sec = s - m * 60;
    const ss = tenth ? (sec < 10 ? '0' : '') + sec.toFixed(1) : pad(Math.floor(sec));
    return h ? h + ':' + pad(m - h * 60) + ':' + ss : m + ':' + ss;
  };
  const clicksT = n => n === 1 ? T('1 click') : T('{n} clicks', { n });
  const dayNo = () => Math.floor((Date.now() - D0) / 864e5);
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const myName = () => {
    try { const p = JSON.parse(localStorage.getItem('gameplay:profile')); const n = p && (p.username || p.displayName); if (n) return String(n).replace(/[<>&"']/g, '').slice(0, 16) || 'You'; } catch (e) {}
    return 'You';
  };

  const normT = s => {
    s = String(s == null ? '' : s).replace(/[_ ]/g, ' ').replace(/\s+/g, ' ').trim();
    const h = s.indexOf('#');
    if (h >= 0) s = s.slice(0, h).trim();
    if (!s) return '';
    const f = String.fromCodePoint(s.codePointAt(0));
    return (f === 'ß' ? f : f.toUpperCase()) + s.slice(f.length);
  };
  const hrefTitle = h => {
    const m = /^\/wiki\/([^?#]+)(?:#.*)?$/.exec(String(h || ''));
    if (!m) return '';
    let t;
    try { t = decodeURIComponent(m[1]); } catch (e) { return ''; }
    t = normT(t);
    return t && !NSRE.test(t) && !/[<>\[\]{}|]/.test(t) ? t : '';
  };
  const wikiUrl = (l, t) => 'https://' + l + '.wikipedia.org/wiki/' + encodeURIComponent(normT(t).replace(/ /g, '_')).replace(/%2F/g, '/').replace(/%3A/g, ':');
  const safeImg = s => {
    if (!s || typeof s !== 'string' || s.length > 2000) return '';
    let u;
    try { u = new URL(s.trim(), 'https://upload.wikimedia.org/'); } catch (e) { return ''; }
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return '';
    if (u.hostname === 'upload.wikimedia.org' || u.hostname === 'thumb.wikimedia.org' || (u.hostname === 'wikimedia.org' && u.pathname.indexOf('/api/rest_v1/media/math/render/') === 0)) return u.href;
    return '';
  };
  const safeSet = s => {
    if (!s || typeof s !== 'string' || s.length > 4000) return '';
    const out = [];
    for (const part of s.split(',')) {
      const m = /^\s*(\S+)\s+(\d+(?:\.\d+)?[xw])\s*$/.exec(part);
      const u = m && safeImg(m[1]);
      if (u) out.push(u + ' ' + m[2]);
    }
    return out.join(', ');
  };

  let XD = null;
  const xdoc = () => XD || (XD = document.implementation.createHTMLDocument(''));
  const textOf = html => { try { return new DOMParser().parseFromString('<!DOCTYPE html><body>' + String(html || ''), 'text/html').body.textContent.replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } };
  const junk = c => { for (const t of c.split(/\s+/)) if (t && (JUNK.has(t) || /^(box-|bandeau-|avviso|ambox)/.test(t))) return true; return false; };
  const hasTok = (c, re) => re.test(c);
  function headOf(n) {
    if (n.nodeType !== 1) return null;
    const tag = n.localName;
    if (/^h[1-6]$/.test(tag)) return [+tag[1], n.textContent];
    if (tag === 'div' && /(^|\s)mw-heading(\s|$|\d)/.test(n.getAttribute('class') || '')) { const h = n.querySelector('h1,h2,h3,h4,h5,h6'); if (h) return [+h.localName[1], h.textContent]; }
    return null;
  }
  function sanitize(html, ok, opt) {
    const D = xdoc(), src = new DOMParser().parseFromString('<!DOCTYPE html><html><body>' + String(html || '') + '</body></html>', 'text/html');
    const X = { D, ok: ok || new Set(), links: [], n: 0, img: 0, nav: 0, inA: 0, gal: 0, max: (opt && opt.max) || 60000 };
    const out = D.createDocumentFragment();
    const top = src.body.querySelector('.mw-parser-output') || src.body;
    let skip = 0;
    for (const n of Array.from(top.childNodes)) {
      const h = headOf(n);
      if (h) {
        if (skip && h[0] > skip) continue;
        skip = 0;
        if (DROP_SEC.has(fold(h[1]))) { skip = h[0]; continue; }
      } else if (skip) continue;
      const c = conv(n, X, 0);
      if (c) out.append(c);
      if (X.n > X.max) break;
    }
    return { frag: out, links: X.links };
  }
  function kids(n, e, X, d) { for (const c of Array.from(n.childNodes)) { const k = conv(c, X, d + 1); if (k) e.append(k); if (X.n > X.max) break; } return e; }
  function frag(n, X, d) { return kids(n, X.D.createDocumentFragment(), X, d); }
  const empty = e => !e.textContent.trim() && !e.querySelector('img');
  function conv(n, X, d) {
    if (++X.n > X.max || d > 46) return null;
    if (n.nodeType === 3) return X.D.createTextNode(n.nodeValue);
    if (n.nodeType !== 1) return null;
    const tag = n.localName;
    if (!tag || DROP_TAG.has(tag) || tag.indexOf(':') >= 0) return null;
    const cls = n.getAttribute('class') || '';
    if (cls && junk(cls)) return null;
    const id = n.getAttribute('id');
    if (id && JUNK_ID.has(id)) return null;
    const st = n.getAttribute('style');
    if (st && /display\s*:\s*none|visibility\s*:\s*hidden/i.test(st)) return null;
    if (n.hasAttribute('hidden') || n.getAttribute('aria-hidden') === 'true' && tag !== 'img') return null;
    if (tag === 'a') return link(n, X, d);
    if (tag === 'img') return image(n, cls, st, X);
    if (/^h[1-6]$/.test(tag)) { const e = X.D.createElement('h' + clamp(+tag[1], 2, 4)); kids(n, e, X, d); return empty(e) ? null : e; }
    if (!X.nav && /(^|\s)(navbox|NavFrame|sidebar|vertical-navbox)(\s|$)/.test(cls)) return navbox(n, X, d);
    if (tag === 'table') return table(n, cls, X, d);
    if (tag === 'div' && /(^|\s)(infobox|infobox_v3|infobox_v2|sinottico)(\s|$)/.test(cls)) { const e = X.D.createElement('div'); e.className = 'wr-ib wr-ibd'; kids(n, e, X, d); return empty(e) ? null : e; }
    if (tag === 'div' && !X.gal && /(^|\s)thumb(\s|$)/.test(cls)) { const e = X.D.createElement('figure'); e.className = /tleft/.test(cls) ? 'l' : /tnone|center/.test(cls) ? 'c' : 'r'; kids(n, e, X, d); return e.querySelector('img') ? e : null; }
    if (tag === 'div' && /(^|\s)thumbcaption(\s|$)/.test(cls)) { const e = X.D.createElement('figcaption'); kids(n, e, X, d); return empty(e) ? null : e; }
    const m = KEEP[tag];
    if (!m) return frag(n, X, d);
    const e = X.D.createElement(m);
    if (m === 'td' || m === 'th') ['colspan', 'rowspan'].forEach(a => { const v = parseInt(n.getAttribute(a), 10); if (v > 1 && v <= 30) e.setAttribute(a, String(v)); });
    if (m === 'ol') { const v = parseInt(n.getAttribute('start'), 10); if (v > 1 && v < 100000) e.setAttribute('start', String(v)); }
    if (m === 'abbr') { const v = n.getAttribute('title'); if (v) e.setAttribute('title', v.slice(0, 120)); }
    if (m === 'ul' || m === 'ol') { if (hasTok(cls, /(^|\s)gallery(\s|$)/)) { e.className = 'gal'; X.gal++; kids(n, e, X, d); X.gal--; return empty(e) ? null : e; } if (hasTok(cls, /(^|\s)hlist(\s|$)/)) e.className = 'hl'; }
    if (m === 'div' && hasTok(cls, /(^|\s)hlist(\s|$)/)) e.className = 'hl';
    if (m === 'figure') { e.className = /mw-halign-left/.test(cls) ? 'l' : /mw-halign-center|mw-halign-none/.test(cls) ? 'c' : 'r'; kids(n, e, X, d); return e.querySelector('img') ? e : null; }
    kids(n, e, X, d);
    if ((m === 'p' || m === 'div' || m === 'li' || m === 'dd' || m === 'dt' || m === 'blockquote' || m === 'caption' || m === 'figcaption') && empty(e)) return null;
    if ((m === 'ul' || m === 'ol' || m === 'dl') && !e.firstElementChild) return null;
    return e;
  }
  function link(n, X, d) {
    const t = X.inA ? '' : hrefTitle(n.getAttribute('href'));
    if (t && (X.ok.size ? X.ok.has(t) : true)) {
      const a = X.D.createElement('a');
      a.className = 'wr-a';
      a.setAttribute('role', 'link');
      a.setAttribute('tabindex', '0');
      a.setAttribute('data-i', String(X.links.length));
      X.links.push(t);
      X.inA++; kids(n, a, X, d); X.inA--;
      if (empty(a)) { X.links.pop(); return null; }
      return a;
    }
    return frag(n, X, d);
  }
  function image(n, cls, st, X) {
    if (++X.img > 500) return null;
    const s = safeImg(n.getAttribute('src'));
    if (!s) return null;
    const im = X.D.createElement('img');
    im.setAttribute('loading', 'lazy');
    im.setAttribute('decoding', 'async');
    im.setAttribute('referrerpolicy', 'no-referrer');
    im.setAttribute('draggable', 'false');
    const w = parseInt(n.getAttribute('width'), 10), h = parseInt(n.getAttribute('height'), 10);
    if (w > 0 && w < 3000 && h > 0 && h < 3000) { im.setAttribute('width', String(w)); im.setAttribute('height', String(h)); }
    const ss = safeSet(n.getAttribute('srcset'));
    if (ss) im.setAttribute('srcset', ss);
    im.setAttribute('src', s);
    const alt = n.getAttribute('alt');
    im.setAttribute('alt', alt ? alt.slice(0, 160) : '');
    const c = [];
    if (/(^|\s)(skin-invert|mw-invert|skin-invert-image)(\s|$)/.test(cls)) c.push('inv');
    if ((w > 0 && w <= 40) || (h > 0 && h <= 28)) c.push('ic');
    if (/mwe-math-fallback/.test(cls)) {
      c.push('mth');
      const mw = /width:\s*([\d.]+)ex/.exec(st || ''), mh = /height:\s*([\d.]+)ex/.exec(st || ''), mv = /vertical-align:\s*(-?[\d.]+)ex/.exec(st || '');
      const css = [];
      if (mw && +mw[1] < 200) css.push('width:' + (+mw[1]) + 'ex');
      if (mh && +mh[1] < 200) css.push('height:' + (+mh[1]) + 'ex');
      if (mv && Math.abs(+mv[1]) < 50) css.push('vertical-align:' + (+mv[1]) + 'ex');
      if (css.length) im.setAttribute('style', css.join(';'));
    }
    if (c.length) im.className = c.join(' ');
    return im;
  }
  function table(n, cls, X, d) {
    const ib = /(^|\s)(infobox|infobox_v2|infobox_v3|sinottico|taxobox|biota)(\s|$)/.test(cls);
    const t = X.D.createElement('table');
    kids(n, t, X, d);
    if (!t.querySelector('td,th') || empty(t)) return null;
    if (ib) { t.className = 'wr-ib'; return t; }
    const w = X.D.createElement('div');
    w.className = 'wr-tw';
    w.append(t);
    return w;
  }
  function navbox(n, X, d) {
    X.nav++;
    const D = X.D, dt = D.createElement('details'), sm = D.createElement('summary');
    dt.className = 'wr-nb';
    const tt = n.querySelector('.navbox-title, .NavHead, .sidebar-title, .sidebar-heading');
    if (tt) { const k = frag(tt, X, d + 1); sm.append(k); }
    if (!sm.textContent.trim()) sm.textContent = '…';
    dt.append(sm);
    let any = false;
    n.querySelectorAll('td.navbox-list, .NavContent, .sidebar-content, .sidebar-list').forEach(td => {
      if (td.querySelector('td.navbox-list, .sidebar-content, .sidebar-list')) return;
      const r = D.createElement('div');
      r.className = 'wr-nr';
      const tr = td.parentElement, g = tr && tr.localName === 'tr' ? tr.querySelector(':scope > th.navbox-group') : null;
      if (g) { const b = D.createElement('b'); b.append(frag(g, X, d + 1)); if (b.textContent.trim()) r.append(b); }
      r.append(frag(td, X, d + 1));
      if (r.textContent.trim()) { dt.append(r); any = true; }
    });
    if (!any) { const r = D.createElement('div'); r.className = 'wr-nr'; r.append(frag(n, X, d + 1)); if (r.textContent.trim()) { dt.append(r); any = true; } }
    X.nav--;
    return any ? dt : null;
  }

  let qTail = Promise.resolve();
  const queued = fn => { const p = qTail.then(fn, fn); qTail = p.then(() => {}, () => {}); return p; };
  const wErr = (k, w) => { const e = new Error(k); e.k = k; if (w) e.wait = w; return e; };
  const NETH = { mock: null };
  function apiGet(lang, params, ms, skip) {
    if (!LANGS.includes(lang)) return Promise.reject(wErr('api'));
    return queued(async () => {
      if (skip && skip()) return null;
      const u = 'https://' + lang + '.wikipedia.org/w/api.php?' + new URLSearchParams(Object.assign({}, params, { format: 'json', formatversion: '2', origin: '*' })).toString();
      const ac = typeof AbortController === 'function' ? new AbortController() : null;
      let to = false;
      const tm = setTimeout(() => { to = true; if (ac) ac.abort(); }, ms || 12000);
      try {
        let r;
        try { r = await fetch(u, { signal: ac ? ac.signal : undefined, credentials: 'omit', mode: 'cors' }); } catch (e) { throw wErr(to ? 'timeout' : 'net'); }
        if (r.status === 429 || r.status === 503) { const ra = parseInt(r.headers.get('retry-after'), 10); throw wErr('busy', ra > 0 && ra < 120 ? ra : 8); }
        if (!r.ok) throw wErr(r.status === 404 ? 'missing' : 'http');
        let j;
        try { j = await r.json(); } catch (e) { throw wErr(to ? 'timeout' : 'blocked'); }
        if (!j || typeof j !== 'object') throw wErr('blocked');
        if (j.error) throw wErr(/missingtitle|invalidtitle|nosuchpageid|pagecannotexist/.test(String(j.error.code || '')) ? 'missing' : 'api');
        return j;
      } finally { clearTimeout(tm); }
    });
  }
  const PC = new Map(), PA = new Map();
  const pkey = (l, t) => l + '|' + normT(t);
  const canonKey = (l, t) => PA.get(pkey(l, t)) || pkey(l, t);
  const peekPage = (l, t) => PC.get(canonKey(l, t)) || null;
  function cacheGet(l, t) { const k = canonKey(l, t), p = PC.get(k); if (p) { PC.delete(k); PC.set(k, p); } return p || null; }
  function cachePut(p, al) {
    const k = pkey(p.lang, p.title);
    PC.delete(k); PC.set(k, p);
    al.forEach(a => { const ak = pkey(p.lang, a); if (ak !== k) PA.set(ak, k); });
    while (PC.size > MAXP) PC.delete(PC.keys().next().value);
    if (PA.size > 6000) PA.clear();
  }
  async function loadPage(l, t) {
    const c = cacheGet(l, t);
    if (c) return c;
    const j = await apiGet(l, { action: 'parse', page: normT(t), redirects: '1', prop: 'text|displaytitle|links|properties', disableeditsection: '1', disabletoc: '1', disablelimitreport: '1' }, 16000);
    const P = j && j.parse;
    if (!P || typeof P.text !== 'string' || !(+P.pageid > 0) || typeof P.title !== 'string') throw wErr('missing');
    const ok = new Set();
    if (Array.isArray(P.links)) P.links.forEach(x => { if (x && x.ns === 0 && x.exists !== false && typeof x.title === 'string') { const n = normT(x.title); if (n && !NSRE.test(n)) ok.add(n); } });
    let pr = P.properties || {};
    if (Array.isArray(pr)) { const o = {}; pr.forEach(x => { if (x && typeof x.name === 'string') o[x.name] = x['*'] || x.value || ''; }); pr = o; }
    const title = normT(P.title), s = sanitize(P.text, ok);
    const p = { lang: l, title, disp: (textOf(P.displaytitle) || title).slice(0, 200), pageid: +P.pageid, qid: typeof pr.wikibase_item === 'string' ? pr.wikibase_item : '', sd: typeof pr['wikibase-shortdesc'] === 'string' ? pr['wikibase-shortdesc'].slice(0, 200) : '', frag: s.frag, links: s.links, lset: ok };
    cachePut(p, [t].concat(Array.isArray(P.redirects) ? P.redirects.map(r => r && r.from).filter(x => typeof x === 'string') : []));
    return p;
  }
  async function targetInfo(l, t) {
    const j = await apiGet(l, { action: 'query', titles: normT(t), redirects: '1', prop: 'info|description|extracts|pageimages|pageprops|redirects', rdlimit: 'max', rdnamespace: '0', exintro: '1', explaintext: '1', exsentences: '2', exlimit: '1', piprop: 'thumbnail', pithumbsize: '240', ppprop: 'wikibase_item|disambiguation' }, 12000);
    const pg = j && j.query && Array.isArray(j.query.pages) ? j.query.pages[0] : null;
    if (!pg || pg.missing || pg.invalid || !(+pg.pageid > 0)) throw wErr('missing');
    const red = new Set();
    (pg.redirects || []).forEach(r => { if (r && typeof r.title === 'string') red.add(normT(r.title)); });
    ((j.query && j.query.redirects) || []).concat((j.query && j.query.normalized) || []).forEach(r => { if (r && typeof r.from === 'string') red.add(normT(r.from)); });
    const pp = pg.pageprops || {};
    return { title: normT(pg.title), pageid: +pg.pageid, qid: typeof pp.wikibase_item === 'string' ? pp.wikibase_item : '', dis: 'disambiguation' in pp, sd: typeof pg.description === 'string' ? pg.description.slice(0, 200) : '', ext: typeof pg.extract === 'string' ? pg.extract.replace(/\s+/g, ' ').trim().slice(0, 420) : '', thumb: pg.thumbnail && safeImg(pg.thumbnail.source) || '', red };
  }
  async function checkCustom(l, a, b) {
    const j = await apiGet(l, { action: 'query', titles: normT(a) + '|' + normT(b), redirects: '1', prop: 'info|pageprops|categories', clshow: '!hidden', cllimit: 'max', ppprop: 'wikibase_item|disambiguation' }, 12000);
    const q = (j && j.query) || {}, map = new Map();
    (q.normalized || []).concat(q.redirects || []).forEach(r => { if (r && r.from) map.set(normT(r.from), normT(r.to)); });
    const fin = t => { t = normT(t); for (let i = 0; i < 4 && map.has(t); i++) t = map.get(t); return t; };
    const pages = new Map((q.pages || []).map(p => [normT(p.title), p]));
    return [a, b].map(x => { const p = pages.get(fin(x)); if (!p || p.missing || p.invalid) return { bad: 'missing', t: normT(x) }; const pp = p.pageprops || {}; const cats = (p.categories || []).map(c => c.title || ''); return { t: normT(p.title), qid: pp.wikibase_item || '', dis: 'disambiguation' in pp, sens: SENS.test(p.title) || RUDE.test(fold(p.title)) || cats.some(c => SENS.test(c)) }; });
  }

  const LI = l => 3 + LANGS.indexOf(l);
  const CQ = new Set(WR_DATA.cq);
  const CT = {};
  const ctSet = l => CT[l] || (CT[l] = new Set((WR_DATA.ct[l] || []).map(normT)));
  const pool = l => WR_DATA.items.filter(it => it[LI(l)]);
  function pickPair(l, diff, theme, r, avoid) {
    const all = pool(l);
    const tg = all.filter(it => it[2] === diff && (theme === 'any' || it[1] === theme));
    const T0 = (tg.length ? tg : all.filter(it => it[2] === diff)).filter(it => !avoid || !avoid.has(it[0]));
    const tgt = T0.length ? T0[Math.floor(r() * T0.length)] : all[Math.floor(r() * all.length)];
    const sp = all.filter(it => it !== tgt && it[1] !== tgt[1] && (diff === 'h' ? it[2] !== 'e' : diff === 'e' ? true : it[2] !== 'e' || r() < .3));
    const st = sp[Math.floor(r() * sp.length)] || all.find(it => it !== tgt);
    return { start: st[LI(l)], target: tgt[LI(l)], sq: st[0], tq: tgt[0], th: tgt[1] };
  }
  function dailyPair(l, day) {
    const r = rng(day * 2654435761 + 97);
    const full = WR_DATA.items.filter(it => LANGS.every(x => it[LI(x)]));
    const tg = full.filter(it => it[2] === (day % 3 === 2 ? 'h' : 'm'));
    const tgt = tg[Math.floor(r() * tg.length)];
    const sp = full.filter(it => it !== tgt && it[1] !== tgt[1] && it[2] !== 'e');
    const st = sp[Math.floor(r() * sp.length)];
    return tgt && st ? { start: st[LI(l)], target: tgt[LI(l)], sq: st[0], tq: tgt[0] } : null;
  }

  function cleanSave(x) {
    const S = { v: 1, lang: null, diff: 'm', theme: 'any', img: 1, rules: { back: 1, find: 1, ctry: 1, cl: 0, tl: 0 }, daily: {}, best: {}, rec: { won: 0, played: 0, streak: 0, sd: -1, be: 0, bm: 0, bh: 0 }, live: null, run: null };
    if (!x || typeof x !== 'object' || Array.isArray(x)) return S;
    if (LANGS.includes(x.lang)) S.lang = x.lang;
    if (['e', 'm', 'h'].includes(x.diff)) S.diff = x.diff;
    if (x.theme === 'any' || THEMES.some(t => t[0] === x.theme)) S.theme = x.theme;
    if (x.img === 0) S.img = 0;
    const r = x.rules;
    if (r && typeof r === 'object') {
      S.rules.back = r.back === 0 ? 0 : 1; S.rules.find = r.find === 0 ? 0 : 1; S.rules.ctry = r.ctry === 0 ? 0 : 1;
      S.rules.cl = CL.includes(r.cl) ? r.cl : 0; S.rules.tl = TL.includes(r.tl) ? r.tl : 0;
    }
    const okRes = v => v && typeof v === 'object' && Number.isFinite(v.t) && v.t >= 0 && v.t < 864e5 && Number.isInteger(v.c) && v.c >= 0 && v.c < 10000;
    const okPath = p => Array.isArray(p) ? p.filter(s => typeof s === 'string' && s.length < 260).slice(0, 60) : [];
    if (x.daily && typeof x.daily === 'object' && !Array.isArray(x.daily)) Object.keys(x.daily).filter(k => /^(en|fr|es|de|it|pt):\d{1,6}$/.test(k)).slice(-90).forEach(k => { const v = x.daily[k]; if (okRes(v)) S.daily[k] = { w: v.w ? 1 : 0, t: Math.round(v.t), c: v.c, p: okPath(v.p) }; });
    if (x.best && typeof x.best === 'object' && !Array.isArray(x.best)) Object.keys(x.best).filter(k => k.length < 600).slice(-200).forEach(k => { const v = x.best[k]; if (okRes(v)) S.best[k] = { t: Math.round(v.t), c: v.c, p: okPath(v.p) }; });
    const rc = x.rec;
    if (rc && typeof rc === 'object') ['won', 'played', 'streak', 'be', 'bm', 'bh'].forEach(k => { const v = rc[k]; if (Number.isFinite(v) && v >= 0 && v < 1e9) S.rec[k] = Math.round(v); });
    if (rc && Number.isInteger(rc.sd) && rc.sd >= -1 && rc.sd < 1e6) S.rec.sd = rc.sd;
    const lv = x.live;
    if (lv && typeof lv === 'object' && typeof lv.k === 'string' && /^(en|fr|es|de|it|pt):\d{1,6}$/.test(lv.k) && typeof lv.g === 'string' && lv.g.length < 260 && Array.isArray(lv.p) && Array.isArray(lv.st) && Number.isInteger(lv.c) && lv.c >= 0 && lv.c < 10000 && Number.isFinite(lv.ck) && lv.ck >= 0 && lv.ck < 864e5) {
      const p = lv.p.filter(z => z && typeof z === 'object' && typeof z.t === 'string' && z.t && z.t.length < 260).slice(0, 200).map(z => ({ t: z.t, b: z.b ? 1 : 0 })), st = lv.st.filter(t => typeof t === 'string' && t && t.length < 260).slice(0, 200);
      if (p.length && st.length) S.live = { k: lv.k, g: lv.g, p, st, c: lv.c, ck: Math.round(lv.ck) };
    }
    const ru = x.run, okT = v => typeof v === 'string' && v && v.length < 260;
    if (ru && typeof ru === 'object' && (ru.m === 'random' || ru.m === 'custom') && LANGS.includes(ru.l) && typeof ru.id === 'string' && /^[a-z0-9]{1,24}$/.test(ru.id) && okT(ru.s) && okT(ru.g) && Array.isArray(ru.p) && Array.isArray(ru.st) && Number.isInteger(ru.c) && ru.c >= 0 && ru.c < 10000 && Number.isFinite(ru.ck) && ru.ck >= 0 && ru.ck < 864e5) {
      const p = ru.p.filter(z => z && typeof z === 'object' && okT(z.t)).slice(0, 200).map(z => ({ t: z.t, b: z.b ? 1 : 0 })), st = ru.st.filter(okT).slice(0, 200), r = ru.r && typeof ru.r === 'object' ? ru.r : {};
      const rules = { back: r.back === 0 ? 0 : 1, find: r.find === 0 ? 0 : 1, ctry: r.ctry === 0 ? 0 : 1, cl: CL.includes(r.cl) ? r.cl : 0, tl: TL.includes(r.tl) ? r.tl : 0 };
      if (p.length && st.length && !(rules.cl && ru.c >= rules.cl) && !(rules.tl && ru.ck >= rules.tl * 1000)) S.run = { m: ru.m, l: ru.l, id: ru.id, d: ['e', 'm', 'h'].includes(ru.d) ? ru.d : '', th: ru.th === 'any' || THEMES.some(t => t[0] === ru.th) ? ru.th : 'any', r: rules, s: ru.s, g: ru.g, sq: typeof ru.sq === 'string' ? ru.sq.slice(0, 600) : '', tq: typeof ru.tq === 'string' ? ru.tq.slice(0, 600) : '', p, st, c: ru.c, ck: Math.round(ru.ck) };
    }
    return S;
  }

  let AU = null;
  const tone = (api, f, d, type, v, f2, dl) => {
    if (api.muted) return;
    try {
      AU = AU || new (window.AudioContext || window.webkitAudioContext)();
      if (AU.state === 'suspended') AU.resume();
      const t = AU.currentTime + (dl || 0), o = AU.createOscillator(), g = AU.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .05, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(AU.destination); o.start(t); o.stop(t + d + .03);
    } catch (e) {}
  };
  const SND = {
    click: a => tone(a, 740, .05, 'triangle', .035, 990),
    load: a => { tone(a, 523, .08, 'sine', .028, 660); tone(a, 784, .1, 'sine', .022, 0, .06); },
    beep: a => tone(a, 587, .16, 'square', .03),
    go: a => tone(a, 1175, .32, 'square', .035),
    win: a => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(a, f, .26, 'triangle', .06, 0, i * .1)),
    lose: a => [392, 330, 262].forEach((f, i) => tone(a, f, .26, 'sine', .05, 0, i * .16)),
    bad: a => tone(a, 200, .18, 'sawtooth', .03, 130),
    ping: a => tone(a, 988, .12, 'triangle', .04, 1318)
  };

  const ICON = {
    flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg>',
    wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16.4a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/><path d="M3 3l18 18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'
  };
  const LOGO = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M3 32h58M32 3c-9 9-12 19-12 29s3 20 12 29M32 3c9 9 12 19 12 29s-3 20-12 29" fill="none" stroke="currentColor" stroke-width="3"/><path d="M14 23l4 13 4-10 4 10 4-13" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/></svg>';

  const CSS = `
.gm-wiki-race{container-type:inline-size;align-items:stretch;justify-content:flex-start;gap:0;height:clamp(460px,calc(100dvh - var(--goff,250px)),860px);min-height:0;padding:0;border-radius:18px;overflow:hidden;background:var(--surface,#fff);color:var(--fg,#17142b);text-align:left;font-family:var(--sans);box-shadow:inset 0 0 0 1px var(--line,#e6e2f6)}
.gm-wiki-race [hidden]{display:none!important}
.gm-wiki-race button{font-family:var(--sans);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.gm-wiki-race .wr-hd{flex:none;position:relative;z-index:4;display:flex;flex-direction:column;gap:7px;padding:10px 12px 8px;background:var(--surface-2,#f1eeff);border-bottom:1px solid var(--line,#e6e2f6)}
.gm-wiki-race .wr-row{display:flex;align-items:stretch;gap:8px;min-width:0}
.gm-wiki-race .wr-tgt{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:9px;padding:5px 12px 5px 8px;border-radius:14px;border:1.5px solid var(--accent,#6d4cf5);background:var(--surface,#fff);color:var(--fg,#17142b);cursor:pointer;text-align:left;transition:box-shadow .2s}
.gm-wiki-race .wr-tgt:hover{box-shadow:0 0 0 3px var(--accent-soft,#ece8ff)}
.gm-wiki-race .wr-tgt .wr-fl{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:var(--accent,#6d4cf5);color:var(--accent-ink,#fff)}
.gm-wiki-race .wr-tgt .wr-fl svg{width:18px;height:18px}
.gm-wiki-race .wr-tk{display:flex;flex-direction:column;min-width:0;line-height:1.15}
.gm-wiki-race .k{font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--muted,#6b6785)}
.gm-wiki-race .wr-tn{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-wiki-race .wr-stat{flex:none;display:flex;flex-direction:column;justify-content:center;align-items:center;min-width:66px;padding:4px 10px;border-radius:14px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);line-height:1.15}
.gm-wiki-race .wr-stat b{font:900 18px/1.15 var(--sans);font-variant-numeric:tabular-nums;white-space:nowrap}
.gm-wiki-race .wr-stat.low b{color:var(--danger,#d93a4a)}
.gm-wiki-race .wr-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:0 15px;border-radius:999px;border:1.5px solid var(--line,#e6e2f6);background:var(--surface,#fff);color:var(--fg,#17142b);font:800 13.5px/1 var(--sans);cursor:pointer;white-space:nowrap;transition:transform .2s,background .15s,border-color .15s,opacity .2s}
.gm-wiki-race .wr-btn svg{width:16px;height:16px}
.gm-wiki-race .wr-btn:hover:not(:disabled){border-color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-btn:active:not(:disabled){transform:scale(.96)}
.gm-wiki-race .wr-btn:disabled{opacity:.42;cursor:default}
.gm-wiki-race .wr-btn:focus-visible,.gm-wiki-race .wr-tgt:focus-visible,.gm-wiki-race .wr-step:focus-visible{outline:2.5px solid var(--accent,#6d4cf5);outline-offset:2px}
.gm-wiki-race .wr-btn.pri{background:var(--accent,#6d4cf5);border-color:var(--accent,#6d4cf5);color:var(--accent-ink,#fff);box-shadow:0 8px 18px -10px rgba(108,92,231,.9)}
.gm-wiki-race .wr-btn.pri:hover:not(:disabled){filter:brightness(1.07)}
.gm-wiki-race .wr-btn.big{min-height:48px;padding:0 26px;font-size:15.5px}
.gm-wiki-race .wr-btn.warn{color:var(--danger,#d93a4a)}
.gm-wiki-race .wr-btn.ghost{background:transparent}
.gm-wiki-race .wr-r2{align-items:center;gap:8px}
.gm-wiki-race .wr-path{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:3px;overflow-x:auto;scrollbar-width:none;white-space:nowrap;mask-image:linear-gradient(90deg,transparent 0,#000 14px,#000 calc(100% - 14px),transparent 100%);padding:2px 14px}
.gm-wiki-race .wr-path::-webkit-scrollbar{display:none}
.gm-wiki-race .wr-step{flex:none;max-width:210px;overflow:hidden;text-overflow:ellipsis;padding:4px 10px;border-radius:999px;border:1px solid var(--line,#e6e2f6);background:var(--surface,#fff);color:var(--fg,#17142b);font:800 12.5px/1.2 var(--sans);cursor:pointer}
.gm-wiki-race .wr-step:hover{border-color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-step.cur{background:var(--accent-soft,#ece8ff);border-color:var(--accent,#6d4cf5);color:var(--accent,#6d4cf5);cursor:default}
.gm-wiki-race .wr-step.bk{font-style:italic;opacity:.8}
.gm-wiki-race .wr-step.pk{box-shadow:0 0 0 2px var(--accent,#6d4cf5)}
.gm-wiki-race .wr-sep{flex:none;width:12px;height:12px;color:var(--muted,#6b6785);opacity:.7}
.gm-wiki-race .wr-sep svg{width:12px;height:12px;display:block}
.gm-wiki-race .wr-opp{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:1px}
.gm-wiki-race .wr-opp::-webkit-scrollbar{display:none}
.gm-wiki-race .wr-op{flex:none;display:flex;align-items:center;gap:6px;max-width:260px;padding:3px 10px 3px 4px;border-radius:999px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);font:700 12px/1.2 var(--sans)}
.gm-wiki-race .wr-op i{flex:none;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--c,#6d4cf5);color:#fff;font:900 10px var(--sans);font-style:normal}
.gm-wiki-race .wr-op span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wiki-race .wr-op em{font-style:normal;color:var(--muted,#6b6785);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wiki-race .wr-op.fin{border-color:var(--good,#22b07d)}
.gm-wiki-race .wr-op.fin em{color:var(--good,#22b07d);font-weight:900}
.gm-wiki-race .wr-op.out{opacity:.55}
.gm-wiki-race .wr-grace{flex:none;align-self:center;font:900 12px var(--sans);color:var(--danger,#d93a4a);white-space:nowrap}
.gm-wiki-race .wr-read{flex:1 1 auto;min-height:0;position:relative;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-behavior:auto;background:var(--surface,#fff);transition:filter .25s}
.gm-wiki-race .wr-read.blur{filter:blur(7px);pointer-events:none}
.gm-wiki-race .wr-read.noimg img,.gm-wiki-race .wr-read.noimg figure,.gm-wiki-race .wr-read.noimg .gal{display:none}
.gm-wiki-race .wr-read.peek{background:var(--surface-2,#f1eeff)}
.gm-wiki-race .wr-read.peek .wr-art{padding-top:72px}
.gm-wiki-race .wr-art{max-width:800px;margin:0 auto;padding:22px 26px 48px;font:400 16px/1.65 var(--font,system-ui);color:var(--fg,#17142b);overflow-wrap:break-word;user-select:text;-webkit-user-select:text}
.gm-wiki-race .wr-art::after{content:"";display:block;clear:both}
.gm-wiki-race .wr-art h1{margin:0 0 2px;font:800 31px/1.18 var(--font,system-ui);letter-spacing:-.015em}
.gm-wiki-race .wr-art .wr-sd{margin:0 0 16px;color:var(--muted,#6b6785);font-size:14.5px;font-weight:600}
.gm-wiki-race .wr-art h2{clear:both;margin:30px 0 10px;padding-bottom:6px;border-bottom:1.5px solid var(--line,#e6e2f6);font:800 23px/1.25 var(--font,system-ui)}
.gm-wiki-race .wr-art h3{margin:22px 0 6px;font:800 18.5px/1.3 var(--font,system-ui)}
.gm-wiki-race .wr-art h4{margin:18px 0 4px;font:800 16px/1.3 var(--font,system-ui)}
.gm-wiki-race .wr-art p{margin:0 0 13px}
.gm-wiki-race .wr-art ul,.gm-wiki-race .wr-art ol{margin:0 0 13px;padding-left:26px}
.gm-wiki-race .wr-art li{margin:2px 0}
.gm-wiki-race .wr-art dl{margin:0 0 12px}
.gm-wiki-race .wr-art dt{font-weight:800}
.gm-wiki-race .wr-art dd{margin:0 0 4px 22px}
.gm-wiki-race .wr-art a.wr-a{color:var(--accent,#6d4cf5);font-weight:650;text-decoration:none;border-radius:4px;cursor:pointer;box-shadow:inset 0 -1.5px 0 color-mix(in srgb,var(--accent,#6d4cf5) 28%,transparent)}
.gm-wiki-race .wr-art a.wr-a:hover{background:var(--accent-soft,#ece8ff);box-shadow:inset 0 -2px 0 var(--accent,#6d4cf5)}
.gm-wiki-race .wr-art a.wr-a:focus-visible{outline:2.5px solid var(--accent,#6d4cf5);outline-offset:1px}
.gm-wiki-race .wr-art a.wr-a.seen{color:color-mix(in srgb,var(--accent,#6d4cf5) 62%,var(--fg,#17142b))}
.gm-wiki-race .wr-art a.wr-a.ban{color:var(--muted,#6b6785);text-decoration:line-through;box-shadow:none;cursor:not-allowed}
.gm-wiki-race .wr-art a.wr-a.hit{background:#ffe58a;color:#3d2d00;box-shadow:none}
.gm-wiki-race .wr-art a.wr-a.hitc{background:#ffb938;color:#2c1d00;box-shadow:0 0 0 3px #ffb938}
.gm-wiki-race .wr-read.peek a.wr-a{pointer-events:none;color:inherit;box-shadow:none;font-weight:600}
.gm-wiki-race .wr-art img{max-width:100%;height:auto;vertical-align:middle;border-radius:6px}
.gm-wiki-race .wr-art img.ic,.gm-wiki-race .wr-art img.mth{border-radius:0}
.gm-wiki-race .wr-art img.mth{max-width:none;display:inline}
.gm-wiki-race .wr-art figure{margin:4px 0 14px 20px;float:right;clear:right;max-width:min(290px,46%);padding:6px;border:1px solid var(--line,#e6e2f6);border-radius:14px;background:var(--surface-2,#f1eeff)}
.gm-wiki-race .wr-art figure.l{float:left;clear:left;margin:4px 20px 14px 0}
.gm-wiki-race .wr-art figure.c{float:none;margin:12px auto;max-width:100%;width:fit-content}
.gm-wiki-race .wr-art figure img{display:block;margin:0 auto}
.gm-wiki-race .wr-art figcaption{padding:6px 3px 1px;font-size:13px;line-height:1.42;color:var(--muted,#6b6785)}
.gm-wiki-race .wr-art .wr-ib{float:right;clear:right;width:min(310px,46%);margin:0 0 16px 22px;border:1px solid var(--line,#e6e2f6);border-radius:16px;background:var(--surface-2,#f1eeff);font-size:13.5px;line-height:1.45;border-collapse:separate;border-spacing:0;overflow:hidden}
.gm-wiki-race .wr-art .wr-ib th,.gm-wiki-race .wr-art .wr-ib td{border:0;border-top:1px solid var(--line,#e6e2f6);padding:6px 10px;background:none}
.gm-wiki-race .wr-art .wr-ib tr:first-child>*{border-top:0}
.gm-wiki-race .wr-art .wr-ib th[colspan]{text-align:center;font-size:14.5px}
.gm-wiki-race .wr-art .wr-ib img{margin:0 auto;display:block}
.gm-wiki-race .wr-art .wr-ib table{width:100%}
.gm-wiki-race .wr-art .wr-ibd{padding:8px}
.gm-wiki-race .wr-art .wr-tw{max-width:100%;overflow-x:auto;margin:0 0 14px}
.gm-wiki-race .wr-art table{border-collapse:collapse;font-size:14px;line-height:1.42}
.gm-wiki-race .wr-art th,.gm-wiki-race .wr-art td{padding:5px 9px;border:1px solid var(--line,#e6e2f6);vertical-align:top;text-align:left}
.gm-wiki-race .wr-art th{background:var(--surface-2,#f1eeff);font-weight:800}
.gm-wiki-race .wr-art caption{padding:4px;font-weight:800}
.gm-wiki-race .wr-art details.wr-nb{clear:both;margin:16px 0;border:1px solid var(--line,#e6e2f6);border-radius:14px;background:var(--surface-2,#f1eeff);overflow:hidden}
.gm-wiki-race .wr-art details.wr-nb>summary{padding:9px 14px;font:800 14px/1.3 var(--sans);cursor:pointer;list-style-position:inside}
.gm-wiki-race .wr-art .wr-nr{padding:7px 14px;border-top:1px solid var(--line,#e6e2f6);font-size:13.5px;line-height:1.6}
.gm-wiki-race .wr-art .wr-nr>b{display:block;font:900 11.5px/1.4 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#6b6785)}
.gm-wiki-race .wr-art .wr-nr ul,.gm-wiki-race .wr-art .wr-nr ol,.gm-wiki-race .wr-art ul.hl,.gm-wiki-race .wr-art .hl ul{display:inline;margin:0;padding:0;list-style:none}
.gm-wiki-race .wr-art .wr-nr li,.gm-wiki-race .wr-art ul.hl>li,.gm-wiki-race .wr-art .hl li{display:inline;margin:0}
.gm-wiki-race .wr-art .wr-nr li+li::before,.gm-wiki-race .wr-art ul.hl>li+li::before,.gm-wiki-race .wr-art .hl li+li::before{content:" · ";color:var(--muted,#6b6785);font-weight:900}
.gm-wiki-race .wr-art ul.gal{display:flex;flex-wrap:wrap;gap:12px;padding:0;list-style:none;clear:both}
.gm-wiki-race .wr-art ul.gal>li{flex:0 1 170px;font-size:12.5px;line-height:1.4;color:var(--muted,#6b6785)}
.gm-wiki-race .wr-art ul.gal img{display:block;margin:0 auto 4px}
.gm-wiki-race .wr-art blockquote{margin:0 0 13px;padding:6px 16px;border-left:4px solid var(--accent-soft,#ece8ff);color:var(--muted,#6b6785)}
.gm-wiki-race .wr-art code,.gm-wiki-race .wr-art pre{font-family:var(--mono,monospace);font-size:.9em;background:var(--surface-2,#f1eeff);border-radius:6px;padding:1px 5px}
.gm-wiki-race .wr-art pre{padding:10px 12px;overflow:auto;white-space:pre-wrap}
.gm-wiki-race .wr-art hr{border:0;border-top:1px solid var(--line,#e6e2f6);margin:16px 0}
.gm-wiki-race .wr-art sup,.gm-wiki-race .wr-art sub{font-size:.75em;line-height:0}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .gm-wiki-race{--bg:#12101f;--surface:#1b182d;--surface-2:#252140;--line:#2f2a50;--fg:#f0eeff;--muted:#a29fc0;--accent:#8e74ff;--accent-ink:#12101f;--accent-soft:#2b2552;--danger:#ff6b7a;color-scheme:dark}:root:not([data-theme="light"]) .gm-wiki-race .wr-art img.inv,:root:not([data-theme="light"]) .gm-wiki-race .wr-art img.mth{filter:invert(1) hue-rotate(180deg)}:root:not([data-theme="light"]) .gm-wiki-race .wr-art img:not(.inv):not(.mth):not(.ic){background:#fff}:root:not([data-theme="light"]) .gm-wiki-race .wr-art a.wr-a.hit{background:#8a6d00;color:#fff}:root:not([data-theme="light"]) .gm-wiki-race .wr-art a.wr-a.hitc{background:#c98a00;color:#fff;box-shadow:0 0 0 3px #c98a00}}
:root[data-theme="dark"] .gm-wiki-race{--bg:#12101f;--surface:#1b182d;--surface-2:#252140;--line:#2f2a50;--fg:#f0eeff;--muted:#a29fc0;--accent:#8e74ff;--accent-ink:#12101f;--accent-soft:#2b2552;--danger:#ff6b7a;color-scheme:dark}
:root[data-theme="dark"] .gm-wiki-race .wr-art img.inv,:root[data-theme="dark"] .gm-wiki-race .wr-art img.mth{filter:invert(1) hue-rotate(180deg)}
:root[data-theme="dark"] .gm-wiki-race .wr-art img:not(.inv):not(.mth):not(.ic){background:#fff}
:root[data-theme="dark"] .gm-wiki-race .wr-art a.wr-a.hit{background:#8a6d00;color:#fff}
:root[data-theme="dark"] .gm-wiki-race .wr-art a.wr-a.hitc{background:#c98a00;color:#fff;box-shadow:0 0 0 3px #c98a00}
.gm-wiki-race .wr-ft{flex:none;display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:6px 12px;border-top:1px solid var(--line,#e6e2f6);background:var(--surface-2,#f1eeff);font:700 11.5px/1.3 var(--sans);color:var(--muted,#6b6785);text-align:center}
.gm-wiki-race .wr-ft a{color:var(--muted,#6b6785);text-decoration:underline;text-underline-offset:2px;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wiki-race .wr-ft a:hover{color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-lay{position:absolute;left:0;right:0;bottom:0;z-index:6;display:grid;place-items:safe center;padding:20px;pointer-events:none}
.gm-wiki-race .wr-lay.solid{pointer-events:auto;overflow-y:auto;background:color-mix(in srgb,var(--surface,#fff) 78%,transparent);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.gm-wiki-race .wr-lay .wr-bar{position:absolute;left:0;top:0;height:3px;width:40%;border-radius:0 3px 3px 0;background:var(--accent,#6d4cf5);animation:wrBar 1.1s var(--ease,ease) infinite}
@keyframes wrBar{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
.gm-wiki-race .wr-ld{display:flex;align-items:center;gap:12px;padding:12px 18px;border-radius:16px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);box-shadow:var(--shadow,0 14px 34px rgba(40,24,110,.16));font:800 14px var(--sans);max-width:min(440px,92%);opacity:0;animation:wrIn .25s .25s forwards}
.gm-wiki-race .wr-ld b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wiki-race .wr-spin{flex:none;width:20px;height:20px;border-radius:50%;border:3px solid var(--accent-soft,#ece8ff);border-top-color:var(--accent,#6d4cf5);animation:wrSpin .8s linear infinite}
@keyframes wrSpin{to{transform:rotate(360deg)}}
@keyframes wrIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.gm-wiki-race .wr-card2{width:min(460px,100%);padding:24px 22px 20px;border-radius:22px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);box-shadow:var(--shadow,0 14px 34px rgba(40,24,110,.16));text-align:center;animation:wrIn .3s var(--ease,ease)}
.gm-wiki-race .wr-card2 .wr-ic{display:grid;place-items:center;width:54px;height:54px;margin:0 auto 10px;border-radius:18px;background:var(--accent-soft,#ece8ff);color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-card2 .wr-ic svg{width:28px;height:28px}
.gm-wiki-race .wr-card2 h3{margin:0 0 6px;font:900 20px/1.25 var(--sans)}
.gm-wiki-race .wr-card2 p{margin:0 0 14px;color:var(--muted,#6b6785);font:600 14px/1.5 var(--sans)}
.gm-wiki-race .wr-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gm-wiki-race .wr-cd{display:grid;place-items:center;text-align:center;font:900 clamp(64px,16cqw,128px)/1 var(--sans);color:var(--accent,#6d4cf5);text-shadow:0 6px 0 var(--accent-soft,#ece8ff)}
.gm-wiki-race .wr-cd small{display:block;margin-top:12px;font:800 15px/1.3 var(--sans);color:var(--fg,#17142b);text-shadow:none}
.gm-wiki-race .wr-cd.pop{animation:wrPop .5s var(--spring,ease-out)}
@keyframes wrPop{from{transform:scale(1.6);opacity:0}to{transform:none;opacity:1}}
.gm-wiki-race .wr-pkb{position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:7;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:calc(100% - 20px);padding:8px 10px 8px 16px;border-radius:24px;background:var(--fg,#17142b);color:var(--surface,#fff);font:800 13px var(--sans);box-shadow:var(--shadow,0 14px 34px rgba(40,24,110,.2));pointer-events:auto}
.gm-wiki-race .wr-pkb b{max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wiki-race .wr-pkb .wr-btn{min-height:32px;padding:0 12px;font-size:12.5px}
.gm-wiki-race .wr-find{position:absolute;right:14px;top:10px;z-index:7;display:flex;align-items:center;gap:6px;padding:6px;border-radius:14px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);box-shadow:var(--shadow,0 14px 34px rgba(40,24,110,.16));pointer-events:auto}
.gm-wiki-race .wr-find input{width:190px;height:34px;padding:0 10px;border-radius:10px;border:1.5px solid var(--line,#e6e2f6);background:var(--surface-2,#f1eeff);color:var(--fg,#17142b);font:700 14px var(--sans);outline:0}
.gm-wiki-race .wr-find input:focus{border-color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-find span{min-width:44px;text-align:center;font:800 12px var(--sans);color:var(--muted,#6b6785)}
.gm-wiki-race .wr-find .wr-btn{min-height:34px;width:34px;padding:0}
.gm-wiki-race .wr-pop{position:absolute;z-index:12;inset:0;pointer-events:none}
.gm-wiki-race .wr-pop>*{pointer-events:auto}
.gm-wiki-race .wr-scrim{position:absolute;inset:0;background:rgba(18,16,31,.38);display:grid;place-items:center;padding:18px;animation:wrFade .2s}
@keyframes wrFade{from{opacity:0}to{opacity:1}}
.gm-wiki-race .wr-tc{position:absolute;left:12px;top:60px;width:min(400px,calc(100% - 24px));padding:16px;border-radius:18px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);box-shadow:var(--shadow,0 14px 34px rgba(40,24,110,.2));animation:wrIn .2s}
.gm-wiki-race .wr-tch{display:flex;gap:12px;align-items:flex-start}
.gm-wiki-race .wr-tch img{flex:none;width:84px;height:84px;object-fit:cover;border-radius:12px;background:var(--surface-2,#f1eeff)}
.gm-wiki-race .wr-tch h4{margin:2px 0 2px;font:900 18px/1.2 var(--sans)}
.gm-wiki-race .wr-tch .sd{margin:0;font:700 13px/1.35 var(--sans);color:var(--muted,#6b6785)}
.gm-wiki-race .wr-tc .ext{margin:10px 0 0;font:500 13.5px/1.5 var(--font,system-ui);color:var(--fg,#17142b)}
.gm-wiki-race .wr-pane{position:absolute;inset:0;z-index:10;overflow-y:auto;overscroll-behavior:contain;background:var(--bg,#f6f4ff);padding:clamp(14px,3cqw,28px)}
.gm-wiki-race .wr-box{max-width:900px;margin:0 auto;animation:wrIn .3s var(--ease,ease)}
.gm-wiki-race .wr-top{display:flex;align-items:center;gap:14px;margin-bottom:16px}
.gm-wiki-race .wr-logo{flex:none;display:grid;place-items:center;width:58px;height:58px;border-radius:18px;background:var(--accent,#6d4cf5);color:var(--accent-ink,#fff);box-shadow:0 10px 22px -12px rgba(108,92,231,.9)}
.gm-wiki-race .wr-logo svg{width:38px;height:38px}
.gm-wiki-race .wr-top h2{margin:0;font:900 28px/1.1 var(--sans);letter-spacing:-.02em}
.gm-wiki-race .wr-top p{margin:3px 0 0;color:var(--muted,#6b6785);font:600 14px/1.4 var(--sans)}
.gm-wiki-race .wr-top .wr-tl{flex:1;min-width:0}
.gm-wiki-race .wr-sel{display:flex;flex-direction:column;gap:3px;font:800 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#6b6785)}
.gm-wiki-race select{height:38px;padding:0 30px 0 12px;border-radius:12px;border:1.5px solid var(--line,#e6e2f6);background:var(--surface,#fff) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238a889b' stroke-width='2.6' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E") no-repeat right 9px center/14px;color:var(--fg,#17142b);font:700 14px var(--sans);text-transform:none;letter-spacing:0;appearance:none;-webkit-appearance:none;cursor:pointer;max-width:100%}
.gm-wiki-race select:focus-visible{outline:2.5px solid var(--accent,#6d4cf5);outline-offset:1px}
.gm-wiki-race .wr-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.gm-wiki-race .wr-cont{grid-column:1/-1;border-color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-card{display:flex;flex-direction:column;gap:10px;min-width:0;margin:0;padding:16px 16px 14px;border-radius:20px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);box-shadow:var(--shadow-sm,0 1px 2px rgba(40,24,110,.08))}
.gm-wiki-race .wr-card.hero{background:linear-gradient(135deg,var(--accent,#6d4cf5),color-mix(in srgb,var(--accent,#6d4cf5) 60%,#2b1a7a));color:#fff;border-color:transparent}
.gm-wiki-race .wr-card.hero .wr-kick,.gm-wiki-race .wr-card.hero .wr-note{color:rgba(255,255,255,.82)}
.gm-wiki-race .wr-card.hero .wr-btn.pri{background:#fff;border-color:#fff;color:#4a2fd0}
.gm-wiki-race .wr-card.hero .wr-btn.ghost{color:#fff;border-color:rgba(255,255,255,.45)}
.gm-wiki-race .wr-kick{margin:0;font:900 11.5px/1.2 var(--sans);letter-spacing:.09em;text-transform:uppercase;color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-note{margin:0;color:var(--muted,#6b6785);font:600 13.5px/1.45 var(--sans)}
.gm-wiki-race .wr-pair{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font:900 19px/1.25 var(--sans)}
.gm-wiki-race .wr-pair svg{flex:none;width:20px;height:20px;opacity:.8}
.gm-wiki-race .wr-res{display:flex;gap:6px;flex-wrap:wrap}
.gm-wiki-race .wr-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.18);font:800 12.5px/1.2 var(--sans)}
.gm-wiki-race .wr-card:not(.hero) .wr-chip{background:var(--surface-2,#f1eeff);color:var(--fg,#17142b)}
.gm-wiki-race .wr-seg{display:flex;padding:3px;border-radius:14px;background:var(--surface-2,#f1eeff);gap:3px}
.gm-wiki-race .wr-seg button{flex:1;min-height:36px;border:0;border-radius:11px;background:transparent;color:var(--muted,#6b6785);font:800 13.5px var(--sans);cursor:pointer}
.gm-wiki-race .wr-seg button[aria-checked="true"]{background:var(--surface,#fff);color:var(--accent,#6d4cf5);box-shadow:var(--shadow-sm,0 1px 2px rgba(40,24,110,.12))}
.gm-wiki-race .wr-seg button:focus-visible{outline:2.5px solid var(--accent,#6d4cf5)}
.gm-wiki-race .wr-fr{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap}
.gm-wiki-race .wr-fr>*{flex:1 1 150px}
.gm-wiki-race .wr-ac{position:relative}
.gm-wiki-race .wr-ac input{width:100%;height:40px;padding:0 12px;border-radius:12px;border:1.5px solid var(--line,#e6e2f6);background:var(--surface-2,#f1eeff);color:var(--fg,#17142b);font:700 14.5px var(--sans);outline:0;box-sizing:border-box}
.gm-wiki-race .wr-ac input:focus{border-color:var(--accent,#6d4cf5);background:var(--surface,#fff)}
.gm-wiki-race .wr-sug{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:5;max-height:260px;overflow-y:auto;border-radius:14px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);box-shadow:var(--shadow,0 14px 34px rgba(40,24,110,.2));padding:4px}
.gm-wiki-race .wr-sug button{display:block;width:100%;padding:7px 10px;border:0;border-radius:10px;background:none;color:var(--fg,#17142b);text-align:left;cursor:pointer;font:800 14px/1.25 var(--sans)}
.gm-wiki-race .wr-sug button small{display:block;font:600 12px/1.3 var(--sans);color:var(--muted,#6b6785);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-wiki-race .wr-sug button[aria-selected="true"],.gm-wiki-race .wr-sug button:hover{background:var(--accent-soft,#ece8ff)}
.gm-wiki-race .wr-sug p{margin:0;padding:8px 10px;color:var(--muted,#6b6785);font:700 13px var(--sans)}
.gm-wiki-race .wr-err{margin:0;min-height:18px;color:var(--danger,#d93a4a);font:800 13px/1.35 var(--sans)}
.gm-wiki-race .wr-sec{margin-top:12px;padding:14px 16px;border-radius:20px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6)}
.gm-wiki-race .wr-sec>summary{cursor:pointer;font:900 14px var(--sans);list-style-position:inside}
.gm-wiki-race .wr-rules{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 12px;margin-top:12px}
.gm-wiki-race .wr-rules select{margin-top:auto}
.gm-wiki-race .wr-recs{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.gm-wiki-race .wr-rec{display:flex;flex-direction:column;flex:1 1 120px;padding:10px 12px;border-radius:16px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6)}
.gm-wiki-race .wr-rec b{margin-top:auto;display:block;font:900 19px/1.2 var(--sans);font-variant-numeric:tabular-nums}
.gm-wiki-race .wr-intro{max-width:720px;text-align:center}
.gm-wiki-race .wr-vs{display:grid;grid-template-columns:1fr auto 1.25fr;gap:12px;align-items:center;margin:14px 0 12px;text-align:left}
.gm-wiki-race .wr-pc{min-width:0;padding:14px;border-radius:20px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6)}
.gm-wiki-race .wr-pc.tgt{border:2px solid var(--accent,#6d4cf5);box-shadow:0 10px 26px -16px rgba(108,92,231,.9)}
.gm-wiki-race .wr-pc b{display:block;margin-top:2px;font:900 21px/1.2 var(--sans);overflow-wrap:anywhere}
.gm-wiki-race .wr-pc .sd{display:block;margin-top:3px;font:700 13px/1.35 var(--sans);color:var(--muted,#6b6785)}
.gm-wiki-race .wr-pc .ext{margin:8px 0 0;font:500 13.5px/1.5 var(--font,system-ui);color:var(--fg,#17142b)}
.gm-wiki-race .wr-pc img{float:right;width:76px;height:76px;margin:0 0 6px 10px;object-fit:cover;border-radius:12px;background:var(--surface-2,#f1eeff)}
.gm-wiki-race .wr-vs>svg{width:28px;height:28px;color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-rl{margin:0 0 14px;color:var(--muted,#6b6785);font:700 13px/1.5 var(--sans)}
.gm-wiki-race .wr-end{max-width:760px}
.gm-wiki-race .wr-endh{text-align:center;margin-bottom:12px}
.gm-wiki-race .wr-endh h2{margin:4px 0 0;font:900 clamp(24px,5cqw,34px)/1.15 var(--sans);letter-spacing:-.02em}
.gm-wiki-race .wr-endh h2 span{color:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-stats{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:12px 0}
.gm-wiki-race .wr-stats>div{min-width:110px;padding:10px 16px;border-radius:18px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);text-align:center}
.gm-wiki-race .wr-stats b{display:block;font:900 26px/1.15 var(--sans);font-variant-numeric:tabular-nums}
.gm-wiki-race .wr-chain{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:6px 0 2px}
.gm-wiki-race .wr-chain span.s{padding:4px 10px;border-radius:999px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6);font:800 13px/1.25 var(--sans)}
.gm-wiki-race .wr-chain span.s.t{background:var(--accent,#6d4cf5);border-color:var(--accent,#6d4cf5);color:var(--accent-ink,#fff)}
.gm-wiki-race .wr-chain span.s.b{font-style:italic;opacity:.75}
.gm-wiki-race .wr-chain .wr-sep{width:13px;height:13px}
.gm-wiki-race .wr-blk{margin:12px 0;padding:14px 16px;border-radius:20px;background:var(--surface,#fff);border:1px solid var(--line,#e6e2f6)}
.gm-wiki-race .wr-blk h4{margin:0 0 4px;font:900 13px/1.3 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#6b6785)}
.gm-wiki-race .wr-blk .wr-chain span.s{background:var(--surface-2,#f1eeff)}
.gm-wiki-race .wr-blk .wr-chain span.s.t{background:var(--accent,#6d4cf5)}
.gm-wiki-race .wr-tbl{width:100%;border-collapse:collapse;font:700 14px/1.35 var(--sans)}
.gm-wiki-race .wr-tbl th{padding:6px 8px;text-align:left;font:900 11px var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--muted,#6b6785);border-bottom:1px solid var(--line,#e6e2f6)}
.gm-wiki-race .wr-tbl td{padding:8px;border-bottom:1px solid var(--line,#e6e2f6);vertical-align:top}
.gm-wiki-race .wr-tbl tr:last-child td{border-bottom:0}
.gm-wiki-race .wr-tbl .rk{width:34px;font:900 17px var(--sans);color:var(--muted,#6b6785)}
.gm-wiki-race .wr-tbl tr.me td{background:var(--accent-soft,#ece8ff)}
.gm-wiki-race .wr-tbl .nm{font-weight:900}
.gm-wiki-race .wr-tbl .num{font-variant-numeric:tabular-nums;white-space:nowrap}
.gm-wiki-race .wr-tbl .wr-chain{margin:4px 0 0}
.gm-wiki-race .wr-tbl .wr-chain span.s{padding:2px 8px;font-size:12px}
.gm-wiki-race .wr-dot{display:inline-block;width:9px;height:9px;margin-right:6px;border-radius:50%;background:var(--c,#6d4cf5)}
.gm-wiki-race .wr-cf{position:absolute;inset:0;z-index:30;pointer-events:none}
@container (max-width:640px){
.gm-wiki-race .wr-hd{padding:8px 8px 7px;gap:6px}
.gm-wiki-race .wr-r1{flex-wrap:wrap}
.gm-wiki-race .wr-tgt{flex:1 1 100%;order:-1}
.gm-wiki-race .wr-stat{flex:1 1 0;min-width:0;padding:3px 6px}
.gm-wiki-race .wr-stat b{font-size:16px}
.gm-wiki-race .wr-btn{min-height:40px;padding:0 12px}
.gm-wiki-race .wr-r1 .wr-btn .lb{display:none}
.gm-wiki-race .wr-r1 .wr-btn.give .lb{display:inline}
.gm-wiki-race .wr-r2>.k{display:none}
.gm-wiki-race .wr-art{padding:14px 15px 40px;font-size:15.5px;line-height:1.6}
.gm-wiki-race .wr-art h1{font-size:25px}
.gm-wiki-race .wr-art h2{font-size:20px}
.gm-wiki-race .wr-art .wr-ib,.gm-wiki-race .wr-art figure,.gm-wiki-race .wr-art figure.l{float:none;width:auto;max-width:100%;margin:6px 0 14px}
.gm-wiki-race .wr-art .wr-ib{display:block;overflow-x:auto}
.gm-wiki-race .wr-grid{grid-template-columns:1fr}
.gm-wiki-race .wr-rules{grid-template-columns:repeat(2,minmax(0,1fr))}
.gm-wiki-race .wr-vs{grid-template-columns:1fr;gap:6px}
.gm-wiki-race .wr-vs>svg{transform:rotate(90deg);margin:0 auto}
.gm-wiki-race .wr-top h2{font-size:23px}
.gm-wiki-race .wr-top{flex-wrap:wrap}
.gm-wiki-race .wr-top .wr-tl{flex:1 1 calc(100% - 80px)}
.gm-wiki-race .wr-top>.wr-sel{flex:1 1 100%}
.gm-wiki-race .wr-find{left:10px;right:10px}
.gm-wiki-race .wr-find input{flex:1;width:auto;min-width:0}
.gm-wiki-race .wr-read.peek .wr-art{padding-top:124px}
.gm-wiki-race .wr-tbl .hide-s{display:none}
}
@media (pointer:coarse){
.gm-wiki-race .wr-btn,.gm-wiki-race .wr-seg button,.gm-wiki-race .wr-tgt,.gm-wiki-race .wr-sug button{min-height:44px}
.gm-wiki-race select,.gm-wiki-race .wr-ac input{height:44px}
.gm-wiki-race .wr-btn{min-width:44px}
.gm-wiki-race .wr-step{display:inline-flex;align-items:center;min-height:44px;padding:0 13px}
.gm-wiki-race .wr-pkb .wr-btn,.gm-wiki-race .wr-find .wr-btn{min-height:44px;min-width:44px}
.gm-wiki-race .wr-find .wr-btn{width:44px}
.gm-wiki-race .wr-find input{height:44px}
.gm-wiki-race .wr-sec>summary{line-height:44px;margin:-14px -16px;padding:0 16px}
}
@media (max-height:500px){
.gm-wiki-race .wr-lay{padding:10px}
.gm-wiki-race .wr-lay .wr-card2{padding:14px 16px 12px}
.gm-wiki-race .wr-lay .wr-card2 .wr-ic{display:none}
.gm-wiki-race .wr-lay .wr-card2 h3{font-size:17px}
.gm-wiki-race .wr-lay .wr-card2 p{margin-bottom:10px;font-size:13px;line-height:1.4}
}`;

  Ameplay.register({
    id: ID,
    title: 'Wiki Race',
    category: 'Brain',
    tint: '#5b3fd6',
    blurb: 'Race from one Wikipedia article to another using only the links inside the articles. Daily race, random races by difficulty, custom races and online races with friends.',
    get help() { return [T('Click links inside the article to reach the target article'), T('Fewer clicks and a faster time are better'), T('Back counts as a click unless the race bans it'), T('Click a step of your path to look at it again'), T('Ctrl+F finds a link when the race allows it')].map(esc).join(' · '); },
    better: 'low',
    format: v => fmtT(v * 1000),
    width: 1060,
    ownPause: false,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="24"/><path d="M8 32h48M32 8c-7 7-9 15-9 24s2 17 9 24M32 8c7 7 9 15 9 24s-2 17-9 24"/></svg>',
    css: CSS,
    mount(root, api) {
      let S = cleanSave(api.load());
      const persist = () => api.save(S);
      const sync = () => { const x = api.load(); if (x && typeof x === 'object' && !Array.isArray(x)) S = cleanSave(x); };
      let liveAt = 0;
      const liveSave = () => {
        if (!R || R.phase !== 'race') return;
        if (R.mode === 'random' || R.mode === 'custom') {
          liveAt = now();
          sync();
          S.run = { m: R.mode, l: R.lang, id: R.id, d: R.diff, th: R.theme, r: Object.assign({}, R.rules), s: R.start, g: R.tgt.title, sq: R.sq, tq: R.tq, p: R.path.slice(0, 200), st: R.st.slice(0, 200), c: R.clicks, ck: Math.round(clock()) };
          persist();
          return;
        }
        if (R.mode !== 'daily') return;
        liveAt = now();
        sync();
        const k = R.lang + ':' + R.day;
        if (S.daily[k]) return;
        S.live = { k, g: R.tgt.title, p: R.path.slice(0, 200), st: R.st.slice(0, 200), c: R.clicks, ck: Math.round(clock()) };
        persist();
      };
      const wlang = () => S.lang || siteLang();
      root.innerHTML = `<div class="wr-hd" data-i18n hidden>
<div class="wr-row wr-r1"><button type="button" class="wr-tgt" data-a="tcard" aria-label="Target article: show its description"><span class="wr-fl">${ICON.flag}</span><span class="wr-tk"><span class="k">Target</span><b class="wr-tn" translate="no"></b></span></button><div class="wr-stat wr-st-t"><span class="k">Time</span><b class="wr-time">0:00</b></div><div class="wr-stat wr-st-c"><span class="k">Clicks</span><b class="wr-clk">0</b></div><button type="button" class="wr-btn" data-a="back" aria-label="Back to the previous article" title="Back (Backspace)">${ICON.back}<span class="lb">Back</span></button><button type="button" class="wr-btn warn give" data-a="give"><span class="lb">Give up</span></button></div>
<div class="wr-row wr-r2"><span class="k">Path</span><div class="wr-path" translate="no" aria-label="Your path so far"></div></div>
<div class="wr-row wr-r3" hidden><div class="wr-opp" translate="no"></div><span class="wr-grace"></span></div>
</div><div class="wr-read" translate="no" tabindex="-1"><article class="wr-art"></article></div><div class="wr-ft" data-i18n hidden><span>Text from Wikipedia</span><span aria-hidden="true">·</span><a class="wr-fa" translate="no" target="_blank" rel="noopener noreferrer"></a><span aria-hidden="true">·</span><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer license">CC BY-SA 4.0</a></div><div class="wr-lay" data-i18n hidden></div><div class="wr-pop" data-i18n hidden></div><div class="wr-pane" data-i18n></div>`;
      const q = s => root.querySelector(s);
      const hd = q('.wr-hd'), read = q('.wr-read'), art = q('.wr-art'), ft = q('.wr-ft'), lay = q('.wr-lay'), pop = q('.wr-pop'), pane = q('.wr-pane');
      const tnEl = q('.wr-tn'), timeEl = q('.wr-time'), clkEl = q('.wr-clk'), pathEl = q('.wr-path'), backB = q('[data-a="back"]'), giveB = q('[data-a="give"]'), stT = q('.wr-st-t'), r3 = q('.wr-r3'), oppEl = q('.wr-opp'), graceEl = q('.wr-grace'), faEl = q('.wr-fa');
      let swapAt = -1e9, R = null, view = 'menu', shownT = '', wasPaused = false, popKind = null, findSt = null, lastScore = '', menuDay = -1, uiL = siteLang();
      const nextTxt = () => { const n = Math.max(0, D0 + (dayNo() + 1) * 864e5 - Date.now()); return T('Next daily race in {h} h {m} min', { h: Math.floor(n / 36e5), m: Math.floor(n / 6e4) % 60 }); };
      const ON = { on: false, role: null, tok: 0, hooked: false, me: null, host: null, rows: new Map(), setup: null, waiting: 0, last: null, endT: 0, stopAt: 0, lastSt: 0, sent: 0 };
      const now = () => performance.now();
      const clock = () => R ? R.ck + (R.running ? now() - R.run0 : 0) : 0;
      const shouldRun = () => !!R && R.phase === 'race' && !R.loading && !wasPaused;
      const syncRun = () => { if (!R) return; const on = shouldRun(); if (on === R.running) return; const t = now(); if (on) R.run0 = t; else R.ck += t - R.run0; R.running = on; };
      const setView = v => {
        view = v;
        const race = v === 'race';
        hd.hidden = !race; ft.hidden = !race && v !== 'peek';
        pane.hidden = race;
        if (race) pane.textContent = '';
        api.escOwn = () => !!popKind || !!findSt;
      };
      const layTop = () => { lay.style.top = (hd.hidden ? 0 : hd.offsetHeight) + 'px'; lay.style.bottom = (ft.hidden ? 0 : ft.offsetHeight) + 'px'; };
      const showLay = (html, solid) => { swapAt = now(); layTop(); lay.innerHTML = html; lay.classList.toggle('solid', !!solid); lay.hidden = false; };
      const hideLay = () => { lay.hidden = true; lay.textContent = ''; lay.classList.remove('solid'); };
      const showPane = html => { closePop(); hideLay(); swapAt = now(); pane.innerHTML = html; pane.hidden = false; pane.scrollTop = 0; hd.hidden = true; ft.hidden = true; read.classList.remove('blur'); };
      const sepHTML = '<span class="wr-sep">' + ICON.arrow.replace('stroke-width="2.4"', 'stroke-width="3"') + '</span>';
      const chainHTML = (arr, tgt) => arr.map((s, i) => `${i ? sepHTML : ''}<span class="s${s.b ? ' b' : ''}${i === arr.length - 1 && tgt ? ' t' : ''}">${s.b ? '↩ ' : ''}${esc(s.t)}</span>`).join('');
      const rulesText = r => {
        const a = [r.back ? T('Back counts as a click') : T('No Back button'), r.find ? T('Find in page allowed') : T('No find in page'), r.ctry ? T('Countries allowed') : T('Countries banned')];
        if (r.cl) a.push(T('{n} clicks at most', { n: r.cl }));
        if (r.tl) a.push(T('{n} min time limit', { n: Math.round(r.tl / 60) }));
        return a.join(' · ');
      };
      const errInfo = e => {
        const k = e && e.k;
        if (k === 'missing') return [T('Article not found'), T('Wikipedia has no article with this title any more.')];
        if (k === 'busy') return [T('Wikipedia is busy'), T('Too many requests came from this network. Trying again in a few seconds.')];
        if (k === 'timeout') return [T('Wikipedia is taking too long'), T('The connection is very slow. The timer is paused while the article loads.')];
        return [T('Wikipedia cannot be reached on this network'), T('Your school or network may block Wikipedia, or the connection is down. The timer is paused.')];
      };
      const toast = m => api.toast(m);

      const renderPage = (p, keepScroll) => {
        swapAt = now();
        art.textContent = '';
        const h1 = document.createElement('h1');
        h1.textContent = p.disp;
        art.append(h1);
        if (p.sd) { const s = document.createElement('p'); s.className = 'wr-sd'; s.textContent = p.sd; art.append(s); }
        art.append(document.importNode(p.frag, true));
        art.setAttribute('lang', p.lang);
        read.classList.toggle('noimg', !S.img);
        if (R && R.peek < 0) {
          const ban = R.rules.ctry ? null : ctSet(R.lang), seen = R.seen;
          art.querySelectorAll('a.wr-a').forEach(a => { const t = p.links[+a.getAttribute('data-i')]; if (ban && (ban.has(t) || R.banned.has(t))) { a.classList.add('ban'); a.setAttribute('aria-disabled', 'true'); } else if (seen.has(t)) a.classList.add('seen'); });
        }
        if (!keepScroll) read.scrollTop = 0;
        faEl.textContent = p.disp;
        faEl.href = wikiUrl(p.lang, p.title);
        faEl.title = p.disp;
      };
      const pathHTML = () => {
        if (!R) return '';
        const n = R.path.length;
        return R.path.map((s, i) => `${i ? sepHTML : ''}<button type="button" class="wr-step${i === n - 1 ? ' cur' : ''}${s.b ? ' bk' : ''}${R.peek === i ? ' pk' : ''}" data-k="${i}" title="${esc(s.t)}"${i === n - 1 ? ' aria-current="step"' : ''}>${s.b ? '↩ ' : ''}${esc(s.t)}</button>`).join('');
      };
      const hud = () => {
        if (!R) return;
        tnEl.textContent = R.tgt.title;
        clkEl.textContent = R.rules.cl ? R.clicks + ' / ' + R.rules.cl : String(R.clicks);
        backB.disabled = !R.rules.back || R.st.length < 2 || R.phase !== 'race' || R.loading;
        backB.hidden = !R.rules.back;
        giveB.disabled = R.phase !== 'race';
        pathEl.innerHTML = pathHTML();
        const last = pathEl.lastElementChild;
        if (last && R.peek < 0) pathEl.scrollLeft = pathEl.scrollWidth;
        tick(true);
      };
      const tick = force => {
        if (!R) return;
        const c = clock();
        let txt;
        if (R.rules.tl) { const left = Math.max(0, R.rules.tl * 1000 - c); txt = fmtT(Math.ceil(left / 1000) * 1000); stT.classList.toggle('low', left < 30000); }
        else txt = fmtT(c);
        if (force || txt !== shownT) { shownT = txt; timeEl.textContent = txt; }
        if (R.phase === 'race' && R.rules.tl && c >= R.rules.tl * 1000) finish(false, 'time');
        if (R.phase === 'race') { const s = fmtT(c); if (s !== lastScore) { lastScore = s; api.score(s); } }
      };

      function newRace(o) {
        return { id: o.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), mode: o.mode, lang: o.lang, diff: o.diff || '', theme: o.theme || 'any', day: o.day == null ? -1 : o.day, rules: Object.assign({ back: 1, find: 1, ctry: 1, cl: 0, tl: 0 }, o.rules || {}), hide: !!o.hide, start: normT(o.start), tgt: o.tgt, path: [], st: [], cur: null, clicks: 0, ck: 0, run0: 0, running: false, phase: 'intro', loading: false, peek: -1, peekScroll: 0, navTok: 0, seen: new Set(), banned: new Set(), result: null, sq: o.sq || '', tq: o.tq || '' };
      }
      async function prepare(o, retries) {
        const l = o.lang;
        let pair = o.pair, tgt = null, sp = null, tries = 0;
        for (;;) {
          tgt = await targetInfo(l, pair.target);
          sp = await loadPage(l, pair.start);
          const direct = sp.links.some(t => t === tgt.title || tgt.red.has(t)) || sp.pageid === tgt.pageid;
          if (!direct || !o.reroll || tries >= (retries || 3)) break;
          tries++;
          pair = o.reroll(tries);
        }
        return { tgt, sp, pair };
      }
      function loadingPane(title, sub) {
        showPane(`<div class="wr-box" style="display:grid;place-items:center;min-height:100%"><div class="wr-card2"><div class="wr-ic"><span class="wr-spin" style="width:26px;height:26px"></span></div><h3>${esc(title)}</h3><p>${esc(sub || '')}</p><div class="wr-btns"><button type="button" class="wr-btn" data-a="menu">Menu</button></div></div></div>`);
      }
      function errorPane(e, retry) {
        const [h, p] = errInfo(e);
        showPane(`<div class="wr-box" style="display:grid;place-items:center;min-height:100%"><div class="wr-card2 wr-neterr"><div class="wr-ic">${ICON.wifi}</div><h3>${esc(h)}</h3><p>${esc(p)}</p><div class="wr-btns"><button type="button" class="wr-btn pri" data-a="retry">Try again</button><button type="button" class="wr-btn" data-a="menu">Menu</button></div></div></div>`);
        paneAct.retry = retry;
        if (e && e.k === 'busy') { const tk = ++busyTok; api.timeout(() => { if (tk === busyTok && paneAct.retry === retry && !pane.hidden) retry(); }, (e.wait || 8) * 1000); }
      }
      let busyTok = 0;
      const paneAct = { retry: null };

      async function startSolo(kind, extra) {
        if (kind === 'resume') { sync(); if (!S.run) return showMenu(); }
        const ru = kind === 'resume' ? S.run : null, l = ru ? ru.l : extra && extra.lang || wlang();
        const tok = ++ON.tok;
        let o;
        if (ru) {
          o = { mode: ru.m, lang: l, diff: ru.d, theme: ru.th, id: ru.id, pair: { start: ru.s, target: ru.g, sq: ru.sq, tq: ru.tq }, rules: Object.assign({}, ru.r), res: ru };
        } else if (kind === 'daily') {
          sync();
          const day = dayNo(), p = dailyPair(l, day), k = l + ':' + day, lv = S.live;
          if (!p) return toast(T('No daily race today in this language'));
          o = { mode: 'daily', lang: l, day, pair: p, rules: { back: 1, find: 1, ctry: 1, cl: 0, tl: 0 }, res: lv && lv.k === k && !S.daily[k] ? lv : null };
        } else if (kind === 'random') {
          const seed = (Math.random() * 4294967296) >>> 0, r = rng(seed), avoid = new Set();
          const p = pickPair(l, S.diff, S.theme, r);
          avoid.add(p.tq);
          o = { mode: 'random', lang: l, diff: S.diff, theme: S.theme, pair: p, rules: Object.assign({}, S.rules), reroll: () => { const x = pickPair(l, S.diff, S.theme, r, avoid); x.target = p.target; x.tq = p.tq; return x; } };
        } else {
          o = { mode: 'custom', lang: l, pair: extra.pair, rules: Object.assign({}, S.rules) };
        }
        loadingPane(T('Getting the race ready…'), T('Loading the articles from Wikipedia'));
        try {
          const { tgt, sp, pair } = await prepare(o);
          const z = o.res, cur = z ? (z.st[z.st.length - 1] === sp.title ? sp : await loadPage(l, z.st[z.st.length - 1])) : null;
          if (!api.alive || tok !== ON.tok) return;
          R = newRace({ id: o.id, mode: o.mode, lang: l, diff: o.diff, theme: o.theme, day: o.day, rules: o.rules, start: sp.title, tgt, sq: pair.sq, tq: pair.tq });
          R.sp = sp;
          if (z) { R.res = { p: z.p, st: z.st, c: z.c, ck: z.ck, cur }; beginRace(3000); return; }
          intro();
        } catch (e) {
          if (!api.alive || tok !== ON.tok) return;
          errorPane(e, () => startSolo(kind, extra));
        }
      }
      function modeLabel() {
        if (!R) return '';
        if (R.mode === 'daily') return T('Daily race #{n}', { n: R.day + 1 });
        if (R.mode === 'random') return T('Random race') + ' · ' + T((DIFFS.find(d => d[0] === R.diff) || DIFFS[1])[1]);
        if (R.mode === 'online') return T('Online race');
        return T('Custom race');
      }
      function intro() {
        const t = R.tgt, sp = R.sp, dl = R.mode === 'daily' ? S.daily[R.lang + ':' + R.day] : null;
        showPane(`<div class="wr-box wr-intro"><p class="wr-kick">${esc(modeLabel())}</p><div class="wr-vs"><div class="wr-pc"><span class="k">Start</span><b translate="no">${esc(sp.disp)}</b>${sp.sd ? `<span class="sd" translate="no">${esc(sp.sd)}</span>` : ''}</div>${ICON.arrow}<div class="wr-pc tgt"><span class="k">Target</span>${t.thumb && S.img ? `<img src="${esc(t.thumb)}" alt="" referrerpolicy="no-referrer">` : ''}<b translate="no">${esc(t.title)}</b>${t.sd ? `<span class="sd" translate="no">${esc(t.sd)}</span>` : ''}${t.ext ? `<p class="ext" translate="no">${esc(t.ext)}</p>` : ''}</div></div><p class="wr-rl">${esc(rulesText(R.rules))}</p>${dl ? `<p class="wr-rl">${esc(T('Your official result is already saved. This try is practice.'))}</p>` : ''}<div class="wr-btns"><button type="button" class="wr-btn pri big" data-a="go">Start the race</button>${R.mode === 'random' ? '<button type="button" class="wr-btn big" data-a="reroll">Another pair</button>' : ''}<button type="button" class="wr-btn big ghost" data-a="menu">Menu</button></div></div>`);
        const b = pane.querySelector('[data-a="go"]');
        if (b) b.focus({ preventScroll: true });
      }
      function beginRace(cdMs) {
        closePop(); closeFind();
        R.phase = 'count';
        const z = R.res;
        R.res = null;
        if (z) { R.path = z.p.map(x => ({ t: x.t, b: x.b })); R.st = z.st.slice(); R.clicks = z.c; R.ck = z.ck; R.cur = z.cur; R.path.forEach(x => R.seen.add(x.t)); R.seen.add(z.cur.title); }
        else { R.path = [{ t: R.sp.title, b: 0 }]; R.st = [R.sp.title]; R.cur = R.sp; R.seen.add(R.sp.title); }
        R.peek = -1;
        setView('race');
        renderPage(R.cur);
        hud();
        read.classList.add('blur');
        const end = now() + cdMs;
        let lastN = -1;
        const step = () => {
          if (!R || R.phase !== 'count') return;
          const left = end - now(), n = Math.ceil(left / 1000);
          if (left <= 0) { goNow(); return; }
          if (n !== lastN) {
            lastN = n;
            showLay(`<div class="wr-cd pop"><div>${n}<small>${esc(T('Find the way to {t}', { t: R.tgt.title }))}</small></div></div>`, true);
            const c = lay.querySelector('small'); if (c) c.setAttribute('translate', 'no');
            if (n <= 3) SND.beep(api);
          }
          R.cdT = api.timeout(step, Math.min(120, Math.max(10, left % 1000 || 100)));
        };
        step();
      }
      function goNow() {
        if (!R || R.phase !== 'count') return;
        R.phase = 'race';
        read.classList.remove('blur');
        hideLay();
        SND.go(api);
        showLay('<div class="wr-cd pop">GO!</div>');
        api.timeout(() => { if (R && R.phase === 'race' && !R.loading && lay.querySelector('.wr-cd')) hideLay(); }, 650);
        syncRun(); hud();
        read.focus({ preventScroll: true });
        if (R.mode === 'online') sendProg(true);
        liveSave();
      }
      const isTarget = t => !!R && (t === R.tgt.title || R.tgt.red.has(t) || canonKey(R.lang, t) === pkey(R.lang, R.tgt.title));
      const isCountry = t => !R.rules.ctry && (ctSet(R.lang).has(t) || R.banned.has(t));
      function banned(a) {
        SND.bad(api);
        toast(T('Countries are banned in this race'));
        if (a) { a.classList.add('ban'); a.setAttribute('aria-disabled', 'true'); }
      }
      function showLoading(t) {
        showLay(`<div class="wr-bar"></div><div class="wr-ld"><span class="wr-spin"></span><span>${esc(T('Loading'))}</span><b translate="no">${esc(t)}</b></div>`, true);
      }
      async function nav(t, how, k, srcA) {
        if (!R || R.phase !== 'race' || R.loading || R.peek >= 0 && how === 'link') return;
        t = normT(t);
        if (!t) return;
        if (how === 'link' && isCountry(t)) return banned(srcA);
        closeFind();
        if (how !== 'retry') SND.click(api);
        if (isTarget(t)) {
          R.clicks++;
          R.path.push({ t: R.tgt.title, b: how === 'back' || how === 'jump' ? 1 : 0 });
          R.st.push(R.tgt.title);
          finish(true, 'target');
          loadPage(R.lang, R.tgt.title).then(p => { if (R && R.phase === 'done' && view !== 'menu') { R.cur = p; renderPage(p); } }, () => {});
          return;
        }
        const race = R, tok = ++R.navTok;
        R.loading = true; syncRun(); hud();
        showLoading(t);
        let p;
        try { p = await loadPage(R.lang, t); }
        catch (e) {
          if (!api.alive || R !== race || tok !== race.navTok) return;
          race.loading = false;
          if (e.k === 'missing') { hideLay(); syncRun(); hud(); SND.bad(api); toast(T('This article does not exist on Wikipedia any more')); return; }
          const [h, m] = errInfo(e);
          showLay(`<div class="wr-card2 wr-neterr"><div class="wr-ic">${ICON.wifi}</div><h3>${esc(h)}</h3><p>${esc(m)}</p><div class="wr-btns"><button type="button" class="wr-btn pri" data-a="navretry">Try again</button><button type="button" class="wr-btn" data-a="navstay">Stay on this article</button></div></div>`, true);
          race.retry = () => { hideLay(); nav(t, how === 'link' ? 'link' : how, k); };
          race.loading = true;
          syncRun(); hud();
          if (e.k === 'busy') { const tk = ++busyTok; api.timeout(() => { if (tk === busyTok && R === race && race.retry && lay.querySelector('.wr-neterr')) { race.loading = false; race.retry(); } }, (e.wait || 8) * 1000); }
          return;
        }
        if (!api.alive || R !== race || tok !== race.navTok) return;
        race.loading = false;
        hideLay();
        if (race.phase !== 'race') return;
        if (how === 'link' && !race.rules.ctry && p.qid && CQ.has(p.qid)) {
          race.banned.add(t); race.banned.add(p.title);
          syncRun(); hud();
          banned(srcA);
          return;
        }
        race.clicks++;
        race.path.push({ t: p.title, b: how === 'link' ? 0 : 1 });
        if (how === 'link') race.st.push(p.title);
        else if (how === 'back') race.st.pop();
        else { const i = race.st.lastIndexOf(p.title); if (i >= 0) race.st.length = i + 1; else race.st.push(p.title); }
        race.cur = p;
        race.seen.add(p.title);
        renderPage(p);
        SND.load(api);
        if (p.pageid === race.tgt.pageid) { race.path[race.path.length - 1].t = race.tgt.title; finish(true, 'target'); return; }
        if (race.rules.cl && race.clicks >= race.rules.cl) { finish(false, 'clicks'); return; }
        syncRun(); hud();
        if (race.mode === 'online') sendProg(false);
        saveSes();
        liveSave();
      }
      function goBack() {
        if (!R || R.phase !== 'race' || !R.rules.back || R.st.length < 2 || R.loading) return;
        if (R.peek >= 0) endPeek();
        nav(R.st[R.st.length - 2], 'back');
      }
      function peek(k) {
        if (!R || k < 0 || k >= R.path.length - 1 || R.loading) { if (R && k === R.path.length - 1 && R.peek >= 0) endPeek(); return; }
        const p = peekPage(R.lang, R.path[k].t);
        if (!p) { toast(T('This step is not available any more')); return; }
        if (R.peek < 0) R.peekScroll = read.scrollTop;
        R.peek = k;
        read.classList.add('peek');
        renderPage(p);
        const canJump = R.rules.back && R.phase === 'race';
        showLay(`<div class="wr-pkb"><span>${esc(T('Step {n}', { n: k + 1 }))}</span><b translate="no">${esc(p.disp)}</b><button type="button" class="wr-btn" data-a="endpeek">Back to the current article</button>${canJump ? '<button type="button" class="wr-btn pri" data-a="jump">Continue from here</button>' : ''}</div>`);
        lay.style.bottom = 'auto';
        hud();
      }
      function endPeek() {
        if (!R || R.peek < 0) return;
        R.peek = -1;
        read.classList.remove('peek');
        hideLay();
        if (R.cur) { renderPage(R.cur, true); read.scrollTop = R.peekScroll; }
        hud();
      }
      function jump() {
        if (!R || R.peek < 0) return;
        const k = R.peek, t = R.path[k].t;
        endPeek();
        if (t === R.cur.title) return;
        nav(t, 'jump', k);
      }
      function finish(won, why) {
        if (!R || R.phase === 'done') return;
        if (R.peek >= 0) endPeek();
        closeFind(); closePop();
        const race = R;
        race.phase = 'done';
        syncRun();
        race.loading = false;
        hideLay();
        const t = Math.round(clock());
        race.result = { won, why, t, c: race.clicks };
        timeEl.textContent = fmtT(race.rules.tl && !won ? race.rules.tl * 1000 - t : t);
        hud();
        api.score(won ? fmtT(t, true) : '—');
        if (won) { SND.win(api); confetti(); } else SND.lose(api);
        record(race);
        try { sessionStorage.removeItem('wr:ses'); } catch (e) {}
        if (race.mode === 'online') { sendFin(); api.timeout(() => { if (R === race) onlineAfterFinish(); }, won ? 1400 : 700); return; }
        api.timeout(() => { if (R === race && view === 'race') endScreen(); }, won ? 1500 : 800);
      }
      function record(r) {
        sync();
        const res = r.result, ptitles = r.path.map(s => s.t);
        if (r.mode === 'online' || r.mode === 'custom' || r.mode === 'random' || r.mode === 'daily') S.rec.played++;
        if (res.won) S.rec.won++;
        if (S.run && S.run.id === r.id) S.run = null;
        if (r.mode === 'daily') {
          const k = r.lang + ':' + r.day;
          if (S.live && S.live.k === k) S.live = null;
          if (!S.daily[k]) {
            S.daily[k] = { w: res.won ? 1 : 0, t: res.t, c: res.c, p: ptitles.slice(0, 60) };
            r.official = true;
            if (res.won) { S.rec.streak = S.rec.sd === r.day - 1 ? S.rec.streak + 1 : 1; S.rec.sd = r.day; }
            else if (S.rec.sd !== r.day) S.rec.streak = 0;
          }
          const ks = Object.keys(S.daily);
          if (ks.length > 90) ks.slice(0, ks.length - 90).forEach(x => delete S.daily[x]);
        }
        if (res.won) {
          const bk = r.lang + '|' + r.path[0].t + '>' + r.tgt.title, b = S.best[bk];
          r.prevBest = b ? Object.assign({}, b) : null;
          if (!b || res.t < b.t) S.best[bk] = { t: res.t, c: res.c, p: ptitles.slice(0, 60) };
          const ks = Object.keys(S.best);
          if (ks.length > 200) ks.slice(0, ks.length - 200).forEach(x => delete S.best[x]);
          if (r.mode === 'random') { const f = 'b' + r.diff; r.prevDiff = S.rec[f] || 0; if (!S.rec[f] || res.t < S.rec[f]) S.rec[f] = res.t; }
          if (r.mode === 'daily' || r.mode === 'random') r.newBest = api.submit(Math.max(1, Math.round(res.t / 100) / 10));
        }
        persist();
      }
      function shortest(r) {
        const l = r.lang, start = r.path[0].t, tg = r.tgt;
        const canon = t => { const k = PA.get(pkey(l, t)); return k ? k.slice(l.length + 1) : t; };
        const isT = t => t === tg.title || tg.red.has(t) || canon(t) === tg.title;
        if (isT(start)) return [start];
        const prev = new Map([[start, null]]);
        let fr = [start];
        for (let dpt = 0; dpt < 14 && fr.length; dpt++) {
          const nx = [];
          for (const u of fr) {
            const p = PC.get(pkey(l, u));
            if (!p) continue;
            for (const v0 of p.links) {
              const v = canon(v0);
              if (prev.has(v)) continue;
              prev.set(v, u);
              if (isT(v0) || isT(v)) { const out = [tg.title]; let x = u; while (x) { out.unshift(x); x = prev.get(x); } return out; }
              nx.push(v);
            }
          }
          fr = nx;
        }
        return null;
      }
      function endScreen() {
        if (!R || !R.result) return;
        const r = R, res = r.result;
        const sp = res.won ? shortest(r) : null;
        const kick = res.won ? T('You reached the target!') : res.why === 'time' ? T('Time is up') : res.why === 'clicks' ? T('Out of clicks') : T('You gave up');
        const best = [];
        const bk = r.lang + '|' + r.path[0].t + '>' + r.tgt.title, b = S.best[bk];
        if (b) best.push(T('Best for this race: {t} in {c}', { t: fmtT(b.t, true), c: clicksT(b.c) }));
        if (res.won && (!r.prevBest || res.t < r.prevBest.t)) best.push(T('New best for this race!'));
        if (r.mode === 'random' && S.rec['b' + r.diff]) best.push(T('Your best time ({d}): {t}', { d: T((DIFFS.find(d => d[0] === r.diff) || DIFFS[1])[1]).toLowerCase(), t: fmtT(S.rec['b' + r.diff], true) }));
        if (r.mode === 'daily') { const dl = S.daily[r.lang + ':' + r.day]; if (dl && !r.official) best.push(T('Official result today: {r}', { r: dl.w ? fmtT(dl.t, true) + ' · ' + clicksT(dl.c) : T('gave up') })); if (r.official && S.rec.streak > 0 && res.won) best.push(T('Daily streak: {n}', { n: S.rec.streak })); }
        showPane(`<div class="wr-box wr-end"><div class="wr-endh"><p class="wr-kick">${esc(modeLabel())}</p><h2>${esc(kick)}</h2></div><div class="wr-stats"><div><span class="k">Time</span><b>${esc(fmtT(res.t, true))}</b></div><div><span class="k">Clicks</span><b>${res.c}</b></div><div><span class="k">Target</span><b style="font-size:17px;padding-top:6px" translate="no">${esc(r.tgt.title)}</b></div></div><div class="wr-blk"><h4>Your path</h4><div class="wr-chain" translate="no">${chainHTML(r.path, res.won)}</div></div>${sp && sp.length - 1 < res.c ? `<div class="wr-blk"><h4>Shortest known path</h4><p class="wr-note">${esc(T('Found among the articles you opened: {c}', { c: clicksT(sp.length - 1) }))}</p><div class="wr-chain" translate="no">${chainHTML(sp.map(t => ({ t })), true)}</div></div>` : sp ? `<div class="wr-blk"><h4>Shortest known path</h4><p class="wr-note">${esc(T('Your path is the shortest one found among the articles you opened.'))}</p></div>` : ''}${best.length ? `<div class="wr-blk"><h4>Best times</h4><p class="wr-note">${best.map(esc).join('<br>')}</p></div>` : ''}<div class="wr-btns" style="margin-top:14px">${r.mode === 'random' ? '<button type="button" class="wr-btn pri big" data-a="again">New random race</button>' : r.mode === 'daily' ? '<button type="button" class="wr-btn pri big" data-a="share">Share result</button>' : '<button type="button" class="wr-btn pri big" data-a="replay">Race again</button>'}<button type="button" class="wr-btn big" data-a="view">See the article</button><button type="button" class="wr-btn big ghost" data-a="menu">Menu</button></div></div>`);
      }
      function shareText() {
        if (!R || !R.result) return '';
        const dl = S.daily[R.lang + ':' + R.day] || R.result;
        return 'Wiki Race · ' + T('Daily race #{n}', { n: R.day + 1 }) + ' (' + R.lang.toUpperCase() + ') · ' + (dl.w || dl.won ? fmtT(dl.t, true) + ' · ' + clicksT(dl.c) : T('gave up')) + ' · https://gameplaygames.web.app/#/' + ID;
      }
      function confetti() {
        const w = root.clientWidth, h = root.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (!w || !h) return;
        const c = document.createElement('canvas');
        c.className = 'wr-cf'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
        root.append(c);
        const g = c.getContext('2d'), P = [], HU = ['#6d4cf5', '#ffbe0b', '#22b07d', '#ff5d73', '#3a86ff', '#a855f7'];
        for (let i = 0; i < 120; i++) { const s = i % 2 ? 1 : -1; P.push({ x: w / 2 - s * w * .4, y: h * .7, vx: s * (120 + Math.random() * 480), vy: -(360 + Math.random() * 520), z: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * 12, f: Math.random() * 6, col: HU[i % HU.length] }); }
        let life = 0;
        const stop = api.loop(dt => {
          life += dt;
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
          g.globalAlpha = life > 2 ? Math.max(0, (2.6 - life) / .6) : 1;
          for (let i = 0; i < P.length; i++) {
            const p = P[i];
            p.vy += 860 * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += dt * 9;
            const co = Math.cos(p.r) * dpr, si = Math.sin(p.r) * dpr, k = Math.cos(p.f);
            g.setTransform(co, si, -si * k, co * k, p.x * dpr, p.y * dpr);
            g.fillStyle = p.col; g.fillRect(-p.z / 2, -p.z * .3, p.z, p.z * .6);
          }
          if (life > 2.6) { stop(); c.remove(); }
        });
      }
      function giveUpAsk() {
        if (!R || R.phase !== 'race') return;
        openPop('give', `<div class="wr-scrim" data-a="popx"><div class="wr-card2" role="dialog" aria-modal="true" aria-label="Give up"><h3>Give up this race?</h3><p>${esc(R.mode === 'daily' && !S.daily[R.lang + ':' + R.day] ? T('Your daily result will be saved as given up.') : T('Your path so far will be shown with the target.'))}</p><div class="wr-btns"><button type="button" class="wr-btn warn" data-a="giveyes">Give up</button><button type="button" class="wr-btn pri" data-a="popx">Keep racing</button></div></div></div>`);
        const b = pop.querySelector('[data-a="giveyes"]'); if (b) b.focus({ preventScroll: true });
      }
      function openPop(kind, html) { swapAt = now(); popKind = kind; pop.innerHTML = html; pop.hidden = false; }
      function closePop() { popKind = null; pop.hidden = true; pop.textContent = ''; }
      function targetCard() {
        if (!R) return;
        if (popKind === 'tcard') return closePop();
        const t = R.tgt;
        openPop('tcard', `<div class="wr-scrim" data-a="popx" style="background:transparent;display:block"><div class="wr-tc" role="dialog" aria-label="Target article"><div class="wr-tch">${t.thumb && S.img ? `<img src="${esc(t.thumb)}" alt="" referrerpolicy="no-referrer">` : ''}<div><span class="k">Target</span><h4 translate="no">${esc(t.title)}</h4>${t.sd ? `<p class="sd" translate="no">${esc(t.sd)}</p>` : ''}</div></div>${t.ext ? `<p class="ext" translate="no">${esc(t.ext)}</p>` : ''}</div></div>`);
        const tc = pop.querySelector('.wr-tc');
        if (tc) tc.style.top = (hd.offsetHeight - 4) + 'px';
      }
      function openFind() {
        if (!R || R.phase !== 'race' || R.peek >= 0) return;
        if (!R.rules.find) { SND.bad(api); toast(T('Find in page is off in this race')); return; }
        if (!findSt) {
          findSt = { q: '', hits: [], i: -1 };
          const box = document.createElement('div');
          box.className = 'wr-find';
          box.setAttribute('data-i18n', '');
          box.innerHTML = `<input type="search" aria-label="Find a link in this article" placeholder="Find a link" autocomplete="off" spellcheck="false" enterkeyhint="search"><span class="wr-fc">0 / 0</span><button type="button" class="wr-btn" data-a="fprev" aria-label="Previous match">${ICON.up}</button><button type="button" class="wr-btn" data-a="fnext" aria-label="Next match">${ICON.down}</button><button type="button" class="wr-btn" data-a="fclose" aria-label="Close find">${ICON.x}</button>`;
          findSt.el = box;
          box.style.top = (hd.offsetHeight + 10) + 'px';
          root.append(box);
          const inp = box.querySelector('input');
          inp.addEventListener('input', () => runFind(inp.value));
          inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') { e.preventDefault(); closeFind(); read.focus({ preventScroll: true }); } });
          box.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.getAttribute('data-a'); if (a === 'fprev') findStep(-1); else if (a === 'fnext') findStep(1); else closeFind(); });
        }
        const inp = findSt.el.querySelector('input');
        inp.focus(); inp.select();
      }
      function runFind(v) {
        if (!findSt) return;
        findSt.hits.forEach(a => a.classList.remove('hit', 'hitc'));
        const f = fold(v);
        findSt.q = f;
        findSt.hits = f.length ? Array.from(art.querySelectorAll('a.wr-a')).filter(a => fold(a.textContent).indexOf(f) >= 0) : [];
        findSt.hits.forEach(a => a.classList.add('hit'));
        findSt.i = -1;
        if (findSt.hits.length) findStep(1); else findCount();
      }
      function findStep(d) {
        if (!findSt || !findSt.hits.length) return;
        const h = findSt.hits;
        if (findSt.i >= 0) h[findSt.i].classList.remove('hitc');
        findSt.i = (findSt.i + d + h.length) % h.length;
        const a = h[findSt.i];
        a.classList.add('hitc');
        const r = a.getBoundingClientRect(), rr = read.getBoundingClientRect();
        read.scrollTop += r.top - rr.top - rr.height / 2;
        findCount();
      }
      function findCount() { if (findSt) findSt.el.querySelector('.wr-fc').textContent = (findSt.hits.length ? findSt.i + 1 : 0) + ' / ' + findSt.hits.length; }
      function closeFind() { if (!findSt) return; findSt.hits.forEach(a => a.classList.remove('hit', 'hitc')); findSt.el.remove(); findSt = null; }

      function themeOpts(sel) { return '<option value="any">Any theme</option>' + THEMES.map(t => `<option value="${t[0]}"${t[0] === sel ? ' selected' : ''}>${t[1]}</option>`).join(''); }
      function ruleSelects(r, pre) {
        const o = (v, cur, lb) => `<option value="${v}"${v === cur ? ' selected' : ''}>${lb}</option>`;
        return `<label class="wr-sel">Back button<select data-r="back">${o(1, r.back, 'Allowed, counts as a click')}${o(0, r.back, 'Not allowed')}</select></label><label class="wr-sel">Find in page<select data-r="find">${o(1, r.find, 'Allowed')}${o(0, r.find, 'Not allowed')}</select></label><label class="wr-sel">Countries<select data-r="ctry">${o(1, r.ctry, 'Allowed')}${o(0, r.ctry, 'Banned')}</select></label><label class="wr-sel">Click limit<select data-r="cl">${CL.map(v => o(v, r.cl, v ? esc(T('{n} clicks', { n: v })) : 'No limit')).join('')}</select></label><label class="wr-sel">Time limit<select data-r="tl">${TL.map(v => o(v, r.tl, v ? esc(T('{n} min', { n: Math.round(v / 60) })) : 'No limit')).join('')}</select></label>${pre || ''}`;
      }
      function langSelect(cur, auto) {
        return `<label class="wr-sel">Wikipedia<select data-n="lang">${auto ? `<option value="auto"${cur ? '' : ' selected'}>Same as the site</option>` : ''}${LANGS.map(l => `<option value="${l}" translate="no"${l === cur ? ' selected' : ''}>${LNAME[l]}</option>`).join('')}</select></label>`;
      }
      function showMenu() {
        ON.tok++;
        if (R && R.phase !== 'done') R.phase = 'done';
        R = null;
        closeFind(); closePop(); hideLay();
        setView('menu');
        api.score('—');
        sync();
        const l = wlang(), day = dayNo(), dp = dailyPair(l, day), dl = S.daily[l + ':' + day], lv = !dl && S.live && S.live.k === l + ':' + day ? S.live : null;
        menuDay = day; uiL = siteLang();
        const rc = S.rec, ru = S.run;
        showPane(`<div class="wr-box">
<div class="wr-top"><div class="wr-logo">${LOGO}</div><div class="wr-tl"><h2>Wiki Race</h2><p>Race from one Wikipedia article to another using only the links inside the articles.</p></div>${langSelect(S.lang, true)}</div>
<div class="wr-grid">
${ru ? `<section class="wr-card wr-cont"><p class="wr-kick">${esc((ru.m === 'random' ? T('Random race') + ' · ' + T((DIFFS.find(d => d[0] === ru.d) || DIFFS[1])[1]) : T('Custom race')) + (ru.l !== l ? ' · ' + LNAME[ru.l] : ''))}</p><div class="wr-pair"><span translate="no">${esc(ru.s)}</span>${ICON.arrow}<span translate="no">${esc(ru.g)}</span></div><div class="wr-res"><span class="wr-chip">${esc(T('Paused'))}</span><span class="wr-chip">${esc(fmtT(ru.ck))}</span><span class="wr-chip">${esc(clicksT(ru.c))}</span></div><div class="wr-btns" style="justify-content:flex-start"><button type="button" class="wr-btn pri" data-a="resume">Continue the race</button></div></section>` : ''}
<section class="wr-card hero"><p class="wr-kick">${esc(T('Daily race #{n}', { n: day + 1 }))}</p>${dp ? `<div class="wr-pair"><span translate="no">${esc(dp.start)}</span>${ICON.arrow}<span translate="no">${esc(dp.target)}</span></div>` : ''}<p class="wr-note">The same race for everyone today. Your first try is your official result.</p>${dl ? `<div class="wr-res"><span class="wr-chip">${esc(dl.w ? T('Done') : T('Gave up'))}</span>${dl.w ? `<span class="wr-chip">${esc(fmtT(dl.t, true))}</span><span class="wr-chip">${esc(clicksT(dl.c))}</span>` : ''}</div>` : lv ? `<div class="wr-res"><span class="wr-chip">${esc(T('Paused'))}</span><span class="wr-chip">${esc(fmtT(lv.ck))}</span><span class="wr-chip">${esc(clicksT(lv.c))}</span></div>` : ''}<div class="wr-btns" style="justify-content:flex-start"><button type="button" class="wr-btn pri" data-a="daily"${dp ? '' : ' disabled'}>${dl ? 'Practice the daily race' : lv ? 'Continue the daily race' : 'Play the daily race'}</button></div><p class="wr-note" data-next>${esc(nextTxt())}</p></section>
<section class="wr-card"><p class="wr-kick">Random race</p><div class="wr-seg" role="radiogroup" aria-label="Difficulty">${DIFFS.map(d => `<button type="button" role="radio" data-d="${d[0]}" aria-checked="${S.diff === d[0]}">${d[1]}</button>`).join('')}</div><label class="wr-sel">Target theme<select data-n="theme">${themeOpts(S.theme)}</select></label><p class="wr-note">${S.diff === 'e' ? 'Easy: the target is a big topic with links everywhere.' : S.diff === 'h' ? 'Hard: a precise target, far from the start.' : 'Medium: a well-known target in another theme.'}</p><div class="wr-btns" style="justify-content:flex-start"><button type="button" class="wr-btn pri" data-a="random">Start a random race</button></div></section>
<section class="wr-card"><p class="wr-kick">Custom race</p><div class="wr-ac"><input type="text" data-c="s" placeholder="Start article" aria-label="Start article" autocomplete="off" spellcheck="false" maxlength="200"><div class="wr-sug" role="listbox" hidden></div></div><div class="wr-ac"><input type="text" data-c="t" placeholder="Target article" aria-label="Target article" autocomplete="off" spellcheck="false" maxlength="200"><div class="wr-sug" role="listbox" hidden></div></div><p class="wr-err" aria-live="polite"></p><div class="wr-btns" style="justify-content:flex-start"><button type="button" class="wr-btn pri" data-a="custom">Start the custom race</button></div></section>
<section class="wr-card"><p class="wr-kick">Online race</p><p class="wr-note">Race your friends: everyone starts on the same article at the same moment, and you see how far the others are.</p><div class="wr-btns" style="justify-content:flex-start"><button type="button" class="wr-btn pri" data-a="online">Race online</button></div></section>
</div>
<details class="wr-sec"><summary>Race rules</summary><p class="wr-note" style="margin-top:8px">For random, custom and online races. The daily race always uses the standard rules.</p><div class="wr-rules">${ruleSelects(S.rules, `<label class="wr-sel">Pictures<select data-n="img"><option value="1"${S.img ? ' selected' : ''}>Show</option><option value="0"${S.img ? '' : ' selected'}>Hide</option></select></label>`)}</div></details>
<div class="wr-recs"><div class="wr-rec"><span class="k">Races won</span><b>${rc.won}</b></div><div class="wr-rec"><span class="k">Daily streak</span><b>${rc.sd >= day - 1 ? rc.streak : 0}</b></div>${DIFFS.map(d => `<div class="wr-rec"><span class="k">${d[1]} best</span><b>${rc['b' + d[0]] ? esc(fmtT(rc['b' + d[0]], true)) : '—'}</b></div>`).join('')}</div>
</div>`);
        bindCustom();
      }
      function bindCustom() {
        pane.querySelectorAll('.wr-ac').forEach(box => {
          const inp = box.querySelector('input'), sug = box.querySelector('.wr-sug');
          let tm = 0, tok = 0, items = [], sel = -1;
          const close = () => { sug.hidden = true; sel = -1; inp.removeAttribute('aria-activedescendant'); };
          const draw = () => {
            sug.innerHTML = items.length ? items.map((it, i) => `<button type="button" role="option" data-s="${i}" aria-selected="${i === sel}" translate="no">${esc(it.t)}${it.d ? `<small>${esc(it.d)}</small>` : ''}</button>`).join('') : `<p>${esc(T('No article found'))}</p>`;
            sug.hidden = false;
          };
          const pick = i => { const it = items[i]; if (!it) return; inp.value = it.t; inp.dataset.ok = it.t; close(); const nx = box.nextElementSibling && box.nextElementSibling.querySelector && box.nextElementSibling.querySelector('input'); if (nx && !nx.value) nx.focus(); };
          inp.addEventListener('input', () => {
            delete inp.dataset.ok;
            clearTimeout(tm);
            const v = inp.value.trim(), my = ++tok, l = wlang();
            if (v.length < 2) { close(); return; }
            tm = setTimeout(() => {
              apiGet(l, { action: 'query', generator: 'prefixsearch', gpssearch: v.slice(0, 120), gpslimit: '8', gpsnamespace: '0', prop: 'description|pageprops', ppprop: 'disambiguation', redirects: '1' }, 8000, () => my !== tok || !api.alive).then(j => {
                if (!j || my !== tok || !api.alive || document.activeElement !== inp) return;
                const ps = (j.query && j.query.pages) || [];
                items = ps.filter(p => p && !p.missing && typeof p.title === 'string' && !(p.pageprops && 'disambiguation' in p.pageprops) && !SENS.test(p.title) && !RUDE.test(fold(p.title))).sort((a, b) => (a.index || 0) - (b.index || 0)).map(p => ({ t: normT(p.title), d: typeof p.description === 'string' ? p.description.slice(0, 120) : '' })).slice(0, 8);
                sel = -1; draw();
              }, e => { if (my === tok && api.alive && document.activeElement === inp) { items = []; sug.innerHTML = `<p>${esc(errInfo(e)[0])}</p>`; sug.hidden = false; } });
            }, 260);
          });
          inp.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (sug.hidden || !items.length) return; e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; draw(); }
            else if (e.key === 'Enter') { e.preventDefault(); if (!sug.hidden && sel >= 0) pick(sel); else if (!sug.hidden && items.length === 1) pick(0); else { close(); const t = box.parentElement.querySelectorAll('.wr-ac input'); if (inp === t[0]) t[1].focus(); else customGo(); } }
            else if (e.key === 'Escape') { if (!sug.hidden) { e.preventDefault(); close(); } }
          });
          inp.addEventListener('blur', () => setTimeout(() => { if (!box.contains(document.activeElement)) close(); }, 160));
          sug.addEventListener('pointerdown', e => e.preventDefault());
          sug.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) pick(+b.getAttribute('data-s')); });
        });
      }
      async function customGo(el) {
        const box = el || pane;
        const ins = box.querySelectorAll('.wr-ac input'), er = box.querySelector('.wr-err');
        if (ins.length < 2) return null;
        const a = ins[0].value.trim(), b = ins[1].value.trim(), l = el ? (ON.setup && ON.setup.lang) || wlang() : wlang();
        const say = m => { if (er) er.textContent = m; };
        if (!a || !b) { say(T('Choose a start article and a target article.')); return null; }
        if (normT(a) === normT(b)) { say(T('The start and the target must be different articles.')); return null; }
        say(T('Checking the articles…'));
        let r;
        try { r = await checkCustom(l, a, b); } catch (e) { say(errInfo(e)[0]); return null; }
        if (!api.alive) return null;
        const [x, y] = r;
        const bad = (z, w) => z.bad ? T('No article called "{t}".', { t: z.t }) : z.dis ? T('"{t}" is a disambiguation page. Pick a precise article.', { t: z.t }) : z.sens ? T('"{t}" cannot be used in Wiki Race. Pick another article.', { t: z.t }) : '';
        const m = bad(x) || bad(y);
        if (m) { say(m); return null; }
        if (x.t === y.t) { say(T('The start and the target must be different articles.')); return null; }
        const rules = el ? ON.setup.rules : S.rules;
        if (!rules.ctry && ((x.qid && CQ.has(x.qid)) || (y.qid && CQ.has(y.qid)))) { say(T('Countries are banned in this race')); return null; }
        say('');
        if (el) return { start: x.t, target: y.t };
        startSolo('custom', { pair: { start: x.t, target: y.t } });
        return null;
      }

      root.addEventListener('click', e => { if (e.detail > 1 && now() - swapAt < 700) { e.preventDefault(); e.stopPropagation(); } }, true);
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-a]');
        if (!b || !root.contains(b) || b.disabled) return;
        const a = b.getAttribute('data-a');
        if (a === 'popx') { if (e.target === b || b.tagName === 'BUTTON') closePop(); return; }
        if (a === 'tcard') return targetCard();
        if (a === 'back') return goBack();
        if (a === 'give') return giveUpAsk();
        if (a === 'giveyes') { closePop(); return finish(false, 'gave'); }
        if (a === 'endpeek') return endPeek();
        if (a === 'jump') return jump();
        if (a === 'navretry') { if (R && R.retry) { R.loading = false; const f = R.retry; R.retry = null; f(); } return; }
        if (a === 'navstay') { if (R) { R.loading = false; R.retry = null; R.navTok++; hideLay(); syncRun(); hud(); } return; }
        if (a === 'retry') { const f = paneAct.retry; if (f) f(); return; }
        if (a === 'menu') { if (ON.on) leaveOnline(); else showMenu(); return; }
        if (a === 'daily') return startSolo('daily');
        if (a === 'resume') return startSolo('resume');
        if (a === 'random') return startSolo('random');
        if (a === 'custom') return customGo();
        if (a === 'online') return startOnline();
        if (a === 'go') { if (R && R.phase === 'intro') beginRace(3000); return; }
        if (a === 'reroll') return startSolo('random');
        if (a === 'again') return startSolo('random');
        if (a === 'replay') { if (R) { const o = R; R = newRace({ mode: o.mode, lang: o.lang, diff: o.diff, theme: o.theme, day: o.day, rules: o.rules, start: o.path[0].t, tgt: o.tgt, sq: o.sq, tq: o.tq }); R.sp = peekPage(o.lang, o.path[0].t) || o.sp; if (R.sp) intro(); else showMenu(); } return; }
        if (a === 'view') { if (R && R.cur) { setView('race'); renderPage(R.cur); hud(); showViewBar(); } return; }
        if (a === 'results') { if (R && R.result) { if (R.mode === 'online') onlineAfterFinish(); else endScreen(); } return; }
        if (a === 'share') { const t = shareText(); if (navigator.share) navigator.share({ title: 'Wiki Race', text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast(T('Result copied')), () => toast(t)); else toast(t); return; }
        if (a.indexOf('o:') === 0) return onlineAct(a.slice(2), b);
      });
      function showViewBar() {
        showLay(`<div class="wr-pkb"><span>${esc(T('Race over'))}</span><button type="button" class="wr-btn pri" data-a="results">Back to the results</button></div>`);
        lay.style.bottom = 'auto';
      }
      pane.addEventListener('click', e => {
        const d = e.target.closest('[data-d]');
        if (d) { sync(); S.diff = d.getAttribute('data-d'); persist(); pane.querySelectorAll('[data-d]').forEach(x => x.setAttribute('aria-checked', String(x === d))); const n = d.closest('.wr-card').querySelector('.wr-note'); if (n) n.textContent = S.diff === 'e' ? 'Easy: the target is a big topic with links everywhere.' : S.diff === 'h' ? 'Hard: a precise target, far from the start.' : 'Medium: a well-known target in another theme.'; }
      });
      pane.addEventListener('change', e => {
        const s = e.target;
        if (!s || s.tagName !== 'SELECT') return;
        if (s.closest('.wr-osetup')) return setupChange();
        sync();
        const n = s.getAttribute('data-n'), r = s.getAttribute('data-r');
        if (n === 'lang') { S.lang = LANGS.includes(s.value) ? s.value : null; persist(); showMenu(); }
        else if (n === 'theme') { S.theme = s.value; persist(); }
        else if (n === 'img') { S.img = s.value === '0' ? 0 : 1; persist(); }
        else if (r) { const v = +s.value; S.rules[r] = r === 'cl' ? (CL.includes(v) ? v : 0) : r === 'tl' ? (TL.includes(v) ? v : 0) : v ? 1 : 0; persist(); }
      });
      read.addEventListener('click', e => {
        const a = e.target.closest('a.wr-a');
        if (!a) return;
        e.preventDefault();
        if (!R || !R.cur || R.peek >= 0) return;
        if (R.phase !== 'race') return;
        const t = R.cur.links[+a.getAttribute('data-i')];
        if (t) nav(t, 'link', 0, a);
      });
      read.addEventListener('auxclick', e => { if (e.target.closest('a.wr-a')) e.preventDefault(); });
      read.addEventListener('keydown', e => {
        const a = e.target.closest && e.target.closest('a.wr-a');
        if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); a.click(); }
      });
      pathEl.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) peek(+b.getAttribute('data-k')); });
      api.on(root, 'mouseup', e => { if (e.button === 3 && view === 'race') { e.preventDefault(); goBack(); } });
      api.on(window, 'keydown', e => {
        if (!api.alive) return;
        const k = e.key, inField = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable);
        if (document.querySelector('.g-lobby, .g-net.show')) return;
        if (k === 'Escape' && popKind) { e.preventDefault(); closePop(); return; }
        if (k === 'Escape' && findSt) { e.preventDefault(); closeFind(); return; }
        if (view !== 'race' || !R) return;
        if ((e.ctrlKey || e.metaKey) && (k === 'f' || k === 'F' || k === 'g' || k === 'G') || k === 'F3') { e.preventDefault(); openFind(); return; }
        if (inField || popKind) return;
        if ((k === 'Backspace' || (e.altKey && k === 'ArrowLeft')) && R.phase === 'race') { e.preventDefault(); goBack(); return; }
        const h = read.clientHeight;
        let dy = 0;
        if (k === 'ArrowDown') dy = 60; else if (k === 'ArrowUp') dy = -60; else if (k === 'PageDown' || (k === ' ' && !e.shiftKey && !(e.target.closest && e.target.closest('a.wr-a')))) dy = h * .85; else if (k === 'PageUp' || (k === ' ' && e.shiftKey)) dy = -h * .85; else if (k === 'Home' && !e.target.closest('.wr-path')) dy = -1e7; else if (k === 'End' && !e.target.closest('.wr-path')) dy = 1e7;
        if (dy) { e.preventDefault(); read.scrollTop += dy; }
      });

      api.loop(() => { if (R && (R.phase === 'race' || R.phase === 'count')) tick(false); });
      const fitH = () => {
        const gb = root.closest('.fs, .theater'), st = document.getElementById('stage');
        let h = '';
        const short = !!(window.matchMedia && matchMedia('(max-height: 520px) and (orientation: landscape)').matches), bar = gb && gb.querySelector('.play-bar');
        if (gb && gb.classList.contains('fs')) h = Math.round(clamp((st ? st.clientHeight : innerHeight) - 44, 260, 1600)) + 'px';
        else if (gb && short) h = Math.round(clamp(innerHeight - (bar ? bar.offsetHeight : 50) - 28, 260, 1400)) + 'px';
        else if (gb) h = Math.round(clamp(innerHeight - 102 - (bar ? bar.offsetHeight : 60) - 26, 420, 1400)) + 'px';
        if (root.style.height !== h) root.style.height = h;
      };
      fitH();
      api.on(window, 'resize', fitH);
      api.on(window, 'pagehide', liveSave);
      api.on(document, 'visibilitychange', () => { if (document.hidden) liveSave(); });
      api.on(window, 'online', () => {
        if (R && R.retry && lay.querySelector('.wr-neterr')) { R.loading = false; const f = R.retry; R.retry = null; f(); return; }
        if (!pane.hidden && pane.querySelector('.wr-neterr') && paneAct.retry) paneAct.retry();
      });
      api.interval(() => {
        fitH();
        const p = !!api.paused;
        if (p !== wasPaused) { wasPaused = p; syncRun(); read.classList.toggle('blur', p || (!!R && R.phase === 'count')); }
        if (R && R.phase === 'race' && document.hidden) tick(false);
        if (R && (R.mode === 'daily' || R.mode === 'random' || R.mode === 'custom') && R.phase === 'race' && now() - liveAt > 3000) liveSave();
        if (ON.on) onlineTick();
        if (!R && view === 'menu' && !pane.hidden && pane.querySelector('[data-a="daily"]')) {
          if (siteLang() !== uiL || dayNo() !== menuDay) { const ae = document.activeElement, fc = ae && pane.contains(ae) && ae.dataset ? ae.dataset.c : '', keep = [...pane.querySelectorAll('input[data-c]')].map(i => [i.dataset.c, i.value]), sc = pane.scrollTop; showMenu(); keep.forEach(([c, v]) => { const i = pane.querySelector('input[data-c="' + c + '"]'); if (i) { i.value = v; if (c === fc) i.focus({ preventScroll: true }); } }); pane.scrollTop = sc; }
          else { const n = pane.querySelector('[data-next]'), t = nextTxt(); if (n && n.textContent !== t) n.textContent = t; }
        }
      }, 200);

      function saveSes() {
        if (!R || R.mode !== 'online') return;
        try { sessionStorage.setItem('wr:ses', JSON.stringify({ id: R.id, path: R.path.slice(0, 200), st: R.st.slice(0, 200), c: R.clicks, ck: Math.round(clock()), at: Date.now() })); } catch (e) {}
      }
      function hookNet() {
        if (ON.hooked) return;
        ON.hooked = true;
        api.net.on('data', onData);
        api.net.on('leave', p => { if (!ON.on || ON.role !== 'host' || !p) return; const row = ON.rows.get(p.id); if (row && !row.left) { row.left = true; if (R && R.phase !== 'done' && row.s === 0) row.s = 5; bcast(true); } });
        api.net.on('rejoin', p => { if (!ON.on || ON.role !== 'host' || !p) return; const row = ON.rows.get(p.id); if (row) row.left = false; if (ON.last && ON.last.t === 'go') { const m = Object.assign({}, ON.last, { cd: Math.max(0, ON.last.cd - (now() - ON.goAt)), late: 1 }); api.net.sendTo(p.id, m); } else if (ON.last) api.net.sendTo(p.id, ON.last); if (ON.setupMsg) api.net.sendTo(p.id, ON.setupMsg); });
        api.net.on('lobby', () => { if (ON.on && ON.role === 'guest') startOnline(); });
        api.net.on('close', reason => {
          if (!ON.on) return;
          ON.on = false; ON.tok++;
          const h = reason === 'kicked' ? T('You were removed from the party') : reason === 'host-left' ? T('The host left') : T('Connection lost');
          const t = reason === 'kicked' ? T('The host removed you from the party.') : reason === 'host-left' ? T('The host ended the party.') : T('The connection to the host was lost.');
          if (R && R.phase !== 'done') R.phase = 'done';
          SND.lose(api);
          showPane(`<div class="wr-box" style="display:grid;place-items:center;min-height:100%"><div class="wr-card2"><div class="wr-ic">${ICON.wifi}</div><h3>${esc(h)}</h3><p>${esc(t)}</p><div class="wr-btns"><button type="button" class="wr-btn pri" data-a="online">Online lobby</button><button type="button" class="wr-btn" data-a="menu">Menu</button></div></div></div>`);
        });
      }
      function leaveOnline() {
        ON.on = false; ON.tok++; ON.role = null; ON.last = null; ON.rows.clear();
        try { sessionStorage.removeItem('wr:ses'); } catch (e) {}
        api.net.close();
        showMenu();
      }
      async function startOnline() {
        ON.tok++;
        const tok = ON.tok;
        hookNet();
        if (R && R.phase !== 'done') R.phase = 'done';
        R = null; closeFind(); closePop(); hideLay();
        setView('menu');
        showPane(`<div class="wr-box" style="display:grid;place-items:center;min-height:100%"><div class="wr-card2"><div class="wr-ic">${LOGO}</div><h3>Online race</h3><p>Opening the party…</p></div></div>`);
        ON.on = true; ON.role = null;
        const r = await api.net.room({ title: 'Wiki Race', sizes: SIZES, defaultSize: 6, min: 2, max: 16 });
        if (!api.alive || tok !== ON.tok) return;
        if (!r) { ON.on = false; return showMenu(); }
        ON.role = r.role; ON.me = r.id; ON.players = r.players || [];
        ON.host = (ON.players.find(p => p.host) || {}).name || '';
        if (r.role === 'host') { if (!ON.setup) ON.setup = { lang: wlang(), kind: 'random', diff: S.diff, theme: S.theme, rules: Object.assign({}, S.rules), hide: 0, cs: '', ct: '' }; ON.rows.clear(); hostSetup(); }
        else { ON.last = null; guestWait(null); const ask = n => api.timeout(() => { if (tok !== ON.tok || !ON.on || ON.role !== 'guest' || (R && R.mode === 'online')) return; api.net.send({ t: 'sync' }); if (n < 15) ask(n + 1); }, n ? 3000 : 900); ask(0); }
      }
      function setupSummary(s) {
        if (!s) return '';
        const pr = s.kind === 'daily' ? T('Daily race pair') : s.kind === 'custom' ? T('Custom pair') : T('Random pair') + ' · ' + T((DIFFS.find(d => d[0] === s.diff) || DIFFS[1])[1]);
        return pr + ' · ' + LNAME[s.lang] + ' · ' + rulesText(s.rules) + (s.hide ? ' · ' + T('Other players’ articles hidden') : '');
      }
      function hostSetup(msg) {
        R = null;
        const s = ON.setup;
        setView('menu');
        showPane(`<div class="wr-box"><div class="wr-top"><div class="wr-logo">${LOGO}</div><div class="wr-tl"><h2>Online race</h2><p>${esc(T('{n} players in the race', { n: Math.max(1, (ON.players || []).length) }))}</p></div></div><div class="wr-osetup"><div class="wr-grid"><section class="wr-card"><p class="wr-kick">Articles</p><div class="wr-seg" role="radiogroup" aria-label="Pair">${[['random', 'Random'], ['daily', 'Daily pair'], ['custom', 'Custom']].map(k => `<button type="button" role="radio" data-a="o:kind" data-v="${k[0]}" aria-checked="${s.kind === k[0]}">${k[1]}</button>`).join('')}</div>${s.kind === 'random' ? `<div class="wr-fr"><label class="wr-sel">Difficulty<select data-o="diff">${DIFFS.map(d => `<option value="${d[0]}"${d[0] === s.diff ? ' selected' : ''}>${d[1]}</option>`).join('')}</select></label><label class="wr-sel">Target theme<select data-o="theme">${themeOpts(s.theme)}</select></label></div>` : s.kind === 'custom' ? `<div class="wr-ac"><input type="text" data-c="s" placeholder="Start article" aria-label="Start article" autocomplete="off" spellcheck="false" maxlength="200" value="${esc(s.cs)}"><div class="wr-sug" role="listbox" hidden></div></div><div class="wr-ac"><input type="text" data-c="t" placeholder="Target article" aria-label="Target article" autocomplete="off" spellcheck="false" maxlength="200" value="${esc(s.ct)}"><div class="wr-sug" role="listbox" hidden></div></div>` : '<p class="wr-note">Today’s daily race pair, with the race rules below.</p>'}<p class="wr-err" aria-live="polite">${esc(msg || '')}</p></section><section class="wr-card"><p class="wr-kick">Race</p>${langSelect(s.lang, false)}<label class="wr-sel">Other players’ articles<select data-o="hide"><option value="0"${s.hide ? '' : ' selected'}>Show live</option><option value="1"${s.hide ? ' selected' : ''}>Hide until the end</option></select></label><p class="wr-note">${esc(T('The first player to reach the target wins. The others then have {n} min to finish.', { n: GRACE / 60000 }))}</p></section></div><details class="wr-sec" open><summary>Race rules</summary><div class="wr-rules">${ruleSelects(s.rules)}</div></details></div><p class="wr-note wr-wait" style="margin-top:10px" aria-live="polite"></p><div class="wr-btns" style="margin-top:14px"><button type="button" class="wr-btn pri big" data-a="o:start">Start the race</button><button type="button" class="wr-btn big" data-a="o:lobby">Party lobby</button><button type="button" class="wr-btn big ghost" data-a="menu">Leave</button></div></div>`);
        bindCustom();
        pane.querySelectorAll('.wr-ac input').forEach((inp, i) => inp.addEventListener('input', () => { if (i) s.ct = inp.value; else s.cs = inp.value; }));
        sendSetup();
      }
      function setupChange() {
        const s = ON.setup;
        if (!s) return;
        pane.querySelectorAll('.wr-osetup select').forEach(x => {
          const o = x.getAttribute('data-o'), r = x.getAttribute('data-r'), n = x.getAttribute('data-n');
          if (o === 'diff' && ['e', 'm', 'h'].includes(x.value)) s.diff = x.value;
          else if (o === 'theme') s.theme = x.value;
          else if (o === 'hide') s.hide = x.value === '1' ? 1 : 0;
          else if (n === 'lang' && LANGS.includes(x.value)) s.lang = x.value;
          else if (r) { const v = +x.value; s.rules[r] = r === 'cl' ? (CL.includes(v) ? v : 0) : r === 'tl' ? (TL.includes(v) ? v : 0) : v ? 1 : 0; }
        });
        sendSetup();
      }
      function sendSetup() {
        if (!ON.on || ON.role !== 'host') return;
        const s = ON.setup;
        ON.setupMsg = { t: 'setup', s: { lang: s.lang, kind: s.kind, diff: s.diff, rules: s.rules, hide: s.hide } };
        api.net.send(ON.setupMsg);
      }
      function guestWait(s) {
        if (R && R.mode === 'online' && R.phase !== 'done') return;
        setView('menu');
        showPane(`<div class="wr-box" style="display:grid;place-items:center;min-height:100%"><div class="wr-card2"><div class="wr-ic">${LOGO}</div><h3>${esc(T('Waiting for {name} to start the race', { name: ON.host || T('the host') }))}</h3><p class="wr-gsum">${esc(setupSummary(s))}</p><div class="wr-btns"><button type="button" class="wr-btn" data-a="menu">Leave</button></div></div></div>`);
        const h = pane.querySelector('h3'); if (h) h.setAttribute('translate', 'no');
      }
      async function onlineAct(a, b) {
        if (a === 'kind') { ON.setup.kind = b.getAttribute('data-v'); hostSetup(); return; }
        if (a === 'lobby') { if (ON.role === 'host') { ON.last = null; startOnline(); } return; }
        if (a === 'rematch') { if (ON.role !== 'host') return; const wait = (api.net.players || []).some(p => !p.inGame && !p.host); if (wait) { ON.last = null; startOnline(); } else hostSetup(); return; }
        if (a === 'start') {
          if (ON.role !== 'host' || ON.busy) return;
          const s = ON.setup;
          let pair;
          if (s.kind === 'custom') { pair = await customGo(pane.querySelector('.wr-osetup')); if (!pair) return; }
          else if (s.kind === 'daily') { pair = dailyPair(s.lang, dayNo()); }
          else pair = pickPair(s.lang, s.diff, s.theme, rng((Math.random() * 4294967296) >>> 0));
          if (!pair) return;
          ON.busy = true;
          const tok = ON.tok;
          const errEl = pane.querySelector('.wr-osetup .wr-err');
          if (errEl) errEl.textContent = T('Getting the race ready…');
          b.disabled = true;
          const r0 = rng((Math.random() * 4294967296) >>> 0);
          try {
            const { tgt, sp } = await prepare({ lang: s.lang, pair, reroll: s.kind === 'random' ? () => { const x = pickPair(s.lang, s.diff, s.theme, r0); x.target = pair.target; return x; } : null });
            ON.busy = false;
            if (!api.alive || tok !== ON.tok || !ON.on) return;
            const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
            const msg = { t: 'go', id, lang: s.lang, start: sp.title, tg: { title: tgt.title, pageid: tgt.pageid, qid: tgt.qid, sd: tgt.sd, ext: tgt.ext, thumb: tgt.thumb, red: Array.from(tgt.red).slice(0, 400) }, rules: s.rules, hide: s.hide, cd: 5000, players: (api.net.players || ON.players || []).filter(p => p.inGame !== false || p.host).map(p => [p.id, String(p.name || '').slice(0, 16)]) };
            ON.rows.clear();
            msg.players.forEach(([pid, n], i) => ON.rows.set(pid, { id: pid, n, col: i, c: 0, a: '', f: -1, s: 0, p: null, k: null, left: false }));
            ON.last = msg; ON.goAt = now(); ON.first = null; ON.endAt = 0; ON.stopAt = 0; ON.ended = false;
            api.net.send(msg);
            onGo(msg);
          } catch (e) {
            ON.busy = false;
            if (!api.alive || tok !== ON.tok) return;
            b.disabled = false;
            if (errEl) errEl.textContent = errInfo(e)[0];
          }
          return;
        }
        if (a === 'endnow') { if (ON.role === 'host' && R && !ON.ended) hostStop(); return; }
      }
      function onGo(m) {
        if (!m || typeof m !== 'object' || !LANGS.includes(m.lang) || !m.tg || typeof m.start !== 'string') return;
        if (R && R.mode === 'online' && R.id === m.id && R.phase !== 'done' && R.phase !== 'intro') return;
        const tg = m.tg;
        const tgt = { title: normT(tg.title), pageid: +tg.pageid || 0, qid: typeof tg.qid === 'string' ? tg.qid : '', sd: String(tg.sd || '').slice(0, 200), ext: String(tg.ext || '').slice(0, 420), thumb: safeImg(tg.thumb), red: new Set((Array.isArray(tg.red) ? tg.red : []).slice(0, 400).map(normT)) };
        const rl = m.rules || {};
        const rules = { back: rl.back === 0 ? 0 : 1, find: rl.find === 0 ? 0 : 1, ctry: rl.ctry === 0 ? 0 : 1, cl: CL.includes(rl.cl) ? rl.cl : 0, tl: TL.includes(rl.tl) ? rl.tl : 0 };
        R = newRace({ id: String(m.id || '').slice(0, 20), mode: 'online', lang: m.lang, rules, hide: !!m.hide, start: m.start, tgt });
        ON.roster = (Array.isArray(m.players) ? m.players : []).slice(0, 16).map((p, i) => ({ id: String(p[0]), n: String(p[1] || '').slice(0, 16), col: i }));
        const race = R, tok = ON.tok;
        let ses = null;
        try { const x = JSON.parse(sessionStorage.getItem('wr:ses') || 'null'); if (x && x.id === R.id && Array.isArray(x.path) && x.path.length) ses = x; } catch (e) {}
        R.phase = 'intro';
        setView('menu');
        loadingPane(T('Getting the race ready…'), T('Loading the articles from Wikipedia'));
        const startAt = now() + Math.max(0, +m.cd || 0);
        const tryLoad = () => loadPage(race.lang, ses ? ses.path[ses.path.length - 1].t : race.start).then(p => {
          if (!api.alive || R !== race || tok !== ON.tok) return;
          race.sp = ses ? (peekPage(race.lang, race.start) || p) : p;
          if (ses) {
            race.path = ses.path.filter(s => s && typeof s.t === 'string').map(s => ({ t: normT(s.t), b: s.b ? 1 : 0 }));
            race.st = (Array.isArray(ses.st) ? ses.st : []).filter(x => typeof x === 'string').map(normT);
            race.clicks = clamp(+ses.c || 0, 0, 9999); race.ck = clamp(+ses.ck || 0, 0, 864e5);
            race.cur = p; race.phase = 'race'; race.path.forEach(s => race.seen.add(s.t));
            setView('race'); renderPage(p); hud(); syncRun(); sendProg(true);
            return;
          }
          race.sp = p;
          const left = startAt - now();
          beginRace(Math.max(m.late ? 600 : 1500, left));
        }, e => {
          if (!api.alive || R !== race || tok !== ON.tok) return;
          errorPane(e, () => { loadingPane(T('Getting the race ready…'), ''); tryLoad(); });
        });
        tryLoad();
      }
      function onData(m, from) {
        if (!ON.on || !m || typeof m !== 'object') return;
        if (ON.role === 'host') {
          const row = ON.rows.get(from);
          if (m.t === 'sync') { if (ON.last) api.net.sendTo(from, ON.last.t === 'go' ? Object.assign({}, ON.last, { cd: Math.max(0, ON.last.cd - (now() - ON.goAt)), late: 1 }) : ON.last); else if (ON.setupMsg) api.net.sendTo(from, ON.setupMsg); return; }
          if (!row || !R || m.id !== R.id) return;
          if (m.t === 'p' || m.t === 'fin') {
            if (row.s === 0) {
              row.c = clamp(+m.c | 0, 0, 9999);
              row.a = R.hide ? '' : String(m.a || '').slice(0, 200);
              const s = clamp(+m.s | 0, 0, 4);
              if (s) { row.s = s; row.f = clamp(+m.f || 0, 0, 864e5); if (s === 1) firstCheck(row); }
            }
            if (m.t === 'fin') { row.p = Array.isArray(m.p) ? m.p.slice(0, 200).map(x => ({ t: String(x && x.t || '').slice(0, 200), b: x && x.b ? 1 : 0 })) : []; row.k = Array.isArray(m.k) ? m.k.slice(0, 40).map(x => String(x).slice(0, 200)) : null; if (!row.s) row.s = 4; }
            bcast(m.t === 'fin');
          }
          return;
        }
        if (m.t === 'setup') { ON.setupMsg = m; if (!R || R.mode !== 'online' || R.phase === 'done' && !pane.querySelector('.wr-ores')) guestWait(m.s); else { const g = pane.querySelector('.wr-gsum'); if (g) g.textContent = setupSummary(m.s); } return; }
        if (m.t === 'go') { ON.last = m; onGo(m); return; }
        if (m.t === 'st') { ON.st = m; drawOpp(); return; }
        if (m.t === 'first') { if (String(m.id) !== String(ON.me)) { SND.ping(api); toast(T('{name} reached the target in {t}!', { name: String(m.n || '').slice(0, 16), t: fmtT(+m.f || 0, true) })); } return; }
        if (m.t === 'stop') { if (R && R.id === m.id && R.phase !== 'done') { finish(false, 'stopped'); } else if (R && R.id === m.id) sendFin(); return; }
        if (m.t === 'end') { ON.last = m; ON.res = m; if (R && R.id === m.id && R.phase !== 'done') { R.phase = 'done'; syncRun(); } showResults(m); return; }
      }
      function firstCheck(row) {
        if (ON.first) return;
        ON.first = row.id; ON.endAt = now() + GRACE;
        const msg = { t: 'first', id: row.id, n: row.n, f: row.f };
        api.net.send(msg);
        if (row.id !== ON.me) { SND.ping(api); toast(T('{name} reached the target in {t}!', { name: row.n, t: fmtT(row.f, true) })); }
      }
      function myRow() { return ON.rows.get(ON.me); }
      function sendProg(force) {
        if (!R || R.mode !== 'online' || !ON.on) return;
        const s = R.phase === 'done' ? (R.result && R.result.won ? 1 : R.result && R.result.why === 'gave' ? 2 : R.result && R.result.why === 'stopped' ? 4 : 3) : 0;
        const msg = { t: 'p', id: R.id, c: R.clicks, a: R.hide ? '' : (R.cur ? R.cur.title : R.start), s, f: s ? Math.round(R.result.t) : -1 };
        if (ON.role === 'host') {
          const row = myRow();
          if (row && row.s === 0) { row.c = msg.c; row.a = R.hide ? '' : msg.a; if (s) { row.s = s; row.f = msg.f; if (s === 1) firstCheck(row); } }
          bcast(force);
        } else api.net.send(msg);
      }
      function sendFin() {
        if (!R || R.mode !== 'online' || !ON.on || !R.result) return;
        const s = R.result.won ? 1 : R.result.why === 'gave' ? 2 : R.result.why === 'stopped' ? 4 : 3;
        const k = R.result.won ? shortest(R) : null;
        const msg = { t: 'fin', id: R.id, c: R.clicks, a: R.hide ? '' : (R.cur ? R.cur.title : ''), s, f: Math.round(R.result.t), p: R.path.slice(0, 200), k: k ? k.slice(0, 40) : null };
        if (ON.role === 'host') {
          const row = myRow();
          if (row) { if (row.s === 0) { row.c = msg.c; row.s = s; row.f = msg.f; if (s === 1) firstCheck(row); } row.p = msg.p; row.k = msg.k; }
          bcast(true);
        } else api.net.send(msg);
      }
      function bcast(force) {
        if (ON.role !== 'host' || !R) return;
        const t = now();
        if (!force && t - ON.lastSt < 300) { ON.stDue = true; return; }
        ON.lastSt = t; ON.stDue = false;
        const rows = Array.from(ON.rows.values()).map(r => [r.id, r.n, r.c, R.hide ? '' : r.a, r.f, r.s, r.col, r.left ? 1 : 0]);
        ON.st = { t: 'st', id: R.id, rows, end: ON.endAt ? Math.max(0, Math.round(ON.endAt - t)) : 0 };
        api.net.send(ON.st);
        drawOpp();
      }
      function waitNote() {
        const el = pane.querySelector('.wr-wait');
        if (!el) return;
        const n = ON.role === 'host' ? (api.net.players || []).filter(p => !p.inGame && !p.host).length : 0, t = n ? T('{n} players are waiting in the party lobby. Open the lobby to let them in.', { n }) : '';
        if (el.textContent !== t) el.textContent = t;
      }
      function onlineTick() {
        waitNote();
        if (ON.role === 'host' && R && R.mode === 'online' && !ON.ended && (R.phase === 'race' || R.phase === 'done' || R.phase === 'count')) {
          if (ON.stDue) bcast(true);
          const rows = Array.from(ON.rows.values()), t = now();
          const live = rows.filter(r => !r.left);
          if (!ON.stopAt && live.length && live.every(r => r.s !== 0)) { ON.stopAt = t; }
          if (!ON.stopAt && ON.endAt && t >= ON.endAt) hostStop();
          if (ON.stopAt && (live.every(r => r.p || r.left) || t - ON.stopAt > 3000)) hostEnd();
          if (ON.endAt && t - ON.lastSt > 1000) bcast(true);
        }
        if (R && R.mode === 'online' && R.phase === 'race' && ON.st && ON.st.end) {
          const left = ON.st.end - (now() - (ON.stAt || now()));
          graceEl.textContent = T('Race ends in {t}', { t: fmtT(Math.max(0, left)) });
        }
      }
      function hostStop() { if (ON.stopAt || !R) return; ON.stopAt = now(); api.net.send({ t: 'stop', id: R.id }); if (R.phase !== 'done') finish(false, 'stopped'); }
      function hostEnd() {
        if (ON.ended || !R) return;
        ON.ended = true;
        const rows = Array.from(ON.rows.values());
        const ks = rows.map(r => r.k).filter(k => Array.isArray(k) && k.length > 1).sort((a, b) => a.length - b.length);
        const res = rows.map(r => ({ id: r.id, n: r.n, col: r.col, c: r.c, f: r.f, s: r.s || 4, left: r.left ? 1 : 0, p: (r.p || []).slice(0, 200) })).sort((a, b) => (a.s === 1 ? 0 : 1) - (b.s === 1 ? 0 : 1) || (a.s === 1 ? a.f - b.f || a.c - b.c : b.c - a.c));
        const m = { t: 'end', id: R.id, res, k: ks[0] ? ks[0].slice(0, 40) : null, tg: R.tgt.title };
        ON.last = m; ON.res = m;
        api.net.send(m);
        showResults(m);
      }
      function drawOpp() {
        if (!R || R.mode !== 'online' || !ON.st) { r3.hidden = true; return; }
        if (ON.st.end) ON.stAt = now();
        const rows = (Array.isArray(ON.st.rows) ? ON.st.rows : []).filter(r => String(r[0]) !== String(ON.me));
        r3.hidden = !rows.length || view !== 'race';
        const HU = ['#6d4cf5', '#ff5d73', '#22b07d', '#ffae00', '#3a86ff', '#a855f7', '#ff7a3d', '#00a6a6'];
        oppEl.innerHTML = rows.map(r => {
          const s = +r[5] || 0, nm = String(r[1] || ''), st = s === 1 ? fmtT(+r[4] || 0, true) : s === 2 ? T('gave up') : s >= 3 ? T('out') : R.hide || !r[3] ? clicksT(+r[2] || 0) : clicksT(+r[2] || 0) + ' · ' + String(r[3]);
          return `<span class="wr-op${s === 1 ? ' fin' : s > 1 || r[7] ? ' out' : ''}" style="--c:${HU[(+r[6] || 0) % HU.length]}"><i>${esc(nm.slice(0, 1).toUpperCase())}</i><span>${esc(nm)}</span><em>${esc(st)}</em></span>`;
        }).join('');
        if (!ON.st.end) graceEl.textContent = '';
        if (!hd.hidden) layTop();
      }
      function onlineAfterFinish() {
        if (!R || R.mode !== 'online') return;
        if (ON.res && ON.res.id === R.id) return showResults(ON.res);
        const res = R.result;
        const kick = res.won ? T('You reached the target!') : res.why === 'time' ? T('Time is up') : res.why === 'clicks' ? T('Out of clicks') : res.why === 'stopped' ? T('Race over') : T('You gave up');
        showPane(`<div class="wr-box wr-end"><div class="wr-endh"><p class="wr-kick">Online race</p><h2>${esc(kick)}</h2></div><div class="wr-stats"><div><span class="k">Time</span><b>${esc(fmtT(res.t, true))}</b></div><div><span class="k">Clicks</span><b>${res.c}</b></div></div><div class="wr-blk"><h4>Your path</h4><div class="wr-chain" translate="no">${chainHTML(R.path, res.won)}</div></div><div class="wr-blk"><h4>Waiting for the other players…</h4><div class="wr-olive" translate="no"></div></div><div class="wr-btns">${ON.role === 'host' ? '<button type="button" class="wr-btn" data-a="o:endnow">End the race now</button>' : ''}<button type="button" class="wr-btn ghost" data-a="view">See the article</button></div></div>`);
        drawLive();
      }
      function drawLive() {
        const el = pane.querySelector('.wr-olive');
        if (!el || !ON.st) return;
        el.innerHTML = '<table class="wr-tbl"><tbody>' + (ON.st.rows || []).map(r => { const s = +r[5] || 0; return `<tr${String(r[0]) === String(ON.me) ? ' class="me"' : ''}><td class="nm">${esc(r[1])}</td><td class="num">${esc(s === 1 ? fmtT(+r[4] || 0, true) : s === 2 ? T('gave up') : s >= 3 ? T('out') : T('racing'))}</td><td class="num">${esc(clicksT(+r[2] || 0))}</td></tr>`; }).join('') + '</tbody></table>';
      }
      function showResults(m) {
        if (!m || !Array.isArray(m.res)) return;
        closeFind(); closePop();
        const HU = ['#6d4cf5', '#ff5d73', '#22b07d', '#ffae00', '#3a86ff', '#a855f7', '#ff7a3d', '#00a6a6'];
        const res = m.res.slice(0, 16);
        const win = res[0] && +res[0].s === 1 ? res[0] : null;
        const meWon = win && String(win.id) === String(ON.me);
        let rk = 0;
        showPane(`<div class="wr-box wr-end wr-ores"><div class="wr-endh"><p class="wr-kick">Online race</p><h2>${win ? (meWon ? esc(T('You won the race!')) : esc(T('{name} won the race!', { name: String(win.n) }))) : esc(T('Nobody reached the target'))}</h2><p class="wr-note" style="margin-top:6px">${esc(T('Target'))}: <b translate="no">${esc(String(m.tg || ''))}</b></p></div><div class="wr-blk" style="overflow-x:auto"><table class="wr-tbl"><thead><tr><th>#</th><th>Player</th><th>Time</th><th class="hide-s">Clicks</th></tr></thead><tbody>${res.map(r => { const s = +r.s || 0; const p = Array.isArray(r.p) ? r.p.map(x => ({ t: String(x && x.t || ''), b: x && x.b ? 1 : 0 })) : []; return `<tr${String(r.id) === String(ON.me) ? ' class="me"' : ''}><td class="rk">${s === 1 ? ++rk : '–'}</td><td><span class="nm" translate="no"><i class="wr-dot" style="--c:${HU[(+r.col || 0) % HU.length]}"></i>${esc(String(r.n || ''))}</span>${p.length ? `<div class="wr-chain" translate="no">${chainHTML(p, s === 1)}</div>` : ''}</td><td class="num">${esc(s === 1 ? fmtT(+r.f || 0, true) : s === 2 ? T('gave up') : r.left ? T('left') : T('did not finish'))}</td><td class="num hide-s">${+r.c || 0}</td></tr>`; }).join('')}</tbody></table></div>${Array.isArray(m.k) && m.k.length > 1 ? `<div class="wr-blk"><h4>Shortest known path</h4><p class="wr-note">${esc(T('Found among the articles the players opened: {c}', { c: clicksT(m.k.length - 1) }))}</p><div class="wr-chain" translate="no">${chainHTML(m.k.map(t => ({ t: String(t) })), true)}</div></div>` : ''}<p class="wr-note wr-wait" style="text-align:center" aria-live="polite"></p><div class="wr-btns" style="margin-top:14px">${ON.role === 'host' ? `<button type="button" class="wr-btn pri big" data-a="o:rematch">Rematch with a new pair</button><button type="button" class="wr-btn big" data-a="o:lobby">Party lobby</button>` : `<p class="wr-note" style="width:100%;text-align:center">${esc(T('Waiting for {name} to start the next race', { name: ON.host || T('the host') }))}</p>`}${R && R.cur ? '<button type="button" class="wr-btn big ghost" data-a="view">See the article</button>' : ''}<button type="button" class="wr-btn big ghost" data-a="menu">Leave</button></div></div>`);
        if (meWon) { SND.win(api); }
      }

      root._wr = {
        get R() { return R; }, get S() { return S; }, get view() { return view; }, ON, PC, PA,
        sanitize: (html, links) => { const ok = new Set((links || []).map(normT)); const s = sanitize(html, ok); const d = xdoc().createElement('div'); d.append(s.frag); return { html: d.innerHTML, links: s.links }; },
        mountSanitized: (html, links) => { const s = sanitize(html, new Set((links || []).map(normT))); const d = document.createElement('div'); d.className = 'wr-art'; d.style.cssText = 'position:fixed;left:-9999px;top:0;width:600px'; d.append(document.importNode(s.frag, true)); document.body.append(d); return new Promise(r => setTimeout(() => { const n = d.querySelectorAll('*').length; d.remove(); r(n); }, 400)); },
        load: (l, t) => loadPage(l, t).then(p => ({ title: p.title, pageid: p.pageid, qid: p.qid, links: p.links.slice() })),
        normT, hrefTitle, safeImg, isTarget: t => isTarget(normT(t)), cleanSave, dailyPair, pickPair: (l, d, t, s) => pickPair(l, d, t, rng(s || 1)), clock, startSolo, nav: t => nav(t, 'link'), goBack, finish, showMenu, shortest: () => R && shortest(R), data: WR_DATA
      };
      setView('menu');
      if (api.net.invite) startOnline(); else showMenu();
      return { destroy() { liveSave(); closeFind(); ON.tok++; } };
    }
  });
})();
