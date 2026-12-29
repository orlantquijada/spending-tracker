import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Money is whole centavos. Dates are "YYYY-MM-DD" in Manila time.
// docs/SCHEMA.md explains each table and the rules the server keeps true.

// How often something repeats, counted from its start date.
export const every = v.object({
  count: v.number(),
  unit: v.union(v.literal("day"), v.literal("week"), v.literal("month")),
});

const flow = v.union(v.literal("spending"), v.literal("income"));

const account = {
  archived: v.boolean(),
  // Always the sum of the account's transactions; only convex/ledger.ts writes
  // it. Negative when you owe, as on cards and borrowed loans.
  balance: v.number(),
  // Which of the shared colors. Missing until someone picks one.
  color: v.optional(v.number()),
  // What the last transfer to each account cost. Only a guess for the next one.
  lastFees: v.optional(v.record(v.id("accounts"), v.number())),
  name: v.string(),
  userId: v.string(),
};

const transaction = {
  accountId: v.id("accounts"),
  // What it did to the account: negative is money out.
  amount: v.number(),
  date: v.string(),
  note: v.optional(v.string()),
  // The same for every retry of a save, so a retry finds the first one. Both
  // sides of a transfer share it.
  requestId: v.string(),
  userId: v.string(),
};

export default defineSchema({
  // Anything that holds or owes money.
  accounts: defineTable(
    v.union(
      v.object({
        ...account,
        type: v.union(v.literal("cash"), v.literal("debit")),
      }),
      v.object({
        ...account,
        // Days 1–31; short months use their last day.
        dueDay: v.number(),
        limit: v.number(),
        // The bank's figures for the statement that closed on closedOn. Ignored
        // once a newer one closes.
        statement: v.optional(
          v.object({
            balance: v.optional(v.number()),
            closedOn: v.string(),
            minimum: v.optional(v.number()),
          })
        ),
        statementDay: v.number(),
        type: v.literal("credit"),
      }),
      v.object({
        ...account,
        endDate: v.optional(v.string()),
        // Where its pace starts: when the target or end date was last set, and
        // what was saved by then.
        plan: v.optional(v.object({ date: v.string(), saved: v.number() })),
        target: v.number(),
        type: v.literal("goal"),
      }),
      v.object({
        ...account,
        direction: v.union(v.literal("lent"), v.literal("borrowed")),
        note: v.optional(v.string()),
        person: v.string(),
        // What's due when. Adds up to the first transfer, or is empty when
        // there's no due date.
        schedule: v.array(v.object({ amount: v.number(), date: v.string() })),
        type: v.literal("loan"),
      })
    )
  ).index("by_user", ["userId"]),

  budgets: defineTable({
    amount: v.number(),
    // A category or a sub-category.
    categoryId: v.id("categories"),
    every,
    startDate: v.string(),
    userId: v.string(),
  }).index("by_user", ["userId"]),

  categories: defineTable({
    archived: v.boolean(),
    // Index into the theme's category colors. Only add to the end of that list.
    color: v.number(),
    // Marks the one that transfer fees go to, whatever its name becomes.
    fees: v.optional(v.literal(true)),
    // Name of an icon in our own set.
    icon: v.optional(v.string()),
    kind: flow,
    name: v.string(),
    // Set on sub-categories. Never changes, because transactions store both.
    parentId: v.optional(v.id("categories")),
    userId: v.string(),
  }).index("by_user", ["userId"]),

  // Rules that repeat: subscriptions, salaries, bills, and installments.
  recurring: defineTable({
    accountId: v.id("accounts"),
    // Missing when it varies. Required to post automatically.
    amount: v.optional(v.number()),
    // True posts by itself; false waits in To do.
    auto: v.boolean(),
    categoryId: v.id("categories"),
    every,
    // A set number of payments: how many are left, and how much money. It has
    // ended when unbilled is 0.
    installment: v.optional(
      v.object({ count: v.number(), left: v.number(), unbilled: v.number() })
    ),
    name: v.string(),
    // The oldest date not posted or skipped yet. Missing once it's stopped.
    nextDate: v.optional(v.string()),
    startDate: v.string(),
    subcategoryId: v.optional(v.id("categories")),
    userId: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_auto_next", ["auto", "nextDate"]),

  transactions: defineTable(
    v.union(
      v.object({
        ...transaction,
        // Always a top-level category.
        categoryId: v.id("categories"),
        kind: flow,
        // On interest, the loan it's for. Its account is where it was paid.
        loanId: v.optional(v.id("accounts")),
        // The recurring item that made it, and the date it was due.
        recurring: v.optional(
          v.object({ dueDate: v.string(), id: v.id("recurring") })
        ),
        subcategoryId: v.optional(v.id("categories")),
      }),
      // A transfer is two of these, one per account.
      v.object({
        ...transaction,
        kind: v.literal("transfer"),
        otherAccountId: v.id("accounts"),
      }),
      // Makes the balance match real life. Not spending or income. Its amount
      // shrinks or grows when older entries change; oldBalance doesn't.
      v.object({
        ...transaction,
        kind: v.literal("adjustment"),
        oldBalance: v.number(),
      })
    )
  )
    .index("by_user_date", ["userId", "date"])
    .index("by_account_date", ["accountId", "date"])
    .index("by_account_kind_date", ["accountId", "kind", "date"])
    .index("by_category_date", ["categoryId", "date"])
    .index("by_loan", ["loanId", "date"])
    .index("by_recurring", ["recurring.id", "recurring.dueDate"])
    .index("by_user_request", ["userId", "requestId"])
    .searchIndex("search_note", {
      filterFields: ["userId", "accountId", "categoryId"],
      searchField: "note",
    }),
});
