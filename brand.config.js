/*
 * Brand config. This is the only file you edit to set the hub up for a new brand.
 * Then replace the files in logos/, fonts/ and assets/ to match. See README.md.
 */
window.BRAND = {
  name: 'Megamind Labs',
  slug: 'megamind-labs', // used in download filenames

  // Colors of the hub page itself: the page, its cards, its text. Buttons and other controls are set in the text color.
  // accent and onAccent color the badge behind the brand mark and a few highlights.
  // For a dark hub, swap them: background '#000000', surface '#111111', text '#FFFFFF', muted '#8899A6'.
  ui: {
    background: '#EFEFF1',
    surface: '#FFFFFF',
    text: '#19191C',
    muted: '#626268',
    accent: '#E3F988',
    onAccent: '#000000',
    // font: 'Family name', // optional: the font for the hub's own text, if not the main font (a body font, say)
  },

  // The guide: the cover, the photo that opens each chapter, and written chapters such as Voice.
  guide: {
    edition: 'Edition 01',
    intro: 'How Megamind Labs looks and sounds, from our logo to the words we use with founders.',
    // Optional photos behind the cover and each chapter opening, keyed by section: home, voice, messaging, logos, colors,
    // type, icons, avatars, assets, ai-kit, or a chapter id. A section without one uses the cover photo; with no photos at all,
    // artwork is drawn from the palette. positions (same keys) are CSS background positions.
    // coverOnly: true keeps the cover photo to the cover; sections without their own photo then get the drawn artwork.
    // Example: images: { home: 'assets/cover.jpg', logos: 'assets/studio.jpg' }, positions: { home: '50% 40%' }
    images: {},
    positions: {},
    // Optional chapters: { id, title, heading, rows }. Each row is a label and its text, with a Copy button.
    // The chapter with id 'voice' opens the guide and can also take principles ([title, detail]), examples
    // ([context, before, after]) and draft: true for guidance that is proposed, not approved. Other chapters follow the assets.
    chapters: [{
      id: 'voice', title: 'Voice', heading: 'Key messages',
      rows: [
        ['Positioning', 'The Product Partner™ for Early-Stage Startups and Founders.'],
        ['Short introduction', 'One Product Partner, embedded on your team.'],
        ['What we do', 'Designing and building curated product experiences.'],
        ['Invitation', 'Tell us where the product is headed and what you need first.']
      ],
      principles: [
        ['Speak to the founder', 'Use “you” and “your team.” Start with the decision the founder needs to make.'],
        ['Make the work concrete', 'Name what we’ll design, build or test. Give the reader a way to picture the result.'],
        ['Invite a conversation', 'Ask one question a founder can answer today. Keep the next step small.']
      ],
      draft: true,
      examples: [
        ['Homepage', 'We deliver innovative digital experiences.', 'We help early-stage teams take a product from the first sketch to launch.'],
        ['Project update', 'The onboarding flow has been optimized.', 'We removed two steps from signup. Next, we’ll test it with five new users.'],
        ['Contact', 'Submit an inquiry for further information.', 'What are you building, and where are you stuck?']
      ]
    }],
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
    // use (optional): when to reach for this font, shown under its specimen. Most useful when a brand has two or more fonts.
    use: 'Everything: headlines, body copy, labels and interface text. Set roles apart by weight, tracking and leading.',
    glyphs: 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz 1 2 3 4 5 6 7 8 9 0',
  },

  // Core palette. `short` is used in labels and filenames. cssVar names the CSS variable in the brand kit's tokens.css.
  palette: [
    { name: 'Pure Black', short: 'Black', role: 'Primary background', hex: '#000000', cssVar: '--black' },
    { name: 'Pure White', short: 'White', role: 'Primary text', hex: '#FFFFFF', cssVar: '--white' },
    { name: 'Lime Cream', short: 'Lime', role: 'Primary accent', hex: '#E3F988', cssVar: '--lime' },
    { name: 'Baby Blue', short: 'Blue', role: 'Secondary accent', hex: '#88B2FD', cssVar: '--baby-blue' },
    { name: 'Cool Steel', short: 'Steel', role: 'Secondary text', hex: '#8899A6', cssVar: '--cool-steel' },
  ],

  // Tint and shade scales. Each step is [label, hex, cssVar]; cssVar is used in the brand kit's tokens.css. Leave the array empty to hide the section.
  scales: [
    { name: 'Lime', steps: [['50', '#FDFFF5', '--lime-50'], ['100', '#FAFEEA', '--lime-100'], ['200', '#F5FDD5', '--lime-200'], ['300', '#F0FCBE', '--lime-300'], ['400', '#E9FAA2', '--lime-400'], ['500', '#E3F988', '--lime-500'], ['600', '#B6C76D', '--lime-600'], ['700', '#889552', '--lime-700'], ['800', '#4F5730', '--lime-800'], ['900', '#292D18', '--lime-900']] },
    { name: 'Blue', steps: [['50', '#F5F9FF', '--blue-50'], ['100', '#EAF1FF', '--blue-100'], ['200', '#D5E4FE', '--blue-200'], ['300', '#BED5FE', '--blue-300'], ['400', '#A2C3FD', '--blue-400'], ['500', '#88B2FD', '--blue-500'], ['600', '#6D8ECA', '--blue-600'], ['700', '#526B98', '--blue-700'], ['800', '#303E59', '--blue-800'], ['900', '#18202E', '--blue-900']] },
    { name: 'Steel', steps: [['50', '#F5F7F8', '--steel-50'], ['100', '#EAEDEF', '--steel-100'], ['200', '#D5DBE0', '--steel-200'], ['300', '#BEC7CE', '--steel-300'], ['400', '#A2AFBA', '--steel-400'], ['500', '#8899A6', '--steel-500'], ['600', '#6D7A85', '--steel-600'], ['700', '#525C64', '--steel-700'], ['800', '#30363A', '--steel-800'], ['900', '#181C1E', '--steel-900']] },
    { name: 'Neutral', steps: [['50', '#FFFFFF', '--neutral-50'], ['100', '#E3E3E3', '--neutral-100'], ['200', '#C6C6C6', '--neutral-200'], ['300', '#AAAAAA', '--neutral-300'], ['400', '#8E8E8E', '--neutral-400'], ['500', '#717171', '--neutral-500'], ['600', '#555555', '--neutral-600'], ['700', '#393939', '--neutral-700'], ['800', '#1C1C1C', '--neutral-800'], ['ink', '#000000', '--ink']] },
  ],

  // Approved [background, foreground] pairs. Also used for the generated avatars.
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

  // Sizes offered for the plain color and gradient images in the Colors section (PNG, in pixels).
  imageSizes: [
    { name: 'Square', use: 'Instagram and LinkedIn posts', width: 1080, height: 1080 },
    { name: 'Portrait', use: 'Instagram portrait post', width: 1080, height: 1350 },
    { name: 'Story', use: 'Instagram and TikTok stories, Reels', width: 1080, height: 1920 },
    { name: 'Landscape', use: 'YouTube thumbnail, slides', width: 1920, height: 1080 },
    { name: 'Banner', use: 'X header', width: 1500, height: 500 },
  ],

  // Logos. Each file must be a single-color SVG with a viewBox; the hub recolors it.
  // background (optional): 'light' for a mark that only reads right on a lighter background, such as a badge whose art is cut
  // out of a filled circle (or 'dark' for the opposite). The hub then offers it only in the colors it suits. A logo can also
  // name its own dark-background version with inverse: logo id (that version has dark: true).
  // stickers (optional, top level): { logo, colors: [[circle, art], ...] } draws that mark on a filled circle in two brand
  // colors, so it works on any background; art is the color the cut-out parts show.
  // pixelGrid (optional): for pixel-art marks, the number of cells across, so PNG sizes land on whole pixels.
  logos: [
    { id: 'combomark', name: 'Combination mark', description: 'Logomark and wordmark together. The default for most uses.', file: 'logos/combomark.svg' },
    { id: 'wordmark', name: 'Wordmark', description: 'The name on its own, for tight horizontal spaces.', file: 'logos/wordmark.svg' },
    { id: 'logomark', name: 'Logomark', description: 'The symbol on its own, for avatars, favicons, and small sizes.', file: 'logos/logomark.svg', pngScale: 0.5, pixelGrid: 18 },
  ],
  defaultLogoColor: '#FFFFFF',
  pngWidths: [2000, 4000, 8000],
  defaultPngWidth: 4000,

  // Avatars, and the brand mark in the menu and on the cover: which logo to place on each color pair, and how much of the tile it fills.
  // Optional elsewhere in this file: hideType: true hides the Typography section; defaultIconColor sets the color the icon set opens in.
  icon: { logo: 'logomark', fill: 0.555, size: 2048 },

  // Type roles. track is letter-spacing in % of the font size; features is a font-feature-settings value.
  // mobile is optional. font (a family name from additionalFonts) is optional; without it a role uses the main font.
  // case (optional): 'upper', 'lower' or 'title', when the guide sets the role in that case.
  // sizes (optional): sizes the guide gives for other formats, as { format: px }, e.g. { 'social posts, 1080px': 64, 'slides, 1920px': 120 }.
  typeRoles: [
    { id: 'mega', name: 'Mega / H1', use: 'One per frame', size: 84, mobile: 64, weight: 600, track: -5, leading: 0.95, features: '"salt", "ss07", "ss02", "cv01"', sample: 'The Product Partner' },
    { id: 'heading', name: 'Heading / H2', use: 'Section openers', size: 52, mobile: 36, weight: 600, track: -3, leading: 1.05, features: '"salt", "ss07", "ss02"', sample: 'Investor ready. Market ready.' },
    { id: 'sub', name: 'Subheading / H3', use: 'Intros, decks', size: 26, mobile: 21, weight: 500, track: -1.5, leading: 1.2, features: '"salt", "ss07", "ss02"', sample: 'One partner from the raise to launch and beyond.' },
    { id: 'body', name: 'Body', use: 'Website copy', size: 17, mobile: 16, weight: 400, track: 0, leading: 1.5, features: '"salt", "ss02"', sample: 'Body text is set in Regular, at around 60 characters a line.' },
    { id: 'label', name: 'Label', use: 'Chips, buttons', size: 14, mobile: 12, weight: 600, track: -1, leading: 1.3, features: '"salt", "ss02"', sample: 'BOOK A CALL' },
  ],

  // More brand fonts, if the brand has them (a sans for body text, say). Type roles pick one with `font`, and
  // the type tester shows a Font picker and the Typography section shows each font. Optional glyphs sets its sample characters. Same shape as font: { family, fallback, files: { weight: url }, weightNames, features, metrics }.
  // A variable font is one file: list it under every weight it covers.
  additionalFonts: [],

  // The icon set in the Icons section: single-color SVG icons with a viewBox, recolored in any palette color like the logos.
  // Put them in icons/. Each item is { file, name }. Leave items empty to hide the Icons section.
  iconSet: {
    // title (optional) renames the section, such as 'Illustrations'; heading (optional) sets the title under its photo.
    pngSize: 1024,
    items: [],
  },

  // Backgrounds (optional): images from the guide that sit behind content, such as gradients and textures, as { name, file }
  // in assets/. They show in the Color section, under the color and gradient images, rather than with the imagery.
  backgrounds: [],

  // Full-color logos (optional): lockups, stickers and other logo files from the guide that come in fixed colors, as
  // { name, file } in assets/. They show in the Logo section, under the logos you can recolor, not with the imagery.
  lockups: [],

  // The Assets section: the brand's own files, such as stock photos, or illustrations. Put them in assets/.
  // title names the section. Each item is { file, name, category, credit }; only file is required.
  // With more than one category, the section shows a filter. Leave items empty to hide the section. JPG, PNG, WebP, and SVG all work.
  assets: {
    title: 'Imagery',
    note: 'Select a photograph to view it at full size, or download the original.',
    items: [], // for example { name: 'Studio', category: 'Places', file: 'assets/studio.jpg' }
  },

  // Messaging: the brand's copy on each channel, for the Messaging section. It reads as a reference: the positioning, mission
  // and boilerplate up top, then each channel's copy with a Copy button.
  // copy is keyed by channel, then field: core (mission, positioning, summary, vision), website (hero, subhead, tagline, about,
  // footer), metadata (title, description, ogtitle, ogdescription), linkedin-company (tagline, about, specialties),
  // linkedin-personal (headline, about, role), instagram (name, bio), x (name, bio). Leave out what you do not have.
  // channels (optional): the channel ids to show, in order. Set messaging: false to hide the section.
  // title (optional): the section's name, such as 'Positioning'. alignment (optional): true or false shows or hides the
  // alignment check, which needs Claude; by default it shows only when the hub is open inside a Claude artifact.
  // edit (optional): true shows the editor instead of the reference, so the copy can be tried out in the browser (edits stay
  // there until "Copy for brand.config.js" is pasted back here). By default it shows only inside a Claude artifact.
  // website (optional): the brand's homepage. In the brand hubs app (app/), the website and metadata copy is checked against
  // the live page once a day, and lines that no longer match are flagged. The static hub cannot read other sites.
  messaging: {
    // website: 'https://example.com',
    // Example copy. Replace it with the brand's own, and add the channels it uses.
    copy: {
      core: {
        mission: "We help early-stage teams take a product from the first sketch to launch.",
        positioning: "Megamind Labs is a product studio for early-stage teams: one partner for the pitch, the brand and the product.",
        summary: "Megamind Labs is a product studio. We work with early-stage teams on pitch decks, branding and product design.",
      },
      website: {
        hero: "From the first sketch to launch",
        subhead: "Pitch decks, branding and product design for early-stage teams.",
        footer: "Megamind Labs, a product studio for early-stage teams.",
      },
      metadata: {
        title: "Megamind Labs - Product studio for early-stage teams",
        description: "Megamind Labs helps early-stage teams take a product from the first sketch to launch, with pitch decks, branding and product design.",
      },
      'linkedin-company': {
        tagline: "A product studio for early-stage teams.",
      },
    },
  },

  // The brand kit, the last section: a brand brief to paste into an AI tool, and a zip with the brief, tokens and logos.
  // Most of it comes from the rest of this file. brief holds what the rest does not, taken from the guide only: leave out
  // anything the guide does not cover, and the brief leaves that line out too.
  //   about: who the brand is, in two or three sentences (without it, messaging.copy.core.summary is used)
  //   carries: one line on what the brand carries (mission, story, proof points)
  //   voice: one sentence on the overall register (the principles and example come from the voice chapter)
  //   fontSource: where the fonts come from. logoMeaning: what the logomark stands for.
  //   clearSpace, minSize, misuse: the logo rules, as text or lists of text. Each misuse item follows "Never".
  //   neverCombine: [[background, text], ...] color pairs the guide forbids.
  //   includeFonts: true puts the font files in the kit's zip. Only when the font license allows sharing them (Inter's does).
  // The zip also carries the imagery (assets.items) and other files (files) the hub offers.
  // logoColors (optional): the colors a logo may be set in, for the Logo section and the kit. Without it, every palette color.
  brief: {
    voice: 'Plain, warm and specific, like a senior partner talking to a founder.',
    fontSource: 'Inter Display is free to use under the SIL Open Font License, from rsms.me/inter.',
    includeFonts: true,
    clearSpace: 'Keep space equal to the height of the logomark on every side.',
    misuse: ['stretch, rotate or outline the logo', 'add shadows, glows or other effects', 'set the logo in more than one color'],
  },

  // Only in the brand kit's tokens, for developers and design tools. Neither shows elsewhere in the hub.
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
