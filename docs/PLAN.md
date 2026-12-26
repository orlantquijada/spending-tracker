# Plan

What each feature does is in [FEATURES.md](FEATURES.md). Do the steps in order, and finish each on web and Android.

## 0. Setup

- [x] Repo, checks, and both apps with a sign-in screen
- [x] Clerk, Convex, and Cloudflare (below)
- [ ] Production sign-in (below)
- [x] Database schema, reviewed by the council, in `convex/schema.ts` and [SCHEMA.md](SCHEMA.md). Each feature adds its own queries and mutations, following the rules there

## 1. First version

- [x] Categories, with the starter list
- [x] Accounts, with card details, history, and adjustments
- [ ] Quick entry for spending and income
- [ ] Transfers and card payments
- [ ] Home, by category and by account
- [ ] Transactions, with search and filters
- [ ] Put it on real phones, and log real spending for a week

## 2. Later versions

- [ ] Recurring items, bills, and To do
- [ ] Loans
- [ ] Budgets
- [ ] Calendar and stats
- [ ] Saving goals
- [ ] CSV export

## Accounts and keys

| Service | What it does | Where |
|---|---|---|
| Clerk | Google sign-in | "Spending Tracker" app, development instance |
| Convex | Database and server functions | `spending-tracker` project: dev is `hearty-robin-360`, production is `proper-toad-871` |
| Cloudflare Pages | Hosts the web app | `spending-tracker` project, live at <https://spending-tracker-aet.pages.dev> |

**On a new machine:** run `bun run dev:backend` to pick the existing Convex project. Then create `apps/web/.env.local` and `apps/mobile/.env.local` from [.env.example](../.env.example). The Clerk publishable key is public, and neither app uses its secret key.

**Deploys:** every push to `main` runs `bun run deploy` on Cloudflare. It updates Convex production, then builds the web app against it. Preview deploys stay off, because they would push unmerged code to production.

**Cloudflare settings:** `CONVEX_DEPLOY_KEY` (secret), `VITE_CLERK_PUBLISHABLE_KEY`, `BUN_VERSION`, and `NODE_VERSION`. The output folder is `apps/web/dist`.

### Before other people sign in

Clerk's development instance is for testing. Records belong to a Clerk user ID, so switching instances later would hide everyone's data. Do this before anyone logs real spending:

- [ ] Clerk production instance on our own domain, with its DNS records
- [ ] Google sign-in keys for that instance
- [ ] Android's signing fingerprint in Clerk and Google Cloud, with the first Android build
