import { useAuth } from "@clerk/expo";
import { useConvexAuth } from "convex/react";
import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { Providers } from "@/components/providers";
import { convex } from "@/lib/convex";
import { useStarter } from "@/shared/use-starter";

const TITLES = {
  "accounts/new": "New account",
  "accounts/[id]/index": "Account",
  "accounts/[id]/edit": "Edit account",
  "budgets/index": "Budgets",
  "budgets/new": "New budget",
  "budgets/[id]/index": "Budget",
  "budgets/[id]/edit": "Edit budget",
  "goals/index": "Saving goals",
  "goals/new": "New goal",
  "loans/index": "Loans",
  "loans/new": "New loan",
  "loans/person": "Loans",
  "loans/[id]/index": "Loan",
  "loans/[id]/edit": "Edit loan",
  "loans/[id]/pay": "Record a payment",
  "recurring/index": "Recurring items",
  "recurring/new": "New recurring item",
  "recurring/[id]/index": "Recurring item",
  "recurring/[id]/edit": "Edit recurring item",
  "settings/index": "Settings",
  "settings/categories/index": "Categories",
  "settings/categories/new": "New category",
  "settings/categories/[id]": "Category",
};

function RootStack() {
  const { theme } = useUnistyles();
  const { isLoaded, isSignedIn, sessionId, userId } = useAuth({
    treatPendingAsSignedOut: false,
  });
  const { isAuthenticated, isLoading } = useConvexAuth();

  if (!isLoaded) {
    return null;
  }
  // Signed-in screens wait for Convex, unless this phone has saved copies to
  // show meanwhile. That's all there is without internet.
  const canShow = isAuthenticated || (isLoading && convex.hasCopy(userId));
  if (isSignedIn && !canShow) {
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
          {Object.entries(TITLES).map(([name, title]) => (
            <Stack.Screen key={name} name={name} options={{ title }} />
          ))}
          <Stack.Screen
            name="entry"
            options={{ animation: "fade_from_bottom", headerShown: false }}
          />
          <Stack.Screen
            name="transfer"
            options={{ animation: "fade_from_bottom", headerShown: false }}
          />
          <Stack.Screen
            name="transactions/[id]"
            options={{
              animation: "fade_from_bottom",
              headerShown: false,
              title: "Transaction",
            }}
          />
          <Stack.Screen
            name="recurring/[id]/pay"
            options={{ animation: "fade_from_bottom", headerShown: false }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!isSignedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

function Starter() {
  useStarter();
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
