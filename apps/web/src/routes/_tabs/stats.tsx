import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { Breakdown } from "@/components/breakdown";
import { Calendar } from "@/components/calendar";
import { DaySection } from "@/components/day-section";
import { MonthTitle } from "@/components/month-title";
import { Trend } from "@/components/trend";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useOffline } from "@/lib/use-offline";
import { useToday } from "@/lib/use-today";
import { isDate } from "@/shared/dates";
import { formatPeso } from "@/shared/format";
import { sumDays, useTrend } from "@/shared/stats";
import { groupSums } from "@/shared/summary";
import { filterRows } from "@/shared/transactions";
import { useLatest } from "@/shared/use-latest";
import { colors, layout } from "@/styles/tokens.stylex";

interface Search {
  day?: string;
  kind?: "income";
  month?: string;
}

// In the address, so Back from a transaction returns to the same day.
export const Route = createFileRoute("/_tabs/stats")({
  component: Stats,
  validateSearch: (search: Record<string, unknown>): Search => ({
    day: isDate(String(search.day)) ? String(search.day) : undefined,
    kind: search.kind === "income" ? "income" : undefined,
    month: isDate(`${search.month}-01`) ? String(search.month) : undefined,
  }),
});

function Stats() {
  const navigate = useNavigate();
  const thisMonth = useToday().slice(0, 7);
  const search = Route.useSearch();
  const { day, month = thisMonth } = search;
  const kind = search.kind ?? "spending";
  const show = (patch: Search) =>
    navigate({ replace: true, search: { ...search, ...patch }, to: "/stats" });

  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const rows = useQuery(api.transactions.list, { month });
  const { days, total } = sumDays(rows ?? []);
  const onDay = filterRows(rows ?? [], {}, accounts).filter(
    ({ date }) => date === day
  );
  // Back from a transaction, the picked day's list would push the rest down.
  const offline = useOffline();
  const waiting = day && !(rows || offline);
  return (
    <>
      <header {...stylex.props(styles.header)}>
        <MonthTitle
          month={month}
          onChange={(next) =>
            show({
              day: undefined,
              month: next === thisMonth ? undefined : next,
            })
          }
        />
      </header>
      <section {...stylex.props(styles.panel)}>
        <div {...stylex.props(styles.totals)}>
          <Total amount={rows && total.spending} label="Spent" />
          <Total amount={rows && total.income} label="Earned" />
        </div>
        <Calendar
          days={days}
          month={month}
          onPick={(date) => show({ day: date === day ? undefined : date })}
          picked={day}
        />
      </section>
      {waiting ? null : (
        <>
          {onDay.length > 0 && day ? (
            <DaySection
              accounts={accounts}
              categories={categories}
              date={day}
              rows={onDay}
            />
          ) : (
            <div {...stylex.props(styles.hint)}>
              <Text as="p" tone="muted" variant="small">
                {day && rows
                  ? "Nothing logged that day."
                  : "Tap a day to see its transactions."}
              </Text>
            </div>
          )}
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
          <KindStats
            accounts={accounts}
            categories={categories}
            kind={kind}
            month={month}
            onOpen={(filter) =>
              navigate({
                search: { ...filter, month: search.month },
                to: "/transactions",
              })
            }
          />
        </>
      )}
    </>
  );
}

/** The trend and the breakdowns, for spending or income. */
function KindStats({
  kind,
  month,
  ...breakdown
}: {
  accounts: Account[];
  categories: Doc<"categories">[];
  kind: "income" | "spending";
  month: string;
  onOpen: (filter: { account: string; category: string }) => void;
}) {
  const loaded = useQuery(api.transactions.summary, { month });
  const offline = useOffline();
  // As on Home, the last month's numbers stay until the picked month's load.
  const summary = useLatest(loaded, !offline);
  const trend = useLatest(useTrend(month, kind), !offline);
  // Together, or the chart would push the lists down. Without internet, it may
  // never load.
  if (!(offline || (summary && trend))) {
    return null;
  }
  const sums = summary?.filter((sum) => sum.kind === kind) ?? [];
  const spending = kind === "spending";
  return (
    <>
      {trend?.some(({ amount }) => amount > 0) ? (
        <Section title="Six months">
          <Trend months={trend} />
        </Section>
      ) : null}
      {sums.length > 0 ? (
        <>
          <Section title="Top categories">
            <Breakdown
              {...breakdown}
              by="category"
              groups={groupSums(sums, "category")}
              key={`${month} ${kind} category`}
              shares
            />
          </Section>
          <Section title={spending ? "Spent from" : "Received in"}>
            <Breakdown
              {...breakdown}
              by="account"
              groups={groupSums(sums, "account")}
              key={`${month} ${kind} account`}
              shares
            />
          </Section>
        </>
      ) : null}
      {loaded && sums.length === 0 ? (
        <div {...stylex.props(styles.hint)}>
          <Text as="p" tone="muted" variant="small">
            {spending
              ? "Nothing spent this month."
              : "Nothing earned this month."}
          </Text>
        </div>
      ) : null}
    </>
  );
}

function Total({
  amount,
  label,
}: {
  /** Missing while it loads. */
  amount: number | undefined;
  label: string;
}) {
  return (
    <div {...stylex.props(styles.total)}>
      <Text tone="muted" variant="label">
        {label}
      </Text>
      <Text numeric variant="heading">
        {amount === undefined ? "\u00A0" : formatPeso(amount)}
      </Text>
    </div>
  );
}

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section {...stylex.props(styles.section)}>
      <Text as="h2" variant="dialogTitle">
        {title}
      </Text>
      {children}
    </section>
  );
}

const styles = stylex.create({
  header: { alignItems: "center", display: "flex", minHeight: 40 },
  hint: { textAlign: "center" },
  panel: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
    paddingBlock: layout.spaceMedium,
    paddingInline: layout.spaceMedium,
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    marginTop: layout.spaceSmall,
  },
  total: {
    display: "flex",
    flexBasis: 0,
    flexDirection: "column",
    flexGrow: 1,
    minWidth: 0,
    overflowWrap: "anywhere",
  },
  totals: { display: "flex", gap: layout.spaceMedium },
});
