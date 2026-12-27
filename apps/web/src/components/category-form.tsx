import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { categoryColor, tint } from "@/lib/category-color";
import { COLOR_COUNT, ICONS, MAX_NAME } from "@/shared/categories";
import { colors, layout } from "@/styles/tokens.stylex";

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
        <div {...stylex.props(styles.grid)}>
          {Array.from({ length: COLOR_COUNT }, (_, i) => (
            <button
              aria-label={`Color ${i + 1}`}
              aria-pressed={i === look.color}
              // biome-ignore lint/suspicious/noArrayIndexKey: the index is the saved color.
              key={i}
              onClick={() => setLook({ ...look, color: i })}
              type="button"
              {...stylex.props(
                styles.option,
                styles.fill(categoryColor(i)),
                i === look.color && styles.selected
              )}
            />
          ))}
        </div>
      </div>
      <div {...stylex.props(styles.group)}>
        <Text as="h2" variant="label">
          Icon
        </Text>
        <div {...stylex.props(styles.grid)}>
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
                  styles.option,
                  styles.fill(selected ? tint(color, 40) : tint(color, 14)),
                  selected && styles.selected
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
  grid: {
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  option: {
    alignItems: "center",
    borderRadius: 14,
    borderStyle: "none",
    color: colors.foreground,
    cursor: "pointer",
    display: "flex",
    height: 48,
    justifyContent: "center",
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    touchAction: "manipulation",
  },
  selected: {
    boxShadow: `0 0 0 2px ${colors.background}, 0 0 0 4px ${colors.foreground}`,
  },
});
