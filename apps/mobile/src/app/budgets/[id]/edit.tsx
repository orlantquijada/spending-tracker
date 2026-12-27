import { useMutation } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { BudgetForm } from "@/components/budget-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useBudgets } from "@/lib/use-budgets";
import { useSave } from "@/lib/use-save";
import { toBudgetDraft } from "@/shared/budgets";

export default function EditBudgetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const update = useMutation(api.budgets.update);
  const { pending, save } = useSave();
  const budget = useBudgets()?.find(({ _id }) => _id === id);
  if (!budget) {
    return <Screen>{null}</Screen>;
  }
  return (
    <Screen title={budget.name}>
      <BudgetForm
        initial={toBudgetDraft(budget)}
        onSave={(next) => save(() => update({ ...next, id: budget._id }))}
        pending={pending}
      />
    </Screen>
  );
}
