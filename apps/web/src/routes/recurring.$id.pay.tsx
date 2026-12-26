import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { SkipForward } from "lucide-react";
import { useState } from "react";
import { EntryForm } from "@/components/entry-form";
import { useGoBack } from "@/components/page";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatDate } from "@/shared/format";
import { toPayDraft } from "@/shared/recurring";

export const Route = createFileRoute("/recurring/$id/pay")({
  component: PayBill,
  // The date the person saw. The bill's own may move while this is open.
  validateSearch: (search: Record<string, unknown>) => ({
    due: String(search.due),
  }),
});

/** Logs one date of a bill, or skips it. */
function PayBill() {
  const { id } = Route.useParams();
  const { due } = Route.useSearch();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const recent = useQuery(api.transactions.recent);
  const item = useQuery(api.recurring.list)?.find(({ _id }) => _id === id);
  const pay = useMutation(api.recurring.pay);
  return accounts && categories && item && recent ? (
    <EntryForm
      accounts={accounts}
      actions={<SkipButton due={due} item={item} />}
      categories={categories}
      initial={toPayDraft(item)}
      onSave={(entry) => pay({ dueDate: due, entry, id: item._id })}
      recent={recent}
    />
  ) : null;
}

function SkipButton({ due, item }: { due: string; item: Doc<"recurring"> }) {
  const goBack = useGoBack();
  const today = useToday();
  const skip = useMutation(api.recurring.skip);
  const { run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton
        icon={SkipForward}
        label="Skip"
        onClick={() => setAsking(true)}
        size="lg"
      />
      <Dialog
        actionLabel="Skip"
        description={`Nothing is logged for ${formatDate(due, today)}. You can't undo this.`}
        onConfirm={async () => {
          if (await run(() => skip({ dueDate: due, id: item._id }))) {
            goBack();
          }
        }}
        onOpenChange={setAsking}
        open={asking}
        title={`Skip ${item.name}?`}
      />
    </>
  );
}
