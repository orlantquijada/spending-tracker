import { AndroidHaptics, performAndroidHapticsAsync } from "expo-haptics";

/** Picking one of several options, like a sub-category. */
export const selection = () =>
  performAndroidHapticsAsync(AndroidHaptics.Segment_Tick);

/** A save that failed. */
export const error = () => performAndroidHapticsAsync(AndroidHaptics.Reject);
