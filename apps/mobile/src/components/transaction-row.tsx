import { router } from "expo-router";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { formatChange } from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import type { ListRow } from "@/shared/transactions";
import { describe } from "@/shared/transactions";
import { AccountBadge } from "./account-badge";
import { CategoryBadge } from "./category-tile";
import { Icon } from "./ui/icon";
import { PlainRow, Row, RowText } from "./ui/list";
import { Text } from "./ui/text";

/** One transaction: what it was over `account` and its note, then its amount
 * over `aside`. */
export function TransactionRow({
  account,
  accounts,
  after,
  aside,
  categories,
  onPress,
  row,
}: {
  /** The account's name, where a list has more than one. */
  account?: string;
  accounts: Account[];
  /** The account's balance after it, when known. */
  after?: number;
  aside?: string;
  categories: Doc<"categories">[];
  onPress?: () => void;
  row: ListRow & { recurring?: object };
}) {
  const { theme } = useUnistyles();
  const from = accounts.find(({ _id }) => _id === row.accountId);
  const hide = useHideMoney();
  const { detail, title } = describe(row, accounts, categories, after);
  const content = (
    <>
      {"categoryId" in row ? (
        <CategoryBadge
          category={categories.find(({ _id }) => _id === row.categoryId)}
        />
      ) : (
        <AccountBadge color={from?.color} type={from?.type} />
      )}
      <RowText
        detail={
          account ? (
            <>
              <Text variant="label">{account}</Text>
              {detail ? hide(` · ${detail}`) : null}
            </>
          ) : (
            detail
          )
        }
        title={title}
        wrap
      />
      <View style={styles.end}>
        <View style={styles.amount}>
          {"recurring" in row && row.recurring ? (
            <View accessibilityLabel="Recurring" accessible>
              <Icon
                color={theme.colors.mutedForeground}
                name="repeat"
                size={14}
              />
            </View>
          ) : null}
          <Text numeric tone={row.kind === "income" ? "income" : "default"}>
            {formatChange(row.amount)}
          </Text>
        </View>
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

/** One the server has. It opens for editing, unless it's a correction. */
export function SavedRow(
  props: ComponentProps<typeof TransactionRow> & { row: Doc<"transactions"> }
) {
  const { _id: id, kind } = props.row;
  const open = () =>
    router.push({ params: { id }, pathname: "/transactions/[id]" });
  return (
    <TransactionRow
      {...props}
      onPress={kind === "adjustment" ? undefined : open}
    />
  );
}

const styles = StyleSheet.create({
  amount: { alignItems: "center", flexDirection: "row", gap: 6 },
  end: { alignItems: "flex-end", maxWidth: "45%" },
});
