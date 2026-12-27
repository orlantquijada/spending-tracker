import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Animated from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { AccountBadge } from "@/components/account-badge";
import { Breakdown } from "@/components/breakdown";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import { HideButton } from "@/components/hide-button";
import { MonthTitle } from "@/components/month-title";
import { TabScreen } from "@/components/tab-screen";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Segmented } from "@/components/ui/segmented";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useBudgets } from "@/lib/use-budgets";
import { useOffline } from "@/lib/use-offline";
import { useToday } from "@/lib/use-today";
import { budgetsText } from "@/shared/budgets";
import { topLevel } from "@/shared/categories";
import { formatPeso } from "@/shared/format";
import { goalsText, openGoals } from "@/shared/goals";
import type { By } from "@/shared/summary";
import { groupSums } from "@/shared/summary";
import { useLatest } from "@/shared/use-latest";

export default function HomeScreen() {
  const thisMonth = useToday().slice(0, 7);
  const [kind, setKind] = useState<"income" | "spending">("spending");
  const [by, setBy] = useState<By>("account");
  // None means this month, so it moves on when the month does.
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? thisMonth;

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
    <TabScreen
      actions={
        <IconButton
          icon="settings"
          label="Settings"
          onPress={() => router.push("/settings")}
        />
      }
      title={
        <MonthTitle
          month={month}
          onChange={(next) => setPicked(next === thisMonth ? null : next)}
        />
      }
    >
      <View style={styles.top}>
        <Animated.View style={[styles.total, !loaded && styles.stale]}>
          <Text tone="muted" variant="label">
            {spending ? "Spent" : "Earned"}
          </Text>
          <Text numeric variant="title">
            {sums ? formatPeso(total) : ""}
          </Text>
        </Animated.View>
        <HideButton />
      </View>
      <Segmented
        onChange={setKind}
        options={[
          { label: "Spending", value: "spending" },
          { label: "Income", value: "income" },
        ]}
        value={kind}
      />
      <View style={tileGrid.grid}>
        {topLevel(categories, kind).map((category) => {
          const amount =
            byCategory.find(({ id }) => id === category._id)?.amount ?? 0;
          return (
            <CategoryTile
              amount={sums || offline ? sums && amount : null}
              category={category}
              key={category._id}
              onPress={() =>
                router.push({
                  params: { category: category._id },
                  pathname: "/entry",
                })
              }
              share={most > 0 ? amount / most : 0}
            />
          );
        })}
      </View>
      {loaded && sums?.length === 0 ? (
        <Text style={styles.empty} tone="muted" variant="small">
          {spending
            ? "Nothing spent this month. Tap a category to log something."
            : "Nothing earned this month. Tap a category to log something."}
        </Text>
      ) : null}
      {sums && sums.length > 0 ? (
        <View style={styles.breakdown}>
          <Heading variant="dialogTitle">
            {spending ? "Where it went" : "Where it came from"}
          </Heading>
          <Segmented
            onChange={setBy}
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
              router.navigate({
                params: { ...filter, month: picked ?? undefined },
                pathname: "/transactions",
              })
            }
          />
        </View>
      ) : null}
      {/* Drawn sooner, it would jump down once the numbers load. */}
      {summary || offline ? <Planning /> : null}
    </TabScreen>
  );
}

/** The ways into budgets and goals, with how they're doing now. */
function Planning() {
  const today = useToday();
  const budgets = useBudgets();
  const accounts = useAccounts();
  const goals = goalsText(openGoals(accounts ?? []), today);
  const { late, text } = budgetsText(budgets ?? []);
  return (
    <List>
      <Row onPress={() => router.push("/budgets")}>
        <AccountBadge type="budgets" />
        <RowText detail={budgets ? text : " "} late={late} title="Budgets" />
        <Icon name="chevron_right" />
      </Row>
      <Row onPress={() => router.push("/goals")}>
        <AccountBadge type="goal" />
        <RowText
          detail={accounts ? goals.text : " "}
          late={goals.late}
          title="Saving goals"
        />
        <Icon name="chevron_right" />
      </Row>
    </List>
  );
}

const styles = StyleSheet.create((theme) => ({
  breakdown: { gap: 12, marginTop: theme.spacing.small },
  empty: { paddingVertical: theme.spacing.small, textAlign: "center" },
  stale: { opacity: 0.4 },
  top: { alignItems: "center", flexDirection: "row" },
  total: { flex: 1, transitionDuration: 150, transitionProperty: "opacity" },
}));
