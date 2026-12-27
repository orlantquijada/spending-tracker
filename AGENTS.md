# Spending Tracker

Read [docs/FEATURES.md](docs/FEATURES.md) for what to build and [docs/PLAN.md](docs/PLAN.md) for what's next. Use the words in [GLOSSARY.md](GLOSSARY.md).

## Working without Orlan

Orlan is hands-off here. A handful of people use the app.

- Decide the details yourself. Pick the simplest option that serves the main goal, and record choices that matter in `docs/`.
- If a change can be reverted, open a pull request, run the checks, and squash merge it yourself.
- Ask only when it can't be undone or only Orlan can do it: deleting or rewriting real user data, spending money, exposing data or secrets, or signing in to an account.
- Keep reports short: what now works, and anything only Orlan can do.

## Where code goes

- `shared/`: money math, dates, form logic, and design tokens. No React Native, DOM, or Convex server imports.
- `convex/`: every record has a `userId` from `requireUserId`. Check that referenced records belong to the same user before writing. Never accept a user ID from a client. Only `convex/ledger.ts` writes transactions and balances. The other rules are in [docs/SCHEMA.md](docs/SCHEMA.md).
- `apps/mobile` and `apps/web`: separate UI. Matching components use the same file name in both, such as `keypad.tsx`.
- Finish a feature on web and Android before you start the next one, and check it off in the plan.

## Rules

- Amounts are whole centavos, never floats.
- Transaction dates are `"YYYY-MM-DD"` strings in Asia/Manila, not timestamps.
- Android only: no `.ios.tsx` files. iPhone users get the web app.
- Web is one phone-width column. No desktop layout.
- No effects or timers. Lint allows them only in the files listed in the last override in `biome.jsonc`. Add a file there only when nothing else works, never a `biome-ignore`.
- `bun run check` also stops unused files, exports, and packages (`knip.jsonc`), Convex functions without `requireUserId`, and money writes outside `convex/ledger.ts` (`lint/*.grit`). Delete unused code instead of ignoring it. Knip can't see unused exports in `convex/`, so check those by hand.
- Don't cast with `as`. Fix the type where it starts. On web, `toId` turns text from an address into an ID.
- When Orlan corrects a repeated mistake, block it with a lint rule or check if one can catch it. Write a rule here only if none can.
- Copy Spending Tracker's layout and flow, never its name, icons, or artwork.

## Tests

Tautological tests are banned. Keep a test only if it fails on a realistic bug that no other test catches.

- Test money math, ownership, dates, and retries.
- Don't test config, constants, types, libraries, or mocks, or that a screen renders.
- Don't work out the expected answer the way the code does. Write it by hand, or use a simpler model.
- Before you add a test, break the code and check that only the new test fails. If another test already fails, don't add it.
- Prefer one more line in an existing test to a new test.

## Verifying screens

If a change affects what people see or do, run it with the `verify-app` skill on web and Android before you merge. Put screenshots in the pull request, and update the skill's feature map in the same one. Passing tests don't replace this.

## Reviewing money changes

For changes to `convex/ledger.ts`, `convex/recurring.ts`, `shared/due.ts`, or `shared/dates.ts`:

1. Run `bun run test` and `bun run test:deep`. The `*.property.test.ts` files compare the code with simple models over random steps.
2. A failure prints its seed and the shortest steps that cause it. Repeat it with `FC_SEED=<seed> bun run test:deep`. If the amount is wrong, fix the code, not the model.
3. For a new rule, add it to the model. Then break the code on purpose, and check that the test fails.
4. Once these pass, one review round is enough. List rare cases under Known gaps in [docs/SCHEMA.md](docs/SCHEMA.md) instead of chasing them.

## Reference repo

`/Users/orlanquijada/Work/money-manager-v2` uses the same stack and layout. Look there for working examples such as the keypad, date keys, and offline queue. Don't edit it, and don't copy its product decisions.

## GitHub

The repo is on the personal account, and `gh` defaults to the work one. Prefix commands with `GH_TOKEN=$(gh auth token --user orlantquijada)`. Don't switch the active account.

## Dependencies

- Shared versions live in the `catalog` in the root `package.json`. Packages list them as `"catalog:"`.
- `expo install --fix` replaces `"catalog:"` with a version in `apps/mobile/package.json`. Move the new version into the catalog and set it back.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
