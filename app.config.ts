import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json. The only thing decided here is the app identity of *test builds*.
 *
 * Production bundle identifiers are intentionally still unset (they are permanent once an app
 * is published; see AGENTS.md and docs/adr/0005). Test builds made with the `device-test`
 * EAS profile set APP_VARIANT=test and get a clearly separate identifier, so nothing about the
 * eventual store identity is decided by them, and a test build can never be mistaken for a release.
 */
const TEST_IDENTIFIER = 'io.github.aminoa5.afivefocus.test';

export default ({ config }: ConfigContext): ExpoConfig => {
  const isTestBuild = process.env.APP_VARIANT === 'test';

  return {
    ...config,
    name: isTestBuild ? 'A Five Focus (Test)' : (config.name ?? 'A Five Focus'),
    slug: config.slug ?? 'a-five-focus',
    ios: {
      ...config.ios,
      ...(isTestBuild ? { bundleIdentifier: TEST_IDENTIFIER } : {}),
    },
    android: {
      ...config.android,
      ...(isTestBuild ? { package: TEST_IDENTIFIER } : {}),
    },
    plugins: [
      ...(config.plugins ?? []),
      // Test builds target the 64-bit ARM chip in current phones and tablets only. Compiling
      // Skia's native code for all four chip types at once ran the cloud builder out of memory
      // (build ac0242c9, "Killed" while building x86) and takes over 30 minutes. Production
      // builds keep the default list of chip types.
      ...(isTestBuild
        ? [
            ['expo-build-properties', { android: { buildArchs: ['arm64-v8a'] } }] as [
              string,
              object,
            ],
          ]
        : []),
    ],
  };
};
