import { createEnv } from "@t3-oss/env-core";
import { envConfig } from "./env-schema";

export const env = createEnv({
  ...envConfig,
  runtimeEnv: import.meta.env,
});
