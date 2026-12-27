import { useClerk, useUser } from "@clerk/expo";
import { File, Paths } from "expo-file-system";
import { router } from "expo-router";
import { shareAsync } from "expo-sharing";
import {
  checkForUpdateAsync,
  fetchUpdateAsync,
  reloadAsync,
  useUpdates,
} from "expo-updates";
import { useState } from "react";
import { ActivityIndicator } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { AccentPicker } from "@/components/accent-picker";
import { Screen } from "@/components/screen";
import { ThemePicker } from "@/components/theme-picker";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { convex } from "@/lib/convex";
import { useWaiting } from "@/lib/use-offline";
import { useSubmit } from "@/lib/use-submit";
import { exportCsv } from "@/shared/csv";
import { signOutText } from "@/shared/outbox";

async function share({ name, text }: { name: string; text: string }) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await shareAsync(file.uri, { mimeType: "text/csv" });
}

async function downloadUpdate() {
  const { isAvailable, isRollBackToEmbedded } = await checkForUpdateAsync();
  if (isAvailable || isRollBackToEmbedded) {
    await fetchUpdateAsync();
  }
}

/** Android only: the web app is up to date each time it loads. */
function UpdateRow() {
  const { theme } = useUnistyles();
  // Restarting into a downloaded update needs no internet.
  const { pending, run } = useSubmit({ worksOffline: true });
  const {
    checkError,
    isUpdateAvailable,
    isUpdatePending,
    lastCheckForUpdateTimeSinceRestart: checked,
  } = useUpdates();
  const latest = checked && !checkError && !isUpdateAvailable;
  return (
    <Row
      onPress={() =>
        isUpdatePending
          ? run(reloadAsync, "Couldn't restart. Close the app and open it.")
          : run(downloadUpdate, "Couldn't check for updates. Try again.")
      }
    >
      <Icon name={isUpdatePending ? "restart_alt" : "system_update"} />
      {isUpdatePending ? (
        <RowText detail="A new version is ready" title="Restart to update" />
      ) : (
        <RowText
          detail={latest ? "You have the latest version" : undefined}
          title="Check for updates"
        />
      )}
      {pending ? (
        <ActivityIndicator color={theme.colors.mutedForeground} />
      ) : null}
    </Row>
  );
}

export default function SettingsScreen() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { theme } = useUnistyles();
  const { run: leave } = useSubmit();
  const { pending, run } = useSubmit();
  const waiting = useWaiting().length;
  const [leaving, setLeaving] = useState(false);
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
      <ThemePicker />
      <AccentPicker />
      <List>
        <UpdateRow />
        <Row onPress={() => setLeaving(true)}>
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
      <Dialog
        actionLabel="Sign out"
        description={signOutText(waiting)}
        onConfirm={() =>
          leave(async () => {
            convex.forget();
            await signOut();
          }, "Couldn't sign out. Try again.")
        }
        onOpenChange={setLeaving}
        open={leaving}
        title="Sign out?"
      />
    </Screen>
  );
}
