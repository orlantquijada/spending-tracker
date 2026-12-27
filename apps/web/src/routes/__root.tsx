import { useAuth } from "@clerk/react";
import * as stylex from "@stylexjs/stylex";
import {
  createRootRoute,
  Navigate,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { useConvexAuth } from "convex/react";
import type { ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import { Toaster } from "@/components/ui/toast";
import { convex } from "@/lib/convex";
import { useStarter } from "@/shared/use-starter";
import { colors, fonts } from "@/styles/tokens.stylex";

export const Route = createRootRoute({ component: Root });

function Root() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { isAuthenticated, isLoading } = useConvexAuth();
  // The matched route, not the URL: the URL changes first, so reading it would
  // briefly mount the old protected route under /sign-in.
  const onSignIn = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId === "/sign-in",
  });
  // The one auth guard: every route but /sign-in needs a signed-in user. They
  // wait for Clerk and Convex, unless this phone has saved copies to show
  // meanwhile. That's all there is without internet.
  const canShow = isAuthenticated || (isLoading && convex.hasCopy(userId));
  let content: ReactNode = null;
  if (isLoaded && !isSignedIn) {
    content = onSignIn ? <Outlet /> : <Navigate replace to="/sign-in" />;
  } else if (onSignIn && (isSignedIn || canShow)) {
    content = <Navigate replace to="/" />;
  } else if (canShow) {
    content = <SignedIn />;
  } else {
    content = (
      <div {...stylex.props(styles.loading)}>
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div {...stylex.props(styles.page)}>
      <div {...stylex.props(styles.phone)}>{content}</div>
      <Toaster />
    </div>
  );
}

function SignedIn() {
  useStarter();
  return <Outlet />;
}

const styles = stylex.create({
  loading: {
    alignItems: "center",
    color: colors.mutedForeground,
    display: "flex",
    flexGrow: 1,
    justifyContent: "center",
  },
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
