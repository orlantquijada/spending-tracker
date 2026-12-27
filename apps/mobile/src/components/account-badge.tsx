import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { accountColor } from "@/shared/accounts";
import { Icon } from "./ui/icon";

const icons = {
  budgets: "pie_chart",
  credit: "credit_card",
  debit: "account_balance",
  goal: "savings",
  loan: "handshake",
} as const;

/** The icon for a type of account. */
export function AccountIcon({
  color,
  size,
  type,
}: {
  color?: string;
  size: number;
  type: string;
}) {
  const name = icons[type as keyof typeof icons] ?? "payments";
  return <Icon color={color} name={name} size={size} />;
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
  const { theme } = useUnistyles();
  const solid = color !== undefined;
  return (
    <View
      style={[
        styles.badge,
        { borderRadius: size * 0.3, height: size, width: size },
        solid && { backgroundColor: accountColor(color) },
      ]}
    >
      <AccountIcon
        color={solid ? theme.colors.heroForeground : undefined}
        size={Math.round(size / 2)}
        type={type}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  badge: {
    alignItems: "center",
    backgroundColor: theme.colors.muted,
    justifyContent: "center",
  },
}));
