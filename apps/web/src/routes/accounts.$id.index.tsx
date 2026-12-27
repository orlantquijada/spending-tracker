import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ChevronRight, Pencil } from "lucide-react";
import { useState } from "react";
import { BalanceSheet } from "@/components/balance-sheet";
import { GoalCard } from "@/components/goal-card";
import { Page } from "@/components/page";
import { StatementSheet } from "@/components/statement-sheet";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List, PlainRow, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { shadeOf } from "@/lib/category-color";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { cardDue, withBalances } from "@/shared/accounts";
import { formatDate, formatDay, formatPeso } from "@/shared/format";
import { groupByDay } from "@/shared/transactions";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/accounts/$id/")({
  component: AccountPage,
});

function AccountPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const accounts = useAccounts();
  const account = accounts?.find(({ _id }) => _id === id);
  const setArchived = useMutation(api.accounts.setArchived);
  const { pending, run } = useSubmit();
  const [updating, setUpdating] = useState(false);
  if (!(account && accounts)) {
    return (
      <Page title="Account">
        {accounts ? <Text tone="muted">This account was deleted.</Text> : null}
      </Page>
    );
  }
  const owed = account.type === "credit" && account.balance <= 0;
  return (
    <Page
      actions={
        <IconLink
          icon={Pencil}
          label={account.type === "goal" ? "Edit goal" : "Edit account"}
          params={{ id }}
          size="lg"
          to="/accounts/$id/edit"
        />
      }
      title={account.name}
    >
      {account.type === "goal" ? (
        <GoalCard goal={account} />
      ) : (
        <section
          {...stylex.props(
            styles.balance,
            styles.fill(
              shadeOf("card", account.color),
              shadeOf("ink", account.color)
            )
          )}
        >
          <Text tone="inherit" variant="label">
            {owed ? "Owed" : "Balance"}
          </Text>
          <Text as="p" numeric tone="inherit" variant="title">
            {formatPeso(owed ? 0 - account.balance : account.balance)}
          </Text>
          <div {...stylex.props(styles.actions)}>
            {account.archived ? (
              <Button
                loading={pending}
                onClick={() =>
                  run(() => setArchived({ archived: false, id: account._id }))
                }
                variant="outline"
              >
                Restore account
              </Button>
            ) : (
              <>
                <Button
                  onClick={() =>
                    navigate({
                      search:
                        account.type === "credit"
                          ? { to: account._id }
                          : { from: account._id },
                      to: "/transfer",
                    })
                  }
                  variant="outline"
                >
                  {account.type === "credit" ? "Pay card" : "Transfer"}
                </Button>
                <Button onClick={() => setUpdating(true)} variant="outline">
                  Update balance
                </Button>
              </>
            )}
          </div>
        </section>
      )}
      <CardSection account={account} />
      <History account={account} accounts={accounts} />
      <BalanceSheet
        account={account}
        onOpenChange={setUpdating}
        open={updating}
      />
    </Page>
  );
}

/** What a card's statement asks for, and what's left to charge. */
function CardSection({ account }: { account: Account }) {
  const today = useToday();
  const [entering, setEntering] = useState(false);
  const { card } = account;
  if (!(card && account.type === "credit")) {
    return null;
  }
  const due = cardDue(card, today);
  const entered =
    account.statement?.closedOn === card.closedOn &&
    account.statement.balance !== undefined;
  return (
    <>
      <List>
        <Row onClick={() => setEntering(true)}>
          <span {...stylex.props(styles.wrap)}>
            <Text tone={due?.late ? "destructive" : "default"}>
              {due?.text ?? "Nothing to pay"}
            </Text>
            <Text tone="muted" variant="small">
              {entered || card.ask || card.full === 0
                ? `Statement closed ${formatDate(card.closedOn, today)}`
                : `Estimated from the ${formatDate(card.closedOn, today)} statement`}
            </Text>
          </span>
          <ChevronRight aria-hidden size={18} />
        </Row>
        {card.minimum > 0 ? (
          <Detail label="Minimum due" value={formatPeso(card.minimum)} />
        ) : null}
        <Detail label="Available credit" value={formatPeso(card.available)} />
        <Detail label="Credit limit" value={formatPeso(account.limit)} />
      </List>
      <StatementSheet
        account={account}
        onOpenChange={setEntering}
        open={entering}
        title={`${formatDate(card.closedOn, today)} statement`}
      />
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <PlainRow>
      <RowText title={label} />
      <Text numeric>{value}</Text>
    </PlainRow>
  );
}

function History({
  account,
  accounts,
}: {
  account: Account;
  accounts: Account[];
}) {
  const today = useToday();
  const navigate = useNavigate();
  const categories = useQuery(api.categories.list) ?? [];
  const { loadMore, results, status } = usePaginatedQuery(
    api.accounts.history,
    { id: account._id },
    { initialNumItems: 50 }
  );
  const rows = withBalances(results, account.balance, account.openingId);
  return (
    <section {...stylex.props(styles.history)}>
      <Text as="h2" variant="dialogTitle">
        History
      </Text>
      {groupByDay(rows).map((day) => (
        <div key={day.date} {...stylex.props(styles.day)}>
          <Text as="h3" tone="muted" variant="label">
            {formatDay(day.date, today)}
          </Text>
          <List>
            {day.rows.map((row) => (
              <TransactionRow
                accounts={accounts}
                after={row.after}
                aside={row.after === undefined ? null : formatPeso(row.after)}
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
        </div>
      ))}
      {status === "CanLoadMore" ? (
        <Button onClick={() => loadMore(50)} variant="secondary">
          Show older
        </Button>
      ) : null}
    </section>
  );
}

const styles = stylex.create({
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: layout.spaceSmall,
    marginTop: layout.spaceSmall,
  },
  balance: {
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    overflowWrap: "anywhere",
    padding: layout.spaceMedium,
  },
  fill: (backgroundColor: string, color: string) => ({
    backgroundColor,
    color,
  }),
  day: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  history: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
  },
  wrap: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
  },
});
