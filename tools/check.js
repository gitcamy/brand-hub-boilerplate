// Checks brand.config.js (colors, fonts, logos, guide, messaging, brand kit) and the files it points to. Run from the repo root: node tools/check.js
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
const file = (f, what) => {
  if (!f) bad(what + ': no file given');
  else if (!/^(assets|logos|fonts|icons)\/[a-zA-Z0-9_./-]+$/.test(f) || f.includes('..')) bad(what + ': ' + f + ' must be in assets/, logos/, fonts/ or icons/, named with letters, digits, hyphens, underscores and dots');
  else if (!fs.existsSync(f)) bad(what + ': missing file ' + f);
};
// A config list that is missing counts as empty; anything else that is not a list is a problem.
const list = (v, what) => { if (v == null) return []; if (Array.isArray(v)) return v; bad(what + ' must be a list ([...])'); return []; };

// Brand
if (!B.name || !B.slug) bad('name and slug are required');
else if (!/^[a-z0-9_-]+$/i.test(B.slug)) bad('slug "' + B.slug + '" may only use letters, digits, hyphens and underscores');

// Hub colors and contrast
const ui = B.ui || {};
['background', 'surface', 'text', 'muted', 'accent', 'onAccent'].forEach((k) => { if (!hex(ui[k] || '')) bad('ui.' + k + ' must be a #RRGGBB color'); });
if (hex(ui.text) && hex(ui.background)) {
  const need = (a, b, min, label) => { const r = ratio(a, b); if (r < min) bad(label + ' contrast is ' + r.toFixed(1) + ':1, needs ' + min + ':1'); };
  need(ui.text, ui.background, 7, 'ui.text on ui.background');
  need(ui.text, ui.surface, 4.5, 'ui.text on ui.surface');
  need(ui.muted, ui.background, 4.5, 'ui.muted on ui.background');
  need(ui.muted, ui.surface, 3, 'ui.muted on ui.surface');
  // onAccent is text only in the voice chapter's examples; otherwise it only colors the menu mark, a graphic (3:1).
  const voiceText = ((B.guide || {}).chapters || []).some((c) => c && c.id === 'voice' && (c.examples || []).length);
  need(ui.onAccent, ui.accent, voiceText ? 4.5 : 3, 'ui.onAccent on ui.accent');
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
const addVar = (v, where) => { if (!v) return; if (vars[v]) notes.push('CSS variable ' + v + ' is used by ' + vars[v] + ' and ' + where + '; the brand kit\'s tokens.css keeps the first'); else vars[v] = where; };
(B.palette || []).forEach((p) => addVar(p.cssVar, 'palette ' + p.name));
(B.scales || []).forEach((s) => s.steps.forEach((st) => { if (!hex(st[1])) bad('scale ' + s.name + ' ' + st[0] + ': bad hex ' + st[1]); addVar(st[2], 'scale ' + s.name + ' ' + st[0]); }));
(B.uiColors || []).forEach((u) => addVar(u.cssVar, 'UI color ' + u.name));
(B.pairs || []).forEach((p) => p.forEach((h) => { if (pal.indexOf(h.toUpperCase()) < 0) notes.push('pair color ' + h + ' is not in the palette'); }));
(B.pairs || []).forEach((p) => { const r = ratio(p[0], p[1]); if (r < 3) notes.push('pair ' + p[1] + ' on ' + p[0] + ' is only ' + r.toFixed(1) + ':1'); });

// Logos
(B.logos || []).forEach((l) => {
  if (l.inverse != null && !(B.logos || []).some((x) => x.id === l.inverse && x.id !== l.id)) bad('logo ' + l.id + ': inverse "' + l.inverse + '" is not another logo id');
  if (l.dark != null && typeof l.dark !== 'boolean') bad('logo ' + l.id + ': dark must be true or false');
  if (l.background != null && l.background !== 'light' && l.background !== 'dark') bad('logo ' + l.id + ': background must be light or dark');
  const s = l.background || (l.dark ? 'dark' : '');
  if (s && hex((B.ui || {}).text || '#000000')) {
    const colors = (Array.isArray(B.logoColors) && B.logoColors.length ? B.logoColors : (B.palette || []).map((p) => p.hex));
    const shades = (B.palette || []).map((p) => p.hex).concat(['#000000', '#FFFFFF']);
    if (!colors.some((c) => shades.some((h) => (s === 'dark' ? lum(h) < lum(c) : lum(h) > lum(c)) && ratio(h, c) >= 3))) notes.push('logo ' + l.id + ' is for ' + s + ' backgrounds, but no logo color has a ' + (s === 'dark' ? 'darker' : 'lighter') + ' brand color to sit on at 3:1, so it is never offered');
  }
});
if (B.stickers != null) {
  const SL = (B.logos || []).filter((x) => x.id === (B.stickers.logo || (B.icon || {}).logo))[0];
  if (typeof B.stickers !== 'object' || Array.isArray(B.stickers) || !Array.isArray(B.stickers.colors) || !B.stickers.colors.length) bad('stickers must be { logo, colors: [[circle, art], ...] } with at least one color pair');
  if (!SL) bad('stickers.logo must be a logo id');
  else {
    // A sticker fills the circle behind a round mark whose art is cut out, so the mark must be one of those.
    if (SL.background !== 'light') bad('stickers.logo "' + SL.id + '" needs background: \'light\' (a round mark with its art cut out)');
    try { const vb = (fs.readFileSync(SL.file, 'utf8').match(/viewBox="([^"]+)"/) || [])[1].split(/[\s,]+/).map(Number); if (Math.abs(vb[2] / vb[3] - 1) > 0.05) bad('stickers.logo "' + SL.id + '" is not square, so it would spill outside the circle'); } catch (e) { /* missing file is reported under Logos */ }
  }
  list(B.stickers.colors, 'stickers.colors').forEach((x) => { if (!Array.isArray(x) || x.length !== 2 || !x.every(hex)) bad('stickers.colors: each entry is [circle hex, art hex]'); else if (pal.indexOf(x[0].toUpperCase()) < 0 || pal.indexOf(x[1].toUpperCase()) < 0) notes.push('sticker ' + x.join(' / ') + ' uses a color that is not in the palette'); });
}
(B.logos || []).forEach((l) => {
});
(B.logos || []).forEach((l) => {
  file(l.file, 'logo ' + l.id);
  if (l.file && fs.existsSync(l.file)) {
    const s = fs.readFileSync(l.file, 'utf8');
    if (!/viewBox=/.test(s)) bad('logo ' + l.id + ': SVG has no viewBox');
    if (/<rect[^>]*(width="100%"|fill=)/.test(s) && /<rect/.test(s)) notes.push('logo ' + l.id + ': has a <rect>; make sure it is not a background (the hub recolors every shape)');
    if (/<image/.test(s)) bad('logo ' + l.id + ': contains an embedded raster image');
  }
});
if (!(B.logos || []).length) notes.push('no logos; the Logo section and generated avatars will be hidden');
if (B.icon && B.icon.logo && !(B.logos || []).some((l) => l.id === B.icon.logo)) bad('icon.logo "' + B.icon.logo + '" is not a logo id');

// Type roles
(B.typeRoles || []).forEach((r) => {
  if (r.font && families.indexOf(r.font) < 0) bad('type role ' + r.name + ': font "' + r.font + '" is not a brand font family');
  const f = fonts.filter((x) => x.family === (r.font || B.font.family))[0];
  if (f && f.files && !f.files[r.weight]) bad('type role ' + r.name + ': weight ' + r.weight + ' has no file in ' + f.family);
  if (r.case != null && ['upper', 'lower', 'title'].indexOf(r.case) < 0) bad('type role ' + r.name + ': case must be upper, lower or title');
  if (r.sizes != null && (typeof r.sizes !== 'object' || Array.isArray(r.sizes) || Object.values(r.sizes).some((v) => !(+v > 0)))) bad('type role ' + r.name + ': sizes must be { format: px }, with a number for each');
  if (r.case == null && /\b(upper ?case|all caps|caps)\b/i.test(r.use || '')) notes.push('type role ' + r.name + ': its use says uppercase; set case: \'upper\' so the brand kit and tokens carry it');
});

// Icons and assets
((B.iconSet && B.iconSet.items) || []).forEach((i) => file(i.file, 'icon ' + (i.name || i.file)));
((B.assets && B.assets.items) || []).forEach((a) => {
  file(a.file, 'asset ' + (a.name || a.file));
  if (a.file && fs.existsSync(a.file) && fs.statSync(a.file).size > 3e6) notes.push('asset ' + a.file + ' is ' + (fs.statSync(a.file).size / 1e6).toFixed(1) + ' MB; aim for under 1-2 MB');
});

// Guide: chapter photos, chapters, supplied avatars and other files
const G = B.guide || {};
if (G.coverOnly != null && typeof G.coverOnly !== 'boolean') bad('guide.coverOnly must be true or false');
Object.entries(G.images || {}).forEach(([key, p]) => file(p, 'guide image ' + key));
const SECTIONS = ['home', 'messaging', 'logos', 'colors', 'type', 'icons', 'avatars', 'assets', 'ai-kit'];
const chapterIds = [];
list(G.chapters, 'guide.chapters').forEach((c) => {
  if (!/^[a-z][a-z0-9-]*$/.test(c.id || '')) bad('guide chapter "' + (c.title || c.id) + '": id must be lowercase letters, digits and hyphens');
  else if (SECTIONS.indexOf(c.id) >= 0 || chapterIds.indexOf(c.id) >= 0) bad('guide chapter id "' + c.id + '" is already used by another section');
  else chapterIds.push(c.id);
  if (!c.title) bad('guide chapter ' + c.id + ': no title');
  list(c.rows, 'guide chapter ' + c.id + ' rows').forEach((r) => { if (!Array.isArray(r) || r.length !== 2) bad('guide chapter ' + c.id + ': each row is [label, text]'); });
  list(c.principles, 'guide chapter ' + c.id + ' principles').forEach((r) => { if (!Array.isArray(r) || r.length !== 2) bad('guide chapter ' + c.id + ': each principle is [title, detail]'); });
  list(c.examples, 'guide chapter ' + c.id + ' examples').forEach((r) => { if (!Array.isArray(r) || r.length !== 3) bad('guide chapter ' + c.id + ': each example is [context, before, after]'); });
  if (c.id !== 'voice' && ((c.principles || []).length || (c.examples || []).length)) notes.push('guide chapter ' + c.id + ': principles and examples are for the voice chapter; they still show, under voice headings');
});
Object.keys(Object.assign({}, G.images, G.positions)).forEach((k) => { if (SECTIONS.indexOf(k) < 0 && chapterIds.indexOf(k) < 0) notes.push('guide image or position "' + k + '" does not match a section or chapter id'); });
list(B.avatars, 'avatars').forEach((a) => file(a.file, 'avatar ' + (a.name || a.file)));
list(B.files, 'files').forEach((a) => file(a.file, 'file ' + (a.name || a.file)));
['title', 'heading'].forEach((k) => { if (B.iconSet && B.iconSet[k] != null && typeof B.iconSet[k] !== 'string') bad('iconSet.' + k + ' must be text'); });
list(B.lockups, 'lockups').forEach((a) => file(a && a.file, 'lockup ' + ((a && a.name) || (a && a.file))));
list(B.backgrounds, 'backgrounds').forEach((a) => file(a && a.file, 'background ' + ((a && a.name) || (a && a.file))));
list(B.avatarMarks, 'avatarMarks').forEach((id) => { if (!(B.logos || []).some((l) => l.id === id)) bad('avatarMarks "' + id + '" is not a logo id'); });

// Brand kit: logo colors, and the brief's own fields (text, or lists of text, and color pairs)
list(B.logoColors, 'logoColors').forEach((h) => { if (!hex(h)) bad('logoColors: bad hex ' + h); else if (pal.indexOf(h.toUpperCase()) < 0) notes.push('logoColors ' + h + ' is not in the palette'); });
if (B.brief != null) {
  const BR = B.brief, KNOWN = ['about', 'carries', 'voice', 'fontSource', 'logoMeaning', 'clearSpace', 'minSize', 'misuse', 'neverCombine', 'includeFonts'];
    if (BR.includeFonts != null && typeof BR.includeFonts !== 'boolean') bad('brief.includeFonts must be true or false');
  if (typeof BR !== 'object' || Array.isArray(BR)) bad('brief must be an object ({ ... })');
  else {
    Object.keys(BR).forEach((k) => { if (KNOWN.indexOf(k) < 0) bad('brief: unknown field "' + k + '" (use ' + KNOWN.join(', ') + ')'); });
    ['about', 'carries', 'voice', 'fontSource', 'logoMeaning', 'clearSpace'].forEach((k) => { if (BR[k] != null && typeof BR[k] !== 'string') bad('brief.' + k + ' must be text'); });
    ['minSize', 'misuse'].forEach((k) => { if (BR[k] != null && typeof BR[k] !== 'string' && !(Array.isArray(BR[k]) && BR[k].every((x) => typeof x === 'string'))) bad('brief.' + k + ' must be text or a list of text'); });
    list(BR.neverCombine, 'brief.neverCombine').forEach((p) => {
      if (!Array.isArray(p) || p.length !== 2 || !p.every(hex)) bad('brief.neverCombine: each entry is [background hex, text hex]');
      else if ((B.pairs || []).some((q) => q[0].toUpperCase() === p[0].toUpperCase() && q[1].toUpperCase() === p[1].toUpperCase())) bad('brief.neverCombine ' + p.join(' / ') + ' is also an approved pair');
    });
  }
}

// Messaging: channel ids and field keys must be ones messaging.js knows
if (B.messaging) {
  if (B.messaging.title != null && typeof B.messaging.title !== 'string') bad('messaging.title must be text');
  if (B.messaging.alignment != null && typeof B.messaging.alignment !== 'boolean') bad('messaging.alignment must be true or false');
  if (B.messaging.edit != null && typeof B.messaging.edit !== 'boolean') bad('messaging.edit must be true or false');
  if (B.messaging.website != null) { let u = null; try { u = new URL(B.messaging.website); } catch (e) {} if (!u || !/^https?:$/.test(u.protocol)) bad('messaging.website must be a full web address, such as https://example.com'); }
  require(require('path').resolve('messaging.js'));
  const CH = window.MESSAGING_CHANNELS, ids = CH.map((c) => c.id);
  const shown = list(B.messaging.channels, 'messaging.channels');
  shown.forEach((id) => { if (ids.indexOf(id) < 0) bad('messaging.channels: unknown channel "' + id + '" (use ' + ids.join(', ') + ')'); });
  Object.entries(B.messaging.copy || {}).forEach(([id, fields]) => {
    const c = CH.filter((x) => x.id === id)[0];
    if (!c) { bad('messaging.copy: unknown channel "' + id + '" (use ' + ids.join(', ') + ')'); return; }
    Object.entries(fields || {}).forEach(([k, text]) => {
      const f = c.fields.filter((x) => x.k === k)[0];
      if (!f) bad('messaging.copy.' + id + ': unknown field "' + k + '" (use ' + c.fields.map((x) => x.k).join(', ') + ')');
      else if (typeof text !== 'string') bad('messaging.copy.' + id + '.' + k + ' must be text');
      else if (f.max && text.length > f.max) notes.push('messaging.copy.' + id + '.' + k + ' is ' + text.length + ' characters; ' + c.name + ' allows ' + f.max);
    });
  });
  if (shown.length) Object.keys(B.messaging.copy || {}).forEach((id) => { if (shown.indexOf(id) < 0) notes.push('messaging.copy.' + id + ' is not in messaging.channels, so it will not be shown'); });
  if (!(B.messaging.copy || {}).core || (shown.length && shown.indexOf('core') < 0)) notes.push('messaging.copy has no core channel; the alignment check scores every channel against it');
}

// index.html defaults should match the brand, so the page does not flash the example colors
const html = fs.readFileSync('index.html', 'utf8');
if (hex(ui.background || '') && html.indexOf(':root{--paper:' + ui.background) < 0) notes.push('index.html :root still has other default colors; set --paper, --card, --ink, --muted, --badge, --badge-text to the ui colors (background, surface, text, muted, accent, onAccent)');

notes.forEach((n) => console.log('note: ' + n));
problems.forEach((p) => console.log('PROBLEM: ' + p));
console.log(problems.length ? problems.length + ' problem(s).' : 'No problems.');
process.exit(problems.length ? 1 : 0);
