import * as stylex from "@stylexjs/stylex";

// Generated from shared/tokens.ts. Run bun run tokens to update.
const DARK = "@media (prefers-color-scheme: dark)";

export const colors = stylex.defineVars({
  accent: { default: "#15803d", [DARK]: "#4ade80" },
  accentForeground: { default: "#ffffff", [DARK]: "#0a0a0a" },
  background: { default: "#f4f6f4", [DARK]: "#0a0a0a" },
  border: { default: "#e2e5e2", [DARK]: "rgba(255, 255, 255, 0.1)" },
  card: { default: "#ffffff", [DARK]: "#171717" },
  category0: { default: "#e11d48", [DARK]: "#fb7185" },
  category1: { default: "#ea580c", [DARK]: "#fb923c" },
  category2: { default: "#eab308", [DARK]: "#facc15" },
  category3: { default: "#16a34a", [DARK]: "#4ade80" },
  category4: { default: "#0891b2", [DARK]: "#22d3ee" },
  category5: { default: "#2563eb", [DARK]: "#60a5fa" },
  category6: { default: "#7c3aed", [DARK]: "#a78bfa" },
  category7: { default: "#c026d3", [DARK]: "#e879f9" },
  category8: { default: "#65a30d", [DARK]: "#a3e635" },
  category9: { default: "#0d9488", [DARK]: "#2dd4bf" },
  category10: { default: "#6f4518", [DARK]: "#a0643a" },
  category11: { default: "#7a6e62", [DARK]: "#a89c8e" },
  destructive: { default: "#b91c1c", [DARK]: "#f87171" },
  destructiveForeground: { default: "#ffffff", [DARK]: "#171717" },
  foreground: { default: "#0a0a0a", [DARK]: "#fafafa" },
  input: { default: "#d8dcd8", [DARK]: "rgba(255, 255, 255, 0.15)" },
  muted: { default: "#eaedea", [DARK]: "#262626" },
  mutedForeground: { default: "#626762", [DARK]: "#a3a3a3" },
  popover: { default: "#ffffff", [DARK]: "#1c1c1c" },
  popoverForeground: { default: "#0a0a0a", [DARK]: "#fafafa" },
  primary: { default: "#171717", [DARK]: "#e5e5e5" },
  primaryForeground: { default: "#fafafa", [DARK]: "#171717" },
  ring: { default: "#171717", [DARK]: "#737373" },
  secondary: { default: "#eaedea", [DARK]: "#262626" },
  secondaryForeground: { default: "#171717", [DARK]: "#fafafa" },
});

export const fonts = stylex.defineConsts({
  numeric: "Nunito, ui-rounded, system-ui, sans-serif",
  sans: "Inter, system-ui, sans-serif",
});

export const text = stylex.defineConsts({
  bodyLine: "24px",
  bodySize: "16px",
  captionLine: "16px",
  captionSize: "12px",
  dialogTitleLine: "24px",
  dialogTitleSize: "18px",
  headingLine: "28px",
  headingSize: "20px",
  labelLine: "20px",
  labelSize: "14px",
  smallLine: "20px",
  smallSize: "14px",
  titleLine: "36px",
  titleSize: "30px",
});

export const layout = stylex.defineConsts({
  buttonHeight: "36px",
  buttonHeightLg: "40px",
  buttonHeightSm: "32px",
  controlHeight: "48px",
  controlHeightLg: "56px",
  radius: "8px",
  radiusTile: "18px",
  spaceLarge: "24px",
  spaceMedium: "16px",
  spaceSmall: "8px",
});
