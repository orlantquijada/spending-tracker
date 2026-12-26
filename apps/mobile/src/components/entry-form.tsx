import type { ReactNode } from "react";
import { useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import { selection, success } from "@/lib/haptics";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { MAX_NOTE, useEntry } from "@/shared/entry";
import { AccountBadge } from "./account-badge";
import { AccountPicker } from "./account-picker";
import { AmountDisplay } from "./amount-display";
import { CategoryIcon } from "./category-icon";
import { CategoryPicker } from "./category-picker";
import { DateField } from "./date-field";
import { Keypad } from "./keypad";
import { Icon } from "./ui/icon";
import { IconButton } from "./ui/icon-button";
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
}: {
  accounts: Account[];
  actions?: ReactNode;
  categories: Doc<"categories">[];
  initial: Form["draft"];
  onSave: (
    entry: NonNullable<Form["entry"]>,
    requestId: string
  ) => Promise<unknown>;
}) {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit();
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const [lastAccountId] = useState(lastAccount.get);
  const form = useEntry({
    accounts,
    categories,
    initial,
    lastAccountId,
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
    <ScrollView
      contentContainerStyle={[
        styles.page,
        { paddingBottom: insets.bottom + 12, paddingTop: insets.top + 4 },
      ]}
      keyboardShouldPersistTaps="handled"
      style={styles.screen}
    >
      <View style={styles.header}>
        <IconButton icon="close" label="Close" onPress={goBack} />
        <PressableScale
          accessibilityLabel={`Category: ${category?.name ?? "none"}. Change`}
          accessibilityRole="button"
          onPress={() => setPicking("category")}
          style={styles.title}
        >
          <CategoryIcon name={category?.icon} />
          <Text numberOfLines={1} style={styles.cut} variant="dialogTitle">
            {category?.name ?? "Choose a category"}
          </Text>
          <Icon name="keyboard_arrow_down" size={20} />
        </PressableScale>
        <View style={styles.actions}>{actions}</View>
      </View>
      <AmountDisplay amount={form.amount} value={draft.amount} />
      {form.subs.length > 0 ? (
        <View style={styles.chips}>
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
        </View>
      ) : null}
      <TextInput
        accessibilityLabel="Note"
        maxLength={MAX_NOTE}
        onChangeText={(note) => set({ note })}
        placeholder="Add a note"
        placeholderTextColor={theme.colors.mutedForeground}
        returnKeyType="done"
        selectionColor={theme.colors.accent}
        style={styles.note}
        underlineColorAndroid="transparent"
        value={draft.note}
      />
      <View style={styles.fields}>
        <Pill
          accessibilityLabel={`Account: ${account?.name ?? "none"}. Change`}
          onPress={() => setPicking("account")}
          variant="secondary"
        >
          <AccountBadge size={24} type={account?.type ?? ""} />
          <Text numberOfLines={1} style={styles.cut} variant="label">
            {account?.name ?? "Add an account"}
          </Text>
          <Icon name="keyboard_arrow_down" size={18} />
        </Pill>
        <View>
          <DateField onChange={(date) => set({ date })} value={form.date} />
        </View>
      </View>
      <Keypad
        canSave={entry !== undefined}
        onChange={(amount) => set({ amount })}
        onSave={save}
        saving={pending}
        value={draft.amount}
      />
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
    </ScrollView>
  );
}

const styles = StyleSheet.create((theme) => ({
  // Same width as Close, so the title stays centered.
  actions: { alignItems: "flex-end", width: 48 },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.small,
    justifyContent: "center",
  },
  cut: { flexShrink: 1 },
  fields: {
    flexDirection: "row",
    gap: theme.spacing.small,
    justifyContent: "space-between",
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: -8,
  },
  note: {
    borderBottomColor: theme.colors.border,
    borderBottomWidth: 1,
    color: theme.colors.foreground,
    fontFamily: theme.typography.regular,
    fontSize: theme.typography.body.fontSize,
    minHeight: 48,
    textAlign: "center",
  },
  page: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: theme.spacing.medium,
  },
  screen: { backgroundColor: theme.colors.background, flex: 1 },
  title: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 1,
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 8,
  },
}));
