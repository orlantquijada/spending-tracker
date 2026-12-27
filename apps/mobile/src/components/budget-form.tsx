import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import type { BudgetDraft } from "@/shared/budgets";
import {
  EMPTY_BUDGET,
  formatPeriod,
  MAX_COUNT,
  PERIODS,
  readBudget,
  readEvery,
  startOf,
  UNITS,
} from "@/shared/budgets";
import { periodOf } from "@/shared/dates";
import { AmountInput } from "./amount-input";
import { DateField } from "./date-field";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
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
  const every = readEvery(draft);
  const start = startOf(draft, today);
  return (
    <>
      <Field label="Limit">
        <FieldLabel />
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
            <FieldLabel />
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
            value={start}
          />
        </View>
        <Text tone="muted" variant="small">
          {every
            ? `This period: ${formatPeriod(periodOf(start, every, today), today)}`
            : `Enter a number from 1 to ${MAX_COUNT[draft.unit]}.`}
        </Text>
      </View>
      <Button
        disabled={!(budget && onSave)}
        fullWidth
        loading={pending}
        onPress={() => {
          if (budget) {
            onSave?.(budget);
          }
        }}
        size="lg"
      >
        Save
      </Button>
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
