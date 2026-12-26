import { router, Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { Screen } from "@/components/screen";
import { IconButton } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { loanState, loansIn, loanTitle, peopleIn } from "@/shared/loans";

/** Every loan with one person, and what they come to together. */
export default function PersonScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const today = useToday();
  const accounts = useAccounts() ?? [];
  const person = peopleIn(loansIn(accounts), today).find(
    (each) => each.name === name
  );
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="add"
              label="Add a loan"
              onPress={() =>
                router.push({
                  params: { person: name },
                  pathname: "/loans/new",
                })
              }
            />
          ),
          title: name,
        }}
      />
      {person ? (
        <>
          <View style={styles.panel}>
            <Text tone="muted" variant="label">
              {person.settled ? "Settled" : person.way}
            </Text>
            <Text numeric variant="title">
              {formatPeso(Math.abs(person.total))}
            </Text>
          </View>
          <List>
            {person.loans.map((loan) => {
              const { late, owed, text } = loanState(loan, today);
              return (
                <Row
                  key={loan._id}
                  onPress={() =>
                    router.push({
                      params: { id: loan._id },
                      pathname: "/loans/[id]",
                    })
                  }
                >
                  <AccountBadge type="loan" />
                  <RowText
                    detail={text}
                    late={late}
                    title={loanTitle(loan, today)}
                  />
                  <View style={styles.end}>
                    <Text numeric>{formatPeso(owed)}</Text>
                    {owed === 0 ? null : (
                      <Text tone="muted" variant="caption">
                        {loan.direction === "lent" ? "Owes you" : "You owe"}
                      </Text>
                    )}
                  </View>
                </Row>
              );
            })}
          </List>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  end: { alignItems: "flex-end" },
  panel: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
}));
