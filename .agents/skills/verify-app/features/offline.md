# Working offline

Saves new spending, income, and transfers on the phone without internet, and sends them once it's back.

## Sub-features

- See the tabs as they were when last online, even after a restart.
- Log spending, income, or a transfer.
- See what's waiting to save, and delete it.
- See why the server refused one, then try again or delete it.

## How to get to it

- Turn on airplane mode, on Android. A notice shows at the top of every tab.
- `Waiting to save`, above the days in `/transactions`. The notice opens it.

## Driving it

- **Set up.** Open the app online first, so it saves a copy. Then run `a settings airplane on`. Within about 3 seconds, `You're offline` shows.
- **Log offline.** Log as in [Quick entry](entry.md) and [Transfers](transfers.md). The form closes at once. The notice counts the entry, and `/transactions` lists it as `Waiting`. Totals and balances don't include it yet.
- **Restart offline.** Close the app, then open it. Home shows in about 9 seconds with the last amounts, and the entry still waits.
- **Delete a waiting entry.** Choose it, then `Delete`. It leaves the list and never reaches the server.
- **Reconnect.** Run `a settings airplane off`. After about 10 seconds the notice goes away. Each entry shows once in `query transactions:list`, and the totals include it.
- **Refused.** Log `Gifts` offline, and delete the category `Gifts` on web. Reconnect. The notice says `1 entry couldn't be saved`, and the entry says `Not saved`. Choose it to see why. `Try again` fails the same way, and `Delete` removes it.
- **Needs internet.** Offline, delete a sub-category in Settings. `You're offline. Connect to the internet and try again.` shows, and nothing changes.

## Gotchas

- Everything but Metro is cut off in airplane mode, so the debug build still restarts.
- `agent-device` can't match `Delete` in the sheet by name. Press it by its `@e` reference from a snapshot.
- A refused entry opens React Native's own error bar in the debug build. Tapping it covers the app.
- The stub needs the database to answer before it gives a token, as Clerk does. Starting offline with the real Clerk needs a person.
