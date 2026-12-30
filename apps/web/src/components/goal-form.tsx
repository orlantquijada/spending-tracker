import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { AccountPicker } from "@/components/account-picker";
import { AmountInput } from "@/components/amount-input";
import { ChooseAccount } from "@/components/choose-row";
import { DateField } from "@/components/date-field";
import { Form } from "@/components/form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { MAX_NAME } from "@/shared/categories";
import type { GoalDraft } from "@/shared/goals";
import {
  EMPTY_GOAL,
  ENDS,
  inAYear,
  paceText,
  readGoal,
  readSaved,
  savingsAccounts,
} from "@/shared/goals";
import { stack } from "@/styles/stack";

/** A new goal, which can start with money from one of `accounts`, or the
 * details of a saved one. */
export function GoalForm({
  accounts,
  initial = EMPTY_GOAL,
  onSave,
  pending,
  saved = 0,
}: {
  /** Only for a new goal. */
  accounts?: Account[];
  initial?: GoalDraft;
  onSave: (goal: NonNullable<ReturnType<typeof readGoal>>) => void;
  pending: boolean;
  saved?: number;
}) {
  const today = useToday();
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<GoalDraft>) => setDraft({ ...draft, ...patch });
  const [picking, setPicking] = useState(false);
  const goal = readGoal(draft);
  const already = readSaved(draft) ?? 0;
  const pace = paceText(draft, initial, saved + already, today);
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
      {accounts ? (
        <div {...stylex.props(stack.small)}>
          <Field label="Already saved (optional)">
            <AmountInput
              onValueChange={(typed) => set({ saved: typed })}
              value={draft.saved ?? ""}
            />
          </Field>
          {already > 0 ? (
            <ChooseAccount
              account={accounts.find(({ _id }) => _id === draft.from)}
              detail="Moves from this account"
              onClick={() => setPicking(true)}
            />
          ) : null}
          <AccountPicker
            accounts={savingsAccounts(accounts)}
            onChange={(from) => set({ from })}
            onOpenChange={setPicking}
            open={picking}
            value={draft.from}
          />
        </div>
      ) : null}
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
