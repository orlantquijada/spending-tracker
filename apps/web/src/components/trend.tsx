import * as stylex from "@stylexjs/stylex";
import { Text } from "@/components/ui/text";
import { useToday } from "@/lib/use-today";
import {
  formatCompact,
  formatMonth,
  formatMonthShort,
  formatPeso,
} from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import { colors, layout } from "@/styles/tokens.stylex";

/** A column for each month, with the last one standing out. */
export function Trend({
  months,
}: {
  months: { amount: number; month: string }[];
}) {
  const today = useToday();
  const hide = useHideMoney();
  const most = Math.max(...months.map(({ amount }) => amount));
  return (
    <ol {...stylex.props(styles.chart)}>
      {months.map(({ amount, month }, i) => {
        const last = i === months.length - 1;
        const label = hide(
          `${formatMonth(month, today)}: ${formatPeso(amount)}`
        );
        return (
          <li
            aria-label={label}
            key={month}
            title={label}
            {...stylex.props(styles.month)}
          >
            <span aria-hidden {...stylex.props(styles.plot)}>
              <Text numeric tone={last ? "default" : "muted"} variant="caption">
                {`₱${formatCompact(amount)}`}
              </Text>
              <span
                {...stylex.props(
                  styles.bar(`${most > 0 ? (amount / most) * 100 : 0}px`),
                  last && styles.last
                )}
              />
            </span>
            <span aria-hidden {...stylex.props(styles.name)}>
              <Text tone={last ? "default" : "muted"} variant="caption">
                {formatMonthShort(month)}
              </Text>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const styles = stylex.create({
  bar: (height: string) => ({
    backgroundColor: colors.mutedForeground,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    height,
    opacity: 0.5,
    width: 24,
  }),
  chart: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    listStyleType: "none",
    margin: 0,
    paddingBlock: layout.spaceMedium,
    paddingInline: layout.spaceSmall,
  },
  last: { backgroundColor: colors.accent, opacity: 1 },
  month: {
    display: "flex",
    flexBasis: 0,
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    textAlign: "center",
  },
  name: { paddingTop: 6 },
  plot: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomStyle: "solid",
    borderBottomWidth: 1,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    // The tallest bar is 100, under its amount.
    height: 121,
    justifyContent: "flex-end",
  },
});
