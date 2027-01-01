# Home

Shows where a month's money went, by category and by account, and starts an entry.

## Sub-features

- See the month's total, `Spending` or `Income`.
- See each category's amount on its tile. The tile fills up by its share of the largest one, and is paler at ₱0.
- See the same money by account or by category, and open a row for the other way.
- Go back to earlier months.
- Log an entry from a category's tile.
- See how many budgets are over or almost used up, and open them.
- See how much is saved toward goals, or how many are behind, and open them.
- Hide every amount in the app with the eye, or show them again.
- Open Settings.
- Restart into a new version, once one is ready. Android only. [Settings](settings.md) says how to test it.

## How to get to it

- Open the app: `/`. On web, the address keeps the view, such as `/?by=category&month=2026-11&kind=income`.
- Choose the `Home` tab.

## Driving it

- **New person.** Run `up` with a new `VERIFY_USER`, then open `/`. The 12 starter tiles show, from `Food` to `Other`, each at ₱0, over `Nothing spent this month`. `query categories:list` returns 43 rows, and still 43 after a reload.
- **Log from a tile.** Click `Food`. [Quick entry](entry.md) opens with `Food` chosen. After `Save`, the total, the tile, and the account's row all go up by the amount.
- **By account.** Under `Where it went`, choose an account. It opens to its categories, which add up to its amount. All the accounts add up to `Spent`.
- **By category.** Choose `By category`, then a category. It opens to its accounts.
- **See the transactions.** Open an account or category, then choose a row inside it. [Transactions](transactions.md) opens with that month, category, and account, and its rows add up to the amount.
- **Another month.** Choose `Previous month`. The title and every amount change. `Next month` is disabled on this month. Until the new month loads, the old amounts stay and the total dims. It must never go blank, and `Where it went` must not disappear in between.
- **Nothing jumps.** Reload. `Budgets` and `Saving goals` show only once the tiles have their amounts, so they never move down. Without internet, they show for every month.
- **Hide amounts.** Choose `Hide amounts`, beside the total. Every amount turns into `₱•••` here and on every other screen, in sentences and labels too, and stays that way after a restart. In [Quick entry](entry.md), type `12+5`: `12 + 5` and `= ₱17` still show. Choose `Show amounts` to undo it.
- **Android start.** Relaunch the app. The splash screen goes away, and the tiles show.
- **Saved data.** `query transactions:summary '{"month":"2026-12"}'` returns the sums in centavos.

## Gotchas

- If amounts read `₱•••`, someone left them hidden on this device. Choose `Show amounts`.
- The title changes before the amounts do. Wait for an amount, not the month's name.
- An emulator that just started lags, so motion looks out of step. Wait for its load to drop before you record.
- `Budgets` and `Saving goals` are about today, whichever month shows.
- A category is also named `Home`, so `Home` matches a tile and the tab.
- A category's name matches its tile and its row in the breakdown.
- Tiles show whole pesos. The breakdown shows centavos.
- Transfers and balance corrections never show here.
- Android's engine lacks some newer array methods, such as `toSorted`. Types and tests pass, and the screen crashes.
