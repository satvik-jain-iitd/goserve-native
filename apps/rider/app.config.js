// The app's config: app.json, plus Firebase's Android file for push when the build has one (../withFirebase.js).
module.exports = ({ config }) => require("../withFirebase")(config);
