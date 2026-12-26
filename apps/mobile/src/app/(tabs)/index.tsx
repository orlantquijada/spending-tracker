import { useQuery } from "convex/react";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui/icon-button";
import { Segmented } from "@/components/ui/segmented";
import { api } from "@/convex/_generated/api";
import { topLevel } from "@/shared/categories";

export default function HomeScreen() {
  const [kind, setKind] = useState<"income" | "spending">("spending");
  const categories = useQuery(api.categories.list) ?? [];
  return (
    <TabScreen
      actions={
        <IconButton
          icon="settings"
          label="Settings"
          onPress={() => router.push("/settings")}
        />
      }
      title="Home"
    >
      <Segmented
        onChange={setKind}
        options={[
          { label: "Spending", value: "spending" },
          { label: "Income", value: "income" },
        ]}
        value={kind}
      />
      <View style={tileGrid.grid}>
        {topLevel(categories, kind).map((category) => (
          <CategoryTile
            category={category}
            key={category._id}
            onPress={() =>
              router.push({
                params: { category: category._id },
                pathname: "/entry",
              })
            }
          />
        ))}
      </View>
    </TabScreen>
  );
}
