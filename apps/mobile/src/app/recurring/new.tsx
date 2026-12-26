import { useMutation, useQuery } from "convex/react";
import { RecurringForm } from "@/components/recurring-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";

export default function NewRecurringScreen() {
  const goBack = useGoBack();
  const today = useToday();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const create = useMutation(api.recurring.create);
  const { pending, run } = useSubmit();
  return (
    <Screen>
      {accounts && categories ? (
        <RecurringForm
          accounts={accounts}
          categories={categories}
          onSave={async (saved, date) => {
            if (
              await run(() => create({ ...saved, nextDate: date ?? today }))
            ) {
              goBack();
            }
          }}
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
