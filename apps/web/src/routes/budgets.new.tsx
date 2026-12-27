import * as stylex from "@stylexjs/stylex";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { BudgetForm } from "@/components/budget-form";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryPicker } from "@/components/category-picker";
import { Page, useGoBack } from "@/components/page";
import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSubmit } from "@/lib/use-submit";
import { subsOf } from "@/shared/categories";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/budgets/new")({ component: NewBudget });

function NewBudget() {
  const goBack = useGoBack();
  const create = useMutation(api.budgets.create);
  const categories = useQuery(api.categories.list) ?? [];
  const { pending, run } = useSubmit();
  const [picking, setPicking] = useState(false);
  const [categoryId, setCategoryId] = useState<Id<"categories">>();
  const [subId, setSubId] = useState<Id<"categories">>();
  const category = categories.find(({ _id }) => _id === categoryId);
  const subs = subsOf(categories, categoryId);
  const chosen = subs.find(({ _id }) => _id === subId) ?? category;
  return (
    <Page title="New budget">
      <div {...stylex.props(styles.group)}>
        <Text variant="label">Category</Text>
        <div {...stylex.props(styles.chips)}>
          <Pill
            aria-label={`Category: ${category?.name ?? "none"}. Change`}
            onClick={() => setPicking(true)}
            variant="secondary"
          >
            {category ? (
              <CategoryIcon
                color={category.color}
                name={category.icon}
                size={18}
              />
            ) : null}
            <span {...stylex.props(styles.cut)}>
              {category?.name ?? "Choose a category"}
            </span>
            <ChevronDown aria-hidden size={16} />
          </Pill>
        </div>
        {subs.length > 0 ? (
          <>
            <Text as="p" tone="muted" variant="small">
              Counts all of it, or only:
            </Text>
            <div {...stylex.props(styles.chips)}>
              {subs.map(({ _id: id, name }) => (
                <Pill
                  aria-pressed={id === subId}
                  key={id}
                  onClick={() => setSubId(id === subId ? undefined : id)}
                  selected={id === subId}
                >
                  <span {...stylex.props(styles.cut)}>{name}</span>
                </Pill>
              ))}
            </div>
          </>
        ) : null}
      </div>
      <BudgetForm
        onSave={
          chosen
            ? async (budget) => {
                if (
                  await run(() => create({ ...budget, categoryId: chosen._id }))
                ) {
                  goBack();
                }
              }
            : undefined
        }
        pending={pending}
      />
      <CategoryPicker
        categories={categories}
        kind="spending"
        onChange={(id) => {
          setCategoryId(id);
          setSubId(undefined);
        }}
        onOpenChange={setPicking}
        open={picking}
      />
    </Page>
  );
}

const styles = stylex.create({
  chips: { display: "flex", flexWrap: "wrap", gap: layout.spaceSmall },
  cut: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
