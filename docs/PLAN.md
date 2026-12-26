# Plan

What each feature does is in [FEATURES.md](FEATURES.md). Do the steps in order, and finish each on web and Android.

## 0. Setup

- [x] Repo, checks, and both apps with a sign-in screen
- [x] Clerk, Convex, and Cloudflare (below)
- [x] Database schema, reviewed by the council, in `convex/schema.ts` and [SCHEMA.md](SCHEMA.md). Each feature adds its own queries and mutations, following the rules there

## 1. First version

- [x] Categories, with the starter list
- [x] Accounts, with card details, history, and adjustments
- [x] Quick entry for spending and income
- [x] Transfers and card payments
- [x] Home, by category and by account
- [x] Transactions, with search and filters
- [ ] Put it on real phones, and log real spending for a week

## 2. Later versions

Two agents can work side by side, one on each list. Each list goes in order.

**Money that repeats**

- [ ] Recurring items, bills, and To do
- [ ] Loans

**Seeing and planning**

- [x] CSV export
- [x] Calendar and stats
- [ ] Budgets
- [ ] Saving goals

## Accounts and keys

| Service | What it does | Where |
|---|---|---|
| Clerk | Google sign-in | "Spending Tracker" app, development instance |
| Convex | Database and server functions | `spending-tracker` project: dev is `hearty-robin-360`, production is `proper-toad-871` |
| Cloudflare Pages | Hosts the web app | `spending-tracker` project, live at <https://spending-tracker-aet.pages.dev> |

**On a new machine:** run `bun run dev:backend` to pick the existing Convex project. Then create `apps/web/.env.local` and `apps/mobile/.env.local` from [.env.example](../.env.example). The Clerk publishable key is public, and neither app uses its secret key.

**Deploys:** every push to `main` runs `bun run deploy` on Cloudflare. It updates Convex production, then builds the web app against it. Preview deploys stay off, because they would push unmerged code to production.

**Cloudflare settings:** `CONVEX_DEPLOY_KEY` (secret), `VITE_CLERK_PUBLISHABLE_KEY`, `BUN_VERSION`, and `NODE_VERSION`. The output folder is `apps/web/dist`.

**Sign-in stays on Clerk's development instance.** Only family and friends use the app, so this is a decision, not a to-do. Real data is safe there, because it lives in Convex production. Clerk calls this setup less secure than production, and caps it at 100 users. Records belong to a Clerk user ID, so moving to a production instance later means rewriting `userId` on every record.

**Android app for phones:** `bun run build:apk` builds it on the live database and prints the file's path. It signs with `~/.android/spending-tracker.jks` and its `.pass` file, which aren't in Git. Back up both, because phones only accept updates signed with that key.
