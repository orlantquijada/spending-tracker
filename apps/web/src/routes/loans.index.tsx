import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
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
  const [showSettled, setShowSettled] = useState(false);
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
        <span {...stylex.props(styles.end)}>
          <Text numeric>{formatPeso(Math.abs(total))}</Text>
          {total === 0 ? null : (
            <Text tone="muted" variant="caption">
              {way}
            </Text>
          )}
        </span>
      </Row>
    ));
  return (
    <Page
      actions={
        <IconLink icon={Plus} label="Add a loan" size="lg" to="/loans/new" />
      }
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
        <List>
          <Row
            expanded={showSettled}
            onClick={() => setShowSettled(!showSettled)}
          >
            <RowText title={`Settled (${settled.length})`} />
            <ChevronDown
              aria-hidden
              size={18}
              {...stylex.props(showSettled && styles.flipped)}
            />
          </Row>
          {showSettled ? show(settled) : null}
        </List>
      ) : null}
      {accounts && loans.length === 0 ? (
        <div {...stylex.props(styles.empty)}>
          <Text as="p" tone="muted" variant="small">
            Keep track of money you lend or borrow, who it's with, and when it's
            due.
          </Text>
          <Button onClick={() => navigate({ to: "/loans/new" })}>
            Add a loan
          </Button>
        </div>
      ) : null}
    </Page>
  );
}

const styles = stylex.create({
  empty: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
    paddingBlock: layout.spaceLarge,
    textAlign: "center",
  },
  end: {
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  flipped: { transform: "rotate(180deg)" },
  totals: {
    columnGap: layout.spaceLarge,
    display: "flex",
    flexWrap: "wrap",
    rowGap: layout.spaceSmall,
  },
});
