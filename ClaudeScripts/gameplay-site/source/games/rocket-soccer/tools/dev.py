import os, subprocess, sys
T = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(T)
W = os.path.join(R, '..', '..', 'w')
if not os.path.exists(os.path.join(W, 'parts', '001_portal.js')):
    subprocess.run([sys.executable, os.path.join(W, 'assemble.py')], check=True, stdout=subprocess.DEVNULL)
r = subprocess.run([sys.executable, os.path.join(T, 'join.py'), 'nopart'], capture_output=True, text=True)
if r.returncode:
    print(r.stdout + r.stderr)
    sys.exit(1)
b = os.path.join(R, 'build')
s = open(os.path.join(b, 'rocket-soccer.html'), encoding='utf-8', newline='').read()
a = 'const SB = { on: !!(SUPABASE_URL && SUPABASE_ANON_KEY)'
assert s.count(a) == 1
s = s.replace(a, 'const SB = { on: false')
open(os.path.join(b, 'dev.html'), 'w', encoding='utf-8', newline='').write(s)
print('ok', os.path.join(b, 'dev.html'))
