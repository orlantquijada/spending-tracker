import { useState } from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import type { Doc } from "@/convex/_generated/dataModel";
import { useCategoryColor } from "@/lib/category-color";
import type { Account } from "@/lib/use-accounts";
import { formatPeso } from "@/shared/format";
import type { By, Group } from "@/shared/summary";
import { formatShare } from "@/shared/summary";
import { AccountBadge } from "./account-badge";
import { CategoryBadge } from "./category-tile";
import { Icon } from "./ui/icon";
import { List, Row, RowText } from "./ui/list";
import { Text } from "./ui/text";

/** Where the money went, largest first. Each row opens to show the other way. */
export function Breakdown({
  accounts,
  by,
  categories,
  groups,
  onOpen,
  shares = false,
}: {
  accounts: Account[];
  by: By;
  categories: Doc<"categories">[];
  groups: Group[];
  /** Shows one category's transactions on one account. */
  onOpen: (filter: { account: string; category: string }) => void;
  /** Shows each group's part of the total, instead of next to the largest. */
  shares?: boolean;
}) {
  const { theme } = useUnistyles();
  const colorOf = useCategoryColor();
  const [open, setOpen] = useState<string>();
  const total = groups.reduce((sum, { amount }) => sum + amount, 0);
  const full = shares ? total : (groups.at(0)?.amount ?? 0);
  const lookUp = (id: string, kind: By) => {
    const account = accounts.find(({ _id }) => _id === id);
    const category = categories.find(({ _id }) => _id === id);
    return kind === "account"
      ? {
          badge: (size?: number) => (
            <AccountBadge size={size} type={account?.type ?? ""} />
          ),
          color: theme.colors.mutedForeground,
          name: account?.name ?? "",
        }
      : {
          badge: (size?: number) => (
            <CategoryBadge category={category} size={size} />
          ),
          color: colorOf(category?.color ?? 11),
          name: category?.name ?? "",
        };
  };
  return (
    <List>
      {groups.flatMap(({ amount, id, parts }) => {
        const { badge, color, name } = lookUp(id, by);
        const expanded = open === id;
        return [
          <Row
            expanded={expanded}
            key={id}
            onPress={() => setOpen(expanded ? undefined : id)}
          >
            {badge()}
            <View style={styles.middle}>
              <View style={styles.line}>
                <RowText title={name} />
                <Text numeric>{formatPeso(amount)}</Text>
              </View>
              <View style={styles.line}>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.bar,
                      {
                        backgroundColor: color,
                        width: `${(Math.max(0, amount) / full) * 100}%`,
                      },
                    ]}
                  />
                </View>
                {shares ? (
                  <Text
                    numeric
                    style={styles.share}
                    tone="muted"
                    variant="caption"
                  >
                    {formatShare(amount, total)}
                  </Text>
                ) : null}
              </View>
            </View>
            <Icon name={expanded ? "expand_less" : "expand_more"} size={20} />
          </Row>,
          ...(expanded
            ? parts.map((part) => {
                const other = lookUp(
                  part.id,
                  by === "account" ? "category" : "account"
                );
                return (
                  <Row
                    key={`${id} ${part.id}`}
                    onPress={() =>
                      onOpen(
                        by === "account"
                          ? { account: id, category: part.id }
                          : { account: part.id, category: id }
                      )
                    }
                  >
                    <View style={styles.inset}>{other.badge(28)}</View>
                    <RowText title={other.name} />
                    <Text numeric tone="muted">
                      {formatPeso(part.amount)}
                    </Text>
                    <Icon name="chevron_right" size={20} />
                  </Row>
                );
              })
            : []),
        ];
      })}
    </List>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: { borderRadius: 2, height: 4, minWidth: 4 },
  // Centers the small badge under the big one.
  inset: { alignItems: "center", width: 40 },
  line: { alignItems: "center", flexDirection: "row", gap: 12 },
  middle: { flex: 1, gap: 6 },
  share: { minWidth: 32, textAlign: "right" },
  track: {
    backgroundColor: theme.colors.muted,
    borderRadius: 2,
    flex: 1,
    height: 4,
    overflow: "hidden",
  },
}));
