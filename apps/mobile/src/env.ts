import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  client: {
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: z
      .string()
      .regex(/^pk_(?:test|live)_[A-Za-z0-9]+$/u),
    EXPO_PUBLIC_CONVEX_URL: z.url({ protocol: /^https$/u }),
  },
  clientPrefix: "EXPO_PUBLIC_",
  isServer: false,
  onValidationError: () => {
    throw new Error("Missing or invalid public app configuration");
  },
  runtimeEnv: {
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    EXPO_PUBLIC_CONVEX_URL: process.env.EXPO_PUBLIC_CONVEX_URL,
  },
});
