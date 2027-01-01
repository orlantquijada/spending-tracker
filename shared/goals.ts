import type { Id } from "../convex/_generated/dataModel";
import type { AccountType } from "./accounts";
import { openEveryday } from "./accounts";
import { dayBefore, monthsSince, nextRepeat } from "./dates";
import { formatDate, formatPeso, parsePeso, toTyped } from "./format";

// How saving goals are doing, and the goal form's draft. A goal is an account,
// so its balance is what's saved. The money itself stays in a real account, set
// aside.

/** Where an even pace starts: the day the target or end date was last set, and
 * what was saved by then. */
interface Plan {
  date: string;
  saved: number;
}

interface Goal {
  balance: number;
  endDate?: string;
  plan?: Plan;
  target: number;
}

/** How a goal is doing. With an end date, what's left is split evenly over the
 * months until then. It's `behind` when a month ends without its part, so a new
 * goal never starts behind. */
export function goalState(goal: Goal, today: string) {
  const { balance, target } = goal;
  const done = balance >= target;
  const pace = done ? undefined : paceOf(goal, today);
  const behind = pace && pace.short > 0 ? pace : undefined;
  const brief = briefText(target - balance, behind?.short);
  return {
    /** What to add to catch up, and since when. */
    behind,
    /** For a list. */
    brief,
    /** What to add by the end of this month of the plan. */
    next: pace?.next ?? 0,
    /** How much of it is saved, from 0 to 1. */
    share: Math.min(1, Math.max(0, balance / target)),
    text: pace && !behind ? nextText(pace, today) : brief,
  };
}

function briefText(left: number, short?: number) {
  if (left <= 0) {
    return "Reached";
  }
  return short ? `${formatPeso(short)} behind` : `${formatPeso(left)} to go`;
}

const nextText = ({ next, to }: { next: number; to: string }, today: string) =>
  next > 0 ? `Add ${formatPeso(next)} by ${formatDate(to, today)}` : "On track";

function paceOf({ balance, endDate, plan, target }: Goal, today: string) {
  if (!(endDate && plan)) {
    return;
  }
  const { date } = plan;
  const months = Math.max(1, monthsSince(date, dayBefore(endDate)) + 1);
  // How many ended. The last one ends on the end date.
  const passed =
    today > endDate
      ? months
      : Math.min(months - 1, Math.max(0, monthsSince(date, today)));
  const coming = Math.min(months, passed + 1);
  const endOf = (month: number) =>
    month === months
      ? endDate
      : dayBefore(nextRepeat(date, { count: month, unit: "month" }, date));
  const start = Math.min(plan.saved, target);
  const lacking = (month: number) =>
    start + Math.ceil(((target - start) * month) / months) - balance;
  let missed = 1;
  while (missed < passed && lacking(missed) <= 0) {
    missed += 1;
  }
  return {
    /** What to add by `to`. */
    next: lacking(coming),
    /** What the months that ended still lack. */
    short: passed > 0 ? lacking(passed) : 0,
    /** The end of the first month that lacks its part. */
    since: endOf(missed),
    to: endOf(coming),
  };
}

/** Home's one line about all the goals. */
export function goalsText(goals: Goal[], today: string) {
  if (goals.length === 0) {
    return { late: false, text: "Save up for something" };
  }
  const behind = goals.filter((goal) => goalState(goal, today).behind).length;
  const sum = (of: (goal: Goal) => number) =>
    formatPeso(goals.reduce((all, goal) => all + of(goal), 0));
  return behind > 0
    ? { late: true, text: `${behind} behind` }
    : {
        late: false,
        text: `${sum(({ balance }) => balance)} of ${sum(({ target }) => target)} saved`,
      };
}

/** The goals among someone's open accounts. */
export const openGoals = <T extends { archived: boolean; type: AccountType }>(
  accounts: T[]
) =>
  accounts.filter(
    (account): account is Extract<T, { type: "goal" }> =>
      account.type === "goal" && !account.archived
  );

/** What a goal has in each account, from its rows. It keeps those at ₱0. */
export function heldIn<A>(rows: { amount: number; otherAccountId?: A }[]) {
  const held = new Map<A, number>();
  for (const { amount, otherAccountId: id } of rows) {
    if (id !== undefined) {
      held.set(id, (held.get(id) ?? 0) + amount);
    }
  }
  return held;
}

/** Where a goal's money is: "₱15,000 in BPI, ₱5,000 in Cash". */
export const heldText = (
  held: { accountId: string; amount: number }[],
  accounts: { _id: string; name: string }[]
) =>
  held
    .map(({ accountId, amount }) => {
      const name = accounts.find(({ _id }) => _id === accountId)?.name;
      return `${formatPeso(amount)} in ${name ?? "an account"}`;
    })
    .join(", ");

/** What an account's goals leave to spend. */
export const setAsideText = ({
  balance,
  setAside,
}: {
  balance: number;
  setAside: number;
}) =>
  balance < setAside
    ? `${formatPeso(setAside)} set aside for goals, more than what's here`
    : `${formatPeso(setAside)} set aside for goals, ${formatPeso(balance - setAside)} left to spend`;

/** "of ₱50,000 by Dec 31". */
export const targetText = (
  { endDate, target }: { endDate?: string; target: number },
  today: string
) =>
  `of ${formatPeso(target)}${endDate ? ` by ${formatDate(endDate, today)}` : ""}`;

export const ENDS = [
  { label: "None", value: "none" },
  { label: "By a date", value: "date" },
] as const;

/** The end date to start from. */
export const inAYear = (today: string) =>
  nextRepeat(today, { count: 12, unit: "month" }, today);

/** What the goal form holds while someone types. */
export interface GoalDraft {
  endDate?: string;
  /** Only on a new goal, the account that holds `saved`. */
  from?: Id<"accounts">;
  name: string;
  /** Only on a new goal, what it starts with. */
  saved?: string;
  target: string;
}

export const EMPTY_GOAL: GoalDraft = { name: "", target: "" };

/** A goal as its form would show it. */
export const toGoalDraft = ({
  endDate,
  name,
  target,
}: {
  endDate?: string;
  name: string;
  target: number;
}): GoalDraft => ({ endDate, name, target: toTyped(target) });

/** What's typed as already saved: ₱0 when it's empty, or undefined when it isn't
 * an amount. */
export function readSaved({ saved }: GoalDraft) {
  const amount = parsePeso(saved || "0");
  return amount !== undefined && amount >= 0 ? amount : undefined;
}

/** What the draft would save, or undefined while something is missing. Money
 * already saved needs the account that holds it. */
export function readGoal(draft: GoalDraft) {
  const { endDate, from, name } = draft;
  const target = parsePeso(draft.target);
  const amount = readSaved(draft);
  if (
    !(name.trim() && target && target > 0) ||
    amount === undefined ||
    (amount > 0 && !from)
  ) {
    return;
  }
  return {
    endDate,
    name: name.trim(),
    saved: amount > 0 && from ? { amount, from } : undefined,
    target,
  };
}

/** The accounts that can hold a goal's money. A card can't. */
export const savingsAccounts = <
  T extends { archived: boolean; type: AccountType },
>(
  accounts: T[]
) => openEveryday(accounts).filter(({ type }) => type !== "credit");

/** What reaching a draft in time takes, from today. Nothing until its target or
 * end date changes, because a new name keeps the pace. */
export function paceText(
  draft: GoalDraft,
  initial: GoalDraft,
  saved: number,
  today: string
) {
  const goal = readGoal({ ...draft, name: "Goal", saved: "" });
  const before = readGoal(initial);
  if (
    !goal ||
    (goal.target === before?.target && goal.endDate === before.endDate)
  ) {
    return;
  }
  const plan = { date: today, saved };
  const pace = paceOf({ ...goal, balance: saved, plan }, today);
  if (!pace || pace.next <= 0) {
    return;
  }
  return pace.to === goal.endDate
    ? `Add ${formatPeso(pace.next)} by ${formatDate(pace.to, today)}.`
    : `Add ${formatPeso(pace.next)} a month to reach it in time.`;
}
