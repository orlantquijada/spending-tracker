import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { CategoryForm } from "@/components/category-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { nextColor } from "@/shared/categories";

export default function NewCategoryScreen() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind = params.kind === "income" ? "income" : "spending";
  const all = useQuery(api.categories.list);
  const create = useMutation(api.categories.create);
  const goBack = useGoBack();
  const { pending, run } = useSubmit();
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: kind === "income" ? "New income category" : "New category",
        }}
      />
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
    </Screen>
  );
}
