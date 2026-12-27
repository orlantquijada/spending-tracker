import { StyleSheet } from "react-native-unistyles";
import { selection } from "@/lib/haptics";
import type { useCounted } from "@/shared/entry";
import { useHideMoney } from "@/shared/hide-amounts";
import { Icon } from "./ui/icon";
import { PressableScale } from "./ui/pressable-scale";
import { Text } from "./ui/text";

/** Asks if a balance typed today already includes the entry. */
export function Counted({
  asked,
}: Pick<ReturnType<typeof useCounted>, "asked">) {
  const hide = useHideMoney();
  return asked.map(({ checked, id, label, onChange }) => (
    <PressableScale
      accessibilityLabel={hide(label)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      key={id}
      onPress={() => {
        selection();
        onChange(!checked);
      }}
      style={styles.row}
    >
      <Icon name={checked ? "check_box" : "check_box_outline_blank"} />
      <Text style={styles.label} variant="small">
        {label}
      </Text>
    </PressableScale>
  ));
}

const styles = StyleSheet.create((theme) => ({
  label: { flexShrink: 1 },
  row: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: theme.spacing.small,
    minHeight: 48,
  },
}));
