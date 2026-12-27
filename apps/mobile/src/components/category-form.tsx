import { useState } from "react";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useCategoryColor } from "@/lib/category-color";
import { COLOR_COUNT, ICONS, MAX_NAME } from "@/shared/categories";
import { CategoryIcon } from "./category-icon";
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
        <View style={styles.grid}>
          {Array.from({ length: COLOR_COUNT }, (_, i) => (
            <Option
              color={colorOf(i)}
              // biome-ignore lint/suspicious/noArrayIndexKey: the index is the saved color.
              key={i}
              label={`Color ${i + 1}`}
              onPress={() => setLook({ ...look, color: i })}
              selected={i === look.color}
            />
          ))}
        </View>
      </View>
      <View style={styles.group}>
        <Text variant="label">Icon</Text>
        <View style={styles.grid}>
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

function Option({
  color,
  icon,
  iconColor,
  label,
  onPress,
  selected,
}: {
  color: string;
  icon?: string;
  iconColor?: number;
  label: string;
  onPress: () => void;
  selected: boolean;
}) {
  return (
    <View style={styles.cell}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={[styles.ring, selected && styles.selected]}
      >
        <View style={[styles.option, { backgroundColor: color }]}>
          {icon ? <CategoryIcon color={iconColor} name={icon} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  cell: { width: "16.66%" },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -2 },
  group: { gap: theme.spacing.small },
  option: {
    alignItems: "center",
    borderCurve: "continuous",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
  },
  ring: {
    borderColor: "transparent",
    borderCurve: "continuous",
    borderRadius: 18,
    borderWidth: 2,
    padding: 2,
  },
  selected: { borderColor: theme.colors.foreground },
}));
