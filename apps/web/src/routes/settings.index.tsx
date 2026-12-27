import { useClerk, useUser } from "@clerk/react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChevronRight, FileDown, LogOut, Repeat, Shapes } from "lucide-react";
import { useState } from "react";
import { AccentPicker } from "@/components/accent-picker";
import { Page } from "@/components/page";
import { ThemePicker } from "@/components/theme-picker";
import { Dialog } from "@/components/ui/dialog";
import { List, Row, RowText } from "@/components/ui/list";
import { Spinner } from "@/components/ui/spinner";
import { Text } from "@/components/ui/text";
import { convex } from "@/lib/convex";
import { useWaiting } from "@/lib/use-offline";
import { useSubmit } from "@/lib/use-submit";
import { exportCsv } from "@/shared/csv";
import { signOutText } from "@/shared/outbox";

export const Route = createFileRoute("/settings/")({ component: Settings });

function download({ name, text }: { name: string; text: string }) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
}

function Settings() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { run: leave } = useSubmit();
  const { pending, run } = useSubmit();
  const waiting = useWaiting().length;
  const [leaving, setLeaving] = useState(false);
  return (
    <Page title="Settings">
      <List>
        <Row onClick={() => navigate({ to: "/settings/categories" })}>
          <Shapes aria-hidden size={20} />
          <RowText title="Categories" />
          <ChevronRight aria-hidden size={18} />
        </Row>
        <Row onClick={() => navigate({ to: "/recurring" })}>
          <Repeat aria-hidden size={20} />
          <RowText title="Recurring items" />
          <ChevronRight aria-hidden size={18} />
        </Row>
        <Row
          onClick={() =>
            run(
              async () => download(await exportCsv(convex)),
              "Couldn't export. Try again."
            )
          }
        >
          <FileDown aria-hidden size={20} />
          <RowText
            detail="Every transaction, as a spreadsheet"
            title="Export to CSV"
          />
          {pending ? <Spinner size={18} /> : null}
        </Row>
      </List>
      <ThemePicker />
      <AccentPicker />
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
        description={signOutText(waiting)}
        onConfirm={() =>
          leave(async () => {
            convex.forget();
            await signOut();
          }, "Couldn't sign out. Try again.")
        }
        onOpenChange={setLeaving}
        open={leaving}
        title="Sign out?"
      />
    </Page>
  );
}
