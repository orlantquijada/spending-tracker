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
import { MAX_NAME } from "@/shared/categories";
import type { GoalDraft } from "@/shared/goals";
import { EMPTY_GOAL, ENDS, inAYear, paceText, readGoal } from "@/shared/goals";
import { stack } from "@/styles/stack";

export function GoalForm({
  initial = EMPTY_GOAL,
  onSave,
  pending,
  saved = 0,
}: {
  initial?: GoalDraft;
  onSave: (goal: NonNullable<ReturnType<typeof readGoal>>) => void;
  pending: boolean;
  saved?: number;
}) {
  const today = useToday();
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<GoalDraft>) => setDraft({ ...draft, ...patch });
  const goal = readGoal(draft);
  const pace = paceText(draft, initial, saved, today);
  return (
    <Form onSave={goal && (() => onSave(goal))} pending={pending}>
      <Field label="Name">
        <Input
          maxLength={MAX_NAME}
          onValueChange={(name) => set({ name })}
          value={draft.name}
        />
      </Field>
      <Field label="Target">
        <AmountInput
          onValueChange={(target) => set({ target })}
          value={draft.target}
        />
      </Field>
      <div {...stylex.props(stack.small)}>
        <Text variant="label">End date</Text>
        <Segmented
          label="End date"
          onChange={(end) =>
            set({
              endDate:
                end === "date" ? (draft.endDate ?? inAYear(today)) : undefined,
            })
          }
          options={[...ENDS]}
          value={draft.endDate ? "date" : "none"}
        />
        {draft.endDate ? (
          <div>
            <DateField
              label="End date"
              onChange={(endDate) => set({ endDate })}
              range="future"
              value={draft.endDate}
            />
          </div>
        ) : null}
        {pace ? (
          <Text as="p" tone="muted" variant="small">
            {pace}
          </Text>
        ) : null}
      </div>
    </Form>
  );
}
