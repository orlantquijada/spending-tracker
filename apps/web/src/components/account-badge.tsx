import * as stylex from "@stylexjs/stylex";
import {
  Banknote,
  ChartPie,
  CreditCard,
  Handshake,
  Landmark,
  PiggyBank,
} from "lucide-react";
import { accountColor } from "@/shared/accounts";
import { colors } from "@/styles/tokens.stylex";

const icons = {
  budgets: ChartPie,
  credit: CreditCard,
  debit: Landmark,
  goal: PiggyBank,
  loan: Handshake,
} as const;

/** The icon for a type of account, in the color of the text around it. */
export function AccountIcon({ size, type }: { size: number; type: string }) {
  const Icon = icons[type as keyof typeof icons] ?? Banknote;
  return <Icon aria-hidden size={size} />;
}

/** An account's icon, or the budgets' one. Solid, because a tint means a
 * category. Goals, loans, and budgets have no color. */
export function AccountBadge({
  color,
  size = 40,
  type,
}: {
  color?: number;
  size?: number;
  type: string;
}) {
  return (
    <span
      {...stylex.props(
        styles.badge(size),
        color !== undefined && styles.solid(accountColor(color))
      )}
    >
      <AccountIcon size={Math.round(size / 2)} type={type} />
    </span>
  );
}

const styles = stylex.create({
  badge: (size: number) => ({
    alignItems: "center",
    backgroundColor: colors.muted,
    borderRadius: size * 0.3,
    color: colors.foreground,
    display: "flex",
    flexShrink: 0,
    height: size,
    justifyContent: "center",
    width: size,
  }),
  solid: (backgroundColor: string) => ({
    backgroundColor,
    color: colors.heroForeground,
  }),
});
