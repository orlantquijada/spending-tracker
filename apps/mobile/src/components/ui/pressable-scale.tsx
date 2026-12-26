import type { ReactNode } from "react";
import { useState } from "react";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { Pressable } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { EASE_OUT, PRESS } from "@/lib/motion";

// Animating the Pressable itself keeps layout styles (percent widths, absolute
// positioning) on the element the parent lays out.
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PressableScaleProps = Omit<PressableProps, "children" | "style"> & {
  children: ReactNode;
  scale?: number;
  style?: StyleProp<ViewStyle> | ((pressed: boolean) => StyleProp<ViewStyle>);
};

/** Pressable that springs down on press-in and back on release, like v1's. */
export function PressableScale({
  children,
  scale = PRESS.scale,
  style,
  onPressIn,
  onPressOut,
  ...props
}: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  const current = useSharedValue(1);
  const scaled = useAnimatedStyle(() => ({
    transform: [{ scale: current.get() }],
  }));
  return (
    <AnimatedPressable
      onPressIn={(event) => {
        setPressed(true);
        if (!reduced) {
          current.set(withSpring(scale, PRESS.spring));
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        current.set(withSpring(1, PRESS.spring));
        onPressOut?.(event);
      }}
      pressRetentionOffset={16}
      {...props}
      style={[
        typeof style === "function" ? style(pressed) : style,
        scaled,
        {
          transitionDuration: PRESS.duration,
          transitionProperty: ["backgroundColor", "opacity"],
          transitionTimingFunction: EASE_OUT,
        },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
