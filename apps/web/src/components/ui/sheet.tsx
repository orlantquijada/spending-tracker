import { Drawer } from "@base-ui/react/drawer";
import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, ReactNode, RefObject } from "react";
import { colors, fonts, layout, text } from "@/styles/tokens.stylex";

interface SheetProps {
  children: ReactNode;
  /** Where focus goes on close, when the opener is gone (e.g. a menu item). */
  finalFocus?: RefObject<HTMLElement | null>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

/**
 * Mobile's bottom sheet: swipe down, tap outside, or press Escape to close.
 * Lay it out with SheetHeader, SheetBody, and SheetFooter.
 */
export function Sheet({
  finalFocus,
  open,
  onOpenChange,
  children,
}: SheetProps) {
  return (
    <Drawer.Root onOpenChange={onOpenChange} open={open}>
      {/* Keeps a focused field above the software keyboard. */}
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop {...stylex.props(overlay.backdrop)} />
          <Drawer.Viewport {...stylex.props(overlay.viewport)}>
            <Drawer.Popup
              finalFocus={finalFocus}
              {...stylex.props(overlay.popup, overlay.swipe)}
            >
              <div aria-hidden {...stylex.props(styles.handle)} />
              {children}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}

export function SheetHeader(props: { children: ReactNode }) {
  return <div {...props} {...stylex.props(styles.header)} />;
}

export function SheetTitle({
  hidden = false,
  ...props
}: Omit<
  ComponentProps<typeof Drawer.Title>,
  "className" | "hidden" | "style"
> & {
  /** Names the sheet for screen readers only. */
  hidden?: boolean;
}) {
  return (
    <Drawer.Title
      {...props}
      {...stylex.props(overlay.title, hidden && styles.srOnly)}
    />
  );
}

export function SheetDescription(
  props: Omit<ComponentProps<typeof Drawer.Description>, "className" | "style">
) {
  return (
    <Drawer.Description {...props} {...stylex.props(overlay.description)} />
  );
}

/** Scrolls on its own, so the header and footer stay put. */
export function SheetBody(props: { children: ReactNode }) {
  return <Drawer.Content {...props} {...stylex.props(styles.body)} />;
}

export function SheetFooter(props: { children: ReactNode }) {
  return <div {...props} {...stylex.props(styles.footer)} />;
}

// Base UI marks states with data attributes; StyleX reads them through :is().
const STARTING = ":is([data-starting-style])";
const ENDING = ":is([data-ending-style])";
const SWIPING = ":is([data-swiping])";
const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";
// Matches iOS's sheet curve.
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
// The popup runs this far past the bottom edge, so an upward drag overshoots
// into more sheet instead of a gap.
const BLEED = "48px";

/** Shared with the alert dialog, which sits in the same bottom sheet. */
export const overlay = stylex.create({
  backdrop: {
    backgroundColor: "black",
    inset: 0,
    opacity: {
      [STARTING]: 0,
      [ENDING]: 0,
      default: "calc(0.4 * (1 - var(--drawer-swipe-progress, 0)))",
    },
    position: "fixed",
    transitionDuration: {
      [ENDING]: {
        default: "calc(var(--drawer-swipe-strength, 1) * 250ms)",
        [REDUCED_MOTION]: "0ms",
      },
      [SWIPING]: "0ms",
      default: "300ms",
      [REDUCED_MOTION]: "0ms",
    },
    transitionProperty: "opacity",
    transitionTimingFunction: EASE,
  },
  description: {
    color: colors.mutedForeground,
    fontSize: text.smallSize,
    lineHeight: text.smallLine,
  },
  popup: {
    backgroundColor: colors.popover,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    boxShadow: "0 -8px 32px rgba(0, 0, 0, 0.12)",
    color: colors.popoverForeground,
    display: "flex",
    flexDirection: "column",
    fontFamily: fonts.sans,
    marginBottom: `-${BLEED}`,
    maxHeight: `calc(100% - env(safe-area-inset-top) - 24px + ${BLEED})`,
    maxWidth: 480,
    outlineStyle: "none",
    paddingBottom: `calc(${BLEED} + max(env(safe-area-inset-bottom), ${layout.spaceMedium}))`,
    transitionDuration: {
      [ENDING]: {
        default: "calc(var(--drawer-swipe-strength, 1) * 250ms)",
        [REDUCED_MOTION]: "0ms",
      },
      [SWIPING]: "0ms",
      default: "300ms",
      [REDUCED_MOTION]: "0ms",
    },
    transitionProperty: "transform",
    transitionTimingFunction: EASE,
    width: "100%",
  },
  // Follows the finger, then slides off the bottom to close.
  swipe: {
    transform: {
      [STARTING]: `translateY(calc(100% - ${BLEED}))`,
      [ENDING]: `translateY(calc(100% - ${BLEED}))`,
      default:
        "translateY(calc(var(--drawer-snap-point-offset, 0px) + var(--drawer-swipe-movement-y, 0px)))",
    },
    userSelect: { [SWIPING]: "none", default: null },
  },
  title: {
    fontSize: text.dialogTitleSize,
    fontWeight: 600,
    lineHeight: text.dialogTitleLine,
  },
  viewport: {
    alignItems: "flex-end",
    display: "flex",
    inset: 0,
    justifyContent: "center",
    position: "fixed",
  },
});

const styles = stylex.create({
  body: {
    display: "flex",
    flexDirection: "column",
    gap: 20,
    minHeight: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
    paddingBottom: layout.spaceLarge,
    paddingInline: layout.spaceMedium,
  },
  footer: {
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
    paddingInline: layout.spaceMedium,
    paddingTop: layout.spaceMedium,
  },
  handle: {
    alignSelf: "center",
    backgroundColor: colors.input,
    borderRadius: 999,
    flexShrink: 0,
    height: 5,
    marginTop: layout.spaceSmall,
    width: 36,
  },
  header: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
    padding: layout.spaceMedium,
  },
  srOnly: {
    clipPath: "inset(50%)",
    height: 1,
    overflow: "hidden",
    position: "absolute",
    whiteSpace: "nowrap",
    width: 1,
  },
});
