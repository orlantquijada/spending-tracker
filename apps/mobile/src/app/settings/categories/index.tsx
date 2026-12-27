import { useMutation, useQuery } from "convex/react";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { CategoryBadge } from "@/components/category-tile";
import { ConfirmDelete } from "@/components/confirm-button";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, PlainRow, Row, RowText } from "@/components/ui/list";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";
import { subsOf, topLevel } from "@/shared/categories";

export default function CategoriesScreen() {
  const [kind, setKind] = useState<"income" | "spending">("spending");
  const all = useQuery(api.categories.list) ?? [];
  const setArchived = useMutation(api.categories.setArchived);
  const remove = useMutation(api.categories.remove);
  const { run } = useSubmit();
  const archived = all.filter(
    (c) => c.kind === kind && c.archived && !c.parentId
  );
  return (
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="add"
              label="Add a category"
              onPress={() =>
                router.push({
                  params: { kind },
                  pathname: "/settings/categories/new",
                })
              }
            />
          ),
        }}
      />
      <Segmented
        onChange={setKind}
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
            onPress={() =>
              router.push({
                params: { id: category._id },
                pathname: "/settings/categories/[id]",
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
            <Icon name="chevron_right" />
          </Row>
        ))}
      </List>
      {archived.length > 0 ? (
        <>
          <Text tone="muted" variant="label">
            Archived
          </Text>
          <List>
            {archived.map((category) => (
              <PlainRow key={category._id}>
                <CategoryBadge category={category} />
                <RowText title={category.name} />
                <Button
                  label={`Restore ${category.name}`}
                  onPress={() =>
                    run(() =>
                      setArchived({ archived: false, id: category._id })
                    )
                  }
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
    </Screen>
  );
}
