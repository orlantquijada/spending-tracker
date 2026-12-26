import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { EntryForm } from "@/components/entry-form";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAccounts } from "@/lib/use-accounts";

export default function NewEntryScreen() {
  const { category } = useLocalSearchParams<{ category: Id<"categories"> }>();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const recent = useQuery(api.transactions.recent);
  const save = useMutation(api.transactions.save);
  return accounts && categories && recent ? (
    <EntryForm
      accounts={accounts}
      categories={categories}
      initial={{ amount: "", categoryId: category, note: "" }}
      onSave={(entry, requestId) => save({ entry, requestId })}
      recent={recent}
    />
  ) : null;
}
