import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { TransferForm } from "@/components/transfer-form";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { toId } from "@/lib/to-id";
import { useAccounts } from "@/lib/use-accounts";
import { firstTyped } from "@/shared/transfer";

interface Search {
  /** In centavos. */
  amount?: number;
  from?: Id<"accounts">;
  to?: Id<"accounts">;
}

export const Route = createFileRoute("/transfer")({
  component: NewTransfer,
  validateSearch: (search: Record<string, unknown>): Search => ({
    amount: Number(search.amount) || undefined,
    from: search.from ? toId("accounts", search.from) : undefined,
    to: search.to ? toId("accounts", search.to) : undefined,
  }),
});

function NewTransfer() {
  const { amount, from, to } = Route.useSearch();
  const accounts = useAccounts();
  const save = useMutation(api.transactions.save);
  return accounts ? (
    <TransferForm
      accounts={accounts}
      initial={{
        amount: firstTyped(
          accounts.find(({ _id }) => _id === to),
          amount
        ),
        from,
        note: "",
        to,
      }}
      onSave={(entry, requestId) => save({ entry, requestId })}
    />
  ) : null;
}
