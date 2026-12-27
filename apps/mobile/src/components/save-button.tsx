import { Button } from "./ui/button";

/** A form's Save button. */
export function SaveButton({
  onSave,
  pending,
}: {
  /** Missing until the form can be saved. */
  onSave: (() => void) | undefined;
  pending: boolean;
}) {
  return (
    <Button
      disabled={!onSave}
      fullWidth
      loading={pending}
      onPress={() => onSave?.()}
      size="lg"
    >
      Save
    </Button>
  );
}
