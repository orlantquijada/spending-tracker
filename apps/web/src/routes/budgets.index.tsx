import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { CategoryBadge } from "@/components/category-tile";
import { Page } from "@/components/page";
import { ProgressRow } from "@/components/progress-row";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { shadeOf } from "@/lib/category-color";
import { useBudgets } from "@/lib/use-budgets";
import { useToday } from "@/lib/use-today";
import { budgetState, formatPeriod, groupBudgets } from "@/shared/budgets";
import { formatPeso } from "@/shared/format";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/budgets/")({ component: Budgets });

function Budgets() {
  const navigate = useNavigate();
  const today = useToday();
  const budgets = useBudgets();
  return (
    <Page
      actions={
        <IconLink icon={Plus} label="Add budget" size="lg" to="/budgets/new" />
      }
      title="Budgets"
    >
      {groupBudgets(budgets ?? []).map((group) => (
        <section key={group.key} {...stylex.props(styles.group)}>
          <div>
            <Text as="h2" tone="muted" variant="label">
              {formatPeriod(group, today)}
            </Text>
            {group.budgets.length > 1 ? (
              <div {...stylex.props(styles.total)}>
                <Text
                  numeric
                  tone={budgetState(group).over ? "destructive" : "default"}
                  variant="heading"
                >
                  {budgetState(group).text}
                </Text>
                <Text numeric tone="muted" variant="small">
                  of {formatPeso(group.amount)}
                </Text>
              </div>
            ) : null}
          </div>
          <List>
            {group.budgets.map((budget) => (
              <ProgressRow
                badge={<CategoryBadge category={budget} />}
                caption={`${formatPeso(budget.spent)} of ${formatPeso(budget.amount)}`}
                color={shadeOf("bar", budget.color)}
                key={budget._id}
                late={budgetState(budget).over}
                name={budget.name}
                onClick={() =>
                  navigate({ params: { id: budget._id }, to: "/budgets/$id" })
                }
                share={budgetState(budget).share}
                text={budgetState(budget).text}
              />
            ))}
          </List>
        </section>
      ))}
      {budgets?.length === 0 ? (
        <div {...stylex.props(styles.empty)}>
          <Text as="p" tone="muted" variant="small">
            Set a limit for a category, and see what's left of it as you spend.
          </Text>
          <Button onClick={() => navigate({ to: "/budgets/new" })}>
            Add budget
          </Button>
        </div>
      ) : null}
    </Page>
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
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  total: {
    alignItems: "baseline",
    display: "flex",
    flexWrap: "wrap",
    gap: layout.spaceSmall,
  },
});
