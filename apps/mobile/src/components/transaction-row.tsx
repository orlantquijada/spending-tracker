import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { formatChange } from "@/shared/format";
import { describe } from "@/shared/transactions";
import { AccountBadge } from "./account-badge";
import { CategoryBadge } from "./category-tile";
import { PlainRow, Row, RowText } from "./ui/list";
import { Text } from "./ui/text";

/** One transaction: what it was, its amount, and `aside` under the amount. */
export function TransactionRow({
  accounts,
  after,
  aside,
  categories,
  onPress,
  row,
}: {
  accounts: Account[];
  /** The account's balance after it, when known. */
  after?: number;
  aside?: string;
  categories: Doc<"categories">[];
  onPress?: () => void;
  row: Doc<"transactions">;
}) {
  const { detail, title } = describe(row, accounts, categories, after);
  const content = (
    <>
      {"categoryId" in row ? (
        <CategoryBadge
          category={categories.find(({ _id }) => _id === row.categoryId)}
        />
      ) : (
        <AccountBadge
          type={accounts.find(({ _id }) => _id === row.accountId)?.type ?? ""}
        />
      )}
      <RowText detail={detail} title={title} wrap />
      <View style={styles.end}>
        <Text numeric tone={row.kind === "income" ? "accent" : "default"}>
          {formatChange(row.amount)}
        </Text>
        {aside ? (
          <Text numberOfLines={1} tone="muted" variant="caption">
            {aside}
          </Text>
        ) : null}
      </View>
    </>
  );
  return onPress ? (
    <Row onPress={onPress}>{content}</Row>
  ) : (
    <PlainRow>{content}</PlainRow>
  );
}

const styles = StyleSheet.create({
  end: { alignItems: "flex-end", maxWidth: "45%" },
});
