import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useToday } from "./use-today";

/** Every budget in its current period. Undefined while loading. */
export const useBudgets = () =>
  useQuery(api.budgets.list, { today: useToday() });
