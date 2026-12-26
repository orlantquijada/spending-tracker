# Database schema

The tables are in [convex/schema.ts](../convex/schema.ts). This page says why they look that way, and which rules the server must keep.

## The idea

Five tables cover every feature in [FEATURES.md](FEATURES.md).

- **Anything that holds or owes money is an account:** cash, banks, cards, goals, and loans.
- **Every change to an account is a transaction**, with a signed amount. Money out is negative.
- **A balance is the sum of the account's transactions.** It's stored on the account, so lists are fast.
- **A transfer is two transactions**, one per account. They share a `requestId` and always change together.

Everything else is worked out when a screen asks: amounts due, To do, budgets, stats, and net worth.

| Table | Why it exists |
|---|---|
| `accounts` | Where money sits or is owed. Each type has its own fields: a card has a limit, a goal has a target, a loan has a person and a schedule. |
| `categories` | What money was for. A sub-category has a `parentId`. |
| `transactions` | The log. One row per entry, or two for a transfer. |
| `recurring` | Rules that repeat: subscriptions, salaries, bills, and installments. |
| `budgets` | A spending limit for one category or sub-category. |

## Three examples

[convex/ledger.test.ts](../convex/ledger.test.ts) runs these same numbers.

### A ₱2,400 electric bill, paid by card

The bill is due Jan 20. The card closes on the 25th and is due on the 15th. The bank starts at ₱10,000.

| Date | What happens | Rows added | Bank | Card |
|---|---|---|---|---|
| Jan 18 | Pay the bill by card | Spending −2,400 on the card, Utilities | 10,000 | −2,400 |
| Jan 25 | Statement closes at ₱2,400, due Feb 15 | None | 10,000 | −2,400 |
| Feb 1 | Pay ₱1,000. ₱1,400 is left to pay | Transfer: bank −1,000, card +1,000 | 9,000 | −1,400 |
| Feb 10 | Pay ₱1,400. Nothing is left | Transfer: bank −1,400, card +1,400 | 7,600 | 0 |

January's spending is ₱2,400 and February's is ₱0. Transfers never count.

### A ₱12,000 purchase on a 12-month card installment

The recurring item starts with `amount` 1,000 and `installment` `{ count: 12, left: 12, unbilled: 12,000 }`. The card's limit is ₱50,000.

| After | Card | Unbilled | Available credit |
|---|---|---|---|
| Buying it | 0 | 12,000 | 50,000 − 0 − 12,000 = 38,000 |
| Payment 1 posts | −1,000 | 11,000 | 38,000 |
| Payment 3 posts | −3,000 | 9,000 | 38,000 |
| Paying the card ₱3,000 | 0 | 9,000 | 41,000 |
| Payment 12 posts | −9,000 | 0 | 41,000 |

Each month counts ₱1,000 of spending. The last payment is whatever is left in `unbilled`, so ₱100 over 3 months posts 33.33, 33.33, and 33.34.

### A ₱10,000 loan to Ana, ₱2,000 a month from Jan 15

| Date | What happens | Rows added | Ana owes | Due that day |
|---|---|---|---|---|
| Dec 15 | Lend it from the bank | Transfer: bank −10,000, loan +10,000 | 10,000 | 0 |
| Jan 15 | Ana pays in full | Transfer: loan −2,000, bank +2,000 | 8,000 | 0 |
| Feb 15 | Ana pays only ₱1,200 | Transfer: loan −1,200, bank +1,200 | 6,800 | 800 |
| Mar 15 | Nothing yet | None | 6,800 | 2,800 |

**Due = what's owed − payments scheduled for later.** On Feb 15 that's 6,800 − 6,000 = 800. Late, early, partial, and extra payments all work with this one line, because money always covers the oldest date first. Moving a due date edits the schedule.

## Rules the server keeps

### Money

1. Only `convex/ledger.ts` writes transactions or balances. Each change updates both in one mutation, which Convex saves completely or not at all.
2. Amounts are whole centavos. Spending is negative, income is positive, and a transfer's two rows add up to zero.
3. **An adjustment settles everything dated before it.** If you count ₱4,000 on Jan 10, then add a forgotten Jan 8 lunch, the balance stays ₱4,000. The adjustment shrinks by the price of the lunch instead. This also covers edits, deletes, and recurring items that post late.
4. Dates can't be in the future, so a balance is always today's.
5. Creating a cash, debit, or card account saves an opening adjustment, even for ₱0. Adding last week's spending then doesn't change today's balance. Goals and new loans don't get one. Their first transfer starts them.
6. A loan payment can't be more than what's owed. The extra is interest or a new loan.

### Saving once

7. The client makes a `requestId` for each new entry. Saving it again returns without changing anything.
8. Accounts, categories, and recurring items have unique names per person, and a category has one budget. So a double tap can't create two.
9. Paying, skipping, or posting a recurring item moves its `nextDate` in the same mutation, and only if `nextDate` is still the date being handled. A retry, a late job, or a second phone finds it already moved.
10. An hourly job posts automatic items, one mutation per item, oldest date first. It catches up on every date it missed.

### Ownership

11. Every record has a `userId` from the login. Before saving a link, `getOwned` checks that the other record has the same `userId`.
12. Read an account's or category's transactions only after `getOwned` on it, because those indexes don't include `userId`.
13. A sub-category must belong to the category saved beside it, and both must match the entry's kind.

### Archiving and deleting

14. An account can be archived only at ₱0, with no active recurring items. Its history then can't change its balance until it's restored. So hidden money never affects net worth.
15. An archived category disappears from entry. Old transactions and recurring items keep it.
16. An account or category can be deleted only if nothing uses it. An account's own adjustments don't count, and go with it.
17. Stopping a recurring item clears its `nextDate`. What it posted stays.

## What each screen reads

| Screen | Read |
|---|---|
| Home, both ways, and calendar | `transactions.by_user_date` for the month, then group the spending rows. Each row has its category and account |
| Accounts and net worth | `accounts.by_user`. Net worth is the sum of the balances |
| Account, goal, and loan history | `transactions.by_account_date`, newest first, in pages |
| Transactions | `by_user_date`, or `by_account_date` or `by_category_date` when filtered. Hide the money-in side of transfers unless filtered by account |
| Search | `search_note`, plus categories and accounts whose name matches |
| Card details | `by_account_date` after the last closing date, plus `recurring.by_user` for unbilled installments |
| Recurring item | `transactions.by_recurring` |
| Hourly job | `recurring.by_auto_next`, up to today |
| To do | `recurring.by_user`, `accounts.by_user`, and `budgets.by_user`, then the card and budget reads |
| Budgets | `by_category_date` for the period |
| Stats and CSV | `by_user_date`, one month or page at a time |

**Balance after each entry:** start from the account's balance and subtract each row going down the list. Nothing is stored per row, so backdating doesn't rewrite anything. Hide it on rows dated before the account was added.

**An adjustment's old and new amounts** are the balances just before and after its row.

## How the harder parts work

**Cards.** Days 29 to 31 use the last day of a short month. The due day is in the closing month if it's later than the statement day, or in the next month if not. The statement balance is what you owed at the end of the closing day. The bank's figure, if entered, replaces it until the next statement closes. Money paid to the card after closing lowers both the full and minimum amounts. A card added after its last closing date has no estimate yet, so ask for the bank's figure.

**Recurring items.** Dates count from `startDate`, so an item that starts Jan 31 posts Feb 28, then Mar 31. Edits change only the rule, because posted rows hold their own copy of the amount, account, and category. A new `nextDate` must be after the last one posted. Skipping an installment moves it later and doesn't lower what's left.

**Undoing a paid bill.** Deleting the transaction doesn't bring the bill back by itself. Its row keeps the `dueDate`, so the screen can offer to set `nextDate` back. For an installment, that also restores `left` and `unbilled`.

**Loans.** Interest is a spending or income row on the loan itself, like a fee on a card. A ₱2,100 payment with ₱100 interest adds +100 of income, then transfers 2,100. The amount owed drops by ₱2,000, and the bank shows ₱2,100, as in real life. A write-off is a spending row on the loan. The original amount, date, and source account are the loan's first transfer. A person's total adds up the balances of every loan with that `person`.

**Budgets.** A budget on Food counts all Food rows. One on Food → Lunch counts only Lunch rows. A ₱200 lunch shows once in each, and neither budget adds to the other. An overall total skips a sub-category's budget when its parent has one.

**To do.** Always computed, never stored. Each item leaves when its cause does: the bill's `nextDate` moves, the card's statement is paid, or the balance is high enough.

## Convex limits

Checked in the [Convex docs](https://docs.convex.dev/production/state/limits) in December 2026. A transaction is about 0.4 KB.

| Limit per query or mutation | Our largest use |
|---|---|
| 32,000 documents and 16 MiB read | A month at 10 entries a day is 300 rows, 0.1 MB. A year is 3,650 rows, 1.5 MB |
| 16,000 documents written | 6 for editing a transfer |
| 4,096 index ranges read | A few dozen for To do |
| 8,192 items in an array | 360 for a 30-year loan schedule, the most we allow |
| 1,024 search results | The best matches, which is enough |

Backdating reads the account's rows from that date on, to find a later adjustment. That's fine up to about 32,000 rows on one account.

Mutations on the same account can't mix up its balance. Convex reruns one if the other changed what it read.

## Product choices

- An installment counts as spending month by month, not all at once.
- Interest and write-offs show under the loan's name in Home's by-account view, not under the bank that paid.
- A custom budget period repeats every set number of days, weeks, or months. Changing a budget's amount also changes how past periods look.
- Paying only the minimum keeps the card in To do, with the rest of the statement still to pay.
- Money in a goal has left its bank account, as FEATURES.md says. So keep goals for money you really set aside.
- FEATURES.md has no refunds. Log one as income for now. A spending row with a positive amount could support them later, with no new fields.
- The app remembers the last account used on the device, so there's no settings table.

## Changing it later

Convex checks existing rows against a new schema. New tables, new indexes, new optional fields, and new account types are always safe. Making a field required, or removing one, needs a migration. So fields start strict here, and can loosen for free.

## Rejected

- **Separate tables for goals and loans:** both need balances, history, and transfers, which accounts already have.
- **One row per transfer:** history, filters, and statements would each have to merge two indexes, page by page.
- **Separate tables for entries and their account lines:** two rows for every lunch, and a lookup to answer the main question.
- **Balances computed on every read:** the Accounts screen would read the whole log.
- **A stored balance after each row:** one backdated entry would rewrite everything after it.
- **Monthly totals:** another copy to keep right, for reads that are already small.
- **A table of due dates per bill:** `nextDate` covers it, if you handle the oldest date first.
- **A statements table:** only the latest statement matters, because unpaid amounts roll into it.
- **A payments-due table for loans:** the schedule is short, and the balance says what's paid.
- **A people table:** a loan's `person` is enough. Renaming one updates a few loans.
- **Only the sub-category on a transaction:** filtering by Food would have to merge every sub-category.
