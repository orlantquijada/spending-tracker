import type { AuthConfig } from "convex/server";
import { env } from "./env";

export default {
  providers: [{ applicationID: "convex", domain: env.CLERK_JWT_ISSUER_DOMAIN }],
} satisfies AuthConfig;
