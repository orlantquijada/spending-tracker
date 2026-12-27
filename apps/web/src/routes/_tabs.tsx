import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  ChartColumn,
  House,
  ListTodo,
  ReceiptText,
  WalletCards,
} from "lucide-react";
import { OfflineNotice } from "@/components/offline-notice";
import { useToday } from "@/lib/use-today";
import { useTodos } from "@/shared/use-todos";
import { colors, layout, text } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/_tabs")({ component: TabsLayout });

const tabs = [
  { icon: House, label: "Home", to: "/" },
  { icon: WalletCards, label: "Accounts", to: "/accounts" },
  { icon: ListTodo, label: "To do", to: "/to-do" },
  { icon: ReceiptText, label: "Transactions", to: "/transactions" },
  { icon: ChartColumn, label: "Stats", to: "/stats" },
] as const;

function TabsLayout() {
  const waiting = useTodos(useToday())?.length ?? 0;
  return (
    <>
      <main {...stylex.props(styles.main)}>
        <OfflineNotice />
        <Outlet />
      </main>
      <nav aria-label="Tabs" {...stylex.props(styles.bar)}>
        {tabs.map(({ icon: Icon, label, to }) => (
          <Link
            key={to}
            to={to}
            {...stylex.props(stylex.defaultMarker(), styles.tab)}
          >
            <span {...stylex.props(styles.icon)}>
              <Icon aria-hidden size={22} />
              {to === "/to-do" && waiting > 0 ? (
                <span
                  aria-label={`${waiting} waiting`}
                  role="img"
                  {...stylex.props(styles.badge)}
                >
                  {String(waiting)}
                </span>
              ) : null}
            </span>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

const OPEN_TAB = `color-mix(in srgb, ${colors.accent} 14%, transparent)`;

const styles = stylex.create({
  badge: {
    backgroundColor: colors.destructive,
    borderRadius: 999,
    color: colors.destructiveForeground,
    insetInlineStart: "50%",
    marginInlineStart: 4,
    minWidth: 16,
    paddingInline: 4,
    position: "absolute",
    textAlign: "center",
    top: -2,
  },
  bar: {
    backgroundColor: colors.card,
    borderTopColor: colors.border,
    borderTopStyle: "solid",
    borderTopWidth: 1,
    bottom: 0,
    display: "flex",
    // Covers the home indicator, which the page pads.
    marginBottom: "calc(-1 * env(safe-area-inset-bottom))",
    paddingBottom: "env(safe-area-inset-bottom)",
    paddingTop: 6,
    position: "sticky",
    zIndex: 2,
  },
  icon: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [stylex.when.ancestor(":is([aria-current=page])")]: OPEN_TAB,
    },
    borderRadius: 999,
    display: "flex",
    height: 28,
    justifyContent: "center",
    position: "relative",
    width: 56,
  },
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: layout.spaceMedium,
    padding: layout.spaceMedium,
  },
  tab: {
    alignItems: "center",
    color: {
      ":is([aria-current=page])": colors.accent,
      default: colors.mutedForeground,
    },
    display: "flex",
    flexBasis: 0,
    flexDirection: "column",
    flexGrow: 1,
    fontSize: text.captionSize,
    fontWeight: 600,
    lineHeight: text.captionLine,
    minHeight: 52,
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    textDecoration: "none",
  },
});
