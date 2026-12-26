import * as stylex from "@stylexjs/stylex";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { Settings } from "lucide-react";
import { useState } from "react";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import { IconLink } from "@/components/ui/icon-button";
import { Segmented } from "@/components/ui/segmented";
import { Text } from "@/components/ui/text";
import { api } from "@/convex/_generated/api";
import { topLevel } from "@/shared/categories";

export const Route = createFileRoute("/_tabs/")({ component: Home });

function Home() {
  const navigate = useNavigate();
  const [kind, setKind] = useState<"income" | "spending">("spending");
  const categories = useQuery(api.categories.list) ?? [];
  return (
    <>
      <header {...stylex.props(styles.header)}>
        <Text as="h1" variant="heading">
          Home
        </Text>
        <IconLink icon={Settings} label="Settings" size="lg" to="/settings" />
      </header>
      <Segmented
        label="Kind"
        onChange={setKind}
        options={[
          { label: "Spending", value: "spending" },
          { label: "Income", value: "income" },
        ]}
        value={kind}
      />
      <div {...stylex.props(tileGrid.grid)}>
        {topLevel(categories, kind).map((category) => (
          <CategoryTile
            category={category}
            key={category._id}
            onClick={() =>
              navigate({ search: { category: category._id }, to: "/entry" })
            }
          />
        ))}
      </div>
    </>
  );
}

const styles = stylex.create({
  header: {
    alignItems: "center",
    display: "flex",
    justifyContent: "space-between",
  },
});
