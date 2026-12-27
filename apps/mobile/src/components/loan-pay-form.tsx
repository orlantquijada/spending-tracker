import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { selection } from "@/lib/haptics";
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
import { AccountBadge } from "./account-badge";
import { AccountPicker } from "./account-picker";
import { AmountInput } from "./amount-input";
import { CategoryPicker } from "./category-picker";
import { CategoryBadge } from "./category-tile";
import { DateField } from "./date-field";
import { Button } from "./ui/button";
import { Field, FieldDescription, FieldLabel } from "./ui/field";
import { Icon } from "./ui/icon";
import { Input } from "./ui/input";
import { List, Row, RowText } from "./ui/list";
import { Pill } from "./ui/pill";
import { Text } from "./ui/text";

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
    <>
      {writeOff ? (
        <Text tone="muted" variant="small">
          {writeOffText(loan.direction)}
        </Text>
      ) : null}
      <View style={styles.group}>
        <Field label="Amount">
          <FieldLabel />
          <AmountInput
            onChangeText={(amount) => set({ amount })}
            value={draft.amount}
          />
          {text ? <FieldDescription>{text}</FieldDescription> : null}
        </Field>
        <View style={styles.wrap}>
          {loanChoices(loan, today).map(({ label, typed }) => (
            <Pill
              accessibilityState={{ selected: typed === draft.amount }}
              key={label}
              onPress={() => {
                selection();
                set({ amount: typed });
              }}
              selected={typed === draft.amount}
            >
              {label}
            </Pill>
          ))}
        </View>
      </View>
      {writeOff ? null : (
        <>
          <Field label="Interest in that amount (optional)">
            <FieldLabel />
            <AmountInput
              onChangeText={(interest) => set({ interest })}
              value={draft.interest}
            />
          </Field>
          <List>
            <Row onPress={() => setPicking("account")}>
              <AccountBadge color={account?.color} type={account?.type ?? ""} />
              <RowText
                detail={lent ? "It went to" : "It came from"}
                title={account?.name ?? "Choose an account"}
              />
              <Icon name="chevron_right" />
            </Row>
          </List>
        </>
      )}
      {writeOff || draft.interest ? (
        <List>
          <Row onPress={() => setPicking("category")}>
            <CategoryBadge category={category} />
            <RowText
              detail={writeOff ? "Category" : "Category for the interest"}
              title={category?.name ?? "Choose a category"}
            />
            <Icon name="chevron_right" />
          </Row>
        </List>
      ) : null}
      <View style={styles.group}>
        <Text variant="label">Date</Text>
        <DateField
          onChange={(date) => set({ date })}
          value={draft.date ?? today}
        />
      </View>
      <Field label="Note (optional)">
        <FieldLabel />
        <Input
          maxLength={MAX_NOTE}
          onChangeText={(note) => set({ note })}
          value={draft.note}
        />
      </Field>
      <Button
        disabled={!payment}
        fullWidth
        loading={pending}
        onPress={() => {
          if (payment) {
            onSave(payment);
          }
        }}
        size="lg"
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
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.small },
}));
