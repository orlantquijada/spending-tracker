import { AndroidHaptics, performAndroidHapticsAsync } from "expo-haptics";

/** Picking one of several options, like a sub-category. */
export const selection = () =>
  performAndroidHapticsAsync(AndroidHaptics.Segment_Tick);

/** A key on the amount keypad. */
export const keyTap = () =>
  performAndroidHapticsAsync(AndroidHaptics.Keyboard_Tap);

/** Holding a key to do more, like clearing the amount. */
export const longPress = () =>
  performAndroidHapticsAsync(AndroidHaptics.Long_Press);

/** An entry that was saved. */
export const success = () => performAndroidHapticsAsync(AndroidHaptics.Confirm);

/** A save that failed. */
export const error = () => performAndroidHapticsAsync(AndroidHaptics.Reject);
