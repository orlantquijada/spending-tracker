import * as stylex from "@stylexjs/stylex";
import { useCanGoBack, useLocation, useRouter } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { layout } from "@/styles/tokens.stylex";
import { IconButton } from "./ui/icon-button";
import { Text } from "./ui/text";

/** Goes back, or Home when this is the first page opened. Does nothing once the
 * person has left, so a slow save can't close the page they went to. */
export function useGoBack() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const visit = useLocation({ select: ({ state }) => state.__TSR_key });
  return () => {
    if (router.state.location.state.__TSR_key !== visit) {
      return;
    }
    if (canGoBack) {
      router.history.back();
    } else {
      router.navigate({ to: "/" });
    }
  };
}

/** A page over the tabs: Back, its title, any actions, and its content. */
export function Page({
  actions,
  children,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  title: string;
}) {
  const goBack = useGoBack();
  return (
    <main {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.header)}>
        <IconButton
          icon={ChevronLeft}
          label="Back"
          onClick={goBack}
          size="lg"
        />
        <div {...stylex.props(styles.title)}>
          <Text as="h1" variant="heading">
            {title}
          </Text>
        </div>
        {actions}
      </header>
      {children}
    </main>
  );
}

const styles = stylex.create({
  header: {
    alignItems: "center",
    display: "flex",
    gap: layout.spaceSmall,
    marginInlineStart: `calc(-1 * ${layout.spaceSmall})`,
  },
  page: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: layout.spaceLarge,
    padding: layout.spaceMedium,
  },
  title: { flexGrow: 1, minWidth: 0 },
});
