module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { unstable_transformImportMeta: true }]],
    // Transpile ES private class fields/methods. React Native 0.81 ships some
    // (e.g. DOMRectReadOnly) and the Hermes compiler bundled for Windows can't
    // parse `#private` syntax — this keeps `expo export` / local prod builds
    // working there. No-op cost on EAS (Linux Hermes).
    //
    // Scoped to plain JS: on `.ts` sources these class-feature plugins would run
    // before preset-expo's TypeScript transform and choke on `declare` fields
    // (some deps, e.g. expo-file-system, ship untranspiled `.ts`). Our own code
    // is TS, and the TS transform already lowers class fields there.
    overrides: [
      {
        test: /\.(js|cjs|mjs)$/,
        plugins: [
          '@babel/plugin-transform-private-methods',
          '@babel/plugin-transform-class-properties',
          '@babel/plugin-transform-private-property-in-object',
        ],
      },
    ],
  };
};
