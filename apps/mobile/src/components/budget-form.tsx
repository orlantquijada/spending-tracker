import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import type { BudgetDraft } from "@/shared/budgets";
import {
  EMPTY_BUDGET,
  MAX_COUNT,
  PERIODS,
  periodText,
  readBudget,
  startOf,
  UNITS,
} from "@/shared/budgets";
import { AmountInput } from "./amount-input";
import { DateField } from "./date-field";
import { SaveButton } from "./save-button";
import { Field } from "./ui/field";
import { Input } from "./ui/input";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

/** A budget's limit and period. The screen around it picks the category. */
export function BudgetForm({
  initial = EMPTY_BUDGET,
  onSave,
  pending,
}: {
  initial?: BudgetDraft;
  /** Missing until there's a category. */
  onSave?: (budget: NonNullable<ReturnType<typeof readBudget>>) => void;
  pending: boolean;
}) {
  const today = useToday();
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<BudgetDraft>) => setDraft({ ...draft, ...patch });
  const budget = readBudget(draft, today);
  return (
    <>
      <Field label="Limit">
        <AmountInput
          onChangeText={(amount) => set({ amount })}
          value={draft.amount}
        />
      </Field>
      <View style={styles.group}>
        <Text variant="label">Period</Text>
        <Segmented
          onChange={(period) => set({ period })}
          options={[...PERIODS]}
          value={draft.period}
        />
      </View>
      {draft.period === "custom" ? (
        <View style={styles.every}>
          <Field label="Every" style={styles.count}>
            <Input
              inputMode="numeric"
              maxLength={3}
              onChangeText={(count) => set({ count })}
              placeholder={`1 to ${MAX_COUNT[draft.unit]}`}
              value={draft.count}
            />
          </Field>
          <View style={styles.grow}>
            <Segmented
              onChange={(unit) => set({ unit })}
              options={[...UNITS]}
              value={draft.unit}
            />
          </View>
        </View>
      ) : null}
      <View style={styles.group}>
        <Text variant="label">Counts from</Text>
        <View style={styles.date}>
          <DateField
            label="Counts from"
            onChange={(startDate) => set({ startDate })}
            range="any"
            value={startOf(draft, today)}
          />
        </View>
        <Text tone="muted" variant="small">
          {periodText(draft, today)}
        </Text>
      </View>
      <SaveButton
        onSave={budget && onSave && (() => onSave(budget))}
        pending={pending}
      />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  count: { width: 88 },
  date: { flexDirection: "row" },
  every: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: theme.spacing.medium,
  },
  group: { gap: theme.spacing.small },
  grow: { flex: 1 },
}));
