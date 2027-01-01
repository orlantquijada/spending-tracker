# Sample household

What `app.ts sample` saves, and what the app must show for it. The totals are worked out by hand. If a screen disagrees, the screen is wrong: report it, and leave the total alone.

"Last month" is the month before the day you load it.

## Accounts

| Account | Balance | |
|---|---|---|
| BPI Savings | ₱40,000 | ₱3,000 set aside, ₱37,000 left to spend |
| GCash | ₱2,500.50 | |
| Wallet | ₱1,125 | Opened at ₱1,200, then ₱75 spent today |
| Visa | −₱6,480.25 | ₱31,519.75 available: 50,000 − 6,480.25 − 12,000 unbilled |
| Japan trip | ₱3,000 | In BPI Savings. A goal of ₱20,000 with no end date: ₱17,000 to go |
| Ana | ₱3,000 | A loan of ₱4,000 with no due date, ₱1,000 paid back |

Have ₱46,625.50, owe ₱6,480.25, net worth ₱40,145.25. The goal doesn't add to it.

## Last month

| Day | What | Account | Amount |
|---|---|---|---|
| 1 | Salary | BPI Savings | +30,000 |
| 2 | Home: Rent | BPI Savings | −12,000 |
| 3 | Loan | BPI Savings to Ana | 4,000 |
| 5 | Groceries | Visa | −3,250.75 |
| 8 | Transfer | BPI Savings to GCash | 2,000 |
| 10 | Food: Lunch | GCash | −185.50 |
| 12 | Transport: Commute | Wallet | −60 |
| 15 | Side job | GCash | +4,500 |
| 18 | Food: Dinner | Visa | −1,420 |
| 20 | Card payment | BPI Savings to Visa | 5,000 |
| 22 | Bills: Electricity | GCash | −2,145.25 |
| 25 | Set aside | Japan trip, in BPI Savings | +3,000 |
| 26 | Loan payment | Ana to BPI Savings | 1,000 |
| 28 | Food: Coffee | Wallet | −165 |

- **Spent ₱19,226.50, earned ₱34,500.** Home and Stats both show it.
- **By category:** Home ₱12,000, Groceries ₱3,250.75, Bills ₱2,145.25, Food ₱1,770.50, Transport ₱60.
- **By account:** BPI Savings ₱12,000, Visa ₱4,670.75, GCash ₱2,330.75, Wallet ₱225.
- **Transactions:** 14 rows.

## This month

One entry: Food: Snacks, ₱75 from Wallet, today. So spent ₱75, earned ₱0.

## Budgets

Both are monthly.

| Budget | This month | Last month |
|---|---|---|
| Food, ₱3,000 | ₱2,925 left | ₱1,229.50 left |
| Bills, ₱2,000 | ₱2,000 left | ₱145.25 over |

## To do and recurring items

- Internet, a ₱1,699 bill from BPI Savings, is due today and waits in To do. Visa waits there for its first statement.
- Netflix, ₱549, and Phone, ₱12,000 over 12 payments, go on Visa by themselves from the 1st of next month. Nothing has posted yet.

## CSV

23 rows under the heading. Each account's amounts add up to its balance above, and all of them but `Set aside` to ₱40,145.25.

| Type | Rows | Sum |
|---|---|---|
| Income | 2 | 34,500.00 |
| Spending | 8 | −19,301.50 |
| Transfer | 8 | 0.00 |
| Set aside | 1 | 3,000.00 |
| Adjustment | 4 | 24,946.75 |
