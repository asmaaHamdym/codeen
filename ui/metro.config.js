const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativewind } = require("nativewind/metro");

const config = withNativewind(getDefaultConfig(__dirname));

/*
 * Workaround: react-native-css 3.1.0-rc.1 (NativeWind v5 RC) redirects every native
 * `import ... from "react-native"` to its own wrapper, whose fixed export list lacks
 * `AssetRegistry` (public in React Native 0.88). expo-asset imports it, so on a phone
 * it got `undefined`, every custom font failed to load ("Cannot read property
 * 'getAssetByID' of undefined") and text fell back to the system font. Web is not
 * affected. expo-asset renders no components, so it can use the real React Native.
 * Remove this once react-native-css exports AssetRegistry.
 */
const nativewindResolveRequest = config.resolver.resolveRequest;
const expoAssetDir = `${path.sep}node_modules${path.sep}expo-asset${path.sep}`;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === "react-native" &&
    platform !== "web" &&
    context.originModulePath.includes(expoAssetDir)
  ) {
    return context.resolveRequest(context, moduleName, platform);
  }
  return nativewindResolveRequest(context, moduleName, platform);
};

module.exports = config;
