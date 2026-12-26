import * as stylex from "@stylexjs/stylex";
import { formatPeso } from "@/shared/format";
import { formatTyped, hasMath } from "@/shared/keypad";
import { colors, fonts } from "@/styles/tokens.stylex";

/** The typed math, large, over what it adds up to. */
export function AmountDisplay({
  amount,
  value,
}: {
  amount: number | undefined;
  value: string;
}) {
  const text = formatTyped(value);
  return (
    <div {...stylex.props(styles.box)}>
      <output
        aria-label="Amount"
        {...stylex.props(
          styles.typed,
          // ponytail: rough fit by character count; measure if fonts change.
          styles.size(`min(56px, ${Math.floor(165 / text.length)}cqi)`),
          value === "" && styles.muted
        )}
      >
        {text}
      </output>
      <span {...stylex.props(styles.result, styles.muted)}>
        {hasMath(value) && amount !== undefined
          ? `= ${formatPeso(amount)}`
          : null}
      </span>
    </div>
  );
}

const styles = stylex.create({
  box: {
    alignItems: "center",
    containerType: "inline-size",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    fontFamily: fonts.numeric,
    fontVariantNumeric: "tabular-nums",
    justifyContent: "center",
    minHeight: 104,
  },
  muted: { color: colors.mutedForeground },
  // Keeps its line when empty, so the amount doesn't jump.
  result: { fontSize: 20, height: 28, lineHeight: "28px" },
  size: (fontSize: string) => ({ fontSize }),
  typed: { fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap" },
});
