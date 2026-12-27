import { hideAmounts } from "@/lib/hide-amounts";
import { useHidden } from "@/shared/hide-amounts";
import { IconButton } from "./ui/icon-button";

/** The eye beside a total. It hides or shows every amount in the app. */
export function HideButton() {
  const hidden = useHidden();
  return (
    <IconButton
      icon={hidden ? "visibility_off" : "visibility"}
      label={hidden ? "Show amounts" : "Hide amounts"}
      onPress={() => hideAmounts.set(!hidden)}
    />
  );
}
