# Brand hub

A one-page brand hub you can point at any brand: a cover, voice and messaging, logos, colors, typography with a type tester, icons, avatars, imagery, and a brand kit, each with copy and download buttons. It is plain HTML, CSS, and JavaScript with no build step.

The page reads like a guide: a side menu with search (Cmd/Ctrl K), a full-height cover, and a photo that opens each chapter. A Quick downloads button collects every file in one place.

The repo ships set up for Megamind Labs as the example.

## What's in it

Sections only show when the config has something for them.

| Section | What it does |
| --- | --- |
| Cover | The brand name, an edition line, and a short introduction over a photo (or artwork drawn from the palette). |
| Voice | Key messages with copy buttons, writing principles, and before and after examples. Other written chapters (usage rules, layout) work the same way. |
| Messaging | The brand's positioning, mission and boilerplate, then its voice on each channel (website, LinkedIn, Instagram, X), each line with a copy button, and the vocabulary the channels share. In the hubs app, the website copy is checked against the live site. Site metadata is kept for the editor and the check, but not shown in the reference. Inside a Claude artifact it becomes an editor with an alignment check that scores every channel against the mission. |
| Logos | Every logo in any palette color. Copy or download as SVG or PNG (2000, 4000, or 8000px wide, transparent background). |
| Colors | Palette, scales, approved pairs with contrast ratios, and plain color and gradient images (PNG in social sizes, set by `imageSizes` in the config). Click to copy as HEX or RGB. |
| Typography | Type specimen and a type tester (type any text, start from a type role, change weight, size, and color (and font, if the brand has more than one), then copy as PNG or SVG or download it; tracking and leading come from the role). |
| Icons | The brand's icon set in any palette color. Copy or download as SVG or PNG. |
| Avatars | The logomark on each approved color pair as a circle, rounded square, or square. |
| Assets | The brand's own files (stock photos, illustrations) to view at full size, copy, or download, with an optional category filter. Other files from the guide (a deck, a template) are listed below the gallery. |
| Brand kit | The brand for AI tools: a brand brief to paste into any chat (who the brand is, voice, colors, type, logo rules, and every mark that fits as SVG code), and a zip with the brief, `tokens.json`, `tokens.css`, and every logo in every approved color, with steps for Claude, ChatGPT, and other tools. Built from the same config as the rest of the hub, so it never disagrees with it. Nothing is sent anywhere. |

## Set it up for your brand

You need [Claude Code](https://claude.com/claude-code) and your brand guide as a PDF. A Figma link to the brand file helps too.

1. **Get a copy.** On GitHub, click "Use this template" to make your own repo, then clone it. Or clone this one directly:
   ```sh
   git clone https://github.com/gitcamy/brand-hub-boilerplate.git my-brand-hub
   cd my-brand-hub
   ```
2. **Add your brand guide.** Put the PDF in `brand-guide/`. Add logo SVGs or font files there too if you have them. The folder is gitignored, so the guide stays private.
3. **Run the setup.** Open the folder in Claude Code and run:
   ```
   /setup-brand
   ```
   Add your Figma link to get clean logo SVGs and exact values: `/setup-brand https://www.figma.com/design/...`. Claude reads the guide and fills in the colors, type styles, logos, and fonts, then tells you what it took from where and what is missing. The steps it follows are in [SETUP.md](SETUP.md), so any AI coding tool can run them.
4. **See it applied.** Start a local server and open the hub:
   ```sh
   python3 -m http.server 8000
   ```
   Then go to http://localhost:8000. Check each section against your guide, and ask Claude to fix anything that is off.
5. **Share it.** Commit, then deploy the folder as a static site (Vercel, Netlify, or GitHub Pages). There is nothing to build. To send the hub as a single file instead, see "One portable file" below.

Notes:

- Reading a PDF uses macOS's built-in PDF support (the scripts in `tools/`). On other systems, install poppler first.
- Fonts on Google Fonts are downloaded for you. For a commercial font, add the licensed files to `brand-guide/`.
- Sections with nothing to show (Voice, Icons, Avatars, Assets) hide themselves, so a guide without icons or photography still gives a complete hub. A chapter without a photo of its own opens with the cover photo, and with no photos at all the hub draws artwork from the palette, as the example does.
- If your repo is public, keep licensed stock photos out of it.

## Set it up by hand

Everything brand-specific lives in `brand.config.js` and four folders.

1. Edit `brand.config.js`. It is the only code file you need to touch. It holds the brand name, the hub's own colors, the cover and chapters (`guide`), the channel copy (`messaging`), the palette, scales, pairs, gradients, type roles, the brand kit's brief fields (`brief`), and the token-only values (CSS variable names, UI colors, spacing).
2. Replace the files in `logos/` and list them under `logos` in the config.
3. Put the brand's single-color SVG icons in `icons/` and list them under `iconSet.items`.
4. Put the brand's photos or illustrations in `assets/` and list them under `assets.items`. Name the photo that opens each chapter under `guide.images`.
5. Replace the files in `fonts/` and list them under `font.files`, one file per weight.

The hub loads logos and fonts with `fetch`, so open it through a local server (`python3 -m http.server 8000`), not by double-clicking `index.html`.

### Hub colors

`ui` sets the hub's own look: `background` for the page, `surface` for cards, `text`, and `muted` for secondary text. Buttons and other controls are set in the text color. `accent` and `onAccent` color the badge behind the brand mark and the "after" side of the voice examples. Set the same six colors on the `:root` line in `index.html`, so the page does not flash the example colors while it loads. The example is a light, neutral hub; swap in a dark background and light text for a dark one.

### Messaging

`messaging.copy` holds the copy for each channel, keyed by channel and field (the comment in the config lists them). The section shows it as a reference people copy from. `messaging.channels` picks which channels show, and `messaging: false` hides the section.

`messaging.website` is the brand's homepage. In the brand hubs app (`app/`), the hub reads the live page's title, meta description, Open Graph title and description, and first headline once a day, and flags any that no longer match the guide. LinkedIn, Instagram and X do not allow this, so those bios show as written. The static hub cannot read other sites, so it shows the guide's copy only.

`messaging.edit: true` shows an editor instead, to try new wording in the browser. Edits stay in that browser, so to keep them, press "Copy for brand.config.js" and paste the result over `messaging` in the config. Inside a Claude artifact the editor shows by default, with the alignment check.

The alignment check needs an AI to read the copy:

- On a normal website, "Copy the check prompt" copies the prompt. Paste it into Claude or another assistant, then paste the reply back to see the score, the conflicts, and the suggested fixes.
- Published as a Claude artifact with the `sample`, `db` and `downloads` capabilities, the check runs in place and edits are saved to the page. Everyone who opens the page sees the saved copy, and anyone you let edit the artifact can change it.

### One portable file

```sh
node tools/build.cjs
```

This writes `dist/<slug>/`, a static site with only the files the config uses, and `dist/<slug>.html`, a single file with every font, logo, and image packed inside. Send the single file by email, or publish it as a Claude artifact. It needs Node 18 or later and installs nothing. Photos make the single file large (about 14 MB for the example), so trim `assets.items` if you need it small.

### Logo files

- Each logo must be a single-color SVG with a `viewBox`. The hub strips the fills and recolors it, so multi-color logos will come out flat.
- For pixel-art marks, add `shape-rendering="crispEdges"` to the paths and set `pixelGrid` in the config (the number of cells across). PNG exports then land on whole pixels and stay hard-edged.

### Fonts

- A brand with more than one typeface can list the others under `additionalFonts`. The type tester then shows a Font picker to switch between them.
- Use `.woff2` files, and check the font's license allows web embedding. Exported PNGs and downloaded SVGs carry the font inside them.
- `font.metrics` (ascent and descent as a fraction of the font size) positions exported text. Adjust it if text exported from the type tester sits too high or low for a new typeface.

## Files

```
index.html         page shell and base styles
guide.css          the guide layout: side menu, cover, chapter openings, dialogs, messaging
guide.js           the cover, chapters, menu, search, and Quick downloads, built from the config
messaging.js       the Messaging section: channel copy and the alignment check
app.js             logos, colors, type, icons, avatars, assets, brand kit, driven by the config
vendor/            JSZip, for the brand kit download (MIT or GPLv3)
brand.config.js    everything brand-specific
logos/             single-color SVGs
icons/             single-color SVG icons for the Icons section
assets/            chapter photos, and photos or illustrations for the Assets section
fonts/             one .woff2 per weight, plus the font license
brand-guide/       your brand guide PDF for /setup-brand (gitignored)
SETUP.md           the setup steps /setup-brand follows
tools/             PDF page renderer, contact sheets, check.js (checks the config), build.cjs (portable copies)
app/               the multi-brand app: one Cloudflare Worker serving every brand's hub behind a code (see app/README.md)
dist/              output of tools/build.cjs (gitignored)
.claude/commands/  the /setup-brand command
```

## Notes

- Copying a PNG to the clipboard needs a secure page (https or localhost) and a browser that allows image copying. Download always works.
- SVGs copied from the type tester keep live text, so they need the brand font installed where you paste them. Downloaded SVGs embed the font.
- Inter Display is included under the SIL Open Font License (`fonts/Inter-LICENSE.txt`).
