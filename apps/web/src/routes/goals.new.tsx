import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { GoalForm } from "@/components/goal-form";
import { Page } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";

export const Route = createFileRoute("/goals/new")({ component: NewGoal });

function NewGoal() {
  const navigate = useNavigate();
  const create = useMutation(api.goals.create);
  const { pending, run } = useSubmit();
  return (
    <Page title="New goal">
      <GoalForm
        onSave={(goal) =>
          run(async () => {
            const id = await create(goal);
            // Opens it, to add the first money.
            await navigate({
              params: { id },
              replace: true,
              to: "/accounts/$id",
            });
          })
        }
        pending={pending}
      />
    </Page>
  );
}
