import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Account } from "@/lib/use-accounts";
import { formatPeso } from "@/shared/format";
import { AccountBadge } from "./account-badge";
import { Icon } from "./ui/icon";
import { List, Row, RowText } from "./ui/list";
import { Sheet } from "./ui/sheet";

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
  return (
    <Sheet onOpenChange={onOpenChange} open={open} title={title}>
      <List>
        {accounts.map(({ _id: id, balance, name, type }) => (
          <Row
            key={id}
            onPress={() => {
              onChange(id);
              onOpenChange(false);
            }}
            selected={id === value}
          >
            <AccountBadge type={type} />
            <RowText detail={formatPeso(balance)} title={name} />
            {id === value ? <Icon name="check" /> : null}
          </Row>
        ))}
        {canAdd ? (
          <Row
            onPress={() => {
              onOpenChange(false);
              router.push("/accounts/new");
            }}
          >
            <View style={styles.add}>
              <Icon name="add" />
            </View>
            <RowText title="Add an account" />
          </Row>
        ) : null}
      </List>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // Lines up with the badges.
  add: { alignItems: "center", width: 40 },
});
