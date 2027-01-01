import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useShadeOf } from "@/lib/category-color";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { cardDue } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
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
  const { _id: id, balance, card, color, name, setAside, type } = account;
  const shadeOf = useShadeOf();
  const today = useToday();
  const due = card && cardDue(card, today);
  const fill = shadeOf("card", color);
  const ink = shadeOf("ink", color);
  const hide = useHideMoney();
  const money = hide(formatPeso(balance));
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
          <AccountIcon color={ink} size={20} type={type} />
          <Text
            numberOfLines={2}
            style={[styles.name, { color: ink }]}
            variant="label"
          >
            {name}
          </Text>
        </View>
        {due ? (
          <View style={due.late && [styles.late, { backgroundColor: ink }]}>
            <Text
              style={[
                { color: due.late ? fill : ink },
                due.late && styles.lateText,
              ]}
              variant="caption"
            >
              {due.text}
            </Text>
          </View>
        ) : null}
        <View style={styles.money}>
          <Text
            numeric
            style={{ color: ink }}
            // Longer than ₱999,999.99 needs the smaller size to fit.
            variant={money.length > 11 ? "body" : "heading"}
          >
            {money}
          </Text>
          {card ? (
            <Text numeric style={{ color: ink }} variant="caption">
              {formatPeso(card.available)} available
            </Text>
          ) : null}
          {setAside > 0 ? (
            <Text numeric style={{ color: ink }} variant="caption">
              {formatPeso(setAside)} set aside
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
    borderRadius: theme.radiusTile,
    flexGrow: 1,
    gap: theme.spacing.small,
    minHeight: 104,
    padding: 14,
  },
  // Red wouldn't show on every color, so late ones turn inside out.
  late: {
    alignSelf: "flex-start",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lateText: { fontFamily: theme.typography.semibold },
  money: { marginTop: "auto" },
  name: { flex: 1 },
  top: { flexDirection: "row", gap: 8 },
}));
