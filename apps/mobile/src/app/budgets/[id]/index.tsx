import { useMutation, useQuery } from "convex/react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { DaySection } from "@/components/day-section";
import { Screen } from "@/components/screen";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Progress } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useShadeOf } from "@/lib/category-color";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { budgetState, formatPeriod } from "@/shared/budgets";
import { dayAfter, dayBefore } from "@/shared/dates";
import { formatPeso } from "@/shared/format";
import { groupByDay } from "@/shared/transactions";

export default function BudgetScreen() {
  const { id } = useLocalSearchParams<{ id: Id<"budgets"> }>();
  const today = useToday();
  // A day in the period to show. None means now.
  const [picked, setPicked] = useState<string | null>(null);
  const { theme } = useUnistyles();
  const shadeOf = useShadeOf();
  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const budget = useQuery(api.budgets.get, { day: picked ?? today, id });
  if (!budget) {
    return (
      <Screen>
        {budget === null ? (
          <Text tone="muted">This budget was deleted.</Text>
        ) : null}
      </Screen>
    );
  }
  const show = (next: string) => setPicked(next >= today ? null : next);
  const { over, share, text } = budgetState(budget);
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.actions}>
              <DeleteButton id={id} />
              <IconButton
                icon="edit"
                label="Edit budget"
                onPress={() =>
                  router.push({
                    params: { id },
                    pathname: "/budgets/[id]/edit",
                  })
                }
              />
            </View>
          ),
          title: budget.name,
        }}
      />
      <View style={styles.card}>
        <View style={styles.period}>
          <IconButton
            icon="chevron_left"
            label="Previous period"
            onPress={() => show(dayBefore(budget.from))}
          />
          <Text variant="label">{formatPeriod(budget, today)}</Text>
          <IconButton
            disabled={budget.to >= today}
            icon="chevron_right"
            label="Next period"
            onPress={() => show(dayAfter(budget.to))}
          />
        </View>
        <Text numeric tone={over ? "destructive" : "default"} variant="title">
          {text}
        </Text>
        <Progress
          color={over ? theme.colors.destructive : shadeOf("bar", budget.color)}
          share={share}
          thick
        />
        <Text numeric tone="muted" variant="small">
          {formatPeso(budget.spent)} spent of {formatPeso(budget.amount)}
        </Text>
      </View>
      {groupByDay(budget.rows).map((group) => (
        <DaySection
          accounts={accounts}
          categories={categories}
          date={group.date}
          key={group.date}
          rows={group.rows}
        />
      ))}
      {budget.rows.length === 0 ? (
        <Text style={styles.empty} tone="muted" variant="small">
          Nothing spent in this period.
        </Text>
      ) : null}
    </Screen>
  );
}

function DeleteButton({ id }: { id: Id<"budgets"> }) {
  const remove = useMutation(api.budgets.remove);
  const goBack = useGoBack();
  const { run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton
        icon="delete"
        label="Delete budget"
        onPress={() => setAsking(true)}
      />
      <Dialog
        actionLabel="Delete"
        description="Its transactions stay."
        destructive
        // Leaves first: the budget disappears before the delete finishes.
        onConfirm={() => {
          goBack();
          run(() => remove({ id }));
        }}
        onOpenChange={setAsking}
        open={asking}
        title="Delete this budget?"
      />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: { flexDirection: "row" },
  card: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: theme.spacing.small,
    padding: theme.spacing.medium,
  },
  empty: { textAlign: "center" },
  period: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: -theme.spacing.small,
  },
}));
