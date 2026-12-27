import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useShadeOf } from "@/lib/category-color";
import { ICONS, MAX_NAME } from "@/shared/categories";
import type { Category } from "./category-tile";
import { ColorPicker, Option, optionGrid } from "./color-picker";
import { SaveButton } from "./save-button";
import { Field } from "./ui/field";
import { Input } from "./ui/input";
import { Text } from "./ui/text";

/** Name, color, and icon, for a new or existing category. */
export function CategoryForm({
  initial,
  onSave,
  pending,
}: {
  initial: Category;
  onSave: (look: Category) => void;
  pending: boolean;
}) {
  const [look, setLook] = useState(initial);
  const shadeOf = useShadeOf();
  return (
    <>
      <Field label="Name">
        <Input
          maxLength={MAX_NAME}
          onChangeText={(name) => setLook({ ...look, name })}
          returnKeyType="done"
          value={look.name}
        />
      </Field>
      <View style={styles.group}>
        <Text variant="label">Color</Text>
        <ColorPicker
          onChange={(color) => setLook({ ...look, color })}
          value={look.color}
        />
      </View>
      <View style={styles.group}>
        <Text variant="label">Icon</Text>
        <View style={optionGrid.grid}>
          {ICONS.map((icon) => {
            const selected = icon === (look.icon ?? "other");
            return (
              <Option
                color={shadeOf(selected ? "fill" : "tile", look.color)}
                icon={icon}
                iconColor={look.color}
                key={icon}
                label={icon}
                onPress={() => setLook({ ...look, icon })}
                selected={selected}
              />
            );
          })}
        </View>
      </View>
      <SaveButton
        onSave={look.name.trim() ? () => onSave(look) : undefined}
        pending={pending}
      />
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
}));
