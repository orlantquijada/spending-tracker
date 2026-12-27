import {
  useOffline as useSharedOffline,
  useWaiting as useSharedWaiting,
} from "@/shared/use-offline";
import { convex } from "./convex";

export const useOffline = () => useSharedOffline(convex);
export const useWaiting = () => useSharedWaiting(convex);
