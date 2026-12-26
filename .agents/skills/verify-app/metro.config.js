const path = require("node:path");

const root = path.resolve(__dirname, "../../../apps/mobile");
const { getDefaultConfig } = require(
  require.resolve("expo/metro-config", { paths: [root] })
);

const config = getDefaultConfig(root);
const stub = { filePath: path.join(__dirname, "clerk-stub.js"), type: "sourceFile" };
const { resolveRequest } = config.resolver;
config.watchFolders = [...(config.watchFolders ?? []), __dirname];
config.resolver.resolveRequest = (context, name, platform) =>
  name === "@clerk/expo" || name.startsWith("@clerk/expo/")
    ? stub
    : (resolveRequest ?? context.resolveRequest)(context, name, platform);

module.exports = config;
