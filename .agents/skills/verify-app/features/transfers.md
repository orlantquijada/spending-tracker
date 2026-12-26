# Transfers and card payments

Moves money between two accounts. Paying a card is a transfer to it, so it never counts as spending.

## Sub-features

- Transfer between any two accounts.
- Pay a card: everything owed, the statement, the minimum, or a typed amount.
- Add money to a saving goal: the rest, this month's part, or what it's behind by.
- Swap the two accounts.
- Edit or delete a transfer from either account.

## How to get to it

- `Transfer` on the Accounts tab, once there are two accounts: `/transfer`.
- `Transfer` on a cash or debit account's screen: `/transfer?from=`, with the account's ID.
- `Pay card` on a card's screen, or a card in To do: `/transfer?to=`, with the card's ID.
- `Add money` or `Take out` on a [goal's](goals.md) screen, or a goal in To do.
- A transfer or payment in an account's history: `/transactions/$id`.

## Driving it

- **Pay a card.** Open a card and choose `Pay card`. The amount starts at the statement, and `Statement` is selected. Choose `Minimum`, then `From:`, and pick GCash. `Save`. The card's history starts with `Payment from GCash`, and `Owed` and the `Pay …` row both go down by that amount. GCash shows `Payment to` the card.
- **Swap.** Open the payment, choose `From:`, and pick the card. The two accounts trade places, and the title changes to `Transfer`.
- **Edit.** Open the payment from either account, change the amount, then `Save`. Both balances move by the difference.
- **Delete.** Open it, then `Delete`, and `Delete` again to confirm. Both balances go back.
- **Android.** Same steps. The confirmation button is `DELETE`.

## Gotchas

- `Save` is disabled until both accounts are chosen and the amount is above ₱0.
- The quick amounts show only on a new payment, because a saved one already changed the balance.
- On Android, opening `spending-tracker://transfer` while a transfer is open keeps the old form. Close it first.
- Metro can keep serving an old copy of a file in `shared/`. Run `down`, then start again.
