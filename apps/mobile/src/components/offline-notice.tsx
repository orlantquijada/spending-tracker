import { router } from "expo-router";
import { useUnistyles } from "react-native-unistyles";
import { useOffline, useWaiting } from "@/lib/use-offline";
import { offlineNotice } from "@/shared/outbox";
import { Icon } from "./ui/icon";
import { List, PlainRow, Row, RowText } from "./ui/list";

/** Says there's no connection, or that an entry couldn't be saved. */
export function OfflineNotice() {
  const { theme } = useUnistyles();
  const waiting = useWaiting();
  const notice = offlineNotice(useOffline(), waiting);
  if (!notice) {
    return null;
  }
  const { late } = notice;
  const content = (
    <>
      <Icon
        color={late ? theme.colors.destructive : theme.colors.mutedForeground}
        name={late ? "error" : "cloud_off"}
      />
      <RowText {...notice} wrap />
    </>
  );
  return (
    <List>
      {waiting.length > 0 ? (
        <Row onPress={() => router.navigate("/transactions")}>{content}</Row>
      ) : (
        <PlainRow>{content}</PlainRow>
      )}
    </List>
  );
}
