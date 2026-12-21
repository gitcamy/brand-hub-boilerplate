// The brand hubs app: one Worker that serves every brand's hub behind a code.
//
//   /owner                  the owner's page (unlocked with the OWNER_CODE secret): every brand, its link, and its codes
//   /b/<slug>/              a brand's hub, or the code page until the visitor enters the brand's view or edit code
//   /b/<slug>/<file>        the hub's code (public), the brand's settings and its files (both behind the code)
//   /b/<slug>/live.json     the copy on the brand's homepage (messaging.website), for the Messaging section's drift check
//
// Secrets (set with `wrangler secret put`, or in .dev.vars for local development):
//   SECRET      a long random string that signs sessions and hashes codes. Changing it signs everyone out and voids every code.
//   OWNER_CODE  the code that opens /owner and every brand. At least 12 letters or digits.

import { codePage, ownerPage, newCodePage, messagePage, esc } from './pages.js';

const MONTH = 60 * 60 * 24 * 30;
const WINDOW = 15 * 60, MAX_TRIES = 10; // wrong codes allowed per IP address and brand in each 15 minutes
const SLUG = /^[a-z0-9][a-z0-9_-]{0,62}$/;
const HUB_CODE = new Set(['app.js', 'guide.js', 'guide.css', 'messaging.js', 'vendor/jszip.min.js', 'vendor/JSZip-LICENSE.md']);
const BRAND_FILE = /^(assets|logos|fonts|icons)\/[a-zA-Z0-9_./-]+$/;
const FONT_LICENSE = /^fonts\/[a-zA-Z0-9_.-]*(license|licence|ofl)[a-zA-Z0-9_.-]*$/i;
const enc = new TextEncoder(), dec = new TextDecoder();

export default {
  async fetch(request, env) {
    try {
      if (!env.SECRET || env.SECRET.length < 32) return withHeaders(html(messagePage('Not set up yet', 'Set the SECRET secret (32 characters or more) to turn the app on.'), 503));
      return withHeaders(await route(request, env));
    } catch (e) {
      console.error(e);
      return withHeaders(html(messagePage('Something went wrong', 'Try again in a moment.'), 500));
    }
  },
};

async function route(req, env) {
  const url = new URL(req.url), path = url.pathname, method = req.method;
  // Codes and session cookies only travel over https (plain http is allowed on this computer, for wrangler dev).
  if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) { url.protocol = 'https:'; return Response.redirect(url.toString(), 301); }
  if (method === 'POST' && !sameOrigin(req, url)) return text('Forbidden', 403);
  if (method !== 'GET' && method !== 'HEAD' && method !== 'POST') return text('Method not allowed', 405);

  if (path === '/') return redirect('/owner');
  if (path === '/owner' || path.startsWith('/owner/')) return owner(req, env, url, path.slice('/owner'.length) || '/');

  const m = path.match(/^\/b\/([^/]+)(\/.*)?$/);
  if (m) {
    const slug = m[1], rest = m[2];
    if (!SLUG.test(slug)) return notFound();
    if (rest === undefined) return redirect('/b/' + slug + '/');
    return brand(req, env, url, slug, rest.slice(1));
  }
  if (path === '/favicon.ico') return new Response(null, { status: 204 });
  return notFound();
}

/* ---------- a brand's hub ---------- */

async function brand(req, env, url, slug, rest) {
  const method = req.method, base = '/b/' + slug + '/';

  if (method === 'POST' && rest === 'unlock') {
    const form = await formOf(req);
    if (!form) return text('Bad request', 400);
    const key = 'b:' + slug + ':' + ip(req);
    const b = await getBrand(env, slug);
    if (!(await attempt(env, key))) return html(codePage({ action: base + 'unlock', error: 'Too many tries. Wait 15 minutes, then try again.', look: await brandLook(env, b) }), 429);
    const code = normalize(form.get('code'));
    let role = null;
    if (b && code) {
      const h = await hmac(env, 'code:' + b.id, code);
      if (b.edit_hash && same(h, b.edit_hash)) role = 'edit';
      else if (b.view_hash && same(h, b.view_hash)) role = 'view';
    }
    if (!role) return html(codePage({ action: base + 'unlock', error: 'That code did not work. Check it and try again.', look: await brandLook(env, b) }), 401);
    await refund(env, key);
    const token = await sign(env, { k: 'brand', s: slug, r: role, v: role === 'edit' ? b.edit_rev : b.view_rev, e: now() + MONTH });
    return redirect(base, cookie(url, 'hub_brand', token, base, MONTH));
  }
  if (method === 'POST' && rest === 'lock') return redirect(base, cookie(url, 'hub_brand', '', base, 0));
  if (method === 'POST') return notFound();

  // The hub's code is the same for every brand and holds nothing private.
  if (HUB_CODE.has(rest)) return asset(env, url, '/hub/' + rest, 'public, max-age=300');
  if (rest === 'session.js') return asset(env, url, '/session.js', 'public, max-age=300');

  const b = await getBrand(env, slug);
  const role = b ? await access(env, req, b) : null;
  // The code page is set in the brand's colors, font and logo. A brand that does not exist gets the plain code page.
  if (!role) {
    if (rest === '') return html(codePage({ action: base + 'unlock', look: await brandLook(env, b) }), 401);
    // The code page's font files are the only brand files served before a code is entered.
    if (b && (lookFont(parse(b.config))?.faces || []).some((f) => f.file === rest)) return brandFile(req, env, b, rest);
    return notFound();
  }

  if (rest === '') return hubPage(env, url, b, role);
  if (rest === 'brand.config.js') {
    const config = parse(b.config);
    config.name = config.name || b.name;
    config.slug = b.slug;
    return new Response('window.BRAND = ' + JSON.stringify(config) + ';\n', { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'private, no-store' } });
  }
  if (rest === 'live.json') return liveCopy(env, parse(b.config));
  // Only files the brand's settings point to (and font licenses) are served, so files dropped from a brand stop being reachable.
  if (BRAND_FILE.test(rest) && !rest.includes('..') && (FONT_LICENSE.test(rest) || referenced(parse(b.config)).has(rest))) return brandFile(req, env, b, rest);
  return notFound();
}

async function hubPage(env, url, b, role) {
  const res = await env.ASSETS.fetch(new URL('/hub/index.html', url));
  if (!res.ok) throw new Error('The hub is missing from public/hub/. Run node scripts/copy-hub.mjs');
  let page = await res.text();
  const config = parse(b.config), ui = config.ui || {};
  // The page's first paint uses the brand's colors instead of the example's.
  const vars = { paper: ui.background, card: ui.surface, ink: ui.text, muted: ui.muted, badge: ui.accent, 'badge-text': ui.onAccent };
  for (const [name, value] of Object.entries(vars)) {
    if (typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value)) page = page.replace(new RegExp('--' + name + ':#[0-9a-fA-F]{3,8};'), '--' + name + ':' + value + ';');
  }
  // Functions as replacements, so a "$" in a brand name is kept as it is.
  page = page.replace(/<title>[^<]*<\/title>/, () => '<title>' + esc((config.name || b.name) + ' brand hub') + '</title><meta name="robots" content="noindex">');
  page = page.replace('<script src="app.js"></script>', () => '<script src="app.js"></script><script src="session.js" data-role="' + role + '"></script>');
  return new Response(page, { headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'private, no-store',
    // Only the hub's own script files run: no inline script, no javascript: links, even from a brand's SVGs.
    'content-security-policy': "script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
  } });
}

/* ---------- the code page's look ---------- */

// What the code page shows of a brand: its name, its hub colors (ui), the hub's font and a logo. null for no brand.
async function brandLook(env, b) {
  if (!b) return null;
  const c = parse(b.config), ui = c.ui || {};
  const look = { name: c.name || b.name, colors: { background: ui.background, surface: ui.surface, text: ui.text, muted: ui.muted }, font: lookFont(c), logo: null };
  const L = lookLogo(c);
  if (L) {
    const obj = await env.FILES.get(b.id + '/' + L.file);
    const svg = obj ? await obj.text() : '';
    const vb = (svg.match(/<svg\b[^>]*\sviewBox=["']([^"']+)["']/i) || [])[1];
    const [, , w, h] = String(vb || '').trim().split(/[\s,]+/).map(Number);
    if (w > 0 && h > 0) {
      // Painted in the text color through a mask, so it is recolored like the hub's logos and the SVG never runs as markup.
      // A long wordmark sits at about 34px tall, a square mark at 56px.
      const r = w / h, height = Math.round(Math.min(56, Math.max(28, 240 / r)));
      look.logo = { uri: 'data:image/svg+xml;base64,' + b64(enc.encode(svg)), width: Math.round(Math.min(280, height * r)), height };
    }
  }
  return look;
}
// The font the hub's own text uses (ui.font, or the main font): the weight nearest 400 for text, and the heaviest up to
// 600 for the heading, as the hub picks. Names and file paths are checked, since they go into the page's CSS.
function lookFont(c) {
  const fonts = [c.font].concat(c.additionalFonts || []).filter((f) => f && typeof f === 'object' && f.files);
  const f = fonts.find((x) => x.family === (c.ui || {}).font) || fonts[0];
  if (!f || typeof f.family !== 'string' || !/^[\w .-]{1,60}$/.test(f.family)) return null;
  const ok = Object.keys(f.files).map(Number).filter((w) => w >= 100 && w <= 900 && typeof f.files[w] === 'string' && /^fonts\/[a-zA-Z0-9_.-]+$/.test(f.files[w])).sort((a, b) => a - b);
  if (!ok.length) return null;
  const text = ok.filter((w) => w <= 400).pop() || ok[0], head = ok.filter((w) => w <= 600).pop() || ok[0];
  return {
    family: f.family,
    fallback: typeof f.fallback === 'string' && /^[\w ,"-]{1,120}$/.test(f.fallback) ? f.fallback : 'system-ui,sans-serif',
    features: typeof f.features === 'string' && /^[\w ,"]{1,120}$/.test(f.features) ? f.features : 'normal',
    headWeight: head,
    faces: [...new Set([text, head])].map((w) => ({ weight: w, file: f.files[w] })),
  };
}
// The logo at the top of the code page: the combination mark, or the first logo that reads right in the text color on the
// page's background (a logo with a dark-background version switches to it on a dark page, as in the hub).
function lookLogo(c) {
  const logos = (Array.isArray(c.logos) ? c.logos : []).filter((L) => L && typeof L.file === 'string' && /^logos\/[a-zA-Z0-9_.-]+\.svg$/i.test(L.file));
  const ui = c.ui || {}, bg = ui.background, ink = ui.text;
  if (!HEX6.test(bg || '') || !HEX6.test(ink || '')) return logos[0] || null;
  const byId = (id) => logos.find((L) => L.id === id);
  const side = (L) => (L.background === 'light' || L.background === 'dark' ? L.background : L.dark ? 'dark' : L.inverse && byId(L.inverse) ? 'light' : '');
  const fits = (L) => { const s = side(L); return !s || (s === 'light' ? lum(bg) > lum(ink) : lum(bg) < lum(ink)); };
  const order = [byId('combomark')].concat(logos).filter((L) => L && !L.dark);
  for (const L0 of order) {
    const L = L0.inverse && byId(L0.inverse) && lum(bg) < lum(ink) ? byId(L0.inverse) : L0;
    if (fits(L)) return L;
  }
  return null;
}
const HEX6 = /^#[0-9a-f]{6}$/i;
function lum(h) {
  return [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
}

/* ---------- the live site ---------- */

// What the brand's homepage says right now: its title, description, Open Graph title and description, and first headline.
// The hub compares these with messaging.copy and flags lines that drifted. Read at most once a day per site (failures
// are retried after half an hour), so opening the hub does not hit the site each time.
const LIVE_TTL = 86400, LIVE_RETRY = 1800;
async function liveCopy(env, config) {
  let site = null;
  try { site = new URL((config.messaging || {}).website); } catch {}
  if (!site || !/^https?:$/.test(site.protocol)) return json({ ok: false, error: 'No website is set for this brand.' }, 404);
  const key = new Request('https://live-copy.cache/' + encodeURIComponent(site.href));
  const cache = caches.default, hit = await cache.match(key);
  if (hit) return json(await hit.json());
  const data = await readSite(site.href);
  await cache.put(key, new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=' + (data.ok ? LIVE_TTL : LIVE_RETRY) } }));
  return json(data);
}
async function readSite(href) {
  const out = { ok: false, url: href, checked: new Date().toISOString() };
  let res;
  try {
    res = await fetch(href, { redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { accept: 'text/html', 'user-agent': 'Mozilla/5.0 (compatible; BrandHub/1.0; site copy check)' } });
  } catch { out.error = 'The site did not answer.'; return out; }
  if (!res.ok) { out.error = 'The site answered with ' + res.status + '.'; return out; }
  if (!/html/i.test(res.headers.get('content-type') || '')) { out.error = 'The site did not send a web page.'; return out; }
  // Text chunks come in pieces, so the open element (title or the first h1) collects them until it closes.
  const got = { title: '', hero: '' };
  let into = null, heroSeen = false;
  const meta = { description: 'description', 'og:title': 'ogtitle', 'og:description': 'ogdescription' };
  const rewriter = new HTMLRewriter()
    .on('head title', { element(e) { if (got.title) return; into = 'title'; e.onEndTag(() => { into = null; }); } })
    .on('meta', { element(e) {
      const k = meta[(e.getAttribute('name') || e.getAttribute('property') || '').toLowerCase()];
      if (k && got[k] == null) got[k] = e.getAttribute('content') || '';
    } })
    .on('h1', { element(e) { if (heroSeen) return; heroSeen = true; into = 'hero'; e.onEndTag(() => { into = null; }); } })
    .on('h1 br', { element() { if (into === 'hero') got.hero += ' '; } })
    .on('h1 script, h1 style, h1 svg', { element(e) { if (into === 'hero') { const was = into; into = null; e.onEndTag(() => { into = was; }); } } })
    .onDocument({ text(t) { if (into) got[into] += t.text; } });
  try { await rewriter.transform(res).arrayBuffer(); } catch { out.error = 'The page could not be read.'; return out; }
  for (const k of ['title', 'hero', 'description', 'ogtitle', 'ogdescription']) out[k] = clean(got[k]);
  out.ok = true;
  return out;
}
// Page text as people read it: entities decoded, spacing collapsed, capped so a broken page cannot send a novel.
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201d', ldquo: '\u201c', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', middot: '\u00b7', bull: '\u2022', copy: '\u00a9', reg: '\u00ae', trade: '\u2122' };
function clean(s) {
  if (s == null) return '';
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; }
    return ENTITIES[e.toLowerCase()] ?? m;
  }).replace(/\s+/g, ' ').trim().slice(0, 600);
}

async function brandFile(req, env, b, rest) {
  const obj = await env.FILES.get(b.id + '/' + rest, { onlyIf: req.headers });
  if (!obj) return notFound();
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('cache-control', 'private, max-age=300');
  // An SVG opened on its own cannot run anything.
  headers.set('content-security-policy', "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; sandbox");
  // A failed If-None-Match or If-Modified-Since means "not modified"; a failed If-Match or If-Unmodified-Since is a 412.
  if (!('body' in obj) || !obj.body) return new Response(null, { status: req.headers.has('if-match') || req.headers.has('if-unmodified-since') ? 412 : 304, headers });
  return new Response(req.method === 'HEAD' ? null : obj.body, { headers });
}

// Who is asking: 'owner', 'edit' or 'view' with a code, 'public' for a public brand, or null.
async function access(env, req, b) {
  const c = cookies(req);
  if (await isOwner(env, c)) return 'owner';
  const t = await verify(env, c.hub_brand);
  if (t && t.k === 'brand' && t.s === b.slug) {
    if (t.r === 'edit' && b.edit_hash && t.v === b.edit_rev) return 'edit';
    if (t.r === 'view' && b.view_hash && t.v === b.view_rev) return 'view';
  }
  return b.public ? 'public' : null;
}

/* ---------- the owner's page ---------- */

async function owner(req, env, url, rest) {
  const method = req.method, ownerCode = normalize(env.OWNER_CODE);
  if (ownerCode.length < 12) return html(messagePage('Owner access is off', 'Set the OWNER_CODE secret, at least 12 letters or digits, to open this page.'), 503);

  if (method === 'POST' && rest === '/unlock') {
    const form = await formOf(req);
    if (!form) return text('Bad request', 400);
    const key = 'owner:' + ip(req);
    if (!(await attempt(env, key))) return html(codePage({ action: '/owner/unlock', title: 'Owner', error: 'Too many tries. Wait 15 minutes, then try again.' }), 429);
    const code = normalize(form.get('code'));
    if (!code || !same(await hmac(env, 'owner', code), await hmac(env, 'owner', ownerCode))) {
      return html(codePage({ action: '/owner/unlock', title: 'Owner', error: 'That code did not work. Check it and try again.' }), 401);
    }
    await refund(env, key);
    return redirect('/owner', cookie(url, 'hub_owner', await sign(env, { k: 'owner', v: await ownerVersion(env), e: now() + MONTH }), '/', MONTH));
  }
  if (method === 'POST' && rest === '/lock') return redirect('/owner', cookie(url, 'hub_owner', '', '/', 0));

  if (!(await isOwner(env, cookies(req)))) {
    return method === 'GET' && rest === '/' ? html(codePage({ action: '/owner/unlock', title: 'Owner' }), 401) : redirect('/owner');
  }

  if (method === 'GET' && rest === '/') {
    const { results } = await env.DB.prepare('SELECT slug, name, public, view_hash IS NOT NULL AS has_view, edit_hash IS NOT NULL AS has_edit, updated_at FROM brands ORDER BY name COLLATE NOCASE').all();
    return html(ownerPage(results, url.origin));
  }

  const m = rest.match(/^\/brands\/([^/]+)\/(codes|access)$/);
  if (method === 'POST' && m && SLUG.test(m[1])) {
    const b = await getBrand(env, m[1]);
    if (!b) return notFound();
    const form = await formOf(req);
    if (!form) return text('Bad request', 400);
    if (m[2] === 'access') {
      await env.DB.prepare("UPDATE brands SET public = ?, updated_at = datetime('now') WHERE id = ?").bind(form.get('public') === '1' ? 1 : 0, b.id).run();
      return redirect('/owner');
    }
    const role = form.get('role') === 'edit' ? 'edit' : 'view';
    const code = newCode(), hash = await hmac(env, 'code:' + b.id, normalize(code));
    // A new code replaces the old one, and signs out everyone who used it.
    await env.DB.prepare(`UPDATE brands SET ${role}_hash = ?, ${role}_rev = ${role}_rev + 1, updated_at = datetime('now') WHERE id = ?`).bind(hash, b.id).run();
    return html(newCodePage({ name: b.name, role, code, link: url.origin + '/b/' + b.slug + '/' }));
  }
  return notFound();
}

async function ownerVersion(env) { return (await hmac(env, 'owner-version', normalize(env.OWNER_CODE))).slice(0, 16); }
async function isOwner(env, c) {
  const t = await verify(env, c.hub_owner);
  return !!(t && t.k === 'owner' && normalize(env.OWNER_CODE).length >= 12 && t.v === (await ownerVersion(env)));
}

/* ---------- codes, sessions and limits ---------- */

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L
// 12 characters from 31: about 59 bits, far beyond guessing at 10 tries per 15 minutes.
function newCode() {
  let out = '';
  while (out.length < 12) {
    for (const byte of crypto.getRandomValues(new Uint8Array(24))) if (byte < 248 && out.length < 12) out += ALPHABET[byte % 31];
  }
  return out.slice(0, 4) + '-' + out.slice(4, 8) + '-' + out.slice(8);
}
function normalize(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

async function hmac(env, label, value) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(label + '\n' + value))));
}
function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function sign(env, data) {
  const body = b64url(enc.encode(JSON.stringify(data)));
  return body + '.' + (await hmac(env, 'session', body));
}
async function verify(env, token) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig || !same(sig, await hmac(env, 'session', body))) return null;
  try {
    const data = JSON.parse(dec.decode(unb64url(body)));
    return data && typeof data.e === 'number' && data.e > now() ? data : null;
  } catch { return null; }
}

// Each try is counted before the code is checked, in one statement, so a burst of requests in parallel cannot get past the
// limit. A right code gives its own try back, so people sharing an office address are not locked out by each other.
async function attempt(env, key) {
  const t = now();
  const row = await env.DB.prepare(`INSERT INTO attempts (key, start, count) VALUES (?1, ?2, 1)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN ?2 - start >= ${WINDOW} THEN 1 ELSE count + 1 END,
      start = CASE WHEN ?2 - start >= ${WINDOW} THEN ?2 ELSE start END
    RETURNING count`).bind(key, t).first();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM attempts WHERE start < ?').bind(t - 86400).run();
  return !!row && row.count <= MAX_TRIES;
}
async function refund(env, key) { await env.DB.prepare('UPDATE attempts SET count = MAX(count - 1, 0) WHERE key = ?').bind(key).run(); }
async function formOf(req) { try { return await req.formData(); } catch { return null; } }

/* ---------- helpers ---------- */

// Every file a brand's settings point to: the same list scripts/import.mjs uploads.
function referenced(B) {
  const refs = new Set(), add = (f) => { if (typeof f === 'string') refs.add(f); };
  Object.values((B.guide || {}).images || {}).forEach(add);
  [B.font].concat(B.additionalFonts || []).forEach((f) => Object.values((f && f.files) || {}).forEach(add));
  [B.logos, (B.assets || {}).items, B.backgrounds, B.lockups, (B.iconSet || {}).items, B.avatars, B.files].forEach((list) => (Array.isArray(list) ? list : []).forEach((item) => add(item && item.file)));
  return refs;
}
function getBrand(env, slug) { return env.DB.prepare('SELECT * FROM brands WHERE slug = ?').bind(slug).first(); }
function parse(json) { try { const v = JSON.parse(json || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }
function now() { return Math.floor(Date.now() / 1000); }
function ip(req) { return req.headers.get('cf-connecting-ip') || 'local'; }
function sameOrigin(req, url) {
  const origin = req.headers.get('origin');
  if (origin) return origin === url.origin;
  const referer = req.headers.get('referer');
  return !referer || referer.startsWith(url.origin + '/');
}
function cookies(req) {
  const out = {};
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}
function cookie(url, name, value, path, maxAge) {
  return name + '=' + value + '; Path=' + path + '; Max-Age=' + maxAge + '; HttpOnly; SameSite=Lax' + (url.protocol === 'https:' ? '; Secure' : '');
}
function b64(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s); }
function b64url(bytes) { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64url(s) { const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); }

async function asset(env, url, path, cache) {
  const res = await env.ASSETS.fetch(new URL(path, url));
  if (!res.ok) return notFound();
  const out = new Response(res.body, res);
  out.headers.set('cache-control', cache);
  return out;
}
function html(body, status = 200) {
  return new Response(body, { status, headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    // img-src data: for the tab icon and the brand's logo; font-src 'self' for the brand's font on its code page.
    'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  } });
}
function json(data, status = 200) { return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' } }); }
function text(body, status) { return new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } }); }
function notFound() { return html(messagePage('Not found', 'Check the link and try again.'), 404); }
function redirect(to, setCookie) {
  const headers = { location: to, 'cache-control': 'no-store' };
  if (setCookie) headers['set-cookie'] = setCookie;
  return new Response(null, { status: 303, headers });
}
function withHeaders(res) {
  const out = new Response(res.body, res);
  out.headers.set('x-content-type-options', 'nosniff');
  out.headers.set('referrer-policy', 'same-origin');
  if (!out.headers.has('content-security-policy')) out.headers.set('x-frame-options', 'SAMEORIGIN');
  return out;
}
