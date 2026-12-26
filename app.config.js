const appJson = require('./app.json');

module.exports = () => {
  const baseUrl = (process.env.EXPO_BASE_URL || '').trim();
  const baseConfig = appJson.expo;

  if (!baseUrl) {
    return appJson;
  }

  return {
    ...appJson,
    expo: {
      ...baseConfig,
      experiments: {
        ...(baseConfig.experiments || {}),
        baseUrl,
      },
    },
  };
};
