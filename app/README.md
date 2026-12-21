# Brand hubs app

One Cloudflare Worker that serves a hub for every brand, so there is one copy of the hub's code. Change the hub at the
repo root, deploy, and every brand gets the change.

- Each brand has its own link, `/b/<slug>/`, and opens with a code.
- You open `/owner` with your owner code. It lists every brand, and makes the codes you send.
- Brand settings (what `brand.config.js` holds) live in a D1 database. Logos, fonts and images live in an R2 bucket.
- The hub itself is the same `index.html`, `app.js`, `guide.js`, `guide.css` and `messaging.js` as the static
  boilerplate. `scripts/copy-hub.mjs` copies them into `public/hub/` before every run and deploy.

## Codes

There are no accounts. Each brand has two codes:

| Code | Opens |
|---|---|
| View code | The hub, for the brand's team and partners. |
| Edit code | The hub too. Once editing arrives, it will also let people change the brand. |
| Owner code | `/owner`, and every brand. Yours alone. |

- Codes are made on `/owner` and shown once. Only a hash is stored, so a lost code cannot be looked up: make a new one.
- A new code replaces the old one and signs out everyone who used it. Use this when someone should lose access.
- Entering a code keeps that browser signed in to that brand for 30 days. Log out is at the bottom of the hub's menu.
- After 10 wrong codes in 15 minutes, that address has to wait. Codes are 12 characters, so guessing one is not practical.
- A brand can be made public on `/owner`, so its link opens without a code.
- A brand's code page is set in its hub colors and font, with its logo at the top. Those font files are the only brand files
  served before a code is entered. A link to a brand that does not exist shows a plain code page.
- Every page the app makes has the Megamind Labs swirl as its tab icon; inside a hub, the tab shows the brand's own mark.

## Run it on your computer

```bash
cd app
npm install
npm run db:local
npm run dev
```

`npm run dev` needs `app/.dev.vars` with two lines, `SECRET=` (64 random hex characters) and `OWNER_CODE=` (at least
12 letters or digits). It is not committed. Then open http://localhost:8787/owner.

The hub is copied in when `npm run dev` starts, so restart it after changing the hub at the repo root. Local data lives in
`.wrangler/`, keyed to the database id in `wrangler.jsonc`; after you put the real id there (Deploy, step 2), run
`npm run db:local` and import your brands locally again.

## Add or update a brand

Point the import at a brand hub folder, one with `brand.config.js` and its `logos/`, `fonts/`, `icons/` and `assets/`:

```bash
npm run import -- ../../my-brand-hub
```

Add `--remote` to import into the deployed app instead of the local one. Importing a brand again updates its settings
and files and keeps its codes. Files the brand no longer uses stop being served. A new brand starts locked: open `/owner` to make its codes.

The import checks every SVG, because the hub puts logos and icons into the page: an SVG with scripts, event handlers,
animation or links to outside files is refused. Logos and icons must be `.svg` files.

## Deploy

The first time:

1. `npx wrangler login`
2. `npx wrangler d1 create brand-hubs`, then copy the `database_id` it prints into `wrangler.jsonc`.
3. `npx wrangler r2 bucket create brand-hubs-files`
4. `npm run db:remote`
5. Set the two secrets. Wrangler asks for each value, so neither lands in your shell history:
   - `openssl rand -hex 32 | npx wrangler secret put SECRET`
   - `npx wrangler secret put OWNER_CODE`, and type a code of your own, at least 12 letters or digits.
6. `npm run deploy`
7. Import each brand with `--remote`.

After that, every merge to `main` that touches the hub or `app/` deploys on its own (`.github/workflows/deploy.yml`):
it applies any new database migrations, then deploys. It needs two repository secrets in GitHub (Settings, Secrets and
variables, Actions):

- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token from the "Edit Cloudflare Workers" template, with D1 Edit added.
- `CLOUDFLARE_ACCOUNT_ID`: the account id, shown by `npx wrangler whoami`.

To deploy without a merge, run the Deploy workflow from the Actions tab, or `npm run deploy` here. A deploy publishes
the hub's code for every brand; a brand's own settings and files change only when you import it again with `--remote`.

Changing `SECRET` signs everyone out and voids every brand's codes. Changing `OWNER_CODE` signs the owner out.
