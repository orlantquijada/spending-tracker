import { useAuth } from "@clerk/expo";
import { Stack } from "expo-router";
import { Providers } from "@/components/providers";

function RootStack() {
  const { isLoaded, isSignedIn, sessionId } = useAuth({
    treatPendingAsSignedOut: false,
  });

  if (!isLoaded) {
    return null;
  }

  return (
    // The key drops the last person's screens when the session changes.
    <Stack
      key={sessionId ?? "signed-out"}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Protected guard={!!isSignedIn}>
        <Stack.Screen name="index" />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <Providers>
      <RootStack />
    </Providers>
  );
}
