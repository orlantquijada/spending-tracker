// Warm grey surfaces, so the only colors are the accounts, the categories, and
// one accent, green unless the person picks another. sRGB hex works on web and native.
export const typography = {
  body: { fontSize: 16, lineHeight: 24 },
  caption: { fontSize: 12, lineHeight: 16 },
  dialogTitle: { fontSize: 18, lineHeight: 24 },
  heading: { fontSize: 20, lineHeight: 28 },
  label: { fontSize: 14, lineHeight: 20 },
  medium: "Inter_500Medium",
  // Rounded numerals for amounts, the same on iOS and Android.
  numericMedium: "Nunito_500Medium",
  numericSemibold: "Nunito_600SemiBold",
  regular: "Inter_400Regular",
  semibold: "Inter_600SemiBold",
  small: { fontSize: 14, lineHeight: 20 },
  title: { fontSize: 36, lineHeight: 44 },
};

export const layout = {
  buttonHeight: { default: 36, lg: 40, sm: 32 },
  controlHeight: { default: 48, lg: 56, sm: 48 },
  radius: 8,
  // Category tiles and account cards.
  radiusTile: 18,
  spacing: { large: 24, medium: 16, small: 8 },
};

// Radix Colors (radix-ui.com/colors), so shades of one color match, and text on
// them is readable. Sand is the neutral. `shades` follows the saved color
// numbers: ruby, orange, amber, grass, cyan, blue, violet,
// plum, lime, teal, bronze, sand. By step: tile 3, card 4 (5 in dark), fill 5,
// bar 9, icon 11, and ink, for text on a color, 12.
type C = string;
/** One for each saved color number. */
type Palette = [C, C, C, C, C, C, C, C, C, C, C, C];

export const themes = {
  dark: {
    colors: {
      // Save, the open tab, and this month's bar. See `accents`.
      accent: "#71d083",
      accentForeground: "#111110",
      background: "#111110",
      // Translucent, as in shadcn, so edges read the same on page and sheet.
      border: "rgba(255, 255, 255, 0.1)",
      card: "#191918",
      destructive: "#ff9592",
      destructiveForeground: "#111110",
      foreground: "#eeeeec",
      // Money coming in. Green whatever the accent is.
      income: "#71d083",
      // Input and outline-control edges; a step stronger than dividers.
      input: "rgba(255, 255, 255, 0.15)",
      muted: "#2a2a28",
      mutedForeground: "#b5b3ad",
      // Sheets and toasts sit a step above the page.
      popover: "#222221",
      popoverForeground: "#eeeeec",
      primary: "#eeeeec",
      primaryForeground: "#111110",
      // Focus edges: 3:1 on popover without glaring like primary.
      ring: "#7c7b74",
      secondary: "#2a2a28",
      secondaryForeground: "#eeeeec",
      // The picked option in a segmented control. It must stand off `muted`.
      segment: "#494844",
      shades: {
        bar: [
          "#e54666",
          "#f76b15",
          "#ffc53d",
          "#46a758",
          "#00a2c7",
          "#0090ff",
          "#6e56cf",
          "#ab4aba",
          "#bdee63",
          "#12a594",
          "#a18072",
          "#6f6d66",
        ],
        card: [
          "#5e1a2e",
          "#562800",
          "#4d3000",
          "#25482d",
          "#004558",
          "#004074",
          "#3c2e69",
          "#512454",
          "#334423",
          "#084843",
          "#3b3330",
          "#31312e",
        ],
        fill: [
          "#5e1a2e",
          "#562800",
          "#4d3000",
          "#25482d",
          "#004558",
          "#004074",
          "#3c2e69",
          "#512454",
          "#334423",
          "#084843",
          "#3b3330",
          "#31312e",
        ],
        icon: [
          "#ff949d",
          "#ffa057",
          "#ffca16",
          "#71d083",
          "#4ccce6",
          "#70b8ff",
          "#baa7ff",
          "#e796f3",
          "#bde56c",
          "#0bd8b6",
          "#d4b3a5",
          "#b5b3ad",
        ],
        ink: [
          "#fed2e1",
          "#ffe0c2",
          "#ffe7b3",
          "#c2f0c2",
          "#b6ecf7",
          "#c2e6ff",
          "#e2ddfe",
          "#f4d4f4",
          "#e3f7ba",
          "#adf0dd",
          "#ede0d9",
          "#eeeeec",
        ],
        tile: [
          "#3a141e",
          "#331e0b",
          "#302008",
          "#1b2a1e",
          "#082c36",
          "#0d2847",
          "#291f43",
          "#351a35",
          "#1f2917",
          "#0d2d2a",
          "#262220",
          "#222221",
        ],
      } satisfies Record<string, Palette>,
    },
    typography,
    ...layout,
  },
  light: {
    colors: {
      accent: "#2a7e3b",
      accentForeground: "#ffffff",
      background: "#f9f9f8",
      border: "#e2e1de",
      card: "#ffffff",
      destructive: "#ce2c31",
      destructiveForeground: "#ffffff",
      foreground: "#21201c",
      income: "#2a7e3b",
      input: "#dad9d6",
      muted: "#e9e8e6",
      mutedForeground: "#63635e",
      popover: "#ffffff",
      popoverForeground: "#21201c",
      primary: "#21201c",
      primaryForeground: "#fdfdfc",
      ring: "#21201c",
      secondary: "#e9e8e6",
      secondaryForeground: "#21201c",
      segment: "#ffffff",
      shades: {
        bar: [
          "#e54666",
          "#f76b15",
          "#ffc53d",
          "#46a758",
          "#00a2c7",
          "#0090ff",
          "#6e56cf",
          "#ab4aba",
          "#bdee63",
          "#12a594",
          "#a18072",
          "#8d8d86",
        ],
        card: [
          "#ffdce1",
          "#ffdfb5",
          "#ffee9c",
          "#daf1db",
          "#caf1f6",
          "#d5efff",
          "#ebe4ff",
          "#f7def8",
          "#e2f0bd",
          "#ccf3ea",
          "#efe4df",
          "#e9e8e6",
        ],
        fill: [
          "#ffced6",
          "#ffd19a",
          "#fbe577",
          "#c9e8ca",
          "#b5e9f0",
          "#c2e5ff",
          "#e1d9ff",
          "#f2d1f3",
          "#d3e7a6",
          "#b8eae0",
          "#e7d9d3",
          "#e2e1de",
        ],
        icon: [
          "#ca244d",
          "#cc4e00",
          "#ab6400",
          "#2a7e3b",
          "#107d98",
          "#0d74ce",
          "#6550b9",
          "#953ea3",
          "#5c7c2f",
          "#008573",
          "#7d5e54",
          "#63635e",
        ],
        ink: [
          "#64172b",
          "#582d1d",
          "#4f3422",
          "#203c25",
          "#0d3c48",
          "#113264",
          "#2f265f",
          "#53195d",
          "#37401c",
          "#0d3d38",
          "#43302b",
          "#21201c",
        ],
        tile: [
          "#feeaed",
          "#ffefd6",
          "#fff7c2",
          "#e9f6e9",
          "#def7f9",
          "#e6f4fe",
          "#f4f0fe",
          "#fbebfb",
          "#eef6d6",
          "#e0f8f3",
          "#f6edea",
          "#f1f0ef",
        ],
      } satisfies Record<string, Palette>,
    },
    typography,
    ...layout,
  },
};

export type ThemeChoice = "system" | "light" | "dark";

/** What the theme setting offers. System follows the device. */
export const themeChoices: { label: string; value: ThemeChoice }[] = [
  { label: "System", value: "system" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
];

/**
 * What `accent` can be, as color numbers in `shades.icon`. The first is the
 * default. `accentForeground` is at least 4.5:1 on each, in light and dark. No
 * red, which means late, and no yellow, which reads as brown in light mode.
 */
export const accents = [
  { color: 3, name: "Green" },
  { color: 9, name: "Teal" },
  { color: 5, name: "Blue" },
  { color: 6, name: "Violet" },
  { color: 7, name: "Plum" },
  { color: 1, name: "Orange" },
] as const;

export const webFonts = {
  numeric: "Nunito, ui-rounded, system-ui, sans-serif",
  sans: "Inter, system-ui, sans-serif",
};

/** What a color is for: see `themes`. */
export type Shade = keyof typeof themes.light.colors.shades;
