import { Button as BaseButton } from "@base-ui/react/button";
import * as stylex from "@stylexjs/stylex";
import type { LinkProps } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { press } from "@/styles/press";
import { colors, layout } from "@/styles/tokens.stylex";
import type { ButtonSize } from "./button";
import { Spinner } from "./spinner";

export interface IconButtonProps
  extends Omit<BaseButton.Props, "children" | "className" | "style"> {
  icon: LucideIcon;
  /** Required: the button has no visible text. */
  label: string;
  loading?: boolean;
  size?: ButtonSize;
}

/**
 * A round icon button. Like mobile's, the touch target reaches the control
 * height while the circle keeps the button height.
 */
export function IconButton({
  icon: Icon,
  label,
  loading = false,
  size = "default",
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
        press.scale,
        sizes[size],
        disabled && styles.disabled
      )}
    >
      {/* aria-busy on the button carries the state; the ring itself stays silent. */}
      {loading ? (
        <span aria-hidden>
          <Spinner size={iconSizes[size]} />
        </span>
      ) : (
        <Icon aria-hidden size={iconSizes[size]} />
      )}
    </BaseButton>
  );
}

export interface IconLinkProps
  extends Omit<LinkProps, "children" | "className" | "style"> {
  icon: LucideIcon;
  label: string;
}

/** IconButton's look on a router link, so it's announced as a link. */
export function IconLink({ icon: Icon, label, ...props }: IconLinkProps) {
  return (
    <Link
      aria-label={label}
      {...props}
      {...stylex.props(styles.base, press.scale, sizes.lg)}
    >
      <Icon aria-hidden size={iconSizes.lg} />
    </Link>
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
    backgroundColor: {
      ":hover": { default: null, [HOVER]: colors.muted },
      default: "transparent",
    },
    borderColor: "transparent",
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: 1,
    color: colors.foreground,
    cursor: { ":disabled": "default", default: "pointer" },
    display: "inline-flex",
    flexShrink: 0,
    justifyContent: "center",
    padding: 0,
    position: "relative",
    textDecoration: "none",
    userSelect: "none",
  },
  // Matches mobile: only disabled dims, not loading.
  disabled: {
    opacity: 0.5,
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
