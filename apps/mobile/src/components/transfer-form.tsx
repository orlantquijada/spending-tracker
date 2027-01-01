import type { ReactNode } from "react";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { selection, success } from "@/lib/haptics";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { transferTitle, useTransfer } from "@/shared/transfer";
import { AccountBadge } from "./account-badge";
import { AccountPicker } from "./account-picker";
import { AmountInput } from "./amount-input";
import { Chips, EntryScreen } from "./entry-screen";
import { Icon } from "./ui/icon";
import { Pill } from "./ui/pill";
import { PressableScale } from "./ui/pressable-scale";
import { Heading, Text } from "./ui/text";

type Form = ReturnType<typeof useTransfer<Account>>;

/** Moves money between two accounts, pays a card, or sets money aside. */
export function TransferForm({
  accounts,
  actions,
  initial,
  onSave,
  worksOffline,
}: {
  accounts: Account[];
  actions?: ReactNode;
  initial: Form["draft"];
  onSave: (
    entry: NonNullable<Form["entry"]>,
    requestId: string
  ) => Promise<unknown>;
  /** `onSave` keeps the transfer on the phone until there's a connection. */
  worksOffline?: boolean;
}) {
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit({ worksOffline });
  // Kept apart, so the title holds still while the sheet slides away.
  const [side, setSide] = useState<"from" | "to">("from");
  const [picking, setPicking] = useState(false);
  const [lastAccountId] = useState(lastAccount.get);
  const form = useTransfer({
    accounts,
    initial,
    lastAccountId,
    today: useToday(),
  });
  const { choices, draft, entry, feeField, from, hint, pick, set, to } = form;
  const save = async () => {
    if (entry && (await run(() => onSave(entry, requestId)))) {
      success();
      goBack();
    }
  };
  const choose = (next: typeof side) => {
    setSide(next);
    setPicking(true);
  };
  return (
    <>
      <EntryScreen
        actions={actions}
        form={form}
        onSave={entry && save}
        saving={pending}
        title={
          <Heading variant="dialogTitle">{transferTitle(from, to)}</Heading>
        }
      >
        {choices.length > 0 ? (
          <Chips>
            {choices.map(({ label, typed }) => (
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
          </Chips>
        ) : null}
        <View style={styles.sides}>
          <Side account={from} label="From" onPress={() => choose("from")} />
          <Icon name="arrow_forward" size={18} />
          <Side account={to} label="To" onPress={() => choose("to")} />
        </View>
        {feeField ? (
          <View style={styles.fee}>
            <View style={styles.words}>
              <Text variant="label">Fee</Text>
              {feeField.detail ? (
                <Text tone="muted" variant="caption">
                  {feeField.detail}
                </Text>
              ) : null}
            </View>
            <View style={styles.feeInput}>
              <AmountInput
                accessibilityLabel="Fee"
                onChangeText={(fee) => set({ fee })}
                value={feeField.text}
              />
            </View>
          </View>
        ) : null}
        {hint ? (
          <Text tone="muted" variant="small">
            {hint}
          </Text>
        ) : null}
      </EntryScreen>
      <AccountPicker
        accounts={form.options(side)}
        // A goal's money can only go back to where it is.
        canAdd={!(side === "to" && from?.type === "goal")}
        onChange={(id) => pick(side, id)}
        onOpenChange={setPicking}
        open={picking}
        title={side === "to" ? "To" : "From"}
        value={(side === "to" ? to : from)?._id}
      />
    </>
  );
}

function Side({
  account,
  label,
  onPress,
}: {
  account: Account | undefined;
  label: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityLabel={`${label}: ${account?.name ?? "none"}. Change`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.side}
    >
      {account ? (
        <AccountBadge color={account.color} size={32} type={account.type} />
      ) : null}
      <View style={styles.words}>
        <Text tone="muted" variant="caption">
          {label}
        </Text>
        <Text numberOfLines={1} variant="label">
          {account?.name ?? "Choose an account"}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create((theme) => ({
  fee: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    paddingLeft: 12,
  },
  feeInput: { width: 112 },
  side: {
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    flex: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 12,
  },
  sides: { alignItems: "center", flexDirection: "row", gap: 6 },
  words: { flex: 1 },
}));
