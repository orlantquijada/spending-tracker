import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { EntryForm } from "@/components/entry-form";
import { Page, useGoBack } from "@/components/page";
import { TransferForm } from "@/components/transfer-form";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { toDraft } from "@/shared/entry";
import { toTransferDraft } from "@/shared/transfer";

export const Route = createFileRoute("/transactions/$id")({
  component: EditTransaction,
});

function EditTransaction() {
  const id = Route.useParams().id as Id<"transactions">;
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const row = useQuery(api.transactions.get, { id });
  const update = useMutation(api.transactions.update);
  if (!(accounts && categories) || row === undefined) {
    return null;
  }
  if (row?.kind === "transfer") {
    return (
      <TransferForm
        accounts={accounts}
        actions={<DeleteButton id={id} transfer />}
        initial={toTransferDraft(row)}
        onSave={(entry) => update({ entry, id })}
      />
    );
  }
  if (!(row && "categoryId" in row)) {
    return (
      <Page title="Transaction">
        <Text tone="muted">This transaction was deleted.</Text>
      </Page>
    );
  }
  return (
    <EntryForm
      accounts={accounts}
      actions={<DeleteButton bill={!!row.recurring} id={id} />}
      categories={categories}
      initial={toDraft(row)}
      onSave={(entry) => update({ entry, id })}
    />
  );
}

function DeleteButton({
  bill = false,
  id,
  transfer = false,
}: {
  /** It came from a recurring item. */
  bill?: boolean;
  id: Id<"transactions">;
  transfer?: boolean;
}) {
  const goBack = useGoBack();
  const remove = useMutation(api.transactions.remove);
  const { run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton
        icon={Trash2}
        label="Delete"
        onClick={() => setAsking(true)}
        size="lg"
      />
      <Dialog
        actionLabel="Delete"
        description={
          transfer
            ? "Both accounts go back to what they were without it."
            : `The account's balance goes back to what it was without it.${bill ? " A bill's latest payment also returns it to To do." : ""}`
        }
        destructive
        // Leaves first: the entry disappears before the delete finishes.
        onConfirm={() => {
          goBack();
          run(() => remove({ id }));
        }}
        onOpenChange={setAsking}
        open={asking}
        title={`Delete this ${transfer ? "transfer" : "transaction"}?`}
      />
    </>
  );
}
