import { useMutation } from "convex/react";
import { router } from "expo-router";
import { AccountForm } from "@/components/account-form";
import { Screen } from "@/components/screen";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";

export default function NewAccountScreen() {
  const create = useMutation(api.accounts.create);
  const { pending, requestId, run } = useSubmit();
  return (
    <Screen>
      <AccountForm
        onSave={async (account) => {
          if (await run(() => create({ account, requestId }))) {
            router.back();
          }
        }}
        pending={pending}
      />
    </Screen>
  );
}
