// Firebase's Android file (push), when the build has one. The Android workflow writes it from the owner's secret
// GOOGLE_SERVICES_JSON_BASE64 next to the app's app.json and names it in GOOGLE_SERVICES_FILE, only when the file lists this
// app. It is never kept in git (.gitignore). Without it the app builds the same, with no push.
module.exports = (config) => {
  const file = process.env.GOOGLE_SERVICES_FILE || "";
  return file ? { ...config, android: { ...config.android, googleServicesFile: file } } : config;
};
