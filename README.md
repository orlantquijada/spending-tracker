# Spending Tracker

Shows where your money goes, and which account it came from. An Android app and a phone-sized web app for iPhone users, on one Convex backend.

[Features](docs/FEATURES.md) · [Plan](docs/PLAN.md) · [Glossary](GLOSSARY.md)

## Layout

```text
apps/mobile/   Expo app, Android only
apps/web/      Vite app, phone layout only
convex/        database, server functions, and their tests
shared/        plain logic and design tokens both apps use
```

## Development

First time: follow [Accounts and keys](docs/PLAN.md#accounts-and-keys), then run from the repo root:

```sh
mise trust && mise install
bun install
bun run dev:backend                  # Convex
bun run dev:web                      # web app
bun run --cwd apps/mobile android    # Android development build
```

Expo Go doesn't work, because the Clerk sign-in screen is native.

## Deploys

Merging to `main` deploys Convex and the web app through Cloudflare Pages. Details are in [the plan](docs/PLAN.md#accounts-and-keys).

## Checks

```sh
bun run check
bun run typecheck
bun run test
bun run test:deep   # after money changes: many more random cases
```

`bun run fix` formats and fixes lint. `bun run tokens` updates the web colors after you edit `shared/tokens.ts`.
