import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { useToday } from "./use-today";

export type Account = FunctionReturnType<typeof api.accounts.list>[number];

/** Every account, including archived ones. Undefined while loading. */
export const useAccounts = () =>
  useQuery(api.accounts.list, { today: useToday() });
