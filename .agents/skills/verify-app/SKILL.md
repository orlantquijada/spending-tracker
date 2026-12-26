---
name: verify-app
description: Run Spending Tracker on web and Android signed in as a test user, and prove a change works with screenshots and saved data. Use before opening a pull request that changes a screen or a Convex function a screen calls, and to reproduce a bug.
---

# Verify the app

`bun .agents/skills/verify-app/app.ts` runs this checkout's code against the development database, signed in as a test user. Run it with no arguments for help.

## Launch

- **Web:** `app.ts up`. It copies missing env files from the main checkout, starts on a free port, and prints the address once it can sign in.
- **Android:** run `app.ts up`, open an emulator, then `app.ts android <serial>`. It prints the link that opens the app. If the app stops loading, run it again: it restarts Metro if Metro died.
- **Android build:** the emulator needs a debug build with this checkout's native packages. Build one, or set `VERIFY_APK` to one that another checkout built:

  ```sh
  cd apps/mobile && bunx expo prebuild -p android --no-install && cd android &&
    ANDROID_HOME=~/Library/Android/sdk JAVA_HOME=$(mise where java@21) \
    ./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a \
    -Dorg.gradle.jvmargs="-Xmx4g -XX:MaxMetaspaceSize=1g"
  ```

- **Changed Convex functions:** run `bunx convex dev --once` to push them. If other agents are working too, run `app.ts database` first, once per worktree. Checkouts share the development database until then, so another agent's push can replace yours.

`.env.clerk.local` holds `CLERK_SECRET_KEY`, the development key. If the main checkout doesn't have it, ask Orlan with a secure input. Never print it.

## Doctor

Run `app.ts doctor` first whenever something looks wrong. It checks the server, the sign-in, and that this is the development database, and it shows which code is running.

## Drive

Read [features/README.md](features/README.md), then the files for what you changed. Follow every way in that they list.

- **Web:** open the page with the `preview_*` tools at 390 by 844. Then run a whole flow in one `preview_evaluate` call with `ui`, which `app.ts` adds to the page:

  ```js
  (async () => {
    await ui.tap("Food", "1", "2", "5");
    await ui.type("Note", "Lunch");
    await ui.tap("Save", "Accounts");
    return await ui.see("Net worth");
  })()
  ```

  `tap` takes a control's whole name, or its first words if only one control starts with them. Like a finger, it fails when the control is disabled, hidden, or covered. `see` waits for text, then returns everything on the screen. `ui.open("/settings")` changes screens. Each step waits up to 4 seconds, and a call stops at 15. `preview_snapshot` returns about 20 times more text, so save it for screenshots and for what `ui` can't do.
- **Android:** use the `agent-device` command from `device_open`. Open screens with `spending-tracker://<path>`. Chain a whole flow in one shell call, and it stops at the first step that fails:

  ```sh
  a() { <agent-device> "$@"; }
  see() { a wait text "$1" >/dev/null && a snapshot -i | grep -oE '\] "[^"]{2,}".*'; }
  a press 'role=button label="Food, ₱0"' && a press 'role=button label="1"' &&
    a fill 'label="Add a note" editable=true' "Lunch" && a press 'role=button label="Save"' &&
    see "Where it went" && a press 'role=group label="Accounts"' && see "Net worth"
  ```

  A name alone often matches both a control and its text, and then nothing happens. So add `role=button`, `role=group` for a tab, or `editable=true` for a field.
- **Several web screens at once:** open `/__grid?p=light:/settings&p=dark:/`.

**Sample data:** `app.ts sample` fills a new test user with a small household. [sample.md](sample.md) has the amounts each screen must show. It's only background: do what you're proving by hand, on top of it.

Check light and dark, a long name, and the empty state. For the empty state, start with a new `VERIFY_USER=<name>`.

## Evidence

- Act as a user would. Don't call mutations directly to set up what you're proving.
- Show the action and its result, not only the last screen.
- Read saved data back with `app.ts query <name>`, such as `query categories:list`.
- Save screenshots in `.verify/evidence`, and attach them to the pull request.
- If you couldn't check something, say so.

## Clean up

`app.ts down` stops only what this checkout started, and keeps the evidence. Close tabs and emulators that you opened.

## Limits

- Clerk's packages are replaced by `clerk-stub.js`, because its bot check blocks automated sign-in. The token is real, so ownership checks still run. The sign-in screen and signing out need a person.
- Runs with the same `VERIFY_USER` share data. Pick your own name when another agent is verifying.
