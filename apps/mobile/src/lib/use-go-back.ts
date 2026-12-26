import { router, useNavigation } from "expo-router";

/** Goes back. Does nothing once the person has left, so a slow save can't close
 * the screen they went to. */
export function useGoBack() {
  const navigation = useNavigation();
  return () => {
    if (navigation.isFocused()) {
      router.back();
    }
  };
}
