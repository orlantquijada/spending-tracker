# Feature map

What people can do in the app, how they get there, and what proves it works. Read the file for each feature you change.

- [Sign in](sign-in.md)
- [Home](home.md)
- [Quick entry](entry.md)
- [Transfers and card payments](transfers.md)
- [Working offline](offline.md)
- [Accounts](accounts.md)
- [To do](to-do.md)
- [Recurring items](recurring.md)
- [Loans](loans.md)
- [Transactions](transactions.md)
- [Stats](stats.md)
- [Budgets](budgets.md)
- [Saving goals](goals.md)
- [Categories](categories.md)
- [Settings](settings.md)

## Keep it current

Update the map in the same pull request as the screen. `bun run check` fails if a web route isn't listed here. Each file has four parts:

1. **Sub-features:** each thing a person can do.
2. **How to get to it:** every way in, with its path in backticks.
3. **Driving it:** the steps, and what shows that each one worked.
4. **Gotchas:** what wastes time or gives a false result.

Leave out how the code works. Only write steps that you ran.
