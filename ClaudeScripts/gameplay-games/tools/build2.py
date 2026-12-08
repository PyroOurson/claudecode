import gzip
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GAMES = os.path.join(ROOT, 'games')
PAGE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.build', 'page')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'built')
KEYTAG = hashlib.sha256(('gameplay-names|' + (os.environ.get('GATE_PASS', '').strip() or ('key:' + os.environ['GATE_KEY'].strip() if os.environ.get('GATE_KEY', '').strip() else ''))).encode('utf-8')).digest()
PLAIN = os.path.join(PAGE, 'plain')
DIR = 'gameplay/'
INLINE = int(os.environ.get('INLINE_COVERS', '8'))
MIME = {'.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.avif': 'image/avif'}
sys.path.insert(0, HERE)
from meta_rows import DELETED, SLUG
PACK = int(os.environ.get('PACK_COVERS', '25'))


def read(fn):
    with open(fn, encoding='utf-8', newline='') as f:
        return f.read()


def name_of(data):
    return hashlib.sha256(KEYTAG + data.encode('utf-8')).hexdigest()[:20]


def find_cover(gid):
    for ext in ('.webp', '.jpg', '.jpeg', '.avif', '.png'):
        for b in (SLUG.get(gid, gid), gid):
            p = os.path.join(GAMES, b, 'cover' + ext)
            if os.path.isfile(p) and os.path.getsize(p) > 0:
                return p, ext
    return None, None


def tone(path):
    try:
        from PIL import Image
        im = Image.open(path).convert('RGB').resize((1, 1), Image.LANCZOS)
        r, g, b = im.getpixel((0, 0))
        return '#%02x%02x%02x' % (r, g, b)
    except Exception:
        return None


def small_cover(path, data):
    try:
        from PIL import Image
    except Exception:
        return None
    cache = os.path.join(ROOT, '.build', 'cv640')
    fn = os.path.join(cache, hashlib.sha256(data).hexdigest()[:32] + '.webp')
    if not os.path.isfile(fn):
        try:
            im = Image.open(path)
            im.load()
            if im.width <= 704:
                return None
            im = im.convert('RGBA' if 'A' in im.getbands() or 'transparency' in im.info else 'RGB')
            im = im.resize((640, max(1, round(im.height * 640 / im.width))), Image.LANCZOS)
            os.makedirs(cache, exist_ok=True)
            im.save(fn + '.tmp', 'WEBP', quality=85, method=6)
            os.replace(fn + '.tmp', fn)
        except Exception:
            return None
    with open(fn, 'rb') as f:
        small = f.read()
    return small if 0 < len(small) < len(data) * 0.85 else None


def js(v):
    s = json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    return s.replace('</', '<\\/').replace('<!--', '<\\!--').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')


LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt']


def split_rows(portal):
    i = portal.find("const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt']")
    a = portal.find('\nconst R = [\n', i)
    b = portal.find('\n];\nconst MON = ', a)
    if i < 0 or a < 0 or b < 0:
        return portal, None
    rows = []
    for line in portal[a + len('\nconst R = [\n'):b].split('\n'):
        if not line.strip():
            continue
        try:
            r = json.loads(line.rstrip().rstrip(','))
        except ValueError:
            print('build2: a translation row is not plain JSON, the table stays in the page')
            return portal, None
        if not isinstance(r, list) or not r or not all(isinstance(x, str) for x in r):
            print('build2: a translation row has an unexpected shape, the table stays in the page')
            return portal, None
        rows.append(r)
    out = {}
    for li in range(1, len(LANGS)):
        flat = []
        for r in rows:
            if len(r) > li and r[li]:
                flat += [r[0], r[li]]
        out[LANGS[li]] = json.dumps(flat, ensure_ascii=False, separators=(',', ':'))
    return portal[:a] + '\nconst R = [' + portal[b + 1:], out


def main():
    games_in = [(e['folder'], os.path.join(GAMES, e['folder'], e['folder'] + '.js')) for e in json.load(open(os.path.join(GAMES, 'order.json'))) if e['listed']]
    for n, f in games_in:
        if not os.path.isfile(f):
            sys.exit('missing game file ' + f)
    pre = read(os.path.join(PAGE, 'head.html'))
    portal = read(os.path.join(PAGE, 'portal.js'))
    last = read(os.path.join(PAGE, 'end.html'))
    extra = re.findall(r'<script>\n?(.*?)</script>\n?', last, re.S)
    last = re.sub(r'<script>\n?.*?</script>\n?', '', last, flags=re.S)
    assert last.startswith('</script>'), last[:40]
    if os.path.isdir(PLAIN):
        shutil.rmtree(PLAIN)
    os.makedirs(os.path.join(PLAIN, 'files'))
    extra_fn = os.path.join(PLAIN, 'extra.js')
    with open(extra_fn, 'w', encoding='utf-8') as f:
        f.write('\n'.join(extra))
    meta_fn = os.path.join(PLAIN, 'meta.json')
    list_fn = os.path.join(PLAIN, 'games.json')
    with open(list_fn, 'w', encoding='utf-8') as f:
        json.dump(games_in, f)
    r = subprocess.run(['node', os.path.join(HERE, 'meta2.js'), os.path.join(PAGE, 'portal.js'), list_fn, meta_fn, extra_fn])
    if r.returncode != 0:
        sys.exit('meta2.js failed')
    meta = json.load(open(meta_fn, encoding='utf-8'))
    if meta['problems']:
        sys.exit('metadata problems: ' + '; '.join(meta['problems']))
    gone = [g['id'] for g in meta['games'] if g['id'] in DELETED]
    if gone:
        print('build2: leaving out deleted games still registered by game files:', ', '.join(gone))
    meta['games'] = [g for g in meta['games'] if g['id'] not in DELETED]
    for k in ('covers', 'shots'):
        meta[k] = {i: v for i, v in meta[k].items() if i not in DELETED}
    rank = [m.group(1) for m in re.finditer(r'^\s*\["([a-z0-9-]+)", "', portal, re.M)]
    popular = json.loads(re.search(r'const POPULAR = (\[[^\]]*\]);', portal).group(1).replace("'", '"'))
    ids = [g['id'] for g in meta['games']]
    order = [i for i in rank if i in ids] + [i for i in ids if i not in rank]
    plan = {'dir': DIR, 'files': []}

    def emit(data, ext):
        nm = name_of(data)
        with open(os.path.join(PLAIN, 'files', nm + ext), 'w', encoding='utf-8', newline='') as f:
            f.write(data)
        plan['files'].append(nm + ext)
        return nm

    def emit_bin(data, ext):
        nm = hashlib.sha256(KEYTAG + data).hexdigest()[:20]
        with open(os.path.join(PLAIN, 'files', nm + ext), 'wb') as f:
            f.write(data)
        plan['files'].append(nm + ext)
        return nm

    cv = {}
    for g in meta['games']:
        p, ext = find_cover(g['id'])
        if not p:
            continue
        with open(p, 'rb') as f:
            data = f.read()
        if len(data) > 200000:
            print('build2: cover %s is large (%d KB)' % (g['id'], len(data) // 1024))
        cv[g['id']] = {'cv': emit_bin(data, ext), 'cvx': ext[1:], 'cvt': MIME[ext]}
        small = small_cover(p, data)
        if small:
            cv[g['id']]['cs'] = emit_bin(small, '.webp')
        c = tone(p)
        if c:
            cv[g['id']]['cc'] = c
    for i in cv:
        meta['covers'].pop(i, None)
        meta['shots'].pop(i, None)
    bare = [g['id'] for g in meta['games'] if g['id'] not in cv]
    if bare:
        print('build2: no cover.webp in the game folder for %s (the site draws a plain tile instead)' % ', '.join(bare))
    part_file, part_size = {}, {}
    for n, fn in games_in:
        src = read(fn)
        part_file[n] = emit(src, '.js')
        part_size[n] = len(gzip.compress(src.encode('utf-8'), 9))
    legal_file = emit(read(os.path.join(PAGE, 'legal.js')), '.js') if os.path.exists(os.path.join(PAGE, 'legal.js')) else None
    staff_file = emit(read(os.path.join(PAGE, 'staff.js')), '.js') if os.path.exists(os.path.join(PAGE, 'staff.js')) else None
    calls_file = emit(read(os.path.join(PAGE, 'calls.js')), '.js') if os.path.exists(os.path.join(PAGE, 'calls.js')) else None
    chat_file = emit(read(os.path.join(PAGE, 'chat.js')), '.js') if os.path.exists(os.path.join(PAGE, 'chat.js')) else None
    recap_file = emit(read(os.path.join(PAGE, 'recap.js')), '.js') if os.path.exists(os.path.join(PAGE, 'recap.js')) else None
    page_js, lang_rows = split_rows(portal)
    langs = {k: emit(v, '.json') for k, v in lang_rows.items()} if lang_rows else {}
    plan['lang'] = langs
    covers, shots = meta['covers'], meta['shots']
    have = [i for i in order if i in covers or i in shots]
    first = set(have[:INLINE]) | {i for i in popular if i in covers or i in shots}
    inline_c = {i: covers[i] for i in have if i in first and i in covers}
    inline_s = {i: shots[i] for i in have if i in first and i in shots}
    rest = [i for i in have if i not in first]
    packs = []
    for a in range(0, len(rest), PACK):
        chunk = rest[a:a + PACK]
        body = js({'c': {i: covers[i] for i in chunk if i in covers}, 's': {i: shots[i] for i in chunk if i in shots}})
        packs.append({'f': emit(body, '.json'), 'ids': chunk})
    plan['packs'] = [p['f'] for p in packs]
    plan['pre'] = plan['packs'][:6] + [cv[i]['cv'] for i in order if i in cv][:10]
    plan['pres'] = plan['packs'][:6] + [cv[i].get('cs', cv[i]['cv']) for i in order if i in cv][:10]
    games = []
    for g in meta['games']:
        fmt = g.pop('format', None)
        g.pop('cssLen', None)
        part = g.pop('part')
        g['lazy'] = part_file[part]
        g['size'] = part_size[part]
        g.update(cv.get(g['id'], {}))
        if g['id'] in cv:
            g.pop('icon', None)
        body = js(g)
        if fmt:
            if re.search(r'</script|<!--', fmt, re.I):
                sys.exit('format of %s cannot be inlined' % g['id'])
            body = body[:-1] + ',"format":' + fmt + '}'
        games.append(body)
    cat = 'Object.assign(Ameplay.covers, ' + js(inline_c) + ');\n'
    if inline_s:
        cat += 'Object.assign(Ameplay.shots, ' + js(inline_s) + ');\n'
    cat += 'Ameplay.lazy({k:"%%GPKEY%%",dir:' + js(DIR) + (',legal:' + js(legal_file) if legal_file else '') + (',staff:' + js(staff_file) if staff_file else '') + (',calls:' + js(calls_file) if calls_file else '') + (',chat:' + js(chat_file) if chat_file else '') + (',recap:' + js(recap_file) if recap_file else '') + (',langs:' + js(langs) if langs else '') + ',packs:' + js(packs) + ',games:[\n' + ',\n'.join(games) + '\n]});\n'
    page = pre + '<script>\n' + page_js + '</script>\n<script>\n' + cat + last
    with open(os.path.join(PLAIN, 'index.html'), 'w', encoding='utf-8', newline='') as f:
        f.write(page)
    with open(os.path.join(PLAIN, 'plan.json'), 'w') as f:
        json.dump(plan, f)
    print('build2: index %d bytes (%d gz), %d games, %d game files, %d cover images, %d cover packs, %d inline covers, %d small covers, %d translation files' % (len(page.encode('utf-8')), len(gzip.compress(page.encode('utf-8'), 9)), len(games), len(part_file), len(cv), len(packs), len(inline_c) + len(inline_s), sum(1 for v in cv.values() if 'cs' in v), len(langs)))
    r = subprocess.run(['node', os.path.join(HERE, 'gate2.js'), PLAIN, OUT])
    if r.returncode != 0:
        sys.exit('gate2.js failed')


if __name__ == '__main__':
    main()
