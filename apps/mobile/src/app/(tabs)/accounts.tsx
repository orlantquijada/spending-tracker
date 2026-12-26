import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { TabScreen } from "@/components/tab-screen";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { PressableScale } from "@/components/ui/pressable-scale";
import { Heading, Text } from "@/components/ui/text";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { cardDue, netWorth } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { openGoals } from "@/shared/goals";
import { loansIn, loansText } from "@/shared/loans";

const openAccount = (id: string) =>
  router.push({ params: { id }, pathname: "/accounts/[id]" });

export default function AccountsScreen() {
  const all = useAccounts();
  const [showArchived, setShowArchived] = useState(false);
  const open = all?.filter((account) => !account.archived) ?? [];
  const archived = all?.filter((account) => account.archived) ?? [];
  const { have, owe, total } = netWorth(open);
  return (
    <TabScreen
      actions={
        <>
          {open.length > 1 ? (
            <IconButton
              icon="swap_horiz"
              label="Transfer"
              onPress={() => router.push("/transfer")}
            />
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
        <View style={styles.panel}>
          <Text tone="muted" variant="label">
            Net worth
          </Text>
          <Text numeric variant="title">
            {formatPeso(total)}
          </Text>
          <View style={styles.sides}>
            <Text tone="muted" variant="small">
              Have {formatPeso(have)}
            </Text>
            <Text tone="muted" variant="small">
              Owe {formatPeso(owe)}
            </Text>
          </View>
        </View>
      ) : null}
      <Group
        accounts={open.filter(
          ({ type }) => type === "cash" || type === "debit"
        )}
        title="Cash and debit"
      />
      <Group
        accounts={open.filter(({ type }) => type === "credit")}
        title="Credit cards"
      />
      <Group accounts={openGoals(open)} title="Saving goals" />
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
            ? archived.map(({ _id: id, name, type }) => (
                <Row key={id} onPress={() => openAccount(id)}>
                  <AccountBadge type={type} />
                  <RowText title={name} />
                </Row>
              ))
            : null}
        </List>
      ) : null}
    </TabScreen>
  );
}

function Group({ accounts, title }: { accounts: Account[]; title: string }) {
  if (accounts.length === 0) {
    return null;
  }
  return (
    <View style={styles.group}>
      <Text variant="label">{title}</Text>
      <View style={styles.grid}>
        {accounts.map((account) => (
          <AccountCard account={account} key={account._id} />
        ))}
      </View>
    </View>
  );
}

function AccountCard({ account }: { account: Account }) {
  const { _id: id, balance, card, name, type } = account;
  const today = useToday();
  const due = card && cardDue(card, today);
  return (
    <View style={styles.cell}>
      <PressableScale
        accessibilityRole="button"
        onPress={() => openAccount(id)}
        style={[styles.panel, styles.card]}
      >
        <AccountBadge size={36} type={type} />
        <Text
          numberOfLines={2}
          style={styles.name}
          tone="muted"
          variant="small"
        >
          {name}
        </Text>
        <Text numeric variant="dialogTitle">
          {formatPeso(balance)}
        </Text>
        {account.type === "goal" ? (
          <Text tone="muted" variant="caption">
            of {formatPeso(account.target)}
          </Text>
        ) : null}
        {card ? (
          <Text tone="muted" variant="caption">
            {formatPeso(card.available)} available
          </Text>
        ) : null}
        {due ? (
          <Text tone={due.late ? "destructive" : "default"} variant="caption">
            {due.text}
          </Text>
        ) : null}
      </PressableScale>
    </View>
  );
}

const HALF_GAP = 4;
const styles = StyleSheet.create((theme) => ({
  card: { alignItems: "flex-start", flexGrow: 1 },
  cell: { padding: HALF_GAP, width: "50%" },
  empty: { alignItems: "flex-start", gap: theme.spacing.medium },
  grid: { flexDirection: "row", flexWrap: "wrap", margin: -HALF_GAP },
  group: { gap: theme.spacing.small },
  name: { marginTop: theme.spacing.small },
  panel: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
  sides: {
    columnGap: theme.spacing.medium,
    flexDirection: "row",
    flexWrap: "wrap",
  },
}));
