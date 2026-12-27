import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { AmountInput } from "@/components/amount-input";
import { DateField } from "@/components/date-field";
import { Form } from "@/components/form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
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
import { stack } from "@/styles/stack";
import { layout } from "@/styles/tokens.stylex";

/** A budget's limit and period. The page around it picks the category. */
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
    <Form onSave={budget && onSave && (() => onSave(budget))} pending={pending}>
      <Field label="Limit">
        <AmountInput
          onValueChange={(amount) => set({ amount })}
          value={draft.amount}
        />
      </Field>
      <div {...stylex.props(stack.small)}>
        <Text variant="label">Period</Text>
        <Segmented
          label="Period"
          onChange={(period) => set({ period })}
          options={[...PERIODS]}
          value={draft.period}
        />
      </div>
      {draft.period === "custom" ? (
        <div {...stylex.props(styles.every)}>
          <Field label="Every">
            <Input
              inputMode="numeric"
              maxLength={3}
              onValueChange={(count) => set({ count })}
              placeholder={`1 to ${MAX_COUNT[draft.unit]}`}
              value={draft.count}
            />
          </Field>
          <Segmented
            label="Unit"
            onChange={(unit) => set({ unit })}
            options={[...UNITS]}
            value={draft.unit}
          />
        </div>
      ) : null}
      <div {...stylex.props(stack.small)}>
        <Text variant="label">Counts from</Text>
        <div>
          <DateField
            label="Counts from"
            onChange={(startDate) => set({ startDate })}
            range="any"
            value={startOf(draft, today)}
          />
        </div>
        <Text as="p" tone="muted" variant="small">
          {periodText(draft, today)}
        </Text>
      </div>
    </Form>
  );
}

const styles = stylex.create({
  every: {
    alignItems: "end",
    display: "grid",
    gap: layout.spaceMedium,
    gridTemplateColumns: "88px 1fr",
  },
});
