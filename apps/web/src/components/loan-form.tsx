import * as stylex from "@stylexjs/stylex";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { AccountPicker } from "@/components/account-picker";
import { AmountInput } from "@/components/amount-input";
import { DateField } from "@/components/date-field";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { List, Row, RowText } from "@/components/ui/list";
import { Pill } from "@/components/ui/pill";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import type { Id } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { isEveryday } from "@/shared/accounts";
import { MAX_NAME } from "@/shared/categories";
import { MAX_NOTE } from "@/shared/entry";
import type { LoanDraft } from "@/shared/loans";
import {
  DIRECTIONS,
  DUES,
  firstDue,
  loansIn,
  readLoan,
  readSchedule,
} from "@/shared/loans";
import { planText, UNITS } from "@/shared/recurring";
import { layout } from "@/styles/tokens.stylex";

type Draft = LoanDraft<Id<"accounts">>;
type Saved = NonNullable<ReturnType<typeof readLoan<Id<"accounts">>>>;

/** A new loan, or the details of a saved one, which keeps its direction. */
export function LoanForm({
  accounts,
  initial,
  onSave,
  pending,
  saved = false,
}: {
  accounts: Account[];
  initial: Draft;
  onSave: (loan: Saved, direction: Draft["direction"]) => void;
  pending: boolean;
  saved?: boolean;
}) {
  const today = useToday();
  const [draft, setDraft] = useState<Draft>(initial);
  const [picking, setPicking] = useState(false);
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const loan = readLoan(draft, today);
  const lent = draft.direction === "lent";
  const account = accounts.find(({ _id }) => _id === draft.accountId);
  const people = new Set(loansIn(accounts).map(({ person }) => person));
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (loan) {
          onSave(loan, draft.direction);
        }
      }}
      {...stylex.props(styles.form)}
    >
      {saved ? null : (
        <Segmented
          label="Direction"
          onChange={(direction) => set({ direction })}
          options={[...DIRECTIONS]}
          value={draft.direction}
        />
      )}
      <div {...stylex.props(styles.group)}>
        <Field>
          <FieldLabel>{lent ? "Who owes you?" : "Who do you owe?"}</FieldLabel>
          <Input
            autoComplete="off"
            maxLength={MAX_NAME}
            onValueChange={(person) => set({ person })}
            placeholder="Ana"
            value={draft.person}
          />
        </Field>
        {!saved && people.size > 0 ? (
          <div {...stylex.props(styles.wrap)}>
            {[...people].map((person) => (
              <Pill
                aria-pressed={person === draft.person}
                key={person}
                onClick={() => set({ person })}
                selected={person === draft.person}
              >
                {person}
              </Pill>
            ))}
          </div>
        ) : null}
      </div>
      <Field>
        <FieldLabel>Amount</FieldLabel>
        <AmountInput
          onValueChange={(amount) => set({ amount })}
          value={draft.amount}
        />
      </Field>
      <List>
        <Row onClick={() => setPicking(true)}>
          <AccountBadge color={account?.color} type={account?.type ?? ""} />
          <RowText
            detail={lent ? "It came from" : "It went to"}
            title={account?.name ?? "Choose an account"}
          />
          <ChevronRight aria-hidden size={18} />
        </Row>
      </List>
      <Field>
        <Text variant="label">{lent ? "Lent on" : "Borrowed on"}</Text>
        <DateField
          label={lent ? "Lent on" : "Borrowed on"}
          onChange={(date) => set({ date })}
          value={draft.date ?? today}
        />
      </Field>
      <div {...stylex.props(styles.group)}>
        <Text variant="label">When is it due?</Text>
        <Segmented
          label="When is it due?"
          onChange={(due) => set({ due })}
          options={[...DUES]}
          value={draft.due}
        />
        <Due draft={draft} set={set} />
      </div>
      <Field>
        <FieldLabel>Note (optional)</FieldLabel>
        <Input
          autoComplete="off"
          maxLength={MAX_NOTE}
          onValueChange={(note) => set({ note })}
          value={draft.note}
        />
      </Field>
      <Button
        disabled={!loan}
        fullWidth
        loading={pending}
        size="lg"
        type="submit"
      >
        Save
      </Button>
      <AccountPicker
        accounts={accounts.filter(
          (choice) => !choice.archived && isEveryday(choice)
        )}
        onChange={(accountId) => set({ accountId })}
        onOpenChange={setPicking}
        open={picking}
        value={draft.accountId}
      />
    </form>
  );
}

/** The due date, or how the loan splits into payments. */
function Due({
  draft,
  set,
}: {
  draft: Draft;
  set: (patch: Partial<Draft>) => void;
}) {
  const today = useToday();
  if (draft.due === "none") {
    return null;
  }
  const split = draft.due === "split";
  const schedule = readSchedule(draft, today);
  const total = schedule?.reduce((sum, { amount }) => sum + amount, 0) ?? 0;
  const label = split ? "First payment" : "Due date";
  return (
    <>
      {split ? (
        <>
          <div {...stylex.props(styles.pair)}>
            <Input
              aria-label="How many payments"
              autoComplete="off"
              inputMode="numeric"
              maxLength={3}
              onValueChange={(payments) => set({ payments })}
              value={draft.payments}
            />
            <Text tone="muted" variant="small">
              {schedule
                ? planText({ count: schedule.length, total })
                : "payments"}
            </Text>
          </div>
          <Text variant="label">Every</Text>
          <div {...stylex.props(styles.pair)}>
            <Input
              aria-label="How many"
              autoComplete="off"
              inputMode="numeric"
              maxLength={3}
              onValueChange={(count) => set({ count })}
              value={draft.count}
            />
            <Segmented
              label="Unit"
              onChange={(unit) => set({ unit })}
              options={[...UNITS]}
              value={draft.unit}
            />
          </div>
        </>
      ) : null}
      <Text variant="label">{label}</Text>
      <DateField
        label={label}
        onChange={(dueDate) => set({ dueDate })}
        range="any"
        value={firstDue(draft, today)}
      />
    </>
  );
}

const styles = stylex.create({
  form: { display: "flex", flexDirection: "column", gap: layout.spaceLarge },
  group: {
    alignItems: "stretch",
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  pair: {
    alignItems: "center",
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "72px 1fr",
  },
  wrap: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
});
