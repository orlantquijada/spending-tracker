# Quick entry

Logs what someone spent or earned, and fixes it later.

## Sub-features

- Type an amount, or math such as `125+47.5`.
- Pick a sub-category, account, and date, and add a note.
- Change the category without starting over.
- Say if a balance typed that day already includes the entry.
- Edit or delete a saved entry.

## How to get to it

- A tile on Home: `/entry`, with `?category=` and the category's ID. Choose `Income` on Home first to log income.
- An entry in an account's history: `/transactions/$id`.

## Driving it

- **Log spending.** On Home, choose `Food`. Press `1`, `2`, `5`, `Plus`, `4`, `7`, `Decimal point`, `5`. It shows `= ₱172.50`. Choose `Snacks`, tap `GCash` in the account row, type a `Note`, then `Save`. Home comes back. GCash's history starts with `Food: Snacks`, −₱172.50, and its balance is ₱172.50 lower.
- **Rolling digits.** Type `1`, `2`, `5`, `0`, `0`, then press `Backspace` twice. New digits rise from below and deleted ones drop. The first digit replaces `0`, which leaves upward. Only the digits and commas that change roll, and the rest slide over. A saved amount doesn't roll when its entry opens.
- **Change the account.** The row shows up to three accounts. `More accounts` opens the full list, and the account you pick there joins the row.
- **Already included.** Add an account with ₱2,500 from the form. `₱2,500 in GCash already includes this` shows, ticked. `Save` leaves GCash at ₱2,500. Log another entry the same day: the box starts empty, and `Save` lowers the balance unless you tick it. The box is gone for other dates and when you edit an entry. A transfer shows one box for each account whose balance was typed that day.
- **Usual account.** Log `Lunch` with one account and `Delivery` with another. Next time, choosing each one switches the account, until you pick an account yourself.
- **Log income.** Choose `Income` on Home, then a tile. The amount shows with a plus sign in the history.
- **Edit.** Choose the entry in the history, press `Minus`, `2`, `2`, `Decimal point`, `5`, then `Save`. The entry shows −₱150, and the balance moves by the difference.
- **Delete.** Choose the entry, then `Delete`, and `Delete` again to confirm. The entry leaves the history, and the balance goes back.
- **Android.** Same steps. An account button is named `Account: GCash`. To see the note field over the keyboard, first run `adb -s <serial> shell ime set com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME`. `agent-device` puts its own invisible keyboard back, so run it again after the tap.
- **Saved data.** `query accounts:history '{"id":"<account>","paginationOpts":{"numItems":5,"cursor":null}}'` returns the newest entries. Spending is negative centavos.

## Gotchas

- Digits roll for a quarter of a second. On web, a screenshot taken sooner mixes old and new ones.
- `Save` is disabled until the amount is above ₱0 and there's an account.
- An entry dated before the account's last balance correction doesn't change today's balance.
- Accounts whose names don't fit on the row are only in the list. With long names, the row may show one account.
- Balance corrections in the history don't open.
