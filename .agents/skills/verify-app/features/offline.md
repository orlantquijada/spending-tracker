# Working offline

Saves new spending, income, and transfers on the device without internet, and sends them once it's back.

## Sub-features

- See the tabs as they were when last online, even after a restart.
- Log spending, income, or a transfer.
- See what's waiting to save, and delete it.
- See why the server refused one, then try again or delete it.

## How to get to it

- Turn on airplane mode. A notice shows at the top of every tab.
- `Waiting to save`, above the days in `/transactions`. The notice opens it.

## Driving it

- **Set up.** Open the app online first, so it saves a copy. Then run `a settings airplane on`. Within a second, `You're offline` shows.
- **Log offline.** Log as in [Quick entry](entry.md) and [Transfers](transfers.md). The form closes at once. The notice counts the entry, and `/transactions` lists it as `Waiting`. Totals and balances don't include it yet.
- **Restart offline.** Close the app, then open it. Home shows in about 9 seconds with the last amounts, and the entry still waits.
- **Delete a waiting entry.** Choose it, then `Delete`. It leaves the list and never reaches the server.
- **Reconnect.** Run `a settings airplane off`. Within about 3 seconds the notice goes away. Each entry shows once in `query transactions:list`, and the totals include it.
- **Refused.** Log `Gifts` offline, and delete the category `Gifts` on web. Reconnect. The notice says `1 entry couldn't be saved`, and the entry says `Not saved`. Choose it to see why. `Try again` fails the same way, and `Delete` removes it.
- **Web.** Only a build works offline, because `app.ts up` has no service worker. In `apps/web`, run `bunx vite build --configLoader runner --config ../../.agents/skills/verify-app/vite.config.ts`, then `bunx vite preview` with the same two flags and `--port <port>`. The `preview_*` tools can't go offline, so drive it with a Playwright script and `context.setOffline(true)`, in Chromium and WebKit. The steps above give the same results.
- **Reconnect while typing, on web.** Open `/transfer` offline and type an amount, then reconnect. The amount stays. After `Close`, the page reloads once and syncs.
- **New version, on web.** Build again while the page is open, then open it once. It shows the new version, and offline it still does.
- **Weak signal, on web.** Stop the server with `kill -STOP`. The page opens in about 3 seconds from its saved copy.
- **Sign-in blocked, on web.** Block Clerk's address, but stay online. Entries wait, and other saves say that you're offline. After 15 seconds, unblock it and come back to the tab: the page reloads once.
- **Broken page, on web.** Replace the served `index.html` with any other page, and open the app. Then go offline: the saved app still opens.
- **Sign out offline.** Choose `Sign out` in Settings. It says to connect first, and the saved numbers stay.
- **Change networks, on Android.** Run `a settings wifi off` while online. The app moves to mobile data within a second, and a save goes through.
- **Needs internet.** Offline, delete a sub-category in Settings. `You're offline. Connect to the internet and try again.` shows, and nothing changes.

## Gotchas

- On web, the page has to load online once before it opens offline.
- Everything but Metro is cut off in airplane mode, so the debug build still restarts.
- Wait 8 seconds between airplane mode changes. The emulator can still be online right after one.
- `agent-device` can't match `Delete` in the sheet by name. Press it by its `@e` reference from a snapshot.
- A refused entry opens React Native's own error bar in the debug build. Tapping it covers the app.
- The stub needs the database to answer before it gives a token, as Clerk does. Reconnecting while signed in with the real Clerk needs a person.
