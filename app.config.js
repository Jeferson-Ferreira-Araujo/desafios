module.exports = ({ config }) => ({
  ...config,
  ...(process.env.STUDIO_WEB_BASE && {
    experiments: { ...config.experiments, baseUrl: process.env.STUDIO_WEB_BASE },
  }),
  ...(process.env.STUDIO_VERSION_NAME && {
    version: process.env.STUDIO_VERSION_NAME,
    android: { ...config.android, versionCode: Number(process.env.STUDIO_VERSION_CODE) },
  }),
});
