import type { AndroidSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { useUnistyles } from "react-native-unistyles";

export type { AndroidSymbol } from "expo-symbols";

/** A Material icon. Decorative: the control around it has the label. */
export function Icon({
  color,
  name,
  size = 22,
}: {
  color?: string;
  name: AndroidSymbol;
  size?: number;
}) {
  const { theme } = useUnistyles();
  return (
    <SymbolView
      accessible={false}
      name={{ android: name }}
      pointerEvents="none"
      size={size}
      tintColor={color ?? theme.colors.foreground}
    />
  );
}
