import { useMutation } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { TransferForm } from "@/components/transfer-form";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { statementTyped } from "@/shared/transfer";

export default function NewTransferScreen() {
  const { from, to } = useLocalSearchParams<{
    from?: Id<"accounts">;
    to?: Id<"accounts">;
  }>();
  const accounts = useAccounts();
  const save = useMutation(api.transactions.save);
  return accounts ? (
    <TransferForm
      accounts={accounts}
      initial={{
        amount: statementTyped(accounts.find(({ _id }) => _id === to)),
        from,
        note: "",
        to,
      }}
      onSave={(entry, requestId) => save({ entry, requestId })}
    />
  ) : null;
}
