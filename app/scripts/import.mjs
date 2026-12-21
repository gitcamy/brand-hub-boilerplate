// Imports a brand from a brand hub folder (one with brand.config.js) into the app: its files go to R2, its settings to D1.
// Run from app/:
//   npm run import -- ../../september-health-brand-hub            into the local database used by `npm run dev`
//   npm run import -- ../../september-health-brand-hub --remote   into the deployed app
// Importing the same brand again updates its settings and files and keeps its codes. New brands start locked:
// open /owner to make their codes.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync, execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

process.env.WRANGLER_HIDE_BANNER = 'true';
const app = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2), where = args.includes('--remote') ? '--remote' : '--local';
const folder = args.find((a) => !a.startsWith('--'));
if (!folder) { console.error('Usage: npm run import -- <brand hub folder> [--remote]'); process.exit(1); }
const dir = fs.realpathSync(path.resolve(folder));
const wrangler = path.join(app, 'node_modules', '.bin', 'wrangler');
const bucket = 'brand-hubs-files';

// The brand's settings, read the way the hub reads them.
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(dir, 'brand.config.js'), 'utf8'), sandbox, { filename: 'brand.config.js', timeout: 1000 });
const B = sandbox.window.BRAND;
if (!B || !B.name || !/^[a-z0-9][a-z0-9_-]{0,62}$/.test(B.slug || '')) fail('brand.config.js needs a name and a lowercase slug (letters, digits, hyphens)');
const config = JSON.parse(JSON.stringify(B)); // settings are plain data; anything else would be lost here

// Every file the settings point to, plus font licenses.
const refs = new Set();
const add = (f) => { if (f) refs.add(f); };
Object.values((B.guide || {}).images || {}).forEach(add);
[B.font].concat(B.additionalFonts || []).forEach((f) => Object.values((f && f.files) || {}).forEach(add));
[B.logos, (B.assets || {}).items, B.backgrounds, B.lockups, (B.iconSet || {}).items, B.avatars, B.files].forEach((list) => (Array.isArray(list) ? list : []).forEach((item) => add(item && item.file)));
// Font licenses come along when their names are plain enough to serve; others are skipped with a note.
if (fs.existsSync(path.join(dir, 'fonts'))) for (const f of fs.readdirSync(path.join(dir, 'fonts'))) {
  if (!/(license|licence|ofl)/i.test(f) || refs.has('fonts/' + f) || !fs.statSync(path.join(dir, 'fonts', f)).isFile()) continue;
  if (/^[a-zA-Z0-9_.-]+$/.test(f)) add('fonts/' + f); else console.warn('Skipping fonts/' + f + ': rename it with letters, digits, hyphens, underscores and dots to include it');
}
const marks = new Set([...(Array.isArray(B.logos) ? B.logos : []), ...(Array.isArray((B.iconSet || {}).items) ? B.iconSet.items : [])].map((x) => x && x.file));

const types = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', avif: 'image/avif', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', pdf: 'application/pdf', zip: 'application/zip', txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8', mp4: 'video/mp4' };
const files = [];
for (const file of refs) {
  if (!/^(assets|logos|fonts|icons)\/[a-zA-Z0-9_./-]+$/.test(file) || file.includes('..')) fail('Keep brand files in assets/, logos/, fonts/ or icons/, named with letters, digits, hyphens, underscores and dots: ' + file);
  const abs = path.join(dir, file);
  if (!fs.existsSync(abs)) fail('Missing file ' + file);
  if (!fs.realpathSync(abs).startsWith(dir + path.sep)) fail('File is outside the brand folder: ' + file);
  const ext = file.split('.').pop().toLowerCase();
  // The hub reads logos and icons as SVG markup, so they must be SVG files with nothing in them that could run.
  if (marks.has(file) && ext !== 'svg') fail('Logos and icons must be SVG files: ' + file);
  if (ext === 'svg') { const problem = unsafeSvg(fs.readFileSync(abs, 'utf8')); if (problem) fail(file + ' ' + problem); }
  files.push({ file, abs, type: types[ext] || 'application/octet-stream', size: fs.statSync(abs).size });
}

// Keep the brand's id (and so its files and codes) if it was imported before.
const existing = query(`SELECT id FROM brands WHERE slug = '${B.slug}'`);
const id = (existing[0] && existing[0].id) || randomUUID();
const total = files.reduce((n, f) => n + f.size, 0);
console.log(`${existing.length ? 'Updating' : 'Adding'} ${B.name} (${where.slice(2)}): ${files.length} files, ${(total / 1e6).toFixed(1)} MB`);

// Files first, so the settings never point at a file that is not there yet.
let done = 0;
// Local storage takes one write at a time; the real R2 takes several. Each upload is tried twice.
await pool(files, where === '--local' ? 1 : 6, (f) => retry(() => run(['r2', 'object', 'put', `${bucket}/${id}/${f.file}`, '--file', f.abs, '--content-type', f.type, where])).then(() => {
  done++;
  if (done % 10 === 0 || done === files.length) console.log(`  ${done}/${files.length} files`);
}));

const sql = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'brand-import-')), 'brand.sql');
fs.writeFileSync(tmp, `INSERT INTO brands (id, slug, name, config) VALUES (${sql(id)}, ${sql(B.slug)}, ${sql(B.name)}, ${sql(JSON.stringify(config))})
ON CONFLICT (slug) DO UPDATE SET name = excluded.name, config = excluded.config, updated_at = datetime('now');\n`);
execFileSync(wrangler, ['d1', 'execute', 'DB', '--file', tmp, where, '--yes'], { cwd: app, stdio: ['ignore', 'ignore', 'inherit'] });
fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
console.log(`Done. ${existing.length ? 'Its codes are unchanged.' : 'It starts locked: open /owner to make its codes.'}`);

function query(command) {
  const out = execFileSync(wrangler, ['d1', 'execute', 'DB', '--command', command, '--json', where], { cwd: app, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out)[0].results;
}
function run(argv) {
  return new Promise((resolve, reject) => execFile(wrangler, argv, { cwd: app, maxBuffer: 1 << 24 }, (err, stdout, stderr) => (err ? reject(new Error(stderr || err.message)) : resolve())));
}
async function pool(items, size, fn) {
  const queue = items.slice();
  await Promise.all(Array.from({ length: Math.min(size, queue.length) }, async () => { while (queue.length) await fn(queue.shift()); }));
}
async function retry(fn) { try { return await fn(); } catch { return fn(); } }
// Character references are decoded first, so "&#106;avascript:" is read as "javascript:".
function unsafeSvg(text) {
  const t = text.replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(+d)).replace(/\s+/g, '');
  if (/<!(DOCTYPE|ENTITY)/i.test(text)) return 'declares a DOCTYPE or entities';
  if (/<(script|foreignObject|iframe|embed|object|animate|set|handler|listener)\b/i.test(text)) return 'contains script, embedded content or animation';
  if (/\son[a-z]+\s*=/i.test(text)) return 'contains an event handler attribute';
  if (/(javascript|vbscript|data:text\/html)/i.test(t)) return 'contains a script link';
  if (/(\s|:)href\s*=\s*["'](?!#)/i.test(text)) return 'links outside itself (only #id links are allowed)';
  return '';
}
function fail(message) { console.error(message); process.exit(1); }
