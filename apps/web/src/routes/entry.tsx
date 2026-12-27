import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "convex/react";
import { EntryForm } from "@/components/entry-form";
import { api } from "@/convex/_generated/api";
import { toId } from "@/lib/to-id";
import { useAccounts } from "@/lib/use-accounts";

export const Route = createFileRoute("/entry")({
  component: NewEntry,
  validateSearch: (search) => ({
    category: toId("categories", search.category),
  }),
});

function NewEntry() {
  const { category: categoryId } = Route.useSearch();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const recent = useQuery(api.transactions.recent);
  const save = useMutation(api.transactions.save);
  return accounts && categories && recent ? (
    <EntryForm
      accounts={accounts}
      categories={categories}
      initial={{ amount: "", categoryId, note: "" }}
      onSave={(entry, requestId) => save({ entry, requestId })}
      recent={recent}
    />
  ) : null;
}
