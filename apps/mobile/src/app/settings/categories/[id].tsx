import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { CategoryForm } from "@/components/category-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { RenameInput } from "@/components/rename-input";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { List, PlainRow, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { MAX_NAME, subsOf } from "@/shared/categories";

export default function EditCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const all = useQuery(api.categories.list);
  const update = useMutation(api.categories.update);
  const setArchived = useMutation(api.categories.setArchived);
  const remove = useMutation(api.categories.remove);
  const goBack = useGoBack();
  const { pending, run } = useSubmit();
  const category = all?.find(({ _id }) => _id === id);
  const hasSubs = all?.some(({ parentId }) => parentId === id);
  if (!(category && all)) {
    return <Screen>{null}</Screen>;
  }
  return (
    <Screen>
      <Stack.Screen options={{ title: category.name }} />
      <SubCategories all={all} parent={category} />
      <CategoryForm
        initial={category}
        onSave={async ({ color, icon, name }) => {
          if (
            await run(() => update({ color, icon, id: category._id, name }))
          ) {
            goBack();
          }
        }}
        pending={pending}
      />
      <View style={styles.group}>
        <Button
          fullWidth
          onPress={async () => {
            if (
              await run(() => setArchived({ archived: true, id: category._id }))
            ) {
              goBack();
            }
          }}
          size="lg"
          variant="outline"
        >
          Archive
        </Button>
        <Text tone="muted" variant="small">
          Archiving hides it from entry. Old transactions keep it.
        </Text>
      </View>
      <View style={styles.group}>
        <ConfirmDelete
          description={
            hasSubs
              ? "Its sub-categories go too. You can't undo this."
              : undefined
          }
          name={category.name}
          onDelete={() => remove({ id: category._id })}
          onDone={goBack}
        />
        <Text tone="muted" variant="small">
          You can delete it only while nothing uses it.
        </Text>
      </View>
    </Screen>
  );
}

/** Adding, renaming, archiving, and deleting each save right away. */
function SubCategories({
  all,
  parent,
}: {
  all: Doc<"categories">[];
  parent: Doc<"categories">;
}) {
  const create = useMutation(api.categories.create);
  const update = useMutation(api.categories.update);
  const setArchived = useMutation(api.categories.setArchived);
  const remove = useMutation(api.categories.remove);
  const { pending, run } = useSubmit();
  const [name, setName] = useState("");
  const archived = all.filter((c) => c.parentId === parent._id && c.archived);
  const add = async () => {
    const { _id: parentId, color, icon, kind } = parent;
    if (await run(() => create({ color, icon, kind, name, parentId }))) {
      setName("");
    }
  };
  return (
    <View style={styles.group}>
      <Text variant="label">Sub-categories</Text>
      <List>
        {subsOf(all, parent._id).map((sub) => (
          <PlainRow key={sub._id}>
            <RenameInput
              name={sub.name}
              onRename={(next) =>
                run(() =>
                  update({
                    color: sub.color,
                    icon: sub.icon,
                    id: sub._id,
                    name: next,
                  })
                )
              }
            />
            <IconButton
              icon="archive"
              label={`Archive ${sub.name}`}
              onPress={() =>
                run(() => setArchived({ archived: true, id: sub._id }))
              }
            />
            <ConfirmDelete
              icon
              name={sub.name}
              onDelete={() => remove({ id: sub._id })}
            />
          </PlainRow>
        ))}
        {archived.map((sub) => (
          <PlainRow key={sub._id}>
            <RowText detail="Archived" title={sub.name} />
            <IconButton
              icon="unarchive"
              label={`Restore ${sub.name}`}
              onPress={() =>
                run(() => setArchived({ archived: false, id: sub._id }))
              }
            />
            <ConfirmDelete
              icon
              name={sub.name}
              onDelete={() => remove({ id: sub._id })}
            />
          </PlainRow>
        ))}
        <PlainRow>
          <View style={styles.grow}>
            <Input
              accessibilityLabel="New sub-category"
              maxLength={MAX_NAME}
              onChangeText={setName}
              onSubmitEditing={add}
              placeholder="Add a sub-category"
              returnKeyType="done"
              value={name}
            />
          </View>
          <Button
            disabled={!name.trim()}
            loading={pending}
            onPress={add}
            variant="secondary"
          >
            Add
          </Button>
        </PlainRow>
      </List>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
  grow: { flex: 1 },
}));
