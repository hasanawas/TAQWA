import type { ConfigContext, ExpoConfig } from 'expo/config';

// GitHub Pages serves the live version under the repository's name. Taking the name from
// the build means that a renamed repository only needs a new build, not a code change.
const repository = process.env.GITHUB_REPOSITORY ?? 'hasanawas/TAQWA';

// A test build is an app of its own, so it can stay on a phone next to the one from the store.
const test = !!process.env.TAQWA_TEST;

/** Everything else is in app.json. */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  ...(test && {
    name: `${config.name} test`,
    ios: { ...config.ios, bundleIdentifier: `${config.ios?.bundleIdentifier}.test` },
    // Each build must have a higher number than the one before, or phones refuse to install it over the old one.
    android: { ...config.android, package: `${config.android?.package}.test`, versionCode: Number(process.env.GITHUB_RUN_NUMBER ?? 1) },
  }),
  experiments: { ...config.experiments, baseUrl: `/${repository.split('/')[1]}` },
});
