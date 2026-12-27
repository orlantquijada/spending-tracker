import { createFileRoute } from "@tanstack/react-router";
import { TransferForm } from "@/components/transfer-form";
import type { Id } from "@/convex/_generated/dataModel";
import { convex } from "@/lib/convex";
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
      onSave={convex.saveEntry}
      worksOffline
    />
  ) : null;
}
