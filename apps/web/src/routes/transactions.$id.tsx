import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { EntryForm } from "@/components/entry-form";
import { Page, useGoBack } from "@/components/page";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { toDraft } from "@/shared/entry";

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
      actions={<DeleteButton id={id} />}
      categories={categories}
      initial={toDraft(row)}
      onSave={(entry) => update({ entry, id })}
    />
  );
}

function DeleteButton({ id }: { id: Id<"transactions"> }) {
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
        description="The account's balance goes back to what it was without it."
        destructive
        // Leaves first: the entry disappears before the delete finishes.
        onConfirm={() => {
          goBack();
          run(() => remove({ id }));
        }}
        onOpenChange={setAsking}
        open={asking}
        title="Delete this transaction?"
      />
    </>
  );
}
