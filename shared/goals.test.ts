import { expect, test } from "bun:test";
import type { GoalDraft } from "./goals";
import { EMPTY_GOAL, goalState, paceText, readGoal } from "./goals";

test("a goal is behind once a month ends without its part", () => {
  // Five months from the 31st, at ₱2,000 each. The first ends on Feb 27.
  const goal = {
    endDate: "2027-06-30",
    plan: { date: "2027-01-31", saved: 0 },
    target: 1_000_000,
  };
  const at = (today: string, balance: number, patch = {}) => {
    const state = goalState({ ...goal, balance, ...patch }, today);
    return [state.text, state.behind?.since];
  };
  expect([
    at("2027-02-27", 0),
    at("2027-02-28", 0),
    at("2027-02-28", 200_000),
    // It's behind from the first month that lacks its part.
    at("2027-04-30", 200_000),
    at("2027-03-30", 400_000),
    at("2027-06-30", 800_000),
    at("2027-07-01", 800_000),
    at("2027-07-01", 1_000_000),
    at("2027-07-01", 0, { endDate: undefined }),
    // What was saved before the plan isn't asked for again.
    at("2027-05-01", 500_000, { plan: { date: "2027-04-01", saved: 400_000 } }),
  ]).toEqual([
    ["Add ₱2,000 by Feb 27", undefined],
    ["₱2,000 behind", "2027-02-27"],
    ["Add ₱2,000 by Mar 30", undefined],
    ["₱4,000 behind", "2027-03-30"],
    ["On track", undefined],
    ["Add ₱2,000 by Jun 30", undefined],
    ["₱2,000 behind", "2027-06-30"],
    ["Reached", undefined],
    ["₱10,000 to go", undefined],
    ["₱1,000 behind", "2027-04-30"],
  ]);
});

test("a plan for a year has twelve parts, and rounds up", () => {
  const year = { endDate: "2027-12-27", name: "Trip", target: "10000" };
  const text = (draft: typeof year, initial: GoalDraft) =>
    paceText(draft, initial, 0, "2026-12-27");
  expect([
    text(year, EMPTY_GOAL),
    text({ ...year, endDate: "2027-01-10" }, year),
    // A new name keeps the plan it has.
    text({ ...year, name: "Japan" }, year),
  ]).toEqual([
    "Add ₱833.34 a month to reach it in time.",
    "Add ₱10,000 by Jan 10, 2027.",
    undefined,
  ]);
});

test("a new goal never drops what was typed as already saved", () => {
  const saves = (saved: string) =>
    readGoal({ name: "Trip", saved, target: "10000" }) !== undefined;
  // Without an account, only a goal with nothing saved can be added.
  expect([saves(""), saves("0"), saves("500"), saves("5o0")]).toEqual([
    true,
    true,
    false,
    false,
  ]);
});
