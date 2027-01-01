import { useMutation } from "convex/react";
import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { ConfirmArchive } from "@/components/confirm-button";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { goalState, heldText, targetText } from "@/shared/goals";
import { panel } from "@/styles/panel";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Text } from "./ui/text";

/** What's saved toward a goal, where it is, and the ways to add or take out. */
export function GoalCard({
  accounts,
  goal,
}: {
  accounts: Account[];
  goal: Extract<Account, { type: "goal" }>;
}) {
  const { _id: id, archived, balance } = goal;
  const { theme } = useUnistyles();
  const today = useToday();
  const setArchived = useMutation(api.accounts.setArchived);
  const { pending, run } = useSubmit();
  const { behind, share, text } = goalState(goal, today);
  const late = !archived && behind !== undefined;
  return (
    <View style={[panel.base, styles.card]}>
      <Text tone="muted" variant="label">
        Saved
      </Text>
      <Text numeric variant="title">
        {formatPeso(balance)}
      </Text>
      <Progress
        color={late ? theme.colors.destructive : theme.colors.accent}
        share={share}
        thick
      />
      <Text numeric tone="muted" variant="small">
        {targetText(goal, today)}
      </Text>
      {goal.held.length > 0 ? (
        <Text numeric tone="muted" variant="small">
          {heldText(goal.held, accounts)}
        </Text>
      ) : null}
      {archived ? null : (
        <Text numeric tone={late ? "destructive" : "default"}>
          {text}
        </Text>
      )}
      <View style={styles.actions}>
        {archived ? null : (
          <Button
            onPress={() =>
              router.push({ params: { to: id }, pathname: "/transfer" })
            }
            variant="secondary"
          >
            Add money
          </Button>
        )}
        {archived ? (
          <Button
            loading={pending}
            onPress={() => run(() => setArchived({ archived: false, id }))}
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
            onPress={() =>
              router.push({ params: { from: id }, pathname: "/transfer" })
            }
            variant="secondary"
          >
            Take out
          </Button>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.small,
    marginTop: theme.spacing.small,
  },
  card: { gap: theme.spacing.small },
}));
