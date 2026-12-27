// Neutral surfaces, so the only strong colors are the category tiles and one
// green accent, as in the app icon. sRGB hex works on web and native.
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

// White text passes 4.5:1 on each, so accounts use them in light and dark.
export const solidColors = [
  "#be123c",
  "#c2410c",
  "#854d0e",
  "#15803d",
  "#0e7490",
  "#1d4ed8",
  "#6d28d9",
  "#a21caf",
  "#4d7c0f",
  "#0f766e",
  "#5a3613",
  "#57504a",
];

export const themes = {
  dark: {
    colors: {
      // Save, the open tab, this month's bar, and money coming in.
      accent: "#4ade80",
      accentForeground: "#0a0a0a",
      background: "#0a0a0a",
      // Translucent, as in shadcn, so edges read the same on page and sheet.
      border: "rgba(255, 255, 255, 0.1)",
      card: "#171717",
      // Tailwind 400s: bright enough on the dark background.
      categories: [
        "#fb7185",
        "#fb923c",
        "#facc15",
        "#4ade80",
        "#22d3ee",
        "#60a5fa",
        "#a78bfa",
        "#e879f9",
        "#a3e635",
        "#2dd4bf",
        "#a0643a",
        "#a89c8e",
      ],
      // Icons on a tint of their category: at least 3:1 on the fullest tile.
      categoryIcons: [
        "#fda4af",
        "#fdba74",
        "#fde047",
        "#86efac",
        "#67e8f9",
        "#93c5fd",
        "#c4b5fd",
        "#f0abfc",
        "#bef264",
        "#5eead4",
        "#d6a47c",
        "#d6cdc2",
      ],
      destructive: "#f87171",
      destructiveForeground: "#171717",
      foreground: "#fafafa",
      // The net worth card. Deeper than accent, which would glare at that size.
      hero: "#14532d",
      heroForeground: "#ffffff",
      // Input and outline-control edges; a step stronger than dividers.
      input: "rgba(255, 255, 255, 0.15)",
      muted: "#262626",
      mutedForeground: "#a3a3a3",
      // Sheets and toasts sit a step above the page.
      popover: "#1c1c1c",
      popoverForeground: "#fafafa",
      primary: "#e5e5e5",
      primaryForeground: "#171717",
      // Focus edges: 3:1 on popover without glaring like primary.
      ring: "#737373",
      secondary: "#262626",
      secondaryForeground: "#fafafa",
    },
    typography,
    ...layout,
  },
  light: {
    colors: {
      accent: "#15803d",
      accentForeground: "#ffffff",
      background: "#f4f6f4",
      border: "#e2e5e2",
      card: "#ffffff",
      // Tailwind 600s: at least 3:1 on white, except yellow. A 3:1 yellow
      // reads as brown, and the name always sits beside the color.
      categories: [
        "#e11d48",
        "#ea580c",
        "#eab308",
        "#16a34a",
        "#0891b2",
        "#2563eb",
        "#7c3aed",
        "#c026d3",
        "#65a30d",
        "#0d9488",
        "#6f4518",
        "#7a6e62",
      ],
      categoryIcons: solidColors,
      destructive: "#b91c1c",
      destructiveForeground: "#ffffff",
      foreground: "#0a0a0a",
      hero: "#166534",
      heroForeground: "#ffffff",
      input: "#d8dcd8",
      muted: "#eaedea",
      // Passes 4.5:1 on secondary too.
      mutedForeground: "#626762",
      popover: "#ffffff",
      popoverForeground: "#0a0a0a",
      primary: "#171717",
      primaryForeground: "#fafafa",
      ring: "#171717",
      secondary: "#eaedea",
      secondaryForeground: "#171717",
    },
    typography,
    ...layout,
  },
};

export const webFonts = {
  numeric: "Nunito, ui-rounded, system-ui, sans-serif",
  sans: "Inter, system-ui, sans-serif",
};
