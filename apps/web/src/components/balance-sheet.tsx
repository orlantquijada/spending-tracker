import * as stylex from "@stylexjs/stylex";
import { useMutation } from "convex/react";
import { useState } from "react";
import { AmountInput } from "@/components/amount-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { fromTyped } from "@/shared/accounts";
import { MAX_NOTE } from "@/shared/entry";
import { formatChange, formatPeso, parsePeso } from "@/shared/format";
import { layout } from "@/styles/tokens.stylex";

interface SheetProps {
  account: Account;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

/** Corrects an account to its real balance, and logs the change. */
export function BalanceSheet({ account, onOpenChange, open }: SheetProps) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetHeader>
        <SheetTitle>Update balance</SheetTitle>
      </SheetHeader>
      <SheetBody>
        <BalanceForm account={account} onDone={() => onOpenChange(false)} />
      </SheetBody>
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
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (
          balance !== undefined &&
          (await run(() =>
            adjust({ balance, id: account._id, note, requestId })
          ))
        ) {
          onDone();
        }
      }}
      {...stylex.props(styles.form)}
    >
      <Field>
        <FieldLabel>
          {isCard ? "How much do you really owe?" : "What's the real balance?"}
        </FieldLabel>
        <AmountInput onValueChange={setAmount} value={amount} />
        <FieldDescription>
          {balance === undefined || balance === account.balance
            ? `The app says ${formatPeso(fromTyped(account.type, account.balance))}.`
            : `Logs a ${formatChange(balance - account.balance)} correction. It isn't spending or income.`}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Note (optional)</FieldLabel>
        <Input
          autoComplete="off"
          maxLength={MAX_NOTE}
          onValueChange={setNote}
          value={note}
        />
      </Field>
      <Button
        disabled={balance === undefined}
        fullWidth
        loading={pending}
        size="lg"
        type="submit"
      >
        Save
      </Button>
    </form>
  );
}

const styles = stylex.create({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceLarge,
  },
});
