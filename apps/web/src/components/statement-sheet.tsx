import { useMutation } from "convex/react";
import { useState } from "react";
import { AmountInput } from "@/components/amount-input";
import { Form } from "@/components/form";
import { Field, FieldDescription } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { readStatement, toStatementDraft } from "@/shared/accounts";

/** Takes the bank's figures for a card's last statement. */
export function StatementSheet({
  account,
  onOpenChange,
  open,
  title,
}: {
  account: Account;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open} title={title}>
      <StatementForm account={account} onDone={() => onOpenChange(false)} />
    </Sheet>
  );
}

function StatementForm({
  account,
  onDone,
}: {
  account: Account;
  onDone: () => void;
}) {
  const setStatement = useMutation(api.accounts.setStatement);
  const { pending, run } = useSubmit();
  // Fixed while it's open, so a statement that closes meanwhile isn't mixed up.
  const [closedOn] = useState(account.card?.closedOn ?? "");
  const [draft, setDraft] = useState(() => toStatementDraft(account));
  const statement = readStatement(draft);
  return (
    <Form
      onSave={
        statement &&
        (async () => {
          if (
            await run(() =>
              setStatement({ ...statement, closedOn, id: account._id })
            )
          ) {
            onDone();
          }
        })
      }
      pending={pending}
    >
      <Field label="Statement balance">
        <AmountInput
          onValueChange={(balance) => setDraft({ ...draft, balance })}
          placeholder=""
          value={draft.balance}
        />
        <FieldDescription>Leave it empty to use our estimate.</FieldDescription>
      </Field>
      <Field label="Minimum due (optional)">
        <AmountInput
          onValueChange={(minimum) => setDraft({ ...draft, minimum })}
          placeholder=""
          value={draft.minimum}
        />
      </Field>
    </Form>
  );
}
