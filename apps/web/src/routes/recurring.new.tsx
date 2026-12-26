import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Page, useGoBack } from "@/components/page";
import { RecurringForm } from "@/components/recurring-form";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";

export const Route = createFileRoute("/recurring/new")({
  component: NewRecurring,
});

function NewRecurring() {
  const goBack = useGoBack();
  const today = useToday();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const create = useMutation(api.recurring.create);
  const { pending, run } = useSubmit();
  return (
    <Page title="New recurring item">
      {accounts && categories ? (
        <RecurringForm
          accounts={accounts}
          categories={categories}
          onSave={async (saved, date) => {
            if (
              await run(() => create({ ...saved, nextDate: date ?? today }))
            ) {
              goBack();
            }
          }}
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
