import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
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
import { AccountPicker } from "./account-picker";
import { AmountInput } from "./amount-input";
import { ChooseAccount } from "./choose-row";
import { DateField } from "./date-field";
import { SaveButton } from "./save-button";
import { Field } from "./ui/field";
import { Input } from "./ui/input";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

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
    <>
      <Field label="Name">
        <Input
          maxLength={MAX_NAME}
          onChangeText={(name) => set({ name })}
          value={draft.name}
        />
      </Field>
      <Field label="Target">
        <AmountInput
          onChangeText={(target) => set({ target })}
          value={draft.target}
        />
      </Field>
      {accounts ? (
        <View style={styles.group}>
          <Field label="Already saved (optional)">
            <AmountInput
              onChangeText={(typed) => set({ saved: typed })}
              value={draft.saved ?? ""}
            />
          </Field>
          {already > 0 ? (
            <ChooseAccount
              account={accounts.find(({ _id }) => _id === draft.from)}
              detail="Moves from this account"
              onPress={() => setPicking(true)}
            />
          ) : null}
          <AccountPicker
            accounts={savingsAccounts(accounts)}
            onChange={(from) => set({ from })}
            onOpenChange={setPicking}
            open={picking}
            value={draft.from}
          />
        </View>
      ) : null}
      <View style={styles.group}>
        <Text variant="label">End date</Text>
        <Segmented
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
          <View style={styles.date}>
            <DateField
              label="End date"
              onChange={(endDate) => set({ endDate })}
              range="future"
              value={draft.endDate}
            />
          </View>
        ) : null}
        {pace ? (
          <Text tone="muted" variant="small">
            {pace}
          </Text>
        ) : null}
      </View>
      <SaveButton onSave={goal && (() => onSave(goal))} pending={pending} />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  date: { flexDirection: "row" },
  group: { gap: theme.spacing.small },
}));
