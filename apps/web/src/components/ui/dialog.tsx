import { AlertDialog } from "@base-ui/react/alert-dialog";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode, RefObject } from "react";
import { layout } from "@/styles/tokens.stylex";
import { Button } from "./button";
import { overlay } from "./sheet";

export interface DialogProps {
  actionLabel: string;
  /** Sits between the message and the buttons, e.g. a field to fill in. */
  children?: ReactNode;
  description?: string;
  destructive?: boolean;
  /** Where focus goes on close, when the opener is gone (e.g. a menu item). */
  finalFocus?: RefObject<HTMLElement | null>;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}

/**
 * Mobile's confirm dialog, in the same bottom sheet. As an alert dialog it
 * only closes through its buttons or Escape, not a tap outside.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  actionLabel,
  onConfirm,
  destructive = false,
  finalFocus,
  children,
}: DialogProps) {
  return (
    <AlertDialog.Root onOpenChange={onOpenChange} open={open}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop {...stylex.props(overlay.backdrop)} />
        <AlertDialog.Viewport {...stylex.props(overlay.viewport)}>
          <AlertDialog.Popup
            finalFocus={finalFocus}
            {...stylex.props(overlay.popup, styles.slide)}
          >
            <div {...stylex.props(styles.content)}>
              <div {...stylex.props(styles.message)}>
                <AlertDialog.Title {...stylex.props(overlay.title)}>
                  {title}
                </AlertDialog.Title>
                {description ? (
                  <AlertDialog.Description
                    {...stylex.props(overlay.description)}
                  >
                    {description}
                  </AlertDialog.Description>
                ) : null}
              </div>
              {children ? (
                <div {...stylex.props(styles.body)}>{children}</div>
              ) : null}
            </div>
            <div {...stylex.props(styles.actions)}>
              <AlertDialog.Close
                render={<Button fullWidth size="lg" variant="outline" />}
              >
                Cancel
              </AlertDialog.Close>
              <Button
                fullWidth
                onClick={() => {
                  onOpenChange(false);
                  onConfirm();
                }}
                size="lg"
                variant={destructive ? "destructive" : "default"}
              >
                {actionLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

const STARTING = ":is([data-starting-style])";
const ENDING = ":is([data-ending-style])";

const styles = stylex.create({
  actions: {
    display: "flex",
    flexShrink: 0,
    gap: 12,
    paddingInline: layout.spaceLarge,
  },
  body: {
    paddingBottom: layout.spaceMedium,
    paddingInline: layout.spaceLarge,
  },
  content: {
    minHeight: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
  message: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    padding: `20px ${layout.spaceLarge} ${layout.spaceLarge}`,
  },
  slide: {
    transform: {
      [STARTING]: "translateY(100%)",
      [ENDING]: "translateY(100%)",
      default: "none",
    },
  },
});
