import { useMutation } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { AccountForm } from "@/components/account-form";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { toAccountDraft } from "@/shared/accounts";

export default function EditAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const update = useMutation(api.accounts.update);
  const setArchived = useMutation(api.accounts.setArchived);
  const goBack = useGoBack();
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
      <AccountForm
        initial={toAccountDraft(account)}
        onSave={(next) =>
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
              id: account._id,
              name: next.name,
            })
          )
        }
        pending={pending}
      />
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
              : "To archive it, bring its balance to ₱0 first."}
          </Text>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
}));
