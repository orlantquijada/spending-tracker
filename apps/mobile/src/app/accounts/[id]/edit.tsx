import { useMutation } from "convex/react";
import {
  router,
  Stack,
  useLocalSearchParams,
  useNavigation,
} from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { AccountForm } from "@/components/account-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { GoalForm } from "@/components/goal-form";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { toAccountDraft } from "@/shared/accounts";
import { toGoalDraft } from "@/shared/goals";

export default function EditAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const update = useMutation(api.accounts.update);
  const updateGoal = useMutation(api.goals.update);
  const setArchived = useMutation(api.accounts.setArchived);
  const remove = useMutation(api.accounts.remove);
  const goBack = useGoBack();
  const navigation = useNavigation();
  const { pending, run } = useSubmit();
  const account = useAccounts()?.find(({ _id }) => _id === id);
  if (!account) {
    return <Screen>{null}</Screen>;
  }
  const save = async (task: () => Promise<unknown>) => {
    if (await run(task)) {
      goBack();
    }
  };
  return (
    <Screen>
      {account.type === "goal" ? (
        <Stack.Screen options={{ title: "Edit goal" }} />
      ) : null}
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
        <View style={styles.group}>
          <Button
            disabled={account.balance !== 0}
            fullWidth
            onPress={() =>
              save(() => setArchived({ archived: true, id: account._id }))
            }
            size="lg"
            variant="outline"
          >
            Archive
          </Button>
          <Text tone="muted" variant="small">
            {account.balance === 0
              ? "Archiving hides it from entry. Old transactions keep it."
              : "To archive it, bring its balance to zero first."}
          </Text>
        </View>
      )}
      <View style={styles.group}>
        <ConfirmDelete
          name={account.name}
          onDelete={() => remove({ id: account._id })}
          onDone={() => {
            // Skips the deleted account's page, unless the person already left.
            if (navigation.isFocused()) {
              router.dismissTo(
                account.type === "goal" ? "/goals" : "/accounts"
              );
            }
          }}
        />
        <Text tone="muted" variant="small">
          You can delete it only while nothing uses it.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
}));
