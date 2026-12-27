import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { CategoryBadge } from "@/components/category-tile";
import { TabScreen } from "@/components/tab-screen";
import { Button } from "@/components/ui/button";
import { List, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { useTodos } from "@/shared/use-todos";

type TodoRow = NonNullable<ReturnType<typeof useTodos>>[number];

export default function ToDoScreen() {
  const rows = useTodos(useToday());
  return (
    <TabScreen
      actions={
        <Button onPress={() => router.push("/recurring")} variant="secondary">
          Recurring
        </Button>
      }
      title={<Heading>To do</Heading>}
    >
      {rows && rows.length > 0 ? (
        <List>
          {rows.map((row) => (
            <Row key={row.key} onPress={() => open(row)}>
              <Badge row={row} />
              <RowText
                detail={row.words.detail}
                late={row.words.late}
                title={row.words.title}
                wrap
              />
              {row.words.amount === undefined ? null : (
                <Text numeric>{formatPeso(row.words.amount)}</Text>
              )}
            </Row>
          ))}
        </List>
      ) : null}
      {rows?.length === 0 ? (
        <Text style={styles.empty} tone="muted" variant="small">
          Nothing to do. Bills, cards and loans to pay, budgets running out, and
          goals falling behind show here.
        </Text>
      ) : null}
    </TabScreen>
  );
}

/** Goes to the screen that handles a row. */
function open(row: TodoRow) {
  if (row.type === "budget") {
    router.push({ params: { id: row.budgetId }, pathname: "/budgets/[id]" });
  } else if (row.type === "bill") {
    const params = { due: row.date, id: row.recurringId };
    router.push({ params, pathname: "/recurring/[id]/pay" });
  } else if (row.type === "loan") {
    router.push({ params: { id: row.accountId }, pathname: "/loans/[id]/pay" });
  } else if (row.type === "card" && row.ask) {
    router.push({ params: { id: row.accountId }, pathname: "/accounts/[id]" });
  } else {
    const amount = "short" in row ? row.short : undefined;
    router.push({
      params: { amount, to: row.accountId },
      pathname: "/transfer",
    });
  }
}

function Badge({ row }: { row: TodoRow }) {
  const accounts = useAccounts();
  if (row.type === "bill" || row.type === "budget") {
    return <CategoryBadge category={row} />;
  }
  const account = accounts?.find(({ _id }) => _id === row.accountId);
  return <AccountBadge color={account?.color} type={account?.type} />;
}

const styles = StyleSheet.create((theme) => ({
  empty: { paddingVertical: theme.spacing.large, textAlign: "center" },
}));
