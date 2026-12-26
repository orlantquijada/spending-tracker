import { toastError } from "@/components/ui/toast";
import { useSubmit as useSharedSubmit } from "@/shared/use-submit";

export const useSubmit = () => useSharedSubmit(toastError);
