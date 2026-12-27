import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Page } from "@/components/page";
import { RecurringForm } from "@/components/recurring-form";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { useToday } from "@/lib/use-today";

export const Route = createFileRoute("/recurring/new")({
  component: NewRecurring,
});

function NewRecurring() {
  const today = useToday();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const create = useMutation(api.recurring.create);
  const { pending, save } = useSave();
  return (
    <Page title="New recurring item">
      {accounts && categories ? (
        <RecurringForm
          accounts={accounts}
          categories={categories}
          onSave={(saved, date) =>
            save(() => create({ ...saved, nextDate: date ?? today }))
          }
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
