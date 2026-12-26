import { useMutation, useQuery } from "convex/react";
import { Stack, useLocalSearchParams } from "expo-router";
import { LoanPayForm } from "@/components/loan-pay-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { success } from "@/lib/haptics";
import { useAccounts } from "@/lib/use-accounts";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";
import { loansIn, writeOffTitle } from "@/shared/loans";

export default function PayLoanScreen() {
  const params = useLocalSearchParams<{ id: string; writeOff?: string }>();
  const writeOff = params.writeOff === "true";
  const goBack = useGoBack();
  const accounts = useAccounts();
  const categories = useQuery(api.categories.list);
  const loan = loansIn(accounts ?? []).find(({ _id }) => _id === params.id);
  const pay = useMutation(api.loans.pay);
  const giveUp = useMutation(api.loans.writeOff);
  const { pending, requestId, run } = useSubmit();
  return (
    <Screen>
      {loan && writeOff ? (
        <Stack.Screen options={{ title: writeOffTitle(loan.direction) }} />
      ) : null}
      {accounts && categories && loan ? (
        <LoanPayForm
          accounts={accounts}
          categories={categories}
          loan={loan}
          onSave={async ({ accountId, categoryId, interest, ...rest }) => {
            const entry = { ...rest, id: loan._id, requestId };
            const save = async () => {
              if (writeOff && categoryId) {
                await giveUp({ ...entry, categoryId });
              } else if (accountId) {
                await pay({ ...entry, accountId, categoryId, interest });
              }
            };
            if (await run(save)) {
              success();
              goBack();
            }
          }}
          pending={pending}
          writeOff={writeOff}
        />
      ) : null}
    </Screen>
  );
}
