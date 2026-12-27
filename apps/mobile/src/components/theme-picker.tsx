import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { getTheme, setTheme } from "@/lib/theme";
import { themeChoices } from "@/shared/tokens";
import { Segmented } from "./ui/segmented";
import { Text } from "./ui/text";

/** Follows the system, or keeps this device light or dark. */
export function ThemePicker() {
  const [picked, setPicked] = useState(getTheme);
  return (
    <View style={styles.section}>
      <Text variant="label">Theme</Text>
      <Segmented
        onChange={(choice) => {
          setTheme(choice);
          setPicked(choice);
        }}
        options={themeChoices}
        value={picked}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: { gap: theme.spacing.small },
}));
