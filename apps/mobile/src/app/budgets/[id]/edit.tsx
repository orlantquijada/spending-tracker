import { useMutation } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { BudgetForm } from "@/components/budget-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useBudgets } from "@/lib/use-budgets";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { toBudgetDraft } from "@/shared/budgets";

export default function EditBudgetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const update = useMutation(api.budgets.update);
  const goBack = useGoBack();
  const { pending, run } = useSubmit();
  const budget = useBudgets()?.find(({ _id }) => _id === id);
  if (!budget) {
    return <Screen>{null}</Screen>;
  }
  return (
    <Screen>
      <Stack.Screen options={{ title: budget.name }} />
      <BudgetForm
        initial={toBudgetDraft(budget)}
        onSave={async (next) => {
          if (await run(() => update({ ...next, id: budget._id }))) {
            goBack();
          }
        }}
        pending={pending}
      />
    </Screen>
  );
}
