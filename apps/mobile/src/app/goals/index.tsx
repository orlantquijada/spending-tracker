import { router, Stack } from "expo-router";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { ProgressRow } from "@/components/progress-row";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { List } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { goalState, openGoals, targetText } from "@/shared/goals";

const add = () => router.push("/goals/new");

export default function GoalsScreen() {
  const { theme } = useUnistyles();
  const today = useToday();
  const accounts = useAccounts();
  const goals = openGoals(accounts ?? []);
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton icon="add" label="Add goal" onPress={add} />
          ),
        }}
      />
      {goals.length > 0 ? (
        <List>
          {goals.map((goal) => {
            const { behind, brief, share } = goalState(goal, today);
            return (
              <ProgressRow
                badge={<AccountBadge type="goal" />}
                caption={`${formatPeso(goal.balance)} ${targetText(goal, today)}`}
                color={theme.colors.accent}
                key={goal._id}
                late={behind !== undefined}
                name={goal.name}
                onPress={() =>
                  router.push({
                    params: { id: goal._id },
                    pathname: "/accounts/[id]",
                  })
                }
                share={share}
                text={brief}
              />
            );
          })}
        </List>
      ) : null}
      {accounts && goals.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.center} tone="muted" variant="small">
            Set aside money for something, and see how close you are.
          </Text>
          <Button onPress={add}>Add goal</Button>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  center: { textAlign: "center" },
  empty: {
    alignItems: "center",
    gap: theme.spacing.medium,
    paddingVertical: theme.spacing.large,
  },
}));
