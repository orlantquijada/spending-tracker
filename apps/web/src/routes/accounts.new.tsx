import { createFileRoute } from "@tanstack/react-router";
import { NewAccount } from "@/components/new-account";
import { Page, useGoBack } from "@/components/page";

export const Route = createFileRoute("/accounts/new")({
  component: NewAccountPage,
});

function NewAccountPage() {
  return (
    <Page title="New account">
      <NewAccount onCreated={useGoBack()} />
    </Page>
  );
}
