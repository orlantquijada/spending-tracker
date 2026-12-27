import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { AmountInput } from "@/components/amount-input";
import { DateField } from "@/components/date-field";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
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
  const every = readEvery(draft);
  const start = startOf(draft, today);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (budget) {
          onSave?.(budget);
        }
      }}
      {...stylex.props(styles.form)}
    >
      <Field>
        <FieldLabel>Limit</FieldLabel>
        <AmountInput
          onValueChange={(amount) => set({ amount })}
          value={draft.amount}
        />
      </Field>
      <div {...stylex.props(styles.group)}>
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
          <Field>
            <FieldLabel>Every</FieldLabel>
            <Input
              autoComplete="off"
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
      <div {...stylex.props(styles.group)}>
        <Text variant="label">Counts from</Text>
        <div>
          <DateField
            label="Counts from"
            onChange={(startDate) => set({ startDate })}
            range="any"
            value={start}
          />
        </div>
        <Text as="p" tone="muted" variant="small">
          {every
            ? `This period: ${formatPeriod(periodOf(start, every, today), today)}`
            : `Enter a number from 1 to ${MAX_COUNT[draft.unit]}.`}
        </Text>
      </div>
      <Button
        disabled={!(budget && onSave)}
        fullWidth
        loading={pending}
        size="lg"
        type="submit"
      >
        Save
      </Button>
    </form>
  );
}

const styles = stylex.create({
  every: {
    alignItems: "end",
    display: "grid",
    gap: layout.spaceMedium,
    gridTemplateColumns: "88px 1fr",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceLarge,
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
