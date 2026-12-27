import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { selection, success } from "@/lib/haptics";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { useEntry } from "@/shared/entry";
import { AccountPicker } from "./account-picker";
import { CategoryIcon } from "./category-icon";
import { CategoryPicker } from "./category-picker";
import { Chips, EntryScreen } from "./entry-screen";
import { Icon } from "./ui/icon";
import { Pill } from "./ui/pill";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

type Form = ReturnType<typeof useEntry<Account, Doc<"categories">>>;

/** One screen to type an amount and say what it was for. */
export function EntryForm({
  accounts,
  actions,
  categories,
  initial,
  onSave,
  recent,
  worksOffline,
}: {
  accounts: Account[];
  actions?: ReactNode;
  categories: Doc<"categories">[];
  initial: Form["draft"];
  onSave: (
    entry: NonNullable<Form["entry"]>,
    requestId: string
  ) => Promise<unknown>;
  recent: FunctionReturnType<typeof api.transactions.recent>;
  /** `onSave` keeps the entry on the phone until there's a connection. */
  worksOffline?: boolean;
}) {
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit({ worksOffline });
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const [lastAccountId] = useState(lastAccount.get);
  const form = useEntry({
    accounts,
    categories,
    initial,
    lastAccountId,
    recent,
    today: useToday(),
  });
  const { account, category, draft, entry, set } = form;
  const save = async () => {
    if (entry && (await run(() => onSave(entry, requestId)))) {
      success();
      lastAccount.set(entry.accountId);
      goBack();
    }
  };
  return (
    <>
      <EntryScreen
        account={
          <View style={styles.accounts}>
            {form.shownAccounts.map((choice) => {
              const selected = choice === account;
              return (
                <Pill
                  accessibilityLabel={`Account: ${choice.name}`}
                  accessibilityState={{ selected }}
                  key={choice._id}
                  onPress={() => {
                    selection();
                    set({ accountId: choice._id });
                  }}
                  selected={selected}
                  variant="secondary"
                >
                  {choice.name}
                </Pill>
              );
            })}
            <Pill
              accessibilityLabel={account ? "More accounts" : undefined}
              onPress={() => setPicking("account")}
              variant="secondary"
            >
              {account ? (
                <>
                  <Icon name="account_balance_wallet" size={18} />
                  <Icon name="keyboard_arrow_down" size={18} />
                </>
              ) : (
                "Add an account"
              )}
            </Pill>
          </View>
        }
        actions={actions}
        form={form}
        onSave={entry && save}
        saving={pending}
        title={
          <PressableScale
            accessibilityLabel={`Category: ${category?.name ?? "none"}. Change`}
            accessibilityRole="button"
            onPress={() => setPicking("category")}
            style={styles.title}
          >
            <CategoryIcon color={category?.color} name={category?.icon} />
            <Text numberOfLines={1} style={styles.cut} variant="dialogTitle">
              {category?.name ?? "Choose a category"}
            </Text>
            <Icon name="keyboard_arrow_down" size={20} />
          </PressableScale>
        }
      >
        {form.subs.length > 0 ? (
          <Chips>
            {form.subs.map(({ _id: id, name }) => {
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
          </Chips>
        ) : null}
      </EntryScreen>
      <AccountPicker
        accounts={form.openAccounts}
        onChange={(accountId) => set({ accountId })}
        onOpenChange={(open) => setPicking(open ? "account" : null)}
        open={picking === "account"}
        value={account?._id}
      />
      <CategoryPicker
        categories={categories}
        kind={category?.kind ?? "spending"}
        onChange={(categoryId) => set({ categoryId, subcategoryId: undefined })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  accounts: {
    flexDirection: "row",
    gap: theme.spacing.small,
    justifyContent: "center",
  },
  cut: { flexShrink: 1 },
  title: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 1,
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 8,
  },
}));
