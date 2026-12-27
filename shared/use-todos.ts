import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { withWords } from "./todo";

/** What waits in To do. Undefined while loading. */
export function useTodos(today: string) {
  const rows = useQuery(api.todo.list, { today });
  return rows && withWords(rows, today);
}
