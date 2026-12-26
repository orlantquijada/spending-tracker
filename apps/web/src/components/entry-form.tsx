import * as stylex from "@stylexjs/stylex";
import { ChevronDown, X } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { AccountPicker } from "@/components/account-picker";
import { AmountDisplay } from "@/components/amount-display";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryPicker } from "@/components/category-picker";
import { DateField } from "@/components/date-field";
import { Keypad } from "@/components/keypad";
import { useGoBack } from "@/components/page";
import { IconButton } from "@/components/ui/icon-button";
import { Pill } from "@/components/ui/pill";
import type { Doc } from "@/convex/_generated/dataModel";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { MAX_NOTE, useEntry } from "@/shared/entry";
import { colors, layout, text } from "@/styles/tokens.stylex";

type Form = ReturnType<typeof useEntry<Account, Doc<"categories">>>;

/** One screen to type an amount and say what it was for. */
export function EntryForm({
  accounts,
  actions,
  categories,
  initial,
  onSave,
}: {
  accounts: Account[];
  actions?: ReactNode;
  categories: Doc<"categories">[];
  initial: Form["draft"];
  onSave: (
    entry: NonNullable<Form["entry"]>,
    requestId: string
  ) => Promise<unknown>;
}) {
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit();
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const [lastAccountId] = useState(lastAccount.get);
  const form = useEntry({
    accounts,
    categories,
    initial,
    lastAccountId,
    today: useToday(),
  });
  const { account, category, draft, entry, set } = form;
  const save = async () => {
    if (entry && (await run(() => onSave(entry, requestId)))) {
      lastAccount.set(entry.accountId);
      goBack();
    }
  };
  return (
    <main {...stylex.props(styles.page)}>
      <header {...stylex.props(styles.header)}>
        <IconButton icon={X} label="Close" onClick={goBack} size="lg" />
        <button
          aria-label={`Category: ${category?.name ?? "none"}. Change`}
          onClick={() => setPicking("category")}
          type="button"
          {...stylex.props(styles.title)}
        >
          <CategoryIcon name={category?.icon} size={20} />
          <span {...stylex.props(styles.cut)}>
            {category?.name ?? "Choose a category"}
          </span>
          <ChevronDown aria-hidden size={18} />
        </button>
        <div {...stylex.props(styles.actions)}>{actions}</div>
      </header>
      <AmountDisplay amount={form.amount} value={draft.amount} />
      {form.subs.length > 0 ? (
        <div {...stylex.props(styles.chips)}>
          {form.subs.map(({ _id: id, name }) => {
            const selected = id === draft.subcategoryId;
            return (
              <Pill
                aria-pressed={selected}
                key={id}
                onClick={() =>
                  set({ subcategoryId: selected ? undefined : id })
                }
                selected={selected}
              >
                <span {...stylex.props(styles.cut)}>{name}</span>
              </Pill>
            );
          })}
        </div>
      ) : null}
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
        <button
          aria-label={`Account: ${account?.name ?? "none"}. Change`}
          onClick={() => setPicking("account")}
          type="button"
          {...stylex.props(styles.account)}
        >
          <AccountBadge size={24} type={account?.type ?? ""} />
          <span {...stylex.props(styles.cut)}>
            {account?.name ?? "Add an account"}
          </span>
          <ChevronDown aria-hidden size={16} />
        </button>
        <DateField onChange={(date) => set({ date })} value={form.date} />
      </div>
      <Keypad
        canSave={entry !== undefined}
        onChange={(amount) => set({ amount })}
        onSave={save}
        saving={pending}
        value={draft.amount}
      />
      <AccountPicker
        accounts={form.openAccounts}
        onChange={(accountId) => set({ accountId })}
        onOpenChange={(open) => setPicking(open ? "account" : null)}
        open={picking === "account"}
        value={account?._id}
      />
      <CategoryPicker
        categories={categories}
        kind={category?.kind ?? "spending"}
        onChange={(categoryId) => set({ categoryId, subcategoryId: undefined })}
        onOpenChange={(open) => setPicking(open ? "category" : null)}
        open={picking === "category"}
      />
    </main>
  );
}

const styles = stylex.create({
  account: {
    alignItems: "center",
    backgroundColor: colors.secondary,
    borderRadius: 999,
    borderStyle: "none",
    color: colors.foreground,
    cursor: "pointer",
    display: "inline-flex",
    fontSize: text.labelSize,
    fontWeight: 500,
    gap: 6,
    lineHeight: text.labelLine,
    minHeight: 40,
    minWidth: 0,
    outlineColor: colors.ring,
    outlineOffset: 2,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    paddingInline: 10,
  },
  // Same width as Close, so the title stays centered.
  actions: { display: "flex", justifyContent: "flex-end", minWidth: 40 },
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: layout.spaceSmall,
    justifyContent: "center",
  },
  cut: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fields: {
    display: "flex",
    gap: layout.spaceSmall,
    justifyContent: "space-between",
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
  title: {
    alignItems: "center",
    backgroundColor: "transparent",
    borderRadius: 999,
    borderStyle: "none",
    color: colors.foreground,
    cursor: "pointer",
    display: "inline-flex",
    fontSize: text.dialogTitleSize,
    fontWeight: 600,
    gap: 8,
    lineHeight: text.dialogTitleLine,
    minHeight: 44,
    minWidth: 0,
    outlineColor: colors.ring,
    outlineStyle: { ":focus-visible": "solid", default: "none" },
    outlineWidth: 2,
    paddingInline: 8,
  },
});
