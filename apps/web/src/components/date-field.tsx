import * as stylex from "@stylexjs/stylex";
import { CalendarDays } from "lucide-react";
import { useToday } from "@/lib/use-today";
import { isDate } from "@/shared/dates";
import { formatDay } from "@/shared/format";
import { colors, text } from "@/styles/tokens.stylex";

/** Shows the date as "Today", over the browser's own date picker. */
export function DateField({
  label = "Date",
  onChange,
  range = "past",
  value,
}: {
  label?: string;
  onChange: (date: string) => void;
  /** Which days can be picked. Past and future include today. */
  range?: "any" | "future" | "past";
  value: string;
}) {
  const today = useToday();
  const min = range === "future" ? today : undefined;
  const max = range === "past" ? today : undefined;
  return (
    <span {...stylex.props(styles.field)}>
      <CalendarDays aria-hidden size={18} />
      {formatDay(value, today)}
      <input
        aria-label={label}
        max={max}
        // A date that already passed is still valid until someone changes it.
        min={min && value < min ? value : min}
        onChange={(event) => {
          const { value: next } = event.target;
          if (isDate(next) && next <= (max ?? next) && next >= (min ?? next)) {
            onChange(next);
          }
        }}
        // Desktop browsers open it only from the calendar icon, which is hidden.
        onClick={(event) => event.currentTarget.showPicker?.()}
        required
        type="date"
        value={value}
        {...stylex.props(styles.input)}
      />
    </span>
  );
}

const styles = stylex.create({
  field: {
    alignItems: "center",
    backgroundColor: colors.secondary,
    borderRadius: 999,
    display: "inline-flex",
    flexShrink: 0,
    fontSize: text.labelSize,
    fontWeight: 500,
    gap: 6,
    lineHeight: text.labelLine,
    minHeight: 40,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-within": "solid", default: "none" },
    outlineWidth: 2,
    paddingInline: 14,
    position: "relative",
  },
  input: {
    appearance: "none",
    cursor: "pointer",
    // 16 px keeps iOS Safari from zooming in on focus.
    fontSize: 16,
    height: "100%",
    inset: 0,
    margin: 0,
    opacity: 0,
    padding: 0,
    position: "absolute",
    width: "100%",
  },
});
