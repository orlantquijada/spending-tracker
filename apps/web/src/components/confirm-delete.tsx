import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
  const [asking, setAsking] = useState(false);
  const ask = () => setAsking(true);
  return (
    <>
      {icon ? (
        <IconButton
          icon={Trash2}
          label={`Delete ${name}`}
          loading={pending}
          onClick={ask}
        />
      ) : (
        <Button
          fullWidth
          loading={pending}
          onClick={ask}
          size="lg"
          variant="outline"
        >
          Delete
        </Button>
      )}
      <Dialog
        actionLabel="Delete"
        description={description}
        destructive
        onConfirm={async () => {
          if (await run(onDelete, "Couldn't delete. Try again.")) {
            onDone?.();
          }
        }}
        onOpenChange={setAsking}
        open={asking}
        title={`Delete ${name}?`}
      />
    </>
  );
}
