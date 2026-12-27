import { useMutation, useQuery } from "convex/react";
import { RecurringForm } from "@/components/recurring-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { useToday } from "@/lib/use-today";

export default function NewRecurringScreen() {
  const today = useToday();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const create = useMutation(api.recurring.create);
  const { pending, save } = useSave();
  return (
    <Screen>
      {accounts && categories ? (
        <RecurringForm
          accounts={accounts}
          categories={categories}
          onSave={(saved, date) =>
            save(() => create({ ...saved, nextDate: date ?? today }))
          }
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
