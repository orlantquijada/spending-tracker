import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { BudgetForm } from "@/components/budget-form";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryPicker } from "@/components/category-picker";
import { Screen } from "@/components/screen";
import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { subsOf } from "@/shared/categories";

export default function NewBudgetScreen() {
  const create = useMutation(api.budgets.create);
  const categories = useQuery(api.categories.list) ?? [];
  const goBack = useGoBack();
  const { pending, run } = useSubmit();
  const [picking, setPicking] = useState(false);
  const [categoryId, setCategoryId] = useState<Id<"categories">>();
  const [subId, setSubId] = useState<Id<"categories">>();
  const category = categories.find(({ _id }) => _id === categoryId);
  const subs = subsOf(categories, categoryId);
  const chosen = subs.find(({ _id }) => _id === subId) ?? category;
  return (
    <Screen>
      <View style={styles.group}>
        <Text variant="label">Category</Text>
        <View style={styles.chips}>
          <Pill
            accessibilityLabel={`Category: ${category?.name ?? "none"}. Change`}
            onPress={() => setPicking(true)}
            variant="secondary"
          >
            {category ? (
              <CategoryIcon
                color={category.color}
                name={category.icon}
                size={18}
              />
            ) : null}
            <Text numberOfLines={1} style={styles.cut} variant="label">
              {category?.name ?? "Choose a category"}
            </Text>
            <Icon name="expand_more" size={18} />
          </Pill>
        </View>
        {subs.length > 0 ? (
          <>
            <Text tone="muted" variant="small">
              Counts all of it, or only:
            </Text>
            <View style={styles.chips}>
              {subs.map(({ _id: id, name }) => (
                <Pill
                  accessibilityState={{ selected: id === subId }}
                  key={id}
                  onPress={() => setSubId(id === subId ? undefined : id)}
                  selected={id === subId}
                >
                  {name}
                </Pill>
              ))}
            </View>
          </>
        ) : null}
      </View>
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
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.small },
  cut: { flexShrink: 1 },
  group: { gap: theme.spacing.small },
}));
