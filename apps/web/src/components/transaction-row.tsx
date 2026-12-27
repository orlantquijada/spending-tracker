import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { Repeat } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { AccountBadge } from "@/components/account-badge";
import { CategoryBadge } from "@/components/category-tile";
import { PlainRow, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { formatChange } from "@/shared/format";
import { useHideMoney } from "@/shared/hide-amounts";
import type { ListRow } from "@/shared/transactions";
import { describe } from "@/shared/transactions";
import { colors } from "@/styles/tokens.stylex";

/** One transaction: what it was over `account` and its note, then its amount
 * over `aside`. */
export function TransactionRow({
  account,
  accounts,
  after,
  aside,
  categories,
  onClick,
  row,
}: {
  /** The account's name, where a list has more than one. */
  account?: string;
  accounts: Account[];
  /** The account's balance after it, when known. */
  after?: number;
  aside?: ReactNode;
  categories: Doc<"categories">[];
  onClick?: () => void;
  row: ListRow & { recurring?: object };
}) {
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
              <span {...stylex.props(styles.account)}>{account}</span>
              {detail ? hide(` · ${detail}`) : null}
            </>
          ) : (
            detail
          )
        }
        title={title}
        wrap
      />
      <span {...stylex.props(styles.end)}>
        <Text numeric tone={row.kind === "income" ? "income" : "default"}>
          {"recurring" in row && row.recurring ? (
            <Repeat
              aria-label="Recurring"
              role="img"
              size={14}
              {...stylex.props(styles.repeats)}
            />
          ) : null}
          {formatChange(row.amount)}
        </Text>
        {aside ? (
          <span {...stylex.props(styles.aside)}>
            <Text tone="muted" variant="caption">
              {aside}
            </Text>
          </span>
        ) : null}
      </span>
    </>
  );
  return onClick ? (
    <Row onClick={onClick}>{content}</Row>
  ) : (
    <PlainRow>{content}</PlainRow>
  );
}

/** One the server has. It opens for editing, unless it's a correction. */
export function SavedRow(
  props: ComponentProps<typeof TransactionRow> & { row: Doc<"transactions"> }
) {
  const navigate = useNavigate();
  const { _id: id, kind } = props.row;
  const open = () => navigate({ params: { id }, to: "/transactions/$id" });
  return (
    <TransactionRow
      {...props}
      onClick={kind === "adjustment" ? undefined : open}
    />
  );
}

const styles = stylex.create({
  account: { color: colors.foreground, fontWeight: 500 },
  aside: {
    lineHeight: 1,
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  end: {
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    maxWidth: "45%",
    textAlign: "end",
  },
  repeats: {
    color: colors.mutedForeground,
    display: "inline-block",
    marginInlineEnd: 6,
    verticalAlign: "-2px",
  },
});
