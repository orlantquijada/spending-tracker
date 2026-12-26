import { useMutation } from "convex/react";
import { AccountForm } from "@/components/account-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useGoBack } from "@/lib/use-go-back";
import { useSubmit } from "@/lib/use-submit";

export default function NewAccountScreen() {
  const create = useMutation(api.accounts.create);
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit();
  return (
    <Screen>
      <AccountForm
        onSave={async (account) => {
          if (await run(() => create({ account, requestId }))) {
            goBack();
          }
        }}
        pending={pending}
      />
    </Screen>
  );
}
