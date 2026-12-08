import sys, os, json, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(R))
P = os.path.join(ROOT, '.build', 'page')
FILES = ['physics', 'setup', None, 'arena', 'interface', 'visuals']
only = [x for x in os.environ.get('RL_MODELS', '').split(',') if x]
body = []
for name in FILES:
    if name is None:
        md = os.path.join(R, 'models'); ent = []
        for f in sorted(os.listdir(md)) if os.path.isdir(md) else []:
            k = f[:-5]
            if not f.endswith('.json') or k == 'dummy' or (only and k not in only):
                continue
            try:
                m = json.load(open(os.path.join(md, f)))
            except Exception:
                print('skip bad model', f); continue
            ent.append(json.dumps(k) + ': ' + json.dumps(m, separators=(',', ':')))
        body.append('        const crModels = {' + ', '.join(ent) + '};\n')
        continue
    body.append(open(os.path.join(R, 'src', name + '.js'), encoding='utf-8', newline='').read())
js = ''.join(body).replace('\r\n', '\n')
od = os.path.join(ROOT, '.build', 'rocket-league')
os.makedirs(od, exist_ok=True)
jp = os.path.join(od, 'rocket-league.js')
open(jp, 'w', encoding='utf-8', newline='').write(js)
r = subprocess.run(['node', '--check', jp], capture_output=True, text=True)
if r.returncode:
    print('SYNTAX ERROR\n' + r.stderr[-3000:])
    sys.exit(1)
page = [os.path.join(P, f) for f in ('head.html', 'portal.js', 'end.html')]
hp = os.path.join(od, 'rocket-league.html')
if all(os.path.exists(f) for f in page):
    head, portal, end = (open(f, encoding='utf-8', newline='').read() for f in page)
    open(hp, 'w', encoding='utf-8', newline='').write(head + '<script>\n' + portal + '</script>\n<script>\n' + js + end)
else:
    hp = 'no test page (run python tools/assemble.py first)'
if 'nopart' not in sys.argv:
    open(os.path.join(R, 'rocket-league.js'), 'w', encoding='utf-8', newline='').write(js)
print('ok', hp, len(js), 'bytes of game code')
