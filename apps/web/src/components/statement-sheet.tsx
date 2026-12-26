import * as stylex from "@stylexjs/stylex";
import { useMutation } from "convex/react";
import { useState } from "react";
import { AmountInput } from "@/components/amount-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { readStatement, toStatementDraft } from "@/shared/accounts";
import { layout } from "@/styles/tokens.stylex";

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
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetHeader>
        <SheetTitle>{title}</SheetTitle>
      </SheetHeader>
      <SheetBody>
        <StatementForm account={account} onDone={() => onOpenChange(false)} />
      </SheetBody>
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
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (
          statement &&
          (await run(() =>
            setStatement({ ...statement, closedOn, id: account._id })
          ))
        ) {
          onDone();
        }
      }}
      {...stylex.props(styles.form)}
    >
      <Field>
        <FieldLabel>Statement balance</FieldLabel>
        <AmountInput
          onValueChange={(balance) => setDraft({ ...draft, balance })}
          placeholder=""
          value={draft.balance}
        />
        <FieldDescription>Leave it empty to use our estimate.</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Minimum due (optional)</FieldLabel>
        <AmountInput
          onValueChange={(minimum) => setDraft({ ...draft, minimum })}
          placeholder=""
          value={draft.minimum}
        />
      </Field>
      <Button
        disabled={!statement}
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
