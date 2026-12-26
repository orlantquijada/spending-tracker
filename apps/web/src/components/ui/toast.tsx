import { Toast } from "@base-ui/react/toast";
import * as stylex from "@stylexjs/stylex";
import { CircleCheck, Info, OctagonX, X } from "lucide-react";
import { colors, fonts, text } from "@/styles/tokens.stylex";
import { IconButton } from "./icon-button";

export interface ToastMessage {
  description?: string;
  title: string;
  variant?: "info" | "success" | "error";
}

const manager = Toast.createToastManager();
const icons: Record<string, typeof Info> = {
  error: OctagonX,
  info: Info,
  success: CircleCheck,
};

export function toast({ description, title, variant = "info" }: ToastMessage) {
  return manager.add({ description, title, type: variant });
}

export function dismissToast() {
  manager.close();
}

export function Toaster() {
  return (
    <Toast.Provider toastManager={manager}>
      <Notifications />
    </Toast.Provider>
  );
}

function Notifications() {
  const { toasts } = Toast.useToastManager();
  return (
    <Toast.Portal>
      <Toast.Viewport {...stylex.props(styles.viewport)}>
        {toasts.map((message) => {
          const Icon = icons[message.type ?? "info"] ?? Info;
          return (
            <Toast.Root
              key={message.id}
              swipeDirection={["up", "right"]}
              toast={message}
              {...stylex.props(styles.toast)}
            >
              <Toast.Content {...stylex.props(styles.content)}>
                <Icon
                  aria-hidden
                  size={16}
                  {...stylex.props(
                    styles.icon,
                    message.type === "error" && styles.error
                  )}
                />
                <div {...stylex.props(styles.message)}>
                  <Toast.Title {...stylex.props(styles.title)} />
                  <Toast.Description {...stylex.props(styles.description)} />
                </div>
                <Toast.Close
                  render={
                    <IconButton
                      icon={X}
                      label="Dismiss notification"
                      size="sm"
                    />
                  }
                />
              </Toast.Content>
            </Toast.Root>
          );
        })}
      </Toast.Viewport>
    </Toast.Portal>
  );
}

const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";
const STARTING = ":is([data-starting-style])";
const ENDING = ":is([data-ending-style])";
const EXPANDED =
  ":is([data-expanded]:not([data-starting-style]):not([data-ending-style]))";
const HEIGHT = "var(--toast-frontmost-height, var(--toast-height, 0px))";
const SCALE = "max(0, 1 - var(--toast-index) * 0.1)";
const OFFSET =
  "calc(var(--toast-offset-y) + var(--toast-index) * 12px + var(--toast-swipe-movement-y, 0px))";

const styles = stylex.create({
  content: {
    alignItems: "center",
    display: "flex",
    gap: 12,
    height: "100%",
    opacity: { ":is([data-behind]:not([data-expanded]))": 0, default: 1 },
    overflow: "hidden",
    padding: 16,
    transitionDuration: { default: "250ms", [REDUCED_MOTION]: "0ms" },
    transitionProperty: "opacity",
  },
  description: { color: colors.mutedForeground },
  error: { color: colors.destructive },
  icon: { flexShrink: 0 },
  message: {
    display: "flex",
    flex: 1,
    flexDirection: "column",
    gap: 4,
    maxHeight: "35dvh",
    minWidth: 0,
    overflowWrap: "anywhere",
    overflowY: "auto",
  },
  title: {
    fontSize: text.smallSize,
    fontWeight: 500,
    lineHeight: text.smallLine,
  },
  toast: {
    "::after": {
      bottom: "100%",
      content: '""',
      height: 13,
      left: 0,
      position: "absolute",
      width: "100%",
    },
    backgroundColor: colors.popover,
    borderColor: colors.border,
    borderRadius: 12,
    borderStyle: "solid",
    borderWidth: 1,
    boxShadow:
      "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
    color: colors.popoverForeground,
    fontFamily: fonts.sans,
    fontSize: text.smallSize,
    height: { [EXPANDED]: "var(--toast-height)", default: HEIGHT },
    lineHeight: text.smallLine,
    opacity: {
      [STARTING]: 0,
      [ENDING]: 0,
      ":is([data-limited])": 0,
      default: 1,
    },
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    pointerEvents: "auto",
    position: "absolute",
    right: 0,
    top: 0,
    transform: {
      [EXPANDED]: `translateX(var(--toast-swipe-movement-x, 0px)) translateY(${OFFSET})`,
      [STARTING]: "translateY(-150%)",
      [ENDING]: "translateY(calc(var(--toast-swipe-movement-y, 0px) - 150%))",
      ":is([data-ending-style][data-swipe-direction=right])":
        "translateX(calc(var(--toast-swipe-movement-x, 0px) + 150%))",
      default: `translateX(var(--toast-swipe-movement-x, 0px)) translateY(calc(var(--toast-swipe-movement-y, 0px) + var(--toast-index) * 12px + (1 - ${SCALE}) * ${HEIGHT})) scale(${SCALE})`,
    },
    transformOrigin: "top",
    transitionDuration: { default: "500ms", [REDUCED_MOTION]: "0ms" },
    transitionProperty: "transform, opacity, height",
    transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
    width: "100%",
    zIndex: "calc(1000 - var(--toast-index))",
  },
  viewport: {
    left: {
      "@media (min-width: 640px)": "auto",
      default: "max(16px, env(safe-area-inset-left))",
    },
    marginInline: { "@media (min-width: 640px)": 0, default: "auto" },
    maxWidth: 384,
    outlineStyle: "none",
    pointerEvents: "none",
    position: "fixed",
    right: "max(16px, env(safe-area-inset-right))",
    top: "max(16px, env(safe-area-inset-top))",
    width: { "@media (min-width: 640px)": "100%", default: "auto" },
    zIndex: 1100,
  },
});
