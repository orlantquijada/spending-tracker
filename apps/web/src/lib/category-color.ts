import { colors } from "@/styles/tokens.stylex";

const palette = [
  colors.category0,
  colors.category1,
  colors.category2,
  colors.category3,
  colors.category4,
  colors.category5,
  colors.category6,
  colors.category7,
  colors.category8,
  colors.category9,
  colors.category10,
  colors.category11,
];

const icons = [
  colors.categoryIcon0,
  colors.categoryIcon1,
  colors.categoryIcon2,
  colors.categoryIcon3,
  colors.categoryIcon4,
  colors.categoryIcon5,
  colors.categoryIcon6,
  colors.categoryIcon7,
  colors.categoryIcon8,
  colors.categoryIcon9,
  colors.categoryIcon10,
  colors.categoryIcon11,
];

export const categoryColor = (color: number) => palette[color] ?? palette[11];

/** For an icon on a tint of its category. */
export const categoryIconColor = (color: number) => icons[color] ?? icons[11];

/** A see-through step of a color, for tile backgrounds and fills. */
export const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;
