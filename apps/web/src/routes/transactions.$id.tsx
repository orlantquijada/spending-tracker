import { createFileRoute, Navigate } from "@tanstack/react-router";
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
import { toId } from "@/lib/to-id";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { toDraft } from "@/shared/entry";
import { deleteText, loanOf } from "@/shared/transactions";
import { toTransferDraft } from "@/shared/transfer";

export const Route = createFileRoute("/transactions/$id")({
  component: EditTransaction,
});

function EditTransaction() {
  const id = toId("transactions", Route.useParams().id);
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const row = useQuery(api.transactions.get, { id });
  const recent = useQuery(api.transactions.recent);
  const update = useMutation(api.transactions.update);
  if (!(accounts && categories && recent) || row === undefined) {
    return null;
  }
  if (row?.kind === "transfer") {
    const loan = loanOf(row, accounts);
    // It also holds the loan's amount, so they change together.
    if (loan?.starts) {
      return (
        <Navigate params={{ id: loan.loan._id }} replace to="/loans/$id/edit" />
      );
    }
    return (
      <TransferForm
        accounts={accounts}
        actions={<DeleteButton id={id} kind={loan ? "payment" : "transfer"} />}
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
      recent={recent}
    />
  );
}

function DeleteButton({
  bill = false,
  id,
  kind = "transaction",
}: {
  /** It came from a recurring item. */
  bill?: boolean;
  id: Id<"transactions">;
  kind?: "payment" | "transaction" | "transfer";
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
        description={deleteText(kind, bill)}
        destructive
        // Leaves first: the entry disappears before the delete finishes.
        onConfirm={async () => {
          goBack();
          await run(() => remove({ id }));
        }}
        onOpenChange={setAsking}
        open={asking}
        title={`Delete this ${kind}?`}
      />
    </>
  );
}
