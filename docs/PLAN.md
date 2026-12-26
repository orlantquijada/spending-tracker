# Plan

What each feature does is in [FEATURES.md](FEATURES.md). Do the steps in order, and finish each on web and Android.

## 0. Setup

- [x] Repo, checks, and both apps with a sign-in screen
- [ ] Accounts and keys (below)
- [ ] Database schema, reviewed by the council, in `convex/schema.ts` and `docs/SCHEMA.md`

## 1. First version

- [ ] Categories, with the starter list
- [ ] Accounts, with card details, history, and adjustments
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

Orlan does these once. Keys go in `.env.local` files, which Git ignores.

1. **Clerk:** create an app at <https://dashboard.clerk.com> with Google as the only sign-in method. Then turn on the Convex integration. Copy the publishable key and the Frontend API URL.
2. **Convex:** run `bun run dev:backend` and create a project named `spending-tracker`. It stops until the next step is done.
3. **Connect them:** run `bunx convex env set CLERK_JWT_ISSUER_DOMAIN <Frontend API URL>`, then start `bun run dev:backend` again.
4. **App keys:** create `apps/web/.env.local` and `apps/mobile/.env.local` from [.env.example](../.env.example).
5. **Check:** run `bun run dev:web` and sign in. The page says "Connected".

Google sign-in on Android also needs its own setup in Clerk and Google Cloud. Do that with the first Android build, because it needs the app's signing fingerprint.
