import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { ConfirmDelete } from "@/components/confirm-button";
import { Screen } from "@/components/screen";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { List, PlainRow, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatDay, formatPeso } from "@/shared/format";
import { everyText, isActive, leftText } from "@/shared/recurring";

export default function RecurringItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const today = useToday();
  const item = useQuery(api.recurring.list)?.find(({ _id }) => _id === id);
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const stop = useMutation(api.recurring.stop);
  const { pending, run } = useSubmit();
  const [stopping, setStopping] = useState(false);
  if (!(item && accounts && categories)) {
    return <Screen>{null}</Screen>;
  }
  const nameOf = (wanted: string | undefined) =>
    [...accounts, ...categories].find(({ _id }) => _id === wanted)?.name;
  const active = isActive(item);
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () =>
            active ? (
              <IconButton
                icon="edit"
                label="Edit recurring item"
                onPress={() =>
                  router.push({
                    params: { id },
                    pathname: "/recurring/[id]/edit",
                  })
                }
              />
            ) : null,
          title: item.name,
        }}
      />
      <View style={styles.panel}>
        <Text tone="muted" variant="label">
          {everyText(item.every)}
        </Text>
        {item.amount === undefined ? null : (
          <Text numeric variant="title">
            {formatPeso(item.amount)}
          </Text>
        )}
        {active ? (
          <View style={styles.actions}>
            {item.auto ? null : (
              <Button
                onPress={() =>
                  router.push({
                    params: { due: item.nextDate, id },
                    pathname: "/recurring/[id]/pay",
                  })
                }
              >
                Pay
              </Button>
            )}
            <Button
              loading={pending}
              onPress={() => setStopping(true)}
              variant="secondary"
            >
              Stop
            </Button>
          </View>
        ) : null}
      </View>
      <List>
        <Detail
          label="Next date"
          value={
            active && item.nextDate ? formatDay(item.nextDate, today) : "Ended"
          }
        />
        {active && item.installment ? (
          <Detail label="Left to pay" value={leftText(item.installment)} />
        ) : null}
        <Detail
          label="Category"
          value={[nameOf(item.categoryId), nameOf(item.subcategoryId)]
            .filter(Boolean)
            .join(": ")}
        />
        <Detail label="Account" value={nameOf(item.accountId) ?? ""} />
        <Detail
          label="How it's logged"
          value={item.auto ? "Automatic" : "Asks first"}
        />
      </List>
      <Posted accounts={accounts} categories={categories} item={item} />
      <Dialog
        actionLabel="Stop"
        description="Nothing more is logged. What it already logged stays."
        onConfirm={() => run(() => stop({ id: item._id }))}
        onOpenChange={setStopping}
        open={stopping}
        title={`Stop ${item.name}?`}
      />
    </Screen>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <PlainRow>
      <RowText title={label} />
      <Text numberOfLines={1} style={styles.value} tone="muted">
        {value}
      </Text>
    </PlainRow>
  );
}

function Posted({
  accounts,
  categories,
  item,
}: {
  accounts: Account[];
  categories: Doc<"categories">[];
  item: Doc<"recurring">;
}) {
  const today = useToday();
  const { loadMore, results, status } = usePaginatedQuery(
    api.recurring.posted,
    { id: item._id },
    { initialNumItems: 50 }
  );
  const remove = useMutation(api.recurring.remove);
  const goBack = useGoBack();
  if (status === "LoadingFirstPage") {
    return null;
  }
  return (
    <View style={styles.history}>
      <Heading variant="dialogTitle">History</Heading>
      {results.length === 0 ? (
        <>
          <Text tone="muted" variant="small">
            Nothing logged yet.
          </Text>
          <ConfirmDelete
            name={item.name}
            onConfirm={() => remove({ id: item._id })}
            onDone={goBack}
          />
        </>
      ) : (
        <List>
          {results.map((row) => (
            <TransactionRow
              accounts={accounts}
              aside={formatDay(row.date, today)}
              categories={categories}
              key={row._id}
              onPress={() =>
                router.push({
                  params: { id: row._id },
                  pathname: "/transactions/[id]",
                })
              }
              row={row}
            />
          ))}
        </List>
      )}
      {status === "CanLoadMore" ? (
        <Button fullWidth onPress={() => loadMore(50)} variant="secondary">
          Show older
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  actions: {
    flexDirection: "row",
    marginTop: theme.spacing.small,
    gap: theme.spacing.small,
  },
  history: { gap: theme.spacing.medium },
  panel: {
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: 4,
    padding: theme.spacing.medium,
  },
  value: { maxWidth: "60%" },
}));
