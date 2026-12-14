# Brand hub

A one-page brand hub you can point at any brand: logos, colors, typography, a title generator, and avatar icons, each with copy and download buttons. It is plain HTML, CSS, and JavaScript with no build step.

The repo ships set up for Megamind Labs as the example.

## What's in it

Icons, Avatars, and Assets only show when the config has something for them.

| Section | What it does |
| --- | --- |
| Logos | Every logo in any palette color. Copy or download as SVG or PNG (2000, 4000, or 8000px wide, transparent background). |
| Colors | Palette, scales, approved pairs with contrast ratios, and plain color and gradient images (PNG in social sizes, set by `imageSizes` in the config). Click to copy as HEX or RGB. |
| Typography | Type specimen and a type tester (type any text, start from a type role, change weight, size, and color (and font, if the brand has more than one), then copy as PNG or SVG or download it; tracking and leading come from the role). |
| Title generator | Set text in the brand font, then export as PNG (1x to 8x) or SVG. |
| Icons | The brand's icon set in any palette color. Copy or download as SVG or PNG. |
| Avatars | The logomark on each approved color pair as a circle, rounded square, or square. |
| Assets | The brand's own files (stock photos, illustrations) to copy or download, with an optional category filter. |
| DESIGN.md | The technical specs (CSS variables, scales, UI colors, contrast, type styles as CSS, spacing, logo files) as one Markdown file to copy or download, for developers, agencies, and AI coding tools. |

## Run it

The hub loads the logo and font files with `fetch`, so open it through a local server, not by double-clicking `index.html`.

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

To put it online, deploy the folder as a static site (Vercel, Netlify, or GitHub Pages). There is nothing to build.

## Set it up for a new brand

1. Create a new repo from this one (it is a template repo: "Use this template" on GitHub).
2. Edit `brand.config.js`. It is the only code file you need to touch. It holds the brand name, the hub's own colors, the palette, scales, pairs, gradients, type roles, title generator defaults, and the DESIGN.md-only values (CSS variable names, UI colors, spacing).
3. Replace the files in `logos/` and list them under `logos` in the config.
4. Put the brand's single-color SVG icons in `icons/` and list them under `iconSet.items` in the config.
5. Put the brand's stock photos or illustrations in `assets/` and list them under `assets.items` in the config.
6. Replace the files in `fonts/` and list them under `font.files` in the config, one file per weight.

### Logo files

- Each logo must be a single-color SVG with a `viewBox`. The hub strips the fills and recolors it, so multi-color logos will come out flat.
- For pixel-art marks, add `shape-rendering="crispEdges"` to the paths and set `pixelGrid` in the config (the number of cells across). PNG exports then land on whole pixels and stay hard-edged.

### Fonts

- A brand with more than one typeface can list the others under `additionalFonts`. The type tester then shows a Font picker to switch between them.
- Use `.woff2` files, and check the font's license allows web embedding. Exported PNGs and downloaded SVGs carry the font inside them.
- `font.metrics` (ascent and descent as a fraction of the font size) positions exported text. Adjust it if exported titles sit too high or low for a new typeface.

## Files

```
index.html         page shell and styles
app.js             all behavior, driven by the config
brand.config.js    everything brand-specific
logos/             single-color SVGs
icons/             single-color SVG icons for the Icons tab
assets/            stock photos or illustrations for the Assets tab
fonts/             one .woff2 per weight, plus the font license
```

## Notes

- Copying a PNG to the clipboard needs a secure page (https or localhost) and a browser that allows image copying. Download always works.
- Copied SVG titles keep live text, so they need the brand font installed where you paste them. Downloaded SVGs embed the font.
- Inter Display is included under the SIL Open Font License (`fonts/Inter-LICENSE.txt`).
