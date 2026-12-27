import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Id } from "@/convex/_generated/dataModel";
import { selection } from "@/lib/haptics";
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
import { AccountBadge } from "./account-badge";
import { AccountPicker } from "./account-picker";
import { AmountInput } from "./amount-input";
import { DateField } from "./date-field";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Icon } from "./ui/icon";
import { Input } from "./ui/input";
import { List, Row, RowText } from "./ui/list";
import { Pill } from "./ui/pill";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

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
    <>
      {saved ? null : (
        <Segmented
          onChange={(direction) => set({ direction })}
          options={[...DIRECTIONS]}
          value={draft.direction}
        />
      )}
      <View style={styles.group}>
        <Field label={lent ? "Who owes you?" : "Who do you owe?"}>
          <FieldLabel />
          <Input
            maxLength={MAX_NAME}
            onChangeText={(person) => set({ person })}
            placeholder="Ana"
            value={draft.person}
          />
        </Field>
        {!saved && people.size > 0 ? (
          <View style={styles.wrap}>
            {[...people].map((person) => (
              <Pill
                accessibilityState={{ selected: person === draft.person }}
                key={person}
                onPress={() => {
                  selection();
                  set({ person });
                }}
                selected={person === draft.person}
              >
                {person}
              </Pill>
            ))}
          </View>
        ) : null}
      </View>
      <Field label="Amount">
        <FieldLabel />
        <AmountInput
          onChangeText={(amount) => set({ amount })}
          value={draft.amount}
        />
      </Field>
      <List>
        <Row onPress={() => setPicking(true)}>
          <AccountBadge color={account?.color} type={account?.type ?? ""} />
          <RowText
            detail={lent ? "It came from" : "It went to"}
            title={account?.name ?? "Choose an account"}
          />
          <Icon name="chevron_right" />
        </Row>
      </List>
      <View style={styles.group}>
        <Text variant="label">{lent ? "Lent on" : "Borrowed on"}</Text>
        <DateField
          label={lent ? "Lent on" : "Borrowed on"}
          onChange={(date) => set({ date })}
          value={draft.date ?? today}
        />
      </View>
      <View style={styles.group}>
        <Text variant="label">When is it due?</Text>
        <Segmented
          onChange={(due) => set({ due })}
          options={[...DUES]}
          value={draft.due}
        />
        <Due draft={draft} set={set} />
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
        disabled={!loan}
        fullWidth
        loading={pending}
        onPress={() => {
          if (loan) {
            onSave(loan, draft.direction);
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
        onOpenChange={setPicking}
        open={picking}
        value={draft.accountId}
      />
    </>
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
          <View style={styles.pair}>
            <Input
              accessibilityLabel="How many payments"
              inputMode="numeric"
              maxLength={3}
              onChangeText={(payments) => set({ payments })}
              style={styles.count}
              value={draft.payments}
            />
            <Text style={styles.rest} tone="muted" variant="small">
              {schedule
                ? planText({ count: schedule.length, total })
                : "payments"}
            </Text>
          </View>
          <Text variant="label">Every</Text>
          <View style={styles.pair}>
            <Input
              accessibilityLabel="How many"
              inputMode="numeric"
              maxLength={3}
              onChangeText={(count) => set({ count })}
              style={styles.count}
              value={draft.count}
            />
            <View style={styles.rest}>
              <Segmented
                onChange={(unit) => set({ unit })}
                options={[...UNITS]}
                value={draft.unit}
              />
            </View>
          </View>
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

const styles = StyleSheet.create((theme) => ({
  count: { width: 72 },
  group: { gap: theme.spacing.small },
  pair: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.small,
  },
  rest: { flex: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.small },
}));
