import { ChevronRight } from "lucide-react";
import { AccountBadge } from "@/components/account-badge";
import { CategoryBadge } from "@/components/category-tile";
import { List, Row, RowText } from "@/components/ui/list";
import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";

/** The account a form uses. Opens the picker. */
export function ChooseAccount({
  account,
  detail = "Account",
  onClick,
}: {
  account: Account | undefined;
  detail?: string;
  onClick: () => void;
}) {
  return (
    <List>
      <Row onClick={onClick}>
        <AccountBadge color={account?.color} type={account?.type} />
        <RowText detail={detail} title={account?.name ?? "Choose an account"} />
        <ChevronRight aria-hidden size={18} />
      </Row>
    </List>
  );
}

/** The category a form uses. Opens the picker. */
export function ChooseCategory({
  category,
  detail = "Category",
  onClick,
}: {
  category: Doc<"categories"> | undefined;
  detail?: string;
  onClick: () => void;
}) {
  return (
    <List>
      <Row onClick={onClick}>
        <CategoryBadge category={category} />
        <RowText
          detail={detail}
          title={category?.name ?? "Choose a category"}
        />
        <ChevronRight aria-hidden size={18} />
      </Row>
    </List>
  );
}
