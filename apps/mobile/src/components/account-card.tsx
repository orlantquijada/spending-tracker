import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { accountColor, cardDue } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { AccountIcon } from "./account-badge";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

/** An account as a card of its color, with what a credit card needs next. */
export function AccountCard({
  account,
  wide,
}: {
  account: Account;
  /** One left over fills its row. */
  wide: boolean;
}) {
  const { _id: id, balance, card, color, name, type } = account;
  const { theme } = useUnistyles();
  const today = useToday();
  const due = card && cardDue(card, today);
  const fill = accountColor(color);
  const money = formatPeso(balance);
  return (
    <View style={[accountGrid.cell, wide && accountGrid.wide]}>
      <PressableScale
        accessibilityRole="button"
        onPress={() =>
          router.push({ params: { id }, pathname: "/accounts/[id]" })
        }
        style={[styles.card, { backgroundColor: fill }]}
      >
        <View style={styles.top}>
          <AccountIcon
            color={theme.colors.heroForeground}
            size={20}
            type={type}
          />
          <Text
            numberOfLines={2}
            style={styles.name}
            tone="hero"
            variant="label"
          >
            {name}
          </Text>
        </View>
        {due ? (
          <View style={due.late && styles.late}>
            <Text
              style={due.late && [styles.lateText, { color: fill }]}
              tone="hero"
              variant="caption"
            >
              {due.text}
            </Text>
          </View>
        ) : null}
        <View style={styles.money}>
          <Text
            numeric
            tone="hero"
            // Longer than ₱999,999.99 needs the smaller size to fit.
            variant={money.length > 11 ? "body" : "heading"}
          >
            {money}
          </Text>
          {card ? (
            <Text numeric tone="hero" variant="caption">
              {formatPeso(card.available)} available
            </Text>
          ) : null}
        </View>
      </PressableScale>
    </View>
  );
}

// Percent widths with a gap overflow the row, so each cell pads its card and
// the grid pulls its edges back out.
const HALF_GAP = 4;
export const accountGrid = StyleSheet.create({
  cell: { padding: HALF_GAP, width: "50%" },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -HALF_GAP },
  wide: { width: "100%" },
});

const styles = StyleSheet.create((theme) => ({
  card: {
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    flexGrow: 1,
    gap: theme.spacing.small,
    minHeight: 104,
    padding: 14,
  },
  // Red wouldn't show on every color, so late ones turn inside out.
  late: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.heroForeground,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lateText: { fontFamily: theme.typography.semibold },
  money: { marginTop: "auto" },
  name: { flex: 1 },
  top: { flexDirection: "row", gap: 8 },
}));
