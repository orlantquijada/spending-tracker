import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { Check, Plus } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { List, Row, RowText } from "@/components/ui/list";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Account } from "@/lib/use-accounts";
import { formatPeso } from "@/shared/format";

/** Picks one of the accounts, or goes to add one. */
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
  const navigate = useNavigate();
  return (
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetHeader>
        <SheetTitle>{title}</SheetTitle>
      </SheetHeader>
      <SheetBody>
        <List>
          {accounts.map(({ _id: id, balance, name, type }) => (
            <Row
              key={id}
              onClick={() => {
                onChange(id);
                onOpenChange(false);
              }}
            >
              <AccountBadge type={type} />
              <RowText detail={formatPeso(balance)} title={name} />
              {id === value ? <Check aria-label="Selected" size={20} /> : null}
            </Row>
          ))}
          {canAdd ? (
            <Row onClick={() => navigate({ to: "/accounts/new" })}>
              <span {...stylex.props(styles.add)}>
                <Plus aria-hidden size={20} />
              </span>
              <RowText title="Add an account" />
            </Row>
          ) : null}
        </List>
      </SheetBody>
    </Sheet>
  );
}

const styles = stylex.create({
  // Lines up with the badges.
  add: { display: "flex", justifyContent: "center", width: 40 },
});
