# Accounts

Shows where a person's money is, what they owe, and what each credit card needs next.

## Sub-features

- See net worth, split into `Have` and `Owe`. Goals don't add to it, because their accounts already have the money. The eye beside it [hides every amount](home.md).
- Add a cash, debit, or credit account.
- Correct a balance. The history keeps the change.
- Enter a card's statement balance and minimum due.
- See each account as a card in its own color, and change the color.
- Edit, archive, and restore an account.
- Delete one that nothing uses.
- See what [loans](loans.md) come to, and open them. They count in net worth.
- See each [saving goal](goals.md) under `Set aside for goals`, and how much of each account is set aside. Its screen has the same address as an account's.

## How to get to it

- Choose the `Accounts` tab: `/accounts`.
- `Add an account` on that screen: `/accounts/new`.
- An account button in any form, then `Add an account`. With no accounts yet, the sheet opens on the form.
- An account on that screen: `/accounts/$id`.
- `Edit account` on the account's screen: `/accounts/$id/edit`.

## Driving it

- **Add a card.** Open `/accounts/new`, choose `Credit`, and type a `Name`. Set `How much do you owe now?` to 12500.50, `Credit limit` to 50000, `Statement day` to 25, and `Due day` to 15, then `Save`. `/accounts` shows the card at −₱12,500.50 with ₱37,499.50 available.
- **Add one from a form.** On `/entry`, type an amount, then add an account. The amount stays, and the new account is picked. In a bill that is ready to save, adding an account must not save the bill.
- **Pick one.** On `/loans/new`, choose `Choose an account`. The sheet lists `Cash and debit`, then `Credit cards`. The `Account` filter on `/transactions` also has `Saving goals` and `Loans`.
- **Correct the balance.** Open the card, choose `Update balance`, set `How much do you really owe?` to 13000, then `Save`. `Owed` shows ₱13,000, and the history gains `Balance corrected`, −₱499.50.
- **Enter a statement.** Choose the row that says `Enter your last statement`, `Nothing to pay`, or `Pay …`. Set `Statement balance` to 8000 and `Minimum due` to 500, then `Save`. The row shows `Pay ₱8,000 by` the due date.
- **Edit.** Choose `Edit account`, change the `Name` and choose a `Color`, then `Save`. The account's screen shows both, and so does its badge on Home.
- **Archive.** Correct the balance to 0, then choose `Edit account`, `Archive`, and `Archive` again to confirm. `Cancel` changes nothing. The account moves under `Archived (1)` on `/accounts`.
- **Restore.** Open `Archived (1)`, choose the account, then `Restore account`. `Update balance` comes back.
- **Delete.** Add an account by mistake, then choose `Edit account`, `Delete`, and `Delete` again. `/accounts` no longer lists it, and net worth goes back. One with entries stays, and says `It has transactions, so it can't be deleted`.
- **Android.** Open `spending-tracker://accounts/new`, type a `Name` and `Balance now` for a cash account, then `Save`. Accounts shows it, and net worth goes up by the same amount.
- **Saved data.** `query accounts:list '{"today":"2026-12-27"}'` returns balances in centavos. Money owed is negative.

## Gotchas

- `Archive` is disabled until the balance is ₱0.
- With no open accounts, web has two `Add an account` controls: a link and a button.
