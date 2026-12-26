import { budgetState } from "./budgets";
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

export interface BudgetTodo<Id = string> extends Shared {
  amount: number;
  budgetId: Id;
  color: number;
  icon?: string;
  name: string;
  spent: number;
  type: "budget";
}

/** A goal that's behind. Its date is when that money was due. */
export interface GoalTodo<Id = string> extends Shared {
  accountId: Id;
  accountType: "goal";
  name: string;
  /** What to add to catch up. */
  short: number;
  type: "goal";
}

/** A recurring item that asks first. */
export interface BillTodo extends Shared {
  /** Missing when it varies. */
  amount?: number;
  color: number;
  icon?: string;
  name: string;
  recurringId: string;
  type: "bill";
}

/** A loan with a payment due. */
export interface LoanTodo<Id = string> extends Shared {
  accountId: Id;
  accountType: "loan";
  /** Everything that's late, or else the next payment. */
  amount: number;
  lent: boolean;
  /** The person's. */
  name: string;
  type: "loan";
}

/** An account that can't cover its next bills. */
export interface LowTodo<Id = string> extends Shared {
  accountId: Id;
  accountType: string;
  name: string;
  /** What to add so it can. */
  short: number;
  type: "low";
}

export type Todo<AccountId = string, BudgetId = string> =
  | BillTodo
  | BudgetTodo<BudgetId>
  | CardTodo<AccountId>
  | GoalTodo<AccountId>
  | LoanTodo<AccountId>
  | LowTodo<AccountId>;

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
    case "bill":
      return {
        amount: row.amount,
        detail: dueText(row.date, today),
        late: row.date < today,
        title: row.name,
      };
    case "loan":
      return {
        amount: row.amount,
        detail: dueText(row.date, today),
        late: row.date < today,
        title: `${row.lent ? "Collect from" : "Pay"} ${row.name}`,
      };
    case "low":
      return {
        amount: row.short,
        detail: `Too low for what's due ${row.date === today ? "today" : formatDate(row.date, today)}`,
        late: false,
        title: row.name,
      };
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
    case "budget": {
      const { over, text } = budgetState(row);
      return {
        detail: `${text}${over ? "" : " of"} ${formatPeso(row.amount)}. Ends ${formatDate(row.date, today)}`,
        late: over,
        title: row.name,
      };
    }
    case "goal":
      return {
        amount: row.short,
        detail: `Behind since ${formatDate(row.date, today)}`,
        late: true,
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
