import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { LoanForm } from "@/components/loan-form";
import { Page } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { EMPTY_LOAN } from "@/shared/loans";

interface Search {
  person?: string;
}

export const Route = createFileRoute("/loans/new")({
  component: NewLoan,
  validateSearch: ({ person }: Record<string, unknown>): Search =>
    person === undefined ? {} : { person: String(person) },
});

function NewLoan() {
  const { person = "" } = Route.useSearch();
  const accounts = useAccounts();
  const create = useMutation(api.loans.create);
  const { pending, requestId, save } = useSave();
  return (
    <Page title="New loan">
      {accounts ? (
        <LoanForm
          accounts={accounts}
          initial={{ ...EMPTY_LOAN, person }}
          onSave={(loan, direction) =>
            save(() => create({ ...loan, direction, requestId }))
          }
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
