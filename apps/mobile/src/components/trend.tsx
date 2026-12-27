import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import {
  formatCompact,
  formatMonth,
  formatMonthShort,
  formatPeso,
} from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import { Text } from "./ui/text";

const TALLEST = 100;

/** A column for each month, with the last one standing out. */
export function Trend({
  months,
}: {
  months: { amount: number; month: string }[];
}) {
  const today = useToday();
  const hide = useHideMoney();
  const most = Math.max(...months.map(({ amount }) => amount));
  return (
    <View style={styles.chart}>
      {months.map(({ amount, month }, i) => {
        const last = i === months.length - 1;
        const tone = last ? "default" : "muted";
        return (
          <View
            accessibilityLabel={hide(
              `${formatMonth(month, today)}: ${formatPeso(amount)}`
            )}
            accessible
            key={month}
            style={styles.month}
          >
            <View style={styles.plot}>
              <Text numberOfLines={1} numeric tone={tone} variant="caption">
                {`₱${formatCompact(amount)}`}
              </Text>
              <View
                style={[
                  styles.bar,
                  last && styles.last,
                  { height: most > 0 ? (amount / most) * TALLEST : 0 },
                ]}
              />
            </View>
            <Text style={styles.name} tone={tone} variant="caption">
              {formatMonthShort(month)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    backgroundColor: theme.colors.mutedForeground,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    opacity: 0.5,
    width: 24,
  },
  chart: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    flexDirection: "row",
    paddingHorizontal: theme.spacing.small,
    paddingVertical: theme.spacing.medium,
  },
  last: { backgroundColor: theme.colors.accent, opacity: 1 },
  month: { flex: 1 },
  name: { paddingTop: 6, textAlign: "center" },
  plot: {
    alignItems: "center",
    borderBottomColor: theme.colors.border,
    borderBottomWidth: 1,
    gap: 4,
    // Room for an amount over the tallest bar.
    height: TALLEST + 21,
    justifyContent: "flex-end",
  },
}));
