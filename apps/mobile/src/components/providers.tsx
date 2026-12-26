import { ClerkProvider, useAuth } from "@clerk/expo";
import { resourceCache } from "@clerk/expo/resource-cache";
import { tokenCache } from "@clerk/expo/token-cache";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts,
} from "@expo-google-fonts/inter";
import {
  Nunito_500Medium,
  Nunito_600SemiBold,
} from "@expo-google-fonts/nunito";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { hideAsync, preventAutoHideAsync } from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import type { PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { env } from "@/env";
import { Toaster } from "./ui/toast";

const convex = new ConvexReactClient(env.EXPO_PUBLIC_CONVEX_URL, {
  unsavedChangesWarning: false,
});
const ignore = () => {
  /* The splash may already be hidden during a reload. */
};
preventAutoHideAsync().catch(ignore);

export function Providers({ children }: PropsWithChildren) {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Nunito_500Medium,
    Nunito_600SemiBold,
  });
  // A font that fails falls back to the phone's own.
  if (!(loaded || error)) {
    return null;
  }
  return (
    <ClerkProvider
      __experimental_resourceCache={resourceCache}
      publishableKey={env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY}
      tokenCache={tokenCache}
    >
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        <KeyboardProvider>
          <StatusBar style="auto" />
          <View onLayout={() => hideAsync().catch(ignore)} style={styles.app}>
            {children}
            <Toaster />
          </View>
        </KeyboardProvider>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}

const styles = StyleSheet.create({ app: { flex: 1 } });
