import { useMutation } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { LoanForm } from "@/components/loan-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useSave } from "@/lib/use-save";
import { EMPTY_LOAN } from "@/shared/loans";

export default function NewLoanScreen() {
  const { person = "" } = useLocalSearchParams<{ person?: string }>();
  const accounts = useAccounts();
  const create = useMutation(api.loans.create);
  const { pending, requestId, save } = useSave();
  return (
    <Screen>
      {accounts ? (
        <LoanForm
          accounts={accounts}
          initial={{ ...EMPTY_LOAN, person }}
          onSave={(loan, direction) =>
            save(() => create({ ...loan, direction, requestId }))
          }
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
