import { useQuery } from "convex/react";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { CategoryBadge } from "@/components/category-tile";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { List, Row, RowText } from "@/components/ui/list";
import { Heading, Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useToday } from "@/lib/use-today";
import { formatChange } from "@/shared/format";
import { itemText, splitItems } from "@/shared/recurring";

export default function RecurringScreen() {
  const items = useQuery(api.recurring.list);
  const categories = useQuery(api.categories.list) ?? [];
  const [showEnded, setShowEnded] = useState(false);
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
    <Screen>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon="add"
              label="Add a recurring item"
              onPress={() => router.push("/recurring/new")}
            />
          ),
        }}
      />
      {items && active.length === 0 ? (
        <View style={styles.empty}>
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
        <List>
          <Row expanded={showEnded} onPress={() => setShowEnded(!showEnded)}>
            <RowText title={`Ended (${ended.length})`} />
            <Icon name={showEnded ? "expand_less" : "expand_more"} />
          </Row>
          {showEnded ? ended.map(row) : null}
        </List>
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
        <Text numeric tone={income ? "accent" : "default"}>
          {formatChange(income ? item.amount : 0 - item.amount)}
        </Text>
      )}
    </Row>
  );
}

const styles = StyleSheet.create((theme) => ({
  empty: {
    alignItems: "flex-start",
    backgroundColor: theme.colors.card,
    borderCurve: "continuous",
    borderRadius: theme.radiusTile,
    gap: theme.spacing.medium,
    padding: theme.spacing.medium,
  },
}));
