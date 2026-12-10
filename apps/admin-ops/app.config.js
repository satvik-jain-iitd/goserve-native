// The app's config: app.json, plus the Google Maps key for Android when the build has one (DEC-06: a native map).
// The key is a GitHub secret the owner sets (GOOGLE_MAPS_ANDROID_KEY); it is never written in the repo. Without it the
// app still builds, and the pin map draws the tile map instead (GoMap.native.tsx).
const withFirebase = require("../withFirebase");

module.exports = ({ config }) => {
  const key = process.env.GOOGLE_MAPS_ANDROID_KEY || "";
  return withFirebase({
    ...config,
    android: { ...config.android, config: { ...(config.android?.config ?? {}), ...(key ? { googleMaps: { apiKey: key } } : {}) } },
    extra: { ...config.extra, nativeMapAndroid: key !== "" },
  });
};
