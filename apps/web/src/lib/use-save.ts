import { useGoBack } from "@/components/page";
import { useSubmit } from "./use-submit";

/** Saves, then goes back if that worked. */
export function useSave() {
  const goBack = useGoBack();
  const { pending, requestId, run } = useSubmit();
  const save = async (task: () => Promise<unknown>) => {
    if (await run(task)) {
      goBack();
    }
  };
  return { pending, requestId, save };
}
