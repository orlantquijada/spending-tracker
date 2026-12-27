import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { AccountDraft } from "@/shared/accounts";
import {
  ACCOUNT_TYPES,
  accountColor,
  EMPTY_ACCOUNT,
  readAccount,
} from "@/shared/accounts";
import { MAX_NAME } from "@/shared/categories";
import { AmountInput } from "./amount-input";
import { ColorPicker } from "./color-picker";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

const HINTS = {
  cash: "Money on hand, such as a wallet or a jar.",
  credit: "Cards you pay back later.",
  debit: "Banks and e-wallets.",
};

/** A new account, or the details of one. Only a new one asks for a balance. */
export function AccountForm({
  initial,
  onSave,
  pending,
}: {
  initial?: AccountDraft;
  onSave: (
    account: NonNullable<ReturnType<typeof readAccount>>,
    color: number | undefined
  ) => void;
  pending: boolean;
}) {
  const [draft, setDraft] = useState(initial ?? EMPTY_ACCOUNT);
  const set = (patch: Partial<AccountDraft>) =>
    setDraft({ ...draft, ...patch });
  const account = readAccount(draft);
  const isCard = draft.type === "credit";
  return (
    <>
      {initial ? null : (
        <View style={styles.group}>
          <Segmented
            onChange={(type) => set({ type })}
            options={[...ACCOUNT_TYPES]}
            value={draft.type}
          />
          <Text tone="muted" variant="small">
            {HINTS[draft.type]}
          </Text>
        </View>
      )}
      <Field label="Name">
        <FieldLabel />
        <Input
          maxLength={MAX_NAME}
          onChangeText={(name) => set({ name })}
          value={draft.name}
        />
      </Field>
      {initial ? null : (
        <Field label={isCard ? "How much do you owe now?" : "Balance now"}>
          <FieldLabel />
          <AmountInput
            onChangeText={(balance) => set({ balance })}
            value={draft.balance}
          />
        </Field>
      )}
      {isCard ? (
        <>
          <Field label="Credit limit">
            <FieldLabel />
            <AmountInput
              onChangeText={(limit) => set({ limit })}
              value={draft.limit}
            />
          </Field>
          <View style={styles.days}>
            <Field label="Statement day" style={styles.day}>
              <FieldLabel />
              <Input
                inputMode="numeric"
                maxLength={2}
                onChangeText={(statementDay) => set({ statementDay })}
                placeholder="1 to 31"
                value={draft.statementDay}
              />
            </Field>
            <Field label="Due day" style={styles.day}>
              <FieldLabel />
              <Input
                inputMode="numeric"
                maxLength={2}
                onChangeText={(dueDay) => set({ dueDay })}
                placeholder="1 to 31"
                value={draft.dueDay}
              />
            </Field>
          </View>
        </>
      ) : null}
      {initial ? (
        <View style={styles.group}>
          <Text variant="label">Color</Text>
          <ColorPicker
            colorOf={accountColor}
            onChange={(color) => set({ color })}
            value={draft.color}
          />
        </View>
      ) : null}
      <Button
        disabled={!account}
        fullWidth
        loading={pending}
        onPress={() => {
          if (account) {
            onSave(account, draft.color);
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
  day: { flex: 1 },
  days: { flexDirection: "row", gap: theme.spacing.medium },
  group: { gap: theme.spacing.small },
}));
