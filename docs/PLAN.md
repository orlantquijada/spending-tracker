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

- [x] Recurring items, bills, and To do
- [x] Loans

**Seeing and planning**

- [x] CSV export
- [x] Calendar and stats
- [x] Budgets
- [x] Saving goals

**Offline**

- [x] New spending, income, and transfers on Android
- [ ] The same on web

## Accounts and keys

| Service | What it does | Where |
|---|---|---|
| Clerk | Google sign-in | "Spending Tracker" app, development instance |
| Convex | Database and server functions | `spending-tracker` project: dev is `hearty-robin-360`, production is `proper-toad-871` |
| Cloudflare Pages | Hosts the web app | `spending-tracker` project, live at <https://spending-tracker-aet.pages.dev> |

**On a new machine:** run `bun run dev:backend` to pick the existing Convex project. Then create `apps/web/.env.local` and `apps/mobile/.env.local` from [.env.example](../.env.example). The Clerk publishable key is public, and neither app uses its secret key.

**Deploys:** every push to `main` runs `bun run deploy` on Cloudflare. It runs `check`, `typecheck`, and `test`, updates Convex production, then builds the web app against it. If a step fails, the rest don't run, and the live app stays as it was. Preview deploys stay off, because they would push unmerged code to production.

**Cloudflare settings:** `CONVEX_DEPLOY_KEY` (secret), `VITE_CLERK_PUBLISHABLE_KEY`, `BUN_VERSION`, and `NODE_VERSION`. The output folder is `apps/web/dist`.

**Sign-in stays on Clerk's development instance.** Only family and friends use the app, so this is a decision, not a to-do. Real data is safe there, because it lives in Convex production. Clerk calls this setup less secure than production, and caps it at 100 users. Records belong to a Clerk user ID, so moving to a production instance later means rewriting `userId` on every record.

**Android app for phones:** `bun run build:apk` builds it on the live database and saves it as `~/Downloads/spending-tracker.apk`. It signs with `~/.android/spending-tracker.jks` and its `.pass` file, which aren't in Git. Back up both, because phones only accept updates signed with that key.

**Android updates:** installed apps download new versions of our own code by themselves, from the `spending-tracker` project on Expo's free plan. They download one when the app opens, and show it the next time the app starts. **Check for updates** in Settings does both right away.

- **After merging a change that affects Android:** wait for Cloudflare to finish, then run `bun run publish:update` on an up-to-date `main`. It stops if the live server doesn't have that commit yet, because the new app may need it.
- **When it says native code changed:** run `bun run build:apk`, and send people the new file. This happens after adding or upgrading a native package, or changing `app.json` or the icon. Installed apps ignore updates that need different native code.
- **To undo an update:** run `bunx eas-cli@28.5.0 update:rollback` in `apps/mobile`. Or revert the change on `main` and publish again.

Older apps keep running until they update, so the server must keep working with them. Publishing from Cloudflare is possible, but it would store an Expo token there.

## Backups

Once a day, Orlan's Mac saves the live database to `~/Backups/spending-tracker/<date>.zip`, outside the repo and readable only by Orlan. The free Convex plan allows this. The files hold people's spending, so never upload them.

- **Schedule:** `launchd` runs [backup.sh](../scripts/backup.sh) every hour, at sign-in, and after sleep. It stops at once if today's copy exists.
- **Clean-up:** the newest 90 copies stay. Old ones are deleted only after a new one passes its checks.
- **Failures:** the Mac shows a warning when the newest copy is over 36 hours old. The reason is in `~/Library/Logs/spending-tracker-backup.log`. It uses the Convex sign-in on the Mac, so `bunx convex login` fixes an expired one.

The job runs from the main checkout in `~/Work/spending-tracker`. To set it up:

```sh
cp scripts/com.spending-tracker.backup.plist ~/Library/LaunchAgents/
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.spending-tracker.backup.plist
```

**To restore a copy:** this replaces everything in the database, so only Orlan decides to do it on production. First save what's there now, with `bunx convex export --deployment <name> --path before-restore.zip`. Then:

```sh
bunx convex import --deployment <name> --replace-all ~/Backups/spending-tracker/<date>.zip
```

`<name>` is `proper-toad-871` for production. To practice, use a new one from `app.ts database` in the `verify-app` skill, and delete it in the Convex dashboard afterward, because it holds real data. Copies hold only data. The code comes from Git, and `CLERK_JWT_ISSUER_DOMAIN` is set with `bunx convex env set`.
