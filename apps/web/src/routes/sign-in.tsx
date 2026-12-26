import { SignIn } from "@clerk/react";
import * as stylex from "@stylexjs/stylex";
import { createFileRoute } from "@tanstack/react-router";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/sign-in")({
  component: SignInPage,
});

function SignInPage() {
  return (
    <main {...stylex.props(styles.page)}>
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
