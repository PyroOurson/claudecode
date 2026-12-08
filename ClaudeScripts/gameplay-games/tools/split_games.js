const fs = require('fs'), path = require('path'), vm = require('vm');
const need = m => { for (const p of [m, 'C:/tmp/pw/node_modules/' + m]) { try { return require(p); } catch (e) {} } throw new Error(m + ' not found: run npm i --no-save acorn eslint-scope in ClaudeScripts/gameplay-games'); };
const acorn = need('acorn'), escope = need('eslint-scope');
const parse = src => acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', ranges: true });
const analyze = ast => escope.analyze(ast, { ecmaVersion: 2022, sourceType: 'script', fallback: 'iteration' });
const freeNames = src => new Set(analyze(parse(src)).globalScope.through.map(r => r.identifier.name));

function unitsOf(ast) {
  const b = ast.body;
  const iife = s => s && s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && !s.expression.arguments.length && /^(Arrow)?FunctionExpression$/.test(s.expression.callee.type) && s.expression.callee.body.type === 'BlockStatement' ? s.expression.callee : null;
  if (b.length === 1 && iife(b[0])) return { fn: iife(b[0]), list: iife(b[0]).body.body, close: iife(b[0]).body.end - 1 };
  return { fn: null, list: b, close: b[b.length - 1].end };
}

const STUB = new Proxy(function () {}, { get: (o, p) => typeof p === 'symbol' ? undefined : STUB, apply: () => STUB, construct: () => STUB });
const GLOBALS = ['matchMedia', 'Path2D', 'document', 'navigator', 'localStorage', 'sessionStorage', 'Image', 'Audio', 'AudioContext', 'webkitAudioContext', 'addEventListener', 'removeEventListener', 'location', 'history', 'getComputedStyle', 'CanvasRenderingContext2D', 'OffscreenCanvas', 'ImageData', 'Blob', 'fetch', 'screen', 'THREE', 'Peer', 'indexedDB', 'crypto', 'speechSynthesis', 'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'Event', 'CustomEvent', 'KeyboardEvent', 'PointerEvent', 'HTMLElement', 'Element', 'Node', 'DOMParser', 'XMLSerializer', 'Worker', 'FontFace', 'alert', 'confirm', 'prompt', 'open', 'scrollTo', 'getSelection', 'visualViewport', 'dispatchEvent', 'createImageBitmap', 'WebGLRenderingContext', 'WebGL2RenderingContext', 'DecompressionStream', 'CompressionStream', 'Response', 'Request', 'Headers', 'TextMetrics'];
function sandbox(colors, seed, hooks) {
  let s = seed >>> 0 || 1;
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const covers = new Proxy({}, { set: (o, k, v) => { hooks.cover(String(k)); o[k] = v; return true; } });
  const shots = new Proxy({}, { set: (o, k, v) => { hooks.cover(String(k)); o[k] = v; return true; } });
  const Ameplay = { colors, covers, shots, register: g => hooks.reg(g), analytics: { track() {}, sink: null } };
  const T0 = 1700000000000;
  const ctx = { Ameplay, console, atob: x => Buffer.from(x, 'base64').toString('binary'), btoa: x => Buffer.from(x, 'binary').toString('base64'), TextDecoder, TextEncoder, URL, setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {}, requestAnimationFrame: () => 0, cancelAnimationFrame: () => {}, performance: { now: () => 0 }, innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1 };
  GLOBALS.forEach(k => { ctx[k] = STUB; });
  Object.assign(ctx, hooks.extra || {});
  vm.createContext(ctx);
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.runInContext('Math.random = __r; Date = class extends Date { constructor(...a) { super(...(a.length ? a : [' + T0 + '])); } static now() { return ' + T0 + '; } };', Object.assign(ctx, { __r: rnd }));
  return ctx;
}

const PURE_CALL = /^(Math\.\w+|Object\.freeze|String|Number|Boolean|Array\.isArray)$/;
const PURE_NEW = /^(Map|Set|WeakMap|WeakSet|Array|Float32Array|Float64Array|Int8Array|Int16Array|Int32Array|Uint8Array|Uint16Array|Uint32Array|Uint8ClampedArray|RegExp)$/;
const calleeName = c => c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier' ? c.object.name + '.' + c.property.name : '';
function pure(e) {
  if (!e) return true;
  switch (e.type) {
    case 'Literal': case 'Identifier': case 'ArrowFunctionExpression': case 'FunctionExpression': case 'ThisExpression': return true;
    case 'TemplateLiteral': return e.expressions.every(pure);
    case 'ArrayExpression': return e.elements.every(x => !x || pure(x.type === 'SpreadElement' ? x.argument : x));
    case 'ObjectExpression': return e.properties.every(p => p.type === 'SpreadElement' ? pure(p.argument) : (!p.computed || pure(p.key)) && pure(p.value));
    case 'UnaryExpression': return e.operator !== 'delete' && pure(e.argument);
    case 'BinaryExpression': case 'LogicalExpression': return pure(e.left) && pure(e.right);
    case 'ConditionalExpression': return pure(e.test) && pure(e.consequent) && pure(e.alternate);
    case 'MemberExpression': return pure(e.object) && (!e.computed || pure(e.property));
    case 'ChainExpression': return pure(e.expression);
    case 'CallExpression': return PURE_CALL.test(calleeName(e.callee)) && e.arguments.every(pure);
    case 'NewExpression': return PURE_NEW.test(calleeName(e.callee)) && e.arguments.every(pure);
    case 'SequenceExpression': return e.expressions.every(pure);
    default: return false;
  }
}
const classPure = c => (!c.superClass || pure(c.superClass)) && c.body.body.every(m => m.type === 'MethodDefinition' ? (!m.computed || pure(m.key)) : m.type === 'PropertyDefinition' ? (!m.computed || pure(m.key)) && (!m.static || pure(m.value)) : false);
function kindOf(s) {
  if (s.directive) return 'directive';
  if (s.type === 'EmptyStatement') return 'empty';
  if (s.type === 'FunctionDeclaration') return 'decl';
  if (s.type === 'ClassDeclaration') return classPure(s) ? 'decl' : 'effect';
  if (s.type === 'VariableDeclaration') return s.declarations.every(d => d.id.type === 'Identifier' && pure(d.init)) ? 'decl' : 'effect';
  return 'effect';
}
const constant = e => !e ? false : e.type === 'Literal' ? !e.regex : e.type === 'TemplateLiteral' ? e.expressions.every(constant) : /^(Arrow)?FunctionExpression$/.test(e.type) ? true : e.type === 'UnaryExpression' ? e.operator !== 'delete' && constant(e.argument) : e.type === 'BinaryExpression' || e.type === 'LogicalExpression' ? constant(e.left) && constant(e.right) : e.type === 'ConditionalExpression' ? constant(e.test) && constant(e.consequent) && constant(e.alternate) : e.type === 'MemberExpression' && !e.computed && e.object.type === 'Identifier' && e.object.name === 'Math';
function mutable(v) {
  return v.defs.some(d => {
    if (d.type === 'FunctionName' || d.type === 'ClassName') return false;
    if (d.type !== 'Variable') return true;
    if (d.parent.kind !== 'const' || d.node.id.type !== 'Identifier') return true;
    return !constant(d.node.init);
  });
}

function analyse(src) {
  const ast = parse(src), u = unitsOf(ast), sm = analyze(ast);
  const W = u.fn ? sm.acquire(u.fn) : sm.globalScope;
  const at = pos => { let lo = 0, hi = u.list.length - 1; while (lo <= hi) { const m = (lo + hi) >> 1, s = u.list[m]; if (pos < s.start) hi = m - 1; else if (pos >= s.end) lo = m + 1; else return m; } return -1; };
  const vars = W.variables.filter(v => v.name !== 'arguments' && v.defs.length);
  const decl = new Map(), refs = u.list.map(() => new Set()), declares = u.list.map(() => new Set());
  vars.forEach(v => { const ix = [...new Set(v.defs.map(d => at(d.name.range[0])).filter(i => i >= 0))]; decl.set(v, ix); ix.forEach(i => declares[i].add(v)); });
  sm.scopes.forEach(s => s.references.forEach(r => {
    if (!r.resolved || r.resolved.scope !== W || !decl.has(r.resolved)) return;
    const i = at(r.identifier.range[0]);
    if (i >= 0) refs[i].add(r.resolved);
  }));
  const M = new Set(vars.filter(mutable));
  const reachMemo = new Map();
  const reach = i => {
    if (reachMemo.has(i)) return reachMemo.get(i);
    const seen = new Set(), units = new Set([i]), todo = [i];
    while (todo.length) { const k = todo.pop(); refs[k].forEach(v => { if (seen.has(v)) return; seen.add(v); decl.get(v).forEach(d => { if (!units.has(d)) { units.add(d); todo.push(d); } }); }); }
    reachMemo.set(i, seen);
    return seen;
  };
  return { src, ast, u, W, vars, decl, refs, declares, M, reach, kinds: u.list.map(kindOf) };
}

function owners(A, colors) {
  const { src, u } = A;
  const marks = u.list.map((s, i) => i).filter(i => A.kinds[i] !== 'directive');
  let out = src;
  for (let k = marks.length - 1; k >= 0; k--) { const p = u.list[marks[k]].start; out = out.slice(0, p) + '__gpMark(' + marks[k] + ');' + out.slice(p); }
  let cur = -1;
  const own = u.list.map(() => new Set()), regs = [];
  const rec = id => { if (cur < 0) throw new Error('game ' + id + ' set up outside a statement'); own[cur].add(id); };
  const ctx = sandbox(colors, 1, { reg: g => { rec(g.id); regs.push(g.id); }, cover: rec, extra: { __gpMark: i => { cur = i; } } });
  vm.runInContext(out, ctx);
  return { own, regs };
}

function plan(A, own) {
  const ids = [...new Set(own.flatMap(o => [...o]))];
  const closure = (seed) => {
    const K = new Set(seed);
    for (let changed = true; changed;) {
      changed = false;
      const add = i => { if (!K.has(i)) { K.add(i); changed = true; } };
      [...K].forEach(i => A.refs[i].forEach(v => A.decl.get(v).forEach(add)));
      const KV = new Set(); K.forEach(i => A.declares[i].forEach(v => KV.add(v)));
      A.u.list.forEach((s, i) => {
        if (K.has(i) || own[i].size || A.kinds[i] !== 'effect') return;
        for (const v of A.reach(i)) if (A.M.has(v) && KV.has(v) && !A.declares[i].has(v)) { add(i); break; }
      });
    }
    return K;
  };
  const base = A.u.list.map((s, i) => i).filter(i => A.kinds[i] === 'directive');
  let keep = new Map(ids.map(id => [id, closure(base.concat(A.u.list.map((s, i) => i).filter(i => own[i].has(id))))]));
  const covered = new Set(); keep.forEach(K => K.forEach(i => covered.add(i)));
  const orphans = A.u.list.map((s, i) => i).filter(i => !covered.has(i) && A.kinds[i] === 'effect');
  if (orphans.length) keep = new Map(ids.map(id => [id, closure([...keep.get(id), ...orphans])]));
  const problems = [];
  keep.forEach((K, id) => K.forEach(i => { if (own[i].size && !own[i].has(id)) problems.push(id + ' needs statement ' + i + ' that sets up ' + [...own[i]].join(', ')); }));
  const dead = A.u.list.map((s, i) => i).filter(i => !covered.has(i) && !orphans.includes(i) && A.kinds[i] !== 'empty');
  return { ids, keep, orphans, dead, problems };
}

function arrayFilter(A, i, id) {
  const s = A.u.list[i];
  const e = s.type === 'ExpressionStatement' && s.expression;
  const c = e && e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && !e.callee.computed && e.callee.property.name === 'forEach' && e.callee.object.type === 'ArrayExpression' ? e.callee.object : null;
  if (!c || !c.elements.every(x => x && x.type === 'Literal' && typeof x.value === 'string')) return null;
  const el = c.elements.filter(x => x.value === id);
  if (el.length !== 1) return null;
  return { start: c.start, end: c.end, text: '[' + A.src.slice(el[0].start, el[0].end) + ']' };
}

function emit(A, own, K, id) {
  const { src, u } = A;
  const first = u.list[0].start, gap0 = src.lastIndexOf('\n', first - 1) + 1;
  let out = src.slice(0, gap0), prev = gap0;
  const edits = [];
  u.list.forEach((s, i) => {
    const chunkStart = i === 0 ? gap0 : u.list[i - 1].end;
    if (!K.has(i)) return;
    let chunk = src.slice(chunkStart, s.end);
    if (own[i].size > 1) {
      const f = arrayFilter(A, i, id);
      if (!f) throw new Error('statement ' + i + ' sets up ' + [...own[i]].join(', ') + ' and cannot be split by the tool');
      chunk = src.slice(chunkStart, f.start) + f.text + src.slice(f.end, s.end);
      edits.push(i);
    }
    if (out.length === gap0 && i > 0) chunk = chunk.replace(/^[ \t]*\n(\s*\n)*/, '');
    out += chunk;
  });
  out += src.slice(u.list[u.list.length - 1].end);
  return { out, edits };
}

const ser = (v, seen, depth) => {
  if (v === STUB) return 'STUB';
  if (v === null || v === undefined || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'bigint') return String(Object.is(v, -0) ? '-0' : v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'symbol') return v.toString();
  if (seen.has(v)) return '#' + seen.get(v);
  seen.set(v, seen.size);
  if (depth > 60) return '...';
  if (typeof v === 'function') { let t = 'fn(' + Function.prototype.toString.call(v) + ')'; const k = Object.keys(v); if (k.length) t += '{' + k.map(x => x + ':' + ser(v[x], seen, depth + 1)).join(',') + '}'; return t; }
  if (Array.isArray(v)) return '[' + v.map(x => ser(x, seen, depth + 1)).join(',') + ']';
  if (ArrayBuffer.isView(v)) return v.constructor.name + '[' + Array.from(v).join(',') + ']';
  const tag = Object.prototype.toString.call(v);
  if (tag === '[object Map]') return 'Map{' + [...v].map(([a, b]) => ser(a, seen, depth + 1) + '=>' + ser(b, seen, depth + 1)).join(',') + '}';
  if (tag === '[object Set]') return 'Set{' + [...v].map(x => ser(x, seen, depth + 1)).join(',') + '}';
  if (tag === '[object Date]' || tag === '[object RegExp]') return tag + String(v);
  let keys; try { keys = Reflect.ownKeys(v).filter(k => typeof k === 'string'); } catch (e) { return 'opaque'; }
  return '{' + keys.map(k => { const d = Object.getOwnPropertyDescriptor(v, k); return k + ':' + (d && 'value' in d ? ser(d.value, seen, depth + 1) : 'get'); }).join(',') + '}';
};

function state(src, names, id, colors, seed) {
  const A = analyse(src);
  const pos = A.u.close;
  const probe = '\n;__gpDump([' + names.map(n => '[' + JSON.stringify(n) + ', () => ' + n + ']').join(', ') + ']);\n';
  const code = src.slice(0, pos) + probe + src.slice(pos);
  const regs = {};
  let dump = null;
  const ctx = sandbox(colors, seed, { reg: g => { regs[g.id] = g; }, cover: () => {}, extra: { __gpDump: l => { dump = l.map(([n, f]) => { try { return [n, f()]; } catch (e) { return [n, 'ERR ' + e.message]; } }); } } });
  vm.runInContext(code, ctx);
  const seen = new Map();
  const o = { register: ser(regs[id], seen, 0), cover: ser(ctx.Ameplay.covers[id], seen, 0), shot: ser(ctx.Ameplay.shots[id], seen, 0), games: Object.keys(regs).join(',') };
  (dump || []).forEach(([n, v]) => { o['var ' + n] = ser(v, new Map(), 0); });
  return o;
}

function prove(orig, split, id, names, colors) {
  const issues = [];
  const fo = freeNames(orig), fs2 = freeNames(split);
  const extra = [...fs2].filter(n => !fo.has(n));
  if (extra.length) issues.push('new free identifiers: ' + extra.join(', '));
  const a1 = state(orig, names, id, colors, 7), a2 = state(orig, names, id, colors, 99991);
  const b1 = state(split, names, id, colors, 7);
  if (b1.games !== id) issues.push('split file registers ' + (b1.games || 'nothing'));
  let same = 0, random = 0;
  Object.keys(a1).forEach(k => {
    if (k === 'games') return;
    if (a1[k] !== a2[k]) { random++; if (b1[k] === undefined) issues.push(k + ' missing'); return; }
    if (a1[k] === b1[k]) same++;
    else issues.push(k + ' differs');
  });
  return { issues, same, random };
}

module.exports = { parse, analyse, owners, plan, emit, prove, freeNames, state };

if (require.main === module) {
  const args = process.argv.slice(2), opt = k => { const a = args.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : null; };
  const file = args.find(x => !x.startsWith('--') && !x.includes('='));
  if (!file) { console.log('usage: node split_games.js <file with several games> [<game id>=<output file> ...] [--portal=<portal.js>] [--original=<file>] [--allow=<name>,...]'); process.exit(2); }
  const portal = opt('portal') ? fs.readFileSync(opt('portal'), 'utf8') : null;
  const cm = portal && /const C = (Object\.freeze\(\{[\s\S]*?\}\));\n/.exec(portal);
  const colors = cm ? vm.runInNewContext(cm[1]) : new Proxy({}, { get: (o, p) => typeof p === 'symbol' ? undefined : '#808080' });
  const allow = new Set((opt('allow') || '').split(',').filter(Boolean));
  const src = fs.readFileSync(file, 'utf8'), orig = opt('original') ? fs.readFileSync(opt('original'), 'utf8') : src;
  const A = analyse(src);
  const { own } = owners(A, colors);
  const P = plan(A, own);
  console.log(path.basename(file) + ': ' + P.ids.join(', ') + ' (' + A.u.list.length + ' statements' + (A.u.fn ? ' in one wrapper' : '') + ')');
  if (P.orphans.length) console.log('  shared statements with outside effects, kept in every game: ' + P.orphans.join(', '));
  if (P.dead.length) console.log('  unused declarations left out: ' + P.dead.map(i => A.u.list[i].declarations ? A.u.list[i].declarations.map(d => d.id.name).join('+') : A.u.list[i].id ? A.u.list[i].id.name : i).join(', '));
  P.problems.forEach(p => console.log('  PROBLEM ' + p));
  let bad = P.problems.length;
  const want = new Map(args.filter(x => !x.startsWith('--') && x.includes('=')).map(x => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)]));
  P.ids.forEach(id => {
    const K = P.keep.get(id);
    let r;
    try { r = emit(A, own, K, id); } catch (e) { console.log('  ' + id + ': ' + e.message); bad++; return; }
    const names = [...new Set([...K].flatMap(i => [...A.declares[i]].map(v => v.name)))];
    const p = prove(orig, r.out, id, names, colors);
    const ok = p.issues.filter(x => !allow.has(x.replace(/^var (\S+) differs$/, '$1')));
    const allowed = p.issues.filter(x => !ok.includes(x));
    const pulled = [...K].filter(i => A.kinds[i] === 'effect' && !own[i].size).length;
    console.log('  ' + id.padEnd(20) + ' ' + K.size + '/' + A.u.list.length + ' statements, ' + r.out.length + ' bytes, ' + pulled + ' shared effects' + (r.edits.length ? ', id list narrowed in statement ' + r.edits.join(', ') : '') + '; state: ' + p.same + ' equal, ' + p.random + ' random' + (allowed.length ? '; allowed: ' + allowed.join('; ') : '') + (ok.length ? '; ISSUES: ' + ok.join('; ') : ''));
    bad += ok.length;
    if (want.has(id)) { fs.mkdirSync(path.dirname(want.get(id)), { recursive: true }); fs.writeFileSync(want.get(id), r.out); }
  });
  const missing = [...want.keys()].filter(id => !P.ids.includes(id));
  if (missing.length) { console.log('  not in this file: ' + missing.join(', ')); bad++; }
  process.exit(bad ? 1 : 0);
}
