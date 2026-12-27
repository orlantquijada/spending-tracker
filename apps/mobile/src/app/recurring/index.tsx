import { useQuery } from "convex/react";
import { router } from "expo-router";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { CategoryBadge } from "@/components/category-tile";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Folded, List, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useToday } from "@/lib/use-today";
import { formatChange } from "@/shared/format";
import { itemText, splitItems } from "@/shared/recurring";
import { panel } from "@/styles/panel";

export default function RecurringScreen() {
  const items = useQuery(api.recurring.list);
  const categories = useQuery(api.categories.list) ?? [];
  const { active, ended } = splitItems(items ?? []);
  const row = (item: Doc<"recurring">) => (
    <ItemRow
      category={categories.find(({ _id }) => _id === item.categoryId)}
      item={item}
      key={item._id}
      onPress={() =>
        router.push({ params: { id: item._id }, pathname: "/recurring/[id]" })
      }
    />
  );
  return (
    <Screen
      actions={
        <IconButton
          icon="add"
          label="Add a recurring item"
          onPress={() => router.push("/recurring/new")}
        />
      }
    >
      {items && active.length === 0 ? (
        <View style={[panel.base, styles.empty]}>
          <Heading variant="dialogTitle">What repeats?</Heading>
          <Text tone="muted" variant="small">
            Add subscriptions and your salary. They're logged on their dates,
            even if you don't open the app.
          </Text>
          <Button onPress={() => router.push("/recurring/new")} size="lg">
            Add a recurring item
          </Button>
        </View>
      ) : null}
      {active.length > 0 ? <List>{active.map(row)}</List> : null}
      {ended.length > 0 ? (
        <Folded title={`Ended (${ended.length})`}>{ended.map(row)}</Folded>
      ) : null}
    </Screen>
  );
}

function ItemRow({
  category,
  item,
  onPress,
}: {
  category: Doc<"categories"> | undefined;
  item: Doc<"recurring">;
  onPress: () => void;
}) {
  const today = useToday();
  const income = category?.kind === "income";
  return (
    <Row onPress={onPress}>
      <CategoryBadge category={category} />
      <RowText detail={itemText(item, today)} title={item.name} wrap />
      {item.amount === undefined ? null : (
        <Text numeric tone={income ? "income" : "default"}>
          {formatChange(income ? item.amount : 0 - item.amount)}
        </Text>
      )}
    </Row>
  );
}

const styles = StyleSheet.create((theme) => ({
  empty: {
    alignItems: "flex-start",
    gap: theme.spacing.medium,
  },
}));
