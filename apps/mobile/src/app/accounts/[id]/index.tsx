import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { BalanceSheet } from "@/components/balance-sheet";
import { GoalCard } from "@/components/goal-card";
import { Screen } from "@/components/screen";
import { StatementSheet } from "@/components/statement-sheet";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, PlainRow, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useShadeOf } from "@/lib/category-color";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { cardDue, withBalances } from "@/shared/accounts";
import { formatDate, formatDay, formatPeso } from "@/shared/format";
import { groupByDay } from "@/shared/transactions";

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const accounts = useAccounts();
  const account = accounts?.find(({ _id }) => _id === id);
  const setArchived = useMutation(api.accounts.setArchived);
  const { pending, run } = useSubmit();
  const [updating, setUpdating] = useState(false);
  const shadeOf = useShadeOf();
  if (!(account && accounts)) {
    return (
      <Screen>
        {accounts ? <Text tone="muted">This account was deleted.</Text> : null}
      </Screen>
    );
  }
  const inkColor = shadeOf("ink", account.color);
  const ink = { color: inkColor };
  const owed = account.type === "credit" && account.balance <= 0;
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="edit"
              label={account.type === "goal" ? "Edit goal" : "Edit account"}
              onPress={() =>
                router.push({ params: { id }, pathname: "/accounts/[id]/edit" })
              }
            />
          ),
          title: account.name,
        }}
      />
      {account.type === "goal" ? (
        <GoalCard goal={account} />
      ) : (
        <View
          style={[
            styles.balance,
            { backgroundColor: shadeOf("card", account.color) },
          ]}
        >
          <Text style={ink} variant="label">
            {owed ? "Owed" : "Balance"}
          </Text>
          <Text numeric style={ink} variant="title">
            {formatPeso(owed ? 0 - account.balance : account.balance)}
          </Text>
          <View style={styles.actions}>
            {account.archived ? (
              <Button
                ink={inkColor}
                loading={pending}
                onPress={() =>
                  run(() => setArchived({ archived: false, id: account._id }))
                }
                variant="soft"
              >
                Restore account
              </Button>
            ) : (
              <>
                <Button
                  ink={inkColor}
                  onPress={() =>
                    router.push({
                      params:
                        account.type === "credit"
                          ? { to: account._id }
                          : { from: account._id },
                      pathname: "/transfer",
                    })
                  }
                  variant="soft"
                >
                  {account.type === "credit" ? "Pay card" : "Transfer"}
                </Button>
                <Button
                  ink={inkColor}
                  onPress={() => setUpdating(true)}
                  variant="soft"
                >
                  Update balance
                </Button>
              </>
            )}
          </View>
        </View>
      )}
      <CardSection account={account} />
      <History account={account} accounts={accounts} />
      <BalanceSheet
        account={account}
        onOpenChange={setUpdating}
        open={updating}
      />
    </Screen>
  );
}

/** What a card's statement asks for, and what's left to charge. */
function CardSection({ account }: { account: Account }) {
  const today = useToday();
  const [entering, setEntering] = useState(false);
  const { card } = account;
  if (!(card && account.type === "credit")) {
    return null;
  }
  const due = cardDue(card, today);
  const entered =
    account.statement?.closedOn === card.closedOn &&
    account.statement.balance !== undefined;
  return (
    <>
      <List>
        <Row onPress={() => setEntering(true)}>
          <View style={styles.grow}>
            <Text tone={due?.late ? "destructive" : "default"}>
              {due?.text ?? "Nothing to pay"}
            </Text>
            <Text tone="muted" variant="small">
              {entered || card.ask || card.full === 0
                ? `Statement closed ${formatDate(card.closedOn, today)}`
                : `Estimated from the ${formatDate(card.closedOn, today)} statement`}
            </Text>
          </View>
          <Icon name="chevron_right" />
        </Row>
        {card.minimum > 0 ? (
          <Detail label="Minimum due" value={formatPeso(card.minimum)} />
        ) : null}
        <Detail label="Available credit" value={formatPeso(card.available)} />
        <Detail label="Credit limit" value={formatPeso(account.limit)} />
      </List>
      <StatementSheet
        account={account}
        onOpenChange={setEntering}
        open={entering}
        title={`${formatDate(card.closedOn, today)} statement`}
      />
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <PlainRow>
      <RowText title={label} />
      <Text numeric>{value}</Text>
    </PlainRow>
  );
}

function History({
  account,
  accounts,
}: {
  account: Account;
  accounts: Account[];
}) {
  const today = useToday();
  const categories = useQuery(api.categories.list) ?? [];
  const { loadMore, results, status } = usePaginatedQuery(
    api.accounts.history,
    { id: account._id },
    { initialNumItems: 50 }
  );
  const rows = withBalances(results, account.balance, account.openingId);
  return (
    <View style={styles.history}>
      <Heading variant="dialogTitle">History</Heading>
      {groupByDay(rows).map((day) => (
        <View key={day.date} style={styles.day}>
          <Text tone="muted" variant="label">
            {formatDay(day.date, today)}
          </Text>
          <List>
            {day.rows.map((row) => (
              <TransactionRow
                accounts={accounts}
                after={row.after}
                aside={
                  row.after === undefined ? undefined : formatPeso(row.after)
                }
                categories={categories}
                key={row._id}
                onPress={
                  row.kind === "adjustment"
                    ? undefined
                    : () =>
                        router.push({
                          params: { id: row._id },
                          pathname: "/transactions/[id]",
                        })
                }
                row={row}
              />
            ))}
          </List>
        </View>
      ))}
      {status === "CanLoadMore" ? (
        <Button fullWidth onPress={() => loadMore(50)} variant="secondary">
          Show older
        </Button>
      ) : null}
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
  balance: {
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
  day: { gap: theme.spacing.small },
  grow: { flex: 1 },
  history: { gap: theme.spacing.medium },
}));
