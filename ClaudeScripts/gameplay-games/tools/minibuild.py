import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from meta_rows import SLUG
P = os.environ.get('GP_PAGE') or os.path.join(ROOT, '.build', 'page')
if len(sys.argv) < 3:
    sys.exit('usage: python minibuild.py OUT.html game-id [game-id ...]')
out, want = sys.argv[1], sys.argv[2:]
want = set(want) | set(SLUG.get(w, w) for w in want)
read = lambda f: open(f, encoding='utf-8', newline='').read()
for f in ('head.html', 'portal.js', 'end.html'):
    if not os.path.exists(os.path.join(P, f)):
        sys.exit('missing %s: run python tools/assemble.py first' % os.path.join(P, f))
portal = read(os.path.join(P, 'portal.js'))
if os.path.exists(os.path.join(P, 'legal.js')):
    portal += '\n' + read(os.path.join(P, 'legal.js'))
games = [e['folder'] for e in json.load(open(os.path.join(ROOT, 'games', 'order.json'))) if e['folder'] in want or any(i in want for i in e['ids'])]
scripts = [portal] + [read(os.path.join(ROOT, 'games', g, g + '.js')) for g in games]
page = read(os.path.join(P, 'head.html')) + ''.join('<script>\n' + s + '</script>\n' for s in scripts[:-1]) + '<script>\n' + scripts[-1] + read(os.path.join(P, 'end.html'))
open(out, 'w', encoding='utf-8', newline='').write(page)
print('built', out, 'with', ', '.join(games) or 'no games')
