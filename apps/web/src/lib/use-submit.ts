import { toast } from "@/components/ui/toast";
import { useSubmit as useSharedSubmit } from "@/shared/use-submit";

const onError = (title: string) => toast({ title, variant: "error" });

export const useSubmit = () => useSharedSubmit(onError);
