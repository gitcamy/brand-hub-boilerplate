/* Brand hub: logos, colors, type, title generator, icons. Everything is driven by window.BRAND (brand.config.js). */
(function () {
  var B = window.BRAND;
  var $ = function (i) { return document.getElementById(i); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* ---------- theme, fonts, header ---------- */
  var root = document.documentElement.style;
  root.setProperty('--paper', B.ui.background); root.setProperty('--card', B.ui.surface); root.setProperty('--ink', B.ui.text);
  root.setProperty('--muted', B.ui.muted); root.setProperty('--accent', B.ui.accent); root.setProperty('--on-accent', B.ui.onAccent);
  root.setProperty('--brand-font', '"' + B.font.family + '", ' + B.font.fallback);
  root.setProperty('--brand-features', B.font.features || 'normal');
  var WEIGHTS = Object.keys(B.font.files).map(Number).sort(function (a, b) { return a - b; });
  var WN = B.font.weightNames || {};
  var faces = el('style');
  faces.textContent = WEIGHTS.map(function (w) { return '@font-face{font-family:"' + B.font.family + '";font-weight:' + w + ';font-style:normal;font-display:swap;src:url(' + B.font.files[w] + ')}'; }).join('\n');
  document.head.append(faces);
  document.title = B.name + ' brand hub';
  $('brandName').textContent = B.name + ' brand hub';

  /* ---------- helpers ---------- */
  var SHORT = {};
  B.palette.forEach(function (p) { SHORT[p.hex.toUpperCase()] = p.short || p.name; });
  function nm(h) { return SHORT[h.toUpperCase()] || h; }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  var toastT;
  function toast(m) { var t = $('toast'); t.textContent = m; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 2200); }
  function copyText(t, what) {
    var bad = function () { toast('Copying was blocked by the browser.'); };
    try { navigator.clipboard.writeText(t).then(function () { toast('Copied ' + (what || t)); }, bad); } catch (e) { bad(); }
  }
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function on(h) { return lum(h) > 0.4 ? '#000000' : '#FFFFFF'; }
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
  var claudeDl = null;
  if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { claudeDl = d; }, function () {});
  function save(name, data) {
    Promise.resolve(data).then(function (d) {
      if (claudeDl) return claudeDl.save({ filename: name, data: d });
      var blob = d instanceof Blob ? d : new Blob([d], { type: /\.svg$/.test(name) ? 'image/svg+xml' : 'application/octet-stream' });
      var a = document.createElement('a'), url = URL.createObjectURL(blob);
      a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    }).then(function () { toast('Saved ' + name); }, function (e) { toast(e && e.code === 'declined' ? 'Download cancelled.' : 'Could not save the file.'); });
  }
  function act(label, fn) { var b = el('button', 'act', label); b.type = 'button'; b.addEventListener('click', fn); return b; }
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
  var HEXES = B.palette.map(function (p) { return p.hex; });

  /* ---------- routing ---------- */
  var PAGES = ['logos', 'colors', 'type', 'titles', 'icons', 'avatars', 'assets', 'design'];
  // Pages with nothing to show (no icons, no avatars, no assets) are dropped from the menu.
  function dropPage(p) {
    var i = PAGES.indexOf(p); if (i < 0) return; PAGES.splice(i, 1); $('p-' + p).hidden = true;
    var a = document.querySelector('#main a[href="#' + p + '"]'); if (a) a.hidden = true;
  }
  function route() {
    var h = (location.hash || '#logos').slice(1); if (PAGES.indexOf(h) < 0) h = 'logos';
    PAGES.forEach(function (p) { $('p-' + p).hidden = p !== h; });
    document.querySelectorAll('#main a').forEach(function (a) { if (a.getAttribute('href') === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0);
    if (h === 'type' && typeof fit === 'function') fit();
  }
  window.addEventListener('hashchange', route);

  /* ---------- logos (loaded from the SVG files named in the config) ---------- */
  var LOGOS = [], logoColor = B.defaultLogoColor || HEXES[0], logoPx = B.defaultPngWidth || 4000;
  function loadLogo(L) {
    return fetch(L.file).then(function (r) { if (!r.ok) throw new Error(L.file); return r.text(); }).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'image/svg+xml'), svg = doc.documentElement;
      var vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
      if (vb.length !== 4) throw new Error(L.file + ' needs a viewBox');
      svg.querySelectorAll('[fill]').forEach(function (n) { if (n.getAttribute('fill') !== 'none') n.removeAttribute('fill'); });
      svg.querySelectorAll('[style]').forEach(function (n) { n.style.removeProperty('fill'); });
      var ser = new XMLSerializer(), inner = '';
      svg.childNodes.forEach(function (n) { inner += ser.serializeToString(n); });
      return { id: L.id, n: L.name, d: L.description || '', sr: svg.getAttribute('shape-rendering') || '', vb: vb, inner: inner.replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, ''), pngScale: L.pngScale || 1, grid: L.pixelGrid || 0 };
    });
  }
  function logoSvg(L, c) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + L.vb[2] + '" height="' + L.vb[3] + '" viewBox="' + L.vb.join(' ') + '" fill="' + c + '"' + (L.sr ? ' shape-rendering="' + L.sr + '"' : '') + '>' + L.inner + '</svg>'; }
  function lsize(L) { var pw = logoPx * L.pngScale; if (L.grid) pw = Math.round(pw / L.grid) * L.grid; pw = Math.round(pw); return [pw, Math.round(pw * L.vb[3] / L.vb[2])]; }
  function lname(L, c, ext) { return B.slug + '-' + L.id + '-' + slug(nm(c)) + '.' + ext; }
  function drawLogos() {
    var g = $('logoGrid'); g.textContent = '';
    LOGOS.forEach(function (L) {
      var card = el('div', 'lcard'), prev = el('div', 'lprev');
      prev.style.background = ratio(logoColor, B.ui.background) < 2.5 ? on(logoColor) : B.ui.background; prev.innerHTML = logoSvg(L, logoColor);
      var meta = el('div', 'lmeta'), info = el('div'); info.append(el('b', null, L.n), el('span', null, L.d + ' PNG: ' + lsize(L).join(' x ') + 'px.'));
      var a = el('div', 'acts');
      a.append(act('Copy SVG', function () { copyText(logoSvg(L, logoColor), L.n + ' SVG'); }),
        act('Download SVG', function () { save(lname(L, logoColor, 'svg'), logoSvg(L, logoColor)); }),
        act('Copy PNG', function () { var z = lsize(L); copyPng(svgToPng(logoSvg(L, logoColor), z[0], z[1])); }),
        act('Download PNG', function () { var z = lsize(L); save(lname(L, logoColor, 'png'), svgToPng(logoSvg(L, logoColor), z[0], z[1])); }));
      meta.append(info, a); card.append(prev, meta); g.append(card);
    });
  }
  swatches($('logoColors'), HEXES, logoColor, function (h) { logoColor = h; drawLogos(); });
  (B.pngWidths || [2000, 4000, 8000]).forEach(function (w) { segBtn('logoPx', w, w + 'px'); });
  seg('logoPx', logoPx, function (v) { logoPx = +v; drawLogos(); });

  /* ---------- colors ---------- */
  var copyAs = 'hex';
  function fmt(h) { return copyAs === 'rgb' ? 'rgb(' + rgb(h).join(', ') + ')' : h; }
  seg('copyAs', 'hex', function (v) { copyAs = v; });
  function tile(box, bg, fg, title, sub, fn) { var b = el('button', 'tile'); b.type = 'button'; b.style.background = bg; b.style.color = fg; b.append(el('b', null, title), el('small', null, sub)); b.addEventListener('click', fn); $(box).append(b); }
  B.palette.forEach(function (p) {
    var b = el('button', 'pc'); b.type = 'button'; b.style.background = p.hex; b.style.color = on(p.hex);
    b.append(el('b', null, p.name), el('small', null, p.role || ''), el('code', null, p.hex));
    b.addEventListener('click', function () { copyText(fmt(p.hex)); }); $('pal').append(b);
  });
  $('pal').style.gridTemplateColumns = 'repeat(' + Math.min(B.palette.length, 6) + ',1fr)';
  (B.scales || []).forEach(function (s) {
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
  [['scales', B.scales], ['combos', B.pairs]].forEach(function (x) { if (!x[1] || !x[1].length) $(x[0]).closest('.hsec').hidden = true; });

  /* ---------- type ---------- */
  var ROLES = B.typeRoles || [];
  function role(id) { return ROLES.filter(function (x) { return x.id === id; })[0]; }
  $('spec').textContent = B.font.family; $('glyphs').textContent = B.font.glyphs || '';
  if (ROLES[0]) $('spec').style.fontFeatureSettings = ROLES[0].features || 'normal';
  /* type tester: free text, a type role preset, and font, weight, size, tracking, leading controls */
  // Brand fonts: the main font, then any additionalFonts (loaded here). The Font field only shows when there is more than one.
  var FONTS = [{ name: B.font.family, fallback: B.font.fallback, stack: '"' + B.font.family + '", ' + B.font.fallback, main: true, files: B.font.files, wn: WN, features: B.font.features, metrics: B.font.metrics }]
    .concat((B.additionalFonts || []).map(function (f) { return { name: f.family, fallback: f.fallback || 'sans-serif', stack: '"' + f.family + '", ' + (f.fallback || 'sans-serif'), files: f.files || {}, wn: f.weightNames || {}, features: f.features, metrics: f.metrics }; }));
  FONTS.forEach(function (f, i) {
    if (!f.main) { var st = el('style'); st.textContent = Object.keys(f.files).map(function (w) { return '@font-face{font-family:"' + f.name + '";font-weight:' + w + ';font-style:normal;font-display:swap;src:url(' + f.files[w] + ')}'; }).join('\n'); document.head.append(st); }
    var o = el('option', null, f.name); o.value = i; $('ttFont').append(o);
  });
  if (FONTS.length < 2) $('ttFont').closest('.tf').hidden = true;
  var tr0 = ROLES[0] || { size: 48, weight: WEIGHTS[0], track: 0, leading: 1.2 };
  var TT = { color: (B.title && B.title.color) || B.ui.text, role: tr0.id || '', font: 0, size: tr0.size, weight: tr0.weight, track: tr0.track, lead: tr0.leading, features: tr0.features || B.font.features || 'normal' };
  function roleLabel(r) { return r.name + '  ·  ' + r.size + (r.mobile ? '/' + r.mobile : '') + 'px  ·  ' + (WN[r.weight] ? WN[r.weight] + ' ' : '') + r.weight + '  ·  ' + r.track + '%  ·  ' + r.leading + (r.use ? '  ·  ' + r.use : ''); }
  ROLES.forEach(function (r) { var o = el('option', null, roleLabel(r)); o.value = r.id; $('ttRole').append(o); });
  function weightsFor(f) { return f.main ? WEIGHTS : Object.keys(f.files).map(Number).sort(function (a, b) { return a - b; }); }
  function wname(w) { var n = FONTS[TT.font].wn[w]; return (n ? n + ' ' : '') + w; }
  function fillWeights() {
    var ws = weightsFor(FONTS[TT.font]), box = $('ttWeight'); box.textContent = '';
    if (ws.indexOf(TT.weight) < 0) TT.weight = ws.reduce(function (a, b) { return Math.abs(b - TT.weight) < Math.abs(a - TT.weight) ? b : a; });
    ws.forEach(function (w) { var o = el('option', null, wname(w)); o.value = w; box.append(o); });
    box.value = TT.weight;
  }
  function ttFeat() { var f = FONTS[TT.font]; return f.main ? TT.features : f.features || 'normal'; }
  // Grows the text box to fit its text. Skipped while the Typography tab is hidden (it would measure 0);
  // it runs again when the tab opens and whenever the box changes width.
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
    TT.role = id; TT.size = r.size; TT.track = r.track; TT.lead = r.leading; TT.features = r.features || B.font.features || 'normal'; TT.weight = r.weight;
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

  /* ---------- title generator ---------- */
  var d0 = B.title || {}, r0 = role(d0.role) || ROLES[0] || { id: '', size: 64, weight: WEIGHTS[0], track: 0, leading: 1.1 };
  var T = { text: d0.text || B.name, size: r0.size, weight: r0.weight, track: r0.track, lead: r0.leading, color: d0.color || HEXES[0], bg: d0.background || 'none', align: 'left', scale: 2, alt: true, role: r0.id };
  var fontCache = {};
  function fontB64(url) {
    if (!fontCache[url]) fontCache[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error('font'); return r.arrayBuffer(); }).then(function (buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
    return fontCache[url];
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function feats() { if (!T.alt) return 'normal'; var r = role(T.role); return (r && r.features) || B.font.features || 'normal'; }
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
  function titleSvg(font) {
    return textSvg({ text: T.text, size: T.size, weight: T.weight, track: T.track, lead: T.lead, align: T.align, color: T.color, bg: T.bg, features: feats(), family: B.font.family, fallback: B.font.fallback, metrics: B.font.metrics }, font);
  }
  function tName(ext) { return (slug(T.text).slice(0, 40) || 'title') + '.' + ext; }
  function embedded() { return fontB64(B.font.files[T.weight]).then(function (b) { return titleSvg(b); }); }
  function drawTitle() {
    var o = titleSvg(null); $('tStage').innerHTML = o.svg; $('oSize').textContent = T.size + 'px'; $('oTrack').textContent = T.track + '%'; $('oLead').textContent = T.lead.toFixed(2);
    $('tInfo').textContent = o.w + ' x ' + o.h + 'px artboard. PNG exports at ' + o.w * T.scale + ' x ' + o.h * T.scale + 'px' + (T.bg === 'none' ? ' with a transparent background.' : '.');
  }
  var paintW, paintP;
  function syncCtl() { $('tSize').value = T.size; $('tTrack').value = T.track; $('tLead').value = T.lead; paintW(T.weight); paintP(T.role); }
  function setPreset(id) { var r = role(id); if (!r) return; T.role = id; T.size = r.size; T.weight = r.weight; T.track = r.track; T.lead = r.leading; syncCtl(); drawTitle(); }
  ROLES.forEach(function (r) { segBtn('tPreset', r.id, r.name.split(' /')[0]); });
  WEIGHTS.forEach(function (w) { segBtn('tWeight', w, WN[w] || String(w)); });
  paintP = seg('tPreset', T.role, setPreset);
  paintW = seg('tWeight', T.weight, function (v) { T.weight = +v; drawTitle(); });
  seg('tAlign', T.align, function (v) { T.align = v; drawTitle(); });
  seg('tScale', T.scale, function (v) { T.scale = +v; drawTitle(); });
  swatches($('tColor'), HEXES, T.color, function (h) { T.color = h; drawTitle(); });
  swatches($('tBg'), ['none'].concat(HEXES), T.bg, function (h) { T.bg = h; drawTitle(); });
  $('tText').value = T.text;
  $('tText').addEventListener('input', function () { T.text = this.value; drawTitle(); });
  $('tSize').addEventListener('input', function () { T.size = +this.value; drawTitle(); });
  $('tTrack').addEventListener('input', function () { T.track = +this.value; drawTitle(); });
  $('tLead').addEventListener('input', function () { T.lead = +this.value; drawTitle(); });
  $('tAlt').addEventListener('change', function () { T.alt = this.checked; drawTitle(); });
  function pngBlob() { return embedded().then(function (o) { return svgToPng(o.svg, o.w * T.scale, o.h * T.scale); }); }
  $('tCopySvg').addEventListener('click', function () { copyText(titleSvg(null).svg, 'SVG'); });
  $('tDlSvg').addEventListener('click', function () { save(tName('svg'), embedded().then(function (o) { return o.svg; })); });
  $('tCopyPng').addEventListener('click', function () { copyPng(pngBlob()); });
  $('tDlPng').addEventListener('click', function () { save(tName('png'), pngBlob()); });
  $('tFontNote').textContent = 'Copied SVG keeps the text live, so it needs ' + B.font.family + ' installed wherever you paste it (Figma, for example). Downloaded SVG and PNG carry the font with them.';
  syncCtl(); drawTitle();
  if (document.fonts && document.fonts.load) WEIGHTS.forEach(function (w) { document.fonts.load(w + ' 20px "' + B.font.family + '"').then(drawTitle, function () {}); });

  /* ---------- icons and avatars ---------- */
  var shape = 'circle', IC = B.icon || {}, icPx = IC.size || 2048;
  function iconSvg(p) {
    var L = LOGOS.filter(function (x) { return x.id === IC.logo; })[0] || LOGOS[LOGOS.length - 1]; if (!L) return '';
    var S = 1024, rx = shape === 'circle' ? S / 2 : shape === 'rounded' ? S * 0.18 : 0, f = IC.fill || 0.55;
    var k = S * f / Math.max(L.vb[2], L.vb[3]), tx = (S - L.vb[2] * k) / 2 - L.vb[0] * k, ty = (S - L.vb[3] * k) / 2 - L.vb[1] * k;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '"><rect width="' + S + '" height="' + S + '" rx="' + rx + '" fill="' + p[0] + '"/><g transform="translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + k.toFixed(4) + ')" fill="' + p[1] + '">' + L.inner + '</g></svg>';
  }
  function drawIcons() {
    var g = $('icGrid'); g.textContent = '';
    (B.pairs || []).forEach(function (p) {
      var c = el('div', 'ic'), pv = el('div'); pv.innerHTML = iconSvg(p);
      var label = nm(p[1]) + ' on ' + nm(p[0]), fn = B.slug + '-icon-' + slug(label) + '-' + shape, a = el('div', 'acts');
      a.append(act('Copy SVG', function () { copyText(iconSvg(p), 'icon SVG'); }), act('Copy PNG', function () { copyPng(svgToPng(iconSvg(p), icPx, icPx)); }),
        act('Download SVG', function () { save(fn + '.svg', iconSvg(p)); }), act('Download PNG', function () { save(fn + '.png', svgToPng(iconSvg(p), icPx, icPx)); }));
      c.append(pv, el('small', null, label), a); g.append(c);
    });
  }
  seg('icShape', shape, function (v) { shape = v; drawIcons(); });
  if (!(B.pairs || []).length || !(B.logos || []).length) dropPage('avatars');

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
  function drawAssets() {
    var g = $('asGrid'); g.textContent = '';
    AITEMS.filter(function (a) { return asCat === 'All' || a.category === asCat; }).forEach(function (a) {
      var card = el('div', 'ac'), img = el('img', 'ap' + (isSvg(a.file) ? ' svg' : '')), meta = el('div', 'am'), cap = el('small'), acts = el('div', 'acts');
      img.src = a.file; img.alt = a.name || ''; img.loading = 'lazy'; img.decoding = 'async';
      var dims = el('span');
      img.addEventListener('load', function () { if (!isSvg(a.file)) dims.textContent = img.naturalWidth + ' x ' + img.naturalHeight + 'px'; });
      cap.append(el('b', null, a.name || fileName(a.file)));
      if (a.credit) cap.append(el('span', 'cr', a.credit));
      cap.append(dims);
      if (isSvg(a.file)) acts.append(act('Copy SVG', function () { fetch(a.file).then(function (r) { return r.text(); }).then(function (t) { copyText(t, 'SVG'); }, function () { toast('Could not load the file.'); }); }));
      acts.append(act(isSvg(a.file) ? 'Copy PNG' : 'Copy', function () { copyPng(assetPng(a, img)); }),
        act('Download', function () { save(fileName(a.file), fetch(a.file).then(function (r) { if (!r.ok) throw new Error('file'); return r.blob(); })); }));
      meta.append(cap, acts); card.append(img, meta); g.append(card);
    });
  }
  var CATS = AITEMS.map(function (a) { return a.category; }).filter(function (c, i, all) { return c && all.indexOf(c) === i; });
  if (CATS.length > 1) {
    ['All'].concat(CATS).forEach(function (c) { var b = el('button', 'act', c); b.type = 'button'; b.setAttribute('aria-pressed', String(c === asCat)); b.addEventListener('click', function () { asCat = c; $('asCats').querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x.textContent === c)); }); drawAssets(); }); $('asCats').append(b); });
  } else $('asCats').hidden = true;
  if (!AITEMS.length) dropPage('assets');
  drawAssets();

  /* ---------- DESIGN.md: the technical specs as one Markdown file, built from the config ---------- */
  function designMd() {
    var L = [], pal = B.palette || [], sc = B.scales || [], ui = B.uiColors || [], sp = B.spacing || [];
    function row(cells) { return '| ' + cells.join(' | ') + ' |'; }
    function table(head, rows) { L.push(row(head), row(head.map(function () { return '---'; }))); rows.forEach(function (r) { L.push(row(r)); }); L.push(''); }
    function rgbS(h) { return 'rgb(' + rgb(h).join(', ') + ')'; }
    function v(x) { return x ? '`' + x + '`' : ''; }
    function grade(r) { return r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA large text only' : 'Not for text'; }
    function ff(f) { return '"' + f.family + '", ' + f.fallback; }
    L.push('# ' + B.name + ' design system', '',
      'The technical specs for the ' + B.name + ' brand: colors, type, spacing, and logos. Use these values instead of picking colors or sizes by eye. Generated by the ' + B.name + ' brand hub; do not edit by hand.', '');
    L.push('## Rules', '',
      '- Use only the colors listed here. Use palette colors first; scale steps and UI colors are for interface states and detail.',
      '- Set text only in an approved color pair, and check the contrast column before using a pair for small text.',
      '- Set type with the type styles below. Tracking and leading belong to each style; do not change them.',
      '- Use spacing values from the spacing scale for padding, margins, and gaps.',
      '- Do not redraw, recolor in multiple colors, stretch, or add effects to the logos.', '');
    var vars = [];
    pal.forEach(function (p) { if (p.cssVar) vars.push('  ' + p.cssVar + ': ' + p.hex + ';'); });
    sc.forEach(function (s) { s.steps.forEach(function (st) { if (st[2]) vars.push('  ' + st[2] + ': ' + st[1] + ';'); }); });
    ui.forEach(function (u) { if (u.cssVar) vars.push('  ' + u.cssVar + ': ' + u.hex + ';'); });
    (B.gradients || []).forEach(function (g) { vars.push('  --gradient-' + slug(g.name) + ': linear-gradient(' + (g.angle == null ? 90 : g.angle) + 'deg, ' + g.from + ', ' + g.to + ');'); });
    vars.push('  --font-brand: ' + ff(B.font) + ';');
    sp.forEach(function (s) { vars.push('  --space-' + s[0] + ': ' + s[1] + 'px;'); });
    L.push('## CSS variables', '', 'Paste into the global stylesheet.', '', '```css', ':root {'); L.push.apply(L, vars); L.push('}', '```', '');
    L.push('## Colors', '', '### Palette', '');
    table(['Name', 'Role', 'HEX', 'RGB', 'CSS variable'], pal.map(function (p) { return [p.name, p.role || '', '`' + p.hex + '`', '`' + rgbS(p.hex) + '`', v(p.cssVar)]; }));
    if (sc.length) { L.push('### Scales', '', 'Tints and shades of the brand colors, light (50) to dark.', '');
      sc.forEach(function (s) { L.push('**' + s.name + '**', ''); table(['Step', 'HEX', 'CSS variable'], s.steps.map(function (st) { return [st[0], '`' + st[1] + '`', v(st[2])]; })); }); }
    if (ui.length) { L.push('### UI colors', '', 'Extra colors for the website or product interface. Not part of the core palette.', '');
      table(['Name', 'HEX', 'CSS variable'], ui.map(function (u) { return [u.name, '`' + u.hex + '`', v(u.cssVar)]; })); }
    if ((B.pairs || []).length) { L.push('### Approved color pairs', '', 'The only background and text combinations to use. Contrast is the WCAG ratio.', '');
      table(['Background', 'Text', 'Contrast', 'WCAG'], B.pairs.map(function (p) { var r = ratio(p[0], p[1]); return [nm(p[0]) + ' `' + p[0] + '`', nm(p[1]) + ' `' + p[1] + '`', r.toFixed(1) + ':1', grade(r)]; })); }
    if ((B.gradients || []).length) { L.push('### Gradients', '');
      table(['Name', 'CSS'], B.gradients.map(function (g) { return [g.name, '`linear-gradient(' + (g.angle == null ? 90 : g.angle) + 'deg, ' + g.from + ', ' + g.to + ')`']; })); }
    L.push('## Typography', '', '- Typeface: **' + B.font.family + '**' + (B.font.note ? '. ' + B.font.note : ''),
      '- Font stack: `' + ff(B.font) + '`',
      '- Weights: ' + WEIGHTS.map(function (w) { return (WN[w] ? WN[w] + ' ' : '') + w; }).join(', '),
      '- Files: ' + WEIGHTS.map(function (w) { return '`' + B.font.files[w] + '`'; }).join(', '));
    if (B.font.features && B.font.features !== 'normal') L.push('- OpenType features for body text: `font-feature-settings: ' + B.font.features + ';`');
    (B.additionalFonts || []).forEach(function (f) { L.push('- Also: **' + f.family + '**, stack `' + ff({ family: f.family, fallback: f.fallback || 'sans-serif' }) + '`'); });
    L.push('');
    if (ROLES.length) {
      L.push('### Type styles', '', 'Sizes are web defaults (desktop / mobile). Decks and social scale the size, but weight, tracking, and leading stay the same.', '');
      table(['Style', 'Use', 'Size', 'Weight', 'Tracking', 'Leading'], ROLES.map(function (r) { return [r.name, r.use || '', r.size + 'px' + (r.mobile ? ' / ' + r.mobile + 'px' : ''), (WN[r.weight] ? WN[r.weight] + ' ' : '') + r.weight, r.track + '% (`' + (r.track / 100) + 'em`)', String(r.leading)]; }));
      L.push('```css');
      ROLES.forEach(function (r) {
        L.push('.type-' + (r.id || slug(r.name)) + ' {', '  font-family: var(--font-brand);', '  font-size: ' + r.size + 'px;', '  font-weight: ' + r.weight + ';', '  letter-spacing: ' + (r.track / 100) + 'em;', '  line-height: ' + r.leading + ';');
        if (r.features) L.push('  font-feature-settings: ' + r.features + ';');
        L.push('}');
        if (r.mobile) L.push('@media (max-width: 640px) { .type-' + (r.id || slug(r.name)) + ' { font-size: ' + r.mobile + 'px; } }');
      });
      L.push('```', '');
    }
    if (sp.length) { L.push('## Spacing', '', 'Use these steps for padding, margins, and gaps.', '');
      table(['Token', 'px', 'rem', 'CSS variable'], sp.map(function (s) { return ['space-' + s[0], String(s[1]), String(s[1] / 16), '`--space-' + s[0] + '`']; })); }
    if ((B.logos || []).length) { L.push('## Logos', '', 'Single-color SVGs. Use them in one palette color at a time, on a background from an approved pair.', '');
      table(['Logo', 'When to use', 'File'], B.logos.map(function (l) { return [l.name, l.description || '', '`' + l.file + '`']; })); }
    return L.join('\n');
  }
  var DM = designMd();
  $('dmOut').textContent = DM;
  $('dmCopy').addEventListener('click', function () { copyText(DM, 'DESIGN.md'); });
  $('dmDl').addEventListener('click', function () { save('DESIGN.md', new Blob([DM], { type: 'text/markdown' })); });

  /* ---------- start ---------- */
  fillWeights(); drawTT();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  route();
  Promise.all((B.logos || []).map(loadLogo)).then(function (list) {
    LOGOS = list; drawLogos(); drawIcons();
    var mk = LOGOS.filter(function (x) { return x.id === IC.logo; })[0];
    if (mk) $('brandMark').innerHTML = logoSvg(mk, B.ui.accent);
  }, function (e) {
    $('logoGrid').textContent = 'Could not load the logo files (' + (e && e.message) + '). Open the hub through a local server, not as a file. See README.md.';
  });
})();
