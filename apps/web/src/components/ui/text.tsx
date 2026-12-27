import * as stylex from "@stylexjs/stylex";
import type { HTMLAttributes } from "react";
import { useHiddenText } from "@/shared/hide-amounts";
import { colors, fonts, text } from "@/styles/tokens.stylex";

export type TextVariant =
  "body" | "title" | "heading" | "dialogTitle" | "small" | "caption" | "label";

export interface TextProps
  extends Omit<HTMLAttributes<HTMLElement>, "className" | "style"> {
  /** The element to render, so headings and labels keep their semantics. */
  as?: "span" | "p" | "div" | "h1" | "h2" | "h3" | "h4" | "label";
  /** For `as="label"`. */
  htmlFor?: string;
  /** Number font with even-width digits, so amounts line up. */
  numeric?: boolean;
  tone?: "default" | "destructive" | "income" | "inherit" | "muted";
  variant?: TextVariant;
}

/** Mobile's Text: one type scale, shared by both apps through the tokens. */
export function Text({
  as: Element = "span",
  variant = "body",
  tone = "default",
  numeric = false,
  children,
  ...props
}: TextProps) {
  const shown = useHiddenText(children);
  return (
    <Element
      {...props}
      {...stylex.props(
        styles[variant],
        numeric && styles.numeric,
        numeric && variant === "title" && styles.big,
        tones[tone]
      )}
    >
      {shown}
    </Element>
  );
}

const styles = stylex.create({
  big: { fontWeight: 600 },
  body: { fontSize: text.bodySize, lineHeight: text.bodyLine },
  caption: { fontSize: text.captionSize, lineHeight: text.captionLine },
  dialogTitle: {
    fontSize: text.dialogTitleSize,
    fontWeight: 600,
    lineHeight: text.dialogTitleLine,
  },
  heading: {
    fontSize: text.headingSize,
    fontWeight: 600,
    lineHeight: text.headingLine,
  },
  label: {
    fontSize: text.labelSize,
    fontWeight: 500,
    lineHeight: text.labelLine,
  },
  numeric: {
    fontFamily: fonts.numeric,
    fontVariantNumeric: "tabular-nums",
    fontWeight: 500,
    // Or "+₱25,000" can break after its sign.
    whiteSpace: "nowrap",
  },
  small: { fontSize: text.smallSize, lineHeight: text.smallLine },
  title: {
    fontSize: text.titleSize,
    fontWeight: 600,
    lineHeight: text.titleLine,
  },
});

const tones = stylex.create({
  default: { color: colors.foreground },
  destructive: { color: colors.destructive },
  income: { color: colors.income },
  // For text on a card of its own color.
  inherit: { color: "inherit" },
  muted: { color: colors.mutedForeground },
});
