import * as stylex from "@stylexjs/stylex";
import { Banknote, CreditCard, Landmark } from "lucide-react";
import { colors } from "@/styles/tokens.stylex";

const icons = { credit: CreditCard, debit: Landmark } as const;

/** An account's icon. Neutral, because color means a category. */
export function AccountBadge({
  size = 40,
  type,
}: {
  size?: number;
  type: string;
}) {
  const Icon = icons[type as keyof typeof icons] ?? Banknote;
  return (
    <span {...stylex.props(styles.badge(size))}>
      <Icon aria-hidden size={Math.round(size / 2)} />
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
});
