import { useMutation, useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { LoanForm } from "@/components/loan-form";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { loansIn, toLoanDraft } from "@/shared/loans";

export default function EditLoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const goBack = useGoBack();
  const accounts = useAccounts();
  const loan = loansIn(accounts ?? []).find(({ _id }) => _id === id);
  const update = useMutation(api.loans.update);
  const { pending, run } = useSubmit();
  return (
    <Screen>
      {accounts && loan ? (
        <>
          <LoanForm
            accounts={accounts}
            initial={toLoanDraft(loan)}
            onSave={async (next) => {
              if (await run(() => update({ ...next, id: loan._id }))) {
                goBack();
              }
            }}
            pending={pending}
            saved
          />
          <DeleteLoan id={loan._id} />
        </>
      ) : null}
    </Screen>
  );
}

/** Deletes a loan with no payments, by deleting the transfer that began it. */
function DeleteLoan({ id }: { id: Id<"accounts"> }) {
  // Interest can have an earlier date, but it isn't on the loan itself.
  const start = useQuery(api.loans.log, { id })?.findLast(
    ({ accountId }) => accountId === id
  );
  const remove = useMutation(api.transactions.remove);
  const { pending, run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button
        fullWidth
        loading={pending}
        onPress={() => setAsking(true)}
        size="lg"
        variant="secondary"
      >
        Delete loan
      </Button>
      <Dialog
        actionLabel="Delete"
        description="The account goes back to what it was without it."
        destructive
        onConfirm={async () => {
          if (start && (await run(() => remove({ id: start._id })))) {
            router.dismissTo("/loans");
          }
        }}
        onOpenChange={setAsking}
        open={asking}
        title="Delete this loan?"
      />
    </>
  );
}
