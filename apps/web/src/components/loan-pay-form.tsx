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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { List, Row, RowText } from "@/components/ui/list";
import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { isEveryday } from "@/shared/accounts";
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
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (payment) {
          onSave(payment);
        }
      }}
      {...stylex.props(styles.form)}
    >
      {writeOff ? (
        <Text as="p" tone="muted" variant="small">
          {writeOffText(loan.direction)}
        </Text>
      ) : null}
      <div {...stylex.props(styles.group)}>
        <Field>
          <FieldLabel>Amount</FieldLabel>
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
          <Field>
            <FieldLabel>Interest in that amount (optional)</FieldLabel>
            <AmountInput
              onValueChange={(interest) => set({ interest })}
              value={draft.interest}
            />
          </Field>
          <List>
            <Row onClick={() => setPicking("account")}>
              <AccountBadge color={account?.color} type={account?.type ?? ""} />
              <RowText
                detail={lent ? "It went to" : "It came from"}
                title={account?.name ?? "Choose an account"}
              />
              <ChevronRight aria-hidden size={18} />
            </Row>
          </List>
        </>
      )}
      {writeOff || draft.interest ? (
        <List>
          <Row onClick={() => setPicking("category")}>
            <CategoryBadge category={category} />
            <RowText
              detail={writeOff ? "Category" : "Category for the interest"}
              title={category?.name ?? "Choose a category"}
            />
            <ChevronRight aria-hidden size={18} />
          </Row>
        </List>
      ) : null}
      <Field>
        <Text variant="label">Date</Text>
        <DateField
          onChange={(date) => set({ date })}
          value={draft.date ?? today}
        />
      </Field>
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
        disabled={!payment}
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
        kind={lent === writeOff ? "spending" : "income"}
        onChange={(categoryId) => set({ categoryId })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </form>
  );
}

const styles = stylex.create({
  form: { display: "flex", flexDirection: "column", gap: layout.spaceLarge },
  group: { display: "flex", flexDirection: "column", gap: layout.spaceSmall },
  wrap: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
});
