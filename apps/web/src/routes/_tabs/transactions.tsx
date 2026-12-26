import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { ChevronDown, X } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AccountPicker } from "@/components/account-picker";
import { CategoryPicker } from "@/components/category-picker";
import { MonthTitle } from "@/components/month-title";
import { TransactionRow } from "@/components/transaction-row";
import { SearchInput } from "@/components/ui/input";
import { List } from "@/components/ui/list";
import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useToday } from "@/lib/use-today";
import { isDate } from "@/shared/dates";
import { formatChange, formatDay } from "@/shared/format";
import { dayTotal, filterRows, groupByDay } from "@/shared/transactions";
import { useLatest } from "@/shared/use-latest";
import { layout } from "@/styles/tokens.stylex";

interface Search {
  account?: string;
  category?: string;
  month?: string;
  /** What to search for, in every month. */
  text?: string;
}

const asText = (value: unknown) => (value ? String(value) : undefined);

// In the address, so Back from an entry returns to the same list.
export const Route = createFileRoute("/_tabs/transactions")({
  component: Transactions,
  validateSearch: (search: Record<string, unknown>): Search => ({
    account: asText(search.account),
    category: asText(search.category),
    month: isDate(`${search.month}-01`) ? String(search.month) : undefined,
    text: asText(search.text),
  }),
});

function Transactions() {
  const navigate = useNavigate();
  const today = useToday();
  const thisMonth = today.slice(0, 7);
  const search = Route.useSearch();
  const { month = thisMonth } = search;
  const show = (patch: Search) =>
    navigate({
      replace: true,
      search: { ...search, ...patch },
      to: "/transactions",
    });
  const [text, setText] = useState(search.text ?? "");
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
  const shown = rows && filterRows(rows, search);
  const nameOf = (id: string) => accounts.find(({ _id }) => _id === id)?.name;
  const filtered = search.account || search.category;
  return (
    <>
      <header {...stylex.props(styles.header)}>
        {searching ? (
          <Text as="h1" variant="heading">
            All months
          </Text>
        ) : (
          <MonthTitle
            month={month}
            onChange={(next) =>
              show({ month: next === thisMonth ? undefined : next })
            }
          />
        )}
      </header>
      <SearchInput
        aria-label="Search"
        onValueChange={(next) => {
          setText(next);
          show({ text: next || undefined });
        }}
        placeholder="Search notes, categories, accounts"
        value={text}
      />
      <div {...stylex.props(styles.filters)}>
        <FilterPill
          label="Category"
          name={categories.find(({ _id }) => _id === search.category)?.name}
          onClear={() => show({ category: undefined })}
          onPick={() => setPicking("category")}
        />
        <FilterPill
          label="Account"
          name={search.account && nameOf(search.account)}
          onClear={() => show({ account: undefined })}
          onPick={() => setPicking("account")}
        />
      </div>
      {shown && shown.length > 0
        ? groupByDay(shown).map((day) => (
            <section key={day.date} {...stylex.props(styles.day)}>
              <div {...stylex.props(styles.dayTitle)}>
                <Text as="h2" tone="muted" variant="label">
                  {formatDay(day.date, today)}
                </Text>
                {day.rows.some((row) => "categoryId" in row) ? (
                  <Text numeric tone="muted" variant="small">
                    {formatChange(dayTotal(day.rows))}
                  </Text>
                ) : null}
              </div>
              <List>
                {day.rows.map((row) => (
                  <TransactionRow
                    accounts={accounts}
                    aside={nameOf(row.accountId)}
                    categories={categories}
                    key={row._id}
                    onClick={
                      row.kind === "adjustment"
                        ? undefined
                        : () =>
                            navigate({
                              params: { id: row._id },
                              to: "/transactions/$id",
                            })
                    }
                    row={row}
                  />
                ))}
              </List>
            </section>
          ))
        : null}
      {shown?.length === 0 ? (
        <Empty>
          {searching || filtered
            ? "Nothing matches."
            : "Nothing logged this month."}
        </Empty>
      ) : null}
      <AccountPicker
        accounts={accounts.filter(({ archived }) => !archived)}
        canAdd={false}
        onChange={(account) => show({ account })}
        onOpenChange={(open) => setPicking(open ? "account" : null)}
        open={picking === "account"}
        value={search.account}
      />
      <CategoryPicker
        categories={categories}
        onChange={(category) => show({ category })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </>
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
  const Icon = name ? X : ChevronDown;
  return (
    <Pill
      aria-label={name ? `Clear ${label.toLowerCase()}: ${name}` : label}
      onClick={name ? onClear : onPick}
      selected={!!name}
    >
      <span {...stylex.props(styles.cut)}>{name ?? label}</span>
      <Icon aria-hidden size={16} />
    </Pill>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div {...stylex.props(styles.empty)}>
      <Text as="p" tone="muted" variant="small">
        {children}
      </Text>
    </div>
  );
}

const styles = stylex.create({
  cut: { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
  day: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  dayTitle: { display: "flex", justifyContent: "space-between" },
  empty: { paddingBlock: layout.spaceLarge, textAlign: "center" },
  filters: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
  header: { alignItems: "center", display: "flex", minHeight: 40 },
});
