const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

config.resolver.assetExts = [
  ...config.resolver.assetExts,
  "html",
];

// If html accidentally ended up in sourceExts, remove it
config.resolver.sourceExts = config.resolver.sourceExts.filter(
  (ext) => ext !== "html"
);

module.exports = withNativeWind(config, { input: "./app/global.css" });
