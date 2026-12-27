import { useMutation, useQuery } from "convex/react";
import { useEffect } from "react";
import { api } from "@/convex/_generated/api";

/** Gives a new person the starter categories. */
export function useStarter() {
  const isNew = useQuery(api.categories.list)?.length === 0;
  const ensureStarter = useMutation(api.categories.ensureStarter);
  useEffect(() => {
    if (isNew) {
      // Convex sends it again by itself until it gets through.
      void ensureStarter();
    }
  }, [isNew, ensureStarter]);
}
