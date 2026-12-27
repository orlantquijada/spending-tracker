import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRightLeft, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { AccountCard, accountGrid } from "@/components/account-card";
import { HideButton } from "@/components/hide-button";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List, ListGroup, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { groupAccounts, isEveryday, netWorth } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { loansIn, loansText } from "@/shared/loans";
import { colors, layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/_tabs/accounts")({
  component: Accounts,
});

function Accounts() {
  const navigate = useNavigate();
  const all = useAccounts();
  const [showArchived, setShowArchived] = useState(false);
  const open = all?.filter((account) => !account.archived) ?? [];
  const archived = all?.filter((account) => account.archived) ?? [];
  const goals = open.filter((account) => account.type === "goal");
  const { have, owe, total } = netWorth(open);
  return (
    <>
      <header {...stylex.props(styles.header)}>
        <Text as="h1" variant="heading">
          Accounts
        </Text>
        <div {...stylex.props(styles.actions)}>
          {open.length > 1 ? (
            <Button
              nativeButton={false}
              render={<Link to="/transfer" />}
              variant="secondary"
            >
              <ArrowRightLeft aria-hidden size={18} />
              Transfer
            </Button>
          ) : null}
          <IconLink
            icon={Plus}
            label="Add an account"
            size="lg"
            to="/accounts/new"
          />
        </div>
      </header>
      {all && open.length === 0 ? (
        <section {...stylex.props(styles.panel, styles.empty)}>
          <Text as="h2" variant="dialogTitle">
            Where do you keep your money?
          </Text>
          <Text as="p" tone="muted" variant="small">
            Add your cash, banks, e-wallets, and credit cards. Each entry then
            shows which one it came from.
          </Text>
          <Button onClick={() => navigate({ to: "/accounts/new" })} size="lg">
            Add an account
          </Button>
        </section>
      ) : null}
      {open.length > 0 ? (
        <section {...stylex.props(styles.total)}>
          <div {...stylex.props(styles.header)}>
            <div {...stylex.props(styles.side)}>
              <Text as="h2" tone="muted" variant="label">
                Net worth
              </Text>
              <Text as="p" numeric variant="title">
                {formatPeso(total)}
              </Text>
            </div>
            <HideButton />
          </div>
          <div {...stylex.props(styles.sides)}>
            <Side amount={have} label="Have" />
            <Side amount={owe} label="Owe" />
          </div>
        </section>
      ) : null}
      {groupAccounts(open.filter(isEveryday)).map(({ accounts, title }) => (
        <section key={title} {...stylex.props(styles.group)}>
          <Text as="h2" variant="label">
            {title}
          </Text>
          <div {...stylex.props(accountGrid.grid)}>
            {accounts.map((account) => (
              <AccountCard account={account} key={account._id} />
            ))}
          </div>
        </section>
      ))}
      {goals.length > 0 ? (
        <ListGroup title="Saving goals">
          {goals.map((goal) => (
            <GoalRow goal={goal} key={goal._id} />
          ))}
        </ListGroup>
      ) : null}
      {open.length > 0 ? (
        <List>
          <Row onClick={() => navigate({ to: "/loans" })}>
            <AccountBadge type="loan" />
            <RowText detail={loansText(loansIn(open))} title="Loans" />
            <ChevronRight aria-hidden size={18} />
          </Row>
        </List>
      ) : null}
      {archived.length > 0 ? (
        <List>
          <Row
            expanded={showArchived}
            onClick={() => setShowArchived(!showArchived)}
          >
            <RowText title={`Archived (${archived.length})`} />
            <ChevronDown
              aria-hidden
              size={18}
              {...stylex.props(showArchived && styles.flipped)}
            />
          </Row>
          {showArchived
            ? archived.map(({ _id: id, color, name, type }) => (
                <Row
                  key={id}
                  onClick={() =>
                    navigate({ params: { id }, to: "/accounts/$id" })
                  }
                >
                  <AccountBadge color={color} type={type} />
                  <RowText title={name} />
                </Row>
              ))
            : null}
        </List>
      ) : null}
    </>
  );
}

/** One half of net worth. */
function Side({ amount, label }: { amount: number; label: string }) {
  return (
    <div {...stylex.props(styles.side)}>
      <Text tone="muted" variant="caption">
        {label}
      </Text>
      <Text numeric>{formatPeso(amount)}</Text>
    </div>
  );
}

function GoalRow({ goal }: { goal: Extract<Account, { type: "goal" }> }) {
  const { _id: id, balance, name, target, type } = goal;
  const navigate = useNavigate();
  return (
    <Row onClick={() => navigate({ params: { id }, to: "/accounts/$id" })}>
      <AccountBadge type={type} />
      <RowText title={name} wrap />
      <span {...stylex.props(styles.end)}>
        <Text numeric>{formatPeso(balance)}</Text>
        <Text numeric tone="muted" variant="caption">
          of {formatPeso(target)}
        </Text>
      </span>
    </Row>
  );
}

const styles = stylex.create({
  actions: { display: "flex", gap: layout.spaceSmall },
  empty: { alignItems: "flex-start", gap: layout.spaceMedium },
  end: {
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  flipped: { transform: "rotate(180deg)" },
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  panel: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: layout.spaceMedium,
  },
  side: { display: "flex", flexDirection: "column" },
  sides: {
    columnGap: layout.spaceLarge,
    display: "flex",
    flexWrap: "wrap",
    marginTop: layout.spaceSmall,
  },
  total: { display: "flex", flexDirection: "column" },
});
