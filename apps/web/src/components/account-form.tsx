import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { AmountInput } from "@/components/amount-input";
import { ColorPicker } from "@/components/color-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import type { AccountDraft } from "@/shared/accounts";
import {
  ACCOUNT_TYPES,
  accountColor,
  EMPTY_ACCOUNT,
  readAccount,
} from "@/shared/accounts";
import { MAX_NAME } from "@/shared/categories";
import { layout } from "@/styles/tokens.stylex";

const HINTS = {
  cash: "Money on hand, such as a wallet or a jar.",
  credit: "Cards you pay back later.",
  debit: "Banks and e-wallets.",
};

/** A new account, or the details of one. Only a new one asks for a balance. */
export function AccountForm({
  initial,
  onSave,
  pending,
}: {
  initial?: AccountDraft;
  onSave: (
    account: NonNullable<ReturnType<typeof readAccount>>,
    color: number | undefined
  ) => void;
  pending: boolean;
}) {
  const [draft, setDraft] = useState(initial ?? EMPTY_ACCOUNT);
  const set = (patch: Partial<AccountDraft>) =>
    setDraft({ ...draft, ...patch });
  const account = readAccount(draft);
  const isCard = draft.type === "credit";
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        // The picker's sheet can sit inside another form.
        event.stopPropagation();
        if (account) {
          onSave(account, draft.color);
        }
      }}
      {...stylex.props(styles.form)}
    >
      {initial ? null : (
        <div {...stylex.props(styles.group)}>
          <Segmented
            label="Type"
            onChange={(type) => set({ type })}
            options={[...ACCOUNT_TYPES]}
            value={draft.type}
          />
          <Field>
            <FieldDescription>{HINTS[draft.type]}</FieldDescription>
          </Field>
        </div>
      )}
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input
          autoComplete="off"
          maxLength={MAX_NAME}
          onValueChange={(name) => set({ name })}
          value={draft.name}
        />
      </Field>
      {initial ? null : (
        <Field>
          <FieldLabel>
            {isCard ? "How much do you owe now?" : "Balance now"}
          </FieldLabel>
          <AmountInput
            onValueChange={(balance) => set({ balance })}
            value={draft.balance}
          />
        </Field>
      )}
      {isCard ? (
        <>
          <Field>
            <FieldLabel>Credit limit</FieldLabel>
            <AmountInput
              onValueChange={(limit) => set({ limit })}
              value={draft.limit}
            />
          </Field>
          <div {...stylex.props(styles.days)}>
            <Field>
              <FieldLabel>Statement day</FieldLabel>
              <Input
                autoComplete="off"
                inputMode="numeric"
                maxLength={2}
                onValueChange={(statementDay) => set({ statementDay })}
                placeholder="1 to 31"
                value={draft.statementDay}
              />
            </Field>
            <Field>
              <FieldLabel>Due day</FieldLabel>
              <Input
                autoComplete="off"
                inputMode="numeric"
                maxLength={2}
                onValueChange={(dueDay) => set({ dueDay })}
                placeholder="1 to 31"
                value={draft.dueDay}
              />
            </Field>
          </div>
        </>
      ) : null}
      {initial ? (
        <div {...stylex.props(styles.group)}>
          <Text as="h2" variant="label">
            Color
          </Text>
          <ColorPicker
            colorOf={accountColor}
            onChange={(color) => set({ color })}
            value={draft.color}
          />
        </div>
      ) : null}
      <Button
        disabled={!account}
        fullWidth
        loading={pending}
        size="lg"
        type="submit"
      >
        Save
      </Button>
    </form>
  );
}

const styles = stylex.create({
  days: {
    display: "grid",
    gap: layout.spaceMedium,
    gridTemplateColumns: "1fr 1fr",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceLarge,
  },
  group: {
    display: "flex",
    flexDirection: "column",
    gap: layout.spaceSmall,
  },
});
