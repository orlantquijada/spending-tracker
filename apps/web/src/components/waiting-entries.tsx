import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { ListGroup } from "@/components/ui/list";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import type { Doc } from "@/convex/_generated/dataModel";
import { convex } from "@/lib/convex";
import type { Account } from "@/lib/use-accounts";
import { useWaiting } from "@/lib/use-offline";
import { useSubmit } from "@/lib/use-submit";
import type { Waiting } from "@/shared/outbox";
import { refusedText, toRow } from "@/shared/outbox";

/** Entries on this phone that the server doesn't have yet. */
export function WaitingEntries({
  accounts,
  categories,
}: {
  accounts: Account[];
  categories: Doc<"categories">[];
}) {
  const waiting = useWaiting();
  const { run } = useSubmit({ worksOffline: true });
  const [open, setOpen] = useState(false);
  // Kept after closing, so the text holds still while the sheet slides away.
  const [picked, setPicked] = useState<Waiting | null>(null);
  const refused = picked?.refused;
  return (
    <>
      {waiting.length > 0 ? (
        <ListGroup title="Waiting to save">
          {waiting.map((item) => {
            const row = toRow(item);
            return (
              <TransactionRow
                account={
                  accounts.find(({ _id }) => _id === row.accountId)?.name
                }
                accounts={accounts}
                aside={item.refused === undefined ? "Waiting" : "Not saved"}
                categories={categories}
                key={item.requestId}
                onClick={
                  item.sending
                    ? undefined
                    : () => {
                        setPicked(item);
                        setOpen(true);
                      }
                }
                row={row}
              />
            );
          })}
        </ListGroup>
      ) : null}
      <Sheet onOpenChange={setOpen} open={open}>
        <SheetHeader>
          <SheetTitle>
            {refused === undefined ? "Waiting to save" : "Not saved"}
          </SheetTitle>
        </SheetHeader>
        <SheetBody>
          <Text as="p" tone="muted">
            {refused === undefined
              ? "It's on this phone, and will save when you're back online."
              : refusedText(refused)}
          </Text>
          <div {...stylex.props(styles.actions)}>
            <Button
              fullWidth
              onClick={() => {
                setOpen(false);
                if (picked) {
                  // Fails when the device is full.
                  void run(
                    async () => convex.outbox.drop(picked.requestId),
                    "Couldn't delete it. Try again."
                  );
                }
              }}
              size="lg"
              variant="soft"
            >
              Delete
            </Button>
            <Button
              fullWidth
              onClick={() => {
                setOpen(false);
                if (picked && refused !== undefined) {
                  void run(async () => convex.outbox.retry(picked.requestId));
                }
              }}
              size="lg"
            >
              {refused === undefined ? "Keep" : "Try again"}
            </Button>
          </div>
        </SheetBody>
      </Sheet>
    </>
  );
}

const styles = stylex.create({
  actions: { display: "flex", gap: 12 },
});
