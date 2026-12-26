import * as stylex from "@stylexjs/stylex";
import { colors, text } from "@/styles/tokens.stylex";

/** Picks one of a few options that are all in view. */
export function Segmented<Value extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: Value) => void;
  options: { label: string; value: Value }[];
  value: Value;
}) {
  return (
    <div aria-label={label} role="radiogroup" {...stylex.props(styles.track)}>
      {options.map((option) => (
        // biome-ignore lint/a11y/useSemanticElements: a button styles like the rest.
        <button
          aria-checked={option.value === value}
          key={option.value}
          onClick={() => onChange(option.value)}
          role="radio"
          type="button"
          {...stylex.props(
            styles.option,
            option.value === value && styles.selected
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

const styles = stylex.create({
  option: {
    backgroundColor: "transparent",
    borderRadius: 999,
    borderStyle: "none",
    color: colors.mutedForeground,
    cursor: "pointer",
    flexBasis: 0,
    flexGrow: 1,
    fontSize: text.labelSize,
    fontWeight: 500,
    lineHeight: text.labelLine,
    minHeight: 40,
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
  },
  selected: {
    backgroundColor: colors.card,
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.12)",
    color: colors.foreground,
  },
  track: {
    backgroundColor: colors.muted,
    borderRadius: 999,
    display: "flex",
    padding: 3,
  },
});
