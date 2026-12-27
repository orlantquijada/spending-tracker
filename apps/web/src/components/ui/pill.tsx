import { Button as BaseButton } from "@base-ui/react/button";
import * as stylex from "@stylexjs/stylex";
import { useHiddenText } from "@/shared/hide-amounts";
import { press } from "@/styles/press";
import { colors, text } from "@/styles/tokens.stylex";

export interface PillProps
  extends Omit<BaseButton.Props, "className" | "style"> {
  selected?: boolean;
  variant?: "outline" | "secondary";
}

/**
 * Mobile's rounded chip, for filters and quick choices. It doesn't set
 * aria-pressed itself: a menu trigger and a toggle need different semantics.
 */
export function Pill({
  selected = false,
  variant = "outline",
  children,
  ...props
}: PillProps) {
  const shown = useHiddenText(children);
  return (
    <BaseButton
      {...props}
      {...stylex.props(
        styles.base,
        press.scale,
        styles[variant],
        selected && styles.selected
      )}
    >
      {shown}
    </BaseButton>
  );
}

const HOVER = "@media (hover: hover)";

const styles = stylex.create({
  base: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: 18,
    borderStyle: "solid",
    borderWidth: 1,
    color: colors.foreground,
    cursor: { ":disabled": "default", default: "pointer" },
    display: "inline-flex",
    flexShrink: 0,
    fontSize: text.labelSize,
    fontWeight: 500,
    gap: 6,
    justifyContent: "center",
    lineHeight: text.labelLine,
    maxWidth: "100%",
    minHeight: 36,
    opacity: { ":disabled": 0.5, default: 1 },
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    paddingInline: 14,
    userSelect: "none",
    whiteSpace: "nowrap",
  },
  outline: {
    backgroundColor: {
      ":hover": { default: null, [HOVER]: colors.muted },
      default: "transparent",
    },
    borderColor: colors.input,
  },
  secondary: {
    backgroundColor: colors.secondary,
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    color: colors.primaryForeground,
  },
});
