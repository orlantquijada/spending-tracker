import * as stylex from "@stylexjs/stylex";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { topLevel } from "@/shared/categories";
import { layout } from "@/styles/tokens.stylex";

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
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetHeader>
        <SheetTitle>Category</SheetTitle>
      </SheetHeader>
      <SheetBody>
        <div {...stylex.props(styles.groups)}>
          {(kind ? [kind] : (["spending", "income"] as const)).map((each) => (
            <div key={each} {...stylex.props(styles.group)}>
              {kind ? null : (
                <Text as="h3" tone="muted" variant="label">
                  {each === "income" ? "Income" : "Spending"}
                </Text>
              )}
              <div {...stylex.props(tileGrid.grid)}>
                {topLevel(categories, each).map((category) => (
                  <CategoryTile
                    category={category}
                    key={category._id}
                    onClick={() => {
                      onChange(category._id);
                      onOpenChange(false);
                    }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </SheetBody>
    </Sheet>
  );
}

const styles = stylex.create({
  group: { display: "flex", flexDirection: "column", gap: layout.spaceSmall },
  groups: { display: "flex", flexDirection: "column", gap: layout.spaceMedium },
});
