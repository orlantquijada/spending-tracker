import * as stylex from "@stylexjs/stylex";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { AccountPicker } from "@/components/account-picker";
import { AmountInput } from "@/components/amount-input";
import { Chips, EntryScreen } from "@/components/entry-screen";
import { useGoBack } from "@/components/page";
import { Pill } from "@/components/ui/pill";
import { Text } from "@/components/ui/text";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { transferTitle, useTransfer } from "@/shared/transfer";
import { colors } from "@/styles/tokens.stylex";

type Form = ReturnType<typeof useTransfer<Account>>;

/** Moves money between two accounts, pays a card, or sets money aside. */
export function TransferForm({
  accounts,
  actions,
  initial,
  onSave,
  worksOffline,
}: {
  accounts: Account[];
  actions?: ReactNode;
  initial: Form["draft"];
  onSave: (
    entry: NonNullable<Form["entry"]>,
    requestId: string
  ) => Promise<unknown>;
  /** `onSave` keeps the transfer on the phone until there's a connection. */
  worksOffline?: boolean;
}) {
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit({ worksOffline });
  // Kept apart, so the title holds still while the sheet slides away.
  const [side, setSide] = useState<"from" | "to">("from");
  const [picking, setPicking] = useState(false);
  const [lastAccountId] = useState(lastAccount.get);
  const form = useTransfer({
    accounts,
    initial,
    lastAccountId,
    today: useToday(),
  });
  const { choices, draft, entry, feeField, from, hint, pick, set, to } = form;
  const save = async () => {
    if (entry && (await run(() => onSave(entry, requestId)))) {
      goBack();
    }
  };
  const choose = (next: typeof side) => {
    setSide(next);
    setPicking(true);
  };
  return (
    <>
      <EntryScreen
        actions={actions}
        form={form}
        onSave={entry && save}
        saving={pending}
        title={
          <Text as="h1" variant="dialogTitle">
            {transferTitle(from, to)}
          </Text>
        }
      >
        {choices.length > 0 ? (
          <Chips>
            {choices.map(({ label, typed }) => (
              <Pill
                aria-pressed={typed === draft.amount}
                key={label}
                onClick={() => set({ amount: typed })}
                selected={typed === draft.amount}
              >
                {label}
              </Pill>
            ))}
          </Chips>
        ) : null}
        <div {...stylex.props(styles.sides)}>
          <Side account={from} label="From" onClick={() => choose("from")} />
          <ArrowRight aria-hidden size={18} />
          <Side account={to} label="To" onClick={() => choose("to")} />
        </div>
        {feeField ? (
          <div {...stylex.props(styles.fee)}>
            <span {...stylex.props(styles.words)}>
              <Text variant="label">Fee</Text>
              {feeField.detail ? (
                <Text tone="muted" variant="caption">
                  {feeField.detail}
                </Text>
              ) : null}
            </span>
            <div {...stylex.props(styles.feeInput)}>
              <AmountInput
                aria-label="Fee"
                onValueChange={(fee) => set({ fee })}
                value={feeField.text}
              />
            </div>
          </div>
        ) : null}
        {hint ? (
          <Text as="p" tone="muted" variant="small">
            {hint}
          </Text>
        ) : null}
      </EntryScreen>
      <AccountPicker
        accounts={form.options(side)}
        // A goal's money can only go back to where it is.
        canAdd={!(side === "to" && from?.type === "goal")}
        onChange={(id) => pick(side, id)}
        onOpenChange={setPicking}
        open={picking}
        title={side === "to" ? "To" : "From"}
        value={(side === "to" ? to : from)?._id}
      />
    </>
  );
}

function Side({
  account,
  label,
  onClick,
}: {
  account: Account | undefined;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={`${label}: ${account?.name ?? "none"}. Change`}
      onClick={onClick}
      type="button"
      {...stylex.props(styles.side)}
    >
      {account ? (
        <AccountBadge color={account.color} size={32} type={account.type} />
      ) : null}
      <span {...stylex.props(styles.words)}>
        <Text tone="muted" variant="caption">
          {label}
        </Text>
        <span {...stylex.props(styles.cut)}>
          <Text variant="label">{account?.name ?? "Choose an account"}</Text>
        </span>
      </span>
    </button>
  );
}

const styles = stylex.create({
  cut: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fee: {
    alignItems: "center",
    display: "flex",
    gap: 10,
    justifyContent: "space-between",
    minHeight: 44,
    paddingInlineStart: 12,
  },
  feeInput: { flexShrink: 0, width: 112 },
  side: {
    alignItems: "center",
    backgroundColor: { ":active": colors.muted, default: colors.card },
    borderRadius: 14,
    borderStyle: "none",
    color: colors.foreground,
    cursor: "pointer",
    display: "flex",
    flexBasis: 0,
    flexGrow: 1,
    gap: 10,
    minHeight: 56,
    minWidth: 0,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    paddingInline: 12,
    textAlign: "start",
  },
  sides: { alignItems: "center", display: "flex", gap: 6 },
  words: { display: "flex", flexDirection: "column", minWidth: 0 },
});
