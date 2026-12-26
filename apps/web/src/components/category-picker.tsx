import * as stylex from "@stylexjs/stylex";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import {
  Sheet,
  SheetBody,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { topLevel } from "@/shared/categories";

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
    <Sheet onOpenChange={onOpenChange} open={open}>
      <SheetHeader>
        <SheetTitle>Category</SheetTitle>
      </SheetHeader>
      <SheetBody>
        <div {...stylex.props(tileGrid.grid)}>
          {topLevel(categories, kind).map((category) => (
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
      </SheetBody>
    </Sheet>
  );
}
