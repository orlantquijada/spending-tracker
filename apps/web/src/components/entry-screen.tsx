import * as stylex from "@stylexjs/stylex";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { AmountDisplay } from "@/components/amount-display";
import { DateField } from "@/components/date-field";
import { Keypad } from "@/components/keypad";
import { useGoBack } from "@/components/page";
import { IconButton } from "@/components/ui/icon-button";
import type { BaseDraft } from "@/shared/entry";
import { MAX_NOTE } from "@/shared/entry";
import { colors, layout, text } from "@/styles/tokens.stylex";

/** The layout every entry form shares: a title, the amount, what it's for, a
 * note, the date, and the keypad. */
export function EntryScreen({
  account,
  actions,
  children,
  form: { amount, date, draft, set },
  onSave,
  saving,
  title,
}: {
  /** Sits beside the date. */
  account?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  form: {
    amount: number | undefined;
    date: string;
    draft: BaseDraft;
    set: (patch: Partial<BaseDraft>) => void;
  };
  /** Missing while there's nothing to save yet. */
  onSave: (() => void) | undefined;
  saving: boolean;
  title: ReactNode;
}) {
  const goBack = useGoBack();
  return (
    <main {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.header)}>
        <IconButton icon={X} label="Close" onClick={goBack} size="lg" />
        {title}
        <div {...stylex.props(styles.actions)}>{actions}</div>
      </header>
      <AmountDisplay amount={amount} value={draft.amount} />
      {children}
      <input
        aria-label="Note"
        autoComplete="off"
        enterKeyHint="done"
        maxLength={MAX_NOTE}
        onChange={(event) => set({ note: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        placeholder="Add a note"
        value={draft.note}
        {...stylex.props(styles.note)}
      />
      <div {...stylex.props(styles.fields)}>
        {account}
        <DateField onChange={(next) => set({ date: next })} value={date} />
      </div>
      <Keypad
        canSave={onSave !== undefined}
        onChange={(next) => set({ amount: next })}
        onSave={() => onSave?.()}
        saving={saving}
        value={draft.amount}
      />
    </main>
  );
}

/** Quick choices under the amount. */
export function Chips({ children }: { children: ReactNode }) {
  return <div {...stylex.props(styles.chips)}>{children}</div>;
}

const styles = stylex.create({
  // Same width as Close, so the title stays centered.
  actions: { display: "flex", justifyContent: "flex-end", minWidth: 40 },
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: layout.spaceSmall,
    justifyContent: "center",
  },
  fields: {
    display: "flex",
    gap: layout.spaceSmall,
    justifyContent: {
      ":has(> :only-child)": "center",
      default: "space-between",
    },
  },
  header: {
    alignItems: "center",
    display: "flex",
    gap: layout.spaceSmall,
    justifyContent: "space-between",
  },
  note: {
    "::placeholder": { color: colors.mutedForeground },
    backgroundColor: "transparent",
    borderBottomColor: { ":focus": colors.ring, default: colors.border },
    borderBottomStyle: "solid",
    borderBottomWidth: 1,
    borderStyle: "none",
    color: colors.foreground,
    fontSize: text.bodySize,
    minHeight: 44,
    outlineStyle: "none",
    textAlign: "center",
  },
  page: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    gap: 12,
    padding: layout.spaceMedium,
  },
});
