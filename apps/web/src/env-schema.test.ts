import { expect, test } from "bun:test";
import { createEnv } from "@t3-oss/env-core";
import { envConfig } from "./env-schema";

const invalidVariables =
  /Invalid environment variables: VITE_CLERK_PUBLISHABLE_KEY \(.+\), VITE_CONVEX_URL \(.+\)/u;

test("accepts HTTPS Convex URLs and test or live Clerk keys", () => {
  for (const key of ["pk_test_abc123", "pk_live_abc123"]) {
    const env = createEnv({
      ...envConfig,
      runtimeEnv: {
        VITE_CLERK_PUBLISHABLE_KEY: key,
        VITE_CONVEX_URL: "https://example.convex.cloud",
      },
    });
    expect(env.VITE_CLERK_PUBLISHABLE_KEY).toBe(key);
  }
});

test("names every missing or invalid variable without exposing its value", () => {
  for (const runtimeEnv of [
    {},
    {
      VITE_CLERK_PUBLISHABLE_KEY: "secret-invalid-key",
      VITE_CONVEX_URL: "http://example.convex.cloud",
    },
  ]) {
    expect(() => createEnv({ ...envConfig, runtimeEnv })).toThrow(
      invalidVariables
    );
    expect(() => createEnv({ ...envConfig, runtimeEnv })).not.toThrow(
      "secret-invalid-key"
    );
  }
});
