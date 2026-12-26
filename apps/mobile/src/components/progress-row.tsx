import type { ReactNode } from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { Row, RowText } from "./ui/list";
import { Progress } from "./ui/progress";
import { Text } from "./ui/text";

/** A budget or goal in a list: how it's doing, and how much of it is used or
 * saved. */
export function ProgressRow({
  badge,
  caption,
  color,
  late,
  name,
  onPress,
  share,
  text,
}: {
  badge: ReactNode;
  caption: string;
  color: string;
  /** Turns the text red. */
  late: boolean;
  name: string;
  onPress: () => void;
  share: number;
  text: string;
}) {
  const { theme } = useUnistyles();
  return (
    <Row onPress={onPress}>
      {badge}
      <View style={styles.middle}>
        <View style={styles.line}>
          <RowText title={name} />
          <Text numeric tone={late ? "destructive" : "default"}>
            {text}
          </Text>
        </View>
        <View style={styles.line}>
          <Progress
            color={late ? theme.colors.destructive : color}
            share={share}
          />
        </View>
        <Text numeric tone="muted" variant="caption">
          {caption}
        </Text>
      </View>
    </Row>
  );
}

const styles = StyleSheet.create({
  line: { alignItems: "center", flexDirection: "row", gap: 12 },
  middle: { flex: 1, gap: 6 },
});
