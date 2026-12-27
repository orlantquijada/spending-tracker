import { router, Stack } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { CategoryBadge } from "@/components/category-tile";
import { EmptyList } from "@/components/empty-list";
import { ProgressRow } from "@/components/progress-row";
import { Screen } from "@/components/screen";
import { IconButton } from "@/components/ui/icon-button";
import { List } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useShadeOf } from "@/lib/category-color";
import { useBudgets } from "@/lib/use-budgets";
import { useToday } from "@/lib/use-today";
import { budgetState, formatPeriod, groupBudgets } from "@/shared/budgets";
import { formatPeso } from "@/shared/format";

const add = () => router.push("/budgets/new");

export default function BudgetsScreen() {
  const today = useToday();
  const shadeOf = useShadeOf();
  const budgets = useBudgets();
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton icon="add" label="Add budget" onPress={add} />
          ),
        }}
      />
      {groupBudgets(budgets ?? []).map((group) => (
        <View key={group.key} style={styles.group}>
          <View>
            <Text tone="muted" variant="label">
              {formatPeriod(group, today)}
            </Text>
            {group.budgets.length > 1 ? (
              <View style={styles.total}>
                <Text
                  numeric
                  tone={budgetState(group).over ? "destructive" : "default"}
                  variant="heading"
                >
                  {budgetState(group).text}
                </Text>
                <Text numeric tone="muted" variant="small">
                  of {formatPeso(group.amount)}
                </Text>
              </View>
            ) : null}
          </View>
          <List>
            {group.budgets.map((budget) => (
              <ProgressRow
                badge={<CategoryBadge category={budget} />}
                caption={`${formatPeso(budget.spent)} of ${formatPeso(budget.amount)}`}
                color={shadeOf("bar", budget.color)}
                key={budget._id}
                late={budgetState(budget).over}
                name={budget.name}
                onPress={() =>
                  router.push({
                    params: { id: budget._id },
                    pathname: "/budgets/[id]",
                  })
                }
                share={budgetState(budget).share}
                text={budgetState(budget).text}
              />
            ))}
          </List>
        </View>
      ))}
      {budgets?.length === 0 ? (
        <EmptyList action="Add budget" onPress={add}>
          Set a limit for a category, and see what's left of it as you spend.
        </EmptyList>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
  total: {
    alignItems: "baseline",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.small,
  },
}));
