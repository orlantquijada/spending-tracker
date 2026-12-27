import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { AccountPicker } from "@/components/account-picker";
import { AmountInput } from "@/components/amount-input";
import { CategoryPicker } from "@/components/category-picker";
import { ChooseAccount, ChooseCategory } from "@/components/choose-row";
import { DateField } from "@/components/date-field";
import { Form } from "@/components/form";
import { Field, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { openEveryday } from "@/shared/accounts";
import { MAX_NOTE } from "@/shared/entry";
import type { LoanPayDraft } from "@/shared/loans";
import {
  loanChoices,
  loanState,
  readLoanPay,
  toLoanPayDraft,
  writeOffText,
} from "@/shared/loans";
import { layout } from "@/styles/tokens.stylex";

type Draft = LoanPayDraft<Id<"accounts">, Id<"categories">>;
type Payment = NonNullable<
  ReturnType<typeof readLoanPay<Id<"accounts">, Id<"categories">>>["payment"]
>;

/** A payment on a loan, or the part of it given up. */
export function LoanPayForm({
  accounts,
  categories,
  loan,
  onSave,
  pending,
  writeOff,
}: {
  accounts: Account[];
  categories: Doc<"categories">[];
  loan: Extract<Account, { type: "loan" }>;
  onSave: (payment: Payment) => void;
  pending: boolean;
  writeOff: boolean;
}) {
  const today = useToday();
  const [draft, setDraft] = useState<Draft>(() =>
    toLoanPayDraft(loan, categories, writeOff, today)
  );
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const { owed } = loanState(loan, today);
  const { payment, text } = readLoanPay(draft, owed, writeOff, today);
  const lent = loan.direction === "lent";
  const account = accounts.find(({ _id }) => _id === draft.accountId);
  const category = categories.find(({ _id }) => _id === draft.categoryId);
  return (
    <Form onSave={payment && (() => onSave(payment))} pending={pending}>
      {writeOff ? (
        <Text as="p" tone="muted" variant="small">
          {writeOffText(loan.direction)}
        </Text>
      ) : null}
      <div {...stylex.props(styles.group)}>
        <Field label="Amount">
          <AmountInput
            onValueChange={(amount) => set({ amount })}
            value={draft.amount}
          />
          {text ? <FieldDescription>{text}</FieldDescription> : null}
        </Field>
        <div {...stylex.props(styles.wrap)}>
          {loanChoices(loan, today).map(({ label, typed }) => (
            <Pill
              aria-pressed={typed === draft.amount}
              key={label}
              onClick={() => set({ amount: typed })}
              selected={typed === draft.amount}
            >
              {label}
            </Pill>
          ))}
        </div>
      </div>
      {writeOff ? null : (
        <>
          <Field label="Interest in that amount (optional)">
            <AmountInput
              onValueChange={(interest) => set({ interest })}
              value={draft.interest}
            />
          </Field>
          <ChooseAccount
            account={account}
            detail={lent ? "It went to" : "It came from"}
            onClick={() => setPicking("account")}
          />
        </>
      )}
      {writeOff || draft.interest ? (
        <ChooseCategory
          category={category}
          detail={writeOff ? "Category" : "Category for the interest"}
          onClick={() => setPicking("category")}
        />
      ) : null}
      <Field>
        <Text variant="label">Date</Text>
        <DateField
          onChange={(date) => set({ date })}
          value={draft.date ?? today}
        />
      </Field>
      <Field label="Note (optional)">
        <Input
          maxLength={MAX_NOTE}
          onValueChange={(note) => set({ note })}
          value={draft.note}
        />
      </Field>
      <AccountPicker
        accounts={openEveryday(accounts)}
        onChange={(accountId) => set({ accountId })}
        onOpenChange={(open) => setPicking(open ? "account" : null)}
        open={picking === "account"}
        value={draft.accountId}
      />
      <CategoryPicker
        categories={categories}
        kind={lent === writeOff ? "spending" : "income"}
        onChange={(categoryId) => set({ categoryId })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </Form>
  );
}

const styles = stylex.create({
  group: { display: "flex", flexDirection: "column", gap: layout.spaceSmall },
  wrap: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
});
