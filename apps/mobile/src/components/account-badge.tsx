import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "./ui/icon";

const icons = {
  budgets: "pie_chart",
  credit: "credit_card",
  debit: "account_balance",
  goal: "savings",
  loan: "handshake",
} as const;

/** An account's icon, or the budgets' one. Neutral, because color means a
 * category. */
export function AccountBadge({
  size = 40,
  type,
}: {
  size?: number;
  type: string;
}) {
  return (
    <View
      style={[
        styles.badge,
        { borderRadius: size * 0.3, height: size, width: size },
      ]}
    >
      <Icon
        name={icons[type as keyof typeof icons] ?? "payments"}
        size={Math.round(size / 2)}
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
