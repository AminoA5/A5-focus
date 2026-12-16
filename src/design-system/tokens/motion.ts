/** Spring presets (Reanimated `withSpring` configs) and durations (ms). */
export const springs = {
  snappy: { damping: 18, stiffness: 220, mass: 1 },
  gentle: { damping: 20, stiffness: 120, mass: 1 },
  bouncy: { damping: 12, stiffness: 180, mass: 1 },
} as const;

export const durations = { fast: 120, base: 200, slow: 320, slower: 480 } as const;

/** Which haptic fires for which moment. Mapped to expo-haptics when haptics land (Phase 1). */
export const hapticMoments = {
  tabChange: 'selection',
  furnitureSnap: 'light',
  invalidPlacement: 'rigid',
  sessionComplete: 'success',
  purchase: 'success',
} as const;
