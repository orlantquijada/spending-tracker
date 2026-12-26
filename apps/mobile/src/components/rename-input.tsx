import { useState } from "react";
import { TextInput } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { MAX_NAME } from "@/shared/categories";

/** A name that renames when you leave it. A blank name, or a save that fails,
 * puts the old one back. */
export function RenameInput({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => Promise<boolean>;
}) {
  const { theme } = useUnistyles();
  const [draft, setDraft] = useState(name);
  const save = async () => {
    const next = draft.trim();
    if (next === name || !next || !(await onRename(next))) {
      setDraft(name);
    }
  };
  return (
    <TextInput
      accessibilityLabel={`Rename ${name}`}
      maxLength={MAX_NAME}
      onBlur={save}
      onChangeText={setDraft}
      returnKeyType="done"
      selectionColor={theme.colors.accent}
      style={styles.input}
      value={draft}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  input: {
    color: theme.colors.foreground,
    flex: 1,
    fontFamily: theme.typography.regular,
    fontSize: theme.typography.body.fontSize,
    minHeight: 40,
    padding: 0,
  },
}));
