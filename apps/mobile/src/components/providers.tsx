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
import { useEffect } from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { env } from "@/env";
import { Toaster } from "./ui/toast";

const convex = new ConvexReactClient(env.EXPO_PUBLIC_CONVEX_URL, {
  unsavedChangesWarning: false,
});
preventAutoHideAsync().catch(() => {
  /* The splash may already be hidden during a reload. */
});

export function Providers({ children }: PropsWithChildren) {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Nunito_500Medium,
    Nunito_600SemiBold,
  });
  useEffect(() => {
    if (loaded || error) {
      hideAsync().catch(() => {
        /* The splash may already be hidden during a reload. */
      });
    }
  }, [loaded, error]);
  if (error) {
    throw error;
  }
  if (!loaded) {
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
          {children}
          <Toaster />
        </KeyboardProvider>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
