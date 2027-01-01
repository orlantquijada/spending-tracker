import {
  checkForUpdateAsync,
  fetchUpdateAsync,
  reloadAsync,
  useUpdates,
} from "expo-updates";
import { ActivityIndicator, AppState } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import { useSubmit } from "@/lib/use-submit";
import { Icon } from "./ui/icon";
import { List, Row, RowText } from "./ui/list";

async function downloadUpdate() {
  const { isAvailable, isRollBackToEmbedded } = await checkForUpdateAsync();
  if (isAvailable || isRollBackToEmbedded) {
    await fetchUpdateAsync();
  }
}

// By itself, the app looks for updates only when it starts, and Android can keep
// it running for days.
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    // It tries again the next time, and Settings shows why it failed.
    downloadUpdate().catch(() => undefined);
  }
});

/** Android only: the web app is up to date each time it loads. */
export function UpdateRow() {
  const { theme } = useUnistyles();
  const {
    checkError,
    isUpdateAvailable,
    isUpdatePending,
    lastCheckForUpdateTimeSinceRestart: checked,
  } = useUpdates();
  // A new version starts without the saved screens, so a restart needs internet.
  const { pending, run } = useSubmit({ worksOffline: !isUpdatePending });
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

/** Offers the restart once a new version is ready. */
export function UpdateNotice() {
  const { isUpdatePending } = useUpdates();
  return isUpdatePending ? (
    <List>
      <UpdateRow />
    </List>
  ) : null;
}
