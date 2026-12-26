import { AppState } from "react-native";
import { useToday as useSharedToday } from "@/shared/use-today";

const onActive = (refresh: () => void) => {
  const subscription = AppState.addEventListener("change", (state) => {
    if (state === "active") {
      refresh();
    }
  });
  return () => subscription.remove();
};

export const useToday = () => useSharedToday(onActive);
