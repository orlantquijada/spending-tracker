import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { CircleAlert, CloudOff } from "lucide-react";
import { List, PlainRow, Row, RowText } from "@/components/ui/list";
import { useOffline, useWaiting } from "@/lib/use-offline";
import { offlineNotice } from "@/shared/outbox";
import { colors } from "@/styles/tokens.stylex";

/** Says there's no connection, or that an entry couldn't be saved. */
export function OfflineNotice() {
  const navigate = useNavigate();
  const waiting = useWaiting();
  const notice = offlineNotice(useOffline(), waiting);
  if (!notice) {
    return null;
  }
  const Icon = notice.late ? CircleAlert : CloudOff;
  const content = (
    <>
      <Icon
        aria-hidden
        size={20}
        {...stylex.props(styles.icon, notice.late && styles.late)}
      />
      <RowText {...notice} wrap />
    </>
  );
  return (
    <List>
      {waiting.length > 0 ? (
        <Row onClick={() => navigate({ to: "/transactions" })}>{content}</Row>
      ) : (
        <PlainRow>{content}</PlainRow>
      )}
    </List>
  );
}

const styles = stylex.create({
  icon: { color: colors.mutedForeground, flexShrink: 0 },
  late: { color: colors.destructive },
});
