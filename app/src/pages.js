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

function page(title, body, extra = '') {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${body}${extra}</body></html>`;
}

// The code page for a brand, or for the owner's page. It never names the brand, so a link alone does not reveal it.
export function codePage({ action, title = 'Brand hub', error = '' }) {
  return page(title, `<main class="narrow"><form class="card" method="post" action="${esc(action)}">
<h1>${esc(title)}</h1>
<p class="muted">Enter the code you were given to open this page.</p>
<label for="code">Code</label>
<input type="text" id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required autofocus
  ${error ? 'aria-invalid="true" aria-describedby="error"' : ''} placeholder="XXXX-XXXX-XXXX">
${error ? `<p class="error" id="error" role="alert">${esc(error)}</p>` : ''}
<button class="primary wide" type="submit">Open</button>
</form></main>`);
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
