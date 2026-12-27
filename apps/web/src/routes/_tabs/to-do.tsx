import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Repeat } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { CategoryBadge } from "@/components/category-tile";
import { Button } from "@/components/ui/button";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { useTodos } from "@/shared/use-todos";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/_tabs/to-do")({ component: ToDo });

type TodoRow = NonNullable<ReturnType<typeof useTodos>>[number];

function ToDo() {
  const rows = useTodos(useToday());
  const open = useOpen();
  return (
    <>
      <header {...stylex.props(styles.header)}>
        <Text as="h1" variant="heading">
          To do
        </Text>
        <Button
          nativeButton={false}
          render={<Link to="/recurring" />}
          variant="secondary"
        >
          <Repeat aria-hidden size={18} />
          Recurring
        </Button>
      </header>
      {rows && rows.length > 0 ? (
        <List>
          {rows.map((row) => (
            <Row key={row.key} onClick={() => open(row)}>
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
        <div {...stylex.props(styles.empty)}>
          <Text as="p" tone="muted" variant="small">
            Nothing to do. Bills, cards and loans to pay, budgets running out,
            and goals falling behind show here.
          </Text>
        </div>
      ) : null}
    </>
  );
}

/** Goes to the screen that handles a row. */
function useOpen() {
  const navigate = useNavigate();
  return async (row: TodoRow) => {
    if (row.type === "budget") {
      await navigate({ params: { id: row.budgetId }, to: "/budgets/$id" });
    } else if (row.type === "bill") {
      await navigate({
        params: { id: row.recurringId },
        search: { due: row.date },
        to: "/recurring/$id/pay",
      });
    } else if (row.type === "loan") {
      await navigate({ params: { id: row.accountId }, to: "/loans/$id/pay" });
    } else if (row.type === "card" && row.ask) {
      await navigate({ params: { id: row.accountId }, to: "/accounts/$id" });
    } else {
      const amount = "short" in row ? row.short : undefined;
      await navigate({
        search: { amount, to: row.accountId },
        to: "/transfer",
      });
    }
  };
}

function Badge({ row }: { row: TodoRow }) {
  const accounts = useAccounts();
  if (row.type === "bill" || row.type === "budget") {
    return <CategoryBadge category={row} />;
  }
  const account = accounts?.find(({ _id }) => _id === row.accountId);
  return <AccountBadge color={account?.color} type={account?.type} />;
}

const styles = stylex.create({
  empty: { paddingBlock: layout.spaceLarge, textAlign: "center" },
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
});
