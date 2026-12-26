import { BottomSheet, RNHostView } from "@expo/ui";
import type { ReactNode } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { Heading } from "./text";

/** Android's own bottom sheet, sized to its content. */
export function Sheet({
  children,
  onOpenChange,
  open,
  title,
}: {
  children: ReactNode;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}) {
  const { theme } = useUnistyles();
  const { height } = useWindowDimensions();
  return (
    <BottomSheet
      containerColor={theme.colors.popover}
      contentPadding={0}
      isPresented={open}
      onDismiss={() => onOpenChange(false)}
      showDragIndicator={false}
      snapPoints={[]}
    >
      <RNHostView matchContents={{ vertical: true }}>
        <View accessibilityViewIsModal>
          <View style={styles.header}>
            <Heading variant="dialogTitle">{title}</Heading>
          </View>
          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            style={{ maxHeight: height * 0.65 }}
          >
            {children}
          </ScrollView>
        </View>
      </RNHostView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  body: {
    gap: theme.spacing.medium,
    paddingBottom: theme.spacing.medium,
    paddingHorizontal: theme.spacing.medium,
  },
  header: { padding: theme.spacing.medium, paddingTop: theme.spacing.large },
}));
