# To do

Lists what waits for the person, soonest first. The tab shows how many.

## Sub-features

- See each card with a statement left to pay, from the day it closes. Late ones are red.
- See bills that are overdue or due in the next 7 days, and pay or skip them.
- See loan payments that are late or due in the next 7 days, both ways, and record them.
- See which bank or cash account is too low for them, and move money to it.
- Pay the full statement, the minimum, or another amount.
- Enter a new card's first statement.
- See budgets that are over or almost used up, and open them.
- See saving goals that are behind, and add money.

## How to get to it

- Choose the `To do` tab: `/to-do`.

## Driving it

- **New person.** `Nothing to do.` shows, and the tab has no number.
- **A new card.** Add a card that owes ₱12,500.50, with statement day 25 and due day 15. To do shows it with `Enter your last statement`. Choose it, and enter a `Statement balance` of 8000 and a `Minimum due` of 500. To do shows `Due Jan 15. Minimum ₱500`, and ₱8,000.
- **Pay the minimum.** Choose the card, then `Minimum ₱500`, then `Save`. The card stays, with ₱7,500 and no minimum.
- **Pay the rest.** Choose it again. The amount starts at ₱7,500. After `Save`, the row leaves and the tab's number goes down.
- **A late card.** For a due day that just passed, the row says `Was due` in red.
- **A budget.** Spend nine tenths of a [budget](budgets.md). A row says `₱500 left of ₱13,000. Ends Dec 31`. Go over it, and the row turns red and says `over`. Choose it to open the budget.
- **A goal.** For a [goal](goals.md) that's behind, a red row says `Behind since Dec 26`, with what it lacks. Choose it, and the transfer starts at that amount. After `Save`, the row leaves.
- **A low account.** With ₱1,000 in a bank, add a ₱1,200 bill on it that asks first and is due in 2 days. To do shows the bank with `Too low for what's due` and ₱200, above the bill. Choose it, and the transfer starts at ₱200. After `Save`, the row leaves.
- **A loan.** For a [loan](loans.md) with a payment due, a row says `Collect from Ana` or `Pay Ana`. Choose it, and the amount due is filled in.
- **A bill.** See [recurring.md](recurring.md).
- **Saved data.** `query todo:list '{"today":"2026-12-27"}'` returns the rows, in centavos.

## Gotchas

- On web, the tab's link reads `2 waiting To do` when two things wait.
- A new card needs its statement entered first. The app can't know what was owed before it was added.
