import { AuthView } from "@clerk/expo/native-components";
import { useState } from "react";
import { Button, Modal } from "react-native";
import { PlaceholderScreen } from "@/components/placeholder-screen";

export default function SignInScreen() {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  return (
    <PlaceholderScreen title="Spending Tracker">
      <Button onPress={() => setIsAuthOpen(true)} title="Sign in" />
      <Modal
        animationType="slide"
        onRequestClose={() => setIsAuthOpen(false)}
        visible={isAuthOpen}
      >
        <AuthView onDismiss={() => setIsAuthOpen(false)} />
      </Modal>
    </PlaceholderScreen>
  );
}
