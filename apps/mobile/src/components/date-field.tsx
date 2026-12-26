import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { useUnistyles } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import { today as dayAt } from "@/shared/dates";
import { formatDay } from "@/shared/format";
import { Icon } from "./ui/icon";
import { Pill } from "./ui/pill";
import { Text } from "./ui/text";

const manilaNoon = (date: string) => new Date(`${date}T12:00:00+08:00`);

/** Shows the date as "Today", and opens Android's calendar. */
export function DateField({
  label = "Date",
  onChange,
  range = "past",
  value,
}: {
  label?: string;
  onChange: (date: string) => void;
  /** Which days can be picked. Each includes today. */
  range?: "future" | "past";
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
          maximumDate={range === "past" ? manilaNoon(today) : undefined}
          minimumDate={range === "future" ? manilaNoon(today) : undefined}
          onDismiss={() => setOpen(false)}
          onValueChange={(_: unknown, picked: Date) => {
            setOpen(false);
            onChange(dayAt(picked.getTime()));
          }}
          timeZoneName="Asia/Manila"
          value={manilaNoon(value)}
        />
      ) : null}
    </>
  );
}
