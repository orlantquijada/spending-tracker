import { router, Stack } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { BudgetRow } from "@/components/budget-row";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { List } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useBudgets } from "@/lib/use-budgets";
import { useToday } from "@/lib/use-today";
import { budgetState, formatPeriod, groupBudgets } from "@/shared/budgets";
import { formatPeso } from "@/shared/format";

const add = () => router.push("/budgets/new");

export default function BudgetsScreen() {
  const today = useToday();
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
          <View style={styles.title}>
            <Text tone="muted" variant="label">
              {formatPeriod(group, today)}
            </Text>
            {group.budgets.length > 1 ? (
              <Text numeric tone="muted" variant="small">
                {budgetState(group).text} of {formatPeso(group.amount)}
              </Text>
            ) : null}
          </View>
          <List>
            {group.budgets.map((budget) => (
              <BudgetRow
                budget={budget}
                key={budget._id}
                onPress={() =>
                  router.push({
                    params: { id: budget._id },
                    pathname: "/budgets/[id]",
                  })
                }
              />
            ))}
          </List>
        </View>
      ))}
      {budgets?.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.center} tone="muted" variant="small">
            Set a limit for a category, and see what's left of it as you spend.
          </Text>
          <Button onPress={add}>Add budget</Button>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: { textAlign: "center" },
  empty: {
    alignItems: "center",
    gap: theme.spacing.medium,
    paddingVertical: theme.spacing.large,
  },
  group: { gap: theme.spacing.small },
  title: {
    flexDirection: "row",
    gap: theme.spacing.small,
    justifyContent: "space-between",
  },
}));
