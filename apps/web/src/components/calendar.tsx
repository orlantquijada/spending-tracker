import * as stylex from "@stylexjs/stylex";
import { Text } from "@/components/ui/text";
import { useToday } from "@/lib/use-today";
import {
  formatCompact,
  formatDate,
  formatPeso,
  WEEKDAYS,
} from "@/shared/format";
import { useHidden, useHideMoney } from "@/shared/hide-amounts";
import type { DaySums } from "@/shared/stats";
import { weeksOf } from "@/shared/stats";
import { colors, layout } from "@/styles/tokens.stylex";

/** A month of days, each with what came in and went out. */
export function Calendar({
  days,
  month,
  onPick,
  picked,
}: {
  days: Map<string, DaySums>;
  month: string;
  onPick: (date: string) => void;
  picked: string | undefined;
}) {
  const today = useToday();
  const hidden = useHidden();
  const hide = useHideMoney();
  const short = (centavos: number) =>
    hidden ? "•••" : formatCompact(centavos);
  return (
    <div {...stylex.props(styles.weeks)}>
      <div aria-hidden {...stylex.props(styles.week)}>
        {WEEKDAYS.map((name) => (
          <span key={name} {...stylex.props(styles.cell)}>
            <Text tone="muted" variant="caption">
              {name}
            </Text>
          </span>
        ))}
      </div>
      {weeksOf(month).map((week, i) => (
        <div key={week.find(Boolean)} {...stylex.props(styles.week)}>
          {week.map((date, weekday) => {
            if (!date) {
              // biome-ignore lint/suspicious/noArrayIndexKey: a blank is only its place.
              return <span key={`${i} ${weekday}`} />;
            }
            const { income = 0, spending = 0 } = days.get(date) ?? {};
            return (
              <button
                aria-label={[
                  formatDate(date, today),
                  income > 0 && hide(`earned ${formatPeso(income)}`),
                  spending > 0 && hide(`spent ${formatPeso(spending)}`),
                ]
                  .filter(Boolean)
                  .join(", ")}
                aria-pressed={date === picked}
                disabled={date > today}
                key={date}
                onClick={() => onPick(date)}
                type="button"
                {...stylex.props(
                  styles.cell,
                  styles.day,
                  date === picked && styles.picked
                )}
              >
                <span
                  {...stylex.props(
                    styles.number,
                    date === today && styles.today
                  )}
                >
                  {Number(date.slice(8))}
                </span>
                {income > 0 ? (
                  <Text numeric tone="income" variant="caption">
                    +{short(income)}
                  </Text>
                ) : null}
                {spending > 0 ? (
                  <Text numeric variant="caption">
                    −{short(spending)}
                  </Text>
                ) : null}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

const styles = stylex.create({
  cell: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    whiteSpace: "nowrap",
  },
  day: {
    backgroundColor: "transparent",
    borderRadius: 12,
    borderStyle: "none",
    color: { ":disabled": colors.mutedForeground, default: colors.foreground },
    cursor: { ":disabled": "default", default: "pointer" },
    minHeight: 64,
    outlineColor: colors.ring,
    outlineOffset: -2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    paddingBlock: 4,
    paddingInline: 0,
  },
  number: {
    borderRadius: 999,
    fontSize: 14,
    fontWeight: 500,
    lineHeight: "24px",
    minWidth: 24,
    textAlign: "center",
  },
  picked: { backgroundColor: colors.muted },
  today: {
    backgroundColor: colors.primary,
    color: colors.primaryForeground,
  },
  week: {
    display: "grid",
    gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
  },
  weeks: {
    display: "flex",
    flexDirection: "column",
    marginInline: `calc(-1 * ${layout.spaceSmall})`,
  },
});
