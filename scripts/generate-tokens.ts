import { fileURLToPath } from "node:url";
import { write } from "bun";
import { layout, themes, typography, webFonts } from "../shared/tokens";

const styles = new URL("../apps/web/src/styles/", import.meta.url);

/** StyleX needs literal values, so emit its existing flat token shape. */
export function generateTokens() {
  // StyleX vars are flat, so categories become category0, category1, and so on.
  const flat = ({
    categories,
    categoryIcons,
    ...rest
  }: typeof themes.light.colors) => ({
    ...rest,
    ...Object.fromEntries(
      categories.map((value, i) => [`category${i}`, value])
    ),
    ...Object.fromEntries(
      categoryIcons.map((value, i) => [`categoryIcon${i}`, value])
    ),
  });
  const light: Record<string, string> = flat(themes.light.colors);
  const dark: Record<string, string> = flat(themes.dark.colors);
  // Natural order, so category10 follows category9, as the linter wants.
  const byName = (a: string, b: string) =>
    a.localeCompare(b, "en", { numeric: true });
  const names = Object.keys(light).sort(byName);
  const text = Object.fromEntries(
    Object.entries(typography).flatMap(([name, value]) =>
      typeof value === "string"
        ? []
        : [
            [`${name}Line`, `${value.lineHeight}px`],
            [`${name}Size`, `${value.fontSize}px`],
          ]
    )
  );
  // Lists only the layout values web uses; add new ones here by hand.
  const webLayout = {
    buttonHeight: `${layout.buttonHeight.default}px`,
    buttonHeightLg: `${layout.buttonHeight.lg}px`,
    buttonHeightSm: `${layout.buttonHeight.sm}px`,
    controlHeight: `${layout.controlHeight.default}px`,
    controlHeightLg: `${layout.controlHeight.lg}px`,
    radius: `${layout.radius}px`,
    radiusTile: `${layout.radiusTile}px`,
    spaceLarge: `${layout.spacing.large}px`,
    spaceMedium: `${layout.spacing.medium}px`,
    spaceSmall: `${layout.spacing.small}px`,
  };
  const constants = (values: Record<string, string>) =>
    Object.keys(values)
      .sort(byName)
      .map((name) => `  ${name}: ${JSON.stringify(values[name])},`)
      .join("\n");
  const tokens = `import * as stylex from "@stylexjs/stylex";

// Generated from shared/tokens.ts. Run bun run tokens to update.
const DARK = "@media (prefers-color-scheme: dark)";

export const colors = stylex.defineVars({
${names
  .map(
    (name) =>
      `  ${name}: { default: ${JSON.stringify(light[name])}, [DARK]: ${JSON.stringify(dark[name])} },`
  )
  .join("\n")}
});

export const fonts = stylex.defineConsts({
${constants(webFonts)}
});

export const text = stylex.defineConsts({
${constants(text)}
});

export const layout = stylex.defineConsts({
${constants(webLayout)}
});
`;
  // The appearance setting forces one of these over the system's choice.
  const theme = (values: Record<string, string>) =>
    `stylex.createTheme(colors, {\n${constants(values)}\n});`;
  const themesFile = `import * as stylex from "@stylexjs/stylex";
import { colors } from "./tokens.stylex";

// Generated from shared/tokens.ts. Run bun run tokens to update.
export const lightTheme = ${theme(light)}

export const darkTheme = ${theme(dark)}
`;
  return {
    [fileURLToPath(new URL("themes.ts", styles))]: themesFile,
    [fileURLToPath(new URL("tokens.stylex.ts", styles))]: tokens,
  };
}

if (import.meta.main) {
  await Promise.all(
    Object.entries(generateTokens()).map(([path, source]) =>
      write(path, source)
    )
  );
}
