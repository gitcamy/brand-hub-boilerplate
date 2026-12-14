# Setting up the hub from a brand guide

Instructions for an AI coding agent (Claude Code runs them with `/setup-brand`). The person has put their brand guide in `brand-guide/`, and may have given a Figma link. Your job: replace the example brand (Megamind Labs) with theirs, so every page of the hub shows their brand.

Work in this order. Do not invent brand values: everything you write must come from the guide, the Figma file, or files the person gave you. When the guide does not cover something, leave that part empty so its page hides (see "Empty is fine" below), and say so at the end.

## 1. Gather the sources

- `brand-guide/`: the brand guide PDF, plus any logo SVGs, font files, or images the person added.
- A Figma link, if given (in the command's arguments, or in `brand-guide/figma.txt`). With a Figma connector, Figma is the best source for logos (clean SVGs) and exact values.
- If there is no PDF and no Figma link, stop and ask for one.

## 2. Read the guide

Brand guide PDFs are often image-only (text converted to outlines), so text extraction returns nothing. Look at the pages instead:

1. Render the pages. On a Mac, with no install needed:
   ```sh
   swift tools/pdf-pages.swift brand-guide/<guide>.pdf .brand-setup/pages 1000
   ```
   This writes `page-01.jpg`, `page-02.jpg`, ... and `text.txt` (often empty). Elsewhere, use poppler: `pdftoppm -jpeg -r 72 <guide>.pdf .brand-setup/pages/page`.
2. Make contact sheets to find the right pages quickly, then open those pages at full size:
   ```sh
   swift tools/contact-sheet.swift .brand-setup/pages 3 420 .brand-setup/pages/page-*.jpg
   ```
3. Note which pages hold: logos, color palette, color scales, color combinations, gradients or backgrounds, fonts, type styles (sizes, weights, line height, tracking), spacing, icons, photography.

`.brand-setup/` is gitignored. Delete it when you are done.

## 3. Fill in `brand.config.js`

Edit the existing file, keeping its structure and comments. Section by section:

| Key | Where it comes from |
| --- | --- |
| `name`, `slug` | The brand name. `slug` is lowercase with hyphens. |
| `ui` | The hub's own colors, chosen from the palette: `background` the brand's main dark or light background, `surface` a slightly lighter or darker step of it, `text` the main text color, `muted` a secondary text color, `accent` the main accent, `onAccent` the text color that reads on the accent. Check the contrast. |
| `font` | The main typeface: `family`, a sensible `fallback` stack, `files` (one woff2 per weight, see step 5), `weightNames`, `features` (only if the guide names OpenType features, else `'normal'`), `note` (one short sentence from the guide), `glyphs`. Keep `metrics` unless exported text sits visibly wrong. |
| `additionalFonts` | Any other brand typeface (a second family for body text, for example), same shape as `font`. |
| `palette` | Every core color: `name`, `short` (one word), `role` (as the guide says it), `hex` (exact, uppercase), `cssVar` (`--` plus the slug of the name). |
| `scales` | Only if the guide shows tint and shade scales. Each step is `[label, hex, cssVar]`. Read hex values from the guide; if it shows only swatches without values, sample the colors from the page render and say so at the end. |
| `pairs` | The approved `[background, text]` combinations from the guide. Only approved ones, never the misuse examples. |
| `gradients` | Only two-color linear gradients the guide defines. Photographic or mesh backgrounds go in `assets` instead (see step 6). |
| `logos` | See step 4. |
| `defaultLogoColor` | The color the logo usually appears in. |
| `icon.logo` | The `id` of the logomark (the symbol on its own), for the Avatars page. If there is no symbol, use the logo that fits a square best. |
| `typeRoles` | From the type styles table. `size` and `mobile` in px, `weight`, `track` as a percent of the font size (`-0.02em` is `-2`), `leading` as a number, `use` (short), `sample` (a short line in the brand's voice from the guide), `features` only if given. |
| `imageSizes` | Keep the default social sizes unless the guide lists its own. |
| `iconSet`, `assets` | See step 6. |
| `uiColors`, `spacing` | Only if the guide defines them; they appear in DESIGN.md. Otherwise set both to `[]`. |

### Empty is fine

The Icons, Avatars, and Assets pages hide when they have nothing to show, and DESIGN.md skips empty sections. Set a list to `[]` rather than guess.

## 4. Logos

Each logo must be a single-color SVG with a `viewBox`, in `logos/`. The hub removes the fills and recolors it, so remove backgrounds, guide lines, and labels. Get them in this order of preference:

1. SVG files the person put in `brand-guide/`.
2. Figma: find the logo nodes (the guide's wordmark, logomark, and combination mark frames), and export each vector or group as SVG.
3. The PDF, if poppler is installed: `pdftocairo -svg -f <page> -l <page> <guide>.pdf out.svg`, then keep only the logo paths and set the `viewBox` to their bounds.
4. Otherwise ask the person for SVG files. Do not trace a raster image.

List each logo under `logos` with an `id`, `name`, a one-line `description` from the guide, and `file`. Delete the example logos.

## 5. Fonts

Put one `.woff2` per weight in `fonts/`, plus the font's license file, and list them under `font.files`. In this order:

1. Font files the person put in `brand-guide/` (convert to woff2 only if a tool is available; otherwise use them as they are and change the extension in `font.files`).
2. If the typeface is on Google Fonts, download the woff2 files from Google Fonts (request `https://fonts.googleapis.com/css2?family=<Family>:wght@<weights>` with a browser User-Agent to get woff2 URLs, latin subset), and save the OFL license from the family's page on github.com/google/fonts.
3. Otherwise the font is commercial: ask the person for the files. Never download fonts from unofficial sites.

Delete the example Inter Display files and `fonts/Inter-LICENSE.txt` unless the brand uses Inter.

## 6. Icons and assets

- `iconSet.items`: single-color SVG icons from the guide or Figma (an iconography page), in `icons/`. Same rules as logos.
- `assets.items`: images the guide treats as brand assets (photography, illustration, background textures), in `assets/`, with a `name` and a `category`. Export from Figma, or use files the person provided. A crop of a page render is acceptable for a texture or background, never for a logo or icon.
- Only use images the brand owns or is licensed for. If the repo will be public, ask before adding stock photos.

## 7. Check it

1. Run `python3 -m http.server 8000` and open http://localhost:8000.
2. Open every page in the menu. Check the console for errors, that every logo, icon, and font loads, and that the colors and type match the guide.
3. Open the DESIGN.md page and read it through.
4. Delete `.brand-setup/`.

## 8. Report

End with a short summary for the person:

- What you set up, by page.
- What you took from where (guide page numbers, Figma, their files).
- Anything you assumed or sampled from a page render, so they can check it.
- What is missing and how to add it (for example, "send the licensed font files and I'll add them").
