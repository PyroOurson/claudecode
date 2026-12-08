const fs = require('fs'), path = require('path');
const NM = path.resolve(process.argv[2] || 'node_modules');
const OUT = path.join(__dirname, '..', 'world.txt');
const need = n => require(path.join(NM, n));
const topo = JSON.parse(fs.readFileSync(path.join(NM, 'world-atlas', 'countries-10m.json'), 'utf8'));
const tc = need('topojson-client');
const iso = need('i18n-iso-countries');
iso.registerLocale(need('i18n-iso-countries/langs/en.json'));
const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt'];
const DN = LANGS.map(l => new Intl.DisplayNames([l], { type: 'region' }));
const DNS = LANGS.map(l => new Intl.DisplayNames([l], { type: 'region', style: 'short' }));
const R = 6371.0088, D2R = Math.PI / 180, Q = 200;

const BY_NAME = {
  'Dhekelia': 'CY', 'Akrotiri': 'CY', 'N. Cyprus': 'CY', 'Cyprus U.N. Buffer Zone': 'CY', 'Somaliland': 'SO', 'Kosovo': 'XK',
  'Siachen Glacier': 'IN', 'Baikonur': 'KZ', 'USNB Guantanamo Bay': 'CU', 'Ashmore and Cartier Is.': 'AU', 'Coral Sea Is.': 'AU',
  'Indian Ocean Ter.': 'CX', 'Antarctica': 'AQ'
};
const DROP = new Set(['Spratly Is.', 'Clipperton I.', 'Bajo Nuevo Bank', 'Serranilla Bank', 'Scarborough Reef']);
const CONT = {
  af: 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW EH SH TF',
  as: 'AF AM AZ BH BD BT BN KH CN GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PH QA SA SG KR LK SY TJ TH TL TR TM AE UZ VN YE PS TW HK MO IO',
  eu: 'AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA XK GI JE GG IM AX FO',
  na: 'AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US MF SX CW AW TC PM MS VI BL PR AI VG KY BM GL',
  sa: 'AR BO BR CL CO EC GY PY PE SR UY VE GS FK',
  oc: 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU NC PF PN UM HM NF CK WF NU AS GU MP CX'
};
const CONT_ID = { af: 0, as: 1, eu: 2, na: 3, sa: 4, oc: 5 };
const UN = 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PH QA SA SG KR LK SY TJ TH TL TR TM AE UZ VN YE AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US AR BO BR CL CO EC GY PY PE SR UY VE AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU'.split(' ');
const SOV = new Set(UN.concat(['VA', 'PS', 'XK', 'TW']));
const NAMES = {
  CG: ['Republic of the Congo', 'République du Congo', 'República del Congo', 'Republik Kongo', 'Repubblica del Congo', 'República do Congo'],
  CD: ['DR Congo', 'RD Congo', 'República Democrática del Congo', 'Demokratische Republik Kongo', 'Repubblica Democratica del Congo', 'República Democrática do Congo'],
  MF: ['Saint Martin', 'Saint-Martin', 'San Martín', 'Saint-Martin', 'Saint-Martin', 'São Martinho'],
  SX: ['Sint Maarten', 'Sint Maarten', 'Sint Maarten', 'Sint Maarten', 'Sint Maarten', 'Sint Maarten'],
  MM: ['Myanmar', 'Myanmar', 'Myanmar', 'Myanmar', 'Myanmar', 'Mianmar'],
  BA: ['Bosnia and Herzegovina'],
  HK: ['Hong Kong', 'Hong Kong', 'Hong Kong', 'Hongkong', 'Hong Kong', 'Hong Kong'],
  MO: ['Macau', 'Macao', 'Macao', 'Macau', 'Macao', 'Macau'],
  TC: ['Turks and Caicos Islands'],
  PM: ['Saint Pierre and Miquelon', 0, 0, 'Saint-Pierre und Miquelon'],
  TT: ['Trinidad and Tobago'],
  VC: ['Saint Vincent and the Grenadines'],
  LC: ['Saint Lucia'],
  UM: ['US Minor Outlying Islands'],
  AG: ['Antigua and Barbuda'],
  KN: ['Saint Kitts and Nevis'],
  VI: ['US Virgin Islands'],
  BL: ['Saint Barthélemy'],
  HM: ['Heard and McDonald Islands'],
  SH: ['Saint Helena'],
  ST: ['São Tomé and Príncipe'],
  WF: ['Wallis and Futuna'],
  GS: ['South Georgia', 'Géorgie du Sud', 'Georgia del Sur', 'Südgeorgien', 'Georgia del Sud', 'Geórgia do Sul'],
  PS: ['Palestine', 'Palestine', 'Palestina', 'Palästina', 'Palestina', 'Palestina'],
  TR: ['Turkey'],
  CI: ["Côte d'Ivoire", "Côte d'Ivoire", 'Costa de Marfil', 'Elfenbeinküste', "Costa d'Avorio", 'Costa do Marfim'],
  VA: ['Vatican City', 'Vatican', 'Ciudad del Vaticano', 'Vatikanstadt', 'Città del Vaticano', 'Cidade do Vaticano'],
  TF: ['French Southern Lands', 'Terres australes françaises', 'Tierras Australes Francesas', 'Französische Süd- und Antarktisgebiete', 'Terre australi francesi', 'Terras Austrais Francesas'],
  IO: ['British Indian Ocean Territory'],
  CX: ['Christmas and Cocos Islands', 'Île Christmas et îles Cocos', 'Isla de Navidad e Islas Cocos', 'Weihnachtsinsel und Kokosinseln', 'Isola di Natale e Isole Cocos', 'Ilha Christmas e Ilhas Cocos'],
  SZ: [0, 0, 'Esuatini'],
  FK: ['Falkland Islands', 'Îles Malouines', 'Islas Malvinas', 'Falklandinseln', 'Isole Falkland', 'Ilhas Malvinas']
};
const ALIAS = {
  US: 'USA|US|U.S.|U.S.A.|America|United States of America|EEUU|EE. UU.|Estados Unidos de América|EUA|Estados Unidos da América|Vereinigte Staaten von Amerika|Amerika|Stati Uniti d’America|Stati Uniti d\'America|États-Unis d\'Amérique|Etats Unis',
  GB: 'UK|U.K.|Britain|Great Britain|England|Scotland|Wales|Northern Ireland|Grande-Bretagne|Angleterre|Écosse|Pays de Galles|Gran Bretaña|Inglaterra|Escocia|Großbritannien|England|Schottland|Gran Bretagna|Inghilterra|Scozia|Grã-Bretanha|Escócia|Reino Unido da Grã-Bretanha',
  CZ: 'Czech Republic|République tchèque|República Checa|Tschechische Republik|Repubblica Ceca|República Tcheca|Chéquia|Tchéquia',
  CD: 'Democratic Republic of the Congo|Democratic Republic of Congo|DRC|DR Congo|Congo-Kinshasa|Congo Kinshasa|Zaire|Zaïre|RDC|République démocratique du Congo|RD del Congo|Kongo-Kinshasa|DR Kongo|RD Congo|Repubblica Democratica del Congo|Congo-Kinshasa',
  CG: 'Congo|Congo-Brazzaville|Congo Brazzaville|Republic of Congo|Congo Republic|Kongo|Kongo-Brazzaville|Republik Kongo',
  CI: 'Ivory Coast|Cote d\'Ivoire|Côte d’Ivoire|Elfenbeinkueste|Costa d\'Avorio|Costa do Marfim|Costa de Marfil',
  MM: 'Burma|Birmanie|Birmania|Birmânia|Mianmar|Myanmar (Burma)',
  SZ: 'Swaziland|Suazilandia|Swasiland|Swaziland|Eswatini|Essuatíni|Esuatini|Suazilândia',
  MK: 'Macedonia|North Macedonia|Macédoine|Macedonia del Norte|Mazedonien|Nordmazedonien|Macedonia del Nord|Macedônia|Macedónia do Norte|Macedônia do Norte|FYROM',
  TL: 'East Timor|Timor-Leste|Timor Leste|Timor oriental|Osttimor|Timor Est|Timor-Leste',
  CV: 'Cape Verde|Cabo Verde|Cap-Vert|Cap Vert|Kap Verde|Capo Verde',
  VA: 'Vatican|Vatican City|Holy See|Cité du Vatican|État de la Cité du Vatican|Saint-Siège|Ciudad del Vaticano|Vaticano|Santa Sede|Vatikan|Vatikanstadt|Heiliger Stuhl|Città del Vaticano|Cidade do Vaticano|Santa Sé',
  PS: 'Palestine|State of Palestine|Palestinian Territories|Palestinian territories|Territoires palestiniens|État de Palestine|Estado de Palestina|Territorios Palestinos|Palästina|Staat Palästina|Palästinensische Autonomiegebiete|Stato di Palestina|Territori Palestinesi|Estado da Palestina|Territórios palestinos|Gaza|West Bank|Cisjordanie|Cisjordania|Westjordanland|Cisgiordania|Cisjordânia',
  TR: 'Türkiye|Turkiye|Turkey|Turquie|Turquía|Türkei|Turchia|Turquia',
  KR: 'Korea|Republic of Korea|Corée|Corea|Korea, South|Coreia',
  KP: 'DPRK|Democratic People\'s Republic of Korea|Nordkorea|Corea del Norte|Corée du Nord',
  LA: 'Lao|Lao PDR|Lao People\'s Democratic Republic',
  RU: 'Russian Federation|Fédération de Russie|Federación de Rusia|Russische Föderation|Federazione Russa|Federação Russa',
  IR: 'Persia|Perse|Islamic Republic of Iran',
  SY: 'Syrian Arab Republic',
  VN: 'Viet Nam',
  BN: 'Brunei Darussalam',
  FM: 'Federated States of Micronesia|Micronesia, Federated States of|États fédérés de Micronésie|Estados Federados de Micronesia|Föderierte Staaten von Mikronesien|Stati Federati di Micronesia|Estados Federados da Micronésia',
  NL: 'Holland|The Netherlands|Hollande|Holanda|Olanda|Holland',
  AE: 'UAE|Emirates|EAU|Emirats|Émirats|Emiratos|VAE|Emirati|Emirados',
  SA: 'KSA',
  CF: 'CAR|Centrafrique',
  BA: 'Bosnia|Bosnie|Bosnien|Bosnia-Herzegovina|Bosnia & Herzegovina|Bósnia',
  TT: 'Trinidad|Trinidad & Tobago|Trinité',
  AG: 'Antigua|Antigua & Barbuda',
  KN: 'Saint Kitts|St Kitts|St. Kitts and Nevis|St Kitts and Nevis|Saint Kitts & Nevis|Saint-Kitts-et-Nevis',
  VC: 'Saint Vincent|St Vincent|St. Vincent and the Grenadines|Saint-Vincent|Saint Vincent & the Grenadines',
  LC: 'St Lucia|St. Lucia',
  ST: 'Sao Tome and Principe|Sao Tome|São Tomé|Sao Tome & Principe',
  GW: 'Guinea Bissau|Guinée Bissau',
  GQ: 'Equatorial Guinea',
  PG: 'PNG|Papua|Papua Guinea',
  NZ: 'Aotearoa',
  MO: 'Macau|Macao|Macao SAR China',
  HK: 'Hong Kong SAR China|Hongkong',
  TW: 'Republic of China|ROC|Formose|Formosa|Taïwan|Chinese Taipei',
  CN: 'PRC|People\'s Republic of China|Chine populaire|República Popular China|Volksrepublik China|Repubblica Popolare Cinese|República Popular da China',
  VI: 'US Virgin Islands|U.S. Virgin Islands|USVI|American Virgin Islands',
  VG: 'BVI|British Virgin Islands',
  FK: 'Falklands|Malvinas|Falkland Islands (Malvinas)|Îles Falkland|Islas Falkland|Malouines',
  EH: 'Western Sahara|Sahara occidental|Westsahara|Sahara Occidentale|Saara Ocidental|Sahrawi Republic',
  AX: 'Aland|Aland Islands|Åland Islands|Ahvenanmaa',
  FO: 'Faroes|Faeroe Islands|Faroe|Féroé|Feroe|Färöer-Inseln',
  GL: 'Kalaallit Nunaat|Groenland|Groenlandia|Grönland|Groenlândia',
  PR: 'Porto Rico',
  UM: 'U.S. Minor Outlying Islands|United States Minor Outlying Islands|US Outlying Islands|Wake Island|Midway',
  TF: 'French Southern and Antarctic Lands|French Southern Territories|TAAF|Kerguelen|Kerguelen Islands|Îles Kerguelen',
  HM: 'Heard Island|Heard Island and McDonald Islands|Heard & McDonald Islands',
  GS: 'South Georgia and the South Sandwich Islands|South Sandwich Islands|Géorgie du Sud-et-les îles Sandwich du Sud|Islas Georgias del Sur|Islas Georgias del Sur y Sandwich del Sur',
  IO: 'BIOT|Chagos|Chagos Islands|Chagos Archipelago|Diego Garcia',
  CX: 'Christmas Island|Cocos Islands|Cocos (Keeling) Islands|Keeling Islands|Île Christmas|Isla de Navidad|Weihnachtsinsel|Isola di Natale|Ilha Christmas|Îles Cocos|Islas Cocos|Kokosinseln|Isole Cocos|Ilhas Cocos|Indian Ocean Territories',
  SH: 'St Helena|St. Helena|Saint Helena, Ascension and Tristan da Cunha|Sainte-Hélène|Santa Elena|Sant\'Elena|Santa Helena',
  BL: 'St Barts|St. Barts|Saint Barts|St Barthelemy|Saint-Barthélemy',
  MF: 'St Martin|St. Martin|Saint Martin (French part)|Saint-Martin',
  SX: 'Sint Maarten (Dutch part)|St Maarten|Saint Martin (Dutch part)',
  PM: 'St Pierre and Miquelon|St. Pierre & Miquelon|Saint-Pierre-et-Miquelon',
  WF: 'Wallis-et-Futuna|Wallis & Futuna',
  TC: 'Turks & Caicos|Turks and Caicos|TCI',
  PN: 'Pitcairn',
  CK: 'Cook Islands',
  NF: 'Norfolk',
  KY: 'Caymans|Cayman',
  GI: 'Gibraltar',
  JE: 'Jersey',
  GG: 'Guernsey|Guernesey',
  IM: 'Isle of Man|Île de Man|Isla de Man|Insel Man|Isola di Man|Ilha de Man',
  DE: 'Deutschland',
  ES: 'España',
  IT: 'Italia',
  BR: 'Brasil',
  MX: 'México',
  DO: 'Dominican Rep.|DR',
  GM: 'The Gambia|Gambie',
  BS: 'The Bahamas',
  SB: 'Solomons',
  MH: 'Marshalls',
  BO: 'Plurinational State of Bolivia',
  VE: 'Bolivarian Republic of Venezuela',
  TZ: 'United Republic of Tanzania',
  MD: 'Republic of Moldova|Moldavia|Moldavie|Moldawien|Moldávia',
  IE: 'Eire|Éire|Republic of Ireland',
  CH: 'Schweiz|Svizzera|Suisse',
  AT: 'Österreich|Oesterreich',
  GR: 'Hellas|Ellada',
  JP: 'Nippon|Nihon',
  CY: 'Northern Cyprus|North Cyprus',
  SO: 'Somaliland',
  XK: 'Kosova|Kosove|Kosovë',
  KZ: 'Qazaqstan',
  BY: 'Belorussia|Byelorussia|Biélorussie|Bielorrusia|Weißrussland|Weissrussland|Bielorussia|Bielorrússia',
  KG: 'Kirghizia|Kirghizistan|Kirgistan|Kirgisistan|Kirguistán|Kirghizistan|Quirguistão|Quirguízia',
  ME: 'Crna Gora',
  MV: 'Maldive Islands',
  SC: 'Seychelles Islands'
};

const T = topo.transform, A0 = topo.arcs.map(a => {
  let x = 0, y = 0;
  return a.map(p => { x += p[0]; y += p[1]; return [x * T.scale[0] + T.translate[0], y * T.scale[1] + T.translate[1]]; });
});
const geoms = topo.objects.countries.geometries;
const units = new Map();
const unitOf = [];
geoms.forEach((g, gi) => {
  const nm = g.properties.name;
  if (DROP.has(nm)) { unitOf[gi] = null; return; }
  let code = BY_NAME[nm] || (g.id ? iso.numericToAlpha2(g.id) : null);
  if (!code) throw new Error('no code for ' + nm);
  if (!units.has(code)) units.set(code, { code, geoms: [], polys: [] });
  const u = units.get(code);
  u.geoms.push(gi);
  unitOf[gi] = code;
  const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
  polys.forEach(p => u.polys.push(p));
});
const contOf = {};
Object.entries(CONT).forEach(([k, v]) => v.split(' ').forEach(c => { contOf[c] = CONT_ID[k]; }));
for (const c of UN) if (!units.has(c)) throw new Error('missing UN member ' + c);
const list = [...units.values()];
list.forEach(u => {
  u.type = u.code === 'AQ' ? 2 : SOV.has(u.code) ? 0 : 1;
  if (u.type < 2 && contOf[u.code] == null) throw new Error('no continent for ' + u.code);
});
list.sort((a, b) => a.type - b.type || a.code.localeCompare(b.code));
console.log('units', list.length, 'sovereign', list.filter(u => u.type === 0).length, 'territories', list.filter(u => u.type === 1).length);

const ringPts = r => {
  const out = [];
  r.forEach(i => {
    const a = i < 0 ? A0[~i].slice().reverse() : A0[i];
    a.forEach((p, k) => { if (k || !out.length) out.push(p); });
  });
  let off = 0, hit = false;
  const un = out.map((p, k) => { if (k) { const d = p[0] - out[k - 1][0]; if (d > 180) { off -= 360; hit = true; } else if (d < -180) { off += 360; hit = true; } } return [p[0] + off, p[1]]; });
  return hit && Math.abs(off) < 1 ? un : out;
};
const ringArea = pts => {
  let s = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % n];
    s += (x2 - x1) * D2R * (2 + Math.sin(y1 * D2R) + Math.sin(y2 * D2R));
  }
  return s * R * R / 2;
};
const polyArea = p => p.reduce((a, r, k) => a + (k ? -1 : 1) * Math.abs(ringArea(ringPts(r))), 0);
const vec = ([lo, la]) => { const c = Math.cos(la * D2R); return [c * Math.cos(lo * D2R), c * Math.sin(lo * D2R), Math.sin(la * D2R)]; };
const lonlat = v => { const n = Math.hypot(v[0], v[1], v[2]); return [Math.atan2(v[1], v[0]) / D2R, Math.asin(v[2] / n) / D2R]; };
const inside = (rs, x, y) => { let c = false; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const edgeD = (rs, x, y) => { const k = Math.cos(y * D2R); let m = Infinity; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const ax = (r[i][0] - x) * k, ay = r[i][1] - y, bx = (r[j][0] - x) * k, by = r[j][1] - y, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0; const ex = ax + t * dx, ey = ay + t * dy; if (ex * ex + ey * ey < m) m = ex * ex + ey * ey; } return Math.sqrt(m); };
const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

list.forEach(u => {
  u.areas = u.polys.map(polyArea);
  u.area = u.areas.reduce((a, b) => a + b, 0);
  let bi = 0;
  u.areas.forEach((a, i) => { if (a > u.areas[bi]) bi = i; });
  u.big = bi;
  const pts = ringPts(u.polys[bi][0]);
  let cx = 0, cy = 0, cz = 0, sw = 0;
  const o = vec(pts[0]);
  for (let i = 1; i + 1 < pts.length; i++) {
    const b = vec(pts[i]), c = vec(pts[i + 1]);
    const ab = [b[0] - o[0], b[1] - o[1], b[2] - o[2]], ac = [c[0] - o[0], c[1] - o[1], c[2] - o[2]];
    const cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const m = [(o[0] + b[0] + c[0]) / 3, (o[1] + b[1] + c[1]) / 3, (o[2] + b[2] + c[2]) / 3];
    const w = cr[0] * m[0] + cr[1] * m[1] + cr[2] * m[2];
    cx += m[0] * w; cy += m[1] * w; cz += m[2] * w; sw += w;
  }
  let cv = Math.hypot(cx, cy, cz) > 1e-12 ? (sw < 0 ? [-cx, -cy, -cz] : [cx, cy, cz]) : vec(pts[0]);
  const n = Math.hypot(...cv); cv = cv.map(x => x / n);
  if (u.areas[bi] < 50) { const s = pts.reduce((a, p) => { const v = vec(p); return [a[0] + v[0], a[1] + v[1], a[2] + v[2]]; }, [0, 0, 0]); const m = Math.hypot(...s); cv = s.map(x => x / m); }
  u.center = lonlat(cv);
  u.rad = Math.max(0.05, ...pts.map(p => ang(vec(p), cv) / D2R));
  if (u.areas[bi] >= 50) {
    const rs = u.polys[bi].map(ringPts);
    const xs = rs[0].map(p => p[0]), ys = rs[0].map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let [cl, ca] = u.center;
    if (cl < x0 && cl + 360 <= x1) cl += 360; else if (cl > x1 && cl - 360 >= x0) cl -= 360;
    const span = Math.min((x1 - x0) * Math.cos(ca * D2R), y1 - y0);
    const cin = inside(rs, cl, ca), cd = cin ? edgeD(rs, cl, ca) : -1;
    if (!cin || cd < span * 0.12) {
      let best = null, bd = -1;
      const N = 40;
      for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
        const x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N;
        if (!inside(rs, x, y)) continue;
        const d = edgeD(rs, x, y) - Math.hypot((x - cl) * Math.cos(ca * D2R), y - ca) * 0.08;
        if (d > bd) { bd = d; best = [x, y]; }
      }
      if (best && (!cin || edgeD(rs, best[0], best[1]) > cd * 1.6)) u.center = [((best[0] + 540) % 360) - 180, best[1]];
    }
  }
});

const t0 = Date.now();
const DC = process.env.DCACHE && fs.existsSync(process.env.DCACHE) ? JSON.parse(fs.readFileSync(process.env.DCACHE, 'utf8')) : null;
list.forEach(u => {
  if (u.type === 2 || DC) return;
  const seen = new Set(), P = [];
  u.polys.forEach(p => p.forEach(r => r.forEach(i => { const k = i < 0 ? ~i : i; if (seen.has(k)) return; seen.add(k); A0[k].forEach(q => P.push(...vec(q))); })));
  u.P = new Float64Array(P);
  const n = P.length / 3;
  let c = [0, 0, 0];
  for (let i = 0; i < n; i++) { c[0] += P[3 * i]; c[1] += P[3 * i + 1]; c[2] += P[3 * i + 2]; }
  const m = Math.hypot(...c); c = m > 1e-9 ? c.map(x => x / m) : [P[0], P[1], P[2]];
  let mn = 1;
  for (let i = 0; i < n; i++) mn = Math.min(mn, c[0] * P[3 * i] + c[1] * P[3 * i + 1] + c[2] * P[3 * i + 2]);
  u.cap = c; u.capR = Math.acos(Math.max(-1, Math.min(1, mn)));
  u.tree = kdBuild(u.P);
});
function kdBuild(P) {
  const n = P.length / 3, idx = new Int32Array(n), ax = new Int8Array(n);
  for (let i = 0; i < n; i++) idx[i] = i;
  const sel = (lo, hi, k, a) => {
    while (hi > lo) {
      const pv = P[3 * idx[(lo + hi) >> 1] + a];
      let i = lo, j = hi;
      while (i <= j) {
        while (P[3 * idx[i] + a] < pv) i++;
        while (P[3 * idx[j] + a] > pv) j--;
        if (i <= j) { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; i++; j--; }
      }
      if (k <= j) hi = j; else if (k >= i) lo = i; else return;
    }
  };
  const build = (lo, hi) => {
    if (hi - lo < 1) return;
    let a = 0, best = -1;
    for (let d = 0; d < 3; d++) {
      let mn = Infinity, mx = -Infinity;
      for (let i = lo; i < hi; i++) { const v = P[3 * idx[i] + d]; if (v < mn) mn = v; if (v > mx) mx = v; }
      if (mx - mn > best) { best = mx - mn; a = d; }
    }
    const mid = (lo + hi) >> 1;
    sel(lo, hi - 1, mid, a);
    ax[mid] = a;
    build(lo, mid); build(mid + 1, hi);
  };
  build(0, n);
  const Tr = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) { Tr[3 * i] = P[3 * idx[i]]; Tr[3 * i + 1] = P[3 * idx[i] + 1]; Tr[3 * i + 2] = P[3 * idx[i] + 2]; }
  return { T: Tr, ax, n };
}
function kdNN(t, x, y, z, best) {
  const { T: Tr, ax } = t;
  const rec = (lo, hi) => {
    if (lo >= hi) return;
    const mid = (lo + hi) >> 1, o = 3 * mid;
    const dx = x - Tr[o], dy = y - Tr[o + 1], dz = z - Tr[o + 2], d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < best) best = d2;
    const a = ax[mid], diff = (a === 0 ? x : a === 1 ? y : z) - Tr[o + a];
    if (diff < 0) { rec(lo, mid); if (diff * diff < best) rec(mid + 1, hi); }
    else { rec(mid + 1, hi); if (diff * diff < best) rec(lo, mid); }
  };
  rec(0, t.n);
  return best;
}
const game = list.filter(u => u.type < 2);
const G = game.length, dist = new Float64Array(G * G);
if (DC) DC.forEach((v, k) => { dist[k] = v; });
else for (let i = 0; i < G; i++) for (let j = i + 1; j < G; j++) {
  let a = game[i], b = game[j];
  if (a.P.length > b.P.length) { const t = a; a = b; b = t; }
  let best = Infinity, thr = -2;
  const P = a.P, c = b.cap, n = P.length / 3;
  for (let k = 0; k < n; k++) {
    const x = P[3 * k], y = P[3 * k + 1], z = P[3 * k + 2];
    if (x * c[0] + y * c[1] + z * c[2] < thr) continue;
    const d2 = kdNN(b.tree, x, y, z, best);
    if (d2 < best) {
      best = d2;
      const th = 2 * Math.asin(Math.min(1, Math.sqrt(best) / 2)) + b.capR;
      thr = th >= Math.PI ? -2 : Math.cos(th);
      if (best === 0) break;
    }
  }
  const km = 2 * Math.asin(Math.min(1, Math.sqrt(best) / 2)) * R;
  dist[i * G + j] = dist[j * G + i] = km;
}
console.log('distances', ((Date.now() - t0) / 1000).toFixed(1) + 's');
if (process.env.DCACHE && !DC) fs.writeFileSync(process.env.DCACHE, JSON.stringify(Array.from(dist, v => Math.round(v * 1000) / 1000)));

const nb = tc.neighbors(geoms);
let bad = 0;
nb.forEach((l, i) => l.forEach(j => {
  const a = unitOf[i], b = unitOf[j];
  if (!a || !b || a === b) return;
  const ia = game.findIndex(u => u.code === a), ib = game.findIndex(u => u.code === b);
  if (ia < 0 || ib < 0) return;
  if (dist[ia * G + ib] !== 0) { bad++; console.log('arc neighbours but not 0:', a, b, dist[ia * G + ib]); }
}));
console.log('topology neighbour check', bad ? bad + ' problems' : 'ok');

const arcUse = new Map();
list.forEach(u => u.polys.forEach(p => p.forEach(r => r.forEach(i => {
  const k = i < 0 ? ~i : i;
  if (!arcUse.has(k)) arcUse.set(k, []);
  arcUse.get(k).push(u.code);
}))));
const EPS = +(process.env.EPS || 0.025), MINA = +(process.env.MINA || 30);
list.forEach(u => {
  const ord = u.areas.map((a, i) => i).sort((x, y) => u.areas[y] - u.areas[x]);
  const top = new Set(ord.slice(0, 4));
  u.keep = u.polys.map((p, i) => u.area < 30000 || top.has(i) || u.areas[i] >= MINA);
});
const usedArcs = new Set();
list.forEach(u => u.polys.forEach((p, i) => { if (u.keep[i]) p.forEach(r => r.forEach(a => usedArcs.add(a < 0 ? ~a : a))); }));
const dp = (pts, eps) => {
  const n = pts.length;
  if (n < 3) return pts.slice();
  const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  const cl = Math.cos(pts.reduce((a, p) => a + p[1], 0) / n * D2R);
  const st = [[0, n - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    const ax_ = pts[a][0] * cl, ay = pts[a][1], bx = pts[b][0] * cl, by = pts[b][1];
    const dx = bx - ax_, dy = by - ay, L2 = dx * dx + dy * dy;
    let md = -1, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const px = pts[i][0] * cl - ax_, py = pts[i][1] - ay;
      let d;
      if (L2 < 1e-18) d = Math.hypot(px, py);
      else { const t = Math.max(0, Math.min(1, (px * dx + py * dy) / L2)); d = Math.hypot(px - t * dx, py - t * dy); }
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((p, i) => keep[i]);
};
const ARCS = [], arcMap = new Map();
let npts = 0;
[...usedArcs].sort((a, b) => a - b).forEach(k => {
  const a = A0[k];
  let s;
  const closed = a.length > 3 && a[0][0] === a[a.length - 1][0] && a[0][1] === a[a.length - 1][1];
  if (closed) {
    let fi = 1, fd = -1;
    a.forEach((p, i) => { const d = Math.hypot(p[0] - a[0][0], p[1] - a[0][1]); if (d > fd) { fd = d; fi = i; } });
    s = dp(a.slice(0, fi + 1), EPS).concat(dp(a.slice(fi), EPS).slice(1));
    if (s.length < 4) { const n = a.length - 1; s = [a[0], a[Math.floor(n / 3)], a[Math.floor(2 * n / 3)], a[0]]; }
  } else s = dp(a, EPS);
  const qp = [];
  s.forEach(p => { const q = [Math.round(p[0] * Q), Math.round(p[1] * Q)]; const l = qp[qp.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) qp.push(q); });
  if (closed && qp.length < 4) { const n = a.length - 1; qp.length = 0; [0, Math.floor(n / 3), Math.floor(2 * n / 3), 0].forEach(i => qp.push([Math.round(a[i][0] * Q), Math.round(a[i][1] * Q)])); }
  if (qp.length < 2) qp.push(qp[0].slice());
  arcMap.set(k, ARCS.length);
  const use = arcUse.get(k) || [];
  const kind = use.length === 1 ? 'c' : new Set(use).size === 1 ? 'i' : 'b';
  ARCS.push({ q: qp, kind });
  npts += qp.length;
});
console.log('arcs', ARCS.length, 'points', npts);

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const vi = n => { n = n < 0 ? ((-n) << 1) - 1 : n << 1; let s = ''; while (n >= 32) { s += B64[32 | (n & 31)]; n >>>= 5; } return s + B64[n]; };
let arcStr = '';
ARCS.forEach(a => {
  arcStr += vi(a.q.length);
  let px = 0, py = 0;
  a.q.forEach(([x, y]) => { arcStr += vi(x - px) + vi(y - py); px = x; py = y; });
});
const enc12 = v => B64[v >> 6] + B64[v & 63];
const dcode = km => km < 1000 ? Math.round(km) : Math.min(4095, 1000 + Math.round((km - 1000) / 10));
let dStr = '';
for (let i = 0; i < G; i++) for (let j = i + 1; j < G; j++) dStr += enc12(dcode(dist[i * G + j]));

const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’'`´.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const U = list.map(u => {
  const c = u.code;
  const cl = c === 'XK' ? 'XK' : c;
  const names = LANGS.map((l, i) => {
    const o = NAMES[c] && NAMES[c][i];
    if (o) return o;
    if (c === 'CX') return NAMES.CX[i];
    if (c === 'AQ') return DN[i].of('AQ');
    return DN[i].of(cl).replace(/’/g, "'");
  });
  const al = new Set();
  LANGS.forEach((l, i) => { if (c !== 'CX') { al.add(DN[i].of(cl).replace(/’/g, "'")); al.add(DNS[i].of(cl).replace(/’/g, "'")); } });
  if (!['CD', 'CG', 'XK', 'CX', 'AQ'].includes(c)) (iso.getName(c, 'en', { select: 'all' }) || []).forEach(n => al.add(n));
  (ALIAS[c] || '').split('|').filter(Boolean).forEach(n => al.add(n));
  const seenN = new Set(names.map(norm));
  const aliases = [...al].filter(n => { const k = norm(n); if (!k || seenN.has(k)) return false; seenN.add(k); return true; });
  const polys = u.polys.filter((p, i) => u.keep[i]).map(p => p.map(r => r.map(i => i < 0 ? ~arcMap.get(~i) : arcMap.get(i))));
  return [c, u.type, u.type < 2 ? contOf[c] : -1, Math.round(u.area), +u.center[0].toFixed(3), +u.center[1].toFixed(3), +u.rad.toFixed(2), names, aliases.join('|'), polys];
});
const cnt = {};
U.forEach(u => { if (u[1] > 1) return; [...u[7], ...u[8].split('|')].filter(Boolean).forEach(n => { const k = norm(n); (cnt[k] = cnt[k] || new Set()).add(u[0]); }); });
Object.entries(cnt).forEach(([k, s]) => { if (s.size > 1) console.log('alias clash', k, [...s].join(',')); });
const world = { q: Q, a: arcStr, k: ARCS.map(a => a.kind).join(''), u: U, d: dStr };
fs.writeFileSync(OUT, JSON.stringify(world));
console.log('wrote', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
if (process.env.DUMP) {
  const pick = process.env.DUMP.split(',');
  for (const p of pick) { const [x, y] = p.split('-'); const i = game.findIndex(u => u.code === x), j = game.findIndex(u => u.code === y); console.log(p, i < 0 || j < 0 ? '?' : dist[i * G + j].toFixed(1)); }
}
