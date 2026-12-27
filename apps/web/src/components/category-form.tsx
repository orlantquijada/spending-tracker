import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import type { Category } from "@/components/category-tile";
import { ColorPicker, option } from "@/components/color-picker";
import { Form } from "@/components/form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { shadeOf } from "@/lib/category-color";
import { ICONS, MAX_NAME } from "@/shared/categories";
import { stack } from "@/styles/stack";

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
  return (
    <Form
      onSave={look.name.trim() ? () => onSave(look) : undefined}
      pending={pending}
    >
      <Field label="Name">
        <Input
          enterKeyHint="done"
          maxLength={MAX_NAME}
          onValueChange={(name) => setLook({ ...look, name })}
          value={look.name}
        />
      </Field>
      <div {...stylex.props(stack.small)}>
        <Text as="h2" variant="label">
          Color
        </Text>
        <ColorPicker
          onChange={(next) => setLook({ ...look, color: next })}
          value={look.color}
        />
      </div>
      <div {...stylex.props(stack.small)}>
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
                  option.fill(shadeOf(selected ? "fill" : "tile", look.color)),
                  selected && option.selected
                )}
              >
                <CategoryIcon color={look.color} name={icon} />
              </button>
            );
          })}
        </div>
      </div>
    </Form>
  );
}
