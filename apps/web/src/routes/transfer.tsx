import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { TransferForm } from "@/components/transfer-form";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { statementTyped } from "@/shared/transfer";

export const Route = createFileRoute("/transfer")({
  component: NewTransfer,
  validateSearch: (search: { from?: string; to?: string }) => ({
    from: search.from as Id<"accounts"> | undefined,
    to: search.to as Id<"accounts"> | undefined,
  }),
});

function NewTransfer() {
  const { from, to } = Route.useSearch();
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
