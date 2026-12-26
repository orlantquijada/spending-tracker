import { useClerk, useUser } from "@clerk/expo";
import { useConvex } from "convex/react";
import { File, Paths } from "expo-file-system";
import { router } from "expo-router";
import { shareAsync } from "expo-sharing";
import { ActivityIndicator, Alert } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { Screen } from "@/components/screen";
import { Icon } from "@/components/ui/icon";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { useSubmit } from "@/lib/use-submit";
import { exportCsv } from "@/shared/csv";

async function share({ name, text }: { name: string; text: string }) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(text);
  await shareAsync(file.uri, { mimeType: "text/csv" });
}

export default function SettingsScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const convex = useConvex();
  const { theme } = useUnistyles();
  const { pending, run } = useSubmit();
  return (
    <Screen>
      <List>
        <Row onPress={() => router.push("/settings/categories")}>
          <Icon name="category" />
          <RowText title="Categories" />
          <Icon name="chevron_right" />
        </Row>
        <Row onPress={() => router.push("/recurring")}>
          <Icon name="repeat" />
          <RowText title="Recurring items" />
          <Icon name="chevron_right" />
        </Row>
        <Row
          onPress={() =>
            run(
              async () => share(await exportCsv(convex)),
              "Couldn't export. Try again."
            )
          }
        >
          <Icon name="file_save" />
          <RowText
            detail="Every transaction, as a spreadsheet"
            title="Export to CSV"
          />
          {pending ? (
            <ActivityIndicator color={theme.colors.mutedForeground} />
          ) : null}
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
