import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { AccountForm } from "@/components/account-form";
import { ConfirmArchive, ConfirmDelete } from "@/components/confirm-button";
import { GoalForm } from "@/components/goal-form";
import { Page, useGoBack } from "@/components/page";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { cardFields, toAccountDraft } from "@/shared/accounts";
import { toGoalDraft } from "@/shared/goals";
import { stack } from "@/styles/stack";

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
  const { pending, save } = useSave();
  const account = useAccounts()?.find(({ _id }) => _id === id);
  if (!account) {
    return <Page title="Edit account">{null}</Page>;
  }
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
                card: cardFields(next),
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
        <div {...stylex.props(stack.small)}>
          <ConfirmArchive
            disabled={account.balance !== 0}
            name={account.name}
            onConfirm={() => setArchived({ archived: true, id: account._id })}
            onDone={goBack}
          />
          <Text as="p" tone="muted" variant="small">
            {account.balance === 0
              ? "Archiving hides it from entry. Old transactions keep it."
              : "To archive it, bring its balance to zero first."}
          </Text>
        </div>
      )}
      <div {...stylex.props(stack.small)}>
        <ConfirmDelete
          name={account.name}
          onConfirm={() => remove({ id: account._id })}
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
