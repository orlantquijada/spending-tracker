import * as stylex from "@stylexjs/stylex";

const spin = stylex.keyframes({
  to: { transform: "rotate(360deg)" },
});

/** A ring in the current text color, so it fits any button or surface. */
export function Spinner({
  label = "Loading",
  size = 18,
}: {
  label?: string;
  size?: number;
}) {
  return (
    <span
      aria-label={label}
      role="status"
      {...stylex.props(styles.ring, styles.size(size))}
    />
  );
}

const styles = stylex.create({
  ring: {
    animationDuration: "700ms",
    animationIterationCount: "infinite",
    animationName: spin,
    animationTimingFunction: "linear",
    borderColor: "currentColor",
    borderRadius: "50%",
    borderRightColor: "transparent",
    borderStyle: "solid",
    borderWidth: 2,
    display: "inline-block",
    flexShrink: 0,
  },
  size: (size: number) => ({ height: size, width: size }),
});
