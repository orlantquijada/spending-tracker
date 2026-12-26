import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import { MAX_NAME } from "@/shared/categories";
import type { GoalDraft } from "@/shared/goals";
import { EMPTY_GOAL, ENDS, inAYear, paceText, readGoal } from "@/shared/goals";
import { AmountInput } from "./amount-input";
import { DateField } from "./date-field";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

/** A goal's name, target, and end date. */
export function GoalForm({
  initial = EMPTY_GOAL,
  onSave,
  pending,
  saved = 0,
}: {
  initial?: GoalDraft;
  onSave: (goal: NonNullable<ReturnType<typeof readGoal>>) => void;
  pending: boolean;
  saved?: number;
}) {
  const today = useToday();
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<GoalDraft>) => setDraft({ ...draft, ...patch });
  const goal = readGoal(draft);
  const pace = paceText(draft, initial, saved, today);
  return (
    <>
      <Field label="Name">
        <FieldLabel />
        <Input
          maxLength={MAX_NAME}
          onChangeText={(name) => set({ name })}
          value={draft.name}
        />
      </Field>
      <Field label="Target">
        <FieldLabel />
        <AmountInput
          onChangeText={(target) => set({ target })}
          value={draft.target}
        />
      </Field>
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
      <Button
        disabled={!goal}
        fullWidth
        loading={pending}
        onPress={() => {
          if (goal) {
            onSave(goal);
          }
        }}
        size="lg"
      >
        Save
      </Button>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  date: { flexDirection: "row" },
  group: { gap: theme.spacing.small },
}));
