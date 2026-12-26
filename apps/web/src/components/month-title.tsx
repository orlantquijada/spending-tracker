import * as stylex from "@stylexjs/stylex";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { Text } from "@/components/ui/text";
import { useToday } from "@/lib/use-today";
import { addMonths } from "@/shared/dates";
import { formatMonth } from "@/shared/format";
import { layout } from "@/styles/tokens.stylex";

/** The month as a page title, with buttons to change it. */
export function MonthTitle({
  month,
  onChange,
}: {
  month: string;
  onChange: (month: string) => void;
}) {
  const today = useToday();
  return (
    <div {...stylex.props(styles.row)}>
      <IconButton
        icon={ChevronLeft}
        label="Previous month"
        onClick={() => onChange(addMonths(month, -1))}
        size="lg"
      />
      <Text as="h1" variant="heading">
        {formatMonth(month, today)}
      </Text>
      <IconButton
        disabled={month >= today.slice(0, 7)}
        icon={ChevronRight}
        label="Next month"
        onClick={() => onChange(addMonths(month, 1))}
        size="lg"
      />
    </div>
  );
}

const styles = stylex.create({
  row: {
    alignItems: "center",
    display: "flex",
    gap: 4,
    // The chevron lines up with the page's edge, not its round button.
    marginInlineStart: `calc(-1 * ${layout.spaceSmall})`,
  },
});
