import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { option } from "@/components/color-picker";
import { Text } from "@/components/ui/text";
import { accent } from "@/lib/accent";
import { shadeOf } from "@/lib/category-color";
import { accents } from "@/shared/tokens";
import { layout } from "@/styles/tokens.stylex";

/** Changes the color of buttons and the open tab, on this device. */
export function AccentPicker() {
  const [picked, setPicked] = useState(accent.get);
  return (
    <section {...stylex.props(styles.section)}>
      <Text as="h2" variant="label">
        Accent color
      </Text>
      <div {...stylex.props(option.grid)}>
        {accents.map(({ color, name }) => (
          <button
            aria-label={name}
            aria-pressed={color === picked}
            key={color}
            onClick={() => {
              accent.set(color);
              setPicked(color);
            }}
            type="button"
            {...stylex.props(
              option.option,
              styles.fill(shadeOf("icon", color)),
              color === picked && option.selected
            )}
          />
        ))}
      </div>
    </section>
  );
}

const styles = stylex.create({
  fill: (backgroundColor: string) => ({ backgroundColor }),
  section: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
