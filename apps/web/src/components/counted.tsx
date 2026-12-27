import * as stylex from "@stylexjs/stylex";
import type { useCounted } from "@/shared/entry";
import { useHideMoney } from "@/shared/hide-amounts";
import { colors, layout, text } from "@/styles/tokens.stylex";

/** Asks if a balance typed today already includes the entry. */
export function Counted({
  asked,
}: Pick<ReturnType<typeof useCounted>, "asked">) {
  const hide = useHideMoney();
  return asked.map(({ checked, id, label, onChange }) => (
    <label key={id} {...stylex.props(styles.row)}>
      <input
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
        {...stylex.props(styles.box)}
      />
      {hide(label)}
    </label>
  ));
}

const styles = stylex.create({
  box: {
    accentColor: colors.primary,
    flexShrink: 0,
    height: 20,
    margin: 0,
    width: 20,
  },
  row: {
    alignItems: "center",
    alignSelf: "center",
    cursor: "pointer",
    display: "flex",
    fontSize: text.labelSize,
    gap: layout.spaceSmall,
    lineHeight: text.labelLine,
    minHeight: 44,
  },
});
