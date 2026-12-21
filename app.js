/* Brand hub: messaging, logos, colors, type, icons, avatars, assets, brand kit. Everything is driven by window.BRAND (brand.config.js).
   guide.js builds the cover, chapter openings, navigation and downloads around these sections; messaging.js builds Messaging. */
(function () {
  var B = window.BRAND;
  var $ = function (i) { return document.getElementById(i); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  // In the standalone build (tools/build.cjs) every file is packed into the page; hubFiles maps its path to a blob URL.
  function resolveAsset(path) { return (window.hubFiles && window.hubFiles[path]) || path; }

  /* ---------- theme, fonts, header ---------- */
  var root = document.documentElement.style;
  root.setProperty('--paper', B.ui.background); root.setProperty('--card', B.ui.surface); root.setProperty('--ink', B.ui.text);
  // The hub's controls are set in the text color. The accent is kept for the brand mark's badge and a few highlights.
  root.setProperty('--muted', B.ui.muted); root.setProperty('--badge', B.ui.accent); root.setProperty('--badge-text', B.ui.onAccent);
  // Every brand font is loaded here: the main font, then additionalFonts. ui.font (a family name) sets the hub's own text font.
  var ALLFONTS = [{ family: B.font.family, fallback: B.font.fallback, files: B.font.files, weightNames: B.font.weightNames, features: B.font.features, metrics: B.font.metrics, use: B.font.use, main: true }].concat(B.additionalFonts || []);
  function fontByFamily(name) { return ALLFONTS.filter(function (f) { return f.family === name; })[0]; }
  var uiF = fontByFamily(B.ui.font) || ALLFONTS[0];
  root.setProperty('--brand-font', '"' + uiF.family + '", ' + (uiF.fallback || 'sans-serif'));
  root.setProperty('--brand-features', uiF.features || 'normal');
  // Headings (the brand name, the cover, chapter and section titles) use the font of the top type role, the brand's title
  // style, or the main font when that role names none. The weight is the role's, or the heaviest up to 600 the font has,
  // so a font without a bold is never faked bold.
  var topRole = (B.typeRoles || [])[0], HEADF = (topRole && fontByFamily(topRole.font)) || ALLFONTS[0];
  var headW = Object.keys(HEADF.files || {}).map(Number).sort(function (a, b) { return a - b; }); if (!headW.length) headW = [400];
  var hw = topRole && headW.indexOf(topRole.weight) >= 0 ? topRole.weight : headW.filter(function (w) { return w <= 600; }).pop() || headW[0];
  root.setProperty('--heading-font', '"' + HEADF.family + '", ' + (HEADF.fallback || 'sans-serif'));
  root.setProperty('--heading-weight', hw);
  root.setProperty('--heading-features', (topRole && topRole.features) || HEADF.features || 'normal');
  var WEIGHTS = Object.keys(B.font.files).map(Number).sort(function (a, b) { return a - b; });
  var WN = B.font.weightNames || {};
  var faces = el('style');
  faces.textContent = ALLFONTS.map(function (f) { return Object.keys(f.files || {}).map(function (w) { return '@font-face{font-family:"' + f.family + '";font-weight:' + w + ';font-style:normal;font-display:swap;src:url(' + resolveAsset(f.files[w]) + ')}'; }).join('\n'); }).join('\n');
  document.head.append(faces);
  document.title = B.name + ' brand hub';
  $('brandName').textContent = B.name;

  /* ---------- helpers ---------- */
  var SHORT = {};
  // A color is named by the palette, else by its scale step ('Tomato 700'), else shown as its hex.
  (B.scales || []).forEach(function (s) { (s.steps || []).forEach(function (st) { var k = String(st[1]).toUpperCase(); if (!SHORT[k]) SHORT[k] = s.name + ' ' + (/^\d+$/.test(st[0]) ? st[0] : String(st[0]).charAt(0).toUpperCase() + String(st[0]).slice(1)); }); });
  B.palette.forEach(function (p) { SHORT[p.hex.toUpperCase()] = p.short || p.name; });
  function nm(h) { return SHORT[h.toUpperCase()] || h; }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  var toastT;
  function toast(m) { var t = $('toast'); (document.querySelector('dialog[open]') || document.body).append(t); /* an open dialog sits above everything else */ t.textContent = m; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 2200); }
  function copyText(t, what) {
    var bad = function () { toast('Copying was blocked by the browser.'); };
    try { navigator.clipboard.writeText(t).then(function () { toast('Copied ' + (what || t)); }, bad); } catch (e) { bad(); }
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function on(h) { return lum(h) > 0.179 ? '#000000' : '#FFFFFF'; }
  document.documentElement.style.colorScheme = lum(B.ui.background) < 0.4 ? 'dark' : 'light';

  // Rasterize an SVG string at exactly w x h pixels. The root width/height are rewritten first,
  // so the browser draws the vector at full size instead of scaling a small bitmap up.
  function svgToPng(svg, w, h) {
    w = Math.round(w); h = Math.round(h);
    svg = svg.replace(/^<svg([^>]*?) width="[^"]*" height="[^"]*"/, '<svg$1 width="' + w + '" height="' + h + '"');
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          var x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
          c.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png');
        } catch (e) { rej(e); }
      };
      img.onerror = function () { rej(new Error('image')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }
  function copyPng(p) {
    var bad = function () { toast('Copying images is blocked here. Use Download instead.'); };
    try { navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]).then(function () { toast('Image copied'); }, bad); } catch (e) { bad(); }
  }
  // Saves through a normal browser download. Inside a Claude artifact, uses its downloads capability instead.
  // canSave says whether this view can save files at all: inside an artifact without the downloads capability, it cannot.
  var claudeDl = null;
  var canSave = window.claude && window.claude.use
    ? Promise.resolve().then(function () { return window.claude.use('downloads'); }).then(function (d) { claudeDl = d; return !!d; }, function () { return false; })
    : Promise.resolve(true);
  function save(name, data) {
    canSave.then(function (ok) { if (!ok) { var e = new Error('unavailable'); e.code = 'unavailable'; throw e; } return data; }).then(function (d) {
      if (claudeDl) return claudeDl.save({ filename: name, data: d });
      var blob = d instanceof Blob ? d : new Blob([d], { type: /\.svg$/.test(name) ? 'image/svg+xml' : 'application/octet-stream' });
      var a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    }).then(function () { toast('Saved ' + name); }, function (e) { toast(e && e.code === 'declined' ? 'Download cancelled.' : e && e.code === 'unavailable' ? 'Downloads are not available in this view. Open the hub in a browser to download.' : e && e.message === 'logos' ? 'Some logo files did not load, so the kit was not made. Reload the page and try again.' : 'Could not save the file.'); });
  }
  function act(label, fn) { var b = el('button', 'act', label); b.type = 'button'; b.addEventListener('click', fn); return b; }
  // A copy button shown as the copy symbol (two overlapping squares), named for screen readers by what it copies.
  var COPY_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 3.5v-.5a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3v5A1.5 1.5 0 0 0 4 9.5h.5"/></svg>';
  function copyAct(text, what) {
    var b = el('button', 'act act-ic'); b.type = 'button'; b.innerHTML = COPY_SVG; b.title = 'Copy'; b.setAttribute('aria-label', 'Copy ' + what);
    b.addEventListener('click', function () { copyText(text, what); }); return b;
  }
  function seg(id, cur, fn) {
    var box = $(id);
    function paint(v) { box.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === String(v))); }); }
    box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; paint(b.getAttribute('data-v')); fn(b.getAttribute('data-v')); });
    paint(cur); return paint;
  }
  function segBtn(id, v, label) { var b = el('button', null, label); b.type = 'button'; b.setAttribute('data-v', v); $(id).append(b); }
  function swatches(box, list, cur, fn) {
    var btns = [];
    function paint(v) { btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === v)); }); }
    list.forEach(function (h) {
      var b = el('button', 'sw' + (h === 'none' ? ' none' : '')); b.type = 'button'; b.setAttribute('data-v', h);
      b.title = h === 'none' ? 'Transparent' : nm(h) + ' ' + h; b.setAttribute('aria-label', b.title); if (h !== 'none') b.style.background = h;
      b.addEventListener('click', function () { paint(h); fn(h); }); btns.push(b); box.append(b);
    });
    paint(cur); return paint;
  }
  var HEXES = B.palette.map(function (p) { return p.hex; }); if (!HEXES.length) HEXES = [B.ui.text];
  // The colors a logo may be used in: logoColors from the guide, or else every palette color. The Logo section and the brand kit both use this.
  var LOGO_COLORS = (Array.isArray(B.logoColors) && B.logoColors.length ? B.logoColors : HEXES).map(function (h) { return h.toUpperCase(); });

  /* ---------- sections ---------- */
  // The sections of the page, in order. guide.js adds the cover and any chapters from the config around them.
  var PAGES = ['messaging', 'logos', 'colors', 'type', 'icons', 'avatars', 'assets', 'ai-kit'];
  // Sections with nothing to show (no icons, no avatars, no assets) are left out of the page and the menu.
  function dropPage(p) { var i = PAGES.indexOf(p); if (i < 0) return; PAGES.splice(i, 1); $('p-' + p).hidden = true; }
  if (!(B.logos || []).length) dropPage('logos');
  if (!B.palette.length) dropPage('colors');
  if (B.hideType) dropPage('type');

  /* ---------- logos (loaded from the SVG files named in the config) ---------- */
  var LOGOS = [], logoColor = (B.defaultLogoColor && LOGO_COLORS.indexOf(B.defaultLogoColor.toUpperCase()) >= 0 ? B.defaultLogoColor.toUpperCase() : LOGO_COLORS[0]), logoPx = B.defaultPngWidth || 4000;
  function loadLogo(L) {
    return fetch(resolveAsset(L.file)).then(function (r) { if (!r.ok) throw new Error(L.file); return r.text(); }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'image/svg+xml'), svg = doc.documentElement;
      var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
      if (vb.length !== 4) throw new Error(L.file + ' needs a viewBox');
      cleanSvg(svg);
      svg.querySelectorAll('[fill]').forEach(function (n) { if (n.getAttribute('fill') !== 'none') n.removeAttribute('fill'); });
      svg.querySelectorAll('[style]').forEach(function (n) { n.style.removeProperty('fill'); });
      var ser = new XMLSerializer(), inner = '';
      svg.childNodes.forEach(function (n) { inner += ser.serializeToString(n); });
      return { id: L.id, n: L.name, d: L.description || '', inverse: L.inverse || '', dark: !!L.dark, background: L.background || '', sr: svg.getAttribute('shape-rendering') || '', vb: vb, inner: inner.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, ''), pngScale: L.pngScale || 1, grid: L.pixelGrid || 0 };
    });
  }
  // Logos and icons go into the page as markup, so keep only drawing elements, and drop event handlers and outside links.
  var SVG_OK = /^(svg|g|path|rect|circle|ellipse|line|polyline|polygon|defs|clippath|mask|pattern|symbol|use|lineargradient|radialgradient|stop|title|desc|text|tspan|filter|fe[a-z]+|style)$/i;
  function cleanSvg(svg) {
    Array.prototype.slice.call(svg.querySelectorAll('*')).forEach(function (n) {
      if (!SVG_OK.test(n.localName)) { n.remove(); return; }
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        var name = a.name.toLowerCase(), v = a.value.replace(/\s+/g, '').toLowerCase();
        if (name.indexOf('on') === 0 || (/(^|:)href$/.test(name) && v.charAt(0) !== '#') || v.indexOf('javascript:') >= 0) n.removeAttribute(a.name);
      });
    });
  }
  function logoSvg(L, c) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + L.vb[2] + '" height="' + L.vb[3] + '" viewBox="' + L.vb.join(' ') + '" fill="' + c + '"' + (L.sr ? ' shape-rendering="' + L.sr + '"' : '') + '>' + L.inner + '</svg>'; }
  // A mark centered on a rounded square, like the menu's badge: the browser tab's icon.
  function badgeSvg(L, bg, c) {
    var S = 64, k = S * 0.6 / Math.max(L.vb[2], L.vb[3]), tx = (S - L.vb[2] * k) / 2 - L.vb[0] * k, ty = (S - L.vb[3] * k) / 2 - L.vb[1] * k;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '"><rect width="' + S + '" height="' + S + '" rx="14" fill="' + bg + '"/><g transform="translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + k.toFixed(4) + ')" fill="' + c + '"' + (L.sr ? ' shape-rendering="' + L.sr + '"' : '') + '>' + L.inner + '</g></svg>';
  }
  function setFavicon(svg) {
    var link = document.querySelector('link[rel="icon"]');
    if (!link) { link = el('link'); link.rel = 'icon'; document.head.append(link); }
    link.type = 'image/svg+xml'; link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  function lsize(L) { var pw = logoPx * L.pngScale; if (L.grid) pw = Math.round(pw / L.grid) * L.grid; pw = Math.round(pw); return [pw, Math.round(pw * L.vb[3] / L.vb[2])]; }
  function lname(L, c, ext) { return B.slug + '-' + L.id + '-' + slug(nm(c)) + '.' + ext; }
  // Some marks only read right on one side: a badge with its art cut out of a filled circle reads as a negative on a
  // background darker than itself. In the config, background: 'light' (or 'dark') says so; a logo can also name its
  // dark-background version with inverse: logo id (that version has dark: true). Stickers (below) give such a mark two
  // colors, so it works anywhere.
  function byId(id) { return LOGOS.filter(function (x) { return x.id === id; })[0]; }
  function cfgLogo(id) { return (B.logos || []).filter(function (x) { return x.id === id; })[0]; }
  function side(L) {
    if (!L) return '';
    if (L.background === 'light' || L.background === 'dark') return L.background;
    if (L.dark) return 'dark';
    return L.inverse && cfgLogo(L.inverse) ? 'light' : '';
  }
  function markFor(L, bg, color) {
    if (!L) return L;
    var inv = L.inverse && byId(L.inverse);
    return inv && lum(bg) < lum(color) ? inv : L;
  }
  var SHADES = (B.palette || []).map(function (p) { return p.hex; }).concat(['#000000', '#FFFFFF']);
  // Whether a logo reads right in a color: a light-background mark needs a lighter brand color to sit on at 3:1 (the WCAG
  // minimum for graphics), and a dark-background one a darker color. Other logos suit every color.
  function fits(L, c) {
    var s = side(L); if (!s) return true;
    return SHADES.some(function (h) { return (s === 'dark' ? lum(h) < lum(c) : lum(h) > lum(c)) && ratio(h, c) >= 3; });
  }
  // A light-background mark on a pair (background, color) reads right only when the background is the lighter one.
  function fitsOn(L, bg, c) { var s = side(L); return !s || (s === 'light' ? lum(bg) > lum(c) : lum(bg) < lum(c)); }

  // Stickers: a light-background mark on a filled circle, so it works on any background. stickers: { logo, colors:
  // [[circle, art], ...] }, where art is the color the cut-out parts show.
  var ST = B.stickers && Array.isArray(B.stickers.colors) ? B.stickers : null;
  var STICKERS = ST ? ST.colors.filter(function (x) { return Array.isArray(x) && x.length === 2; }).map(function (x) { return { circle: x[0].toUpperCase(), art: x[1].toUpperCase(), name: nm(x[0]) + ' and ' + nm(x[1]) }; }) : [];
  function stickerMark() { return ST && (byId(ST.logo) || byId(IC.logo) || LOGOS[0]); }
  if (STICKERS.length || (Array.isArray(B.lockups) && B.lockups.length)) $('stickerSec').hidden = false; // shown now, so the menu lists it
  function stickerSvg(L, s) {
    var d = Math.min(L.vb[2], L.vb[3]), cx = L.vb[0] + L.vb[2] / 2, cy = L.vb[1] + L.vb[3] / 2, rad = d / 2 - d * 0.004; // a hair inside, so no halo shows at the edge
    return logoSvg(L, s.circle).replace(/^(<svg[^>]*>)/, '$1<circle cx="' + cx + '" cy="' + cy + '" r="' + rad.toFixed(2) + '" fill="' + s.art + '"/>');
  }
  function stickerFile(s, ext) { return B.slug + '-sticker-' + slug(s.name) + '.' + ext; }
  function drawLogos() {
    var g = $('logoGrid'); g.textContent = '';
    // A logo's dark-background version is not a card of its own: its logo's card switches to it when the color calls for it.
    var invs = LOGOS.map(function (x) { return x.inverse; });
    LOGOS.filter(function (x) { return invs.indexOf(x.id) < 0; }).forEach(function (L0) {
      var card = el('div', 'lcard'), prev = el('div', 'lprev');
      // Every logo shows in the picked color, like the others: a color too close to the page gets a contrasting background.
      var bg = ratio(logoColor, B.ui.background) < 2.5 ? on(logoColor) : B.ui.background, L = markFor(L0, bg, logoColor);
      prev.style.background = bg;
      prev.innerHTML = logoSvg(L, logoColor);
      var meta = el('div', 'lmeta'), info = el('div'); info.append(el('b', null, L0.n), el('span', null, L0.d + ' PNG: ' + lsize(L).join(' x ') + 'px.'));
      var a = el('div', 'acts');
      a.append(act('Copy SVG', function () { copyText(logoSvg(L, logoColor), L.n + ' SVG'); }),
        act('Download SVG', function () { save(lname(L, logoColor, 'svg'), logoSvg(L, logoColor)); }),
        act('Copy PNG', function () { var z = lsize(L); copyPng(svgToPng(logoSvg(L, logoColor), z[0], z[1])); }),
        act('Download PNG', function () { var z = lsize(L); save(lname(L, logoColor, 'png'), svgToPng(logoSvg(L, logoColor), z[0], z[1])); }));
      meta.append(info, a); card.append(prev, meta); g.append(card);
    });
  }
  // Full color: the stickers drawn from the mark, then the guide's own full-color files (lockups), in one grid.
  var LOCKUPS = Array.isArray(B.lockups) ? B.lockups.filter(function (a) { return a && a.file; }) : [];
  function drawStickers() {
    var M = stickerMark(), g = $('stickerGrid'), sts = M ? STICKERS : [];
    g.textContent = ''; $('stickerSec').hidden = !sts.length && !LOCKUPS.length;
    LOCKUPS.forEach(function (a) {
      var card = el('div', 'lcard'), prev = el('div', 'lprev'), img = el('img'); prev.style.background = B.ui.background;
      img.src = resolveAsset(a.file); img.alt = a.name || ''; img.loading = 'lazy'; img.decoding = 'async'; prev.append(img);
      var meta = el('div', 'lmeta'), info = el('div'), dims = el('span'); info.append(el('b', null, a.name || fileName(a.file)), dims);
      img.addEventListener('load', function () { if (!isSvg(a.file)) dims.textContent = 'PNG: ' + img.naturalWidth + ' x ' + img.naturalHeight + 'px.'; });
      var acts = el('div', 'acts');
      acts.append(act('Copy PNG', function () { copyPng(assetPng(a, img)); }),
        act('Download', function () { save(fileName(a.file), fetch(resolveAsset(a.file)).then(function (r) { if (!r.ok) throw new Error('file'); return r.blob(); })); }));
      meta.append(info, acts); card.append(prev, meta); g.append(card);
    });
    sts.forEach(function (s) {
      var card = el('div', 'lcard'), prev = el('div', 'lprev'); prev.style.background = B.ui.background; prev.innerHTML = stickerSvg(M, s);
      var meta = el('div', 'lmeta'), info = el('div'); info.append(el('b', null, 'Sticker, ' + s.name), el('span', null, nm(s.circle) + ' circle, with the cut-out art in ' + nm(s.art) + '.'));
      var a = el('div', 'acts');
      a.append(act('Copy SVG', function () { copyText(stickerSvg(M, s), s.name + ' sticker SVG'); }),
        act('Download SVG', function () { save(stickerFile(s, 'svg'), stickerSvg(M, s)); }),
        act('Copy PNG', function () { var z = lsize(M); copyPng(svgToPng(stickerSvg(M, s), z[0], z[1])); }),
        act('Download PNG', function () { var z = lsize(M); save(stickerFile(s, 'png'), svgToPng(stickerSvg(M, s), z[0], z[1])); }));
      meta.append(info, a); card.append(prev, meta); g.append(card);
    });
  }
  swatches($('logoColors'), LOGO_COLORS, logoColor, function (h) { logoColor = h; drawLogos(); });
  (B.pngWidths || [2000, 4000, 8000]).forEach(function (w) { segBtn('logoPx', w, w + 'px'); });
  seg('logoPx', logoPx, function (v) { logoPx = +v; drawLogos(); });

  /* ---------- colors ---------- */
  var copyAs = 'hex';
  function fmt(h) { return copyAs === 'rgb' ? 'rgb(' + rgb(h).join(', ') + ')' : h; }
  // The palette cards show their color in the format Copy as is set to, so what is copied can be read first.
  seg('copyAs', 'hex', function (v) { copyAs = v; document.querySelectorAll('#pal code[data-hex]').forEach(function (c) { c.textContent = fmt(c.getAttribute('data-hex')); }); });
  function tile(box, bg, fg, title, sub, fn) { var b = el('button', 'tile'); b.type = 'button'; b.style.background = bg; b.style.color = fg; b.append(el('b', null, title), el('small', null, sub)); b.addEventListener('click', fn); $(box).append(b); }
  B.palette.forEach(function (p) {
    var b = el('button', 'pc'); b.type = 'button'; b.style.background = p.hex; b.style.color = on(p.hex);
    var code = el('code', null, fmt(p.hex)); code.setAttribute('data-hex', p.hex);
    b.append(el('b', null, p.name), el('small', null, p.role || ''), code);
    b.addEventListener('click', function () { copyText(fmt(p.hex)); }); $('pal').append(b);
  });
  $('pal').style.gridTemplateColumns = 'repeat(' + Math.min(B.palette.length, 6) + ',1fr)';
  // UI colors (extra colors for the website or product) show as one more row, so every color in the brand kit's tokens is on this page.
  var SHOWN_SCALES = (B.scales || []).concat((B.uiColors || []).length ? [{ name: 'UI', steps: B.uiColors.map(function (u) { return [u.name, u.hex]; }) }] : []);
  SHOWN_SCALES.forEach(function (s) {
    var row = el('div', 'srow'); row.style.gridTemplateColumns = '72px repeat(' + s.steps.length + ',1fr)'; row.append(el('span', 'nm', s.name));
    s.steps.forEach(function (st) {
      var b = el('button', 'sc'); b.type = 'button'; b.style.background = st[1]; b.style.color = on(st[1]); b.title = s.name + ' ' + st[0] + ' ' + st[1];
      b.append(el('span', null, st[0]), el('span', null, st[1])); b.addEventListener('click', function () { copyText(fmt(st[1])); }); row.append(b);
    });
    $('scales').append(row);
  });
  (B.pairs || []).forEach(function (p) { tile('combos', p[0], p[1], nm(p[1]) + ' on ' + nm(p[0]), p[1] + ' on ' + p[0] + '  ·  ' + ratio(p[0], p[1]).toFixed(1) + ':1', function () { copyText('color: ' + p[1] + '; background: ' + p[0] + ';', 'CSS for this pair'); }); });
  // Colors + Gradients: plain images with no text, in a chosen social size. Each palette color, then each gradient.
  // Gradients are drawn on a canvas along the same line CSS uses for linear-gradient(angle), so the PNG matches the preview.
  var SIZES = B.imageSizes || [{ name: 'Square', width: 1080, height: 1080 }], cgSize = SIZES[0];
  var CG = B.palette.map(function (p) { return { name: p.name, sub: p.hex, file: 'color-' + slug(p.short || p.name), css: p.hex, from: p.hex, to: p.hex, angle: 90 }; })
    .concat((B.gradients || []).map(function (g) { var a = g.angle == null ? 90 : g.angle; return { name: g.name, sub: g.from + ' to ' + g.to, file: 'gradient-' + slug(g.name), css: 'linear-gradient(' + a + 'deg, ' + g.from + ', ' + g.to + ')', from: g.from, to: g.to, angle: a }; }));
  function cgPng(c) {
    var w = cgSize.width, h = cgSize.height;
    return new Promise(function (res, rej) {
      try {
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d');
        var a = c.angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(w * dx) + Math.abs(h * dy);
        var gr = x.createLinearGradient(w / 2 - dx * len / 2, h / 2 - dy * len / 2, w / 2 + dx * len / 2, h / 2 + dy * len / 2);
        gr.addColorStop(0, c.from); gr.addColorStop(1, c.to); x.fillStyle = gr; x.fillRect(0, 0, w, h);
        cv.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png');
      } catch (e) { rej(e); }
    });
  }
  function drawCg() {
    var g = $('grads'); g.textContent = '';
    CG.forEach(function (c) {
      var card = el('div', 'cg'), pv = el('i'), cap = el('small'), a = el('div', 'acts'), fn = B.slug + '-' + c.file + '-' + slug(cgSize.name) + '.png';
      pv.style.background = c.css; pv.style.aspectRatio = cgSize.width + ' / ' + cgSize.height;
      cap.append(el('b', null, c.name), document.createTextNode(c.sub));
      a.append(act('Copy PNG', function () { copyPng(cgPng(c)); }), act('Download PNG', function () { save(fn, cgPng(c)); }));
      card.append(pv, cap, a); g.append(card);
    });
    $('cgNote').textContent = 'Plain images with no text. PNGs export at ' + cgSize.width + ' x ' + cgSize.height + 'px' + (cgSize.use ? ' (' + cgSize.use + ')' : '') + '.';
  }
  SIZES.forEach(function (s, i) { segBtn('cgSize', i, s.name); });
  seg('cgSize', 0, function (v) { cgSize = SIZES[+v]; drawCg(); });
  drawCg();
  [['scales', SHOWN_SCALES], ['combos', B.pairs]].forEach(function (x) { if (!x[1] || !x[1].length) $(x[0]).closest('.hsec').hidden = true; });

  /* ---------- type ---------- */
  var ROLES = B.typeRoles || [];
  var CASE_WORD = { upper: 'uppercase', lower: 'lowercase', title: 'title case' };
  function role(id) { return ROLES.filter(function (x) { return x.id === id; })[0]; }
  // One specimen per brand font: its name and the glyph line, each set in that font. The title font comes first.
  [HEADF].concat(ALLFONTS.filter(function (f) { return f !== HEADF; })).forEach(function (f, k) {
    var stack = '"' + f.family + '", ' + (f.fallback || 'sans-serif'), ws = Object.keys(f.files || {}).map(Number).sort(function (a, b) { return a - b; });
    var w = k === 0 ? +getComputedStyle(document.documentElement).getPropertyValue('--heading-weight') || ws[0] : (ws.indexOf(400) >= 0 ? 400 : ws[0]);
    var box = el('div'), name = el('p', 'spec', f.family), gl = el('p', 'glyphs', f.glyphs || B.font.glyphs || '');
    name.style.fontFamily = gl.style.fontFamily = stack; name.style.fontWeight = w;
    name.style.fontFeatureSettings = (k === 0 && ROLES[0] && ROLES[0].features) || f.features || 'normal';
    box.append(name, gl);
    // `use`: when to reach for this font, shown under its specimen. Most useful when a brand has more than one.
    if (f.use) { var use = el('p', 'fontuse'); use.append(el('b', null, 'When to use'), el('span', null, f.use)); box.append(use); }
    $('specs').append(box);
  });
  /* type tester: free text, a type role preset, and font, weight, size, tracking, leading controls */
  // Brand fonts: the main font, then any additionalFonts (loaded here). The Font field only shows when there is more than one.
  var FONTS = ALLFONTS.map(function (f) { var fb = f.fallback || 'sans-serif'; return { name: f.family, fallback: fb, stack: '"' + f.family + '", ' + fb, main: !!f.main, files: f.files || {}, wn: f.weightNames || {}, features: f.features, metrics: f.metrics }; });
  FONTS.forEach(function (f, i) { var o = el('option', null, f.name); o.value = i; $('ttFont').append(o); });
  // A type role can name its font with `font` (a family name); otherwise it uses the main font.
  function roleFont(r) { var i = -1; FONTS.forEach(function (f, k) { if (r && r.font && f.name === r.font) i = k; }); return i < 0 ? 0 : i; }
  if (FONTS.length < 2) $('ttFont').closest('.tf').hidden = true;
  if (!ROLES.length) $('ttRole').closest('.tf').hidden = true;
  var tr0 = ROLES[0] || { size: 48, weight: WEIGHTS[0], track: 0, leading: 1.2 };
  var TT = { color: B.ui.text, role: tr0.id || '', font: roleFont(tr0), size: tr0.size, weight: tr0.weight, track: tr0.track, lead: tr0.leading, features: tr0.features || B.font.features || 'normal' };
  function roleLabel(r) { var f = FONTS[roleFont(r)], n = f.wn[r.weight]; return r.name + '  ·  ' + (FONTS.length > 1 ? f.name + '  ·  ' : '') + r.size + (r.mobile ? '/' + r.mobile : '') + 'px  ·  ' + (n ? n + ' ' : '') + r.weight + '  ·  ' + r.track + '%  ·  ' + r.leading + (CASE_WORD[r.case] ? '  ·  ' + CASE_WORD[r.case] : '') + (r.use ? '  ·  ' + r.use : ''); }
  ROLES.forEach(function (r) { var o = el('option', null, roleLabel(r)); o.value = r.id; $('ttRole').append(o); });
  function weightsFor(f) { return Object.keys(f.files).map(Number).sort(function (a, b) { return a - b; }); }
  function wname(w) { var n = FONTS[TT.font].wn[w]; return (n ? n + ' ' : '') + w; }
  function fillWeights() {
    var ws = weightsFor(FONTS[TT.font]); if (!ws.length) ws = [400]; var box = $('ttWeight'); box.textContent = '';
    if (ws.indexOf(TT.weight) < 0) TT.weight = ws.reduce(function (a, b) { return Math.abs(b - TT.weight) < Math.abs(a - TT.weight) ? b : a; });
    ws.forEach(function (w) { var o = el('option', null, wname(w)); o.value = w; box.append(o); });
    box.value = TT.weight;
  }
  function ttFeat() { return TT.font === roleFont(role(TT.role)) ? TT.features : FONTS[TT.font].features || 'normal'; }
  // Grows the text box to fit its text. Skipped while the section is not laid out (it would measure 0);
  // guide.js calls it again once the page is built, and it runs whenever the box changes width.
  function fit() { var t = $('ttText'); if (!t.offsetParent) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  function drawTT() {
    var f = FONTS[TT.font], t = $('ttText');
    t.style.color = TT.color; t.style.background = ratio(TT.color, B.ui.surface) < 2.5 ? on(TT.color) : 'transparent'; t.style.paddingInline = '16px';
    t.style.fontFamily = f.stack; t.style.fontSize = TT.size + 'px'; t.style.fontWeight = TT.weight;
    t.style.letterSpacing = (TT.track / 100) + 'em'; t.style.lineHeight = TT.lead; t.style.fontFeatureSettings = ttFeat();
    $('ttSize').value = TT.size; $('ttRole').value = TT.role; $('ttWeight').value = TT.weight;
    $('ttSizeO').textContent = TT.size + 'px';
    $('ttMeta').textContent = f.name + '  ·  ' + wname(TT.weight) + '  ·  ' + nm(TT.color) + ' ' + TT.color + '  ·  ' + TT.size + 'px  ·  tracking ' + TT.track + '%  ·  leading ' + (+TT.lead).toFixed(2);
    fit();
  }
  function ttPreset(id) {
    var r = role(id); if (!r) return;
    TT.role = id; TT.font = roleFont(r); TT.size = r.size; TT.track = r.track; TT.lead = r.leading; TT.features = r.features || FONTS[TT.font].features || 'normal'; TT.weight = r.weight;
    $('ttFont').value = TT.font;
    if (!$('ttText').dataset.edited) $('ttText').value = r.sample || B.name;
    fillWeights(); drawTT();
  }
  function ttCustom() { drawTT(); } // the role stays selected: its tracking and leading still apply
  $('ttRole').addEventListener('change', function () { ttPreset(this.value); });
  $('ttFont').addEventListener('change', function () { TT.font = +this.value; fillWeights(); drawTT(); });
  $('ttWeight').addEventListener('change', function () { TT.weight = +this.value; ttCustom(); });
  $('ttSize').addEventListener('input', function () { TT.size = +this.value; ttCustom(); });
  $('ttText').addEventListener('input', function () { this.dataset.edited = '1'; fit(); });
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) { var lastW = 0; new ResizeObserver(function (e) { var w = e[0].contentRect.width; if (w !== lastW) { lastW = w; fit(); } }).observe($('ttText')); }
  // Exports: transparent background, in the chosen color. Copied SVG keeps live text; PNG and download embed the font.
  function ttOpts() { var f = FONTS[TT.font]; return { text: $('ttText').value, size: TT.size, weight: TT.weight, track: TT.track, lead: TT.lead, align: 'left', color: TT.color, bg: 'none', features: ttFeat(), family: f.name, fallback: f.fallback, metrics: f.metrics }; }
  function ttPng() { var o = ttOpts(), url = FONTS[TT.font].files[TT.weight]; return (url ? fontB64(url) : Promise.resolve(null)).then(function (b) { var s = textSvg(o, b); return svgToPng(s.svg, s.w * 2, s.h * 2); }); }
  $('ttActs').append(act('Copy as PNG', function () { copyPng(ttPng()); }),
    act('Copy as SVG', function () { copyText(textSvg(ttOpts(), null).svg, 'SVG'); }),
    act('Download', function () { save((slug($('ttText').value).slice(0, 40) || 'text') + '.png', ttPng()); }));
  $('ttText').value = tr0.sample || B.name;
  swatches($('ttColor'), HEXES, TT.color, function (h) { TT.color = h; drawTT(); });

  /* ---------- text as SVG (used by the type tester's exports) ---------- */
  var fontCache = {};
  function fontB64(url) {
    if (!fontCache[url]) fontCache[url] = fetch(resolveAsset(url)).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(function (buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
    return fontCache[url];
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // Sets text as an SVG. o: { text, size, weight, track, lead, align, color, bg, features, family, fallback, metrics }.
  // font is the base64 woff2 to embed, or null to keep live text that needs the font installed.
  function textSvg(o, font) {
    var M = o.metrics || { ascent: 0.95, descent: 0.25 }, fam = o.family, fb = o.fallback || 'sans-serif', ft = o.features || 'normal';
    var lines = o.text.replace(/\r/g, '').split('\n'); if (!o.text.trim()) lines = [' '];
    var fs = o.size, ls = o.track / 100 * fs, lh = o.lead * fs, pad = Math.round(Math.max(24, fs * 0.5)), m = $('meas'), em = M.ascent + M.descent;
    m.style.cssText = 'position:absolute;left:-9999px;top:0;white-space:pre;visibility:hidden;font-family:"' + fam + '",' + fb + ';font-size:' + fs + 'px;font-weight:' + o.weight + ';letter-spacing:' + ls + 'px;font-feature-settings:' + ft;
    var maxw = 0; lines.forEach(function (l) { m.textContent = l || ' '; var w = m.getBoundingClientRect().width - (l ? ls : 0); if (w > maxw) maxw = w; });
    var extra = Math.max(0, (em + 0.04 - o.lead) * fs / 2), W = Math.ceil(maxw + pad * 2), H = Math.ceil(lines.length * lh + extra * 2 + pad * 2);
    var y0 = pad + extra + (lh - em * fs) / 2 + M.ascent * fs, x = o.align === 'center' ? W / 2 + ls / 2 : pad;
    var ts = lines.map(function (l, i) { return '<tspan x="' + x.toFixed(2) + '" y="' + (y0 + i * lh).toFixed(2) + '">' + esc(l) + '</tspan>'; }).join('');
    var style = font ? '<defs><style>@font-face{font-family:"' + fam + '";font-weight:' + o.weight + ';src:url(data:font/woff2;base64,' + font + ')}</style></defs>' : '';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + style + (!o.bg || o.bg === 'none' ? '' : '<rect width="' + W + '" height="' + H + '" fill="' + o.bg + '"/>') +
      '<text xml:space="preserve" font-family="\'' + fam + '\', ' + fb.replace(/"/g, "'") + '" font-size="' + fs + '" font-weight="' + o.weight + '" letter-spacing="' + ls.toFixed(2) + '" fill="' + o.color + '"' + (o.align === 'center' ? ' text-anchor="middle"' : '') + ' style="font-feature-settings:' + ft.replace(/"/g, "'") + '">' + ts + '</text></svg>';
    return { svg: svg, w: W, h: H };
  }

  /* ---------- icons and avatars ---------- */
  var shape = 'circle', IC = B.icon || {}, icPx = IC.size || 2048;
  // Pairs the avatar mark reads right on (or its dark-background version does).
  function avatarPairs(mark) {
    return (B.pairs || []).filter(function (p) {
      var L = cfgLogo(mark || IC.logo) || (B.logos || [])[(B.logos || []).length - 1]; if (!L) return false;
      if (L.inverse && cfgLogo(L.inverse) && lum(p[0]) < lum(p[1])) L = cfgLogo(L.inverse);
      return fitsOn(L, p[0], p[1]);
    });
  }
  function iconSvg(p) {
    var L = markFor(byId(IC.logo) || LOGOS[LOGOS.length - 1], p[0], p[1]); if (!L) return '';
    var S = 1024, rx = shape === 'circle' ? S / 2 : shape === 'rounded' ? S * 0.18 : 0, f = IC.fill || 0.55;
    var k = S * f / Math.max(L.vb[2], L.vb[3]), tx = (S - L.vb[2] * k) / 2 - L.vb[0] * k, ty = (S - L.vb[3] * k) / 2 - L.vb[1] * k;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '"><rect width="' + S + '" height="' + S + '" rx="' + rx + '" fill="' + p[0] + '"/><g transform="translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + k.toFixed(4) + ')" fill="' + p[1] + '">' + L.inner + '</g></svg>';
  }
  function drawIcons() {
    var g = $('icGrid'); g.textContent = '';
    avatarPairs().forEach(function (p) {
      var c = el('div', 'ic'), pv = el('div'); pv.innerHTML = iconSvg(p);
      var label = nm(p[1]) + ' on ' + nm(p[0]), fn = B.slug + '-' + (IC.logo || 'avatar') + '-' + slug(label) + '-' + shape, a = el('div', 'acts');
      a.append(act('Copy SVG', function () { copyText(iconSvg(p), 'icon SVG'); }), act('Copy PNG', function () { copyPng(svgToPng(iconSvg(p), icPx, icPx)); }),
        act('Download SVG', function () { save(fn + '.svg', iconSvg(p)); }), act('Download PNG', function () { save(fn + '.png', svgToPng(iconSvg(p), icPx, icPx)); }));
      c.append(pv, el('small', null, label), a); g.append(c);
    });
  }
  seg('icShape', shape, function (v) { shape = v; drawIcons(); });
  // avatarMarks (logo ids) offers more than one mark to place on the pairs. avatars lists finished avatar images from the guide.
  // generateAvatars: false keeps only those supplied images.
  var marks = B.avatarMarks || (IC.logo ? [IC.logo] : []);
  if (marks.length > 1) {
    var markSel = el('select'); markSel.id = 'avatarMark'; markSel.setAttribute('aria-label', 'Avatar logo');
    marks.forEach(function (id) { var L = (B.logos || []).filter(function (l) { return l.id === id; })[0], o = el('option', null, (L && L.name) || id); o.value = id; markSel.append(o); });
    markSel.addEventListener('change', function () { IC.logo = markSel.value; drawIcons(); });
    $('icShape').parentElement.prepend(markSel);
  }
  if (marks.length) IC.logo = marks[0];
  // Pairs any offered mark reads right on: these are the avatars the Downloads dialog lists.
  var AVATAR_PAIRS = (B.pairs || []).filter(function (p) { return (marks.length ? marks : [IC.logo]).some(function (m) { return avatarPairs(m).indexOf(p) >= 0; }); });
  var generated = B.generateAvatars !== false && AVATAR_PAIRS.length > 0 && (B.logos || []).length > 0;
  if (!generated) {
    $('icShape').parentElement.hidden = true; $('icGrid').hidden = true; $('icNote').hidden = true;
    if (!(B.avatars || []).length) dropPage('avatars');
  }
  if ((B.avatars || []).length) {
    var avBox = el('div', 'provided');
    B.avatars.forEach(function (a) {
      var card = el('a', 'file', a.name || fileName(a.file)), img = el('img');
      img.src = resolveAsset(a.file); img.alt = ''; card.prepend(img); card.href = img.src; card.download = fileName(a.file); card.append(el('small', null, '↓')); avBox.append(card);
    });
    $('icGrid').before(avBox);
  }

  /* icon set: single-color SVG icons from the config, recolored like the logos */
  var ISET = [], isColor = B.defaultIconColor || B.defaultLogoColor || HEXES[0], isPx = (B.iconSet && B.iconSet.pngSize) || 1024;
  function drawIconSet() {
    var g = $('isGrid'); g.textContent = '';
    ISET.forEach(function (I) {
      var card = el('div', 'is'), pv = el('div', 'ip'), meta = el('div', 'im'), a = el('div', 'acts');
      pv.style.background = ratio(isColor, B.ui.background) < 2.5 ? on(isColor) : B.ui.background; pv.innerHTML = logoSvg(I, isColor);
      var k = isPx / Math.max(I.vb[2], I.vb[3]), w = Math.round(I.vb[2] * k), h = Math.round(I.vb[3] * k), fn = B.slug + '-icon-' + I.id + '-' + slug(nm(isColor));
      a.append(act('Copy SVG', function () { copyText(logoSvg(I, isColor), I.n + ' SVG'); }), act('Copy PNG', function () { copyPng(svgToPng(logoSvg(I, isColor), w, h)); }),
        act('Download SVG', function () { save(fn + '.svg', logoSvg(I, isColor)); }), act('Download PNG', function () { save(fn + '.png', svgToPng(logoSvg(I, isColor), w, h)); }));
      meta.append(el('b', null, I.n), a); card.append(pv, meta); g.append(card);
    });
  }
  swatches($('isColors'), HEXES, isColor, function (h) { isColor = h; drawIconSet(); });
  $('isNote').textContent = 'Pick a color, then copy or download.';
  var IS_ITEMS = (B.iconSet && B.iconSet.items) || [];
  if (!IS_ITEMS.length) dropPage('icons');
  else Promise.all(IS_ITEMS.map(function (it) { return loadLogo({ id: slug(it.name || it.file.split('/').pop().replace(/\.svg$/i, '')), name: it.name || it.file, file: it.file }); }))
    .then(function (list) { ISET = list; drawIconSet(); }, function (e) { $('isGrid').textContent = 'Could not load an icon (' + (e && e.message) + ').'; });
  $('icNote').textContent = 'The logomark on each approved color pair, for profile pictures, favicons, and app icons. PNGs export at ' + icPx + 'px.';

  /* ---------- assets: the brand's own files (stock photos, illustrations, icons), listed in the config ---------- */
  var AS = B.assets || {}, AITEMS = AS.items || [], asCat = 'All';
  $('asTitle').textContent = AS.title || 'Assets'; $('asNote').textContent = AS.note || '';
  function fileName(f) { return f.split('/').pop(); }
  function isSvg(f) { return /\.svg$/i.test(f); }
  function assetPng(a, img) {
    // Copying to the clipboard needs PNG, so the image is redrawn: photos at full size, SVGs at 1024px on the long side.
    return new Promise(function (res, rej) {
      var w = img.naturalWidth || 1024, h = img.naturalHeight || 1024;
      if (isSvg(a.file)) { var k = 1024 / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      try { c.getContext('2d').drawImage(img, 0, 0, w, h); c.toBlob(function (b) { b ? res(b) : rej(new Error('png')); }, 'image/png'); } catch (e) { rej(e); }
    });
  }
  // The viewer: one image at full size, with arrows (and arrow keys) to step through the ones on show.
  var visible = [], at = 0, viewer = $('viewer');
  function showPhoto(n) {
    if (!visible.length) return;
    at = (n + visible.length) % visible.length;
    var a = visible[at], url = resolveAsset(a.file);
    $('photoName').textContent = a.name || fileName(a.file);
    $('photo').src = url; $('photo').alt = a.name || '';
    $('original').href = url; $('original').download = fileName(a.file);
    $('counter').textContent = (at + 1) + ' / ' + visible.length;
    if (!viewer.open) viewer.showModal();
  }
  $('next').addEventListener('click', function () { showPhoto(at + 1); });
  $('prev').addEventListener('click', function () { showPhoto(at - 1); });
  viewer.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') showPhoto(at + 1); if (e.key === 'ArrowLeft') showPhoto(at - 1); });
  function drawAssets() {
    var g = $('asGrid'); g.textContent = '';
    visible = AITEMS.filter(function (a) { return asCat === 'All' || a.category === asCat; });
    visible.forEach(function (a, index) {
      var open = el('button', 'openImage'); open.type = 'button'; open.setAttribute('aria-label', 'View ' + (a.name || fileName(a.file))); open.addEventListener('click', function () { showPhoto(index); });
      var card = el('div', 'ac'), img = el('img', 'ap' + (isSvg(a.file) ? ' svg' : '')), meta = el('div', 'am'), cap = el('small'), acts = el('div', 'acts');
      img.src = resolveAsset(a.file); img.alt = a.name || ''; img.loading = 'lazy'; img.decoding = 'async'; open.append(img);
      var dims = el('span');
      img.addEventListener('load', function () { if (!isSvg(a.file)) dims.textContent = img.naturalWidth + ' x ' + img.naturalHeight + 'px'; });
      cap.append(el('b', null, a.name || fileName(a.file)));
      if (a.credit) cap.append(el('span', 'cr', a.credit));
      cap.append(dims);
      if (isSvg(a.file)) acts.append(act('Copy SVG', function () { fetch(resolveAsset(a.file)).then(function (r) { return r.text(); }).then(function (t) { copyText(t, 'SVG'); }, function () { toast('Could not load the file.'); }); }));
      acts.append(act(isSvg(a.file) ? 'Copy PNG' : 'Copy', function () { copyPng(assetPng(a, img)); }),
        act('Download', function () { save(fileName(a.file), fetch(resolveAsset(a.file)).then(function (r) { if (!r.ok) throw new Error('file'); return r.blob(); })); }));
      meta.append(cap, acts); card.append(open, meta); g.append(card);
    });
  }
  var CATS = AITEMS.map(function (a) { return a.category; }).filter(function (c, i, all) { return c && all.indexOf(c) === i; });
  if (CATS.length > 1) {
    ['All'].concat(CATS).forEach(function (c) { var b = el('button', 'act', c); b.type = 'button'; b.setAttribute('aria-pressed', String(c === asCat)); b.addEventListener('click', function () { asCat = c; $('asCats').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.textContent === c)); }); drawAssets(); }); $('asCats').append(b); });
  } else $('asCats').hidden = true;
  drawAssets();

  /* ---------- files shown as cards in other sections: backgrounds (with the colors) and full-color logos (with the logos) ---------- */
  // backgrounds: images from the guide that sit behind content (gradients, textures).
  // lockups: full-color logo files from the guide (lockups, stickers, characters), kept in their own colors.
  function fileCards(list, grid, sec) {
    list = Array.isArray(list) ? list.filter(function (a) { return a && a.file; }) : [];
    list.forEach(function (a) {
    var card = el('div', 'ac'), img = el('img', 'ap' + (isSvg(a.file) ? ' svg' : '')), meta = el('div', 'am'), cap = el('small'), acts = el('div', 'acts'), dims = el('span');
    img.src = resolveAsset(a.file); img.alt = a.name || ''; img.loading = 'lazy'; img.decoding = 'async';
    img.addEventListener('load', function () { if (!isSvg(a.file)) dims.textContent = img.naturalWidth + ' x ' + img.naturalHeight + 'px'; });
    cap.append(el('b', null, a.name || fileName(a.file)), dims);
    acts.append(act('Copy', function () { copyPng(assetPng(a, img)); }),
      act('Download', function () { save(fileName(a.file), fetch(resolveAsset(a.file)).then(function (r) { if (!r.ok) throw new Error('file'); return r.blob(); })); }));
    meta.append(cap, acts); card.append(img, meta); $(grid).append(card);
    });
    $(sec).hidden = !list.length;
  }
  fileCards(B.backgrounds, 'bgGrid', 'bgSec');
  // files: other downloads from the guide (a presentation PDF, a template), listed under the gallery.
  if ((B.files || []).length) {
    var fBox = el('div', 'provided');
    B.files.forEach(function (item) {
      var a = el('a', 'file', item.name || fileName(item.file));
      a.href = resolveAsset(item.file); a.download = fileName(item.file); a.append(el('small', null, item.file.split('.').pop().toUpperCase() + ' ↓')); fBox.append(a);
    });
    $('p-assets').append(el('h3', null, 'Other files'), fBox);
    $('asGrid').hidden = !AITEMS.length;
  }
  if (!AITEMS.length && !(B.files || []).length) dropPage('assets');

  /* ---------- Brand kit (section id ai-kit): the brand for AI tools, as a brief to paste and a zip of files ----------
     Everything here is built from the same config the other sections use, so the kit cannot disagree with the hub.
     brief: optional guide text the rest of the config does not hold (who the brand is, voice register, logo rules).
     Anything the guide does not cover is left out of the brief, never filled in. */
  // A pasted brief carries the marks as SVG code, up to SVG_INLINE_MAX for one mark and SVG_INLINE_TOTAL for all of them.
  var BR = B.brief || {}, KIT_ZIP = B.slug + '-brand-kit.zip', SVG_INLINE_MAX = 25000, SVG_INLINE_TOTAL = 45000, SAVE_OK = true;
  var KIT_STEPS = [
    ['Claude', 'Create a project, upload the kit files to the project knowledge, and paste the brand brief into the project instructions.'],
    ['ChatGPT', 'Create a custom GPT or a project, upload the kit files as knowledge, and paste the brand brief into the instructions.'],
    ['Any other tool', 'Paste the brand brief at the start of the chat, and attach the logo files you need.'],
  ];
  function list(v) { return Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []; }
  function hexU(h) { return String(h).toUpperCase(); }
  function kitFont(r) { return r.font && r.font !== B.font.family ? r.font : B.font.family; }
  function kitWeight(r) { var n = ((fontByFamily(kitFont(r)) || {}).weightNames || {})[r.weight]; return (n ? n + ' ' : '') + r.weight; }
  function kitStack(f) { return '"' + f.family + '", ' + (f.fallback || 'sans-serif'); }
  // A role's case from the guide (case: 'upper', 'lower' or 'title'), as words and as CSS.
  var CASES = { upper: ['uppercase', 'uppercase'], lower: ['lowercase', 'lowercase'], title: ['title case', 'capitalize'] };
  function roleCase(r) { return CASES[r.case] || null; }
  // A role's sizes for other formats from the guide (sizes: { 'social posts, 1080px': 64 }), as [format, px] pairs.
  function roleSizes(r) { return Object.keys(r.sizes || {}).filter(function (k) { return +r.sizes[k] > 0; }).map(function (k) { return [k, +r.sizes[k]]; }); }
  function voiceChapter() { return ((B.guide || {}).chapters || []).filter(function (c) { return c && c.id === 'voice'; })[0] || null; }
  // A mark's SVG for pasting: coordinates rounded to about 1/2000 of the logo's width or height, which no one can see but
  // makes the code about a third smaller. Downloads keep the exact file.
  function compactSvg(L, c) {
    var dec = Math.max(0, Math.ceil(Math.log10(2000 / Math.max(L.vb[2], L.vb[3], 1))));
    return logoSvg(L, c).replace(/-?\d*\.\d+(e-?\d+)?/gi, function (n) {
      var t = (+n).toFixed(dec); if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
      return t === '-0' ? '0' : t;
    });
  }
  // Every mark in the color it usually appears in (else its first approved color), as SVG for the pasted brief. The
  // smallest go in first, so when they do not all fit, the ones left out are the big ones, which the kit has as files.
  function kitInline() {
    var dc = logoColorDefault(), out = LOGOS.map(function (m) {
      var c = fits(m, dc) ? dc : LOGO_COLORS.filter(function (x) { return fits(m, x); })[0];
      return { m: m, c: c, svg: c ? compactSvg(m, c) : '' };
    }).filter(function (x) { return x.svg; });
    var total = 0;
    out.slice().sort(function (a, b) { return a.svg.length - b.svg.length; }).forEach(function (x) {
      x.inline = x.svg.length <= SVG_INLINE_MAX && total + x.svg.length <= SVG_INLINE_TOTAL;
      if (x.inline) total += x.svg.length;
    });
    return out;
  }
  function logoColorDefault() { var d = B.defaultLogoColor && hexU(B.defaultLogoColor); return d && LOGO_COLORS.indexOf(d) >= 0 ? d : LOGO_COLORS[0]; }
  function kitLogoFiles() {
    var out = [];
    LOGOS.forEach(function (L) { LOGO_COLORS.forEach(function (c) { if (fits(L, c)) out.push({ path: 'logos/' + lname(L, c, 'svg'), svg: logoSvg(L, c) }); }); });
    var M = stickerMark(); if (M) STICKERS.forEach(function (s) { out.push({ path: 'logos/' + stickerFile(s, 'svg'), svg: stickerSvg(M, s) }); });
    return out;
  }

  // The brief, in three forms from one function: 'copy' ends with the logomark as SVG code, 'kit' points to the logos
  // folder in the zip, and 'preview' is the copy form with the SVG code replaced by one line saying it is there.
  function brief(form) {
    var n = B.name, L = [], core = ((B.messaging || {}).copy || {}).core || {};
    L.push('# ' + n + ' brand brief', '',
      'Use this brief for anything you write or design for ' + n + '. Follow it exactly, and do not invent colors, fonts, or logo treatments that are not listed here.', '');

    // Without brief.about, the messaging summary stands in, cut to its first three sentences.
    var about = BR.about || (core.summary ? (String(core.summary).match(/[^.!?]+[.!?]+(\s|$)/g) || [core.summary]).slice(0, 3).join('').trim() : core.positioning);
    if (about || BR.carries) {
      L.push('## Who ' + n + ' is', '');
      if (about) L.push(String(about).trim());
      if (BR.carries) L.push('', String(BR.carries).trim());
      L.push('');
    }

    var voice = voiceChapter(), pr = list(voice && voice.principles), ex = list(voice && voice.examples).filter(function (e) { return Array.isArray(e) && e[1] && e[2]; });
    if (BR.voice || pr.length || ex.length) {
      L.push('## Voice', '');
      if (BR.voice) L.push(String(BR.voice).trim(), '');
      pr.forEach(function (p) { L.push('- ' + (Array.isArray(p) ? p[0] + (p[1] ? ': ' + p[1] : '') : p)); });
      if (ex.length) { if (pr.length) L.push(''); L.push('We\'d say: "' + ex[0][2] + '"', 'We\'d never say: "' + ex[0][1] + '"'); }
      if (voice && voice.draft) L.push('', 'These voice notes are a draft and may change.');
      L.push('');
    }

    var pairs = list(B.pairs), never = list(BR.neverCombine), scales = list(B.scales);
    if (B.palette.length) {
      L.push('## Colors', '');
      B.palette.forEach(function (p) { L.push('- ' + p.name + (p.role ? ' (' + p.role + ')' : '') + ': ' + hexU(p.hex) + ', rgb ' + rgb(p.hex).join(' ')); });
      if (pairs.length) { L.push('', 'Approved combinations (background and text):'); pairs.forEach(function (p) { L.push('- ' + nm(p[0]) + ' background with ' + nm(p[1]) + ' text (' + hexU(p[0]) + ' / ' + hexU(p[1]) + ')'); }); }
      if (never.length) { L.push('', 'Never combine:'); never.forEach(function (p) { L.push('- ' + nm(p[0]) + ' with ' + nm(p[1]) + ' (' + hexU(p[0]) + ' / ' + hexU(p[1]) + ')'); }); }
      if (scales.length) { L.push('', 'Scales:'); scales.forEach(function (s) { L.push('- ' + s.name + ': ' + s.steps.map(function (st) { return st[0] + ' ' + hexU(st[1]); }).join(', ')); }); }
      L.push('');
    }

    L.push('## Typography', '');
    var families = [B.font.family].concat((B.additionalFonts || []).map(function (f) { return f.family; }));
    var intro = [B.font.note, BR.fontSource].filter(Boolean).map(function (t) { return String(t).trim(); }).join(' ');
    L.push(intro || ('Typeface' + (families.length > 1 ? 's: ' : ': ') + families.join(', ') + '.'));
    var uses = [B.font].concat(B.additionalFonts || []).filter(function (f) { return f.use; });
    if (uses.length) { L.push(''); uses.forEach(function (f) { L.push('- ' + f.family + ': ' + String(f.use).trim()); }); }
    if (ROLES.length) {
      L.push('');
      ROLES.forEach(function (r) {
        var cs = roleCase(r), more = (r.mobile ? [r.mobile + 'px on mobile'] : []).concat(roleSizes(r).map(function (x) { return x[1] + 'px for ' + x[0]; }));
        L.push('- ' + r.name + ': ' + kitFont(r) + ', ' + r.size + 'px' + (more.length ? ' (' + more.join('; ') + ')' : '') + ', weight ' + kitWeight(r) +
          ', line height ' + r.leading + ', tracking ' + (r.track / 100) + 'em' + (cs ? ', ' + cs[0] : '') + (r.use ? '. Use: ' + r.use : ''));
      });
      // Say how to carry the sizes to a canvas the type suite does not cover.
      L.push('', 'For a format with no size listed (a social post, a slide, print), scale the sizes to the canvas together, so the steps between the styles hold. Weight, line height, tracking, and case stay as listed.');
    }
    L.push('');

    var hasRules = BR.logoMeaning || BR.clearSpace || list(BR.minSize).length || list(BR.misuse).length;
    if (LOGOS.length || hasRules || (B.logos || []).length) {
      L.push('## Logo', '');
      if (LOGOS.length) L.push('The marks: ' + LOGOS.map(function (l) { return l.n + (l.d ? ' (' + String(l.d).trim().replace(/\.$/, '') + ')' : ''); }).join('; ') + '.' + (BR.logoMeaning ? ' ' + String(BR.logoMeaning).trim() : ''), '');
      else if (BR.logoMeaning) L.push(String(BR.logoMeaning).trim(), '');
      if (LOGOS.length) L.push('- Approved logo colors: ' + LOGO_COLORS.map(function (c) {
        var on = pairs.filter(function (p) { return hexU(p[1]) === c; }).map(function (p) { return nm(p[0]); });
        return nm(c) + ' ' + c + (on.length ? ' on ' + on.join(' or ') : '');
      }).join('; '));
      LOGOS.filter(function (l) { return side(l); }).forEach(function (l) {
        var ok = LOGO_COLORS.filter(function (c) { return fits(l, c); }).map(function (c) { return nm(c); });
        L.push('- ' + l.n + (ok.length ? ' only in ' + ok.join(', ') + (side(l) === 'dark' ? ', on dark backgrounds' : ', on light backgrounds') : ': no approved color suits it; do not use it'));
      });
      if (stickerMark() && STICKERS.length) L.push('- Stickers, for any background: the ' + stickerMark().n.toLowerCase() + ' on a filled circle, in ' + STICKERS.map(function (s) { return nm(s.circle) + ' with ' + nm(s.art); }).join(', ') + '. The first color is the circle; the second shows through the cut-out art.');
      if (BR.clearSpace) L.push('- Clear space: ' + String(BR.clearSpace).trim());
      list(BR.minSize).forEach(function (m) { L.push('- Minimum size: ' + String(m).trim()); });
      list(BR.misuse).forEach(function (m) { L.push('- Never ' + String(m).trim().replace(/^never\s+/i, '')); });
      L.push('- Never redraw the logo. Use the supplied files only.', '');
      var getKit = SAVE_OK ? 'the brand kit download' : 'the brand kit (download it from the brand hub in a browser)';
      if (form === 'kit') L.push(LOGOS.length ? 'The logo files are in the logos folder, as SVG: each mark in the approved colors it reads right in' + (stickerMark() && STICKERS.length ? ', plus the stickers.' : '.') : 'The logo files are in the brand kit download.');
      else {
        // Each mark as SVG code, so a tool that only gets this text can still place the real logo.
        var marks = kitInline(), shown = marks.filter(function (x) { return x.inline; }), left = marks.filter(function (x) { return !x.inline; });
        if (shown.length) L.push('The logo files as SVG code. Use the code as it is: change only the fill color, and only to another approved logo color.', '');
        shown.forEach(function (x) {
          L.push('### ' + x.m.n + ', in ' + nm(x.c), '');
          if (form === 'preview') L.push('[The SVG code, ' + Math.max(1, Math.round(x.svg.length / 1024)) + ' KB, is added here when you copy the brief.]', '');
          else L.push('```svg', x.svg, '```', '');
        });
        // Name each mark left out once, with how many versions of it there are when two share a name.
        var names = [];
        left.forEach(function (x) {
          var n = x.m.n.toLowerCase(), k = left.filter(function (y) { return y.m.n.toLowerCase() === n; }).length;
          var t = k > 2 ? 'all ' + k + ' versions of the ' + n : k > 1 ? 'both versions of the ' + n : 'the ' + n;
          if (names.indexOf(t) < 0) names.push(t);
        });
        var many = left.length > 1, said = names.join(' and ');
        if (left.length) L.push(said.charAt(0).toUpperCase() + said.slice(1) + (many ? ' are' : ' is') + ' too large to paste here. ' + (many ? 'They are' : 'It is') + ' in ' + getKit + ', in the logos folder. Do not stand in for ' + (many ? 'them' : 'it') + ' with text set in a font.');
        else if (!shown.length) L.push('The logo files are in ' + getKit + '.');
      }
      L.push('');
    }
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  // tokens.json: the same data as values a tool or script can read.
  function kitTokens() {
    function strip(o) { return JSON.parse(JSON.stringify(o)); }
    return strip({
      brand: B.name,
      colors: B.palette.map(function (p) { return { name: p.name, role: p.role || undefined, hex: hexU(p.hex), rgb: rgb(p.hex), cssVar: p.cssVar || undefined }; }),
      scales: list(B.scales).map(function (s) { return { name: s.name, steps: s.steps.map(function (st) { return { step: st[0], hex: hexU(st[1]), cssVar: st[2] || undefined }; }) }; }),
      combinations: list(B.pairs).map(function (p) { return { background: hexU(p[0]), text: hexU(p[1]), contrast: Math.round(ratio(p[0], p[1]) * 100) / 100 }; }),
      neverCombine: list(BR.neverCombine).map(function (p) { return { background: hexU(p[0]), text: hexU(p[1]) }; }),
      gradients: list(B.gradients).map(function (g) { return { name: g.name, from: hexU(g.from), to: hexU(g.to), angle: g.angle == null ? 90 : g.angle }; }),
      uiColors: list(B.uiColors).map(function (u) { return { name: u.name, hex: hexU(u.hex), cssVar: u.cssVar || undefined }; }),
      typography: {
        fonts: [B.font].concat(B.additionalFonts || []).map(function (f) { return { family: f.family, stack: kitStack(f), weights: Object.keys(f.files || {}).map(Number).sort(function (a, b) { return a - b; }) }; }),
        roles: ROLES.map(function (r) { return { name: r.name, use: r.use || undefined, font: kitFont(r), size: r.size, mobileSize: r.mobile || undefined, otherSizes: roleSizes(r).length ? r.sizes : undefined, weight: r.weight, lineHeight: r.leading, tracking: (r.track / 100) + 'em', textTransform: roleCase(r) ? roleCase(r)[1] : undefined, features: r.features || undefined }; }),
      },
      spacing: list(B.spacing).map(function (sp) { return { step: sp[0], px: sp[1] }; }),
      logos: {
        marks: LOGOS.map(function (l) { return { id: l.id, name: l.n, description: l.d || undefined, files: LOGO_COLORS.filter(function (c) { return fits(l, c); }).map(function (c) { return 'logos/' + lname(l, c, 'svg'); }), background: side(l) || undefined, darkVersion: l.inverse || undefined }; }),
        colors: LOGO_COLORS,
        clearSpace: BR.clearSpace || undefined,
        minSize: list(BR.minSize).length ? list(BR.minSize) : undefined,
        misuse: list(BR.misuse).length ? list(BR.misuse) : undefined,
        stickers: stickerMark() && STICKERS.length ? STICKERS.map(function (s) { return { name: s.name, circle: s.circle, art: s.art, file: 'logos/' + stickerFile(s, 'svg') }; }) : undefined,
      },
    });
  }

  // tokens.css: the colors and fonts as CSS variables, and the type roles as classes.
  function kitCss() {
    var vars = [], L = ['/* ' + B.name + ' design tokens. Generated by the brand hub; do not edit by hand. */', ':root {'];
    B.palette.forEach(function (p) { if (p.cssVar) vars.push('  ' + p.cssVar + ': ' + hexU(p.hex) + ';'); });
    list(B.scales).forEach(function (s) { s.steps.forEach(function (st) { if (st[2]) vars.push('  ' + st[2] + ': ' + hexU(st[1]) + ';'); }); });
    list(B.uiColors).forEach(function (u) { if (u.cssVar) vars.push('  ' + u.cssVar + ': ' + hexU(u.hex) + ';'); });
    list(B.gradients).forEach(function (g) { vars.push('  --gradient-' + slug(g.name) + ': linear-gradient(' + (g.angle == null ? 90 : g.angle) + 'deg, ' + hexU(g.from) + ', ' + hexU(g.to) + ');'); });
    vars.push('  --font-brand: ' + kitStack(B.font) + ';');
    (B.additionalFonts || []).forEach(function (f) { vars.push('  --font-' + slug(f.family) + ': ' + kitStack(f) + ';'); });
    list(B.spacing).forEach(function (sp) { vars.push('  --space-' + sp[0] + ': ' + sp[1] + 'px;'); });
    // One declaration per variable name: the first one wins (a palette color over a scale step of the same name).
    var seen = {}; vars.filter(function (d) { var k = d.trim().split(':')[0]; if (seen[k]) return false; seen[k] = 1; return true; }).forEach(function (d) { L.push(d); });
    L.push('}');
    ROLES.forEach(function (r) {
      var cls = '.type-' + (r.id || slug(r.name)), fam = kitFont(r) === B.font.family ? 'var(--font-brand)' : 'var(--font-' + slug(kitFont(r)) + ')';
      L.push('', cls + ' {', '  font-family: ' + fam + ';', '  font-size: ' + r.size + 'px;', '  font-weight: ' + r.weight + ';', '  line-height: ' + r.leading + ';', '  letter-spacing: ' + (r.track / 100) + 'em;');
      if (roleCase(r)) L.push('  text-transform: ' + roleCase(r)[1] + ';');
      if (r.features) L.push('  font-feature-settings: ' + r.features + ';');
      L.push('}');
      if (r.mobile) L.push('@media (max-width: 640px) { ' + cls + ' { font-size: ' + r.mobile + 'px; } }');
    });
    return L.join('\n') + '\n';
  }

  function kitReadme(logoCount, extras) {
    // Describe only the sections this brand's brief has.
    var heads = brief('kit').split('\n').filter(function (l) { return /^## /.test(l); }).map(function (l) { var h = l.slice(3); return h === 'Who ' + B.name + ' is' ? 'who ' + B.name + ' is' : h.toLowerCase(); });
    var L = ['# ' + B.name + ' brand kit', '', 'This folder gives ' + B.name + '\'s brand to an AI tool, so what it writes and designs comes out on brand.', '', '## Files', '',
      '- `brand-brief.md`: ' + (heads.length ? heads.join(', ').replace(/, ([^,]*)$/, ', and $1') : 'the brand') + '. Paste it into the tool\'s instructions.',
      '- `tokens.json`: the colors, scales, combinations, type roles, and logo rules as data.',
      '- `tokens.css`: the same colors and fonts as CSS variables, and the type roles as classes.'];
    if (logoCount) L.push('- `logos/`: each mark in the approved colors it reads right in' + (stickerMark() && STICKERS.length ? ', and the two-color stickers' : '') + ', as SVG (' + logoCount + ' files).');
    if (extras.fonts) L.push('- `fonts/`: the brand\'s font files (' + extras.fonts + ').');
    if (extras.images) L.push('- `images/`: the brand\'s photos and illustrations (' + extras.images + ').');
    if (extras.lockups) L.push('- `lockups/`: wordmark lockups and other logo files in their set colors (' + extras.lockups + ').');
    if (extras.files) L.push('- `files/`: other files from the brand guide, such as templates (' + extras.files + ').');
    L.push('', 'Add to this folder when the brand has them: licensed font files, photos, illustrations, PNG logos, and templates. Text and SVG travel in a paste; everything else has to go as a file.', '', '## How to use it', '');
    KIT_STEPS.forEach(function (st, i) { L.push((i + 1) + '. **' + st[0] + '.** ' + st[1]); });
    L.push('', 'Download a fresh kit from the brand hub whenever the brand changes.');
    return L.join('\n') + '\n';
  }

  // JSZip is one of the hub's own files, loaded the first time the kit is downloaded.
  function loadZip() {
    if (window.JSZip) return Promise.resolve(window.JSZip);
    return new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = 'vendor/jszip.min.js';
      sc.onload = function () { window.JSZip ? res(window.JSZip) : rej(new Error('zip')); }; sc.onerror = function () { rej(new Error('zip')); };
      document.head.append(sc);
    });
  }
  // The brand's own files that go in the kit too: imagery and other files always, font files only when brief.includeFonts
  // says the license allows sharing them. Each is [folder in the zip, path in the hub].
  function kitExtras() {
    var out = [], seen = {};
    function add(folder, f) { if (f && !seen[folder + f]) { seen[folder + f] = 1; out.push([folder, f]); } }
    if (BR.includeFonts) [B.font].concat(B.additionalFonts || []).forEach(function (f) { Object.keys((f && f.files) || {}).forEach(function (w) { add('fonts', f.files[w]); }); });
    list((B.assets || {}).items).concat(list(B.backgrounds)).forEach(function (a) { add('images', a && a.file); });
    list(B.lockups).forEach(function (a) { add('lockups', a && a.file); });
    list(B.files).forEach(function (a) { add('files', a.file); });
    return out;
  }
  function kitZip() {
    return Promise.all([ready.catch(function () { return []; }), loadZip()]).then(function (r) {
      // A kit missing some logos would quietly tell the AI there are fewer marks than there are, so it is not made.
      if (LOGO_FAILED.length) throw new Error('logos');
      var extras = kitExtras();
      return Promise.all(extras.map(function (x) { return fetch(resolveAsset(x[1])).then(function (res) { if (!res.ok) throw new Error(x[1]); return res.blob(); }); })).then(function (blobs) { return [r[1], extras, blobs]; });
    }).then(function (r) {
      var zip = new r[0](), dir = B.slug + '-brand-kit/', logos = kitLogoFiles(), count = {};
      r[1].forEach(function (x, i) { count[x[0]] = (count[x[0]] || 0) + 1; zip.file(dir + x[0] + '/' + fileName(x[1]), r[2][i]); });
      zip.file(dir + 'README.md', kitReadme(logos.length, count));
      zip.file(dir + 'brand-brief.md', brief('kit'));
      zip.file(dir + 'tokens.json', JSON.stringify(kitTokens(), null, 2) + '\n');
      zip.file(dir + 'tokens.css', kitCss());
      logos.forEach(function (f) { zip.file(dir + f.path, f.svg); });
      return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/zip' });
    });
  }
  function downloadKit() { save(KIT_ZIP, kitZip()); }

  // The page: the copy button waits for the logos, so the brief it copies has the marks in it.
  var KIT_COPY = null;
  function kitReady() {
    KIT_COPY = brief('copy');
    $('kitDlNote').textContent = LOGO_FAILED.length ? 'Some logo files did not load, so the kit cannot be made. Reload the page and try again.' : $('kitDlNote').textContent;
    if (LOGO_FAILED.length) $('kitDlNote').hidden = false;
    $('kitOut').textContent = brief('preview');
    $('kitCopy').disabled = false;
  }
  $('kitOut').textContent = brief('preview');
  $('kitCopy').disabled = true;
  $('kitCopy').addEventListener('click', function () { copyText(KIT_COPY || brief('copy'), 'the brand brief'); });
  $('kitDl').addEventListener('click', downloadKit);
  canSave.then(function (ok) {
    SAVE_OK = ok; $('kitDl').hidden = !ok; $('kitDlNote').hidden = ok && !LOGO_FAILED.length;
    if (KIT_COPY) { KIT_COPY = brief('copy'); $('kitOut').textContent = brief('preview'); }
  });

  /* ---------- start ---------- */
  fillWeights(); drawTT();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  // Each logo loads on its own, so one missing file does not take the others with it. LOGO_FAILED lists the ones that did not load.
  var LOGO_FAILED = [];
  var ready = Promise.all((B.logos || []).map(function (L) { return loadLogo(L).catch(function () { LOGO_FAILED.push(L.file); return null; }); })).then(function (list) {
    list = list.filter(Boolean);
    if (LOGO_FAILED.length && !list.length) throw new Error(LOGO_FAILED.join(', '));
    return list;
  });
  // Generated files for the Downloads dialog: an avatar per approved pair, the brand kit, and the messaging copy.
  function saveBrief() { save('brand-brief.md', new Blob([brief('copy')], { type: 'text/markdown' })); }
  var extra = { Avatars: [], Files: [
    { name: 'Brand kit', file: KIT_ZIP, download: downloadKit },
    { name: 'Brand brief', file: 'brand-brief.md', download: function () { ready.then(saveBrief, saveBrief); } },
  ] };
  if (generated) extra.Avatars = AVATAR_PAIRS.map(function (p) {
    var name = nm(p[1]) + ' on ' + nm(p[0]), file = B.slug + '-avatar-' + slug(name) + '.svg';
    return { name: name, file: file, download: function () { if (avatarPairs().indexOf(p) < 0) { toast('The selected avatar mark is not used on this pair. Pick another mark on the Avatars section.'); return; } ready.then(function () { save(file, iconSvg(p)); }, function () { toast('Could not load the logo files.'); }); } };
  });
  var msg = window.mountMessaging && window.mountMessaging({ B: B, $: $, el: el, act: act, copyAct: copyAct, toast: toast, copyText: copyText, save: save });
  if (msg) extra.Files = extra.Files.concat(msg.files); else dropPage('messaging');
  window.mountGuide({ pages: PAGES, copy: copyText, copyAct: copyAct, fit: fit, ready: ready, extra: extra });
  // Big titles shrink until their longest word fits, so a wide title font never breaks a word across lines.
  function fitTitles() {
    // A title can widen to fit a long word, so the width it gets while words may still break is the space it really has.
    document.querySelectorAll('.banner h1, .banner .display, .panel h2').forEach(function (h) {
      h.style.fontSize = ''; var room = h.getBoundingClientRect().width; if (!room) return;
      h.style.overflowWrap = 'normal'; h.style.wordBreak = 'keep-all';
      var r = document.createRange(); r.selectNodeContents(h);
      var need = Math.max.apply(null, [0].concat([].map.call(r.getClientRects(), function (x) { return x.width; })));
      h.style.overflowWrap = ''; h.style.wordBreak = '';
      if (need > room + 1) h.style.fontSize = (parseFloat(getComputedStyle(h).fontSize) * room / need * 0.98) + 'px';
    });
  }
  var fitT; window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(fitTitles, 100); });
  // Brand fonts load after the page, so titles are fitted again each time fonts finish loading.
  if (document.fonts && document.fonts.load) {
    document.fonts.ready.then(fitTitles); document.fonts.addEventListener('loadingdone', fitTitles);
    document.fonts.load(hw + ' 1em "' + HEADF.family + '"').then(function () { requestAnimationFrame(fitTitles); }, function () {});
  } else fitTitles();
  ready.then(function (list) {
    LOGOS = list; drawLogos(); drawStickers(); drawIcons();
    // The mark in the menu and on the cover: the avatar logo, or the first logo.
    var base = byId(IC.logo) || LOGOS[0], mk = markFor(base, B.ui.accent, B.ui.onAccent);
    // A light-background mark with a sticker in the menu's colors shows as that sticker, even when it has an inverse.
    var st = base && !fitsOn(base, B.ui.accent, B.ui.onAccent) && STICKERS.filter(function (s) { return s.circle === B.ui.accent.toUpperCase() && s.art === B.ui.onAccent.toUpperCase(); })[0];
    if (mk) $('brandMark').innerHTML = st ? stickerSvg(stickerMark(), st) : logoSvg(mk, B.ui.onAccent);
    // A sticker is already a whole logo on its own circle, so it fills the tile instead of sitting small inside it.
    $('brandMark').classList.toggle('sticker', !!(mk && st));
    // The browser tab shows the same mark, on its badge.
    if (mk) setFavicon(st ? stickerSvg(stickerMark(), st) : badgeSvg(mk, B.ui.accent, B.ui.onAccent));
    // The cover shows the wordmark on its own, in white. Without one, it shows the brand name as text, with no mark.
    var wm = LOGOS.filter(function (x) { return x.id === 'wordmark'; })[0] || LOGOS.filter(function (x) { return /wordmark/i.test(x.id + ' ' + x.n); })[0];
    var lock = document.querySelector('#p-home .lockup');
    if (lock && wm) {
      lock.innerHTML = logoSvg(wm, '#FFFFFF');
      var svg = lock.querySelector('svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', B.name);
      // Sized by shape: a long one-line wordmark sits at about the height of a line of text, a stacked one grows taller
      // (up to 2.4 lines) so both read at a similar size.
      svg.style.height = Math.min(2.4, Math.max(1.1, 6 / (wm.vb[2] / wm.vb[3]))).toFixed(2) + 'em'; svg.style.width = 'auto'; svg.style.display = 'block';
    } else if ($('coverMark')) $('coverMark').remove();
    if (LOGO_FAILED.length) $('logoGrid').prepend(el('p', 'muted', 'Could not load ' + LOGO_FAILED.join(', ') + '.'));
    kitReady();
  }, function (e) {
    drawStickers();
    if ($('coverMark')) $('coverMark').remove();
    kitReady();
    $('logoGrid').textContent = 'Could not load the logo files (' + (e && e.message) + '). Open the hub through a local server, not as a file. See README.md.';
  });
})();
