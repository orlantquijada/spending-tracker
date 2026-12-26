import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { topLevel } from "@/shared/categories";
import { CategoryTile, tileGrid } from "./category-tile";
import { Sheet } from "./ui/sheet";
import { Text } from "./ui/text";

/** Picks a category of one kind, or of either. */
export function CategoryPicker({
  categories,
  kind,
  onChange,
  onOpenChange,
  open,
}: {
  categories: Doc<"categories">[];
  /** Missing shows both. */
  kind?: "income" | "spending";
  onChange: (id: Id<"categories">) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open} title="Category">
      <View style={styles.groups}>
        {(kind ? [kind] : (["spending", "income"] as const)).map((each) => (
          <View key={each} style={styles.group}>
            {kind ? null : (
              <Text tone="muted" variant="label">
                {each === "income" ? "Income" : "Spending"}
              </Text>
            )}
            <View style={tileGrid.grid}>
              {topLevel(categories, each).map((category) => (
                <CategoryTile
                  category={category}
                  key={category._id}
                  onPress={() => {
                    onChange(category._id);
                    onOpenChange(false);
                  }}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create((theme) => ({
  group: { gap: theme.spacing.small },
  groups: { gap: theme.spacing.medium },
}));
