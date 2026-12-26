import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { useUnistyles } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import { formatDay } from "@/shared/format";
import { Icon } from "./ui/icon";
import { Pill } from "./ui/pill";
import { Text } from "./ui/text";

// The calendar shows and returns days in the phone's own timezone, so these
// convert there and back in it. The date itself never moves.
const toPhone = (date: string) => new Date(`${date}T12:00:00`);
const fromPhone = (day: Date) =>
  new Date(day.getTime() - day.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);

/** Shows the date as "Today", and opens Android's calendar. */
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
  const [open, setOpen] = useState(false);
  const { theme } = useUnistyles();
  const today = useToday();
  const text = formatDay(value, today);
  return (
    <>
      <Pill
        accessibilityLabel={`${label}: ${text}. Change`}
        onPress={() => setOpen(true)}
        variant="secondary"
      >
        <Icon name="calendar_today" size={18} />
        <Text variant="label">{text}</Text>
      </Pill>
      {open ? (
        <DateTimePicker
          accentColor={theme.colors.accent}
          maximumDate={range === "past" ? toPhone(today) : undefined}
          minimumDate={range === "future" ? toPhone(today) : undefined}
          onDismiss={() => setOpen(false)}
          onValueChange={(_: unknown, picked: Date) => {
            setOpen(false);
            onChange(fromPhone(picked));
          }}
          value={toPhone(value)}
        />
      ) : null}
    </>
  );
}
