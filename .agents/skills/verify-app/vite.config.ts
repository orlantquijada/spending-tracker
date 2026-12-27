import path from "node:path";
import type { ConfigEnv, PreviewServer, UserConfig, ViteDevServer } from "vite";
import base from "../../../apps/web/vite.config.ts";
import { env as convexUrl, ROOT, testUser, token } from "./session.ts";

const frame = (value: string) => {
  const split = value.indexOf(":");
  const src = value.slice(split + 1).replaceAll('"', "&quot;");
  const scheme = value.slice(0, split) === "dark" ? "dark" : "light";
  return `<iframe src="${src}" style="width:390px;height:844px;border:0;color-scheme:${scheme}"></iframe>`;
};

const serveToken = ({ middlewares }: PreviewServer | ViteDevServer) => {
  middlewares.use("/__token", async (_, response) => {
    try {
      response.end(await token());
    } catch (error) {
      response.statusCode = 500;
      response.end(String(error));
    }
  });
};

export default (env: ConfigEnv) => {
  const config = (base as (env: ConfigEnv) => UserConfig)(env);
  config.root = path.join(ROOT, "apps/web");
  config.cacheDir = path.join(ROOT, ".verify/vite");
  config.define = {
    "process.env.EXPO_PUBLIC_VERIFY_CONVEX_URL": JSON.stringify(convexUrl("apps/web/.env.local", "VITE_CONVEX_URL")),
    "process.env.EXPO_PUBLIC_VERIFY_TOKEN_URL": '"/__token"',
    "process.env.EXPO_PUBLIC_VERIFY_USER": JSON.stringify(testUser()),
  };
  config.resolve = {
    ...config.resolve,
    alias: { "@clerk/react": path.join(import.meta.dirname, "clerk-stub.js") },
  };
  // Builds go here for `vite preview`, because only they work offline.
  config.build = { emptyOutDir: true, outDir: path.join(ROOT, ".verify/dist") };
  config.server = { fs: { strict: false }, host: "127.0.0.1", strictPort: true };
  config.plugins?.push({
    configurePreviewServer: serveToken,
    configureServer(server) {
      const { middlewares } = server;
      serveToken(server);
      // /__grid?p=light:/a&p=dark:/b shows phone-size screens side by side.
      middlewares.use("/__grid", (request, response) => {
        const { searchParams } = new URL(request.url ?? "", "http://localhost");
        response.setHeader("Content-Type", "text/html");
        response.end(
          `<!doctype html><title>Grid</title><body style="margin:0;display:flex;gap:8px;background:#888">${searchParams.getAll("p").map(frame).join("")}`
        );
      });
    },
    name: "verify-app",
    transformIndexHtml: () => env.command === "build" ? [] : [
      { attrs: { src: `/@fs${import.meta.dirname}/page.js`, type: "module" }, tag: "script" },
    ],
  });
  return config;
};
