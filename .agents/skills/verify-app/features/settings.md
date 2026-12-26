# Settings

Opens the less common screens, and signs out.

## Sub-features

- Open Categories and Recurring items.
- Export every transaction to a CSV file.
- See which account is signed in, and sign out.

## How to get to it

- The gear on Home: `/settings`.

## Driving it

- **Open Categories.** Choose `Categories`. The list opens on `Spending`.
- **Export on web.** Choose `Export to CSV`. `preview_status` lists the download and its path. Read it with a CSV parser: the `Amount` of each `Account` adds up to its balance in `query accounts:list`.
- **Export on Android.** Choose `Export to CSV`. The share sheet shows `spending-tracker-<date>.csv`. To read the file, run `adb -s <serial> exec-out run-as com.orlan.spendingtracker cat cache/<name>`.

## Gotchas

- A new person's export has only the heading line.
- Signing out does nothing here, because Clerk is replaced. Test it on the live site.
