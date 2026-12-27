import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Button } from "./button";
import { Sheet } from "./sheet";
import { Text } from "./text";

/** Asks before doing something that's hard to undo, in a bottom sheet. */
export function Dialog({
  actionLabel,
  description,
  destructive = false,
  onConfirm,
  onOpenChange,
  open,
  title,
}: {
  actionLabel: string;
  description: string;
  destructive?: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open} title={title}>
      <Text tone="muted">{description}</Text>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button
            fullWidth
            onPress={() => onOpenChange(false)}
            size="lg"
            variant="soft"
          >
            Cancel
          </Button>
        </View>
        <View style={styles.action}>
          <Button
            fullWidth
            onPress={() => {
              onOpenChange(false);
              onConfirm();
            }}
            size="lg"
            variant={destructive ? "destructive" : "default"}
          >
            {actionLabel}
          </Button>
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  action: { flex: 1 },
  actions: { flexDirection: "row", gap: 12 },
});
