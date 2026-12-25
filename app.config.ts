import type { ConfigContext, ExpoConfig } from 'expo/config';

// GitHub Pages serves the live version under the repository's name. Taking the name from
// the build means that a renamed repository only needs a new build, not a code change.
const repository = process.env.GITHUB_REPOSITORY ?? 'hasanawas/TAQWA';

/** Everything else is in app.json. */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  experiments: { ...config.experiments, baseUrl: `/${repository.split('/')[1]}` },
});
