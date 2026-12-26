import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { Page } from "@/components/page";
import { IconLink } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { loanState, loansIn, loanTitle, peopleIn } from "@/shared/loans";
import { colors, layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/loans/person")({
  component: Person,
  validateSearch: ({ name }: Record<string, unknown>) => ({
    name: String(name ?? ""),
  }),
});

/** Every loan with one person, and what they come to together. */
function Person() {
  const { name } = Route.useSearch();
  const navigate = useNavigate();
  const today = useToday();
  const accounts = useAccounts() ?? [];
  const person = peopleIn(loansIn(accounts), today).find(
    (each) => each.name === name
  );
  return (
    <Page
      actions={
        <IconLink
          icon={Plus}
          label="Add a loan"
          search={{ person: name }}
          size="lg"
          to="/loans/new"
        />
      }
      title={name}
    >
      {person ? (
        <>
          <section {...stylex.props(styles.panel)}>
            <Text tone="muted" variant="label">
              {person.settled ? "Settled" : person.way}
            </Text>
            <Text as="p" numeric variant="title">
              {formatPeso(Math.abs(person.total))}
            </Text>
          </section>
          <List>
            {person.loans.map((loan) => {
              const { late, owed, text } = loanState(loan, today);
              return (
                <Row
                  key={loan._id}
                  onClick={() =>
                    navigate({ params: { id: loan._id }, to: "/loans/$id" })
                  }
                >
                  <AccountBadge type="loan" />
                  <RowText
                    detail={text}
                    late={late}
                    title={loanTitle(loan, today)}
                  />
                  <span {...stylex.props(styles.end)}>
                    <Text numeric>{formatPeso(owed)}</Text>
                    {owed === 0 ? null : (
                      <Text tone="muted" variant="caption">
                        {loan.direction === "lent" ? "Owes you" : "You owe"}
                      </Text>
                    )}
                  </span>
                </Row>
              );
            })}
          </List>
        </>
      ) : null}
    </Page>
  );
}

const styles = stylex.create({
  end: {
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  panel: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: layout.spaceMedium,
  },
});
