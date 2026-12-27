import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { EntryForm } from "@/components/entry-form";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatDate } from "@/shared/format";
import { toPayDraft } from "@/shared/recurring";

/** Logs one date of a bill, or skips it. */
export default function PayBillScreen() {
  // `due` is the date the person saw. The bill's own may move while this is open.
  const { due, id } = useLocalSearchParams<{ due: string; id: string }>();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const item = useQuery(api.recurring.list)?.find(({ _id }) => _id === id);
  const recent = useQuery(api.transactions.recent);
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
        icon="skip_next"
        label="Skip"
        onPress={() => setAsking(true)}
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
