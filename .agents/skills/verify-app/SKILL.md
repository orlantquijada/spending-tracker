---
name: verify-app
description: Run Spending Tracker on web and Android signed in as a test user, and prove a change works with screenshots and saved data. Use before opening a pull request that changes a screen or a Convex function a screen calls, and to reproduce a bug.
---

# Verify the app

`bun .agents/skills/verify-app/app.ts` runs this checkout's code against the development database, signed in as a test user. Run it with no arguments for help.

## Launch

- **Web:** `app.ts up`. It copies missing env files from the main checkout, starts on a free port, and prints the address once it can sign in.
- **Android:** run `app.ts up`, open an emulator, then `app.ts android <serial>`. It prints the link that opens the app. Close the developer menu if it shows.
- **Android build:** the emulator needs a debug build with this checkout's native packages. Build one, or set `VERIFY_APK` to one that another checkout built:

  ```sh
  cd apps/mobile && bunx expo prebuild -p android --no-install && cd android &&
    ANDROID_HOME=~/Library/Android/sdk JAVA_HOME=$(mise where java@21) \
    ./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a
  ```

- **Changed Convex functions:** run `bunx convex dev --once` to push them. If other agents are working too, run `app.ts database` first, once per worktree. Checkouts share the development database until then, so another agent's push can replace yours.

`.env.clerk.local` holds `CLERK_SECRET_KEY`, the development key. If the main checkout doesn't have it, ask Orlan with a secure input. Never print it.

## Doctor

After you switch branches or rebase, run `down`, then start again. Metro misses files that Git adds while it runs, and the app shows `Unable to resolve module`.

Run `app.ts doctor` first whenever something looks wrong. It checks the server, the sign-in, and that this is the development database, and it shows which code is running.

## Drive

Read [features/README.md](features/README.md), then the files for what you changed. Follow every way in that they list.

- **Web:** use the `preview_*` tools at 390 by 844. Target by role and name, such as `role=button[name="Save"]`.
- **Android:** use the `agent-device` command from `device_open`. Open screens with `spending-tracker://<path>`.
- **Several web screens at once:** open `/__grid?p=light:/settings&p=dark:/`.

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
