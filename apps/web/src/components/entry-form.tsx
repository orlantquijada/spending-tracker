import * as stylex from "@stylexjs/stylex";
import type { FunctionReturnType } from "convex/server";
import { ChevronDown, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { AccountPicker } from "@/components/account-picker";
import { CategoryIcon } from "@/components/category-icon";
import { CategoryPicker } from "@/components/category-picker";
import { Chips, EntryScreen } from "@/components/entry-screen";
import { useGoBack } from "@/components/page";
import { Pill } from "@/components/ui/pill";
import type { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { lastAccount } from "@/lib/last-account";
import type { Account } from "@/lib/use-accounts";
import { useSubmit } from "@/lib/use-submit";
import { useToday } from "@/lib/use-today";
import { useEntry } from "@/shared/entry";
import { colors, layout, text } from "@/styles/tokens.stylex";

type Form = ReturnType<typeof useEntry<Account, Doc<"categories">>>;

/** One screen to type an amount and say what it was for. */
export function EntryForm({
  accounts,
  actions,
  categories,
  initial,
  onSave,
  recent,
  worksOffline,
}: {
  accounts: Account[];
  actions?: ReactNode;
  categories: Doc<"categories">[];
  initial: Form["draft"];
  onSave: (
    entry: NonNullable<Form["entry"]>,
    requestId: string
  ) => Promise<unknown>;
  recent: FunctionReturnType<typeof api.transactions.recent>;
  /** `onSave` keeps the entry on the phone until there's a connection. */
  worksOffline?: boolean;
}) {
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit({ worksOffline });
  const [picking, setPicking] = useState<"account" | "category" | null>(null);
  const [lastAccountId] = useState(lastAccount.get);
  const form = useEntry({
    accounts,
    categories,
    initial,
    lastAccountId,
    recent,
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
          <fieldset aria-label="Account" {...stylex.props(styles.accounts)}>
            {form.shownAccounts.map((choice) => (
              <span key={choice._id} {...stylex.props(styles.choice)}>
                <Pill
                  aria-pressed={choice === account}
                  onClick={() => set({ accountId: choice._id })}
                  selected={choice === account}
                  variant="secondary"
                >
                  <span {...stylex.props(styles.cut)}>{choice.name}</span>
                </Pill>
              </span>
            ))}
            <Pill
              aria-label={account ? "More accounts" : undefined}
              onClick={() => setPicking("account")}
              variant="secondary"
            >
              {account ? (
                <>
                  <Wallet aria-hidden size={16} />
                  <ChevronDown aria-hidden size={16} />
                </>
              ) : (
                "Add an account"
              )}
            </Pill>
          </fieldset>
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
            <CategoryIcon
              color={category?.color}
              name={category?.icon}
              size={20}
            />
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
  // One line, however long the names are.
  accounts: {
    borderStyle: "none",
    display: "flex",
    gap: layout.spaceSmall,
    justifyContent: "center",
    margin: 0,
    minWidth: 0,
    padding: 0,
  },
  cut: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  choice: { display: "flex", minWidth: 0 },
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
