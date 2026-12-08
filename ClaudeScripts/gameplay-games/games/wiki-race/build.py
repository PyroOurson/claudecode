import gzip, json, os, re, sys, time, urllib.parse, urllib.request

A = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(A, 'wiki-race.js')
DATA = os.path.join(A, 'data.json')
LIST = os.path.join(A, 'articles.txt')
LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt']
UA = 'GameplayGamesWikiRaceBuild/1.0 (game data build script)'
MIN_LEN = 6000
SENS = re.compile(r'suicid|murder|meurtre|\bmord|omicid|assassin|asesin|ermordet|serial kill|terroris|genocid|g[eé]nocid|v[oö]lkermord|massacre|massaker|masacre|\bstrage\b|\brape\b|\bviol\b|vergewaltig|sexual (?:abuse|violence|assault)|sex crime|abus sexuel|pornogra|\berotic|[eé]rotique|\berotik|nudit|nudism|desnud|\bnackt|\bnudi\b|\bdrogas?\b|\bdrogues?\b|recreational drug|psychoactive|cannabis|(?<![Nn]on-)alcoholic (?:beverage|drink)|boissons? alcoolis|bebidas? alcoh[oó]lica|alkoholische getr|bevande alcoliche|\btortur|\bnazis?\b|nazismo|nazisme|holocaust|shoah|\bexecuted\b|ex[eé]cut[eé]s?\b|hingerichtet|giustiziat|ejecutad|executad|firearm|prostitu|p[eéä]+dophil|self-harm|automutil', re.I)
ALLOW = {'Q64', 'Q727', 'Q937', 'Q8486', 'Q12190'}


LAST = [0.0]
GAP = float(os.environ.get('WR_GAP', '6.5'))


def fetch(url, params, tries=6):
    req = urllib.request.Request(url + '?' + urllib.parse.urlencode(params), headers={'User-Agent': UA, 'Accept-Encoding': 'gzip', 'Accept': 'application/json'})
    for i in range(tries):
        wait = LAST[0] + GAP - time.time()
        if wait > 0:
            time.sleep(wait)
        LAST[0] = time.time()
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                b = r.read()
                if r.headers.get('Content-Encoding') == 'gzip':
                    b = gzip.decompress(b)
                d = json.loads(b)
                if isinstance(d, dict) and d.get('error', {}).get('code') == 'maxlag':
                    raise IOError('maxlag')
                return d
        except Exception as e:
            if i == tries - 1:
                raise
            ra = getattr(e, 'headers', None) and e.headers.get('Retry-After')
            time.sleep(int(ra) + 1 if ra and ra.isdigit() else 20 + i * 20)


def api(lang, **p):
    p.update(format='json', formatversion='2', maxlag='5')
    out, cont = [], {}
    while True:
        d = fetch('https://%s.wikipedia.org/w/api.php' % lang, dict(p, **cont))
        out.append(d)
        if 'continue' not in d:
            return out
        cont = d['continue']
        time.sleep(.2)


def chunks(a, n=50):
    for i in range(0, len(a), n):
        yield a[i:i + n]


def read_list():
    rows = []
    for ln in open(LIST, encoding='utf-8'):
        ln = ln.strip()
        if not ln:
            continue
        th, tier, title = ln.split(' ', 2)
        rows.append((th, tier, title))
    return rows


def pages_info(lang, titles):
    info = {}
    for part in chunks(titles):
        res = api(lang, action='query', titles='|'.join(part), redirects='1', prop='info|pageprops|categories', ppprop='wikibase_item|disambiguation', clshow='!hidden', cllimit='max')
        norm = {}
        for d in res:
            q = d.get('query', {})
            for x in q.get('normalized', []):
                norm[x['from']] = x['to']
            for x in q.get('redirects', []):
                norm[x['from']] = x['to']
            for p in q.get('pages', []):
                cur = info.setdefault(p['title'], {'title': p['title'], 'missing': 'missing' in p, 'len': p.get('length', 0), 'pp': p.get('pageprops', {}), 'cats': []})
                cur['cats'] += [c['title'] for c in p.get('categories', [])]
                if p.get('pageprops'):
                    cur['pp'] = p['pageprops']
        for t in part:
            f = t
            for _ in range(3):
                f = norm.get(f, f)
            if f in info:
                info[t] = info[f]
        time.sleep(.3)
    return info


def sitelinks(qids):
    out = {}
    for part in chunks(qids):
        d = fetch('https://www.wikidata.org/w/api.php', {'action': 'wbgetentities', 'ids': '|'.join(part), 'props': 'sitelinks', 'sitefilter': '|'.join(l + 'wiki' for l in LANGS), 'format': 'json', 'formatversion': '2', 'maxlag': '5'})
        for q, e in d.get('entities', {}).items():
            out[q] = {k[:-4]: v['title'] for k, v in e.get('sitelinks', {}).items()}
        time.sleep(.3)
    return out


def countries():
    q = 'SELECT DISTINCT ?item WHERE { { ?item wdt:P31 wd:Q3624078 } UNION { ?item wdt:P31 wd:Q6256 } FILTER NOT EXISTS { ?item wdt:P576 ?end } }'
    d = fetch('https://query.wikidata.org/sparql', {'query': q, 'format': 'json'})
    qids = sorted({b['item']['value'].rsplit('/', 1)[1] for b in d['results']['bindings']}, key=lambda s: int(s[1:]))
    sl = sitelinks(qids)
    return qids, {l: sorted({sl[q][l] for q in qids if q in sl and l in sl[q]}) for l in LANGS}


def do_fetch():
    rows = read_list()
    en = pages_info('en', [r[2] for r in rows])
    items, seen, log = [], set(), []
    for th, tier, t in rows:
        p = en.get(t)
        if not p or p['missing']:
            log.append('missing en: ' + t); continue
        q = p['pp'].get('wikibase_item')
        if not q or q in seen:
            log.append('no item or duplicate: ' + t); continue
        seen.add(q)
        items.append([q, th, tier, p['title']])
    sl = sitelinks([i[0] for i in items])
    out = []
    for q, th, tier, ent in items:
        out.append({'q': q, 'th': th, 'tier': tier, 't': {'en': ent}})
        for l in LANGS[1:]:
            if l in sl.get(q, {}):
                out[-1]['t'][l] = sl[q][l]
    for l in LANGS:
        info = pages_info(l, [o['t'][l] for o in out if l in o['t']])
        for o in out:
            t = o['t'].get(l)
            if not t:
                continue
            p = info.get(t)
            why = 'missing' if not p or p['missing'] else 'disambiguation' if 'disambiguation' in p['pp'] else 'short (%d)' % p['len'] if p['len'] < MIN_LEN else None
            if why:
                log.append('%s %s: %s' % (l, t, why)); del o['t'][l]
            else:
                o['t'][l] = p['title']
                bad = [c for c in p['cats'] if SENS.search(c)]
                if bad:
                    o.setdefault('s', {})[l] = bad
    cq, ct = countries()
    json.dump({'items': out, 'countries': cq, 'ctitles': ct}, open(DATA, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
    print('\n'.join(log))
    print('items', len(out), 'per language', {l: sum(1 for o in out if l in o['t']) for l in LANGS}, 'countries', len(cq))


def splice():
    d = json.load(open(DATA, encoding='utf-8'))
    cq = set(d['countries'])
    sens = [o for o in d['items'] if o.get('s') and o['q'] not in ALLOW and any(SENS.search(c) for v in o['s'].values() for c in v)]
    for o in sens:
        print('sensitive, not a start or target:', o['t'].get('en'), '|', next(c for v in o['s'].values() for c in v if SENS.search(c)))
    drop = {o['q'] for o in sens}
    items = [[o['q'], o['th'], o['tier']] + [o['t'].get(l, '') for l in LANGS] for o in d['items'] if o['q'] not in cq and o['q'] not in drop and o['t'].get('en')]
    data = {'items': items, 'cq': d['countries'], 'ct': d['ctitles']}
    line = 'const WR_DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';'
    src = open(GAME, encoding='utf-8', newline='').read()
    a = src.index('const WR_DATA = ')
    b = src.index('\n', a)
    open(GAME, 'w', encoding='utf-8', newline='').write(src[:a] + line + src[b:])
    print('wrote', GAME, len(src[:a] + line + src[b:]), 'bytes,', len(items), 'items')


if __name__ == '__main__':
    if '--fetch' in sys.argv or not os.path.exists(DATA):
        do_fetch()
    splice()
