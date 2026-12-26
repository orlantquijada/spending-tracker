import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "convex/react";
import { AccountForm } from "@/components/account-form";
import { Page, useGoBack } from "@/components/page";
import { api } from "@/convex/_generated/api";
import { useSubmit } from "@/lib/use-submit";

export const Route = createFileRoute("/accounts/new")({
  component: NewAccount,
});

function NewAccount() {
  const goBack = useGoBack();
  const create = useMutation(api.accounts.create);
  const { pending, requestId, run } = useSubmit();
  return (
    <Page title="New account">
      <AccountForm
        onSave={async (account) => {
          if (await run(() => create({ account, requestId }))) {
            goBack();
          }
        }}
        pending={pending}
      />
    </Page>
  );
}
