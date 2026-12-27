import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { AccountPicker } from "@/components/account-picker";
import { AmountInput } from "@/components/amount-input";
import { CategoryPicker } from "@/components/category-picker";
import { ChooseAccount, ChooseCategory } from "@/components/choose-row";
import { DateField } from "@/components/date-field";
import { Form } from "@/components/form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { openEveryday } from "@/shared/accounts";
import { KINDS, MAX_NAME, subsOf } from "@/shared/categories";
import type { RecurringDraft, SavedRecurring } from "@/shared/recurring";
import {
  amountLabel,
  autoText,
  EMPTY_RECURRING,
  ENDS,
  LOGS,
  planText,
  readPlan,
  readRecurring,
  UNITS,
} from "@/shared/recurring";
import { layout } from "@/styles/tokens.stylex";

/** A new recurring item, or the rule of a saved one. */
export function RecurringForm({
  accounts,
  categories,
  initial = EMPTY_RECURRING,
  installment = false,
  nextDate,
  onSave,
  pending,
}: {
  accounts: Account[];
  categories: Doc<"categories">[];
  initial?: RecurringDraft;
  /** A saved installment, whose price can't change. */
  installment?: boolean;
  /** A saved item's next date. */
  nextDate?: string;
  /** `date` is missing when the next date didn't change. */
  onSave: (saved: SavedRecurring, date: string | undefined) => void;
  pending: boolean;
}) {
  const today = useToday();
  const [draft, setDraft] = useState<RecurringDraft>(initial);
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const set = (patch: Partial<RecurringDraft>) =>
    setDraft({ ...draft, ...patch });
  const saved = readRecurring(draft);
  const plan = readPlan(draft);
  const account = accounts.find(({ _id }) => _id === draft.accountId);
  const category = categories.find(({ _id }) => _id === draft.categoryId);
  const subs = subsOf(categories, draft.categoryId);
  return (
    <Form onSave={saved && (() => onSave(saved, draft.date))} pending={pending}>
      {installment ? null : (
        <Segmented
          label="Kind"
          onChange={(kind) =>
            set({
              categoryId: undefined,
              kind,
              payments: undefined,
              subcategoryId: undefined,
            })
          }
          options={[...KINDS]}
          value={draft.kind}
        />
      )}
      <Field label="Name">
        <Input
          maxLength={MAX_NAME}
          onValueChange={(name) => set({ name })}
          placeholder={draft.kind === "income" ? "Salary" : "Netflix"}
          value={draft.name}
        />
      </Field>
      {installment ? null : (
        <Field label={amountLabel(draft)}>
          <AmountInput
            onValueChange={(amount) => set({ amount })}
            value={draft.amount}
          />
        </Field>
      )}
      <ChooseCategory
        category={category}
        onClick={() => setPicking("category")}
      />
      {subs.length > 0 ? (
        <div {...stylex.props(styles.wrap)}>
          {subs.map(({ _id: id, name }) => {
            const selected = id === draft.subcategoryId;
            return (
              <Pill
                aria-pressed={selected}
                key={id}
                onClick={() =>
                  set({ subcategoryId: selected ? undefined : id })
                }
                selected={selected}
              >
                {name}
              </Pill>
            );
          })}
        </div>
      ) : null}
      <ChooseAccount account={account} onClick={() => setPicking("account")} />
      <div {...stylex.props(styles.group)}>
        <Text variant="label">Repeats every</Text>
        <div {...stylex.props(styles.every)}>
          <Input
            aria-label="How many"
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
      </div>
      {nextDate || draft.kind === "income" ? null : (
        <div {...stylex.props(styles.group)}>
          <Text variant="label">Ends</Text>
          <Segmented
            label="Ends"
            onChange={(ends) =>
              set({ payments: ends === "never" ? undefined : "12" })
            }
            options={[...ENDS]}
            value={draft.payments === undefined ? "never" : "payments"}
          />
          {draft.payments === undefined ? null : (
            <div {...stylex.props(styles.every)}>
              <Input
                aria-label="How many payments"
                inputMode="numeric"
                maxLength={3}
                onValueChange={(payments) => set({ payments })}
                value={draft.payments}
              />
              <Text tone="muted" variant="small">
                {plan ? planText(plan) : "payments"}
              </Text>
            </div>
          )}
        </div>
      )}
      <Field>
        <Text variant="label">{nextDate ? "Next date" : "First date"}</Text>
        <DateField
          label={nextDate ? "Next date" : "First date"}
          onChange={(date) => set({ date })}
          range="future"
          value={draft.date ?? nextDate ?? today}
        />
      </Field>
      <div {...stylex.props(styles.group)}>
        <Text variant="label">How it's logged</Text>
        <Segmented
          label="How it's logged"
          onChange={(logs) => set({ auto: logs === "auto" })}
          options={[...LOGS]}
          value={draft.auto ? "auto" : "ask"}
        />
        <Text as="p" tone="muted" variant="small">
          {autoText(draft.auto)}
        </Text>
      </div>
      <AccountPicker
        accounts={openEveryday(accounts)}
        onChange={(accountId) => set({ accountId })}
        onOpenChange={(open) => setPicking(open ? "account" : null)}
        open={picking === "account"}
        value={draft.accountId}
      />
      <CategoryPicker
        categories={categories}
        kind={draft.kind}
        onChange={(categoryId) => set({ categoryId, subcategoryId: undefined })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </Form>
  );
}

const styles = stylex.create({
  every: {
    alignItems: "center",
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "72px 1fr",
  },
  group: { display: "flex", flexDirection: "column", gap: layout.spaceSmall },
  wrap: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
});
