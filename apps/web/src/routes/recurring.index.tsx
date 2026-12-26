import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { ChevronDown, Plus } from "lucide-react";
import { useState } from "react";
import { CategoryBadge } from "@/components/category-tile";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { IconLink } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useToday } from "@/lib/use-today";
import { formatChange } from "@/shared/format";
import { itemText, splitItems } from "@/shared/recurring";
import { colors, layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/recurring/")({ component: Recurring });

function Recurring() {
  const navigate = useNavigate();
  const items = useQuery(api.recurring.list);
  const categories = useQuery(api.categories.list) ?? [];
  const [showEnded, setShowEnded] = useState(false);
  const { active, ended } = splitItems(items ?? []);
  const row = (item: Doc<"recurring">) => (
    <ItemRow
      category={categories.find(({ _id }) => _id === item.categoryId)}
      item={item}
      key={item._id}
      onClick={() =>
        navigate({ params: { id: item._id }, to: "/recurring/$id" })
      }
    />
  );
  return (
    <Page
      actions={
        <IconLink
          icon={Plus}
          label="Add a recurring item"
          size="lg"
          to="/recurring/new"
        />
      }
      title="Recurring items"
    >
      {items && active.length === 0 ? (
        <section {...stylex.props(styles.empty)}>
          <Text as="h2" variant="dialogTitle">
            What repeats?
          </Text>
          <Text as="p" tone="muted" variant="small">
            Add subscriptions and your salary. They're logged on their dates,
            even if you don't open the app.
          </Text>
          <Button onClick={() => navigate({ to: "/recurring/new" })} size="lg">
            Add a recurring item
          </Button>
        </section>
      ) : null}
      {active.length > 0 ? <List>{active.map(row)}</List> : null}
      {ended.length > 0 ? (
        <List>
          <Row expanded={showEnded} onClick={() => setShowEnded(!showEnded)}>
            <RowText title={`Ended (${ended.length})`} />
            <ChevronDown
              aria-hidden
              size={18}
              {...stylex.props(showEnded && styles.flipped)}
            />
          </Row>
          {showEnded ? ended.map(row) : null}
        </List>
      ) : null}
    </Page>
  );
}

function ItemRow({
  category,
  item,
  onClick,
}: {
  category: Doc<"categories"> | undefined;
  item: Doc<"recurring">;
  onClick: () => void;
}) {
  const today = useToday();
  const income = category?.kind === "income";
  return (
    <Row onClick={onClick}>
      <CategoryBadge category={category} />
      <RowText detail={itemText(item, today)} title={item.name} wrap />
      {item.amount === undefined ? null : (
        <Text numeric tone={income ? "accent" : "default"}>
          {formatChange(income ? item.amount : 0 - item.amount)}
        </Text>
      )}
    </Row>
  );
}

const styles = stylex.create({
  empty: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderRadius: layout.radiusTile,
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceMedium,
    padding: layout.spaceMedium,
  },
  flipped: { transform: "rotate(180deg)" },
});
