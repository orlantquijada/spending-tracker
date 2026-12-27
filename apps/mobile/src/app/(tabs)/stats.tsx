import { useQuery } from "convex/react";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Breakdown } from "@/components/breakdown";
import { Calendar } from "@/components/calendar";
import { DaySection } from "@/components/day-section";
import { MonthTitle } from "@/components/month-title";
import { TabScreen } from "@/components/tab-screen";
import { Trend } from "@/components/trend";
import { Segmented } from "@/components/ui/segmented";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useOffline } from "@/lib/use-offline";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { sumDays, useTrend } from "@/shared/stats";
import { groupSums } from "@/shared/summary";
import { filterRows } from "@/shared/transactions";
import { useLatest } from "@/shared/use-latest";

export default function StatsScreen() {
  const thisMonth = useToday().slice(0, 7);
  const [kind, setKind] = useState<"income" | "spending">("spending");
  // None means this month, so it moves on when the month does.
  const [picked, setPicked] = useState<string | null>(null);
  const [day, setDay] = useState<string>();
  const month = picked ?? thisMonth;

  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const rows = useQuery(api.transactions.list, { month });
  const { days, total } = sumDays(rows ?? []);
  const onDay = filterRows(rows ?? [], {}, accounts).filter(
    ({ date }) => date === day
  );
  return (
    <TabScreen
      title={
        <MonthTitle
          month={month}
          onChange={(next) => {
            setPicked(next === thisMonth ? null : next);
            setDay(undefined);
          }}
        />
      }
    >
      <View style={styles.panel}>
        <View style={styles.totals}>
          <Total amount={rows && total.spending} label="Spent" />
          <Total amount={rows && total.income} label="Earned" />
        </View>
        <Calendar
          days={days}
          month={month}
          onPick={(date) => setDay(date === day ? undefined : date)}
          picked={day}
        />
      </View>
      {onDay.length > 0 && day ? (
        <DaySection
          accounts={accounts}
          categories={categories}
          date={day}
          rows={onDay}
        />
      ) : (
        <Text style={styles.hint} tone="muted" variant="small">
          {day && rows
            ? "Nothing logged that day."
            : "Tap a day to see its transactions."}
        </Text>
      )}
      <Segmented
        onChange={setKind}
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
          router.navigate({
            params: { ...filter, month: picked ?? undefined },
            pathname: "/transactions",
          })
        }
      />
    </TabScreen>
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
        <Text style={styles.hint} tone="muted" variant="small">
          {spending
            ? "Nothing spent this month."
            : "Nothing earned this month."}
        </Text>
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
    <View style={styles.total}>
      <Text tone="muted" variant="label">
        {label}
      </Text>
      <Text numeric variant="heading">
        {amount === undefined ? "" : formatPeso(amount)}
      </Text>
    </View>
  );
}

function Section({ children, title }: { children: ReactNode; title: string }) {
  return (
    <View style={styles.section}>
      <Heading variant="dialogTitle">{title}</Heading>
      {children}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  hint: { textAlign: "center" },
  panel: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: theme.spacing.medium,
    padding: theme.spacing.medium,
  },
  section: { gap: 12, marginTop: theme.spacing.small },
  total: { flex: 1 },
  totals: { flexDirection: "row", gap: theme.spacing.medium },
}));
