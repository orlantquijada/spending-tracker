import * as stylex from "@stylexjs/stylex";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { AccountPicker } from "@/components/account-picker";
import { AmountInput } from "@/components/amount-input";
import { CategoryPicker } from "@/components/category-picker";
import { CategoryBadge } from "@/components/category-tile";
import { DateField } from "@/components/date-field";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { List, Row, RowText } from "@/components/ui/list";
import { Pill } from "@/components/ui/pill";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { isEveryday } from "@/shared/accounts";
import { MAX_NAME, subsOf } from "@/shared/categories";
import type { RecurringDraft } from "@/shared/recurring";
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

type Draft = RecurringDraft<Id<"accounts">, Id<"categories">>;
type Saved = NonNullable<
  ReturnType<typeof readRecurring<Id<"accounts">, Id<"categories">>>
>;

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
  initial?: Draft;
  /** A saved installment, whose price can't change. */
  installment?: boolean;
  /** A saved item's next date. */
  nextDate?: string;
  /** `date` is missing when the next date didn't change. */
  onSave: (saved: Saved, date: string | undefined) => void;
  pending: boolean;
}) {
  const today = useToday();
  const [draft, setDraft] = useState<Draft>(initial);
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const saved = readRecurring(draft);
  const plan = readPlan(draft);
  const account = accounts.find(({ _id }) => _id === draft.accountId);
  const category = categories.find(({ _id }) => _id === draft.categoryId);
  const subs = subsOf(categories, draft.categoryId);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (saved) {
          onSave(saved, draft.date);
        }
      }}
      {...stylex.props(styles.form)}
    >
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
          options={[
            { label: "Spending", value: "spending" },
            { label: "Income", value: "income" },
          ]}
          value={draft.kind}
        />
      )}
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input
          autoComplete="off"
          maxLength={MAX_NAME}
          onValueChange={(name) => set({ name })}
          placeholder={draft.kind === "income" ? "Salary" : "Netflix"}
          value={draft.name}
        />
      </Field>
      {installment ? null : (
        <Field>
          <FieldLabel>{amountLabel(draft)}</FieldLabel>
          <AmountInput
            onValueChange={(amount) => set({ amount })}
            value={draft.amount}
          />
        </Field>
      )}
      <List>
        <Row onClick={() => setPicking("category")}>
          <CategoryBadge category={category} />
          <RowText
            detail="Category"
            title={category?.name ?? "Choose a category"}
          />
          <ChevronRight aria-hidden size={18} />
        </Row>
      </List>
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
      <List>
        <Row onClick={() => setPicking("account")}>
          <AccountBadge color={account?.color} type={account?.type ?? ""} />
          <RowText
            detail="Account"
            title={account?.name ?? "Choose an account"}
          />
          <ChevronRight aria-hidden size={18} />
        </Row>
      </List>
      <div {...stylex.props(styles.group)}>
        <Text variant="label">Repeats every</Text>
        <div {...stylex.props(styles.every)}>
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
                autoComplete="off"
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
      <Button
        disabled={!saved}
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
    </form>
  );
}

const styles = stylex.create({
  every: {
    alignItems: "center",
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "72px 1fr",
  },
  form: { display: "flex", flexDirection: "column", gap: layout.spaceLarge },
  group: { display: "flex", flexDirection: "column", gap: layout.spaceSmall },
  wrap: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
});
