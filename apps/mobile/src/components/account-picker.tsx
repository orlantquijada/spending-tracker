import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Account } from "@/lib/use-accounts";
import { groupAccounts } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { AccountBadge } from "./account-badge";
import { NewAccount } from "./new-account";
import { Icon } from "./ui/icon";
import { List, ListGroup, Row, RowText } from "./ui/list";
import { Sheet } from "./ui/sheet";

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
    <Sheet onOpenChange={change} open={open} title={heading}>
      {isNew ? (
        <NewAccount onCreated={pick} />
      ) : (
        <>
          {groupAccounts(accounts).map((group) => (
            <ListGroup key={group.title} title={group.title}>
              {group.accounts.map(({ _id: id, balance, color, name, type }) => (
                <Row key={id} onPress={() => pick(id)} selected={id === value}>
                  <AccountBadge color={color} type={type} />
                  <RowText detail={formatPeso(balance)} title={name} />
                  {id === value ? <Icon name="check" /> : null}
                </Row>
              ))}
            </ListGroup>
          ))}
          {canAdd ? (
            <List>
              <Row onPress={() => setAdding(true)}>
                <View style={styles.add}>
                  <Icon name="add" />
                </View>
                <RowText title="Add an account" />
              </Row>
            </List>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Lines up with the badges.
  add: { alignItems: "center", width: 40 },
});
