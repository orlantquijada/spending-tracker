import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { layout } from "@/styles/tokens.stylex";

/** Says what a list is for before it has anything, with a button to start. */
export function EmptyList({
  action,
  children,
  onClick,
}: {
  action: string;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <div {...stylex.props(styles.empty)}>
      <Text as="p" tone="muted" variant="small">
        {children}
      </Text>
      <Button onClick={onClick}>{action}</Button>
    </div>
  );
}

const styles = stylex.create({
  empty: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
    paddingBlock: layout.spaceLarge,
    textAlign: "center",
  },
});
