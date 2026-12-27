import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { ChevronRight, Settings } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { Breakdown } from "@/components/breakdown";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import { HideButton } from "@/components/hide-button";
import { MonthTitle } from "@/components/month-title";
import { IconLink } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useBudgets } from "@/lib/use-budgets";
import { useOffline } from "@/lib/use-offline";
import { useToday } from "@/lib/use-today";
import { budgetsText } from "@/shared/budgets";
import { topLevel } from "@/shared/categories";
import { isDate } from "@/shared/dates";
import { formatPeso } from "@/shared/format";
import { goalsText, openGoals } from "@/shared/goals";
import type { By } from "@/shared/summary";
import { groupSums } from "@/shared/summary";
import { useLatest } from "@/shared/use-latest";
import { layout } from "@/styles/tokens.stylex";

interface Search {
  by?: By;
  kind?: "income";
  month?: string;
}

// In the address, so Back returns to the same view.
export const Route = createFileRoute("/_tabs/")({
  component: Home,
  validateSearch: (search: Record<string, unknown>): Search => ({
    by: search.by === "category" ? "category" : undefined,
    kind: search.kind === "income" ? "income" : undefined,
    month: isDate(`${search.month}-01`) ? String(search.month) : undefined,
  }),
});

function Home() {
  const navigate = useNavigate();
  const thisMonth = useToday().slice(0, 7);
  const search = Route.useSearch();
  const { by = "account", month = thisMonth } = search;
  const kind = search.kind ?? "spending";
  const show = (patch: Search) =>
    navigate({ replace: true, search: { ...search, ...patch }, to: "/" });

  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const loaded = useQuery(api.transactions.summary, { month });
  const offline = useOffline();
  // The last month's numbers stay, dimmed, until the picked month's load.
  // Without internet they never load, and those numbers would look like this
  // month's.
  const summary = useLatest(loaded, !offline);
  const sums = summary?.filter((sum) => sum.kind === kind);
  const byCategory = groupSums(sums ?? [], "category");
  const total = byCategory.reduce((sum, { amount }) => sum + amount, 0);
  const most = byCategory.at(0)?.amount ?? 0;
  const spending = kind === "spending";
  return (
    <>
      <header {...stylex.props(styles.header)}>
        <MonthTitle
          month={month}
          onChange={(next) =>
            show({ month: next === thisMonth ? undefined : next })
          }
        />
        <IconLink icon={Settings} label="Settings" size="lg" to="/settings" />
      </header>
      <div {...stylex.props(styles.header)}>
        <section {...stylex.props(styles.total, !loaded && styles.stale)}>
          <Text as="h2" tone="muted" variant="label">
            {spending ? "Spent" : "Earned"}
          </Text>
          <Text as="p" numeric variant="title">
            {sums ? formatPeso(total) : "\u00A0"}
          </Text>
        </section>
        <HideButton />
      </div>
      <Segmented
        label="Kind"
        onChange={(next) =>
          show({ kind: next === "income" ? "income" : undefined })
        }
        options={[
          { label: "Spending", value: "spending" },
          { label: "Income", value: "income" },
        ]}
        value={kind}
      />
      <div {...stylex.props(tileGrid.grid)}>
        {topLevel(categories, kind).map((category) => {
          const amount =
            byCategory.find(({ id }) => id === category._id)?.amount ?? 0;
          return (
            <CategoryTile
              amount={sums || offline ? sums && amount : null}
              category={category}
              key={category._id}
              onClick={() =>
                navigate({ search: { category: category._id }, to: "/entry" })
              }
              share={most > 0 ? amount / most : 0}
            />
          );
        })}
      </div>
      {loaded && sums?.length === 0 ? (
        <div {...stylex.props(styles.empty)}>
          <Text as="p" tone="muted" variant="small">
            {spending
              ? "Nothing spent this month. Tap a category to log something."
              : "Nothing earned this month. Tap a category to log something."}
          </Text>
        </div>
      ) : null}
      {sums && sums.length > 0 ? (
        <section {...stylex.props(styles.breakdown)}>
          <Text as="h2" variant="dialogTitle">
            {spending ? "Where it went" : "Where it came from"}
          </Text>
          <Segmented
            label="Group"
            onChange={(next) =>
              show({ by: next === "category" ? "category" : undefined })
            }
            options={[
              { label: "By account", value: "account" },
              { label: "By category", value: "category" },
            ]}
            value={by}
          />
          <Breakdown
            accounts={accounts}
            by={by}
            categories={categories}
            groups={groupSums(sums, by)}
            key={`${month} ${kind} ${by}`}
            onOpen={(filter) =>
              navigate({
                search: { ...filter, month: search.month },
                to: "/transactions",
              })
            }
          />
        </section>
      ) : null}
      {/* Drawn sooner, it would jump down once the numbers load. */}
      {summary || offline ? <Planning /> : null}
    </>
  );
}

/** The ways into budgets and goals, with how they're doing now. */
function Planning() {
  const navigate = useNavigate();
  const today = useToday();
  const budgets = useBudgets();
  const accounts = useAccounts();
  const goals = goalsText(openGoals(accounts ?? []), today);
  const { late, text } = budgetsText(budgets ?? []);
  return (
    <List>
      <Row onClick={() => navigate({ to: "/budgets" })}>
        <AccountBadge type="budgets" />
        <RowText
          detail={budgets ? text : "\u00A0"}
          late={late}
          title="Budgets"
        />
        <ChevronRight aria-hidden size={18} />
      </Row>
      <Row onClick={() => navigate({ to: "/goals" })}>
        <AccountBadge type="goal" />
        <RowText
          detail={accounts ? goals.text : "\u00A0"}
          late={goals.late}
          title="Saving goals"
        />
        <ChevronRight aria-hidden size={18} />
      </Row>
    </List>
  );
}

const styles = stylex.create({
  breakdown: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    marginTop: layout.spaceSmall,
  },
  empty: { paddingBlock: layout.spaceSmall, textAlign: "center" },
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
  stale: { opacity: 0.4 },
  total: {
    display: "flex",
    flexDirection: "column",
    overflowWrap: "anywhere",
    transitionDuration: "150ms",
    transitionProperty: "opacity",
  },
});
