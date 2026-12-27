import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { formatPeso } from "@/shared/format";
import { formatTyped, hasMath, typedGlyphs } from "@/shared/keypad";
import { ease } from "@/styles/motion.stylex";
import { colors, fonts } from "@/styles/tokens.stylex";

type Glyph = ReturnType<typeof typedGlyphs>[number] & { move?: "in" | "out" };

/** What's typed now, plus the characters still on their way out. */
function roll(shown: Glyph[], value: string) {
  const next: Glyph[] = typedGlyphs(value).map((glyph) => {
    const old = shown.find(({ key }) => key === glyph.key);
    return { ...glyph, move: old && old.move !== "out" ? old.move : "in" };
  });
  const keys = new Set(next.map(({ key }) => key));
  for (const [index, glyph] of shown.entries()) {
    if (!keys.has(glyph.key)) {
      // After the one it followed. If the others changed places, the browser
      // would roll them again.
      const before = next.findIndex(({ key }) => key === shown[index - 1]?.key);
      next.splice(before + 1, 0, { ...glyph, move: "out" });
    }
  }
  return next;
}

/** The typed math, large, over what it adds up to. */
export function AmountDisplay({
  amount,
  value,
}: {
  amount: number | undefined;
  value: string;
}) {
  const text = formatTyped(value);
  const [last, setLast] = useState(value);
  const [shown, setShown] = useState<Glyph[]>(() => typedGlyphs(value));
  if (value !== last) {
    setLast(value);
    setShown(roll(shown, value));
  }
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
        {/* Read instead of the digits, which briefly mix old and new. */}
        <span {...stylex.props(styles.spoken)}>{text}</span>
        <span aria-hidden {...stylex.props(styles.row)}>
          {shown.map(({ char, first, key, move, operator }) => (
            <span
              key={key}
              onAnimationEnd={() =>
                setShown((now) =>
                  now.filter(
                    (glyph) => glyph.key !== key || glyph.move !== "out"
                  )
                )
              }
              {...stylex.props(
                styles.glyph,
                operator && styles.operator,
                move === "in" && styles.in,
                move === "out" && (first ? styles.firstOut : styles.out)
              )}
            >
              <span {...stylex.props(styles.char)}>{char}</span>
            </span>
          ))}
        </span>
      </output>
      <span {...stylex.props(styles.result, styles.muted)}>
        {hasMath(value) && amount !== undefined
          ? `= ${formatPeso(amount)}`
          : null}
      </span>
    </div>
  );
}

const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";

// Digits rise in from below. Deleted ones drop back down, except the first,
// which leaves upward as the next one replaces it. The column opens and closes
// with them, so the others slide over to make room.
const below = {
  gridTemplateColumns: "0fr",
  opacity: 0,
  transform: "translateY(0.7em)",
};
const rollIn = stylex.keyframes({ from: below });
const rollOut = stylex.keyframes({ to: below });
const rollUp = stylex.keyframes({
  to: {
    gridTemplateColumns: "0fr",
    opacity: 0,
    transform: "translateY(-0.7em)",
  },
});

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
  char: { minWidth: 0 },
  firstOut: { animationName: rollUp },
  glyph: {
    // 0ms still ends, which is what removes a deleted digit.
    animationDuration: { default: "250ms", [REDUCED_MOTION]: "0ms" },
    animationFillMode: "both",
    animationTimingFunction: ease.out,
    display: "inline-grid",
    gridTemplateColumns: "1fr",
  },
  in: { animationName: rollIn },
  muted: { color: colors.mutedForeground },
  operator: { marginInline: "0.25em" },
  out: { animationName: rollOut },
  // Keeps its line when empty, so the amount doesn't jump.
  result: { fontSize: 20, height: 28, lineHeight: "28px" },
  row: { display: "flex" },
  size: (fontSize: string) => ({ fontSize }),
  spoken: {
    clipPath: "inset(50%)",
    height: 1,
    overflow: "hidden",
    position: "absolute",
    width: 1,
  },
  typed: { fontWeight: 600, lineHeight: 1.2, whiteSpace: "nowrap" },
});
