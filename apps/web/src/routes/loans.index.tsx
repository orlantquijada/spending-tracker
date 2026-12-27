import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { EmptyList } from "@/components/empty-list";
import { Page } from "@/components/page";
import { IconLink } from "@/components/ui/icon-button";
import { Folded, List, Row, RowEnd, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { loansIn, loanTotals, peopleIn } from "@/shared/loans";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/loans/")({ component: Loans });

function Loans() {
  const navigate = useNavigate();
  const today = useToday();
  const accounts = useAccounts();
  const loans = loansIn(accounts ?? []);
  const people = peopleIn(loans, today);
  const open = people.filter((person) => !person.settled);
  const settled = people.filter((person) => person.settled);
  const show = (all: typeof people) =>
    all.map(({ late, name, text, total, way }) => (
      <Row
        key={name}
        onClick={() => navigate({ search: { name }, to: "/loans/person" })}
      >
        <AccountBadge type="loan" />
        <RowText detail={text} late={late} title={name} />
        <RowEnd>
          <Text numeric>{formatPeso(Math.abs(total))}</Text>
          {total === 0 ? null : (
            <Text tone="muted" variant="caption">
              {way}
            </Text>
          )}
        </RowEnd>
      </Row>
    ));
  return (
    <Page
      actions={<IconLink icon={Plus} label="Add a loan" to="/loans/new" />}
      title="Loans"
    >
      {loans.length > 0 ? (
        <div {...stylex.props(styles.totals)}>
          {loanTotals(loans).map(({ amount, label }) => (
            <div key={label}>
              <Text as="h2" tone="muted" variant="label">
                {label}
              </Text>
              <Text as="p" numeric variant="title">
                {formatPeso(amount)}
              </Text>
            </div>
          ))}
        </div>
      ) : null}
      {open.length > 0 ? <List>{show(open)}</List> : null}
      {settled.length > 0 ? (
        <Folded title={`Settled (${settled.length})`}>{show(settled)}</Folded>
      ) : null}
      {accounts && loans.length === 0 ? (
        <EmptyList
          action="Add a loan"
          onClick={() => navigate({ to: "/loans/new" })}
        >
          Keep track of money you lend or borrow, who it's with, and when it's
          due.
        </EmptyList>
      ) : null}
    </Page>
  );
}

const styles = stylex.create({
  totals: {
    columnGap: layout.spaceLarge,
    display: "flex",
    flexWrap: "wrap",
    rowGap: layout.spaceSmall,
  },
});
