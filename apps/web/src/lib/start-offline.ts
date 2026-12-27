import type { AnyRouter } from "@tanstack/react-router";

// Clerk downloads itself once per page, and doesn't try again. So a page that
// opened without internet reloads once it can, but not while someone is typing.

const FORMS = /^\/(?:entry|transfer)/u;

const hasClerk = () =>
  "Clerk" in window &&
  typeof window.Clerk === "object" &&
  window.Clerk !== null &&
  "loaded" in window.Clerk &&
  window.Clerk.loaded === true;

export function startOffline(router: AnyRouter) {
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    // Without it the app still works, only not offline.
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }
  let stuck = !navigator.onLine;
  const recover = () => {
    if (
      stuck &&
      navigator.onLine &&
      !(hasClerk() || FORMS.test(window.location.pathname))
    ) {
      window.location.reload();
    }
  };
  const check = () => {
    if (document.visibilityState === "visible") {
      stuck = true;
      recover();
    }
  };
  window.addEventListener("online", check);
  document.addEventListener("visibilitychange", check);
  router.subscribe("onResolved", recover);
}
