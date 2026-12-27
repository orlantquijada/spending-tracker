import { router, Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { loansIn, loanTotals, peopleIn } from "@/shared/loans";

const add = () => router.push("/loans/new");

export default function LoansScreen() {
  const today = useToday();
  const accounts = useAccounts();
  const [showSettled, setShowSettled] = useState(false);
  const loans = loansIn(accounts ?? []);
  const people = peopleIn(loans, today);
  const open = people.filter((person) => !person.settled);
  const settled = people.filter((person) => person.settled);
  const show = (all: typeof people) =>
    all.map(({ late, name, text, total, way }) => (
      <Row
        key={name}
        onPress={() =>
          router.push({ params: { name }, pathname: "/loans/person" })
        }
      >
        <AccountBadge type="loan" />
        <RowText detail={text} late={late} title={name} />
        <View style={styles.end}>
          <Text numeric>{formatPeso(Math.abs(total))}</Text>
          {total === 0 ? null : (
            <Text tone="muted" variant="caption">
              {way}
            </Text>
          )}
        </View>
      </Row>
    ));
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton icon="add" label="Add a loan" onPress={add} />
          ),
        }}
      />
      {loans.length > 0 ? (
        <View style={styles.totals}>
          {loanTotals(loans).map(({ amount, label }) => (
            <View key={label}>
              <Text tone="muted" variant="label">
                {label}
              </Text>
              <Text numeric variant="title">
                {formatPeso(amount)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {open.length > 0 ? <List>{show(open)}</List> : null}
      {settled.length > 0 ? (
        <List>
          <Row
            expanded={showSettled}
            onPress={() => setShowSettled(!showSettled)}
          >
            <RowText title={`Settled (${settled.length})`} />
            <Icon name={showSettled ? "expand_less" : "expand_more"} />
          </Row>
          {showSettled ? show(settled) : null}
        </List>
      ) : null}
      {accounts && loans.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.center} tone="muted" variant="small">
            Keep track of money you lend or borrow, who it's with, and when it's
            due.
          </Text>
          <Button onPress={add}>Add a loan</Button>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: { textAlign: "center" },
  empty: {
    alignItems: "center",
    gap: theme.spacing.medium,
    paddingVertical: theme.spacing.large,
  },
  end: { alignItems: "flex-end" },
  totals: {
    columnGap: theme.spacing.large,
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: theme.spacing.small,
  },
}));
