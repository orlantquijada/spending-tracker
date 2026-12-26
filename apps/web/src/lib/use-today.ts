import { useToday as useSharedToday } from "@/shared/use-today";

const onVisible = (refresh: () => void) => {
  document.addEventListener("visibilitychange", refresh);
  return () => document.removeEventListener("visibilitychange", refresh);
};

export const useToday = () => useSharedToday(onVisible);
