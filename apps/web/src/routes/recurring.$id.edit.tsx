import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Page, useGoBack } from "@/components/page";
import { RecurringForm } from "@/components/recurring-form";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { toRecurringDraft } from "@/shared/recurring";

export const Route = createFileRoute("/recurring/$id/edit")({
  component: EditRecurring,
});

function EditRecurring() {
  const { id } = Route.useParams();
  const goBack = useGoBack();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const item = useQuery(api.recurring.list)?.find(({ _id }) => _id === id);
  const update = useMutation(api.recurring.update);
  const { pending, run } = useSubmit();
  const kind = categories?.find(({ _id }) => _id === item?.categoryId)?.kind;
  return (
    <Page title="Edit recurring item">
      {accounts && categories && item && kind ? (
        <RecurringForm
          accounts={accounts}
          categories={categories}
          initial={toRecurringDraft(item, kind)}
          installment={item.installment !== undefined}
          nextDate={item.nextDate}
          onSave={async (saved, nextDate) => {
            if (
              await run(() =>
                update({ id: item._id, item: saved.item, nextDate })
              )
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
