import type { LucideIcon } from "lucide-react";
import {
  Baby,
  Banknote,
  Beer,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  ChartLine,
  Church,
  Clapperboard,
  Coffee,
  Droplet,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Music,
  PawPrint,
  PiggyBank,
  Plane,
  ReceiptText,
  Shapes,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Undo2,
  UsersRound,
  Utensils,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react";
import { shadeOf } from "@/lib/category-color";
import type { IconName } from "@/shared/categories";

const icons: Record<IconName, LucideIcon> = {
  baby: Baby,
  bank: Landmark,
  beauty: Sparkles,
  bill: ReceiptText,
  book: BookOpen,
  bus: Bus,
  car: Car,
  cash: Banknote,
  chart: ChartLine,
  church: Church,
  clothes: Shirt,
  coffee: Coffee,
  computer: Laptop,
  drinks: Beer,
  family: UsersRound,
  fitness: Dumbbell,
  food: Utensils,
  fuel: Fuel,
  games: Gamepad2,
  gift: Gift,
  groceries: ShoppingBasket,
  health: HeartPulse,
  heart: Heart,
  home: House,
  movies: Clapperboard,
  music: Music,
  other: Shapes,
  pet: PawPrint,
  phone: Smartphone,
  power: Zap,
  refund: Undo2,
  savings: PiggyBank,
  school: GraduationCap,
  shopping: ShoppingBag,
  tools: Wrench,
  travel: Plane,
  water: Droplet,
  wifi: Wifi,
  work: Briefcase,
};

/** A category from a newer server can have an icon this version lacks. */
const byName: Partial<Record<string, LucideIcon>> = icons;

export function CategoryIcon({
  color,
  name = "other",
  size = 22,
}: {
  /** The category's color. Without one, it matches the text. */
  color?: number;
  name?: string;
  size?: number;
}) {
  const Icon = byName[name] ?? Shapes;
  return (
    <Icon
      aria-hidden
      color={color === undefined ? "currentColor" : shadeOf("icon", color)}
      size={size}
    />
  );
}
