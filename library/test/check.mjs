// Repository check of a platform library. Runs in CI and locally (`node test/check.mjs`), no dependencies.
// It holds lib/ to the rules the platform applies again at release:
// - lib/library.json is canonical, names the library, and lists each peer as an exact npm pin;
// - no module imports by absolute path or with a ?v= cache key: modules reach each other by relative path;
// - every relative import names a file that exists under lib/;
// - nothing a release never holds sits under lib/ (tests, prose, dotfiles, vendor/).
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';

const LIB = new URL('../lib/', import.meta.url).pathname;
const files = [];
const walk = (d) => { for (const n of readdirSync(d).sort()) { const a = join(d, n); statSync(a).isDirectory() ? walk(a) : files.push(a); } };
walk(LIB);
const fail = [];
const must = (cond, msg) => { if (!cond) fail.push(msg); };

const manifestText = readFileSync(join(LIB, 'library.json'), 'utf8');
const m = JSON.parse(manifestText);
must(m.format === 'robutler.library/1', 'library.json: format must be robutler.library/1');
must(typeof m.name === 'string' && /^[a-z][a-z0-9-]{0,39}$/.test(m.name), 'library.json: name is lower case letters, digits and -');
const peers = m.peers && typeof m.peers === 'object' ? m.peers : {};
const sorted = Object.fromEntries(Object.keys(peers).sort().map((k) => [k, peers[k]]));
must(JSON.stringify({ format: m.format, name: m.name, license: m.license, peers: sorted }, null, 2) + '\n' === manifestText, 'library.json: not in canonical form (keys in order, peers sorted, two-space indent, final newline)');
for (const [pkg, pin] of Object.entries(peers)) must(typeof pin === 'string' && pin.startsWith(`npm:${pkg}@`) && /@\d+\.\d+\.\d+$/.test(pin), `library.json: peer ${pkg} must be npm:${pkg}@<exact version>`);

for (const abs of files) {
  const rel = relative(LIB, abs);
  must(!/(^|\/)(\.|vendor\/)|\.(test|spec)\.m?js$|\.(md|sh)$/i.test(rel), `lib/${rel}: a release never holds this file`);
  if (!/\.m?js$/.test(abs)) continue;
  const text = readFileSync(abs, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  for (const x of text.matchAll(/(?<![.\w$])(?:from|import)\s*\(?\s*(['"`])([^'"`\n]+)\1/g)) {
    const spec = x[2];
    must(!spec.includes('?v='), `lib/${rel}: ${spec} carries a ?v= cache key`);
    must(!spec.startsWith('/'), `lib/${rel}: ${spec} is an absolute path; use a relative one`);
    if (spec.startsWith('.')) must(existsSync(normalize(join(dirname(abs), spec.split('?')[0]))), `lib/${rel}: ${spec} does not exist`);
    else if (!/^[a-z]+:/.test(spec)) must(Object.hasOwn(peers, spec) || Object.keys(peers).some((p) => spec.startsWith(`${p}/`)), `lib/${rel}: ${spec} is not a peer in library.json`);
  }
}

if (fail.length) { console.error(fail.map((f) => 'FAIL ' + f).join('\n')); process.exit(1); }
console.log(`lib/: ${files.length} files, ${Object.keys(peers).length} peers: ok`);
