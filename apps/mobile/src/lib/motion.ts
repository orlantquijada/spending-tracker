import { cubicBezier } from "react-native-reanimated";

/** Strong ease-out for UI; the built-in curves are too weak. */
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

/** Press feedback: a quick spring down and back. */
export const PRESS = {
  duration: 120,
  scale: 0.96,
  spring: { damping: 30, mass: 1, stiffness: 300 },
} as const;
