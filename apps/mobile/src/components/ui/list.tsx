import type { ReactNode } from "react";
import { Children, Fragment, useState } from "react";
import { Pressable, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { Icon } from "./icon";
import { Text } from "./text";

/** Rows on one card, with a line between them. */
export function List({ children }: { children: ReactNode }) {
  return (
    <View style={styles.list}>
      {Children.toArray(children).map((child, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: each child keeps its own key.
        <Fragment key={i}>
          {i > 0 ? <View style={styles.line} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

/** A list under a heading. */
export function ListGroup({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <View style={styles.group}>
      <Text variant="label">{title}</Text>
      <List>{children}</List>
    </View>
  );
}

/** A row that does something when tapped. */
export function Row({
  children,
  expanded,
  onPress,
  selected,
}: {
  children: ReactNode;
  /** For a row that opens more under it. */
  expanded?: boolean;
  onPress: () => void;
  /** For a row that picks one of several. */
  selected?: boolean;
}) {
  const { theme } = useUnistyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded, selected }}
      android_ripple={{ color: theme.colors.border }}
      onPress={onPress}
      style={styles.row}
    >
      {children}
    </Pressable>
  );
}

/** A row that only shows something, or holds its own controls. */
export function PlainRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

/** The middle of a row: a title over a detail, cut off when too long. */
export function RowText({
  detail,
  late = false,
  title,
  wrap = false,
}: {
  detail?: ReactNode;
  /** Turns the detail red. */
  late?: boolean;
  title: string;
  /** Gives the title and the detail a second line each, for long ones. */
  wrap?: boolean;
}) {
  return (
    <View style={styles.text}>
      <Text numberOfLines={wrap ? 2 : 1}>{title}</Text>
      {detail ? (
        <Text
          numberOfLines={wrap ? 2 : 1}
          tone={late ? "destructive" : "muted"}
          variant="small"
        >
          {detail}
        </Text>
      ) : null}
    </View>
  );
}

/** Rows that stay folded away until someone opens them. */
export function Folded({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <List>
      <Row expanded={open} onPress={() => setOpen(!open)}>
        <RowText title={title} />
        <Icon name={open ? "expand_less" : "expand_more"} />
      </Row>
      {open ? children : null}
    </List>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
  line: { backgroundColor: theme.colors.border, height: 1 },
  list: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radiusTile,
    overflow: "hidden",
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    minHeight: 60,
    paddingHorizontal: theme.spacing.medium,
    paddingVertical: 10,
  },
  text: { flex: 1 },
}));
