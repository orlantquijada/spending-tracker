import { useQuery } from "convex/react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { List, PlainRow, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatDay, formatPeso } from "@/shared/format";
import {
  loanState,
  loansIn,
  originText,
  scheduleRows,
  toLog,
  writeOffTitle,
} from "@/shared/loans";

type Loan = Extract<Account, { type: "loan" }>;

export default function LoanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const accounts = useAccounts();
  const loan = loansIn(accounts ?? []).find(({ _id }) => _id === id);
  if (!(accounts && loan)) {
    return (
      <Screen>
        {accounts ? <Text tone="muted">This loan was deleted.</Text> : null}
      </Screen>
    );
  }
  const { late, owed, text } = loanState(loan, today);
  const pay = (writeOff?: "true") =>
    router.push({ params: { id, writeOff }, pathname: "/loans/[id]/pay" });
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="edit"
              label="Edit loan"
              onPress={() =>
                router.push({ params: { id }, pathname: "/loans/[id]/edit" })
              }
            />
          ),
          title: loan.person,
        }}
      />
      <View style={styles.panel}>
        <Text tone="muted" variant="label">
          {loan.direction === "lent" ? "Owes you" : "You owe"}
        </Text>
        <Text numeric variant="title">
          {formatPeso(owed)}
        </Text>
        <Text tone="muted" variant="small">
          {originText(loan, accounts, today)}
        </Text>
        <Text tone={late ? "destructive" : "default"} variant="small">
          {text}
        </Text>
        {loan.note ? <Text variant="small">{loan.note}</Text> : null}
        {owed > 0 ? (
          <View style={styles.actions}>
            <Button onPress={() => pay()}>Record a payment</Button>
            <Button onPress={() => pay("true")} variant="secondary">
              {writeOffTitle(loan.direction)}
            </Button>
          </View>
        ) : null}
      </View>
      <Schedule loan={loan} />
      <Log accounts={accounts} loan={loan} />
    </Screen>
  );
}

function Schedule({ loan }: { loan: Loan }) {
  const today = useToday();
  if (loan.schedule.length === 0) {
    return null;
  }
  return (
    <View style={styles.section}>
      <Heading variant="dialogTitle">Due dates</Heading>
      <List>
        {scheduleRows(loan, today).map(({ amount, date, late, text }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: two can share a date, and they never move.
          <PlainRow key={i}>
            <RowText detail={text} late={late} title={formatDay(date, today)} />
            <Text numeric>{formatPeso(amount)}</Text>
          </PlainRow>
        ))}
      </List>
    </View>
  );
}

function Log({ accounts, loan }: { accounts: Account[]; loan: Loan }) {
  const today = useToday();
  const categories = useQuery(api.categories.list) ?? [];
  const rows = useQuery(api.loans.log, { id: loan._id });
  if (!rows) {
    return null;
  }
  return (
    <View style={styles.section}>
      <Heading variant="dialogTitle">Payment log</Heading>
      <List>
        {toLog(rows, loan, [...accounts, ...categories], today).map(
          ({ after, amount, detail, id, title }) => (
            <Row
              key={id}
              onPress={() =>
                router.push({
                  params: { id },
                  pathname: "/transactions/[id]",
                })
              }
            >
              <RowText detail={detail} title={title} wrap />
              <View style={styles.end}>
                <Text numeric>{formatPeso(amount)}</Text>
                {after === undefined ? null : (
                  <Text tone="muted" variant="caption">
                    {formatPeso(after)} left
                  </Text>
                )}
              </View>
            </Row>
          )
        )}
      </List>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.small,
    marginTop: theme.spacing.small,
  },
  end: { alignItems: "flex-end" },
  panel: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
  section: { gap: theme.spacing.medium },
}));
