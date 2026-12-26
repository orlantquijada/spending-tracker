import { useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { readStatement, toStatementDraft } from "@/shared/accounts";
import { AmountInput } from "./amount-input";
import { Button } from "./ui/button";
import { Field, FieldDescription, FieldLabel } from "./ui/field";
import { Sheet } from "./ui/sheet";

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
      {open ? (
        <StatementForm account={account} onDone={() => onOpenChange(false)} />
      ) : null}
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
    <>
      <Field label="Statement balance">
        <FieldLabel />
        <AmountInput
          onChangeText={(balance) => setDraft({ ...draft, balance })}
          placeholder=""
          value={draft.balance}
        />
        <FieldDescription>Leave it empty to use our estimate.</FieldDescription>
      </Field>
      <Field label="Minimum due (optional)">
        <FieldLabel />
        <AmountInput
          onChangeText={(minimum) => setDraft({ ...draft, minimum })}
          placeholder=""
          value={draft.minimum}
        />
      </Field>
      <Button
        disabled={!statement}
        fullWidth
        loading={pending}
        onPress={async () => {
          if (
            statement &&
            (await run(() =>
              setStatement({ ...statement, closedOn, id: account._id })
            ))
          ) {
            onDone();
          }
        }}
        size="lg"
      >
        Save
      </Button>
    </>
  );
}
