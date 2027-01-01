# Database schema

The tables are in [convex/schema.ts](../convex/schema.ts). This page says why they look that way, and which rules the server must keep.

## The idea

Five tables cover every feature in [FEATURES.md](FEATURES.md).

- **Anything that holds or owes money is an account:** cash, banks, cards, goals, and loans.
- **Every change to an account is a transaction**, with a signed amount. Money out is negative.
- **A balance is the sum of the account's transactions.** It's stored on the account, so lists are fast.
- **A transfer is two transactions**, one per account. They share a `requestId` and always change together. Money for a goal is only one, on the goal, because it stays in its account.

Everything else is worked out when a screen asks: amounts due, To do, budgets, stats, and net worth.

| Table | Why it exists |
|---|---|
| `accounts` | Where money sits or is owed. Each type has its own fields: a card has a limit, a goal has a target, a loan has a person and a schedule |
| `categories` | What money was for. A sub-category has a `parentId` |
| `transactions` | The log. One row per entry, or two for a transfer between real accounts |
| `recurring` | Rules that repeat: subscriptions, salaries, bills, and installments |
| `budgets` | A spending limit for one category or sub-category |

## Three examples

[convex/ledger.test.ts](../convex/ledger.test.ts) runs the installment's numbers.

### A ₱2,400 electric bill, paid by card

The bill is due Jan 20. The card closes on the 25th and is due on the 15th. The bank starts at ₱10,000.

| Date | What happens | Rows added | Bank | Card |
|---|---|---|---|---|
| Jan 18 | Pay the bill by card | Spending: card −2,400, Utilities | 10,000 | −2,400 |
| Jan 25 | The statement closes at ₱2,400, due Feb 15 | None | 10,000 | −2,400 |
| Feb 1 | Pay ₱1,000. ₱1,400 is left to pay | Transfer: bank −1,000, card +1,000 | 9,000 | −1,400 |
| Feb 10 | Pay ₱1,400. Nothing is left | Transfer: bank −1,400, card +1,400 | 7,600 | 0 |

January's spending is ₱2,400 and February's is ₱0. Transfers never count.

### A ₱12,000 purchase on a 12-month card installment

The recurring item has `amount` 1,000 and `installment` `{ count: 12, left: 12, unbilled: 12,000 }`. The card's limit is ₱50,000.

| After | Card | Unbilled | Available credit |
|---|---|---|---|
| Buying it | 0 | 12,000 | 50,000 − 0 − 12,000 = 38,000 |
| Payment 3 posts | −3,000 | 9,000 | 38,000 |
| Paying the card ₱3,000 | 0 | 9,000 | 41,000 |
| Payment 12 posts | −9,000 | 0 | 41,000 |

For a purchase already part-way, enter what's left. The price can't change later, so stop a wrong one and add it again. Only spending can be an installment, with 2 to 360 payments.

Each month counts ₱1,000 of spending. The last payment takes whatever is left, so ₱100 over 3 months posts 33.33, 33.33, and 33.34.

### A ₱10,000 loan to Ana, ₱2,000 a month from Jan 15

| Date | What happens | Rows added | Ana owes | Due by then |
|---|---|---|---|---|
| Dec 15 | Lend it from the bank | Transfer: bank −10,000, loan +10,000 | 10,000 | 0 |
| Jan 15 | Ana pays in full | Transfer: loan −2,000, bank +2,000 | 8,000 | 0 |
| Feb 15 | Ana pays only ₱1,200 | Transfer: loan −1,200, bank +1,200 | 6,800 | 800 |
| Mar 15 | Nothing yet | None | 6,800 | 2,800 |

**Due = what's owed − what's scheduled for later.** On Feb 15 that's 6,800 − 6,000 = 800. Late, early, partial, and extra payments all work with this one line, because money always covers the oldest date first. Moving a due date edits the schedule.

## Rules the server keeps

Rules marked ✓ are already in the shared helpers. Each screen's own mutations add the rest.

### Money

1. ✓ Only `convex/ledger.ts` writes transactions or balances. Each change updates both in one mutation, which Convex saves completely or not at all. It also trims every note, and refuses one over 200 characters.
2. ✓ Amounts are whole centavos. Spending is negative, income is positive, and a transfer's two rows add up to zero. A goal's transfer has one row.
3. ✓ **An adjustment settles everything before it.** Say you count ₱4,000 on Jan 10, then add a forgotten Jan 8 lunch. The balance stays ₱4,000, and the adjustment's `amount` changes instead. The same goes for edits, deletes, and recurring items that post late. For an entry dated the same day, the person says which accounts already include it, in `counted`. Then that day's last adjustment moves after the entry, and the balance stays as it was.
4. ✓ Dates are real days, today or earlier. So a balance is always today's.
5. Creating a cash, debit, or card account saves an opening adjustment, even for ₱0. Adding last week's spending then doesn't change today's balance. It can't be deleted by itself.
6. Goals and loans don't get one. For an old loan, backdate its transfers. ✓ A goal takes only transfers with cash or debit accounts, never entries or adjustments. `otherAccountId` says which account has the money, and what a goal has in each can't go below ₱0. A transfer can't be edited into or out of a goal.
7. ✓ A loan is one transfer, then repayments and write-offs of up to that much. Lending more is a new loan, and extra money back is interest. Its first transfer can't be deleted while other rows or interest exist. After that, deleting it deletes the loan. A payment or write-off can't move to another account, and one transfer can't be between two loans.
8. ✓ A loan's schedule is empty, or adds up to that first transfer. It never includes interest, or a date before the loan. To change either, save the schedule first, then edit the transfer in the same mutation, which checks both.

### Saving once

9. ✓ The client makes a UUID `requestId` for each save. Saving it again changes nothing. That is what lets a waiting entry be sent more than once (`shared/outbox.ts`).
10. Creating an account, a loan, or a goal with money already saved also saves its first transaction, under the same `requestId`. Look up that `requestId` before adding the account, so a retry doesn't add a second one. A loan payment's interest uses the payment's `requestId` plus `:interest`, and a transfer's fee uses the transfer's plus `:fee`.
11. Names are unique among a person's open goals, among their active recurring items, and among categories with the same kind and parent. A category has one budget. So a double tap can't create two. Restoring a goal checks its name again.
12. ✓ Paying, skipping, or posting a recurring item moves its `nextDate` in the same mutation, and only if `nextDate` is still the date being handled. A retry, a late job, or a second phone finds it already moved.
13. ✓ An hourly job posts automatic items, one date per mutation, oldest first, until it catches up. Each item runs on its own, so one that fails can't hold back the others, and it tries again the next hour. Saving an item also runs it, so one that starts today posts right away.

### Links

14. ✓ Every record has a `userId` from the login. `getOwned` checks it before anything reads or links to that record.
15. The account, category, loan, and recurring indexes on transactions don't include `userId`. Call `getOwned` on that record first.
16. ✓ A transaction's `categoryId` is always top-level. Its `subcategoryId` must be inside it, and its kind must match.
17. A category's kind and parent never change. An automatic item needs an amount. A new item's `nextDate` is today or later. Repeat counts are whole numbers from 1.

### Archiving and deleting

18. An account can be archived only at ₱0, with nothing set aside for goals and no active recurring items. Archiving stops its finished installments. Its balance then can't change until it's restored, so hidden money never affects net worth.
19. An archived category disappears from entry. Old transactions and recurring items keep it.
20. ✓ An account, category, or recurring item can be deleted only if nothing uses it. That includes stopped recurring items, budgets, and goals that ever had money there. An account's own adjustments don't count, and go with it. So do a category's unused sub-categories.
21. Stopping a recurring item clears its `nextDate`. What it posted stays.

## What each screen reads

| Screen | Read |
|---|---|
| Home, both ways, and calendar | `transactions.by_user_date` for the month, then group the rows. Each has its category and account |
| Accounts and net worth | `accounts.by_user`. Net worth is the sum of the balances, without goals. What's set aside comes from each goal's rows |
| Account, goal, and loan history | `transactions.by_account_date`, newest first, in pages. A loan adds its interest from `by_loan` |
| Transactions | `by_user_date` for the month, then filter on the device. Hide the money-in side of transfers between real accounts, and adjustments, unless filtered by account |
| Search | `search_note`, plus categories, sub-categories, and accounts whose name matches. The newest 100, from any month |
| Card details | `by_account_date` after the last closing date, and `recurring.by_user` for unbilled installments |
| Recurring item | `transactions.by_recurring` |
| Hourly job | `recurring.by_auto_next`, with `nextDate` after `undefined` and up to today. Without that lower limit, it rereads every stopped item. It skips the few finished installments |
| To do | `accounts`, `categories`, `recurring`, and `budgets` `by_user`, then the card, loan, and budget reads |
| Budgets | `by_category_date` for the period. For a sub-category, read its parent and keep the matching `subcategoryId`. A list reads each parent once, from its earliest period |
| Stats and CSV | `by_user_date`, one month or page at a time |

**Balance after each entry:** start from the account's balance and subtract each row going down the list. Nothing is stored per row, so backdating rewrites nothing. Hide it on rows older than an opening adjustment, where the real balance isn't known. An adjustment's new amount is the balance after its row, and its old amount is `oldBalance`.

## How the harder parts work

**Cards.** Days 29 to 31 use the last day of a short month. A statement is due on the first due day after it closes. What's left to pay is **what you owed at closing, minus payments since**. It's never more than you owe now, and it's settled once you owe nothing. When the app can't tell, it asks for more, so you don't get charged interest. For example, a refund isn't a payment, and debt that an adjustment adds counts as owed at closing. If you entered only the minimum, at least that much was owed, even if the log shows less. Correcting the card's balance after closing overrides that. Entering the bank's figure replaces the estimate, and then only payments lower it. A card added after its last closing date has no estimate yet, so ask for the figure.

**Available credit.** Limit minus owed, minus `unbilled` on the card's items that still have a `nextDate`.

**Recurring items.** Dates count from `startDate`, so an item that starts Jan 31 posts Feb 28, then Mar 31. Edits change only the rule, because posted rows hold their own copy of the details. Changing the next date or the rhythm counts from the new next date. It can't move to a date that already posted. An installment ends when nothing is left to bill, so a short payment leaves the rest due. Skipping one moves it later. A finished installment keeps its `nextDate`, so an item is active while it has one and something left to bill. Changing the amount of a posted payment changes `unbilled` by the difference. So if a typo ended an installment early, fixing the typo brings it back.

**Undoing a paid bill.** Deleting a bill's latest payment makes that date due again, and an installment's `left` and `unbilled` go back with it. Deleting an older one doesn't, and neither does deleting what an automatic item posted, because its job would post it again. A skip can't be undone. A date that's already logged never comes up twice, even when the rule moves back past it.

**Loans.** If Ana pays ₱2,100 and ₱100 is interest, one mutation saves two entries: a ₱2,000 transfer, and ₱100 of income in the bank. The income's `loanId` keeps it in Ana's payment log, even when she pays only interest. So the loan shows only what's owed, and Home shows the account that got the interest. To split a payment later, lower it and add the interest. A write-off is spending on the loan itself, because no bank paid it. If someone forgives what you owe, that's income on the loan. The loan's first transfer holds the original amount, date, and source account. A person's total adds up every loan with that `person`, which is also the account's `name`. Deleting a payment deletes the interest saved with it. A loan can't be archived. Once nothing is owed, it moves under `Settled`.

**Transfer fees.** A fee is its own spending row, so the transfer's two rows still add up to zero, and Home, budgets, and the CSV count the fee without knowing about it. It follows the transfer's date and source account, and is deleted with it. An older Android build sends no `fee`, which keeps the one that's there. 0 removes it. Only everyday accounts can pay one, and loan and goal transfers can't have one. The server picks the category, so a waiting transfer can't fail over it: the one marked `fees`, which keeps the mark when it's renamed or archived. `lastFees` on the account that sends holds the last fee to each other account, so the form can start there, even offline. It's only a guess, so nothing cleans it up.

**Budgets.** A budget on Food counts all Food rows. One on Food → Lunch counts only Lunch rows. A ₱200 lunch shows once in each, and neither budget adds to the other. Budgets with the same dates show a total together. It skips a sub-category's budget when its parent has one there. Periods count from `startDate`, both ways, so earlier ones show too. A budget is almost used up from nine tenths. It then waits in To do until its period ends.

**Goals.** Setting money aside writes one row, on the goal, so it never touches the account's balance or its corrections. An older Android build sends it as a plain transfer, and the server saves it the same way. With an end date, what's left is split evenly over the months, counted from `plan.date`, the day the target or end date was last set. `plan.saved` is what it held then. Changing either starts the plan again, so an easier plan clears the To do row. A goal is behind when a month ends without its part, so a new one never starts behind. It's behind since the end of the first month that lacks its part, and stays in To do until it catches up.

**To do.** Always computed, never stored. Each item leaves when its cause does: the bill's `nextDate` moves, the statement is paid, or the balance is high enough. A card shows from the day after its statement closes until it's paid, even if that's weeks before it's due. To add a kind of row, follow the note at the top of [shared/todo.ts](../shared/todo.ts). An older Android build skips kinds it doesn't know.

A loan shows once, from 7 days before its next payment. The amount is everything that's late, with the oldest date.

**Accounts too low.** For each cash or bank account, To do walks the next 7 days: overdue bills today, then bills with a set amount and automatic items on their dates. If the balance would end a day with something due below zero, it shows the most it would lack. Automatic income counts from its date. Income that asks first doesn't, because it may not come. Bills that vary, card payments, and loan payments don't count either, because their amount or account isn't known.

## How the rules are checked

[fast-check](https://fast-check.dev) runs random steps against the real code and a much simpler model, and compares them after every step.

| Check | What must hold |
|---|---|
| Ledger | Each balance is a plain replay of its history. Transfers add up to zero, a goal never has less than ₱0 in any account, retries change nothing, and nobody can touch another person's records |
| Recurring items | An automatic item posts every date of its rule once, through edits, stops, and two jobs at once |
| Installments | What posted, plus what's left, is the price. Each date is handled once, in order. Deleting a bill's latest payment makes it due again |
| Cards | With a complete log, the estimate is exactly what's owed. With one entry missing and the balance corrected, it's never too low |
| Loans | The amount due matches paying the schedule's oldest dates first |
| Dates | Repeats, budget periods, and statements match walking the calendar one day at a time |

**No TLA+ model.** We tried one with [everystate](https://github.com/mattzcarey/everystate) 0.4.14, for the hourly job, retries, two phones, edits, and deletes. It found nothing wrong. It caught a retry that posts twice, but so does the installment check, on the real code. Convex runs each mutation alone, and one mutation posts a date and moves `nextDate`, so there are no half-done steps to model. Try it again if one action ever takes several mutations, or calls an outside service.

## Convex limits

From the [Convex docs](https://docs.convex.dev/production/state/limits), December 2026. A transaction is about 0.4 KB.

| Limit per query or mutation | Our largest use |
|---|---|
| 32,000 documents and 16 MiB read | A month at 10 entries a day is 300 rows, 0.1 MB. A year is 3,650 rows, 1.5 MB |
| 16,000 documents written | Under 10, for a transfer edit or a loan payment |
| 4,096 index ranges read | A few dozen, for To do |
| 8,192 items in an array | 360, for a 30-year loan schedule |

Two mutations on one account can't mix up its balance. Convex reruns one if the other changed what it read.

## Product choices

- An installment counts as spending month by month, not all at once.
- A custom budget period repeats every set number of days, weeks, or months. Changing a budget also changes how its past periods look.
- A budget's category never changes. Delete the budget and add another. Its period is a year at most.
- Paying only the minimum keeps the card in To do, with the rest of the statement still to pay.
- Money in a goal is still in its bank account. At first it left the account, so balances stopped matching the bank. Someone who then corrected the balance counted that money twice.
- To do warns that an account is too low by its whole balance, set aside or not, because the bank would still pay the bill.
- To spend what a goal saved, take it out first. An empty goal can be archived from its screen. Until then, one with an end date still asks for money.
- FEATURES.md has no refunds. Log one as income for now. A spending row with a positive amount could support them later, with no new fields.
- In the CSV, text that starts like a formula gets a `'` in front, because spreadsheets would run it. Amounts stay plain numbers.
- Deleting is for mistakes, and archiving or stopping is for things you're done with. So nothing with a transaction can be deleted.
- Someone who deletes every category gets the starter list back, because entry needs one.
- The app remembers the last account used on the device, so there's no settings table.

## Known gaps

Rare cases the shared helpers don't handle. Each one belongs to the screen that can cause it.

| Screen | Gap | What to do |
|---|---|---|
| Account history | An entry marked as already included settles everything else logged that day. So editing another one from that day no longer changes the balance | Show the new balance, so it can be corrected again |
| Transfer | Adding a fee later to a transfer that today's typed balance already includes lowers that balance again | Correct the balance again |
| Transfer | Moving only its fee to another account, then editing the transfer, moves the fee back | Edit the fee last |
| Loan and loan payment forms | They don't ask if a balance typed the same day already includes them, so they count as after it | Correct the balance again |
| Card details | A same-day purchase and return, logged in the wrong order, can clear the estimate too early | Let the person enter the bank's figure |
| Card details | A card that closes on the 30th and is due on the 31st has two statements due on Mar 31 | Show the newer one, which includes the older one |
| Card details | Two entries missing from the log can hide each other in one correction. For example, a purchase from before closing and a refund after it can make the estimate too low | Let the person enter the bank's figure |
| Any entry | A retry that arrives after its entry was deleted saves it again | It shows in the list, so delete it again |
| Any entry | Two phones editing one entry: the last save wins, even for fields it didn't change | The amount shows before saving, so check it |
| Any entry | Tapping Save right after midnight can keep yesterday's date | Edit the date |
| Any entry | Amounts above about ₱80 trillion can be off by a centavo | Nothing |
| Any screen | One left open past midnight shows yesterday's period until you leave the app and come back | Come back to it |
| Any screen | Something deleted on another device while this one has it open or picked. A filter shows `Nothing matches`, a bill's `Pay` goes blank, and a new recurring item says `Not found` | Go back, or choose again |
| Budget | A period with more than 8,192 entries in one category is too long to show | Use a shorter period |
| Goal | An Android build from before goals shows them under `Cash and debit`, and offers them for spending and income | Saving says to move the money out first. Update the app |
| Goal | An Android build from before January 2027 still adds goals to net worth, and hides their rows in Transactions | Update the app |
| Goal | A create with nothing saved yet, sent again after the goal was renamed, adds a second one | Archive the extra one |
| Any form except a new entry | Saving just as the connection drops, leaving, then entering it again saves both once you're back online | Both show in the list, so delete one, or archive the extra account |
| Waiting entry | If another device corrects the balance that same day, before the entry syncs, the entry counts on top of the correction | Correct the balance again |
| Waiting entry | It exists only on its device. Removing the app or clearing its data loses it. Safari may also clear a site that isn't on the Home Screen after a week without a visit | Go online first |
| Waiting entry | On web, deleting one in a tab while another tab is sending it can still save it | It shows in the list, so delete it again |
| Offline start | The first start after an app update, or in a new month, has no saved numbers for the new version or month | Go online once |
| Recurring item | Deleting an automatic installment payment, or an older bill payment, doesn't add it back to `unbilled` | Add it again by hand |
| Loan | An Android build from before loans shows them under `Cash and debit`. Editing the first transfer there leaves the loan's own note as it was | Update the app |
| Loan | A schedule of two payments, four weeks apart from Feb 1, reads as monthly when it's edited. Its dates stay the same unless the number of payments changes | Check the dates before saving |
| Loan | The form only makes even payments | Add a loan for each part that differs |
| CSV | Two loans to one person have the same account name | Add a note to each loan |

## Changing it later

Convex checks existing rows against a new schema. New tables, indexes, optional fields, and account types are always safe. Making a field required, or removing one, needs a migration. So fields start strict here, and can loosen for free.

## Rejected

- **Separate tables for goals and loans:** both need balances, history, and transfers, which accounts already have.
- **One row per transfer:** history, filters, and statements would each have to merge two indexes, page by page.
- **Balances added up on every read:** the Accounts screen would read the whole log.
- **A stored balance after each row, or monthly totals:** more copies to keep right when someone backdates.
- **Tables for bill dates, statements, or loan payments due:** `nextDate`, the latest statement, and a short schedule are enough.
- **A people table:** a loan's `person` is enough. Renaming one updates a few loans.
