import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { House, ReceiptText, WalletCards } from "lucide-react";
import { colors, layout, text } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/_tabs")({ component: TabsLayout });

const tabs = [
  { icon: House, label: "Home", to: "/" },
  { icon: WalletCards, label: "Accounts", to: "/accounts" },
  { icon: ReceiptText, label: "Transactions", to: "/transactions" },
] as const;

function TabsLayout() {
  return (
    <>
      <main {...stylex.props(styles.main)}>
        <Outlet />
      </main>
      <nav aria-label="Tabs" {...stylex.props(styles.bar)}>
        {tabs.map(({ icon: Icon, label, to }) => (
          <Link key={to} to={to} {...stylex.props(styles.tab)}>
            <span {...stylex.props(styles.icon)}>
              <Icon aria-hidden size={22} />
            </span>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

const styles = stylex.create({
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
    borderRadius: 999,
    display: "flex",
    height: 28,
    justifyContent: "center",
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
