# Saving goals

Sets money aside for something, and shows how close it is. The money stays in its cash or debit account. A goal is stored as an account, and money goes in and out on the transfer form.

## Sub-features

- See each goal's progress, and what's left or how far behind it is.
- Add one with a target, an optional end date, and money already saved.
- Add or take out money, and see which accounts have it.
- Change its name, target, or end date.
- Archive an empty one, and restore it.
- Delete one that never held money.

## How to get to it

- Choose `Saving goals` on [Home](home.md): `/goals`. Then `Add goal`: `/goals/new`.
- Choose a goal, there or on [Accounts](accounts.md): `/accounts/$id`. Then `Edit goal`: `/accounts/$id/edit`.
- Choose a goal that's behind in [To do](to-do.md). It opens the transfer.

## Driving it

- **New person.** Home's row says `Save up for something`. `Saving goals` has only an `Add goal` button under its text.
- **Add.** Set a target of 120000, choose `By a date`, and pick a day six months from today. The form says `Add ₱20,000 a month to reach it in time.` After `Save`, the goal's screen opens, with `Add ₱20,000 by` a date a month away.
- **Already saved.** Add a goal with a target of 100000, and `Already saved (optional)` of 20000. `Save` stays off until you choose an account under it. The picker shows only cash and debit. With `By a date`, the monthly amount covers only the other ₱80,000. After `Save`, the goal has ₱20,000 and says which account it's in. Its history says `Set aside in` that account. The account's balance and net worth stay the same, and the account says `₱20,000 set aside`. A credit card added from the picker saves nothing, and a message says `Choose a cash or debit account`.
- **Add money.** Choose `Add money`. The title is `Set aside`, there's no `Fee`, and a line says the money stays in that account. Choose `This month ₱20,000`, then `Save`. The goal says `On track`. The account's balance, net worth, and Home's `Spent` stay the same. The account's screen says how much is set aside and left to spend.
- **Correct the balance.** With money set aside, choose `Update balance` on that account and type the bank's figure. The balance is that figure, and what's set aside stays.
- **Take out.** Choose `Take out`. `To` starts as the account with the most, and its list has only accounts with this goal's money. More than one has shows `That's more than the goal has in that account`, and saves nothing.
- **A card.** On `/transfer`, choose a goal for `To`. `From` then lists only cash and debit.
- **Behind.** A new goal can't be behind, so set its `plan.date` a few months back in your own test database. The goal says `₱17,500 behind` in red, Home says `1 behind`, and To do shows it.
- **Same name.** Rename a goal to another open one's name. A message says `Japan trip already exists`.
- **Archive.** Take everything out, then choose `Archive`, and `Archive` again. The goal moves under `Archived (1)` on Accounts. `Restore goal` brings it back.
- **Delete.** Choose `Edit goal`, `Delete`, and `Delete` again. `/goals` opens without it. One that ever held money can only be archived.
- **Saved data.** `query accounts:list '{"today":"2026-12-27"}'` returns goals too, with `target` and `plan` in centavos.

## Gotchas

- Quick entry and recurring items don't offer goals. Only transfers do.
- On Android, an error from the server also opens the dev build's own error bar over the tabs. Dismiss it.
- On Android, an empty amount field's label is `0`, for both `Target` and `Already saved (optional)`. Fill them by their order in a snapshot.
