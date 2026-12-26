import * as stylex from "@stylexjs/stylex";
import { CategoryBadge } from "@/components/category-tile";
import { Row, RowText } from "@/components/ui/list";
import { Progress } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { categoryColor } from "@/lib/category-color";
import type { Budget } from "@/lib/use-budgets";
import { budgetState } from "@/shared/budgets";
import { formatPeso } from "@/shared/format";
import { colors } from "@/styles/tokens.stylex";

/** A budget in a list: its category, what's left, and how much is used. */
export function BudgetRow({
  budget,
  onClick,
}: {
  budget: Budget;
  onClick: () => void;
}) {
  const { over, share, text } = budgetState(budget);
  return (
    <Row onClick={onClick}>
      <CategoryBadge category={budget} />
      <span {...stylex.props(styles.middle)}>
        <span {...stylex.props(styles.line)}>
          <RowText title={budget.name} />
          <span {...stylex.props(styles.left)}>
            <Text numeric tone={over ? "destructive" : "default"}>
              {text}
            </Text>
          </span>
        </span>
        <Progress
          color={over ? colors.destructive : categoryColor(budget.color)}
          share={share}
        />
        <Text numeric tone="muted" variant="caption">
          {formatPeso(budget.spent)} of {formatPeso(budget.amount)}
        </Text>
      </span>
    </Row>
  );
}

const styles = stylex.create({
  left: { flexShrink: 0 },
  line: { alignItems: "center", display: "flex", gap: 12 },
  middle: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: 6,
    minWidth: 0,
  },
});
