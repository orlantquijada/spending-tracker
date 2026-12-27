import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { setAccent } from "@/lib/accent";
import { useShadeOf } from "@/lib/category-color";
import { accents } from "@/shared/tokens";
import { Option, optionGrid } from "./color-picker";
import { Text } from "./ui/text";

/** Changes the color of buttons and the open tab, on this device. */
export function AccentPicker() {
  const { theme } = useUnistyles();
  const shadeOf = useShadeOf();
  return (
    <View style={styles.section}>
      <Text variant="label">Accent color</Text>
      <View style={optionGrid.grid}>
        {accents.map(({ color, name }) => (
          <Option
            color={shadeOf("icon", color)}
            key={color}
            label={name}
            onPress={() => setAccent(color)}
            selected={shadeOf("icon", color) === theme.colors.accent}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: { gap: theme.spacing.small },
}));
