import { createEnv } from "@t3-oss/env-core";
import { envConfig } from "./env-schema";

export const env = createEnv({
  ...envConfig,
  isServer: false,
  runtimeEnv: import.meta.env,
});
