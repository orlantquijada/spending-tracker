import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { theme } from "@/lib/theme";
import { themeChoices } from "@/shared/tokens";
import { layout } from "@/styles/tokens.stylex";

/** Follows the system, or keeps this device light or dark. */
export function ThemePicker() {
  const [picked, setPicked] = useState(theme.get);
  return (
    <section {...stylex.props(styles.section)}>
      <Text as="h2" variant="label">
        Theme
      </Text>
      <Segmented
        label="Theme"
        onChange={(choice) => {
          theme.set(choice);
          setPicked(choice);
        }}
        options={themeChoices}
        value={picked}
      />
    </section>
  );
}

const styles = stylex.create({
  section: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
