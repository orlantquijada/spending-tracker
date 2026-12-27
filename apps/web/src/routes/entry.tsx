import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { EntryForm } from "@/components/entry-form";
import { api } from "@/convex/_generated/api";
import { convex } from "@/lib/convex";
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
  return accounts && categories && recent ? (
    <EntryForm
      accounts={accounts}
      categories={categories}
      initial={{ amount: "", categoryId, note: "" }}
      onSave={convex.saveEntry}
      recent={recent}
      worksOffline
    />
  ) : null;
}
