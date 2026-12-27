import { toast } from "@/components/ui/toast";
import { useSubmit as useSharedSubmit } from "@/shared/use-submit";
import { convex } from "./convex";

const onError = (title: string) => toast({ title, variant: "error" });

/** `worksOffline` is for what doesn't need the server right away. */
export const useSubmit = ({ worksOffline = false } = {}) =>
  useSharedSubmit(onError, worksOffline ? undefined : convex.isOffline);
