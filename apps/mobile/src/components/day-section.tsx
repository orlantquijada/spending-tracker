import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatChange, formatDay } from "@/shared/format";
import { dayTotal } from "@/shared/transactions";
import { TransactionRow } from "./transaction-row";
import { List } from "./ui/list";
import { Text } from "./ui/text";

/** One day's transactions under its date and total. Each opens for editing. */
export function DaySection({
  accounts,
  categories,
  date,
  rows,
}: {
  accounts: Account[];
  categories: Doc<"categories">[];
  date: string;
  rows: Doc<"transactions">[];
}) {
  const today = useToday();
  return (
    <View style={styles.day}>
      <View style={styles.title}>
        <Text tone="muted" variant="label">
          {formatDay(date, today)}
        </Text>
        {rows.length > 1 && rows.some((row) => "categoryId" in row) ? (
          <Text numeric tone="muted" variant="small">
            {formatChange(dayTotal(rows))}
          </Text>
        ) : null}
      </View>
      <List>
        {rows.map((row) => (
          <TransactionRow
            account={accounts.find(({ _id }) => _id === row.accountId)?.name}
            accounts={accounts}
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
  );
}

const styles = StyleSheet.create((theme) => ({
  day: { gap: theme.spacing.small },
  title: { flexDirection: "row", justifyContent: "space-between" },
}));
