# Recurring items

Logs what repeats, such as a subscription, a salary, or a bill, on its dates.

## Sub-features

- Add an item that posts by itself every few days, weeks, or months.
- Add a bill that asks first. Its amount can be left out when it varies.
- Add an installment, which ends after a set number of payments.
- Pay or skip a bill's next date.
- See each item's next date, and what it posted.
- Edit an item. What it already posted stays the same.
- Stop an item.
- Delete one that never logged anything.
- See which transactions came from an item: they have a small repeat icon.

## How to get to it

- `Recurring` at the top of To do, or `Recurring items` in Settings: `/recurring`.
- `Add a recurring item` on that screen: `/recurring/new`.
- An item on that screen: `/recurring/$id`.
- `Edit recurring item` on the item's screen: `/recurring/$id/edit`.
- `Pay` on a bill's screen, or the bill in To do: `/recurring/$id/pay`, with `?due=` and its date.

## Driving it

- **Add one.** Open `/recurring/new`. Set `Name` to Netflix and `Amount` to 549, choose a category and an account, then `Save`. It starts today, so it posts within seconds. The list shows `Monthly. Next` with the same day next month, and the account is ₱549 lower.
- **Same name twice.** Add Netflix again. It says `Netflix already exists`, and nothing is added.
- **Edit.** Open an item, choose `Edit recurring item`, change the `Amount`, then `Save`. The next date and the rows under `History` don't change.
- **Stop.** Choose `Stop`, then `Stop` again. The item moves under `Ended (1)`, and its history stays.
- **Delete.** Add an item that starts tomorrow, open it, then choose `Delete` and `Delete` again. It leaves the list. `Delete` shows only while `History` says `Nothing logged yet.`
- **A bill.** On `/recurring/new`, choose `Ask me first`. Nothing posts on its date. It waits in To do from 7 days before.
- **Pay a bill.** Choose `Pay`. The amount, category, and account are filled in and can change. `Save` logs it, and the next date moves on.
- **Skip a bill.** On the pay screen, choose `Skip`, then `Skip` again. The next date moves on, and nothing is logged.
- **An installment.** On `/recurring/new`, choose `After some payments`. The amount becomes `Total left to pay`. Enter 100 and 3 payments, and it says `2 payments of ₱33.33, then ₱33.34`. Its screen shows `Left to pay`. On a card, the part not billed yet lowers `Available credit`.
- **Two devices.** Open the same bill's pay screen on both, and save both. The second says `This was already paid or skipped`.
- **Undo.** Delete a bill's latest payment from Transactions. The bill returns to To do, and the balance goes back.
- **The job.** It runs 5 minutes past each hour. To run it now: `bunx convex run recurring:postDue`. Run it twice, and nothing posts twice.
- **Missed dates.** The app can't make an item that starts in the past. Set an older `nextDate` in your own test database, then run the job. Each missed date posts once, oldest first.
- **Saved data.** `query recurring:list` returns the rules, in centavos.

## Gotchas

- Dates before an account's last balance correction don't change today's balance. The correction takes the change instead.
- On Android, the confirmation button is `STOP`.
