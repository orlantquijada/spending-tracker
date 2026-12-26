import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { LoanPayForm } from "@/components/loan-pay-form";
import { Page, useGoBack } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { loansIn, writeOffTitle } from "@/shared/loans";

export const Route = createFileRoute("/loans/$id/pay")({
  component: PayLoan,
  validateSearch: ({
    writeOff,
  }: Record<string, unknown>): { writeOff?: boolean } =>
    writeOff ? { writeOff: true } : {},
});

function PayLoan() {
  const { id } = Route.useParams();
  const { writeOff = false } = Route.useSearch();
  const goBack = useGoBack();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const loan = loansIn(accounts ?? []).find(({ _id }) => _id === id);
  const pay = useMutation(api.loans.pay);
  const giveUp = useMutation(api.loans.writeOff);
  const { pending, requestId, run } = useSubmit();
  return (
    <Page
      title={
        writeOff && loan ? writeOffTitle(loan.direction) : "Record a payment"
      }
    >
      {accounts && categories && loan ? (
        <LoanPayForm
          accounts={accounts}
          categories={categories}
          loan={loan}
          onSave={async ({ accountId, categoryId, interest, ...rest }) => {
            const entry = { ...rest, id: loan._id, requestId };
            const save = async () => {
              if (writeOff && categoryId) {
                await giveUp({ ...entry, categoryId });
              } else if (accountId) {
                await pay({ ...entry, accountId, categoryId, interest });
              }
            };
            if (await run(save)) {
              goBack();
            }
          }}
          pending={pending}
          writeOff={writeOff}
        />
      ) : null}
    </Page>
  );
}
