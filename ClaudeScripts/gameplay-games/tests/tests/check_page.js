const fs = require('fs'), path = require('path'), crypto = require('crypto');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'check.html'), 'utf8');
const m = /id: 'site', name: 'Site files', url: [^,]+, check: (\(r, b\) => [^\n]+?), html: false \}/.exec(html);
const fail = [];
if (!m) fail.push('could not find the "Site files" check in tools/check.html');
else {
  const check = eval(m[1]);
  const line = (rel, buf) => rel + ' ' + buf.length + ' ' + crypto.createHash('sha256').update(buf).digest('hex');
  const pub = ['gameplay/peerjs-1.5.4.min.js', 'gameplay/supabase-js-2.117.2.js', 'gameplay/check.html', 'gameplay/portal.js'].map(f => line(f, Buffer.from(f))).join('\n') + '\n';
  const gated = ['gameplay/check.html', 'gameplay/006f1f99b37c60940ccd.bin', 'gameplay/006f1f99b37c60940ccd.json'].map(f => line(f, Buffer.from(f))).join('\n') + '\n';
  const ok = { ok: true }, missing = { ok: false };
  if (!check(ok, pub)) fail.push('"Site files" is Blocked on a public build (manifest without .bin files)');
  if (!check(ok, gated)) fail.push('"Site files" is Blocked on a gated build');
  if (check(ok, '<!DOCTYPE html><html><body>Not found</body></html>')) fail.push('"Site files" passes when the host answers with a page instead of the manifest');
  if (check(missing, gated)) fail.push('"Site files" passes when the manifest is missing');
}
fail.forEach(f => console.log('FAIL ' + f));
console.log(fail.length ? fail.length + ' failing' : 'all passing');
process.exit(fail.length ? 1 : 0);
