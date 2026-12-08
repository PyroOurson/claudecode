import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REPO = os.path.dirname(os.path.dirname(ROOT))
SECRET = os.path.join(os.path.expanduser('~'), '.gameplay', 'gate_secret.txt')
OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'built')
GENERATED = ['games/rocket-league/tools/join.py', 'games/minecraft/mk.py', 'games/krunker/build.py']


def run(name, args=(), env=None):
    print('build: ' + name, flush=True)
    r = subprocess.run([sys.executable, os.path.join(ROOT, *name.split('/'))] + list(args), cwd=ROOT, env=env)
    if r.returncode != 0:
        sys.exit('build: failed at ' + name)


def secret_env():
    env = dict(os.environ)
    if env.get('GATE_PASS', '').strip() or env.get('GATE_KEY', '').strip():
        return env
    if not os.path.exists(SECRET):
        sys.exit('build: the build secret is missing. Put it in ' + SECRET + ' (one line), or set GATE_PASS. See deploy.txt.')
    with open(SECRET, encoding='utf-8') as f:
        env['GATE_PASS'] = f.read().strip()
    if not env['GATE_PASS']:
        sys.exit('build: ' + SECRET + ' is empty')
    return env


def files_list():
    r = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=REPO, stdout=subprocess.PIPE, universal_newlines=True)
    if r.returncode != 0:
        print('build: git not available, files.txt left as it was', flush=True)
        return
    names = sorted(set(n for n in r.stdout.splitlines() if n and os.path.isfile(os.path.join(REPO, n))))
    with open(os.path.join(REPO, 'files.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(names) + '\n')
    print('build: files.txt lists ' + str(len(names)) + ' files')


def main():
    env = secret_env()
    for g in GENERATED:
        run(g)
    run('tools/assemble.py')
    run('tools/build2.py', [os.path.join(ROOT, '.build', 'page'), OUT], env)
    files_list()
    print('build: done, the site is in ' + OUT)


main()
