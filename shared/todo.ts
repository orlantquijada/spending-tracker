import { formatDate, formatPeso } from "./format";

// What waits in To do. To add a kind of row: add its type here and what it says
// in `describe`, list it in convex/todo.ts, and open it in each app's to-do.tsx.

interface Shared {
  /** When it's due. */
  date: string;
  /** Unique among all the rows. */
  key: string;
}

export interface CardTodo<Id = string> extends Shared {
  accountId: Id;
  /** No figure yet, so the person has to enter the statement. */
  ask: boolean;
  full: number;
  minimum: number;
  name: string;
  type: "card";
}

export type Todo<Id = string> = CardTodo<Id>;

interface Words {
  amount?: number;
  detail: string;
  late: boolean;
  title: string;
}

export function dueText(date: string, today: string) {
  if (date === today) {
    return "Due today";
  }
  return `${date < today ? "Was due" : "Due"} ${formatDate(date, today)}`;
}

function describe(row: Todo, today: string): Words | undefined {
  switch (row.type) {
    case "card":
      return row.ask
        ? { detail: "Enter your last statement", late: false, title: row.name }
        : {
            amount: row.full,
            detail: [
              dueText(row.date, today),
              row.minimum > 0 && `Minimum ${formatPeso(row.minimum)}`,
            ]
              .filter(Boolean)
              .join(". "),
            late: row.date < today,
            title: row.name,
          };
    default:
      return;
  }
}

/** The rows with their words. An older Android build leaves out kinds it doesn't
 * know, so its count still matches its list. */
export const withWords = <Row extends Todo>(rows: Row[], today: string) =>
  rows.flatMap((row) => {
    const words = describe(row, today);
    return words ? [{ ...row, words }] : [];
  });
