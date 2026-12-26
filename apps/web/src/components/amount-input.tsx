import * as stylex from "@stylexjs/stylex";
import type { InputProps } from "@/components/ui/input";
import { Input } from "@/components/ui/input";
import { colors } from "@/styles/tokens.stylex";

/** A plain amount field, for forms. Entry uses the keypad instead. */
export function AmountInput(props: InputProps) {
  return (
    <span {...stylex.props(styles.wrap)}>
      <span aria-hidden {...stylex.props(styles.peso)}>
        ₱
      </span>
      <Input
        autoComplete="off"
        inputMode="decimal"
        placeholder="0"
        {...props}
        inset
      />
    </span>
  );
}

const styles = stylex.create({
  peso: {
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    insetBlock: 0,
    insetInlineStart: 12,
    pointerEvents: "none",
    position: "absolute",
  },
  wrap: { display: "block", position: "relative" },
});
