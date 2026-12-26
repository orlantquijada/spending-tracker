import { useClerk } from "@clerk/expo";
import { useConvexAuth, useQuery } from "convex/react";
import { Button, Text } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { PlaceholderScreen } from "@/components/placeholder-screen";
import { api } from "@/convex/_generated/api";

export default function HomeScreen() {
  const { signOut } = useClerk();
  const { isAuthenticated } = useConvexAuth();
  const connected = useQuery(api.session.check, isAuthenticated ? {} : "skip");
  return (
    <PlaceholderScreen title="Spending Tracker">
      <Text style={styles.text}>{connected ? "Connected" : "Connecting…"}</Text>
      <Button onPress={() => signOut()} title="Sign out" />
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create((theme) => ({
  text: { color: theme.colors.mutedForeground },
}));
