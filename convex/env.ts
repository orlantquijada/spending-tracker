import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";
export const env = createEnv({
  isServer: true,
  onValidationError: () => {
    throw new Error("Missing or invalid Convex authentication configuration");
  },
  runtimeEnv: { CLERK_JWT_ISSUER_DOMAIN: process.env.CLERK_JWT_ISSUER_DOMAIN },
  server: {
    CLERK_JWT_ISSUER_DOMAIN: z.url({ protocol: /^https$/u }),
  },
});
