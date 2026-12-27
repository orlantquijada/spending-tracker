import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { ConfirmDelete } from "@/components/confirm-button";
import { Page, useGoBack } from "@/components/page";
import { TransactionRow } from "@/components/transaction-row";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { IconLink } from "@/components/ui/icon-button";
import { List, PlainRow, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { formatDay, formatPeso } from "@/shared/format";
import { everyText, isActive, leftText } from "@/shared/recurring";
import { colors, layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/recurring/$id/")({
  component: RecurringPage,
});

function RecurringPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const today = useToday();
  const item = useQuery(api.recurring.list)?.find(({ _id }) => _id === id);
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const stop = useMutation(api.recurring.stop);
  const { pending, run } = useSubmit();
  const [stopping, setStopping] = useState(false);
  if (!(item && accounts && categories)) {
    return <Page title="Recurring item">{null}</Page>;
  }
  const nameOf = (wanted: string | undefined) =>
    [...accounts, ...categories].find(({ _id }) => _id === wanted)?.name;
  const active = isActive(item);
  return (
    <Page
      actions={
        active ? (
          <IconLink
            icon={Pencil}
            label="Edit recurring item"
            params={{ id }}
            size="lg"
            to="/recurring/$id/edit"
          />
        ) : null
      }
      title={item.name}
    >
      <section {...stylex.props(styles.panel)}>
        <Text tone="muted" variant="label">
          {everyText(item.every)}
        </Text>
        {item.amount === undefined ? null : (
          <Text as="p" numeric variant="title">
            {formatPeso(item.amount)}
          </Text>
        )}
        {active ? (
          <div {...stylex.props(styles.actions)}>
            {item.auto ? null : (
              <Button
                onClick={() =>
                  navigate({
                    params: { id },
                    search: { due: item.nextDate ?? "" },
                    to: "/recurring/$id/pay",
                  })
                }
              >
                Pay
              </Button>
            )}
            <Button
              loading={pending}
              onClick={() => setStopping(true)}
              variant="secondary"
            >
              Stop
            </Button>
          </div>
        ) : null}
      </section>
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
    </Page>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <PlainRow>
      <RowText title={label} />
      <span {...stylex.props(styles.value)}>
        <Text tone="muted">{value}</Text>
      </span>
    </PlainRow>
  );
}

function Posted({
  accounts,
  categories,
  item,
}: {
  accounts: NonNullable<ReturnType<typeof useAccounts>>;
  categories: Doc<"categories">[];
  item: Doc<"recurring">;
}) {
  const today = useToday();
  const navigate = useNavigate();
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
    <section {...stylex.props(styles.history)}>
      <Text as="h2" variant="dialogTitle">
        History
      </Text>
      {results.length === 0 ? (
        <>
          <Text as="p" tone="muted" variant="small">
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
              onClick={() =>
                navigate({ params: { id: row._id }, to: "/transactions/$id" })
              }
              row={row}
            />
          ))}
        </List>
      )}
      {status === "CanLoadMore" ? (
        <Button onClick={() => loadMore(50)} variant="secondary">
          Show older
        </Button>
      ) : null}
    </section>
  );
}

const styles = stylex.create({
  actions: {
    display: "flex",
    gap: layout.spaceSmall,
    marginTop: layout.spaceSmall,
  },
  history: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
  },
  panel: {
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: 4,
    overflowWrap: "anywhere",
    padding: layout.spaceMedium,
  },
  value: {
    maxWidth: "60%",
    overflow: "hidden",
    textAlign: "end",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});
