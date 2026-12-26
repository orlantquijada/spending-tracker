import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { withWords } from "@/shared/todo";
import { useToday } from "./use-today";

/** What waits in To do. Undefined while loading. */
export function useTodos() {
  const today = useToday();
  const rows = useQuery(api.todo.list, { today });
  return rows && withWords(rows, today);
}
