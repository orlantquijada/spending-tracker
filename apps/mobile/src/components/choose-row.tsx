import type { Doc } from "@/convex/_generated/dataModel";
import type { Account } from "@/lib/use-accounts";
import { AccountBadge } from "./account-badge";
import { CategoryBadge } from "./category-tile";
import { Icon } from "./ui/icon";
import { List, Row, RowText } from "./ui/list";

/** The account a form uses. Opens the picker. */
export function ChooseAccount({
  account,
  detail = "Account",
  onPress,
}: {
  account: Account | undefined;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <List>
      <Row onPress={onPress}>
        <AccountBadge color={account?.color} type={account?.type} />
        <RowText detail={detail} title={account?.name ?? "Choose an account"} />
        <Icon name="chevron_right" />
      </Row>
    </List>
  );
}

/** The category a form uses. Opens the picker. */
export function ChooseCategory({
  category,
  detail = "Category",
  onPress,
}: {
  category: Doc<"categories"> | undefined;
  detail?: string;
  onPress: () => void;
}) {
  return (
    <List>
      <Row onPress={onPress}>
        <CategoryBadge category={category} />
        <RowText
          detail={detail}
          title={category?.name ?? "Choose a category"}
        />
        <Icon name="chevron_right" />
      </Row>
    </List>
  );
}
