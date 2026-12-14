# Brand hub

A one-page brand hub you can point at any brand: logos, colors, typography with a type tester, icons, avatars, assets, and a DESIGN.md file, each with copy and download buttons. It is plain HTML, CSS, and JavaScript with no build step.

The repo ships set up for Megamind Labs as the example.

## What's in it

Icons, Avatars, and Assets only show when the config has something for them.

| Section | What it does |
| --- | --- |
| Logos | Every logo in any palette color. Copy or download as SVG or PNG (2000, 4000, or 8000px wide, transparent background). |
| Colors | Palette, scales, approved pairs with contrast ratios, and plain color and gradient images (PNG in social sizes, set by `imageSizes` in the config). Click to copy as HEX or RGB. |
| Typography | Type specimen and a type tester (type any text, start from a type role, change weight, size, and color (and font, if the brand has more than one), then copy as PNG or SVG or download it; tracking and leading come from the role). |
| Icons | The brand's icon set in any palette color. Copy or download as SVG or PNG. |
| Avatars | The logomark on each approved color pair as a circle, rounded square, or square. |
| Assets | The brand's own files (stock photos, illustrations) to copy or download, with an optional category filter. |
| DESIGN.md | The technical specs (CSS variables, scales, UI colors, contrast, type styles as CSS, spacing, logo files) as one Markdown file to copy or download, for developers, agencies, and AI coding tools. |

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
   Then go to http://localhost:8000. Check each page against your guide, and ask Claude to fix anything that is off.
5. **Share it.** Commit, then deploy the folder as a static site (Vercel, Netlify, or GitHub Pages). There is nothing to build.

Notes:

- Reading a PDF uses macOS's built-in PDF support (the scripts in `tools/`). On other systems, install poppler first.
- Fonts on Google Fonts are downloaded for you. For a commercial font, add the licensed files to `brand-guide/`.
- Pages with nothing to show (Icons, Avatars, Assets) hide themselves, so a guide without icons or photography still gives a complete hub.
- If your repo is public, keep licensed stock photos out of it.

## Set it up by hand

Everything brand-specific lives in `brand.config.js` and four folders.

1. Edit `brand.config.js`. It is the only code file you need to touch. It holds the brand name, the hub's own colors, the palette, scales, pairs, gradients, type roles, and the DESIGN.md-only values (CSS variable names, UI colors, spacing).
2. Replace the files in `logos/` and list them under `logos` in the config.
3. Put the brand's single-color SVG icons in `icons/` and list them under `iconSet.items`.
4. Put the brand's photos or illustrations in `assets/` and list them under `assets.items`.
5. Replace the files in `fonts/` and list them under `font.files`, one file per weight.

The hub loads logos and fonts with `fetch`, so open it through a local server (`python3 -m http.server 8000`), not by double-clicking `index.html`.

### Logo files

- Each logo must be a single-color SVG with a `viewBox`. The hub strips the fills and recolors it, so multi-color logos will come out flat.
- For pixel-art marks, add `shape-rendering="crispEdges"` to the paths and set `pixelGrid` in the config (the number of cells across). PNG exports then land on whole pixels and stay hard-edged.

### Fonts

- A brand with more than one typeface can list the others under `additionalFonts`. The type tester then shows a Font picker to switch between them.
- Use `.woff2` files, and check the font's license allows web embedding. Exported PNGs and downloaded SVGs carry the font inside them.
- `font.metrics` (ascent and descent as a fraction of the font size) positions exported text. Adjust it if text exported from the type tester sits too high or low for a new typeface.

## Files

```
index.html         page shell and styles
app.js             all behavior, driven by the config
brand.config.js    everything brand-specific
logos/             single-color SVGs
icons/             single-color SVG icons for the Icons tab
assets/            stock photos or illustrations for the Assets tab
fonts/             one .woff2 per weight, plus the font license
brand-guide/       your brand guide PDF for /setup-brand (gitignored)
SETUP.md           the setup steps /setup-brand follows
tools/             PDF page renderer, contact sheets, and check.js (checks the config)
.claude/commands/  the /setup-brand command
```

## Notes

- Copying a PNG to the clipboard needs a secure page (https or localhost) and a browser that allows image copying. Download always works.
- SVGs copied from the type tester keep live text, so they need the brand font installed where you paste them. Downloaded SVGs embed the font.
- Inter Display is included under the SIL Open Font License (`fonts/Inter-LICENSE.txt`).
