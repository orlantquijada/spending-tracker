import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { fromTyped } from "@/shared/accounts";
import { MAX_NOTE } from "@/shared/entry";
import { formatChange, formatPeso, parsePeso } from "@/shared/format";
import { AmountInput } from "./amount-input";
import { SaveButton } from "./save-button";
import { Field, FieldDescription } from "./ui/field";
import { Input } from "./ui/input";
import { Sheet } from "./ui/sheet";

/** Corrects an account to its real balance, and logs the change. */
export function BalanceSheet({
  account,
  onOpenChange,
  open,
}: {
  account: Account;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open} title="Update balance">
      {open ? (
        <BalanceForm account={account} onDone={() => onOpenChange(false)} />
      ) : null}
    </Sheet>
  );
}

function BalanceForm({
  account,
  onDone,
}: {
  account: Account;
  onDone: () => void;
}) {
  const adjust = useMutation(api.accounts.adjust);
  const { pending, requestId, run } = useSubmit();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const isCard = account.type === "credit";
  const typed = parsePeso(amount);
  const balance =
    typed === undefined ? undefined : fromTyped(account.type, typed);
  return (
    <>
      <Field
        label={
          isCard ? "How much do you really owe?" : "What's the real balance?"
        }
      >
        <AmountInput onChangeText={setAmount} value={amount} />
        <FieldDescription>
          {balance === undefined || balance === account.balance
            ? `The app says ${formatPeso(fromTyped(account.type, account.balance))}.`
            : `Logs a ${formatChange(balance - account.balance)} correction. It isn't spending or income.`}
        </FieldDescription>
      </Field>
      <Field label="Note (optional)">
        <Input maxLength={MAX_NOTE} onChangeText={setNote} value={note} />
      </Field>
      <SaveButton
        onSave={
          typed === undefined
            ? undefined
            : async () => {
                if (
                  await run(() =>
                    adjust({
                      balance: fromTyped(account.type, typed),
                      id: account._id,
                      note,
                      requestId,
                    })
                  )
                ) {
                  onDone();
                }
              }
        }
        pending={pending}
      />
    </>
  );
}
