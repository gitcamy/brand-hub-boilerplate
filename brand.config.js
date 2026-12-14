/*
 * Brand config. This is the only file you edit to set the hub up for a new brand.
 * Then replace the files in logos/ and fonts/ to match. See README.md.
 */
window.BRAND = {
  name: 'Megamind Labs',
  slug: 'megamind-labs', // used in download filenames

  // Colors of the hub page itself.
  ui: {
    background: '#000000',
    surface: '#111111',
    text: '#FFFFFF',
    muted: '#8899A6',
    accent: '#E3F988',
    onAccent: '#000000',
    // font: 'Family name', // optional: the font for the hub's own text, if not the main font (a body font, say)
  },

  // The brand typeface. One file per weight, in fonts/.
  font: {
    family: 'Inter Display',
    fallback: 'Inter, system-ui, sans-serif',
    files: {
      400: 'fonts/InterDisplay-Regular.woff2',
      500: 'fonts/InterDisplay-Medium.woff2',
      600: 'fonts/InterDisplay-SemiBold.woff2',
      700: 'fonts/InterDisplay-Bold.woff2',
    },
    weightNames: { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold' },
    features: '"salt", "ss02"', // OpenType features for body text on the hub page, or 'normal'
    // Vertical metrics as a fraction of the font size. Used to place exported text.
    metrics: { ascent: 0.969, descent: 0.242 },
    note: 'One typeface, Inter Display, with stylistic alternates and disambiguation on. Roles differ by weight, tracking, and leading.',
    glyphs: 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz 1 2 3 4 5 6 7 8 9 0',
  },

  // Core palette. `short` is used in labels and filenames. cssVar names the CSS variable in DESIGN.md.
  palette: [
    { name: 'Pure Black', short: 'Black', role: 'Primary background', hex: '#000000', cssVar: '--black' },
    { name: 'Pure White', short: 'White', role: 'Primary text', hex: '#FFFFFF', cssVar: '--white' },
    { name: 'Lime Cream', short: 'Lime', role: 'Primary accent', hex: '#E3F988', cssVar: '--lime' },
    { name: 'Baby Blue', short: 'Blue', role: 'Secondary accent', hex: '#88B2FD', cssVar: '--baby-blue' },
    { name: 'Cool Steel', short: 'Steel', role: 'Secondary text', hex: '#8899A6', cssVar: '--cool-steel' },
  ],

  // Tint and shade scales. Each step is [label, hex, cssVar]; cssVar is used in DESIGN.md. Leave the array empty to hide the section.
  scales: [
    { name: 'Lime', steps: [['50', '#FDFFF5', '--lime-50'], ['100', '#FAFEEA', '--lime-100'], ['200', '#F5FDD5', '--lime-200'], ['300', '#F0FCBE', '--lime-300'], ['400', '#E9FAA2', '--lime-400'], ['500', '#E3F988', '--lime-500'], ['600', '#B6C76D', '--lime-600'], ['700', '#889552', '--lime-700'], ['800', '#4F5730', '--lime-800'], ['900', '#292D18', '--lime-900']] },
    { name: 'Blue', steps: [['50', '#F5F9FF', '--blue-50'], ['100', '#EAF1FF', '--blue-100'], ['200', '#D5E4FE', '--blue-200'], ['300', '#BED5FE', '--blue-300'], ['400', '#A2C3FD', '--blue-400'], ['500', '#88B2FD', '--blue-500'], ['600', '#6D8ECA', '--blue-600'], ['700', '#526B98', '--blue-700'], ['800', '#303E59', '--blue-800'], ['900', '#18202E', '--blue-900']] },
    { name: 'Steel', steps: [['50', '#F5F7F8', '--steel-50'], ['100', '#EAEDEF', '--steel-100'], ['200', '#D5DBE0', '--steel-200'], ['300', '#BEC7CE', '--steel-300'], ['400', '#A2AFBA', '--steel-400'], ['500', '#8899A6', '--steel-500'], ['600', '#6D7A85', '--steel-600'], ['700', '#525C64', '--steel-700'], ['800', '#30363A', '--steel-800'], ['900', '#181C1E', '--steel-900']] },
    { name: 'Neutral', steps: [['50', '#FFFFFF', '--neutral-50'], ['100', '#E3E3E3', '--neutral-100'], ['200', '#C6C6C6', '--neutral-200'], ['300', '#AAAAAA', '--neutral-300'], ['400', '#8E8E8E', '--neutral-400'], ['500', '#717171', '--neutral-500'], ['600', '#555555', '--neutral-600'], ['700', '#393939', '--neutral-700'], ['800', '#1C1C1C', '--neutral-800'], ['ink', '#000000', '--ink']] },
  ],

  // Approved [background, foreground] pairs. Also used for the icons and avatars.
  pairs: [
    ['#000000', '#FFFFFF'], ['#FFFFFF', '#000000'],
    ['#000000', '#E3F988'], ['#E3F988', '#000000'],
    ['#000000', '#88B2FD'], ['#88B2FD', '#000000'],
    ['#000000', '#8899A6'], ['#8899A6', '#000000'],
  ],

  gradients: [
    { name: 'Blue to Lime', from: '#88B2FD', to: '#E3F988', angle: 90 },
    { name: 'Steel to White', from: '#8899A6', to: '#FFFFFF', angle: 90 },
    { name: 'White to Blue', from: '#FFFFFF', to: '#88B2FD', angle: 90 },
    { name: 'Lime to White', from: '#E3F988', to: '#FFFFFF', angle: 90 },
  ],

  // Sizes offered for the plain color and gradient images on the Colors page (PNG, in pixels).
  imageSizes: [
    { name: 'Square', use: 'Instagram and LinkedIn posts', width: 1080, height: 1080 },
    { name: 'Portrait', use: 'Instagram portrait post', width: 1080, height: 1350 },
    { name: 'Story', use: 'Instagram and TikTok stories, Reels', width: 1080, height: 1920 },
    { name: 'Landscape', use: 'YouTube thumbnail, slides', width: 1920, height: 1080 },
    { name: 'Banner', use: 'X header', width: 1500, height: 500 },
  ],

  // Logos. Each file must be a single-color SVG with a viewBox; the hub recolors it.
  // pixelGrid (optional): for pixel-art marks, the number of cells across, so PNG sizes land on whole pixels.
  logos: [
    { id: 'combomark', name: 'Combination mark', description: 'Logomark and wordmark together. The default for most uses.', file: 'logos/combomark.svg' },
    { id: 'wordmark', name: 'Wordmark', description: 'The name on its own, for tight horizontal spaces.', file: 'logos/wordmark.svg' },
    { id: 'logomark', name: 'Logomark', description: 'The symbol on its own, for avatars, favicons, and small sizes.', file: 'logos/logomark.svg', pngScale: 0.5, pixelGrid: 18 },
  ],
  defaultLogoColor: '#FFFFFF',
  pngWidths: [2000, 4000, 8000],
  defaultPngWidth: 4000,

  // Icons and avatars: which logo to place on each color pair, and how much of the tile it fills.
  icon: { logo: 'logomark', fill: 0.555, size: 2048 },

  // Type roles. track is letter-spacing in % of the font size; features is a font-feature-settings value.
  // mobile is optional. font (a family name from additionalFonts) is optional; without it a role uses the main font.
  typeRoles: [
    { id: 'mega', name: 'Mega / H1', use: 'One per frame', size: 84, mobile: 64, weight: 600, track: -5, leading: 0.95, features: '"salt", "ss07", "ss02", "cv01"', sample: 'The Product Partner' },
    { id: 'heading', name: 'Heading / H2', use: 'Section openers', size: 52, mobile: 36, weight: 600, track: -3, leading: 1.05, features: '"salt", "ss07", "ss02"', sample: 'Investor ready. Market ready.' },
    { id: 'sub', name: 'Subheading / H3', use: 'Intros, decks', size: 26, mobile: 21, weight: 500, track: -1.5, leading: 1.2, features: '"salt", "ss07", "ss02"', sample: 'One partner from the raise to launch and beyond.' },
    { id: 'body', name: 'Body', use: 'Website copy', size: 17, mobile: 16, weight: 400, track: 0, leading: 1.5, features: '"salt", "ss02"', sample: 'Body text is set in Regular, at around 60 characters a line.' },
    { id: 'label', name: 'Label', use: 'Chips, buttons', size: 14, mobile: 12, weight: 600, track: -1, leading: 1.3, features: '"salt", "ss02"', sample: 'BOOK A CALL' },
  ],

  // More brand fonts, if the brand has them (a sans for body text, say). Type roles pick one with `font`, and
  // the type tester shows a Font picker and the Typography page shows each font. Optional glyphs sets its sample characters. Same shape as font: { family, fallback, files: { weight: url }, weightNames, features, metrics }.
  // A variable font is one file: list it under every weight it covers.
  additionalFonts: [],

  // The icon set on the Icons tab: single-color SVG icons with a viewBox, recolored in any palette color like the logos.
  // Put them in icons/. Each item is { file, name }. Leave items empty to hide the Icons page.
  iconSet: {
    pngSize: 1024,
    items: [],
  },

  // The Assets tab: the brand's own files, such as stock photos, or illustrations. Put them in assets/.
  // title names the tab's heading. Each item is { file, name, category, credit }; only file is required.
  // With more than one category, the page shows a filter. Leave items empty to hide the Assets page. JPG, PNG, WebP, and SVG all work.
  assets: {
    title: 'Stock images',
    note: 'Approved photos for decks, social posts, and the website.',
    items: [],
  },

  // Used only in the DESIGN.md tab, for developers and design tools. Neither shows elsewhere in the hub.
  // Extra UI colors outside the core palette, for the website or product.
  uiColors: [
    { name: 'Grey', hex: '#999999', cssVar: '--grey' },
    { name: 'Light grey', hex: '#BBBBBB', cssVar: '--light-grey' },
    { name: 'Dark grey', hex: '#222222', cssVar: '--dark-grey' },
    { name: 'Signal red', hex: '#E5484D', cssVar: '--signal-red' },
  ],
  // Spacing scale as [token, px].
  spacing: [[1, 4], [2, 8], [3, 12], [4, 16], [6, 24], [8, 32], [12, 48], [16, 64], [24, 96], [32, 128]],
};
