import os, sys
here = os.path.dirname(os.path.abspath(__file__))
games = os.path.dirname(here)
CORE = ['sim', 'bots', 'view', 'maps', 'game']
GAMES = {'hopfire': 'krunker', 'yolk-ops': 'shell-shockers'}
read = lambda f: open(f, encoding='utf-8', newline='').read().rstrip('\n') + '\n'
want = sys.argv[1:] or list(GAMES)
for g in want:
    src = os.path.join(games, GAMES.get(g, ''), 'src', g + '.js')
    if g not in GAMES or not os.path.exists(src):
        continue
    out = "(() => {\n  'use strict';\n" + ''.join(read(os.path.join(here, 'src', f + '.js')) for f in CORE) + read(src) + '})();\n'
    target = os.path.join(games, GAMES[g], GAMES[g] + '.js')
    open(target, 'w', encoding='utf-8', newline='').write(out)
    print(os.path.abspath(target), len(out))
