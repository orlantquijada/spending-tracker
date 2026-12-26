# Recurring items

Logs what repeats, such as a subscription or a salary, on its dates.

## Sub-features

- Add an item that posts by itself every few days, weeks, or months.
- See each item's next date, and what it posted.
- Edit an item. What it already posted stays the same.
- Stop an item.
- See which transactions came from an item: they have a small repeat icon.

## How to get to it

- `Recurring items` at the top of To do, or in Settings: `/recurring`.
- `Add a recurring item` on that screen: `/recurring/new`.
- An item on that screen: `/recurring/$id`.
- `Edit recurring item` on the item's screen: `/recurring/$id/edit`.

## Driving it

- **Add one.** Open `/recurring/new`. Set `Name` to Netflix and `Amount` to 549, choose a category and an account, then `Save`. It starts today, so it posts within seconds. The list shows `Monthly. Next` with the same day next month, and the account is ₱549 lower.
- **Same name twice.** Add Netflix again. It says `Netflix already exists`, and nothing is added.
- **Edit.** Open an item, choose `Edit recurring item`, change the `Amount`, then `Save`. The next date and the rows under `History` don't change.
- **Stop.** Choose `Stop`, then `Stop` again. The item moves under `Ended (1)`, and its history stays.
- **The job.** It runs 5 minutes past each hour. To run it now: `bunx convex run recurring:postDue`. Run it twice, and nothing posts twice.
- **Missed dates.** The app can't make an item that starts in the past. Set an older `nextDate` in your own test database, then run the job. Each missed date posts once, oldest first.
- **Saved data.** `query recurring:list` returns the rules, in centavos.

## Gotchas

- Dates before an account's last balance correction don't change today's balance. The correction takes the change instead.
- On Android, the confirmation button is `STOP`.
