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
import { UpdateNotice } from "@/components/update-row";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useBudgets } from "@/lib/use-budgets";
import { useOffline } from "@/lib/use-offline";
import { useToday } from "@/lib/use-today";
import { budgetsText } from "@/shared/budgets";
import { KINDS, topLevel } from "@/shared/categories";
import { formatPeso } from "@/shared/format";
import { goalsText, openGoals } from "@/shared/goals";
import type { By } from "@/shared/summary";
import { useMonthSummary } from "@/shared/summary";

export default function HomeScreen() {
  const thisMonth = useToday().slice(0, 7);
  const [kind, setKind] = useState<"income" | "spending">("spending");
  const [by, setBy] = useState<By>("account");
  // None means this month, so it moves on when the month does.
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? thisMonth;

  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const offline = useOffline();
  const { byAccount, byCategory, empty, loaded, most, ready, total } =
    useMonthSummary(month, kind, offline);
  const groups = by === "account" ? byAccount : byCategory;
  const blank = offline ? undefined : null;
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
            {ready ? formatPeso(total) : ""}
          </Text>
        </Animated.View>
        <HideButton />
      </View>
      <Segmented onChange={setKind} options={[...KINDS]} value={kind} />
      <View style={tileGrid.grid}>
        {topLevel(categories, kind).map((category) => {
          const amount =
            byCategory.find(({ id }) => id === category._id)?.amount ?? 0;
          return (
            <CategoryTile
              amount={ready ? amount : blank}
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
      {/* Under the tiles, so none moves as someone taps it. */}
      <UpdateNotice />
      {empty ? (
        <Text style={styles.empty} tone="muted" variant="small">
          {spending
            ? "Nothing spent this month. Tap a category to log something."
            : "Nothing earned this month. Tap a category to log something."}
        </Text>
      ) : null}
      {groups.length > 0 ? (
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
            groups={groups}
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
      {ready || offline ? <Planning /> : null}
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
