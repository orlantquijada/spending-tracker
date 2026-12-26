import { useMutation } from "convex/react";
import { AccountForm } from "@/components/account-form";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSubmit } from "@/lib/use-submit";

/** Adds an account, on its own screen or in the account picker. */
export function NewAccount({
  onCreated,
}: {
  onCreated: (id: Id<"accounts">) => void;
}) {
  const create = useMutation(api.accounts.create);
  const { pending, requestId, run } = useSubmit();
  return (
    <AccountForm
      onSave={(account) =>
        run(async () => onCreated(await create({ account, requestId })))
      }
      pending={pending}
    />
  );
}
