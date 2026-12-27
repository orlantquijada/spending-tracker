import * as stylex from "@stylexjs/stylex";
import { COLOR_COUNT } from "@/shared/categories";
import { colors, layout } from "@/styles/tokens.stylex";

/** Every color to choose from. The number is what gets saved. */
export function ColorPicker({
  colorOf,
  onChange,
  value,
}: {
  colorOf: (color: number) => string;
  onChange: (color: number) => void;
  value: number | undefined;
}) {
  return (
    <div {...stylex.props(option.grid)}>
      {Array.from({ length: COLOR_COUNT }, (_, i) => (
        <button
          aria-label={`Color ${i + 1}`}
          aria-pressed={i === value}
          // biome-ignore lint/suspicious/noArrayIndexKey: the index is the saved color.
          key={i}
          onClick={() => onChange(i)}
          type="button"
          {...stylex.props(
            option.option,
            styles.fill(colorOf(i)),
            i === value && option.selected
          )}
        />
      ))}
    </div>
  );
}

const styles = stylex.create({
  fill: (backgroundColor: string) => ({ backgroundColor }),
});

/** A grid of choices, for colors and icons. */
export const option = stylex.create({
  grid: {
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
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
