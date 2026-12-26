import { UserButton } from "@clerk/react";
import * as stylex from "@stylexjs/stylex";
import { createFileRoute } from "@tanstack/react-router";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { colors, layout, text } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const { isAuthenticated } = useConvexAuth();
  const connected = useQuery(api.session.check, isAuthenticated ? {} : "skip");
  return (
    <main {...stylex.props(styles.page)}>
      <h1 {...stylex.props(styles.title)}>Spending Tracker</h1>
      <p {...stylex.props(styles.status)}>
        {connected ? "Connected" : "Connecting…"}
      </p>
      <UserButton />
    </main>
  );
}

const styles = stylex.create({
  page: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: layout.spaceLarge,
    justifyContent: "center",
    padding: layout.spaceLarge,
  },
  status: { color: colors.mutedForeground },
  title: { fontSize: text.titleSize, lineHeight: text.titleLine },
});
