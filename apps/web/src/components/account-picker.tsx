import * as stylex from "@stylexjs/stylex";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { NewAccount } from "@/components/new-account";
import { List, ListGroup, Row, RowText } from "@/components/ui/list";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Account } from "@/lib/use-accounts";
import { groupAccounts } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";

/** Picks one of the accounts, or adds one. */
export function AccountPicker({
  accounts,
  canAdd = true,
  onChange,
  onOpenChange,
  open,
  title = "Account",
  value,
}: {
  accounts: Account[];
  canAdd?: boolean;
  onChange: (id: Account["_id"]) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title?: string;
  value: string | undefined;
}) {
  const [adding, setAdding] = useState(false);
  // With nothing to pick yet, it starts on the form.
  const isNew = canAdd && (adding || accounts.length === 0);
  const heading = isNew ? "New account" : title;
  const change = (next: boolean) => {
    setAdding(false);
    onOpenChange(next);
  };
  const pick = (id: Account["_id"]) => {
    onChange(id);
    change(false);
  };
  return (
    <Sheet onOpenChange={change} open={open}>
      <SheetHeader>
        <SheetTitle>{heading}</SheetTitle>
      </SheetHeader>
      <SheetBody>
        {isNew ? (
          <NewAccount onCreated={pick} />
        ) : (
          <>
            {groupAccounts(accounts).map((group) => (
              <ListGroup key={group.title} title={group.title}>
                {group.accounts.map(
                  ({ _id: id, balance, color, name, type }) => (
                    <Row key={id} onClick={() => pick(id)}>
                      <AccountBadge color={color} type={type} />
                      <RowText detail={formatPeso(balance)} title={name} />
                      {id === value ? (
                        <Check aria-label="Selected" size={20} />
                      ) : null}
                    </Row>
                  )
                )}
              </ListGroup>
            ))}
            {canAdd ? (
              <List>
                <Row onClick={() => setAdding(true)}>
                  <span {...stylex.props(styles.add)}>
                    <Plus aria-hidden size={20} />
                  </span>
                  <RowText title="Add an account" />
                </Row>
              </List>
            ) : null}
          </>
        )}
      </SheetBody>
    </Sheet>
  );
}

const styles = stylex.create({
  // Lines up with the badges.
  add: { display: "flex", justifyContent: "center", width: 40 },
});
