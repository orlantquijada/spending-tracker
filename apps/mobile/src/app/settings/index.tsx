import { useClerk, useUser } from "@clerk/expo";
import { router } from "expo-router";
import { Alert } from "react-native";
import { Screen } from "@/components/screen";
import { Icon } from "@/components/ui/icon";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";

export default function SettingsScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();
  return (
    <Screen>
      <List>
        <Row onPress={() => router.push("/settings/categories")}>
          <Icon name="category" />
          <RowText title="Categories" />
          <Icon name="chevron_right" />
        </Row>
      </List>
      <List>
        <Row
          onPress={() =>
            Alert.alert(
              "Sign out?",
              "Your data stays saved. Sign in again to see it.",
              [
                { style: "cancel", text: "Cancel" },
                { onPress: () => signOut(), text: "Sign out" },
              ]
            )
          }
        >
          <Icon name="logout" />
          <RowText
            detail={user?.primaryEmailAddress?.emailAddress}
            title="Sign out"
          />
        </Row>
      </List>
      <Text tone="muted" variant="small">
        Amounts are in pesos, and days follow Manila time.
      </Text>
    </Screen>
  );
}
