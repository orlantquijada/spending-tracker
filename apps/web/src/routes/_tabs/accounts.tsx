import * as stylex from "@stylexjs/stylex";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRightLeft, ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { cardDue, netWorth } from "@/shared/accounts";
import { formatPeso } from "@/shared/format";
import { openGoals } from "@/shared/goals";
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
  const { have, owe, total } = netWorth(open);
  return (
    <>
      <header {...stylex.props(styles.header)}>
        <Text as="h1" variant="heading">
          Accounts
        </Text>
        <div {...stylex.props(styles.actions)}>
          {open.length > 1 ? (
            <IconLink
              icon={ArrowRightLeft}
              label="Transfer"
              size="lg"
              to="/transfer"
            />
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
        <section {...stylex.props(styles.panel)}>
          <Text as="h2" tone="muted" variant="label">
            Net worth
          </Text>
          <Text as="p" numeric variant="title">
            {formatPeso(total)}
          </Text>
          <div {...stylex.props(styles.sides)}>
            <Text tone="muted" variant="small">
              Have {formatPeso(have)}
            </Text>
            <Text tone="muted" variant="small">
              Owe {formatPeso(owe)}
            </Text>
          </div>
        </section>
      ) : null}
      <Group
        accounts={open.filter(
          ({ type }) => type === "cash" || type === "debit"
        )}
        title="Cash and debit"
      />
      <Group
        accounts={open.filter(({ type }) => type === "credit")}
        title="Credit cards"
      />
      <Group accounts={openGoals(open)} title="Saving goals" />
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
            ? archived.map(({ _id: id, name, type }) => (
                <Row
                  key={id}
                  onClick={() =>
                    navigate({ params: { id }, to: "/accounts/$id" })
                  }
                >
                  <AccountBadge type={type} />
                  <RowText title={name} />
                </Row>
              ))
            : null}
        </List>
      ) : null}
    </>
  );
}

function Group({ accounts, title }: { accounts: Account[]; title: string }) {
  if (accounts.length === 0) {
    return null;
  }
  return (
    <section {...stylex.props(styles.group)}>
      <Text as="h2" variant="label">
        {title}
      </Text>
      <div {...stylex.props(styles.grid)}>
        {accounts.map((account) => (
          <AccountCard account={account} key={account._id} />
        ))}
      </div>
    </section>
  );
}

function AccountCard({ account }: { account: Account }) {
  const { _id: id, balance, card, name, type } = account;
  const today = useToday();
  const due = card && cardDue(card, today);
  return (
    <Link
      params={{ id }}
      to="/accounts/$id"
      {...stylex.props(styles.panel, styles.card)}
    >
      <AccountBadge size={36} type={type} />
      <span {...stylex.props(styles.name)}>
        <Text tone="muted" variant="small">
          {name}
        </Text>
      </span>
      <Text numeric variant="dialogTitle">
        {formatPeso(balance)}
      </Text>
      {account.type === "goal" ? (
        <Text tone="muted" variant="caption">
          of {formatPeso(account.target)}
        </Text>
      ) : null}
      {card ? (
        <Text tone="muted" variant="caption">
          {formatPeso(card.available)} available
        </Text>
      ) : null}
      {due ? (
        <Text tone={due.late ? "destructive" : "default"} variant="caption">
          {due.text}
        </Text>
      ) : null}
    </Link>
  );
}

const styles = stylex.create({
  actions: { display: "flex", gap: layout.spaceSmall },
  card: {
    alignItems: "flex-start",
    color: colors.foreground,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    overflowWrap: "anywhere",
    textDecoration: "none",
    transform: { ":active": "scale(0.97)", default: "none" },
    transitionDuration: "140ms",
    transitionProperty: "transform",
    transitionTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
  },
  empty: { alignItems: "flex-start", gap: layout.spaceMedium },
  flipped: { transform: "rotate(180deg)" },
  grid: {
    display: "grid",
    gap: layout.spaceSmall,
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
  name: {
    display: "-webkit-box",
    marginTop: layout.spaceSmall,
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 2,
  },
  panel: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: layout.spaceMedium,
  },
  sides: {
    columnGap: layout.spaceMedium,
    display: "flex",
    flexWrap: "wrap",
  },
});
