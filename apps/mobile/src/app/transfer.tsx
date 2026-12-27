import { useLocalSearchParams } from "expo-router";
import { TransferForm } from "@/components/transfer-form";
import type { Id } from "@/convex/_generated/dataModel";
import { convex } from "@/lib/convex";
import { useAccounts } from "@/lib/use-accounts";
import { firstTyped } from "@/shared/transfer";

export default function NewTransferScreen() {
  const { amount, from, to } = useLocalSearchParams<{
    amount?: string;
    from?: Id<"accounts">;
    to?: Id<"accounts">;
  }>();
  const accounts = useAccounts();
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
      onSave={convex.saveEntry}
      worksOffline
    />
  ) : null;
}
