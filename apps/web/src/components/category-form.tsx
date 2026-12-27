import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { ColorPicker, option } from "@/components/color-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { categoryColor, tint } from "@/lib/category-color";
import { ICONS, MAX_NAME } from "@/shared/categories";
import { layout } from "@/styles/tokens.stylex";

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
  const color = categoryColor(look.color);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(look);
      }}
      {...stylex.props(styles.form)}
    >
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_NAME}
          onValueChange={(name) => setLook({ ...look, name })}
          value={look.name}
        />
      </Field>
      <div {...stylex.props(styles.group)}>
        <Text as="h2" variant="label">
          Color
        </Text>
        <ColorPicker
          colorOf={categoryColor}
          onChange={(next) => setLook({ ...look, color: next })}
          value={look.color}
        />
      </div>
      <div {...stylex.props(styles.group)}>
        <Text as="h2" variant="label">
          Icon
        </Text>
        <div {...stylex.props(option.grid)}>
          {ICONS.map((icon) => {
            const selected = icon === (look.icon ?? "other");
            return (
              <button
                aria-label={icon}
                aria-pressed={selected}
                key={icon}
                onClick={() => setLook({ ...look, icon })}
                type="button"
                {...stylex.props(
                  option.option,
                  styles.fill(selected ? tint(color, 40) : tint(color, 14)),
                  selected && option.selected
                )}
              >
                <CategoryIcon color={look.color} name={icon} />
              </button>
            );
          })}
        </div>
      </div>
      <Button
        disabled={!look.name.trim()}
        fullWidth
        loading={pending}
        size="lg"
        type="submit"
      >
        Save
      </Button>
    </form>
  );
}

const styles = stylex.create({
  fill: (backgroundColor: string) => ({ backgroundColor }),
  form: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceLarge,
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
