(() => {
'use strict';
const ID = 'the-20-dollar-draft';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shufR = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const L = (s, o) => {
  let v = s;
  try { if (typeof window !== 'undefined' && window.gpI18n && typeof gpI18n.t === 'function') v = gpI18n.t(s, o); } catch (e) {}
  if (typeof v !== 'string') v = s;
  return o ? v.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : v;
};
const lang = () => { try { return (typeof window !== 'undefined' && window.gpI18n && gpI18n.lang) || 'en'; } catch (e) { return 'en'; } };

const RUDE = /(^|[^a-z])(f+u+c*k+|sh+i+t+|b+i+t+c+h+|c+u+n+t+|n+i+gg+(?:e+r+|a+)|f+a+g+(?:g*o+t+)?|r+e+t+a+r+d+(?:e+d+|s+)?|wh+o+r+e+|s+l+u+t+|d+i+c+k+(?:h+e+a+d+)?|p+u+s+s+y+|c+o+c+k+|a+s+s+h+o+l+e+|b+a+s+t+a+r+d+|w+a+n+k+|t+w+a+t+|p+o+r+n+o*|r+a+p+e+|k+y+s+|p+e+d+o+|n+a+z+i+|h+i+t+l+e+r+|s+e+x+y*|b+o+o+b+s*|t+i+t+s+|d+a+m+n+|c+r+a+p+|put(?:e|ain)|salop(?:e|ard)?|conn(?:ard|asse)|encul[eé]|merde|niqu(?:e|er)|couille|chier|pendejo|cabr[oó]n|mierda|puta|joder|co[nñ]o|schei(?:ss|ß)e|arschloch|fotze|wichser|cazzo|stronzo|vaffanculo|porra|caralho|merda|foder)(?:s|e[drs]?|ing|y|o|a)?(?![a-z])/g;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const tame = s => {
  s = String(s == null ? '' : s);
  const n = s.replace(/[A-Z013457@$!]/g, c => LEET[c] || c.toLowerCase()).replace(/[À-ÖØ-Þ]/g, c => c.toLowerCase());
  let o = '', at = 0, m;
  RUDE.lastIndex = 0;
  while ((m = RUDE.exec(n))) { const i = m.index + m[1].length, j = m.index + m[0].length; o += s.slice(at, i) + s[i] + '*'.repeat(j - i - 1); at = j; }
  return o + s.slice(at);
};
const LINKY = [
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g,
  /\b[\w-]{2,}\.(?:com|net|org|io|gg|fr|co|uk|de|es|it|pt|be|ch|ca|us|me|tv|ly|xyz|app|dev|link|site|online|info|biz|ru|cn)\b(?:\/\S*)?/gi,
  /(?:^|\s)@[\w.]{2,}/g,
  /(?:\+|\b)\d[\d\s().-]{6,}\d\b/g,
  /\b(?:discord|snap(?:chat)?|insta(?:gram)?|tiktok|whatsapp|telegram)\s*[:@]?\s*[\w.#-]{3,}/gi
];
const drClean = (s, max) => {
  let t = String(s == null ? '' : s).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩﻿<>]/g, ' ');
  for (const r of LINKY) t = t.replace(r, m => (/^\s/.test(m) ? ' ' : '') + '***');
  t = t.replace(/(.)\1{5,}/g, '$1$1$1$1$1').replace(/\s+/g, ' ').trim().slice(0, max || 140);
  const join = m => { const j = m.replace(/[\s.\-_*,]+/g, ''); return tame(j) !== j ? j[0] + '*'.repeat(j.length - 1) : m; };
  return tame(t).replace(/(^|\s)((?:\S[.\-_*,]?\s+){2,}\S)(?=\s|$)/g, (m, a, run) => a + join(run)).replace(/\b(?:[A-Za-z0-9][.\-_*,]){2,}[A-Za-z0-9]\b/g, join);
};
const nameCheck = t => { try { if (typeof window !== 'undefined' && window.Ameplay && typeof Ameplay.nameCheck === 'function') { const r = Ameplay.nameCheck(t); if (r && r.ok === false) return false; } } catch (e) {} return true; };
const drItemOk = s => { const t = String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim(); return !!t && t.length <= 26 && /\p{L}|\p{N}/u.test(t) && drClean(t, 26) === t && nameCheck(t); };
const drText = (s, max) => { const t = drClean(s, max); return nameCheck(t) ? t : t.replace(/\S/g, (c, i) => i ? '*' : c); };

const CATS = [
 {id:'football',n:'Footballers',it:'Lionel Messi=99|Cristiano Ronaldo=97|Pelé=97|Diego Maradona=96|Zinedine Zidane=94|Johan Cruyff=93|Ronaldo Nazário=93|Franz Beckenbauer=92|Kylian Mbappé=92|Ronaldinho=90|Paolo Maldini=90|Erling Haaland=90|Thierry Henry=89|Andrés Iniesta=88|Gianluigi Buffon=88|Lamine Yamal=88|Marta=88|Xavi=87|Luka Modrić=87|Mohamed Salah=87|Aitana Bonmatí=86|Robert Lewandowski=86|Harry Kane=86|Vinícius Júnior=85|Manuel Neuer=86|Alexia Putellas=85|Andrea Pirlo=85|Zlatan Ibrahimović=85|Neymar=85|Kevin De Bruyne=84|Kaká=84|Steven Gerrard=84|Jude Bellingham=82|Ousmane Dembélé=83|Didier Drogba=82|Wayne Rooney=82|Rodri=81|Virgil van Dijk=81|David Beckham=80|Pedri=79|Megan Rapinoe=78|Alex Morgan=77|Jamal Musiala=78|Son Heung-min=77|Florian Wirtz=75|Bukayo Saka=76|Cole Palmer=75|Phil Foden=73'},
 {id:'basketball',n:'Basketball players',it:'Michael Jordan=99|LeBron James=98|Kareem Abdul-Jabbar=95|Magic Johnson=94|Kobe Bryant=93|Stephen Curry=93|Larry Bird=92|Shaquille O\'Neal=92|Nikola Jokić=92|Wilt Chamberlain=91|Tim Duncan=91|Bill Russell=90|Kevin Durant=90|Giannis Antetokounmpo=90|Luka Dončić=89|Hakeem Olajuwon=89|Diana Taurasi=88|Shai Gilgeous-Alexander=88|Dirk Nowitzki=88|Victor Wembanyama=85|Dwyane Wade=86|Sue Bird=85|A\'ja Wilson=86|Kevin Garnett=85|Charles Barkley=85|Breanna Stewart=84|Candace Parker=84|Allen Iverson=84|Scottie Pippen=83|Joel Embiid=82|Lisa Leslie=82|Steve Nash=83|Chris Paul=83|Jayson Tatum=81|Anthony Edwards=81|Russell Westbrook=80|James Harden=81|Anthony Davis=81|Damian Lillard=79|Tony Parker=79|Caitlin Clark=78|Pau Gasol=78|Devin Booker=77|Sabrina Ionescu=74|Yao Ming=76|Jalen Brunson=76|Cooper Flagg=70|Angel Reese=68'},
 {id:'athletes',n:'Other athletes',it:'Usain Bolt=97|Michael Phelps=97|Muhammad Ali=96|Novak Djokovic=96|Serena Williams=95|Roger Federer=95|Simone Biles=95|Rafael Nadal=94|Lewis Hamilton=92|Michael Schumacher=91|Wayne Gretzky=91|Ayrton Senna=91|Max Verstappen=90|Babe Ruth=88|Sachin Tendulkar=89|Jesse Owens=89|Nadia Comăneci=89|Eddy Merckx=88|Valentino Rossi=89|Shohei Ohtani=88|Mondo Duplantis=88|Carl Lewis=89|Katie Ledecky=88|Mikaela Shiffrin=88|Eliud Kipchoge=87|Yuzuru Hanyu=86|Tadej Pogačar=87|Carlos Alcaraz=87|Jannik Sinner=86|Teddy Riner=84|Virat Kohli=84|Tony Hawk=82|Marc Márquez=83|Fernando Alonso=83|Mo Farah=83|Lindsey Vonn=82|Venus Williams=84|Antoine Dupont=80|Faith Kipyegon=80|Andy Murray=81|Rory McIlroy=80|Rebeca Andrade=78|Shaun White=79|Léon Marchand=78|Lando Norris=79|Kelly Slater=76|Coco Gauff=76|Naomi Osaka=74'},
 {id:'music',n:'Musicians',it:'The Beatles=99|Queen=96|Mozart=96|Beethoven=95|Elvis Presley=95|Taylor Swift=94|Beyoncé=93|Elton John=91|Stevie Wonder=90|ABBA=90|The Rolling Stones=89|Pink Floyd=88|Adele=88|Rihanna=87|Bruno Mars=87|Lady Gaga=87|BTS=87|Daft Punk=86|Ed Sheeran=86|Billie Eilish=86|Coldplay=86|Shakira=85|The Weeknd=85|Bad Bunny=85|Kendrick Lamar=84|Ariana Grande=84|AC/DC=84|Metallica=83|U2=83|Linkin Park=83|Blackpink=82|Justin Bieber=82|Harry Styles=81|Dua Lipa=80|Oasis=80|Stromae=80|David Guetta=78|Arctic Monkeys=78|Imagine Dragons=77|One Direction=77|Katy Perry=76|Rosalía=76|Olivia Rodrigo=76|Maroon 5=72|Aya Nakamura=72|Måneskin=72|Shawn Mendes=70|Marshmello=68'},
 {id:'actors',n:'Actors',it:'Meryl Streep=95|Tom Hanks=95|Leonardo DiCaprio=95|Denzel Washington=93|Charlie Chaplin=93|Harrison Ford=91|Robert Downey Jr.=90|Audrey Hepburn=90|Tom Cruise=89|Jackie Chan=88|Viola Davis=87|Samuel L. Jackson=87|Keanu Reeves=87|Julia Roberts=86|Natalie Portman=86|Emma Stone=86|Hugh Jackman=86|Jim Carrey=86|Cillian Murphy=86|Angelina Jolie=85|Scarlett Johansson=85|Rowan Atkinson=85|Zendaya=84|Margot Robbie=84|Ryan Gosling=84|Dwayne Johnson=83|Sandra Bullock=83|Timothée Chalamet=83|Anne Hathaway=83|Jennifer Lawrence=82|Chris Evans=82|Ryan Reynolds=82|Emma Watson=82|Benedict Cumberbatch=82|Marion Cotillard=81|Penélope Cruz=81|Chris Hemsworth=80|Pedro Pascal=80|Tom Holland=80|Daniel Radcliffe=79|Jack Black=78|Omar Sy=78|Florence Pugh=77|Chris Pratt=76|Henry Cavill=75|Millie Bobby Brown=74|Jenna Ortega=74|Jason Momoa=72'},
 {id:'anime',n:'Anime characters',it:'Goku=97|Monkey D. Luffy=96|Naruto Uzumaki=96|Pikachu=95|Satoru Gojo=93|Vegeta=92|Roronoa Zoro=90|Sasuke Uchiha=90|Kakashi Hatake=89|Itachi Uchiha=88|Tanjiro Kamado=88|Saitama=88|All Might=87|Gohan=86|Edward Elric=86|Kyojuro Rengoku=86|Sailor Moon=86|Totoro=86|Ryomen Sukuna=85|Nezuko Kamado=85|Killua Zoldyck=85|Ichigo Kurosaki=85|Sung Jinwoo=85|Doraemon=85|Ash Ketchum=84=Sacha====|Izuku Midoriya=84|Yuji Itadori=84|Piccolo=84|Sanji=84|Mewtwo=84===Mewtu==|Charizard=83=Dracaufeu==Glurak==|Frieza=82=Freezer=Freezer=Freezer=Freezer=Freeza|Katsuki Bakugo=82|Gon Freecss=82|Anya Forger=82|Shoto Todoroki=81|Zenitsu Agatsuma=80|Tony Tony Chopper=80|Frieren=80|Inosuke Hashibira=79|Conan Edogawa=78|Shoyo Hinata=78|Yoichi Isagi=76|Nami=76|Loid Forger=75|Yugi Muto=74|Chihiro=72|No-Face=68=Sans-Visage=Sin Cara=Ohngesicht=Senza Volto=Sem Rosto'},
 {id:'heroes',n:'Superheroes',it:'Spider-Man=97|Batman=97|Superman=96|Iron Man=95|Wonder Woman=92|Thor=91|Captain America=90|Hulk=90|Wolverine=89|Scarlet Witch=88|Doctor Strange=88|Black Panther=87|Miles Morales=86|Jean Grey=86|Captain Marvel=86|Silver Surfer=85|The Flash=85|Professor X=84|Storm=82|Martian Manhunter=82|Black Widow=82|Vision=82|Green Lantern=80|Mr. Incredible=80|Spider-Gwen=80|Invisible Woman=80|Rocket Raccoon=79|Groot=78|Supergirl=78|Mister Fantastic=78|Ladybug=78|Daredevil=78|Nightwing=77|Star-Lord=77|Aquaman=76|Human Torch=76|Elastigirl=76|The Thing=75|Shazam=74|Cyclops=74|Batgirl=72|Green Arrow=72|Ms. Marvel=72|Ant-Man=70|Falcon=70|Cyborg=70|Hawkeye=68|Robin=62'},
 {id:'gamechars',n:'Video game characters',it:'Mario=99|Pikachu=95|Sonic=94|Link=93|Steve=92|Kirby=88|Luigi=88|Bowser=88|Pac-Man=87|Zelda=86|Donkey Kong=86|Cloud Strife=86|Yoshi=85|Princess Peach=84=Princesse Peach=Princesa Peach=Prinzessin Peach=Principessa Peach=Princesa Peach|Creeper=84|Crash Bandicoot=84|Shadow the Hedgehog=83|Ganondorf=82|Samus Aran=82|Tails=82|Sora=82|Mega Man=80|Knuckles=80|Ryu=80|Chun-Li=79|Meta Knight=78|Dr. Eggman=78|Spyro=78|Sans=78|Enderman=76|Freddy Fazbear=76|Eevee=76=Évoli==Evoli==|Tom Nook=75|Rosalina=74=Harmonie=Estela==Rosalinda=|Rayman=74|Cuphead=74|Wario=72|Jonesy=72|Isabelle=72=Marie=Canela=Melinda=Fuffi=|Snorlax=72=Ronflex==Relaxo==|Toad=70|King Dedede=70|Sackboy=70|Peely=70|Jigglypuff=70=Rondoudou==Pummeluff==|Amy Rose=68|Waluigi=65|Roblox Noob=40'},
 {id:'cartoons',n:'Cartoon characters',it:'SpongeBob=96=Bob l\'éponge=Bob Esponja===Bob Esponja|Mickey Mouse=95=Mickey==Micky Maus=Topolino=Mickey|Homer Simpson=94|Bugs Bunny=93|Tom and Jerry=90=Tom et Jerry=Tom y Jerry=Tom und Jerry=Tom e Jerry=Tom e Jerry|Scooby-Doo=88|Patrick Star=86=Patrick Étoile=Patricio Estrella==Patrick Stella=Patrick Estrela|Bart Simpson=86|Donald Duck=84=Donald=Pato Donald==Paperino=Pato Donald|Snoopy=84|Aang=84|Winnie the Pooh=82=Winnie l\'ourson==Winnie Puuh==Ursinho Pooh|Scrooge McDuck=82=Picsou=Tío Gilito=Dagobert Duck=Zio Paperone=Tio Patinhas|Garfield=82|Perry the Platypus=82=Perry l\'ornithorynque=Perry el ornitorrinco=Perry das Schnabeltier=Perry l\'ornitorinco=Perry, o Ornitorrinco|Goofy=80=Dingo===Pippo=Pateta|Minnie Mouse=80=Minnie==Minnie Maus=Minni=Minnie|Squidward=80=Carlo Tentacule=Calamardo=Thaddäus=Squiddi=Lula Molusco|Ladybug=80|Tintin=80|Lisa Simpson=78|Bluey=78|Ben 10=78|Cat Noir=76=Chat Noir===Chat Noir=|Pink Panther=76=Panthère rose=Pantera Rosa=Rosaroter Panther=Pantera Rosa=Pantera Cor-de-Rosa|Tweety=74=Titi=Piolín==Titti=Piu-Piu|Shaggy=74=Sammy====Salsicha|Gumball=74|Papa Smurf=72=Grand Schtroumpf=Papá Pitufo=Papa Schlumpf=Grande Puffo=Papai Smurf|Popeye=72|Dr. Doofenshmirtz=72|Mabel Pines=72|Daffy Duck=70==Pato Lucas===Patolino|Charlie Brown=70|Pluto=68|Road Runner=68=Bip Bip=Correcaminos==Beep Beep=Papa-Léguas|Sylvester=66=Grosminet=Silvestre==Gatto Silvestro=Frajola|Smurfette=66=Schtroumpfette=Pitufina=Schlumpfine=Puffetta=|Snowy=64=Milou=Milú=Struppi=Milù=Milu|Fred Flintstone=64=Fred Pierrafeu=Pedro Picapiedra=Fred Feuerstein==|Taz=64|Plankton=62|Woody Woodpecker=62==El Pájaro Loco==Picchiarello=Pica-Pau|Hello Kitty=62|Oggy=60|Dora the Explorer=50=Dora l\'exploratrice=Dora la exploradora=Dora=Dora l\'esploratrice=Dora, a Aventureira|Peppa Pig=45|Bob the Builder=42=Bob le bricoleur=Bob el constructor=Bob der Baumeister=Bob aggiustatutto=Bob, o Construtor'},
 {id:'movies',n:'Movie characters',it:'Darth Vader=96=Dark Vador===Darth Fener=|Harry Potter=94|Gandalf=93|Yoda=92|Indiana Jones=90|James Bond=89|Hermione Granger=88|Dumbledore=88|Shrek=88|Simba=88|Buzz Lightyear=88=Buzz l\'Éclair====|Jack Sparrow=88|Luke Skywalker=88|Han Solo=86|Woody=86|Elsa=86|Godzilla=86|Severus Snape=84=Severus Rogue===Severus Piton=Severo Snape|Princess Leia=84=Princesse Leia=Princesa Leia=Prinzessin Leia=Principessa Leia=Princesa Leia|Aragorn=84|Optimus Prime=84|Stitch=84|Lightning McQueen=84=Flash McQueen=Rayo McQueen==Saetta McQueen=Relâmpago McQueen|Toothless=84=Krokmou=Chimuelo=Ohnezahn=Sdentato=Banguela|Marty McFly=82|Voldemort=82|Grogu=82|Frodo=82=Frodon====|Genie=82=Le Génie=Genio=Dschinni=Genio=Gênio|Chewbacca=80|Hagrid=80|E.T.=80|King Kong=80|Olaf=80|Moana=80=Vaiana=Vaiana=Vaiana=Vaiana=|Puss in Boots=80=Le Chat Potté=El Gato con Botas=Der gestiefelte Kater=Il Gatto con gli Stivali=Gato de Botas|Po=80|Willy Wonka=78|Mike Wazowski=78=Bob Razowski==Mike Glotzkowski==|Minions=78|Donkey=76=L\'Âne=Burro=Esel=Ciuchino=Burro|Nemo=76|Dory=74===Dorie==|Gollum=72|Paddington=72|Cinderella=72=Cendrillon=Cenicienta==Cenerentola=Cinderela|Snow White=70=Blanche-Neige=Blancanieves=Schneewittchen=Biancaneve=Branca de Neve|Jar Jar Binks=30'},
 {id:'history',n:'Historical figures',it:'Albert Einstein=98|Leonardo da Vinci=97=Léonard de Vinci====|Isaac Newton=96|Marie Curie=94|William Shakespeare=92|Galileo Galilei=91=Galilée====Galileu Galilei|Charles Darwin=91|Neil Armstrong=90|Louis Pasteur=90|Nikola Tesla=89|Nicolaus Copernicus=89=Nicolas Copernic=Nicolás Copérnico=Nikolaus Kopernikus=Niccolò Copernico=Nicolau Copérnico|Archimedes=89=Archimède=Arquímedes==Archimede=Arquimedes|Michelangelo=88=Michel-Ange=Miguel Ángel===Miguel Ângelo|The Wright brothers=88=Les frères Wright=Los hermanos Wright=Die Gebrüder Wright=I fratelli Wright=Os irmãos Wright|Stephen Hawking=88|Alexander Fleming=88|Alan Turing=87|Vincent van Gogh=86|Johannes Kepler=86|Michael Faraday=86|Johannes Gutenberg=85|Thomas Edison=85|Pablo Picasso=85|Alexander Graham Bell=85|Rembrandt=85|Yuri Gagarin=84=Youri Gagarine==Juri Gagarin=Jurij Gagarin=Iuri Gagarin|Dmitri Mendeleev=84=Dmitri Mendeleïev=Dmitri Mendeléiev=Dmitri Mendelejew=Dmitrij Mendeleev=Dmitri Mendeleiev|Jane Austen=84|Charles Dickens=84|Claude Monet=84|Al-Khwarizmi=84=Al-Khwârizmî=Al-Juarismi=Al-Chwarizmi==|Walt Disney=83|Louis Braille=83|Frida Kahlo=82|Ada Lovelace=82|Florence Nightingale=82|Miguel de Cervantes=82|Dante Alighieri=82|Rosalind Franklin=82|Jules Verne=82|Avicenna=82=Avicenne=Avicena===Avicena|Grace Hopper=81|Victor Hugo=80|Hokusai=80|Katherine Johnson=80|Marco Polo=78|Amelia Earhart=78|Ibn Battuta=78=Ibn Battûta===='},
 {id:'zoo',n:'Animals for a zoo',it:'Giant panda=97=Panda géant=Panda gigante=Großer Panda=Panda gigante=Panda-gigante|Elephant=94=Éléphant=Elefante=Elefant=Elefante=Elefante|Tiger=93=Tigre=Tigre=Tiger=Tigre=Tigre|Lion=92=Lion=León=Löwe=Leone=Leão|Polar bear=92=Ours polaire=Oso polar=Eisbär=Orso polare=Urso-polar|Giraffe=91=Girafe=Jirafa=Giraffe=Giraffa=Girafa|Penguin=91=Manchot=Pingüino=Pinguin=Pinguino=Pinguim|Dolphin=90=Dauphin=Delfín=Delfin=Delfino=Golfinho|Red panda=90=Panda roux=Panda rojo=Roter Panda=Panda rosso=Panda-vermelho|Koala=89=Koala=Koala=Koala=Koala=Coala|Gorilla=88=Gorille=Gorila=Gorilla=Gorilla=Gorila|Sea otter=88=Loutre de mer=Nutria marina=Seeotter=Lontra marina=Lontra-marinha|Snow leopard=88=Léopard des neiges=Leopardo de las nieves=Schneeleopard=Leopardo delle nevi=Leopardo-das-neves|Cheetah=87=Guépard=Guepardo=Gepard=Ghepardo=Guepardo|Kangaroo=86=Kangourou=Canguro=Känguru=Canguro=Canguru|Orca=86=Orque=Orca=Orca=Orca=Orca|Capybara=85=Capybara=Capibara=Wasserschwein=Capibara=Capivara|Chimpanzee=84=Chimpanzé=Chimpancé=Schimpanse=Scimpanzé=Chimpanzé|Orangutan=84=Orang-outan=Orangután=Orang-Utan=Orango=Orangotango|Shark=84=Requin=Tiburón=Hai=Squalo=Tubarão|Sloth=83=Paresseux=Perezoso=Faultier=Bradipo=Preguiça|Meerkat=82=Suricate=Suricata=Erdmännchen=Suricato=Suricato|Rhino=82=Rhinocéros=Rinoceronte=Nashorn=Rinoceronte=Rinoceronte|Grizzly bear=82=Grizzly=Oso grizzly=Grizzlybär=Orso grizzly=Urso-pardo|Hippo=80=Hippopotame=Hipopótamo=Nilpferd=Ippopotamo=Hipopótamo|Zebra=80=Zèbre=Cebra=Zebra=Zebra=Zebra|Wolf=80=Loup=Lobo=Wolf=Lupo=Lobo|Arctic fox=80=Renard polaire=Zorro ártico=Polarfuchs=Volpe artica=Raposa-do-ártico|Flamingo=78=Flamant rose=Flamenco=Flamingo=Fenicottero=Flamingo|Komodo dragon=78=Dragon de Komodo=Dragón de Komodo=Komodowaran=Drago di Komodo=Dragão-de-komodo|Owl=78=Hibou=Búho=Eule=Gufo=Coruja|Crocodile=76=Crocodile=Cocodrilo=Krokodil=Coccodrillo=Crocodilo|Seal=76=Phoque=Foca=Robbe=Foca=Foca|Parrot=74=Perroquet=Loro=Papagei=Pappagallo=Papagaio|Octopus=74=Pieuvre=Pulpo=Krake=Polpo=Polvo|Llama=74=Lama=Llama=Lama=Lama=Lhama|Hedgehog=72=Hérisson=Erizo=Igel=Riccio=Ouriço-cacheiro|Peacock=72=Paon=Pavo real=Pfau=Pavone=Pavão|Giant tortoise=70=Tortue géante=Tortuga gigante=Riesenschildkröte=Tartaruga gigante=Tartaruga-gigante|Jellyfish=66=Méduse=Medusa=Qualle=Medusa=Água-viva|Camel=66=Chameau=Camello=Kamel=Cammello=Camelo|Ostrich=64=Autruche=Avestruz=Strauß=Struzzo=Avestruz|Tarantula=42=Mygale=Tarántula=Vogelspinne=Tarantola=Tarântula|Goldfish=30=Poisson rouge=Pez dorado=Goldfisch=Pesce rosso=Peixe-dourado|Snail=25=Escargot=Caracol=Schnecke=Chiocciola=Caracol|Earthworm=20=Ver de terre=Lombriz=Regenwurm=Lombrico=Minhoca|Pigeon=18=Pigeon=Paloma=Taube=Piccione=Pombo|Cockroach=15=Cafard=Cucaracha=Kakerlake=Scarafaggio=Barata'},
 {id:'dinner',n:'Foods for a dinner',it:'Pizza=95=Pizza=Pizza=Pizza=Pizza=Pizza|Chocolate cake=93=Gâteau au chocolat=Tarta de chocolate=Schokoladenkuchen=Torta al cioccolato=Bolo de chocolate|Lasagne=92=Lasagnes=Lasaña=Lasagne=Lasagne=Lasanha|Ice cream=91=Glace=Helado=Eis=Gelato=Sorvete|Burger=89=Burger=Hamburguesa=Burger=Hamburger=Hambúrguer|French fries=88=Frites=Patatas fritas=Pommes=Patatine fritte=Batata frita|Steak=88=Steak=Bistec=Steak=Bistecca=Bife|Spaghetti bolognese=87=Spaghetti bolognaise=Espaguetis a la boloñesa=Spaghetti Bolognese=Spaghetti alla bolognese=Espaguete à bolonhesa|Tiramisu=87=Tiramisu=Tiramisú=Tiramisu=Tiramisù=Tiramisù|Roast chicken=86=Poulet rôti=Pollo asado=Brathähnchen=Pollo arrosto=Frango assado|Fried chicken=86=Poulet frit=Pollo frito=Frittiertes Hähnchen=Pollo fritto=Frango frito|Sushi=85=Sushi=Sushi=Sushi=Sushi=Sushi|Cheesecake=85=Cheesecake=Tarta de queso=Käsekuchen=Cheesecake=Cheesecake|Tacos=84=Tacos=Tacos=Tacos=Tacos=Tacos|Brownies=84=Brownies=Brownies=Brownies=Brownie=Brownie|Ramen=83=Ramen=Ramen=Ramen=Ramen=Lámen|Chocolate mousse=83=Mousse au chocolat=Mousse de chocolate=Mousse au Chocolat=Mousse al cioccolato=Mousse de chocolate|Paella=82=Paella=Paella=Paella=Paella=Paella|Crêpes=82=Crêpes=Crepes=Crêpes=Crêpes=Crepes|Churros=82=Churros=Churros=Churros=Churros=Churros|Mac and cheese=81=Macaroni au fromage=Macarrones con queso=Käsemakkaroni=Maccheroni al formaggio=Macarrão com queijo|Apple pie=81=Tarte aux pommes=Tarta de manzana=Apfelkuchen=Torta di mele=Torta de maçã|Garlic bread=80=Pain à l\'ail=Pan de ajo=Knoblauchbrot=Pane all\'aglio=Pão de alho|Chicken curry=80=Curry de poulet=Pollo al curry=Hähnchen-Curry=Pollo al curry=Frango ao curry|Dumplings=80=Raviolis chinois=Empanadillas chinas=Dumplings=Ravioli cinesi=Guioza|Kebab=80=Kebab=Kebab=Döner=Kebab=Kebab|Burrito=79=Burrito=Burrito=Burrito=Burrito=Burrito|Waffles=79=Gaufres=Gofres=Waffeln=Waffle=Waffles|Meatballs=79=Boulettes de viande=Albóndigas=Fleischbällchen=Polpette=Almôndegas|Risotto=78=Risotto=Risotto=Risotto=Risotto=Risoto|Cheese fondue=77=Fondue au fromage=Fondue de queso=Käsefondue=Fonduta di formaggio=Fondue de queijo|Mashed potatoes=76=Purée=Puré de patatas=Kartoffelpüree=Purè di patate=Purê de batata|Fish and chips=76=Fish and chips=Fish and chips=Fish and Chips=Fish and chips=Fish and chips|Couscous=74=Couscous=Cuscús=Couscous=Cuscus=Cuscuz marroquino|Grilled salmon=74=Saumon grillé=Salmón a la plancha=Gegrillter Lachs=Salmone alla griglia=Salmão grelhado|Nachos=74=Nachos=Nachos=Nachos=Nachos=Nachos|Hot dog=70=Hot-dog=Perrito caliente=Hotdog=Hot dog=Cachorro-quente|Caesar salad=66=Salade César=Ensalada César=Caesar Salad=Insalata Caesar=Salada Caesar|Fruit salad=58=Salade de fruits=Ensalada de frutas=Obstsalat=Macedonia=Salada de frutas|Tomato soup=55=Soupe à la tomate=Sopa de tomate=Tomatensuppe=Zuppa di pomodoro=Sopa de tomate|Green salad=45=Salade verte=Ensalada verde=Grüner Salat=Insalata verde=Salada verde|Steamed broccoli=38=Brocolis vapeur=Brócoli al vapor=Gedünsteter Brokkoli=Broccoli al vapore=Brócolis no vapor|Spinach=35=Épinards=Espinacas=Spinat=Spinaci=Espinafre|Anchovies=32=Anchois=Anchoas=Sardellen=Acciughe=Anchovas|Rice cakes=25=Galettes de riz=Tortitas de arroz=Reiswaffeln=Gallette di riso=Bolacha de arroz|Boiled cabbage=22=Chou bouilli=Col hervida=Gekochter Kohl=Cavolo bollito=Repolho cozido|Liver and onions=20=Foie aux oignons=Hígado encebollado=Leber mit Zwiebeln=Fegato alla veneziana=Fígado acebolado|Brussels sprouts=18=Choux de Bruxelles=Coles de Bruselas=Rosenkohl=Cavoletti di Bruxelles=Couve-de-bruxelas'},
 {id:'inventions',n:'Inventions',it:'Wheel=98=Roue=Rueda=Rad=Ruota=Roda|Internet=97=Internet=Internet=Internet=Internet=Internet|Printing press=96=Imprimerie=Imprenta=Buchdruck=Macchina da stampa=Prensa tipográfica|Vaccines=96=Vaccins=Vacunas=Impfstoffe=Vaccini=Vacinas|Light bulb=95=Ampoule=Bombilla=Glühbirne=Lampadina=Lâmpada|Penicillin=95=Pénicilline=Penicilina=Penicillin=Penicillina=Penicilina|Computer=95=Ordinateur=Ordenador=Computer=Computer=Computador|Smartphone=93=Smartphone=Smartphone=Smartphone=Smartphone=Smartphone|Telephone=92=Téléphone=Teléfono=Telefon=Telefono=Telefone|Plane=91=Avion=Avión=Flugzeug=Aereo=Avião|Paper=90=Papier=Papel=Papier=Carta=Papel|Fridge=90=Réfrigérateur=Frigorífico=Kühlschrank=Frigorifero=Frigorífico|Steam engine=89=Machine à vapeur=Máquina de vapor=Dampfmaschine=Macchina a vapore=Máquina a vapor|X-rays=88=Rayons X=Rayos X=Röntgenstrahlen=Raggi X=Raios X|Television=88=Télévision=Televisión=Fernseher=Televisione=Televisão|Washing machine=86=Lave-linge=Lavadora=Waschmaschine=Lavatrice=Máquina de lavar roupa|Satellite=86=Satellite=Satélite=Satellit=Satellite=Satélite|Clock=85=Horloge=Reloj=Uhr=Orologio=Relógio|Radio=85=Radio=Radio=Radio=Radio=Rádio|Battery=85=Pile=Pila=Batterie=Pila=Pilha|GPS=84=GPS=GPS=GPS=GPS=GPS|Camera=84=Appareil photo=Cámara de fotos=Kamera=Macchina fotografica=Máquina fotográfica|Compass=83=Boussole=Brújula=Kompass=Bussola=Bússola|Microscope=83=Microscope=Microscopio=Mikroskop=Microscopio=Microscópio|Telescope=82=Télescope=Telescopio=Teleskop=Telescopio=Telescópio|Glasses=82=Lunettes=Gafas=Brille=Occhiali=Óculos|Air conditioning=80=Climatisation=Aire acondicionado=Klimaanlage=Aria condizionata=Ar condicionado|Video game console=79=Console de jeux=Videoconsola=Spielkonsole=Console per videogiochi=Consola de jogos|Calculator=78=Calculatrice=Calculadora=Taschenrechner=Calcolatrice=Calculadora|Elevator=78=Ascenseur=Ascensor=Aufzug=Ascensore=Elevador|Microwave oven=78=Four à micro-ondes=Microondas=Mikrowelle=Forno a microonde=Micro-ondas|Dishwasher=76=Lave-vaisselle=Lavavajillas=Geschirrspüler=Lavastoviglie=Máquina de lavar loiça|Pencil=76=Crayon=Lápiz=Bleistift=Matita=Lápis|Vacuum cleaner=75=Aspirateur=Aspiradora=Staubsauger=Aspirapolvere=Aspirador|Headphones=74=Casque audio=Auriculares=Kopfhörer=Cuffie=Auscultadores|Thermometer=74=Thermomètre=Termómetro=Thermometer=Termometro=Termómetro|Matches=72=Allumettes=Cerillas=Streichhölzer=Fiammiferi=Fósforos|Zipper=70=Fermeture éclair=Cremallera=Reißverschluss=Cerniera lampo=Fecho éclair|Umbrella=70=Parapluie=Paraguas=Regenschirm=Ombrello=Guarda-chuva|Sewing machine=70=Machine à coudre=Máquina de coser=Nähmaschine=Macchina da cucire=Máquina de costura|Toaster=68=Grille-pain=Tostadora=Toaster=Tostapane=Torradeira|Remote control=60=Télécommande=Mando a distancia=Fernbedienung=Telecomando=Comando|Alarm clock=58=Réveil=Despertador=Wecker=Sveglia=Despertador|Escalator=55=Escalator=Escalera mecánica=Rolltreppe=Scala mobile=Escada rolante|Sticky notes=50=Notes adhésives=Notas adhesivas=Haftnotizen=Foglietti adesivi=Notas autocolantes|Bubble wrap=40=Papier bulle=Plástico de burbujas=Luftpolsterfolie=Pluriball=Plástico-bolha|Selfie stick=25=Perche à selfie=Palo selfie=Selfie-Stick=Bastone per selfie=Bastão de selfie|Fidget spinner=20=Hand spinner=Fidget spinner=Fidget Spinner=Fidget spinner=Fidget spinner'},
 {id:'trip',n:'Vehicles for a long trip',it:'Camper van=97=Camping-car=Autocaravana=Wohnmobil=Camper=Autocaravana|Private jet=95=Jet privé=Jet privado=Privatjet=Jet privato=Jato privado|Cruise ship=93=Paquebot de croisière=Crucero=Kreuzfahrtschiff=Nave da crociera=Navio de cruzeiro|Yacht=92=Yacht=Yate=Jacht=Yacht=Iate|High-speed train=91=Train à grande vitesse=Tren de alta velocidad=Hochgeschwindigkeitszug=Treno ad alta velocità=Comboio de alta velocidade|Passenger plane=90=Avion de ligne=Avión de pasajeros=Passagierflugzeug=Aereo di linea=Avião de passageiros|Convertible=89=Cabriolet=Descapotable=Cabrio=Decappottabile=Descapotável|Sports car=88=Voiture de sport=Deportivo=Sportwagen=Auto sportiva=Carro desportivo|SUV=88=SUV=SUV=SUV=SUV=SUV|Electric car=87=Voiture électrique=Coche eléctrico=Elektroauto=Auto elettrica=Carro elétrico|Night train=86=Train de nuit=Tren nocturno=Nachtzug=Treno notturno=Comboio noturno|Off-roader=86=4x4=Todoterreno=Geländewagen=Fuoristrada=Todo-o-terreno|Minivan=84=Monospace=Monovolumen=Großraumlimousine=Monovolume=Monovolume|Limousine=83=Limousine=Limusina=Stretchlimousine=Limousine=Limusina|Tour bus=82=Autocar=Autocar=Reisebus=Pullman=Autocarro|Helicopter=81=Hélicoptère=Helicóptero=Hubschrauber=Elicottero=Helicóptero|Sailboat=80=Voilier=Velero=Segelboot=Barca a vela=Veleiro|Pickup truck=80=Pick-up=Pick-up=Pick-up=Pick-up=Pick-up|Motorbike=79=Moto=Moto=Motorrad=Moto=Mota|Family car=78=Voiture familiale=Coche familiar=Familienauto=Auto familiare=Carro familiar|Seaplane=78=Hydravion=Hidroavión=Wasserflugzeug=Idrovolante=Hidroavião|Vintage car=76=Voiture de collection=Coche clásico=Oldtimer=Auto storica=Carro clássico|Houseboat=75=Péniche aménagée=Casa flotante=Hausboot=Casa galleggiante=Casa flutuante|Airship=74=Dirigeable=Dirigible=Luftschiff=Dirigibile=Dirigível|Ferry=72=Ferry=Ferry=Fähre=Traghetto=Ferry|Taxi=70=Taxi=Taxi=Taxi=Taxi=Táxi|Space rocket=65=Fusée=Cohete=Rakete=Razzo=Foguetão|Hot-air balloon=62=Montgolfière=Globo aerostático=Heißluftballon=Mongolfiera=Balão de ar quente|Submarine=60=Sous-marin=Submarino=U-Boot=Sottomarino=Submarino|Moped=58=Cyclomoteur=Ciclomotor=Moped=Motorino=Ciclomotor|Bicycle=55=Vélo=Bicicleta=Fahrrad=Bicicletta=Bicicleta|Monster truck=52=Monster truck=Monster truck=Monstertruck=Monster truck=Monster truck|Horse-drawn carriage=50=Calèche=Carruaje=Pferdekutsche=Carrozza=Carruagem|Tandem bike=48=Tandem=Tándem=Tandem=Tandem=Tandem|Canoe=46=Canoë=Canoa=Kanu=Canoa=Canoa|Snowmobile=45=Motoneige=Moto de nieve=Schneemobil=Motoslitta=Mota de neve|Ice cream truck=44=Camion de glaces=Furgoneta de helados=Eiswagen=Furgone dei gelati=Carrinha de gelados|Electric scooter=42=Trottinette électrique=Patinete eléctrico=E-Scooter=Monopattino elettrico=Trotinete elétrica|Rowboat=40=Barque=Bote de remos=Ruderboot=Barca a remi=Barco a remos|Tractor=35=Tracteur=Tractor=Traktor=Trattore=Trator|Pedal boat=30=Pédalo=Hidropedal=Tretboot=Pedalò=Gaivota|Skateboard=25=Skateboard=Monopatín=Skateboard=Skateboard=Skate|Kick scooter=24=Trottinette=Patinete=Tretroller=Monopattino=Trotinete|Roller skates=22=Patins à roulettes=Patines=Rollschuhe=Pattini a rotelle=Patins|Garbage truck=18=Camion poubelle=Camión de la basura=Müllauto=Camion della spazzatura=Camião do lixo|Unicycle=15=Monocycle=Monociclo=Einrad=Monociclo=Monociclo|Shopping cart=12=Chariot de supermarché=Carrito de la compra=Einkaufswagen=Carrello della spesa=Carrinho de compras|Wheelbarrow=10=Brouette=Carretilla=Schubkarre=Carriola=Carrinho de mão'},
 {id:'zombie',n:'Zombie apocalypse survival team',it:'Survival expert=97=Expert en survie=Experto en supervivencia=Überlebensexperte=Esperto di sopravvivenza=Perito em sobrevivência|Combat medic=95=Infirmier de combat=Médico de combate=Kampfsanitäter=Medico da campo=Médico de combate|Army ranger=94=Soldat d\'élite=Soldado de élite=Elitesoldat=Soldato d\'élite=Soldado de elite|Doctor=92=Médecin=Médico=Arzt=Medico=Médico|Farmer=89=Agriculteur=Agricultor=Bauer=Agricoltore=Fazendeiro|Mechanic=88=Mécanicien=Mecánico=Mechaniker=Meccanico=Mecânico|Nurse=87=Infirmier=Enfermero=Krankenpfleger=Infermiere=Enfermeiro|Firefighter=86=Pompier=Bombero=Feuerwehrmann=Vigile del fuoco=Bombeiro|Engineer=85=Ingénieur=Ingeniero=Ingenieur=Ingegnere=Engenheiro|Martial artist=83=Expert en arts martiaux=Artista marcial=Kampfkünstler=Artista marziale=Artista marcial|Archer=82=Archer=Arquero=Bogenschütze=Arciere=Arqueiro|Police officer=82=Policier=Policía=Polizist=Poliziotto=Policial|Electrician=81=Électricien=Electricista=Elektriker=Elettricista=Eletricista|Pilot=80=Pilote=Piloto=Pilot=Pilota=Piloto|Pharmacist=80=Pharmacien=Farmacéutico=Apotheker=Farmacista=Farmacêutico|Park ranger=80=Garde forestier=Guardabosques=Förster=Guardia forestale=Guarda-florestal|Scientist=79=Scientifique=Científico=Wissenschaftler=Scienziato=Cientista|Parkour athlete=79=Adepte du parkour=Practicante de parkour=Parkour-Läufer=Atleta di parkour=Praticante de parkour|Chef=78=Cuisinier=Cocinero=Koch=Cuoco=Cozinheiro|Carpenter=78=Charpentier=Carpintero=Schreiner=Falegname=Carpinteiro|Marathon runner=78=Marathonien=Maratonista=Marathonläufer=Maratoneta=Maratonista|Bodyguard=77=Garde du corps=Guardaespaldas=Leibwächter=Guardia del corpo=Guarda-costas|Mountain guide=75=Guide de montagne=Guía de montaña=Bergführer=Guida alpina=Guia de montanha|Construction worker=74=Ouvrier du bâtiment=Albañil=Bauarbeiter=Muratore=Pedreiro|Lifeguard=73=Maître-nageur=Socorrista=Rettungsschwimmer=Bagnino=Salva-vidas|Veterinarian=72=Vétérinaire=Veterinario=Tierarzt=Veterinario=Veterinário|Dog trainer=72=Dresseur de chiens=Adiestrador de perros=Hundetrainer=Addestratore di cani=Adestrador de cães|Fisherman=72=Pêcheur=Pescador=Fischer=Pescatore=Pescador|Truck driver=70=Routier=Camionero=Lkw-Fahrer=Camionista=Caminhoneiro|Locksmith=70=Serrurier=Cerrajero=Schlosser=Fabbro=Chaveiro|Rock climber=70=Grimpeur=Escalador=Kletterer=Scalatore=Escalador|Botanist=66=Botaniste=Botánico=Botaniker=Botanico=Botânico|IT technician=64=Informaticien=Informático=IT-Techniker=Tecnico informatico=Técnico de TI|Plumber=64=Plombier=Fontanero=Klempner=Idraulico=Encanador|Psychologist=60=Psychologue=Psicólogo=Psychologe=Psicologo=Psicólogo|Teacher=60=Professeur=Profesor=Lehrer=Insegnante=Professor|Beekeeper=55=Apiculteur=Apicultor=Imker=Apicoltore=Apicultor|Grandma=50=Grand-mère=Abuela=Oma=Nonna=Avó|Librarian=45=Bibliothécaire=Bibliotecario=Bibliothekar=Bibliotecario=Bibliotecário|Pro gamer=40=Joueur pro=Gamer profesional=Profi-Gamer=Gamer professionista=Gamer profissional|Accountant=35=Comptable=Contable=Buchhalter=Contabile=Contador|Clown=28=Clown=Payaso=Clown=Pagliaccio=Palhaço|Fashion blogger=22=Blogueur mode=Bloguero de moda=Modeblogger=Fashion blogger=Blogueiro de moda|Influencer=20=Influenceur=Influencer=Influencer=Influencer=Influenciador|Professional napper=18=Champion de la sieste=Experto en siestas=Mittagsschlaf-Profi=Re del pisolino=Rei da soneca|Couch potato=17=Pantouflard=Adicto al sofá=Stubenhocker=Pantofolaio=Viciado em sofá|Mime=16=Mime=Mimo=Pantomime=Mimo=Mímico|Toddler=15=Tout-petit=Niño pequeño=Kleinkind=Bambino piccolo=Criança pequena'}
];
const LANGI = { en: 0, fr: 1, es: 2, de: 3, it: 4, pt: 5 };
const CAT = CATS.map(c => ({ id: c.id, n: c.n, items: c.it.split('|').map(x => { const f = x.split('='); return { n: f[0], r: +f[1], tr: f.length > 2 ? f.slice(2) : null }; }) }));
const CAT_BY = new Map(CAT.map(c => [c.id, c]));
const itemName = (cid, k) => {
  if (typeof k === 'string') return k;
  const c = CAT_BY.get(cid), it = c && c.items[k];
  if (!it) return '?';
  const li = LANGI[lang()] || 0;
  return li && it.tr && it.tr[li - 1] ? it.tr[li - 1] : it.n;
};
const itemRating = (cid, k) => { const c = CAT_BY.get(cid), it = c && typeof k === 'number' ? c.items[k] : null; return it ? it.r : null; };

const DM = 20, DK = 5;
const drRand = seed => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const POOLS = new Map();
function drPool(o) {
  if (o.cat === 'custom') return (o.list || []).map(n => ({ k: n, r: 40 + hashS(String(n).toLowerCase()) % 51 }));
  let p = POOLS.get(o.cat);
  if (!p) { const c = CAT_BY.get(o.cat); p = c ? c.items.map((x, k) => ({ k, r: x.r })) : []; POOLS.set(o.cat, p); }
  return p;
}
const LEVELS = ['easy', 'medium', 'hard', 'hardest'];

function drNew(o, rnd) {
  rnd = rnd || Math.random;
  const n = clamp(o.n | 0, 2, 4), D = DK * n, pool = drPool(o);
  if (pool.length < D) throw new Error('not enough names');
  const deck = shufR(pool, rnd).slice(0, D).map(x => ({ k: x.k, r: x.r }));
  const f = Math.floor(rnd() * n);
  const bots = [], nm = [];
  for (let s = 0; s < n; s++) { bots.push(o.bots && LEVELS.indexOf(o.bots[s]) >= 0 ? o.bots[s] : null); nm.push(String(o.names && o.names[s] || 'Player ' + (s + 1)).slice(0, 16)); }
  const tm = clamp(+o.tm || 0, 0, 60000);
  return {
    g: 'dr', v: 1,
    o: { n, cat: o.cat, ct: String(o.ct || '').slice(0, 30), list: o.cat === 'custom' ? (o.list || []).slice() : null, tm, stick: !!o.stick && !o.sealed, sealed: !!o.sealed, judge: o.judge || 'score', fast: !!o.fast },
    nm, bots, keys: (o.keys || []).slice(), vn: Object.assign({}, o.vn || {}),
    deck, D, dn: 0, P: nm.map(() => ({ m: DM, ro: [] })), op: (f + n - 1) % n, f,
    lot: null, ph: 'intro', t: o.fast ? 1 : 3600, last: null, ev: 0, J: null, bt: nm.map(() => -1), ver: 0
  };
}

function drOk(st) {
  if (!st || typeof st !== 'object' || st.g !== 'dr' || !st.o || !Array.isArray(st.deck) || !Array.isArray(st.P)) return false;
  const n = st.o.n;
  if (!(n >= 2 && n <= 4) || st.P.length !== n || st.deck.length !== DK * n || st.D !== DK * n) return false;
  if (!(st.dn >= 0 && st.dn <= st.D)) return false;
  let used = 0;
  for (const p of st.P) { if (!p || !(p.m >= 0 && p.m <= DM) || !Array.isArray(p.ro) || p.ro.length > DK) return false; used += p.ro.length; for (const x of p.ro) if (!x || !(x.c >= 0 && x.c < st.dn)) return false; }
  if (used > st.dn) return false;
  if (st.o.cat === 'custom' ? !Array.isArray(st.o.list) : !CAT_BY.has(st.o.cat)) return false;
  return Array.isArray(st.nm) && Array.isArray(st.bots) && Array.isArray(st.keys) && typeof st.ph === 'string';
}

function aiStats(st) {
  const seen = new Set();
  for (let i = 0; i < st.dn; i++) seen.add(st.deck[i].k);
  const U = [];
  for (const x of drPool(st.o)) if (!seen.has(x.k)) U.push(x.r);
  let mu = 0; for (const r of U) mu += r; mu /= Math.max(1, U.length);
  let vv = 0; for (const r of U) vv += (r - mu) * (r - mu);
  const sd = Math.max(4, Math.sqrt(vv / Math.max(1, U.length))), ref = mu - 0.35 * sd;
  let es = 0; for (const r of U) es += Math.max(0, r - ref); es /= Math.max(1, U.length);
  return { U, mu, sd, ref, es, R: st.D - st.dn };
}
const hv = (r, m, k, Mall, E, R, ref, es) => { if (k <= 0 || m <= 0) return 0; const sc = r - ref; if (sc <= 0) return 0; return Math.min(m, Math.max(Mall, m * E) * sc / (sc + R * es + 1e-9)); };
const moneyIn = st => { let M = 0; for (const p of st.P) if (p.ro.length < DK) M += p.m; return M; };
const seatsIn = st => { let E = 0; for (const p of st.P) if (p.ro.length < DK) E++; return E; };
function mostSlots(slots, op, n, not) {
  let b = -1;
  for (let j = 0; j < n; j++) { const q = (op + j) % n; if (q === not || slots[q] <= 0) continue; if (b < 0 || slots[q] > slots[b]) b = q; }
  return b;
}
function aiSimple(st, s, lv, A, rnd) {
  const p = st.P[s], k = DK - p.ro.length, r = st.deck[st.lot.c].r, n = st.o.n;
  if (lv === 'easy') {
    const r2 = r + (rnd() * 2 - 1) * 36, z = (r2 - A.mu) / A.sd;
    return { v: z < -0.2 ? 0 : clamp((z + 0.5) * 0.42, 0, 1) * p.m * (0.75 + rnd() * 0.6), stick: -1, shade: 1 };
  }
  if (lv === 'medium') {
    const r2 = r + (rnd() * 2 - 1) * 10;
    return { v: hv(r2, p.m, k, moneyIn(st), seatsIn(st), A.R, A.ref, A.es) * (0.8 + rnd() * 0.4), stick: -1, shade: 0.85 };
  }
  const v = hv(r, p.m, k, moneyIn(st), seatsIn(st), A.R, A.ref, A.es);
  return { v, stick: st.o.stick && r < A.ref ? mostSlots(st.P.map(q => DK - q.ro.length), s, n, s) : -1, shade: 0.8 };
}

const RB = new Float64Array(64), RI = new Int32Array(4), RV = new Int32Array(4);
function rollFast(money, slots, score, fut, from, n, U, stick) {
  let op = from, nu = U.length;
  for (let i = 0; i < nu; i++) RB[i] = U[i];
  for (let i = 0; i < fut.length; i++) {
    const r = fut[i], R = fut.length - i - 1;
    for (let j = 0; j < nu; j++) if (RB[j] === r) { RB[j] = RB[--nu]; break; }
    let mu = 0; for (let j = 0; j < nu; j++) mu += RB[j]; mu /= Math.max(1, nu);
    let vv = 0; for (let j = 0; j < nu; j++) vv += (RB[j] - mu) * (RB[j] - mu);
    const sd = Math.max(4, Math.sqrt(vv / Math.max(1, nu))), ref = mu - 0.35 * sd;
    let es = 0; for (let j = 0; j < nu; j++) if (RB[j] > ref) es += RB[j] - ref; es /= Math.max(1, nu);
    let E = 0, last = -1, Mall = 0, B = 0;
    for (let q = 0; q < n; q++) if (slots[q] > 0) { E++; last = q; Mall += money[q]; if (money[q] >= 1) B++; }
    if (!E) break;
    if (E === 1) { slots[last]--; score[last] += r; continue; }
    if (!B) { const u = mostSlots(slots, (op + 1) % n, n, -1); slots[u]--; score[u] += r; continue; }
    do { op = (op + 1) % n; } while (!(slots[op] > 0 && money[op] >= 1));
    if (stick && r < ref) { const t = mostSlots(slots, op, n, op); if (t >= 0) { slots[t]--; score[t] += r; continue; } }
    let left = 0;
    for (let q = 0; q < n; q++) { const ok = slots[q] > 0 && money[q] >= 1; RI[q] = ok ? 1 : 0; RV[q] = ok ? Math.floor(hv(r, money[q], slots[q], Mall, E, R, ref, es) + 1e-9) : 0; left += RI[q]; }
    let h = 0, hb = -1, t = op;
    while (true) {
      if (RI[t] && t !== hb) { if (RV[t] >= h + 1) { h++; hb = t; } else { RI[t] = 0; left--; } }
      if (left - (hb >= 0 ? 1 : 0) <= 0) break;
      t = (t + 1) % n;
    }
    if (hb < 0) { const u = mostSlots(slots, op, n, -1); slots[u]--; score[u] += r; continue; }
    money[hb] -= h; slots[hb]--; score[hb] += r;
  }
}
function hardestPlan(st, s, A, rnd) {
  const o = st.o, n = o.n, lot = st.lot, r = st.deck[lot.c].r, S = 160;
  const m0 = st.P.map(p => p.m), k0 = st.P.map(p => DK - p.ro.length), c0 = st.P.map(p => p.ro.reduce((a, x) => a + st.deck[x.c].r, 0));
  const R = Math.min(A.R, A.U.length), U = A.U, samp = [];
  for (let j = 0; j < S; j++) {
    const a = U.slice();
    for (let i = 0; i < R; i++) { const x = i + Math.floor(rnd() * (a.length - i)); const t = a[i]; a[i] = a[x]; a[x] = t; }
    samp.push(a.slice(0, R));
  }
  const scale = Math.max(8, 2 * A.sd);
  const M = new Array(n), K = new Array(n), C = new Array(n);
  const run = (j, win, price) => {
    for (let q = 0; q < n; q++) { M[q] = m0[q]; K[q] = k0[q]; C[q] = c0[q]; }
    M[win] -= price; K[win]--; C[win] += r;
    rollFast(M, K, C, samp[j], lot.op, n, U, o.stick);
    let b = -1e9; for (let q = 0; q < n; q++) if (q !== s && C[q] > b) b = C[q];
    return Math.tanh((C[s] - b) / scale);
  };
  const Mall = moneyIn(st), Ein = seatsIn(st);
  const V = m0.map((m, q) => q === s ? 0 : Math.floor(hv(r, m, k0[q], Mall, Ein, A.R, A.ref, A.es) + 1e-9));
  const unw = mostSlots(k0, lot.op, n, -1);
  const outs = [], seen = new Set();
  const add = (w, p, act) => { const k = w + ':' + p; if (seen.has(k) || w < 0) return; seen.add(k); outs.push({ w, p, act, u: 0 }); };
  const need = Math.max(1, lot.h + 1);
  if (o.sealed) {
    const bids = V.map((v, q) => q === s || !lot.inn[q] ? -1 : Math.min(m0[q], v >= 1 ? Math.max(1, Math.floor(v * 0.8)) : 0));
    for (let b = 0; b <= m0[s]; b++) {
      let w = -1, hb = 0;
      for (let j = 0; j < n; j++) { const q = (lot.op + j) % n; const x = q === s ? b : bids[q]; if (x > hb) { hb = x; w = q; } }
      if (w < 0) add(unw, 0, 0); else add(w, hb, b);
    }
  } else {
    const sim = x => {
      const inn = lot.inn.slice();
      let h = lot.h, hb = lot.hb, t = s, left = 0;
      for (let q = 0; q < n; q++) { if (inn[q] && q !== hb && m0[q] < h + 1) inn[q] = false; if (inn[q]) left++; }
      while (left - (hb >= 0 && inn[hb] ? 1 : 0) > 0) {
        if (inn[t] && t !== hb) { const v = Math.min(m0[t], t === s ? x : V[t]); if (v >= h + 1) { h++; hb = t; } else { inn[t] = false; left--; } }
        t = (t + 1) % n;
      }
      return hb < 0 ? [unw, 0] : [hb, h];
    };
    const pz = sim(-1); add(pz[0], pz[1], -1);
    for (let x = need; x <= m0[s]; x++) { const z = sim(x); add(z[0], z[1], x); }
    if (o.stick && s === lot.op && !lot.acted && lot.hb < 0) for (let t = 0; t < n; t++) if (t !== s && k0[t] > 0) add(t, 0, 'k' + t);
  }
  let best = outs[0];
  for (const z of outs) { let u = 0; for (let j = 0; j < S; j++) u += run(j, z.w, z.p); z.u = u / S; if (z.u > best.u + 1e-9) best = z; }
  return best;
}
function aiAct(st, s, lv, rnd, mem) {
  const lot = st.lot, o = st.o, p = st.P[s], key = st.dn + ':' + s + ':' + lv;
  if (lv === 'hardest') {
    const z = hardestPlan(st, s, aiStats(st), rnd);
    if (o.sealed) return z.act >= 1 ? { k: 'seal', b: z.act } : { k: 'pass' };
    if (typeof z.act === 'string') return { k: 'stick', to: +z.act.slice(1) };
    return z.act >= 0 ? { k: 'bid', b: Math.max(1, lot.h + 1) } : { k: 'pass' };
  }
  let d = mem && mem[key];
  if (!d) {
    const A = aiStats(st);
    d = aiSimple(st, s, lv, A, rnd);
    if (o.stick && lv !== 'hard') d.stick = d.v < 1 && rnd() < 0.5 ? mostSlots(st.P.map(q => DK - q.ro.length), Math.floor(rnd() * o.n), o.n, s) : -1;
    d.v = Math.floor(d.v + 1e-9);
    if (mem) { for (const x in mem) if (+x.split(':')[0] !== st.dn) delete mem[x]; mem[key] = d; }
  }
  if (o.sealed) {
    const b = Math.min(p.m, d.v >= 1 ? Math.max(1, Math.floor(d.v * d.shade)) : 0);
    return b >= 1 ? { k: 'seal', b } : { k: 'pass' };
  }
  if (s === lot.op && !lot.acted && lot.hb < 0 && o.stick && d.stick >= 0) return { k: 'stick', to: d.stick };
  const need = Math.max(1, lot.h + 1);
  if (need <= d.v && need <= p.m) {
    let b = need;
    if (lv === 'easy' && rnd() < 0.3) b = Math.min(p.m, need + 1 + Math.floor(rnd() * 4));
    else if (lv === 'medium' && rnd() < 0.15) b = Math.min(d.v, need + 1 + Math.floor(rnd() * 2));
    return { k: 'bid', b };
  }
  return { k: 'pass' };
}

function drScore(st) {
  const rows = st.P.map((p, s) => {
    const rs = p.ro.map(x => st.deck[x.c].r);
    return { s, tot: rs.reduce((a, b) => a + b, 0), best: rs.length ? Math.max(...rs) : 0, m: p.m };
  });
  const cmp = (a, b) => b.tot - a.tot || b.best - a.best || b.m - a.m;
  const top = rows.slice().sort(cmp)[0];
  return { rows, w: rows.filter(x => !cmp(x, top)).map(x => x.s) };
}

function drEngine(st, rnd) {
  rnd = rnd || Math.random;
  const o = st.o, n = o.n, P = st.P, mem = {};
  const bump = () => { st.ver = (st.ver | 0) + 1; };
  const T = ms => o.fast ? 1 : ms;
  const empty = s => DK - P[s].ro.length;
  const slotsArr = () => P.map(p => DK - p.ro.length);
  const unwanted = op => mostSlots(slotsArr(), ((op % n) + n) % n, n, -1);
  const phase = (ph, t) => { st.ph = ph; st.t = t; bump(); };
  function startLot() {
    st.lot = null;
    if (st.dn >= st.D) { phase('done', T(2600)); return; }
    const c = st.dn++;
    const E = []; for (let s = 0; s < n; s++) if (empty(s) > 0) E.push(s);
    const base = { c, op: -1, h: 0, hb: -1, inn: null, turn: -1, acted: 0, auto: -1, why: '', sb: null, lg: [] };
    if (E.length === 1) { st.lot = Object.assign(base, { op: E[0], auto: E[0], why: 'full' }); phase('reveal', T(1500)); return; }
    const B = E.filter(s => P[s].m >= 1);
    if (!B.length) { const u = unwanted(st.op + 1); st.lot = Object.assign(base, { op: u, auto: u, why: 'broke' }); phase('reveal', T(1500)); return; }
    let op = st.op; do { op = (op + 1) % n; } while (B.indexOf(op) < 0);
    st.op = op;
    const inn = []; for (let s = 0; s < n; s++) inn.push(B.indexOf(s) >= 0);
    st.lot = Object.assign(base, { op, inn, sb: o.sealed ? inn.map(() => null) : null });
    phase('reveal', T(1500));
  }
  function setTurn(s) { st.lot.turn = s; st.bt.fill(-1); phase('bid', o.tm ? T(o.tm) : -1); }
  function openBid() {
    const lot = st.lot;
    if (!lot) return startLot();
    if (lot.auto >= 0) return award(lot.auto, 0, lot.why === 'full' ? 'left' : 'broke');
    if (o.sealed) { lot.turn = -1; st.bt.fill(-1); phase('bid', o.tm ? T(Math.round(o.tm * 1.5)) : -1); return; }
    setTurn(lot.op);
  }
  function award(s, p, how) {
    const lot = st.lot;
    P[s].m -= p; P[s].ro.push({ c: lot.c, p, how });
    st.last = { c: lot.c, s, p, how, sb: lot.sb ? lot.sb.slice() : null, op: lot.op };
    lot.turn = -1; st.bt.fill(-1); st.ev++;
    phase('sold', T(how === 'left' || how === 'broke' ? 1600 : 2300));
    return true;
  }
  function advance(cur) {
    const lot = st.lot;
    for (let s = 0; s < n; s++) if (lot.inn[s] && s !== lot.hb && P[s].m < lot.h + 1) lot.inn[s] = false;
    let others = 0; for (let s = 0; s < n; s++) if (lot.inn[s] && s !== lot.hb) others++;
    if (lot.hb >= 0 && !others) return award(lot.hb, lot.h, 'bid');
    if (lot.hb < 0 && !others) return award(unwanted(lot.op), 0, 'nobody');
    let s = cur; do { s = (s + 1) % n; } while (!(lot.inn[s] && s !== lot.hb));
    setTurn(s); return true;
  }
  function resolveSealed() {
    const lot = st.lot;
    let w = -1, hb = 0;
    for (let j = 0; j < n; j++) { const s = (lot.op + j) % n; if (!lot.inn[s]) continue; const b = lot.sb[s] || 0; if (b > hb) { hb = b; w = s; } }
    if (w < 0) return award(unwanted(lot.op), 0, 'nobody');
    lot.h = hb; lot.hb = w;
    return award(w, hb, 'bid');
  }
  function draftAct(s, a) {
    if (st.ph !== 'bid' || typeof s !== 'number' || !(s >= 0 && s < n) || !a) return false;
    const lot = st.lot;
    if (!lot || lot.auto >= 0) return false;
    if (o.sealed) {
      if ((a.k !== 'seal' && a.k !== 'pass') || !lot.inn[s] || lot.sb[s] != null) return false;
      const b = a.k === 'pass' ? 0 : a.b;
      if (!Number.isInteger(b) || b < 0 || b > P[s].m) return false;
      lot.sb[s] = b; st.bt[s] = -1; lot.acted++; bump();
      if (lot.inn.every((x, i) => !x || lot.sb[i] != null)) resolveSealed();
      return true;
    }
    if (lot.turn !== s) return false;
    if (a.k === 'pass') { lot.inn[s] = false; lot.acted++; lot.lg.push([s, 0]); return advance(s); }
    if (a.k === 'bid') {
      const b = a.b;
      if (!Number.isInteger(b) || b < Math.max(1, lot.h + 1) || b > P[s].m) return false;
      lot.h = b; lot.hb = s; lot.acted++; lot.lg.push([s, b]);
      return advance(s);
    }
    if (a.k === 'stick') {
      const t = a.to;
      if (!o.stick || s !== lot.op || lot.acted || lot.hb >= 0 || !Number.isInteger(t) || t < 0 || t >= n || t === s || empty(t) <= 0) return false;
      lot.lg.push([s, -1, t]);
      return award(t, 0, 'stick');
    }
    return false;
  }
  const isD = k => typeof k === 'string' && /^d[0-3]$/.test(k);
  function finish(res) { st.J.res = res; st.lot = null; phase('over', -1); }
  function startJudge() {
    st.lot = null;
    const keys = st.keys.filter(k => !(isD(k) && st.bots[+k[1]]));
    st.J = { m: o.judge, pit: {}, bal: {}, ag: {}, ord: null, shown: 0, cT: 0, res: null, keys };
    if (o.judge === 'score' || !keys.length) { const sc = drScore(st); return finish({ w: sc.w, how: 'score' }); }
    if (o.judge === 'local') return phase('decide', -1);
    phase('pitch', T(45000));
    checkPitch();
  }
  const pitchers = () => st.J.keys.filter(isD).map(k => +k[1]).filter(s => !st.bots[s]);
  function checkPitch() { if (st.ph === 'pitch' && pitchers().every(s => st.J.pit[s] != null)) toJudge(); }
  function toJudge() { if (st.J.m === 'vote') phase('vote', T(30000)); else phase('agree', T(40000)); }
  function checkVote() { if (st.ph === 'vote' && st.J.keys.every(k => k in st.J.bal)) startCount(); }
  function checkAgree() {
    if (st.ph !== 'agree') return;
    const v = st.J.keys.map(k => st.J.ag[k]);
    if (v.length && v.every(x => x !== undefined && x === v[0])) finish(v[0] === -1 ? { w: [], how: 'draw' } : { w: [v[0]], how: 'agree' });
  }
  function startCount() {
    const J = st.J;
    J.ord = shufR(J.keys.filter(k => J.bal[k] >= 0).map(k => J.bal[k]), rnd);
    J.shown = 0; J.cT = T(Math.max(1600, 750 * J.ord.length + 1200));
    phase('count', J.cT);
  }
  function countDone() {
    const J = st.J, votes = new Array(n).fill(0);
    J.ord.forEach(w => votes[w]++);
    const mx = Math.max(...votes);
    finish({ w: mx > 0 ? votes.map((v, s) => v === mx ? s : -1).filter(s => s >= 0) : [], how: 'vote', v: votes });
  }
  function judgeAct(who, a) {
    const J = st.J;
    if (!J || typeof who !== 'string') return false;
    const okW = w => w === -1 || (Number.isInteger(w) && w >= 0 && w < n);
    if (a.k === 'pitch') {
      if (st.ph !== 'pitch' && st.ph !== 'decide') return false;
      const s = who === 'local' ? a.s : isD(who) ? +who[1] : -1;
      if (!(Number.isInteger(s) && s >= 0 && s < n) || st.bots[s] || (who !== 'local' && J.keys.indexOf(who) < 0)) return false;
      if (J.pit[s] != null && who !== 'local') return false;
      J.pit[s] = typeof a.tx === 'string' ? drText(a.tx, 140) : '';
      bump(); checkPitch(); return true;
    }
    if (a.k === 'vote') {
      if (st.ph !== 'vote' || J.keys.indexOf(who) < 0 || who in J.bal || !okW(a.w) || who === 'd' + a.w) return false;
      J.bal[who] = a.w; bump(); checkVote(); return true;
    }
    if (a.k === 'agree') {
      if (st.ph !== 'agree' || J.keys.indexOf(who) < 0 || !okW(a.w)) return false;
      J.ag[who] = a.w; bump(); checkAgree(); return true;
    }
    if (a.k === 'decide') {
      if (st.ph !== 'decide' || who !== 'local' || !okW(a.w)) return false;
      finish(a.w === -1 ? { w: [], how: 'draw' } : { w: [a.w], how: 'decide' }); return true;
    }
    return false;
  }
  function timeout() {
    const ph = st.ph;
    if (ph === 'intro' || ph === 'sold') return startLot();
    if (ph === 'reveal') return openBid();
    if (ph === 'bid') {
      const lot = st.lot;
      if (o.sealed) { for (let s = 0; s < n; s++) if (lot.inn[s] && lot.sb[s] == null) lot.sb[s] = 0; return resolveSealed(); }
      return draftAct(lot.turn, { k: 'pass' });
    }
    if (ph === 'done') return startJudge();
    const J = st.J;
    if (ph === 'pitch') { pitchers().forEach(s => { if (J.pit[s] == null) J.pit[s] = ''; }); return toJudge(); }
    if (ph === 'vote') return startCount();
    if (ph === 'agree') { checkAgree(); if (st.ph === 'agree') finish({ w: [], how: 'nodeal' }); return; }
    if (ph === 'count') return countDone();
    st.t = -1;
  }
  const think = lv => o.fast ? 0 : (lv === 'hardest' ? 700 : 850) + Math.floor(rnd() * 900);
  function step(ms) {
    if (st.ph === 'over') return;
    if (st.ph === 'bid' && st.lot) {
      const lot = st.lot;
      for (let s = 0; s < n; s++) {
        if (!st.bots[s]) continue;
        const need = o.sealed ? (lot.inn[s] && lot.sb[s] == null) : lot.turn === s;
        if (!need) continue;
        if (st.bt[s] < 0) st.bt[s] = think(st.bots[s]);
        st.bt[s] -= ms;
        if (st.bt[s] <= 0) {
          st.bt[s] = -1;
          let ok = false;
          try { ok = draftAct(s, aiAct(st, s, st.bots[s], rnd, mem)); } catch (e) { ok = false; }
          if (!ok) draftAct(s, o.sealed ? { k: 'pass' } : { k: 'pass' });
          return;
        }
      }
    }
    if (st.ph === 'count' && st.J) { const k = Math.min(st.J.ord.length, Math.floor((st.J.cT - st.t) / 750)); if (k > st.J.shown) { st.J.shown = k; bump(); } }
    if (st.t >= 0) { st.t -= ms; if (st.t <= 0) { st.t = 0; timeout(); } }
  }
  function setBot(s, lv) {
    if (!(s >= 0 && s < n)) return;
    st.bots[s] = LEVELS.indexOf(lv) >= 0 ? lv : 'hard';
    st.bt[s] = -1;
    dropVoter('d' + s);
    bump();
  }
  function unBot(s, name) {
    if (!(s >= 0 && s < n)) return;
    st.bots[s] = null; st.bt[s] = -1;
    if (name) st.nm[s] = String(name).slice(0, 16);
    const k = 'd' + s;
    if (st.keys.indexOf(k) < 0) st.keys.push(k);
    if (st.J && st.J.keys.indexOf(k) < 0 && /^(pitch|vote|agree)$/.test(st.ph)) { st.J.keys.push(k); if (st.ph === 'pitch' && st.J.pit[s] == null) st.J.pit[s] = ''; }
    bump();
  }
  function addVoter(k, name) {
    if (typeof k !== 'string') return;
    if (name) st.vn[k] = String(name).slice(0, 16);
    if (st.keys.indexOf(k) < 0) st.keys.push(k);
    if (st.J && st.J.keys.indexOf(k) < 0 && /^(vote|agree)$/.test(st.ph)) st.J.keys.push(k);
    bump();
  }
  function dropVoter(k) {
    const i = st.keys.indexOf(k); if (i >= 0) st.keys.splice(i, 1);
    if (st.J) {
      const j = st.J.keys.indexOf(k);
      if (j >= 0) {
        st.J.keys.splice(j, 1); delete st.J.ag[k];
        if (st.ph === 'pitch') checkPitch();
        else if (st.ph === 'vote') { if (!st.J.keys.length) startCount(); else checkVote(); }
        else if (st.ph === 'agree') { if (!st.J.keys.length) finish({ w: [], how: 'nodeal' }); else checkAgree(); }
      }
    }
    bump();
  }
  function view(who, key) {
    const lot = st.lot, me = typeof who === 'number' ? who : -1, ck = c => st.deck[c].k;
    const v = {
      ph: st.ph, t: st.t, tm: o.tm, dn: st.dn, D: st.D, n, cat: o.cat, ct: o.ct, stick: o.stick, sealed: o.sealed, judge: o.judge, f: st.f, ev: st.ev, me: who, key: key || '',
      P: P.map((p, s) => ({ nm: st.nm[s], bot: st.bots[s] || '', m: p.m, ro: p.ro.map(x => [ck(x.c), x.p, x.how]) })),
      lot: null, last: null, J: null
    };
    if (lot) {
      v.lot = { c: ck(lot.c), op: lot.op, h: lot.h, hb: lot.hb, turn: lot.turn, inn: lot.inn ? lot.inn.slice() : null, acted: lot.acted, auto: lot.auto, why: lot.why, lg: lot.lg.slice(-6) };
      if (lot.sb) { v.lot.sl = lot.sb.map(x => x != null); if (me >= 0 && lot.sb[me] != null) v.lot.mine = lot.sb[me]; }
    }
    if (st.last) v.last = { c: ck(st.last.c), s: st.last.s, p: st.last.p, how: st.last.how, sb: st.last.sb, op: st.last.op };
    if (st.J) {
      const J = st.J, cnt = st.ph === 'count' || st.ph === 'over';
      v.J = {
        m: J.m, pit: Object.assign({}, J.pit), nv: J.keys.length, nd: J.keys.filter(k => k in J.bal).length,
        vs: J.keys.map(k => [isD(k) ? st.nm[+k[1]] : st.vn[k] || '', k in J.bal, isD(k) ? +k[1] : -1]),
        my: key && key in J.bal ? J.bal[key] : null, mine: key && J.keys.indexOf(key) >= 0,
        ag: J.m === 'agree' ? J.keys.map(k => [isD(k) ? st.nm[+k[1]] : st.vn[k] || '', J.ag[k] === undefined ? null : J.ag[k], k === key]) : null,
        sh: cnt && J.ord ? J.ord.slice(0, st.ph === 'over' ? J.ord.length : J.shown) : null, tot: J.ord ? J.ord.length : 0, res: J.res
      };
    }
    return v;
  }
  return {
    st, act(who, a) { if (!a || typeof a !== 'object') return false; return /^(bid|pass|stick|seal)$/.test(a.k) ? draftAct(who, a) : judgeAct(who, a); },
    step, view, setBot, unBot, addVoter, dropVoter,
    get over() { return st.ph === 'over'; }, get ver() { return st.ver; }
  };
}
const PCOL = ['#ff5d73', '#3f8cff', '#ffb020', '#2ec27e', '#a66bff', '#ff7a2f', '#14b8b8', '#e64980'];
const CTINT = { football: '#2ec27e', basketball: '#ff7a2f', athletes: '#ffb020', music: '#e64980', actors: '#a66bff', anime: '#ff6fb5', heroes: '#3f8cff', gamechars: '#2bb3ff', cartoons: '#ffcc00', movies: '#c0392b', history: '#b08850', zoo: '#5fb83a', dinner: '#ff8f3f', inventions: '#12b5a5', trip: '#2f9de0', zombie: '#6b8e23', custom: '#8a6bff', random: '#7c5cff' };
const CNAME = { football: 'Footballers', basketball: 'Basketball players', athletes: 'Other athletes', music: 'Musicians', actors: 'Actors', anime: 'Anime characters', heroes: 'Superheroes', gamechars: 'Video game characters', cartoons: 'Cartoon characters', movies: 'Movie characters', history: 'Historical figures', zoo: 'Animals for a zoo', dinner: 'Foods for a dinner', inventions: 'Inventions', trip: 'Vehicles for a long trip', zombie: 'Zombie apocalypse survival team', custom: 'Custom list', random: 'Random' };
const IC = {
  football: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.8 2.8-1.4 4.4H9.6l-1.4-4.4zM12 3v4.5M15.8 10.3l4.4-1.6M14.4 14.7l2.7 3.8M9.6 14.7l-2.7 3.8M8.2 10.3L3.8 8.7"/>',
  basketball: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.2 3.2 3.2 9.6 0 12.8M18.4 5.6c-3.2 3.2-3.2 9.6 0 12.8"/>',
  athletes: '<path d="M7.5 3l4.5 8 4.5-8"/><circle cx="12" cy="15.5" r="5.5"/><path d="M12 13v5"/>',
  music: '<path d="M9 18V5.5l11-2.5v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  actors: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3.5 9L5 4.5h15.5L19 9M8.5 4.5L10 9M14 4.5L15.5 9"/>',
  anime: '<path d="M12 2.8l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.1l6-.7z"/>',
  heroes: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M13 7l-3 6h4l-2 5"/>',
  gamechars: '<rect x="2.5" y="7" width="19" height="11" rx="5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="15.5" cy="11" r="1"/><circle cx="18" cy="13.8" r="1"/>',
  cartoons: '<rect x="3" y="7.5" width="18" height="13" rx="2.5"/><path d="M8 3l4 4.5L16 3"/><path d="M7 13.5c1.5 2 3 2 5 0s3.5-2 5 0"/>',
  movies: '<path d="M6 10l1.5 11h9L18 10z"/><path d="M5.5 10a2.4 2.4 0 0 1 2.2-4 3 3 0 0 1 4.3-1.8A3 3 0 0 1 16.3 6a2.4 2.4 0 0 1 2.2 4z"/><path d="M10 10l.5 11M14 10l-.5 11"/>',
  history: '<path d="M4 21h16M5 18h14M6.5 18V9.5M10 18V9.5M14 18V9.5M17.5 18V9.5M3 9l9-5.5L21 9z"/>',
  zoo: '<circle cx="6.5" cy="10.5" r="2"/><circle cx="10.5" cy="6.2" r="2"/><circle cx="15.5" cy="6.5" r="2"/><circle cx="19" cy="11" r="1.8"/><path d="M8 17.2c0-3 2-5.2 4.5-5.2s4.6 2.2 4.1 5.2c-.4 2.4-3 3-4.4 2.4-1.6.6-4.2.6-4.2-2.4z"/>',
  dinner: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2.2 1-3.5 4-3.5 7.5H17V21"/>',
  inventions: '<path d="M9.5 17.5h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1 2v1.6h5v-1.6c0-.8.3-1.5 1-2A6 6 0 0 0 12 3z"/><path d="M12 7v3.5M10.5 9h3"/>',
  trip: '<path d="M5.5 17.5H3V8a2 2 0 0 1 2-2h10l5 5v6.5h-1.5M9.5 17.5h5"/><path d="M15 6v5h5M6 9.5h5"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/>',
  zombie: '<path d="M12 2.5c2.2 3.2 4.5 4.8 4.5 8.6a4.5 4.5 0 0 1-9 0c0-2.2 1.2-3.4 2.2-4.4 0 2 .9 3.2 2.1 3.4.2-2.3-.9-4.4.2-7.6z"/><path d="M4.5 21l15-4M19.5 21l-15-4"/>',
  custom: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  random: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.3" fill="currentColor"/><circle cx="15" cy="15" r="1.3" fill="currentColor"/><circle cx="15" cy="9" r="1.3" fill="currentColor"/><circle cx="9" cy="15" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/>'
};
const icon = (k, sz) => `<svg viewBox="0 0 24 24" width="${sz || 24}" height="${sz || 24}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.custom}</svg>`;
const SVGB = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I_MENU = SVGB('<path d="M4 7h16M4 12h16M4 17h16"/>'), I_CHAT = SVGB('<path d="M4 5h16v11H9l-5 4z"/>'), I_X = SVGB('<path d="M6 6l12 12M18 6L6 18"/>');
const I_CROWN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#ffc83d" stroke="#8a5a00" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const BOT_SVG = '<svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 17h6"/></svg>';
const GAVEL = '<svg viewBox="0 0 120 120" aria-hidden="true"><g class="dr-gv"><rect x="52" y="44" width="62" height="11" rx="5" fill="#a86b32" stroke="#4a2a0c" stroke-width="3" transform="rotate(35 60 50)"/><rect x="22" y="18" width="34" height="56" rx="8" fill="#c98a45" stroke="#4a2a0c" stroke-width="3.5" transform="rotate(35 39 46)"/><rect x="26" y="30" width="26" height="8" rx="3" fill="#e9b26b" transform="rotate(35 39 34)"/></g><rect x="6" y="98" width="70" height="14" rx="6" fill="#8b5a2b" stroke="#4a2a0c" stroke-width="3"/></svg>';
const LOGO = '<svg viewBox="0 0 120 64" aria-hidden="true"><rect x="4" y="8" width="112" height="50" rx="8" fill="#2ec27e" stroke="#0f5c37" stroke-width="3"/><rect x="11" y="15" width="98" height="36" rx="5" fill="none" stroke="#bff5d8" stroke-width="2" stroke-dasharray="4 3"/><circle cx="60" cy="33" r="15" fill="#bff5d8" stroke="#0f5c37" stroke-width="2.5"/><text x="60" y="39.5" text-anchor="middle" font-size="18" font-weight="900" fill="#0f5c37" font-family="Nunito,Segoe UI,sans-serif">$20</text><text x="22" y="30" font-size="10" font-weight="900" fill="#0f5c37" font-family="Nunito,Segoe UI,sans-serif">20</text><text x="90" y="48" font-size="10" font-weight="900" fill="#0f5c37" font-family="Nunito,Segoe UI,sans-serif">20</text></svg>';
const myName = () => { try { const p = JSON.parse(localStorage.getItem('gameplay:profile') || '{}'); return String(p.username || p.displayName || L('You')).slice(0, 16); } catch (e) { return L('You'); } };
const initial = n => (String(n || '?').trim()[0] || '?').toUpperCase();
const avatar = (n, c, bot, cls) => `<span class="dr-av ${cls || ''}" translate="no" style="background:${PCOL[c % PCOL.length]}">${bot ? BOT_SVG : esc(initial(n))}</span>`;
const money = v => '$' + v;
const BOTN = ['Ada', 'Bolt', 'Cleo', 'Dash', 'Echo', 'Fizz', 'Gus', 'Hana', 'Ivy', 'Jett', 'Kiki', 'Luna', 'Milo', 'Nova', 'Otto', 'Pip', 'Rex', 'Suki', 'Tux', 'Wren', 'Zed'];
const botNames = (k, taken) => { const t = new Set(taken.map(x => String(x).toLowerCase())), out = []; for (const b of shufR(BOTN, Math.random)) { if (out.length >= k) break; if (!t.has(b.toLowerCase())) out.push(b); } while (out.length < k) out.push('Bot ' + (out.length + 1)); return out; };
const LVN = { easy: 'Easy', medium: 'Medium', hard: 'Hard', hardest: 'Hardest' };
const catTitle = (cat, ct) => cat === 'custom' ? (ct || L('Custom list')) : L(CNAME[cat] || cat);
const nameFont = (s, port) => { const n = String(s).length, b = n <= 7 ? 40 : n <= 11 ? 34 : n <= 15 ? 29 : n <= 19 ? 25 : 22; return Math.round(b * (port ? .78 : 1)); };

function makeSnd(api) {
  let ac = null, mg = null;
  const ctx = () => {
    if (api.muted) return null;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = 1; mg.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    } catch (e) { return null; }
  };
  const tone = (f, d, type = 'sine', v = .08, t0 = 0, f2 = 0) => {
    const c = ctx(); if (!c) return;
    const t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(mg); o.start(t); o.stop(t + d + .05);
  };
  const noise = (d, v = .15, f = 800, t0 = 0, q = .7, type = 'lowpass') => {
    const c = ctx(); if (!c) return;
    const n = Math.max(1, Math.floor(c.sampleRate * d)), b = c.createBuffer(1, n, c.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
    s.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(fl).connect(g).connect(mg); s.start(t); s.stop(t + d + .02);
  };
  return {
    tap: () => tone(560, .05, 'sine', .05),
    deal: () => noise(.12, .06, 3000, 0, .8, 'bandpass'),
    flip: () => { noise(.2, .08, 2200, 0, .6, 'bandpass'); tone(660, .1, 'triangle', .06, .14); tone(990, .2, 'triangle', .055, .22); },
    bid: big => { tone(1320, .06, 'square', .028); tone(1760, .14, 'square', .028, .05); if (big) { tone(1568, .06, 'square', .025, .12); tone(2093, .16, 'square', .025, .17); } },
    pass: () => tone(330, .14, 'triangle', .05, 0, 220),
    tick: hi => tone(hi ? 1250 : 980, .03, 'square', hi ? .03 : .018),
    once: () => { tone(520, .07, 'triangle', .07); noise(.04, .08, 1200, 0, 1, 'bandpass'); },
    hammer: () => { tone(120, .3, 'sine', .3, 0, 45); noise(.09, .22, 900, 0, 1.3, 'bandpass'); tone(240, .07, 'square', .05); [392, 494, 587].forEach((f, i) => tone(f, .5, 'sawtooth', .018, .14 + i * .015)); },
    free: () => tone(560, .3, 'triangle', .05, 0, 260),
    stick: () => { tone(190, .12, 'square', .04, 0, 420); tone(420, .18, 'square', .035, .11, 170); },
    lock: () => { tone(900, .04, 'square', .04); tone(600, .07, 'square', .04, .04); },
    vote: () => tone(700, .08, 'sine', .07, 0, 950),
    count: i => tone(520 + i * 55, .12, 'triangle', .07),
    win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, .22, 'triangle', .08, i * .1)),
    draw: () => [392, 494, 587].forEach(f => tone(f, .6, 'triangle', .05)),
    lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, .25, 'triangle', .06, i * .14)),
    msg: () => { tone(1000, .05, 'sine', .03); tone(1320, .07, 'sine', .03, .05); },
    bad: () => tone(220, .14, 'sawtooth', .04, 0, 160),
    close() { try { if (ac) ac.close(); } catch (e) {} ac = null; }
  };
}

function drCss() {
  const g = '.gm-' + ID;
  return `
${g}{gap:0;font-family:Nunito,"Segoe UI",system-ui,-apple-system,Roboto,sans-serif}
${g} [hidden]{display:none!important}
${g} *{box-sizing:border-box}
${g} .dr{position:relative;overflow:hidden;border-radius:18px;color:#fff;box-shadow:0 10px 30px rgba(10,10,40,.3);max-width:100%;touch-action:manipulation;margin:0 auto;background:#1c1442;user-select:none;-webkit-user-select:none}
${g} .dr-in{position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden;background:radial-gradient(ellipse 60% 42% at 50% -4%,rgba(255,214,120,.28) 0,transparent 70%),radial-gradient(circle at 8% 100%,rgba(70,120,255,.25) 0,transparent 45%),radial-gradient(circle at 96% 96%,rgba(230,60,140,.25) 0,transparent 42%),linear-gradient(170deg,#22184f,#160f36 70%)}
${g} .dr-game{position:absolute;inset:0;display:grid;grid-template-columns:282px 1fr 282px;grid-template-rows:54px 1fr;grid-template-areas:"top top top" "l mid r";gap:0 12px;padding:0 12px 12px}
${g} .port .dr-game{grid-template-columns:1fr 1fr;grid-template-rows:50px auto minmax(158px,1fr);grid-template-areas:"top top" "mid mid" "l r";gap:0 8px;padding:0 8px 8px}
${g} .dr-top{grid-area:top;display:flex;align-items:center;gap:10px;min-width:0;padding-right:4px}
${g} .dr-ib{flex:none;width:38px;height:38px;border-radius:12px;border:0;display:grid;place-items:center;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;position:relative}
${g} .dr-ib svg{width:22px;height:22px}
${g} .dr-ib:hover{background:rgba(255,255,255,.18)}
${g} .dr-ib .dot{position:absolute;top:5px;right:5px;width:10px;height:10px;border-radius:50%;background:#ff4d6d;border:2px solid #1c1442}
${g} .dr-chip{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 12px 5px 6px;border-radius:999px;background:rgba(255,255,255,.08);font-weight:900;font-size:15px}
${g} .dr-chip .ci{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;color:#fff}
${g} .dr-chip .ci svg{width:18px;height:18px}
${g} .dr-chip .tx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-sp{flex:1}
${g} .dr-rv{font-weight:900;font-size:15px;white-space:nowrap;color:#ffe9b0}
${g} .dr-deck{display:flex;align-items:center;gap:8px;font-weight:900;font-size:13px;white-space:nowrap}
${g} .dr-deck .stk{position:relative;width:30px;height:38px}
${g} .dr-deck .stk i{position:absolute;inset:0;border-radius:5px;background:linear-gradient(135deg,#6f4ad8,#3a2390);border:2px solid #ffc83d;box-shadow:0 1px 2px rgba(0,0,0,.4)}
${g} .dr-deck .stk i:nth-child(2){transform:translate(3px,-3px)}${g} .dr-deck .stk i:nth-child(3){transform:translate(6px,-6px)}
${g} .dr-deck b{font-size:18px;color:#ffc83d}
${g} .dr-net{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;opacity:.85;white-space:nowrap}
${g} .dr-net i{width:9px;height:9px;border-radius:50%;background:#2ec27e}
${g} .dr-net.bad i{background:#ff5b4b}${g} .port .dr-net:not(.bad) span{display:none}
${g} .port .dr-chip{font-size:13px}${g} .port .dr-rv{display:none}${g} .port .dr-deck .stk{width:22px;height:28px}${g} .port .dr-deck b{font-size:15px}
${g} .dr-side{min-width:0;min-height:0;display:flex;flex-direction:column;gap:10px}
${g} .dr-side.l{grid-area:l}${g} .dr-side.r{grid-area:r}
${g} .n3:not(.port) .dr-side.r{justify-content:center}${g} .n3:not(.port) .dr-side.r .dr-ro{flex:0 0 calc(50% - 5px)}
${g} .port .dr-side{gap:6px}${g} .port.n3 .dr-game,${g} .port.n4 .dr-game{grid-template-rows:50px auto minmax(318px,1fr)}${g} .port.n3 .dr-game.jd,${g} .port.n4 .dr-game.jd{grid-template-rows:50px auto minmax(350px,1fr)}
${g} .dr-ro{flex:1;min-height:0;display:flex;flex-direction:column;background:rgba(255,255,255,.07);border:2px solid rgba(255,255,255,.1);border-radius:16px;padding:8px;transition:border-color .2s,box-shadow .2s,background .2s;position:relative}
${g} .dr-ro.turn{border-color:#ffc83d;box-shadow:0 0 0 3px rgba(255,200,61,.25),0 0 22px rgba(255,200,61,.3);background:rgba(255,200,61,.09)}
${g} .dr-ro.win{border-color:#ffc83d;background:rgba(255,200,61,.14)}
${g} .dr-rh{display:flex;align-items:center;gap:8px;margin-bottom:6px;min-width:0}
${g} .dr-av{display:inline-grid;place-items:center;width:36px;height:36px;border-radius:50%;color:#fff;font-weight:900;font-size:17px;flex:none;border:2px solid rgba(255,255,255,.65);text-shadow:0 1px 2px rgba(0,0,0,.35);position:relative}
${g} .dr-ro.turn .dr-av{box-shadow:0 0 0 3px #ffc83d}
${g} .dr-rn{flex:1;min-width:0;line-height:1.1}
${g} .dr-rn b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-rn small{display:block;font-size:11.5px;font-weight:800;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-mo{flex:none;font-weight:900;font-size:20px;padding:3px 10px;border-radius:10px;background:#1f8f5a;color:#eafff3;box-shadow:inset 0 -3px 0 rgba(0,0,0,.2);min-width:52px;text-align:center}
${g} .dr-mo.zero{background:#5a4a6e;color:#d8cfe6}
${g} .dr-hi{position:absolute;top:-11px;left:50%;transform:translateX(-50%);white-space:nowrap;z-index:1;background:#ffc83d;color:#3a2600;font-weight:900;font-size:11px;padding:2px 8px;border-radius:999px;box-shadow:0 2px 0 rgba(0,0,0,.25)}
${g} .dr-vb{position:absolute;top:-12px;left:10px;background:#ff5d73;color:#fff;font-weight:900;font-size:13px;padding:2px 9px;border-radius:999px;box-shadow:0 2px 0 rgba(0,0,0,.25)}
${g} .dr-sls{flex:1;display:flex;flex-direction:column;gap:5px;min-height:0}
${g} .dr-sl{flex:1;min-height:0;display:flex;align-items:center;gap:8px;padding:0 6px 0 8px;border-radius:10px;background:#fff7e6;color:#2a1d0e;font-weight:900;font-size:15px;box-shadow:0 2px 0 rgba(0,0,0,.25);position:relative;overflow:hidden}
${g} .dr-sl.e{background:transparent;border:2px dashed rgba(255,255,255,.22);box-shadow:none;color:rgba(255,255,255,.35);justify-content:center;font-size:13px}
${g} .dr-sl .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-sl .pr{flex:none;font-size:12px;padding:2px 7px;border-radius:8px;background:#1f8f5a;color:#fff}
${g} .dr-sl .pr.f{background:#8b7bb0}
${g} .dr-sl .pr.k{background:#e64980}
${g} .dr-sl .rt{flex:none;font-size:12px;padding:2px 6px;border-radius:8px;background:#ffc83d;color:#3a2600}
${g} .dr-sl.new{animation:drPop .5s cubic-bezier(.2,1.6,.4,1) both}
${g} .dr-sl.hide{visibility:hidden}
${g} .dr-tot{margin-top:6px;text-align:right;font-weight:900;font-size:14px;color:#ffe9b0}
${g} .dr-ro.cp{padding:5px 6px}${g} .dr-ro.cp .dr-rh{margin-bottom:3px;gap:6px}${g} .dr-ro.cp .dr-av{width:26px;height:26px;font-size:13px}${g} .dr-ro.cp .dr-rn b{font-size:13px}${g} .dr-ro.cp .dr-rn small{display:none}${g} .dr-ro.cp .dr-mo{font-size:14px;min-width:38px;padding:1px 6px}${g} .dr-ro.cp .dr-sls{gap:3px}${g} .dr-ro.cp .dr-sl{font-size:12px;border-radius:7px;padding:0 4px 0 6px}${g} .dr-ro.cp .dr-sl .pr,${g} .dr-ro.cp .dr-sl .rt{font-size:10px;padding:1px 4px}${g} .dr-ro.cp .dr-tot{margin-top:2px;font-size:11px}
${g} .port .dr-ro{padding:6px;border-radius:12px}${g} .port .dr-rh{gap:6px;margin-bottom:4px}${g} .port .dr-av{width:28px;height:28px;font-size:14px}${g} .port .dr-rn b{font-size:13px}${g} .port .dr-mo{font-size:15px;min-width:40px;padding:2px 6px}${g} .port .dr-sl{font-size:12.5px;padding:0 4px 0 6px;gap:4px}${g} .port .dr-sl .pr,${g} .port .dr-sl .rt{font-size:10.5px;padding:1px 5px}${g} .port .dr-sls{gap:4px}
${g} .dr-mid{grid-area:mid;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative}
${g} .dr-cw{position:relative;width:236px;height:300px;margin:6px 0 8px;perspective:900px;flex:none}
${g} .port .dr-cw{width:178px;height:206px;margin:2px 0 6px}
${g} .port.n3 .dr-cw,${g} .port.n4 .dr-cw{width:160px;height:176px}
${g} .dr-card{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,1.3,.5,1)}
${g} .dr-card.up{transform:rotateY(180deg)}
${g} .dr-card.nt{transition:none}
${g} .dr-face{position:absolute;inset:0;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-shadow:0 12px 28px rgba(0,0,0,.45);overflow:hidden}
${g} .dr-back{background:repeating-linear-gradient(45deg,rgba(255,255,255,.06) 0 8px,transparent 8px 16px),linear-gradient(150deg,#7a52e8,#3d2499);border:4px solid #ffc83d;display:grid;place-items:center}
${g} .dr-back svg{width:62%;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
${g} .dr-front{transform:rotateY(180deg);background:linear-gradient(#fffaf0,#f7e7c4);border:4px solid #ffc83d;color:#2a1d0e;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px 12px;text-align:center}
${g} .dr-front .ci{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;color:#fff;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18);margin-bottom:10px;flex:none}
${g} .dr-front .ci svg{width:34px;height:34px}
${g} .dr-front .nm{font-weight:900;line-height:1.05;word-break:break-word;hyphens:auto;max-width:100%}
${g} .dr-front .no{position:absolute;left:10px;top:8px;font-size:12px;font-weight:900;opacity:.45}
${g} .dr-front .ct{position:absolute;bottom:9px;left:0;right:0;font-size:11px;font-weight:900;opacity:.5;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 10px}
${g} .port .dr-front .ci{width:42px;height:42px;margin-bottom:6px}${g} .port .dr-front .ci svg{width:24px;height:24px}${g} .port .dr-front .ct{display:none}
${g} .dr-stamp{position:absolute;left:50%;top:44%;z-index:3;transform:translate(-50%,-50%) rotate(-14deg);padding:6px 16px;border:5px solid #e8364d;color:#e8364d;border-radius:12px;font-weight:900;font-size:34px;letter-spacing:.04em;background:rgba(255,247,230,.92);white-space:nowrap;pointer-events:none;animation:drStamp .35s cubic-bezier(.2,1.5,.4,1) both;text-align:center;line-height:1}
${g} .dr-stamp small{display:block;font-size:13px;letter-spacing:0;margin-top:3px}
${g} .dr-stamp.g{border-color:#1f8f5a;color:#1f8f5a}${g} .dr-stamp.k{border-color:#e64980;color:#e64980}${g} .dr-stamp.f{border-color:#6b5a96;color:#6b5a96}
${g} .port .dr-stamp{font-size:24px;border-width:4px}
${g} .dr-gavel{position:absolute;right:-64px;top:96px;width:110px;z-index:4;pointer-events:none;opacity:0}
${g} .dr-gavel.go{animation:drGvIn 1.3s ease both}${g} .dr-gavel.go .dr-gv{animation:drGv .55s cubic-bezier(.5,0,.6,1.4) .1s both;transform-origin:96px 70px}
${g} .port .dr-gavel{width:80px;right:-40px;top:70px}
${g} .dr-ann{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5;width:max-content;max-width:94%;text-align:center;font-weight:900;padding:12px 18px;border-radius:16px;background:rgba(20,12,48,.88);border:2px solid rgba(255,200,61,.6);box-shadow:0 10px 30px rgba(0,0,0,.4);animation:drPop .4s cubic-bezier(.2,1.5,.4,1) both;pointer-events:none}
${g} .dr-ann b{display:block;font-size:22px;color:#ffc83d}${g} .dr-ann span{display:block;font-size:14px;margin-top:4px;opacity:.9}
${g} .dr-st{min-height:30px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;text-align:center;line-height:1.25;padding:0 4px;max-width:100%}
${g} .dr-st>span{display:block}
${g} .dr-st .dr-av{width:22px;height:22px;font-size:11px;border-width:1.5px;vertical-align:-5px;margin-right:5px}
${g} .dr-st em{font-style:normal;color:#ffc83d}
${g} .dr-st .go{color:#ff8a8a;animation:drBlink .5s ease infinite alternate}
${g} .port .dr-st{font-size:13.5px;min-height:26px}
${g} .dr-tb{width:min(100%,330px);height:8px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0 10px;flex:none}
${g} .dr-tb i{display:block;height:100%;width:100%;border-radius:99px;background:linear-gradient(90deg,#2ec27e,#ffc83d);transform-origin:0 50%}
${g} .dr-tb.low i{background:#ff5d5d}
${g} .port .dr-tb{height:6px;margin:4px 0 6px}
${g} .dr-ctl{width:100%;max-width:372px;display:flex;flex-direction:column;gap:8px;flex:none}
${g} .dr-row{display:flex;gap:7px;width:100%}
${g} .dr-b{flex:1;min-width:0;min-height:62px;border:0;border-radius:14px;padding:6px 2px;color:#fff;font-family:inherit;font-weight:900;font-size:20px;line-height:1;cursor:pointer;background:#3b5bdb;box-shadow:0 5px 0 rgba(0,0,0,.3);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;position:relative;transition:transform .06s,filter .15s}
${g} .dr-b small{font-size:11px;font-weight:800;opacity:.9;letter-spacing:-.2px;line-height:1.1}${g} .dr-b .lg{font-size:15px;line-height:1.05}
${g} .dr-b kbd{position:absolute;top:4px;right:5px;font-weight:800;font-size:9.5px;line-height:1;font-family:inherit;padding:2px 4px;border-radius:4px;background:rgba(0,0,0,.25);color:inherit;border:0;box-shadow:none;min-width:0;height:auto;opacity:.8}
${g} .dr-b:hover:not(:disabled){filter:brightness(1.12)}
${g} .dr-b:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.3)}
${g} .dr-b:disabled{opacity:.32;cursor:default;box-shadow:0 3px 0 rgba(0,0,0,.2)}
${g} .dr-b.pass{background:#d9364f}${g} .dr-b.all{background:#e09c00;color:#2b1a00}${g} .dr-b.p5{background:#7048e8}${g} .dr-b.p2{background:#4263eb}${g} .dr-b.p1{background:#1c7ed6}${g} .dr-b.stk{background:#c2255c;min-height:44px;font-size:15px;flex-direction:row;gap:8px}${g} .dr-b.lock{background:#2b9348;font-size:18px}${g} .dr-b.gold{background:#ffc83d;color:#2b1a00}${g} .dr-b.ghost{background:rgba(255,255,255,.12);box-shadow:none;font-size:15px;min-height:44px}
${g} .dr-b.sm{min-height:44px;font-size:15px}
${g} .dr-sv{flex:1.3;display:grid;place-items:center;border-radius:14px;background:#fff7e6;color:#2a1d0e;font-weight:900;font-size:30px;min-height:62px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.12)}
${g} .dr-wait{width:100%;text-align:center;font-weight:800;font-size:14px;opacity:.75;min-height:18px}
${g} .port .dr-b{min-height:52px;font-size:17px;border-radius:12px}${g} .port .dr-b small{font-size:10.5px}${g} .port .dr-b kbd{display:none}${g} .port .dr-sv{min-height:52px;font-size:24px}${g} .port .dr-ctl{gap:6px}
${g} .dr-jd{width:100%;max-width:400px;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:8px;overflow:auto;padding:4px 2px 2px;text-align:center}
${g} .dr-jd h3{margin:4px 0 0;font-size:26px;font-weight:900;color:#ffc83d;line-height:1.1}
${g} .dr-jd p{margin:0;font-size:14px;font-weight:700;opacity:.9;line-height:1.35}
${g} .port .dr-jd h3{font-size:20px}${g} .port .dr-jd p{font-size:12.5px}
${g} .dr-vl{display:flex;flex-direction:column;gap:7px;width:100%}
${g} .dr-vo{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;padding:6px 12px 6px 8px;border-radius:14px;border:2px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#fff;font:inherit;font-weight:900;font-size:16px;cursor:pointer;text-align:left}
${g} .dr-vo:hover:not(:disabled){background:rgba(255,255,255,.16)}
${g} .dr-vo:disabled{cursor:default;opacity:.55}
${g} .dr-vo.on{border-color:#ffc83d;background:rgba(255,200,61,.2);opacity:1}
${g} .dr-vo .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-vo .tg{flex:none;font-size:12px;padding:3px 9px;border-radius:999px;background:#ffc83d;color:#2b1a00}
${g} .dr-vo .bar{flex:none;width:90px;height:12px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
${g} .dr-vo .bar i{display:block;height:100%;background:#ffc83d;transition:width .4s}
${g} .dr-vo .cnt{flex:none;width:26px;text-align:right;font-size:20px;color:#ffc83d}
${g} .port .dr-vo{min-height:40px;font-size:14px;padding:4px 8px 4px 6px}${g} .port .dr-vo .dr-av{width:26px;height:26px;font-size:13px}
${g} .dr-pit{width:100%;display:flex;flex-direction:column;gap:6px}
${g} .dr-q{display:flex;gap:8px;align-items:flex-start;text-align:left;font-size:13.5px;font-weight:700;line-height:1.3}
${g} .dr-q .dr-av{width:26px;height:26px;font-size:13px}
${g} .dr-q div{flex:1;min-width:0;background:#fff7e6;color:#2a1d0e;padding:6px 10px;border-radius:4px 12px 12px 12px;word-break:break-word}
${g} .dr-q div b{display:block;font-size:11px;opacity:.6}
${g} .dr-ta{width:100%;min-height:64px;resize:none;border-radius:12px;border:2px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;font-weight:700;font-size:15px;line-height:1.3;font-family:inherit;padding:8px 10px;outline:none}
${g} .dr-ta:focus{border-color:#ffc83d}
${g} .dr-res{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
${g} .dr-res svg{width:40px;height:40px}
${g} .dr-why{width:100%;display:flex;flex-direction:column;gap:5px;text-align:left}
${g} .dr-why div{font-size:13.5px;font-weight:700;padding:6px 10px;border-radius:10px;background:rgba(255,255,255,.08);line-height:1.3}
${g} .dr-why b{color:#ffc83d}
${g} .port .dr-why div{font-size:12px;padding:4px 8px}
${g} .dr-pane{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(10,6,28,.72);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
${g} .dr-pane.solid{background:radial-gradient(ellipse 60% 42% at 50% -4%,rgba(255,214,120,.28) 0,transparent 70%),radial-gradient(circle at 8% 100%,rgba(70,120,255,.25) 0,transparent 45%),linear-gradient(170deg,#22184f,#160f36 70%)}
${g} .dr-box{width:100%;max-width:560px;max-height:100%;overflow:auto;background:linear-gradient(#2c2163,#1d1545);border:3px solid rgba(255,255,255,.14);border-radius:22px;padding:18px 20px 16px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.5)}
${g} .dr-box.wide{max-width:900px}
${g} .dr-box h2{margin:0;font-size:34px;font-weight:900;line-height:1.05}
${g} .dr-box h3{margin:0 0 6px;font-size:24px;font-weight:900}
${g} .dr-box p{margin:6px 0;font-size:15px;font-weight:700;opacity:.9;line-height:1.35}
${g} .dr-kick{font-size:12px!important;letter-spacing:.12em;text-transform:uppercase;color:#ffc83d;opacity:1!important;margin:0 0 4px!important}
${g} .dr-logo{width:150px;margin:0 auto 6px;display:block;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4));animation:drFloat 3s ease-in-out infinite}
${g} .dr-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:100%;margin:8px 0 0;min-height:50px;padding:8px 16px;border-radius:14px;border:0;font-weight:900;font-size:18px;line-height:1.1;font-family:inherit;color:#fff;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.3);background:#4b3f86}
${g} .dr-btn small{font-size:12.5px;font-weight:700;opacity:.85}
${g} .dr-btn:hover{filter:brightness(1.1)}${g} .dr-btn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.3)}
${g} .dr-btn.green{background:#2b9348}${g} .dr-btn.blue{background:#3b5bdb}${g} .dr-btn.gold{background:#ffc83d;color:#2b1a00}${g} .dr-btn.red{background:#c92a42}${g} .dr-btn.pink{background:#c2255c}
${g} .dr-btn.sm{min-height:40px;font-size:15px;width:auto;padding:6px 16px;display:inline-flex;flex-direction:row}
${g} .dr-btn:disabled{opacity:.4;cursor:default;filter:none}
${g} .dr-brow{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
${g} .dr-brow .dr-btn{flex:1;min-width:140px}
${g} .dr-cols{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;text-align:left}
${g} .port .dr-cols{grid-template-columns:1fr;gap:10px}
${g} .port .dr-opt{flex-wrap:wrap;gap:4px 8px}${g} .port .dr-opt .dr-seg{flex:1 1 auto}${g} .port .dr-seg button{height:40px}${g} .port .dr-pane [data-p="go"]{position:sticky;bottom:0;z-index:2;box-shadow:0 -6px 16px rgba(18,12,40,.7),0 5px 0 rgba(0,0,0,.3)}${g} .port .dr-cg{max-height:190px}
${g} .dr-cg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-height:390px;overflow:auto;padding:2px}
${g} .port .dr-cg{grid-template-columns:repeat(2,1fr);max-height:228px}
${g} .dr-ct{display:flex;align-items:center;gap:7px;min-height:44px;padding:5px 8px 5px 5px;border-radius:12px;border:2px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-weight:800;font-size:12.5px;line-height:1.1;cursor:pointer;text-align:left}
${g} .dr-ct .ci{flex:none;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;color:#fff}
${g} .dr-ct .ci svg{width:19px;height:19px}
${g} .dr-ct.on{border-color:#ffc83d;background:rgba(255,200,61,.18)}
${g} .dr-ct:disabled{opacity:.35;cursor:default}
${g} .dr-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 9px;font-weight:800;font-size:14px}
${g} .dr-opt>span{flex:1;min-width:min-content}
${g} .dr-opt small{display:block;font-size:11.5px;opacity:.7;font-weight:700}
${g} .dr-seg{display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
${g} .dr-seg button{min-width:38px;height:34px;padding:0 10px;border-radius:10px;border:2px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font-weight:800;font-size:13.5px;font-family:inherit;cursor:pointer}
${g} .dr-seg button.on{background:#ffc83d;border-color:#ffc83d;color:#2b1a00}
${g} .dr-seg button:disabled{opacity:.35;cursor:default}
${g} .dr-lab{font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;opacity:.65;margin:0 0 6px}
${g} .dr-inp{width:100%;height:40px;border-radius:10px;border:2px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;font-weight:800;font-size:15px;font-family:inherit;padding:0 10px;outline:none}
${g} .dr-inp:focus{border-color:#ffc83d}
${g} .dr-pl{display:flex;flex-wrap:wrap;gap:6px}
${g} .dr-pl button{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:999px;border:2px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:inherit;font-weight:800;font-size:13px;cursor:pointer;max-width:100%}
${g} .dr-pl button .dr-av{width:24px;height:24px;font-size:12px}
${g} .dr-pl button.on{border-color:#ffc83d;background:rgba(255,200,61,.2)}
${g} .dr-pl button span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-how{display:flex;flex-direction:column;gap:8px;text-align:left;margin:8px 0}
${g} .dr-how div{display:flex;gap:10px;align-items:flex-start;font-size:14px;font-weight:700;line-height:1.35;background:rgba(255,255,255,.06);padding:8px 10px;border-radius:12px}
${g} .dr-how i{flex:none;font-style:normal;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#ffc83d;color:#2b1a00;font-weight:900;font-size:14px}
${g} .dr-how b{color:#ffc83d}
${g} .dr-stat{display:flex;justify-content:center;gap:16px;font-size:13px;font-weight:800;opacity:.75;margin-top:10px}
${g} .dr-err{color:#ff9aa8;font-size:13px;font-weight:800;min-height:17px;margin:4px 0 0}
${g} .dr-hand{position:absolute;inset:0;z-index:25;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#3a2690,#140d33);padding:20px}
${g} .dr-hand .dr-box{max-width:420px}
${g} .dr-hand .dr-av{width:72px;height:72px;font-size:34px;margin:4px auto 10px;display:grid}
${g} .dr-chat{position:absolute;z-index:22;right:10px;top:58px;bottom:10px;width:300px;display:flex;flex-direction:column;background:rgba(18,12,44,.97);border:2px solid rgba(255,255,255,.14);border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.5);overflow:hidden}
${g} .port .dr-chat{left:8px;right:8px;width:auto;top:auto;height:330px}
${g} .dr-chat header{display:flex;align-items:center;gap:8px;padding:8px 8px 8px 14px;font-weight:900;border-bottom:1px solid rgba(255,255,255,.1)}
${g} .dr-chat header span{flex:1}
${g} .dr-cl{flex:1;overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
${g} .dr-cm{font-size:13.5px;font-weight:700;line-height:1.3;word-break:break-word}
${g} .dr-cm b{margin-right:5px}
${g} .dr-cm.sys{opacity:.6;font-style:italic}
${g} .dr-cf{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.1)}
${g} .dr-cf input{flex:1;min-width:0;height:38px;border-radius:10px;border:2px solid rgba(255,255,255,.2);background:rgba(0,0,0,.3);color:#fff;font-weight:700;font-size:14px;font-family:inherit;padding:0 10px;outline:none}
${g} .dr-cf input:focus{border-color:#ffc83d}
${g} .dr-cf button{height:38px;border:0;border-radius:10px;background:#ffc83d;color:#2b1a00;font-weight:900;font-size:14px;font-family:inherit;padding:0 12px;cursor:pointer}
${g} .dr-tk{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);z-index:20;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;width:min(360px,90%)}
${g} .dr-tk div{max-width:100%;font-size:13px;font-weight:800;padding:5px 11px;border-radius:999px;background:rgba(10,6,28,.85);border:1px solid rgba(255,255,255,.15);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:drTk 4.5s ease both}
${g} .dr-ban{position:absolute;left:50%;top:60px;transform:translateX(-50%);z-index:21;display:flex;align-items:center;gap:10px;padding:6px 8px 6px 14px;border-radius:999px;background:#2b9348;font-weight:900;font-size:13.5px;box-shadow:0 8px 20px rgba(0,0,0,.4);max-width:92%}
${g} .dr-ban span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${g} .dr-ban button{flex:none;border:0;border-radius:999px;background:#fff;color:#1b5e20;font-weight:900;font-size:13px;font-family:inherit;padding:6px 12px;cursor:pointer}
${g} .dr-fly{position:absolute;z-index:40;pointer-events:none;border-radius:10px;background:#fff7e6;color:#2a1d0e;font-weight:900;display:flex;align-items:center;justify-content:center;text-align:center;border:3px solid #ffc83d;box-shadow:0 10px 24px rgba(0,0,0,.4);overflow:hidden;padding:4px}
${g} .dr-shake{animation:drShake .32s ease}
@keyframes drPop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
${g} .dr-ann{animation-name:drPopC}
@keyframes drPopC{0%{transform:translate(-50%,-50%) scale(.6);opacity:0}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}
@keyframes drStamp{0%{transform:translate(-50%,-50%) rotate(-14deg) scale(2.4);opacity:0}100%{transform:translate(-50%,-50%) rotate(-14deg) scale(1);opacity:1}}
@keyframes drGvIn{0%{opacity:0}10%{opacity:1}80%{opacity:1}100%{opacity:0}}
@keyframes drGv{0%{transform:rotate(-38deg)}70%{transform:rotate(14deg)}100%{transform:rotate(6deg)}}
@keyframes drShake{0%,100%{transform:none}25%{transform:translate(-4px,2px)}50%{transform:translate(4px,-2px)}75%{transform:translate(-2px,1px)}}
@keyframes drBlink{from{opacity:1}to{opacity:.45}}
@keyframes drFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-6px) rotate(2deg)}}
@keyframes drTk{0%{opacity:0;transform:translateY(8px)}8%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}
${g} .tch .dr-btn,${g} .tch .dr-btn.sm,${g} .tch .dr-ct,${g} .tch .dr-pl button,${g} .tch .dr-vo,${g} .tch .dr-b{min-height:var(--tp)}${g} .tch .dr-seg button{height:auto;min-height:var(--tp);min-width:var(--tp)}${g} .tch .dr-inp,${g} .tch .dr-cf input,${g} .tch .dr-cf button{height:var(--tp)}${g} .tch .dr-ib{width:var(--tp);height:var(--tp)}${g} .tch .dr-b.stk,${g} .tch .dr-b.sm{min-height:var(--tp)}
${g} .port .su .dr-cols,${g} .port .su .dr-cols>div{display:contents}${g} .port .su .dr-lab,${g} .port .su .dr-os,${g} .port .su .dr-cols p{text-align:left}${g} .port .su .dr-cg{max-height:none;overflow:visible;margin-bottom:10px}${g} .port .su .dr-os,${g} .big .su .dr-os{flex-direction:column;align-items:stretch;gap:5px;margin-bottom:12px}${g} .port .su .dr-os>span,${g} .big .su .dr-os>span{min-width:0}${g} .port .su .dr-os .dr-seg,${g} .big .su .dr-os .dr-seg{flex-wrap:nowrap;justify-content:stretch}${g} .port .su .dr-os .dr-seg button,${g} .big .su .dr-os .dr-seg button{flex:1 1 0;min-width:0;padding:4px;line-height:1.1}${g} .port .su .dr-ct{font-size:13px}
${g} .port .dr-jd .dr-brow.r3{flex-wrap:nowrap;gap:6px;width:100%}${g} .port .dr-jd .dr-brow.r3 .dr-btn{flex:1 1 0;min-width:0;padding:4px 6px;font-size:14px;line-height:1.1}${g} .big .dr-game.jd .dr-sl .nm,${g} .port .dr-game.jd .dr-sl .nm{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.05;overflow-wrap:anywhere}${g} .port.n3 .dr-game.jd,${g} .port.n4 .dr-game.jd{grid-template-rows:50px auto minmax(420px,1fr)}${g} .big:not(.port) .dr-game.jd .dr-sl{font-size:13px;padding-top:1px;padding-bottom:1px}${g} .port.n3 .dr-game.jd .dr-sl,${g} .port.n4 .dr-game.jd .dr-sl{font-size:11.5px}${g} .port .dr-game.jd .dr-sls{gap:3px}${g} .big:not(.port) .dr-game{grid-template-columns:1fr calc(var(--tp) * 5 + 44px) 1fr;grid-template-rows:var(--tp) 1fr}${g} .big:not(.port) .dr-ctl{max-width:none}${g} .big:not(.port) .dr-cw{width:180px;height:222px;margin:4px 0 6px}${g} .big .dr-front .ci{width:42px;height:42px;margin-bottom:6px}${g} .big .dr-front .ci svg{width:24px;height:24px}${g} .big .dr-front .ct{display:none}${g} .big .dr-row.sr{flex-wrap:wrap}${g} .big .dr-row.sr .dr-sv{flex:1 1 100%;order:-1;min-height:44px;font-size:26px}${g} .dr-ctl.kb .dr-b{padding-top:18px}${g} .dr-ctl.kb .dr-b .lg{font-size:14px}${g} .dr-ctl.kb .dr-row.sr .lg{font-size:12.5px;line-height:1.1}${g} .dr-row.sr .lg{font-size:13px;line-height:1.05}${g} .port .dr-chip{padding:4px 10px 4px 5px;border-radius:16px}${g} .port .dr-chip .tx{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.12;font-size:13px;overflow-wrap:anywhere;max-height:2.3em}
@media (prefers-reduced-motion:reduce){${g} .dr-card{transition:none}${g} .dr-logo{animation:none}}
`;
}

const OPT0 = { cat: 'football', mode: 'solo', opp: 1, lvl: 'medium', n: 2, tm: 10, sealed: 0, stick: 0 };
const OPT_OK = { cat: CAT.map(c => c.id).concat(['custom', 'random']), opp: [1, 2, 3], lvl: LEVELS, n: [2, 3, 4], tm: [6, 10, 15, 0], sealed: [0, 1], stick: [0, 1] };
const SIZES = [2, 3, 4, 5, 6, 8, 10, 12];
const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };

function game(root, api) {
  const SK = 'gameplay:dr:host';
  const wrap = document.createElement('div'), S = document.createElement('div'), G = document.createElement('div');
  wrap.className = 'dr'; S.className = 'dr-in'; G.className = 'dr-game'; G.hidden = true;
  wrap.append(S); S.append(G); root.append(wrap);
  const paneEl = document.createElement('div'); paneEl.className = 'dr-pane'; paneEl.hidden = true; S.append(paneEl);
  const handEl = document.createElement('div'); handEl.className = 'dr-hand'; handEl.hidden = true; S.append(handEl);
  const chatEl = document.createElement('div'); chatEl.className = 'dr-chat'; chatEl.hidden = true; S.append(chatEl);
  const tkEl = document.createElement('div'); tkEl.className = 'dr-tk'; S.append(tkEl);
  const banEl = document.createElement('div'); banEl.className = 'dr-ban'; banEl.hidden = true; S.append(banEl);
  const snd = makeSnd(api);
  const K = {
    mode: 'menu', role: 'local', eng: null, view: null, vAt: 0, ver: -1, seat: 0, key: 'd0', port: false, tok: 0, opt: Object.assign({}, OPT0),
    names: [], custom: null, pids: [], hostSeat: -1, spec: [], players: [], size: 2, botsOn: false, paused: false, menuOpen: false,
    lastEv: -1, lastDn: -1, lastLot: '', lastTurn: '', built: false, hand: -1, handOk: -1, sealAmt: 0, sealKey: '', chat: [], unread: 0, chatOpen: false,
    tp: -1, showSc: false, overDone: false, ctlKey: '', jdKey: '', roKey: '', secLeft: -1, waitJoin: [], picks: null, pitchSent: false, stickPick: false, lobbyPause: false
  };
  let paneH = null, paneKey = '', lastT = performance.now(), saveAt = 0, hooked = false, ro = null, destroyed = false, sendAt = 0;
  const W = () => K.port ? 400 : 960, H = () => K.port ? 720 : 600;

  function fit(force) {
    const port = (root.clientWidth || 800) < 640;
    if (force || port !== K.port) {
      K.port = port;
      wrap.style.width = `min(100%, ${W()}px, calc((100dvh - var(--goff, 250px)) * ${(W() / H()).toFixed(4)}))`;
      wrap.style.aspectRatio = `${W()} / ${H()}`;
      S.style.width = W() + 'px'; S.style.height = H() + 'px';
      S.classList.toggle('port', port);
      if (K.built) { K.roKey = ''; K.ctlKey = ''; K.jdKey = ''; buildGame(); render(true); }
      if (paneKey && paneRe[paneKey]) paneRe[paneKey]();
    }
    const w = wrap.clientWidth;
    if (w) S.style.transform = `scale(${w / W()})`;
    tapFit();
    if (K.built && K.el && K.port) chipFit();
  }
  function tapFit() {
    const r = S.getBoundingClientRect().width, sc = r / W();
    const t = coarse() && sc > 0 ? Math.min(80, Math.max(44, Math.ceil(44 / sc))) : 0;
    if (t === K.tp) return;
    const big = t > 60, was = K.tp > 60;
    K.tp = t; S.style.setProperty('--tp', t + 'px'); S.classList.toggle('tch', t > 0); S.classList.toggle('big', big);
    if (big !== was && K.built) { K.roKey = ''; K.ctlKey = ''; K.jdKey = ''; K.lastLot = ''; buildGame(); render(true); }
  }
  function chipFit() {
    const t = K.el && K.el.chip && K.el.chip.querySelector('.tx'); if (!t) return;
    t.style.fontSize = '';
    if (!K.port) return;
    for (let f = 13, i = 0; i < 4 && (t.scrollHeight > t.clientHeight + 1 || t.scrollWidth > t.clientWidth + 1); i++) t.style.fontSize = (f -= 1) + 'px';
  }
  const paneRe = {};
  const isBoss = () => K.mode !== 'online' || K.role === 'host';

  function hidePane() { paneEl.hidden = true; paneEl.innerHTML = ''; paneH = null; paneKey = ''; }
  function pane(key, html, handler, solid, re) {
    paneKey = key; paneH = handler; paneEl.className = 'dr-pane' + (solid ? ' solid' : '');
    paneEl.innerHTML = html; paneEl.hidden = false;
    if (re) paneRe[key] = re; else delete paneRe[key];
  }
  paneEl.addEventListener('click', e => {
    const el = e.target.closest('[data-p]'); if (!el || !paneH || el.disabled) return;
    snd.tap();
    const p = el.dataset.p;
    if (p.startsWith('set:')) {
      const [, k, v] = p.split(':');
      setOpt(k, typeof OPT0[k] === 'number' ? +v : v);
      if (paneRe[paneKey]) paneRe[paneKey]();
      return;
    }
    paneH(p, el, e);
  });
  const btn = (p, cls, label, sub, dis) => `<button class="dr-btn ${cls}" data-p="${p}"${dis ? ' disabled' : ''}>${label}${sub ? `<small>${sub}</small>` : ''}</button>`;
  const seg = (key, list, cur, dis) => `<div class="dr-seg" role="group">${list.map(([v, l]) => `<button data-p="set:${key}:${v}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}"${dis && dis(v) ? ' disabled' : ''}>${l}</button>`).join('')}</div>`;
  const optRow = (label, sub, key, list, cur, dis) => `<div class="dr-opt dr-os"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span>${seg(key, list, cur, dis)}</div>`;

  function loadAll() { const s = api.load(); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }
  function loadOpt() {
    const s = loadAll(), o = s.opt && typeof s.opt === 'object' ? s.opt : {};
    for (const k in OPT_OK) if (OPT_OK[k].indexOf(o[k]) >= 0) K.opt[k] = o[k];
    if (Array.isArray(s.names)) K.names = s.names.filter(x => typeof x === 'string').slice(0, 4).map(x => drText(x, 16).slice(0, 16));
    const c = s.custom;
    if (c && typeof c === 'object' && Array.isArray(c.list)) {
      const list = []; const seen = new Set();
      for (const x of c.list.slice(0, 80)) { if (typeof x !== 'string') continue; const t = x.normalize('NFC').replace(/\s+/g, ' ').trim(); if (drItemOk(t) && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); list.push(t); } }
      const title = typeof c.title === 'string' ? drText(c.title, 30) : '';
      if (list.length) K.custom = { title, list: list.slice(0, 60) };
    }
    if (K.opt.cat === 'custom' && !(K.custom && K.custom.list.length >= 10)) K.opt.cat = 'football';
  }
  function saveAll() { const s = loadAll(); s.v = 1; s.opt = Object.assign({}, K.opt); s.names = K.names.slice(0, 4); if (K.custom) s.custom = { title: K.custom.title, list: K.custom.list.slice(0, 60) }; api.save(s); }
  function setOpt(k, v) { if (!OPT_OK[k] || OPT_OK[k].indexOf(v) < 0) return; K.opt[k] = v; if (k === 'sealed' && v) K.opt.stick = 0; saveAll(); }
  function stat() { const s = loadAll().stat, o = { games: 0, wins: 0, draws: 0 }; if (s && typeof s === 'object') for (const k in o) { const v = +s[k]; if (isFinite(v) && v >= 0 && v < 1e7) o[k] = Math.floor(v); } return o; }
  function addStat(k) { const s = loadAll(), t = stat(); t[k]++; s.stat = t; api.save(s); }

  const iS = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  function curOk(c) {
    if (!c || typeof c !== 'object' || (c.mode !== 'solo' && c.mode !== 'local') || !(Date.now() - (+c.at || 0) < 864e5)) return null;
    const st = c.st;
    try {
      if (!drOk(st) || ['intro', 'reveal', 'bid', 'sold', 'done', 'decide'].indexOf(st.ph) < 0) return null;
      const n = st.o.n, l = st.lot, solo = c.mode === 'solo', it = CAT_BY.get(st.o.cat);
      if (st.o.judge !== (solo ? 'score' : 'local') || JSON.stringify(st.keys) !== (solo ? '["d0"]' : '["local"]') || (solo && !it)) return null;
      if (st.nm.length !== n || st.nm.some(x => typeof x !== 'string' || x.length > 16) || st.bots.length !== n || st.bots.some((b, q) => solo ? (q ? LEVELS.indexOf(b) < 0 : b !== null) : b !== null)) return null;
      if (!Array.isArray(st.bt) || st.bt.length !== n || !iS(st.op, 0, n - 1) || typeof st.t !== 'number' || !isFinite(st.t) || !iS(st.ver, 0, 1e9)) return null;
      if (st.deck.some(d => !d || typeof d.r !== 'number' || !isFinite(d.r) || (it ? !iS(d.k, 0, it.items.length - 1) : !(typeof d.k === 'string' && drItemOk(d.k))))) return null;
      const seen = new Set();
      for (const p of st.P) { if (!iS(p.m, 0, DM) || p.ro.some(x => !iS(x.p, 0, DM) || seen.has(x.c) || !seen.add(x.c)) || p.m + p.ro.reduce((a, x) => a + x.p, 0) !== DM) return null; }
      if (st.ph === 'decide') return st.J && st.J.m === 'local' && !l && seen.size === st.D ? c : null;
      if (st.J || (st.last !== null && (typeof st.last !== 'object' || !iS(st.last.c, 0, st.dn - 1)))) return null;
      if (!l) return st.ph === 'intro' || st.ph === 'done' ? c : null;
      if (!iS(l.c, 0, st.D - 1) || l.c !== st.dn - 1 || !iS(l.op, 0, n - 1) || !iS(l.h, 0, DM) || !iS(l.hb, -1, n - 1) || !iS(l.turn, -1, n - 1) || !iS(l.auto, -1, n - 1) || !Array.isArray(l.lg)) return null;
      if (l.auto < 0 && !(Array.isArray(l.inn) && l.inn.length === n && l.inn.every(x => typeof x === 'boolean'))) return null;
      if (l.auto < 0 && st.o.sealed && !(Array.isArray(l.sb) && l.sb.length === n && l.sb.every(x => x === null || iS(x, 0, DM)))) return null;
      if (st.ph === 'bid' && l.auto < 0 && !st.o.sealed && !(l.turn >= 0 && l.inn[l.turn])) return null;
      return c;
    } catch (e) { return null; }
  }
  const loadCur = () => curOk(loadAll().cur);
  function saveCur() {
    if (!K.eng || (K.mode !== 'solo' && K.mode !== 'local')) return;
    const s = loadAll();
    if (K.eng.over || K.eng.st.ph === 'over') { if (!s.cur) return; delete s.cur; } else s.cur = { mode: K.mode, at: Date.now(), st: K.eng.st };
    api.save(s);
  }
  function dropCur() { const s = loadAll(); if (s.cur) { delete s.cur; api.save(s); } }
  function resumeCur() {
    const c = loadCur(); if (!c) { dropCur(); return showMenu(); }
    stopGame(); K.mode = c.mode; K.role = 'local'; K.opt.mode = c.mode;
    if (c.mode === 'solo') { K.seat = 0; K.key = 'd0'; } else { K.seat = 'all'; K.key = 'local'; }
    K.fromSave = true; K.eng = drEngine(JSON.parse(JSON.stringify(c.st)));
    try { begin(); } catch (e) { dropCur(); showMenu(); }
  }

  function showMenu() {
    stopGame(); K.mode = 'menu'; K.role = 'local';
    const st = stat(), cur = loadCur();
    pane('menu', `<div class="dr-box"><div class="dr-logo">${LOGO}</div><p class="dr-kick">${L('Auction party game')}</p><h2>The $20 Draft</h2><p>${L('Pick a category. Everyone gets $20 and 5 empty slots. Names are revealed one at a time: bid, pass, and draft the best line-up.')}</p>
      ${cur ? btn('cur', 'gold', L('Resume the draft'), esc(L(cur.mode === 'solo' ? 'Play vs computer' : 'Pass and play')) + ' · ' + esc(L('Reveal {k} of {n}', { k: cur.st.dn, n: cur.st.D }))) : ''}
      ${btn('solo', cur ? 'blue' : 'gold', L('Play vs computer'), L('Easy to Hardest'))}
      <div class="dr-brow">${btn('local', 'blue', L('Pass and play'), L('2 to 4 on one device'))}${btn('online', 'green', L('Online party'), L('Draft with friends, others vote'))}</div>
      ${btn('how', 'sm', L('How it works'))}
      <div class="dr-stat"><span>${L('Drafts: {n}', { n: st.games })}</span><span>${L('Wins: {n}', { n: st.wins })}</span><span>${L('Draws: {n}', { n: st.draws })}</span></div></div>`, a => {
      if (a === 'cur') return resumeCur();
      if (a === 'solo' || a === 'local') { K.opt.mode = a; saveAll(); showSetup(); }
      else if (a === 'online') startOnline();
      else if (a === 'how') showHow(showMenu);
    }, true, () => showMenu());
  }
  function showHow(back) {
    const R = [
      [L('Pick a category'), L('Everyone agrees on a theme: footballers, superheroes, foods for a dinner, a zombie survival team, or your own list.')],
      [L('$20 and 5 slots'), L('Each drafter starts with $20 of play money and 5 empty slots. Money left at the end is worth nothing.')],
      [L('Blind reveals'), L('Names are flipped one at a time: 10 for two drafters, 15 for three, 20 for four. The counter shows how many are left, never who.')],
      [L('Bid or pass'), L('The opener (it takes turns) bids first. Then each drafter in turn raises by at least $1 or passes. A pass is final for that name. The last bidder standing pays and keeps the name.')],
      [L('Nobody wants it?'), L('If everyone passes before any bid, the name goes free to the drafter with the most empty slots (the opener first on a tie).')],
      [L('Out of money or slots'), L('With $0 you cannot bid, so you take leftover names for free. A full roster is out, and once only one drafter has empty slots, every name left goes to them for free.')],
      [L('Stick it on your opponent'), L('Optional rule: the opener can push a name straight onto an opponent’s roster for $0.')],
      [L('Sealed bids'), L('Optional rule: everyone bids once in secret, the highest bid wins (the opener first on a tie).')],
      [L('Judge the line-ups'), L('Online with three or more people, everyone votes (not for yourself). With two people, argue it out and agree on a winner or call it a draw. Against the computer, every name has a hidden rating and the higher total wins.')]
    ];
    pane('how', `<div class="dr-box wide"><p class="dr-kick">The $20 Draft</p><h3>${L('How it works')}</h3><div class="dr-how">${R.map((r, i) => `<div><i>${i + 1}</i><span><b>${r[0]}${/[.?!]$/.test(r[0]) ? '' : '.'}</b> ${r[1]}</span></div>`).join('')}</div><p style="font-size:13px">${L('Keys: 1, 2 and 5 raise, A goes all in, P passes, Esc opens the menu.')}</p>${btn('back', 'gold', L('Got it'))}</div>`, () => back(), true, () => showHow(back));
  }

  function catGrid(sel, allowCustom) {
    const ids = ['random'].concat(CAT.map(c => c.id), ['custom']);
    return `<div class="dr-cg">${ids.map(id => `<button class="dr-ct${sel === id ? ' on' : ''}" data-p="cat:${id}"${id === 'custom' && !allowCustom ? ' disabled' : ''}><span class="ci" style="background:${CTINT[id]}">${icon(id)}</span><span>${id === 'custom' && K.custom && K.custom.title ? esc(K.custom.title) : L(CNAME[id])}</span></button>`).join('')}</div>`;
  }
  const tmList = online => [[6, '6 s'], [10, '10 s'], [15, '15 s']].concat(online ? [] : [[0, L('Off')]]);
  function showSetup(err) {
    const o = K.opt, solo = o.mode === 'solo', local = o.mode === 'local', online = o.mode === 'online';
    const nd = solo ? o.opp + 1 : o.n;
    if (online && o.tm === 0) o.tm = 10;
    let who = '';
    if (local) {
      const nm = []; for (let s = 0; s < o.n; s++) nm.push(K.names[s] || L('Player {n}', { n: s + 1 }));
      who = `<p class="dr-lab">${L('Drafters')}</p>${nm.map((x, s) => `<div class="dr-opt">${avatar(x, s)}<input class="dr-inp" data-nm="${s}" maxlength="16" value="${esc(x)}" aria-label="${esc(L('Name of drafter {n}', { n: s + 1 }))}" autocomplete="off" spellcheck="false"></div>`).join('')}`;
    }
    if (online) {
      const pl = K.players;
      if (!K.picks || K.picks.length !== o.n) K.picks = pl.slice(0, Math.min(o.n, pl.length)).map(p => p.id);
      who = `<p class="dr-lab">${L('Who drafts? Tap to choose ({k} of {n})', { k: K.picks.length, n: o.n })}</p><div class="dr-pl">${pl.map((p, i) => `<button data-p="pk:${i}" class="${K.picks.indexOf(p.id) >= 0 ? 'on' : ''}">${avatar(p.name, i)}<span translate="no">${esc(p.name)}</span></button>`).join('')}</div><p style="font-size:12.5px;margin-top:8px">${K.botsOn ? L('Empty drafter seats are played by the computer. Everyone else votes.') : L('Everyone who does not draft votes for the best line-up.')}</p>`;
    }
    const cat = o.cat === 'custom' && !(K.custom && K.custom.list.length >= DK * nd) ? 'football' : o.cat;
    pane('setup', `<div class="dr-box wide su"><p class="dr-kick">${solo ? L('Play vs computer') : local ? L('Pass and play') : L('Online party')}</p><h3>${L('Set up the draft')}</h3>
      <div class="dr-cols"><div><p class="dr-lab">${L('Category')}</p>${catGrid(cat, !solo)}${solo ? `<p style="font-size:12px;margin:6px 0 0">${L('Custom lists need human judges: play them in pass and play or online.')}</p>` : ''}</div><div>
      ${solo ? optRow(L('Opponents'), '', 'opp', [[1, '1'], [2, '2'], [3, '3']], o.opp) + optRow(L('Computer level'), '', 'lvl', LEVELS.map(l => [l, L(LVN[l])]), o.lvl) : optRow(L('Drafters'), L('$20 and 5 slots each'), 'n', [[2, '2'], [3, '3'], [4, '4']], o.n)}
      ${optRow(L('Time to decide'), '', 'tm', tmList(online), o.tm)}
      ${optRow(L('Bidding'), '', 'sealed', [[0, L('Open')], [1, L('Sealed')]], o.sealed)}
      ${optRow(L('Stick it on your opponent'), L('The opener can give a name away for $0'), 'stick', [[0, L('Off')], [1, L('On')]], o.stick, v => o.sealed && v === 1)}
      ${who}
      <p class="dr-err">${err ? esc(err) : ''}</p>
      ${btn('go', 'gold', L('Start the draft'), L('{d} drafters · {r} reveals', { d: nd, r: DK * nd }))}
      <div class="dr-brow">${online ? btn('lobby', 'sm', L('Back to lobby')) + btn('leave', 'sm red', L('Leave')) : btn('back', 'sm', L('Back'))}</div></div></div></div>`, a => {
      if (a.startsWith('cat:')) { const c = a.slice(4); if (c === 'custom') return showCustom(); setOpt('cat', c); return showSetup(); }
      if (a.startsWith('pk:')) { const p = K.players[+a.slice(3)]; if (!p) return; const i = K.picks.indexOf(p.id); if (i >= 0) K.picks.splice(i, 1); else { if (K.picks.length >= o.n) K.picks.shift(); K.picks.push(p.id); } return showSetup(); }
      if (a === 'back') return showMenu();
      if (a === 'lobby') return startOnline();
      if (a === 'leave') return leaveToMenu();
      if (a === 'go') {
        if (local) { const ins = [...paneEl.querySelectorAll('[data-nm]')]; K.names = ins.map((x, i) => { const t = drText(x.value, 16).trim(); return t || L('Player {n}', { n: i + 1 }); }); saveAll(); }
        if (cat !== o.cat) setOpt('cat', cat);
        if (online && K.picks.length < 2 && !K.botsOn) return showSetup(L('Choose at least two drafters, or turn on bots in the lobby.'));
        startMatch();
      }
    }, true, () => { const keep = [...paneEl.querySelectorAll('[data-nm]')].map(x => x.value); if (keep.length) K.names = keep.map((x, i) => drText(x, 16) || K.names[i] || ''); showSetup(err); });
    paneEl.querySelectorAll('[data-nm]').forEach(inp => { inp.addEventListener('keydown', e => e.stopPropagation()); inp.addEventListener('input', () => { const s = +inp.dataset.nm; K.names[s] = inp.value.slice(0, 16); }); });
  }
  function showCustom(msg) {
    const c = K.custom || { title: '', list: [] }, need = DK * (K.opt.mode === 'solo' ? K.opt.opp + 1 : K.opt.n);
    pane('custom', `<div class="dr-box"><p class="dr-kick">${L('Custom list')}</p><h3>${L('Type your own names')}</h3><p style="font-size:13px">${L('One name per line, at least {n} for this draft (up to 60). Keep it kind: no classmates, teachers or anyone you know personally.', { n: need })}</p>
      <input class="dr-inp" data-ct maxlength="30" placeholder="${esc(L('Category name, for example Pizza toppings'))}" value="${esc(c.title)}" style="margin:6px 0" autocomplete="off" spellcheck="false">
      <textarea class="dr-ta" data-cl rows="9" style="min-height:190px" placeholder="${esc(L('Pepperoni\nMushrooms\nPineapple\n...'))}" spellcheck="false">${esc(c.list.join('\n'))}</textarea>
      <p class="dr-err" data-ce>${msg ? esc(msg) : ''}</p><p style="font-size:13px;margin:2px 0" data-cc></p>
      <div class="dr-brow">${btn('save', 'gold', L('Use this list'))}${btn('cancel', 'sm', L('Cancel'))}</div></div>`, a => {
      if (a === 'cancel') return showSetup();
      if (a === 'save') {
        const r = parseList(); const ti = drText(paneEl.querySelector('[data-ct]').value, 30);
        if (r.list.length < need) { snd.bad(); paneEl.querySelector('[data-ce]').textContent = L('Add at least {n} names ({k} so far).', { n: need, k: r.list.length }) + (r.bad ? ' ' + L('{n} names were not allowed and were left out.', { n: r.bad }) : ''); return; }
        K.custom = { title: ti, list: r.list }; setOpt('cat', 'custom'); saveAll();
        showSetup(r.bad ? L('{n} names were not allowed and were left out.', { n: r.bad }) : '');
      }
    }, true);
    const ta = paneEl.querySelector('[data-cl]'), cc = paneEl.querySelector('[data-cc]');
    const upd = () => { const r = parseList(); cc.textContent = L('{n} names', { n: r.list.length }) + (r.bad ? ' · ' + L('{n} not allowed', { n: r.bad }) : '') + (r.dup ? ' · ' + L('{n} repeated', { n: r.dup }) : ''); };
    paneEl.querySelectorAll('.dr-inp,.dr-ta').forEach(x => { x.addEventListener('keydown', e => e.stopPropagation()); });
    ta.addEventListener('input', upd); upd();
  }
  function parseList() {
    const ta = paneEl.querySelector('[data-cl]'), raw = ta ? ta.value : '';
    const list = [], seen = new Set(); let bad = 0, dup = 0;
    for (const x of raw.split(/\n|,|;/)) {
      const t = x.normalize('NFC').replace(/\s+/g, ' ').trim(); if (!t) continue;
      if (!drItemOk(t)) { bad++; continue; }
      if (seen.has(t.toLowerCase())) { dup++; continue; }
      seen.add(t.toLowerCase()); if (list.length < 60) list.push(t);
    }
    return { list, bad, dup };
  }

  function stopGame() {
    K.tok++; K.eng = null; K.view = null; K.built = false; K.fromSave = false; G.hidden = true; G.innerHTML = '';
    K.lastEv = -1; K.lastDn = -1; K.lastLot = ''; K.ctlKey = ''; K.jdKey = ''; K.roKey = ''; K.hand = -1; K.handOk = -1; K.overDone = false; K.showSc = false; K.paused = false; K.menuOpen = false; K.pitchSent = false;
    handEl.hidden = true; chatEl.hidden = true; K.chatOpen = false; banEl.hidden = true; tkEl.innerHTML = '';
  }
  function pickCat() { const o = K.opt; return o.cat === 'random' ? CAT[Math.floor(Math.random() * CAT.length)].id : o.cat; }
  function startMatch() {
    const o = K.opt, cat = pickCat(), ct = cat === 'custom' ? (K.custom.title || '') : '', list = cat === 'custom' ? K.custom.list.slice() : null;
    const base = { cat, ct, list, tm: o.tm * 1000, stick: !!o.stick, sealed: !!o.sealed };
    if (o.mode === 'online') return hostStartMatch(base);
    stopGame();
    K.mode = o.mode; K.role = 'local';
    if (o.mode === 'solo') {
      const n = o.opp + 1, me = myName(), bn = botNames(o.opp, [me]);
      const st = drNew(Object.assign(base, { n, names: [me].concat(bn), bots: [null].concat(bn.map(() => o.lvl)), keys: ['d0'], judge: 'score' }));
      K.seat = 0; K.key = 'd0'; K.eng = drEngine(st);
    } else {
      const n = o.n, nm = []; for (let s = 0; s < n; s++) nm.push(K.names[s] || L('Player {n}', { n: s + 1 }));
      const st = drNew(Object.assign(base, { n, names: nm, bots: [], keys: ['local'], judge: 'local' }));
      K.seat = 'all'; K.key = 'local'; K.eng = drEngine(st);
    }
    begin();
  }
  function begin() { hidePane(); K.built = true; G.hidden = false; K.ver = -1; buildGame(); refresh(true); }

  function buildGame() {
    const n = K.eng ? K.eng.st.o.n : (K.view ? K.view.n : 2);
    S.classList.toggle('n3', n === 3); S.classList.toggle('n4', n === 4);
    G.innerHTML = `<div class="dr-top"><button class="dr-ib" data-a="menu" aria-label="${esc(L('Menu'))}">${I_MENU}</button><div class="dr-chip" data-r="chip"></div><span class="dr-sp"></span><span class="dr-rv" data-r="rv"></span><div class="dr-deck" data-r="deck"><span class="stk"><i></i><i></i><i></i></span><span data-r="left"></span></div><div class="dr-net" data-r="net" hidden><i></i><span></span></div><button class="dr-ib" data-a="chat" aria-label="${esc(L('Chat'))}" hidden>${I_CHAT}<span class="dot" hidden></span></button></div>
      <div class="dr-side l" data-r="sl"></div>
      <div class="dr-mid" data-r="mid"><div class="dr-cw" data-r="cw"><div class="dr-card nt" data-r="card"><div class="dr-face dr-back">${LOGO}</div><div class="dr-face dr-front" data-r="front"></div></div><div data-r="stamp"></div><div class="dr-gavel" data-r="gavel">${GAVEL}</div><div data-r="ann"></div></div><div class="dr-st" data-r="st" aria-live="polite"></div><div class="dr-tb" data-r="tb"><i></i></div><div class="dr-ctl" data-r="ctl"></div><div class="dr-jd" data-r="jd" hidden></div></div>
      <div class="dr-side r" data-r="sr"></div>`;
    K.el = {}; G.querySelectorAll('[data-r]').forEach(x => { K.el[x.dataset.r] = x; });
    K.lastLot = ''; K.lastEv = -1; K.ctlKey = ''; K.jdKey = ''; K.roKey = ''; K.secLeft = -1;
    const chatB = G.querySelector('[data-a="chat"]'); chatB.hidden = K.mode !== 'online';
    K.el.net.hidden = K.mode !== 'online';
  }
  G.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'menu') { snd.tap(); return openInGame(); }
    if (a === 'chat') { snd.tap(); return toggleChat(); }
    uiAct(a, b);
  });

  function meSeat() {
    const v = K.view; if (!v) return -1;
    if (K.mode === 'local') {
      if (v.sealed) return K.hand;
      return v.lot ? v.lot.turn : -1;
    }
    return typeof K.seat === 'number' ? K.seat : -1;
  }
  function canAct() {
    const v = K.view; if (!v || v.ph !== 'bid' || !v.lot || K.paused) return false;
    const s = meSeat(); if (s < 0 || !v.P[s] || v.P[s].bot) return false;
    if (v.sealed) return !!(v.lot.inn && v.lot.inn[s] && !v.lot.sl[s]) && (K.mode !== 'local' || K.handOk === s);
    return v.lot.turn === s;
  }
  function act(a, who) {
    if (K.role === 'guest') { api.net.send({ t: 'a', a }); return true; }
    if (!K.eng) return false;
    const w = who !== undefined ? who : (/^(bid|pass|stick|seal)$/.test(a.k) ? meSeat() : K.key);
    const ok = K.eng.act(w, a);
    refresh();
    return ok;
  }
  function uiAct(a, b) {
    const v = K.view; if (!v) return;
    if (/^(r1|r2|r5|all|pass|stk|sm|sp|lock)$/.test(a) || a.startsWith('stk:')) {
      if (!canAct()) return;
      const s = meSeat(), m = v.P[s].m, h = v.lot.h;
      if (v.sealed) {
        if (a === 'pass') { snd.pass(); K.sealAmt = 0; if (act({ k: 'pass' }) !== false) afterSeal(); return; }
        if (a === 'lock') { if (K.sealAmt < 1) { snd.pass(); act({ k: 'pass' }); } else { snd.lock(); act({ k: 'seal', b: K.sealAmt }); } afterSeal(); return; }
        const inc = { r1: 1, r2: 2, r5: 5, sm: -1 }[a];
        K.sealAmt = a === 'all' ? m : clamp(K.sealAmt + inc, 0, m);
        snd.tick(true); K.ctlKey = ''; renderCtl(); return;
      }
      if (a === 'pass') { snd.pass(); act({ k: 'pass' }); return; }
      if (a === 'stk') { const t = stickTargets(v, s); if (t.length === 1) { act({ k: 'stick', to: t[0] }); } else { K.stickPick = true; K.ctlKey = ''; renderCtl(); } return; }
      if (a.startsWith('stk:')) { K.stickPick = false; act({ k: 'stick', to: +a.slice(4) }); return; }
      const need = Math.max(1, h + 1), inc = { r1: 1, r2: 2, r5: 5 }[a];
      const bid = a === 'all' ? m : Math.max(need, h + inc);
      if (bid > m || bid < need) { snd.bad(); return; }
      snd.bid(bid - h >= 5); act({ k: 'bid', b: bid });
      return;
    }
    if (a === 'stkx') { K.stickPick = false; K.ctlKey = ''; renderCtl(); return; }
    if (a.startsWith('vote:')) { snd.vote(); act({ k: 'vote', w: +a.slice(5) }); return; }
    if (a.startsWith('agree:')) { snd.vote(); act({ k: 'agree', w: +a.slice(6) }); return; }
    if (a.startsWith('decide:')) { act({ k: 'decide', w: +a.slice(7) }); return; }
    if (a === 'pitch' || a === 'pskip') {
      const ta = G.querySelector('.dr-ta'), tx = a === 'pskip' ? '' : (ta ? ta.value : '');
      if (a === 'pitch' && !tx.trim()) { snd.bad(); if (ta) ta.focus(); return; }
      snd.lock(); K.pitchSent = true; act({ k: 'pitch', tx }); K.jdKey = ''; renderJudge(); return;
    }
    if (a === 'sc') { snd.tap(); K.showSc = !K.showSc; K.roKey = ''; K.jdKey = ''; render(true); return; }
    if (a === 'again') { snd.tap(); if (K.mode === 'online') { if (K.role === 'host') showSetupOnline(); else api.net.send({ t: 'a', a: { k: '_again' } }); } else startMatch(); return; }
    if (a === 'setup') { snd.tap(); if (K.mode === 'online') { if (K.role === 'host') showSetupOnline(); } else { const m = K.mode; stopGame(); K.opt.mode = m; showSetup(); } return; }
    if (a === 'lobbyx') { snd.tap(); if (K.role === 'host') startOnline(); return; }
    if (a === 'quit') { snd.tap(); leaveToMenu(); return; }
  }
  function afterSeal() {
    K.sealAmt = 0;
    if (K.mode === 'local') { K.handOk = -1; K.hand = -1; nextHand(); }
    K.ctlKey = ''; renderCtl();
  }
  const stickTargets = (v, s) => { const t = []; for (let q = 0; q < v.n; q++) if (q !== s && v.P[q].ro.length < DK) t.push(q); return t; };

  function refresh(force) {
    const e = K.eng; if (!e) return;
    if (!force && e.ver === K.ver) return;
    K.ver = e.ver;
    K.view = e.view(K.mode === 'local' ? 'all' : K.seat, K.key); K.vAt = performance.now();
    render(false);
    if (K.mode === 'online' && K.role === 'host') { sendViews(); saveHost(); } else if (K.mode === 'solo' || K.mode === 'local') saveCur();
  }
  function left() { const v = K.view; return v && v.t >= 0 ? Math.max(0, v.t - (K.paused || (K.menuOpen && K.mode !== 'online') ? 0 : performance.now() - K.vAt)) : -1; }
  function render(force) {
    const v = K.view; if (!v || !K.built || !K.el) return;
    renderTop(v); renderRosters(v, force); renderCard(v, force); renderStatus(v); renderCtl(); renderJudge();
    if (K.mode === 'local' && v.sealed) nextHand();
    if (v.ph === 'over' && !K.overDone) { K.overDone = true; onOver(v); }
    if (v.ph !== 'over') K.overDone = false;
  }
  function renderTop(v) {
    const ci = CTINT[v.cat] || CTINT.custom;
    const chip = `<span class="ci" style="background:${ci}">${icon(v.cat)}</span><span class="tx">${esc(catTitle(v.cat, v.ct))}</span>`;
    if (K.el.chip.dataset.k !== chip) { K.el.chip.innerHTML = chip; K.el.chip.dataset.k = chip; chipFit(); }
    const done = /^(done|pitch|vote|count|agree|decide|over)$/.test(v.ph);
    G.classList.toggle('jd', done && v.ph !== 'done');
    K.el.rv.textContent = done ? L('Draft complete') : v.dn ? L('Reveal {k} of {n}', { k: v.dn, n: v.D }) : L('{n} reveals', { n: v.D });
    K.el.left.innerHTML = `<b>${v.D - v.dn}</b> ${esc(L('left'))}`;
    K.el.deck.style.visibility = done ? 'hidden' : '';
    K.el.deck.title = L('Names still in the deck: {n}', { n: v.D - v.dn });
  }
  function order(v) {
    const n = v.n, me = typeof K.seat === 'number' && K.mode !== 'local' && K.seat >= 0 ? K.seat : 0, o = [];
    for (let i = 0; i < n; i++) o.push((me + i) % n);
    return o;
  }
  function rosterHtml(v, s, cp) {
    const p = v.P[s], lot = v.lot, turn = v.ph === 'bid' && lot && (v.sealed ? lot.inn && lot.inn[s] && !(lot.sl && lot.sl[s]) : lot.turn === s);
    const win = v.J && v.J.res && v.J.res.w.indexOf(s) >= 0;
    const sc = scoreOn(v), rs = sc ? p.ro.map(x => itemRating(v.cat, x[0])) : null;
    const tag = p.bot ? (K.port ? L(LVN[p.bot] || 'Hard') : L('Computer · {l}', { l: L(LVN[p.bot] || 'Hard') })) : s === K.seat && K.mode !== 'local' ? L('You') : (v.J && v.J.res && v.ph === 'over' ? '' : '');
    const hi = lot && lot.hb === s && v.ph === 'bid' && !v.sealed ? `<span class="dr-hi">${L('HIGH {m}', { m: money(lot.h) })}</span>` : '';
    const vb = v.J && v.J.sh && (v.ph === 'count' || v.ph === 'over') && v.J.m === 'vote' ? `<span class="dr-vb">${((k) => k === 1 ? L('1 vote') : L('{n} votes', { n: k }))(v.J.sh.filter(w => w === s).length)}</span>` : '';
    const slots = [];
    for (let i = 0; i < DK; i++) {
      const x = p.ro[i];
      if (!x) { slots.push(`<div class="dr-sl e">${i + 1}</div>`); continue; }
      const pr = x[1] > 0 ? `<span class="pr">${money(x[1])}</span>` : `<span class="pr ${x[2] === 'stick' ? 'k' : 'f'}" title="${esc(x[2] === 'stick' ? L('STUCK') : L('FREE'))}">${K.port ? money(0) : x[2] === 'stick' ? L('STUCK') : L('FREE')}</span>`;
      slots.push(`<div class="dr-sl" data-sl="${s}:${i}"><span class="nm" translate="no">${esc(itemName(v.cat, x[0]))}</span>${sc && rs[i] != null ? `<span class="rt">★ ${rs[i]}</span>` : ''}${pr}</div>`);
    }
    const tot = sc ? `<div class="dr-tot">${L('Rating total: {n}', { n: rs.reduce((a, b) => a + (b || 0), 0) })}</div>` : '';
    return `<div class="dr-ro${cp ? ' cp' : ''}${turn ? ' turn' : ''}${win && v.ph === 'over' ? ' win' : ''}" data-ro="${s}">${hi}${vb}<div class="dr-rh">${avatar(p.nm, s, !!p.bot)}<div class="dr-rn"><b translate="no">${esc(p.nm)}</b><small>${esc(tag || (K.port ? p.ro.length + '/' + DK : L('{n} of 5 slots filled', { n: p.ro.length })))}</small></div>${win && v.ph === 'over' ? `<span style="width:28px;flex:none">${I_CROWN}</span>` : ''}<span class="dr-mo${p.m ? '' : ' zero'}">${money(p.m)}</span></div><div class="dr-sls">${slots.join('')}</div>${tot}</div>`;
  }
  const scoreOn = v => v.cat !== 'custom' && (K.showSc || (v.ph === 'over' && v.judge === 'score'));
  function renderRosters(v, force) {
    const o = order(v), Lh = [o[0]], Rh = [o[1]];
    if (v.n >= 3) Lh.push(o[2]); if (v.n >= 4) Rh.push(o[3]);
    const key = JSON.stringify([v.P, v.lot && [v.lot.turn, v.lot.hb, v.lot.h, v.lot.sl, v.lot.inn], v.ph, v.J && [v.J.sh, v.J.res], K.showSc, K.port, lang()]);
    if (!force && key === K.roKey) return;
    K.roKey = key;
    const cp = v.n >= 3;
    K.el.sl.innerHTML = Lh.map(s => rosterHtml(v, s, cp)).join('');
    K.el.sr.innerHTML = Rh.map(s => rosterHtml(v, s, cp)).join('');
    if (K.flyHide) { const el = G.querySelector(`[data-sl="${K.flyHide}"]`); if (el) el.classList.add('hide'); }
  }
  function renderCard(v, force) {
    const lot = v.lot, el = K.el, judging = /^(pitch|vote|count|agree|decide|over)$/.test(v.ph);
    el.cw.hidden = judging; el.tb.hidden = judging; el.ctl.hidden = judging; el.st.hidden = judging && v.ph !== 'over' ? false : judging;
    if (judging) { el.st.hidden = true; return; }
    const c = lot ? lot.c : (v.last && v.ph === 'sold' ? v.last.c : null);
    const lk = c == null ? 'none:' + v.ph : v.dn + ':' + JSON.stringify(c);
    if (lk !== K.lastLot) {
      const fresh = K.lastLot === '' && !force ? false : true;
      K.lastLot = lk; K.stickPick = false; K.sealAmt = 0;
      el.stamp.innerHTML = ''; el.gavel.classList.remove('go'); el.ann.innerHTML = '';
      if (c == null) { el.card.className = 'dr-card nt'; }
      else {
        const nm = itemName(v.cat, c), ci = CTINT[v.cat] || CTINT.custom;
        el.front.innerHTML = `<span class="no">#${v.dn}</span><span class="ci" style="background:${ci}">${icon(v.cat)}</span><span class="nm" translate="no" style="font-size:${nameFont(nm, K.port || K.tp > 60)}px">${esc(nm)}</span><span class="ct">${esc(catTitle(v.cat, v.ct))}</span>`;
        const live = v.ph === 'reveal' && fresh;
        el.card.className = 'dr-card nt';
        if (live) {
          snd.deal();
          el.cw.animate([{ transform: 'translate(160px,-200px) rotate(18deg) scale(.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.3,1)' });
          void el.card.offsetWidth;
          K.flipT = setTimeout(() => { if (!K.el || K.el.card !== el.card) return; el.card.className = 'dr-card up'; snd.flip(); }, 420);
        } else { void el.card.offsetWidth; el.card.className = 'dr-card nt up'; }
      }
    }
    if (v.ph === 'intro') {
      const op = v.f, p = v.P[op];
      const ak = 'intro';
      if (el.ann.dataset.k !== ak) { el.ann.dataset.k = ak; el.ann.innerHTML = `<div class="dr-ann"><b>${esc(catTitle(v.cat, v.ct))}</b><span>${esc(L('$20 each · 5 slots · {n} reveals', { n: v.D }))}</span><span>${esc(L('{name} opens first', { name: p.nm }))}</span></div>`; }
    } else if (el.ann.dataset.k === 'intro') { el.ann.dataset.k = ''; el.ann.innerHTML = ''; }
    if (K.lastEv < 0) K.lastEv = v.ev;
    else if (v.ev !== K.lastEv) { K.lastEv = v.ev; if (v.ph === 'sold' && v.last) sold(v); }
  }
  function sold(v) {
    const L0 = v.last, el = K.el, who = v.P[L0.s].nm;
    const lab = L0.how === 'bid' ? [L('SOLD'), L('{m} to {name}', { m: money(L0.p), name: who }), ''] : L0.how === 'stick' ? [L('STUCK!'), L('Free for {name}', { name: who }), 'k'] : L0.how === 'nobody' ? [L('NO BIDS'), L('Free for {name}', { name: who }), 'f'] : [L('FREE'), L('Goes to {name}', { name: who }), 'g'];
    el.stamp.innerHTML = `<div class="dr-stamp ${lab[2]}">${esc(lab[0])}<small translate="no">${esc(lab[1])}</small></div>`;
    if (L0.how === 'bid') {
      el.gavel.classList.remove('go'); void el.gavel.offsetWidth; el.gavel.classList.add('go');
      setTimeout(() => { if (!destroyed) { snd.hammer(); wrap.classList.remove('dr-shake'); void wrap.offsetWidth; wrap.classList.add('dr-shake'); } }, 330);
      if (v.sealed && L0.sb) { const bits = L0.sb.map((b, s) => b == null ? null : v.P[s].nm + ' ' + money(b)).filter(Boolean); if (bits.length) toastTk(L('Sealed bids: {list}', { list: bits.join(' · ') })); }
    } else if (L0.how === 'stick') snd.stick(); else snd.free();
    const slotI = v.P[L0.s].ro.length - 1, key = L0.s + ':' + slotI;
    K.flyHide = key;
    const tgt = G.querySelector(`[data-sl="${key}"]`); if (tgt) tgt.classList.add('hide');
    const tok = K.tok;
    setTimeout(() => {
      if (destroyed || tok !== K.tok || !K.el) return;
      const t2 = G.querySelector(`[data-sl="${key}"]`), card = K.el.cw;
      K.flyHide = null;
      if (!t2 || !card) return;
      const sr = S.getBoundingClientRect(), sc = sr.width / W(), a = card.getBoundingClientRect(), b = t2.getBoundingClientRect();
      const f = document.createElement('div'); f.className = 'dr-fly';
      f.style.cssText = `left:${(a.left - sr.left) / sc}px;top:${(a.top - sr.top) / sc}px;width:${a.width / sc}px;height:${a.height / sc}px;font-size:${K.port ? 18 : 24}px`;
      f.textContent = itemName(v.cat, L0.c); f.setAttribute('translate', 'no');
      S.append(f);
      const dx = (b.left - a.left) / sc, dy = (b.top - a.top) / sc, sx = b.width / a.width, sy = b.height / a.height;
      const an = f.animate([{ transform: 'none', transformOrigin: '0 0' }, { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})`, transformOrigin: '0 0', opacity: .9 }], { duration: 460, easing: 'cubic-bezier(.5,0,.3,1)' });
      K.el.card.className = 'dr-card nt'; K.el.stamp.innerHTML = '';
      an.onfinish = () => { f.remove(); t2.classList.remove('hide'); t2.classList.add('new'); };
      setTimeout(() => { f.remove(); t2.classList.remove('hide'); }, 900);
    }, L0.how === 'bid' ? 1250 : 900);
  }
  function renderStatus(v) {
    const el = K.el.st, lot = v.lot, P = v.P;
    let h = '';
    const nm = s => `${avatar(P[s].nm, s, !!P[s].bot)}<span translate="no">${esc(P[s].nm)}</span>`;
    const me = meSeat(), mine = s => s === me && K.mode !== 'local';
    if (v.ph === 'intro') h = esc(L('Get ready…'));
    else if (v.ph === 'reveal') h = esc(L('Revealing…'));
    else if (v.ph === 'bid' && lot) {
      if (v.sealed) {
        const k = lot.sl.filter(Boolean).length, all = lot.inn.filter(Boolean).length;
        h = (lot.mine != null ? esc(L('You bid {m}.', { m: money(lot.mine) })) + ' ' : '') + esc(L('Sealed bids: {k} of {n} locked in', { k, n: all }));
      } else {
        const t = lot.turn, last = lot.lg && lot.lg.length ? lot.lg[lot.lg.length - 1] : null;
        const hi = lot.hb >= 0 ? L('High bid {m} by {name}', { m: money(lot.h), name: P[lot.hb].nm }) : '';
        const going = lastBid(v);
        if (going && left() >= 0 && left() < 3000) h = `<span class="go">${esc(left() < 1500 ? L('Going twice…') : L('Going once…'))}</span> <em>${esc(money(lot.h))}</em>`;
        else if (mine(t)) h = lot.hb >= 0 ? `${esc(hi)} · <em>${esc(L('Your turn: raise or pass'))}</em>` : `<em>${esc(L('Your turn to open: bid or pass'))}</em>`;
        else if (t >= 0) h = `${nm(t)} ${esc(P[t].bot ? L('is thinking…') : lot.hb < 0 ? L('opens the bidding') : L('can raise or pass'))}${lot.hb >= 0 ? ' · ' + esc(hi) : ''}`;
        if (last && last[1] === 0 && !going && t >= 0 && !mine(t)) h = `${esc(L('{name} passed.', { name: P[last[0]].nm }))} ${h}`;
      }
    } else if (v.ph === 'sold' && v.last) {
      const x = v.last, n2 = P[x.s].nm;
      h = esc(x.how === 'bid' ? L('{name} buys it for {m}', { name: n2, m: money(x.p) }) : x.how === 'stick' ? L('{op} sticks it on {name}', { op: P[x.op] ? P[x.op].nm : '', name: n2 }) : x.how === 'nobody' ? L('Nobody bid: free for {name}', { name: n2 }) : x.how === 'broke' ? L('Nobody has money left: free for {name}', { name: n2 }) : L('Only {name} has empty slots: free', { name: n2 }));
    } else if (v.ph === 'done') h = esc(L('The draft is over!'));
    if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h ? `<span>${h}</span>` : ''; }
  }
  const lastBid = v => { const lot = v.lot; if (!lot || v.sealed || lot.hb < 0 || v.ph !== 'bid') return false; let others = 0; for (let s = 0; s < v.n; s++) if (lot.inn[s] && s !== lot.hb && v.P[s].m >= lot.h + 1) others++; return others === 1; };
  function renderCtl() {
    const v = K.view, el = K.el && K.el.ctl; if (!v || !el || el.hidden) return;
    const lot = v.lot, s = meSeat(), can = canAct(), P = v.P;
    const local = K.mode === 'local', spect = K.mode === 'online' && K.seat < 0;
    const m = s >= 0 && P[s] ? P[s].m : 0, h = lot ? lot.h : 0, need = Math.max(1, h + 1);
    const key = JSON.stringify([v.ph, lot && [lot.turn, lot.h, lot.hb, lot.sl, lot.acted, lot.op], s, can, m, K.sealAmt, K.stickPick, K.port, K.handOk, lang(), spect]);
    if (key === K.ctlKey) return;
    K.ctlKey = key;
    const kb = k => K.port || coarse() ? '' : `<kbd>${k}</kbd>`;
    el.classList.toggle('kb', !(K.port || coarse()));
    if (spect) { el.innerHTML = `<div class="dr-wait">${esc(L('You are a voter: watch the draft, chat, and vote at the end.'))}</div>`; return; }
    if (v.sealed) {
      const dis = !can ? ' disabled' : '';
      const mineB = lot && lot.mine != null;
      el.innerHTML = `<div class="dr-row sr"><button class="dr-b ghost"${dis} data-a="sm" aria-label="${esc(L('Lower by {m}', { m: '$1' }))}">−$1</button><div class="dr-sv" aria-live="polite">${money(mineB ? lot.mine : K.sealAmt)}</div><button class="dr-b p1"${dis} data-a="r1">+$1${kb('1')}</button><button class="dr-b p2"${dis} data-a="r2">+$2${kb('2')}</button><button class="dr-b p5"${dis} data-a="r5">+$5${kb('5')}</button><button class="dr-b all"${dis} data-a="all"><span${L('All in').length > 6 ? ' class="lg"' : ''}>${esc(L('All in'))}</span>${kb('A')}</button></div>
        <div class="dr-row"><button class="dr-b pass sm"${dis} data-a="pass">${esc(L('Pass'))}${kb('P')}</button><button class="dr-b lock sm"${dis} data-a="lock">${esc(K.sealAmt >= 1 ? L('Lock in {m}', { m: money(K.sealAmt) }) : L('Lock in $0 (pass)'))}${kb('Enter')}</button></div>
        <div class="dr-wait">${esc(mineB ? L('Locked in. Waiting for the others…') : can ? L('Secret bid: the highest bid wins, the opener first on a tie.') : v.ph === 'bid' && lot && s >= 0 && !(lot.inn && lot.inn[s]) ? L('You cannot bid on this one.') : '')}</div>`;
      fitBtns(el);
      return;
    }
    if (K.stickPick && can) {
      el.innerHTML = `<div class="dr-wait">${esc(L('Stick it on who?'))}</div><div class="dr-row">${stickTargets(v, s).map(t => `<button class="dr-b stk" data-a="stk:${t}">${avatar(P[t].nm, t, !!P[t].bot)}<span translate="no">${esc(P[t].nm)}</span></button>`).join('')}</div><div class="dr-row"><button class="dr-b ghost" data-a="stkx">${esc(L('Cancel'))}</button></div>`;
      fitBtns(el);
      return;
    }
    const d = x => !can || x > m || x < need ? ' disabled' : '';
    const r = inc => Math.max(need, h + inc);
    const canStick = can && v.stick && lot && s === lot.op && !lot.acted && lot.hb < 0 && stickTargets(v, s).length;
    let wait = '';
    if (!can && v.ph === 'bid' && lot && s >= 0) wait = P[s].ro.length >= DK ? L('Your roster is full.') : P[s].m < need ? L('Not enough money to bid on this one.') : !(lot.inn && lot.inn[s]) ? L('You passed on this one.') : '';
    if (local && v.ph === 'bid' && lot && lot.turn >= 0) wait = L('{name}, it is your turn', { name: P[lot.turn].nm });
    el.innerHTML = `<div class="dr-row"><button class="dr-b pass"${can ? '' : ' disabled'} data-a="pass">${esc(L('Pass'))}<small>${esc(lot && lot.hb < 0 ? L('no bid') : L('drop out'))}</small>${kb('P')}</button><button class="dr-b p1"${d(r(1))} data-a="r1">+$1<small>= ${money(r(1))}</small>${kb('1')}</button><button class="dr-b p2"${d(r(2))} data-a="r2">+$2<small>= ${money(r(2))}</small>${kb('2')}</button><button class="dr-b p5"${d(r(5))} data-a="r5">+$5<small>= ${money(r(5))}</small>${kb('5')}</button><button class="dr-b all"${d(m)} data-a="all"><span${L('All in').length > 7 ? ' class="lg"' : ''}>${esc(L('All in'))}</span><small>= ${money(m)}</small>${kb('A')}</button></div>
      ${canStick ? `<div class="dr-row"><button class="dr-b stk" data-a="stk">${esc(stickTargets(v, s).length === 1 ? L('Stick it on {name} for $0', { name: P[stickTargets(v, s)[0]].nm }) : L('Stick it on an opponent for $0'))}${kb('S')}</button></div>` : ''}
      <div class="dr-wait">${esc(wait)}</div>`;
    fitBtns(el);
  }
  function fitBtns(el) {
    el.querySelectorAll('.dr-b').forEach(b => { const t = b.querySelector('.lg') || b; t.style.fontSize = ''; for (let f = parseFloat(getComputedStyle(t).fontSize), n = 0; n < 6 && b.scrollWidth > b.clientWidth + 1; n++) t.style.fontSize = (f -= 1.5) + 'px'; });
  }

  function nextHand() {
    const v = K.view;
    if (K.mode !== 'local' || !v || !v.sealed) { handEl.hidden = true; return; }
    if (v.ph !== 'bid' || !v.lot) { handEl.hidden = true; K.hand = -1; K.handOk = -1; return; }
    if (K.handLot !== v.dn) { K.hand = -1; K.handOk = -1; K.handLot = v.dn; }
    if (K.hand >= 0 && v.lot.inn[K.hand] && !v.lot.sl[K.hand]) { handEl.hidden = K.handOk === K.hand; return; }
    let s = -1;
    for (let j = 0; j < v.n; j++) { const q = (v.lot.op + j) % v.n; if (v.lot.inn[q] && !v.lot.sl[q]) { s = q; break; } }
    K.hand = s; K.handOk = -1; K.sealAmt = 0; K.ctlKey = '';
    if (s < 0) { handEl.hidden = true; return; }
    const p = v.P[s];
    handEl.innerHTML = `<div class="dr-box"><p class="dr-kick">${esc(L('Sealed bid'))}</p>${avatar(p.nm, s)}<h3>${esc(L('Pass the device to {name}', { name: p.nm }))}</h3><p>${esc(L('Nobody else should look. {name} has {m} and {k} empty slots.', { name: p.nm, m: money(p.m), k: DK - p.ro.length }))}</p>${btn('ok', 'gold', L('I am {name}: show my bid', { name: p.nm }))}</div>`;
    handEl.hidden = false;
    renderCtl();
  }
  handEl.addEventListener('click', e => { const b = e.target.closest('[data-p="ok"]'); if (!b) return; snd.tap(); K.handOk = K.hand; handEl.hidden = true; K.ctlKey = ''; renderCtl(); renderRosters(K.view, true); });

  function judgeKey(v) { return JSON.stringify([v.ph, v.J, K.showSc, K.port, lang(), K.pitchSent, K.seat]); }
  function renderJudge() {
    const v = K.view, el = K.el && K.el.jd; if (!v || !el) return;
    const on = /^(pitch|vote|count|agree|decide|over)$/.test(v.ph);
    el.hidden = !on; if (!on) { K.jdKey = ''; return; }
    const key = judgeKey(v); if (key === K.jdKey) return;
    const ta = el.querySelector('.dr-ta'), keepTx = ta ? ta.value : null, hadF = !!ta && document.activeElement === ta;
    K.jdKey = key;
    const J = v.J, P = v.P, n = v.n, myS = typeof K.seat === 'number' ? K.seat : -1;
    const tsec = () => `<span data-jt></span>`;
    const pits = () => { const q = []; for (let s = 0; s < n; s++) if (J.pit[s]) q.push(`<div class="dr-q">${avatar(P[s].nm, s, !!P[s].bot)}<div><b translate="no">${esc(P[s].nm)}</b>${esc(J.pit[s])}</div></div>`); return q.length ? `<div class="dr-pit">${q.join('')}</div>` : ''; };
    const scBtn = v.cat !== 'custom' && v.judge !== 'score' ? `<button class="dr-btn sm" data-a="sc">${esc(K.showSc ? L('Hide the computer’s ratings') : L('Show the computer’s ratings'))}</button>` : '';
    let h = '';
    if (v.ph === 'pitch') {
      const mineP = J.mine && myS >= 0 && !P[myS].bot;
      const sent = mineP && J.pit[myS] != null;
      h = `<h3>${esc(L('Make your pitch'))}</h3><p>${esc(L('Drafters: say in one line why your line-up is the best. Optional.'))} ${tsec()}</p>`;
      if (mineP && !sent) h += `<textarea class="dr-ta" maxlength="140" placeholder="${esc(L('My five would win any debate because…'))}" aria-label="${esc(L('Your pitch'))}"></textarea><div class="dr-brow"><button class="dr-btn sm gold" data-a="pitch">${esc(L('Send pitch'))}</button><button class="dr-btn sm" data-a="pskip">${esc(L('Skip'))}</button></div>`;
      else h += `<p>${esc(sent ? L('Pitch sent. Waiting for the other drafters…') : L('The drafters are writing their pitches…'))}</p>`;
      h += pits();
    } else if (v.ph === 'vote') {
      const voted = J.my != null;
      h = `<h3>${esc(L('Who drafted better?'))}</h3><p>${esc(L('{k} of {n} votes in.', { k: J.nd, n: J.nv }))} ${tsec()}</p>`;
      if (J.mine && !voted) h += `<div class="dr-vl">${P.map((p, s) => `<button class="dr-vo" data-a="vote:${s}"${s === myS ? ' disabled' : ''}>${avatar(p.nm, s, !!p.bot)}<span class="nm" translate="no">${esc(p.nm)}</span>${s === myS ? `<span class="tg">${esc(L('Your line-up'))}</span>` : `<span class="tg">${esc(L('Vote'))}</span>`}</button>`).join('')}<button class="dr-btn sm" data-a="vote:-1">${esc(L('Skip my vote'))}</button></div>`;
      else h += `<p>${esc(voted ? (J.my >= 0 ? L('You voted for {name}.', { name: P[J.my].nm }) : L('You skipped your vote.')) : L('Waiting for the votes…'))}</p>`;
      h += pits();
    } else if (v.ph === 'count' || (v.ph === 'over' && J && J.m === 'vote')) {
      const sh = J.sh || [], tot = Math.max(1, J.tot);
      const cnt = P.map((p, s) => sh.filter(w => w === s).length);
      h = v.ph === 'count' ? `<h3>${esc(L('Counting the votes…'))}</h3>` : resultHead(v);
      h += `<div class="dr-vl">${P.map((p, s) => `<div class="dr-vo${v.ph === 'over' && J.res.w.indexOf(s) >= 0 ? ' on' : ''}">${avatar(p.nm, s, !!p.bot)}<span class="nm" translate="no">${esc(p.nm)}</span><span class="bar"><i style="width:${Math.round(100 * cnt[s] / tot)}%"></i></span><span class="cnt">${cnt[s]}</span></div>`).join('')}</div>`;
      if (v.ph === 'over') h += overTail(v, scBtn, true) + (K.showSc ? whyHtml(v) : '');
    } else if (v.ph === 'agree') {
      h = `<h3>${esc(L('Agree on a winner'))}</h3><p>${esc(L('Both of you must pick the same answer. No agreement when time runs out means a draw.'))} ${tsec()}</p>${pits()}`;
      const my = J.ag ? J.ag.find(x => x[2]) : null, mv = my ? my[1] : null;
      h += `<div class="dr-vl">${P.map((p, s) => `<button class="dr-vo${mv === s ? ' on' : ''}" data-a="agree:${s}"${J.mine ? '' : ' disabled'}>${avatar(p.nm, s, !!p.bot)}<span class="nm" translate="no">${esc(L('{name} wins', { name: p.nm }))}</span></button>`).join('')}<button class="dr-vo${mv === -1 ? ' on' : ''}" data-a="agree:-1"${J.mine ? '' : ' disabled'}><span class="nm">${esc(L('Call it a draw'))}</span></button></div>`;
      h += `<div class="dr-why">${(J.ag || []).map(x => `<div><b translate="no">${esc(x[0])}</b>: ${esc(x[1] == null ? L('still deciding') : x[1] === -1 ? L('draw') : L('{name} wins', { name: P[x[1]].nm }))}</div>`).join('')}</div>${scBtn}`;
    } else if (v.ph === 'decide') {
      h = `<h3>${esc(L('Who drafted the better line-up?'))}</h3><p>${esc(L('Compare the five picks side by side, argue it out, then choose together.'))}</p><div class="dr-vl">${P.map((p, s) => `<button class="dr-vo" data-a="decide:${s}">${avatar(p.nm, s)}<span class="nm" translate="no">${esc(L('{name} wins', { name: p.nm }))}</span></button>`).join('')}<button class="dr-vo" data-a="decide:-1"><span class="nm">${esc(L('Call it a draw'))}</span></button></div>${scBtn}`;
    } else if (v.ph === 'over') {
      h = resultHead(v) + overTail(v, scBtn, true) + (v.judge === 'score' || K.showSc ? whyHtml(v) : '');
    }
    el.innerHTML = h;
    const t2 = el.querySelector('.dr-ta');
    if (t2) { if (keepTx != null) t2.value = keepTx; if (hadF) { t2.focus(); t2.setSelectionRange(t2.value.length, t2.value.length); } t2.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); uiAct('pitch'); } }); }
    tickJudge();
  }
  function resultHead(v) {
    const r = v.J.res, P = v.P;
    if (!r) return '';
    let t;
    if (!r.w.length) t = r.how === 'nodeal' ? L('No agreement: it’s a draw') : L('It’s a draw!');
    else if (r.w.length > 1) t = L('Shared win: {list}', { list: r.w.map(s => P[s].nm).join(' & ') });
    else t = K.mode !== 'local' && r.w[0] === K.seat ? L('You win!') : L('{name} wins!', { name: P[r.w[0]].nm });
    const sub = r.how === 'vote' ? L('Decided by the votes.') : r.how === 'agree' ? L('Both agreed.') : r.how === 'score' ? L('Judged by the hidden ratings.') : r.how === 'decide' ? L('Chosen together.') : '';
    return `<div class="dr-res">${r.w.length ? I_CROWN : ''}<h3 translate="no">${esc(t)}</h3></div><p>${esc(sub)}</p>`;
  }
  function overTail(v, scBtn) {
    const host = isBoss();
    let b = '';
    if (K.mode === 'online') b = host ? `<div class="dr-brow"><button class="dr-btn gold" data-a="again">${esc(L('Play again'))}</button><button class="dr-btn sm" data-a="lobbyx">${esc(L('Back to lobby'))}</button></div>` : `<p>${esc(L('Waiting for the host to start the next draft…'))}</p>`;
    else if (K.port) return `<div class="dr-brow r3"><button class="dr-btn gold" data-a="again">${esc(L('Draft again'))}</button><button class="dr-btn sm" data-a="setup">${esc(L('Change settings'))}</button><button class="dr-btn sm" data-a="quit">${esc(L('Main menu'))}</button></div>` + (v.judge !== 'score' ? scBtn : '');
    else b = `<div class="dr-brow"><button class="dr-btn gold" data-a="again">${esc(L('Draft again'))}</button><button class="dr-btn sm" data-a="setup">${esc(L('Change settings'))}</button></div>`;
    return b + (v.judge !== 'score' ? scBtn : '') + `<button class="dr-btn sm" data-a="quit">${esc(K.mode === 'online' ? L('Leave the party') : L('Main menu'))}</button>`;
  }
  function whyHtml(v) {
    if (v.cat === 'custom') return '';
    const P = v.P, rows = P.map((p, s) => { const rs = p.ro.map(x => ({ c: x[0], r: itemRating(v.cat, x[0]) || 0, p: x[1] })); return { s, rs, tot: rs.reduce((a, b) => a + b.r, 0), best: rs.slice().sort((a, b) => b.r - a.r)[0], m: p.m }; });
    const srt = rows.slice().sort((a, b) => b.tot - a.tot || (b.best ? b.best.r : 0) - (a.best ? a.best.r : 0) || b.m - a.m);
    const out = [];
    out.push(L('Every name has a hidden rating out of 99. The higher total wins; a tie goes to the best single pick, then to the money left.'));
    out.push(srt.map(x => `<b translate="no">${esc(P[x.s].nm)}</b> ${x.tot}`).join(' · '));
    const a = srt[0], b = srt[1];
    if (a && b && a.tot !== b.tot) out.push(esc(a.tot - b.tot === 1 ? L('{name} wins by 1 point.', { name: P[a.s].nm }) : L('{name} wins by {n} points.', { name: P[a.s].nm, n: a.tot - b.tot })));
    for (const x of srt) {
      if (!x.best) continue;
      const val = x.rs.slice().sort((p, q) => (q.r - 70 * (q.p / 20) - 3 * q.p) - (p.r - 70 * (p.p / 20) - 3 * p.p))[0];
      out.push(esc(L('{name}: best pick {item} ({r}) for {m}; best value {item2} ({r2}) for {m2}.', { name: P[x.s].nm, item: itemName(v.cat, x.best.c), r: x.best.r, m: money(x.best.p), item2: itemName(v.cat, val.c), r2: val.r, m2: money(val.p) })));
    }
    return `<div class="dr-why">${out.map((x, i) => `<div>${i === 0 ? esc(x) : x}</div>`).join('')}</div>`;
  }
  function tickJudge() {
    const el = K.el && K.el.jd && K.el.jd.querySelector('[data-jt]'); if (!el) return;
    const t = left(); el.textContent = t >= 0 ? L('{n} s left', { n: Math.ceil(t / 1000) }) : '';
  }

  function frame() {
    const v = K.view; if (!v || !K.el) return;
    const t = left(), bar = K.el.tb && K.el.tb.firstChild;
    if (bar && !K.el.tb.hidden) {
      const tot = v.ph === 'bid' ? (v.sealed ? v.tm * 1.5 : v.tm) : 0;
      if (tot > 0 && t >= 0) { bar.style.transform = `scaleX(${clamp(t / tot, 0, 1).toFixed(3)})`; K.el.tb.classList.toggle('low', t < 3000); K.el.tb.style.opacity = 1; }
      else { bar.style.transform = 'scaleX(1)'; K.el.tb.classList.remove('low'); K.el.tb.style.opacity = v.ph === 'bid' ? .35 : 0; }
    }
    const sec = t >= 0 ? Math.ceil(t / 1000) : -1;
    if (sec !== K.secLeft) {
      K.secLeft = sec;
      if (v.ph === 'bid') { renderStatus(v); if (canAct() && sec > 0 && sec <= 3) snd.tick(sec === 1); else if (lastBid(v) && sec > 0 && sec <= 2) snd.once(); }
      tickJudge();
    }
  }

  function openInGame() {
    const online = K.mode === 'online', host = isBoss();
    K.menuOpen = true; K.paused = !online;
    pane('ingame', `<div class="dr-box"><p class="dr-kick">The $20 Draft</p><h3>${esc(online ? L('Menu') : L('Paused'))}</h3>${btn('resume', 'gold', L('Resume'))}<div class="dr-brow">${btn('how', 'sm', L('How it works'))}${host && !online ? btn('restart', 'sm', L('New draft')) : ''}</div>${btn('quit', 'red', online ? L('Leave the party') : L('Quit to menu'))}</div>`, a => {
      if (a === 'resume') return closeInGame();
      if (a === 'how') return showHow(openInGame);
      if (a === 'restart') { closeInGame(); startMatch(); return; }
      if (a === 'quit') { K.menuOpen = false; K.paused = false; leaveToMenu(); }
    }, false, openInGame);
  }
  function relang() {
    if (paneKey && paneRe[paneKey]) paneRe[paneKey]();
    if (!K.built || !K.view || !K.el) return;
    const v = K.view, c = v.lot ? v.lot.c : (v.last && v.ph === 'sold' ? v.last.c : null), f = K.el.front;
    if (c != null && f) { const nm = itemName(v.cat, c), a = f.querySelector('.nm'), b = f.querySelector('.ct'); if (a) { a.textContent = nm; a.style.fontSize = nameFont(nm, K.port || K.tp > 60) + 'px'; } if (b) b.textContent = catTitle(v.cat, v.ct); }
    K.roKey = ''; K.ctlKey = ''; K.jdKey = ''; K.el.ann.dataset.k = ''; K.el.chip.dataset.k = '';
    render(true);
  }
  function closeInGame() {
    if (K.menuOpen && K.paused && K.view) K.vAt = performance.now();
    K.menuOpen = false; K.paused = false; lastT = performance.now(); hidePane();
  }

  function tick() {
    const now = performance.now(), host = K.mode === 'online' && K.role === 'host';
    let dt = Math.min(now - lastT, host ? 120000 : 1000); lastT = now;
    if (destroyed || !K.eng || K.role === 'guest' || K.paused || K.lobbyPause) return;
    if (K.fromSave) { try { while (dt > 0 && K.eng) { const d = Math.min(dt, 250); K.eng.step(d); dt -= d; } refresh(); } catch (e) { dropCur(); showMenu(); } return; }
    while (dt > 0 && K.eng) { const d = Math.min(dt, 250); K.eng.step(d); dt -= d; }
    refresh();
    if (host && now - sendAt > 3000) sendViews();
  }

  function onOver(v) {
    const r = v.J && v.J.res; if (!r) return;
    const me = K.mode === 'local' ? -1 : K.seat;
    if (me >= 0 && me < v.n) {
      addStat('games');
      if (r.w.length === 1 && r.w[0] === me) addStat('wins'); else if (!r.w.length || r.w.indexOf(me) >= 0) addStat('draws');
      if (v.judge === 'score' && v.cat !== 'custom') { const tot = v.P[me].ro.reduce((a, x) => a + (itemRating(v.cat, x[0]) || 0), 0); api.score(tot); api.submit(tot); }
    } else if (K.mode === 'local') addStat('games');
    if (r.w.length === 1 && (me < 0 || r.w[0] === me)) snd.win(); else if (!r.w.length || r.w.indexOf(me) >= 0) snd.draw(); else snd.lose();
    if (K.mode === 'online' && K.role === 'host') { try { sessionStorage.removeItem(SK); } catch (e) {} }
  }

  function toastTk(s) {
    const d = document.createElement('div'); d.textContent = s; d.setAttribute('translate', 'no');
    tkEl.append(d); while (tkEl.children.length > 3) tkEl.firstChild.remove();
    setTimeout(() => d.remove(), 4600);
  }
  function toggleChat(force) {
    K.chatOpen = force != null ? force : !K.chatOpen;
    chatEl.hidden = !K.chatOpen;
    if (K.chatOpen) { K.unread = 0; renderChat(); const i = chatEl.querySelector('input'); if (i && !K.port) i.focus(); }
    const dot = G.querySelector('[data-a="chat"] .dot'); if (dot) dot.hidden = !K.unread;
  }
  function renderChat() {
    if (!K.chatOpen) return;
    if (!chatEl.firstChild) {
      chatEl.innerHTML = `<header><span>${esc(L('Party chat'))}</span><button class="dr-ib" data-c="x" aria-label="${esc(L('Close'))}">${I_X}</button></header><div class="dr-cl" role="log"></div><form class="dr-cf"><input maxlength="120" placeholder="${esc(L('Type a message...'))}" aria-label="${esc(L('Message'))}" autocomplete="off"><button type="submit">${esc(L('Send'))}</button></form>`;
      chatEl.querySelector('[data-c="x"]').addEventListener('click', () => { snd.tap(); toggleChat(false); });
      const inp = chatEl.querySelector('input');
      inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') toggleChat(false); });
      inp.addEventListener('keyup', e => e.stopPropagation());
      chatEl.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = ''; sendChat(t); });
    }
    const l = chatEl.querySelector('.dr-cl');
    l.innerHTML = K.chat.length ? K.chat.map(m => `<div class="dr-cm${m.sys ? ' sys' : ''}">${m.sys ? esc(m.tx) : `<b style="color:${PCOL[m.c % PCOL.length]}" translate="no">${esc(m.n)}</b><span translate="no">${esc(m.tx)}</span>`}</div>`).join('') : `<div class="dr-cm sys">${esc(L('No messages yet. Say hi!'))}</div>`;
    l.scrollTop = l.scrollHeight;
  }
  function gotChat(m) {
    if (!m || typeof m.tx !== 'string') return;
    const x = { n: String(m.n || '').slice(0, 16), c: (m.c | 0) % PCOL.length, tx: drText(m.tx, 120), sys: !!m.sys };
    K.chat.push(x); if (K.chat.length > 60) K.chat.shift();
    if (K.chatOpen) renderChat();
    else { K.unread++; const dot = G.querySelector('[data-a="chat"] .dot'); if (dot) dot.hidden = false; if (!x.sys) { toastTk(x.n + ': ' + x.tx); snd.msg(); } }
  }
  let chatAt = [];
  function sendChat(t) {
    const now = performance.now(); chatAt = chatAt.filter(x => now - x < 5000);
    if (chatAt.length >= 5) { gotChat({ sys: 1, tx: L('Slow down a little…') }); return; }
    chatAt.push(now);
    if (K.role === 'guest') api.net.send({ t: 'chat', tx: t.slice(0, 120) });
    else hostChat(api.net.id, t);
  }

  const flood = {};
  const rateOk = (id, max) => { const now = performance.now(), b = flood[id] || (flood[id] = { t: now, n: 0 }); if (now - b.t > 1000) { b.t = now; b.n = 0; } return ++b.n <= (max || 15); };
  const chatFlood = {};
  function hostChat(from, t) {
    const now = performance.now(), arr = (chatFlood[from] = (chatFlood[from] || []).filter(x => now - x < 5000));
    if (arr.length >= 5) return; arr.push(now);
    const p = (api.net.players || []).find(x => x.id === from), nm = p ? p.name : L('Player');
    const idx = Math.max(0, (api.net.players || []).findIndex(x => x.id === from));
    const m = { t: 'chat', n: nm, c: idx, tx: drText(String(t).slice(0, 120), 120) };
    if (!m.tx) return;
    api.net.send(m); gotChat(m);
  }
  function sendViews() {
    if (!K.eng || K.mode !== 'online' || K.role !== 'host') return;
    sendAt = performance.now();
    K.pids.forEach((id, s) => { if (id && id !== api.net.id && !K.eng.st.bots[s]) api.net.sendTo(id, { t: 'v', v: K.eng.view(s, 'd' + s) }); });
    K.spec.forEach(x => { if (x.id !== api.net.id) api.net.sendTo(x.id, { t: 'v', v: K.eng.view(-1, x.key) }); });
  }
  function saveHost() {
    if (K.mode !== 'online' || K.role !== 'host' || !K.eng) return;
    const now = performance.now(); if (now - saveAt < 700) return; saveAt = now;
    try {
      if (K.eng.over) sessionStorage.removeItem(SK);
      else sessionStorage.setItem(SK, JSON.stringify({ code: api.net.code, at: Date.now(), st: K.eng.st, seats: K.eng.st.nm.map((nm, s) => ({ nm, h: !!K.pids[s] })), spec: K.spec.map(x => ({ name: x.name, key: x.key })) }));
    } catch (e) {}
  }

  async function startOnline() {
    stopGame(); hidePane();
    const tok = ++K.tok;
    hook();
    K.mode = 'online'; K.role = null; K.opt.mode = 'online';
    const r = await api.net.room({ title: 'The $20 Draft', sizes: SIZES, defaultSize: 4, min: 2, max: 12, bots: true });
    if (!api.alive || tok !== K.tok) return;
    if (!r) { K.mode = 'menu'; K.role = 'local'; return showMenu(); }
    K.role = r.role; K.players = r.players; K.size = +r.size || r.players.length; K.botsOn = !!r.bots;
    if (r.role === 'host') hostStart();
    else guestWait(tok);
  }
  function guestWait(tok) {
    if (!K.built) pane('wait', `<div class="dr-box"><div class="dr-logo">${LOGO}</div><p class="dr-kick">${esc(L('Online party'))}</p><h3>${esc(L('Connected'))}</h3><p>${esc(L('The host is setting up the draft…'))}</p>${btn('leave', 'sm', L('Leave'))}</div>`, a => { if (a === 'leave') leaveToMenu(); }, true);
    const ask = n => api.timeout(() => {
      if (tok !== K.tok || K.role !== 'guest' || K.built) return;
      api.net.send({ t: 'sync' });
      if (n < 40) ask(n + 1);
    }, n ? 3000 : 900);
    ask(0);
  }
  function hostStart() {
    if (K.eng && !K.eng.over && K.lobbyPause) return letInDone();
    let sv = null;
    try {
      const x = JSON.parse(sessionStorage.getItem(SK) || 'null');
      if (x && x.code === api.net.code && drOk(x.st) && Array.isArray(x.seats) && x.seats.length === x.st.o.n && Date.now() - x.at < 432e5 && x.st.ph !== 'over') sv = x;
    } catch (e) {}
    if (!sv) return showSetupOnline();
    pane('resume', `<div class="dr-box"><p class="dr-kick">${esc(L('Online party'))}</p><h3>${esc(L('Draft in progress'))}</h3><p>${esc(L('Saved draft: reveal {k} of {n}.', { k: sv.st.dn, n: sv.st.D }))}</p>${btn('go', 'gold', L('Resume the draft'))}${btn('new', 'blue', L('New draft'))}${btn('leave', 'sm', L('Leave'))}</div>`, a => {
      if (a === 'go') resumeOnline(sv); else if (a === 'new') { try { sessionStorage.removeItem(SK); } catch (e) {} showSetupOnline(); } else leaveToMenu();
    }, true);
  }
  const meName = () => { try { const m = (api.net.players || []).find(p => p.id === api.net.id); if (m && m.name) return String(m.name).slice(0, 16); } catch (e) {} return myName(); };
  function showSetupOnline() {
    stopGame(); K.mode = 'online'; K.role = 'host'; K.opt.mode = 'online';
    K.players = (api.net.players || []).filter(p => !p.away).map(p => ({ id: p.id, name: p.name }));
    if (!K.players.length) K.players = [{ id: api.net.id, name: meName() }];
    K.pids = []; K.spec = [];
    api.net.send({ t: 'setup' });
    showSetup();
  }
  function judgeFor(humans, cat) { return humans >= 3 ? 'vote' : humans === 2 ? 'agree' : cat === 'custom' ? 'agree' : 'score'; }
  function hostStartMatch(base) {
    const o = K.opt, pl = K.players, picks = K.picks.filter(id => pl.some(p => p.id === id));
    let n = o.n;
    if (!K.botsOn) n = clamp(Math.min(n, picks.length), 2, 4);
    const ds = picks.slice(0, n).map(id => pl.find(p => p.id === id));
    const nm = ds.map(p => p.name), bots = ds.map(() => null);
    const bn = botNames(n - ds.length, pl.map(p => p.name));
    for (let i = ds.length; i < n; i++) { nm.push(bn[i - ds.length]); bots.push('hard'); }
    const specs = pl.filter(p => ds.indexOf(p) < 0);
    const keys = ds.map((p, s) => 'd' + s).concat(specs.map((p, i) => 'v' + i)), vn = {};
    specs.forEach((p, i) => { vn['v' + i] = p.name; });
    if (base.cat === 'custom' && base.list.length < DK * n) return showSetup(L('Add at least {n} names ({k} so far).', { n: DK * n, k: base.list.length }));
    const st = drNew(Object.assign(base, { n, names: nm, bots, keys, vn, judge: judgeFor(ds.length + specs.length, base.cat) }));
    stopGame(); K.mode = 'online'; K.role = 'host';
    K.pids = ds.map(p => p.id).concat(bots.slice(ds.length).map(() => null));
    K.spec = specs.map((p, i) => ({ id: p.id, name: p.name, key: 'v' + i }));
    const hs = K.pids.indexOf(api.net.id);
    K.seat = hs; K.key = hs >= 0 ? 'd' + hs : (K.spec.find(x => x.id === api.net.id) || {}).key || 'v0';
    K.eng = drEngine(st);
    begin();
    sendStart();
    refresh(true);
    try { sessionStorage.removeItem(SK); } catch (e) {}
    saveAt = 0; saveHost();
  }
  function sendStart(only) {
    K.pids.forEach((id, s) => { if (id && id !== api.net.id && (!only || only === id)) api.net.sendTo(id, { t: 'start', s, key: 'd' + s, n: K.eng.st.o.n }); });
    K.spec.forEach(x => { if (x.id !== api.net.id && (!only || only === x.id)) api.net.sendTo(x.id, { t: 'start', s: -1, key: x.key, n: K.eng.st.o.n }); });
  }
  function resumeOnline(sv) {
    const st = JSON.parse(JSON.stringify(sv.st)), pl = (api.net.players || []).filter(p => !p.away);
    const used = new Set([api.net.id]);
    K.pids = sv.seats.map(() => null); K.spec = [];
    sv.seats.forEach((x, s) => {
      if (!x.h) return;
      const p = s === sv.seats.findIndex(y => y.h) && st.nm[s] === meName() ? { id: api.net.id } : pl.find(q => !used.has(q.id) && q.name === x.nm);
      if (p || (s === 0 && x.h)) { const id = p ? p.id : api.net.id; K.pids[s] = id; used.add(id); }
    });
    if (K.pids.indexOf(api.net.id) < 0) { const s0 = sv.seats.findIndex((x, s) => x.h && !K.pids[s] && x.nm === meName()); if (s0 >= 0) { K.pids[s0] = api.net.id; used.add(api.net.id); } }
    stopGame(); K.mode = 'online'; K.role = 'host';
    K.eng = drEngine(st);
    sv.seats.forEach((x, s) => { if (x.h && !K.pids[s]) K.eng.setBot(s, 'hard'); });
    let vi = 0; for (const k of st.keys) if (/^v\d+$/.test(k)) vi = Math.max(vi, +k.slice(1) + 1);
    (sv.spec || []).forEach(x => { const p = pl.find(q => !used.has(q.id) && q.name === x.name); if (p) { used.add(p.id); K.spec.push({ id: p.id, name: p.name, key: x.key }); } else K.eng.dropVoter(x.key); });
    pl.forEach(p => { if (!used.has(p.id)) { const key = 'v' + (vi++); K.spec.push({ id: p.id, name: p.name, key }); K.eng.addVoter(key, p.name); used.add(p.id); } });
    if (K.pids.indexOf(api.net.id) < 0 && !K.spec.some(x => x.id === api.net.id)) { const key = 'v' + (vi++); K.spec.push({ id: api.net.id, name: meName(), key }); K.eng.addVoter(key, meName()); }
    const hs = K.pids.indexOf(api.net.id);
    K.seat = hs; K.key = hs >= 0 ? 'd' + hs : K.spec.find(x => x.id === api.net.id).key;
    begin(); sendStart(); refresh(true);
    api.toast(L('Draft resumed'));
  }
  function letIn() {
    if (!K.eng || K.eng.over || K.role !== 'host') return;
    K.lobbyPause = true; banEl.hidden = true;
    saveAt = 0; saveHost();
    api.net.room({ title: 'The $20 Draft', sizes: SIZES, defaultSize: 4, min: 2, max: 12, bots: true }).then(r => {
      if (!api.alive) return;
      if (!r) { K.lobbyPause = false; return leaveToMenu(); }
      K.players = r.players; K.botsOn = !!r.bots;
      letInDone();
    });
  }
  function letInDone() {
    K.lobbyPause = false; lastT = performance.now();
    const pl = (api.net.players || []).filter(p => !p.away), e = K.eng, st = e.st;
    let vi = 0; for (const k of st.keys.concat(K.spec.map(x => x.key))) if (/^v\d+$/.test(k)) vi = Math.max(vi, +k.slice(1) + 1);
    K.pids = K.pids.map(id => id && pl.some(p => p.id === id) ? id : null);
    K.spec = K.spec.filter(x => pl.some(p => p.id === x.id));
    for (const p of pl) {
      if (K.pids.indexOf(p.id) >= 0 || K.spec.some(x => x.id === p.id)) continue;
      const s = st.nm.findIndex((nm, q) => nm === p.name && st.bots[q] && !K.pids[q]);
      if (s >= 0) { K.pids[s] = p.id; e.unBot(s, p.name); continue; }
      const key = 'v' + (vi++); K.spec.push({ id: p.id, name: p.name, key }); e.addVoter(key, p.name);
    }
    K.pids.forEach((id, s) => { if (!id && !st.bots[s]) e.setBot(s, 'hard'); });
    K.waitJoin = [];
    begin(); sendStart(); refresh(true);
  }
  function leaveToMenu() {
    try { sessionStorage.removeItem(SK); } catch (e) {}
    if (K.mode === 'solo' || K.mode === 'local') dropCur();
    if (K.mode === 'online') { try { api.net.close(); } catch (e) {} }
    K.mode = 'menu'; K.role = 'local';
    showMenu();
  }
  const pendingLeave = new Map();
  function onData(d, from) {
    if (!d || typeof d !== 'object' || !api.alive) return;
    if (window.__drDbg && K.role !== 'host') window.__drDbg.push(JSON.stringify(d));
    if (K.role === 'host') {
      if (!rateOk(from)) return;
      if (d.t === 'chat') { if (typeof d.tx === 'string') hostChat(from, d.tx); return; }
      if (!K.eng) { if (d.t === 'sync') api.net.sendTo(from, { t: 'setup' }); return; }
      const s = K.pids.indexOf(from), sp = K.spec.find(x => x.id === from);
      if (d.t === 'sync') { if (s >= 0 || sp) { sendStart(from); api.net.sendTo(from, { t: 'v', v: s >= 0 ? K.eng.view(s, 'd' + s) : K.eng.view(-1, sp.key) }); K.chat.slice(-20).forEach(m => { if (!m.sys) api.net.sendTo(from, { t: 'chat', n: m.n, c: m.c, tx: m.tx }); }); } return; }
      if (d.t !== 'a' || !d.a || typeof d.a !== 'object') return;
      const a = d.a;
      if (a.k === '_again') return;
      tick();
      let ok = false;
      try {
        if (/^(bid|pass|stick|seal)$/.test(a.k)) { if (s >= 0 && !K.eng.st.bots[s]) ok = K.eng.act(s, a); }
        else { const key = s >= 0 ? 'd' + s : sp ? sp.key : null; if (key) ok = K.eng.act(key, a); }
      } catch (e) { ok = false; }
      if (!ok) api.net.sendTo(from, { t: 'v', v: s >= 0 ? K.eng.view(s, 'd' + s) : sp ? K.eng.view(-1, sp.key) : null });
      refresh();
    } else if (K.role === 'guest' || (K.role === null && K.mode === 'online')) {
      if (d.t === 'chat') { gotChat(d); return; }
      if (d.t === 'setup') { stopGame(); K.mode = 'online'; K.role = 'guest'; guestWait(K.tok); return; }
      if (d.t === 'start') {
        const s = Number.isInteger(d.s) ? d.s : -1;
        if (K.built && K.seat === s && K.view) return;
        stopGame(); K.mode = 'online'; K.role = 'guest'; K.seat = s; K.key = typeof d.key === 'string' ? d.key : '';
        hidePane(); K.built = true; G.hidden = false; K.view = null; buildGame();
      } else if (d.t === 'v' && d.v && typeof d.v === 'object' && Array.isArray(d.v.P)) {
        if (!K.built) { hidePane(); K.built = true; G.hidden = false; K.seat = typeof d.v.me === 'number' ? d.v.me : -1; K.key = d.v.key || ''; buildGame(); }
        K.view = d.v; K.vAt = performance.now();
        render(false);
      }
    }
  }
  function hook() {
    if (hooked) return;
    hooked = true;
    api.net.on('data', onData);
    api.net.on('join', p => {
      if (K.mode !== 'online' || K.role !== 'host' || !p) return;
      if (K.eng && !K.eng.over) { if (K.waitJoin.indexOf(p.name) < 0) K.waitJoin.push(p.name); showBan(); }
      gotChat({ sys: 1, tx: L('{name} joined the party', { name: p.name }) });
    });
    api.net.on('leave', p => {
      if (K.mode !== 'online' || K.role !== 'host' || !p) return;
      K.waitJoin = K.waitJoin.filter(x => x !== p.name); showBan();
      if (!K.eng) { K.players = K.players.filter(x => x.id !== p.id); if (paneKey === 'setup') { K.picks = (K.picks || []).filter(x => x !== p.id); showSetup(); } return; }
      const s = K.pids.indexOf(p.id);
      if (s >= 0) {
        const tok = K.tok;
        pendingLeave.set(p.id, api.timeout(() => {
          pendingLeave.delete(p.id);
          if (tok !== K.tok || !K.eng || K.pids[s] !== p.id) return;
          K.pids[s] = null; K.eng.setBot(s, 'hard'); refresh(true);
          api.toast(L('{name} left. The computer drafts for them.', { name: p.name }));
          gotChat({ sys: 1, tx: L('{name} left. The computer drafts for them.', { name: p.name }) });
        }, 3000));
        return;
      }
      const sp = K.spec.find(x => x.id === p.id);
      if (sp) { K.spec = K.spec.filter(x => x !== sp); K.eng.dropVoter(sp.key); refresh(true); gotChat({ sys: 1, tx: L('{name} left the party', { name: p.name }) }); }
    });
    api.net.on('rejoin', p => {
      if (K.mode !== 'online' || K.role !== 'host' || !K.eng || !p) return;
      const pend = pendingLeave.get(p.id); if (pend) { clearTimeout(pend); pendingLeave.delete(p.id); }
      const s = K.pids.indexOf(p.id), sp = K.spec.find(x => x.id === p.id);
      if (s >= 0 || sp) { sendStart(p.id); api.net.sendTo(p.id, { t: 'v', v: s >= 0 ? K.eng.view(s, 'd' + s) : K.eng.view(-1, sp.key) }); K.chat.slice(-20).forEach(m => { if (!m.sys) api.net.sendTo(p.id, { t: 'chat', n: m.n, c: m.c, tx: m.tx }); }); }
    });
    api.net.on('lobby', () => { if (K.mode === 'online' && K.role === 'guest') startOnline(); });
    api.net.on('close', reason => {
      if (K.mode !== 'online' || K.role === 'local') return;
      K.tok++; K.role = 'local'; K.eng = null;
      const hd = reason === 'kicked' ? L('You were removed') : reason === 'host-left' ? L('The host left') : L('Connection lost');
      const tx = reason === 'kicked' ? L('The host removed you from the party.') : reason === 'host-left' ? L('The host ended the draft.') : L('The connection to the host was lost.');
      stopGame();
      pane('left', `<div class="dr-box"><p class="dr-kick">${esc(L('Online party'))}</p><h3>${esc(hd)}</h3><p>${esc(tx)}</p>${btn('room', 'green', L('Online lobby'))}${btn('menu', 'sm', L('Menu'))}</div>`, a => {
        if (a === 'room') startOnline(); else { try { api.net.close(); } catch (e) {} K.mode = 'menu'; showMenu(); }
      }, true);
    });
  }
  function showBan() {
    if (!K.waitJoin.length || !K.eng || K.eng.over || K.role !== 'host') { banEl.hidden = true; return; }
    banEl.innerHTML = `<span translate="no">${esc(L('{name} is waiting to join', { name: K.waitJoin.join(', ') }))}</span><button data-b="in">${esc(L('Let them in'))}</button><button data-b="x" aria-label="${esc(L('Close'))}" style="background:transparent;color:#fff">✕</button>`;
    banEl.hidden = false;
  }
  banEl.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (!b) return; snd.tap(); if (b.dataset.b === 'in') letIn(); else banEl.hidden = true; });

  api.on(window, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Escape') {
      if (K.chatOpen) { toggleChat(false); e.preventDefault(); return; }
      if (paneKey === 'ingame') { closeInGame(); e.preventDefault(); return; }
      if (K.built && paneEl.hidden && handEl.hidden) { e.preventDefault(); openInGame(); }
      return;
    }
    if (!K.built || !paneEl.hidden || !K.view || e.repeat) return;
    if (!handEl.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); handEl.querySelector('[data-p="ok"]').click(); return; }
    const map = { '1': 'r1', '2': 'r2', '5': 'r5', a: 'all', A: 'all', p: 'pass', P: 'pass', s: 'stk', S: 'stk', Enter: 'lock', '-': 'sm', ArrowDown: 'sm', ArrowUp: 'r1' };
    const a = map[e.key];
    if (!a || !canAct()) return;
    if (!K.view.sealed && (a === 'lock' || a === 'sm')) return;
    if (a === 'r1' && e.key === 'ArrowUp' && !K.view.sealed) return;
    const b = G.querySelector(`.dr-ctl [data-a="${a}"]`);
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });

  let tpN = 0;
  api.interval(() => {
    if (++tpN % 8 === 0) tapFit();
    tick();
    if (K.mode === 'online' && K.built && K.el && K.el.net) {
      const on = api.net.connected, n = (api.net.players || []).length;
      K.el.net.classList.toggle('bad', !on);
      K.el.net.lastChild.textContent = !on ? L('Reconnecting…') : K.role === 'host' ? L('Online · {n} players', { n }) : L('Online') + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
    }
  }, 50);
  api.loop(() => { if (K.built) frame(); });
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => fit()); ro.observe(root); ro.observe(wrap); }
  let langNow = lang();
  const lmo = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (lang() !== langNow) { langNow = lang(); relang(); } }) : null;
  if (lmo) lmo.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  api.on(window, 'resize', () => fit());
  api.on(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden' && K.built && (K.mode === 'solo' || K.mode === 'local') && K.view && K.view.ph !== 'over' && !K.menuOpen && paneEl.hidden) openInGame(); });
  loadOpt();
  fit(true);
  if (api.net.invite) startOnline(); else showMenu();
  root._dr = K;
  return { destroy() { destroyed = true; K.tok++; snd.close(); if (ro) ro.disconnect(); if (lmo) lmo.disconnect(); clearTimeout(K.flipT); } };
}

const ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="18" width="40" height="26" rx="4"/><circle cx="26" cy="31" r="6"/><path d="M40 12l14 14M36 22l10-10M44 30l10-10M47 23l11 11"/></svg>';
Ameplay.register({
  id: ID, title: 'The $20 Draft', category: 'Brain', tint: '#2b9348', ownPause: true,
  blurb: 'The auction party game: pick a category, everyone gets $20 and five empty slots, names are revealed one by one, and you bid or pass to draft the best line-up. Play the computer, pass and play, or draft online while the party votes.',
  help: 'Bid with <kbd>1</kbd> <kbd>2</kbd> <kbd>5</kbd> or <kbd>A</kbd> for all in · <kbd>P</kbd> to pass · <kbd>Esc</kbd> for the menu · online 2 to 12 people: 2 to 4 draft, the rest vote',
  width: 960, format: v => v + ' pts', icon: ICON, css: drCss(),
  _t: { rollFast, drNew, drEngine, aiAct, aiStats, drScore, drOk, drRand, drClean, drItemOk, drText, tame, itemName, itemRating, CAT, LEVELS, DM, DK },
  mount: (root, api) => game(root, api)
});
})();
