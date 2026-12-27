import { Eye, EyeOff } from "lucide-react";
import { IconButton } from "@/components/ui/icon-button";
import { hideAmounts } from "@/lib/hide-amounts";
import { useHidden } from "@/shared/hide-amounts";

/** The eye beside a total. It hides or shows every amount in the app. */
export function HideButton() {
  const hidden = useHidden();
  return (
    <IconButton
      icon={hidden ? EyeOff : Eye}
      label={hidden ? "Show amounts" : "Hide amounts"}
      onClick={() => hideAmounts.set(!hidden)}
      size="lg"
    />
  );
}
