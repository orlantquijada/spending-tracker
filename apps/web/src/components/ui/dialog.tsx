import { AlertDialog } from "@base-ui/react/alert-dialog";
import * as stylex from "@stylexjs/stylex";
import { layout } from "@/styles/tokens.stylex";
import { Button } from "./button";
import { overlay } from "./sheet";

export interface DialogProps {
  actionLabel: string;
  description?: string;
  destructive?: boolean;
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
}: DialogProps) {
  return (
    <AlertDialog.Root onOpenChange={onOpenChange} open={open}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop {...stylex.props(overlay.backdrop)} />
        <AlertDialog.Viewport {...stylex.props(overlay.viewport)}>
          <AlertDialog.Popup {...stylex.props(overlay.popup, overlay.swipe)}>
            <div {...stylex.props(styles.message)}>
              <AlertDialog.Title {...stylex.props(overlay.title)}>
                {title}
              </AlertDialog.Title>
              {description ? (
                <AlertDialog.Description {...stylex.props(overlay.description)}>
                  {description}
                </AlertDialog.Description>
              ) : null}
            </div>
            <div {...stylex.props(styles.actions)}>
              <AlertDialog.Close
                render={<Button fullWidth size="lg" variant="soft" />}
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

const styles = stylex.create({
  actions: {
    display: "flex",
    flexShrink: 0,
    gap: 12,
    paddingInline: layout.spaceLarge,
  },
  message: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    minHeight: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
    padding: `20px ${layout.spaceLarge} ${layout.spaceLarge}`,
  },
});
