import { View } from "react-native";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { topLevel } from "@/shared/categories";
import { CategoryTile, tileGrid } from "./category-tile";
import { Sheet } from "./ui/sheet";

/** Picks a category of one kind. */
export function CategoryPicker({
  categories,
  kind,
  onChange,
  onOpenChange,
  open,
}: {
  categories: Doc<"categories">[];
  kind: "income" | "spending";
  onChange: (id: Id<"categories">) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  return (
    <Sheet onOpenChange={onOpenChange} open={open} title="Category">
      <View style={tileGrid.grid}>
        {topLevel(categories, kind).map((category) => (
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
    </Sheet>
  );
}
