import type { IconName } from "@/shared/categories";
import type { AndroidSymbol } from "./ui/icon";
import { Icon } from "./ui/icon";

const icons: Record<IconName, AndroidSymbol> = {
  baby: "child_care",
  bank: "account_balance",
  beauty: "spa",
  bill: "receipt_long",
  book: "menu_book",
  bus: "directions_bus",
  car: "directions_car",
  cash: "payments",
  chart: "trending_up",
  church: "church",
  clothes: "checkroom",
  coffee: "local_cafe",
  computer: "laptop_mac",
  drinks: "sports_bar",
  family: "group",
  fitness: "fitness_center",
  food: "restaurant",
  fuel: "local_gas_station",
  games: "sports_esports",
  gift: "redeem",
  groceries: "shopping_basket",
  health: "cardiology",
  heart: "favorite",
  home: "home",
  movies: "movie",
  music: "music_note",
  other: "category",
  pet: "pets",
  phone: "smartphone",
  power: "bolt",
  refund: "undo",
  savings: "savings",
  school: "school",
  shopping: "shopping_bag",
  tools: "build",
  travel: "flight",
  water: "water_drop",
  wifi: "wifi",
  work: "work",
};

export function CategoryIcon({
  name = "other",
  size,
}: {
  name?: string;
  size?: number;
}) {
  return <Icon name={icons[name as IconName] ?? icons.other} size={size} />;
}
