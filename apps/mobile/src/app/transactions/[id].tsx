import { useMutation, useQuery } from "convex/react";
import { Redirect, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { EntryForm } from "@/components/entry-form";
import { Screen } from "@/components/screen";
import { TransferForm } from "@/components/transfer-form";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { toDraft } from "@/shared/entry";
import { deleteText, loanOf } from "@/shared/transactions";
import { toTransferDraft } from "@/shared/transfer";

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: Id<"transactions"> }>();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const recent = useQuery(api.transactions.recent);
  const row = useQuery(api.transactions.get, { id });
  const update = useMutation(api.transactions.update);
  if (!(accounts && categories && recent) || row === undefined) {
    return null;
  }
  if (row?.kind === "transfer") {
    const loan = loanOf(row, accounts);
    // It also holds the loan's amount, so they change together.
    if (loan?.starts) {
      return (
        <Redirect
          href={{
            params: { id: loan.loan._id },
            pathname: "/loans/[id]/edit",
          }}
        />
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
      <Screen>
        <Stack.Screen options={{ headerShown: true }} />
        <Text tone="muted">This transaction was deleted.</Text>
      </Screen>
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
  const remove = useMutation(api.transactions.remove);
  const goBack = useGoBack();
  const { run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton
        icon="delete"
        label="Delete"
        onPress={() => setAsking(true)}
      />
      <Dialog
        actionLabel="Delete"
        description={deleteText(kind, bill)}
        destructive
        // Leaves first: the entry disappears before the delete finishes.
        onConfirm={() => {
          goBack();
          run(() => remove({ id }));
        }}
        onOpenChange={setAsking}
        open={asking}
        title={`Delete this ${kind}?`}
      />
    </>
  );
}
