// The app's own pages: the code page, the owner's list of brands, a new code, and plain messages.
// Each is a complete HTML document with its styles inline (the Worker sends a strict Content-Security-Policy).

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const STYLE = `
:root{--paper:#EFEFF1;--card:#fff;--ink:#19191C;--muted:#626268;--line:#19191C1a;--field:#19191C0d;--bad:#B4232A;color-scheme:light}
*{box-sizing:border-box}
body{margin:0;min-height:100svh;background:var(--paper);color:var(--ink);font:15px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:880px;margin:0 auto;padding:48px 20px}
.narrow{max-width:420px;min-height:100svh;display:flex;flex-direction:column;justify-content:center}
.card{background:var(--card);border-radius:18px;padding:28px}
h1{font-size:28px;line-height:1.1;letter-spacing:-.02em;margin:0 0 6px;font-weight:600}
h2{font-size:17px;margin:0;font-weight:600}
p{margin:0 0 14px}
.muted{color:var(--muted)}
label{display:block;font-weight:500;margin:18px 0 6px}
input[type=text]{width:100%;font:500 18px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.06em;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);text-transform:uppercase}
button,.button{display:inline-flex;align-items:center;justify-content:center;gap:6px;font:inherit;font-weight:500;font-size:14px;padding:9px 14px;border-radius:9px;border:0;background:var(--field);color:var(--ink);cursor:pointer;text-decoration:none;white-space:nowrap}
button:hover,.button:hover{background:#19191C1a}
.primary{background:var(--ink);color:var(--card)}
.primary:hover{background:#3a3a40}
.wide{width:100%;margin-top:14px;padding:12px}
:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.error{color:var(--bad);font-weight:500;margin:12px 0 0}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:24px}
.brands{display:grid;gap:10px}
.brand{background:var(--card);border-radius:14px;padding:18px 20px;display:grid;gap:12px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.row form{margin:0}
.link{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--muted);overflow-wrap:anywhere;flex:1 1 240px}
.tag{font-size:12px;font-weight:500;padding:3px 8px;border-radius:99px;background:var(--field);color:var(--muted)}
.tag.on{background:#2E9E5B22;color:#1D6B3D}
.code{font:600 30px/1.2 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;padding:18px;border-radius:12px;background:var(--field);text-align:center;margin:8px 0 14px;user-select:all}
.note{font-size:13px;color:var(--muted)}
@media (prefers-color-scheme:dark){:root{--paper:#111113;--card:#1C1C1F;--ink:#F2F2F3;--muted:#A0A0A8;--line:#F2F2F31f;--field:#F2F2F314;--bad:#FF7A7F;color-scheme:dark}button:hover,.button:hover{background:#F2F2F326}.primary:hover{background:#d8d8dc}.tag.on{color:#7FD9A2}}
`;

const COPY = `<p id="copied" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></p><script>
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-copy]'); if (!b) return;
  if (!b.dataset.label) b.dataset.label = b.textContent;
  var done = function () {
    clearTimeout(b._t); b.textContent = 'Copied'; document.getElementById('copied').textContent = 'Copied';
    b._t = setTimeout(function () { b.textContent = b.dataset.label; document.getElementById('copied').textContent = ''; }, 1400);
  };
  navigator.clipboard.writeText(b.getAttribute('data-copy')).then(done, function () { window.prompt('Copy this:', b.getAttribute('data-copy')); });
});
</script>`;

// The app's own tab icon, on every page it makes (the code page, the owner's pages): the Megamind Labs swirl on its lime badge.
// A brand's hub shows the brand's own mark instead (app.js sets it).
const SWIRL = 'M226.178 0H113.089v18.848H75.393v18.848H37.696v37.697H18.848V94.24H0v113.09h18.848v37.696h18.848v18.848h18.848v18.848h37.697v18.848h94.24v-18.848h37.697v-18.848h18.848v-37.696h18.848v-94.241h-18.848v-18.848h-18.848V94.241H207.33V75.393h-94.241V94.24H94.241v18.848H75.393v75.392H94.24v18.849h18.848v18.848h56.544V207.33h18.848v-56.545h-37.696v37.696h-37.696v-56.544h18.848v-18.848h56.544v18.848h18.849v18.848h18.848v75.393H207.33v18.848h-18.849v18.848h-94.24v-18.848H75.393v-18.848H56.544V207.33H37.696v-94.241h18.848V75.393h18.849V56.544h37.696V37.696h94.241v18.848h37.696v18.849h18.848V94.24h18.848v37.696h18.848v113.089h-18.848v18.848h-18.848v37.696h-18.848v18.848h-18.824v18.849h37.696v-18.849h18.824V301.57h18.848v-18.848h18.848v-37.696h18.849V113.089h-18.849V75.393H301.57V56.544h-18.848V37.696h-18.848V18.848h-37.696z';
const FAVICON = '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-80 -80 500 500"><rect x="-80" y="-80" width="500" height="500" rx="110" fill="#E3F988"/><path shape-rendering="crispEdges" fill-rule="evenodd" d="' + SWIRL + '"/></svg>') + '">';

function page(title, body, extra = '', head = '') {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title>${FAVICON}<style>${STYLE}</style>${head}</head><body>${body}${extra}</body></html>`;
}

// The brand's look for its code page: its hub colors, its font and its logo. Every value is checked before it goes into
// the page's CSS (see brandLook in index.js), so a brand's settings cannot break out of the style block.
const HEX = /^#[0-9a-f]{6}$/i;
function lum(h) {
  return [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function brandStyle(look) {
  const c = look.colors, css = [];
  if (HEX.test(c.background) && HEX.test(c.surface) && HEX.test(c.text) && HEX.test(c.muted)) {
    const dark = lum(c.background) < 0.2;
    // Declared after the base style, so the brand's colors win over the light and dark defaults.
    css.push(`:root{--paper:${c.background};--card:${c.surface};--ink:${c.text};--muted:${c.muted};--line:color-mix(in srgb,var(--ink) 14%,transparent);--field:color-mix(in srgb,var(--ink) 7%,var(--card));--bad:${dark ? '#FF7A7F' : '#B4232A'};color-scheme:${dark ? 'dark' : 'light'}}`,
      'button:hover,.button:hover{background:color-mix(in srgb,var(--ink) 14%,var(--card))}.primary:hover{background:color-mix(in srgb,var(--ink) 82%,var(--card))}');
  }
  const f = look.font;
  if (f) {
    css.push(...f.faces.map((x) => `@font-face{font-family:"${f.family}";font-weight:${x.weight};font-style:normal;font-display:swap;src:url("${x.file}")}`),
      `body{font-family:"${f.family}",${f.fallback};font-feature-settings:${f.features}}h1{font-weight:${f.headWeight}}`);
  }
  const L = look.logo;
  if (L) css.push(`.logo{display:block;width:${L.width}px;height:${L.height}px;margin:0 0 28px;background:var(--ink);-webkit-mask:url(${L.uri}) left center/contain no-repeat;mask:url(${L.uri}) left center/contain no-repeat}`);
  return css.length ? `<style>${css.join('\n')}</style>` : '';
}

// The code page for a brand, or for the owner's page. With look (a brand that exists), it is set in the brand's colors and
// font, with its logo at the top. A link to a brand that does not exist gets the plain page.
export function codePage({ action, title = 'Brand hub', error = '', look = null }) {
  const logo = look && look.logo ? `<span class="logo" role="img" aria-label="${esc(look.name)}"></span>` : '';
  return page(look ? look.name + ' brand hub' : title, `<main class="narrow">${logo}<form class="card" method="post" action="${esc(action)}">
<h1>${esc(look ? (look.logo ? title : look.name) : title)}</h1>
<p class="muted">Enter the code you were given to open this page.</p>
<label for="code">Code</label>
<input type="text" id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required autofocus
  ${error ? 'aria-invalid="true" aria-describedby="error"' : ''} placeholder="XXXX-XXXX-XXXX">
${error ? `<p class="error" id="error" role="alert">${esc(error)}</p>` : ''}
<button class="primary wide" type="submit">Open</button>
</form></main>`, '', look ? brandStyle(look) : '');
}

export function ownerPage(brands, origin) {
  const list = brands.length ? brands.map((b) => {
    const link = origin + '/b/' + b.slug + '/';
    const status = b.public ? '<span class="tag on">Public, no code needed</span>'
      : b.has_view || b.has_edit ? '<span class="tag">Code needed</span>'
      : '<span class="tag">Locked: make a code to share it</span>';
    const codes = [b.has_view ? 'view code set' : 'no view code', b.has_edit ? 'edit code set' : 'no edit code'].join(', ');
    return `<section class="brand" aria-labelledby="b-${esc(b.slug)}">
<div class="row"><h2 id="b-${esc(b.slug)}">${esc(b.name)}</h2>${status}</div>
<div class="row"><span class="link">${esc(link)}</span><a class="button" href="${esc(link)}">Open</a><button type="button" data-copy="${esc(link)}">Copy link</button></div>
<div class="row">
<form method="post" action="/owner/brands/${esc(b.slug)}/codes"><input type="hidden" name="role" value="view"><button type="submit">New view code</button></form>
<form method="post" action="/owner/brands/${esc(b.slug)}/codes"><input type="hidden" name="role" value="edit"><button type="submit">New edit code</button></form>
<form method="post" action="/owner/brands/${esc(b.slug)}/access"><input type="hidden" name="public" value="${b.public ? '0' : '1'}"><button type="submit">${b.public ? 'Require a code' : 'Make public'}</button></form>
<span class="note">${codes}</span>
</div></section>`;
  }).join('') : '<div class="card"><p>No brands yet.</p><p class="muted">Import one from a brand hub folder: <code>npm run import -- ../path/to/brand-hub</code></p></div>';
  return page('Brand hubs', `<main>
<div class="top"><div><h1>Brand hubs</h1><p class="muted">Share a brand's link with its code. A view code opens the hub; an edit code will also let people change it once editing arrives. A new code replaces the old one and signs out everyone who used it.</p></div>
<form method="post" action="/owner/lock"><button type="submit">Log out</button></form></div>
<div class="brands">${list}</div></main>`, COPY);
}

export function newCodePage({ name, role, code, link }) {
  const message = 'Open ' + link + ' and enter this code: ' + code;
  return page('New code', `<main class="narrow"><div class="card">
<h1>New ${role} code</h1>
<p class="muted">For ${esc(name)}. Send it with the link. This is the only time it is shown; if it is lost, make a new one.</p>
<div class="code" aria-label="Code">${esc(code)}</div>
<p class="link">${esc(link)}</p>
<div class="row"><button class="primary" type="button" data-copy="${esc(message)}">Copy link and code</button><button type="button" data-copy="${esc(code)}">Copy code</button><a class="button" href="/owner">Done</a></div>
<p class="note" style="margin-top:14px">${role === 'view' ? 'Anyone with the old view code has been signed out.' : 'Anyone with the old edit code has been signed out.'}</p>
</div></main>`, COPY);
}

export function messagePage(title, body) {
  return page(title, `<main class="narrow"><div class="card"><h1>${esc(title)}</h1><p class="muted">${esc(body)}</p></div></main>`);
}
