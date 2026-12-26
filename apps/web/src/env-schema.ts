import type { StandardSchemaV1 } from "@t3-oss/env-core";
import { z } from "zod";

export const envConfig = {
  client: {
    VITE_CLERK_PUBLISHABLE_KEY: z
      .string()
      .regex(/^pk_(?:test|live)_[A-Za-z0-9]+$/u),
    VITE_CONVEX_URL: z.url({ protocol: /^https$/u }),
  },
  clientPrefix: "VITE_" as const,
  onValidationError: (issues: readonly StandardSchemaV1.Issue[]) => {
    throw new Error(
      `Invalid environment variables: ${issues
        .map((issue) => `${issue.path?.join(".")} (${issue.message})`)
        .join(", ")}`
    );
  },
};
