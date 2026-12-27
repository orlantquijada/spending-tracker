import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Pencil } from "lucide-react";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List, PlainRow, Row, RowEnd, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatDay, formatPeso } from "@/shared/format";
import {
  loanState,
  loansIn,
  originText,
  scheduleRows,
  toLog,
  writeOffTitle,
} from "@/shared/loans";
import { panel } from "@/styles/panel";
import { stack } from "@/styles/stack";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/loans/$id/")({ component: LoanPage });

type Loan = Extract<Account, { type: "loan" }>;

function LoanPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const today = useToday();
  const accounts = useAccounts();
  const loan = loansIn(accounts ?? []).find(({ _id }) => _id === id);
  if (!(accounts && loan)) {
    return (
      <Page title="Loan">
        {accounts ? <Text tone="muted">This loan was deleted.</Text> : null}
      </Page>
    );
  }
  const { late, owed, text } = loanState(loan, today);
  return (
    <Page
      actions={
        <IconLink
          icon={Pencil}
          label="Edit loan"
          params={{ id }}
          to="/loans/$id/edit"
        />
      }
      title={loan.person}
    >
      <section {...stylex.props(panel.base)}>
        <Text tone="muted" variant="label">
          {loan.direction === "lent" ? "Owes you" : "You owe"}
        </Text>
        <Text as="p" numeric variant="title">
          {formatPeso(owed)}
        </Text>
        <Text tone="muted" variant="small">
          {originText(loan, accounts, today)}
        </Text>
        <Text tone={late ? "destructive" : "default"} variant="small">
          {text}
        </Text>
        {loan.note ? <Text variant="small">{loan.note}</Text> : null}
        {owed > 0 ? (
          <div {...stylex.props(styles.actions)}>
            <Button
              onClick={() => navigate({ params: { id }, to: "/loans/$id/pay" })}
            >
              Record a payment
            </Button>
            <Button
              onClick={() =>
                navigate({
                  params: { id },
                  search: { writeOff: true },
                  to: "/loans/$id/pay",
                })
              }
              variant="secondary"
            >
              {writeOffTitle(loan.direction)}
            </Button>
          </div>
        ) : null}
      </section>
      <Schedule loan={loan} />
      <Log accounts={accounts} loan={loan} />
    </Page>
  );
}

function Schedule({ loan }: { loan: Loan }) {
  const today = useToday();
  if (loan.schedule.length === 0) {
    return null;
  }
  return (
    <section {...stylex.props(stack.medium)}>
      <Text as="h2" variant="dialogTitle">
        Due dates
      </Text>
      <List>
        {scheduleRows(loan, today).map(({ amount, date, late, text }) => (
          <PlainRow key={date}>
            <RowText detail={text} late={late} title={formatDay(date, today)} />
            <Text numeric>{formatPeso(amount)}</Text>
          </PlainRow>
        ))}
      </List>
    </section>
  );
}

function Log({ accounts, loan }: { accounts: Account[]; loan: Loan }) {
  const today = useToday();
  const navigate = useNavigate();
  const categories = useQuery(api.categories.list) ?? [];
  const rows = useQuery(api.loans.log, { id: loan._id });
  if (!rows) {
    return null;
  }
  return (
    <section {...stylex.props(stack.medium)}>
      <Text as="h2" variant="dialogTitle">
        Payment log
      </Text>
      <List>
        {toLog(rows, loan, [...accounts, ...categories], today).map(
          ({ after, amount, detail, id, title }) => (
            <Row
              key={id}
              onClick={() =>
                navigate({ params: { id }, to: "/transactions/$id" })
              }
            >
              <RowText detail={detail} title={title} wrap />
              <RowEnd>
                <Text numeric>{formatPeso(amount)}</Text>
                {after === undefined ? null : (
                  <Text tone="muted" variant="caption">
                    {formatPeso(after)} left
                  </Text>
                )}
              </RowEnd>
            </Row>
          )
        )}
      </List>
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
});
