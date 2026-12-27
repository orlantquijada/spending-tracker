import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { ChevronRight, Plus } from "lucide-react";
import { CategoryBadge } from "@/components/category-tile";
import { ConfirmDelete } from "@/components/confirm-button";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";
import { List, PlainRow, Row, RowText } from "@/components/ui/list";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";
import { subsOf, topLevel } from "@/shared/categories";

type Kind = "income" | "spending";

export const Route = createFileRoute("/settings/categories/")({
  component: Categories,
  validateSearch: (search): { kind?: Kind } =>
    search.kind === "income" ? { kind: "income" } : {},
});

function Categories() {
  const { kind = "spending" } = Route.useSearch();
  const navigate = useNavigate();
  const all = useQuery(api.categories.list) ?? [];
  const setArchived = useMutation(api.categories.setArchived);
  const remove = useMutation(api.categories.remove);
  const { run } = useSubmit();
  const archived = all.filter(
    (c) => c.kind === kind && c.archived && !c.parentId
  );
  return (
    <Page
      actions={
        <Button
          nativeButton={false}
          render={<Link search={{ kind }} to="/settings/categories/new" />}
          size="sm"
          variant="secondary"
        >
          <Plus aria-hidden size={16} />
          Add
        </Button>
      }
      title="Categories"
    >
      <Segmented
        label="Kind"
        onChange={(next) =>
          navigate({
            replace: true,
            search: { kind: next },
            to: "/settings/categories",
          })
        }
        options={[
          { label: "Spending", value: "spending" },
          { label: "Income", value: "income" },
        ]}
        value={kind}
      />
      <List>
        {topLevel(all, kind).map((category) => (
          <Row
            key={category._id}
            onClick={() =>
              navigate({
                params: { id: category._id },
                to: "/settings/categories/$id",
              })
            }
          >
            <CategoryBadge category={category} />
            <RowText
              detail={subsOf(all, category._id)
                .map(({ name }) => name)
                .join(", ")}
              title={category.name}
            />
            <ChevronRight aria-hidden size={18} />
          </Row>
        ))}
      </List>
      {archived.length > 0 ? (
        <>
          <Text as="h2" tone="muted" variant="label">
            Archived
          </Text>
          <List>
            {archived.map((category) => (
              <PlainRow key={category._id}>
                <CategoryBadge category={category} />
                <RowText title={category.name} />
                <Button
                  aria-label={`Restore ${category.name}`}
                  onClick={() =>
                    run(() =>
                      setArchived({ archived: false, id: category._id })
                    )
                  }
                  size="sm"
                  variant="secondary"
                >
                  Restore
                </Button>
                <ConfirmDelete
                  look="icon"
                  name={category.name}
                  onConfirm={() => remove({ id: category._id })}
                />
              </PlainRow>
            ))}
          </List>
        </>
      ) : null}
    </Page>
  );
}
