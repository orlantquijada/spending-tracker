import { useQuery } from "convex/react";
import { router } from "expo-router";
import { View } from "react-native";
import { CategoryTile, tileGrid } from "@/components/category-tile";
import { TabScreen } from "@/components/tab-screen";
import { IconButton } from "@/components/ui/icon-button";
import { api } from "@/convex/_generated/api";
import { topLevel } from "@/shared/categories";

export default function HomeScreen() {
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
      <View style={tileGrid.grid}>
        {topLevel(categories, "spending").map((category) => (
          <CategoryTile
            category={category}
            key={category._id}
            onPress={() =>
              router.push({
                params: { id: category._id },
                pathname: "/settings/categories/[id]",
              })
            }
          />
        ))}
      </View>
    </TabScreen>
  );
}
