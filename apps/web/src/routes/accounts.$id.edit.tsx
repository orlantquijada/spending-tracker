import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { AccountForm } from "@/components/account-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { GoalForm } from "@/components/goal-form";
import { Page, useGoBack } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { toAccountDraft } from "@/shared/accounts";
import { toGoalDraft } from "@/shared/goals";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/accounts/$id/edit")({
  component: EditAccount,
});

function EditAccount() {
  const { id } = Route.useParams();
  const goBack = useGoBack();
  const router = useRouter();
  const update = useMutation(api.accounts.update);
  const updateGoal = useMutation(api.goals.update);
  const setArchived = useMutation(api.accounts.setArchived);
  const remove = useMutation(api.accounts.remove);
  const { pending, run } = useSubmit();
  const account = useAccounts()?.find(({ _id }) => _id === id);
  if (!account) {
    return <Page title="Edit account">{null}</Page>;
  }
  const save = async (task: () => Promise<unknown>) => {
    if (await run(task)) {
      goBack();
    }
  };
  return (
    <Page title={account.type === "goal" ? "Edit goal" : "Edit account"}>
      {account.type === "goal" ? (
        <GoalForm
          initial={toGoalDraft(account)}
          onSave={(goal) =>
            save(() => updateGoal({ ...goal, id: account._id }))
          }
          pending={pending}
          saved={account.balance}
        />
      ) : (
        <AccountForm
          initial={toAccountDraft(account)}
          onSave={(next, color) =>
            save(() =>
              update({
                card:
                  next.type === "credit"
                    ? {
                        dueDay: next.dueDay,
                        limit: next.limit,
                        statementDay: next.statementDay,
                      }
                    : undefined,
                color,
                id: account._id,
                name: next.name,
              })
            )
          }
          pending={pending}
        />
      )}
      {account.archived ? null : (
        <div {...stylex.props(styles.group)}>
          <Button
            disabled={account.balance !== 0}
            fullWidth
            onClick={() =>
              save(() => setArchived({ archived: true, id: account._id }))
            }
            size="lg"
            variant="outline"
          >
            Archive
          </Button>
          <Text as="p" tone="muted" variant="small">
            {account.balance === 0
              ? "Archiving hides it from entry. Old transactions keep it."
              : "To archive it, bring its balance to zero first."}
          </Text>
        </div>
      )}
      <div {...stylex.props(styles.group)}>
        <ConfirmDelete
          name={account.name}
          onDelete={() => remove({ id: account._id })}
          onDone={() => {
            // Skips the deleted account's page, unless the person already left.
            if (router.state.location.pathname === `/accounts/${id}/edit`) {
              router.navigate({
                replace: true,
                to: account.type === "goal" ? "/goals" : "/accounts",
              });
            }
          }}
        />
        <Text as="p" tone="muted" variant="small">
          You can delete it only while nothing uses it.
        </Text>
      </div>
    </Page>
  );
}

const styles = stylex.create({
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
