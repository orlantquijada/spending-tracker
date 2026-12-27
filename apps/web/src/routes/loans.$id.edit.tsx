import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { useState } from "react";
import { LoanForm } from "@/components/loan-form";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { useSubmit } from "@/lib/use-submit";
import { loansIn, toLoanDraft } from "@/shared/loans";

export const Route = createFileRoute("/loans/$id/edit")({
  component: EditLoan,
});

function EditLoan() {
  const { id } = Route.useParams();
  const accounts = useAccounts();
  const loan = loansIn(accounts ?? []).find(({ _id }) => _id === id);
  const update = useMutation(api.loans.update);
  const { pending, save } = useSave();
  return (
    <Page title="Edit loan">
      {accounts && loan ? (
        <>
          <LoanForm
            accounts={accounts}
            initial={toLoanDraft(loan)}
            onSave={(next) => save(() => update({ ...next, id: loan._id }))}
            pending={pending}
            saved
          />
          {loan.start ? <DeleteLoan id={loan.start._id} /> : null}
        </>
      ) : null}
    </Page>
  );
}

/** Deletes a loan with no payments, by deleting the transfer that began it. */
function DeleteLoan({ id }: { id: Id<"transactions"> }) {
  const navigate = useNavigate();
  const remove = useMutation(api.transactions.remove);
  const { pending, run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button
        fullWidth
        loading={pending}
        onClick={() => setAsking(true)}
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
          if (await run(() => remove({ id }))) {
            await navigate({ replace: true, to: "/loans" });
          }
        }}
        onOpenChange={setAsking}
        open={asking}
        title="Delete this loan?"
      />
    </>
  );
}
