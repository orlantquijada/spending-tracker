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
      <List>
        {accounts.map((account) => (
          <AccountRow account={account} key={account._id} />
        ))}
      </List>
    </section>
  );
}

function AccountRow({ account }: { account: Account }) {
  const { _id: id, balance, card, name, type } = account;
  const navigate = useNavigate();
  const today = useToday();
  const due = card && cardDue(card, today);
  const aside =
    (card && `${formatPeso(card.available)} available`) ||
    (account.type === "goal" && `of ${formatPeso(account.target)}`);
  return (
    <Row onClick={() => navigate({ params: { id }, to: "/accounts/$id" })}>
      <AccountBadge type={type} />
      <RowText detail={due?.text} late={due?.late} title={name} wrap />
      <span {...stylex.props(styles.end)}>
        <Text numeric>{formatPeso(balance)}</Text>
        {aside ? (
          <Text numeric tone="muted" variant="caption">
            {aside}
          </Text>
        ) : null}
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
