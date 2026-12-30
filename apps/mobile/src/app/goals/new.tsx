import { useMutation } from "convex/react";
import { router } from "expo-router";
import { GoalForm } from "@/components/goal-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";

export default function NewGoalScreen() {
  const accounts = useAccounts();
  const create = useMutation(api.goals.create);
  const { pending, requestId, run } = useSubmit();
  return (
    <Screen>
      {accounts ? (
        <GoalForm
          accounts={accounts}
          onSave={({ saved, ...goal }) =>
            run(async () => {
              const id = await create({
                ...goal,
                saved: saved && { ...saved, requestId },
              });
              // Opens it, to show what's left or add money.
              router.replace({ params: { id }, pathname: "/accounts/[id]" });
            })
          }
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
