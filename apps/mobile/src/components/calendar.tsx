import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import {
  formatCompact,
  formatDate,
  formatPeso,
  WEEKDAYS,
} from "@/shared/format";
import { useHidden, useHideMoney } from "@/shared/hide-amounts";
import type { DaySums } from "@/shared/stats";
import { weeksOf } from "@/shared/stats";
import { Text } from "./ui/text";

/** A month of days, each with what came in and went out. */
export function Calendar({
  days,
  month,
  onPick,
  picked,
}: {
  days: Map<string, DaySums>;
  month: string;
  onPick: (date: string) => void;
  picked: string | undefined;
}) {
  const today = useToday();
  const hidden = useHidden();
  const hide = useHideMoney();
  const short = (centavos: number) =>
    hidden ? "•••" : formatCompact(centavos);
  return (
    <View style={styles.weeks}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.week}
      >
        {WEEKDAYS.map((name) => (
          <View key={name} style={styles.cell}>
            <Text tone="muted" variant="caption">
              {name}
            </Text>
          </View>
        ))}
      </View>
      {weeksOf(month).map((week, i) => (
        <View key={week.find(Boolean)} style={styles.week}>
          {week.map((date, weekday) => {
            if (!date) {
              // biome-ignore lint/suspicious/noArrayIndexKey: a blank is only its place.
              return <View key={`${i} ${weekday}`} style={styles.cell} />;
            }
            const { income = 0, spending = 0 } = days.get(date) ?? {};
            const future = date > today;
            return (
              <Pressable
                accessibilityLabel={[
                  formatDate(date, today),
                  income > 0 && hide(`earned ${formatPeso(income)}`),
                  spending > 0 && hide(`spent ${formatPeso(spending)}`),
                ]
                  .filter(Boolean)
                  .join(", ")}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: future,
                  selected: date === picked,
                }}
                disabled={future}
                key={date}
                onPress={() => onPick(date)}
                style={[
                  styles.cell,
                  styles.day,
                  date === picked && styles.picked,
                ]}
              >
                <View style={[styles.number, date === today && styles.today]}>
                  <Text
                    style={date === today && styles.todayText}
                    tone={future ? "muted" : "default"}
                    variant="label"
                  >
                    {Number(date.slice(8))}
                  </Text>
                </View>
                {income > 0 ? (
                  <Text
                    numberOfLines={1}
                    numeric
                    tone="income"
                    variant="caption"
                  >
                    +{short(income)}
                  </Text>
                ) : null}
                {spending > 0 ? (
                  <Text numberOfLines={1} numeric variant="caption">
                    −{short(spending)}
                  </Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  cell: { alignItems: "center", flex: 1 },
  day: { borderRadius: 12, minHeight: 64, paddingVertical: 4 },
  number: {
    alignItems: "center",
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    minWidth: 24,
  },
  picked: { backgroundColor: theme.colors.muted },
  today: { backgroundColor: theme.colors.primary },
  todayText: { color: theme.colors.primaryForeground },
  week: { flexDirection: "row" },
  weeks: { marginHorizontal: -theme.spacing.small },
}));
