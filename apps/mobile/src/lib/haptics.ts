import { AndroidHaptics, performAndroidHapticsAsync } from "expo-haptics";

/** Nobody waits for it, and a phone that can't vibrate is fine. */
const play = (haptic: AndroidHaptics) => {
  performAndroidHapticsAsync(haptic).catch(() => undefined);
};

/** Picking one of several options, like a sub-category. */
export const selection = () => play(AndroidHaptics.Segment_Tick);

/** A key on the amount keypad. */
export const keyTap = () => play(AndroidHaptics.Keyboard_Tap);

/** Holding a key to do more, like clearing the amount. */
export const longPress = () => play(AndroidHaptics.Long_Press);

/** An entry that was saved. */
export const success = () => play(AndroidHaptics.Confirm);

/** A save that failed. */
export const error = () => play(AndroidHaptics.Reject);
