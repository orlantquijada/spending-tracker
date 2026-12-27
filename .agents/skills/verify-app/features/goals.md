# Saving goals

Sets money aside for something, and shows how close it is. A goal is an account, so money goes in and out as transfers.

## Sub-features

- See each goal's progress, and what's left or how far behind it is.
- Add one with a target and an optional end date.
- Add or take out money.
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
- **Add money.** Choose `Add money`, then `This month ₱20,000`, then `Save`. The goal says `On track`. The account it came from goes down by as much, and net worth and Home's `Spent` stay the same.
- **Take out.** Choose `Take out`, then an account. More than it holds shows `That's more than the goal has`, and saves nothing.
- **Behind.** A new goal can't be behind, so set its `plan.date` a few months back in your own test database. The goal says `₱17,500 behind` in red, Home says `1 behind`, and To do shows it.
- **Same name.** Rename a goal to another open one's name. A message says `Japan trip already exists`.
- **Archive.** Take everything out, then choose `Archive`, and `Archive` again. The goal moves under `Archived (1)` on Accounts. `Restore goal` brings it back.
- **Delete.** Choose `Edit goal`, `Delete`, and `Delete` again. `/goals` opens without it. One that ever held money can only be archived.
- **Saved data.** `query accounts:list '{"today":"2026-12-27"}'` returns goals too, with `target` and `plan` in centavos.

## Gotchas

- Quick entry and recurring items don't offer goals. Only transfers do.
- On Android, an error from the server also opens the dev build's own error bar over the tabs. Dismiss it.
