import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { BudgetForm } from "@/components/budget-form";
import { Page } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useBudgets } from "@/lib/use-budgets";
import { useSave } from "@/lib/use-save";
import { toBudgetDraft } from "@/shared/budgets";

export const Route = createFileRoute("/budgets/$id/edit")({
  component: EditBudget,
});

function EditBudget() {
  const { id } = Route.useParams();
  const update = useMutation(api.budgets.update);
  const { pending, save } = useSave();
  const budget = useBudgets()?.find(({ _id }) => _id === id);
  return (
    <Page title={budget?.name ?? "Edit budget"}>
      {budget ? (
        <BudgetForm
          initial={toBudgetDraft(budget)}
          onSave={(next) => save(() => update({ ...next, id: budget._id }))}
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
