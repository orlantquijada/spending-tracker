import { useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { AccountPicker } from "@/components/account-picker";
import { CategoryPicker } from "@/components/category-picker";
import { DaySection } from "@/components/day-section";
import { MonthTitle } from "@/components/month-title";
import { TabScreen } from "@/components/tab-screen";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { Heading, Text } from "@/components/ui/text";
import { WaitingEntries } from "@/components/waiting-entries";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { formatPeso } from "@/shared/format";
import { sumDays } from "@/shared/stats";
import { filterRows, groupByDay } from "@/shared/transactions";
import { useLatest } from "@/shared/use-latest";

interface Filters {
  account?: string;
  category?: string;
  month?: string;
}

export default function TransactionsScreen() {
  const thisMonth = useToday().slice(0, 7);
  // Params, so Home can open this tab with filters.
  const filters: Filters = useLocalSearchParams();
  const month = filters.month || thisMonth;
  const show = (patch: Filters) => router.setParams({ ...patch });
  const [text, setText] = useState("");
  const [picking, setPicking] = useState<"account" | "category" | null>(null);

  const accounts = useAccounts() ?? [];
  const categories = useQuery(api.categories.list) ?? [];
  const searching = text.trim() !== "";
  const inMonth = useQuery(
    api.transactions.list,
    searching ? "skip" : { month }
  );
  const found = useLatest(
    useQuery(api.transactions.search, searching ? { text } : "skip")
  );
  const rows = searching ? found : inMonth;
  const shown = rows && filterRows(rows, filters, accounts);
  // Search stops at 100 matches, so its total could be wrong.
  const spent = searching ? 0 : sumDays(shown ?? []).total.spending;
  const nameOf = (id: string) => accounts.find(({ _id }) => _id === id)?.name;
  const filtered = filters.account || filters.category;
  return (
    <TabScreen
      actions={
        spent > 0 ? (
          <View style={styles.spent}>
            <Text tone="muted" variant="caption">
              Spent
            </Text>
            <Text numeric>{formatPeso(spent)}</Text>
          </View>
        ) : null
      }
      title={
        searching ? (
          <Heading>All months</Heading>
        ) : (
          <MonthTitle
            month={month}
            onChange={(next) =>
              show({ month: next === thisMonth ? undefined : next })
            }
          />
        )
      }
    >
      <View>
        <Input
          accessibilityLabel="Search"
          onChangeText={setText}
          placeholder="Search notes, categories, accounts"
          returnKeyType="search"
          style={styles.search}
          value={text}
        />
        {text ? (
          <View style={styles.clear}>
            <IconButton
              icon="close"
              label="Clear search"
              onPress={() => setText("")}
            />
          </View>
        ) : null}
      </View>
      <View style={styles.filters}>
        <FilterPill
          label="Category"
          name={categories.find(({ _id }) => _id === filters.category)?.name}
          onClear={() => show({ category: undefined })}
          onPick={() => setPicking("category")}
        />
        <FilterPill
          label="Account"
          name={filters.account && nameOf(filters.account)}
          onClear={() => show({ account: undefined })}
          onPick={() => setPicking("account")}
        />
      </View>
      <WaitingEntries accounts={accounts} categories={categories} />
      {shown && shown.length > 0
        ? groupByDay(shown).map((day) => (
            <DaySection
              accounts={accounts}
              categories={categories}
              date={day.date}
              key={day.date}
              rows={day.rows}
            />
          ))
        : null}
      {shown?.length === 0 ? (
        <Text style={styles.empty} tone="muted" variant="small">
          {searching || filtered
            ? "Nothing matches."
            : "Nothing logged this month."}
        </Text>
      ) : null}
      <AccountPicker
        accounts={accounts.filter(({ archived }) => !archived)}
        canAdd={false}
        onChange={(account) => show({ account })}
        onOpenChange={(open) => setPicking(open ? "account" : null)}
        open={picking === "account"}
        value={filters.account}
      />
      <CategoryPicker
        categories={categories}
        onChange={(category) => show({ category })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </TabScreen>
  );
}

/** Picks a filter, or clears the one that's on. */
function FilterPill({
  label,
  name,
  onClear,
  onPick,
}: {
  label: string;
  name: string | undefined;
  onClear: () => void;
  onPick: () => void;
}) {
  const { theme } = useUnistyles();
  return (
    <Pill
      accessibilityLabel={
        name ? `Clear ${label.toLowerCase()}: ${name}` : label
      }
      onPress={name ? onClear : onPick}
      selected={!!name}
    >
      <Text
        numberOfLines={1}
        style={[styles.cut, name ? styles.on : null]}
        variant="label"
      >
        {name ?? label}
      </Text>
      <Icon
        color={name ? theme.colors.primaryForeground : theme.colors.foreground}
        name={name ? "close" : "keyboard_arrow_down"}
        size={18}
      />
    </Pill>
  );
}

const styles = StyleSheet.create((theme) => ({
  spent: { alignItems: "flex-end" },
  clear: {
    bottom: 0,
    justifyContent: "center",
    position: "absolute",
    right: 0,
    top: 0,
  },
  cut: { flexShrink: 1 },
  empty: { paddingVertical: theme.spacing.large, textAlign: "center" },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.small,
  },
  on: { color: theme.colors.primaryForeground },
  search: { paddingRight: 48 },
}));
