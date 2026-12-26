import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { TransactionRow } from "@/components/transaction-row";
import { List } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatChange, formatDay } from "@/shared/format";
import { dayTotal } from "@/shared/transactions";
import { layout } from "@/styles/tokens.stylex";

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
  const navigate = useNavigate();
  const today = useToday();
  return (
    <section {...stylex.props(styles.day)}>
      <div {...stylex.props(styles.title)}>
        <Text as="h2" tone="muted" variant="label">
          {formatDay(date, today)}
        </Text>
        {rows.length > 1 && rows.some((row) => "categoryId" in row) ? (
          <Text numeric tone="muted" variant="small">
            {formatChange(dayTotal(rows))}
          </Text>
        ) : null}
      </div>
      <List>
        {rows.map((row) => (
          <TransactionRow
            account={accounts.find(({ _id }) => _id === row.accountId)?.name}
            accounts={accounts}
            categories={categories}
            key={row._id}
            onClick={
              row.kind === "adjustment"
                ? undefined
                : () =>
                    navigate({
                      params: { id: row._id },
                      to: "/transactions/$id",
                    })
            }
            row={row}
          />
        ))}
      </List>
    </section>
  );
}

const styles = stylex.create({
  day: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  title: { display: "flex", justifyContent: "space-between" },
});
