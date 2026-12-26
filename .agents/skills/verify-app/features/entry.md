# Quick entry

Logs what someone spent or earned, and fixes it later.

## Sub-features

- Type an amount, or math such as `125+47.5`.
- Pick a sub-category, account, and date, and add a note.
- Change the category without starting over.
- Edit or delete a saved entry.

## How to get to it

- A tile on Home: `/entry`, with `?category=` and the category's ID. Choose `Income` on Home first to log income.
- An entry in an account's history: `/transactions/$id`.

## Driving it

- **Log spending.** On Home, choose `Food`. Press `1`, `2`, `5`, `Plus`, `4`, `7`, `Decimal point`, `5`. It shows `= ₱172.50`. Choose `Snacks`, pick GCash under `Account:`, type a `Note`, then `Save`. Home comes back. GCash's history starts with `Food: Snacks`, −₱172.50, and its balance is ₱172.50 lower.
- **Log income.** Choose `Income` on Home, then a tile. The amount shows with a plus sign in the history.
- **Edit.** Choose the entry in the history, press `Minus`, `2`, `2`, `Decimal point`, `5`, then `Save`. The entry shows −₱150, and the balance moves by the difference.
- **Delete.** Choose the entry, then `Delete`, and `Delete` again to confirm. The entry leaves the history, and the balance goes back.
- **Android.** Same steps. The confirmation button is `DELETE`.
- **Saved data.** `query accounts:history '{"id":"<account>","paginationOpts":{"numItems":5,"cursor":null}}'` returns the newest entries. Spending is negative centavos.

## Gotchas

- `Save` is disabled until the amount is above ₱0 and there's an account.
- An entry dated before the account's last balance correction doesn't change today's balance.
- Balance corrections in the history don't open.
- On Android, the developer `Tools` button can cover `Delete`. Turn it off in the developer menu.
