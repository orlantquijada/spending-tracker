import { useAuth } from "@clerk/react";
import * as stylex from "@stylexjs/stylex";
import {
  createRootRoute,
  Navigate,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { colors, fonts } from "@/styles/tokens.stylex";

export const Route = createRootRoute({ component: Root });

function Root() {
  const { isLoaded, isSignedIn } = useAuth();
  // The matched route, not the URL: the URL changes first, so reading it would
  // briefly mount the old protected route under /sign-in.
  const onSignIn = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId === "/sign-in",
  });
  // The one auth guard: every route but /sign-in needs a signed-in user.
  let content: ReactNode = <Outlet />;
  if (!isLoaded) {
    content = null;
  } else if (isSignedIn && onSignIn) {
    content = <Navigate replace to="/" />;
  } else if (!(isSignedIn || onSignIn)) {
    content = <Navigate replace to="/sign-in" />;
  }

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.phone)}>{content}</div>
    </div>
  );
}

const styles = stylex.create({
  page: {
    backgroundColor: colors.background,
    color: colors.foreground,
    fontFamily: fonts.sans,
    minHeight: "100dvh",
  },
  // Phone layout only: wider screens get a centered phone-width column.
  phone: {
    display: "flex",
    flexDirection: "column",
    marginInline: "auto",
    maxWidth: "480px",
    minHeight: "100dvh",
    // viewport-fit=cover draws under the notch and home indicator; pad them back.
    paddingBottom: "env(safe-area-inset-bottom)",
    paddingLeft: "env(safe-area-inset-left)",
    paddingRight: "env(safe-area-inset-right)",
    paddingTop: "env(safe-area-inset-top)",
  },
});
