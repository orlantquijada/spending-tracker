import * as stylex from "@stylexjs/stylex";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { CategoryBadge } from "@/components/category-tile";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import type { Doc } from "@/convex/_generated/dataModel";
import { categoryColor } from "@/lib/category-color";
import type { Account } from "@/lib/use-accounts";
import { formatPeso } from "@/shared/format";
import type { By, Group } from "@/shared/summary";
import { formatShare } from "@/shared/summary";
import { colors } from "@/styles/tokens.stylex";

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
          color: colors.mutedForeground,
          name: account?.name,
        }
      : {
          badge: (size?: number) => (
            <CategoryBadge category={category} size={size} />
          ),
          color: categoryColor(category?.color ?? 11),
          name: category?.name,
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
            onClick={() => setOpen(expanded ? undefined : id)}
          >
            {badge()}
            <span {...stylex.props(styles.middle)}>
              <span {...stylex.props(styles.line)}>
                <RowText title={name} />
                <Text numeric>{formatPeso(amount)}</Text>
              </span>
              <span {...stylex.props(styles.line)}>
                <span aria-hidden {...stylex.props(styles.track)}>
                  <span
                    {...stylex.props(
                      styles.bar(
                        `${(Math.max(0, amount) / full) * 100}%`,
                        color
                      )
                    )}
                  />
                </span>
                {shares ? (
                  <span {...stylex.props(styles.share)}>
                    <Text numeric tone="muted" variant="caption">
                      {formatShare(amount, total)}
                    </Text>
                  </span>
                ) : null}
              </span>
            </span>
            <ChevronDown
              aria-hidden
              size={18}
              {...stylex.props(styles.chevron, expanded && styles.flipped)}
            />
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
                    onClick={() =>
                      onOpen(
                        by === "account"
                          ? { account: id, category: part.id }
                          : { account: part.id, category: id }
                      )
                    }
                  >
                    <span {...stylex.props(styles.inset)}>
                      {other.badge(28)}
                    </span>
                    <RowText title={other.name} />
                    <Text numeric tone="muted">
                      {formatPeso(part.amount)}
                    </Text>
                    <ChevronRight
                      aria-hidden
                      size={18}
                      {...stylex.props(styles.chevron)}
                    />
                  </Row>
                );
              })
            : []),
        ];
      })}
    </List>
  );
}

const styles = stylex.create({
  bar: (width: string, backgroundColor: string) => ({
    backgroundColor,
    borderRadius: 999,
    height: "100%",
    minWidth: 4,
    width,
  }),
  chevron: { flexShrink: 0 },
  flipped: { transform: "rotate(180deg)" },
  // Centers the small badge under the big one.
  inset: { display: "flex", justifyContent: "center", width: 40 },
  line: { alignItems: "center", display: "flex", gap: 12 },
  middle: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: 6,
    minWidth: 0,
  },
  share: { minWidth: 32, textAlign: "end" },
  track: {
    backgroundColor: colors.muted,
    borderRadius: 999,
    display: "flex",
    flexGrow: 1,
    height: 4,
    overflow: "hidden",
  },
});
