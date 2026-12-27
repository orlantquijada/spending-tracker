import { Archive, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { useSubmit } from "@/lib/use-submit";

interface Props {
  description?: string;
  disabled?: boolean;
  /** A small icon for a row in a list, or a small button for a card. */
  look?: "icon" | "small";
  name: string;
  onConfirm: () => Promise<unknown>;
  onDone?: () => void;
  /** For the icon look. */
  size?: "lg";
}

/** Asks, then deletes. The server refuses, and says why, while something uses
 * the item. */
export function ConfirmDelete(props: Props) {
  return (
    <ConfirmButton
      description="You can't undo this."
      {...props}
      action="Delete"
    />
  );
}

export function ConfirmArchive(props: Props) {
  return (
    <ConfirmButton
      description="This hides it. Old transactions keep it, and you can restore it later."
      {...props}
      action="Archive"
    />
  );
}

function ConfirmButton({
  action,
  description,
  disabled,
  look,
  name,
  onConfirm,
  onDone,
  size,
}: Props & { action: "Archive" | "Delete"; description: string }) {
  const { pending, run } = useSubmit();
  const [asking, setAsking] = useState(false);
  const deletes = action === "Delete";
  const ask = () => setAsking(true);
  return (
    <>
      {look === "icon" ? (
        <IconButton
          icon={deletes ? Trash2 : Archive}
          label={`${action} ${name}`}
          loading={pending}
          onClick={ask}
          size={size}
        />
      ) : (
        <Button
          disabled={disabled}
          fullWidth={!look}
          loading={pending}
          onClick={ask}
          size={look ? "default" : "lg"}
          variant="soft"
        >
          {action}
        </Button>
      )}
      <Dialog
        actionLabel={action}
        description={description}
        destructive={deletes}
        onConfirm={async () => {
          if (
            await run(onConfirm, `Couldn't ${action.toLowerCase()}. Try again.`)
          ) {
            onDone?.();
          }
        }}
        onOpenChange={setAsking}
        open={asking}
        title={`${action} ${name}?`}
      />
    </>
  );
}
