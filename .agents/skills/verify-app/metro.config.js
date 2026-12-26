const path = require("node:path");

const root = path.resolve(__dirname, "../../../apps/mobile");
const { getDefaultConfig } = require(
  require.resolve("expo/metro-config", { paths: [root] })
);

const config = getDefaultConfig(root);
const stub = { filePath: path.join(__dirname, "clerk-stub.js"), type: "sourceFile" };
const { resolveRequest } = config.resolver;
// Expo watches only workspace packages, so without these two Metro keeps serving
// old copies of their files.
const folders = ["convex", "shared"].map((name) => path.join(root, "../..", name));
config.watchFolders = [...(config.watchFolders ?? []), ...folders, __dirname];
config.resolver.resolveRequest = (context, name, platform) =>
  name === "@clerk/expo" || name.startsWith("@clerk/expo/")
    ? stub
    : (resolveRequest ?? context.resolveRequest)(context, name, platform);

module.exports = config;
