import { AuthView } from "@clerk/expo/native-components";
import { useState } from "react";
import { Button, Modal, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Heading } from "@/components/ui/text";

export default function SignInScreen() {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  return (
    <View style={styles.container}>
      <Heading variant="title">Spending Tracker</Heading>
      <Button onPress={() => setIsAuthOpen(true)} title="Sign in" />
      <Modal
        animationType="slide"
        onRequestClose={() => setIsAuthOpen(false)}
        visible={isAuthOpen}
      >
        <AuthView onDismiss={() => setIsAuthOpen(false)} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    alignItems: "center",
    backgroundColor: theme.colors.background,
    flex: 1,
    gap: theme.spacing.large,
    justifyContent: "center",
    padding: theme.spacing.large,
  },
}));
