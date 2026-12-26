import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { BudgetForm } from "@/components/budget-form";
import { Page, useGoBack } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useBudgets } from "@/lib/use-budgets";
import { useSubmit } from "@/lib/use-submit";
import { toBudgetDraft } from "@/shared/budgets";

export const Route = createFileRoute("/budgets/$id/edit")({
  component: EditBudget,
});

function EditBudget() {
  const { id } = Route.useParams();
  const goBack = useGoBack();
  const update = useMutation(api.budgets.update);
  const { pending, run } = useSubmit();
  const budget = useBudgets()?.find(({ _id }) => _id === id);
  return (
    <Page title={budget?.name ?? "Edit budget"}>
      {budget ? (
        <BudgetForm
          initial={toBudgetDraft(budget)}
          onSave={async (next) => {
            if (await run(() => update({ ...next, id: budget._id }))) {
              goBack();
            }
          }}
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
