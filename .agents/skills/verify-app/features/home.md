# Home

Shows the categories as colored tiles, and starts an entry from one.

## Sub-features

- See every category that isn't archived, `Spending` or `Income`.
- Log an entry from a category's tile.
- Open Settings.

## How to get to it

- Open the app: `/`.
- Choose the `Home` tab.

## Driving it

- **New person.** Run `up` with a new `VERIFY_USER`, then open `/`. The 12 starter tiles show, from `Food` to `Other`. `query categories:list` returns 43 rows, and still 43 after a reload.
- **Open a tile.** Click `Food`. [Quick entry](entry.md) opens with `Food` chosen.
- **Android start.** Relaunch the app. The splash screen goes away, and the tiles show.

## Gotchas

- A category is also named `Home`, so `Home` matches a tile and the tab.
