import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useCategoryColor } from "@/lib/category-color";
import { ICONS, MAX_NAME } from "@/shared/categories";
import { ColorPicker, Option, optionGrid } from "./color-picker";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { Text } from "./ui/text";

export interface CategoryLook {
  color: number;
  icon?: string;
  name: string;
}

/** Name, color, and icon, for a new or existing category. */
export function CategoryForm({
  initial,
  onSave,
  pending,
}: {
  initial: CategoryLook;
  onSave: (look: CategoryLook) => void;
  pending: boolean;
}) {
  const [look, setLook] = useState(initial);
  const colorOf = useCategoryColor();
  return (
    <>
      <Field label="Name">
        <FieldLabel />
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
          colorOf={colorOf}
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
                color={colorOf(look.color, selected ? 0.4 : 0.14)}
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
      <Button
        disabled={!look.name.trim()}
        fullWidth
        loading={pending}
        onPress={() => onSave(look)}
        size="lg"
      >
        Save
      </Button>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
}));
