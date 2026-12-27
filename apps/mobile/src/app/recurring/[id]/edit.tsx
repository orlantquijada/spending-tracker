import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { RecurringForm } from "@/components/recurring-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { toRecurringDraft } from "@/shared/recurring";

export default function EditRecurringScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const item = useQuery(api.recurring.list)?.find(({ _id }) => _id === id);
  const update = useMutation(api.recurring.update);
  const { pending, save } = useSave();
  const kind = categories?.find(({ _id }) => _id === item?.categoryId)?.kind;
  return (
    <Screen>
      {accounts && categories && item && kind ? (
        <RecurringForm
          accounts={accounts}
          categories={categories}
          initial={toRecurringDraft(item, kind)}
          installment={item.installment !== undefined}
          nextDate={item.nextDate}
          onSave={(saved, nextDate) =>
            save(() => update({ id: item._id, item: saved.item, nextDate }))
          }
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
