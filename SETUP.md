# Setting up the hub from a brand guide

Instructions for an AI coding agent (Claude Code runs them with `/setup-brand`). The person has put their brand guide in `brand-guide/`, and may have given a Figma link. Your job: replace the example brand (Megamind Labs) with theirs, so every page of the hub shows their brand.

Do not invent brand values: everything you write must come from the guide, the Figma file, or files the person gave you. When the guide does not cover something, leave that part empty so its page hides (see "Empty is fine"), and say so at the end. Set up the main brand only; if the guide also covers sub-brands, mention them in your report and add them only if the person asks.

## 1. Gather the sources

- `brand-guide/`: the brand guide PDF, plus any logo SVGs, font files, or images the person added.
- A Figma link, if given (in the command's arguments, or in `brand-guide/figma.txt`).
- If there is neither a PDF nor a Figma link, stop and ask for one.

**With a Figma link, use Figma as the main source** and the PDF to confirm. Figma gives exact hex values, type specs, and clean vector logos; a PDF often gives only pictures of them. See "Figma recipe" below.

## 2. Read the guide

Brand guide PDFs are often image-only (text converted to outlines), so text extraction returns nothing, and large PDFs may be too big to attach. Look at the pages instead:

1. Render the pages. On a Mac, with no install needed:
   ```sh
   swift tools/pdf-pages.swift brand-guide/<guide>.pdf .brand-setup/pages 1000
   ```
   This writes `page-01.jpg`, `page-02.jpg`, ... and `text.txt` (often empty). Elsewhere, use poppler: `pdftoppm -jpeg -r 72 <guide>.pdf .brand-setup/pages/page`.
2. Make contact sheets (written to `.brand-setup/pages/sheet-N.jpg`) to find the right pages quickly, then open those pages at full size:
   ```sh
   swift tools/contact-sheet.swift .brand-setup/pages 3 420 .brand-setup/pages/page-*.jpg
   ```
3. Note which pages hold: logos, color palette, color scales, color combinations, misuse examples, gradients or backgrounds, fonts, type styles, spacing, icons, photography.

`.brand-setup/` is gitignored. Delete it when you are done.

### Figma recipe

With the Figma connector: create a session for the file, then call `get_metadata` on the page from the link. On a big guide the result is large (it may be saved to a file; search it with a script rather than reading it whole). Frame names usually match the guide's sections (Logomark, Wordmark, Colors, Color scale, Type guide), and text node names often hold the exact values (a text named `#7A081B`), so you can read palettes and type specs without looking at images.

- **Logos and icons:** call `download_assets` on the vector or group node (not the whole slide) and save the `svgAssets` file. Exports often include the frame's background rectangle: delete every `<rect>` or path that fills the whole `viewBox`, and any guide lines.
- **Swatches without labels** (scales are often like this): export the swatch nodes and read each `fill`, or sample the page render, and say which you did.
- **Images** (backgrounds, photography): `download_assets` gives the original files. They can be very large; resize them (step 6).

## 3. Fill in `brand.config.js`

Edit the existing file, keeping its structure and comments. Section by section:

| Key | Where it comes from |
| --- | --- |
| `name`, `slug` | The brand name. `slug` is lowercase with hyphens. |
| `ui` | The hub's own colors, chosen from the palette and scales. `background` the brand's main background, `surface` a step lighter or darker for cards, `text` the main text color, `muted` a secondary text color, `accent` the main accent, `onAccent` the text color on the accent. Targets (`tools/check.js` checks them): text 7:1 on background, muted 4.5:1 on background, onAccent 4.5:1 on accent. `font`: if the main font is a display face, set this to the body font's family so the hub's small text is readable. |
| `font` | The main typeface (the one the logo and headings use): `family`, a `fallback` stack, `files` (step 5), `weightNames`, `features` (only if the guide names OpenType features, else `'normal'`), `metrics` (step 5), `note` (one short sentence from the guide), `glyphs`. |
| `additionalFonts` | Every other brand typeface (a body font, for example), same shape as `font`. |
| `palette` | Every core color: `name`, `short` (one word), `role` (as the guide says it), `hex` (exact, uppercase), `cssVar` (`--` plus the slug of the name). |
| `scales` | Only if the guide shows tint and shade scales. Each step is `[label, hex, cssVar]`. Give each step its own variable name (`--neutral-900`, not `--ink`) so it does not clash with the palette. |
| `pairs` | The approved `[background, text]` combinations. Only approved ones, never the misuse examples. |
| `gradients` | Only two-color linear gradients the guide defines. Photographic or mesh backgrounds go in `assets` instead. |
| `logos` | Step 4. |
| `defaultLogoColor` | The color the logo usually appears in. |
| `icon` | For the Avatars page. `logo`: the `id` of the logomark (the symbol on its own), or the logo that fits a square best. `fill`: how much of the tile the mark fills (0 to 1); use the guide's app-icon or avatar examples if it has them, else keep 0.55. |
| `typeRoles` | From the type styles table. `size` in px. `mobile` only if the guide gives a mobile size. `weight`. `track` as a percent of the font size (`-0.02em` is `-2`). `leading` as a number. `font`: the family name, for roles not in the main font. `use` (short; put rules the hub cannot show here, such as "uppercase"). `sample`: a short line in the brand's voice from the guide. `features` only if given. Two values like "16 / 13 px" can mean desktop/mobile or two different uses; if the guide does not say, use the first as `size` and mention it in your report. |
| `imageSizes` | Keep the default social sizes unless the guide lists its own. |
| `iconSet`, `assets` | Step 6. |
| `uiColors`, `spacing` | Only if the guide defines them; they appear in DESIGN.md. Otherwise set both to `[]`. |

Also update `index.html`: its `:root` line sets `--paper`, `--card`, `--ink`, `--muted`, `--accent`, `--on-accent` before the script runs. Set them to the `ui` colors so the page does not flash the example colors. And change the line in `README.md` that says the repo ships set up for Megamind Labs.

### Empty is fine

The Icons, Avatars, and Assets pages hide when they have nothing to show, and DESIGN.md skips empty sections. Set a list to `[]` rather than guess.

## 4. Logos

Each logo must be a single-color SVG with a `viewBox`, in `logos/`. The hub removes the fills and recolors every shape, so a leftover background rectangle turns the logo into a solid block. Remove backgrounds, guide lines, and labels. Get logos in this order of preference:

1. SVG files the person put in `brand-guide/`.
2. Figma (see the recipe): the guide's wordmark, logomark, and combination mark.
3. The PDF, if poppler is installed: `pdftocairo -svg -f <page> -l <page> <guide>.pdf out.svg`, then keep only the logo paths and set the `viewBox` to their bounds.
4. Otherwise ask the person for SVG files. Do not trace a raster image.

List each logo under `logos` with an `id`, `name`, a one-line `description` from the guide (its minimum size, for example), and `file`. `pngScale` and `pixelGrid` are only for pixel-art marks; leave them out otherwise. Delete the example logos.

## 5. Fonts

Put the font files in `fonts/`, plus each font's license file, and list them under `files` by weight. In this order:

1. Font files the person put in `brand-guide/`. Use woff2 if you can convert; otherwise use them as they are.
2. If the typeface is on Google Fonts, download it from Google Fonts: request `https://fonts.googleapis.com/css2?family=<Family>:wght@<weights>` with a browser User-Agent to get the woff2 URLs (latin subset), and save the OFL license from the family's folder on github.com/google/fonts. Google often serves one variable file for all weights: list that same file under every weight it covers.
3. Otherwise the font is commercial: ask the person for the files. Never download fonts from unofficial sites.

Set `metrics` from the font file: `ascent` is hhea ascender / unitsPerEm and `descent` is -hhea descender / unitsPerEm. With Python and fontTools:

```sh
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('fonts/<file>.woff2'); h=f['hhea']; u=f['head'].unitsPerEm; print(round(h.ascent/u,3), round(-h.descent/u,3))"
```

The hub loads upright fonts only. If the guide uses an italic, mention it in your report.

Delete the example Inter Display files and `fonts/Inter-LICENSE.txt` unless the brand uses Inter.

## 6. Icons and assets

- `iconSet.items`: single-color SVG icons from the guide or Figma (an iconography page), in `icons/`. Same rules as logos.
- `assets.items`: images the guide treats as brand assets (photography, illustration, background textures), in `assets/`, with a `name` and a `category`. Resize photos and textures to at most 2400px on the long side and save them as JPG (quality about 85) or WebP, under about 1 MB each. A crop of a page render is acceptable for a texture, never for a logo or icon.
- Only use images the brand owns or is licensed for. If the repo will be public, ask before adding stock photos.

## 7. Check it

1. Run `node tools/check.js` and fix every problem it lists. Read its notes too.
2. Run `python3 -m http.server 8000` and open http://localhost:8000. If you have a browser, open every page in the menu, check the console for errors, and check that logos, icons, and fonts load and the colors and type match the guide. Without a browser, fetch every file the config references with curl and confirm each returns 200.
3. Read the DESIGN.md page (or the generated text) through.
4. Delete `.brand-setup/`.

## 8. Report

End with a short summary for the person:

- What you set up, by page.
- What you took from where (guide page numbers, Figma frames, their files).
- Anything you assumed or sampled from a page render, so they can check it.
- What is missing and how to add it (for example, "send the licensed font files and I'll add them").
