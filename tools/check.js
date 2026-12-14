// Checks brand.config.js and the files it points to. Run from the repo root: node tools/check.js
// Prints problems and exits with 1 if there are any. Works without a browser.
const fs = require('fs');
global.window = {};
require(require('path').resolve('brand.config.js'));
const B = window.BRAND;
const problems = [], notes = [];
const bad = (m) => problems.push(m);

const hex = (h) => /^#[0-9A-F]{6}$/i.test(h);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const c = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const file = (f, what) => { if (!f) bad(what + ': no file given'); else if (!fs.existsSync(f)) bad(what + ': missing file ' + f); };

// Brand
if (!B.name || !B.slug) bad('name and slug are required');

// Hub colors and contrast
const ui = B.ui || {};
['background', 'surface', 'text', 'muted', 'accent', 'onAccent'].forEach((k) => { if (!hex(ui[k] || '')) bad('ui.' + k + ' must be a #RRGGBB color'); });
if (hex(ui.text) && hex(ui.background)) {
  const need = (a, b, min, label) => { const r = ratio(a, b); if (r < min) bad(label + ' contrast is ' + r.toFixed(1) + ':1, needs ' + min + ':1'); };
  need(ui.text, ui.background, 7, 'ui.text on ui.background');
  need(ui.text, ui.surface, 4.5, 'ui.text on ui.surface');
  need(ui.muted, ui.background, 4.5, 'ui.muted on ui.background');
  need(ui.muted, ui.surface, 3, 'ui.muted on ui.surface');
  need(ui.onAccent, ui.accent, 4.5, 'ui.onAccent on ui.accent');
}

// Fonts
const fonts = [B.font].concat(B.additionalFonts || []);
const families = fonts.map((f) => f.family);
fonts.forEach((f) => {
  if (!f.files || !Object.keys(f.files).length) bad('font ' + f.family + ': no files');
  Object.values(f.files || {}).forEach((p) => file(p, 'font ' + f.family));
});
if (ui.font && families.indexOf(ui.font) < 0) bad('ui.font "' + ui.font + '" is not a brand font family');

// Palette, scales, pairs
const pal = (B.palette || []).map((p) => p.hex.toUpperCase());
(B.palette || []).forEach((p) => { if (!hex(p.hex)) bad('palette ' + p.name + ': bad hex ' + p.hex); });
const vars = {};
const addVar = (v, where) => { if (!v) return; if (vars[v]) notes.push('CSS variable ' + v + ' is used by ' + vars[v] + ' and ' + where + '; DESIGN.md keeps the first'); else vars[v] = where; };
(B.palette || []).forEach((p) => addVar(p.cssVar, 'palette ' + p.name));
(B.scales || []).forEach((s) => s.steps.forEach((st) => { if (!hex(st[1])) bad('scale ' + s.name + ' ' + st[0] + ': bad hex ' + st[1]); addVar(st[2], 'scale ' + s.name + ' ' + st[0]); }));
(B.uiColors || []).forEach((u) => addVar(u.cssVar, 'UI color ' + u.name));
(B.pairs || []).forEach((p) => p.forEach((h) => { if (pal.indexOf(h.toUpperCase()) < 0) notes.push('pair color ' + h + ' is not in the palette'); }));
(B.pairs || []).forEach((p) => { const r = ratio(p[0], p[1]); if (r < 3) notes.push('pair ' + p[1] + ' on ' + p[0] + ' is only ' + r.toFixed(1) + ':1'); });

// Logos
(B.logos || []).forEach((l) => {
  file(l.file, 'logo ' + l.id);
  if (l.file && fs.existsSync(l.file)) {
    const s = fs.readFileSync(l.file, 'utf8');
    if (!/viewBox=/.test(s)) bad('logo ' + l.id + ': SVG has no viewBox');
    if (/<rect[^>]*(width="100%"|fill=)/.test(s) && /<rect/.test(s)) notes.push('logo ' + l.id + ': has a <rect>; make sure it is not a background (the hub recolors every shape)');
    if (/<image/.test(s)) bad('logo ' + l.id + ': contains an embedded raster image');
  }
});
if (!(B.logos || []).length) bad('no logos');
if (B.icon && B.icon.logo && !(B.logos || []).some((l) => l.id === B.icon.logo)) bad('icon.logo "' + B.icon.logo + '" is not a logo id');

// Type roles
(B.typeRoles || []).forEach((r) => {
  if (r.font && families.indexOf(r.font) < 0) bad('type role ' + r.name + ': font "' + r.font + '" is not a brand font family');
  const f = fonts.filter((x) => x.family === (r.font || B.font.family))[0];
  if (f && f.files && !f.files[r.weight]) bad('type role ' + r.name + ': weight ' + r.weight + ' has no file in ' + f.family);
});

// Icons and assets
((B.iconSet && B.iconSet.items) || []).forEach((i) => file(i.file, 'icon ' + (i.name || i.file)));
((B.assets && B.assets.items) || []).forEach((a) => {
  file(a.file, 'asset ' + (a.name || a.file));
  if (a.file && fs.existsSync(a.file) && fs.statSync(a.file).size > 3e6) notes.push('asset ' + a.file + ' is ' + (fs.statSync(a.file).size / 1e6).toFixed(1) + ' MB; aim for under 1-2 MB');
});

// index.html defaults should match the brand, so the page does not flash the example colors
const html = fs.readFileSync('index.html', 'utf8');
if (hex(ui.background || '') && html.indexOf(':root{--paper:' + ui.background) < 0) notes.push('index.html :root still has other default colors; set --paper, --card, --ink, --muted, --accent, --on-accent to the ui colors');

notes.forEach((n) => console.log('note: ' + n));
problems.forEach((p) => console.log('PROBLEM: ' + p));
console.log(problems.length ? problems.length + ' problem(s).' : 'No problems.');
process.exit(problems.length ? 1 : 0);
