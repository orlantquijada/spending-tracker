import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useShadeOf } from "@/lib/category-color";
import type { AccountType } from "@/shared/accounts";
import type { AndroidSymbol } from "./ui/icon";
import { Icon } from "./ui/icon";

type Type = AccountType | "budgets";

/** An account from a newer server can have a type this version lacks. */
const icons: Partial<Record<Type, AndroidSymbol>> = {
  budgets: "pie_chart",
  credit: "credit_card",
  debit: "account_balance",
  goal: "savings",
  loan: "handshake",
};

/** The icon for a type of account. */
export function AccountIcon({
  color,
  size,
  type,
}: {
  color?: string;
  size: number;
  type: Type | undefined;
}) {
  const name = (type && icons[type]) ?? "payments";
  return <Icon color={color} name={name} size={size} />;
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
  const shadeOf = useShadeOf();
  const colored = color !== undefined;
  return (
    <View
      style={[
        styles.badge,
        { borderRadius: size * 0.3, height: size, width: size },
        colored && { backgroundColor: shadeOf("card", color) },
      ]}
    >
      <AccountIcon
        color={colored ? shadeOf("ink", color) : undefined}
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
