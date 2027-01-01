# Settings

Opens the less common screens, and signs out.

## Sub-features

- Open Categories and Recurring items.
- Export every transaction to a CSV file.
- Pick a theme: System, Light, or Dark. Each device keeps its own.
- Pick an accent color. Each device keeps its own.
- Check for updates, and restart into a new version. Android only.
- See which account is signed in, and sign out.

## How to get to it

- The gear on Home: `/settings`.

## Driving it

- **Open Categories.** Choose `Categories`. The list opens on `Spending`.
- **Export on web.** Choose `Export to CSV`. `preview_status` lists the download and its path. Read it with a CSV parser: the `Amount` of each `Account` adds up to its balance in `query accounts:list`.
- **Export on Android.** Choose `Export to CSV`. The share sheet shows `spending-tracker-<date>.csv`. To read the file, run `adb -s <serial> exec-out run-as com.orlan.spendingtracker cat cache/<name>`.
- **Pick a theme.** Set the device to light, then choose `Dark` under `Theme`. Everything turns dark, along with the status bar, `Sign out?`, and the date picker, and stays dark after a restart. Choose `System`, and it turns light again. Then change the device's own setting, and the app follows.
- **Pick an accent color.** Choose `Violet` under `Accent color`. The open tab, `Save`, and goal bars turn violet, and stay violet after a restart. In `/transactions`, `+₱30,000` for Salary stays green.
- **Check for updates on Android.** `expo-updates` is off in the debug build, so there the button only shows its error. To test it, build `assembleRelease` with `updates.url` in `app.json` set to a local server, the Clerk stub from `metro.config.js`, and `usesCleartextTraffic` in the manifest. Don't commit those changes. After a download, the row says `Restart to update`, here and on [Home](home.md). To check the other way in, leave the app, publish to the local server, and come back: Home shows the row without a tap.

## Gotchas

- Settings itself shows no accent, so go back to a tab to see the change.
- A new person's export has only the heading line.
- With a [waiting entry](offline.md), `Sign out?` says it can't save until you sign in again.
- Signing out does nothing here, because Clerk is replaced. Test it on the live site.
