import { SignIn } from "@clerk/react";
import * as stylex from "@stylexjs/stylex";
import { createFileRoute } from "@tanstack/react-router";
import { convex } from "@/lib/convex";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/sign-in")({
  component: SignInPage,
});

function SignInPage() {
  return (
    // This only shows once Clerk says that nobody is signed in, so what the last
    // person saw goes away, even if they never chose Sign out.
    <main ref={convex.forget} {...stylex.props(styles.page)}>
      <SignIn forceRedirectUrl="/" routing="hash" />
    </main>
  );
}

const styles = stylex.create({
  page: {
    alignItems: "center",
    display: "flex",
    flexGrow: 1,
    justifyContent: "center",
    padding: layout.spaceMedium,
  },
});
