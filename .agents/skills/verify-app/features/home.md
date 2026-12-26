# Home

Shows the spending categories as colored tiles.

## Sub-features

- See every spending category that isn't archived.
- Open a category from its tile.
- Open Settings.

## How to get to it

- Open the app: `/`.
- Choose the `Home` tab.

## Driving it

- **New person.** Run `up` with a new `VERIFY_USER`, then open `/`. The 12 starter tiles show, from `Food` to `Other`. `query categories:list` returns 43 rows, and still 43 after a reload.
- **Open a tile.** Click `Food`. The category's screen opens, titled `Food`.
- **Android start.** Relaunch the app. The splash screen goes away, and the tiles show.

## Gotchas

- A category is also named `Home`, so `Home` matches a tile and the tab.
