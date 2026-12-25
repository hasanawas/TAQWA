const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  // TypeScript already checks these names, and the plugin misses the ones expo-notifications passes on.
  { rules: { 'import/namespace': 'off' } },
  { ignores: ['.expo/*', 'dist/*', '.data-src/*', 'src/data/*'] },
]);
