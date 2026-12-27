import * as stylex from "@stylexjs/stylex";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { Archive, ArchiveRestore } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { CategoryForm } from "@/components/category-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Page, useGoBack } from "@/components/page";
import { RenameInput } from "@/components/rename-input";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { List, PlainRow } from "@/components/ui/list";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useSubmit } from "@/lib/use-submit";
import { MAX_NAME, subsOf } from "@/shared/categories";
import { layout } from "@/styles/tokens.stylex";

export const Route = createFileRoute("/settings/categories/$id")({
  component: EditCategory,
});

function EditCategory() {
  const { id } = Route.useParams();
  const goBack = useGoBack();
  const all = useQuery(api.categories.list);
  const update = useMutation(api.categories.update);
  const setArchived = useMutation(api.categories.setArchived);
  const remove = useMutation(api.categories.remove);
  const { pending, run } = useSubmit();
  const category = all?.find(({ _id }) => _id === id);
  const hasSubs = all?.some(({ parentId }) => parentId === id);
  return (
    <Page title={category?.name ?? "Category"}>
      {category && all ? (
        <>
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
          <div {...stylex.props(styles.group)}>
            <Button
              fullWidth
              onClick={async () => {
                if (
                  await run(() =>
                    setArchived({ archived: true, id: category._id })
                  )
                ) {
                  goBack();
                }
              }}
              size="lg"
              variant="outline"
            >
              Archive
            </Button>
            <Text as="p" tone="muted" variant="small">
              Archiving hides it from entry. Old transactions keep it.
            </Text>
          </div>
          <div {...stylex.props(styles.group)}>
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
            <Text as="p" tone="muted" variant="small">
              You can delete it only while nothing uses it.
            </Text>
          </div>
        </>
      ) : null}
    </Page>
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
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const { _id: parentId, color, icon, kind } = parent;
    if (await run(() => create({ color, icon, kind, name, parentId }))) {
      setName("");
    }
  };
  return (
    <section {...stylex.props(styles.group)}>
      <Text as="h2" variant="label">
        Sub-categories
      </Text>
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
              icon={Archive}
              label={`Archive ${sub.name}`}
              onClick={() =>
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
            <span {...stylex.props(styles.grow)}>
              <Text tone="muted">{sub.name} (archived)</Text>
            </span>
            <IconButton
              icon={ArchiveRestore}
              label={`Restore ${sub.name}`}
              onClick={() =>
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
          <form onSubmit={add} {...stylex.props(styles.add)}>
            <Input
              aria-label="New sub-category"
              autoComplete="off"
              enterKeyHint="done"
              maxLength={MAX_NAME}
              onValueChange={setName}
              placeholder="Add a sub-category"
              value={name}
            />
            <Button
              disabled={!name.trim()}
              loading={pending}
              type="submit"
              variant="secondary"
            >
              Add
            </Button>
          </form>
        </PlainRow>
      </List>
    </section>
  );
}

const styles = stylex.create({
  add: {
    alignItems: "center",
    display: "flex",
    flexGrow: 1,
    gap: layout.spaceSmall,
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
  grow: { flexGrow: 1, minWidth: 0, overflowWrap: "anywhere" },
});
