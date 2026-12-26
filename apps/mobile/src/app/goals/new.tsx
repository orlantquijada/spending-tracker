import { useMutation } from "convex/react";
import { router } from "expo-router";
import { GoalForm } from "@/components/goal-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";

export default function NewGoalScreen() {
  const create = useMutation(api.goals.create);
  const { pending, run } = useSubmit();
  return (
    <Screen>
      <GoalForm
        onSave={(goal) =>
          run(async () => {
            const id = await create(goal);
            // Opens it, to add the first money.
            router.replace({ params: { id }, pathname: "/accounts/[id]" });
          })
        }
        pending={pending}
      />
    </Screen>
  );
}
