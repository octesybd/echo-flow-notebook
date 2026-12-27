import type {
  BuiltInColorKey,
  CustomColorScheme,
  NoteColorKey,
  NoteFontKey,
} from "../types";

export interface ResolvedPalette {
  key: NoteColorKey;
  label: string;
  suggestedTag: string;
  swatch: string;
  lightBg: string;
  lightBorder: string;
  lightText: string;
  lightMuted: string;
  darkBg: string;
  darkBorder: string;
  darkText: string;
  darkMuted: string;
  stackLayer1Dark: string;
  stackLayer2Dark: string;
  stackLayer1Light: string;
  stackLayer2Light: string;
}

export const BUILT_IN_PALETTES: Record<BuiltInColorKey, ResolvedPalette> = {
  amber: {
    key: "amber",
    label: "Amber Ochre",
    suggestedTag: "Ideas",
    swatch: "#E5A235",
    lightBg: "#FBF1DA",
    lightBorder: "#E9D2A0",
    lightText: "#2A1F0B",
    lightMuted: "#725A2A",
    darkBg: "#261E11",
    darkBorder: "#47371B",
    darkText: "#F8ECD4",
    darkMuted: "#C5AA74",
    stackLayer1Dark: "#1E170D",
    stackLayer2Dark: "#17120A",
    stackLayer1Light: "#F3E3BE",
    stackLayer2Light: "#E9D3A1",
  },
  sage: {
    key: "sage",
    label: "Sage Botanical",
    suggestedTag: "Journal",
    swatch: "#5EA37A",
    lightBg: "#E4F1E8",
    lightBorder: "#B9D9C4",
    lightText: "#11261A",
    lightMuted: "#3E654E",
    darkBg: "#122119",
    darkBorder: "#244132",
    darkText: "#DFF2E6",
    darkMuted: "#86B89A",
    stackLayer1Dark: "#0E1B14",
    stackLayer2Dark: "#0A140F",
    stackLayer1Light: "#D2E7D9",
    stackLayer2Light: "#BDDAC6",
  },
  cobalt: {
    key: "cobalt",
    label: "Cobalt Slate",
    suggestedTag: "Work",
    swatch: "#4F86E8",
    lightBg: "#E2ECFC",
    lightBorder: "#B8CEF5",
    lightText: "#10203C",
    lightMuted: "#3B5887",
    darkBg: "#121C2E",
    darkBorder: "#25395C",
    darkText: "#DFEAFC",
    darkMuted: "#88A9DF",
    stackLayer1Dark: "#0E1625",
    stackLayer2Dark: "#0B111D",
    stackLayer1Light: "#CFE0FA",
    stackLayer2Light: "#B8D0F6",
  },
  rose: {
    key: "rose",
    label: "Rose Terracotta",
    suggestedTag: "Writing",
    swatch: "#D96B78",
    lightBg: "#FBE7E9",
    lightBorder: "#ECC0C6",
    lightText: "#311217",
    lightMuted: "#7B424B",
    darkBg: "#291519",
    darkBorder: "#4E262E",
    darkText: "#FBE3E6",
    darkMuted: "#D2929C",
    stackLayer1Dark: "#211114",
    stackLayer2Dark: "#190D10",
    stackLayer1Light: "#F5D3D7",
    stackLayer2Light: "#ECBEC4",
  },
  violet: {
    key: "violet",
    label: "Violet Dusk",
    suggestedTag: "Research",
    swatch: "#9B7CE3",
    lightBg: "#EFE9FB",
    lightBorder: "#D2C2F4",
    lightText: "#201538",
    lightMuted: "#5B4886",
    darkBg: "#1D172B",
    darkBorder: "#372B54",
    darkText: "#ECE5FC",
    darkMuted: "#A996D8",
    stackLayer1Dark: "#171223",
    stackLayer2Dark: "#120E1B",
    stackLayer1Light: "#E1D6F7",
    stackLayer2Light: "#D0C0F2",
  },
  teal: {
    key: "teal",
    label: "Teal Lagoon",
    suggestedTag: "Meetings",
    swatch: "#3CAEA3",
    lightBg: "#E0F2F1",
    lightBorder: "#B2DAD7",
    lightText: "#0E2726",
    lightMuted: "#386865",
    darkBg: "#102222",
    darkBorder: "#214443",
    darkText: "#DCF3F2",
    darkMuted: "#7DBAB6",
    stackLayer1Dark: "#0C1B1B",
    stackLayer2Dark: "#091414",
    stackLayer1Light: "#CDE9E7",
    stackLayer2Light: "#B6DCD9",
  },
  sand: {
    key: "sand",
    label: "Warm Linen",
    suggestedTag: "Daily",
    swatch: "#C9A882",
    lightBg: "#F5EFE6",
    lightBorder: "#DED1BE",
    lightText: "#261E16",
    lightMuted: "#6A5B4B",
    darkBg: "#211D18",
    darkBorder: "#3D352B",
    darkText: "#F2ECE4",
    darkMuted: "#B8A996",
    stackLayer1Dark: "#1A1713",
    stackLayer2Dark: "#14110E",
    stackLayer1Light: "#EAE0D2",
    stackLayer2Light: "#DDD0BD",
  },
  graphite: {
    key: "graphite",
    label: "Graphite Vault",
    suggestedTag: "Private",
    swatch: "#7B8494",
    lightBg: "#EAECEF",
    lightBorder: "#CBD0D8",
    lightText: "#14171D",
    lightMuted: "#525A68",
    darkBg: "#171A20",
    darkBorder: "#2E3440",
    darkText: "#EBEEF3",
    darkMuted: "#98A1B2",
    stackLayer1Dark: "#12151A",
    stackLayer2Dark: "#0E1014",
    stackLayer1Light: "#DCE0E6",
    stackLayer2Light: "#CCD2DA",
  },
};

export const BUILT_IN_COLOR_KEYS: BuiltInColorKey[] = [
  "amber",
  "sage",
  "cobalt",
  "rose",
  "violet",
  "teal",
  "sand",
  "graphite",
];

export function resolvePalette(
  colorKey: NoteColorKey,
  customSchemes: CustomColorScheme[] = [],
): ResolvedPalette {
  if (colorKey.startsWith("custom:")) {
    const id = colorKey.slice("custom:".length);
    const found = customSchemes.find((s) => s.id === id);
    if (found) {
      return {
        key: colorKey,
        label: found.name,
        suggestedTag: "Custom",
        swatch: found.accent,
        lightBg: found.lightBg,
        lightBorder: `${found.accent}55`,
        lightText: found.lightText,
        lightMuted: `${found.lightText}aa`,
        darkBg: found.darkBg,
        darkBorder: `${found.accent}55`,
        darkText: found.darkText,
        darkMuted: `${found.darkText}aa`,
        stackLayer1Dark: found.darkBg,
        stackLayer2Dark: found.darkBg,
        stackLayer1Light: found.lightBg,
        stackLayer2Light: found.lightBg,
      };
    }
    return BUILT_IN_PALETTES.amber;
  }
  return (
    BUILT_IN_PALETTES[colorKey as BuiltInColorKey] ?? BUILT_IN_PALETTES.amber
  );
}

export type NoteFontCategory =
  | "Sans"
  | "Serif"
  | "Display"
  | "Mono"
  | "Handwriting";

export interface NoteFontOption {
  key: NoteFontKey;
  label: string;
  group: "Standard" | "Handwriting";
  category: NoteFontCategory;
  className: string;
  sample: string;
  defaultSize: number;
  cssFamily: string;
}

export const NOTE_FONTS: NoteFontOption[] = [
  // Sans
  {
    key: "sans",
    label: "Plus Jakarta Sans",
    group: "Standard",
    category: "Sans",
    className: "note-font-sans",
    sample: "Clear architectural prose",
    defaultSize: 16,
    cssFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    key: "inter",
    label: "Inter",
    group: "Standard",
    category: "Sans",
    className: "note-font-inter",
    sample: "Neutral Swiss-inspired clarity",
    defaultSize: 16,
    cssFamily: '"Inter", system-ui, sans-serif',
  },
  {
    key: "dmsans",
    label: "DM Sans",
    group: "Standard",
    category: "Sans",
    className: "note-font-dmsans",
    sample: "Warm geometric everyday type",
    defaultSize: 16,
    cssFamily: '"DM Sans", system-ui, sans-serif',
  },
  {
    key: "outfit",
    label: "Outfit",
    group: "Standard",
    category: "Sans",
    className: "note-font-outfit",
    sample: "Sleek modern studio geometry",
    defaultSize: 16,
    cssFamily: '"Outfit", system-ui, sans-serif',
  },
  {
    key: "manrope",
    label: "Manrope",
    group: "Standard",
    category: "Sans",
    className: "note-font-manrope",
    sample: "Balanced crisp editorial sans",
    defaultSize: 16,
    cssFamily: '"Manrope", system-ui, sans-serif',
  },
  {
    key: "hindsiliguri",
    label: "Hind Siliguri",
    group: "Standard",
    category: "Sans",
    className: "note-font-hindsiliguri",
    sample: "বাংলা ও English crisp notes",
    defaultSize: 16,
    cssFamily: '"Hind Siliguri", "Plus Jakarta Sans", sans-serif',
  },
  // Serif
  {
    key: "serif",
    label: "Lora Editorial",
    group: "Standard",
    category: "Serif",
    className: "note-font-serif",
    sample: "Long-form essays & monographs",
    defaultSize: 17,
    cssFamily: '"Lora", Georgia, serif',
  },
  {
    key: "newsreader",
    label: "Newsreader",
    group: "Standard",
    category: "Serif",
    className: "note-font-newsreader",
    sample: "Warm literary optical serif",
    defaultSize: 17,
    cssFamily: '"Newsreader", Georgia, serif',
  },
  {
    key: "literata",
    label: "Literata",
    group: "Standard",
    category: "Serif",
    className: "note-font-literata",
    sample: "Crisp book-grade reading type",
    defaultSize: 17,
    cssFamily: '"Literata", Georgia, serif',
  },
  {
    key: "playfair",
    label: "Playfair Display",
    group: "Standard",
    category: "Serif",
    className: "note-font-playfair",
    sample: "Refined high-contrast journal",
    defaultSize: 17,
    cssFamily: '"Playfair Display", Georgia, serif',
  },
  {
    key: "merriweather",
    label: "Merriweather",
    group: "Standard",
    category: "Serif",
    className: "note-font-merriweather",
    sample: "Sturdy comfortable reading serif",
    defaultSize: 16,
    cssFamily: '"Merriweather", Georgia, serif',
  },
  {
    key: "garamond",
    label: "EB Garamond",
    group: "Standard",
    category: "Serif",
    className: "note-font-garamond",
    sample: "Timeless classical manuscript",
    defaultSize: 18,
    cssFamily: '"EB Garamond", Georgia, serif',
  },
  {
    key: "crimson",
    label: "Crimson Pro",
    group: "Standard",
    category: "Serif",
    className: "note-font-crimson",
    sample: "Graceful old-style book prose",
    defaultSize: 18,
    cssFamily: '"Crimson Pro", Georgia, serif',
  },
  {
    key: "baskerville",
    label: "Libre Baskerville",
    group: "Standard",
    category: "Serif",
    className: "note-font-baskerville",
    sample: "Authoritative print elegance",
    defaultSize: 16,
    cssFamily: '"Libre Baskerville", Georgia, serif',
  },
  // Display
  {
    key: "fraunces",
    label: "Fraunces",
    group: "Standard",
    category: "Display",
    className: "note-font-fraunces",
    sample: "Expressive soft editorial serif",
    defaultSize: 17,
    cssFamily: '"Fraunces", Georgia, serif',
  },
  {
    key: "spacegrotesk",
    label: "Space Grotesk",
    group: "Standard",
    category: "Display",
    className: "note-font-spacegrotesk",
    sample: "Futuristic crisp tech aesthetic",
    defaultSize: 16,
    cssFamily: '"Space Grotesk", system-ui, sans-serif',
  },
  // Mono
  {
    key: "mono",
    label: "JetBrains Mono",
    group: "Standard",
    category: "Mono",
    className: "note-font-mono",
    sample: "Specs, schemas & snippets",
    defaultSize: 15,
    cssFamily: '"JetBrains Mono", ui-monospace, monospace',
  },
  {
    key: "firacode",
    label: "Fira Code",
    group: "Standard",
    category: "Mono",
    className: "note-font-firacode",
    sample: "const flow = () => calm;",
    defaultSize: 15,
    cssFamily: '"Fira Code", ui-monospace, monospace',
  },
  {
    key: "ibmmono",
    label: "IBM Plex Mono",
    group: "Standard",
    category: "Mono",
    className: "note-font-ibmmono",
    sample: "Precision logs & architecture",
    defaultSize: 15,
    cssFamily: '"IBM Plex Mono", ui-monospace, monospace',
  },
  // Handwriting
  {
    key: "caveat",
    label: "Caveat",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-caveat",
    sample: "Quick expressive marker notes",
    defaultSize: 22,
    cssFamily: '"Caveat", cursive',
  },
  {
    key: "kalam",
    label: "Kalam",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-kalam",
    sample: "Natural fountain-pen flow",
    defaultSize: 18,
    cssFamily: '"Kalam", cursive',
  },
  {
    key: "indie",
    label: "Indie Flower",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-indie",
    sample: "Friendly open notebook hand",
    defaultSize: 19,
    cssFamily: '"Indie Flower", cursive',
  },
  {
    key: "shadows",
    label: "Shadows Into Light",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-shadows",
    sample: "Airy fine-tip journaling",
    defaultSize: 20,
    cssFamily: '"Shadows Into Light", cursive',
  },
  {
    key: "patrick",
    label: "Patrick Hand",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-patrick",
    sample: "Neat readable print script",
    defaultSize: 19,
    cssFamily: '"Patrick Hand", cursive',
  },
  {
    key: "dancing",
    label: "Dancing Script",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-dancing",
    sample: "Lively calligraphic letters",
    defaultSize: 22,
    cssFamily: '"Dancing Script", cursive',
  },
  {
    key: "pacifico",
    label: "Pacifico",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-pacifico",
    sample: "Retro brush headline warmth",
    defaultSize: 18,
    cssFamily: '"Pacifico", cursive',
  },
  {
    key: "sacramento",
    label: "Sacramento",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-sacramento",
    sample: "Delicate monoline signature",
    defaultSize: 24,
    cssFamily: '"Sacramento", cursive',
  },
  {
    key: "apple",
    label: "Homemade Apple",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-apple",
    sample: "Authentic cursive diary ink",
    defaultSize: 16,
    cssFamily: '"Homemade Apple", cursive',
  },
  {
    key: "reenie",
    label: "Reenie Beanie",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-reenie",
    sample: "Rapid margin sketch hand",
    defaultSize: 25,
    cssFamily: '"Reenie Beanie", cursive',
  },
  {
    key: "architects",
    label: "Architects Daughter",
    group: "Handwriting",
    category: "Handwriting",
    className: "note-font-architects",
    sample: "Clean drafting board lettering",
    defaultSize: 17,
    cssFamily: '"Architects Daughter", cursive',
  },
];

export function getFontOption(key: NoteFontKey): NoteFontOption {
  return NOTE_FONTS.find((f) => f.key === key) ?? NOTE_FONTS[0];
}
