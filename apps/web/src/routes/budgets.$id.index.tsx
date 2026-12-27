import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { DaySection } from "@/components/day-section";
import { Page, useGoBack } from "@/components/page";
import { Dialog } from "@/components/ui/dialog";
import { IconButton, IconLink } from "@/components/ui/icon-button";
import { Progress } from "@/components/ui/progress";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { shadeOf } from "@/lib/category-color";
import { toId } from "@/lib/to-id";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { budgetState, formatPeriod } from "@/shared/budgets";
import { dayAfter, dayBefore, isDate } from "@/shared/dates";
import { formatPeso } from "@/shared/format";
import { groupByDay } from "@/shared/transactions";
import { colors, layout } from "@/styles/tokens.stylex";

interface Search {
  /** A day in the period to show. Missing means now. */
  day?: string;
}

// In the address, so Back from a transaction returns to the same period.
export const Route = createFileRoute("/budgets/$id/")({
  component: BudgetPage,
  validateSearch: (search: Record<string, unknown>): Search => ({
    day: isDate(String(search.day)) ? String(search.day) : undefined,
  }),
});

function BudgetPage() {
  const id = toId("budgets", Route.useParams().id);
  const today = useToday();
  const { day = today } = Route.useSearch();
  const navigate = useNavigate();
  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const budget = useQuery(api.budgets.get, { day, id });
  if (!budget) {
    return (
      <Page title="Budget">
        {budget === null ? (
          <Text tone="muted">This budget was deleted.</Text>
        ) : null}
      </Page>
    );
  }
  const show = (next: string) =>
    navigate({
      params: { id },
      replace: true,
      search: { day: next >= today ? undefined : next },
      to: "/budgets/$id",
    });
  const { over, share, text } = budgetState(budget);
  return (
    <Page
      actions={
        <>
          <DeleteButton id={id} />
          <IconLink
            icon={Pencil}
            label="Edit budget"
            params={{ id }}
            size="lg"
            to="/budgets/$id/edit"
          />
        </>
      }
      title={budget.name}
    >
      <section {...stylex.props(styles.card)}>
        <div {...stylex.props(styles.period)}>
          <IconButton
            icon={ChevronLeft}
            label="Previous period"
            onClick={() => show(dayBefore(budget.from))}
          />
          <Text variant="label">{formatPeriod(budget, today)}</Text>
          <IconButton
            disabled={budget.to >= today}
            icon={ChevronRight}
            label="Next period"
            onClick={() => show(dayAfter(budget.to))}
          />
        </div>
        <Text
          as="p"
          numeric
          tone={over ? "destructive" : "default"}
          variant="title"
        >
          {text}
        </Text>
        <Progress
          color={over ? colors.destructive : shadeOf("bar", budget.color)}
          share={share}
          thick
        />
        <Text as="p" numeric tone="muted" variant="small">
          {formatPeso(budget.spent)} spent of {formatPeso(budget.amount)}
        </Text>
      </section>
      {groupByDay(budget.rows).map((group) => (
        <DaySection
          accounts={accounts}
          categories={categories}
          date={group.date}
          key={group.date}
          rows={group.rows}
        />
      ))}
      {budget.rows.length === 0 ? (
        <div {...stylex.props(styles.empty)}>
          <Text as="p" tone="muted" variant="small">
            Nothing spent in this period.
          </Text>
        </div>
      ) : null}
    </Page>
  );
}

function DeleteButton({ id }: { id: Id<"budgets"> }) {
  const goBack = useGoBack();
  const remove = useMutation(api.budgets.remove);
  const { run } = useSubmit();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <IconButton
        icon={Trash2}
        label="Delete budget"
        onClick={() => setAsking(true)}
        size="lg"
      />
      <Dialog
        actionLabel="Delete"
        description="Its transactions stay."
        destructive
        // Leaves first: the budget disappears before the delete finishes.
        onConfirm={async () => {
          goBack();
          await run(() => remove({ id }));
        }}
        onOpenChange={setAsking}
        open={asking}
        title="Delete this budget?"
      />
    </>
  );
}

const styles = stylex.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
    overflowWrap: "anywhere",
    padding: layout.spaceMedium,
  },
  empty: { textAlign: "center" },
  period: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
    marginInline: `calc(-1 * ${layout.spaceSmall})`,
  },
});
