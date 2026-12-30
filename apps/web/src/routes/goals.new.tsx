import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { GoalForm } from "@/components/goal-form";
import { Page } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";

export const Route = createFileRoute("/goals/new")({ component: NewGoal });

function NewGoal() {
  const navigate = useNavigate();
  const accounts = useAccounts();
  const create = useMutation(api.goals.create);
  const { pending, requestId, run } = useSubmit();
  return (
    <Page title="New goal">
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
              await navigate({
                params: { id },
                replace: true,
                to: "/accounts/$id",
              });
            })
          }
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
