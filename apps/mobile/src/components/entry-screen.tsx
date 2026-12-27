import type { ComponentProps, ReactNode } from "react";
import { TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { useGoBack } from "@/lib/use-go-back";
import type { BaseDraft } from "@/shared/entry";
import { MAX_NOTE } from "@/shared/entry";
import { AmountDisplay } from "./amount-display";
import { Counted } from "./counted";
import { DateField } from "./date-field";
import { Keypad } from "./keypad";
import { IconButton } from "./ui/icon-button";

/** The layout every entry form shares: a title, the amount, what it's for, a
 * note, the date, and the keypad. */
export function EntryScreen({
  account,
  actions,
  children,
  form: { amount, asked, date, draft, set },
  onSave,
  saving,
  title,
}: {
  /** Sits over the note. */
  account?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  form: {
    amount: number | undefined;
    asked: ComponentProps<typeof Counted>["asked"];
    date: string;
    draft: BaseDraft;
    set: (patch: Partial<BaseDraft>) => void;
  };
  /** Missing while there's nothing to save yet. */
  onSave: (() => void) | undefined;
  saving: boolean;
  title: ReactNode;
}) {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const goBack = useGoBack();
  return (
    // Padded here, so content never scrolls under the clock.
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={[
          styles.page,
          { paddingBottom: insets.bottom + 12 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <IconButton icon="close" label="Close" onPress={goBack} />
          {title}
          <View style={styles.actions}>{actions}</View>
        </View>
        <AmountDisplay amount={amount} value={draft.amount} />
        {children}
        {account}
        <Counted asked={asked} />
        <View style={styles.fields}>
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
          <DateField onChange={(next) => set({ date: next })} value={date} />
        </View>
        <Keypad
          canSave={onSave !== undefined}
          onChange={(next) => set({ amount: next })}
          onSave={() => onSave?.()}
          saving={saving}
          value={draft.amount}
        />
      </KeyboardAwareScrollView>
    </View>
  );
}

/** Quick choices under the amount. */
export function Chips({ children }: { children: ReactNode }) {
  return <View style={styles.chips}>{children}</View>;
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
  fields: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.small,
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
    flex: 1,
    fontFamily: theme.typography.regular,
    fontSize: theme.typography.body.fontSize,
    minHeight: 48,
    paddingHorizontal: 0,
  },
  page: {
    flexGrow: 1,
    gap: 12,
    paddingHorizontal: theme.spacing.medium,
    paddingTop: 4,
  },
  screen: { backgroundColor: theme.colors.background, flex: 1 },
}));
