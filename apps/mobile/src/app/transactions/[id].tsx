import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";
import { EntryForm } from "@/components/entry-form";
import { Screen } from "@/components/screen";
import { TransferForm } from "@/components/transfer-form";
import { IconButton } from "@/components/ui/icon-button";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { toDraft } from "@/shared/entry";
import { toTransferDraft } from "@/shared/transfer";

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: Id<"transactions"> }>();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const row = useQuery(api.transactions.get, { id });
  const update = useMutation(api.transactions.update);
  if (!(accounts && categories) || row === undefined) {
    return null;
  }
  if (row?.kind === "transfer") {
    return (
      <TransferForm
        accounts={accounts}
        actions={<DeleteButton id={id} transfer />}
        initial={toTransferDraft(row)}
        onSave={(entry) => update({ entry, id })}
      />
    );
  }
  if (!(row && "categoryId" in row)) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: true }} />
        <Text tone="muted">This transaction was deleted.</Text>
      </Screen>
    );
  }
  return (
    <EntryForm
      accounts={accounts}
      actions={<DeleteButton id={id} />}
      categories={categories}
      initial={toDraft(row)}
      onSave={(entry) => update({ entry, id })}
    />
  );
}

function DeleteButton({
  id,
  transfer = false,
}: {
  id: Id<"transactions">;
  transfer?: boolean;
}) {
  const remove = useMutation(api.transactions.remove);
  const goBack = useGoBack();
  const { run } = useSubmit();
  return (
    <IconButton
      icon="delete"
      label="Delete"
      onPress={() =>
        Alert.alert(
          `Delete this ${transfer ? "transfer" : "transaction"}?`,
          transfer
            ? "Both accounts go back to what they were without it."
            : "The account's balance goes back to what it was without it.",
          [
            { style: "cancel", text: "Cancel" },
            {
              // Leaves first: the entry disappears before the delete finishes.
              onPress: () => {
                goBack();
                run(() => remove({ id }));
              },
              style: "destructive",
              text: "Delete",
            },
          ]
        )
      }
    />
  );
}
