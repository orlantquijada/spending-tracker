import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { ConfirmArchive } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { goalState, heldText, targetText } from "@/shared/goals";
import { colors, layout } from "@/styles/tokens.stylex";

/** What's saved toward a goal, where it is, and the ways to add or take out. */
export function GoalCard({
  accounts,
  goal,
}: {
  accounts: Account[];
  goal: Extract<Account, { type: "goal" }>;
}) {
  const { _id: id, archived, balance } = goal;
  const navigate = useNavigate();
  const today = useToday();
  const setArchived = useMutation(api.accounts.setArchived);
  const { pending, run } = useSubmit();
  const { behind, share, text } = goalState(goal, today);
  const late = !archived && behind !== undefined;
  return (
    <section {...stylex.props(styles.card)}>
      <Text tone="muted" variant="label">
        Saved
      </Text>
      <Text as="p" numeric variant="title">
        {formatPeso(balance)}
      </Text>
      <Progress
        color={late ? colors.destructive : colors.accent}
        share={share}
        thick
      />
      <Text as="p" numeric tone="muted" variant="small">
        {targetText(goal, today)}
      </Text>
      {goal.held.length > 0 ? (
        <Text as="p" numeric tone="muted" variant="small">
          {heldText(goal.held, accounts)}
        </Text>
      ) : null}
      {archived ? null : (
        <Text numeric tone={late ? "destructive" : "default"}>
          {text}
        </Text>
      )}
      <div {...stylex.props(styles.actions)}>
        {archived ? null : (
          <Button
            onClick={() => navigate({ search: { to: id }, to: "/transfer" })}
            variant="secondary"
          >
            Add money
          </Button>
        )}
        {archived ? (
          <Button
            loading={pending}
            onClick={() => run(() => setArchived({ archived: false, id }))}
            variant="secondary"
          >
            Restore goal
          </Button>
        ) : null}
        {archived || balance !== 0 ? null : (
          <ConfirmArchive
            look="small"
            name={goal.name}
            onConfirm={() => setArchived({ archived: true, id })}
          />
        )}
        {balance === 0 ? null : (
          <Button
            onClick={() => navigate({ search: { from: id }, to: "/transfer" })}
            variant="secondary"
          >
            Take out
          </Button>
        )}
      </div>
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
  card: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
    overflowWrap: "anywhere",
    padding: layout.spaceMedium,
  },
});
