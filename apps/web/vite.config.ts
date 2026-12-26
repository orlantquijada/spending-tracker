import path from "node:path";
import stylex from "@stylexjs/unplugin/vite";
import { createEnv } from "@t3-oss/env-core";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { envConfig } from "./src/env-schema.ts";

export default defineConfig(({ mode }) => {
  createEnv({
    ...envConfig,
    runtimeEnv: loadEnv(mode, import.meta.dirname, "VITE_"),
  });

  return {
    plugins: [
      tanstackRouter(),
      // StyleX resolves .stylex.ts imports itself, so it needs the @/ alias too.
      stylex({ aliases: { "@/*": [path.join(import.meta.dirname, "src/*")] } }),
      react(),
    ],
    resolve: { tsconfigPaths: true },
  };
});
