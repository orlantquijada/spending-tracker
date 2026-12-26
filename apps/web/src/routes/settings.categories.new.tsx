import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { CategoryForm } from "@/components/category-form";
import { Page, useGoBack } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";
import { nextColor } from "@/shared/categories";

export const Route = createFileRoute("/settings/categories/new")({
  component: NewCategory,
  validateSearch: (search): { kind: "income" | "spending" } => ({
    kind: search.kind === "income" ? "income" : "spending",
  }),
});

function NewCategory() {
  const { kind } = Route.useSearch();
  const goBack = useGoBack();
  const all = useQuery(api.categories.list);
  const create = useMutation(api.categories.create);
  const { pending, run } = useSubmit();
  return (
    <Page title={kind === "income" ? "New income category" : "New category"}>
      {all ? (
        <CategoryForm
          initial={{ color: nextColor(all, kind), icon: "other", name: "" }}
          onSave={async (look) => {
            if (await run(() => create({ ...look, kind }))) {
              goBack();
            }
          }}
          pending={pending}
        />
      ) : null}
    </Page>
  );
}
