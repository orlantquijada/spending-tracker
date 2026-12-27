import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { selection } from "@/lib/haptics";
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
import { AccountBadge } from "./account-badge";
import { AccountPicker } from "./account-picker";
import { AmountInput } from "./amount-input";
import { CategoryPicker } from "./category-picker";
import { CategoryBadge } from "./category-tile";
import { DateField } from "./date-field";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Icon } from "./ui/icon";
import { Input } from "./ui/input";
import { List, Row, RowText } from "./ui/list";
import { Pill } from "./ui/pill";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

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
  const dateLabel = nextDate ? "Next date" : "First date";
  return (
    <>
      {installment ? null : (
        <Segmented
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
      <Field label="Name">
        <FieldLabel />
        <Input
          maxLength={MAX_NAME}
          onChangeText={(name) => set({ name })}
          placeholder={draft.kind === "income" ? "Salary" : "Netflix"}
          value={draft.name}
        />
      </Field>
      {installment ? null : (
        <Field label={amountLabel(draft)}>
          <FieldLabel />
          <AmountInput
            onChangeText={(amount) => set({ amount })}
            value={draft.amount}
          />
        </Field>
      )}
      <List>
        <Row onPress={() => setPicking("category")}>
          <CategoryBadge category={category} />
          <RowText
            detail="Category"
            title={category?.name ?? "Choose a category"}
          />
          <Icon name="chevron_right" />
        </Row>
      </List>
      {subs.length > 0 ? (
        <View style={styles.wrap}>
          {subs.map(({ _id: id, name }) => {
            const selected = id === draft.subcategoryId;
            return (
              <Pill
                accessibilityState={{ selected }}
                key={id}
                onPress={() => {
                  selection();
                  set({ subcategoryId: selected ? undefined : id });
                }}
                selected={selected}
              >
                {name}
              </Pill>
            );
          })}
        </View>
      ) : null}
      <List>
        <Row onPress={() => setPicking("account")}>
          <AccountBadge color={account?.color} type={account?.type ?? ""} />
          <RowText
            detail="Account"
            title={account?.name ?? "Choose an account"}
          />
          <Icon name="chevron_right" />
        </Row>
      </List>
      <View style={styles.group}>
        <Text variant="label">Repeats every</Text>
        <View style={styles.every}>
          <Input
            accessibilityLabel="How many"
            inputMode="numeric"
            maxLength={3}
            onChangeText={(count) => set({ count })}
            style={styles.count}
            value={draft.count}
          />
          <View style={styles.unit}>
            <Segmented
              onChange={(unit) => set({ unit })}
              options={[...UNITS]}
              value={draft.unit}
            />
          </View>
        </View>
      </View>
      {nextDate || draft.kind === "income" ? null : (
        <View style={styles.group}>
          <Text variant="label">Ends</Text>
          <Segmented
            onChange={(ends) =>
              set({ payments: ends === "never" ? undefined : "12" })
            }
            options={[...ENDS]}
            value={draft.payments === undefined ? "never" : "payments"}
          />
          {draft.payments === undefined ? null : (
            <View style={styles.every}>
              <Input
                accessibilityLabel="How many payments"
                inputMode="numeric"
                maxLength={3}
                onChangeText={(payments) => set({ payments })}
                style={styles.count}
                value={draft.payments}
              />
              <Text style={styles.unit} tone="muted" variant="small">
                {plan ? planText(plan) : "payments"}
              </Text>
            </View>
          )}
        </View>
      )}
      <View style={styles.group}>
        <Text variant="label">{dateLabel}</Text>
        <DateField
          label={dateLabel}
          onChange={(date) => set({ date })}
          range="future"
          value={draft.date ?? nextDate ?? today}
        />
      </View>
      <View style={styles.group}>
        <Text variant="label">How it's logged</Text>
        <Segmented
          onChange={(logs) => set({ auto: logs === "auto" })}
          options={[...LOGS]}
          value={draft.auto ? "auto" : "ask"}
        />
        <Text tone="muted" variant="small">
          {autoText(draft.auto)}
        </Text>
      </View>
      <Button
        disabled={!saved}
        fullWidth
        loading={pending}
        onPress={() => {
          if (saved) {
            onSave(saved, draft.date);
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
        kind={draft.kind}
        onChange={(categoryId) => set({ categoryId, subcategoryId: undefined })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  count: { width: 72 },
  every: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.small,
  },
  group: { alignItems: "stretch", gap: theme.spacing.small },
  unit: { flex: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.small },
}));
