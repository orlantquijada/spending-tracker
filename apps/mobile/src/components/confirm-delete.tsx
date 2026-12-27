import { Alert } from "react-native";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { useSubmit } from "@/lib/use-submit";

/** Asks, then deletes. The server refuses, and says why, while something uses
 * the item. */
export function ConfirmDelete({
  description = "You can't undo this.",
  icon = false,
  name,
  onDelete,
  onDone,
}: {
  description?: string;
  /** Shows a small icon, for a row in a list. */
  icon?: boolean;
  name: string;
  onDelete: () => Promise<unknown>;
  onDone?: () => void;
}) {
  const { pending, run } = useSubmit();
  const confirm = async () => {
    if (await run(onDelete, "Couldn't delete. Try again.")) {
      onDone?.();
    }
  };
  const ask = () =>
    Alert.alert(`Delete ${name}?`, description, [
      { style: "cancel", text: "Cancel" },
      { onPress: confirm, style: "destructive", text: "Delete" },
    ]);
  return icon ? (
    <IconButton
      icon="delete"
      label={`Delete ${name}`}
      loading={pending}
      onPress={ask}
    />
  ) : (
    <Button
      fullWidth
      loading={pending}
      onPress={ask}
      size="lg"
      variant="outline"
    >
      Delete
    </Button>
  );
}
