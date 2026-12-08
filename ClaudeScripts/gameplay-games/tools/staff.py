import json, os, re, subprocess

STAFF = [
    'adEnter', 'adLoad', 'adTab', 'adTick', 'adLive', 'adDraw', 'adPanel', 'adPanelClose', 'adAct', 'adCopyId', 'adDevices', 'adTileGo',
    'lvKick', 'lvBar', 'lvPoll', 'adTiles', 'stBoot', 'stOpen', 'stLive', 'dgBoot', 'dgLoad', 'dgAcc', 'alLoad', 'abAct',
    'sfaDraw', 'sfaSave', 'sfpSave', 'sfgLoad', 'sfgSet', 'sfgPaint', 'anOpen', 'anClose', 'anCreate', 'taCopy',
    'ipbLoad', 'ipbPreview', 'achLoad', 'achDraw', 'achRoom', 'achGroup', 'achCopy', 'msSearch',
]
BOOT = ['stBoot', 'dgBoot']

NODE = r'''
const vm = require('vm');
const src = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const ok = s => { try { new vm.Script("'use strict';{" + s + "\n}"); return true; } catch (e) { return false; } };
const KW = new Set('break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static await async of get set undefined arguments eval'.split(' '));
const out = [];
for (const text of src) {
  const lines = text.split('\n');
  const cut = [0];
  for (let i = 1; i < lines.length; i++) if (/^[A-Za-z_$(]/.test(lines[i])) cut.push(i);
  cut.push(lines.length);
  const raw = [];
  for (let k = 0; k + 1 < cut.length; k++) raw.push(lines.slice(cut[k], cut[k + 1]).join('\n') + (cut[k + 1] < lines.length ? '\n' : ''));
  const st = [];
  let cur = '';
  for (const r of raw) {
    cur += r;
    const t = cur.trim();
    if (!t) continue;
    if (/[;}]$/.test(t) && ok(cur)) { st.push(cur); cur = ''; }
  }
  if (cur.trim()) { if (!ok(cur)) throw new Error('cannot split: ' + cur.slice(0, 200)); st.push(cur); }
  if (st.join('') !== text.replace(/\s+$/, '') && st.join('') !== text) throw new Error('split lost text');
  out.push(st.map(s => {
    const words = [...new Set(s.match(/[A-Za-z_$][\w$]*/g) || [])];
    const decl = words.filter(w => !KW.has(w) && ok('let ' + w + ';') && !ok(s + '\nlet ' + w + ';'));
    return { s, decl, words };
  }));
}
process.stdout.write(JSON.stringify(out));
'''


def statements(texts):
    r = subprocess.run(['node', '-e', NODE], input=json.dumps(texts), capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise SystemExit('staff split failed: ' + r.stderr[-2000:])
    return json.loads(r.stdout)


ADMIN = dict(roots=STAFF, boot=BOOT, gate='adIsAdmin()', file='LZ.staff', css='adcss', gen=('ADX', 'adStaffCall', 'adStaffLoad', 'adStaffEval', 'adStaffSrc'), label='staff')
CALL_ACT = ['clStart', 'clAccept', 'clJoinRunning', 'clxPre', 'clxQualityTile']
CALL_IDLE = [
    'clEnd', 'clStatus', 'clMini', 'clSync', 'clDraw', 'clMic', 'clCamOff', 'clCamOn', 'clShare', 'clFlip', 'clDevShow',
    'clxClick', 'clxRateClick', 'clxPreClick', 'clxLocal', 'clxNetChange', 'clxDevChange', 'clxPanel', 'clxPreMic', 'clxPreCam', 'clxPreBtns',
    'clMediaErr', 'clLevelLocal', 'cwOnResize', 'cwFsChange', 'cwMove', 'cwUp', 'cwMenu', 'cwBubPlace', 'cwPipClose',
]
CALLS = dict(roots=CALL_ACT + CALL_IDLE, boot=[], gate=json.dumps(CALL_ACT) + '.includes(n)', file='LZ.calls', css='clcss', gen=('CLZ', 'clLazyCall', 'clLazyLoad', 'clLazyEval', 'clLazySrc'), label='calls',
             warm="function clRingShow0(f) { return function (...a) { const r = f.apply(this, a); if (CLS.ring) clLazyLoad(); return r; }; }\nclRingShow = clRingShow0(clRingShow);\ndocument.addEventListener('pointerover', e => { if (SB.user && e.target.closest && e.target.closest('[data-clh], [data-clb], [data-cl]')) clLazyLoad(); }, { passive: true });\ndocument.addEventListener('focusin', e => { if (SB.user && e.target.closest && e.target.closest('[data-clh], [data-clb], [data-cl]')) clLazyLoad(); });\n")


CHAT_FILES = ['stories.js', 'chatgrp.js', 'chatmsg.js']
CHAT = dict(roots=[
    'stoOpen', 'stoCompose', 'stoPriv', 'stoViewers', 'stoQuoteOpen', 'stoAdmLoad', 'stoRingMenu',
    'cgInfo', 'cgLinks', 'cgMedia', 'cgSet', 'cgJoin', 'cgBlocked', 'cgProfile',
    'cmRecStart', 'cmPollNew', 'cmOnceView', 'cmEmoOpen', 'cmLoc', 'cmFwdOpen', 'cmInfo', 'cmStarred', 'cmTimer', 'cmAdmOpen', 'cmSelOn', 'cmOnceAsk', 'cmHideAsk',
], boot=[], gate='true', file='LZ.chat', css='cxcss', gen=('CXZ', 'cxLazyCall', 'cxLazyLoad', 'cxLazyEval', 'cxLazySrc'), label='chat',
            warm="function cxShow0(f) { return function (...a) { const r = f.apply(this, a); if (a[0] && SB.user) cxLazyLoad(); return r; }; }\nsoShow = cxShow0(soShow);\ndocument.addEventListener('pointerover', e => { if (SB.user && e.target.closest && e.target.closest('#sodl, .sy-ring, [data-stu]')) cxLazyLoad(); }, { passive: true });\ndocument.addEventListener('focusin', e => { if (SB.user && e.target.closest && e.target.closest('#sodl, .sy-ring, [data-stu]')) cxLazyLoad(); });\n")

RECAP = dict(roots=['rcOpen', 'rcSave', 'rcClose', 'rcGo', 'rcClick', 'rcKey'], boot=[], gate='true', file='LZ.recap', css='rccss', gen=('RCZ', 'rcLazyCall', 'rcLazyLoad', 'rcLazyEval', 'rcLazySrc'), label='recap',
             warm="document.addEventListener('pointerover', e => { if (e.target.closest && e.target.closest('#rcItem, #rcban')) rcLazyLoad(); }, { passive: true });\ndocument.addEventListener('focusin', e => { if (e.target.closest && e.target.closest('#rcItem, #rcban')) rcLazyLoad(); });\n")


def split(src, tail, others, P=ADMIN, warn=print):
    srcs = src if isinstance(src, list) else [src]
    parts = statements(srcs)
    st = [x for p in parts for x in p]
    own = [k for k, p in enumerate(parts) for _ in p]
    names = {}
    for i, x in enumerate(st):
        for n in x['decl']:
            names[n] = i
    outside = set(re.findall(r'[A-Za-z_$][\w$]*', '\n'.join(others))) | set(re.findall(r'[A-Za-z_$][\w$]*', tail))
    X, CALL, LOAD, EVAL, SRC = P['gen']
    for n in P['gen']:
        if n in names or n in outside:
            raise SystemExit('%s: the name %s is already used; rename it in tools/staff.py' % (P['label'], n))
    roots = set()
    for n in P['roots']:
        s = st[names[n]]['s'] if n in names else ''
        if not s:
            warn('%s: %s is gone, nothing to load later for it' % (P['label'], n))
        elif st[names[n]]['decl'] != [n] or not (re.match(r'(async\s+)?function\s+' + re.escape(n) + r'\b', s) or re.match(r'const ' + re.escape(n) + r' = (async )?(\([^)]*\)|[\w$]+) =>', s)):
            warn('%s: %s is not a plain function any more, it stays in the page' % (P['label'], n))
        else:
            roots.add(n)
    core = set()
    todo = [i for i, x in enumerate(st) if not x['decl']] + [names[n] for n in outside if n in names and n not in roots]
    while todo:
        i = todo.pop()
        if i in core:
            continue
        core.add(i)
        for w in st[i]['words']:
            if w in names and w not in roots and names[w] not in core:
                todo.append(names[w])
    lazy = [i for i in range(len(st)) if i not in core]
    exp = sorted(n for n in roots if names[n] not in core)
    stubs = ''.join('function %s(...a) { return %s(%s, a); }\n' % (n, CALL, json.dumps(n)) for n in exp)
    G, F = P['gate'], P['file']
    loader = (
        'const ' + X + ' = { x: null, p: null, t: 0, q: [], boot: ' + json.dumps([n for n in P['boot'] if n in exp]) + ' };\n'
        'function ' + EVAL + '(' + SRC + ') { return eval(' + SRC + '); }\n'
        'function ' + CALL + '(n, a) {\n'
        '  if (' + X + '.x) return ' + X + '.x[n](...a);\n'
        '  const on = ' + G + ';\n'
        '  if (!on && !' + X + '.boot.includes(n)) return;\n'
        '  if (!a.length && ' + X + '.q.some(q => q[0] === n && !q[1].length)) { if (on) ' + LOAD + '(); return; }\n'
        '  return new Promise(res => { ' + X + '.q.push([n, a, res]); if (on) ' + LOAD + '(); });\n'
        '}\n'
        'function ' + LOAD + '() {\n'
        '  if (' + X + '.x || ' + X + '.p || !' + F + ' || Date.now() < ' + X + '.t) return ' + X + '.p;\n'
        '  return ' + X + ".p = (LZ.key ? lzFetch(" + F + ").then(lzOpen) : fetch(lzUrl(" + F + ", '.js')).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })).then(src => {\n"
        '    const [x, css] = ' + EVAL + '(src);\n'
        "    [].concat(css).forEach((c, k) => { const el = document.createElement('style'); el.id = '" + P['css'] + "' + (k || ''); el.textContent = c; const at = document.getElementById(el.id + '0'); if (at) at.after(el); else document.head.append(el); });\n"
        '    ' + X + '.x = x; delete LZ.raw[' + F + '];\n'
        '    ' + X + '.q.splice(0).forEach(([n, a, res]) => { try { res(x[n](...a)); } catch (e) { console.error(e); res(); } });\n'
        '  }).catch(e => { ' + X + '.p = null; ' + X + '.t = Date.now() + 4000; console.warn(e); });\n'
        '}\n'
    )
    cores = [''.join(st[i]['s'] for i in sorted(core) if own[i] == k) for k in range(len(srcs))]
    cores[0] += stubs + loader + P.get('warm', '')
    core_js = cores if isinstance(src, list) else cores[0]
    lazy_body = ''.join(st[i]['s'] for i in lazy) + '\n' + tail + '\nreturn [{ ' + ', '.join(exp) + ' }, '
    return core_js, lazy_body, [st[i] for i in sorted(core)], [st[i] for i in lazy]


def game_text(root):
    out = []
    for d, _, fs in os.walk(os.path.join(root, 'games')):
        for f in fs:
            p = os.path.join(d, f)
            if f.endswith(('.js', '.html', '.css', '.json')) and os.path.getsize(p) < 8000000:
                out.append(open(p, encoding='utf-8', errors='replace').read())
    return out


def make(root, extra=()):
    rd = lambda f: open(os.path.join(root, 'website', f), encoding='utf-8').read()
    others = [rd(f) for f in sorted(os.listdir(os.path.join(root, 'website'))) if f.endswith('.js') and f not in ('admin.js', 'stats_data.js')]
    others += list(extra) + [rd('body.html'), rd('end.html')]
    core_js, lazy_body, _, _ = split(rd('admin.js'), rd('stats_data.js'), others)
    css = rd('admin.css') + '\n' + rd('stats_data.css')
    keep, _ = split_css(css, '\n'.join(others + [core_js] + game_text(root)))
    lazy_js = '(() => {\n' + lazy_body + json.dumps(css) + '];\n})()\n'
    return core_js, lazy_js, keep


def make_calls(root, extra):
    rd = lambda f: open(os.path.join(root, 'website', f), encoding='utf-8').read()
    others = [rd(f) for f in sorted(os.listdir(os.path.join(root, 'website'))) if f.endswith('.js') and f not in ('calls.js', 'calls_live.js')]
    others += list(extra) + [rd('body.html'), rd('end.html')]
    core_js, lazy_body, _, _ = split(rd('calls.js') + '\n' + rd('calls_live.js'), '', others, CALLS)

    def finish(css):
        keep, _ = split_css(css, '\n'.join(others + [core_js] + game_text(root)))
        return '(() => {\n' + lazy_body + json.dumps(css) + '];\n})()\n', keep
    return core_js, finish


def make_chat(root, extra):
    rd = lambda f: open(os.path.join(root, 'website', f), encoding='utf-8').read()
    others = [rd(f) for f in sorted(os.listdir(os.path.join(root, 'website'))) if f.endswith('.js') and f not in CHAT_FILES]
    others += list(extra) + [rd('body.html'), rd('end.html')]
    cores, lazy_body, _, _ = split([rd(f) for f in CHAT_FILES], '', others, CHAT)

    def finish(css):
        player = '\n'.join(others + cores + game_text(root))
        keep = [split_css(c, player)[0] for c in css]
        return '(() => {\n' + lazy_body + json.dumps(css) + '];\n})()\n', keep
    return cores, finish


def make_lazy(root, extra, files, P):
    rd = lambda f: open(os.path.join(root, 'website', f), encoding='utf-8').read()
    others = [rd(f) for f in sorted(os.listdir(os.path.join(root, 'website'))) if f.endswith('.js') and f not in files]
    others += list(extra) + [rd('body.html'), rd('end.html')]
    cores, lazy_body, _, _ = split([rd(f) for f in files], '', others, P)

    def finish(css):
        player = '\n'.join(others + cores + game_text(root))
        keep = [split_css(c, player)[0] for c in css]
        return '(() => {\n' + lazy_body + json.dumps(css) + '];\n})()\n', keep
    return cores, finish

def css_blocks(css):
    out, i, n, pre = [], 0, len(css), ''
    while i < n:
        c = css[i]
        if css.startswith('/*', i):
            j = css.find('*/', i + 2)
            j = n if j < 0 else j + 2
            pre += css[i:j]
            i = j
        elif c in '"\'':
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == '\\' else 1
            pre += css[i:j + 1]
            i = j + 1
        elif c == ';' and pre.strip().startswith('@'):
            out.append((pre + ';', None))
            pre, i = '', i + 1
        elif c == '{':
            d, j = 1, i + 1
            while j < n and d:
                if css.startswith('/*', j):
                    k = css.find('*/', j + 2)
                    j = n if k < 0 else k + 2
                    continue
                if css[j] in '"\'':
                    q, j = css[j], j + 1
                    while j < n and css[j] != q:
                        j += 2 if css[j] == '\\' else 1
                elif css[j] == '{':
                    d += 1
                elif css[j] == '}':
                    d -= 1
                j += 1
            out.append((pre, css[i + 1:j - 1]))
            pre, i = '', j
        else:
            pre += c
            i += 1
    if pre.strip():
        out.append((pre, None))
    return out


def split_css(css, player):
    words = set(re.findall(r'[A-Za-z_][\w-]*', player))

    def gone(t):
        if t in words:
            return False
        return not any(t[:k + 1] in words for k in range(len(t)) if t[k] == '-')

    def staff_sel(s):
        s = re.sub(r'\[[^\]]*\]', '', s)
        while True:
            t = re.sub(r':(?:not|is|where|has|nth-[a-z-]+|host|host-context|part|slotted)\([^()]*\)', '', s)
            if t == s:
                break
            s = t
        if '(' in s:
            return False
        return any(gone(t) for t in re.findall(r'[.#](-?[A-Za-z_][\w-]*)', s))

    def walk(css):
        keep, move = [], []
        for pre, body in css_blocks(css):
            h = pre.strip()
            if body is None:
                keep.append(pre)
            elif re.match(r'@(media|supports|container|layer)\b', h):
                k, m = walk(body)
                if k.strip():
                    keep.append(pre + '{' + k + '}')
                if m.strip():
                    move.append(h + '{' + m + '}')
            elif h.startswith('@') or '{' in body or not h:
                keep.append(pre + '{' + body + '}')
            else:
                sels, d, cur = [], 0, ''
                for ch in h:
                    if ch in '([':
                        d += 1
                    elif ch in ')]':
                        d -= 1
                    if ch == ',' and d == 0:
                        sels.append(cur)
                        cur = ''
                    else:
                        cur += ch
                sels.append(cur)
                if all(staff_sel(x) for x in sels):
                    move.append(h + '{' + body + '}\n')
                else:
                    keep.append(pre + '{' + body + '}')
        return ''.join(keep), ''.join(move)

    return walk(css)


if __name__ == '__main__':
    import gzip
    os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    core_js, lazy_js, keep = make('.')
    gz = lambda s: len(gzip.compress(s.encode('utf-8')))
    print('page js', len(core_js), gz(core_js), 'page css', len(keep), gz(keep), 'staff file', len(lazy_js), gz(lazy_js))
