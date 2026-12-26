import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { useCategoryColor } from "@/lib/category-color";
import type { Budget } from "@/lib/use-budgets";
import { budgetState } from "@/shared/budgets";
import { formatPeso } from "@/shared/format";
import { CategoryBadge } from "./category-tile";
import { Row, RowText } from "./ui/list";
import { Progress } from "./ui/progress";
import { Text } from "./ui/text";

/** A budget in a list: its category, what's left, and how much is used. */
export function BudgetRow({
  budget,
  onPress,
}: {
  budget: Budget;
  onPress: () => void;
}) {
  const { theme } = useUnistyles();
  const colorOf = useCategoryColor();
  const { over, share, text } = budgetState(budget);
  return (
    <Row onPress={onPress}>
      <CategoryBadge category={budget} />
      <View style={styles.middle}>
        <View style={styles.line}>
          <RowText title={budget.name} />
          <Text numeric tone={over ? "destructive" : "default"}>
            {text}
          </Text>
        </View>
        <View style={styles.line}>
          <Progress
            color={over ? theme.colors.destructive : colorOf(budget.color)}
            share={share}
          />
        </View>
        <Text numeric tone="muted" variant="caption">
          {formatPeso(budget.spent)} of {formatPeso(budget.amount)}
        </Text>
      </View>
    </Row>
  );
}

const styles = StyleSheet.create({
  line: { alignItems: "center", flexDirection: "row", gap: 12 },
  middle: { flex: 1, gap: 6 },
});
