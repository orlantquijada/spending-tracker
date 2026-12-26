import { useAuth } from "@clerk/expo";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { Providers } from "@/components/providers";
import { api } from "@/convex/_generated/api";

function RootStack() {
  const { theme } = useUnistyles();
  const { isLoaded, isSignedIn, sessionId } = useAuth({
    treatPendingAsSignedOut: false,
  });
  const { isAuthenticated } = useConvexAuth();

  if (!isLoaded) {
    return null;
  }
  // Signed-in screens wait for Convex, so any of them can run queries.
  if (isSignedIn && !isAuthenticated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.colors.mutedForeground} size="large" />
      </View>
    );
  }

  return (
    <>
      {isSignedIn ? <Starter /> : null}
      {/* The key drops the last person's screens when the session changes. */}
      <Stack
        key={sessionId ?? "signed-out"}
        screenOptions={{
          contentStyle: { backgroundColor: theme.colors.background },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: theme.colors.background },
          headerTintColor: theme.colors.foreground,
          headerTitleStyle: { fontFamily: theme.typography.semibold },
        }}
      >
        <Stack.Protected guard={!!isSignedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="settings/index" options={{ title: "Settings" }} />
          <Stack.Screen
            name="settings/categories/index"
            options={{ title: "Categories" }}
          />
          <Stack.Screen
            name="settings/categories/new"
            options={{ title: "New category" }}
          />
          <Stack.Screen
            name="settings/categories/[id]"
            options={{ title: "Category" }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

/** Gives a new person the starter categories. */
function Starter() {
  const categories = useQuery(api.categories.list);
  const ensureStarter = useMutation(api.categories.ensureStarter);
  const isNew = categories?.length === 0;
  useEffect(() => {
    if (isNew) {
      ensureStarter();
    }
  }, [isNew, ensureStarter]);
  return null;
}

export default function RootLayout() {
  return (
    <Providers>
      <RootStack />
    </Providers>
  );
}

const styles = StyleSheet.create((theme) => ({
  loading: {
    alignItems: "center",
    backgroundColor: theme.colors.background,
    flex: 1,
    justifyContent: "center",
  },
}));
