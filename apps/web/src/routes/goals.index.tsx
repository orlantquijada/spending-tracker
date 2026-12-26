import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { Page } from "@/components/page";
import { ProgressRow } from "@/components/progress-row";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { goalState, openGoals, targetText } from "@/shared/goals";
import { colors, layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/goals/")({ component: Goals });

function Goals() {
  const navigate = useNavigate();
  const today = useToday();
  const accounts = useAccounts();
  const goals = openGoals(accounts ?? []);
  return (
    <Page
      actions={
        <IconLink icon={Plus} label="Add goal" size="lg" to="/goals/new" />
      }
      title="Saving goals"
    >
      {goals.length > 0 ? (
        <List>
          {goals.map((goal) => {
            const { behind, brief, share } = goalState(goal, today);
            return (
              <ProgressRow
                badge={<AccountBadge type="goal" />}
                caption={`${formatPeso(goal.balance)} ${targetText(goal, today)}`}
                color={colors.accent}
                key={goal._id}
                late={behind !== undefined}
                name={goal.name}
                onClick={() =>
                  navigate({ params: { id: goal._id }, to: "/accounts/$id" })
                }
                share={share}
                text={brief}
              />
            );
          })}
        </List>
      ) : null}
      {accounts && goals.length === 0 ? (
        <div {...stylex.props(styles.empty)}>
          <Text as="p" tone="muted" variant="small">
            Set aside money for something, and see how close you are.
          </Text>
          <Button onClick={() => navigate({ to: "/goals/new" })}>
            Add goal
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
});
