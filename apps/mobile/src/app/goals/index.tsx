import { router, Stack } from "expo-router";
import { useUnistyles } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { EmptyList } from "@/components/empty-list";
import { ProgressRow } from "@/components/progress-row";
import { Screen } from "@/components/screen";
import { IconButton } from "@/components/ui/icon-button";
import { List } from "@/components/ui/list";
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
        <EmptyList action="Add goal" onPress={add}>
          Set aside money for something, and see how close you are.
        </EmptyList>
      ) : null}
    </Screen>
  );
}
