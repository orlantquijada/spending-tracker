import { useMutation } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { TransferForm } from "@/components/transfer-form";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { firstTyped } from "@/shared/transfer";

export default function NewTransferScreen() {
  const { amount, from, to } = useLocalSearchParams<{
    amount?: string;
    from?: Id<"accounts">;
    to?: Id<"accounts">;
  }>();
  const accounts = useAccounts();
  const save = useMutation(api.transactions.save);
  return accounts ? (
    <TransferForm
      accounts={accounts}
      initial={{
        amount: firstTyped(
          accounts.find(({ _id }) => _id === to),
          amount ? Number(amount) : undefined
        ),
        from,
        note: "",
        to,
      }}
      onSave={(entry, requestId) => save({ entry, requestId })}
    />
  ) : null;
}
