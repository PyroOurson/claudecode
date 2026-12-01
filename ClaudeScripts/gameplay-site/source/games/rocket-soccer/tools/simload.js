const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'src');
const files = ['sim', 'rules', 'ai', 'net', 'ai2'];
let src = files.map(f => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('');
src += '\n  return { CFG, PHYS, BODIES, BODY_IDS, sdf, sdfN, makeWorld, startMatch, worldStep, kickoff, placeCar, ballStep, predict, makeBall, makeCar };\n})();';
src = 'module.exports = ' + src.slice(src.indexOf('(() => {'));
const m = { exports: {} };
vm.runInNewContext(src, { module: m, console, Math, Float32Array, Float64Array, Uint8Array, Int16Array, Uint16Array, Int8Array, Int32Array, Uint32Array, DataView, ArrayBuffer, Set, Map, performance: { now: () => Date.now() }, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'), TextEncoder, TextDecoder }, { filename: 'sim.js' });
module.exports = m.exports;
