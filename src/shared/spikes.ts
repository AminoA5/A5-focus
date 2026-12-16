/**
 * True in development builds and in test-device builds made with the `device-test` EAS
 * profile (which sets EXPO_PUBLIC_ENABLE_SPIKES=1). Gates the Phase 0 spike screens and the
 * design gallery. Production builds leave it unset, so those routes redirect away.
 *
 * Remove the flag, the routes it guards and the Me-tab entry once Phase 0 decisions are recorded.
 */
export const SPIKES_ENABLED = __DEV__ || process.env.EXPO_PUBLIC_ENABLE_SPIKES === '1';
