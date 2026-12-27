import * as stylex from "@stylexjs/stylex";
import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  ChartPie,
  CreditCard,
  Handshake,
  Landmark,
  PiggyBank,
} from "lucide-react";
import { shadeOf } from "@/lib/category-color";
import type { AccountType } from "@/shared/accounts";
import { colors } from "@/styles/tokens.stylex";

type Type = AccountType | "budgets";

/** An account from a newer server can have a type this version lacks. */
const icons: Partial<Record<Type, LucideIcon>> = {
  budgets: ChartPie,
  credit: CreditCard,
  debit: Landmark,
  goal: PiggyBank,
  loan: Handshake,
};

/** The icon for a type of account, in the color of the text around it. */
export function AccountIcon({
  size,
  type,
}: {
  size: number;
  type: Type | undefined;
}) {
  const Icon = (type && icons[type]) ?? Banknote;
  return <Icon aria-hidden size={size} />;
}

/** An account's icon, or the budgets' one. Goals, loans, and budgets have no
 * color. */
export function AccountBadge({
  color,
  size = 40,
  type,
}: {
  color?: number;
  size?: number;
  type: Type | undefined;
}) {
  return (
    <span
      {...stylex.props(
        styles.badge(size),
        color !== undefined &&
          styles.fill(shadeOf("card", color), shadeOf("ink", color))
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
  fill: (backgroundColor: string, color: string) => ({
    backgroundColor,
    color,
  }),
});
