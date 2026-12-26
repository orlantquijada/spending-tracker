import * as stylex from "@stylexjs/stylex";
import { colors } from "@/styles/tokens.stylex";

/** A thin bar, filled up to `share`, from 0 to 1. Decorative: the words beside
 * it say the same. */
export function Progress({
  color,
  share,
  thick = false,
}: {
  color: string;
  share: number;
  thick?: boolean;
}) {
  const filled = Math.min(1, Math.max(0, share));
  return (
    <span
      aria-hidden
      {...stylex.props(styles.track, thick ? styles.thick : styles.thin)}
    >
      {filled > 0 ? (
        <span {...stylex.props(styles.bar(`${filled * 100}%`, color))} />
      ) : null}
    </span>
  );
}

const styles = stylex.create({
  bar: (width: string, backgroundColor: string) => ({
    backgroundColor,
    borderRadius: 999,
    height: "100%",
    minWidth: 4,
    width,
  }),
  thick: { height: 8 },
  thin: { height: 4 },
  track: {
    backgroundColor: colors.muted,
    borderRadius: 999,
    display: "flex",
    flexGrow: 1,
    overflow: "hidden",
  },
});
