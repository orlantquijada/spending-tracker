import { useMutation } from "convex/react";
import { useLocalSearchParams } from "expo-router";
import { LoanForm } from "@/components/loan-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { EMPTY_LOAN } from "@/shared/loans";

export default function NewLoanScreen() {
  const { person = "" } = useLocalSearchParams<{ person?: string }>();
  const goBack = useGoBack();
  const accounts = useAccounts();
  const create = useMutation(api.loans.create);
  const { pending, requestId, run } = useSubmit();
  return (
    <Screen>
      {accounts ? (
        <LoanForm
          accounts={accounts}
          initial={{ ...EMPTY_LOAN, person }}
          onSave={async (loan, direction) => {
            if (await run(() => create({ ...loan, direction, requestId }))) {
              goBack();
            }
          }}
          pending={pending}
        />
      ) : null}
    </Screen>
  );
}
