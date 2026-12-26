import DateTimePicker from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { useToday } from "@/lib/use-today";
import { today as dayAt } from "@/shared/dates";
import { formatDay } from "@/shared/format";
import { Icon } from "./ui/icon";
import { Pill } from "./ui/pill";
import { Text } from "./ui/text";

const manilaNoon = (date: string) => new Date(`${date}T12:00:00+08:00`);

/** Shows the date as "Today", and opens Android's calendar. */
export function DateField({
  onChange,
  value,
}: {
  onChange: (date: string) => void;
  value: string;
}) {
  const [open, setOpen] = useState(false);
  const today = useToday();
  const label = formatDay(value, today);
  return (
    <>
      <Pill
        accessibilityLabel={`Date: ${label}. Change`}
        onPress={() => setOpen(true)}
        variant="secondary"
      >
        <Icon name="calendar_today" size={18} />
        <Text variant="label">{label}</Text>
      </Pill>
      {open ? (
        <DateTimePicker
          maximumDate={manilaNoon(today)}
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
