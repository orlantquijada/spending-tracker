import * as stylex from "@stylexjs/stylex";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AccountBadge } from "@/components/account-badge";
import { AccountPicker } from "@/components/account-picker";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryPicker } from "@/components/category-picker";
import { Chips, EntryScreen } from "@/components/entry-screen";
import { useGoBack } from "@/components/page";
import { Pill } from "@/components/ui/pill";
import type { Doc } from "@/convex/_generated/dataModel";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { useEntry } from "@/shared/entry";
import { colors, text } from "@/styles/tokens.stylex";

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
    <>
      <EntryScreen
        account={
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
        }
        actions={actions}
        form={form}
        onSave={entry && save}
        saving={pending}
        title={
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
        }
      >
        {form.subs.length > 0 ? (
          <Chips>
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
          </Chips>
        ) : null}
      </EntryScreen>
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
    </>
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
  cut: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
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
