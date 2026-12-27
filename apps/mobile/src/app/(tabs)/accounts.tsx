import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { AccountCard, accountGrid } from "@/components/account-card";
import { HideButton } from "@/components/hide-button";
import { TabScreen } from "@/components/tab-screen";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, ListGroup, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { groupAccounts, isEveryday, netWorth } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { loansIn, loansText } from "@/shared/loans";

const openAccount = (id: string) =>
  router.push({ params: { id }, pathname: "/accounts/[id]" });

export default function AccountsScreen() {
  const all = useAccounts();
  const [showArchived, setShowArchived] = useState(false);
  const open = all?.filter((account) => !account.archived) ?? [];
  const archived = all?.filter((account) => account.archived) ?? [];
  const goals = open.filter((account) => account.type === "goal");
  const { have, owe, total } = netWorth(open);
  return (
    <TabScreen
      actions={
        <>
          {open.length > 1 ? (
            <Button
              onPress={() => router.push("/transfer")}
              variant="secondary"
            >
              Transfer
            </Button>
          ) : null}
          <IconButton
            icon="add"
            label="Add an account"
            onPress={() => router.push("/accounts/new")}
          />
        </>
      }
      title={<Heading>Accounts</Heading>}
    >
      {all && open.length === 0 ? (
        <View style={[styles.panel, styles.empty]}>
          <Heading variant="dialogTitle">Where do you keep your money?</Heading>
          <Text tone="muted" variant="small">
            Add your cash, banks, e-wallets, and credit cards. Each entry then
            shows which one it came from.
          </Text>
          <Button onPress={() => router.push("/accounts/new")} size="lg">
            Add an account
          </Button>
        </View>
      ) : null}
      {open.length > 0 ? (
        <View>
          <View style={styles.top}>
            <View style={styles.total}>
              <Text tone="muted" variant="label">
                Net worth
              </Text>
              <Text numeric variant="title">
                {formatPeso(total)}
              </Text>
            </View>
            <HideButton />
          </View>
          <View style={styles.sides}>
            <Side amount={have} label="Have" />
            <Side amount={owe} label="Owe" />
          </View>
        </View>
      ) : null}
      {groupAccounts(open.filter(isEveryday)).map(({ accounts, title }) => (
        <View key={title} style={styles.group}>
          <Text variant="label">{title}</Text>
          <View style={accountGrid.grid}>
            {accounts.map((account, i) => (
              <AccountCard
                account={account}
                key={account._id}
                wide={i % 2 === 0 && i === accounts.length - 1}
              />
            ))}
          </View>
        </View>
      ))}
      {goals.length > 0 ? (
        <ListGroup title="Saving goals">
          {goals.map((goal) => (
            <GoalRow goal={goal} key={goal._id} />
          ))}
        </ListGroup>
      ) : null}
      {open.length > 0 ? (
        <List>
          <Row onPress={() => router.push("/loans")}>
            <AccountBadge type="loan" />
            <RowText detail={loansText(loansIn(open))} title="Loans" />
            <Icon name="chevron_right" />
          </Row>
        </List>
      ) : null}
      {archived.length > 0 ? (
        <List>
          <Row
            expanded={showArchived}
            onPress={() => setShowArchived(!showArchived)}
          >
            <RowText title={`Archived (${archived.length})`} />
            <Icon name={showArchived ? "expand_less" : "expand_more"} />
          </Row>
          {showArchived
            ? archived.map(({ _id: id, color, name, type }) => (
                <Row key={id} onPress={() => openAccount(id)}>
                  <AccountBadge color={color} type={type} />
                  <RowText title={name} />
                </Row>
              ))
            : null}
        </List>
      ) : null}
    </TabScreen>
  );
}

/** One half of net worth. */
function Side({ amount, label }: { amount: number; label: string }) {
  return (
    <View>
      <Text tone="muted" variant="caption">
        {label}
      </Text>
      <Text numeric>{formatPeso(amount)}</Text>
    </View>
  );
}

function GoalRow({ goal }: { goal: Extract<Account, { type: "goal" }> }) {
  const { _id: id, balance, name, target, type } = goal;
  return (
    <Row onPress={() => openAccount(id)}>
      <AccountBadge type={type} />
      <RowText title={name} wrap />
      <View style={styles.end}>
        <Text numeric>{formatPeso(balance)}</Text>
        <Text numeric tone="muted" variant="caption">
          of {formatPeso(target)}
        </Text>
      </View>
    </Row>
  );
}

const styles = StyleSheet.create((theme) => ({
  empty: { alignItems: "flex-start", gap: theme.spacing.medium },
  end: { alignItems: "flex-end" },
  group: { gap: theme.spacing.small },
  panel: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
  sides: {
    columnGap: theme.spacing.large,
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: theme.spacing.small,
  },
  top: { alignItems: "center", flexDirection: "row" },
  total: { flex: 1 },
}));
