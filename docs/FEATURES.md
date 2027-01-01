# Features

**Main goal:** know where your money goes, and which account it came from. If a feature slows down logging or hides that answer, change the feature.

The layout and flow follow [Spending Tracker by InnerGrow](https://apps.apple.com/ph/app/spending-tracker-budget-app/id1525179720), so its users feel at home. The name, icons, and artwork are our own.

## Who and where

- A few people use it. Each signs in with Google and sees only their own data.
- Android app, plus a web app that iPhone users add to their Home Screen.
- Pesos only. Days follow Manila time.
- New spending, income, and transfers save without internet, and sync later. The rest needs internet.

## Tabs

**Home, Accounts, To do, Transactions, Stats.** Settings, Budgets, and Saving open from Home.

## First version

### Quick entry

- Tap a category, type the amount, save.
- The keypad does math, such as `4+7`.
- Amount, category, and account are required. The date starts as today.
- The account starts as the one the sub-category usually uses, or the category if the sub-category is new. Before there is a habit, it starts as the last one used. Income starts on a credit card only if there is no other account.
- The accounts used most show as buttons, so changing the account takes one tap. The rest are in a list.
- Sub-category and note are optional.
- Spending and income both work this way. Each has its own categories.

### Categories

- New users get a starter list. They can add, rename, recolor, and archive.
- Sub-categories go one level deep, such as Food → Lunch.
- Archiving hides a category from entry. Old transactions keep it.
- Archiving, deleting, stopping, and skipping ask first, in a sheet.
- One that nothing uses can be deleted. So can an account, a saving goal, or a recurring item.

### Accounts

- Types: cash, debit (banks and e-wallets), and credit.
- Lists of accounts are grouped by kind: cash and debit, credit cards, saving goals, then loans.
- Any form that asks for an account can add one without leaving. The form keeps what you typed, and picks the new account.
- On the day you type a balance, the entry and transfer forms ask if it already includes what you're logging. If you added the account from that form, the answer starts as yes. Earlier days always count as included.
- Every account has a balance and a history showing the balance after each entry.
- Correcting a balance logs the old amount, new amount, and a note.
- Net worth sits at the top.

Credit cards also show:

| Detail | Source |
|---|---|
| Credit limit | Entered |
| Owed | Purchases minus payments |
| Available credit | Limit minus owed, minus installments not billed yet |
| Statement day and due day | Entered once |
| Statement balance | Estimated. The person can enter the bank's figure |
| Minimum due | Entered from the statement |
| When to pay | "Pay ₱8,450 by Jan 15" |

### Transfers

- Move money between accounts. Never counts as spending or income.
- A transfer can have a fee. The account that sends the money pays it on top, so ₱1,000 with a ₱15 fee takes ₱1,015. The fee is spending, under `Fees`.
- The fee starts as the last one between the same two accounts, and can be changed each time. It isn't one default per account, because it depends on where the money goes: GCash to a bank costs ₱15, but GCash to another GCash is free.
- Paying a card is a transfer from a bank to the card. The purchase already counted on the day it was made.

### Home

Shows the month's spending, two ways:

- **By category:** Food ₱8,200. Open it to see ₱5,000 from the credit card, ₱2,200 from GCash, and ₱1,000 cash.
- **By account:** Credit card ₱14,500. Open it to see Food, Shopping, and Transport.

### Transactions

- Search, edit, and delete. Filter by category, account, and month.

## Later versions

### Recurring items and bills

- Repeats daily, weekly, monthly, or on a custom interval.
- **Post automatically:** fixed amounts, such as Netflix or a salary. Posts even if nobody opens the app, exactly once per date, and is marked as recurring.
- **Ask first:** bills you pay yourself. The amount can vary. It waits in To do.
- An installment is a recurring item with a set number of payments.
- Paying a bill logs one transaction in the chosen account. "Pay" only records it. The app can't move real money.
- Editing a recurring item never changes what it already posted.

Example: a ₱2,400 electric bill paid by card logs ₱2,400 of Utilities spending and raises the card's owed amount. Paying the card later is a transfer, so nothing counts twice.

### To do

| Shows | Action |
|---|---|
| Overdue bills, and bills due in the next 7 days | Pay or skip |
| Card payments due | Pay the full, minimum, or another amount |
| Loan payments due, both ways | Record the payment |
| An account too low for its upcoming bills | Transfer money |
| Budgets over or almost used up | Open the budget |
| Saving goals falling behind | Add money |

Items leave once handled. The tab icon shows how many are left.

### Loans

- Track both directions: money lent and money borrowed.
- Each loan keeps the person, original amount and date, the account it came from, a due date or payment schedule, and a note.
- The payment log shows each payment's date, amount, account, and what's still owed after it.
- **Partial payments:** the unpaid part stays due. Money goes to the oldest unpaid amount first, then the next payment.
- A person's page totals all their loans.
- Repaying the loan amount is a transfer. Interest received is income, interest paid is spending, and a write-off is spending.
- The app doesn't calculate interest. The other person doesn't need an account and sees nothing.

### Budgets

- Weekly, monthly, or custom periods, for a category or sub-category.
- Show what's spent and what's left, now and in earlier periods. Home says how many are over or almost used up.

### Calendar and stats

- Calendar: income and spending per day.
- Stats: trend over time, top categories, and spending by account.

### Saving goals

- Target amount, optional end date, and progress bar.
- The money stays in its cash or debit account, set aside. So the account's balance still matches the bank, and shows how much is set aside and how much is left to spend.
- A new goal can start with money you already saved. You say which account has it.
- Adding or taking out money isn't spending, and has no fee. A goal shows how much it has in each account, and can't take out more than that.
- If you really move the money to another bank, take it out of the goal, log the transfer, then set it aside there.
- With an end date, the app splits what's left evenly over the months. A goal is behind when a month ends without its part.
- Home says how many are behind. The Accounts tab lists goals, but net worth doesn't add them, because their accounts already count. Entries can't use them.

### CSV export

- Exports every transaction from Settings, with its category and account. Web downloads the file. Android opens the share sheet.
- Adding up the amounts for one account gives its balance. So a transfer is two lines, one per account, and balance corrections are included. Money for a goal is one line, of type `Set aside`. Leave those out to add up to net worth.

### Hide amounts

- The eye beside the total on Home and Accounts hides every amount in the app. Tap it again to show them.
- A hidden amount reads `₱•••`, so its size doesn't show either. Bars and colors stay.
- An amount being typed or edited still shows.
- Each device keeps its own choice, and it lasts after a restart. Exports always have the real amounts.

### Theme

- Settings offers System, Light, and Dark. It starts as System, which follows the phone.
- Each device keeps its own choice, like the accent color.

### Accent color

- Settings offers six colors for main buttons, the open tab, this month's bar, and goal progress. It starts as green.
- Income stays green whatever the choice, so it never looks like a warning.
- Each device keeps its own choice, so it isn't in the database.

### App updates

- Android looks for a new version each time it opens or comes back, and downloads it. Home then shows **Restart to update**. Settings has the same button, and **Check for updates** before that. The web app doesn't need it, because it loads the newest version each time.

## Not planned

Bank sync, sharing, AI, receipt photos, CSV import, widgets, phone notifications, investments, other currencies, and paid plans.
