import { useClerk, useUser } from "@clerk/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronRight, LogOut, Shapes } from "lucide-react";
import { useState } from "react";
import { Page } from "@/components/page";
import { Dialog } from "@/components/ui/dialog";
import { List, Row, RowText } from "@/components/ui/list";
import { Text } from "@/components/ui/text";

export const Route = createFileRoute("/settings/")({ component: Settings });

function Settings() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { signOut } = useClerk();
  const [leaving, setLeaving] = useState(false);
  return (
    <Page title="Settings">
      <List>
        <Row onClick={() => navigate({ to: "/settings/categories" })}>
          <Shapes aria-hidden size={20} />
          <RowText title="Categories" />
          <ChevronRight aria-hidden size={18} />
        </Row>
      </List>
      <List>
        <Row onClick={() => setLeaving(true)}>
          <LogOut aria-hidden size={20} />
          <RowText
            detail={user?.primaryEmailAddress?.emailAddress}
            title="Sign out"
          />
        </Row>
      </List>
      <Text tone="muted" variant="small">
        Amounts are in pesos, and days follow Manila time.
      </Text>
      <Dialog
        actionLabel="Sign out"
        description="Your data stays saved. Sign in again to see it."
        onConfirm={() => signOut()}
        onOpenChange={setLeaving}
        open={leaving}
        title="Sign out?"
      />
    </Page>
  );
}
