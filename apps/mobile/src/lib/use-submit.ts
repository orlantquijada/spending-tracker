import { toastError } from "@/components/ui/toast";
import { useSubmit as useSharedSubmit } from "@/shared/use-submit";
import { convex } from "./convex";

/** `worksOffline` is for what doesn't need the server right away. */
export const useSubmit = ({ worksOffline = false } = {}) =>
  useSharedSubmit(toastError, worksOffline ? undefined : convex.isOffline);
