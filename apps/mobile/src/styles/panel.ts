import { StyleSheet } from "react-native-unistyles";

/** A card that sums something up. */
export const panel = StyleSheet.create((theme) => ({
  base: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
}));
