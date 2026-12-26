# Spending Tracker

Read [docs/FEATURES.md](docs/FEATURES.md) for what to build and [docs/PLAN.md](docs/PLAN.md) for what's next. Use the words in [GLOSSARY.md](GLOSSARY.md).

## Where code goes

- `shared/`: money math, dates, form logic, and design tokens. No React Native, DOM, or Convex server imports.
- `convex/`: every record has a `userId` from `requireUserId`. Check that referenced records belong to the same user before writing. Never accept a user ID from a client.
- `apps/mobile` and `apps/web`: separate UI. Matching components use the same file name in both, such as `keypad.tsx`.
- Finish a feature on web and Android before you start the next one, and check it off in the plan.

## Rules

- Amounts are whole centavos, never floats.
- Transaction dates are `"YYYY-MM-DD"` strings in Asia/Manila, not timestamps.
- Android only: no `.ios.tsx` files. iPhone users get the web app.
- Web is one phone-width column. No desktop layout.
- Copy Spending Tracker's layout and flow, never its name, icons, or artwork.
- Tautological tests are harmful. Test money math and ownership.

## Reference repo

`/Users/orlanquijada/Work/money-manager-v2` uses the same stack and layout. Look there for working examples such as the keypad, date keys, and offline queue. Don't edit it, and don't copy its product decisions.

## Dependencies

- Shared versions live in the `catalog` in the root `package.json`. Packages list them as `"catalog:"`.
- `expo install --fix` replaces `"catalog:"` with a version in `apps/mobile/package.json`. Move the new version into the catalog and set it back.
