import { useMutation } from "convex/react";
import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { api } from "@/convex/_generated/api";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { goalState, targetText } from "@/shared/goals";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Text } from "./ui/text";

/** What's saved toward a goal, and the ways to move money in and out. */
export function GoalCard({
  goal,
}: {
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
    <View style={styles.card}>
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
        {balance === 0 ? (
          <Button
            loading={pending}
            onPress={() => run(() => setArchived({ archived: !archived, id }))}
            variant="secondary"
          >
            {archived ? "Restore goal" : "Archive"}
          </Button>
        ) : (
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
  card: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: theme.spacing.small,
    padding: theme.spacing.medium,
  },
}));
