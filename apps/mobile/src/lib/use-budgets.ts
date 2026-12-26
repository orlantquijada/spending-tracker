import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { useToday } from "./use-today";

export type Budget = FunctionReturnType<typeof api.budgets.list>[number];

/** Every budget in its current period. Undefined while loading. */
export const useBudgets = () =>
  useQuery(api.budgets.list, { today: useToday() });
