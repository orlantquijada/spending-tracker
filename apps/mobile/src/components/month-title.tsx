import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useToday } from "@/lib/use-today";
import { addMonths } from "@/shared/dates";
import { formatMonth } from "@/shared/format";
import { IconButton } from "./ui/icon-button";
import { Heading } from "./ui/text";

/** The month as a screen title, with buttons to change it. */
export function MonthTitle({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const today = useToday();
  return (
    <View style={styles.row}>
      <IconButton
        icon="chevron_left"
        label="Previous month"
        onPress={() => onChange(addMonths(month, -1))}
      />
      <Heading>{formatMonth(month, today)}</Heading>
      <IconButton
        disabled={month >= today.slice(0, 7)}
        icon="chevron_right"
        label="Next month"
        onPress={() => onChange(addMonths(month, 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The chevron lines up with the screen's edge, not its round button.
  row: { alignItems: "center", flexDirection: "row", marginLeft: -12 },
});
