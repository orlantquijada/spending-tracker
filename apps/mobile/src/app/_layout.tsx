import { useAuth } from "@clerk/expo";
import { useConvexAuth } from "convex/react";
import { Stack } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { Providers } from "@/components/providers";
import { convex } from "@/lib/convex";
import { useStarter } from "@/shared/use-starter";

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
          <Stack.Screen
            name="accounts/new"
            options={{ title: "New account" }}
          />
          <Stack.Screen
            name="accounts/[id]/index"
            options={{ title: "Account" }}
          />
          <Stack.Screen
            name="accounts/[id]/edit"
            options={{ title: "Edit account" }}
          />
          <Stack.Screen name="budgets/index" options={{ title: "Budgets" }} />
          <Stack.Screen name="budgets/new" options={{ title: "New budget" }} />
          <Stack.Screen
            name="budgets/[id]/index"
            options={{ title: "Budget" }}
          />
          <Stack.Screen
            name="budgets/[id]/edit"
            options={{ title: "Edit budget" }}
          />
          <Stack.Screen
            name="goals/index"
            options={{ title: "Saving goals" }}
          />
          <Stack.Screen name="goals/new" options={{ title: "New goal" }} />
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
          <Stack.Screen name="loans/index" options={{ title: "Loans" }} />
          <Stack.Screen name="loans/new" options={{ title: "New loan" }} />
          <Stack.Screen name="loans/person" options={{ title: "Loans" }} />
          <Stack.Screen name="loans/[id]/index" options={{ title: "Loan" }} />
          <Stack.Screen
            name="loans/[id]/edit"
            options={{ title: "Edit loan" }}
          />
          <Stack.Screen
            name="loans/[id]/pay"
            options={{ title: "Record a payment" }}
          />
          <Stack.Screen
            name="recurring/index"
            options={{ title: "Recurring items" }}
          />
          <Stack.Screen
            name="recurring/new"
            options={{ title: "New recurring item" }}
          />
          <Stack.Screen
            name="recurring/[id]/index"
            options={{ title: "Recurring item" }}
          />
          <Stack.Screen
            name="recurring/[id]/edit"
            options={{ title: "Edit recurring item" }}
          />
          <Stack.Screen
            name="recurring/[id]/pay"
            options={{ animation: "fade_from_bottom", headerShown: false }}
          />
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
