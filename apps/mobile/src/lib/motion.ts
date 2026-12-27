import { cubicBezier, useReducedMotion } from "react-native-reanimated";

/** Strong ease-out for UI; the built-in curves are too weak. */
export const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

/** Strong ease-in-out, for something that moves across the screen. */
export const EASE_IN_OUT = cubicBezier(0.77, 0, 0.175, 1);

/** Style that animates a view when its transform changes. Transitions don't
 * follow the phone's reduced motion setting by themselves. */
export function useMove(duration: number, easing = EASE_OUT) {
  const reduced = useReducedMotion();
  return {
    transitionDuration: reduced ? 0 : duration,
    transitionProperty: "transform",
    transitionTimingFunction: easing,
  } as const;
}

/** Press feedback: a quick spring down and back. */
export const PRESS = {
  duration: 120,
  scale: 0.96,
  spring: { damping: 30, mass: 1, stiffness: 300 },
} as const;

/** Spring for small things that settle, like digits rolling in. */
export const SNAPPY = { damping: 30, mass: 1, stiffness: 400 } as const;
