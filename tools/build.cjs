// Builds two shareable copies of the hub from brand.config.js. Run from the repo root: node tools/build.cjs
//   dist/<slug>/       the static site, with only the files the config uses (deploy this folder)
//   dist/<slug>.html   one portable file with every font, logo and image packed inside (email it, or publish it as an artifact)
// The hub itself needs no build: this is only for sharing it.
const fs = require('node:fs'), path = require('node:path');
const read = (p) => fs.readFileSync(p, 'utf8');
global.window = {};
require(path.resolve('brand.config.js'));
const B = window.BRAND;
if (!B || !B.name || !/^[a-z0-9_-]+$/i.test(B.slug || '')) throw Error('brand.config.js needs a name and a slug (letters, digits, hyphens)');

// Every file the config points to.
const refs = new Set();
const add = (f) => { if (f) refs.add(f); };
Object.values((B.guide || {}).images || {}).forEach(add);
[B.font].concat(B.additionalFonts || []).forEach((f) => Object.values((f && f.files) || {}).forEach(add));
[B.logos, (B.assets || {}).items, B.backgrounds, B.lockups, (B.iconSet || {}).items, B.avatars, B.files].forEach((list) => (list || []).forEach((item) => add(item.file)));

const types = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', avif: 'image/avif', webp: 'image/webp', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', pdf: 'application/pdf', zip: 'application/zip', txt: 'text/plain', mp4: 'video/mp4' };
const root = fs.realpathSync(process.cwd()) + path.sep, packed = {};
for (const file of refs) {
  if (!/^(assets|logos|fonts|icons)\/[a-zA-Z0-9_./-]+$/.test(file) || file.includes('..')) throw Error('Keep brand files in assets/, logos/, fonts/ or icons/, named with letters, digits, hyphens, underscores and dots: ' + file);
  if (!fs.existsSync(file)) throw Error('Missing file ' + file + '. Run node tools/check.js');
  if (!fs.realpathSync(file).startsWith(root)) throw Error('File is outside the repo: ' + file);
  const ext = file.split('.').pop().toLowerCase();
  const bytes = fs.readFileSync(file);
  if (ext === 'svg' && /<(?:script|foreignObject)\b|\son\w+\s*=|javascript:/i.test(bytes.toString())) throw Error('SVG contains script or embedded content: ' + file);
  packed[file] = [types[ext] || 'application/octet-stream', bytes.toString('base64')];
}

// The static site. Only this build's own output folder is replaced.
const out = path.join('dist', B.slug), code = ['index.html', 'guide.css', 'guide.js', 'messaging.js', 'app.js', 'brand.config.js', 'vendor/jszip.min.js', 'vendor/JSZip-LICENSE.md'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of [...refs, ...code]) { fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); fs.copyFileSync(file, path.join(out, file)); }
// Font licenses travel with the fonts.
for (const f of fs.readdirSync('fonts')) if (!/\.(woff2?|ttf|otf)$/i.test(f) && fs.statSync(path.join('fonts', f)).isFile()) { fs.mkdirSync(path.join(out, 'fonts'), { recursive: true }); fs.copyFileSync(path.join('fonts', f), path.join(out, 'fonts', f)); }

// The portable file: styles and scripts inlined, and every file unpacked into a blob URL that app.js looks up in window.hubFiles.
const safe = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const unpack = 'window.hubFiles={};for(const [file,[type,b64]] of Object.entries(' + JSON.stringify(packed) + ')){const raw=atob(b64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);window.hubFiles[file]=URL.createObjectURL(new Blob([bytes],{type}))}';
let html = read('index.html');
const swap = (tag, body) => { if (!html.includes(tag)) throw Error('index.html no longer has ' + tag); html = html.replace(tag, () => body); };
swap('<link rel="stylesheet" href="guide.css">', '<style>' + read('guide.css').replace(/<\/(style)/gi, '<\\/$1') + '</style>');
// JSZip (for the brand kit download) goes in too, since the portable file has no vendor/ folder to load it from.
swap('<script src="brand.config.js"></script>', '<script>' + unpack + '</script><script>' + safe(read('vendor/jszip.min.js')) + '</script><script>' + safe(read('brand.config.js')) + '</script>');
for (const script of ['guide.js', 'messaging.js', 'app.js']) swap('<script src="' + script + '"></script>', '<script>' + safe(read(script)) + '</script>');
fs.writeFileSync(out + '.html', html);
const mb = (n) => (n / 1e6).toFixed(1) + ' MB';
console.log(out + '/  static site, ' + refs.size + ' brand files');
console.log(out + '.html  portable file, ' + mb(fs.statSync(out + '.html').size));
