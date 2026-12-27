import { Button as BaseButton } from "@base-ui/react/button";
import * as stylex from "@stylexjs/stylex";
import { press } from "@/styles/press";
import { colors, layout, text } from "@/styles/tokens.stylex";
import { Spinner } from "./spinner";

export type ButtonSize = "default" | "sm" | "lg";

export interface ButtonProps
  extends Omit<BaseButton.Props, "className" | "style"> {
  fullWidth?: boolean;
  /** Shows a spinner and blocks clicks, but keeps focus and the full color. */
  loading?: boolean;
  size?: ButtonSize;
  variant?: "default" | "destructive" | "secondary" | "soft";
}

export function Button({
  variant = "default",
  size = "default",
  fullWidth = false,
  disabled = false,
  loading = false,
  children,
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      // Loading keeps focus, so a keyboard user isn't dropped to <body>.
      focusableWhenDisabled={loading}
      {...props}
      {...stylex.props(
        styles.base,
        press.scale,
        styles[variant],
        sizes[size],
        fullWidth && styles.fullWidth,
        // Matches mobile: muted label and fill.
        disabled && styles.disabled
      )}
    >
      {loading ? (
        <span aria-hidden>
          <Spinner size={16} />
        </span>
      ) : null}
      {children}
    </BaseButton>
  );
}

const HOVER = "@media (hover: hover)";

const styles = stylex.create({
  base: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: 999,
    borderStyle: "solid",
    borderWidth: 1,
    cursor: { ":disabled": "default", default: "pointer" },
    display: "inline-flex",
    fontSize: text.smallSize,
    fontWeight: 500,
    gap: layout.spaceSmall,
    justifyContent: "center",
    lineHeight: text.smallLine,
    // Also rendered as a link.
    textDecorationLine: "none",
    userSelect: "none",
    whiteSpace: "nowrap",
  },
  default: {
    backgroundColor: {
      ":hover": {
        default: null,
        [HOVER]: `color-mix(in srgb, ${colors.accent} 90%, transparent)`,
      },
      default: colors.accent,
    },
    color: colors.accentForeground,
  },
  destructive: {
    backgroundColor: {
      ":hover": {
        default: null,
        [HOVER]: `color-mix(in srgb, ${colors.destructive} 90%, transparent)`,
      },
      default: colors.destructive,
    },
    color: colors.destructiveForeground,
  },
  disabled: {
    backgroundColor: colors.muted,
    color: colors.mutedForeground,
  },
  fullWidth: {
    width: "100%",
  },
  secondary: {
    backgroundColor: {
      ":hover": {
        default: null,
        [HOVER]: `color-mix(in srgb, ${colors.muted} 80%, transparent)`,
      },
      default: colors.muted,
    },
    color: colors.foreground,
  },
  // A wash of the text color around it, so it suits any card or sheet.
  soft: {
    backgroundColor: {
      ":hover": {
        default: null,
        [HOVER]: "color-mix(in srgb, currentColor 18%, transparent)",
      },
      default: "color-mix(in srgb, currentColor 12%, transparent)",
    },
    color: "inherit",
  },
});

// Padding matches mobile's Android button.
const sizes = stylex.create({
  default: {
    minHeight: layout.buttonHeight,
    paddingInline: layout.spaceMedium,
  },
  lg: {
    minHeight: layout.buttonHeightLg,
    paddingInline: layout.spaceLarge,
  },
  sm: {
    minHeight: layout.buttonHeightSm,
    paddingInline: 12,
  },
});
