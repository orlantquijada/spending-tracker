# Loans

Keeps track of money lent or borrowed: who it's with, what's still owed, and when it's due.

## Sub-features

- Add a loan, lent or borrowed, with no due date, one date, or even payments.
- See what you're owed and what you owe, in total. Only the ways that have money show.
- See everyone with a loan, and what all of theirs come to. Settled ones fold away.
- See a loan's due dates, what's paid of each, and its payment log.
- Record a payment, whole or partial, with or without interest.
- Write off part or all of a loan. For money you borrowed, it's `Mark as forgiven`.
- Edit a loan's person, amount, account, dates, and note, or delete it.

## How to get to it

- `Loans` on the Accounts tab: `/loans`.
- `Add a loan` there or on a person's page: `/loans/new`, with `?person=` for a person.
- A person on that screen: `/loans/person`, with `?name=`.
- A loan on a person's page: `/loans/$id`.
- `Edit loan` on the loan's screen, or its first row in the log or in Transactions: `/loans/$id/edit`.
- `Record a payment` on the loan's screen, or the loan in To do: `/loans/$id/pay`. `Write off` adds `?writeOff=true`.

## Driving it

- **Nobody yet.** `/loans` says `Keep track of money you lend or borrow`.
- **Lend.** On `/loans/new`, enter Ana and 10000, choose a bank, and set `Lent on` to two weeks ago. Choose `Payments`, 3 of them, every 1 `Week`, from a week ago. It says `2 payments of ₱3,333.33, then ₱3,333.34`. After `Save`, `/loans` says `₱6,666.66 was due` in red, because two dates have come.
- **Pay part, with interest.** Choose `Record a payment`. Enter 5100 with 100 of interest, then `Save`. The bank gains ₱5,100, and the loan goes down to ₱5,000. The log shows `Interest` ₱100, and `Payment` ₱5,000 with `₱5,000 left`. Only the interest counts as income.
- **Pay too much.** Enter more than what's owed. It says how much is owed, and `Save` stays off until the rest is entered as interest.
- **Write off.** Choose `Write off`, enter 1000, and choose a category. The loan goes down by ₱1,000, Home shows it as spending, and no bank changes.
- **Edit.** Lower the amount below what's paid. It says `Payments can't be more than the loan`. A higher one splits evenly over the same dates.
- **Undo a payment.** Choose it in the log, then `Delete` twice. Its interest goes too, and the bank and the loan go back.
- **Delete.** On `Edit loan`, choose `Delete loan`, then `Delete`. With payments in it, it says `Delete the loan's payments first`.
- **Borrow.** Choose `I borrowed`. The account gains the money, the loan shows `You owe`, and net worth stays the same.
- **Saved data.** `query accounts:list '{"today":"2026-12-27"}'` has each loan: above zero when lent, and below when borrowed.

## Gotchas

- Lending on a date before the bank's last balance correction doesn't lower the bank. The correction takes the change instead.
- Loans don't show when choosing an account for entries, transfers, or recurring items.
- On Android, the confirmation button is `DELETE`.
