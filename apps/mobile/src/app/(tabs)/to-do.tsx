import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { useTodos } from "@/lib/use-todos";
import { formatPeso } from "@/shared/format";

type TodoRow = NonNullable<ReturnType<typeof useTodos>>[number];

export default function ToDoScreen() {
  const rows = useTodos();
  return (
    <TabScreen
      actions={
        <IconButton
          icon="repeat"
          label="Recurring items"
          onPress={() => router.push("/recurring")}
        />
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
          Nothing to do. Card payments show here when they're due.
        </Text>
      ) : null}
    </TabScreen>
  );
}

/** Goes to the screen that handles a row. */
function open(row: TodoRow) {
  const id = row.accountId;
  if (row.ask) {
    router.push({ params: { id }, pathname: "/accounts/[id]" });
  } else {
    router.push({ params: { to: id }, pathname: "/transfer" });
  }
}

function Badge({ row }: { row: TodoRow }) {
  return <AccountBadge type={row.type === "card" ? "credit" : ""} />;
}

const styles = StyleSheet.create((theme) => ({
  empty: { paddingVertical: theme.spacing.large, textAlign: "center" },
}));
