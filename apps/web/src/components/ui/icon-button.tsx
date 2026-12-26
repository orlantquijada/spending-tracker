import { Button as BaseButton } from "@base-ui/react/button";
import * as stylex from "@stylexjs/stylex";
import type { LinkProps } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { colors, layout } from "@/styles/tokens.stylex";
import type { ButtonSize, ButtonVariant } from "./button";
import { Spinner } from "./spinner";

export interface IconButtonProps
  extends Omit<BaseButton.Props, "children" | "className" | "style"> {
  icon: LucideIcon;
  /** Required: the button has no visible text. */
  label: string;
  loading?: boolean;
  size?: ButtonSize;
  variant?: ButtonVariant;
}

/**
 * A round icon button. Like mobile's, the touch target reaches the control
 * height (48 px) while the circle keeps the button height.
 */
export function IconButton({
  icon,
  label,
  loading = false,
  size = "default",
  variant = "ghost",
  disabled = false,
  ...props
}: IconButtonProps) {
  return (
    <BaseButton
      aria-busy={loading || undefined}
      aria-label={label}
      disabled={disabled || loading}
      // Loading keeps focus, so a keyboard user isn't dropped to <body>.
      focusableWhenDisabled={loading}
      {...props}
      {...stylex.props(
        styles.base,
        styles[variant],
        sizes[size],
        disabled && styles.disabled
      )}
    >
      <Glyph icon={icon} loading={loading} size={size} />
    </BaseButton>
  );
}

export interface IconLinkProps
  extends Omit<LinkProps, "children" | "className" | "style"> {
  icon: LucideIcon;
  label: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
}

/** IconButton's look on a router link, so it's announced as a link. */
export function IconLink({
  icon,
  label,
  size = "default",
  variant = "ghost",
  ...props
}: IconLinkProps) {
  return (
    <Link
      aria-label={label}
      {...props}
      {...stylex.props(styles.base, styles[variant], sizes[size])}
    >
      <Glyph icon={icon} size={size} />
    </Link>
  );
}

function Glyph({
  icon: Icon,
  loading = false,
  size,
}: {
  icon: LucideIcon;
  loading?: boolean;
  size: ButtonSize;
}) {
  // aria-busy on the button carries the state; the ring itself stays silent.
  return loading ? (
    <span aria-hidden>
      <Spinner size={iconSizes[size]} />
    </span>
  ) : (
    <Icon aria-hidden size={iconSizes[size]} />
  );
}

const iconSizes: Record<ButtonSize, number> = { default: 18, lg: 20, sm: 16 };

const HOVER = "@media (hover: hover)";

const styles = stylex.create({
  base: {
    // Extends the touch target past the circle without taking layout space.
    "::before": {
      content: '""',
      inset: "calc((var(--target) - 100%) / -2)",
      position: "absolute",
    },
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: 1,
    cursor: { ":disabled": "default", default: "pointer" },
    display: "inline-flex",
    flexShrink: 0,
    justifyContent: "center",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    padding: 0,
    position: "relative",
    textDecoration: "none",
    transitionDuration: "150ms",
    transitionProperty: "background-color",
    userSelect: "none",
  },
  default: {
    backgroundColor: {
      ":hover": {
        default: null,
        [HOVER]: `color-mix(in srgb, ${colors.primary} 90%, transparent)`,
      },
      default: colors.primary,
    },
    color: colors.primaryForeground,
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
  // Matches mobile: only disabled dims, not loading.
  disabled: {
    opacity: 0.5,
  },
  ghost: {
    backgroundColor: {
      ":hover": { default: null, [HOVER]: colors.muted },
      default: "transparent",
    },
    color: colors.foreground,
  },
  link: {
    backgroundColor: "transparent",
    color: colors.foreground,
  },
  outline: {
    backgroundColor: {
      ":hover": { default: null, [HOVER]: colors.muted },
      default: colors.secondary,
    },
    borderColor: colors.input,
    color: colors.foreground,
  },
  secondary: {
    backgroundColor: {
      ":hover": {
        default: null,
        [HOVER]: `color-mix(in srgb, ${colors.secondary} 80%, transparent)`,
      },
      default: colors.secondary,
    },
    color: colors.secondaryForeground,
  },
});

const sizes = stylex.create({
  default: {
    "--target": layout.controlHeight,
    height: layout.buttonHeight,
    width: layout.buttonHeight,
  },
  lg: {
    "--target": layout.controlHeightLg,
    height: layout.buttonHeightLg,
    width: layout.buttonHeightLg,
  },
  sm: {
    "--target": layout.controlHeight,
    height: layout.buttonHeightSm,
    width: layout.buttonHeightSm,
  },
});
