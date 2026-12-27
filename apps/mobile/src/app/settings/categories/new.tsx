import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { CategoryForm } from "@/components/category-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useSave } from "@/lib/use-save";
import { nextColor } from "@/shared/categories";

export default function NewCategoryScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind = params.kind === "income" ? "income" : "spending";
  const all = useQuery(api.categories.list);
  const create = useMutation(api.categories.create);
  const { pending, save } = useSave();
  return (
    <Screen title={kind === "income" ? "New income category" : "New category"}>
      {all ? (
        <CategoryForm
          initial={{ color: nextColor(all, kind), icon: "other", name: "" }}
          onSave={(look) => save(() => create({ ...look, kind }))}
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
