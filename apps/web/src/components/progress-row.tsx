import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { Row, RowText } from "@/components/ui/list";
import { Progress } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { colors } from "@/styles/tokens.stylex";

/** A budget or goal in a list: how it's doing, and how much of it is used or
 * saved. */
export function ProgressRow({
  badge,
  caption,
  color,
  late,
  name,
  onClick,
  share,
  text,
}: {
  badge: ReactNode;
  caption: string;
  color: string;
  /** Turns the text red. */
  late: boolean;
  name: string;
  onClick: () => void;
  share: number;
  text: string;
}) {
  return (
    <Row onClick={onClick}>
      {badge}
      <span {...stylex.props(styles.middle)}>
        <span {...stylex.props(styles.line)}>
          <RowText title={name} />
          <span {...stylex.props(styles.text)}>
            <Text numeric tone={late ? "destructive" : "default"}>
              {text}
            </Text>
          </span>
        </span>
        <Progress color={late ? colors.destructive : color} share={share} />
        <Text numeric tone="muted" variant="caption">
          {caption}
        </Text>
      </span>
    </Row>
  );
}

const styles = stylex.create({
  line: { alignItems: "center", display: "flex", gap: 12 },
  middle: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: 6,
    minWidth: 0,
  },
  text: { flexShrink: 0 },
});
