# Sign in

People sign in with Google. Every other screen needs it.

## Sub-features

- Sign in with Google.
- Go to Home after signing in, and to sign-in when signed out.

## How to get to it

- Open any screen while signed out: `/sign-in`.
- Sign out from Settings.

## Driving it

A person has to do this, because Clerk blocks automated sign-in. Ask Orlan to sign in on the live site, and to say what they see. Home should show their categories.

## Gotchas

- `app.ts` starts signed in, so opening `/sign-in` goes to Home. That isn't proof that signing in works.
